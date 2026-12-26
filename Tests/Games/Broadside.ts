import { isDeepStrictEqual } from "node:util";
import type { Effect, Lags, Pillar, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import Broadside, { type BroadsideGame, type Peril, ballAt, bankAt, bay, blast, crateEvery, crateFirst, cratePoints, eddy, fireEvery, flight, guns, hull, isBack, judgeWindow, length, perils, planksFull, powder, reef, room, safeFor, sailSpeed, sinkFor, sinkPoints, turnRate, volleyFrom, wallsOf } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Broadside.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { frame, goAt, runBots, slotsOf, sounds, spotsOf, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed = 1): BroadsideGame => Broadside.start(slotsOf(count), seeded(seed), goAt, spotsOf(slotsOf(count)));

const quiet = (count: number, isles: Pillar[] = []) => Object.assign(gameOf(count), { isles, perils: [], crateAt: Infinity });

const perilous = (kind: Peril, count = 2, isles: Pillar[] = []) => Object.assign(quiet(count, isles), { perils: [{ kind, from: goAt }] });

const tickAt = (game: BroadsideGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    Broadside.tick(game, now, positions, lags, effects);
    return effects;
};

const sail = (game: BroadsideGame, from: number, to: number, positionsAt: (now: number) => Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) effects.push(...tickAt(game, now, positionsAt(now), lags));
    return effects;
};

const facing = (game: BroadsideGame, ships: { [slot: number]: Point & { way: number } }) => {
    for (const [slot, ship] of Object.entries(ships)) game.courses[Number(slot)] = { ...ship };
};

const volley = (game: BroadsideGame, at: number, ships: { [slot: number]: Point }) =>
    sail(game, at, at + 900, (now) => Object.fromEntries(Object.entries(ships).map(([slot, spot]) => [slot, { ...spot, dashing: Number(slot) === 0 && now < at + 300 }])));

const play = (count: number, seed: number, lasts: number, watch?: (game: BroadsideGame, now: number, positions: Positions) => void) => {
    const game = Object.assign(gameOf(count, seed), { endsAt: goAt + lasts });
    runBots(Broadside, game, seed, (now, positions) => watch?.(game, now, positions));
    return game;
};

const bayChecks = (check: Check) => {
    const games = [2, 6, 10].flatMap((count) => Array.from({ length: 60 }, (_, seed) => gameOf(count, seed + count * 100)));
    const small = ({ radius }: Pillar) => radius < 40;
    const tight = games.filter(({ isles, starts, perils: [first, second], whirl }) => {
        const green = isles.filter((isle) => !small(isle));
        const between = green.every((one, index) => green.slice(index + 1).every((other) => apart(one, other) >= one.radius + other.radius + reef * 2 + room.isles));
        const edges = green.every(({ x, y, radius }) => Math.min(x - bay.left, bay.right - x, y - bay.top, bay.bottom - y) >= radius + reef + room.edges);
        const whirled = [first, second].some(({ kind }) => kind === "whirl");
        return green.length < (whirled || first.kind === "reef" ? 2 : 5) || green.length > 7 || (first.kind === "reef") !== isles.some(small) || !between || !edges || (whirled && green.some((isle) => apart(isle, whirl) < isle.radius + reef + eddy.radius)) || Object.values(starts).some((start) => touchesAny(start, hull.radius + 30, wallsOf(isles)));
    });
    check("islets lie fresh from the seed, room for two ships between them and along the shore", !tight.length && new Set(games.map((game) => JSON.stringify(game.isles))).size > 170 && room.isles >= hull.radius * 4, `${tight.length} of ${games.length} too tight`);
    const shut = games.filter(({ isles, open }) => {
        const walls = wallsOf(isles);
        const reached = new Set([open[0]]);
        for (const spots = [open[0]]; spots.length; ) {
            const from = spots.pop()!;
            for (const to of open) if (!reached.has(to) && apart(from, to) < 320 && [0.15, 0.3, 0.4, 0.5, 0.6, 0.7, 0.85].every((share) => !touchesAny({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }, hull.radius, walls))) spots.push((reached.add(to), to));
        }
        return reached.size < open.length;
    });
    check("a ship can sail to all open water, through a reef too", !shut.length, `${shut.length} of ${games.length} shut`);
    const pairs = new Set(games.map((game) => game.perils.map(({ kind }) => kind).join(" and ")));
    check("each game has two of 6 perils, one from Go and another from halfway, on one of 4 coasts", Object.keys(perils).length === 6 && games.every(({ perils: [first, second] }) => first.kind !== second.kind && first.from === goAt && second.from === goAt + length / 2 && second.kind !== "reef") && pairs.size > 20 && new Set(games.map((game) => game.coast)).size === 4, `${pairs.size} pairs seen`);
    check("lucky stars, crates and ships coming back land on open water", games.every((game) => Broadside.luckySpots(game).length > 60 && Broadside.luckySpots(game).every((spot) => !touchesAny(spot, 70, wallsOf(game.isles)))), `${Math.min(...games.map((game) => game.open.length))} spots at least`);
    const control = Broadside.control(Broadside.view(games[0]), 0, goAt);
    check("ships sail 300 px/s and turn 2.2 rad/s, a right click is only a signal every 1.6 s", control.speed === sailSpeed && sailSpeed === 300 && control.steer?.turn === turnRate && turnRate === 2.2 && control.dash?.factor === 1 && control.dash.cooldown === fireEvery && fireEvery === 1600 && !control.frozen);
};

const volleyChecks = (check: Check) => {
    const open = volleyFrom(0, { x: 900, y: 540 }, 0, [], 5000);
    const ends = open.ends.map((end, ball) => ballAt(open, ball, end));
    check("three balls leave each side straight out of the hull and fly 320 px in half a second", open.ends.length === 6 && open.ends.every((end) => end === flight.most) && ends.slice(0, 3).every((spot, gun) => Math.abs(spot.x - 900 - guns[gun]) < 0.01 && Math.abs(spot.y - (540 - hull.radius - 320)) < 0.01) && ends.slice(3).every((spot) => Math.abs(spot.y - (540 + hull.radius + 320)) < 0.01) && flight.most / flight.speed === 0.5);

    const isle = { x: 900, y: 760, radius: 60 };
    const blocked = quiet(2, [isle]);
    facing(blocked, { 0: { x: 900, y: 600, way: 0 }, 1: { x: 900, y: 880, way: 0 } });
    volley(blocked, 6000, { 0: { x: 900, y: 600 }, 1: { x: 900, y: 880 } });
    const stopped = volleyFrom(0, { x: 900, y: 600 }, 0, [isle], 6000).ends;
    check("an islet stops balls on its sand, settled when they are fired", stopped.slice(3).every((end) => end > 60 && end <= 120) && stopped.slice(0, 3).every((end) => end === 320) && blocked.points[0] === 0 && blocked.planks[1] === planksFull, stopped.join());
};

const hitChecks = (check: Check) => {
    const spots = { 0: { x: 900, y: 500 }, 1: { x: 900, y: 700 }, 2: { x: 900, y: 320 } };
    const game = quiet(3);
    facing(game, { 0: { ...spots[0], way: 0 }, 1: { ...spots[1], way: 0 }, 2: { ...spots[2], way: 0 } });
    const effects = volley(game, 6000, spots);
    check("a volley hits a ship once for 1 point and a plank, on both sides at once", game.points[0] === 2 && game.planks[1] === 2 && game.planks[2] === 2 && sounds(effects) === "shot 0,hit 0,bump 2,hit 0,bump 1", sounds(effects));

    volley(game, 8000, spots);
    const last = sail(game, 10000, 10400, (now) => ({ 0: { ...spots[0], dashing: now < 10300 }, 1: spots[1], 2: spots[2] }));
    const view = Broadside.view(game);
    const down = [1, 2].every((slot) => !isBack(view.backAt[slot], 10400) && Broadside.control(view, slot, 10400).frozen && Broadside.marks(game, 10400)[slot]?.hidden);
    check("the third hit sinks the ship for 2 points more, hidden and held while it is gone", game.points[0] === 6 + sinkPoints * 2 && game.sunk[0] === 2 && down && view.wrecks.length === 2 && sounds(last).includes("splash"), `${game.points[0]} points`);

    const back = sail(game, 10400, 12200, () => ({ 0: spots[0] }));
    const [snap] = back.filter((effect) => effect.kind === "snap" && effect.slot === 1);
    const backAt = game.backAt[1]!;
    const spot = snap?.kind === "snap" ? { x: snap.x, y: snap.y } : { x: 0, y: 0 };
    check("it comes back 1.5 s later on open water with every plank, far from the others", sinkFor === 1500 && backAt > 11500 && backAt < 12000 && game.open.some((each) => apart(each, spot) < 1) && apart(spot, spots[0]) > 300 && game.planks[1] === planksFull && isBack(backAt, backAt));

    const safe = quiet(2);
    safe.backAt[1] = 6000;
    safe.landed[1] = true;
    facing(safe, { 0: { ...spots[0], way: 0 }, 1: { ...spots[1], way: 0 } });
    volley(safe, 6200, spots);
    const held = safe.planks[1] === planksFull && safe.points[0] === 0;
    volley(safe, 6000 + safeFor, spots);
    check("a ship that came back is safe 2 s", held && safe.planks[1] === planksFull - 1);

    const bumping = quiet(2);
    const bumps = tickAt(bumping, 6000, { 0: { x: 900, y: 500 }, 1: { x: 940, y: 500 } });
    check("ships push each other softly apart without a stun", bumps.length === 2 && bumps.every((effect) => effect.kind === "push" && Math.abs(effect.x) < 500) && !tickAt(bumping, 6017, { 0: { x: 900, y: 500 }, 1: { x: 940, y: 500 } }).length);
};

const perilChecks = (check: Check) => {
    const whirled = Object.assign(perilous("whirl", 3), { whirl: { x: 960, y: 540 } });
    const pulls = sail(whirled, 6000, 7000, () => ({ 0: { x: 1060, y: 540 }, 1: { x: 960, y: 540 - eddy.radius - 10 } })).flatMap((effect) => (effect.kind === "push" ? [effect] : []));
    check("a whirlpool pulls in and round every ship inside it, and no other", pulls.length >= 9 && pulls.length <= 11 && pulls.every(({ slot, x, y }) => slot === 0 && x < -60 && y > 40 && Math.hypot(x, y) < 260), `${pulls.length} pulls in a second, ${pulls[0]?.x}, ${pulls[0]?.y}`);

    const shot = Object.assign(perilous("barrels", 3), { barrelAt: Infinity, barrels: { 9: { x: 900, y: 660, born: goAt } } });
    facing(shot, { 0: { x: 900, y: 500, way: 0 }, 1: { x: 990, y: 690, way: 0 }, 2: { x: 900, y: 660 + powder.reach + 40, way: 0 } });
    const heard = sail(shot, 6000, 6400, (now) => ({ 0: { x: 900, y: 500, dashing: now < 6300 }, 1: { x: 990, y: 690 }, 2: { x: 900, y: 660 + powder.reach + 400 } }));
    const rammed = Object.assign(perilous("barrels"), { barrelAt: Infinity, barrels: { 9: { x: 900, y: 660, born: goAt } } });
    tickAt(rammed, 6000, { 0: { x: 890, y: 630 } });
    check("a barrel blows up when it is shot or rammed, a plank from every ship near and the points to the gunner", !shot.barrels[9] && shot.planks[1] === planksFull - 1 && shot.planks[0] === planksFull && shot.points[0] === 1 && sounds(heard).includes("boom") && rammed.planks[0] === planksFull - 1 && rammed.points[0] === 0 && rammed.blasts[0].kind === "powder");
    const floating = Object.assign(perilous("barrels"), { barrelAt: goAt });
    sail(floating, goAt, goAt + 12000, () => ({}));
    check("7 barrels float on open water", Object.values(floating.barrels).length === powder.count && Object.values(floating.barrels).every((barrel) => floating.open.some((spot) => apart(spot, barrel) < 1)));

    const fired = (kind: Peril, stays: boolean, late = 0) => {
        const game = Object.assign(perilous(kind, 2, [{ x: 600, y: 540, radius: 84 }]), { blastAt: 6000 });
        facing(game, { 0: { x: 900, y: 540, way: 0 } });
        const told = tickAt(game, 6000, { 0: { x: 900, y: 540 } });
        const [aimed] = game.blasts;
        sail(game, 6017, aimed.at + 300, () => ({ 0: stays ? { x: aimed.x, y: aimed.y } : { x: 900, y: 800 } }), { host: 66, 0: 66 + late });
        return { aimed, told: sounds(told), planks: game.planks[0], points: game.points[0] };
    };
    const [hit, missed, arm] = [fired("fort", true), fired("fort", false), fired("kraken", true, 90)];
    check("the fort's shot and the kraken's arms show their ring 1.3 s ahead, and take a plank from who stays in it", hit.aimed.at === 6000 + lead + blast.warn && hit.aimed.kind === "ball" && Boolean(hit.aimed.from) && hit.aimed.x > 1000 && hit.planks === planksFull - 1 && hit.points === 0 && missed.planks === planksFull && arm.aimed.kind === "arm" && arm.planks === planksFull - 1 && hit.told === "shot,splash");

    const foggy = Object.assign(perilous("fog"), { banks: [{ x: 900, y: 500, radius: 200, turn: 1 }] });
    const bank = bankAt(foggy.banks[0], 6000);
    facing(foggy, { 0: { x: bank.x + 40, y: bank.y, way: 0 }, 1: { x: bank.x + 300, y: bank.y, way: 0 } });
    const hidden = [0, 1].map((slot) => Boolean(Broadside.marks(foggy, 6000)[slot]?.hidden)).join();
    check("fog hides every ship under it, and is the same drifting cloud on every page", hidden === "true,false" && apart(bankAt(foggy.banks[0], 9000), bank) > 30 && !Broadside.marks(Object.assign(foggy, { perils: [] }), 6000)[0]);
};

const lagChecks = (check: Check) => {
    const judged = (shooter: number, victim: number, offset: number) => {
        const game = quiet(2);
        const at = (now: number): Point => ({ x: 900 + offset + ((now - 6000) / 1000) * sailSpeed, y: 780 });
        facing(game, { 0: { x: 900, y: 500, way: 0 }, 1: { ...at(6000), way: 0 } });
        sail(game, 6000, 6900, (now) => ({ 0: { x: 900, y: 500, dashing: now < 6300 }, 1: at(now) }), { host: 66, 0: 66 + shooter, 1: 66 + victim });
        return game.points[0];
    };
    const hits = (shooter: number, victim: number) => [-280, -240, -200, -160, -120, -80, -40, 0].filter((offset) => judged(shooter, victim, offset));
    const [level, slow, far, farther] = [hits(0, 0), hits(80, 0), hits(0, 100), hits(0, 300)];
    const middle = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;
    check("a volley counts from when its gunner clicked and hits a ship where that ship saw it, 100 ms at most", level.length >= 2 && middle(slow) > middle(level) && middle(far) < middle(level) && isDeepStrictEqual(far, farther) && judgeWindow === 100, `${level.join()} level, ${slow.join()} for a slow gunner, ${far.join()} for a slow target`);
};

const crateChecks = (check: Check) => {
    const game = Object.assign(gameOf(2, 5), { perils: [] });
    const told = sail(game, goAt, goAt + crateFirst + frame, () => ({}));
    const [id, crate] = Object.entries(game.crates)[0];
    const heard = told.some((effect) => effect.kind === "sound" && effect.name === "signal" && effect.at === crate.born);
    const early = tickAt(game, crate.born - 50, { 1: { x: crate.x + 20, y: crate.y } });
    sail(game, crate.born, crate.born + 60, () => ({ 0: { x: crate.x, y: crate.y } }), { host: 66, 0: 66, 1: 116 });
    sail(game, crate.born + 60, crate.born + 300, () => ({ 0: { x: crate.x, y: crate.y }, 1: { x: crate.x, y: crate.y } }), { host: 66, 0: 66, 1: 166 });
    check("a crate is announced 150 ms ahead and pays 2 to whoever touched it first by their own clock", crateEvery === 6000 && heard && crate.born - goAt - crateFirst < lead + frame * 2 && !sounds(early).includes("gem") && !game.crates[id] && game.points[0] + game.points[1] === cratePoints, `${game.points[0]} and ${game.points[1]}`);
};

const mendChecks = (check: Check) => {
    const crates = [0, 1].map((lost) =>
        Array.from({ length: 80 }, (_, seed) => {
            const game = Object.assign(gameOf(2, seed), { perils: [], crateAt: goAt });
            game.planks[1] -= lost;
            tickAt(game, goAt, { 0: { x: 300, y: 300 }, 1: { x: 1600, y: 900 } });
            return { game, crate: Object.values(game.crates)[0] };
        }),
    );
    const [whole, hurt] = crates.map((each) => each.filter(({ crate }) => crate.mends));
    const { game, crate } = hurt[0];
    const effects = sail(game, crate.born, crate.born + 300, () => ({ 1: { x: crate.x, y: crate.y } }));
    check("a crate with a heart comes only while somebody is hurt, pays 2 and mends the ship", !whole.length && hurt.length > 20 && hurt.length < 45 && game.planks[1] === planksFull && game.points[1] === cratePoints && sounds(effects).includes("heal 1"), `${whole.length} and ${hurt.length} of 80`);
};

const roundChecks = (check: Check) => {
    const ranked = quiet(3);
    Object.assign(ranked.points, { 0: 7, 1: 12, 2: 1 });
    Object.assign(ranked.sunk, { 0: 2, 1: 1 });
    const award = Broadside.award(ranked);
    check("70 s, ranked by points, Sea Dog to the most ships sunk", Broadside.standings(ranked).map((standing) => standing.score).join() === "7,12,1" && Broadside.resultOf(ranked, 2) === "1 Point" && length === 70000 && award.title === "Sea Dog" && award.entries.map(({ slot, text }) => `${slot} ${text}`).join() === "0 2 Ships,1 1 Ship" && !Broadside.done(ranked, goAt + length - 1) && Broadside.done(ranked, goAt + length));

    const away = quiet(3);
    const spots = { 0: { x: 900, y: 500 }, 1: { x: 900, y: 700 }, 2: { x: 900, y: 320 } };
    facing(away, { 0: { ...spots[0], way: 0 }, 1: { ...spots[1], way: 0 }, 2: { ...spots[2], way: 0 } });
    away.away = new Set([1]);
    sail(away, 6000, 6100, (now) => ({ 0: { ...spots[0], dashing: now < 6300 }, 2: spots[2] }));
    away.slots = [1, 2];
    sail(away, 6100, 7000, () => ({ 2: spots[2] }));
    check("an away ship is never hit, and a gunner who leaves crashes nothing", away.planks[1] === planksFull && Broadside.standings(away).length === 2);

    const [first, second] = [play(3, 9, 9000), play(3, 9, 9000)];
    check("the same seed plays the same game", isDeepStrictEqual(Broadside.view(first), Broadside.view(second)) && !isDeepStrictEqual(first.isles, gameOf(3, 10).isles));
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    const faults: string[] = [];
    let [largest, calls, index, sunk] = [0, 0, 0, 0];
    const drawAt = (game: BroadsideGame, now: number, positions: Positions) => {
        const view = Broadside.view(game);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(Broadside.marks(game, now))) faults.push(`view at ${now.toFixed(0)}`);
        for (const you of [0, 7, undefined]) {
            const context = fakeContext();
            Broadside.draw(context, JSON.parse(JSON.stringify(view)), { now, positions, you });
            calls += context.calls.count;
        }
    };
    let ended = gameOf(10);
    try {
        drawAt(ended, goAt - 2000, spotsOf(slotsOf(10)));
        for (const kind of Object.keys(perils) as Peril[]) {
            for (const coast of ["palms", "fjord", "jungle", "desert"]) {
                const game = Object.assign(gameOf(4), { coast, perils: [{ kind, from: goAt }], blastAt: goAt + 100, barrelAt: goAt });
                for (const now of [1000, 1500, 2300]) sail(game, goAt + now, goAt + now + 40, () => spotsOf(slotsOf(4))), drawAt(game, goAt + now, spotsOf(slotsOf(4)));
            }
        }
        ended = play(10, 12, 14000, (game, now, positions) => {
            for (const slot of game.slots) if (isBack(game.backAt[slot], now) && positions[slot] && touchesAny(positions[slot], 15, wallsOf(game.isles))) faults.push(`ship ${slot} ashore at ${now.toFixed(0)}`);
            if (index++ % 40 === 0 || (game.wrecks.length && index % 12 === 0)) drawAt(game, now, positions);
        });
        sunk = Object.values(ended.sunk).reduce((sum, count) => sum + count, 0);
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("broadside views survive JSON and stay small, bots sink each other and every moment draws", !faults.length && largest < 4500 && calls > 0 && sunk > 2, faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${sunk} sunk, points ${Object.values(ended.points).join(" ")}`);
};

export async function run({ check, fakeContext }: Harness) {
    bayChecks(check);
    volleyChecks(check);
    hitChecks(check);
    perilChecks(check);
    lagChecks(check);
    crateChecks(check);
    mendChecks(check);
    roundChecks(check);
    drawChecks(check, fakeContext);
}

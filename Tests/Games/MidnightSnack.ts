import { isDeepStrictEqual } from "node:util";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import MidnightSnack, { type Cat, type MidnightSnackGame, type Piece, type Stop, catAt, catsAt, caughtCost, cheeseEvery, cheeseFirst, cheeseWorth, crumbsFor, darkSight, happenings, holeReach, isLit, length, lightAfter, nearSight, newcomerAt, noticeFor, openWay, pieces, reachFor, regrowAfter, room, sees, spacing, spiltFor, stunFor, tempers, twoFrom } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/MidnightSnack.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { runnerRadius, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { frame, goAt, runBots, slotsOf, sounds, spotsOf, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed = 1): MidnightSnackGame => MidnightSnack.start(slotsOf(count), seeded(seed), goAt, spotsOf(slotsOf(count)));

const tickAt = (game: MidnightSnackGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    MidnightSnack.tick(game, now, positions, lags, effects);
    return effects;
};

const darkRoom = (count: number, crumbs: MidnightSnackGame["crumbs"] = []) => {
    const game = gameOf(count);
    Object.assign(game, { cats: [], furniture: [], crumbs, waiting: [], happens: [], joined: true });
    return game;
};

const sight = tempers.patrol.sight;
const halfCone = (tempers.patrol.cone * Math.PI) / 180;
const still = (x: number, y: number, look = 0): Stop => [x, y, 0, 1, 2, look, look];
const pieceOf = ([x, y]: Stop): Point => ({ x, y });
const watching = (count: number): MidnightSnackGame => {
    const game = darkRoom(count);
    game.cats = [{ temper: "patrol", round: [still(500, 500)] }];
    return game;
};

const layoutChecks = (check: Check) => {
    const faults: string[] = [];
    let largest = 0;
    const kinds = new Set<string>();
    const kitchens = new Set<number>();
    const naps: { [temper: string]: number } = {};
    for (let count = 2; count <= 10; count++) {
        for (let seed = 1; seed <= 5; seed++) {
            const game = gameOf(count, seed * 31 + count);
            const holes = Object.values(game.starts);
            const say = (what: string) => faults.push(`${what} with ${count} on seed ${seed}`);
            kitchens.add(game.look);
            for (const { kind } of game.furniture) kinds.add(kind);
            if (game.furniture.length < 7 || game.furniture.length > 8 || new Set(game.furniture.map(({ kind }) => kind)).size !== game.furniture.length) say(`${game.furniture.length} pieces`);
            if (holes.some((hole) => touchesAny(hole, spacing.holes - 1, game.furniture))) say("a blocked hole");
            if (holes.some((hole) => hole.x < room.left + holeReach - 1 || hole.x > room.right - holeReach + 1 || hole.y < room.top + holeReach - 1 || hole.y > room.bottom - holeReach + 1)) say("a hole outside");
            if (holes.some((hole, place) => holes.slice(place + 1).some((other) => apart(hole, other) < 240))) say("holes side by side");
            const cell = 24;
            const [columns, rows] = [Math.floor((room.right - room.left) / cell), Math.floor((room.bottom - room.top) / cell)];
            const open = Array.from({ length: columns * rows }, (_, index) => !touchesAny({ x: room.left + ((index % columns) + 0.5) * cell, y: room.top + (Math.floor(index / columns) + 0.5) * cell }, runnerRadius, game.furniture));
            const cellOf = (spot: Point) => Math.min(rows - 1, Math.floor((spot.y - room.top) / cell)) * columns + Math.min(columns - 1, Math.floor((spot.x - room.left) / cell));
            const seen = new Set([cellOf(holes[0])]);
            for (const at of seen) for (const next of [at - 1, at + 1, at - columns, at + columns]) if (open[next] && Math.abs((next % columns) - (at % columns)) < 2) seen.add(next);
            if (open.some((free, index) => free && !seen.has(index)) || holes.some((hole) => !seen.has(cellOf(hole)))) say("floor nobody reaches");
            if (game.crumbs.length !== crumbsFor(count) || game.crumbs.some((crumb) => !seen.has(cellOf(crumb)) || touchesAny(crumb, runnerRadius, game.furniture) || holes.some((hole) => apart(hole, crumb) < holeReach * 2))) say("a crumb out of reach");
            if (game.cats.length !== (count < twoFrom ? 2 : 3) || new Set(game.cats.map(({ temper }) => temper)).size !== game.cats.length || catsAt(game, newcomerAt - 1).length !== game.cats.length - 1 || catsAt(game, newcomerAt).length !== game.cats.length) say("the wrong cats");
            if (game.happens.length !== 3 || new Set(game.happens.map(({ kind }) => kind)).size !== 3 || game.happens.some((each, place) => place && each.at < game.happens[place - 1].at + happenings[game.happens[place - 1].kind] + 2000)) say("the wrong happenings");
            for (const { temper, round } of game.cats) {
                naps[temper] = (naps[temper] ?? 0) + round.filter((stop) => stop[7]).length - game.happens.filter(({ kind, at }) => kind === "lullaby" && at > round[0][2]).length;
                for (const [place, stop] of round.entries()) {
                    const next = round[place + 1];
                    if (next && (next[2] < stop[4] || stop[4] < stop[3] || stop[3] < stop[2])) say("a cat out of time");
                    if (next && apart(pieceOf(stop), pieceOf(next)) > 1 && !openWay(pieceOf(stop), pieceOf(next), 46, game.furniture)) say("a cat through furniture");
                }
                if (catAt({ temper, round }, length).walks && round.at(-1)![4] < length - 8000) say("a round too short");
            }
            largest = Math.max(largest, JSON.stringify(MidnightSnack.view(game)).length);
        }
    }
    check("every kitchen has 7 or 8 different pieces, free holes, all floor within reach, cats that walk clear and three happenings", !faults.length, faults.slice(0, 3).join("; ") || `${9 * 5} kitchens, view ${largest} bytes`);
    check("all 14 kinds of furniture, 5 kitchens and 5 tempers turn up, and only the sleepy cat naps by itself", kinds.size === Object.keys(pieces).length && kinds.size === 14 && kitchens.size === 5 && Object.keys(naps).length === 5 && Object.entries(naps).every(([temper, count]) => (temper === "sleepy" ? count > 5 : count === 0)), `${kinds.size} kinds, ${kitchens.size} kitchens, ${JSON.stringify(naps)}`);
};

const sightChecks = (check: Check) => {
    const cat: Cat = { x: 500, y: 500, gaze: 0, body: 0, walks: false, asleep: false, cone: halfCone, sight, shines: 1 };
    const at = (angle: number, off: number) => ({ x: 500 + Math.cos(angle) * off, y: 500 + Math.sin(angle) * off });
    const crate: Piece = { kind: "apples", x: 650, y: 450, width: 96, height: 96 };
    const stool: Piece = { kind: "stool", x: 700, y: 500, radius: 38 };
    const open = [at(0, sight - 1), at(halfCone - 0.01, 300), at(-halfCone + 0.01, 300), at(Math.PI, nearSight - 1)];
    const dark = [at(0, sight + 1), at(halfCone + 0.01, 300), at(Math.PI, nearSight + 1)];
    check("a cat sees 430 px in a cone of 50 degrees and everything within 58 px", open.every((spot) => sees(cat, spot, [])) && dark.every((spot) => !sees(cat, spot, [])));
    check("furniture blocks its sight, only behind it", [crate, stool].every((piece) => !sees(cat, at(0, 400), [piece]) && sees(cat, at(0, 140), [piece])) && sees(cat, at(0.4, 400), [stool]));

    check("a sleeping cat sees nobody", [...open, at(0, 10)].every((spot) => !sees({ ...cat, asleep: true }, spot, [])));

    const { cats, furniture } = gameOf(6, 4);
    let [widest, quickest] = [0, 0];
    for (let time = 0; time < length; time += frame) {
        for (const walker of cats) {
            const [one, two] = [catAt(walker, time), catAt(walker, time + frame)];
            widest = Math.max(widest, apart(one, two) * 60);
            quickest = Math.max(quickest, Math.abs(two.gaze - one.gaze) * 60);
        }
    }
    check("cats glide and turn without a jump", widest < 560 && quickest < 20 && furniture.length > 0, `${widest.toFixed(0)} px/s, ${quickest.toFixed(1)} rad/s`);

    const games = Array.from({ length: 24 }, (_, seed) => gameOf(6, seed + 60));
    const near = games.flatMap((game) => game.happens.filter(({ kind }) => kind === "plate").flatMap((plate) => catsAt(game, plate.at + happenings.plate).map((each) => apart(each, plate))));
    const dozing = games.flatMap((game) => game.happens.filter(({ kind }) => kind === "lullaby").flatMap(({ at: from }) => catsAt(game, from + 2500).map(({ asleep }) => asleep)));
    check("a fallen plate draws the cats and a lullaby puts them to sleep", near.length > 10 && near.filter((off) => off < 330).length > near.length * 0.75 && dozing.length > 10 && dozing.filter(Boolean).length > dozing.length * 0.8, `${near.map((off) => off.toFixed(0)).join()}; ${dozing.filter(Boolean).length} of ${dozing.length} asleep`);

    const [bright, gloomy] = (["light", "dark"] as const).map((kind) => [{ kind, at: 10000, x: 0, y: 0 }]);
    const sitting = { temper: "patrol", round: [still(500, 500)] } as const satisfies { temper: "patrol"; round: Stop[] };
    const seesAt = (time: number, happens: typeof bright, spot: Point) => sees(catAt({ ...sitting, round: [...sitting.round] }, time, happens), spot, []);
    const behind = { x: 120, y: 900 };
    check("with the light on a cat sees the whole room after 1.5 s of flicker, with the lights out only 230 px", !seesAt(10000 + lightAfter - 1, bright, behind) && seesAt(10000 + lightAfter, bright, behind) && !seesAt(10000 + happenings.light, bright, behind) && seesAt(10000, gloomy, { x: 500 + darkSight - 2, y: 500 }) && !seesAt(10000, gloomy, { x: 500 + darkSight + 2, y: 500 }));
};

const caughtChecks = (check: Check) => {
    const game = watching(3);
    game.points[0] = 10;
    game.points[1] = 1;
    const lit = { x: 700, y: 500 };
    const standing: Positions = { 0: lit, 1: { x: 720, y: 520 }, 2: { x: 300, y: 500 } };
    let at = 5000;
    for (; at < 5000 + noticeFor; at += frame) if (tickAt(game, at, standing).length) break;
    const early = game.times[0];
    const effects = tickAt(game, 5000 + noticeFor, standing);
    const snaps = effects.flatMap((effect) => (effect.kind === "snap" ? [{ slot: effect.slot, x: effect.x, y: effect.y }] : []));
    check("150 ms in the light costs 3 points, never below 0, and snaps home stunned 0.8 s", early === 0 && game.points[0] === 10 - caughtCost && game.points[1] === 0 && game.caught[1]?.lost === 1 && game.times[2] === 0 && isDeepStrictEqual(snaps, [0, 1].map((slot) => ({ slot, ...game.starts[slot] }))) && effects.filter((effect) => effect.kind === "stun" && effect.until === 5000 + noticeFor + stunFor).length === 2 && sounds(effects) === "crash 0,crash 1", sounds(effects));
    check("who was caught is stunned for everyone to see", MidnightSnack.marks(game, 5200)[0]?.stunned === true && MidnightSnack.marks(game, 5150 + stunFor)[0] === undefined);

    const dashed = watching(2);
    for (let now = 5000; now < 6000; now += frame) tickAt(dashed, now, { 0: Math.floor(now / 100) % 2 ? lit : { x: 300, y: 300 } });
    check("a runner out of the light again within 150 ms is never caught", dashed.times[0] === 0);

    const home = watching(2);
    home.cats = [{ temper: "patrol", round: [still(home.starts[0].x + 200, home.starts[0].y, Math.PI)] }];
    const beside = { x: home.starts[0].x, y: home.starts[0].y + holeReach + 4 };
    check("a mouse hole is safe, a step beside it is not", !isLit(home, home.starts[0], 5000) && isLit(home, beside, 5000));

    const away = watching(2);
    away.away = new Set([0]);
    for (let now = 5000; now < 5400; now += frame) tickAt(away, now, { 0: lit });
    const left = watching(3);
    left.slots = [0, 1];
    for (let now = 5000; now < 5400; now += frame) tickAt(left, now, { 2: lit });
    check("Away players and those who left are never judged", away.times[0] === 0 && left.times[2] === 0 && MidnightSnack.standings(left).length === 2);
};

const lagChecks = (check: Check) => {
    const caughtAt = (lags: Lags) => {
        const game = darkRoom(2);
        game.cats = [{ temper: "patrol", round: [still(500, 500), [700, 500, 2002, 2003, 2004, 0, 0]] }];
        for (let now = goAt; now < goAt + 4000; now += 1) if (tickAt(game, now, { 0: { x: 1030, y: 500 }, 1: { x: 300, y: 900 } }, lags).some((effect) => effect.kind === "snap")) return now - goAt;
        return -1;
    };
    const [plain, host, far, most] = [caughtAt({}), caughtAt({ 0: 66, 1: 66 }), caughtAt({ 0: 66, 1: 126 }), caughtAt({ 0: 66, 1: 900 })];
    check("cats are judged where the slowest page showed them, 100 ms back at most", plain > 1000 && host === plain && far === plain + 60 && most === plain + 100, `${plain}, ${host}, ${far}, ${most} ms`);
};

const eatChecks = (check: Check) => {
    const game = darkRoom(3, [{ x: 600, y: 600, born: 5000 }, { x: 900, y: 600, born: 5000, cheese: true }]);
    const reach = reachFor(game.crumbs[0]);
    const spots = { 0: { x: 600 + reach - 1, y: 600 }, 1: { x: 600 - reach + 5, y: 600 }, 2: { x: 900, y: 600 } };
    const early = tickAt(game, 4990, spots).length;
    const effects = tickAt(game, 5000, spots);
    check("a crumb is worth 1 and goes to the nearer runner, cheese is worth 4", !early && game.points[0] === 0 && game.points[1] === 1 && game.points[2] === cheeseWorth && sounds(effects) === "coin 1,gem 2" && MidnightSnack.scoreOf(MidnightSnack.view(game), 2) === "4", sounds(effects));
    let shown = 0;
    for (let now = 5000; now < 5000 + regrowAfter && !shown; now += frame) {
        tickAt(game, now, {});
        if (game.crumbs.length) shown = now;
    }
    const crumb = game.crumbs[0];
    check("a fresh crumb shows 1.3 s later, announced", crumb.born === 5000 + regrowAfter && crumb.born - shown <= lead && crumb.born - shown > lead - frame && !crumb.cheese);
    const bells: Effect[] = [];
    for (let now = shown + frame; now < 5000 + cheeseEvery; now += frame) bells.push(...tickAt(game, now, {}));
    check("cheese comes back 5 s after it was eaten, rung as it shows", game.crumbs.some((each) => each.cheese && each.born === 5000 + cheeseEvery) && bells.some((effect) => effect.kind === "sound" && effect.name === "signal" && effect.at === 5000 + cheeseEvery) && cheeseFirst === 5000);

    const jar = darkRoom(6);
    jar.happens = [{ kind: "jar", at: 9000, x: 900, y: 600 }];
    const rung: Effect[] = [];
    for (let now = goAt; now < goAt + 9000; now += frame) rung.push(...tickAt(jar, now, {}));
    const spilt = [...jar.crumbs];
    tickAt(jar, goAt + 9000, { 0: spilt[0] });
    check("the cookie jar spills crumbs around it, announced, and they never grow back", spilt.length === spiltFor(6) && spilt.every((each) => each.spilt && each.born === goAt + 9000 && apart(each, jar.happens[0]) < 320) && sounds(rung) === "again" && jar.points[0] === 1 && !jar.waiting.length, `${spilt.length} crumbs`);
};

const play = (count: number, seed: number, watch?: (game: MidnightSnackGame, now: number, positions: Positions) => void) => {
    const game = gameOf(count, seed);
    const random = seeded(seed + 50);
    const runners: { [slot: number]: Point } = Object.fromEntries(game.slots.map((slot) => [slot, { ...game.starts[slot] }]));
    const goals: { [slot: number]: Point | undefined } = {};
    for (let now = goAt; now < game.endsAt; now += frame) {
        for (const slot of game.slots) {
            const goal = (goals[slot] = goals[slot] && apart(goals[slot], runners[slot]) > 8 && random() > 0.02 ? goals[slot] : game.crumbs[Math.floor(random() * game.crumbs.length)]);
            if (!goal || now < (game.caught[slot]?.at ?? -Infinity) + stunFor) continue;
            const off = apart(goal, runners[slot]) || 1;
            const move = Math.min(off, 15);
            runners[slot] = { x: runners[slot].x + ((goal.x - runners[slot].x) / off) * move, y: runners[slot].y + ((goal.y - runners[slot].y) / off) * move };
        }
        for (const effect of tickAt(game, now, runners)) if (effect.kind === "snap") runners[effect.slot] = { x: effect.x, y: effect.y };
        watch?.(game, now, runners);
    }
    return game;
};

const roundChecks = (check: Check, fakeContext: () => FakeContext) => {
    const [first, again] = [play(4, 7), play(4, 7)];
    check("the same seed plays the same game", isDeepStrictEqual(MidnightSnack.view(first), MidnightSnack.view(again)) && Object.values(first.points).some((points) => points > 10), JSON.stringify(first.points));

    const ranked = gameOf(4);
    Object.assign(ranked.points, { 0: 5, 1: 12, 2: 5, 3: 0 });
    Object.assign(ranked.times, { 0: 1, 1: 2, 2: 5, 3: 0 });
    const award = MidnightSnack.award(ranked);
    check("ranked by points, Cat Toy to the most times caught, 2 at least", MidnightSnack.standings(ranked).map(({ score }) => score).join() === "5,12,5,0" && award.title === "Cat Toy" && award.entries.map(({ slot, text }) => `${slot} ${text}`).join() === "1 2 Times Caught,2 5 Times Caught" && MidnightSnack.resultOf(ranked, 1) === "12 Points" && !MidnightSnack.done(ranked, ranked.endsAt - 1) && MidnightSnack.done(ranked, goAt + length));

    check("with bots a game takes 70 s", Math.abs(runBots(MidnightSnack, gameOf(2, 3), 3) - length) < frame * 2);

    const faults: string[] = [];
    const seen = { lit: 0, caught: 0, cheese: 0, eaten: 0 };
    let [largest, index] = [0, 0];
    const drawAt = (game: MidnightSnackGame, now: number, positions: Positions) => {
        const view = MidnightSnack.view(game);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(MidnightSnack.marks(game, now))) faults.push(`view at ${now.toFixed(0)}`);
        if (Object.values(positions).some((spot) => spot && isLit(view, spot, now))) seen.lit++;
        if (Object.values(view.caught).some((caught) => caught && now < caught.at + stunFor)) seen.caught++;
        if (view.crumbs.some((crumb) => crumb.cheese)) seen.cheese++;
        if (view.eaten.length) seen.eaten++;
        for (const you of [0, undefined]) MidnightSnack.draw(fakeContext(), view, { now, positions, you });
        const spots = MidnightSnack.luckySpots(game);
        if (!spots.length || spots.some((spot) => touchesAny(spot, runnerRadius, game.furniture))) faults.push("no lucky spot");
    };
    try {
        drawAt(gameOf(10, 3), goAt - 2000, {});
        play(10, 12, (game, now, positions) => index++ % 40 === 0 && drawAt(game, now, positions));
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("ten players' views survive JSON under 8000 bytes, and every moment draws", !faults.length && largest < 8000 && Object.values(seen).every((count) => count > 0), faults.slice(0, 3).join("; ") || `view ${largest} bytes, ${JSON.stringify(seen)}`);
};

export async function run({ check, fakeContext }: Harness) {
    layoutChecks(check);
    sightChecks(check);
    caughtChecks(check);
    lagChecks(check);
    eatChecks(check);
    roundChecks(check, fakeContext);
}

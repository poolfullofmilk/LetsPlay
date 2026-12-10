// Blend In, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Lags, MiniGame, Point, Position, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import BlendIn, { type BlendInGame, type BlendInView, type Crowd, botAt, botCost, botsAt, catchPoints, caughtReveal, caughtStun, crowdOf, firstPause, immuneFor, length, levelMost, missReveal, missStun, pauses, pedestalCount, pedestalDrift, pedestalGap, pedestalInset, pedestalShare, relightAfter, room, spawnLead, starCount, starReach, startGap, tacklePause, tackleReach, walkSpeed } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/BlendIn.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { newRunner, runnerRadius, startDash, step, sweep } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { hitFor } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);
const inRoom = (spot: Point) => spot.x >= room.left && spot.x <= room.right && spot.y >= room.top && spot.y <= room.bottom;

// A Room Corner, Clear Of Every Pedestal
const elsewhere: Point = { x: room.left, y: room.top };
const corners: Point[] = [elsewhere, { x: room.right, y: room.top }, { x: room.left, y: room.bottom }, { x: room.right, y: room.bottom }];

// The Corners Farthest From A Spot, Farthest First
const awayFrom = (spot: Point) => [...corners].sort((first, second) => apart(second, spot) - apart(first, spot));

const gameOf = (count: number, seed = 1): BlendInGame => BlendIn.start([...Array(count).keys()], seeded(seed), goAt);

// Only What A Check Needs, This Many Bots
const bare = (count: number, { crowd = 0, stars = false, seed = 1 } = {}) => {
    const game = gameOf(count, seed);
    game.crowd = { seed: game.crowd.seed, count: crowd };
    if (!stars) game.stars = {};
    return game;
};

const tickAt = (game: BlendInGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    BlendIn.tick(game, now, positions, lags, effects);
    return effects;
};

const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot}`] : [])).join();
const stuns = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "stun" ? [`${effect.slot} ${effect.until}`] : [])).join();
const nearest = <Spot extends Point>(from: Point, spots: readonly Spot[]) => spots.reduce<Spot | undefined>((best, spot) => (!best || apart(spot, from) < apart(best, from) ? spot : best), undefined);

// Fake Players: Everyone Chases Stars, Odd Hunt, Even Dash
const play = (count: number, seed: number, lags: Lags = {}, watch?: (game: BlendInGame, now: number, positions: Positions, effects: Effect[]) => void) => {
    const game = gameOf(count, seed);
    const random = seeded(seed + 900);
    const walls = BlendIn.control(BlendIn.view(game, goAt), 0).walls;
    const runners = game.slots.map((slot) => newRunner(game.starts[slot]));
    const aims = game.slots.map((slot): Point => ({ ...game.starts[slot] }));
    const prey = game.slots.map((): number | null => null);
    let effects: Effect[] = [];
    for (let now = goAt; now < game.endsAt; now += frame) {
        // Last Tick's Stuns, As The Board Applies Them
        for (const effect of effects) if (effect.kind === "stun") runners[effect.slot].stunUntil = effect.until;
        const view = BlendIn.view(game, now);
        const stars = Object.entries(view.stars).flatMap(([key, lit]) => (now >= lit ? [view.pedestals[Number(key)]] : []));
        const from = runners.map((runner) => ({ x: runner.x, y: runner.y }));
        for (const [slot, runner] of runners.entries()) {
            const star = nearest(runner, stars);
            if (star) aims[slot] = star;
            else if (apart(aims[slot], runner) < 1) aims[slot] = { x: between(random, room.left, room.right), y: between(random, room.top, room.bottom) };
            if (now >= runner.dashUntil) prey[slot] = null;
            const rival = nearest(
                runner,
                runners.filter((other) => other !== runner),
            );
            if (slot % 2 && rival && apart(rival, runner) < 110 && random() < 0.1 && startDash(runner, now)) prey[slot] = runners.indexOf(rival);
            else if (slot % 2 === 0 && random() < 0.003) startDash(runner, now);
            const hunted = prey[slot];
            step(runner, hunted === null ? aims[slot] : runners[hunted], frame, now, { speed: walkSpeed, walls });
        }
        const positions: Positions = Object.fromEntries(runners.map((runner, slot): [number, Position] => [slot, { x: runner.x, y: runner.y, dashing: now < runner.dashUntil, from: from[slot] }]));
        effects = [];
        BlendIn.tick(game, now, positions, lags, effects);
        watch?.(game, now, positions, effects);
    }
    return game;
};

const crowdChecks = (check: Check) => {
    const game = gameOf(10, 3);
    const view = BlendIn.view(game, goAt);
    check("the crowd is 12 bots plus 3 a player, 36 at most, the view holding only its seed and count", crowdOf(2) === 18 && crowdOf(5) === 27 && crowdOf(8) === 36 && crowdOf(10) === 36 && gameOf(2).crowd.count === 18 && game.crowd.count === 36 && Object.keys(view.crowd).join() === "seed,count" && view.crowd.seed === game.crowd.seed);

    // Standing Before Go, Off Within 2 S
    const bots = [...Array(game.crowd.count).keys()];
    const at = (index: number, now: number) => botAt(game.crowd, index, now, goAt, game.pedestals);
    const still = bots.every((index) => isDeepStrictEqual(at(index, goAt - 4000), at(index, goAt)) && isDeepStrictEqual(at(index, goAt - 1), at(index, goAt)) && inRoom(at(index, goAt)));
    const leaves = bots.map((index) => {
        let now = goAt;
        while (now < goAt + 5000 && isDeepStrictEqual(at(index, now), at(index, goAt))) now += 1;
        return now - goAt;
    });
    check("a bot stands on its first spot until Go and walks off within 2 s", still && Math.max(...leaves) <= firstPause[1] + 1 && Math.max(...leaves) - Math.min(...leaves) > 1000 && firstPause.join() === "0,2000", `left ${Math.min(...leaves)} to ${Math.max(...leaves)} ms after Go`);

    // The Whole Game And A Little Past Both Ends
    const times = [...Array(361).keys()].map((index) => goAt - 1000 + index * 170.3);
    const pathsOf = (crowd: Crowd, pedestals: readonly Point[], order: readonly number[]) => order.map((now) => bots.map((index) => botAt(crowd, index, now, goAt, pedestals)));
    const first = pathsOf(game.crowd, game.pedestals, times);
    const copy: BlendInView = JSON.parse(JSON.stringify(view));
    const walked = first[200].filter((spot, index) => apart(spot, first[0][index]) > 50).length;
    check("a bot's path is the same from a view that went through JSON", isDeepStrictEqual(copy, view) && isDeepStrictEqual(pathsOf(copy.crowd, copy.pedestals, times), first) && walked > 30, `${walked} of 36 bots well away from their first spot`);

    // The Memo Emptied By 12 Other Crowds, Then Asked Backwards
    for (let other = 1; other <= 12; other++) botsAt({ seed: game.crowd.seed + other, count: 36 }, goAt + 1000, goAt, game.pedestals);
    const backwards = pathsOf(game.crowd, game.pedestals, [...times].reverse()).reverse();
    const moved = game.pedestals.map((pedestal) => ({ x: pedestal.x, y: pedestal.y + 1 }));
    check("a bot's path is the same on a second run, asked backwards, and another under other pedestals", isDeepStrictEqual(backwards, first) && !isDeepStrictEqual(pathsOf(game.crowd, moved, times), first) && isDeepStrictEqual(pathsOf(game.crowd, game.pedestals, times), first));
};

const walkChecks = (check: Check) => {
    // Frame By Frame Through Three Whole Games
    const faults: string[] = [];
    const rests: number[] = [];
    const stride = (walkSpeed * frame) / 1000;
    let fastest = 0;
    let full = 0;
    let steps = 0;
    let stops = 0;
    let onPedestal = 0;
    for (const seed of [3, 4, 5]) {
        const game = gameOf(10, seed);
        for (let index = 0; index < game.crowd.count; index++) {
            let last = botAt(game.crowd, index, goAt, goAt, game.pedestals);
            let heading: Point | null = null;
            let rested = 0;
            let left = false;
            for (let now = goAt + frame; now <= goAt + length; now += frame) {
                const spot = botAt(game.crowd, index, now, goAt, game.pedestals);
                const gone = apart(spot, last);
                if (!inRoom(spot)) faults.push(`seed ${seed} bot ${index} left the room at ${now.toFixed(0)}`);
                if (gone > stride + 1e-9) faults.push(`seed ${seed} bot ${index} went ${gone.toFixed(2)} px in a frame`);
                // A Frame Landing On The Moment It Leaves Moves Nothing
                if (gone > 1e-6) {
                    const way = { x: (spot.x - last.x) / gone, y: (spot.y - last.y) / gone };
                    if (heading && Math.abs(way.x * heading.y - way.y * heading.x) > 1e-6) faults.push(`seed ${seed} bot ${index} turned mid walk at ${now.toFixed(0)}`);
                    if (left && rested > 0) rests.push(rested);
                    heading = way;
                    rested = 0;
                    left = true;
                    steps++;
                    fastest = Math.max(fastest, gone);
                    if (gone > stride * 0.999) full++;
                } else {
                    // A Stop Counts Once, Where The Rest Begins
                    if (left && rested === 0) {
                        stops++;
                        if (game.pedestals.some((pedestal) => Math.abs(spot.x - pedestal.x) <= pedestalDrift && Math.abs(spot.y - pedestal.y) <= pedestalDrift)) onPedestal++;
                    }
                    heading = null;
                    rested += frame;
                }
                last = spot;
            }
        }
    }
    check("a bot never leaves the room and never moves faster than 220 px/s between two frames, walking straight at that speed", !faults.length && fastest > stride * 0.999 && full > steps * 0.9 && walkSpeed === 220, faults.length ? faults.slice(0, 3).join("; ") : `${steps} steps, ${((fastest * 1000) / frame).toFixed(2)} px/s at most`);
    const shortest = Math.min(...rests);
    const longest = Math.max(...rests);
    check(
        "a bot rests 400 to 2600 ms between walks, about 60% of its stops within 30 px of a pedestal",
        shortest >= pauses[0] - frame * 2 && longest <= pauses[1] + frame && longest - shortest > 1800 && onPedestal / stops > pedestalShare - 0.06 && onPedestal / stops < pedestalShare + 0.08 && pauses.join() === "400,2600" && pedestalShare === 0.6 && pedestalDrift === 30,
        `${rests.length} rests of ${shortest.toFixed(0)} to ${longest.toFixed(0)} ms, ${((onPedestal / stops) * 100).toFixed(1)}% of ${stops} stops at a pedestal`,
    );
};

const layoutChecks = (check: Check) => {
    const faults: string[] = [];
    const startFaults: string[] = [];
    const layouts = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
        const game = gameOf(10, seed);
        layouts.add(JSON.stringify(game.pedestals));
        if (game.pedestals.length !== pedestalCount) faults.push(`seed ${seed} has ${game.pedestals.length} pedestals`);
        for (const [index, pedestal] of game.pedestals.entries()) {
            if (pedestal.x < room.left + pedestalInset || pedestal.x > room.right - pedestalInset || pedestal.y < room.top + pedestalInset || pedestal.y > room.bottom - pedestalInset) faults.push(`seed ${seed} pedestal ${index} near the wall`);
            if (game.pedestals.slice(index + 1).some((other) => apart(pedestal, other) < pedestalGap)) faults.push(`seed ${seed} pedestal ${index} near another`);
        }
        const starts = game.slots.map((slot) => game.starts[slot]);
        for (const [slot, start] of starts.entries()) {
            if (!inRoom(start)) startFaults.push(`seed ${seed} slot ${slot} starts outside`);
            if ([...starts.slice(slot + 1), ...game.pedestals].some((other) => apart(start, other) < startGap)) startFaults.push(`seed ${seed} slot ${slot} starts too near`);
        }
    }
    check("over 200 seeds 8 pedestals keep 120 px inside the room and 260 px from each other, fresh every game", !faults.length && layouts.size === 200 && pedestalCount === 8 && pedestalInset === 120 && pedestalGap === 260, faults.slice(0, 3).join("; "));

    // The Ring Of Spots Handed In Is Never Used
    const contract: MiniGame<BlendInGame, BlendInView> = BlendIn;
    const ring = Object.fromEntries([0, 1, 2, 3].map((slot) => [slot, { x: 960 + slot * 40, y: 576 }]));
    const handed = contract.start([0, 1, 2, 3], seeded(9), goAt, ring);
    check("over 200 seeds 10 players start in the room, 120 px from each other and every pedestal, never on the ring of spots handed in", !startFaults.length && startGap === 120 && isDeepStrictEqual(handed.starts, gameOf(4, 9).starts) && [0, 1, 2, 3].every((slot) => apart(handed.starts[slot], ring[slot]) > 1), startFaults.slice(0, 3).join("; "));

    const plain = gameOf(4, 9);
    const control = BlendIn.control(BlendIn.view(plain, goAt), 2);
    const edges = [sweep({ x: 200, y: 500 }, { x: 0, y: 500 }, runnerRadius, control.walls).x, sweep({ x: 1700, y: 500 }, { x: 1919, y: 500 }, runnerRadius, control.walls).x, sweep({ x: 900, y: 200 }, { x: 900, y: 80 }, runnerRadius, control.walls).y, sweep({ x: 900, y: 900 }, { x: 900, y: 1079 }, runnerRadius, control.walls).y];
    check("everyone walks at the crowd's 220 px/s from their own start, their centre kept to the room like a bot's", control.mode === "run" && control.speed === walkSpeed && control.at === plain.starts[2] && edges.every((edge, side) => Math.abs(edge - [room.left, room.right, room.top, room.bottom][side]) < 0.01), edges.map((edge) => edge.toFixed(2)).join(", "));
};

const starChecks = (check: Check) => {
    const game = bare(3, { stars: true, seed: 4 });
    const lit = Object.keys(game.stars).map(Number);
    const firsts = new Set([...Array(30).keys()].map((seed) => Object.keys(gameOf(2, seed + 1).stars).join()));
    check("three pedestals hold a star from Go, in the view only 150 ms ahead", lit.length === starCount && starCount === 3 && lit.every((index) => game.stars[index] === goAt) && !Object.keys(BlendIn.view(game, goAt - spawnLead - 1).stars).length && isDeepStrictEqual(BlendIn.view(game, goAt - spawnLead).stars, game.stars) && firsts.size > 10 && spawnLead === 150, `${firsts.size} first sets over 30 seeds`);

    // Not Before It Lights, Not From Afar, Nearer Of Two
    const pedestal = game.pedestals[lit[0]];
    const beside = (distance: number): Point => ({ x: pedestal.x + distance, y: pedestal.y });
    const takenAt = goAt + 100;
    const early = tickAt(game, goAt - frame, { 0: beside(10), 1: elsewhere, 2: elsewhere });
    const far = tickAt(game, goAt, { 0: beside(starReach + 1), 1: elsewhere, 2: elsewhere });
    const taken = tickAt(game, takenAt, { 0: beside(starReach), 1: beside(-20), 2: elsewhere });
    const view = BlendIn.view(game, takenAt);
    const alone = bare(1, { stars: true, seed: 4 });
    tickAt(alone, goAt, { 0: { x: alone.pedestals[lit[0]].x, y: alone.pedestals[lit[0]].y + starReach } });
    check(
        "a runner within 34 px of a lit pedestal takes its star: 1 point, a coin to them alone, a +1 there, the nearer of two",
        !early.length && !far.length && sounds(taken) === "coin 1" && taken.length === 1 && game.points[1] === 1 && game.points[0] === 0 && !(lit[0] in view.stars) && Object.keys(view.stars).length === 2 && isDeepStrictEqual(view.pops, [{ slot: 1, x: pedestal.x, y: pedestal.y, at: takenAt, points: 1 }]) && BlendIn.scoreOf(view, 1) === "1" && alone.points[0] === 1 && starReach === 34,
        sounds(taken),
    );

    // Nobody Near: Next Star A Second Later, Another Pedestal
    let seenAt = -1;
    let fresh = -1;
    for (let now = takenAt + frame; now < takenAt + 1500 && seenAt < 0; now += frame) {
        tickAt(game, now, { 0: elsewhere, 1: elsewhere, 2: elsewhere });
        fresh = Object.keys(BlendIn.view(game, now).stars).map(Number).find((index) => !lit.slice(1).includes(index)) ?? -1;
        if (fresh >= 0) seenAt = now;
    }
    // One Runner On Every Star As It Lights
    const chain = bare(1, { stars: true, seed: 6 });
    const relit: string[] = [];
    for (let now = goAt; now < goAt + 30000; now += frame) {
        const before = { ...chain.stars };
        const due = [...chain.relights];
        const target = Object.entries(chain.stars).find(([, at]) => now >= at)?.[0];
        tickAt(chain, now, { 0: target === undefined ? elsewhere : chain.pedestals[Number(target)] });
        // Each New Star Answers One Taken Before It Lights
        for (const index of Object.keys(chain.stars).map(Number).filter((key) => !(key in before))) {
            const cause = due.find((relight) => relight.at === chain.stars[index]);
            relit.push(cause && cause.from !== index ? "fine" : ` at ${now.toFixed(0)} pedestal ${index} after ${cause?.from}`);
        }
    }
    // A Star Taken Just Before The End Lights No Other
    const late = bare(1, { stars: true, seed: 4 });
    tickAt(late, late.endsAt - 500, { 0: late.pedestals[lit[0]] });
    for (let now = late.endsAt - 500 + frame; now < late.endsAt + 1000; now += frame) tickAt(late, now, { 0: elsewhere });
    check(
        "another pedestal lights 1 s after a star is taken, in the view 150 ms ahead, never the one just emptied and none after the end",
        game.stars[fresh] === takenAt + relightAfter && game.stars[fresh] - seenAt > spawnLead - frame && game.stars[fresh] - seenAt <= spawnLead && fresh !== lit[0] && relit.length > 20 && relit.every((line) => line === "fine") && chain.points[0] >= relit.length && late.points[0] === 1 && Object.keys(late.stars).length === starCount - 1 && relightAfter === 1000,
        `lit at ${game.stars[fresh]}, in the view at ${seenAt.toFixed(0)}; ${relit.length} relit in 30 s${relit.find((line) => line !== "fine") ?? ""}`,
    );
};

const tackleChecks = (check: Check) => {
    const now = goAt + 5000;
    const dasher: Position = { x: 500, y: 500, dashing: true, from: { x: 480, y: 500 } };
    const rival: Point = { x: 525, y: 500 };

    // A Dash Touching A Rival
    const game = bare(3);
    const effects = tickAt(game, now, { 0: dasher, 1: rival, 2: elsewhere });
    const view = BlendIn.view(game, now);
    check(
        "a dash touching a rival catches them: 2 points and a catch with hit for the dasher, the rival stunned 1.2 s with bump, revealed 2.5 s, immune 6 s",
        effects.length === 3 && stuns(effects) === `1 ${now + caughtStun}` && sounds(effects) === "hit 0,bump 1" && game.points[0] === catchPoints && game.catches[0] === 1 && game.points[1] === 0 && view.struck[1] === now && view.revealed[1] === now + caughtReveal && game.immune[1] === now + immuneFor && game.immune[0] === undefined && view.revealed[0] === undefined && isDeepStrictEqual(view.pops, [{ slot: 0, x: 525, y: 500, at: now, points: 2 }]) && BlendIn.scoreOf(view, 0) === "2" && [catchPoints, caughtStun, caughtReveal, immuneFor].join() === "2,1200,2500,6000",
        JSON.stringify(effects),
    );

    // Path Since Last Tick Counts, Snap Only At The End
    const pathed = (from: Point | undefined, dashing = true) => {
        const crossing = bare(2);
        const made = tickAt(crossing, now, { 0: { x: 470, y: 500, dashing, from }, 1: { x: 435, y: 520 } });
        return `${crossing.catches[0]}${made.length ? "!" : ""}`;
    };
    const touching = tickAt(bare(2), now, { 0: { x: 500, y: 500 }, 1: { x: 510, y: 500 } });
    check("a dash's whole path since the last tick counts, a path over 100 px only where it ends, and runners that only touch do nothing", pathed({ x: 400, y: 500 }) === "1!" && pathed({ x: 320, y: 500 }) === "0" && pathed(undefined) === "0" && pathed({ x: 400, y: 500 }, false) === "0" && !touching.length && tackleReach === 32, [pathed({ x: 400, y: 500 }), pathed({ x: 320, y: 500 }), pathed(undefined)].join(" "));

    // Immune For A While: Dash Passes Through, Stays Live
    const again = tickAt(game, now + 3000, { 0: dasher, 1: rival, 2: elsewhere });
    const kept = !again.length && game.points[0] === 2 && game.tackledUntil[0] === now + tacklePause;
    const later = tickAt(game, now + immuneFor, { 0: dasher, 1: rival, 2: elsewhere });
    const several = bare(4);
    const around = { 0: { x: 500, y: 500, dashing: true }, 1: { x: 520, y: 500 }, 2: { x: 500, y: 510 }, 3: elsewhere };
    tickAt(several, now, around);
    const nearer = several.immune[2] !== undefined && several.immune[1] === undefined;
    tickAt(several, now + tacklePause, around);
    check("a second tackle inside 6 s does nothing, after it catches again; of several rivals the nearest is caught, an immune one passed over", kept && sounds(later) === "hit 0,bump 1" && game.points[0] === 4 && game.catches[0] === 2 && nearer && several.immune[1] === now + tacklePause + immuneFor && several.points[0] === 4, `${game.points[0]} and ${several.points[0]} points`);

    // Two At Once, A Stunned Dasher, One Dash Judged Once
    const duel = bare(2);
    const both = tickAt(duel, now, { 0: { x: 500, y: 500, dashing: true }, 1: { x: 520, y: 500, dashing: true } });
    const level = sounds(both) === "hit 0,bump 1,hit 1,bump 0" && stuns(both) === `1 ${now + caughtStun},0 ${now + caughtStun}` && duel.points[0] === 2 && duel.points[1] === 2 && duel.immune[0] === now + immuneFor && duel.immune[1] === now + immuneFor;
    const dazed = bare(2);
    tickAt(dazed, now, { 0: dasher, 1: rival });
    const flailing = tickAt(dazed, now + caughtStun - 1, { 0: { x: 500, y: 500 }, 1: { ...rival, dashing: true } });
    const recovered = tickAt(dazed, now + caughtStun, { 0: { x: 500, y: 500 }, 1: { ...rival, dashing: true } });
    const once = bare(3);
    tickAt(once, now, { 0: dasher, 1: rival, 2: elsewhere });
    const onward = { 0: { x: 600, y: 500, dashing: true }, 1: elsewhere, 2: { x: 620, y: 500 } };
    const spent = tickAt(once, now + tacklePause - 1, onward);
    tickAt(once, now + tacklePause, onward);
    check("two dashing into each other in one tick both catch, a stunned player's dash catches nobody, and a dash that touched is not judged again for 550 ms", level && !flailing.length && sounds(recovered) === "hit 1,bump 0" && !spent.length && once.catches[0] === 2 && tacklePause === 550, `${sounds(both)}; ${once.catches[0]} catches`);
};

const botChecks = (check: Check) => {
    const now = goAt + 5000;

    // One Bot, And A Dash Into It With A Point
    const game = bare(2, { crowd: 1 });
    game.points[0] = 1;
    const bot = botAt(game.crowd, 0, now, goAt, game.pedestals);
    const dasher = { x: bot.x + 20, y: bot.y, dashing: true };
    const effects = tickAt(game, now, { 0: dasher, 1: awayFrom(bot)[0] });
    const view = BlendIn.view(game, now);
    const first = effects.length === 2 && stuns(effects) === `0 ${now + missStun}` && sounds(effects) === "miss 0" && game.points[0] === 0 && game.catches[0] === 0 && view.struck[0] === now && view.revealed[0] === now + missReveal && game.immune[0] === undefined && isDeepStrictEqual(view.pops, [{ slot: 0, x: Math.round(dasher.x), y: Math.round(dasher.y), at: now, points: -1 }]);
    // Again With Nothing To Lose
    const there = botAt(game.crowd, 0, now + 2000, goAt, game.pedestals);
    const broke = tickAt(game, now + 2000, { 0: { x: there.x, y: there.y + 20, dashing: true }, 1: awayFrom(there)[0] });
    check(
        "a dash touching a bot costs a point, never below 0: miss to them alone, stunned 1 s, revealed 3 s and not immune",
        first && sounds(broke) === "miss 0" && stuns(broke) === `0 ${now + 2000 + missStun}` && game.points[0] === 0 && !game.pops.length && game.revealed[0] === now + 2000 + missReveal && [botCost, missStun, missReveal].join() === "1,1000,3000",
        JSON.stringify(effects),
    );

    // A Rival In Reach Comes First, Open Floor Is Nothing
    const mixed = bare(2, { crowd: 1 });
    const caught = tickAt(mixed, now, { 0: dasher, 1: { x: bot.x + 40, y: bot.y } });
    const open = bare(2, { crowd: 1 });
    const [clear, other] = awayFrom(bot);
    const nothing = tickAt(open, now, { 0: { ...clear, dashing: true }, 1: other });
    check("a rival in reach is caught even beside a bot, and a dash into nothing does nothing and stays live", sounds(caught) === "hit 0,bump 1" && mixed.points[0] === 2 && !nothing.length && open.tackledUntil[0] === undefined && open.points[0] === 0);

    // Walking Bot With Nobody Near Where It Was Or Is
    const crowd = bare(2, { crowd: 36 }).crowd;
    const pedestals = bare(2, { crowd: 36 }).pedestals;
    const spots = [...Array(crowd.count).keys()].flatMap((index) => {
        const was = botAt(crowd, index, now - levelMost, goAt, pedestals);
        const is = botAt(crowd, index, now, goAt, pedestals);
        const gone = apart(was, is);
        if (gone < 20) return [];
        const behind = { x: was.x - ((is.x - was.x) / gone) * 28, y: was.y - ((is.y - was.y) / gone) * 28 };
        const ahead = { x: is.x + ((is.x - was.x) / gone) * 28, y: is.y + ((is.y - was.y) / gone) * 28 };
        const others = [now - levelMost, now].flatMap((time) => botsAt(crowd, time, goAt, pedestals).filter((bot, place) => place !== index));
        return others.every((bystander) => apart(bystander, behind) > 80 && apart(bystander, ahead) > 80) ? [{ behind, ahead }] : [];
    });
    const levelled = (lags: Lags, side: "behind" | "ahead", friendAway = false) => {
        const judged = bare(2, { crowd: 36 });
        if (friendAway) judged.away = new Set([1]);
        const spot = spots[0][side];
        return sounds(tickAt(judged, now, { 0: { ...spot, dashing: true }, 1: awayFrom(spot)[0] }, lags));
    };
    const slow = { 0: 66, 1: 166 };
    check(
        "bots are judged where they were the slowest friend's lag ago, 100 ms at most, an Away friend's lag counting for nothing",
        spots.length > 0 && levelled(slow, "behind") === "miss 0" && levelled(slow, "ahead") === "" && levelled({}, "behind") === "" && levelled({}, "ahead") === "miss 0" && levelled({ 0: 66, 1: 466 }, "behind") === "miss 0" && levelled(slow, "behind", true) === "" && levelMost === 100,
        `${spots.length} lone walking bots; ${[levelled(slow, "behind"), levelled(slow, "ahead"), levelled({}, "behind"), levelled({}, "ahead")].join("|")}`,
    );
};

const roundChecks = (check: Check) => {
    const now = goAt + 5000;

    // Away Player In A Dash's Way: Nothing Happens
    const away = bare(3, { stars: true });
    const star = away.pedestals[Number(Object.keys(away.stars)[0])];
    const positions = { 0: { x: star.x + 45, y: star.y, dashing: true, from: { x: star.x + 85, y: star.y } }, 1: { x: star.x + 20, y: star.y }, 2: elsewhere };
    away.away = new Set([1]);
    const idle = tickAt(away, now, positions);
    const lunge = tickAt(away, now + frame, { 0: { x: star.x + 45, y: star.y }, 1: { x: star.x + 20, y: star.y, dashing: true }, 2: elsewhere });
    const listed = BlendIn.view(away, now).away.join() === "1" && Object.keys(away.stars).length === starCount && away.tackledUntil[0] === undefined;
    away.away = new Set();
    const back = tickAt(away, now + frame * 2, positions);
    check("an Away player takes no star, cannot be caught and catches nobody, back they do", !idle.length && !lunge.length && listed && sounds(back) === "coin 1,hit 0,bump 1" && away.points[1] === 1 && away.points[0] === 2 && !BlendIn.view(away, now + frame * 2).away.length, sounds(back));

    // Hidden Before Go, In Play, Stunned And Revealed
    const marked = bare(4);
    const hidden = () => {
        const marks = BlendIn.marks(marked);
        return marked.slots.every((slot) => isDeepStrictEqual(marks[slot], { hidden: true })) && Object.keys(marks).length === marked.slots.length;
    };
    const before = hidden();
    tickAt(marked, now, { 0: { x: 500, y: 500, dashing: true }, 1: { x: 520, y: 500 }, 2: elsewhere, 3: elsewhere });
    const caught = hidden() && BlendIn.view(marked, now + 100).revealed[1] === now + caughtReveal && marked.stunned[1] === now + caughtStun;
    tickAt(marked, now + caughtReveal, { 0: elsewhere, 1: { x: 520, y: 500 }, 2: elsewhere, 3: elsewhere });
    const ended = BlendIn.view(marked, now + caughtReveal);
    check("every slot is hidden in marks all game, a stunned and revealed player too, and a reveal leaves the view as it ends", before && caught && hidden() && !(1 in ended.revealed) && !(1 in ended.struck));

    // Ranked By Points, Sherlock To The Most Catches
    const ranked = gameOf(4, 5);
    Object.assign(ranked.points, { 0: 3, 1: 7, 2: 3, 3: 1 });
    Object.assign(ranked.catches, { 0: 1, 1: 3, 2: 0, 3: 0 });
    const award = BlendIn.award(ranked);
    const scores = BlendIn.standings(ranked).map((standing) => standing.score).join();
    const texts = ranked.slots.map((slot) => BlendIn.resultOf(ranked, slot)).join();
    ranked.slots = [0, 2, 3];
    const facts = BlendIn.id === "blendIn" && BlendIn.title === "Blend In" && BlendIn.rule === "Hide in the crowd, grab stars, dash to tackle a rival" && BlendIn.rule.length <= 70 && BlendIn.blurb === "Hide in the crowd, catch rivals" && BlendIn.track === "think" && BlendIn.mouse === "run" && BlendIn.level === true;
    check(
        "ranked by points, Sherlock to the most catches, a leaver out of both; 60 s from Go on the think loop, levelled",
        scores === "3,7,3,1" && texts === "3 Points,7 Points,3 Points,1 Point" && BlendIn.scoreOf(BlendIn.view(ranked, goAt), 1) === "7" && award.title === "Sherlock" && !award.lowest && award.lines.join("|") === "Knew exactly who was who|Nobody fooled them" && award.entries.map((entry) => `${entry.slot} ${entry.value} ${entry.text}`).join() === "0 1 1 Catch,1 3 3 Catches" && BlendIn.standings(ranked).map((standing) => standing.slot).join() === "0,2,3" && BlendIn.award(ranked).entries.length === 1 && facts && ranked.endsAt === goAt + length && length === 60000 && !BlendIn.done(ranked, ranked.endsAt - 1) && BlendIn.done(ranked, ranked.endsAt),
        `${scores}; ${texts}`,
    );
};

const wholeChecks = (check: Check, fakeContext: () => FakeContext) => {
    for (const count of [2, 10]) {
        const faults: string[] = [];
        const seen = { warm: 0, lit: 0, star: 0, caught: 0, missed: 0, shown: 0, burst: 0 };
        const players = names.slice(0, count).map((name, slot) => ({ slot, name }));
        const lags = { 0: 66, 1: 90, 2: 150, 3: 400 };
        let largest = 0;
        let calls = 0;
        let changes = 0;
        let ticks = 0;
        let lowest = 0;
        let last = "";
        const drawAt = (game: BlendInGame, now: number, positions: Positions) => {
            const view = BlendIn.view(game, now);
            const marks = BlendIn.marks(game);
            const text = JSON.stringify(view);
            largest = Math.max(largest, text.length);
            if (!isDeepStrictEqual(view, JSON.parse(text)) || !isDeepStrictEqual(marks, JSON.parse(JSON.stringify(marks)))) faults.push(`view at ${now.toFixed(0)}`);
            if (!game.slots.every((slot) => marks[slot]?.hidden)) faults.push(`marks at ${now.toFixed(0)}`);
            if (now < goAt) seen.warm++;
            if (Object.values(view.stars).some((lit) => now >= lit)) seen.lit++;
            for (const pop of view.pops) seen[pop.points === 1 ? "star" : pop.points > 0 ? "caught" : "missed"]++;
            if (Object.keys(view.revealed).length) seen.shown++;
            if (Object.values(view.struck).some((struck) => struck !== undefined && now < struck + hitFor)) seen.burst++;
            // The Host, A Friend, The Last Seat And Someone Watching
            for (const you of [0, 1, count - 1, 11]) {
                const context = fakeContext();
                BlendIn.draw(context, view, { now: now - (you ? 40 : 0), positions, you, players });
                calls += context.calls.count;
                const control = BlendIn.control(view, you);
                if (control.mode !== "run" || control.speed !== walkSpeed || BlendIn.scoreOf(view, you) !== String(game.points[you] ?? 0)) faults.push(`control or score at ${now.toFixed(0)}`);
            }
        };
        let game = gameOf(count, 12);
        try {
            drawAt(game, goAt - 2000, {});
            drawAt(game, goAt - 100, game.starts);
            game = play(count, 12, lags, (running, now, positions, effects) => {
                const text = JSON.stringify(BlendIn.view(running, now));
                if (text !== last) changes++;
                last = text;
                lowest = Math.min(lowest, ...running.slots.map((slot) => running.points[slot]));
                if (running.slots.some((slot) => !inRoom(positions[slot]!))) faults.push(`a runner outside the room at ${now.toFixed(0)}`);
                if (ticks++ % 20 === 0 || effects.length) drawAt(running, now, positions);
            });
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
        }
        const again = play(count, 12, lags);
        const total = (bySlot: { [slot: number]: number }) => game.slots.reduce((sum, slot) => sum + bySlot[slot], 0);
        // Stars Taken, Rivals Caught, Bots Hit, No Score Below 0
        const played = total(game.points) > 10 && total(game.catches) > 0 && seen.missed > 0 && lowest === 0 && changes < ticks / 4;
        check(
            `a whole game with ${count} fake players ticks, views and draws on four pages in every phase, the view surviving JSON under 8,000 bytes and changing on few ticks, ending at 60 s`,
            !faults.length && largest < 8000 && calls > 0 && Object.values(seen).every((times) => times > 0) && played && BlendIn.done(game, goAt + length) && isDeepStrictEqual(BlendIn.view(again, goAt + length), BlendIn.view(game, goAt + length)) && isDeepStrictEqual(again.catches, game.catches),
            faults.length ? [...new Set(faults)].slice(0, 3).join("; ") : `view ${largest} bytes, ${JSON.stringify(seen)}, ${total(game.points)} points, ${total(game.catches)} catches, ${changes} view changes in ${ticks} ticks`,
        );
    }
};

export async function run({ check, fakeContext }: Harness) {
    crowdChecks(check);
    walkChecks(check);
    layoutChecks(check);
    starChecks(check);
    tackleChecks(check);
    botChecks(check);
    roundChecks(check);
    wholeChecks(check, fakeContext);
}

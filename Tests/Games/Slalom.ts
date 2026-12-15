// Slalom, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Lags, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import Slalom, {
    type Course,
    type SlalomGame,
    courseLeft,
    courseOf,
    courseRight,
    easiestReach,
    endRoom,
    firstGate,
    gateAt,
    hardestReach,
    leastMove,
    length,
    lineAt,
    lineY,
    narrowest,
    projected,
    quickestGap,
    slowestGap,
    stunFor,
    swingEvery,
    swingFor,
    swingFrom,
    swingWidth,
    treeClear,
    trunk,
    widest,
} from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/Slalom.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { runnerRadius, runnerSpeed, sweep } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed = 1): SlalomGame => Slalom.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));

// The Racing Line: Straight From Gate Centre To Gate Centre
const lineOf = (course: Course, now: number) => {
    const gates = course.gates;
    const next = gates.findIndex((gate) => gate.at > now);
    if (next <= 0) return next === 0 ? gates[0].x : gates.at(-1)!.x;
    return lineAt(gates[next - 1], gates[next], now);
};

// Ticks The Host At 60 Hz, Keeping Effects
const simulate = (game: SlalomGame, from: number, to: number, positionsAt: (now: number) => Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) Slalom.tick(game, now, positionsAt(now), lags, effects);
    return effects;
};

// One Gate At 6 S, One Tree At 8 S
const plainOf = (count: number) => {
    const game = gameOf(count);
    game.course = { gates: [{ at: goAt + 6000, x: 960, gap: 300, swing: 0 }], trees: [{ at: goAt + 8000, x: 600 }] };
    return game;
};

const courseChecks = (check: Check) => {
    const faults: string[] = [];
    const courses = slotsOf(200).map((seed) => courseOf(seeded(seed + 1), goAt));
    for (const course of courses) {
        const gates = course.gates;
        if (gates[0].at !== goAt + firstGate || gates[0].x !== 960 || gates.at(-1)!.at > goAt + length - endRoom) faults.push("ends");
        if (gates[0].gap !== widest || gates.at(-1)!.gap !== narrowest) faults.push("gaps");
        for (const [index, gate] of gates.entries()) {
            if (gate.x < courseLeft || gate.x > courseRight) faults.push(`x ${gate.x}`);
            if (index === 0) continue;
            const before = gates[index - 1];
            const apart = gate.at - before.at;
            const move = Math.abs(gate.x - before.x);
            const share = easiestReach + ((hardestReach - easiestReach) * index) / (gates.length - 1);
            if (move < leastMove || move > (share * runnerSpeed * (apart + 1)) / 1000) faults.push(`move ${move} in ${apart}`);
            if (gate.gap > before.gap) faults.push("gap grows");
            if (index > 1 && apart > before.at - gates[index - 2].at + 1) faults.push("time grows");
        }
        const [first, last] = [gates[1].at - gates[0].at, gates.at(-1)!.at - gates.at(-2)!.at];
        if (first !== slowestGap || Math.abs(last - quickestGap) > 1) faults.push(`times ${first} to ${last}`);
    }
    check("over 200 seeds every gate is reachable from the last, 220 px over at least, inside x 300 to 1620, gaps 220 to 100, every 1000 to 540 ms, the last 500 ms before the end", !faults.length, faults.slice(0, 3).join("; ") || `${courses[0].gates.length} gates`);

    // A Swinging Gate Meets The Line At Its x
    const still = courses.every((course) => course.gates.every((gate, index) => Math.abs(gate.swing) === (index >= swingFrom && (index - swingFrom) % swingEvery === 0 ? swingWidth : 0)));
    const swinging = courses[0].gates[swingFrom];
    const turns = [0, 1 / 4, 1 / 2, 3 / 4].map((share) => Math.round(gateAt(swinging, swinging.at - swingFor * share) - swinging.x));
    check("every second gate from the 13th swings 150 px each way and stands at its own x as it reaches the line", still && isDeepStrictEqual(turns.map(Math.abs), [0, swingWidth, 0, swingWidth]) && turns[1] === -turns[3] && courses[0].gates.slice(0, swingFrom).every((gate) => gateAt(gate, gate.at - 700) === gate.x), turns.join());

    // On The Racing Line: Every Gate, No Tree
    let trees = 0;
    let fastest = 0;
    const misses: string[] = [];
    for (const [seed, course] of courses.slice(0, 40).entries()) {
        trees += course.trees.length;
        if (course.trees.some((tree) => Math.abs(tree.x - lineOf(course, tree.at)) < treeClear)) misses.push(`seed ${seed} tree`);
        const game = gameOf(4, seed + 1);
        let last = lineOf(game.course, goAt);
        const effects = simulate(game, goAt, goAt + length, (now) => {
            const x = lineOf(game.course, now);
            fastest = Math.max(fastest, (Math.abs(x - last) * 1000) / frame);
            last = x;
            return Object.fromEntries(game.slots.map((slot) => [slot, { x, y: lineY }]));
        });
        if (game.slots.some((slot) => game.points[slot] !== game.course.gates.length) || effects.some((effect) => effect.kind === "stun")) misses.push(`seed ${seed} run`);
    }
    check("every tree stands 110 px from the line between its gates, and skiing that line clears every gate and touches no tree", !misses.length && trees > 1200 && fastest <= runnerSpeed * hardestReach + 1, misses.slice(0, 3).join("; ") || `${trees} trees, ${fastest.toFixed(0)} px/s at most`);

    const same = isDeepStrictEqual(courseOf(seeded(9), goAt), courseOf(seeded(9), goAt)) && !isDeepStrictEqual(courseOf(seeded(9), goAt), courseOf(seeded(10), goAt));
    const view = Slalom.view(gameOf(10, 3));
    check("one seed lays the same course, another a new one, and the whole course survives JSON in a view under 8,000 bytes", same && survivesJson(view) && JSON.stringify(view).length < 8000, `${JSON.stringify(view).length} bytes`);
};

const wallChecks = (check: Check) => {
    const game = gameOf(3);
    const view = Slalom.view(game);
    const control = Slalom.control(view, 1);
    const up = sweep({ x: 960, y: lineY }, { x: 1400, y: 300 }, runnerRadius, control.walls);
    const down = sweep({ x: 960, y: lineY }, { x: 600, y: 1060 }, runnerRadius, control.walls);
    const starts = slotsOf(3).map((slot) => Slalom.control(view, slot).at);
    const spread = isDeepStrictEqual(starts, [
        { x: 480, y: lineY },
        { x: 960, y: lineY },
        { x: 1440, y: lineY },
    ]);
    check("the walls leave only the line at y 900 to slide along, starts spread from x 480 to 1440", control.mode === "run" && Math.abs(up.y - lineY) < 3 && Math.abs(down.y - lineY) < 3 && up.x > 1100 && down.x < 800 && spread, `${up.x.toFixed(0)},${up.y.toFixed(1)} ${down.x.toFixed(0)},${down.y.toFixed(1)}`);
};

const judgeChecks = (check: Check) => {
    // Through At The Gap's Edge, A Pixel Past Misses
    const edgeOf = (x: number) => {
        const game = plainOf(2);
        const effects = simulate(game, goAt, goAt + 6100, () => ({ 0: { x, y: lineY }, 1: { x: 400, y: lineY } }));
        return { points: game.points[0], runs: game.runs[0], sounds: effects.filter((effect) => effect.kind === "sound" && effect.slot === 0).map((effect) => (effect.kind === "sound" ? effect.name : "")) };
    };
    const inside = edgeOf(960 + 150);
    const outside = edgeOf(960 - 151);
    check("a centre within half the gap is through, a point and coin to them alone, a pixel past is a miss", inside.points === 1 && inside.runs === "1" && isDeepStrictEqual(inside.sounds, ["coin"]) && outside.points === 0 && outside.runs === "0" && isDeepStrictEqual(outside.sounds, ["miss"]), JSON.stringify([inside, outside]));

    // A Far Friend Inside 100 Ms After The Gate's Time
    const far = plainOf(2);
    const lags = { 0: 16, 1: 140 };
    const gateAt = goAt + 6000;
    simulate(far, goAt, gateAt + 200, (now) => ({ 0: { x: now < gateAt + 1 ? 960 : 400, y: lineY }, 1: { x: now < gateAt + 100 ? 400 : 960, y: lineY } }), lags);
    check("a gate is judged at its time plus the runner's lag beyond the host's, 100 ms at most, the host at once", far.points[0] === 1 && far.points[1] === 1, JSON.stringify(far.points));

    // Within 60 Px Of A Tree Stuns 700 Ms
    const tree = plainOf(3);
    const treeAt = goAt + 8000;
    const effects = simulate(tree, goAt + 7000, treeAt + 100, () => ({ 0: { x: 600 + trunk + runnerRadius - 1, y: lineY }, 1: { x: 600 - trunk - runnerRadius, y: lineY }, 2: { x: 600, y: lineY } }));
    tree.away = new Set([2]);
    const stunned = tree.stunnedAt[0];
    const stuns = effects.filter((effect) => effect.kind === "stun");
    const marks = stunned === undefined ? {} : Slalom.marks!(tree, stunned + stunFor - 1);
    check(
        "a runner within 60 px of a tree is knocked dizzy: stunned 700 ms, marked, bump to them alone",
        stuns.length === 2 && stuns.every((effect) => effect.kind === "stun" && effect.until - stunned! === stunFor) && marks[0]?.stunned === true && marks[1] === undefined && Slalom.marks!(tree, stunned! + stunFor)[0] === undefined && effects.some((effect) => effect.kind === "sound" && effect.name === "bump" && effect.slot === 0),
        JSON.stringify(stuns),
    );
};

const streakChecks = (check: Check) => {
    // Through, Through, Missed, Then Three Through
    const game = gameOf(2);
    game.course = { gates: [1, 2, 3, 4, 5, 6].map((second) => ({ at: goAt + second * 1000, x: 960, gap: 300, swing: 0 })), trees: [] };
    simulate(game, goAt, goAt + 6500, (now) => ({ 0: { x: now > goAt + 2500 && now < goAt + 3500 ? 400 : 960, y: lineY } }));
    const award = Slalom.award(game);
    check("streaks grow through gates and end at a miss, the best kept", game.runs[0] === "110111" && game.best[0] === 3 && game.streak[0] === 3 && game.points[0] === 5 && game.runs[1] === "------" && award.entries.length === 1, game.runs[0]);

    // Away Runners Score Nothing And Are Never Stunned
    const away = gameOf(3, 4);
    away.away = new Set([2]);
    const effects = simulate(away, goAt, goAt + length, (now) => Object.fromEntries(slotsOf(3).map((slot) => [slot, { x: lineOf(away.course, now), y: lineY }])));
    check("Away runners score nothing and are never stunned", away.points[2] === 0 && away.points[0] === away.course.gates.length && !effects.some((effect) => effect.slot === 2) && /^-+$/.test(away.runs[2]));
};

const projectChecks = (check: Check) => {
    const near = projected(1500, 0);
    const middle = projected(1500, 1);
    const far = projected(1500, 2.6);
    const shrinks = [0, 0.5, 1, 1.5, 2, 2.6].map((seconds) => projected(1500, seconds).scale).every((scale, index, all) => index === 0 || scale < all[index - 1]);
    check("projected puts 0 s on the line at full size and shrinks toward the horizon with distance", near.x === 1500 && near.y === lineY && near.scale === 1 && shrinks && middle.x < 1500 && far.y < 330 && far.y > 190 && Math.abs(far.x - 960) < 110, `${far.x.toFixed(0)}, ${far.y.toFixed(0)} at 2.6 s`);
};

const rankChecks = (check: Check) => {
    const game = gameOf(4);
    Object.assign(game.points, { 0: 20, 1: 1, 2: 20, 3: 0 });
    Object.assign(game.best, { 0: 12, 1: 1, 2: 3, 3: 0 });
    const scores = Slalom.standings(game).map((standing) => standing.score).join();
    const view = Slalom.view(game);
    const texts = [Slalom.resultOf(game, 0), Slalom.resultOf(game, 1), Slalom.scoreOf(view, 0)].join();
    const award = Slalom.award(game);
    const clean = award.title === "Clean Run" && !award.lowest && award.entries.map((entry) => `${entry.slot} ${entry.value} ${entry.text}`).join() === "0 12 12 in a Row,2 3 3 in a Row";
    check("ranked by gates, ties shared, the pill the gates, Clean Run for 3 in a row or more", scores === "20,1,20,0" && texts === "20 Gates,1 Gate,20" && clean && Slalom.done(game, goAt + length) && !Slalom.done(game, goAt + length - 1), texts);
};

// The Same Luck For The Same Key, Like Bot.ts
const luckOf = (seed: number) => (key: string | number) => seeded([...`${seed} ${key}`].reduce((hash, letter) => Math.imul(hash ^ letter.codePointAt(0)!, 16777619) >>> 0, 2166136261))();

// The Game's Own Bots, No Faster Than A Runner
const botsOf = (game: SlalomGame, seed: number) => {
    const lucks = game.slots.map((slot) => luckOf(seed * 100 + slot));
    const spots = Object.fromEntries(game.slots.map((slot) => [slot, { ...game.starts[slot] }]));
    const reach = (runnerSpeed * frame) / 1000;
    return (now: number): Positions => {
        const view = Slalom.view(game);
        const marks = Slalom.marks(game, now);
        for (const slot of game.slots) {
            const move = Slalom.bot(view, { slot, now, at: { ...spots[slot] }, positions: {}, luck: lucks[slot] });
            if (move && !marks[slot]?.stunned) spots[slot].x += Math.max(-reach, Math.min(reach, move.x - spots[slot].x));
        }
        return Object.fromEntries(game.slots.filter((slot) => !game.away?.has(slot)).map((slot) => [slot, { ...spots[slot] }]));
    };
};

const botChecks = (check: Check) => {
    const gates: number[] = [];
    for (let seed = 1; seed <= 20; seed++) {
        const game = gameOf(6, seed);
        simulate(game, goAt, goAt + length, botsOf(game, seed));
        gates.push(...game.slots.map((slot) => game.points[slot]));
    }
    gates.sort((first, second) => first - second);
    const middle = gates[gates.length / 2];
    check("bots clear over half of the 55 gates, never all of them", middle >= 27 && middle <= 38 && gates[0] >= 15 && gates.at(-1)! <= 48, `${gates[0]} to ${gates.at(-1)} gates, ${middle} in the middle`);
};

// A Whole Bot Game, Every Page Drawn
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 50 + count);
    const bots = botsOf(game, count);
    const lags = Object.fromEntries(slotsOf(count).map((slot) => [slot, 16 + slot * 15]));
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    let now = goAt - 1500;
    for (; !Slalom.done(game, now); now += frame) {
        game.away = new Set(count > 2 && now > goAt + 10000 && now < goAt + 16000 ? [count - 1] : []);
        const positions = now >= goAt ? bots(now) : Object.fromEntries(game.slots.map((slot) => [slot, game.starts[slot]]));
        const effects: Effect[] = [];
        if (now >= goAt) Slalom.tick(game, now, positions, lags, effects);
        if (Math.round(now / frame) % 6) continue;
        const view = Slalom.view(game);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(Slalom.marks!(game, now))) faults.push("view");
        for (const you of [0, count - 1, 9]) {
            try {
                const context = fakeContext();
                Slalom.draw(context, view, { now, you, positions });
                calls += context.calls.count;
                if (Slalom.control(view, you).mode !== "run") faults.push("control");
                Slalom.scoreOf(view, you);
            } catch (error) {
                faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
            }
        }
    }
    const points = game.slots.map((slot) => game.points[slot]);
    const judged = game.slots.every((slot) => game.runs[slot].length === game.course.gates.length);
    check(
        `a whole game with ${count} players runs, views and draws on every page, done at 45 s`,
        !faults.length && judged && Math.abs(now - (goAt + length)) <= frame && Math.max(...points) > 10 && largest < 8000 && calls > 1000 && Slalom.standings(game).length === count,
        faults.length ? [...new Set(faults)].join("; ") : `gates ${points.join(", ")}, view ${largest} bytes`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    courseChecks(check);
    wallChecks(check);
    judgeChecks(check);
    streakChecks(check);
    projectChecks(check);
    rankChecks(check);
    botChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

// Lap Dash, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Lags, Point, Position, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import LapDash, { type LapDashGame, boostFor, boostSpeed, centre, field, gridFrom, gridRows, island, lanes, length, padApart, padRadius, postApart, postFrom, postRadius, postRoom, postTo, restFor, speed } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/LapDash.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { runnerRadius, sweep, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed = 1): LapDashGame => LapDash.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot ?? ""}`.trim()] : [])).join();

const tickAt = (game: LapDashGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    LapDash.tick(game, now, positions, lags, effects);
    return effects;
};

// A Spot On An Ellipse Through Every Lane's Middle
const roadAt = (angle: number): Point => ({ x: centre.x + Math.cos(angle) * (centre.x - lanes.left), y: centre.y + Math.sin(angle) * (lanes.bottom - centre.y) });

// Leads A Runner Round The Island, Fed Every Tick
const lead = (game: LapDashGame, slot: number, from: number, turns: number, at: number) => {
    const steps = 240;
    for (let step = 0; step <= steps; step++) tickAt(game, at + step * frame, { [slot]: roadAt(from + (turns * Math.PI * 2 * step) / steps) });
    return at + steps * frame;
};

// Outside The Rounded Corners Of The Island's Box
const outsideCorners = (spot: Point) => {
    const cornerX = Math.min(Math.max(spot.x, island.left + island.radius), island.right - island.radius);
    const cornerY = Math.min(Math.max(spot.y, island.top + island.radius), island.bottom - island.radius);
    return Math.hypot(spot.x - cornerX, spot.y - cornerY) > island.radius;
};

const layoutChecks = (check: Check) => {
    const faults: string[] = [];
    for (let seed = 1; seed <= 200; seed++) {
        const game = gameOf(10, seed);
        const view = LapDash.view(game);
        for (const [lane, posts] of [
            [lanes.top, view.posts.filter((post) => post.y < centre.y)],
            [lanes.bottom, view.posts.filter((post) => post.y > centre.y)],
        ] as const) {
            if (posts.length !== 2 || Math.abs(posts[0].x - posts[1].x) < postApart) faults.push(`seed ${seed} spacing`);
            for (const post of posts) {
                const room = Math.min(post.y - post.radius - (lane - 135), lane + 135 - post.y - post.radius);
                if (room < postRoom || post.x < postFrom || post.x > postTo || post.radius !== postRadius) faults.push(`seed ${seed} post ${JSON.stringify(post)} room ${room}`);
            }
        }
        for (const pad of view.pads) {
            if (touchesAny(pad, padRadius, view.walls)) faults.push(`seed ${seed} pad ${pad.x}`);
            if (pad.y === lanes.top && view.posts.some((post) => Math.hypot(post.x - pad.x, post.y - pad.y) < padApart)) faults.push(`seed ${seed} top pad near a post`);
        }
        for (const start of Object.values(view.starts)) if (touchesAny(start, runnerRadius * 2, view.walls) || view.pads.some((pad) => Math.hypot(pad.x - start.x, pad.y - start.y) < padRadius + runnerRadius * 2)) faults.push(`seed ${seed} start ${start.x}`);
        if (view.walls.length !== 14) faults.push(`seed ${seed} walls`);
    }
    check("over 200 seeds every post keeps 80 px free on both sides and its spacing, pads sit on the road clear of everything, the start grid is clear", !faults.length && postRoom === 80, faults.slice(0, 3).join("; "));
    const game = gameOf(10, 3);
    const starts = Object.values(game.starts);
    const grid = starts.length === 10 && starts[0].x === gridFrom && starts[0].y === gridRows[0] && starts[9].x === 1040 && starts[9].y === gridRows[1];
    check("the start grid is two rows of five in the bottom lane, everyone facing left", grid && LapDash.control(LapDash.view(game), 0, goAt).steer?.heading === Math.PI);

    // No Way Across The Island And No Hole In It
    const walls = LapDash.view(game).walls;
    const stopped = [island.left + island.radius, 700, 960, 1300, island.right - island.radius].map((x) => sweep({ x, y: lanes.bottom }, { x, y: lanes.top }, runnerRadius, walls).y);
    const holes = slotsOf(56 * 17).filter((index) => {
        const spot = { x: island.left + 30 + (index % 56) * 20, y: island.top + 30 + Math.floor(index / 56) * 18 };
        return !outsideCorners(spot) && !touchesAny(spot, 1, walls);
    });
    check("the walls leave no way across the island", stopped.every((y) => y >= island.bottom + runnerRadius - 0.5) && !holes.length, `${stopped.map((y) => y.toFixed(0)).join()}, ${holes.length} holes`);
    const outside = [sweep({ x: 960, y: 200 }, { x: 960, y: 0 }, runnerRadius, walls).y, sweep({ x: 200, y: 545 }, { x: 0, y: 545 }, runnerRadius, walls).x];
    check("the outer walls keep runners on the road", outside[0] >= field.top + runnerRadius - 0.5 && outside[1] >= field.left + runnerRadius - 0.5, outside.map((value) => value.toFixed(0)).join());
};

const lapChecks = (check: Check) => {
    const clockwise = gameOf(2);
    lead(clockwise, 0, Math.PI / 2, 1, goAt);
    const back = gameOf(2);
    lead(back, 1, Math.PI / 2, -1, goAt);
    check("a runner led once round clockwise gains 1 lap, counter-clockwise loses it", Math.abs(clockwise.progress[0] - 1) < 0.02 && Math.abs(back.progress[1] + 1) < 0.02 && clockwise.laps[0] === 1, `${clockwise.progress[0].toFixed(3)}, ${back.progress[1].toFixed(3)}`);
    const snap = gameOf(2);
    tickAt(snap, goAt, { 0: roadAt(Math.PI / 2) });
    tickAt(snap, goAt + frame, { 0: roadAt(Math.PI / 2 + 0.6) });
    const leap = snap.progress[0];
    tickAt(snap, goAt + frame * 2, { 0: roadAt(Math.PI / 2 + 0.61) });
    check("a snap of more than 200 px adds nothing", leap === 0 && snap.progress[0] > 0 && snap.progress[0] < 0.01);
};

const padChecks = (check: Check) => {
    const game = gameOf(3);
    const pad = game.pads[0];
    const near = { x: pad.x, y: pad.y + 20 };
    const far = { x: pad.x, y: pad.y + 50 };
    const effects = tickAt(game, goAt + 1000, { 0: far, 1: near });
    const view = LapDash.view(game);
    const boosted = sounds(effects) === "dash 1" && view.boosted[1] === goAt + 1000 + boostFor && pad.readyAt === goAt + 1000 + restFor && view.boosted[0] === undefined;
    const speeds = [LapDash.control(view, 1, goAt + 1000 + boostFor - 1).speed, LapDash.control(view, 1, goAt + 1000 + boostFor).speed, LapDash.control(view, 0, goAt + 1000).speed];
    check("the nearer runner touching a ready pad is boosted 1.5 s with a dash to them, 760 px/s then 560", boosted && speeds.join() === `${boostSpeed},${speed},${speed}`, `${sounds(effects)} ${speeds.join()}`);
    const resting = tickAt(game, goAt + 1000 + restFor - 1, { 0: pad });
    const ready = tickAt(game, goAt + 1000 + restFor, { 0: pad });
    tickAt(game, goAt + 1000 + boostFor + 10, {});
    check("the pad rests 3 s, then boosts again, and a spent boost leaves the view", !resting.length && sounds(ready) === "dash 0" && LapDash.view(game).boosted[1] === undefined);
    // A Friend's Boost Lasts Their Extra Lag Longer
    const lagged = gameOf(3);
    tickAt(lagged, goAt + 1000, { 1: { x: lagged.pads[0].x, y: lagged.pads[0].y } }, { 0: 66, 1: 136 });
    const laggier = gameOf(3);
    tickAt(laggier, goAt + 1000, { 2: { x: laggier.pads[0].x, y: laggier.pads[0].y } }, { 0: 66, 2: 250 });
    // A Leader Who Left Leaves The Island
    const left = gameOf(3);
    left.laps[2] = 2.4;
    left.slots = [0, 1];
    tickAt(left, goAt + 1000, {});
    check("a runner who left is no longer in the laps the island shows", left.laps[2] === undefined && LapDash.view(left).laps[2] === undefined);
    check("a friend's boost lasts longer by their lag beyond the host's, 100 ms at most", lagged.boosted[1] === goAt + 1000 + boostFor + 70 && laggier.boosted[2] === goAt + 1000 + boostFor + 100, `${lagged.boosted[1] - goAt - 1000} and ${laggier.boosted[2] - goAt - 1000} ms`);
};

const bumpChecks = (check: Check) => {
    const game = gameOf(2);
    const effects = tickAt(game, goAt + 500, { 0: { x: 940, y: 855, dashing: true, from: { x: 900, y: 855 } }, 1: { x: 960, y: 855 } });
    const marks = LapDash.marks(game, goAt + 600);
    check("a dash into a rival shoves and stuns them, counts a shove and marks them knocked", game.shoves[0] === 1 && marks[1]?.knocked === true && LapDash.marks(game, goAt + 1200)[1] === undefined && effects.some((effect) => effect.kind === "stun" && effect.slot === 1));

    // Away Runners Gain Nothing And Take No Pad
    const away = gameOf(2);
    away.away = new Set([1]);
    for (let step = 0; step <= 60; step++) tickAt(away, goAt + step * frame, { 1: step === 30 ? away.pads[0] : roadAt(Math.PI / 2 + step * 0.02) });
    check("away runners make no progress and take no pad", away.progress[1] === 0 && away.boosted[1] === undefined && away.pads[0].readyAt === 0);
};

const viewChecks = (check: Check) => {
    const game = gameOf(10, 7);
    const view = LapDash.view(game);
    const same = LapDash.control(view, 3, goAt).walls === view.walls && LapDash.view(game).walls === view.walls && LapDash.control(view, 4, goAt).steer === LapDash.control(view, 5, goAt).steer;
    check("the walls in the view are the one array the control returns, every call", same && LapDash.control(view, 0, goAt).steer?.turn === 5);
    Object.assign(game.progress, { 0: 2.43, 1: 1, 2: 0.96, 3: -0.02 });
    Object.assign(game.laps, { 0: 2.43, 1: 1 });
    Object.assign(game.shoves, { 0: 3, 1: 1 });
    const award = LapDash.award(game);
    const texts = LapDash.resultOf(game, 0) === "2.4 Laps" && LapDash.resultOf(game, 1) === "1.0 Lap" && LapDash.resultOf(game, 2) === "1.0 Lap" && LapDash.resultOf(game, 3) === "0.0 Laps" && LapDash.scoreOf(LapDash.view(game), 0) === "2.4";
    const hog = award.title === "Road Hog" && !award.lowest && award.entries.map((entry) => `${entry.slot} ${entry.text}`).join() === "0 3 Shoves,1 1 Shove";
    check("ranked by progress, laps with one decimal, Road Hog to the most shoves", LapDash.standings(game)[0].score === 2.43 && texts && hog && LapDash.done(game, goAt + length) && !LapDash.done(game, goAt + length - 1));
};

// A Whole Bot Game, Runners Circling At Different Speeds
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 50 + count);
    const slots = slotsOf(count);
    const random = seeded(count);
    const paces = slots.map(() => 0.9 + random() * 0.8);
    const angles = slots.map((slot) => Math.PI / 2 + slot * 0.02);
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    let boosts = 0;
    let now = goAt;
    for (; now < goAt + 60000; now += frame) {
        game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
        const positions: Positions = {};
        for (const slot of slots) {
            if (game.away.has(slot)) continue;
            angles[slot] += paces[slot] * (frame / 1000) * (LapDash.control(LapDash.view(game), slot, now).speed! / 600);
            const spot = roadAt(angles[slot]);
            positions[slot] = { x: spot.x, y: spot.y + (slot % 3) * 20, dashing: random() < 0.02 } satisfies Position;
        }
        const effects: Effect[] = [];
        LapDash.tick(game, now, positions, {}, effects);
        boosts += effects.filter((effect) => effect.kind === "sound" && effect.name === "dash").length;
        if (Math.round(now / frame) % 6 === 0) {
            const view = LapDash.view(game);
            largest = Math.max(largest, JSON.stringify(view).length);
            if (!survivesJson(view) || !survivesJson(LapDash.marks(game, now))) faults.push("view");
            for (const you of [0, count - 1, 9]) {
                try {
                    const context = fakeContext();
                    LapDash.draw(context, view, { now, positions, you, players: slots.map((slot) => ({ slot, name: `Bot ${slot}` })) });
                    calls += context.calls.count;
                    if (LapDash.control(view, you, now).mode !== "run") faults.push("control");
                    LapDash.scoreOf(view, you);
                } catch (error) {
                    faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
                }
            }
        }
        if (LapDash.done(game, now)) break;
    }
    const laps = slots.map((slot) => game.progress[slot]);
    const finished = LapDash.done(game, now) && Math.abs(now - goAt - length) < frame && laps.every((lap) => lap > 1) && LapDash.standings(game).length === count;
    check(
        `a whole game with ${count} players runs, views and draws on every page`,
        !faults.length && finished && boosts > 0 && largest < 8000 && calls > 1000,
        faults.length ? [...new Set(faults)].join("; ") : `laps ${laps.map((lap) => lap.toFixed(1)).join(" ")}, ${boosts} boosts, view ${largest} bytes`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    layoutChecks(check);
    lapChecks(check);
    padChecks(check);
    bumpChecks(check);
    viewChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

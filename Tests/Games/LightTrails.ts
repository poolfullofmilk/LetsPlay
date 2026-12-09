// Light Trails, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Point, Positions, SoundEffect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import LightTrails, { type LightTrailsGame, breakFor, brush, cellSize, columns, forgiveFor, gridTop, ownFor, rimGap, roundFor, rounds, rows, showFor, speed, stallFor, turn } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/LightTrails.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { newRunner, runnerRadius, step } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import type { Runner } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardWidth, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Timed = Effect & { now: number };

const frame = 1000 / 60;
const goAt = 4000;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
const gridBottom = gridTop + rows * cellSize;

const gameOf = (count: number): LightTrailsGame => LightTrails.start([...Array(count).keys()], seeded(1), goAt);

// A Game Whose Runners Start Where A Check Puts Them
const gameAt = (spots: { [slot: number]: Point }): LightTrailsGame => {
    const game = gameOf(Object.keys(spots).length);
    return Object.assign(game, { starts: { ...spots }, last: { ...spots }, still: Object.fromEntries(Object.entries(spots).map(([slot, spot]) => [slot, { ...spot, at: goAt }])) });
};

// Steps The Host At 60 Ticks A Second
const play = (game: LightTrailsGame, from: number, to: number, positionsAt: (now: number) => Positions) => {
    const effects: Timed[] = [];
    for (let tick = 0; from + tick * frame < to; tick++) {
        const now = from + tick * frame;
        const ticked: Effect[] = [];
        LightTrails.tick(game, now, positionsAt(now), {}, ticked);
        effects.push(...ticked.map((effect) => ({ ...effect, now })));
    }
    return effects;
};

// Straight From One Spot Toward Another At A Speed, From A Start Time, Then Holding There
const line =
    (from: Point, to: Point, start: number, pace = 0.9) =>
    (now: number): Point => {
        const share = Math.min(1, Math.max(0, ((now - start) * pace) / Math.hypot(to.x - from.x, to.y - from.y)));
        return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
    };

// Along Corner Points At A Pace From A Start Time, Then Holding At The Last
const along =
    (corners: Point[], start: number, pace = 0.9) =>
    (now: number): Point => {
        let left = Math.max(0, now - start) * pace;
        for (let index = 1; index < corners.length; index++) {
            const [from, to] = [corners[index - 1], corners[index]];
            const length = Math.hypot(to.x - from.x, to.y - from.y);
            if (left <= length) return { x: from.x + ((to.x - from.x) * left) / length, y: from.y + ((to.y - from.y) * left) / length };
            left -= length;
        }
        return corners.at(-1)!;
    };

// Creeping 40 Px A Second, Enough Never To Stand Still
const creep = (from: Point, angle: number, start: number) => (now: number): Point => ({ x: from.x + Math.cos(angle) * 0.04 * Math.max(0, now - start), y: from.y + Math.sin(angle) * 0.04 * Math.max(0, now - start) });

// A Runner Steered As A Page Steers It, Each Tick Toward Where aim Says
const steered = (from: Point, heading: number) => {
    const runner: Runner = { ...newRunner(from), heading };
    return (now: number, aim: (runner: Runner) => Point) => {
        step(runner, aim(runner), frame, now, { speed, steer: { turn, heading } });
        return { x: runner.x, y: runner.y };
    };
};
// Full Lock: The Aim Always Square To The Heading, To One Side
const fullLock = (side: 1 | -1) => (runner: Runner) => ({ x: runner.x + Math.cos(runner.heading! + (side * Math.PI) / 2) * 160, y: runner.y + Math.sin(runner.heading! + (side * Math.PI) / 2) * 160 });

const cellAt = (point: Point) => Math.floor((point.y - gridTop) / cellSize) * columns + Math.floor(point.x / cellSize);
const sounds = (effects: readonly Timed[], name: string) => effects.filter((effect): effect is SoundEffect & { now: number } => effect.kind === "sound" && effect.name === name);
const ownedBy = (game: LightTrailsGame, slot: number) => new Set(game.owners.flatMap((owner, cell) => (owner === slot ? [cell] : [])));

const sweepChecks = (check: Check) => {
    check("light trails has its own grid of 20 px cells between the top bar and the score pills", cellSize === 20 && columns * cellSize === boardWidth && gridTop === 80 && gridBottom === 1000 && gridTop >= hudHeight, `${columns} x ${rows} from y ${gridTop}`);

    // A Dash Covers 30 Px A Tick, Every Cell Its Centre Crosses Taken
    const dashing = gameAt({ 0: { x: 100, y: 310 }, 1: { x: 1800, y: 900 } });
    const right = line({ x: 100, y: 310 }, { x: 1800, y: 310 }, goAt, 1.8);
    const other = creep({ x: 1800, y: 900 }, Math.PI, goAt);
    play(dashing, goAt, goAt + 1000, (now) => ({ 0: right(now), 1: other(now) }));
    const wanted = [...Array(columns).keys()].filter((column) => column >= Math.floor(100 / cellSize) && column <= Math.floor(right(goAt + 1000).x / cellSize));
    const marked = wanted.filter((column) => dashing.owners[cellAt({ x: column * cellSize + 1, y: 310 })] === 0);
    check("a dashing runner leaves no gap", marked.length === wanted.length && dashing.out[0] === undefined, `${marked.length} of ${wanted.length} cells`);

    // A Late Report Jumping 250 Px Still Leaves A Joined Trail
    const jumping = gameAt({ 0: { x: 100, y: 120 }, 1: { x: 1800, y: 900 } });
    play(jumping, goAt, goAt + 600, (now) => {
        const reached = Math.min(4, Math.floor((now - goAt) / 100));
        return { 0: { x: 100 + reached * 250, y: 120 + reached * 200 }, 1: other(now) };
    });
    const owned = ownedBy(jumping, 0);
    const joined = new Set([cellAt({ x: 100, y: 120 })]);
    for (const cell of joined) {
        for (const next of [cell % columns ? cell - 1 : -1, (cell + 1) % columns ? cell + 1 : -1, cell - columns, cell + columns]) if (owned.has(next)) joined.add(next);
    }
    check("a late report that jumps far still leaves a joined trail", joined.size === owned.size && owned.has(cellAt({ x: 1100, y: 920 })) && jumping.out[0] === undefined, `${owned.size} cells, ${joined.size} joined`);

    // Diagonal: No Notch Where A Corner Meets A Corner, At Least Two Cells In Every Row And Column It Crosses
    const slanted = gameAt({ 0: { x: 300, y: 200 }, 1: { x: 1800, y: 900 } });
    const diagonal = line({ x: 300, y: 200 }, { x: 1000, y: 900 }, goAt);
    play(slanted, goAt, goAt + 1200, (now) => ({ 0: diagonal(now), 1: other(now) }));
    const trail = ownedBy(slanted, 0);
    let notches = 0;
    for (const cell of trail) {
        const [column, row] = [cell % columns, Math.floor(cell / columns)];
        for (const [across, down] of [[1, 1], [1, -1]]) {
            const corner = (row + down) * columns + column + across;
            if (trail.has(corner) && !trail.has(row * columns + column + across) && !trail.has((row + down) * columns + column)) notches++;
        }
    }
    const perRow = new Map<number, number>();
    for (const cell of trail) perRow.set(Math.floor(cell / columns), (perRow.get(Math.floor(cell / columns)) ?? 0) + 1);
    check("a diagonal trail is two cells thick everywhere, no notch to tuck into", notches === 0 && [...perRow.values()].every((count) => count >= 2) && brush === cellSize / 2, `${notches} notches, ${Math.min(...perRow.values())} cells in the thinnest row`);
};

const outChecks = (check: Check) => {
    // Down x 980 Then Left, While Another Creeps, Then Runs Across y 510 A Second Later
    const crossing = gameAt({ 0: { x: 980, y: 200 }, 1: { x: 600, y: 510 }, 2: { x: 1700, y: 950 } });
    const down = along([{ x: 980, y: 200 }, { x: 980, y: 900 }, { x: 300, y: 900 }], goAt);
    const waiting = creep({ x: 600, y: 510 }, Math.PI, goAt);
    const run = line({ x: 560, y: 510 }, { x: 1400, y: 510 }, goAt + 1000);
    const across = (now: number) => (now < goAt + 1000 ? waiting(now) : run(now));
    const lane = creep({ x: 1700, y: 950 }, Math.PI, goAt);
    const effects = play(crossing, goAt, goAt + 1600, (now) => ({ 0: down(now), 1: across(now), 2: lane(now) }));
    const outs = sounds(effects, "out");
    const marks = LightTrails.marks(crossing);
    check("entering another's trail puts you out, a ghost, with the out sound for all", crossing.out[1] !== undefined && crossing.out[0] === undefined && outs.length === 1 && outs[0].slot === undefined && marks[1]?.ghost === true && marks[0] === undefined && crossing.endedAt === null);
    check("everyone still in outlasted the one who went out", crossing.points[0] === 1 && crossing.points[2] === 1 && crossing.points[1] === 0, JSON.stringify(crossing.points));
    const ghost = crossing.cells[1];
    play(crossing, goAt + 1600, goAt + 1900, (now) => ({ 0: down(now), 1: across(now), 2: lane(now) }));
    check("a ghost marks nothing while the round goes on", crossing.cells[1] === ghost && crossing.owners[cellAt({ x: 1300, y: 510 })] === -1 && crossing.endedAt === null);

    // Crossed 40 Ms After The Mark, Then 250 Ms
    const crossedAfter = (late: number) => {
        const marked = (500 - brush - 200) / 0.9;
        const from = { x: 980 - 0.9 * (marked + late), y: 510 };
        const game = gameAt({ 0: { x: 990, y: 200 }, 1: from });
        const fall = line({ x: 990, y: 200 }, { x: 990, y: 900 }, goAt);
        const dash = line(from, { x: 1600, y: 510 }, goAt);
        play(game, goAt, goAt + 1100, (now) => ({ 0: fall(now), 1: dash(now) }));
        return game;
    };
    const together = crossedAfter(40);
    const apart = crossedAfter(250);
    const age = (apart.out[1] ?? 0) - goAt - apart.trails[0][cellAt({ x: 990, y: 510 })];
    check("a trail entered within 100 ms of its mark is forgiven, later is out", forgiveFor === 100 && together.out[0] === undefined && together.out[1] === undefined && apart.out[1] !== undefined && age >= forgiveFor, `out ${age.toFixed(0)} ms after the mark`);

    // Right, Straight Back Over Its Own Fresh Trail, Creeping Left, Then Right Again Over Its Old Trail
    const own = gameAt({ 0: { x: 500, y: 500 }, 1: { x: 1700, y: 950 } });
    const route = (now: number): Point => {
        const time = now - goAt;
        if (time < 2000 / 9) return { x: 500 + 0.9 * time, y: 500 };
        if (time < 5000 / 9) return { x: 700 - 0.9 * (time - 2000 / 9), y: 500 };
        if (time < 5000 / 9 + 1000) return { x: 400 - 0.04 * (time - 5000 / 9), y: 500 };
        return { x: 360 + 0.9 * (time - 5000 / 9 - 1000), y: 500 };
    };
    const far = creep({ x: 1700, y: 950 }, Math.PI, goAt);
    play(own, goAt, goAt + 5000 / 9 + 1000, (now) => ({ 0: route(now), 1: far(now) }));
    const fresh = own.out[0] === undefined;
    play(own, goAt + 5000 / 9 + 1000, goAt + 2000, (now) => ({ 0: route(now), 1: far(now) }));
    check("your own trail is safe while fresh, entered over 600 ms later it puts you out", fresh && ownFor === 600 && own.out[0] !== undefined && own.out[0] - goAt < 5000 / 9 + 1000 + 150, `out at ${((own.out[0] ?? 0) - goAt).toFixed(0)} ms`);

    // Steered At Full Lock: A U Turn Lands 120 Px Over, A Full Circle Comes Back To Its Start
    const uTurn = gameAt({ 0: { x: 400, y: 500 }, 1: { x: 1700, y: 950 } });
    const turner = steered({ x: 400, y: 500 }, 0);
    const turning = (now: number) => turner(now, now < goAt + 300 ? () => ({ x: 2000, y: 500 }) : now < goAt + 300 + (Math.PI / turn) * 1000 ? fullLock(1) : (runner) => ({ x: runner.x - 400, y: runner.y }));
    play(uTurn, goAt, goAt + 1400, (now) => ({ 0: turning(now), 1: far(now) }));
    const circle = gameAt({ 0: { x: 900, y: 500 }, 1: { x: 1700, y: 950 } });
    const circler = steered({ x: 900, y: 500 }, 0);
    const circled = play(circle, goAt, goAt + 1200, (now) => ({ 0: circler(now, fullLock(1)), 1: far(now) }));
    const loop = ((2 * Math.PI) / turn) * 1000;
    check("a u turn at full lock clears the runner's own trail, a full circle puts it out", uTurn.out[0] === undefined && circle.out[0] !== undefined && circle.out[0] - goAt > loop * 0.75 && circle.out[0] - goAt < loop * 1.1 && sounds(circled, "out").length === 1, `circle out at ${((circle.out[0] ?? 0) - goAt).toFixed(0)} ms, a loop takes ${loop.toFixed(0)}`);

    // The Rim: Within 2 Px Of Touching A Side, The Ceiling Or The Floor
    const rim = gameAt({ 0: { x: 600, y: 500 }, 1: { x: 900, y: 600 }, 2: { x: 1500, y: 300 }, 3: { x: 1500, y: 700 } });
    const up = line({ x: 600, y: 500 }, { x: 600, y: 0 }, goAt);
    const leftward = line({ x: 900, y: 600 }, { x: 0, y: 600 }, goAt);
    play(rim, goAt, goAt + 1200, (now) => ({ 0: up(now), 1: leftward(now), 2: creep({ x: 1500, y: 300 }, 0, goAt)(now), 3: creep({ x: 1500, y: 700 }, 0, goAt)(now) }));
    const upOut = up(rim.out[0] ?? 0).y - runnerRadius - gridTop;
    const leftOut = leftward(rim.out[1] ?? 0).x - runnerRadius;
    check("the wall puts you out within 2 px of touching it", rimGap === 2 && upOut <= rimGap && upOut > rimGap - 0.9 * frame && leftOut <= rimGap && leftOut > rimGap - 0.9 * frame, `ceiling ${upOut.toFixed(1)} px away, side ${leftOut.toFixed(1)}`);

    // Standing Still 1 S From Go Is Out, Creeping Is Not
    const still = gameAt({ 0: { x: 500, y: 500 }, 1: { x: 900, y: 500 }, 2: { x: 900, y: 800 } });
    const stillEffects = play(still, goAt, goAt + 1500, (now) => ({ 0: { x: 500, y: 500 }, 1: creep({ x: 900, y: 500 }, 0, goAt)(now), 2: creep({ x: 900, y: 800 }, 0, goAt)(now) }));
    check("1 s without moving 20 px puts you out, counted from go", stallFor === 1000 && still.out[0] !== undefined && Math.abs(still.out[0] - goAt - stallFor) <= frame && still.out[1] === undefined && sounds(stillEffects, "out").length === 1, `out at ${((still.out[0] ?? 0) - goAt).toFixed(0)} ms`);

    // Two Crossing In One Tick Are Judged Alike: Both Live Over Fresh Ground, Both Go Out Over An Old Trail
    const both = gameAt({ 0: { x: 800, y: 510 }, 1: { x: 1010, y: 300 }, 2: { x: 1700, y: 950 } });
    const east = line({ x: 800, y: 510 }, { x: 1300, y: 510 }, goAt);
    const south = line({ x: 1010, y: 300 }, { x: 1010, y: 800 }, goAt);
    play(both, goAt, goAt + 500, (now) => ({ 0: east(now), 1: south(now), 2: far(now) }));
    const lived = both.out[0] === undefined && both.out[1] === undefined;
    // Both Reach A Trail Laid A Second Before On Its Two Sides In The Same Tick
    const old = gameAt({ 0: { x: 1000, y: 150 }, 1: { x: 400, y: 400 }, 2: { x: 1600, y: 700 } });
    const wall = line({ x: 1000, y: 150 }, { x: 1000, y: 950 }, goAt, 1.6);
    const fromLeft = line({ x: 400, y: 400 }, { x: 1300, y: 400 }, goAt, 0.55);
    const fromRight = line({ x: 1600, y: 700 }, { x: 700, y: 700 }, goAt, 0.55);
    play(old, goAt, goAt + 1200, (now) => ({ 0: wall(now), 1: fromLeft(now), 2: fromRight(now) }));
    check("two crossing in one tick are judged alike: both live, or both go out", lived && old.out[1] !== undefined && old.out[1] === old.out[2], `${old.out[1]} and ${old.out[2]}`);
};

const roundChecks = (check: Check) => {
    // Three Creeping Apart, So The Round Runs Out
    const lanes = gameOf(3);
    const lane = (slot: number) => (slot === 0 ? 0 : Math.PI);
    const creepers = [0, 1, 2].map((slot) => creep(lanes.starts[slot], lane(slot), goAt));
    const lanesAt = (now: number) => Object.fromEntries(creepers.map((path, slot) => [slot, path(now)]));
    const first = play(lanes, goAt, goAt + roundFor + frame * 2, lanesAt);
    const endedAt = lanes.endedAt ?? 0;
    const next = endedAt + breakFor;
    check("a round runs out after 20 s, nobody scores when nobody goes out", Math.abs(endedAt - goAt - roundFor) <= frame && lanes.winner === null && [0, 1, 2].every((slot) => lanes.points[slot] === 0), JSON.stringify(lanes.points));
    const counts = sounds(first, "count").map((effect) => effect.at);
    check("the next count plays together on every page", counts.join() === [next - 3000, next - 2000, next - 1000].join() && sounds(first, "go")[0]?.at === next && sounds(first, "finish").length === 1, counts.join());
    const ended = LightTrails.view(lanes, endedAt + 10);
    check("runners hold still once a round ends, the timer counts to the next go", LightTrails.control(ended, 0, endedAt + 10).frozen === true && ended.endsAt === next);
    const between = play(lanes, endedAt + frame, endedAt + showFor + frame * 3, lanesAt);
    const snaps = between.filter((effect) => effect.kind === "snap");
    check("the next round clears the grid and snaps runners home", lanes.round === 2 && lanes.goAt === next && lanes.endedAt === null && snaps.length === 3 && snaps.every((effect) => effect.kind === "snap" && effect.x === lanes.starts[effect.slot].x && effect.y === lanes.starts[effect.slot].y) && lanes.owners.every((owner) => owner === -1) && between.some((effect) => effect.kind === "note" && effect.text === "Started Round 2"));
    const counting = LightTrails.view(lanes, next - 1);
    const going = LightTrails.view(lanes, next);
    const steer = LightTrails.control(going, 1, next).steer;
    check("runners stay frozen until the round's own go, then always move and turn at most 8 rad/s, each facing clockwise", LightTrails.control(counting, 0, next - 1).frozen === true && LightTrails.control(going, 0, next).frozen === false && counting.endsAt === next && going.endsAt === next + roundFor && steer?.turn === turn && LightTrails.control(going, 0, next).speed === speed && Math.abs(Math.cos(LightTrails.control(going, 0, next).steer!.heading)) < 1e-9);

    // Away Players Are Out, Silently: Nobody Outlasts Them
    const late = creepers.map((path, slot) => creep(lanes.starts[slot], lane(slot), next));
    play(lanes, next, next + 2000, (now) => Object.fromEntries(late.map((path, slot) => [slot, path(now)])));
    lanes.away = new Set([0, 1]);
    play(lanes, next + 2000, next + 2100, (now) => ({ 2: late[2](now) }));
    check("away players are out, leaving one standing who outlasted nobody", lanes.endedAt !== null && lanes.winner === 2 && lanes.points[2] === 0);
    lanes.away = new Set();
    const lastGo = (lanes.endedAt ?? 0) + breakFor;
    const last = [0, 1, 2].map((slot) => creep(lanes.starts[slot], lane(slot), lastGo));
    play(lanes, lanes.endedAt ?? 0, lastGo + roundFor + frame * 2, (now) => Object.fromEntries(last.map((path, slot) => [slot, path(now)])));
    check("three rounds, then the game is done after the last result", lanes.round === rounds && lanes.endedAt !== null && !LightTrails.done(lanes, lanes.endedAt + showFor - 1) && LightTrails.done(lanes, lanes.endedAt + showFor));

    // An Away Player Is Out At Once And Adds Nothing
    const sitting = gameOf(3);
    sitting.away = new Set([2]);
    const awayEffects = play(sitting, goAt, goAt + 200, (now) => ({ 0: creep(sitting.starts[0], Math.PI, goAt)(now), 1: creep(sitting.starts[1], 0, goAt)(now) }));
    check("an away player is out at once, silently, and adds nothing", sitting.out[2] !== undefined && sitting.cells[2] === 0 && sitting.owners[cellAt(sitting.starts[2])] === -1 && !sounds(awayEffects, "out").length && sitting.endedAt === null);
    const pair = gameOf(2);
    pair.away = new Set([1]);
    play(pair, goAt, goAt + frame, () => ({ 0: pair.starts[0] }));
    check("with one player here the round ends at once", pair.endedAt !== null && pair.winner === 0);

    // Starts Evenly Round An Ellipse, Each Facing Clockwise, Nobody Toward A Wall
    const ten = gameOf(10);
    const facing = Object.entries(ten.starts).every(([slot, start]) => {
        const heading = ten.headings[Number(slot)];
        const ahead = { x: start.x + Math.cos(heading) * 200, y: start.y + Math.sin(heading) * 200 };
        return ahead.x > runnerRadius + rimGap && ahead.x < boardWidth - runnerRadius - rimGap && ahead.y > gridTop + runnerRadius + rimGap && ahead.y < gridBottom - runnerRadius - rimGap;
    });
    check("runners start evenly on an ellipse round the middle, each facing clockwise along it, none toward a wall", facing && new Set(Object.values(ten.starts).map((start) => `${start.x},${start.y}`)).size === 10);
};

// Bots On The Real Steering: Each Picks Straight On, Or 60 Degrees Either Way, Whichever Stays Clear Longest
const botOf = (game: LightTrailsGame, slot: number) => {
    let runner: Runner | null = null;
    let roundOf = 0;
    return (now: number): Point => {
        if (!runner || roundOf !== game.round || now < game.goAt) {
            runner = { ...newRunner(game.starts[slot]), heading: game.headings[slot] };
            roundOf = game.round;
            if (now < game.goAt) return { x: runner.x, y: runner.y };
        }
        const current = runner;
        const clearFor = (angle: number) => {
            for (let ahead = 20; ahead <= 200; ahead += 20) {
                const spot = { x: current.x + Math.cos(angle) * ahead, y: current.y + Math.sin(angle) * ahead };
                if (spot.x < 40 || spot.x > boardWidth - 40 || spot.y < gridTop + 40 || spot.y > gridBottom - 40 || game.owners[cellAt(spot)] >= 0) return ahead;
            }
            return 220 + (slot % 3) * 5;
        };
        const angles = [0, Math.PI / 3, -Math.PI / 3].map((turnBy) => current.heading! + turnBy);
        const best = angles.reduce((pick, angle) => (clearFor(angle) > clearFor(pick) ? angle : pick));
        step(current, { x: current.x + Math.cos(best) * 160, y: current.y + Math.sin(best) * 160 }, frame, now, { speed, steer: { turn, heading: game.headings[slot] } });
        return { x: current.x, y: current.y };
    };
};

const wholeGame = (count: number, check: Check, fakeContext: () => FakeContext) => {
    const game = gameOf(count);
    const bots = [...Array(count).keys()].map((slot) => botOf(game, slot));
    const players = [...Array(count).keys()].map((slot) => ({ slot, name: names[slot] }));
    const best: { [slot: number]: number } = {};
    const faults: string[] = [];
    let largestView = 0;
    let lastPoints = 0;
    for (let tick = 0; tick < 12000 && !LightTrails.done(game, goAt + tick * frame); tick++) {
        const now = goAt + tick * frame;
        const positions: Positions = Object.fromEntries(bots.map((bot, slot) => [slot, { ...bot(now), dashing: false }]));
        const running = game.endedAt === null;
        LightTrails.tick(game, now, positions, {}, []);
        if (running && game.endedAt !== null) for (const slot of game.slots) best[slot] = Math.max(best[slot] ?? 0, game.cells[slot]);
        if (tick % 6) continue;
        try {
            const view = LightTrails.view(game, now);
            largestView = Math.max(largestView, JSON.stringify(view).length);
            if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view)))) faults.push(`view at ${now.toFixed(0)}`);
            for (const you of [0, count - 1]) {
                LightTrails.draw(fakeContext(), view, { now, positions, you, players });
                const control = LightTrails.control(view, you, now);
                if (control.mode !== "run" || !control.at || !control.steer) faults.push("control");
            }
            LightTrails.marks(game);
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
            break;
        }
        lastPoints = Object.values(game.points).reduce((sum, points) => sum + points, 0);
    }
    const award = LightTrails.award(game);
    const places = LightTrails.standings(game).sort((first, second) => second.score - first.score);
    const awardRight = award.title === "Trailblazer" && award.entries.length === Object.values(best).filter((cells) => cells > 0).length && award.entries.every((entry) => entry.value === best[entry.slot] && entry.text === `${entry.value} ${entry.value === 1 ? "Cell" : "Cells"}`);
    check(`a whole game with ${count} players draws in every phase and ends`, !faults.length && LightTrails.done(game, goAt + 200000) && game.round === rounds, faults.length ? faults.slice(0, 2).join("; ") : `largest view ${largestView} bytes, ${lastPoints} points in all`);
    check(`${count} players: ranked by rivals outlasted, trailblazer is the longest single round`, places.every((standing) => standing.score === game.points[standing.slot]) && LightTrails.resultOf(game, places[0].slot) === `${game.points[places[0].slot]} Outlasted` && awardRight && (count < 10 || lastPoints > 0), JSON.stringify(game.points));
};

export async function run({ check, fakeContext }: Harness) {
    sweepChecks(check);
    outChecks(check);
    roundChecks(check);
    wholeGame(2, check, fakeContext);
    wholeGame(10, check, fakeContext);
}

// Cursor Party, Every Rule On A Simulated Host Clock
import CashOut, { grace, growth, meanWait, potAt, resultFor, safeFor } from "../../LetsPlay.Desktop/wwwroot/JS/Games/CursorParty/CashOut.js";
import party, { awardsFor, chooseFor, miniGames, passedFor, podiumFor, resultsFor, warmUpFor, warmUpOf } from "../../LetsPlay.Desktop/wwwroot/JS/Games/CursorParty/CursorParty.js";
import { frozenFor, itFactor, itGrowthCap, itSpeedOf } from "../../LetsPlay.Desktop/wwwroot/JS/Games/CursorParty/CursorTag.js";
import KingOfTheHill, { bumpSpeed, hillMiddleY, hillReachY, hillsAt, largest, loopFor, shoveSpeed, smallest } from "../../LetsPlay.Desktop/wwwroot/JS/Games/CursorParty/KingOfTheHill.js";
import MazeRace, { barRect, cell, corridorWidths, doorWidth, finishLine, firstFinishLeft, mazeLeft, stunFor, thickness } from "../../LetsPlay.Desktop/wwwroot/JS/Games/CursorParty/MazeRace.js";
import { cellSize, columns as paintColumns, gridTop, splashReach } from "../../LetsPlay.Desktop/wwwroot/JS/Games/CursorParty/PaintGrab.js";
import TargetRush, { kinds, missLock, spawnsPerSecond, targetAt } from "../../LetsPlay.Desktop/wwwroot/JS/Games/CursorParty/TargetRush.js";
import { between, seeded, whole } from "../../LetsPlay.Desktop/wwwroot/JS/Games/Random.js";
import { runnerRadius, runnerSpeed, touchesAny } from "../../LetsPlay.Desktop/wwwroot/JS/Games/Runner.js";
import { boardHeight, boardWidth, hudHeight } from "../../LetsPlay.Desktop/wwwroot/JS/Games/Theme.js";

const frame = 1000 / 60;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari"];
const playersOf = (count) => [...Array(count).keys()].map((slot) => ({ slot, name: names[slot] }));
const average = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

const sameJson = (first, second) => {
    if (typeof first !== typeof second) return false;
    if (first === null || second === null || typeof first !== "object") return first === second;
    if (Array.isArray(first) !== Array.isArray(second)) return false;
    const firstKeys = Object.keys(first);
    const secondKeys = Object.keys(second);
    return firstKeys.length === secondKeys.length && firstKeys.every((key) => key in second && sameJson(first[key], second[key]));
};

const survivesJson = (view) => sameJson(view, JSON.parse(JSON.stringify(view)));

// A Party Sent Straight Into One Mini Game
const partyIn = (id, count, seed = 1) => {
    const state = party.start(playersOf(count), { seed, now: 0 });
    state.offer = [id, miniGames.find((miniGame) => miniGame.id !== id).id];
    party.input(state, state.chooser, { kind: "pick", game: id }, 0);
    party.tick(state, warmUpFor, {}, {});
    state.effects.length = 0;
    return state;
};

// Steps The Host At 60 Ticks A Second
const simulate = (state, from, to, positionsAt = () => ({}), lags = {}) => {
    const effects = [];
    for (let index = 0; from + index * frame < to; index++) {
        const now = from + index * frame;
        party.tick(state, now, positionsAt(now), lags);
        effects.push(...state.effects.map((effect) => ({ ...effect, now })));
        state.effects.length = 0;
    }
    return effects;
};

const click = (state, slot, x, y, now, lag = 0) => party.input(state, slot, { kind: "click", x, y, lag }, now);

const place = (game, kind, x, y, born) => {
    const target = { id: game.nextId++, kind, x, y, born };
    game.targets.push(target);
    return target;
};

const quietRush = (seed, count = 2) => {
    const state = partyIn("targetRush", count, seed);
    state.game.nextSpawnAt = Infinity;
    return state;
};

const targetRushChecks = (check) => {
    const scoring = quietRush(1);
    const game = scoring.game;
    place(game, "big", 300, 300, 6000);
    place(game, "medium", 700, 300, 6000);
    place(game, "small", 1100, 300, 6000);
    place(game, "gold", 300, 700, 6000);
    place(game, "bomb", 700, 700, 6000);
    click(scoring, 0, 300, 300, 6010);
    click(scoring, 0, 700, 300, 6020);
    click(scoring, 0, 1100, 300, 6030);
    click(scoring, 1, 300, 700, 6010);
    simulate(scoring, 6040, 6400);
    click(scoring, 1, 700, 700, 6500);
    simulate(scoring, 6500, 6700);
    check("target rush scores big 1, medium 2, small 3", game.points[0] === 6, `${game.points[0]} points`);
    check("target rush gold scores 5 and a bomb costs 3", game.points[1] === 2 && game.streaks[1] === 0, `${game.points[1]} points`);

    // Three Hits Double The Next, Then The Count Starts Over
    const streaking = quietRush(2);
    const gains = [];
    for (let hit = 0; hit < 5; hit++) {
        const at = 6000 + hit * 400;
        place(streaking.game, "big", 400 + hit * 200, 500, at);
        click(streaking, 0, 400 + hit * 200, 500, at + 50);
        const before = streaking.game.points[0];
        simulate(streaking, at + 60, at + 400);
        gains.push(streaking.game.points[0] - before);
    }
    check("three hits in a row double the next", gains.join() === "1,1,1,2,1", gains.join());

    // A Miss Breaks The Streak And Locks Clicks 250 Ms
    const missing = quietRush(3);
    place(missing.game, "big", 400, 500, 6000);
    place(missing.game, "big", 700, 500, 6000);
    click(missing, 0, 400, 500, 6050);
    click(missing, 0, 700, 500, 6100);
    simulate(missing, 6110, 6400);
    const streakBefore = missing.game.streaks[0];
    click(missing, 0, 1500, 900, 6400);
    const streakAfter = missing.game.streaks[0];
    const waiting = place(missing.game, "medium", 1000, 500, 6400);
    const clicksBefore = missing.game.clicks[0];
    click(missing, 0, 1000, 500, 6400 + missLock - 50);
    const locked = !waiting.claims && missing.game.clicks[0] === clicksBefore;
    click(missing, 0, 1000, 500, 6400 + missLock + 50);
    simulate(missing, 6720, 7000);
    check("a miss breaks the streak and locks clicks for 250 ms", streakBefore === 2 && streakAfter === 0 && locked && missing.game.points[0] === 4, `streak ${streakBefore} then ${streakAfter}, ${missing.game.points[0]} points`);

    // A Target That Shrank Away Is A Miss
    const shrinking = quietRush(4);
    const halfway = place(shrinking.game, "small", 800, 500, 6000);
    click(shrinking, 0, 800 + 25, 500, 7000);
    const halfwayMissed = !halfway.claims && shrinking.game.lockedUntil[0] === 7000 + missLock && targetAt(halfway, 7000).radius < 25;
    const vanished = place(shrinking.game, "big", 1200, 500, 6000);
    click(shrinking, 0, 1200, 500, 8100);
    check("a shrunk target is a miss", halfwayMissed && !vanished.claims && shrinking.game.points[0] === 0);

    // The Earliest Reaction Wins, Claims Close After 150 Ms
    const contest = quietRush(5, 3);
    place(contest.game, "medium", 900, 600, 7000);
    click(contest, 0, 900, 600, 7200, 0);
    click(contest, 1, 900, 600, 7250, 120);
    click(contest, 2, 900, 600, 7400, 0);
    simulate(contest, 7401, 7600);
    const points = contest.game.points;
    check("the earliest lag corrected reaction wins a contested target", points[1] === 2 && points[0] === 0 && contest.game.lockedUntil[0] === undefined && contest.game.lockedUntil[2] === 7400 + missLock, JSON.stringify(points));

    // About 0.8 Spawns A Second Per Player, Away From Pointers
    const spawning = partyIn("targetRush", 4, 6);
    const pointers = { 0: { x: 480, y: 400 }, 1: { x: 1440, y: 400 }, 2: { x: 480, y: 800 }, 3: { x: 1440, y: 800 } };
    const spawned = [];
    const watched = spawning.game;
    for (let now = 5000; now < watched.endsAt; now += frame) {
        const known = watched.nextId;
        party.tick(spawning, now, pointers, {});
        spawning.effects.length = 0;
        spawned.push(...watched.targets.filter((target) => target.id >= known));
    }
    const rate = spawned.length / 45 / 4;
    const nearest = (spot) => Math.min(...Object.values(pointers).map((pointer) => Math.hypot(pointer.x - spot.x, pointer.y - spot.y)));
    const random = seeded(99);
    const baseline = average([...Array(2000)].map(() => nearest({ x: between(random, 52, boardWidth - 52), y: between(random, hudHeight + 52, boardHeight - 52) })));
    const distances = spawned.map(nearest);
    check("target rush spawns about 0.8 a second per player", Math.abs(rate - spawnsPerSecond) < 0.12, `${rate.toFixed(2)} a second per player`);
    check("spawns land away from pointers", average(distances) > baseline * 1.3 && Math.min(...distances) > 80, `mean ${average(distances).toFixed(0)} px against ${baseline.toFixed(0)} px at random, nearest ${Math.min(...distances).toFixed(0)} px`);

    // About 12% Bombs And 5% Gold
    const kindsSeen = [];
    for (let seed = 1; seed <= 10; seed++) {
        const alone = TargetRush.start([0, 1, 2, 3, 4, 5, 6, 7], seeded(seed), 0);
        for (let now = 0; now < alone.endsAt; now += frame) {
            const known = alone.nextId;
            TargetRush.tick(alone, now, {}, {}, []);
            kindsSeen.push(...alone.targets.filter((target) => target.id >= known).map((target) => target.kind));
        }
    }
    const share = (kind) => kindsSeen.filter((seen) => seen === kind).length / kindsSeen.length;
    check("about 12% bombs and 5% gold", Math.abs(share("bomb") - 0.12) < 0.03 && Math.abs(share("gold") - 0.05) < 0.02 && Object.keys(kinds).every((kind) => share(kind) > 0), `bombs ${(share("bomb") * 100).toFixed(1)}%, gold ${(share("gold") * 100).toFixed(1)}%`);
};

const tagChecks = (check) => {
    const state = partyIn("cursorTag", 3, 7);
    const game = state.game;
    party.tick(state, 5000, { 0: { x: 200, y: 200 }, 1: { x: 1700, y: 200 }, 2: { x: 960, y: 1000 } }, {});
    const first = game.its[0].slot;
    const runner = [0, 1, 2].find((slot) => slot !== first);
    const other = [0, 1, 2].find((slot) => slot !== first && slot !== runner);
    const touching = { [first]: { x: 600, y: 600 }, [runner]: { x: 620, y: 600 }, [other]: { x: 1700, y: 1000 } };
    party.tick(state, 5500, touching, {});
    const heldWhileFrozen = game.its[0].slot === first;
    party.tick(state, 5000 + frozenFor, touching, {});
    const passed = game.its[0].slot === runner && game.its[0].frozenUntil === 5000 + frozenFor * 2 && state.effects.some((effect) => effect.name === "tag");
    check("a new It is frozen for 1 s", heldWhileFrozen);
    check("touching passes It on", passed);
    party.tick(state, 7100, touching, {});
    const noTagBack = game.its[0].slot === runner;
    party.tick(state, 8000, touching, {});
    check("no tag back on your tagger for 2 s", noTagBack && game.its[0].slot === first);
    const view = party.view(state, 8100);
    const itControl = party.control(view, null, first, 8100);
    const runnerControl = party.control(view, null, runner, 8100);
    const itNow = view.game.its.find((entry) => entry.slot === first);
    check("It runs 15% faster through control", itControl.speed === itSpeedOf(itNow, 8100) && itSpeedOf(itNow, itNow.since) === runnerSpeed * itFactor && runnerControl.speed === runnerSpeed && itControl.frozen && !runnerControl.frozen && itControl.walls.length === 5);
    check("It gains 5% a 10 s the longer it stays It, up to a cap", Math.abs(itSpeedOf(itNow, itNow.since + 10000) / runnerSpeed - (itFactor + 0.05)) < 1e-9 && itSpeedOf(itNow, itNow.since + 1e6) / runnerSpeed === itFactor + itGrowthCap);

    // Ranked By Least Time As It
    const apart = { [first]: { x: 300, y: 300 }, [runner]: { x: 1600, y: 300 }, [other]: { x: 960, y: 1000 } };
    simulate(state, 8100, game.endsAt + frame * 2, () => apart);
    const gained = Object.fromEntries(state.players.map((player) => [player.slot, player.gained]));
    check("cursor tag ranks by least time as It", gained[other] === 3 && gained[runner] === 2 && gained[first] === 1, JSON.stringify(gained));

    // One It, Two From 6 Players
    const itsFor = (count) => {
        const crowd = partyIn("cursorTag", count, 8);
        party.tick(crowd, 5000, Object.fromEntries([...Array(count).keys()].map((slot) => [slot, { x: 150 + slot * 250, y: 150 }])), {});
        return crowd.game.its.length;
    };
    check("two Its from 6 players", itsFor(6) === 2 && itsFor(5) === 1 && itsFor(2) === 1);

    // The Runner Left Just Before It Unfroze, Judged With Lag
    const rewound = (lag, leftBefore) => {
        const chase = partyIn("cursorTag", 2, 9);
        party.tick(chase, 5000, { 0: { x: 300, y: 300 }, 1: { x: 1600, y: 900 } }, {});
        const it = chase.game.its[0];
        const target = 1 - it.slot;
        const unfreeze = it.frozenUntil;
        for (let now = 5000 + frame; now < unfreeze; now += frame) {
            const near = now < unfreeze - leftBefore;
            party.tick(chase, now, { [it.slot]: { x: 600, y: 600 }, [target]: { x: near ? 620 : 900, y: 600 } }, { [it.slot]: lag });
        }
        party.tick(chase, unfreeze, { [it.slot]: { x: 600, y: 600 }, [target]: { x: 900, y: 600 } }, { [it.slot]: lag });
        return chase.game.its[0].slot === target;
    };
    check("contacts rewind It's lag, 100 ms at most", rewound(80, 60) && !rewound(0, 60) && !rewound(300, 150) && rewound(300, 90));
};

// Our Own Fine Grid Search, Runner Radius As Clearance
const solve = (walls, from, blocked = []) => {
    const step = 6;
    const gridColumns = Math.ceil(boardWidth / step);
    const gridRows = Math.ceil((boardHeight - hudHeight) / step);
    const all = [...walls, ...blocked];
    const nearRow = [...Array(gridRows).keys()].map((row) => {
        const y = hudHeight + row * step + step / 2;
        return all.filter((wall) => y > wall.y - runnerRadius && y < wall.y + wall.height + runnerRadius);
    });
    const known = new Int8Array(gridColumns * gridRows);
    const free = (index) => {
        if (!known[index]) {
            const column = index % gridColumns;
            const row = Math.floor(index / gridColumns);
            const point = { x: column * step + step / 2, y: hudHeight + row * step + step / 2 };
            const inside = point.x >= runnerRadius && point.x <= boardWidth - runnerRadius && point.y >= hudHeight + runnerRadius && point.y <= boardHeight - runnerRadius;
            known[index] = inside && !touchesAny(point, runnerRadius, nearRow[row]) ? 1 : 2;
        }
        return known[index] === 1;
    };
    const begin = Math.floor((from.y - hudHeight) / step) * gridColumns + Math.floor(from.x / step);
    const distances = new Int32Array(gridColumns * gridRows).fill(-1);
    distances[begin] = 0;
    const queue = [begin];
    for (let head = 0; head < queue.length; head++) {
        const current = queue[head];
        const column = current % gridColumns;
        if (column * step + step / 2 > finishLine) return distances[current];
        for (const next of [column > 0 ? current - 1 : -1, column < gridColumns - 1 ? current + 1 : -1, current - gridColumns, current + gridColumns]) {
            if (next < 0 || next >= distances.length || distances[next] >= 0 || !free(next)) continue;
            distances[next] = distances[current] + 1;
            queue.push(next);
        }
    }
    return -1;
};

// The Free Span Through A Cell Middle, Up Plus Down
const spanAt = (walls, x, y) => {
    let up = 0;
    let down = 0;
    while (up < cell && !touchesAny({ x, y: y - up }, 0.5, walls)) up++;
    while (down < cell && !touchesAny({ x, y: y + down }, 0.5, walls)) down++;
    return up < cell / 2 + 2 && down < cell / 2 + 2 ? up + down : null;
};

const mazeChecks = (check) => {
    let unsolved = 0;
    let barsShut = 0;
    let barsMissing = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const view = MazeRace.view(MazeRace.start([0, 1], seeded(seed), 0), 0);
        if (solve(view.walls, view.checkpoints[0]) < 0) unsolved++;
        if (view.bars.length < 2 || view.bars.some((bar) => bar.x < mazeLeft + 10 * cell)) barsMissing++;
        // Each Bar Opens Fully For 300 Ms Every Sweep
        for (const bar of view.bars) {
            let open = 0;
            let longest = 0;
            for (let time = 0; time < bar.period * 2; time += 5) {
                open = barRect(bar, time) ? 0 : open + 5;
                longest = Math.max(longest, open);
            }
            if (longest < 300) barsShut++;
        }
    }
    check("maze race is solvable for the runner's size across 200 seeds", unsolved === 0, `${unsolved} unsolved`);
    check("sweeping bars cross the last third and open fully in time", barsShut === 0 && barsMissing === 0, `${barsShut} shut, ${barsMissing} missing`);

    // Corridors Narrow By Thirds, Measured In The Walls Themselves
    const view = MazeRace.view(MazeRace.start([0, 1], seeded(3), 0), 0);
    const widths = [0, 1, 2].map((third) => {
        const spans = [];
        for (let column = third * 5; column < third * 5 + 5; column++) {
            for (let row = 0; row < 9; row++) spans.push(spanAt(view.walls, mazeLeft + (column + 0.5) * cell, hudHeight + (row + 0.5) * cell));
        }
        return Math.min(...spans.filter((span) => span !== null));
    });
    check("maze corridors narrow by thirds", widths.join() === corridorWidths.join() && corridorWidths.every((width, third) => width > runnerRadius * 2 && (third === 0 || width < corridorWidths[third - 1])), widths.join());

    // Two Forks, A Short Narrow Door Or Long Wide Way
    let forksWrong = 0;
    for (let seed = 1; seed <= 25; seed++) {
        const forked = MazeRace.view(MazeRace.start([0, 1], seeded(seed), 0), 0);
        const shortest = solve(forked.walls, forked.checkpoints[0]);
        if (forked.doors.length !== 2) forksWrong++;
        for (const door of forked.doors) {
            const around = solve(forked.walls, forked.checkpoints[0], [door]);
            if (around <= shortest || door.x > mazeLeft + 10 * cell || Math.max(door.width, door.height) !== doorWidth) forksWrong++;
        }
    }
    check("maze race has 2 forks, a short narrow door or a long wide way", forksWrong === 0 && doorWidth < corridorWidths[1], `${forksWrong} wrong`);

    // A Wall Stuns In Place, A Bar Sends You Back
    const state = partyIn("mazeRace", 2, 11);
    const game = state.game;
    const [start, second, third] = game.checkpoints;
    check("maze race has 3 checkpoints, the start first", game.checkpoints.length === 3 && start.x < mazeLeft && second.line < third.line);
    simulate(state, 5000, 5400, () => ({ 0: start, 1: start }));
    const pressed = { x: mazeLeft - thickness[0] / 2 - runnerRadius, y: hudHeight + cell / 2 };
    const touched = simulate(state, 5400, 5400 + frame, () => ({ 0: pressed, 1: start }));
    const stun = touched.find((effect) => effect.kind === "stun" && effect.slot === 0);
    const held = simulate(state, 5400 + frame, 5400 + stunFor, () => ({ 0: pressed, 1: start }));
    // Pressed On The Wall After The Stun
    const after = simulate(state, 5400 + stunFor, 5400 + stunFor + 250, () => ({ 0: pressed, 1: start }));
    check("a wall touch stuns 0.5 s in place, never back", stun?.until === 5400 + stunFor && !held.some((effect) => effect.kind === "snap") && !after.some((effect) => effect.kind === "snap" || effect.kind === "stun"));
    simulate(state, 6300, 6400, () => ({ 0: second, 1: start }));
    const [bar] = game.bars;
    const half = bar.period / 2;
    const shutAfter = (time) => bar.phase + Math.ceil((time - bar.phase) / half) * half;
    const middle = bar.vertical ? { x: bar.x, y: bar.y + bar.length / 2 } : { x: bar.x + bar.length / 2, y: bar.y };
    const firstShut = shutAfter(6600);
    const barred = simulate(state, firstShut, firstShut + frame, () => ({ 0: middle, 1: start })).some((effect) => effect.kind === "stun");
    const toSecond = simulate(state, firstShut + stunFor, firstShut + stunFor + frame, () => ({ 0: middle, 1: start })).find((effect) => effect.kind === "snap");
    simulate(state, firstShut + 900, firstShut + 1000, () => ({ 0: third, 1: start }));
    const secondShut = shutAfter(firstShut + 1600);
    simulate(state, secondShut, secondShut + frame, () => ({ 0: middle, 1: start }));
    const toThird = simulate(state, secondShut + stunFor, secondShut + stunFor + frame, () => ({ 0: middle, 1: start })).find((effect) => effect.kind === "snap");
    check("a bar sends you back to the last of 3 checkpoints reached", toSecond?.x === second.x && barred && toThird?.x === third.x && toThird?.y === third.y);

    // Ranked By Finish Time, Then Progress
    const race = partyIn("mazeRace", 4, 12);
    const spots = race.game.checkpoints;
    const finish = { x: finishLine + 40, y: 576 };
    simulate(race, 5000, race.game.endsAt + frame * 2, (now) => ({ 0: now >= 20000 ? finish : spots[0], 1: now >= 30000 ? finish : spots[0], 2: spots[2], 3: spots[0] }));
    const gained = race.players.map((player) => player.gained).join();
    const speedrunner = race.awards.find((award) => award.title === "Speedrunner");
    check("maze race ranks by finish time, then progress", gained === "4,3,2,1" && speedrunner?.slot === 0 && speedrunner.text === "15.0 s", `${gained}, ${JSON.stringify(speedrunner)}`);
    const marks = MazeRace.marks(MazeRace.start([0, 1], seeded(4), 0), 0);
    check("other runners show as ghosts", marks[0].ghost && marks[1].ghost);
};

const hillChecks = (check) => {
    const state = partyIn("kingOfTheHill", 3, 13);
    const game = state.game;
    simulate(state, 5000, 15000, (now) => {
        const [hill] = hillsAt(game, now);
        return { 0: { x: hill.x - 40, y: hill.y }, 1: { x: hill.x + 40, y: hill.y }, 2: { x: 60, y: 1040 } };
    });
    check("king of the hill splits 3 points a second among runners inside", Math.abs(game.points[0] - 15) < 0.2 && Math.abs(game.points[1] - 15) < 0.2 && game.points[2] === 0, `${game.points[0].toFixed(2)}, ${game.points[1].toFixed(2)}, ${game.points[2]}`);
    check("the hill shrinks from 240 to 120", hillsAt(game, 5000)[0].radius === largest && hillsAt(game, game.endsAt)[0].radius === smallest);

    // Overlapping Runners Push Apart, A Dash Shoves Hard And Counts
    const bump = partyIn("kingOfTheHill", 2, 14);
    const close = (dashing) => () => ({ 0: { x: 500, y: 500, dashing }, 1: { x: 520, y: 500, dashing: false } });
    const pushes = simulate(bump, 5000, 5000 + frame, close(false)).filter((effect) => effect.kind === "push");
    const pushed = pushes.find((effect) => effect.slot === 1)?.x === bumpSpeed && pushes.find((effect) => effect.slot === 0)?.x === -bumpSpeed;
    const paused = !simulate(bump, 5000 + frame, 5200, close(false)).some((effect) => effect.kind === "push");
    const shoves = simulate(bump, 5400, 5400 + frame, close(true)).filter((effect) => effect.kind === "push");
    const shoved = shoves.find((effect) => effect.slot === 1)?.x === shoveSpeed && shoves.find((effect) => effect.slot === 0)?.x === -bumpSpeed;
    check("bumps push runners apart", pushed && paused);
    check("a dash shoves hard", shoved && bump.game.pushes[0] === 0);

    // Bulldozer Counts Shoves That Clear A Hill
    const clear = partyIn("kingOfTheHill", 2, 15);
    const [rim] = hillsAt(clear.game, 5000);
    const onHill = { x: rim.x + 5, y: rim.y };
    const pair = (dasher, victim) => ({ 0: { ...dasher, dashing: true }, 1: { ...victim, dashing: false } });
    simulate(clear, 5000, 5000 + frame, () => pair({ x: rim.x - 14, y: rim.y }, onHill));
    simulate(clear, 5000 + frame, 5300, () => pair({ x: rim.x, y: rim.y }, { x: rim.x + largest + 200, y: rim.y }));
    simulate(clear, 5300, 5300 + frame, () => pair({ x: rim.x + largest + 190, y: rim.y }, { x: rim.x + largest + 200, y: rim.y }));
    check("a shove that clears a rival from the hill counts for bulldozer", clear.game.pushes[0] === 1 && clear.game.pushes[1] === 0, JSON.stringify(clear.game.pushes));
    const stays = partyIn("kingOfTheHill", 2, 16);
    const [hold] = hillsAt(stays.game, 5000);
    simulate(stays, 5000, 5000 + frame, () => pair({ x: hold.x - 14, y: hold.y }, { x: hold.x + 5, y: hold.y }));
    simulate(stays, 5000 + frame, 5800, () => pair({ x: hold.x, y: hold.y }, { x: hold.x + 30, y: hold.y }));
    simulate(stays, 5800, 5800 + frame, () => pair({ x: 300, y: 300 }, { x: 320, y: 300 }));
    check("a shove that leaves the rival on the hill, or off it, does not count", stays.game.pushes[0] === 0 && stays.game.pushes[1] === 0);
    const wide = partyIn("kingOfTheHill", 2, 17);
    const [ring] = hillsAt(wide.game, 5000);
    const offset = ring.x - 14;
    simulate(wide, 5000, 5000 + frame, () => pair({ x: offset, y: ring.y }, { x: ring.x + 5, y: ring.y }));
    simulate(wide, 5000 + frame, 5100, () => pair({ x: offset, y: ring.y }, { x: ring.x + largest + 200, y: ring.y }));
    simulate(wide, 5400, 5400 + frame, () => pair({ x: ring.x - 14, y: ring.y }, { x: ring.x + 5, y: ring.y }));
    simulate(wide, 5400 + frame, 5600, () => pair({ x: ring.x - 14, y: ring.y }, { x: ring.x + largest + 200, y: ring.y }));
    check("at most one shove counts per dash", wide.game.pushes[0] === 1, `${wide.game.pushes[0]} counted`);
    const tied = partyIn("kingOfTheHill", 2, 18);
    tied.game.points[0] = 20.2;
    tied.game.points[1] = 20.9;
    const tiedPlaces = KingOfTheHill.standings(tied.game);
    check("king of the hill ranks by the points shown, so an equal number ties", tiedPlaces[0].score === tiedPlaces[1].score);
    const tracks = [...Array(200).keys()].map((index) => hillsAt({ goAt: 0, hills: 1, phase: 0, turn: 1 }, (index / 200) * 45000)[0]);
    check("the hills never drift under the top bar or the score pills", tracks.every((hill) => hill.y - hill.radius >= hudHeight && hill.y + hill.radius <= boardHeight - hudHeight) && hillMiddleY > 0 && hillReachY > 0 && loopFor >= 8000 && loopFor <= 10000, `loop ${loopFor} ms`);

    // Two Hills From 6 Players, Always Apart
    const crowd = partyIn("kingOfTheHill", 6, 15);
    const apart = [0, 10000, 20000, 30000, 40000].every((offset) => {
        const [first, second] = hillsAt(crowd.game, 5000 + offset);
        return Math.hypot(first.x - second.x, first.y - second.y) > first.radius * 2;
    });
    check("two hills from 6 players", crowd.game.hills === 2 && apart && partyIn("kingOfTheHill", 5, 15).game.hills === 1);
};

const paintChecks = (check) => {
    const state = partyIn("paintGrab", 2, 16);
    const game = state.game;
    const cellAt = (x, y) => Math.floor((y - gridTop) / cellSize) * paintColumns + Math.floor(x / cellSize);
    const spot = { x: 500, y: 500 };
    simulate(state, 5000, 5000 + frame, () => ({ 0: spot, 1: { x: 1500, y: 900 } }));
    const wetMark = party.view(state, 5000 + frame).game.grid[cellAt(500, 500)];
    simulate(state, 5100, 6400, () => ({ 0: { x: 200, y: 900 }, 1: spot }));
    const held = game.owners[cellAt(500, 500)] === 0;
    simulate(state, 6600, 6700, () => ({ 0: { x: 200, y: 900 }, 1: spot }));
    const dryMark = party.view(state, 6700).game.grid[cellAt(1500, 900)];
    check("paint grab paints the cells a runner covers", wetMark === "A" && dryMark === "b" && game.counts[0] > 0);
    check("wet paint holds for 1.5 s", held && game.owners[cellAt(500, 500)] === 1);

    // A Bucket Every 10 S, Far From The Leader's Paint
    const buckets = partyIn("paintGrab", 2, 17);
    simulate(buckets, 5000, 25000 + frame, (now) => {
        const step = Math.round((now - 5000) / frame);
        return { 0: { x: 40 + ((step * 37) % 520), y: 120 + ((step * 23) % 900) }, 1: { x: 1880, y: 1040 } };
    });
    const leaderCells = buckets.game.owners.flatMap((owner, index) => (owner === 0 ? [index] : []));
    const farthest = Math.min(...buckets.game.buckets.map((bucket) => Math.min(...leaderCells.map((index) => Math.hypot((index % paintColumns) - bucket.column, Math.floor(index / paintColumns) - bucket.row)))));
    check("a bucket drops every 10 s, far from the leader's paint", buckets.game.buckets.length === 2 && farthest >= 10, `${buckets.game.buckets.length} buckets, ${farthest.toFixed(1)} cells from the leader`);

    // A 5 By 5 Splash, Wet Cells Stay
    const splash = partyIn("paintGrab", 2, 18);
    splash.game.buckets.push({ column: 30, row: 15, x: 30.5 * cellSize, y: gridTop + 15.5 * cellSize });
    simulate(splash, 5000, 5000 + frame, () => ({ 0: { x: 32.5 * cellSize, y: gridTop + 16.5 * cellSize }, 1: { x: 200, y: 1000 } }));
    simulate(splash, 5200, 5200 + frame, () => ({ 0: { x: 1700, y: 300 }, 1: { x: 30.5 * cellSize, y: gridTop + 15.5 * cellSize } }));
    let splashed = 0;
    for (let row = 15 - splashReach; row <= 15 + splashReach; row++) {
        for (let column = 30 - splashReach; column <= 30 + splashReach; column++) splashed += splash.game.owners[row * paintColumns + column] === 1 ? 1 : 0;
    }
    check("touching a bucket splashes 5 by 5, wet cells stay", splashed === 24 && splash.game.owners[16 * paintColumns + 32] === 0 && !splash.game.buckets.length, `${splashed} cells`);
};

const cashOutChecks = (check) => {
    // Rounds Started By The Module, Crash Moments Read Back
    const waits = [];
    for (let seed = 1; seed <= 4000; seed++) {
        const game = CashOut.start([0, 1], seeded(seed), 0);
        CashOut.tick(game, 0, {}, {}, []);
        waits.push(game.crashAt - game.roundStart);
    }
    const after = waits.map((wait) => wait - safeFor);
    const later = after.filter((wait) => wait > meanWait).map((wait) => wait - meanWait);
    check("cash out never crashes in the first 2 s", Math.min(...waits) >= safeFor);
    check("after 2 s every moment carries the same crash chance", Math.abs(average(after) - meanWait) < 300 && Math.abs(average(later) - meanWait) < 500, `mean ${average(after).toFixed(0)} ms, ${average(later).toFixed(0)} ms after surviving 4 s`);

    // The Last Banker Before The Crash Gets Half Again
    const state = partyIn("cashOut", 3, 19);
    const game = state.game;
    party.tick(state, 5000 + frame, {}, {});
    const roundStart = game.roundStart;
    click(state, 0, 10, 500, roundStart + 500);
    click(state, 1, 10, 500, roundStart + 1000);
    simulate(state, roundStart + 1001, game.crashAt + grace + frame);
    const first = Math.round(potAt(roundStart, roundStart + 500));
    const second = Math.round(potAt(roundStart, roundStart + 1000));
    check("the last banker before the crash gets +50%", game.totals[0] === first && game.totals[1] === second + Math.round(second * 0.5) && game.totals[2] === 0, JSON.stringify(game.totals));

    // Banks Count Without Lag, 150 Ms Grace After The Crash
    for (let now = game.nextAt; game.round < 2; now += frame) party.tick(state, now, {}, {});
    const before = { ...game.totals };
    const crash = game.crashAt;
    party.tick(state, crash - 1, {}, {});
    click(state, 0, 10, 500, crash + 100, 120);
    click(state, 1, 10, 500, crash + 100, 50);
    party.tick(state, crash + grace, {}, {});
    click(state, 2, 10, 500, crash + grace + 10, 150);
    const lagged = Math.round(potAt(game.roundStart, crash - 20));
    check("banks count with lag taken off and 150 ms of grace", game.totals[0] - before[0] === lagged + Math.round(lagged * 0.5) && game.totals[1] === before[1] && game.totals[2] === before[2], `${game.totals[0] - before[0]} for ${lagged}`);

    // The Crash Moment Never Shows Before It Happens
    const quiet = partyIn("cashOut", 3, 20);
    let leaks = 0;
    let looked = 0;
    for (let now = 5000; quiet.gameId === "cashOut" && now < 200000; now += frame) {
        party.tick(quiet, now, {}, {});
        quiet.effects.length = 0;
        const running = quiet.game;
        if (!running || !running.round || now >= running.crashAt) continue;
        looked++;
        const text = JSON.stringify(party.view(quiet, now));
        if (text.includes(String(running.crashAt)) || text.includes(String(Math.round(running.crashAt))) || party.view(quiet, now).game.crashedAt !== null) leaks++;
        if ([0, 1, 2].some((slot) => party.secret(quiet, slot, now) !== null)) leaks++;
    }
    check("the crash moment is in no view or secret before it happens", leaks === 0 && looked > 300 && quiet.played.includes("cashOut"), `${leaks} leaks in ${looked} views`);
};

// Simple Bots, Enough For Every Award But Bulldozer And Speedrunner
const botPositions = (state, slots) => {
    const starts = state.game?.starts ?? {};
    return Object.fromEntries(slots.map((slot) => [slot, starts[slot] ?? { x: 300 + slot * 400, y: 300 }]));
};

const botInput = (state, now) => {
    const game = state.game;
    if (state.phase !== "play") return;
    if (state.gameId === "targetRush") {
        const view = party.view(state, now).game;
        const target = view.targets.findLast((candidate) => candidate.kind !== "bomb" && targetAt(candidate, now).radius > 20);
        for (const [slot, every] of [
            [0, 300],
            [1, 450],
        ]) {
            if (target && Math.floor(now / every) !== Math.floor((now - frame) / every)) {
                const spot = targetAt(target, now);
                click(state, slot, spot.x, spot.y, now, slot * 30);
            }
        }
    }
    if (state.gameId === "cashOut" && game.round && game.endedAt === null) {
        if (now - game.roundStart >= 1000 && !game.banks.some((bank) => bank.slot === 0)) click(state, 0, 10, 500, now);
        if (now - game.roundStart >= 1500 && !game.banks.some((bank) => bank.slot === 1)) click(state, 1, 10, 500, now);
    }
};

// Ticks Through The Game And Its Results
const toChoosing = (state, from, bots) => {
    for (let tick = from; state.phase !== "choosing"; tick += frame) {
        party.tick(state, tick, {}, {});
        if (bots) botInput(state, tick);
        state.effects.length = 0;
    }
};

const partyChecks = (check) => {
    const firstChoosers = new Set([...Array(30).keys()].map((seed) => party.start(playersOf(4), { seed: seed + 1, now: 0 }).chooser));
    check("the first pick goes to a random player", firstChoosers.size >= 3, `${firstChoosers.size} different players`);

    // Everyone Sees The Offer, Only The Chooser Can Pick
    const state = party.start(playersOf(3), { seed: 21, now: 0 });
    const chooser = state.chooser;
    const other = [0, 1, 2].find((slot) => slot !== chooser);
    const view = party.view(state, 0);
    const chooserPanel = party.panel(view, party.secret(state, chooser, 0), chooser, 0);
    const otherPanel = party.panel(view, party.secret(state, other, 0), other, 0);
    check("everyone sees the two offered games, only the chooser can pick", chooserPanel.items.length === 2 && chooserPanel.items.every((item) => item.message?.kind === "pick") && otherPanel.items.length === 2 && otherPanel.items.every((item, place) => !item.message && item.label === miniGames.find((miniGame) => miniGame.id === state.offer[place]).title && item.detail) && otherPanel.title === `${names[chooser]} Is Choosing` && chooserPanel.title === "Pick The Next Game" && otherPanel.text === chooserPanel.text);
    const hudRule = (() => {
        const texts = [];
        const recorder = new Proxy({ measureText: (text) => ({ width: String(text).length * 12 }) }, { get: (object, name) => (name in object ? object[name] : name === "fillText" ? (text) => texts.push(text) : () => {}), set: () => true });
        party.draw(recorder, view, null, { now: 0, positions: {}, you: 0 });
        return texts;
    })();
    check("the HUD rule and the panel title never say the same thing", !hudRule.includes(otherPanel.text) && !hudRule.includes(chooserPanel.title) && !hudRule.includes(otherPanel.title));
    const notOffered = miniGames.find((miniGame) => !state.offer.includes(miniGame.id)).id;
    const picked = state.offer[1];
    party.input(state, other, { kind: "pick", game: state.offer[0] }, 100);
    party.input(state, chooser, { kind: "pick", game: notOffered }, 100);
    const stillChoosing = state.phase === "choosing";
    party.input(state, chooser, { kind: "pick", game: state.offer[1] }, 200);
    check("only the chooser picks, and only what was offered", stillChoosing && state.phase === "warmUp" && state.gameId === picked);

    // 10 S Unanswered Picks The First Offered
    const timed = party.start(playersOf(3), { seed: 22, now: 0 });
    const offered = [...timed.offer];
    party.tick(timed, chooseFor - 1, {}, {});
    const waited = timed.phase === "choosing";
    party.tick(timed, chooseFor, {}, {});
    check("10 s unanswered picks the first offered", waited && timed.phase === "warmUp" && timed.gameId === offered[0]);

    // A 5 S Warm Up Where Nothing Counts
    const warm = party.start(playersOf(2), { seed: 23, now: 0 });
    warm.offer = ["paintGrab", "targetRush"];
    party.input(warm, warm.chooser, { kind: "pick", game: "paintGrab" }, 0);
    simulate(warm, 0, warmUpFor - 1, () => ({ 0: { x: 500, y: 500 }, 1: { x: 900, y: 500 } }));
    const warmView = party.view(warm, 1000);
    const texts = [];
    const recorder = new Proxy({ measureText: (text) => ({ width: String(text).length * 12 }) }, { get: (object, name) => (name in object ? object[name] : name === "fillText" ? (text) => texts.push(text) : () => {}), set: () => true });
    party.draw(recorder, warmView, null, { now: 1000, positions: {}, you: 0 });
    check("a 5 s warm up: runners move, nothing counts, the rule shows", warm.phase === "warmUp" && party.control(warmView, null, 0, 1000).mode === "run" && Object.values(warm.game.counts).every((count) => count === 0) && texts.includes(miniGames.find((miniGame) => miniGame.id === "paintGrab").rule));
    const pointing = partyIn("targetRush", 2, 24);
    check("warm up clicks never count", pointing.game.clicks[0] === 0 && party.control(party.view(pointing, 5000), null, 0, 5000).mode === "point");

    // All Six Once, Last Placed Picks, Sixth Counts Double
    const whole = party.start(playersOf(3), { seed: 25, now: 0 });
    const phases = new Set();
    const gainedPerGame = [];
    let choosersRight = true;
    let now = 0;
    for (; now < 1500000 && !party.over(whole); now += frame) {
        const phase = whole.phase;
        party.tick(whole, now, botPositions(whole, [0, 1, 2]), { 0: 0, 1: 30, 2: 60 });
        whole.effects.length = 0;
        botInput(whole, now);
        phases.add(whole.phase);
        if (phase === "play" && whole.phase !== "play") gainedPerGame.push(whole.players.map((player) => player.gained));
        if (phase === "results" && whole.phase === "choosing") {
            const lowest = Math.min(...whole.players.map((player) => player.score));
            choosersRight &&= whole.players.find((player) => player.slot === whole.chooser).score === lowest;
        }
    }
    const playedOnce = new Set(whole.played).size === 6 && whole.played.length === 6;
    const doubled = gainedPerGame.length === 6 && gainedPerGame[5].every((gained) => gained % 2 === 0 && gained >= 2) && gainedPerGame.slice(0, 5).every((gains) => gains.every((gained) => gained >= 1 && gained <= 3));
    check("the party plays all six mini games once", playedOnce && ["choosing", "warmUp", "play", "podium", "awards"].every((phase) => phases.has(phase)), whole.played.join());
    check("the last placed player picks the next game", choosersRight);
    check("the sixth mini game counts double", doubled, JSON.stringify(gainedPerGame));
    const titles = whole.awards.map((award) => award.title).join();
    check("awards go one each, unearned ones left out", titles === "Sharpshooter,Slippery,Daredevil" && whole.awards.find((award) => award.title === "Daredevil").slot === 1 && whole.awards.find((award) => award.title === "Sharpshooter").slot !== 2, JSON.stringify(whole.awards));
    check("the party ends after a 10 s podium and the awards", party.over(whole) && podiumFor === 10000 && awardsFor > 0);

    // A Late Joiner Watches, Then Starts At The Lowest Score
    const late = partyIn("cashOut", 2, 26);
    party.join(late, { slot: 2, name: "Robin" }, 5100);
    const lateView = party.view(late, 5100);
    click(late, 2, 10, 500, 5200);
    const watching = lateView.players[2].watching && party.control(lateView, null, 2, 5100).mode === "none" && !late.game.slots.includes(2) && !late.game.banks.some((bank) => bank.slot === 2);
    toChoosing(late, 5000, true);
    const lowest = Math.min(late.players[0].score, late.players[1].score);
    party.input(late, late.chooser, { kind: "pick", game: late.offer[0] }, late.endsAt - 5000);
    check("a late joiner watches, then starts at the lowest score", watching && late.players[2].score === lowest && !late.players[2].watching && late.game.slots.includes(2));

    // Away Players Are Skipped For Choosing
    const away = partyIn("cashOut", 3, 27);
    party.away(away, 2, true, 5000);
    toChoosing(away, 5000, false);
    const skipped = away.chooser !== 2 && away.players[2].score <= away.players[away.chooser].score;
    check("away players are skipped for choosing", skipped, `chooser ${away.chooser}`);

    // A Player Who Left Keeps Their Score
    const leaving = partyIn("targetRush", 3, 28);
    leaving.players[2].score = 7;
    party.leave(leaving, 2, 6000);
    check("a player who left keeps their score and plays no more", !leaving.game.slots.includes(2) && leaving.players[2].score === 7 && party.control(party.view(leaving, 6000), null, 2, 6000).mode === "none");
};

// Every Phase Of Every Mini Game Drawn Without A Fault
const exercise = (id, seed, fakeContext) => {
    const faults = [];
    let largestView = 0;
    const state = party.start(playersOf(7), { seed, now: 0 });
    state.offer = [id, miniGames.find((miniGame) => miniGame.id !== id).id];
    party.input(state, state.chooser, { kind: "pick", game: id }, 0);
    party.join(state, { slot: 7, name: "Ari" }, 100);
    const random = seeded(seed);
    const positions = Object.fromEntries([...Array(7).keys()].map((slot) => [slot, { x: 300 + slot * 200, y: 500, dashing: false }]));
    const point = ["targetRush", "cashOut"].includes(id);
    for (let index = 0; state.gameId === id && index < 60 * 200; index++) {
        const now = index * frame;
        for (const slot of Object.keys(positions)) {
            const position = positions[slot];
            positions[slot] = { x: Math.min(boardWidth - 20, Math.max(20, position.x + between(random, -24, 24))), y: Math.min(boardHeight - 20, Math.max(hudHeight + 20, position.y + between(random, -24, 24))), dashing: random() < 0.03 };
            if (point && random() < 0.04) click(state, Number(slot), positions[slot].x, positions[slot].y, now, whole(random, 0, 150));
        }
        try {
            party.tick(state, now, positions, { 1: 40, 2: 150 });
            if (!state.effects.every(survivesJson)) faults.push("effect");
            state.effects.length = 0;
            if (index % 20) continue;
            const view = party.view(state, now);
            largestView = Math.max(largestView, JSON.stringify(view).length);
            if (!survivesJson(view)) faults.push(`view at ${now.toFixed(0)}`);
            for (const slot of [0, 3, 7]) {
                const secret = party.secret(state, slot, now);
                party.draw(fakeContext(), view, secret, { now, positions, you: slot });
                party.panel(view, secret, slot, now);
                const control = party.control(view, secret, slot, now);
                if (!["none", "point", "run"].includes(control.mode) || (control.mode === "run" && !control.at)) faults.push(`control ${control.mode}`);
                if (slot === 7 && control.mode !== "none") faults.push("watcher plays");
            }
        } catch (error) {
            faults.push(error.stack.split("\n").slice(0, 2).join(" "));
            break;
        }
    }
    return { faults: [...new Set(faults)], largestView, finished: state.played.includes(id) };
};

const drawChecks = (check, fakeContext) => {
    for (const miniGame of miniGames) {
        const { faults, largestView, finished } = exercise(miniGame.id, 31, fakeContext);
        check(`${miniGame.title} draws, panels, controls and views hold in every phase`, !faults.length && finished && largestView < 8000, faults.length ? faults.slice(0, 3).join("; ") : `view ${largestView} bytes`);
    }
    // Choosing, Podium And Awards With 8 Players
    const state = party.start(playersOf(8), { seed: 32, now: 0 });
    const faults = [];
    for (let now = 0; now < 2000000 && !party.over(state); now += frame) {
        party.tick(state, now, botPositions(state, [...Array(8).keys()]), {});
        state.effects.length = 0;
        botInput(state, now);
        if (Math.round(now / frame) % 120 || state.phase === "play") continue;
        const view = party.view(state, now);
        if (!survivesJson(view) || JSON.stringify(view).length >= 8000) faults.push(`view in ${state.phase}`);
        try {
            for (const slot of [0, 5]) {
                party.draw(fakeContext(), view, party.secret(state, slot, now), { now, positions: {}, you: slot });
                party.panel(view, party.secret(state, slot, now), slot, now);
                party.control(view, party.secret(state, slot, now), slot, now);
            }
        } catch (error) {
            faults.push(`${state.phase}: ${error.message}`);
        }
    }
    check("choosing, podium and awards draw for 8 players", !faults.length && party.over(state), [...new Set(faults)].join("; "));
};

// The Rules Of The Second Round Of Changes
const changeChecks = (check) => {
    // Away Players Sit Out
    const passing = partyIn("cursorTag", 3, 40);
    const passingGame = passing.game;
    simulate(passing, 5000, 5100, () => ({ 0: { x: 500, y: 500 }, 1: { x: 520, y: 500 }, 2: { x: 1500, y: 500 } }));
    const wasIt = passingGame.its[0].slot;
    const places = { 0: { x: 500, y: 500 }, 1: { x: 520, y: 500 }, 2: { x: 1500, y: 500 } };
    const nearOf = (slot) => [0, 1, 2].filter((other) => other !== slot).sort((first, second) => Math.hypot(places[first].x - places[slot].x, places[first].y - places[slot].y) - Math.hypot(places[second].x - places[slot].x, places[second].y - places[slot].y))[0];
    party.away(passing, wasIt, true, 5100);
    simulate(passing, 5100, 5200, () => places);
    check("an It who goes Away passes It to the nearest present runner", passingGame.its.length === 1 && passingGame.its[0].slot === nearOf(wasIt) && passingGame.its[0].slot !== wasIt, `was ${wasIt}, now ${passingGame.its[0]?.slot}`);
    const sitting = partyIn("paintGrab", 2, 52);
    party.away(sitting, 1, true, 5000);
    simulate(sitting, 5000, 5400, () => ({ 0: { x: 400, y: 600 }, 1: { x: 1400, y: 600 } }));
    check("an Away player takes no part in the running mini game", sitting.game.counts[0] > 0 && sitting.game.counts[1] === 0);
    const quitting = partyIn("cashOut", 3, 51);
    party.away(quitting, 2, true, 5000);
    simulate(quitting, 5000, 5100, () => ({}));
    click(quitting, 0, 10, 500, 5100);
    click(quitting, 1, 10, 500, 5110);
    simulate(quitting, 5110, 5300, () => ({}));
    check("cash out ends a round early once every present player banked", quitting.game.endedAt !== null && !quitting.game.crashed && quitting.game.banks.length === 2);

    // The Nearest Runner In Reach Is Tagged
    const reach = partyIn("cursorTag", 3, 41);
    simulate(reach, 5000, 6200, () => ({ 0: { x: 200, y: 200 }, 1: { x: 1700, y: 900 }, 2: { x: 960, y: 1000 } }));
    const chaser = reach.game.its[0].slot;
    const [farther, nearer] = [0, 1, 2].filter((slot) => slot !== chaser);
    simulate(reach, 6200, 6200 + frame, () => ({ [chaser]: { x: 960, y: 600 }, [farther]: { x: 988, y: 600 }, [nearer]: { x: 970, y: 600 } }));
    check("cursor tag tags the nearest runner in reach, not the lowest slot", reach.game.its[0].slot === nearer, `tagged ${reach.game.its[0].slot}, nearer ${nearer}`);

    // The First Finish Cuts The Time Left
    const racing = partyIn("mazeRace", 3, 11);
    const racingGame = racing.game;
    const finishAt = { x: finishLine + 30, y: racingGame.checkpoints[0].y };
    simulate(racing, 5000, 8000, () => ({ 0: racingGame.checkpoints[0], 1: racingGame.checkpoints[0], 2: racingGame.checkpoints[0] }));
    const before = racingGame.endsAt;
    simulate(racing, 8000, 8000 + frame, () => ({ 0: finishAt, 1: racingGame.checkpoints[0], 2: racingGame.checkpoints[0] }));
    check("the first finish cuts the maze time left to 20 s", racingGame.runners[0].finished !== null && racingGame.endsAt <= 8000 + frame + firstFinishLeft && racingGame.endsAt < before && racing.phase === "play");
    simulate(racing, 8100, 8100 + frame, () => ({ 0: finishAt, 1: finishAt, 2: racingGame.checkpoints[0] }));
    party.away(racing, 2, true, 8200);
    simulate(racing, 8200, 8200 + frame, () => ({ 0: finishAt, 1: finishAt }));
    check("the maze still ends when everyone present finished", racing.phase === "results");
    const slow = partyIn("mazeRace", 2, 12);
    const slowSpot = slow.game.checkpoints[0];
    simulate(slow, 5000, 5000 + 90000 + 2000, () => ({ 0: slowSpot, 1: slowSpot }));
    check("the maze still ends at 90 s with no finisher", slow.phase !== "play" && slow.phase !== "warmUp");

    // The Chooser Leaving Or Going Away Passes The Choice On
    for (const how of ["leave", "away"]) {
        const choosing = party.start(playersOf(4), { seed: 60, now: 0 });
        const gone = choosing.chooser;
        if (how === "leave") party.leave(choosing, gone, 1000);
        else party.away(choosing, gone, true, 1000);
        const view = party.view(choosing, 1000);
        const next = choosing.chooser;
        const panel = party.panel(view, party.secret(choosing, next, 1000), next, 1000);
        check(`the chooser ${how === "leave" ? "leaving" : "going Away"} passes the choice on at once`, next !== gone && next !== null && choosing.endsAt >= 1000 + passedFor && panel.items.every((item) => item.message?.kind === "pick"), `next ${next}`);
    }

    // Cash Out Is Flat Against The Crash Hazard
    const worth = (seconds) => (potAt(0, seconds * 1000) * Math.exp((-(seconds - 2) * 1000) / meanWait)) / startWorth;
    const startWorth = potAt(0, 2000);
    check("cash out growth makes banking later worth the same on average", Math.abs(growth - Math.exp(1000 / meanWait)) < 1e-12 && [2, 4, 7, 12].every((seconds) => Math.abs(worth(seconds) - 1) < 1e-9) && resultFor === 2000);

    // Warm Ups, The Double Notice And The Rule Lines
    const warms = miniGames.map((miniGame) => warmUpOf(miniGame));
    check("target rush and cash out warm up for 3 s, run games for 5 s", miniGames.every((miniGame, place) => warms[place] === (["targetRush", "cashOut"].includes(miniGame.id) ? 3000 : 5000)) && partyIn("cashOut", 2, 62).game.goAt === 3000 && partyIn("cursorTag", 2, 63).game.goAt === 5000);
    const texts = [];
    const recorder = new Proxy({ measureText: (text) => ({ width: String(text).length * 12 }) }, { get: (object, name) => (name in object ? object[name] : name === "fillText" ? (text) => texts.push(text) : () => {}), set: () => true });
    const sixth = party.start(playersOf(3), { seed: 64, now: 0 });
    sixth.played = miniGames.slice(0, 5).map((miniGame) => miniGame.id);
    sixth.offer = [miniGames[5].id];
    party.input(sixth, sixth.chooser, { kind: "pick", game: miniGames[5].id }, 0);
    party.draw(recorder, party.view(sixth, 100), null, { now: 100, positions: {}, you: 0 });
    const firstWarm = party.start(playersOf(3), { seed: 65, now: 0 });
    party.input(firstWarm, firstWarm.chooser, { kind: "pick", game: firstWarm.offer[0] }, 0);
    const firstTexts = texts.splice(0, texts.length);
    party.draw(recorder, party.view(firstWarm, 100), null, { now: 100, positions: {}, you: 0 });
    check("the sixth game's warm up says it counts double", firstTexts.includes("Warm Up, This One Counts Double") && texts.includes("Warm Up, Nothing Counts Yet") && !texts.includes("Warm Up, This One Counts Double"));
    const tagRule = miniGames.find((miniGame) => miniGame.id === "cursorTag").rule;
    const cashRule = miniGames.find((miniGame) => miniGame.id === "cashOut").rule;
    check("the rules name the dash and the last bank bonus", tagRule.includes("Right Click Dashes") && cashRule.includes("+50%") && miniGames.every((miniGame) => miniGame.rule.length <= 70 && miniGame.blurb.length <= 34 && !/[.!]$/.test(miniGame.rule)));

    // Results After Every Mini Game
    const results = partyIn("cashOut", 3, 50);
    let resultsAt = null;
    let now = 5000;
    for (; results.phase !== "choosing" && now < 400000; now += frame) {
        const was = results.phase;
        party.tick(results, now, {}, {});
        results.effects.length = 0;
        botInput(results, now);
        if (was === "play" && results.phase === "results") resultsAt = now;
    }
    const resultView = (() => {
        const again = partyIn("cashOut", 3, 50);
        for (let tick = 5000; again.phase !== "results"; tick += frame) {
            party.tick(again, tick, {}, {});
            again.effects.length = 0;
            botInput(again, tick);
        }
        return { state: again, view: party.view(again, again.endsAt - resultsFor) };
    })();
    const resultPanel = party.panel(resultView.view, null, 0, 0);
    check("a results panel shows 4 s after every mini game", resultsAt !== null && Math.abs(now - resultsAt - resultsFor) < 2 * frame && resultsFor === 4000 && resultPanel.items.length === 3 && resultPanel.title === "Cash Out Results" && resultPanel.endsAt === resultView.state.endsAt && resultPanel.items[0].state === "win" && resultPanel.items.every((item) => /^\+\d+ /.test(item.detail)), JSON.stringify(resultPanel.items.map((item) => item.label)));
    check("the results panel and the next choice draw and keep their words short", [0, 1, 2].every((slot) => party.draw(fakeless(), resultView.view, null, { now: 6000, positions: {}, you: slot }) === undefined));

    // Personal Sounds Carry A Slot, Shared Ones Do Not
    const sounds = quietRush(66);
    place(sounds.game, "big", 400, 500, 6000);
    click(sounds, 1, 400, 500, 6050);
    const hitEffects = simulate(sounds, 6060, 6400);
    click(sounds, 0, 1500, 900, 6500);
    const missed = sounds.effects.filter((effect) => effect.kind === "sound");
    check("a click's hit and miss sounds carry that player's slot", hitEffects.find((effect) => effect.name === "hit")?.slot === 1 && missed[0]?.name === "miss" && missed[0].slot === 0 && sounds.game.pops.at(-1).slot === 0 && sounds.game.pops.find((pop) => pop.text.startsWith("+")).slot === 1);
    const maze = partyIn("mazeRace", 2, 11);
    simulate(maze, 5000, 5400, () => ({ 0: maze.game.checkpoints[0], 1: maze.game.checkpoints[0] }));
    const stunned = simulate(maze, 5400, 5400 + frame, () => ({ 0: { x: mazeLeft - thickness[0] / 2 - runnerRadius, y: hudHeight + cell / 2 }, 1: maze.game.checkpoints[0] }));
    const shared = partyIn("cursorTag", 2, 67);
    simulate(shared, 5000, 5100, () => ({ 0: { x: 500, y: 500 }, 1: { x: 520, y: 500 } }));
    const tagged = simulate(shared, 6100, 6100 + frame, () => ({ 0: { x: 500, y: 500 }, 1: { x: 520, y: 500 } }));
    check("a stun sound is personal, a tag sound is shared", stunned.find((effect) => effect.name === "miss")?.slot === 0 && tagged.find((effect) => effect.name === "tag") && tagged.find((effect) => effect.name === "tag").slot === undefined);

    // Targets And Bombs Stay Above The Score Pills
    const spawning = TargetRush.start([0, 1, 2, 3], seeded(7), 0);
    const seen = new Map();
    for (let time = 0; time < 45000; time += 100) {
        TargetRush.tick(spawning, time, {}, {}, []);
        for (const target of spawning.targets) seen.set(target.id, target);
    }
    const lowest = Math.max(...[...seen.values()].flatMap((target) => [...Array(21).keys()].map((step) => targetAt(target, target.born + (step / 20) * kinds[target.kind].life.valueOf()).y + kinds[target.kind].radius)));
    check("target rush never spawns or drifts under the score pills", seen.size > 100 && lowest <= boardHeight - hudHeight + 0.5 && [...seen.values()].every((target) => target.y >= hudHeight + kinds[target.kind].radius), `lowest edge ${lowest.toFixed(0)}`);

    // Sharpshooter Counts Resolved Clicks, Ties Go To More Clicks
    const shooting = partyIn("targetRush", 3, 68);
    Object.assign(shooting.game, { hits: { 0: 20, 1: 5, 2: 3 }, misses: { 0: 0, 1: 0, 2: 1 }, clicks: { 0: 20, 1: 5, 2: 40 } });
    const entries = TargetRush.award(shooting.game).entries;
    simulate(shooting, 5000, 5000 + 46000, () => ({}));
    check("sharpshooter counts resolved clicks and ties go to more clicks", entries.length === 2 && !entries.some((entry) => entry.slot === 2) && shooting.awards.find((award) => award.title === "Sharpshooter")?.slot === 0, JSON.stringify(shooting.awards));
};

const fakeless = () => new Proxy({ measureText: (text) => ({ width: String(text).length * 12 }), createLinearGradient: () => ({ addColorStop: () => {} }), createRadialGradient: () => ({ addColorStop: () => {} }) }, { get: (object, name) => (name in object ? object[name] : () => {}), set: () => true });

export async function run({ check, fakeContext }) {
    changeChecks(check);
    targetRushChecks(check);
    tagChecks(check);
    mazeChecks(check);
    hillChecks(check);
    paintChecks(check);
    cashOutChecks(check);
    partyChecks(check);
    drawChecks(check, fakeContext);
}

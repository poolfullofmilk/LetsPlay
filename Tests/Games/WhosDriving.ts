// Who's Driving, Every Rule Plus Bot Drives For Balance
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { accept, newRunner, step, zoneFactor } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, boardWidth, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import gameModule, { cursorRadius, cursorSpeed, phaseLengths, replayLengthOf, roundPoints, routeBand, routeSeconds } from "../../LetsPlay.Desktop/Scripts/Games/WhosDriving.ts";
import { boards, hopSeconds, landmarkRadius } from "../../LetsPlay.Desktop/Scripts/Games/WhosDrivingBoards.ts";
import type { Board } from "../../LetsPlay.Desktop/Scripts/Games/WhosDrivingBoards.ts";
import type { GameModule, Point, Random, Seat, Wall } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import type { Runner } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import type { WhosDrivingLeg, WhosDrivingLegSpan, WhosDrivingSecret, WhosDrivingState, WhosDrivingView } from "../../LetsPlay.Desktop/Scripts/Games/WhosDriving.ts";
import type { Check, FakeContext, Harness } from "../games.ts";

const game: GameModule<WhosDrivingState, WhosDrivingView, WhosDrivingSecret> = gameModule;

const frame = 1000 / 60;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
const playersOf = (count: number): Seat[] => [...Array(count).keys()].map((slot) => ({ slot, name: names[slot] }));
const afterDrive = ["replay", "claims", "talk", "vote", "reveal"];

// Ends The Current Phase As If Its Time Ran Out
const skip = (state: WhosDrivingState) => game.tick(state, state.endsAt, {}, {});

const skipTo = (state: WhosDrivingState, phase: string) => {
    for (let guard = 0; state.phase !== phase && guard < 400; guard++) skip(state);
    return state;
};

const sameJson = (first: unknown, second: unknown): boolean => {
    if (typeof first !== typeof second) return false;
    if (first === null || second === null || typeof first !== "object" || typeof second !== "object") return first === second;
    if (Array.isArray(first) !== Array.isArray(second)) return false;
    const firstKeys = Object.keys(first);
    const secondKeys = Object.keys(second);
    return firstKeys.length === secondKeys.length && firstKeys.every((key) => key in second && sameJson((first as Record<string, unknown>)[key], (second as Record<string, unknown>)[key]));
};

const survivesJson = (view: WhosDrivingView) => sameJson(view, JSON.parse(JSON.stringify(view)));

const legsOf = (legs: WhosDrivingLeg[], slot: number) => legs.filter((leg) => leg.slot === slot);
const lengthOf = (leg: WhosDrivingLegSpan) => leg.end - leg.start;

// Bots Plan Over A Grid, Clear Of Lava Where Possible
const cellSize = 16;
const columns = Math.ceil(boardWidth / cellSize);
const rows = Math.ceil(boardHeight / cellSize);
const neighbours: [number, number, number][] = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
];
const costCache = new Map<number, Float64Array>();
const fieldCache = new Map<string, Float64Array>();

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

const nearestOn = (pool: Wall, position: Point): Point => {
    if (pool.radius == null) return { x: clamp(position.x, pool.x, pool.x + pool.width), y: clamp(position.y, pool.y, pool.y + pool.height) };
    const distance = Math.hypot(position.x - pool.x, position.y - pool.y) || 1;
    return { x: pool.x + ((position.x - pool.x) / distance) * pool.radius, y: pool.y + ((position.y - pool.y) / distance) * pool.radius };
};

interface Nearest extends Point {
    distance: number;
}

const nearestLava = (board: Board, position: Point): Nearest => {
    let best: Nearest | null = null;
    for (const pool of board.lava) {
        const point = nearestOn(pool, position);
        const inside = pool.radius == null ? point.x === position.x && point.y === position.y : Math.hypot(position.x - pool.x, position.y - pool.y) < pool.radius;
        const distance = inside ? 0 : Math.hypot(point.x - position.x, point.y - position.y);
        if (!best || distance < best.distance) best = { x: point.x, y: point.y, distance };
    }
    // Every Board Has Lava
    return best!;
};

const costsOf = (boardIndex: number): Float64Array => {
    const cached = costCache.get(boardIndex);
    if (cached) return cached;
    const board = boards[boardIndex];
    const costs = new Float64Array(columns * rows);
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const point = { x: (column + 0.5) * cellSize, y: (row + 0.5) * cellSize };
            const clearance = nearestLava(board, point).distance - cursorRadius;
            const inside = point.x > 16 && point.x < boardWidth - 16 && point.y > hudHeight + 16 && point.y < boardHeight - 16;
            // Squeezes Cost Dearly, Open Ground Cheaply, Mud Double
            const squeeze = clearance < 24 ? 24 : 4 * Math.max(0, 1 - clearance / 64);
            costs[row * columns + column] = !inside || clearance <= 0 ? Infinity : (zoneFactor(point, board.mud) < 1 ? 2 : 1) + squeeze;
        }
    }
    costCache.set(boardIndex, costs);
    return costs;
};

type Heap = [number, number][];

const heapPush = (heap: Heap, priority: number, value: number) => {
    heap.push([priority, value]);
    for (let index = heap.length - 1; index > 0; ) {
        const parent = (index - 1) >> 1;
        if (heap[parent][0] <= heap[index][0]) break;
        [heap[parent], heap[index]] = [heap[index], heap[parent]];
        index = parent;
    }
};

const heapPop = (heap: Heap) => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
        heap[0] = last;
        for (let index = 0; ; ) {
            const left = index * 2 + 1;
            const right = left + 1;
            let smallest = index;
            if (left < heap.length && heap[left][0] < heap[smallest][0]) smallest = left;
            if (right < heap.length && heap[right][0] < heap[smallest][0]) smallest = right;
            if (smallest === index) break;
            [heap[smallest], heap[index]] = [heap[index], heap[smallest]];
            index = smallest;
        }
    }
    return top;
};

const cellOf = (position: Point) => clamp(Math.floor(position.y / cellSize), 0, rows - 1) * columns + clamp(Math.floor(position.x / cellSize), 0, columns - 1);

// Cost From One Cell To Every Cell Over A Grid Of Costs
const distancesFrom = (costs: Float64Array, from: number): Float64Array => {
    const distances = new Float64Array(columns * rows).fill(Infinity);
    const heap: Heap = [];
    distances[from] = 0;
    heapPush(heap, 0, from);
    while (heap.length > 0) {
        const [distance, cell] = heapPop(heap);
        if (distance > distances[cell]) continue;
        const column = cell % columns;
        const row = (cell - column) / columns;
        for (const [stepColumn, stepRow, length] of neighbours) {
            const nextColumn = column + stepColumn;
            const nextRow = row + stepRow;
            if (nextColumn < 0 || nextColumn >= columns || nextRow < 0 || nextRow >= rows) continue;
            // No Squeezing Diagonally Past Two Blocked Cells
            if (stepColumn !== 0 && stepRow !== 0 && (costs[row * columns + nextColumn] === Infinity || costs[nextRow * columns + column] === Infinity)) continue;
            const next = nextRow * columns + nextColumn;
            const cost = ((costs[cell] + costs[next]) / 2) * length * cellSize;
            if (cost === Infinity || distance + cost >= distances[next]) continue;
            distances[next] = distance + cost;
            heapPush(heap, distances[next], next);
        }
    }
    return distances;
};

// Travel Cost From Every Cell To One Landmark
const fieldTo = (boardIndex: number, landmarkIndex: number): Float64Array => {
    const key = `${boardIndex} ${landmarkIndex}`;
    const cached = fieldCache.get(key);
    if (cached) return cached;
    const distances = distancesFrom(costsOf(boardIndex), cellOf(boards[boardIndex].landmarks[landmarkIndex]));
    fieldCache.set(key, distances);
    return distances;
};

// The Page Ran This At Load Until 8 December 2026: Seconds Between Landmarks Around Lava, Mud At Half Speed, Less A Pad's Reach
const searchHops = (board: Board): number[][] => {
    const seconds = new Float64Array(columns * rows);
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const point = { x: (column + 0.5) * cellSize, y: (row + 0.5) * cellSize };
            const inside = point.x > 10 && point.x < boardWidth - 10 && point.y > hudHeight + 10 && point.y < boardHeight - 10;
            seconds[row * columns + column] = !inside || nearestLava(board, point).distance <= cursorRadius + 6 ? Infinity : 1 / (cursorSpeed * zoneFactor(point, board.mud));
        }
    }
    return board.landmarks.map((from) => {
        const reach = distancesFrom(seconds, cellOf(from));
        return board.landmarks.map((to) => Math.max(0, reach[cellOf(to)] - (landmarkRadius + cursorRadius) / cursorSpeed));
    });
};

// Follows The Field Downhill A Little Ahead Of The Cursor
const aheadOf = (distances: Float64Array, position: Point, cells: number): Point => {
    let cell = cellOf(position);
    for (let count = 0; count < cells; count++) {
        const column = cell % columns;
        const row = (cell - column) / columns;
        let best = cell;
        for (const [stepColumn, stepRow] of neighbours) {
            const nextColumn = column + stepColumn;
            const nextRow = row + stepRow;
            if (nextColumn < 0 || nextColumn >= columns || nextRow < 0 || nextRow >= rows) continue;
            const next = nextRow * columns + nextColumn;
            if (distances[next] < distances[best]) best = next;
        }
        if (best === cell) break;
        cell = best;
    }
    return { x: ((cell % columns) + 0.5) * cellSize, y: (Math.floor(cell / columns) + 0.5) * cellSize };
};

const gaussian = (random: Random) => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

// Human Flaws: Slow To Notice, Drifting Hand, Wobbly Aim, Overshoot
const tuning = {
    reaction: [500, 1100],
    careful: [330, 480],
    carefulWithin: 70,
    handSpeed: 2400,
    driftChance: 0.5,
    drift: [120, 420],
    noise: [16, 30],
    overshoot: [20, 70],
    regrip: [140, 300],
    lookahead: 7,
    dipChance: 0.7,
    dipReach: 380,
    stallSpeed: 260,
} as const;

interface Bot {
    saboteur: boolean;
    reaction: number;
    noise: number;
    overshoot: number;
    careful: number;
    driving: boolean;
    hand: Point;
    offsetX: number;
    offsetY: number;
    driftX: number;
    driftY: number;
    waitUntil: number;
    seenReached: number;
    plan: "drive" | "dip" | "stall";
    planAt: number;
    side: number;
}

type Aim = Point & { slow?: boolean };

const newBot = (random: Random, saboteur: boolean): Bot => ({
    saboteur,
    reaction: between(random, ...tuning.reaction),
    noise: between(random, ...tuning.noise),
    overshoot: between(random, ...tuning.overshoot),
    careful: between(random, ...tuning.careful),
    driving: false,
    hand: { x: 0, y: 0 },
    offsetX: 0,
    offsetY: 0,
    driftX: 0,
    driftY: 0,
    waitUntil: 0,
    seenReached: 0,
    plan: "drive",
    planAt: 0,
    side: 0,
});

const wait = (bot: Bot, random: Random, now: number, milliseconds: number, drifting: boolean) => {
    bot.waitUntil = now + milliseconds;
    const angle = random() * Math.PI * 2;
    const speed = drifting ? between(random, ...tuning.drift) : 0;
    bot.driftX = Math.cos(angle) * speed;
    bot.driftY = Math.sin(angle) * speed;
};

// True When A Straight Run Keeps Clear Of Lava
const clearLine = (board: Board, from: Point, to: Point) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    for (let travelled = 0; travelled <= length; travelled += 12) {
        const point = { x: from.x + ((to.x - from.x) * travelled) / (length || 1), y: from.y + ((to.y - from.y) * travelled) / (length || 1) };
        if (nearestLava(board, point).distance < cursorRadius + 8) return false;
    }
    return true;
};

const honestAim = (bot: Bot, board: Board, state: WhosDrivingState, cursor: Point): Aim => {
    const next = board.landmarks[state.route[state.reached]];
    const distance = Math.hypot(next.x - cursor.x, next.y - cursor.y) || 1;
    const through = { x: next.x + ((next.x - cursor.x) / distance) * bot.overshoot, y: next.y + ((next.y - cursor.y) / distance) * bot.overshoot };
    // Close In With A Clear Line, Aim Through The Landmark
    if (distance < 170 && clearLine(board, cursor, next)) return through;
    return aheadOf(fieldTo(state.board, state.route[state.reached]), cursor, tuning.lookahead);
};

// The Saboteur Looks Honest, Then Slips Into Lava Or Dawdles
const sabotageAim = (bot: Bot, board: Board, state: WhosDrivingState, cursor: Point, now: number): Aim => {
    const honest = honestAim(bot, board, state, cursor);
    const next = board.landmarks[state.route[state.reached]];
    const nearNext = Math.hypot(next.x - cursor.x, next.y - cursor.y) < landmarkRadius + 110;
    if (bot.plan === "dip" && now >= bot.planAt && !nearNext) {
        const lava = nearestLava(board, cursor);
        if (lava.distance < tuning.dipReach) return { x: lava.x + (lava.x - cursor.x) * 0.2, y: lava.y + (lava.y - cursor.y) * 0.2, slow: false };
    }
    // Dawdle Sideways, Never Into The Next Landmark
    const angle = Math.atan2(honest.y - cursor.y, honest.x - cursor.x) + (nearNext ? Math.PI : bot.side * 1.3);
    return { x: cursor.x + Math.cos(angle) * 60, y: cursor.y + Math.sin(angle) * 60, slow: true };
};

const steerBot = (bot: Bot, board: Board, state: WhosDrivingState, cursor: Point, random: Random, now: number, sabotage: boolean) => {
    if (!bot.driving) {
        bot.driving = true;
        bot.hand = { x: cursor.x, y: cursor.y };
        bot.seenReached = state.reached;
        wait(bot, random, now, bot.reaction * between(random, 0.7, 1.3), random() < tuning.driftChance);
        bot.plan = sabotage && bot.saboteur ? (random() < tuning.dipChance ? "dip" : "stall") : "drive";
        bot.planAt = now + between(random, 300, 1100);
        bot.side = random() < 0.5 ? -1 : 1;
    }
    // A Touched Landmark Takes A Moment To Re Aim
    if (state.reached !== bot.seenReached) {
        bot.seenReached = state.reached;
        wait(bot, random, now, between(random, ...tuning.regrip), false);
    }
    if (now < bot.waitUntil) {
        bot.hand.x += (bot.driftX * frame) / 1000;
        bot.hand.y += (bot.driftY * frame) / 1000;
        return;
    }
    const sabotaging = sabotage && bot.saboteur && now >= bot.planAt;
    const aim = sabotaging ? sabotageAim(bot, board, state, cursor, now) : honestAim(bot, board, state, cursor);
    const settle = Math.sqrt((2 * frame) / 350);
    bot.offsetX += (-bot.offsetX * frame) / 350 + bot.noise * settle * gaussian(random);
    bot.offsetY += (-bot.offsetY * frame) / 350 + bot.noise * settle * gaussian(random);
    const wanted = { x: aim.x + bot.offsetX, y: aim.y + bot.offsetY };
    // Careful Near Lava, Slow While Dawdling, Quick In The Open
    const speed = aim.slow ? tuning.stallSpeed : nearestLava(board, cursor).distance < tuning.carefulWithin ? bot.careful : tuning.handSpeed;
    const towardX = wanted.x - bot.hand.x;
    const towardY = wanted.y - bot.hand.y;
    const distance = Math.hypot(towardX, towardY) || 1;
    const reach = Math.min(distance, (speed * frame) / 1000);
    bot.hand = { x: bot.hand.x + (towardX / distance) * reach, y: bot.hand.y + (towardY / distance) * reach };
};

// One Whole Drive With Bots At 60 Ticks A Second
const simulateDrive = (seed: number, count: number, sabotage: boolean, watch?: (state: WhosDrivingState, now: number, driver: number) => void) => {
    const players = playersOf(count);
    const state = game.start(players, { seed, now: 0 });
    let now = state.endsAt;
    game.tick(state, now, {}, {});
    const board = boards[state.board];
    const random = seeded((seed * 2654435761) >>> 0);
    const bots = players.map((player) => newBot(random, state.saboteurs.includes(player.slot)));
    const rules = game.control(game.view(state, now), game.secret(state, state.legs[0].slot, now), state.legs[0].slot, now);
    const cursor = newRunner(board.landmarks[state.start]);
    let host = { x: cursor.x, y: cursor.y };
    let splashes = 0;
    state.effects.length = 0;
    while (state.phase === "drive") {
        now += frame;
        const driver = players.findIndex((player) => game.secret(state, player.slot, now)?.driving);
        bots.forEach((bot, slot) => {
            if (slot !== driver) bot.driving = false;
        });
        if (driver >= 0) {
            steerBot(bots[driver], board, state, cursor, random, now, sabotage);
            step(cursor, bots[driver].hand, frame, now, rules);
        }
        host = accept(host, cursor, frame, rules);
        game.tick(state, now, { cursor: { x: host.x, y: host.y } }, {});
        watch?.(state, now, driver);
        for (const effect of state.effects) {
            if (effect.kind !== "snap" || !effect.cursor) continue;
            splashes += 1;
            cursor.x = host.x = effect.x;
            cursor.y = host.y = effect.y;
            // The Driver Blinks After Being Sent Back
            if (driver >= 0) {
                bots[driver].hand = { x: effect.x, y: effect.y };
                if (bots[driver].plan === "dip") bots[driver].plan = "stall";
                wait(bots[driver], random, now, between(random, 200, 450), false);
            }
        }
        state.effects.length = 0;
    }
    return { done: state.done, board: state.board, count, splashes, state, now };
};

const legRules = (check: Check) => {
    const problems = { sum: 0, bounds: 0, count: 0, fair: 0, everyone: 0, saboteur: 0, away: 0, repeat: 0, pass: 0, first: 0 };
    const counts = new Set<number>();
    let drives = 0;
    for (let seed = 1; seed <= 200; seed++) {
        for (let count = 3; count <= 10; count++) {
            for (const withAway of [false, true]) {
                const state = game.start(playersOf(count), { seed, now: 1000 });
                const away = seed % count;
                if (withAway) game.away(state, away, true, 1000);
                skip(state);
                drives += 1;
                const drivers = state.members.filter((slot) => !(withAway && slot === away));
                const legs = state.legs;
                counts.add(legs.length);
                if (legs[0].start !== 6000 || legs.at(-1)!.end !== 6000 + phaseLengths.drive || legs.some((leg, index) => index > 0 && leg.start !== legs[index - 1].end)) problems.sum += 1;
                if (legs.some((leg) => lengthOf(leg) < 3000 || lengthOf(leg) > 6000)) problems.bounds += 1;
                if (legs.length < 8 || legs.length > 14) problems.count += 1;
                const even = phaseLengths.drive / drivers.length;
                if (drivers.some((slot) => Math.abs(legsOf(legs, slot).reduce((sum, leg) => sum + lengthOf(leg), 0) - even) > 600)) problems.fair += 1;
                if (drivers.some((slot) => legsOf(legs, slot).length === 0)) problems.everyone += 1;
                if (state.saboteurs.filter((slot) => drivers.includes(slot)).some((slot) => !legsOf(legs, slot).some((leg) => lengthOf(leg) >= 4000))) problems.saboteur += 1;
                if (withAway && legsOf(legs, away).length > 0) problems.away += 1;
                if (legs.some((leg, index) => index > 0 && leg.slot === legs[index - 1].slot)) problems.repeat += 1;
                // First Legs Come Before Any Second
                const firsts = drivers.map((slot) => legs.findIndex((leg) => leg.slot === slot));
                const seconds = drivers.map((slot) => legs.findIndex((leg, index) => leg.slot === slot && index > legs.findIndex((other) => other.slot === slot))).filter((index) => index >= 0);
                const lastFirst = Math.max(...firsts);
                if (seconds.length > 0 && Math.min(...seconds) < lastFirst) problems.pass += 1;
                if (state.saboteurs.filter((slot) => drivers.includes(slot)).some((slot) => lengthOf(legs[legs.findIndex((leg) => leg.slot === slot)]) < 4000)) problems.pass += 1;
                if (drivers.some((slot) => lengthOf(legs[legs.findIndex((leg) => leg.slot === slot)]) < 4000)) problems.first += 1;
            }
        }
    }
    const detail = `${drives} plans, ${[...counts].sort((first, second) => first - second).join(" ")} legs`;
    check("legs fill the 45 s drive end to end", problems.sum === 0, detail);
    check("every leg lasts 3 to 6 s", problems.bounds === 0, `${problems.bounds} bad`);
    check("about 10 legs, 8 to 14", problems.count === 0, detail);
    check("everyone drives a fair share, within 0.6 s", problems.fair === 0, `${problems.fair} unfair`);
    check("every driver gets at least one leg", problems.everyone === 0, `${problems.everyone} missed`);
    check("each Saboteur gets a leg of 4 s or more", problems.saboteur === 0, `${problems.saboteur} missed`);
    check("every driver's first leg lasts 4 s or more, so no short leg clears a driver", problems.first === 0, `${problems.first} short`);
    check("Away players get no legs", problems.away === 0, `${problems.away} drove`);
    check("nobody drives two legs in a row", problems.repeat === 0, `${problems.repeat} repeats`);
    check("every driver's first leg comes before anyone's second, Saboteurs' 4 s leg in it", problems.pass === 0, `${problems.pass} out of order`);
};

const bagRules = (check: Check) => {
    let fair = true;
    let saboteurCounts = true;
    for (let count = 3; count <= 10; count++) {
        for (let seed = 1; seed <= 20; seed++) {
            const state = game.start(playersOf(count), { seed, now: 0 });
            const picks: number[] = [];
            let recorded = 0;
            for (let guard = 0; guard < 4000 && state.phase !== "done"; guard++) {
                if (state.phase === "roles" && recorded < state.round) {
                    recorded = state.round;
                    picks.push(...state.saboteurs);
                    if (state.saboteurs.length !== (count >= 7 ? 2 : 1)) saboteurCounts = false;
                    // Forget Who Served, Run To The Cap
                    state.served.length = 0;
                }
                skip(state);
            }
            for (let window = 0; window + count <= picks.length; window += count) {
                if (new Set(picks.slice(window, window + count)).size !== count) fair = false;
            }
        }
    }
    check("the shuffle bag makes everyone Saboteur once before anyone twice", fair);
    check("2 Saboteurs from 7 players, 1 below", saboteurCounts);

    const state = game.start(playersOf(7), { seed: 11, now: 0 });
    const [first, second] = state.saboteurs;
    const secrets = playersOf(7).map((player) => game.secret(state, player.slot, 0)!);
    const partnersSeen = secrets[first].partners.join() === String(second) && secrets[second].partners.join() === String(first);
    const othersBlind = secrets.every((secret, slot) => state.saboteurs.includes(slot) || (!secret.saboteur && secret.partners.length === 0));
    check("the 2 Saboteurs see each other and nobody else does", partnersSeen && othersBlind);
    const views: string[] = [];
    for (const phase of ["roles", "drive", "replay", "claims", "talk", "vote"]) {
        skipTo(state, phase);
        views.push(JSON.stringify(game.view(state, state.endsAt - 1)));
    }
    check("no role shows in the view before the reveal", views.every((json) => !json.includes("saboteurs") && !json.includes("drivers")));
};

const driveRules = (check: Check) => {
    let hidden = true;
    let onlyDriver = true;
    let rulesRight = true;
    let slotless = true;
    let small = 0;
    for (const [seed, count] of [
        [3, 3],
        [8, 5],
        [21, 8],
    ]) {
        simulateDrive(seed, count, true, (state, now, driver) => {
            if (state.phase !== "drive") return;
            const view = game.view(state, now);
            const json = JSON.stringify(view);
            small = Math.max(small, json.length);
            // The View Must Not Change Whoever Drives Each Leg
            const shuffled = { ...state, legs: state.legs.map((leg) => ({ ...leg, slot: (leg.slot + 1) % count })) };
            if (JSON.stringify(game.view(shuffled, now)) !== json) hidden = false;
            if (view.legs!.some((leg) => "slot" in leg) || "path" in view) slotless = false;
            const controls = playersOf(count).map((player) => game.control(view, game.secret(state, player.slot, now), player.slot, now));
            if (controls.some((control, slot) => control.mode !== "drive" || control.active !== (slot === driver))) onlyDriver = false;
            const board = boards[state.board];
            if (controls.some((control) => control.mode === "drive" && (control.speed !== 700 || control.zones !== board.mud || control.zones!.some((zone) => zone.factor !== 0.5)))) rulesRight = false;
        });
    }
    check("the driver never shows in the view, whoever drives", hidden && slotless);
    check("only the driver's control is active, the rest locked", onlyDriver);
    check("control caps the cursor at 700 px/s with mud zones at 0.5", rulesRight && cursorSpeed === 700);
    check("drive views stay small", small < 2000, `${small} bytes at most`);

    // Mud Halves The Speed Through The Zones
    const board = boards[0];
    const zone = board.mud.find((mud) => mud.width >= 260)!;
    const rules = { speed: cursorSpeed, zones: board.mud };
    const inMud = newRunner({ x: zone.x + 20, y: zone.y + zone.height / 2 });
    for (let tick = 0; tick < 30; tick++) step(inMud, { x: zone.x + zone.width + 400, y: inMud.y }, frame, tick * frame, rules);
    const open = newRunner({ x: 200, y: 140 });
    for (let tick = 0; tick < 30; tick++) step(open, { x: 1800, y: 140 }, frame, tick * frame, rules);
    check("mud halves the cursor's speed", Math.abs(inMud.x - zone.x - 20 - 175) < 4 && Math.abs(open.x - 200 - 350) < 4, `${(inMud.x - zone.x - 20).toFixed(0)} px in mud, ${(open.x - 200).toFixed(0)} px open, in 0.5 s`);
};

const lavaRules = (check: Check) => {
    const state = game.start(playersOf(4), { seed: 5, now: 0 });
    skip(state);
    const board = boards[state.board];
    const stops = state.route.map((index) => board.landmarks[index]);
    const start = board.landmarks[state.start];
    const startSnap = state.effects.find((effect) => effect.kind === "snap");
    check("the drive starts with the cursor snapped to the start", startSnap?.cursor === true && startSnap.x === start.x && startSnap.y === start.y);
    state.effects.length = 0;
    let now = state.legs[0].start;
    const move = (point: Point) => {
        now += frame;
        state.effects.length = 0;
        game.tick(state, now, { cursor: { x: point.x, y: point.y } }, {});
        return state.effects;
    };
    const lava = board.lava[0];
    const inLava = lava.radius != null ? { x: lava.x, y: lava.y } : { x: lava.x + lava.width / 2, y: lava.y + lava.height / 2 };
    move(stops[1]);
    const skipped = state.reached === 0;
    const firstSplash = move(inLava).find((effect) => effect.kind === "snap");
    const driver = state.legs.find((leg) => now >= leg.start && now < leg.end)!.slot;
    const backToStart = firstSplash?.cursor === true && firstSplash.x === start.x && firstSplash.y === start.y && firstSplash.slot === driver;
    move(stops[0]);
    const touchedFirst = state.reached === 1;
    const secondSplash = move(inLava).find((effect) => effect.kind === "snap");
    const backToFirst = secondSplash?.cursor === true && secondSplash.x === stops[0].x && secondSplash.y === stops[0].y && state.reached === 1;
    check("lava before the first landmark snaps the cursor to the start", backToStart);
    check("lava snaps the cursor back to the last landmark touched", backToFirst && touchedFirst);
    check("landmarks only count in order", skipped && touchedFirst);
    move(stops[2]);
    move(stops[1]);
    move(stops[2]);
    move(stops[3]);
    check("the 4th landmark finishes the route and ends the drive early", state.done && state.phase === "replay" && state.legs.at(-1)!.end === now, `${state.legs.length} legs driven`);
    // Just Short Of The Reach Does Not Count
    const near = game.start(playersOf(3), { seed: 9, now: 0 });
    skip(near);
    const target = boards[near.board].landmarks[near.route[0]];
    game.tick(near, near.legs[0].start + 10, { cursor: { x: target.x + landmarkRadius + cursorRadius + 2, y: target.y } }, {});
    const missed = near.reached === 0;
    game.tick(near, near.legs[0].start + 30, { cursor: { x: target.x + landmarkRadius + cursorRadius - 2, y: target.y } }, {});
    check("a landmark counts once the cursor reaches its pad", missed && near.reached === 1);
};

// Bots Drive, Then Claims, Talk And Vote By Hand
const talkRules = (check: Check) => {
    const { state, now: driveEnd } = simulateDrive(17, 5, false);
    const members = state.members;
    skipTo(state, "claims");
    const truth = members.every((slot) => JSON.stringify(game.secret(state, slot, driveEnd)!.claims) === JSON.stringify(state.legs.flatMap((leg, index) => (leg.slot === slot ? [index] : []))));
    check("claims start filled with the truth", truth);
    const before = JSON.stringify(game.view(state, driveEnd));
    const [liar, victim, quiet] = members;
    const victimLeg = state.claims[victim][0];
    const quietLeg = state.claims[quiet][0];
    game.input(state, liar, { kind: "claim", leg: victimLeg }, driveEnd);
    game.input(state, quiet, { kind: "claim", leg: quietLeg }, driveEnd);
    // Editing Claims Changes Nothing Anyone Else Sees
    const after = game.view(state, driveEnd);
    check("claims stay private until everyone is done", !("claims" in after) && JSON.stringify(after) === before);
    check("claims are editable", state.claims[liar].includes(victimLeg) && !state.claims[quiet].includes(quietLeg));
    game.input(state, 9, { kind: "claim", leg: 0 }, driveEnd);
    game.input(state, liar, { kind: "lock" }, driveEnd);
    game.input(state, liar, { kind: "claim", leg: victimLeg }, driveEnd);
    check("a locked claim stays put", state.claims[liar].includes(victimLeg));
    const lockedPanel = game.panel(game.view(state, driveEnd), game.secret(state, liar, driveEnd), liar, driveEnd)!;
    check("a locked panel offers nothing to click", lockedPanel.action === null && lockedPanel.items!.every((item) => !item.message));
    for (const slot of members) game.input(state, slot, { kind: "lock" }, driveEnd);
    game.tick(state, driveEnd + 100, {}, {});
    check("Lock In from everyone ends the claims early", state.phase === "talk" && state.endsAt === driveEnd + 100 + phaseLengths.talk);
    const talkView = game.view(state, driveEnd + 100);
    const panel = game.panel(talkView, game.secret(state, quiet, driveEnd + 100), quiet, driveEnd + 100)!;
    const clash = panel.items!.find((item) => item.id === `leg${victimLeg}`)!;
    const unclaimed = panel.items!.find((item) => item.id === `leg${quietLeg}`);
    check("all claims show at once in the talk", members.every((slot) => Array.isArray(talkView.claims![slot])));
    check("a leg claimed twice turns red", clash.state === "red" && clash.detail!.includes(names[liar]) && clash.detail!.includes(names[victim]));
    check("an unclaimed leg turns orange", unclaimed?.state === "orange" || state.claims[liar].includes(quietLeg));
    check("the talk lists only legs claimed twice or by nobody", panel.items!.length === 1 + (unclaimed ? 1 : 0) && panel.items!.every((item) => item.state === "red" || item.state === "orange"));
    const fresh = simulateDrive(17, 5, false).state;
    skipTo(fresh, "talk");
    const cleanItems = game.panel(game.view(fresh, 0), game.secret(fresh, fresh.members[0], 0), fresh.members[0], 0)!.items!;
    check("a clean claim set says Every Leg Claimed Once", cleanItems.length === 1 && cleanItems[0].label === "Every leg claimed once");
    check("the talk lasts 60 s and offers Ready To Vote", panel.action?.label === "Ready To Vote" && phaseLengths.talk === 60000);
    for (const slot of members.slice(1)) game.input(state, slot, { kind: "ready" }, driveEnd + 200);
    game.tick(state, driveEnd + 300, {}, {});
    const waited = state.phase === "talk";
    game.input(state, members[0], { kind: "ready" }, driveEnd + 400);
    game.tick(state, driveEnd + 500, {}, {});
    check("Ready To Vote from everyone ends the talk early", waited && state.phase === "vote");

    const voteAt = driveEnd + 600;
    game.input(state, members[0], { kind: "vote", slot: members[0] }, voteAt);
    const selfIgnored = !(members[0] in state.votes);
    game.input(state, members[0], { kind: "vote", slot: members[1] }, voteAt);
    game.input(state, members[1], { kind: "vote", slot: members[0] }, voteAt);
    const voteView = game.view(state, voteAt);
    const votePanel = game.panel(voteView, game.secret(state, members[2], voteAt), members[2], voteAt)!;
    check("a vote for yourself is refused, and never offered", selfIgnored && votePanel.items!.every((item) => item.slot !== members[2]) && votePanel.items!.length === members.length - 1);
    check("the vote panel counts only present players", game.panel(voteView, game.secret(state, members[2], voteAt), members[2], voteAt)!.text === `${`2 of ${members.length}`} Voted`, game.panel(voteView, game.secret(state, members[2], voteAt), members[2], voteAt)!.text ?? undefined);
    check("votes stay private while voting", !("votes" in voteView) && voteView.voted!.length === 2 && game.secret(state, members[0], voteAt)!.vote === members[1]);
    const voteEnds = state.endsAt;
    for (const slot of members) if (!(slot in state.votes)) game.input(state, slot, { kind: "vote", slot: slot === members[0] ? members[1] : members[0] }, voteAt + 50);
    game.tick(state, voteAt + 100, {}, {});
    check("the vote ends early once every present member voted", state.phase === "reveal" && state.endsAt === voteAt + 100 + phaseLengths.reveal);
    state.phase = "vote";
    state.endsAt = voteEnds;
    state.votes = { [members[0]]: members[1], [members[1]]: members[0] };
    skip(state);
    check("the vote lasts 20 s, then the reveal 10 s", voteEnds === driveEnd + 500 + phaseLengths.vote && (state.phase as string) === "reveal" && state.endsAt - voteEnds === phaseLengths.reveal);
    check("a tie in the vote catches nobody", state.caught === null);
};

interface PointCase {
    name: string;
    members: number[];
    saboteurs: number[];
    done: boolean;
    votes: { [slot: number]: number };
    expected: { [slot: number]: number };
    caught: number | null;
}

const pointRules = (check: Check) => {
    const cases: PointCase[] = [
        { name: "route done, Saboteur caught", members: [0, 1, 2, 3], saboteurs: [2], done: true, votes: { 0: 2, 1: 2, 2: 0, 3: 1 }, expected: { 0: 3, 1: 3, 2: 0, 3: 2 }, caught: 2 },
        { name: "route failed, wrong player voted out", members: [0, 1, 2, 3], saboteurs: [2], done: false, votes: { 0: 1, 1: 0, 2: 0, 3: 0 }, expected: { 0: 0, 1: 0, 2: 5, 3: 0 }, caught: null },
        { name: "a tie catches nobody", members: [0, 1, 2, 3], saboteurs: [2], done: true, votes: { 0: 2, 1: 2, 2: 0, 3: 0 }, expected: { 0: 2, 1: 2, 2: 2, 3: 2 }, caught: null },
        { name: "route failed, Saboteur caught", members: [0, 1, 2, 3], saboteurs: [2], done: false, votes: { 0: 2, 1: 2, 3: 2, 2: 0 }, expected: { 0: 1, 1: 1, 2: 3, 3: 1 }, caught: 2 },
        { name: "two Saboteurs, one caught", members: [0, 1, 2, 3, 4, 5], saboteurs: [1, 4], done: false, votes: { 0: 1, 2: 1, 3: 4, 5: 1, 1: 0, 4: 0 }, expected: { 0: 1, 1: 3, 2: 1, 3: 1, 4: 5, 5: 1 }, caught: 1 },
        { name: "two Saboteurs, route done, none caught", members: [0, 1, 2, 3, 4, 5], saboteurs: [1, 4], done: true, votes: { 0: 2, 2: 3, 3: 2, 1: 3 }, expected: { 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, caught: null },
        { name: "no votes at all", members: [0, 1, 2], saboteurs: [0], done: false, votes: {}, expected: { 0: 5, 1: 0, 2: 0 }, caught: null },
    ];
    for (const entry of cases) {
        const { points, caught } = roundPoints(entry.members, entry.saboteurs, entry.done, entry.votes);
        check(`points: ${entry.name}`, JSON.stringify(points) === JSON.stringify(entry.expected) && caught === entry.caught, JSON.stringify(points));
    }
    // The Reveal Adds The Points To The Scores
    const { state, now } = simulateDrive(23, 4, false);
    skipTo(state, "vote");
    const saboteur = state.saboteurs[0];
    for (const slot of state.members) game.input(state, slot, { kind: "vote", slot: slot === saboteur ? (saboteur + 1) % 4 : saboteur }, now);
    const before = state.players.map((player) => player.score);
    skip(state);
    const expected = roundPoints(state.members, state.saboteurs, state.done, state.votes).points;
    check("the reveal adds the round's points to the scores", state.players.every((player, slot) => player.score === before[slot] + expected[slot]) && state.caught === saboteur);
};

const phaseRules = (check: Check) => {
    const state = game.start(playersOf(4), { seed: 31, now: 1000 });
    check("4 players plan 4 rounds, one Saboteur each", game.view(state, 1000).rounds === 4 && state.round === 1);
    const seen = [{ phase: "roles", length: state.endsAt - 1000 }];
    for (let guard = 0; guard < 200 && state.phase !== "done"; guard++) {
        const endedAt = state.endsAt;
        skip(state);
        seen.push({ phase: state.phase, length: state.endsAt - endedAt });
    }
    const order = seen
        .slice(0, 8)
        .map((entry) => entry.phase)
        .join(" ");
    const lasted = (phase: string) => [...new Set(seen.filter((entry) => entry.phase === phase).map((entry) => entry.length))].join();
    check("a round runs roles, drive, replay, claims, talk, vote, reveal", order === "roles drive replay claims talk vote reveal roles", order);
    const lengths = ["roles", "drive", "replay", "claims", "talk", "vote", "reveal", "final"].map(lasted).join(" ");
    check("phases last 5, 45, 10, 30, 60, 20, 10 s, final 10 s", lengths === "5000 45000 10000 30000 60000 20000 10000 10000", lengths);
    check("4 rounds, then final standings, then over", seen.filter((entry) => entry.phase === "roles").length === 4 && seen.at(-2)!.phase === "final" && game.over(state));
    const fresh = game.start(playersOf(3), { seed: 2, now: 0 });
    check("not over while playing", !game.over(fresh));
};

const peopleRules = (check: Check) => {
    const state = game.start(playersOf(4), { seed: 41, now: 0 });
    state.players[0].score = 7;
    state.players[1].score = 3;
    state.players[2].score = 5;
    state.players[3].score = 4;
    game.join(state, { slot: 4, name: "Ari" }, 100);
    const joiner = state.players.find((player) => player.slot === 4)!;
    const watching = game.secret(state, 4, 100) === null && game.panel(game.view(state, 100), null, 4, 100)!.title === "Watching";
    check("a late joiner watches this round at the lowest score", watching && joiner.score === 3);
    game.leave(state, 1, 200);
    game.away(state, 2, true, 200);
    skipTo(state, "reveal");
    skip(state);
    check("the joiner plays from the next round", state.members.includes(4));
    check("Away players are skipped for roles", !state.members.includes(2) && !state.saboteurs.includes(2));
    check("a player who left keeps their score on the board", !state.members.includes(1) && game.view(state, 0).players.some((player) => player.slot === 1 && player.gone));
};

// Leaving, Ending, Counting, Routes And Replay
const newRules = (check: Check) => {
    // A Leaver's Legs Go To Others
    const state = game.start(playersOf(4), { seed: 5, now: 0 });
    skip(state);
    const leg = state.legs[2];
    const gone = leg.slot;
    game.leave(state, gone, leg.start + 100);
    const spread = state.legs.filter((other, index) => other.end > leg.start + 100 && other.slot === gone).length === 0;
    const noRepeat = state.legs.every((other, index) => index === 0 || other.slot !== state.legs[index - 1].slot);
    check("a leaver's current and later legs go to present players", spread && noRepeat && !game.secret(state, gone, leg.start + 200)?.driving);
    const awayState = game.start(playersOf(4), { seed: 6, now: 0 });
    skip(awayState);
    const away = awayState.legs[1].slot;
    game.away(awayState, away, true, awayState.legs[1].start + 50);
    check("an Away player's later legs go to present players too", awayState.legs.every((other) => other.end <= awayState.legs[1].start + 50 || other.slot !== away));

    // Rounds Run Until Everyone Has Sabotaged
    const rounds: { [count: number]: string } = {};
    for (let count = 3; count <= 10; count++) {
        const played = game.start(playersOf(count), { seed: 70 + count, now: 0 });
        const served = new Set(played.saboteurs);
        let seen = 1;
        for (let guard = 0; guard < 4000 && played.phase !== "done"; guard++) {
            skip(played);
            if (played.phase === "roles" && played.round > seen) {
                seen = played.round;
                played.saboteurs.forEach((slot) => served.add(slot));
            }
        }
        rounds[count] = `${seen}${served.size === count ? "" : "!"}`;
    }
    check("games end once everyone has been Saboteur: 3 4 5 6 4 4 5 5 rounds", [3, 4, 5, 6, 7, 8, 9, 10].map((count) => rounds[count]).join(" ") === "3 4 5 6 4 4 5 5", JSON.stringify(rounds));
    const late = game.start(playersOf(3), { seed: 4, now: 0 });
    game.join(late, { slot: 3, name: "Ari" }, 10);
    check("a late joiner extends the game by a round", game.view(late, 10).rounds === 4);
    const short = game.start(playersOf(4), { seed: 12, now: 0 });
    game.leave(short, 3, 0);
    game.leave(short, 2, 0);
    skipTo(short, "reveal");
    skip(short);
    check("the game ends instead of a round with fewer than 3 players", short.phase === "final" && short.round === 1);

    // Counts Everyone Not Gone, Away Means Only An Idle Mouse
    const counted = game.start(playersOf(5), { seed: 6, now: 0 });
    skipTo(counted, "claims");
    game.leave(counted, 3, counted.endsAt - 1000);
    game.away(counted, 4, true, counted.endsAt - 1000);
    for (const slot of [0, 1]) game.input(counted, slot, { kind: "lock" }, counted.endsAt - 900);
    check("Lock In counts Away players too, never leavers", game.panel(game.view(counted, 0), game.secret(counted, 2, 0), 2, 0)!.text === "2 of 4 Locked In");

    // Everyone Away Mid Talk, Nothing Ends Early
    const idle = game.start(playersOf(4), { seed: 7, now: 0 });
    skipTo(idle, "talk");
    for (const slot of idle.members) game.away(idle, slot, true, idle.endsAt - 4000);
    game.tick(idle, idle.endsAt - 3000, {}, {});
    const talkHeld = idle.phase === "talk";
    skip(idle);
    game.tick(idle, idle.endsAt - 1000, {}, {});
    check("everyone Away ends neither the talk nor the vote early", talkHeld && idle.phase === "vote", idle.phase);

    // One Active Player Ends Nothing While Friends Talk Away
    const quiet = game.start(playersOf(4), { seed: 9, now: 0 });
    skipTo(quiet, "talk");
    for (const slot of quiet.members.slice(1)) game.away(quiet, slot, true, quiet.endsAt - 9000);
    game.input(quiet, quiet.members[0], { kind: "ready" }, quiet.endsAt - 8000);
    game.tick(quiet, quiet.endsAt - 7000, {}, {});
    check("one Ready player never ends the talk for Away friends", quiet.phase === "talk", quiet.phase);

    // The Round Count Tells Nothing About An Away Player's Role
    const shown = { saboteur: new Set<number | undefined>(), honest: new Set<number | undefined>() };
    for (let seed = 1; seed <= 60; seed++) {
        const leak = game.start(playersOf(4), { seed, now: 0 });
        game.away(leak, 1, true, 100);
        shown[leak.saboteurs.includes(1) ? "saboteur" : "honest"].add(game.view(leak, 200).rounds);
    }
    check("going Away changes the round count the same for a Saboteur as for anyone", shown.saboteur.size === 1 && shown.honest.size === 1 && [...shown.saboteur][0] === [...shown.honest][0], `${[...shown.saboteur]} against ${[...shown.honest]}`);

    // Away At Start Watches Round 1, Under 3 Everyone Plays
    let drawn = 0;
    let thin = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const idleStart = game.start(playersOf(4).map((player) => ({ ...player, away: player.slot === 2 })), { seed, now: 0 });
        if (idleStart.members.includes(2) || idleStart.saboteurs.includes(2)) drawn += 1;
        const few = game.start(playersOf(3).map((player) => ({ ...player, away: player.slot === 2 })), { seed, now: 0 });
        if (few.members.length !== 3 || few.saboteurs.includes(2)) thin += 1;
    }
    check("a friend Away at the start watches round 1 and is never its Saboteur", drawn === 0, `${drawn} drawn`);
    check("with under 3 players here Away ones stay in the vote, and the Saboteur is someone here", thin === 0, `${thin} wrong`);

    // Watchers Are Never Asked For Their Mouse
    const viewer = game.start(playersOf(4), { seed: 8, now: 0 });
    game.join(viewer, { slot: 4, name: "Jo" }, 10);
    check("a late joiner watching is never asked to capture the mouse", game.control(game.view(viewer, 20), game.secret(viewer, 4, 20), 4, 20).mode === "none");

    // 7 Players, 4 Rounds, 7 Saboteur Turns
    const sevens = game.start(playersOf(7), { seed: 77, now: 0 });
    const turns = [...sevens.saboteurs];
    let sevenRound = 1;
    for (let guard = 0; guard < 4000 && sevens.phase !== "done"; guard++) {
        skip(sevens);
        if (sevens.phase === "roles" && sevens.round > sevenRound) {
            sevenRound = sevens.round;
            turns.push(...sevens.saboteurs);
        }
    }
    check("at 7 players nobody is Saboteur twice, the last round has one", turns.length === 7 && new Set(turns).size === 7 && sevenRound === 4, `${turns.join(" ")} over ${sevenRound} rounds`);

    // Freed Seat: Owner Keeps Their Score, Anyone Else Starts Watching
    const seat = game.start(playersOf(4), { seed: 11, now: 0 });
    const culprit = seat.saboteurs[0];
    seat.players.find((player) => player.slot === culprit)!.score = 9;
    game.leave(seat, culprit, 100);
    game.join(seat, { slot: culprit, name: "Newbie" }, 200);
    const newcomer = seat.players.find((player) => player.slot === culprit)!;
    check("a newcomer in a freed seat takes no score or role and watches", newcomer.name === "Newbie" && newcomer.score === 0 && !seat.members.includes(culprit) && game.secret(seat, culprit, 300) === null);
    skipTo(seat, "reveal");
    check("the leaver's round gives that newcomer no points and never a broken score", seat.players.every((player) => Number.isFinite(player.score)) && newcomer.score === 0 && !seat.served.includes(culprit), JSON.stringify(seat.players.map((player) => player.score)));
    const lastRound = game.start(playersOf(3), { seed: 5, now: 0 });
    skipTo(lastRound, "reveal");
    skip(lastRound);
    skipTo(lastRound, "reveal");
    skip(lastRound);
    game.away(lastRound, lastRound.saboteurs[0], true, lastRound.endsAt - 4000);
    check("the round count never drops under the round being played", lastRound.round === 3 && game.view(lastRound, 0).rounds === 3, `round ${lastRound.round} of ${game.view(lastRound, 0).rounds}`);
    const back = game.start(playersOf(4), { seed: 11, now: 0 });
    back.players.find((player) => player.slot === culprit)!.score = 9;
    game.leave(back, culprit, 100);
    game.join(back, { slot: culprit, name: names[culprit], returning: true }, 200);
    check("the same PC back in its seat keeps score and role", back.players.find((player) => player.slot === culprit)!.score === 9 && game.secret(back, culprit, 300)?.saboteur === true);
    const namesake = game.start(playersOf(4), { seed: 11, now: 0 });
    namesake.players.find((player) => player.slot === culprit)!.score = 9;
    game.leave(namesake, culprit, 100);
    game.join(namesake, { slot: culprit, name: names[culprit] }, 200);
    check("the same name from another PC starts fresh", namesake.players.find((player) => player.slot === culprit)!.score === 0 && game.secret(namesake, culprit, 300) === null);

    // Roles Let A Click Capture The Mouse
    const roles = game.start(playersOf(4), { seed: 8, now: 0 });
    const control = game.control(game.view(roles, 0), game.secret(roles, 0, 0), 0, 0);
    check("during roles control is drive but inactive", control.mode === "drive" && control.active === false && control.speed === 700 && control.at !== undefined);

    // Watchers
    const watched = game.start(playersOf(4), { seed: 9, now: 0 });
    skip(watched);
    game.join(watched, { slot: 4, name: "Ari" }, watched.endsAt - 20000);
    const driveTitle = game.panel(game.view(watched, 0), null, 4, 0)?.title;
    skip(watched);
    check("watchers see Watching during the drive and replay", driveTitle === "Watching" && game.panel(game.view(watched, 0), null, 4, 0)?.title === "Watching");

    // Replay Pace And Bag Place
    const replay = game.start(playersOf(4), { seed: 10, now: 0 });
    skip(replay);
    const before = replay.endsAt;
    check("a 45 s drive gets a 10 s replay", skip(replay) && replay.endsAt - before === 10000 && replayLengthOf([{ start: 0, end: 20000 }]) === 6000);
    const bag = game.start(playersOf(5), { seed: 14, now: 0 });
    const place = bag.bag.indexOf(2);
    game.leave(bag, 2, 10);
    game.join(bag, { slot: 2, name: "Robin", returning: true }, 20);
    check("a player who comes back keeps their bag place", bag.bag.indexOf(2) === place);

    // Routes By Estimated Time
    let inBand = 0;
    let hopsFine = true;
    let total = 0;
    for (let seed = 1; seed <= 300; seed++) {
        const route = game.start(playersOf(4), { seed, now: 0 });
        const seconds = routeSeconds(route.board, route.start, route.route);
        total += 1;
        if (seconds >= routeBand.least && seconds <= routeBand.most) inBand += 1;
        const stops = [route.start, ...route.route];
        if (route.route.some((stop, index) => hopSeconds[route.board][stops[index]][stop] < 1.5)) hopsFine = false;
    }
    check("routes take 11 to 20 s by path time, no hop under 1.5 s", inBand === total && hopsFine, `${inBand} of ${total}`);
    check("hop seconds never undercut the straight line", boards.every((board, index) => board.landmarks.every((from, fromIndex) => board.landmarks.every((to, toIndex) => fromIndex === toIndex || hopSeconds[index][fromIndex][toIndex] >= Math.max(0, Math.hypot(from.x - to.x, from.y - to.y) / cursorSpeed - 0.1)))));
    // Changing A Board Fails This Until The Table Is Made Again: Run node Tests/games.ts whos And Paste The Table It Prints Over hopSeconds In WhosDrivingBoards.ts
    const searched = boards.map(searchHops);
    const stored = JSON.stringify(searched) === JSON.stringify(hopSeconds);
    if (!stored) console.log(`export const hopSeconds: number[][][] = [\n${searched.map((table, index) => `    // ${boards[index].name}\n    [\n${table.map((row) => `        [${row.join(", ")}],`).join("\n")}\n    ],`).join("\n")}\n];`);
    check("the stored hop seconds equal a fresh search of the boards", stored);
    // Board, Start, Route And Seconds Seeds 1, 2, 3 And 11 Chose While Every Page Still Searched
    const chosen = [1, 2, 3, 11].map((seed) => {
        const round = game.start(playersOf(4), { seed, now: 0 });
        return `${round.board} ${round.start} ${round.route.join(" ")} ${routeSeconds(round.board, round.start, round.route)}`;
    });
    check("seeds choose the routes and seconds they chose before the table", chosen.join() === "2 5 2 6 4 3 15.302232109474971,1 1 4 6 2 0 13.353804984728786,3 0 3 6 1 5 18.183625630482954,0 6 1 3 5 0 16.691529159315447", chosen.join(", "));

    // Final Standings Show Shared Places
    const final = game.start(playersOf(4), { seed: 15, now: 0 });
    [5, 5, 3, 1].forEach((score, slot) => (final.players[slot].score = score));
    skipTo(final, "final");
    const standings = game.panel(game.view(final, 0), game.secret(final, 0, 0), 0, 0)!.items!;
    check("final standings show places, ties share one, every winner marked", standings.map((item) => item.detail!.split(",")[0]).join(" ") === "1st 1st 3rd 4th" && standings.filter((item) => item.state === "win").length === 2);

    // Reveal Rows Say Why
    const reveal = game.start(playersOf(4), { seed: 23, now: 0 });
    skipTo(reveal, "vote");
    skip(reveal);
    const rows = game.panel(game.view(reveal, 0), game.secret(reveal, 0, 0), 0, 0)!.items!;
    const saboteurRow = rows.find((item) => item.slot === reveal.saboteurs[0])!;
    check("reveal rows show route, hiding and the total", /^Route (Done|Failed) \+\d, (Hid|Caught) \+[02], Total \d+$/.test(saboteurRow.detail!) && rows.every((item) => /^Route (Done|Failed) \+\d/.test(item.detail!)), saboteurRow.detail!);
    const spanRow = (() => {
        const claim = game.start(playersOf(4), { seed: 3, now: 0 });
        skipTo(claim, "claims");
        return game.panel(game.view(claim, 0), game.secret(claim, 0, 0), 0, 0)!.items![0].detail!;
    })();
    check("claim rows show the leg's time span", /^\d+ To \d+ s$/.test(spanRow), spanRow);
};

// Every Phase Drawn On Every Page, Views Plain JSON
const drawRules = (check: Check, fakeContext: () => FakeContext) => {
    const failures: string[] = [];
    const jsonFailures: string[] = [];
    const pathWrong: string[] = [];
    let calls = 0;
    const drawAll = (current: WhosDrivingState, now: number) => {
        const view = game.view(current, now);
        if (!survivesJson(view)) jsonFailures.push(current.phase);
        if ("path" in view !== afterDrive.includes(current.phase)) pathWrong.push(current.phase);
        const cursor = current.cursor ?? { x: 900, y: 500 };
        for (const slot of [...current.players.map((player) => player.slot), 9]) {
            try {
                const secret = game.secret(current, slot, now);
                const context = fakeContext();
                game.panel(view, secret, slot, now);
                game.control(view, secret, slot, now);
                game.draw(context, view, secret, { slot, now, players: current.players.map((player) => ({ slot: player.slot, name: player.name })), positions: { cursor } });
                calls += context.calls.count;
            } catch (error) {
                failures.push(`${current.phase} ${slot}: ${(error as Error).message}`);
            }
        }
    };
    const { state } = simulateDrive(29, 6, true, (driving, now) => {
        if (Math.round(now) % 997 < 20) drawAll(driving, now);
    });
    for (let guard = 0; guard < 400 && state.phase !== "done"; guard++) {
        for (const moment of [0.05, 0.5, 0.99]) drawAll(state, state.endsAt - phaseLengths[state.phase] * (1 - moment));
        if (state.phase === "vote") for (const slot of state.members) game.input(state, slot, { kind: "vote", slot: state.members[0] === slot ? state.members[1] : state.members[0] }, state.endsAt - 1);
        if (state.phase === "claims") game.input(state, state.members[0], { kind: "claim", leg: 0 }, state.endsAt - 1);
        skip(state);
    }
    drawAll(state, state.endsAt + 5000);
    check("every phase draws and panels on every page without throwing", failures.length === 0 && calls > 1000, failures.slice(0, 3).join("; "));
    check("every view survives JSON unchanged", jsonFailures.length === 0, jsonFailures.slice(0, 3).join(" "));
    check("the replay path travels only in the phases that draw it", pathWrong.length === 0, pathWrong.slice(0, 3).join(" "));
    const replay = game.start(playersOf(5), { seed: 3, now: 0 });
    skipTo(replay, "talk");
    check("views after the drive stay a few kilobytes", JSON.stringify(game.view(replay, replay.endsAt)).length < 12000, `${JSON.stringify(game.view(replay, replay.endsAt)).length} bytes`);
};

// Flood Fill Over Cells Leaving A 100 Px Gap
const roomy = (board: Board) => {
    const open = (cell: number) => {
        const point = { x: ((cell % columns) + 0.5) * cellSize, y: (Math.floor(cell / columns) + 0.5) * cellSize };
        return point.y > hudHeight + 40 && point.y < boardHeight - 40 && point.x > 40 && point.x < boardWidth - 40 && nearestLava(board, point).distance >= cursorRadius + 40;
    };
    const first = cellOf(board.landmarks[0]);
    const seen = new Set<number>([first]);
    const waiting = [first];
    while (waiting.length > 0) {
        const cell = waiting.pop()!;
        const column = cell % columns;
        for (const [stepColumn, stepRow] of neighbours.slice(0, 4)) {
            const next = cell + stepRow * columns + stepColumn;
            if (column + stepColumn < 0 || column + stepColumn >= columns || next < 0 || next >= columns * rows || seen.has(next) || !open(next)) continue;
            seen.add(next);
            waiting.push(next);
        }
    }
    return board.landmarks.every((landmark) => seen.has(cellOf(landmark)));
};

const boardRules = (check: Check) => {
    const named = boards.every((board) => board.landmarks.length >= 6 && board.landmarks.every((landmark) => landmark.name && landmark.icon));
    const lavaFree = boards.every((board) => board.landmarks.every((landmark) => nearestLava(board, landmark).distance > landmarkRadius + cursorRadius + 20));
    const inside = boards.every((board) => board.landmarks.every((landmark) => landmark.x > 120 && landmark.x < boardWidth - 120 && landmark.y > hudHeight + 100 && landmark.y < boardHeight - 160));
    check("four boards, Park, Harbour, Volcano and City", boards.map((board) => board.name).join() === "Park,Harbour,Volcano,City");
    check("each board has 6 or more named landmarks", named);
    check("each board has mud at 0.5 and lava", boards.every((board) => board.mud.length > 0 && board.lava.length > 0 && board.mud.every((zone) => zone.factor === 0.5)));
    check("landmarks sit clear of lava and the edges", lavaFree && inside);
    check("every landmark reaches every other through gaps 100 px wide", boards.every((board) => roomy(board)), boards.filter((board) => !roomy(board)).map((board) => board.name).join(" "));
    const routes = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
        const state = game.start(playersOf(4), { seed, now: 0 });
        routes.add(`${state.board} ${state.start} ${state.route.join(" ")}`);
        if (new Set([state.start, ...state.route]).size !== 5) routes.add("repeat");
    }
    check("each round takes a board and a seeded route of 4", !routes.has("repeat") && routes.size > 50);
};

// Seeded Bot Drives: Honest About 85%, Sabotaged About 45%
const balanceRules = (check: Check) => {
    const drives = 400;
    const tally = (sabotage: boolean) => {
        const byBoard = boards.map(() => [0, 0]);
        const byCount: { [count: number]: number[] } = {};
        let done = 0;
        let splashes = 0;
        for (let index = 0; index < drives; index++) {
            const result = simulateDrive(7000 + index, 3 + (index % 8), sabotage);
            done += result.done ? 1 : 0;
            splashes += result.splashes;
            byBoard[result.board][0] += result.done ? 1 : 0;
            byBoard[result.board][1] += 1;
            byCount[result.count] = byCount[result.count] ?? [0, 0];
            byCount[result.count][0] += result.done ? 1 : 0;
            byCount[result.count][1] += 1;
        }
        const percent = (pair: number[]) => `${Math.round((pair[0] / pair[1]) * 100)}%`;
        return {
            rate: done / drives,
            detail: `${boards.map((board, index) => `${board.name} ${percent(byBoard[index])}`).join(", ")}; ${Object.entries(byCount)
                .map(([count, pair]) => `${count}p ${percent(pair)}`)
                .join(" ")}; ${(splashes / drives).toFixed(1)} lava a drive`,
        };
    };
    const honest = tally(false);
    const sabotaged = tally(true);
    console.log(`Honest teams finish ${(honest.rate * 100).toFixed(1)}% (${honest.detail})`);
    console.log(`With a Saboteur they finish ${(sabotaged.rate * 100).toFixed(1)}% (${sabotaged.detail})`);
    check("honest teams finish about 85% of routes", Math.abs(honest.rate - 0.85) <= 0.07, `${(honest.rate * 100).toFixed(1)}% over ${drives} drives`);
    check("with a Saboteur they finish about 45%", Math.abs(sabotaged.rate - 0.45) <= 0.07, `${(sabotaged.rate * 100).toFixed(1)}% over ${drives} drives`);
};

export async function run({ check, fakeContext }: Harness) {
    legRules(check);
    bagRules(check);
    driveRules(check);
    lavaRules(check);
    talkRules(check);
    pointRules(check);
    phaseRules(check);
    peopleRules(check);
    newRules(check);
    drawRules(check, fakeContext);
    boardRules(check);
    balanceRules(check);
}

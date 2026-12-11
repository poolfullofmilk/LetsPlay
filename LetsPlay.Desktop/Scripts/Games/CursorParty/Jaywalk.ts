import type { DrawPage, Effect, Lags, MiniGame, MiniGameState, Point, Random, Rectangle } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { whole } from "../Random.ts";
import { runnerRadius, touches } from "../Runner.ts";
import { type Box, boardHeight, boardWidth, colours, countText, depths, drawPop, drawShadowOf, drawShadows, drawShield, ease, fadeFor, gap, popFor, radii, ringGap, shownFor, strokes } from "../Theme.ts";

// A Car's Tail On Its Lane's Loop At Go
export interface Car {
    offset: number;
    length: number;
}

// One Lane: Its Way, Its Speed And Its Cars
export interface Lane {
    direction: 1 | -1;
    speed: number;
    cars: Car[];
}

// A Car's Body On The Board At Some Moment
export interface CarBody extends Rectangle {
    lane: number;
    car: number;
}

export type Kerb = "top" | "bottom";

// A Crossing, Rising As +1 In The Runner's Colour
export interface Crossing extends Point {
    slot: number;
    at: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface JaywalkGame extends MiniGameState {
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };
    lanes: Lane[];

    // The Kerb Each Runner Heads For
    goal: { [slot: number]: Kerb };
    crossings: BySlot;
    hits: BySlot;

    // Each Runner's Last Knock, Stunned And Then Safe
    knocked: { [slot: number]: number | undefined };
    scored: Crossing[];
}

export interface JaywalkView {
    endsAt: number;
    goAt: number;
    starts: { [slot: number]: Point };
    walls: Rectangle[];

    // Fixed For The Game, So A Patch Carries Them Once
    lanes: Lane[];
    goal: { [slot: number]: Kerb };
    crossings: BySlot;
    knocked: { [slot: number]: number | undefined };
    scored: Crossing[];
}

export const length = 45000;

// The Road, Its Six Lanes, And The Kerbs Beside It
export const road = { top: 250, bottom: 850 };
export const laneCount = 6;
export const laneHeight = (road.bottom - road.top) / laneCount;
export const kerbs = { top: 90, bottom: 1000 };

// Where A Runner Stands On Each Kerb
export const kerbY = { top: 170, bottom: 930 };
export const startSpan: [number, number] = [360, 1560];

// A Centre This Far Onto A Kerb Has Crossed
export const reached = { top: road.top - runnerRadius, bottom: road.bottom + runnerRadius };

// Lanes Drive 260 To 520 Px/s, Neighbours 60 Apart
export const speeds: [number, number] = [260, 520];
export const speedGap = 60;

// Each Lane Is A Loop Of Cars And Gaps
export const loop = 2880;
export const carLengths: [number, number] = [130, 280];
export const gaps: [number, number] = [260, 520];
export const carHeight = 72;

// Cars Quicken After Go, A Third Faster By The End
export const quicken = 0.004;
export const stunFor = 600;
export const safeFor = 1000;

// The Longest A Runner's Lag Rewinds The Cars
export const rewindMost = 100;
const carCount = 5;
const laneTries = 60;

// The Loop Wraps Off The Board, Either Side
const margin = (loop - boardWidth) / 2;

// Nobody Hides Under The Score Pills
const walls: Rectangle[] = [{ x: 0, y: kerbs.bottom, width: boardWidth, height: boardHeight - kerbs.bottom }];

// Kerbs Reach Past The Sides, Their Ends Never Show
const overhang = Math.max(...depths.slight.map((layer) => layer.spread + layer.blur + layer.drop)) * 2;
const kerbNames: Kerb[] = ["top", "bottom"];
const kerbBox: { [kerb in Kerb]: Box } = {
    top: { x: -overhang, y: kerbs.top, width: boardWidth + overhang * 2, height: road.top - kerbs.top, radius: 0 },
    bottom: { x: -overhang, y: road.bottom, width: boardWidth + overhang * 2, height: kerbs.bottom - road.bottom, radius: 0 },
};

// Lane Lines Are Dashes, This Long And This Far Apart
const dash = { length: 48, gap: 72 };

// Three Neutral Body Shades, No Meaning In Them
const bodyShades = [null, colours.textFaint, colours.textSoft];

// A Roof Along The Middle, Headlights At The Front
const roof = { from: 0.25, to: 0.7, inset: 12 };
const light = { along: 8, across: 14, inset: 6 };

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

// A Speed In Range, 60 Px/s From The Lane Before
const speedOf = (random: Random, before?: number) => {
    if (before === undefined) return whole(random, ...speeds);
    const below = Math.max(0, before - speedGap - speeds[0] + 1);
    const above = Math.max(0, speeds[1] - before - speedGap + 1);
    const drawn = whole(random, 0, below + above - 1);
    return drawn < below ? speeds[0] + drawn : before + speedGap + drawn - below;
};

// Five Cars And Their Gaps Fill The Loop Exactly
const carsOf = (random: Random): Car[] => {
    const first = whole(random, 0, loop - 1);
    for (let attempt = 0; attempt < laneTries; attempt++) {
        const lengths = [...Array(carCount).keys()].map(() => whole(random, ...carLengths));
        const spaces = [...Array(carCount - 1).keys()].map(() => whole(random, ...gaps));
        // The Last Gap Closes The Loop, In Range Too
        const closing = loop - sum(lengths) - sum(spaces);
        if (closing < gaps[0] || closing > gaps[1]) continue;
        return lengths.map((carLength, index) => ({ offset: (first + sum(lengths.slice(0, index)) + sum(spaces.slice(0, index))) % loop, length: carLength }));
    }
    // Never Stuck: Even Cars And Gaps Always Fit
    return [...Array(carCount).keys()].map((index) => ({ offset: (first + (index * loop) / carCount) % loop, length: (carLengths[0] + carLengths[1]) / 2 }));
};

// Six Lanes From The Seed, Their Ways Alternating
export const lanesOf = (random: Random): Lane[] => {
    const first = whole(random, 0, 1);
    const lanes: Lane[] = [];
    for (let index = 0; index < laneCount; index++) lanes.push({ direction: (index + first) % 2 ? -1 : 1, speed: speedOf(random, lanes.at(-1)?.speed), cars: carsOf(random) });
    return lanes;
};

// Seconds On The Cars' Clock: Plain Before Go, Quickening After
export const pacedAt = (goAt: number, time: number) => {
    const seconds = (time - goAt) / 1000;
    return seconds > 0 ? seconds + quicken * seconds ** 2 : seconds;
};

// Every Car's Body At A Moment, Host And Pages Alike
export const carsAt = (lanes: readonly Lane[], goAt: number, time: number): CarBody[] => {
    const paced = pacedAt(goAt, time);
    return lanes.flatMap((lane, index) =>
        lane.cars.map((car, place) => ({
            x: ((((car.offset + lane.direction * lane.speed * paced) % loop) + loop) % loop) - margin,
            y: road.top + index * laneHeight + (laneHeight - carHeight) / 2,
            width: car.length,
            height: carHeight,
            lane: index,
            car: place,
        })),
    );
};

// On The Bottom Kerb, Spread Evenly
export const startsOf = (slots: number[]): { [slot: number]: Point } =>
    Object.fromEntries(slots.map((slot, place) => [slot, { x: Math.round(startSpan[0] + ((place + 0.5) * (startSpan[1] - startSpan[0])) / slots.length), y: kerbY.bottom }]));

// Cars Are Judged A Runner's Extra Lag Ago
const delayOf = (lags: Lags, slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), rewindMost);

export const safeUntil = (knocked: number | undefined) => (knocked ?? -Infinity) + safeFor;

// Stunned And Back On The Kerb They Left
const knock = (game: JaywalkGame, slot: number, position: Point, now: number, effects: Effect[]) => {
    const at = Math.round(now);
    game.hits[slot] += 1;
    game.knocked[slot] = at;
    effects.push({ kind: "stun", slot, until: at + stunFor }, { kind: "snap", slot, x: Math.round(position.x), y: kerbY[game.goal[slot] === "top" ? "bottom" : "top"] }, { kind: "sound", name: "boom", slot });
};

const outline = (context: CanvasRenderingContext2D, cars: readonly CarBody[]) => {
    for (const car of cars) context.roundRect(car.x, car.y, car.width, car.height, radii.inner);
};

// The Road Darker Than The Board, Its Lanes Dashed
const drawRoad = (context: CanvasRenderingContext2D, cars: readonly CarBody[]) => {
    context.fillStyle = colours.page;
    context.fillRect(0, road.top, boardWidth, road.bottom - road.top);
    context.fillStyle = colours.lineStrong;
    context.beginPath();
    for (let line = 1; line < laneCount; line++) {
        for (let x = dash.gap / 2; x < boardWidth; x += dash.length + dash.gap) context.roundRect(x, road.top + line * laneHeight - strokes.thin / 2, dash.length, strokes.thin, strokes.thin / 2);
    }
    context.fill();
    // One Soft Shadow Under Every Car, Never On A Kerb
    drawShadowOf(context, depths.slight, () => outline(context, cars));
    // Kerbs Lighter, Lifted A Little Over The Road
    const boxes = Object.values(kerbBox);
    drawShadows(context, boxes);
    context.fillStyle = colours.lifted;
    for (const box of boxes) context.fillRect(box.x, box.y, box.width, box.height);
};

// Your Own Goal Kerb Glows, Fading In As It Flips
const drawGoal = (context: CanvasRenderingContext2D, view: JaywalkView, page: DrawPage) => {
    const goal = page.you === undefined ? undefined : view.goal[page.you];
    if (page.you === undefined || !goal) return;
    const shown = ease(shownFor("jaywalkGoal", `${view.goAt} ${goal}`, page.now) / fadeFor);
    const flipped = (view.crossings[page.you] ?? 0) > 0;
    for (const kerb of kerbNames) {
        const strength = kerb === goal ? shown : flipped ? 1 - shown : 0;
        if (strength <= 0) continue;
        const box = kerbBox[kerb];
        context.globalAlpha = strength;
        context.fillStyle = colours.tonal;
        context.fillRect(box.x, box.y, box.width, box.height);
        context.fillStyle = colours.accent;
        context.fillRect(box.x, kerb === "top" ? road.top - strokes.thin : road.bottom, box.width, strokes.thin);
    }
    context.globalAlpha = 1;
};

// Each Car A Rounded Box In One Of Three Shades
const drawCars = (context: CanvasRenderingContext2D, view: JaywalkView, cars: readonly CarBody[]) => {
    context.beginPath();
    outline(context, cars);
    context.fillStyle = colours.lifted;
    context.fill();
    bodyShades.forEach((shade, index) => {
        if (!shade) return;
        context.beginPath();
        outline(
            context,
            cars.filter((car) => (car.lane + car.car) % bodyShades.length === index),
        );
        context.fillStyle = shade;
        context.fill();
    });
    // A Lighter Roof Inset
    context.beginPath();
    for (const car of cars) {
        const forward = view.lanes[car.lane].direction === 1;
        context.roundRect(car.x + car.width * (forward ? roof.from : 1 - roof.to), car.y + roof.inset, car.width * (roof.to - roof.from), car.height - roof.inset * 2, radii.small);
    }
    context.fillStyle = colours.textFaint;
    context.fill();
    // Two Small Headlights At The Front
    context.beginPath();
    for (const car of cars) {
        const x = view.lanes[car.lane].direction === 1 ? car.x + car.width - light.inset - light.along : car.x + light.inset;
        for (const y of [car.y + light.inset, car.y + car.height - light.inset - light.across]) context.roundRect(x, y, light.along, light.across, light.along / 2);
    }
    context.fillStyle = colours.warning;
    context.fill();
};

export default {
    id: "jaywalk",
    title: "Jaywalk",
    rule: "Cross the road and back, a car knocks you back to the kerb",
    blurb: "Dash across the traffic",
    track: "chase",
    mouse: "run",

    // Everyone Heads For The Top Kerb First
    start: (slots, random, goAt) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        starts: startsOf(slots),
        lanes: lanesOf(random),
        goal: Object.fromEntries(slots.map((slot): [number, Kerb] => [slot, "top"])),
        crossings: Object.fromEntries(slots.map((slot) => [slot, 0])),
        hits: Object.fromEntries(slots.map((slot) => [slot, 0])),
        knocked: {},
        scored: [],
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const slot of game.slots) {
            const position = positions[slot];
            if (!position || game.away?.has(slot)) continue;
            // Touching A Car Is A Knock, Unless Still Safe
            if (now >= safeUntil(game.knocked[slot]) && carsAt(game.lanes, game.goAt, now - delayOf(lags, slot)).some((car) => touches(position, runnerRadius, car))) {
                knock(game, slot, position, now, effects);
                continue;
            }
            // Reaching The Goal Kerb Scores And Turns Them Round
            const goal = game.goal[slot];
            if (goal === "top" ? position.y > reached.top : position.y < reached.bottom) continue;
            game.goal[slot] = goal === "top" ? "bottom" : "top";
            game.crossings[slot] += 1;
            game.scored.push({ slot, x: Math.round(position.x), y: Math.round(position.y), at: Math.round(now) });
            effects.push({ kind: "sound", name: "coin", slot });
        }
        if (game.scored.length) game.scored = game.scored.filter((crossing) => now < crossing.at + popFor);
    },

    view: (game) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        starts: game.starts,
        walls,
        lanes: game.lanes,
        goal: game.goal,
        crossings: game.crossings,
        knocked: game.knocked,
        scored: game.scored,
    }),

    // Stars Circle A Runner Stunned By A Car
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? -Infinity) + stunFor).map((slot) => [slot, { stunned: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls: view.walls }),

    draw: (context, view, page) => {
        const now = page.now;
        // Cars Are Drawn Only Where They Show
        const cars = carsAt(view.lanes, view.goAt, now).filter((car) => car.x < boardWidth && car.x + car.width > 0);
        drawRoad(context, cars);
        drawGoal(context, view, page);
        drawCars(context, view, cars);
        // A Light Blue Shield While A Knocked Runner Is Safe
        for (const [key, knocked] of Object.entries(view.knocked)) {
            const position = page.positions?.[Number(key)];
            if (knocked === undefined || !position || now < knocked || now >= safeUntil(knocked)) continue;
            context.globalAlpha = Math.min(ease((now - knocked) / fadeFor), ease((safeUntil(knocked) - now) / fadeFor));
            drawShield(context, position.x, position.y, runnerRadius + ringGap);
        }
        context.globalAlpha = 1;
        // Crossings Rise As +1 In The Runner's Colour
        for (const crossing of view.scored) drawPop(context, "+1", crossing.x, crossing.y - runnerRadius - gap, now - crossing.at, lookOf(crossing.slot).colour);
    },

    scoreOf: (view, slot) => String(view.crossings[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.crossings[slot] })),

    resultOf: (game, slot) => countText(game.crossings[slot], "Crossing"),

    award: (game) => ({
        title: "Speed Bump",
        lines: ["The traffic barely noticed", "Looked the wrong way, every time"],
        lowest: false,
        entries: game.slots.filter((slot) => game.hits[slot] > 0).map((slot) => ({ slot, value: game.hits[slot], text: countText(game.hits[slot], "Hit") })),
    }),
} satisfies MiniGame<JaywalkGame, JaywalkView>;

import type { Control, Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { drawMarker, drawMarkers, lookOf } from "../Players.ts";
import { between } from "../Random.ts";
import { alphas, belowRound, boardWidth, cardsTop, colours, countText, depths, drawResultCards, drawRound, drawShadowOf, drawText, drawZone, ease, fadeFor, markers, pillHeight, pointerSize, radii, roundTop, sizes, strokes, tagHeight, tileGap } from "../Theme.ts";
import { pointsOf } from "./QuickDraw.ts";

// A Launch In Px/s
export interface Shot {
    speedX: number;
    speedY: number;
}

// A Puck's Place, Or Its Launch, For Each Slot
export type Places = { [slot: number]: Point };
export type Shots = { [slot: number]: Shot };

// One End, Every Moment Of It Known From Its Announcement
export interface End {
    at: number;
    lockAt: number;
    launchAt: number;
    target: Point;
    starts: Places;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface SlideShotGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    end: End | null;

    // Each Pointer As Read At The Lock, Null Without One
    aims: { [slot: number]: Point | null };
    shots: Shots | null;

    // Worked Out At The Lock, Shown Once Every Puck Stands
    settled: { rest: Places; at: number } | null;
    rest: Places | null;
    gains: BySlot | null;
    restAt: number | null;
    nextAt: number;
    points: BySlot;
    bullseyes: BySlot;
}

export interface SlideShotView {
    endsAt: null;
    round: number;
    end: End | null;
    shots: Shots | null;
    rest: Places | null;
    gains: BySlot | null;
    restAt: number | null;
    points: BySlot;
}

export const ends = 4;
export const rink = { x: 960, y: 545, radius: 440 };
export const puckRadius = 26;

// The Bullseye, Middle Ring And House Round The Target
export const rings = [50, 120, 200];
export const targetReach = 170;
export const startRadius = 380;
export const aimFor = 5000;
export const lockFor = 300;

// Pucks Slow By This Much Each Second, In Px/s
export const slowdown = 520;
export const mostAim = 900;
export const leastAim = 10;
export const stepsPerSecond = 120;
export const slideMost = 4000;

// What A Bump Between Pucks And Off The Wall Keeps
export const puckKept = 0.92;
export const wallKept = 0.6;
export const resultFor = 1800;

// Ends Announced Ahead, So Pages Show Them With The Host
export const lead = 150;

// The First End Waits Until The Go Has Gone
export const firstAfter = 600;

// The Longest A Player's Lag Holds Back Reading Their Aim
export const lockMost = 150;
const pointer: Control = { mode: "point" };

// Nearer Than Touching By A Hair Is Still Touching
const slack = 0.001;
const touching = puckRadius * 2;
const room = rink.radius - puckRadius;
const stepSeconds = 1 / stepsPerSecond;
const mostSteps = (slideMost * stepsPerSecond) / 1000;

// What The Board Shows Beside The Rules
const plateWidth = 240;
const crossReach = 10;
const pulseBy = 0.12;
const dots = [0, 14];
const cardsHigh = belowRound + pillHeight + tileGap;

// Hundredths, Short On The Wire
const round = (value: number) => Math.round(value * 100) / 100;

// The Pucks As Plain Lists, In Slot Order
interface Sliding {
    slots: number[];
    x: number[];
    y: number[];
    speedX: number[];
    speedY: number[];
}

const slidingOf = (starts: Places, shots: Shots): Sliding => {
    const slots = Object.keys(starts).map(Number);
    return { slots, x: slots.map((slot) => starts[slot].x), y: slots.map((slot) => starts[slot].y), speedX: slots.map((slot) => shots[slot]?.speedX ?? 0), speedY: slots.map((slot) => shots[slot]?.speedY ?? 0) };
};

const placesOf = (pucks: Sliding, x: readonly number[], y: readonly number[]): Places => Object.fromEntries(pucks.slots.map((slot, index) => [slot, { x: x[index], y: y[index] }]));

// One Step For Every Puck, False Once Nothing Moved
// Only Plus, Minus, Times, Divide And Square Roots, Alike Everywhere
const step = (pucks: Sliding): boolean => {
    const { x, y, speedX, speedY } = pucks;
    const count = pucks.slots.length;
    let moved = false;
    for (let index = 0; index < count; index++) {
        const speed = Math.sqrt(speedX[index] * speedX[index] + speedY[index] * speedY[index]);
        if (speed === 0) continue;
        moved = true;
        // The Last Stretch Ends Inside The Step
        const slowing = speed > slowdown * stepSeconds;
        const kept = slowing ? (speed - slowdown * stepSeconds) / speed : 0;
        const seconds = slowing ? stepSeconds : speed / slowdown;
        x[index] += (speedX[index] * (1 + kept) * seconds) / 2;
        y[index] += (speedY[index] * (1 + kept) * seconds) / 2;
        speedX[index] *= kept;
        speedY[index] *= kept;
    }
    // Overlapping Pucks Part And Trade Speeds Along Their Line
    for (let first = 0; first < count; first++) {
        for (let second = first + 1; second < count; second++) {
            const acrossX = x[second] - x[first];
            const acrossY = y[second] - y[first];
            const squared = acrossX * acrossX + acrossY * acrossY;
            if (squared >= (touching - slack) * (touching - slack)) continue;
            moved = true;
            const apart = Math.sqrt(squared);
            // Dead Centre Has No Line, So They Part Sideways
            const lineX = apart > 0 ? acrossX / apart : 1;
            const lineY = apart > 0 ? acrossY / apart : 0;
            const push = (touching - apart) / 2;
            x[first] -= lineX * push;
            y[first] -= lineY * push;
            x[second] += lineX * push;
            y[second] += lineY * push;
            const firstAlong = speedX[first] * lineX + speedY[first] * lineY;
            const secondAlong = speedX[second] * lineX + speedY[second] * lineY;
            if (firstAlong <= secondAlong) continue;
            speedX[first] += (secondAlong * puckKept - firstAlong) * lineX;
            speedY[first] += (secondAlong * puckKept - firstAlong) * lineY;
            speedX[second] += (firstAlong * puckKept - secondAlong) * lineX;
            speedY[second] += (firstAlong * puckKept - secondAlong) * lineY;
        }
    }
    // A Puck Past The Wall Comes Back Inside And Bounces
    for (let index = 0; index < count; index++) {
        const outX = x[index] - rink.x;
        const outY = y[index] - rink.y;
        const squared = outX * outX + outY * outY;
        if (squared <= (room + slack) * (room + slack)) continue;
        moved = true;
        const far = Math.sqrt(squared);
        x[index] = rink.x + (outX / far) * room;
        y[index] = rink.y + (outY / far) * room;
        const outward = (speedX[index] * outX + speedY[index] * outY) / far;
        if (outward <= 0) continue;
        speedX[index] -= (outward * (1 + wallKept) * outX) / far;
        speedY[index] -= (outward * (1 + wallKept) * outY) / far;
    }
    return moved;
};

// Every Puck's Place After The Launch, Alike On Every Page
export const slide = (starts: Places, shots: Shots, milliseconds: number): Places => {
    const pucks = slidingOf(starts, shots);
    const steps = (Math.min(Math.max(milliseconds, 0), slideMost) * stepsPerSecond) / 1000;
    let moving = true;
    for (let ran = 1; moving && ran <= steps; ran++) moving = step(pucks);
    // Part Of A Step Glides On From The Last
    const part = steps - Math.floor(steps);
    const x = [...pucks.x];
    const y = [...pucks.y];
    if (moving && part > 0) step(pucks);
    return placesOf(
        pucks,
        x.map((from, index) => from + (pucks.x[index] - from) * part),
        y.map((from, index) => from + (pucks.y[index] - from) * part),
    );
};

// Where Every Puck Stands, And How Long After Launch
export const restOf = (starts: Places, shots: Shots): { rest: Places; after: number } => {
    const pucks = slidingOf(starts, shots);
    let ran = 0;
    while (ran < mostSteps && step(pucks)) ran++;
    return { rest: placesOf(pucks, pucks.x, pucks.y), after: Math.ceil((ran * 1000) / stepsPerSecond) };
};

// The Launch That Stops A Puck On Its Aim
export const shotOf = (from: Point, aim: Point): Shot | null => {
    const distance = Math.hypot(aim.x - from.x, aim.y - from.y);
    if (distance < leastAim) return null;
    const speed = Math.sqrt(2 * slowdown * Math.min(distance, mostAim));
    return { speedX: round(((aim.x - from.x) / distance) * speed), speedY: round(((aim.y - from.y) / distance) * speed) };
};

// Where A Launch Alone On The Rink Would Stop
export const stopOf = (from: Point, shot: Shot): Point => {
    const speed = Math.hypot(shot.speedX, shot.speedY);
    return { x: from.x + (shot.speedX * speed) / (2 * slowdown), y: from.y + (shot.speedY * speed) / (2 * slowdown) };
};

// Whole Pixels From The Target, So A Hair Apart Ties
export const farFrom = (target: Point, spot: Point) => Math.round(Math.hypot(spot.x - target.x, spot.y - target.y));

// The Three Closest In The House Score 3, 2, 1
export const gainsOf = (target: Point, rest: Places): BySlot => {
    const slots = Object.keys(rest).map(Number);
    const housed: BySlot = Object.fromEntries(slots.filter((slot) => farFrom(target, rest[slot]) <= rings[2]).map((slot) => [slot, farFrom(target, rest[slot])]));
    return Object.fromEntries(slots.map((slot) => [slot, slot in housed ? pointsOf(housed, slot) : 0]));
};

// Made Before It Shows, Its Lock And Launch Heard Together
const startEnd = (game: SlideShotGame, effects: Effect[]) => {
    const at = Math.round(game.nextAt);
    // Any Spot Within Reach Of The Middle Alike
    const reach = Math.sqrt(game.random()) * (targetReach - 1);
    const turn = between(game.random, 0, Math.PI * 2);
    const from = between(game.random, 0, Math.PI * 2);
    const starts = game.slots.map((slot, place): [number, Point] => {
        const angle = from + (place * Math.PI * 2) / game.slots.length;
        return [slot, { x: round(rink.x + Math.cos(angle) * startRadius), y: round(rink.y + Math.sin(angle) * startRadius) }];
    });
    game.round += 1;
    game.end = { at, lockAt: at + aimFor, launchAt: at + aimFor + lockFor, target: { x: Math.round(rink.x + Math.cos(turn) * reach), y: Math.round(rink.y + Math.sin(turn) * reach) }, starts: Object.fromEntries(starts) };
    Object.assign(game, { aims: {}, shots: null, settled: null, rest: null, gains: null, restAt: null });
    effects.push({ kind: "note", text: `Started Round ${game.round} Of ${ends}` }, { kind: "sound", name: "tick", at: game.end.lockAt }, { kind: "sound", name: "dash", at: game.end.launchAt });
};

const delayOf = (lags: Lags, slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), lockMost);

// Each Aim Is Their Pointer At The Lock
const lock = (game: SlideShotGame, end: End, now: number, positions: Positions, lags: Lags) => {
    const aiming = game.slots.filter((slot) => slot in end.starts);
    for (const slot of aiming) {
        // Away Players Shoot Nothing And Are Never Waited For
        const away = game.away?.has(slot);
        if (slot in game.aims || now < end.lockAt + (away ? 0 : delayOf(lags, slot))) continue;
        const spot = away ? undefined : positions[slot];
        game.aims[slot] = spot ? { x: spot.x, y: spot.y } : null;
    }
    if (now < end.lockAt || aiming.some((slot) => !(slot in game.aims))) return;
    const shots: Shots = {};
    for (const slot of aiming) {
        const aim = game.aims[slot];
        const shot = aim && shotOf(end.starts[slot], aim);
        if (shot) shots[slot] = shot;
    }
    // Every Page Slides The Same, So The Rest Is Known
    const { rest, after } = restOf(end.starts, shots);
    game.shots = shots;
    game.settled = { rest: Object.fromEntries(Object.entries(rest).map(([slot, spot]) => [slot, { x: round(spot.x), y: round(spot.y) }])), at: end.launchAt + after };
};

const score = (game: SlideShotGame, end: End, settled: { rest: Places; at: number }, effects: Effect[]) => {
    // A Puck Whose Player Left Scores Nothing
    const here = game.slots.filter((slot) => slot in settled.rest);
    const gains = gainsOf(end.target, Object.fromEntries(here.map((slot) => [slot, settled.rest[slot]])));
    for (const slot of here) {
        game.points[slot] += gains[slot];
        if (farFrom(end.target, settled.rest[slot]) <= rings[0]) game.bullseyes[slot] += 1;
        if (gains[slot] > 0 || (game.shots && slot in game.shots)) effects.push({ kind: "sound", name: gains[slot] > 0 ? "coin" : "miss", slot });
    }
    Object.assign(game, { rest: settled.rest, gains, restAt: settled.at, nextAt: settled.at + resultFor });
    const closest = Math.min(...here.map((slot) => farFrom(end.target, settled.rest[slot])));
    effects.push({ kind: "note", text: `Finished Round ${game.round} Of ${ends}, ${closest <= rings[2] ? `Closest ${closest} Px` : "Nobody In The House"}` });
};

const traceDiscs = (context: CanvasRenderingContext2D, spots: readonly Point[], radius: number) => {
    for (const spot of spots) {
        context.moveTo(spot.x + radius, spot.y);
        context.arc(spot.x, spot.y, radius, 0, Math.PI * 2);
    }
};

// The Rink, Its Rim Tinted While Everyone Aims
const drawRink = (context: CanvasRenderingContext2D, aiming: number) => {
    context.beginPath();
    context.arc(rink.x, rink.y, rink.radius, 0, Math.PI * 2);
    context.globalAlpha = alphas.soft;
    context.fillStyle = colours.line;
    context.fill();
    context.globalAlpha = 1;
    context.lineWidth = strokes.bold;
    context.strokeStyle = colours.lineStrong;
    context.stroke();
    if (aiming > 0) {
        context.globalAlpha = aiming * alphas.soft;
        context.strokeStyle = colours.accent;
        context.stroke();
        context.globalAlpha = 1;
    }
    // The Round Sits On The Rim, A Plate Behind It
    context.beginPath();
    context.roundRect((boardWidth - plateWidth) / 2, roundTop - tagHeight / 2, plateWidth, tagHeight, radii.pill);
    context.fillStyle = colours.surface;
    context.fill();
};

// Three Faint Rings Round The Target, The Bullseye Tinted
const drawHouse = (context: CanvasRenderingContext2D, target: Point) => {
    drawZone(context, target.x, target.y, rings[0], colours.lineStrong, colours.tonal, strokes.thin);
    context.beginPath();
    for (const ring of rings.slice(1)) traceDiscs(context, [target], ring);
    context.lineWidth = strokes.thin;
    context.strokeStyle = colours.lineStrong;
    context.stroke();
    context.beginPath();
    context.moveTo(target.x - crossReach, target.y);
    context.lineTo(target.x + crossReach, target.y);
    context.moveTo(target.x, target.y - crossReach);
    context.lineTo(target.x, target.y + crossReach);
    context.lineCap = "round";
    context.strokeStyle = colours.accent;
    context.stroke();
};

// Your Aim: Dots To Where Your Puck Stops, A Ring
const drawAim = (context: CanvasRenderingContext2D, from: Point, stop: Point, colour: string, strength: number) => {
    const distance = Math.hypot(stop.x - from.x, stop.y - from.y);
    const base = context.globalAlpha;
    context.strokeStyle = colour;
    context.lineCap = "round";
    if (distance > touching) {
        context.globalAlpha = base * strength * alphas.soft;
        context.setLineDash(dots);
        context.lineWidth = strokes.ring;
        context.beginPath();
        context.moveTo(from.x + ((stop.x - from.x) * puckRadius) / distance, from.y + ((stop.y - from.y) * puckRadius) / distance);
        context.lineTo(stop.x - ((stop.x - from.x) * puckRadius) / distance, stop.y - ((stop.y - from.y) * puckRadius) / distance);
        context.stroke();
        context.setLineDash([]);
    }
    context.globalAlpha = base * strength * alphas.faded;
    context.lineWidth = strokes.thin;
    context.beginPath();
    context.arc(stop.x, stop.y, puckRadius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = base;
};

export default {
    id: "slideShot",
    title: "Slide Shot",
    rule: "Aim where your puck should stop, closest to the target scores",
    blurb: "Slide your puck onto the target",
    track: "tense",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        round: 0,
        end: null,
        aims: {},
        shots: null,
        settled: null,
        rest: null,
        gains: null,
        restAt: null,
        nextAt: goAt + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        bullseyes: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        const end = game.end;
        if (!end || game.restAt !== null) {
            if (game.round < ends && now >= game.nextAt - lead) startEnd(game, effects);
            return;
        }
        if (!game.settled) lock(game, end, now, positions, lags);
        else if (now >= game.settled.at) score(game, end, game.settled, effects);
    },

    // An End Shows From Its Announcement, Shots From The Lock
    view: (game) => ({ endsAt: null, round: game.round, end: game.end, shots: game.shots, rest: game.rest, gains: game.gains, restAt: game.restAt, points: game.points }),

    // Nobody Reads A Rival's Aim
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    draw: (context, view, page) => {
        const now = page.now;
        const you = page.you;
        const end = view.end;
        const spot = you === undefined ? undefined : page.positions?.[you];
        drawRink(context, end ? Math.min(ease((now - end.at) / fadeFor), 1 - ease((now - end.lockAt) / fadeFor)) : 0);
        drawRound(context, Math.max(view.round, 1), ends);
        // Fades In As It Shows, Out Before The Next
        const fade = !end ? 0 : Math.min(ease((now - end.at) / fadeFor), view.restAt === null ? 1 : ease((view.restAt + resultFor - lead - now) / fadeFor));
        if (end && fade > 0) {
            context.globalAlpha = fade;
            drawHouse(context, end.target);
            // Every Page Slides The Pucks Itself Until They Stand
            const places = view.rest ?? (view.shots && now > end.launchAt ? slide(end.starts, view.shots, now - end.launchAt) : end.starts);
            const slots = Object.keys(places).map(Number);
            const spots = slots.map((slot) => places[slot]);
            // One Pulse As The Aims Lock
            const pulse = now >= end.lockAt && now < end.launchAt ? Math.sin((Math.PI * (now - end.lockAt)) / lockFor) : 0;
            const radius = puckRadius * (1 + pulseBy * pulse);
            drawShadowOf(context, depths.slight, () => traceDiscs(context, spots, radius));
            context.beginPath();
            traceDiscs(context, spots, radius);
            context.fillStyle = colours.lifted;
            context.fill();
            context.lineWidth = strokes.hair;
            context.strokeStyle = colours.lineStrong;
            context.stroke();
            slots.forEach((slot, index) => drawMarker(context, slot, spots[index].x, spots[index].y, markers.card, slot === you ? 1 : alphas.others));
            // Your Aim Follows Your Pointer, Then Shows What Was Locked
            const mine = you === undefined ? undefined : end.starts[you];
            const shot = !mine || you === undefined ? null : view.shots ? view.shots[you] : spot ? shotOf(mine, spot) : null;
            const aimed = view.rest ? 0 : 1 - ease((now - end.launchAt) / fadeFor);
            if (mine && shot && you !== undefined && aimed > 0) drawAim(context, mine, stopOf(mine, shot), lookOf(you).colour, aimed);
            // The Result: Each Gain Under Its Puck, Then Cards
            const gains = view.gains;
            const restAt = view.restAt;
            if (gains && restAt !== null) {
                context.globalAlpha = fade * ease((now - restAt) / fadeFor);
                slots.forEach((slot, index) => {
                    if (gains[slot] > 0) drawText(context, `+${gains[slot]}`, spots[index].x, spots[index].y + puckRadius + sizes.label, { size: sizes.label, weight: 700, colour: colours.good, align: "center" });
                });
                context.globalAlpha = fade;
                const cards = slots
                    .filter((slot) => slot in gains)
                    .sort((first, second) => farFrom(end.target, places[first]) - farFrom(end.target, places[second]))
                    .map((slot) => ({ slot, value: `+${gains[slot]}`, colour: gains[slot] > 0 ? colours.good : colours.textSoft, scored: gains[slot] > 0, since: restAt }));
                // Cards Sit On The Rink Side Away From The House
                context.save();
                context.translate(0, (end.target.y > rink.y ? cardsHigh : cardsTop) - cardsTop);
                drawResultCards(context, cards, page);
                context.restore();
            }
            context.globalAlpha = 1;
        }
        // Every Pointer Hidden, Yours Drawn Here
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === ends && game.restAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Bullseye",
        lines: ["Stopped it on a coin", "Ice in their veins"],
        lowest: false,
        entries: game.slots.filter((slot) => game.bullseyes[slot] > 0).map((slot) => ({ slot, value: game.bullseyes[slot], text: countText(game.bullseyes[slot], "Bullseye") })),
    }),
} satisfies MiniGame<SlideShotGame, SlideShotView>;

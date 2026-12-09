import type { Control, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between } from "../Random.ts";
import { boardHeight, boardWidth, colours, countText, drawText, drawZone, durationText, ease, edge, fadeFor, gap, hudHeight, sizes } from "../Theme.ts";

// A Turn: Its Radius And Signed Angle In Radians
type Arc = [radius: number, turn: number];

// A Spot On The Path And Which Way It Faces
interface Heading extends Point {
    heading: number;
}

// Where The Ring Starts And The Turns It Glides Along
export interface Path extends Heading {
    arcs: Arc[];
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface SteadyHandGame extends MiniGameState {
    endsAt: number;
    goAt: number;
    path: Path;

    // On Each Player's Own Clock: Judged Up To, Inside Since
    judgedAt: BySlot;
    insideSince: { [slot: number]: number | undefined };
    points: BySlot;
    longest: BySlot;
}

export interface SteadyHandView {
    endsAt: number;
    goAt: number;
    path: Path;
    points: BySlot;
    insideSince: { [slot: number]: number | undefined };
}

export const length = 40000;
export const largest = 62;
export const smallest = 38;
export const slowest = 260;
export const fastest = 500;
export const pointsPerSecond = 10;
export const doubleAfter = 2000;
export const tripleAfter = 5000;
export const surgeonFrom = 1000;

// The Most A Player's Lag Rewinds The Ring
export const mostRewind = 150;

// No Turn Tighter Than 150 Px, So It Stays Catchable
export const tightest = 150;
const widest = 360;
const arcTries = 24;
const pointer: Control = { mode: "point" };

// The Ring's Middle Stays Here, Clear Of Hud And Pills
export const bounds = { left: edge + largest, right: boardWidth - edge - largest, top: hudHeight + gap + largest, bottom: boardHeight - hudHeight - gap - largest };

// Speed Climbs Evenly, So Distance Grows With Its Square
const distanceAt = (played: number) => (slowest * played + ((fastest - slowest) * played * played) / (2 * length)) / 1000;

// Along An Arc By Its Signed Turn
const along = (from: Heading, radius: number, turn: number): Heading => {
    const side = Math.sign(turn);
    const heading = from.heading + turn;
    return { x: from.x + side * radius * (Math.sin(heading) - Math.sin(from.heading)), y: from.y + side * radius * (Math.cos(from.heading) - Math.cos(heading)), heading };
};

// Room Round A Full Tightest Turn, Below Zero When Out
const roomOf = (spot: Heading, side: number) => {
    const middleX = spot.x - side * tightest * Math.sin(spot.heading);
    const middleY = spot.y + side * tightest * Math.cos(spot.heading);
    return Math.min(middleX - bounds.left, bounds.right - middleX, middleY - bounds.top, bounds.bottom - middleY) - tightest;
};

// The Whole Arc Inside, With A Way On After It
const fits = (spot: Heading, [radius, turn]: Arc) => {
    const steps = Math.ceil(Math.abs(turn) / 0.05);
    for (let step = 1; step <= steps; step++) {
        const point = along(spot, radius, (turn * step) / steps);
        if (point.x < bounds.left || point.x > bounds.right || point.y < bounds.top || point.y > bounds.bottom) return false;
    }
    const end = along(spot, radius, turn);
    return Math.max(roomOf(end, 1), roomOf(end, -1)) >= 0;
};

// Fresh Every Game, Starting Above The Countdown In The Middle
export const pathOf = (random: Random): Path => {
    const path: Path = { x: boardWidth / 2, y: bounds.top + tightest, heading: Math.round(random() * 2000 * Math.PI) / 1000, arcs: [] };
    let spot: Heading = path;
    for (let covered = 0; covered < distanceAt(length); ) {
        let arc: Arc | null = null;
        for (let attempt = 0; attempt < arcTries && !arc; attempt++) {
            const candidate: Arc = [Math.round(between(random, tightest, widest)), (Math.round(between(random, 600, 2400)) / 1000) * (random() < 0.5 ? -1 : 1)];
            if (fits(spot, candidate)) arc = candidate;
        }
        // Never Stuck: The Tightest Turn On The Roomier Side
        arc ??= [tightest, roomOf(spot, 1) >= roomOf(spot, -1) ? 1.5 : -1.5];
        path.arcs.push(arc);
        spot = along(spot, ...arc);
        covered += arc[0] * Math.abs(arc[1]);
    }
    return path;
};

// The Ring At Any Moment, Every Page Alike
export const ringAt = (game: Pick<SteadyHandView, "goAt" | "path">, time: number) => {
    const played = Math.min(Math.max(time - game.goAt, 0), length);
    const radius = largest - ((largest - smallest) * played) / length;
    let left = distanceAt(played);
    let spot: Heading = game.path;
    for (const [turnRadius, turn] of game.path.arcs) {
        const arcLength = turnRadius * Math.abs(turn);
        if (left < arcLength) return { ...along(spot, turnRadius, (Math.sign(turn) * left) / turnRadius), radius };
        spot = along(spot, turnRadius, turn);
        left -= arcLength;
    }
    return { x: spot.x, y: spot.y, heading: spot.heading, radius };
};

// Points Double After 2 S Inside, Triple After 5 S
export const multiplierOf = (held: number) => (held >= tripleAfter ? 3 : held >= doubleAfter ? 2 : 1);

export default {
    id: "steadyHand",
    title: "Steady Hand",
    rule: "Keep your pointer inside the ring, 2s doubles, 5s triples",
    blurb: "Follow the gliding ring",
    track: "tense",
    mouse: "point",

    start: (slots, random, goAt) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        path: pathOf(random),
        judgedAt: Object.fromEntries(slots.map((slot) => [slot, goAt])),
        insideSince: {},
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        longest: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const slot of game.slots) {
            // Judged On Each Player's Clock, Their Trip Past The Host's
            const seen = Math.min(now - Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), mostRewind), game.endsAt);
            const from = game.judgedAt[slot];
            if (seen <= from) continue;
            game.judgedAt[slot] = seen;
            const position = positions[slot];
            const ring = ringAt(game, seen);
            // Away, Gone Or Outside Breaks The Streak
            if (!position || Math.hypot(position.x - ring.x, position.y - ring.y) > ring.radius) {
                delete game.insideSince[slot];
                continue;
            }
            const since = (game.insideSince[slot] ??= from);
            game.points[slot] += (pointsPerSecond * multiplierOf(seen - since) * (seen - from)) / 1000;
            game.longest[slot] = Math.max(game.longest[slot], seen - since);
            if (multiplierOf(seen - since) > multiplierOf(from - since)) effects.push({ kind: "sound", name: "coin", slot });
        }
    },

    view: (game) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        path: game.path,
        points: Object.fromEntries(game.slots.map((slot) => [slot, Math.floor(game.points[slot])])),
        insideSince: Object.fromEntries(game.slots.filter((slot) => game.insideSince[slot] !== undefined).map((slot) => [slot, Math.round(game.insideSince[slot]!)])),
    }),

    control: () => pointer,

    draw: (context, view, page) => {
        // A Light Blue Zone
        const ring = ringAt(view, page.now);
        drawZone(context, ring.x, ring.y, ring.radius, colours.accent, colours.tonal);
        // Your Multiplier By Your Pointer, Fading In
        const you = page.you;
        const position = you === undefined ? undefined : page.positions?.[you];
        const since = you === undefined ? undefined : view.insideSince[you];
        if (you === undefined || !position || since === undefined) return;
        const held = page.now - since;
        const multiplier = multiplierOf(held);
        if (multiplier < 2) return;
        context.globalAlpha = ease((held - (multiplier === 3 ? tripleAfter : doubleAfter)) / fadeFor);
        drawText(context, `×${multiplier}`, position.x + 22, position.y - 26, { size: sizes.title, weight: 700, colour: lookOf(you).colour });
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    // Every Player's Own Clock Reaches The End First
    done: (game, now) => now >= game.endsAt + mostRewind,

    // Ranked By The Points Shown, Equal Is A Tie
    standings: (game) => game.slots.map((slot) => ({ slot, score: Math.floor(game.points[slot]) })),

    resultOf: (game, slot) => countText(Math.floor(game.points[slot]), "Point"),

    award: (game) => ({
        title: "Surgeon",
        lines: ["A hand that never shook", "Steady as a rock"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] >= surgeonFrom).map((slot) => ({ slot, value: game.longest[slot], text: durationText(game.longest[slot]) })),
    }),
} satisfies MiniGame<SteadyHandGame, SteadyHandView>;

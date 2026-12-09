import type { Control, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { drawMarkers, drawShape } from "../Players.ts";
import { between, pick, shuffle, whole } from "../Random.ts";
import { alphas, belowRound, boardHeight, boardWidth, colours, countText, drawFinds, drawProgressRing, drawRound, ease, fadeFor, gap, hudHeight, pointerSize, revealFor, shownFor, strokes, tagHeight } from "../Theme.ts";

export type OddKind = "shape" | "shade" | "turn";

export interface Look {
    shape: Shape;
    alpha: number;

    // Degrees, Clockwise
    turn: number;
}

// One Round's Shapes And When They Can Be Clicked
export interface Field {
    round: number;
    kind: OddKind;
    at: number;
    until: number;
    colour: string;
    look: Look;
    oddLook: Look;
    spots: Point[];
    odd: number;
}

// A Right Click Waiting Until Its Place Is Sure
interface Claim {
    slot: number;
    seen: number;
}

export interface Find {
    slot: number;
    points: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface OddOneOutGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    field: Field | null;

    // Who Clicked The Odd One This Round, Placed Or Not
    found: number[];
    claims: Claim[];
    finds: Find[];
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: SomeSlots;
    lockedUntil: SomeSlots;
}

export interface OddOneOutView {
    endsAt: null;
    round: number;
    field: Field | null;
    found: number[];
    finds: Find[];
    endedAt: number | null;
    points: BySlot;
    locks: SomeSlots;
}

// Each Round, How The Odd One Differs And How Much
export const plan: { kind: OddKind; by: number }[] = [
    { kind: "shape", by: 0 },
    { kind: "shape", by: 0 },
    { kind: "shape", by: 0 },
    { kind: "shade", by: 0.3 },
    { kind: "shade", by: 0.22 },
    { kind: "shade", by: 0.15 },
    { kind: "turn", by: 30 },
    { kind: "turn", by: 20 },
];

export const rounds = plan.length;
export const fewest = 16;
export const most = 36;
export const roundFor = 8000;
export { revealFor };
export const lockFor = 1000;
export const placePoints = [3, 2, 1];

// Fields Announced Ahead, So Pages Show Them With The Host
export const lead = 150;
export const claimWindow = 150;

// The First Field Waits Until The Go Has Gone
export const firstAfter = 600;

// A 9 By 4 Grid, One Nudged Shape A Cell
export const columns = 9;
export const rows = 4;
export const cellWidth = 192;
export const cellHeight = 208;
export const fieldLeft = (boardWidth - columns * cellWidth) / 2;
export const fieldTop = 184;
export const nudge = 28;
export const shapeSize = 40;
export const reach = 64;
const shadeAlpha = 0.7;
const ringRadius = shapeSize + 24;
const pointer: Control = { mode: "point" };
const shapes: Shape[] = ["circle", "square", "triangle", "diamond", "star", "hexagon", "plus", "ring"];

// Round Shapes Look The Same At Any Turn
const turnable: Shape[] = ["square", "triangle", "diamond", "star", "hexagon", "plus"];
const fieldColours = [colours.accent, colours.good, colours.warning, colours.text];

// Built Fair: Shapes Never Overlap, The Odd One Plainly Differs
export const fieldOf = (random: Random, round: number, at: number): Field => {
    const { kind, by } = plan[round - 1];
    const shape = pick(random, kind === "turn" ? turnable : shapes);
    const look = { shape, alpha: kind === "shade" ? shadeAlpha : 1, turn: kind === "turn" ? whole(random, 0, 359) : 0 };
    const away = random() < 0.5 ? -by : by;
    const oddLook =
        kind === "shape" ? { ...look, shape: pick(random, shapes.filter((other) => other !== shape)) } : kind === "shade" ? { ...look, alpha: Math.round((look.alpha + away) * 100) / 100 } : { ...look, turn: look.turn + away };
    const count = Math.round(fewest + ((most - fewest) * (round - 1)) / (rounds - 1));
    const spots = shuffle(random, [...Array(columns * rows).keys()])
        .slice(0, count)
        .map((cell) => ({
            x: Math.round(fieldLeft + ((cell % columns) + 0.5) * cellWidth + between(random, -nudge, nudge)),
            y: Math.round(fieldTop + (Math.floor(cell / columns) + 0.5) * cellHeight + between(random, -nudge, nudge)),
        }));
    return { round, kind, at, until: at + roundFor, colour: pick(random, fieldColours), look, oddLook, spots, odd: whole(random, 0, count - 1) };
};

// Made 150 Ms Before The Field Shows
const startRound = (game: OddOneOutGame, effects: Effect[]) => {
    game.round += 1;
    game.field = fieldOf(game.random, game.round, game.nextAt);
    game.found = [];
    game.claims = [];
    game.finds = [];
    game.endedAt = null;
    const kind = game.field.kind;
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${game.field.spots.length} Shapes, Odd By ${kind[0].toUpperCase()}${kind.slice(1)}` });
};

// Earliest First, Each Place Final Once Nothing Earlier Can Arrive
const judge = (game: OddOneOutGame, field: Field, now: number) => {
    game.claims.sort((first, second) => first.seen - second.seen);
    while (game.claims.length && now >= game.claims[0].seen + claimWindow) {
        const { slot, seen } = game.claims.shift()!;
        if (game.finds.length >= placePoints.length) continue;
        const points = placePoints[game.finds.length];
        const time = Math.round(seen - field.at);
        game.finds.push({ slot, points });
        game.points[slot] += points;
        game.fastest[slot] = Math.min(game.fastest[slot] ?? time, time);
    }
};

const drawField = (context: CanvasRenderingContext2D, view: OddOneOutView, field: Field, now: number, you: number | undefined) => {
    // Fades In As It Shows, Out Before The Next
    const fade = Math.min(ease((now - field.at) / fadeFor), view.endedAt === null ? 1 : ease((view.endedAt + revealFor - lead - now) / fadeFor));
    if (fade <= 0) return;
    const settled = view.endedAt === null ? 0 : ease((now - view.endedAt) / fadeFor);
    context.globalAlpha = fade;
    field.spots.forEach((spot, index) => {
        const look = index === field.odd ? field.oddLook : field.look;
        context.save();
        context.translate(spot.x, spot.y);
        context.rotate((look.turn * Math.PI) / 180);
        // The Reveal Fades Every Shape But The Odd One
        drawShape(context, look.shape, 0, 0, shapeSize, field.colour, look.alpha * (index === field.odd ? 1 : 1 - (1 - alphas.faded) * settled));
        context.restore();
    });
    const odd = field.spots[field.odd];
    const mine = you !== undefined && view.found.includes(you);
    // Your Find Rings Green At Once, Everyone's At The Reveal, Clear Of Corners Reaching Past shapeSize
    const found = ease(shownFor("oddOneOut", mine ? field.round : null, now) / fadeFor);
    context.globalAlpha = fade * (mine ? found : settled);
    context.beginPath();
    context.arc(odd.x, odd.y, ringRadius, 0, Math.PI * 2);
    context.lineWidth = strokes.ring;
    context.strokeStyle = mine ? colours.good : colours.accent;
    context.stroke();
    // Who Found It In Order, Under The Ring, Above It When Below Would Reach The Pills
    context.globalAlpha = fade * settled;
    const below = odd.y + ringRadius + gap;
    if (settled > 0)
        drawFinds(
            context,
            view.finds.map((find) => ({ slot: find.slot, text: `+${find.points}` })),
            odd.x,
            below + tagHeight > boardHeight - hudHeight ? odd.y - ringRadius - gap - tagHeight : below,
        );
    context.globalAlpha = 1;
};

export default {
    id: "oddOneOut",
    title: "Odd One Out",
    rule: "Click the shape that differs, the first three score",
    blurb: "Spot the shape that differs",
    track: "think",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        round: 0,
        field: null,
        found: [],
        claims: [],
        finds: [],
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        fastest: {},
        lockedUntil: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const field = game.field;
        if (!field || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        judge(game, field, now);
        // After 3 Finds, Everyone Present Finding It, Or 8 S
        const everyone = game.slots.every((slot) => game.away?.has(slot) || game.finds.some((find) => find.slot === slot));
        if (game.finds.length < placePoints.length && !everyone && now < field.until + claimWindow) return;
        game.endedAt = Math.round(now);
        game.nextAt = game.endedAt + revealFor;
    },

    click: (game, slot, message, now, effects) => {
        const field = game.field;
        if (!field || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.found.includes(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        if (seen < field.at || seen >= field.until || seen < (game.lockedUntil[slot] ?? -Infinity)) return;
        const index = field.spots.findIndex((other) => Math.hypot(message.x - other.x, message.y - other.y) < reach);
        if (index < 0) return;
        if (index === field.odd) {
            game.found.push(slot);
            game.claims.push({ slot, seen });
            effects.push({ kind: "sound", name: "hit", slot });
            return;
        }
        // A Wrong Shape Locks Clicks For 1 S
        game.lockedUntil[slot] = Math.round(seen + lockFor);
        effects.push({ kind: "sound", name: "miss", slot });
    },

    // Each Field Shows Only From Its Announcement, 150 Ms Ahead
    view: (game) => ({
        endsAt: null,
        round: game.round,
        field: game.field,
        found: game.found,
        finds: game.finds,
        endedAt: game.endedAt,
        points: game.points,
        locks: game.lockedUntil,
    }),

    // Nobody Follows A Rival To The Answer
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    draw: (context, view, page) => {
        drawRound(context, Math.max(view.round, 1), rounds);
        const you = page.you;
        if (view.field) drawField(context, view, view.field, page.now, you);
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you === undefined || !spot) return;
        // Every Pointer Hidden, Yours Drawn Here, Faded While Locked
        const left = (view.locks[you] ?? 0) - page.now;
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize, alpha: left > 0 ? alphas.faded : 1 }]);
        if (left > 0) drawProgressRing(context, spot.x, spot.y, pointerSize, 1 - left / lockFor, colours.textFaint);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Eagle Eye",
        lines: ["Spotted it at once", "Nothing hides from them"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: `${fastest}ms` }];
        }),
    }),
} satisfies MiniGame<OddOneOutGame, OddOneOutView>;

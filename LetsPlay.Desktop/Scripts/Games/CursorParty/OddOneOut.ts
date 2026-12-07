import type { Control, Effect, GameMessage, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { drawMarkers, drawShape } from "../Players.ts";
import { between, pick, shuffle, whole } from "../Random.ts";
import { boardHeight, boardWidth, colours, drawBoxes, drawText, ease, edge, fadeFor, gap, hudHeight, radii, sizes, tagHeight, textWidth } from "../Theme.ts";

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
export const revealFor = 1500;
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
const dimmed = 0.35;
const labelY = hudHeight + 40;
const pointerSize = 12;
const pointer: Control = { mode: "point" };
const shapes: Shape[] = ["circle", "square", "triangle", "diamond", "star", "hexagon", "plus", "ring"];

// Round Shapes Look The Same At Any Turn
const turnable: Shape[] = ["square", "triangle", "diamond", "star", "hexagon", "plus"];
const fieldColours = [colours.accent, colours.good, colours.warning, colours.text];

// Two Finite Numbers Or Nothing, A Page's Message Is Unchecked
const spotOf = (message: GameMessage): Point | null => {
    const { x, y } = message;
    return typeof x === "number" && typeof y === "number" && Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
};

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

// Who Found It, In Order, Under The Odd One
const drawFinds = (context: CanvasRenderingContext2D, finds: Find[], odd: Point) => {
    if (!finds.length) return;
    const padding = 16;
    const texts = finds.map((find) => `+${find.points}`);
    const widths = texts.map((text) => 28 + textWidth(context, text, sizes.label, 700));
    const width = padding * 2 + widths.reduce((sum, each) => sum + each + gap, -gap);
    // Above The Odd One When Below Would Reach The Pills
    const below = odd.y + shapeSize + 40;
    const y = below + tagHeight > boardHeight - hudHeight ? odd.y - shapeSize - 40 - tagHeight : below;
    const x = Math.min(Math.max(odd.x - width / 2, edge), boardWidth - edge - width);
    const lefts = widths.map((each, index) => x + padding + widths.slice(0, index).reduce((sum, earlier) => sum + earlier + gap, 0));
    drawBoxes(context, [{ x, y, width, height: tagHeight, radius: radii.pill }]);
    drawMarkers(
        context,
        finds.map((find, index) => ({ slot: find.slot, x: lefts[index] + 10, y: y + tagHeight / 2, size: 10 })),
    );
    texts.forEach((text, index) => drawText(context, text, lefts[index] + 28, y + tagHeight / 2, { size: sizes.label, weight: 700 }));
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
        drawShape(context, look.shape, 0, 0, shapeSize, field.colour, look.alpha * (index === field.odd ? 1 : 1 - (1 - dimmed) * settled));
        context.restore();
    });
    const odd = field.spots[field.odd];
    const mine = you !== undefined && view.found.includes(you);
    // Your Find Rings Green At Once, Everyone's At The Reveal
    context.globalAlpha = fade * (mine ? 1 : settled);
    context.beginPath();
    context.arc(odd.x, odd.y, shapeSize + 24, 0, Math.PI * 2);
    context.lineWidth = 5;
    context.strokeStyle = mine ? colours.good : colours.accent;
    context.stroke();
    context.globalAlpha = fade * settled;
    if (settled > 0) drawFinds(context, view.finds, odd);
    context.globalAlpha = 1;
};

export default {
    id: "oddOneOut",
    title: "Odd One Out",
    rule: "Click the shape that differs, the first three score",
    blurb: "Spot the shape that differs",
    noticeTop: labelY + 24,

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
        const spot = spotOf(message);
        if (!field || !spot || game.endedAt !== null || !game.slots.includes(slot) || game.found.includes(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - Math.min(Math.max(Number(message.lag) || 0, 0), claimWindow);
        if (seen < field.at || seen >= field.until || seen < (game.lockedUntil[slot] ?? -Infinity)) return;
        const index = field.spots.findIndex((other) => Math.hypot(spot.x - other.x, spot.y - other.y) < reach);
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
        drawText(context, `Round ${Math.max(view.round, 1)} Of ${rounds}`, boardWidth / 2, labelY, { size: sizes.body, weight: 700, colour: colours.textSoft, align: "center" });
        const you = page.you;
        if (view.field) drawField(context, view, view.field, page.now, you);
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you === undefined || !spot) return;
        // Every Pointer Hidden, Yours Drawn Here, Faded While Locked
        const left = (view.locks[you] ?? 0) - page.now;
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize, alpha: left > 0 ? dimmed : 1 }]);
        if (left <= 0) return;
        context.beginPath();
        context.arc(spot.x, spot.y, pointerSize + 6, -Math.PI / 2, -Math.PI / 2 + (1 - Math.min(1, left / lockFor)) * Math.PI * 2);
        context.lineWidth = 3;
        context.strokeStyle = colours.textFaint;
        context.stroke();
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    award: (game) => ({
        title: "Eagle Eye",
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: `${fastest} ms` }];
        }),
    }),
} satisfies MiniGame<OddOneOutGame, OddOneOutView>;

import type { Control, Effect, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { drawMarkers, drawShape } from "../Players.ts";
import { pick, shuffle } from "../Random.ts";
import type { Box } from "../Theme.ts";
import { alphas, belowRound, boardWidth, colours, countText, drawBoxes, drawFinds, drawRound, drawText, ease, fadeFor, gap, pointerSize, radii, revealFor, ringGap, shownFor, sizes, strokes, textWidth } from "../Theme.ts";

export type Task = "see" | "says";

// One Round: A Shape With A Word In It, And Which One To Click
export interface Field {
    round: number;
    task: Task;
    shape: Shape;
    word: Shape;
    pads: Shape[];
    at: number;
    until: number;
}

// An Answer Waiting Until Its Place Is Sure
interface Claim {
    slot: number;
    seen: number;
    right: boolean;
}

export interface Find {
    slot: number;
    points: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface WordTrapGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    field: Field | null;

    // Who Answered This Round, Right Or Wrong
    found: number[];
    out: number[];
    claims: Claim[];
    finds: Find[];
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: SomeSlots;
}

export interface WordTrapView {
    endsAt: null;
    round: number;
    field: Field | null;
    found: number[];
    out: number[];
    finds: Find[];
    endedAt: number | null;
    points: BySlot;
}

export const rounds = 10;
export const shapes: Shape[] = ["circle", "square", "triangle", "star"];
export const names: { [shape: string]: string } = { circle: "Circle", square: "Square", triangle: "Triangle", star: "Star" };

// The Word Names Another Shape Most Rounds, The First Three Ask What You See
export const trapShare = 0.75;
export const seeFirst = 3;
export const roundFor = 5000;
export { revealFor };
export const placePoints = [3, 2, 1];

// Fields Announced Ahead, So Pages Show Them With The Host
export const lead = 150;
export const claimWindow = 150;

// The First Field Waits Until The Go Has Gone
export const firstAfter = 600;

// Four Answer Pads In A Row Under The Shape
const padWidth = 260;
const padHeight = 150;
const padGap = gap * 2;
const padsLeft = (boardWidth - 4 * padWidth - 3 * padGap) / 2;
export const padTop = 740;
export const padBoxes: Box[] = shapes.map((_, index) => ({ x: padsLeft + index * (padWidth + padGap), y: padTop, width: padWidth, height: padHeight, radius: radii.panel }));

const taskY = 270;
const shapeY = 520;
const shapeSize = 140;
const iconSize = 26;
const pointer: Control = { mode: "point" };

export const answerOf = (field: Field): Shape => (field.task === "see" ? field.shape : field.word);

export const fieldOf = (random: Random, round: number, at: number): Field => {
    const shape = pick(random, shapes);
    const word = random() < trapShare ? pick(random, shapes.filter((other) => other !== shape)) : shape;
    const task = round <= seeFirst || random() < 0.5 ? "see" : "says";
    return { round, task, shape, word, pads: shuffle(random, shapes), at, until: at + roundFor };
};

// Made 150 Ms Before The Field Shows
const startRound = (game: WordTrapGame, effects: Effect[]) => {
    game.round += 1;
    const field = fieldOf(game.random, game.round, game.nextAt);
    game.field = field;
    game.found = [];
    game.out = [];
    game.claims = [];
    game.finds = [];
    game.endedAt = null;
    effects.push({ kind: "note", text: `Started Round ${game.round}, Click What ${field.task === "see" ? "You See" : "It Says"}, ${names[field.shape]} Reads ${names[field.word]}` });
};

// Earliest First, Each Place Final Once Nothing Earlier Can Arrive
const judge = (game: WordTrapGame, field: Field, now: number) => {
    game.claims.sort((first, second) => first.seen - second.seen);
    while (game.claims.length && now >= game.claims[0].seen + claimWindow) {
        const { slot, seen, right } = game.claims.shift()!;
        if (!right) continue;
        const time = Math.round(seen - field.at);
        game.fastest[slot] = Math.min(game.fastest[slot] ?? time, time);
        if (game.finds.length >= placePoints.length) continue;
        const points = placePoints[game.finds.length];
        game.finds.push({ slot, points });
        game.points[slot] += points;
    }
};

// The Task With Its Last Word Lit, So A Switch Is Hard To Miss
const drawTask = (context: CanvasRenderingContext2D, task: Task) => {
    const [start, key] = task === "see" ? ["Click what you ", "see"] : ["Click what it ", "says"];
    const style = { size: sizes.display, weight: 700 };
    const left = boardWidth / 2 - textWidth(context, start + key, style.size, style.weight) / 2;
    drawText(context, start, left, taskY, style);
    drawText(context, key, left + textWidth(context, start, style.size, style.weight), taskY, { ...style, colour: colours.accent });
};

const drawField = (context: CanvasRenderingContext2D, view: WordTrapView, field: Field, now: number, you: number | undefined) => {
    // Fades In As It Shows, Out Before The Next
    const fade = Math.min(ease((now - field.at) / fadeFor), view.endedAt === null ? 1 : ease((view.endedAt + revealFor - lead - now) / fadeFor));
    if (fade <= 0) return;
    const settled = view.endedAt === null ? 0 : ease((now - view.endedAt) / fadeFor);
    context.globalAlpha = fade;
    drawTask(context, field.task);
    // One Grey Shape, Its Word Low In A Triangle And High In A Star To Sit Inside
    drawShape(context, field.shape, boardWidth / 2, shapeY, shapeSize, colours.lifted);
    const wordY = shapeY + (field.shape === "triangle" ? shapeSize * 0.35 : field.shape === "star" ? -shapeSize * 0.06 : 0);
    drawText(context, names[field.word], boardWidth / 2, wordY, { size: sizes.heading, weight: 700, align: "center" });
    // Pads Dim For You Once A Wrong One Locked You Out
    const locked = you !== undefined && view.out.includes(you);
    context.globalAlpha = fade * (locked ? alphas.faded : 1);
    drawBoxes(context, padBoxes);
    field.pads.forEach((shape, index) => {
        const pad = padBoxes[index];
        drawShape(context, shape, pad.x + pad.width / 2, pad.y + 56, iconSize, colours.textSoft);
        drawText(context, names[shape], pad.x + pad.width / 2, pad.y + 112, { size: sizes.body, weight: 700, align: "center" });
    });
    // Your Right Pad Rings Green At Once, For Everyone At The Reveal
    const right = padBoxes[field.pads.indexOf(answerOf(field))];
    const mine = you !== undefined && view.found.includes(you);
    const found = ease(shownFor("wordTrap", mine ? field.round : null, now) / fadeFor);
    context.globalAlpha = fade * (mine ? found : settled);
    context.beginPath();
    context.roundRect(right.x - ringGap, right.y - ringGap, right.width + ringGap * 2, right.height + ringGap * 2, right.radius + ringGap);
    context.lineWidth = strokes.ring;
    context.strokeStyle = colours.good;
    context.stroke();
    // Who Found It In Order, Under The Ring
    context.globalAlpha = fade * settled;
    if (settled > 0)
        drawFinds(
            context,
            view.finds.map((find) => ({ slot: find.slot, text: `+${find.points}` })),
            right.x + right.width / 2,
            right.y + right.height + ringGap + gap,
        );
    context.globalAlpha = 1;
};

export default {
    id: "wordTrap",
    title: "Word Trap",
    rule: "Click what you see or what it says, the first three score",
    blurb: "Don't fall for the word",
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
        out: [],
        claims: [],
        finds: [],
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        fastest: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const field = game.field;
        if (!field || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        judge(game, field, now);
        // After 3 Right, Everyone Present Answered And Judged, Or 5 S
        const everyone = !game.claims.length && game.slots.every((slot) => game.away?.has(slot) || game.found.includes(slot) || game.out.includes(slot));
        if (game.finds.length < placePoints.length && !everyone && now < field.until + claimWindow) return;
        game.endedAt = Math.round(now);
        game.nextAt = game.endedAt + revealFor;
    },

    click: (game, slot, message, now, effects) => {
        const field = game.field;
        if (!field || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.found.includes(slot) || game.out.includes(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        if (seen < field.at || seen >= field.until) return;
        const index = padBoxes.findIndex((pad) => message.x >= pad.x && message.x <= pad.x + pad.width && message.y >= pad.y && message.y <= pad.y + pad.height);
        if (index < 0) return;
        // One Answer A Round, A Wrong One Locks You Out
        const right = field.pads[index] === answerOf(field);
        (right ? game.found : game.out).push(slot);
        game.claims.push({ slot, seen, right });
        effects.push({ kind: "sound", name: right ? "hit" : "miss", slot });
    },

    // Each Field Shows Only From Its Announcement, 150 Ms Ahead
    view: (game) => ({
        endsAt: null,
        round: game.round,
        field: game.field,
        found: game.found,
        out: game.out,
        finds: game.finds,
        endedAt: game.endedAt,
        points: game.points,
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
        // Every Pointer Hidden, Yours Drawn Here, Faded Once Locked Out
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize, alpha: view.endedAt === null && view.out.includes(you) ? alphas.faded : 1 }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Quick Wit",
        lines: ["Read it right, first", "The word never fooled them"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: `${fastest}ms` }];
        }),
    }),
} satisfies MiniGame<WordTrapGame, WordTrapView>;

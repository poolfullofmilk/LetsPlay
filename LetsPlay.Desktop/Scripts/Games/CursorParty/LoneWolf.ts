import type { Control, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { shuffle } from "../Random.ts";
import type { Box } from "../Theme.ts";
import { alpha, alphas, belowRound, boardWidth, colours, countText, drawBoxes, drawFinds, drawPop, drawRound, drawShadows, drawText, ease, fadeFor, gap, pointerSize, pressFor, ringGap, shownFor, sizes, strokes, tagHeight } from "../Theme.ts";

// One Round's Pads, Worth 1 Up To Their Count
export interface Prizes {
    round: number;
    at: number;
    until: number;
    values: number[];
}

interface Pick {
    slot: number;
    pad: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface LoneWolfGame extends MiniGameState {
    random: Random;
    pads: number;
    round: number;
    prizes: Prizes | null;
    picks: Pick[];
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    alone: BySlot;
}

export interface LoneWolfView {
    endsAt: null;
    round: number;
    prizes: Prizes | null;

    // Who Picked, In Order; Which Pad Only From The Reveal
    picked: number[];
    picks: BySlot | null;
    endedAt: number | null;
    points: BySlot;
}

// Only Your Own Pad, Before Anyone Else Sees It
export interface LoneWolfSecret {
    pick: number | null;
}

export const rounds = 8;
export const pickFor = 5000;
export const showFor = 2000;
export const lastFactor = 2;

// Rounds Announced Ahead, So Pages Show Them With The Host
export const lead = 150;
export const grace = 150;

// The First Round Waits Until The Go Has Gone
export const firstAfter = 600;

// Pads In A Centred Row, Midway Down The Board
export const padRadius = 90;
export const padSpacing = 240;
export const rowY = 560;
export const reach = 16;
const doubleY = rowY - padRadius - 64;
const pointer: Control = { mode: "point" };

// 3 Pads For 2 Or 3 Players, Up To 7
export const padCountOf = (players: number): number => (players <= 3 ? 3 : players <= 5 ? 4 : players === 6 ? 5 : players <= 8 ? 6 : 7);

export const padX = (pads: number, pad: number): number => boardWidth / 2 + (pad - (pads - 1) / 2) * padSpacing;

export const padAt = (pads: number, spot: Point): number => [...Array(pads).keys()].find((pad) => Math.hypot(spot.x - padX(pads, pad), spot.y - rowY) <= padRadius + reach) ?? -1;

// Values Drawn Afresh Each Round, Doubled In The Last
export const prizesOf = (random: Random, round: number, pads: number, at: number): Prizes => ({
    round,
    at,
    until: at + pickFor,
    values: shuffle(
        random,
        [...Array(pads).keys()].map((index) => index + 1),
    ).map((value) => (round === rounds ? value * lastFactor : value)),
});

// Made 150 Ms Before The Pads Show
const startRound = (game: LoneWolfGame, effects: Effect[]) => {
    game.round += 1;
    game.prizes = prizesOf(game.random, game.round, game.pads, game.nextAt);
    game.picks = [];
    game.endedAt = null;
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${game.pads} Pads` });
};

// A Lone Pick Pays Its Value, A Shared Pad Nobody
const settle = (game: LoneWolfGame, prizes: Prizes, now: number, effects: Effect[]) => {
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + showFor;
    let alone = 0;
    for (const pick of game.picks) {
        if (game.picks.filter((other) => other.pad === pick.pad).length > 1) {
            effects.push({ kind: "sound", name: "miss", slot: pick.slot });
            continue;
        }
        alone += 1;
        game.points[pick.slot] = (game.points[pick.slot] ?? 0) + prizes.values[pick.pad];
        game.alone[pick.slot] = (game.alone[pick.slot] ?? 0) + 1;
        effects.push({ kind: "sound", name: "coin", slot: pick.slot });
    }
    effects.push({ kind: "note", text: `Settled Round ${prizes.round}, ${alone} Alone, ${game.picks.length - alone} Shared` });
};

const isSecret = (value: unknown): value is LoneWolfSecret => typeof value === "object" && value !== null && "pick" in value && (value.pick === null || typeof value.pick === "number");

const ringPad = (context: CanvasRenderingContext2D, x: number, colour: string, strength: number) => {
    if (strength <= 0) return;
    const base = context.globalAlpha;
    context.globalAlpha = base * strength;
    context.beginPath();
    context.arc(x, rowY, padRadius + ringGap, 0, Math.PI * 2);
    context.lineWidth = strokes.ring;
    context.strokeStyle = colour;
    context.stroke();
    context.globalAlpha = base;
};

const drawPads = (context: CanvasRenderingContext2D, view: LoneWolfView, prizes: Prizes, now: number, you: number | undefined, spot: Point | undefined, secret: unknown) => {
    // Fades In As It Shows, Out Before The Next
    const fade = Math.min(ease((now - prizes.at) / fadeFor), view.endedAt === null ? 1 : ease((view.endedAt + showFor - lead - now) / fadeFor));
    if (fade <= 0) return;
    const pads = prizes.values.length;
    const picks = view.picks;
    const settled = view.endedAt === null ? 0 : ease((now - view.endedAt) / fadeFor);
    const pickers = prizes.values.map((value, pad) => (picks ? Object.keys(picks).map(Number).filter((slot) => picks[slot] === pad) : []));
    const boxes: Box[] = prizes.values.map((value, pad) => ({
        x: padX(pads, pad) - padRadius,
        y: rowY - padRadius,
        width: padRadius * 2,
        height: padRadius * 2,
        radius: padRadius,
        tint: pickers[pad].length === 1 ? alpha(colours.good, alphas.tint * settled) : pickers[pad].length > 1 ? alpha(colours.danger, alphas.tint * settled) : null,
    }));
    // Unpicked Pads Fade At The Reveal, Every Shadow First
    const strengthOf = (pad: number) => fade * (picks && !pickers[pad].length ? 1 - (1 - alphas.faded) * settled : 1);
    boxes.forEach((box, pad) => {
        context.globalAlpha = strengthOf(pad);
        drawShadows(context, [box]);
    });
    boxes.forEach((box, pad) => {
        context.globalAlpha = strengthOf(pad);
        drawBoxes(context, [box], { depth: null });
        drawText(context, String(prizes.values[pad]), box.x + padRadius, rowY + 4, { size: sizes.display, weight: 700, align: "center" });
    });
    context.globalAlpha = fade;
    if (prizes.round === rounds) drawText(context, "Double", boardWidth / 2, doubleY, { size: sizes.body, weight: 700, colour: colours.accent, align: "center" });
    // Your Pick Rings At Once, Your Hover Faintly Before
    const own = you === undefined ? null : picks ? (picks[you] ?? null) : isSecret(secret) ? secret.pick : null;
    const open = view.endedAt === null && now >= prizes.at && now < prizes.until;
    const hovered = open && own === null && spot ? padAt(pads, spot) : -1;
    const hover = ease(shownFor("loneWolfHover", hovered >= 0 ? hovered : null, now) / pressFor);
    const picked = ease(shownFor("loneWolfPick", own === null ? null : `${prizes.round} ${own}`, now) / fadeFor);
    if (hovered >= 0) ringPad(context, padX(pads, hovered), colours.textFaint, hover);
    if (own !== null) ringPad(context, padX(pads, own), colours.accent, picked);
    // Who Picked Each Pad, Lone Picks Rising As Points
    const ended = view.endedAt;
    if (ended !== null && settled > 0) {
        context.globalAlpha = fade * settled;
        pickers.forEach((slots, pad) => {
            const x = padX(pads, pad);
            const lone = slots.length === 1;
            drawFinds(
                context,
                slots.map((slot) => ({ slot })),
                x,
                rowY + padRadius + gap,
                lone ? colours.goodTonal : colours.dangerTonal,
            );
            if (slots.length > 1) drawText(context, "Shared", x, rowY + padRadius + gap * 2 + tagHeight + sizes.label / 2, { size: sizes.label, weight: 700, colour: colours.danger, align: "center" });
        });
        context.globalAlpha = fade;
        pickers.forEach((slots, pad) => {
            if (slots.length === 1) drawPop(context, `+${prizes.values[pad]}`, padX(pads, pad), rowY - padRadius - gap, now - ended, lookOf(slots[0]).colour);
        });
    }
    context.globalAlpha = 1;
};

export default {
    id: "loneWolf",
    title: "Lone Wolf",
    rule: "Pick a prize nobody else picks, a shared prize pays nobody",
    blurb: "Take the prize nobody else wants",
    track: "think",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        pads: padCountOf(slots.length),
        round: 0,
        prizes: null,
        picks: [],
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        alone: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        const prizes = game.prizes;
        if (!prizes || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        // Everyone Present Picked, Or 5 S Plus The Wait
        const everyone = now >= prizes.at && game.slots.every((slot) => game.away?.has(slot) || game.picks.some((pick) => pick.slot === slot));
        if (!everyone && now < prizes.until + grace) return;
        settle(game, prizes, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const prizes = game.prizes;
        if (!prizes || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.picks.some((pick) => pick.slot === slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        if (seen < prizes.at || seen >= prizes.until) return;
        const pad = padAt(game.pads, message);
        if (pad < 0) return;
        game.picks.push({ slot, pad });
        effects.push({ kind: "sound", name: "tick", slot });
    },

    // Rounds Show From Their Announcement, Picks From The Reveal
    view: (game) => ({
        endsAt: null,
        round: game.round,
        prizes: game.prizes,
        picked: game.picks.map((pick) => pick.slot),
        picks: game.endedAt === null ? null : Object.fromEntries(game.picks.map((pick) => [pick.slot, pick.pad])),
        endedAt: game.endedAt,
        points: game.points,
    }),

    secret: (game, slot): LoneWolfSecret => ({ pick: game.picks.find((pick) => pick.slot === slot)?.pad ?? null }),

    // Nobody Follows A Rival To A Pad
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    draw: (context, view, page) => {
        drawRound(context, Math.max(view.round, 1), rounds);
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        const prizes = view.prizes;
        // Who Has Picked, So Everyone Sees Who Is Still Thinking
        if (prizes && view.endedAt === null && page.now >= prizes.at && view.picked.length)
            drawFinds(
                context,
                view.picked.map((slot) => ({ slot })),
                boardWidth / 2,
                belowRound,
            );
        if (prizes) drawPads(context, view, prizes, page.now, you, spot, page.secret);
        // Every Pointer Hidden, Yours Drawn Here
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Mind Reader",
        lines: ["Always found the empty spot", "Zigged when everyone zagged"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.alone[slot] ?? 0) >= 2).map((slot) => ({ slot, value: game.alone[slot], text: `${game.alone[slot]} Alone` })),
    }),
} satisfies MiniGame<LoneWolfGame, LoneWolfView>;

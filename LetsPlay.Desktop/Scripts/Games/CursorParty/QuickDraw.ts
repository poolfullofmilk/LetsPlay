import type { Control, Effect, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { between } from "../Random.ts";
import { boardWidth, colours, depths, drawBoxes, drawText, ease, fadeFor, fitText, gap, radii, sizes } from "../Theme.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// One Round At A Time, Its Signal Hidden Until Announced
export interface QuickDrawGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    roundStart: number;
    signalAt: number;
    announced: boolean;
    endedAt: number | null;
    nextAt: number;
    reactions: BySlot;
    early: number[];
    totals: BySlot;
    best: { [slot: number]: number | undefined };
}

export interface QuickDrawView {
    endsAt: null;
    round: number;
    roundStart: number;
    signalAt: number | null;
    endedAt: number | null;
    reactions: BySlot;
    early: number[];
    totals: BySlot;
}

export const rounds = 8;
export const waitFrom = 1500;
export const waitTo = 4500;

// Announced Ahead, So Every Page Shows It At Once
export const signalLead = 200;
export const clickFor = 1500;
// Quicker Than This After The Signal Is A Guess
export const guessUnder = 100;
export const grace = 150;
export const resultFor = 1500;
const pointsByPlace = [3, 2, 1];
const pointer: Control = { mode: "point" };

// The Lamp Sits Under The Countdown, Cards Below It
const middle = boardWidth / 2;
const lampY = 540;
const lampRadius = 150;
const roundY = 330;
const cardsY = 740;
const cardWidth = 200;
const cardHeight = 128;

// A Hidden Wait, 1.5 To 4.5 S
const roundFrom = (random: Random, now: number) => ({ roundStart: now, signalAt: Math.round(now + between(random, waitFrom, waitTo)), announced: false, endedAt: null, reactions: {}, early: [] });

// The Fastest Three Score 3, 2 And 1, Ties Share
export const pointsOf = (reactions: BySlot, slot: number) => pointsByPlace[Object.values(reactions).filter((other) => other < reactions[slot]).length] ?? 0;

const settle = (game: QuickDrawGame, now: number, effects: Effect[]) => {
    for (const slot of Object.keys(game.reactions).map(Number)) {
        game.totals[slot] += pointsOf(game.reactions, slot);
        game.best[slot] = Math.min(game.best[slot] ?? Infinity, game.reactions[slot]);
    }
    game.endedAt = now;
    game.nextAt = now + resultFor;
    const quickest = Math.min(...Object.values(game.reactions));
    effects.push({ kind: "note", text: `Finished Round ${game.round} Of ${rounds}, ${Number.isFinite(quickest) ? `Fastest ${quickest} ms` : "Nobody Reacted"}` });
};

// The Lamp's Words For You, Before And After The Signal
const lampTexts = (view: QuickDrawView, you?: number) => {
    if (you === undefined) return ["Wait", "Click"];
    if (view.early.includes(you)) return ["Too Soon", "Too Soon"];
    if (you in view.reactions) return ["Wait", `${view.reactions[you]} ms`];
    return ["Wait", view.endedAt !== null && you in view.totals ? "Too Slow" : "Click"];
};

export default {
    id: "quickDraw",
    title: "Quick Draw",
    rule: "Click the moment the light turns green, too soon sits the round out",
    blurb: "Click first when it turns green",

    start: (slots, random, goAt) => ({ random, slots, goAt, round: 1, ...roundFrom(random, goAt), nextAt: goAt, totals: Object.fromEntries(slots.map((slot) => [slot, 0])), best: {} }),

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt) Object.assign(game, { round: game.round + 1, ...roundFrom(game.random, now) });
            return;
        }
        if (!game.announced && now >= game.signalAt - signalLead) {
            game.announced = true;
            effects.push({ kind: "sound", name: "signal", at: game.signalAt });
        }
        // Clicks Still On Their Way Get 150 Ms
        // Away Players Never Hold A Round Up
        const everyone = game.slots.every((slot) => game.away?.has(slot) || slot in game.reactions || game.early.includes(slot));
        if (now >= game.signalAt && (everyone || now >= game.signalAt + clickFor + grace)) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        if (game.endedAt !== null || !game.slots.includes(slot) || slot in game.reactions || game.early.includes(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        // Clicks Before The Round Meant The Previous Screen
        const at = now - Math.min(Math.max(Number(message.lag) || 0, 0), grace);
        if (at < game.roundStart) return;
        if (at < game.signalAt + guessUnder) {
            game.early.push(slot);
            effects.push({ kind: "sound", name: "miss", slot });
            return;
        }
        const reaction = Math.round(at - game.signalAt);
        if (reaction > clickFor) return;
        game.reactions[slot] = reaction;
        effects.push({ kind: "sound", name: "hit", slot });
    },

    // The Signal Moment Shows Only Once Announced
    view: (game) => ({
        endsAt: null,
        round: game.round,
        roundStart: game.roundStart,
        signalAt: game.announced ? game.signalAt : null,
        endedAt: game.endedAt,
        reactions: game.reactions,
        early: game.early,
        totals: game.totals,
    }),

    control: () => pointer,

    draw: (context, view, page) => {
        drawText(context, `Round ${view.round} Of ${rounds}`, middle, roundY, { size: sizes.title, weight: 700, colour: colours.textSoft, align: "center" });
        // The Lamp Turns Green On Every Page At Once
        const lit = view.signalAt === null ? 0 : ease((page.now - view.signalAt) / fadeFor);
        drawBoxes(context, [{ x: middle - lampRadius, y: lampY - lampRadius, width: lampRadius * 2, height: lampRadius * 2, radius: lampRadius }], { depth: depths.panel });
        if (lit > 0) {
            context.globalAlpha = lit;
            context.beginPath();
            context.arc(middle, lampY, lampRadius, 0, Math.PI * 2);
            context.fillStyle = colours.good;
            context.fill();
        }
        const [before, after] = lampTexts(view, page.you);
        for (const [text, alpha, colour] of [
            [before, 1 - lit, page.you !== undefined && view.early.includes(page.you) ? colours.danger : colours.textSoft],
            [after, lit, colours.chrome],
        ] as const) {
            if (alpha <= 0) continue;
            context.globalAlpha = alpha;
            drawText(context, text, middle, lampY, { size: text.length > 5 ? sizes.heading : sizes.display, weight: 700, colour, align: "center" });
        }
        context.globalAlpha = 1;
        // Results As Cards After The Round, Fastest First
        if (view.endedAt === null) return;
        context.globalAlpha = ease((page.now - view.endedAt) / fadeFor);
        const slots = [...Object.keys(view.reactions).map(Number).sort((first, second) => view.reactions[first] - view.reactions[second]), ...view.early];
        const scored = (slot: number) => (view.endedAt !== null && slot in view.reactions ? pointsOf(view.reactions, slot) : 0);
        const boxes = slots.map((slot, place) => ({ x: middle + (place - (slots.length - 1) / 2) * (cardWidth + gap) - cardWidth / 2, y: cardsY, width: cardWidth, height: cardHeight, radius: radii.panel, tint: scored(slot) ? colours.goodTonal : null }));
        drawBoxes(context, boxes);
        drawMarkers(
            context,
            slots.map((slot, place) => ({ slot, x: boxes[place].x + cardWidth / 2, y: cardsY + 36, size: 14 })),
        );
        slots.forEach((slot, place) => {
            const x = boxes[place].x + cardWidth / 2;
            const name = page.players?.find((player) => player.slot === slot)?.name ?? "";
            drawText(context, fitText(context, name, cardWidth - 32, sizes.label, 500), x, cardsY + 76, { size: sizes.label, weight: 500, colour: colours.textSoft, align: "center" });
            const reacted = slot in view.reactions;
            const text = !reacted ? "Too Soon" : scored(slot) ? `${view.reactions[slot]} ms +${scored(slot)}` : `${view.reactions[slot]} ms`;
            drawText(context, text, x, cardsY + 108, { size: sizes.title, weight: 700, colour: !reacted ? colours.danger : scored(slot) ? colours.good : colours.text, align: "center" });
        });
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.totals[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.totals[slot] })),

    award: (game) => ({
        title: "Lightning",
        lowest: true,
        entries: game.slots.filter((slot) => game.best[slot] !== undefined).map((slot) => ({ slot, value: game.best[slot]!, text: `${game.best[slot]} ms` })),
    }),
} satisfies MiniGame<QuickDrawGame, QuickDrawView>;

import type { Control, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { belowRound, colours, drawBoxes, drawResultCards, drawRound, drawText, ease, fadeFor, gap, markers, pillHeight, revealFor, shownFor, sizes } from "../Theme.ts";

// The Last Bank Gets Its Bonus When The Round Settles
export interface Bank {
    slot: number;
    at: number;
    amount: number;
    bonus?: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// Rounds Not A Clock, Round Fields Unset Before The First
export interface CashOutGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    roundStart: number | null;
    crashAt: number | null;
    shown: boolean;
    banks: Bank[];
    endedAt: number | null;
    nextAt: number;
    totals: BySlot;
    biggest: BySlot;
}

export interface CashOutView {
    endsAt: null;
    round: number;
    roundStart: number | null;
    crashAt: number | null;
    endedAt: number | null;
    banks: { slot: number; at: number; amount: number; bonus: number }[];
    totals: BySlot;
}

export const rounds = 8;
export const safeFor = 2000;
export const meanWait = 4000;
export const growth = Math.exp(1000 / meanWait);
export const startPot = 100;
export const ceiling = 1000;
// 9.2 S From The Floor To The Ceiling
export const ceilingFor = meanWait * Math.log(ceiling / startPot);
// Rounds And Crashes Reach Every Page Before They Happen, So The Number Never Runs Past A Crash
// A Modified Client Learns A Crash 200 Ms Early, About What The 150 Ms Grace Already Gives
export const lead = 200;
export const grace = 150;
export const bonus = 0.5;
export const resultFor = revealFor;
const pointer: Control = { mode: "point" };

// The Gauge Between A Notice And The Cards, The Pot And Its Note Beside Its Middle
const gaugeX = 720;
const gaugeTop = belowRound + pillHeight + gap;
const gaugeBottom = 680;
const gaugeWidth = 56;
const potX = 1080;
const potY = 400;
const noteY = 496;

export const potAt = (roundStart: number, time: number) => startPot * growth ** (Math.max(0, time - roundStart) / 1000);

// Safe For 2 S, Then The Same Chance Every Moment, At The Ceiling At The Latest
const startRound = (game: CashOutGame, now: number) => {
    game.round += 1;
    game.roundStart = now + lead;
    game.crashAt = game.roundStart + Math.min(safeFor - Math.log(1 - game.random()) * meanWait, ceilingFor);
    game.shown = false;
    game.banks = [];
    game.endedAt = null;
};

// The Last Bank Before The Crash Gets Half Again
const settle = (game: CashOutGame, now: number) => {
    const last = game.banks.reduce<Bank | null>((latest, bank) => (!latest || bank.at >= latest.at ? bank : latest), null);
    if (last) last.bonus = Math.round(last.amount * bonus);
    for (const bank of game.banks) {
        const amount = bank.amount + (bank.bonus ?? 0);
        game.totals[bank.slot] += amount;
        game.biggest[bank.slot] = Math.max(game.biggest[bank.slot], amount);
    }
    game.endedAt = now;
    game.nextAt = now + resultFor;
};

export default {
    id: "cashOut",
    title: "Cash Out",
    rule: "Click to bank before it crashes, last bank gets +50%",
    blurb: "Bank before the crash",
    track: "tense",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        round: 0,
        roundStart: null,
        crashAt: null,
        shown: false,
        banks: [],
        endedAt: null,
        nextAt: goAt,
        totals: Object.fromEntries(slots.map((slot) => [slot, 0])),
        biggest: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.round > 0 && game.endedAt === null) {
            if (!game.shown && now >= game.crashAt! - lead) {
                game.shown = true;
                effects.push({ kind: "sound", name: "crash", at: game.crashAt! });
            }
            // Banks Still On Their Way Get 150 Ms
            // Away Players Never Hold A Round Up, A Shown Crash Plays Out
            const everyone = game.slots.every((slot) => game.away?.has(slot) || game.banks.some((bank) => bank.slot === slot));
            if ((everyone && !game.shown) || now >= game.crashAt! + grace) settle(game, now);
            return;
        }
        if (game.round < rounds && now >= game.nextAt) startRound(game, now);
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || game.round === 0 || game.endedAt !== null || !game.slots.includes(slot) || game.banks.some((bank) => bank.slot === slot)) return;
        // A Bank Counts At Its Arrival Minus That Player's Lag
        // Clicks Before The Round Meant The Previous Screen, Bank Nothing
        const at = now - message.lag;
        if (at < game.roundStart! || at >= game.crashAt!) return;
        game.banks.push({ slot, at, amount: Math.round(potAt(game.roundStart!, at)) });
        effects.push({ kind: "sound", name: "bank", slot });
    },

    // The Crash Moment Shows 200 Ms Before It Happens
    view: (game) => ({
        endsAt: null,
        round: game.round,
        roundStart: game.roundStart,
        crashAt: game.shown ? game.crashAt : null,
        endedAt: game.endedAt,
        banks: game.banks.map((bank) => ({ slot: bank.slot, at: Math.round(bank.at), amount: bank.amount, bonus: bank.bonus ?? 0 })),
        totals: game.totals,
    }),

    control: () => pointer,

    draw: (context, view, page) => {
        const from = view.roundStart ?? page.now;
        const until = Math.max(from, Math.min(page.now, view.crashAt ?? Infinity, view.endedAt ?? Infinity));
        const pot = Math.round(potAt(from, until));
        const crashed = view.crashAt !== null && page.now >= view.crashAt;
        const mine = view.endedAt === null ? view.banks.find((bank) => bank.slot === page.you) : undefined;
        const steady = view.round === 0 ? colours.textSoft : colours.accent;
        const tone = view.round === 0 ? steady : crashed ? colours.danger : view.endedAt !== null ? colours.good : steady;
        // The Crash And The End Fade Their Colour In Over The Light Blue
        const toned = tone === steady ? 0 : ease((page.now - (crashed ? view.crashAt! : view.endedAt!)) / fadeFor);
        drawRound(context, Math.max(view.round, 1), rounds);

        // The Gauge Rises At A Steady Pace From The Floor To The Ceiling
        const inner = gaugeWidth - 12;
        const travel = gaugeBottom - gaugeTop - 12 - inner;
        const levelOf = (share: number) => gaugeBottom - gaugeWidth / 2 - travel * Math.min(1, Math.max(0, share));
        drawBoxes(context, [{ x: gaugeX - gaugeWidth / 2, y: gaugeTop, width: gaugeWidth, height: gaugeBottom - gaugeTop, radius: gaugeWidth / 2 }]);
        const level = levelOf((until - from) / ceilingFor);
        context.beginPath();
        context.roundRect(gaugeX - inner / 2, level - inner / 2, inner, gaugeBottom - 6 - level + inner / 2, inner / 2);
        for (const [colour, strength] of [
            [steady, 1],
            [tone, toned],
        ] as const) {
            context.globalAlpha = strength;
            context.fillStyle = colour;
            context.fill();
        }
        context.globalAlpha = 1;
        const side = gaugeX - gaugeWidth / 2 - gap;
        drawText(context, String(ceiling), side, levelOf(1), { size: sizes.title, weight: 700, colour: colours.textSoft, align: "right" });
        drawText(context, String(startPot), side, levelOf(0), { size: sizes.title, weight: 700, colour: colours.textSoft, align: "right" });
        // Banks Close Together Sit Side By Side
        const marks: { slot: number; x: number; y: number; size: number }[] = [];
        for (const bank of view.banks) {
            const y = levelOf(Math.log(bank.amount / startPot) / Math.log(ceiling / startPot));
            marks.push({ slot: bank.slot, x: gaugeX + gaugeWidth / 2 + gap + markers.card + marks.filter((mark) => Math.abs(mark.y - y) < 28).length * 32, y, size: markers.card });
        }
        drawMarkers(context, marks);

        drawText(context, String(pot), potX, potY, { size: sizes.huge, weight: 700, colour: colours.text, align: "center" });
        if (crashed) {
            context.globalAlpha = toned;
            drawText(context, String(pot), potX, potY, { size: sizes.huge, weight: 700, colour: colours.danger, align: "center" });
        }
        // The Note Fades In Each Time It Changes
        const note = crashed ? "Crashed" : view.endedAt !== null ? "Everyone Banked" : mine ? `Banked ${mine.amount}` : "Click to bank";
        context.globalAlpha = ease(shownFor("cashOutNote", note, page.now) / fadeFor);
        drawText(context, note, potX, noteY, { size: sizes.heading, weight: 700, colour: mine ? colours.good : tone, align: "center" });
        context.globalAlpha = 1;

        // Banks As Cards In A Row, Each Fading In, The Bonus Green
        drawResultCards(
            context,
            view.banks.map((bank) => ({ slot: bank.slot, value: bank.bonus ? `${bank.amount} +${bank.bonus}` : String(bank.amount), colour: bank.bonus ? colours.good : colours.text, scored: bank.bonus > 0, since: bank.at })),
            page,
        );
    },

    scoreOf: (view, slot) => String(view.totals[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.totals[slot] })),

    resultOf: (game, slot) => `${game.totals[slot]} Banked`,

    award: (game) => ({
        title: "Daredevil",
        lines: ["Banked at the very last moment", "Nerves of steel"],
        lowest: false,
        entries: game.slots.filter((slot) => game.biggest[slot] > 0).map((slot) => ({ slot, value: game.biggest[slot], text: String(game.biggest[slot]) })),
    }),
} satisfies MiniGame<CashOutGame, CashOutView>;

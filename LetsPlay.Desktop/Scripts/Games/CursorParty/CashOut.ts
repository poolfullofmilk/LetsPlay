import type { Control, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { colours, drawBoxes, drawText, fitText, gap, radii, sizes } from "../Theme.ts";

// The Last Bank Of A Round Gets Its Bonus When The Round Settles
export interface Bank {
    slot: number;
    at: number;
    amount: number;
    bonus?: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// Rounds, Not A Clock: No endsAt Here, And Nothing Of A Round Before The First One Starts
export interface CashOutGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    roundStart: number | null;
    crashAt: number | null;
    crashed: boolean;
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
    crashedAt: number | null;
    endedAt: number | null;
    banks: { slot: number; amount: number; bonus: number }[];
    totals: BySlot;
}

export const rounds = 5;
export const safeFor = 2000;
export const meanWait = 4000;
export const growth = Math.exp(1000 / meanWait);
export const startPot = 100;
export const grace = 150;
export const bonus = 0.5;
export const resultFor = 2000;
const pointer: Control = { mode: "point" };

export const potAt = (roundStart: number, time: number) => startPot * growth ** (Math.max(0, time - roundStart) / 1000);

// Safe For 2 S, Then The Same Chance Every Moment
const startRound = (game: CashOutGame, now: number) => {
    game.round += 1;
    game.roundStart = now;
    game.crashAt = now + safeFor - Math.log(1 - game.random()) * meanWait;
    game.crashed = false;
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
    rule: "Click To Bank Before It Crashes, Last Bank Gets +50%",
    blurb: "Bank Before The Crash",
    warmUp: 3000,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        round: 0,
        roundStart: null,
        crashAt: null,
        crashed: false,
        banks: [],
        endedAt: null,
        nextAt: goAt,
        totals: Object.fromEntries(slots.map((slot) => [slot, 0])),
        biggest: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.round > 0 && game.endedAt === null) {
            if (!game.crashed && now >= game.crashAt!) {
                game.crashed = true;
                effects.push({ kind: "sound", name: "crash" });
            }
            // Banks Still On Their Way Get 150 Ms
            // Away Players Never Hold A Round Up
            const everyone = game.slots.every((slot) => game.away?.has(slot) || game.banks.some((bank) => bank.slot === slot));
            if (everyone || now >= game.crashAt! + grace) settle(game, now);
            return;
        }
        if (game.round < rounds && now >= game.nextAt) startRound(game, now);
    },

    click: (game, slot, message, now, effects) => {
        if (game.round === 0 || game.endedAt !== null || !game.slots.includes(slot) || game.banks.some((bank) => bank.slot === slot)) return;
        // A Bank Counts At Its Arrival Minus That Player's Lag
        // A Click Made Before The Round Began Banks Nothing, It Was Meant For The Screen Before
        const at = now - Math.min(Math.max(Number(message.lag) || 0, 0), grace);
        if (at < game.roundStart! || at >= game.crashAt!) return;
        game.banks.push({ slot, at, amount: Math.round(potAt(game.roundStart!, at)) });
        effects.push({ kind: "sound", name: "bank", slot });
    },

    // The Crash Moment Shows Only Once It Happened
    view: (game) => ({
        endsAt: null,
        round: game.round,
        roundStart: game.roundStart,
        crashedAt: game.crashed ? game.crashAt : null,
        endedAt: game.endedAt,
        banks: game.banks.map((bank) => ({ slot: bank.slot, amount: bank.amount, bonus: bank.bonus ?? 0 })),
        totals: game.totals,
    }),

    control: () => pointer,

    draw: (context, view, page) => {
        const middle = 960;
        if (view.round === 0) {
            drawText(context, `Round 1 Of ${rounds}`, middle, 440, { size: sizes.heading, weight: 700, colour: colours.textSoft, align: "center" });
            drawText(context, "Click Anywhere To Bank", middle, 512, { size: sizes.title, colour: colours.textSoft, align: "center" });
            return;
        }
        const stopped = view.crashedAt ?? view.endedAt;
        const pot = Math.round(potAt(view.roundStart!, stopped === null ? page.now : Math.min(page.now, stopped)));
        const crashed = view.crashedAt !== null && page.now >= view.crashedAt;
        drawText(context, `Round ${view.round} Of ${rounds}`, middle, 216, { size: sizes.title, weight: 700, colour: colours.textSoft, align: "center" });
        drawText(context, String(pot), middle, 416, { size: 192, weight: 700, colour: crashed ? colours.danger : colours.text, align: "center" });
        const note = crashed ? "Crashed" : view.endedAt !== null ? "Everyone Banked" : "Click To Bank";
        drawText(context, note, middle, 560, { size: sizes.heading, weight: 700, colour: crashed ? colours.danger : view.endedAt !== null ? colours.good : colours.accent, align: "center" });
        // Banks As Cards In A Row, The Bonus Green
        const width = 200;
        const height = 128;
        const boxes = view.banks.map((bank, place) => ({ x: middle + (place - (view.banks.length - 1) / 2) * (width + gap) - width / 2, y: 640, width, height, radius: radii.panel, tint: bank.bonus ? colours.goodTonal : null }));
        drawBoxes(context, boxes);
        drawMarkers(
            context,
            view.banks.map((bank, place) => ({ slot: bank.slot, x: boxes[place].x + width / 2, y: 676, size: 14 })),
        );
        view.banks.forEach((bank, place) => {
            const x = boxes[place].x + width / 2;
            const name = page.players?.find((player) => player.slot === bank.slot)?.name ?? "";
            drawText(context, fitText(context, name, width - 32, sizes.label, 500), x, 716, { size: sizes.label, weight: 500, colour: colours.textSoft, align: "center" });
            drawText(context, bank.bonus ? `${bank.amount} +${bank.bonus}` : String(bank.amount), x, 748, { size: sizes.title, weight: 700, colour: bank.bonus ? colours.good : colours.text, align: "center" });
        });
    },

    scoreOf: (view, slot) => String(view.totals[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.totals[slot] })),

    award: (game) => ({
        title: "Daredevil",
        lowest: false,
        entries: game.slots.filter((slot) => game.biggest[slot] > 0).map((slot) => ({ slot, value: game.biggest[slot], text: String(game.biggest[slot]) })),
    }),
} satisfies MiniGame<CashOutGame, CashOutView>;

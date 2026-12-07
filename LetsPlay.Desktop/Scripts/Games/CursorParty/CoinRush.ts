import type { Effect, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between } from "../Random.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import { boardHeight, boardWidth, colours, drawShadows, drawText, ease, fadeFor, hudHeight, sizes } from "../Theme.ts";

// Size, Worth And Life Of Each Kind
export const kinds = {
    silver: { radius: 18, points: 1, life: 12000 },
    gold: { radius: 22, points: 3, life: 4000 },
};

export type CoinKind = keyof typeof kinds;

export interface Coin extends Point {
    id: number;
    kind: CoinKind;
    born: number;
    ends: number;

    // Knocked Loose, It Flies Out From Here First
    from?: Point;
    takenBy?: number;
    takenAt?: number;
}

export type CoinView = Omit<Coin, "id">;

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface CoinRushGame extends MiniGameState {
    endsAt: number;
    random: Random;
    goAt: number;
    starts: { [slot: number]: Point };
    nextAt: number;
    nextId: number;
    coins: Coin[];
    held: BySlot;

    // Coins Each Player Knocked Loose, For Pickpocket
    loosened: BySlot;
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };
}

export interface CoinRushView {
    endsAt: number;
    starts: { [slot: number]: Point };

    // Keyed By Id, So A Patch Carries Only What Changed
    coins: { [id: string]: CoinView };
    held: BySlot;
}

export const length = 45000;
export const goldShare = 0.1;

// 2 A Second, Plus Half Per Player Over 2
export const baseRate = 2;
export const perPlayer = 0.5;
export const most = 30;

// Announced Ahead So Pages Show Them With The Host
export const spawnLead = 150;
export const fadeOutFor = 1000;

// A Dash Hit Knocks A Fifth Loose, 1 To 5
export const dropShare = 0.2;
export const dropMost = 5;
export const scatter: [number, number] = [80, 140];

// Loose Coins Fly Out This Long, Then Anyone Takes Them
export const flyFor = 400;
const spotTries = 8;
const popFor = 600;

export const rateOf = (present: number) => baseRate + perPlayer * Math.max(0, present - 2);

export const coinsText = (count: number) => (count === 1 ? "1 Coin" : `${count} Coins`);

// Not Taken, Not Yet Gone, Announced Ones Too
const onBoard = (coin: Coin, now: number) => coin.takenAt === undefined && now < coin.ends;

const readyAt = (coin: Coin) => coin.born + (coin.from ? flyFor : 0);

// Between The Top Bar And The Score Pills
const inBand = (point: Point, radius: number): Point => ({
    x: Math.round(Math.min(Math.max(point.x, radius), boardWidth - radius)),
    y: Math.round(Math.min(Math.max(point.y, hudHeight + radius), boardHeight - hudHeight - radius)),
});

// The Best Of 8 Spots, Farthest From Runners And Coins
const spawn = (game: CoinRushGame, now: number, positions: Positions) => {
    const kind: CoinKind = game.random() < goldShare ? "gold" : "silver";
    const { radius, life } = kinds[kind];
    const others = [...game.slots.flatMap((slot) => positions[slot] ?? []), ...game.coins.filter((coin) => onBoard(coin, now))];
    let best = { x: boardWidth / 2, y: boardHeight / 2 };
    let bestRoom = -1;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        const spot = { x: between(game.random, radius, boardWidth - radius), y: between(game.random, hudHeight + radius, boardHeight - hudHeight - radius) };
        const room = Math.min(Infinity, ...others.map((other) => Math.hypot(other.x - spot.x, other.y - spot.y)));
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    const born = Math.round(now) + spawnLead;
    game.coins.push({ id: game.nextId++, kind, ...inBand(best, radius), born, ends: born + life });
};

// The Nearest Runner Touching It, Or Nobody
const takerOf = (game: CoinRushGame, coin: Coin, positions: Positions) => {
    let taker: number | null = null;
    let nearest = runnerRadius + kinds[coin.kind].radius;
    for (const slot of game.slots) {
        const position = positions[slot];
        const distance = position ? Math.hypot(position.x - coin.x, position.y - coin.y) : Infinity;
        if (distance < nearest) {
            taker = slot;
            nearest = distance;
        }
    }
    return taker;
};

// A Fifth Of The Victim's Coins, Scattered Around Them
const knockLoose = (game: CoinRushGame, by: number, victim: number, at: Point, now: number, effects: Effect[]) => {
    effects.push({ kind: "sound", name: "hit", slot: by });
    const count = game.held[victim] > 0 ? Math.min(dropMost, Math.max(1, Math.round(game.held[victim] * dropShare))) : 0;
    if (!count) return;
    game.held[victim] -= count;
    game.loosened[by] += count;
    const born = Math.round(now) + spawnLead;
    const turn = game.random() * Math.PI * 2;
    for (let index = 0; index < count; index++) {
        const angle = turn + (index * Math.PI * 2) / count + between(game.random, -0.3, 0.3);
        const distance = between(game.random, ...scatter);
        const spot = inBand({ x: at.x + Math.cos(angle) * distance, y: at.y + Math.sin(angle) * distance }, kinds.silver.radius);
        game.coins.push({ id: game.nextId++, kind: "silver", ...spot, born, ends: born + kinds.silver.life, from: { x: Math.round(at.x), y: Math.round(at.y) } });
    }
    effects.push({ kind: "sound", name: "drop", slot: victim });
};

// Where A Coin Shows Now, Flying Out If Knocked Loose
export const coinAt = (coin: CoinView, now: number) => {
    const age = now - coin.born;
    const from = coin.from ?? coin;
    const flown = coin.from ? ease(age / flyFor) : 1;
    return {
        kind: coin.kind,
        x: from.x + (coin.x - from.x) * flown,
        y: from.y + (coin.y - from.y) * flown,
        radius: kinds[coin.kind].radius,
        alpha: Math.min(ease(age / fadeFor), Math.max(0, Math.min(1, (coin.ends - now) / fadeOutFor))),
    };
};

type Spot = ReturnType<typeof coinAt>;

const boxOf = (spot: Spot) => ({ x: spot.x - spot.radius, y: spot.y - spot.radius, width: spot.radius * 2, height: spot.radius * 2, radius: spot.radius });

export default {
    id: "coinRush",
    title: "Coin Rush",
    rule: "Grab coins, gold pays 3, right click dashes to knock coins loose",
    blurb: "Grab coins, rob your rivals",

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        nextAt: goAt,
        nextId: 0,
        coins: [],
        held: Object.fromEntries(slots.map((slot) => [slot, 0])),
        loosened: Object.fromEntries(slots.map((slot) => [slot, 0])),
        knocked: {},
        pauses: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        // Away Players Add No Coins, 30 At Most
        const present = game.slots.filter((slot) => !game.away?.has(slot)).length;
        while (game.nextAt <= now && Math.round(now) + spawnLead < game.endsAt) {
            if (game.coins.filter((coin) => onBoard(coin, now)).length < most) spawn(game, now, positions);
            game.nextAt += (1000 / rateOf(present)) * between(game.random, 0.5, 1.5);
        }
        for (const coin of game.coins) {
            if (!onBoard(coin, now) || now < readyAt(coin)) continue;
            const taker = takerOf(game, coin, positions);
            if (taker === null) continue;
            coin.takenBy = taker;
            coin.takenAt = Math.round(now);
            game.held[taker] += kinds[coin.kind].points;
            effects.push({ kind: "sound", name: "coin", slot: taker });
        }
        // Dashes Shove Rivals And Knock Their Coins Loose
        for (const { by, victim } of bump(game.slots, positions, game.pauses, now, effects)) {
            game.knocked[victim] = now + shoveStun;
            knockLoose(game, by, victim, positions[victim]!, now, effects);
        }
        game.coins = game.coins.filter((coin) => (coin.takenAt === undefined ? now < coin.ends : now < coin.takenAt + popFor));
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        coins: Object.fromEntries(game.coins.map(({ id, ...coin }) => [id, coin])),
        held: game.held,
    }),

    // Stars Circle A Rival Knocked Off Balance By A Dash
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot] }),

    draw: (context, view, page) => {
        const coins = Object.values(view.coins);
        const spots = coins.filter((coin) => coin.takenAt === undefined && page.now >= coin.born && page.now < coin.ends).map((coin) => coinAt(coin, page.now));
        // One Soft Shadow Under Every Coin, Fading With It
        drawShadows(context, spots.filter((spot) => spot.alpha >= 1).map(boxOf));
        for (const spot of spots.filter((spot) => spot.alpha < 1)) {
            context.globalAlpha = spot.alpha;
            drawShadows(context, [boxOf(spot)]);
        }
        // Silver Lies Over The Surface Colour So It Stays Solid
        for (const spot of spots) {
            context.globalAlpha = spot.alpha;
            context.beginPath();
            context.arc(spot.x, spot.y, spot.radius, 0, Math.PI * 2);
            context.fillStyle = spot.kind === "gold" ? colours.warning : colours.surface;
            context.fill();
            if (spot.kind === "silver") {
                context.fillStyle = colours.text;
                context.fill();
            }
            context.beginPath();
            context.arc(spot.x, spot.y, spot.radius * 0.62, 0, Math.PI * 2);
            context.lineWidth = 3;
            context.strokeStyle = colours.hover;
            context.stroke();
        }
        // Taken Coins Rise As Points In The Taker's Colour
        for (const coin of coins) {
            if (coin.takenAt === undefined || coin.takenBy === undefined) continue;
            const age = (page.now - coin.takenAt) / popFor;
            if (age < 0 || age >= 1) continue;
            context.globalAlpha = 1 - ease(age);
            drawText(context, `+${kinds[coin.kind].points}`, coin.x, coin.y - ease(age) * 40, { size: sizes.body, weight: 700, colour: lookOf(coin.takenBy).colour, align: "center" });
        }
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.held[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.held[slot] })),

    award: (game) => ({
        title: "Pickpocket",
        lowest: false,
        entries: game.slots.filter((slot) => game.loosened[slot] > 0).map((slot) => ({ slot, value: game.loosened[slot], text: coinsText(game.loosened[slot]) })),
    }),
} satisfies MiniGame<CoinRushGame, CoinRushView>;

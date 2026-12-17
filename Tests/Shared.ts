import { isDeepStrictEqual } from "node:util";
import { botOf } from "../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, MiniGame, MiniGameState, Point, Positions, Seat } from "../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { apart } from "../LetsPlay.Desktop/Scripts/Games/Geometry.ts";

export type Check = (name: string, passed: boolean, detail?: string) => void;
export type FakeContext = CanvasRenderingContext2D & { calls: { count: number } };
export interface Harness {
    check: Check;
    fakeContext: () => FakeContext;
}

export type Timed = Effect & { now: number };

export const frame = 1000 / 60;
export const goAt = 4000;
export const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
export const playersOf = (count: number): Seat[] => [...Array(count).keys()].map((slot) => ({ slot, name: names[slot] }));
export const slotsOf = (count: number) => [...Array(count).keys()];
export const spotsOf = (slots: number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );
export const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
export const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
export const near = (value: number, wanted: number, share: number) => Math.abs(value - wanted) <= wanted * share;
export const numbersIn = (value: unknown): number[] => (typeof value === "number" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(numbersIn) : []);
export const toward = (from: Point, to: Point, distance: number): Point => {
    const left = apart(from, to);
    return left <= distance ? { x: to.x, y: to.y } : { x: from.x + ((to.x - from.x) / left) * distance, y: from.y + ((to.y - from.y) / left) * distance };
};
interface BotPlay {
    effects: Timed[];
    ended: number;
    largest: number;
    calls: number;
    faults: string[];
}

export const playBots = <Game extends MiniGameState, View extends { endsAt: number | null }>(module: MiniGame<Game, View>, game: Game, seed: number, { fakeContext, act, after }: { fakeContext?: () => FakeContext; act?: (now: number) => void; after?: (view: View, now: number) => void } = {}): BotPlay => {
    const played: BotPlay = { effects: [], ended: 0, largest: 0, calls: 0, faults: [] };
    const positions: Positions = {};
    const seats = [...game.slots];
    const players = seats.map((slot) => ({ slot, name: `Bot ${slot}` }));
    let clicked: { [slot: number]: number } = {};
    let effects: Effect[] = [];
    let now = goAt - 1000;
    const bots = seats.map((slot) =>
        botOf(slot, seed, (message) => {
            if (typeof message.x !== "number" || typeof message.y !== "number") return;
            if (message.kind === "point") positions[slot] = { x: message.x, y: message.y };
            else if (message.kind === "click" && !game.away?.has(slot)) {
                clicked[slot] = now - slot * 15;
                module.click?.(game, slot, { kind: "click", x: message.x, y: message.y, lag: slot * 15 }, now, effects);
            }
        }),
    );
    for (let step = 0; step < 60 * 150; step++, now += frame) {
        effects = [];
        act?.(now);
        const view = JSON.parse(JSON.stringify(module.view(game, now))) as View;
        for (const [place, bot] of bots.entries()) bot.step((page) => module.bot?.(view, { ...page, secret: module.secret?.(game, seats[place], now) ?? null }) ?? null, module.control(view, seats[place], now), positions, now);
        module.tick(game, now, positions, {}, effects);
        played.effects.push(...effects.map((effect) => ({ ...effect, now })));
        after?.(view, now);
        if (step % 8 === 0) {
            const shown = module.view(game, now);
            played.largest = Math.max(played.largest, JSON.stringify(shown).length);
            if (!survivesJson(shown)) played.faults.push("view");
            for (const you of fakeContext && step % 24 === 0 ? [0, seats.at(-1)!, 9, undefined] : []) {
                try {
                    const context = fakeContext!();
                    const secret = you === undefined ? null : (module.secret?.(game, you, now) ?? null);
                    module.draw(context, shown, { now, positions, you, pointer: you === undefined ? undefined : positions[you], clickedAt: you === undefined ? undefined : clicked[you], secret: JSON.parse(JSON.stringify(secret)), players });
                    played.calls += context.calls.count;
                    module.scoreOf(shown, you ?? 0, now);
                } catch (error) {
                    played.faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
                }
            }
        }
        if (module.done(game, now)) break;
    }
    if (!played.effects.every(survivesJson)) played.faults.push("effect");
    return { ...played, ended: now, faults: [...new Set(played.faults)] };
};

export const runBots = <Game extends MiniGameState, View extends { endsAt: number | null }>(miniGame: MiniGame<Game, View>, game: Game, seed: number, watch?: (now: number, positions: Positions) => void): number => {
    let heard: Effect[] = [];
    let now = goAt;
    const positions: Positions = {};
    const dashed: { [slot: number]: number } = {};
    const bots = game.slots.map((slot) => ({
        slot,
        bot: botOf(slot, seed, (message) => {
            if (message.kind !== "run") return;
            const before = positions[slot];
            if (message.dash === true) dashed[slot] = now + 300;
            positions[slot] = { x: Number(message.x), y: Number(message.y), dashing: now < (dashed[slot] ?? 0) || undefined, from: before && { x: before.x, y: before.y } };
        }),
    }));
    for (; !miniGame.done(game, now); now += frame) {
        const view = miniGame.view(game, now);
        const seen = { ...positions };
        for (const { slot, bot } of bots) bot.step((page) => miniGame.bot!(view, page), miniGame.control(view, slot, now), seen, now);
        heard = [];
        miniGame.tick(game, now, positions, {}, heard);
        for (const effect of heard) if (effect.kind === "push" || effect.kind === "stun") bots.find(({ slot }) => slot === effect.slot)?.bot.effect(effect, now);
        watch?.(now, positions);
    }
    return now - goAt;
};

export const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot ?? ""}`.trim()] : [])).join();

import type { BySlot, Effect, Marks, MiniGameState, Point, SomeSlots } from "./Contract.ts";
import { countFrom, revealFor } from "./Theme.ts";

export const lead = 150;
export const grace = 150;
export const roundBreak = revealFor + countFrom * 1000;
export const placePoints = [3, 2, 1];
export const firstAfter = 600;
export const answerFor = 600;
export const answerSlack = 40;
export const tickFor = 1000 / 60;
export const clickBehind = tickFor * 2;

export const zeros = (slots: readonly number[]): BySlot => Object.fromEntries(slots.map((slot) => [slot, 0]));

export const countdown = (goAt: number, effects: Effect[]): void => {
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: goAt - count * 1000 });
    effects.push({ kind: "sound", name: "go", at: goAt });
};

export const endRound = (game: { round: number; endedAt: number | null }, rounds: number, breakFor: number, now: number, effects: Effect[]): void => {
    game.endedAt = now;
    effects.push({ kind: "sound", name: "finish" });
    if (game.round < rounds) countdown(now + breakFor, effects);
};

export const lastStanding = (left: readonly number[]): number | null => (left.length === 1 ? left[0] : null);

export const startRound = (slots: readonly number[], starts: { [slot: number]: Point }, text: string, effects: Effect[]): void => {
    for (const slot of slots) effects.push({ slot, kind: "snap", x: starts[slot].x, y: starts[slot].y });
    effects.push({ kind: "note", text: `Started ${text}` });
};

export const stillIn = (game: MiniGameState & { out: SomeSlots }): number[] => game.slots.filter((slot) => game.out[slot] === undefined && !game.away?.has(slot));

export const knockedMarks = (game: MiniGameState & { knocked: SomeSlots }, now: number): Marks => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }]));

export const ghostMarks = (game: MiniGameState & { out: SomeSlots }): Marks => Object.fromEntries(game.slots.filter((slot) => game.out[slot] !== undefined).map((slot) => [slot, { ghost: true }]));

export const allHidden = (game: { slots: readonly number[] }) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }]));

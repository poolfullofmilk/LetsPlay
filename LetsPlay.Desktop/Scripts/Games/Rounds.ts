import type { Effect, Point } from "./Contract.ts";
import { countFrom } from "./Theme.ts";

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

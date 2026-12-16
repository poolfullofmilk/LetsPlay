import { isDeepStrictEqual } from "node:util";
import type { Effect, Point, Seat } from "../LetsPlay.Desktop/Scripts/Games/Contract.ts";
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
export const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot ?? ""}`.trim()] : [])).join();

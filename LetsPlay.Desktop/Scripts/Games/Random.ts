import type { Random } from "./Contract.ts";

// Mulberry32, The Same Numbers From The Same Seed Everywhere
export const seeded = (seed: number): Random => {
    let value = seed >>> 0;
    return () => {
        value = (value + 0x6d2b79f5) >>> 0;
        let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
};

export const between = (random: Random, low: number, high: number): number => low + random() * (high - low);

// Both Ends Included
export const whole = (random: Random, low: number, high: number): number => low + Math.floor(random() * (high - low + 1));

export const pick = <Item>(random: Random, list: readonly Item[]): Item => list[Math.floor(random() * list.length)];

export const shuffle = <Item>(random: Random, list: readonly Item[]): Item[] => {
    const mixed = [...list];
    for (let index = mixed.length - 1; index > 0; index--) {
        const other = Math.floor(random() * (index + 1));
        [mixed[index], mixed[other]] = [mixed[other], mixed[index]];
    }
    return mixed;
};

// A Fresh Seed For A Round, Never Zero
export const newSeed = (random: Random): number => 1 + Math.floor(random() * 4294967294);

// A Pick For This Round, Never The Last One Again
export const freshOf = (random: Random, lists: readonly (readonly unknown[])[], round: number, last: number | undefined): number => {
    const list = lists[round - 1];
    if (last === undefined || lists[round - 2] !== list) return Math.floor(random() * list.length);
    return (last + 1 + Math.floor(random() * (list.length - 1))) % list.length;
};

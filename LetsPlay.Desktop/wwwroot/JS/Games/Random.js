// Mulberry32, The Same Numbers From The Same Seed Everywhere
export const seeded = (seed) => {
    let value = seed >>> 0;
    return () => {
        value = (value + 0x6d2b79f5) >>> 0;
        let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
};

export const between = (random, low, high) => low + random() * (high - low);

// Both Ends Included
export const whole = (random, low, high) => low + Math.floor(random() * (high - low + 1));

export const pick = (random, list) => list[Math.floor(random() * list.length)];

export const shuffle = (random, list) => {
    const mixed = [...list];
    for (let index = mixed.length - 1; index > 0; index--) {
        const other = Math.floor(random() * (index + 1));
        [mixed[index], mixed[other]] = [mixed[other], mixed[index]];
    }
    return mixed;
};

// A Fresh Seed For A Round, Never Zero
export const newSeed = (random) => 1 + Math.floor(random() * 4294967294);

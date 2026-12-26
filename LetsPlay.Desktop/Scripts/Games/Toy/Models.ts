import { mix } from "../Geometry.ts";
import { isNight } from "./Focus.ts";
import type { Flat, Skin, Vec } from "./Mould.ts";
import { eased, lumps, Mould, moved, placed, sized, spun } from "./Mould.ts";

const made = new Map<string, Mould>();
const cornersKept = 3e5;
let corners = 0;
export const model = (plain: string, build: (mould: Mould) => void): Mould => {
    const key = isNight() ? `${plain} lit` : plain;
    let mould = made.get(key);
    if (mould) made.delete(key);
    else {
        mould = new Mould();
        build(mould);
        mould.trim();
        corners += mould.corners;
    }
    made.set(key, mould);
    for (const [oldest, { corners: own }] of made) {
        if (corners <= cornersKept) break;
        made.delete(oldest);
        corners -= own;
    }
    return mould;
};
export const variants = 4;

const turnOf = (step: number, steps: number) => (step / steps) * Math.PI * 2;
const chance = (seed: number, place: number) => lumps(seed * 7.31 + 0.5, place * 3.17 + 0.5, 2.5) + 0.5;
const bark = "#8a5f3f";

export const curve = (from: Vec, bend: Vec, to: Vec, steps = 8): Vec[] =>
    Array.from({ length: steps + 1 }, (_, step) => {
        const share = step / steps;
        const rest = 1 - share;
        const at = (axis: 0 | 1 | 2) => rest * rest * from[axis] + 2 * rest * share * bend[axis] + share * share * to[axis];
        return [at(0), at(1), at(2)];
    });

export const tree = (variant: number): Mould =>
    model(`tree${variant}`, (mould) => {
        mould.tube({ kind: "wood", colour: bark, along: 2 }, curve([0, 0, -2], [variant % 2 ? 3 : -3, 0, 14], [0, 0, 30]), (share) => 5.6 - 2.4 * share + (share < 0.15 ? 2.4 * (1 - share / 0.15) : 0), 9);
        const leaf = (x: number, y: number, z: number, reach: number, light: number, seed: number) => mould.blob({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light * 0.96})`, tint: 1 }, x, y, z, reach, reach, reach * 0.88, 0.46, seed + variant * 5.3, 2.1, 24);
        leaf(0, 0, 40, 21, 236, 1);
        for (let place = 0; place < 5; place++) {
            const turn = turnOf(place, 5) + variant * 1.1;
            const reach = 12.5 + 4 * chance(variant, place);
            leaf(Math.cos(turn) * 15, Math.sin(turn) * 15, 31 + 9 * chance(variant + 9, place), reach, 205 + 22 * chance(variant, place + 7), place + 2);
        }
        leaf(3 - variant * 1.6, 2, 57, 13.5, 255, 9);
    });

export const oak = (variant: number): Mould =>
    model(`oak${variant}`, (mould) => {
        const wood: Skin = { kind: "wood", colour: bark, along: 2 };
        mould.tube(wood, curve([0, 0, -2], [variant % 2 ? 2 : -2, 0, 14], [0, 0, 36]), (share) => 5.4 - 2 * share + (share < 0.2 ? 3 * (1 - share / 0.2) ** 2 : 0), 14);
        for (let branch = 0; branch < 5; branch++) {
            const turn = turnOf(branch, 5) + variant;
            mould.tube(wood, curve([0, 0, 20 + branch * 1.6], [Math.cos(turn) * 8, Math.sin(turn) * 8, 27], [Math.cos(turn) * 15, Math.sin(turn) * 15, 38]), (share) => 2.4 - 1.5 * share, 8);
        }
        const clumps = 24;
        for (let clump = 0; clump < clumps; clump++) {
            const up = 1 - (1.62 * (clump + 0.5)) / clumps;
            const turn = clump * 2.4 + variant * 1.3;
            const out = Math.sqrt(1 - up * up) * (20 + 3 * chance(variant, clump));
            const reach = 8.4 + 3.4 * chance(variant + 3, clump);
            const light = 196 + 50 * (up * 0.5 + 0.5) + 10 * chance(variant, clump + 40);
            mould.blob({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light * 0.94})`, tint: 1 }, Math.cos(turn) * out, Math.sin(turn) * out * 0.92, 48 + up * 17, reach, reach, reach * 0.86, 0.36, clump * 3.1 + variant * 7, 2.4, 26);
        }
        mould.blob({ kind: "foliage", colour: "rgb(196, 200, 186)", tint: 1 }, 0, 0, 46, 17, 16, 14, 0.3, variant, 2, 26);
    });

export const skirt = (mould: Mould, skin: Skin, low: number, high: number, reach: number, top: number, teeth: number, seed: number, droop = 0.2): void => {
    mould.wear(skin);
    const sides = teeth * 4;
    const shape = [
        [0, 1],
        [0.38, 0.72],
        [0.74, 0.36],
        [1, 0.02],
        [0.93, -0.09],
        [0.3, 0.12],
    ] as const;
    mould.weave(
        sides,
        shape.length,
        (side, ring) => {
            const turn = turnOf(side, sides);
            const [out, up] = shape[ring];
            const wave = Math.cos(turn * teeth) * 0.5 + 0.5;
            const uneven = 0.9 + 0.2 * chance(seed, Math.floor((side + 2) / 4) % teeth);
            const far = mix(top, reach * (1 - 0.2 * (1 - wave)) * uneven, out);
            const drop = droop * (high - low) * out * wave;
            const [nearX, nearY] = [Math.cos(turn), Math.sin(turn)];
            const lift = ring < 4 ? 0.9 + 0.5 * wave : -0.7;
            const aside = Math.sin(turn * teeth) * 0.9 * out;
            mould.corner(nearX * far, nearY * far, low + (high - low) * up - drop, nearX + nearY * -aside, nearY + nearX * aside, lift);
        },
        true,
    );
};
export const pine = (variant: number, snowy = false): Mould =>
    model(`pine${variant}${snowy}`, (mould) => {
        mould.post({ kind: "wood", colour: bark }, 0, 0, -2, 5, 18, 1, 4);
        const tiers = 5;
        for (let tier = 0; tier < tiers; tier++) {
            const share = tier / (tiers - 1);
            const [low, reach] = [9 + share * 45, mix(25, 9.5, share)];
            const light = 200 + 52 * share;
            skirt(mould, { kind: "foliage", colour: `rgb(${light}, ${light}, ${light})`, tint: 1 }, low, low + 24 - share * 3, reach, 1.5, 11 - tier, variant * 9 + tier);
            if (snowy) skirt(mould, { kind: "cotton", colour: "#fbfdff" }, low + 5.4, low + 28 - share * 3, reach * 0.9, 1.6, 11 - tier, variant * 9 + tier, 0.24);
        }
        if (snowy) mould.ball({ kind: "cotton", colour: "#fbfdff" }, 0, 0, 77, 3.6, 3.6, 4.4);
    });

export const palm = (variant: number): Mould =>
    model(`palm${variant}`, (mould) => {
        const bend = variant % 2 ? 9 : -9;
        const spine = curve([0, 0, -2], [bend, 2, 24], [bend * 0.6, 0, 50], 14);
        mould.tube({ kind: "wood", colour: "#b98a58", along: 2 }, spine, (share) => 5 - 1.9 * share + 0.65 * Math.abs(Math.sin(share * 26)) + (share < 0.1 ? 2 : 0), 10);
        const [topX, topY, topZ] = [bend * 0.6, 0, 50];
        for (let nut = 0; nut < 3; nut++) mould.ball({ kind: "enamel", colour: "#7a4a2a" }, topX + Math.cos(nut * 2.1 + 0.6) * 4.6, topY + Math.sin(nut * 2.1 + 0.6) * 4.6, topZ - 3, 3.5);
        const leaves = 9;
        for (let leaf = 0; leaf < leaves; leaf++) {
            const turn = turnOf(leaf, leaves) + variant * 0.9 + 0.35 * (chance(variant, leaf) - 0.5);
            const long = 30 + 8 * chance(variant + 4, leaf);
            const lift = leaf % 2 ? 9 : 15;
            const light = leaf % 2 ? 214 : 250;
            const [aheadX, aheadY] = [Math.cos(turn), Math.sin(turn)];
            for (const side of [1, -1])
                mould.sheet(
                    { kind: "foliage", colour: `rgb(${light}, ${light}, ${light * 0.94})`, tint: 1 },
                    19,
                    4,
                    (along, out) => {
                        const arc = Math.sin(along * Math.PI * 0.62) * lift - along * along * 24;
                        const tooth = 0.78 + 0.22 * Math.abs(Math.cos(along * 27));
                        const wide = 8.6 * Math.sin(Math.min(1, along * 1.12 + 0.06) * Math.PI) ** 0.62 * tooth * out * side;
                        return [topX + aheadX * along * long - aheadY * wide, topY + aheadY * along * long + aheadX * wide, topZ + arc + 1.5 - Math.abs(wide) * 0.42];
                    },
                    side,
                );
        }
    });

export const bush = (variant: number): Mould =>
    model(`bush${variant}`, (mould) => {
        const leaf = (x: number, y: number, z: number, reach: number, light: number, seed: number) => mould.blob({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light * 0.96})`, tint: 1 }, x, y, z, reach, reach * 0.95, reach * 0.8, 0.46, seed + variant * 3.7, 2.1, 20);
        leaf(0, 0, 8, 13, 246, 1);
        leaf(-11, 2, 5, 9 + chance(variant, 1) * 3, 214, 2);
        leaf(11, -1, 6, 9 + chance(variant, 2) * 3, 226, 3);
        leaf(3, 7, 3, 8, 204, 4);
    });

export const puffs = [
    [[-44, 26, 26], [-4, 38, 36], [42, 24, 24]],
    [[-56, 18, 18], [-22, 34, 30], [24, 42, 34], [58, 18, 18]],
    [[-40, 36, 32], [8, 26, 26], [46, 32, 26]],
    [[-58, 14, 14], [-30, 24, 22], [6, 30, 28], [40, 20, 20]],
];
export const cloud = (variant: number): Mould =>
    model(`cloud${variant}`, (mould) => {
        const puff = (x: number, up: number, reach: number, high: number, seed: number) => mould.blob({ kind: "cotton", colour: "#ffffff", tint: 1, glow: 0.06 }, x, 0, up, reach, reach * 0.6, high, 0.14, seed + variant * 7.3, 1.6, 26);
        puffs[variant].forEach(([x, up, reach], place) => puff(x, up, reach, reach, place * 3.3));
        for (let foot = 0; foot < 6; foot++) puff(foot * 29 - 73, 13, 21, 13, foot * 2.7 + 20);
    });

export const flower = (variant: number): Mould =>
    model(`flower${variant}`, (mould) => {
        mould.tube({ kind: "clay", colour: "#5f9a4a" }, curve([0, 0, -1], [2, 0, 5], [0, 0, 10]), 0.9, 5);
        const petals = 5 + (variant % 2);
        for (let petal = 0; petal < petals; petal++) {
            const turn = turnOf(petal, petals);
            mould.ball({ kind: "clay", colour: "#ffffff", tint: 1 }, Math.cos(turn) * 3.6, Math.sin(turn) * 3.6, 10.6, 2.9, 2.9, 1.7);
        }
        mould.ball({ kind: "clay", colour: "#ffd34d" }, 0, 0, 11.6, 2.3, 2.3, 1.9);
    });

export const mushroom = (variant: number): Mould =>
    model(`mushroom${variant}`, (mould) => {
        mould.lathe({ kind: "clay", colour: "#f6ead2" }, 0, 0, -1, eased([[0, 0], [6, 0], [4.4, 9], [5.4, 18], [0, 18]], [0, 2, 4, 1, 0]));
        mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 14, eased([[0, 0], [15, 0], [15, 6], [8, 14], [0, 16]], [0, 2, 8, 8, 0], 5));
        for (let spot = 0; spot < 6; spot++) {
            const turn = turnOf(spot, 6) + variant;
            const out = spot % 2 ? 9.5 : 12.4;
            mould.ball({ kind: "clay", colour: "#fff8ea" }, Math.cos(turn) * out, Math.sin(turn) * out, spot % 2 ? 25.2 : 20.6, 2.4, 2.4, 1.5);
        }
        mould.ball({ kind: "clay", colour: "#fff8ea" }, 0.5, 1, 29.6, 3, 3, 1.4);
    });

export const cactus = (variant: number): Mould =>
    model(`cactus${variant}`, (mould) => {
        const skin: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        const ribbed = (spots: Vec[], thick: number) => {
            mould.tube(skin, spots, thick * 0.86, 14);
            for (let rib = 0; rib < 8; rib++) {
                const turn = turnOf(rib, 8);
                mould.tube(
                    skin,
                    spots.map(([x, y, z], place) => [x + Math.cos(turn) * thick * 0.74 * (place === spots.length - 1 ? 0.6 : 1), y + Math.sin(turn) * thick * 0.74 * (place === spots.length - 1 ? 0.6 : 1), z]),
                    thick * 0.3,
                    6,
                );
            }
        };
        ribbed(curve([0, 0, -2], [0, 0, 24], [0, 0, 50]), 9);
        const side = variant % 2 ? 1 : -1;
        ribbed([...curve([side * 5, 0, 20], [side * 21, 0, 17], [side * 20, 0, 38], 7)], 5.6);
        ribbed([...curve([-side * 5, 0, 13], [-side * 18, 0, 11], [-side * 17, 0, 26], 7)], 5);
        for (let bloom = 0; bloom < 5; bloom++) mould.ball({ kind: "clay", colour: "#ff7fae" }, Math.cos(bloom * 1.26) * 3.4, Math.sin(bloom * 1.26) * 3.4, 59, 2.6, 2.6, 2);
        mould.ball({ kind: "clay", colour: "#ffd34d" }, 0, 0, 60.4, 2.2);
    });

export const lollipop = (variant: number): Mould =>
    model(`lollipop${variant}`, (mould) => {
        mould.post({ kind: "paper", colour: "#fff8f0" }, 0, 0, -2, 2.4, 40, 1);
        mould.within(placed(moved(0, 0, 52), spun(Math.PI / 2, 0), spun(variant * 0.8)), () => {
            mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, -5, eased([[0, 0], [20, 0], [20, 10], [0, 10]], 4.6, 5));
            const swirl = Array.from({ length: 44 }, (_, step): Vec => [Math.cos(step * 0.36) * (1.5 + step * 0.36), Math.sin(step * 0.36) * (1.5 + step * 0.36), 0]);
            for (const face of [-4.6, 4.6])
                mould.tube(
                    { kind: "enamel", colour: "#fff6fb" },
                    swirl.map(([x, y]) => [x, y, face]),
                    1.9,
                    6,
                );
        });
    });

export const cane = (variant: number): Mould =>
    model(`cane${variant}`, (mould) => {
        const spine = [...Array.from({ length: 9 }, (_, step): Vec => [0, 0, step * 4.4 - 2]), ...Array.from({ length: 9 }, (_, step): Vec => [9 - Math.cos((step / 8) * Math.PI) * 9, 0, 34 + Math.sin((step / 8) * Math.PI) * 10])];
        mould.tube({ kind: "enamel", colour: "#fffaf5" }, spine, 4.4, 14);
        const long = spine.length - 1;
        for (let stripe = 0; stripe < 11; stripe++)
            mould.tube(
                { kind: "enamel", colour: "#ffffff", tint: 1 },
                Array.from({ length: 9 }, (_, step): Vec => {
                    const place = Math.min(long - 0.01, (stripe + step / 16) * (long / 11));
                    const [from, to] = [spine[Math.floor(place)], spine[Math.floor(place) + 1]];
                    const share = place % 1;
                    const turn = (step / 8) * Math.PI * 1.15 + 0.1;
                    return [mix(from[0], to[0], share) + Math.cos(turn) * 3.5, Math.sin(turn) * 3.5, mix(from[2], to[2], share)];
                }),
                1.5,
                6,
            );
    });

export const rock = (variant: number): Mould =>
    model(`rock${variant}`, (mould) => {
        const [wide, deep, high] = [15 + chance(variant, 1) * 5, 11 + chance(variant, 2) * 4, 11 + chance(variant, 3) * 5];
        mould.blob({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, high * 0.42, wide, deep, high, 0.62, variant * 8.1, 1.15, 26);
        mould.blob({ kind: "stone", colour: "#eeeeee", tint: 1 }, wide * 0.8, deep * 0.35, high * 0.2, wide * 0.5, deep * 0.5, high * 0.5, 0.6, variant * 5.7 + 3, 1.2, 18);
    });

export const crystal = (variant: number): Mould =>
    model(`crystal${variant}`, (mould) => {
        for (let spike = 0; spike < 5; spike++) {
            const turn = turnOf(spike, 5) + variant;
            const [reach, high] = spike ? [4.4 + chance(variant, spike) * 2, 18 + chance(variant, spike + 5) * 12] : [7, 44];
            mould.within(placed(moved(spike ? Math.cos(turn) * 8 : 0, spike ? Math.sin(turn) * 8 : 0, -3), spun(spike ? Math.cos(turn) * 0.45 : 0.05, 1), spun(spike ? -Math.sin(turn) * 0.45 : 0, 0)), () => mould.lathe({ kind: "glass", colour: "#ffffff", tint: 1, glow: 0.1 }, 0, 0, 0, eased([[0, 0], [reach * 0.8, 0], [reach, high * 0.72], [0, high]], [0, 0.5, 0.8, 0], 2), 6));
        }
    });

export const crater = (): Mould =>
    model("crater", (mould) => mould.lathe({ kind: "clay", colour: "#ffffff", tint: 1 }, 0, 0, -3, eased([[0, 1], [12, 1.4], [17, 8], [21, 8], [30, 0]], [0, 5, 3, 3, 0], 4), 34));

export const walled = (mould: Mould, wide: number, deep: number, high: number, peak: number, skin: Skin): void => {
    const gable: Flat[] = [
        [-wide / 2, 0],
        [wide / 2, 0],
        [wide / 2, high],
        [0, high + peak],
        [-wide / 2, high],
    ];
    mould.within(placed(moved(0, deep / 2), spun(Math.PI / 2, 0)), () => mould.slab(skin, [gable], 0, deep, 1.6));
};
export const roofed = (mould: Mould, wide: number, deep: number, high: number, peak: number, skin: Skin, rows = 5, over = 5): void => {
    const slope = Math.atan2(peak, wide / 2);
    const long = Math.hypot(wide / 2, peak) + over;
    for (const side of [1, -1])
        mould.within(placed(moved(0, 0, high + peak + 1.4), sized(side, 1, 1), spun(slope, 1)), () => {
            mould.box(skin, long / 2, 0, -1.6, long, deep + over * 2 - 1.5, 2.6, 1);
            for (let row = 0; row < rows; row++) {
                const tile = long / rows;
                mould.within(placed(moved((row + 0.5) * tile, 0, 0.9), spun(0.09, 1)), () => mould.box({ ...skin, along: 1, colour: row % 2 || !skin.tint ? skin.colour : "#f0f0f0" }, 0, 0, 0, tile + 1.8, deep + over * 2, 2.6, 1.2));
            }
        });
    mould.tube({ ...skin, along: 1 }, [[0, -deep / 2 - over + 0.6, high + peak + 3.2], [0, deep / 2 + over - 0.6, high + peak + 3.2]], 2.3, 10);
};
export const litBy = (mould: Mould, lit: boolean, x: number, y: number, z: number, reach = 130): boolean => {
    if (!isNight()) return lit;
    const at = placed(mould.frame, moved(x, y, z));
    mould.lamp ??= [at[3], at[7], at[11], reach];
    return true;
};
export const windowed = (mould: Mould, x: number, y: number, z: number, wide: number, high: number, lit: boolean, frame = "#fffaf0"): void => {
    mould.box({ kind: "painted", colour: frame }, x, y, z - 1.4, wide + 3, 2.6, high + 2.8, 0.9);
    mould.box(litBy(mould, lit, x, y + 16, z + high / 2) ? { kind: "glow", colour: "#ffc83c", glow: 0.22 } : { kind: "glass", colour: "#4b6f8f" }, x, y + 1, z, wide, 1.4, high, 0.5);
    mould.box({ kind: "painted", colour: frame }, x, y + 1.7, z, 1.1, 1, high, 0.4);
    mould.box({ kind: "painted", colour: frame }, x, y + 1.7, z + high / 2 - 0.5, wide, 1, 1.1, 0.4);
    mould.box({ kind: "painted", colour: frame }, x, y + 2, z - 2.4, wide + 5, 3.4, 1.8, 0.7);
};

export const house = (variant: number, lit = false): Mould =>
    model(`house${variant}${lit}`, (mould) => {
        const [wide, deep, high, peak] = [[44, 38, 25, 21], [38, 34, 31, 20], [52, 36, 23, 19], [40, 40, 27, 24]][variant % 4];
        const walls: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        const roof: Skin = { kind: "painted", colour: "#ffffff", tint: 2 };
        mould.box({ kind: "stone", colour: "#b9b2a6" }, 0, 0, -2, wide + 3, deep + 3, 5, 1.4);
        walled(mould, wide, deep, high, peak, walls);
        roofed(mould, wide, deep, high, peak, roof);
        const front = deep / 2;
        const door = variant % 2 ? -wide * 0.22 : wide * 0.2;
        mould.box({ kind: "painted", colour: "#fffaf0" }, door, front + 0.2, 0, 13, 2.4, 19, 1);
        mould.box({ kind: "painted", colour: variant % 2 ? "#3f7fae" : "#a8472f" }, door, front + 1, 0, 9.6, 2.4, 16.8, 0.8);
        mould.ball({ kind: "metal", colour: "#e8c25a" }, door + 3, front + 2.6, 8.4, 0.95);
        mould.box({ kind: "stone", colour: "#cfc7b8" }, door, front + 4.5, 0, 14, 7, 2, 0.9);
        windowed(mould, -door * 1.15, front, 8, 9.5, 9.5, lit);
        mould.within(placed(moved(0, front, high + peak * 0.36), spun(Math.PI / 2, 0)), () => {
            mould.post({ kind: "painted", colour: "#fffaf0" }, 0, 0, -1.4, 4.9, 2.6, 0.8);
            mould.post(lit || isNight() ? { kind: "glow", colour: "#ffc83c", glow: 0.22 } : { kind: "glass", colour: "#4b6f8f" }, 0, 0, -2, 3.3, 2, 0.5);
        });
        const [chimneyX, chimneyY] = [wide * (variant % 2 ? 0.24 : -0.24), -deep * 0.16];
        mould.box({ kind: "clay", colour: "#b8644a" }, chimneyX, chimneyY, high + 2, 8, 8, peak + 9, 1);
        mould.box({ kind: "stone", colour: "#d8d0c2" }, chimneyX, chimneyY, high + peak + 9.5, 10, 10, 3, 1);
        mould.post({ kind: "clay", colour: "#8a4634" }, chimneyX, chimneyY, high + peak + 12, 2.6, 4, 0.8);
        for (let plant = 0; plant < 3; plant++) mould.blob({ kind: "foliage", colour: ["#6aa84f", "#7fb85a", "#5f9a4a"][plant] }, -door * 1.15 + (plant - 1) * 5, front + 4, 2.6, 3.6, 3, 3.4, 0.5, plant + variant, 2, 12);
    });

export const church = (lit = false): Mould =>
    model(`church${lit}`, (mould) => {
        const walls: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        const roof: Skin = { kind: "painted", colour: "#ffffff", tint: 2 };
        mould.box({ kind: "stone", colour: "#b9b2a6" }, 0, -8, -2, 46, 66, 5, 1.4);
        mould.within(moved(0, -12), () => {
            walled(mould, 42, 56, 28, 24, walls);
            roofed(mould, 42, 56, 28, 24, roof, 6);
        });
        mould.box(walls, 0, 20, 0, 24, 22, 60, 1.6);
        mould.box({ kind: "painted", colour: "#fffaf0" }, 0, 20, 58, 28, 26, 4, 1.4);
        mould.within(placed(moved(0, 20, 62), spun(Math.PI / 4)), () => mould.lathe(roof, 0, 0, 0, eased([[0, 0], [18.5, 0], [17, 4], [1.6, 40], [0, 41]], [0, 1, 4, 1, 0]), 4));
        mould.ball({ kind: "metal", colour: "#f2c84b" }, 0, 20, 104, 3);
        mould.within(placed(moved(0, 31, 46), spun(Math.PI / 2, 0)), () => {
            mould.post({ kind: "metal", colour: "#e8c25a" }, 0, 0, -1.6, 7.4, 2.4, 0.8);
            mould.post({ kind: "paper", colour: "#fffdf4" }, 0, 0, -2.2, 5.9, 2, 0.4);
        });
        mould.box({ kind: "painted", colour: "#2f3a4a" }, 1.2, 33.8, 45.6, 4, 0.8, 1, 0.3);
        mould.box({ kind: "painted", colour: "#2f3a4a" }, 0, 33.8, 45.6, 1, 0.8, 4.8, 0.3);
        mould.box({ kind: "painted", colour: "#fffaf0" }, 0, 31, 0, 15, 2.4, 22, 3);
        mould.box({ kind: "painted", colour: "#8d5a3a" }, 0, 32, 0, 11, 2.4, 19, 2.6);
        windowed(mould, 0, 31, 28, 6, 9, lit);
    });

export const lampPost = (lit = true, tall = 46): Mould =>
    model(`lamp${lit}${tall}`, (mould) => {
        const iron: Skin = { kind: "enamel", colour: "#3a4452" };
        mould.lathe(iron, 0, 0, -1, eased([[0, 0], [6, 0], [5.4, 4], [2.2, 8], [1.6, tall], [3.4, tall + 2], [0, tall + 3]], [0, 1, 1, 3, 1, 1, 0]));
        mould.lathe({ kind: "glow", colour: "#ffe3a0", glow: litBy(mould, lit, 0, 0, tall + 8, 210) ? 0.9 : 0.12 }, 0, 0, tall + 2, eased([[0, 0], [3.4, 0], [5.4, 11], [0, 11]], 1));
        mould.lathe(iron, 0, 0, tall + 12.6, eased([[0, 0], [7.4, 0], [6.4, 2.6], [1.8, 6.4], [0, 9]], [0, 0.8, 1, 1.4, 0]));
        for (let bar = 0; bar < 4; bar++) mould.tube(iron, [[Math.cos(turnOf(bar + 0.5, 4)) * 3.5, Math.sin(turnOf(bar + 0.5, 4)) * 3.5, tall + 2], [Math.cos(turnOf(bar + 0.5, 4)) * 5.6, Math.sin(turnOf(bar + 0.5, 4)) * 5.6, tall + 13]], 0.6, 5);
    });

export const boat = (sail: boolean): Mould =>
    model(`boat${sail}`, (mould) => {
        const hull = (skin: Skin, grown: number, low: number, high: number) => {
            mould.wear(skin);
            const [sides, rings] = [36, 7];
            mould.weave(
                sides,
                rings,
                (side, ring) => {
                    const turn = turnOf(side, sides);
                    const share = ring / (rings - 1);
                    const flare = grown * (0.62 + 0.38 * Math.sin(share * Math.PI * 0.5));
                    const [across, along] = [Math.cos(turn), Math.sin(turn)];
                    const nose = across > 0 ? 1 + 0.32 * across ** 3 : 1;
                    const pinch = across > 0 ? 1 - 0.62 * across ** 2 : 1 - 0.14 * across ** 2;
                    mould.corner(across * 34 * flare * nose, along * 15 * flare * pinch, mix(low, high, share) + (across > 0 ? 6 * across ** 4 * share : 2 * across ** 4 * share), across * 0.5, along, 0.35);
                },
                true,
            );
        };
        hull({ kind: "painted", colour: "#ffffff", tint: 1 }, 1, -4, 14);
        hull({ kind: "painted", colour: "#fffaf0" }, 1.05, 12, 16);
        mould.within(placed(moved(-1, 0, 12.6), sized(1, 1, 0.12)), () => mould.ball({ kind: "wood", colour: "#d9a566" }, 0, 0, 0, 32, 13.4, 6));
        mould.box({ kind: "wood", colour: "#c08a50" }, -16, 0, 13, 6, 22, 3, 1);
        if (!sail) return;
        mould.post({ kind: "wood", colour: "#c08a50" }, 4, 0, 10, 1.7, 62, 0.8, 1.2);
        mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 2 }, 10, 12, (across, down) => {
            const high = 1 - down;
            const wide = (1 - high) * 34 * across;
            return [2 - wide, 4 * Math.sin(across * Math.PI) * Math.sin(down * Math.PI * 0.9), 20 + high * 48];
        });
        mould.sheet({ kind: "cloth", colour: "#fff6e4" }, 8, 10, (across, down) => [6 + down * 24 * across, 3 * Math.sin(across * Math.PI) * down, 20 + (1 - down) * 40]);
        mould.tube({ kind: "wood", colour: "#c08a50" }, [[3, 0, 19], [-33, 0, 19]], 1.3, 7);
        mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 1 }, 6, 3, (across, down) => [4 - across * 12, Math.sin(across * 5) * 1.4, 72 - down * 6 * (1 - across * 0.4)]);
    });

export const tuft = (): Mould =>
    model("tuft", (mould) => {
        for (let blade = 0; blade < 9; blade++) {
            const turn = turnOf(blade, 9) + chance(3, blade);
            const [out, high] = [2 + 5 * chance(5, blade), 7 + 6 * chance(7, blade)];
            mould.tube({ kind: "grass", colour: "#ffffff", tint: 1 }, curve([Math.cos(turn) * 1.4, Math.sin(turn) * 1.4, -1], [Math.cos(turn) * 1.8, Math.sin(turn) * 1.8, high * 0.7], [Math.cos(turn) * out, Math.sin(turn) * out, high], 4), (share) => 1.15 * (1 - share) + 0.2, 4);
        }
    });

export const token = (mould: Mould, sign: number): void => {
    const kind = "enamel";
    const leaf = (x: number, y: number, z: number, turn: number, long: number) => mould.within(placed(moved(x, y, z), spun(turn)), () => mould.ball({ kind, colour: "#5cb85c" }, long * 0.8, 0, 0, long, long * 0.46, 1.1));
    if (sign === 0) {
        for (const [x, y] of [[-6.4, 5.4], [6, 6.4]] as const) {
            mould.ball({ kind, colour: "#d8263c" }, x, y, 5, 6.6, 6.6, 5);
            mould.tube({ kind, colour: "#6b8f3a" }, curve([x, y - 4, 7], [x * 0.7, -6, 8], [1.4, -12, 6]), 1.05, 6);
        }
        leaf(1, -11.4, 6.4, 0.24, 5.6);
    } else if (sign === 1) {
        mould.ball({ kind, colour: "#3f97e0" }, -1.6, 0, 4, 10.6, 7, 4.6);
        const tail: Flat[] = [[6, 0], [14.6, -7.4], [12, 0], [14.6, 7.4]];
        mould.slab({ kind, colour: "#2f7cc4" }, [tail], 1.6, 4, 1.6);
        mould.slab({ kind, colour: "#2f7cc4" }, [[[-5, -5.4], [3.6, -9.8], [4, -5]]], 1.6, 3.4, 1.4);
        for (const y of [-2, 2.2]) mould.within(placed(moved(1.6, y, 8), spun(0.2)), () => mould.ball({ kind, colour: "#7cc0f2" }, 0, 0, 0, 3.4, 1.5, 0.9));
        mould.ball({ kind, colour: "#ffffff" }, -7, -1.6, 7, 2.3, 2.3, 1.7);
        mould.ball({ kind, colour: "#1c2733" }, -7.5, -1.6, 8.3, 1.15, 1.15, 0.9);
    } else if (sign === 2) {
        mould.box({ kind: "wood", colour: "#9a6a42" }, 0, 10, 0, 5, 7, 4.6, 1.2);
        for (const [y, wide, up] of [[4.4, 11, 0], [-2, 8.8, 1.6], [-7.6, 6.4, 3]] as const)
            mould.slab({ kind, colour: "#43b063" }, [[[-wide, y + 4], [0, y - 7], [wide, y + 4], [wide * 0.5, y + 5.2], [-wide * 0.5, y + 5.2]]], up, 5, 2.4);
    } else if (sign === 3) {
        mould.ball({ kind: "metal", colour: "#e6a92a" }, 0, 9.6, 4, 2.9, 2.9, 2.9);
        mould.slab({ kind: "enamel", colour: "#ffc531" }, [Array.from({ length: 25 }, (_, step): Flat => {
            const down = step / 24;
            return [-(4.6 + 2.4 * down + (down > 0.7 ? 11 * (down - 0.7) : 0)) * Math.min(1, Math.sqrt(down * 6)), -10.4 + down * 18.4];
        }).concat(Array.from({ length: 25 }, (_, step): Flat => {
            const down = 1 - step / 24;
            return [(4.6 + 2.4 * down + (down > 0.7 ? 11 * (down - 0.7) : 0)) * Math.min(1, Math.sqrt(down * 6)), -10.4 + down * 18.4];
        }))], 0, 8, 5, 5);
        mould.tube({ kind: "metal", colour: "#e6a92a" }, curve([-2.6, -10, 4], [0, -16.4, 4], [2.6, -10, 4]), 1.1, 6);
    } else {
        for (const [x, y] of [[-7, -3], [0, -4], [7, -3], [-3.6, 3], [3.8, 3], [0, 9]] as const) mould.ball({ kind, colour: "#8a4fd6" }, x, y, 4.4, 4.4, 4.4, 4.2);
        mould.tube({ kind: "wood", colour: "#8a6a3a" }, [[0, -7, 5], [0.8, -12.4, 6]], 1.2, 6);
        leaf(0.6, -9.4, 6.8, -0.1, 5);
    }
};

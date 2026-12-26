import { mix } from "../Geometry.ts";
import { block, bone, both, clay, cut, egg, limb, sculpt } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { isNight } from "./Focus.ts";
import { curve, litBy, model, roofed, walled, windowed } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { archway, brass, facade, ink, iron, luck, pendant, timber, whole } from "./Props.ts";

export const first: Skin = { kind: "painted", colour: "#ffffff", tint: 1 };
export const second: Skin = { kind: "painted", colour: "#ffffff", tint: 2 };
export const gloss: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
export const steel: Skin = { kind: "metal", colour: "#aeb5bc" };
export const black: Skin = { kind: "enamel", colour: "#3a4350" };
export const cream: Skin = { kind: "painted", colour: "#f4ecdf" };
const wooden: Skin = { kind: "wood", colour: "#b98a5a", tint: 1 };
const stone: Skin = { kind: "stone", colour: "#ffffff", tint: 1 };
export const of = <Each>(all: readonly Each[], place: number): Each => all[Math.abs(Math.floor(place)) % all.length];
export const ringOf = (reach: number, z = 0, steps = 24, from = 0, to = whole): Vec[] => Array.from({ length: steps + 1 }, (_, step): Vec => [Math.cos(mix(from, to, step / steps)) * reach, Math.sin(mix(from, to, step / steps)) * reach, z]);
export const blossoms = ["#ee6a8d", "#f6c445", "#fff3e2", "#a583d6", "#f08a4b", "#e2504a"];
export const shine = (lit: boolean, colour = "#ffe2a0", power = 0.85): Skin => ({ kind: "glow", colour, glow: lit ? power : 0.1 });

export const pane = (mould: Mould, skin: Skin, x: number, y: number, z: number, wide: number, high: number, way: 0 | 1 | -1 = 0): void => {
    mould.wear(skin);
    const [half, cut, from] = [wide / 2, Math.min(wide, high) * 0.16, mould.corners];
    for (const [along, up] of [[cut - half, 0], [half - cut, 0], [half, cut], [half, high - cut], [half - cut, high], [cut - half, high], [-half, high - cut], [-half, cut]]) way ? mould.corner(x, y + along, z + up, way, 0, 0) : mould.corner(x + along, y, z + up, 0, 1, 0);
    for (let place = 1; place < 7; place++) mould.face(from, from + place, from + place + 1);
};
export const leafy = (mould: Mould, skin: Skin, x: number, y: number, z: number, wide: number, deep: number, high: number, seed: number, square = 0.3, rough = 0.09): void => {
    const [sides, rings] = [44, 17];
    const power = (value: number) => Math.sign(value) * Math.abs(value) ** square;
    const spotOf = (side: number, ring: number): Vec => {
        const [turn, rise] = [(side / sides) * whole, (ring / (rings - 1) - 0.5) * Math.PI];
        const [outX, outY, up] = [power(Math.cos(turn)) * power(Math.cos(rise)), power(Math.sin(turn)) * power(Math.cos(rise)), power(Math.sin(rise))];
        const swell = 1 + rough * (1.5 * lumps(outX * wide * 0.07 + seed, outY * deep * 0.07, up * high * 0.07) + lumps(outX * wide * 0.17, outY * deep * 0.17 + seed, up * high * 0.17));
        return [x + (outX * wide * swell) / 2, y + (outY * deep * swell) / 2, z + (high * (1 + up * swell)) / 2];
    };
    mould.wear(skin);
    mould.weave(sides, rings, (side, ring) => {
        const [near, away] = [Math.max(0, ring - 1), Math.min(rings - 1, ring + 1)];
        const [east, west, north, south] = [spotOf(side + 1, ring), spotOf(side - 1, ring), spotOf(side, away), spotOf(side, near)];
        const [ax, ay, az, bx, by, bz] = [east[0] - west[0], east[1] - west[1], east[2] - west[2], north[0] - south[0], north[1] - south[1], north[2] - south[2]];
        const isPole = ring === 0 || ring === rings - 1;
        mould.corner(...spotOf(side, ring), isPole ? 0 : ay * bz - az * by, isPole ? 0 : az * bx - ax * bz, isPole ? ring - 1 : ax * by - ay * bx);
    }, true);
};
export const blossom = (mould: Mould, skin: Skin, x: number, y: number, z: number, reach: number): void => {
    mould.ball(skin, x, y, z, reach, reach, reach * 0.62);
    mould.ball({ kind: "clay", colour: "#f7cf57" }, x, y + reach * 0.18, z + reach * 0.42, reach * 0.42, reach * 0.42, reach * 0.34);
};

const long = 60;
const fences = {
    pickets: {
        post: (mould: Mould) => {
            mould.box(first, 0, 0, -3, 6.6, 6.6, 38, 1.4);
            mould.box(first, 0, 0, 34, 9, 9, 2.8, 1.1);
            mould.ball(first, 0, 0, 39.6, 3.5);
        },
        panel: (mould: Mould, variant: number) => {
            for (const up of [8, 23]) mould.box({ ...first, colour: "#e4ded4" }, 30, -2, up, 60, 2.8, 4.8, 0.9);
            for (let picket = 0; picket < 6; picket++) facade(mould, 8.6 + picket * 8.6, 0, 1.6, () => mould.within(spun((luck(variant, picket) - 0.5) * 0.07), () => {
                const high = 30.4 + 3 * luck(variant + 3, picket);
                mould.slab({ ...first, along: 1 }, [[[-3, 0], [-3, 3.6 - high], [-1, -high], [1, -high], [3, 3.6 - high], [3, 0]]], 0, 2.8, 0.9);
            }));
        },
    },
    rails: {
        post: (mould: Mould) => mould.post(wooden, 0, 0, -3, 4.4, 42, 1.4, 3.9),
        panel: (mould: Mould, variant: number) => {
            for (const [rail, up] of [12, 28].entries()) {
                const slipped = variant === 2 && rail === 1 ? 19 : 0;
                mould.tube({ ...wooden, colour: of(["#c79a68", "#b5875a", "#cfa474"], variant + rail) }, [[-3, -1 - rail, up + 1], [30, -1.6, up - 0.6 - slipped * 0.5], [63, -1 - rail, up + 1 - slipped]], (share) => 3 + 0.5 * Math.sin(share * 9 + variant), 8);
            }
        },
    },
    railings: {
        post: (mould: Mould) => {
            mould.box(gloss, 0, 0, -3, 6, 6, 42, 1.2);
            mould.box(gloss, 0, 0, 38, 8.4, 8.4, 2.4, 1);
            mould.ball(gloss, 0, 0, 43.6, 3.7);
        },
        panel: (mould: Mould, variant: number) => {
            for (const up of [5, 31]) mould.box(gloss, 30, 0, up, 60, 2.4, 2, 0.7);
            for (let bar = 0; bar < 6; bar++) {
                const x = 8.6 + bar * 8.6;
                mould.tube(gloss, [[x, 0, 1], [x, 0, 36]], 1, 6);
                mould.lathe(gloss, x, 0, 35.4, eased([[0, 0], [2.2, 2.4], [0, 7.6]], [0, 0.8, 0], 2), 8);
                if (variant && bar < 5) mould.within(placed(moved(x + 4.3, 0, variant === 1 ? 26 : 18), spun(Math.PI / 2, 0)), () => mould.tube(gloss, ringOf(3.6, 0, 12), 0.8, 5));
            }
        },
    },
    boards: {
        post: (mould: Mould) => mould.box({ ...wooden, colour: "#8d6440", along: 2 }, 0, -3, -3, 6.4, 6.4, 50, 1.2),
        panel: (mould: Mould, variant: number) => {
            for (const up of [9, 34]) mould.box({ ...wooden, colour: "#8d6440" }, 30, -2.6, up, 60, 3, 5, 0.8);
            for (let board = 0; board < 6; board++) {
                const high = (variant === 2 && board === 3 ? 34 : 46) + 5 * luck(variant + 5, board);
                const x = 5 + board * 10;
                facade(mould, x, 0.6, 0.6, () => mould.within(spun((luck(variant + 8, board) - 0.5) * 0.045), () => mould.slab({ ...wooden, colour: of(["#c4955f", "#b7884f", "#cda26e", "#bd8f5c"], board * 3 + variant), along: 1 }, [[[-4.7, 0], [-4.7, 2.4 - high], [-2.6, -high], [2.8, -high], [4.7, 1.6 - high], [4.7, 0]]], 0, 2.8, 0.8)));
                for (const up of [11.5, 36.5]) if (up < high) mould.ball(iron, x + (luck(board, up) - 0.5) * 2, 3.6, up, 0.8, 0.5, 0.8);
            }
            if (variant === 1) mould.ball({ ...ink, colour: "#4a3323" }, 24.6, 3.3, 30, 1.7, 0.4, 2.1);
        },
    },
    wattle: {
        post: (mould: Mould) => mould.tube({ ...wooden, colour: "#8f6b48", along: 2 }, [[0, 0, -3], [0.6, 0, 40]], (share) => 3.2 - 0.7 * share, 8),
        panel: (mould: Mould, variant: number) => {
            for (let stake = 1; stake < 5; stake++) mould.tube({ ...wooden, colour: "#8f6b48", along: 2 }, [[stake * 12, 0, -2], [stake * 12 + (luck(variant, stake) - 0.5) * 2.4, 0, 33 + 6 * luck(variant + 2, stake)]], 2, 7);
            for (let rod = 0; rod < 8; rod++) mould.tube({ ...wooden, colour: of(["#b78f63", "#a67d53", "#c5a175"], rod + variant) }, Array.from({ length: 21 }, (_, step): Vec => [step * 3.05 - 0.5, 2.3 * Math.sin(((step - 4) / 4) * Math.PI + (rod % 2) * Math.PI), 3.4 + rod * 3.7 + 0.8 * Math.sin(step * 0.6 + rod * 2 + variant)]), 2, 6);
        },
    },
    mesh: {
        post: (mould: Mould) => {
            mould.post({ ...gloss, along: 2 }, 0, 0, -3, 2.4, 73, 0.8);
            mould.ball(gloss, 0, 0, 70.4, 2.9, 2.9, 2);
        },
        panel: (mould: Mould) => {
            for (const up of [5, 66]) mould.tube(gloss, [[0, 0, up], [60, 0, up]], 1.3, 6);
            for (let wire = -6; wire < 6; wire++) for (const way of [1, -1]) {
                const from = wire * 10 + 4;
                const [low, high] = [Math.max(0, from), Math.min(60, from + 61)];
                if (high - low > 4) mould.tube(steel, [[way > 0 ? low : 60 - low, way * 0.4, 5 + low - from], [way > 0 ? high : 60 - high, way * 0.4, 5 + high - from]], 0.5, 4);
            }
        },
    },
    rope: {
        post: (mould: Mould) => {
            mould.lathe(brass, 0, 0, 0, eased([[0, 0], [8.4, 0], [8, 2.4], [2, 4], [1.5, 34], [3, 36], [0, 36.6]], [0, 1, 1, 2, 1, 1, 0]));
            mould.ball(brass, 0, 0, 39.6, 3.7);
        },
        panel: (mould: Mould) => {
            pendant(mould, { kind: "felt", colour: "#ffffff", tint: 1 }, [4, 0, 32.4], [56, 0, 32.4], 11, 2.4, 16);
            for (const side of [2.6, 57.4]) mould.ball(brass, side, 0, 32.6, 2.3, 2.7, 2.7);
        },
    },
    barrier: {
        post: () => {},
        panel: (mould: Mould) => {
            const bend = (x: number, z: number, from: number): Vec[] => Array.from({ length: 5 }, (_, step): Vec => [x + Math.cos(from - (step / 4) * (Math.PI / 2)) * 6, 0, z + Math.sin(from - (step / 4) * (Math.PI / 2)) * 6]);
            mould.tube(steel, [[2, 0, 6], ...bend(8, 38, Math.PI), ...bend(52, 38, Math.PI / 2), [58, 0, 6]], 1.7, 8);
            mould.tube(steel, [[2, 0, 9], [58, 0, 9]], 1.4, 7);
            for (let bar = 1; bar < 8; bar++) mould.tube(steel, [[2 + bar * 7, 0, 9], [2 + bar * 7, 0, 43.4]], 0.9, 5);
            for (const x of [9, 51]) mould.tube(steel, [[x, -11, 0.8], [x, -7, 4], [x, 0, 8], [x, 7, 4], [x, 11, 0.8]], 1.5, 7);
            mould.box(first, 30, 0.6, 20, 30, 2.4, 12, 1);
        },
    },
    wall: {
        post: () => {},
        panel: (mould: Mould, variant: number) => {
            for (let row = 0; row < 3; row++) for (let block = 0; block < 4; block++) {
                const shade = 214 + 41 * luck(variant * 5 + row, block);
                mould.blob({ ...stone, colour: `rgb(${shade}, ${shade}, ${shade})` }, 7.5 + block * 15 + (row % 2) * 6 - 3, (luck(row, block + variant) - 0.5) * 2, 4.6 + row * 8, 9, 8.6, 5.6, 0.3, variant * 13 + row * 5 + block, 1.3, 14);
            }
            for (let cap = 0; cap < 3; cap++) mould.within(placed(moved(10 + cap * 20, 0, 25), spun((luck(variant, cap + 40) - 0.5) * 0.08, 1)), () => mould.box({ ...stone, colour: of(["#ffffff", "#ededed", "#e2e2e2"], cap + variant) }, 0, 0, 0, 20.6, 19, 5.4, 2));
        },
    },
    balustrade: {
        post: (mould: Mould) => {
            mould.box(stone, 0, 0, -2, 14, 14, 6, 1.4);
            mould.box(stone, 0, 0, 3, 11, 11, 27, 1);
            mould.box(stone, 0, 0, 28, 14.6, 14.6, 4, 1.4);
            mould.lathe(stone, 0, 0, 31, eased([[0, 0], [4, 0], [2.2, 3], [5.4, 8], [4.4, 12], [0, 14]], [0, 0.8, 1.4, 3, 3, 0]), 20);
        },
        panel: (mould: Mould) => {
            mould.box(stone, 30, 0, -1, 60, 11, 6, 1.4);
            for (let baluster = 0; baluster < 5; baluster++) mould.lathe(stone, 11 + baluster * 9.5, 0, 4, eased([[0, 0], [3, 0], [3, 2], [1.7, 3.4], [3.4, 9], [1.6, 16], [1.6, 18.6], [3, 20], [3, 22], [0, 22]], [0, 0.6, 0.6, 1, 4, 3, 1, 0.6, 0.6, 0]), 14);
            mould.box(stone, 30, 0, 25, 60, 12.4, 5, 1.8);
        },
    },
    hedge: { post: () => {}, panel: (mould: Mould, variant: number) => leafy(mould, { kind: "foliage", colour: of(["#ffffff", "#ececec", "#f6f6f6"], variant), tint: 1 }, 30, 0, -1.5, 64, 22 + variant, 31 + variant * 1.4, variant * 9.7) },
} as const;
export type Fence = keyof typeof fences;
export const fence = (kind: Fence, variant = 0): Mould => model(`out fence ${kind} ${variant % 3}`, (mould) => fences[kind].panel(mould, variant % 3));
const fencePost = (kind: Fence): Mould => model(`out fence post ${kind}`, (mould) => fences[kind].post(mould));
export const fenced = (toys: Diorama, kind: Fence, spots: readonly Flat[], { size = 1, tint = "#ffffff", seed = 1 }: { size?: number; tint?: string; seed?: number } = {}): void => {
    const frameAt = (x: number, y: number, turn: number) => placed(moved(x, y, toys.heightAt(x, y)), sized(size, size * toys.squash, size * toys.squash), spun(turn));
    spots.slice(1).forEach(([toX, toY], part) => {
        const [fromX, fromY] = spots[part];
        const [wayX, wayY] = [toX - fromX, (toY - fromY) / toys.squash];
        const [turn, far] = [Math.atan2(wayY, wayX), Math.hypot(wayX, wayY) / size];
        const count = Math.max(1, Math.round(far / long));
        for (let panel = 0; panel <= count; panel++) {
            const frame = frameAt(mix(fromX, toX, panel / count), mix(fromY, toY, panel / count), turn);
            if (panel < count) toys.copy(fence(kind, Math.floor(luck(seed + part * 3, panel) * 2.999)), placed(frame, sized(far / count / long, 1, 1)), tint, tint, (panel * 7.3 + part) % 29);
            if (panel < count || part === spots.length - 2) toys.copy(fencePost(kind), frame, tint);
        }
    });
    toys.top = Math.max(toys.top, 80 * size);
};

export const streetLamp = (variant: number, lit = true): Mould =>
    model(`out streetLamp${variant % 3}${lit}`, (mould) => {
        const [lampX, lampY, lampZ] = ([[36, 8, 118], [0, 12, 96], [26, 8, 66]] as const)[variant % 3];
        const isLit = litBy(mould, lit, lampX, lampY, lampZ, 240);
        if (variant % 3 === 0) {
            mould.lathe(gloss, 0, 0, -1, eased([[0, 0], [7.6, 0], [6.6, 7], [3.4, 12], [2.3, 96], [0, 98]], [0, 1.4, 3, 4, 1, 0]));
            mould.tube(gloss, curve([0, 0, 92], [0, 0, 124], [30, 0, 122], 14), (share) => 2.3 - 0.6 * share, 9);
            mould.within(placed(moved(36, 0, 120.6), spun(0.1, 1)), () => {
                mould.ball(gloss, 0, 0, 1.8, 13.6, 6.8, 3.8);
                mould.ball(shine(isLit), 0, 0, -0.7, 10.8, 5.3, 2.8);
            });
            mould.box(gloss, 0, 2.4, 14, 5, 3, 12, 1);
        } else if (variant % 3 === 1) {
            mould.lathe(gloss, 0, 0, -1, eased([[0, 0], [10, 0], [9, 5], [5, 10], [6, 15], [2.9, 20], [2.3, 82], [4.4, 85], [2.2, 90], [0, 91]], [0, 1.4, 2, 2, 2, 3, 1, 1.4, 1, 0]));
            for (const side of [-1, 1]) {
                mould.tube(gloss, curve([0, 0, 72], [side * 22, 0, 70], [side * 21, 0, 90], 10), 1.5, 8);
                mould.within(placed(moved(side * 8.6, 0, 80), spun(Math.PI / 2, 0)), () => mould.tube(gloss, ringOf(4.4, 0, 14), 1, 6));
                mould.lathe(gloss, side * 21, 0, 88, eased([[0, 0], [3, 0], [6, 5], [0, 5]], [0, 1, 0.8, 0]), 16);
                mould.ball(shine(isLit, "#fff0cc"), side * 21, 0, 100.4, 9);
                mould.lathe(brass, side * 21, 0, 108.4, eased([[0, 0], [3, 0], [0, 4.6]], [0, 0.8, 0]), 12);
            }
            mould.lathe(gloss, 0, 0, 89, eased([[0, 0], [3, 0], [6.6, 6], [0, 6]], [0, 1, 0.8, 0]), 16);
            mould.ball(shine(isLit, "#fff0cc"), 0, 0, 103.6, 10.4);
            mould.lathe(brass, 0, 0, 113, eased([[0, 0], [3.4, 0], [0, 6]], [0, 0.8, 0]), 12);
        } else {
            mould.box({ ...wooden, along: 2 }, 0, 0, -3, 7, 7, 103, 1.8);
            mould.box(wooden, 12, 0, 88, 38, 5, 5.4, 1.4);
            mould.tube(wooden, [[2, 0, 70], [19, 0, 88]], 2, 7);
            mould.box({ ...stone, colour: "#a79f92", tint: 0 }, 0, 0, -2, 13, 13, 6, 2);
            mould.tube(black, [[26, 0, 90], [26, 0, 80]], 0.8, 5);
            mould.lathe(black, 26, 0, 74.6, eased([[0, 0], [8, 0], [2.4, 6.4], [0, 7]], [0, 0.9, 1.2, 0]), 12);
            mould.lathe(shine(isLit), 26, 0, 61.4, eased([[0, 0], [4.6, 0], [6, 12], [0, 12.6]], [0, 1, 1, 0]), 12);
            mould.lathe(black, 26, 0, 58.6, eased([[0, 0], [5.4, 0], [5.4, 2.6], [0, 2.6]], 0.8), 12);
            for (let bar = 0; bar < 4; bar++) mould.tube(black, [[26 + Math.cos(bar * 1.571 + 0.785) * 5, Math.sin(bar * 1.571 + 0.785) * 5, 61], [26 + Math.cos(bar * 1.571 + 0.785) * 6.6, Math.sin(bar * 1.571 + 0.785) * 6.6, 75]], 0.6, 5);
        }
    });

export const seat = (variant: number): Mould =>
    model(`out seat${variant % 3}`, (mould) => {
        if (variant % 3 === 0) {
            for (const side of [-1, 1]) {
                mould.box(stone, side * 27, 0, -1, 11, 21, 7, 2);
                mould.box(stone, side * 27, 0, 4, 7.6, 15, 15, 2.6);
                mould.box(stone, side * 27, 0, 16, 11, 21, 4.4, 1.8);
            }
            mould.box(stone, 0, 0, 19.4, 84, 27, 7, 2.6);
        } else if (variant % 3 === 1) {
            for (const side of [-1, 1]) mould.within(placed(moved(side * 24, 11, 5.4), spun(Math.PI / 2, 0)), () => mould.post({ kind: "wood", colour: "#8a6343" }, 0, 0, 0, 6.4, 22, 1.4));
            mould.within(placed(moved(-43, 0, 20.4), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "wood", colour: "#8a6343", along: 2 }, 0, 0, 0, eased([[0, 0], [12.6, 0], [12, 86], [0, 86]], 1.2), 16, Math.PI * 2));
            mould.box({ kind: "wood", colour: "#e0b981" }, 0, 0, 21.6, 85, 25.4, 12.4, 1.4);
        } else {
            for (const side of [-1, 1]) mould.box({ ...stone, colour: "#b9b4ab", tint: 0 }, side * 32, 0, -1, 9, 25, 20, 2.4);
            for (let slat = 0; slat < 4; slat++) mould.box(wooden, (luck(slat, 3) - 0.5) * 1.4, -9.6 + slat * 6.4, 18.6, 92, 5.4, 4, 1.4);
        }
    });

export const bin = (variant: 0 | 1): Mould =>
    model(`out bin${variant}`, (mould) => {
        if (variant === 0) {
            mould.lathe({ ...ink, colour: "#3c3a3c" }, 0, 0, 0, eased([[0, 0], [10.8, 0], [10.8, 32], [9.6, 32], [9.6, 21], [0, 20]], [0, 1, 0.3, 0.3, 1, 0]));
            for (let stave = 0; stave < 13; stave++) mould.within(placed(spun((stave / 13) * whole), moved(12, 0, 1.4)), () => mould.box({ ...wooden, along: 2, colour: of(["#b98a5a", "#c89a68", "#ad7f50"], stave) }, 0, 0, 0, 2.2, 5, 30, 0.9));
            for (const up of [7, 25]) mould.tube(black, ringOf(13.4, up, 26), 1.1, 6);
            mould.lathe(black, 0, 0, 31, eased([[8.6, 0], [14.4, 0], [13.4, 3.6], [8.6, 3.6]], 1.2));
        } else {
            mould.lathe(gloss, 0, 0, 0, eased([[0, 0], [11, 0], [13, 6], [13, 32], [0, 32]], [0, 2, 3, 1, 0]));
            mould.lathe(steel, 0, 0, 31, eased([[0, 0], [14.2, 0], [14.2, 3.4], [0, 3.4]], 1));
            mould.lathe(gloss, 0, 0, 34, eased([[0, 0], [13, 0], [12, 9], [6, 14.6], [0, 15.4]], [0, 1, 6, 5, 0], 5));
            facade(mould, 0, 11.6, 39, () => mould.box(ink, 0, 0, 0, 13, 6, 2, 0.8));
            for (const up of [10, 20]) mould.lathe(steel, 0, 0, up, eased([[12.6, 0], [13.7, 0], [13.7, 2.2], [12.6, 2.2]], 0.5));
        }
    });

const beam = (mould: Mould, x: number, y: number, z: number, reach: number, lit: boolean, tip = 0.35, turn = 0): void =>
    mould.within(placed(moved(x, y, z), spun(turn), spun(-Math.PI / 2 - tip, 0)), () => {
        mould.lathe(black, 0, 0, -reach * 0.95, eased([[0, 0], [reach * 0.55, 0], [reach, reach * 0.85], [reach, reach * 1.1], [reach * 0.8, reach * 1.1], [reach * 0.8, reach * 0.9]], [0, reach * 0.3, reach * 0.3, 0.8, 0.8, 0]), 20);
        mould.lathe(shine(lit, "#fff3cf"), 0, 0, 0, eased([[0, reach * 0.18], [reach * 0.5, reach * 0.12], [reach * 0.82, -reach * 0.05]], reach * 0.4), 20);
    });
export const floodlight = (): Mould =>
    model("out floodlight", (mould) => {
        for (let leg = 0; leg < 3; leg++) mould.tube(black, [[0, 0, 34], [Math.cos(leg * 2.094 + 0.52) * 17, Math.sin(leg * 2.094 + 0.52) * 17, 0.6]], 1.5, 7);
        mould.tube(steel, [[0, 0, 28], [0, 0, 62]], 1.7, 8);
        mould.box(black, 0, 0, 60, 30, 3.4, 3.4, 1);
        for (const x of [-11, 11]) beam(mould, x, 5, 68, 8.4, true, 0.2, x * 0.02);
    });

const cloths = ["#e2574c", "#f0b43c", "#4c9fc4", "#5fae6e", "#f4ecdf", "#9a78c4"];
const pennon = (): Mould =>
    model("out pennon", (mould) => facade(mould, 0, 0, 0, () => mould.slab({ kind: "felt", colour: "#ffffff", tint: 1 }, [[[-6.6, -0.6], [6.6, -0.6], [0.8, 16], [-0.8, 16]]], -0.9, 1.8, 0.8)));
const bulbOn = (lit: boolean): Mould =>
    model(`out strung bulb${lit}`, (mould) => {
        mould.lathe(black, 0, 0, -4, eased([[0, 0], [2, 0], [1.6, 4], [0, 4.4]], 0.6), 10);
        mould.ball(lit ? { kind: "glow", colour: "#ffffff", tint: 1, glow: 0.45 } : { kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, -7.2, 3.5, 3.5, 4.4);
    });
export const paperLantern = (variant: number, lit = true): Mould =>
    model(`out paperLantern${variant % 3}${lit}`, (mould) => {
        const paper: Skin = lit ? { kind: "glow", colour: "#ffffff", tint: 1, glow: 0.3 } : { kind: "paper", colour: "#ffffff", tint: 1 };
        const [wide, high, square] = ([[15, 26, 1], [11.6, 34, 0.45], [14, 32, 1.5]] as const)[variant % 3];
        const rings = 25;
        mould.lathe(paper, 0, 0, 9, Array.from({ length: rings }, (_, ring) => {
            const turn = (ring / (rings - 1)) * 2.5 - 1.25;
            return [wide * (Math.cos(turn) ** square) * (1 + (ring % 3 ? 0 : 0.035)), (high * (1 + Math.sin(turn) / Math.sin(1.25))) / 2, Math.cos(turn), Math.sin(turn)] as const;
        }), 28);
        for (let hoop = 1; hoop < 7; hoop++) { const turn = (hoop / 7) * 2.5 - 1.25; mould.tube({ kind: "paper", colour: "#b9b9b9", tint: 1 }, ringOf(wide * Math.cos(turn) ** square, 9 + (high * (1 + Math.sin(turn) / Math.sin(1.25))) / 2, 28), 0.55, 4); }
        for (const up of [7.4, high + 7.6]) mould.lathe({ kind: "painted", colour: "#ffffff", tint: 2 }, 0, 0, up, eased([[0, 0], [wide * 0.42, 0], [wide * 0.42, 3], [0, 3]], 0.8), 18);
        mould.tube({ kind: "cloth", colour: "#ffffff", tint: 2 }, [[0, 0, 8], [0.4, 0, 0.6]], (share) => 0.7 + 1.2 * share, 7);
        mould.within(placed(moved(0, 0, high + 12), spun(Math.PI / 2, 0)), () => mould.tube(iron, ringOf(2.4, 0, 12), 0.6, 5));
    });
export const strung = (toys: Diorama, from: Vec, to: Vec, what: "pennants" | "bulbs" | "lanterns", { sag = 26, size = 1, tones = cloths, lit = true, seed = 1 }: { sag?: number; size?: number; tones?: readonly string[]; lit?: boolean; seed?: number } = {}): void => {
    const [wayX, wayY] = [to[0] - from[0], to[1] - from[1]];
    const at = (share: number): Vec => [from[0] + wayX * share, from[1] + wayY * share, mix(from[2], to[2], share) - 4 * sag * share * (1 - share)];
    const [far, turn] = [Math.hypot(wayX, wayY), Math.atan2(wayY, wayX)];
    const count = Math.max(2, Math.round(far / ({ pennants: 15, bulbs: 24, lanterns: 62 }[what] * size)));
    toys.loose.tube({ kind: "cloth", colour: what === "pennants" ? "#efe6d4" : "#4b4038" }, Array.from({ length: count + 1 }, (_, step) => at(step / count)), 0.8 * size, 5);
    for (let place = 0; place < count; place++) {
        const [[x, y, z], [, , before], [, , after]] = [at((place + 0.5) / count), at(place / count), at((place + 1) / count)];
        const slope = Math.atan2(after - before, far / count);
        const swing = (luck(seed + 7, place) - 0.5) * 0.36;
        const grown = what === "lanterns" ? size * (0.8 + 0.35 * luck(seed, place)) : size;
        const mould = what === "pennants" ? pennon() : what === "bulbs" ? bulbOn(lit) : paperLantern(Math.floor(luck(seed + 3, place) * 2.999), lit);
        const frame = placed(moved(x, y, z - (what === "lanterns" ? 44 * grown : 0)), spun(turn), ...(what === "pennants" ? [spun(-slope, 1), spun(swing, 0)] : [spun(swing * 0.3, 1)]), sized(grown));
        toys.copy(mould, frame, of(tones, place + seed), "#3f3a44", place % 29);
    }
    toys.top = Math.max(toys.top, from[2] + 10, to[2] + 10);
};

const waved = (mould: Mould, skin: Skin, x: number, z: number, wide: number, high: number, swallow = 0): void => mould.sheet(skin, 16, 7, (across, down) => [x + across * wide * (1 - swallow * (1 - Math.abs(down * 2 - 1)) * across), 2.6 * Math.sin(across * 6.2 + down) * (0.3 + across), z - down * high - across * 3.4 + 1.4 * Math.sin(across * 6.2)]);
export const flagpole = (variant: number): Mould =>
    model(`out flagpole${variant % 3}`, (mould) => {
        const cloth: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
        const other: Skin = { kind: "cloth", colour: "#ffffff", tint: 2 };
        mould.lathe({ kind: "stone", colour: "#b9b4ab" }, 0, 0, -2, eased([[0, 0], [9, 0], [7.4, 6], [0, 6]], [0, 1.6, 1.6, 0]), 20);
        if (variant % 3 === 2) {
            mould.tube(steel, curve([0, 0, 2], [0, 0, 96], [22, 0, 108], 12), (share) => 1.9 - share, 8);
            mould.sheet(cloth, 9, 22, (across, down) => {
                const reach = 25 * Math.sin(Math.min(1, 0.1 + down * 1.05) * 1.75) ** 0.7;
                const lean = 21 * (1 - Math.min(1, down * 2.8)) ** 2;
                return [1 + lean + across * reach * (1 - 0.12 * down) - (across > 0.98 ? 0.6 : 0), 2 * Math.sin(across * 3 + down * 5) * across, 107 - down * 84 - across * across * 5];
            });
            mould.sheet(other, 9, 3, (across, down) => [1.4 + across * 22, 0.7 + 2 * Math.sin(across * 3 + 3.4) * across, 52 - down * 11 - across * across * 5]);
            return;
        }
        mould.lathe({ kind: "painted", colour: "#f4ecdf", along: 2 }, 0, 0, 0, eased([[0, 0], [2.5, 0], [1.7, 118], [0, 119]], [0, 0.6, 0.6, 0]), 12);
        mould.ball(brass, 0, 0, 120.6, 3.4);
        if (variant % 3 === 0) {
            waved(mould, cloth, 1.6, 114, 50, 11);
            waved(mould, other, 1.6, 103.4, 50, 11);
            waved(mould, cloth, 1.6, 92.8, 50, 11);
        } else {
            waved(mould, cloth, 1.6, 114, 56, 30, 0.42);
            facade(mould, 17, 2.2, 97.6, () => mould.lathe(other, 0, 0, -0.6, eased([[0, 0], [7.4, 0], [7.4, 1.6], [0, 1.6]], 0.6), 24));
        }
        mould.tube({ kind: "cloth", colour: "#d9cdb8" }, [[2.8, 0, 116], [3.4, 0, 12]], 0.4, 4);
    });

export const balloonBunch = (variant: number): Mould =>
    model(`out balloonBunch${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const count = [3, 5, 8][kind];
        mould.box({ kind: "paper", colour: of(cloths, kind * 2 + 1) }, 0, 0, 0, 11, 11, 9, 1);
        for (const [wide, deep] of [[11.6, 2.4], [2.4, 11.6]]) mould.box({ kind: "cloth", colour: "#f4ecdf" }, 0, 0, -0.2, wide, deep, 9.6, 0.6);
        for (let each = 0; each < count; each++) {
            const [turn, far] = [each * 2.4 + kind, 9.4 * Math.sqrt(each + 0.3)];
            const [x, y, z] = [Math.cos(turn) * far, Math.sin(turn) * far * 0.7, 72 + kind * 8 + 14 * luck(kind + 5, each) - far * 0.8];
            const tone: Skin = { kind: "enamel", colour: of(["#e2574c", "#f0b43c", "#4c9fc4", "#5fae6e", "#e588ab", "#9a78c4"], each + kind * 2) };
            mould.tube({ kind: "clay", colour: "#efe6d4" }, curve([0, 0, 9], [x * 0.2, y * 0.2, 40], [x, y, z - 15], 8), 0.5, 4);
            mould.ball(tone, x, y, z, 11.4, 11.4, 13.4);
            mould.lathe(tone, x, y, z - 16, eased([[0, 0], [2.6, 0], [0.6, 3.6], [0, 4]], 0.5), 8);
        }
    });

const sheeted = (wide: number, high: number): Flat[] => [[-wide / 2, 0], [wide / 2, 0], [wide / 2, high], [-wide / 2, high]];
export const signpost = (variant: 0 | 3): Mould =>
    model(`out signpost${variant}`, (mould) => {
        if (variant === 0) {
            for (const side of [-1, 1]) mould.box({ kind: "wood", colour: "#8d6440", along: 2 }, side * 31, 0, -3, 6, 6, 72, 1.4);
            mould.box({ kind: "wood", colour: "#b98a5a" }, 0, 0, 25, 58, 4, 38, 1.2);
            mould.box({ kind: "felt", colour: "#cba36c" }, 0, 1.4, 28, 53, 2.6, 32, 0.8);
            for (const [x, top, wide, high, tone, tilt] of [[-16, 57, 15, 21, "#fbf3e2", -0.06], [1, 58, 14, 11, "#f3cf72", 0.07], [17, 56, 14, 18, "#a9d5e2", -0.04], [1, 43, 13, 12, "#efa59f", 0.05]] as const) facade(mould, x, 2.8, top, () => mould.within(spun(tilt), () => {
                mould.slab({ kind: "paper", colour: tone }, [sheeted(wide, high)], 0, 0.9, 0.4);
                for (let line = 0; line < 3; line++) mould.box({ ...ink, colour: "#6d6672" }, line === 2 ? -wide * 0.12 : 0, 4 + line * 2.6, 0.7, wide * (line === 2 ? 0.42 : 0.66), 0.9, 0.5, 0.2);
                mould.ball({ kind: "enamel", colour: "#d8453c" }, 0, 1.4, 1.2, 1.2);
            }));
            for (const side of [-1, 1]) mould.within(placed(moved(0, 0, 73), sized(1, side, 1), spun(-0.62, 0)), () => { mould.box(first, 0, 7.4, 0, 78, 17, 3, 1.2); mould.box({ ...first, colour: "#dddddd" }, 0, 10, 2.2, 79, 10, 2.4, 1.1); });
        } else {
            mould.lathe(gloss, 0, 0, -1, eased([[0, 0], [7, 0], [6, 6], [2.6, 10], [2.2, 92], [0, 93]], [0, 1.4, 2, 2, 1, 0]));
            mould.ball(brass, 0, 0, 95, 3.6);
            for (const [z, turn, flip] of [[80, 0.16, 1], [68, -0.24, -1], [56, 0.42, 1]] as const) mould.within(placed(moved(0, 0, z), spun(turn), sized(flip, 1, 1)), () => facade(mould, 0, 1.6, 5, () => {
                mould.slab(gloss, [[[-7, 0], [36, 0], [43, 5.4], [36, 10.8], [-7, 10.8]]], 0, 2.6, 1.1);
                mould.slab(cream, [[[-5, 1.8], [35, 1.8], [39.6, 5.4], [35, 9], [-5, 9]]], 1.6, 1.6, 0.5);
                mould.box({ ...ink, colour: "#6d6672" }, 14, 5.4, 2.7, 26, 1.7, 0.7, 0.3);
            }));
        }
    });

export const water: Skin = { kind: "water", colour: "#5fc3dc" };
const spray: Skin = { kind: "glass", colour: "#dcf3fa" };
const poured = (mould: Mould, count: number, from: Flat, to: Flat, up: number, thick: number, turned = 0): void => {
    for (let jet = 0; jet < count; jet++) mould.within(spun((jet / count) * whole + turned), () => {
        const on = (share: number): Vec => [mix(from[0], to[0], share), 0, mix(from[1], to[1], share ** 2) + 4 * up * share * (1 - share)];
        mould.tube(spray, Array.from({ length: 6 }, (_, step) => on(step * 0.1)), (share) => thick * (1.2 - 0.6 * share), 6);
        for (let drop = 0; drop < 7; drop++) mould.ball(spray, ...on(0.55 + drop * 0.07 - 0.03 * luck(jet, drop + 5)), ...((size) => [size, size, size * 1.5] as const)(thick * (1.3 - 0.5 * luck(jet + 3, drop))));
        for (let drop = 0; drop < 3; drop++) mould.ball({ kind: "cotton", colour: "#f2fbfd" }, to[0] + (luck(jet, drop) - 0.5) * 7, (luck(jet + 9, drop) - 0.5) * 9, to[1] + 0.6, 2 - drop * 0.3, 2 - drop * 0.3, 1.2);
    });
};
export const fountain = (): Mould =>
    model("out fountain", (mould) => {
        const pool = (reach: number, high: number) => {
            mould.lathe(stone, 0, 0, -2, eased([[0, 0], [reach + 7, 0], [reach + 7, 5], [reach + 2, 8], [reach + 1, high - 5], [reach + 6, high - 3], [reach + 6, high + 2], [reach - 5, high + 2], [reach - 5, high - 9], [0, high - 9]], [0, 1.6, 1.6, 2, 2, 1.6, 2, 2, 1, 0]), 56);
            mould.lathe(water, 0, 0, high - 6, eased([[0, 0], [reach - 4.6, 0]], 0), 48);
            for (let ring = 0; ring < 2; ring++) mould.tube({ kind: "glass", colour: "#a9e2ee" }, ringOf(reach * (0.4 + ring * 0.3), high - 5.8, 40), 0.5, 4);
        };
        pool(62, 22);
        mould.lathe(stone, 0, 0, 10, eased([[0, 0], [17, 0], [14, 8], [6, 12], [8, 22], [5, 32], [10, 38], [28, 46], [30, 51], [25, 51], [6, 44], [0, 44]], [0, 2, 3, 4, 5, 4, 5, 3, 1.4, 1, 6, 0]), 40);
        mould.lathe(water, 0, 0, 58.6, eased([[0, 0], [26, 0]], 0), 32);
        mould.lathe(stone, 0, 0, 52, eased([[0, 0], [5, 2], [4, 12], [6, 17], [15, 23], [16, 27], [12.6, 27], [0, 22]], [0, 2, 4, 4, 3, 1, 2, 0]), 32);
        mould.lathe(water, 0, 0, 76.4, eased([[0, 0], [13.4, 0]], 0), 24);
        mould.lathe(stone, 0, 0, 74, eased([[0, 0], [3.4, 0], [3, 5], [5.6, 10], [3, 17], [0, 19]], [0, 1, 2, 4, 3, 0]), 20);
        poured(mould, 7, [13, 78], [22, 59], 2.6, 1, 0.2);
        poured(mould, 11, [28, 60], [46, 17], 4, 1.3);
    });

const plinth = (mould: Mould, wide: number, high: number): void => {
    mould.box(stone, 0, 0, -2, wide + 9, wide + 9, 7, 1.8);
    mould.box({ ...stone, colour: "#ececec" }, 0, 0, 3, wide, wide, high - 5, 1.2);
    mould.box(stone, 0, 0, high - 4, wide + 6, wide + 6, 5, 1.8);
    facade(mould, 0, wide / 2, high * 0.72, () => mould.box({ ...stone, colour: "#d2d2d2" }, 0, 3, -0.6, wide * 0.62, high * 0.34, 1.6, 0.7));
};
export const statue = (variant: number): Mould =>
    model(`out statue${variant % 3}`, (mould) => {
        if (variant % 3 === 0) {
            plinth(mould, 32, 26);
            mould.within(moved(0, 0, 26), () => sculpt(mould, stone, 1.5, [
                egg(0, 0, 2.6, 13, 11.6, 4), bone([0, 0, 3], [0, 0.6, 31], 11.6, 6.6, 5), egg(0, 0, 40, 7.6, 5.8, 9.6), bone([-6.6, 0, 47], [6.6, 0, 47], 3.4), bone([0, 0, 50], [0, 0.6, 55], 2.6),
                egg(0, 0.8, 59.8, 4.9, 5.2, 6), egg(0, -4, 62, 3.6, 3.2, 3.2), egg(0, 6, 59, 0.9, 1.2, 1.4, 1),
                ...limb([[7.6, 0, 47], [14.8, 2, 45.4], [13.4, 2.6, 57]], 2.7, 2.2), egg(11.6, 1, 64.6, 5.8, 5.8, 6.8, 1), bone([11.6, 1, 70], [11.6, 1, 74.6], 2.6, 3.6, 2),
                ...limb([[-7.6, 0, 47], [-12.6, 2.4, 38.6], [-6.6, 6.8, 34]], 2.7, 2.2),
                ...Array.from({ length: 11 }, (_, fold) => { const turn = (fold / 11) * whole + 0.25; return cut(bone([Math.cos(turn) * 13, Math.sin(turn) * 12.4, 0], [Math.cos(turn) * 8, Math.sin(turn) * 7.6, 27], 1.7, 0.7, 2.4)); }),
            ]));
        } else if (variant % 3 === 1) {
            plinth(mould, 38, 20);
            mould.within(moved(0, -2, 20.6), () => sculpt(mould, stone, 1.6, [
                egg(0, -9, 10, 12, 11, 10.6), bone([0, -6, 12], [0, 4, 32], 10.6, 8.6, 5), ...both((side) => [egg(side * 10, -4, 8.6, 5.2, 9.6, 8.4), egg(side * 11.4, 6, 2.6, 4, 6.6, 3), ...limb([[side * 5.6, 5, 27], [side * 5.8, 9, 13], [side * 6, 10, 2.6]], 3.9, 3.5, 2), egg(side * 6, 12.8, 2.6, 4.1, 5, 3)]),
                egg(0, 3, 42, 14, 9.6, 14.4, 4), egg(0, 10, 44, 8.6, 8.4, 8.8, 2), egg(0, 17.4, 40.6, 4.8, 4.6, 4, 2), ...both((side) => [egg(side * 8.8, 6, 54, 3.2, 2.4, 3.4, 1.4), cut(egg(side * 3.6, 17.8, 47.4, 1.5, 1.6, 1.3, 1)), cut(bone([side * 6, 12, 34], [side * 9.6, 9, 28], 0.8, 0.6, 1))]), egg(0, 21.6, 43, 1.9, 1.2, 1.4, 1),
                ...Array.from({ length: 13 }, (_, lock) => { const turn = (lock / 13) * whole; return egg(Math.cos(turn) * 12.4, 4.6, 42 + Math.sin(turn) * 12.8, 4, 5, 4, 1.4); }),
                ...limb([[4, -19, 5], [13, -18, 3], [19, -10, 3], [19, -1, 3.4]], 2.2, 1.9, 2), egg(18.6, 3, 4, 3, 4.6, 3, 2),
            ]));
        } else {
            mould.lathe(stone, 0, 0, -2, eased([[0, 0], [18, 0], [18, 5], [14, 9], [11, 12], [10, 50], [12.6, 54], [16, 58], [16, 62], [0, 62]], [0, 1.6, 1.6, 2, 2, 2, 2, 1.4, 1.4, 0]), 36);
            for (let flute = 0; flute < 12; flute++) mould.tube({ ...stone, colour: "#dadada" }, [[Math.cos((flute / 12) * whole) * 10.7, Math.sin((flute / 12) * whole) * 10.7, 13], [Math.cos((flute / 12) * whole) * 9.9, Math.sin((flute / 12) * whole) * 9.9, 46]], 1.3, 6);
            mould.within(moved(0, 0, 60), () => sculpt(mould, stone, 1.4, [
                bone([0, 0, 0], [0, 0, 5], 5.6, 4, 2), egg(0, 0, 11.6, 13.6, 7.4, 8.4, 3), cut(block(0, 0, 0.6, 40, 40, 7.6, 0.5, 0)), bone([0, 0, 0], [0, 0, 6], 5, 4.4, 1), bone([0, 0.4, 18], [0, 1, 24], 4.4, 4, 2.6),
                egg(0, 1.6, 31, 6.8, 7.4, 8.6, 2.4), egg(0, 6, 25.4, 4.8, 4, 5.4, 2.4), egg(0, 9.4, 31.4, 1.3, 1.9, 2.4, 1.2), ...both((side) => [egg(side * 3, 7.8, 34.4, 2.2, 1.2, 0.9, 1), cut(egg(side * 2.9, 9, 32.8, 1.2, 1, 0.9, 0.8)), egg(side * 6.8, 1, 30.6, 1.2, 2, 2.6, 1)]),
                ...Array.from({ length: 16 }, (_, curl) => { const turn = curl * 2.4; const up = 0.15 + 0.85 * (curl / 16); return egg(Math.cos(turn) * 6.4 * Math.sqrt(1 - up * up * 0.86), Math.sin(turn) * 6 * Math.sqrt(1 - up * up * 0.86) - 0.8, 33 + up * 6.8, 2.7, 2.7, 2.5, 1.2); }),
                ...Array.from({ length: 6 }, (_, fold) => cut(bone([-10 + fold * 3, 7.6, 5], [-3 + fold * 2.4, 6.4, 17], 0.8, 0.6, 1.4))),
            ]));
        }
    });

export const flowerBed = (variant: number): Mould =>
    model(`out flowerBed${variant % 3}`, (mould) => {
        const [petal, heart]: [Skin, Skin] = [{ kind: "clay", colour: "#ffffff", tint: 1 }, { kind: "clay", colour: "#ffffff", tint: 2 }];
        const leaf: Skin = { kind: "foliage", colour: "#6da24a" };
        const soil: Skin = { kind: "sand", colour: "#7a5638" };
        if (variant % 3 === 0) {
            for (let edge = 0; edge < 20; edge++) mould.within(placed(spun((edge / 20) * whole), moved(45, 0, 1)), () => mould.blob({ kind: "stone", colour: of(["#c9c0b2", "#b5ac9e", "#d6cec0"], edge) }, 0, 0, 1.6, 5.4, 7.2, 5, 0.24, edge * 3, 1.3, 12));
            mould.lathe(soil, 0, 0, 0, eased([[0, 9], [30, 7], [44, 2]], 6), 36);
            mould.blob(leaf, 0, 0, 7, 37, 37, 7.4, 0.3, 3, 3, 34);
            for (let bloom = 0; bloom < 37; bloom++) {
                const ring = bloom < 1 ? 0 : bloom < 7 ? 1 : bloom < 19 ? 2 : 3;
                const turn = ((bloom - [0, 1, 7, 19][ring]) / [1, 6, 12, 18][ring]) * whole + ring * 0.4;
                const far = ring * 11.8 + (luck(bloom, 1) - 0.5) * 2;
                blossom(mould, ring === 2 ? petal : ring === 3 ? heart : { kind: "clay", colour: "#fff3e2" }, Math.cos(turn) * far, Math.sin(turn) * far, 20 - ring * ring * 1.3 + 2 * luck(bloom, 2), 4.6);
            }
        } else if (variant % 3 === 1) {
            for (const side of [-1, 1]) {
                mould.box(wooden, 0, side * 21, -1, 116, 5, 11, 1.4);
                mould.box(wooden, side * 56, 0, -1, 5, 40, 11, 1.4);
                for (const end of [-1, 1]) mould.box({ ...wooden, colour: "#8d6440", along: 2 }, side * 56, end * 20.6, -2, 7, 7, 14, 1.4);
            }
            mould.box(soil, 0, 0, 0, 110, 38, 8, 2);
            for (let bloom = 0; bloom < 27; bloom++) {
                const [x, y] = [(bloom % 9) * 12 - 48 + (luck(bloom, 1) - 0.5) * 3, Math.floor(bloom / 9) * 11 - 11 + (luck(bloom, 2) - 0.5) * 2.4];
                const high = 19 + 4 * luck(bloom, 3);
                mould.tube({ kind: "clay", colour: "#6a9a48" }, [[x, y, 6], [x + 0.6, y, high]], 0.9, 5);
                mould.lathe(bloom % 9 % 2 ? heart : petal, x + 0.6, y, high - 1, eased([[0, 0], [3, 0.6], [4, 5], [2.7, 9], [0, 7.4]], [0, 1.6, 2.4, 0.8, 0], 2), 10);
                for (const side of [-1, 1]) mould.within(placed(moved(x, y, 7), spun(side * 0.5 + bloom, 2), spun(-0.9, 1)), () => mould.ball(leaf, 5, 0, 0, 5.4, 1.8, 0.8));
            }
        } else {
            const loop = Array.from({ length: 40 }, (_, step): Flat => { const turn = (step / 40) * whole; const out = 1 - 0.34 * Math.max(0, -Math.sin(turn)) ** 3; return [Math.cos(turn) * 54, Math.sin(turn) * 27 * out + 8 * Math.cos(turn) ** 2]; });
            mould.slab(soil, [loop], -1, 6, 3);
            for (let edge = 0; edge < 26; edge++) { const [x, y] = loop[Math.floor((edge / 26) * 40)]; mould.blob({ ...leaf, colour: of(["#5b9244", "#6da24a", "#7cb052"], edge) }, x, y, 5, 8, 6.4, 7, 0.3, edge, 1.8, 12); }
            for (let bloom = 0; bloom < 30; bloom++) {
                const [turn, far] = [bloom * 2.4, 0.86 * Math.sqrt((bloom + 0.6) / 30)];
                const [x, y] = [Math.cos(turn) * 49 * far, Math.sin(turn) * 20 * far + 6 * Math.cos(turn) ** 2 * far];
                if (bloom % 2) mould.blob(leaf, x, y, 6, 6.4, 5.6, 4.6, 0.3, bloom, 2, 10);
                blossom(mould, of([petal, heart, { kind: "clay", colour: "#fff3e2" } as Skin], bloom), x, y, 12.4 + 3 * luck(bloom, 4), 4.4);
            }
        }
    });

const straw: Skin = { kind: "cloth", colour: "#e4bd5a" };
export const bale = (variant: number): Mould =>
    model(`out bale${variant % 3}`, (mould) => {
        const stalks = (count: number, spotOf: (stalk: number) => readonly [x: number, y: number, z: number, turn: number]) => {
            for (let stalk = 0; stalk < count; stalk++) { const [x, y, z, turn] = spotOf(stalk); mould.tube({ kind: "clay", colour: of(["#f0d07a", "#d6a945", "#e9c564"], stalk) }, [[x, y, z], [x + Math.cos(turn) * 9, y + Math.sin(turn) * 9, z + (luck(stalk, 5) - 0.3) * 5]], 0.6, 4); }
        };
        if (variant % 3 === 0) {
            mould.within(placed(moved(0, 21, 25), spun(Math.PI / 2, 0)), () => {
                mould.lathe(straw, 0, 0, 0, eased([[0, 0], [25, 0], [25, 42], [0, 42]], [0, 4, 4, 0]), 36);
                mould.tube({ kind: "cloth", colour: "#c99a3d" }, Array.from({ length: 56 }, (_, step): Vec => [Math.cos(step * 0.42) * (2 + step * 0.38), Math.sin(step * 0.42) * (2 + step * 0.38), -0.2]), 0.9, 5);
                for (const up of [12, 30]) mould.tube({ kind: "cloth", colour: "#b98a34" }, ringOf(25.2, up, 32), 0.7, 5);
            });
            stalks(18, (stalk) => [(luck(stalk, 1) - 0.5) * 54, 18 + 9 * luck(stalk, 2), 0.6, stalk * 1.7]);
        } else if (variant % 3 === 1) {
            mould.box(straw, 0, 0, 0, 52, 28, 25, 3.4);
            for (const x of [-14, 14]) mould.box({ kind: "cloth", colour: "#a8573a" }, x, 0, -0.4, 1.8, 28.8, 25.9, 0.8);
            stalks(30, (stalk) => stalk % 2 ? [(luck(stalk, 1) - 0.5) * 48, 12, 4 + 18 * luck(stalk, 2), stalk * 1.1] : [(luck(stalk, 1) - 0.5) * 60, 14 + 5 * luck(stalk, 2), 0.6, stalk * 1.7]);
        } else {
            mould.blob(straw, 0, 0, 14, 34, 27, 28, 0.16, 5, 1.6, 34);
            stalks(60, (stalk) => { const [turn, up] = [stalk * 2.4, luck(stalk, 3)]; const out = Math.sqrt(1 - up * up * 0.9); return [Math.cos(turn) * 33 * out, Math.sin(turn) * 26 * out, 14 + up * 26 - (1 - up) * 10, turn]; });
            mould.tube({ kind: "wood", colour: "#94683f" }, [[16, 10, 30], [42, 14, 78]], 1.6, 7);
        }
    });

export const churn = (): Mould => model("out churn", (mould) => {
    const tin: Skin = { kind: "metal", colour: "#a9b0b4" };
    mould.lathe(tin, 0, 0, 0, eased([[0, 0], [8.4, 0], [9, 2.4], [8.8, 17], [5, 23], [4.8, 26], [6.8, 27], [6.8, 29.4], [2, 30.6], [0, 30.6]], [0, 0.8, 0.8, 2, 1, 0.4, 0.6, 0.6, 0.5, 0]), 22);
    for (const up of [3, 15]) mould.tube({ kind: "metal", colour: "#8a9296" }, ringOf(9, up, 24), 0.7, 5);
    for (const side of [-1, 1]) mould.tube(tin, [[side * 6, 0, 21], [side * 10.4, 0, 22], [side * 9, 0, 16.6]], 0.8, 6);
});

export const sheaves = (): Mould =>
    model("outdoors sheaves", (mould) => {
        for (const x of [-26, 26]) mould.tube(timber, [[x, 0, -3], [x, 0, 40]], 2, 8);
        mould.tube(timber, [[-31, 0, 38], [31, 0, 38]], 1.8, 8);
        for (let sheaf = 0; sheaf < 5; sheaf++) for (const side of [-1, 1]) mould.within(placed(moved(-20 + sheaf * 10, 0, 38), spun(side * 0.3, 0)), () => mould.lathe({ kind: "cloth", colour: ["#ffffff", "#ece4d6", "#f6ecd8"][(sheaf * 2 + side + 3) % 3], tint: 1 }, 0, 0, -23, eased([[0, 0], [5.4, 1], [4, 12], [1.9, 20], [2.6, 25], [0, 25]], [0, 1, 3, 1, 0.6, 0]), 12));
    });
export const trough = (): Mould => model("out trough", (mould) => {
    mould.tube({ kind: "wood", colour: "#8d6746", along: 1 }, [[-46, 0, 6], [46, 0, 6]], 11.4, 18);
    mould.box({ kind: "wood", colour: "#c79d6a", along: 1 }, 0, 0, 15.4, 80, 14, 1.6, 3);
    mould.box({ kind: "water", colour: "#6fc0c6" }, 0, 0, 16.4, 75, 10.4, 1.4, 2);
    mould.box({ ...timber, along: 2 }, -53, -6, -3, 9, 9, 50, 1.6);
    mould.tube({ kind: "wood", colour: "#a87a4b" }, [[-53, -6, 38], [-30, 0, 35]], 2.8, 9);
    for (const [strand, [tone, thick]] of ([["#8fcfe0", 1.3], ["#d9f2f7", 0.8], ["#ffffff", 0.5], ["#b9e4ee", 0.7]] as const).entries()) mould.tube({ kind: "enamel", colour: tone }, Array.from({ length: 13 }, (_, step): Vec => {
        const [fall, turn] = [step / 12, strand * 2.1 + step * 0.42];
        const out = strand ? 0.9 - 0.3 * fall : 0;
        return [-30.6 + 4.6 * Math.sqrt(fall) + out * Math.cos(turn), 0.3 + out * Math.sin(turn), 35.2 - 17.6 * fall];
    }), (share) => thick * (1.15 - 0.4 * share), 7);
    for (const reach of [2.7, 4]) mould.tube({ kind: "enamel", colour: "#d9f2f2" }, ringOf(reach, 17.7, 24).map(([x, y, z]): Vec => [x * 1.6 - 26, y + 0.3, z]), 0.34, 5);
    for (let drop = 0; drop < 9; drop++) mould.ball({ kind: "cotton", colour: "#f4fbfb" }, -26 + 3.2 * Math.cos(drop * 2.4) * (0.5 + 0.7 * luck(drop, 3)), 0.3 + 2 * Math.sin(drop * 2.4), 17.9 + (drop % 3) * 1.3 * luck(drop, 5), 0.6 + 0.8 * luck(drop, 7));
});
export const cheeseFire = (): Mould => model("out cheeseFire", (mould) => {
    mould.blob(clay("#57463c"), 0, 0, -1, 18, 15, 3, 0.2, 2, 1.6, 22);
    for (let at = 0; at < 10; at++) mould.blob({ kind: "stone", colour: of(["#b3a898", "#9c9284", "#c4baa9"], at) }, Math.cos(at * 0.63) * 20, Math.sin(at * 0.63) * 17, 2, 5.6 + luck(at, 1) * 1.8, 5, 4.6, 0.3, at, 1.5, 12);
    for (let log = 0; log < 5; log++) mould.tube({ kind: "wood", colour: of(["#7a5136", "#8f6242"], log), along: 1 }, [[Math.cos(log * 1.26) * 15, Math.sin(log * 1.26) * 13, 2], [Math.cos(log * 1.26 + 3) * 3, 0, 8]], 2.6, 8);
    for (const [x, y, reach, high, tone] of [[-8, 7, 5, 16, "#f4631e"], [8, 8, 5, 18, "#f4631e"], [0, 11, 5.4, 14, "#ffb43a"], [-14, 2, 4, 14, "#fb8a2a"], [14, 3, 4, 12, "#fb8a2a"]] as const) mould.lathe({ kind: "glow", colour: tone, glow: 0.45 }, x, y, 2, eased([[0, 0], [reach, 3], [reach * 0.6, high * 0.6], [0, high]], [0, 2, 3, 0]), 10);
    mould.tube(timber, [[-32, -2, -3], [-32, -2, 62]], 2.8, 9);
    mould.tube(timber, [[-32, -2, 38], [-15, -2, 56]], 1.8, 7);
    mould.tube(timber, [[-37, -2, 56], [6, -2, 56]], 2.4, 9);
    mould.tube(iron, curve([-14, 0, 29], [0, -4, 78], [14, 0, 29], 12), 0.9, 6);
    mould.lathe({ kind: "metal", colour: "#d47c42" }, 0, 0, 11, eased([[0, 0], [9, 1], [14.4, 8], [15, 17], [16.6, 18], [16, 19.6], [13.8, 18], [13.4, 14], [0, 14]], [0, 4, 4, 0.6, 0.6, 0.6, 0.6, 0.6, 0]), 26);
    mould.lathe({ kind: "enamel", colour: "#f1dfb4" }, 0, 0, 25.6, eased([[13.8, 0], [12, 0.8], [0, 1.2]], 0.4), 24);
    mould.tube(timber, [[4, 3, 24], [15, 10, 44]], 1.2, 7);
});

export const sack = (variant: number): Mould =>
    model(`out sack${variant % 4}`, (mould) => {
        const jute: Skin = { kind: "cloth", colour: "#d6b886", tint: 1 };
        const full = (x: number, y: number, wide: number, high: number, seed: number) => mould.blob(jute, x, y, high * 0.42, wide, wide * 0.8, high * 0.5, 0.16, seed, 1.5, 24);
        const tied = (x: number, y: number, z: number) => {
            mould.lathe(jute, x, y, z, eased([[0, 0], [5.4, 0], [2.8, 4.6], [6.6, 10], [5.4, 10], [2, 5]], [0, 1, 2, 0.6, 0.6, 0]), 14);
            mould.tube({ kind: "cloth", colour: "#8a5f34" }, ringOf(3.4, z + 4.4, 14).map(([atX, atY, atZ]): Vec => [x + atX, y + atY, atZ]), 1.1, 6);
        };
        if (variant % 4 === 0) {
            full(0, 0, 15, 36, 2);
            tied(0, 0, 32);
        } else if (variant % 4 === 2) {
            for (const [x, y, z, turn, seed] of [[-13, 4, 0, 0.1, 3], [15, 0, 0, -0.2, 7], [1, -3, 14, 0.05, 11]] as const) mould.within(placed(moved(x, y, z), spun(turn)), () => { mould.blob(jute, 0, 0, 7.6, 15.6, 11.4, 8.2, 0.14, seed, 1.5, 22); for (const side of [-1, 1]) for (const end of [-1, 1]) mould.ball(jute, side * 13, end * 7.4, 7, 3.2, 2.6, 2.2); });
        } else {
            full(-7, 0, 13.4, 33, 4);
            tied(-7, 0, 29);
            full(13, 6, 10.4, 22, 8);
            tied(13, 6, 18.6);
        }
    });

const nightly = ["#ffd98a", "#ffe6b0", "#ffc978"];
const daily = ["#4b6f8f", "#5b82a3", "#43637f"];
export const lamplit = (lit: boolean, seed: number, place: number, share = 0.56): Skin => ((lit || isNight()) && luck(seed, place) < share ? { kind: "glow", colour: of(nightly, place + seed), glow: 0.42 } : { kind: "glass", colour: of(daily, Math.floor(luck(seed + 9, place) * 3.4)) });
export const sash = (mould: Mould, glass: Skin, x: number, y: number, z: number, wide: number, high: number, frame: Skin = cream, bars = 2): void => {
    mould.box(frame, x, y, z - 1.2, wide + 2.8, 1.8, high + 2.4, 0.7);
    pane(mould, glass, x, y + 1.05, z, wide, high);
    if (wide > 4) pane(mould, frame, x, y + 1.3, z, 0.9, high);
    for (let bar = 1; bar < bars; bar++) pane(mould, frame, x, y + 1.3, z + (high / bars) * bar - 0.45, wide, 0.9);
    mould.box(frame, x, y + 0.8, z - 2.6, wide + 4.4, 3.2, 1.7, 0.6);
};
const hipped = (mould: Mould, skin: Skin, z: number, wide: number, deep: number, points: readonly Flat[], round: readonly number[]): void => mould.within(placed(moved(0, 0, z), sized(wide * 0.7071, deep * 0.7071, 1), spun(Math.PI / 4)), () => mould.lathe(skin, 0, 0, 0, eased(points, round), 4));
const storeys = (mould: Mould, wall: Skin, rib: Skin, z: number, wide: number, deep: number, floors: number, across: number, seed: number): void => {
    const high = floors * 11;
    mould.box(wall, 0, 0, z, wide, deep, high, 1.4);
    for (let side = 0; side < 3; side++) {
        const count = side ? Math.max(1, Math.round((across * deep) / wide)) : across;
        const gap = ((side ? deep : wide) - 4) / count;
        for (let place = 0; place < floors * count; place++) {
            const [along, up] = [(place % count) * gap - ((count - 1) * gap) / 2, z + Math.floor(place / count) * 11 + 2.64];
            if (side) pane(mould, lamplit(true, seed + side * 5, place), (side === 1 ? 1 : -1) * (wide / 2 + 0.25), along, up, gap * 0.62, 6.6, side === 1 ? 1 : -1);
            else pane(mould, lamplit(true, seed, place), along, deep / 2 + 0.25, up, gap * 0.64, 6.6);
        }
        if (!side) for (let post = 0; post <= count; post++) mould.box(rib, post * gap - (count * gap) / 2, deep / 2 + 0.2, z, 1.9, 1.8, high, 0.7);
    }
};
const antenna = (mould: Mould, x: number, y: number, z: number, high: number): void => {
    mould.tube(steel, [[x, y, z], [x, y, z + high]], (share) => 1.3 - 0.7 * share, 6);
    for (const share of [0.45, 0.7]) mould.tube(steel, [[x - 3.6, y, z + high * share], [x + 3.6, y, z + high * share]], 0.5, 5);
    mould.ball({ kind: "glow", colour: "#ff6a54", glow: 0.9 }, x, y, z + high + 1, 1.9);
};
const roofThings = (mould: Mould, z: number, seed: number): void => {
    const grey: Skin = { kind: "painted", colour: "#a9aeb0" };
    const [x, y] = [(luck(seed, 1) - 0.5) * 16 - 7, -5 + 6 * luck(seed, 2)];
    mould.box(grey, x, y, z, 11, 9, 7, 1.2);
    mould.lathe({ ...grey, colour: "#7e868c" }, x, y, z + 6.6, eased([[0, 0], [3.6, 0], [3.6, 1.4], [0, 1]], 0.6), 14);
    mould.box({ ...grey, colour: "#c3c0b6" }, x + 17, y + 2, z, 7, 7, 5, 1);
};
export const tower = (variant: 0 | 1 | 2 | 3 | 5): Mould =>
    model(`out tower${variant}`, (mould) => {
        const wall: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        const rib: Skin = { kind: "painted", colour: "#ffffff", tint: 2 };
        if (variant === 0) {
            mould.box({ ...rib, colour: "#d9d9d9" }, 0, 0, -2, 52, 46, 15, 1.6);
            mould.box(rib, 0, 23.4, 0, 10, 2, 9, 0.8);
            storeys(mould, wall, { ...wall, colour: "#e6e6e6" }, 12, 46, 40, 11, 4, 3);
            for (const up of [12, 78]) mould.box(rib, 0, 0, up, 49, 43, 2.6, 1);
            mould.box(rib, 0, 0, 132, 51, 45, 4, 1.6);
            mould.box(wall, 0, 0, 135, 47, 41, 3.4, 1.2);
            for (const [legX, legY] of [[4, -6], [16, -6], [4, 5], [16, 5]]) mould.tube(timber, [[legX, legY, 136], [legX, legY, 150]], 1, 5);
            mould.lathe({ kind: "wood", colour: "#b98a5a", along: 2 }, 10, 0, 149, eased([[0, 0], [9.6, 0], [9.6, 15], [0, 15]], 1), 20);
            for (const up of [152, 160]) mould.tube(black, ringOf(9.8, up, 20).map(([x, y, z]): Vec => [x + 10, y, z]), 0.5, 4);
            mould.lathe({ kind: "painted", colour: "#7f6a58" }, 10, 0, 163, eased([[0, 0], [11, 0], [0, 8]], [0, 0.8, 0]), 20);
            mould.box({ kind: "painted", colour: "#b0aaa0" }, -13, -4, 138, 12, 12, 9, 1.4);
        } else if (variant === 1) {
            const glass: Skin = { kind: "glass", colour: "#ffffff", tint: 1 };
            mould.box({ ...rib, colour: "#dddddd" }, 0, 0, -2, 50, 38, 6, 1.6);
            mould.box(glass, 0, 0, 2, 42, 31, 178, 2);
            for (let floor = 0; floor <= 16; floor++) mould.box(rib, 0, 0, 4 + floor * 11, 45, 34, 2.4, 0.9);
            for (let place = 0; place < 96; place++) if (luck(17, place) < 0.5) pane(mould, lamplit(true, 17, place), (place % 6) * 7 - 17.5, 15.9, 7.4 + Math.floor(place / 6) * 11, 6, 6.6);
            for (const x of [-21, 21]) mould.box(rib, x, 15, 2, 2.6, 2.6, 180, 1);
            mould.box(rib, -6, -4, 180, 22, 16, 10, 1.6);
            antenna(mould, 12, -4, 181, 34);
        } else if (variant === 2) {
            mould.lathe({ ...rib, colour: "#dddddd" }, 0, 0, -2, eased([[0, 0], [28, 0], [28, 7], [0, 7]], 1.6), 40);
            mould.lathe(wall, 0, 0, 4, eased([[0, 0], [21, 0], [21, 152], [0, 152]], [0, 1, 2, 0]), 40);
            for (let floor = 0; floor < 13; floor++) {
                mould.lathe(rib, 0, 0, 8 + floor * 11.4, eased([[20, 0], [24.6, 0], [24.6, 2.6], [20, 2.6]], 0.8, 2), 36);
                for (let place = 0; place < 9; place++) mould.within(spun(((place - 4) / 9) * Math.PI * 1.08), () => pane(mould, lamplit(true, 23, floor * 9 + place), 0, 21.25, 12.6 + floor * 11.4, 5.4, 5.6));
            }
            mould.lathe(rib, 0, 0, 155, eased([[0, 0], [26, 0], [26, 4], [18, 6], [17, 12], [0, 12]], [0, 1, 1, 1, 1, 0]), 40);
            mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 166, eased([[0, 0], [15, 0], [13, 8], [6, 14], [0, 15.4]], [0, 1, 6, 5, 0], 5), 32);
            antenna(mould, 0, 0, 180, 26);
        } else if (variant === 3) {
            mould.box({ ...rib, colour: "#d9d9d9" }, 0, 0, -2, 62, 52, 13, 1.8);
            mould.box(black, 0, 26, 0, 12, 2, 9, 0.8);
            for (const [z, wide, deep, floors, across] of [[10, 56, 46, 6, 5], [76, 42, 35, 5, 4], [131, 28, 24, 4, 3]] as const) {
                storeys(mould, wall, rib, z, wide, deep, floors, across, z);
                mould.box(rib, 0, 0, z + floors * 11 - 0.6, wide + 3, deep + 3, 3, 1.2);
                if (z < 131) for (const side of [-1, 1]) mould.box(rib, side * (wide / 2 - 3.4), deep / 2 - 3, z + floors * 11 + 2, 5, 5, 7, 1.4);
            }
            hipped(mould, { kind: "metal", colour: "#d8b45c" }, 177, 25, 21, [[0, 0], [1, 0], [0.82, 8], [0.36, 22], [0.12, 30], [0, 31]], [0, 0.05, 0.2, 0.2, 0.05, 0]);
            antenna(mould, 0, 0, 206, 26);
        } else {
            mould.lathe({ ...rib, colour: "#dddddd" }, 0, 0, -2, eased([[0, 0], [31, 0], [31, 6], [0, 6]], 1.6), 40);
            for (let floor = 0; floor < 15; floor++) {
                const small = 1 - floor * 0.017;
                mould.within(placed(moved(0, 0, 4 + floor * 11), spun(-0.5 + floor * 0.085), sized(small, small, 1)), () => {
                    mould.box({ kind: "glass", colour: "#ffffff", tint: 1 }, 0, 0, 0, 37, 37, 9, 3);
                    for (let side = 0; side < 3; side++) mould.within(spun((side - 1) * Math.PI / 2), () => { for (let place = 0; place < 4; place++) if (luck(51 + side, floor * 4 + place) < 0.55) pane(mould, lamplit(true, 51 + side, floor * 4 + place), place * 8 - 12, 18.7, 1.6, 6.8, 5.8); });
                    mould.box(rib, 0, 0, 8, 42, 42, 3.4, 3.2);
                });
            }
            mould.lathe(rib, 0, 0, 168, eased([[0, 0], [14, 0], [12, 6], [0, 6]], 1), 28);
            antenna(mould, 0, 0, 172, 24);
        }
        if (variant === 1 || variant === 3) roofThings(mould, variant === 1 ? 180 : 143, variant);
    });

export const awning = (mould: Mould, x: number, y: number, z: number, wide: number, out: number, drop: number, strips = 7, tint: 1 | 2 = 2, grown = 1, pale = "#f6efe2"): void => {
    const each = wide / strips;
    for (let strip = 0; strip < strips; strip++) {
        const skin: Skin = { kind: "cloth", colour: strip % 2 ? pale : "#ffffff", tint: strip % 2 ? 0 : tint };
        const at = x - wide / 2 + (strip + 0.5) * each;
        mould.sheet(skin, 3, 6, (across, down) => [at + (across - 0.5) * each, y + down * out, z - drop * down ** 1.5 + 0.5 * Math.sin(across * Math.PI)]);
        facade(mould, at, y + out, z - drop, () => mould.slab(skin, [[[-each / 2, -0.4], [each / 2, -0.4], [each / 2, 1.8 * grown], [each * 0.26, 3.4 * grown], [-each * 0.26, 3.4 * grown], [-each / 2, 1.8 * grown]]], -0.6, 1, 0.5));
    }
    for (const side of [-1, 1]) mould.tube(steel, [[x + side * (wide / 2 - 0.8), y, z - drop], [x + side * (wide / 2 - 0.8), y + out, z - drop]], 0.6, 5);
};
const chimney = (mould: Mould, x: number, y: number, z: number, high: number, pots = 2): void => {
    mould.box({ kind: "clay", colour: "#b8644a" }, x, y, z, 5 + pots * 2.4, 6.6, high, 0.9);
    mould.box({ kind: "stone", colour: "#d8d0c2" }, x, y, z + high - 0.6, 7 + pots * 2.4, 8.4, 2.2, 0.8);
    for (let pot = 0; pot < pots; pot++) mould.lathe({ kind: "clay", colour: "#cf7a55" }, x + (pot - (pots - 1) / 2) * 3.8, y, z + high + 1, eased([[0, 0], [1.7, 0], [1.4, 4], [0, 3.4]], 0.4), 10);
};
const railing = (mould: Mould, x: number, y: number, z: number, wide: number): void => {
    for (const up of [0, 6]) mould.tube(black, [[x - wide / 2, y, z + up], [x + wide / 2, y, z + up]], up ? 0.7 : 0.5, 5);
    for (let bar = 0; bar <= wide / 2.6; bar++) mould.tube(black, [[x - wide / 2 + bar * 2.6, y, z], [x - wide / 2 + bar * 2.6, y, z + 6]], 0.36, 4);
};
const terrace = (mould: Mould, kind: number, lit: boolean): void => {
    const [wide, deep, floors, across] = ([[40, 32, 3, 3], [46, 34, 3, 3], [48, 34, 3, 3], [44, 32, 2, 2], [42, 34, 2, 3], [31, 32, 4, 2]] as const)[kind];
    const wall: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
    const roof: Skin = { kind: "painted", colour: "#ffffff", tint: 2 };
    const oaken: Skin = { kind: "wood", colour: "#6b4a31" };
    const doorTone: Skin = { kind: "painted", colour: of(["#3f7a66", "#2f3f52", "#3d6d94", "#b04a3c", "#7a5232", "#a8472f"], kind) };
    const [ground, storey, front] = [26, 21, deep / 2];
    const high = ground + (floors - 1) * storey;
    const out = kind === 4 ? 3.6 : 0;
    mould.box({ kind: "stone", colour: "#b9b2a6" }, 0, 0, -2, wide + 2.4, deep + 2.4, 5, 1.2);
    mould.box(wall, 0, 0, 0, wide, deep, out ? ground + 2 : high, 1.2);
    if (out) mould.box(wall, 0, out / 2, ground, wide + 3, deep + out, storey + 1, 1.2);
    for (let place = 0; place < (floors - 1) * across; place++) {
        const [column, floor] = [place % across, Math.floor(place / across)];
        const [x, z] = [(column - (across - 1) / 2) * (wide / across) * 0.94, ground + floor * storey + 4.4];
        const tall = kind === 2 && !floor ? 14 : 12;
        sash(mould, lamplit(lit, kind * 7 + 3, place), x, front + out, z, kind === 5 ? 7 : 7.6, tall, cream, kind === 1 ? 3 : 2);
        if (kind === 3) for (const side of [-1, 1]) mould.box({ kind: "painted", colour: "#4f8f8a" }, x + side * 7.6, front + 0.9, z - 1, 5, 1.6, tall + 2, 0.6);
        if (kind === 1) mould.box({ kind: "stone", colour: "#e7dcc8" }, x, front + 0.4, z + tall + 1.2, 12.6, 2.4, 2.4, 0.7);
        if ((kind === 2 && !floor) || (kind === 3 && column)) {
            mould.box({ kind: "stone", colour: "#e7dcc8" }, x, front + 2.8, z - 3.6, 13.6, 6, 2, 0.8);
            railing(mould, x, front + 5, z - 1.4, 12.6);
        }
        if (kind === 0 && floor === 0 || kind === 3 && !column) for (let bloom = 0; bloom < 4; bloom++) mould.ball({ kind: "clay", colour: of(blossoms, bloom + column) }, x - 3.9 + bloom * 2.6, front + 2.8, z - 0.2, 1.6);
    }
    const doorX = across === 2 ? -wide * 0.22 : [wide * 0.31, 0, -wide * 0.31][kind % 3];
    mould.box({ kind: "stone", colour: "#cfc7b8" }, doorX, front + 4, 0, 14, 8, 2.4, 0.9);
    mould.box(cream, doorX, front + 0.4, 0, 12.4, 2.4, 22, 1);
    mould.box(doorTone, doorX, front + 1.2, 1.4, 9, 2.2, 15, 0.8);
    pane(mould, lamplit(lit, 1, kind, 1), doorX, front + 1.9, 17, 8.4, 3.4);
    mould.ball(brass, doorX + 2.8, front + 2.7, 8, 0.85);
    for (let window = 0; window < across; window++) {
        const x = across === 2 ? wide * 0.2 : [-wide * 0.31, 0, wide * 0.31][window];
        if (across === 2 ? window : Math.abs(x - doorX) > 2) sash(mould, lamplit(lit, kind + 31, window), x, front, 7, across === 2 && wide > 40 ? 12 : 7.6, 12, cream, 2);
    }
    for (const side of [-1, 1]) if (kind !== 3) { mould.lathe({ kind: "clay", colour: "#c2724c" }, doorX + side * 8.6, front + 4, 0, eased([[0, 0], [2, 0], [2.6, 4], [0, 4]], 0.5), 12); mould.blob({ kind: "foliage", colour: "#639a48" }, doorX + side * 8.6, front + 4, 7, 3, 3, 3.6, 0.3, side + 4, 2, 12); }
    if (kind === 0) {
        roofed(mould, wide - 5, deep - 4, high, 25, roof, 4, 0);
        const steps: Flat[] = [[wide / 2 + 0.6, 0], [wide / 2 + 0.6, -7], [wide * 0.36, -7], [wide * 0.36, -15], [wide * 0.22, -15], [wide * 0.22, -23], [wide * 0.09, -23], [wide * 0.09, -31]];
        facade(mould, 0, front - 1.4, high - 2, () => mould.slab(wall, [[...steps, ...steps.toReversed().map(([x, y]): Flat => [-x, y])]], -2, 4.4, 0.9));
        for (const [x, up, long] of [[wide * 0.43, 7, 7], [wide * 0.29, 15, 7], [wide * 0.155, 23, 6.6], [0, 31, 8.4]] as const) for (const side of x ? [-1, 1] : [1]) mould.box({ kind: "stone", colour: "#e7dcc8" }, side * x, front - 1, high + up - 2.6, long, 6.4, 1.9, 0.7);
        sash(mould, lamplit(lit, 5, 1), 0, front + 1.4, high + 5, 6.6, 9.4);
        chimney(mould, wide * 0.26, -8, high + 6, 20, 1);
    } else if (kind === 1) {
        for (const up of [ground - 1.6, high - 1]) mould.box({ kind: "stone", colour: "#e7dcc8" }, 0, 0.6, up, wide + 2.6, deep + 3, up === high - 1 ? 3.4 : 2, 0.9);
        mould.box(wall, 0, 0, high + 1.6, wide, deep, 4, 1);
        hipped(mould, roof, high + 4, wide - 3, deep - 3, [[0, 0], [1, 0], [0.42, 11], [0, 11.4]], [0, 0.04, 0.2, 0]);
        for (const side of [-1, 1]) chimney(mould, side * (wide / 2 - 5.4), -3, high + 2, 16, 3);
    } else if (kind === 2) {
        mould.box({ kind: "stone", colour: "#e7dcc8" }, 0, 0.8, high - 1.4, wide + 4, deep + 4, 3.4, 1.1);
        hipped(mould, roof, high + 1.6, wide + 1, deep + 1, [[0, 0], [1, 0], [0.985, 3], [0.8, 18], [0.74, 20], [0, 21]], [0, 0.02, 0.6, 0.3, 0.2, 0]);
        for (let dormer = -1; dormer < 2; dormer++) {
            sash(mould, lamplit(lit, 61, dormer + 2), dormer * 14, front - 1.2, high + 6, 6.4, 8);
            mould.box({ ...roof, colour: "#e6e6e6" }, dormer * 14, front - 5.4, high + 4, 9.4, 8, 11.6, 0.9);
            facade(mould, dormer * 14, front - 0.2, high + 15, () => mould.slab({ kind: "stone", colour: "#e7dcc8" }, [archway(11.4, 6.2)], -1.4, 2.4, 0.8));
        }
        chimney(mould, wide / 2 - 7, -4, high + 14, 15, 4);
    } else if (kind === 3) {
        mould.within(spun(Math.PI / 2), () => { walled(mould, deep, wide, high - 2, 12, wall); roofed(mould, deep, wide, high - 1, 12, roof, 5, 3.4); });
        chimney(mould, -wide * 0.3, -6, high + 5, 11, 1);
        const line: readonly [Vec, Vec] = [[-wide / 2 + 3, front + 4.4, ground - 1], [2, front + 4.4, ground + 0.4]];
        pendant(mould, { kind: "cloth", colour: "#efe6d4" }, ...line, 1, 0.3, 6); for (let cloth = 0; cloth < 4; cloth++) mould.box({ kind: "cloth", colour: of(["#f4ecdf", "#7fb3cf", "#ee9b86", "#f2cf74"], cloth) }, -wide / 2 + 6.4 + cloth * 5, front + 4.4, ground - 8 + (cloth % 2), 4, 0.9, 7, 0.4);
    } else if (kind === 4) {
        mould.within(moved(0, out / 2), () => { mould.within(moved(0, 0, ground), () => walled(mould, wide + 3, deep + out, high - ground, 31, wall)); roofed(mould, wide + 3, deep + out, high, 31, roof, 6, 3); });
        const face = front + out + 0.3;
        for (const up of [ground, high - 0.6]) mould.box(oaken, 0, face, up, wide + 4, 2.4, 3, 0.8);
        for (const x of [-0.5, -0.17, 0.17, 0.5]) mould.box({ ...oaken, along: 2 }, x * (wide + 0.6), face, ground, 2.8, 2.2, storey, 0.8);
        for (const side of [-1, 1]) {
            mould.tube(oaken, [[side * 1.4, face, high + 26], [side * wide * 0.3, face, high + 3]], 1.3, 6);
            mould.box({ kind: "stone", colour: "#a79f92" }, side * (wide / 2 - 1), front + 1.6, 0, 4, 4, ground, 1);
        }
        mould.box(oaken, 0, face, high + 12, wide * 0.6, 2.2, 2.6, 0.8);
        sash(mould, lamplit(lit, 71, 2), 0, face, high + 15.4, 5.4, 6.4, oaken);
        chimney(mould, wide * 0.24, -9, high + 12, 23, 1);
    } else {
        roofed(mould, wide - 4, deep - 4, high, 18, roof, 4, 0);
        const bell: Flat[] = [[wide / 2 + 0.6, 0], [wide / 2 + 0.8, -4], ...[0.92, 0.72, 0.5, 0.44, 0.42, 0.4].map((share, step): Flat => [(wide / 2) * share, -6 - step * 3.8]), ...Array.from({ length: 4 }, (_, step): Flat => [Math.cos((step / 6) * Math.PI) * wide * 0.2, -25 - Math.sin((step / 6) * Math.PI) * 5])];
        facade(mould, 0, front - 1.4, high - 2, () => mould.slab(wall, [[...bell, ...bell.slice(0, -1).toReversed().map(([x, y]): Flat => [-x, y])]], -2, 4.4, 1));
        mould.tube(cream, [...bell, ...bell.slice(0, -1).toReversed().map(([x, y]): Flat => [-x, y])].slice(1, -1).map(([x, y]): Vec => [x, front + 0.8, high - 2 - y]), 1.1, 6);
        sash(mould, lamplit(lit, 81, 2), 0, front + 1.4, high + 4, 6, 8.4);
        mould.box(oaken, 0, front + 3, high + 17, 2.4, 14, 2.8, 0.8);
        mould.tube(iron, [[0, front + 8.6, high + 17], [0, front + 8.6, high + 9]], 0.4, 4);
        mould.tube(iron, ringOf(1.5, 0, 8, -1.6, 2.4).map(([x, y]): Vec => [x, front + 8.6, high + 7.6 + y]), 0.5, 4);
    }
};
export const townHouse = (variant: number, lit = false): Mould => model(`out townHouse${variant % 6}${lit}`, (mould) => terrace(mould, variant % 6, lit));

export const softly = (points: readonly Flat[], round: number | readonly number[], isLoop = typeof round !== "number" && round[0] + round[round.length - 1] > 0): Flat[] => {
    if (!isLoop) return eased(points, round, 3).map(([x, y]): Flat => [x, y]);
    return eased([points[points.length - 1], ...points, points[0]], typeof round === "number" ? round : [0, ...round, 0], 3).slice(1, -1).map(([x, y]): Flat => [x, y]);
};
export const hulled = (mould: Mould, skin: Skin, loop: readonly Flat[], half: number, round: number): void => {
    for (const side of [-1, 1]) mould.within(sized(1, side, 1), () => facade(mould, 0, 0, 0, () => mould.slab(skin, [loop], -0.5, half + 0.5, round, 4, false)));
};
export const tyre: Skin = { kind: "clay", colour: "#38363b" };
export const wheeled = (mould: Mould, x: number, y: number, reach: number, wide = 7, hub: Skin = steel): void =>
    mould.within(placed(moved(x, y, reach), spun(y > 0 ? -Math.PI / 2 : Math.PI / 2, 0)), () => {
        mould.lathe(tyre, 0, 0, -wide / 2, eased([[0, 0], [reach, 0], [reach, wide], [reach * 0.62, wide], [0, wide - 1]], [0, 2.4, 2.4, 0.6, 0]), 22);
        mould.lathe(hub, 0, 0, wide / 2 - 1.4, eased([[0, 0], [reach * 0.6, 0], [reach * 0.5, 1.6], [0, 2.6]], [0, 0.8, 1, 0]), 18);
    });
export const underOf = (wheels: readonly number[], reach: number, low: number): Flat[] => wheels.flatMap((at) => Array.from({ length: 10 }, (_, step): Flat => { const turn = 0.4 - (step / 9) * (Math.PI + 0.8); return [at + Math.cos(turn) * (reach + 2.4), Math.min(-low, -reach + Math.sin(turn) * (reach + 2.4))]; }));
export const lampsOn = (mould: Mould, front: number, back: number, half: number, up: number, lit: boolean): void => {
    for (const side of [-1, 1]) {
        mould.ball({ kind: "glow", colour: "#fff0c4", glow: lit ? 0.95 : 0.25 }, front, side * half, up, 2.4, 4, 3.6);
        mould.ball({ kind: "glow", colour: "#e2463c", glow: lit ? 0.26 : 0.12 }, back, side * half, up + 1, 1.6, 3.2, 3);
    }
};
export const car = (variant: number, lit = false): Mould =>
    model(`out car${variant % 5}${lit}`, (mould) => {
        const kind = variant % 5;
        const glass: Skin = { kind: "glass", colour: "#4b6f8f" };
        const [wheels, reach] = [[34, -34], kind === 4 ? 13 : 11] as const;
        for (const at of wheels) for (const side of [-1, 1]) wheeled(mould, at, side * (kind === 4 ? 21 : 19.6), reach, kind === 4 ? 6 : 8, kind === 4 ? { kind: "enamel", colour: "#f1e2bd" } : steel);
        const under = underOf(wheels, reach, 6);
        const pillar = (x: number, z: number, toX: number, toZ: number, half: number, thick = 1.7) => { for (const side of [-1, 1]) mould.tube(gloss, [[x, side * half, z], [toX, side * (half - 1), toZ]], thick, 7); };
        if (kind < 2) {
            const [tail, end] = kind ? [-59, -52] : [-54, -38];
            hulled(mould, gloss, [...under, ...softly([[tail + 2, -6], [tail, -18], [tail + 2, -31], [28, -32], [53, -26], [58, -14], [55, -6]], [0, 4, 4, 6, 8, 5, 0])], 23, 6);
            hulled(mould, glass, softly([[tail + 5, -28], [end, -49], [6, -49], [28, -29]], [0, 5, 5, 0]), 19.4, 4);
            hulled(mould, gloss, softly([[end - 3, -46.6], [end + 1, -52], [5, -52], [10.4, -46.6]], [0, 4, 4, 0]), 19.8, 3);
            pillar(27, 30, 7.4, 48, 19.4);
            pillar(tail + 5.4, 30, end - 1, 48, 19.4, 2.4);
            for (const x of kind ? [-12, -34] : [-14]) pillar(x, 30, x, 49, 20);
            if (kind) {
                for (const x of [-40, -20, 0]) mould.tube(steel, [[x, -18, 51], [x, -18, 55], [x, 18, 55], [x, 18, 51]], 0.9, 5);
                for (const [x, y, z, wide, deep, high, tone] of [[-30, -5, 55, 27, 20, 9, "#a8623f"], [-6, 3, 55, 20, 24, 10, "#4f8597"], [-28, 0, 64, 19, 15, 7.4, "#d9a94c"]] as const) { mould.box({ kind: "painted", colour: tone }, x, y, z, wide, deep, high, 2); mould.box({ kind: "clay", colour: "#5a3c2a" }, x - wide * 0.24, y, z - 0.2, 2, deep + 0.6, high + 0.5, 0.6); mould.box({ kind: "clay", colour: "#5a3c2a" }, x + wide * 0.24, y, z - 0.2, 2, deep + 0.6, high + 0.5, 0.6); }
            } else mould.box(cream, -14, 0, 51.4, 40, 10, 1.4, 0.6);
        } else if (kind === 2) {
            hulled(mould, gloss, [...under, ...softly([[-59, -6], [-60, -66], [18, -66], [38, -36], [57, -31], [59, -6]], [0, 9, 9, 6, 7, 0])], 25, 6);
            hulled(mould, second, softly([[-59.8, -20], [-59.8, -27], [58, -27], [58.6, -20]], 1), 25.5, 1.2);
            hulled(mould, glass, softly([[8, -37], [8, -57], [19, -59], [35.6, -37]], [2, 2, 3, 2]), 25.6, 1.2);
            mould.within(placed(moved(29.4, 0, 48.6), spun(-0.644, 1)), () => mould.box(glass, 0, 0, -14, 2.6, 41, 27, 1.2));
            mould.box(cream, -30, 25.4, 34, 36, 1.4, 20, 1.2);
        } else if (kind === 3) {
            hulled(mould, gloss, [...under, ...softly([[-59, -6], [-60, -30], [-6, -30], [29, -33], [54, -29], [59, -15], [56, -6]], [0, 3, 0, 6, 8, 5, 0])], 23, 5);
            hulled(mould, glass, softly([[-7, -29], [-5, -54], [14, -54], [28, -31]], [0, 5, 5, 0]), 19.4, 4);
            hulled(mould, gloss, softly([[-8, -51], [-5, -57], [13, -57], [18, -51]], [0, 4, 4, 0]), 20, 3);
            pillar(27, 31, 15.4, 52, 19.4);
            pillar(-6.4, 30, -5.6, 52, 19.6, 3);
            mould.box({ kind: "clay", colour: "#4b4a50" }, -33, 0, 27.4, 49, 37, 3.4, 0.8);
            for (const side of [-1, 1]) mould.box(gloss, -33, side * 20.4, 26, 53, 3.6, 10, 1.4);
            for (const x of [-58, -8]) mould.box(gloss, x, 0, 26, 3.6, 42, 10, 1.4);
            for (const [x, y, z, tone] of [[-46, -8, 30, "#c69a66"], [-22, -6, 30, "#b98a5a"], [-34, -7, 45, "#cfa474"]] as const) mould.box({ kind: "wood", colour: tone }, x, y, z, 21, 21, 15, 1.4);
            mould.blob({ kind: "cloth", colour: "#d6b886" }, -40, 10, 35, 11, 7, 7, 0.2, 5, 1.6, 14);
        } else {
            hulled(mould, gloss, softly([[-46, -13], [-49, -34], [-10, -35], [47, -35], [51, -14]], [0, 9, 4, 5, 0]), 14.6, 5);
            hulled(mould, glass, softly([[-41, -33], [-39, -56], [8, -56], [10, -33]], [0, 5, 3, 0]), 15.6, 3);
            hulled(mould, black, softly([[-44, -53], [-40, -60], [8, -60], [13, -54]], [0, 6, 3, 0]), 17.4, 3);
            for (const [x, thick] of [[9.4, 1.8], [-14, 1.6], [-39, 3]] as const) pillar(x, 34, x, 55, 16.4, thick);
            for (const side of [-1, 1]) {
                mould.box(black, 0, side * 20.6, 8, 44, 8, 2.4, 1);
                for (const [at, flip] of [[34, 1], [-34, -1]] as const) mould.within(placed(moved(at, side * 20.6, 13), sized(flip, 1, 1)), () => mould.sheet({ kind: "enamel", colour: "#3a4350" }, 14, 5, (across, down) => { const turn = -0.3 + across * 3.0; return [Math.cos(turn) * 16.4, (down - 0.5) * 10, Math.sin(turn) * 16.4 + 1.6 * Math.sin(down * Math.PI)]; }));
                mould.lathe(brass, 48, side * 11.4, 28, eased([[0, 0], [2, 0], [2, 4], [0, 4]], 0.6), 8);
                mould.ball(brass, 48, side * 11.4, 34, 5.4, 4.6, 4.6);
                mould.ball({ kind: "glow", colour: "#fff0c4", glow: lit ? 0.95 : 0.25 }, 51.4, side * 11.4, 34, 2.8, 3.8, 3.8);
            }
            mould.box(brass, 50.4, 0, 14, 3, 17, 21, 1.4);
            for (let bar = 0; bar < 5; bar++) mould.box(ink, 52, bar * 3 - 6, 16, 1, 1.2, 17, 0.4);
            wheeled(mould, -8, 17.4, 0.01);
            mould.within(moved(-50.6, 0, 17), () => mould.within(spun(-Math.PI / 2, 1), () => mould.lathe(tyre, 0, 0, 0, eased([[5, 0], [11.6, 0], [11.6, 5], [5, 5]], 1.8), 20)));
        }
        if (kind < 4) {
            const [front, back] = [57, kind === 1 || kind === 2 || kind === 3 ? -60 : -55];
            for (const [at, wide] of [[front, 47], [back, 47]] as const) mould.box(steel, at, 0, 8.4, 5, kind === 2 ? 50 : wide, 5.4, 2);
            lampsOn(mould, front - (kind === 2 ? 0.4 : 1.4), back + 0.6, 17, 21, lit);
            for (const x of kind === 2 ? [4] : kind === 3 ? [6] : [-6, 14]) mould.box(steel, x, kind === 2 ? 25.4 : 23, 25, 5, 1.4, 1.6, 0.6);
            for (const side of [-1, 1]) mould.ball(gloss, kind === 2 ? 34 : 24, side * (kind === 2 ? 28 : 24), kind === 2 ? 40 : 34, 2, 3, 2.4);
        }
    });

export const tractor = (): Mould =>
    model("out tractor", (mould) => {
        const hub: Skin = { kind: "painted", colour: "#ffffff", tint: 2 };
        for (const side of [-1, 1]) {
            wheeled(mould, -24, side * 22, 23, 11, hub);
            for (let tread = 0; tread < 18; tread++) mould.within(placed(moved(-24, side * 22, 23), spun((tread / 18) * whole, 1), moved(22.6, 0, 0)), () => mould.box(tyre, 0, 0, -2, 3, 10.6, 3.4, 0.9));
            wheeled(mould, 33, side * 17, 12, 7, hub);
            mould.within(placed(moved(-24, side * 21, 23)), () => mould.sheet(gloss, 12, 4, (across, down) => { const turn = 0.5 + across * 2.3; return [Math.cos(turn) * 27, (down - 0.5) * 15, Math.sin(turn) * 27 + 1.4 * Math.sin(down * Math.PI)]; }));
        }
        hulled(mould, gloss, softly([[-12, -20], [-12, -44], [38, -42], [44, -36], [44, -20]], [0, 5, 7, 4, 0]), 11, 4);
        mould.box({ kind: "clay", colour: "#4b4a50" }, 8, 0, 14, 66, 13, 9, 2);
        mould.box(ink, 44.4, 0, 21, 1.8, 16, 16, 0.8);
        for (const side of [-1, 1]) mould.ball(shine(false, "#fff0c4", 0.95), 45, side * 7, 39, 2.4, 3.2, 3.2);
        mould.tube(steel, [[22, 5, 42], [22, 5, 62], [19, 5, 65]], 1.8, 8);
        mould.tube(ink, [[-10, 0, 40], [-15, 0, 53]], 1, 6);
        mould.within(placed(moved(-15.6, 0, 54), spun(-0.45, 1)), () => mould.tube(ink, ringOf(6.4, 0, 18), 1.1, 6));
        mould.box({ kind: "clay", colour: "#5a3c2a" }, -31, 0, 36, 15, 17, 4.4, 2);
        mould.box({ kind: "clay", colour: "#5a3c2a" }, -38, 0, 39, 4.4, 17, 13, 2);
        for (const side of [-1, 1]) for (const x of [-44, -6]) mould.tube(black, [[x, side * 15, 34], [x, side * 14, 80]], 1.2, 6);
        mould.box(hub, -25, 0, 79, 50, 38, 4, 1.8);
    });

const phone: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
export const hydrant = (): Mould =>
    model("out hydrant", (mould) => {
        mould.lathe(phone, 0, 0, 0, eased([[0, 0], [8.4, 0], [8.4, 3], [5.6, 4], [5.6, 20], [7.6, 21], [7.6, 23.4], [6, 24], [5, 29], [1.6, 32], [1.6, 34.4], [0, 34.4]], [0, 1, 1, 1, 1, 0.8, 0.8, 1, 3, 1, 0.6, 0]), 24);
        for (const [turn, reach] of [[Math.PI / 2, 4.2], [0, 3], [Math.PI, 3]] as const) mould.within(placed(moved(0, 0, 15), spun(turn), spun(Math.PI / 2, 1)), () => mould.lathe(steel, 0, 0, 5, eased([[0, 0], [reach, 0], [reach, 4], [1.3, 4.6], [1.3, 6.4], [0, 6.4]], [0, 0.8, 1, 0.4, 0.4, 0]), 14));
        pendant(mould, steel, [6, 4, 21], [3, 9.4, 14], 3, 0.6, 8);
    });
export const letterBox = (variant: number): Mould =>
    model(`out letterBox${variant % 3}`, (mould) => {
        if (variant % 3 === 0) {
            mould.lathe(black, 0, 0, -1, eased([[0, 0], [11, 0], [11, 6], [0, 6]], 1), 28);
            mould.lathe(phone, 0, 0, 4, eased([[0, 0], [9.8, 0], [9.8, 38], [12, 39], [12, 42], [8, 46], [0, 47.4]], [0, 1, 1, 1, 1.4, 4, 0]), 28);
            facade(mould, 0, 9.2, 37, () => { mould.box(ink, 0, 0, 0, 11, 2.2, 1.8, 0.7); mould.box(cream, 0, 9, -0.2, 7.4, 7.4, 1.4, 0.6); mould.box({ ...phone, colour: "#dddddd" }, 0, 22, -0.6, 11, 15, 1.4, 0.8); });
        } else if (variant % 3 === 1) {
            for (const x of [-8, 8]) for (const y of [-6, 6]) mould.box({ ...phone, colour: "#d8d8d8" }, x, y, -1, 3, 3, 11, 0.8);
            mould.within(placed(moved(0, -9, 0)), () => facade(mould, 0, 0, 8, () => mould.slab(phone, [[[-11, 0], [11, 0], [11, -19], ...Array.from({ length: 9 }, (_, step): Flat => [Math.cos(((step + 0.5) / 9) * Math.PI) * 11, -19 - Math.sin(((step + 0.5) / 9) * Math.PI) * 9]), [-11, -19]]], 0, 18, 2)));
            mould.within(placed(moved(0, 9.4, 27), spun(0.3, 0)), () => mould.box({ ...phone, colour: "#e2e2e2" }, 0, 0, 0, 16, 1.8, 7, 0.8));
            facade(mould, 0, 9, 19, () => mould.box(cream, 0, 0, -0.4, 13, 5, 1.2, 0.5));
        } else {
            mould.box({ kind: "wood", colour: "#94683f", along: 2 }, 0, 0, -2, 5, 5, 34, 1.2);
            mould.within(placed(moved(-1, 0, 32), spun(Math.PI / 2)), () => { mould.within(moved(0, -12, 0), () => facade(mould, 0, 0, 0, () => mould.slab(phone, [[[-7, 0], [7, 0], [7, -7], ...Array.from({ length: 7 }, (_, step): Flat => [Math.cos(((step + 0.5) / 7) * Math.PI) * 7, -7 - Math.sin(((step + 0.5) / 7) * Math.PI) * 6]), [-7, -7]]], 0, 24, 1.4))); });
            mould.box({ kind: "enamel", colour: "#e2504a" }, -4, 8, 37, 1.6, 1.2, 11, 0.5);
            mould.box({ kind: "enamel", colour: "#e2504a" }, -7, 8, 45, 7, 1.2, 4, 0.5);
        }
    });
export const trafficLight = (phase: number): Mould =>
    model(`out trafficLight${phase % 3}`, (mould) => {
        mould.lathe(black, 0, 0, -1, eased([[0, 0], [6, 0], [5, 6], [2.4, 9], [2, 62], [0, 62]], [0, 1.4, 1.6, 2, 0.6, 0]), 16);
        mould.box(black, 0, 0.6, 58, 15, 12, 39, 3);
        mould.box({ kind: "enamel", colour: "#e7c04b" }, 0, -4.6, 56, 20, 2.4, 43, 1);
        for (let lamp = 0; lamp < 3; lamp++) facade(mould, 0, 6.4, 90 - lamp * 12, () => {
            const on = phase % 3 === lamp;
            mould.lathe(on ? { kind: "glow", colour: ["#ff5a48", "#ffc23f", "#55e089"][lamp], glow: 0.7 } : { kind: "enamel", colour: ["#7a332d", "#7a5f2b", "#2b6143"][lamp] }, 0, 0, 0, eased([[0, 0], [4.4, 0], [3.6, 1.4], [0, 2.2]], [0, 0.4, 1, 0]), 18);
            mould.sheet(black, 9, 2, (across, down) => { const turn = Math.PI + across * Math.PI; return [Math.cos(turn) * 5.2, Math.sin(turn) * 5.2 - 0.4, down * 5]; });
        });
    });

export const phoneBox = (): Mould =>
    model("out phoneBox", (mould) => {
        const inside: Skin = { kind: "glow", colour: "#ffe6ae", glow: 0.45 };
        mould.box({ ...phone, colour: "#cccccc" }, 0, 0, -1, 32, 32, 5, 1.2);
        mould.box(inside, 0, 0, 3, 26, 26, 62, 1);
        for (const x of [-13, 13]) for (const y of [-13, 13]) mould.box(phone, x, y, 3, 4.4, 4.4, 66, 1.2);
        for (const [side, way] of [[0, 1], [1, 1], [1, -1]] as const) {
            for (let bar = 0; bar < 7; bar++) mould.box(phone, side ? way * 13 : 0, side ? 0 : 13, bar ? 15 + bar * 7.6 : 3, side ? 2.2 : 24, side ? 24 : 2.2, bar ? 1.6 : 19, 0.6);
            for (const at of [-4.4, 4.4]) mould.box(phone, side ? way * 13 : at, side ? at : 13, 20, side ? 2 : 1.6, side ? 1.6 : 2, 46, 0.6);
        }
        mould.box(phone, 0, 0, 66, 31, 31, 9, 1.4);
        for (const [side, way] of [[0, 1], [1, 1], [1, -1]] as const) mould.box(shine(true, "#fff3d6", 0.5), side ? way * 15.4 : 0, side ? 0 : 15.4, 68, side ? 1.4 : 21, side ? 21 : 1.4, 5, 0.6);
        mould.within(moved(0, 0, 74.6), () => mould.sheet(phone, 13, 13, (across, down) => [(across - 0.5) * 29, (down - 0.5) * 29, 7 * (1 - (2 * across - 1) ** 2) ** 0.5 * (1 - (2 * down - 1) ** 2) ** 0.5]));
    });

export const heaped = (mould: Mould, tones: readonly string[], x: number, y: number, z: number, wide: number, deep: number, reach: number, count: number, seed: number, stem = ""): void => {
    for (let place = 0; place < count; place++) {
        const [turn, far] = [place * 2.4 + seed, Math.sqrt((place + 0.4) / count)];
        const [atX, atY, atZ] = [x + Math.cos(turn) * far * wide, y + Math.sin(turn) * far * deep, z + reach * (0.5 + 1.1 * (1 - far))];
        mould.ball({ kind: "clay", colour: of(tones, place + seed) }, atX, atY, atZ, reach, reach, reach * 0.94);
        if (stem) mould.tube({ kind: "clay", colour: stem }, [[atX, atY, atZ + reach * 0.8], [atX + 0.8, atY, atZ + reach * 1.3]], 0.4, 4);
    }
};
const crated = (mould: Mould, x: number, y: number, z: number, wide: number, deep: number, high: number): void => {
    mould.box({ kind: "wood", colour: "#7a5636" }, x, y, z, wide - 2, deep - 2, high * 0.7, 0.6);
    for (const side of [-1, 1]) { mould.box({ kind: "wood", colour: "#c69a66" }, x, y + side * (deep / 2 - 0.8), z, wide, 1.8, high, 0.6); mould.box({ kind: "wood", colour: "#c69a66" }, x + side * (wide / 2 - 0.8), y, z, 1.8, deep, high, 0.6); }
};
const potted = (mould: Mould, x: number, y: number, z: number, reach: number, tone: string, blooms: readonly string[], seed: number): void => {
    mould.lathe({ kind: "clay", colour: tone }, x, y, z, eased([[0, 0], [reach * 0.72, 0], [reach, reach * 1.6], [0, reach * 1.6]], [0, 0.6, 0.6, 0]), 14);
    mould.blob({ kind: "foliage", colour: of(["#6da24a", "#5b9244", "#7cb052"], seed) }, x, y, z + reach * 2, reach * 1.2, reach * 1.1, reach * 0.9, 0.3, seed, 2, 12);
    for (let bloom = 0; bloom < 6; bloom++) mould.ball({ kind: "clay", colour: of(blooms, bloom) }, x + Math.cos(bloom * 2.4 + seed) * reach * 0.36 * Math.sqrt(bloom + 1), y + Math.sin(bloom * 2.4 + seed) * reach * 0.34 * Math.sqrt(bloom + 1), z + reach * 2.9 - bloom * reach * 0.09, reach * 0.44, reach * 0.44, reach * 0.36);
};
const apples = ["#d8453c", "#e0594a", "#c93f38"];
const oranges = ["#ef8f35", "#f5a244"];
const lemons = ["#f2cf4a", "#f7dc6a"];
const limes = ["#8fb84a", "#a4c95c"];
export const marketStall = (variant: number): Mould =>
    model(`out marketStall${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const wood: Skin = { kind: "wood", colour: "#b98a5a" };
        for (const side of [-1, 1]) {
            mould.box({ ...wood, colour: "#94683f", along: 2 }, side * 52, -20, -2, 5, 5, 98, 1.4);
            mould.box({ ...wood, colour: "#94683f", along: 2 }, side * 52, 20, -2, 5, 5, 84, 1.4);
        }
        mould.box(wood, 0, -20, 90, 112, 4, 4, 1.2);
        awning(mould, 0, -23, 97, 118, 52, 13, 9, 1, 2);
        mould.box(wood, 0, 4, 25, 108, 38, 4, 1.4);
        mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 2 }, 40, 4, (across, down) => [(across - 0.5) * 107, 22 + 1.3 * Math.sin(across * 74) * (0.3 + down), 28 - down * 27]);
        mould.box({ ...wood, colour: "#cda26e" }, 0, -11, 28, 106, 14, 9, 1.4);
        if (kind === 0) {
            for (const [place, [tones, stem]] of ([[apples, "#5a3c2a"], [oranges, ""], [lemons, ""], [limes, "#5a3c2a"], [["#b5527a", "#9d4569"], "#6a8f42"], [["#d9a45a", "#c98f49"], ""]] as const).entries()) {
                const [x, y, z] = [(place % 3) * 34 - 34, place < 3 ? 12 : -10, place < 3 ? 28.6 : 36.6];
                crated(mould, x, y, z, 31, place < 3 ? 19 : 15, 6);
                heaped(mould, tones, x, y, z + 4, 12, place < 3 ? 6 : 4, 3.9, 10, place + 1, stem);
            }
        } else if (kind === 1) for (let pot = 0; pot < 9; pot++) potted(mould, (pot % 5) * 23 - 46 + (pot > 4 ? 11.5 : 0), pot < 5 ? 12 : -10, pot < 5 ? 28.6 : 36.6, 6.4 + luck(pot, 4), of(["#c2724c", "#8fa6ad", "#e3d2b0"], pot), [of(blossoms, pot), of(blossoms, pot), "#f7cf57"], pot + 2);
        else if (kind === 2) {
            for (let vase = 0; vase < 10; vase++) {
                const [x, y, z] = [(vase % 5) * 22 - 44 + (vase > 4 ? 6 : 0), vase < 5 ? 12 : -11, vase < 5 ? 28.6 : 36.6];
                const tone: Skin = { kind: "enamel", colour: of(["#c2724c", "#4f8597", "#e3c48f", "#8c5a7a", "#7f9a5a"], vase * 2) };
                const shape = ([[[0, 0], [4, 0], [8, 7], [3, 14], [4.4, 18], [0, 16]], [[0, 0], [5, 0], [7, 8], [5.4, 11], [6.4, 13], [0, 11]], [[0, 0], [3.4, 0], [5.4, 11], [2, 17], [2.8, 22], [0, 20]]] as const)[vase % 3];
                mould.lathe(tone, x, y, z, eased(shape, [0, 0.8, 3.4, 2, 0.6, 0]), 18);
                mould.lathe({ kind: "enamel", colour: "#f1e2bd" }, x, y, z + 5, eased(vase % 3 ? [[5.4, 0], [6.4, 1.6]] : [[6.6, 0], [8, 1.6]], 0), 18);
            }
        } else {
            for (let loaf = 0; loaf < 7; loaf++) mould.within(placed(moved((loaf % 4) * 14 - 40, loaf < 4 ? 12 : 9, loaf < 4 ? 33 : 40), spun(0.3 * (luck(loaf, 5) - 0.5) + 1.3)), () => { mould.ball({ kind: "clay", colour: of(["#cf8f4a", "#b97538", "#dba45f"], loaf) }, 0, 0, 0, 10, 5.4, 4.6); for (let cut = -1; cut < 2; cut++) mould.within(placed(moved(cut * 5, 0, 3.6 - Math.abs(cut) * 0.6), spun(0.6)), () => mould.box({ kind: "clay", colour: "#efd3a0" }, 0, 0, 0, 1.4, 5.6, 1.1, 0.5)); });
            for (const [x, y, z, reach, high, tone] of [[24, 12, 28.6, 10, 7, "#efc75e"], [24, 12, 35.4, 8, 5.6, "#e8b04a"], [44, 13, 28.6, 8, 8, "#c2524a"], [-34, -11, 36.6, 8, 6, "#f0d78a"]] as const) mould.lathe({ kind: "clay", colour: tone }, x, y, z, eased([[0, 0], [reach, 0], [reach, high], [0, high]], 1.6), 24);
            for (let jar = 0; jar < 6; jar++) { mould.lathe({ kind: "glass", colour: of(["#c2524a", "#e2a23f", "#7a4a78"], jar) }, jar * 11 - 18, -11, 36.6, eased([[0, 0], [4.2, 0], [4.2, 8], [3.2, 9.6], [0, 9.6]], [0, 0.8, 1.4, 0.4, 0]), 14); mould.lathe({ kind: "cloth", colour: "#f1e2bd" }, jar * 11 - 18, -11, 46, eased([[0, 0], [4, 0], [3.2, 2], [0, 2.4]], 0.6), 14); }
        }
    });

export const streetCart = (variant: 0 | 1): Mould =>
    model(`out streetCart${variant}`, (mould) => {
        const spoked = (x: number, y: number, reach: number) => mould.within(placed(moved(x, y, reach), spun(Math.PI / 2, 0)), () => {
            mould.tube(second, ringOf(reach - 1.6, 0, 26), 1.7, 7);
            mould.lathe(brass, 0, 0, -2.4, eased([[0, 0], [2.6, 0], [2.6, 4.8], [0, 4.8]], 0.8), 12);
            for (let spoke = 0; spoke < 8; spoke++) mould.tube(second, [[0, 0, 0], [Math.cos((spoke / 8) * whole) * (reach - 1.6), Math.sin((spoke / 8) * whole) * (reach - 1.6), 0]], 0.9, 5);
        });
        if (variant === 0) {
            for (const side of [-1, 1]) spoked(-14, side * 18, 15);
            mould.tube(steel, [[22, 0, 0], [22, 0, 14]], 1.6, 7);
            mould.box(gloss, 0, 0, 14, 62, 32, 20, 2.4);
            mould.box(cream, 0, 16, 18, 48, 1.4, 11, 1);
            mould.box({ kind: "glass", colour: "#f2d48a" }, 0, 0, 34, 46, 26, 12, 2);
            for (let corn = 0; corn < 34; corn++) mould.ball({ kind: "cotton", colour: of(["#fbf0cf", "#f6dc93", "#fff6e0"], corn) }, (luck(corn, 1) - 0.5) * 50, (luck(corn, 2) - 0.5) * 27, 46 + 3 * luck(corn, 3), 3.2, 3.2, 2.7);
            for (const side of [-1, 1]) for (const y of [-14, 14]) mould.tube(brass, [[side * 25, y, 33], [side * 25, y, 74]], 1, 6);
            for (let strip = 0; strip < 8; strip++) mould.within(placed(moved(0, 0, 73), sized(1, 0.62, 1), spun((strip / 8) * whole)), () => mould.lathe({ kind: "cloth", colour: strip % 2 ? "#f6efe2" : "#ffffff", tint: strip % 2 ? 0 : 1 }, 0, 0, 0, eased([[35, -4], [35, 0], [19, 9], [0, 15]], [0, 1.6, 6, 0]), 5, whole / 8));
            mould.ball(brass, 0, 0, 89.4, 2.6);
            mould.tube(steel, [[-30, -11, 32], [-41, -11, 35], [-41, 11, 35], [-30, 11, 32]], 1.2, 6);
        } else {
            for (const side of [-1, 1]) spoked(-10, side * 21, 17);
            mould.box({ kind: "wood", colour: "#b98a5a" }, 4, 0, 17, 72, 36, 4, 1.4);
            for (const side of [-1, 1]) mould.box(first, 4, side * 18, 20, 74, 2.6, 8, 1);
            for (const x of [-32, 40]) mould.box(first, x, 0, 20, 2.6, 36, 8, 1);
            for (let pot = 0; pot < 10; pot++) potted(mould, (pot % 5) * 14 - 24, pot < 5 ? 9 : -8, 21 + (pot < 5 ? 0 : 5), 5.6, of(["#c2724c", "#8fa6ad", "#e3d2b0"], pot), [of(blossoms, pot * 2 + 1), of(blossoms, pot * 2 + 1), "#f7cf57"], pot + 11);
            mould.tube(steel, [[37, 0, 18], [37, 0, 0]], 1.6, 7);
            for (const side of [-1, 1]) mould.tube({ kind: "wood", colour: "#94683f" }, [[-30, side * 15, 20], [-58, side * 13, 27]], 1.6, 7);
        }
    });

export const bigTop = (variant: number): Mould =>
    model(`out bigTop${variant % 2}`, (mould) => {
        const [mast, reach, eave, peak, strips] = variant % 2 ? [62, 88, 50, 142, 28] : [0, 92, 50, 138, 20];
        const cream: Skin = { kind: "cloth", colour: "#f4ecdf" };
        const clamped = (value: number) => Math.max(-1, Math.min(1, value));
        const spotOf = (turn: number, out: number): Flat => [Math.cos(turn) * reach * out + mast * clamped(Math.cos(turn) * 2.2), Math.sin(turn) * reach * out];
        const skinOf = (strip: number): Skin => (strip % 2 ? cream : { kind: "cloth", colour: "#ffffff", tint: 1 });
        for (let strip = 0; strip < strips; strip++) {
            const turnOf = (across: number) => ((strip + across) / strips) * whole;
            mould.sheet(skinOf(strip), 4, 10, (across, down) => { const [x, y] = spotOf(turnOf(across), 1 - 0.985 * (1 - down)); const middle = mast ? 1 - Math.abs(clamped(Math.cos(turnOf(across)) * 2.2)) : 0; return [x, y, eave + (peak - eave - middle * 13) * (1 - down) ** 1.55 - 1.6 * Math.sin(across * Math.PI) * down]; });
            if (Math.sin(turnOf(0.5)) > -0.35) mould.sheet(skinOf(strip), 4, 3, (across, down) => { const [x, y] = spotOf(turnOf(across), 0.95 + 0.012 * Math.sin(across * whole)); return [x, y, eave + 1 - down * (eave + 2)]; });
            mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 2 }, 7, 3, (across, down) => { const [x, y] = spotOf(turnOf(across), 1.006); return [x, y, eave + 1 - down * (6 + 6 * Math.sin(across * Math.PI))]; });
        }
        mould.tube({ kind: "felt", colour: "#ffffff", tint: 2 }, Array.from({ length: 65 }, (_, step): Vec => [...spotOf((step / 64) * whole, 1.008), eave + 1.4]), 1.6, 6);
        for (let bulb = 0; bulb < 26; bulb++) { const [x, y] = spotOf((bulb / 25) * Math.PI, 1.03); mould.ball(shine(true, of(["#ffe2a0", "#ffd070"], bulb), 0.85), x, y, eave + 2.4, 2.2); }
        for (const x of mast ? [-mast, mast] : [0]) {
            mould.lathe({ kind: "painted", colour: "#ffffff", tint: 2 }, x, 0, peak - 7, eased([[0, 0], [6, 0], [3, 7], [0, 7]], 0.8), 16);
            mould.tube({ kind: "wood", colour: "#94683f" }, [[x, 0, peak - 6], [x, 0, peak + 24]], 1.7, 7);
            mould.within(moved(x, 0, 0), () => waved(mould, { kind: "cloth", colour: "#ffffff", tint: 1 }, 1.4, peak + 23, 24, 12, 0.5));
        }
        const front = reach * 0.955;
        facade(mould, 0, front - 3, 0, () => mould.slab({ kind: "clay", colour: "#4a2f33" }, [archway(40, 45)], 0, 5, 1.4));
        for (const side of [-1, 1]) mould.sheet({ kind: "felt", colour: "#ffffff", tint: 2 }, 12, 9, (across, down) => { const pull = 1 - 0.62 * Math.sin(Math.min(1, down * 1.35) * Math.PI / 2) + 0.25 * Math.max(0, down - 0.62); return [side * (21 - across * 19 * pull), front + 3.4 + 1.1 * Math.sin(across * 15), 44 - down * 44 - 7 * across * (1 - down)]; });
        facade(mould, 0, front + 2, 44, () => mould.slab({ kind: "painted", colour: "#ffffff", tint: 1 }, [[...softly([[-31, 2], [-31, -13], [-18, -19], [18, -19], [31, -13], [31, 2]], [0, 3, 4, 4, 3, 0])]], 0, 3.4, 1.2));
        facade(mould, 0, front + 5, 52, () => mould.slab({ kind: "painted", colour: "#f6d36a" }, [Array.from({ length: 10 }, (_, side): Flat => [Math.sin((side / 5) * Math.PI) * (side % 2 ? 3.4 : 7.4), -Math.cos((side / 5) * Math.PI) * (side % 2 ? 3.4 : 7.4)])], 0, 2, 0.9));
        for (let rope = 0; rope < 9; rope++) {
            const turn = (rope / 8) * Math.PI * 1.1 - 0.16;
            if (Math.abs(turn - Math.PI / 2) < 0.3) continue;
            const [[x, y], [toX, toY]] = [spotOf(turn, 1), spotOf(turn, 1.24)];
            mould.tube({ kind: "cloth", colour: "#d9cdb8" }, [[x, y, eave], [toX, toY, 1.4]], 0.6, 5);
            mould.tube(timber, [[toX, toY, -2], [toX + Math.cos(turn) * 2, toY + 1, 5]], 1.3, 6);
        }
    });

const clothes = ["#f4ecdf", "#6fb1c9", "#ee8f7a", "#f2cf74", "#9fbf7a", "#b79ac8", "#e9b8a2", "#7f97b8"];
export const laundry = (variant: number): Mould =>
    model(`out laundry${variant % 6}`, (mould) => {
        const cloth: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
        const mirrored = (half: readonly Flat[]): Flat[] => [...half, ...half.toReversed().map(([x, y]): Flat => [-x, y])];
        const loops: readonly (readonly Flat[])[] = [
            mirrored([[4, 0], [9, 0], [17, 9], [12.6, 13.4], [9.6, 10.4], [10, 28]]),
            mirrored([[8, 0], [9, 12], [10, 33], [2.4, 33], [0.6, 14]]),
            [[-11, 0], [11, 0], [11.4, 27], [-11, 26]],
            mirrored([[3, 0], [7, 0], [8.4, 9], [6, 14], [13, 34], [6, 35.6]]),
            [[-8, 0], [-3, 0], [-3, 9], [-4, 13], [-10, 14.6], [-11, 11], [-8, 8.6]],
            mirrored([[4, 0], [8, 0], [15, 24], [10.4, 25.6], [8.4, 13], [9, 24]]),
        ];
        facade(mould, 0, 0, 0, () => {
            mould.slab(cloth, [loops[variant % 6]], -0.9, 1.9, 0.8);
            if (variant % 6 === 0) { mould.slab({ ...cloth, colour: "#d4d4d4" }, [[[-4, 0], [4, 0], [0, 5]]], 0.6, 1, 0.4); for (let button = 0; button < 3; button++) mould.ball(cream, 0, 9 + button * 5, 1.4, 0.8); }
            if (variant % 6 === 1) mould.box({ ...cloth, colour: "#d4d4d4" }, 0, 1.4, 0.6, 17, 2.8, 0.9, 0.4);
            if (variant % 6 === 2) for (const at of [19, 22.6]) mould.box({ kind: "cloth", colour: "#f4ecdf" }, 0.2, at, 0.6, 21.4, 1.8, 0.8, 0.3);
            if (variant % 6 === 4) mould.within(moved(13, 0, 0), () => mould.slab(cloth, [loops[4]], -0.9, 1.9, 0.8));
            if (variant % 6 === 5) for (let row = 0; row < 3; row++) mould.box({ kind: "cloth", colour: "#f4ecdf" }, 0, 7 + row * 5, 0.6, 15, 1.6, 0.8, 0.3);
        });
        for (const x of ([[-6, 6], [-7, 7], [-9, 9], [-5, 5], [-5.4, 7.6], [-6, 6]] as const)[variant % 6]) mould.box({ kind: "wood", colour: "#d8ae7c", along: 2 }, x, 0.4, -2.4, 1.5, 2.6, 4.6, 0.5);
    });
export const washingLine = (toys: Diorama, from: Vec, to: Vec, { size = 1, sag = 8, tones = clothes, seed = 1 }: { size?: number; sag?: number; tones?: readonly string[]; seed?: number } = {}): void => {
    const [wayX, wayY] = [to[0] - from[0], to[1] - from[1]];
    const at = (share: number): Vec => [from[0] + wayX * share, from[1] + wayY * share, mix(from[2], to[2], share) - 4 * sag * size * share * (1 - share)];
    const far = Math.hypot(wayX, wayY) / size;
    toys.loose.tube({ kind: "cloth", colour: "#efe6d4" }, Array.from({ length: 17 }, (_, step) => at(step / 16)), 0.7 * size, 5);
    let [along, place] = [16 + 8 * luck(seed, 0), 0];
    while (along < far - 14) {
        const variant = Math.floor(luck(seed + 2, place * 1.7) * 7.9 + place) % 6;
        const [x, y, z] = at(along / far);
        toys.copy(laundry(variant), placed(moved(x, y, z), spun(Math.atan2(wayY, wayX)), spun((luck(seed + 4, place) - 0.5) * 0.4, 0), spun((luck(seed + 5, place) - 0.5) * 0.12, 1), sized(size)), of(tones, Math.floor(luck(seed + 6, place) * 9) + place), "#ffffff", place % 29);
        along += [31, 24, 28, 29, 31, 34][variant] + 9 * luck(seed + 8, place++);
    }
    toys.top = Math.max(toys.top, from[2] + 6, to[2] + 6);
};

export const column = (variant: number): Mould =>
    model(`out column${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const fluted = (low: number, high: number, reach: number) => {
            mould.weave(56, 9, (side, row) => {
                if (!side && !row) mould.wear({ ...stone, along: 2 });
                const [turn, share] = [(side / 56) * whole, row / 8];
                const wave = Math.cos(turn * 14);
                const out = (reach * (1 - 0.14 * share) + 0.35 * Math.sin(share * Math.PI)) * (1 + 0.055 * (Math.abs(wave) * 2 - 1));
                const lean = Math.sin(turn * 28) * 0.45;
                mould.corner(Math.cos(turn) * out, Math.sin(turn) * out, low + (high - low) * share, Math.cos(turn + lean), Math.sin(turn + lean), 0.02);
            }, true);
        };
        if (kind < 3) {
            mould.box(stone, 0, 0, -2, 25, 25, 6, 1.4);
            mould.lathe(stone, 0, 0, 3, eased([[0, 0], [12, 0], [12, 4], [10, 6], [0, 6]], [0, 1.8, 1.8, 0.8, 0]), 32);
        }
        if (kind === 0) {
            fluted(8, 100, 9.6);
            mould.lathe(stone, 0, 0, 98, eased([[0, 0], [8.4, 0], [9.4, 2], [8.6, 4], [12.4, 9], [0, 9]], [0, 0.6, 0.8, 0.8, 1.4, 0]), 32);
            mould.box(stone, 0, 0, 107, 27, 27, 6, 1.4);
        } else if (kind === 1) {
            fluted(8, 92, 9);
            mould.lathe(stone, 0, 0, 90, eased([[0, 0], [8, 0], [9, 2], [8, 3.4], [9, 12], [12, 19], [0, 19]], [0, 0.6, 0.8, 0.8, 4, 1, 0]), 28);
            for (let leaf = 0; leaf < 16; leaf++) mould.within(placed(spun((leaf / 16) * whole + (leaf % 2 ? 0 : 0.2)), moved(8.2, 0, leaf % 2 ? 93 : 98)), () => mould.sheet(stone, 5, 7, (across, down) => [3.4 * (1 - down) ** 2 * (1 + 0.2 * Math.sin(across * Math.PI)), (across - 0.5) * 5.6 * Math.sin(Math.min(1, 0.32 + down) * Math.PI * 0.62), 9.4 * (1 - down) - 1.8 * Math.max(0, 0.22 - down) * 5]));
            for (const x of [-1, 1]) for (const y of [-1, 1]) mould.ball(stone, x * 10.4, y * 10.4, 107, 3.4, 3.4, 3);
            mould.box(stone, 0, 0, 109, 28, 28, 5, 1.4);
        } else if (kind === 3) {
            mould.box(stone, 0, 0, -2, 25, 25, 6, 1.4);
            mould.lathe(stone, 0, 0, 3, eased([[0, 0], [12, 0], [12, 4], [10, 6], [0, 6]], [0, 1.8, 1.8, 0.8, 0]), 32);
            fluted(8, 42, 9.6);
            mould.blob(stone, 0, 0, 42, 9.4, 9.2, 6, 0.44, 3, 2.2, 22);
            mould.within(placed(moved(27, 9, 8.6), spun(0.5), spun(Math.PI / 2, 1)), () => { mould.within(moved(0, 0, -17), () => fluted(0, 34, 9)); for (const end of [-17, 17]) mould.blob(stone, 0, 0, end, 8.4, 8.4, 3.4, 0.4, end + 20, 2, 20); });
            for (const [x, y, reach] of [[-15, 12, 4], [12, 16, 3], [-10, 18, 2.4]] as const) mould.blob(stone, x, y, reach * 0.6, reach, reach * 0.9, reach * 0.8, 0.4, x + 20, 2, 12);
            mould.blob({ kind: "foliage", colour: "#7a9a4e" }, -9, 9, 5, 6.4, 5, 4, 0.4, 6, 2, 12);
        } else {
            mould.box(stone, 0, 0, -2, 23, 23, 9, 1.6);
            for (let block = 0; block < 6; block++) mould.box({ ...stone, colour: of(["#ffffff", "#ececec", "#f6f6f6"], block * 2 + 1) }, 0, 0, 7 + block * 15.4, 18, 18, 15, 1.4);
            mould.box(stone, 0, 0, 99, 23, 23, 4, 1.2);
            mould.box(stone, 0, 0, 102, 27, 27, 6, 1.6);
        }
    });

export const stoneLantern = (variant: number): Mould =>
    model(`out stoneLantern${variant % 3}`, (mould) => {
        const flame = shine(litBy(mould, true, 0, 0, [68, 40, 26][variant % 3], 190), "#ffcf7a");
        const sides = variant % 3 === 1 ? 4 : 6;
        const cut = (points: readonly Flat[], z: number, round: number | readonly number[] = 1) => mould.within(spun(sides === 4 ? Math.PI / 4 : Math.PI / 6), () => mould.lathe(stone, 0, 0, z, eased(points, round), sides));
        const house = (z: number, reach: number, high: number) => {
            mould.box(flame, 0, 0, z + 0.4, reach * 1.24, reach * 1.24, high - 0.8, 1);
            for (let post = 0; post < sides; post++) { const turn = ((post + 0.5) / sides) * whole; mould.box(stone, Math.cos(turn) * reach * 0.98, Math.sin(turn) * reach * 0.98, z, 3.4, 3.4, high, 1); }
        };
        if (variant % 3 === 0) {
            cut([[0, 0], [15, 0], [14, 5], [8, 8], [0, 8]], -1, [0, 1.6, 1.6, 2, 0]);
            mould.lathe(stone, 0, 0, 5, eased([[0, 0], [6, 0], [5, 6], [5, 34], [6.4, 38], [0, 38]], [0, 1, 4, 4, 1, 0]), 20);
            cut([[0, 0], [6, 0], [13, 6], [13, 9], [0, 9]], 41, [0, 1, 1.4, 1, 0]);
            house(50, 8.4, 13);
            cut([[0, 0], [19, 0], [18.6, 3], [8, 9], [3, 14], [0, 14]], 62, [0, 1.2, 1.4, 5, 2, 0]);
            mould.lathe(stone, 0, 0, 74, eased([[0, 0], [3.4, 0], [4.6, 4], [0, 11]], [0, 0.8, 2.4, 0]), 14);
        } else if (variant % 3 === 1) {
            for (const turn of [0.785, 2.356, 3.927, 5.498]) mould.tube(stone, curve([Math.cos(turn) * 7, Math.sin(turn) * 7, 20], [Math.cos(turn) * 17, Math.sin(turn) * 17, 20], [Math.cos(turn) * 17, Math.sin(turn) * 17, 0], 8), (share) => 3.4 - 0.6 * share, 8);
            cut([[0, 0], [12, 0], [14, 5], [0, 6]], 18, [0, 1.2, 1.4, 0]);
            house(23, 9, 11);
            mould.lathe(stone, 0, 0, 33, eased([[0, 0], [23, 0], [23, 3.4], [12, 9], [4, 12], [0, 12]], [0, 1.6, 2, 8, 3, 0]), 32);
            mould.lathe(stone, 0, 0, 44, eased([[0, 0], [3.4, 0], [4.4, 3.4], [0, 9]], [0, 0.8, 2, 0]), 14);
        } else {
            mould.blob(stone, 0, 0, 3, 14, 12, 6, 0.24, 5, 1.4, 20);
            for (let tier = 0; tier < 4; tier++) {
                const small = 1 - tier * 0.17;
                if (tier) mould.box(stone, 0, 0, 24 + (tier - 1) * 17, 12 * small, 12 * small, 14, 1.2);
                else house(7, 8, 12);
                mould.within(spun(Math.PI / 4), () => mould.lathe(stone, 0, 0, 18 + tier * 17, eased([[0, 0], [20 * small, 0], [20 * small, 2.4], [8 * small, 7], [0, 7]], [0, 1.2, 1.2, 6, 0]), 4));
            }
            mould.lathe(stone, 0, 0, 74, eased([[0, 0], [2.4, 0], [2.8, 6], [1, 14], [0, 14.4]], [0, 0.6, 1.4, 0.6, 0]), 12);
        }
        mould.blob({ kind: "foliage", colour: "#7a9a4e" }, 9, 9, 1.4, 5, 4, 2.6, 0.4, 7, 2, 12);
    });

export const cloudPine = (variant: number): Mould =>
    model(`out cloudPine${variant % 4}`, (mould) => {
        const [kind, way] = [variant % 4, variant % 2 ? -1 : 1];
        const trunk = [...curve([0, 0, -4], [way * (10 + kind * 2), 0, 12], [way * 4, 2, 30], 6), ...curve([way * 4, 2, 30], [way * -9, 4, 42], [way * -2, 0, 57], 6).slice(1)];
        mould.tube({ kind: "wood", colour: "#7b5a48", along: 2 }, trunk, (share) => 4.4 - 2.8 * share + 2.6 * Math.max(0, 0.16 - share) * 6, 9);
        for (let pad = 0; pad < 6; pad++) {
            const [x, y, z] = trunk[12 - pad];
            const [side, far, reach] = [(pad % 2 ? way : -way) * Number(pad > 0), 13 + 9 * luck(kind, pad), pad ? 11 + 6 * luck(kind + 4, pad) : 13];
            const at: Vec = [x + side * far, y + (luck(kind + 8, pad) - 0.5) * 16, z + 3 - 1.6 * luck(kind + 12, pad)];
            if (pad) mould.tube({ kind: "wood", colour: "#7b5a48" }, curve([x, y, z - 6], [x + side * far * 0.5, at[1] * 0.6, z - 5], at, 5), (share) => 1.7 - 0.7 * share, 6);
            for (const [aside, up, share] of [[0, 0, 1], [0.62, -0.7, 0.62], [-0.56, 0.5, 0.58]] as const) mould.blob({ kind: "foliage", colour: of(["#ffffff", "#e8e8e8", "#f4f4f4"], pad + Math.round(share * 3)), tint: 1 }, at[0] + aside * reach, at[1] + up * 3, at[2] + 2 + up, reach * 1.2 * share, reach * share, reach * 0.42 * (0.5 + share / 2), 0.34, pad * 3.1 + kind * 7 + share, 2.4, 18);
        }
    });

const bambooLeaf = (mould: Mould, [x, y, z]: Vec, turn: number, pitch: number, long: number, wide: number, tone: string): void =>
    mould.within(placed(moved(x, y, z), spun(turn), spun(pitch, 1)), () => mould.sheet({ kind: "clay", colour: tone, tint: 2 }, 7, 3, (along, across) => [along * long, (across - 0.5) * wide * Math.sin(Math.PI * Math.min(1, along ** 0.7 + 0.03)), Math.abs(across - 0.5) * wide * 0.3 - along * along * long * 0.34]));
export const bambooCane = (variant: number): Mould => model(`bamboo cane ${variant}`, (mould) => {
    const isThin = variant > 2;
    const lean = [-16, 13, 27, -21, 8, 18][variant];
    const spine = (up: number) => lean * Math.max(0, up / 340) ** 1.7;
    const points: Flat[] = [[isThin ? 3.4 : 6.4, -8]];
    const nodes: number[] = [];
    for (let node = 6 + 9 * luck(variant, 0); node < 340; node += (isThin ? 25 : 20) + 8 * luck(variant + 3, nodes.length) + nodes.length * 0.5) {
        const reach = (isThin ? 3.4 : 6.4) * (1 - 0.0011 * node);
        points.push([reach * 0.96, node - 2.4], [reach * 1.18, node], [reach * 0.98, node + 2.2]);
        nodes.push(node);
    }
    const ridges = eased([...points, [2, 344]], 0.9, 2);
    mould.weave(isThin ? 8 : 14, ridges.length, (side, ring) => {
        const [turn, [reach, up, out, high]] = [(side / (isThin ? 8 : 14)) * whole, ridges[ring]];
        mould.wear({ kind: "clay", colour: nodes.some((node) => up > node - 5 && up < node) ? "#ffffff" : "#dfdfdf", tint: 1 });
        mould.corner(spine(up) + Math.cos(turn) * reach, Math.sin(turn) * reach, up, Math.cos(turn) * out, Math.sin(turn) * out, high);
    }, true);
    for (const [place, node] of nodes.entries()) {
        if (place < 4 || luck(variant + 6, place) < 0.3) continue;
        const [turn, far] = [(place % 2 ? 0 : Math.PI) + (luck(variant + 9, place) - 0.5) * 1.9, 13 + 12 * luck(variant + 12, place)];
        const twig = curve([spine(node), 0, node], [spine(node) + Math.cos(turn) * far * 0.5, Math.sin(turn) * far * 0.5, node + 11], [spine(node) + Math.cos(turn) * far, Math.sin(turn) * far, node + 9], 5);
        mould.tube({ kind: "clay", colour: "#e4e4e4", tint: 1 }, twig, 0.7, 5);
        for (let blade = 0; blade < 6; blade++) bambooLeaf(mould, twig[Math.min(5, 1 + blade)], turn + (blade % 2 ? 0.75 : -0.75) * (1 - blade * 0.12), 0.15 + 0.5 * luck(place, blade + variant), 21 + 12 * luck(place + 7, blade), 5.6, ["#ffffff", "#dcdcdc", "#eeeeee"][blade % 3]);
    }
});

export const brazier = (variant: number, lit = true): Mould =>
    model(`out brazier${variant % 3}${lit}`, (mould) => {
        const kind = variant % 3;
        const [up, wide] = ([[33, 15], [44, 10], [27, 17]] as const)[kind];
        if (kind === 0) {
            for (let leg = 0; leg < 3; leg++) { const turn = (leg / 3) * whole + Math.PI / 6; mould.tube(black, curve([Math.cos(turn) * 11, Math.sin(turn) * 11, 32], [Math.cos(turn) * 5, Math.sin(turn) * 5, 14], [Math.cos(turn) * 15, Math.sin(turn) * 15, 0], 8), 1.7, 7); }
            mould.tube(black, ringOf(8, 14, 20), 1.1, 6);
            mould.lathe({ kind: "metal", colour: "#8a6a4a" }, 0, 0, 22, eased([[0, 0], [7, 1], [15.4, 9], [16.4, 13], [13.6, 13], [0, 7]], [0, 4, 4, 1.4, 1.4, 0]), 28);
        } else if (kind === 1) {
            mould.lathe(black, 0, 0, -1, eased([[0, 0], [8, 0], [7, 4], [2, 7], [2, 34], [0, 34]], [0, 1, 1.4, 2, 0.6, 0]), 16);
            for (let strap = 0; strap < 8; strap++) { const turn = (strap / 8) * whole; mould.tube(black, curve([Math.cos(turn) * 2, Math.sin(turn) * 2, 32], [Math.cos(turn) * 10, Math.sin(turn) * 10, 32], [Math.cos(turn) * 11, Math.sin(turn) * 11, 48], 7), 0.9, 5); }
            for (const [z, reach] of [[40, 9.6], [48, 11]]) mould.tube(black, ringOf(reach, z, 22), 1, 6);
        } else {
            mould.lathe(stone, 0, 0, -2, eased([[0, 0], [15, 0], [14, 6], [8, 10], [8, 15], [19, 23], [20, 30], [16.6, 30], [0, 25]], [0, 1.8, 2, 3, 3, 5, 1.6, 1.4, 0]), 36);
        }
        for (let coal = 0; coal < 12; coal++) {
            const [turn, far] = [coal * 2.4, Math.sqrt((coal + 0.4) / 12) * wide * 0.74];
            mould.blob(coal % 3 ? { kind: "clay", colour: "#4a3a38" } : shine(lit, "#e85f1f", 0.32), Math.cos(turn) * far, Math.sin(turn) * far, up + 1, wide * 0.24, wide * 0.21, wide * 0.18, 0.4, coal, 2, 9);
        }
        if (lit) for (const [x, y, size, high, tone, power] of [[0, 0, 7, 28, "#f0801c", 0.14], [-5, 3, 4.4, 17, "#e86a18", 0.12], [5, 2, 4.6, 20, "#f59324", 0.16], [0.6, 3, 4, 17, "#ffc53a", 0.24]] as const) mould.within(moved(x * (wide / 15), y * (wide / 15), up), () => mould.weave(12, 9, (side, ring) => {
            if (!side && !ring) mould.wear({ kind: "glow", colour: tone, glow: power });
            const [turn, share] = [(side / 12) * whole, ring / 8];
            const out = size * (wide / 15) * Math.sin(Math.PI * share ** 0.62) * (1 - 0.3 * share);
            mould.corner(Math.cos(turn) * out + 2.4 * Math.sin(share * 5 + x) * share, Math.sin(turn) * out, high * share, Math.cos(turn), Math.sin(turn), share - 0.3);
        }, true));
    });

export const barn = (lit = false): Mould =>
    model(`out barn${lit}`, (mould) => {
        const [wide, deep, front] = [74, 84, 42];
        const boards: Skin = { kind: "painted", colour: "#ffffff", tint: 1, along: 2 };
        const roof: Skin = { kind: "painted", colour: "#ffffff", tint: 2 };
        const gable: Flat[] = [[-wide / 2, 0], [wide / 2, 0], [wide / 2, 34], [wide * 0.36, 55], [0, 68], [-wide * 0.36, 55], [-wide / 2, 34]];
        mould.box({ kind: "stone", colour: "#b9b2a6" }, 0, 0, -2, wide + 3, deep + 3, 6, 1.4);
        mould.within(placed(moved(0, front), spun(Math.PI / 2, 0)), () => mould.slab(boards, [gable], 0, deep, 1));
        for (let board = 1; board < 12; board++) { const x = (board / 12 - 0.5) * wide; const high = Math.abs(x) > wide * 0.36 ? 34 + (wide / 2 - Math.abs(x)) * 4 : 55 + (wide * 0.36 - Math.abs(x)) * 0.48; pane(mould, { ...boards, colour: "#d2d2d2" }, x, front + 0.2, 4, 0.9, high - 6); }
        for (const side of [-1, 1]) for (const [x, z, toX, toZ, rows] of [[wide / 2 + 4, 31, wide * 0.36, 57, 3], [wide * 0.36 + 1.4, 56.6, -1, 71, 3]] as const) {
            const [tilt, far] = [Math.atan2(toZ - z, x - toX), Math.hypot(toZ - z, x - toX)];
            mould.within(placed(moved(side * toX, 0, toZ), sized(side, 1, 1), spun(tilt, 1)), () => { for (let row = 0; row < rows; row++) mould.within(placed(moved((row + 0.5) * (far / rows), 0, 0.6), spun(0.06, 1)), () => mould.box({ ...roof, along: 1, colour: row % 2 ? "#ececec" : "#ffffff" }, 0, 0, -1, far / rows + 1.4, deep + 9, 3.2, 1.2)); });
        }
        for (const side of [-1, 1]) {
            mould.box(cream, side * 12.4, front + 1.4, 2, 24, 2.6, 32, 0.9);
            mould.box({ ...boards, colour: "#e4e4e4" }, side * 12.4, front + 2.4, 4, 20, 2, 28, 0.7);
            for (const way of [-1, 1]) mould.within(placed(moved(side * 12.4, front + 3.6, 18), spun(way * 0.63, 1)), () => mould.box(cream, 0, 0, -16.4, 2.6, 1.4, 33, 0.6));
            mould.box(cream, side * (wide / 2 - 0.8), front + 0.6, 2, 3.4, 2.4, 32, 0.8);
        }
        mould.box({ kind: "clay", colour: "#4a2f2a" }, 0, front + 0.6, 40, 19, 1.4, 17, 0.8);
        mould.blob(straw, 0, front + 1, 43, 8.6, 3.4, 5.4, 0.2, 4, 2, 16);
        for (const [x, z, w, h] of [[-10.6, 38, 3, 21], [10.6, 38, 3, 21], [0, 38, 24, 3], [0, 57, 24, 3]] as const) mould.box(cream, x, front + 1.8, z, w, 2.6, h, 0.8);
        mould.box({ kind: "wood", colour: "#94683f" }, 0, front + 5, 64, 3, 14, 3, 0.8);
        for (const side of [-1, 1]) sash(mould, lamplit(lit, 91, side + 2, 1), side * 30.4, front, 13, 6.4, 9);
        mould.box(boards, 0, -8, 68, 13, 13, 13, 1);
        for (const side of [0, 1]) pane(mould, black, side ? 6.8 : 0, side ? -8 : -1.2, 71, 8, 7, side ? 1 : 0);
        hipped(mould, roof, 80, 17, 17, [[0, 0], [1, 0], [0.12, 9], [0, 9.4]], [0, 0.05, 0.05, 0]);
        mould.tube(iron, [[0, 0, 88], [0, 0, 98]], 0.6, 5);
        facade(mould, 0, 0, 98, () => mould.slab(iron, [[[-7, 0.6], [4, 0.6], [4, -2], [8, 0], [4, 3], [4, 1.8], [-7, 1.8]]], -0.6, 1.2, 0.4));
    });
export const farmhouse = (lit = false): Mould => model(`out farmhouse${lit}`, (mould) => {
    const [wide, deep, high, peak] = [98, 38, 26, 20];
    const wall: Skin = { kind: "stone", colour: "#ffffff", tint: 1 };
    mould.box({ kind: "stone", colour: "#9c917e" }, 0, 0, -2, wide + 4, deep + 4, 5, 1.4);
    mould.within(spun(Math.PI / 2), () => {
        walled(mould, deep, wide, high, peak, wall);
        roofed(mould, deep, wide, high, peak, { kind: "painted", colour: "#ffffff", tint: 2 }, 6, 4);
    });
    for (let at = 0; at < 44; at++) {
        const [x, z] = [(luck(3, at) - 0.5) * 92, 4 + (at % 5) * 4.6];
        mould.box({ ...wall, colour: of(["#dcd6cd", "#ffffff", "#eee4d4", "#d0cbc6"], at) }, x, deep / 2 + (at % 9) * 0.08, z, 6 + 3 * luck(5, at), 1.5, 3.7, 0.8);
    }
    const front = deep / 2 + 0.4;
    mould.box({ kind: "stone", colour: "#8f8471" }, -6, front, 0, 15.6, 3, 21, 1);
    mould.box({ kind: "painted", colour: "#3f7f78" }, -6, front + 1, 0, 11, 2.6, 18, 0.8);
    mould.ball(brass, -2.4, front + 2.8, 9, 0.9);
    mould.box({ kind: "stone", colour: "#d8ccb6" }, -6, front + 5, 0, 17, 8, 2, 0.8);
    windowed(mould, -31, front, 9, 16, 10.5, lit);
    windowed(mould, 15, front, 9.4, 9.4, 9.6, false);
    windowed(mould, 36, front, 9.4, 9.4, 9.6, false);
    for (const side of [-1, 1]) {
        mould.box(wall, side * 43, 0, high + 4, 9, 13, peak + 7, 1);
        mould.box({ kind: "stone", colour: "#a4967e" }, side * 43, 0, high + peak + 10, 11, 15, 3, 1);
        for (const y of [-3.4, 3.4]) mould.post(clay("#b8644a"), side * 43, y, high + peak + 12, 2.5, 6, 0.8);
    }
    for (let leaf = 0; leaf < 17; leaf++) {
        const [turn, up] = [luck(8, leaf), leaf / 16];
        const x = up < 0.5 ? -16.5 + turn * 3 : -16 + (up - 0.5) * 42;
        const z = up < 0.5 ? 3 + up * 40 : 23.5 + turn * 3;
        mould.blob({ kind: "foliage", colour: of(["#5f9145", "#76a653", "#4f8240"], leaf) }, x, front + 1.6, z, 3.6, 2.6, 3.2, 0.5, leaf, 2, 10);
        if (leaf % 2) mould.ball(clay(of(["#e2647c", "#f08c9c"], (leaf - 1) / 2)), x + turn * 2, front + 4, z + 0.8, 1.7);
    }
});

export const silo = (): Mould =>
    model("out silo", (mould) => {
        const [reach, high] = [21, 104];
        mould.lathe({ kind: "stone", colour: "#b9b2a6" }, 0, 0, -2, eased([[0, 0], [reach + 2, 0], [reach + 2, 7], [0, 7]], 1.2), 36);
        mould.lathe({ kind: "painted", colour: "#ffffff", tint: 1 }, 0, 0, 4, eased([[0, 0], [reach, 0], [reach, high], [0, high]], [0, 0.6, 0.6, 0]), 36);
        for (let band = 0; band < 7; band++) mould.tube(steel, ringOf(reach + 0.3, 12 + band * (high / 7.4), 32), 0.9, 5);
        mould.lathe({ kind: "painted", colour: "#ffffff", tint: 2 }, 0, 0, high + 3, eased([[0, 0], [reach + 1.6, 0], [reach * 0.8, 10], [reach * 0.3, 16.4], [0, 17]], [0, 1.4, 8, 8, 0]), 36);
        mould.lathe(steel, 0, 0, high + 19, eased([[0, 0], [2.6, 0], [2.6, 4], [0, 5]], 0.8), 12);
        for (const side of [-1, 1]) mould.tube(steel, [[side * 3.4, reach + 2.4, 0], [side * 3.4, reach + 2.4, high + 4]], 0.7, 5);
        for (let rung = 0; rung < high / 6; rung++) mould.tube(steel, [[-3.4, reach + 2.4, 5 + rung * 6], [3.4, reach + 2.4, 5 + rung * 6]], 0.6, 4);
    });
export const windPump = (turn = 0): Mould =>
    model(`out windPump${turn % 12}`, (mould) => {
        const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
        for (const [x, y] of legs) mould.tube(first, [[x * 17, y * 17, 0], [x * 2.6, y * 2.6, 112]], 1.5, 6);
        for (let level = 1; level < 6; level++) {
            const [low, high] = [17 - (level - 1) * 2.7, 17 - level * 2.7];
            const [from, to] = [(level - 1) * 21, level * 21];
            for (let side = 0; side < 4; side++) {
                const [[ax, ay], [bx, by]] = [legs[side], legs[(side + 1) % 4]];
                mould.tube(first, [[ax * high, ay * high, to], [bx * high, by * high, to]], 0.8, 5);
                mould.tube(first, [[ax * low, ay * low, from], [bx * high, by * high, to]], 0.6, 4);
            }
        }
        mould.tube(steel, [[0, 0, 0], [0, 0, 112]], 1, 6);
        mould.within(spun(-0.5), () => {
            mould.box(steel, 0, 2, 110, 6, 18, 7, 1.6);
            mould.tube(steel, [[0, -5, 114], [0, -30, 114]], 1, 6);
            facade(mould, 0, 12, 114, () => mould.within(spun((turn / 12) * (whole / 14)), () => {
                for (let sail = 0; sail < 14; sail++) mould.within(spun((sail / 14) * whole), () => mould.within(placed(moved(17, 0, 0), spun(0.5, 0)), () => mould.box(second, 0, 0, -0.5, 21, 5.6 , 1.2, 0.5)));
                for (const reach of [12, 24]) mould.tube(steel, ringOf(reach, 0, 28), 0.7, 5);
                mould.lathe(steel, 0, 0, -2, eased([[0, 0], [4, 0], [3, 5], [0, 6]], [0, 0.8, 1.6, 0]), 14);
            }));
            mould.within(placed(moved(0, -34, 114), spun(Math.PI / 2)), () => facade(mould, 0, 0, 0, () => mould.slab(second, [[[-9, -7], [9, -3], [9, 3], [-9, 7]]], -0.7, 1.4, 0.6)));
        });
        mould.lathe(steel, 26, 14, 0, eased([[0, 0], [14, 0], [14, 9], [12.6, 9], [12.6, 6.4], [0, 6.4]], [0, 1, 0.6, 0.6, 0.4, 0]), 28);
        mould.lathe(water, 26, 14, 6, eased([[0, 1], [12.8, 1]], 0), 24);
    });

export const shelled = (mould: Mould, skin: Skin, long: number, wide: number, deep: number, { rise = 8, draft = 7, bow = 2.2, stern = 2.2, inner = "#b98a5a" }: { rise?: number; draft?: number; bow?: number; stern?: number; inner?: string } = {}): ((along: number, side: number, up?: number) => Vec) => {
    const girth = (along: number) => (wide / 2) * Math.max(0, 1 - Math.abs(along) ** (along > 0 ? bow : stern)) ** 0.62;
    const top = (along: number) => deep + rise * Math.abs(along) ** 3.2;
    const keel = (along: number) => -draft + (top(along) + draft - 2) * Math.abs(along) ** 7;
    const skinOf = (coat: Skin, grown: number, lift: number) => mould.sheet(coat, 45, 13, (across, down) => { const along = across * 2 - 1; const turn = (down - 0.5) * Math.PI; const [low, high] = [keel(along) + lift, top(along)]; return [along * (long / 2) * (1 - (1 - grown) * 0.3), Math.sign(turn) * Math.abs(Math.sin(turn)) ** 0.72 * girth(along) * grown, high - (high - low) * Math.max(0, Math.cos(turn)) ** 0.8]; }, lift ? -1 : 1);
    skinOf(skin, 1, 0);
    skinOf({ kind: "wood", colour: inner }, 0.9, 3);
    return (along, side, up = 0) => [along * (long / 2), side * girth(along), top(along) + up];
};
export const gunwale = (mould: Mould, skin: Skin, at: (along: number, side: number, up?: number) => Vec, thick: number): void => { for (const side of [-1, 1]) mould.tube(skin, Array.from({ length: 33 }, (_, step): Vec => at(-1 + (step / 32) * 2, side)), thick, 7); };
const oared = (mould: Mould, x: number, y: number, z: number, turn: number, long: number, tone = "#c69a66", dip = 0.16): void => mould.within(placed(moved(x, y, z), spun(turn), spun(dip, 1)), () => { mould.tube({ kind: "wood", colour: tone }, [[-long * 0.4, 0, 0], [long * 0.44, 0, 0]], 1.1, 6); mould.ball({ kind: "wood", colour: tone }, long * 0.52, 0, 0, long * 0.12, 3.4, 0.9); });
export const longBoat = (variant: 0 | 1 | 2 | 4 | 5 | 7): Mould =>
    model(`out longBoat${variant}`, (mould) => {
        const thwarts = (at: (along: number, side: number, up?: number) => Vec, spots: readonly number[], drop = 4) => { for (const along of spots) { const [x, y, z] = at(along, 1, -drop); mould.box({ kind: "wood", colour: "#d1a56c" }, x, 0, z, 9, y * 1.86, 2.4, 0.9); } };
        if (variant === 0) { const at = shelled(mould, first, 150, 34, 11, { rise: 9, bow: 2, stern: 2 }); gunwale(mould, { kind: "wood", colour: "#8d5f35" }, at, 1.4); thwarts(at, [-0.42, 0.36], 3); oared(mould, 4, 7, 11, 0.12, 66, "#d8b074", 0.04); }
        else if (variant === 1) {
            const at = shelled(mould, { kind: "enamel", colour: "#39363f" }, 214, 30, 9, { rise: 20, bow: 1.7, stern: 1.7, inner: "#8a4a3c" });
            gunwale(mould, brass, at, 1);
            mould.within(moved(105, 0, 27), () => facade(mould, 0, 1, 0, () => mould.slab(brass, [[[-4, 6], [1, 6], [1.4, -4], [6, -8], [5, -17], [1, -19], [-1, -14], [-2, -6]]], -1.4, 1.8, 0.5)));
            for (let tooth = 0; tooth < 5; tooth++) mould.box(brass, 108, 0, 23 + tooth * 3.4, 7, 1.4, 1.6, 0.5);
            mould.box({ kind: "felt", colour: "#ffffff", tint: 1 }, 4, 0, 3, 26, 19, 6, 2.6);
            mould.box({ kind: "felt", colour: "#ffffff", tint: 1 }, -10, 0, 5, 5, 20, 13, 2.2);
            for (const side of [-1, 1]) mould.ball(brass, -10, side * 9, 19, 1.7);
            thwarts(at, [0.44, -0.46], 2);
            mould.box({ kind: "wood", colour: "#4a3a34" }, -82, 0, 13, 22, 14, 2.4, 1);
            oared(mould, -72, 13, 21, 0.5, 78, "#d8b074", 0.2);
        } else if (variant === 2) {
            const at = shelled(mould, { kind: "wood", colour: "#9a6c42" }, 176, 36, 10, { rise: 12, bow: 3, stern: 3 });
            gunwale(mould, { kind: "wood", colour: "#6d4a2c" }, at, 1.5);
            mould.sheet({ kind: "wood", colour: "#d3b06e", along: 1 }, 15, 21, (across, down) => { const turn = down * Math.PI; return [-32 + across * 58, -Math.cos(turn) * 18 * (1 + 0.02 * Math.sin(across * 60)), 9 + Math.sin(turn) * 21 + 0.5 * Math.sin(across * 50)]; });
            for (let hoop = 0; hoop < 4; hoop++) mould.tube({ kind: "wood", colour: "#8d6440" }, Array.from({ length: 15 }, (_, step): Vec => { const turn = (step / 14) * Math.PI; return [-32 + hoop * 19.3, -Math.cos(turn) * 18.6, 9 + Math.sin(turn) * 21.8]; }), 0.9, 5);
            thwarts(at, [0.52, -0.66], 2);
            heaped(mould, ["#d8453c", "#f0a83f", "#8fb84a"], 60, 0, 11, 11, 9, 3.4, 11, 2);
        } else if (variant === 4) {
            const at = shelled(mould, first, 160, 20, 10, { rise: 14, bow: 2.4, stern: 2.4 });
            gunwale(mould, { kind: "wood", colour: "#d8b074" }, at, 1.3);
            thwarts(at, [-0.4, 0, 0.4], 2);
            mould.within(moved(0, 46, 0), () => mould.tube({ kind: "wood", colour: "#d8b074" }, [[-46, 0, 3], [-36, 0, 0], [36, 0, 0], [46, 0, 3]], (share) => 3.6 * Math.sin(Math.min(0.96, 0.08 + share * 0.86) * Math.PI) ** 0.3, 10));
            for (const x of [-28, 28]) { mould.tube({ kind: "wood", colour: "#a5723f" }, curve([x, -9, 12], [x, 20, 19], [x, 46, 2], 9), 1.6, 7); for (const y of [-7, 8]) mould.tube({ kind: "cloth", colour: "#e8d8b0" }, ringOf(2.4, 0, 8).map(([a, b]): Vec => [x + a, y, 13 + b]), 0.7, 4); }
            oared(mould, 2, 3, 13, 0.06, 60, "#c58f55", 0.03);
            for (const side of [-1, 1]) for (let mark = 0; mark < 9; mark++) { const [x, y, z] = at(-0.6 + mark * 0.15, side, -4); mould.box(second, x, y * 0.985, z - 1.6, 5, 1.4, 3, 0.6); }
        } else if (variant === 5) {
            const at = shelled(mould, first, 170, 52, 16, { rise: 12, bow: 2.2, stern: 4 });
            gunwale(mould, cream, at, 1.8);
            thwarts(at, [-0.6, -0.1, 0.42], 3);
            mould.box({ kind: "wood", colour: "#c69a66" }, 44, 0, 14, 40, 26, 2.4, 1);
            mould.tube({ kind: "wood", colour: "#a5723f" }, [[14, 0, 6], [18, 0, 84]], (share) => 2.6 - share, 8);
            mould.tube({ kind: "wood", colour: "#a5723f" }, [[58, 6, 36], [20, 3, 82], [-42, -4, 156]], (share) => 0.9 + 1.6 * Math.sin(share * Math.PI), 8);
            mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 2 }, 15, 15, (across, down) => { const [ax, az] = [mix(56, -41, across), mix(37, 154, across)]; const [bx, bz] = [mix(54, -62, across), mix(36, 30, across)]; const swell = Math.sin(across * Math.PI) * Math.sin(down * Math.PI * 0.9) * 15; return [mix(ax, bx, down), 5 + swell - across * 5, mix(az, bz, down)]; });
            mould.box({ kind: "wood", colour: "#8d5f35" }, -88, 0, -5, 6, 2.6, 27, 1.2);
        } else {
            const at = shelled(mould, { kind: "wood", colour: "#a8743f" }, 196, 44, 13, { rise: 34, bow: 2.6, stern: 2.6 });
            gunwale(mould, { kind: "wood", colour: "#6d4a2c" }, at, 2);
            for (const end of [-1, 1]) mould.tube({ kind: "wood", colour: "#6d4a2c" }, Array.from({ length: 15 }, (_, step): Vec => { const turn = step * 0.42; const reach = 7 - step * 0.4; return [end * (103 - 7 + Math.cos(turn - 0.6) * reach), 0, 52 + Math.sin(turn - 0.6) * reach]; }), (share) => 3 - 1.4 * share, 8);
            thwarts(at, [-0.5, -0.2, 0.2, 0.5], 1);
            for (let shield = 0; shield < 8; shield++) for (const side of [-1, 1]) { const [x, y, z] = at(-0.56 + shield * 0.16, side, 0); mould.within(placed(moved(x, y + side * 1.4, z), spun(side > 0 ? 0 : Math.PI)), () => facade(mould, 0, 0, 0, () => { mould.lathe(shield % 2 ? first : second, 0, 0, 0, eased([[0, 0], [6.6, 0], [6, 1.6], [0, 2.4]], [0, 0.6, 1, 0]), 20); mould.ball(brass, 0, 0, 2.6, 1.7, 1.7, 1); })); }
            mould.tube({ kind: "wood", colour: "#8d5f35" }, [[0, 0, 2], [0, 0, 104]], (share) => 2.8 - share, 8);
            mould.tube({ kind: "wood", colour: "#8d5f35" }, [[0, -44, 96], [0, 44, 96]], 1.7, 7);
            for (let strip = 0; strip < 7; strip++) mould.sheet({ kind: "cloth", colour: "#ffffff", tint: strip % 2 ? 2 : 1 }, 5, 13, (across, down) => { const y = -42 + ((strip + across) * 84) / 7; const belly = Math.sin(down * Math.PI * 0.94) * 13 * (1 - (y / 60) ** 2); return [3 + belly, y * (1 - 0.06 * down), 95 - down * 62]; });
        }
    });

export const upturned = (mould: Mould, tile: Skin, x: number, y: number, z: number, wide: number, deep: number, high: number, trim: Skin = { kind: "painted", colour: "#c9433a" }, lift = 7): void => mould.within(moved(x, y, z), () => {
    const half = Math.max(wide * 0.16, (wide - deep) / 2 + deep * 0.12);
    const drop = (share: number) => high * (1 - share) ** 1.55;
    const corner = (side: number, share: number) => lift * Math.abs(side) ** 5 * share ** 3;
    for (const front of [1, -1]) {
        const ribs = Math.round(wide / 7);
        mould.sheet(tile, ribs * 4 + 1, 11, (across, down) => { const side = across * 2 - 1; return [mix(half, wide / 2, down) * side, (front * down * deep) / 2, drop(down) + corner(side, down) + 0.8 * Math.cos(across * ribs * whole)]; }, front);
        const flank = Math.round(deep / 7);
        mould.sheet(tile, flank * 4 + 1, 11, (across, down) => { const side = across * 2 - 1; return [front * mix(half, wide / 2, down), (side * down * deep) / 2, drop(down) + corner(side, down) + 0.8 * Math.cos(across * flank * whole)]; }, -front);
        for (const side of [-1, 1]) { mould.tube({ ...tile, colour: tile.colour }, Array.from({ length: 11 }, (_, step): Vec => { const share = step / 10; return [side * mix(half, wide / 2 + 1, share), (front * share * (deep + 2)) / 2, drop(share) + lift * share ** 3 + 1]; }), 1.7, 7); mould.ball(brass, side * (wide / 2 + 1.4), (front * (deep + 3)) / 2, lift + 2.4, 1.9); }
        mould.tube(trim, Array.from({ length: 21 }, (_, step): Vec => { const side = step / 10 - 1; return [(side * wide) / 2, (front * deep) / 2, corner(side, 1) - 1.5]; }), 1.4, 6);
        mould.tube(trim, Array.from({ length: 21 }, (_, step): Vec => { const side = step / 10 - 1; return [(front * wide) / 2, (side * deep) / 2, corner(side, 1) - 1.5]; }), 1.4, 6);
    }
    mould.box(trim, 0, 0, -2.6, wide * 0.86, deep * 0.86, 3, 1);
    mould.tube(tile, [[-half - 4, 0, high + 5], [-half, 0, high + 2], [half, 0, high + 2], [half + 4, 0, high + 5]], 2.3, 8);
    for (const side of [-1, 1]) mould.ball(brass, side * (half + 4.6), 0, high + 6.6, 2.3);
});
export const flight = (mould: Mould, skin: Skin, x: number, y: number, z: number, wide: number, deep: number, high: number, steps: number, seed = 0): void => { for (let step = 0; step < steps; step++) { const [run, up] = [deep / steps, high / steps]; mould.box(skin, x + (seed ? (luck(seed, step) - 0.5) * 1.6 : 0), y - step * run - (deep - step * run) / 2, z + step * up, wide - (seed ? 1.4 * luck(seed + 1, step) : 0), deep - step * run, up + (seed ? 0.7 * luck(seed + 2, step) : 0), Math.min(1.6, up * 0.3)); } };

export const gateway = (variant: 0 | 2 | 3): Mould =>
    model(`out gateway${variant}`, (mould) => {
        const red: Skin = { kind: "painted", colour: "#ffffff", tint: 1 };
        if (variant === 0) {
            for (const side of [-1, 1]) { mould.within(placed(moved(side * 44, 0, 0), spun(side * -0.05, 1)), () => { mould.lathe(red, 0, 0, 0, eased([[0, 0], [7, 0], [6, 100], [0, 100]], [0, 0.8, 0.6, 0]), 22); mould.lathe({ kind: "stone", colour: "#6f6a70" }, 0, 0, 0, eased([[0, 0], [9.4, 0], [8.6, 8], [0, 8]], [0, 1, 1.6, 0]), 22); }); }
            const beam = (z: number, wide: number, deep: number, thick: number, bend: number, skin: Skin) => mould.sheet(skin, 25, 13, (across, down) => { const [side, turn] = [across * 2 - 1, down * whole]; const [c, s] = [Math.cos(turn), Math.sin(turn)]; return [(side * wide) / 2, Math.sign(c) * Math.abs(c) ** 0.4 * (deep / 2), z + bend * side * side + Math.sign(s) * Math.abs(s) ** 0.4 * (thick / 2)]; });
            beam(76, 108, 7, 8, 0, red); beam(101, 122, 11, 8, 6, red); beam(108, 134, 15, 7, 8, { kind: "painted", colour: "#3f3a42" });
            for (const side of [-1, 1]) for (const [z, up, wide] of [[107, 8, 134], [100.6, 6, 122], [76, 0, 108]] as const) mould.box(z === 107 ? { kind: "painted", colour: "#3f3a42" } : red, side * (wide / 2), 0, z + up - 3.4, 1.4, z === 107 ? 14 : 9, 6.6, 0.5);
            mould.box({ kind: "wood", colour: "#4a3a30" }, 0, 1, 80, 13, 4, 18, 1);
            mould.box(brass, 0, 3, 83, 7, 1.2, 12, 0.5);
            pendant(mould, { kind: "wood", colour: "#d8b873" }, [-37, 6, 72], [37, 6, 72], 10, 2.4, 17);
            for (const x of [-20, 0, 20]) mould.slab({ kind: "paper", colour: "#f4ecdc" }, [[[x - 2.4, 6], [x + 2.4, 6], [x + 2.4, 7], [x - 2.4, 7]]], 50 + Math.abs(x) * 0.16, 12, 0.3);
        } else if (variant === 2) {
            for (const side of [-1, 1]) { mould.box(stone, side * 40, 0, 0, 20, 20, 62, 2); mould.box(stone, side * 40, 0, 0, 24, 24, 8, 1.8); mould.box(stone, side * 40, 0, 60, 26, 26, 5, 1.8); mould.ball({ kind: "stone", colour: "#ffffff", tint: 1 }, side * 40, 0, 73, 9); for (let bar = 0; bar < 7; bar++) mould.within(placed(moved(side * 30, 2, 0), spun(side * 0.62)), () => { const [x, high] = [side * -(2 + bar * 4.2), 40 + 14 * Math.sin((bar / 6) * 1.5)]; mould.tube(black, [[x, 0, 3], [x, 0, high]], 0.9, 6); mould.lathe(brass, x, 0, high, eased([[0, 0], [1.5, 1.5], [0, 5]], 0.3), 8); if (!bar) for (const z of [8, 34]) mould.tube(black, [[x, 0, z], [x + side * -25, 0, z]], 1, 6); if (bar < 6) mould.within(placed(moved(x + side * -2.1, 0, 20), spun(Math.PI / 2, 0)), () => mould.tube(black, ringOf(1.8, 0, 10), 0.5, 4)); }); }
        } else {
            for (const side of [-1, 1]) { for (const y of [-8, 8]) mould.tube(second, [[side * 25, y, 0], [side * 25, y, 62]], 1.8, 7); for (let rung = 0; rung < 6; rung++) mould.tube(second, [[side * 25, -8, 9 + rung * 10], [side * 25, 8, 9 + rung * 10]], 1.1, 6); }
            for (const y of [-8, 8]) mould.tube(second, Array.from({ length: 17 }, (_, step): Vec => { const turn = (step / 16) * Math.PI; return [Math.cos(turn) * 25, y, 62 + Math.sin(turn) * 25]; }), 1.8, 7);
            for (let rung = 1; rung < 8; rung++) { const turn = (rung / 8) * Math.PI; mould.tube(second, [[Math.cos(turn) * 25, -9, 62 + Math.sin(turn) * 25], [Math.cos(turn) * 25, 9, 62 + Math.sin(turn) * 25]], 1.1, 6); }
            for (let bush = 0; bush < 54; bush++) { const share = luck(3, bush) * 1.06; const [turn, low] = [share * Math.PI, bush % 3 === 0]; const spot: Vec = low ? [(bush % 2 ? 1 : -1) * (25 + 2 * luck(5, bush)), (luck(4, bush) - 0.5) * 20, 4 + luck(6, bush) * 60] : [Math.cos(turn) * 26, (luck(4, bush) - 0.5) * 20, 62 + Math.sin(turn) * 26]; mould.blob({ kind: "foliage", colour: of(["#5f9a48", "#6fab52", "#4f8a40"], bush) }, ...spot, 5.4, 4.6, 4.6, 0.5, bush, 3, 10); if (bush % 2) mould.ball(first, spot[0], spot[1] + 4, spot[2] + 2, 2.5, 2.2, 2.3); }
            for (const side of [-1, 1]) mould.within(placed(moved(side * 23, 8, 0), spun(side * -0.7)), () => { for (let bar = 0; bar < 5; bar++) facade(mould, side * -(2.6 + bar * 4.4), 0, 3, () => mould.slab(second, [softly([[-1.8, 0], [1.8, 0], [1.8, -26 + bar * 1.6], [0, -29 + bar * 1.6], [-1.8, -26 + bar * 1.6]], 0.5)], 0, 1.6, 0.5)); for (const z of [8, 20]) mould.box(second, side * -11.4, -0.6, z, 21, 1.6, 3, 0.6); });
        }
    });

export const footbridge = (variant: 0 | 3 | 4, long = 130): Mould =>
    model(`out footbridge${variant} ${long}`, (mould) => {
        const [half, wide] = [long / 2, 36];
        if (variant === 0) {
            const top = (x: number) => 24 * (1 - (x / half) ** 2) + 5;
            const arch = (reach: number) => Array.from({ length: 15 }, (_, step): Flat => { const turn = Math.PI - (step / 14) * Math.PI; return [Math.cos(turn) * reach, -Math.sin(turn) * reach * 0.62]; });
            for (const y of [-wide / 2 + 5, wide / 2]) facade(mould, 0, y, 0, () => { mould.slab(stone, [[...arch(half * 0.5), ...Array.from({ length: 19 }, (_, step): Flat => { const x = half - (step / 18) * long; return [x, -top(x) - (Math.abs(x) < half * 0.97 ? 9 : 5)]; })]], -5, 5, 1.2); for (let block = 0; block < 9; block++) { const turn = Math.PI - ((block + 0.5) / 9) * Math.PI; mould.within(placed(moved(Math.cos(turn) * half * 0.56, -Math.sin(turn) * half * 0.36, 0), spun(Math.PI / 2 - turn * 1)), () => mould.box({ ...stone, colour: block % 2 ? "#e2e2e2" : "#f6f6f6" }, 0, 0, -0.6, half * 0.19, half * 0.14, 1.7 + (block % 2) * 0.24, 0.7)); } });
            for (let row = 0; row < 40; row++) { const x = -half + ((row % 13) + 0.5) * (long / 13) + (Math.floor(row / 13) % 2 ? 3 : 0); if (Math.abs(x) > half - 1 || row > 38) continue; mould.box({ ...stone, colour: of(["#d9d9d9", "#e9e9e9", "#c9c9c9"], row * 3 + Math.floor(row / 13)) }, x, (Math.floor(row / 13) - 1) * 8.8, top(x) - 5, long / 13 - 0.8, 8.2, 5, 1.2); }
            for (const y of [-wide / 2 + 2.5, wide / 2 - 2.5]) for (let cap = 0; cap < 11; cap++) { const x = -half + 6 + (cap / 10) * (long - 12); mould.within(placed(moved(x, y, top(x) + 8), spun(Math.atan((48 * x) / half / half), 1)), () => mould.box({ ...stone, colour: "#f4f4f4" }, 0, 0, 0, long / 11.6, 7, 3, 1.1)); }
        } else if (variant === 3) {
            const top = (x: number) => 24 - 15 * (1 - (x / half) ** 2);
            const count = Math.round(long / 7);
            for (let board = 1; board < count - 1; board++) { if (board === Math.round(count * 0.68)) continue; const x = -half + (board + 0.5) * (long / count); mould.within(placed(moved(x, 0, top(x)), spun((luck(3, board) - 0.5) * 0.14), spun(Math.atan((-30 * x) / half / half), 1)), () => mould.box({ kind: "wood", colour: of(["#a8783f", "#b98a55", "#96683a"], board * 2 + (board % 3)), along: 1 }, 0, 0, -1, long / count - 1.7, 25, 2, 0.8)); }
            for (const y of [-13, 13]) { mould.tube({ kind: "cloth", colour: "#c9a66a" }, Array.from({ length: 15 }, (_, step): Vec => { const x = -half + (step / 14) * long; return [x, y * 0.9, top(x) - 1]; }), 1.2, 6); mould.tube({ kind: "cloth", colour: "#d9bb84" }, Array.from({ length: 15 }, (_, step): Vec => { const x = -half + (step / 14) * long; return [x, y * 1.16, top(x) + 21 - 5 * (1 - (x / half) ** 2)]; }), 1.4, 6); for (let cord = 1; cord < 9; cord++) { const x = -half + (cord / 9) * long; mould.tube({ kind: "cloth", colour: "#d9bb84" }, [[x, y * 0.92, top(x) - 1], [x, y * 1.16, top(x) + 21 - 5 * (1 - (x / half) ** 2)]], 0.6, 5); } for (const end of [-1, 1]) { mould.tube(timber, [[end * half, y * 1.16, -4], [end * half, y * 1.16, 50]], 3, 9); mould.tube({ kind: "cloth", colour: "#d9bb84" }, ringOf(3.3, 45, 14).map(([a, b, c]): Vec => [end * half + a, y * 1.16 + b, c]), 0.8, 5); } }
        } else {
            for (let log = 0; log < 4; log++) mould.tube({ kind: "wood", colour: of(["#8d6440", "#a5764a", "#7f5836", "#98703f"], log) }, [[-half - 3 * luck(1, log), log * 8.4 - 12.6, 5], [0, log * 8.4 - 12.6 + (luck(2, log) - 0.5) * 2, 5.6], [half + 3 * luck(3, log), log * 8.4 - 12.6, 5]], (share) => 4.7 - 0.7 * Math.abs(share - 0.4), 12);
            for (const end of [-1, 1]) { for (let log = 0; log < 4; log++) mould.within(placed(moved(end * (half + (end < 0 ? 3 * luck(1, log) : 3 * luck(3, log)) + 0.2), log * 8.4 - 12.6, 5), spun((end * Math.PI) / 2, 1)), () => mould.lathe({ kind: "wood", colour: "#dcb683" }, 0, 0, 0, eased([[0, 0.8], [3.7, 0.2]], 0), 14)); mould.tube({ kind: "cloth", colour: "#d9bb84" }, [[end * half * 0.8, -18, 5], [end * half * 0.8, -13, 10.4], [end * half * 0.8, 13, 10.4], [end * half * 0.8, 18, 5]], 1.2, 6); }
            for (const [x, y, seed] of [[-half * 0.5, 13, 1], [half * 0.36, -14, 4], [half * 0.66, 14, 7]] as const) mould.blob({ kind: "foliage", colour: "#7fae52" }, x, y, 7, 11, 4, 2.6, 0.4, seed, 2.4, 14);
        }
    });

export const cord = (mould: Mould, spots: readonly Vec[], thick = 2.4, skin: Skin = { kind: "cloth", colour: "#d3b57c" }): void => {
    const ends = [0];
    for (let place = 1; place < spots.length; place++) ends.push(ends[place - 1] + Math.hypot(spots[place][0] - spots[place - 1][0], spots[place][1] - spots[place - 1][1], spots[place][2] - spots[place - 1][2]));
    const long = ends[ends.length - 1];
    const at = (far: number): Vec => {
        const next = Math.max(1, ends.findIndex((end) => end >= far - 0.001));
        const [from, to, share] = [spots[next - 1], spots[next], (far - ends[next - 1]) / Math.max(0.001, ends[next] - ends[next - 1])];
        return [mix(from[0], to[0], share), mix(from[1], to[1], share), mix(from[2], to[2], share)];
    };
    const steps = Math.max(2, Math.round(long / thick));
    for (let strand = 0; strand < 3; strand++)
        mould.tube(skin, Array.from({ length: steps + 1 }, (_, step): Vec => {
            const far = (step / steps) * long;
            const [here, ahead, past] = [at(far), at(Math.min(long, far + thick)), at(Math.max(0, far - thick))];
            const [x, y, z] = [ahead[0] - past[0], ahead[1] - past[1], ahead[2] - past[2]];
            const [flat, all, turn] = [Math.hypot(x, y), Math.hypot(x, y, z), far / (thick * 1.6) + strand * (whole / 3)];
            const [aside, along] = flat > all * 0.02 ? [-y / flat, x / flat] : [1, 0];
            const [out, up] = [Math.cos(turn) * thick * 0.5, (Math.sin(turn) * thick * 0.5) / all];
            return [here[0] + aside * out - z * along * up, here[1] + along * out + z * aside * up, here[2] + (x * along - y * aside) * up];
        }), thick * 0.58, 6);
};
const rung = (mould: Mould, skin: Skin, reach: number, high: number, z: number): void => {
    mould.lathe(skin, 0, 0, z, eased([[0, high * 0.4], [reach * 0.84, 0.5], [reach, 0], [reach * 0.84, high * 0.26], [reach * 0.72, high * 0.7], [reach * 0.42, high * 0.96], [0, high]], [0, 0.4, reach * 0.06, high * 0.16, high * 0.18, reach * 0.24, 0], 4), 30);
    mould.ball(ink, 0, 0, z + 0.6, reach * 0.24);
};
export const bell = (variant: number): Mould =>
    model(`out bell${variant % 5}`, (mould) => {
        const kind = variant % 5;
        if (kind === 3) {
            rung(mould, brass, 8.4, 13, 0);
            mould.lathe(first, 0, 0, 12.4, eased([[0, 0], [2.2, 0], [1.7, 4], [2.7, 10], [2, 15], [0, 16]], [0, 0.6, 2, 2.6, 1.4, 0], 3), 14);
            mould.lathe(brass, 0, 0, 11.6, eased([[0, 0], [3, 0], [2.6, 1.6], [0, 1.6]], 0.4), 14);
        } else {
            mould.lathe({ kind: "wood", colour: "#8d5f3c" }, 0, 0, 0, eased([[0, 0], [9.6, 0], [8.8, 2.6], [0, 2.6]], [0, 0.6, 1, 0]), 26);
            mould.lathe({ kind: "metal", colour: "#d9dce0" }, 0, 0, 3.4, eased([[0, 0], [7.6, 0], [7.2, 2.4], [4.4, 5.8], [0, 6.8]], [0, 0.4, 2, 2.6, 0], 4), 28);
            mould.lathe(brass, 0, 0, 9.6, eased([[0, 0], [1.4, 0], [1.4, 2.2], [0, 2.6]], 0.6), 12);
        }
    });

const laidEgg = (mould: Mould, colour: string, x: number, y: number, z: number, long: number, turn: number): void => mould.within(placed(moved(x, y, z), spun(turn), spun(Math.PI / 2 - 0.35, 1)), () => {
    mould.lathe({ kind: "clay", colour }, 0, 0, -long * 0.5, eased([[0, 0], [long * 0.3, long * 0.1], [long * 0.37, long * 0.4], [long * 0.24, long * 0.84], [0, long]], [0, long * 0.2, long * 0.24, long * 0.22, 0], 5), 16);
});
const twigged = (mould: Mould, tones: readonly string[], count: number, reach: number, high: number, thick: number, seed: number): void => {
    for (let twig = 0; twig < count; twig++) {
        const [turn, up, away] = [twig * 2.399 + luck(seed, twig), luck(seed + 3, twig), luck(seed + 5, twig)];
        const [far, bend] = [reach * (0.82 + 0.26 * away), 0.5 + 0.34 * luck(seed + 7, twig)];
        mould.tube({ kind: "wood", colour: of(tones, twig) }, [-1, 0, 1].map((end): Vec => [Math.cos(turn + end * bend) * far * (end ? 1.06 : 1), Math.sin(turn + end * bend) * far * (end ? 1.06 : 1), 1 + up * high + end * (away - 0.5) * high * 0.7]), (share) => thick * (1.1 - 0.5 * share), 5);
    }
};
export const nest = (variant: 1 | 2): Mould =>
    model(`out nest${variant}`, (mould) => {
        const [reach, high, thick, tones] = ([[27, 10, 1.25, ["#98785a", "#7d5f45", "#ad8f6c"]], [21, 7, 1.15, ["#c4b06a", "#a99a55", "#d6c583"]]] as const)[variant - 1];
        mould.lathe({ kind: "felt", colour: variant === 1 ? "#6d523b" : "#9c8a4c" }, 0, 0, -1, eased([[0, 0], [reach * 0.92, 0], [reach, high * 0.7], [reach * 0.82, high], [reach * 0.52, high * 0.44], [0, high * 0.36]], [0, 1, 2, 1.6, 2, 0], 3), 30);
        twigged(mould, tones, variant === 1 ? 74 : 62, reach * 0.94, high, thick, variant * 5 + 2);
        if (variant === 1) for (const [x, y, turn] of [[-6, -2, 0.4], [5.6, -3.4, 2.6], [0.6, 5, 1.5]]) laidEgg(mould, "#f3e8d2", x, y, 8.4, 12.6, turn);
        else {
            for (const [x, y, turn] of [[-6.4, -1, 0.4], [5.8, -3, 2.6], [-0.4, 5, 1.5], [-0.6, -6, 0.1], [7, 4.4, 1]]) laidEgg(mould, "#d9dcc0", x, y, 6.6, 11.4, turn);
            for (let feather = 0; feather < 3; feather++) mould.within(placed(moved(Math.cos(feather * 2.2 + 0.5) * reach * 0.86, Math.sin(feather * 2.2 + 0.5) * reach * 0.86, high + 0.8), spun(feather * 1.7), sized(1, 1, 0.3)), () => mould.lathe({ kind: "clay", colour: "#f4eee2" }, 0, 0, 0, eased([[0, 0], [2.2, 0], [2.2, 2], [0, 2]], 1), 10));
        }
    });
export const hangingBasket = (variant: number): Mould =>
    model(`out hangingBasket${variant % 3}`, (mould) => {
        for (const turn of [0, 2.1, 4.2]) mould.tube(iron, [[0, 0, 22], [Math.cos(turn) * 6, Math.sin(turn) * 6, 6]], 0.5, 5);
        mould.lathe({ kind: "wood", colour: "#6a4f38" }, 0, 0, 0, eased([[0, 0], [5, 1], [7.6, 6], [0, 6]], [0, 2, 1, 0]), 18);
        heaped(mould, ["#5a8a52", "#76a052", "#477a52"], 0, 0, 5, 7, 7, 3.4, 12, variant);
        heaped(mould, of([["#d0607c", "#ecc4c0"], ["#8f6cc4", "#dcc4e4"], ["#e6a84a", "#d0607c"]], variant), 0, 0, 7.4, 7, 7, 2.3, 14, variant + 3);
        for (let vine = 0; vine < 5; vine++) mould.tube({ kind: "foliage", colour: "#5a8a52" }, [[Math.cos(vine * 1.26) * 7, Math.sin(vine * 1.26) * 7, 5], [Math.cos(vine * 1.26) * 9, Math.sin(vine * 1.26) * 9, 0], [Math.cos(vine * 1.26) * 8.4, Math.sin(vine * 1.26) * 8.4, -6 - vine]], 1.1, 5);
    });
export const flowerPail = (variant: number): Mould =>
    model(`out flowerPail${variant % 5}`, (mould) => {
        const kind = variant % 5;
        mould.lathe({ kind: "metal", colour: "#8f98aa" }, 0, 0, 0, eased([[0, 0], [5.4, 0], [7.4, 13], [6.4, 13], [0, 10]], [0, 0.8, 0.6, 0.6, 0]), 20);
        heaped(mould, ["#5a8a52", "#6c9a58"], 0, 0, 12, 6, 6, 2.6, 9, kind);
        heaped(mould, of([["#c9405a", "#dc7080"], ["#dcae3c", "#ecd078"], ["#9464c0", "#c0a0d8"], ["#e6d2cc", "#dc9cb0"], ["#dc803c", "#ecae64"]], kind), 0, 0, 16, 7.4, 7.4, 2.8, 13, kind + 1);
    });
export const gasLamp = (): Mould =>
    model("out gasLamp", (mould) => {
        litBy(mould, true, 0, 6, 49, 220);
        mould.lathe(iron, 0, 0, 0, eased([[5, 0], [5, 4], [2.6, 7], [1.7, 14], [1.5, 40], [3, 43], [0, 44]], [0, 1, 1, 2, 1, 1, 0]), 14);
        mould.lathe({ kind: "glow", colour: "#ffd394", glow: 0.8 }, 0, 0, 43, eased([[3.4, 0], [6.4, 13], [0, 13]], 0.6), 4);
        mould.lathe(iron, 0, 0, 55.6, eased([[8, 0], [7, 2], [2, 7], [0, 10]], [0, 0.6, 1, 0]), 4);
    });

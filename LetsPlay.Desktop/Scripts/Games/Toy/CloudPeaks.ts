import { clay, gloss, mixed, sides } from "./Clay.ts";
import { blend, colourOf } from "./Isle.ts";
import { litBy, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { of, ringOf, upturned } from "./Outdoors.ts";
import { facade, formed, luck, whole } from "./Props.ts";
import { rise } from "./Stage.ts";

export interface Air {
    haze: string;
    from: number;
    to: number;
}
const mistOf = (z: number, { from, to }: Air): number => 0.95 * Math.max(0, Math.min(1, (from - z) / (from - to))) ** 1.2;
export const seenAt = (x: number, row: number, z: number): Vec => [x, row + rise * z, z];

export const rockPillar = (mould: Mould, [x, y, top]: Vec, reach: number, foot: number, seed: number, air: Air, rough = 1): ((turn: number, z: number) => number) => {
    const [bare, lit, crack, moss, dry, haze] = ["#b17a5c", "#d6a078", "#6d4b4c", "#6f8c4a", "#96a25a", air.haze].map(colourOf);
    const long = top - foot;
    const ribAt = (turn: number, z: number) => lumps(Math.cos(turn) * 3.6 + seed, Math.sin(turn) * 3.6, z / 150 + seed);
    const edge = (turn: number, z: number) => {
        const fall = (top - z) / long;
        const ledge = ((top - z) / 38 + 0.5 * lumps(turn, seed, 1)) % 1;
        return reach * (1 + rough * (0.24 * lumps(Math.cos(turn) * 1.1 + seed * 2, Math.sin(turn) * 1.1, z / 220) + 0.17 * ribAt(turn, z)) + 0.05 * ledge - 0.12 * Math.sin(fall * 2.6));
    };
    const rows = Math.round(11 + reach * 0.25);
    const cap = Math.round(0.2 * (rows - 1)) / (rows - 1);
    formed(mould, "stone", Math.round(18 + reach * 0.5), rows, (across, down) => {
        const turn = across * whole;
        const share = Math.min(1, down / cap);
        const z = down < cap ? top - 4 + 6 * Math.cos(share * 1.5) + 4 * (1 - share ** 4) * lumps(Math.cos(turn) * share * 2, Math.sin(turn) * share * 2, seed) : top - 4 - ((down - cap) / (1 - cap)) ** 1.1 * (long - 4);
        const out = edge(turn, Math.min(top, z)) * share;
        return [x + Math.cos(turn) * out, y + Math.sin(turn) * out, z];
    }, (across, down) => {
        const [turn, z] = [across * whole, top - (Math.max(0, down - cap) / (1 - cap)) ** 1.1 * long];
        const green = down < cap ? 0.9 : Math.max(0, 0.9 - (down - cap) * 9) + Math.max(0, 0.7 * lumps(turn * 1.6, z / 44, seed + 4));
        const rock = blend(blend(bare, lit, 0.5 + 0.9 * lumps(turn * 1.2, z / 52, seed)), crack, Math.max(0, Math.min(0.85, -2.4 * ribAt(turn, z) - 0.12)));
        return blend(blend(rock, blend(moss, dry, 0.5 + lumps(across * 20, down * 14, seed)), Math.min(1, green)), haze, mistOf(z, air));
    }, true, 0.08 * mistOf(top, air));
    return edge;
};
export const windingStair = (mould: Mould, [x, y, top]: Vec, edge: (turn: number, z: number) => number, from: number, turns: number, fall: number, air: Air): void => {
    const count = Math.round(turns * 34);
    const rail: Vec[] = [];
    for (let step = 0; step < count; step++) {
        const share = step / (count - 1);
        const [turn, z] = [from + share * turns * whole, top - 3 - share * fall];
        const [out, tone] = [10 + Math.max(...[-0.3, 0, 0.3].map((aside) => edge(turn + aside, z))) * 0.5 + (edge(turn - 0.15, z) + edge(turn + 0.15, z)) * 0.25, mixed(step % 2 ? "#e0cba8" : "#cdb693", air.haze, mistOf(z, air))];
        mould.within(placed(moved(x, y, z), spun(turn)), () => {
            mould.box(clay(tone), out - 5, 0, -5, 34, (out * turns * whole) / count + 3, 6, 1.4);
            if (step % 3 === 0) mould.post(clay(mixed("#a8382e", air.haze, mistOf(z, air))), out + 9.6, 0, 0, 1.5, 15, 0.6);
        });
        rail.push([x + Math.cos(turn) * (out + 9.6), y + Math.sin(turn) * (out + 9.6), z + 14]);
    }
    for (let part = 0; part < 4; part++) {
        const run = rail.slice(Math.floor((part * count) / 4), Math.floor(((part + 1) * count) / 4) + 1);
        mould.tube(clay(mixed("#a8382e", air.haze, mistOf(run[Math.floor(run.length / 2)][2], air))), run, 1.6, 6);
    }
};

interface Tones {
    crest: string;
    body: string;
    foot: string;
}
const cloudDome = (mould: Mould, [x, y, z]: Vec, reach: number, high: number, seed: number, { crest, body, foot }: Tones): void => {
    const [bright, middle, low] = [crest, body, foot].map(colourOf);
    formed(mould, "cotton", Math.round(14 + reach * 0.3), Math.round(7 + reach * 0.08), (across, down) => {
        const [turn, out] = [across * whole, Math.sin(down * 1.6)];
        const [alongX, alongY] = [Math.cos(turn) * out, Math.sin(turn) * out];
        const rough = 1 + 0.22 * lumps(alongX * 1.7 + seed, alongY * 1.7, seed * 1.7) + 0.07 * lumps(alongX * 5, alongY * 5, seed);
        return [x + alongX * reach * rough, y + alongY * reach * rough * 0.86, z + Math.cos(down * 1.6) * high * rough];
    }, (_, down) => (down < 0.5 ? blend(bright, middle, down * 2) : blend(middle, low, down * 2 - 1)), true, 0.1);
};
const cloudMass = (mould: Mould, [x, y, z]: Vec, reach: number, seed: number, tones: Tones, wide = 1.5): void => {
    const place = (turn: number, out: number, size: number, tall: number, order: number) => cloudDome(mould, [x + Math.cos(turn) * out * reach * wide, y + Math.sin(turn) * out * reach * 0.8, z], reach * size, reach * tall, seed * 3 + order, tones);
    place(0, 0, 0.74, 0.42, 0);
    for (let mid = 0; mid < 5; mid++) place((mid + 0.8 * luck(seed, mid)) * 1.26, 0.5 + 0.22 * luck(seed + 1, mid), 0.38 + 0.22 * luck(seed + 2, mid), 0.26 + 0.16 * luck(seed + 3, mid), mid + 1);
    for (let small = 0; small < 11; small++) place((small + 0.7 * luck(seed + 4, small)) * 0.57, 0.66 + 0.24 * luck(seed + 5, small), 0.2 + 0.16 * luck(seed + 6, small), 0.12 + 0.1 * luck(seed + 7, small), small + 7);
};
const golden: Tones = { crest: "#fbe3bd", body: "#eec8a8", foot: "#c79ea6" };
const rosy: Tones = { crest: "#f1ccb0", body: "#d6a6aa", foot: "#a08cb4" };
export const peakCloud = (variant: number, isRosy = false): Mould => model(`peaks cloud${variant % 3}${isRosy ? " rosy" : ""}`, (mould) => cloudMass(mould, [0, 0, 0], 90, 31 + (variant % 3) * 4, isRosy ? rosy : golden, 1.6));

const hungLock = (mould: Mould, kind: number, body: Skin): void => facade(mould, 0, 0, 0, () => {
    mould.tube({ kind: "enamel", colour: "#a7a49c" }, [[-3.2, 7, 0], [-3.2, 2, 0], [-1.8, -0.4, 0], [1.8, -0.4, 0], [3.2, 2, 0], [3.2, 7, 0]], 0.95, 6);
    if (kind === 0) mould.box(body, 0, 10, -2, 12, 9, 4.4, 1.8);
    if (kind === 1) mould.slab(body, [ringOf(6.2, 0, 22).slice(1).map(([x, y]): Flat => [x, y + 10.6])], -2, 4.4, 1.5);
    if (kind === 2) mould.slab(body, [Array.from({ length: 30 }, (_, step): Flat => { const turn = (step / 30) * whole; return [7.2 * Math.sin(turn) ** 3, 10.4 - 6 * Math.cos(turn) + 2.4 * Math.cos(2 * turn) + 0.9 * Math.cos(3 * turn)]; })], -2, 4.4, 1.3);
    if (kind === 3) mould.box(body, 0, 11.4, -2, 8.6, 12, 4.4, 1.6);
    mould.ball(clay("#42352c"), 0, 10.4, 2.2, 1.2, 1.7, 0.7);
});
export const padlock = (variant: number): Mould => model(`peaks padlock${variant % 4}`, (mould) => hungLock(mould, variant % 4, { kind: "enamel", colour: "#ffffff", tint: 1 }));
export const wishRibbon = (variant: number): Mould => model(`peaks ribbon${variant % 3}`, (mould) => {
    const [long, sway] = [[17, 23, 13][variant % 3], [2, -3, 4][variant % 3]];
    mould.ball(clay("#b8342c"), 0, 0.6, -1, 2, 1.6, 2);
    for (const side of sides) mould.sheet(clay("#c43c30"), 3, 9, (across, down) => [side * (1 + down * 3) + (across - 0.5) * 3.4 + sway * down * down, 1.2 + 1.2 * Math.sin(down * 5 + side), -1 - down * (long + side * 2)]);
});

const lacquer: Skin = { kind: "painted", colour: "#a8382e" };
const gilt = gloss("#d9a441");
const jade: Skin = { kind: "enamel", colour: "#3f7a6c" };
export const peakGate = (): Mould => model("peaks gate", (mould) => {
    const stone: Skin = { kind: "stone", colour: "#c3b39a" };
    for (const side of sides) for (const [at, high] of [[36, 142], [92, 104]] as const) {
        mould.lathe(stone, side * at, 0, 0, eased([[0, 0], [13, 0], [13, 5], [10, 8], [9, 14], [0, 14]], [0, 1, 2, 2, 1, 0]), 28);
        mould.lathe(lacquer, side * at, 0, 13, eased([[0, 0], [7.4, 0], [6.8, high - 14], [0, high - 14]], [0, 0.4, 0.4, 0]), 26);
        for (const up of [18, high - 6]) mould.lathe(gilt, side * at, 0, up, eased([[0, 0], [8.2, 0], [8.2, 3.4], [0, 3.4]], [0, 0.8, 0.8, 0]), 26);
    }
    const beam = (x: number, z: number, wide: number, high: number): void => {
        mould.box({ kind: "painted", colour: "#2f6f74" }, x, 0, z, wide, 9, high, 1.6);
        for (const edge of [z - 1.4, z + high - 0.8]) mould.box(gilt, x, 0.4, edge, wide, 10, 2, 0.7);
        const count = Math.round(wide / 13);
        for (let panel = 0; panel < count; panel++) mould.box({ kind: "painted", colour: panel % 2 ? "#c9543a" : "#e2b85c" }, x - wide / 2 + (panel + 0.5) * (wide / count), 4.6, z + high * 0.22, wide / count - 4, 1.6, high * 0.5, 0.7);
    };
    beam(0, 104, 66, 12);
    beam(0, 134, 72, 12);
    mould.box({ kind: "painted", colour: "#27406a" }, 0, 3, 117, 40, 5, 16, 1.4);
    facade(mould, 0, 5.8, 125, () => {
        for (const line of [[[-17, 6.8], [17, 6.8]], [[-17, -6.8], [17, -6.8]], [[-19.4, -6.8], [-19.4, 6.8]], [[19.4, -6.8], [19.4, 6.8]]] as const) mould.tube(gilt, line.map(([x, y]): Vec => [x, y, 0]), 1.3, 6);
        for (const line of [[[0, -4.6], [0, 4]], [[-4.6, -1.4], [-4.6, 4], [4.6, 4], [4.6, -1.4]]] as const) mould.tube(gilt, line.map(([x, y]): Vec => [x, y, 0.6]), 0.9, 6);
    });
    for (const side of sides) { beam(side * 64, 72, 50, 10); beam(side * 64, 96, 54, 10); }
    for (const [x, z, wide] of [[0, 147, 88], [-66, 107, 66], [66, 107, 66]] as const) for (let bracket = 0; bracket < Math.round(wide / 11); bracket++) mould.box(bracket % 2 ? { kind: "painted", colour: "#c9543a" } : jade, x - wide / 2 + (bracket + 0.5) * (wide / Math.round(wide / 11)), 0, z, 6.4, 15, 7, 1.2);
    upturned(mould, jade, 0, 0, 155, 124, 44, 30, gilt, 13);
    for (const side of sides) upturned(mould, jade, side * 70, 0, 114, 84, 38, 22, gilt, 10);
    const isLit = litBy(mould, false, 0, 26, 40, 210);
    for (const side of sides) mould.within(moved(side * 64, 9, 42), () => {
        mould.lathe({ kind: "glow", colour: isLit ? "#ff6a3c" : "#d83a22", glow: isLit ? 0.5 : 0.09 }, 0, 0, -8, eased([[0, 0], [5, 0], [12, 9], [5.4, 18], [0, 18]], [0, 1, 6, 1, 0], 4), 24);
        for (let rib = 0; rib < 10; rib++) { const turn = rib * 0.628; mould.tube(clay("#9c2a1e"), [[4.8, -8], [10.4, -4], [12.2, 1], [10.4, 6], [5, 10]].map(([out, up]): Vec => [Math.cos(turn) * out, Math.sin(turn) * out, up]), 0.6, 5); }
        mould.lathe(gilt, 0, 0, 9.4, eased([[0, 0], [5.2, 0], [5.2, 2], [0, 2]], [0, 0.6, 0.6, 0]), 18);
        mould.lathe(gilt, 0, 0, -9.6, eased([[0, 0], [5.2, 0], [5.2, 2], [0, 2]], [0, 0.6, 0.6, 0]), 18);
        mould.tube(clay("#d9a441"), [[0, 0, -9], [0, 1, -18]], 1.3, 6);
        mould.tube(gilt, [[0, 0, 10], [0, -3, 30]], 0.7, 5);
    });
});

export const incenseBurner = (): Mould => model("peaks burner", (mould) => {
    const bronze: Skin = { kind: "enamel", colour: "#7c6240" };
    for (let leg = 0; leg < 3; leg++) { const turn = 0.52 + leg * 2.094; mould.tube(bronze, [[Math.cos(turn) * 12, Math.sin(turn) * 12, 16], [Math.cos(turn) * 19, Math.sin(turn) * 19, 9], [Math.cos(turn) * 16, Math.sin(turn) * 16, 0]], (share) => 3.8 - 1.2 * share, 9); }
    mould.lathe(bronze, 0, 0, 11, eased([[0, 0], [12, 0], [22, 8], [21, 18], [24, 21], [24, 24], [19, 24], [18, 19], [0, 19]], [0, 4, 5, 3, 1, 1, 1, 1, 0], 4), 40);
    for (const side of sides) mould.tube(bronze, [[side * 21, 0, 31], [side * 28, 0, 34], [side * 28, 0, 44], [side * 22, 0, 45]], 2.4, 8);
    mould.lathe({ kind: "sand", colour: "#c9b08a" }, 0, 0, 29.4, eased([[0, 0], [18, 0], [14, 2.4], [0, 3.4]], [0, 1, 4, 0], 3), 28);
    for (let stick = 0; stick < 9; stick++) { const [x, y] = [(luck(3, stick) - 0.5) * 24, (luck(5, stick) - 0.5) * 18]; mould.tube(clay("#a8382e"), [[x, y, 31], [x * 1.1, y * 1.1, 47 + 7 * luck(7, stick)]], 0.8, 5); mould.ball({ kind: "glow", colour: "#ff8a3c", glow: 0.4 }, x * 1.1, y * 1.1, 47.4 + 7 * luck(7, stick), 1.2); }
});

export const carvedRock = (): Mould => model("peaks rock", (mould) => {
    mould.blob({ kind: "stone", colour: "#a08873" }, 0, 0, 12, 36, 22, 40, 0.22, 5, 1.5, 44);
    mould.blob({ kind: "stone", colour: "#8f7a69" }, 31, 7, 4, 19, 16, 19, 0.3, 9, 1.8, 26);
    mould.blob({ kind: "foliage", colour: "#7a9450" }, -8, -4, 47, 18, 12, 7, 0.4, 3, 2.4, 20);
    facade(mould, -1, 21.4, 30, () => { for (const line of [[[0, -15], [0, 9]], [[-13, -5], [-13, 10], [13, 10], [13, -5]]] as const) mould.tube(clay("#b03428"), line.map(([x, y]): Vec => [x, y, -Math.abs(x) * 0.22]), 2.3, 8); });
});

export const lockStall = (): Mould => model("peaks stall", (mould) => {
    const pole: Skin = { kind: "wood", colour: "#7d5a40", along: 2 };
    mould.box(clay("#9d3a30"), 0, 10, 0, 86, 20, 20, 2);
    for (let fold = 0; fold < 10; fold++) mould.tube(clay(fold % 2 ? "#b24438" : "#8d3029"), [[-38 + fold * 8.5, 20.4, 18], [-38 + fold * 8.5, 21, 1]], 2.6, 7);
    mould.box({ kind: "wood", colour: "#a47a52" }, 0, 10, 19, 90, 24, 3, 1.2);
    for (let heap = 0; heap < 11; heap++) mould.box(gloss(of(["#c99a45", "#b8b2a6", "#b06a4a"], heap)), -36 + heap * 7.2, 6 + (heap % 3) * 5, 22, 5.8, 5, 4, 1.2);
    for (const side of sides) mould.post(pole, side * 44, -20, 0, 2.2, 82, 0.8);
    for (const up of [60, 80]) mould.tube(pole, [[-47, -20, up], [47, -20, up]], 1.8, 7);
    for (let lock = 0; lock < 18; lock++) mould.within(moved(-39 + (lock % 9) * 9 + (lock > 8 ? 4 : 0), -18, lock > 8 ? 60 : 80), () => hungLock(mould, lock % 4, gloss(of(["#c99a45", "#b8b2a6", "#b06a4a", "#d8b46a", "#7f9a96"], lock * 3))));
});

const quill = clay("#e3dccd");
export const gliding = (mould: Mould, pose: number): void => {
    const [span, sweep] = [[1, 0.88, 0.7][pose], [0, 2, 5][pose]];
    for (const side of sides) {
        const wing = (spots: readonly Flat[]): Flat[] => { const all = spots.map(([x, y]): Flat => [x - (sweep * y) / 30, side * y * span]); return side > 0 ? all : all.reverse(); };
        mould.slab(clay("#4a434c"), [wing([[-2, 4], [-9, 6], [-11, 14], [-10, 24], [-9, 32], [-4, 40], [0, 41], [-1, 30], [2, 14]])], -0.6, 2, 0.9);
        mould.slab(quill, [wing([[6, 1], [8, 10], [6, 20], [2, 31], [-2, 34], [-5, 27], [-6, 16], [-6, 6], [-5, 1]])], 0.4, 2, 0.9);
    }
    mould.ball(quill, -1, 0, 2, 12, 4.4, 3.6);
    mould.tube(clay("#4a434c"), [[9, 0, 2.4], [17, 1, 2.8], [25, 0, 2.6]], (share) => 2.4 - 0.8 * share, 8);
    mould.ball(clay("#b8342c"), 25.6, 0, 3.2, 2.6, 2, 1.8);
    mould.tube(clay("#8a7a58"), [[27, 0, 2.6], [34, 0, 2.2]], (share) => 1 - 0.4 * share, 5);
    mould.slab(clay("#4a434c"), [[[-9, -3], [-9, 3], [-18, 4], [-19, 0], [-18, -4]]], 0, 2, 0.8);
    for (const side of sides) mould.tube(clay("#6a5a4a"), [[-14, side * 1.2, 0.6], [-30, side * 1.6, 0.4]], 0.8, 5);
};

import { bone, clay, egg, gloss, sculpt, sides } from "./Clay.ts";
import { person } from "./Folk.ts";
import { standing } from "./Front.ts";
import { blend, colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { awning, gunwale, lamplit, paperLantern, shelled, shine, upturned } from "./Outdoors.ts";
import { archway, brass, facade, formed, ink, luck, petalled, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

const [plaster, tile]: Skin[] = [{ kind: "clay", colour: "#ffffff", tint: 1 }, { kind: "clay", colour: "#ffffff", tint: 2 }];
const beam: Skin = { kind: "wood", colour: "#4e3527" };
const lime: Skin = { kind: "stone", colour: "#9c8a70" };
const [warm, dim] = ["#e29a4c", "#6d3b22"].map(colourOf);
export const silks = ["#c23a30", "#b8487f", "#2f8d7a", "#4473b4", "#c99a2e", "#7d52a4"];

const tiled = (mould: Mould, skin: Skin, y: number, z: number, wide: number, out: number, high: number, bend: (side: number) => number = () => 0): void => {
    const ribs = Math.round(wide / 6);
    mould.sheet(skin, ribs * 4 + 1, 8, (across, down) => { const side = across * 2 - 1; return [(side * wide) / 2, y + out * down, z + bend(side) - high * (1 - (1 - down) ** 1.4) + 1.2 * Math.cos(across * ribs * whole) + 3.4 * Math.abs(side) ** 11 * down]; }, out > 0 ? 1 : -1);
};

export const housePlans = [
    { wide: 172, low: 52, top: 46, roof: 36, bays: 4, shutter: "#3d6a62", has: "balcony" },
    { wide: 128, low: 54, top: 0, roof: 46, bays: 3, shutter: "#6b3f30", has: "eyes" },
    { wide: 146, low: 50, top: 44, roof: 34, bays: 3, shutter: "#7a3b30", has: "vine" },
    { wide: 206, low: 54, top: 48, roof: 42, bays: 5, shutter: "#4a5a3a", has: "balcony" },
    { wide: 112, low: 52, top: 60, roof: 28, bays: 2, shutter: "#2f5b6a", has: "awning" },
] as const;
export const shopHouse = (variant: number): Mould => model(`town shopHouse ${variant % housePlans.length}`, (mould) => {
    const { wide, low, top, roof, bays, shutter, has } = housePlans[variant % housePlans.length];
    const [deep, floor, bay, isOpen] = [86, low + 12, wide / bays, has === "balcony"];
    const eave = top ? floor + top : low + 4;
    const door: Skin = { kind: "wood", colour: "#6d4630" };
    const middle = (place: number) => -wide / 2 + (place + 0.5) * bay;
    facade(mould, -wide / 2, 0, 0, () => mould.slab(plaster, [[[0, 0], [0, -eave], [deep / 2, 4 - eave - roof], [deep, -eave], [deep, 0]]], 0, wide, 1.4), -Math.PI / 2);
    mould.box({ kind: "stone", colour: "#6d6257" }, 0, 1.6, 0, wide + 2, 5, 7, 1);
    for (let place = 0; place <= bays; place++) mould.box(beam, (-wide / 2 + place * bay) * 0.975, 3, 0, 5, 6, low, 1);
    mould.box(beam, 0, 4, low - 6, wide, 7, 6, 1);
    for (let place = 0; place < bays; place++) {
        const [x, kind] = [middle(place), (place * 2 + variant) % 3];
        if (kind === 2) mould.box(door, x, 2, 4, bay - 8, 3, low - 11, 0.8);
        else formed(mould, "glow", 9, 11, (across, down) => [x + (across - 0.5) * (bay - 8), 1.8, 5 + (low - 12) * (1 - down)], (across, down) => blend(warm, dim, Math.min(1, 1.5 * Math.hypot(across - 0.5, (down - 0.34) * 0.9))), false, 0.13);
        if (kind === 0) for (const up of [16, 29]) {
            mould.box(beam, x, 3, up, bay - 9, 4, 1.8, 0.6);
            for (let roll = 0; roll < 4; roll++) mould.box({ kind: "cloth", colour: silks[(roll + place + up) % 6] }, x + (roll - 1.5) * ((bay - 12) / 4), 3.6, up + 1.8, 5, 4, 5 + 4 * luck(up, roll), 1.6);
        } else if (kind === 1) for (const side of sides) {
            mould.box(door, x + side * bay * 0.32, 4, 3, bay * 0.18, 3, low - 10, 0.8);
            for (const up of [10, 24]) mould.box(beam, x + side * bay * 0.32, 5.8, up, bay * 0.12, 1, 9, 0.4);
            if (side > 0) {
                mould.box(door, x, 3, 13, bay * 0.3, 3, 1.6, 0.5);
                for (const leg of sides) mould.box(door, x + leg * bay * 0.11, 3, 4, 1.4, 2, 10, 0.4);
                mould.lathe(gloss(silks[(place * 2 + variant) % 6]), x, 3.4, 14.4, eased([[0, 0], [2, 0], [3.6, 4], [1.6, 7.4], [2.2, 9], [0, 9]], [0, 1, 3, 1, 0.4, 0]), 14);
                mould.ball(shine(true, "#ffdc9a", 0.6), x, 3.6, low - 16, 3.2, 2, 3.6);
            }
        } else for (let plank = -2; plank < 3; plank++) mould.box(beam, x + plank * bay * 0.16, 3.8, 5, 0.9, 1, low - 14, 0.3);
        if (has === "eyes") for (const side of sides) facade(mould, x + side * 6, 7, low - 3, () => mould.lathe(side > 0 ? brass : gloss("#a13a2f"), 0, 0, 0, eased([[0, 0], [2.8, 0], [2.2, 1.6], [0, 2]], 0.5), 12));
        if (!top) continue;
        mould.box(lamplit(true, variant * 7 + 1, place, 0.5), x, 0.8, floor + 9, bay * 0.4, 2, top - 19, 0.5);
        for (const side of sides) { mould.box({ kind: "painted", colour: shutter }, x + side * bay * 0.31, 3.4, floor + 7, bay * 0.18, 2.4, top - 15, 0.8); mould.box(beam, x + side * bay * 0.07, 2, floor + 9, 1, 1.4, top - 19, 0.3); }
    }
    if (top) tiled(mould, tile, 0, floor + 2, wide + 8, 24, 12);
    if (isOpen) {
        mould.box(beam, 0, 15, floor, wide - 4, 28, 4, 1);
        mould.box(door, 0, 27, floor + 17, wide - 4, 3.4, 3, 1);
        for (let place = 0; place <= bays; place++) mould.box(beam, (-wide / 2 + place * bay) * 0.96, 27, floor, 4, 4, top + 4, 1);
        for (let bar = 0; bar < bays * 6; bar++) mould.box(door, (bar + 0.5) * ((wide - 8) / (bays * 6)) - wide / 2 + 4, 27, floor + 4, 1.8, 1.8, 13, 0.5);
    }
    if (has === "awning") awning(mould, 0, 0, low - 2, wide - 8, 30, 13, 7, 2);
    if (has === "vine") for (let leaf = 0; leaf < 13; leaf++) {
        const [x, z] = [26 + 48 * luck(leaf, 1), floor - 4 + 50 * luck(leaf, 2) ** 1.4];
        mould.blob({ kind: "foliage", colour: "#47704a" }, x, 14, z, 10, 8, 8, 0.4, leaf * 3, 2, 14);
        for (let bloom = 0; bloom < 4; bloom++) mould.ball({ kind: "clay", colour: "#b84f86" }, x + 14 * (luck(leaf, bloom + 3) - 0.5), 21, z + 12 * (luck(leaf, bloom + 9) - 0.5), 2.4);
    }
    tiled(mould, tile, -deep / 2, eave + roof, wide + 12, deep / 2 + (isOpen ? 36 : 17), roof + (isOpen ? 5 : 3));
    tiled(mould, tile, -deep / 2, eave + roof, wide + 12, -deep / 2 - 10, roof + 3);
    mould.tube(lime, [[-wide / 2 - 11, -deep / 2, eave + roof + 9], [-wide / 2 - 3, -deep / 2, eave + roof + 2], [wide / 2 + 3, -deep / 2, eave + roof + 2], [wide / 2 + 11, -deep / 2, eave + roof + 9]], 3.2, 8);
});

export const coveredBridge = (): Mould => model("town coveredBridge", (mould) => {
    const rise = (x: number) => 15 * (1 - (x / 158) ** 2);
    const ridge = (x: number) => 108 + rise(x * 0.93) + 7 * Math.abs(x / 172) ** 7;
    const [stone, wall, jade]: Skin[] = [{ kind: "stone", colour: "#8b7c6c" }, { kind: "clay", colour: "#a04f42" }, { kind: "enamel", colour: "#7fa79a" }];
    const row = (from: number, to: number): number[] => Array.from({ length: 17 }, (_, step) => from + ((to - from) * step) / 16);
    facade(mould, 0, 28, 0, () => mould.slab(stone, [[[-158, 8], ...row(-158, 158).map((x): Flat => [x, -30 - rise(x)]), [158, 8]], ...[-98, 0, 98].map((x) => archway(x ? 58 : 70, x ? 31 : 40).map(([across, up]): Flat => [across + x, up + 5]))], -56, 56, 1.6));
    for (const x of [-98, 0, 98]) mould.within(moved(x, 29, 0), () => { const half = x ? 31 : 37; mould.tube(lime, Array.from({ length: 15 }, (_, step): Vec => [-Math.cos((step / 14) * Math.PI) * half, 0, (x ? -3 : 1) + Math.sin((step / 14) * Math.PI) * half]), 2.4, 6); });
    mould.tube(beam, row(-158, 158).map((x): Vec => [x, 29, 31 + rise(x)]), 3.4, 7);
    for (let bay = 0; bay < 11; bay++) {
        const x = (bay - 5) * 28;
        const foot = 32 + rise(x);
        mould.box(shine(true, "#b9743a", 0.12), x, 6, foot + 16, 28, 2, 26, 0.4);
        mould.box(wall, x, 24, foot - 4, 27, 5, 20, 1);
        mould.box(beam, x, 25, foot + 15, 29, 6, 3, 0.8);
        for (const bar of [-7, 0, 7]) mould.box(beam, x + bar, 24, foot + 17, 1.6, 2, 24, 0.4);
        mould.box(beam, x - 14, 25, foot - 3, 4.4, 6, 47, 1);
        if (bay % 3 === 1) { mould.ball(clay(["#5f7f8c", "#a8763f", "#7d5d8c"][bay % 4 % 3]), x + 3, 16, foot + 17, 6, 5, 8); mould.ball(clay("#c08a5e"), x + 3, 17, foot + 28, 5); }
    }
    mould.box(beam, 154, 25, 28, 4.4, 6, 47, 1);
    for (const out of [44, -44]) tiled(mould, tile, 0, 106, 344, out, 28, (side) => 15 * (1 - side * side) + 7 * Math.abs(side) ** 7);
    mould.tube(jade, [[-184, 0, 124] as Vec, ...row(-170, 170).map((x): Vec => [x, 0, ridge(x)]), [184, 0, 124] as Vec], 3.6, 8);
    for (const side of sides) for (let dish = 0; dish < 6; dish++) facade(mould, side * (56 + dish * 21), 2.6, ridge(56 + dish * 21) + 0.6, () => mould.lathe({ kind: "enamel", colour: dish % 2 ? "#a9bfca" : "#4f7fa6" }, 0, 0, 0, eased([[0, 0], [4.8, 0], [4, 1.8], [0, 1.2]], 0.5), 14));
    mould.box(wall, 0, 14, 44, 66, 44, 60, 2);
    formed(mould, "glow", 17, 17, (across, down) => [(across - 0.5) * 42, 37, 50 + 42 * (1 - down)], (across, down) => blend(colourOf("#f0a84e"), colourOf("#7c2f22"), Math.min(1, 1.5 * Math.hypot(across - 0.5, (down - 0.72) * 0.8))), false, 0.2);
    mould.box({ kind: "enamel", colour: "#8a3428" }, 0, 41, 47, 46, 10, 9, 2);
    for (const [x, high] of [[0, 17], [-12, 10], [12, 10]] as const) { mould.lathe(brass, x, 40, 56, eased([[0, 0], [high * 0.34, 0], [high * 0.3, high * 0.6], [0, high]], [0, 1, 3, 0]), 12); }
    for (const side of sides) {
        mould.lathe(gloss("#a13a2f"), side * 27, 41, 42, eased([[0, 0], [5.4, 0], [4, 5], [3.8, 58], [0, 58]], 1), 14);
        mould.tube(brass, [[side * 8, 44, 57], [side * 8, 44, 68]], 0.8, 5);
        mould.ball(shine(true, "#ff9a5c", 0.8), side * 8, 44, 69, 1.4);
    }
    mould.box({ kind: "painted", colour: "#2c3a52" }, 0, 43, 92, 40, 4, 11, 1);
    for (const x of [-11, 0, 11]) mould.box(brass, x, 45.4, 94.6, 6, 1, 6, 0.5);
    upturned(mould, tile, 0, 16, 106, 104, 72, 30, gloss("#a13a2f"), 11);
    mould.ball(brass, 0, 16, 145, 4.4);
    mould.tube(brass, [[0, 16, 146], [0, 16, 157]], (share) => 2.4 - 2 * share, 7);
});

export const quayTree = (variant: number): Mould => model(`town quayTree ${variant % 3}`, (mould) => {
    const bark: Skin = { kind: "wood", colour: "#6f5b4a", along: 2 };
    const lean = [10, -12, 4][variant % 3];
    for (let strand = 0; strand < 8; strand++) { const turn = (strand / 8) * whole + variant; mould.tube(bark, curve([Math.cos(turn) * 13, Math.sin(turn) * 9, -3], [Math.cos(turn + 0.8) * 4 + lean * 0.3, Math.sin(turn) * 4, 40], [Math.cos(turn + 1.6) * 12 + lean, Math.sin(turn + 1.6) * 8, 82], 10), (share) => 6.4 - 2.6 * share, 8); }
    for (let root = 0; root < 11; root++) {
        const x = -46 + root * 9 + 6 * luck(root, variant);
        mould.tube(bark, [...curve([x * 0.26, 7, 14], [x * 0.6, 20, 7], [x, 33, 3], 5), [x * 1.04 + 1, 36, -4], [x * 1.08 + 3 * Math.sin(root), 36, -10 - 22 * luck(root, variant + 5)]], (share) => 3.6 - 2.6 * share, 7);
    }
    const crown = Array.from({ length: 26 }, (_, place): readonly [Vec, number] => {
        const [turn, up] = [place * 2.4 + variant, 1 - (1.5 * (place + 0.5)) / 26];
        const out = Math.sqrt(1 - up * up);
        return [[lean * 1.5 + Math.cos(turn) * out * (66 + 10 * luck(place, variant)), Math.sin(turn) * out * 40, 108 + up * 30 - 10 * out * out], 15 + 7 * luck(place, variant + 2)];
    });
    for (const [place, [[x, y, z], reach]] of crown.entries()) {
        const light = 176 + 60 * Math.max(0, (z - 84) / 60);
        mould.blob({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light * 0.92})`, tint: 1 }, x, y, z, reach, reach, reach * 0.74, 0.4, place * 3.1 + variant, 2.3, 20);
        if (place % 4 === 0) mould.tube(bark, curve([lean, 0, 78], [x * 0.5, y * 0.5, 88], [x, y, z], 6), (share) => 3.6 - 2.4 * share, 6);
        if (place % 3 === 1 && y > 0) mould.tube(bark, [[x, y, z - 6], [x + 2, y, z - 34 - 16 * luck(place, 7)]], 0.8, 5);
    }
});

export const areca = (variant: number): Mould => model(`town areca ${variant % 4}`, (mould) => {
    const [high, lean] = [[150, 6], [176, -8], [128, -4], [192, 10]][variant % 4];
    mould.tube({ kind: "wood", colour: "#7f8074", along: 2 }, curve([0, 0, -3], [lean * 1.4, 0, high * 0.5], [lean, 0, high]), (share) => 3.6 - 1.2 * share, 8);
    mould.tube({ kind: "clay", colour: "#5f8a4c" }, [[lean, 0, high - 4], [lean * 1.05, 0, high + 13]], (share) => 3.4 - 1.4 * share, 8);
    for (let frond = 0; frond < 8; frond++) {
        const [turn, up] = [(frond / 8) * whole + variant, 16 + 14 * luck(frond, variant)];
        for (const side of sides) mould.sheet({ kind: "foliage", colour: "#ffffff", tint: 1 }, 19, 3, (across, down) => {
            const [along, half] = [across * 44, 9 * Math.sin(Math.min(1, across * 1.04 + 0.05) * Math.PI) ** 0.5 * (0.72 + 0.28 * Math.sin(across * 56)) * down];
            return [lean + Math.cos(turn) * along - Math.sin(turn) * side * half, Math.sin(turn) * along + Math.cos(turn) * side * half, high + 11 + up * Math.sin(across * 1.9) - across * across * 34 - half * 0.7];
        }, side);
    }
});

export const strokes = 6;
const red = gloss("#9c3a2e");
const dragonHull = (): Mould => model("town dragonHull", (mould) => {
    const at = shelled(mould, red, 250, 34, 12, { rise: 10, bow: 3.4, stern: 3.4, inner: "#6d4630" });
    const [gold, green]: Skin[] = [gloss("#c99a3e"), gloss("#3f8a6c")];
    gunwale(mould, gold, at, 1.8);
    for (let scale = 0; scale < 24; scale++) for (const line of [0, 1]) { const [x, y, z] = at(-0.8 + (scale + line / 2) * 0.066, 1, -6 - line * 4); mould.ball(line ? green : gold, x, y * 0.98, z, 4.4, 1.2, 3.2); }
    mould.tube(red, curve([112, 0, 14], [150, 0, 20], [138, 0, 58], 10), (share) => 9 - 2.4 * share, 14);
    mould.within(placed(moved(140, 0, 62), spun(0.06, 1)), () => {
        sculpt(mould, clay("#b0452f"), 1.3, [egg(0, 0, 0, 11, 9, 9), egg(14, 0, -2, 12, 6.6, 5.4), egg(23, 0, 0, 4.4, 5.6, 4), egg(12, 0, -10.6, 11, 5.4, 2.8), ...sides.map((side) => bone([-2, side * 7, 6], [8, side * 6, 7], 3.4, 2.4))]);
        for (const side of sides) {
            mould.ball({ kind: "enamel", colour: "#f0dcae" }, 5, side * 7, 4.4, 3.4);
            mould.ball(ink, 7, side * 9, 4.6, 1.7);
            mould.tube(gold, curve([-3, side * 5, 7], [-12, side * 8, 16], [-20, side * 7, 15], 6), (share) => 2.4 - 1.8 * share, 7);
            mould.tube(gold, curve([24, side * 4, 1], [33, side * 9, 3], [36, side * 8, -10], 7), 0.9, 5);
        }
        for (let tooth = 0; tooth < 5; tooth++) mould.ball({ kind: "enamel", colour: "#f0dcae" }, 8 + tooth * 3.6, 5, -6.8, 1.2, 1, 2);
        for (let flame = 0; flame < 5; flame++) mould.within(placed(moved(-8 - flame * 2, 0, 6 - flame * 9), spun(-0.9 - flame * 0.16, 1)), () => mould.lathe(flame % 2 ? gold : green, 0, 0, 0, eased([[0, 0], [5, 0], [3.4, 8], [0, 18]], [0, 1, 5, 0]), 10));
    });
    mould.tube(red, curve([-112, 0, 14], [-142, 0, 20], [-138, 0, 50], 9), (share) => 7 - 4.6 * share, 12);
    for (let fin = 0; fin < 4; fin++) mould.ball(fin % 2 ? gold : green, -141 + fin * 3, 0, 58 - fin * 7, 6, 2, 7);
    mould.within(moved(72, 0, 13), () => { mould.lathe(gold, 0, 0, 0, eased([[0, 0], [8, 0], [10.4, 7], [8.4, 14], [0, 14]], [0, 0.8, 6, 0.8, 0]), 24); mould.lathe({ kind: "paper", colour: "#e2cfa6" }, 0, 0, 13.6, eased([[0, 1], [8, 0]], 0), 22); });
});
const capped = (mould: Mould, x: number, z: number): void => mould.lathe({ kind: "wood", colour: "#c4a05c" }, x, 0, z, eased([[8, 1.6], [10.4, 0], [0, 9]], [0, 0.8, 0]), 18);
export const dragonBoat = (step: number): Wanted => ({ key: `town dragonBoat ${step}`, box: [334, 102, 33, 14], floats: true, build: standing((toys) => {
    const { loose } = toys;
    toys.put(dragonHull(), 0, 0, { z: 0 });
    const [sweep, lift] = [Math.cos((step / strokes) * whole), Math.max(0, -Math.sin((step / strokes) * whole))];
    for (const y of [-9, 9]) for (let seat = 0; seat < 6; seat++) {
        const x = -82 + seat * 24 + y * 0.2;
        const cloth = clay(["#4f7f9a", "#c79a45"][(seat + (y > 0 ? 1 : 0)) % 2]);
        loose.within(placed(moved(x, y, 13), spun(0.24 * sweep + 0.1, 1)), () => {
            loose.ball(cloth, 0, 0, 7, 6, 5.4, 9);
            loose.ball(clay("#bd865a"), 1, 0, 19, 5);
            capped(loose, 1, 20);
        });
        const [hand, blade]: Vec[] = [[x + 7 + 5 * sweep, y * 1.5, 24 - 2 * lift], [x + 4 + 19 * sweep, y * 3.1, -5 + 12 * lift]];
        for (const up of [0, 6]) loose.tube(cloth, [[x + 3 * sweep, y * 1.3, 25], [hand[0] - up * 0.3 * sweep, y * 1.6 + up * 0.2 * Math.sign(y), hand[2] - up]], 1.9, 6);
        loose.tube({ kind: "wood", colour: "#d3b06e" }, [hand, blade], 1.2, 6);
        loose.ball({ kind: "wood", colour: "#d3b06e" }, blade[0], blade[1], blade[2], 3.6, 1.3, 7);
    }
    toys.put(person({ legs: "stand", arms: step % 3 ? "cheer" : "reach", wears: "trousers", shirt: "#c2453a", trousers: "#3a3f5a", head: "scarf", hat: "#c99a3e", skin: "#bd865a", hair: "#2a2226" }), 92, 0, { z: 13, turn: Math.PI / 2 + 0.25, size: 1.02 });
    toys.put(person({ legs: "stand", arms: "steer", wears: "trousers", shirt: "#c99a3e", trousers: "#3a3f5a", head: "cone", hat: "#c4a05c", skin: "#bd865a" }), -106, 0, { z: 14, turn: -Math.PI / 2 + 0.3, size: 1 });
    loose.tube({ kind: "wood", colour: "#d3b06e" }, [[-98, 8, 38], [-134, 15, 2], [-146, 17, -8]], (share) => 1.2 + 1.8 * share ** 6, 6);
}) });

export const flowerTones = ["#d8709c", "#dba23f", "#6fb79c", "#9a83cf"];
const paperFlower = (mould: Mould, tone: number): void => {
    const paper: Skin = { kind: "glow", colour: flowerTones[tone % 4], glow: 0.1 };
    petalled(mould, paper, 8, 9, 2, 8, 4.6, 1.3, 0.45);
    petalled(mould, paper, 6, 5.4, 4, 7, 4, 1.3, 0.95, 0.4);
    mould.ball(shine(true, "#ffd58e", 0.5), 0, 0, 5, 4.4, 4.4, 4);
    mould.ball(shine(true, "#ffeab8", 1), 0, 0, 11, 1.8, 1.8, 3.6);
};
export const candleFlower = (tone: number): Wanted => ({ key: `town candleFlower ${tone % 4}`, box: [40, 26, 5], floats: true, build: standing(({ loose }) => paperFlower(loose, tone), 0.42) });

export const sampan = (): Mould => model("town sampan", (mould) => {
    const at = shelled(mould, { kind: "wood", colour: "#6a4c38" }, 172, 32, 9, { rise: 14, bow: 2.3, stern: 2.3, inner: "#86634a" });
    gunwale(mould, { kind: "wood", colour: "#a5784c" }, at, 1.5);
    for (const x of [-46, 6, 52]) mould.box({ kind: "wood", colour: "#a5784c" }, x, 0, 8, 10, 26, 2.4, 0.8);
    mould.tube({ kind: "wood", colour: "#a5784c" }, curve([72, 0, 14], [76, 0, 50], [92, 0, 56], 8), 1.4, 7);
});
export const flowerBoat = (variant: number): Wanted => ({ key: `town flowerBoat ${variant}`, box: [194, 76, 23, 6], floats: true, build: standing((toys) => {
    toys.put(sampan(), 0, 0, { z: 0 });
    const [first, second] = [["#c08aa6", "#7fa79a"], ["#8f9fc4", "#cda262"]][variant];
    toys.put(person({ legs: "stand", arms: "steer", wears: "dress", shirt: first, head: "cone", hat: "#cfae6c", skin: "#dba678" }), -58, 0, { z: 9, turn: -1, size: 1.02 });
    toys.put(person({ legs: "floor", arms: "reach", wears: "dress", shirt: second, head: "cone", hat: "#c4a05c", skin: "#cf9364", up: 0.3 }), 30, 4, { z: 10, turn: variant ? -0.5 : 0.35, size: 1.06 });
    toys.loose.tube({ kind: "wood", colour: "#d3b06e" }, [[-50, 9, 40], [-66, 18, 14], [-84, 24, -8]], 1.3, 6);
    for (const [x, y, z, tone] of [[-22, -3, 12, 0], [-8, 5, 12, 1], [4, -4, 13, 2], [-15, 6, 13, 3], [56, 3, 13, 0], [35, 22, 9, variant + 1]] as const) toys.loose.within(placed(moved(x, y, z), sized(0.74)), () => paperFlower(toys.loose, tone));
    toys.copy(paperLantern(0), placed(moved(92, 0, 40), sized(0.42)), variant ? "#b8487f" : "#c23a30", "#5a3a2c");
}) });

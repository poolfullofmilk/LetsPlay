import { clamp } from "../Geometry.ts";
import type { Place } from "./Front.ts";
import { flatToy, splined, standing, toned } from "./Front.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { brass, flagstone, iron, luck, timber, whole } from "./Props.ts";
import { hazed, mussels, shine, woven } from "./SeaLand.ts";
import type { Wanted } from "./Toys.ts";

const own: Skin = { kind: "painted", colour: "#ffffff", tint: 1 };
const trim: Skin = { kind: "painted", colour: "#ffffff", tint: 2 };
const lit = (colour: string, glow = 0.9): Skin => ({ kind: "glow", colour, glow });
const ladderOf = (tones: readonly string[]) => {
    const shades = tones.map(colourOf);
    return (share: number): Vec => {
        const at = clamp(share, 0, 0.9999) * (shades.length - 1);
        return blend(shades[Math.floor(at)], shades[Math.floor(at) + 1], at % 1);
    };
};

export const depths = ({ front: { eye, high }, toys: { loose } }: Place, tones: readonly string[], [top, low]: Flat, light: Vec): void => {
    const toneAt = ladderOf(tones);
    const grown = 5000 / 2600;
    loose.wear({ kind: "glow", colour: "#ffffff", glow: 0.8 });
    loose.weave(41, 40, (column, line) => {
        const [px, row] = [960 + (column / 40 - 0.5) * 2160, top + (line / 39) * (low - top)];
        const [red, green, blue] = blend(toneAt((row - top) / (low - top)), colourOf("#fffbe4"), light[2] * Math.exp(-Math.hypot((px - light[0]) * 0.62, row - top) / light[1]));
        loose.dye([red * 0.612, green * 0.612, blue * 0.612]);
        loose.corner(960 + (px - 960) * grown, -2400, high - (row - eye) * grown, 0, (row - eye) / 2500 + 0.02, -1);
    });
};

export const strata = (place: Place, tones: readonly string[], seed: number, stones: readonly string[]): void => {
    const { loose } = place.toys;
    const toneAt = ladderOf(tones);
    const layerAt = (x: number, z: number) => -z / 150 + 0.16 * lumps(x / 190, 1, seed) + 0.05 * lumps(x / 36, z / 20, seed);
    woven(loose, { kind: "sand", colour: "#ffffff" }, Array.from({ length: 16 }, (_, row) => Array.from({ length: 151 }, (_, column): Vec => {
        const [x, z] = [-120 + column * 14.4, 5 - row * 10];
        return [x, 2 + (row ? 7 * lumps(x / 30, z / 16, seed + 2) + 3 : 0), z];
    })), ([x, , z]) => blend(toneAt(layerAt(x, z)), [0.16, 0.1, 0.12], 0.34 * smooth(0.02, 0, Math.abs(((layerAt(x, z) * (tones.length - 1)) % 1) - 0.5) - 0.02)));
    for (let stone = 0; stone < 46; stone++) {
        const reach = 4 + 11 * luck(seed, stone) ** 2.4;
        loose.blob({ kind: "stone", colour: stones[stone % stones.length] }, -20 + 1960 * luck(seed + 1, stone), 2, -14 - 74 * luck(seed + 2, stone), reach * 1.35, 6, reach, 0.3, stone, 1.6, 16);
    }
};

const arched = (loose: Mould, skin: Skin, x: number, y: number, z: number, wide: number, high: number, thick = 3): void => loose.within(placed(moved(x, y, z), spun(Math.PI / 2, 0)), () => loose.slab(skin, [[[-wide / 2, 0], ...Array.from({ length: 11 }, (_, step): Flat => [-Math.cos((step / 10) * Math.PI) * (wide / 2), high - wide / 2 + Math.sin((step / 10) * Math.PI) * (wide / 2)]), [wide / 2, 0]]], -thick, thick, 1));
export const drownedChurch = (place: Place, x: number, y: number, floor: number, water: number): void => {
    const { loose } = place.toys;
    const [wall, weed, stone] = ["#efe3cd", "#7f9a72", "#c9b797"].map(colourOf);
    const skinOf = (colour: string, share = 1): Skin => ({ kind: "stone", colour: toned(colour, place.front.air.haze, share * (1 - Math.exp(y / place.front.air.reach))) });
    const plaster = (z: number, noise: number): Vec => hazed(place, blend(blend(wall, stone, clamp(0.4 + noise * 1.1, 0, 1)), weed, z < water ? 0.24 + 0.5 * smooth(0.1, 0.4, noise) : 0.75 * smooth(water + 26, water, z + noise * 26)), -y);
    const block = (wide: number, deep: number, from: number, to: number, midX = x) => woven(loose, { kind: "stone", colour: "#ffffff" }, Array.from({ length: 26 }, (_, row) => Array.from({ length: 48 }, (_, side): Vec => {
        const turn = -(side / 48) * whole;
        const bent = (value: number) => Math.sign(value) * Math.abs(value) ** 0.16;
        const z = to + (from - to) * (row / 25);
        const rough = 1 + 0.02 * lumps(side / 4, z / 30, 5);
        return [midX + (bent(Math.cos(turn)) * wide * rough) / 2, y + (bent(Math.sin(turn)) * deep * rough) / 2, z];
    })), ([atX, , z]) => plaster(z, lumps(atX / 34, z / 46, 8) + 0.4 * lumps(atX / 11, z / 13, 3)), true);
    block(94, 94, floor, water + 128);
    for (const z of [water + 128, water + 64, water - 110, water - 300]) loose.box(skinOf("#d9c5a0"), x, y, z, 108, 108, 9, 3);
    loose.box(skinOf("#e6d6b8"), x, y, water + 137, 100, 100, 12, 3);
    for (const [z, wide, high] of [[water + 74, 34, 48], [water - 90, 30, 60], [water - 280, 30, 66]]) {
        arched(loose, skinOf("#fff3dc"), x, y + 50, z - 4, wide + 14, high + 12, 5);
        arched(loose, skinOf("#4d4a63", 0.8), x, y + 54, z, wide, high, 4);
    }
    loose.within(placed(moved(x, y + 50, water + 20), spun(Math.PI / 2, 0)), () => { loose.lathe(skinOf("#fff7e2"), 0, 0, -3, eased([[0, 0], [24, 0], [24, 6], [0, 6]], 2), 28); loose.lathe(skinOf("#3f5f7a"), 0, 0, 3, eased([[21, 0], [21, 4], [17, 4]], 0.6), 28); for (const [turn, long] of [[0.9, 15], [-0.5, 11]]) loose.within(spun(turn), () => loose.box(skinOf("#6b3a30"), 0, long / 2, 4, 3, long, 3, 1)); });
    loose.within(placed(moved(x, y, water + 149), spun(Math.PI / 4)), () => loose.lathe(skinOf("#b85a43"), 0, 0, 0, eased([[0, 0], [76, 0], [72, 8], [37, 36], [30, 42], [0, 42]], 3), 4));
    for (const [wide, from, to, midX, deep] of [[330, floor - 20, floor + 190, x + 212, 190]]) {
        block(wide, deep, from, to, midX);
        loose.within(placed(moved(midX, y + 14, to - 6), spun(Math.PI / 2, 1)), () => loose.slab(skinOf("#a8543f"), [[[0, -deep / 2 - 18], [0, deep / 2 + 18], [-116, 0]]], -wide / 2 - 8, wide + 16, 4));
        for (const aside of [-104, -36, 32, 100]) { arched(loose, skinOf("#fff3dc"), midX + aside, y + deep / 2 + 1, from + 82, 40, 92, 4); arched(loose, skinOf("#44506a", 0.8), midX + aside, y + deep / 2 + 4, from + 86, 28, 80, 4); }
    }
};

export const posts = (place: Place): void => {
    const { front: { foot }, toys: { loose } } = place;
    for (const x of [34, 1886]) {
        loose.post({ kind: "wood", colour: "#b98a58" }, x, 9, foot - 874, 6, 640, 2);
        for (const row of [420, 556, 716, 874]) loose.post({ kind: "painted", colour: "#fff3d6" }, x, 9, foot - row - 26, 6.8, 7, 1.4);
    }
};
export const bareTree = (variant: number): Mould =>
    model(`lake bare tree ${variant % 4}`, (mould) => {
        const [seed, bark] = [variant % 4, { kind: "wood", colour: "#ffffff", tint: 1 } as const];
        const grow = ([x, y, z]: Vec, lean: number, side: number, long: number, thick: number, order: number): void => {
            const [middle, tip]: Vec[] = [0.5, 1].map((share) => [x + Math.sin(lean) * long * share + (share < 1 ? 5 * (luck(seed, order + z) - 0.5) : 0), y + side * long * 0.36 * share, z + Math.cos(lean) * long * share]);
            mould.tube(bark, [[x, y, z], middle, tip], (share) => thick * (1 - share * 0.4), order ? 7 : 11);
            if (order === 1 || order === 2) mould.ball({ kind: "foliage", colour: "#ffffff", tint: 2 }, middle[0], middle[1], middle[2] + thick * 0.7, thick * 1.9, thick * 1.2, thick * 0.8);
            if (order > 2) return;
            for (let twig = 0; twig < (order ? 2 : 3); twig++) grow(twig ? tip : middle, lean * 0.7 + (twig - (order ? 0.5 : 0.8)) * (0.9 + 0.5 * luck(seed + order, twig + x)), luck(seed, twig + order * 3) * 2 - 1, long * (0.62 + 0.2 * luck(seed + 2, twig + order)), thick * 0.56, order + 1);
        };
        grow([0, 0, -6], (seed - 1.5) * 0.1, 0, 46 + seed * 5, 7, 0);
        for (let root = 0; root < 5; root++) mould.tube(bark, [[0, 0, 9], [Math.cos(root * 1.3 + seed) * 9, Math.sin(root * 1.3 + seed) * 7, 3], [Math.cos(root * 1.3 + seed) * 20, Math.sin(root * 1.3 + seed) * 14, -4]], (share) => 4.4 - share * 2.6, 7);
    });
export const lane = (place: Place, spots: readonly Vec[], tones: readonly string[]): void => {
    for (const [step, [px, row, wide]] of splined(spots, 6).entries()) for (const side of [-1, 0, 1]) place.put(flagstone(step * 3 + side + 7), px + 9 * (luck(step, side + 2) - 0.5), row + side * wide * 0.2 + 5 * (luck(step, side + 7) - 0.5), { size: (wide / 40) * (0.84 + 0.4 * luck(step, side + 5)), turn: luck(step, side + 9) * 6, tint: tones[Math.floor(luck(step + 3, side + 4) * tones.length)], z: -1 });
};
export const trunkOf = (place: Place, x: number, y: number, from: number, to: number, reachOf: (z: number) => number, seed: number, tones: readonly string[]): void => {
    const toneAt = ladderOf(tones);
    const rows = Math.max(10, Math.ceil((to - from) / 20));
    woven(place.toys.loose, { kind: "stone", colour: "#ffffff" }, Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: 40 }, (_, side): Vec => {
        const turn = -(side / 40) * whole;
        const z = to + ((from - to) * row) / rows;
        const plain = reachOf(z);
        const lobe = Math.max(0, plain - reachOf(1e6)) / Math.max(1, plain);
        const reach = plain * (1 + lobe * 0.55 * Math.cos(turn * 5 + seed) + 0.07 * Math.sin(turn * 11 + seed + z / 90) + 0.12 * lumps(Math.cos(turn) * 2 + seed, z / 60, Math.sin(turn) * 2));
        return [x + Math.cos(turn) * reach + 9 * lumps(z / 130, seed, 2), y + Math.sin(turn) * reach, z];
    })), ([atX, atY, z]) => hazed(place, toneAt(0.5 + 0.9 * lumps((atX - x) / 9 + seed, (atY - y) / 9, z / 110) + 0.3 * lumps(atX / 30, z / 30, seed)), -y), true);
};
export const beard = (place: Place, x: number, y: number, z: number, long: number, seed: number): void => {
    for (let strand = 0; strand < 7; strand++) {
        const [aside, far] = [(strand - 3) * 6.4 + 4 * luck(seed, strand), long * (0.5 + 0.5 * luck(seed + 1, strand)) * (1 - Math.abs(strand - 3) * 0.11)];
        const wide = 5.4 + 3 * luck(seed + 2, strand);
        place.toys.loose.lathe({ kind: "foliage", colour: place.tone(["#93a878", "#aab98a", "#7f9669"][strand % 3], -y) }, x + aside, y + 5 * luck(seed + 3, strand), z - far, eased([[0, 0], [wide * 0.4, far * 0.24], [wide, far * 0.62], [wide * 0.6, far * 0.94], [0, far]], 5), 9);
    }
};

export const paddleWheel = (): Mould =>
    model("lake paddle wheel", (mould) => {
        const [red, pale]: Skin[] = [{ kind: "painted", colour: "#c94f3c" }, { kind: "painted", colour: "#f0dcb4" }];
        const ringOf = (reach: number, y: number, skin: Skin, thick: number) => mould.tube(skin, Array.from({ length: 49 }, (_, step): Vec => [Math.cos((step / 48) * whole) * reach, y, Math.sin((step / 48) * whole) * reach]), thick, 9);
        mould.within(moved(0, 0, 74), () => {
            for (const y of [-26, 26]) {
                ringOf(86, y, red, 4.4);
                ringOf(52, y, pale, 3.2);
                for (let spoke = 0; spoke < 12; spoke++) mould.tube(spoke % 2 ? pale : red, [0, 0.5, 1].map((far): Vec => [Math.cos((spoke / 12) * whole) * 88 * far, y, Math.sin((spoke / 12) * whole) * 88 * far]), 2.7, 7);
            }
            for (let blade = 0; blade < 12; blade++) if (blade !== 2 && blade !== 7) mould.within(spun((blade / 12) * whole, 1), () => mould.box({ kind: "wood", colour: blade % 3 ? "#a8664a" : "#8a5a44" }, 84, 0, -3, 24, 62, 6, 2));
            mould.within(spun(Math.PI / 2, 0), () => { mould.lathe(iron, 0, 0, -40, eased([[0, 0], [9, 0], [9, 80], [0, 80]], 2), 16); mould.lathe(brass, 0, 0, -34, eased([[0, 0], [17, 0], [17, 9], [0, 9]], 2), 20); });
        });
    });

const wheelAt = (mould: Mould, x: number, reach: number, y: number): void => mould.within(placed(moved(x, y, reach), spun(-Math.PI / 2, 0)), () => {
    mould.lathe(iron, 0, 0, -3, eased([[0, 0], [reach, 0], [reach, 6], [0, 6]], 1.4), 22);
    mould.lathe(own, 0, 0, 3, eased([[0, 0], [reach * 0.72, 0], [reach * 0.72, 2], [0, 2]], 0.8), 20);
    mould.ball(brass, 0, 0, 5, reach * 0.2, reach * 0.2, 2);
});
export const locomotive = (isLit = true): Mould =>
    model(`lake locomotive ${isLit}`, (mould) => {
        const window = isLit ? lit("#ffd98a", 0.75) : { kind: "painted", colour: "#37485a" } as const;
        for (const [x, reach] of [[-34, 11], [-10, 11], [14, 11], [40, 7], [56, 7]]) for (const y of [15, -15]) wheelAt(mould, x, reach, y);
        mould.box(iron, 8, 0, 9, 118, 24, 7, 2);
        mould.within(placed(moved(-14, 0, 32), spun(Math.PI / 2, 1)), () => { mould.lathe(own, 0, 0, 0, eased([[0, 0], [15, 0], [15, 62], [0, 62]], 2), 26); mould.lathe(iron, 0, 0, 62, eased([[0, 0], [16, 0], [16, 14], [12, 18], [0, 19]], 2.4), 26); for (const ring of [12, 34, 52]) mould.lathe(brass, 0, 0, ring, eased([[14, 0], [15.8, 0.4], [15.8, 2.6], [14, 3]], 0.6), 26); });
        mould.lathe(iron, 54, 0, 44, eased([[0, 0], [5.4, 0], [4.6, 16], [8.6, 24], [8.6, 28], [6, 28], [5, 22]], 1), 18);
        mould.lathe(brass, 24, 0, 45, eased([[0, 0], [7, 0], [7, 6], [4, 11], [0, 12]], 2), 18);
        mould.box(own, -34, 0, 16, 40, 30, 40, 3);
        mould.box(trim, -34, 0, 56, 50, 38, 5, 2.4);
        mould.box(window, -36, 14.6, 34, 18, 2.4, 15, 1.6);
        mould.box(trim, 8, 13.4, 17, 74, 2.4, 3, 1);
        mould.within(placed(moved(76, 0, 10), spun(Math.PI / 2, 1)), () => mould.lathe(isLit ? lit("#fff0b8", 0.95) : brass, -30, 0, -10, eased([[0, 0], [5.6, 0], [5.6, 4], [0, 5]], 1), 16));
        for (let bar = -3; bar <= 3; bar++) mould.tube(trim, [[66, bar * 4, 14], [78, bar * 5, 3]], 1.6, 6);
    });
const carriage = (): Mould =>
    model("lake carriage", (mould) => {
        for (const x of [-30, -16, 16, 30]) for (const y of [14, -14]) wheelAt(mould, x, 7, y);
        mould.box(iron, 0, 0, 8, 92, 24, 5, 2);
        mould.box(own, 0, 0, 12, 90, 30, 34, 3.4);
        mould.box(trim, 0, 15, 17, 86, 1.8, 4, 0.8);
        for (const x of [-32, -16, 0, 16, 32]) mould.box(lit("#ffdf94", 0.8), x, 14.8, 27, 10, 2, 12, 1.6);
        mould.box({ kind: "cotton", colour: "#eef5fb" }, 0, 0, 45, 95, 35, 8, 3.8);
    });

export const whaleBones = (): Mould =>
    model("lake whale bones", (mould) => {
        const [bone, worn]: Skin[] = [{ kind: "clay", colour: "#ffffff", tint: 1 }, { kind: "clay", colour: "#d6d3c6", tint: 1 }];
        const spineAt = (share: number): Vec => [-92 + share * 330, 0, 70 + 26 * Math.sin(share * 2.5) - 62 * share ** 1.6];
        for (let link = 0; link < 22; link++) {
            const [share, [x, , z]] = [link / 21, spineAt(link / 21)];
            const reach = 8.4 - share * 4.6;
            mould.blob(link % 3 ? bone : worn, x, 0, z, reach * 0.86, reach, reach, 0.12, link, 1.6, 14);
            mould.tube(bone, [[x, 0, z + reach * 0.5], [x + 5, 0, z + reach + 13 * (1 - share * 0.7)]], (at) => 2.7 - at * 1.2, 7);
        }
        for (let rib = 0; rib < 9; rib++) {
            const [x, , z] = spineAt(0.04 + rib * 0.055);
            const out = 40 + 12 * Math.sin((rib / 8) * Math.PI);
            for (const side of [1, -1]) if (rib !== 5 || side < 0) mould.tube(rib % 3 ? bone : worn, [[x, side * 5, z], [x + 7, side * out * 0.72, z - 6], [x + 9, side * out, z * 0.56], [x + 2, side * out * 0.86, z * 0.24], [x - 8, side * out * 0.5, 2]], (share) => 4.3 - share * 1.7, 9);
        }
        mould.blob(bone, -118, 0, 52, 32, 30, 25, 0.16, 5, 1.5, 34);
        mould.blob({ kind: "clay", colour: "#46405c" }, -122, 25, 52, 9, 6, 8, 0.1, 6, 1.6, 18);
        for (const side of [1, -1]) {
            mould.tube(bone, [[-132, side * 17, 50], [-190, side * 15, 47], [-244, side * 5, 31], [-262, 0, 24]], (share) => 10.4 - share * 6.6, 12);
            mould.tube(worn, [[-104, side * 27, 30], [-150, side * 34, 13], [-214, side * 25, 8], [-262, side * 3, 7]], (share) => 7 - share * 3, 11);
        }
        for (const side of [1, -1]) for (let finger = 0; finger < 4; finger++) mould.tube(bone, [[-52, side * 40, 20], [-40 + finger * 9, side * (66 + finger * 3), 9], [-30 + finger * 18, side * (92 - finger * 6), 4]], (share) => 3.6 - share * 1.8, 7);
    });

export const stoneQuay = (place: Place, away: number, [low, top]: Flat, tones: readonly string[], arches: readonly Flat[]): void => {
    const { loose } = place.toys;
    const [wide, high, dim] = [138, 78, away * 1.7];
    const toneOf = (x: number, z: number, tone: string) => place.tone(toned(tone, "#5f8a5c", clamp(0.3 + 0.8 * lumps(x / 320, 2, z / 190), 0, 0.7)), dim);
    let from = -600;
    for (const [middle, reach] of [...arches, [2600, 0]]) {
        loose.box({ kind: "stone", colour: toneOf(from, 200, tones[0]) }, (from + middle - reach) / 2, -away - 33, low, middle - reach - from, 60, top - low, 2);
        if (reach) loose.box({ kind: "stone", colour: toneOf(middle, 300, tones[1]) }, middle, -away - 33, low + reach * 1.5, reach * 2.1, 60, top - low - reach * 1.5, 2);
        from = middle + reach;
    }
    for (let line = 0; low + line * high < top; line++) for (let at = -1500, stone = 0; at < 1500; stone++) {
        const [z, look] = [low + line * high, luck(line + 3, stone)];
        let [left, right] = [960 + at, 960 + at + wide * (0.74 + 0.6 * luck(line + 1, stone))];
        at = right - 960;
        const x = (left + right) / 2;
        for (const [middle, reach] of arches) if (z < low + reach * 1.5) x < middle ? (right = Math.min(right, middle - reach)) : (left = Math.max(left, middle + reach));
        if (right - left < 14) continue;
        loose.box({ kind: "stone", colour: toneOf(x, z, tones[Math.floor(look * tones.length)]) }, (left + right) / 2, -away - 31 + look * 4, z, right - left - 3, 60, high - 3, 8);
        if (z > top - 190 && look > 0.62) place.toys.copy(mussels(stone), placed(moved(x + 30 * look, -away + 4, z + 30), sized(1.1 + 0.6 * look), spun(Math.PI / 2, 0), spun(stone)));
    }
    for (const [middle, reach] of arches) {
        loose.box({ kind: "stone", colour: place.tone("#1f3444", away) }, middle, -away - 70, low, reach * 2.2, 20, reach * 1.8, 2);
        for (const side of [-1, 1]) loose.box({ kind: "stone", colour: toneOf(middle, 100, tones[2]) }, middle + side * reach * 0.95, -away - 33, low + reach * 1.28, reach * 0.34, 60, reach * 0.26, 2);
        for (let stone = 0; stone < 9; stone++) loose.within(placed(moved(middle, -away + 8, low + reach * 0.55), spun(((stone / 8) * 2 - 1) * 1.45, 1)), () => loose.box({ kind: "stone", colour: place.tone(stone === 4 ? "#e0c79c" : "#bfae90", away) }, 0, 0, reach * 0.86, reach * 0.4, 30, reach * 0.36, 5));
    }
};

const supports = Array.from({ length: 9 }, (_, at) => 112 + at * 212 + Math.round((luck(at, 11) - 0.5) * 52));
const deckTones = (tones: readonly string[], board: number) => tones[Math.floor(luck(board, 5) * tones.length)];
export const planked = (place: Place, tones: readonly string[], beam: string, isStone = false): void => {
    const { front: { foot }, toys: { loose } } = place;
    for (let x = -10, board = 0; x < 1930; x += 61, board++) {
        const drop = 1.6 * luck(board, 8);
        loose.box({ kind: isStone ? "stone" : "wood", colour: deckTones(tones, board), along: 1 }, x + 29, -26, foot - 255 - drop * 0.4, 58.6, 60, 19 + drop * 0.4, isStone ? 5 : 4);
        if (!isStone) for (const nail of [8, 50]) loose.ball(iron, x + nail, 4.6, foot - 247, 2.3, 1.4, 2.3);
    }
    loose.box({ kind: isStone ? "stone" : "wood", colour: beam }, 960, -22, foot - 269, 2100, 40, 16, 4);
};
export const floated = (place: Place, tones: readonly (readonly [body: string, band: string])[]): void => {
    const { front: { foot }, toys: { loose } } = place;
    for (const [at, x] of supports.entries()) loose.within(placed(moved(x - 48, -14, foot - 285 - 3 * luck(at, 2)), spun(Math.PI / 2 + 0.07 * (luck(at, 4) - 0.5), 1), sized(1, 1, 0.9 + 0.16 * luck(at, 6))), () => {
        const [body, band] = tones[at % tones.length];
        loose.lathe({ kind: "enamel", colour: body }, 0, 0, 0, eased([[0, 0], [23, 0], [27, 14], [28, 50], [27, 86], [23, 100], [0, 100]], 5), 30);
        for (const ring of [18, 74]) loose.lathe({ kind: "enamel", colour: band }, 0, 0, ring, eased([[25, 0], [29, 1], [29, 8], [25, 9]], 1.4), 30);
    });
};
export const legged = (place: Place, look: "bamboo" | "log"): void => {
    const { front: { foot }, toys: { loose } } = place;
    for (const [at, x] of supports.entries()) for (const side of [-1, 1]) {
        const isLog = look === "log";
        loose.tube(isLog ? { kind: "wood", colour: ["#7a5a40", "#6b4d38"][at % 2] } : { kind: "enamel", colour: ["#c9a55c", "#b8934c"][(at + side + 1) % 2] }, [[x + side * 22, -20, foot - 250], [x + side * 24, -20, foot - 272], [x + side * 25, -20, foot - 298]], isLog ? 8.4 : 6.2, 12);
        for (const [y, z, long] of isLog ? [[-24, 297, 58], [0, 303, 52]] : [[-30, 294, 50], [-16, 292, 56], [-2, 293, 52], [-23, 305, 54], [-8, 305, 50]]) {
            const reach = isLog ? 13 - 1.6 * luck(at, y) : 6.6;
            const [from, to] = [side * 2, side * (long + 7 * luck(at + 3, y + side))];
            loose.tube(isLog ? { kind: "wood", colour: ["#8a6647", "#7a5a40", "#6f523c"][(at + (y ? 1 : 0)) % 3] } : { kind: "enamel", colour: ["#d9b56a", "#c9a55c", "#b8934c"][Math.floor(3 * luck(at, z + y))] }, [[x - from, y, foot - z], [x + (from + to) / 2, y, foot - z + (isLog ? 1.4 * (luck(at, side) - 0.5) : 0)], [x + to, y, foot - z]], reach, 14);
            loose.ball({ kind: isLog ? "wood" : "enamel", colour: isLog ? "#cfa877" : "#8f7238" }, x + to, y, foot - z, 1.6, reach * 0.8, reach * 0.8);
            if (!isLog) loose.ball({ kind: "enamel", colour: "#a07f3c" }, x + to * 0.45, y, foot - z, 2.4, reach + 0.9, reach + 0.9);
        }
        for (const aside of [30, 34.6]) loose.tube({ kind: "cloth", colour: isLog ? "#9fae6c" : "#efe0b4" }, Array.from({ length: 17 }, (_, step): Vec => [x + side * aside, (isLog ? -12 : -16) + Math.cos((step / 16) * whole) * (isLog ? 27 : 24), foot - (isLog ? 300 : 298) + Math.sin((step / 16) * whole) * (isLog ? 17 : 15)]), 2.4, 8);
    }
};
export const piled = (place: Place, tones: readonly string[]): void => {
    const { front: { foot }, toys } = place;
    const [wood, weed] = [tones.map(colourOf), colourOf("#5f7f4f")];
    for (const [at, x] of supports.entries()) {
        const count = 2 + (at % 3 === 1 ? 1 : 0);
        for (let post = 0; post < count; post++) {
            const [aside, reach, low, lean] = [(post - (count - 1) / 2) * 25 + 5 * luck(at, post), 10.5 + 3 * luck(at + 2, post), foot - 350 - 12 * luck(at + 4, post), (luck(at + 6, post) - 0.5) * 9];
            woven(toys.loose, { kind: "wood", colour: "#ffffff" }, Array.from({ length: 12 }, (_, row) => Array.from({ length: 18 }, (_, side): Vec => {
                const [turn, down] = [-(side / 18) * whole, row / 11];
                const wide = reach * (row === 11 ? 0.5 : 1) * (1 + 0.07 * lumps(side / 3, down * 6, at + post));
                return [x + aside + lean * down + Math.cos(turn) * wide, -20 + post * 5 + Math.sin(turn) * wide, foot - 262 + (low - foot + 262) * down];
            })), ([atX, , z], side) => blend(wood[(at + post) % wood.length], weed, 0.8 * smooth(foot - 292, foot - 318, z + 10 * lumps(side / 2, atX / 20, 4))), true);
        }
        for (const down of [0, 4.6, 9.2]) toys.loose.tube({ kind: "cloth", colour: "#e6d3a4" }, Array.from({ length: 17 }, (_, step): Vec => [x + 3 + Math.cos((step / 16) * whole) * (count * 12.6 + 3), -15 + Math.sin((step / 16) * whole) * 17, foot - 276 - down]), 2.6, 7);
        if (at % 2) toys.copy(mussels(at), placed(moved(x - 8, 6, foot - 316), sized(1.5), spun(Math.PI / 2, 0)));
    }
};
export const mole = (place: Place, from: number, to: number, [near, deep, high]: Vec, tones: readonly string[]): void => {
    const { loose, rises } = place.toys;
    const [left, right] = [from, to].map((px) => place.on(px, 0, near).x);
    rises.push((x, y) => (x > left && x < right && -y > near && -y < near + deep ? high : 0));
    loose.box({ kind: "stone", colour: place.tone(tones[0], near) }, (left + right) / 2, -near - deep / 2, -30, right - left, deep, high + 28, 6);
    for (let x = left, stone = 0; x < right; x += 74, stone++) loose.box({ kind: "stone", colour: place.tone(tones[1 + (stone % (tones.length - 1))], near) }, x + 37, -near - 26 + 4 * luck(stone, 4), high - 26, 70, 70, 28, 7);
};
let veils: OffscreenCanvasRenderingContext2D | undefined;
let veiledAt = -1;
const drawVeils = (own: OffscreenCanvasRenderingContext2D, now: number, [top, low]: Flat, tones: readonly string[], strip: number, over: number): void => {
    own.reset();
    for (const [index, tone] of tones.entries()) {
        const veil = own.createLinearGradient(0, -1, 0, 0);
        for (const [at, strength] of [[0, "00"], [0.55, "5c"], [0.9, "d9"], [1, "00"]] as const) veil.addColorStop(at, `${tone}${strength}`);
        own.fillStyle = veil;
        for (let x = 0; x < 1920; x += strip) {
            const wave = x / 1920 + index * 0.37;
            const foot = low - (low - top) * (0.22 * index + 0.2 + 0.2 * Math.sin(wave * 7 + now / 7000) + 0.08 * Math.sin(wave * 19 - now / 4100));
            const tall = (low - top) * (0.5 + 0.12 * Math.sin(wave * 11 - now / 5200));
            own.globalAlpha = 0.34 * (0.35 + 0.65 * Math.sin(wave * 4.4 + index * 2 + now / 9000) ** 2) * (0.76 + 0.24 * Math.sin(x / 31 + 2 * Math.sin(x / 83) + now / 2300));
            own.setTransform(1, 0, 0, tall, x / strip, foot - top + over);
            own.fillRect(0, -1, 1, 1);
        }
    }
};
export const aurora = (context: CanvasRenderingContext2D, now: number, rows: Flat, tones: readonly string[]): void => {
    const [strip, over, beat] = [12, 40, Math.floor(now / 100)];
    veils ??= new OffscreenCanvas(1920 / strip, rows[1] - rows[0] + over * 1.5).getContext("2d")!;
    if (beat !== veiledAt) drawVeils(veils, now, rows, tones, strip, over);
    veiledAt = beat;
    context.drawImage(veils.canvas, 0, rows[0] - over, 1920, veils.canvas.height);
};
const lantern = (home: number, at: number): Vec => [home + 60, luck(at, 3) < 0.36 ? -1 : 1, 10 * (luck(at, 9) - 0.6)];
export const lanternSpots = supports.map((home, at): Flat => { const [x, way, up] = lantern(home, at); return [x + way * 26, 184 - up]; });
export const lanterned = (place: Place): void => {
    const { front: { foot }, toys: { loose } } = place;
    for (const [at, home] of supports.entries()) {
        const [x, way, up] = lantern(home, at);
        const lampX = x + way * 26;
        loose.tube(timber, [[x - 1, -8, foot - 240], [x + way, -8, foot - 200], [x + way * 1.4, -8, foot - 164 + up], [x + way * 8, -8, foot - 159 + up], [lampX, -8, foot - 161 + up]], 3.6, 9);
        if (at % 3 === 0) loose.tube(timber, [[x, -8, foot - 186], [x + way * 15, -8, foot - 162 + up]], 2.4, 7);
        loose.lathe(iron, lampX, -6, foot - 174 + up, eased([[0, 0], [10, 0], [4, 7], [0, 9]], 1), 14);
        loose.lathe(lit(["#ffc45e", "#ffb04a", "#ffd37a"][at % 3], 0.85), lampX, -6, foot - 196 + up, eased([[0, 0], [7, 0], [9.4, 8], [9.4, 14], [7, 22], [0, 22]], 3), 16);
        loose.lathe(iron, lampX, -6, foot - 199 + up, eased([[0, 0], [8.4, 0], [8.4, 3.4], [0, 3.4]], 1), 14);
        shine(place, [lampX, 34, foot - 190 + up], 230, "#ffb45a", 1.5);
    }
};
export const floes = (place: Place, spots: readonly (readonly [x: number, half: number, top: number])[]): void => {
    const { front: { foot }, toys: { loose } } = place;
    const edges = [-90, ...spots.flatMap(([x, half]) => [x - half, x + half]), 2010];
    const [deep, pale, snow] = ["#7cc4e0", "#d2f1fa", "#ffffff"].map(colourOf);
    for (let floe = 0; floe < edges.length; floe += 2) {
        const [left, wide] = [edges[floe], edges[floe + 1] - edges[floe]];
        const columns = Math.max(24, Math.ceil(wide / 8));
        woven(loose, { kind: "enamel", colour: "#ffffff", glow: 0.05 }, Array.from({ length: 15 }, (_, row) => Array.from({ length: columns }, (_, column): Vec => {
            const [share, down] = [column / (columns - 1), row / 14];
            const [side, round] = [share * 2 - 1, Math.min(1, down / 0.12)];
            const x = left + wide * share - side * (1 - Math.sqrt(1 - (1 - round) ** 2)) * 10 - Math.sign(side) * smooth(0.76, 1, down) * Math.abs(side) ** 9 * 16;
            const fold = lumps(x / 40, down * 2.4, floe + 3);
            return [x, -8 + 10 * round + 9 * fold * smooth(0, 0.3, down), foot - 236 - 84 * down - (down > 0.9 ? 8 * lumps(x / 26, 2, floe) : 0)];
        })), ([x, , z]) => {
            const down = (foot - 236 - z) / 84;
            return blend(blend(pale, deep, smooth(0.2, 1, down + 0.6 * lumps(x / 60, z / 22, 4))), snow, smooth(0.34, 0.2, down + 0.16 * lumps(x / 24, 1, floe)));
        });
        loose.box({ kind: "cotton", colour: "#fdfeff" }, left + wide / 2, -44, foot - 246, wide - 6, 76, 10.6, 5);
        if (floe < spots.length * 2) loose.box({ kind: "enamel", colour: "#5fa9cc" }, 960 + (left + wide + spots[floe / 2][1] - 960) * 1.045, -112, foot - 307, spots[floe / 2][1] * 2 + 30, 44, 66, 5);
        for (let drip = left + 34; drip < left + wide - 26; drip += 26 + 40 * luck(floe, Math.round(drip))) loose.lathe({ kind: "enamel", colour: "#dff5fc", glow: 0.06 }, drip, -6, foot - 318, eased([[0, -14 - 30 * luck(floe + 1, Math.round(drip))], [3, -10], [8.4, 0], [0, 4]], 2), 10);
    }
};
export const workBoat = (place: Place, x: number, half: number, tone: string, seed: number): void => {
    const { front: { foot }, toys: { loose } } = place;
    const [paint, white, keel, plankTone] = [tone, "#fff6e2", "#5d3a30", toned(tone, "#2a1c20", 0.2)].map(colourOf);
    woven(loose, { kind: "enamel", colour: "#ffffff" }, Array.from({ length: 17 }, (_, row) => Array.from({ length: 60 }, (_, side): Vec => {
        const [turn, down] = [-(side / 60) * whole, row / 16];
        const bent = (value: number, soft: number) => Math.sign(value) * Math.abs(value) ** soft;
        const wide = (half + 4) * (1 - 0.25 * down ** 1.2) * (row === 16 ? 0.94 : 1);
        return [x + bent(Math.cos(turn), 0.42) * wide, 6 + bent(Math.sin(turn), 0.7) * 34 * (1 - 0.3 * down ** 3), foot - 262 - 80 * down - 4 * Math.abs(Math.cos(turn)) ** 6 * (down - 1)];
    })), ([, , z]) => {
        const down = (foot - 262 - z) / 80;
        if (down < 0.14) return white;
        if (down > 0.72) return keel;
        return blend(paint, plankTone, smooth(0.06, 0.02, Math.abs(((down * 7) % 1) - 0.5)));
    }, true);
    loose.box({ kind: "wood", colour: "#8f6844" }, x, 6, foot - 274, half * 1.72, 52, 10, 4);
    for (const along of [-0.55, 0, 0.55]) loose.within(placed(moved(x + along * half, 42, foot - 302), spun(Math.PI / 2, 0)), () => loose.tube({ kind: "clay", colour: "#4c4a55" }, Array.from({ length: 21 }, (_, step): Vec => [Math.cos((step / 20) * whole) * 11, Math.sin((step / 20) * whole) * 11, 0]), 4.6, 9));
    for (const along of [-0.55, 0, 0.55]) loose.tube({ kind: "cloth", colour: "#f0e0b8" }, [[x + along * half, 46, foot - 291], [x + along * half + 3 * (luck(seed, along * 9) - 0.5), 40, foot - 264]], 1.6, 6);
};

export const railToys = (): Wanted[] => [
    { key: "lake train engine", box: [170, 100, 34], floats: true, build: standing((toys) => toys.put(locomotive(), 0, 0, { tint: "#2f7f8f", other: "#d9483b", z: 0 })) },
    ...["#c9483f", "#3f6fb0"].map((tone): Wanted => ({ key: `lake train carriage ${tone}`, box: [110, 76, 26], floats: true, build: standing((toys) => toys.put(carriage(), 0, 0, { tint: tone, other: "#ffe2a0", z: 0 })) })),
];
export const noteToy: Wanted = flatToy("lake note", [56, 70, 5], (mould) => {
    const gold: Skin = { kind: "enamel", colour: "#ffc93c" };
    for (const [x, y] of [[-13, 14], [13, 8]]) { mould.within(placed(moved(x, y, 0), spun(-0.4)), () => mould.ball(gold, 0, 0, 0, 9.4, 7, 5)); mould.tube(gold, [[x + 7.6, y - 2, 0], [x + 7.6, y - 34, 0]], 2.4, 8); }
    mould.within(placed(moved(7.6, -25, 0), spun(-0.23)), () => mould.box(gold, 0, 0, -3, 29, 8, 6, 2));
});

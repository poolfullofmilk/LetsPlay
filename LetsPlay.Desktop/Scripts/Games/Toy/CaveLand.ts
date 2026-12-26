import { clamp, mix } from "../Geometry.ts";
import { fish, mouse, rabbit } from "./Beasts.ts";
import { clay, egg, eye, gloss, limb, pupil, sculpt } from "./Clay.ts";
import { rollerSkate } from "./Disco.ts";
import { tinMug } from "./FieldCamp.ts";
import { boots, clock, gramophone, vegetable } from "./Indoors.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Frame, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, packed, placed, rgbaOf, sized, spun } from "./Mould.ts";
import { brass, iron, whole } from "./Props.ts";
import { lean, rise } from "./Stage.ts";
import { caveHelmet } from "./StrongRoom.ts";
import { cone, duck } from "./Sweets.ts";

export const dice = (one: number, two: number, seed: number): number => {
    let stir = Math.imul(one * 374761393 + two * 668265263 + seed * 1446647, 1274126177);
    stir ^= stir >>> 15;
    stir = Math.imul(stir, 1103515245);
    return ((stir ^ (stir >>> 13)) >>> 0) / 4294967296;
};

interface Facet {
    own: number;
    gap: number;
    x: number;
    y: number;
}
const facetAt = (x: number, y: number, wide: number, high: number, seed: number, around = 0): Facet => {
    const [column, row] = [Math.floor(x / wide), Math.floor(y / high)];
    let [first, second, own, ownX, ownY] = [9, 9, 0, 0, 0];
    for (let down = row - 1; down <= row + 1; down++)
        for (let across = column - 1; across <= column + 1; across++) {
            const home = around ? ((across % around) + around) % around : across;
            const awayX = x - (across + 0.12 + 0.76 * dice(home, down, seed)) * wide;
            const awayY = y - (down + 0.12 + 0.76 * dice(home, down, seed + 1)) * high;
            const far = Math.sqrt((awayX / wide) ** 2 + (awayY / high) ** 2);
            if (far < first) {
                second = first;
                first = far;
                own = dice(home, down, seed + 2);
                ownX = awayX;
                ownY = awayY;
            } else if (far < second) second = far;
        }
    return { own, gap: second - first, x: ownX, y: ownY };
};

interface RockFace {
    kind: Kind;
    from: number;
    to: number;
    pitch: number;
    side: -1 | 1;
    deep: number;
    edge: (x: number) => number;
    lip: Flat;
    at: (x: number, y: number, deep: number) => readonly [up: number, tone: Vec];
    glow?: number;
    z?: number;
    eases?: number;
}
export const rockFace = (mould: Mould, { kind, from, to, pitch, side, deep, edge, lip: [round, high], at, glow = 0, z = 0, eases = 0 }: RockFace): void => {
    const first = Math.floor(from / pitch);
    const columns = Math.ceil(to / pitch) - first + 1;
    const depths = [0, 0.05, 0.16, 0.36, 0.65, 1].map((share) => share * round);
    while (depths.at(-1)! < deep) depths.push(depths.at(-1)! + pitch);
    const rows = depths.length;
    const spots = new Float32Array(columns * rows * 6);
    for (let column = 0; column < columns; column++) {
        const x = (first + column) * pitch;
        const line = edge(x);
        for (let row = 0; row < rows; row++) {
            const down = depths[row];
            const y = line + side * down;
            const [up, tone] = at(x, y, down);
            spots.set([x, y, z + Math.sqrt(1 - (1 - Math.min(1, down / round)) ** 2) * high + up * smooth(0, round * 1.6, down), ...tone], (row * columns + column) * 6);
        }
    }
    for (let pass = 0; pass < eases; pass++) for (let spot = columns + 1; spot < (rows - 1) * columns - 1; spot++) spots[spot * 6 + 2] = mix(spots[spot * 6 + 2], (spots[spot * 6 - 4] + spots[spot * 6 + 8] + spots[(spot - columns) * 6 + 2] + spots[(spot + columns) * 6 + 2]) / 4, 0.6);
    mould.wear({ kind, colour: "#ffffff", glow });
    const start = mould.corners;
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
        const here = (row * columns + column) * 6;
        const [west, east] = [column ? here - 6 : here, column < columns - 1 ? here + 6 : here];
        const [north, south] = [row ? here - columns * 6 : here, row < rows - 1 ? here + columns * 6 : here];
        const [ax, ay, az] = [spots[east] - spots[west], spots[east + 1] - spots[west + 1], spots[east + 2] - spots[west + 2]];
        const [bx, by, bz] = [(spots[south] - spots[north]) * side, (spots[south + 1] - spots[north + 1]) * side, (spots[south + 2] - spots[north + 2]) * side];
        mould.dye([spots[here + 3], spots[here + 4], spots[here + 5]]);
        mould.corner(spots[here], spots[here + 1], spots[here + 2], ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
    }
    const apart = (one: number, other: number): number => Math.abs(spots[one * 6 + 2] - spots[other * 6 + 2]) + 9 * Math.abs(spots[one * 6 + 4] - spots[other * 6 + 4]);
    for (let row = 0; row < rows - 1; row++) for (let column = 0; column < columns - 1; column++) {
        const [here, below] = [row * columns + column, (row + 1) * columns + column];
        const isTurned = apart(here, below + 1) < apart(here + 1, below);
        mould.face(start + here, start + here + 1, start + below + (isTurned ? 1 : 0));
        mould.face(start + here + (isTurned ? 0 : 1), start + below + 1, start + below);
    }
};

export type CaveRock = (x: number, y: number, deep: number, isLoop?: boolean) => readonly [up: number, tone: Vec];
export const tones = (...colours: readonly string[]): Vec[] => colours.map(colourOf);
const tilted = ({ own, x, y }: Facet, steep: number): number => (x * Math.cos(own * 44) + y * Math.sin(own * 44)) * steep;
const lying = (deep: number, near: number, far: number, light: number, dark: number): number => mix(light, dark, smooth(near, far, deep));

const slates = tones("#574b8c", "#655596", "#7464a8", "#5f4f9c", "#6b5b9a");
export const caveLoop = 2880;
export const waved = (x: number, times: number, start = 0): number => Math.sin(((x * times) / caveLoop) * whole + start);
export const slateAt: CaveRock = (x, y, deep, isLoop) => {
    const sway = isLoop ? waved(x, 6) * 0.3 : lumps(x / 210, y / 210, 8);
    const big = facetAt(x + y * 0.55, y + 60 * sway, 144, 74, 11, isLoop ? 20 : 0);
    const small = facetAt(x + y * 0.7, y * 1.1 + 40 * sway, 48, 27, 12, isLoop ? 60 : 0);
    const [crack, seam] = [smooth(0, 0.19, big.gap), smooth(0, 0.2, small.gap)];
    const tone = blend(slates[Math.floor(big.own * 4.99)], slates[Math.floor(small.own * 4.99)], 0.4);
    const deepest = 0.1 + 0.42 * smooth(-0.16, 0.34, lumps(x / 150, y / 120, 2));
    return [big.own * 11 + tilted(big, 0.15) + small.own * 4 + tilted(small, 0.16) - 8 * deepest * (1 - crack) - 1.6 * (1 - seam), fused(tone, (1 - deepest * (1 - crack)) * (0.9 + 0.1 * seam) * lying(deep, 30, 330, 1.04, 0.6))];
};

const strata = ([[60, "#37451f"], [86, "#3f3322"], [150, "#4f3626"], [230, "#76512f"], [330, "#94683a"], [440, "#996b40"], [560, "#87503c"], [700, "#734237"], [800, "#85593e"], [880, "#6c5a48"], [960, "#5a5650"], [1080, "#474a50"]] as const).map(([y, tone]) => [y, colourOf(tone)] as const);
export const soilAt: CaveRock = (x, y, deep, isLoop) => {
    const level = y + (isLoop ? 14 * waved(x, 4, 1) + 9 * waved(x, 9) : 34 * lumps(x / 240, y / 300, 3) + 9 * lumps(x / 60, y / 80, 5) + 8 * Math.sin(x / 130));
    const band = Math.max(1, strata.findIndex(([at]) => at > level) < 0 ? strata.length - 1 : strata.findIndex(([at]) => at > level));
    const [[from, one], [to, other]] = [strata[band - 1], strata[band]];
    const share = smooth(to - 9, to + 1, level);
    const grain = grainAt(x, y, 7);
    const tone = blend(one, other, share);
    return [13 * lumps(x / 74, y / 62, 9) + 7 * grain + 4 * Math.sin((level - from) / (to - from) * 3), fused(tone, (1 + 0.42 * grain) * lying(deep, 30, 340, 1.04, 0.66))];
};

const [icy, blue, abyss, rime] = tones("#8fd6ee", "#3f93cc", "#1d5796", "#c4ecf8");
export const iceAt: CaveRock = (x, y, deep, isLoop) => {
    const sway = isLoop ? 12 * waved(x, 7) : 46 * lumps(x / 190, y / 190, 4);
    const cup = facetAt(x + y * 0.36 + sway, y + sway * 0.7, 120, 78, 31, isLoop ? 24 : 0);
    const dent = facetAt(x - y * 0.3, y, 48, 34, 32, isLoop ? 60 : 0);
    const [out, small] = [(cup.x / 120) ** 2 + (cup.y / 78) ** 2, (dent.x / 48) ** 2 + (dent.y / 34) ** 2];
    const ridge = 1 - smooth(0, 0.2, cup.gap);
    const band = 0.5 + 0.5 * Math.sin((y + x * 0.34 + sway * 1.6) * 0.047);
    const tone = blend(blend(blend(blue, icy, 0.16 + 0.5 * smooth(0.03, 0.5, out)), abyss, 0.34 * band + 0.2 * cup.own), rime, 0.36 * ridge * smooth(0.35, 0.8, cup.own));
    return [40 * Math.min(0.62, out) - 7 * (1 - smooth(0, 0.24, cup.gap)) ** 2 + 6 * Math.min(0.6, small), fused(blend(tone, abyss, smooth(30, 360, deep) * 0.62), lying(deep, 10, 330, 1.1, 0.72))];
};

const faceted = (mould: Mould, corners: readonly Vec[], toneOf: (corner: number) => Vec): void => {
    const [one, two, three] = corners;
    const [ax, ay, az] = [two[0] - one[0], two[1] - one[1], two[2] - one[2]];
    const [bx, by, bz] = [three[0] - one[0], three[1] - one[1], three[2] - one[2]];
    const out: Vec = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    const sign = (out[2] < 0 ? -1 : 1) / (Math.hypot(...out) || 1);
    const sheen = 0.62 + 0.62 * Math.max(0, (-0.5 * out[0] - 0.62 * out[1] + 0.6 * out[2]) * sign);
    const ids = corners.map((corner, place) => {
        mould.dye(fused(toneOf(place), sheen));
        return mould.corner(...corner, out[0] * sign, out[1] * sign, out[2] * sign);
    });
    for (let corner = 2; corner < ids.length; corner++) mould.face(ids[0], ids[corner - 1], ids[corner]);
};
export interface GemLook {
    deep: string;
    mid: string;
    light: string;
    glow: number;
}
export const amethyst: GemLook = { deep: "#5b2f9c", mid: "#9450dc", light: "#d9a6ff", glow: 0.15 };
export const roseQuartz: GemLook = { deep: "#8a2f86", mid: "#cf5cc4", light: "#ffb3ec", glow: 0.15 };
export const facetRod = (mould: Mould, { deep, mid, light, glow }: GemLook, from: Vec, to: Vec, reach: number, { shoulder = 0.74, turn = 0.3, foot = 0.8 }: { shoulder?: number; turn?: number; foot?: number } = {}): void => {
    const [wayX, wayY, wayZ] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const long = Math.hypot(wayX, wayY, wayZ) || 1;
    const aside: Vec = Math.hypot(wayX, wayY) < long * 0.05 ? [1, 0, 0] : [-wayY / Math.hypot(wayX, wayY), wayX / Math.hypot(wayX, wayY), 0];
    const above: Vec = [(wayY * aside[2] - wayZ * aside[1]) / long, (wayZ * aside[0] - wayX * aside[2]) / long, (wayX * aside[1] - wayY * aside[0]) / long];
    const spot = (side: number, share: number, grown: number): Vec => {
        const angle = (side / 6) * whole + turn;
        const [across, up] = [Math.cos(angle) * reach * grown, Math.sin(angle) * reach * grown];
        return [from[0] + wayX * share + aside[0] * across + above[0] * up, from[1] + wayY * share + aside[1] * across + above[1] * up, from[2] + wayZ * share + aside[2] * across + above[2] * up];
    };
    const tones = [deep, mid, light].map(colourOf);
    mould.wear({ kind: glow < 0.1 ? "clay" : "glass", colour: "#ffffff", glow });
    for (let side = 0; side < 6; side++) {
        const sheen = dice(side, Math.round(from[0] + from[1]), 3);
        const steps = [blend(tones[0], tones[1], 0.2 + 0.4 * sheen), blend(tones[0], tones[1], 0.7 + 0.3 * sheen), blend(tones[1], tones[2], 0.1 + 0.5 * sheen), blend(tones[1], tones[2], 0.5 + 0.5 * sheen)];
        const middle = (1 + foot) / 2;
        faceted(mould, [spot(side, 0, foot), spot(side + 1, 0, foot), spot(side + 1, shoulder * 0.5, middle), spot(side, shoulder * 0.5, middle)], (corner) => steps[corner < 2 ? 0 : 1]);
        faceted(mould, [spot(side, shoulder * 0.5, middle), spot(side + 1, shoulder * 0.5, middle), spot(side + 1, shoulder, 1), spot(side, shoulder, 1)], (corner) => steps[corner < 2 ? 1 : 2]);
        faceted(mould, [spot(side, shoulder, 1), spot(side + 1, shoulder, 1), to], (corner) => steps[corner < 2 ? 2 : 3]);
    }
};

export const gemCluster = (mould: Mould, look: GemLook, x: number, y: number, z: number, size: number, turn: number, seed: number, count = 7): void => {
    for (let shard = 0; shard < count; shard++) {
        const aside = shard ? (shard % 2 ? 1 : -1) * (0.22 + 0.62 * dice(shard, seed, 1)) * (1 + shard * 0.06) : 0.06;
        const long = size * (shard ? 0.42 + 0.4 * dice(shard, seed, 2) : 1);
        const [wayX, wayY] = [Math.sin(turn + aside), -Math.cos(turn + aside)];
        const foot: Vec = [x + Math.cos(turn) * aside * size * 0.36, y + Math.sin(turn) * aside * size * 0.36, z + (shard % 3) * 3];
        facetRod(mould, look, foot, [foot[0] + wayX * long, foot[1] + wayY * long, z + 5 + long * (0.12 + 0.3 * dice(shard, seed, 3))], size * (shard ? 0.09 + 0.05 * dice(shard, seed, 4) : 0.15), { turn: dice(shard, seed, 5) * 1.2 });
    }
};

type AgateRing = readonly [reach: number, up: number, tone: string];
const crust: readonly AgateRing[] = [[1.3, -6, "#4d4279"], [1.22, 5, "#5f5290"], [1.13, 10, "#7a6da6"], [1.06, 11, "#6a5c98"], [1.02, 9, "#54477f"]];
const agate: readonly AgateRing[] = [[1.05, 7, "#54477f"], [1.03, 10.6, "#cdbfe8"], [0.995, 11, "#efe4f6"], [0.97, 10.6, "#7d57bd"], [0.94, 10, "#a98ad6"], [0.915, 9.4, "#ecdff6"], [0.885, 8, "#6a44ab"], [0.84, 4, "#8f69cd"], [0.72, -7, "#4a2a86"], [0.4, -13, "#37195f"], [0, -14, "#2f1652"]];
export const geode = (mould: Mould, look: GemLook, x: number, y: number, size: number, seed: number): void => {
    const wobble = (turn: number) => 1 + 0.1 * Math.sin(turn * 2 + seed) + 0.06 * Math.sin(turn * 3 + seed * 2.3);
    for (const [rings, sides, rough] of [[crust, 76, 1], [agate, 60, 0]] as const) {
        mould.wear({ kind: rough ? "stone" : "enamel", colour: "#ffffff" });
        mould.weave(sides, rings.length, (side, ring) => {
            const [turn, [reach, up, tone]] = [(side / sides) * whole, rings[ring]];
            const [before, after] = [rings[Math.max(0, ring - 1)], rings[Math.min(rings.length - 1, ring + 1)]];
            const lump = rough * Math.min(1, 0.3 * (rings.length - 1 - ring)) * lumps(Math.cos(turn) * 3.4 + seed, Math.sin(turn) * 3.4, ring * 0.3);
            const out = reach * (1 + 0.16 * lump) * wobble(turn) * size;
            const [slope, run] = [after[1] - before[1], (before[0] - after[0]) * size || 1];
            mould.dye(fused(colourOf(tone), 1 + 0.5 * lump));
            mould.corner(x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.82, up + 6 * lump, (Math.cos(turn) * slope) / run + lump, (Math.sin(turn) * slope) / run - lump, 1);
        }, true);
    }
    for (let shard = 0; shard < 17; shard++) {
        const inner = shard > 10;
        const turn = (shard / (inner ? 6 : 11)) * whole + 0.34 * dice(shard, seed, 1);
        const out = (inner ? 0.4 : 0.8) * size * wobble(turn);
        const long = size * (0.42 + 0.22 * dice(shard, seed, 2));
        const from: Vec = [x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.82, inner ? -12 : -5];
        facetRod(mould, look, from, [from[0] - Math.cos(turn) * long * 0.74, from[1] - Math.sin(turn) * long * 0.6, from[2] + long * 0.5], size * (0.11 + 0.05 * dice(shard, seed, 3)), { turn: shard });
    }
};

const lava = ["#ffd488", "#ff9430", "#ee460e", "#8c1e0a", "#6a1408"].map(colourOf);
export const lavaChamber = (mould: Mould, seed: number): void => {
    const [hotX, hotY] = [0.7 * (dice(seed, 1, 3) - 0.5), 0.5 * (dice(seed, 2, 3) - 0.4)];
    mould.wear({ kind: "glow", colour: "#ffffff", glow: 0.12 });
    mould.weave(48, 12, (side, ring) => {
        const [turn, out] = [(side / 48) * whole, 1 - ring / 11];
        const [x, y] = [Math.cos(turn) * out, Math.sin(turn) * out];
        const cool = 3 * clamp(Math.hypot(x - hotX, y - hotY) * 0.84 + 0.5 * lumps(x * 2.4 + seed, y * 2.4, 4), 0, 1);
        const step = Math.floor(cool);
        mould.dye(blend(lava[step], lava[step + 1], cool - step));
        mould.corner(x * 62, 4 + y * 42, -13 + 8 * Math.sqrt(1 - out * out), x * 0.5, y * 0.5, 1);
    }, true);
    const shore = 4 + (seed % 3);
    for (let plate = 0; plate < shore + 3; plate++) {
        const isShore = plate < shore;
        const turn = isShore ? (plate / shore) * whole + 1.1 * dice(plate, seed, 4) : plate * 2.4 + seed;
        const out = isShore ? 0.88 + 0.16 * dice(plate, seed, 5) : 0.3 + 0.36 * dice(plate, seed, 5);
        const reach = (isShore ? 16 : 8) * (0.62 + 0.8 * dice(plate, seed, 6));
        mould.blob({ kind: "stone", colour: plate % 3 ? "#4a2c28" : "#5f3c34" }, Math.cos(turn) * out * 58, 4 + Math.sin(turn) * out * 38, -6, reach, reach * 0.64, 6, 0.36, plate + seed * 3, 1.7, 14);
    }
};

const beam: Skin = { kind: "wood", colour: "#8a5f3c", along: 0 };
export const timbered = (mould: Mould, x: number, y: number, wide: number, high: number, tones: readonly [string, string], z = 0): void => {
    const post = (atX: number, lean: number) => mould.within(placed(moved(atX, y, z), spun(lean)), () => {
        mould.box({ ...beam, colour: tones[0], along: 1 }, 0, -high / 2, 0, 21, high, 17, 3);
        mould.box({ ...beam, colour: tones[1] }, 0, -3, 0, 34, 12, 21, 3);
    });
    post(x - wide / 2, 0.035);
    post(x + wide / 2, -0.035);
    mould.box({ ...beam, colour: tones[1] }, x, y - high - 9, z + 1, wide + 66, 23, 20, 3.4);
    for (const side of [-1, 1]) {
        mould.tube({ ...beam, colour: tones[1], turn: Math.atan2(0.3 * high - 2, (0.24 * high - 4) * side) }, [[x + side * (wide / 2 - 4), y - high * 0.7, z + 12], [x + side * (wide / 2 - high * 0.24), y - high - 2, z + 12]], 6.4, 8);
        for (const down of [-4, 5]) mould.ball(iron, x + side * (wide / 2), y - high - 9 + down, z + 21, 2.6);
    }
};

export const oldLantern = (mould: Mould, x: number, y: number, size: number, z: number): void =>
    mould.within(placed(moved(x, y, z), sized(size)), () => {
        mould.tube(iron, [[-6, 6, 4], [-7, -3, 5], [0, -9, 6], [7, -3, 5], [6, 6, 4]], 0.9, 7);
        const stand = (skin: Skin, points: readonly Flat[], round: number) => mould.within(placed(moved(0, 0, 7), spun(Math.PI / 2, 0)), () => mould.lathe(skin, 0, 0, 0, eased(points, round), 20));
        stand({ kind: "metal", colour: "#9a7440" }, [[0, -9], [4, -9], [9, -6], [9, -4], [0, -4]], 1);
        stand({ kind: "glow", colour: "#ffc35e", glow: 0.26 }, [[0, -22], [5.6, -21], [7.4, -13], [5.6, -6], [0, -5]], 3);
        stand({ kind: "metal", colour: "#9a7440" }, [[0, -27], [8, -27], [9.4, -23], [6, -21], [0, -21]], 1);
        for (const turn of [0.5, 1.57, 2.64]) mould.tube(iron, [[Math.cos(turn) * 8.4, 5, 7 + Math.sin(turn) * 8.4], [Math.cos(turn) * 8.8, 22, 7 + Math.sin(turn) * 8.8]], 0.7, 6);
    });

const roots = { bark: "#6e4b32", light: "#94694a" };
export const rootlet = (mould: Mould, from: Vec, turn: number, long: number, thick: number, seed: number, tone = roots.bark, twigs = 3): void => {
    const steps = 9;
    const spots: Vec[] = [from];
    let [way, x, y] = [turn, from[0], from[1]];
    for (let step = 1; step <= steps; step++) {
        way += 0.7 * (dice(step, seed, 1) - 0.5) + 0.12 * (turn - way);
        [x, y] = [x + (Math.cos(way) * long) / steps, y + (Math.sin(way) * long) / steps];
        spots.push([x, y, from[2] * (1 - 0.24 * (step / steps) ** 3) + 2 * dice(step, seed, 2)]);
    }
    mould.tube({ kind: "wood", colour: tone, turn }, spots, (share) => thick * (1 - share * 0.86), 9);
    for (let twig = 0; twig < twigs; twig++) {
        const spot = spots[2 + Math.floor((twig / twigs) * (steps - 2))];
        rootlet(mould, [spot[0], spot[1], spot[2] - thick * 0.3], turn + (twig % 2 ? 1 : -1) * (0.5 + 0.5 * dice(twig, seed, 4)), long * (0.34 + 0.2 * dice(twig, seed, 5)), thick * 0.42, seed + twig * 7 + 3, tone, twigs > 2 ? 1 : 0);
    }
};

export const ammonite = (mould: Mould, x: number, y: number, size: number, turn: number, tones: readonly [string, string]): void =>
    mould.within(placed(moved(x, y), spun(turn), sized(size)), () => {
        const turns = 2.7;
        const at = (share: number, out = 0): Vec => {
            const [angle, reach] = [share * turns * whole, 0.05 + 0.72 * share ** 1.35 + out];
            return [Math.cos(angle) * reach, Math.sin(angle) * reach, 0.16];
        };
        mould.tube(clay(tones[0]), Array.from({ length: 90 }, (_, step) => at(step / 89)), (share) => 0.045 + 0.19 * share ** 1.2, 12);
        for (let rib = 0; rib < 38; rib++) {
            const share = 0.24 + 0.76 * (rib / 37);
            const thick = 0.045 + 0.19 * share ** 1.2;
            mould.tube(clay(tones[1]), Array.from({ length: 7 }, (_, step): Vec => { const [x, y] = at(share, thick * Math.sin((step / 6 - 0.5) * 2.6)); return [x, y, 0.16 + thick * Math.cos((step / 6 - 0.5) * 2.6)]; }), 0.022, 5);
        }
    });

const [fur, dark, snow] = ["#8b8786", "#2f2b2e", "#f2ece2"];
export const badger = (isSipping = false): Mould =>
    model(`cave badger ${isSipping}`, (mould) => {
        const nod = isSipping ? -1.6 : 0;
        const up = (z: number) => z + nod;
        sculpt(mould, clay(fur), 0.9, [egg(0, 0, 13, 12, 9.6, 13, 0), egg(0, 1, 22, 9.6, 8, 8, 4), ...limb([[-10, 1, 22], [-13.4, 8, 15], [-6, 13.4, isSipping ? 24 : 15]], 3.6, 3, 2), ...limb([[10, 1, 22], [14, 7, 14.4], [9, 13, 11]], 3.6, 3, 2), egg(-6, 12, 3, 4.6, 8.4, 4.4, 2), egg(6, 12, 3, 4.6, 8.4, 4.4, 2)], [{ skin: clay("#b5453a"), lumps: [egg(0, 0, 14, 12.6, 11, 12, 0)], grown: 0.5 }, { skin: clay(dark), lumps: [egg(-6, 19, 3, 5, 5, 5, 0), egg(6, 19, 3, 5, 5, 5, 0), egg(-5.4, 14, isSipping ? 25 : 15.6, 3.6, 3.6, 3.6, 0), egg(9.4, 13.6, 10.4, 3.6, 3.6, 3.6, 0)] }]);
        sculpt(mould, clay(snow), 0.8, [egg(0, 2, up(36), 10, 9, 8.8, 0), egg(0, 11, up(32.6), 5, 7.6, 4.4, 3.4), egg(-8, 0, up(43.4), 2.7, 2, 2.9, 1), egg(8, 0, up(43.4), 2.7, 2, 2.9, 1)], [-1, 1].map((side) => ({ skin: clay(dark), lumps: [egg(side * 5, 7, up(36), 2.5, 9.6, 8, 0, spun(side * 0.2, 1)), egg(side * 6, -3, up(41), 2.7, 7, 5, 0)] })));
        mould.ball(gloss(dark), 0, 18, up(33.4), 2.3, 1.7, 1.8);
        for (const side of [-1, 1]) {
            mould.ball(gloss("#fff3de"), side * 4.6, 10.2, up(38), 1.7, 1.1, 1.9);
            eye(mould, side * 4.7, 11, up(37.9), 1.15, Math.PI / 2);
        }
        for (const z of [9, 14, 19]) mould.ball(brass, 0, 10.4 - (z - 14) * 0.12, z, 1);
        const [cupX, cupY, cupZ] = isSipping ? [-3, 18.6, 25.4] : [-4.4, 17.4, 15];
        mould.within(placed(moved(cupX, cupY, cupZ), spun(isSipping ? 0.5 : 0, 0)), () => {
            mould.lathe(gloss("#e8ddc6"), 0, 0, -2, eased([[0, 0], [2.6, 0], [3.7, 5], [3.2, 5], [2.4, 1]], [0, 0.8, 0.4, 0.4, 0]), 18);
            mould.lathe(gloss("#8a4f2a"), 0, 0, 1.4, [[0, 0, 0, 1], [3, 0, 0, 1]], 14);
            mould.tube(gloss("#e8ddc6"), [[3.4, 0, 1.6], [5.6, 0, 1], [5.2, 0, -1], [3, 0, -0.8]], 0.6, 6);
        });
    });

const leapingKnight = (): Mould =>
    model("cave leaping knight", (mould) => {
        const [coat, mane, cloth, steel] = ["#cfc6bd", "#5a5264", "#2f6fae", "#b9c3cf"];
        const [root, poll, nose]: readonly Vec[] = [[14, 0, 34], [24, 0, 47], [33.6, 0, 42]];
        const legs: readonly (readonly Vec[])[] = [-1, 1].flatMap((side) => [[[11, side * 4, 26], [21, side * 4.4, 27 + side], [22.6 + side, side * 4.4, 18]], [[-12, side * 4, 25], [-22, side * 4.4, 18 + side], [-32 - side * 2, side * 4.4, 12.4]]] as Vec[][]);
        sculpt(mould, clay(coat), 1.2, [egg(-1, 0, 28, 14.6, 7.4, 8, 3, spun(-0.18, 1)), egg(10.6, 0, 31, 7.4, 7, 8.6), egg(-12, 0, 26.6, 7.8, 7.4, 8), ...legs.flatMap((spots) => limb(spots, 3.5, 2.1, 2)), ...limb([root, poll], 6, 4.2, 4), ...limb([poll, nose], 4.6, 3, 2.5), egg(23, -2.6, 52, 1.2, 1, 2.8, 1), egg(23, 2.6, 52, 1.2, 1, 2.8, 1)], [{ skin: clay(cloth), lumps: [egg(-13, 0, 28, 11, 9.4, 10.6, 0), egg(11, 0, 31, 7.4, 9.4, 9.4, 0)], grown: 0.7 }, { skin: clay(mane), lumps: legs.map(([, , [x, y, z]]) => egg(x, y, z - 1, 3.4, 3.4, 2.8, 0)) }]);
        sculpt(mould, clay(mane), 1, [...Array.from({ length: 6 }, (_, lock) => egg(10.4 + lock * 2.4, 0, 39 + lock * 2.6, 3, 1.8, 3.2, 1)), ...limb(curve([-19, 0, 30], [-28, 0, 36], [-36, 0, 30], 6), 2.6, 1.2, 1.5)]);
        for (const [x, z] of [[-18, 27], [-12, 21], [-8, 31], [12, 36], [13.4, 27]]) for (const side of [-1, 1]) mould.within(moved(x, side * 8.6, z), () => mould.ball(gloss("#e6c15a"), 0, 0, 0, 1.7, 0.9, 1.7));
        for (const side of [-1, 1]) {
            eye(mould, 27.6, side * 3.8, 46.6, 1.1, side * 1.3);
            mould.tube({ kind: "cloth", colour: "#a8423a" }, [[31, side * 3, 42.6], [22, side * 4.4, 43], [4, side * 5, 43]], 0.7, 6);
        }
        sculpt(mould, { kind: "metal", colour: steel }, 0.9, [egg(-3, 0, 45, 5, 6, 7.4, 0, spun(0.16, 1)), egg(-1.6, 0, 58, 4.6, 4.6, 5.6, 1), ...[-1, 1].flatMap((side) => [egg(-3, side * 6, 50, 3.2, 3, 3.2, 1), ...limb([[-3, side * 6.4, 49], [2, side * 8.4, 43], [8, side * 7, 44]], 2.3, 1.9, 1), ...limb([[-3, side * 5, 38], [5, side * 8.4, 33], [4, side * 8.4, 22], [8, side * 8.4, 21]], 2.7, 2, 1)])]);
        mould.box(gloss("#2f2b38"), 2.6, 0, 58.4, 1.6, 6.4, 1.5, 0.5);
        mould.blob(clay("#c8473d"), -6, 0, 65.4, 6, 2.2, 3, 0.2, 2, 1.8, 14);
        mould.tube({ kind: "wood", colour: "#a56f42" }, [[-26, 8.4, 36], [58, 8.4, 53]], (share) => 1.7 - share * 0.9, 9);
        mould.tube({ kind: "metal", colour: steel }, [[55, 8.4, 52.4], [63, 8.4, 54]], (share) => 1.8 * (1 - share) + 0.2, 8);
        mould.sheet({ kind: "cloth", colour: "#c8473d" }, 9, 4, (share, down) => [44 - share * 17, 8.4 + 1.2 * Math.sin(share * 6), 50 - share * 3.6 - down * 6 * (1 - share * 0.5)]);
        mould.within(placed(moved(0.6, -9.6, 44), spun(-Math.PI / 2, 0)), () => mould.slab(gloss("#2f6fae"), [[[-5, -6], [5, -6], [5, 1], [0, 8], [-5, 1]]], 0, 2, 0.8));
    });

export const fused = (tone: Vec, dim: number): Vec => [clamp(tone[0] * dim, 0, 1), clamp(tone[1] * dim, 0, 1), clamp(tone[2] * dim, 0, 1)];
export const laidIn = (x: number, y: number, z: number, size: number, tip = 0.1, turn = 0, roll = 0): Frame => placed(moved(x, y, z), spun(roll), sized(size), spun(Math.PI / 2 - tip, 0), spun(turn));
export const grainAt = (x: number, y: number, seed: number): number => 0.6 * lumps(x / 46, y / 46, seed) + 0.4 * lumps(x / 17, y / 17, seed + 5);

export const roundWindow = (mould: Mould, x: number, y: number, reach: number): void =>
    mould.within(moved(x, y), () => {
        const chord = (at: number) => 2 * Math.sqrt(Math.max(0, reach * reach - at * at));
        const wood = (colour: string, along: 0 | 1 = 0): Skin => ({ kind: "wood", colour, along });
        const low = reach * 0.56;
        mould.lathe({ kind: "glow", colour: "#c98440", glow: 0.18 }, 0, 0, -26, [[0, 0, 0, 1], [reach + 2, 0, 0, 1]], 48);
        for (let stripe = -4; stripe <= 4; stripe++) {
            const [at, foot] = [stripe * reach * 0.21, Math.min(low, chord(stripe * reach * 0.21) / 2)];
            const top = -chord(at) / 2;
            mould.box({ kind: "glow", colour: stripe % 2 ? "#d99a4c" : "#b9703a", glow: 0.16 }, at, (top + foot) / 2, -26, reach * 0.12, foot - top, 1, 0.4);
        }
        for (let board = 0; board < 4; board++) {
            const at = low + 6 + board * 9.4;
            mould.box(wood(board % 2 ? "#7a4a2c" : "#8a5733"), 0, at, -26, Math.max(10, chord(at) + 6), 9.8, 30 - board, 1.6);
        }
        mould.box({ kind: "felt", colour: "#a23a34" }, 4, low + 2.4, -16, reach * 0.92, 3, 20, 1.4);
        const ridges = eased([[-9, -4], [-9, 11], [-2, 17], [9, 17], [15, 10], [15, -6]], [0, 4, 4, 4, 4, 0], 4).map(([out, up, outward, upward]) => [reach + out, up, outward, upward] as const);
        mould.lathe(wood("#9a6a40"), 0, 0, 0, ridges, 72);
        for (let bolt = 0; bolt < 10; bolt++) mould.ball(brass, Math.cos((bolt / 10) * whole + 0.3) * (reach + 3), Math.sin((bolt / 10) * whole + 0.3) * (reach + 3), 17.4, 3, 3, 2);
        const bar = -reach * 0.56;
        mould.box(wood("#8a5c36"), 0, bar, 2, chord(bar) + 4, 5.4, 6, 1.6);
        for (const at of [-0.34, 0.34]) mould.box(wood("#8a5c36", 1), at * reach, (bar - chord(at * reach) / 2) / 2 - 1, 2, 5, chord(at * reach) / 2 + bar + 6, 6, 1.6);
        for (const side of [-1, 1]) mould.sheet({ kind: "cloth", colour: "#c9553f" }, 21, 12, (share, down) => {
            const at = bar + 4 + down * reach * 0.98;
            const wall = chord(at) / 2 - 3;
            const open = reach * (0.34 + 0.2 * Math.abs(down - 0.62));
            return [side * mix(wall, Math.max(open, wall - reach * 0.46), share), at, -8 + 3 * Math.sin(share * 17) * (0.4 + down * 0.6)];
        }, side);
        mould.box(wood("#6d4226"), -reach * 0.42, -reach * 0.2, -26, reach * 0.4, 4, 13, 1);
        for (const [book, tone] of ["#3f6f8a", "#c79a3f", "#6f8a4a", "#a8473c", "#54507f"].entries()) mould.box(clay(tone), -reach * 0.56 + book * 5.6, -reach * 0.2 - 9 + (book % 2), -25, 4.6, 15 - (book % 3) * 2, 9, 1);
        mould.box(brass, reach * 0.2, -reach * 0.24, -26, 21, 25, 3, 1);
        mould.box(gloss("#7fa7a0"), reach * 0.2, -reach * 0.24, -24, 15, 19, 2.4, 0.6);
        mould.ball(clay(fur), reach * 0.2, -reach * 0.21, -21, 4, 5, 1.4);
    });

export const added = (mould: Mould, { floats, faces, corners, ends }: Mould, frame: Frame, tint = "#ffffff", other = tint): void => {
    const start = mould.corners;
    const [words, ways] = [new Uint32Array(floats.buffer), new Int8Array(floats.buffer)];
    mould.within(frame, () => {
        for (let at = 0; at < corners * 6; at += 6) mould.corner(floats[at], floats[at + 1], floats[at + 2], ways[at * 4 + 12], ways[at * 4 + 13], ways[at * 4 + 14]);
    });
    const own = new Uint32Array(mould.floats.buffer);
    const tints = ["#ffffff", tint, other].map(rgbaOf);
    for (let at = 0; at < corners * 6; at += 6) {
        const [colour, [red, green, blue]] = [words[at + 4], tints[words[at + 4] >>> 24] ?? tints[0]];
        own[start * 6 + at + 4] = packed([((colour & 255) / 255) * red, (((colour >>> 8) & 255) / 255) * green, (((colour >>> 16) & 255) / 255) * blue], 0);
        own[start * 6 + at + 5] = words[at + 5];
    }
    for (let at = 0; at < ends; at += 3) mould.face(faces[at] + start, faces[at + 1] + start, faces[at + 2] + start);
};
export const clipped = (mould: Mould, sides: readonly [left: number, top: number, right: number, low: number]): void => {
    const within = (corner: number, side: number): boolean => (side < 2 ? mould.floats[corner * 6 + side] >= sides[side] : mould.floats[corner * 6 + side - 2] <= sides[side]);
    const cut = (inner: number, outer: number, side: number): number => {
        const [from, to] = [inner, outer].map((corner) => mould.floats.subarray(corner * 6, corner * 6 + 3));
        const share = (sides[side] - from[side % 2]) / (to[side % 2] - from[side % 2]);
        const id = mould.corner(mix(from[0], to[0], share), mix(from[1], to[1], share), mix(from[2], to[2], share), 0, 0, 1);
        mould.floats.copyWithin(id * 6 + 3, inner * 6 + 3, inner * 6 + 6);
        return id;
    };
    const { faces } = mould;
    const kept: number[] = [];
    for (let at = 0; at < mould.ends; at += 3) {
        let corners = [faces[at], faces[at + 1], faces[at + 2]];
        for (let side = 0; side < 4 && corners.length; side++) {
            const inside = corners.map((corner) => within(corner, side));
            if (inside.every(Boolean)) continue;
            corners = corners.flatMap((corner, place) => {
                const next = (place + 1) % corners.length;
                const own = inside[place] ? [corner] : [];
                return inside[place] === inside[next] ? own : [...own, inside[place] ? cut(corner, corners[next], side) : cut(corners[next], corner, side)];
            });
        }
        for (let corner = 2; corner < corners.length; corner++) kept.push(corners[0], corners[corner - 1], corners[corner]);
    }
    mould.faces = Uint32Array.from(kept);
    mould.ends = kept.length;
};

export const lowered = ({ floats, corners }: Mould): void => {
    const [ways, tilt] = [new Int8Array(floats.buffer), rise * lean];
    for (let at = 0; at < corners * 6; at += 6) {
        const [down, out] = [ways[at * 4 + 13], ways[at * 4 + 14]];
        ways[at * 4 + 13] = Math.round(down * lean + out * tilt);
        ways[at * 4 + 14] = Math.round(out * lean - down * tilt);
        floats[at + 2] *= 1.34;
        floats[at + 1] += rise * floats[at + 2];
    }
};

const profile: readonly Flat[] = [[-1, 0], [-0.52, 0.74], [0.2, 1], [1, 0]];
const spikeWide = (down: number): number => 7 + down / 4;
export const gemSpike = (inks: readonly [deep: string, mid: string, light: string], glow: number) => (mould: Mould, side: -1 | 1, x: number, tip: number, long: number): void => {
    const [deep, mid, light] = inks.map(colourOf);
    const rows = [0, 9, long * 0.34, long * 0.68, long + 26];
    const spot = (place: number, row: number): Vec => {
        const down = rows[row];
        const reach = row ? spikeWide(down) : 5;
        return [x + profile[place][0] * reach, tip + side * down, 3 + profile[place][1] * Math.min(24, reach * 0.7) * (1 - smooth(long - 14, long + 12, down)) - 30 * smooth(long + 1, long + 16, down)];
    };
    mould.wear({ kind: "glass", colour: "#ffffff", glow });
    for (const [place, dim] of [[0, 0.86], [1, 1.1], [2, 0.7]] as const)
        for (let row = 0; row < rows.length - 1; row++) faceted(mould, [spot(place, row), spot(place + 1, row), spot(place + 1, row + 1), spot(place, row + 1)], (corner) => fused(blend(blend(light, mid, Math.min(1, rows[corner < 2 ? row : row + 1] / (long * 0.42))), deep, smooth(long * 0.4, long, rows[corner < 2 ? row : row + 1])), dim));
};
const roundSpike = (mould: Mould, side: -1 | 1, x: number, tip: number, long: number, kind: Kind, glow: number, at: (around: number, down: number) => readonly [up: number, tone: Vec]): void => {
    const rows = [0, 1.4, 4, ...Array.from({ length: Math.ceil((long + 34) / 5) }, (_, row) => 7 + row * 5)];
    mould.wear({ kind, colour: "#ffffff", glow });
    mould.weave(17, rows.length, (column, row) => {
        const [turn, down] = [(1 - column / 16) * Math.PI, rows[row]];
        const [up, tone] = at(column / 16, down);
        const reach = spikeWide(down) * (row > 1 ? 1 : row ? 0.88 : 0.5);
        const high = Math.min(27, reach * 0.8) * (1 - smooth(long - 12, long + 14, down)) * (1 + up);
        mould.dye(tone);
        mould.corner(x + Math.cos(turn) * reach, tip + side * down, 2 + Math.sin(turn) * high - 30 * smooth(long + 1, long + 16, down), Math.cos(turn), -side * 0.25, Math.sin(turn) * 1.1);
    });
};
const vegetables = [["#a34a1c", "#dd7b34", "#f2a35c"], ["#a88a5a", "#d8bf8a", "#eddcb2"], ["#5f2140", "#9a3b5e", "#c4688a"]].map((inks) => inks.map(colourOf));
export const earthSpike = (mould: Mould, side: -1 | 1, x: number, tip: number, long: number): void => {
    const seed = Math.round(x);
    if (side > 0) return void roundSpike(mould, side, x, tip, long, "stone", 0, (around, down) => {
        const chip = facetAt(around * 60 + x, down, 26, 34, seed);
        return [0.1 * chip.own - 0.16 * (1 - smooth(0, 0.12, chip.gap)), fused(blend(colourOf("#8f8a86"), colourOf("#5d5a62"), chip.own), (0.7 + 0.3 * smooth(0, 0.1, chip.gap)) * (1.16 - 0.3 * around))];
    });
    const [low, middle, high] = vegetables[Math.floor(dice(seed, 3, 5) * 2.999)];
    roundSpike(mould, side, x, tip, long, "clay", 0, (around, down) => {
        const ring = Math.max(0, Math.sin(down * 0.34 + 3 * lumps(down / 19, around * 2, seed)));
        const groove = ring ** 10 * (1 - smooth(0.3, 0.95, Math.abs(around - 0.4) * 1.5));
        return [-0.07 * groove, fused(blend(blend(middle, high, 1 - smooth(0.1, 0.55, around)), low, Math.min(1, 0.6 * groove + 0.5 * smooth(0.6, 1, around))), 1)];
    });
    for (let hair = 0; hair < 4; hair++) {
        const down = long * (0.16 + 0.2 * hair);
        const way = hair % 2 ? 1 : -1;
        mould.tube({ kind: "clay", colour: "#a5835a" }, [[x + way * spikeWide(down) * 0.6, tip - down, 12], [x + way * spikeWide(down) * 0.86, tip - down + 5, 10]], 0.8, 5);
    }
};
export const iceSpike = (mould: Mould, side: -1 | 1, x: number, tip: number, long: number): void => {
    const [deep, middle, pale] = ["#2f7ab6", "#74bfe6", "#c9f0fb"].map(colourOf);
    roundSpike(mould, side, x, tip, long, "glass", 0.12, (around, down) => {
        const flute = Math.sin(around * 15 + x) * 0.5 + 0.5;
        const ring = 0.5 + 0.5 * Math.sin(down * 0.21 + 2 * Math.sin(around * 4));
        return [0.05 * ring + 0.07 * flute, blend(blend(pale, middle, smooth(0, long * 0.3, down)), deep, Math.min(1, smooth(long * 0.3, long, down) * 0.7 + 0.3 * flute * smooth(0.3, 1, around)))];
    });
};

export const pickaxe = (mould: Mould, turn: number): void => mould.within(placed(moved(0, 0, 30), spun(turn)), () => {
    mould.tube({ kind: "wood", colour: "#b07d4c", along: 1, turn: -turn }, [[-4, 50, 0], [0, 10, 4], [3, -34, 8]], 4.4, 10);
    mould.tube({ kind: "metal", colour: "#8f97a6" }, curve([-42, -14, 2], [2, -46, 10], [46, -18, 0], 14), (share) => 1.4 + 6.6 * Math.sin(share * Math.PI) ** 0.7, 9);
});
export const nuggets = (mould: Mould, slope: number, seed: number): void => {
    for (let lump = 0; lump < 19; lump++) {
        const [along, size] = [(lump - 9) * 12, (3.4 + 6.4 * dice(lump, seed, 1)) * (1.15 - 0.5 * Math.abs(lump / 9 - 1))];
        mould.blob({ kind: "metal", colour: lump % 3 ? "#d8a13c" : "#f0c65e" }, along, along * slope + 15 * (dice(lump, seed, 2) - 0.5) + 9 * Math.sin(lump * 0.7 + seed), 22, size * 1.3, size, size * 0.9, 0.3, lump + seed, 1.7, 16);
    }
};
export const lanternBeam = (mould: Mould, long: number, way: -1 | 1, seed: number): void => {
    const plank: Skin = { kind: "wood", colour: "#8d6140", along: 0 };
    mould.within(moved(0, -34, 31), () => {
        mould.box(plank, 0, 0, 0, long, 20, 17, 4);
        for (const end of [-1, 1]) {
            mould.box({ ...plank, colour: "#a5774d", along: 1 }, end * (long / 2 - 20), way * -6, -8, 21, 66, 20, 4);
            for (const down of [-4, 4]) mould.ball(iron, end * (long / 2 - 20), down, 14, 3);
        }
    });
    oldLantern(mould, 6, -2, 2, 40);
    if (seed % 3) added(mould, caveHelmet(), laidIn(-long * 0.24, -45, 33, 0.92, 0.12, 0.5), "#cf8f34");
    if (seed % 3 !== 1) added(mould, tinMug(), laidIn(long * 0.27, -45, 33, 0.2, 0.12, -0.4), "#5b8b98");
};
export const sleepingBats = (mould: Mould, seed: number): void => {
    mould.ball(clay("#2a1f4c"), 0, 0, -24, 66, 50, 8);
    mould.tube({ kind: "wood", colour: "#7a5a4a", along: 0 }, [[-64, -34, 4], [-20, -40, 9], [30, -37, 7], [64, -30, 2]], (share) => 4.4 - 2 * share, 9);
    for (let own = 0; own < 3; own++) {
        const [size, fur] = [[0.9, 1.12, 0.78][(own + seed) % 3], clay(["#7d5a5a", "#8a6748", "#6a5a78"][(own + seed) % 3])];
        mould.within(placed(moved((own - 1) * 34 + 6 * (dice(own, seed, 1) - 0.5), -38, 8), spun(0.3 * (dice(own, seed, 2) - 0.5)), sized(size)), () => {
            for (const side of [-1, 1]) {
                mould.tube(clay("#3a2a3a"), [[side * 3.4, -3, 4], [side * 3.4, 12, 3]], 1.5, 6);
                mould.blob(clay("#54405f"), side * 7.6, 30, 7, 7.6, 22, 8, 0.05, own, 1, 22);
                mould.tube(clay("#7a6288"), [[side * 5, 11, 12], [side * 11.6, 26, 13], [side * 7, 50, 11]], 0.9, 6);
                mould.tube(fur, [[side * 4.4, 57, 8], [side * 7.6, 68, 7]], (share) => 4 * (1 - share) + 0.5, 9);
                mould.tube(pupil, [[side * 5.6, 53, 17], [side * 3.8, 51.4, 17.8], [side * 2, 53, 18]], 0.7, 5);
            }
            mould.blob(fur, 0, 29, 9, 7.4, 18, 8.6, 0.04, own + 3, 1, 22);
            mould.ball(fur, 0, 53, 9, 9, 8.4, 8.6);
            mould.ball(clay("#d9b7a4"), 0, 56.6, 16, 3.6, 2.9, 2.6);
        });
    }
};
export const minerDoor = (mould: Mould, seed: number): void => mould.within(moved(0, 0, 8), () => {
    const [post, dark] = [{ kind: "wood", colour: "#8a5f3c", along: 1 } satisfies Skin, iron];
    const arch = Array.from({ length: 21 }, (_, spot): Vec => { const turn = Math.PI * (1 + spot / 20); return [Math.cos(turn) * 38, -10 + Math.sin(turn) * 38, 20]; });
    for (const side of [-1, 1]) mould.tube(post, [[side * 38, 54, 20], [side * 38, -10, 20]], 7, 10);
    for (let part = 0; part < 4; part++) mould.tube({ ...post, along: 0, turn: Math.PI * (1.5 + (part + 0.5) / 4) }, arch.slice(part * 5, part * 5 + 6), 7, 10);
    for (let plank = 0; plank < 5; plank++) {
        const [x, top] = [(plank - 2) * 13.4, -10 - Math.sqrt(Math.max(0, 1296 - (Math.abs(plank - 2) * 13.4 + 5) ** 2))];
        mould.box({ kind: "painted", colour: ["#4a7d78", "#548a80", "#437370"][(plank * 2 + seed) % 3], along: 1 }, x, (top + 52) / 2, -2, 13, 52 - top, 12, 2);
    }
    for (const down of [-4, 32]) {
        mould.tube(dark, [[-32, down, 11], [-6, down, 12], [2, down - 5, 12]], (share) => 2.8 - 1.4 * share, 7);
        for (const x of [-27, -14]) mould.ball(dark, x, down, 14, 2);
    }
    mould.ball({ kind: "glow", colour: "#ffc56a", glow: 0.22 }, 0, -20, 9, 11, 11, 4);
    mould.tube(brass, Array.from({ length: 21 }, (_, spot): Vec => [Math.cos((spot / 20) * whole) * 12, -20 + Math.sin((spot / 20) * whole) * 12, 12]), 2, 7);
    for (const [wide, high] of [[22, 2], [2, 22]] as const) mould.box(brass, 0, -20, 12, wide, high, 2, 0.6);
    mould.ball(brass, 21, 16, 14, 4);
    mould.box({ kind: "stone", colour: "#8d82a4" }, 4, 59, 2, 104, 12, 32, 4);
    mould.tube(dark, [[-46, -24, 22], [-64, -27, 30], [-66, -20, 32]], 2, 7);
    oldLantern(mould, -66, -10, 1.36, 26);
    added(mould, boots(0), laidIn(62, 53, 24, 1.3, 0.14, 0.5), "#7a4a38");
});
const mole = (variant: number): Mould =>
    model(`cave mole ${variant}`, (mould) => {
        const [velvet, pink] = [clay("#57505c"), clay("#e8a596")];
        sculpt(mould, velvet, 0.9, [egg(0, 0, 14, 14, 11.6, 15, 0), egg(0, 4, 31, 10, 9.6, 9.4, 5), egg(0, 12.6, 29, 5, 7.6, 4.2, 3), ...[-1, 1].flatMap((side) => limb([[side * 11, 3, 21], [side * 16, 9, side > 0 === variant > 0 ? 24 : 16]], 4.6, 4, 2))], [{ skin: clay("#8b8390"), lumps: [egg(0, 11, 13, 9, 6, 11, 0)] }]);
        mould.ball(pink, 0, 20.4, 30, 2.8, 2.4, 2.4);
        for (const side of [-1, 1]) {
            const [handX, handZ] = [side * 17, side > 0 === variant > 0 ? 25 : 14];
            mould.ball(pink, handX, 12, handZ, 5.4, 3.2, 5.6);
            for (let claw = 0; claw < 4; claw++) mould.tube(clay("#f0dcc8"), [[handX + side * (claw - 1.5) * 2.2, 13.6, handZ + 3.6], [handX + side * (claw - 1.5) * 3, 15, handZ + 9 - Math.abs(claw - 1.5)]], (share) => 1.4 * (1 - share * 0.8), 6);
            mould.ball(pink, side * 6.6, 10, 2, 5.2, 8, 2.8);
            mould.tube(brass, Array.from({ length: 15 }, (_, step): Vec => [side * 4.6 + Math.cos((step / 14) * whole) * 3.7, 13.2 + 0.6 * Math.cos((step / 14) * whole) * -side, 34 + Math.sin((step / 14) * whole) * 3.7]), 0.6, 5);
            mould.ball(gloss("#cfe6ea"), side * 4.6, 12.2, 34, 3.2, 1, 3.2);
            mould.ball(pupil, side * 4.4, 13, 33.8, 1.2, 0.7, 1.5);
        }
        mould.tube(brass, [[-1.2, 13.6, 34.4], [0, 14, 35], [1.2, 13.6, 34.4]], 0.6, 5);
        added(mould, caveHelmet(), placed(moved(0, 2.6, 37.4), spun(-0.1, 0), sized(0.6), spun(Math.PI / 2)), variant ? "#d8982f" : "#4f8f8a");
    });
export const moleHole = (mould: Mould, seed: number): void => {
    mould.ball(clay("#3d2719"), 0, 0, -20, 72, 62, 9);
    added(mould, mole(seed % 2), laidIn(seed % 2 ? -6 : 6, 50, 2, 1.9, 0.1, seed % 2 ? 0.24 : -0.24));
    for (let crumb = 0; crumb < 26; crumb++) {
        const [away, size] = [104 * (dice(crumb, seed, 1) - 0.5), 4 + 6 * dice(crumb, seed, 2)];
        mould.blob(clay(crumb % 3 ? "#7a4f31" : "#5d3b25"), away, 55 - (1 - (away / 52) ** 2) * 9 * dice(crumb, seed, 3), 14 + 9 * dice(crumb, seed, 4), size * 1.2, size, size, 0.2, crumb, 1.6, 10);
    }
};
export const rabbitHole = (mould: Mould, seed: number): void => {
    mould.ball(clay("#4a3022"), 0, 0, -20, 84, 60, 9);
    added(mould, rabbit(seed), laidIn(-24, 46, 4, 1.9, 0.1, 0.3));
    for (const [place, [x, turn]] of ([[34, 0.5], [47, -0.3], [40, 1.2]] as const).entries()) added(mould, vegetable(0), laidIn(x, 48 - place * 9, 10 + place * 4, 1.5, 0.1, turn));
    for (let straw = 0; straw < 16; straw++) mould.tube(clay(straw % 2 ? "#c9a458" : "#a8823f"), [[-66 + 8 * straw, 49 + 5 * dice(straw, seed, 1), 14], [-56 + 8 * straw + 14 * dice(straw, seed, 2), 45 + 9 * dice(straw, seed, 3), 20]], 1.2, 5);
};

export const farBurrow = (mould: Mould, x: number, y: number, reach: number, isHome: boolean): void => mould.within(placed(moved(x, y, -16), sized(reach / 66, reach / 66, 1)), () => {
    mould.blob(clay("#2c413c"), 0, 0, -4, 76, 66, 8, 0.06, reach, 1.4, 30);
    const [gloom, dusk] = tones("#101b1c", "#51452c");
    mould.wear({ kind: "clay", colour: "#ffffff" });
    mould.weave(40, 8, (side, ring) => {
        const [turn, share] = [(side / 40) * whole, 1 - ring / 7];
        const [across, down] = [Math.cos(turn) * share * 67, Math.sin(turn) * share * 56];
        mould.dye(blend(dusk, gloom, smooth(6, 62, Math.hypot(across - 8, (down - 12) * 1.2))));
        mould.corner(across, down, 5.6, 0, 0, 1);
    }, true);
    if (!isHome) return;
    const shade = clay("#16211f");
    mould.ball(shade, -4, 28, 7, 24, 23, 2);
    mould.ball(shade, 8, 2, 8, 15, 14, 2);
    for (const [from, to] of [[3, -4], [10, 17]] as const) mould.tube(shade, [[from, -6, 8], [mix(from, to, 0.6), -22, 8], [to, -36, 8]], (share) => 3 + 3.4 * Math.sin(share * 2.6), 9);
});
export const stoneTones = ["#8f8579", "#a89a86", "#77706e", "#b08a68", "#6f7a7a", "#9d6f58"];
export const buriedStones = (mould: Mould, seed: number): void => {
    for (let stone = 0; stone < 2 + (seed % 2); stone++) {
        const [size, turn] = [stone ? 12 + 10 * dice(stone, seed, 1) : 26 + 16 * dice(seed, 4, 1), dice(stone, seed, 2) * whole];
        mould.blob({ kind: "stone", colour: stoneTones[(seed + stone * 2) % 6] }, stone ? Math.cos(turn) * 48 : 0, stone ? Math.sin(turn) * 34 : 0, 13, size * 1.24, size * 0.84, 20, 0.17, seed + stone, 1.5, 34);
    }
};
export const earthworm = (mould: Mould, seed: number): void => {
    const path = Array.from({ length: 34 }, (_, spot): Vec => { const share = spot / 33; return [(share - 0.5) * 112, 15 * Math.sin(share * 5 + seed), 5 + 27 * Math.sin(share * Math.PI * 2 + 0.2) ** 2]; });
    mould.tube(clay("#de8f82"), path, (share) => 6.6 * Math.min(1, 0.3 + 4 * share, 0.24 + 4.4 * (1 - share)) + 0.3 * Math.cos(share * 150), 14);
    mould.tube(clay("#c9705f"), path.slice(5, 9), 7.2, 14);
    for (const end of [0, 0.5, 1]) for (let crumb = 0; crumb < 6; crumb++) mould.ball(clay(crumb % 2 ? "#5a3c28" : "#7a5436"), (end - 0.5) * 112 + 20 * (dice(crumb, seed, end * 2) - 0.5), 15 * Math.sin(end * 5 + seed) + 18 * (dice(crumb, seed, 5 + end * 2) - 0.5), 21, 3.4);
};
export const nutStore = (mould: Mould, seed: number): void => {
    const [way, isBerries] = [seed % 2 ? -1 : 1, seed % 3 === 1];
    mould.ball(clay("#4a3022"), 0, 0, -16, 60, 52, 9);
    for (let nut = 0; nut < 13; nut++) {
        const row = nut < 6 ? 0 : nut < 10 ? 1 : 2;
        const [x, y, z] = [way * (17 + (nut - [2.5, 7.5, 11][row]) * 12.4) + 2 * dice(nut, seed, 1), 34 - row * 11, 8 + (nut % 2) * 5];
        mould.ball(isBerries ? gloss(nut % 3 ? "#9c3f4c" : "#7a2c46") : clay(nut % 3 ? "#c08345" : "#96602f"), x, y, z, 6.6, 7.4, 6.6);
        if (isBerries) mould.tube(clay("#5f7f3f"), [[x, y - 5, z + 3], [x + 2, y - 12, z + 5]], 0.9, 5);
        else mould.lathe(clay("#7a5a3a"), x, y - 3, z, [[0, 7.4, 0, 1], [5, 5.6, 0.6, 1], [7.2, 1, 1, 0.3]], 12);
    }
    added(mould, mouse(seed, true), laidIn(way * -27, 41, 6, 1.62, 0.1, way > 0 ? 0.9 : Math.PI - 0.9));
};
export const potatoes = (mould: Mould, seed: number): void => {
    rootlet(mould, [0, -66, 22], Math.PI / 2, 84, 4.4, seed, "#b99a6a", 4);
    for (let place = 0; place < 4 + (seed % 3); place++) {
        const [turn, size, out] = [place * 2.4 + seed, 13 + 6 * dice(place, seed, 1), 13 + place * 5.4];
        mould.within(placed(moved(Math.cos(turn) * out * 1.3, 8 + Math.sin(turn) * out * 0.8, 16 + place * 2.4), spun(dice(place, seed, 2) * 3)), () => {
            mould.blob(clay(["#ab8f68", "#94784f", "#bca47d"][place % 3]), 0, 0, 0, size * 1.36, size * 0.94, size * 0.84, 0.14, seed + place, 1.2, 26);
            for (let dent = 0; dent < 5; dent++) mould.ball(clay("#6b5334"), size * (dice(dent, place, seed) - 0.5) * 1.8, size * (dice(dent, place, seed + 1) - 0.5) * 0.9, size * 0.7, 1.9, 0.9, 1.4);
        });
    }
};
export const oldBone = (mould: Mould, turn: number): void => mould.within(placed(moved(0, 0, 24), spun(turn)), () => {
    mould.tube(clay("#e6d8ba"), [[-32, 0, 0], [0, 2, 3], [32, 0, 0]], (share) => 6 + 5 * Math.abs(share - 0.5), 12);
    for (const end of [-1, 1]) for (const aside of [-1, 1]) mould.ball(clay("#e6d8ba"), end * 36, aside * 7.4, 0, 9.4, 8.6, 8);
});
export const pebbled = (mould: Mould, left: number, right: number, top: number, low: number, upAt: (x: number, y: number) => number): void => {
    for (let column = Math.floor(left / 34); column <= right / 34; column++) for (let row = Math.floor(top / 30); row <= low / 30; row++) {
        const [x, y, pick] = [(column + dice(column, row, 81)) * 34, (row + dice(column, row, 82)) * 30, dice(column, row, 83)];
        const up = upAt(x, y);
        if (pick > 0.52 || up <= 0) continue;
        const size = 1.8 + 4.2 * dice(column, row, 84) ** 2;
        mould.blob({ kind: "stone", colour: stoneTones[Math.floor(pick * 11) % 6] }, x, y, up, size * 1.3, size, size + 6, 0.12, pick * 50, 1.5, 9);
    }
};
const greens = ["#4f7f35", "#6f9c40", "#3f6b30", "#88ad4a"];
export const turf = (mould: Mould, left: number, right: number, line: number): void => {
    for (let blade = Math.floor(left / 5); blade <= right / 5; blade++) {
        const [x, high, lean] = [blade * 5 + 4 * dice(blade, 1, 91), 24 + 32 * dice(blade, 2, 91), 22 * (dice(blade, 3, 91) - 0.5)];
        mould.tube(clay(greens[Math.floor(dice(blade, 4, 91) * 3.99)]), [[x, line, 20], [x + lean * 0.3, line - high * 0.6, 28], [x + lean, line - high, 26]], (share) => 2.7 * (1 - share * 0.8), 6);
        if (blade % 23) continue;
        mould.ball(clay("#f2c14a"), x, line - 40, 34, 3.4, 3.4, 3);
        for (let petal = 0; petal < 7; petal++) mould.ball(clay(blade % 2 ? "#efe6d6" : "#d9604a"), x + Math.cos(petal * 0.898) * 6.4, line - 40 + Math.sin(petal * 0.898) * 6.4, 32, 3.7, 3.7, 1.8);
    }
};

const icePocket = (mould: Mould, across: number, down: number, seed: number, fill: () => void): void => mould.within(moved(0, 0, 16), () => {
    const rings = eased([[0, -6], [0.86, -8], [0.95, 10], [0.99, 25], [1.04, 24], [1.12, 2]], [0, 0.05, 0.03, 0.025, 0.025, 0], 3);
    const inks = ["#0f3b6c", "#174d84", "#8fd6ee", "#c4ecf8"].map(colourOf);
    mould.wear({ kind: "enamel", colour: "#ffffff" });
    mould.weave(56, rings.length, (side, ring) => {
        const [turn, [reach, up]] = [(side / 56) * whole, rings[ring]];
        const grown = reach * (1 + 0.06 * Math.sin(turn * 3 + seed) + 0.04 * Math.sin(turn * 5 + seed * 2));
        const [before, after] = [rings[Math.max(0, ring - 1)], rings[Math.min(rings.length - 1, ring + 1)]];
        const slope = (before[1] - after[1]) / ((after[0] - before[0]) * across || 1);
        mould.dye(reach < 0.86 ? blend(inks[0], inks[1], smooth(-0.6, 0.9, Math.sin(turn))) : blend(inks[2], inks[3], smooth(0.94, 1.06, reach)));
        mould.corner(Math.cos(turn) * grown * across, Math.sin(turn) * grown * down, up, Math.cos(turn) * slope, Math.sin(turn) * slope, 1);
    }, true);
    fill();
});
export const airBubbles = (mould: Mould, x: number, y: number, count: number, seed: number): void => {
    for (let bubble = 0; bubble < count; bubble++) mould.ball({ kind: "glass", colour: "#c9f0fb", glow: 0.1 }, x + 26 * (dice(bubble, seed, 1) - 0.5), y - bubble * 11, 28, 2 + 3.4 * dice(bubble, seed, 2));
};
const shoal = [[-25, 9], [21, -10], [10, 23], [-14, -20]] as const;
export const frozenFish = (mould: Mould, seed: number): void => icePocket(mould, 66, 48, seed, () => {
    for (const [swimmer, [x, y]] of shoal.slice(0, 2 + (seed % 3)).entries()) added(mould, fish([4, 0, 2, 1, 3][(seed + swimmer) % 5]), laidIn(x, y, 14 + (swimmer % 3) * 3, 1.1 + 0.5 * dice(swimmer, seed, 5), 0.06, (swimmer + seed) % 2 ? Math.PI - 0.2 : 0.2, dice(swimmer, seed, 4) * 0.5 - 0.25));
    airBubbles(mould, 48, 14, 4, seed);
});
const lost: readonly (() => readonly [thing: Mould, size: number, turn: number, roll: number, tint?: string, other?: string])[] = [
    () => [boots(0), 1.9, 0.7, 0.24, "#b5533f"],
    () => [clock(3, 130), 2.3, 0.2, 0.24, "#4f7f8f"],
    () => [cone(1), 0.7, 0, 0.3, "#e9b7ab", "#8a5b3c"],
    () => [gramophone(), 1.3, 0.5, 0.06, "#7a4a34"],
    () => [rollerSkate(), 2.8, 0.3, 0.24, "#d8a13c", "#a8473c"],
    () => [duck(), 1.3, 0.4, -0.2],
];
export const frozenFind = (mould: Mould, seed: number, kind: number): void => icePocket(mould, 52, 50, seed, () => {
    const [thing, size, turn, roll, tint, other] = lost[kind]();
    added(mould, thing, laidIn(2, kind === 5 ? 18 : 31, 22, size, 0.14, turn, roll), tint, other);
    airBubbles(mould, -32, 10, 4, seed);
});
const iceLoop = Array.from({ length: 60 }, (_, spot): Flat => {
    const turn = (spot / 60) * whole;
    const [across, down] = [Math.cos(turn), Math.sin(turn)];
    const reach = (1 + 0.035 * Math.sin(turn * 3 + 1) + 0.025 * Math.sin(turn * 5)) / (Math.abs(across) ** 3.4 + Math.abs(down) ** 3.4) ** (1 / 3.4);
    return [across * reach * 178, down * reach * 152];
});
export const iceBlock = (mould: Mould): void => {
    mould.slab({ kind: "enamel", colour: "#56b2da" }, [iceLoop], -40, 30, 26);
    mould.slab({ kind: "enamel", colour: "#2f7fb8" }, [iceLoop.map(([x, y]): Flat => [x * 0.86, y * 0.84])], -14, 6, 4);
    added(mould, leapingKnight(), laidIn(-14, 78, -4, 3, 0.06, 0, -0.2));
    for (const [from, to] of [[[-140, -70], [-70, -132]], [[-118, -44], [-88, -74]], [[96, 118], [150, 60]]] as const) mould.tube({ kind: "glass", colour: "#d6f3fc", glow: 0.1 }, [[...from, 34], [...to, 34]], (share) => 4 * Math.sin(Math.PI * (0.08 + share * 0.84)), 7);
    for (let bubble = 0; bubble < 16; bubble++) mould.ball({ kind: "glass", colour: "#c9f0fb", glow: 0.08 }, 300 * (dice(bubble, 1, 61) - 0.5), 230 * (dice(bubble, 2, 61) - 0.5), 36, 2 + 4 * dice(bubble, 3, 61));
};
export const iceGlaze = (mould: Mould): void => mould.slab({ kind: "enamel", colour: "#4fa8d8" }, [iceLoop], -10, 34, 26);
export const iceCrack = (mould: Mould, from: Vec, turn: number, long: number, seed: number, left = 2): void => {
    const spots: Vec[] = [from];
    for (let bend = 1; bend <= 4; bend++) spots.push([from[0] + (Math.cos(turn) * long * bend) / 4 + 9 * (dice(bend, seed, left) - 0.5), from[1] + (Math.sin(turn) * long * bend) / 4 + 9 * (dice(bend, seed, left + 4) - 0.5), from[2]]);
    mould.tube({ kind: "glass", colour: "#d6f3fc", glow: 0.12 }, spots, (share) => (left * 0.8 + 0.7) * (1 - share * 0.8), 6);
    if (left) for (const [spot, way] of [[2, 0.8], [3, -0.7]] as const) iceCrack(mould, spots[spot], turn + way * (0.7 + 0.6 * dice(spot, seed, left)), long * 0.56, seed, left - 1);
};

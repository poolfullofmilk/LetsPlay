import { clamp } from "../Geometry.ts";
import type { Place, Sky } from "./Front.ts";
import { splined, toned } from "./Front.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { reef } from "./LagoonLand.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Frame, Kind, Skin, Vec } from "./Mould.ts";
import { eased, lumps, Mould, moved, placed, sized, spun } from "./Mould.ts";
import { formed, luck, petalled, whole } from "./Props.ts";
import type { Box, Wanted } from "./Toys.ts";
import { drawToy } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;
type Shape = (variant: number) => Mould;
export type Tone = (x: number, row: number, noise: number) => Vec;
export type Sun = readonly [px: number, row: number, reach: number];
export interface Block {
    x: number;
    y: number;
    width: number;
    height: number;
}

const own: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
const second: Skin = { kind: "clay", colour: "#ffffff", tint: 2 };

export const woven = (mould: Mould, skin: Skin, spots: readonly (readonly Vec[])[], toneOf: (spot: Vec, column: number, row: number) => Vec, closed = false, shy = -9): void => {
    const [columns, rows] = [spots[0].length, spots.length];
    mould.wear(skin);
    mould.weave(columns, rows, (column, row) => {
        const spot = spots[row][column];
        const beside = (step: number) => spots[row][closed ? (column + step + columns) % columns : clamp(column + step, 0, columns - 1)];
        const [west, east, over, under] = [beside(-1), beside(1), spots[Math.max(0, row - 1)][column], spots[Math.min(rows - 1, row + 1)][column]];
        const [ax, ay, az, bx, by, bz] = [east[0] - west[0], east[1] - west[1], east[2] - west[2], under[0] - over[0], under[1] - over[1], under[2] - over[2]];
        mould.dye(toneOf(spot, column, row));
        const [outX, outY, outZ] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
        const [viewX, viewY] = [960 - spot[0], 2600 - spot[1]];
        const lack = Math.max(0, (shy * Math.hypot(outX, outY, outZ)) / Math.hypot(viewX, viewY) - (outX * viewX + outY * viewY) / (viewX ** 2 + viewY ** 2));
        mould.corner(...spot, outX + viewX * lack, outY + viewY * lack, outZ);
    }, closed);
};

export const netted = (x: number, y: number, seed: number): number => Math.max(0, 1 - Math.min(Math.abs(lumps(x, y, seed)), Math.abs(lumps(x * 1.6 + 4, y * 1.6, seed + 6))) * 11);
export const hazed = ({ front: { air: { haze, reach } } }: Place, tone: Vec, away: number, share = 1): Vec => (away > 0 ? blend(tone, colourOf(haze), share * (1 - Math.exp(-away / reach))) : tone);

const waterAt = ({ bands, sun: glow }: Sky, horizon: number, [sunX, sunY, reach]: Sun, px: number, row: number): Vec => {
    const at = clamp((row / horizon) * (bands.length - 1), 0, bands.length - 1.001);
    const band = blend(colourOf(bands[Math.floor(at)]), colourOf(bands[Math.floor(at) + 1]), at % 1);
    return glow ? blend(band, colourOf(glow[1]), glow[2] * Math.exp(-Math.hypot(px - sunX, row - sunY) / ((190 * reach) / 58))) : band;
};
export const lid = ({ front: { air, eye, foot, high, horizon }, toys: { loose } }: Place, row: number, sun: Sun, toneOf: (x: number, away: number, dent: number) => Vec, { wave = 16, reach = 1700, glow = 0.26, dentAt = (x, away) => lumps(x / 170, away / 120, 5) }: { wave?: number; reach?: number; glow?: number; dentAt?: (x: number, away: number) => number } = {}): void => {
    const [columns, rows] = [145, 46];
    const spots = Array.from({ length: rows }, (_, line) => {
        const away = (line / (rows - 1)) ** 2.3 * 9000 - 420;
        const grown = (2600 + away) / 2600;
        return Array.from({ length: columns }, (_, column): Vec => {
            const x = 960 + (column / (columns - 1) - 0.5) * 2160 * grown;
            return [x, -away, foot - row + wave * dentAt(x, away) * smooth(6000, 1500, away)];
        });
    });
    woven(loose, { kind: "glow", colour: "#ffffff", glow }, spots, ([x, y, z]) => {
        const grown = (2600 - y) / 2600;
        const far = smooth(4600, 8300, -y);
        loose.wear({ kind: "glow", colour: "#ffffff", glow: glow + (0.8 - glow) * far });
        const tone = blend(waterAt(air, horizon, sun, 960 + (x - 960) / grown, eye + (high - z) / grown), toneOf(x, -y, (z - foot + row) / (wave || 1)), Math.exp(-Math.max(0, -y) / reach) * smooth(4600, 1400, -y));
        return blend(tone, [0, 0, 0], 1 - (1 + 1.946 * far) ** -0.4545);
    });
    const grown = (2600 + 8570) / 2600;
    const first = eye + (high - foot + row) / grown - 5;
    loose.wear({ kind: "glow", colour: "#ffffff", glow: 0.8 });
    loose.weave(65, 30, (column, line) => {
        const [px, atRow] = [960 + (column / 64 - 0.5) * 2160, first + (line / 29) * (860 - first)];
        const [red, green, blue] = waterAt(air, horizon, sun, px, atRow);
        loose.dye([red * 0.612, green * 0.612, blue * 0.612]);
        loose.corner(960 + (px - 960) * grown, -8570, high - (atRow - eye) * grown, 0, 0.16, -1);
    });
};

export const cliff = (place: Place, path: readonly Flat[], { top = 1300, low = -60, tones, seed = 1, rough = 80, ledge = 60, band = 96, glow }: { top?: number; low?: number; tones: readonly string[]; seed?: number; rough?: number; ledge?: number; band?: number; glow?: number }): void => {
    const way = splined(path.map(([px, away]): Vec => [place.on(px, 0, away).x, -away, 0]), Math.ceil(84 / (path.length - 1)));
    const shades = tones.map(colourOf);
    const far = way.reduce<number[]>((sums, [x, y], step) => [...sums, step ? sums[step - 1] + Math.hypot(x - way[step - 1][0], y - way[step - 1][1]) : 0], []);
    const layerOf = (long: number, z: number): number => z / band + 0.9 * lumps(long / 420, z / 500, seed) + 40;
    const shelfOf = (layer: number): number => {
        const at = Math.floor(layer);
        return luck(at, seed) + (luck(at + 1, seed) - luck(at, seed)) * smooth(0.72, 1, layer - at) - 0.5;
    };
    const rows = 46;
    const spots = Array.from({ length: rows }, (_, row) => way.map(([x, y], step): Vec => {
        const [from, to] = [way[Math.max(0, step - 1)], way[Math.min(way.length - 1, step + 1)]];
        const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
        const [outX, outY] = [-(to[1] - from[1]) / long, (to[0] - from[0]) / long];
        const side = outX * (960 - x) + outY * (2600 - y) > 0 ? 1 : -1;
        const z = top + (low - top) * (row / (rows - 1));
        const out = side * (rough * (lumps(far[step] / 260, z / 300, seed) + 0.6 * lumps(far[step] / 90, z / 120, seed + 3)) + ledge * shelfOf(layerOf(far[step], z)));
        return [x + outX * out, y + outY * out, z];
    }));
    const isRight = way[way.length - 1][0] > way[0][0];
    woven(place.toys.loose, { kind: "stone", colour: "#ffffff", glow }, isRight ? spots : spots.map((line) => line.toReversed()), ([, y, z], column) => {
        const step = isRight ? column : way.length - 1 - column;
        const layer = layerOf(far[step], z);
        const tone = blend(shades[Math.floor(layer) % shades.length], shades[Math.floor(layer + 1) % shades.length], smooth(0.7, 1, layer % 1));
        return hazed(place, blend(tone, [0, 0, 0], 0.22 * smooth(0.1, -0.5, shelfOf(layer))), -y);
    }, false, 0.34);
};

export const pillar = ({ toys: { loose }, front: { foot } }: Place, { x, y, width, height }: Block, toneOf: Tone, { kind = "stone", deep = 0.42, round = 20, rough = 1, square = 0.8, seed = x, flare = 0, uneven = 0.035, end: tip = 0, layer = 0, notch = 0.07, sunk = 50, along, glow }: { sunk?: number; kind?: Kind; deep?: number; round?: number; rough?: number; square?: number; seed?: number; flare?: number; uneven?: number; end?: number; layer?: number; notch?: number; along?: 0 | 1 | 2; glow?: number }): void => {
    const isHung = y <= 0;
    const [end, way] = isHung ? [height, -1] : [y, 1];
    const root = isHung ? -90 : foot + sunk;
    const [cap, sides] = [7, 44];
    const body = Math.max(6, Math.ceil(Math.abs(root - end) / (layer ? 7 : 22)));
    const seams = Array.from({ length: layer ? 40 : 0 }, (_, seam) => seam).reduce<number[]>((all, seam) => [...all, all[seam] + layer * (0.62 + 0.76 * luck(seed, seam))], [end + way * layer * 0.3]);
    const seamAt = (row: number, across: number, front: number) => { const at = row + layer * 0.09 * Math.sin(across * 2.1 + front + seed + row * 0.01); const next = seams.findIndex((seam) => seam > at); return { place: next, near: layer ? Math.exp(-((Math.min(Math.abs(seams[Math.max(0, next)] - at), Math.abs(at - seams[Math.max(0, next - 1)])) / 6.5) ** 2)) : 0 }; };
    const rings = [...Array.from({ length: cap }, (_, ring) => [Math.max(0.02, Math.sin((ring / (cap - 1)) * (Math.PI / 2)) ** 0.8), end + way * round * (1 - Math.cos((ring / (cap - 1)) * (Math.PI / 2)))]), ...Array.from({ length: body }, (_, ring) => [1, end + way * (round + ((Math.abs(root - end) - round) * (ring + 1)) / body)])];
    const bent = (value: number) => Math.sign(value) * Math.abs(value) ** square;
    const spots = rings.map(([reach, row], ring) => Array.from({ length: sides }, (_, side): Vec => {
        const turn = -(side / sides) * whole;
        const [across, front] = [Math.cos(turn), Math.sin(turn)];
        const noise = lumps(across * 2.2 + seed, front * 2.2, row / 74) + 0.5 * lumps(across * 5 + seed, front * 5, row / 30);
        const seam = seamAt(row, across, front);
        const slim = 1 - notch * seam.near;
        const wide = (width / 2) * reach * slim * (1 - (layer ? 0.03 * luck(seed + 1, seam.place) : 0)) * (1 + flare * smooth(70, -60, row)) * (1 + rough * uneven * 2 * noise);
        return [x + width / 2 + bent(across) * wide, bent(front) * width * deep * reach * slim ** 2 * (1 + rough * 0.5 * noise + (layer ? 0.5 * (luck(seed + 2, seam.place) - 0.5) : 0)), foot - row + (ring < cap ? tip * noise * reach : 0)];
    }));
    woven(loose, { kind, colour: "#ffffff", along, glow }, isHung ? spots.toReversed() : spots, ([atX, atY, z]) => {
        const tone = toneOf(atX - x, foot - z, lumps(atX / 38 + seed, atY / 38, z / 38) + 0.5 * lumps(atX / 13, atY / 13 + seed, z / 13));
        return layer ? blend(tone, [0.24, 0.14, 0.24], 0.62 * seamAt(foot - z, (atX - x) / (width / 2) - 1, 0.5).near) : tone;
    }, true);
};

const overgrown = (place: Place, [x, y, z]: Vec, [wide, deep, high]: Vec, shapes: readonly Shape[], { count, size: [least, most], tints, others = tints, seed = 1, low = -0.1, tilt = 0.7, sink = 0.95 }: { count: number; size: Flat; tints: readonly string[]; others?: readonly string[]; seed?: number; low?: number; tilt?: number; sink?: number }): void => {
    for (let each = 0; each < count; each++) {
        const turn = each * 2.39996 + seed;
        const up = 1 - ((each + 0.5) / count) * (1 - low);
        const out = Math.sqrt(1 - up * up);
        const [awayX, awayY] = [Math.cos(turn) * out, Math.sin(turn) * out];
        if (awayY < -0.3) continue;
        const look = Math.floor(luck(seed + 3, each) * 97);
        const size = least + (most - least) * luck(seed, each) ** 1.4;
        const pick = (tones: readonly string[], shift: number) => place.tone(tones[(look + each * 3 + shift) % tones.length], -y);
        place.toys.copy(shapes[(look + each) % shapes.length](look), placed(moved(x + awayX * wide * sink, y + awayY * deep * sink, z + up * high * sink), spun(Math.atan2(awayY, awayX)), spun(Math.acos(up) * tilt, 1), spun(look), sized(size)), pick(tints, 0), pick(others, 1));
    }
};
export const coralHead = (place: Place, px: number, row: number, [wide, deep, high]: Vec, stone: string, shapes: readonly Shape[], { seed = 1, ...rest }: Parameters<typeof overgrown>[4]): void => {
    const { x, y, z, grown } = place.at(px, row);
    const reach: Vec = [wide * grown, deep * grown, high * grown];
    place.toys.loose.blob({ kind: "stone", colour: place.tone(stone, -y) }, x, y, z, ...reach, 0.4, seed * 3.7, 1.7, 40);
    overgrown(place, [x, y, z], reach, shapes, { seed, ...rest, size: [rest.size[0] * grown, rest.size[1] * grown] });
};

export const corals: readonly Shape[] = [0, 1, 2, 3].map((kind) => () => reef(kind, false));
export const [reefTints, reefTips] = [["#ea6f63", "#f2a13f", "#d765a8", "#46b0a0", "#f4cf5e", "#9a7fd4"], ["#ffd3bd", "#ffe9ae", "#ffc9e2", "#cdf3e2", "#fff3c6", "#ded3ff"]];
export const reefRock = (place: Place, px: number, row: number, reach: Vec, count: number, size: Flat, seed: number): void => coralHead(place, px, row, reach, seed % 2 ? "#b58aa0" : "#c69a86", [corals[0], plates, corals[1], seaFan, corals[2], anemone, corals[3]], { count, size, tints: reefTints, others: reefTips, seed, tilt: 0.55 });

export const seaFan = (variant: number): Mould =>
    model(`sea fan${variant % 2}`, (mould) => {
        const seed = variant % 2;
        const at = (x: number, z: number): Vec => [x, lumps(x / 24, z / 24, seed + 2) * 10, z];
        const grow = (x: number, z: number, turn: number, long: number, order: number) => {
            const to: Flat = [x + Math.sin(turn) * long, z + Math.cos(turn) * long];
            mould.tube(order > 3 ? second : own, order > 3 ? [at(x, z), at(...to)] : [at(x, z), at(x + (to[0] - x) * 0.5 + Math.cos(turn) * 1.6, z + (to[1] - z) * 0.5), at(...to)], (share) => 2.9 - order * 0.45 - share * 0.35, order > 3 ? 4 : 6);
            if (order > 4) return;
            for (const side of order % 2 ? [-1, 1] : [-1, 0.1, 1]) grow(...to, turn * 0.86 + side * (0.42 + 0.16 * luck(seed + order, Math.round(x + z + side * 3))), long * (0.7 + 0.16 * luck(seed, Math.round(x * 3 + z + side))), order + 1);
        };
        grow(0, -5, (seed - 0.5) * 0.16, 21, 0);
    });

export const plates = (variant: number): Mould =>
    model(`sea plates${variant % 3}`, (mould) => {
        const profile = [[0, 2], [0.45, 2.4], [0.84, 4], [0.98, 5], [1.02, 3.6], [0.9, 0.8], [0.5, -2.6], [0.16, -7]] as const;
        const dish = (x: number, y: number, z: number, reach: number, seed: number) => mould.weave(44, profile.length, (side, ring) => {
            const turn = (side / 44) * whole;
            const [out, up] = profile[ring];
            const [before, after] = [profile[Math.max(0, ring - 1)], profile[Math.min(profile.length - 1, ring + 1)]];
            const far = reach * out * (1 + 0.13 * Math.sin(turn * 3 + seed) + 0.06 * Math.sin(turn * 7 + seed * 2));
            const [slopeOut, slopeUp] = [(before[1] - after[1]) / reach, after[0] - before[0]];
            mould.wear(ring === 4 ? second : own);
            mould.corner(x + Math.cos(turn) * far, y + Math.sin(turn) * far, z + (up * reach) / 26 + out * out * 2.4 * Math.sin(turn * 4 + seed), Math.cos(turn) * slopeOut, Math.sin(turn) * slopeOut, slopeUp);
        }, true);
        const floors: readonly (readonly [number, number, number, number])[] = [[[0, 0, 30, 36], [16, 10, 16, 20]], [[-4, 0, 40, 24], [8, 4, 26, 30], [-10, 8, 12, 26]], [[0, 0, 22, 32], [-22, 8, 32, 19], [24, 6, 12, 19]]][variant % 3] as [number, number, number, number][];
        for (const [place, [x, y, z, reach]] of floors.entries()) {
            dish(x, y, z, reach, variant * 2 + place * 1.7);
            mould.post(own, x * 0.6, y * 0.6, -6, 5 + reach * 0.08, z + 4, 2, 4 + reach * 0.14);
        }
    });

export const anemone = (variant: number): Mould =>
    model(`sea anemone${variant % 3}`, (mould) => {
        const seed = variant % 3;
        mould.lathe(second, 0, 0, -4, eased([[0, 0], [13, 0], [11, 9], [15, 15], [0, 14]], [0, 2, 3, 3, 0]), 26);
        for (let arm = 0; arm < 44; arm++) {
            const ring = arm % 3;
            const turn = arm * 2.39996 + seed;
            const [from, out, up] = [4 + ring * 4, 9 + ring * 7 + 4 * luck(seed, arm), 31 - ring * 7 + 6 * luck(seed + 1, arm)];
            const swirl = turn + 0.35 + 0.3 * luck(seed + 2, arm);
            const tip: Vec = [Math.cos(swirl) * out, Math.sin(swirl) * out, up];
            mould.tube(own, curve([Math.cos(turn) * from, Math.sin(turn) * from, 8], [Math.cos(turn) * out * 0.9, Math.sin(turn) * out * 0.9, up * 0.62], tip, 5), (share) => 2.3 - share * 0.7, 6);
            mould.ball(second, ...tip, 2.4, 2.4, 2.4);
        }
    });

export const clam = (): Mould =>
    model("sea clam", (mould) => {
        const lipOf = (across: number, side: number, out = 1): Vec => {
            const turn = (across - 0.5) * 2.7;
            const wave = Math.sin(across * whole * 2.5 + (side > 0 ? 0 : Math.PI));
            return [Math.sin(turn) * 46, side * (11 + 5 * Math.cos(turn)) * out - wave * 4, 14 + 24 * Math.cos(turn * 0.8) + 3 * wave * side];
        };
        for (const side of [-1, 1]) {
            formed(mould, "stone", 61, 13, (across, down) => {
                const [x, y, z] = lipOf(side > 0 ? across : 1 - across, side);
                const rib = 1 + 0.06 * Math.sin(across * whole * 5);
                const belly = Math.sin(Math.min(1, down * 1.1) * Math.PI * 0.62);
                return [x * (1 - down ** 2 * 0.62) * rib, y + side * belly * 13 * rib, z * (1 - down) - 7 * down];
            }, (across, down) => blend(colourOf("#f1e2c6"), colourOf(Math.sin(across * whole * 5) > 0.2 ? "#d8b98c" : "#e7d0a6"), 0.4 + 0.6 * down), false);
            mould.tube(own, Array.from({ length: 41 }, (_, step) => { const [x, y, z] = lipOf(step / 40, side, 0.72); return [x * 0.97, y, z - 1]; }), 4.6, 10);
            mould.tube(second, Array.from({ length: 41 }, (_, step) => { const [x, y, z] = lipOf(step / 40, side, 0.3); return [x * 0.9, y * 0.9, z - 2.4]; }), 4.2, 8);
        }
        mould.ball({ kind: "enamel", colour: "#fbf3ea" }, 2, 6, 34, 8.4);
    });

export const tubeWorms = (variant: number): Mould =>
    model(`sea worms${variant % 3}`, (mould) => {
        const seed = variant % 3;
        for (let worm = 0; worm < 9; worm++) {
            const [turn, out, high] = [worm * 2.4 + seed, 3 + worm * 1.7, 20 + 30 * luck(seed, worm)];
            const [x, y] = [Math.cos(turn) * out, Math.sin(turn) * out * 0.8];
            const tip: Vec = [x * 1.7 + 3 * luck(seed + 1, worm), y * 1.5, high];
            mould.tube({ kind: "clay", colour: worm % 3 ? "#efe6d4" : "#dcd3c6" }, curve([x, y, -5], [x * 1.1, y, high * 0.6], tip, 6), (share) => 2.5 + share * 0.7, 9);
            mould.within(moved(...tip), () => {
                mould.lathe(own, 0, 0, -1, eased([[0, 0], [2.4, 0], [3.8, 5], [2.6, 12], [0, 15]], [0, 0.6, 2, 2, 0.6]), 12);
                petalled(mould, second, 6, 2.6, 6, 1.4, 1.6, 6.4, 0.24, worm);
            });
        }
        for (let stone = 0; stone < 4; stone++) mould.blob({ kind: "stone", colour: "#54505e" }, Math.cos(stone * 1.7) * 13, Math.sin(stone * 1.7) * 10, -1, 9, 7, 5, 0.4, stone + seed, 1.5, 12);
    });

const frond = (mould: Mould, skin: Skin, [x, y, z]: Vec, turn: number, long: number, wide: number, seed: number): void =>
    mould.within(placed(moved(x, y, z), spun(turn, 1)), () => mould.sheet(skin, 5, 10, (across, down) => [(across - 0.5) * wide * Math.sin(Math.min(1, down * 1.12 + 0.09) * Math.PI) ** 0.62, 4 * Math.sin(down * 7 + seed + across * 2) + 3 * Math.abs(across - 0.5), -down * long]));
export const kelp = (variant: number): Mould =>
    model(`sea kelp${variant % 4}`, (mould) => {
        const seed = variant % 4;
        for (let stalk = 0; stalk < 3; stalk++) {
            const [home, high] = [(stalk - 1) * 17 + 6 * luck(seed, stalk), 210 + 110 * luck(seed + 1, stalk)];
            const at = (share: number): Vec => [home + 17 * Math.sin(share * 3.4 + seed + stalk) * share, (stalk % 2) * 9 - 4, high * share - 6];
            mould.tube({ kind: "foliage", colour: "#d6dda8", tint: 1 }, Array.from({ length: 13 }, (_, step) => at(step / 12)), (share) => 3.4 - share * 1.6, 7);
            for (let leaf = 0; leaf < 13; leaf++) {
                const share = 0.1 + (leaf / 13) * 0.9;
                const side = leaf % 2 ? 1 : -1;
                const [x, y, z] = at(share);
                frond(mould, { kind: "foliage", colour: leaf % 3 ? "#ffffff" : "#e2efc0", tint: 1 }, [x, y + 2, z], side * (1.9 + 0.5 * luck(seed + stalk, leaf)), 44 - share * 12, 15, leaf + seed);
                if (leaf % 2) mould.ball({ kind: "clay", colour: "#f2e6a0", tint: 1 }, x + side * 5, y + 3, z + 2, 3.4, 3.2, 4.4);
            }
        }
    });
export const seaGrass = (variant: number): Mould =>
    model(`sea grass${variant % 4}`, (mould) => {
        const seed = variant % 4;
        for (let leaf = 0; leaf < 13; leaf++) {
            const [x, y, lean, high] = [(luck(seed, leaf) - 0.5) * 17, (luck(seed + 1, leaf) - 0.5) * 12, (leaf / 12 - 0.5) * 52 + (luck(seed + 2, leaf) - 0.5) * 16, 30 + 40 * luck(seed + 3, leaf)];
            mould.sheet({ kind: "foliage", colour: leaf % 3 ? "#ffffff" : "#dff0b4", tint: 1 }, 3, 11, (across, down) => [x + lean * (1 - down) ** 1.7 + 3 * Math.sin((1 - down) * 5 + leaf) + (across - 0.5) * 6.4 * Math.sin((0.04 + 0.86 * down) * Math.PI), y + 1.6 * Math.abs(across - 0.5), high * (1 - down) - 5]);
        }
    });
export const mussels = (variant: number): Mould =>
    model(`sea mussels${variant % 3}`, (mould) => {
        for (let each = 0; each < 9; each++) {
            const [turn, out] = [each * 2.4 + variant, 5.2 * Math.sqrt(each)];
            mould.within(placed(moved(Math.cos(turn) * out, Math.sin(turn) * out, 2), spun(turn + 0.9 * (luck(variant, each) - 0.5)), spun(-0.5, 1)), () => {
                mould.ball({ kind: "enamel", colour: ["#4d5a7c", "#3e4a68", "#66759a"][each % 3] }, 0, 0, 0, 8.6, 5, 4.2);
                mould.ball({ kind: "enamel", colour: "#c3cbe0" }, -5, 0, 1.6, 3.4, 2.8, 2);
            });
        }
    });

export const skinAt = (shape: Swimmer["shape"], thick: number, x: number, y: number): number => {
    const [, top, low] = splined(shape, 8).reduce((best, spot) => (Math.abs(spot[0] - x) < Math.abs(best[0] - x) ? spot : best));
    const half = (low - top) / 2;
    return Math.sqrt(Math.max(0, 1 - ((y - (top + low) / 2) / half) ** 2)) * thick * ((half * 2) / Math.max(...shape.map(([, over, under]) => under - over))) ** 0.8;
};
export interface Swimmer {
    key: string;
    shape: readonly (readonly [x: number, top: number, low: number])[];
    thick: number;
    tone: (x: number, y: number, up: number) => Vec;
    fins?: readonly (readonly [colour: string, loop: readonly Flat[]])[];
    tail?: readonly [colour: string, x: number, y: number, loop: readonly Flat[]];
    arm?: readonly [colour: string, x: number, y: number, loop: readonly Flat[]];
    eye?: readonly [x: number, y: number, reach: number, tone?: string];
    more?: (mould: Mould) => void;
    kind?: Kind;
}
interface Parts {
    body: Wanted;
    tail?: Wanted;
    arm?: Wanted;
}
const ringed = (loop: readonly Flat[]): Flat[] => {
    const steps = 6;
    const round = splined([...loop, loop[0], loop[1], loop[2]].map(([x, y]): Vec => [x, y, 0]), steps);
    return round.slice(steps, steps * (loop.length + 1)).map(([x, y]): Flat => [x, y]);
};
const finned = (mould: Mould, colour: string, loop: readonly Flat[], [rootX, rootY]: Flat, high: number): void => {
    mould.slab({ kind: "enamel", colour }, [ringed(loop)], -high / 2, high, high * 0.46);
    const reach = Math.max(...loop.map(([x, y]) => Math.hypot(x - rootX, y - rootY)));
    for (const [x, y] of loop) if (Math.hypot(x - rootX, y - rootY) > reach * 0.55) mould.tube({ kind: "clay", colour }, [[rootX + (x - rootX) * 0.3, rootY + (y - rootY) * 0.3, high * 0.44], [rootX + (x - rootX) * 0.82, rootY + (y - rootY) * 0.82, high * 0.36]], (share) => high * 0.2 * (1 - share * 0.5), 5);
};
const boxOf = (spots: readonly Flat[], facing: number): Box => {
    const [xs, ys] = [spots.map(([x]) => x * facing), spots.map(([, y]) => y)];
    const [left, right, top, low] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return [right - left + 16, low - top + 16, -(top + low) / 2, (left + right) / 2];
};
const reachedBy = (lay: (mould: Mould) => void): Flat[] => {
    const trial = new Mould();
    lay(trial);
    return Array.from({ length: trial.corners }, (_, at): Flat => [trial.floats[at * 6], trial.floats[at * 6 + 1]]);
};
const known = new Map<string, Parts>();
const partsOf = (look: Swimmer, facing: 1 | -1): Parts => {
    const name = `${look.key} ${facing}`;
    const had = known.get(name);
    if (had) return had;
    const { shape, thick, tone, fins = [], tail, arm, eye, more, kind = "enamel" } = look;
    const faced = (part: string, spots: readonly Flat[], lay: (mould: Mould) => void): Wanted => ({ key: `${name} ${part}`, box: boxOf(spots, facing), floats: true, build: (toys) => toys.facing(0, 0, 0, () => toys.loose.within(sized(facing, 1, 1), () => lay(toys.loose))) });
    const high = Math.max(...shape.map(([, top, low]) => low - top));
    const body = faced("body", [...shape.flatMap(([x, top, low]): Flat[] => [[x, top], [x, low]]), ...fins.flatMap(([, loop]) => loop), ...(more ? reachedBy(more) : [])], (mould) => {
        for (const [colour, loop] of fins) finned(mould, colour, loop, [loop.reduce((sum, [x]) => sum + x, 0) / loop.length, 0], thick * 0.3);
        const line = splined(shape, 8);
        const [columns, rows] = [30, line.length];
        const spotOf = (column: number, row: number): Vec => {
            const [x, top, low] = line[clamp(row, 0, rows - 1)];
            const turn = (column / columns) * whole;
            const half = Math.max(0.01, (low - top) / 2);
            return [x, (top + low) / 2 + Math.sin(turn) * half, Math.cos(turn) * thick * ((half * 2) / high) ** 0.8];
        };
        woven(mould, { kind, colour: "#ffffff" }, Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column) => spotOf(column, row))), ([x, y], column) => tone(x, y, Math.sin((column / columns) * whole)), true);
        if (eye) {
            const [x, y, round, colour = "#ffffff"] = eye;
            const z = skinAt(shape, thick, x, y);
            mould.ball({ kind: "enamel", colour }, x, y, z - round * 0.2, round, round, round * 0.62);
            mould.ball({ kind: "enamel", colour: "#2a2733" }, x + round * 0.22, y + round * 0.04, z + round * 0.12, round * 0.6, round * 0.6, round * 0.42);
            mould.ball({ kind: "enamel", colour: "#ffffff" }, x + round * 0.02, y - round * 0.24, z + round * 0.5, round * 0.2, round * 0.2, round * 0.12);
        }
        more?.(mould);
    });
    const finOf = (part: string, [colour, , , loop]: NonNullable<Swimmer["tail"]>): Wanted => faced(part, loop, (mould) => finned(mould, colour, loop, [0, 0], thick * 0.26));
    const parts: Parts = { body, tail: tail && finOf("tail", tail), arm: arm && finOf("arm", arm) };
    known.set(name, parts);
    return parts;
};
export const swimToys = (look: Swimmer): Wanted[] => ([1, -1] as const).flatMap((facing) => { const { body, tail, arm } = partsOf(look, facing); return [body, tail, arm].filter((part) => part !== undefined); });
export const limb = (context: Paint, wanted: Wanted, x: number, y: number, { turn = 0, wide = 1, tall = 1, lean = 0, sway = 0 }: { turn?: number; wide?: number; tall?: number; lean?: number; sway?: number } = {}): boolean => {
    context.save();
    context.translate(x, y);
    if (turn) context.rotate(turn);
    context.transform(wide, lean, sway, tall, 0, 0);
    const isDrawn = drawToy(context, wanted.key, 0, 0, wanted.box, wanted.build, { floats: true, steady: true });
    context.restore();
    return isDrawn;
};
export const swim = (context: Paint, look: Swimmer, x: number, y: number, { side = 1, turn = 0, beat = 0, size = 1, squeeze = 1 }: { side?: number; turn?: number; beat?: number; size?: number; squeeze?: number }): boolean => {
    const facing = side < 0 ? -1 : 1;
    const { body, tail, arm } = partsOf(look, facing);
    context.save();
    context.translate(x, y);
    if (turn) context.rotate(turn);
    context.scale(size * squeeze, size);
    const isTailed = !tail || limb(context, tail, look.tail![1] * facing, look.tail![2], { wide: 0.8 + 0.2 * Math.cos(beat), lean: 0.2 * Math.sin(beat) * facing });
    const isBodied = limb(context, body, 0, 0);
    const isArmed = !arm || limb(context, arm, look.arm![1] * facing, look.arm![2], { turn: facing * (0.1 + 0.34 * Math.sin(beat * 0.7)) });
    context.restore();
    return isTailed && isBodied && isArmed;
};

export const behind = (place: Place, away: number, shape: () => void): void => {
    const { front: { high }, toys } = place;
    const grown = (2600 + away) / 2600;
    toys.loose.within(placed(moved(960 - 960 * grown, -away, high - high * grown), sized(grown)), shape);
};
export const loaf = ({ toys: { loose }, front: { foot } }: Place, { x, y, width, height }: Block, toneOf: Tone, { kind = "stone", deep = 90, away = 0, rough = 1, square = 0.34, seed = x, sag = 0 }: { kind?: Kind; deep?: number; away?: number; rough?: number; square?: number; seed?: number; sag?: number }): void => {
    const [columns, rows] = [Math.max(30, Math.ceil(width / 7)), 15];
    const bent = (value: number) => Math.sign(value) * Math.abs(value) ** square;
    const spots = Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column): Vec => {
        const [turn, lift] = [-(column / columns) * whole, (0.5 - row / (rows - 1)) * Math.PI];
        const reach = row % (rows - 1) ? Math.cos(lift) ** square : 0;
        const [across, front, up] = [bent(Math.cos(turn)), bent(Math.sin(turn)), bent(Math.sin(lift))];
        const noise = rough * reach ** 3 * (lumps(across * (width / 90) + seed, front * 1.6, up * 1.3) + 0.6 * lumps(across * (width / 34) + seed, front * 3, up * (height / 40)));
        return [x + width / 2 + across * reach * (width / 2) * (1 + 0.012 * noise), front * reach * deep * (1 + 0.66 * Math.min(1, height / deep) * noise) - away, foot - y - height / 2 + up * (height / 2) * (1 + 0.16 * noise) - sag * (1 - across * across)];
    }));
    woven(loose, { kind, colour: "#ffffff" }, spots, ([atX, atY, z]) => toneOf(atX - x, foot - z, lumps(atX / 34 + seed, atY / 34, z / 30) + 0.5 * lumps(atX / 12, atY / 12 + seed, z / 12)), true);
};
export const shine = ({ toys }: Place, [x, y, z]: Vec, reach: number, colour: string, power: number): void => {
    const { frame } = toys.loose;
    toys.light([frame[0] * x + frame[1] * y + frame[2] * z + frame[3], frame[4] * x + frame[5] * y + frame[6] * z + frame[7], frame[8] * x + frame[9] * y + frame[10] * z + frame[11]], reach * Math.hypot(frame[0], frame[4], frame[8]), colour, power);
};
export const mixOf = (tones: readonly string[]): Tone => {
    const shades = tones.map(colourOf);
    return (_x, row, noise) => {
        const at = clamp((0.5 + noise * 0.9) * (shades.length - 1), 0, shades.length - 1.001);
        const tone = blend(shades[Math.floor(at)], shades[Math.floor(at) + 1], at % 1);
        return blend(tone, [0.1, 0.12, 0.3], 0.3 * smooth(700, 1040, row));
    };
};
export const faded = (place: Place, away: number, tone: Tone): Tone => (...at) => hazed(place, tone(...at), away);
export const glints = (place: Place, light: string, seed: number, strength = 0.8) => (colour: string) => (x: number, away: number): string => toned(colour, light, netted(x / 130, away / 96, seed) * strength * smooth(2200, 300, away) * place.front.mood.exposure!);
export const hollow = (place: Place, { x, y, width, height }: Block, tone: Tone, inside: string, lamp: string, power = 1.5): void => {
    loaf(place, { x, y: y + height, width, height: 1100 - y - height }, tone, { deep: 74, seed: x + 3 });
    const [dark, lit] = [colourOf(inside), colourOf(lamp)];
    loaf(place, { x: x + 8, y: y - 16, width: width - 16, height: height + 34 }, (atX, row, noise) => blend(blend(tone(atX, row, noise), dark, 0.62), lit, 0.5 * Math.max(0, 1 - Math.hypot(atX / width - 0.49, (row - y - height * 0.8) / width) * 2.1)), { deep: 36, away: 104, square: 0.4, rough: 1.5, seed: x + 5 });
    shine(place, [x + width / 2, -10, place.front.foot - y - height + 44], 250, lamp, power);
    for (const side of [-1, 1]) for (const [place2, away, sunk] of [[0.44, 62, 13], [0.35, 84, 4]] as const) place.toys.copy(seaGrass(place2 > 0.4 ? 1 : 2), placed(moved(x + width * (0.5 + side * place2), -away, place.front.foot - y - height - sunk), sized(0.62)), "#7fae72");
};
export const dressed = (place: Place, { x, y, width, height }: Block, shapes: readonly Shape[], { count, size: [least, most], tints, others = tints, seed = 1, tilt = 1.15, from = 0.04 }: { count: number; size: Flat; tints: readonly string[]; others?: readonly string[]; seed?: number; tilt?: number; from?: number }): void => {
    const [top, low] = [Math.max(76, y), Math.min(place.front.foot - 6, y + height)];
    for (let each = 0; each < count; each++) {
        const share = (each + 0.5) / count;
        const across = (((each * 0.618 + luck(seed, 90)) % 1) - 0.5) * 1.5;
        const [row, size] = [top + (low - top) * (from + (0.96 - from) * share), least + (most - least) * (0.4 * luck(seed, each) + 0.6 * share ** 1.5)];
        const look = Math.floor(luck(seed + 2, each) * 40);
        const reach = width / 2 - size * 14;
        const front = width * 0.42 * Math.sqrt(1 - Math.min(0.95, Math.abs(across)) ** 2);
        place.toys.copy(shapes[(look + each) % shapes.length](look), placed(moved(x + width / 2 + across * reach, front * 0.94, place.front.foot - row), spun(Math.PI / 2 - across * 0.7), spun(tilt, 1), spun(look), sized(size)), tints[(look + each) % tints.length], others[(look + each * 2 + 1) % others.length]);
    }
};
export const beside = (place: Place, mould: Mould, px: number, row: number, frame: Frame, size: number, tint = "#ffffff", other = tint): void => {
    const { x, y, z, grown } = place.at(px, row);
    place.toys.copy(mould, placed(moved(x, y, z), sized(size * grown), frame), place.tone(tint, -y), place.tone(other, -y));
};
export const crested = (place: Place, crest: readonly Flat[], away: number, colour: string, shapes: readonly Shape[], { count, size: [least, most], tints, others = tints, deep = 120, seed = 1, ...rest }: { count: number; size: Flat; tints: readonly string[]; others?: readonly string[]; deep?: number; seed?: number; soft?: number; rough?: number; glow?: number }): void => {
    place.range(crest, away, { colour, ...rest });
    for (let each = 0; each < count; each++) {
        const px = -20 + (1960 * (each + 0.9 * luck(seed, each))) / count;
        const next = Math.max(1, crest.findIndex(([at]) => at >= px));
        const [[fromX, fromRow], [toX, toRow]] = [crest[next - 1], crest[next]];
        const row = fromRow + ((toRow - fromRow) * (px - fromX)) / (toX - fromX) + 9 + deep * luck(seed + 1, each) ** 1.7;
        const look = Math.floor(luck(seed + 2, each) * 60) + each;
        place.put(shapes[look % shapes.length](look), px, row, { size: least + (most - least) * luck(seed + 3, each), turn: look, tint: tints[look % tints.length], other: others[(look + 1) % others.length], z: -4 });
    }
};

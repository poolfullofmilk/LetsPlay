import { both, clay, egg, eyes, limb, pupil, sculpt, sides } from "./Clay.ts";
import type { Place } from "./Front.ts";
import { splined } from "./Front.ts";
import { colourOf } from "./Isle.ts";
import * as models from "./Models.ts";
import { model, skirt } from "./Models.ts";
import type { Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { ringOf, steel } from "./Outdoors.ts";
import { plank, whole } from "./Props.ts";

const cream: Skin = { kind: "painted", colour: "#f6ecd9" };
export const jetty = (place: Place, px: number, from: number, to: number, wide: number): void => {
    const { loose } = place.toys;
    const [start, end] = [place.at(px, from), place.at(px, to)];
    const long = end.y - start.y;
    const count = Math.round(long / 30);
    for (let board = 0; board < count; board++) loose.within(placed(moved(start.x + ((end.x - start.x) * board) / count, start.y + (board + 0.5) * (long / count), 15), spun(Math.sin(board * 7.1) * 0.03)), () => loose.box({ kind: "wood", colour: ["#b98b5a", "#c79a68", "#ab7d4e", "#c09160"][(board * 7) % 4] }, 0, 0, 0, wide * (1 + 0.03 * Math.sin(board * 5)), long / count - 3, 7, 2));
    for (const share of [0.12, 0.5, 0.97]) for (const side of [-1, 1]) loose.post({ kind: "wood", colour: "#8a6443" }, start.x + (end.x - start.x) * share + side * wide * 0.47, start.y + long * share, -30, 9, 78 + 10 * Math.sin(share * 9 + side), 3);
};
export const divingTower = (place: Place, px: number, row: number, wide: number, deep: number, levels: readonly number[], shape: (x: number, y: number, z: number) => void): void => {
    const { x, y, z, grown } = place.at(px, row);
    const { loose } = place.toys;
    const [halfWide, halfDeep, top] = [(wide / 2) * grown, deep / 2, levels[levels.length - 1] * grown];
    for (const sideX of [-1, 1]) for (const sideY of [-1, 1]) loose.post(cream, x + sideX * halfWide, y + sideY * halfDeep, z - 4, 7, top + 66, 2);
    for (const level of levels) {
        loose.box(plank, x, y, z + level * grown, halfWide * 2 + 26, deep + 26, 9, 3);
        for (const rail of [30, 56]) loose.tube({ kind: "painted", colour: "#e5604c" }, [[x - halfWide, y + halfDeep, z + level * grown + rail], [x - halfWide, y - halfDeep, z + level * grown + rail], [x + halfWide, y - halfDeep, z + level * grown + rail]], 3.4, 8);
    }
    for (const side of [-1, 1]) loose.tube(steel, [[x - halfWide - 22 + side * 11, y + halfDeep, z], [x - halfWide - 22 + side * 11, y + halfDeep, z + top + 50]], 3, 8);
    for (let rung = 0; rung < top / 20; rung++) loose.tube(steel, [[x - halfWide - 33, y + halfDeep, z + 12 + rung * 20], [x - halfWide - 11, y + halfDeep, z + 12 + rung * 20]], 2.2, 6);
    shape(x, y, z + top);
};
export const flume = (mould: Mould, skin: Skin, way: readonly Vec[], reach: number): void => {
    const half = 8;
    const profile = [...Array.from({ length: half * 2 + 1 }, (_, at): readonly [turn: number, far: number, out: number] => [((at - half) / half) * 1.75, reach, -1]), ...Array.from({ length: half * 2 + 1 }, (_, at): readonly [turn: number, far: number, out: number] => [((half - at) / half) * 1.75, reach + 7, 1])];
    const rims: [Vec[], Vec[]] = [[], []];
    mould.wear(skin);
    mould.weave(profile.length, way.length, (side, step) => {
        const [spot, from, to] = [way[step], way[Math.max(0, step - 1)], way[Math.min(way.length - 1, step + 1)]];
        const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
        const [flat, long] = [Math.hypot(x, y) || 1, Math.hypot(x, y, z) || 1];
        const [turn, far, out] = profile[side];
        const [across, down] = [Math.sin(turn), -Math.cos(turn)];
        const lift: Vec = [(-x * z) / (flat * long), (-y * z) / (flat * long), flat / long];
        const way3: Vec = [(y / flat) * across + lift[0] * down, (-x / flat) * across + lift[1] * down, lift[2] * down];
        mould.corner(spot[0] + way3[0] * far, spot[1] + way3[1] * far, spot[2] + way3[2] * far, way3[0] * out, way3[1] * out, way3[2] * out);
        if (side === 0 || side === half * 2) rims[side ? 1 : 0].push([spot[0] + way3[0] * (reach + 3.5), spot[1] + way3[1] * (reach + 3.5), spot[2] + way3[2] * (reach + 3.5)]);
    }, true);
    for (const rim of rims) mould.tube(skin, rim, 6, 10);
};
export const duckHouse = (): Mould =>
    model("duckHouse", (mould) => {
        for (let log = 0; log < 6; log++) mould.tube({ kind: "wood", colour: log % 2 ? "#a87848" : "#bb8f5e", along: 1 }, [[-46 - (log % 3) * 3, log * 10 - 25, 1], [0, log * 10 - 25, 1.6], [46 + (log % 2) * 4, log * 10 - 25, 1]], 5.4, 10);
        models.walled(mould, 44, 34, 26, 18, { kind: "painted", colour: "#fff1d6" });
        models.roofed(mould, 44, 34, 26, 18, { kind: "painted", colour: "#d9583f" }, 4, 7);
        mould.within(placed(moved(0, 17.6, 0), spun(Math.PI / 2, 0)), () => mould.slab({ kind: "clay", colour: "#4a382c" }, [[[-9, 0], [9, 0], [9, 13], [6, 19], [0, 22], [-6, 19], [-9, 13]]], -1, 1.6, 0.6));
        mould.within(placed(moved(0, 29, 0), spun(0.5, 0)), () => mould.box(plank, 0, 0, 0, 15, 24, 2.4, 1));
    });
export const rod = (): Mould =>
    model("fishingRod", (mould) => {
        mould.tube({ kind: "wood", colour: "#c98f4e" }, splined([[0, 0, 0], [26, 6, 60], [70, 12, 104]], 8), (share) => 2.2 - 1.6 * share, 7);
        mould.tube({ kind: "clay", colour: "#f4ecdf" }, [[70, 12, 104], [74, 12, 60], [75, 12, 4]], 0.5, 4);
        mould.ball({ kind: "enamel", colour: "#e5553f" }, 75, 12, 3, 4.4);
        mould.within(moved(-20, 0, 0), () => mould.lathe({ kind: "metal", colour: "#8fa9b8" }, 0, 0, 0, eased([[0, 0], [9, 0], [12, 20], [10.6, 20], [8.6, 4], [0, 4]], 0.8), 20));
    });
export const tikiBar = (): Mould =>
    model("tikiBar", (mould) => {
        const straw: Skin = { kind: "foliage", colour: "#e0bd72" };
        for (const x of [-52, 52]) for (const y of [-26, 26]) mould.post({ kind: "wood", colour: "#a9743f" }, x, y, -4, 3.8, 71, 1, 3.2);
        mould.box({ kind: "clay", colour: "#5a4030" }, 0, -26, 0, 100, 4, 70, 1);
        for (const [z, tone] of [[30, "#e2574c"], [46, "#4c9fc4"]] as const) {
            mould.box(plank, 0, -21, z, 92, 9, 2.6, 0.8);
            for (let glass = 0; glass < 11; glass++) mould.post({ kind: "glass", colour: [tone, "#5fae6e", "#f0b43c", "#f4ecdf"][(glass * 3) % 4] }, -40 + glass * 8, -20, z + 2.6, 2.2, 7 + (glass % 3) * 2, 0.8, 1.4);
        }
        for (let cane = 0; cane < 17; cane++) mould.post({ kind: "wood", colour: ["#d6a75c", "#c4924a", "#e0b56b"][(cane * 5) % 3], along: 2 }, -56 + cane * 7, 27, -2, 3.4, 33 + (cane % 2), 1.2);
        mould.box({ kind: "wood", colour: "#8f5f36" }, 0, 25, 31, 124, 20, 5, 2);
        for (const [x, tone] of [[-34, "#ff8f5a"], [6, "#ffd04a"], [38, "#ff7f9c"]] as const) {
            mould.lathe({ kind: "glass", colour: tone }, x, 27, 36, eased([[0, 0], [3, 0], [4.6, 11], [0, 11]], 0.8), 14);
            mould.tube({ kind: "clay", colour: "#ffffff" }, [[x, 27, 40], [x + 4, 28, 54]], 0.7, 5);
        }
        mould.ball({ kind: "wood", colour: "#7a4f30" }, -14, 27, 41, 6);
        mould.within(sized(1.55, 1, 1), () => {
            for (const [low, reach, high] of [[70, 52, 26], [80, 42, 26], [90, 30, 28]] as const) skirt(mould, { ...straw, colour: ["#d0a758", "#dcb768", "#e8c87e"][(low - 70) / 10] }, low, low + high, reach, 7, 26, low, 0.2);
            mould.lathe({ ...straw, colour: "#e8c87e" }, 0, 0, 113, eased([[0, 0], [9.6, 0], [7, 7], [0, 12]], [0, 2, 5, 0]), 24);
        });
        mould.within(moved(0, 54, 62), () => mould.box({ kind: "wood", colour: "#f3dcae" }, 0, 0, 0, 58, 3, 15, 2));
        for (let dash = 0; dash < 4; dash++) mould.box({ kind: "clay", colour: "#d9583f" }, -19 + dash * 12.6, 56, 66, 8, 1.6, 6, 0.6);
        for (const x of [-32, 4, 40]) {
            mould.post({ kind: "wood", colour: "#8f5f36" }, x, 48, 0, 2.6, 20, 0.8);
            mould.lathe({ kind: "clay", colour: "#d9583f" }, x, 48, 20, eased([[0, 0], [8, 0], [8, 4], [0, 4.6]], 1.4), 18);
        }
    });
export const snowRock = (variant: number): Mould =>
    model(`snowRock${variant}`, (mould) => {
        const [wide, high] = [[24, 21], [31, 16], [19, 25], [27, 20]][variant % 4];
        mould.blob({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, 2, wide, wide * 0.72, high, 0.34, variant * 6.3, 1.2, 28);
        mould.blob({ kind: "stone", colour: "#e6e6e6", tint: 1 }, wide * 0.8, 6, 0, wide * 0.5, wide * 0.42, high * 0.5, 0.4, variant * 4.1 + 2, 1.3, 20);
        mould.blob({ kind: "cotton", colour: "#edf3fc" }, -1, -2, high * 0.8, wide * 0.78, wide * 0.6, high * 0.42, 0.2, variant * 3.7, 1.7, 26);
    });
export const globe = (mould: Mould, skin: Skin, reach: number, wedges: number, toneOf: (wedge: number) => string): void => {
    const [columns, rows] = [9, 26];
    mould.wear(skin);
    mould.weave(wedges * columns, rows, (column, row) => {
        const [wedge, down] = [Math.floor(column / columns), (row / (rows - 1)) * Math.PI];
        const turn = ((wedge + (column % columns) / (columns - 1)) / wedges) * whole;
        const [x, y, z] = [Math.cos(turn) * Math.sin(down), Math.sin(turn) * Math.sin(down), -Math.cos(down)];
        mould.dye(colourOf(toneOf(wedge)));
        mould.corner(x * reach, y * reach, z * reach, x, y, z);
    }, true);
};
export const onGlobe = (mould: Mould, reach: number, x: number, y: number, shape: () => void): void => mould.within(placed(spun(Math.atan2(y, x)), spun(Math.asin(Math.hypot(x, y)), 1), moved(0, 0, reach)), shape);
export const snowMonkey = (variant: number): Mould =>
    model(`pool snowMonkey${variant % 3}`, (mould) => {
        const isShy = variant % 3 === 1;
        const [fur, cloth, stripe] = [["#c8a37a", "#f4ecdf", "#4f86c6"], ["#b08c66", "#e8705f", "#f7e6c8"], ["#d3b288", "#f2c14a", "#fff3dc"]][variant % 3];
        const handAt = (side: number, out: number): Vec => (isShy ? [side * 5, 13 + out, 18] : [side * 8, 13 + out, 9]);
        sculpt(mould, clay(fur), 1.3, [egg(0, 0, 10, 13, 11, 15), egg(0, 1, 31, 11, 10, 10), ...both((side) => [egg(side * 10.4, 0.5, 32, 3, 1.8, 3.4), ...limb([[side * 10, 0, 19], [side * 15, 5, 11], handAt(side, 0)], 3.9, 3.2)])], [
            { skin: clay("#e59a84"), lumps: [egg(0, 9.4, 28.6, 6.2, 4.4, 5.2, 0), ...both((side) => [egg(side * 3.6, 8.4, 33.4, 4.2, 3.6, 3.6, 0), egg(...handAt(side, 2), 3.8, 3.4, 3.8, 0)])] },
        ]);
        if (variant % 3) for (const side of sides) mould.tube(pupil, [[side * 6, 10, 33.4], [side * 4, 11.4, 32.4], [side * 2.2, 11.6, 33.2]], 0.7, 6);
        else eyes(mould, [0, 1, 31], [10, 10.4, 9], 0.4, 0.22, 1.5, Math.PI / 2);
        mould.tube(clay("#a85a4c"), [[-2.6, 12.6, 27], [0, 13.6, 25.8], [2.6, 12.6, 27]], 0.6, 6);
        mould.within(placed(moved(0, -0.4, 38.6), spun([0.14, -0.2, 0.08][variant % 3])), () => {
            for (const layer of [0, 1]) mould.box({ kind: "cloth", colour: cloth }, layer * 0.7, 0, layer * 3, 18 - layer, 13, 3.4, 1.6);
            for (const side of sides) mould.box({ kind: "cloth", colour: stripe }, 0.7 + side * 5.6, 0, 3, 1.9, 13.3, 3.7, 0.8);
        });
    });
export const bathingStripes = (): Mould =>
    model("pool bathingStripes", (mould) => {
        for (const [z, wide, deep] of [[7.6, 7.9, 7.4], [11, 8.3, 7.9], [14.4, 8.4, 7.9], [17.8, 7.9, 7.2]]) mould.tube({ kind: "cloth", colour: "#d9483f" }, ringOf(1, z, 34).map(([x, y]): Vec => [x * wide, y * deep, z]), 0.9, 7);
    });

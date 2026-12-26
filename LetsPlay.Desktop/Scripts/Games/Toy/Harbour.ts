import { clamp } from "../Geometry.ts";
import type { Diorama } from "./Diorama.ts";
import { person } from "./Folk.ts";
import { toned } from "./Front.ts";
import { dish, fruit, pan } from "./Indoors.ts";
import { blend, colourOf } from "./Isle.ts";
import * as models from "./Models.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { gunwale, paperLantern, ringOf, shelled } from "./Outdoors.ts";
import { facade, formed, ink, iron, luck, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

const first: Skin = { kind: "painted", colour: "#ffffff", tint: 1 };
const second: Skin = { kind: "painted", colour: "#ffffff", tint: 2 };
export const bamboo: Skin = { kind: "wood", colour: "#c9a866" };
export const beam: Skin = { kind: "wood", colour: "#6d4f38" };
export const jungle = ["#4f9a50", "#3f8648", "#6cae4c", "#5a9f46", "#83b850"];

const spires = [
    [[-6, -2, 60, 172], [50, 16, 36, 112], [-52, 20, 30, 64]],
    [[10, -4, 56, 150], [-46, 14, 40, 118], [58, 22, 28, 70]],
] as const;
export const karst = (variant: number): Mould =>
    model(`harbour karst${variant % 2}`, (mould) => {
        const [pale, grey, ochre, wet] = ["#d3c8b4", "#8f8a86", "#c08f5a", "#565450"].map(colourOf);
        for (const [spire, [x, y, reach, high]] of spires[variant % 2].entries()) {
            const seed = (variant % 2) * 9 + spire * 3.3;
            const spotOf = (across: number, down: number): Vec => {
                const [turn, up] = [across * whole, 1 - down];
                const [aside, along] = [Math.cos(turn), Math.sin(turn)];
                const rib = lumps(aside * 3.4 + seed, along * 3.4, up * 1.3) + 0.6 * lumps(aside * 7 + seed, along * 7, up * 2.4);
                const out = reach * (0.84 + 0.2 * clamp(up / 0.1, 0, 1)) * (1 - 0.34 * up) * Math.sqrt(clamp((1 - up) / 0.13, 0, 1)) * (1 + 0.42 * rib);
                return [x + aside * out, y + along * out * 0.8, up * high * (1 + 0.1 * lumps(aside * 2 + seed, along * 2, 4) * up)];
            };
            formed(mould, "stone", 60, 21, spotOf, (across, down) => {
                const turn = across * whole;
                const streak = lumps(Math.cos(turn) * 9 + seed, Math.sin(turn) * 9, down * 1.4);
                const stain = clamp(0.2 + 2.2 * lumps(Math.cos(turn) * 4 + seed + 6, Math.sin(turn) * 4, down * 2), 0, 0.75);
                return blend(blend(blend(pale, grey, clamp(0.3 + 2.4 * streak, 0, 1)), ochre, stain * 0.7), wet, clamp((down - 0.9) * 14, 0, 0.9));
            });
            for (let leaf = 0; leaf < 15 - spire * 2; leaf++) {
                const isLedge = leaf > 9;
                const down = isLedge ? 0.24 + 0.42 * luck(leaf, seed + 1) : 0.03 + 0.09 * luck(leaf, seed + 2);
                const [atX, atY, atZ] = leaf ? spotOf(((isLedge ? 0.6 + (leaf % 5) * 0.62 : leaf * 2.4 + seed) / whole) % 1, down) : [x, y, high * 0.99];
                const grown = isLedge ? 6 + 4 * luck(leaf, seed + 3) : 11 + 7 * luck(leaf, seed + 4);
                mould.blob({ kind: "foliage", colour: jungle[(leaf * 3 + spire) % 5] }, isLedge ? atX : atX * 0.94 + x * 0.06, atY, atZ + grown * 0.2, grown * 1.1, grown, grown * (isLedge ? 0.9 : 0.8), 0.5, leaf + seed, 2.2, 18);
            }
        }
    });

const homes = [
    { wide: 92, deep: 46, high: 36, peak: 17, door: -26, sashes: [6, 30] },
    { wide: 68, deep: 44, high: 44, peak: 15, door: 16, sashes: [-16] },
    { wide: 106, deep: 44, high: 34, peak: 16, door: 0, sashes: [-36, 34] },
] as const;
export const tinHouse = (variant: number): Mould =>
    model(`harbour tinHouse${variant % 3}`, (mould) => {
        const { wide, deep, high, peak, door, sashes } = homes[variant % 3];
        const front = deep / 2;
        const teal: Skin = { kind: "painted", colour: "#5f8f8a" };
        mould.box({ kind: "wood", colour: "#ffffff", tint: 1, along: 2 }, 0, 0, 0, wide, deep, high, 1.2);
        for (let seam = 0; seam < wide / 7; seam++) mould.box({ kind: "wood", colour: "#d2cdc4", tint: 1, along: 2 }, -wide / 2 + 4 + seam * 7, front + 0.1, 1, 1.5, 1.6, high - 2, 0.6);
        for (const side of [-1, 1]) {
            mould.box(beam, (side * wide) / 2, front, -2, 4, 4, high + 3, 1);
            mould.within(sized(1, side, 1), () => mould.sheet(second, 91, 5, (across, down) => [(across - 0.5) * (wide + 16), down * (front + 11), high + peak - down * (peak + 4) + 1.1 * Math.sin(across * (wide + 16) * 0.92)], side));
        }
        mould.tube({ ...second, colour: "#e4ddd2" }, [[-wide / 2 - 8, 0, high + peak + 1], [wide / 2 + 8, 0, high + peak + 1]], 2.4, 8);
        for (const [patch, x] of [[0, wide * 0.24], [1, -wide * 0.3]] as const) mould.within(placed(moved(x, front * (0.5 + 0.3 * patch), high + peak * (0.62 - 0.36 * patch)), spun(-0.6, 0)), () => mould.box({ kind: "painted", colour: patch ? "#b9b4a6" : "#a5573f" }, 0, 0, 0, 17 - patch * 4, 13, 1.6, 0.6));
        mould.box(beam, door, front + 0.4, 0, 17, 2.6, 28, 0.9);
        mould.box({ kind: "glow", colour: "#ffc978", glow: 0.26 }, door, front + 1.3, 0, 12.6, 1.6, 25, 0.6);
        mould.within(placed(moved(door - 6.4, front + 2, 0), spun(1)), () => mould.box(teal, 5.6, 0, 0, 11.6, 1.6, 25, 0.6));
        for (const x of sashes) {
            models.windowed(mould, x, front, 12, 13, 13, true, "#e9dcc0");
            for (const side of [-1, 1]) mould.box(teal, x + side * 11, front + 1.4, 11, 5.6, 1.8, 15, 0.6);
        }
    });

export const fishRack = (): Mould =>
    model("harbour fishRack", (mould) => {
        for (const side of [-1, 1]) for (const way of [-1, 1]) mould.tube(bamboo, [[side * 22, way * 7, 0], [side * 22, -way * 1.4, 26]], 1.2, 6);
        for (const [y, z] of [[0, 25], [5, 12], [-5, 12]]) mould.tube(bamboo, [[-26, y, z], [26, y, z]], 1, 6);
        for (const [y, z] of [[0, 24], [5, 11]]) for (let fish = 0; fish < 8; fish++) mould.within(placed(moved(-20 + fish * 5.7, y + 1.4, z), spun(0.2 * (luck(fish, z) - 0.5), 1)), () => {
            mould.ball({ kind: "enamel", colour: fish % 3 ? "#a9b7c4" : "#d9a184" }, 0, 0, -5.6, 2.1, 1.2, 5);
            mould.ball({ kind: "enamel", colour: "#8f9dab" }, 0, 0, -11, 1.8, 0.7, 1.7);
        });
    });

export const chedi = (): Mould =>
    model("harbour chedi", (mould) => {
        mould.box({ kind: "stone", colour: "#d9cdb6" }, 0, 0, -4, 26, 24, 9, 1.2);
        mould.lathe({ kind: "metal", colour: "#f0bd4a" }, 0, 0, 5, eased([[0, 0], [11, 0], [11, 3], [9, 4], [9, 6], [8, 7], [7.6, 15], [4.4, 19], [3.6, 22], [2.6, 23], [1.4, 34], [0.4, 43], [0, 44]], 0.8), 22);
    });
const patches = [[0, -1], [-7, 5], [7, 5], [-8, -6], [7, -7]];
export const football = (mould: Mould, tone: string): void => {
    mould.ball({ kind: "enamel", colour: tone }, 0, 0, 0, 11);
    for (const [x, y] of patches) mould.within(placed(spun(Math.atan2(y, x)), spun(Math.asin(Math.hypot(x, y) / 11), 1), moved(0, 0, 10.6)), () => mould.ball(ink, 0, 0, 0, 3.4, 3.4, 0.8));
};

export const float = (variant: number): Mould =>
    model(`harbour float${variant % 3}`, (mould) => {
        const long = [40, 36, 42][variant % 3];
        const hoops = [0.33, 0.67].flatMap((at) => [[10.6, long * (at - 0.03)], [11.6, long * at], [10.6, long * (at + 0.03)]] as const);
        mould.within(spun(Math.PI / 2, 1), () => mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, -long / 2, eased([[0, 0], [9, 0], [10.6, 3], ...hoops, [10.6, long - 3], [9, long], [0, long]], [0, 2, 2, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 2, 2, 0]), 20));
        mould.post({ kind: "enamel", colour: "#e9e4d6" }, long * 0.28, 7.4, 6.6, 2.4, 3, 0.6);
    });

export const longTail = (variant: number): Mould =>
    model(`harbour longTail${variant % 3}`, (mould) => {
        if (variant % 3 === 2) {
            for (let pole = 0; pole < 8; pole++) mould.tube(bamboo, [[-96 + 9 * luck(pole, 1), -24 + pole * 6.9, 1], [96 - 9 * luck(pole, 2), -24 + pole * 6.9 + 2 * (luck(pole, 3) - 0.5), 1]], 3.6, 9);
            for (const x of [-70, -4, 66]) {
                mould.tube(beam, [[x, -30, 5.4], [x + 2, 30, 5.4]], 2.4, 8);
                for (let knot = 0; knot < 4; knot++) mould.box({ kind: "cloth", colour: "#d9c48f" }, x + 1, -20.6 + knot * 13.8, 2, 6.4, 4, 7, 1.6);
            }
            mould.tube(bamboo, [[88, -4, 3], [91, -4, 52]], 1.6, 7);
            mould.sheet(first, 9, 5, (across, down) => [90 - across * 30, -4 + 2.4 * Math.sin(across * 5), 50 - down * 18 - across * 4]);
            mould.sheet(second, 9, 3, (across, down) => [90 - across * 30, -3.6 + 2.4 * Math.sin(across * 5), 44 - down * 6 - across * 4]);
            return;
        }
        const long = 226;
        const at = shelled(mould, first, long, 46, 12, { rise: 10, bow: 2.4, stern: 4, inner: "#8a6444" });
        gunwale(mould, second, at, 1.8);
        for (let bench = 0; bench < 7; bench++) {
            const [x, y, z] = at(-0.54 + (bench / 6) * 0.98, 1, -4);
            mould.box({ kind: "wood", colour: "#97704a" }, x, 0, z, 10, y * 1.86, 2.4, 0.9);
        }
        mould.tube(first, models.curve([long * 0.46, 0, 18], [long * 0.56, 0, 24], [long * 0.58, 0, 48], 8), (share) => 4.6 - 2 * share, 9);
        for (const [ribbon, tone] of ["#c97c9b", "#cfab4b", "#5f9a63"].entries()) {
            mould.tube({ kind: "cloth", colour: tone }, ringOf(4.6, 30 + ribbon * 4, 12).map(([x, y, z]): Vec => [long * 0.561 + x + ribbon * 0.7, y, z]), 1.9, 6);
            mould.tube({ kind: "cloth", colour: tone }, models.curve([long * 0.56, 4, 30 + ribbon * 4], [long * 0.57, 9 + ribbon, 26], [long * 0.55, 8 + ribbon * 2, 12 + ribbon * 3], 6), 1.4, 5);
        }
        mould.box(iron, -long * 0.44, 0, 13, 16, 11, 10, 2);
        mould.tube(iron, [[-long * 0.47, 0, 18], [-long * 0.64, 7, -2]], 1.2, 6);
        if (variant % 3 === 0) return;
        for (const x of [-82, -14]) for (const side of [-1, 1]) mould.tube(bamboo, [[x, side * 17, 6], [x, side * 18, 40]], 1.3, 6);
        for (let stripe = 0; stripe < 6; stripe++) mould.sheet({ ...(stripe % 2 ? second : first), kind: "cloth" }, 4, 9, (across, down) => [-90 + (stripe + across) * 14, (down - 0.5) * 50, 38 + 9 * Math.sin(down * Math.PI) - 2 * Math.sin(((stripe + across) / 6) * Math.PI)]);
    });
export const tyre = (): Mould => model("harbour tyre", (mould) => mould.within(spun(Math.PI / 2, 0), () => mould.lathe({ kind: "clay", colour: "#3a3a42" }, 0, 0, -4, eased([[6, 0], [12, 0], [13.6, 4], [12, 8], [6, 8], [5.4, 4], [6, 0]], 1.4), 24)));
export const waterJar = (): Mould => model("harbour waterJar", (mould) => mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0], [6, 0], [10, 9], [7.4, 18], [8, 20], [6, 20], [0, 17]], [0, 1, 5, 2, 0.8, 0.6, 0]), 20));
export const lampMast = (toys: Diorama, [x, y, z]: Vec, high: number, lean: number): void => {
    const { loose } = toys;
    loose.box(beam, x, y, z - 6, 26, 24, 14, 2);
    toys.upright(x, y, z + 12, () => {
        const tall = high / toys.squash;
        const steel: Skin = { kind: "painted", colour: "#7f8c96" };
        for (const [legX, legY] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) loose.tube(steel, [[legX * 8, legY * 8, 0], [legX * 3, legY * 3, tall - 12]], 1.4, 6);
        for (let level = 0; level < 6; level++) {
            const [wide, slim, side] = [8 - (5 * level) / 6, 8 - (5 * (level + 1)) / 6, level % 2 ? 1 : -1];
            for (const deep of [1, -1]) loose.tube(steel, [[-wide * side, deep * wide, (level * (tall - 12)) / 6], [slim * side, deep * slim, ((level + 1) * (tall - 12)) / 6]], 0.8, 5);
        }
        loose.within(placed(moved(0, 5, tall - 14), spun(lean), spun(-0.2, 0)), () => {
            loose.box({ kind: "painted", colour: "#4a5560" }, 0, 0, 0, 62, 6, 40, 2);
            for (let bulb = 0; bulb < 6; bulb++) loose.within(moved(-19 + (bulb % 3) * 19, 3.6, 10.5 + Math.floor(bulb / 3) * 19), () => facade(loose, 0, 0, 0, () => {
                loose.lathe(iron, 0, 0, 0, eased([[0, 0], [8.6, 0], [8.6, 2.4], [7, 2.4], [0, 1.4]], 0.6), 18);
                loose.ball({ kind: "glow", colour: "#fff3d2", glow: 0.9 }, 0, 0, 2, 7, 7, 2.6);
            }));
        });
    });
};

export const glint = ({ loose }: Diorama, [x, y, z]: Vec, half: number, tone: Vec, glow: number, thick = 1.7): void => {
    loose.wear({ kind: "glow", colour: "#ffffff", glow });
    loose.dye(tone);
    loose.weave(9, 2, (step, side) => { const along = step / 8; loose.corner(x + (along * 2 - 1) * half, y + (side ? 1 : -1) * thick * Math.sin(Math.PI * along) ** 0.6 + 0.8 * Math.sin(along * 5 + x), z, 0, 0, 1); });
};

interface Spotted {
    x: number;
    y: number;
    turn: number;
    outX: number;
    outY: number;
}
export const paced = (loop: readonly Flat[], gap: number, isClosed = true): Spotted[] => {
    const spots = isClosed ? [...loop, loop[0]] : loop;
    const longs = spots.slice(1).map(([x, y], at) => Math.hypot(x - spots[at][0], y - spots[at][1]));
    const long = longs.reduce((sum, each) => sum + each, 0);
    const count = Math.round(long / gap);
    let [side, passed] = [0, 0];
    return Array.from({ length: count + (isClosed ? 0 : 1) }, (_, place) => {
        const far = (place / count) * long;
        while (side < longs.length - 1 && far > passed + longs[side]) passed += longs[side++];
        const [[fromX, fromY], [toX, toY]] = [spots[side], spots[side + 1]];
        const [wayX, wayY] = [(toX - fromX) / (longs[side] || 1), (toY - fromY) / (longs[side] || 1)];
        return { x: fromX + wayX * (far - passed), y: fromY + wayY * (far - passed), turn: Math.atan2(wayY, wayX), outX: wayY, outY: -wayX };
    });
};
export const dusk = (tone: string, share = 0.36): string => toned(tone, "#1b2550", share);
export const noodleBoat: Wanted = {
    key: "goal noodles", box: [174, 70, 15], floats: true,
    build: (toys) => {
        toys.put(model("goal noodle boat", (mould) => {
            gunwale(mould, { kind: "painted", colour: dusk("#c9473e", 0.2) }, shelled(mould, { kind: "wood", colour: "#8a5f42" }, 164, 48, 12, { rise: 13, bow: 3, stern: 3, inner: "#8a6444" }), 1.9);
            for (const x of [-52, 4]) for (const side of [-1, 1]) mould.tube(bamboo, [[x, side * 18, 8], [x, side * 18, 46]], 1.4, 6);
            for (let stripe = 0; stripe < 6; stripe++) mould.sheet({ kind: "cloth", colour: dusk(stripe % 2 ? "#efe0c4" : "#cf4f42", 0.2) }, 4, 9, (across, down) => [-58 + (stripe + across) * 11, (down - 0.5) * 50, 44 + 11 * Math.sin(down * Math.PI)]);
            mould.box({ kind: "wood", colour: "#a5784c" }, 48, 0, 10, 26, 34, 5, 1.4);
        }), 0, 0);
        toys.put(pan(1), 48, -4, { z: 15, tint: "#8f98a0" });
        toys.put(fruit(4), -68, 1, { z: 13, size: 0.8 });
        for (const [x, y, tint] of [[40, 11, "#e9dcc4"], [55, 11, "#6fa8a0"]] as const) toys.put(dish(6), x, y, { z: 15, size: 0.4, tint });
        toys.put(person({ legs: "stand", arms: "reach", shirt: dusk("#5f9f8f", 0.2), apron: dusk("#efe4cc", 0.12), skin: dusk("#cf9364", 0.14), head: "cone", hat: dusk("#d9b978", 0.12), up: 0.25 }), 23, 3, { z: 4, turn: -0.9, size: 1.08 });
        for (const [x, kind, tint] of [[4, 0, "#e8604f"], [-52, 2, "#f0b84a"]] as const) toys.put(paperLantern(kind), x, 24, { z: 14, size: 0.55, tint, other: "#5a3a2c" });
    },
};

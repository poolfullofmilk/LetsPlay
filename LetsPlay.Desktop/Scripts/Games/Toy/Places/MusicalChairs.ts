import { alpha, colours, drawGlow, swell } from "../../Theme.ts";
import type { Player } from "../Ballroom.ts";
import { chairCushion, clipped, coachSnow, coupe, curtained, dressShirt, eveningGloves, foldingFan, gildedPanelling, glassSlipper, glassTower, gown, gramophoneBox, gramophoneHorn, ivory, lapGown, magnum, musician, musicStand, parquet, pilaster, playingArm, seatHigh, strokeOf, velvetBench, wineCooler } from "../Ballroom.ts";
import { dog } from "../Beasts.ts";
import { mixed } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { guest, handOf, hat } from "../Folk.ts";
import { showToy } from "../Front.ts";
import { armchair, chair, cup, hangingLamp, houseplant, lamp, mirror, picture, piano, table, wallLamp } from "../Indoors.ts";
import { noteToy } from "../LakeLand.ts";
import { pine } from "../Models.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { gasLamp, of, softly } from "../Outdoors.ts";
import { orangeTree, stateCoach } from "../ParkLand.ts";
import { blurred, luck, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import { drawToy, inMood, keepToys, type Wanted } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
export const candlelight: Partial<Mood> = { lamp: [-0.52, -0.15, 0.84], spread: 0.2, tint: [1.07, 0.94, 0.79], dome: [0.36, 0.34, 0.37], front: 2.5, contrast: 1.1, richness: 1.06, pool: [960, 610, 1060, 0.52] };

const [left, top, right, bottom] = [48, 160, 1872, 1040];
const middle: Flat = [960, 600];
const base = 8;
const gilt: Skin = { kind: "metal", colour: "#d8a53c" };
const damask: Skin = { kind: "painted", colour: "#5b7a70" };
const walnut: Skin = { kind: "wood", colour: "#5f3d2a" };
const wine: Skin = { kind: "felt", colour: "#5a2230" };
const runner: Skin = { kind: "felt", colour: "#96283a" };
const snow: Skin = { kind: "cotton", colour: "#8ba6d6" };
const yOf = (row: number, z: number): number => row + 0.75 * z;

const around = ([x, y]: Flat, turn: number, reach: number): Flat => [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach];
const layFloor = (toys: Diorama): void => {
    const { loose } = toys;
    loose.box({ kind: "clay", colour: "#5f4029" }, 960, 600, -8, 1900, 960, 7.4, 1);
    const band = 24;
    const field: Flat[] = [[left + band, top + band], [right - band, top + band], [right - band, bottom - band], [left + band, bottom - band]];
    for (const [y, place] of [[top + band / 2, 0], [bottom - band / 2, 1]] as const) parquet(toys, [[left - 8, y - band / 2], [right + 8, y - band / 2], [right + 8, y + band / 2], [left - 8, y + band / 2]], 0, band, 260, ["#60402b", "#694630", "#5a3b28"], place + 3);
    for (const [x, place] of [[left + band / 2, 0], [right - band / 2, 1]] as const) parquet(toys, [[x - band / 2, top + band], [x + band / 2, top + band], [x + band / 2, bottom - band], [x - band / 2, bottom - band]], Math.PI / 2, band, 260, ["#60402b", "#694630", "#5a3b28"], place + 5);
    const [far, near, step] = [404, 214, Math.PI / 8];
    const inlay: Skin = { kind: "clay", colour: "#5f3d2a" };
    const strip = (from: Flat, to: Flat, wide: number, skin: Skin, up: number): void => loose.within(placed(moved((from[0] + to[0]) / 2, (from[1] + to[1]) / 2), spun(Math.atan2(to[1] - from[1], to[0] - from[0]))), () => loose.box(skin, 0, 0, -2, Math.hypot(to[0] - from[0], to[1] - from[1]) + wide * 0.4, wide, 2 + up, 0.3));
    for (let part = 0; part < 16; part++) {
        const [from, to] = [part * step, (part + 1) * step];
        const [first, second] = [around(middle, from, part % 2 ? near : far), around(middle, to, part % 2 ? far : near)];
        const edge = Math.atan2(second[1] - first[1], second[0] - first[0]);
        parquet(toys, [middle, first, second], edge, 21, 132, part % 2 ? ["#815a39", "#795333", "#87603e"] : ["#93683f", "#8c633b", "#986e46"], part + 11, "painted");
        const [awayX, awayY] = [Math.sin(edge), -Math.cos(edge)];
        const wedge = clipped(clipped(field, Math.sin(from), -Math.cos(from), middle[0] * Math.sin(from) - middle[1] * Math.cos(from)), -Math.sin(to), Math.cos(to), middle[1] * Math.cos(to) - middle[0] * Math.sin(to));
        parquet(toys, clipped(wedge, -awayX, -awayY, -(first[0] * awayX + first[1] * awayY)), (from + to) / 2, 25, 168, ["#86603e", "#815a38", "#8b6542", "#845f3d", "#886139"], part + 31, "painted");
        strip(first, around(middle, from, Math.min(886 / Math.abs(Math.cos(from)), 414 / Math.abs(Math.sin(from)))), 4.4, inlay, 0.7);
        strip(first, second, 8, inlay, 0.3);
        strip(first, second, 1.8, gilt, 0.5);
    }
    loose.lathe(walnut, ...middle, -1, eased([[0, 0], [46, 0], [46, 1.5], [0, 1.5]], 0.3), 64);
    loose.slab({ kind: "wood", colour: "#a87a4c" }, [Array.from({ length: 16 }, (_, tip) => around(middle, tip * step, tip % 2 ? 15 : 35))], 0, 0.9, 0.3, 1, false);
    for (const reach of [40, 46]) loose.tube(gilt, Array.from({ length: 65 }, (_, at): Vec => [...around(middle, (at / 64) * whole, reach), 0.4]), 0.9, 5);
    for (const [from, to] of [[field[0], field[1]], [field[1], field[2]], [field[2], field[3]], [field[3], field[0]]]) strip(from, to, 2.4, gilt, 0.4);
};

interface Window {
    from: number;
    to: number;
    row: number;
    bars: number;
}
const windows: readonly Window[] = [{ from: 612, to: 876, row: 146, bars: 4 }, { from: 924, to: 1084, row: 146, bars: 3 }, { from: 1766, to: 1882, row: 98, bars: 2 }];
const shelves = [base + 6, base + 66, base + 128, 230] as const;
const curtainWide = 27;
const panes = windows.flatMap(({ from, to, row, bars }) => Array.from({ length: bars * 3 }, (_, place) => {
    const [column, shelf, wide] = [place % bars, Math.floor(place / bars), (to - from) / bars];
    const y = yOf(row, base);
    const [low, high] = [y - 0.75 * shelves[shelf] - 3, y - 0.75 * shelves[shelf + 1] + 3];
    const [start, end] = [column ? 3 : curtainWide, column < bars - 1 ? 3 : curtainWide];
    return { x: from + column * wide + start, y: Math.max(-4, high), wide: wide - start - end, high: low - Math.max(-4, high) };
})).filter(({ x, y, high }) => high > 4 && (x < 1700 || y < 50));
const layGarden = (toys: Diorama): void => {
    const { loose } = toys;
    for (const [from, to, front] of [[596, 1100, 146], [1750, 1896, 96]] as const) {
        loose.sheet(snow, 25, 13, (across, down): Vec => [from + across * (to - from), -40 + down * (front + 40), 15.4 + 2.5 * Math.sin(across * 9 + down * 3) * Math.sin(down * 5)]);
        toys.light([(from + to) / 2, front - 46, 92], 210, "#7ea6ff", 0.7);
    }
    for (const [x, y, size, kind] of [[626, 64, 0.95, 1], [668, 18, 1.25, 2], [856, 36, 1.2, 4], [900, 92, 0.8, 3], [938, 40, 1.3, 5], [1064, 58, 1.1, 1], [1010, 8, 1.4, 2], [1782, 34, 1.1, 3], [1868, 52, 0.9, 1]] as const) toys.put(pine(kind, true), x, y, { size, z: 8, turn: kind, tint: "#456a72" });
    for (const [x, y, reach] of [[988, 118, 15], [1024, 104, 19], [1060, 122, 14]] as const) {
        loose.blob({ kind: "foliage", colour: "#456a62" }, x, y, 10 + reach * 0.7, reach, reach * 0.9, reach * 0.9, 0.16, x, 1.6, 22);
        loose.blob(snow, x, y - 2, 10 + reach * 1.34, reach * 0.86, reach * 0.74, reach * 0.42, 0.16, x + 3, 1.6, 18);
    }
    toys.put(gasLamp(), 868, 122, { size: 1.05, z: 10 });
    toys.light([868, 126, 66], 120, "#ffc06a", 0.7);
    toys.put(stateCoach(false), 726, 126, { size: 1.14, z: 11 });
    toys.put(coachSnow(), 726, 126, { size: 1.14, z: 11, tint: "#a9c0ea" });
    toys.light([742, 142, 40], 90, "#ffc06a", 0.6);
};
const layGloss = (toys: Diorama): void => {
    const print = toys.print(-0.6, 0.9);
    const mirrored = (x: number, wide: number, far: number, colour: string, share: number): void => {
        const sheen = print.createLinearGradient(0, 184, 0, 184 + far);
        sheen.addColorStop(0, alpha(colour, share));
        sheen.addColorStop(0.4, alpha(colour, share * 0.5));
        sheen.addColorStop(1, alpha(colour, 0));
        print.fillStyle = sheen;
        blurred(print, 6, x - 20, 164, wide + 40, far + 40, () => print.fillRect(x, 184, wide, far));
    };
    for (const { from, to, bars } of windows.slice(0, 2)) for (let bar = 0; bar < bars; bar++) mirrored(from + (bar * (to - from)) / bars + 5, (to - from) / bars - 10, 250, "#9db8f0", 0.42);
    mirrored(1134, 552, 190, "#e8b26a", 0.26);
    for (const [x, y] of [[430, 420], [960, 610], [1490, 420], [620, 830], [1300, 830]] as const) {
        const pool = print.createRadialGradient(0, 0, 0, 0, 0, 250);
        pool.addColorStop(0, alpha("#f0c079", 0.3));
        pool.addColorStop(1, alpha("#f0c079", 0));
        print.save();
        print.translate(x, y);
        print.scale(1.25, 0.72);
        print.fillStyle = pool;
        print.fillRect(-260, -260, 520, 520);
        print.restore();
    }
};
const stage = 20;
const layWalls = (toys: Diorama): void => {
    for (const [from, to, row] of [[226, 552, 86], [876, 924, 146], [1120, 1700, 70], [1700, 1766, 98], [1882, 1960, 98]] as const) gildedPanelling(toys, from, to, yOf(row, base), base, row === 146 ? ivory : damask);
    for (const [x, row, wide] of [[238, 100, 20], [580, 146, 44], [900, 146, 30], [1108, 146, 34], [1706, 146, 26]] as const) pilaster(toys, x, yOf(row, base), base, wide);
    for (const { from, to, row, bars } of windows) curtained(toys, from, to, yOf(row, base), base, bars, shelves.slice(1, 3));
    toys.loose.slab(walnut, [softly([[1122, 60], [1698, 60], [1698, 150], [1660, 157], [1160, 157], [1122, 150]], [0, 0, 6, 40, 40, 6])], base, stage - base, 2);
    parquet(toys, softly([[1128, 64], [1692, 64], [1692, 147], [1656, 153], [1164, 153], [1128, 147]], [0, 0, 5, 38, 38, 5]), 0, 11, 120, ["#8d5f3b", "#956642", "#865937"], 71, "wood", stage + 0.2);
};

const steps = Array.from({ length: 13 }, (_, step) => ({ front: 157 - step * 11, up: base + (step + 1) * 9, reach: step ? (step > 1 ? 206 : 218) : 234 }));
const layStair = (toys: Diorama): void => {
    const { loose } = toys;
    for (const [step, { front, up, reach }] of steps.entries()) {
        loose.slab({ kind: "stone", colour: step % 2 ? "#c9b48e" : "#c2ad87" }, [softly([[-60, front - 40], [reach, front - 40], [reach, front], [-60, front]], [0, 0, step < 2 ? 9 : 3, 0])], up - 9, 9, 1.8, 3, false);
        loose.box(runner, 100, front - 6, up - 0.6, 132, 13.4, 1.8, 0.9);
        loose.box(runner, 100, front + 0.4, up - 9, 132, 1.8, 10, 0.8);
        for (const side of [-1, 1]) loose.box(gilt, 100 + side * 60, front - 6, up + 0.6, 3, 13, 0.9, 0.4);
        if (step) loose.tube(gilt, [[31, front + 1.8, up - 8], [169, front + 1.8, up - 8]], 1.1, 6);
        if (step > 1) loose.lathe(gilt, 198, front - 6, up, eased([[0, 0], [2.6, 0], [1.4, 4], [3, 11], [1.3, 18], [2, 25], [0, 25]], [0, 0.6, 2, 4, 2, 0.5, 0]), 10);
    }
    loose.tube(walnut, [[214, 146, 60], [206, 138, 57], [198, 126, 63], [198, 14, 154]], 4, 10);
    loose.box(ivory, 216, 146, base + 9, 19, 17, 32, 2);
    loose.box(gilt, 216, 146, base + 40, 23, 21, 4, 1.6);
    loose.box(ivory, 216, 146, base + 9, 24, 22, 6, 2);
    toys.put(lamp(5), 216, 146, { size: 1.35, z: base + 44, turn: 0.4 });
    toys.light([216, 154, base + 92], 190, "#ffbe74", 0.6);
};

const strings = "#33323e";
const players: readonly (Player & { x: number; row: number; pace: number; late: number })[] = [
    { part: "baton", x: 1158, row: 122, turn: -1.35, coat: strings, skin: "#ecb98f", look: { head: "short", hair: "#d6cfc4" }, pace: 330, late: 0, size: 2.05 },
    { part: "violin", x: 1210, row: 112, turn: 0.45, coat: strings, skin: "#f7d0ae", look: { head: "short", hair: "#4a3229" }, pace: 410, late: 0.4, size: 2 },
    { part: "violin", x: 1252, row: 134, turn: 0.2, coat: "#73486a", dress: "#cbb083", skin: "#ecb98f", look: { head: "bun", hair: "#a55f3d" }, pace: 410, late: 0.1, size: 2 },
    { part: "violin", x: 1300, row: 110, turn: 0.05, coat: strings, skin: "#a0673f", look: { head: "curls", hair: "#33292b", beard: "moustache" }, pace: 410, late: 0.7, size: 2.05 },
    { part: "cello", x: 1346, row: 134, turn: 0.35, coat: strings, skin: "#ecb98f", look: { head: "bald", hair: "#c5beb4", glasses: true, beard: "moustache" }, pace: 620, late: 1.2, size: 2.05 },
    { part: "bass", x: 1392, row: 104, turn: 0.2, coat: strings, skin: "#f7d0ae", look: { head: "short", hair: "#d3ad6a", beard: "full" }, pace: 830, late: 0.6, size: 2 },
    { part: "cello", x: 1434, row: 132, turn: -0.05, coat: "#3f5270", dress: "#a9b4cc", skin: "#734a33", look: { head: "bob", hair: "#33292b" }, pace: 620, late: 2.1, size: 1.95 },
    { part: "harp", x: 1494, row: 108, turn: -0.85, coat: "#4c7361", dress: "#d9c08a", skin: "#f7d0ae", look: { head: "bun", hair: "#33292b" }, pace: 480, late: 0, size: 2 },
    { part: "piano", x: 1566, row: 102, turn: -1.5, coat: strings, skin: "#ecb98f", look: { head: "long", hair: "#77492d" }, pace: 260, late: 0, size: 2 },
];
const layOrchestra = (toys: Diorama): void => {
    for (const player of players) {
        const y = yOf(player.row, stage);
        const isStool = player.part === "piano" || player.part === "harp";
        const foot = player.part === "baton" ? 5 : 0;
        if (foot) toys.loose.lathe(walnut, player.x, y, stage - 1, eased([[0, 0], [21, 0], [21, foot + 1], [0, foot + 1]], [0, 0, 1.6, 0]), 34);
        else if (isStool) toys.put(velvetBench(24), player.x - 2, y, { size: 0.9, z: stage, turn: player.turn, tint: "#7f2437" });
        else if (player.part === "cello") toys.put(chair(1), player.x, y - 3, { size: 1.06, z: stage, turn: player.turn, tint: "#8d5f3c" });
        musician(toys, player, player.x, y, stage + foot);
    }
    toys.put(piano(1), 1632, yOf(103, stage), { size: 1.14, z: stage, turn: Math.PI / 2, tint: "#3a2f33" });
    for (const [x, row, turn] of [[1190, 142, 0.5], [1284, 141, 0], [1386, 143, 0.1]] as const) toys.put(musicStand(), x, yOf(row, stage), { size: 1.5, z: stage, turn });
    for (const x of [1160, 1400, 1668]) toys.put(wallLamp(), x, yOf(70, base) + 1, { size: 1.3, z: 62, tint: "#e8c98e" });
    for (const [x, z] of [[1180, 90], [1410, 96], [1650, 92]] as const) toys.light([x, 116, z], 210, "#ffbe74", 0.62);
};

interface Person {
    x: number;
    row: number;
    turn: number;
    look: Look;
    dress?: number;
    sash?: string;
    z?: number;
    size?: number;
}
const lady = (shirt: string, look: Look): Look => ({ wears: "robe", shirt, ...look });
const lord = (look: Look): Look => ({ shirt: strings, trousers: strings, ...look });
const seat = base + 17.4 * 1.4 * 0.8;
const people: readonly Person[] = [
    { x: 300, row: 126, turn: -0.35, look: lady("#46689a", { head: "bun", hair: "#d3ad6a", arms: "reach", skin: "#f7d0ae" }), dress: 0, sash: "#d9c08a" },
    { x: 356, row: 118, turn: -0.5, look: lord({ legs: "sit", head: "bald", hair: "#d6cfc4", beard: "full", asleep: true, up: 0.2, skin: "#f7d0ae" }), z: base + 20 },
    { x: 1752, row: 138, turn: -0.75, look: lord({ head: "short", hair: "#33292b", skin: "#cf9364", hands: [[[8, 4, 21], [5.6, 11, 26]], [[8, 4, 18], [6, 9, 21]]] }) },
    { x: 25, row: 316, turn: -1.1, look: lord({ legs: "sit", head: "short", hair: "#c5beb4", beard: "moustache", skin: "#ecb98f" }), z: seat },
    { x: 25, row: 350, turn: -1, look: lady("#4a7a66", { legs: "sit", head: "bun", hair: "#77492d", skin: "#f7d0ae", arms: "wave" }), dress: 1, sash: "#cbb083", z: seat },
    { x: 19, row: 668, turn: -1.05, look: lord({ head: "curls", hair: "#33292b", skin: "#734a33", arms: "reach" }) },
    { x: 28, row: 716, turn: -1.75, look: lady("#b98a4a", { head: "long", hair: "#33292b", skin: "#a0673f", arms: "carry" }), dress: 2, sash: "#ead6a6" },
    { x: 25, row: 892, turn: -1.2, look: lady("#6d5a7d", { legs: "sit", head: "bun", hair: "#d6cfc4", glasses: true, asleep: true, up: 0.3, skin: "#f7d0ae" }), dress: 0, sash: "#a99ab8", z: seat },
    { x: 25, row: 926, turn: -0.8, look: lady("#c98b8f", { build: 0, legs: "sit", head: "pigtails", hair: "#a55f3d", skin: "#f7d0ae", arms: "clap" }), dress: 0, sash: "#ead6c0", z: seat },
    { x: 1893, row: 300, turn: 1.3, look: lady("#a4596a", { head: "curls", hair: "#33292b", skin: "#cf9364" }), dress: 1, sash: "#e2c9a2" },
    { x: 1899, row: 338, turn: 0.75, look: lady("#c7a765", { head: "bun", hair: "#a55f3d", skin: "#f7d0ae", arms: "clap" }), dress: 0, sash: "#7c4a55" },
    { x: 1892, row: 378, turn: 1.9, look: lady("#54708c", { head: "bob", hair: "#4a3229", skin: "#ecb98f" }), dress: 2, sash: "#a7bbd0" },
    { x: 1896, row: 556, turn: 1, look: lord({ legs: "sit", head: "short", hair: "#77492d", skin: "#f7d0ae", arms: "carry" }), z: seat },
    { x: 1894, row: 752, turn: 1.15, look: lord({ head: "bald", hair: "#4a3229", beard: "moustache", skin: "#ecb98f", arms: "carry" }) },
    { x: 1896, row: 868, turn: 1.25, look: lord({ legs: "sit", build: 2, head: "short", hair: "#d6cfc4", beard: "full", skin: "#ecb98f", arms: "hips" }), z: seat },
    { x: 1896, row: 908, turn: 0.85, look: lady("#6b4a63", { legs: "sit", head: "bob", hair: "#c5beb4", skin: "#ecb98f" }), dress: 1, sash: "#c9a9b4", z: seat },
];
const spotOf = ({ x, row, turn, z = base, size = 2.05, look }: Person, side: 1 | -1): Vec => {
    const [atX, atY, atZ] = handOf(look, side);
    return [x + size * (atX * Math.cos(turn) - atY * Math.sin(turn)), yOf(row, z) + size * 0.8 * (atX * Math.sin(turn) + atY * Math.cos(turn)), z + size * 0.8 * atZ];
};
const laySociety = (toys: Diorama): void => {
    const { loose } = toys;
    for (const { x, row, turn, look, dress, sash, z = base, size = 2.05 } of people) {
        const [y, sits] = [yOf(row, z), look.legs === "sit"];
        guest(toys, look, x, y, { size, turn, z, cell: 2.1 });
        const small = look.build === 0 ? 0.82 : 1;
        if (dress !== undefined) toys.put(sits ? lapGown(dress) : gown(dress), x, y, { size: size * small, turn, z: z - (sits && small < 1 ? 1 : 0), tint: look.shirt, other: sash });
        else toys.put(dressShirt(), x, y, { size, turn, z: z - (sits ? 8.8 * size * 0.8 : 0), tint: strings });
    }
    for (const [x, row, turn, tint] of [[22, 333, -1, "#7f2437"], [22, 545, -1, "#8d3346"], [22, 908, -1, "#7f2437"], [1898, 545, 1, "#7f2437"], [1898, 886, 1, "#8d3346"]] as const) toys.put(velvetBench(x > 1000 && row < 600 ? 62 : 66), x, yOf(row, base), { size: 1.4, z: base, turn: (turn * Math.PI) / 2, tint });
    toys.copy(hat("top"), placed(moved(22, yOf(519, seat), seat + 1), sized(2, 1.6, 1.6), spun(0.24, 1), spun(0.5)), "#38333e");
    toys.put(eveningGloves(), 26, yOf(548, seat), { size: 1.7, z: seat, turn: 1.2, tint: "#ecdcc0" });
    toys.copy(foldingFan(), placed(moved(28, yOf(568, seat), seat + 1), sized(1.9, 1.6, 1.6), spun(-0.4), spun(-1.35, 0)), "#4c7361", "#e6c070");
    toys.put(table(2), 24, yOf(806, base), { size: 1.12, z: base, tint: "#c9a24a", other: "#b9a58c" });
    loose.lathe({ kind: "enamel", colour: "#d8c7a2" }, 27, yOf(803, base + 22), base + 22, eased([[0, 0], [5, 0], [2, 2], [2, 6], [13, 7.4], [12.6, 8.4], [0, 8]], [0, 0.6, 1, 1, 0.4, 0.4, 0]), 26);
    const cake = yOf(803, base + 22);
    loose.lathe({ kind: "enamel", colour: "#5a3323" }, 27, cake, base + 30, eased([[0, 0], [10.8, 0], [10.8, 7], [0, 7]], [0, 0.6, 2, 0]), 28);
    for (let dot = 0; dot < 8; dot++) loose.blob({ kind: "cotton", colour: "#ead7b2" }, 27 + Math.cos(dot * 0.785) * 7.6, cake + Math.sin(dot * 0.785) * 6.4, base + 37.4, 2.3, 2.1, 2, 0.16, dot, 1.4, 10);
    loose.ball({ kind: "enamel", colour: "#b8323f" }, 27, cake, base + 38, 2.6, 2.4, 2.4);
    toys.put(cup(1), 14, yOf(812, base + 23), { size: 0.86, z: base + 22.4, tint: "#e2d3b4" });
    for (const [x, row, kind] of [[24, 236, 0], [1896, 664, 1]] as const) toys.put(orangeTree(kind), x, yOf(row, base), { size: 1.14, z: base, tint: "#5f8f4c", other: "#d6c49d" });
    for (const [x, row, kind, tint] of [[1896, 232, 2, "#46708a"], [22, 1000, 5, "#b9824a"]] as const) {
        loose.lathe(ivory, x, yOf(row, base), base, eased([[0, 0], [13, 0], [12, 5], [8, 8], [8, 20], [13, 24], [13, 27], [0, 27]], [0, 1, 2, 2, 2, 1, 1, 0]), 28);
        toys.put(houseplant(kind), x, yOf(row, base), { size: 1.15, z: base + 27, tint });
    }
    for (const [x, row] of [[22, 442], [1898, 450], [1898, 1002]] as const) {
        loose.lathe(ivory, x, yOf(row, base), base, eased([[0, 0], [15, 0], [14, 5], [10, 8], [9.4, 24], [13, 27], [13, 30], [0, 30]], [0, 1, 2, 2, 2, 1, 1, 0]), 30);
        toys.put(lamp(5), x, yOf(row, base), { size: 1.24, z: base + 30, turn: row * 0.02 });
        toys.light([x + (x < 960 ? 16 : -16), yOf(row, base) + 6, base + 76], 230, "#ffb968", 0.72);
    }
    const [tray, bouquet, bottle] = [spotOf(people[13], 1), spotOf(people[12], 1), spotOf(people[2], -1)];
    loose.lathe({ kind: "metal", colour: "#c6c9d0" }, tray[0] - 9, tray[1] + 4, tray[2] + 2, eased([[0, 0], [15, 0], [16, 1.6], [14.6, 1.2], [0, 1]], 0.4), 26);
    for (let glass = 0; glass < 5; glass++) toys.put(coupe(glass !== 3), tray[0] - 9 + Math.cos(glass * 1.26) * 9, tray[1] + 4 + Math.sin(glass * 1.26) * 7, { size: 0.86, z: tray[2] + 3 });
    for (let bloom = 0; bloom < 9; bloom++) loose.blob({ kind: "clay", colour: of(["#c23b4c", "#d9566a", "#a92c40"], bloom) }, bouquet[0] - 6 + Math.cos(bloom * 2.4) * Math.sqrt(bloom) * 3, bouquet[1] + Math.sin(bloom * 2.4) * Math.sqrt(bloom) * 2.4, bouquet[2] + 7 + (bloom ? 0 : 2), 3.4, 3.2, 2.8, 0.2, bloom, 1.8, 11);
    loose.lathe({ kind: "paper", colour: "#e4d3ae" }, bouquet[0] - 6, bouquet[1], bouquet[2] - 6, eased([[0, 0], [2, 0], [11, 13], [9, 12]], 0.4), 14);
    toys.copy(magnum(), placed(moved(...bottle), sized(1.5, 1.3, 1.3), spun(-0.3), spun(1.9, 1), moved(0, 0, -6)));
    toys.put(armchair(0), 356, yOf(114, base), { size: 1.5, z: base, turn: -0.4, tint: "#6d4630", other: "#7f2437" });
    toys.put(table(2), 402, yOf(140, base), { size: 0.9, z: base, tint: "#c9a24a", other: "#b9a58c" });
    toys.put(cup(3), 404, yOf(139, base + 18), { size: 1.1, z: base + 18, tint: "#8e2f3e" });
    toys.put(mirror(), 316, yOf(86, base) + 1, { size: 1.9, z: 56, tint: "#d8a53c" });
    toys.put(picture(2), 452, yOf(86, base) + 1, { size: 1.5, z: 70, tint: "#c9a24a" });
};

const horn = { x: 462, row: 122, z: base + 12, size: 2.25 };
const layCorners = (toys: Diorama): void => {
    const { loose } = toys;
    const y = yOf(horn.row, horn.z);
    loose.box(walnut, horn.x, y, base, 92, 48, 12, 2.4);
    toys.put(gramophoneBox(), horn.x, y, { size: horn.size, z: horn.z });
    const [towerX, towerY, high] = [1822, yOf(119, base), 24.6 * 1.34 * 0.8];
    toys.put(table(4), towerX, towerY, { size: 1.34, z: base, tint: "#6d4630", other: "#e0d0b0" });
    const peak = glassTower(toys, towerX, towerY - 2, base + high, 1.14);
    toys.light([towerX, towerY + 14, peak], 150, "#ffd08a", 0.6);
    loose.box(walnut, 1898, yOf(136, base), base, 26, 22, 20, 1.8);
    toys.put(wineCooler(), 1898, yOf(136, base + 20), { size: 1.35, z: base + 20 });
    toys.copy(glassSlipper(), placed(moved(146, 130.4, steps[2].up + 1.2), sized(2, 1.6, 1.6), spun(0.12)));
    toys.light([146, 142, steps[2].up + 16], 70, "#cfe8ff", 0.5);
};

export const layBallroom = (toys: Diorama): void => {
    Object.assign(toys, { floor: -24, top: 220 });
    const opening = softly([[960, top], [right, top], [right, bottom], [left, bottom], [left, top], [959, top]], 40);
    toys.loose.slab(wine, [[[-80, -80], [2000, -80], [2000, 1220], [-80, 1220]], opening], -4, base + 4, 2.4);
    toys.loose.tube(gilt, [...opening, opening[0]].map(([x, y]): Vec => [x + Math.sign(x - 960) * 1.4, y + Math.sign(y - 600) * 1.4, base - 0.4]), 1.7, 6);
    layFloor(toys);
    layGloss(toys);
    layGarden(toys);
    layWalls(toys);
    layStair(toys);
    layOrchestra(toys);
    laySociety(toys);
    layCorners(toys);
    toys.light([577, 168, 110], 300, "#ffc27c", 0.7);
    toys.light([744, 200, 46], 250, "#7ea6ff", 0.3);
};

const stepsOf = [-2, -1, 0, 1, 2] as const;
const reaches = { baton: [66, 48, 20, 17], violin: [86, 48, 20, 2], cello: [94, 78, -5, -4], bass: [86, 74, 4, -3], harp: [56, 46, 2, 10], piano: [56, 42, 2, 13] } as const;
const arms = players.map((player, at) => ({
    ...player,
    lift: ["cello", "harp", "piano"].includes(player.part) ? seatHigh(player.size) : player.part === "baton" ? 5 : 0,
    poses: stepsOf.map((step) => ({ key: `ball arm ${at} ${step}`, box: reaches[player.part], floats: true, build: ({ loose }: Diorama): void => loose.within(placed(sized(player.size, player.size * 0.8, player.size * 0.8), spun(player.turn)), () => playingArm(loose, player, step)) })),
}));
const chandelier = { key: "ball chandelier", box: [74, 100, 27] as const, build: (toys: Diorama): void => toys.put(hangingLamp(3), 0, 0, { size: 1.6, z: 0 }) };
const bell = { key: "ball horn", box: [104, 110, 64, -14] as const, build: (toys: Diorama): void => toys.put(gramophoneHorn(), 0, 0, { size: horn.size, z: 0 }) };
const listener = { key: "ball dog", box: [80, 90, 16] as const, build: (toys: Diorama): void => toys.put(dog(0, "sit"), 0, 0, { size: 1.05, turn: -2.6 }) };
const fanned = { key: "ball fan", box: [60, 60] as const, build: (toys: Diorama): void => toys.copy(foldingFan(), sized(1.7, 1.5, 1.5), "#c9566a", "#e6c070") };
const [fanX, fanY, fanZ] = spotOf(people[4], 1);
const flakes = Array.from({ length: 64 }, (_, flake) => ({ pane: panes[(flake * 7) % panes.length], across: luck(flake, 1), late: luck(flake, 2), pace: 0.012 + 0.012 * luck(flake, 3), wide: 1.1 + luck(flake, 4) }));
const drawSnowfall = (context: Paint, now: number): void => {
    context.fillStyle = "rgba(214, 228, 255, 0.85)";
    context.beginPath();
    for (const { pane, across, late, pace, wide } of flakes) {
        const down = (late + (now * pace) / 60) % 1;
        const x = pane.x + 3 + (pane.wide - 6) * across + 2.4 * Math.sin(now / 900 + late * 9);
        const y = pane.y + 2 + (pane.high - 4) * down;
        context.moveTo(x + wide, y);
        context.arc(x, y, wide, 0, whole);
    }
    context.fill();
};
export const liveBallroom = (context: Paint, now: number, lively: number): void => {
    drawSnowfall(context, now);
    for (const [index, x] of [400, 960, 1520].entries()) {
        context.save();
        context.translate(x + Math.sin(now / 900 + index * 1.4) * 60 * lively, 590 + Math.cos(now / 1250 + index) * 26 * lively);
        context.scale(1, 0.74);
        context.globalAlpha = 0.16 + 0.12 * lively;
        drawGlow(context, 0, 0, 400, "#ffcf86");
        context.restore();
    }
    context.globalAlpha = 1;
    inMood(candlelight, () => {
        for (const player of arms) {
            const stroke = 2 * lively * Math.sin(now / player.pace + player.late * 3);
            const step = Math.round(stroke);
            const [slideX, slideY] = strokeOf(player);
            const pose = player.poses[step + 2];
            drawToy(context, pose.key, player.x + slideX * (stroke - step), player.row - 0.75 * player.lift + slideY * (stroke - step), pose.box, pose.build, { steady: true, floats: true, others: () => player.poses });
        }
        const swell = 1 + 0.035 * lively * Math.sin(now / 140);
        context.save();
        context.translate(horn.x, horn.row - 30);
        context.scale(swell, swell);
        drawToy(context, bell.key, 0, 30, bell.box, bell.build, { steady: true, floats: true });
        context.restore();
        showToy(context, listener, 520, 143, { turn: 0.07 * lively * Math.sin(now / 420) });
        for (let note = 0; note < 4; note++) {
            const share = (now / 2400 + note / 4) % 1;
            context.globalAlpha = lively * Math.sin(share * Math.PI);
            showToy(context, noteToy, horn.x + 52 + share * 104, 60 + Math.sin(share * 5 + note * 2) * 14 + share * 22, { size: 0.5, turn: 0.3 * Math.sin(share * 9 + note) });
        }
        context.globalAlpha = 1;
        showToy(context, fanned, fanX, fanY - 0.75 * fanZ, { turn: 0.5 + 0.4 * lively * Math.sin(now / 210) });
        for (const [x, low, late] of [[577, 84, 0], [1420, 50, 1.3]] as const) {
            drawGlow(context, x, low - 26, 96, "#ffca7e");
            context.save();
            context.translate(x, -120);
            context.rotate(0.045 * lively * Math.sin(now / 900 + late));
            drawToy(context, chandelier.key, 0, low + 120, chandelier.box, chandelier.build, { steady: true, floats: true });
            context.restore();
        }
    });
    const glint = Math.max(0, Math.sin(now / 620)) ** 6;
    context.fillStyle = alpha("#f4fbff", 0.9 * glint);
    context.beginPath();
    for (let tip = 0; tip < 8; tip++) context.lineTo(163 + Math.cos((tip * Math.PI) / 4) * (tip % 2 ? 1.6 : 9 * glint), 101 + Math.sin((tip * Math.PI) / 4) * (tip % 2 ? 1.6 : 9 * glint));
    context.fill();
};

const seats = { size: 2.15, turns: [-0.6, -0.36, -0.14, 0.12, 0.34, 0.58] } as const;
const frames = seats.turns.map((turn, kind) => ({ key: `ball chair ${kind}`, box: [112, 108, 1, 22] as const, build: (toys: Diorama): void => toys.put(chair(1), 0, yOf(0, 27), { size: seats.size, turn, z: 3, tint: of(["#c98f4e", "#bf8446", "#d09858"], kind) }) }));
const stand = (colour: string) => ({
    key: `ball stand ${colour}`,
    box: [112, 112] as const,
    build: ({ loose }: Diorama): void => {
        loose.lathe(wine, 0, 2.2, 0, eased([[0, 0], [43, 0], [43, 3], [0, 3]], [0, 0, 1.4, 0]), 72);
        loose.tube({ kind: "enamel", colour }, Array.from({ length: 73 }, (_, at): Vec => [Math.cos((at / 72) * whole) * 41, 2.2 + Math.sin((at / 72) * whole) * 41, 2.6]), 2.6, 10);
    },
});
const cushion = (colour: string) => ({ key: `ball cushion ${colour}`, box: [70, 60] as const, floats: true, build: (toys: Diorama): void => toys.put(chairCushion(), 0, yOf(0, 27), { size: seats.size, z: 27, tint: colour === colours.accent ? colour : mixed(colour, "#1e1826", 0.55), other: "#e6c070" }) });
export const readySeats = (context: Paint, tones: readonly string[]): void => inMood(candlelight, () => void keepToys(context, [noteToy, ...frames, ...tones.flatMap((tone) => [stand(tone), cushion(tone)])], 1, true));
export const drawSeat = (context: Paint, x: number, y: number, size: number, taken: string | null, share: number): boolean => {
    const frame = frames[Math.floor(luck(x * 0.31, y * 0.17) * frames.length)];
    let isDrawn = true;
    const base = context.globalAlpha;
    const lay = ({ key, box, build, floats }: Wanted, strength = 1): void => {
        context.globalAlpha = base * strength;
        isDrawn = drawToy(context, key, 0, 0, box, build, { steady: true, floats, others: () => frames }) && isDrawn;
    };
    const inBoth = (part: (colour: string) => Wanted): void => {
        if (!taken || share < 1) lay(part(colours.accent));
        if (taken && share > 0) lay(part(taken), share);
    };
    swell(context, x, y, size, () => inMood(candlelight, () => {
        inBoth(stand);
        lay(frame);
        inBoth(cushion);
    }));
    context.globalAlpha = base;
    return isDrawn;
};

import { clamp } from "../../Geometry.ts";
import { shade } from "../../Scenery.ts";
import { alpha } from "../../Theme.ts";
import { rabbit } from "../Beasts.ts";
import { clay } from "../Clay.ts";
import type { Look } from "../Folk.ts";
import { person } from "../Folk.ts";
import type { Place } from "../Front.ts";
import { cloudOf, flagToy, flatToy, Front, showToy, skies, standing } from "../Front.ts";
import { menhir } from "../GolemLand.ts";
import { bracken, dryWall, golfBag, golfClub, gorse, heather, highlandBody, highlandHead, piper, scotsPine, thistle, towerHouse } from "../Highlands.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { sheep } from "../IsleModels.ts";
import { bush, pine, rock, tuft } from "../Models.ts";
import type { Skin, Vec } from "../Mould.ts";
import { lumps, moved, placed, sized, spun } from "../Mould.ts";
import { farmhouse, footbridge, of } from "../Outdoors.ts";
import { brass, fieldstone, ink, luck, whole } from "../Props.ts";
import { marram } from "../Shores.ts";
import { drawBank, drawPlume, type Smoke, steam } from "../Smoke.ts";
import type { Wanted } from "../Toys.ts";
import { inMood } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const far = 2600;
const mistTone = "#ddcde2";

export const links = new Front({
    foot: 564,
    horizon: 306,
    seed: 21,
    sun: [470, 206, 30],
    sky: { ...skies.evening, bands: ["#656cc0", "#9a7ac8", "#e99bbb", "#ffd8ae"], haze: "#d3bfe0", reach: 9000, sun: ["#fff1cf", "#ffdfb4", 0.92], mood: { lamp: [-0.62, 0.42, 0.66], tint: [1.12, 0.98, 0.91], dome: [0.46, 0.43, 0.54], front: 1.35, exposure: 1.05, contrast: 1.05 } },
});
const { eye, high } = links;
const spotAt = (px: number, row: number, z = 0): Vec => {
    const grown = (high - z) / (row - eye);
    return [960 + (px - 960) * grown, far - far * grown, z];
};
const spread = ({ toys: { loose } }: Place, skin: Skin, [columns, rows]: readonly [number, number], spotOf: (across: number, down: number) => readonly [px: number, row: number, up?: number], toneOf: (px: number, row: number, down: number) => Vec, closed = false): void => {
    loose.wear({ ...skin, colour: "#ffffff" });
    loose.weave(columns, rows, (column, line) => {
        const [across, down] = [column / (closed ? columns : columns - 1), line / (rows - 1)];
        const [px, row, up = 2] = spotOf(across, down);
        loose.dye(toneOf(px, row, down));
        loose.corner(...spotAt(px, row, up), 0, 0, 1);
    }, closed);
};

const [rough, moor, fringe, fringed, mown, striped, hem] = ["#6a8a42", "#7a784c", "#618f45", "#59863f", "#80ae55", "#709f4b", "#456d32"].map(colourOf);
const layField = (place: Place): void => {
    const strip = (left: number, right: number, half: number, round: number, up: number, toneOf: (px: number, row: number, down: number) => Vec, wave = 0): void =>
        spread(place, { kind: "felt", colour: "" }, [241, 7], (across, down) => {
            const end = (round / (right - left)) * 1.4;
            const px = left + (right - left) * (across < end ? end - end * Math.cos((across / end) * (Math.PI / 2)) : across > 1 - end ? 1 - end + end * Math.sin(((across - 1 + end) / end) * (Math.PI / 2)) : across);
            const tall = half * Math.sqrt(Math.max(0, 1 - (Math.max(0, left + round - px, px - right + round) / round) ** 2));
            return [px, 540 + (down * 2 - 1) * tall + (wave ? 4 + wave * lumps(px / 130, down * 3, 2) : 0), up];
        }, toneOf);
    strip(64, 1866, 97, 84, 1, (px, _row, down) => blend(Math.floor((px + 40) / 60) % 2 ? fringe : fringed, hem, 0.5 * smooth(0.78, 1, Math.abs(down * 2 - 1))), 7);
    strip(155, 1765, 61, 61, 2, () => hem);
    strip(160, 1760, 56, 56, 3, (px) => (Math.floor((px - 160) / 60) % 2 ? mown : striped));
    const { loose } = place.toys;
    const { grown } = place.at(240, 540);
    spread(place, clay(""), [2, 2], (across, down) => [238.5 + across * 3, 496 + down * 88, 4], () => colourOf("#f3ead9"));
    for (const row of [494, 586]) {
        const [x, y] = spotAt(240, row, 6);
        loose.ball({ kind: "enamel", colour: "#c4453c" }, x, y, 6, 6 * grown);
    }
};

const layFar = (place: Place): void => {
    place.range([[-240, 262], [40, 214], [220, 176], [330, 190], [470, 246], [620, 218], [800, 168], [960, 204], [1130, 226], [1330, 160], [1480, 142], [1640, 186], [1830, 210], [2160, 190]], 11000, { colour: "#7f8fd0", soft: 16, rough: 0.5, kind: "felt", deep: 130 });
    place.range([[-240, 214], [-20, 228], [180, 262], [420, 274], [600, 262], [860, 252], [1040, 222], [1200, 206], [1420, 250], [1620, 226], [1800, 186], [1960, 200], [2160, 240]], 7000, { colour: "#7779b4", snow: "#a676b4", line: 0.6, soft: 18, rough: 0.5, kind: "felt", deep: 170 });
    place.range([[-240, 200], [-40, 212], [120, 236], [330, 288], [560, 296], [760, 280], [900, 268], [1120, 290], [1360, 296], [1560, 272], [1760, 250], [2160, 212]], 4600, { colour: "#687864", snow: "#a05f9c", line: 0.5, soft: 20, rough: 0.55, kind: "felt", deep: 190 });
    place.water(["#eec4c8", "#b3a3d2", "#8a93cc", "#7487c0"], 316, { end: 430, mirror: [[470, 90, 70, "#ffe9c2", 0.85]] });
    place.range([[-240, 246], [-60, 258], [90, 288], [260, 316], [420, 326], [640, 324], [800, 313], [930, 296], [1040, 288], [1150, 298], [1270, 312], [1420, 321], [1560, 327], [2160, 330]], 3300, { colour: "#5f7a42", snow: "#964f8c", line: 0.5, soft: 16, rough: 0.6, kind: "felt", deep: 560 });
};

const shoreAt = (px: number): number => 364 + 32 * smooth(430, 760, px) - 14 * smooth(1500, 1900, px) + 3 * Math.sin(px / 61);
const layWall = ({ toys }: Place, from = -60, to = 1980): void => {
    const scale = high / (421 - eye);
    const pxAt = (x: number): number => 960 + (x - 960) / scale;
    dryWall(toys, spotAt(-50, 421)[0], spotAt(1996, 421)[0], scale, (x) => spotAt(0, 421 + 2 * Math.sin(pxAt(x) / 170))[1], (x) => pxAt(x) > from && pxAt(x) < to);
};

const sods = ["#8a7a4c", "#776a40", "#988755", "#6f7440", "#82904c"];
const layBunker = (place: Place, px: number, row: number, wide: number, tall: number, wall: number, seed: number): void => {
    const { loose } = place.toys;
    const rim = (turn: number): number => 1 + 0.09 * lumps(Math.cos(turn) * 2.4 + seed, Math.sin(turn) * 2.4, seed) + 0.05 * lumps(Math.cos(turn) * 9, Math.sin(turn) * 9 + seed, 3);
    const [sand, damp] = ["#ecd3a4", "#c9a877"].map(colourOf);
    spread(place, { kind: "sand", colour: "" }, [72, 12], (across, down) => {
        const [turn, reach] = [across * whole, Math.min(1, down * 1.08) * rim(across * whole)];
        return [px + Math.cos(turn) * wide * reach, row + Math.sin(turn) * tall * reach, down === 1 ? -1 : 2.4];
    }, (atX, atRow, down) => blend(sand, damp, clamp(0.24 + 0.5 * smooth(-0.1, -0.9, (atRow - row) / tall) + 0.5 * lumps(atX / 34, atRow / 9, seed) + 0.5 * smooth(0.86, 1, down), 0, 1)), true);
    const baseOf = (turn: number, grown = 1): Vec => spotAt(px + Math.cos(turn) * wide * rim(turn) * grown, row + Math.sin(turn) * tall * rim(turn) * grown);
    for (let furrow = 0; furrow < 7; furrow++) {
        const reach = 0.3 + furrow * 0.095;
        loose.tube({ kind: "sand", colour: "#d3b482" }, Array.from({ length: 19 }, (_, step): Vec => { const turn = 0.35 + (step / 18) * (Math.PI - 0.7); const [x, y] = baseOf(turn, reach); return [x, y, 2.4]; }), 1.1, 5);
    }
    const { grown } = place.at(px, row);
    const tallAt = (turn: number): number => wall * grown * Math.max(0, Math.sin(turn - Math.PI)) ** 0.5 * (1 + 0.1 * lumps(turn * 2, seed, 4));
    const thick = 6.6 * grown;
    for (let layer = 0; layer * thick < wall * grown; layer++) for (let sod = 0; sod < 15; sod++) {
        const [from, to] = [0, 1].map((end) => Math.PI * (1.03 + ((sod + end + (layer % 2 ? 0.5 : 0) - end * 0.05) / 15.5) * 0.94));
        if (tallAt((from + to) / 2) < (layer + 0.4) * thick) continue;
        loose.tube({ kind: "felt", colour: of(sods, Math.floor(luck(seed + layer, sod) * 4.99)) }, [0, 0.33, 0.66, 1].map((share): Vec => { const [x, y] = baseOf(from + (to - from) * share); return [x, y - layer * 1.6 * grown, (layer + 0.5) * thick]; }), thick * (0.56 + 0.08 * luck(sod, layer)), 8);
    }
    loose.tube({ kind: "grass", colour: "#7c9c4c" }, Array.from({ length: 34 }, (_, step): Vec => { const turn = Math.PI - 0.12 + (step / 33) * (Math.PI + 0.24); const [x, y] = baseOf(turn, 1.02); return [x, y - 5 * grown, tallAt(turn) + 1.6 * grown]; }), 4.6 * grown, 8);
    const [lip, slope] = ["#76984a", "#6c8545"].map(colourOf);
    loose.wear({ kind: "grass", colour: "#ffffff" });
    loose.weave(44, 8, (column, line) => {
        const [turn, out] = [Math.PI - 0.24 + (column / 43) * (Math.PI + 0.48), line / 7];
        const [x, y] = baseOf(turn, 0.98 + out * 0.5);
        loose.dye(blend(lip, slope, Math.min(1, out * 1.3)));
        loose.corner(x, y - out * 90 * grown - 8 * grown, tallAt(turn) * (1 - out * out) ** 1.4 + 3 * (1 - out) - out * 2, 0, -0.5 * out, 1);
    });
};

const layBurn = (place: Place): void => {
    const banks: readonly Vec[] = [[1996, 716, 26], [1880, 738, 34], [1772, 776, 44], [1700, 834, 54], [1664, 900, 64], [1610, 968, 78], [1530, 1036, 96], [1440, 1120, 124]];
    const at = (share: number): Vec => { const part = Math.min(banks.length - 2, Math.floor(share * (banks.length - 1))); const rest = share * (banks.length - 1) - part; const soft = rest * rest * (3 - 2 * rest) * 0.4 + rest * 0.6; return [0, 1, 2].map((axis) => banks[part][axis] + (banks[part + 1][axis] - banks[part][axis]) * soft) as unknown as Vec; };
    const [deep, light, pale] = ["#5f86a8", "#9db4cf", "#e9cfd6"].map(colourOf);
    const edgeOf = (across: number, down: number, more: number): readonly [number, number] => { const [px, row, half] = at(down); return [px + (across * 2 - 1) * (half * more + 7 * lumps(down * 26, across > 0.5 ? 4 : 9, 1)), row]; };
    spread(place, { kind: "clay", colour: "" }, [5, 60], (across, down) => [...edgeOf(across, down, 1.16), 1], () => colourOf("#7d6c4c"));
    spread(place, { kind: "water", colour: "" }, [9, 60], (across, down) => [...edgeOf(across, down, 1), 2], (px, row) => { const share = clamp(0.5 + 0.9 * lumps(px / 60, row / 16, 6), 0, 1); return share < 0.6 ? blend(deep, light, share / 0.6) : blend(light, pale, (share - 0.6) / 0.4); });
    for (let stone = 0; stone < 46; stone++) {
        const [share, side] = [(stone + luck(stone, 1)) / 46, stone % 2];
        const [px, row] = edgeOf(side, share, 1.12);
        if (row < 1030) place.put(stone % 5 ? fieldstone(stone) : rock(stone), px, row, { size: (0.5 + 0.7 * luck(stone, 2)) * (stone % 5 ? 1.1 : 0.7), turn: stone * 1.7, z: -3, tint: of(["#a59ca6", "#8f8794", "#b6aab0", "#99908f"], stone * 3) });
    }
    place.put(footbridge(0, 150), 1676, 892, { size: 1.5, turn: -0.12, tint: "#b3a7ad" });
};

const heathers = ["#b45fa6", "#a067ba", "#c983ba", "#93569c"];
const greens = ["#6f7f46", "#7d8a4c", "#667a44"];
const ferns = ["#7fa045", "#94ad4e", "#6c9440", "#b59a4a"];
const layNear = (place: Place): void => {
    layBunker(place, 772, 806, 168, 25, 52, 3);
    layBunker(place, 1262, 914, 132, 21, 44, 8);
    layBurn(place);
    place.put(golfBag(), 214, 972, { size: 1.72, turn: 0.06 });
    const skip = (px: number, row: number): boolean => Math.hypot((px - 772) / 250, (row - 790) / 78) < 1 || Math.hypot((px - 1262) / 200, (row - 900) / 70) < 1 || (px > 60 && px < 500 && row > 816 && row < 990) || px > 1560 - Math.max(0, row - 800) * 0.6 + (row < 800 ? 400 : 0) || (px > 1580 && row > 716) || (Math.abs(px - 960) < 180 && row < 710);
    place.strew([heather], 104, [-20, 668, 1940, 1030], { size: [1, 2.3], tints: heathers, others: greens, apart: 32, clumps: 1.4, turn: 1.6, skip: (px, row) => skip(px, row) || lumps(px / 190, row / 74, 5) < 0.06 });
    place.strew([bracken], 16, [-10, 690, 1930, 1026], { size: [1, 1.7], tints: ferns, others: ["#8a7a44"], apart: 92, clumps: 1.6, skip });
    for (const [variant, px, row, size] of [[1, 556, 812, 1.5], [0, 990, 838, 1.15], [2, 1076, 930, 1.5], [1, 1428, 914, 1.6], [0, 520, 1002, 1.9], [2, 60, 868, 1.5], [1, 1868, 1006, 1.9]] as const) place.put(thistle(variant), px, row, { size, tint: "#b765c9", turn: px });
    for (const [variant, px, row, size] of [[0, 70, 752, 1.5], [1, 690, 996, 1.6], [2, 1496, 760, 1.3], [0, 1902, 884, 1.7], [2, 1838, 690, 1]] as const) place.put(gorse(variant), px, row, { size, turn: px * 0.1 });
    for (const [variant, px, row] of [[0, 1560, 868], [3, 1800, 858], [1, 1770, 1010], [2, 1840, 780], [1, 40, 1000]] as const) place.put(bracken(variant), px, row, { size: 1.6, turn: px, tint: ferns[variant], other: "#8a7a44" });
    for (const [px, row, reach, count, seed] of [[772, 832, 176, 20, 1], [1262, 936, 138, 16, 2]] as const) for (let blade = 0; blade < count; blade++) {
        const share = (blade + 0.6 * luck(blade, seed)) / count - 0.5;
        place.put(blade % 3 ? tuft() : marram(blade), px + share * 2 * reach, row - 20 * Math.abs(share * 2) ** 3, { size: blade % 3 ? 1.2 + 0.6 * luck(blade, seed + 3) : 0.7, turn: blade * 2, tint: of(["#83a24a", "#94ad52", "#6f9142"], blade) });
    }
    place.strew([fieldstone, rock], 15, [0, 672, 1900, 1020], { size: [1, 1.8], tints: ["#8f8794", "#7f7784", "#99908f"], apart: 110, skip });
    const { x, y, grown } = place.at(858, 806);
    const { loose } = place.toys;
    loose.within(placed(moved(x, y, 1), sized(grown), spun(0.2, 1), spun(0.24, 0)), () => {
        loose.tube({ kind: "wood", colour: "#c69a66" }, [[0, 0, 0], [0, 0, 70]], 1.7, 7);
        loose.tube({ kind: "wood", colour: "#a8743f" }, [[-13, 0, 70], [13, 0, 70]], 2.1, 7);
        for (let tine = -4; tine < 5; tine++) loose.tube({ kind: "wood", colour: "#a8743f" }, [[tine * 2.9, 0, 70], [tine * 2.9, 5, 63]], 0.8, 5);
    });
};

export const layLinks = (place: Place): void => {
    const { toys } = place;
    toys.blades = 8;
    layFar(place);
    place.hill("#7f8a56", 1800, 341, 700, 1880, "grass", 0.04);
    place.put(towerHouse(), 1748, 350, { size: 0.96, tint: "#a99aae", other: "#8a9a62" });
    place.ground({ kind: "grass", colour: "#ffffff" }, {
        back: shoreAt,
        rough: 0,
        toneAt: (x, away) => {
            const tone = blend(rough, moor, clamp(0.1 + 1.5 * lumps(x / 330, away / 260, 3) + 0.6 * lumps(x / 80, away / 80, 6), 0, 0.85));
            return `rgb(${tone.map((part) => Math.round(part * 255)).join(", ")})`;
        },
    });
    for (const [variant, px, row, size] of [[1, 24, 384, 1.2], [0, 118, 376, 1.06], [2, 176, 382, 1]] as const) place.put(scotsPine(variant), px, row, { size });
    place.strew([pine, pine, scotsPine], 96, [-40, 311, 1960, 319], { size: [0.16, 0.34], tints: ["#4b6a58", "#5a7a5c", "#3f5f56"], apart: 9, clumps: 1.6, turn: 3, skip: (px) => (px > 790 && px < 1100) || (px > 1660 && px < 1840) });
    place.strew([rock, bush], 14, [1180, 320, 1300, 325], { size: [0.2, 0.42], tints: ["#8f8794", "#6b7f50"], apart: 9 });
    for (const [px, row, size] of [[214, 317, 0.2], [1386, 318, 0.22], [1430, 317, 0.17], [606, 317, 0.18]] as const) place.put(farmhouse(false), px, row, { size, tint: "#f6ebe4", other: "#7d7188" });
    place.put(farmhouse(true), 372, 380, { size: 1.12, turn: 0.06, tint: "#f0e4da", other: "#6f6478" });
    const { x, y, z, grown } = place.at(340, 384);
    toys.light([x, y + 26, z + 20 * grown], 90, "#ffc27a", 0.7);
    for (const [variant, px, row, size] of [[0, 868, 322, 0.52], [3, 900, 318, 0.56], [1, 938, 321, 0.5], [2, 832, 327, 0.5]] as const) place.put(menhir(variant), px, row, { size, tint: "#b7a8b8", turn: (px % 5) * 0.12 - 0.2 });
    for (const [variant, px, row, size, turn] of [[1, 470, 372, 1, 0.2], [0, 520, 368, 0.9, 2.8], [3, 566, 374, 1, 0.4]] as const) place.put(sheep(variant), px, row, { size, turn });
    place.strew([heather, tuft, bracken], 40, [-20, 392, 1940, 408], { size: [0.6, 1], tints: heathers, others: greens, apart: 30, skip: (px) => px > 600 && px < 780 });
    layField(place);
    layWall(place);
    place.strew([tuft, bracken, tuft], 60, [-20, 426, 1940, 434], { size: [0.7, 1.1], tints: ["#83a24a", "#94ad52", "#6f9142"], apart: 18, skip: (px) => px > 562 && px < 818 });
    layWeeds(place);
    layNear(place);
};
const layWeeds = (place: Place): void => {
    for (const [at, px] of [604, 641, 668, 706, 745, 772].entries()) place.put(at % 3 === 1 ? bracken(at) : tuft(), px, 428 + (at % 3) * 2, { size: at % 3 === 1 ? 0.8 : 1.05, tint: of(["#83a24a", "#94ad52", "#6f9142"], at), turn: at * 2.1 });
};
const layPiece = (place: Place): void => {
    place.ground(null, { rough: 0 });
    layWall(place, 560, 820);
    layWeeds(place);
};

const cow = (turn: number, flick: number): Wanted => ({ key: `links cow ${turn} ${flick}`, box: [180, 150, 58], floats: true, build: standing((toys) => {
    toys.put(highlandBody(), 8, -14, { size: 2, z: -6 });
    toys.put(highlandHead(flick), 0, 14, { size: 2.2, z: 62, turn: turn * 0.24 });
}, 0.12) });
const cows = [-2, -1, 0, 1, 2].flatMap((turn) => [0, 1].map((flick) => cow(turn, flick)));

type Swing = readonly [turn: number, hands: NonNullable<Look["hands"]>, grip: Vec, head: Vec];
const swings: readonly Swing[] = [
    [-0.3, [[[6.6, 5, 15], [-1.2, 9.6, 12.2]], [[6.8, 4, 15.6], [2.4, 9.4, 13.8]]], [1.8, 10, 13.4], [2.8, 12, -9.4]],
    [-0.24, [[[6.6, 5, 15], [-0.2, 9.6, 12.4]], [[6.8, 4, 15.6], [1.4, 9.4, 14]]], [0.8, 10, 13.6], [-3, 12, -8]],
    [0.3, [[[9.4, -1, 20], [8.2, 1, 28]], [[1, 8, 23], [-6.6, 3, 27.4]]], [-7.6, 2.4, 29], [-20, -6, 46]],
    [-0.4, [[[6, 5, 15], [-3, 9.6, 12.6]], [[7, 4, 15.6], [4.2, 9.4, 13.8]]], [3.6, 10, 13.4], [4.6, 11, -9.4]],
    [-0.62, [[[4, 7, 18], [2, 9.8, 18.6]], [[8.6, 3, 17], [8.4, 8.6, 19.4]]], [7.8, 9.4, 19.4], [28, 6, 14]],
    [-0.8, [[[1, 8, 23], [-6.6, 3, 28]], [[9.4, -1, 20], [8.4, 1, 28.6]]], [7.8, 2.4, 29.4], [14, -12, 48]],
    [-0.62, [[[9, 4, 25.4], [3.4, 8.8, 35.2]], [[8.6, 2, 15.5], [9.8, 5, 12.4]]], [9.8, 5.4, 13], [10, 7, -7]],
    [-0.1, [[[8.9, 0.6, 25.6], [9.7, 1.4, 32.4]], [[8.9, 0.6, 25.6], [10.4, 2, 33]]], [10.4, 2.6, 33], [20, -2, 52]],
];
const tall = 3.3;
const poses = Array.from({ length: (swings.length - 1) * 4 + 1 }, (_, step) => step / 4);
const aimOf = ([, , grip, head]: Swing): Vec => [head[0] - grip[0], head[1] - grip[1], head[2] - grip[2]];
const swungTo = (pose: number): Swing => {
    const [from, to, share] = [swings[Math.floor(pose)], swings[Math.ceil(pose)], pose % 1];
    const [grip, way] = [blend(from[2], to[2], share), blend(aimOf(from), aimOf(to), share)];
    const long = (Math.hypot(...aimOf(from)) * (1 - share) + Math.hypot(...aimOf(to)) * share) / Math.hypot(...way);
    const arm = (side: 0 | 1): readonly [Vec, Vec] => [blend(from[1][side][0], to[1][side][0], share), blend(from[1][side][1], to[1][side][1], share)];
    return [from[0] + (to[0] - from[0]) * share, [arm(0), arm(1)], grip, blend(grip, [grip[0] + way[0], grip[1] + way[1], grip[2] + way[2]], long)];
};
const golfer = (pose: number): Wanted => ({ key: `links golfer ${pose}`, box: [190, 250, 68, 6], floats: true, build: standing((toys) => {
    const [turn, hands, grip, head] = swungTo(pose);
    toys.put(person({ shirt: "#3f6e5a", trousers: "#a98b60", shoes: "#5b3d2e", head: "flat", hat: "#8d7a55", hair: "#8a4f2f", beard: "moustache", arms: pose > 6.5 ? "cheer" : "rest", hands }), 0, 0, { size: tall, turn });
    toys.loose.within(placed(sized(tall), spun(turn)), () => {
        golfClub(toys.loose, grip, head);
        for (const side of [-1, 1]) toys.loose.post(clay("#8f4652"), side * 3, 0, 3.4, 3.1, 4.4, 0.9);
        for (const [x, up] of [[-2.4, 19], [2.4, 19], [0, 16.4], [-2.4, 13.8], [2.4, 13.8]]) toys.loose.within(placed(moved(x, 5.1, up), spun(Math.PI / 4, 1)), () => toys.loose.box(clay("#d9b060"), 0, 0, -1.2, 2.4, 0.9, 2.4, 0.3));
    });
}, 0.1) });
export const drawSwing = (context: Paint, since: number, over: number | null, now: number): boolean => {
    const along = (from: number, long: number): number => clamp((since - from) / long, 0, 1);
    const pose = over !== null ? 6 + clamp(over / 180, 0, 1) : since < -660 ? clamp(1.2 - Math.abs((now % 2600) - 300) / 250, 0, 1) : 1 + along(-660, 430) ** 0.7 + along(-85, 85) ** 1.6 + 2 * along(0, 150) + along(950, 260);
    links.cast(context, 190, 524, 62, 150, { strength: 0.42 });
    let isDrawn = false;
    inMood(links.mood, () => void (isDrawn = showToy(context, golfer(Math.round(pose * 4) / 4), 188, 522, { others: () => poses.map(golfer) })));
    return isDrawn;
};

const sleeper = (breath: number): Wanted => ({ key: `links caddie ${breath}`, box: [190, 110, 30], floats: true, build: standing((toys) => toys.loose.within(placed(sized(2.6), moved(0, 0, 8), spun(0.62, 0), spun(Math.PI / 2, 1), moved(0, 0, -24)), () => {
    toys.put(person({ build: 2, asleep: true, arms: "lap", shirt: "#7a5a72", trousers: "#6d6a5c", shoes: "#4a372c", head: "short", hair: "#d9c9b0", beard: "full", hands: [[[9, 4, 16], [2.6, 9.6 + breath * 0.3, 14]], [[9, 4, 16], [2.6, 9.6 + breath * 0.3, 12]]] }), 0, 0);
    toys.loose.ball(clay("#8a6a80"), 0, 5.4 + breath * 0.34, 14.6, 5.8, 3.4 + breath * 0.2, 6);
}), 0.12) });
const pipers = [-2, -1, 0, 1, 2].map((sway): Wanted => ({ key: `links piper ${sway}`, box: [76, 90, 36, 6], floats: true, build: standing((toys) => toys.loose.within(placed(sized(1.24), spun(sway * 0.018, 1)), () => piper(toys)), 0.06) }));
const hare = (leaps: boolean): Wanted => ({ key: `links hare ${leaps}`, box: [80, 66, 20], floats: true, build: standing((toys) => toys.put(rabbit(0, leaps), 0, 0, { size: 1.3, turn: 0.4 }), 0.12) });

const drifts = [[470, 128, 0.62], [1010, 112, 0.46], [1640, 124, 0.72], [2230, 118, 0.54]].map(([home, row, size], at) => ({ home, row, size, toy: { key: `links cloud ${at}`, box: [380, 200, 30, 10], floats: true, build: cloudOf(at, "#b39acb") } satisfies Wanted }));
export const drawLife = (context: Paint, now: number, ballX: number | null): boolean => {
    let isDrawn = true;
    const show = (...given: Parameters<typeof showToy>) => void (isDrawn = showToy(...given) && isDrawn);
    inMood(links.mood, () => {
        for (const { home, row, size, toy } of drifts) show(context, toy, ((home + now * 0.009 * size) % 2400) - 240, row, { size });
        const clear = context.globalAlpha;
        context.globalAlpha = clear * 0.62;
        for (const [home, row, wide, variant] of [[1000, 346, 420, 1], [1290, 342, 560, 0], [1660, 338, 600, 2], [2040, 344, 480, 3]] as const) drawBank(context, haar, variant, home + 34 * Math.sin(now / 9000 + home), row, wide, 62);
        context.globalAlpha = clear;
        drawPlume(context, steam, 410, 304, now, 0.42);
        shade(context, 1066, 292, 15, 3);
        show(context, pipers[Math.round(2 + 2 * Math.sin(now / 640))], 1064, 292, { others: () => pipers });
        const looks = ballX === null ? 0 : clamp(Math.round((ballX - 690) / 170), -2, 2);
        context.save();
        context.beginPath();
        context.rect(560, 200, 260, 206);
        context.clip();
        show(context, cow(looks, Number(now % 3700 < 240)), 690, 402, { others: () => cows });
        context.restore();
        show(context, sleeper(Math.round(2.5 + 2.5 * Math.sin(now / 900))), 206, 896, { others: () => Array.from({ length: 6 }, (_, breath) => sleeper(breath)) });
    });
    const hop = (now % 9000) / 900;
    const jumps = clamp(hop - 5.5, 0, 1) - clamp(hop - 8, 0, 1);
    const leaps = jumps > 0 && jumps < 1;
    inMood(links.mood, () => show(context, hare(leaps), 1068 + 70 * jumps, 760 - (leaps ? 16 * Math.abs(Math.sin(jumps * whole)) : 0), { others: () => [true, false].map(hare) }));
    return links.layer(context, "blindStop wall", "links", layPiece, [580, 360, 800, 408]) && isDrawn;
};

const turns = 24;
const ballToy = (turn: number): Wanted => flatToy(`links ball ${turn}`, [56, 56], (mould) => {
    mould.ball(clay("#564c62"), 0, 0, -9, 24, 24, 12);
    mould.within(spun((turn / turns) * whole), () => {
        mould.ball({ kind: "enamel", colour: "#fffaf0" }, 0, 0, 0, 22.8);
        for (const [tilt, count] of [[0, 1], [0.34, 6], [0.68, 12], [1.02, 18]]) for (let pit = 0; pit < count; pit++) mould.within(placed(spun(((pit + 0.5 * tilt) / count) * whole), spun(tilt, 1)), () => mould.ball(clay("#e6dde0"), 0, 0, 22.5, 2.5, 2.5, 0.5));
        mould.tube(clay("#a08fb6"), Array.from({ length: 9 }, (_, step): Vec => { const [atX, atY] = [(step - 4) * 2.7, 9.4]; return [atX, atY, Math.sqrt(22.6 ** 2 - atX ** 2 - atY ** 2)]; }), 1.1, 6);
    });
});
export const drawRoller = (context: Paint, x: number, y: number): boolean => showToy(context, ballToy(((Math.round(((x - 240) / 24 / whole) * turns) % turns) + turns) % turns), x, y, { others: () => Array.from({ length: turns }, (_, turn) => ballToy(turn)) });

const pole = flatToy("links pole", [44, 200, 78], (mould) => {
    mould.ball(ink, 0, 3, -6, 17, 7, 3);
    mould.tube({ kind: "enamel", colour: "#fbf3e4" }, [[0, 3, 0], [0, -162, 0]], 2.7, 10);
    mould.ball(brass, 0, -164, 0, 5);
});
export const drawPole = (context: Paint, x: number, y: number, colour: string, now: number): boolean => showToy(context, pole, x, y) && flagToy(context, colour, x + 2, y - 137, now, { wide: 66, high: 40, drop: 0, tip: 0.4 });

const haar: Smoke = ["#f8ecf5", "#a48fc4"];
let veil: OffscreenCanvas | undefined;
const veilOf = (): OffscreenCanvas => {
    if (veil) return veil;
    veil = new OffscreenCanvas(64, 64);
    const context = veil.getContext("2d")!;
    const [across, down] = [context.createLinearGradient(0, 0, 63, 0), context.createLinearGradient(0, 0, 0, 64)];
    for (const [stop, share] of [[0, 0], [1, 1]] as const) across.addColorStop(stop, alpha(mistTone, share));
    for (const [stop, share] of [[0, 0], [0.12, 0.25], [0.24, 1], [0.76, 1], [0.88, 0.25], [1, 0]] as const) down.addColorStop(stop, alpha(mistTone, share));
    context.fillStyle = across;
    context.fillRect(0, 0, 64, 64);
    context.globalCompositeOperation = "destination-in";
    context.fillStyle = down;
    context.fillRect(0, 0, 64, 64);
    return veil;
};
const tiers = [[388, 120, 620, -150, 6, 0.62], [438, 170, 720, -110, 9, 0.85], [496, 190, 760, 40, 12, 0.72], [556, 190, 780, 60, 15, 0.72], [624, 180, 740, -120, 18, 0.85], [672, 120, 640, -170, 23, 0.55]] as const;
export const drawHaar = (context: Paint, fogX: number, reach: number, now: number): void => {
    const base = context.globalAlpha;
    context.drawImage(veilOf(), 0, 0, 63, 64, fogX, 424, reach, 232);
    context.drawImage(veilOf(), 63, 0, 1, 64, fogX + reach, 424, 1930 - fogX - reach, 232);
    for (const [tier, [row, high, wide, lead, pace, strong]] of tiers.entries()) {
        const span = 2300 - fogX - lead;
        const count = Math.round(span / 300);
        for (let bank = 0; bank < count; bank++) {
            const left = bank ? (((bank + 0.4 * luck(bank, tier)) * (span / count) - (now * pace) / 1000) % span + span) % span : 26 + 20 * Math.sin(now / 3300 + tier * 2);
            const size = 0.76 + 0.44 * luck(bank + 9, tier);
            context.globalAlpha = base * strong * (bank ? smooth(0, 160, left) * smooth(span, span - 200, left) : 0.86 + 0.14 * Math.sin(now / 2100 + tier));
            drawBank(context, haar, bank + tier, fogX + lead + left + (wide * size) / 2, row + 18 * (luck(bank, tier + 4) - 0.5) + 5 * Math.sin(now / 2600 + bank * 2), wide * size, high * size);
        }
    }
    context.globalAlpha = base;
};

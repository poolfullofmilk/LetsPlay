import { clamp } from "../../Geometry.ts";
import { arcOf, broad, cupola, dwelling, dwellings, flowers, hungLine, lisbonLamp, longBridge, openingsOf, sardineGrill, stonePine, swift, vineTrellis, wallCat, wallTail, wornPatch } from "../Alfama.ts";
import { agave } from "../DesertLand.ts";
import { focus } from "../Focus.ts";
import { crowd, person } from "../Folk.ts";
import type { Place } from "../Front.ts";
import { flatToy, Front, showToy, skies, splined, standing, toned } from "../Front.ts";
import { bloom } from "../GardenLand.ts";
import { radio } from "../Indoors.ts";
import { sailer } from "../LagoonLand.ts";
import { bush, tree, tuft } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { lumps, moved, placed, sized, spun } from "../Mould.ts";
import { laundry, of, softly } from "../Outdoors.ts";
import { archway, every, luck, skin } from "../Props.ts";
import { drawPlume } from "../Smoke.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, inMood } from "../Toys.ts";
import { tram } from "../Wheels.ts";

type Paint = CanvasRenderingContext2D;

export const alfama = new Front({ foot: 902, horizon: 640, tall: 1300, seed: 28, sky: { ...skies.evening, bands: ["#587fc0", "#8b9dcc", "#c0a3c0", "#e8b09f", "#ffd59a"], haze: "#dfb6a6", reach: 4800 } });

const [wallTop, wallEnd, back] = [486, 1188, 868];
const heart: Flat = [610, 742];
const lampSpot: Flat = [1838, 246];
const [clay, stone] = [(colour: string): Skin => skin("clay", colour), (colour: string): Skin => skin("stone", colour)];
const [iron, steel, dullSteel] = [skin("metal", "#4b4f58"), skin("metal", "#8b9096"), skin("metal", "#6f757c")];
const plaster = ["#d0a052", "#c98a7a", "#7c9cba", "#d8c49c", "#c77a5c", "#a3ae8c", "#c9a77a", "#8fa7a0"];
const roofs = ["#b8694a", "#a85e45", "#c07a55"];
const leaves = ["#6d8c4c", "#5f7d46", "#7f9a55"];

const slope = 0.134;
const streetAt = (px: number): number => 343 + slope * px;
interface House {
    px: number;
    row: number;
    away: number;
    size: number;
    kind: number;
    tone: number;
}
const terraces: readonly { away: number; size: number; up: number; from: number; row: readonly (readonly [kind: number, tone: number, gap?: number])[] }[] = [
    { away: 1850, size: 0.8, up: 170, from: -66, row: [[1, 1], [7, 3], [4, 0], [5, 2], [8, 4], [9, 5, 140], [0, 2], [7, 1], [3, 3], [5, 0], [10, 6]] },
    { away: 1350, size: 0.92, up: 90, from: -30, row: [[4, 3], [9, 4], [3, 2], [0, 5, 16], [7, 0], [10, 1], [1, 3], [2, 6], [8, 1, 22], [5, 4], [0, 2], [7, 3], [9, 0, 10]] },
    { away: 900, size: 1.05, up: 2, from: -58, row: [[2, 2], [5, 4], [0, 1], [9, 3, 32], [8, 4], [1, 5], [6, 3], [7, 2], [3, 1, 38], [5, 3], [4, 5], [9, 7], [0, 4, 26], [7, 3]] },
];
const houses = terraces.flatMap(({ away, size, up, from, row }) => {
    let at = from;
    return row.map(([kind, tone, gap = 0]): House => {
        const half = (dwellings[kind].wide * size) / 2;
        const px = at + gap + half;
        at = px + half + 1;
        return { px, row: streetAt(px) - up, away, size, kind, tone };
    });
});
const near: readonly House[] = [{ px: 78, row: 494, away: 420, size: 1.62, kind: 11, tone: 1 }, { px: 420, row: 509, away: 440, size: 1.36, kind: 10, tone: 3 }];
const trees: readonly (readonly [px: number, up: number, away: number, size: number, tint: string])[] = [
    [158, 96, 1240, 0.7, "#8f9f58"], [470, 96, 1240, 0.62, "#7c9450"], [526, 6, 860, 1.05, "#a98bc0"], [790, 4, 860, 0.8, "#8f9f58"], [906, 78, 1240, 0.8, "#7c9450"], [1120, 14, 900, 0.9, "#8f9f58"], [1166, -4, 860, 0.7, "#7c9450"],
];
const panes = [...houses, ...near].flatMap((house, place, all) => openingsOf(dwellings[house.kind]).flatMap(([kind, across, up, , high], at) => {
    const [low, tall] = kind === "b" ? [up + 9.6, high - 9.6] : [up, high];
    const [x, y] = [house.px + across * house.size, house.row - (low + tall / 2) * house.size];
    const isHidden = kind === "d" || kind === "W" || y > 466 || y < 84 || (x > 140 && x < 206 && y > 296 && y < 338) || luck(place + at * 5, 9) < 0.42
        || all.some((other, later) => later > place && Math.abs(other.px - x) < (dwellings[other.kind].wide * other.size) / 2 + 7 && y > other.row - (dwellings[other.kind].floors.length * 30 + 22) * other.size)
        || trees.some(([px, above, away, size]) => away < house.away && Math.abs(px - x) < 32 * size + 5 && Math.abs(streetAt(px) - above - 48 * size - y) < 34 * size + 7);
    return isHidden ? [] : [{ x, y, size: (tall * house.size) / 15, shape: ("ab".indexOf(kind) + 1) * 4, lit: luck(place * 7 + at, 5) * 58000 - 12000 }];
}));
const washing = hungLine([474, 432], [608, 428], 7, 12);
const passage: readonly Flat[] = [[0, 0], [1920, 0], [1920, 476], [480, 476], [480, 432], [463, 418], [463, 382], [453, 382], [453, 411], [421, 387], [362, 432], [145, 432], [145, 353], [129, 353], [129, 370], [0, 370]];

const plate = ({ toys }: Place, wear: Skin, loop: readonly Flat[], z: number, thick: number, round = 0.6): void => toys.loose.slab(wear, [loop], z, thick, round);
const layRiver = (place: Place): void => {
    const { loose } = place.toys;
    place.range([[1060, 626], [1180, 617], [1300, 624], [1430, 611], [1560, 622], [1700, 608], [1830, 620], [2000, 610]], 9000, { colour: "#80809c", rough: 0.35, soft: 26, deep: 700 });
    place.water(["#f3cba2", "#dba89f", "#a897b4", "#8186ac", "#6b78a0"], 641, { end: 764 });
    place.flat(() => loose.within(moved(1560, 633), () => longBridge(loose, place.tone("#b0503f", 3400), place.tone("#a89a8c", 3400))), 2000);
    for (const [px, row, size, turn] of [[1262, 704, 0.62, 0.3], [1508, 672, 0.34, -0.2], [1650, 716, 0.8, 0.2], [1862, 690, 0.5, -0.3]] as const) place.put(sailer(), px, row, { size, turn, tint: "#a5604c", other: "#ecd9bd" }, place.on(px, row, 1100));
    place.flat(() => plate(place, skin("foliage", place.tone("#74805a", 1500)), [[1180, 900], [1180, 769], [1290, 762], [1420, 766], [1560, 758], [1690, 765], [1820, 759], [1990, 767], [1990, 900]], -10, 10, 6), 990);
    for (const [px, eaves, away, size, kind, tone] of [[1232, 792, 920, 0.86, 8, 0], [1318, 782, 940, 0.8, 4, 2], [1414, 794, 920, 0.84, 7, 4], [1500, 783, 940, 0.8, 2, 3], [1604, 790, 920, 0.86, 6, 1], [1690, 781, 940, 0.8, 5, 7], [1800, 792, 920, 0.84, 3, 3], [1880, 784, 940, 0.8, 8, 2],
        [1246, 822, 560, 1.4, 4, 3], [1392, 832, 580, 1.36, 0, 4], [1494, 820, 560, 1.4, 3, 2], [1612, 830, 580, 1.36, 9, 0], [1722, 822, 560, 1.36, 8, 5], [1836, 831, 580, 1.36, 7, 1], [1930, 821, 560, 1.4, 5, 3]] as const) {
        const row = eaves + dwellings[kind].floors.length * 30 * size;
        place.put(dwelling(kind), px, row, { size, tint: toned(plaster[tone], "#8d7f9c", 0.3), other: toned(of(roofs, kind + tone), "#8d7f9c", 0.16) }, place.on(px, row, away));
    }
    for (const [px, row, size] of [[1338, 846, 0.8], [1558, 850, 0.7], [1664, 852, 0.6], [1786, 846, 0.86]] as const) place.put(tree(px % 4), px, row, { size, tint: "#75864f" }, place.on(px, row, 460));
};

const clouded = (mould: Mould, kind: number): void => {
    for (let puff = 0; puff < 13; puff++) {
        const share = puff / 12 - 0.5;
        const high = (13 + 19 * luck(puff, kind)) * (1 - 2.3 * share * share);
        mould.blob(skin("cotton", "#f2c6b6"), share * 262 + 8 * luck(puff, 3), 20 - high * 0.72 + 3 * Math.sin(puff * 2.1 + kind), 6 * luck(puff, 9), 30 - 44 * share * share, high, 15, 0.12, puff + kind * 13, 2.6, 30);
    }
};
const layTown = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    if (!focus.weather) for (const [px, row, size] of [[246, 118, 1], [30, 96, 0.7], [430, 152, 0.6]]) place.flat(() => loose.within(placed(moved(px, row), sized(size)), () => clouded(loose, Math.round(px / 40))), 3300);
    place.flat(() => plate(place, skin("foliage", place.tone("#7d8a58", 2500)), [[-140, 560], [-140, 150], [60, 112], [240, 150], [420, 170], [600, 236], [800, 322], [1000, 420], [1180, 500], [1180, 560]], -40, 30, 8), 2500);
    place.put(cupola(), 231, 212, { size: 1.02 }, place.on(231, 212, 2050));
    for (const [px, up, away, size, kind] of [[330, 226, 2300, 0.9, 2], [520, 206, 2300, 1.1, 2], [668, 160, 1700, 1.1, 1], [806, 100, 1500, 1.15, 0], [884, 60, 1100, 1.25, 2]] as const) place.put(stonePine(kind), px, streetAt(px) - up, { size }, place.on(px, streetAt(px) - up, away));
    for (const [px, up, away, size, tint] of trees) place.put(tree(Math.round(px / 9) % 4), px, streetAt(px) - up, { size, tint }, place.on(px, streetAt(px) - up, away));
    for (const { px, row, away, size, kind, tone } of [...houses, ...near]) place.put(dwelling(kind), px, row, { size, tint: plaster[tone], other: of(roofs, kind + tone) }, place.on(px, row, away));
    place.flat(() => {
        for (let step = 0; step < 13; step++) loose.box(stone(step % 2 ? "#c0ae96" : "#b3a18a"), 158, 362 - step * 7.4, -30 - step * 13, 25 - step * 0.4, 8, 30, 0.8);
        loose.box(iron, 146, 306, -40, 1.2, 92, 1.2, 0.4);
        plate(place, stone("#b09c84"), [[-130, 600], [-130, streetAt(-130)], [1176, streetAt(1176)], [1176, 600]], -70, 70, 1.6);
        for (let block = 0; block < 32; block++) loose.within(placed(moved(-110 + block * 40, streetAt(-110 + block * 40) + 1.6), spun(Math.atan(slope))), () => loose.box(stone(of(["#cdbca2", "#c2af94", "#d3c4ab"], block * 5 + (block >> 2))), 0, 0, -4, 39, 5.6, 8, 1.4));
        for (let px = 500; px < 880; px += 62) {
            const high = 487 - streetAt(px);
            loose.within(moved(px, 500), () => { plate(place, stone("#c8b69c"), archway(47, high + 4), 0, 1.6); plate(place, clay("#7a6a64"), archway(38, high), 0.9, 1.2); });
        }
        for (let vine = 0; vine < 78; vine++) {
            const [px, drop] = [480 + 500 * luck(vine % 26, 1), Math.floor(vine / 26)];
            loose.blob(skin("foliage", leaves[drop % 2]), px + drop * 1.6, streetAt(px) + 4 + drop * 5 * luck(vine % 26, 2), 4, 6 - drop, 5, 3, 0.4, vine, 1.8, 12);
        }
        for (let px = 108; px < 1170; px += 212) { loose.tube(iron, [[px, streetAt(px) + 4, -60], [px, streetAt(px) - 80, -60]], 1.5, 6); loose.tube(iron, [[px, streetAt(px) - 76, -60], [px, streetAt(px) - 73, -24]], 0.9, 5); }
        loose.tube(iron, [[-120, streetAt(-120) - 73, -26], [1168, streetAt(1168) - 73, -26]], 0.6, 4);
    }, 760);

    place.flat(() => {
        plate(place, clay("#c9b08e"), [[938, 520], [938, 447], [1112, 447], [1112, 520]], -60, 60, 1.6);
        loose.box(stone("#d3c4ab"), 1025, 429, -5, 180, 4.6, 9, 1.4);
        for (let post = 0; post < 23; post++) loose.box(stone("#d3c4ab"), 941 + post * 7.6, 439, -3, post % 11 ? 2.8 : 7, 16, 5, 1);
    }, 880);
    crowd(toys, ([[962, 0.3], [984, 0.1], [1034, -0.1], [1052, 0.2], [1092, 0]] as const).map(([px, turn]) => { const { x, y, z } = place.on(px, 446, 910); return [x, y, z, turn]; }), { seed: 5, size: 1.06, arms: ["rest", "wave", "lap"], heads: ["short", "bob", "cap", "straw", "bun"], shirts: ["#b0604c", "#c9a24f", "#5d8a86", "#d6c8aa"], up: -0.1 });
    place.put(stonePine(1), 1010, 448, { size: 1.24 }, place.on(1010, 448, 960));
    place.flat(() => {
        plate(place, clay("#b9a27e"), [[150, 560], [150, 450], [352, 450], [352, 560]], -70, 70, 1.6);
        loose.box(stone("#d3c4ab"), 252, 449, -72, 204, 5, 78, 1.4);
        plate(place, clay("#8a7468"), archway(27, 48).map(([x, y]) => [x + 326, y + 447]), 0, 1.4);
        plate(place, skin("painted", "#4f7484"), archway(21, 44).map(([x, y]) => [x + 326, y + 447]), 1, 1.4);
        loose.within(moved(256, 383, -66), () => vineTrellis(loose, 198, 66));
        loose.within(moved(258, 437, -24), () => sardineGrill(loose));
        for (let post = 0; post < 20; post++) loose.box(iron, 156 + post * 10.2, 463, 3, 1.4, 24, 1.4, 0.4);
        loose.box(iron, 252, 451, 2.6, 200, 2.4, 2.4, 0.8);
        for (const [pot, px] of [184, 306].entries()) loose.within(moved(px, 451, 2), () => flowers(loose, 0, 0, 2, 26, pot + 1));
        loose.tube(skin("wood", "#8b6a4a"), [[614, 520, 0], [612, 424, 0]], 2.2, 7);
        loose.tube(skin("cloth", "#e0d5bf"), washing.map(([px, row]): Vec => [px, row, 2]), 0.6, 4);
    }, 420);
    for (const [px, row, away, size, tint] of [[520, 486, 330, 1, "#7f9a4e"], [566, 492, 330, 0.8, "#93a553"], [640, 484, 360, 0.7, "#7f9a4e"]] as const) place.put(tree(px % 4), px, row, { size, tint }, place.on(px, row, away));
};

const layWall = (place: Place): void => {
    const { loose } = place.toys;
    const [left, [midX, midY]] = [-40, heart];
    plate(place, clay("#d6c3a4"), [[left, back + 4], [left, wallTop], [wallEnd, wallTop], [wallEnd, back + 4]], -30, 30, 0.6);
    const edgeAt = (turn: number): Flat => {
        const [x, y] = [Math.cos(turn), Math.sin(turn)];
        const far = Math.min(x > 0 ? (wallEnd - midX) / x : x < 0 ? (left - midX) / x : 1e9, y < 0 ? (wallTop + 3 - midY) / y : 1e9);
        return [midX + x * far, midY + y * far];
    };
    for (let ray = 0; ray < 17; ray++) {
        const [from, to] = [Math.PI + (ray * Math.PI) / 17, Math.PI + ((ray + 0.56) * Math.PI) / 17];
        plate(place, clay(ray % 2 ? "#d9bd86" : "#d3a58a"), [...arcOf(midX, midY, 158, from, to, 4), ...every(13, (step) => edgeAt(to + ((from - to) * step) / 12))], 0, 0.7, 0.2);
    }
    plate(place, clay("#e6dac2"), arcOf(midX, midY, 147).slice(1), 0, 1, 0.3);
    plate(place, clay("#cd8f6c"), arcOf(midX, midY, 137).slice(1), 0.7, 0.8, 0.3);
    for (const seam of [[[midX, midY - 137], [midX, midY + 137]], [[midX - 137, midY], [midX + 137, midY]], arcOf(midX - 190, midY, 130, -0.8, 0.8, 24), arcOf(midX + 190, midY, 130, Math.PI - 0.8, Math.PI + 0.8, 24)] satisfies Flat[][]) plate(place, clay("#8d5f4c"), broad(seam, 3.2), 1.4, 0.5, 0.2);
    for (const [colour, crest, lift, sway] of [["#93b0ae", "#dfd5be", 98, 0], ["#7198a4", "#cfc9b6", 56, 1.7], ["#5b7f92", "#b7bcae", 20, 3.1]] as const) {
        const wave = every(63, (step): Flat => { const x = left + (step / 62) * (wallEnd - left); return [x, back - lift - Math.sin(x / 130 + sway) * 16]; });
        const z = 1.8 + (98 - lift) * 0.014;
        plate(place, clay(colour), [...wave, [wallEnd, back + 4], [left, back + 4]], z, 0.8, 0.2);
        for (const [down, half] of [[9, 1.9], [19, 1.1]]) plate(place, clay(crest), broad(wave.map(([x, y]) => [x, y + down + 2.4 * Math.sin(x / 26 + down)]), half), z + 0.6, 0.5, 0.2);
    }
    for (const [x, y, size, turn] of [[236, 590, 1, -0.2], [300, 556, 0.72, 0.1], [962, 574, 0.92, 0.2], [1022, 610, 0.66, -0.1]] as const) loose.within(placed(moved(x, y, 0.8), sized(size, size, 1), spun(turn)), () => plate(place, clay("#44586c"), softly([[-30, -13], [-13, -10], [0, -1], [13, -10], [30, -13], [16, -3], [5, 5], [13, 17], [2, 9], [-9, 18], [-4, 5], [-15, -3]], 2), 0, 0.6, 0.2));
    for (const [spot, [x, y, wide, high]] of ([[66, 700, 50, 34], [1130, 548, 40, 26], [842, 512, 60, 15], [392, 850, 46, 13]] as const).entries()) loose.within(moved(0, 0, 2.8), () => wornPatch(loose, x, y, wide, high, spot));
    for (let slab = 0; slab < 21; slab++) loose.box(stone(of(["#c9b99f", "#bfae94", "#d2c3aa"], slab * 5 + (slab >> 2))), -12 + slab * 60, 481, -34, 58.6, 11, 42, 2.4);
    for (let block = 0; block < 25; block++) loose.box(stone(of(["#8f8478", "#998d80", "#867b70"], block * 5 + (block >> 1))), -10 + block * 49, 864, 0, 48, 13, 6, 2);
    loose.box(stone("#b3a28b"), 1194, 668, -36, 24, 404, 44, 3);
    loose.box(stone("#cbbba1"), 1194, 463, -40, 32, 12, 52, 3);
    loose.ball(stone("#cbbba1"), 1194, 449, -14, 10);
    for (let twig = 0; twig < 46; twig++) {
        const share = twig / 46;
        const [x, y] = [-26 + 156 * share + 14 * luck(twig, 1), 486 + (96 * (1 - share) ** 1.4 + 6) * luck(twig, 2)];
        loose.blob(skin("foliage", of(leaves, twig)), x, y, 8 + 6 * luck(twig, 3), 14 - 5 * share, 11 - 4 * share, 8, 0.4, twig, 1.9, 14);
        for (let petal = 0; petal < 4; petal++) loose.ball(clay(of(["#b0527f", "#c4688f", "#a3467a"], twig + petal)), x + (luck(twig, petal + 5) - 0.5) * 24, y + (luck(twig, petal + 9) - 0.5) * 18, 17 + 4 * luck(twig, petal + 13), 3.2, 2.8, 1.8);
    }
};
const layFence = ({ toys: { loose } }: Place): void => {
    const [left, top, low] = [1206, 650, 862];
    for (let line = 0; line < 48; line++) for (const way of [-1, 1]) {
        const start = left - (low - top) + line * 20.4;
        const [from, to] = [Math.max(left, start), Math.min(1960, start + low - top)];
        if (to > from) loose.tube(clay("#b49d9b"), [from, to].map((x): Vec => [x, way > 0 ? top + x - start : low - x + start, way]), 0.52, 4);
    }
    for (const [row, thick] of [[top, 2.8], [low - 3, 1.8]]) loose.tube(steel, [[1204, row, 0], [1970, row, 0]], thick, 8);
    for (let post = 0; post < 5; post++) { loose.box(steel, 1212 + post * 182, 756, -3.4, 7, 220, 7, 2.4); loose.ball(steel, 1212 + post * 182, 645, 0, 5.4); }
};

const layCourt = (place: Place): void => {
    const { loose } = place.toys;
    place.ground(skin("floor", "#66717c"), { back: () => 862, rough: 0, toneAt: (x, away) => toned("#6f7b86", "#566270", clamp(0.5 + 1.1 * lumps(x / 210, away / 150, 3), 0, 1)) });
    const laid = (wear: Skin, loop: readonly Flat[], z = 0.3): void => loose.slab(wear, [loop.map(([px, row]) => { const { x, y } = place.on(px, row, alfama.reachOf(row) - 2600); return [x, y]; })], z, 0.7, 0.2);
    const drawn = (wear: Skin, spots: readonly Flat[], half: number): void => laid(wear, broad(splined(spots.map(([x, y]): Vec => [x, y, 0]), 6).map(([x, y]) => [x, y]), half), 0.8);
    const [mark, chalk] = [skin("sand", "#d9d2c2"), skin("sand", "#a7adae")];
    const key = softly([[1490, 994], [1238, 994], [1296, 877], [1700, 877], [1742, 994], [1490, 994]], 12);
    laid(skin("floor", "#87594e"), key);
    laid(mark, broad(key, 2), 0.8);
    drawn(mark, [[746, 877], [718, 884], [696, 899], [686, 924], [684, 950], [694, 976], [712, 997]], 4.4);
    drawn(chalk, [[448, 943], [462, 937], [480, 938], [488, 946], [482, 955], [464, 957], [484, 959], [492, 967], [484, 976], [464, 978], [446, 972]], 2.6);
    drawn(chalk, [[953, 946], [965, 938], [985, 938], [995, 946], [989, 955], [969, 966], [951, 977], [999, 977]], 2.6);
    for (const [x, y] of [[100, 957], [160, 944.4], [160, 969.6], [220, 957], [280, 944.4], [280, 969.6]]) laid(chalk, broad(softly([[x, y - 11.6], [x + 27, y - 11.6], [x + 27, y + 11.6], [x - 27, y + 11.6], [x - 27, y - 11.6], [x, y - 11.6]], 3), 1.7));
    for (const [px, row, long] of [[130, 884, 1], [540, 890, 0.8], [1150, 900, 1.1], [1800, 910, 0.9]]) laid(skin("floor", "#4b5561"), broad([[px, row], [px + 22, row + 26 * long], [px + 6, row + 52 * long], [px + 40, row + 88 * long]], 1), 0.2);
    for (let weed = 0; weed < 30; weed++) { const px = 1180 * luck(weed, 1); place.put(tuft(), px, 875 + 3 * luck(weed, 2), { size: 0.7 + 0.5 * luck(weed, 3), tint: "#7f9a4e", turn: weed }); if (weed % 3 === 0) place.put(bloom(weed), px + 9, 876, { size: 0.7, tint: "#e0cfa2" }); }
    place.put(radio(2), 1240, 884, { size: 1.86, tint: "#4f7f8c" });
    place.put(agave(1), 1786, 880, { size: 1.24, z: 26 });
    place.put(bush(2), 1900, 876, { size: 0.9, tint: "#7f9a4e" });
    const pot = place.at(1786, 884);
    loose.lathe(clay("#b0664a"), pot.x, pot.y, pot.z, [[22, 0, 0, -1], [24, 0, 1, -0.2], [32, 30, 1, -0.2], [35, 30, 1, 0], [35, 36, 1, 0.4], [30, 36, 0, 1], [28, 30, -1, 0], [0, 30, 0, 1]], 28);
    place.flat(() => {
        loose.box(steel, 1716, 884, -30, 66, 9, 60, 3);
        loose.box(steel, 1715, 524, -9, 18, 714, 18, 5);
        for (const [row, wide] of [[171, 21], [848, 22], [862, 22]]) loose.box(dullSteel, 1715, row, -11, wide, 6, 22, 2.4);
    });
    place.flat(() => {
        const green = skin("metal", "#3f5450");
        const bent = (spots: readonly Flat[], thick: number): void => loose.tube(green, spots.map(([x, y]): Vec => [x, y, 0]), thick, 9);
        bent([[1876, 884], [1876, 232]], 4.4);
        bent([...arcOf(1857, 234, 19, 0, -Math.PI / 2, 8), [1846, 212], [1838, 212]], 3);
        bent(arcOf(1866, 246, 9, -0.6, 4.6, 14), 1.6);
        for (const [row, wide, high] of [[872, 22, 12], [860, 16, 12], [800, 13, 6], [250, 13, 6]]) loose.box(green, 1876, row, -wide / 2, wide, high, wide, 3);
    }, 90);
};
const layLisbon = (place: Place): void => {
    layRiver(place);
    layTown(place);
    place.flat(() => { layWall(place); layFence(place); }, 186);
    layCourt(place);
};

const cloud = (kind: number): Wanted => flatToy(`hoops cloud ${kind}`, [330, 74], (mould) => clouded(mould, kind));
const bird = (wing: number): Wanted => flatToy(`hoops swift ${wing}`, [40, 34], (mould) => swift(mould, wing));
const car: Wanted = { key: "hoops tram", box: [170, 116, 48], floats: true, build: standing((toys) => toys.put(tram(), 0, 0, { size: 1, tint: "#d9a02c", other: "#efe2c6" }), 0.05) };
const watcher = (pose: number): Wanted => ({ key: `hoops watcher ${pose}`, box: [62, 46, 23], floats: true, build: standing((toys) => {
    toys.put(person({ build: 2, head: "bun", hair: "#c5beb4", shirt: "#8a5f7c", glasses: true, arms: pose === 2 ? "cheer" : "clap", up: 0.05 }), 0, 0, { size: 1.5, z: -24, turn: [-0.55, -0.15, -0.3][pose] });
    toys.loose.box(skin("cloth", "#c4685a"), 0, 13, -2, 30, 9, 7, 3);
    toys.loose.box(skin("cloth", "#d9b45c"), 0, 17.6, 1.4, 27, 0.8, 1.2, 0.4);
}, 0.05) });
const griller: Wanted = { key: "hoops griller", box: [52, 84, 37], floats: true, build: standing((toys) => toys.put(person({ build: 2, head: "flat", hat: "#5a4d40", beard: "moustache", hair: "#4a3229", shirt: "#d6c8aa", apron: "#8d4a3c", arms: "reach" }), 0, 0, { size: 1.12, turn: -0.75 }), 0.05) };
const cloth = (kind: number): Wanted => ({ key: `hoops washing ${kind}`, box: [44, 46, -18], floats: true, build: standing((toys) => toys.put(laundry(kind), 0, 0, { tint: of(["#d9cdb8", "#5f86a4", "#c4685a", "#d2a24a", "#8fae9c"], kind * 2 + 1) }), 0.05) });
const cat = (blinks: boolean): Wanted => flatToy(`hoops cat ${blinks}`, [52, 64, 26], (mould) => wallCat(mould, blinks));
const tail: Wanted = flatToy("hoops tail", [40, 70, -28], wallTail);
const lamp = (isLit: boolean): Wanted => flatToy(`hoops lamp ${isLit}`, [44, 72, 6], (mould) => lisbonLamp(mould, isLit));
const bulb = (isLit: boolean): Wanted => flatToy(`hoops bulb ${isLit}`, [10, 20], (mould) => {
    mould.tube(iron, [[0, -9, 0], [0, 0, 0]], 0.6, 4);
    mould.ball(isLit ? { kind: "glow", colour: "#ffd27c", glow: 0.7 } : skin("glass", "#c9b9a4"), 0, 3, 0, 2.8, 3.4, 2.8);
});
const pane = (at: number): Wanted => flatToy(`hoops pane ${at}`, [19, 19], (mould) => mould.within(sized([0.986, 0.847, 1.532][at >> 2], 1), () => {
    const kind = at % 4;
    const dim: Skin = { kind: "glow", colour: "#c98048", glow: 0.2 };
    mould.box({ kind: "glow", colour: of(["#ffcf78", "#ffbe62", "#ffd993"], kind), glow: 0.45 }, 0, 0, 0, 10, 15, 1, 0.5);
    if (kind === 1) for (const side of [-1, 1]) mould.slab(skin("cloth", "#e6b478"), [[[side * 5, -7.5], [side * 0.8, -7.5], [side * 3.2, 0], [side * 3.4, 7.5], [side * 5, 7.5]]], 1, 0.8, 0.2);
    if (kind === 2) { mould.ball(dim, 1, 1.6, 1.4, 2.3, 2.6, 1); mould.slab(dim, [[[-2.6, 7.5], [-2, 4.6], [1, 3.4], [4, 4.6], [4.6, 7.5]]], 1, 0.8, 0.3); }
    if (kind === 3) { mould.box(dim, -1.4, 6, 1, 4, 3, 1, 0.4); mould.ball(dim, -1.4, 2.6, 1.2, 3, 2.8, 1); }
    mould.box(clay("#cdb48e"), 0, 0, 1.2, 1, 15, 0.9, 0.3);
    mould.box(clay("#cdb48e"), 0, -1.8, 1.2, 10, 1, 0.9, 0.3);
}));
const lights = every(12, pane);

let watched = { pose: 1, at: 0 };
const watchedAs = (pose: number, now: number): number => {
    if (pose !== watched.pose && Math.abs(now - watched.at) > 500) watched = { pose, at: now };
    return watched.pose;
};
const drawLife = (context: Paint, now: number, since: number, flying: boolean): void => {
    for (let swallow = 0; swallow < 5; swallow++) {
        const turn = now / (1500 + swallow * 170) + swallow * 1.9;
        context.save();
        context.translate(430 + swallow * 46 + Math.cos(turn) * (190 - swallow * 16), 176 + swallow * 22 + Math.sin(turn * 2) * 34);
        context.scale(clamp(Math.sin(turn) * -6, -1, 1), 1);
        showToy(context, bird([0, 1, 2, 1][Math.floor(now / 90 + swallow * 1.7) % 4]), 0, 0, { turn: Math.cos(turn * 2) * 0.3, size: 0.62 + 0.07 * swallow, others: () => every(3, bird) });
        context.restore();
    }
    showToy(context, watcher(watchedAs(since < 800 ? 2 : flying ? 0 : 1, now)), 41, 439.9, { others: () => every(3, watcher) });
    showToy(context, griller, 206, 450);
    drawPlume(context, "#e9dcd6", 256, 420, now, 0.58, { wind: 0.8 });
    for (let piece = 0; piece < 5; piece++) showToy(context, cloth(piece), ...washing[2 + piece * 2], { turn: 0.09 * Math.sin(now / 900 + piece * 0.8) + 0.03 * Math.sin(now / 370 + piece * 2), size: 0.82, others: () => every(5, cloth) });
};
const drawLights = (context: Paint, now: number, played: number, warm: number): void => {
    for (const [place, { x, y, size, shape, lit }] of panes.entries()) if (!place || played > lit) {
        const { key, box, build } = lights[shape + (place % 4)];
        drawToy(context, key, x, y, box, build, { floats: true, steady: true, size, others: () => lights });
    }
    for (const isLit of [false, true]) {
        context.globalAlpha = isLit ? warm : 1;
        if (isLit ? !warm : warm === 1) continue;
        for (const px of [196, 226, 256, 286]) showToy(context, bulb(isLit), px, 397, { others: () => [bulb(true), bulb(false)] });
        showToy(context, lamp(isLit), ...lampSpot, { others: () => [lamp(true), lamp(false)] });
    }
    context.globalAlpha = 1;
    const ride = 1010 - 0.0212 * Math.max(-2000, played);
    if (ride > -80) {
        context.save();
        context.beginPath();
        for (const [x, y] of passage) context.lineTo(x, y);
        context.clip();
        showToy(context, car, ride, streetAt(ride) + 1, { turn: Math.atan(slope), size: 0.74 });
        context.restore();
    }
    showToy(context, tail, 950, 480, { turn: 0.13 * Math.sin(now / 640) });
    showToy(context, cat(now % 5200 < 190), 936, 477, { others: () => [cat(true), cat(false)] });
};
export const drawLisbon = (context: Paint, now: number, played: number, since: number, warm: number, flying: boolean): boolean => {
    if (!alfama.layer(context, "hoops", "lisbon", layLisbon, undefined, true)) return false;
    inMood(alfama.mood, () => {
        for (const [drift, [x, y, size]] of ([[830, 128, 0.9], [1290, 172, 0.7], [1690, 112, 0.8]] as const).entries()) if (!focus.weather) showToy(context, cloud(drift), x + played * 0.005 * size, y, { size, others: () => every(3, cloud) });
        drawLife(context, now, since, flying);
        const dusk = clamp(played / 45000, 0, 1);
        context.save();
        context.globalCompositeOperation = "multiply";
        context.fillStyle = `rgb(${Math.round(255 - 52 * dusk)}, ${Math.round(255 - 56 * dusk)}, ${Math.round(255 - 18 * dusk)})`;
        context.fillRect(-60, -60, 2040, 1200);
        context.restore();
        drawLights(context, now, played, warm);
    });
    return true;
};

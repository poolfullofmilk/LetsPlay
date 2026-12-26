import { cat } from "../Beasts.ts";
import type { Look } from "../Folk.ts";
import { guest, person } from "../Folk.ts";
import type { Place, Sky } from "../Front.ts";
import { flatToy, Front, showToy, standing, toned } from "../Front.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { model, oak, tree } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun, still } from "../Mould.ts";
import { areca, candleFlower, coveredBridge, dragonBoat, flowerBoat, flowerTones, housePlans, quayTree, sampan, shopHouse, silks, strokes } from "../OldTown.ts";
import { flight, paperLantern, ringOf } from "../Outdoors.ts";
import { formed, lily, luck, whole } from "../Props.ts";
import type { Wanted } from "../Toys.ts";
import { inMood, keepToys } from "../Toys.ts";
import { bicycle } from "../Wheels.ts";
import { drawGlow } from "../../Theme.ts";

type Paint = CanvasRenderingContext2D;
const night: Sky = { bands: ["#071c2a", "#0c2b3a", "#13404a", "#23595a", "#4f7062"], haze: "#24545a", reach: 3000, sun: ["#ecdfba", "#3b7f86", 0.55], stars: 96, mood: { lamp: [-0.5, 0.42, 0.75], tint: [0.46, 0.62, 0.8], dome: [0.24, 0.33, 0.4], front: 1.5, contrast: 1.1, richness: 1.14, exposure: 1.04 } };
export const river = new Front({ foot: 900, horizon: 640, sky: night, sun: [206, 186, 28], seed: 63 });

const quay = { y: -159, high: 46, left: 764, right: 1264, back: -900 };
const homeRow = 810;
const homes = [
    [3, 74, 1.08, "#c39140", "#7a4236"], [1, 259, 1.1, "#a8704c", "#5f463e"], [0, 428, 1.1, "#c99b48", "#84493a"], [4, 664, 1.06, "#83947a", "#6d3f36"],
    [2, 1376, 1.1, "#c8963e", "#80463a"], [1, 1531, 1.1, "#b98a4a", "#74443a"], [0, 1746, 1.1, "#b9764c", "#6b4a40"], [4, 1906, 1.08, "#c79c50", "#7d4538"],
] as const;
const behind = [[0, 24, 762, 1], [2, 178, 774, 1.04], [4, 338, 764, 0.96], [3, 560, 770, 0.98], [2, 742, 756, 0.94], [0, 916, 748, 0.9], [4, 1096, 752, 0.96], [2, 1262, 760, 1], [3, 1450, 768, 0.96], [4, 1632, 764, 1.02], [2, 1822, 772, 1]] as const;
const palms = [[1, 198, 792, 0.96], [0, 548, 788, 0.9], [3, 578, 796, 0.94], [2, 742, 780, 1.1], [1, 1286, 782, 0.92], [2, 1306, 790, 1.06], [3, 1606, 792, 0.9], [0, 1636, 786, 1.02], [1, 1836, 790, 0.86]] as const;
const trees = [[0, 562, 819, 1.14, "#3f6f4a"], [1, 1648, 820, 1.02, "#48744a"]] as const;

const deepSilks = silks.map((silk) => toned(silk, "#10242c", 0.26));

const cell = 4;
const sheet = { left: -60, top: 804, wide: 510, high: 82 };
const mirrorOf = ({ toys, front: { eye, high } }: Place): Float32Array => {
    const [tones, nearest] = [new Float32Array(sheet.wide * sheet.high * 3), new Float32Array(sheet.wide * sheet.high).fill(Infinity)];
    for (const [{ floats, faces, corners, ends }, copies] of [...toys.copies, [toys.loose, [{ frame: still, tint: "#ffffff", other: "#ffffff", seed: 0 }]] as const]) {
        const [words, spots, large] = [new Uint32Array(floats.buffer), new Float32Array(corners * 3), [] as number[]];
        for (let end = 0; end < ends; end += 3) {
            const one = faces[end] * 6;
            const two = faces[end + 1] * 6;
            const three = faces[end + 2] * 6;
            if (Math.abs(floats[one] - floats[two]) + Math.abs(floats[one] - floats[three]) + Math.abs(floats[one + 2] - floats[two + 2]) + Math.abs(floats[one + 2] - floats[three + 2]) > cell) large.push(end);
        }
        for (const { frame: [a, b, c, d, e, f, g, h, i, j, k, l], tint, other } of copies) {
            const worn = [[1, 1, 1], colourOf(tint), colourOf(other)];
            const lay = (column: number, line: number, reach: number, corner: number) => {
                const at = line * sheet.wide + column;
                if (reach >= nearest[at]) return;
                nearest[at] = reach;
                const word = words[corner * 6 + 4];
                const glow = (words[corner * 6 + 5] >>> 16) & 255;
                const own = worn[word >>> 24];
                const light = (glow ? 0.55 + glow / 300 : 0.3) / 255;
                tones[at * 3] = (word & 255) * own[0] * light;
                tones[at * 3 + 1] = ((word >>> 8) & 255) * own[1] * light;
                tones[at * 3 + 2] = ((word >>> 16) & 255) * own[2] * light;
            };
            for (let corner = 0; corner < corners; corner++) {
                const x = floats[corner * 6];
                const y = floats[corner * 6 + 1];
                const z = floats[corner * 6 + 2];
                const reach = 1 - (e * x + f * y + g * z + h) / 2600;
                const px = (960 + (a * x + b * y + c * z + d - 960) / reach - sheet.left) / cell;
                const row = (eye + (high + i * x + j * y + k * z + l) / reach - sheet.top) / cell;
                spots[corner * 3] = px;
                spots[corner * 3 + 1] = row;
                spots[corner * 3 + 2] = reach;
                if (px >= 0 && row >= 0 && px < sheet.wide - 1 && row < sheet.high - 1) lay(Math.round(px), Math.round(row), reach, corner);
            }
            for (const end of large) {
                const [one, two, three] = [faces[end] * 3, faces[end + 1] * 3, faces[end + 2] * 3];
                const [ax, ay, bx, by, cx, cy] = [spots[one], spots[one + 1], spots[two], spots[two + 1], spots[three], spots[three + 1]];
                const [left, right, top, bottom] = [Math.max(0, Math.ceil(Math.min(ax, bx, cx))), Math.min(sheet.wide - 1, Math.floor(Math.max(ax, bx, cx))), Math.max(0, Math.ceil(Math.min(ay, by, cy))), Math.min(sheet.high - 1, Math.floor(Math.max(ay, by, cy)))];
                const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
                if (!area) continue;
                for (let line = top; line <= bottom; line++) for (let column = left; column <= right; column++) {
                    const second = ((column - ax) * (cy - ay) - (line - ay) * (cx - ax)) / area;
                    const third = ((bx - ax) * (line - ay) - (by - ay) * (column - ax)) / area;
                    if (second >= 0 && third >= 0 && second + third <= 1) lay(column, line, spots[one + 2] * (1 - second - third) + spots[two + 2] * second + spots[three + 2] * third, faces[end]);
                }
            }
        }
    }
    for (let at = 0; at < nearest.length; at++) if (nearest[at] === Infinity) tones[at * 3] = -1;
    return tones;
};

const smears: readonly Flat[] = [[0, -1.7], [-1, -1], [1, -0.6], [0, 0], [-1, 0.6], [1, 1], [0, 1.7]];
const layRiver = (place: Place): void => {
    const { loose } = place.toys;
    const tones = mirrorOf(place);
    const [near, far, under] = ["#08202a", "#1b3d42", "#0d2329"].map(colourOf);
    const seenAt = (px: number, row: number, plain: Vec): Vec => {
        const [column, line] = [Math.round((px - sheet.left) / cell), Math.round((row - sheet.top) / cell)];
        const at = (Math.min(sheet.high - 1, Math.max(0, line)) * sheet.wide + Math.min(sheet.wide - 1, Math.max(0, column))) * 3;
        return tones[at] < 0 ? plain : [tones[at], tones[at + 1], tones[at + 2]];
    };
    const [columns, rows] = [321, 92];
    loose.wear({ kind: "glow", colour: "#ffffff", glow: 0.62 });
    loose.weave(columns, rows, (column, line) => {
        const [px, row] = [-70 + (column / (columns - 1)) * 2060, 806 + 324 * (line / (rows - 1))];
        const share = Math.max(0, row - 868) / 262;
        const plain = row < 868 ? blend(under, far, smooth(850, 868, row) * 0.6) : blend(far, near, share ** 0.6);
        const wave = Math.sin(row * (0.62 - 0.4 * share) + 8 * lumps(px / 120, row / 30, 2));
        const [atX, atY, soft] = [px + (1 + 8 * share) * wave, row + (0.5 + 2 * share) * wave, 1.6 + 9 * share];
        const seen = smears.reduce((sum, [across, down]): Vec => { const [red, green, blue] = seenAt(atX + across * soft * 0.6, atY + down * soft, plain); return [sum[0] + red / smears.length, sum[1] + green / smears.length, sum[2] + blue / smears.length]; }, [0, 0, 0] as Vec);
        const broken = 0.42 + 0.58 * smooth(-0.24, 0.16, lumps(px / (26 + 60 * share), row / (2.8 + 5 * share), 7));
        const { x, y } = place.on(px, row, river.reachOf(row) - 2600);
        loose.dye(blend(plain, seen, broken * (0.95 - 0.4 * share)));
        loose.corner(x, y, 0.5, 0, 0, 1);
    });
};

const block = (variant: number): Mould => model(`chain block ${variant}`, (mould) => mould.box({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, -6, 0, [40, 34, 46][variant], 16, 14, 3.4));
const layQuay = ({ toys }: Place): void => {
    const { loose } = toys;
    const { y, high, left, right, back } = quay;
    loose.slab({ kind: "floor", colour: "#4d5450" }, [[[-1700, y], [left, y], [left, back], [right, back], [right, y], [3700, y], [3700, -3400], [-1700, -3400]]], -8, high + 8, 2);
    for (const [from, to] of [[-260, left], [right, 2200]]) for (let line = 0; line < 3; line++) for (let x = from + (line % 2) * 20, stone = 0; x < to - 20; stone++) {
        const seed = line * 97 + stone + Math.round(from);
        const [variant, tone] = [Math.floor(3 * luck(seed, 1)), Math.floor(4 * luck(seed, 2))];
        const wide = [40, 34, 46][variant];
        toys.copy(block(variant), placed(moved(Math.min(x + wide / 2, to - wide / 2 + 4), y + 2.4 * luck(seed, 3), line * 14.4 - 1), sized(1.02, 1, 1)), [["#2c4640", "#35504a", "#28403c", "#314a3f"], ["#4b5a58", "#56625c", "#435150", "#5b6259"], ["#66706a", "#5a6564", "#727568", "#606a66"]][line][tone]);
        x += wide;
    }
    for (const [from, to] of [[-260, left], [right, 2200]]) for (let x = from, stone = 0; x < to - 10; stone++) {
        const wide = Math.min(to - x, 62 + 34 * luck(stone, from));
        loose.box({ kind: "stone", colour: ["#83867a", "#777c74", "#8d8c7c"][stone % 3] }, x + wide / 2, y - 7, high - 4, wide - 2, 26, 8, 2.4);
        x += wide;
    }
    for (const px of [291, 1597]) flight(loose, { kind: "stone", colour: "#6f766e" }, px, y + 64, -6, 104, 66, 52, 6, px);
};

const dress = (shirt: string, rest: Look = {}): Look => ({ legs: "stand", arms: "rest", wears: "dress", shirt, trousers: "#cdbf9f", head: "cone", hat: "#cdb27a", hair: "#2a2226", skin: "#dba678", ...rest });
const suit = (shirt: string, rest: Look = {}): Look => ({ legs: "stand", arms: "rest", wears: "trousers", shirt, trousers: "#3a4350", head: "short", hair: "#2a2226", skin: "#cf9364", ...rest });
const guests: readonly Look[] = [dress("#b5607c"), suit("#7f9a92"), dress("#c79a45", { head: "bun" }), suit("#a5563f", { build: 0, head: "spiky" }), dress("#3f8478", { build: 0, head: "pigtails" }), suit("#bda673", { build: 2, head: "bald", beard: "full", hair: "#c5beb4" }), dress("#7d62a0")];
const settle = (place: Place, look: Look, px: number, row: number, turn: number): void => {
    const { x, y, z, grown } = place.at(px, row);
    guest(place.toys, look, x, y, { z, size: 0.96 * grown, turn });
};
const watching = [[0, 150, 823], [3, 182, 826], [1, 398, 824], [4, 700, 825], [2, 1330, 824], [5, 1452, 822], [6, 1764, 825], [3, 1796, 827]] as const;

const layStall = (place: Place, px: number, row: number): void => {
    const { x, y, z, grown } = place.at(px, row);
    const { toys } = place;
    toys.loose.within(placed(moved(x, y, z), sized(0.98 * grown)), () => {
        const pole: Skin = { kind: "wood", colour: "#8a6a45" };
        for (const side of [-1, 1]) for (const back of [0, -26]) toys.loose.tube(pole, [[side * 58, back, 0], [side * 58, back, 92]], 2.2, 7);
        for (const [back, up] of [[0, 90], [-26, 90], [-13, 62]]) toys.loose.tube(pole, [[-64, back, up], [64, back, up]], 1.8, 7);
        toys.loose.box({ kind: "wood", colour: "#6d4a34" }, 0, -8, 0, 104, 24, 22, 2);
        toys.loose.sheet({ kind: "cloth", colour: "#8f3f4c" }, 13, 5, (across, down) => [(across - 0.5) * 132, -34 + down * 42, 102 - 14 * Math.abs(down - 0.4) + 1.6 * Math.sin(across * 25)]);
        for (let place_ = 0; place_ < 11; place_++) {
            const [front, up] = [place_ % 2, 0.42 + 0.2 * luck(place_, 4)];
            toys.copy(paperLantern(place_ % 3), placed(moved(-52 + place_ * 10.4, front ? 1 : -13, (front ? 90 : 62) - 44 * up), sized(up)), silks[(place_ * 5) % 6], "#4a3326");
        }
        toys.copy(person(suit("#6f8a5c", { arms: "reach", head: "cap", hat: "#a88a55" })), placed(moved(-34, -24, 0), spun(0.3), sized(1.04)));
    });
    toys.light([x, y + 40, z + 66], 170, "#ffb070", 1.3);
};

export const layFeast = (place: Place): void => {
    const { toys } = place;
    place.range([[-160, 620], [40, 600], [92, 548], [150, 522], [214, 536], [250, 590], [330, 604], [430, 598], [474, 556], [540, 540], [588, 572], [620, 612], [800, 626], [1040, 624], [1180, 612], [1236, 572], [1300, 558], [1352, 580], [1390, 612], [1540, 604], [1590, 548], [1660, 512], [1738, 526], [1790, 584], [1900, 600], [2080, 616]], 5200, { colour: "#1b4a49", rough: 0.35, soft: 16, kind: "felt" });
    toys.rises.push((x, y) => (y < quay.y && (x < quay.left || x > quay.right || y < quay.back) ? quay.high : 0));
    layQuay(place);
    for (const [variant, px, size, tint, other] of homes) place.put(shopHouse(variant), px, homeRow, { size, tint, other });
    place.put(coveredBridge(), 1010, 860, { size: 1.5, tint: "#8a4a3c", other: "#74443c" });
    for (const [variant, px, row, size, tint] of trees) place.put(quayTree(variant), px, row, { size, tint });
    for (const [at, spots] of ([[[-30, 744], [186, 738], [332, 750], [526, 740]], [[604, 744], [742, 730]], [[1288, 734], [1460, 748], [1604, 742]], [[1660, 742], [1846, 750], [1966, 738]]] as const).entries()) place.strung("lanterns", spots, 236, { size: 0.6, sag: 13, tones: deepSilks, seed: at * 5 + 2 });
    layRiver(place);

    for (const [at, [variant, px, row, size]] of behind.entries()) place.put(shopHouse(variant), px, row, { size, tint: ["#6f7352", "#5a7268", "#7a6a50"][at % 3], other: ["#2f4a52", "#3a4650", "#28434c"][at % 3] });
    place.strew([oak, tree], 22, [-60, 676, 1980, 744], { size: [1.3, 2.1], tints: ["#1f4a40", "#275344", "#1b433e"], apart: 56 });
    for (const [variant, px, row, size] of palms) place.put(areca(variant), px, row, { size, tint: "#3d7452", turn: px });
    layStall(place, 1868, 824);
    place.put(bicycle(1), 262, 818, { size: 1.05, turn: 0.1, tint: "#7d5a48" });
    for (const [look, px, row, turn] of [[1, 92, 820, 0.3], [2, 338, 822, -0.4], [0, 612, 821, 0.5], [4, 1408, 822, -0.3], [2, 1570, 820, 0.3]] as const) settle(place, { ...guests[(look + 3) % guests.length], arms: look % 2 ? "hips" : "carry" }, px, row, turn);
    for (const [x, turn, shirt] of [[262, 0.5, "#8f9fc4"], [322, -0.4, "#c08aa6"], [1580, 0.4, "#c79a45"]] as const) guest(toys, dress(shirt, { legs: "floor", arms: "reach" }), x, quay.y + 42, { z: 11, size: 1.04, turn });
    for (const [px, row, size, turn, tint] of [[474, 900, 1.02, 0.05, "#6a4c38"], [1398, 898, 0.94, -0.06, "#6a4c38"]] as const) place.put(sampan(), px, row, { size, turn, tint, z: 2 });
    place.strew([lily], 13, [-30, 968, 330, 1056], { size: [1.8, 2.9], tints: ["#2f6a52", "#3a7a58", "#28604e"], others: ["#c7668c", "#d08aa4"], apart: 52, z: 1 });

    for (const [px, up, out, reach, colour, power] of [
        [74, 62, 80, 210, "#ffb060", 1.5], [259, 56, 80, 170, "#ff9a5c", 1.2], [428, 62, 80, 200, "#ffb866", 1.5], [562, 60, 60, 190, "#ff8f7a", 1.3], [664, 56, 70, 160, "#ffb060", 1.3],
        [1376, 62, 80, 200, "#ffb866", 1.5], [1531, 56, 80, 170, "#ff9a5c", 1.2], [1648, 60, 60, 180, "#e08ad0", 1.1], [1746, 62, 80, 200, "#ffb060", 1.4],
    ] as const) { const { x, y, z } = place.at(px, homeRow); toys.light([x, y + out, z + up], reach, colour, power); }
    for (const [px, up, reach, power] of [[1010, 74, 240, 2], [856, 62, 190, 1.2], [1164, 62, 190, 1.2]]) { const { x, y } = place.on(px, 860, 233); toys.light([x, y + 120, up * 1.5], reach, "#ffb66a", power); }
    for (const x of [291, 1597]) toys.light([x, quay.y + 70, 34], 130, "#ffb46c", 1.2);
};

const blazeAt = (blazes: readonly Lit[], x: number, y: number, reach: number): { colour: string; share: number } => {
    let [lit, sum, share] = [[0, 0, 0] as Vec, 0, 0];
    for (const { x: atX, y: atY, tone, strength } of blazes) {
        const near = strength * Math.max(0, 1 - Math.hypot((atX - x) * 0.8, atY - y) / reach);
        if (!near) continue;
        sum += near ** 2;
        lit = blend(lit, tone, near ** 2 / sum);
        share = Math.max(share, near);
    }
    return { colour: share > 0.02 ? `rgb(${lit.map((part) => Math.round(part * 255)).join(", ")})` : "", share: share - 0.02 };
};
export interface Blaze {
    x: number;
    y: number;
    colour: string;
    strength: number;
    age: number;
}
type Lit = Blaze & { tone: Vec };
const panes = homes.flatMap(([variant, px, size]) => {
    const { wide, low, top, bays, has } = housePlans[variant];
    return Array.from({ length: top ? bays : 0 }, (_, place) => {
        const [x, y] = river.seen(px, homeRow, size, [((place + 0.5) / bays - 0.5) * wide, 2, low + 2 + top], quay.high);
        return { x, y, wide: ((wide / bays) * 0.4 + 1) * size, high: (top - (has === "balcony" ? 31 : 19)) * size };
    });
}).filter(({ x }) => [562, 1429, 1648].every((hidden) => Math.abs(hidden - x) > 76));
const glints = [[84, 0.34, 1], [40, 0.75, 0.42]].map(([bright, power, reach]) => ({ bright, power, spots: Array.from({ length: 18 }, (_, at): readonly number[] => {
    const down = ((at + 0.8 * luck(at, bright)) / 18) ** 1.25;
    return [(luck(at, 5) - 0.5) * (24 + 62 * Math.sin(Math.PI * (0.15 + 0.75 * down))) * (0.4 + reach), 890 + 116 * down, (16 + 24 * luck(at, 7)) * reach * (1 - 0.4 * down), 0.7 + down];
}) }));
const drawShimmer = (context: Paint, now: number, blazes: readonly Lit[]): void => {
    const base = context.globalAlpha;
    for (const { x, y, wide, high } of panes) {
        const { colour, share } = blazeAt(blazes, x, y, 560);
        if (!colour) continue;
        context.globalAlpha = base * Math.min(0.54, share);
        context.fillStyle = `color-mix(in srgb, ${colour} 78%, #ffffff)`;
        context.beginPath();
        context.roundRect(x - wide / 2, y, wide, high, 2);
        context.fill();
    }
    for (const [, px] of homes) {
        const { colour, share } = blazeAt(blazes, px, 740, 520);
        if (!colour) continue;
        context.globalAlpha = base * share * 0.8;
        drawGlow(context, px, 748, 128, colour);
    }
    const shares = blazes.map(({ x, strength }, at) => strength / (1 + 0.6 * blazes.reduce((sum, other, place) => (place < at ? sum + other.strength * Math.max(0, 1 - Math.abs(other.x - x) / 220) : sum), 0)));
    for (const [at, { x, y, colour }] of blazes.entries()) {
        context.save();
        context.translate(x, 918 + (900 - y) * 0.07);
        context.scale(1, 0.24);
        context.globalAlpha = base * shares[at] * 0.75;
        drawGlow(context, 0, 0, 170, colour);
        context.restore();
    }
    for (const colour of new Set(blazes.map((blaze) => blaze.colour))) for (const { bright, power, spots } of glints) {
        context.globalAlpha = base * power;
        context.fillStyle = `color-mix(in srgb, ${colour} ${bright}%, #ffffff)`;
        context.beginPath();
        for (const [blaze, { x, colour: own }] of blazes.entries()) if (own === colour) for (const [at, [aside, row, long, tall]] of spots.entries()) {
            const wide = shares[blaze] * long * (0.45 + 0.55 * Math.sin(now / 260 + at * 2.4 + x));
            if (wide < 1.5) continue;
            const across = x + aside + 3 * Math.sin(now / 500 + at);
            context.moveTo(across + wide, row);
            context.ellipse(across, row, wide, tall, 0, 0, whole);
        }
        context.fill();
    }
    context.globalAlpha = base;
};

const afloat = (context: Paint, wanted: Wanted, x: number, row: number, { turn = 0, size = 1, mirror = 0.3, others }: { turn?: number; size?: number; mirror?: number; others?: () => readonly Wanted[] } = {}): void => {
    const grown = (size * (row - river.eye)) / river.high;
    const base = context.globalAlpha;
    context.save();
    context.translate(x, row);
    context.scale(1, -0.62);
    context.globalAlpha = base * mirror;
    showToy(context, wanted, 0, 0, { turn, size: grown, others });
    context.restore();
    showToy(context, wanted, x, row, { turn, size: grown, others });
};

const flowers = Array.from({ length: 19 }, (_, place) => ({ row: 890 + 112 * ((place * 0.618) % 1), home: 2100 * luck(place, 1) + place * 110, pace: 9 + 8 * luck(place, 2), tone: place % 4, size: 0.56 + 0.16 * luck(place, 3) })).sort((one, other) => one.row - other.row);
const roundBoat: Wanted = { key: "chain roundBoat", box: [70, 60, 11, -2], floats: true, build: standing((toys) => {
    const { loose } = toys;
    loose.lathe({ kind: "wood", colour: "#7a5c3c" }, 0, 0, -3, eased([[0, 0], [17, 0], [27, 9], [28, 15], [25.6, 15], [23, 9], [0, 5]], [0, 5, 6, 1, 1, 4, 0]), 36);
    for (const up of [3, 6.4, 9.6]) loose.tube({ kind: "wood", colour: "#a8814f" }, ringOf(22 + up * 0.56, up, 30), 0.8, 5);
    loose.tube({ kind: "wood", colour: "#b98f58" }, ringOf(27.4, 12.4, 36), 1.7, 7);
    toys.put(person(suit("#c2683f", { build: 0, legs: "floor", arms: "wave", head: "cone", hat: "#cdb27a" })), 0, 0, { z: 6, size: 1.05, turn: 0.3 });
    loose.tube({ kind: "wood", colour: "#d3b06e" }, [[-10, 8, 20], [-24, 18, 8], [-31, 23, -5]], (share) => 1 + 1.6 * share ** 6, 6);
}, 0.3) };

const jetty: Wanted = { key: "chain jetty", box: [246, 190, 71, 13], floats: true, build: standing((toys) => {
    const { loose } = toys;
    const post: Skin = { kind: "wood", colour: "#4b3d33" };
    for (const [px, back] of [[-92, 0], [-20, 0], [60, 0], [-92, -70], [60, -70]]) loose.tube(post, [[px, back, -16], [px, back, 34]], 5.4, 9);
    for (let plank = 0; plank < 8; plank++) loose.box({ kind: "wood", colour: ["#6b513c", "#775a42", "#604936"][plank % 3], turn: plank }, 10 + 6 * luck(plank, 2), -74 + plank * 11, 22, 232 + 10 * luck(plank, 3), 10, 5, 1.4);
    loose.tube(post, [[-86, -64, 24], [-86, -64, 132], [-80, -62, 146], [-60, -56, 150]], 3, 8);
    toys.copy(paperLantern(0), placed(moved(-60, -56, 92), sized(1.12)), "#b23f58", "#4a3326");
    for (const [px, back, tone, size] of [[-22, -30, 0, 1], [6, -22, 1, 0.86], [-6, -46, 2, 0.8]] as const) loose.within(placed(moved(px, back, 27), sized(size)), () => {
        for (let petal = 0; petal < 8; petal++) loose.within(placed(spun((petal / 8) * whole), moved(8, 0, 3), spun(-0.5, 1)), () => loose.ball({ kind: "glow", colour: flowerTones[tone], glow: 0.1 }, 0, 0, 0, 7, 4.4, 1.3));
        loose.ball({ kind: "glow", colour: "#ffd58e", glow: 0.6 }, 0, 0, 5, 3.6);
    });
    toys.put(cat(0, "sit"), 62, -34, { z: 27, size: 1.05, turn: -0.7 });
    toys.light([-40, -20, 110], 230, "#ff9f78", 1.7);
}, 0.3) };

const silk = ([variant, tone]: Flat): Wanted => ({ key: `chain silk ${variant} ${tone}`, box: [38, 58, -22], floats: true, build: standing((toys) => toys.put(paperLantern(variant), 0, 0, { z: -[36, 44, 42][variant] - 2, tint: silks[tone], other: "#4a3326" }), 0.06) });
const looks: readonly Flat[] = [[0, 0], [1, 1], [2, 3], [0, 5], [1, 2], [2, 4]];
const hung = [
    ...([[74, 1.08, 3, [0.5, 1.5, 3.5, 4.5]], [428, 1.1, 0, [0.5, 2.5, 3.5]], [1746, 1.1, 0, [0.5, 1.5, 3.5]]] as const).flatMap(([px, size, variant, at]) => at.map((bay): Flat => { const { wide, low, bays } = housePlans[variant]; return river.seen(px, homeRow, size, [(bay * wide) / bays - wide / 2, 27, low + 11], quay.high); })),
    ...trees.flatMap(([, px, row, size]) => [[-52, 74], [44, 82], [8, 70]].map(([x, z]) => river.seen(px, row, size, [x, 34, z + 10], quay.high))),
];

const folk = (look: number, isCheering: boolean): Wanted => ({ key: `chain folk ${look} ${isCheering}`, box: [36, 52, 22], floats: true, build: standing((toys) => toys.put(person({ ...guests[look], arms: isCheering ? "cheer" : (["rest", "hips", "carry"] as const)[look % 3] }), 0, 0, { size: 1 }), 0.12) });
const everyFolk = () => guests.flatMap((_, look) => [folk(look, false), folk(look, true)]);

export const drawFeastLife = (context: Paint, now: number, blazes: readonly Blaze[]): void => {
    drawShimmer(context, now, blazes.map((blaze) => ({ ...blaze, tone: colourOf(blaze.colour) })));
    keepToys(context, [skyLantern], 1, true);
    inMood(river.mood, () => {
        for (const [place, [x, y]] of hung.entries()) showToy(context, silk(looks[(place * 5 + 2) % 6]), x, y, { size: 0.62 + 0.1 * luck(place, 5), turn: 0.09 * Math.sin(now / 900 + place * 2.1) + 0.03 * Math.sin(now / 370 + place), others: () => looks.map(silk) });
        for (const [place, [look, x, row]] of watching.entries()) {
            const cheer = blazes.reduce((best, blaze) => (blaze.age < 1100 && Math.abs(blaze.x - x) < 420 ? Math.min(best, blaze.age + place * 40) : best), 1200);
            const hop = cheer < 1100 ? Math.abs(Math.sin(cheer / 175)) * 9 * (1 - cheer / 1200) : 0;
            showToy(context, folk(look, cheer < 1100), x, row - hop, { size: 0.96, others: everyFolk });
        }
        const rower = Math.floor(now / 190) % strokes;
        const things = [
            ...flowers.map(({ row, home, pace, tone, size }, place) => ({ row, draw: () => afloat(context, candleFlower(tone), 2010 - ((home + (now * pace) / 1000) % 2100), row + 1.2 * Math.sin(now / 700 + place), { size, turn: 0.05 * Math.sin(now / 800 + place * 1.7), mirror: 0.42, others: () => flowerTones.map((_, each) => candleFlower(each)) }) })),
            { row: 940, draw: () => afloat(context, dragonBoat(rower), ((now * 0.043 + 1500) % 2700) - 380, 940 + Math.sin(now / 570), { turn: 0.006 * Math.sin(now / 570), others: () => Array.from({ length: strokes }, (_, step) => dragonBoat(step)) }) },
            { row: 976, draw: () => afloat(context, flowerBoat(0), 560 + 60 * Math.sin(now / 14000), 976 + 1.4 * Math.sin(now / 900), { turn: 0.012 * Math.sin(now / 1100) }) },
            { row: 916, draw: () => afloat(context, flowerBoat(1), 1190 - 50 * Math.sin(now / 12000), 916 + 1.2 * Math.sin(now / 800), { size: 0.96, turn: 0.012 * Math.sin(now / 1000) }) },
            { row: 984, draw: () => afloat(context, roundBoat, 1384 + 40 * Math.sin(now / 9000), 984 + 1.6 * Math.sin(now / 760), { turn: 0.05 * Math.sin(now / 1300) }) },
            { row: 1004, draw: () => afloat(context, jetty, 1806, 1004) },
        ];
        for (const { draw } of things.sort((one, other) => one.row - other.row)) draw();
    });
};

const [crown, glowing] = ["#e05a12", "#ffc650"].map(colourOf);
const lanternAt = (down: number): number => 15.8 * Math.sin(Math.PI * (0.02 + 0.8 * down ** 0.62));
const skyLantern = flatToy("chain lantern", [44, 52], (mould) => {
    formed(mould, "glow", 36, 25, (around, down) => { const turn = around * whole; const out = lanternAt(down) * (1 + 0.035 * Math.cos(turn * 8)); return [Math.cos(turn) * out, -23 + 38 * down, Math.sin(turn) * out]; }, (_, down) => blend(crown, glowing, smooth(0.05, 0.95, down)), true, 0.28);
    mould.within(placed(moved(0, 15, 0), spun(-Math.PI / 2, 0)), () => { mould.tube({ kind: "wood", colour: "#8a4f24" }, ringOf(8.6, 0, 24), 1.4, 6); });
    mould.ball({ kind: "glow", colour: "#fff6d8", glow: 1 }, 0, 11, 9, 3.2, 4.6, 2);
});
export const lanternToy = (context: Paint, x: number, y: number, turn: number, size: number): boolean => showToy(context, skyLantern, x, y, { turn, size });

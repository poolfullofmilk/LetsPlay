import type { Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import type { Corner } from "../../Outline.ts";
import { evened, traceSoft } from "../../Outline.ts";
import { alpha, drawGlow } from "../../Theme.ts";
import { owl, rabbit } from "../Beasts.ts";
import type { Diorama, Stand } from "../Diorama.ts";
import { flatToy, showToy } from "../Front.ts";
import { blend, colourOf, ladder, smooth } from "../Isle.ts";
import { baths, bentSpruce, kickSledge, layAngler, logSauna, mailSledge, plungeHole, poleLantern, reindeer, skiRow, splitWood } from "../LapLand.ts";
import type { Flat, Mould, Vec } from "../Mould.ts";
import { lumps, placed, spun } from "../Mould.ts";
import { softly } from "../Outdoors.ts";
import { blurred, luck, whole } from "../Props.ts";
import { layDeep, seaOf } from "../SailLand.ts";
import { drawPlume, steam } from "../Smoke.ts";
import { drop } from "../Splash.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToyLayer, inMood, keepToys, layAhead } from "../Toys.ts";
import { fox } from "../WinterLand.ts";

type Paint = CanvasRenderingContext2D;
type Thing = readonly [thing: Mould, x: number, y: number, stand?: Stand];

const dusk: Partial<Mood> = { tint: [0.8, 0.87, 1.06], dome: [0.3, 0.4, 0.62], front: 2, contrast: 1.1, richness: 1.1, pool: [940, 500, 1240, 0.34] };
const reach = 46;
const [flat, lit, hollow, blush] = ["#c3d1ea", "#edf1f8", "#8fa6d2", "#ffc4bd"].map(colourOf);
const [deep, clear, bright, rose] = ["#90cdd0", "#b0dfdd", "#d8f2ec", "#eccbd8"].map(colourOf);
const lanterns: readonly (readonly [x: number, y: number, lean: number])[] = [[404, 124, 1], [1552, 132, -1], [1690, 330, -1], [92, 436, 1], [1812, 664, -1], [322, 938, 1], [1566, 976, -1]];

const beyond = (x: number, y: number): number => {
    const far = Math.hypot(x - 960, y - 540);
    return far * (1 - 1 / Math.max(1, (Math.abs((x - 960) / 830) ** 2.6 + Math.abs((y - 540) / 424) ** 2.6) ** (1 / 2.6)));
};
const levels: readonly Vec[] = [[1828, 396, 74], [1746, 252, 86], [206, 900, 84], [116, 240, 70]];
const dunes = (x: number, y: number): number => {
    const crest = 1 - Math.min(1, Math.abs(lumps((x * 0.94 + y * 0.34) / 230, (y * 0.94 - x * 0.34) / 70, 5)) * 3.4);
    return (19 * crest ** 2 + 24 * (lumps(x / 230, y / 150, 2) + 0.5) + 2 * lumps(x / 26, y / 18, 9)) * levels.reduce((least, [atX, atY, far]) => Math.min(least, smooth(far * 0.8, far * 1.8, Math.hypot(x - atX, (y - atY) * 1.2))), smooth(10, 130, beyond(x, y)));
};
const groundAt = (x: number, y: number): number => 13 + dunes(x, y);

const outs = [0, 1.5, 4, 8, 14, 23, 38, 60, 88, 122, 164, 214, 276, 350, 450, 580];
const layBank = ({ loose }: Diorama, rim: readonly Flat[]): void => {
    const count = rim.length;
    const spots = outs.flatMap((out) => rim.map(([rimX, rimY]): Vec => {
        const far = Math.hypot(rimX - 960, rimY - 540);
        const [x, y] = [rimX + ((rimX - 960) / far) * out, rimY + ((rimY - 540) / far) * out];
        return [x, y, 0.6 + 13 * (1 - Math.exp(-out / 11)) + dunes(x, y)];
    }));
    loose.wear({ kind: "cotton", colour: "#ffffff" });
    loose.weave(count, outs.length, (place, step) => {
        const at = (column: number, row: number): Vec => spots[Math.max(0, Math.min(outs.length - 1, row)) * count + ((column + count) % count)];
        const [[x, y, z], east, west, south, north] = [at(place, step), at(place + 1, step), at(place - 1, step), at(place, step + 1), at(place, step - 1)];
        const [ax, ay, az, bx, by, bz] = [east[0] - west[0], east[1] - west[1], east[2] - west[2], south[0] - north[0], south[1] - north[1], south[2] - north[2]];
        const [normalX, normalY, normalZ] = [by * az - ay * bz, ax * bz - bx * az, bx * ay - ax * by].map((part) => part / (bx * ay - ax * by));
        const shine = step > 5 ? (normalX * -0.85 - normalY * 0.5) * 2.6 : 0;
        const tone = blend(flat, shine > 0 ? lit : hollow, Math.min(1, Math.abs(shine)) * 0.9);
        loose.dye(blend(blend(tone, blush, 0.62 * smooth(330, 96, y) * (0.55 + 0.45 * Math.min(1, Math.max(0, shine)))), hollow, 0.55 * Math.exp(-outs[step] / 5)));
        loose.corner(x, y, z, normalX, normalY, normalZ);
    }, true);
};

const frozen = [[0, deep], [0.5, clear], [1, bright]] as const;
const rings = [[0, 0, 0], [0.5, 0, 0], [0.84, 0, 0.06], [0.93, -0.4, 0.4], [0.972, -1.8, 0.8], [0.986, -7, 1.3]] as const;
const shining = (x: number, y: number): number => 0.86 * Math.exp(-(((x - 740) / 400) ** 2) - ((y - 500) / 210) ** 2) + 0.8 * Math.exp(-(((x - 1300) / 330) ** 2) - ((y - 610) / 190) ** 2) + 0.4 * lumps(x / 170, y / 120, 3) + 0.12;
const layIce = ({ loose }: Diorama, tiles: readonly Point[]): void => {
    loose.box({ kind: "enamel", colour: "#4482ad" }, 960, 540, -16, 1720, 880, 12, 2);
    loose.wear({ kind: "ice", colour: "#ffffff", glow: 0.05 });
    for (const { x, y } of tiles) {
        const own = 0.12 * lumps(x / 31, y / 37, 8);
        const tones: Vec[] = [];
        loose.weave(24, rings.length, (side, ring) => {
            const [share, z, lift] = rings[ring];
            const turn = (side / 24) * whole;
            const far = Math.min(reach * 0.965, (reach * 0.866) / Math.cos(((turn + whole / 12) % (whole / 6)) - whole / 12)) * share;
            const [turnX, turnY] = [Math.cos(turn), Math.sin(turn)];
            const [atX, atY] = [x + turnX * far, y + turnY * far];
            if (ring < 3) tones[side] = ring || !side ? blend(ladder(frozen, shining(atX, atY) + own - 0.08 * share), rose, 0.38 * smooth(380, 150, atY)) : tones[0];
            loose.dye(tones[side]);
            loose.corner(atX, atY, z, turnX * lift, turnY * lift, 1);
        }, true);
    }
};

const printIce = (toys: Diorama): void => {
    const sheet = toys.print(-3, 0.5);
    sheet.save();
    Object.assign(sheet, { lineCap: "round", lineJoin: "round", filter: "blur(7px)" });
    for (let vein = 0; vein < 9; vein++) {
        const [x, y, turn] = [250 + 1420 * ((vein * 0.618) % 1), 220 + 640 * ((vein * 0.755) % 1), 0.5 + 0.7 * luck(vein, 1) + (vein % 2) * 1.6];
        Object.assign(sheet, { strokeStyle: alpha("#d9f4ff", 0.17), lineWidth: 10 + 14 * luck(vein, 2) });
        sheet.beginPath();
        for (let step = 0; step < 9; step++) sheet.lineTo(x + Math.cos(turn) * (step - 4) * 62 + 30 * lumps(step, vein, 1), y + Math.sin(turn) * (step - 4) * 40 + 30 * lumps(step, vein, 4));
        sheet.stroke();
    }
    sheet.filter = "none";
    for (let cluster = 0; cluster < 15; cluster++) {
        const [x, y] = [240 + 1440 * ((cluster * 0.618 + 0.21) % 1), 200 + 680 * ((cluster * 0.755 + 0.4) % 1)];
        for (let bubble = 0; bubble < 13; bubble++) {
            const [away, turn] = [34 * Math.sqrt((bubble + 0.4) / 13), bubble * 2.4 + cluster];
            sheet.fillStyle = alpha("#eafaff", 0.16 + 0.2 * luck(bubble, cluster));
            sheet.beginPath();
            sheet.ellipse(x + Math.cos(turn) * away * 1.3, y + Math.sin(turn) * away * 0.8, 1.6 + 4.6 * luck(cluster, bubble) ** 2, 1.4 + 3.6 * luck(cluster, bubble) ** 2, 0, 0, whole);
            sheet.fill();
        }
    }
    Object.assign(sheet, { strokeStyle: alpha("#f2fbff", 0.2), lineWidth: 1.2 });
    sheet.beginPath();
    for (let scratch = 0; scratch < 64; scratch++) {
        const [x, y, far, from] = [160 + 1600 * ((scratch * 0.618) % 1), 140 + 800 * ((scratch * 0.755) % 1), 60 + 210 * luck(scratch, 3), scratch * 2.4];
        sheet.moveTo(x + Math.cos(from) * far, y + Math.sin(from) * far);
        sheet.arc(x, y, far, from, from + 0.2 + 0.5 * luck(scratch, 5));
    }
    sheet.stroke();
    sheet.restore();
};
const dusted = (toys: Diorama, rim: readonly Flat[]): void => {
    const sheet = toys.print(-3, 0.5);
    for (let drift = 0; drift < 52; drift++) {
        const [x, y] = rim[Math.floor(((drift * 0.618) % 1) * rim.length)];
        const [far, long] = [Math.hypot(x - 960, y - 540), 34 + 50 * luck(drift, 2)];
        blurred(sheet, 9, x - long - 40, y - long - 40, 2 * long + 80, 2 * long + 80, () => {
            sheet.fillStyle = alpha(y < 330 ? "#ffe3e2" : "#eaf2fc", 0.4);
            sheet.beginPath();
            sheet.ellipse(x - ((x - 960) / far) * 4, y - ((y - 540) / far) * 4, long, 9 + 9 * luck(drift, 4), Math.atan2(y - 540, x - 960) + 1.57, 0, whole);
            sheet.fill();
        });
    }
};

const tracked = (toys: Diorama): void => {
    const snow = toys.print(1.2, 90);
    snow.save();
    Object.assign(snow, { lineCap: "round", lineJoin: "round" });
    const drag = (spots: readonly Flat[], strength: number, wide: number): void => {
        Object.assign(snow, { strokeStyle: alpha("#7f97c6", strength), lineWidth: wide });
        snow.beginPath();
        snow.moveTo(...spots[0]);
        for (const [at, [x, y]] of spots.entries()) {
            const [toX, toY] = spots[Math.min(spots.length - 1, at + 1)];
            snow.quadraticCurveTo(x, y, (x + toX) / 2, (y + toY) / 2);
        }
        snow.stroke();
    };
    for (const [wide, strength] of [[34, 0.2], [22, 0.22]]) drag([[1754, 284], [1768, 326], [1816, 372]], strength, wide);
    for (const aside of [-8, 8]) {
        drag([[262 + aside, 196], [214 + aside, 322], [92 + aside, 352], [-20, 420 + aside]], 0.6, 3.4);
        drag([[1862, 943 + aside * 2.4], [1910, 950 + aside * 2.4], [1980, 960 + aside * 2.4]], 0.62, 5);
    }
    for (let step = 0; step < 15; step++) {
        const share = step / 14;
        const [x, y] = [1758 + 58 * share ** 1.4 + (step % 2 ? 7 : -7), 290 + 84 * share];
        snow.fillStyle = alpha("#7088bb", 0.62);
        snow.beginPath();
        snow.ellipse(x, y, 3, 5, -0.4, 0, whole);
        snow.fill();
    }
    for (let hop = 0; hop < 15; hop++) {
        const [x, y] = [54 + 14 * Math.sin(hop * 0.7), 600 + hop * 17];
        for (const [aside, back, wide] of [[-4, 0, 2], [4, 1, 2], [0, 8, 1.6], [1, 12, 1.6]]) { snow.fillStyle = alpha("#7088bb", 0.6); snow.beginPath(); snow.ellipse(x + aside, y + back, wide, wide * 1.7, 0.2, 0, whole); snow.fill(); }
    }
    for (let hoof = 0; hoof < 9; hoof++) { snow.fillStyle = alpha("#7088bb", 0.6); snow.beginPath(); snow.ellipse(1846 + hoof * 11, 942 + (hoof % 2) * 9 + hoof * 0.8, 3.4, 2.4, 0, 0, whole); snow.fill(); }
    snow.restore();
};

const things = (): readonly Thing[] => [
    [logSauna(), 1746, 224, { size: 1.42 }],
    [plungeHole(), 1828, 396, { size: 1.18 }],
    [splitWood(), 116, 236, { size: 1.2 }],
    [skiRow(), 316, 172, { size: 1.12 }],
    [kickSledge(), 204, 276, { size: 1.12, turn: -0.3 }],
    [mailSledge(), 1818, 938, { size: 1.42, turn: Math.PI }],
    [fox(), 52, 330, { size: 0.9 }],
    [rabbit(1), 66, 866, { size: 0.9, turn: -1.2 }],
    [owl(1), 158, 234, { size: 0.86, z: 68 }],
    ...lanterns.map(([x, y, lean]): Thing => [poleLantern(lean), x, y, { size: 1.06 }]),
];
const taken: readonly (readonly [x: number, y: number, far: number])[] = [[1740, 236, 108], [1808, 112, 46], [1786, 340, 60], [1828, 412, 92], [116, 246, 92], [316, 172, 84], [204, 286, 60], [196, 896, 112], [1676, 936, 84], [1642, 850, 44], [1818, 946, 104], [1910, 960, 44], [52, 340, 46], [66, 870, 34], ...lanterns.map(([x, y]): Vec => [x, y + 14, 40])];

const layForest = (toys: Diorama, tiles: readonly Point[]): void => {
    const isIce = (x: number, y: number, far: number): boolean => tiles.some((tile) => Math.abs(tile.x - x) < reach + far && Math.hypot(tile.x - x, tile.y - y) < reach + far);
    const stood: Vec[] = [];
    for (let seed = 0; seed < 760; seed++) {
        const [x, y] = [-24 + 1968 * ((seed * 0.7548777) % 1), 58 + 1040 * ((seed * 0.5698403) % 1)];
        const size = 0.62 + 0.62 * luck(seed, 2) + 0.42 * smooth(60, 260, beyond(x, y));
        if (isIce(x, y, 24) || [0.35, 0.7, 1].some((share) => isIce(x, y - share * 78 * size, 6 + 16 * share))) continue;
        if (taken.some(([atX, atY, far]) => Math.hypot(x - atX, (y - atY) * 1.1) < far) || stood.some(([atX, atY, far]) => Math.hypot(x - atX, (y - atY) * 1.25) < (far + size) * 20)) continue;
        stood.push([x, y, size]);
        const pink = 0.72 * smooth(360, 80, y);
        const [snow, needles] = [blend(colourOf(["#dbe5f5", "#cdd9ef", "#e6edf8"][seed % 3]), blush, pink), blend(colourOf(["#2f5a5e", "#386a62", "#2a4f63", "#41705f"][seed % 4]), [0.5, 0.36, 0.42], pink * 0.4)].map((tone) => `rgb(${tone.map((part) => Math.round(part * 255)).join()})`);
        toys.put(bentSpruce(seed + (seed >> 3)), x, y, { size, turn: 0.5 * (luck(seed, 5) - 0.5), tint: snow, other: needles, z: groundAt(x, y) - 2 });
    }
};

const layLapland = (toys: Diorama, outline: readonly Corner[], tiles: readonly Point[]): void => {
    toys.floor = -20;
    toys.rises.push(groundAt);
    const rim = evened(outline, 9);
    layIce(toys, tiles);
    printIce(toys);
    dusted(toys, rim);
    layBank(toys, rim);
    tracked(toys);
    for (const [thing, x, y, stand] of things()) toys.put(thing, x, y, stand);
    layAngler(toys, 168, 884, groundAt(200, 890));
    for (const aside of [-12, 12]) toys.loose.tube({ kind: "cloth", colour: "#7b5036" }, [[1702, 924 + aside * 0.6, groundAt(1702, 924) + 32], [1724, 930 + aside, groundAt(1724, 930) + 24], [1746, 936 + aside * 1.6, groundAt(1746, 936) + 20]], 1.2, 6);
    layForest(toys, tiles);
    const { loose } = toys;
    for (let shrub = 0; shrub < 22; shrub++) {
        const [rimX, rimY] = rim[Math.floor(((shrub * 0.618 + 0.13) % 1) * rim.length)];
        const far = Math.hypot(rimX - 960, rimY - 540);
        const [x, y] = [rimX + ((rimX - 960) / far) * 22, rimY + ((rimY - 540) / far) * 20];
        if (taken.some(([atX, atY, wide]) => Math.hypot(x - atX, y - atY) < wide)) continue;
        for (let twig = 0; twig < 6; twig++) { const [lean, high] = [(twig - 2.5) * 2.2, 13 + 11 * luck(twig, shrub)]; loose.tube({ kind: "wood", colour: twig % 2 ? "#9a5a4c" : "#7f4a46" }, [[x + lean * 0.4, y, 10], [x + lean, y + 1, 10 + high * 0.6], [x + lean * 1.9, y, 10 + high]], (share) => 1.1 - 0.6 * share, 5); }
    }
    for (const [x, y, lean] of lanterns) toys.light([x + lean * 15, y + 8, groundAt(x, y) + 27], 190, "#ffb45c", 1.7);
    toys.light([1768, 314, 30], 150, "#ffae58", 1.1);
    toys.light([1712, 306, 34], 100, "#ffb765", 0.7);
};

const looks = [-3, -2, -1, 0, 1, 2, 3].map((step): Wanted => ({ key: `lapland reindeer ${step}`, box: [150, 170, 44], floats: true, build: (toys) => toys.put(reindeer(step * 0.14), 0, 0, { size: 1.72, turn: Math.PI, z: 0 }) }));
const way: readonly Flat[] = [[1762, 280], [1776, 332], [1810, 368], [1828, 384]];
const loop = 15000;
const drawBathers = (context: Paint, now: number): void => {
    const bathers = [0, 1].flatMap((who) => {
        const time = (now + who * 640) % loop;
        const isBack = time > 5200;
        const share = isBack ? 1 - (time - 5200) / 2600 : time / 1900;
        if (share > 1 || share < 0) return [];
        const spot = share * (way.length - 1);
        const [from, to] = [way[Math.floor(spot)], way[Math.min(way.length - 1, Math.floor(spot) + 1)]];
        const [x, y] = [0, 1].map((axis) => from[axis] + (to[axis] - from[axis]) * (spot % 1));
        const poses = baths.slice(who * 4 + (isBack ? 2 : 0), who * 4 + (isBack ? 4 : 2));
        const hop = share > 0.72 ? Math.sin(((share - 0.72) / 0.28) * Math.PI) * 15 : Math.abs(Math.sin(now / 90)) * 3;
        return [{ pose: poses[Math.floor(now / 150) % 2], x: x + who * 22 - 11, y: y - 10, hop }];
    });
    for (const { pose, x, y, hop } of bathers.sort((one, other) => one.y - other.y)) showToy(context, pose, x, y - hop, { others: () => baths });
    const since = (now % loop) - 1900;
    if (since > 0 && since < 1500) for (const late of [0, 380]) if (since > late) {
        Object.assign(context, { strokeStyle: alpha("#e6f4ff", 0.7 * (1 - (since - late) / 1120)), lineWidth: 2 });
        context.beginPath();
        context.ellipse(1828, 386, 6 + (since - late) / 48, 4 + (since - late) / 80, 0, 0, whole);
        if (since - late < 1120) context.stroke();
    }
};

const drawLife = (context: Paint, now: number): void => {
    const base = context.globalAlpha;
    for (const [place, [x, y, lean]] of lanterns.entries()) {
        context.globalAlpha = base * (0.42 + 0.13 * Math.sin(now / 310 + place * 2.1) + 0.09 * Math.sin(now / 97 + place * 3.7));
        drawGlow(context, x + lean * 15, y - 32, 62, "#ffb45c");
    }
    drawPlume(context, steam, 1826, 392, now, 0.5, { strong: 0.6, wind: 0.6 });
    context.globalAlpha = base;
    drawPlume(context, ["#f3f1ff", "#8390c0"], 1776, 115, now, 0.75, { strong: 0.95, wind: 3, count: 10, takes: 8400 });
    const beat = now % 7600;
    const turned = beat < 1300 ? 3 * Math.sin((beat / 1300) * Math.PI * 4) : 2 * clamp(Math.min(beat - 4200, 5600 - beat) / 200, 0, 1);
    showToy(context, looks[Math.round(turned) + 3], 1676, 916, { others: () => looks });
    drawBathers(context, now);
};

const chipped = (mould: Mould, edge: readonly Flat[], round: number): void => {
    mould.slab({ kind: "enamel", colour: "#5fa9c9" }, [softly(edge, 1)], -5, 4, 1);
    mould.slab({ kind: "enamel", colour: "#d5eff2", glow: 0.04 }, [softly(edge.map(([x, y]): Flat => [x * 0.96, y * 0.96]), 1)], -1.4, 4.4, round);
};
const tipped = (variant: number, tip: number) => placed(spun(tip * Math.cos(variant * 2.4), 0), spun(tip * Math.sin(variant * 2.4 + 0.6), 1));
const iceBits = [0, 1, 2].map((variant) => flatToy(`lapland bit ${variant}`, [44, 40], (mould) => mould.within(tipped(variant, 0.3), () => chipped(mould, Array.from({ length: 5 + variant }, (_, corner): Flat => { const [turn, far] = [((corner + 0.6 * luck(variant, corner)) / (5 + variant)) * whole, 8 + 6 * luck(corner, variant + 2)]; return [Math.cos(turn) * far, Math.sin(turn) * far * 0.8]; }), 2.4))));
const shards = [0, 1, 2].map((variant) => flatToy(`lapland shard ${variant}`, [64, 64], (mould) => mould.within(tipped(variant + 1, 0.34), () => chipped(mould, ([[[-21, -15], [2, -19], [22, -9], [13, 9], [-1, 21], [-14, 6]], [[-18, -18], [15, -20], [20, 2], [5, 19], [-12, 14]], [[-22, -4], [-9, -20], [14, -15], [21, 6], [3, 20]]] as const)[variant], 3))));
export const drawShard = (context: Paint, x: number, y: number, turn: number, size: number, place: number): boolean => showToy(context, shards[place % 3], x, y, { turn: turn + 0.6 * luck(place, 4), size, others: () => shards });

const layOpen = (toys: Diorama, outline: readonly Corner[]): void => {
    toys.floor = -20;
    layDeep(toys, ["#3f93b4", "#1c769c", "#0c5f84", "#075170", "#054660"], seaOf([], evened(outline, 9)));
};
const drawOpen = (context: Paint, outline: readonly Corner[]): boolean => drawToyLayer(context, "thinIceWater", "open", (toys) => layOpen(toys, outline), dusk);
export const drawLapland = (context: Paint, outline: readonly Corner[], tiles: readonly Point[], now: number): boolean => {
    if (!drawToyLayer(context, "thinIce", "lapland", (toys) => layLapland(toys, outline, tiles), dusk)) return false;
    keepToys(context, [...shards, ...iceBits, drop], 1, true);
    layAhead("thinIce water", () => drawOpen(context, outline));
    inMood(dusk, () => drawLife(context, now));
    return true;
};
let kept: { outlines: readonly (readonly Corner[])[]; cut: Path2D } | null = null;
export const drawHoles = (context: Paint, outlines: readonly (readonly Corner[])[], outline: readonly Corner[], open: readonly Point[], now: number, drawAfloat: () => void): void => {
    if (kept?.outlines !== outlines) {
        kept = { outlines, cut: new Path2D() };
        for (const outline of outlines) traceSoft(kept.cut, outline, 16);
    }
    const { cut } = kept;
    context.save();
    context.clip(cut);
    context.fillStyle = "#c4e8f8";
    context.fill(cut);
    for (const [colour, drop] of [["#4c94c2", 4], ["#1b4d72", 11]] as const) {
        context.save();
        context.translate(0, drop);
        context.fillStyle = colour;
        context.fill(cut);
        context.restore();
    }
    context.save();
    context.translate(0, 15);
    context.clip(cut);
    context.translate(0, -15);
    drawOpen(context, outline);
    context.restore();
    const spots = open.map(({ x, y }) => ({ x: x + 40 * (luck(x, y) - 0.5), y: y + 34 * (luck(y, x) - 0.5) + 6, own: luck(x + 3, y + 7) }));
    for (const { x, y, own } of spots) if (own > 0.72) for (let bit = 0; bit < 1 + (own > 0.9 ? 1 : 0); bit++) showToy(context, iceBits[Math.floor(own * 50 + bit) % 3], x + 22 * (bit - 0.4) + 2 * Math.sin(now / 1500 + x), y - 12 + 13 * bit + 1.6 * Math.sin(now / 1100 + y), { turn: own * 40 + bit, size: 0.5 + 0.5 * ((own * 13) % 1), others: () => iceBits });
    drawAfloat();
    Object.assign(context, { strokeStyle: alpha("#e9f8ff", 0.75), lineWidth: 3 });
    context.stroke(cut);
    context.restore();
};

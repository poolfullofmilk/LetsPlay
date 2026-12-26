import { fadeDown } from "../../Scenery.ts";
import { alpha, drawGlow, drawLayer } from "../../Theme.ts";
import { clamp } from "../../Geometry.ts";
import { between } from "../../Random.ts";
import { block, sculpt } from "../Clay.ts";
import type { Sky } from "../Front.ts";
import { Front, Place, showToy, standing } from "../Front.ts";
import { crate, hookLamp } from "../IsleModels.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { fern } from "../LostTempleModels.ts";
import type { Water } from "../Mirror.ts";
import { layMirror } from "../Mirror.ts";
import { bush, model, rock, tuft } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { lumps } from "../Mould.ts";
import { fireTower, floatPlane, loon, moose, moosePoses, wildFir, wolfBody, wolfHead, wolfPoses, wolfTail } from "../NorthLand.ts";
import { bollard, coil } from "../Obstacles.ts";
import { fieldstone, formed, graded, lily, luck, reed, whole } from "../Props.ts";
import { drawPuff } from "../Smoke.ts";
import type { Wanted } from "../Toys.ts";
import { drawToyLayer, hasLayer, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const night: Sky = { bands: ["#0a1536", "#152960", "#27488a", "#4a75ad", "#86a9cb"], haze: "#7f9fc4", reach: 7600, sun: ["#f4ebcf", "#9fbdec", 0.62], stars: 1, mood: { lamp: [-0.52, 0.44, 0.74], tint: [0.5, 0.62, 0.86], dome: [0.24, 0.31, 0.44], front: 1.55, contrast: 1.1, richness: 1.12 } };
const moonAt = [1504, 234, 108] as const;
const north = new Front({ foot: 704, horizon: 440, sky: night, sun: moonAt, seed: 29 });
const wolfAt: Flat = [1512, 338];
const rowY = 560;
const shoreOf = (px: number): number => 744 + 8 * Math.sin(px / 187 + 0.6) + 5 * Math.sin(px / 68 + 1) + 9 * ((px - 960) / 960) ** 2;

const stumps = 4;
const turf = 28;
const stump = (variant: number): Mould =>
    model(`north stump ${variant}`, (mould) => {
        const { eye, high } = north;
        const at = (across: number, down: number, back: number): Vec => {
            const away = back - down * 0.9;
            const grown = 1 + away / 2600;
            return [across * grown, -away, high - (rowY + down - eye) * grown];
        };
        const rings = [0, 24, 42, 45.4, 46.4, 48.6, 50.4, ...Array.from({ length: 22 }, (_, step) => 52 + step * 1.45), 83.4, 84.8, 87, 88.8, 90];
        const [heart, sap, late, hollow, rind, worn, moss] = ["#b98d58", "#d2ab74", "#946a40", "#1f2230", "#5b4334", "#8a6a50", "#4c7a4f"].map(colourOf);
        mould.wear({ kind: "wood", colour: "#ffffff" });
        mould.weave(72, rings.length, (column, row) => {
            const [turn, reach] = [(column / 72) * whole, rings[row]];
            const grain = Math.sin(reach * 0.93 + 3.4 * lumps(Math.cos(turn) * 1.3 + variant * 5, Math.sin(turn) * 1.3, reach / 30));
            const board = blend(blend(heart, sap, smooth(70, 77, reach)), late, 0.55 * smooth(0.35, 1, grain));
            const edge = smooth(84, 90, reach);
            mould.dye(blend(blend(hollow, board, smooth(46.8, 49.6, reach)), rind, smooth(82.6, 85, reach)));
            mould.corner(...at(Math.cos(turn) * reach, Math.sin(turn) * reach, 7 * smooth(85, 90, reach) + 3 * smooth(50, 45, reach)), Math.cos(turn) * edge, 0.67 + Math.sin(turn) * edge * 0.7, 0.74 - Math.sin(turn) * edge * 0.7);
        }, true);
        formed(mould, "stone", 96, 11, (around, down) => {
            const turn = around * whole;
            const [x, y, z] = at(Math.cos(turn) * 90, Math.sin(turn) * 90, 7);
            const up = z + (turf - 9 - z) * down;
            const root = 0.1 + 0.3 * Math.max(0, Math.cos(turn * 3 + variant * 1.7)) ** 2 + 0.16 * Math.max(0, Math.cos(turn * 5 + variant * 2.9)) ** 3;
            const out = 1 + root * smooth(0, 0.6, down) * clamp(1 - (up - turf) / 70, 0, 1) ** 2 + 0.05 * lumps(Math.cos(turn) * 9, Math.sin(turn) * 9, up / 60 + variant) * smooth(0, 0.1, down);
            return [x * out, y * out, up];
        }, (around, down) => {
            const turn = around * whole;
            const groove = lumps(Math.cos(turn) * 11 + variant, Math.sin(turn) * 11, down * 2.4);
            const bark = blend(rind, worn, clamp(0.5 + 1.5 * groove, 0, 1));
            return blend(bark, moss, smooth(0.02, 0.3, lumps(Math.cos(turn) * 2.6 + variant * 3, Math.sin(turn) * 2.6, down * 1.5) + 0.34 * down - 0.1));
        });
        const bark: Skin = { kind: "stone", colour: "#6d5140" };
        for (let root = 0; root < 8; root++) {
            const turn = -0.3 + root * 0.53 + 0.34 * luck(variant, root);
            const long = 132 + 34 * luck(root, variant + 6) * (0.6 + 0.7 * Math.abs(Math.cos(turn)));
            const bend = (luck(variant + 3, root) - 0.5) * 0.4;
            const most = 88 - 62 * Math.max(0, Math.sin(turn));
            const spot = (reach: number, z: number, share: number): Vec => [Math.cos(turn + bend * share) * reach, Math.sin(turn + bend * share) * reach * 0.9, z];
            mould.tube(bark, [spot(76, turf + most * 0.42, 0), spot(93, turf + most * 0.27, 0.1), spot(110, turf + most * 0.13, 0.4), spot(126, turf + 2, 0.7), spot(long, turf - 9, 1)], (share) => (9 + most * 0.09) * (1 - 0.7 * share), 12);
        }
        for (let crack = 0; crack < 3; crack++) {
            const turn = crack * 2.1 + variant * 1.3 + luck(variant, crack + 20);
            const from = crack % 2 ? 53 : 61;
            mould.tube({ kind: "clay", colour: "#5a3d26" }, [0, 0.5, 1].map((share) => { const reach = from + (84 - from) * share; const bend = turn + 0.05 * Math.sin(share * 5 + variant); return at(Math.cos(bend) * reach, Math.sin(bend) * reach, -0.2); }), (share) => 0.5 + 0.9 * share, 5);
        }
        for (let patch = 0; patch < 5; patch++) {
            const turn = 0.5 + patch * 0.62 + luck(variant, patch + 40) * 0.4;
            const reach = 92 + 16 * luck(patch, variant + 12);
            mould.blob({ kind: "foliage", colour: ["#5a8f58", "#6b9f5c", "#4d8258"][patch % 3] }, Math.cos(turn) * reach, Math.sin(turn) * reach * 0.94, turf + 4 + 12 * luck(variant, patch + 60), 15 + 7 * luck(patch, variant), 11, 6.4, 0.4, patch + variant * 4, 1.8, 18);
        }
    });

const crag = (): Mould =>
    model("north crag", (mould) => {
        const [stone, light, dark, moss] = ["#66708a", "#9aa5bb", "#414a62", "#4a7560"].map(colourOf);
        sculpt(mould, { kind: "stone", colour: "#66708a" }, 5.4, [
            block(4, 0, 62, 236, 104, 140, 20, 6), block(-138, 14, 46, 126, 116, 106, 26, 8), block(-206, 16, 22, 96, 104, 68, 24, 8), block(154, 8, 40, 126, 112, 98, 26, 8), block(222, 14, 16, 84, 96, 56, 22, 8),
            block(-54, 66, 26, 130, 50, 76, 20, 8), block(88, 70, 18, 116, 46, 60, 18, 8), block(-116, 74, 8, 90, 50, 44, 16, 8), block(180, 70, 6, 70, 46, 40, 16, 8),
            { ...block(-8, 56, 96, 7, 40, 90, 3, 5), cuts: true }, { ...block(62, 56, 60, 6, 40, 110, 3, 5), cuts: true }, { ...block(-66, 56, 100, 90, 22, 6, 3, 5), cuts: true }, { ...block(100, 50, 92, 90, 30, 6, 3, 5), cuts: true },
        ], [], (x, y, z) => {
            const rough = lumps(x / 30, y / 24, z / 12) + 0.6 * lumps(x / 9, y / 9, z / 7);
            const top = Math.max(...[[4, 132, 122], [-138, 99, 66], [154, 89, 66], [-206, 56, 50], [222, 44, 44], [-54, 64, 66], [88, 48, 60]].map(([middle, up, half]) => (Math.abs(x - middle) < half ? smooth(7, 1, Math.abs(z - up)) : 0)));
            const body = blend(blend(stone, light, clamp(0.35 + 0.9 * rough, 0, 1)), dark, smooth(46, -4, z) * 0.6);
            return blend(body, moss, clamp(top * smooth(-0.24, 0.2, lumps(x / 26 + 4, y / 22, 1)), 0, 1) * 0.85);
        });
    });

const cottonGrass = (variant: number): Mould =>
    model(`north cotton grass ${variant % 3}`, (mould) => {
        const kind = variant % 3;
        for (let stem = 0; stem < 6 + kind; stem++) {
            const [turn, lean, high] = [stem * 2.4 + kind, 3 + 8 * luck(kind, stem), 20 + 13 * luck(stem, kind + 3)];
            const tip: Vec = [Math.cos(turn) * lean, Math.sin(turn) * lean, high];
            mould.tube({ kind: "grass", colour: "#7f9a62" }, [[tip[0] * 0.2, tip[1] * 0.2, -1], [tip[0] * 0.5, tip[1] * 0.5, high * 0.6], tip], 0.55, 4);
            mould.blob({ kind: "cotton", colour: "#d9dce4" }, ...tip, 2.7, 2.7, 3.2, 0.3, stem, 2, 12);
        }
        for (let leaf = 0; leaf < 8; leaf++) mould.tube({ kind: "grass", colour: "#6d9560" }, [[0, 0, -1], [Math.cos(leaf * 0.8) * 4, Math.sin(leaf * 0.8) * 4, 9], [Math.cos(leaf * 0.8) * 9, Math.sin(leaf * 0.8) * 9, 13]], (share) => 1 - 0.7 * share, 4);
    });

const turfs = graded(["#5d6b54", "#376c60", "#4a8168", "#5d9670"], 16);
const greens = ["#3f7f68", "#4b8d6d", "#35706a", "#55906a"] as const;
const cragRow = 472;
const layCrag = (place: Place) => place.put(crag(), wolfAt[0], cragRow, { z: -2 });
const layNorth = (place: Place, pads: number): void => {
    const { toys, random } = place;
    for (let star = 0; star < 420; star++) {
        const px = random() * 1920;
        const row = star % 3 ? 330 - px * 0.16 + (random() + random() + random() - 1.5) * 130 : 64 + random() ** 1.2 * 320;
        if (row < 60 || Math.hypot(px - moonAt[0], row - moonAt[1]) < 140 || Math.hypot((px - 960) / 140, (row - 112) / 30) < 1) continue;
        const { x, y, z, grown } = place.on(px, row, 3650);
        const [reach, glow] = [(star % 23 ? between(random, 0.5, 1.35) : between(random, 1.7, 2.3)) * grown, between(random, 0.24, 0.5)];
        if (north.air.stars) toys.loose.ball({ kind: "sky", colour: ["#fff4d8", "#cfe0ff", "#e8eeff"][star % 3], glow }, x, y, z, reach, 1, reach);
    }
    place.range([[-170, 336], [40, 276], [150, 312], [292, 226], [420, 300], [560, 258], [700, 318], [850, 276], [1000, 330], [1160, 296], [1300, 352], [1480, 372], [1700, 348], [1850, 288], [2090, 330]], 5600, { colour: "#3a5583", snow: "#f2f6fc", line: 0.5, rough: 0.6, deep: 240, kind: "clay" });
    place.range([[-170, 380], [90, 352], [280, 326], [404, 314], [560, 340], [760, 372], [1000, 384], [1250, 396], [1500, 402], [1760, 388], [2090, 364]], 4400, { colour: "#2c5067", kind: "foliage", rough: 0.4, soft: 18, deep: 420 });
    const tower = place.put(fireTower(), 404, 320, { size: 0.92, turn: 0.35, z: -3 }, place.on(404, 320, 3150));
    toys.light([tower.x + 30, tower.y + 90, tower.z + 150], 260, "#ffbf66", 1.1);

    place.ground({ kind: "grass", colour: "#467d68" }, { edge: shoreOf, lip: 24, rough: 0.34, toneAt: (x, away) => turfs[Math.round(clamp(0.5 + 1.5 * lumps(x / 190, away / 260, 3) - 0.8 * smooth(-318, -352, away) * smooth(0, 0.3, lumps(x / 90, away / 70, 8)), 0, 1) * 15)] });
    const wood = (row: number, step: number, [least, most]: Flat, tones: readonly string[], free: number) => {
        for (let px = -30, tree = Math.floor(row); px < 1960; px += step * between(random, 0.62, 1.4), tree += 1 + Math.floor(random() * 2)) {
            const near = Math.abs(px - wolfAt[0]);
            if (near < free) continue;
            const grown = 0.5 + 0.5 * smooth(180, 470, near);
            place.put(wildFir(tree), px, row + between(random, -6, 6), { size: between(random, least, most) * grown, tint: tones[tree % tones.length], turn: random() * 6 });
        }
    };
    wood(452, 40, [0.38, 0.56], ["#33665f", "#3b7065"], 0);
    wood(466, 62, [0.5, 0.74], greens, 150);
    wood(486, 128, [0.66, 0.96], greens, 330);
    for (const [variant, px, row, size] of [[2, -14, 604, 2.05], [0, 98, 560, 1.46], [4, 214, 522, 1.2], [5, 1936, 612, 2.2], [1, 1852, 560, 1.62], [3, 1762, 506, 0.92]] as const) place.put(wildFir(variant), px, row, { size, tint: greens[variant % 4], turn: variant * 2 });

    layCrag(place);
    place.strew([bush, fern, (look) => bush((look + 2) % 4), fern], 60, [-20, 474, 1940, 508], { size: [0.5, 1], tints: ["#417a5c", "#4f8a62", "#386f62"], apart: 34, z: -1 });
    for (const [variant, px, row, size] of [[1, 1262, 494, 1.5], [3, 1758, 490, 1.7], [0, 1330, 500, 0.9], [2, 560, 500, 1.3], [1, 620, 506, 0.7], [3, 1010, 494, 1]] as const) place.put(rock(variant), px, row, { size, tint: ["#6c7690", "#7b86a0"][variant % 2], turn: variant * 2, z: -2 });

    for (let pad = 0; pad < pads; pad++) {
        const x = 960 + (pad - (pads - 1) / 2) * 240;
        toys.copy(stump((pad * 3 + (pad > 3 ? 1 : 0)) % stumps), [1, (960 - x) / 2600, 0, x, 0, 1, 0, 0, 0, 0, 1, 0]);
    }
    const isStump = (px: number, row: number) => Array.from({ length: pads }, (_, pad) => 960 + (pad - (pads - 1) / 2) * 240).some((x) => Math.hypot((px - x) / 128, (row - 640) / 74) < 1);
    place.strew([tuft], 120, [-20, 512, 1940, 738], { size: [0.7, 1.3], tints: ["#5f9a70", "#6fa877", "#4f8a6c"], apart: 44, clumps: 1.2, skip: isStump });
    place.strew([cottonGrass, (look) => cottonGrass(look + 1)], 15, [30, 700, 1890, 742], { size: [0.8, 1.25], apart: 70, clumps: 1.6, skip: (px, row) => isStump(px, row - 20) || row > shoreOf(px) - 8 });
    for (let pebble = 0; pebble < 46; pebble++) {
        const px = random() * 1960 - 20;
        place.put(fieldstone(pebble), px, shoreOf(px) - between(random, -3, 7), { size: between(random, 0.5, 1.5), tint: ["#6f7990", "#828ba0", "#5f6880"][pebble % 3], turn: pebble, z: -3 });
    }
};

const layShallows = (place: Place): void => {
    const float = (mould: Mould, px: number, row: number, size: number, tint: string, other: string, turn: number, z: number) => place.put(mould, px, row, { size, tint, other, turn, z });
    for (const [variant, px, row, size] of [[0, 34, 792, 1.5], [1, 88, 806, 1.25], [2, -8, 826, 1.7], [1, 1888, 800, 1.5], [2, 1836, 786, 1.2], [0, 1918, 842, 1.8], [2, 1872, 1012, 2.3], [0, 1916, 1030, 2.6], [1, 1858, 1040, 2.1], [0, 610, 1040, 1.9], [2, 664, 1052, 1.6]] as const) float(reed(variant), px, row, size, "#ffffff", "#ffffff", variant + px, -4);
    for (const [variant, px, row, size] of [[1, 150, 816, 1.3], [0, 206, 834, 1.5], [1, 172, 852, 1.2], [1, 1790, 812, 1.4], [2, 742, 1002, 1.9], [1, 806, 1018, 1.7], [1, 716, 1030, 1.6], [0, 1392, 1016, 1.9], [1, 1330, 1030, 1.7], [1, 1448, 1034, 1.5]] as const) float(lily(variant), px, row, size, ["#4f8f6a", "#5b9c70"][variant % 2], "#cfa3b8", px, 0.5);
    for (const [variant, px, row, size] of [[1, 520, 784, 2.1], [4, 566, 792, 1.4], [2, 1292, 780, 1.7], [0, 1010, 776, 1.2], [3, 1738, 1024, 2.6]] as const) float(fieldstone(variant), px, row, size, "#5c667e", "#5c667e", variant, -2);
};

const water: Water = { shoreOf, squeeze: 2.42, tones: ["#2f4f7c", "#1c3764", "#12264d", "#0c1a3a"], shown: [0.66, 0.36], glint: "#8fb0dc", rim: "#b9d0ee", seed: 4 };
const mirrorRow = (row: number): number => shoreOf(moonAt[0]) + (shoreOf(moonAt[0]) - row) / water.squeeze;
const drawScene = (context: Paint, pads: number): boolean => {
    const [back, crest, front] = ["loneWolf place", "loneWolf crag", "loneWolf shallows"];
    const lay = (own: Paint) => north.layer(own, back, `${pads}`, (place) => layNorth(place, pads), undefined, true);
    const raise = (own: Paint) => drawToyLayer(own, crest, "", (toys) => void layCrag(new Place(toys, north)), north.mood, { ...north.view, view: { ...north.view.view, focus: north.reachOf(cragRow) } });
    const wade = (own: Paint) => north.layer(own, front, "", layShallows);
    if (!hasLayer(context, back, `${pads}`) || !hasLayer(context, crest, "") || !hasLayer(context, front, "")) return lay(context) && raise(context) && wade(context);
    drawLayer(context, "loneWolf north", `${pads}`, (own) => {
        raise(own);
        own.globalCompositeOperation = "destination-out";
        own.fillStyle = fadeDown(own, 436, 466, "#00000000", "#000000");
        own.fillRect(0, 436, 1920, 644);
        own.globalCompositeOperation = "destination-over";
        lay(own);
        own.globalCompositeOperation = "source-over";
        layMirror(own, water);
        const { sun } = north.air;
        const [middle, high] = [mirrorRow(moonAt[1]), moonAt[2] / water.squeeze];
        if (sun) own.fillStyle = sun[0];
        for (let strip = 0; sun && strip < 34; strip++) {
            const row = high * (-0.98 + (1.96 * (strip + 0.8 * luck(strip, 1))) / 34);
            const half = moonAt[2] * Math.sqrt(1 - (row / high) ** 2);
            own.globalAlpha = 0.3 + 0.6 * luck(strip, 2);
            own.beginPath();
            own.ellipse(moonAt[0] + (luck(strip, 6) - 0.5) * 40, middle + row, half * (0.5 + 0.66 * luck(strip, 3)), 0.8 + 2.4 * luck(strip, 4), 0, 0, whole);
            own.fill();
        }
        own.globalAlpha = 1;
        wade(own);
    }, null);
    return true;
};

const wolfSize = 3.15;
const wolfTurn = Math.PI - 0.24;
const wolfToy = (key: string, mould: () => Mould, box: Wanted["box"]): Wanted => ({ key: `north ${key}`, box, floats: true, build: standing((toys) => toys.put(mould(), 0, 0, { size: wolfSize, turn: wolfTurn, z: 0 }), 0.06) });
const wolfParts = [wolfToy("wolf body", wolfBody, [220, 170, 60, 0])];
const wolfHeads = Array.from({ length: wolfPoses }, (_, pose) => wolfToy(`wolf head ${pose}`, () => wolfHead(pose), [190, 230, 120, -60]));
const wolfBrush = wolfToy("wolf tail", wolfTail, [90, 130, -34, 20]);
let sheet: OffscreenCanvasRenderingContext2D | undefined;
const drawHero = (context: Paint, howl: number, now: number): void => {
    const [x, y] = [wolfAt[0], wolfAt[1] + 4];
    const unit = context.canvas.width / 1920;
    const [left, top, wide, tall] = [-180, -252, 348, 300];
    sheet ??= new OffscreenCanvas(1, 1).getContext("2d")!;
    const { canvas } = sheet;
    if (canvas.width !== context.canvas.width) Object.assign(canvas, { width: context.canvas.width, height: Math.ceil(tall * unit) });
    sheet.setTransform(unit, 0, 0, unit, -left * unit, -top * unit);
    sheet.clearRect(left, top, wide, tall);
    const own = sheet as unknown as Paint;
    showToy(own, wolfBrush, 22 * wolfSize * 0.97, -34 * wolfSize, { turn: Math.sin(now / 620) * 0.09 + 0.05 * Math.sin(now / 233), others: () => [...wolfParts, ...wolfHeads] });
    showToy(own, wolfParts[0], 0, 0);
    showToy(own, wolfHeads[Math.round(howl * (wolfPoses - 1))], 0, 0);
    for (const isMirrored of [true, false]) {
        context.save();
        context.translate(x + (isMirrored ? 2.4 * Math.sin(now / 610) : 0), isMirrored ? mirrorRow(y) : y);
        if (isMirrored) context.scale(1, -1 / water.squeeze);
        if (isMirrored) context.globalAlpha *= 0.62;
        context.drawImage(canvas, 0, 0, wide * unit, tall * unit, left, top, wide, tall);
        context.restore();
    }
    if (howl < 0.6) return;
    for (let puff = 0; puff < 4; puff++) {
        const share = (now / 900 + puff / 4) % 1;
        context.save();
        context.globalAlpha = 0.5 * Math.sin(share * Math.PI) * smooth(0.6, 1, howl);
        drawPuff(context, "#e8f0ff", puff, x - 92 - share * 46, y - 190 - share * 44, 16 + 38 * share, 0.5 * Math.sin(puff * 2 + share));
        context.restore();
    }
};

const jetty: Wanted = { key: "north jetty", box: [680, 250, 40, 0], floats: true, build: standing((toys) => {
    const { loose } = toys;
    const boards = ["#7d5f49", "#8c6c53", "#6f5442", "#947558"] as const;
    for (let board = 0; board < 31; board++) loose.box({ kind: "wood", colour: boards[(board * 3 + (board % 5)) % 4] }, -322 + board * 20.6, (luck(board, 1) - 0.5) * 7, 21 + luck(board, 2) * 1.6, 18.6, 82, 6, 1.6);
    for (const y of [-34, 34]) loose.box({ kind: "wood", colour: "#5d4637" }, -20, y, 12, 610, 9, 9, 2);
    for (const [x, y, high] of [[-250, 38, 50], [-60, 39, 44], [132, 38, 52], [292, 36, 46], [-160, -40, 40], [60, -40, 46], [286, -40, 40]]) {
        loose.post({ kind: "wood", colour: "#69503f" }, x, y, -70, 9, 70 + high, 3, 8);
        loose.post({ kind: "metal", colour: "#8d8f97" }, x, y, high - 5, 9.4, 3, 1);
    }
    toys.put(hookLamp(), 286, 36, { size: 2.4, z: 40, turn: Math.PI });
    toys.put(crate(), -196, -8, { size: 1.25, z: 27, turn: 0.2 });
    toys.put(coil(0), -112, 6, { size: 0.95, z: 27 });
    toys.put(bollard(), 88, -22, { size: 0.95, z: 27 });
    loose.tube({ kind: "cloth", colour: "#c9b48c" }, [[88, -22, 40], [40, -60, 26], [-20, -96, 22], [-70, -120, 34]], 1.6, 7);
    toys.light([262, 60, 116], 210, "#ffb45c", 2.2);
}, 0.27) };
const planeAt: Flat = [256, 926];
const plane: Wanted = { key: "north plane", box: [470, 300, 96, 0], floats: true, build: standing((toys) => toys.put(floatPlane(), 0, 0, { size: 2.75, turn: 0.42, z: -9 }), 0.25) };
const mooseAt: Flat = [1742, 968];
const moosePictures = Array.from({ length: moosePoses }, (_, pose): Wanted => ({ key: `north moose ${pose}`, box: [330, 290, 100, -50], floats: true, build: standing((toys) => toys.put(moose(pose), 0, 0, { size: 3.1, turn: Math.PI - 0.5, z: -21 * 3.1 }), 0.24) }));

const mirroredToy = (context: Paint, toy: Wanted, [x, y]: Flat, share: number, turn = 0, sway = 0): void => {
    context.save();
    context.globalAlpha = share;
    context.translate(x + sway, y);
    context.scale(1, -0.5);
    showToy(context, toy, 0, 0, { turn: -turn });
    context.restore();
};
const drawRipples = (context: Paint, now: number): void => {
    context.strokeStyle = "#a9c4e6";
    for (let ring = 0; ring < 3; ring++) {
        const share = (now / 3400 + ring / 3) % 1;
        context.globalAlpha = 0.34 * (1 - share) * Math.min(1, share * 5);
        context.lineWidth = 2.4 - share;
        context.beginPath();
        for (const [x, y, size] of [[planeAt[0] + 6, planeAt[1] + 4, 150], [mooseAt[0] - 6, mooseAt[1], 120]]) {
            context.moveTo(x + size * (0.4 + share), y);
            context.ellipse(x, y, size * (0.4 + share), size * (0.09 + 0.2 * share), 0, 0, whole);
        }
        context.stroke();
    }
    context.globalAlpha = 1;
};
const flakes = Array.from({ length: 34 }, (_, flake) => {
    const share = luck(flake, 3) ** 0.8;
    return { x: moonAt[0] + (luck(flake, 1) - 0.5) * (120 + 90 * share), y: 762 + 236 * share, beat: 520 + 260 * luck(flake, 5), long: (8 + 18 * luck(flake, 7)) * (0.5 + share), thick: 0.9 + 1.7 * share };
});
const drawGlitter = (context: Paint, now: number, tone: string): void => {
    for (const low of [0.1, 0.25, 0.4, 0.55, 0.7, 0.85]) {
        const high = low + 0.15;
        context.fillStyle = alpha(tone, low);
        context.beginPath();
        for (const [flake, { x, y, beat, long, thick }] of flakes.entries()) {
            const shown = Math.sin(now / beat + flake * 2.4);
            if (shown < low || shown >= high) continue;
            context.moveTo(x + long * shown, y);
            context.ellipse(x, y, long * shown, thick * shown, 0, 0, whole);
        }
        context.fill();
    }
};
const drawMist = (context: Paint, now: number): void => {
    for (const [bank, [y, wide, high, strength]] of [[474, 620, 32, 0.55], [758, 660, 24, 0.34]].entries()) {
        context.save();
        context.translate(((bank * 1300 + now / (38 + bank * 9)) % (1920 + wide * 2)) - wide, y);
        context.scale(1, high / wide);
        context.globalAlpha = strength;
        drawGlow(context, 0, 0, wide, "#a9c4e6");
        context.restore();
    }
};

const diver: Wanted = { key: "north loon", box: [90, 60, 16, 0], floats: true, build: standing((toys) => toys.put(loon(), 0, 0, { size: 1.75, turn: 0.25, z: 0 }), 0.24) };
const drawDiver = (context: Paint, now: number): void => {
    const way = (now / 90000) % 2;
    const [x, y] = [600 + 760 * (way < 1 ? way : 2 - way), 884 + 1.2 * Math.sin(now / 900)];
    context.save();
    context.translate(x, y);
    context.scale(way < 1 ? 1 : -1, 1);
    context.strokeStyle = "#a9c4e6";
    context.lineWidth = 1.8;
    for (const side of [-1, 1]) for (const wave of [0, 1]) {
        context.globalAlpha = 0.3 - wave * 0.1;
        context.beginPath();
        context.moveTo(20 - wave * 26, side * wave * 2);
        context.quadraticCurveTo(-24 - wave * 34, side * (5 + wave * 3), -80 - wave * 46, side * (14 + wave * 7));
        context.stroke();
    }
    context.restore();
    context.save();
    context.translate(x, y);
    context.scale(way < 1 ? 1 : -1, 1);
    mirroredToy(context, diver, [0, 2], 0.3);
    showToy(context, diver, 0, 0);
    context.restore();
};

export const eyesAt: readonly Flat[] = [[62, 452], [336, 462], [604, 458], [872, 460], [1148, 456], [1822, 462]];
export const drawNorth = (context: Paint, pads: number, howl: number, stirred: number, now: number): boolean => {
    if (!drawScene(context, pads)) return false;
    inMood(north.mood, () => {
        keepToys(context, [...wolfParts, wolfBrush, ...wolfHeads, ...moosePictures, plane, jetty, diver], 1, true);
        drawMist(context, now);
        north.hazed(context, 472, () => drawHero(context, howl, now));
        if (north.air.sun) drawGlitter(context, now, north.air.sun[0]);
        drawDiver(context, now);
        drawRipples(context, now);
        const [bob, roll] = [1.6 * Math.sin(now / 1500), 0.009 * Math.sin(now / 1900 + 1)];
        mirroredToy(context, plane, [planeAt[0], planeAt[1] + 2], 0.3, roll, 2 * Math.sin(now / 700));
        showToy(context, plane, planeAt[0], planeAt[1] + bob, { turn: roll });
        showToy(context, jetty, 300, 974);
        drawGlow(context, 555, 868, 120, "#ffb45c");
        const [beast, swayed] = [moosePictures[Math.round(stirred * (moosePoses - 1))], 0.007 * Math.sin(now / 1700)];
        mirroredToy(context, beast, mooseAt, 0.28, swayed, 2 * Math.sin(now / 640));
        showToy(context, beast, ...mooseAt, { turn: swayed });
    });
    return true;
};

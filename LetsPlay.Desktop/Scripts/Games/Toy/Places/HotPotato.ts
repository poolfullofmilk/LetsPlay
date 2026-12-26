import type { Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { fireball } from "../../Scenery.ts";
import { person } from "../Folk.ts";
import type { Place, Spot } from "../Front.ts";
import { flatToy, Front, showToy, skies, standing } from "../Front.ts";
import { armchair } from "../Indoors.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { rock, tuft } from "../Models.ts";
import type { Flat, Vec } from "../Mould.ts";
import { lumps, moved, placed, spun } from "../Mould.ts";
import { cattleDog, cattleDogHead, cockatoo, coolBox, desertPea, drumGrill, ghostGum, homestead, joey, kangaroo, kangarooHead, kangarooPaw, kangarooSign, koala, oldGum, pumpTower, pumpWheel, redRock, spinifex, sprinkler, termiteHill, ute, waterTank } from "../Outback.ts";
import { of, paperLantern, washingLine } from "../Outdoors.ts";
import { brass, fieldstone, flagstone, luck, skin, whole } from "../Props.ts";
import { marram, surfboard } from "../Shores.ts";
import { drawPlume, drawPoof } from "../Smoke.ts";
import type { Box, Build, Wanted } from "../Toys.ts";
import { hasToys, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const steel = skin("metal", "#8f969c");

export const outback = new Front({ foot: 620, horizon: 176, deep: 1500, seed: 14, sky: { ...skies.evening, bands: ["#5b87c4", "#86aad2", "#d9bfae", "#ffcf96"], haze: "#e3ad86", reach: 7000, cloud: "#ffe1cb", mood: { lamp: [-0.66, 0.42, 0.62], tint: [1.17, 1, 0.82], dome: [0.4, 0.42, 0.52], front: 1.4, exposure: 1.08 } } });
const { eye, high } = outback;
const far = 2600;
const spotAt = (px: number, row: number): Spot => {
    const grown = high / (row - eye);
    return { x: 960 + (px - 960) * grown, y: far - far * grown, z: 0, grown };
};

const lawnAt = (px: number, row: number): number => {
    const [x, y] = [(px - 960) / (px < 960 ? 770 : 730), (row - 614) / (row < 614 ? 376 : 424)];
    return (Math.abs(x) ** 2.7 + Math.abs(y) ** 2.7) ** (1 / 2.7) / (1 + 0.05 * lumps(Math.atan2(y, x) * 3, 1, 4) + 0.022 * lumps(Math.atan2(y, x) * 14, 2, 6));
};
const layLand = (place: Place): void => {
    const { toys } = place;
    const [deep, warm, pale] = ["#8f3f26", "#ab5230", "#c2714a"].map(colourOf);
    place.hill("#a8573a", 170, 160, 900, 2300, "sand");
    place.hill("#b0624a", 1650, 164, 900, 2500, "sand");
    place.ground(skin("sand", "#ffffff"), {
        rough: 0,
        toneAt: (x, away) => {
            const share = clamp(0.5 + 1.1 * lumps(x / 260, away / 190, 3) + 0.5 * lumps(x / 60, away / 60, 8), 0, 1);
            const tone = blend(share < 0.5 ? blend(deep, warm, share * 2) : blend(warm, pale, share * 2 - 1), colourOf("#cf8f66"), 0.7 * smooth(700, 1500, away));
            return `rgb(${tone.map((part) => Math.round(part * 255)).join(", ")})`;
        },
    });
    const [sides, rings] = [150, 26];
    const [shade, green, fresh, dry] = ["#486f33", "#56803a", "#6a9143", "#a08b48"].map(colourOf);
    toys.loose.wear(skin("grass", "#ffffff"));
    toys.loose.weave(sides, rings, (side, ring) => {
        const [turn, share] = [(side / sides) * whole, ring / (rings - 1)];
        const [wayX, wayY] = [Math.cos(turn) * 100, Math.sin(turn) * 100];
        const reach = 100 / lawnAt(960 + wayX, 614 + wayY);
        const [px, row] = [960 + (wayX * reach * share) / 100, 614 + (wayY * reach * share) / 100];
        const { x, y } = spotAt(px, row);
        const light = clamp(0.5 + 0.7 * lumps(px / 210, row / 120, 5) + 0.3 * lumps(px / 50, row / 34, 2), 0, 1);
        const tone = light < 0.5 ? blend(shade, green, light * 2) : blend(green, fresh, light * 2 - 1);
        toys.loose.dye(blend(tone, dry, 0.8 * smooth(0.86, 1.02, share + 0.16 * lumps(px / 38, row / 24, 7))));
        toys.loose.corner(x, y, ring === rings - 1 ? -1 : 3, 0, 0, 1);
    }, true);
};

const postRows: readonly Flat[] = [[-30, 250], [96, 246], [214, 244], [330, 240], [446, 237], [590, 236], [640, 235], [752, 234], [866, 233], [980, 233], [1102, 233], [1192, 234], [1280, 235], [1420, 238]];
const poles = [640, 1280];
const layFence = (place: Place): void => {
    const { loose } = place.toys;
    const tops = postRows.map(([px, row], at): Vec => {
        const { x, y, grown } = spotAt(px, row);
        const [isPole, lean] = [poles.includes(px), (luck(at, 3) - 0.5) * 7];
        const tall = isPole ? (row - 132) * grown : (46 + 6 * luck(at, 1)) * grown;
        loose.tube(skin("wood", of(["#8d735b", "#7b634e", "#9a8067"], at)), [[x, y, -4], [x + lean * 0.4, y, tall * 0.6], [x + lean, y, tall]], isPole ? 5.4 : 5 + 2.4 * luck(at, 2), 9);
        return [x + lean * 0.5, y + 5, 44 * grown];
    });
    for (const share of [0.32, 0.64, 0.94]) for (let part = 1; part < tops.length; part++) {
        const [[fromX, fromY, fromZ], [toX, toY, toZ]] = [tops[part - 1], tops[part]];
        loose.tube(skin("metal", "#7d736b"), [0, 0.33, 0.66, 1].map((along): Vec => [fromX + (toX - fromX) * along, fromY + (toY - fromY) * along, (fromZ + (toZ - fromZ) * along) * share - 3 * Math.sin(along * Math.PI)]), 0.9, 4);
    }
};

const leafy = { tint: "#7c9767", other: "#a5b685" };
const layFar = (place: Place): void => {
    const { toys } = place;
    place.put(redRock(), 985, 190, { size: 1.9 }, place.on(985, 186, 1500));
    for (const [px, row, size] of [[352, 184, 0.34], [408, 186, 0.27], [312, 186, 0.22]]) place.put(rock(1), px, row, { size: size * 5, tint: "#b8745f", turn: px }, place.on(px, row, 1500));
    place.strip(skin("sand", "#c98a5c"), [[1010, 236, 90], [1004, 222, 84], [1040, 208, 76], [1110, 196, 62], [1096, 186, 54], [1130, 179, 44]], 1);
    place.strew([spinifex, spinifex, marram], 74, [-40, 184, 1960, 230], { size: [0.7, 1.2], apart: 19, clumps: 1.5, skip: (px) => Math.abs(px - 1366) < 44 });
    for (const [variant, px, row, size] of [[1, 384, 210, 0.7], [0, 706, 206, 0.66], [2, 826, 202, 0.5], [0, 1216, 212, 0.74], [2, 556, 200, 0.46]] as const) place.put(termiteHill(variant), px, row, { size, turn: px });
    for (const [variant, px, row, size] of [[0, 612, 208, 0.96], [2, 1244, 202, 0.86], [1, 1180, 206, 0.74]] as const) place.put(ghostGum(variant), px, row, { size, turn: 0.2 * variant, ...leafy });
    place.put(pumpTower(), 470, 212, { size: 0.98 });
    place.put(waterTank(), 526, 214, { size: 0.78 });
    place.put(kangarooSign(), 902, 222, { size: 0.82 });
    place.put(kangaroo(), 1366, 228, { size: 1.42, turn: 2 });
    toys.top = 400;
};
const layHouse = (place: Place): void => {
    place.put(homestead(), 1664, 258, { size: 1.74, turn: -0.03 });
    place.put(waterTank(), 1892, 262, { size: 1.25, turn: 0.6 });
    const porch = place.at(1664, 258);
    const seat = (px: number): Spot => ({ x: porch.x + px * porch.grown, y: porch.y + 30 * porch.grown, z: porch.z + 16 * porch.grown, grown: porch.grown });
    place.put(armchair(2), 0, 0, { size: 1.02, turn: 0.2, tint: "#7a5238", other: "#b5533f" }, seat(-92));
    place.put(person({ legs: "sit", arms: "lap", head: "straw", shirt: "#c9803a", trousers: "#4d6176", beard: "full", hair: "#d8d0c2" }), 0, 0, { size: 0.98, turn: 0.2, z: 12.5 }, seat(-92));
    place.put(person({ arms: "wave", head: "bun", hair: "#8a573a", wears: "dress", shirt: "#4f7f78", apron: "#e6d5b6" }), 1694, 302, { size: 1.3, turn: -0.5 });
    for (const px of [-100, 62]) { const { x, y, z, grown } = seat(px); place.toys.light([x, y + 12 * grown, z + 20 * grown], 110, "#ffc070", 0.55); }
};
const layGrill = (place: Place): void => {
    for (const [reach, count] of [[262, 19], [196, 14], [126, 9], [56, 5]]) for (let at = 0; at < count; at++) {
        const turn = ((at + 0.3 * luck(at, reach)) / count) * whole + reach;
        place.put(flagstone(at + count), 960 + Math.cos(turn) * reach, 646 + Math.sin(turn) * reach * 0.36, { size: (reach * 5.4) / count / 33 * (0.96 + 0.16 * luck(at, 5)), turn: turn + Math.PI / 2, tint: of(["#a08a76", "#b0785a", "#93806f", "#a96f52", "#b39b84"], at * 3 + reach) });
    }
    place.put(drumGrill(), 960, 650, { size: 1.02 });
    const { x, y, z } = place.at(960, 640);
    place.toys.light([x, y + 6, z + 176], 190, "#ff8a3c", 0.7);
};
const layTree = (place: Place): void => {
    const { toys } = place;
    place.put(oldGum(), 140, 700, { size: 1, ...leafy });
    for (const [at, [px, row]] of ([[58, 742], [214, 730], [262, 760], [30, 700], [236, 700], [150, 744]] as const).entries()) {
        const { x, y, z } = place.at(px, row);
        toys.loose.sheet(skin("wood", of(["#8f5b3d", "#a66f4b", "#7d4d36"], at)), 7, 5, (across, down) => [x + (across - 0.5) * 44, y + (down - 0.5) * 15 + across * (at - 3) * 5, z + 2 + 6 * Math.sin(down * Math.PI) + 4 * across]);
    }
};
const spray: Point = { x: 1540, y: 886 };
const layWashing = (place: Place): void => {
    const { x, y, grown } = place.at(1806, 462);
    const { loose } = place.toys;
    const arm = (at: number, share: number): Vec => [x + Math.cos(at * (Math.PI / 2) + 0.5) * 74 * share * grown, y + Math.sin(at * (Math.PI / 2) + 0.5) * 74 * share * grown, (104 + 14 * share) * grown];
    loose.tube(steel, [[x, y, -4], [x, y, 112 * grown]], 3.2 * grown, 10);
    for (let at = 0; at < 4; at++) {
        loose.tube(steel, [[x, y, 100 * grown], arm(at, 1.04)], 1.9 * grown, 8);
        for (const share of [0.4, 0.7]) loose.tube(steel, [arm(at, share), arm(at + 1, share)], 0.6 * grown, 4);
        washingLine(place.toys, arm(at, 1), arm(at + 1, 1), { size: 1.4 * grown, sag: 1.5, tones: ["#e6d3ae", "#4f7f94", "#d9a13c", "#b8553b", "#7f9a6a"], seed: at * 3 + 2 });
    }
};
const layGuests = (place: Place): void => {
    const { toys } = place;
    const truck = place.put(ute(), 1806, 692, { size: 1.18, turn: Math.PI - 0.66, tint: "#3f8a94" });
    const inTray = (along: number, aside: number): Vec => {
        const [cos, sin, size] = [Math.cos(Math.PI - 0.66), Math.sin(Math.PI - 0.66), 1.18 * truck.grown];
        return [truck.x + (along * cos - aside * sin) * size, truck.y + (along * sin + aside * cos) * size, truck.z + 40 * size];
    };
    for (const [variant, along, aside, tip] of [[0, -52, 18, -0.34], [2, -44, -4, -0.24], [1, -56, -24, -0.42]] as const) {
        const [x, y, z] = inTray(along, aside);
        toys.copy(surfboard(variant), placed(moved(x, y, z), spun(tip, 1), [1.62, 0, 0, 0, 0, 1.62, 0, 0, 0, 0, 1.62, 0]));
    }
    place.put(coolBox(), 1690, 772, { size: 1.42, turn: 0.32 });
    place.put(sprinkler(), spray.x, spray.y, { size: 1.7 });
    const hose = ([[spray.x, spray.y + 4], [1584, 938], [1680, 930], [1742, 884], [1704, 846], [1754, 826], [1850, 842], [1960, 818]] as const).map(([px, row]): Vec => { const { x, y } = place.at(px, row); return [x, y, 5]; });
    const line = hose.slice(1).flatMap((spot, at) => Array.from({ length: 9 }, (_, step): Vec => {
        const [before, from, after, share] = [hose[Math.max(0, at - 1)], hose[at], hose[Math.min(hose.length - 1, at + 2)], step / 9];
        const mix = (axis: 0 | 1): number => from[axis] + 0.5 * share * (spot[axis] - before[axis] + share * (2 * before[axis] - 5 * from[axis] + 4 * spot[axis] - after[axis] + share * (3 * (from[axis] - spot[axis]) + after[axis] - before[axis])));
        return [mix(0), mix(1), 5];
    }));
    toys.loose.tube(skin("enamel", "#d19a34"), line, 3.4, 8);
    const wicket = place.at(1572, 366);
    for (const side of [-1, 0, 1]) toys.loose.tube(skin("wood", "#d9b27a"), [[wicket.x + side * 9, wicket.y, -2], [wicket.x + side * 9, wicket.y, 62]], 2.2, 9);
    for (const side of [-1, 1]) toys.loose.tube(brass, [[wicket.x + side * 5 - 4, wicket.y, 63], [wicket.x + side * 5 + 4, wicket.y, 63]], 1.3, 6);
    toys.loose.within(placed(moved(wicket.x + 40, wicket.y + 4, 0), spun(-0.3, 1)), () => {
        toys.loose.box(skin("wood", "#dcb980"), 0, 0, 0, 15, 5, 48, 2.4);
        toys.loose.tube(skin("cloth", "#b8402f"), [[0, 0, 46], [0, 0, 72]], 2.7, 9);
    });
    toys.loose.ball(skin("enamel", "#b8352c"), wicket.x - 34, wicket.y + 26, 7, 5.6);
};
const layEdges = (place: Place): void => {
    place.put(termiteHill(1), 378, 300, { size: 1.05, turn: 1 });
    place.put(termiteHill(2), 1846, 1000, { size: 1.5, turn: 2 });
    place.put(termiteHill(0), 40, 884, { size: 1.2, turn: 0.4 });
    const isTaken = (px: number, row: number): boolean => lawnAt(px, row) < 1.04 || Math.hypot(px - 226, (row - 940) * 1.4) < 130 || (px > 1560 && row > 430 && row < 850) || (px > 1440 && row < 340);
    place.strew([spinifex, tuft, spinifex, marram], 84, [-20, 250, 1940, 1074], { size: [1.1, 1.9], tints: ["#a79a52", "#b7a765", "#8f8a4a"], apart: 34, skip: isTaken });
    place.strew([fieldstone, rock], 44, [-20, 250, 1940, 1070], { size: [0.5, 1.3], tints: ["#a9583a", "#8f4a34", "#c07a56"], apart: 40, skip: isTaken });
    for (const [variant, px, row, size] of [[1, 372, 1046, 1.9], [0, 420, 1066, 2.1], [1, 1604, 1040, 2.1], [0, 1662, 1062, 1.9], [1, 1530, 1064, 1.7], [1, 338, 342, 1.1], [1, 1902, 336, 1.2], [0, 1884, 900, 1.8]] as const) place.put(kangarooPaw(variant), px, row, { size, turn: px });
    for (const [variant, px, row, size] of [[2, 316, 896, 2], [0, 86, 1000, 2.4], [1, 1716, 1016, 2.4], [2, 1770, 868, 2], [1, 92, 792, 1.8], [2, 1420, 1052, 2.2]] as const) place.put(desertPea(variant), px, row, { size, turn: px });
    const { x, y } = place.at(300, 958);
    place.toys.loose.lathe(skin("enamel", "#2f7f92"), x, y, 0, [[0, 0, 0, -1], [27, 0, 1, -0.4], [22, 13, 1, 0.3], [19, 13, -0.6, 0.8], [18, 6, -1, 0.3], [0, 6, 0, 1]], 30);
    place.toys.loose.lathe(skin("water", "#6fa9b5"), x, y, 10, [[0, 0, 0, 1], [18.6, 0, 0, 1]], 26);
    for (let at = 0; at < 46; at++) {
        const turn = luck(at, 1) * whole;
        const edge = 0.9 + 0.09 * luck(at, 2);
        const [px, row] = [960 + Math.cos(turn) * 750 * edge, 614 + Math.sin(turn) * 390 * edge];
        if (lawnAt(px, row) < 1.05) place.put(tuft(), px, row, { size: 1.1 + 0.7 * luck(at, 3), tint: of(["#7f9a48", "#9a9a4c", "#6a8c40"], at), turn: at });
    }
};

export const layFarm = (place: Place): void => {
    place.toys.blades = 8;
    layLand(place);
    layFar(place);
    layFence(place);
    layHouse(place);
    layGrill(place);
    layTree(place);
    layWashing(place);
    layGuests(place);
    layEdges(place);
    for (const [spots, away] of [[[[286, 196], [640, 132]], 1], [[[640, 132], [1280, 132]], 2], [[[1280, 132], [1462, 168]], 3]] as const) place.strung("bulbs", spots, -spotAt(960, 235).y, { sag: away > 1 ? 36 : 40, size: 1.1, tones: ["#ffd27a", "#ffb35c", "#ffe2a0"], seed: away });
};

const kept = (key: string, box: Box, build: Build, tip: number): Wanted => ({ key: `hotPotato ${key}`, box, build: standing(build, tip), floats: true });
const lampions = [[86, 372, 1.15, "#d9473a"], [196, 332, 0.95, "#e8a92f"], [292, 392, 1.05, "#dc6f9a"], [18, 452, 0.9, "#3f8fb5"]] as const;
const lampion = (at: number): Wanted => kept(`lampion ${at}`, [90, 120, 30, 6], (toys) => toys.put(paperLantern(at), 0, 0, { size: 1.7 * lampions[at][2], tint: lampions[at][3], other: "#4a3a34" }), 0.06);
const wheel = (phase: number): Wanted => flatToy(`hotPotato wheel ${phase}`, [76, 76], (mould) => pumpWheel(mould, phase / 4));
const dogAt = { x: 196, y: 930 };
const body = (wag: number): Wanted => kept(`dog ${wag}`, [190, 170, 60, 6], (toys) => toys.put(cattleDog(wag), 0, 0, { size: 3.7, turn: 0.5 }), 0.24);
const head = (isStartled: boolean): Wanted => kept(`dog head ${isStartled}`, [130, 130, 14, 10], (toys) => toys.put(cattleDogHead(isStartled), 0, 0, { size: 3.7, turn: 0.62 }), 0.24);
const rooHead = (turn: number): Wanted => kept(`kangaroo ${turn}`, [80, 90, 18, 4], (toys) => toys.put(kangarooHead(), 0, 0, { size: 1.46, turn: 1.1 + turn * 0.18 }), 0.2);
const young: Wanted = kept("joey", [54, 60, 6, 2], (toys) => toys.put(joey(), 0, 0, { size: 1, turn: 2 }), 0.2);
const sleeper = (isAwake: boolean): Wanted => kept(`koala ${isAwake}`, [110, 120, 42, 4], (toys) => toys.put(koala(isAwake), 0, 0, { size: 1.42, turn: -0.12, leaning: 0.1 }), 0.16);
const parrot = (pose: "sit" | "call" | number): Wanted => kept(`cockatoo ${pose}`, [90, 90, 14, 0], (toys) => toys.put(cockatoo(pose), 0, 0, { size: 1.02, turn: 0.5 }), 0.1);
const show = (context: Paint, wanted: Wanted, x: number, y: number, turn = 0, others?: () => readonly Wanted[]): boolean => showToy(context, wanted, x, y, { turn, others });

const drawBird = (context: Paint, now: number, isStartled: boolean): void => {
    const post: Point = { x: 590, y: 190 };
    const beat = (now / 1000) % 19;
    if (beat > 13.4) return;
    const flapping = (): Wanted[] => [0, 1, 2, 3, 4, 5].map(parrot);
    if (beat < 2.6 || beat > 10.6) {
        const share = beat < 2.6 ? 1 - beat / 2.6 : (beat - 10.6) / 2.8;
        const side = beat < 2.6 ? -1 : 1;
        show(context, parrot(Math.floor(now / 80) % 6), post.x + side * 620 * share, post.y - 8 - 92 * Math.sin(share * 1.5), side * -0.1 * share, flapping);
    } else show(context, parrot(isStartled || beat % 4 > 3.1 ? "call" : "sit"), post.x, post.y, 0, () => [parrot("sit"), parrot("call")]);
};
const drawSpray = (context: Paint, now: number): void => {
    context.lineCap = "round";
    for (let arm = 0; arm < 3; arm++) {
        const turn = now / 900 + (arm / 3) * whole;
        const at = (share: number, aside = 0): Flat => {
            const late = turn - share * 0.8 + aside;
            return [spray.x + Math.cos(late) * 112 * share, spray.y - 20 + Math.sin(late) * 50 * share - 58 * Math.sin(share * 2.7) + 26 * share];
        };
        context.strokeStyle = "rgba(226, 242, 244, 0.34)";
        context.lineWidth = 2.2;
        context.beginPath();
        for (let step = 0; step <= 12; step++) context.lineTo(...at(step * 0.05));
        context.stroke();
        context.fillStyle = "rgba(232, 246, 247, 0.6)";
        context.beginPath();
        for (let drop = 0; drop < 34; drop++) {
            const share = 0.12 + 0.88 * ((luck(drop, arm) + now / 620) % 1);
            const [x, y] = at(share, (luck(drop, arm + 5) - 0.5) * 0.34 * share);
            const size = 0.9 + 1.5 * luck(drop, 9) * share;
            context.moveTo(x + size, y);
            context.ellipse(x, y, size, size * 1.3, 0, 0, whole);
        }
        context.fill();
    }
};

const steam = "#efe4d3";
const [mash, crust, peelTone] = ["#f7dc9a", "#e2953a", "#a06a35"];
const lumpsOf = (tone: string): Wanted[] => [0, 1, 2].map((variant) => flatToy(`farm mash ${tone} ${variant}`, [76, 76], (mould) => {
    for (let lump = 0; lump < 5; lump++) mould.blob(skin("clay", tone), lump ? Math.cos(lump * 1.57 + variant) * 11 : 0, lump ? Math.sin(lump * 1.57 + variant) * 9 : 0, lump ? -3 : 3, lump ? 11 + 4 * luck(variant, lump) : 16, lump ? 10 + 4 * luck(lump, variant) : 14, 10, 0.24, lump + variant * 7, 1.4, 18);
}));
const [mashes, crusts] = [mash, crust].map(lumpsOf);
const peels = [0, 1].map((variant) => flatToy(`farm peel ${variant}`, [54, 36], (mould) => mould.sheet(skin("felt", variant ? peelTone : "#b98147"), 12, 5, (across, down) => { const turn = (across - 0.5) * 2.6; return [20 * Math.sin(turn), (down - 0.5) * 13 * Math.cos((across - 0.5) * 2.6) - 5 * Math.cos(turn), 7 * Math.cos(turn) + 3 * Math.sin(down * 3)]; })));
const bursts = [...mashes, ...crusts, ...peels];
export const drawMashed = (context: Paint, { x, y }: Point, share: number): boolean => {
    if (!keepToys(context, bursts, 1, true)) return false;
    const [base, out] = [context.globalAlpha, 1 - (1 - Math.min(1, share * 1.5)) ** 3];
    drawPoof(context, steam, x, y, 210, Math.max(0.001, share));
    if (share < 0.4) fireball(context, x, y, 120 + 260 * share, 1 - share / 0.4);
    context.globalAlpha = base * Math.min(1, (1 - share) * 2.4);
    for (const [kinds, count, far, big, falls] of [[peels, 9, 190, 27, 150], [crusts, 11, 150, 22, 110], [mashes, 15, 116, 25, 84]] as const) for (let bit = 0; bit < count; bit++) {
        const [turn, reach] = [bit * 2.4 + far, far * out * (0.45 + 0.75 * luck(bit, far))];
        showToy(context, of(kinds, bit), x + Math.cos(turn) * reach, y + Math.sin(turn) * reach * 0.86 - 60 * Math.sin(share * 2.6) + share * share * falls * 1.6, { turn: turn + share * (bit % 2 ? 5 : -5), size: (big / 24) * (0.6 + 0.6 * luck(far, bit)) * (1 - share * 0.4), others: () => bursts });
    }
    context.globalAlpha = base;
    return true;
};
export const drawSteam = (context: Paint, x: number, y: number, now: number, size: number): boolean => {
    if (!hasToys()) return false;
    drawPlume(context, steam, x, y, now, size);
    return true;
};

let eyes: Point & { at: number } = { x: 960, y: 486, at: 0 };
const following = ({ x, y }: Point, now: number): Point => {
    const share = now >= eyes.at && now - eyes.at < 1000 ? 1 - Math.exp((eyes.at - now) / 140) : 1;
    eyes = { x: eyes.x + (x - eyes.x) * share, y: eyes.y + (y - eyes.y) * share, at: now };
    return eyes;
};
export const drawFarmLife = (context: Paint, hot: Point, since: number, now: number): void => inMood(outback.mood, () => {
    const look = following(hot, now);
    keepToys(context, bursts, 1, true);
    const startled = clamp(since / 520, 0, 1);
    const isStartled = startled < 1;
    const spin = now / 1500;
    const blade = whole / 16;
    outback.hazed(context, 212, () => show(context, wheel(Math.floor((spin % blade) / (blade / 4))), 470, 100, (spin % (blade / 4)), () => [0, 1, 2, 3].map(wheel)));
    outback.hazed(context, 228, () => {
        show(context, young, 1355, 180 + 22 * Math.sin(startled * Math.PI) + 1.6 * Math.sin(now / 700));
        show(context, rooHead(clamp(Math.round((1360 - look.x) / 130), 0, 8)), 1359, 124, 0.03 * Math.sin(now / 900), () => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(rooHead));
    });
    drawBird(context, now, isStartled);
    show(context, sleeper(since < 900), 168, 512, 0.012 * Math.sin(now / 1100), () => [sleeper(false), sleeper(true)]);
    for (const [at, [x, y, size]] of lampions.entries()) {
        context.save();
        context.translate(x, y - 70 * size);
        context.rotate(Math.sin(now / 1300 + at * 1.7) * 0.06);
        context.strokeStyle = "#4a3a34";
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(0, -30);
        context.lineTo(0, 40 * size);
        context.stroke();
        show(context, lampion(at), 0, 106 * size, 0, () => [0, 1, 2, 3].map(lampion));
        context.restore();
    }
    drawSpray(context, now);
    const jump = Math.sin(startled * Math.PI) * 34;
    const wag = Math.round(Math.sin(now / 130) * 2) / 2;
    show(context, body(wag), dogAt.x, dogAt.y - jump, 0, () => [-1, -0.5, 0, 0.5, 1].map(body));
    show(context, head(isStartled), dogAt.x + 28, dogAt.y - 112 - jump, Math.atan2(look.y - (dogAt.y - 134), look.x - dogAt.x) * 0.22, () => [head(false), head(true)]);
});

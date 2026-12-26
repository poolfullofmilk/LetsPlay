import type { Pillar, Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { between, pick, seeded } from "../../Random.ts";
import { shade } from "../../Scenery.ts";
import { glideOf, phaseOf } from "../../Theme.ts";
import { dog, horse, pigeon } from "../Beasts.ts";
import { advertColumn, autumnLeaf, carouselFloor, carouselRoof, compassRose, crownHigh, crownReach, leafHeap, newspaper, parkPillar, pram, puppetTheatre, roaster, roundCrown, spokedWheel } from "../CityPark.ts";
import { mixed } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { focus } from "../Focus.ts";
import { person } from "../Folk.ts";
import { barrow, bench, bloom } from "../GardenLand.ts";
import { layGround } from "../GolfCourse.ts";
import { chair, gardenTool } from "../Indoors.ts";
import { blend, colourOf, smooth, walk } from "../Isle.ts";
import { sailer } from "../LagoonLand.ts";
import { model, tuft } from "../Models.ts";
import type { Flat, Kind, Mould, Skin } from "../Mould.ts";
import { lumps, moved, placed, sized, spun } from "../Mould.ts";
import { fence, fenced, of, streetLamp } from "../Outdoors.ts";
import { brass, flagstone, lanterns, layWater, luck, ribbon, whole } from "../Props.ts";
import { splinedFlat } from "../RaceTrack.ts";
import { drawPlume, steam } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import type { Box, Build, Wanted } from "../Toys.ts";
import { drawToy, inMood } from "../Toys.ts";
import { maple } from "../WoodLand.ts";

type Paint = CanvasRenderingContext2D;
const skin = (kind: Kind, colour: string, tint?: 1 | 2): Skin => ({ kind, colour, tint });

export const october: Partial<Mood> = { lamp: [-0.68, -0.42, 0.6], spread: 0.14, tint: [1.2, 1.04, 0.82], dome: [0.4, 0.43, 0.52], pool: [900, 480, 1500, 0.22] };

const middle: Point = { x: 960, y: 540 };
const walks = [splinedFlat([[-60, 292], [260, 330], [620, 520], [960, 540], [1320, 560], [1620, 330], [1980, 290]], 14), splinedFlat([[960, 540], [900, 760], [660, 900], [620, 1140]], 12), splinedFlat([[960, 540], [1040, 330], [1010, 190], [1120, 30]], 12)];
const basin = { x: 1925, y: 1120, reach: 300 };
const basinAt = (turn: number): number => 1 / Math.cos((((turn + whole + Math.PI / 8) % (Math.PI / 4)) - Math.PI / 8));
const wetAt = (x: number, y: number): number => Math.hypot(x - basin.x, y - basin.y) / basinAt(Math.atan2(y - basin.y, x - basin.x)) - basin.reach;
const walkAt = (x: number, y: number): number => Math.min(...walks.flat().map(([atX, atY]) => Math.hypot(x - atX, y - atY)));
const roundAt = (x: number, y: number): number => Math.hypot(x - middle.x, y - middle.y);

const lawn = Array.from({ length: 12 }, (_, step) => skin("grass", mixed("#6c8640", "#97a54e", step / 11)));
const street = skin("stone", "#8f8678");
const skinAt = (x: number, y: number): Skin => (y < 78 ? street : lawn[clamp(Math.round((lumps(x / 310, y / 210, 4) * 0.8 + lumps(x / 64, y / 50, 9) * 0.26 + 0.5) * 11), 0, 11)]);

const kerb = (variant: number): Mould => model(`cursorTag kerb ${variant}`, (mould) => mould.box(skin("stone", "#ffffff", 1), 0, 0, -3, 17 + variant, 6.4, 8 + 0.6 * variant, 1.7));
const layWalks = (toys: Diorama): void => {
    const { loose } = toys;
    const [worn, pale] = ["#ab9068", "#cdb488"].map(colourOf);
    const dyed = (x: number, y: number, light: number): void => loose.dye(blend(worn, pale, clamp(light + 1.1 * lumps(x / 34, y / 30, 5) + 0.5 * lumps(x / 8, y / 8, 2), 0, 1)));
    loose.wear(skin("sand", "#ffffff"));
    for (const [way, line] of walks.entries()) ribbon(toys, line, 9, () => 29, (x, y, out) => {
        dyed(x, y, 0.72 - 0.5 * out * out);
        return 0.9 + way * 0.1;
    });
    loose.weave(72, 9, (side, ring) => {
        const [turn, reach] = [(side / 72) * whole, 118 * (ring / 8)];
        const [x, y] = [middle.x + Math.cos(turn) * reach, middle.y + Math.sin(turn) * reach];
        dyed(x, y, 0.62);
        loose.corner(x, y, 1.3, 0, 0, 1);
    }, true);
    const stone = (x: number, y: number, turn: number, at: number): void => {
        if (y > 90 && wetAt(x, y) > 16) toys.put(kerb(at % 3), x, y, { turn, tint: of(["#b9ae99", "#c6bba5", "#a99e8a", "#beb29a"], at * 7 + (at >> 2)), z: 0.3 * luck(at, 2) });
    };
    for (const [way, line] of walks.entries()) for (const side of [-1, 1]) walk(line.map(([x, y]) => ({ x, y })), 19.6, (x, y, turn, at) => {
        const [atX, atY] = [x - Math.sin(turn) * side * 31, y + Math.cos(turn) * side * 31];
        if (roundAt(atX, atY) > 122) stone(atX, atY, turn, at + way * 5 + side);
    });
    for (let at = 0; at < 39; at++) {
        const turn = (at / 39) * whole;
        const [x, y] = [middle.x + Math.cos(turn) * 120, middle.y + Math.sin(turn) * 120];
        if (walkAt(x, y) > 32) stone(x, y, turn + Math.PI / 2, at);
    }
    for (const [ring, count] of [22, 28, 34].entries()) for (let at = 0; at < count; at++) {
        const turn = ((at + ring / 3) / count) * whole;
        const reach = 69 + ring * 15;
        toys.put(flagstone(at + ring), middle.x + Math.cos(turn) * reach, middle.y + Math.sin(turn) * reach, { size: 0.65, turn: turn + Math.PI / 2, tint: of(["#a99b82", "#9d8f77", "#b0a38a", "#a4967e"], at * 5 + ring * 3), z: 1 });
    }
    toys.put(compassRose(), middle.x, middle.y);
};

const woods = [
    { leaf: "#a9512a", light: "#cc7634", kind: 0 },
    { leaf: "#bd8229", light: "#dba944", kind: 1 },
    { leaf: "#7f8438", light: "#a9a548", kind: 2 },
    { leaf: "#8d4630", light: "#b9663a", kind: 0 },
    { leaf: "#5e8049", light: "#8b9f55", kind: 1 },
] as const;
const layCrowns = (toys: Diorama, pillars: readonly Pillar[], random: () => number): void => {
    for (const [at, { x, y, radius }] of pillars.entries()) {
        const { leaf, light, kind } = woods[at % woods.length];
        const size = radius / crownReach;
        toys.put(roundCrown(kind + 3 * (at % 2)), x, y + 0.6 * crownHigh * size, { size, turn: at * 1.3 + x, tint: leaf, other: light, z: 0 });
        for (let fallen = 0; fallen < 14 + radius * 0.36; fallen++) {
            const [turn, far] = [random() * whole, radius * (1.04 + 0.85 * random() ** 1.5)];
            toys.put(autumnLeaf(kind), x + radius * 0.16 + Math.cos(turn) * far, y + radius * 0.2 + Math.sin(turn) * far, { size: 0.72 + 0.34 * random(), turn: random() * 6, tint: random() < 0.5 ? leaf : light, leaning: between(random, -0.3, 0.3), z: 0.4 });
        }
    }
};

const ride = { x: 1510, y: 40, reach: 61, step: Math.PI / 15, high: 86 };
const kept = (key: string, box: Box, build: Build): Wanted => ({ key: `cursorTag ${key}`, box, build, floats: true });
const show = (context: Paint, { key, box, build, floats }: Wanted, x: number, y: number, size = 1, others?: () => readonly Wanted[]): boolean => drawToy(context, key, x, y, box, build, { floats, size, others });
const cone = (phase: number): Wanted => kept(`canopy ${phase}`, [196, 176, 56], (toys) => toys.put(carouselRoof(), 0, 0, { z: ride.high, turn: (phase * Math.PI) / 24 }));
const riders: readonly (Look | null)[] = [{ head: "bob", shirt: "#d9a13c", hair: "#77492d" }, null, { head: "beanie", hat: "#b8402f", shirt: "#4f7fa3", arms: "wave" }, null];
const steed = (kind: number, phase: number): Wanted => kept(`steed ${kind} ${phase}`, [76, 92, 22, 2], (toys) => {
    const turn = (phase + 0.5) * ride.step + Math.PI / 2;
    const frame = placed(moved(0, 0), sized(0.86, 0.86 * toys.squash, 0.86 * toys.squash), spun(turn));
    toys.put(horse([1, 0, 1, 2][kind], "trot"), 0, 0, { size: 0.86, turn });
    toys.loose.within(frame, () => {
        const cloth = skin("felt", ["#3f7480", "#c9953a", "#b8402f", "#5f7d4a"][kind]);
        toys.loose.ball(cloth, -2, 0, 24.6, 8, 8, 8.4);
        toys.loose.tube(brass, [[7, 0, 0], [7, 0, 92]], 1.5, 8);
        toys.loose.tube(cloth, [[18, 4.6, 36], [13, 5.6, 31], [6, 2, 34], [13, -5.6, 31], [18, -4.6, 36]], 0.9, 5);
        toys.loose.blob(cloth, 20, 0, 48, 2.4, 2.4, 4.4, 0.3, kind, 2, 10);
    });
    const look = riders[kind];
    if (look) toys.put(person({ arms: "steer", ...look, build: 0, legs: "ride" }), -1.7 * Math.cos(turn), -1.4 * Math.sin(turn), { size: 0.86, turn: turn - Math.PI / 2, z: 21.6 });
});
const steeds = (): Wanted[] => [0, 1, 2, 3].flatMap((kind) => Array.from({ length: 15 }, (_, phase) => steed(kind, phase)));
const drawRide = (context: Paint, now: number): void => {
    const spin = now / 5200;
    for (const horse of Array.from({ length: 8 }, (_, at) => ({ at, turn: (((spin + (at / 8) * whole) % whole) + whole) % whole })).filter(({ turn }) => turn < Math.PI).sort((one, other) => Math.sin(one.turn) - Math.sin(other.turn))) {
        const bob = 2.6 * Math.sin(now / 420 + horse.at * 2.1);
        show(context, steed(horse.at % 4, Math.min(14, Math.floor(horse.turn / ride.step))), ride.x + Math.cos(horse.turn) * ride.reach, ride.y - 9 + Math.sin(horse.turn) * ride.reach * 0.8 - bob, 1, steeds);
    }
    const step = Math.PI / 24;
    const phase = Math.floor(spin / step);
    context.save();
    context.translate(ride.x, ride.y - ride.high * 0.75 - 9);
    context.scale(1, 0.8);
    context.rotate(spin - (phase + 0.5) * step);
    context.scale(1, 1.25);
    show(context, cone(phase % 6), 0, ride.high * 0.75 + 9, 1, () => [0, 1, 2, 3, 4, 5].map(cone));
    context.restore();
};

const seated = (toys: Diorama, x: number, y: number, turn: number, looks: readonly Look[], tint = "#4f6f55"): void => {
    toys.put(bench(looks.length), x, y, { size: 0.92, turn, tint });
    for (const [at, look] of looks.entries()) toys.put(person({ legs: "sit", ...look }), x + Math.cos(turn) * (at * 27 - 13), y + Math.sin(turn) * (at * 27 - 13) * 0.8, { size: 1.24, turn, z: 13 });
};
const boats = [["#b8402f", "#d9a13c"], ["#3f7480", "#c96a4a"], ["#d9a13c", "#4f7fa3"], ["#5f7d4a", "#b8402f"]] as const;
const birds: readonly (readonly [x: number, y: number, turn: number])[] = [[1812, 470, 0.6], [1786, 502, -0.5], [1826, 512, 2.6], [1798, 444, 1.2], [1836, 548, -2.4]];

const layEdges = (toys: Diorama): void => {
    const { loose } = toys;
    const stone = skin("stone", "#b9ad95");
    for (const [from, to] of [[-20, 1072], [1172, 1412], [1608, 1940]]) loose.box(stone, (from + to) / 2, 84, -3, to - from, 11, 11, 2);
    for (const [seed, from, to] of [[1, -20, 248], [2, 268, 700], [3, 720, 1066], [4, 1178, 1408], [5, 1612, 1940]]) fenced(toys, "railings", [[from, 82], [to, 82]], { size: 1.05, tint: "#39483f", seed });
    for (const x of [258, 710, 1070, 1174, 1414, 1606]) toys.put(parkPillar(), x, 84, { size: 1.05, tint: "#c9bda3" });
    for (const [x, turn] of [[1076, -2], [1168, -1.1]]) toys.copy(fence("railings", 1), placed(moved(x, 78, 1), sized(0.72, 0.84, 0.84), spun(turn)), "#39483f");
    for (const [at, [x, y, size]] of ([[-6, 52, 1.35], [84, 40, 1.15], [170, 56, 1.3], [262, 38, 1.1], [344, 54, 1.28], [540, 46, 1.3], [628, 58, 1.08], [712, 40, 1.34], [806, 54, 1.12], [896, 42, 1.3], [986, 56, 1.2], [1228, 50, 1.32], [1318, 40, 1.12], [1668, 54, 1.26], [1752, 40, 1.12], [1840, 56, 1.36], [1926, 42, 1.2]] as const).entries()) {
        const { leaf, light } = woods[[2, 0, 1, 4, 3, 2, 0, 4, 1][at % 9]];
        toys.put(maple(at % 4), x, y, { size, turn: at * 1.9, tint: mixed(leaf, light, 0.5), other: light });
    }
    toys.put(advertColumn(), 434, 98, { size: 1.06, turn: 0.1 });
    toys.put(carouselFloor(), ride.x, ride.y);
    toys.put(carouselRoof(), ride.x, ride.y, { z: ride.high });
    toys.put(person({ arms: "wave", head: "scarf", hat: "#c9953a", wears: "dress", shirt: "#7d4a5a", up: 0.1 }), 1404, 122, { size: 1.3, turn: -2.5 });
    toys.put(person({ build: 0, arms: "cheer", head: "beanie", hat: "#3f7480", shirt: "#c96a4a" }), 1430, 128, { size: 1.3, turn: 2.9 });
    seated(toys, 140, 110, 0.02, [{ arms: "carry", head: "flat", hat: "#5a4d40", shirt: "#8a6a4a", trousers: "#4a4f58", beard: "moustache", hair: "#c5beb4" }]);
    toys.put(newspaper(), 128, 110, { size: 1.24, z: 13 });
    seated(toys, 806, 112, -0.03, [{ arms: "lap", head: "long", hair: "#a55f3d", wears: "dress", shirt: "#b8703a" }, { arms: "lap", head: "short", shirt: "#4f6b7a", glasses: true }]);
    toys.put(streetLamp(1, false), 600, 104, { size: 1.02, tint: "#3d5446" });

    seated(toys, 44, 206, -Math.PI / 2, [{ head: "bun", hair: "#77492d", wears: "dress", shirt: "#5f7a6a", arms: "reach" }], "#a8743f");
    toys.put(pram(), 82, 226, { size: 1.25, turn: 0.5, tint: "#4a7383" });
    toys.put(leafHeap(0), 52, 420, { size: 1.24 });
    toys.put(leafHeap(1), 40, 604, { size: 0.96, turn: 1 });
    toys.put(person({ arms: "steer", legs: "walk", head: "cap", hat: "#4f6f55", shirt: "#4f6f55", apron: "#7a6a4c", beard: "full", hair: "#a55f3d" }), 44, 508, { size: 1.34, turn: -0.5 });
    toys.put(gardenTool(3), 78, 540, { size: 1.3, turn: 0.9, leaning: -0.5 });
    toys.put(barrow(0), 60, 690, { size: 0.9, turn: -0.4, tint: "#5f7d4a" });
    toys.put(puppetTheatre(), 62, 882, { size: 1.22 });
    for (const [at, [x, y, turn]] of ([[26, 938, 2.9], [58, 946, 3.3], [90, 938, 3.6], [42, 970, 3.1], [78, 974, 3.2]] as const).entries()) toys.put(person({ build: 0, legs: "floor", arms: at === 1 ? "cheer" : at === 3 ? "clap" : "lap", head: (["bob", "beanie", "pigtails", "curls", "short"] as const)[at], hair: of(["#77492d", "#d3ad6a", "#4a3229"], at), hat: "#c9953a", shirt: of(["#4f7fa3", "#c96a4a", "#d9a13c", "#7d4a5a", "#5f7d4a"], at) }), x, y, { size: 1.25, turn });

    toys.put(roaster(), 1866, 214, { size: 1.16, turn: Math.PI });
    toys.put(person({ arms: "reach", head: "flat", hat: "#4b4740", shirt: "#d9cba6", apron: "#7c4632", beard: "moustache", hair: "#4a3229" }), 1808, 190, { size: 1.34, turn: 0.1 });
    toys.put(person({ build: 0, arms: "carry", head: "pigtails", hair: "#a55f3d", wears: "dress", shirt: "#3f7480" }), 1812, 238, { size: 1.34, turn: 2.8 });
    toys.light([1842, 206, 30], 70, "#ff9c48", 0.5);
    seated(toys, 1884, 470, Math.PI / 2, [{ arms: "reach", head: "bun", hair: "#c5beb4", wears: "dress", shirt: "#7d4a5a", glasses: true }]);
    for (const side of [-1, 1]) spokedWheel(loose, 1872, 668 + side * 17, 13);
    loose.box(skin("wood", "#a87a4a"), 1872, 666, 15, 84, 40, 5, 1.4);
    loose.box(skin("wood", "#8d6440"), 1872, 652, 30, 84, 16, 4, 1.2);
    for (const x of [1834, 1910]) loose.box(skin("wood", "#8d6440"), x, 652, 18, 4, 14, 14, 1);
    for (let at = 0; at < 6; at++) toys.put(sailer(), 1846 + (at % 3) * 27, at < 3 ? 653 : 674, { size: 0.34, turn: 0.2 + 0.2 * (at % 2), z: at < 3 ? 36 : 22, tint: of(boats, at)[0], other: of(boats, at + 1)[1] });
    for (const [x, y, turn] of [[1884, 776, -0.5], [1838, 768, 0.5]]) toys.put(chair(4), x, y, { size: 1.35, turn, tint: "#4f7a5a" });
    toys.put(person({ legs: "sit", arms: "wave", head: "straw", shirt: "#c9953a", trousers: "#4a4f58" }), 1884, 776, { size: 1.24, turn: -0.5, z: 11 });
};
const layBasin = (toys: Diorama): void => {
    const { x, y, reach } = basin;
    const loop = (far: number): Flat[] => Array.from({ length: 8 }, (_, at): Flat => [x + (Math.cos((at + 0.5) * (Math.PI / 4)) * far) / Math.cos(Math.PI / 8), y + (Math.sin((at + 0.5) * (Math.PI / 4)) * far) / Math.cos(Math.PI / 8)]);
    layWater(toys, (turn) => basinAt(turn), { x, y, wide: reach + 4, high: reach + 4 }, ["#1f6076", "#2a7285", "#3f8c94", "#6fa89e"], -4, "water", 1);
    for (const [at, [x, y]] of ([[1716, 952], [1770, 874], [1806, 1002], [1690, 1040], [1898, 912], [1834, 1034]] as const).entries()) toys.put(autumnLeaf(at % 3), x, y, { size: 0.6, turn: at * 2.1, tint: of(["#c4542f", "#dd9a3a", "#a8412c"], at), z: -3.4 });
    toys.loose.slab(skin("stone", "#a4987f"), [loop(reach + 24), loop(reach + 1)], -9, 11, 1.6);
    toys.loose.slab(skin("stone", "#c8bc9f"), [loop(reach + 19), loop(reach)], 1, 6, 2);
    for (const [at, look, spotX, spotY] of [[0, { arms: "reach", head: "cap", hat: "#b8402f", shirt: "#d9a13c", trousers: "#4f6b7a" }, 1672, 906], [1, { arms: "reach", legs: "floor", head: "curls", hair: "#4a3229", shirt: "#5f7d4a" }, 1758, 822]] as const) {
        toys.put(person({ build: 0, ...look }), spotX, spotY, { size: 1.42, turn: -0.75, z: at ? 7 : 0 });
        if (!at) toys.loose.tube(skin("wood", "#c9a06a"), [[1684, 908, 22], [1756, 946, 2]], 1.5, 7);
    }
};

export const layPark = (toys: Diorama, pillars: readonly Pillar[]): void => {
    const random = seeded(47);
    toys.blades = 4;
    layGround(toys, skinAt, (x, y) => (wetAt(x, y) < 8 ? -14 : 0), 11);
    layWalks(toys);
    layBasin(toys);
    layCrowns(toys, pillars, seeded(7));
    layEdges(toys);
    lanterns(toys, [[70, 246], [1010, 122], [1866, 372], [560, 1012], [1166, 118], [1884, 250], [748, 1008], [330, 116], [40, 392], [46, 690], [1560, 116], [1290, 1012], [250, 1014], [1876, 560]]);
    for (let at = 0; at < 300; at++) {
        const isEdge = at % 3 > 0;
        const [x, y] = isEdge ? (at % 2 ? [between(random, 10, 1910), 96 + 70 * random() ** 2] : [at % 4 ? 8 + 90 * random() ** 2 : 1912 - 90 * random() ** 2, between(random, 120, 1000)]) : [between(random, 40, 1880), between(random, 130, 1040)];
        if (wetAt(x, y) < 26 || (!isEdge && roundAt(x, y) < 70)) continue;
        const { leaf, light, kind } = pick(random, woods);
        toys.put(autumnLeaf(kind), x, y, { size: 0.62 + 0.4 * random(), turn: random() * 6, tint: at % 2 ? leaf : light, leaning: between(random, -0.3, 0.3), z: 0.6 });
    }
    for (const [left, right, tone] of [[128, 560, 0], [690, 1130, 1], [1160, 1560, 2]]) for (let at = 0; at < (right - left) / 5; at++) {
        const [x, y] = [between(random, left, right), 1018 + 22 * random() + 14 * Math.sin(at * 0.7) * random()];
        toys.put(at % 4 ? bloom(3) : tuft(), x, y, { size: 0.62 + 0.3 * random(), turn: at, tint: at % 4 ? pick(random, [["#c96a3a", "#d9a13c", "#a8452f"], ["#d9a13c", "#e2c07a", "#c9803a"], ["#8f4658", "#c96a4a", "#d9a88a"]][tone]) : "#6d8a42" });
    }
    for (let at = 0, tries = 0; at < 170 && tries < 3000; tries++) {
        const [x, y] = [random() < 0.5 ? between(random, 0, 1920) : random() < 0.5 ? 70 * random() : 1920 - 70 * random(), between(random, 96, 1050)];
        if (walkAt(x, y) < 48 || roundAt(x, y) < 136 || wetAt(x, y) < 30) continue;
        toys.put(tuft(), x, y, { size: 0.55 + 0.5 * random(), turn: at++, tint: pick(random, ["#74903f", "#8f9f48", "#65833c"]) });
    }
};

const falling = (wood: number, phase: number): Wanted => kept(`falling ${wood} ${phase}`, [30, 30], (toys) => {
    const { leaf, light, kind } = woods[wood];
    toys.copy(autumnLeaf(kind), placed(moved(0, 0, 4), spun(phase * 0.7), spun((phase * Math.PI) / 6, 0)), phase % 2 ? leaf : light);
});
const leaves = (): Wanted[] => woods.flatMap((_, wood) => [0, 1, 2, 3, 4, 5].map((phase) => falling(wood, phase)));
const puppet = (which: number): Wanted => kept(`puppet ${which}`, [54, 72, 18], (toys) => toys.put(person(which ? { arms: "cheer", head: "peaked", hat: "#33506a", shirt: "#33506a", beard: "moustache", hair: "#4a3229" } : { arms: "wave", head: "flat", hat: "#2f2b2c", hair: "#2f2b2c", shirt: "#8a5a32" }), 0, 0, { size: 1.1, turn: which ? 0.5 : -0.5 }));
const boatOf = (at: number): Wanted => kept(`boat ${at}`, [66, 66, 14, 6], (toys) => toys.put(sailer(), 0, 0, { size: 0.56, turn: [0.3, -0.5, 2.7, 0.1][at], tint: boats[at][0], other: boats[at][1] }));
const birdOf = (kind: number, pose: number): Wanted => kept(`pigeon ${kind} ${pose}`, [48, 44, 6, 3], (toys) => toys.put(pigeon(kind, pose > 1 ? (pose - 2) / 3 : pose ? "peck" : "stand"), 0, 0, { size: 0.72, turn: birds[kind][2] }));
const dogOf = (step: number): Wanted => kept(`dog ${step}`, [80, 70, 12, 6], (toys) => toys.put(dog(4, "stand"), 0, 0, { size: 1.1, turn: 0.42 + step * 0.13 }));

const drawFalling = (context: Paint, pillars: readonly Pillar[], now: number): void => {
    for (let at = 0; at < pillars.length * 2; at++) {
        const clock = now / 9400 + at * 0.37;
        const [from, wood, share] = [pillars[at % pillars.length], (at % pillars.length) % woods.length, clock % 1];
        const turn = at * 2.4 + Math.floor(clock) * 1.9;
        const fall = Math.min(1, share / 0.6);
        const high = from.radius * 0.9 * (1 - fall) ** 1.3;
        const swing = (1 - fall) * 20 * Math.sin(fall * 13 + at);
        const [x, y] = [from.x + Math.cos(turn) * from.radius * 0.86 + fall * 66 + swing, from.y + from.radius * 0.3 + Math.sin(turn) * from.radius * 0.8 + fall * 34];
        context.globalAlpha = Math.min(1, share * 14, (1 - share) * 9);
        const phase = fall < 1 ? Math.floor(fall * 17 + at) % 6 : 0;
        shade(context, x + high * 0.9, y + high * 0.55, 7, 4.8, turn, 0.24);
        show(context, falling(wood, phase), x, y - high * 0.75, 0.92, leaves);
        context.globalAlpha = 1;
    }
};

export const drawParkLife = (context: Paint, pillars: readonly Pillar[], now: number, runners: readonly Point[]): void => inMood(october, () => {
    drawRide(context, now);
    drawPlume(context, steam, 1836, 160, now, 0.62);
    for (const at of boats.keys()) {
        const beat = now / (3900 + at * 500) + at * 2.2;
        const [x, y] = [[1792, 906], [1874, 880], [1748, 972], [1856, 968]][at];
        context.save();
        context.translate(x + 20 * Math.sin(beat), y + 9 * Math.sin(beat * 0.7 + 1));
        context.rotate(0.05 * Math.sin(now / 900 + at));
        show(context, boatOf(at), 0, 0, 1, () => [0, 1, 2, 3].map(boatOf));
        context.restore();
    }
    const digs = now % 6200;
    show(context, dogOf(Math.round(1.5 + 1.5 * Math.sin(phaseOf("tag dog", 1 / (digs < 2400 ? 70 : 240), now)))), 52, 416, 1, () => [0, 1, 2, 3].map(dogOf));
    if (digs < 2400) for (let at = 0; at < 6; at++) {
        const share = (digs / 800 + at / 6) % 1;
        show(context, falling(of([0, 1, 3], at), Math.floor(share * 9 + at) % 6), 34 - share * (16 + at * 5) + at * 5, 420 - Math.sin(share * Math.PI) * (26 + at * 5), 0.7, leaves);
    }
    context.save();
    context.beginPath();
    context.rect(36, 833, 52, 31);
    context.clip();
    for (const which of [0, 1]) {
        const hop = Math.abs(Math.sin(now / (which ? 260 : 340) + which)) * (Math.sin(now / 1900 + which * 2.4) > -0.2 ? 9 : 2);
        show(context, puppet(which), 48 + which * 28 + 4 * Math.sin(now / 700 + which * 3), 878 - hop, 1, () => [0, 1].map(puppet));
    }
    context.restore();
    for (const [at, [x, y]] of birds.entries()) {
        const scare = smooth(0, 1, glideOf(`tag pigeon ${at}`, runners.some((from) => Math.hypot(from.x - x, from.y - y) < 150), now, 380 + at * 40, 1100 + at * 160));
        const [atX, atY, high] = [x + scare * (40 + at * 6), y + scare * [18, -8, 34, -30, 46][at], scare * (46 + at * 7)];
        shade(context, atX + 4 + high * 0.8, atY + 1 + high * 0.5, 9, 5.4, 0, 0.3 - 0.12 * scare);
        const pose = scare > 0.02 ? 2 + (Math.floor(now / 70 + at) % 4) : (now / 900 + at * 1.7) % 3 < 1.2 ? 1 : 0;
        show(context, birdOf(at % 3, pose), atX, atY - high * 0.75, 1, () => [0, 1, 2].flatMap((kind) => [0, 1, 2, 3, 4, 5].map((each) => birdOf(kind, each))));
    }
    if (focus.weather !== "rain") drawFalling(context, pillars, now);
});

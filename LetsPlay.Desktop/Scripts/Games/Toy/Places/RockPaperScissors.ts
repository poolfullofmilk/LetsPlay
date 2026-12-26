import type { Wall } from "../../Contract.ts";
import { seeded } from "../../Random.ts";
import { alpha } from "../../Theme.ts";
import { bird } from "../Beasts.ts";
import type { Diorama } from "../Diorama.ts";
import type { Arms, Legs, Spot } from "../Folk.ts";
import { crowd, guest, person } from "../Folk.ts";
import { flagToy, flatToy, showToy } from "../Front.ts";
import { bench, birdhouse, bloom, sunflower } from "../GardenLand.ts";
import { panelling, paving } from "../Indoors.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { bush, oak, tree } from "../Models.ts";
import type { Flat, Kind, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { bin, of, softly } from "../Outdoors.ts";
import { clippedHedge } from "../ParkLand.ts";
import { brickWall, climbingDome, crawlTube, flowerTub, letterBlock, paddlingPool, pencilPost, pingPong, plainBench, ropePyramid, roundLoop, sandPit, satchel, slide, spinner, spinnerReach, spinnerSteps, swingFrame, swingSeat, swingStep, swingSteps, yardBall, yardTyre } from "../PlayYard.ts";
import { brass, every, facade, formed, luck, skin, sunk, whole } from "../Props.ts";
import { leanTo } from "../RaceLand.ts";
import { bellToy } from "../RaceSights.ts";
import type { Mood } from "../Stage.ts";
import type { Box, Build, Wanted } from "../Toys.ts";
import { drawToy, drawToyLayer, inMood } from "../Toys.ts";
import { lettered } from "../WestLand.ts";
import { bicycle, bus } from "../Wheels.ts";

type Paint = CanvasRenderingContext2D;
type Print = (print: Paint) => void;
type Solid = Wall & { readonly kind: string };
interface Yard { readonly solids: readonly Solid[]; readonly key: string; readonly ground: number; readonly endsAt: number }

const [cream, stone, zinc, bark, lawn] = [skin("painted", "#ded2ba"), skin("stone", "#a89c88"), skin("metal", "#8f979b"), skin("sand", "#84633f"), skin("grass", "#7c9a4c")];
const pencils = ["#a8483c", "#c99a45", "#4d8488", "#7d9a63", "#94708a"] as const;
const noon: Partial<Mood> = { lamp: [-0.44, -0.34, 0.83], spread: 0.12, tint: [1.08, 1.03, 0.92], dome: [0.38, 0.41, 0.46], pool: [980, 520, 1350, 0.16] };

const floors: readonly { kind: Kind; colour: string; shades: readonly string[] }[] = [
    { kind: "floor", colour: "#5c8285", shades: ["#8fb0a8", "#44686e"] },
    { kind: "grass", colour: "#7f9c4d", shades: ["#a6bd62", "#64863f"] },
    { kind: "sand", colour: "#ad8c64", shades: ["#cdb086", "#8f6c46"] },
    { kind: "floor", colour: "#6b6f75", shades: ["#7d8186", "#60646b"] },
];

const [left, top, right, bottom, corner] = [130, 142, 1790, 1000, 46];
const courtLoop = (grown: number): Flat[] => roundLoop(left - grown, top - grown, right + grown, bottom + grown, corner + grown);

const layCourt = (toys: Diorama, ground: number, mark: Print): void => {
    const { kind, colour, shades } = floors[ground];
    toys.loose.slab(skin(kind, colour), [courtLoop(1)], -9, 9, 0.6);
    toys.loose.slab(stone, [courtLoop(9), courtLoop(0.4)], -6, 7.6, 1.6);
    const random = seeded(29);
    const print = toys.print(-1, 1);
    print.save();
    print.beginPath();
    print.roundRect(left, top, right - left, bottom - top, corner);
    print.clip();
    mark(print as unknown as Paint);
    const grain = new OffscreenCanvas(256, 256);
    const dots = grain.getContext("2d")!;
    for (let dot = 0; dot < 2600; dot++) {
        dots.globalAlpha = 0.2 + 0.6 * random();
        dots.beginPath();
        dots.arc(random() * 256, random() * 256, 0.5 + 1.3 * random() ** 2, 0, whole);
        dots.fill();
    }
    print.globalCompositeOperation = "destination-out";
    print.fillStyle = print.createPattern(grain, "repeat")!;
    print.fillRect(left, top, right - left, bottom - top);
    print.globalCompositeOperation = "destination-over";
    for (let patch = 0; patch < 44; patch++) {
        const [column, row] = [patch % 11, Math.floor(patch / 11)];
        const [tone, reach] = [shades[(column + row) % 2], 90 + 210 * random()];
        print.save();
        print.translate(left + ((column + random()) / 11) * (right - left), top + ((row + random()) / 4) * (bottom - top));
        print.scale(reach, reach * (0.4 + 0.3 * random()));
        const soft = print.createRadialGradient(0, 0, 0, 0, 0, 1);
        soft.addColorStop(0, alpha(tone, 0.34));
        soft.addColorStop(1, alpha(tone, 0));
        print.fillStyle = soft;
        print.fillRect(-1, -1, 2, 2);
        print.restore();
    }
    print.restore();
};

const laySolid = (toys: Diorama, solid: Solid, place: number): void => {
    const { kind, x, y } = solid;
    if (solid.radius != null) {
        const shape = { dome: () => climbingDome(toys, x, y, solid.radius), planter: () => flowerTub(toys, x, y, solid.radius, place), tyres: () => yardTyre(toys, x, y, solid.radius, place), pool: () => paddlingPool(toys, x, y, solid.radius, place) }[kind];
        if (shape) shape();
        else toys.loose.within(placed(moved(x, y), sized(solid.radius / spinnerReach)), () => spinner(toys, 0));
    } else if (kind === "hedge") {
        const { width, height } = solid;
        clippedHedge(toys, [sunk(roundLoop(x, y, x + width, y + height, 9), 24)], { high: 24, side: "#4d6f3c", crown: "#5f8747", leaves: ["#6f974f", "#567c40", "#7fa359"], step: 13, seed: place + 1 });
        for (let flower = 0; flower * 30 < Math.max(width, height) - 20; flower++) toys.put(bloom(flower + place), x + 12 + luck(place, flower) * (width - 24), y + 24 + luck(place + 4, flower) * (height - 30), { z: 22, size: 0.62, tint: of(["#d9ccb2", "#c4697a"], flower + place) });
    } else ({ bench: plainBench, bricks: brickWall, table: pingPong, sandpit: sandPit, tube: crawlTube, cube: letterBlock }[kind] ?? letterBlock)(toys, solid, place);
};

const [foot, eaves] = [116, 66];
const windows = [[214, 0], [318, 1], [440, 2], [548, 3], [668, 4], [772, 0], [1150, 5], [1254, 2], [1380, 1], [1666, 3], [1738, 0]] as const;
const [porchFrom, porchTo] = [893, 1027];
const curtainAt = 548;
const rectangle = (fromX: number, fromY: number, toX: number, toY: number): Flat[] => [[fromX, fromY], [toX, fromY], [toX, toY], [fromX, toY]];
const pane = skin("glass", "#5f8297");
const kids = (toys: Diorama, seed: number, legs: Legs, arms: Arms, ...spots: Spot[]): void => crowd(toys, spots, { seed, size: 1.08, legs: [legs], arms: [arms], builds: [0], wears: ["trousers"], heads: ["short", "bob", "ponytail", "curls", "cap", "beanie"], hats: ["#a8483c", "#4d7484", "#c99a45"], shirts: ["#b0604c", "#c99a45", "#5d8a86", "#7f9a60", "#8a6a90", "#d6c8aa"], trousers: ["#4f6484"], up: 0.18 });

const layWindow = (toys: Diorama, x: number, kind: number, place: number): void => {
    const { loose } = toys;
    const half = place > 8 ? 24 : 31;
    facade(loose, x, foot, 0, () => loose.slab(cream, [rectangle(-half - 3, -58, half + 3, -17), rectangle(4 - half, -53, half - 4, -21.5)], -2, 4.6, 1.3));
    loose.box(stone, x, foot + 3.6, 14.4, half * 2 + 12, 9, 3.6, 1.3);
    if (kind === 0 || kind === 2) loose.box(pane, x, foot - 2.4, 21, half * 2 - 7, 1, 33, 0.2);
    if (kind === 0 || kind === 2) {
        loose.box(cream, x, foot - 0.6, 21, 2.6, 2.4, 33, 0.8);
        loose.box(cream, x, foot - 0.8, 40, half * 2 - 7, 2, 2.4, 0.8);
    }
    if (kind === 0) for (const [cut, across] of [-19, -8, 9, 20].entries()) if (Math.abs(across) < half - 8) loose.ball(skin("paper", of(["#c4604c", "#d2a24a", "#74966a", "#d8cbb0"], cut + place)), x + across, foot - 1.2, 30 + 4 * (cut % 2), 4.2, 1, 4.6);
    if (kind === 2) for (let slat = 0; slat < 4 + (place % 3) * 2; slat++) loose.box(skin("cloth", of(["#c9b78f", "#8fa08e"], place)), x, foot + 0.4, 50 - slat * 2.9, half * 2 - 8, 2, 2.4, 0.8);
    if (kind === 1 || kind === 3 || kind === 5) for (const side of [-1, 1]) facade(loose, x + side * (half - 3), foot + 2, 0, () => {
        const reach = side * (half - 5);
        loose.slab(cream, [rectangle(Math.min(0, reach), -53, Math.max(0, reach), -21), rectangle(Math.min(0, reach) + 3, -50, Math.max(0, reach) - 3, -24)], -1, 2.4, 0.8);
        loose.box(pane, reach / 2, -37, -0.4, half - 10, 27, 0.8, 0.2);
    }, side * 0.8);
    if (kind === 1) {
        kids(toys, place, "walk", "wave", [x - 10, foot - 8, place > 3 ? 1 : 7, 0.1]);
        if (place > 3) kids(toys, 11, "walk", "wave", [x + 13, foot - 10, 0, -0.4]);
    }
    if (kind === 4) {
        loose.ball(skin("enamel", "#4d8488"), x + 9, foot + 1, 30, 8.4);
        for (const [turn, up] of [[1.2, 0.4], [2, -0.2], [0.7, -0.5], [1.7, 0.9]]) loose.ball(skin("enamel", "#7d9a63"), x + 9 + Math.cos(turn) * Math.cos(up) * 6, foot + 1 + Math.sin(turn) * Math.cos(up) * 6, 30 + Math.sin(up) * 6, 4, 3.4, 3.6);
        loose.post(brass, x + 9, foot + 1, 18, 5, 4, 1.4);
        for (const [book, tone] of ["#a8483c", "#c99a45", "#5d7a9a", "#7f9a60"].entries()) loose.box(skin("painted", tone), x - 22 + book * 5.4, foot + 1, 18, 4.6, 8, 13 + 3 * luck(book, 3), 0.8);
    }
    if (kind === 5) guest(toys, { shirt: "#8a5f7c", head: "bun", hair: "#c5beb4", glasses: true, arms: "hips", up: 0.1 }, x + 2, foot - 9, { size: 1.18, z: -4, cell: 2.2 });
    if (kind === 3 && x !== curtainAt) for (const across of [-12, 2, 14]) { loose.post(skin("clay", "#a8613f"), x + across, foot + 3, 18, 4, 6, 1); loose.blob(skin("foliage", "#5f8a45"), x + across, foot + 3, 28, 5, 4, 6, 0.3, across, 1, 14); }
};

const laySchool = (toys: Diorama): void => {
    const { loose } = toys;
    const [from, to] = [138, 1784];
    const tones = ["#a85f47", "#9a533d", "#b46c51", "#a2583f", "#ad6549"];
    const wall = (left: number, right: number, low: number, high: number, seed: number) => panelling(toys, "bricks", left, right, foot, low, high, { size: 8.2, tones, grout: "#b39d82", seed });
    loose.box(skin("wood", "#6f5440"), 961, foot - 30, -2, 1640, 54, 3, 0.4);
    loose.box(skin("painted", "#7f745c"), 961, foot - 52, 0, 1640, 4, eaves, 0.4);
    wall(from, to, 0, 17, 1);
    wall(from, to, 57.4, eaves, 5);
    const cuts = [from, ...windows.flatMap(([x], place) => [x - (place > 8 ? 24 : 31), x + (place > 8 ? 24 : 31)]), to];
    for (let gap = 0; gap < cuts.length; gap += 2) wall(cuts[gap], cuts[gap + 1], 17, 57.4, gap + 9);
    for (const [place, [x, kind]] of windows.entries()) layWindow(toys, x, kind, place);
    loose.within(moved(961, foot - 2), () => leanTo(loose, "clay", ["#8f4b38", "#9c5540", "#84432f", "#a25c44"], to - from + 8, 52, eaves, 27, { rows: 5, broad: 23, over: 7, seed: 3 }));
    for (const [left, right] of [[from - 6, porchFrom], [porchTo, to + 6]]) loose.tube(zinc, [[left, foot + 8, eaves - 1], [right, foot + 8, eaves - 1]], 4.4, 9);
    for (const x of [380, 880, 1042, 1604]) { loose.tube(zinc, [[x, foot + 4, 0], [x, foot + 4, 58], [x, foot + 8, eaves - 2]], 3, 8); for (const z of [14, 42]) loose.box(zinc, x, foot + 3, z, 10, 4, 3, 1); }
    for (let ball = 0; ball < 31; ball++) toys.put(yardBall([0, 2, 1, 2, 3, 2, 4, 2][ball % 8]), ball < 8 ? 190 + 610 * luck(3, ball) : 1110 + 640 * luck(5, ball), foot + 6.4, { z: eaves + 1.4, size: 0.98, turn: ball });

    for (let step = 0; step < 3; step++) loose.box(stone, 960, foot + 11 - step * 4, step * 5 - 1, 168 - step * 18, 26 - step * 8, 6, 1.7);
    facade(loose, 960, foot + 3, 0, () => {
        loose.slab(cream, [rectangle(-45, -66, 45, -14)], -3, 5, 1.6);
        for (const side of [-1, 1]) {
            loose.box(skin("painted", "#3d6a5c"), side * 18.6, -37, 1, 35, 45, 3, 1.4);
            loose.box(pane, side * 18.6, -48, 3.6, 22, 15, 1, 0.6);
            for (const across of [-5.6, 5.6]) loose.box(skin("painted", "#335a4e"), side * 18.6 + across, -26, 3.4, 9, 16, 1.2, 0.8);
            loose.tube(brass, [[side * 4, -40, 5.6], [side * 4, -30, 5.6]], 1.3, 6);
        }
        const gable = softly([[-66, -60], [-66, -77], [-36, -81], [-21, -99], [0, -108], [21, -99], [36, -81], [66, -77], [66, -60]], [1, 4, 8, 6, 8, 6, 8, 4, 1]);
        loose.slab(skin("painted", "#cdb894"), [gable, softly([[-11, -78], [-11, -95], [0, -100], [11, -95], [11, -78]], [1, 5, 6, 5, 1])], 0, 5.4, 1.6);
        loose.box(skin("wood", "#7d5b3e"), 0, -67.6, 5, 104, 14, 1.6, 0.8);
        loose.within(moved(0, -67.6, 7), () => lettered(loose, cream, "SCHOOL", 0, 0, 10.4, 1));
    });
    for (const side of [-7, 7]) loose.tube(skin("wood", "#b5834f"), [[1484 + side, foot + 24, 0], [1484 + side, foot + 9, 84]], 1.7, 6);
    for (let rung = 0; rung < 8; rung++) loose.box(skin("wood", "#a97a48"), 1484, foot + 22.4 - rung * 1.9, 7 + rung * 9.6, 14, 2, 2, 0.6);
};

const layFront = (toys: Diorama): void => {
    const { loose } = toys;
    const at = foot + 13;
    for (const [place, x] of [440, 1256].entries()) toys.put(bench(0), x, at, { size: 0.94, tint: of(["#7f9a63", "#a8713f"], place) });
    kids(toys, 4, "sit", "lap", [414, at + 6, 9], [437, at + 6, 9, 0.3], [1234, at + 6, 9, 0.2], [902, foot + 15, 0, 0.3], [930, foot + 16, 0, -0.3], [1022, foot + 15, 0, -0.2]);
    kids(toys, 12, "floor", "reach", [1118, foot + 18, 0, 1.2], [1156, foot + 17, 0, -1.2]);
    for (const [place, x] of [1128, 1134, 1141, 1138].entries()) loose.ball(skin("glass", of(["#4d8488", "#b0604c", "#c99a45"], place)), x, foot + 19 + (place % 3) * 2, 1.6, 2, 2, 2);
    guest(toys, { shirt: "#5f7a6a", trousers: "#6a5a4a", head: "short", hair: "#77492d", beard: "full", glasses: true, arms: "hips" }, 822, foot + 15, { size: 1.3, turn: 0.2, cell: 2.2 });
    for (const [place, x] of [170, 232, 1662, 1718, 1772].entries()) toys.put(bicycle(place % 2), x, foot + 16 + (place % 2) * 2, { size: 0.8, turn: place % 2 ? Math.PI + 0.06 : -0.05, tint: of(["#4d8488", "#a8483c", "#c99a45", "#5f7d9a", "#7d9a63"], place), other: "#5a4a42" });
    for (const [first, last] of [[146, 256], [1636, 1796]]) for (let hoop = first; hoop < last; hoop += 19) loose.tube(zinc, [[hoop, foot + 9, 0], [hoop, foot + 9, 11], [hoop + 5, foot + 9, 14], [hoop + 10, foot + 9, 11], [hoop + 10, foot + 9, 0]], 1.2, 5);
    for (const [place, x] of [282, 306, 332, 356, 598, 622, 648, 700, 724, 1184, 1318, 1342, 1372, 1402, 1428].entries()) toys.put(bush(place), x, foot + 8 + 3 * luck(place, 3), { size: 0.5 + 0.22 * luck(place, 4), turn: place, tint: of(["#5f8a45", "#739a4e", "#517a3e"], place * 2) });
    for (let flower = 0; flower < 46; flower++) toys.put(bloom(flower), of([276, 590, 694, 1312], flower) + 90 * luck(flower, 5) * (flower % 4 === 2 ? 0.6 : 1), foot + 14 + 8 * luck(flower, 6), { size: 0.62 + 0.2 * luck(flower, 7), tint: of(["#c4697a", "#d2a24a", "#ddd0b6", "#9a83b8"], flower * 3 + (flower >> 2)) });
    for (const [place, [x, turn]] of ([[506, 0.2], [526, -0.5], [552, 0.4], [1212, 0.1]] as const).entries()) toys.put(satchel(place), x, foot + 13, { size: 1.05, turn, tint: of(["#8a5138", "#4d7484", "#8c5f7c", "#7d8a4a"], place), other: of(["#a86c46", "#c9a24e", "#d6c8aa"], place) });
    toys.put(bin(0), 748, foot + 13, { size: 0.86, tint: "#4f7a5c" });
    for (const [x, y, wide, deep] of [[1594, foot + 30, 46, 3], [1594, foot + 12, 46, 3], [1572.5, foot + 21, 3, 20], [1615.5, foot + 21, 3, 20]]) loose.box(skin("wood", "#b5834f"), x, y, -1, wide, deep, 15, 1);
    for (const [place, kind] of [1, 2, 0, 3, 2, 4, 2].entries()) toys.put(yardBall(kind), 1580 + (place % 4) * 9.4, foot + 17 + Math.floor(place / 4) * 8, { z: 4 + 3 * luck(place, 8), size: 0.98 });
};

const stuckKite = (toys: Diorama, x: number, y: number, z: number): void => toys.loose.within(placed(moved(x, y, z), spun(0.42, 1), spun(-0.9, 0), sized(1.05)), () => {
    const { loose } = toys;
    for (const [tone, corners] of [["#b8483c", [[0, -30], [20, -6], [0, -6]]], ["#d2a24a", [[0, -30], [-20, -6], [0, -6]]], ["#4d8488", [[20, -6], [0, 32], [0, -6]]], ["#7d9a63", [[-20, -6], [0, 32], [0, -6]]]] as const) loose.slab(skin("cloth", tone), [corners], 0, 1.6, 0.6);
    loose.tube(skin("wood", "#c69a66"), [[0, -30, 1.8], [0, 32, 1.8]], 1, 6);
    loose.tube(skin("wood", "#c69a66"), [[-20, -6, 1.8], [20, -6, 1.8]], 1, 6);
    const tail = Array.from({ length: 22 }, (_, step): Vec => [10 * Math.sin(step * 0.55), 32 + step * 2.6, step * 0.5]);
    loose.tube(cream, tail, 0.7, 5);
    for (let bow = 0; bow < 4; bow++) { const [atX, atY, atZ] = tail[4 + bow * 5]; for (const side of [-1, 1]) loose.ball(skin("cloth", of(pencils, bow)), atX + side * 4, atY, atZ, 4.2, 2.6, 1.6); }
});

const swings = { x: 62, y: 386 };
const chute = { x: 1857, y: 356 };
const beds: readonly (readonly [x: number, y: number, wide: number, deep: number])[] = [[swings.x, swings.y, 116, 92], [chute.x, chute.y + 8, 84, 150], [1859, 584, 118, 116], [62, 966, 116, 56]];
const layEdges = (toys: Diorama, ground: number): void => {
    const { loose } = toys;
    const isLawn = ground !== 1;
    loose.box(isLawn ? lawn : skin("stone", "#978b79"), 960, 540, -15, 2220, 1380, 12, 2);
    paving(toys, "flags", [130, 108, 1792, 136], { size: 24, tones: ["#b3a690", "#a79a85", "#bdb09a"], grout: "#857a69", z: -2.6 });
    for (const [x, y, wide, deep] of beds) {
        loose.slab(bark, [roundLoop(x - wide / 2, y - deep / 2, x + wide / 2, y + deep / 2, 22)], -7, 5, 1.4);
        loose.slab(skin("wood", "#9c7347"), [roundLoop(x - wide / 2 - 3, y - deep / 2 - 3, x + wide / 2 + 3, y + deep / 2 + 3, 25), roundLoop(x - wide / 2, y - deep / 2, x + wide / 2, y + deep / 2, 22)], -7, 8, 1.6);
    }
    toys.put(swingFrame(), swings.x, swings.y, { z: -2, tint: "#4d7a6e", other: "#c99a45" });
    toys.put(slide(), chute.x, chute.y, { z: -2, tint: "#a8483c", other: "#c99a45" });
    kids(toys, 3, "sit", "cheer", [chute.x, chute.y - 26, 46], [1872, 598, 20, 0.3]);
    kids(toys, 8, "walk", "wave", [chute.x - 2, chute.y - 78, -1, 0.4], [1826, 838, 0, -0.9]);
    toys.put(ropePyramid(), 1859, 588, { z: -2, size: 0.92, tint: "#a8483c", other: "#4d8488" });
    sandPit(toys, { x: 9, y: 502, width: 106, height: 220 }, 3);
    kids(toys, 7, "floor", "reach", [78, 640, 5, -0.8]);

    for (const [place, [x, y, size, kind]] of ([[36, 262, 1.95, 1], [1884, 214, 1.5, 0], [40, 884, 1.75, 1], [1888, 1064, 1.3, 1]] as const).entries()) toys.put((place % 2 ? tree : oak)(kind), x, y, { size, turn: place, tint: of(["#6f9a45", "#86a950", "#5f8c40"], place) });
    if (!isLawn) for (const [x, y] of [[36, 262], [1884, 214], [40, 884]]) { loose.lathe(stone, x, y, -5, eased([[29, 0], [29, 6], [25, 6], [25, 3]], [0, 1.4, 1.4, 0]), 40); loose.ball(bark, x, y, -4, 26, 26, 4); }
    stuckKite(toys, 58, 300, 130);
    toys.put(birdhouse(1), 100, 800, { size: 0.8, tint: "#c99a45", other: "#8f4a3c" });
    for (const [place, x] of [14, 40, 64, 92, 112].entries()) toys.put(sunflower(place), x, 984 - 10 * (place % 2), { size: 0.62 + 0.12 * luck(place, 2), turn: 0.3 * place });
    for (const [place, [x, y]] of ([[14, 296], [112, 470], [18, 760], [108, 912], [1810, 246], [1908, 470], [1812, 668], [1902, 676]] as const).entries()) toys.put(bush(place), x, y, { size: 0.52 + 0.2 * luck(place, 1), turn: place, tint: of(["#5f8a45", "#739a4e", "#517a3e"], place) });
    if (isLawn) for (let flower = 0; flower < 64; flower++) toys.put(bloom(flower * 2), flower % 2 ? 8 + 112 * luck(flower, 1) : 1802 + 112 * luck(flower, 1), (flower % 2 ? 730 : 150) + 280 * luck(flower, 2), { size: 0.5 + 0.2 * luck(flower, 3), tint: of(["#e0d5bd", "#d2a24a", "#c98aa0"], flower >> 1) });

    loose.slab(skin("stone", "#6b6661"), [softly([[1838, 1120], [1838, 772], [1880, 712], [1970, 700], [1970, 1120]], [1, 34, 34, 1, 1])], -8, 5.4, 1);
    loose.slab(stone, [softly([[1831, 1120], [1831, 769], [1876, 705], [1970, 693], [1970, 1120]], [1, 38, 38, 1, 1]), softly([[1838, 1121], [1838, 772], [1880, 712], [1971, 700], [1971, 1121]], [1, 34, 34, 1, 1])], -8, 7.4, 1.4);
    toys.put(bus(1), 1886, 906, { turn: Math.PI / 2, size: 0.98, tint: "#d69c35", other: "#4a4650" });
    for (let post = 0; post < 21; post++) { const y = 700 + post * 15.6; if (y < 800 || y > 878) toys.put(pencilPost(post), 1812, y, { size: 0.86, tint: of(pencils, post * 3 + (post >> 2)) }); }
    for (const y of [806, 876]) { loose.box(skin("stone", "#a2583f"), 1812, y, -4, 17, 15, 38, 1.6); loose.box(stone, 1812, y, 34, 21, 19, 4, 1.6); loose.ball(stone, 1812, y, 42, 6); }
    toys.put(satchel(1), 1833, 834, { size: 0.9, z: 14, tint: "#a8483c", other: "#d2a24a", turn: 2.2 });
    for (let post = 0; post < 96; post++) toys.put(pencilPost(post), 6 + post * 19.1, 1047 + 2 * luck(post, 9), { tint: of(["#d9604c", "#eab54a", "#5aaab0", "#98c070", "#b487ac"], post * 3 + (post >> 3)) });
};

const layYard = (toys: Diorama, { solids, ground }: Pick<Yard, "solids" | "ground">, mark: Print): void => {
    toys.blades = 7;
    layEdges(toys, ground);
    layCourt(toys, ground, mark);
    laySchool(toys);
    layFront(toys);
    for (const [place, solid] of solids.entries()) laySolid(toys, solid, place);
};

const kept = (key: string, box: Box, build: Build, floats = false): Wanted => ({ key: `yard ${key}`, box, build, floats });
const show = (context: Paint, { key, box, build, floats }: Wanted, x: number, y: number, others?: () => readonly Wanted[]): boolean => drawToy(context, key, x, y, box, build, { floats, others });
const swing = (step: number, isRidden: boolean): Wanted => kept(`swing ${step} ${isRidden}`, [60, 116, 8], (toys) => swingSeat(toys, step, isRidden ? { shirt: "#a8483c", head: "pigtails", hair: "#d3ad6a", wears: "dress" } : undefined));
const turning = (step: number): Wanted => kept(`spinner ${step}`, [194, 184, 0, 7], (toys) => spinner(toys, step));
const keeper = (throws: boolean): Wanted => kept(`keeper ${throws}`, [64, 98, 63], (toys) => toys.put(person({ build: 2, legs: "sit", arms: throws ? "wave" : "carry", head: "flat", hat: "#5a4d40", hair: "#c5beb4", beard: "moustache", shirt: "#d6c8aa", apron: "#4d6f8a", trousers: "#4d6f8a", up: 0.1 }), 0, 0, { size: 1.24, z: eaves - 9 }), true);
const lost = (kind: number): Wanted => kept(`lost ${kind}`, [22, 24, 5], (toys) => toys.put(yardBall(kind), 0, 0), true);
const hopper = (kind: number, way: number): Wanted => kept(`bird ${kind} ${way}`, [26, 26, 4], (toys) => toys.put(bird(kind), 0, 0, { size: 0.46, turn: way ? 0.3 : Math.PI - 0.3 }));
const homes: readonly Vec[] = [[284, 137, 11], [1532, 138, 11], [1806, 300, 11], [99, 744, 4], [1822, 640, 11]];

export const drawYard = (context: Paint, { solids, key, ground, endsAt }: Yard, now: number, mark: Print): boolean => {
    if (!drawToyLayer(context, "rockPaperScissors", `toy ${key}`, (toys) => layYard(toys, { solids, ground }, mark), noon)) return false;
    inMood(noon, () => {
        for (const solid of solids) if (solid.kind === "roundabout" && solid.radius != null) {
            const quarter = Math.PI / 2;
            const turned = ((((Math.sin(now / 5200 + solid.x) * 5) % quarter) + quarter) % quarter) / quarter * spinnerSteps;
            const step = Math.round(turned);
            context.save();
            context.translate(solid.x, solid.y);
            context.rotate(((turned - step) / spinnerSteps) * quarter);
            showToy(context, turning(step % spinnerSteps), 0, 0, { size: solid.radius / spinnerReach, others: () => every(spinnerSteps, turning) });
            context.restore();
        }
        for (const [side, pace, far] of [[-1, 620, 8], [1, 560, 5]] as const) {
            const isRidden = side < 0;
            const swung = (swingSteps - 1) / 2 + Math.sin(now / pace) * far;
            const step = Math.round(swung);
            show(context, swing(step, isRidden), swings.x + side * 24, swings.y - 1.5 + (swung - step) * swingStep, () => every(swingSteps, (each) => swing(each, isRidden)));
        }
        flagToy(context, "#d8c7a0", curtainAt - 26, foot - 31, now, { wide: 32, high: 21, drop: 5, tip: 0.8 });
        const [throwing, round] = [(now % 5200) / 1100, Math.floor(now / 5200)];
        show(context, keeper(throwing < 0.5), 1534, foot + 7, () => [keeper(true), keeper(false)]);
        if (throwing < 1) show(context, lost([1, 0, 3, 4][round % 4]), 1552 + 44 * throwing, foot - 62 - 182 * throwing * (0.42 - throwing), () => every(5, lost));
        showToy(context, bellToy(now > endsAt - 3000 ? Math.round(3 + 3 * Math.sin(now / 95)) : 3), 960, foot + 3 - 89 * 0.75, { size: 0.6, others: () => every(7, bellToy) });
        for (const [place, [home, y, reach]] of homes.entries()) {
            const beat = now / 2100 + place * 0.57;
            const from = Math.floor(beat);
            const hop = Math.min(1, (beat - from) * 6);
            show(context, hopper(place % 3, Math.sin(from + 1) > Math.sin(from) ? 1 : 0), home + Math.sin(from + hop) * reach, y - Math.sin(hop * Math.PI) * 8, () => every(6, (each) => hopper(each % 3, each >> 1 & 1)));
        }
    });
    return true;
};

const cuts = [[-0.52, -0.6, 0.6, 0.8], [0.5, -0.62, 0.6, 0.76], [0.16, 0.24, 0.96, 0.62], [-0.78, 0.36, 0.5, 0.8], [0.8, 0.4, 0.45, 0.76], [0.1, 0.96, 0.24, 0.78], [-0.1, -0.98, 0.1, 0.82], [-0.99, -0.1, 0, 0.94], [0.99, -0.1, 0, 0.95], [-0.7, 0.72, 0, 0.92], [0.74, 0.67, 0, 0.93], [0.74, -0.67, 0, 0.95], [-0.72, -0.69, 0, 0.94], [-0.2, -0.2, -0.95, 0.6]] as const;
const stoneReach = 40;
const stoneToy = flatToy("sign stone", [stoneReach * 2.3, stoneReach * 2.3], (mould) => {
    const wayAt = (around: number, down: number): Vec => { const [turn, rise] = [around * whole, (0.5 - down) * Math.PI]; return [Math.cos(turn) * Math.cos(rise), -Math.sin(rise), Math.sin(turn) * Math.cos(rise)]; };
    const [grey, light, deep] = ["#8d8882", "#b3aca2", "#5d5a5e"].map(colourOf);
    formed(mould, "stone", 84, 43, (around, down) => {
        const [x, y, z] = wayAt(around, down);
        const reach = stoneReach / cuts.reduce((sum, [cutX, cutY, cutZ, far]) => sum + Math.max(0, (x * cutX + y * cutY + z * cutZ) / far) ** 22, 1) ** (1 / 22);
        return [x * reach, y * reach, z * reach * 0.8];
    }, (around, down) => { const [x, y, z] = wayAt(around, down); const lit = z * 0.4 - x * 0.45 - y * 0.6; return lit > 0 ? blend(grey, light, smooth(0.1, 0.9, lit)) : blend(grey, deep, smooth(0, 0.8, -lit)); });
});
export const drawStone = (context: Paint, reach: number): boolean => showToy(context, stoneToy, 0, 0, { size: reach / stoneReach });

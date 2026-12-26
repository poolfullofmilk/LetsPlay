import { clamp } from "../../Geometry.ts";
import type { Corner } from "../../Outline.ts";
import { outlinesOf, traceSoft } from "../../Outline.ts";
import { alpha, colours, drawGlow, drawJoined, ease } from "../../Theme.ts";
import { horse, owl } from "../Beasts.ts";
import type { Diorama } from "../Diorama.ts";
import { bareTree, bat, bones, brokenAngel, crookedLamp, gloom, grave, hearse, hedgePiece, manorHouse, manorPanes, openGrave, raven } from "../HauntLand.ts";
import { boat, bush, curve, model, tuft } from "../Models.ts";
import type { Flat, Mould } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { fenced, gateway, of, statue } from "../Outdoors.ts";
import { evened, grownLoop, nested, Outlines } from "../Outlines.ts";
import { along, clippedHedge, leaflet, sprig } from "../ParkLand.ts";
import { fieldstone, graded, layWater, luck, reed, sunk, timber, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import { drawToy, drawToyLayer, inMood } from "../Toys.ts";
import type { Build, Wanted } from "../Toys.ts";

const moonlit: Partial<Mood> = { tint: [0.44, 0.55, 0.88], front: 2, contrast: 1.14, richness: 1.1, pool: [960, 600, 1300, 0.34] };
const [left, top, right, bottom, cell, columns, rows] = [85, 196, 1835, 966, 70, 25, 11];
const [high, foot] = [16, 146];
const layGrounds = (toys: Diorama) => {
    const { loose } = toys;
    loose.box({ kind: "grass", colour: "#4a7a5c" }, 960, 540, -6, 2160, 1360, 5, 0);
    loose.box({ kind: "sand", colour: "#78839a" }, 960, 581, -4, 1790, 810, 4, 0);
    for (let pebble = 0; pebble < 420; pebble++) toys.copy(fieldstone(pebble % 6), placed(moved(left + 6 + luck(41, pebble) * 1738, top + 6 + luck(43, pebble) * 758, -0.4), sized(0.17 + 0.22 * luck(47, pebble), 0.17 + 0.19 * luck(49, pebble), 0.14), spun(pebble)), of(["#98a0b6", "#667192", "#838da8"], pebble));
    const drive = curve([1000, 172, 0], [1300, 196, 0], [1960, 140, 0], 30).map(([x, y]): Flat => [x, y]);
    toys.lane({ kind: "sand", colour: "#9a8d80" }, drive, [[-19, -2], [-17, 0.4], [17, 0.4], [19, -2]]);

    const [x, y] = [960, 581];
    loose.lathe({ kind: "stone", colour: "#5d5680" }, x, y, -2, eased([[0, 0], [34, 0], [34, 3], [0, 3]], [0, 0.4, 1.4, 0]), 48);
    for (let stone = 0; stone < 11; stone++) loose.within(placed(moved(x, y, 0), spun((stone / 11) * whole)), () => loose.slab({ kind: "stone", colour: of(["#a79fb6", "#9389a6", "#b4acbf"], stone) }, [Array.from({ length: 10 }, (_, side): Flat => { const [turn, reach] = [((side < 5 ? side : 9 - side) / 4 - 0.5) * 0.5, side < 5 ? 33 : 24.6]; return [Math.cos(turn) * reach, Math.sin(turn) * reach]; })], 0, 3.4, 1.4));
    loose.slab({ kind: "glow", colour: "#58d6c4", glow: 0.5 }, [Array.from({ length: 36 }, (_, side): Flat => [x + Math.cos((side / 36) * whole) * 24, y + Math.sin((side / 36) * whole) * 24])], 0.6, 0.8, 0.2);
    loose.within(moved(x + 2.4, y + 1.6, 1.4), () => {
        loose.lathe({ kind: "stone", colour: "#8a81a2" }, 0, 0, 0, eased([[0, 0], [21.4, 0], [21.4, 2.6], [17.4, 2.6], [16.6, 1.6], [0, 1.6]], [0, 0.4, 1, 0.6, 0.4, 0]), 40);
        loose.ball({ kind: "clay", colour: "#cfc6d2" }, 0, -2.4, 1.4, 8, 7.4, 2.4);
        loose.box({ kind: "clay", colour: "#cfc6d2" }, 0, 5.4, 0.8, 8, 6, 2.6, 1.2);
        for (const side of [-1, 1]) loose.ball(gloom, side * 3, -1.4, 3.2, 2.1, 2.3, 0.9);
        for (const tooth of [-2, 0, 2]) loose.box(gloom, tooth, 6.6, 2.8, 0.7, 3, 0.9, 0.3);
    });

    layWater(toys, (turn) => 1 + 0.08 * Math.sin(turn * 3 + 1) + 0.05 * Math.sin(turn * 5), { x: 196, y: 122, wide: 158, high: 40 }, ["#2c4c86", "#2b4a80", "#345b8a", "#5f86a0"], -0.4);
    for (const [down, wide, tall] of [[0, 21, 15], [18.6, 17, 1.7], [23.4, 13, 1.5], [28, 9.4, 1.3], [32.4, 5.4, 1]] as const) loose.slab({ kind: "glow", colour: "#d6d3b4", glow: 0.3 }, [Array.from({ length: 48 }, (_, side): Flat => {
        const turn = (side / 48) * whole;
        return [152 + 2 * Math.sin(down) + Math.cos(turn) * wide + (Math.sin(turn) > 0.2 ? 1.3 * Math.sin(turn * 11) : 0), 104 + down + Math.sin(turn) * tall];
    })], 0, 0.5, 0.1);
    for (let stone = 0; stone < 26; stone++) {
        const turn = (stone / 26) * whole + 0.1 * Math.sin(stone * 5);
        const reach = 1.05 + 0.08 * Math.sin(turn * 3 + 1) + 0.05 * Math.sin(turn * 5);
        toys.put(fieldstone(stone), 196 + Math.cos(turn) * reach * 162, 122 + Math.sin(turn) * reach * 43, { size: 0.8 + 0.7 * luck(53, stone), tint: of(["#8d86a0", "#a49cb2", "#7a7490"], stone), turn: stone });
    }
    for (const [reedX, reedY, size] of [[62, 104, 0.9], [84, 96, 0.8], [330, 104, 0.86], [310, 150, 0.7], [70, 150, 0.7]] as const) toys.put(reed(Math.round(reedX)), reedX, reedY, { size });
    toys.put(boat(false), 246, 128, { size: 1.05, tint: "#8a4a52", turn: 0.12, z: 1 });
    loose.within(placed(moved(240, 126, 12), sized(0.92), spun(0.2)), () => {
        bones(loose, [[2, 9, 12], [9, 9, 12]]);
        loose.lathe({ kind: "cloth", colour: "#c9a769" }, 0, 0, 30.6, eased([[0, 0], [11, 0], [5.4, 3], [4, 8], [0, 8]], [0, 0.6, 1, 2, 0]), 22);
        loose.tube(timber, [[4, 10, 11], [34, 14, 34]], (share) => 1.2 - 0.7 * share, 6);
        loose.tube({ kind: "cotton", colour: "#d8d4e2" }, [[34, 14, 34], [37, 14, -11]], 0.4, 4);
    });
};

const lamps = [[26, 268, 0, 1.26], [31, 648, 1, 1.3], [1896, 362, 1, 1.28], [1888, 766, 0, 1.3], [618, 164, 2, 0.8], [1746, 126, 2, 0.8]] as const;
const layLights = (toys: Diorama) => {
    for (const [x, y, kind, size] of lamps) toys.light([x + (kind === 1 ? -9 : 9) * size, y + 8, 40], 150, "#ffb45c", 0.95);
    for (const x of [757, 860, 1070, 1173]) toys.light([x, 176, 40], 110, "#ffb45c", 0.6);
    toys.light([965, foot + 34, 34], 120, "#ffb060", 1);
};
const stones = ["#a29cab", "#968fa3", "#aaa3ae", "#9a94a2", "#a49aa6"];
const layThings = (toys: Diorama) => {
    const { loose } = toys;
    const tomb = (kind: number, x: number, y: number, size: number) => toys.put(grave(kind), x, y, { size, tint: stones[kind] });
    for (const [x, y, tree, size] of [[430, 92, 0, 1.2], [1424, 152, 1, 1.34], [1890, 470, 2, 0.8]] as const) toys.put(bareTree(tree), x, y, { size });
    loose.tube({ kind: "wood", colour: "#6f6472", along: 2 }, curve([1424, 152, 56], [1446, 152, 78], [1482, 153, 74], 8), (share) => 4.4 - 2.6 * share, 8);
    for (const [kind, x, y, size] of [[1, 392, 118, 0.9], [0, 470, 106, 0.8], [4, 522, 116, 0.86], [2, 424, 156, 1.02], [3, 492, 152, 0.94], [0, 560, 156, 0.98], [1, 596, 122, 0.8]] as const) tomb(kind, x, y, size);
    toys.put(raven(), 424, 154, { size: 0.86, z: 38, turn: 0.2 });
    fenced(toys, "railings", [[352, 78], [612, 74]], { size: 0.72, tint: "#3a3d4c" });
    fenced(toys, "railings", [[1396, 96], [1744, 92]], { size: 0.86, tint: "#3a3d4c" });
    toys.put(hearse(), 1556, 150, { size: 1.24, turn: 0.02 });
    toys.put(horse(1), 1658, 152, { size: 1.16 });
    toys.put(gateway(2), 1806, 150, { size: 1.05, tint: "#8d86a0", turn: 0.1 });
    for (const [x, y, kind, size] of lamps) toys.put(crookedLamp(kind), x, y, { size });
    tomb(1, 25, 356, 1.04);
    toys.put(brokenAngel(), 25, 494, { size: 0.86, tint: "#a8a2b2" });
    toys.put(openGrave(), 28, 756, { size: 0.98 });
    tomb(2, 27, 868, 1.1);
    toys.put(raven(), 26, 866, { size: 0.9, z: 42 });
    tomb(4, 24, 974, 1.06);
    tomb(4, 1893, 258, 1.04);
    toys.put(owl(0), 1880, 472, { size: 0.9, z: 52 });
    tomb(0, 1893, 582, 1.1);
    toys.put(statue(1), 1893, 672, { size: 0.86, tint: "#a29cab" });
    tomb(3, 1889, 860, 1.06);
    tomb(1, 1894, 962, 1.08);
    for (let plant = 0; plant < 90; plant++) {
        const side = plant % 3;
        const [x, y] = side === 2 ? [40 + luck(61, plant) * 1840, 1004 + luck(63, plant) * 60] : [side * 1868 + 5 + luck(61, plant) * 42, 190 + luck(63, plant) * 800];
        toys.put(tuft(), x, y, { size: 0.7 + 0.5 * luck(67, plant), tint: of(["#6fa06c", "#588a62", "#7fae72"], plant), turn: plant });
    }
    for (const [x, y, size, kind] of [[690, 160, 0.5, 0], [776, 160, 0.42, 1], [856, 162, 0.46, 2], [1080, 162, 0.44, 1], [1150, 160, 0.5, 0], [1218, 164, 0.42, 2], [48, 560, 0.4, 0], [1912, 910, 0.5, 1], [140, 1040, 0.9, 1], [520, 1050, 0.8, 0], [1180, 1046, 0.9, 2], [1700, 1050, 0.8, 1]] as const) toys.put(bush(kind), x, y, { size, tint: of(["#4d8060", "#416f58", "#5a8c66"], kind) });
    for (const [x, kind, size] of [[300, 0, 1.1], [364, 3, 1], [760, 1, 1.1], [930, 2, 1], [1330, 4, 1.1], [1420, 0, 1], [1560, 1, 0.9]] as const) tomb(kind, x, 1052, size);
};
const manor: Build = (toys) => {
    toys.top = 210;
    layGrounds(toys);
    toys.copy(manorHouse(), moved(965, foot));
    for (const side of [-1, 1]) toys.put(statue(1), 965 + side * 70, foot + 18, { size: 0.62, tint: "#a9a2b4", turn: side * 0.24 });
    for (const [pileX, pileY, size, seed] of [[1378, 150, 1.3, 1], [1390, 158, 0.9, 4], [1366, 160, 0.8, 2], [1384, 142, 1, 3]] as const) toys.put(fieldstone(seed), pileX, pileY, { size, tint: of(["#8d86a0", "#a49cb2"], seed), turn: seed });
    layThings(toys);
    layLights(toys);
};

interface Coat { side: string; top: string; piece: string; leaves: readonly string[]; fallen: readonly string[]; blooms: readonly string[] }
const coats: readonly Coat[] = [
    { side: "#4c7a46", top: "#72a052", piece: "#c3cf5c", leaves: ["#8ab358", "#688f4a", "#a2c468"], fallen: ["#64894a", "#7a9a52"], blooms: ["#f0ead8", "#e8dcc4"] },
    { side: "#8a4a34", top: "#b8663a", piece: "#4f9a6a", leaves: ["#e2913e", "#c9573a", "#edb452", "#a8492f"], fallen: ["#c9573a", "#d98a3e", "#b0623a"], blooms: [] },
    { side: "#44736f", top: "#6f9a98", piece: "#cfdcd8", leaves: ["#adc4c0", "#8fb0ae", "#c3d2cc"], fallen: ["#93adb0", "#7d9a9f"], blooms: [] },
    { side: "#44704a", top: "#68965a", piece: "#ee9dbb", leaves: ["#7dab62", "#5c8a50", "#e58fb1"], fallen: ["#d98aa9", "#c77698"], blooms: ["#f2a3c0", "#e87fa6", "#f7c6d6"] },
];
const fallen = (): Mould => model("munch fallen", (mould) => leaflet(mould, -3, 0, 0.5, 0, 1, 0));
const bloom = (): Mould => model("munch bloom", (mould) => {
    for (let petal = 0; petal < 5; petal++) mould.within(placed(spun((petal / 5) * whole), spun(-0.3, 1)), () => mould.ball({ kind: "clay", colour: "#ffffff", tint: 1 }, 3, 0, 0.8, 2.7, 2.2, 0.9));
    mould.ball({ kind: "clay", colour: "#e8b84e" }, 0, 0, 1.2, 1.5);
});

const rims = [30, 20, 30, 30] as const;
const squares = (hedges: string): Corner[][] => {
    const box = (x0: number, y0: number, x1: number, y1: number): Corner[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const lines = [left - rims[0], ...Array.from({ length: columns + 1 }, (_, column) => left + column * cell), right + rims[2]];
    const drops = [top - rims[1], ...Array.from({ length: rows + 1 }, (_, row) => top + row * cell), bottom + rims[3]];
    return drops.slice(1).flatMap((down, row) => lines.slice(1).flatMap((across, column) => (row && row <= rows && column && column <= columns && hedges[(row - 1) * columns + column - 1] === "." ? [] : [box(lines[column], drops[row], across, down)])));
};
const softened = (loops: readonly (readonly Corner[])[], reach: number): Flat[][] => {
    const path = new Outlines();
    for (const loop of loops) traceSoft(path, loop, reach);
    return evened(path.loops.map(({ spots }) => spots));
};
const hedgesOf = (look: number, hedges: string): Build => (toys) => {
    const { loose } = toys;
    const { side, top: crown, piece, leaves, fallen: dropped, blooms } = coats[look];
    const mats = leaves.slice(0, 2).map((leaf) => graded([leaf, crown], 5)[2]);
    toys.top = 110;
    loose.box({ kind: "shadow", colour: "#ffffff" }, 960, 540, -9, 2000, 1200, 8.9, 0);
    const matAt = (x: number, y: number, z: number, seed: number) => toys.copy(sprig(4 + (seed % 4), 13, 34), placed(moved(x, y, z), spun(seed * 1.9), sized(0.85 + 0.45 * luck(71, seed))), of(mats, Math.floor(luck(73, seed) * 11.99)));
    const bloomAt = (x: number, y: number, z: number, seed: number) => toys.copy(bloom(), placed(moved(x, y, z), spun(seed), sized(1 + 0.5 * luck(75, seed))), of(blooms, seed));
    const outlines = softened(outlinesOf(squares(hedges)).map((loop) => sunk(loop, high)), 24);
    outlines.forEach((loop, index) => {
        along(loop, 58, index + 90, (x, y, inX, inY, place) => {
            const out = 5 + 15 * luck(77, place + index);
            const [spotX, spotY] = [x - inX * out, y - inY * out];
            if (spotX > left && spotX < right && spotY > top && spotY < bottom) toys.copy(fallen(), placed(moved(spotX, spotY, 0.2), spun(place * 2.3), sized(0.9 + 0.5 * luck(79, place))), of(dropped, place));
        });
    });
    nested(outlines).forEach((group, index) => clippedHedge(toys, group, { high, side, crown, leaves, seed: index + 80 }));
    const isHedge = (column: number, row: number) => column < 0 || row < 0 || column >= columns || row >= rows || hedges[row * columns + column] === "#";
    const deep: Corner[][] = [];
    for (let place = 0; place < columns * rows; place++) {
        const [column, row] = [place % columns, Math.floor(place / columns)];
        if (!isHedge(column, row)) continue;
        const [x, y] = [left + (column + 0.5) * cell, top + (row + 0.5) * cell];
        const isDeep = [-1, 0, 1].every((down) => [-1, 0, 1].every((aside) => isHedge(column + aside, row + down)));
        for (let leaf = 0; leaf < 7; leaf++) matAt(x + ((leaf % 3) - 1) * 21 + (luck(81, place * 7 + leaf) - 0.5) * 14, y + 7 + (Math.floor(leaf / 3) - 0.8) * 16 + (luck(83, place * 7 + leaf) - 0.5) * 10, high + (isDeep ? 11.6 : 0.2), place * 7 + leaf);
        for (let flower = 0; blooms.length && flower < (look ? 6 : 1); flower++) if (look || luck(85, place) < 0.4) bloomAt(x + (luck(87, place * 6 + flower) - 0.5) * 58, y + 7 + (luck(89, place * 6 + flower) - 0.5) * 46, high + (isDeep ? 13 : 0.4), place * 6 + flower);
        if (!isDeep) continue;
        deep.push([[x - 35, y - 35], [x + 35, y - 35], [x + 35, y + 35], [x - 35, y + 35]]);
        if ((column + row) % 2 === 0) toys.put(hedgePiece(Math.floor(luck(91, place) * 4.99)), x, y + 8, { z: high + 11, size: 1.16 + 0.24 * luck(93, place), tint: piece, turn: (luck(97, place) - 0.5) * 0.7 });
    }
    if (deep.length) nested(softened(outlinesOf(deep), 26)).forEach(([outer, ...holes], index) => clippedHedge(toys, [grownLoop(outer, 12), ...holes.map((hole) => grownLoop(hole, -12).toReversed())], { z: high - 2, high: high + 12, side, crown, leaves, seed: index + 60 }));
    layLights(toys);
};

const swing: Build = (toys) => toys.facing(0, 0, 8, () => {
    for (const side of [-1, 1]) toys.loose.tube({ kind: "cotton", colour: "#c9b48a" }, [[side * 11, -1, 0], [side * 11, 46, 0]], 1.3, 6);
    toys.loose.box({ ...timber, colour: "#a5714a" }, 0, 47, -4, 32, 5, 12, 1.6);
});
const flaps = 8;
const batOf = (phase: number): Wanted => ({ key: `munch bat ${phase}`, box: [76, 62], floats: true, build: ({ loose }) => bat(-0.5 + (phase / (flaps - 1)) * 1.35)(loose) });
const flights = [[0, 62, 11400, -1, 1], [0.31, 118, 13800, -1, 0.8], [0.55, 88, 9800, 1, 0.9], [0.78, 140, 12600, -1, 0.7]] as const;
const drawLife = (context: CanvasRenderingContext2D, now: number) => {
    const dark = alpha("#1a1730", 0.84);
    for (const [place, turn, from] of [[1, 5200, 0], [7, 7400, 2], [13, 6100, 4], [18, 8300, 1]] as const) {
        const [x, up, wide, tall] = manorPanes[place];
        const share = clamp(Math.sin(now / turn * whole + from) * 6, 0, 1);
        if (share <= 0) continue;
        context.fillStyle = alpha("#1a1730", 0.82 * share);
        context.beginPath();
        context.roundRect(x - wide / 2, foot + 1 - (up + tall) * 0.75, wide, tall * 0.75, [wide / 2, wide / 2, 0, 0]);
        context.fill();
    }
    const share = ((now / 30000) % 1) * 2;
    const [walkX, way] = share < 1 ? [694 + share * 542, 1] : [1236 - (share - 1) * 542, -1];
    const pane = manorPanes.slice(0, 10).find(([x]) => Math.abs(x - walkX) < 20);
    if (pane) {
        const [x, up, wide, tall] = pane;
        const floor = foot + 1 - up * 0.75;
        const bob = Math.abs(Math.sin(now / 210)) * 1.2;
        context.save();
        context.beginPath();
        context.roundRect(x - wide / 2, floor - tall * 0.75, wide, tall * 0.75, [wide / 2, wide / 2, 0, 0]);
        context.clip();
        context.fillStyle = dark;
        context.beginPath();
        context.ellipse(walkX, floor + 1 - bob, 6.6, 10, way * 0.1, 0, Math.PI * 2);
        context.arc(walkX + way * 1.4, floor - 12 - bob, 3.6, 0, Math.PI * 2);
        context.roundRect(walkX + way * 1.4 - 5.4, floor - 15.4 - bob, 10.8, 1.8, 0.9);
        context.roundRect(walkX + way * 1.4 - 3.4, floor - 20 - bob, 6.8, 5, 1.4);
        context.fill();
        context.restore();
    }
    drawGlow(context, 965, 122, 74 + 8 * Math.sin(now / 640), colours.warning);
    for (const [x, y, kind, size] of lamps) drawGlow(context, x + (kind === 1 ? -13 : 13) * size, y - 32 * size, 74 + 3 * Math.sin(now / 170 + x) * Math.sin(now / 410 + y), colours.warning);
    context.save();
    context.translate(1468, 100);
    context.rotate(0.15 * Math.sin(now / 760));
    drawToy(context, "munch swing", 0, 0, [48, 64, -22], swing, { floats: true, steady: true });
    context.restore();
    for (const [from, high, turn, way, size] of flights) {
        const gone = (now / turn + from) % 1;
        const [x, y] = [1336 + way * ease(gone * 0.7) * (way < 0 ? 1560 : 760), 70 + (high - 70) * Math.min(1, gone * 5) + Math.sin(gone * 19) * 17];
        const { key, box, build } = batOf(Math.round((Math.sin(now / 74 + from * 9) * 0.5 + 0.5) * (flaps - 1)));
        drawToy(context, key, x, y, box, build, { floats: true, size, others: () => Array.from({ length: flaps }, (_, phase) => batOf(phase)) });
    }
};
interface Maze {
    round: number;
    look: number;
    hedges: string;
}
const gardenOf = ({ round, look, hedges }: Maze): Parameters<typeof drawJoined>[2][number] => [`munchHedges ${round % 2}`, `${look} ${hedges}`, hedgesOf(look, hedges), moonlit];
export const layGarden = (context: CanvasRenderingContext2D, maze: Maze): boolean => drawToyLayer(context, ...gardenOf(maze));
export const drawManor = (context: CanvasRenderingContext2D, maze: Maze, now: number): boolean => {
    const isHere = drawJoined(context, "munchGarden", [["munchManor", "manor", manor, moonlit], gardenOf(maze)]);
    if (isHere) inMood(moonlit, () => drawLife(context, now));
    return isHere;
};

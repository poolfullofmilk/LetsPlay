import type { Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { block, disc, fadeDown, flood, glint, line, luckAt, pool, rocks, shade, shadow, shape, smoke, wash } from "../../Scenery.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { between, pick } from "../../Random.ts";
import { drawIcon } from "../../Icons.ts";
import { berths, castleIsle, castleSpace, castleStep, lake } from "../../Toy/CloudCastleIsle.ts";
import { castleLamps, castleLife } from "../../Toy/CloudCastleLife.ts";
import { alpha, boardHeight, boardWidth, castShadows, drawGlow, drawStill, ease } from "../../Theme.ts";
import { landWidth, shoreWidth } from "./Board.ts";
import type { BoardSpec, Stir } from "./Board.ts";
import { fading, folk, gustAt, snore, spotsAlong } from "./Pieces.ts";
import { rainbow } from "./Tricks.ts";

const fleece = ["#617480", "#74838d", "#909090"];
const sunned = ["#7b909e", "#94a5b0", "#c4c4c4"];
const grass = { rim: "#79875e", top: "#577848", side: "#3b5d34" };
const leaf = { deep: "#2f5233", mid: "#40643d", lit: "#59774a" };
const earth = { lit: "#776550", warm: "#644f3b", mid: "#503c2c", dark: "#3c2a20", deep: "#2c201e" };
const sand = { lit: "#877d68", edge: "#69573f" };
const wood = { lit: "#776550", mid: "#5c4430", dark: "#3e2b1f" };
const wall = { lit: "#9d9c98", soft: "#8b8e96", shade: "#727789", deep: "#5c617a" };
const roof = { lit: "#57738f", mid: "#3d6087", shade: "#2b4e78" };
const tile = { lit: "#8a5a5f", mid: "#7e4c53", shade: "#6f3841" };
const water = { lit: "#6e8589", mid: "#46727f", deep: "#2e5b6f" };
const haze = { earth: "#637685", leaf: "#657c82", grass: "#718485", wall: "#878c8e", roof: "#5d7183" };
const gold = "#887646";
const candle = "#8c876b";
const petal = { deep: "#734657", mid: "#825c6a", lit: "#8f7580" };
const freshLeaf = { deep: "#3f9a4a", mid: "#5dba56", lit: "#8edc67" };
const blossom = { deep: "#e874a0", mid: "#ff9cc1", lit: "#ffcbe8" };
const bark = { lit: "#e0b27c", mid: "#b47642", dark: "#7b4a2b" };

const junctions: BoardSpec["junctions"] = {
    mill: [361, 233],
    bluff: [588, 302],
    stile: [414, 463],
    dock: [420, 823],
    berth: [201, 902],
    lilies: [780, 815],
    reeds: [955, 655],
    falls: [1122, 826],
    gate: [1179, 569],
    terrace: [1113, 339],
    tower: [1449, 230],
    rose: [1536, 574],
    islet: [1482, 808],
};
const lane = { from: "berth", to: "dock", bends: [[312, 900]] as Spot[] };
const trails: BoardSpec["trails"] = [
    { from: "mill", to: "bluff", bends: [[481, 246]] },
    { from: "bluff", to: "stile", bends: [[517, 400]] },
    { from: "mill", to: "stile", bends: [[364, 353]] },
    { from: "lilies", to: "reeds", bends: [[851, 717]] },
    { from: "reeds", to: "falls", bends: [[1049, 731]] },
    { from: "lilies", to: "falls", bends: [[881, 866], [1018, 871]] },
    { from: "gate", to: "terrace", bends: [[1131, 458]] },
    { from: "terrace", to: "tower", bends: [[1205, 278], [1339, 234]] },
    { from: "tower", to: "rose", bends: [[1498, 327], [1533, 465]] },
    { from: "rose", to: "gate", bends: [[1429, 592], [1286, 590]] },
    { from: "bluff", to: "terrace", bends: [[690, 216], [850, 190], [1010, 232]], bridge: true },
    { from: "stile", to: "dock", bridge: true },
    { from: "dock", to: "lilies", bridge: true },
    { from: "reeds", to: "gate", bridge: true },
    { from: "falls", to: "islet", bridge: true },
    { from: "islet", to: "rose", bridge: true },
];
const roads = [...trails.filter(({ bridge }) => !bridge), lane].map(({ from, bends = [], to }) => [junctions[from], ...bends, junctions[to]]);
const rests: Spot[] = [[679, 253], [799, 223], [919, 232], [1034, 280]];
const stream: Spot[] = [[1345, 490], [1357, 560], [1345, 606], [1312, 636], [1310, 678]];
const banks: Spot[] = [[1345, 490], [1357, 560], [1346, 606], [1322, 630]];

const heaps = [
    [[-84, 6, 22], [-54, 22, 32], [-14, 42, 44], [32, 34, 38], [72, 12, 26], [8, 10, 42], [-34, 4, 34], [46, 4, 32]],
    [[-88, 5, 20], [-60, 20, 28], [-30, 42, 32], [22, 30, 46], [70, 20, 30], [96, 4, 17], [-10, 8, 42], [46, 4, 36], [-46, 2, 32]],
    [[-92, 4, 18], [-64, 13, 26], [-24, 22, 38], [34, 46, 36], [68, 20, 32], [90, 5, 18], [16, 10, 44], [-40, 2, 32], [56, 2, 32]],
];
const heap = (context: Paint, x: number, y: number, size: number, kind = 0, [low, soft, high]: readonly string[] = fleece) => {
    const lobes = heaps[kind % heaps.length];
    const lit = fadeDown(context, y - 60 * size, y + 34 * size, high, high, soft);
    for (const [along, up, reach] of lobes) disc(context, low, x + along * size, y - up * size, reach * size, reach * size * 0.94);
    for (const [along, up, reach] of lobes) disc(context, lit, x + (along - 3) * size, y - (up + 6) * size, reach * size * 0.94, reach * size * 0.88);
    for (const [along, up, reach] of [[-30, 14, 27], [24, 12, 29], [62, 6, 17]]) disc(context, fadeDown(context, y - (up + reach * 0.9) * size, y - (up - reach * 0.3) * size, high, alpha(high, 0)), x + along * size, y - up * size, reach * size, reach * size * 0.9);
};

const crag = (context: Paint, edge: readonly Spot[], deep: number) => {
    const random = luckAt(...edge[0]);
    const [left, right] = [edge[0][0], edge.at(-1)![0]];
    const edgeAt = (x: number) => {
        const next = Math.max(1, edge.findIndex((corner) => corner[0] >= x));
        const [from, to] = [edge[next - 1], edge[next]];
        return from[1] + ((to[1] - from[1]) * (x - from[0])) / (to[0] - from[0]);
    };
    for (const [tones, reach, wide, step] of [[[earth.dark, earth.deep, earth.deep], 1, 84, 44], [[earth.mid, earth.dark, earth.dark], 0.74, 70, 40], [[earth.warm, earth.mid, earth.dark], 0.46, 56, 36]] as const)
        for (let x = left + wide / 2; x <= right - wide / 2; x += step) {
            const share = (x - left) / (right - left);
            const down = deep * reach * Math.sin(Math.PI * share) ** 0.75 * between(random, 0.62, 1.05);
            const [y, lean] = [edgeAt(x), (0.5 - share) * down * 0.6];
            shape(context, tones[Math.min(2, Math.floor(share * 3))], [[x - wide / 2, y - 24], [x + wide / 2, y - 24], [x + wide * 0.36 + lean * 0.5, y + down * 0.55], [x + lean, y + down], [x - wide * 0.34 + lean * 0.5, y + down * 0.5]], 18);
        }
};

const farIsland = (context: Paint, x: number, y: number, size: number) => {
    shape(context, haze.earth, [[x - 44 * size, y], [x - 26 * size, y + 22 * size], [x - 14 * size, y + 20 * size], [x - 2 * size, y + 46 * size], [x + 10 * size, y + 22 * size], [x + 26 * size, y + 24 * size], [x + 44 * size, y]], 6 * size);
    disc(context, haze.leaf, x, y, 46 * size, 9 * size);
    disc(context, haze.grass, x - 2 * size, y - 2 * size, 42 * size, 6.5 * size);
    block(context, haze.wall, x - 8 * size, y - 30 * size, 13 * size, 28 * size, 2);
    shape(context, haze.roof, [[x - 12 * size, y - 28 * size], [x - 1.5 * size, y - 50 * size], [x + 9 * size, y - 28 * size]], 3 * size);
    for (const [along, reach] of [[-24, 9], [20, 11], [30, 7]]) disc(context, haze.leaf, x + along * size, y - 8 * size, reach * size, reach * 1.1 * size);
};

const ropeBridge = (context: Paint, from: Point, to: Point) => {
    const { length, at } = spotsAlong(from, to);
    for (const side of [-15, 15]) line(context, wood.dark, 5, [at(46, side), at(length - 46, side)]);
    for (let walked = 50, plank = 0; walked < length - 44; walked += 13, plank++) {
        const tilt = ((plank * 37) % 7) - 3;
        line(context, plank % 3 ? wood.lit : sand.edge, 10, [at(walked - tilt * 0.4, -21), at(walked + tilt * 0.4, 21)]);
    }
    const spans = Math.max(1, Math.round((length - 96) / 90));
    for (const side of [-27, 27]) {
        for (let span = 0; span < spans; span++) {
            const [start, end] = [48 + ((length - 96) * span) / spans, 48 + ((length - 96) * (span + 1)) / spans];
            line(context, sand.lit, 3.5, [at(start, side), at((start + end) / 2, side * 0.72), at(end, side)]);
        }
        for (const walked of [48, length - 48]) {
            disc(context, wood.dark, ...at(walked, side), 7);
            disc(context, wood.lit, ...at(walked, side), 4.5);
        }
    }
};

const cloudBridge = (context: Paint, from: Point, to: Point) => {
    const { length, at } = spotsAlong(from, to);
    const puffs = Math.round((length - 104) / 21);
    castShadows(context, 0);
    for (const [tone, along, down, share] of [[fleece[0], 2, 9, 1], [fleece[1], 0, 3, 0.98], [fleece[2], -2, -3, 0.9]] as const)
        for (let puff = 0; puff <= puffs; puff++) {
            const [x, y] = at(52 + ((length - 104) * puff) / puffs, puff % 2 ? 11 : -11);
            const wide = (24 + ((puff * 7) % 5) * 2.4) * share;
            disc(context, tone, x + along, y + down, wide, wide * 0.84);
        }
    castShadows(context);
};

const turret = (context: Paint, x: number, y: number, wide: number, high: number, peak: number) => {
    const half = wide / 2;
    const top = y - high;
    block(context, wall.shade, x - half, top, wide, high, 3);
    block(context, wall.soft, x - half, top, wide * 0.72, high, 3);
    block(context, wall.lit, x - half, top, wide * 0.42, high, 3);
    block(context, wall.deep, x - half - 4, top + 6, wide + 8, 6, 3);
    block(context, wall.soft, x - half - 5, top - 5, wide + 10, 12, 4);
    block(context, wall.lit, x - half - 5, top - 5, wide * 0.5, 12, 4);
    shape(context, roof.shade, [[x - half - 9, top - 3], [x - half * 0.42, top - peak * 0.5], [x, top - peak], [x + half * 0.42, top - peak * 0.5], [x + half + 9, top - 3]], 7);
    shape(context, roof.mid, [[x - half - 9, top - 3], [x - half * 0.42, top - peak * 0.5], [x, top - peak], [x + half * 0.1, top - peak * 0.5], [x + half * 0.28, top - 3]], 7);
    shape(context, roof.lit, [[x - half - 5, top - 5], [x - half * 0.4, top - peak * 0.5], [x - 1, top - peak + 3], [x - half * 0.16, top - peak * 0.5], [x - half * 0.42, top - 5]], 6);
    disc(context, gold, x, top - peak, 4.5);
};

const pane = (context: Paint, x: number, y: number, wide = 12, high = 22) => {
    block(context, wall.deep, x - wide / 2 - 2, y - high - 2, wide + 4, high + 4, [wide / 2 + 2, wide / 2 + 2, 2, 2]);
    block(context, candle, x - wide / 2, y - high, wide, high, [wide / 2, wide / 2, 1, 1]);
    block(context, wall.shade, x - 0.8, y - high, 1.6, high, 0);
};

const castle = (context: Paint, x: number, y: number) => {
    shade(context, x - 8, y + 6, 116, 26, 0, 0.42);
    turret(context, x - 58, y - 40, 42, 214, 88);
    turret(context, x + 84, y - 40, 34, 186, 74);
    turret(context, x + 20, y - 40, 56, 292, 112);
    block(context, wall.shade, x - 76, y - 170, 152, 170, 4);
    block(context, wall.soft, x - 76, y - 170, 116, 170, 4);
    block(context, wall.lit, x - 76, y - 170, 66, 170, 4);
    shape(context, roof.shade, [[x - 90, y - 166], [x - 62, y - 214], [x + 62, y - 214], [x + 90, y - 166]], 8);
    shape(context, roof.mid, [[x - 90, y - 166], [x - 62, y - 214], [x + 34, y - 214], [x + 40, y - 166]], 8);
    line(context, roof.lit, 4, [[x - 60, y - 212], [x + 58, y - 212]]);
    for (const [along, up] of [[-48, 112], [-16, 112], [16, 112], [48, 112], [-48, 68], [48, 68]]) pane(context, x + along, y - up, 13, 24);
    for (const [along, up] of [[-58, 218], [84, 190], [20, 300]]) pane(context, x + along, y - up);
    block(context, wall.soft, x - 112, y - 58, 224, 58, 3);
    block(context, wall.lit, x - 112, y - 58, 224, 26, 3);
    for (let tooth = 0; tooth < 12; tooth++) block(context, wall.lit, x - 110 + tooth * 18, y - 67, 11, 12, 2);
    block(context, wall.shade, x - 112, y - 9, 224, 9, 2);
    for (const along of [-116, 116]) {
        turret(context, x + along, y + 4, 44, 104, 66);
        pane(context, x + along, y - 58);
    }
    block(context, wall.shade, x - 34, y - 78, 68, 78, [34, 34, 2, 2]);
    block(context, wall.lit, x - 30, y - 74, 60, 74, [30, 30, 2, 2]);
    block(context, wood.dark, x - 21, y - 58, 42, 58, [21, 21, 0, 0]);
    for (const plank of [-14, -5, 4, 13]) block(context, wood.mid, x + plank - 4, y - 52 + Math.abs(plank) * 0.5, 7, 52 - Math.abs(plank) * 0.5, 2);
    for (const side of [-4, 4]) disc(context, gold, x + side, y - 26, 2.5);
    for (const [tone, wide] of [[gold, 10], [roof.mid, 7]] as const) shape(context, tone, [[x - wide, y - 97 - wide], [x + wide, y - 97 - wide], [x + wide * 0.9, y - 95], [x, y - 96 + wide], [x - wide * 0.9, y - 95]], 4);
};

const windmill = (context: Paint, x: number, y: number) => {
    shade(context, x + 16, y + 4, 62, 16, 0, 0.4);
    for (const [tone, right, foot] of [[wall.shade, 25, 40], [wall.soft, 12, 18], [wall.lit, -6, -12]] as const) shape(context, tone, [[x - 40, y], [x - 25, y - 128], [x + right, y - 128], [x + foot, y]], 8);
    block(context, wood.mid, x - 40, y - 62, 80, 7, 3);
    for (let post = -38; post <= 38; post += 11) block(context, wood.mid, x + post - 1, y - 74, 2.5, 14, 0);
    line(context, wood.lit, 3.5, [[x - 41, y - 74], [x + 41, y - 74]]);
    shape(context, tile.mid, [[x - 32, y - 124], [x - 24, y - 158], [x, y - 172], [x + 24, y - 158], [x + 32, y - 124]], 14);
    shape(context, tile.shade, [[x + 8, y - 124], [x + 10, y - 166], [x + 24, y - 158], [x + 32, y - 124]], 12);
    block(context, wood.mid, x - 11, y - 34, 22, 34, [11, 11, 0, 0]);
    disc(context, gold, x + 5, y - 15, 2);
    pane(context, x, y - 88, 12, 20);
};

const cottage = (context: Paint, x: number, y: number) => {
    shade(context, x + 10, y + 3, 70, 16, 0, 0.4);
    block(context, wall.soft, x - 46, y - 48, 92, 48, 4);
    block(context, wall.lit, x - 46, y - 48, 58, 48, 4);
    block(context, wall.shade, x - 46, y - 8, 92, 8, 2);
    block(context, wall.soft, x + 22, y - 112, 18, 40, 3);
    block(context, wall.shade, x + 19, y - 116, 24, 8, 3);
    shape(context, tile.shade, [[x - 60, y - 40], [x - 34, y - 96], [x + 34, y - 96], [x + 60, y - 40]], 12);
    shape(context, tile.mid, [[x - 60, y - 40], [x - 34, y - 96], [x + 14, y - 96], [x + 26, y - 40]], 12);
    for (const [most, up] of [[2, 85], [2.5, 73], [3, 61], [3.5, 49]]) for (let scale = -most; scale <= most; scale++) disc(context, scale > 1.4 ? tile.mid : tile.lit, x + scale * 13, y - up, 5, 1.9);
    block(context, wood.mid, x - 32, y - 36, 22, 36, [11, 11, 0, 0]);
    disc(context, gold, x - 15, y - 16, 2);
    pane(context, x + 8, y - 14, 15, 20);
    pane(context, x + 32, y - 14, 15, 20);
    for (const along of [8, 32]) for (let bloom = -8; bloom <= 8; bloom += 4) disc(context, bloom % 8 ? petal.lit : petal.mid, x + along + bloom, y - 11, 2.8);
};

const pavilion = (context: Paint, x: number, y: number, size: number) => {
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    shade(context, 6, 2, 46, 13, 0, 0.36);
    disc(context, wall.shade, 0, -2, 42, 13);
    disc(context, wall.lit, 0, -6, 40, 12);
    for (const along of [-14, 16]) block(context, wall.shade, along - 3, -48, 6, 40, 2);
    for (const along of [-32, 32]) block(context, wall.lit, along - 4, -50, 8, 46, 3);
    block(context, wall.soft, -41, -55, 82, 9, 4);
    shape(context, roof.shade, [[-44, -53], [-30, -80], [0, -92], [30, -80], [44, -53]], 14);
    shape(context, roof.mid, [[-44, -53], [-30, -80], [0, -92], [12, -80], [16, -53]], 12);
    disc(context, gold, 0, -92, 4.5);
    context.restore();
};

const fruitTree = (context: Paint, x: number, y: number, size: number, fruit: string, tones = leaf, trunk = wood.mid) => {
    const random = luckAt(x, y);
    const side = random() < 0.5 ? -1 : 1;
    const [broad, tall] = pick(random, [[1, 1], [1.16, 0.88], [0.86, 1.12]] as const);
    const at = (along: number, up: number): Spot => [x + along * side * broad * size, y - up * tall * size];
    shadow(context, x + 3 * size, y, 22 * broad * size);
    line(context, trunk, 7 * size, [[x, y], at(1.5, 24)]);
    line(context, trunk, 4 * size, [at(0, 12), at(11, 28)]);
    for (const [along, up, reach, tone] of [[0, 40, 25, tones.deep], [-18, 34, 16, tones.deep], [18, 33, 17, tones.deep], [-7, 44, 19, tones.mid], [10, 49, 15, tones.mid], [-10, 50, 11, tones.lit], [6, 55, 8, tones.lit]] as const) disc(context, tone, ...at(along, up), reach * broad * size, reach * tall * size * 0.88);
    for (const [aside, high] of [[-19, 32], [-6, 36], [8, 29], [20, 37], [-13, 46], [3, 46], [14, 51], [-3, 56]]) {
        const [fruitX, fruitY] = at(aside + between(random, -3, 3), high + between(random, -2, 2));
        disc(context, fruit, fruitX, fruitY, 4 * size);
        disc(context, "rgba(255, 255, 255, 0.6)", fruitX - 1.2 * size, fruitY - 1.3 * size, 1.1 * size);
    }
};

const cypress = (context: Paint, x: number, y: number, size: number, kind: number) => {
    const random = luckAt(x, y);
    const [broad, tall, lean] = [between(random, 0.86, 1.16) * size, between(random, 0.88, 1.12) * size, between(random, -0.07, 0.07)];
    const flame = (tone: string, corners: readonly Spot[]) => shape(context, tone, corners.map(([along, up]): Spot => [x + along * broad + up * lean * size, y - up * tall]), 9 * size);
    shadow(context, x + 2, y, 12 * broad);
    line(context, wood.mid, 5 * size, [[x, y], [x, y - 10 * size]]);
    if (kind === 1) {
        for (const [up, reach] of [[20, 14.5], [44, 9.5]]) for (const [tone, share] of [[leaf.deep, 1], [leaf.mid, 0.74], [leaf.lit, 0.42]] as const) disc(context, tone, x - (1 - share) * reach * 0.5 * broad, y - (up + (1 - share) * reach * 0.45) * tall, reach * share * broad, reach * share * tall);
        return;
    }
    if (kind === 2) {
        for (const [foot, reach] of [[5, 16], [22, 12.5], [39, 9]]) {
            flame(leaf.deep, [[0, foot + 25], [reach, foot], [-reach, foot]]);
            flame(leaf.mid, [[-1, foot + 21], [reach * 0.35, foot + 3], [-reach * 0.8, foot + 3]]);
        }
        return;
    }
    flame(leaf.deep, [[0, 60], [8, 38], [13, 18], [8, 5], [-8, 5], [-13, 18], [-8, 38]]);
    flame(leaf.mid, [[-1, 56], [4, 36], [6, 20], [1, 9], [-8, 10], [-11, 19], [-7, 37]]);
    flame(leaf.lit, [[-2, 49], [-1, 34], [-3, 20], [-8, 20], [-6, 35]]);
};

const shrub = (context: Paint, x: number, y: number, size: number, bloom: string | null) => {
    const random = luckAt(x, y);
    const side = random() < 0.5 ? -1 : 1;
    const [broad, tall] = pick(random, [[1, 1], [1.24, 0.84], [0.84, 1.2]] as const);
    shadow(context, x + 2, y, 17 * broad * size);
    for (const [along, up, reach, tone] of [[9, 8, 11, leaf.deep], [-8, 8, 13, leaf.deep], [-5, 13, 10, leaf.mid], [7, 12, 7, leaf.mid], [-7, 16, 5, leaf.lit]] as const) disc(context, tone, x + along * side * broad * size, y - up * tall * size, reach * broad * size, reach * tall * size * 0.82);
    if (bloom) for (let flower = 0; flower < 7; flower++) disc(context, bloom, x + between(random, -17, 16) * broad * size, y - between(random, 4, 19) * tall * size, between(random, 1.9, 2.8) * size);
};

const greenery = (context: Paint, x: number, y: number, size: number) => {
    const random = luckAt(x + 1, y);
    const kind = random();
    if (kind < 0.3) fruitTree(context, x, y, size * 0.75, pick(random, ["#7c3a3a", "#83663c", petal.mid]));
    else if (kind < 0.45) cypress(context, x, y, size, Math.floor(random() * 3));
    else shrub(context, x, y, size, pick(random, [null, petal.lit, "#909090", candle, "#6d5e7f"]));
};

const blossomTree = (context: Paint, x: number, y: number) => {
    shade(context, x + 6, y + 2, 58, 16, 0, 0.36);
    line(context, bark.dark, 13, [[x - 4, y], [x - 8, y - 26], [x + 2, y - 54]]);
    line(context, bark.dark, 7, [[x - 5, y - 28], [x + 14, y - 44], [x + 30, y - 62]]);
    line(context, bark.dark, 6, [[x - 5, y - 32], [x - 22, y - 44], [x - 34, y - 60]]);
    line(context, bark.mid, 5, [[x - 7, y - 2], [x - 11, y - 26], [x - 2, y - 52]]);
    for (const [tone, puffs] of [
        [blossom.deep, [[-34, 62, 24], [34, 60, 25], [0, 78, 34], [-20, 92, 22], [24, 90, 22]]],
        [blossom.mid, [[-37, 67, 20], [30, 66, 20], [-6, 84, 27], [-22, 97, 17], [19, 96, 17], [48, 60, 11]]],
        [blossom.lit, [[-41, 73, 12], [-14, 92, 15], [12, 99, 11], [25, 72, 10], [-26, 103, 8]]],
    ] as const) for (const [along, up, reach] of puffs) disc(context, tone, x + along, y - up, reach, reach * 0.86);
    const random = luckAt(x, y);
    for (let fallen = 0; fallen < 20; fallen++) disc(context, blossom.lit, x + between(random, -58, 58), y + between(random, -9, 18), 2.8, 1.9);
};

const flowerField = (context: Paint) => {
    const random = luckAt(230, 500);
    for (const [row, tone] of [petal.mid, candle, "#6d5e7f", "#83663c", petal.lit].entries()) {
        const [left, right] = [128 + row * 11, 326 + row * 7];
        const topAt = (x: number) => 458 + row * 20 + Math.sin(((x - left) / (right - left)) * Math.PI) * 7 + (x - left) * 0.05;
        line(context, leaf.deep, 13, [[left, topAt(left) + 2], [(left + right) / 2, topAt((left + right) / 2) + 6], [right, topAt(right) + 2]]);
        for (let x = left; x <= right; x += 9) {
            const y = topAt(x) - between(random, 0, 5);
            disc(context, leaf.mid, x + 4, y + 4, 4, 3.6);
            shape(context, tone, [[x - 4, y - 6.5], [x - 1.4, y - 3.6], [x, y - 7.5], [x + 1.4, y - 3.6], [x + 4, y - 6.5], [x + 3.4, y + 2.5], [x - 3.4, y + 2.5]], 2.4);
        }
    }
};

const orchard = [[958, 756, 1.05], [909, 776, 0.95], [1009, 806, 0.9], [925, 827, 0.85], [968, 834, 0.9]];

const swaying = (context: Paint, now: number, stir: Stir, x: number, y: number, wide: number, tall: number, paint: (still: Paint) => void) => {
    const gust = gustAt(now, x);
    context.save();
    context.translate(x, y);
    context.transform(1, 0, -Math.sin(now / 1100 + x) * 0.014 - gust * (0.07 + Math.sin(now / 170 + x) * 0.02) - stir.lean(x, y), 1, 0, 0);
    drawStill(context, `cloudCastle tree ${x} ${y}`, [0, 0, wide, tall, tall / 2 - 26], (still) => {
        still.translate(-x, -y);
        paint(still);
    });
    context.restore();
};

const apple = (context: Paint, x: number, y: number, size: number, since: number) => {
    if (since > 3000) return;
    const [fallen, rolled] = [Math.min(1, since / 400) ** 2, clamp((since - 400) / 1000, 0, 1)];
    disc(context, alpha("#ff5c5c", Math.min(1, (3000 - since) / 500)), x + (16 + ease(rolled) * 15) * size, y - 34 * size * (1 - fallen) - Math.abs(Math.sin(rolled * 9)) * 10 * (1 - rolled) + 5, 4.4 * size);
};

const rainCloud = (context: Paint, now: number) => {
    const [x, y] = [240 + Math.sin(now / 8200) * 56, 440 + Math.sin(now / 1500) * 2];
    for (let drop = 0; drop < 9; drop++) {
        const [left, fallen] = [x - 26 + drop * 6.6, (now / 800 + drop * 0.37) % 1];
        line(context, alpha("#4fb4ff", Math.min(1, (1 - fallen) * 3)), 3.2, [[left, y + 12 + fallen * 58], [left, y + 21 + fallen * 58]]);
    }
    drawStill(context, "cloudCastle rain", [x, y, 110, 70], (still) => {
        heap(still, 0, 6, 0.46, 0, ["#9fc6e8", "#d3eafb", "#ffffff"]);
        for (const side of [-1, 1]) {
            disc(still, "#4c4a5e", side * 8, 3, 2, 2.6);
            disc(still, "#ffb3c7", side * 14, 8, 3.4, 2);
        }
        line(still, "#4c4a5e", 2, [[-4, 7], [0, 11], [4, 7]]);
    });
};

const pig = (context: Paint, now: number, joy: number) => {
    const swung = now / 3600;
    const heading = Math.cos(swung) * 4;
    const wing = (tone: string, along: number) => {
        const beat = Math.sin(now / 58);
        shape(context, tone, [[along + 5, -8], [along - 5, -20 - beat * 14], [along - 20, -20 - beat * 17], [along - 19, -11 - beat * 8], [along - 6, -5]], 5);
    };
    context.save();
    context.translate(606 + Math.sin(swung) * 74, 664 + Math.sin(swung * 2) * 20 + Math.cos(now / 58) * 1.6);
    context.scale(Math.sign(heading) * Math.min(1, Math.max(0.3, Math.abs(heading))), 1);
    context.rotate(-joy * Math.PI * 4 - Math.cos(swung * 2) * 0.12);
    wing("#d5e6f5", 3);
    drawStill(context, "cloudCastle pig", [2, 0, 90, 80], (still) => {
        still.translate(-2, 0);
        line(still, "#f07fa4", 3, [[-22, -1], [-33, -3], [-33, -13], [-25, -10]]);
        for (const [leg, tone] of [[-9, "#e8749a"], [13, "#e8749a"], [-16, "#f48fb0"], [6, "#f48fb0"]] as const) block(still, tone, leg - 3.5, 10, 7, 13, 3);
        disc(still, "#ffa3c0", 0, 2, 27, 19);
        disc(still, "#ffc0d4", 3, 9, 19, 10);
        disc(still, "rgba(255, 255, 255, 0.35)", -7, -9, 12, 5, -0.2);
        shape(still, "#f07fa4", [[13, -13], [13, -28], [23, -17]], 4);
        disc(still, "#ffa3c0", 22, -5, 14, 13);
        shape(still, "#f07fa4", [[21, -15], [28, -28], [32, -13]], 4);
        disc(still, "#ffd2e0", 34, -2, 6, 7);
        for (const hole of [32.4, 36]) disc(still, "#c9527c", hole, -2.5, 1.2, 2);
        for (const eye of [21, 29]) disc(still, "#3a2c34", eye, -7, 1.7, 2.4);
        disc(still, "#ff7fa6", 19, -0.5, 3.4, 2.2);
        line(still, "#7b4a2b", 3, [[9, -12], [18, -16], [34, -13]]);
        for (const lens of [20, 29]) {
            disc(still, "#7b4a2b", lens, -15, 5.4);
            disc(still, "#bfeaff", lens, -15, 3.6);
        }
    });
    wing("#ffffff", -4);
    context.restore();
};

const sails = (context: Paint, now: number) => {
    context.save();
    context.translate(200, 286);
    context.rotate(now / 1900 - Math.cos(now / 3700) * 0.5);
    drawStill(context, "cloudCastle sails", [0, 0, 160, 160], (still) => {
        for (let sail = 0; sail < 4; sail++) {
            still.rotate(Math.PI / 2);
            block(still, "#ffffff", 1, -72, 17, 54, 3);
            for (let slat = 0; slat < 6; slat++) line(still, bark.lit, 1.6, [[2, -66 + slat * 9], [17, -66 + slat * 9]]);
            line(still, bark.mid, 4.5, [[0, 0], [0, -74]]);
        }
        disc(still, bark.dark, 0, 0, 7.5);
        disc(still, "#ffcb52", 0, 0, 4);
    });
    context.restore();
};

const falls = (context: Paint, now: number) => {
    for (let streak = 0; streak < 9; streak++) {
        const fallen = (now * 0.17 + streak * 89) % 280;
        for (const [top, end] of [[676, 790], [852, 940]]) {
            const [from, to] = [Math.max(top, 660 + fallen), Math.min(end, 690 + fallen)];
            if (to > from) line(context, alpha("#ffffff", 0.6 * Math.sin((Math.PI * fallen) / 280)), 3, [[1295 + ((streak * 13) % 31), from], [1295 + ((streak * 13) % 31), to]]);
        }
    }
    for (let foam = 0; foam < 5; foam++) disc(context, "#ffffff", 1293 + foam * 8.5, 676 + Math.sin(now / 260 + foam * 2) * 1.6, 5.5, 4);
    for (let puff = 0; puff < 5; puff++) {
        const risen = (now / 4200 + puff / 5) % 1;
        disc(context, alpha("#ffffff", 0.5 * Math.sin(Math.PI * risen)), 1310 + Math.sin(puff * 2.4) * 34 * (0.5 + risen), 942 - risen * 26, 14 + risen * 16, 11 + risen * 11);
    }
};

const swan = (context: Paint, side: 1 | -1, now: number) => {
    const swum = now / 3100;
    const heading = Math.cos(swum) * -8 * side;
    const [left, top] = [1338 + side * (49 - Math.sin(swum) * 17), 446 - Math.cos(swum * 0.5 + side) * 9];
    disc(context, "rgba(255, 255, 255, 0.4)", left, top + 3, 25, 7);
    context.save();
    context.translate(left, top);
    context.scale(Math.sign(heading) * Math.min(1, Math.max(0.3, Math.abs(heading))), 1);
    drawStill(context, "cloudCastle swan", [0, 0, 70, 70, 20], (still) => {
        shape(still, "#e3ebf3", [[-22, -15], [-6, -12], [2, 2], [-14, 2]], 6);
        disc(still, "#ffffff", 0, -5, 17, 9);
        line(still, "#ffffff", 6.5, [[11, -8], [23, -16], [10, -25], [18, -32]]);
        disc(still, "#ffffff", 18, -32, 5.5, 5);
        shape(still, "#ff9d3c", [[21, -35], [31, -30], [21, -29]], 2);
        disc(still, "#33384a", 19, -33.5, 1.2);
        disc(still, "#e3ebf3", -4, -7, 11, 5.5, -0.25);
        disc(still, "#ffffff", -5, -9, 10, 4.5, -0.25);
    });
    context.restore();
};

const scales = { deep: "#4f9d86", mid: "#6cc5a5", lit: "#93dfc0", horn: "#eebf62", wing: "#ffad8a", spike: "#ff9a7d", ink: "#2d5a50" };
const dragon = (context: Paint, now: number, joy: number) => {
    const sneeze = joy > 0 ? (1 - joy) * 3000 : now % 23000;
    const breath = Math.sin(now / 1100) + 3 * Math.sin(clamp(sneeze / 900, 0, 1) * Math.PI) ** 3;
    context.save();
    context.translate(1748, 386);
    context.scale(1 + breath * 0.008, 1 + breath * 0.022);
    drawStill(context, "cloudCastle dragon", [0, 0, 200, 130, 40], (still) => {
        const coil = (wide: number, corners: readonly Spot[], cap: CanvasLineCap) => {
            for (const [tone, share, up] of [[scales.deep, 1, 0], [scales.mid, 0.84, 1.5], [scales.lit, 0.24, wide * 0.25]] as const) line(still, tone, wide * share, corners.map(([x, y]): Spot => [x, y - up]), cap);
        };
        const round = (wide: number, y: number, reach: number) => coil(wide, [[-28, y - 13], [-reach, y - 16], [-reach, y + 7], [-20, y + 11], [0, y + 12], [20, y + 11], [reach, y + 7], [reach, y - 16], [28, y - 13]], "butt");
        shape(still, scales.wing, [[22, -40], [36, -84], [46, -66], [62, -70], [58, -54], [74, -50], [52, -32], [36, -28]], 7);
        for (const corner of [[36, -82], [61, -69], [72, -50]] as const) line(still, scales.spike, 2.6, [[24, -38], corner]);
        coil(9, [[-34, 0], [-52, 14], [-72, 8], [-78, -10]], "round");
        shape(still, scales.spike, [[-88, -10], [-79, -28], [-69, -11], [-78, -5]], 4);
        for (const [x, y] of [[8, -5], [20, -6]]) shape(still, scales.spike, [[x - 6, y + 3], [x + 2, y - 10], [x + 6, y + 3]], 3);
        round(25, -6, 48);
        for (const [x, y] of [[8, -34], [19, -35]]) shape(still, scales.spike, [[x - 6, y + 3], [x + 2, y - 10], [x + 6, y + 3]], 3);
        round(21, -35, 45);
        shape(still, scales.horn, [[-13, -50], [2, -72], [0, -46]], 3);
        shape(still, scales.horn, [[-24, -52], [-13, -74], [-12, -48]], 3);
        still.translate(-6, 7);
        still.scale(1.2, 1.2);
        disc(still, scales.deep, -14, -39, 17, 13);
        disc(still, scales.mid, -14.5, -40.5, 16, 12);
        disc(still, scales.deep, -31, -33, 12, 8.5);
        disc(still, scales.mid, -31, -34.5, 11.5, 7.5);
        disc(still, scales.lit, -14, -46, 9, 4);
        shape(still, scales.spike, [[-2, -44], [12, -46], [2, -34]], 4);
        line(still, scales.ink, 2.2, [[-23, -42], [-18, -37.5], [-12, -41]]);
        disc(still, scales.ink, -38, -36, 1.6, 1.3);
        disc(still, "#ff9fb4", -18, -34, 3.6, 2.4);
    });
    if (sneeze > 260 && sneeze < 2700) {
        disc(context, scales.mid, -28, -40, 8.4, 6.6);
        disc(context, "#ffffff", -28, -40, 6, sneeze % 1500 > 1380 ? 1 : 6);
        disc(context, scales.ink, -30, -40, 3, sneeze % 1500 > 1380 ? 0.6 : 3.8);
    }
    context.restore();
    const burst = clamp((sneeze - 620) / 1100, 0, 1);
    if (joy > 0) for (let heart = 0; heart < 6; heart++) {
        const flown = clamp(burst * 1.8 - heart * 0.16, 0, 1);
        if (flown > 0 && flown < 1) drawIcon(context, "heart", 1688 - ease(flown) * (58 + (heart % 3) * 12), 350 - flown * (heart % 2 ? 34 : 10), 9 + flown * 9, alpha("#ff7f9f", Math.min(1, (1 - flown) * 2)));
    }
    else if (burst > 0 && burst < 1) for (const [tone, share] of [["#ff7a4a", 1], ["#ffb43d", 0.72], ["#fff3c4", 0.42]] as const) {
        const reach = 82 * share * Math.min(1, burst * 5, (1 - burst) * 3) * (0.9 + Math.sin(now / 37 + share * 5) * 0.1);
        shape(context, tone, [[1694, 350], [1694 - reach * 0.62, 352 - reach * 0.24], [1694 - reach, 353 + Math.sin(now / 53) * 5], [1694 - reach * 0.62, 354 + reach * 0.24], [1694, 356]], 9 * share);
    }
    for (let puff = 0; puff < 3; puff++) {
        const risen = (now / 6900 + puff / 3) % 1;
        disc(context, alpha("#ffffff", 0.75 * Math.sin(Math.PI * risen) ** 0.7), 1692 - risen * 16 + Math.sin(risen * 6) * 5, 346 - risen * 62, 3 + risen * 9, 3 + risen * 7.5);
    }
};

const pennant = (context: Paint, x: number, y: number, now: number, tone: string) => {
    const wave = (along: number) => Math.sin(now / 210 - along * 0.16 + x) * (1.5 + along * 0.09);
    line(context, "#f4f1ff", 2.6, [[x, y], [x, y - 28]]);
    shape(context, tone, [[x, y - 28], [x + 15, y - 26 + wave(15)], [x + 32, y - 20 + wave(32)], [x + 15, y - 14 + wave(15)], [x, y - 11]], 5);
};

const balloon = (context: Paint, x: number, y: number, now: number) => {
    drawStill(context, "cloudCastle balloon", [x, y, 130, 190, 20], (still) => {
        for (const side of [-1, 1]) line(still, "#a98f74", 2, [[side * 25, 14], [side * 13, 52]]);
        disc(still, "#e88f9b", 0, -28, 50, 50);
        shape(still, "#e88f9b", [[-46, -14], [46, -14], [15, 34], [-15, 34]], 12);
        for (const [tone, wide] of [["#fff1d6", 34], ["#8fcdf0", 19], ["#fff1d6", 7]] as const) {
            disc(still, tone, 0, -28, wide, 50);
            shape(still, tone, [[-wide * 0.93, -14], [wide * 0.93, -14], [wide * 0.3, 34], [-wide * 0.3, 34]], wide * 0.3);
        }
        disc(still, "rgba(255, 255, 255, 0.35)", -22, -50, 12, 17, 0.5);
        block(still, "#c98f55", -15, 31, 30, 6, 3);
        block(still, "#b87f49", -13, 50, 26, 20, 6);
        block(still, "#d9a56b", -14, 49, 28, 6, 3);
        for (const side of [-17, 15]) disc(still, "#e2c49a", side, 60, 4, 6);
    });
    const burning = Math.max(0, Math.sin(now / 2900 + 1.2)) ** 3;
    if (burning > 0.05) drawGlow(context, x, y + 38, 26 * burning, "#ffc04d");
};

const kite = (context: Paint, now: number, each: number, [tone, light]: readonly [string, string]) => {
    const swing = now / 2300 + each * 2.2;
    const [x, y] = [[728, 340], [680, 478]][each].map((home, axis) => home + (axis ? Math.sin(swing * 2) * 10 - gustAt(now, home) * 18 : Math.sin(swing) * 20));
    const [holdX, holdY] = [[623, 380], [598, 418]][each];
    line(context, "rgba(255, 255, 255, 0.75)", 1.6, [[holdX, holdY], [(holdX + x) / 2, (holdY + y) / 2 + 16], [x, y + 4]]);
    const tilt = 0.32 + Math.cos(swing) * 0.16;
    const tail = (step: number): Spot => [x - Math.sin(tilt) * 27 + step * 9, y + Math.cos(tilt) * 27 + step * 8 + Math.sin(now / 240 - step * 0.9 + each) * step * 1.8];
    line(context, light, 2.4, [0, 1, 2, 3, 4, 5].map(tail));
    for (const step of [2, 4]) disc(context, tone, ...tail(step), 4.6, 3.2, 0.6);
    context.save();
    context.translate(x, y);
    context.rotate(tilt);
    drawStill(context, `cloudCastle kite ${each}`, [0, 0, 70, 80], (still) => {
        shape(still, tone, [[0, -30], [21, -6], [0, 29], [-21, -6]], 4);
        shape(still, light, [[0, -28], [19, -6], [0, -6]], 3);
        shape(still, light, [[0, 27], [-19, -5], [0, -5]], 3);
    });
    context.restore();
};

const airship = (context: Paint, x: number, y: number, now: number) => {
    const [wide, tone] = [Math.abs(Math.sin(now / 90)) * 13, "#fff1d6"];
    line(context, "#c9a679", 2, [[x + 34, y + 20], [x + 58, y + 44], [150, 906]]);
    disc(context, "rgba(255, 255, 255, 0.55)", x - 47, y + 23, 3, 3 + wide);
    drawStill(context, "cloudCastle airship", [x, y, 130, 140], (still) => {
        for (const side of [-26, -8, 10, 28]) line(still, "#a98f74", 2, [[side, -14], [side * 0.8, 20]]);
        disc(still, "#7fb9e6", 0, -32, 50, 25);
        disc(still, tone, 0, -32, 30, 25);
        disc(still, "#7fb9e6", 0, -32, 12, 25);
        disc(still, "rgba(255, 255, 255, 0.4)", -8, -45, 26, 6);
        shape(still, "#ff9fb4", [[-42, -38], [-62, -54], [-55, -33], [-62, -12], [-42, -28]], 6);
        shape(still, "#9a6a41", [[-38, 16], [40, 16], [30, 36], [-26, 36]], 10);
        line(still, "#d9a56b", 5, [[-38, 17], [42, 17]]);
        line(still, "#d9a56b", 4, [[-34, 23], [-47, 23]]);
        for (const port of [-18, 0, 18]) disc(still, "#ffe7a8", port, 26, 3.6);
    });
};

const doves = (context: Paint, now: number) => {
    const flap = (x: number, y: number, size: number, beat: number) => {
        const lift = Math.sin(beat) * 6 * size;
        for (const side of [-1, 1]) line(context, "#ffffff", 3.4 * size, [[x, y], [x + side * 7 * size, y - 3 * size - lift * 0.7], [x + side * 14 * size, y + size - lift]]);
        disc(context, "#ffffff", x, y + size, 4.4 * size, 2.8 * size);
    };
    for (const [turn, pace] of [[0, 2700], [2.4, 3100]]) {
        const angle = now / pace + turn;
        const x = Math.cos(angle) * 92;
        if (Math.sin(angle) > 0 || Math.abs(x) > 34) flap(1748 + x, 214 + Math.sin(angle) * 22 + turn * 6, 0.9 + Math.sin(angle) * 0.15, now / 130 + turn);
    }
    const crossing = (now / 1000) % 46;
    if (crossing < 18) for (const [behind, up] of [[0, 0], [30, -13], [32, 15], [62, -24], [66, 27]]) flap(-120 + crossing * 124 - behind, 118 + up + Math.sin(crossing + behind) * 5, 0.8, now / 150 + behind);
};

const butterfly = (context: Paint, now: number, each: number) => {
    const [pace, tone] = [1700 + each * 420, ["#ffffff", "#ffd36b", "#c7b2ff"][each]];
    const [x, y] = [236 + each * 34 + Math.sin(now / pace + each * 2) * 66, 478 + each * 14 + Math.sin(now / (pace * 0.43) + each) * 17];
    const open = 2 + Math.abs(Math.sin(now / 95 + each)) * 5;
    for (const side of [-1, 1]) {
        disc(context, tone, x + side * open * 0.8, y - 2.5, open, 5, side * 0.5);
        disc(context, tone, x + side * open * 0.6, y + 3, open * 0.75, 3.6, side * -0.4);
    }
    line(context, "#4c4a5e", 1.8, [[x, y - 4], [x, y + 4]]);
};

const sheep = (context: Paint, x: number, y: number, size: number, now: number, joy: number) => {
    const down = joy > 0 ? 0 : clamp(Math.sin(now / 1900 + x) * 3, 0, 1);
    context.save();
    context.translate(x, y - Math.abs(Math.sin(now / 150 + x)) * joy * 15);
    context.scale(size, size);
    drawStill(context, "cloudCastle sheep", [0, 0, 60, 60, 16], (still) => {
        shade(still, 0, 0, 21, 6, 0, 0.3);
        for (const leg of [-9, -4, 5, 10]) line(still, "#6d6274", 3.4, [[leg, -9], [leg, -1]]);
        for (const [tone, up] of [["#d5e0ee", 0], ["#ffffff", 2]] as const) for (const [along, high, reach] of [[-12, 14, 7.5], [-5, 20, 8.5], [5, 20, 8.5], [12, 14, 7], [0, 12, 11]]) disc(still, tone, along, -high - up, reach, reach * 0.9);
    });
    const [headX, headY] = [16 + down * 3, -21 + down * 14];
    disc(context, "#6d6274", headX - 5, headY - 1, 4, 2.2, 0.5);
    disc(context, "#7d7186", headX, headY, 5.6, 6.6, -0.35);
    disc(context, "#ffffff", headX - 1.5, headY - 5.5, 4.6, 3.4);
    disc(context, "#2f2a3a", headX + 1.6, headY - 0.6, 1, 1.3);
    context.restore();
};

const rabbit = (context: Paint, x: number, y: number, now: number, joy: number) => {
    const hopping = joy > 0 ? now / 330 : clamp((now % 5200) / 900, 0, 1) * 2;
    const up = Math.abs(Math.sin(Math.PI * hopping));
    shade(context, x, y, 13 - up * 3, 4.5, 0, 0.3);
    context.save();
    context.translate(x, y - up * 13);
    context.scale(1 - up * 0.06, 1 + up * 0.12);
    drawStill(context, "cloudCastle rabbit", [0, 0, 40, 50, 14], (still) => {
        for (const [ear, tilt] of [[4, -0.12], [9, 0.22]]) {
            disc(still, "#ffffff", ear, -27, 2.8, 8, tilt);
            disc(still, "#ffc2d2", ear, -26, 1.3, 5.4, tilt);
        }
        disc(still, "#e9ddd6", -10, -7, 4, 4);
        disc(still, "#ffffff", -1, -7, 10, 7.6);
        disc(still, "#ffffff", 7, -15, 6.6, 6);
        disc(still, "#e9ddd6", -4, -3, 5, 3);
        disc(still, "#3a3346", 8.6, -16, 1.1, 1.4);
        disc(still, "#ff9fb4", 13, -14.4, 1.3, 1.1);
    });
    context.restore();
};

const petalOf = (context: Paint, now: number, each: number) => {
    const flown = (now / (8200 + each * 700) + each * 0.37) % 1;
    disc(context, alpha("#ffc2d2", Math.min(1, flown * 6, (1 - flown) * 3)), 1530 + each * 11 + flown * (190 + each * 16) + Math.sin(now / 700 + each) * 12, 806 + ((each * 23) % 40) + flown * flown * 190, 4.4, 2.6 + Math.sin(now / 260 + each) * 1.4, Math.sin(now / 500 + each));
};

const picket = (context: Paint, corners: readonly Spot[]) => {
    for (let corner = 1; corner < corners.length; corner++) {
        const [from, to] = [corners[corner - 1], corners[corner]];
        for (const up of [5, 11]) line(context, wall.soft, 2.4, [[from[0], from[1] - up], [to[0], to[1] - up]]);
        const posts = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 11);
        for (let post = 0; post < posts; post++) block(context, wall.lit, from[0] + ((to[0] - from[0]) * post) / posts - 2.4, from[1] + ((to[1] - from[1]) * post) / posts - 16, 4.8, 17, 2.4);
    }
};

const starShower = (context: Paint, now: number, age: number) =>
    fading(context, age, 5600, () => {
        flood(context, "rgba(44, 34, 140, 0.18)");
        for (let star = 0; star < 40; star++) glint(context, "#ffffff", (star * 397.3) % boardWidth, 80 + ((star * 211.7) % 900), 9 * Math.max(0, Math.sin(now / 330 + star * 1.7)) ** 3);
        for (let star = 0; star < 20; star++) {
            const flown = (age - star * 200) / 1300;
            if (flown <= 0 || flown >= 1) continue;
            const [x, y] = [420 + ((star * 463) % 1660) - flown * 760, 40 + ((star * 97) % 300) + flown * 520];
            for (const [far, wide, strength] of [[210, 6, 0.35], [140, 11, 0.45], [70, 16, 0.7]]) line(context, alpha("#ffe07a", strength), wide, [[x, y], [x + far * 0.82, y - far * 0.57]]);
            drawGlow(context, x, y, 70, "#fff0a8");
            context.save();
            context.translate(x, y);
            context.rotate(flown * -5);
            drawStill(context, "cloudCastle star", [0, 0, 74, 74], (still) => {
                drawIcon(still, "star", 0, 0, 34, "#ffffff");
                drawIcon(still, "star", 0, 0, 27, "#ffc933");
            });
            context.restore();
        }
    });

const heartBalloons = (context: Paint, now: number, age: number) =>
    fading(context, age, 7600, (share) => {
        for (let each = 0; each < 26; each++) {
            const x = ((each * 331.7) % boardWidth) + Math.sin(now / 1300 + each) * 22;
            const y = boardHeight + 90 - ((share * 1.5 + ((each * 0.37) % 1)) % 1.3) * (boardHeight + 220);
            const tone = ["#ff7f9f", "#ff9fb4", "#ffb48a", "#ff6f8a"][each % 4];
            line(context, "rgba(255, 255, 255, 0.8)", 2, [[x, y + 26], [x + Math.sin(now / 400 + each) * 6, y + 48], [x, y + 72]]);
            drawStill(context, `cloudCastle heart ${tone}`, [x, y, 84, 84], (still) => {
                drawIcon(still, "heart", 0, 0, 36, tone);
                disc(still, "rgba(255, 255, 255, 0.55)", -14, -11, 7, 4.6, -0.7);
            });
        }
    });

const guards = (context: Paint, now: number, stir: Stir) => {
    const age = now % 13000;
    for (const [index, [x, y, coat]] of ([[1650, 657, "#d9485f"], [1686, 653, "#4f86d9"]] as const).entries()) {
        const joy = stir.joy(x, y);
        const nods = index && !joy && age < 8600 ? ease(clamp((age - 2600) / 4200, 0, 1)) : 0;
        const pokes = index || joy ? 0 : Math.sin(Math.PI * clamp((age - 8200) / 700, 0, 1));
        context.save();
        context.translate(x, y);
        context.rotate(nods * 0.5);
        folk(context, 0, 0, coat, "#ffcb3d", now, Math.max(joy, index && age > 8600 && age < 9500 ? 0.7 : 0));
        context.rotate(pokes * 1.1);
        line(context, "#b98554", 2.6, [[10, 0], [10, -40]]);
        shape(context, "#eef3ff", [[6, -40], [10, -52], [14, -40]], 1);
        context.restore();
        if (nods > 0.6) snore(context, x + 24, y - 34, now);
    }
};

const lamppost = (context: Paint, x: number, y: number) => {
    const kind = x % 3;
    shadow(context, x, y, 7);
    if (kind === 1) {
        block(context, wall.deep, x - 2, y - 44, 4, 44, 1);
        block(context, wall.deep, x - 7, y - 45, 14, 4, 2);
        disc(context, wall.deep, x, y - 54, 10);
        return disc(context, candle, x, y - 54, 7.5);
    }
    const [lampX, lampY] = kind ? [x + 11, y + 3] : [x, y];
    if (kind) line(context, wall.deep, 4, [[x, y - 2], [x, y - 58], [x + 5, y - 66], [x + 11, y - 60]]);
    else block(context, wall.deep, x - 2, y - 40, 4, 40, 1);
    block(context, wall.deep, lampX - 7, lampY - 57, 14, 18, 5);
    block(context, candle, lampX - 4.5, lampY - 54, 9, 12, 3);
    shape(context, wall.deep, [[lampX - 9, lampY - 55], [lampX, lampY - 65], [lampX + 9, lampY - 55]], 3);
};

export default {
    id: "cloudCastle",
    title: "Cloud Castle",
    song: "breeze",
    trick: rainbow,
    events: [
        { kind: "gems", name: "Star Shower", soon: "Shooting stars bring 2 more gems next round", log: "The Shooting Stars Brought Gems", paint: starShower },
        { kind: "care", name: "Balloon Day", soon: "Heart balloons give everyone all their hearts and a shield next round", log: "The Heart Balloons Healed Everyone", paint: heartBalloons },
    ],
    spacing: 120,
    junctions,
    trails,
    fills: [
        ["mill", [481, 246], "bluff", [517, 400], "stile", [364, 353]],
        ["lilies", [851, 717], "reeds", [1049, 731], "falls", [1018, 871], [881, 866]],
        ["gate", [1131, 458], "terrace", [1205, 278], [1339, 234], "tower", [1498, 327], [1533, 465], "rose", [1429, 592], [1286, 590]],
    ],
    scraps: [
        [[361, 233], [240, 318], [168, 396], [205, 476], [330, 492], [414, 463]],
        [[201, 902], [226, 852], [330, 812], [420, 823], [312, 900]],
        [[1536, 574], [1524, 452], [1620, 424], [1756, 430], [1812, 500], [1796, 570], [1700, 604], [1600, 598]],
        [[1482, 808], [1556, 852], [1590, 878], [1520, 886]],
    ],
    start: "berth",
    lane,
    lair: "tower",
    portals: [],
    die: [800, 510],
    homes: {
        gift: [[363, 353], [860, 703], [1300, 600], [1137, 470], [600, 812], [1370, 811]],
        lucky: [[482, 250], [1541, 474], [1020, 850]],
        again: [[1205, 292], [1060, 700], [418, 640], [1250, 805]],
        heal: [[511, 400], [900, 850], [1430, 602]],
    },
    birds: ["#ffffff", "#ffffff", "#ffe1ec"],
    sheds: "#c4f2a0",
    ground: {
        open: "#4d6d81",
        bands: [
            { colour: earth.dark, width: 140, drop: 34 },
            { colour: earth.warm, width: shoreWidth, drop: 22 },
            { colour: grass.side, width: shoreWidth, drop: 9 },
            { colour: grass.rim, width: shoreWidth },
            { colour: grass.top, width: landWidth + 16 },
        ],
        patch: "#617f4d",
        tuft: grass.rim,
        speck: "rgba(0, 0, 0, 0)",
        trail: sand.lit,
    },
    grow: { most: 40, tree: greenery, stone: (context, x, y, size) => rocks(context, x, y, size * 0.9, wall.deep, wall.shade) },
    bridge: (context, from, to) => {
        if (from.x === junctions.bluff[0]) return;
        (from.x === junctions.dock[0] ? cloudBridge : ropeBridge)(context, from, to);
    },
    lamps: [
        ...([[1680, 474], [1712, 474], [1744, 474], [1776, 474], [1680, 518], [1776, 518], [1748, 287], [1670, 369], [1812, 397], [1612, 530], [1844, 530], [260, 814], [284, 814], [200, 327]] as const).map(([x, y]) => [x, y, 44] as const),
        ...([[1478, 452], [1190, 372], [1240, 497], [1488, 874], [166, 814]] as const).map(([x, y]) => [x, y, 80] as const),
        [1280, 330, 80],
        [1728, 570, 70],
    ],
    under: (context) => {
        flood(context, fadeDown(context, 0, boardHeight, "#325977", "#4d6d81", "#6e8089", "#858c8e"));
        drawGlow(context, 1860, 700, 760, "#7fc4ee");
        for (const [x, y, size] of [[664, 604, 1.1], [1596, 190, 0.95]]) farIsland(context, x, y, size);
        for (const [kind, [x, y, size]] of [[60, 1040, 1.3], [300, 1082, 1.2], [590, 1062, 1.5], [905, 1090, 1.3], [1190, 1066, 1.45]].entries()) heap(context, x, y, size, kind);
        for (const [kind, [x, y, size]] of [[1840, 1030, 1.6], [1660, 1070, 1.5], [1470, 1080, 1.4], [1850, 790, 0.7]].entries()) heap(context, x, y, size, kind, sunned);
        for (const [kind, [x, y, size]] of [[905, 430, 0.8], [90, 640, 0.9], [1000, 120, 0.5], [120, 130, 0.6], [560, 700, 0.55]].entries()) heap(context, x, y, size, kind);
        crag(context, [[112, 470], [166, 544], [338, 570], [442, 536], [518, 491], [598, 420], [640, 360]], 180);
        crag(context, [[140, 945], [175, 976], [327, 977], [447, 900], [478, 868]], 150);
        crag(context, [[722, 860], [806, 916], [882, 940], [950, 947], [1086, 927], [1162, 893], [1182, 868]], 150);
        crag(context, [[1058, 470], [1115, 614], [1151, 642], [1407, 669], [1531, 655], [1587, 675], [1715, 681], [1847, 629], [1872, 580]], 220);
        crag(context, [[1420, 860], [1456, 931], [1528, 964], [1616, 952], [1652, 920]], 120);
        for (const [kind, [x, y]] of rests.entries()) heap(context, x, y, 0.42, kind);
    },
    detail: (context) => {
        const grown = (share: number, down = 0): Spot[] => lake.map(([x, y]) => [1340 + (x - 1340) * share, 440 + (y - 440) * share + down]);
        line(context, sand.edge, 66, banks);
        pool(context, sand.edge, grown(1.2, 5));
        line(context, sand.lit, 58, banks);
        pool(context, sand.lit, grown(1.16));
        for (const [tone, rim] of [[sand.edge, 8], [sand.lit, 0]] as const) {
            for (const each of roads) line(context, tone, 38 + rim, each);
            line(context, tone, 23 + rim, [[1728, 606], [1700, 640], [1620, 646], [1560, 596]]);
            line(context, tone, 17 + rim, [[231, 838], [233, 862], [250, 888]]);
        }
        castShadows(context, 0);
        for (const [tone, wide, share, down] of [[water.deep, 44, 1, 0], [water.mid, 32, 0.93, 6]] as const) {
            line(context, tone, wide, stream);
            pool(context, tone, grown(share, down));
        }
        pool(context, water.lit, [[1262, 470], [1330, 486], [1408, 470], [1424, 440], [1398, 462], [1330, 472], [1276, 456]]);
        wash(context, [water.deep, water.deep, alpha(water.deep, 0)], 1288, 678, 44, 262);
        wash(context, [water.mid, water.lit, alpha(water.lit, 0)], 1294, 678, 32, 270);
        heap(context, 1312, 972, 0.62, 1);
        castShadows(context);
        for (const [x, y, wide] of [[1290, 412, 13], [1312, 404, 9], [1404, 410, 12], [1420, 426, 8], [1284, 474, 10]]) {
            disc(context, leaf.mid, x, y, wide, wide * 0.55);
            disc(context, leaf.lit, x - 2, y - 1.5, wide * 0.7, wide * 0.36);
        }
        for (const [x, y] of [[1290, 407], [1405, 405]]) for (const [along, up] of [[-3, 0], [3, 0], [0, 3]]) disc(context, petal.lit, x + along, y - up, 3.4, 2.8);
        block(context, wall.shade, 1316, 572, 82, 50, 10);
        block(context, wall.soft, 1316, 566, 82, 46, 10);
        for (const y of [566, 612]) {
            line(context, wall.shade, 10, [[1314, y + 3], [1357, y - 5], [1400, y + 3]]);
            line(context, wall.lit, 8, [[1314, y], [1357, y - 8], [1400, y]]);
        }
        flowerField(context);
        for (const [top, left] of [[786, 322], [808, 326]]) {
            block(context, earth.warm, left, top, 58, 15, 7);
            for (let plant = 0; plant < 5; plant++) {
                disc(context, leaf.mid, left + 7 + plant * 11, top + 5, 5.6, 4.8);
                disc(context, top > 800 ? leaf.lit : petal.mid, left + 6 + plant * 11, top + 3, 3, 2.6);
            }
        }
        shape(context, petal.lit, [[428, 344], [466, 334], [490, 353], [450, 366]], 4);
        for (const share of [0.33, 0.67]) {
            line(context, petal.deep, 3, [[428 + 38 * share, 344 - 10 * share], [450 + 40 * share, 366 - 13 * share]], "butt");
            line(context, petal.deep, 3, [[428 + 22 * share, 344 + 22 * share], [466 + 24 * share, 334 + 19 * share]], "butt");
        }
        block(context, wood.mid, 452, 336, 20, 13, 4);
        line(context, wood.lit, 2.5, [[453, 338], [462, 325], [471, 338]]);
        picket(context, [[160, 940], [190, 958], [250, 962], [320, 958], [384, 926], [440, 892], [466, 862]]);
    },
    landmarks: [
        { x: 1728, y: 598, room: 150, paint: castle },
        { x: 200, y: 425, room: 70, paint: windmill },
        { x: 252, y: 838, room: 60, paint: cottage },
        { x: 1280, y: 361, room: 46, paint: (context, x, y) => pavilion(context, x, y, 0.8) },
        ...([[1478, 500], [1190, 420], [1240, 545], [1488, 922], [166, 862]] as const).map(([x, y]) => ({ x, y, room: 20, paint: lamppost })),
        ...([[1590, 610, 0.9], [1652, 616, 0.7], [1806, 616, 0.7], [1420, 330, 0.9], [1446, 346, 0.75]] as const).map(([x, y, size], kind) => ({ x, y, room: 16, paint: (context: Paint) => cypress(context, x, y, size, kind % 3) })),
    ],
    bare: [[800, 510, 90], [630, 340, 50], [1080, 370, 40], [1340, 440, 140], [240, 490, 116], [1357, 590, 60], [1640, 640, 60], [455, 350, 44], [423, 290, 26], [517, 318, 26], [350, 804, 44], [240, 868, 30], [955, 790, 90], [1562, 890, 60], [257, 945, 18], [1303, 296, 16], [1190, 366, 34], [1416, 275, 16], [1282, 200, 40], [1598, 930, 24]],
    toy: { land: castleIsle, life: castleLife, lamps: castleLamps, space: castleSpace, step: castleStep, berths },
    moving: (context, now, stir) => {
        for (const [x, y, reach, pace] of [[330, 390, 130, 26000], [1330, 430, 230, 34000], [960, 790, 110, 23000]]) {
            const share = (now / pace + x / 700) % 1;
            shade(context, x + (share * 2 - 1) * reach, y, 92, 38, -0.1, 0.17 * Math.sin(Math.PI * share));
        }
        for (const [kind, [y, size, pace, lead]] of [[1030, 0.8, 95000, 0.1], [1012, 0.6, 70000, 0.55], [1044, 0.95, 120000, 0.8]].entries()) drawStill(context, `cloudCastle cloud ${size}`, [((now / pace + lead) % 1) * (boardWidth + 320) - 160, y, 260 * size, 180 * size], (still) => heap(still, 0, 30 * size, size, kind, ["#a0d1f0", "#c4ebff", "#ffffff"]));
        sails(context, now);
        for (const [x, y, size] of orchard) {
            swaying(context, now, stir, x, y, 90 * size, 108, (still) => fruitTree(still, x, y, size, "#ff5c5c", freshLeaf, bark.mid));
            apple(context, x, y, size, stir.since(x, y));
        }
        swaying(context, now, stir, 1562, 900, 170, 160, (still) => blossomTree(still, 1562, 900));
        falls(context, now);
        swan(context, -1, now);
        swan(context, 1, now);
        for (const [index, [x, y]] of [[1282, 440], [1330, 420], [1380, 446], [1310, 478], [1402, 470], [1352, 398]].entries()) glint(context, "#ffffff", x, y, 8 * Math.max(0, Math.sin(now / 900 + index * 1.9)) ** 6);
        dragon(context, now, stir.joy(1690, 470));
        for (const [x, y, tone] of [[1748, 154, "#ff9fb4"], [1670, 256, "#ffd36b"], [1812, 298, "#ffd36b"], [1612, 432, "#ff9fb4"], [1844, 432, "#ff9fb4"]] as const) pennant(context, x, y, now, tone);
        balloon(context, 1764 + Math.sin(now / 7000) * 22, 850 + Math.sin(now / 2900) * 8, now);
        pig(context, now, stir.joy(606, 664));
        for (const [each, x, y, coat, hat, tones] of [[0, 614, 403, "#8a6bff", "#ffd369", ["#ff9aa2", "#ffc07a"]], [1, 589, 441, "#ff9d3c", "#4f86d9", ["#8fd3f4", "#fff3c4"]]] as const) {
            folk(context, x, y, coat, hat, now, Math.max(0.04, stir.joy(x, y)));
            kite(context, now, each, tones);
        }
        guards(context, now, stir);
        smoke(context, 283, 716, now, 0.9);
        airship(context, 70, 880 + Math.sin(now / 1400) * 4, now);
        doves(context, now);
        for (const [x, y, size] of [[1303, 197, 0.75], [1266, 210, 1]]) sheep(context, x, y, size, now, stir.joy(x, y));
        rabbit(context, 1598, 936, now, stir.joy(1598, 936));
        rainCloud(context, now);
        for (let each = 0; each < 3; each++) butterfly(context, now, each);
        for (let each = 0; each < 7; each++) petalOf(context, now, each);
    },
} satisfies BoardSpec;

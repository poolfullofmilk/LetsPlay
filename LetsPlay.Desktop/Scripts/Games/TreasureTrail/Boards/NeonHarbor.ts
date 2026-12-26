import { clamp } from "../../Geometry.ts";
import { between, pick, seeded } from "../../Random.ts";
import { block, bulbs, disc, lamp, line, luckAt, pool, shadow, shape, smoke, shade, ring, beam } from "../../Scenery.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { alpha, boardWidth, colours, drawGlow, ease, strokes, terrain, phaseOf } from "../../Theme.ts";
import { berths, harborSpace, harborStep, neonHarborIsle, neonMood } from "../../Toy/NeonHarborIsle.ts";
import { craneAt, harborLamps, harborLife, kaijuAt, routes } from "../../Toy/NeonHarborLife.ts";
import { bandWidth, landWidth, shoreWidth } from "./Board.ts";
import type { BoardSpec, Stir } from "./Board.ts";
import { fallingLeaves, folk, fromHole, mist, notes, shy, splash, spotsAlong, skyLanterns } from "./Pieces.ts";
import { monorailLine } from "./Tricks.ts";

const neon = { pink: "#ff5fae", blue: "#4fc8ff", mint: "#4fe3b0", gold: "#ffc857", violet: "#a98bff", red: "#ff6b6b" };
const dusk = { pink: "#a8386f", blue: "#2c7ba3", mint: "#2c8d6c", gold: "#a5782b", violet: "#5f4aa0", red: "#a33f43" };
const walls = ["#2a2950", "#33284f", "#243252", "#3a2b4a", "#28364a"];
const blossom = ["#c9799c", "#b5648b", "#d996b4"];
const night = "#120f26";

type Tone = keyof typeof neon;
type Icon = "bowl" | "cat" | "star" | "fish" | "heart" | "cup" | "note" | "ghost";

const signs: { x: number; y: number; icon: Icon; tone: Tone; size?: number }[] = [
    { x: 500, y: 296, icon: "fish", tone: "blue" },
    { x: 598, y: 262, icon: "ghost", tone: "violet", size: 1.2 },
    { x: 822, y: 312, icon: "note", tone: "pink" },
    { x: 1128, y: 300, icon: "star", tone: "gold", size: 1.15 },
    { x: 1196, y: 372, icon: "cup", tone: "mint" },
    { x: 1450, y: 250, icon: "heart", tone: "pink" },
    { x: 1580, y: 262, icon: "cat", tone: "gold", size: 1.2 },
    { x: 1092, y: 600, icon: "note", tone: "blue" },
    { x: 1262, y: 806, icon: "bowl", tone: "red", size: 1.25 },
    { x: 1120, y: 838, icon: "cup", tone: "mint" },
];

const icons: { [icon in Icon]: (context: Paint, tone: string, stroke: (...corners: Spot[]) => void) => void } = {
    bowl: (context, tone, stroke) => {
        shape(context, tone, [[-11, 0], [11, 0], [6, 10], [-6, 10]], 4);
        for (const side of [-5, 0, 5]) stroke([side, -4], [side + 2, -7], [side, -11]);
    },
    cat: (context, tone) => {
        disc(context, tone, 0, 2, 9, 8);
        for (const side of [-1, 1]) shape(context, tone, [[side * 9, 1], [side * 8, -11], [side * 2, -5]], 2);
        for (const side of [-3.5, 3.5]) disc(context, night, side, 1, 1.6);
    },
    star: (context, tone) => shape(context, tone, Array.from({ length: 10 }, (_, corner): Spot => [Math.sin(corner * 0.628) * (corner % 2 ? 5 : 12), -Math.cos(corner * 0.628) * (corner % 2 ? 5 : 12)]), 2),
    fish: (context, tone) => {
        disc(context, tone, -2, 0, 9, 5.5);
        shape(context, tone, [[5, 0], [13, -6], [13, 6]], 2);
        disc(context, night, -6, -1, 1.4);
    },
    heart: (context, tone) => {
        for (const side of [-4, 4]) disc(context, tone, side, -3, 5);
        shape(context, tone, [[-9, -1], [9, -1], [0, 10]], 3);
    },
    cup: (context, tone, stroke) => {
        block(context, tone, -8, -4, 14, 13, 4);
        stroke([7, -1], [11, 1], [7, 5]);
        stroke([-2, -7], [0, -9], [-2, -12]);
    },
    note: (context, tone, stroke) => {
        disc(context, tone, -5, 7, 4.4, 3.4);
        stroke([-1.4, 6], [-1.4, -10], [7, -6]);
    },
    ghost: (context, tone) => {
        shape(context, tone, [[-9, 10], [-9, -6], [0, -13], [9, -6], [9, 10], [4, 6], [0, 10], [-4, 6]], 4);
        for (const side of [-3.5, 3.5]) disc(context, night, side, -2, 2);
    },
};

const drawSign = (context: Paint, x: number, y: number, size: number, icon: Icon, tone: string) => {
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    block(context, tone, -21, -21, 42, 42, 12);
    block(context, night, -18.4, -18.4, 36.8, 36.8, 9.6);
    icons[icon](context, tone, (...corners) => line(context, tone, 2.6, corners));
    context.restore();
};

type Roof = "flat" | "tank" | "mast" | "garden" | "slope" | "dome";

type House = [x: number, foot: number, width: number, high: number, roof: Roof, shop?: Tone];

const panesOf = ([x, foot, width, high, , shop]: House): Spot[] => {
    const rows = Math.floor((high - (shop ? 34 : 14)) / 15);
    const columns = Math.floor((width - 10) / 13);
    const step = (width - 12) / columns;
    return Array.from({ length: rows * columns }, (_, pane): Spot => [x - width / 2 + 6 + (pane % columns) * step + (step - 8) / 2, foot - high + 9 + Math.floor(pane / columns) * 15]);
};

const building = (context: Paint, house: House) => {
    const [x, foot, width, high, roof, shop] = house;
    const random = luckAt(x, foot);
    const wall = pick(random, walls);
    const [left, top] = [x - width / 2, foot - high];
    shadow(context, x, foot, width * 0.55);
    if (roof === "tank") {
        for (const leg of [-10, 8]) block(context, "#1b1a33", x + leg, top - 12, 3, 14, 0);
        block(context, "#4c4468", x - 14, top - 30, 28, 20, 6);
    } else if (roof === "mast") {
        block(context, "#1b1a33", x - 1.5, top - 34, 3, 36, 0);
        for (const bar of [-26, -18]) block(context, "#1b1a33", x - 8, top + bar, 16, 2.5, 1);
        disc(context, dusk.red, x, top - 35, 3.4);
    } else if (roof === "dome") {
        disc(context, "#3e5878", x, top + 2, width * 0.36, 17);
        block(context, dusk.gold, x - 1.5, top - 24, 3, 10, 1);
    } else if (roof === "slope") shape(context, "#4a2c4c", [[left - 5, top + 6], [left + 8, top - 16], [left + width - 8, top - 16], [left + width + 5, top + 6]], 8);
    block(context, wall, left, top, width, high, 7);
    block(context, "rgba(0, 0, 0, 0.2)", left + width * 0.68, top, width * 0.32, high, 7);
    if (roof === "garden") for (let plant = 0; plant < 4; plant++) disc(context, plant % 2 ? "#2f6b4c" : "#3c8058", left + 9 + plant * ((width - 18) / 3), top, 9, 7);
    const lit = pick(random, ["#b98d45", "#a87f52", "#5f8fae"]);
    for (const pane of panesOf(house)) block(context, random() < 0.62 ? lit : "#1c1b38", ...pane, 8, 9, 2);
    if (!shop) return block(context, "#15142b", x - 5, foot - 14, 10, 14, 4);
    block(context, "#c79a58", left + 5, foot - 19, width - 10, 19, 4);
    block(context, "#54406a", x - 5, foot - 16, 10, 16, 3);
    const stripes = Math.round(width / 11);
    for (let stripe = 0; stripe < stripes; stripe++) block(context, stripe % 2 ? "#b9b2c9" : dusk[shop], left - 2 + stripe * ((width + 4) / stripes), foot - 27, (width + 4) / stripes, 11, 3);
};

const blocks: House[] = [
    [505, 372, 58, 96, "tank", "blue"],
    [568, 330, 48, 74, "flat"],
    [600, 376, 66, 134, "mast", "violet"],
    [768, 372, 46, 88, "garden"],
    [824, 404, 62, 112, "flat", "pink"],
    [884, 346, 44, 62, "slope"],
    [1060, 420, 50, 74, "garden", "mint"],
    [1128, 396, 64, 122, "mast", "gold"],
    [1198, 412, 50, 64, "tank", "mint"],
    [1236, 330, 42, 60, "flat"],
    [1390, 372, 52, 96, "tank"],
    [1452, 336, 60, 112, "dome", "pink"],
    [1520, 300, 48, 62, "garden"],
    [1580, 350, 70, 116, "slope", "gold"],
    [1662, 330, 54, 84, "mast"],
    [1722, 344, 44, 62, "flat", "blue"],
    [1092, 682, 54, 100, "tank", "blue"],
    [1156, 636, 44, 66, "flat"],
    [918, 704, 42, 56, "garden", "pink"],
    [1092, 878, 56, 58, "slope", "mint"],
    [1268, 868, 70, 82, "slope", "red"],
    [1900, 250, 62, 120, "tank"],
    [1898, 470, 58, 96, "flat"],
    [1902, 640, 60, 130, "mast"],
    [1896, 820, 60, 90, "garden"],
    [1880, 1010, 66, 110, "slope"],
];
const switched = [3, 9, 10, 21, 22, 23, 24, 25].flatMap((house) => panesOf(blocks[house])).filter((_, pane) => pane % 4 === 1);

const windows = (context: Paint, now: number) => {
    for (const lit of [true, false]) {
        context.fillStyle = lit ? "#ffe27a" : "#38316f";
        context.beginPath();
        for (const [pane, [x, y]] of switched.entries()) if (Math.floor(now / 6100 + pane * 0.618) % 3 > 0 === lit) context.roundRect(x, y, 8, 9, 2);
        context.fill();
    }
};

const cherryTree = (context: Paint, x: number, y: number, size: number) => {
    const random = luckAt(x, y);
    shadow(context, x, y, 20 * size);
    line(context, "#4a3347", 6 * size, [[x, y], [x - 2 * size, y - 14 * size], [x + 3 * size, y - 26 * size]]);
    for (const [alongX, up, wide] of [[-13, 30, 15], [13, 31, 15], [0, 43, 18], [-3, 27, 13]]) disc(context, pick(random, blossom), x + alongX * size, y - up * size, wide * size, wide * 0.82 * size);
    for (let petal = 0; petal < 7; petal++) disc(context, "#e8b9cd", x + between(random, -22, 22) * size, y - between(random, 24, 54) * size, 2.4 * size);
    for (let fallen = 0; fallen < 5; fallen++) disc(context, blossom[0], x + between(random, -20, 22) * size, y + between(random, -2, 6) * size, 2.2 * size, 1.4 * size);
};

const vendingMachine = (context: Paint, x: number, y: number, size: number) => {
    const random = luckAt(x, y);
    shadow(context, x, y, 13 * size);
    block(context, pick(random, [dusk.blue, dusk.red, dusk.mint, dusk.violet]), x - 11 * size, y - 36 * size, 22 * size, 36 * size, 5);
    block(context, "#b7c7d8", x - 8 * size, y - 32 * size, 11 * size, 20 * size, 3);
    for (let can = 0; can < 6; can++) disc(context, pick(random, [dusk.red, dusk.gold, dusk.blue, dusk.mint]), x + (-5 + (can % 2) * 5) * size, y - (28 - Math.floor(can / 2) * 6) * size, 1.8 * size);
    block(context, "#15142b", x - 8 * size, y - 9 * size, 16 * size, 5 * size, 2);
};

const clockTower = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 40);
    block(context, "#2c2344", x - 25, y - 96, 50, 96, 5);
    block(context, "rgba(0, 0, 0, 0.22)", x + 7, y - 96, 18, 96, 5);
    shape(context, "#1b1530", [[x - 34, y - 90], [x - 10, y - 122], [x + 2, y - 142], [x + 14, y - 122], [x + 34, y - 90]], 7);
    disc(context, "#8f86b5", x, y - 72, 15);
    disc(context, "#e6dff5", x, y - 72, 12);
    for (const [pane, up] of [[-14, 44], [6, 44], [-14, 24]]) block(context, dusk.violet, x + pane, y - up, 9, 13, 4);
    block(context, "#120d22", x + 2, y - 22, 14, 22, 6);
    line(context, "#4b3f70", 2, [[x - 20, y - 14], [x - 10, y - 36], [x - 22, y - 56]]);
};

const shrineGate = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 44);
    for (const side of [-1, 1]) block(context, "#a8383f", x + side * 34 - 5, y - 70, 10, 70, 3);
    shape(context, "#8a2c34", [[x - 58, y - 76], [x - 48, y - 88], [x + 48, y - 88], [x + 58, y - 76], [x + 44, y - 72], [x - 44, y - 72]], 6);
    block(context, "#a8383f", x - 42, y - 60, 84, 8, 3);
    block(context, "#1b1530", x - 6, y - 74, 12, 16, 3);
    for (const side of [-1, 1]) {
        block(context, "#8d8aa5", x + side * 62 - 7, y - 24, 14, 24, 4);
        block(context, "#c79a58", x + side * 62 - 5, y - 22, 10, 9, 3);
        block(context, "#8d8aa5", x + side * 62 - 11, y - 30, 22, 8, 4);
    }
};

const lighthouse = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 24);
    shape(context, "#b9b2c9", [[x - 18, y], [x - 11, y - 84], [x + 11, y - 84], [x + 18, y]], 5);
    for (const [top, half] of [[-70, 12], [-42, 14.4], [-14, 17]]) block(context, dusk.pink, x - half, y + top, half * 2, 13, 4);
    block(context, "#1b1a33", x - 15, y - 91, 30, 8, 3);
    block(context, "#c79a58", x - 9, y - 108, 18, 18, 5);
    shape(context, dusk.pink, [[x - 14, y - 106], [x, y - 123], [x + 14, y - 106]], 5);
};

const craneBarge = (context: Paint, x: number, y: number) => {
    disc(context, terrain.foam, x, y + 8, 44, 12);
    block(context, "#4c4468", x - 30, y - 8, 60, 16, 5);
    for (const [left, tone] of [[-28, dusk.blue], [2, dusk.red]] as const) block(context, tone, x + left, y - 24, 26, 15, 3);
    line(context, "#8d8aa5", 5, [[x + 22, y - 8], [x + 22, y - 84]]);
    line(context, "#8d8aa5", 5, [[x + 34, y - 76], [x - 46, y - 80]]);
};

const hauling = (context: Paint, now: number) => {
    const { x, y, age, dunk, boom, left, top, leaps } = craneAt(now);
    line(context, "#e9e2f2", 2, [[boom, y - 78], [left, top]]);
    if (dunk > 0.75) ring(context, "rgba(255, 255, 255, 0.6)", 2, left, y + 6, 17 + ((now / 90) % 12), 5 + ((now / 90) % 12) * 0.35);
    block(context, "#ffcb3d", left - 13, top, 26, 15, 3);
    for (const rib of [-7, 0, 7]) block(context, "#e39e1c", left + rib - 1, top + 2, 2, 11, 0);
    if (age < 6000 || leaps >= 1) {
        const since = (age - 11000) / 700;
        if (since > 0 && since < 1) for (const drop of [-1, 0, 1]) disc(context, alpha("#ffffff", 1 - since), x - 76 + drop * 12 * since, y + 10 - Math.sin(since * Math.PI) * 16, 3);
        return;
    }
    const [atX, atY] = [left + (x - 76 - left) * leaps, top - 1 + (y + 10 - top) * leaps - Math.sin(leaps * Math.PI) * 30];
    for (const arm of [-7, -2.5, 2.5, 7]) line(context, "#ff7fb0", 3.2, [[atX + arm * 0.5, atY - 3], [atX + arm, atY + 2], [atX + arm * 1.3 + Math.sin(now / 160 + arm) * 2, atY + 7]]);
    disc(context, "#ff7fb0", atX, atY - 7, 8, 7.4);
    const looks = Math.sin(now / 620) * 1.4;
    for (const side of [-3, 3]) {
        disc(context, "#ffffff", atX + side, atY - 7, 2.5);
        disc(context, night, atX + side + looks, atY - 7, 1.3);
    }
};

const kaiju = (context: Paint, now: number, stir: Stir) => {
    const { x, y, up, spread, charge, roars, reach, far, waves } = kaijuAt(now, stir);
    if (up < 0.02) return;
    ring(context, `rgba(255, 255, 255, ${0.55 * (1 - spread / 18)})`, 2.4, x + 2, y + 2, 32 + spread, 9 + spread * 0.35);
    const [skin, light] = ["#4fd1a5", "#c9f7e2"];
    if (roars) {
        beam(context, neon.pink, 1.5, [x + 32, y - 46], far, 5, 34 * reach);
        beam(context, neon.blue, 1.5, [x + 32, y - 46], far, 2, 14 * reach);
    }
    fromHole(context, x, y, 32, () => {
        const foot = y + 14 + (1 - up) * 92;
        for (const [index, [alongX, high, size]] of [[-27, 22, 8], [-28, 40, 10], [-24, 58, 9], [-14, 74, 7]].entries()) {
            const lit = charge > index / 4;
            if (lit) drawGlow(context, x + alongX, foot - high, 20, neon.blue);
            shape(context, lit ? "#e9fbff" : "#2f9f80", [[x + alongX + 7, foot - high + size], [x + alongX - size, foot - high - size * 0.4], [x + alongX + 9, foot - high - size]], 3);
        }
        block(context, skin, x - 25, foot - 64, 46, 70, [20, 22, 10, 10]);
        block(context, skin, x - 19, foot - 84, 42, 36, [17, 15, 10, 10]);
        block(context, skin, x + 2, foot - 74, 32, 20, 9);
        disc(context, light, x + 4, foot - 26, 13, 22);
        for (const rib of [16, 26, 36]) line(context, "#93e3c5", 2, [[x - 5, foot - rib], [x + 13, foot - rib]]);
        block(context, night, x + 12, foot - (roars ? 64 : 61), 22, roars ? 12 : 2.4, 3);
        if (roars) disc(context, "#ffffff", x + 30, foot - 59, 5, 4);
        disc(context, "#ffffff", x + 9, foot - 73, 5.4, now % 3300 < 130 ? 0.8 : 5.4);
        if (now % 3300 > 130) disc(context, night, x + 11, foot - 73, 2.6);
        line(context, "#2f9f80", 3, [[x + 3, foot - 80], [x + 15, foot - 77]]);
        for (const [alongX, beat] of [[-14, 0], [16, 1.6]]) line(context, "#3dbb91", 6, [[x + alongX, foot - 42], [x + alongX + 7, foot - 44], [x + alongX + 12, foot - (waves ? 56 + Math.sin(now / 110 + beat) * 6 : 38)]]);
    });
};

const clockHands = (context: Paint, now: number, stir: Stir) => {
    const spun = phaseOf("harbor clock", stir.joy(996, 628) > 0 ? 41 : 1, now);
    for (const [pace, long, wide] of [[60000, 9, 2], [720000, 6, 2.8]]) {
        const turn = (spun / pace) * Math.PI * 2;
        line(context, "#2a2048", wide, [[996, 628], [996 + Math.sin(turn) * long, 628 - Math.cos(turn) * long]]);
    }
    disc(context, "#2a2048", 996, 628, 1.8);
};

const wisps = (context: Paint, now: number, stir: Stir) => {
    const joy = stir.joy(1530, 780);
    for (let wisp = 0; wisp < 3; wisp++) {
        const turn = now / 1900 + (wisp * Math.PI * 2) / 3;
        const [x, y, wind] = [1530 + Math.cos(turn) * 46, 780 + Math.sin(turn) * 12 - Math.sin(now / 700 + wisp * 2) * 4 - joy * 16, Math.sin(turn) * 7 + Math.sin(now / 210 + wisp * 2) * 2];
        drawGlow(context, x, y, 34, neon.blue);
        for (const [tone, size] of [["#4fb8f5", 0.84 + wisp * 0.16], ["#d5f5ff", 0.52 + wisp * 0.1]] as const) {
            line(context, tone, 8 * size, [[x, y - 3], [x + wind * 0.4, y - 11 * size], [x + wind, y - 15 * size]]);
            disc(context, tone, x, y, 8.6 * size);
        }
        for (const eye of [-2.4, 2.4]) disc(context, night, x + eye - Math.sin(turn), y - 0.6, 1.3, 1.9);
    }
};

const boat = (context: Paint, x: number, y: number, size: number, hull: string, light: string) => {
    disc(context, terrain.foam, x, y + 5 * size, 46 * size, 8 * size);
    shape(context, hull, [[x - 44 * size, y - 10 * size], [x + 46 * size, y - 14 * size], [x + 30 * size, y + 8 * size], [x - 32 * size, y + 8 * size]], 9 * size);
    line(context, "#e9e2f2", 3 * size, [[x - 38 * size, y - 6 * size], [x + 38 * size, y - 9 * size]]);
    block(context, "#e9e2f2", x - 20 * size, y - 32 * size, 34 * size, 22 * size, 6);
    for (const pane of [-15, -4, 7]) block(context, light, x + pane * size, y - 27 * size, 7 * size, 8 * size, 2);
    block(context, hull, x - 24 * size, y - 37 * size, 42 * size, 7 * size, 4);
};

const luckyCat = (context: Paint, x: number, y: number, now: number, joy: number) => {
    const [fur, skin, ink] = ["#f4efe6", "#f1b7bd", "#3a2c34"];
    shadow(context, x, y, 40);
    disc(context, "#c9414d", x, y - 2, 42, 13);
    disc(context, fur, x, y - 28, 34, 30);
    for (const side of [-1, 1]) {
        shape(context, fur, [[x + side * 25, y - 66], [x + side * 23, y - 94], [x + side * 5, y - 80]], 5);
        shape(context, skin, [[x + side * 21, y - 72], [x + side * 20, y - 86], [x + side * 10, y - 78]], 3);
    }
    disc(context, fur, x, y - 64, 30, 24);
    for (const side of [-1, 1]) {
        if (joy) disc(context, ink, x + side * 11, y - 67, 4.4, 5.4);
        if (joy) disc(context, "#ffffff", x + side * 11 + 1.4, y - 69, 1.6);
        else line(context, ink, 2.6, [[x + side * 16, y - 66], [x + side * 11, y - 70], [x + side * 6, y - 66]]);
        for (const whisker of [-2, 4]) line(context, "#c8bdb4", 1.6, [[x + side * 15, y - 58 + whisker * 0.4], [x + side * 27, y - 59 + whisker]]);
    }
    disc(context, "#e8848f", x, y - 59, 2.8, 2);
    if (joy) disc(context, "#c9414d", x, y - 52, 4.6, 4);
    line(context, ink, 2, [[x - 8, y - 56], [x - 4, y - 51], [x, y - 57], [x + 4, y - 51], [x + 8, y - 56]]);
    block(context, "#c9414d", x - 23, y - 46, 46, 7, 3);
    disc(context, neon.gold, x, y - 39, 6);
    context.save();
    context.translate(x + 29, y - 38);
    context.rotate(0.12 + Math.sin(phaseOf("harbor paw", 1 / (joy ? 85 : 420), now)) * 0.3);
    for (const [tone, wide] of [["#d6cabb", 10.5], [fur, 8.5]] as const) line(context, tone, wide * 1.7, [[0, 0], [2, -30]]), disc(context, tone, 1, -37, wide + 1);
    disc(context, skin, 1, -35, 4.4, 3.6);
    for (const toe of [-5, 1, 7]) disc(context, skin, toe, -42, 1.8);
    context.restore();
    disc(context, neon.gold, x - 12, y - 18, 13, 17);
    disc(context, "#d99a2b", x - 12, y - 18, 8, 12);
    if (joy) for (let coin = 0; coin < 6; coin++) {
        const flown = (now / 900 + coin / 6) % 1;
        const side = coin % 2 ? 1 : -1;
        disc(context, alpha(neon.gold, (1 - flown) * Math.min(1, joy * 3)), x + side * (18 + coin * 5 * flown), y - 74 - Math.sin(flown * 2.6) * 44, 5 * Math.abs(Math.cos(now / 120 + coin)) + 1, 5);
    }
};

const wheel = { x: 1590, y: 538, radius: 70, cabins: 10 };
const track = { from: 740, y: 112 };

const ferrisWheel = (context: Paint, now: number) => {
    const { x, y, radius, cabins } = wheel;
    const at = (cabin: number): Spot => {
        const angle = now / 9000 + (cabin * Math.PI * 2) / cabins;
        return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
    };
    for (const side of [-1, 1]) line(context, "#6f719f", 6, [[x, y], [x + side * 34, y + 88]]);
    for (let cabin = 0; cabin < cabins; cabin++) line(context, alpha("#b9bce6", 0.5), 2, [[x, y], at(cabin)]);
    for (const [reach, tone] of [[radius, neon.violet], [radius - 13, neon.blue]] as const) ring(context, tone, strokes.thin, x, y, reach);
    const tones = Object.values(neon);
    for (let cabin = 0; cabin < cabins; cabin++) {
        const [left, top] = at(cabin);
        block(context, tones[cabin % tones.length], left - 8, top - 2, 16, 15, 5);
        block(context, "#fff4d6", left - 5, top + 1, 10, 6, 2);
    }
    disc(context, "#fff4d6", x, y, 7);
    drawGlow(context, x, y, 100, neon.violet);
};

const monorail = (context: Paint, now: number) => {
    const ride = (now / 15000) % 1.5;
    if (ride >= 1) return;
    const front = track.from - 260 + ride * (boardWidth - track.from + 560);
    context.save();
    context.beginPath();
    context.rect(track.from - 34, 72, boardWidth, 60);
    context.clip();
    for (let car = 0; car < 4; car++) {
        const left = front - car * 62;
        block(context, "#d9dcf2", left - 56, track.y - 27, 58, 24, 8);
        block(context, neon.pink, left - 56, track.y - 10, 58, 5, 2);
        for (const pane of [-49, -36, -23, -10]) block(context, "#ffdf9a", left + pane, track.y - 22, 9, 9, 3);
    }
    drawGlow(context, front + 6, track.y - 14, 46, neon.gold);
    context.restore();
};

const lighthouseBeam = (context: Paint, x: number, y: number, now: number) => {
    context.save();
    context.globalAlpha *= 0.5;
    for (const angle of [now / 1700, now / 1700 + Math.PI]) {
        const reach = 150 + Math.abs(Math.cos(angle)) * 90;
        const [farX, farY] = [x + Math.cos(angle) * reach, y + Math.sin(angle) * 34];
        beam(context, neon.gold, 1.2, [x, y], [farX, farY], 6, 44);
    }
    context.restore();
    drawGlow(context, x, y, 60, neon.gold);
};

const ducks = (context: Paint, x: number, y: number, now: number) => {
    for (let duck = 0; duck < 3; duck++) {
        const swum = now / 5200 - duck * 0.34;
        const [along, aside] = [Math.cos(swum) * 62, Math.sin(swum) * 9];
        const [left, top, faces, size] = [x + along * 0.89 + aside * 0.45, y - along * 0.45 + aside * 0.89, Math.sin(swum) > 0 ? -1 : 1, duck ? 0.62 : 1];
        disc(context, terrain.foam, left, top + 5 * size, 17 * size, 4 * size);
        disc(context, "#ffd45e", left, top, 12 * size, 8 * size);
        disc(context, "#ffd45e", left + faces * 9 * size, top - 9 * size, 6.5 * size);
        disc(context, "#ff8f3f", left + faces * 16 * size, top - 8 * size, 4 * size, 2 * size);
        disc(context, night, left + faces * 10.5 * size, top - 11 * size, 1.4 * size);
    }
};

const koi = (context: Paint, x: number, y: number, now: number) => {
    const age = now % 5800;
    const along = age / 1220;
    splash(context, "#bfd4ff", x, y, age / 620);
    splash(context, "#bfd4ff", x + 76, y, (age - 1130) / 620);
    if (along >= 1) return;
    context.save();
    context.translate(x + along * 76, y - Math.sin(along * Math.PI) * 44);
    context.rotate((along - 0.5) * 1.9);
    disc(context, "#ff8a4c", 0, 0, 13, 6);
    shape(context, "#ff8a4c", [[-10, 0], [-21, -7], [-19, 7]], 3);
    disc(context, "#fff4ea", 3, -1, 5, 3);
    context.restore();
};

const bats = (context: Paint, x: number, y: number, now: number) => {
    for (const [bat, [pace, size, coat]] of ([[2100, 1, "#0f0b1c"], [2600, 0.68, "#4a3a6b"], [1800, 1.26, "#1f1638"]] as const).entries()) {
        const angle = now / pace + bat * 2;
        const [left, top, flap] = [x + Math.cos(angle) * (40 + bat * 12), y + Math.sin(angle * 1.4) * 14 + bat * 5, Math.sin(now / 90 + bat) * 6];
        for (const side of [-1, 1]) line(context, coat, 4 * size, [[left + side * 12 * size, top - flap * size], [left + side * 4 * size, top + 2 * size], [left, top]]);
        disc(context, coat, left, top, 3.6 * size, 4.4 * size);
    }
};

const roofCat = (context: Paint, x: number, roof: number, now: number, gone: number) => {
    const fur = "#17132a";
    const naps = now % 9000;
    const hides = Math.max(gone, ease(clamp((naps - 6600) / 260, 0, 1)) - ease(clamp((naps - 8500) / 400, 0, 1)));
    if (hides > 0.98) return;
    context.save();
    context.beginPath();
    context.rect(x - 22, roof - 30, 48, 36);
    context.clip();
    const y = roof + hides * 27;
    disc(context, fur, x, y, 9, 7);
    disc(context, fur, x + 8, y - 7, 5.5);
    for (const ear of [5, 11]) shape(context, fur, [[x + ear - 2.6, y - 10], [x + ear, y - 17], [x + ear + 2.6, y - 10]], 1);
    line(context, fur, 3, [[x - 7, y + 3], [x - 15, y + 1], [x - 16 + Math.sin(now / 600) * 3, y - 8]]);
    if (now % 1900 > 130) for (const eye of [6, 10]) disc(context, neon.mint, x + eye, y - 7.5, 1.4);
    context.restore();
};

const drones = (context: Paint, now: number) => {
    for (const [drone, [from, to]] of routes.entries()) {
        const flight = (now / 34000 + drone * 0.31) % 1;
        const [back, share] = [flight > 0.5, ease(clamp((flight * 2) % 1 * 1.15 - 0.075, 0, 1))];
        const gone = back ? 1 - share : share;
        const [x, y] = [from[0] + (to[0] - from[0]) * gone, from[1] + (to[1] - from[1]) * gone + Math.sin(now / 800 + drone) * 4];
        const [arm, parcel] = [[12, 16, 10][drone], [14, 20, 11][drone]];
        if (!back) {
            block(context, ["#d9a05f", "#ff8fb4", "#5cc7bd"][drone], x - parcel / 2, y + 9, parcel, 11, 2);
            block(context, "#fff1cf", x - 1.5, y + 9, 3, 11, 0);
        }
        line(context, "#b9bce6", 2.5, [[x - arm, y], [x + arm, y]]);
        for (const side of [-arm, arm]) disc(context, alpha("#ffffff", 0.5), x + side, y - 3, 8 * Math.abs(Math.cos(now / 23 + side)) + 1, 2);
        block(context, ["#d9dcf2", "#ffd479", "#a9e6dc"][drone], x - arm * 0.42, y - 1, arm * 0.84, 7, 3);
        disc(context, now % 900 < 450 ? colours.danger : colours.good, x, y + 8, 2.4);
    }
};

const fireworks = (context: Paint, now: number, age: number) => {
    context.save();
    context.globalAlpha *= Math.min(1, age / 900);
    for (let shell = 0; shell < 6; shell++) {
        const flown = now / 2300 + shell / 6;
        const random = luckAt(Math.floor(flown), shell);
        const share = flown % 1;
        const [x, y, reach, tone] = [between(random, 160, 1780), between(random, 140, 560), between(random, 60, 110), pick(random, Object.values(neon))];
        if (share < 0.3) {
            const climbed = share / 0.3;
            line(context, alpha(tone, climbed), 3, [[x, y + 300 * (1 - climbed) + 34], [x, y + 300 * (1 - climbed)]]);
            continue;
        }
        const burst = (share - 0.3) / 0.7;
        const spread = reach * (1 - (1 - burst) ** 3);
        drawGlow(context, x, y, reach * (1.4 - burst), tone);
        for (let spark = 0; spark < 16; spark++) {
            const angle = (spark * Math.PI) / 8;
            const far = spread * (spark % 2 ? 1 : 0.62);
            disc(context, alpha(spark % 2 ? tone : "#ffffff", 1 - burst), x + Math.cos(angle) * far, y + Math.sin(angle) * far + burst * burst * 26, 3.4 - burst * 1.6);
        }
    }
    context.restore();
};

const skyBridge = (context: Paint, from: { x: number; y: number }, to: { x: number; y: number }) => {
    const { length, at } = spotsAlong(from, to);
    line(context, "rgba(0, 0, 0, 0.3)", 52, [at(30, 4), at(length - 30, 4)], "butt");
    line(context, "#3a3a5e", 46, [at(26, 0), at(length - 26, 0)], "butt");
    for (const side of [-24, 24]) {
        line(context, dusk.pink, strokes.thin + 1, [at(26, side), at(length - 26, side)]);
        for (let walked = 44; walked < length - 34; walked += 42) disc(context, dusk.gold, ...at(walked, side), 4.6);
    }
};

const lampPosts: Spot[] = [[470, 432], [812, 246], [1072, 352], [1268, 392], [1484, 452], [1690, 470], [1036, 806], [1220, 856], [1448, 826], [1580, 752]];
const lanterns: [from: Spot, to: Spot][] = [[[1078, 786], [1196, 790]], [[1196, 790], [1300, 818]], [[1490, 832], [1600, 836]], [[516, 360], [622, 352]]];
const orchard: [x: number, y: number, size: number][] = [[1452, 612, 0.9], [1370, 548, 0.8], [1500, 636, 0.75], [1700, 576, 0.9], [1474, 770, 0.8], [1596, 836, 0.75]];

export default {
    id: "neonHarbor",
    title: "Neon Harbor",
    song: "neon",
    trick: monorailLine,
    events: [
        { kind: "lights", name: "City Lights", soon: "The whole city lights up and every roll counts double next round", log: "The City Lit Up", paint: fireworks },
        { kind: "sale", name: "Night Market", soon: "Everything in the shop is half price next round", log: "The Night Market Opened", paint: skyLanterns },
    ],
    night: true,
    junctions: {
        ferry: [130, 968],
        pier: [140, 330],
        neon: [430, 215],
        arcade: [735, 165],
        plaza: [1015, 280],
        skyline: [1345, 180],
        hill: [1650, 170],
        park: [1800, 380],
        docks: [110, 610],
        fish: [345, 505],
        crossing: [640, 430],
        tower: [905, 540],
        station: [1225, 475],
        theatre: [1520, 400],
        quay: [270, 820],
        canal: [555, 705],
        market: [825, 800],
        square: [1120, 725],
        ramen: [1400, 675],
        garden: [1720, 650],
        wharf: [525, 950],
        depot: [1010, 925],
        gate: [1330, 925],
        shrine: [1650, 910],
    },
    trails: [
        { from: "pier", to: "neon" },
        { from: "neon", to: "arcade" },
        { from: "arcade", to: "plaza" },
        { from: "plaza", to: "skyline" },
        { from: "skyline", to: "hill" },
        { from: "hill", to: "park", bends: [[1800, 200]] },
        { from: "pier", to: "docks" },
        { from: "docks", to: "fish", bridge: true },
        { from: "neon", to: "fish" },
        { from: "fish", to: "crossing" },
        { from: "arcade", to: "crossing" },
        { from: "crossing", to: "tower" },
        { from: "plaza", to: "tower" },
        { from: "tower", to: "station" },
        { from: "skyline", to: "station" },
        { from: "station", to: "theatre" },
        { from: "theatre", to: "park" },
        { from: "docks", to: "quay" },
        { from: "quay", to: "canal", bridge: true },
        { from: "canal", to: "crossing", bridge: true },
        { from: "quay", to: "wharf" },
        { from: "tower", to: "market" },
        { from: "market", to: "square" },
        { from: "station", to: "square" },
        { from: "square", to: "ramen" },
        { from: "ramen", to: "garden" },
        { from: "park", to: "garden" },
        { from: "wharf", to: "market" },
        { from: "market", to: "depot" },
        { from: "depot", to: "gate" },
        { from: "gate", to: "ramen" },
        { from: "gate", to: "shrine" },
        { from: "shrine", to: "garden" },
    ],
    fills: [
        ["neon", "arcade", "crossing", "fish"],
        ["arcade", "plaza", "tower", "crossing"],
        ["plaza", "skyline", "station", "tower"],
        ["skyline", "hill", [1790, 210], "park", "theatre", "station"],
        ["tower", "station", "square", "market"],
        ["station", "theatre", "park", "garden", "ramen", "square"],
        ["market", "square", "ramen", "gate", "depot"],
        ["ramen", "garden", "shrine", "gate"],
    ],
    scraps: [
        [[940, -80], [2000, -80], [2000, 90], [1840, 110], [1500, 60], [980, 40]],
        [[1890, 60], [2000, 60], [2000, 1160], [1560, 1160], [1600, 1040], [1800, 1020], [1870, 820]],
    ],
    start: "ferry",
    lane: { from: "ferry", to: "quay", bends: [[130, 870]] },
    lair: "tower",
    portals: [[[125, 470], [1765, 500]]],
    die: [1444, 548],
    homes: {
        gift: [[560, 190], [870, 220], [1180, 230], [970, 765], [1260, 700], [1170, 925], [1370, 800], [480, 470], [1290, 320], [660, 880]],
        lucky: [[1790, 220], [280, 270], [190, 720], [1500, 170], [400, 890], [1690, 780], [600, 570]],
        again: [[690, 300], [960, 410], [1070, 510], [1380, 440], [1560, 660], [230, 560], [1490, 920]],
        heal: [[1560, 665], [1660, 390], [420, 760], [920, 860]],
    },
    sea: "rgba(150, 190, 255, 0.4)",
    birds: ["#d9dcf2", "#b9bce6"],
    sheds: "#ffc4dc",
    ground: {
        open: "#131d42",
        bands: [
            { colour: "#17244e", width: bandWidth + 66 },
            { colour: "#1d2d5c", width: bandWidth },
            { colour: "#1c1b33", width: shoreWidth, drop: 24 },
            { colour: "#54557a", width: shoreWidth },
            { colour: "#3a3b5c", width: landWidth },
        ],
        patch: "#41426a",
        tuft: "#4b4d78",
        speck: "rgba(150, 190, 255, 0.35)",
        trail: "#6c6fa0",
    },
    grow: { most: 64, tree: cherryTree, stone: vendingMachine },
    bridge: skyBridge,
    weather: (context, now) => {
        mist(context, now);
        fallingLeaves(context, now, ["#f2a7c3", "#ffd1e1", "#e58bb0"], 18);
    },
    lamps: [...lampPosts.map(([x, y]) => [x, y - 52, 60] as const), [98, 210, 130], [1590, 538, 130], [1180, 880, 90], [990, 590, 70]],
    under: (context) => {
        const random = seeded(31);
        for (const [x, top, tone] of [[250, 600, dusk.pink], [420, 600, dusk.gold], [560, 560, dusk.violet], [690, 560, dusk.blue], [820, 560, dusk.mint]] as const) {
            for (let dash = 0; dash < 11; dash++) block(context, alpha(tone, 0.34 - dash * 0.024), x + between(random, -26, 26), top + dash * 24, between(random, 18, 52), 5, 3);
        }
        for (const [x, y, wide] of [[90, 180, 120], [300, 1040, 220], [790, 1040, 260], [330, 660, 90]]) shade(context, x, y, wide, wide * 0.3);
    },
    detail: (context) => {
        line(context, "#1b1a33", 13, [[track.from - 40, track.y + 4], [boardWidth + 20, track.y + 4]]);
        line(context, "#5d5f8d", 8, [[track.from - 40, track.y], [boardWidth + 20, track.y]]);
        for (let post = track.from; post < boardWidth; post += 148) block(context, "#2b2b4a", post, track.y + 4, 10, 20, 3);
        for (const [x, y, turn] of [[560, 452, -0.25], [1110, 512, -0.2], [1260, 700, -0.18], [1356, 800, 1.3], [884, 420, 1.2]]) {
            context.save();
            context.translate(x, y);
            context.rotate(turn);
            for (let stripe = -2; stripe < 3; stripe++) block(context, alpha("#c9c8de", 0.4), stripe * 13 - 4, -22, 8, 44, 2);
            context.restore();
        }
        pool(context, "#2f5f4d", [[1360, 520], [1440, 492], [1500, 520], [1716, 470], [1730, 560], [1680, 606], [1500, 636], [1390, 610]]);
        pool(context, "#387058", [[1376, 528], [1440, 504], [1500, 532], [1700, 486], [1712, 556], [1664, 594], [1500, 622], [1404, 600]]);
        disc(context, "#54557a", 1444, 556, 48, 27);
        disc(context, "#1f5573", 1444, 556, 40, 21);
        disc(context, "#2f7896", 1436, 551, 24, 10);
        disc(context, "#4d3a55", 1530, 800, 78, 42);
        disc(context, "#5d4866", 1530, 798, 68, 35);
        disc(context, "#4a2f4d", 1180, 884, 66, 24);
    },
    landmarks: [
        ...blocks.map((house) => ({ x: house[0], y: house[1], room: house[2] * 0.5 + 12, paint: (context: Paint) => building(context, house) })),
        ...orchard.map(([x, y, size]) => ({ x, y, room: 26, paint: (context: Paint) => cherryTree(context, x, y, size) })),
        ...lampPosts.map(([x, y]) => ({ x, y, room: 12, paint: (context: Paint) => lamp(context, x, y, 44) })),
        { x: 996, y: 700, room: 62, paint: clockTower },
        { x: 1530, y: 812, room: 72, paint: shrineGate },
        { x: 98, y: 290, room: 60, paint: lighthouse },
        { x: 452, y: 600, room: 30, paint: craneBarge },
    ],
    bare: [[1480, 560, 56], [690, 690, 140], [1180, 870, 70], [1590, 600, 92], [1420, 580, 60]],
    toy: { land: neonHarborIsle, mood: neonMood, life: harborLife, lamps: harborLamps, space: harborSpace, step: harborStep, berths },
    moving: (context, now, stir) => {
        windows(context, now);
        for (const { x, y, icon, tone, size = 1 } of signs) {
            const out = icon === "ghost" && now % 5200 < 420;
            drawSign(context, x, y, size, icon, (out ? dusk : neon)[tone]);
            if (!out) drawGlow(context, x, y, (42 + Math.sin(now / 700 + x) * 5) * size, neon[tone]);
        }
        monorail(context, now);
        ferrisWheel(context, now);
        luckyCat(context, 1180, 886, now, stir.joy(1180, 850));
        for (const [from, to] of lanterns) bulbs(context, from, to, 12, 7, now);
        lighthouseBeam(context, 98, 190, now);
        boat(context, 250, 428 + Math.sin(now / 1000) * 2, 0.9, dusk.red, "#ffdf9a");
        const bob = Math.sin(now / 900) * 2.4;
        boat(context, 700, 712 + bob, 1.15, "#c9414d", "#ffdf9a");
        drawGlow(context, 700, 686, 62, neon.gold);
        smoke(context, 714, 668, now, 0.9);
        for (let lantern = 0; lantern < 5; lantern++) disc(context, lantern % 2 ? neon.gold : neon.red, 668 + lantern * 16, 668 + bob + Math.sin(lantern * 2) * 1.5, 4.4, 5.2);
        const sail = (now / 64000) % 1;
        context.save();
        context.globalAlpha *= Math.min(1, (1 - sail) * 8);
        boat(context, sail * 900 - 120, 1046 + Math.sin(now / 1100) * 1.5, 1.1, dusk.violet, "#bfe7ff");
        context.restore();
        ducks(context, 620, 794, now);
        koi(context, 330, 690, now);
        hauling(context, now);
        kaiju(context, now, stir);
        clockHands(context, now, stir);
        wisps(context, now, stir);
        for (const [x, y, coat, hat] of [[800, 422, neon.gold, neon.violet], [850, 420, neon.mint, neon.red]] as const) folk(context, x, y, coat, hat, now, Math.max(stir.joy(824, 404), now % 9000 < 4200 ? 0.35 : 0));
        if (now % 9000 < 4200) notes(context, 825, 284, now, neon.pink);
        const walked = Math.abs(((now / 7000) % 2) - 1);
        folk(context, 871 + walked * 26, 386 + walked * 74 - Math.abs(Math.sin(now / 140)) * 2, neon.blue, "#fff1cf", now, stir.joy(884, 420));
        bats(context, 996, 566, now);
        for (const [x, y] of [[568, 252], [1520, 234]]) roofCat(context, x, y, now + x * 3, shy(stir.since(x, y)));
        drones(context, now);
    },
} satisfies BoardSpec;

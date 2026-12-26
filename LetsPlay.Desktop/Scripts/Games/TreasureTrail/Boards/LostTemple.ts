import type { Random } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { block, disc, flame, house, jungleTree, line, luckAt, pillar, pool, ring, shadow, shape, torch, tent } from "../../Scenery.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { berths, lostTempleIsle } from "../../Toy/LostTempleIsle.ts";
import { chaseAt, templeLamps, templeLife } from "../../Toy/LostTempleLife.ts";
import { spaceStone } from "../../Toy/LostTempleModels.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, ease, strokes, terrain } from "../../Theme.ts";
import { between, seeded } from "../../Random.ts";
import { bandWidth, landWidth, shoreWidth } from "./Board.ts";
import type { BoardSpec, Stir } from "./Board.ts";
import { fallingLeaves, flowing, mist, notes, snore, warmRain } from "./Pieces.ts";
import { templeDoors } from "./Tricks.ts";

const ruins = (context: Paint, x: number, y: number, size: number) => {
    const random = luckAt(x, y);
    if (random() < 0.65) return pillar(context, x, y, between(random, 14, 40) * size);
    shadow(context, x, y, 18 * size);
    block(context, terrain.slab, x - 17 * size, y - 14 * size, 30 * size, 14 * size, 3);
    disc(context, terrain.ruin, x + 13 * size, y - 7 * size, 4 * size, 7 * size);
    block(context, terrain.moss, x - 14 * size, y - 16 * size, 14 * size, 5 * size);
};

const pyramid = (context: Paint, x: number, y: number, size: number, tiers: number) => {
    shadow(context, x, y, 92 * size);
    for (let tier = 0; tier < tiers; tier++) {
        const [half, foot] = [(84 - tier * 17) * size, y - tier * 24 * size];
        block(context, terrain.ruin, x - half, foot - 24 * size, half * 2, 24 * size, 2);
        block(context, terrain.shadow, x + half * 0.45, foot - 24 * size, half * 0.55, 24 * size, 0);
        block(context, terrain.slab, x - half - 2 * size, foot - 27 * size, half * 2 + 4 * size, 6 * size, 2);
        for (const share of [-0.8, -0.35, 0.6]) block(context, terrain.moss, x + share * half, foot - 24 * size, 13 * size, (9 + ((tier * 5 + share * 10) % 5)) * size, 3);
    }
    const top = y - tiers * 24 * size;
    shape(context, terrain.slab, [
        [x - 17 * size, y],
        [x - 11 * size, top],
        [x + 11 * size, top],
        [x + 17 * size, y],
    ]);
    for (let stair = 1; stair < tiers * 4; stair++) block(context, terrain.shadow, x - 14 * size, y - stair * 6 * size, 28 * size, 2 * size, 0);
    block(context, terrain.ruin, x - 22 * size, top - 26 * size, 44 * size, 26 * size, 2);
    block(context, terrain.gold, x - 26 * size, top - 33 * size, 52 * size, 8 * size, 2);
    block(context, colours.chrome, x - 8 * size, top - 19 * size, 16 * size, 19 * size, 3);
};

const idol = (context: Paint, x: number, y: number, size: number, tilt = 0) => {
    shadow(context, x, y, 34 * size);
    context.save();
    context.translate(x, y);
    context.rotate(tilt);
    context.scale(size, size);
    block(context, terrain.slab, -24, -76, 48, 78, 12);
    block(context, terrain.shadow, 8, -76, 16, 78, 12);
    block(context, terrain.ruin, -28, -58, 56, 9, 3);
    for (const side of [-11, 11]) disc(context, colours.chrome, side, -42, 5, 6);
    block(context, terrain.ruin, -5, -38, 10, 20, 3);
    block(context, colours.chrome, -12, -12, 24, 4);
    block(context, terrain.moss, -24, -78, 30, 10, 5);
    block(context, terrain.moss, -20, -70, 8, 16, 4);
    context.restore();
};

const idols = [[1372, 456, 1, 0, 56], [952, 758, 0.8, -1.25, 56], [130, 250, 1.2, 0.08, 40], [1100, 190, 0.95, -0.1, 40]] as const;
const ink = "#3a2f28";

const watching = (context: Paint, now: number, stir: Stir) => {
    for (const [x, y, size, tilt] of idols) {
        const joy = stir.joy(x, y);
        const turn = (stir.look ? Math.atan2(stir.look.y - y + 42 * size, stir.look.x - x) : now / 2600 + x) - tilt;
        const shut = (now + x * 7) % 4700 < 150;
        context.save();
        context.translate(x, y);
        context.rotate(tilt);
        context.scale(size, size);
        for (const side of [-11, 11]) {
            if (joy) drawGlow(context, side, -42, 24 * joy, "#ffd257");
            disc(context, "#fffdf2", side, -42, 6.8, shut ? 1.2 : 7.6);
            if (!shut) disc(context, ink, side + Math.cos(turn) * 2.9, -42 + Math.sin(turn) * 3.4, 3.4, 3.8);
        }
        if (joy) block(context, ink, -9, -15, 18, 5 + Math.abs(Math.sin(now / 150)) * 9 * joy, 3);
        context.restore();
    }
};

const chase = (context: Paint, now: number) => {
    const { x, y, way, up, stoneX, stoneY, rolled } = chaseAt(now);
    context.save();
    context.beginPath();
    context.rect(1290, 540, 280, 200);
    context.rect(1479, 592, 22, 66);
    context.clip("evenodd");
    disc(context, "rgba(0, 0, 0, 0.22)", stoneX, stoneY, 14, 4.5);
    disc(context, "#e2d3a6", stoneX, stoneY - 13, 13.5);
    context.translate(stoneX, stoneY - 13);
    context.rotate(rolled);
    disc(context, "#c4b182", 4, 5, 5.5, 4);
    line(context, "#8f7e57", 2, [[-9, -5], [-2, -2], [-4, 6]]);
    line(context, "#8f7e57", 2, [[3, -10], [6, -4], [11, -3]]);
    context.rotate(-rolled);
    context.translate(-stoneX, 13 - stoneY);
    disc(context, "rgba(0, 0, 0, 0.22)", x, y, 7, 2.5);
    for (const side of [0, Math.PI]) {
        const stride = Math.sin(now / 58 + side) * 6;
        line(context, "#5b4a3a", 3, [[x, y - 7 - up], [x + stride, y - up - Math.max(0, Math.cos(now / 58 + side)) * 4]]);
        line(context, "#f6cfa4", 2.4, [[x, y - 14 - up], [x + stride * 0.8, y - 23 - up]]);
    }
    block(context, "#fff1cf", x - 4, y - 17 - up, 8, 11, 3);
    disc(context, "#f6cfa4", x + way, y - 20 - up, 4.4);
    disc(context, "#b3763d", x + way, y - 23 - up, 7.5, 2.3);
    block(context, "#b3763d", x + way - 4, y - 28 - up, 8, 5, 2);
    context.restore();
};

const flamingos = [
    [606, 556, 1, 1, "#ff8fbf", "#ffb8d8"],
    [664, 588, -1, 0.9, "#ff9f9c", "#ffc9bd"],
    [632, 640, 1, 0.62, "#cfc6cf", "#efe8ee"],
    [698, 664, -1, 1.1, "#ff78ae", "#ffa9cf"],
] as const;
const [standing, dipping]: Spot[][] = [[[8, -26], [19, -32], [8, -42], [15, -49], [22, -45]], [[8, -26], [22, -33], [27, -20], [24, -7], [22, -1]]];

const flamingo = (context: Paint, [x, y, faces, size, coat, wing]: (typeof flamingos)[number], now: number, stir: Stir) => {
    const joy = stir.joy(x, y);
    const dips = joy || stir.since(x, y) < 3000 ? 0 : ease(clamp(Math.sin(now / 2100 + x * 2) * 3 - 1.4, 0, 1));
    const neck = standing.map((from, index): Spot => [from[0] + (dipping[index][0] - from[0]) * dips, from[1] + (dipping[index][1] - from[1]) * dips]);
    const [head, tip] = [neck[3], neck[4]];
    context.save();
    context.translate(x, y);
    context.scale(faces * size, size);
    disc(context, terrain.foam, 0, 0, 10, 3.4);
    if (dips > 0.9) ring(context, "rgba(255, 255, 255, 0.5)", 1.5, tip[0], tip[1] + 1, 4 + ((now / 80) % 8), 1.5 + ((now / 80) % 8) * 0.35);
    context.translate(0, Math.abs(Math.sin(now / 170 + x)) * joy * -12);
    line(context, "#ff6fa8", 2.2, [[0, 0], [0, -20]]);
    line(context, "#ff6fa8", 2.2, [[3, -18], [9, -13], [1, -9]]);
    line(context, coat, 3.8, neck.slice(0, 4));
    disc(context, coat, 0, -24, 11.5, 7.4, -0.2);
    disc(context, wing, -3, -25 - joy * 4, 7.5, 4.4, joy ? Math.sin(now / 70) * 0.9 : -0.25);
    disc(context, coat, ...head, 4.4);
    line(context, ink, 2.8, [[(head[0] + tip[0]) / 2, (head[1] + tip[1]) / 2], tip]);
    context.restore();
};

const crocodile = (context: Paint, now: number) => {
    const [x, y] = [309 + Math.sin(now / 5000) * 4, 692];
    const age = now % 8000;
    const gapes = age < 6500 ? ease(clamp((age - 4700) / 1100, 0, 1)) : 0;
    const start = Math.sin(Math.PI * clamp((age - 6500) / 520, 0, 1)) * 24;
    const [skin, dark] = ["#62c06a", "#3f9350"];
    disc(context, terrain.foam, x - 8, y + 3, 48, 9);
    line(context, skin, 8, [[x + 22, y], [x + 34, y], [x + 43, y - 6 + Math.sin(now / 460) * 4]]);
    disc(context, skin, x, y, 34, 9.5);
    for (const ridge of [-6, 5, 16, 27]) shape(context, dark, [[x + ridge - 5, y - 7], [x + ridge, y - 14], [x + ridge + 5, y - 7]], 2);
    if (gapes) shape(context, "#e8658d", [[x - 22, y + 2], [x - 56, y + 3], [x - 52, y - 20 * gapes], [x - 24, y - 3]], 4);
    disc(context, dark, x - 41, y + 4, 21, 4.4);
    context.save();
    context.translate(x - 22, y - 1);
    context.rotate(gapes * 0.62);
    for (const tooth of [-34, -26, -18, -10]) shape(context, "#ffffff", [[tooth - 3, 2], [tooth + 3, 2], [tooth, 9]], 1);
    disc(context, skin, -19, 0, 21, 5.6);
    disc(context, dark, -34, -4, 1.8);
    for (const eye of [-5, 6]) {
        disc(context, skin, eye, -7, 5.4);
        disc(context, "#ffd257", eye, -8, 3.4, now % 4200 > 160 ? 3.4 : 0.6);
        if (now % 4200 > 160) disc(context, ink, eye - 0.6, -8, 1.3, 2.8);
    }
    context.restore();
    disc(context, "#ffd93b", x + 11, y - 19 - start, 5.4, 4.8);
    disc(context, "#ffd93b", x + 7, y - 25 - start, 3.6);
    line(context, "#ff8c3b", 2, [[x + 4, y - 25 - start], [x + 1, y - 24 - start]]);
    disc(context, ink, x + 6, y - 26 - start, 1);
    line(context, "#e5ab1f", 2.6, [[x + 13, y - 20 - start], [x + 19, y - 20 - start - (start ? Math.sin(now / 40) * 7 : 0)]]);
};

const hippo = (context: Paint, now: number) => {
    const age = now % 12500;
    const up = ease(clamp((age - 900) / 700, 0, 1)) - ease(clamp((age - 9800) / 700, 0, 1));
    const lift = Math.sin(Math.PI * clamp((age - 5000) / 2200, 0, 1)) * 11;
    const [x, y] = [1075 + Math.sin(now / 3300) * 24, 725];
    const spread = (now / 70) % 14;
    ring(context, `rgba(255, 255, 255, ${0.5 * (1 - spread / 14)})`, 1.8, x, y, 20 + spread, 4 + spread * 0.3);
    if (up < 0.04) {
        for (const bubble of [0, 0.5]) disc(context, "rgba(255, 255, 255, 0.6)", x + bubble * 14 - 4, y - ((now / 700 + bubble) % 1) * 9, 2.2);
        return;
    }
    const half = (colour: string, along: number, wide: number, high: number, foot = y) => {
        context.fillStyle = colour;
        context.beginPath();
        context.ellipse(x + along, foot, wide, high * up, 0, Math.PI, 0);
        context.fill();
    };
    const [hide, light] = ["#9d8bd0", "#c0b0ea"];
    for (const side of [-1, 1]) disc(context, light, x + side * 14, y - (19 + lift) * up, 4, 4.6 + (now % 2600 < 260 ? Math.sin(now / 24) : 0));
    if (lift > 1) {
        half(light, 0, 18, 4);
        block(context, "#e8658d", x - 14, y - lift - 4, 28, lift + 2, 4);
        for (const side of [-1, 1]) block(context, "#ffffff", x + side * 8 - 2.5, y - 6, 5, 5, 1.5);
    }
    half(hide, 0, 20, 24, y - lift);
    half(light, 0, 18, 11, y - lift);
    for (const side of [-1, 1]) {
        disc(context, "#ffffff", x + side * 7.5, y - lift - 16 * up, 3.6, lift > 6 ? 0.9 : 3.6 * up);
        if (lift <= 6) disc(context, ink, x + side * 7.5, y - lift - 16 * up, 1.8);
        disc(context, "#6f5fa3", x + side * 6, y - lift - 7 * up, 1.9, 1.4);
    }
};

const mummy = (context: Paint, now: number) => {
    const age = (now + 4000) % 11500;
    const out = ease(clamp(age / 800, 0, 1)) - ease(clamp((age - 4600) / 220, 0, 1));
    if (!out) return;
    const x = 1820 - out * 19;
    context.save();
    context.beginPath();
    context.rect(1786, 813, 24, 28);
    context.clip();
    block(context, "#fbf1d6", x - 8, 820, 17, 24, 7);
    for (const wrap of [837, 832]) line(context, "#cbbd98", 1.4, [[x - 8, wrap], [x + 9, wrap - 3]]);
    block(context, ink, x - 8, 824, 15, 5, 2);
    for (const side of [-4, 2]) disc(context, "#ffd257", x + side - (age > 1600 && age < 2600 ? 1.6 : 0), 826.4, 1.8, now % 2300 < 120 ? 0.4 : 1.8);
    context.restore();
};

const totem = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 20);
    shape(context, terrain.gold, [[x - 34, y - 72], [x, y - 62], [x + 34, y - 72], [x + 14, y - 50], [x - 14, y - 50]]);
    for (const [face, colour] of [terrain.tile, terrain.macaw, terrain.gold].entries()) {
        const top = y - 26 * (face + 1);
        block(context, terrain.timber, x - 15, top, 30, 26, 4);
        block(context, colour, x - 15, top + 2, 30, 8, 2);
        for (const side of [-7, 7]) disc(context, terrain.sail, x + side, top + 13, 4);
        for (const side of [-7, 7]) disc(context, colours.chrome, x + side, top + 13, 2);
        block(context, terrain.sail, x - 8, top + 19, 16, 3.5, 1);
    }
};

const torches: Spot[] = [
    [915, 250],
    [1170, 420],
    [1170, 520],
    [1345, 230],
    [960, 512],
    [1110, 512],
];

const falls = [
    { x: 566, top: -10, foot: 222, width: 52 },
    { x: 628, top: 30, foot: 214, width: 20 },
] as const;

const idolFor = 3200;

const idolGold = (context: Paint, _: number, age: number) => {
    if (age >= idolFor) return;
    const share = age / idolFor;
    context.save();
    context.globalAlpha *= Math.sin(share * Math.PI);
    for (let spark = 0; spark < 60; spark++) {
        const x = (spark * 397.3) % boardWidth;
        const y = ((spark * 211.7) % boardHeight) - share * (120 + (spark % 5) * 50);
        if (spark % 4 === 0) drawGlow(context, x, y, 46, colours.warning);
        disc(context, terrain.gold, x + Math.sin(age / 400 + spark) * 14, y, 2 + (spark % 3));
    }
    context.restore();
};

export default {
    id: "lostTemple",
    title: "Lost Temple",
    song: "jungle",
    trick: templeDoors,
    events: [
        { kind: "gifts", name: "Idol's Gift", soon: "The idol hands everyone an item next round", log: "The Idol Gave Everyone an Item", paint: idolGold },
        { kind: "care", name: "Healing Rain", soon: "Everyone gets all their hearts and a shield next round", log: "The Healing Rain Fell", paint: warmRain },
    ],
    junctions: {
        gate: [1000, 930],
        steps: [760, 840],
        pond: [490, 920],
        idol: [215, 850],
        falls: [160, 590],
        vines: [430, 650],
        canopy: [300, 320],
        arch: [600, 400],
        hall: [880, 560],
        colonnade: [850, 235],
        altar: [1220, 340],
        crypt: [1210, 600],
        terrace: [1272, 828],
        library: [1485, 238],
        tower: [1700, 195],
        wall: [1755, 405],
        court: [1530, 470],
        landing: [1300, 962],
    },
    trails: [
        { from: "steps", to: "gate" },
        { from: "gate", to: "terrace" },
        { from: "steps", to: "pond" },
        { from: "pond", to: "idol" },
        { from: "idol", to: "falls", bends: [[110, 720]] },
        { from: "falls", to: "vines", bridge: true },
        { from: "vines", to: "pond", bridge: true },
        { from: "falls", to: "canopy", bends: [[150, 430]] },
        { from: "canopy", to: "arch", bends: [[450, 300]] },
        { from: "arch", to: "vines", bridge: true },
        { from: "arch", to: "hall" },
        { from: "arch", to: "colonnade" },
        { from: "hall", to: "steps" },
        { from: "hall", to: "crypt" },
        { from: "colonnade", to: "hall" },
        { from: "colonnade", to: "altar" },
        { from: "altar", to: "crypt" },
        { from: "altar", to: "library" },
        { from: "crypt", to: "terrace" },
        { from: "crypt", to: "court" },
        { from: "library", to: "tower" },
        { from: "tower", to: "wall" },
        { from: "wall", to: "court" },
        { from: "library", to: "court" },
        { from: "court", to: "terrace", bends: [[1650, 605], [1520, 795]] },
    ],
    fills: [
        ["colonnade", "altar", "crypt", "hall"],
        ["arch", "colonnade", "hall"],
        ["altar", "library", "court", "crypt"],
        ["library", "tower", "wall", "court"],
        ["steps", "hall", "crypt", "terrace", "gate"],
    ],
    start: "landing",
    lane: { from: "landing", to: "gate", bends: [[1200, 980], [1090, 980]] },
    lair: "altar",
    portals: [
        [[120, 720], [1740, 300]],
    ],
    die: [668, 655],
    homes: {
        gift: [[330, 890], [150, 780], [860, 880], [1590, 620], [1600, 215], [960, 575], [1300, 690], [720, 310], [1520, 370], [1650, 440], [620, 870], [860, 400], [230, 420]],
        lucky: [[150, 480], [370, 310], [740, 490], [1450, 800], [1090, 590], [1210, 500], [1350, 290], [1720, 300], [1000, 260]],
        again: [[500, 360], [820, 700], [430, 760], [1370, 540], [1130, 880], [300, 620], [1580, 680], [1480, 330], [520, 520]],
        heal: [[560, 900], [170, 540], [1640, 560], [1120, 890], [350, 310]],
    },
    birds: ["#ff6f61", "#5cc3ff", "#ffd257"],
    sheds: "#b6f28a",
    ground: {
        open: terrain.jungle,
        bands: [
            { colour: terrain.thicket, width: bandWidth },
            { colour: terrain.wall, width: shoreWidth, drop: 24 },
            { colour: terrain.moss, width: shoreWidth },
            { colour: terrain.stone, width: landWidth },
        ],
        patch: terrain.lichen,
        tuft: terrain.slab,
        speck: terrain.thicket,
        trail: terrain.slab,
    },
    grow: {
        most: 80,
        tree: jungleTree,
        stone: ruins,
    },
    weather: (context, now) => {
        mist(context, now);
        fallingLeaves(context, now, [terrain.gold, terrain.leaf, terrain.leaf]);
    },
    lamps: [[1035, 405, 70], [1798, 828, 60], [350, 520, 44], [915, 214, 36], [960, 480, 36], [1110, 480, 36], [1170, 380, 36], [1170, 480, 36], [1345, 194, 36]],
    under: (context) => {
        const random: Random = seeded(77);
        for (const [colour, count, least, most] of [
            [terrain.thicket, 260, 30, 62],
            [terrain.canopy, 190, 20, 44],
            [terrain.crown, 120, 9, 24],
        ] as const) {
            for (let index = 0; index < count; index++) disc(context, colour, random() * boardWidth, random() * boardHeight, least + random() * (most - least));
        }
        pool(context, terrain.reed, [[180, 420], [420, 350], [560, 440], [500, 560], [560, 840], [330, 900], [170, 800], [240, 600]]);
        pool(context, terrain.pool, [[220, 450], [410, 390], [530, 460], [470, 580], [530, 800], [340, 860], [200, 780], [270, 610]]);
        pool(context, terrain.reed, [[520, 480], [740, 450], [850, 620], [760, 760], [560, 850], [460, 700]]);
        pool(context, terrain.pool, [[550, 520], [720, 490], [810, 620], [720, 730], [570, 800], [500, 690]]);
        for (const [x, y, size] of [[250, 120, 1], [960, 80, 0.9], [1330, 120, 1.1], [1500, 70, 0.8], [1790, 560, 1], [60, 340, 0.8], [1720, 700, 0.9], [300, 1010, 1]]) {
            for (let petal = 0; petal < 5; petal++) {
                const turn = (petal * Math.PI * 2) / 5 + x;
                disc(context, terrain.tile, x + Math.cos(turn) * 17 * size, y + Math.sin(turn) * 11 * size, 14 * size, 10 * size, turn);
                disc(context, alpha(terrain.sail, 0.35), x + Math.cos(turn) * 19 * size, y + Math.sin(turn) * 12 * size, 4 * size, 2.5 * size);
            }
            disc(context, terrain.timber, x, y, 9 * size, 6 * size);
        }
        shape(context, terrain.wall, [[372, -10], [396, 92], [428, 120], [440, 186], [500, 214], [590, 234], [676, 216], [704, 168], [740, 148], [752, 70], [782, -10]]);
        for (const face of [
            [[372, -10], [396, 92], [446, 108], [470, -10]],
            [[440, 118], [448, 182], [520, 204], [528, 110]],
            [[660, -10], [668, 96], [738, 84], [770, -10]],
            [[656, 116], [652, 206], [692, 176], [720, 110]],
        ] as Spot[][]) shape(context, terrain.ruin, face);
        for (const [x, y, size] of [
            [372, 40, 34],
            [404, 128, 26],
            [430, 196, 22],
            [742, 160, 26],
            [776, 70, 36],
            [708, 206, 20],
        ]) disc(context, size > 25 ? terrain.canopy : terrain.crown, x, y, size);
        for (const [x, y, width] of [
            [430, 104, 56],
            [660, 112, 48],
            [450, 176, 44],
            [654, 190, 30],
        ]) block(context, terrain.moss, x, y, width, 9, 4);
        pool(context, terrain.wall, [[1300, 600], [1500, 560], [1620, 660], [1540, 790], [1330, 790]]);
        pool(context, terrain.floor, [[1316, 614], [1496, 576], [1600, 664], [1528, 776], [1342, 776]]);
    },
    detail: (context) => {
        const stream: Spot[] = [[565, 220], [520, 260], [450, 310], [440, 400]];
        line(context, terrain.reed, 50, stream);
        line(context, terrain.pool, 36, stream);
        disc(context, terrain.pool, 575, 226, 62, 20);
        context.save();
        context.translate(447, 322);
        context.rotate(0.2);
        block(context, terrain.wall, -36, -24, 72, 54, 4);
        for (let slab = -33; slab < 30; slab += 17) block(context, terrain.slab, slab, -22, 14, 44, 3);
        context.restore();
        const broken: Spot[][] = [
            [[1000, 985], [1010, 1030], [980, 1090]],
            [[1755, 165], [1800, 120], [1840, 40]],
            [[1820, 410], [1870, 440], [1950, 430]],
            [[150, 900], [90, 950], [60, 1090]],
            [[840, 180], [850, 120], [820, 40]],
        ];
        for (const corners of broken) {
            line(context, terrain.wall, 44, corners, "butt");
            context.setLineDash([17, 6]);
            line(context, terrain.ruin, 36, corners, "butt");
            context.setLineDash([]);
        }
        block(context, terrain.slab, 1010, 690, 130, 52, 6);
        block(context, terrain.pool, 1017, 696, 116, 40, 4);
        context.strokeStyle = terrain.gold;
        context.lineWidth = strokes.hair;
        for (const radius of [44, 28]) {
            context.beginPath();
            context.ellipse(1372, 462, radius, radius * 0.5, 0, 0, Math.PI * 2);
            context.stroke();
        }
    },
    landmarks: [
        { x: 1035, y: 506, room: 92, paint: (context, x, y) => pyramid(context, x, y, 0.95, 4) },
        { x: 1798, y: 985, room: 150, paint: (context, x, y) => pyramid(context, x, y, 1.5, 4) },
        ...idols.map(([x, y, size, tilt, room]) => ({ x, y, room, paint: (context: Paint) => idol(context, x, y, size, tilt) })),
        {
            x: 1618,
            y: 345,
            room: 50,
            paint: (context, x, y) => {
                pillar(context, x - 32, y, 62);
                pillar(context, x + 32, y, 62);
                block(context, terrain.slab, x - 46, y - 76, 92, 14, 3);
                block(context, terrain.gold, x - 46, y - 64, 92, 4, 0);
                block(context, terrain.moss, x - 40, y - 79, 34, 8, 4);
                block(context, terrain.moss, x - 26, y - 64, 6, 20, 3);
            },
        },
        { x: 1395, y: 722, room: 18, paint: (context, x, y) => pillar(context, x, y, 46) },
        { x: 1440, y: 690, room: 18, paint: (context, x, y) => pillar(context, x, y, 26) },
        { x: 1490, y: 655, room: 18, paint: (context, x, y) => pillar(context, x, y, 58) },
        { x: 962, y: 850, room: 18, paint: (context, x, y) => pillar(context, x, y, 70) },
        { x: 1046, y: 850, room: 18, paint: (context, x, y) => pillar(context, x, y, 52) },
        {
            x: 350,
            y: 560,
            room: 10,
            paint: (context, x, y) => {
                disc(context, terrain.shadow, x, y + 4, 42, 12);
                for (const leg of [-26, -9, 9, 26]) block(context, terrain.trunk, x + leg - 2, y - 20, 4, 24, 0);
                block(context, terrain.plank, x - 34, y - 24, 68, 6);
                house(context, x, y - 23, 0.95, terrain.timber, terrain.thatch, true);
            },
        },
        { x: 1448, y: 392, room: 30, paint: totem },
        {
            x: 1062,
            y: 664,
            room: 36,
            paint: (context, x, y) => {
                tent(context, x, y, terrain.thatch);
                shadow(context, x + 42, y, 12);
                block(context, terrain.plank, x + 32, y - 17, 21, 17, 2);
                line(context, terrain.timber, 2.5, [[x + 33, y - 16], [x + 52, y - 1]]);
                block(context, terrain.sail, x - 46, y - 5, 17, 11, 1);
                line(context, colours.danger, 2, [[x - 43, y + 2], [x - 33, y - 1]]);
            },
        },
        ...torches.map(([x, y]) => ({ x, y, room: 18, paint: torch })),
    ],
    bare: [
        [1075, 716, 78],
        [460, 320, 54],
        [1372, 462, 60],
        [575, 180, 130],
        [610, 550, 10],
        [648, 570, 10],
        [632, 604, 10],
        [690, 638, 10],
    ],
    toy: { land: lostTempleIsle, life: templeLife, lamps: templeLamps, space: spaceStone, berths },
    moving: (context, now, stir) => {
        flowing(context, now, [[548, 238], [520, 260], [476, 292]]);
        flowing(context, now, [[442, 354], [441, 372], [440, 398]]);
        for (const { x, top, foot, width } of falls) {
            block(context, "#6fd3ea", x - width / 2, top, width, foot - top, 8);
            context.strokeStyle = "rgba(255, 255, 255, 0.6)";
            context.lineWidth = 3;
            context.lineCap = "round";
            context.beginPath();
            for (let streak = 0; streak < width / 5; streak++) {
                const down = (now / 900 + streak * 0.37) % 1;
                const [left, start] = [x - width / 2 + 4 + streak * 5, top + down * (foot - top - 24)];
                context.moveTo(left, start);
                context.lineTo(left, start + 20);
            }
            context.stroke();
            for (let puff = 0; puff < 3; puff++) disc(context, "rgba(255, 255, 255, 0.55)", x + (puff - 1) * width * 0.45, foot + 2 + Math.sin(now / 400 + puff) * 2, width * 0.36, 9);
        }
        for (const [x, y, size, flower] of [
            [440, 470, 14, 1],
            [290, 470, 10, 0],
            [470, 505, 9, 0],
            [330, 790, 15, 0],
            [380, 755, 11, 1],
            [270, 760, 10, 0],
            [590, 590, 13, 1],
            [560, 640, 9, 0],
            [610, 740, 12, 0],
        ]) {
            const drift = x + Math.sin(now / 1700 + x) * 3;
            context.fillStyle = terrain.frond;
            context.beginPath();
            context.ellipse(drift, y, size, size * 0.7, 0, 0.5, Math.PI * 2);
            context.lineTo(drift, y);
            context.fill();
            if (flower) disc(context, terrain.bloom, drift - 2, y - 3, 4.5);
        }
        crocodile(context, now);
        for (const one of flamingos) flamingo(context, one, now, stir);
        for (const [x, y] of torches) flame(context, x, y - 30, now, 0.8 + stir.joy(x, y) * 0.5);
        watching(context, now, stir);
        chase(context, now);
        hippo(context, now);
        for (const side of [-1, 1]) disc(context, "#8a5a3c", 1062 + side * 5.5, 661, 4, 6, side * (0.3 + Math.sin(now / 640 + side) * 0.16));
        snore(context, 1074, 634, now);
        const sings = stir.joy(1448, 392) || now % 13000 < 4600;
        if (sings) {
            for (const top of [366, 340, 314]) block(context, ink, 1441, top + 18, 14, 3 + Math.max(0, Math.sin(now / 150 + top)) * 5, 2);
            notes(context, 1448, 306, now, "#fff1cf");
        }
        drawGlow(context, 1035, 405, 26 + Math.sin(now / 600) * 5, colours.accent);
        drawGlow(context, 1798, 828, 34 + Math.sin(now / 700) * 6, terrain.gold);
        mummy(context, now);
        for (const [x, y, beat] of [[1640, 60, 0], [860, 1010, 2200], [1880, 640, 4100], [40, 560, 5600]]) {
            if ((now + beat) % 7400 > 3600 || (now + beat) % 1900 < 130) continue;
            for (const side of [-8, 8]) disc(context, colours.warning, x + side, y, 4, 2.6);
        }
        const swing = Math.sin(now / 900) * (0.5 + stir.joy(1250, 140) * 0.3);
        const [monkeyX, monkeyY, fur] = [1250 + Math.sin(swing) * 120, 20 + Math.cos(swing) * 120, "#b57c4e"];
        line(context, "#5bb053", 4, [[1250, 0], [monkeyX, monkeyY]]);
        line(context, fur, 4.5, [[monkeyX, monkeyY - 8], [monkeyX - 7, monkeyY + 6]]);
        line(context, fur, 3.4, [[monkeyX, monkeyY + 26], [monkeyX + 12 - swing * 14, monkeyY + 38], [monkeyX + 20 - swing * 14, monkeyY + 30]]);
        disc(context, fur, monkeyX, monkeyY + 16, 9, 12);
        disc(context, "#f3d3a6", monkeyX + 1, monkeyY + 17, 5, 8);
        for (const side of [-1, 1]) disc(context, "#f3d3a6", monkeyX + side * 8.5, monkeyY, 3.4);
        disc(context, fur, monkeyX, monkeyY, 8.4);
        disc(context, "#f3d3a6", monkeyX + 1, monkeyY + 2, 5.6, 4.8);
        for (const side of [-2, 2.6]) disc(context, ink, monkeyX + 1 + side, monkeyY, 1.2);
        for (const [butterfly, x, y, colour] of [[0, 925, 645, "#5cc3ff"], [1, 1600, 380, "#ffd257"], [2, 345, 386, "#ff8fbf"]] as const) {
            const [flyX, flyY, open] = [x + Math.sin(now / 1700 + butterfly * 2) * 44, y + Math.sin(now / 1100 + butterfly) * 20, 1.5 + Math.abs(Math.sin(now / 130 + butterfly)) * 5];
            for (const side of [-1, 1]) disc(context, colour, flyX + side * open * 0.8, flyY, open, 5);
        }
        for (let fly = 0; fly < 22; fly++) {
            const [x, y] = [((fly * 331) % 1800) + 60 + Math.sin(now / 1900 + fly) * 30, (fly % 2 ? 110 : 890) + ((fly * 67) % 90) + Math.cos(now / 1500 + fly * 2) * 16];
            disc(context, alpha(colours.warning, 0.35 + 0.35 * Math.sin(now / 420 + fly * 1.7)), x, y, 3);
        }
        for (const [bird, colour] of [
            [0, "#ff5f5f"],
            [1, "#ffd257"],
        ] as const) {
            const share = (now / 24000 + bird * 0.12) % 1;
            const [x, y, flap] = [-60 + share * 2040, 110 + bird * 26 + Math.sin(share * 9) * 18, Math.sin(now / 110 + bird) * 9];
            shape(context, colour, [[x + 12, y], [x - 4, y - 4], [x - 24, y + 3], [x - 4, y + 4]]);
            shape(context, "#4fb4ff", [[x + 3, y - 1], [x - 8, y - 1], [x - 10, y - 4 - flap]]);
        }
    },
} satisfies BoardSpec;

import type { Random } from "../../Contract.ts";
import { block, disc, flame, house, jungleTree, line, luckAt, pillar, pool, shadow, shape, torch, tent } from "../../Scenery.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, strokes, terrain } from "../../Theme.ts";
import { between, seeded } from "../../Random.ts";
import { bandWidth, landWidth, shoreWidth } from "./Board.ts";
import type { BoardSpec } from "./Board.ts";
import { fallingLeaves, mist, warmRain } from "./Pieces.ts";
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

const flamingo = (context: Paint, x: number, y: number, faces: 1 | -1) => {
    disc(context, terrain.foam, x, y, 9, 3);
    line(context, terrain.bloom, 2, [[x, y], [x, y - 20]]);
    disc(context, terrain.bloom, x, y - 24, 11, 7, faces * -0.2);
    line(context, terrain.bloom, 3.5, [[x + faces * 8, y - 26], [x + faces * 19, y - 32], [x + faces * 8, y - 42], [x + faces * 15, y - 49]]);
    disc(context, terrain.bloom, x + faces * 15, y - 49, 4);
    line(context, colours.chrome, 2.5, [[x + faces * 18, y - 49], [x + faces * 22, y - 45]]);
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
    [1430, 310],
    [960, 512],
    [1110, 512],
];

const falls = [
    { x: 566, top: -10, foot: 222, width: 52 },
    { x: 628, top: 30, foot: 214, width: 20 },
] as const;

const idolFor = 3200;

const idolGold = (context: Paint, now: number, age: number) => {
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
    lamps: [[1035, 405, 70], [1798, 828, 60], [350, 520, 44], [915, 214, 36], [960, 480, 36], [1110, 480, 36], [1170, 380, 36], [1170, 480, 36], [1430, 274, 36]],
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
        { x: 1372, y: 456, room: 56, paint: (context, x, y) => idol(context, x, y, 1) },
        { x: 952, y: 758, room: 56, paint: (context, x, y) => idol(context, x, y, 0.8, -1.25) },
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
        { x: 130, y: 250, room: 40, paint: (context, x, y) => idol(context, x, y, 1.2, 0.08) },
        { x: 1100, y: 190, room: 40, paint: (context, x, y) => idol(context, x, y, 0.95, -0.1) },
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
        ...([[610, 552, 1], [648, 572, -1], [632, 606, 1], [690, 640, -1]] as const).map(([x, y, faces]) => ({ x, y, room: 10, paint: (context: Paint) => flamingo(context, x, y, faces) })),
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
    ],
    moving: (context, now) => {
        for (const { x, top, foot, width } of falls) {
            block(context, terrain.cascade, x - width / 2, top, width, foot - top, 8);
            context.strokeStyle = terrain.foam;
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
            for (let puff = 0; puff < 3; puff++) disc(context, terrain.foam, x + (puff - 1) * width * 0.45, foot + 2 + Math.sin(now / 400 + puff) * 2, width * 0.36, 9);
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
        const crocodile = 300 + Math.sin(now / 5000) * 24;
        disc(context, terrain.moss, crocodile, 690, 36, 9);
        disc(context, terrain.moss, crocodile - 36, 692, 18, 6);
        for (const eye of [-26, -14]) {
            disc(context, terrain.frond, crocodile + eye, 682, 5);
            if (now % 4200 > 160) disc(context, colours.warning, crocodile + eye, 681, 2.2);
        }
        for (const [x, y] of torches) flame(context, x, y - 30, now, 0.8);
        drawGlow(context, 1035, 405, 26 + Math.sin(now / 600) * 5, colours.accent);
        drawGlow(context, 1798, 828, 34 + Math.sin(now / 700) * 6, terrain.gold);
        for (const [x, y, beat] of [[1640, 60, 0], [860, 1010, 2200], [1880, 640, 4100], [40, 560, 5600]]) {
            if ((now + beat) % 7400 > 3600 || (now + beat) % 1900 < 130) continue;
            for (const side of [-8, 8]) disc(context, colours.warning, x + side, y, 4, 2.6);
        }
        const swing = Math.sin(now / 900) * 0.5;
        const [monkeyX, monkeyY] = [1250 + Math.sin(swing) * 120, 20 + Math.cos(swing) * 120];
        line(context, terrain.frond, 4, [[1250, 0], [monkeyX, monkeyY]]);
        line(context, terrain.trunk, 4, [[monkeyX, monkeyY - 8], [monkeyX - 7, monkeyY + 6]]);
        disc(context, terrain.trunk, monkeyX, monkeyY + 16, 9, 12);
        disc(context, terrain.trunk, monkeyX, monkeyY, 8);
        disc(context, terrain.plaster, monkeyX + 1, monkeyY + 2, 5, 4.5);
        line(context, terrain.trunk, 3, [[monkeyX, monkeyY + 26], [monkeyX + 12 - swing * 14, monkeyY + 38], [monkeyX + 20 - swing * 14, monkeyY + 30]]);
        for (const [butterfly, x, y, colour] of [[0, 900, 620, terrain.macaw], [1, 1600, 380, terrain.gold], [2, 330, 360, terrain.bloom]] as const) {
            const [flyX, flyY, open] = [x + Math.sin(now / 1700 + butterfly * 2) * 44, y + Math.sin(now / 1100 + butterfly) * 20, 1.5 + Math.abs(Math.sin(now / 130 + butterfly)) * 5];
            for (const side of [-1, 1]) disc(context, colour, flyX + side * open * 0.8, flyY, open, 5);
        }
        for (let fly = 0; fly < 22; fly++) {
            const [x, y] = [((fly * 331) % 1800) + 60 + Math.sin(now / 1900 + fly) * 30, (fly % 2 ? 110 : 890) + ((fly * 67) % 90) + Math.cos(now / 1500 + fly * 2) * 16];
            disc(context, alpha(colours.warning, 0.35 + 0.35 * Math.sin(now / 420 + fly * 1.7)), x, y, 3);
        }
        for (const [bird, colour] of [
            [0, colours.danger],
            [1, terrain.gold],
        ] as const) {
            const share = (now / 24000 + bird * 0.12) % 1;
            const [x, y, flap] = [-60 + share * 2040, 110 + bird * 26 + Math.sin(share * 9) * 18, Math.sin(now / 110 + bird) * 9];
            shape(context, colour, [[x + 12, y], [x - 4, y - 4], [x - 24, y + 3], [x - 4, y + 4]]);
            shape(context, terrain.macaw, [[x + 3, y - 1], [x - 8, y - 1], [x - 10, y - 4 - flap]]);
        }
    },
} satisfies BoardSpec;

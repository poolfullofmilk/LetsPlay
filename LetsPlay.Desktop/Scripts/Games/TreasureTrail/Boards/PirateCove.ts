import { clamp } from "../../Geometry.ts";
import { block, church, coveTree, disc, flame, house, line, ring, road, rocks, shadow, shape, smoke } from "../../Scenery.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { alpha, colours, drawGlow, drawStill, ease, strokes, terrain } from "../../Theme.ts";
import { coveLamps, coveLife } from "../../Toy/CoveLife.ts";
import { berths, coveSpace, pirateIsle } from "../../Toy/PirateIsle.ts";
import { bandWidth, landWidth, shoreWidth } from "./Board.ts";
import type { BoardSpec, Stir } from "./Board.ts";
import { bird, campfire, cloudShadows, day, folk, gustAt, ship, shy, tide } from "./Pieces.ts";
import { ferry } from "./Tricks.ts";

const rowboat = (context: Paint, x: number, y: number, tilt = 0) => {
    disc(context, terrain.foam, x, y + 3, 25, 11, tilt);
    disc(context, day.trunk, x, y, 22, 9, tilt);
    disc(context, day.timber, x, y - 1, 17, 5, tilt);
};

const tower = (context: Paint, x: number, y: number, height: number) => {
    block(context, terrain.slab, x - 14, y - height, 28, height, 3);
    block(context, terrain.shadow, x + 3, y - height, 11, height, 3);
    for (const tooth of [-16, -5, 6]) block(context, terrain.slab, x + tooth, y - height - 9, 8, 11, 1);
    block(context, colours.chrome, x - 2, y - height + 14, 4, 11, 2);
};

const sheep = (context: Paint, now: number, stir: Stir) => {
    for (const [x, y] of [[214, 545], [207, 562], [200, 579]]) block(context, day.plank, x - 2, y - 17, 4, 18, 1.5);
    for (const up of [13, 6]) line(context, day.plank, 3, [[214, 545 - up], [200, 579 - up]]);
    for (let each = 0; each < 3; each++) {
        const trip = now / 8000;
        const crossed = clamp((trip % 1) * 8 - 0.6 - each * 0.8, 0, 1);
        const faces = Math.floor(trip) % 2 ? -1 : 1;
        const [x, y] = [212 - each * 6 + faces * (crossed - 0.5) * [48, 82, 54][each], 548 + each * 17];
        const hop = Math.sin(crossed * Math.PI) * 21 + Math.abs(Math.sin(now / 160 + each)) * stir.joy(x, y) * 12;
        const graze = crossed % 1 ? 0 : Math.max(0, Math.sin(now / 1100 + each * 2)) * 6;
        disc(context, "rgba(0, 0, 0, 0.2)", x, y, 13, 4);
        drawStill(context, `pirateCove sheep ${each}`, [x, y - hop, 34, 36, 10], (still) => {
            for (const leg of [-6, 4]) block(still, "#3b3540", leg, -7, 3, 7, 1);
            for (const [along, up, reach] of [[-7, 10, 6], [7, 10, 6], [-3, 14, 6.5], [4, 14.5, 6 + each * 0.5], [0, 10, 8]]) disc(still, ["#ffffff", "#fff4e2", "#e9edf6"][each], along, -up, reach);
        });
        disc(context, "#3b3540", x + faces * 12, y - hop - 12 + graze, 4.8, 4.2);
        disc(context, "#ffffff", x + faces * 12.6, y - hop - 13 + graze, 1.2);
    }
};

const crow = (context: Paint, [restX, restY]: Spot, now: number, stir: Stir) => {
    const gone = shy(stir.since(restX, restY + 34));
    const [x, y] = [restX + gone * 84, restY - gone * 74];
    if (gone) {
        context.save();
        context.globalAlpha *= 1 - gone;
        bird(context, "#2b2836", x, y, Math.sin(now / 45) * 8);
        return context.restore();
    }
    const peck = Math.max(0, Math.sin(now / 640)) ** 10 * 5;
    disc(context, "#2b2836", x, y, 5.6, 4, -0.35);
    line(context, "#2b2836", 3.2, [[x - 4, y + 2], [x - 9, y + 5]]);
    disc(context, "#2b2836", x + 5, y - 4 + peck, 3.3);
    line(context, "#ffb52e", 2, [[x + 7.5, y - 4 + peck], [x + 11, y - 3 + peck]]);
    disc(context, "#ffffff", x + 5.8, y - 5 + peck, 1);
};

const digger = (context: Paint, now: number, stir: Stir) => {
    const age = now % 11000;
    const digs = age < 7000;
    const beat = (age / 1000) % 1;
    const lift = digs ? Math.sin(beat * Math.PI) ** 2 : 0;
    const [x, y] = [1362, 354];
    const hop = Math.abs(Math.sin(now / 150)) * stir.joy(x, y) * 13;
    const at = (alongX: number, up: number): Spot => [x + alongX, y - up - hop];
    disc(context, "rgba(0, 0, 0, 0.2)", x, y, 11, 4);
    for (const leg of [-4, 2]) block(context, "#3d3a55", x + leg, y - 8 - hop, 4, 8, 1.5);
    const bend = digs ? -5 + lift * 4 : 0;
    line(context, "#ffffff", 11, [at(0, 10), at(bend, 19)]);
    for (const up of [11, 16]) line(context, "#ff6b6b", 2.4, [at(-5 + bend * 0.5, up), at(5 + bend * 0.5, up)]);
    disc(context, "#f6cfa4", ...at(bend * 1.5, 27), 6);
    shape(context, "#ff5f6d", [at(bend * 1.5 - 7, 28), at(bend * 1.5 - 4, 34), at(bend * 1.5 + 4, 34), at(bend * 1.5 + 7, 28)], 4);
    disc(context, "#ff5f6d", ...at(bend * 1.5 + 8, 28), 2.4);
    disc(context, "#2b2836", ...at(bend * 1.5 - 3, 26), 1.5);
    if (digs) {
        const [tipX, tipY] = at(-24 + lift * 8, -1 + lift * 13);
        line(context, day.trunk, 3, [at(5, 21), [tipX + 4, tipY - 3]]);
        disc(context, "#dfe6ee", tipX, tipY, 5, 3.6, 0.7);
        for (const reach of [0, 1, 2]) if (beat > 0.4) disc(context, day.sand, tipX + (beat - 0.4) * (28 + reach * 16), tipY - Math.sin((beat - 0.4) * 5.2) * (22 + reach * 6), 2.8 * (1.4 - beat));
        return;
    }
    const thrown = clamp((age - 8700) / 900, 0, 1);
    const [bootX, bootY] = [x + thrown * 40, y - 46 - Math.sin(thrown * Math.PI) * 34 + thrown * thrown * 86];
    if (thrown < 1) {
        context.save();
        context.translate(bootX, bootY);
        context.rotate(thrown * 7);
        block(context, "#8a5a3c", -5, -9, 7, 13, 2);
        block(context, "#8a5a3c", -5, 0, 14, 6, 3);
        context.restore();
        if (!thrown) for (const side of [-1, 1]) line(context, "#f6cfa4", 3, [at(side * 5, 18), at(side * 6, 38)]);
        return;
    }
    const rippled = clamp((age - 9600) / 1200, 0, 1);
    ring(context, alpha("#ffffff", 0.7 * (1 - rippled)), 2.4, x + 40, y + 40, 5 + rippled * 20, 2 + rippled * 9);
};

const bunting = (context: Paint, now: number) => {
    const at = (share: number): Spot => [488 + share * 52, 422 - share * 20 + Math.sin(share * Math.PI) * 9];
    line(context, "#fff6e0", 1.6, [at(0), at(0.5), at(1)].map(([x, y], index) => [x, y + (index === 1 ? 5 : 0)] as const));
    for (const [index, tone] of ["#ff6b6b", "#ffd166", "#4fc3f7", "#ff9f43", "#7ee081"].entries()) {
        const [x, y] = at((index + 0.6) / 5.2);
        const blown = gustAt(now, x) * (6 + Math.sin(now / 90 + index) * 3) + Math.sin(now / 700 + index) * 1.2;
        shape(context, tone, [[x - 4, y], [x + 4, y], [x + blown, y + 11]], 1);
    }
};

const juggled = (context: Paint, [left, right]: readonly [Spot, Spot], now: number) => {
    for (const lead of [0, 900]) {
        const toss = ((now % 19000) - lead) / 1800;
        if (toss < 0 || toss >= 4) continue;
        const [from, to] = Math.floor(toss) % 2 ? [right, left] : [left, right];
        const share = toss % 1;
        const [x, y] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share - Math.sin(share * Math.PI) * 58];
        context.save();
        context.globalAlpha *= Math.min(1, toss * 6, (4 - toss) * 6);
        context.translate(x, y);
        context.rotate(toss * 5);
        block(context, day.trunk, -7, -9, 14, 18, 5);
        for (const band of [-5, 3]) block(context, "#5b5f73", -7.4, band, 14.8, 2.4, 0);
        context.restore();
    }
};

const kraken = (context: Paint, now: number) => {
    const [skin, light] = ["#a8508a", "#ff9fcf"];
    const tips = [[-26, 46, 0], [0, 66, 1.4], [27, 40, 2.6]].map(([reach, high, beat]): Spot => {
        const sway = Math.sin(now / 1100 + beat) * 9;
        const [rootX, rootY] = [1112 + reach, 618 + Math.abs(reach) * 0.2];
        disc(context, terrain.foam, rootX, rootY, 15, 6);
        line(context, skin, 11, [[rootX, rootY], [rootX - 6, rootY - high * 0.6], [rootX + 6 + sway, rootY - high], [rootX + 20 + sway * 1.6, rootY - high * 0.82]]);
        line(context, light, 3, [[rootX + 4, rootY - 6], [rootX - 1, rootY - high * 0.6], [rootX + 9 + sway, rootY - high + 6]]);
        return [rootX + 20 + sway * 1.6, rootY - high * 0.82 - 6];
    });
    juggled(context, [tips[0], tips[2]], now);
};

const people = (context: Paint, [one, other]: readonly [Spot, Spot], now: number, stir: Stir) => {
    folk(context, ...one, "#4fa3ff", "#ffd166", now, stir.joy(...one));
    folk(context, ...other, "#ff8f6b", "#7a5638", now, stir.joy(...other));
};

const barrel = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 9);
    block(context, terrain.trunk, x - 8, y - 20, 16, 20, 5);
    for (const band of [-16, -7]) block(context, terrain.crag, x - 8.5, y + band, 17, 2.5, 0);
    disc(context, terrain.plank, x, y - 19, 7, 2.5);
};

export default {
    id: "pirateCove",
    title: "Pirate Cove",
    song: "shanty",
    trick: ferry,
    events: [
        { kind: "coins", name: "Gold Rain", soon: "The ship fires gold onto the marked spaces next round", log: "The Ship Fired Gold", from: [1256, 660] },
        { kind: "gems", name: "High Tide", soon: "The sea washes 2 more gems ashore next round", log: "The Tide Brought Gems", paint: tide },
    ],
    junctions: {
        fort: [185, 235],
        market: [430, 175],
        chapel: [635, 287],
        well: [390, 385],
        mill: [145, 520],
        crossing: [415, 600],
        farm: [205, 785],
        beach: [470, 890],
        dock: [655, 705],
        headland: [840, 900],
        wreck: [1425, 830],
        point: [1735, 885],
        eastBeach: [1790, 625],
        reef: [1515, 575],
        skull: [1140, 440],
        sandbar: [905, 570],
        cay: [1320, 295],
        atoll: [1640, 325],
        camp: [300, 972],
    },
    trails: [
        { from: "market", to: "fort" },
        { from: "market", to: "chapel" },
        { from: "market", to: "well" },
        { from: "well", to: "chapel" },
        { from: "fort", to: "mill", bends: [[110, 380]] },
        { from: "mill", to: "well" },
        { from: "well", to: "crossing" },
        { from: "mill", to: "farm", bends: [[130, 660]] },
        { from: "crossing", to: "farm" },
        { from: "crossing", to: "dock" },
        { from: "chapel", to: "dock", bends: [[690, 480]] },
        { from: "farm", to: "beach" },
        { from: "beach", to: "dock" },
        { from: "beach", to: "headland", bends: [[650, 960]] },
        { from: "headland", to: "wreck", bends: [[1010, 960], [1230, 930]] },
        { from: "wreck", to: "point", bends: [[1590, 930]] },
        { from: "point", to: "eastBeach", bends: [[1835, 770]] },
        { from: "wreck", to: "reef" },
        { from: "reef", to: "eastBeach" },
        { from: "dock", to: "sandbar", bridge: true },
        { from: "sandbar", to: "headland", bridge: true },
        { from: "sandbar", to: "skull", bridge: true },
        { from: "skull", to: "reef", bridge: true },
        { from: "skull", to: "cay", bridge: true },
        { from: "cay", to: "atoll", bridge: true },
        { from: "atoll", to: "eastBeach", bridge: true },
        { from: "atoll", to: "reef", bridge: true },
    ],
    fills: [
        ["fort", "market", "well", "mill", [110, 380]],
        ["market", "chapel", "well"],
        ["mill", "well", "crossing", "farm", [130, 660]],
        ["well", "chapel", [690, 480], "dock", "crossing"],
        ["crossing", "dock", "beach", "farm"],
        ["wreck", "reef", "eastBeach", [1835, 770], "point", [1590, 930]],
    ],
    scraps: [
        [[-200, -200], [420, -200], [330, 0], [250, 170], [130, 420], [120, 720], [280, 880], [375, 1010], [420, 1250], [-200, 1250]],
        [[1850, 442], [1866, 442], [1858, 450]],
    ],
    start: "camp",
    lane: { from: "camp", to: "farm", bends: [[190, 985], [125, 880]] },
    lair: "skull",
    portals: [[[125, 660], [1840, 760]]],
    die: [842, 424],
    homes: {
        gift: [[430, 250], [520, 210], [560, 330], [480, 650], [590, 790], [1480, 700], [1650, 940], [1330, 900], [1050, 960], [1480, 300], [280, 550], [1810, 700], [760, 640], [1640, 450]],
        lucky: [[130, 300], [330, 870], [730, 930], [1010, 500], [1230, 380], [1590, 880], [1680, 600], [1390, 500], [300, 200]],
        again: [[250, 430], [660, 550], [530, 640], [1180, 940], [860, 760], [1530, 830], [1750, 470], [130, 650], [410, 480]],
        heal: [[540, 240], [180, 700], [560, 920], [1820, 780], [1400, 880]],
    },
    sea: "rgba(255, 255, 255, 0.55)",
    birds: ["#ffffff", "#ffffff", "#dfe9ef"],
    sheds: "#b6f28a",
    ground: {
        open: terrain.water,
        bands: [
            { colour: terrain.shoal, width: 300 },
            { colour: terrain.shallows, width: bandWidth },
            { colour: terrain.surf, width: shoreWidth + 12 },
            { colour: terrain.sand, width: shoreWidth },
            { colour: terrain.grass, width: landWidth },
        ],
        patch: terrain.meadow,
        tuft: terrain.tuft,
        speck: "rgba(255, 255, 255, 0.2)",
        trail: terrain.sand,
    },
    grow: {
        most: 110,
        tree: coveTree,
        stone: rocks,
    },
    weather: cloudShadows,
    lamps: [[468, 440, 34], [560, 420, 34], [614, 508, 34], [480, 566, 34], [572, 576, 34], [480, 268, 44], [250, 330, 60], [50, 284, 30], [1558, 708, 34], [1580, 824, 34], [1660, 680, 110], [1857, 376, 70], [1256, 690, 40]],
    under: (context) => {
        for (const [x, y, radiusX, radiusY, tilt] of [
            [1120, 120, 420, 90, 0.08],
            [1250, 690, 190, 110, 0],
            [560, 1060, 420, 60, 0],
        ]) disc(context, terrain.deep, x, y, radiusX, radiusY, tilt);
        for (const [x, y] of [
            [1030, 330],
            [1060, 345],
            [1465, 200],
            [1490, 212],
            [820, 420],
            [1000, 800],
            [1030, 812],
            [1880, 560],
        ] as const) {
            disc(context, terrain.foam, x, y, 19, 9);
            disc(context, terrain.crag, x, y - 3, 11, 7);
        }
    },
    detail: (context) => {
        for (const [x, y, tilt, colour] of [
            [212, 645, -0.2, terrain.crop],
            [40, 700, 0.12, terrain.field],
            [46, 620, 0.12, terrain.crop],
        ] as const) {
            context.save();
            context.translate(x, y);
            context.rotate(tilt);
            block(context, colour, -34, -24, 68, 48, 5);
            for (let row = 0; row < 5; row++) block(context, terrain.shadow, -30, -19 + row * 9, 60, 3, 1);
            context.restore();
        }
        const lane = (corners: readonly Spot[], width = 13) => road(context, terrain.lane, width, corners);
        lane([[-20, 330], [40, 350], [78, 420], [60, 500], [-20, 520]]);
        lane([[-20, 845], [60, 830], [110, 890], [190, 930], [200, 1000], [160, 1090]]);
        lane([[90, -10], [110, 70], [60, 160], [30, 240]]);
        lane([[455, 470], [520, 520], [590, 480], [610, 400]]);
        lane([[520, 520], [535, 590], [575, 640]]);
        lane([[250, 300], [290, 350], [270, 420]]);
        lane([[1595, 665], [1600, 740], [1640, 790], [1610, 850]], 10);
        disc(context, terrain.lane, 525, 515, 38, 22);
        disc(context, terrain.slab, 525, 512, 13, 8);
        disc(context, terrain.shallows, 525, 511, 9, 5);
    },
    landmarks: [
        {
            x: 262,
            y: 366,
            room: 72,
            paint: (context, x, y) => {
                shadow(context, x, y, 66);
                tower(context, x - 46, y - 14, 46);
                tower(context, x + 46, y - 14, 46);
                block(context, terrain.slab, x - 46, y - 36, 92, 36);
                block(context, terrain.shadow, x - 46, y - 8, 92, 8, 0);
                for (let tooth = -42; tooth < 40; tooth += 16) block(context, terrain.slab, x + tooth, y - 43, 9, 9, 1);
                block(context, terrain.timber, x - 10, y - 24, 20, 24, 8);
                tower(context, x, y - 34, 32);
                block(context, terrain.trunk, x - 1, y - 104, 3, 30, 0);
            },
        },
        { x: 492, y: 300, room: 48, paint: (context, x, y) => church(context, x, y, 0.8, terrain.plaster, terrain.tile) },
        {
            x: 292,
            y: 592,
            room: 58,
            paint: (context, x, y) => {
                shadow(context, x, y, 26);
                shape(context, terrain.plaster, [
                    [x - 20, y],
                    [x - 12, y - 54],
                    [x + 12, y - 54],
                    [x + 20, y],
                ]);
                shape(context, terrain.tile, [
                    [x - 16, y - 52],
                    [x, y - 72],
                    [x + 16, y - 52],
                ]);
                block(context, terrain.timber, x - 5, y - 16, 10, 16);
            },
        },
        { x: 470, y: 455, room: 46, paint: (context, x, y) => house(context, x, y, 0.8, terrain.plaster, terrain.tile) },
        { x: 560, y: 438, room: 48, paint: (context, x, y) => house(context, x, y, 0.9, terrain.plaster, terrain.slate, true) },
        { x: 615, y: 525, room: 46, paint: (context, x, y) => house(context, x, y, 0.8, terrain.plaster, terrain.tile) },
        { x: 572, y: 592, room: 48, paint: (context, x, y) => house(context, x, y, 0.85, terrain.plaster, terrain.tile, true) },
        { x: 480, y: 580, room: 46, paint: (context, x, y) => house(context, x, y, 0.75, terrain.plaster, terrain.slate) },
        { x: 52, y: 300, room: 36, paint: (context, x, y) => house(context, x, y, 0.8, terrain.plaster, terrain.tile) },
        { x: 28, y: 470, room: 36, paint: (context, x, y) => house(context, x, y, 0.7, terrain.plaster, terrain.slate) },
        {
            x: 1660,
            y: 780,
            room: 62,
            paint: (context, x, y) => {
                disc(context, terrain.meadow, x, y + 6, 52, 22);
                shadow(context, x, y, 24);
                shape(context, terrain.sail, [
                    [x - 17, y],
                    [x - 10, y - 86],
                    [x + 10, y - 86],
                    [x + 17, y],
                ]);
                for (const [top, half] of [
                    [-70, 11.5],
                    [-42, 14],
                    [-14, 16],
                ]) block(context, colours.danger, x - half, y + top, half * 2, 13, 0);
                block(context, terrain.timber, x - 14, y - 92, 28, 7);
                block(context, colours.chrome, x - 8, y - 108, 16, 16);
                shape(context, colours.danger, [
                    [x - 12, y - 107],
                    [x, y - 122],
                    [x + 12, y - 107],
                ]);
            },
        },
        { x: 1560, y: 725, room: 44, paint: (context, x, y) => house(context, x, y, 0.75, terrain.timber, terrain.thatch) },
        { x: 1580, y: 840, room: 44, paint: (context, x, y) => house(context, x, y, 0.7, terrain.timber, terrain.thatch, true) },
        {
            x: 1858,
            y: 455,
            room: 80,
            paint: (context, x, y) => {
                shape(context, terrain.crag, [
                    [x - 58, y],
                    [x - 16, y - 78],
                    [x + 14, y - 78],
                    [x + 62, y],
                ]);
                shape(context, terrain.shadow, [
                    [x + 4, y],
                    [x + 2, y - 78],
                    [x + 14, y - 78],
                    [x + 62, y],
                ]);
                disc(context, terrain.lava, x - 1, y - 78, 15, 5);
                line(context, terrain.lava, 5, [
                    [x - 6, y - 76],
                    [x - 10, y - 56],
                    [x - 4, y - 44],
                    [x - 12, y - 26],
                ]);
            },
        },
        {
            x: 1300,
            y: 975,
            room: 60,
            paint: (context, x, y) => {
                context.save();
                context.translate(x, y);
                context.rotate(-0.16);
                disc(context, terrain.foam, 0, 6, 62, 14);
                shape(context, terrain.timber, [[-54, -26], [-44, -3], [-26, 7], [-8, 8], [2, -6], [10, 8], [32, 6], [47, -5], [56, -20], [30, -14], [18, -4], [2, -16], [-18, -12]], 6);
                line(context, terrain.trunk, 5, [[-20, -8], [-32, -54]]);
                shape(context, terrain.sail, [[-30, -50], [-4, -40], [-12, -26], [-24, -24]]);
                context.restore();
            },
        },
        {
            x: 1140,
            y: 382,
            room: 10,
            paint: (context, x, y) => {
                disc(context, terrain.rock, x, y - 22, 24, 20);
                block(context, terrain.rock, x - 13, y - 12, 26, 15, 4);
                for (const side of [-9, 9]) disc(context, colours.chrome, x + side, y - 20, 6, 7);
                for (const tooth of [-7, 0, 7]) block(context, colours.chrome, x + tooth - 1, y - 4, 2, 7, 0);
            },
        },
        {
            x: 352,
            y: 382,
            room: 20,
            paint: (context, x, y) => {
                shadow(context, x, y, 15);
                line(context, colours.chrome, 9, [[x - 8, y - 9], [x + 16, y - 17]], "butt");
                disc(context, terrain.trunk, x - 4, y - 6, 7);
                disc(context, terrain.plank, x - 4, y - 6, 3);
                for (const [ballX, ballY] of [[-22, 0], [-30, 0], [-26, -6]]) disc(context, colours.chrome, x + ballX, y + ballY - 3, 4);
            },
        },
        {
            x: 250,
            y: 636,
            room: 14,
            paint: (context, x, y) => {
                line(context, terrain.trunk, 3, [[x, y], [x, y - 34]]);
                line(context, terrain.trunk, 3, [[x - 14, y - 24], [x + 14, y - 24]]);
                shape(context, terrain.tile, [[x - 12, y - 27], [x + 12, y - 27], [x + 6, y - 10], [x - 6, y - 10]]);
                disc(context, terrain.thatch, x, y - 33, 5.5);
                shape(context, terrain.timber, [[x - 10, y - 36], [x - 4, y - 46], [x + 5, y - 45], [x + 10, y - 36]]);
            },
        },
        {
            x: 1596,
            y: 668,
            room: 30,
            paint: (context, x, y) => {
                campfire(context, x, y);
                barrel(context, x + 30, y - 2);
                barrel(context, x + 44, y + 5);
                line(context, terrain.trunk, 9, [[x - 40, y + 4], [x - 22, y + 12]]);
            },
        },
        {
            x: 1334,
            y: 352,
            room: 10,
            paint: (context, x, y) => {
                disc(context, terrain.sand, x, y, 20, 10);
                for (const lean of [-1, 1]) line(context, colours.danger, 5, [[x - 10, y - 5 * lean], [x + 10, y + 5 * lean]]);
            },
        },
        {
            x: 948,
            y: 618,
            room: 24,
            paint: (context, x, y) => {
                shadow(context, x, y, 18);
                block(context, terrain.timber, x - 16, y - 17, 32, 18, 3);
                block(context, terrain.gold, x - 16, y - 22, 32, 10, 4);
                disc(context, colours.warning, x, y - 10, 3);
            },
        },
    ],
    bare: [
        [525, 520, 60],
        [212, 650, 56],
        [45, 660, 80],
        [1610, 790, 30],
        [204, 548, 18],
        [232, 568, 18],
        [196, 580, 18],
    ],
    toy: {
        land: pirateIsle,
        life: coveLife,
        lamps: coveLamps,
        berths,
        space: coveSpace,
    },
    moving: (context, now, stir) => {
        const share = (now / 70000 + 0.35) % 1;
        const [x, y] = [1960 - share * 1220, 158 + Math.sin(now / 1100) * 2];
        context.globalAlpha = Math.min(1, share * 12, (1 - share) * 8);
        for (const [behind, width] of [
            [78, 34],
            [124, 26],
            [160, 16],
        ]) line(context, terrain.foam, 3, [[x + behind, y + 9], [x + behind + width, y + 12]]);
        ship(context, x, y, 0.62, -1, colours.warning, day);
        context.globalAlpha = 1;
        const rock = 690 + Math.sin(now / 900) * 3;
        const salute = stir.joy(1250, 690);
        disc(context, terrain.foam, 1255, 708, 92, 13);
        ship(context, 1250, rock, 1, 1, colours.danger, day);
        if (salute) for (const [index, port] of [1214, 1236, 1258, 1280].entries()) {
            const puffed = (1 - salute) * 2.4 - index * 0.22;
            if (puffed > 0 && puffed < 1) for (const [reach, size] of [[16, 9], [30, 13], [46, 8]]) disc(context, alpha("#ffffff", 0.85 * (1 - puffed)), port + (index - 1.5) * 8 * puffed, rock + 8 + reach * ease(puffed), size * (0.5 + puffed), size * (0.4 + puffed * 0.8));
        }
        rowboat(context, 1120, 752 + Math.sin(now / 1100) * 2, 0.2);
        rowboat(context, 742, 800 + Math.sin(now / 1000) * 2, -0.5);
        kraken(context, now);
        const swum = 900 + Math.sin(now / 9000) * 70;
        const way = Math.cos(now / 9000) > 0 ? 1 : -1;
        for (let hump = 0; hump < 4; hump++) {
            const rise = 15 + Math.sin(now / 700 - hump * 1.1) * 5 - hump * 2;
            const x = swum - way * hump * 42;
            context.fillStyle = hump % 2 ? day.frond : day.moss;
            context.beginPath();
            context.ellipse(x, 262, 19 - hump * 2, Math.max(3, rise), 0, Math.PI, 0);
            context.fill();
            disc(context, terrain.foam, x, 263, 24 - hump * 2, 3.5);
        }
        const head = 220 + Math.sin(now / 700 + 1) * 4;
        line(context, day.moss, 13, [[swum + way * 26, 262], [swum + way * 38, 246], [swum + way * 34, head]]);
        disc(context, day.moss, swum + way * 42, head, 14, 9);
        disc(context, "#ffffff", swum + way * 44, head - 3, 3.4);
        disc(context, "#1c3524", swum + way * 45, head - 3, 1.7);
        disc(context, terrain.foam, swum + way * 26, 263, 14, 3.5);
        context.strokeStyle = terrain.foam;
        context.lineWidth = strokes.thin;
        for (const [radius, turn] of [
            [34, 0],
            [23, 2],
            [12, 4],
        ]) {
            const angle = now / 900 + turn;
            context.beginPath();
            context.ellipse(1050, 690, radius, radius * 0.55, 0, angle, angle + 4.2);
            context.stroke();
        }
        const angle = now / 2600;
        const [finX, finY, heads] = [1480 + Math.cos(angle) * 46, 425 + Math.sin(angle) * 18, Math.sin(angle) > 0 ? -1 : 1];
        disc(context, "rgba(16, 52, 84, 0.24)", finX, finY + 9, 36, 8);
        for (const side of [-1, 1]) line(context, terrain.foam, 2.5, [[finX - heads * 12, finY + 4], [finX - heads * 38, finY + 4 + side * 6]]);
        context.fillStyle = "#4d6c86";
        context.beginPath();
        context.moveTo(finX + heads * 14, finY + 5);
        context.quadraticCurveTo(finX + heads * 6, finY - 14, finX - heads * 9, finY - 21);
        context.quadraticCurveTo(finX - heads * 2, finY - 8, finX - heads * 10, finY + 5);
        context.fill();
        const sails = now / 2400;
        for (let blade = 0; blade < 4; blade++) {
            const way = sails + (blade * Math.PI) / 2;
            const [alongX, alongY] = [Math.cos(way), Math.sin(way)];
            line(context, day.trunk, 3, [[292, 534], [292 + alongX * 40, 534 + alongY * 40]]);
            line(context, day.sail, 9, [[292 + alongX * 14 - alongY * 5, 534 + alongY * 14 + alongX * 5], [292 + alongX * 38 - alongY * 5, 534 + alongY * 38 + alongX * 5]], "butt");
        }
        const wave = Math.sin(now / 300) * 3;
        shape(context, colours.danger, [
            [264, 262],
            [288, 268 + wave],
            [264, 275],
        ]);
        drawGlow(context, 1660, 680, 46 + Math.sin(now / 700) * 14, colours.warning);
        disc(context, colours.warning, 1660, 680, 5);
        drawGlow(context, 1857, 376, 34 + Math.sin(now / 500) * 6, colours.warning);
        smoke(context, 1857, 368, now, 1.5);
        smoke(context, 571, 396, now, 0.7);
        flame(context, 1596, 660, now, 0.8);
        for (let gull = 0; gull < 4; gull++) {
            const glide = now / 5200 + gull * 1.4;
            bird(context, "#ffffff", 810 + Math.cos(glide) * (56 + gull * 12), 420 + Math.sin(glide) * 26 - gull * 48, Math.sin(now / 180 + gull) * 4, [0.95, 0.66, 0.82, 0.74][gull]);
        }
        sheep(context, now, stir);
        crow(context, [252, 586], now, stir);
        digger(context, now, stir);
        bunting(context, now);
        people(context, [[500, 524], [552, 527]], now, stir);
        const glare = Math.sin(Math.PI * Math.min(1, (now % 13000) / 1700));
        if (glare > 0.02) for (const eye of [1131, 1149]) {
            drawGlow(context, eye, 362, 24 * glare, colours.danger);
            disc(context, alpha("#ff4d4d", glare), eye, 362, 3.4);
        }
    },
} satisfies BoardSpec;

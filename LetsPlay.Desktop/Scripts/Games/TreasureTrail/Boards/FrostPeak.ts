import type { Point } from "../../Contract.ts";
import { block, church, disc, flame, glint, house, line, mountain, pine, pool, road, rocks, shadow, shape, smoke, tent } from "../../Scenery.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, ease, strokes, terrain } from "../../Theme.ts";
import { landWidth, shoreWidth } from "./Board.ts";
import type { BoardSpec } from "./Board.ts";
import { ship, spotsAlong, skyLanterns } from "./Pieces.ts";
import { crackingIce } from "./Tricks.ts";

const iceRoad = (context: Paint, from: Point, to: Point) => {
    const { length, at } = spotsAlong(from, to);
    line(context, terrain.foam, 54, [at(0, 0), at(length, 0)]);
    line(context, terrain.pack, 46, [at(0, 0), at(length, 0)]);
    for (let walked = 46; walked < length - 30; walked += 96) {
        const [x, y] = at(walked, -34);
        block(context, terrain.trunk, x - 2, y - 24, 4, 26, 1);
        shape(context, colours.danger, [[x + 2, y - 24], [x + 16, y - 19], [x + 2, y - 14]]);
    }
};

const cabin = (context: Paint, x: number, y: number, size: number) => {
    house(context, x, y, size, terrain.timber, terrain.cap, true);
    block(context, terrain.trunk, x + 8 * size, y - 56 * size, 8 * size, 16 * size, 1);
};

const penguin = (context: Paint, x: number, y: number, size = 1) => {
    disc(context, terrain.shadow, x, y, 8 * size, 2.5 * size);
    disc(context, colours.chrome, x, y - 10 * size, 7 * size, 10 * size);
    disc(context, terrain.cap, x, y - 8 * size, 4.5 * size, 7.5 * size);
    disc(context, colours.chrome, x, y - 20 * size, 5 * size);
    shape(context, colours.warning, [[x - 2 * size, y - 20 * size], [x + 2 * size, y - 20 * size], [x, y - 16 * size]]);
};

const reindeer = (context: Paint, x: number, y: number, faces: 1 | -1) => {
    disc(context, terrain.shadow, x, y, 17, 4);
    for (const leg of [-11, -6, 6, 11]) block(context, terrain.trunk, x + leg - 1.5, y - 14, 3, 14, 0);
    disc(context, terrain.trunk, x, y - 18, 15, 8);
    line(context, terrain.trunk, 6, [[x + faces * 11, y - 20], [x + faces * 17, y - 32]]);
    disc(context, terrain.trunk, x + faces * 20, y - 34, 6, 4);
    disc(context, colours.danger, x + faces * 26, y - 34, 2);
    for (const lean of [-4, 4]) line(context, terrain.plank, 2, [[x + faces * 17, y - 37], [x + faces * 14 + lean, y - 46], [x + faces * 18 + lean * 2, y - 53]]);
};

const crystals = (context: Paint, x: number, y: number) => {
    drawGlow(context, x, y - 20, 62, colours.accent);
    for (const [along, high, lean, colour] of [[-17, 32, -9, terrain.glaze], [15, 38, 8, terrain.glaze], [0, 56, 2, terrain.cascade], [-28, 18, -8, terrain.cascade], [27, 20, 9, terrain.cascade]] as const) {
        shape(context, colour, [[x + along - 7, y], [x + along + lean - 5, y - high * 0.8], [x + along + lean, y - high], [x + along + lean + 5, y - high * 0.8], [x + along + 7, y]]);
        shape(context, alpha(terrain.cap, 0.55), [[x + along - 7, y], [x + along + lean - 5, y - high * 0.8], [x + along + lean, y - high], [x + along - 1, y]]);
    }
};

const treeLights: Spot[] = [[1597, 716], [1583, 722], [1604, 730], [1578, 738], [1592, 741], [1610, 746]];

const lift = { from: [1570, 300], to: [1850, 96] } as const;

const aurora = (context: Paint, now: number, age: number) => {
    context.save();
    context.globalAlpha *= ease(age / 2600);
    context.fillStyle = "rgba(12, 16, 48, 0.28)";
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.globalCompositeOperation = "screen";
    for (const [colour, base, tall, pace] of [
        ["52, 211, 153", 190, 190, 2600],
        ["167, 139, 250", 330, 210, 3400],
        ["56, 189, 248", 470, 200, 3000],
    ] as const) {
        const edgeAt = (x: number) => base + Math.sin(x / 260 + now / pace) * 70 + Math.sin(x / 97 - now / (pace * 0.7)) * 24;
        const fade = context.createLinearGradient(0, base - tall, 0, base + 90);
        fade.addColorStop(0, `rgba(${colour}, 0)`);
        fade.addColorStop(0.75, `rgba(${colour}, 0.34)`);
        fade.addColorStop(1, `rgba(${colour}, 0)`);
        context.fillStyle = fade;
        context.beginPath();
        for (let x = 0; x <= boardWidth; x += 32) context.lineTo(x, edgeAt(x));
        for (let x = boardWidth; x >= 0; x -= 32) context.lineTo(x, edgeAt(x + 60) - tall - Math.sin(x / 140 + now / pace) * 40);
        context.fill();
    }
    context.restore();
};

export default {
    id: "frostPeak",
    title: "Frost Peak",
    song: "frost",
    trick: crackingIce,
    events: [
        { kind: "lights", name: "Northern Lights", soon: "Every roll counts double next round", log: "The Northern Lights Came", paint: aurora },
        { kind: "sale", name: "Winter Market", soon: "Everything in the shop is half price next round", log: "The Winter Market Opened", paint: skyLanterns },
    ],
    junctions: {
        camp: [340, 925],
        lodge: [135, 760],
        sawmill: [450, 670],
        ford: [640, 870],
        bend: [862, 942],
        cliff: [190, 480],
        lake: [500, 250],
        pass: [800, 400],
        summit: [1090, 180],
        saddle: [1010, 620],
        chalet: [1190, 835],
        square: [1430, 720],
        church: [1400, 930],
        station: [1680, 915],
        terrace: [1830, 740],
        rink: [1640, 620],
        quarry: [1400, 440],
        hut: [1690, 440],
        trailhead: [92, 872],
    },
    trails: [
        { from: "camp", to: "lodge" },
        { from: "camp", to: "sawmill" },
        { from: "camp", to: "ford" },
        { from: "lodge", to: "cliff" },
        { from: "cliff", to: "sawmill" },
        { from: "cliff", to: "lake", bends: [[250, 300]] },
        { from: "lake", to: "pass", bends: [[640, 340]] },
        { from: "lake", to: "summit", bends: [[630, 125], [850, 125]] },
        { from: "sawmill", to: "pass", bridge: true },
        { from: "pass", to: "saddle" },
        { from: "pass", to: "summit" },
        { from: "ford", to: "bend" },
        { from: "bend", to: "saddle" },
        { from: "bend", to: "chalet" },
        { from: "saddle", to: "chalet" },
        { from: "chalet", to: "square" },
        { from: "chalet", to: "church" },
        { from: "square", to: "church" },
        { from: "church", to: "station" },
        { from: "station", to: "terrace" },
        { from: "square", to: "rink" },
        { from: "rink", to: "terrace" },
        { from: "square", to: "quarry" },
        { from: "quarry", to: "summit" },
        { from: "quarry", to: "hut" },
        { from: "hut", to: "terrace", bends: [[1800, 560]] },
    ],
    fills: [
        ["camp", "lodge", "cliff", "sawmill"],
        ["chalet", "square", "church"],
        ["square", "rink", "terrace", "station", "church"],
        ["square", "quarry", "hut", [1800, 560], "terrace", "rink"],
        ["bend", "saddle", "chalet"],
        ["summit", "pass", "lake", [630, 125], [850, 125]],
    ],
    start: "trailhead",
    lane: { from: "trailhead", to: "camp", bends: [[120, 985], [250, 985]] },
    lair: "summit",
    portals: [[[140, 620], [1800, 560]]],
    die: [690, 655],
    homes: {
        gift: [[1420, 800], [1500, 920], [1415, 580], [1310, 740], [1740, 500], [400, 800], [750, 900], [420, 280], [700, 370], [1740, 680], [240, 600], [950, 780], [500, 900]],
        lucky: [[640, 125], [860, 130], [320, 400], [1080, 720], [1240, 310], [1540, 440], [240, 840], [550, 640], [1760, 830]],
        again: [[220, 370], [900, 520], [620, 570], [1000, 300], [1540, 670], [1300, 880], [870, 950], [580, 310], [430, 740]],
        heal: [[400, 920], [1590, 920], [1550, 430], [330, 560], [1100, 890]],
    },
    ground: {
        open: terrain.snow,
        bands: [
            { colour: terrain.shade, width: shoreWidth + 16, drop: 34 },
            { colour: terrain.cliff, width: shoreWidth, drop: 24 },
            { colour: terrain.drift, width: shoreWidth },
            { colour: terrain.pack, width: landWidth },
        ],
        patch: terrain.powder,
        tuft: terrain.wave,
        speck: terrain.wave,
        trail: terrain.drift,
    },
    grow: {
        most: 190,
        tree: (context, x, y, size) => pine(context, x, y, size * 0.82, true),
        stone: (context, x, y, size) => rocks(context, x, y, size, terrain.crag, terrain.cap),
        woods: ({ x, y }) => Math.sin(x / 150) + Math.cos(y / 110) > -0.3,
    },
    bridge: iceRoad,
    lamps: [[498, 330, 44], [1554, 304, 44], [1580, 556, 60], [1524, 748, 44], [1680, 778, 44], [1530, 826, 44], [1624, 840, 44], [1774, 952, 44], [270, 716, 40], [336, 742, 40], [740, 790, 34]],
    under: (context) => {
        for (const [x, y, size] of [
            [380, 170, 0.8],
            [210, 190, 1.2],
            [60, 250, 1],
            [1290, 190, 0.9],
            [1430, 215, 1.1],
            [1600, 230, 1.5],
            [1740, 240, 1.1],
            [1850, 300, 1.4],
        ]) mountain(context, x, y, size);
        line(context, terrain.cap, 24, [[1742, 112], [1712, 150], [1768, 190], [1722, 236], [1660, 268]]);
        for (const side of [-5, 5]) line(context, terrain.drift, 2, [[1742 + side, 112], [1712 + side, 150], [1768 + side, 190], [1722 + side, 236], [1660 + side, 268]]);
        pool(context, terrain.ice, [[390, 500], [560, 370], [760, 440], [960, 600], [880, 860], [680, 830], [520, 760]]);
        pool(context, terrain.glaze, [[450, 510], [580, 430], [740, 490], [880, 620], [820, 790], [690, 770], [560, 690]]);
        context.strokeStyle = terrain.foam;
        context.lineWidth = strokes.hair;
        context.lineCap = "round";
        context.beginPath();
        for (const [x, y, alongX, alongY] of [
            [500, 500, 50, -26],
            [560, 470, 22, 30],
            [780, 560, 60, 34],
            [830, 590, -14, 44],
            [740, 770, 58, 16],
            [790, 785, 30, -32],
            [600, 560, 40, 10],
        ]) {
            context.moveTo(x, y);
            context.lineTo(x + alongX, y + alongY);
        }
        context.stroke();
        for (const [x, y, size] of [
            [1080, 400, 0.6],
            [1260, 420, 0.9],
            [1160, 450, 1.15],
            [50, 1040, 0.8],
            [1880, 1030, 0.9],
        ]) mountain(context, x, y, size);
    },
    detail: (context) => {
        const river: Spot[] = [[1180, 440], [1230, 520], [1180, 610], [1290, 690], [1320, 790], [1270, 900], [1320, 980], [1300, 1100]];
        line(context, terrain.bank, 58, river);
        line(context, terrain.ice, 44, river);
        line(context, terrain.glaze, 22, river);
        for (const [x, y, tilt] of [
            [1313, 776, -0.45],
            [1288, 880, 0.42],
        ]) {
            context.save();
            context.translate(x, y);
            context.rotate(tilt);
            block(context, terrain.trunk, -42, -28, 84, 56, 4);
            for (let plank = -38; plank < 36; plank += 11) block(context, terrain.plank, plank, -25, 8, 50, 1);
            context.restore();
        }
        const rails: Spot[] = [[1500, 1090], [1570, 1010], [1720, 990], [1960, 1010]];
        line(context, terrain.trunk, 30, rails, "butt");
        context.setLineDash([6, 10]);
        line(context, terrain.timber, 26, rails, "butt");
        context.setLineDash([]);
        for (const side of [-8, 8]) line(context, terrain.rock, 3, rails.map(([x, y]) => [x, y + side] as const), "butt");
        const lane = (corners: readonly Spot[]) => road(context, terrain.bank, 13, corners);
        lane([[1490, 800], [1580, 785], [1640, 800], [1700, 820]]);
        lane([[1570, 700], [1585, 785], [1580, 870]]);
        lane([[1870, 640], [1900, 610], [1960, 600]]);
        lane([[-20, 900], [60, 880], [120, 930], [190, 960], [200, 1090]]);
        disc(context, terrain.foam, 1656, 722, 48, 25);
        disc(context, terrain.glaze, 1656, 721, 43, 21);
        for (const side of [-5, 5]) line(context, terrain.foam, 2, [[620 + side, 190], [720 + side, 260], [820 + side, 215], [930 + side, 250]]);
    },
    landmarks: [
        { x: 1528, y: 850, room: 44, paint: (context, x, y) => cabin(context, x, y, 0.9) },
        { x: 1626, y: 865, room: 46, paint: (context, x, y) => cabin(context, x, y, 1) },
        { x: 1682, y: 800, room: 40, paint: (context, x, y) => cabin(context, x, y, 0.85) },
        { x: 1525, y: 765, room: 42, paint: (context, x, y) => cabin(context, x, y, 0.8) },
        { x: 1555, y: 322, room: 40, paint: (context, x, y) => cabin(context, x, y, 0.75) },
        { x: 1580, y: 578, room: 58, paint: (context, x, y) => church(context, x, y, 0.95, terrain.slab, terrain.cap, true) },
        { x: 500, y: 350, room: 10, paint: (context, x, y) => cabin(context, x, y, 0.8) },
        { x: 270, y: 730, room: 34, paint: (context, x, y) => tent(context, x, y, colours.danger) },
        { x: 335, y: 755, room: 34, paint: (context, x, y) => tent(context, x, y, terrain.gold) },
        {
            x: 740,
            y: 800,
            room: 30,
            paint: (context, x, y) => {
                shadow(context, x, y, 30);
                context.fillStyle = terrain.cap;
                context.beginPath();
                context.arc(x, y, 27, Math.PI, 0);
                context.fill();
                context.strokeStyle = terrain.capShade;
                context.lineWidth = strokes.hair;
                context.beginPath();
                context.arc(x, y, 18, Math.PI, 0);
                context.moveTo(x - 24, y - 12);
                context.lineTo(x + 24, y - 12);
                context.stroke();
                context.fillStyle = colours.chrome;
                context.beginPath();
                context.arc(x, y, 9, Math.PI, 0);
                context.fill();
            },
        },
        {
            x: 1010,
            y: 800,
            room: 34,
            paint: (context, x, y) => {
                shadow(context, x, y, 18);
                for (const [down, size] of [
                    [-12, 14],
                    [-31, 10],
                    [-45, 7],
                ]) disc(context, terrain.cap, x, y + down, size);
                block(context, colours.danger, x - 8, y - 40, 16, 4);
                block(context, colours.danger, x + 4, y - 40, 4, 14);
                block(context, colours.chrome, x - 9, y - 52, 18, 3);
                block(context, colours.chrome, x - 6, y - 62, 12, 11);
                shape(context, colours.warning, [[x, y - 47], [x + 11, y - 45], [x, y - 43]]);
            },
        },
        {
            x: 690,
            y: 690,
            room: 10,
            paint: (context, x, y) => {
                context.save();
                context.translate(x, y);
                context.rotate(0.13);
                ship(context, 0, 0, 0.72, -1, terrain.slate);
                context.restore();
                for (const [along, wide] of [[-50, 26], [-8, 34], [38, 28]]) disc(context, terrain.cap, x + along, y + 13 + along * 0.1, wide, 8);
            },
        },
        ...([[792, 640, 1], [812, 652, 0.9], [778, 660, 0.8], [830, 634, 0.85]] as const).map(([x, y, size]) => ({ x, y, room: 8, paint: (context: Paint) => penguin(context, x, y, size) })),
        {
            x: 590,
            y: 712,
            room: 10,
            paint: (context, x, y) => {
                disc(context, terrain.cap, x - 30, y + 2, 17, 8);
                disc(context, terrain.water, x - 30, y + 2, 12, 5);
                block(context, terrain.timber, x - 9, y - 12, 18, 12, 2);
                block(context, terrain.tile, x - 7, y - 32, 14, 21, 5);
                disc(context, terrain.plaster, x, y - 37, 5.5);
                block(context, terrain.slate, x - 6, y - 44, 12, 6, 3);
                line(context, terrain.trunk, 2, [[x - 6, y - 22], [x - 28, y - 34]]);
                line(context, terrain.cap, 1, [[x - 28, y - 34], [x - 30, y + 2]]);
            },
        },
        ...([[614, 256, 1], [662, 226, -1], [704, 268, 1]] as const).map(([x, y, faces]) => ({ x, y, room: 24, paint: (context: Paint) => reindeer(context, x, y, faces) })),
        { x: 1135, y: 560, room: 30, paint: crystals },
        { x: 1300, y: 632, room: 10, paint: (context, x, y) => crystals(context, x, y) },
        {
            x: 1594,
            y: 752,
            room: 26,
            paint: (context, x, y) => {
                shadow(context, x, y, 22);
                for (const [top, half, foot] of [[-34, 24, -4], [-46, 18, -20], [-56, 12, -34]]) shape(context, terrain.pine, [[x, y + top], [x + half, y + foot], [x - half, y + foot]]);
                glint(context, colours.warning, x, y - 58, 9);
                for (const [along, colour] of [[-20, colours.danger], [-10, terrain.macaw], [18, terrain.gold]] as const) block(context, colour, x + along, y - 7, 9, 8, 1);
            },
        },
        { x: 1775, y: 972, room: 30, paint: (context, x, y) => house(context, x, y, 0.8, terrain.plaster, colours.danger, true) },
    ],
    bare: [
        [1290, 780, 60],
        [1290, 900, 60],
        [1210, 560, 60],
        [1250, 640, 50],
        [1656, 722, 66],
        [1600, 795, 40],
        [600, 560, 190],
        [780, 640, 190],
        [1170, 380, 170],
        [303, 800, 34],
        [60, 250, 110],
        [210, 190, 120],
        [380, 170, 90],
        [1300, 190, 100],
        [1430, 215, 120],
        [1600, 230, 150],
        [1780, 230, 150],
        [1870, 320, 100],
        [1720, 1000, 180],
        [1530, 1040, 80],
        [50, 1000, 90],
        [1880, 1000, 80],
    ],
    moving: (context, now) => {
        for (const [band, colour] of [
            [0, colours.good],
            [1, colours.accent],
            [2, colours.good],
        ] as const) {
            context.strokeStyle = alpha(colour, 0.07);
            context.lineWidth = 34 - band * 7;
            context.lineCap = "round";
            context.beginPath();
            for (let x = 40; x <= 1880; x += 80) {
                const y = 60 + band * 24 + Math.sin(x / 210 + now / 2400 + band) * 14;
                if (x === 40) context.moveTo(x, y);
                else context.lineTo(x, y);
            }
            context.stroke();
        }
        treeLights.forEach(([x, y], light) => disc(context, alpha([colours.danger, colours.warning, colours.accent][light % 3], 0.55 + 0.45 * Math.sin(now / 500 + light * 2)), x, y, 2.8));
        const run = (now / 9000) % 1;
        const slope: Spot[] = [[1742, 112], [1727, 150], [1740, 172], [1745, 210], [1708, 246], [1660, 268]];
        const leg = Math.min(slope.length - 2, Math.floor(run * (slope.length - 1)));
        const part = run * (slope.length - 1) - leg;
        const [skierX, skierY] = [0, 1].map((axis) => slope[leg][axis] + (slope[leg + 1][axis] - slope[leg][axis]) * part);
        line(context, colours.chrome, 2, [[skierX - 7, skierY + 2], [skierX + 7, skierY + 4]]);
        block(context, terrain.macaw, skierX - 3, skierY - 10, 6, 12, 2);
        disc(context, terrain.tile, skierX, skierY - 13, 3.5);
        const slid = 740 + Math.sin(now / 3800) * 70;
        disc(context, colours.chrome, slid, 745, 12, 5);
        disc(context, terrain.cap, slid, 747, 9, 3);
        disc(context, colours.chrome, slid + (Math.cos(now / 3800) > 0 ? 12 : -12), 743, 4.5);
        const [from, to] = [lift.from, lift.to];
        for (const side of [-12, 12]) {
            line(context, terrain.crag, 2, [[from[0] + side, from[1]], [to[0] + side, to[1]]]);
            for (let chair = 0; chair < 5; chair++) {
                const gone = (now / 30000 + chair / 5) % 1;
                const share = side > 0 ? gone : 1 - gone;
                const [x, y] = [from[0] + side + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
                line(context, terrain.crag, 2, [[x, y], [x, y + 11]]);
                block(context, colours.danger, x - 6, y + 11, 12, 7, 2);
            }
        }
        const turn = now / 1500;
        const [skaterX, skaterY] = [1656 + Math.cos(turn) * 28, 719 + Math.sin(turn) * 11];
        block(context, terrain.tile, skaterX - 3, skaterY - 14, 6, 11, 2);
        disc(context, terrain.plaster, skaterX, skaterY - 17, 3.5);
        for (const [x, y, size] of [
            [1539, 795, 0.7],
            [1638, 805, 0.8],
            [1692, 748, 0.7],
            [1535, 716, 0.6],
            [510, 302, 0.7],
        ]) smoke(context, x, y, now, size);
        flame(context, 303, 790, now, 0.9);
        const along = (now / 26000) % 1;
        for (let car = 0; car < 4 && along < 0.5; car++) {
            const x = 1990 - along * 2 * 620 + car * 46;
            if (x < 1600) continue;
            context.globalAlpha = Math.min(1, (x - 1600) / 70);
            const y = 996 + ((x - 1600) / 360) * 4;
            block(context, car ? terrain.tile : colours.chrome, x - 20, y - 26, 40, 22, 4);
            for (const window of [-11, 1]) block(context, colours.warning, x + window, y - 21, 9, 7, 1);
        }
        context.globalAlpha = 1;
        context.fillStyle = terrain.foam;
        context.beginPath();
        for (let flake = 0; flake < 70; flake++) {
            const fall = (now / (9000 + (flake % 7) * 900) + flake * 0.37) % 1;
            const x = (flake * 197.3 + Math.sin(now / 2000 + flake) * 24) % boardWidth;
            context.roundRect(x, fall * boardHeight, 3, 3, 1.5);
        }
        context.fill();
    },
} satisfies BoardSpec;

// Treasure Trail's Scenery: Still Ground Painted Once, Then Moving Things
import type { Point, Random } from "../Contract.ts";
import { seeded } from "../Random.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, drawLayer, strokes, terrain } from "../Theme.ts";
import { block, church, disc, flame, house, line, mountain, pillar, pool, road, shadow, shape, smoke, stone, torch, tree } from "../Scenery.ts";
import type { Paint, Spot } from "../Scenery.ts";
import type { Board, Look } from "./TreasureMap.ts";

// Land Along A Trail, Wider Bands Round It
export const landWidth = 124;
const shoreWidth = 156;
const bandWidth = 212;

// How Far Scatter Keeps From A Trail's Line
export const beside = { near: 42, far: landWidth / 2 - 6, open: bandWidth / 2 + 30 };

// Each Map's Tones, Bands From Open Ground In To Land
interface Ground {
    open: string;
    bands: { colour: string; width: number; drop?: number }[];
    patch: string;
    tuft: string;
    speck: string;
    trail: string;
}

const grounds: { [look in Look]: Ground } = {
    cove: {
        open: terrain.water,
        bands: [
            { colour: terrain.shoal, width: 300 },
            { colour: terrain.shallows, width: bandWidth },
            { colour: terrain.foam, width: shoreWidth + 12 },
            { colour: terrain.sand, width: shoreWidth },
            { colour: terrain.grass, width: landWidth },
        ],
        patch: terrain.meadow,
        tuft: terrain.tuft,
        speck: terrain.wave,
        trail: terrain.sand,
    },
    peak: {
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
    temple: {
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
};

// Something Standing On The Map, Trees Keep room Clear
interface Landmark {
    x: number;
    y: number;
    room: number;
    paint: (context: Paint, x: number, y: number) => void;
}

// One Map's Drawing: Under The Land, On It, Standing, Moving
interface Scenery {
    under: (context: Paint) => void;
    ground: (context: Paint) => void;
    landmarks: Landmark[];

    // Where Nothing Grows Though Nothing Stands
    bare: [x: number, y: number, radius: number][];
    moving: (context: Paint, now: number) => void;
}

// A Sailing Ship, Its Bow Toward heading
const ship = (context: Paint, x: number, y: number, size: number, heading: 1 | -1, flag: string) => {
    const at = (alongX: number, alongY: number): Spot => [x + alongX * size * heading, y + alongY * size];
    for (const [mast, top] of [
        [-34, -86],
        [0, -112],
        [36, -88],
    ]) {
        line(context, terrain.trunk, 4 * size, [at(mast, -8), at(mast, top)]);
        for (const [low, high, wide] of [
            [-24, -56, 30],
            [-58, top + 8, 22],
        ]) {
            context.fillStyle = terrain.sail;
            context.beginPath();
            context.moveTo(...at(mast - 4, high));
            context.quadraticCurveTo(...at(mast + wide, (low + high) / 2 - 4), ...at(mast - 4, low));
            context.closePath();
            context.fill();
        }
    }
    context.fillStyle = terrain.timber;
    context.beginPath();
    context.moveTo(...at(-72, -28));
    context.lineTo(...at(-48, -22));
    context.lineTo(...at(-44, -10));
    context.lineTo(...at(50, -10));
    context.lineTo(...at(84, -24));
    context.quadraticCurveTo(...at(64, 18), ...at(30, 18));
    context.lineTo(...at(-46, 18));
    context.quadraticCurveTo(...at(-68, 14), ...at(-72, -28));
    context.fill();
    line(context, terrain.plank, 4 * size, [at(-62, -2), at(62, -2)]);
    for (const port of [-36, -14, 8, 30]) disc(context, colours.chrome, ...at(port, 7), 3 * size);
    shape(context, flag, [at(0, -126), at(-22, -119), at(0, -112)]);
};

const rowboat = (context: Paint, x: number, y: number, tilt = 0) => {
    disc(context, terrain.foam, x, y + 3, 25, 11, tilt);
    disc(context, terrain.trunk, x, y, 22, 9, tilt);
    disc(context, terrain.timber, x, y - 1, 17, 5, tilt);
};

// A Round Tower With Battlements And A Flag
const tower = (context: Paint, x: number, y: number, height: number) => {
    block(context, terrain.slab, x - 14, y - height, 28, height, 3);
    block(context, terrain.shadow, x + 3, y - height, 11, height, 3);
    for (const tooth of [-16, -5, 6]) block(context, terrain.slab, x + tooth, y - height - 9, 8, 11, 1);
    block(context, colours.chrome, x - 2, y - height + 14, 4, 11, 2);
};

// Pirate Cove: A Mainland Town, A Lagoon, Ships, A Volcano
const cove: Scenery = {
    under: (context) => {
        // Deeper Water Out At Sea
        for (const [x, y, radiusX, radiusY, tilt] of [
            [1120, 120, 420, 90, 0.08],
            [1250, 690, 190, 110, 0],
            [560, 1060, 420, 60, 0],
        ]) disc(context, terrain.deep, x, y, radiusX, radiusY, tilt);
        // Reefs Break The Water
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
    ground: (context) => {
        // Fields Beside The Mill, Each Its Own Crop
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
        // Lanes Of The Town, Some Lead Off The Map
        const lane = (corners: readonly Spot[], width = 13) => road(context, terrain.lane, width, corners);
        lane([[-20, 330], [40, 350], [78, 420], [60, 500], [-20, 520]]);
        lane([[-20, 845], [60, 830], [110, 890], [190, 930], [200, 1000], [160, 1090]]);
        lane([[90, -10], [110, 70], [60, 160], [30, 240]]);
        lane([[455, 470], [520, 520], [590, 480], [610, 400]]);
        lane([[520, 520], [535, 590], [575, 640]]);
        lane([[250, 300], [290, 350], [270, 420]]);
        lane([[1595, 665], [1600, 740], [1640, 790], [1610, 850]], 10);
        // The Town's Square
        disc(context, terrain.lane, 525, 515, 38, 22);
        disc(context, terrain.slab, 525, 512, 13, 8);
        disc(context, terrain.shallows, 525, 511, 9, 5);
    },
    landmarks: [
        // The Fort, The Chapel, The Mill, The Town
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
            // A Lighthouse On Its Own Hill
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
            // The Volcano On Its Own Islet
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
            // A Wreck Broken On The Beach Of The Cape
            x: 1300,
            y: 975,
            room: 60,
            paint: (context, x, y) => {
                context.save();
                context.translate(x, y);
                context.rotate(-0.16);
                disc(context, terrain.foam, 0, 6, 62, 14);
                context.fillStyle = terrain.timber;
                context.beginPath();
                context.moveTo(-54, -26);
                context.quadraticCurveTo(-40, 10, -8, 8);
                context.lineTo(2, -6);
                context.lineTo(10, 8);
                context.quadraticCurveTo(44, 8, 56, -20);
                context.lineTo(30, -14);
                context.lineTo(18, -4);
                context.lineTo(2, -16);
                context.lineTo(-18, -12);
                context.closePath();
                context.fill();
                line(context, terrain.trunk, 5, [[-20, -8], [-32, -54]]);
                shape(context, terrain.sail, [[-30, -50], [-4, -40], [-12, -26], [-24, -24]]);
                context.restore();
            },
        },
        {
            // A Skull Of Rock Watches The Ghost's Islet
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
            // A Chest On The Sandbar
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
    ],
    moving: (context, now) => {
        // A Ship Crosses Beyond The Islands, Fading Far Out
        const share = (now / 70000 + 0.35) % 1;
        const [x, y] = [1960 - share * 1220, 158 + Math.sin(now / 1100) * 2];
        context.globalAlpha = Math.min(1, share * 12, (1 - share) * 8);
        for (const [behind, width] of [
            [78, 34],
            [124, 26],
            [160, 16],
        ]) line(context, terrain.foam, 3, [[x + behind, y + 9], [x + behind + width, y + 12]]);
        ship(context, x, y, 0.62, -1, colours.warning);
        context.globalAlpha = 1;
        // The Pirates At Anchor In The Lagoon, Rocking
        const rock = 690 + Math.sin(now / 900) * 3;
        disc(context, terrain.foam, 1255, 708, 92, 13);
        ship(context, 1250, rock, 1, 1, colours.danger);
        rowboat(context, 1120, 752 + Math.sin(now / 1100) * 2, 0.2);
        // Piers And Boats At The Dock
        rowboat(context, 742, 800 + Math.sin(now / 1000) * 2, -0.5);
        // A Whirlpool Turns In The Lagoon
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
        // A Shark Circles The Open Water
        const angle = now / 2600;
        const [finX, finY, heads] = [1480 + Math.cos(angle) * 46, 425 + Math.sin(angle) * 18, Math.sin(angle) > 0 ? -1 : 1];
        line(context, terrain.foam, 3, [[finX - heads * 36, finY + 4], [finX - heads * 12, finY + 4]]);
        shape(context, terrain.rock, [
            [finX - heads * 11, finY + 4],
            [finX + heads * 3, finY - 18],
            [finX + heads * 11, finY + 4],
        ]);
        // The Mill's Sails, The Fort's Flag, Lamp And Crater
        const sails = now / 2400;
        for (let blade = 0; blade < 4; blade++) {
            const way = sails + (blade * Math.PI) / 2;
            const [alongX, alongY] = [Math.cos(way), Math.sin(way)];
            line(context, terrain.trunk, 3, [[292, 534], [292 + alongX * 40, 534 + alongY * 40]]);
            line(context, terrain.sail, 9, [[292 + alongX * 14 - alongY * 5, 534 + alongY * 14 + alongX * 5], [292 + alongX * 38 - alongY * 5, 534 + alongY * 38 + alongX * 5]], "butt");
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
        // Gulls Over The Water
        context.strokeStyle = terrain.sail;
        context.lineWidth = strokes.hair;
        context.beginPath();
        for (let gull = 0; gull < 4; gull++) {
            const glide = now / 5200 + gull * 1.4;
            const [birdX, birdY, flap] = [790 + Math.cos(glide) * (70 + gull * 14), 420 + Math.sin(glide) * 26 - gull * 60, Math.sin(now / 180 + gull) * 3];
            context.moveTo(birdX - 9, birdY - flap);
            context.quadraticCurveTo(birdX - 4, birdY - 5, birdX, birdY);
            context.quadraticCurveTo(birdX + 4, birdY - 5, birdX + 9, birdY - flap);
        }
        context.stroke();
    },
};

const cabin = (context: Paint, x: number, y: number, size: number) => {
    house(context, x, y, size, terrain.timber, terrain.cap, true);
    block(context, terrain.trunk, x + 8 * size, y - 56 * size, 8 * size, 16 * size, 1);
};

const tent = (context: Paint, x: number, y: number, colour: string) => {
    shadow(context, x, y, 26);
    shape(context, colour, [
        [x - 24, y],
        [x, y - 34],
        [x + 24, y],
    ]);
    shape(context, colours.chrome, [
        [x - 7, y],
        [x, y - 24],
        [x + 7, y],
    ]);
};

// The Lift's Cable, Up The Far Slope
const lift = { from: [1570, 300], to: [1850, 96] } as const;

// Frost Peak: Lake, Frozen River, Lit Village, Ski Slope
const peak: Scenery = {
    under: (context) => {
        // The Far Range, A Ski Slope Down It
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
        // The Lake, Frozen Over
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
        // The Range Inside The Loop, Two Peaks In The South
        for (const [x, y, size] of [
            [1080, 400, 0.6],
            [1260, 420, 0.9],
            [1160, 450, 1.15],
            [50, 1040, 0.8],
            [1880, 1030, 0.9],
        ]) mountain(context, x, y, size);
    },
    ground: (context) => {
        // The River Leaves The Glacier, Frozen, Under Two Bridges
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
        // Rails Come Out Of The South To The Station
        const rails: Spot[] = [[1500, 1090], [1570, 1010], [1720, 990], [1960, 1010]];
        line(context, terrain.trunk, 30, rails, "butt");
        context.setLineDash([6, 10]);
        line(context, terrain.timber, 26, rails, "butt");
        context.setLineDash([]);
        for (const side of [-8, 8]) line(context, terrain.rock, 3, rails.map(([x, y]) => [x, y + side] as const), "butt");
        // Village Lanes, Some Off The Map
        const lane = (corners: readonly Spot[]) => road(context, terrain.bank, 13, corners);
        lane([[1490, 800], [1580, 785], [1640, 800], [1700, 820]]);
        lane([[1570, 700], [1585, 785], [1580, 870]]);
        lane([[1870, 640], [1900, 610], [1960, 600]]);
        lane([[-20, 900], [60, 880], [120, 930], [190, 960], [200, 1090]]);
        // The Village Rink
        disc(context, terrain.foam, 1656, 722, 48, 25);
        disc(context, terrain.glaze, 1656, 721, 43, 21);
        // Ski Tracks Through The Woods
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
            // An Igloo On The Lake's Shore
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
            // A Snowman With A Hat And Scarf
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
        // The Station Hut Beside The Rails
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
        // An Aurora Drifts Over The North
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
        // Chairs Ride The Lift Up And Down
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
        // A Skater On The Rink
        const turn = now / 1500;
        const [skaterX, skaterY] = [1656 + Math.cos(turn) * 28, 719 + Math.sin(turn) * 11];
        block(context, terrain.tile, skaterX - 3, skaterY - 14, 6, 11, 2);
        disc(context, terrain.plaster, skaterX, skaterY - 17, 3.5);
        // Smoke From Every Hearth, The Camp's Fire
        for (const [x, y, size] of [
            [1539, 795, 0.7],
            [1638, 805, 0.8],
            [1692, 748, 0.7],
            [1535, 716, 0.6],
            [510, 302, 0.7],
        ]) smoke(context, x, y, now, size);
        flame(context, 303, 790, now, 0.9);
        // A Train Crosses Now And Then, Out Of Sight Between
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
        // Snow Falls Softly
        context.fillStyle = terrain.foam;
        context.beginPath();
        for (let flake = 0; flake < 70; flake++) {
            const fall = (now / (9000 + (flake % 7) * 900) + flake * 0.37) % 1;
            const x = (flake * 197.3 + Math.sin(now / 2000 + flake) * 24) % boardWidth;
            context.rect(x, fall * boardHeight, 3, 3);
        }
        context.fill();
    },
};

// A Stepped Pyramid, Its Stair And Dark Door
const pyramid = (context: Paint, x: number, y: number, size: number, tiers: number) => {
    shadow(context, x, y, 92 * size);
    for (let tier = 0; tier < tiers; tier++) {
        const [half, foot] = [(84 - tier * 17) * size, y - tier * 24 * size];
        block(context, terrain.ruin, x - half, foot - 24 * size, half * 2, 24 * size, 2);
        block(context, terrain.shadow, x + half * 0.45, foot - 24 * size, half * 0.55, 24 * size, 0);
        block(context, terrain.slab, x - half - 2 * size, foot - 27 * size, half * 2 + 4 * size, 6 * size, 2);
        // Moss Hangs Over Each Ledge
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

// A Great Stone Face, Upright Or Fallen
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

// Where The Temple's Torches Stand
const torches: Spot[] = [
    [915, 250],
    [1170, 420],
    [1170, 520],
    [1430, 310],
    [960, 512],
    [1110, 512],
];

// Water Over The Cliff, And Where It Lands
const falls = [
    { x: 566, top: -10, foot: 222, width: 52 },
    { x: 628, top: 30, foot: 214, width: 20 },
] as const;

// Lost Temple: Pyramids, A Swamp Under Waterfalls, Jungle Round
const temple: Scenery = {
    under: (context) => {
        // The Jungle's Roof, Darker Crowns Under Lighter
        const random: Random = seeded(77);
        for (const [colour, count, least, most] of [
            [terrain.thicket, 260, 30, 62],
            [terrain.canopy, 190, 20, 44],
            [terrain.crown, 120, 9, 24],
        ] as const) {
            for (let index = 0; index < count; index++) disc(context, colour, random() * boardWidth, random() * boardHeight, least + random() * (most - least));
        }
        // The Swamp And The Lagoon Under The Plank Ways
        pool(context, terrain.reed, [[180, 420], [420, 350], [560, 440], [500, 560], [560, 840], [330, 900], [170, 800], [240, 600]]);
        pool(context, terrain.pool, [[220, 450], [410, 390], [530, 460], [470, 580], [530, 800], [340, 860], [200, 780], [270, 610]]);
        pool(context, terrain.reed, [[520, 480], [740, 450], [850, 620], [760, 760], [560, 850], [460, 700]]);
        pool(context, terrain.pool, [[550, 520], [720, 490], [810, 620], [720, 730], [570, 800], [500, 690]]);
        // The Cliff The Waterfalls Leave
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
        // A Sunken Court Inside The Eastern Loop
        pool(context, terrain.wall, [[1300, 600], [1500, 560], [1620, 660], [1540, 790], [1330, 790]]);
        pool(context, terrain.floor, [[1316, 614], [1496, 576], [1600, 664], [1528, 776], [1342, 776]]);
    },
    ground: (context) => {
        // The Stream Runs From Falls To Swamp, Under Slabs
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
        // Broken Roads The Jungle Took Back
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
        // A Long Pool Before The Gate, Paving Round It
        block(context, terrain.slab, 1010, 690, 130, 52, 6);
        block(context, terrain.pool, 1017, 696, 116, 40, 4);
        // A Sun Laid In The Court's Floor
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
            // An Arch Still Standing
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
            // A Hut On Stilts Over The Swamp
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
        ...torches.map(([x, y]) => ({ x, y, room: 18, paint: torch })),
    ],
    bare: [
        [1075, 716, 78],
        [460, 320, 54],
        [1372, 462, 60],
        [575, 180, 130],
    ],
    moving: (context, now) => {
        // The Falls, Streaks Running Down, Mist At The Foot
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
        // Lily Pads Drift, Some In Flower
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
        // A Crocodile Waits, Blinking
        const crocodile = 300 + Math.sin(now / 5000) * 24;
        disc(context, terrain.moss, crocodile, 690, 36, 9);
        disc(context, terrain.moss, crocodile - 36, 692, 18, 6);
        for (const eye of [-26, -14]) {
            disc(context, terrain.frond, crocodile + eye, 682, 5);
            if (now % 4200 > 160) disc(context, colours.warning, crocodile + eye, 681, 2.2);
        }
        // Torches Burn, The Doors Glow
        for (const [x, y] of torches) flame(context, x, y - 30, now, 0.8);
        drawGlow(context, 1035, 405, 26 + Math.sin(now / 600) * 5, colours.accent);
        drawGlow(context, 1798, 828, 34 + Math.sin(now / 700) * 6, terrain.gold);
        // Fireflies Over The Jungle
        for (let fly = 0; fly < 22; fly++) {
            const [x, y] = [((fly * 331) % 1800) + 60 + Math.sin(now / 1900 + fly) * 30, (fly % 2 ? 110 : 890) + ((fly * 67) % 90) + Math.cos(now / 1500 + fly * 2) * 16];
            disc(context, alpha(colours.warning, 0.35 + 0.35 * Math.sin(now / 420 + fly * 1.7)), x, y, 3);
        }
        // Macaws Cross The Jungle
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
};

const maps: { [look in Look]: Scenery } = { cove, peak, temple };

// Where No Tree Or Rock Grows
export const clearings = (look: Look): readonly (readonly [x: number, y: number, radius: number])[] => [...maps[look].bare, ...maps[look].landmarks.map(({ x, y, room }) => [x, y - room * 0.2, room] as const)];

// A Bridge Along A Trail, Planks Or Flags Over Ice
const drawBridge = (context: Paint, look: Look, from: Point, to: Point) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const [alongX, alongY] = [(to.x - from.x) / length, (to.y - from.y) / length];
    const spotAt = (walked: number, side: number): Spot => [from.x + alongX * walked - alongY * side, from.y + alongY * walked + alongX * side];
    if (look === "peak") {
        line(context, terrain.foam, 54, [spotAt(0, 0), spotAt(length, 0)]);
        line(context, terrain.pack, 46, [spotAt(0, 0), spotAt(length, 0)]);
        for (let walked = 46; walked < length - 30; walked += 96) {
            const [x, y] = spotAt(walked, -34);
            block(context, terrain.trunk, x - 2, y - 24, 4, 26, 1);
            shape(context, colours.danger, [
                [x + 2, y - 24],
                [x + 16, y - 19],
                [x + 2, y - 14],
            ]);
        }
        return;
    }
    line(context, terrain.shadow, 46, [spotAt(34, 0), spotAt(length - 34, 0)], "butt");
    for (let walked = 36; walked < length - 34; walked += 13) line(context, terrain.plank, 9, [spotAt(walked, -22), spotAt(walked, 22)], "butt");
    for (const side of [-24, 24]) {
        line(context, terrain.trunk, strokes.thin, [spotAt(30, side), spotAt(length - 30, side)]);
        for (let walked = 36; walked < length - 30; walked += 52) disc(context, terrain.trunk, ...spotAt(walked, side), 4);
    }
};

// Everything Still, Open Ground First, Landmarks Last
const paintStill = (context: Paint, board: Board) => {
    const ground = grounds[board.look];
    const map = maps[board.look];
    const land = board.trails.filter((trail) => !trail.bridge);
    context.fillStyle = ground.open;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Specks On Open Ground, Waves, Drifts, Leaves
    context.strokeStyle = ground.speck;
    context.lineWidth = strokes.hair;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    for (const speck of board.specks) {
        context.moveTo(speck.x - 14, speck.y);
        context.quadraticCurveTo(speck.x, speck.y - 8, speck.x + 14, speck.y);
    }
    context.stroke();
    map.under(context);
    // Land Hugs Trails And Islets, And Land For Looks
    const trace = (corners: readonly Point[]) => corners.forEach((point, index) => (index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)));
    for (const { colour, width, drop = 0 } of ground.bands) {
        context.save();
        context.translate(0, drop);
        context.strokeStyle = colour;
        context.fillStyle = colour;
        context.lineWidth = width;
        context.lineCap = "round";
        context.lineJoin = "round";
        // One Path, So A Band That Shows Through Never Doubles
        context.beginPath();
        for (const trail of land) trace(trail.points);
        for (const scrap of board.scraps) {
            trace(scrap);
            context.closePath();
        }
        for (const islet of board.islets) trace([board.spaces[islet], { x: board.spaces[islet].x + 0.1, y: board.spaces[islet].y }]);
        context.stroke();
        for (const scrap of board.scraps) {
            context.beginPath();
            trace(scrap);
            context.fill();
        }
        context.restore();
    }
    // Land Everywhere A Board Fills Between Its Roads
    context.fillStyle = ground.bands.at(-1)!.colour;
    for (const fill of board.fills) {
        context.beginPath();
        trace(fill);
        context.fill();
    }
    // Lighter Patches And Tufts Break Up The Land
    board.patches.forEach((patch, index) => disc(context, ground.patch, patch.x, patch.y, 20 + (index % 7) * 3, 11 + (index % 5) * 2));
    context.strokeStyle = ground.tuft;
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (const tuft of board.tufts) {
        context.moveTo(tuft.x - 5, tuft.y);
        context.lineTo(tuft.x - 2, tuft.y - 7);
        context.moveTo(tuft.x + 1, tuft.y);
        context.lineTo(tuft.x + 4, tuft.y - 6);
    }
    context.stroke();
    map.ground(context);
    for (const trail of board.trails) if (trail.bridge) drawBridge(context, board.look, trail.points[0], trail.points.at(-1)!);
    // The Trails, Pale Under Bright Dots, No Road Has Them
    const spots = land.map((trail) => trail.spaces.map((space) => board.spaces[space]));
    for (const [colour, width, dash] of [
        [alpha(ground.trail, 0.55), 26, []],
        [colours.textSoft, strokes.bold, [1, 15]],
    ] as const) {
        context.strokeStyle = colour;
        context.lineWidth = width;
        context.lineCap = "round";
        context.setLineDash([...dash]);
        context.beginPath();
        for (const trail of spots) trace(trail);
        context.stroke();
    }
    context.setLineDash([]);
    // Trees, Rocks And Landmarks, Back To Front
    const standing = [...board.props.map((prop) => ({ y: prop.y, paint: () => (prop.kind === 0 ? tree : stone)(context, board.look, prop.x, prop.y, prop.size) })), ...map.landmarks.map((landmark) => ({ y: landmark.y, paint: () => landmark.paint(context, landmark.x, landmark.y) }))];
    for (const thing of standing.sort((first, second) => first.y - second.y)) thing.paint();
};

// Where Lamps, Windows And Fires Glow Once It Gets Dark
const lamps: { [look in Look]: readonly (readonly [x: number, y: number, radius: number])[] } = {
    cove: [[468, 440, 34], [560, 420, 34], [614, 508, 34], [480, 566, 34], [572, 576, 34], [480, 268, 44], [250, 330, 60], [50, 284, 30], [1558, 708, 34], [1580, 824, 34], [1660, 680, 110], [1857, 376, 70], [1256, 690, 40]],
    peak: [[498, 330, 44], [1554, 304, 44], [1580, 556, 60], [1524, 748, 44], [1680, 778, 44], [1530, 826, 44], [1624, 840, 44], [1774, 952, 44], [270, 716, 40], [336, 742, 40], [740, 790, 34]],
    temple: [[1035, 405, 70], [1798, 828, 60], [350, 520, 44], [915, 214, 36], [960, 480, 36], [1110, 480, 36], [1170, 380, 36], [1170, 480, 36], [1430, 274, 36]],
};

const evening = "#0b1233";
const sunset = "#e0753d";

// Day To Evening Over The Party, 0 To 1
const drawEvening = (context: Paint, look: Look, dusk: number) => {
    if (dusk <= 0) return;
    const glow = context.createLinearGradient(0, boardHeight, boardWidth, 0);
    glow.addColorStop(0, alpha(sunset, 0));
    glow.addColorStop(1, alpha(sunset, 0.2 * Math.sin(Math.PI * dusk)));
    context.fillStyle = glow;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.fillStyle = alpha(evening, 0.5 * dusk);
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Lamps Come On Past Half Way
    const lit = Math.min(1, Math.max(0, dusk * 2 - 0.6));
    if (lit <= 0) return;
    context.save();
    context.globalAlpha *= lit;
    for (const [x, y, radius] of lamps[look]) drawGlow(context, x, y, radius, colours.warning);
    context.restore();
};

// Cove Cloud Shadows, Temple Mist And Leaves, Peak Snow
const drawWeather = (context: Paint, look: Look, now: number) => {
    if (look === "peak") return;
    const cove = look === "cove";
    for (let bank = 0; bank < 4; bank++) {
        const x = ((now / (cove ? 34 : 60) + bank * 620) % (boardWidth + 900)) - 450;
        const y = 180 + bank * 230 + Math.sin(now / 9000 + bank) * 30;
        for (const [along, high, wide] of [
            [-120, 14, 170],
            [60, -18, 210],
            [190, 22, 140],
        ]) disc(context, cove ? "rgba(0, 0, 0, 0.05)" : "rgba(255, 255, 255, 0.022)", x + along, y + high, wide, wide * 0.36);
    }
    if (cove) return;
    for (let leaf = 0; leaf < 14; leaf++) {
        const fall = (now / (11000 + (leaf % 5) * 1300) + leaf * 0.31) % 1;
        const x = ((leaf * 283.7) % boardWidth) + Math.sin(now / 1300 + leaf) * 46;
        disc(context, leaf % 3 ? terrain.leaf : terrain.gold, x, fall * (boardHeight + 40) - 20, 6, 2.6, Math.sin(now / 700 + leaf) * 1.2);
    }
};

// The Wind Whips Snow Across The Whole Board
export const drawBlizzard = (context: Paint, now: number, strength: number): void => {
    if (strength <= 0) return;
    context.save();
    context.globalAlpha *= strength;
    context.fillStyle = "rgba(200, 215, 230, 0.10)";
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.strokeStyle = colours.textSoft;
    context.lineCap = "round";
    for (const [width, pace, count] of [
        [2, 1.1, 70],
        [3.5, 1.7, 45],
    ]) {
        context.lineWidth = width;
        context.beginPath();
        for (let flake = 0; flake < count; flake++) {
            const travelled = now * pace * (0.8 + (flake % 5) * 0.1);
            const x = boardWidth + 60 - ((flake * 419.3 + travelled) % (boardWidth + 120));
            const y = (flake * 173.9 + travelled * 0.34) % (boardHeight + 40);
            context.moveTo(x, y);
            context.lineTo(x + 18 * pace, y - 6 * pace);
        }
        context.stroke();
    }
    context.restore();
};

// Boulders Over A Shut Path, Dropping In As It Shuts
export const drawRubble = (context: Paint, from: Point, to: Point, share: number): void => {
    const [x, y] = [(from.x + to.x) / 2, (from.y + to.y) / 2];
    context.save();
    context.globalAlpha *= Math.min(1, share * 3);
    for (const [along, down, size, late] of [
        [-17, 2, 15, 0],
        [15, 0, 17, 0.15],
        [-2, 11, 13, 0.3],
        [2, -10, 12, 0.4],
    ]) {
        const fallen = Math.min(1, Math.max(0, (share - late) / 0.6));
        const lift = (1 - fallen * fallen) * 160;
        disc(context, terrain.shadow, x + along + 3, y + down + size * 0.7, size * 1.15, size * 0.45);
        disc(context, terrain.crag, x + along, y + down - lift, size, size * 0.86);
        disc(context, terrain.rock, x + along - size * 0.2, y + down - size * 0.25 - lift, size * 0.66, size * 0.46);
    }
    context.restore();
};

// Map: Static Part Kept, Moving Part Fresh, dusk 0-1
export const drawScenery = (context: Paint, board: Board, now: number, dusk = 0): void => {
    drawLayer(context, "scenery", board.id, (still) => paintStill(still, board));
    maps[board.look].moving(context, now);
    drawWeather(context, board.look, now);
    drawEvening(context, board.look, dusk);
};

// Treasure Trail's Scenery: Still Ground Painted Once, Then Moving Things
import type { Point, Random } from "../Contract.ts";
import { seeded } from "../Random.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, drawLayer, strokes, terrain } from "../Theme.ts";
import type { Board, Look } from "./TreasureMap.ts";

type Paint = CanvasRenderingContext2D;
type Spot = readonly [x: number, y: number];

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

const disc = (context: Paint, colour: string, x: number, y: number, radiusX: number, radiusY = radiusX, tilt = 0) => {
    context.fillStyle = colour;
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, tilt, 0, Math.PI * 2);
    context.fill();
};

// A Filled Shape Through Its Corners
const shape = (context: Paint, colour: string, corners: readonly Spot[]) => {
    context.fillStyle = colour;
    context.beginPath();
    corners.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.closePath();
    context.fill();
};

const block = (context: Paint, colour: string, x: number, y: number, width: number, height: number, radius = 2) => {
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
};

// Curves Through The Middles Of Its Corners
const traceCurve = (context: Paint, corners: readonly Spot[]) => {
    context.beginPath();
    context.moveTo(...corners[0]);
    for (let index = 1; index < corners.length - 1; index++) {
        const [corner, next] = [corners[index], corners[index + 1]];
        const last = index === corners.length - 2;
        context.quadraticCurveTo(corner[0], corner[1], last ? next[0] : (corner[0] + next[0]) / 2, last ? next[1] : (corner[1] + next[1]) / 2);
    }
    if (corners.length === 2) context.lineTo(...corners[1]);
};

const line = (context: Paint, colour: string, width: number, corners: readonly Spot[], cap: CanvasLineCap = "round") => {
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.lineCap = cap;
    context.lineJoin = "round";
    traceCurve(context, corners);
    context.stroke();
};

// A Soft Closed Pool Through Its Corners
const pool = (context: Paint, colour: string, corners: readonly Spot[]) => {
    const middle = (index: number): Spot => {
        const [one, other] = [corners[index % corners.length], corners[(index + 1) % corners.length]];
        return [(one[0] + other[0]) / 2, (one[1] + other[1]) / 2];
    };
    context.fillStyle = colour;
    context.beginPath();
    context.moveTo(...middle(0));
    for (let index = 1; index <= corners.length; index++) context.quadraticCurveTo(...corners[index % corners.length], ...middle(index));
    context.fill();
};

const shadow = (context: Paint, x: number, y: number, radius: number) => disc(context, terrain.shadow, x + radius * 0.15, y, radius, radius * 0.3);

// A Road For Looks: Plain Earth, Never The Trail's Dots
const road = (context: Paint, colour: string, width: number, corners: readonly Spot[]) => {
    line(context, terrain.shadow, width + 6, corners, "butt");
    line(context, colour, width, corners, "butt");
};

const house = (context: Paint, x: number, y: number, size: number, wall: string, roof: string, lit = false) => {
    shadow(context, x, y, 30 * size);
    block(context, wall, x - 19 * size, y - 26 * size, 38 * size, 26 * size);
    block(context, terrain.shadow, x + 4 * size, y - 26 * size, 15 * size, 26 * size);
    shape(context, roof, [
        [x - 26 * size, y - 22 * size],
        [x - 14 * size, y - 46 * size],
        [x + 14 * size, y - 46 * size],
        [x + 26 * size, y - 22 * size],
    ]);
    shape(context, terrain.shadow, [
        [x - 26 * size, y - 22 * size],
        [x - 23 * size, y - 28 * size],
        [x + 23 * size, y - 28 * size],
        [x + 26 * size, y - 22 * size],
    ]);
    block(context, terrain.timber, x - 5 * size, y - 15 * size, 10 * size, 15 * size);
    for (const side of [-13, 13]) block(context, lit ? colours.warning : terrain.water, x + (side - 3) * size, y - 18 * size, 6 * size, 7 * size, 1);
};

// A Steepled Church, Its Cross On Top
const church = (context: Paint, x: number, y: number, size: number, wall: string, roof: string, lit = false) => {
    house(context, x + 18 * size, y, size, wall, roof, lit);
    block(context, wall, x - 24 * size, y - 54 * size, 22 * size, 54 * size);
    shape(context, roof, [
        [x - 28 * size, y - 52 * size],
        [x - 13 * size, y - 90 * size],
        [x + 2 * size, y - 52 * size],
    ]);
    disc(context, lit ? colours.warning : terrain.water, x - 13 * size, y - 40 * size, 5 * size);
    block(context, terrain.timber, x - 18 * size, y - 16 * size, 10 * size, 16 * size);
    block(context, colours.warning, x - 14 * size, y - 100 * size, 2.5 * size, 13 * size, 0);
    block(context, colours.warning, x - 17 * size, y - 96 * size, 8.5 * size, 2.5 * size, 0);
};

// A Mountain, Lit From The Left, Snow On Top
const mountain = (context: Paint, x: number, y: number, size: number) => {
    const top = y - 150 * size;
    shape(context, terrain.rock, [
        [x - 100 * size, y],
        [x - 46 * size, y - 74 * size],
        [x, top],
        [x + 52 * size, y - 84 * size],
        [x + 104 * size, y],
    ]);
    shape(context, terrain.crag, [
        [x + 8 * size, y],
        [x + 18 * size, y - 60 * size],
        [x, top],
        [x + 52 * size, y - 84 * size],
        [x + 104 * size, y],
    ]);
    shape(context, terrain.cap, [
        [x, top],
        [x - 34 * size, y - 98 * size],
        [x - 20 * size, y - 104 * size],
        [x - 10 * size, y - 88 * size],
        [x + 2 * size, y - 106 * size],
    ]);
    shape(context, terrain.capShade, [
        [x, top],
        [x + 2 * size, y - 106 * size],
        [x + 14 * size, y - 90 * size],
        [x + 22 * size, y - 108 * size],
        [x + 36 * size, y - 102 * size],
    ]);
    // Drifts Bury Its Foot
    for (const [alongX, wide, high] of [
        [-70, 48, 15],
        [0, 66, 21],
        [72, 50, 16],
    ]) disc(context, terrain.snow, x + alongX * size, y + 4 * size, wide * size, high * size);
};

const tree = (context: Paint, look: Look, x: number, y: number, size: number) => {
    shadow(context, x, y, 13 * size);
    if (look === "peak") {
        block(context, terrain.trunk, x - 2 * size, y - 8 * size, 4 * size, 8 * size, 0);
        for (const [top, half, base] of [
            [-30, 18, -4],
            [-42, 14, -18],
            [-52, 10, -32],
        ]) {
            shape(context, terrain.pine, [
                [x, y + top * size],
                [x + half * size, y + base * size],
                [x - half * size, y + base * size],
            ]);
            // Snow Lies On The Lit Side
            shape(context, terrain.cap, [
                [x, y + top * size],
                [x - half * size, y + base * size],
                [x - half * 0.3 * size, y + (base - 5) * size],
            ]);
        }
        return;
    }
    const high = look === "cove" ? 34 : 14;
    context.strokeStyle = terrain.trunk;
    context.lineCap = "round";
    context.lineWidth = 5 * size;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + 8 * size, y - (high / 2) * size, x + 4 * size, y - high * size);
    context.stroke();
    // Leaves Fan Out From The Top, Darker Ones Behind
    const top = { x: x + 4 * size, y: y - high * size };
    for (const [colour, turns, reach] of [
        [terrain.frond, [-3, -2.2, -0.9, -0.1, 0.5], 22],
        [terrain.leaf, [-2.6, -1.9, -1.2, -0.5, 0.2], 24],
    ] as const) {
        context.strokeStyle = colour;
        context.lineWidth = 6 * size;
        context.beginPath();
        for (const turn of turns) {
            context.moveTo(top.x, top.y);
            context.quadraticCurveTo(top.x + Math.cos(turn) * 16 * size, top.y + Math.sin(turn) * 16 * size - 6 * size, top.x + Math.cos(turn) * reach * size, top.y + Math.sin(turn) * 20 * size + 6 * size);
        }
        context.stroke();
    }
};

// A Rock, Or A Broken Pillar In The Temple
const stone = (context: Paint, look: Look, x: number, y: number, size: number) => {
    if (look === "temple") return pillar(context, x, y, 22 * size);
    shadow(context, x, y, 16 * size);
    disc(context, terrain.crag, x, y - 6 * size, 15 * size, 10 * size);
    disc(context, look === "peak" ? terrain.cap : terrain.rock, x - 3 * size, y - 10 * size, 10 * size, 6 * size);
};

const pillar = (context: Paint, x: number, y: number, height: number) => {
    shadow(context, x, y, 14);
    block(context, terrain.slab, x - 8, y - height, 16, height);
    block(context, terrain.shadow, x + 2, y - height, 6, height, 0);
    block(context, terrain.slab, x - 11, y - 5, 22, 6);
    block(context, terrain.moss, x - 11, y - height - 4, 22, 6);
};

const torch = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 9);
    block(context, terrain.timber, x - 3, y - 26, 6, 26);
    block(context, terrain.gold, x - 7, y - 30, 14, 6);
};

// A Flame That Flickers, With Its Glow
const flame = (context: Paint, x: number, y: number, now: number, size = 1) => {
    const flicker = 1 + 0.12 * Math.sin(now / 90 + x) + 0.08 * Math.sin(now / 53 + x * 2);
    drawGlow(context, x, y - 8 * size, 42 * flicker * size, terrain.gold);
    shape(context, colours.warning, [
        [x - 6 * size, y],
        [x, y - 22 * flicker * size],
        [x + 6 * size, y],
    ]);
    disc(context, terrain.cap, x, y - 4 * size, 2.5 * size);
};

// Puffs Rise, Widen And Fade
const smoke = (context: Paint, x: number, y: number, now: number, size = 1) => {
    for (let puff = 0; puff < 3; puff++) {
        const rise = (now / 3600 + puff / 3) % 1;
        disc(context, alpha("#ffffff", 0.2 * Math.sin(rise * Math.PI)), x + Math.sin(rise * 4 + puff) * 6 * size + rise * 12 * size, y - rise * 50 * size, (5 + rise * 10) * size);
    }
};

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

// The Map, Its Still Part Kept, Its Moving Part Fresh
export const drawScenery = (context: Paint, board: Board, now: number): void => {
    drawLayer(context, "scenery", board.id, (still) => paintStill(still, board));
    maps[board.look].moving(context, now);
};

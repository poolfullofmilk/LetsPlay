import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Random, SomeSlots } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { apart, clamp } from "../Geometry.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { answerFor, firstAfter, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { type Paint, type Spot, block, cloud, disc, flood, frame, line, pool, ring, shade, shadow, shape, vignette, wash } from "../Scenery.ts";
import { type Box, alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawProgressRing, drawRound, drawStill, drawText, ease, markers, pointerSize, revealFor, strokes, swell, terrain } from "../Theme.ts";
import { bounceIn, drawBurst } from "../Toon.ts";
import { drawHall, drawSocket, type Shows } from "../Toy/Places/SpotTheDifference.ts";
import { recorded } from "../Toy/Record.ts";
import { drawToy } from "../Toy/Toys.ts";
import { cow } from "./MineSweep.ts";

interface Thing {
    what: string;
    x: number;
    y: number;
    size: number;
    tone: number;
    turned: boolean;
}

interface Change {
    left: Thing | null;
    right: Thing | null;
}

export interface Pair {
    round: number;
    at: number;
    until: number;
    scene: number;
    mirrored: boolean;
    things: Thing[];
    changes: Change[];
}

interface Find {
    slot: number;
    at: number;
}

export interface SpotTheDifferenceGame extends MiniGameState {
    random: Random;
    scenes: number[];
    round: number;
    pair: Pair | null;
    next: Pair | null;
    found: { [change: number]: Find };
    seen: { [change: number]: number };
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    inRound: BySlot;
    most: BySlot;
    lockedUntil: SomeSlots;
}

interface SpotTheDifferenceView {
    endsAt: number | null;
    round: number;
    pair: Pair | null;
    next: Pair | null;
    found: { [change: number]: Find };
    endedAt: number | null;
    points: BySlot;
    locks: SomeSlots;
}

export const rounds = 7;
export const differencesIn = (round: number): number => (round < 3 ? 4 : 5);
export const thingsIn = (round: number): number => 14 + round;
export const roundFor = 14000;
export const lockFor = 1000;
const leastAcross = 60;
export const leastApart = 150;
const mostHidden = 0.18;
const grown = 1.5;
const reach = 14;

export const picture = { width: 852, height: 610 };
export const corners: Point[] = [{ x: 60, y: 166 }, { x: boardWidth - 60 - picture.width, y: 166 }];

const reds = [terrain.tile, terrain.macaw, terrain.gold, terrain.leaf, "#8a6a9c"];
const furs = [terrain.lava, terrain.slate, terrain.sail];
const crowns = [terrain.leaf, terrain.gold, terrain.bloom, terrain.lava];

interface Kind {
    wide: number;
    high: number;
    tones?: readonly string[];
    turns?: boolean;
    floats?: boolean;
    paint: (context: Paint, tone: string) => void;
}

const eye = (context: Paint, x: number, y: number, size = 2.6) => disc(context, colours.chrome, x, y, size);
const gloss = (context: Paint, x: number, y: number, wide: number, high: number, tilt = 0) => disc(context, alpha("#ffffff", 0.24), x, y, wide, high, tilt);

export const kinds: { [what: string]: Kind } = {
    cloud: { wide: 128, high: 50, floats: true, paint: (context) => cloud(context, terrain.cap, 0, 0, 0.7) },
    gull: {
        wide: 76, high: 44, floats: true, turns: true,
        paint: (context) => {
            line(context, terrain.sail, 9, [[-34, -40], [-20, -32], [-4, -20], [10, -34], [30, -38]]);
            disc(context, terrain.cap, 0, -16, 19, 9, -0.15);
            disc(context, terrain.cap, 18, -22, 8);
            shape(context, terrain.gold, [[24, -25], [37, -20], [24, -18]], 3);
            eye(context, 20, -24, 1.9);
        },
    },
    sailboat: {
        wide: 132, high: 150, floats: true, tones: reds, turns: true,
        paint: (context, tone) => {
            line(context, terrain.trunk, 6, [[0, -20], [0, -144]]);
            shape(context, tone, [[6, -142], [62, -34], [6, -34]], 9);
            shape(context, terrain.sail, [[-6, -124], [-6, -34], [-46, -34]], 9);
            shape(context, terrain.plank, [[-66, -26], [66, -26], [48, 2], [-46, 2]], 12);
            line(context, terrain.timber, 4, [[-58, -19], [58, -19]]);
        },
    },
    tug: {
        wide: 160, high: 116, floats: true, tones: reds, turns: true,
        paint: (context, tone) => {
            block(context, terrain.shade, 10, -106, 24, 44, 6);
            block(context, tone, 10, -96, 24, 14, 0);
            block(context, terrain.sail, -34, -76, 74, 46, 9);
            for (const port of [-20, 4]) block(context, terrain.water, port, -66, 18, 17, 5);
            shape(context, tone, [[-80, -46], [-60, -36], [78, -36], [66, 2], [-58, 2]], 13);
            line(context, terrain.sail, 5, [[-66, -27], [70, -27]]);
            for (const tyre of [-40, -8, 24, 54]) ring(context, terrain.shade, 6, tyre, -12, 8);
        },
    },
    lighthouse: {
        wide: 96, high: 220, tones: reds,
        paint: (context, tone) => {
            for (const [rockX, wide, high] of [[-28, 34, 24], [26, 38, 28], [0, 40, 18]]) disc(context, terrain.crag, rockX, -8, wide * 0.7, high * 0.7);
            shape(context, terrain.sail, [[-28, -10], [-18, -164], [18, -164], [28, -10]], 6);
            for (const [low, wide] of [[-124, 22], [-60, 26]]) shape(context, tone, [[-wide, low + 28], [-wide + 2, low], [wide - 2, low], [wide, low + 28]], 4);
            block(context, terrain.shade, -26, -170, 52, 10, 4);
            block(context, terrain.gold, -13, -194, 26, 26, 6);
            shape(context, tone, [[-20, -192], [0, -218], [20, -192]], 7);
        },
    },
    crate: {
        wide: 72, high: 64,
        paint: (context) => {
            block(context, terrain.trunk, -35, -62, 70, 62, 7);
            block(context, terrain.plank, -29, -56, 58, 50, 4);
            line(context, terrain.trunk, 9, [[-25, -52], [25, -10]]);
            for (const slat of [-40, -23]) line(context, alpha(terrain.trunk, alphas.soft), 2.5, [[-28, slat], [28, slat]]);
        },
    },
    barrel: {
        wide: 64, high: 80,
        paint: (context) => {
            shape(context, terrain.plank, [[-24, -78], [24, -78], [33, -40], [24, 0], [-24, 0], [-33, -40]], 16);
            for (const stave of [-12, 2, 15]) line(context, terrain.trunk, 2.5, [[stave * 0.8, -74], [stave * 1.2, -38], [stave * 0.8, -4]]);
            for (const hoop of [-62, -18]) line(context, terrain.shade, 7, [[-28, hoop], [0, hoop + 4], [28, hoop]]);
            disc(context, terrain.trunk, 0, -76, 22, 6);
        },
    },
    anchor: {
        wide: 80, high: 92,
        paint: (context) => {
            ring(context, terrain.slate, 8, 0, -80, 9);
            line(context, terrain.slate, 11, [[0, -70], [0, -8]]);
            line(context, terrain.slate, 9, [[-22, -56], [22, -56]]);
            line(context, terrain.slate, 11, [[-36, -30], [-30, -2], [0, -2]]);
            line(context, terrain.slate, 11, [[36, -30], [30, -2], [0, -2]]);
        },
    },
    buoy: {
        wide: 66, high: 88, floats: true, tones: reds,
        paint: (context, tone) => {
            shape(context, tone, [[-14, -64], [14, -64], [26, -18], [-26, -18]], 8);
            shape(context, terrain.sail, [[-18, -48], [18, -48], [22, -34], [-22, -34]], 4);
            disc(context, terrain.gold, 0, -74, 10);
            disc(context, tone, 0, -14, 32, 12);
            line(context, terrain.foam, 4, [[-32, 0], [0, 5], [32, 0]]);
        },
    },
    crab: {
        wide: 96, high: 58,
        paint: (context) => {
            for (const side of [-1, 1]) {
                for (const leg of [18, 28, 36]) line(context, terrain.tile, 5, [[side * 16, -14], [side * leg, -16], [side * (leg + 5), 0]]);
                line(context, terrain.tile, 7, [[side * 22, -24], [side * 38, -34], [side * 36, -44]]);
                disc(context, terrain.tile, side * 37, -48, 11, 9, side * 0.5);
                line(context, terrain.tile, 4, [[side * 8, -30], [side * 8, -42]]);
                disc(context, terrain.cap, side * 8, -44, 5.5);
                eye(context, side * 8, -44);
            }
            disc(context, terrain.tile, 0, -20, 27, 18);
            gloss(context, -9, -27, 8, 5, -0.4);
        },
    },
    lifebuoy: {
        wide: 76, high: 76,
        paint: (context) => {
            ring(context, terrain.sail, 19, 0, -38, 27);
            context.lineCap = "butt";
            context.strokeStyle = terrain.tile;
            context.lineWidth = 19;
            for (let part = 0; part < 4; part++) {
                context.beginPath();
                context.arc(0, -38, 27, part * 1.571 + 0.4, part * 1.571 + 1.1);
                context.stroke();
            }
            ring(context, terrain.plank, 3, 0, -38, 37);
        },
    },
    barn: {
        wide: 210, high: 164, tones: [terrain.tile, terrain.macaw, terrain.gold, terrain.moss], turns: true,
        paint: (context, tone) => {
            block(context, terrain.drift, 58, -134, 40, 134, 8);
            disc(context, terrain.slate, 78, -134, 22, 16);
            block(context, tone, -94, -86, 140, 86, 5);
            shape(context, terrain.slate, [[-106, -80], [-80, -126], [-24, -156], [32, -126], [58, -80]], 9);
            shape(context, tone, [[-88, -80], [-68, -116], [-24, -140], [20, -116], [40, -80]], 6);
            block(context, terrain.sail, -54, -58, 60, 58, 4);
            block(context, tone, -48, -52, 48, 52, 2);
            for (const way of [-1, 1]) line(context, terrain.sail, 5, [[-24 - way * 21, -49], [-24 + way * 21, -4]]);
            block(context, terrain.shade, -36, -116, 24, 22, 6);
        },
    },
    tree: {
        wide: 124, high: 166, tones: crowns,
        paint: (context, tone) => {
            block(context, terrain.trunk, -9, -66, 18, 66, 6);
            for (const [x, y, size] of [[-30, -84, 32], [30, -86, 31], [0, -124, 40], [0, -82, 36]]) disc(context, tone, x, y, size);
            for (const [x, y, size] of [[-34, -96, 13], [6, -142, 16], [34, -98, 12]]) gloss(context, x, y, size, size * 0.8);
        },
    },
    sunflower: {
        wide: 66, high: 124,
        paint: (context) => {
            line(context, terrain.frond, 7, [[0, 0], [3, -50], [0, -90]]);
            for (const side of [-1, 1]) disc(context, terrain.leaf, side * 16, -34 - side * 8, 16, 8, side * -0.5);
            for (let petal = 0; petal < 12; petal++) disc(context, terrain.gold, Math.cos(petal * 0.524) * 23, -92 + Math.sin(petal * 0.524) * 23, 10, 6, petal * 0.524);
            disc(context, terrain.trunk, 0, -92, 15);
            gloss(context, -4, -97, 6, 4);
        },
    },
    cow: {
        wide: 130, high: 88, turns: true,
        paint: (context) => {
            context.translate(-10, 0);
            context.scale(1.5, 1.5);
            cow(context, 0, 0, 1);
        },
    },
    sheep: {
        wide: 98, high: 72, turns: true,
        paint: (context) => {
            for (const leg of [-20, -8, 10, 22]) block(context, terrain.shade, leg - 4, -18, 8, 18, 3);
            for (const [x, y, size] of [[-24, -34, 17], [0, -44, 20], [22, -36, 17], [-8, -26, 18], [14, -26, 17]]) disc(context, terrain.sail, x, y, size);
            disc(context, terrain.shade, 37, -46, 12, 15, -0.2);
            disc(context, terrain.sail, 32, -60, 10, 7);
            disc(context, terrain.cap, 40, -49, 4);
            eye(context, 41, -49, 2);
        },
    },
    hen: {
        wide: 74, high: 70, tones: furs, turns: true,
        paint: (context, tone) => {
            for (const leg of [-5, 8]) line(context, terrain.gold, 4, [[leg, -14], [leg, -2], [leg + 8, 0]]);
            shape(context, tone, [[-36, -54], [-14, -40], [14, -42], [24, -24], [4, -8], [-18, -12]], 12);
            disc(context, tone, 18, -48, 13, 15);
            for (const comb of [10, 17, 24]) disc(context, colours.danger, comb, -63, 5, 6);
            shape(context, terrain.gold, [[28, -52], [39, -46], [28, -42]], 3);
            disc(context, alpha(colours.chrome, alphas.tint), -6, -28, 14, 8, 0.2);
            eye(context, 22, -51, 2.2);
        },
    },
    hay: {
        wide: 92, high: 80,
        paint: (context) => {
            disc(context, terrain.gold, 0, -39, 43, 39);
            for (const coil of [32, 22, 12]) ring(context, alpha(terrain.trunk, alphas.soft), 3, 0, -39, coil, coil * 0.92);
            for (const straw of [-34, -12, 20, 36]) line(context, terrain.gold, 4, [[straw, -8], [straw * 1.25, 0]]);
        },
    },
    tractor: {
        wide: 166, high: 120, tones: reds, turns: true,
        paint: (context, tone) => {
            for (const post of [-48, -4]) line(context, terrain.shade, 6, [[post, -60], [post + 4, -110]]);
            block(context, tone, -58, -118, 72, 12, 6);
            line(context, terrain.shade, 7, [[44, -66], [44, -98]]);
            shape(context, tone, [[-66, -62], [-6, -62], [4, -70], [66, -68], [72, -28], [-60, -26]], 10);
            block(context, terrain.shade, 58, -60, 8, 26, 3);
            for (const [x, size] of [[-38, 36], [52, 24]]) {
                disc(context, terrain.shade, x, -size, size);
                disc(context, terrain.gold, x, -size, size * 0.52);
                disc(context, terrain.shade, x, -size, size * 0.16);
            }
        },
    },
    pumpkin: {
        wide: 82, high: 66,
        paint: (context) => {
            line(context, terrain.frond, 8, [[0, -48], [2, -58], [10, -64]]);
            for (const [x, wide] of [[-24, 16], [24, 16], [-11, 18], [12, 18], [0, 16]]) disc(context, x ? terrain.lava : "#e88a50", x, -26, wide, 26);
            gloss(context, -18, -36, 5, 9, 0.3);
        },
    },
    sofa: {
        wide: 230, high: 112, tones: reds,
        paint: (context, tone) => {
            for (const leg of [-92, 82]) block(context, terrain.timber, leg, -14, 12, 14, 4);
            block(context, tone, -100, -108, 200, 80, 24);
            block(context, alpha(colours.chrome, 0.14), -100, -108, 200, 80, 24);
            for (const seat of [-84, 2]) block(context, tone, seat, -58, 82, 40, 13);
            for (const arm of [-112, 82]) block(context, tone, arm, -78, 30, 66, 14);
            block(context, terrain.sail, -70, -86, 40, 36, 11);
            gloss(context, 40, -50, 30, 5);
        },
    },
    floorlamp: {
        wide: 84, high: 206, tones: reds,
        paint: (context, tone) => {
            line(context, terrain.gold, 6, [[0, -4], [0, -150]]);
            disc(context, terrain.gold, 0, -4, 24, 6);
            shape(context, tone, [[-22, -204], [22, -204], [40, -144], [-40, -144]], 9);
            gloss(context, -12, -174, 5, 18, 0.28);
        },
    },
    clock: {
        wide: 80, high: 80, floats: true,
        paint: (context) => {
            disc(context, terrain.trunk, 0, -40, 38);
            disc(context, terrain.cap, 0, -40, 30);
            for (let mark = 0; mark < 12; mark++) disc(context, terrain.shade, Math.cos(mark * 0.524) * 24, -40 + Math.sin(mark * 0.524) * 24, mark % 3 ? 1.6 : 3);
            line(context, terrain.shade, 4, [[0, -40], [0, -58]]);
            line(context, terrain.shade, 4, [[0, -40], [12, -33]]);
        },
    },
    painting: {
        wide: 112, high: 90, floats: true, tones: reds,
        paint: (context, tone) => {
            block(context, terrain.trunk, -54, -88, 108, 88, 7);
            block(context, terrain.cap, -46, -80, 92, 72, 3);
            shape(context, tone, [[-42, -14], [-14, -56], [6, -30], [22, -46], [42, -14]], 6);
            disc(context, terrain.gold, 26, -64, 8);
        },
    },
    plant: {
        wide: 96, high: 134, tones: reds,
        paint: (context, tone) => {
            for (const lean of [-0.95, 0.95, -0.5, 0.5, 0]) {
                const [tipX, tipY] = [Math.sin(lean) * 74, -50 - Math.cos(lean) * 78];
                disc(context, lean > 0 ? terrain.frond : terrain.leaf, tipX * 0.55, -50 + (tipY + 50) * 0.55, 11, 38, lean);
            }
            shape(context, tone, [[-28, -50], [28, -50], [20, 0], [-20, 0]], 7);
            block(context, tone, -32, -56, 64, 14, 6);
            gloss(context, -14, -24, 4, 14, 0.1);
        },
    },
    cat: {
        wide: 88, high: 84, tones: furs, turns: true,
        paint: (context, tone) => {
            line(context, tone, 10, [[-18, -8], [-44, -6], [-40, -34], [-34, -42]]);
            disc(context, tone, -4, -24, 24, 25);
            disc(context, tone, 14, -54, 19, 17);
            for (const [ear, tip] of [[2, -3], [26, 31]]) shape(context, tone, [[ear - 8, -62], [tip, -82], [ear + 8, -64]], 5);
            for (const paw of [2, 16]) disc(context, terrain.cap, paw, -4, 9, 5);
            for (const side of [9, 24]) eye(context, side, -56, 2.8);
            disc(context, terrain.bloom, 17, -49, 3, 2);
        },
    },
    tv: {
        wide: 164, high: 138,
        paint: (context) => {
            for (const way of [-1, 1]) line(context, terrain.slate, 4, [[0, -112], [way * 24, -134]]);
            block(context, terrain.shade, -62, -114, 124, 78, 12);
            block(context, terrain.shoal, -54, -106, 108, 60, 8);
            shape(context, alpha("#ffffff", 0.16), [[-44, -102], [-14, -102], [-34, -50], [-52, -50]], 5);
            block(context, terrain.plank, -80, -36, 160, 32, 6);
            for (const knob of [-40, 40]) disc(context, terrain.trunk, knob, -20, 5);
            for (const leg of [-70, 60]) block(context, terrain.trunk, leg, -6, 10, 6, 2);
        },
    },
    bookcase: {
        wide: 130, high: 226,
        paint: (context) => {
            block(context, terrain.trunk, -64, -224, 128, 224, 7);
            const random = seeded(8);
            for (let shelf = 0; shelf < 4; shelf++) {
                const foot = -14 - shelf * 53;
                block(context, terrain.timber, -56, foot - 42, 112, 44, 3);
                for (let x = -52; x < 40; x += 13) block(context, reds[whole(random, 0, 4)], x, foot - between(random, 26, 38), 11, 38, 2);
            }
        },
    },
    vase: {
        wide: 72, high: 104, tones: reds,
        paint: (context, tone) => {
            for (const [x, y, petal] of [[-20, -78, terrain.bloom], [0, -92, terrain.gold], [20, -76, terrain.cap]] as const) {
                line(context, terrain.frond, 4, [[0, -38], [x * 0.6, -60], [x, y]]);
                for (let leaf = 0; leaf < 5; leaf++) disc(context, petal, x + Math.cos(leaf * 1.257) * 8, y + Math.sin(leaf * 1.257) * 8, 7);
                disc(context, terrain.trunk, x, y, 4.5);
            }
            shape(context, tone, [[-12, -48], [12, -48], [26, -20], [16, 0], [-16, 0], [-26, -20]], 11);
            gloss(context, -10, -22, 4, 11, 0.2);
        },
    },
    ball: {
        wide: 70, high: 70, tones: reds,
        paint: (context, tone) => {
            disc(context, terrain.cap, 0, -34, 34);
            for (let part = 0; part < 3; part++) {
                context.fillStyle = tone;
                context.beginPath();
                context.moveTo(0, -34);
                context.arc(0, -34, 34, part * 2.094 + 0.3, part * 2.094 + 1.35);
                context.fill();
            }
            disc(context, terrain.cap, 0, -34, 8);
            gloss(context, -12, -48, 9, 6, -0.6);
        },
    },
    stall: {
        wide: 220, high: 200, tones: reds,
        paint: (context, tone) => {
            for (const post of [-96, 88]) block(context, terrain.trunk, post, -150, 9, 150, 3);
            block(context, terrain.plank, -102, -70, 204, 66, 6);
            for (const slat of [-48, -26]) line(context, terrain.trunk, 3, [[-96, slat], [96, slat]]);
            for (const [heap, fruit] of [[-66, terrain.lava], [0, terrain.leaf], [66, terrain.gold]] as const) for (const [x, y] of [[-18, 0], [0, 0], [18, 0], [-9, -13], [9, -13]]) disc(context, fruit, heap + x, -76 + y, 11);
            for (let stripe = 0; stripe < 6; stripe++) {
                const colour = stripe % 2 ? terrain.sail : tone;
                shape(context, colour, [[-84 + stripe * 28, -198], [-56 + stripe * 28, -198], [-69 + stripe * 36, -146], [-105 + stripe * 36, -146]], 2);
                disc(context, colour, -90 + stripe * 36, -146, 18, 12);
            }
        },
    },
    basket: {
        wide: 92, high: 70, tones: [terrain.tile, terrain.gold, terrain.leaf, terrain.lava, "#8a6a9c"],
        paint: (context, tone) => {
            for (const [x, y] of [[-26, -42], [-9, -46], [9, -46], [26, -42], [-17, -58], [0, -60], [17, -57]]) disc(context, tone, x, y, 12);
            shape(context, terrain.plank, [[-44, -42], [44, -42], [34, 0], [-34, 0]], 9);
            for (const weave of [-30, -16]) line(context, terrain.trunk, 3.5, [[-38, weave], [38, weave]]);
        },
    },
    balloons: {
        wide: 96, high: 190, floats: true,
        paint: (context) => {
            for (const [x, y, tone] of [[-26, -130, terrain.macaw], [26, -134, terrain.gold], [0, -160, terrain.tile]] as const) {
                line(context, terrain.sail, 2.5, [[0, 0], [x * 0.3, -50], [x, y + 28]]);
                disc(context, tone, x, y, 23, 28);
                gloss(context, x - 8, y - 10, 6, 9, 0.4);
            }
        },
    },
    dog: {
        wide: 112, high: 84, tones: [terrain.plank, terrain.slate, terrain.sail], turns: true,
        paint: (context, tone) => {
            line(context, tone, 9, [[-34, -40], [-50, -52], [-48, -68]]);
            for (const leg of [-30, -16, 14, 27]) block(context, tone, leg - 6, -28, 12, 28, 5);
            disc(context, tone, -2, -38, 37, 18);
            disc(context, tone, 35, -60, 19, 17);
            disc(context, tone, 49, -54, 11, 8);
            disc(context, terrain.timber, 23, -58, 8, 17, 0.25);
            disc(context, colours.chrome, 58, -57, 4.5, 3.6);
            eye(context, 39, -64, 2.8);
            line(context, colours.danger, 6, [[16, -46], [26, -42], [34, -42]]);
        },
    },
    bicycle: {
        wide: 150, high: 100, tones: reds, turns: true,
        paint: (context, tone) => {
            for (const wheel of [-44, 44]) {
                ring(context, terrain.shade, 7, wheel, -30, 27);
                for (let spoke = 0; spoke < 4; spoke++) line(context, alpha(terrain.cap, alphas.soft), 2, [[wheel + Math.cos(spoke * 0.785) * 25, -30 + Math.sin(spoke * 0.785) * 25], [wheel - Math.cos(spoke * 0.785) * 25, -30 - Math.sin(spoke * 0.785) * 25]]);
            }
            for (const [from, to] of [[[-44, -30], [-22, -68]], [[-22, -68], [28, -70]], [[28, -70], [0, -30]], [[0, -30], [-22, -68]], [[-44, -30], [0, -30]], [[24, -86], [44, -30]]] as const) line(context, tone, 7, [from, to]);
            line(context, terrain.shade, 6, [[24, -86], [12, -94]]);
            block(context, terrain.shade, -36, -80, 28, 9, 5);
            block(context, terrain.plank, 32, -80, 32, 24, 6);
        },
    },
    melon: {
        wide: 92, high: 58,
        paint: (context) => {
            context.fillStyle = terrain.moss;
            context.beginPath();
            context.arc(0, -52, 46, 0, Math.PI);
            context.fill();
            context.fillStyle = terrain.sail;
            context.beginPath();
            context.arc(0, -52, 40, 0, Math.PI);
            context.fill();
            context.fillStyle = colours.danger;
            context.beginPath();
            context.arc(0, -52, 34, 0, Math.PI);
            context.fill();
            for (const [x, y] of [[-18, -42], [0, -44], [18, -42], [-9, -30], [10, -30]]) disc(context, colours.chrome, x, y, 2.6, 4);
        },
    },
    tent: {
        wide: 190, high: 134, tones: reds, turns: true,
        paint: (context, tone) => {
            shape(context, tone, [[-40, -130], [50, -116], [92, 0], [-92, 0]], 8);
            shape(context, alpha(colours.chrome, 0.2), [[-40, -130], [50, -116], [92, 0], [14, 0]], 8);
            shape(context, terrain.shade, [[-40, -104], [-10, 0], [-66, 0]], 8);
            shape(context, terrain.sail, [[-40, -104], [-66, 0], [-80, 0]], 5);
            for (const [from, to] of [[-92, -104], [92, 104]]) line(context, terrain.sail, 3, [[from * 0.7, -44], [to, 0]]);
        },
    },
    fire: {
        wide: 88, high: 88,
        paint: (context) => {
            for (const [from, to] of [[[-36, -4], [28, -20]], [[36, -4], [-28, -20]]] as const) line(context, terrain.trunk, 13, [from, to]);
            for (const [tone, size] of [[terrain.lava, 1], [terrain.gold, 0.68], [terrain.cap, 0.34]] as const) shape(context, tone, [[-24 * size, -22], [-28 * size, -44 * size - 8], [-10 * size, -50 * size], [0, -86 * size], [14 * size, -54 * size], [27 * size, -46 * size - 6], [22 * size, -22]], 10 * size);
            for (const stone of [-38, -20, 0, 20, 38]) disc(context, terrain.rock, stone, -2 - Math.abs(stone) * 0.06, 11, 8);
        },
    },
    canoe: {
        wide: 190, high: 56, floats: true, tones: reds,
        paint: (context, tone) => {
            shape(context, tone, [[-94, -46], [-62, -32], [62, -32], [94, -46], [74, -2], [-74, -2]], 14);
            line(context, terrain.sail, 5, [[-84, -36], [-56, -24], [56, -24], [84, -36]]);
            line(context, terrain.plank, 6, [[-24, -52], [34, -14]]);
            line(context, terrain.foam, 4, [[-90, 2], [0, 6], [90, 2]]);
        },
    },
    pine: {
        wide: 104, high: 178,
        paint: (context) => {
            block(context, terrain.trunk, -8, -30, 16, 30, 4);
            for (const [top, half, foot] of [[-96, 50, -22], [-136, 39, -70], [-174, 27, -114]]) shape(context, terrain.pine, [[0, top], [half, foot], [half * 0.4, foot - 7], [0, foot + 3], [-half * 0.4, foot - 7], [-half, foot]], 8);
            for (const [top, half, foot] of [[-96, 50, -22], [-136, 39, -70], [-174, 27, -114]]) shape(context, alpha("#ffffff", 0.09), [[0, top], [-half * 0.3, foot - 6], [-half, foot]], 6);
        },
    },
    rock: {
        wide: 104, high: 64, turns: true,
        paint: (context) => {
            shape(context, terrain.crag, [[-50, 0], [-40, -34], [-8, -62], [30, -42], [50, 0]], 12);
            shape(context, terrain.rock, [[-36, -30], [-8, -58], [24, -40], [-2, -24]], 9);
            disc(context, terrain.moss, 26, -12, 17, 7, 0.3);
        },
    },
    backpack: {
        wide: 80, high: 96, tones: reds,
        paint: (context, tone) => {
            ring(context, terrain.shade, 6, 0, -86, 10);
            for (const side of [-33, 33]) block(context, tone, side - 8, -46, 16, 38, 8);
            block(context, tone, -29, -86, 58, 86, 20);
            block(context, alpha("#ffffff", 0.2), -22, -42, 44, 34, 10);
            line(context, terrain.shade, 4, [[-24, -56], [0, -50], [24, -56]]);
            block(context, terrain.gold, -5, -56, 10, 13, 3);
        },
    },
    lantern: {
        wide: 66, high: 96, tones: reds,
        paint: (context, tone) => {
            ring(context, terrain.shade, 4, 0, -76, 17);
            drawGlow(context, 0, -38, 56, colours.warning);
            block(context, alpha(colours.warning, alphas.others), -19, -60, 38, 46, 10);
            disc(context, terrain.cap, 0, -34, 7, 12);
            block(context, tone, -27, -72, 54, 15, 7);
            block(context, tone, -29, -16, 58, 16, 7);
        },
    },
    duck: {
        wide: 84, high: 64, floats: true, tones: [terrain.sail, terrain.gold, terrain.trunk], turns: true,
        paint: (context, tone) => {
            shape(context, tone, [[-42, -32], [-22, -24], [16, -28], [28, -12], [12, 0], [-22, 0]], 13);
            disc(context, terrain.moss, 22, -44, 14);
            shape(context, terrain.gold, [[33, -48], [46, -40], [33, -37]], 4);
            disc(context, alpha(colours.chrome, alphas.tint), -6, -15, 18, 8, 0.1);
            eye(context, 26, -48, 2.4);
            line(context, terrain.foam, 4, [[-36, 2], [0, 6], [34, 2]]);
        },
    },
    owl: {
        wide: 80, high: 124,
        paint: (context) => {
            block(context, terrain.trunk, -34, -44, 68, 44, 10);
            disc(context, terrain.plank, 0, -44, 34, 10);
            disc(context, terrain.lane, 0, -78, 26, 34);
            for (const side of [-1, 1]) {
                shape(context, terrain.lane, [[side * 6, -104], [side * 22, -122], [side * 25, -98]], 4);
                disc(context, terrain.cap, side * 11, -92, 11);
                eye(context, side * 11, -92, 5);
                disc(context, terrain.timber, side * 23, -72, 8, 20, side * -0.2);
            }
            disc(context, terrain.sand, 0, -66, 14, 17);
            shape(context, terrain.gold, [[-5, -86], [5, -86], [0, -76]], 2);
        },
    },
    guitar: {
        wide: 76, high: 148, tones: [terrain.lava, terrain.macaw, terrain.gold, terrain.leaf], turns: true,
        paint: (context, tone) => {
            context.rotate(0.22);
            line(context, terrain.timber, 11, [[0, -60], [0, -136]]);
            block(context, terrain.timber, -10, -150, 20, 24, 5);
            disc(context, tone, 0, -28, 30, 27);
            disc(context, tone, 0, -62, 22, 20);
            disc(context, terrain.shade, 0, -52, 9);
            block(context, terrain.timber, -13, -22, 26, 6, 3);
            line(context, terrain.cap, 2, [[0, -22], [0, -134]]);
        },
    },
    log: {
        wide: 130, high: 50, turns: true,
        paint: (context) => {
            line(context, terrain.trunk, 40, [[-40, -22], [42, -22]]);
            for (const bark of [-30, -14]) line(context, terrain.timber, 3, [[-36, bark], [30, bark]]);
            disc(context, terrain.plank, 44, -22, 13, 20);
            ring(context, terrain.trunk, 3, 44, -22, 6, 11);
            disc(context, terrain.moss, -28, -41, 22, 6);
        },
    },
    fish: {
        wide: 92, high: 58, tones: reds, turns: true, floats: true,
        paint: (context, tone) => {
            shape(context, tone, [[-18, -28], [-46, -50], [-37, -28], [-46, -6]], 6);
            shape(context, tone, [[-12, -44], [8, -58], [20, -44]], 6);
            disc(context, tone, 7, -28, 37, 22);
            for (const stripe of [-8, 8]) line(context, terrain.cap, 6, [[stripe, -42], [stripe + 5, -28], [stripe, -14]]);
            disc(context, terrain.cap, 27, -34, 7);
            eye(context, 29, -34, 3.6);
        },
    },
    turtle: {
        wide: 126, high: 72, tones: [terrain.leaf, terrain.gold, terrain.tile], turns: true, floats: true,
        paint: (context, tone) => {
            for (const [x, tilt] of [[-36, 0.6], [26, -0.5]]) disc(context, terrain.moss, x, -11, 21, 9, tilt);
            disc(context, terrain.moss, 48, -32, 14, 12);
            shape(context, tone, [[-52, -14], [-38, -56], [4, -72], [36, -50], [44, -14]], 22);
            for (const [x, y] of [[-24, -34], [0, -50], [20, -32], [-3, -27]]) disc(context, alpha(colours.chrome, 0.18), x, y, 10, 8);
            eye(context, 53, -35);
        },
    },
    octopus: {
        wide: 118, high: 112, tones: reds, floats: true,
        paint: (context, tone) => {
            for (const arm of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) line(context, tone, 12, [[arm * 9, -46], [arm * 19, -26], [arm * 17, -8], [arm * 21, -6]]);
            disc(context, tone, 0, -72, 36, 38);
            for (const side of [-13, 13]) {
                disc(context, terrain.cap, side, -68, 9, 10);
                eye(context, side + 2, -67, 4.4);
            }
            line(context, colours.chrome, 3.5, [[-8, -50], [0, -45], [8, -50]]);
            gloss(context, -14, -94, 11, 7, -0.5);
        },
    },
    jellyfish: {
        wide: 84, high: 116, tones: [terrain.bloom, terrain.macaw, terrain.gold, "#8a6a9c"], floats: true,
        paint: (context, tone) => {
            for (const [index, x] of [-26, -9, 9, 26].entries()) line(context, tone, 6, [[x, -60], [x - 9, -40], [x + 8, -22], [x, index % 2 ? -4 : -12]]);
            shape(context, tone, [[-42, -62], [-36, -98], [0, -118], [36, -98], [42, -62]], 24);
            for (const x of [-28, 0, 28]) disc(context, tone, x, -62, 14, 8);
            gloss(context, -14, -96, 10, 7, -0.5);
            for (const side of [-10, 10]) eye(context, side, -76, 3.4);
        },
    },
    starfish: {
        wide: 76, high: 72, tones: reds,
        paint: (context, tone) => {
            for (let arm = 0; arm < 5; arm++) {
                const turn = arm * 1.257 - 1.571;
                disc(context, tone, Math.cos(turn) * 19, -34 + Math.sin(turn) * 19, 20, 10, turn);
                for (const along of [12, 24]) disc(context, alpha("#ffffff", alphas.faded), Math.cos(turn) * along, -34 + Math.sin(turn) * along, 2.8);
            }
            disc(context, tone, 0, -34, 15);
        },
    },
    shell: {
        wide: 80, high: 62, tones: [terrain.bloom, terrain.sand, terrain.drift],
        paint: (context, tone) => {
            shape(context, tone, [[-12, 0], [-40, -32], [-26, -56], [0, -64], [26, -56], [40, -32], [12, 0]], 13);
            for (const rib of [-26, -13, 0, 13, 26]) line(context, alpha(colours.chrome, alphas.tint), 4, [[rib * 0.2, -8], [rib, -52 + Math.abs(rib) * 0.4]]);
            block(context, tone, -17, -12, 34, 12, 5);
        },
    },
    chest: {
        wide: 120, high: 92,
        paint: (context) => {
            for (const [x, y] of [[-30, -56], [-8, -62], [14, -58], [34, -54]]) disc(context, terrain.gold, x, y, 14, 11);
            shape(context, terrain.trunk, [[-58, -58], [-50, -84], [0, -92], [50, -84], [58, -58]], 12);
            block(context, terrain.timber, -52, -62, 104, 9, 3);
            block(context, terrain.trunk, -54, -50, 108, 50, 7);
            for (const band of [-40, 28]) block(context, terrain.gold, band, -88, 12, 88, 3);
            block(context, terrain.gold, -12, -50, 24, 24, 5);
            disc(context, terrain.timber, 0, -38, 4, 6);
        },
    },
    coral: {
        wide: 116, high: 124, tones: [terrain.bloom, terrain.lava, terrain.gold, "#8a6a9c"],
        paint: (context, tone) => {
            for (const branch of [[[0, -4], [-4, -60], [2, -116]], [[-2, -30], [-34, -48], [-38, -96]], [[0, -44], [32, -56], [36, -104]], [[-36, -62], [-52, -70], [-52, -86]], [[34, -66], [52, -72], [52, -90]]] as const) line(context, tone, 15, branch);
            for (const [x, y] of [[0, -100], [-37, -84], [35, -90], [-2, -54]]) disc(context, alpha("#ffffff", alphas.faded), x, y, 3.4);
        },
    },
    seaweed: {
        wide: 76, high: 150, turns: true,
        paint: (context) => {
            for (const [x, high, tone] of [[-22, 104, terrain.moss], [20, 120, terrain.frond], [0, 146, terrain.leaf]] as const) line(context, tone, 13, [[x, -2], [x - 16, -high * 0.3], [x + 16, -high * 0.64], [x, -high]]);
        },
    },
    submarine: {
        wide: 196, high: 128, tones: reds, turns: true, floats: true,
        paint: (context, tone) => {
            line(context, terrain.slate, 8, [[16, -80], [16, -122], [40, -122]]);
            block(context, tone, -26, -102, 62, 44, 14);
            for (const blade of [-1, 1]) disc(context, terrain.slate, -90, -44 + blade * 15, 8, 16);
            disc(context, tone, 4, -42, 86, 40);
            for (const port of [-36, 4, 44]) {
                disc(context, terrain.gold, port, -46, 17);
                disc(context, terrain.water, port, -46, 11);
                gloss(context, port - 4, -50, 4, 3, -0.5);
            }
            line(context, alpha(colours.chrome, alphas.tint), 5, [[-64, -18], [0, -10], [66, -18]]);
        },
    },
    whale: {
        wide: 196, high: 118, turns: true, floats: true,
        paint: (context) => {
            line(context, terrain.cap, 6, [[34, -84], [32, -104], [14, -112]]);
            line(context, terrain.cap, 6, [[34, -84], [36, -104], [54, -112]]);
            shape(context, terrain.slate, [[-70, -40], [-98, -78], [-76, -72], [-62, -90], [-48, -50]], 8);
            shape(context, terrain.slate, [[-74, -42], [-20, -66], [40, -84], [90, -62], [94, -24], [50, 0], [-20, -4]], 30);
            shape(context, terrain.cap, [[-6, -18], [50, -24], [93, -30], [80, -8], [48, 0], [0, -4]], 12);
            disc(context, terrain.slate, 14, -10, 22, 9, 0.5);
            eye(context, 58, -44, 4.4);
        },
    },
    rocket: {
        wide: 100, high: 198, tones: reds,
        paint: (context, tone) => {
            for (const [flare, wide, foot] of [[terrain.lava, 17, 0], [terrain.gold, 10, -10]] as const) shape(context, flare, [[-wide, -42], [wide, -42], [0, foot]], 7);
            for (const side of [-1, 1]) shape(context, tone, [[side * 20, -96], [side * 48, -48], [side * 44, -24], [side * 18, -44]], 8);
            shape(context, terrain.sail, [[0, -206], [28, -150], [28, -38], [-28, -38], [-28, -150]], 24);
            shape(context, tone, [[0, -206], [26, -152], [-26, -152]], 12);
            disc(context, tone, 0, -118, 17);
            disc(context, terrain.water, 0, -118, 11);
            gloss(context, -16, -90, 4, 26);
        },
    },
    ufo: {
        wide: 160, high: 92, tones: reds, floats: true,
        paint: (context, tone) => {
            disc(context, terrain.surf, 0, -52, 36, 38);
            gloss(context, -14, -70, 9, 12, 0.5);
            disc(context, tone, 0, -32, 78, 22);
            disc(context, alpha(colours.chrome, alphas.tint), 0, -24, 62, 13);
            for (const bulb of [-52, -26, 0, 26, 52]) disc(context, terrain.cap, bulb, -30 + (1 - Math.abs(bulb) / 60) * 6, 6);
        },
    },
    alien: {
        wide: 84, high: 108, tones: [terrain.leaf, terrain.bloom, terrain.macaw, terrain.gold],
        paint: (context, tone) => {
            for (const side of [-1, 1]) {
                line(context, tone, 5, [[side * 12, -88], [side * 20, -102]]);
                disc(context, tone, side * 21, -102, 6);
                line(context, tone, 10, [[side * 12, -20], [side * 16, -4]]);
                line(context, tone, 8, [[side * 16, -38], [side * 34, -32], [side * 36, -46]]);
            }
            block(context, tone, -19, -50, 38, 40, 14);
            disc(context, tone, 0, -70, 34, 26);
            for (const side of [-1, 1]) disc(context, colours.chrome, side * 14, -70, 8, 12, side * 0.35);
            line(context, colours.chrome, 3, [[-6, -52], [0, -49], [6, -52]]);
        },
    },
    astronaut: {
        wide: 96, high: 136, tones: reds,
        paint: (context, tone) => {
            block(context, tone, -30, -92, 60, 56, 12);
            for (const side of [-1, 1]) {
                line(context, terrain.sail, 19, [[side * 13, -40], [side * 15, -12]]);
                block(context, tone, side * 15 - 14, -12, 28, 12, 5);
                line(context, terrain.sail, 16, [[side * 22, -78], [side * 38, -62], [side * 38, -48]]);
            }
            block(context, terrain.sail, -25, -90, 50, 58, 16);
            block(context, tone, -13, -70, 26, 15, 4);
            disc(context, terrain.sail, 0, -106, 29);
            disc(context, terrain.water, 3, -105, 21, 18);
            gloss(context, -5, -112, 7, 5, -0.5);
        },
    },
    planet: {
        wide: 150, high: 96, tones: reds, floats: true,
        paint: (context, tone) => {
            ring(context, terrain.sand, 8, 0, -48, 68, 17, -0.24);
            context.fillStyle = tone;
            context.beginPath();
            context.arc(0, -48, 42, Math.PI - 0.24, Math.PI * 2 - 0.24);
            context.fill();
            disc(context, tone, 0, -52, 40);
            for (const [y, wide] of [[-72, 26], [-58, 34]]) disc(context, alpha("#ffffff", 0.16), 0, y, wide, 5);
            line(context, terrain.sand, 8, [[-62, -28], [0, -22], [64, -52]]);
        },
    },
    star: {
        wide: 72, high: 68, tones: [terrain.gold, terrain.cap, terrain.bloom], floats: true,
        paint: (context, tone) => shape(context, tone, Array.from({ length: 10 }, (_, point): Spot => [Math.sin(point * 0.628) * (point % 2 ? 17 : 38), -33 - Math.cos(point * 0.628) * (point % 2 ? 17 : 38)]), 7),
    },
    rover: {
        wide: 160, high: 104, tones: reds, turns: true,
        paint: (context, tone) => {
            line(context, terrain.slate, 5, [[-48, -50], [-48, -94]]);
            disc(context, terrain.cap, -44, -94, 18, 9, -0.5);
            block(context, tone, -66, -58, 132, 30, 12);
            shape(context, terrain.surf, [[6, -56], [18, -88], [46, -84], [54, -56]], 8);
            block(context, terrain.gold, -30, -76, 28, 20, 4);
            for (const wheel of [-52, 0, 52]) {
                disc(context, terrain.shade, wheel, -19, 20);
                disc(context, terrain.drift, wheel, -19, 9);
            }
        },
    },
    flagpole: {
        wide: 104, high: 146, tones: reds, turns: true,
        paint: (context, tone) => {
            line(context, terrain.drift, 7, [[-42, -2], [-42, -138]]);
            disc(context, terrain.gold, -42, -140, 7);
            shape(context, tone, [[-38, -132], [0, -124], [48, -134], [44, -84], [2, -76], [-38, -84]], 9);
            disc(context, terrain.cap, 4, -105, 13);
        },
    },
    satellite: {
        wide: 164, high: 80, turns: true, floats: true,
        paint: (context) => {
            line(context, terrain.drift, 6, [[-76, -38], [76, -38]]);
            for (const left of [-80, 32]) {
                block(context, terrain.macaw, left, -58, 48, 40, 5);
                for (const cell of [16, 32]) line(context, terrain.cap, 2.5, [[left + cell, -56], [left + cell, -20]]);
            }
            block(context, terrain.gold, -22, -60, 44, 44, 8);
            disc(context, terrain.cap, -8, -66, 20, 10, -0.4);
        },
    },
    snowman: {
        wide: 110, high: 162, tones: reds,
        paint: (context, tone) => {
            for (const side of [-1, 1]) line(context, terrain.trunk, 5, [[side * 22, -78], [side * 42, -90], [side * 52, -104]]);
            for (const [y, size] of [[-34, 36], [-82, 28], [-120, 21]]) disc(context, terrain.cap, 0, y, size);
            line(context, tone, 12, [[-20, -103], [0, -97], [20, -103]]);
            line(context, tone, 11, [[10, -98], [16, -70]]);
            block(context, terrain.shade, -26, -140, 52, 7, 3);
            block(context, terrain.shade, -16, -162, 32, 24, 4);
            for (const button of [-84, -70]) eye(context, 0, button, 3.4);
            for (const side of [-7, 7]) eye(context, side, -124, 3);
            shape(context, terrain.lava, [[-2, -120], [24, -114], [-2, -112]], 3);
        },
    },
    sled: {
        wide: 140, high: 64, tones: reds, turns: true,
        paint: (context, tone) => {
            for (const leg of [-34, 24]) block(context, terrain.trunk, leg, -34, 8, 30, 2);
            line(context, terrain.slate, 7, [[-60, -4], [44, -4], [70, -12], [62, -34]]);
            block(context, tone, -62, -46, 116, 13, 6);
            line(context, terrain.sail, 4, [[54, -40], [68, -56], [60, -62]]);
        },
    },
    snowpine: {
        wide: 108, high: 180,
        paint: (context) => {
            kinds.pine.paint(context, "");
            for (const [half, foot] of [[50, -22], [39, -70], [27, -114]]) line(context, terrain.cap, 11, [[-half + 6, foot - 4], [-half * 0.4, foot - 14], [0, foot - 4], [half * 0.4, foot - 14], [half - 6, foot - 4]]);
            disc(context, terrain.cap, 0, -166, 9, 9);
        },
    },
    gift: {
        wide: 84, high: 88, tones: reds,
        paint: (context, tone) => {
            for (const side of [-1, 1]) ring(context, terrain.sail, 7, side * 14, -74, 12, 8, side * -0.5);
            block(context, tone, -36, -48, 72, 48, 6);
            block(context, tone, -41, -64, 82, 20, 6);
            block(context, alpha("#ffffff", alphas.tint), -41, -64, 82, 20, 6);
            block(context, terrain.sail, -7, -64, 14, 64, 2);
        },
    },
    penguin: {
        wide: 74, high: 94, turns: true,
        paint: (context) => {
            for (const foot of [-13, 13]) disc(context, terrain.lava, foot + 4, -4, 12, 5);
            for (const side of [-1, 1]) disc(context, terrain.shade, side * 29, -44, 7, 22, side * -0.3);
            disc(context, terrain.shade, 0, -44, 29, 42);
            disc(context, terrain.cap, 4, -36, 20, 30);
            disc(context, terrain.shade, 0, -76, 20, 17);
            for (const side of [0, 14]) {
                disc(context, terrain.cap, side, -78, 5.5);
                eye(context, side + 1, -78);
            }
            shape(context, terrain.gold, [[4, -72], [20, -68], [5, -64]], 3);
        },
    },
    igloo: {
        wide: 182, high: 102, turns: true,
        paint: (context) => {
            shape(context, terrain.cap, [[-82, 0], [-74, -60], [-20, -108], [34, -88], [58, -40], [62, 0]], 34);
            block(context, terrain.capShade, 36, -54, 54, 54, [24, 24, 4, 4]);
            block(context, terrain.water, 48, -42, 32, 42, [16, 16, 2, 2]);
            for (const [y, from, to] of [[-28, -76, 32], [-56, -68, 30]]) line(context, terrain.capShade, 3.5, [[from, y], [to, y]]);
            for (const [x, y] of [[-46, -28], [-8, -28], [-26, -56], [12, -56], [-30, 0], [10, 0]]) line(context, terrain.capShade, 3.5, [[x, y], [x, y - 26]]);
        },
    },
    fox: {
        wide: 130, high: 90, turns: true,
        paint: (context) => {
            shape(context, terrain.lava, [[-26, -32], [-44, -64], [-64, -58], [-58, -24], [-34, -18]], 14);
            disc(context, terrain.cap, -55, -55, 9, 10, 0.4);
            for (const leg of [-24, -10, 16, 28]) block(context, terrain.timber, leg - 5, -24, 10, 24, 4);
            shape(context, terrain.lava, [[-36, -46], [26, -48], [38, -26], [26, -14], [-30, -14]], 14);
            for (const ear of [24, 44]) shape(context, terrain.lava, [[ear - 8, -66], [ear + 1, -90], [ear + 9, -66]], 4);
            shape(context, terrain.lava, [[16, -72], [52, -72], [64, -48], [34, -40]], 10);
            shape(context, terrain.cap, [[34, -50], [64, -50], [38, -40]], 4);
            disc(context, colours.chrome, 62, -50, 4.4);
            for (const side of [30, 46]) eye(context, side, -60, 2.8);
        },
    },
    cabin: {
        wide: 204, high: 172, tones: reds, turns: true,
        paint: (context, tone) => {
            block(context, terrain.crag, 40, -164, 26, 60, 4);
            block(context, terrain.plank, -80, -84, 160, 84, 5);
            for (const beam of [-66, -46, -26, -8]) line(context, terrain.trunk, 3, [[-78, beam], [78, beam]]);
            shape(context, tone, [[-102, -76], [-38, -152], [38, -152], [102, -76]], 10);
            block(context, terrain.timber, -54, -56, 38, 56, [16, 16, 0, 0]);
            block(context, terrain.sail, 8, -62, 50, 38, 5);
            block(context, terrain.water, 13, -57, 40, 28, 3);
            line(context, terrain.sail, 4, [[33, -58], [33, -28]]);
        },
    },
    cake: {
        wide: 144, high: 140, tones: reds,
        paint: (context, tone) => {
            disc(context, terrain.drift, 0, -5, 71, 9);
            for (const [y, half, high] of [[-50, 58, 44], [-92, 40, 42]]) {
                block(context, terrain.sail, -half, y, half * 2, high, 8);
                block(context, tone, -half, y, half * 2, 15, 7);
                for (let drip = -half + 10; drip < half; drip += 17) disc(context, tone, drip, y + 14, 8, 9);
            }
            for (const candle of [-20, 0, 20]) {
                block(context, terrain.cap, candle - 4, -118, 8, 28, 2);
                disc(context, terrain.gold, candle, -126, 5.5, 9);
            }
        },
    },
    cupcake: {
        wide: 74, high: 88, tones: [terrain.bloom, terrain.macaw, terrain.gold, terrain.leaf],
        paint: (context, tone) => {
            shape(context, terrain.plank, [[-30, -40], [30, -40], [22, 0], [-22, 0]], 6);
            for (const fold of [-14, 0, 14]) line(context, terrain.trunk, 3, [[fold * 1.2, -36], [fold, -4]]);
            for (const [y, wide] of [[-42, 35], [-56, 27], [-69, 17]]) disc(context, tone, 0, y, wide, 12);
            disc(context, colours.danger, 2, -80, 8);
        },
    },
    partyhat: {
        wide: 78, high: 98, tones: reds,
        paint: (context, tone) => {
            shape(context, tone, [[0, -92], [35, -4], [-35, -4]], 7);
            for (const [x, y] of [[-12, -22], [14, -20], [0, -44], [-4, -66], [8, -60]]) disc(context, terrain.cap, x, y, 5);
            disc(context, terrain.gold, 0, -88, 11);
            line(context, terrain.gold, 7, [[-34, -4], [0, 0], [34, -4]]);
        },
    },
    teapot: {
        wide: 130, high: 96, tones: reds, turns: true,
        paint: (context, tone) => {
            ring(context, tone, 9, -42, -44, 19, 22);
            shape(context, tone, [[26, -22], [44, -34], [52, -68], [66, -70], [56, -22], [30, -8]], 8);
            disc(context, tone, 0, -38, 43, 37);
            disc(context, tone, 0, -74, 25, 9);
            disc(context, terrain.gold, 0, -87, 8);
            for (const [x, y] of [[-12, -36], [12, -36], [0, -48], [0, -24]]) disc(context, terrain.cap, x, y, 7);
            disc(context, terrain.gold, 0, -36, 6);
        },
    },
    mug: {
        wide: 84, high: 70, tones: reds, turns: true,
        paint: (context, tone) => {
            ring(context, tone, 8, 24, -30, 14, 16);
            block(context, tone, -36, -58, 58, 58, 11);
            disc(context, terrain.timber, -7, -56, 28, 8);
            for (const [x, y] of [[-16, -58], [-2, -56]]) block(context, terrain.cap, x - 6, y - 5, 12, 10, 3);
            gloss(context, -26, -28, 4, 16);
        },
    },
    icecream: {
        wide: 66, high: 122, tones: [terrain.bloom, terrain.sail, terrain.leaf, terrain.macaw],
        paint: (context, tone) => {
            shape(context, terrain.plank, [[-23, -62], [23, -62], [0, 0]], 6);
            for (const way of [-1, 1]) for (const along of [0, 10]) line(context, terrain.trunk, 2.5, [[way * (along - 14), -56], [way * (along - 2), -26]]);
            disc(context, tone, 0, -70, 29, 25);
            disc(context, terrain.cap, 0, -94, 22, 20);
            disc(context, colours.danger, 3, -114, 8);
            for (const drip of [-18, 0, 17]) disc(context, tone, drip, -54, 8, 10);
        },
    },
    donut: {
        wide: 84, high: 82, tones: [terrain.bloom, terrain.timber, terrain.macaw, terrain.gold],
        paint: (context, tone) => {
            ring(context, terrain.plank, 27, 0, -40, 26);
            ring(context, tone, 19, 0, -41, 26);
            for (let crumb = 0; crumb < 9; crumb++) line(context, [terrain.cap, terrain.lava, terrain.leaf][crumb % 3], 4, [[Math.cos(crumb * 0.7) * 22, -41 + Math.sin(crumb * 0.7) * 22], [Math.cos(crumb * 0.7 + 0.2) * 28, -41 + Math.sin(crumb * 0.7 + 0.2) * 28]]);
        },
    },
    chair: {
        wide: 98, high: 152, tones: reds, turns: true,
        paint: (context, tone) => {
            for (const leg of [-38, 28]) block(context, terrain.trunk, leg, -66, 10, 66, 4);
            block(context, terrain.trunk, -40, -148, 11, 90, 5);
            block(context, tone, -42, -142, 16, 58, 7);
            block(context, tone, -42, -76, 86, 16, 7);
        },
    },
    elephant: {
        wide: 200, high: 142, turns: true,
        paint: (context) => {
            line(context, terrain.drift, 6, [[-74, -86], [-90, -66], [-88, -50]]);
            for (const leg of [-60, -30, 14, 40]) block(context, terrain.drift, leg - 14, -50, 28, 50, 8);
            disc(context, terrain.drift, -14, -82, 64, 46);
            line(context, terrain.drift, 22, [[74, -92], [92, -60], [86, -22], [72, -16]]);
            disc(context, terrain.drift, 58, -104, 34, 32);
            disc(context, terrain.slate, 36, -100, 23, 31, 0.2);
            shape(context, terrain.cap, [[68, -78], [88, -58], [76, -72]], 3);
            eye(context, 70, -110, 4);
        },
    },
    giraffe: {
        wide: 136, high: 232, turns: true,
        paint: (context) => {
            for (const leg of [-42, -26, 10, 26]) block(context, terrain.gold, leg - 6, -84, 12, 84, 4);
            disc(context, terrain.gold, -8, -92, 46, 27);
            line(context, terrain.gold, 24, [[24, -98], [40, -150], [44, -200]]);
            for (const horn of [40, 50]) line(context, terrain.trunk, 4, [[horn, -212], [horn, -228]]);
            disc(context, terrain.gold, 50, -206, 22, 13, 0.2);
            for (const [x, y, size] of [[-30, -98, 10], [-8, -86, 11], [12, -102, 10], [30, -126, 8], [38, -154, 8], [40, -180, 6]]) disc(context, terrain.trunk, x, y, size, size * 0.84);
            disc(context, terrain.sand, 64, -202, 9, 8);
            eye(context, 48, -211, 3);
        },
    },
    lion: {
        wide: 146, high: 112, turns: true,
        paint: (context) => {
            line(context, terrain.gold, 7, [[-44, -50], [-66, -60], [-62, -84]]);
            disc(context, terrain.trunk, -62, -86, 10);
            for (const leg of [-38, -22, 14, 28]) block(context, terrain.gold, leg - 7, -30, 14, 30, 5);
            disc(context, terrain.gold, -6, -46, 46, 24);
            for (let tuft = 0; tuft < 10; tuft++) disc(context, terrain.tile, 36 + Math.cos(tuft * 0.628) * 24, -70 + Math.sin(tuft * 0.628) * 25, 13);
            disc(context, terrain.gold, 38, -68, 24, 23);
            disc(context, terrain.cap, 44, -58, 12, 8);
            disc(context, colours.chrome, 46, -65, 5, 3.6);
            for (const side of [30, 50]) eye(context, side, -74, 3.2);
        },
    },
    horse: {
        wide: 158, high: 142, tones: [terrain.trunk, terrain.sail, terrain.slate], turns: true,
        paint: (context, tone) => {
            line(context, terrain.timber, 13, [[-50, -82], [-70, -66], [-66, -34]]);
            for (const leg of [-42, -26, 20, 34]) block(context, tone, leg - 6, -52, 12, 52, 4);
            disc(context, tone, -6, -70, 50, 26);
            shape(context, tone, [[14, -72], [30, -128], [50, -130], [52, -100], [40, -60]], 11);
            shape(context, tone, [[34, -134], [54, -132], [78, -106], [70, -94], [46, -102]], 9);
            shape(context, tone, [[34, -126], [38, -142], [46, -126]], 3);
            line(context, terrain.timber, 12, [[32, -132], [18, -108], [10, -86]]);
            eye(context, 54, -119, 3.2);
        },
    },
    parrot: {
        wide: 80, high: 100, tones: [terrain.tile, terrain.leaf, terrain.macaw], turns: true,
        paint: (context, tone) => {
            line(context, terrain.trunk, 8, [[-34, -22], [36, -22]]);
            shape(context, terrain.gold, [[-16, -34], [-34, -2], [-18, 0], [-2, -26]], 5);
            disc(context, tone, 0, -50, 22, 31, 0.2);
            disc(context, terrain.gold, -9, -46, 11, 23, 0.35);
            disc(context, tone, 10, -80, 18, 17);
            disc(context, terrain.cap, 15, -81, 8);
            eye(context, 16, -81, 3);
            shape(context, terrain.shade, [[24, -88], [38, -78], [26, -68]], 4);
        },
    },
    snake: {
        wide: 138, high: 68, tones: [terrain.leaf, terrain.lava, "#8a6a9c"], turns: true,
        paint: (context, tone) => {
            line(context, tone, 17, [[-60, -8], [-44, -34], [-26, -6], [-6, -32], [14, -8], [32, -10], [40, -40], [46, -54]]);
            disc(context, tone, 50, -54, 15, 11, 0.2);
            line(context, colours.danger, 3.5, [[62, -52], [70, -50]]);
            for (const [x, y] of [[-44, -22], [-26, -13], [-6, -22], [14, -13], [36, -28]]) disc(context, terrain.gold, x, y, 4.5);
            eye(context, 53, -58, 2.8);
        },
    },
    flamingo: {
        wide: 94, high: 148, turns: true,
        paint: (context) => {
            line(context, terrain.bloom, 5, [[-4, -60], [-4, -2]]);
            line(context, terrain.bloom, 5, [[6, -60], [18, -38], [4, -30]]);
            line(context, terrain.bloom, 10, [[20, -78], [44, -96], [12, -116], [26, -136]]);
            disc(context, terrain.bloom, -4, -74, 34, 22, -0.15);
            disc(context, alpha(colours.danger, alphas.soft), -14, -76, 20, 11, -0.2);
            disc(context, terrain.bloom, 28, -134, 12, 10);
            shape(context, terrain.shade, [[37, -138], [48, -124], [36, -126]], 4);
            eye(context, 31, -137, 2.4);
        },
    },
    monkey: {
        wide: 104, high: 108, turns: true,
        paint: (context) => {
            line(context, terrain.trunk, 7, [[-20, -14], [-46, -20], [-46, -52], [-34, -54]]);
            for (const side of [-1, 1]) {
                line(context, terrain.trunk, 12, [[side * 12, -18], [side * 22, -6]]);
                line(context, terrain.trunk, 10, [[side * 16, -44], [side * 34, -36], [side * 26, -22]]);
                disc(context, terrain.trunk, side * 29, -80, 11);
                disc(context, terrain.sand, side * 29, -80, 6);
            }
            disc(context, terrain.trunk, 0, -34, 23, 28);
            disc(context, terrain.sand, 0, -30, 14, 18);
            disc(context, terrain.trunk, 0, -80, 27, 25);
            disc(context, terrain.sand, 0, -74, 20, 17);
            for (const side of [-8, 8]) eye(context, side, -80, 3.4);
            line(context, terrain.timber, 3, [[-8, -67], [0, -62], [8, -67]]);
        },
    },
    palmtree: {
        wide: 168, high: 212, turns: true,
        paint: (context) => {
            line(context, terrain.trunk, 16, [[-14, -4], [-12, -80], [8, -156]]);
            for (const [knot, x] of [[-40, -14], [-76, -11], [-112, -4]]) line(context, terrain.timber, 3, [[x - 7, knot], [x + 8, knot - 4]]);
            for (const [tipX, tipY] of [[-72, -134], [-58, -188], [80, -128], [70, -184], [8, -206]]) line(context, tipY < -180 ? terrain.leaf : terrain.frond, 19, [[8, -158], [8 + (tipX - 8) * 0.5, tipY - 18], [tipX, tipY + 6]]);
            for (const nut of [0, 17]) disc(context, terrain.timber, nut, -146, 9);
        },
    },
    cactus: {
        wide: 104, high: 140, tones: [terrain.bloom, terrain.gold, terrain.lava], turns: true,
        paint: (context, tone) => {
            line(context, terrain.frond, 22, [[-6, -58], [-38, -56], [-38, -92]]);
            line(context, terrain.frond, 20, [[6, -44], [38, -42], [38, -70]]);
            line(context, terrain.frond, 34, [[0, -16], [0, -112]]);
            for (const rib of [-8, 6]) line(context, alpha(terrain.cap, alphas.faded), 2.5, [[rib, -12], [rib, -116]]);
            for (const [x, y] of [[0, -130], [-38, -104], [38, -82]]) for (let petal = 0; petal < 5; petal++) disc(context, tone, x + Math.cos(petal * 1.257) * 6, y + Math.sin(petal * 1.257) * 6, 5.5);
        },
    },
    camel: {
        wide: 178, high: 144, turns: true,
        paint: (context) => {
            for (const leg of [-52, -36, 14, 30]) block(context, terrain.lane, leg - 6, -60, 12, 60, 4);
            for (const hump of [-36, 10]) disc(context, terrain.lane, hump, -96, 24, 28);
            disc(context, terrain.lane, -12, -78, 56, 25);
            line(context, terrain.lane, 19, [[32, -76], [66, -72], [64, -126]]);
            shape(context, terrain.lane, [[54, -138], [72, -140], [88, -122], [82, -112], [58, -116]], 8);
            shape(context, terrain.tile, [[-34, -104], [10, -104], [16, -66], [-40, -66]], 8);
            line(context, terrain.gold, 5, [[-38, -68], [14, -68]]);
            eye(context, 70, -129, 3);
        },
    },
    pyramid: {
        wide: 244, high: 150,
        paint: (context) => {
            shape(context, terrain.thatch, [[-122, 0], [0, -154], [122, 0]], 8);
            shape(context, alpha(colours.chrome, 0.2), [[22, 0], [0, -154], [122, 0]], 8);
            for (const row of [-32, -64, -96]) line(context, alpha(terrain.timber, alphas.faded), 3.5, [[-118 - row * 0.78, row], [118 + row * 0.78, row]]);
            block(context, terrain.timber, -42, -38, 28, 38, 4);
        },
    },
    knight: {
        wide: 108, high: 152, tones: reds, turns: true,
        paint: (context, tone) => {
            for (const side of [-1, 1]) line(context, terrain.slate, 18, [[side * 12, -44], [side * 14, -8]]);
            line(context, terrain.drift, 7, [[42, -30], [42, -136]]);
            shape(context, terrain.cap, [[34, -132], [42, -154], [50, -132]], 3);
            block(context, terrain.drift, -26, -98, 52, 58, 14);
            block(context, tone, -14, -92, 28, 52, 5);
            line(context, terrain.slate, 13, [[20, -86], [38, -74], [42, -70]]);
            disc(context, tone, -34, -66, 20, 24);
            disc(context, terrain.gold, -34, -66, 8);
            disc(context, tone, -8, -138, 18, 9, -0.5);
            block(context, terrain.drift, -19, -134, 38, 40, 14);
            block(context, colours.chrome, -11, -120, 28, 7, 3);
        },
    },
    dragon: {
        wide: 204, high: 152, tones: [terrain.leaf, terrain.tile, "#8a6a9c", terrain.macaw], turns: true,
        paint: (context, tone) => {
            line(context, tone, 18, [[-40, -36], [-76, -16], [-92, -40], [-84, -58]]);
            shape(context, terrain.gold, [[-92, -58], [-84, -80], [-74, -58]], 4);
            shape(context, terrain.gold, [[-16, -72], [-62, -140], [-18, -126], [4, -142], [14, -78]], 8);
            for (const leg of [-26, 20]) block(context, tone, leg - 11, -32, 24, 32, 8);
            disc(context, tone, -4, -52, 46, 34);
            disc(context, terrain.sand, 12, -40, 26, 22);
            line(context, tone, 24, [[30, -62], [58, -78], [54, -116]]);
            shape(context, tone, [[38, -138], [64, -140], [96, -116], [90, -102], [46, -106]], 12);
            for (const horn of [42, 54]) shape(context, terrain.gold, [[horn - 5, -134], [horn - 4, -152], [horn + 7, -134]], 3);
            disc(context, terrain.cap, 64, -124, 7);
            eye(context, 66, -124, 3.4);
            disc(context, colours.chrome, 88, -114, 2.6);
        },
    },
    tower: {
        wide: 124, high: 240, tones: reds,
        paint: (context, tone) => {
            block(context, terrain.slab, -42, -150, 84, 150, 4);
            for (const [x, y] of [[-34, -120], [10, -100], [-20, -72], [14, -48], [-32, -30]]) block(context, terrain.ruin, x, y, 24, 12, 4);
            for (const merlon of [-52, -22, 8, 34]) block(context, terrain.slab, merlon, -170, 18, 26, 3);
            block(context, terrain.slab, -52, -156, 104, 18, 4);
            shape(context, tone, [[-46, -166], [0, -240], [46, -166]], 8);
            block(context, terrain.shade, -12, -134, 24, 34, [12, 12, 2, 2]);
            block(context, terrain.timber, -17, -46, 34, 46, [17, 17, 0, 0]);
        },
    },
    banner: {
        wide: 84, high: 142, tones: reds, floats: true,
        paint: (context, tone) => {
            line(context, terrain.gold, 7, [[-38, -134], [38, -134]]);
            shape(context, tone, [[-32, -132], [32, -132], [32, -14], [0, -36], [-32, -14]], 5);
            for (let point = 0; point < 3; point++) shape(context, terrain.cap, [[-20 + point * 13, -70], [-14 + point * 13, -98], [-7 + point * 13, -70]], 3);
            block(context, terrain.cap, -20, -74, 40, 12, 4);
        },
    },
    cauldron: {
        wide: 104, high: 94, tones: [terrain.leaf, terrain.bloom, "#8a6a9c"],
        paint: (context, tone) => {
            for (const leg of [-26, 26]) line(context, terrain.shade, 9, [[leg * 0.8, -12], [leg, -3]]);
            disc(context, terrain.shade, 0, -38, 45, 35);
            disc(context, terrain.slate, 0, -66, 42, 12);
            disc(context, tone, 0, -67, 35, 8);
            for (const [x, y, size] of [[-16, -76, 8], [4, -82, 11], [19, -73, 7]]) disc(context, tone, x, y, size);
            gloss(context, -24, -44, 5, 13, 0.4);
        },
    },
    witchhat: {
        wide: 108, high: 92, tones: ["#8a6a9c", terrain.leaf, terrain.lava], turns: true,
        paint: (context, tone) => {
            shape(context, terrain.shade, [[-32, -12], [-10, -70], [16, -94], [28, -82], [12, -66], [34, -12]], 9);
            disc(context, terrain.shade, 0, -10, 53, 10);
            shape(context, tone, [[-31, -14], [-26, -30], [25, -30], [33, -14]], 4);
            block(context, terrain.gold, -9, -32, 18, 18, 4);
        },
    },
    well: {
        wide: 136, high: 144, tones: reds,
        paint: (context, tone) => {
            for (const post of [-46, 36]) block(context, terrain.trunk, post, -112, 10, 78, 3);
            shape(context, tone, [[-68, -98], [-32, -142], [32, -142], [68, -98]], 8);
            line(context, terrain.sand, 4, [[4, -100], [4, -70]]);
            block(context, terrain.plank, -10, -74, 28, 26, 5);
            block(context, terrain.slab, -54, -48, 108, 48, 9);
            for (const [x, y] of [[-44, -40], [-8, -40], [26, -40], [-26, -20], [12, -20]]) block(context, terrain.ruin, x, y, 24, 13, 4);
        },
    },
    car: {
        wide: 190, high: 92, tones: reds, turns: true,
        paint: (context, tone) => {
            shape(context, tone, [[-58, -50], [-36, -90], [26, -90], [54, -50]], 12);
            for (const pane of [[[-42, -54], [-28, -80], [-6, -80], [-6, -54]], [[4, -54], [4, -80], [22, -80], [38, -54]]] as const) shape(context, terrain.surf, pane, 5);
            block(context, tone, -92, -56, 184, 38, 15);
            block(context, terrain.cap, 76, -48, 15, 12, 5);
            block(context, colours.danger, -92, -48, 10, 12, 4);
            for (const wheel of [-52, 52]) {
                disc(context, terrain.shade, wheel, -18, 20);
                disc(context, terrain.drift, wheel, -18, 9);
            }
        },
    },
    bus: {
        wide: 252, high: 136, tones: reds, turns: true,
        paint: (context, tone) => {
            block(context, tone, -122, -134, 244, 114, 18);
            for (let pane = 0; pane < 4; pane++) block(context, terrain.surf, -108 + pane * 45, -116, 38, 40, 6);
            block(context, terrain.surf, 76, -116, 38, 74, 6);
            line(context, terrain.sail, 7, [[-120, -56], [66, -56]]);
            block(context, terrain.cap, 108, -38, 12, 12, 4);
            for (const wheel of [-74, 60]) {
                disc(context, terrain.shade, wheel, -21, 22);
                disc(context, terrain.drift, wheel, -21, 10);
            }
        },
    },
    trafficlight: {
        wide: 64, high: 180,
        paint: (context) => {
            block(context, terrain.shade, -5, -90, 10, 90, 3);
            block(context, terrain.shade, -23, -176, 46, 94, 12);
            for (const [y, tone] of [[-160, colours.danger], [-130, terrain.gold], [-100, terrain.leaf]] as const) disc(context, tone, 0, y, 12);
        },
    },
    streetlamp: {
        wide: 84, high: 212, turns: true,
        paint: (context) => {
            block(context, terrain.shade, -26, -10, 24, 10, 3);
            line(context, terrain.shade, 8, [[-14, -6], [-14, -200], [6, -206], [24, -196]]);
            drawGlow(context, 24, -178, 50, colours.warning);
            shape(context, terrain.shade, [[8, -186], [16, -198], [32, -198], [40, -186]], 4);
            disc(context, terrain.cap, 24, -182, 13, 10);
        },
    },
    hydrant: {
        wide: 68, high: 88, tones: [terrain.tile, terrain.gold, terrain.macaw],
        paint: (context, tone) => {
            block(context, tone, -27, -12, 54, 12, 4);
            block(context, tone, -19, -64, 38, 56, 6);
            for (const side of [-1, 1]) block(context, tone, side * 24 - 8, -50, 16, 18, 5);
            disc(context, tone, 0, -66, 23, 17);
            disc(context, terrain.cap, 0, -42, 9);
            block(context, tone, -6, -88, 12, 10, 3);
            gloss(context, -10, -72, 5, 4);
        },
    },
    bench: {
        wide: 164, high: 82,
        paint: (context) => {
            for (const leg of [-62, 52]) block(context, terrain.shade, leg, -80, 10, 80, 3);
            for (const slat of [-78, -62]) block(context, terrain.plank, -78, slat, 156, 12, 4);
            block(context, terrain.plank, -80, -42, 160, 14, 5);
        },
    },
    mailbox: {
        wide: 74, high: 108, tones: [terrain.tile, terrain.macaw, terrain.gold],
        paint: (context, tone) => {
            for (const leg of [-26, 16]) block(context, terrain.shade, leg, -14, 10, 14, 2);
            block(context, tone, -32, -106, 64, 96, [28, 28, 6, 6]);
            block(context, colours.chrome, -20, -78, 40, 8, 3);
            block(context, terrain.sail, -18, -56, 36, 26, 4);
            line(context, tone, 3, [[-16, -54], [0, -42], [16, -54]]);
        },
    },
    scooter: {
        wide: 130, high: 108, tones: reds, turns: true,
        paint: (context, tone) => {
            for (const wheel of [-42, 46]) {
                disc(context, terrain.shade, wheel, -17, 18);
                disc(context, terrain.drift, wheel, -17, 8);
            }
            line(context, terrain.shade, 7, [[46, -20], [32, -100], [20, -104]]);
            shape(context, tone, [[-62, -54], [-14, -56], [-4, -24], [28, -24], [34, -72], [46, -66], [42, -14], [-50, -18]], 9);
            block(context, terrain.shade, -62, -66, 52, 14, 7);
            disc(context, terrain.gold, 44, -76, 8);
        },
    },
    parasol: {
        wide: 178, high: 182, tones: reds, turns: true,
        paint: (context, tone) => {
            line(context, terrain.sail, 7, [[-14, 0], [12, -160]]);
            context.translate(12, -118);
            context.rotate(0.16);
            for (let part = 0; part < 6; part++) shape(context, part % 2 ? terrain.sail : tone, [[0, -58], [-84 + part * 28, 0], [-56 + part * 28, 0]], 2);
            for (let part = 0; part < 6; part++) disc(context, part % 2 ? terrain.sail : tone, -70 + part * 28, 0, 14, 8);
            disc(context, terrain.gold, 0, -58, 6);
        },
    },
    sandcastle: {
        wide: 148, high: 118, tones: reds,
        paint: (context, tone) => {
            line(context, terrain.trunk, 4, [[0, -80], [0, -116]]);
            shape(context, tone, [[2, -116], [26, -107], [2, -98]], 3);
            for (const [x, high] of [[-50, 62], [50, 62], [0, 84]]) {
                block(context, terrain.plaster, x - 22, -high, 44, high, 4);
                for (const merlon of [-22, -6, 10]) block(context, terrain.plaster, x + merlon, -high - 9, 12, 14, 3);
            }
            block(context, terrain.slab, -62, -34, 124, 34, 6);
            block(context, terrain.timber, -12, -28, 24, 28, [12, 12, 0, 0]);
            for (const pane of [-50, 50]) block(context, terrain.timber, pane - 5, -50, 10, 14, 4);
        },
    },
    deckchair: {
        wide: 136, high: 100, tones: reds, turns: true,
        paint: (context, tone) => {
            for (const legs of [[[-50, -94], [40, -2]], [[-40, -2], [56, -46]], [[-52, -40], [-34, -4]]] as const) line(context, terrain.trunk, 8, legs);
            shape(context, tone, [[-60, -96], [-40, -98], [10, -40], [58, -54], [60, -42], [6, -24]], 6);
            line(context, terrain.sail, 5, [[-50, -92], [8, -33], [56, -48]]);
        },
    },
    surfboard: {
        wide: 66, high: 190, tones: reds,
        paint: (context, tone) => {
            shape(context, tone, [[0, -194], [30, -130], [30, -50], [12, 0], [-12, 0], [-30, -50], [-30, -130]], 24);
            line(context, terrain.cap, 7, [[0, -176], [0, -10]]);
            for (const band of [-120, -100]) line(context, terrain.cap, 6, [[-25, band], [25, band]]);
        },
    },
    bucket: {
        wide: 84, high: 92, tones: reds, turns: true,
        paint: (context, tone) => {
            line(context, terrain.gold, 9, [[16, -52], [32, -88]]);
            ring(context, terrain.drift, 5, 0, -52, 31, 29);
            disc(context, terrain.sand, 0, -54, 29, 10);
            shape(context, tone, [[-35, -54], [35, -54], [25, 0], [-25, 0]], 8);
            shape(context, terrain.cap, [[0, -44], [6, -32], [18, -30], [8, -22], [11, -10], [0, -17], [-11, -10], [-8, -22], [-18, -30], [-6, -32]], 3);
        },
    },
    fridge: {
        wide: 132, high: 238, tones: [terrain.drift, terrain.tile, terrain.leaf, terrain.gold],
        paint: (context, tone) => {
            for (const foot of [-50, 36]) block(context, terrain.shade, foot, -8, 14, 8, 2);
            block(context, tone, -62, -236, 124, 230, 18);
            line(context, alpha(colours.chrome, alphas.soft), 4, [[-60, -156], [60, -156]]);
            for (const [y, high] of [[-204, 34], [-138, 52]]) block(context, terrain.cap, 40, y, 9, high, 4);
            for (const [x, y, dot] of [[-38, -124, terrain.lava], [-20, -112, terrain.macaw]] as const) disc(context, dot, x, y, 7);
            block(context, terrain.cap, -46, -104, 32, 36, 3);
        },
    },
    oven: {
        wide: 150, high: 138, tones: [terrain.drift, terrain.tile, terrain.macaw, terrain.gold],
        paint: (context, tone) => {
            block(context, tone, -70, -126, 140, 126, 9);
            block(context, terrain.shade, -74, -134, 148, 12, 5);
            for (const knob of [-46, -16, 14, 44]) disc(context, terrain.cap, knob, -108, 8);
            block(context, terrain.shade, -52, -84, 104, 66, 10);
            block(context, terrain.lava, -42, -74, 84, 46, 7);
            disc(context, terrain.plank, 0, -38, 30, 14);
            line(context, terrain.cap, 7, [[-44, -90], [44, -90]]);
        },
    },
    pot: {
        wide: 122, high: 84, tones: reds,
        paint: (context, tone) => {
            for (const side of [-1, 1]) ring(context, terrain.shade, 8, side * 46, -38, 11, 8);
            block(context, tone, -44, -58, 88, 58, 12);
            disc(context, tone, 0, -60, 47, 13);
            disc(context, alpha("#ffffff", alphas.tint), 0, -60, 47, 13);
            disc(context, terrain.shade, 0, -76, 9, 7);
            gloss(context, -30, -32, 5, 16);
        },
    },
    toaster: {
        wide: 108, high: 86, tones: reds, turns: true,
        paint: (context, tone) => {
            for (const slice of [-24, 8]) {
                block(context, terrain.plank, slice - 8, -84, 34, 46, 12);
                block(context, terrain.sand, slice - 3, -79, 24, 38, 8);
            }
            block(context, tone, -48, -58, 92, 54, 16);
            for (const foot of [-38, 22]) block(context, terrain.shade, foot, -6, 14, 6, 2);
            block(context, terrain.shade, 42, -44, 11, 16, 4);
            line(context, alpha("#ffffff", alphas.faded), 5, [[-34, -22], [30, -22]]);
        },
    },
    pendant: {
        wide: 112, high: 130, tones: reds, floats: true,
        paint: (context, tone) => {
            line(context, terrain.shade, 5, [[0, -128], [0, -62]]);
            drawGlow(context, 0, -10, 62, colours.warning);
            disc(context, terrain.cap, 0, -14, 15);
            shape(context, tone, [[-16, -68], [16, -68], [54, -16], [-54, -16]], 10);
            gloss(context, -18, -40, 6, 15, 0.6);
        },
    },
    stool: {
        wide: 78, high: 96, tones: reds,
        paint: (context, tone) => {
            for (const side of [-1, 1]) line(context, terrain.trunk, 8, [[side * 18, -84], [side * 30, -4]]);
            line(context, terrain.trunk, 6, [[-24, -36], [24, -36]]);
            block(context, tone, -35, -96, 70, 18, 9);
        },
    },
    ferriswheel: {
        wide: 226, high: 250,
        paint: (context) => {
            for (const side of [-1, 1]) line(context, terrain.slate, 10, [[0, -136], [side * 58, -2]]);
            ring(context, terrain.cap, 6, 0, -136, 92);
            for (let cabin = 0; cabin < 8; cabin++) {
                const [x, y] = [Math.cos(cabin * 0.785) * 92, -136 + Math.sin(cabin * 0.785) * 92];
                line(context, terrain.cap, 3.5, [[0, -136], [x, y]]);
                block(context, reds[cabin % 5], x - 15, y - 4, 30, 24, 9);
                block(context, terrain.shade, x - 10, y, 20, 8, 3);
            }
            disc(context, terrain.gold, 0, -136, 14);
        },
    },
    circus: {
        wide: 240, high: 194, tones: reds,
        paint: (context, tone) => {
            line(context, terrain.trunk, 5, [[0, -150], [0, -192]]);
            shape(context, tone, [[3, -192], [34, -181], [3, -170]], 3);
            for (let part = 0; part < 6; part++) block(context, part % 2 ? terrain.sail : tone, -96 + part * 32, -92, 33, 92, 0);
            shape(context, terrain.shade, [[-24, 0], [0, -76], [24, 0]], 4);
            for (let part = 0; part < 6; part++) shape(context, part % 2 ? terrain.sail : tone, [[0, -160], [-117 + part * 39, -84], [-78 + part * 39, -84]], 2);
            for (let part = 0; part < 6; part++) disc(context, part % 2 ? terrain.sail : tone, -98 + part * 39, -84, 19, 10);
        },
    },
    popcorn: {
        wide: 96, high: 128, tones: [terrain.tile, terrain.macaw, terrain.leaf],
        paint: (context, tone) => {
            for (const [x, y] of [[-28, -88], [-12, -96], [6, -94], [24, -90], [-20, -106], [0, -112], [17, -106], [-4, -100]]) {
                disc(context, terrain.sail, x, y, 12);
                disc(context, terrain.gold, x + 3, y + 3, 4);
            }
            for (let part = 0; part < 5; part++) shape(context, part % 2 ? terrain.sail : tone, [[-42 + part * 17, -88], [-25 + part * 17, -88], [-18 + part * 12, 0], [-30 + part * 12, 0]], 1);
        },
    },
    hotairballoon: {
        wide: 144, high: 198, tones: reds, floats: true,
        paint: (context, tone) => {
            for (const side of [-1, 1]) line(context, terrain.sail, 3, [[side * 34, -76], [side * 15, -30]]);
            shape(context, tone, [[-16, -62], [-70, -128], [-46, -192], [46, -192], [70, -128], [16, -62]], 44);
            for (const [half, colour] of [[44, terrain.sail], [17, tone]] as const) disc(context, colour, 0, -130, half, 62);
            block(context, terrain.plank, -19, -32, 38, 32, 6);
            line(context, terrain.trunk, 4, [[-17, -16], [17, -16]]);
        },
    },
    pinwheel: {
        wide: 88, high: 136, tones: reds,
        paint: (context, tone) => {
            line(context, terrain.sail, 6, [[0, 0], [0, -92]]);
            for (let blade = 0; blade < 4; blade++) {
                context.save();
                context.translate(0, -92);
                context.rotate(blade * 1.571 + 0.2);
                shape(context, blade % 2 ? terrain.cap : tone, [[0, 0], [6, -42], [34, -26]], 6);
                context.restore();
            }
            disc(context, terrain.gold, 0, -92, 7);
        },
    },
    teddy: {
        wide: 100, high: 118, tones: [terrain.plank, terrain.bloom, terrain.drift],
        paint: (context, tone) => {
            for (const side of [-1, 1]) {
                disc(context, tone, side * 26, -12, 19, 13);
                disc(context, terrain.cap, side * 29, -11, 9, 7);
                disc(context, tone, side * 32, -50, 11, 19, side * -0.6);
                disc(context, tone, side * 23, -104, 12);
            }
            disc(context, tone, 0, -38, 29, 31);
            disc(context, terrain.cap, 0, -34, 17, 19);
            disc(context, tone, 0, -84, 30, 27);
            disc(context, terrain.cap, 0, -75, 14, 11);
            disc(context, colours.chrome, 0, -80, 5, 4);
            for (const side of [-12, 12]) eye(context, side, -90, 3.4);
        },
    },
    robot: {
        wide: 112, high: 132, tones: reds,
        paint: (context, tone) => {
            line(context, terrain.slate, 5, [[0, -108], [0, -124]]);
            disc(context, terrain.gold, 0, -126, 7);
            for (const side of [-1, 1]) {
                block(context, terrain.slate, side * 18 - 8, -24, 16, 18, 3);
                block(context, tone, side * 18 - 14, -10, 28, 10, 4);
                line(context, terrain.slate, 10, [[side * 32, -62], [side * 46, -50], [side * 44, -34]]);
                disc(context, tone, side * 44, -30, 9);
            }
            block(context, tone, -33, -70, 66, 48, 10);
            block(context, terrain.cap, -20, -60, 40, 24, 5);
            for (const [x, light] of [[-10, terrain.leaf], [0, terrain.gold], [10, colours.danger]] as const) disc(context, light, x, -48, 4);
            block(context, tone, -28, -112, 56, 38, 12);
            for (const side of [-12, 12]) {
                disc(context, terrain.cap, side, -95, 8.5);
                eye(context, side, -95, 4);
            }
            line(context, colours.chrome, 3, [[-9, -81], [9, -81]]);
        },
    },
    toytrain: {
        wide: 208, high: 96, tones: reds, turns: true,
        paint: (context, tone) => {
            line(context, terrain.shade, 6, [[-34, -22], [0, -22]]);
            for (const [x, load] of [[-80, terrain.leaf], [-62, terrain.tile], [-44, terrain.macaw]] as const) disc(context, load, x, -58, 12);
            block(context, terrain.gold, -98, -56, 70, 38, 6);
            block(context, tone, 0, -88, 42, 70, 7);
            block(context, terrain.surf, 9, -78, 24, 24, 5);
            block(context, tone, 36, -56, 60, 38, 14);
            block(context, terrain.shade, 66, -82, 16, 30, 4);
            block(context, terrain.gold, 61, -90, 26, 10, 4);
            for (const wheel of [-82, -46, 16, 50, 82]) {
                disc(context, terrain.shade, wheel, -14, 14);
                disc(context, terrain.cap, wheel, -14, 5);
            }
        },
    },
    blocks: {
        wide: 124, high: 120, turns: true,
        paint: (context) => {
            for (const [x, y, tone, sign] of [[-60, -58, terrain.tile, terrain.gold], [2, -58, terrain.macaw, terrain.cap], [-32, -118, terrain.leaf, terrain.cap]] as const) {
                block(context, tone, x, y, 58, 58, 8);
                block(context, alpha("#ffffff", alphas.tint), x + 8, y + 8, 42, 42, 5);
                disc(context, sign, x + 29, y + 29, 12);
            }
        },
    },
    drum: {
        wide: 104, high: 98, tones: reds,
        paint: (context, tone) => {
            for (const [from, to] of [[-40, 4], [40, -4]]) line(context, terrain.plank, 6, [[from, -94], [to, -68]]);
            block(context, tone, -46, -62, 92, 54, 6);
            disc(context, tone, 0, -10, 46, 10);
            for (let lace = 0; lace < 4; lace++) line(context, terrain.sail, 3.5, [[-44 + lace * 22, -54], [-33 + lace * 22, -8], [-22 + lace * 22, -54]]);
            disc(context, terrain.gold, 0, -62, 48, 13);
            disc(context, terrain.cap, 0, -64, 43, 10);
        },
    },
    kite: {
        wide: 104, high: 150, tones: reds, turns: true, floats: true,
        paint: (context, tone) => {
            line(context, terrain.sail, 3, [[4, -54], [-14, -34], [10, -18], [-8, 0]]);
            for (const [x, y] of [[-4, -38], [2, -16]]) for (const side of [-1, 1]) disc(context, terrain.sail, x + side * 9, y, 9, 5, side * 0.4);
            shape(context, tone, [[0, -150], [44, -106], [4, -50], [-38, -100]], 6);
            shape(context, alpha("#ffffff", 0.28), [[0, -150], [44, -106], [2, -102]], 5);
            shape(context, alpha("#ffffff", 0.28), [[4, -50], [-38, -100], [2, -102]], 5);
        },
    },
    ghost: {
        wide: 92, high: 110, turns: true, floats: true,
        paint: (context) => {
            shape(context, terrain.cap, [[-38, -6], [-36, -76], [0, -114], [36, -76], [38, -6]], 34);
            for (const x of [-28, -9, 9, 28]) disc(context, terrain.cap, x, -9, 11, 10);
            for (const side of [-1, 1]) disc(context, terrain.cap, side * 40, -48, 11, 8, side * 0.5);
            for (const side of [-6, 16]) disc(context, colours.chrome, side, -76, 6, 9);
            disc(context, colours.chrome, 5, -54, 7, 8);
        },
    },
    bat: {
        wide: 124, high: 60, floats: true,
        paint: (context) => {
            for (const side of [-1, 1]) {
                shape(context, terrain.shade, [[side * 8, -34], [side * 34, -58], [side * 62, -40], [side * 50, -20], [side * 38, -26], [side * 28, -12], [side * 10, -16]], 6);
                shape(context, terrain.shade, [[side * 3, -46], [side * 12, -60], [side * 15, -42]], 3);
            }
            disc(context, terrain.shade, 0, -30, 16, 21);
            for (const side of [-6, 6]) disc(context, terrain.gold, side, -36, 4);
        },
    },
    gravestone: {
        wide: 92, high: 100, turns: true,
        paint: (context) => {
            block(context, terrain.slab, -36, -98, 72, 98, [34, 34, 6, 6]);
            block(context, terrain.ruin, -44, -14, 88, 14, 5);
            for (const [y, half] of [[-66, 17], [-52, 20], [-38, 13]]) line(context, terrain.ruin, 5, [[-half, y], [half, y]]);
            for (const [x, size] of [[-32, 13], [-18, 9]]) disc(context, terrain.moss, x, -12, size, size * 0.8);
        },
    },
    manor: {
        wide: 222, high: 230, turns: true,
        paint: (context) => {
            block(context, terrain.slate, -90, -110, 180, 110, 4);
            block(context, terrain.slate, -82, -168, 66, 70, 4);
            shape(context, terrain.shade, [[-108, -100], [-84, -134], [88, -134], [108, -100]], 7);
            shape(context, terrain.shade, [[-94, -160], [-49, -228], [-4, -160]], 6);
            for (const [x, y] of [[-60, -148], [-62, -84], [40, -84], [-8, -84]]) block(context, terrain.gold, x, y, 24, 32, [12, 12, 3, 3]);
            block(context, terrain.timber, -18, -42, 38, 42, [18, 18, 0, 0]);
            for (const x of [-62, 40]) block(context, terrain.gold, x, -40, 24, 24, 4);
        },
    },
    spider: {
        wide: 108, high: 126, floats: true,
        paint: (context) => {
            line(context, terrain.cap, 3, [[0, -60], [0, -126]]);
            for (const side of [-1, 1]) for (const [knee, foot] of [[-58, -34], [-44, -14], [-30, 0]]) line(context, terrain.shade, 6, [[side * 12, -36], [side * 40, knee], [side * 48, foot]]);
            disc(context, terrain.shade, 0, -42, 26, 25);
            disc(context, terrain.shade, 0, -20, 17, 14);
            for (const side of [-7, 7]) {
                disc(context, terrain.cap, side, -22, 5.5);
                eye(context, side, -21);
            }
            disc(context, "#8a6a9c", 0, -48, 10, 8);
        },
    },
    deadtree: {
        wide: 160, high: 184, turns: true,
        paint: (context) => {
            line(context, terrain.timber, 26, [[0, -6], [-6, -60], [4, -110]]);
            for (const branch of [[[0, -90], [-34, -112], [-56, -158]], [[2, -100], [30, -130], [34, -174]], [[4, -84], [44, -96], [70, -134]], [[-34, -116], [-60, -116], [-72, -128]], [[0, -108], [-8, -140], [-4, -168]]] as const) line(context, terrain.timber, 11, branch);
            disc(context, terrain.shade, -2, -52, 8, 12);
        },
    },
    mushroom: {
        wide: 104, high: 94, tones: [terrain.tile, "#8a6a9c", terrain.gold, terrain.macaw],
        paint: (context, tone) => {
            shape(context, terrain.sail, [[-15, -50], [15, -50], [21, 0], [-21, 0]], 10);
            shape(context, tone, [[-50, -42], [-36, -82], [0, -96], [36, -82], [50, -42]], 24);
            for (const [x, y, size] of [[-24, -62, 8], [2, -78, 9], [26, -60, 7], [0, -54, 5]]) disc(context, terrain.cap, x, y, size, size * 0.85);
        },
    },
    speaker: {
        wide: 102, high: 160,
        paint: (context) => {
            block(context, terrain.shade, -48, -158, 96, 158, 10);
            for (const [y, size] of [[-116, 22], [-52, 33]]) {
                disc(context, terrain.drift, 0, y, size);
                disc(context, colours.chrome, 0, y, size * 0.78);
                disc(context, terrain.slate, 0, y, size * 0.3);
            }
        },
    },
    piano: {
        wide: 186, high: 136, tones: [terrain.timber, terrain.tile, terrain.macaw, "#8a6a9c"], turns: true,
        paint: (context, tone) => {
            for (const leg of [-78, 66]) block(context, tone, leg, -58, 14, 58, 4);
            block(context, tone, -90, -134, 180, 60, 10);
            block(context, tone, -90, -84, 180, 34, 7);
            block(context, terrain.cap, -82, -78, 164, 18, 3);
            for (let key = 0; key < 12; key++) if (key % 4 !== 3) block(context, colours.chrome, -72 + key * 13, -78, 7, 11, 1);
            block(context, terrain.sail, -24, -126, 48, 34, 3);
            gloss(context, -56, -118, 22, 5);
        },
    },
    mic: {
        wide: 68, high: 158, tones: reds, turns: true,
        paint: (context, tone) => {
            disc(context, terrain.shade, 0, -5, 28, 6);
            line(context, terrain.drift, 6, [[0, -6], [0, -116]]);
            line(context, tone, 14, [[0, -116], [14, -134]]);
            disc(context, terrain.drift, 18, -142, 15);
            for (const bar of [-6, 2]) line(context, terrain.slate, 2.5, [[bar + 10, -152], [bar + 20, -136]]);
        },
    },
    note: {
        wide: 74, high: 88, tones: reds, floats: true,
        paint: (context, tone) => {
            for (const x of [-20, 22]) {
                disc(context, tone, x, -12, 14, 11, -0.3);
                line(context, tone, 7, [[x + 11, -16], [x + 11, -78]]);
            }
            shape(context, tone, [[-12, -84], [36, -84], [36, -66], [-12, -66]], 4);
        },
    },
    plane: {
        wide: 204, high: 98, tones: reds, turns: true, floats: true,
        paint: (context, tone) => {
            shape(context, tone, [[-92, -52], [-98, -96], [-76, -94], [-50, -56]], 8);
            shape(context, terrain.sail, [[-94, -54], [-60, -66], [60, -70], [98, -46], [66, -28], [-50, -30]], 22);
            for (const port of [-36, -12, 12, 36]) disc(context, terrain.water, port, -52, 7);
            shape(context, terrain.water, [[58, -62], [80, -54], [78, -46], [56, -48]], 4);
            shape(context, tone, [[-18, -42], [26, -42], [-14, 0], [-38, 0]], 8);
        },
    },
    helicopter: {
        wide: 190, high: 122, tones: reds, turns: true, floats: true,
        paint: (context, tone) => {
            line(context, tone, 12, [[-10, -62], [-84, -72]]);
            for (const way of [-1, 1]) line(context, terrain.slate, 7, [[-86, -74], [-86 + way * 6, -74 + way * 20]]);
            line(context, terrain.slate, 6, [[18, -88], [18, -112]]);
            line(context, terrain.slate, 8, [[-62, -114], [92, -114]]);
            disc(context, tone, 22, -56, 48, 34);
            shape(context, terrain.surf, [[26, -80], [56, -72], [66, -50], [28, -50]], 9);
            for (const leg of [4, 40]) line(context, terrain.slate, 5, [[leg, -24], [leg, -6]]);
            line(context, terrain.slate, 6, [[-16, -4], [58, -4], [66, -12]]);
        },
    },
    parachute: {
        wide: 136, high: 162, tones: reds, floats: true,
        paint: (context, tone) => {
            for (const x of [-60, -22, 22, 60]) line(context, terrain.sail, 2.5, [[x, -100], [0, -44]]);
            shape(context, tone, [[-66, -98], [-52, -144], [0, -164], [52, -144], [66, -98]], 30);
            disc(context, terrain.sail, 0, -126, 22, 35);
            for (const x of [-44, 0, 44]) disc(context, x ? tone : terrain.sail, x, -98, 22, 8);
            block(context, terrain.plank, -20, -44, 40, 40, 6);
            for (const way of [-1, 1]) line(context, terrain.trunk, 5, [[way * -14, -38], [way * 14, -10]]);
        },
    },
};

type Place = readonly [oneOf: string, x: number, y: number, size: number];

interface Scene {
    places: readonly Place[];
    paint: (context: Paint, random: Random) => void;
}

const sky = (context: Paint, top: string, low: string, foot: number) => wash(context, [top, low], 0, 0, picture.width, foot);
const hills = (context: Paint, colour: string, foot: number, high: number, turn: number) => pool(context, colour, [[-160, foot + 60], [-80, foot - high * 0.5], [140 + turn, foot - high], [330, foot - high * 0.3], [540 + turn, foot - high * 1.05], [760, foot - high * 0.4], [1010, foot - high * 0.8], [1010, foot + 60]]);
const speckle = (context: Paint, random: Random, colour: string, top: number, count: number) => {
    for (let spot = 0; spot < count; spot++) disc(context, alpha(colour, alphas.faded), random() * picture.width, between(random, top, picture.height), between(random, 12, 40), between(random, 3, 8));
};
const waves = (context: Paint, random: Random, top: number, foot: number, count: number) => {
    for (let wave = 0; wave < count; wave++) {
        const [x, y] = [random() * picture.width, between(random, top, foot)];
        line(context, terrain.foam, 3, [[x - 16, y], [x, y - 4], [x + 16, y]]);
    }
};
const twinkle = (context: Paint, random: Random, foot: number, count: number) => {
    for (let light = 0; light < count; light++) disc(context, alpha(terrain.cap, between(random, 0.3, 0.8)), random() * picture.width, random() * foot, between(random, 1.2, 2.8));
};
const stripes = (context: Paint, foot: number) => {
    for (let stripe = 0; stripe < 15; stripe++) block(context, alpha(terrain.cap, 0.1), stripe * 60, 0, 28, foot, 0);
};
const boards = (context: Paint, top: number, light: string, dark: string) => {
    wash(context, [light, dark], 0, top, picture.width, picture.height - top);
    for (let y = top + 18; y < picture.height; y += 26) line(context, alpha(terrain.timber, alphas.faded), 3, [[-10, y], [picture.width + 10, y]]);
};
const bunting = (context: Paint, y: number) => {
    line(context, terrain.sail, 4, [[-20, y], [picture.width / 2, y + 60], [picture.width + 20, y]]);
    for (let flag = 0; flag < 13; flag++) {
        const [x, drop] = [26 + flag * 66, 30 * (1 - ((26 + flag * 66) / (picture.width / 2) - 1) ** 2)];
        shape(context, reds[flag % 5], [[x - 18, y + drop], [x + 18, y + drop], [x, y + drop + 34]], 4);
    }
};
const peaks = (context: Paint, colour: string, foot: number, places: readonly Spot[]) => {
    for (const [x, size] of places) {
        shape(context, colour, [[x - 150 * size, foot], [x, foot - 150 * size], [x + 150 * size, foot]], 24);
        shape(context, terrain.cap, [[x - 38 * size, foot - 112 * size], [x, foot - 150 * size], [x + 38 * size, foot - 112 * size], [x + 12 * size, foot - 104 * size], [x - 14 * size, foot - 98 * size]], 10);
    }
};

export const scenes: Scene[] = [
    {
        places: [
            ["cloud", 130, 92, 1], ["cloud gull", 420, 70, 0.9], ["cloud", 620, 104, 1.1], ["gull", 288, 150, 1], ["gull kite", 530, 186, 1], ["lighthouse", 766, 316, 1], ["sailboat", 132, 336, 0.95], ["tug submarine", 400, 356, 0.95], ["sailboat", 606, 300, 0.7], ["buoy duck", 262, 392, 0.95], ["buoy", 566, 396, 0.95],
            ["crate", 66, 498, 1.05], ["crate chest", 152, 516, 1], ["barrel", 252, 498, 1], ["lifebuoy", 352, 486, 0.95], ["anchor", 440, 544, 1], ["crab starfish", 556, 590, 1], ["barrel", 654, 506, 1.05], ["crate bucket", 740, 520, 1.1], ["cat penguin", 268, 596, 1], ["basket", 796, 596, 1], ["basket fish", 110, 596, 1], ["scooter bicycle", 384, 598, 0.95], ["dog cat", 680, 598, 0.95],
        ],
        paint: (context, random) => {
            sky(context, terrain.macaw, terrain.drift, 252);
            disc(context, terrain.gold, 250, 74, 30);
            hills(context, terrain.slate, 250, 60, 30);
            wash(context, [terrain.shallows, terrain.water], 0, 248, picture.width, 190);
            waves(context, random, 262, 414, 26);
            block(context, terrain.timber, -10, 420, picture.width + 20, 200, 0);
            for (let plank = 0; plank < 7; plank++) block(context, terrain.trunk, -10, 424 + plank * 28, picture.width + 20, 25, 4);
            for (let joint = 0; joint < 22; joint++) disc(context, terrain.timber, random() * picture.width, 437 + whole(random, 0, 6) * 28, 3);
            for (const post of [30, 330, 620, 826]) block(context, terrain.timber, post - 12, 398, 24, 40, 8);
        },
    },
    {
        places: [
            ["cloud", 120, 84, 1], ["cloud kite", 398, 150, 0.9], ["cloud", 690, 96, 1.1], ["barn", 190, 336, 1], ["tree", 398, 322, 0.9], ["tree", 780, 326, 1], ["tractor car", 616, 356, 0.95], ["gull", 540, 160, 1], ["cow horse", 330, 448, 0.9], ["cow", 722, 452, 0.95], ["sheep", 86, 446, 1], ["sheep", 516, 462, 1], ["well", 206, 470, 0.85],
            ["hen", 226, 534, 1], ["hen duck", 622, 566, 1], ["hay", 792, 570, 1.05], ["hay", 428, 560, 0.95], ["pumpkin", 62, 580, 1], ["pumpkin basket", 154, 594, 0.95], ["pumpkin", 318, 590, 0.95], ["sunflower", 522, 600, 1], ["sunflower", 704, 602, 1], ["dog cat", 400, 600, 0.95],
        ],
        paint: (context, random) => {
            sky(context, terrain.macaw, terrain.drift, 260);
            disc(context, terrain.gold, 560, 60, 32);
            hills(context, terrain.field, 250, 70, 0);
            hills(context, terrain.frond, 292, 60, 90);
            wash(context, [terrain.meadow, terrain.grass], 0, 290, picture.width, 330);
            for (const rail of [368, 384]) line(context, terrain.sail, 5, [[-10, rail], [picture.width + 10, rail]]);
            for (let post = 0; post < 15; post++) block(context, terrain.sail, 8 + post * 60, 354, 9, 42, 3);
            speckle(context, random, terrain.leaf, 400, 44);
        },
    },
    {
        places: [
            ["painting", 108, 150, 1], ["clock", 246, 130, 1], ["painting", 388, 146, 1], ["painting banner", 784, 160, 0.9], ["bookcase", 82, 432, 1], ["floorlamp", 196, 440, 1], ["sofa piano", 366, 446, 1], ["plant", 536, 440, 1], ["tv", 684, 436, 1], ["plant floorlamp", 806, 440, 0.8], ["cat", 118, 560, 1.05], ["ball", 226, 584, 1], ["dog", 360, 586, 1], ["vase", 520, 506, 0.95], ["basket teapot", 612, 508, 0.9], ["guitar robot", 758, 596, 0.95], ["ball teddy", 666, 598, 0.95], ["mug", 290, 598, 1], ["gift", 480, 598, 0.95], ["duck toytrain", 60, 602, 0.8], ["partyhat pinwheel", 426, 600, 0.85], ["donut cupcake", 568, 504, 0.85], ["drum stool", 574, 602, 0.9],
        ],
        paint: (context, random) => {
            wash(context, [terrain.surf, terrain.cliff], 0, 0, picture.width, 410);
            stripes(context, 400);
            block(context, terrain.sail, 486, 36, 196, 196, 10);
            wash(context, [terrain.macaw, terrain.drift], 498, 48, 172, 172, 6);
            pool(context, terrain.leaf, [[498, 220], [520, 170], [580, 188], [640, 160], [670, 220]]);
            for (const [x, y, width, height] of [[580, 48, 8, 172], [498, 130, 172, 8]]) block(context, terrain.sail, x, y, width, height, 0);
            for (const [hang, way] of [[482, 1], [686, -1]]) pool(context, terrain.bloom, [[hang - way * 16, 20], [hang + way * 36, 20], [hang + way * 22, 140], [hang + way * 4, 252], [hang - way * 20, 250]]);
            block(context, terrain.sail, -10, 392, picture.width + 20, 16, 0);
            boards(context, 408, terrain.plank, terrain.lane);
            disc(context, terrain.tile, 330, 540, 250, 56);
            ring(context, terrain.sail, 5, 330, 540, 226, 46);
            for (const leg of [486, 640]) block(context, terrain.timber, leg, 512, 12, 64, 4);
            block(context, terrain.trunk, 466, 502, 206, 18, 7);
            speckle(context, random, terrain.plank, 440, 8);
        },
    },
    {
        places: [
            ["cloud", 250, 60, 0.9], ["cloud hotairballoon", 600, 150, 0.8], ["gull", 430, 120, 1], ["stall", 130, 420, 0.98], ["stall", 412, 416, 0.98], ["stall", 694, 420, 0.98], ["basket", 58, 496, 1], ["basket pot", 162, 508, 1], ["melon", 268, 500, 1], ["barrel", 356, 506, 0.95], ["vase", 444, 514, 1], ["crate", 540, 504, 1.05], ["melon fish", 640, 502, 1], ["vase teapot", 738, 514, 0.95], ["barrel", 810, 506, 1],
            ["dog", 96, 598, 1], ["pumpkin", 222, 600, 1], ["bicycle scooter", 366, 600, 1], ["cat", 506, 600, 1], ["hen", 606, 600, 1], ["balloons", 690, 598, 0.8], ["crab duck", 792, 600, 0.95],
        ],
        paint: (context, random) => {
            sky(context, terrain.macaw, terrain.drift, 260);
            for (let home = 0; home < 7; home++) {
                const [x, wide, high] = [home * 128 - 14, 126, between(random, 150, 232)];
                block(context, [terrain.plaster, terrain.sand, terrain.bloom, terrain.drift][home % 4], x, 372 - high, wide, high, 0);
                shape(context, home % 2 ? terrain.tile : terrain.slate, [[x - 6, 376 - high], [x + wide / 2, 326 - high], [x + wide + 6, 376 - high]], 6);
                for (const along of [22, 76]) {
                    block(context, terrain.sail, x + along - 4, 396 - high, 36, 42, 6);
                    block(context, terrain.water, x + along, 400 - high, 28, 34, 4);
                }
            }
            wash(context, [terrain.rock, terrain.pack], 0, 366, picture.width, 250);
            for (let row = 0; row < 9; row++) for (let x = (row % 2) * -32; x < picture.width; x += 64) block(context, alpha("#ffffff", between(random, 0.03, 0.09)), x + 2, 370 + row * 28, 60, 24, 9);
        },
    },
    {
        places: [
            ["cloud", 180, 70, 1], ["cloud gull", 560, 66, 0.9], ["pine", 62, 356, 1], ["pine", 158, 320, 0.8], ["pine", 790, 352, 1], ["pine", 700, 318, 0.8], ["canoe", 412, 350, 0.95], ["duck", 276, 366, 1], ["duck", 574, 372, 1], ["gull bat", 372, 160, 1], ["tent", 178, 508, 1], ["fire", 396, 528, 1.05], ["tent", 640, 490, 0.85], ["owl", 796, 502, 0.95], ["fox dog", 520, 516, 0.85],
            ["log", 300, 598, 1], ["log bench", 494, 594, 0.95], ["backpack", 74, 590, 1], ["lantern", 186, 598, 0.95], ["guitar", 606, 600, 0.9], ["rock mushroom", 782, 596, 1], ["basket mug", 690, 596, 0.95],
        ],
        paint: (context, random) => {
            sky(context, "#6f6a8c", terrain.lava, 280);
            disc(context, terrain.gold, 470, 170, 46);
            peaks(context, terrain.crag, 276, [[120, 1], [330, 1.3], [640, 1.2], [820, 0.9]]);
            hills(context, terrain.pine, 276, 34, 40);
            wash(context, [terrain.surf, terrain.shallows, terrain.water], 0, 272, picture.width, 180);
            waves(context, random, 284, 380, 20);
            pool(context, terrain.sand, [[-60, 420], [120, 378], [380, 404], [640, 384], [920, 410], [920, 660], [-60, 660]]);
            pool(context, terrain.grass, [[-60, 440], [120, 396], [380, 424], [640, 402], [920, 430], [920, 680], [-60, 680]]);
            speckle(context, random, terrain.leaf, 440, 40);
        },
    },
    {
        places: [
            ["fish", 100, 116, 0.95], ["whale submarine", 320, 156, 1], ["jellyfish", 510, 178, 0.95], ["fish", 646, 104, 0.95], ["turtle", 766, 190, 1], ["fish", 92, 238, 1], ["octopus", 222, 326, 1], ["fish", 380, 268, 0.9], ["fish jellyfish", 520, 312, 0.95], ["jellyfish octopus", 654, 322, 0.95], ["fish", 782, 306, 1],
            ["coral", 66, 486, 1], ["seaweed", 168, 478, 1], ["chest", 288, 498, 1], ["coral", 412, 480, 0.95], ["seaweed", 516, 488, 1], ["anchor", 620, 484, 1], ["coral seaweed", 772, 490, 1], ["starfish", 112, 596, 1], ["crab", 236, 600, 1], ["shell", 356, 598, 1], ["starfish vase", 470, 600, 0.95], ["barrel", 588, 598, 0.95], ["shell crab", 690, 600, 1], ["rock", 798, 598, 0.95],
        ],
        paint: (context, random) => {
            wash(context, [terrain.macaw, terrain.surf, terrain.shallows], 0, 0, picture.width, picture.height);
            for (const x of [160, 330, 560, 800]) shape(context, alpha("#ffffff", 0.07), [[x, -20], [x + 80, -20], [x - 60, 560], [x - 220, 560]], 10);
            hills(context, terrain.shoal, 470, 90, 20);
            pool(context, terrain.thatch, [[-60, 460], [130, 424], [380, 450], [620, 420], [920, 452], [920, 680], [-60, 680]]);
            speckle(context, random, terrain.sand, 470, 34);
            for (let bubble = 0; bubble < 26; bubble++) ring(context, terrain.foam, 2.5, random() * picture.width, random() * 400, between(random, 3, 9));
        },
    },
    {
        places: [
            ["star", 70, 92, 1], ["ufo", 214, 150, 1], ["planet", 408, 128, 1], ["satellite", 606, 116, 1], ["star", 770, 100, 1], ["star", 520, 206, 0.95], ["ufo planet", 742, 236, 0.9], ["star", 92, 218, 0.9], ["star satellite", 316, 232, 0.9], ["rocket", 112, 436, 1], ["flagpole", 232, 404, 0.95], ["rover", 384, 428, 1], ["astronaut", 530, 430, 1], ["rocket", 664, 442, 0.95], ["alien", 780, 424, 1],
            ["alien", 66, 594, 1], ["rock", 176, 586, 0.95], ["astronaut", 292, 598, 0.95], ["alien robot", 408, 596, 1], ["backpack chest", 512, 592, 0.9], ["rover", 650, 596, 0.95], ["robot dog", 790, 598, 0.9],
        ],
        paint: (context, random) => {
            sky(context, "#39406a", "#7a6f96", 420);
            twinkle(context, random, 340, 90);
            disc(context, terrain.macaw, 486, 336, 74);
            for (const [x, y, wide, high] of [[456, 310, 26, 17], [510, 296, 19, 12], [520, 336, 22, 15]]) disc(context, terrain.leaf, x, y, wide, high, 0.4);
            hills(context, terrain.pack, 366, 46, 60);
            pool(context, terrain.drift, [[-60, 372], [130, 346], [380, 368], [620, 344], [920, 372], [920, 680], [-60, 680]]);
            for (const [x, y, size] of [[180, 496, 60], [466, 486, 50], [716, 500, 64], [566, 560, 40], [60, 452, 30], [330, 540, 32]]) {
                disc(context, terrain.powder, x, y, size, size * 0.3);
                disc(context, terrain.pack, x, y + 3, size * 0.82, size * 0.21);
            }
        },
    },
    {
        places: [
            ["cloud", 126, 78, 1], ["cloud", 388, 60, 0.9], ["cloud hotairballoon", 636, 130, 0.65], ["gull", 510, 130, 1], ["snowpine", 66, 336, 1], ["snowpine", 188, 306, 0.8], ["cabin", 366, 350, 1], ["snowpine streetlamp", 520, 326, 0.9], ["igloo", 678, 352, 1], ["snowpine", 804, 330, 0.9], ["snowman", 104, 486, 1], ["penguin", 222, 462, 1], ["streetlamp flagpole", 300, 484, 0.8], ["sled", 424, 462, 1], ["penguin fox", 560, 468, 1], ["snowman", 688, 492, 1], ["penguin", 792, 466, 1],
            ["gift", 56, 596, 1], ["fox", 174, 600, 1], ["fire", 304, 598, 1], ["log sled", 436, 600, 1], ["gift", 556, 598, 1], ["lantern", 640, 598, 1], ["dog teddy", 740, 600, 1], ["mug penguin", 820, 598, 0.8],
        ],
        paint: (context, random) => {
            sky(context, terrain.macaw, "#a9b6c6", 290);
            peaks(context, terrain.drift, 290, [[90, 1.1], [300, 0.8], [520, 1.25], [770, 1]]);
            hills(context, "#8fa3b8", 330, 70, 40);
            wash(context, ["#8ea5bd", "#71869f"], 0, 330, picture.width, 290);
            pool(context, terrain.cascade, [[250, 520], [330, 486], [500, 484], [620, 514], [560, 552], [330, 556]]);
            for (const [x, y] of [[360, 520], [470, 506], [520, 530]]) line(context, terrain.foam, 4, [[x - 30, y], [x + 30, y - 8]]);
            speckle(context, random, terrain.cap, 350, 40);
            for (let flake = 0; flake < 70; flake++) disc(context, alpha("#ffffff", alphas.others), random() * picture.width, random() * picture.height, between(random, 1.6, 3.4));
        },
    },
    {
        places: [
            ["balloons", 70, 268, 0.95], ["painting", 226, 220, 0.95], ["balloons", 352, 262, 0.85], ["clock", 468, 214, 1], ["painting banner", 604, 226, 0.9], ["balloons", 764, 270, 1], ["teapot", 86, 398, 1], ["cupcake", 188, 394, 1], ["cake", 308, 398, 1], ["donut", 424, 396, 0.95], ["mug", 508, 396, 1], ["cupcake icecream", 594, 396, 0.95], ["gift cake", 694, 398, 0.9], ["icecream teapot", 798, 396, 0.8],
            ["chair", 68, 590, 1], ["gift", 178, 594, 1], ["dog", 296, 598, 1], ["partyhat", 402, 594, 1], ["ball robot", 496, 598, 0.95], ["cat", 592, 598, 1], ["gift teddy", 690, 596, 1], ["chair", 798, 590, 1], ["ball toytrain", 240, 602, 0.85],
        ],
        paint: (context, random) => {
            wash(context, [terrain.cascade, terrain.surf], 0, 0, picture.width, 470);
            stripes(context, 450);
            bunting(context, 8);
            block(context, terrain.sail, -10, 440, picture.width + 20, 14, 0);
            boards(context, 454, terrain.plank, terrain.lane);
            block(context, terrain.cap, 20, 382, picture.width - 40, 108, 8);
            for (let fold = 0; fold < 17; fold++) disc(context, terrain.cap, 44 + fold * 48, 490, 25, 13);
            block(context, terrain.bloom, 20, 404, picture.width - 40, 12, 0);
            block(context, terrain.sail, 12, 376, picture.width - 24, 22, 8);
            for (let bit = 0; bit < 46; bit++) disc(context, reds[bit % 5], random() * picture.width, between(random, 520, 606), 4, 3);
        },
    },
    {
        places: [
            ["cloud", 290, 76, 0.9], ["cloud gull", 560, 70, 1], ["gull", 420, 150, 1], ["palmtree", 84, 336, 0.95], ["giraffe", 214, 392, 1], ["elephant", 408, 384, 1], ["tree palmtree", 584, 336, 0.95], ["giraffe", 742, 396, 1], ["lion", 96, 486, 1], ["flamingo", 232, 506, 0.95], ["horse camel", 366, 496, 0.9], ["flamingo", 506, 504, 1], ["elephant lion", 662, 500, 0.95], ["flamingo", 800, 504, 0.9],
            ["snake", 80, 598, 1], ["monkey", 202, 598, 1], ["cactus rock", 312, 600, 0.9], ["parrot", 416, 598, 1], ["turtle", 524, 598, 1], ["snake", 648, 600, 0.95], ["monkey parrot", 776, 598, 1], ["cloud gull", 120, 96, 0.9], ["rock log", 720, 600, 0.8],
        ],
        paint: (context, random) => {
            sky(context, terrain.lava, terrain.gold, 300);
            disc(context, terrain.cap, 690, 150, 48);
            hills(context, terrain.tile, 300, 70, 70);
            hills(context, terrain.lane, 330, 60, -30);
            wash(context, [terrain.thatch, terrain.field], 0, 330, picture.width, 290);
            pool(context, terrain.surf, [[120, 520], [220, 484], [470, 482], [590, 508], [500, 546], [220, 552]]);
            waves(context, random, 500, 532, 5);
            speckle(context, random, terrain.crop, 350, 44);
        },
    },
    {
        places: [
            ["cloud", 250, 66, 0.9], ["cloud gull", 600, 70, 0.9], ["tower", 70, 330, 1], ["tower", 782, 330, 1], ["banner", 208, 268, 0.95], ["banner", 420, 220, 0.9], ["banner", 640, 268, 0.95], ["dragon", 236, 424, 1], ["knight", 400, 426, 1], ["well", 560, 424, 1], ["knight flagpole", 696, 430, 1], ["horse", 96, 508, 0.95], ["barrel", 336, 506, 0.95], ["chest", 466, 520, 1], ["horse cow", 766, 520, 0.95], ["crate barrel", 640, 520, 1],
            ["cauldron", 62, 600, 0.95], ["knight", 182, 602, 0.95], ["basket pumpkin", 296, 598, 1], ["dog cat", 398, 602, 1], ["hen duck", 506, 602, 1], ["sunflower flagpole", 604, 602, 0.95], ["dragon sheep", 720, 602, 0.8],
        ],
        paint: (context, random) => {
            sky(context, terrain.macaw, terrain.drift, 300);
            hills(context, terrain.frond, 300, 110, 10);
            block(context, terrain.slab, 110, 130, 632, 230, 4);
            for (let merlon = 0; merlon < 11; merlon++) block(context, terrain.slab, 110 + merlon * 60, 106, 34, 34, 4);
            for (let stone = 0; stone < 46; stone++) block(context, alpha(terrain.ruin, alphas.soft), 124 + random() * 580, 150 + whole(random, 0, 8) * 22, 30, 14, 5);
            block(context, terrain.timber, 372, 232, 96, 130, [48, 48, 0, 0]);
            for (const bar of [392, 420, 448]) line(context, terrain.shade, 5, [[bar, 246], [bar, 360]]);
            wash(context, [terrain.meadow, terrain.grass], 0, 334, picture.width, 286);
            pool(context, terrain.sand, [[376, 356], [466, 356], [520, 470], [640, 660], [230, 660], [340, 470]]);
            speckle(context, random, terrain.leaf, 370, 36);
        },
    },
    {
        places: [
            ["cloud", 120, 66, 0.9], ["plane helicopter", 340, 110, 0.9], ["cloud", 560, 70, 1], ["gull", 730, 96, 1], ["trafficlight", 60, 392, 1], ["tree", 160, 388, 0.9], ["mailbox", 262, 390, 1], ["streetlamp", 342, 392, 1], ["bench", 462, 388, 1], ["hydrant", 576, 390, 1], ["tree", 676, 390, 0.95], ["streetlamp trafficlight", 800, 392, 1], ["car", 120, 488, 1], ["bus", 382, 498, 0.95], ["car scooter", 640, 490, 1], ["bicycle", 788, 496, 0.8],
            ["scooter", 72, 600, 0.95], ["dog", 196, 602, 1], ["cat", 298, 602, 1], ["balloons", 380, 600, 0.75], ["bench", 494, 600, 0.95], ["plant hydrant", 616, 600, 0.9], ["bicycle", 730, 602, 0.95], ["hen cat", 820, 602, 0.85],
        ],
        paint: (context, random) => {
            sky(context, terrain.macaw, terrain.drift, 370);
            for (let home = 0; home < 8; home++) {
                const [x, high] = [home * 110 - 14, between(random, 170, 320)];
                block(context, [terrain.slate, terrain.surf, terrain.plaster, terrain.pack, terrain.tile][home % 5], x, 372 - high, 106, high, 8);
                for (let y = 390 - high; y < 340; y += 34) for (const along of [16, 44, 72]) block(context, random() < 0.6 ? terrain.gold : terrain.shoal, x + along, y, 18, 20, 4);
            }
            wash(context, [terrain.rock, terrain.drift], 0, 362, picture.width, 52);
            wash(context, [terrain.shade, terrain.pack], 0, 412, picture.width, 106);
            for (let dash = 0; dash < 9; dash++) block(context, terrain.sail, dash * 104 + 14, 460, 54, 7, 3);
            block(context, terrain.cap, -10, 514, picture.width + 20, 9, 0);
            wash(context, [terrain.rock, terrain.drift], 0, 522, picture.width, 100);
            for (let slab = 0; slab < 12; slab++) line(context, terrain.foam, 3, [[slab * 78, 524], [slab * 78 - 18, 612]]);
        },
    },
    {
        places: [
            ["cloud", 190, 72, 1], ["cloud kite", 610, 110, 0.8], ["gull", 360, 110, 1], ["gull", 480, 190, 1], ["sailboat", 300, 296, 0.8], ["whale submarine", 520, 318, 0.75], ["sailboat tug", 720, 300, 0.7], ["buoy canoe", 180, 330, 0.8], ["palmtree", 78, 446, 1], ["parasol", 228, 470, 0.95], ["deckchair", 350, 474, 1], ["surfboard", 444, 478, 0.95], ["sandcastle", 556, 480, 1], ["parasol", 692, 470, 1], ["palmtree surfboard", 800, 450, 0.95],
            ["crab", 66, 600, 1], ["bucket", 164, 598, 1], ["ball", 250, 600, 1], ["icecream", 330, 598, 0.95], ["starfish", 420, 600, 1], ["shell", 512, 600, 1], ["lifebuoy", 606, 600, 1], ["melon bucket", 700, 598, 1], ["turtle crab", 796, 600, 0.9],
        ],
        paint: (context, random) => {
            sky(context, terrain.macaw, terrain.drift, 250);
            disc(context, terrain.gold, 80, 84, 36);
            hills(context, terrain.frond, 244, 34, 130);
            wash(context, [terrain.surf, terrain.shallows], 0, 240, picture.width, 150);
            waves(context, random, 252, 350, 22);
            pool(context, terrain.foam, [[-60, 380], [130, 346], [380, 370], [620, 342], [920, 366], [920, 680], [-60, 680]]);
            pool(context, terrain.thatch, [[-60, 396], [130, 360], [380, 386], [620, 358], [920, 382], [920, 690], [-60, 690]]);
            speckle(context, random, terrain.sand, 400, 44);
        },
    },
    {
        places: [
            ["pendant", 130, 138, 1], ["clock", 262, 128, 1], ["pendant", 396, 144, 1], ["painting", 530, 130, 0.9], ["pendant", 742, 138, 1], ["fridge", 78, 446, 1], ["oven", 230, 446, 1], ["toaster", 366, 318, 0.95], ["teapot", 478, 318, 0.95], ["pot", 592, 320, 0.95], ["mug cupcake", 690, 318, 1], ["vase basket", 790, 320, 0.95], ["stool", 344, 486, 1], ["stool chair", 806, 488, 0.9],
            ["cat", 70, 598, 1], ["basket melon", 182, 598, 1], ["dog", 300, 600, 1], ["plant", 424, 598, 0.95], ["chair", 526, 590, 1], ["cake", 640, 598, 0.95], ["teddy robot", 752, 600, 0.9], ["clock banner", 640, 150, 0.85], ["bucket ball", 474, 470, 0.9], ["gift donut", 824, 600, 0.85],
        ],
        paint: (context) => {
            wash(context, [terrain.plaster, terrain.sand], 0, 0, picture.width, 440);
            for (let row = 0; row < 11; row++) for (let x = (row % 2) * -32; x < picture.width; x += 64) block(context, alpha("#ffffff", 0.1), x + 2, row * 38 + 2, 60, 34, 7);
            wash(context, [terrain.drift, terrain.pack], 0, 432, picture.width, 190);
            for (let row = 0; row < 5; row++) for (let tile = row % 2; tile < 12; tile += 2) block(context, terrain.foam, tile * 78 - 20, 434 + row * 36, 78, 36, 0);
            block(context, terrain.surf, 312, 322, 560, 120, 6);
            for (const door of [326, 454, 582, 710]) {
                block(context, terrain.cascade, door, 344, 116, 86, 8);
                block(context, terrain.gold, door + 92, 376, 8, 22, 4);
            }
            block(context, terrain.trunk, 302, 308, 580, 20, 7);
        },
    },
    {
        places: [
            ["star", 66, 96, 0.95], ["cloud", 380, 70, 0.9], ["hotairballoon", 318, 218, 0.8], ["hotairballoon", 566, 206, 0.9], ["star note", 700, 92, 0.95], ["star", 790, 180, 0.9], ["ferriswheel", 136, 386, 1], ["circus", 416, 390, 1], ["circus stall", 720, 396, 1], ["streetlamp", 276, 406, 0.9], ["streetlamp flagpole", 566, 406, 0.95], ["popcorn", 76, 498, 0.95], ["bench", 208, 492, 0.95], ["icecream", 344, 498, 1], ["popcorn gift", 612, 500, 0.95], ["pinwheel", 800, 510, 0.9],
            ["balloons", 64, 602, 0.6], ["horse", 182, 602, 0.95], ["teddy", 304, 600, 1], ["dog", 420, 602, 1], ["toytrain", 564, 602, 0.95], ["donut", 690, 600, 1], ["gift ball", 786, 600, 1], ["drum", 474, 500, 0.95],
        ],
        paint: (context, random) => {
            sky(context, "#5f5a8c", terrain.bloom, 330);
            twinkle(context, random, 200, 50);
            hills(context, "#6d5f86", 330, 70, 40);
            wash(context, [terrain.sand, terrain.lane], 0, 350, picture.width, 270);
            speckle(context, random, terrain.thatch, 380, 34);
            for (const [from, sag] of [[0, 40], [286, 30], [572, 40]]) line(context, terrain.shade, 3, [[from, 288], [from + 143, 288 + sag * 2], [from + 286, 288]]);
            for (const [from, sag] of [[0, 40], [286, 30], [572, 40]]) for (let bulb = 0; bulb < 12; bulb++) disc(context, reds[bulb % 5], from + bulb * 26, 290 + Math.sin((bulb / 11) * Math.PI) * sag, 5);
        },
    },
    {
        places: [
            ["teddy", 74, 226, 0.95], ["rocket", 180, 226, 0.95], ["drum", 290, 226, 0.95], ["blocks", 412, 226, 0.95], ["robot", 536, 226, 0.95], ["toytrain", 696, 226, 0.95], ["bookcase", 76, 432, 0.85], ["cabin", 218, 436, 0.95], ["horse", 384, 444, 0.95], ["floorlamp", 496, 436, 0.85], ["kite", 590, 420, 0.95], ["chair", 692, 440, 0.95], ["plant giraffe", 794, 436, 0.8],
            ["ball", 62, 600, 1], ["duck", 160, 598, 1], ["dog cat", 278, 600, 1], ["blocks", 408, 600, 0.95], ["car bus", 558, 600, 0.9], ["teddy", 690, 600, 1], ["drum pinwheel", 796, 600, 0.95], ["gift donut", 146, 480, 0.85], ["penguin monkey", 486, 600, 0.9], ["partyhat star", 620, 226, 0.8], ["shell mug", 812, 226, 0.95],
        ],
        paint: (context, random) => {
            wash(context, [terrain.bloom, "#a77a92"], 0, 0, picture.width, 420);
            for (let spot = 0; spot < 40; spot++) disc(context, alpha(terrain.cap, 0.16), 20 + (spot % 10) * 92 + (Math.floor(spot / 10) % 2) * 46, 30 + Math.floor(spot / 10) * 110, 12);
            block(context, terrain.trunk, -10, 226, picture.width + 20, 17, 0);
            for (const bracket of [130, 430, 730]) block(context, terrain.timber, bracket, 240, 14, 30, 4);
            block(context, terrain.sail, -10, 400, picture.width + 20, 16, 0);
            boards(context, 416, terrain.plank, terrain.lane);
            disc(context, terrain.cascade, 430, 540, 330, 58);
            ring(context, terrain.cap, 5, 430, 540, 304, 48);
            speckle(context, random, terrain.plank, 430, 6);
        },
    },
    {
        places: [
            ["bat", 110, 96, 1], ["bat", 322, 140, 0.95], ["ghost", 500, 160, 0.95], ["bat spider", 660, 130, 1], ["spider", 786, 150, 1], ["manor", 408, 376, 1], ["deadtree", 100, 380, 1], ["deadtree", 742, 384, 1], ["ghost", 242, 350, 0.95], ["ghost", 594, 352, 0.95], ["gravestone", 78, 492, 1], ["gravestone", 190, 484, 0.95], ["cauldron", 318, 494, 1], ["gravestone streetlamp", 466, 490, 0.8], ["owl", 590, 500, 0.9], ["gravestone", 704, 490, 1], ["ghost well", 806, 494, 0.8],
            ["pumpkin", 60, 600, 1], ["witchhat", 166, 600, 1], ["cat", 278, 602, 1], ["mushroom", 380, 600, 1], ["pumpkin", 484, 600, 1], ["lantern", 574, 600, 1], ["mushroom snake", 674, 602, 0.95], ["pumpkin chest", 786, 602, 1],
        ],
        paint: (context, random) => {
            sky(context, "#4a4478", "#a0668a", 340);
            twinkle(context, random, 220, 50);
            disc(context, terrain.sail, 216, 130, 58);
            for (const [x, y, size] of [[196, 116, 11], [236, 146, 14], [230, 104, 7]]) disc(context, terrain.plaster, x, y, size);
            hills(context, "#54507a", 340, 80, 30);
            wash(context, [terrain.moss, "#3c5650"], 0, 350, picture.width, 270);
            pool(context, terrain.lane, [[398, 344], [416, 344], [462, 460], [560, 660], [290, 660], [376, 460]]);
            speckle(context, random, terrain.frond, 370, 34);
        },
    },
    {
        places: [
            ["hotairballoon", 250, 210, 0.85], ["gull", 400, 110, 1], ["plane", 530, 130, 0.9], ["cloud", 76, 70, 0.8], ["pyramid", 150, 350, 1], ["pyramid", 420, 330, 0.8], ["palmtree", 572, 372, 0.95], ["pyramid", 720, 346, 0.95], ["camel", 108, 484, 1], ["tent", 300, 490, 1], ["cactus", 430, 486, 1], ["camel horse", 590, 496, 1], ["cactus palmtree", 756, 490, 0.9],
            ["snake", 78, 600, 1], ["vase", 182, 600, 1], ["chest", 290, 600, 1], ["fire", 404, 600, 1], ["rock", 504, 600, 0.95], ["pot basket", 608, 598, 0.95], ["backpack", 700, 598, 1], ["fox snake", 792, 602, 0.95], ["cloud gull", 770, 150, 0.9], ["barrel crate", 480, 392, 0.8],
        ],
        paint: (context, random) => {
            sky(context, terrain.macaw, terrain.plaster, 340);
            disc(context, terrain.gold, 640, 80, 44);
            hills(context, terrain.lane, 330, 60, 20);
            wash(context, [terrain.sand, terrain.lane], 0, 330, picture.width, 290);
            for (const [y, turn] of [[420, 30], [500, -60], [576, 60]]) pool(context, alpha(terrain.thatch, alphas.soft), [[-60, y], [160 + turn, y - 34], [420, y + 6], [680 + turn, y - 30], [920, y], [920, y + 40], [-60, y + 40]]);
            speckle(context, random, terrain.thatch, 350, 24);
        },
    },
    {
        places: [
            ["note", 110, 150, 1], ["note star", 250, 104, 0.95], ["note", 420, 152, 1], ["note star", 590, 108, 0.95], ["note", 742, 154, 1], ["note", 330, 236, 0.9], ["note", 660, 244, 0.9], ["speaker", 62, 402, 1], ["piano", 218, 404, 1], ["drum", 372, 398, 1], ["mic", 466, 404, 1], ["guitar", 560, 402, 1], ["robot plant", 668, 404, 1], ["speaker", 786, 402, 1],
            ["speaker", 64, 596, 0.95], ["cat", 182, 598, 1], ["drum", 300, 598, 1], ["mic", 396, 598, 0.95], ["dog monkey", 502, 600, 1], ["guitar", 612, 600, 0.95], ["vase balloons", 704, 598, 0.8], ["partyhat teddy", 796, 598, 1], ["stool chair", 296, 470, 0.85], ["note", 180, 232, 0.9],
        ],
        paint: (context, random) => {
            wash(context, ["#5a3550", "#8a4a5e"], 0, 0, picture.width, 400);
            for (let fold = 0; fold < 18; fold++) line(context, alpha("#2c1626", alphas.faded), 14, [[fold * 50 + 10, -10], [fold * 50 + 4, 200], [fold * 50 + 10, 400]]);
            for (const [from, to, colour] of [[140, 260, terrain.gold], [430, 430, terrain.macaw], [720, 590, terrain.bloom]] as const) shape(context, alpha(colour, 0.22), [[from - 14, -20], [from + 14, -20], [to + 130, 420], [to - 130, 420]], 8);
            boards(context, 384, terrain.trunk, terrain.timber);
            block(context, terrain.plank, -10, 478, picture.width + 20, 12, 0);
            for (let bulb = 0; bulb < 18; bulb++) disc(context, terrain.gold, 24 + bulb * 48, 484, 5);
            for (const side of [-1, 1]) pool(context, terrain.tile, [[426 + side * 440, -20], [426 + side * 360, -20], [426 + side * 382, 180], [426 + side * 412, 390], [426 + side * 460, 390]]);
            speckle(context, random, terrain.plank, 500, 10);
        },
    },
    {
        places: [
            ["cloud", 84, 76, 1], ["plane", 260, 130, 1], ["cloud", 440, 70, 0.95], ["helicopter", 596, 150, 1], ["gull", 748, 90, 1], ["gull", 88, 196, 1], ["cloud", 420, 190, 1.1], ["hotairballoon", 196, 358, 1], ["parachute", 330, 350, 0.95], ["kite", 480, 350, 1], ["cloud", 594, 260, 1], ["hotairballoon", 744, 336, 1], ["cloud", 60, 338, 0.9],
            ["plane", 596, 400, 0.95], ["gull", 408, 418, 1], ["balloons", 98, 560, 0.9], ["helicopter", 264, 500, 0.95], ["parachute balloons", 444, 576, 0.9], ["cloud", 320, 572, 1], ["kite", 570, 576, 0.95], ["ufo plane", 706, 480, 0.9], ["gull", 676, 576, 1], ["parachute hotairballoon", 792, 600, 0.75],
        ],
        paint: (context, random) => {
            wash(context, [terrain.macaw, terrain.surf, terrain.drift], 0, 0, picture.width, picture.height);
            disc(context, terrain.gold, 680, 40, 34);
            for (const [arc, colour] of [terrain.tile, terrain.lava, terrain.gold, terrain.leaf, terrain.macaw].entries()) ring(context, alpha(colour, alphas.soft), 15, 300, 640, 420 - arc * 15, 420 - arc * 15);
            hills(context, terrain.frond, 596, 50, 20);
            hills(context, terrain.meadow, 622, 46, 110);
            for (let tree = 0; tree < 20; tree++) disc(context, terrain.pine, random() * picture.width, between(random, 584, 606), 9, 8);
        },
    },
];

const boxOf = ({ what, x, y, size }: Thing): Box => {
    const { wide, high } = kinds[what];
    return { x: x - (wide * size) / 2, y: y - high * size, width: wide * size, height: high * size, radius: 0 };
};

export const areaOf = ({ left, right }: Change): Box => {
    const boxes = [left, right].flatMap((thing) => (thing ? [boxOf(thing)] : []));
    const [x, y] = [Math.min(...boxes.map((box) => box.x)), Math.min(...boxes.map((box) => box.y))];
    return { x, y, width: Math.max(...boxes.map((box) => box.x + box.width)) - x, height: Math.max(...boxes.map((box) => box.y + box.height)) - y, radius: 0 };
};

export const middleOf = (change: Change): Point => {
    const { x, y, width, height } = areaOf(change);
    return { x: x + width / 2, y: y + height / 2 };
};

const inFront = (one: Thing, other: Thing) => one.y - other.y || one.x - other.x;
export const sideOf = ({ things, changes }: Pair, side: "left" | "right"): Thing[] => [...things, ...changes.flatMap((change) => change[side] ?? [])].sort(inFront);

const hiddenShare = (thing: Thing, others: readonly Thing[]) => {
    const box = boxOf(thing);
    const covered = others.filter((other) => inFront(other, thing) > 0).map((other) => {
        const over = boxOf(other);
        return Math.max(0, Math.min(box.x + box.width, over.x + over.width) - Math.max(box.x, over.x)) * Math.max(0, Math.min(box.y + box.height, over.y + over.height) - Math.max(box.y, over.y));
    });
    return Math.max(0, ...covered) / (box.width * box.height);
};

export const isPlain = (pair: Pair): boolean => {
    const middles = pair.changes.map(middleOf);
    if (!middles.every((middle, index) => middles.slice(index + 1).every((other) => apart(middle, other) >= leastApart))) return false;
    return (["left", "right"] as const).every((side) => {
        const shown = sideOf(pair, side);
        return pair.changes.every((change) => {
            const thing = change[side];
            if (!thing) return true;
            const { x, y, width, height } = boxOf(thing);
            return Math.max(width, height) >= leastAcross && x >= -6 && y >= 4 && x + width <= picture.width + 6 && y + height <= picture.height && hiddenShare(thing, shown) <= mostHidden;
        });
    });
};

const changedOf = (random: Random, thing: Thing, way: string): Change | null => {
    const { tones, turns } = kinds[thing.what];
    if (way === "gone") return { left: thing, right: null };
    if (way === "new") return { left: null, right: thing };
    if (way === "tone") return tones ? { left: thing, right: { ...thing, tone: (thing.tone + whole(random, 1, tones.length - 1)) % tones.length } } : null;
    if (way === "turned") return turns ? { left: thing, right: { ...thing, turned: !thing.turned } } : null;
    const other = { ...thing, size: Math.round(thing.size * grown * 100) / 100 };
    return random() < 0.5 ? { left: thing, right: other } : { left: other, right: thing };
};

export const pairOf = (random: Random, scene: number, round: number, at: number): Pair => {
    const [mirrored, differences] = [random() < 0.5, differencesIn(round)];
    for (;;) {
        const things = shuffle(random, scenes[scene].places).slice(0, thingsIn(round)).map(([oneOf, x, y, size]): Thing => {
            const what = pick(random, oneOf.split(" "));
            return {
                what,
                x: Math.round((mirrored ? picture.width - x : x) + between(random, -10, 10)),
                y: Math.round(Math.min(picture.height - 2, y + between(random, -6, 6))),
                size: Math.round(size * between(random, 0.95, 1.05) * 100) / 100,
                tone: whole(random, 0, (kinds[what].tones?.length ?? 1) - 1),
                turned: kinds[what].turns === true && random() < 0.5,
            };
        });
        const ways = shuffle(random, ["gone", "new", "tone", "bigger", "turned", pick(random, ["gone", "tone"]), pick(random, ["new", "turned"])]);
        const pair: Pair = { round, at, until: at + roundFor, scene, mirrored, things, changes: [] };
        for (let tries = 0; tries < 60 && pair.changes.length < differences; tries++) {
            const thing = things.shift()!;
            const change = changedOf(random, thing, ways[pair.changes.length]);
            if (change && isPlain({ ...pair, changes: [...pair.changes, change] })) pair.changes.push(change);
            else things.push(thing);
        }
        if (pair.changes.length === differences) return { ...pair, things: things.sort(inFront) };
    }
};

const spotIn = (spot: Point): Point | null => {
    const corner = corners.find(({ x, y }) => spot.x >= x && spot.x <= x + picture.width && spot.y >= y && spot.y <= y + picture.height);
    return corner ? { x: spot.x - corner.x, y: spot.y - corner.y } : null;
};

export const changeAt = (pair: Pair, spot: Point): number => {
    const inside = [...pair.changes.keys()].filter((index) => {
        const { x, y, width, height } = areaOf(pair.changes[index]);
        return spot.x >= x - reach && spot.x <= x + width + reach && spot.y >= y - reach && spot.y <= y + height + reach;
    });
    const farFrom = (index: number) => apart(middleOf(pair.changes[index]), spot);
    return inside.sort((first, second) => farFrom(first) - farFrom(second))[0] ?? -1;
};

const startRound = (game: SpotTheDifferenceGame, pair: Pair, effects: Effect[]) => {
    Object.assign(game, { round: pair.round, pair, next: null, found: {}, seen: {}, inRound: {}, endedAt: null });
    effects.push({ kind: "sound", name: "flip", at: pair.at }, { kind: "note", text: `Started Round ${game.round}` });
};

const give = (game: SpotTheDifferenceGame, slot: number, count: number) => {
    game.points[slot] = (game.points[slot] ?? 0) + count;
    game.inRound[slot] = (game.inRound[slot] ?? 0) + count;
};

const paintThing = (context: Paint, thing: Thing) => {
    const { paint, tones } = kinds[thing.what];
    context.save();
    context.translate(thing.x, thing.y);
    context.scale(thing.turned ? -thing.size : thing.size, thing.size);
    paint(context, tones?.[thing.tone] ?? "");
    context.restore();
};

const paintPair = (context: Paint, pair: Pair) => {
    context.shadowColor = "transparent";
    for (const [place, side] of (["left", "right"] as const).entries()) {
        context.save();
        context.beginPath();
        context.roundRect(corners[place].x, corners[place].y, picture.width, picture.height, 10);
        context.clip();
        context.translate(corners[place].x, corners[place].y);
        context.save();
        if (pair.mirrored) {
            context.translate(picture.width, 0);
            context.scale(-1, 1);
        }
        scenes[pair.scene].paint(context, seeded(pair.scene + 40));
        context.restore();
        for (const thing of sideOf(pair, side)) {
            if (!kinds[thing.what].floats) shadow(context, thing.x, thing.y - 2, kinds[thing.what].wide * thing.size * 0.42);
            paintThing(context, thing);
        }
        context.restore();
    }
};

const paintGuard = (context: Paint) => {
    shadow(context, 0, 0, 70);
    for (const leg of [-34, 30]) block(context, terrain.timber, leg, -52, 9, 52, 3);
    block(context, terrain.timber, 28, -128, 11, 80, 4);
    block(context, terrain.trunk, -38, -60, 78, 14, 6);
    for (const [hip, foot] of [[-8, -46], [4, -32]]) line(context, terrain.shade, 17, [[hip, -66], [foot, -64], [foot, -12]]);
    for (const shoe of [-54, -40]) block(context, colours.chrome, shoe, -14, 28, 13, 6);
    block(context, terrain.slate, -24, -126, 52, 66, 20);
    for (const button of [-108, -92, -76]) disc(context, terrain.gold, -8, button, 3);
    line(context, terrain.slate, 15, [[14, -112], [10, -82], [-18, -78]]);
    disc(context, terrain.sand, -22, -77, 8);
    disc(context, terrain.sand, -8, -140, 19, 20);
    line(context, terrain.timber, 2.5, [[-21, -142], [-16, -139], [-11, -142]]);
    disc(context, terrain.drift, -18, -131, 10, 5, 0.2);
    block(context, terrain.slate, -28, -164, 40, 18, [12, 12, 2, 2]);
    block(context, colours.chrome, -36, -149, 32, 6, 3);
    disc(context, terrain.gold, -12, -156, 4);
};

const guardAt: Spot = [1770, 962];
const floor = 888;
const brass = "#94773f";
const paintGallery = (context: Paint) => {
    const random = seeded(71);
    flood(context, "#34494b");
    for (let row = 0; row < 11; row++) for (let x = (row % 2) * 24; x < boardWidth + 24; x += 48) {
        const y = 60 + row * 72;
        pool(context, alpha(terrain.cap, 0.035), [[x, y - 26], [x + 14, y], [x, y + 26], [x - 14, y]]);
        disc(context, alpha(terrain.gold, 0.1), x, y - 30, 3);
    }
    for (const { x } of corners) drawGlow(context, x + picture.width / 2, 380, 760, terrain.gold);
    block(context, terrain.sail, 0, 800, boardWidth, 8, 0);
    wash(context, [terrain.shade, "#2b3338"], 0, 808, boardWidth, floor - 808);
    context.strokeStyle = alpha(terrain.cap, alphas.tint);
    context.lineWidth = strokes.thin;
    for (let panel = 0; panel < 12; panel++) frame(context, 16 + panel * 160, 820, 128, 54, 8);
    block(context, terrain.sail, 0, floor - 8, boardWidth, 10, 0);
    wash(context, [terrain.plank, terrain.trunk, terrain.timber], 0, floor, boardWidth, boardHeight - floor);
    for (let row = 0; row < 6; row++) for (let x = (row % 2) * -60; x < boardWidth; x += 120) block(context, alpha(random() < 0.5 ? terrain.sand : colours.chrome, between(random, 0.04, 0.12)), x + 1, floor + 4 + row * 34, 118, 32, 3);
    for (const { x, y } of corners) {
        for (const wire of [0.3, 0.7]) line(context, brass, strokes.thin, [[x + picture.width * 0.5, 60], [x + picture.width * wire, y - 24]]);
        shade(context, x + picture.width / 2, y + picture.height / 2, picture.width * 0.56, picture.height * 0.6, 0, 0.18);
        block(context, brass, x - 30, y - 30, picture.width + 60, picture.height + 60, 22);
        block(context, terrain.lane, x - 22, y - 22, picture.width + 44, picture.height + 44, 16);
        block(context, brass, x - 13, y - 13, picture.width + 26, picture.height + 26, 12);
        for (let bead = 0; bead < 36; bead++) for (const up of [-18, picture.height + 18]) disc(context, terrain.sail, x + (bead * picture.width) / 35, y + up, 2.6);
        for (let bead = 0; bead < 26; bead++) for (const along of [-18, picture.width + 18]) disc(context, terrain.sail, x + along, y + (bead * picture.height) / 25, 2.6);
        for (const [along, down] of [[-18, -18], [picture.width + 18, -18], [-18, picture.height + 18], [picture.width + 18, picture.height + 18]]) {
            disc(context, brass, x + along, y + down, 19);
            for (let petal = 0; petal < 6; petal++) disc(context, terrain.sail, x + along + Math.cos(petal * 1.047) * 10, y + down + Math.sin(petal * 1.047) * 10, 4.5);
            disc(context, terrain.lane, x + along, y + down, 5);
        }
        block(context, "#171a1f", x, y, picture.width, picture.height, 10);
    }
    shadow(context, boardWidth / 2, 962, 190);
    for (const leg of [-150, 132]) block(context, brass, boardWidth / 2 + leg, 922, 16, 40, 5);
    block(context, terrain.tile, boardWidth / 2 - 180, 884, 360, 44, 18);
    for (let button = 0; button < 6; button++) disc(context, terrain.timber, boardWidth / 2 - 140 + button * 56, 904, 4);
    gloss(context, boardWidth / 2, 892, 160, 4);
    shadow(context, 126, 962, 50);
    paintThing(context, { what: "plant", x: 126, y: 962, size: 1.16, tone: 1, turned: false });
    for (const post of [300, 560, 1360, 1586]) {
        shadow(context, post, 960, 24);
        block(context, brass, post - 5, 878, 10, 80, 4);
        disc(context, brass, post, 872, 10);
        disc(context, brass, post, 958, 20, 6);
    }
    for (const [from, to] of [[300, 560], [1360, 1586]]) line(context, terrain.tile, 11, [[from + 4, 884], [(from + to) / 2, 956], [to - 4, 884]]);
    context.save();
    context.translate(...guardAt);
    context.scale(0.92, 0.92);
    paintGuard(context);
    context.restore();
    vignette(context, 0.36);
};

const drawSnores = (context: Paint, now: number, isToy: boolean) => {
    for (let letter = 0; letter < 3; letter++) {
        const rise = (now / 3400 + letter / 3) % 1;
        context.globalAlpha = Math.sin(rise * Math.PI) * alphas.others;
        drawText(context, "z", guardAt[0] - (isToy ? 34 : 52) - rise * 34 + Math.sin(rise * 7) * 5, guardAt[1] - (isToy ? 96 : 112) - rise * 36, { weight: 700, align: "center" });
    }
    context.globalAlpha = 1;
};

const drawTally = (context: Paint, pair: Pair | null, found: { [change: number]: Find }) => {
    const finders = Object.values(found).sort((first, second) => first.at - second.at);
    for (const [lamp] of (pair?.changes ?? []).entries()) {
        const y = corners[0].y + picture.height / 2 + (lamp - (pair!.changes.length - 1) / 2) * 46;
        if (!drawSocket(context, boardWidth / 2, y)) {
            disc(context, "#c49d4f", boardWidth / 2, y, 16);
            disc(context, colours.chrome, boardWidth / 2, y, 13);
        }
        if (finders[lamp]) drawMarkers(context, [{ slot: finders[lamp].slot, x: boardWidth / 2, y, size: markers.small }]);
    }
};

const curtainFor = 420;
const drawCurtains = (context: Paint, open: number) => {
    if (open >= 1) return;
    for (const { x, y } of corners) {
        context.save();
        context.beginPath();
        context.roundRect(x, y, picture.width, picture.height, 10);
        context.clip();
        const wide = (picture.width / 2 + 12) * (1 - open);
        for (const from of [x, x + picture.width - wide]) {
            block(context, "#b23a48", from, y, wide, picture.height, 0);
            for (let fold = 0; fold < 7; fold++) {
                const at = from + ((fold + 0.5) * wide) / 7;
                line(context, alpha("#5e1622", 0.34), wide / 26, [[at, y - 10], [at, y + picture.height + 10]]);
                line(context, alpha("#ffffff", 0.13), wide / 34, [[at - wide / 24, y - 10], [at - wide / 24, y + picture.height + 10]]);
            }
            line(context, "#f0c05a", 12, [[from, y + picture.height - 8], [from + wide, y + picture.height - 8]]);
        }
        context.restore();
    }
};

const ringAt = (context: Paint, colour: string, x: number, y: number, wide: number, high: number, size: number) => {
    const key = `ring ${colour} ${wide} ${high}`;
    const [across, down] = [wide * 2 + 60, high * 2 + 60];
    const paint = (still: Paint) => {
        for (const [tone, thick] of [["#ffffff", strokes.bold * 2], [colour, strokes.bold]] as const) ring(still, tone, thick, 0, 0, wide, high, -0.06);
    };
    if (!drawToy(context, key, x, y, [across, down, 0, 12], recorded(paint, 1, false), { size, steady: true })) swell(context, x, y, size, () => drawStill(context, `splash ${key}`, [0, 0, across, down], paint));
};

const drawRings = (context: Paint, pair: Pair, index: number, slot: number | null, age: number) => {
    const { width, height } = areaOf(pair.changes[index]);
    const middle = middleOf(pair.changes[index]);
    const size = Math.max(0.01, bounceIn(age / 300));
    const [wide, high] = [width, height].map((side) => Math.round(side / 2 + 18));
    const colour = slot === null ? colours.warning : lookOf(slot).colour;
    for (const { x, y } of corners) {
        const [ringX, ringY] = [x + middle.x, y + middle.y];
        ringAt(context, colour, ringX, ringY, wide, high, size);
        if (slot === null) continue;
        drawBurst(context, ringX, ringY, 150, colour, age / 700);
        const [markX, markY] = [ringX + wide * size * 0.72, ringY - high * size * 0.72];
        disc(context, colours.chrome, markX, markY, 20);
        drawMarkers(context, [{ slot, x: markX, y: markY, size: markers.small }]);
    }
};

const shows = new WeakMap<Pair, Shows>();
const showsOf = (pair: Pair): Shows => {
    const known = shows.get(pair);
    if (known) return known;
    const held = (side: "left" | "right") => sideOf(pair, side).map(({ size, ...thing }) => ({ ...thing, wide: kinds[thing.what].wide * size, high: kinds[thing.what].high * size }));
    const sides = [held("left"), held("right")] as const;
    const keyOf = (things: (typeof sides)[number]) => `${pair.scene} ${pair.mirrored} ${JSON.stringify(things)}`;
    const own: Shows = { scene: pair.scene, mirrored: pair.mirrored, sides, keys: [keyOf(sides[0]), keyOf(sides[1])] };
    shows.set(pair, own);
    return own;
};

let tap = { at: 0, change: -1, missed: false };
const tapped = (view: SpotTheDifferenceView, pair: Pair, page: DrawPage, spot: Point | undefined) => {
    const { clickedAt, you, now } = page;
    if (clickedAt !== undefined && clickedAt !== tap.at) {
        const free = Math.max(pair.at, you === undefined ? 0 : (view.locks[you] ?? 0), tap.missed ? tap.at + lockFor : 0);
        const inside = spot && clickedAt >= free && clickedAt < pair.until && view.endedAt === null ? spotIn(spot) : null;
        const change = inside ? changeAt(pair, inside) : -1;
        tap = { at: clickedAt, change, missed: inside !== null && change < 0 };
    }
    if (now - tap.at > answerFor || view.found[tap.change]) tap.change = -1;
    if (now - tap.at > lockFor) tap.missed = false;
};

export default {
    id: "spotTheDifference",
    title: "Spot the Difference",
    rules: ["Click what differs between the two", "The first to see it scores"],
    blurb: "Find what differs before they do",
    track: "think",
    mouse: "point",
    luckySpots: () => [[450, 935], [765, 935], [1155, 935], [1500, 965]].map(([x, y]) => ({ x, y })),
    air: "glitter",
    noticeTop: belowRound,

    start: (slots, random, goAt): SpotTheDifferenceGame => {
        const order = shuffle(random, [...scenes.keys()]).slice(0, rounds);
        const nextAt = goAt + firstAfter;
        return { slots, random, scenes: order, round: 0, pair: null, next: pairOf(random, order[0], 1, nextAt), found: {}, seen: {}, endedAt: null, nextAt, points: zeros(slots), inRound: {}, most: zeros(slots), lockedUntil: {} };
    },

    tick: (game, now, positions, lags, effects) => {
        const pair = game.pair;
        if (!pair || game.endedAt !== null) {
            if (game.next && now >= game.nextAt - lead) startRound(game, game.next, effects);
            return;
        }
        const all = Object.keys(game.found).length === pair.changes.length;
        if (now < (all ? Math.max(...Object.values(game.seen)) : pair.until) + grace) return;
        game.endedAt = Math.round(now);
        game.nextAt = game.endedAt + revealFor;
        game.next = game.round < rounds ? pairOf(game.random, game.scenes[game.round], game.round + 1, game.nextAt) : null;
        for (const slot of game.slots) game.most[slot] = Math.max(game.most[slot] ?? 0, game.inRound[slot] ?? 0);
        effects.push({ kind: "sound", name: all ? "cheer" : "finish" });
    },

    click: (game, slot, message, now, effects) => {
        const pair = game.pair;
        if (!pair || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.away?.has(slot)) return;
        const seen = now - message.lag;
        const spot = spotIn(message);
        if (!spot || seen < pair.at || seen >= pair.until || seen < (game.lockedUntil[slot] ?? 0)) return;
        const change = changeAt(pair, spot);
        if (change < 0) {
            game.lockedUntil[slot] = Math.round(seen + lockFor);
            effects.push({ kind: "sound", name: "miss", slot });
            return;
        }
        const first = game.found[change];
        if (first && (first.slot === slot || seen >= game.seen[change])) return;
        if (first) give(game, first.slot, -1);
        give(game, slot, 1);
        game.found[change] = { slot, at: first?.at ?? Math.round(now) };
        game.seen[change] = seen;
        effects.push({ kind: "sound", name: "ding", slot });
    },

    view: (game) => ({ endsAt: game.pair && game.endedAt === null ? game.pair.until : null, round: game.round, pair: game.pair, next: game.next, found: game.found, endedAt: game.endedAt, points: game.points, locks: game.lockedUntil }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, luck }) => {
        const pair = view.pair;
        if (!pair || view.endedAt !== null || now < Math.max(pair.at, (view.locks[slot] ?? 0) + 300)) return null;
        const sees = (key: string) => pair.at + 3000 + (18000 + 9000 * luck("eyes")) * luck(`${key} ${pair.round}`);
        const side = corners[luck(`side ${pair.round}`) < 0.5 ? 0 : 1];
        const off = (key: string) => (luck(`${key} ${pair.round}`) - 0.5) * 30;
        const change = pair.changes.findIndex((each, index) => !view.found[index] && now >= sees(`sees ${index}`));
        if (change >= 0) {
            const { x, y } = middleOf(pair.changes[change]);
            return { x: side.x + x + off(`x ${change}`), y: side.y + y + off(`y ${change}`), click: true };
        }
        const { x, y } = pair.things[Math.floor(luck(`looks ${pair.round} ${Math.floor(now / 1300)}`) * pair.things.length)];
        const slips = luck(`slips ${pair.round}`) < 0.45 && now >= sees("slip") && (view.locks[slot] ?? 0) < pair.at && changeAt(pair, { x, y: y - 20 }) < 0;
        return { x: side.x + x, y: side.y + y - 20, click: slips };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const pair = view.pair;
        const spot = you === undefined || view.points[you] === undefined ? undefined : page.positions?.[you];
        const closing = view.endedAt !== null && view.round < rounds ? ease((view.endedAt + revealFor - lead - now) / curtainFor) : 1;
        const open = pair ? Math.min(ease((now - pair.at) / curtainFor), closing) : 0;
        const isToy = drawHall(context, now, pair && showsOf(pair), view.next && showsOf(view.next), view.round % 2, open);
        if (!isToy) drawLayer(context, "spotTheDifference", "gallery", paintGallery);
        drawSnores(context, now, isToy);
        drawRound(context, Math.max(view.round, 1), rounds);
        drawTally(context, pair, view.found);
        if (pair) {
            tapped(view, pair, page, spot);
            if (!isToy) drawLayer(context, "spotTheDifferencePair", String(pair.at), (layer) => paintPair(layer, pair), 1.42);
            context.save();
            context.globalAlpha = clamp(8 * open - 7, 0, 1);
            for (const [key, find] of Object.entries(view.found)) drawRings(context, pair, Number(key), find.slot, now - find.at);
            if (tap.change >= 0 && you !== undefined) drawRings(context, pair, tap.change, you, now - tap.at);
            if (view.endedAt !== null) for (const index of pair.changes.keys()) if (!view.found[index]) drawRings(context, pair, index, null, now - view.endedAt);
            context.restore();
        }
        if (!isToy) drawCurtains(context, open);
        if (you === undefined || !spot) return;
        const held = Math.max((view.locks[you] ?? 0) - now, tap.missed ? tap.at + lockFor - now : 0);
        const shift = corners[1].x - corners[0].x;
        const twin = spotIn(spot) ? spot.x + (spot.x < boardWidth / 2 ? shift : -shift) : spot.x;
        for (const [x, strength] of [[twin, alphas.soft], [spot.x, 1]]) {
            if (held > 0) drawProgressRing(context, x, spot.y, pointerSize + strokes.ring, 1 - held / lockFor, colours.danger);
            drawMarkers(context, [{ slot: you, x, y: spot.y, size: pointerSize, alpha: held > 0 ? alphas.faded : strength }]);
        }
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Nitpicker",
        lines: ["Nothing gets past this one", "Would make a fine art critic"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.most[slot] ?? 0) >= 2).map((slot) => ({ slot, value: game.most[slot], text: `${game.most[slot]} in One Round` })),
    }),
} satisfies MiniGame<SpotTheDifferenceGame, SpotTheDifferenceView>;

import type { Control, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import { type Paint, type Spot, block, disc, house, lamp, line, nightfall, oak, pool, road, shadow, shape, smoke, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawText, drawZone, durationText, ease, edge, fadeFor, gap, hudHeight, sizes, strokes, terrain } from "../Theme.ts";

// A Turn: Its Radius And Signed Angle In Radians
type Arc = [radius: number, turn: number];

// A Spot On The Path And Which Way It Faces
interface Heading extends Point {
    heading: number;
}

// Where The Ring Starts And The Turns It Glides Along
export interface Path extends Heading {
    arcs: Arc[];
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface SteadyHandGame extends MiniGameState {
    endsAt: number;
    goAt: number;
    path: Path;

    // On Each Player's Own Clock: Judged Up To, Inside Since
    judgedAt: BySlot;
    insideSince: { [slot: number]: number | undefined };
    points: BySlot;
    longest: BySlot;
}

export interface SteadyHandView {
    endsAt: number;
    goAt: number;
    path: Path;
    points: BySlot;
    insideSince: { [slot: number]: number | undefined };
}

export const length = 28000;
export const largest = 62;
export const smallest = 38;
export const slowest = 260;
export const fastest = 500;
export const pointsPerSecond = 10;
export const doubleAfter = 2000;
export const tripleAfter = 5000;
export const surgeonFrom = 1000;

// The Most A Player's Lag Rewinds The Ring
export const mostRewind = 150;

// No Turn Tighter Than 150 Px, So It Stays Catchable
export const tightest = 150;
const widest = 360;
const arcTries = 24;
const pointer: Control = { mode: "point" };

// The Ring's Middle Stays Here, Clear Of Hud And Pills
export const bounds = { left: edge + largest, right: boardWidth - edge - largest, top: hudHeight + gap + largest, bottom: boardHeight - hudHeight - gap - largest };

// Speed Climbs Evenly, So Distance Grows With Its Square
const distanceAt = (played: number) => (slowest * played + ((fastest - slowest) * played * played) / (2 * length)) / 1000;

// Along An Arc By Its Signed Turn
const along = (from: Heading, radius: number, turn: number): Heading => {
    const side = Math.sign(turn);
    const heading = from.heading + turn;
    return { x: from.x + side * radius * (Math.sin(heading) - Math.sin(from.heading)), y: from.y + side * radius * (Math.cos(from.heading) - Math.cos(heading)), heading };
};

// Room Round A Full Tightest Turn, Below Zero When Out
const roomOf = (spot: Heading, side: number) => {
    const middleX = spot.x - side * tightest * Math.sin(spot.heading);
    const middleY = spot.y + side * tightest * Math.cos(spot.heading);
    return Math.min(middleX - bounds.left, bounds.right - middleX, middleY - bounds.top, bounds.bottom - middleY) - tightest;
};

// The Whole Arc Inside, With A Way On After It
const fits = (spot: Heading, [radius, turn]: Arc) => {
    const steps = Math.ceil(Math.abs(turn) / 0.05);
    for (let step = 1; step <= steps; step++) {
        const point = along(spot, radius, (turn * step) / steps);
        if (point.x < bounds.left || point.x > bounds.right || point.y < bounds.top || point.y > bounds.bottom) return false;
    }
    const end = along(spot, radius, turn);
    return Math.max(roomOf(end, 1), roomOf(end, -1)) >= 0;
};

// Fresh Every Game, Starting Above The Countdown In The Middle
export const pathOf = (random: Random): Path => {
    const path: Path = { x: boardWidth / 2, y: bounds.top + tightest, heading: Math.round(random() * 2000 * Math.PI) / 1000, arcs: [] };
    let spot: Heading = path;
    for (let covered = 0; covered < distanceAt(length); ) {
        let arc: Arc | null = null;
        for (let attempt = 0; attempt < arcTries && !arc; attempt++) {
            const candidate: Arc = [Math.round(between(random, tightest, widest)), (Math.round(between(random, 600, 2400)) / 1000) * (random() < 0.5 ? -1 : 1)];
            if (fits(spot, candidate)) arc = candidate;
        }
        // Never Stuck: The Tightest Turn On The Roomier Side
        arc ??= [tightest, roomOf(spot, 1) >= roomOf(spot, -1) ? 1.5 : -1.5];
        path.arcs.push(arc);
        spot = along(spot, ...arc);
        covered += arc[0] * Math.abs(arc[1]);
    }
    return path;
};

// The Ring At Any Moment, Every Page Alike
export const ringAt = (game: Pick<SteadyHandView, "goAt" | "path">, time: number) => {
    const played = Math.min(Math.max(time - game.goAt, 0), length);
    const radius = largest - ((largest - smallest) * played) / length;
    let left = distanceAt(played);
    let spot: Heading = game.path;
    for (const [turnRadius, turn] of game.path.arcs) {
        const arcLength = turnRadius * Math.abs(turn);
        if (left < arcLength) return { ...along(spot, turnRadius, (Math.sign(turn) * left) / turnRadius), radius };
        spot = along(spot, turnRadius, turn);
        left -= arcLength;
    }
    return { x: spot.x, y: spot.y, heading: spot.heading, radius };
};

// Points Double After 2 S Inside, Triple After 5 S
export const multiplierOf = (held: number) => (held >= tripleAfter ? 3 : held >= doubleAfter ? 2 : 1);

// A Field In Its Own Colour, Furrows Along Its Slope
const field = (context: Paint, colour: string, corners: readonly Spot[], furrow?: { colour: string; apart: number; slope: number }) => {
    shape(context, colour, corners);
    if (!furrow) return;
    context.save();
    context.clip();
    context.strokeStyle = furrow.colour;
    context.lineWidth = furrow.apart * 0.36;
    context.beginPath();
    for (let from = -boardWidth; from < boardWidth * 2; from += furrow.apart) {
        context.moveTo(from, 0);
        context.quadraticCurveTo(from + furrow.slope * 0.4, boardHeight / 2, from + furrow.slope, boardHeight);
    }
    context.stroke();
    context.restore();
};

// Bushes Along A Field's Edge, A Tree Now And Then
const hedgerow = (context: Paint, seed: number, from: Spot, to: Spot) => {
    const random = seeded(seed);
    const count = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 19);
    for (const [colour, lift, size] of [
        [terrain.shadow, 8, 1.1],
        [terrain.pine, 0, 1],
        [terrain.frond, -5, 0.66],
    ] as const) {
        const uneven = seeded(seed + 1);
        for (let bush = 0; bush <= count; bush++) disc(context, colour, from[0] + ((to[0] - from[0]) * bush) / count + between(uneven, -4, 4), from[1] + ((to[1] - from[1]) * bush) / count + between(uneven, -4, 4) + lift, 13 * size * between(uneven, 0.8, 1.2), 10 * size);
    }
    for (let bush = 2; bush < count; bush += 5 + Math.floor(random() * 5)) oak(context, from[0] + ((to[0] - from[0]) * bush) / count, from[1] + ((to[1] - from[1]) * bush) / count, between(random, 0.75, 1.15));
};

const fence = (context: Paint, corners: readonly Spot[]) => {
    for (const [index, [toX, toY]] of corners.slice(1).entries()) {
        const [fromX, fromY] = corners[index];
        const posts = Math.max(1, Math.round(Math.hypot(toX - fromX, toY - fromY) / 34));
        for (const up of [7, 14]) line(context, terrain.trunk, 2.5, [[fromX, fromY - up], [toX, toY - up]]);
        for (let post = 0; post <= posts; post++) block(context, terrain.plank, fromX + ((toX - fromX) * post) / posts - 2, fromY + ((toY - fromY) * post) / posts - 18, 4, 18, 1);
    }
};

const bale = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 19);
    block(context, terrain.crop, x - 17, y - 22, 34, 23, 8);
    disc(context, terrain.thatch, x - 12, y - 11, 8, 11);
    disc(context, terrain.crop, x - 12, y - 11, 4, 6);
};

// The Barn, Its Silo Behind
const barn = (context: Paint, x: number, y: number) => {
    shadow(context, x + 10, y, 88);
    block(context, terrain.rock, x + 62, y - 116, 38, 116, 6);
    block(context, terrain.crag, x + 84, y - 116, 16, 116, 6);
    disc(context, terrain.drift, x + 81, y - 116, 19, 14);
    block(context, terrain.tile, x - 66, y - 62, 132, 62);
    block(context, terrain.shadow, x + 18, y - 62, 48, 62);
    shape(context, terrain.slate, [[x - 78, y - 56], [x - 60, y - 92], [x, y - 112], [x + 60, y - 92], [x + 78, y - 56]]);
    shape(context, terrain.shadow, [[x - 78, y - 56], [x - 73, y - 66], [x + 73, y - 66], [x + 78, y - 56]]);
    block(context, terrain.sail, x - 24, y - 46, 48, 46);
    block(context, terrain.tile, x - 20, y - 42, 40, 42);
    for (const way of [-1, 1]) line(context, terrain.sail, 3, [[x - 20 * way, y - 42], [x + 20 * way, y]]);
    block(context, terrain.timber, x - 9, y - 86, 18, 16);
};

// The Farm By Day, As The Beam Shows It
const paintFarm = (context: Paint) => {
    const random = seeded(31);
    context.fillStyle = terrain.grass;
    context.fillRect(0, 0, boardWidth, boardHeight);
    field(context, terrain.crop, [[0, 0], [650, 0], [712, 372], [380, 424], [0, 388]], { colour: alpha(terrain.thatch, alphas.soft), apart: 26, slope: 260 });
    field(context, terrain.meadow, [[0, 486], [330, 520], [300, 1080], [0, 1080]]);
    field(context, terrain.lane, [[360, 520], [752, 488], [856, 700], [800, 1080], [330, 1080]], { colour: alpha(terrain.timber, alphas.soft), apart: 30, slope: -220 });
    field(context, terrain.meadow, [[746, 0], [1230, 0], [1250, 500], [884, 560], [806, 370]]);
    field(context, terrain.tuft, [[1262, 0], [1920, 0], [1920, 566], [1290, 500]]);
    field(context, terrain.field, [[904, 1080], [948, 700], [930, 650], [1290, 596], [1420, 600], [1400, 1080]], { colour: alpha(terrain.meadow, alphas.soft), apart: 34, slope: 90 });
    field(context, terrain.meadow, [[1430, 606], [1920, 668], [1920, 1080], [1420, 1080]]);
    // Somebody Landed Here Before
    for (const [x, y, size] of [[330, 214, 62], [330, 214, 34], [432, 180, 22], [236, 256, 22], [300, 118, 16], [364, 312, 16]]) {
        context.strokeStyle = alpha(terrain.timber, alphas.faded);
        context.lineWidth = 9;
        context.beginPath();
        context.arc(x, y, size, 0, Math.PI * 2);
        context.stroke();
    }
    // Lanes Between The Fields
    road(context, terrain.sand, 34, [[690, -20], [740, 260], [770, 440], [900, 640], [880, 860], [846, 1100]]);
    road(context, terrain.sand, 26, [[-20, 440], [240, 452], [520, 466], [776, 440]]);
    road(context, terrain.sand, 26, [[888, 606], [1120, 566], [1400, 552], [1660, 580], [1940, 620]]);
    road(context, terrain.sand, 20, [[1480, 560], [1500, 440], [1480, 330]]);
    for (const [corners, width] of [
        [[[690, -20], [740, 260], [770, 440], [900, 640], [880, 860], [846, 1100]], 12],
        [[[-20, 440], [240, 452], [520, 466], [760, 442]], 9],
        [[[900, 604], [1120, 566], [1400, 552], [1660, 580], [1940, 620]], 9],
    ] as const) line(context, alpha(terrain.lane, alphas.soft), width, corners, "butt");
    // The Pond, Reeds Round It
    pool(context, terrain.shadow, [[1560, 850], [1660, 800], [1780, 820], [1830, 900], [1740, 972], [1610, 960]]);
    pool(context, terrain.shallows, [[1566, 852], [1662, 806], [1776, 826], [1822, 900], [1738, 964], [1614, 952]]);
    pool(context, terrain.water, [[1590, 862], [1670, 824], [1760, 840], [1798, 898], [1728, 946], [1630, 936]]);
    for (let reed = 0; reed < 26; reed++) {
        const turn = random() * Math.PI * 2;
        const [x, y] = [1694 + Math.cos(turn) * between(random, 118, 138), 884 + Math.sin(turn) * between(random, 68, 82)];
        line(context, terrain.tuft, 3, [[x, y], [x + between(random, -5, 5), y - between(random, 14, 26)]]);
    }
    // Tufts In The Grass
    for (let tuft = 0; tuft < 170; tuft++) {
        const [x, y] = [random() * boardWidth, random() * boardHeight];
        if ((x < 320 && y > 530) || (x > 820 && x < 1240 && y < 480) || (x > 1440 && y > 690)) line(context, alpha(terrain.leaf, alphas.soft), 2.5, [[x - 5, y - 6], [x, y], [x + 5, y - 7]]);
    }
    hedgerow(context, 3, [8, 412], [372, 446]);
    hedgerow(context, 5, [1246, 20], [1268, 480]);
    hedgerow(context, 9, [342, 520], [318, 1070]);
    hedgerow(context, 12, [1414, 640], [1410, 1070]);
    hedgerow(context, 14, [20, 24], [640, 18]);
    // An Orchard In Rows
    for (let row = 0; row < 3; row++) for (let place = 0; place < 4; place++) oak(context, 1640 + place * 76 + (row % 2) * 24, 130 + row * 96, 0.95);
    fence(context, [[1330, 494], [1330, 340], [1400, 340]]);
    fence(context, [[1560, 520], [1900, 548]]);
    barn(context, 1440, 300);
    block(context, terrain.crag, 1346, 170, 12, 30);
    house(context, 1330, 246, 1.5, terrain.plaster, terrain.slate);
    for (const [x, y] of [[1000, 800], [1090, 890], [1230, 770], [1010, 990], [1250, 960], [1330, 860]]) bale(context, x, y);
    // A Scarecrow Over The Furrows
    line(context, terrain.timber, 5, [[560, 780], [560, 712]]);
    line(context, terrain.slate, 11, [[534, 736], [586, 736]]);
    disc(context, terrain.thatch, 560, 716, 9);
    shape(context, terrain.timber, [[540, 712], [560, 692], [580, 712]]);
    for (const [x, y, size] of [[820, 80, 1.1], [1180, 440, 1], [60, 1050, 1.2], [1880, 1050, 1.15], [1890, 760, 1], [1480, 720, 0.9], [960, 1060, 1], [760, 1050, 1.1]]) oak(context, x, y, size);
};

// Night Over The Farm, Its Windows And Lamps Lit
const paintNight = (context: Paint) => {
    paintFarm(context);
    nightfall(context, 0.46, 0.28);
    for (const side of [-13, 13]) {
        block(context, colours.warning, 1330 + (side - 3) * 1.5, 219, 9, 10, 1);
        drawGlow(context, 1330 + side * 1.5, 226, 44, colours.warning);
    }
    block(context, colours.warning, 1433, 216, 14, 12);
    drawGlow(context, 1440, 222, 44, colours.warning);
    lamp(context, 1530, 470, 52);
    lamp(context, 716, 410, 52);
    lamp(context, 934, 590, 52);
    vignette(context, 0.4);
};

// Four Sails Turn Over The Mill
const drawMill = (context: Paint, now: number) => {
    const [x, y] = [1110, 250];
    shadow(context, x, y, 40);
    shape(context, terrain.pack, [[x - 27, y], [x - 17, y - 92], [x + 17, y - 92], [x + 27, y]]);
    shape(context, terrain.cliff, [[x + 4, y], [x + 4, y - 92], [x + 17, y - 92], [x + 27, y]]);
    shape(context, terrain.shade, [[x - 22, y - 88], [x, y - 116], [x + 22, y - 88]]);
    block(context, colours.warning, x - 5, y - 62, 10, 12, 4);
    block(context, terrain.shade, x - 8, y - 24, 16, 24, 6);
    for (let sail = 0; sail < 4; sail++) {
        const turn = now / 2600 + (sail * Math.PI) / 2;
        const [alongX, alongY] = [Math.cos(turn), Math.sin(turn)];
        const at = (along: number, aside: number): Spot => [x + alongX * along - alongY * aside, y - 94 + alongY * along + alongX * aside];
        shape(context, alpha(terrain.drift, alphas.others), [at(16, 2), at(84, 2), at(84, 17), at(16, 15)]);
        line(context, terrain.shade, 3, [at(0, 0), at(86, 0)]);
    }
    disc(context, terrain.shade, x, y - 94, 5);
};

// Cows Out On The Meadows, Facing Their Own Way
const cows: readonly (readonly [x: number, y: number, way: 1 | -1])[] = [
    [110, 640, 1], [220, 800, -1], [90, 930, 1], [930, 190, -1], [980, 420, 1], [1196, 400, -1], [1530, 1010, -1], [1780, 740, 1], [1600, 760, -1],
];

// A Cow Dozes, The Beam Lights And Lifts It
const drawCow = (context: Paint, [x, y, way]: (typeof cows)[number], lifted: number, now: number) => {
    const lit = lifted > 0;
    const [coat, patch, leg] = lit ? [terrain.cap, terrain.timber, terrain.capShade] : [terrain.pack, terrain.shade, terrain.cliff];
    const foot = y - lifted * 16;
    const dangle = lifted * Math.sin(now / 130 + x) * 4;
    const nod = lit ? -5 : Math.max(0, Math.sin(now / 1900 + x)) * 4;
    shadow(context, x, y, 22 - lifted * 5);
    for (const [along, swing] of [[-13, dangle], [-8, -dangle], [8, dangle], [13, -dangle]]) line(context, leg, 4, [[x + along, foot - 10], [x + along + swing, foot]]);
    line(context, leg, 2.5, [[x - way * 18, foot - 20], [x - way * 24, foot - 12], [x - way * 23, foot - 5]]);
    block(context, coat, x - 19, foot - 25, 38, 17, 8);
    disc(context, patch, x - way * 8, foot - 19, 7, 5);
    disc(context, patch, x + way * 7, foot - 15, 5, 4);
    disc(context, coat, x + way * 24, foot - 25 + nod, 8, 6);
    disc(context, patch, x + way * 20, foot - 30 + nod, 4, 2.5);
    disc(context, lit ? terrain.bloom : terrain.drift, x + way * 30, foot - 23 + nod, 3.5);
};

// Fireflies Over The Pond And The Hedges
const drawFireflies = (context: Paint, now: number) => {
    for (let firefly = 0; firefly < 18; firefly++) {
        const [homeX, homeY] = firefly % 2 ? [1690, 880] : [cows[firefly / 2][0], cows[firefly / 2][1] - 60];
        const glow = Math.max(0, Math.sin(now / 700 + firefly * 2.4));
        if (glow > 0) disc(context, alpha(terrain.crop, glow), homeX + Math.sin(now / 2300 + firefly * 1.9) * 150, homeY + Math.sin(now / 1700 + firefly * 3.1) * 70, 3);
    }
};

// The Saucer Hovers Over Its Beam, Lights Round Its Rim
const drawSaucer = (context: Paint, x: number, y: number, now: number, strength: number) => {
    disc(context, alpha(colours.accent, 0.5), x, y - 13, 27, 23);
    disc(context, alpha("#ffffff", alphas.faded), x - 9, y - 22, 8, 6, -0.5);
    disc(context, terrain.leaf, x + 2, y - 14, 7, 9);
    for (const side of [-2, 6]) disc(context, colours.chrome, x + side, y - 15, 2, 3);
    disc(context, terrain.cliff, x, y + 3, 66, 17);
    disc(context, terrain.drift, x, y - 2, 64, 14);
    disc(context, terrain.capShade, x - 12, y - 5, 42, 7);
    disc(context, alpha(colours.accent, 0.6 + 0.4 * strength), x, y + 13, 24, 6);
    for (let light = 0; light < 7; light++) {
        const along = (light - 3) / 3;
        disc(context, Math.floor(now / 160) % 7 === light ? terrain.cap : terrain.lava, x + along * 54, y + 8 - Math.abs(along) * 6, 4);
    }
};

// Daylight In Exactly The Ring, Brighter The Longer You Hold
const drawBeam = (context: Paint, ring: { x: number; y: number; radius: number }, held: number, now: number) => {
    const strength = held <= 0 ? 0 : 0.3 + 0.35 * ease(held / fadeFor) + 0.35 * ((multiplierOf(held) - 1) / 2);
    const hover = { x: ring.x + Math.sin(now / 900) * 5, y: ring.y - ring.radius - 74 + Math.sin(now / 620) * 4 };
    shape(context, alpha(colours.accent, 0.1 + 0.12 * strength), [[hover.x - 22, hover.y + 12], [hover.x + 22, hover.y + 12], [ring.x + ring.radius * 0.94, ring.y - ring.radius * 0.34], [ring.x, ring.y], [ring.x - ring.radius * 0.94, ring.y - ring.radius * 0.34]]);
    drawGlow(context, ring.x, ring.y, ring.radius * (1.5 + 0.5 * strength), colours.accent);
    context.save();
    context.beginPath();
    context.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    context.clip();
    drawLayer(context, "steadyHandFarm", "day", paintFarm);
    context.restore();
    drawZone(context, ring.x, ring.y, ring.radius, colours.accent, alpha(colours.accent, alphas.tint + 0.2 * strength));
    // Chaff Rises In The Light
    for (let speck = 0; speck < 9; speck++) {
        const rise = (now / 1500 + speck * 0.37) % 1;
        disc(context, alpha(terrain.cap, Math.sin(rise * Math.PI) * (alphas.faded + 0.5 * strength)), ring.x + Math.sin(speck * 2.4 + now / 1100) * ring.radius * 0.8 * (1 - rise * 0.6), ring.y + ring.radius * 0.5 - rise * ring.radius * 1.5, 2.2);
    }
    if (strength > 0) drawZone(context, ring.x, ring.y, ring.radius + strokes.bold, alpha(colours.accent, 0.35 * strength), "rgba(0, 0, 0, 0)", strokes.bold);
    drawSaucer(context, hover.x, hover.y, now, strength);
};

export default {
    id: "steadyHand",
    title: "Steady Hand",
    rule: "Keep your pointer inside the ring, 2s doubles, 5s triples",
    blurb: "Follow the gliding ring",
    track: "tense",
    mouse: "point",

    start: (slots, random, goAt) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        path: pathOf(random),
        judgedAt: Object.fromEntries(slots.map((slot) => [slot, goAt])),
        insideSince: {},
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        longest: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const slot of game.slots) {
            // Judged On Each Player's Clock, Their Trip Past The Host's
            const seen = Math.min(now - Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), mostRewind), game.endsAt);
            const from = game.judgedAt[slot];
            if (seen <= from) continue;
            game.judgedAt[slot] = seen;
            const position = positions[slot];
            const ring = ringAt(game, seen);
            // Away, Gone Or Outside Breaks The Streak
            if (!position || Math.hypot(position.x - ring.x, position.y - ring.y) > ring.radius) {
                delete game.insideSince[slot];
                continue;
            }
            const since = (game.insideSince[slot] ??= from);
            game.points[slot] += (pointsPerSecond * multiplierOf(seen - since) * (seen - from)) / 1000;
            game.longest[slot] = Math.max(game.longest[slot], seen - since);
            if (multiplierOf(seen - since) > multiplierOf(from - since)) effects.push({ kind: "sound", name: "coin", slot });
        }
    },

    view: (game) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        path: game.path,
        points: Object.fromEntries(game.slots.map((slot) => [slot, Math.floor(game.points[slot])])),
        insideSince: Object.fromEntries(game.slots.filter((slot) => game.insideSince[slot] !== undefined).map((slot) => [slot, Math.round(game.insideSince[slot]!)])),
    }),

    control: () => pointer,

    // Follows The Ring A Beat Behind, Sometimes Slipping Out
    bot: (view, { now, luck }) => {
        const ring = ringAt(view, now - 80 - luck(`lag ${Math.floor(now / 1000)}`) * 150);
        const wobble = luck(`slip ${Math.floor(now / 1500)}`) < 0.12 ? 1.4 : 0.35;
        const phase = luck("phase") * 6;
        return { x: ring.x + Math.cos(now / 380 + phase) * ring.radius * wobble, y: ring.y + Math.sin(now / 470 + phase) * ring.radius * wobble };
    },

    draw: (context, view, page) => {
        const ring = ringAt(view, page.now);
        const you = page.you;
        const position = you === undefined ? undefined : page.positions?.[you];
        const since = you === undefined ? undefined : view.insideSince[you];
        drawLayer(context, "steadyHand", "night", paintNight);
        drawMill(context, page.now);
        smoke(context, 1352, 162, page.now, 1.4);
        drawFireflies(context, page.now);
        drawBeam(context, ring, since === undefined ? 0 : page.now - since, page.now);
        for (const cow of cows) drawCow(context, cow, ease((ring.radius + 10 - Math.hypot(cow[0] - ring.x, cow[1] - 14 - ring.y)) / 40), page.now);
        // Your Multiplier By Your Pointer, Fading In
        if (you === undefined || !position || since === undefined) return;
        const held = page.now - since;
        const multiplier = multiplierOf(held);
        if (multiplier < 2) return;
        context.globalAlpha = ease((held - (multiplier === 3 ? tripleAfter : doubleAfter)) / fadeFor);
        drawText(context, `×${multiplier}`, position.x + 22, position.y - 26, { size: sizes.title, weight: 700, colour: lookOf(you).colour });
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    // Every Player's Own Clock Reaches The End First
    done: (game, now) => now >= game.endsAt + mostRewind,

    // Ranked By The Points Shown, Equal Is A Tie
    standings: (game) => game.slots.map((slot) => ({ slot, score: Math.floor(game.points[slot]) })),

    resultOf: (game, slot) => countText(Math.floor(game.points[slot]), "Point"),

    award: (game) => ({
        title: "Surgeon",
        lines: ["A hand that never shook", "Steady as a rock"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] >= surgeonFrom).map((slot) => ({ slot, value: game.longest[slot], text: durationText(game.longest[slot]) })),
    }),
} satisfies MiniGame<SteadyHandGame, SteadyHandView>;

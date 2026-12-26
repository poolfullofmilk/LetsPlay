import type { BySlot, MiniGame, MiniGameState, Point, Random, Rectangle, SomeSlots, Wall } from "../Contract.ts";
import { apart, clamp, fenceOf, roomiest } from "../Geometry.ts";
import { mostBehind } from "../Lag.ts";
import { drawMarker, lookOf, yoursLast } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { bump, contactOf, keepOut, nearestTo, runnerRadius, shoveStun, touchesAny } from "../Runner.ts";
import { knockedMarks, lead, zeros } from "../Rounds.ts";
import { beam, block, disc, fadeDown, flood, line, lure, oak, type Paint, pool, ring, rocks, shade, shape, type Spot, tuft, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, domed, drawGlow, drawLayer, drawPlate, drawPop, drawZone, ease, fadeFor, glideOf, markers, popFor, strokes, terrain } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { drawDuckKid, drawMotherDuck, drawNest, drawPond } from "../Toy/Places/DuckLine.ts";
import { inside, shadeLong } from "./BalloonBash.ts";
import { flipped, follow, followSeen, headingAt, long, nowAndThen, round, spotBack, spotsRound, type Wakes, wayRound } from "./Wake.ts";

interface Duckling extends Point {
    born: number;
    cut?: number;
}

interface Homecoming {
    slot: number;
    pays: number;
    at: number;
}

interface Plan {
    pond: number;
    turn: number;
    tone: number;
}

export interface DuckLineGame extends MiniGameState, Plan {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };
    ducklings: { [id: number]: Duckling };
    nextId: number;
    turnOf: number;
    nextAt: number;
    lines: BySlot;
    wakes: Wakes;
    points: BySlot;
    longest: BySlot;
    homes: Homecoming[];
    knocked: SomeSlots;
    pauses: { [pair: string]: number | undefined };
}

export interface DuckLineView extends Plan {
    endsAt: number;
    starts: { [slot: number]: Point };
    ducklings: { [id: number]: Duckling };
    lines: BySlot;
    points: BySlot;
    homes: Homecoming[];
}

export const length = 70000;
export const nestRadius = 70;
export const spacing = 34;
const firstBack = 54;
export const behind = (place: number): number => firstBack + place * spacing;
export const doubleFrom = 5;
export const looseAtLeast = 6;
export const most = 26;
const spawnEvery = (count: number): number => 2000 / Math.max(1, count);
export const shyFor = 1000;
const ducklingRadius = 16;
const judgeMost = 100;
const reach = runnerRadius + ducklingRadius;
const spotTries = 8;
const nestTries = 40;
const wakeKept = behind(most + 1);

const pond = { left: 110, top: 118, right: 1810, bottom: 1004 };
const banks = fenceOf(pond.top, pond.bottom, pond.left, pond.right);
const middle: Point = { x: 960, y: 561 };
const [wide, high] = [730, 358];

type Kind = "island" | "rock" | "reeds" | "log" | "raft" | "jetty" | "boat";
type Solid = Wall & { kind: Kind };

const [island, rock] = [round("island", 84), round("rock", 42)];
const [reeds, log, raft, jetty, boat] = [long("reeds"), long("log", 210, 40), long("raft", 156, 108), long("jetty"), long("boat", 176, 72)];
const stones = (count: number, reachX: number, reachY: number, make: (x: number, y: number) => Solid): Solid[] =>
    Array.from({ length: count }, (_, place) => make(Math.round(middle.x + Math.cos(((place + 0.5) * Math.PI * 2) / count) * reachX), Math.round(middle.y + Math.sin(((place + 0.5) * Math.PI * 2) / count) * reachY)));

export const ponds: Solid[][] = [
    [island(610, 450), island(1010, 650, 106), island(1330, 420, 78), rock(850, 350), rock(1250, 720, 34)],
    [island(960, 561, 178), log(480, 440), log(1230, 660), rock(620, 690), rock(1310, 420)],
    [reeds(470, 400, 350, 52), reeds(1100, 400, 350, 52), reeds(680, 680, 560, 52), rock(960, 420, 36)],
    [reeds(918, 108, 84, 320), reeds(918, 694, 84, 316), rock(600, 470, 48), rock(1330, 650, 48), log(1180, 430), log(530, 690)],
    [log(500, 400), log(840, 300, 40, 210), log(1080, 440), log(1420, 420, 40, 210), log(610, 560, 40, 210), log(840, 690), log(1240, 590, 40, 210)],
    [jetty(600, 108, 60, 330), jetty(1010, 684, 60, 326), jetty(1340, 108, 60, 300), raft(720, 600), rock(1300, 640)],
    [raft(530, 420), raft(1180, 350), raft(850, 520), raft(1280, 640), raft(620, 690), rock(990, 780), rock(880, 320, 34)],
    [...stones(9, 340, 215, (x, y) => rock(x, y, 44)), island(960, 561, 66)],
    [reeds(620, 270, 54, 400), reeds(1246, 452, 54, 400), island(940, 561, 76), rock(440, 620), rock(1480, 500)],
    [boat(520, 430), boat(900, 320, 72, 176), boat(1180, 480), boat(680, 620, 72, 176), boat(980, 700), boat(1370, 600, 72, 176), rock(820, 500, 30)],
    [...stones(6, 400, 190, (x, y) => island(x, y, 66)), log(855, 541)],
    [jetty(108, 541, 560, 50), jetty(1250, 541, 562, 50), island(960, 360, 70), island(960, 762, 70), rock(760, 561, 34)],
];
const tones = 4;

const laid = new Map<number, Solid[]>();
export const solidsOf = ({ pond, turn }: Pick<Plan, "pond" | "turn">): Solid[] => {
    const key = pond * 4 + turn;
    if (!laid.has(key)) laid.set(key, flipped(ponds[pond], turn, middle.y));
    return laid.get(key)!;
};
export const nestsOf = (slots: readonly number[], plan: Pick<Plan, "pond" | "turn">) => spotsRound(slots, middle, wide, high, solidsOf(plan), nestRadius + 22);

const inPond = ({ x, y }: Point) => Math.abs((x - 960) / 790) ** 5 + Math.abs((y - 561) / 385) ** 5 < 1;

const paddle = { wide: 26, pace: 900 };
export const paddledAt = ({ x, y, born }: Duckling, now: number): Point & { angle: number } => {
    const along = Math.max(0, now - born) / paddle.pace;
    const side = (x + y) % 2 ? 1 : -1;
    return { x: x + Math.sin(along) * paddle.wide * side, y: y + Math.sin(along * 2) * paddle.wide * 0.4, angle: Math.atan2(Math.cos(along * 2) * 0.8, Math.cos(along) * side) };
};

const lineOf = (wakes: Wakes, slot: number, count: number): Point[] => Array.from({ length: count }, (_, place) => spotBack(wakes, slot, behind(place)) ?? { x: 0, y: 0 });

const margin = paddle.wide + ducklingRadius;
const add = (game: DuckLineGame, found: Point, born: number, cut?: number) => {
    const spot = keepOut(found, runnerRadius + 12, solidsOf(game));
    game.ducklings[game.nextId] = { x: Math.round(clamp(spot.x, pond.left + margin, pond.right - margin)), y: Math.round(clamp(spot.y, pond.top + margin, pond.bottom - margin)), born: Math.round(born), ...(cut !== undefined && { cut }) };
    game.nextId += 1;
};

const spawn = (game: DuckLineGame, runners: readonly Point[], born: number) => {
    const nests = Object.keys(game.starts).map(Number);
    const near = nests[game.turnOf++ % nests.length];
    const anywhere = () => ({ x: between(game.random, pond.left + 60, pond.right - 60), y: between(game.random, pond.top + 60, pond.bottom - 60) });
    const besideNest = () => {
        let found: Point = game.starts[near];
        for (let tries = 0; tries < nestTries; tries++) {
            const spot = anywhere();
            if (!inPond(spot) || touchesAny(spot, margin + 8, solidsOf(game))) continue;
            found = spot;
            if (nearestTo(spot, nests, game.starts, Infinity) === near) break;
        }
        return found;
    };
    add(game, roomiest(spotTries, [...runners, ...Object.values(game.starts), ...Object.values(game.ducklings)], besideNest), born);
};

const loosen = (game: DuckLineGame, slot: number, kept: number, now: number) => {
    for (const spot of lineOf(game.wakes, slot, game.lines[slot]).slice(kept)) add(game, spot, now + lead, slot);
    game.lines[slot] = kept;
};

const worth = (count: number) => count * (count >= doubleFrom ? 2 : 1);

const fluff = "#ffc93c";
const drawFoam = (context: Paint, colour: string, [middle, rim]: Spot, x: number, y: number, angle: number, long: number, wide: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.scale(long, wide);
    const light = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [share, strength] of [[0, middle], [0.6, middle], [0.8, rim], [1, 0]] as const) light.addColorStop(share, alpha(colour, strength));
    context.fillStyle = light;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
};
const drawDuckling = (context: Paint, x: number, y: number, angle: number, gone: number, size = 1.15) => {
    if (drawDuckKid(context, x, y, angle, gone, size)) return;
    const at = (forth: number, side: number): Spot => [x + (Math.cos(angle) * forth - Math.sin(angle) * side) * size, y + (Math.sin(angle) * forth + Math.cos(angle) * side) * size];
    disc(context, fluff, ...at(-13, 0), 6 * size, 4 * size, angle);
    disc(context, fluff, ...at(-2, 0), 13 * size, 10.5 * size, angle);
    disc(context, alpha("#ffffff", 0.3), at(-2, 0)[0] - 2.6 * size, at(-2, 0)[1] - 3.4 * size, 7 * size, 4.6 * size, -0.5);
    for (const side of [-1, 1]) disc(context, alpha(terrain.lava, 0.5), ...at(-4, side * 7), 7.5 * size, 3 * size, angle - side * 0.2);
    disc(context, terrain.lava, ...at(16.5, 0), 4.5 * size, 3.4 * size, angle);
    disc(context, "#ffdb74", ...at(9, 0), 8 * size);
    disc(context, alpha("#ffffff", 0.5), at(9, 0)[0] - 1.8 * size, at(9, 0)[1] - 2.2 * size, 4.4 * size);
    for (const side of [-1, 1]) disc(context, colours.chrome, ...at(11.5, side * 4), 1.5 * size);
};

const drawMother = (context: Paint, x: number, y: number, angle: number, gone: number, now: number) => {
    const at = (forth: number, side: number): Spot => [x + Math.cos(angle) * forth - Math.sin(angle) * side, y + Math.sin(angle) * forth + Math.cos(angle) * side];
    const breath = Math.sin(now / 420);
    drawFoam(context, "#ffffff", [0, 0.26], ...at(-4, 0), angle, 56 + breath * 1.5, 40 + breath);
    if (drawMotherDuck(context, { x, y }, angle, gone)) return;
    shape(context, terrain.trunk, [at(-30, -12), at(-50, -5), at(-50, 5), at(-30, 12)], 8);
    disc(context, terrain.plaster, ...at(-5, 0), 36, 26, angle);
    disc(context, alpha("#ffffff", 0.24), x - 11, y - 9, 18, 11, -0.5);
    for (const side of [-1, 1]) {
        disc(context, terrain.trunk, ...at(-12, side * 17), 23, 8.5, angle - side * 0.16);
        disc(context, terrain.lane, ...at(-8, side * 16), 17, 5, angle - side * 0.16);
    }
    disc(context, colours.warning, ...at(50, 0), 9, 6, angle);
    disc(context, terrain.plaster, ...at(35, 0), 14, 13, angle);
    disc(context, alpha("#ffffff", 0.3), at(35, 0)[0] - 4, at(35, 0)[1] - 4, 6, 5);
    for (const side of [-1, 1]) disc(context, colours.chrome, ...at(40, side * 7), 2.3);
};

const paintPad = (context: Paint, x: number, y: number, size: number, turn: number, flower: boolean) => {
    const rim = (far: number): Spot[] => Array.from({ length: 15 }, (_, step): Spot => [x + Math.cos(turn + 0.4 + step * 0.39) * size * far, y + Math.sin(turn + 0.4 + step * 0.39) * size * far * 0.86]);
    shape(context, terrain.frond, [[x, y], ...rim(1)], size * 0.22);
    shape(context, alpha(terrain.leaf, 0.6), [[x, y], ...rim(0.8)], size * 0.2);
    for (let vein = 0; vein < 6; vein++) line(context, alpha(terrain.frond, 0.8), strokes.hair, [[x, y], [x + Math.cos(turn + 0.7 + vein) * size * 0.66, y + Math.sin(turn + 0.7 + vein) * size * 0.56]]);
    if (!flower) return;
    for (const [petals, far, tone] of [[7, 0.36, terrain.bloom], [5, 0.2, terrain.sail]] as const) {
        for (let petal = 0; petal < petals; petal++) {
            const angle = (petal * Math.PI * 2) / petals;
            disc(context, tone, x + Math.cos(angle) * size * far, y + Math.sin(angle) * size * far * 0.86, size * 0.2, size * 0.12, angle);
        }
    }
    disc(context, terrain.gold, x, y, size * 0.12);
};

const paintReeds = (context: Paint, seed: number, left: number, right: number, top: number, bottom: number, count: number) => {
    const random = seeded(seed);
    for (let reed = 0; reed < count; reed++) {
        const [x, y, high, lean] = [between(random, left, right), between(random, top, bottom), between(random, 34, 66), between(random, -9, 9)];
        line(context, pick(random, [terrain.reed, terrain.moss, terrain.frond, terrain.crop]), between(random, 3, 5), [[x, y], [x + lean * 0.3, y - high * 0.6], [x + lean, y - high]]);
        if (random() < 0.34) line(context, terrain.timber, 8, [[x + lean, y - high + 3], [x + lean * 1.12, y - high - 14]]);
    }
};

const wheel = { x: 112, y: 300, radius: 58 };

const paintMill = (context: Paint) => {
    const random = seeded(31);
    block(context, terrain.stone, -30, 176, 118, 162, 10);
    for (let stone = 0; stone < 34; stone++) block(context, alpha(pick(random, [terrain.slab, terrain.ruin, terrain.rock]), 0.5), between(random, -26, 66), between(random, 182, 320), between(random, 16, 30), 12, 5);
    shape(context, terrain.tile, [[-40, 190], [-10, 112], [72, 112], [106, 190]], 12);
    for (let row = 0; row < 3; row++) line(context, alpha(terrain.timber, 0.45), strokes.thin, [[-30, 138 + row * 18], [84 + row * 6, 138 + row * 18]]);
    block(context, terrain.timber, 14, 288, 34, 52, [17, 17, 3, 3]);
    for (const x of [6, 48]) {
        block(context, terrain.timber, x - 3, 214, 28, 34, 6);
        block(context, colours.warning, x + 1, 218, 20, 26, 4);
        line(context, terrain.timber, strokes.thin, [[x + 11, 218], [x + 11, 244]]);
    }
    line(context, terrain.timber, 14, [[80, wheel.y], [wheel.x + 6, wheel.y]]);
};

const stream: Spot[] = [[1770, 640], [1840, 628], [1960, 600], [1960, 800], [1850, 792], [1770, 780]];

const paintBridge = (context: Paint) => {
    const [x, top, high] = [1868, 590, 244];
    const bowed = (along: number) => Math.sin(along * Math.PI) * 8;
    shade(context, x - 26, top + high / 2, 34, 118, 0, 0.4);
    for (let plank = 0; plank < 17; plank++) block(context, plank % 3 ? terrain.plank : terrain.thatch, x - 38 - bowed(plank / 16), top + (plank / 16) * (high - 12), 80, 13, 4);
    for (const side of [-38, 42]) {
        const steps = [0, 0.25, 0.5, 0.75, 1].map((along): Spot => [x + side - bowed(along), top + along * high]);
        line(context, terrain.timber, 10, steps);
        for (const [postX, postY] of steps) disc(context, terrain.trunk, postX, postY, 8);
    }
};

const paintBoat = (context: Paint, x: number, y: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(-0.5);
    shade(context, 0, 6, 78, 34);
    shape(context, terrain.timber, [[-72, 0], [-50, -28], [20, -30], [78, 0], [20, 30], [-50, 28]], 30);
    shape(context, terrain.trunk, [[-60, 0], [-42, -19], [18, -21], [60, 0], [18, 21], [-42, 19]], 24);
    for (const seat of [-34, 6]) block(context, terrain.plank, seat, -21, 14, 42, 5);
    for (const side of [-1, 1]) line(context, terrain.thatch, 6, [[-12, side * 18], [14, side * 40], [40, side * 48]]);
    context.restore();
};

const shore = (grown: number): Spot[] => {
    const random = seeded(23);
    return Array.from({ length: 34 }, (_, step): Spot => {
        const angle = (step * Math.PI) / 17;
        const square = (Math.abs(Math.cos(angle)) ** 5 + Math.abs(Math.sin(angle)) ** 5) ** -0.2;
        const wobble = between(random, -9, 9);
        return [960 + Math.cos(angle) * ((850 + grown) * square + wobble), 561 + Math.sin(angle) * ((443 + grown) * square + wobble)];
    });
};

const shoreline = shore(4);

const pads: [x: number, y: number, size: number, turn: number, flower: number][] = [[300, 190, 40, 0.4, 1], [366, 222, 28, 2, 0], [246, 238, 24, 4, 0], [1556, 932, 42, 1.2, 1], [1486, 956, 27, 3, 0], [1620, 968, 25, 5, 0], [1626, 196, 36, 2.6, 0], [1692, 236, 44, 0.9, 1], [1586, 244, 22, 4.4, 0], [300, 900, 38, 5.2, 1], [362, 942, 30, 1, 0], [232, 862, 24, 2.4, 0], [826, 172, 24, 1.4, 0], [780, 196, 32, 3.4, 1], [1118, 952, 34, 0.2, 0], [1172, 930, 24, 2.2, 1]];

const waters: [edge: string, deep: string, ...bed: string[]][] = [
    [terrain.shallows, terrain.pool, terrain.shoal, terrain.water, terrain.frond],
    [terrain.surf, terrain.glaze, terrain.cascade, terrain.shallows, terrain.ice],
    [terrain.glaze, "#1c5550", terrain.frond, terrain.pool, terrain.cascade],
    [terrain.slate, terrain.shoal, terrain.water, terrain.ice, terrain.slate],
];

const paintRound = (context: Paint, random: Random, { kind, x, y }: Solid, radius: number) => {
    const blob = (grown: number, seed: number): Spot[] => {
        const own = seeded(seed);
        return Array.from({ length: 12 }, (_, step): Spot => [x + Math.cos((step * Math.PI) / 6) * (radius + grown) * between(own, 1, 1.1), y + Math.sin((step * Math.PI) / 6) * (radius + grown) * between(own, 1, 1.1)]);
    };
    const seed = Math.round(x + y);
    shade(context, x, y, radius * 1.2, radius * 1.2, 0, 0.4);
    pool(context, alpha(terrain.cascade, 0.5), blob(13, seed));
    if (kind === "rock") {
        pool(context, terrain.crag, blob(0, seed));
        pool(context, terrain.rock, blob(-8, seed + 1));
        disc(context, terrain.drift, x - radius * 0.2, y - radius * 0.26, radius * 0.5, radius * 0.38, -0.4);
        for (let moss = 0; moss < 5; moss++) disc(context, alpha(terrain.leaf, 0.5), x + between(random, -0.6, 0.6) * radius, y + between(random, -0.2, 0.7) * radius, radius * 0.2, radius * 0.12);
        return;
    }
    pool(context, terrain.sand, blob(0, seed));
    pool(context, terrain.grass, blob(-12, seed + 1));
    for (let blade = 0; blade < radius / 3; blade++) tuft(context, pick(random, [terrain.leaf, terrain.tuft]), x + between(random, -0.66, 0.66) * radius, y + between(random, -0.6, 0.7) * radius, between(random, 0.5, 0.8));
    const crowns: Spot[] = radius > 140 ? [[-0.36, -0.2], [0.34, -0.32], [0.1, 0.36]] : [[0, -0.06]];
    for (const [side, down] of crowns) {
        const [crownX, crownY, size] = [x + side * radius, y + down * radius, Math.min(58, radius * 0.6)];
        shade(context, crownX, crownY + 4, size * 1.1, size * 1.1, 0, 0.36);
        disc(context, terrain.canopy, crownX, crownY, size);
        for (let leaf = 0; leaf < 11; leaf++) {
            const [leafX, leafY, leafSize] = [crownX + Math.cos(leaf * 2.4) * size * 0.7 * Math.sqrt(leaf / 11), crownY + Math.sin(leaf * 2.4) * size * 0.7 * Math.sqrt(leaf / 11), size * between(random, 0.24, 0.36)];
            disc(context, pick(random, [terrain.crown, terrain.frond, terrain.pine]), leafX, leafY, leafSize);
            disc(context, alpha(terrain.leaf, 0.55), leafX - leafSize * 0.3, leafY - leafSize * 0.34, leafSize * 0.5);
        }
    }
    for (let flower = 0; flower < radius / 8; flower++) {
        const angle = random() * Math.PI * 2;
        disc(context, pick(random, [terrain.bloom, terrain.sail, terrain.gold]), x + Math.cos(angle) * radius * 0.78, y + Math.sin(angle) * radius * 0.78, 4);
    }
};

const paintLong = (context: Paint, random: Random, kind: Kind, box: Rectangle) => {
    const { x, y, width, height } = box;
    const [flat, span, thick] = [width > height, Math.max(width, height), Math.min(width, height)];
    const along = (from: number, side: number, far: number, deep: number) => (flat ? [x + from, y + side, far, deep] : [x + side, y + from, deep, far]) as [number, number, number, number];
    const at = (from: number, side: number): Spot => (flat ? [x + from, y + side] : [x + side, y + from]);
    if (kind === "boat") shade(context, x + width / 2, y + height / 2, width * 0.52, height * 0.52, 0, 0.4);
    else shadeLong(context, box);
    if (kind === "reeds") {
        block(context, alpha(terrain.cascade, 0.5), x - 9, y - 9, width + 18, height + 18, 30);
        block(context, terrain.lane, x, y, width, height, 24);
        block(context, terrain.moss, x + 6, y + 6, width - 12, height - 12, 20);
        const roots = Array.from({ length: (width * height) / 210 }, () => inside(box, random, 8)).sort((one, other) => one[1] - other[1]);
        for (const [rootX, rootY] of roots) {
            const [tall, lean] = [between(random, 18, 34), between(random, -6, 6)];
            line(context, pick(random, [terrain.reed, terrain.moss, terrain.frond, terrain.crop, terrain.leaf]), between(random, 3, 5), [[rootX, rootY], [rootX + lean * 0.3, rootY - tall * 0.6], [rootX + lean, rootY - tall]]);
            if (random() < 0.2) line(context, terrain.timber, 8, [[rootX + lean, rootY - tall + 3], [rootX + lean * 1.1, rootY - tall - 10]]);
        }
    } else if (kind === "log") {
        block(context, terrain.timber, x, y, width, height, 18);
        block(context, terrain.trunk, ...along(3, 3, span - 6, thick * 0.6), 12);
        for (let bark = 0; bark < 9; bark++) {
            const from = between(random, 20, span - 60);
            line(context, alpha(pick(random, [terrain.timber, terrain.plank]), 0.8), strokes.thin, [at(from, thick * between(random, 0.2, 0.8)), at(from + 36, thick * between(random, 0.2, 0.8))]);
        }
        disc(context, terrain.thatch, ...at(13, thick / 2), flat ? 10 : thick * 0.4, flat ? thick * 0.4 : 10);
        ring(context, alpha(terrain.timber, 0.6), strokes.hair, ...at(13, thick / 2), flat ? 5 : thick * 0.2, flat ? thick * 0.2 : 5);
        for (let moss = 0; moss < 5; moss++) disc(context, alpha(terrain.leaf, 0.8), ...at(between(random, 40, span - 14), thick * between(random, 0.2, 0.5)), 12, 7);
    } else if (kind === "raft") {
        for (const barrel of [0.2, 0.8]) block(context, terrain.slate, ...along(span * barrel - 16, -5, 32, thick + 10), 8);
        for (let plank = 0; plank < 7; plank++) block(context, plank % 2 ? terrain.plank : terrain.thatch, ...along((plank * span) / 7 + 1, 0, span / 7 - 2, thick), 5);
        const cloth = pick(random, [terrain.tile, terrain.macaw, terrain.bloom, terrain.gold]);
        for (let stripe = 0; stripe < 5; stripe++) block(context, stripe % 2 ? terrain.sail : cloth, ...along(span * 0.24 + stripe * 12, thick * 0.2, 12, thick * 0.6), 2);
        ring(context, terrain.sail, 9, ...at(span * 0.82, thick * 0.4), 16);
        for (let mark = 0; mark < 4; mark++) ring(context, terrain.tile, 9, ...at(span * 0.82, thick * 0.4), 16, 16, 0);
        ring(context, terrain.sail, 4, ...at(span * 0.82, thick * 0.4), 16);
    } else if (kind === "jetty") {
        for (let plank = 0; plank < span / 18; plank++) block(context, plank % 3 ? terrain.plank : terrain.thatch, ...along(plank * 18, 0, 17, thick), 4);
        for (const side of [5, thick - 5]) for (let post = 20; post < span; post += 76) disc(context, terrain.timber, ...at(post, side), 9);
        for (const side of [5, thick - 5]) for (let post = 20; post < span; post += 76) disc(context, terrain.trunk, ...at(post - 1, side - 1), 5);
    } else {
        const hull = (grown: number): Spot[] => [[0, 0.5], [0.14, 0.1], [0.62, 0.04], [1, 0.5], [0.62, 0.96], [0.14, 0.9]].map(([from, side]) => at(span / 2 + (from - 0.5) * (span + grown), thick / 2 + (side - 0.5) * (thick + grown)));
        shape(context, pick(random, [terrain.tile, terrain.macaw, terrain.leaf, terrain.sail]), hull(0), 24);
        shape(context, terrain.trunk, hull(-18), 18);
        for (const seat of [0.28, 0.56]) block(context, terrain.thatch, ...along(span * seat, 8, 16, thick - 16), 5);
        line(context, terrain.plank, 6, [at(span * 0.3, thick * 0.3), at(span * 0.8, thick * 0.6)]);
    }
};

const paintPond = (context: Paint, plan: Plan) => {
    const random = seeded(64 + plan.pond);
    const solids = solidsOf(plan);
    const [edge, deep, ...beds] = waters[plan.tone];
    flood(context, terrain.grass);
    for (let patch = 0; patch < 50; patch++) disc(context, alpha(pick(random, [terrain.meadow, terrain.canopy, terrain.field]), 0.35), random() * boardWidth, random() * boardHeight, between(random, 40, 130), between(random, 20, 50));
    for (const [grown, tone] of [[34, terrain.moss], [22, terrain.lane], [10, edge], [-14, deep]] as const) pool(context, tone, shore(grown));
    for (const [grown, tone] of [[12, terrain.lane], [0, edge], [-14, deep]] as const) pool(context, tone, stream.map(([x, y]): Spot => [x, 710 + (y - 710) * (1 + grown / 80)]));
    for (let bed = 0; bed < 46; bed++) disc(context, alpha(pick(random, beds), 0.16), between(random, 180, 1740), between(random, 190, 930), between(random, 60, 220), between(random, 26, 80), between(random, -0.3, 0.3));
    for (let wave = 0; wave < 130; wave++) {
        const [x, y, wide] = [between(random, 150, 1770), between(random, 150, 980), between(random, 16, 54)];
        line(context, alpha(terrain.cap, between(random, 0.05, 0.14)), strokes.thin, [[x - wide, y], [x - wide / 2, y - 5], [x, y], [x + wide / 2, y + 5], [x + wide, y]]);
    }
    for (const [x, y, size, turn, flower] of pads) if (!touchesAny({ x, y }, size + 14, solids)) paintPad(context, x, y, size, turn, flower === 1);
    for (let leaf = 0; leaf < 44; leaf++) {
        const spot = { x: between(random, 200, 1720), y: between(random, 180, 940) };
        if (plan.tone === 1 || touchesAny(spot, 16, solids)) continue;
        if (plan.tone === 2 && leaf % 3 === 0) paintPad(context, spot.x, spot.y, between(random, 16, 24), random() * 6, leaf % 4 === 0);
        else if (plan.tone === 3) disc(context, alpha(pick(random, [terrain.lava, terrain.gold, terrain.tile]), 0.7), spot.x, spot.y, 9, 5, random() * 3);
    }
    for (const [x, y, size] of [[168, 470, 1.1], [1764, 420, 1.3], [700, 984, 1], [1300, 148, 0.9]]) rocks(context, x, y, size);
    for (const [seed, left, right, top, bottom, count] of [[1, 130, 560, 108, 128, 46], [2, 1180, 1790, 108, 128, 60], [3, 96, 130, 420, 520, 18], [4, 92, 126, 680, 960, 40], [5, 1788, 1826, 180, 520, 46], [6, 1790, 1822, 860, 990, 20]]) paintReeds(context, seed, left, right, top, bottom, count);
    for (const solid of solids) {
        if (solid.radius == null) paintLong(context, random, solid.kind, solid);
        else paintRound(context, random, solid, solid.radius);
    }
    paintBridge(context);
    paintMill(context);
    paintBoat(context, 1806, 936);
    for (const [x, y, size] of [[48, 496, 1.2], [26, 660, 1.5], [60, 820, 1.1], [30, 990, 1.5], [1880, 210, 1.5], [1866, 366, 1.1], [1896, 520, 1.3], [1886, 960, 1.4]]) oak(context, x, y, size);
    for (let blade = 0; blade < 130; blade++) tuft(context, alpha(pick(random, [terrain.leaf, terrain.tuft, terrain.crop]), 0.7), between(random, 0, boardWidth), random() < 0.5 ? between(random, 40, 104) : between(random, 1020, 1076), between(random, 0.6, 1.1));
    for (let flower = 0; flower < 90; flower++) disc(context, pick(random, [terrain.sail, terrain.gold, terrain.bloom]), between(random, 0, boardWidth), random() < 0.5 ? between(random, 60, 100) : between(random, 1024, 1074), between(random, 2.4, 4));
    for (const [seed, left, right, count] of [[7, 120, 620, 44], [8, 780, 1060, 26], [9, 1200, 1640, 40]]) paintReeds(context, seed, left, right, 1018, 1034, count);
    flood(context, fadeDown(context, 0, boardHeight, alpha(colours.warning, 0.16), alpha(colours.warning, 0.03), alpha(terrain.water, 0.2)));
    for (const [to, wide] of [[[560, 1010], 260], [[1060, 1060], 220], [[1480, 1040], 160]] as const) beam(context, colours.warning, 0.2, [1500, -60], to, 60, wide);
    vignette(context, 0.3);
};

const nestFits = 9;
const seatOf = ({ x, y }: Point, home: number): Point & { angle: number } => {
    const angle = ((home % nestFits) * Math.PI * 2) / nestFits + 0.4;
    return { x: x + Math.cos(angle) * 38, y: y + Math.sin(angle) * 38, angle: (home % nestFits) * 2.1 };
};
const drawHomes = (context: Paint, slot: number, nest: Point, count: number) => {
    drawMarker(context, slot, nest.x, nest.y, markers.card * 1.3, alphas.soft);
    for (let home = 0; home < count; home++) {
        const { x, y, angle } = seatOf(nest, home);
        drawDuckling(context, x, y, angle, home * 13, 0.8);
    }
};

const paintNest = (context: Paint, slot: number, { x, y }: Point, count: number) => {
    const { colour } = lookOf(slot);
    const random = seeded(slot + 5);
    disc(context, terrain.timber, x, y, nestRadius);
    disc(context, terrain.lane, x, y, nestRadius - 18);
    for (let twig = 0; twig < 110; twig++) {
        const [angle, far, wide] = [random() * Math.PI * 2, nestRadius - between(random, 5, 19), between(random, 0.16, 0.34)];
        const at = (turn: number, out: number): Spot => [x + Math.cos(angle + turn) * (far + out), y + Math.sin(angle + turn) * (far + out)];
        line(context, pick(random, [terrain.trunk, terrain.plank, terrain.thatch, terrain.timber]), between(random, 2.5, 4.5), [at(-wide, between(random, -4, 4)), at(0, 2), at(wide, between(random, -4, 4))]);
    }
    for (let straw = 0; straw < 40; straw++) {
        const [angle, far, lean] = [random() * Math.PI * 2, Math.sqrt(random()) * 44, random() * Math.PI];
        const [strawX, strawY] = [x + Math.cos(angle) * far, y + Math.sin(angle) * far];
        line(context, alpha(terrain.crop, 0.7), strokes.hair, [[strawX - Math.cos(lean) * 8, strawY - Math.sin(lean) * 8], [strawX + Math.cos(lean) * 8, strawY + Math.sin(lean) * 8]]);
    }
    drawZone(context, x, y, nestRadius - strokes.bold / 2, colour, alpha(colour, 0.12));
    drawHomes(context, slot, { x, y }, count);
};

const drawWheel = (context: Paint, now: number) => {
    const { x, y, radius } = wheel;
    for (const late of [0, 0.5]) {
        const share = (now / 1100 + late) % 1;
        ring(context, alpha(terrain.cap, 0.4 * (1 - share)), strokes.thin, x + 14, y + radius - 4, 22 + share * 44, 9 + share * 16);
    }
    shade(context, x + 4, y + 6, radius);
    for (const [grown, width] of [[0, 9], [-24, 6]]) ring(context, terrain.trunk, width, x, y, radius + grown);
    for (let arm = 0; arm < 10; arm++) {
        const turn = now / 1500 + (arm * Math.PI) / 5;
        const at = (far: number, side = 0): Spot => [x + Math.cos(turn) * far - Math.sin(turn) * side, y + Math.sin(turn) * far + Math.cos(turn) * side];
        line(context, terrain.plank, 5, [at(8), at(radius - 4)]);
        line(context, terrain.thatch, 8, [at(radius + 2, -11), at(radius + 2, 11)]);
    }
    disc(context, domed(context, terrain.plank, x, y, 12), x, y, 12);
};

const drawWater = (context: Paint, solids: readonly Solid[], now: number) => {
    for (let rise = 0; rise < 7; rise++) {
        const pass = now / 3400 + rise * 0.43;
        const random = seeded(Math.floor(pass) * 31 + rise);
        const [x, y, share] = [between(random, 440, 1480), between(random, 270, 860), pass % 1];
        if (touchesAny({ x, y }, 66, solids)) continue;
        for (const late of [0, 0.22]) if (share > late) ring(context, alpha("#ffffff", 0.2 * (1 - share)), strokes.hair, x, y, (share - late) * 64, (share - late) * 44);
    }
};

const flies: [x: number, y: number, tone: string][] = [[330, 220, terrain.macaw], [1640, 230, terrain.leaf], [1540, 900, terrain.macaw], [310, 880, terrain.bloom]];
const drawFlies = (context: Paint, now: number) => {
    for (const [index, [homeX, homeY, tone]] of flies.entries()) {
        const at = (time: number): Spot => [homeX + Math.sin(time * 0.9) * 84 + Math.sin(time * 2.3) * 26, homeY + Math.sin(time * 1.4) * 40 + Math.cos(time * 2.9) * 10];
        const time = now / 1300 + index * 2.6;
        const [[x, y], [aheadX, aheadY]] = [at(time), at(time + 0.02)];
        const angle = Math.atan2(aheadY - y, aheadX - x);
        const from = (forth: number, side: number): Spot => [x + Math.cos(angle) * forth - Math.sin(angle) * side, y + Math.sin(angle) * forth + Math.cos(angle) * side];
        shade(context, x + 18, y + 25, 15, 6, 0, 0.36);
        for (const forth of [4, -3]) for (const side of [-1, 1]) disc(context, alpha("#ffffff", 0.5), ...from(forth, side * 10), 3.2 + Math.abs(Math.sin(now / 34 + index)) * 1.2, 11, angle + side * forth * 0.06);
        line(context, tone, 4.5, [from(8, 0), from(-20, 0)]);
        disc(context, tone, ...from(10, 0), 4.5);
    }
};

interface Kid extends Point {
    since: number;
    fromX: number;
    fromY: number;
}

const joinFor = 320;
const hopFor = 420;
const kids = new Map<string, Kid>();
const slides = new Map<string, Point>();
let hops: (Point & { slot: number; to: Point & { angle: number }; at: number; pays: number })[] = [];
let strays: (Point & { at: number })[] = [];

const partKids = (view: DuckLineView, slot: number, now: number) => {
    const home = view.homes.findLast((each) => each.slot === slot && now < each.at + popFor);
    const pays = home && home.pays >= doubleFrom * 2 ? 2 : 1;
    for (let place = view.lines[slot] ?? 0; kids.has(`${slot} ${place}`); place++) {
        const { x, y } = kids.get(`${slot} ${place}`)!;
        if (home) hops.push({ x, y, slot, to: seatOf(view.starts[slot], view.points[slot] - home.pays + place * pays), at: now + place * 45, pays });
        else strays.push({ x, y, at: now });
        kids.delete(`${slot} ${place}`);
    }
    strays = strays.filter((stray) => Math.abs(now - stray.at) < fadeFor);
};

const goneOf = (wakes: Wakes, slot: number): number => wakes.get(slot)?.at(-1)?.gone ?? 0;
const drawLine = (context: Paint, view: DuckLineView, wakes: Wakes, slot: number, head: Point, now: number) => {
    const spots = lineOf(wakes, slot, view.lines[slot] ?? 0);
    for (let place = spots.length - 1; place >= 0; place--) {
        const [key, spot] = [`${slot} ${place}`, spots[place]];
        const kid = kids.get(key) ?? { ...spot, since: now, fromX: head.x - spot.x, fromY: head.y - spot.y };
        const left = 1 - ease((now - kid.since) / joinFor);
        kids.set(key, Object.assign(kid, { x: spot.x + kid.fromX * left, y: spot.y + kid.fromY * left }));
        const angle = headingAt(wakes, slot, behind(place));
        drawFoam(context, lookOf(slot).colour, [0.4, 0.4], kid.x, kid.y, angle, 27, 23);
        drawDuckling(context, kid.x, kid.y - Math.sin(left * Math.PI) * 16, angle, goneOf(wakes, slot) - behind(place));
    }
};

const drawHops = (context: Paint, now: number) => {
    hops = hops.filter((hop) => Math.abs(now - hop.at) < hopFor * 3 && now < hop.at + hopFor);
    for (const { x, y, to, at } of hops) {
        const [share, flown] = [ease((now - at) / hopFor), Math.atan2(to.y - y, to.x - x)];
        const turn = Math.atan2(Math.sin(to.angle - flown), Math.cos(to.angle - flown)) * clamp(share * 2 - 1, 0, 1);
        drawDuckling(context, x + (to.x - x) * share, y + (to.y - y) * share - Math.sin(share * Math.PI) * 46, flown + turn, now / 5, 1.15 - share * 0.35);
    }
};

const slideOf = (duckling: Duckling): Point => {
    const key = `${duckling.x} ${duckling.y} ${duckling.born}`;
    const from = slides.get(key) ?? strays.reduce<Point>((best, stray) => (apart(stray, duckling) < (best === duckling ? spacing * 3 : apart(best, duckling)) ? stray : best), duckling);
    if (slides.size > most * 8) slides.clear();
    slides.set(key, from);
    return from;
};

const drawLight = (context: Paint, duckling: Duckling, now: number) => {
    const age = now - duckling.born;
    const { x, y } = paddledAt(duckling, now);
    context.globalAlpha = 0.7 * (duckling.cut === undefined ? ease(age / fadeFor) : clamp((age + lead) / popFor, 0, 1));
    lure(context, x, y, 28, now);
    context.globalAlpha = 1;
    return Math.sin(now / 320 + duckling.x) * 3 - 3;
};

const drawLoose = (context: Paint, duckling: Duckling, bob: number, now: number) => {
    const age = now - duckling.born;
    if (age < 0 && duckling.cut === undefined) return;
    const { x, y, angle } = paddledAt(duckling, now);
    const loosed = duckling.cut === undefined ? 1 : clamp((age + lead) / popFor, 0, 1);
    const slide = loosed < 1 ? slideOf(duckling) : duckling;
    context.globalAlpha = duckling.cut === undefined ? ease(age / fadeFor) : 1;
    drawDuckling(context, x + (slide.x - duckling.x) * (1 - ease(loosed)), y + (slide.y - duckling.y) * (1 - ease(loosed)) - Math.sin(loosed * Math.PI) * 20 + bob, angle, now / 20);
    context.globalAlpha = 1;
};

export default {
    id: "duckLine",
    title: "Duck Line",
    rules: ["Lead ducklings to your nest", "A line of 5 pays double", "Cut a rival's line"],
    blurb: "Lead a long line of ducklings home",
    track: "shanty",
    mouse: "run",
    air: "petals",
    twists: "all",
    golden: "points",
    level: true,

    start: (slots, random, goAt): DuckLineGame => {
        const plan = { pond: Math.floor(random() * ponds.length), turn: Math.floor(random() * 4), tone: Math.floor(random() * tones) };
        const game: DuckLineGame = { ...plan, slots, random, endsAt: goAt + length, starts: nestsOf(shuffle(random, slots), plan), ducklings: {}, nextId: 0, turnOf: Math.floor(random() * slots.length), nextAt: goAt, lines: zeros(slots), wakes: new Map(), points: zeros(slots), longest: zeros(slots), homes: [], knocked: {}, pauses: {} };
        for (let duckling = 0; duckling < looseAtLeast + slots.length; duckling++) spawn(game, [], goAt);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        const seen = now - mostBehind(lags, game.slots, judgeMost);
        const present = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        follow(game.wakes, positions, wakeKept);
        for (const slot of Object.keys(game.lines).map(Number)) if (game.lines[slot] && !present.includes(slot)) loosen(game, slot, 0, now);
        for (const { victim } of bump(present, positions, game.pauses, now, effects)) game.knocked[victim] = now + shoveStun;
        for (const by of present) {
            for (const victim of present) {
                const cut = by === victim ? -1 : lineOf(game.wakes, victim, game.lines[victim]).findIndex((spot) => apart(contactOf(positions[by]!, spot), spot) < reach);
                if (cut < 0) continue;
                loosen(game, victim, cut, now);
                effects.push({ kind: "sound", name: "cut", slot: by }, { kind: "sound", name: "drop", slot: victim });
            }
        }
        for (const [id, duckling] of Object.entries(game.ducklings)) {
            if (seen < duckling.born) continue;
            const free = present.filter((slot) => slot !== duckling.cut || seen >= duckling.born + shyFor);
            const taker = nearestTo(paddledAt(duckling, seen), free, positions, reach);
            if (taker === null) continue;
            delete game.ducklings[Number(id)];
            game.lines[taker] += 1;
            effects.push({ kind: "sound", name: "coin", slot: taker });
        }
        for (const slot of present) {
            const count = game.lines[slot];
            if (!count || apart(positions[slot]!, game.starts[slot]) > nestRadius) continue;
            game.lines[slot] = 0;
            game.points[slot] += worth(count);
            game.longest[slot] = Math.max(game.longest[slot], count);
            game.homes.push({ slot, pays: worth(count), at: Math.round(now) });
            effects.push({ kind: "sound", name: "bank" });
            if (count >= doubleFrom) effects.push({ kind: "sound", name: "perfect", slot });
        }
        game.homes = game.homes.filter((home) => now < home.at + popFor);
        if (now < game.nextAt) return;
        game.nextAt = now + spawnEvery(present.length);
        const loose = Object.keys(game.ducklings).length;
        const led = present.reduce((sum, slot) => sum + game.lines[slot], 0);
        if (loose < looseAtLeast + present.length && loose + led < most && now + lead < game.endsAt) spawn(game, present.map((slot) => positions[slot]!), now + lead);
    },

    view: (game) => ({ pond: game.pond, turn: game.turn, tone: game.tone, endsAt: game.endsAt, starts: game.starts, ducklings: game.ducklings, lines: game.lines, points: game.points, homes: game.homes }),

    marks: knockedMarks,

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls: [...banks, ...solidsOf(view)] }),

    bot: (view, page) => nowAndThen(page, () => {
        const { slot, now, at, positions, luck, noticed } = page;
        const wakes = (noticed?.get("wakes") ?? new Map()) as Wakes;
        noticed?.set("wakes", wakes);
        follow(wakes, positions, behind(6));
        const [nest, led, beat] = [view.starts[slot], view.lines[slot] ?? 0, Math.floor(now / 900)];
        const roundTo = (target: Point, dash?: boolean) => ({ ...wayRound(at, target, solidsOf(view), banks), dash });
        if (luck(`rest ${beat}`) < 0.08) return null;
        const wanted = 2 + Math.floor(luck(`want ${view.points[slot]} ${Math.floor(now / 8000)}`) * 6);
        const hurry = view.endsAt - now < (apart(at, nest) / 900) * 1000 + 1500;
        if (led >= wanted || (led && (hurry || apart(at, nest) < 150))) return roundTo(nest);
        const rival = nearestTo(at, Object.keys(view.lines).map(Number).filter((other) => other !== slot && view.lines[other] >= 3), positions, 420);
        if (rival !== null && luck(`cut ${beat} ${rival}`) < 0.55) {
            const spot = spotBack(wakes, rival, behind(Math.floor(luck(`where ${beat}`) * Math.min(view.lines[rival], 4))));
            if (spot) return roundTo(spot, apart(spot, at) < 220 && luck(`dash ${beat}`) < 0.5);
        }
        const near = Object.entries(view.ducklings)
            .filter(([id, duckling]) => now > duckling.born + 200 + luck(`late ${id}`) * 400 && duckling.cut !== slot && luck(`skip ${beat} ${id}`) > 0.12)
            .map(([, duckling]) => paddledAt(duckling, now))
            .sort((one, other) => apart(one, at) - apart(other, at))[0];
        return near ? roundTo({ x: near.x + (luck(`aim ${beat}`) - 0.5) * 24, y: near.y }) : led ? roundTo(nest) : null;
    }),

    draw: (context, view, page) => {
        const { now } = page;
        for (const key of Object.keys(view.starts)) partKids(view, Number(key), now);
        const nests = Object.entries(view.starts).map(([key, nest]) => ({ slot: Number(key), nest, home: Math.min(nestFits, hops.reduce((left, hop) => left - (hop.slot === Number(key) && now < hop.at + hopFor ? hop.pays : 0), view.points[Number(key)] ?? 0)) }));
        const key = `${view.pond} ${view.turn} ${view.tone}`;
        const isToy = drawPond(context, { key, tone: view.tone, solids: solidsOf(view), shore: shoreline, pads }, now, now - view.endsAt + length);
        if (!isToy) drawLayer(context, "duckLine", key, (layer) => paintPond(layer, view));
        drawWater(context, solidsOf(view), now);
        if (!isToy) drawWheel(context, now);
        if (isToy && nests.every(({ slot, nest }) => drawNest(context, lookOf(slot).colour, nest))) for (const { slot, nest, home } of nests) drawHomes(context, slot, nest, home);
        else drawLayer(context, "duckLineNests", JSON.stringify(nests.map(({ slot, nest, home }) => [nest, home, lookOf(slot)])), (layer) => {
            for (const { slot, nest, home } of nests) paintNest(layer, slot, nest, home);
        }, 1.2);
        for (const { slot, nest } of nests) {
            const led = view.lines[slot] ?? 0;
            const light = glideOf(`duck nest ${slot}`, led > 0, now);
            const gold = glideOf(`duck gold ${slot}`, led >= doubleFrom, now);
            if (!light) continue;
            for (const [share, tone] of [[1 - gold, lookOf(slot).colour], [gold, colours.warning]] as const) {
                if (!share) continue;
                context.globalAlpha = share * light * (0.6 + 0.35 * Math.sin(now / 170));
                drawGlow(context, nest.x, nest.y, nestRadius * 1.7, tone);
            }
            context.globalAlpha = 1;
        }
        const wakes = followSeen(view.endsAt, page.positions, wakeKept);
        const runners = yoursLast(page.positions, page.you).flatMap(([key, spot]) => (spot && view.starts[Number(key)] ? [{ slot: Number(key), spot }] : []));
        const loose = Object.values(view.ducklings);
        const bobs = loose.map((duckling) => drawLight(context, duckling, now));
        loose.forEach((duckling, place) => drawLoose(context, duckling, bobs[place], now));
        for (const { slot, spot } of runners) drawLine(context, view, wakes, slot, spot, now);
        for (const { slot, spot } of runners) {
            drawMother(context, spot.x, spot.y, headingAt(wakes, slot, 0), goneOf(wakes, slot), now);
            context.globalAlpha = ease(glideOf(`duck gold ${slot}`, (view.lines[slot] ?? 0) >= doubleFrom, now));
            if (context.globalAlpha) drawPlate(context, "x2", spot.x, spot.y - 60, undefined, colours.warningTonal);
            context.globalAlpha = 1;
        }
        drawHops(context, now);
        if (!isToy) drawFlies(context, now);
        for (const { slot, pays, at } of view.homes) {
            const { x, y } = view.starts[slot];
            drawBurst(context, x, y, nestRadius * 1.6, lookOf(slot).colour, (now - at) / popFor);
            drawPop(context, `+${pays}`, x, y - nestRadius, now - at, lookOf(slot).colour);
        }
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Mother Goose",
        lines: ["Left right left right all the way home", "A very long family outing"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] >= 3).map((slot) => ({ slot, value: game.longest[slot], text: countText(game.longest[slot], "Duckling") })),
    }),
} satisfies MiniGame<DuckLineGame, DuckLineView>;

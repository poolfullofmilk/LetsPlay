import { type BySlot, type DrawPage, type MiniGame, type MiniGameState, type Point, type Random, isClick, pointing } from "../Contract.ts";
import { apart, clamp } from "../Geometry.ts";
import { drawMarker, drawMarkers, lookOf, playerColours } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { type Paint, type Spot, block, bush, church, cloud, disc, flood, house, line, luckAt, oak, palm, pine, ring, shade, shape, smoke, tuft, vignette, wash } from "../Scenery.ts";
import { alpha, belowRound, boardWidth, colours, countText, domed, drawFinds, drawGlow, drawLayer, drawPlate, drawPop, drawProgressRing, ease, fadeFor, hudHeight, pointerSize, sizes, strokes, terrain, toldAhead } from "../Theme.ts";
import { drawBurst, glintAt } from "../Toon.ts";
import { answerFor, answerSlack, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { hasToys } from "../Toy/Toys.ts";
import { ballToy, batherToy, duckToy, fishToy, flamingoToy, floatToy, lilyToy, outriggerToy, pools as places, readyBalls, sailsToy } from "../Toy/Places/KeepyUppy.ts";
import { drawBank, drawPlume, steam } from "../Toy/Smoke.ts";
import { drawSplash as drawWaterSplash } from "../Toy/Splash.ts";

interface Throw {
    side: number;
    speed: number;
    high: number;
}

export interface Ball extends Point {
    make: Make;
    first: boolean;
    speedX: number;
    speedY: number;
    gravity: number;
    at: number;
    lands: number;
    thrown: number;
    fell: { x: number; at: number } | null;
}

export interface Court {
    balls: Ball[];
    heard: number;
}

export interface KeepyUppyGame extends MiniGameState {
    endsAt: number;
    pool: number;
    throws: Throw[][];
    courts: { [slot: number]: Court };
    told: number;
    points: BySlot;
    streaks: BySlot;
    longest: BySlot;
}

interface KeepyUppyView {
    endsAt: number;
    pool: number;
    up: BySlot;
    points: BySlot;
}

export const length = 60000;
export const joinAt = [0, 7000, 18000, 31000, 45000];
export const goneFor = 2500;
export const streakLeast = 8;

export const water = 878;
const [slowest, quickest] = [720, 1080];
const leastRise = 300;
const sideways = 460;
const carried = 0.35;
const mostSideways = 640;

export const makes = {
    beach: { name: "Beach Ball", radius: 58, reach: 74, weight: 1, top: 190, from: 330, sideways: 1 },
    heavy: { name: "Heavy Ball", radius: 56, reach: 74, weight: 1.4, top: 430, from: 540, sideways: 0.45 },
    balloon: { name: "Balloon", radius: 70, reach: 84, weight: 0.4, top: 270, from: 400, sideways: 0.6 },
    tennis: { name: "Tennis Ball", radius: 36, reach: 62, weight: 1.15, top: 170, from: 330, sideways: 1.5 },
    rugby: { name: "Rugby Ball", radius: 56, reach: 74, weight: 1, top: 220, from: 350, sideways: 1 },
    frisbee: { name: "Frisbee", radius: 62, reach: 78, weight: 0.55, top: 400, from: 510, sideways: 1.7 },
    moon: { name: "Moon Ball", radius: 52, reach: 70, weight: 1, top: -420, from: 330, sideways: 0.8 },
    twin: { name: "Twins", radius: 42, reach: 70, weight: 1, top: 210, from: 340, sideways: 0.9 },
};
export type Make = keyof typeof makes;
const apartBy = 300;

const gravityAt = (endsAt: number, at: number): number => Math.round(slowest + (quickest - slowest) * clamp(1 - (endsAt - at) / length, 0, 1));

const fallsTo = (low: number, { y, speedY, gravity, at }: Pick<Ball, "y" | "speedY" | "gravity" | "at">): number => Math.round(at + ((-speedY + Math.sqrt(Math.max(0, speedY * speedY + 2 * gravity * (low - y)))) / gravity) * 1000);

export const placeOf = ({ make, x, y, speedX, speedY, gravity, at }: Ball, time: number): Point & { speedX: number; speedY: number } => {
    const { radius } = makes[make];
    const seconds = (time - at) / 1000;
    const [left, span] = [x + speedX * seconds - radius, boardWidth - radius * 2];
    const turned = ((left % (span * 2)) + span * 2) % (span * 2);
    const entering = (left < 0 && speedX > 0) || (left > span && speedX < 0 && x > boardWidth);
    const back = !entering && turned > span;
    return { x: radius + (entering ? left : back ? span * 2 - turned : turned), y: y + speedY * seconds + (gravity * seconds * seconds) / 2, speedX: back ? -speedX : speedX, speedY: speedY + gravity * seconds };
};

export const isUp = (ball: Ball, at: number): boolean => at >= ball.at && at < ball.lands;

const isReady = ({ make }: Pick<Ball, "make">, { y, speedY }: Pick<Ball, "y" | "speedY">): boolean => speedY > 0 && y > makes[make].from;

const thrownIn = (make: Make, throws: readonly Throw[], thrown: number, endsAt: number, at: number, fell: Ball["fell"]): Ball => {
    const { side, speed, high } = throws[thrown % throws.length];
    const { radius, weight } = makes[make];
    const gravity = Math.round(gravityAt(endsAt, at) * weight);
    const speedY = -Math.round(Math.sqrt(2 * gravity * 260));
    const flight = { x: side < 0 ? -radius : boardWidth + radius, y: high, speedX: -side * speed, speedY, gravity, at };
    return { ...flight, make, first: !thrown, lands: fallsTo(water, flight), thrown: thrown + 1, fell };
};

export const joinedTo = (balls: readonly Ball[], index: number): number => balls.findIndex((ball, other) => other !== index && ball.make === "twin" && balls[index].make === "twin" && ball.at === balls[index].at && ball.x === balls[index].x && ball.speedX === balls[index].speedX);

const oddOf = (make: Make, at: number): number => (make === "rugby" ? (((at * 7919) % 1000) / 1000 - 0.5) * 1000 : 0);

export const kicked = (court: Court, endsAt: number, spot: Point, at: number): { court: Court; hit: number } => {
    const hit = court.balls.reduce((best, ball, index) => {
        if (!isUp(ball, at)) return best;
        const place = placeOf(ball, at);
        return !isReady(ball, place) || apart(place, spot) > makes[ball.make].reach || (best >= 0 && apart(placeOf(court.balls[best], at), spot) <= apart(place, spot)) ? best : index;
    }, -1);
    if (hit < 0) return { court: { ...court, heard: at }, hit };
    const ball = court.balls[hit];
    const { radius, weight, top, sideways: across } = makes[ball.make];
    const twin = joinedTo(court.balls, hit);
    const place = placeOf(ball, at);
    const gravity = Math.round(gravityAt(endsAt, at) * weight);
    const speedY = -Math.round(Math.sqrt(2 * gravity * Math.max(leastRise, place.y - top)));
    const sent = ((place.x - spot.x) / radius) * sideways * across + place.speedX * carried + oddOf(ball.make, at);
    const flown = (aside: number): Ball => {
        const flight = { x: Math.round(clamp(place.x, radius, boardWidth - radius)), y: Math.round(place.y), speedX: Math.round(clamp(sent + aside, -mostSideways, mostSideways)) || 0, speedY, gravity, at };
        return { ...flight, make: ball.make, first: false, lands: fallsTo(water, flight), thrown: ball.thrown, fell: null };
    };
    return { court: { balls: court.balls.map((other, index) => (index === hit ? flown(twin < 0 ? 0 : -apartBy) : index === twin ? flown(apartBy) : other)), heard: at }, hit };
};

const ballsOf = (random: Random): Make[] => ["beach", ...shuffle(random, (Object.keys(makes) as Make[]).filter((make) => make !== "beach")).slice(0, joinAt.length - 1)];

const throwsOf = (random: Random): Throw[][] => joinAt.map((_, ball) => Array.from({ length: 24 }, (_, time) => ({ side: (ball + time) % 2 ? 1 : -1, speed: Math.round(between(random, 300, 480)), high: Math.round(between(random, 420, 560)) })));

const leaderOf = (points: BySlot, slots: readonly number[]): number => slots.toSorted((one, other) => points[other] - points[one] || one - other)[0];

const isCourt = (value: unknown): value is Court => typeof value === "object" && value !== null && "balls" in value && Array.isArray(value.balls) && "heard" in value && typeof value.heard === "number";

interface Tap extends Point {
    at: number;
}
let taps: { key: string; last: number; list: Tap[] } = { key: "", last: 0, list: [] };
export const courtOn = (view: Pick<KeepyUppyView, "endsAt">, { you, secret, clickedAt, pointer, now }: Pick<DrawPage, "you" | "secret" | "clickedAt" | "pointer" | "now">): Court | null => {
    if (!isCourt(secret)) return null;
    const key = `${you} ${view.endsAt}`;
    if (taps.key !== key) taps = { key, last: 0, list: [] };
    if (pointer && clickedAt !== undefined && clickedAt !== taps.last) {
        taps.last = clickedAt;
        if (clickedAt < view.endsAt) taps.list.push({ x: pointer.x, y: pointer.y, at: Math.round(clickedAt) });
    }
    taps.list = taps.list.filter((tap) => tap.at > secret.heard + answerSlack && now - tap.at < answerFor);
    return taps.list.reduce((court, tap) => kicked(court, view.endsAt, tap, tap.at).court, secret);
};

const secondTry = 260;

const pool = 690;

const parasol = (context: Paint, x: number, foot: number, size: number, cloth: string) => {
    shade(context, x, foot, 60 * size, 12 * size);
    line(context, terrain.sail, 7 * size, [[x, foot], [x + 6 * size, foot - 150 * size]]);
    const [top, left] = [foot - 176 * size, x + 6 * size];
    for (let panel = 0; panel < 6; panel++) {
        const [from, to] = [(panel / 3 - 1) * 84 * size, ((panel + 1) / 3 - 1) * 84 * size];
        context.fillStyle = panel % 2 ? terrain.sail : cloth;
        context.beginPath();
        context.moveTo(left, top);
        context.quadraticCurveTo(left + from * 0.8, top + 14 * size, left + from, top + 58 * size);
        context.quadraticCurveTo(left + (from + to) / 2, top + 72 * size, left + to, top + 58 * size);
        context.quadraticCurveTo(left + to * 0.8, top + 14 * size, left, top);
        context.fill();
    }
    disc(context, terrain.sail, left, top - 3 * size, 6 * size);
};

const lounger = (context: Paint, x: number, foot: number, side: number, cloth: string) => {
    const at = (across: number, up: number): Spot => [x + across * side, foot - up];
    shade(context, x, foot, 74, 10);
    for (const leg of [-50, 34]) line(context, terrain.drift, 6, [at(leg, 0), at(leg + 4, 24)]);
    line(context, terrain.sail, 13, [at(-66, 27), at(26, 27)]);
    line(context, terrain.sail, 13, [at(26, 27), at(70, 66)]);
    line(context, cloth, 8, [at(-62, 33), at(26, 33), at(26, 33)]);
    line(context, cloth, 8, [at(26, 33), at(68, 70)]);
};

const hut = (context: Paint, x: number, foot: number, cloth: string) => {
    shade(context, x + 38, foot, 54, 9);
    for (let plank = 0; plank < 6; plank++) block(context, plank % 2 ? terrain.sail : cloth, x + plank * 13, foot - 104, 13.5, 104, 0);
    shape(context, terrain.tile, [[x - 12, foot - 100], [x + 39, foot - 146], [x + 90, foot - 100]], 8);
    block(context, terrain.timber, x + 22, foot - 74, 34, 74, 8);
    disc(context, terrain.gold, x + 49, foot - 36, 3);
};

const paintKiosk = (context: Paint, x: number, foot: number) => {
    shade(context, x + 110, foot, 140, 13);
    block(context, terrain.plaster, x, foot - 150, 220, 150, 10);
    block(context, terrain.shade, x + 18, foot - 118, 184, 62, 10);
    block(context, terrain.plank, x + 8, foot - 58, 204, 13, 6);
    for (const [along, colour] of [[46, terrain.bloom], [86, terrain.sail], [126, terrain.gold], [166, terrain.leaf]] as const) {
        shape(context, terrain.plank, [[x + along - 8, foot - 82], [x + along + 8, foot - 82], [x + along, foot - 60]], 3);
        disc(context, colour, x + along, foot - 90, 10);
    }
    for (let stripe = 0; stripe < 10; stripe++) {
        block(context, stripe % 2 ? terrain.sail : terrain.macaw, x - 10 + stripe * 24, foot - 168, 24.5, 34, 0);
        disc(context, stripe % 2 ? terrain.sail : terrain.macaw, x + 2 + stripe * 24, foot - 134, 12.2, 9);
    }
    shape(context, terrain.plank, [[x + 196, foot - 202], [x + 226, foot - 202], [x + 211, foot - 156]], 5);
    for (const [across, up, colour] of [[-9, 208, terrain.bloom], [9, 208, terrain.sail], [0, 226, terrain.gold]] as const) disc(context, domed(context, colour, x + 211 + across, foot - up, 16), x + 211 + across, foot - up, 16);
};

const paintTower = (context: Paint) => {
    shade(context, 100, 684, 110, 14);
    for (const [from, to] of [[40, 52], [150, 140]]) {
        line(context, terrain.drift, 14, [[from, 682], [to, 380]]);
        line(context, terrain.cap, 5, [[from - 3, 680], [to - 3, 380]]);
    }
    for (let rung = 0; rung < 8; rung++) line(context, terrain.drift, 7, [[43 + rung * 1.2, 656 - rung * 34], [148 - rung, 656 - rung * 34]]);
    block(context, terrain.slate, 22, 362, 150, 24, 10);
    block(context, terrain.macaw, 100, 348, 236, 18, 9);
    block(context, terrain.sail, 106, 349, 224, 6, 3);
    for (const x of [34, 92]) line(context, terrain.cap, 8, [[x, 362], [x, 290]]);
    line(context, terrain.cap, 8, [[34, 290], [92, 290], [128, 294]]);
};

const chute = [[terrain.tile, 64], [terrain.lava, 52], [terrain.cascade, 30], [terrain.cap, 8]] as const;
const slideWay: Spot[] = [[1846, 300], [1640, 330], [1640, 470], [1800, 520], [1870, 620], [1730, 660], [1640, 720], [1630, 790]];
const paintSlide = (context: Paint) => {
    shade(context, 1826, 684, 110, 14);
    for (const x of [1770, 1880]) line(context, terrain.drift, 13, [[x, 682], [x, 300]]);
    for (let rung = 0; rung < 10; rung++) line(context, terrain.drift, 6, [[1770, 662 - rung * 36], [1880, 662 - rung * 36]]);
    block(context, terrain.slate, 1746, 290, 160, 24, 10);
    line(context, terrain.drift, 10, [[1690, 682], [1690, 520]]);
    for (const [colour, width] of chute) line(context, colour, width, slideWay);
    for (const [colour, width] of chute) line(context, colour, width, slideWay.slice(-4));
    shape(context, terrain.tile, [[1752, 296], [1826, 226], [1900, 296]], 12);
};

const paintLido = (context: Paint) => {
    const random = seeded(29);
    flood(context, terrain.meadow);
    wash(context, ["#3a78a6", "#5b98bd", "#8fb9c9", "#c3cdb6"], 0, 0, boardWidth, 560);
    disc(context, "#d9b25a", 1404, 214, 60);
    for (const [x, y, size, strength] of [[330, 250, 1.3, 0.5], [820, 190, 0.8, 0.4], [1120, 330, 1, 0.35], [1560, 150, 0.9, 0.4]]) cloud(context, alpha("#ffffff", strength), x, y, size);
    hillsOn(context, [["#7fa39b", 470, 54, 0.8], ["#5f8a64", 520, 34, 2.6]]);
    for (const [x, y, size, wall, roof] of [[430, 548, 1.5, terrain.plaster, terrain.tile], [520, 556, 1.2, terrain.sail, terrain.slate], [1010, 540, 1.3, terrain.sail, terrain.tile], [1096, 552, 1.6, terrain.plaster, terrain.thatch], [1330, 548, 1.4, terrain.plaster, terrain.tile]] as const) house(context, x, y, size, wall, roof);
    for (const [x, y, size] of [[340, 562, 1.5], [610, 560, 1.3], [760, 556, 1.6], [930, 566, 1.2], [1210, 562, 1.5], [1440, 562, 1.7], [1560, 560, 1.4]]) oak(context, x, y, size);
    for (let x = -10; x < boardWidth + 40; x += 40) {
        block(context, terrain.crown, x - 30, 528, 62, 60, 24);
        disc(context, terrain.frond, x, 534, 27, 16);
        if (random() < 0.4) disc(context, pick(random, [terrain.bloom, terrain.sail]), x + between(random, -18, 18), between(random, 536, 570), 5);
    }
    wash(context, ["#b5926a", "#a5835f"], 0, 574, boardWidth, 130);
    for (let row = 0; row < 4; row++) for (let x = (row % 2) * -40; x < boardWidth; x += 82 + row * 6) block(context, alpha(random() < 0.5 ? terrain.sail : terrain.timber, 0.12), x + 2, 576 + row * 30, 78 + row * 6, 27, 7);
    for (const [x, cloth] of [[210, terrain.macaw], [296, terrain.gold], [382, terrain.leaf]] as const) hut(context, x, 622, cloth);
    paintKiosk(context, 1290, 626);
    for (const [x, foot, size, cloth] of [[620, 660, 1, terrain.tile], [905, 646, 0.85, terrain.gold], [1170, 664, 1.05, terrain.macaw]] as const) parasol(context, x, foot, size, cloth);
    for (const [x, foot, side, cloth] of [[700, 668, 1, terrain.macaw], [530, 666, -1, terrain.bloom], [985, 662, 1, terrain.tile], [1085, 672, -1, terrain.gold]] as const) lounger(context, x, foot, side, cloth);
    for (const x of [470, 1250]) bush(context, random, x, 640, 1.6);
    wash(context, ["#2f8fb0", "#2a83a8", "#236f97", "#1b587f"], 0, pool, boardWidth, 400);
    block(context, terrain.cap, 0, pool - 18, boardWidth, 24, 10);
    block(context, terrain.macaw, 0, pool + 5, boardWidth, 9, 3);
    for (let tile = 0; tile < boardWidth; tile += 48) block(context, terrain.crag, tile, pool - 16, 2, 20, 0);
    ripples(context, random, "#aee6ee", 0.1);
    paintTower(context);
    paintSlide(context);
    vignette(context, 0.28);
};

const lanes = [752, 828, 930];
const hillsOn = (context: Paint, hills: readonly (readonly [colour: string, base: number, high: number, sway: number])[]) => {
    for (const [colour, base, high, sway] of hills) {
        context.fillStyle = colour;
        context.beginPath();
        context.moveTo(0, pool);
        for (let x = 0; x <= boardWidth; x += 30) context.lineTo(x, base - Math.sin(x / 300 + sway) * high - Math.sin(x / 110) * 7);
        context.lineTo(boardWidth, pool);
        context.fill();
    }
};

const ripples = (context: Paint, random: Random, colour: string, strength: number) => {
    for (let light = 0; light < 70; light++) {
        const [x, y] = [random() * boardWidth, between(random, pool + 30, 1070)];
        const deep = (y - pool) / 380;
        line(context, alpha(colour, strength + random() * 0.1), 3 + deep * 3, [[x - 40 - deep * 50, y], [x - 12, y - 8 - deep * 6], [x + 12, y + 6], [x + 40 + deep * 50, y - 2]]);
    }
};

const shoreOf = (random: Random, y: number, rough: number): Spot[] => Array.from({ length: 34 }, (_, step): Spot => [step * 60 - 30, y + between(random, -rough, rough)]);

const paintBay = (context: Paint) => {
    const random = seeded(31);
    wash(context, ["#3a86b5", "#5ba5c4", "#8ac0cb", "#c9cfae"], 0, 0, boardWidth, 500);
    disc(context, "#d9b25a", 1404, 214, 60);
    for (const [x, y, size, strength] of [[260, 220, 1.1, 0.5], [760, 260, 0.9, 0.4], [1130, 170, 1.2, 0.45], [1700, 230, 1, 0.4]]) cloud(context, alpha("#ffffff", strength), x, y, size);
    wash(context, ["#2c7ba3", "#2f8fac"], 0, 452, boardWidth, 150);
    for (let crest = 0; crest < 46; crest++) line(context, alpha("#c9f2f5", 0.3), 3, [[(crest * 173) % boardWidth, 462 + (crest * 37) % 90], [((crest * 173) % boardWidth) + 34, 462 + (crest * 37) % 90]]);
    shade(context, 1010, 474, 300, 12);
    shape(context, "#54665a", [[740, 476], [930, 300], [960, 286], [1040, 286], [1074, 304], [1280, 476]], 22);
    shape(context, "#6f8069", [[740, 476], [930, 300], [960, 290], [1000, 340], [960, 400], [980, 476]], 22);
    shape(context, "#a8512f", [[944, 296], [1058, 296], [1030, 340], [1010, 316], [988, 372], [970, 318]], 8);
    for (let x = 730; x < 1300; x += 34) bush(context, random, x, 480, 1.5);
    for (const [x, size, cloth] of [[420, 1, terrain.tile], [1590, 0.8, terrain.gold]] as const) {
        shape(context, terrain.plank, [[x - 52 * size, 488], [x + 56 * size, 488], [x + 36 * size, 508], [x - 36 * size, 508]], 8);
        shape(context, terrain.sail, [[x - 4, 480], [x - 4, 480 - 124 * size], [x + 62 * size, 480]], 5);
        shape(context, cloth, [[x - 12, 480], [x - 12, 480 - 104 * size], [x - 52 * size, 480]], 5);
    }
    const dune = shoreOf(random, 566, 9);
    shape(context, "#b59a66", [[-40, 720], ...dune, [boardWidth + 40, 720]], 30);
    shape(context, "#a68a58", [[-40, 720], ...dune.map(([x, y]): Spot => [x, y + 54]), [boardWidth + 40, 720]], 30);
    for (let grain = 0; grain < 170; grain++) disc(context, alpha(grain % 2 ? "#8a7046" : "#d2ba86", 0.6), random() * boardWidth, between(random, 590, 680), 3, 2);
    for (const [x, cloth, lean] of [[560, terrain.macaw, 0.1], [610, terrain.bloom, -0.06], [662, terrain.gold, 0.04]] as const) {
        shade(context, x, 640, 30, 7);
        disc(context, cloth, x + lean * 60, 570, 19, 76, lean);
        line(context, terrain.sail, 5, [[x + lean * 130, 506], [x - lean * 10, 634]]);
    }
    block(context, "#5d4a36", 1226, 474, 12, 150, 4);
    block(context, "#5d4a36", 1462, 474, 12, 150, 4);
    shade(context, 1350, 628, 160, 12);
    block(context, "#7c5f3f", 1222, 544, 256, 84, 8);
    for (let slat = 0; slat < 9; slat++) block(context, "#93724b", 1226 + slat * 28, 548, 22, 78, 4);
    block(context, "#a98a58", 1206, 530, 288, 18, 8);
    shape(context, "#8a7038", [[1176, 486], [1250, 394], [1450, 394], [1524, 486]], 16);
    for (let straw = 0; straw < 24; straw++) line(context, straw % 2 ? "#a88a48" : "#776030", 5, [[1256 + straw * 8.2, 402], [1180 + straw * 15, 492 + (straw % 3) * 5]]);
    for (const [along, colour] of [[1270, terrain.tile], [1316, terrain.gold], [1362, terrain.bloom], [1408, terrain.leaf]] as const) {
        block(context, alpha("#ffffff", 0.6), along - 8, 506, 17, 25, 4);
        disc(context, colour, along, 516, 7, 9);
        line(context, terrain.sail, 3, [[along + 3, 506], [along + 10, 492]]);
    }
    for (const [x, foot, size, cloth] of [[860, 652, 1.05, terrain.macaw], [1090, 640, 0.9, terrain.tile]] as const) parasol(context, x, foot, size, cloth);
    for (const [x, foot, side, cloth] of [[930, 662, 1, terrain.gold], [770, 664, -1, terrain.leaf]] as const) lounger(context, x, foot, side, cloth);
    for (const [across, high] of [[0, 46], [40, 60], [82, 46]]) {
        block(context, "#a08350", 1600 + across, 668 - high, 34, high, 4);
        for (const tooth of [0, 13, 26]) block(context, "#a08350", 1600 + across + tooth, 660 - high, 8, 10, 1);
    }
    line(context, terrain.tile, 4, [[1657, 606], [1657, 584]]);
    shape(context, terrain.tile, [[1657, 584], [1680, 591], [1657, 598]], 2);
    for (const [x, y, size, high] of [[150, 640, 5.4, 56], [262, 654, 4.4, 46], [1780, 640, 5.6, 58], [1690, 628, 4, 44]]) palm(context, x, y, size, high);
    wash(context, ["#36a3ae", "#2b90aa", "#237a9d", "#1b5c85"], 0, pool - 4, boardWidth, 400);
    const edge = shoreOf(random, pool, 7);
    shape(context, "#a68a58", [[-40, pool - 22], [boardWidth + 40, pool - 22], ...edge.toReversed()], 20);
    for (const [down, width, strength] of [[4, 10, 0.75], [24, 5, 0.35]]) line(context, alpha("#e8fbff", strength), width, edge.map(([x, y]): Spot => [x, y + down]));
    ripples(context, random, "#b8f2ee", 0.12);
    vignette(context, 0.26);
};

const paintPond = (context: Paint) => {
    const random = seeded(33);
    wash(context, ["#4081ad", "#629fc0", "#93bfca", "#c6cfb4"], 0, 0, boardWidth, 560);
    disc(context, "#d9b25a", 1404, 214, 60);
    for (const [x, y, size, strength] of [[420, 200, 1.2, 0.5], [930, 260, 1, 0.4], [1230, 330, 0.8, 0.35], [1760, 190, 1.2, 0.45]]) cloud(context, alpha("#ffffff", strength), x, y, size);
    hillsOn(context, [["#7ea487", 452, 50, 2.1], ["#66935c", 506, 34, 0.4], ["#537f4c", 552, 18, 3.4]]);
    for (let furrow = 0; furrow < 9; furrow++) line(context, furrow % 2 ? "#93883f" : "#a89a4c", 13, [[1560 + furrow * 40, 478 + furrow * 2], [1500 + furrow * 62, 560]]);
    church(context, 800, 552, 2.3, terrain.plaster, terrain.slate);
    for (const [x, y, size, wall, roof] of [[610, 560, 1.8, terrain.sail, terrain.tile], [690, 568, 1.5, terrain.plaster, terrain.thatch], [935, 562, 1.9, terrain.sail, terrain.thatch], [1040, 566, 1.7, terrain.plaster, terrain.tile], [1150, 562, 1.5, terrain.sail, terrain.slate]] as const) house(context, x, y, size, wall, roof);
    for (const [x, y, size] of [[120, 590, 3], [330, 566, 2.2], [500, 566, 1.7], [1260, 572, 2], [1390, 566, 1.6], [1790, 590, 3.1]]) oak(context, x, y, size);
    wash(context, ["#4f8a4c", "#447b45", "#3b6d40"], 0, 572, boardWidth, 140);
    for (let blade = 0; blade < 210; blade++) tuft(context, alpha(blade % 2 ? "#6cab5a" : "#37683a", 0.8), random() * boardWidth, between(random, 590, 684), between(random, 0.7, 1.4));
    for (let bloom = 0; bloom < 64; bloom++) disc(context, pick(random, [terrain.bloom, terrain.sail, terrain.gold]), random() * boardWidth, between(random, 588, 676), 5);
    for (let post = 0; post < 13; post++) {
        block(context, "#8a7253", 470 + post * 84, 596, 11, 46, 4);
        if (post < 12) for (const y of [606, 624]) line(context, "#9d8462", 6, [[476 + post * 84, y], [560 + post * 84, y]]);
    }
    shade(context, 1480, 668, 100, 12);
    block(context, "#6d5438", 1404, 618, 152, 13, 5);
    block(context, "#80633f", 1404, 590, 152, 12, 5);
    for (const x of [1420, 1534]) block(context, "#5d4a36", x, 590, 10, 78, 3);
    wash(context, ["#3f8a8e", "#33788a", "#2a6480", "#214d6a"], 0, pool - 4, boardWidth, 400);
    const edge = shoreOf(random, pool + 2, 10);
    shape(context, "#35623a", [[-40, pool - 26], [boardWidth + 40, pool - 26], ...edge.toReversed()], 24);
    line(context, alpha("#d7f2e4", 0.35), 6, edge.map(([x, y]): Spot => [x, y + 8]));
    ripples(context, random, "#bfe8d8", 0.1);
    for (const [from, to] of [[20, 330], [1210, 1400], [1660, 1900]]) for (let x = from; x < to; x += 19) {
        const [high, lean] = [between(random, 70, 150), between(random, -12, 12)];
        line(context, random() < 0.5 ? "#4b8244" : "#5f9a50", 6, [[x, pool + 22], [x + lean * 0.4, pool - high * 0.5], [x + lean, pool - high]]);
        if (random() < 0.4) line(context, "#6b4a30", 15, [[x + lean, pool - high - 4], [x + lean * 1.1, pool - high - 38]]);
    }
    for (let plank = 0; plank < 9; plank++) block(context, plank % 2 ? "#8a6f4c" : "#967a55", 400 + plank * 27, pool - 22, 25, 56, 3);
    for (const x of [412, 520, 626]) block(context, "#5d4a36", x, pool - 46, 16, 128, 5);
    vignette(context, 0.26);
};

const paintSpring = (context: Paint) => {
    const random = seeded(35);
    wash(context, ["#3f78a8", "#6a9dc0", "#9dbfd0", "#c2cdd0"], 0, 0, boardWidth, 600);
    disc(context, "#d9c07a", 1404, 214, 60);
    for (const [x, y, size, strength] of [[300, 240, 1.1, 0.45], [1180, 190, 1, 0.4], [1740, 260, 1.2, 0.4]]) cloud(context, alpha("#ffffff", strength), x, y, size);
    const peaks: [number, number, number, string, string][] = [[380, 250, 470, "#5f7f9c", "#4d6a86"], [1560, 230, 520, "#5f7f9c", "#4d6a86"], [930, 170, 620, "#56748f", "#45607a"]];
    for (const [x, top, wide, light, dark] of peaks) {
        shape(context, light, [[x - wide, 600], [x, top], [x + wide, 600]], 26);
        shape(context, dark, [[x, top], [x + wide, 600], [x + wide * 0.1, 600], [x + wide * 0.08, top + 190]], 16);
        shape(context, "#a9bccb", [[x - wide * 0.3, top + (600 - top) * 0.3], [x, top], [x + wide * 0.3, top + (600 - top) * 0.3], [x + wide * 0.18, top + (600 - top) * 0.26], [x + wide * 0.1, top + (600 - top) * 0.42], [x, top + (600 - top) * 0.28], [x - wide * 0.12, top + (600 - top) * 0.4], [x - wide * 0.17, top + (600 - top) * 0.25]], 10);
    }
    hillsOn(context, [["#86a0b4", 530, 30, 1.2], ["#98afc0", 566, 18, 3]]);
    for (let tree = 0; tree < 46; tree++) pine(context, tree * 43 + between(random, -14, 14), 566 + between(random, -12, 10), between(random, 1.5, 2.3), true);
    wash(context, ["#a3b8c8", "#94abbd", "#8aa2b6"], 0, 576, boardWidth, 130);
    for (let drift = 0; drift < 26; drift++) disc(context, alpha(drift % 2 ? "#b5c7d4" : "#7f98ad", 0.5), random() * boardWidth, between(random, 596, 680), between(random, 40, 110), between(random, 6, 14));
    shade(context, 390, 652, 190, 14);
    for (let log = 0; log < 6; log++) block(context, log % 2 ? "#75563a" : "#82623f", 232, 526 + log * 21, 312, 22, 11);
    for (const end of [232, 532]) for (let log = 0; log < 6; log++) disc(context, "#a98a5e", end + 4, 537 + log * 21, 11);
    shape(context, "#5d4330", [[200, 530], [388, 408], [576, 530]], 12);
    shape(context, "#a9bccb", [[186, 526], [388, 392], [590, 526], [562, 534], [388, 424], [214, 534]], 12);
    block(context, "#8a8f96", 470, 392, 38, 70, 5);
    block(context, "#a9bccb", 464, 384, 50, 15, 7);
    block(context, "#4c3524", 348, 566, 62, 86, 8);
    for (const x of [268, 446]) {
        block(context, "#4c3524", x - 4, 562, 58, 48, 6);
        block(context, "#d9a53f", x, 566, 50, 40, 4);
        line(context, "#4c3524", 4, [[x + 25, 566], [x + 25, 606]]);
        line(context, "#4c3524", 4, [[x, 586], [x + 50, 586]]);
    }
    for (const [x, size] of [[1180, 1], [1262, 0.74]]) {
        shade(context, x, 660, 52 * size, 10);
        for (const [up, reach] of [[34, 42], [94, 31], [140, 22]]) disc(context, domed(context, "#aebfcc", x, 660 - up * size, reach * size), x, 660 - up * size, reach * size);
        for (const side of [-1, 1]) {
            disc(context, "#2c3138", x + side * 8 * size, 656 - 146 * size + 2, 3);
            line(context, "#5d4330", 5, [[x + side * 28 * size, 660 - 98 * size], [x + side * 62 * size, 660 - 122 * size]]);
        }
        shape(context, "#c9742f", [[x, 660 - 144 * size], [x + 24 * size, 660 - 138 * size], [x, 660 - 133 * size]], 2);
        line(context, size === 1 ? terrain.tile : terrain.macaw, 11 * size, [[x - 24 * size, 660 - 118 * size], [x + 24 * size, 660 - 118 * size], [x + 30 * size, 660 - 84 * size]]);
        block(context, "#3a3f48", x - 24 * size, 660 - 164 * size, 48 * size, 8 * size, 4);
        block(context, "#3a3f48", x - 15 * size, 660 - 192 * size, 30 * size, 32 * size, 4);
    }
    for (const [x, size] of [[720, 3], [800, 2.4], [1540, 3.2], [1650, 2.6], [1770, 3.4], [100, 3.2]]) pine(context, x, 650, size, true);
    wash(context, ["#3d9fae", "#2f8aa5", "#276f93", "#1f5279"], 0, pool - 4, boardWidth, 400);
    shape(context, "#8aa2b6", [[-40, pool - 40], [boardWidth + 40, pool - 40], ...shoreOf(random, pool - 8, 6).toReversed()], 20);
    for (let stone = 0; stone < 31; stone++) {
        const [x, wide] = [stone * 64 + between(random, -10, 10), between(random, 36, 50)];
        disc(context, "#55626e", x, pool + 6, wide, wide * 0.56);
        disc(context, "#6c7a86", x - 5, pool, wide * 0.86, wide * 0.44);
        disc(context, "#afc1ce", x - 4, pool - 11, wide * 0.7, wide * 0.24);
    }
    line(context, alpha("#e8fbff", 0.4), 6, shoreOf(random, pool + 30, 4));
    ripples(context, random, "#c4f2f2", 0.12);
    vignette(context, 0.26);
};

const drawGlints = (context: Paint, now: number) => {
    for (let glint = 0; glint < 18; glint++) {
        const life = (now / 2600 + glint * 0.31) % 1;
        const [x, y] = [(glint * 467) % boardWidth, pool + 44 + ((glint * 89) % 290)];
        const long = 12 + ((glint * 37) % 23);
        disc(context, alpha("#e8fbff", 0.55 * Math.sin(life * Math.PI)), x + long * life, y, long, 1.5 + ((y - pool) / 290) * 1.4, ((glint * 13) % 7) * 0.02 - 0.06);
    }
};

const drawLanes = (context: Paint, now: number) => {
    for (const [lane, y] of lanes.entries()) {
        const size = 5 + lane * 2.4;
        for (const [left, right] of lane ? [[0, boardWidth]] : [[0, 1580], [1682, boardWidth]]) line(context, alpha("#ffffff", 0.5), 2, [[left, y], [right, y]]);
        for (let float = 0; float < 34 - lane * 5; float++) {
            const x = (float + 0.5) * (boardWidth / (34 - lane * 5));
            if (!lane && x > 1580 && x < 1682) continue;
            const [up, isRed] = [y + Math.sin(now / 700 + x / 120 + lane) * 2.5, float % 4 < 2];
            if (!floatToy(context, lane, isRed, x, up)) disc(context, isRed ? "#e98a6a" : "#f7f0de", x, up, size * 1.7, size);
        }
    }
    flamingoToy(context, 1196 + Math.sin(now / 2700) * 26, 798 + Math.sin(now / 900) * 3);
    batherToy(context, now);
    for (let drop = 0; drop < 5; drop++) {
        const life = (now / 900 + drop / 5) % 1;
        ring(context, alpha("#e8fbff", 0.5 * (1 - life)), 4, 1630, 806, 20 + life * 60, 6 + life * 15);
    }
};

const drawSurf = (context: Paint, now: number) => {
    if (hasToys()) drawPlume(context, steam, 1006, 296, now, 0.9);
    else smoke(context, 1002, 280, now, 2.4);
    outriggerToy(context, 590, 744, now);
    if (!hasToys()) for (let row = 0; row < 3; row++) {
        const y = pool + 70 + row * 96 + Math.sin(now / 1100 + row * 2) * 9;
        const points = Array.from({ length: 26 }, (_, step): Spot => [step * 78 - 20, y + Math.sin(step * 1.1 + now / 900 + row) * (7 + row * 3)]);
        line(context, alpha("#e8fbff", 0.2 + row * 0.05), 5 + row * 2, points);
    }
    for (const [x, y, tone] of [[300, 776, "#ff9d5c"], [1560, 812, "#ffd65c"]] as const) {
        const [along, up, back] = [x + Math.sin(now / 2300 + x) * 60, y + Math.sin(now / 500 + x) * 4, Math.cos(now / 2300 + x) < 0 ? -1 : 1];
        const leap = Math.max(0, Math.sin(now / 1500 + x)) ** 2 * 40;
        ring(context, alpha("#e8fbff", 0.4), 4, along, up + 12, 46, 11);
        if (fishToy(context, x % 2, back, along, up - leap)) continue;
        shape(context, tone, [[along - back * 22, up - leap], [along - back * 48, up - 17 - leap], [along - back * 48, up + 13 - leap]], 6);
        disc(context, tone, along, up - leap, 31, 19);
        disc(context, alpha("#ffffff", 0.5), along + back * 4, up - leap, 5, 17);
        disc(context, "#22282f", along + back * 18, up - 4 - leap, 4);
    }
};

const drawDucks = (context: Paint, now: number) => {
    sailsToy(context, now);
    for (const [index, [x, y, size]] of [[300, 900, 1.3], [470, 1004, 1.6], [760, 856, 1], [1130, 966, 1.5], [1400, 876, 1.1], [1700, 930, 1.4]].entries()) {
        const [along, up] = [x + Math.sin(now / 1900 + index) * 8, y + Math.sin(now / 800 + index * 2) * 3];
        disc(context, alpha("#123a4a", 0.3), along, up + 7 * size, 54 * size, 16 * size);
        if (lilyToy(context, index, along, up, size)) continue;
        disc(context, index % 2 ? "#5fae5c" : "#4f9d57", along, up, 52 * size, 15 * size);
        shape(context, "#2f7288", [[along, up + 1], [along + 60 * size, up - 5 * size], [along + 56 * size, up + 9 * size]], 2);
        if (index % 2) for (const [petal, lean] of [[-13, -0.5], [13, 0.5], [0, 0]]) disc(context, petal ? "#f29ac0" : "#ffc5dc", along - 14 * size + petal * size, up - 11 * size, 8 * size, 14 * size, lean);
    }
    const swim = (now / 46) % (boardWidth + 600);
    for (const [index, size] of [1.2, 0.62, 0.62, 0.62].entries()) {
        const [x, y] = [swim - 200 - (index ? 60 + index * 62 : 0), 770 + Math.sin(now / 420 + index) * 3];
        const tone = index ? "#ffd65c" : "#fff8ea";
        ring(context, alpha("#e8fbff", 0.4), 4, x - 4, y + 16 * size, 58 * size, 12 * size);
        if (duckToy(context, index, x, y + 20 * size)) continue;
        shape(context, tone, [[x - 30 * size, y - 4 * size], [x - 64 * size, y - 26 * size], [x - 40 * size, y + 14 * size]], 6);
        disc(context, tone, x, y, 44 * size, 26 * size);
        line(context, tone, 20 * size, [[x + 28 * size, y - 4 * size], [x + 36 * size, y - 40 * size]]);
        disc(context, tone, x + 38 * size, y - 48 * size, 19 * size);
        shape(context, "#f29a3a", [[x + 52 * size, y - 56 * size], [x + 80 * size, y - 44 * size], [x + 52 * size, y - 38 * size]], 4);
        disc(context, "#22282f", x + 43 * size, y - 53 * size, 3.6 * size);
        disc(context, alpha("#8aa0b0", 0.4), x - 8 * size, y - 2 * size, 23 * size, 13 * size, -0.2);
    }
};

const drawSteam = (context: Paint, now: number) => {
    if (hasToys()) drawPlume(context, steam, 442, 420, now, 0.8);
    else smoke(context, 489, 380, now, 2.2);
    for (let puff = 0; puff < 15; puff++) {
        const life = (now / 5200 + puff * 0.137) % 1;
        const x = ((puff * 337) % boardWidth) + Math.sin(now / 1600 + puff) * 26;
        const y = pool + 70 + ((puff * 71) % 180) - life * 190;
        if (hasToys()) {
            context.globalAlpha = 0.6 * Math.sin(life * Math.PI);
            drawBank(context, steam, puff, x, y, 250 + life * 230, 90 + life * 76);
            context.globalAlpha = 1;
            continue;
        }
        context.save();
        context.globalAlpha = Math.sin(life * Math.PI);
        context.translate(x, y);
        context.scale(1, 0.46);
        drawGlow(context, 0, 0, 120 + life * 110, "#f4fbff");
        context.restore();
    }
    for (let flake = 0; flake < 46; flake++) {
        const fall = (now / (6400 + (flake % 5) * 900) + flake * 0.173) % 1;
        context.globalAlpha = Math.min(1, fall * 12, (1 - fall) * 12);
        glintAt(context, "#ffffff", 0, (((flake * 263 + Math.sin(now / 900 + flake) * 24) % boardWidth) + boardWidth) % boardWidth, hudHeight + fall * (pool - hudHeight), 0.55 + (flake % 3) * 0.15);
    }
    context.globalAlpha = 1;
};

const pools = [
    { paint: paintLido, draw: drawLanes },
    { paint: paintBay, draw: drawSurf },
    { paint: paintPond, draw: drawDucks },
    { paint: paintSpring, draw: drawSteam },
];
export const poolCount = pools.length;

const wedges = (context: Paint, radius: number, one: string, other: string) => {
    for (let wedge = 0; wedge < 6; wedge++) {
        context.fillStyle = wedge % 2 ? other : one;
        context.beginPath();
        context.moveTo(0, 0);
        context.arc(0, 0, radius, (wedge * Math.PI) / 3, ((wedge + 1.02) * Math.PI) / 3);
        context.fill();
    }
};

const gloss = (context: Paint, wide: number, tall = wide) => {
    context.save();
    context.scale(1, tall / wide);
    const light = context.createRadialGradient(-wide * 0.4, -wide * 0.5, 4, 0, 0, wide);
    for (const [share, tone] of [[0, "rgba(255, 255, 255, 0.6)"], [0.4, "rgba(255, 255, 255, 0.08)"], [0.75, "rgba(0, 0, 0, 0.06)"], [1, "rgba(0, 0, 0, 0.3)"]] as const) light.addColorStop(share, tone);
    context.fillStyle = light;
    context.beginPath();
    context.arc(0, 0, wide, 0, Math.PI * 2);
    context.fill();
    context.restore();
};

const drawMakes: { [make in Make]: (context: Paint, colour: string, radius: number, turn: number) => void } = {
    beach: (context, colour, radius, turn) => {
        context.rotate(turn);
        wedges(context, radius, colour, colour === playerColours[9] ? "#8196ab" : "#fff8ea");
        context.rotate(-turn);
        gloss(context, radius);
    },
    heavy: (context, colour, radius, turn) => {
        disc(context, "#4c5766", 0, 0, radius);
        context.rotate(turn * 0.4);
        block(context, colour, -radius * 0.98, -radius * 0.24, radius * 1.96, radius * 0.48, 6);
        for (let rivet = 0; rivet < 8; rivet++) disc(context, "#8e9bab", Math.cos(rivet * 0.785 + 0.39) * radius * 0.76, Math.sin(rivet * 0.785 + 0.39) * radius * 0.76, 5);
        context.rotate(-turn * 0.4);
        gloss(context, radius);
    },
    balloon: (context, colour, radius, turn) => {
        line(context, alpha("#ffffff", 0.75), 3, [[0, radius * 1.16], [Math.sin(turn * 3) * 12, radius * 1.5], [Math.sin(turn * 3 + 1) * 16, radius * 1.9]]);
        shape(context, colour, [[0, radius * 0.92], [-13, radius * 1.22], [13, radius * 1.22]], 4);
        disc(context, colour, 0, 0, radius, radius * 1.08);
        gloss(context, radius, radius * 1.08);
        disc(context, alpha("#ffffff", 0.5), -radius * 0.42, -radius * 0.52, radius * 0.15, radius * 0.26, 0.6);
    },
    tennis: (context, colour, radius, turn) => {
        disc(context, "#c9df3f", 0, 0, radius);
        context.rotate(turn * 2);
        context.save();
        context.beginPath();
        context.arc(0, 0, radius, 0, Math.PI * 2);
        context.clip();
        for (const side of [-1, 1]) ring(context, "#ffffff", 6, side * radius * 1.15, 0, radius * 0.82);
        context.restore();
        context.rotate(-turn * 2);
        gloss(context, radius);
        ring(context, colour, 5, 0, 0, 22);
    },
    rugby: (context, colour, radius, turn) => {
        context.rotate(turn * 1.6);
        disc(context, colour, 0, 0, radius * 1.22, radius * 0.8);
        for (const side of [-1, 1]) line(context, "#fff8ea", 8, [[side * radius * 0.78, -radius * 0.6], [side * radius * 0.86, 0], [side * radius * 0.78, radius * 0.6]]);
        for (let lace = -2; lace < 3; lace++) line(context, "#fff8ea", 5, [[lace * 13, -radius * 0.66], [lace * 13, -radius * 0.42]]);
        line(context, "#fff8ea", 4, [[-30, -radius * 0.54], [30, -radius * 0.54]]);
        gloss(context, radius * 1.22, radius * 0.8);
        context.rotate(-turn * 1.6);
    },
    frisbee: (context, colour, radius, turn) => {
        context.rotate(Math.sin(turn * 1.4) * 0.22);
        disc(context, `color-mix(in srgb, ${colour} 62%, black)`, 0, 11, radius * 1.16, radius * 0.5);
        disc(context, colour, 0, 0, radius * 1.16, radius * 0.5);
        ring(context, alpha("#ffffff", 0.75), 5, 0, -1, radius * 0.86, radius * 0.36);
        disc(context, alpha("#ffffff", 0.28), -radius * 0.4, -radius * 0.2, radius * 0.5, radius * 0.12, -0.2);
    },
    moon: (context, colour, radius, turn) => {
        disc(context, alpha("#fff3c0", 0.3), 0, 0, radius * 1.22);
        disc(context, "#f2e3a4", 0, 0, radius);
        context.rotate(turn * 0.6);
        for (const [x, y, reach] of [[0.5, -0.46, 0.19], [-0.56, -0.2, 0.23], [0.16, 0.68, 0.17], [-0.4, 0.56, 0.13], [0.72, 0.2, 0.12]]) disc(context, "#d3bd73", x * radius, y * radius, reach * radius);
        context.rotate(-turn * 0.6);
        gloss(context, radius);
        ring(context, colour, 5, 0, 0, 23);
    },
    twin: (context, colour, radius, turn) => {
        disc(context, colour, 0, 0, radius);
        context.rotate(turn);
        for (let dot = 0; dot < 6; dot++) disc(context, "#fff8ea", Math.cos(dot * 1.047) * radius * 0.74, Math.sin(dot * 1.047) * radius * 0.74, 7);
        context.rotate(-turn);
        gloss(context, radius);
    },
};

const drawMake = (context: Paint, slot: number, make: Make, { x, y }: Point, turn: number, squash: number) => {
    context.save();
    context.translate(x, y);
    context.scale(1 + squash * 0.14, 1 - squash * 0.14);
    if (!ballToy(context, make, lookOf(slot).colour, turn)) drawMakes[make](context, lookOf(slot).colour, makes[make].radius, turn);
    disc(context, colours.page, 0, 0, 20);
    drawMarker(context, slot, 0, 0, 13);
    context.restore();
};

const hurryFor = 380;
const namedFor = 1900;
const drawBall = (context: Paint, slot: number, ball: Ball, now: number, aside: number) => {
    const spot = placeOf(ball, now);
    const place = { ...spot, x: spot.x + aside };
    const { radius, reach, from, name } = makes[ball.make];
    const low = clamp((place.y - 200) / (water - 200), 0, 1);
    shade(context, place.x + 26 * (1 - low), water + 46, radius * (0.55 + 0.5 * low), 13 * (0.6 + 0.4 * low), 0, 0.16 + 0.3 * low);
    if (place.y < -radius + hudHeight) {
        const [x, y] = [clamp(place.x, 60, boardWidth - 60), hudHeight + 46];
        shape(context, lookOf(slot).colour, [[x - 20, y + 12], [x, y - 16], [x + 20, y + 12]], 8);
        return;
    }
    if (isReady(ball, place) && aside <= 0) {
        const hurried = ball.lands - now < hurryFor;
        const shown = Math.min(1, (place.y - from) / 40);
        for (const [width, strength] of [[16, 0.22], [strokes.bold, 0.95]]) ring(context, alpha(hurried ? colours.warning : "#ffffff", strength * shown), width, spot.x, place.y, reach - 3);
    }
    const kick = ball.fell || ball.thrown < 1 ? 1 : clamp((now - ball.at) / 260, 0, 1);
    drawMake(context, slot, ball.make, place, ((now - ball.at) / 1000) * (place.speedX / 120) + (ball.at % 6283) / 300, Math.sin(kick * Math.PI * 2) * (1 - kick));
    const age = now - ball.at;
    if (ball.first && age < namedFor && aside <= 0 && ball.make !== "beach") {
        context.globalAlpha = clamp(Math.min(age / fadeFor, (namedFor - age) / 300), 0, 1);
        drawPlate(context, name, clamp(spot.x, 120, boardWidth - 120), place.y - radius - 44, sizes.title);
        context.globalAlpha = 1;
    }
};

const splashFor = 1300;
const drawSplash = (context: Paint, slot: number, make: Make, x: number, age: number) => {
    if (age < 0 || age > splashFor) return;
    const share = age / splashFor;
    const base = context.globalAlpha;
    for (const wave of [0, 0.18, 0.36]) if (share > wave) ring(context, alpha("#e8fbff", 0.8 * (1 - share)), 7 * (1 - share), x, water + 64, 50 + (share - wave) * 190, 13 + (share - wave) * 46);
    context.globalAlpha = base * (1 - ease((share - 0.6) / 0.4));
    drawMake(context, slot, make, { x, y: water + 30 + Math.sin(age / 130) * 5 * (1 - share) + share * 30 }, 0.4, 0);
    context.globalAlpha = base;
    if (drawWaterSplash(context, x, water + 70, 280, age)) return;
    for (let drop = 0; drop < 18; drop++) {
        const random = luckAt(drop, 7);
        const [way, rise, size, up] = [between(random, -130, 130), between(random, 90, 280), between(random, 6, 14), share * between(random, 1.5, 2.5)];
        if (up < 1) disc(context, alpha("#e8fbff", 0.9 * (1 - up)), x + way * (0.3 + up), water + 50 - Math.sin(up * Math.PI) * rise, size * (1 - up * 0.5));
    }
};

let kicks: { key: string; balls: Ball[]; pops: (Point & { at: number; worth: number })[] } = { key: "", balls: [], pops: [] };
const drawCourt = (context: Paint, view: KeepyUppyView, slot: number, court: Court, now: number) => {
    const key = `${slot} ${view.endsAt}`;
    if (kicks.key !== key) kicks = { key, balls: court.balls, pops: [] };

    for (const [index, ball] of court.balls.entries()) {
        const last = kicks.balls[index];
        if (last && ball.at > last.at + answerSlack && !ball.fell && ball.thrown === last.thrown && !kicks.pops.some((pop) => pop.at === ball.at)) kicks.pops.push({ x: ball.x, y: ball.y, at: ball.at, worth: court.balls.filter((other) => isUp(other, ball.at)).length });
    }
    kicks.balls = court.balls;
    kicks.pops = kicks.pops.filter((pop) => now - pop.at < 900);
    for (const ball of court.balls) {
        if (ball.fell) drawSplash(context, slot, ball.make, ball.fell.x, now - ball.fell.at);
        else if (now >= ball.lands) drawSplash(context, slot, ball.make, placeOf(ball, ball.lands).x, now - ball.lands);
    }
    for (const [index, ball] of court.balls.entries()) {
        const twin = joinedTo(court.balls, index);
        if (isUp(ball, now)) drawBall(context, slot, ball, now, twin < 0 ? 0 : index < twin ? -38 : 38);
        const wait = ball.at - now;
        if (wait <= 0 || wait > toldAhead || (twin >= 0 && index > twin)) continue;
        const inward = ball.x < 0 ? 1 : -1;
        const x = clamp(ball.x, 0, boardWidth) + inward * 60;
        context.globalAlpha = ease(Math.min(toldAhead - wait, wait) / fadeFor);
        drawProgressRing(context, x, ball.y, 26, wait / toldAhead, colours.warning);
        shape(context, colours.warning, [[x - inward * 9, ball.y - 13], [x + inward * 14, ball.y], [x - inward * 9, ball.y + 13]], 4);
        if (ball.first && ball.make !== "beach") drawPlate(context, makes[ball.make].name, x + inward * 150, ball.y, sizes.title);
        context.globalAlpha = 1;
    }
    for (const { x, y, at, worth } of kicks.pops) {
        drawBurst(context, x, y, 120, lookOf(slot).colour, (now - at) / 600);
        drawPop(context, `+${worth}`, x, y - 70, now - at, colours.warning);
    }
};

export default {
    id: "keepyUppy",
    title: "Keepy Uppy",
    rules: ["Click a falling ball to kick it", "More balls in the air pay more"],
    blurb: "Keep more and more balls in the air",
    track: "party",
    mouse: "point",
    golden: "points",
    air: "petals",
    noticeTop: belowRound + 12,

    start: (slots, random, goAt) => {
        const [throws, makesIn, endsAt] = [throwsOf(random), ballsOf(random), Math.round(goAt) + length];
        const coming = makesIn.flatMap((make, index) => Array.from({ length: make === "twin" ? 2 : 1 }, () => ({ make, throws: throws[index], at: endsAt - length + joinAt[index] })));
        return {
            slots,
            endsAt,
            pool: whole(random, 0, pools.length - 1),
            throws: coming.map((each) => each.throws),
            courts: Object.fromEntries(slots.map((slot) => [slot, { balls: coming.map((each) => thrownIn(each.make, each.throws, 0, endsAt, each.at, null)), heard: 0 }])),
            told: 1,
            points: zeros(slots),
            streaks: zeros(slots),
            longest: zeros(slots),
        };
    },

    tick: (game, now, _positions, _lags, effects) => {
        const toldAt = game.endsAt - length + joinAt[game.told] - toldAhead;
        if (now >= toldAt - lead) {
            game.told += 1;
            effects.push({ kind: "sound", name: "whistle", at: toldAt });
        }
        for (const slot of game.slots) {
            const court = game.courts[slot];
            const down = court.balls.some((ball) => now >= ball.lands + grace);
            if (!down) continue;
            if (!game.away?.has(slot)) game.streaks[slot] = 0;
            court.balls = court.balls.map((ball, index) => {
                if (now < ball.lands + grace) return ball;
                if (ball.lands < game.endsAt) effects.push({ kind: "sound", name: "splash", slot });
                return thrownIn(ball.make, game.throws[index], ball.thrown, game.endsAt, ball.lands + goneFor, { x: Math.round(placeOf(ball, ball.lands).x), at: ball.lands });
            });
        }
    },

    click: (game, slot, message, now, effects) => {
        const before = game.courts[slot];
        if (!before || !isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        const at = Math.floor(now - message.lag);
        if (at >= game.endsAt) return;
        const { court, hit } = kicked(before, game.endsAt, message, at);
        game.courts[slot] = court;
        if (hit < 0) return;
        const up = court.balls.filter((ball) => isUp(ball, at)).length;
        game.points[slot] += up;
        game.streaks[slot] += 1;
        game.longest[slot] = Math.max(game.longest[slot], game.streaks[slot]);
        effects.push({ kind: "sound", name: up > 2 ? "coin" : "bounce", slot });
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        pool: game.pool,
        up: Object.fromEntries(game.slots.map((slot) => [slot, game.courts[slot].balls.filter((ball) => isUp(ball, now)).length])),
        points: game.points,
    }),

    secret: (game, slot) => game.courts[game.slots.includes(slot) ? slot : leaderOf(game.points, game.slots)] ?? null,

    marks: allHidden,

    control: () => pointing,

    bot: ({ endsAt }, { now, luck, secret }) => {
        if (!isCourt(secret) || now >= endsAt) return null;
        const [wanted] = secret.balls
            .flatMap((ball, index) => {
                const key = `${index} ${ball.at}`;
                const { from } = makes[ball.make];
                const first = fallsTo(from + 100 + (640 - from) * luck(`low ${key}`), ball) + 60;
                const at = first + secondTry * Math.max(0, Math.ceil((now - first - 50) / secondTry));
                return isUp(ball, now) && at < ball.lands && luck(`miss ${key}`) > 0.05 ? [{ key, at, place: placeOf(ball, at) }] : [];
            })
            .sort((one, other) => one.at - other.at);
        if (!wanted) return null;
        return { x: clamp(wanted.place.x + (luck(`aside ${wanted.key}`) - 0.5) * 80, 10, boardWidth - 10), y: wanted.place.y + (luck(`deep ${wanted.key}`) - 0.4) * 50, click: now >= wanted.at - 20 };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const { front, lay } = places[view.pool];
        if (!front.sky(context, "keepyUppy", now) || !front.layer(context, "keepyUppy", String(view.pool), lay)) {
            drawLayer(context, "keepyUppy", String(view.pool), pools[view.pool].paint, 1.5);
            for (const [reachOf, strength] of [[150, 0.1], [104, 0.16]]) disc(context, alpha("#fff3c0", strength), 1404, 214, reachOf + Math.sin(now / 900) * 8);
        }
        drawGlints(context, now);
        front.hazed(context, 820, () => pools[view.pool].draw(context, now));
        const playing = you !== undefined && view.points[you] !== undefined;
        const slot = playing ? you : leaderOf(view.points, Object.keys(view.up).map(Number));
        const court = playing ? courtOn(view, page) : isCourt(page.secret) ? page.secret : null;
        const others = Object.keys(view.up).map(Number).filter((other) => other !== slot);
        drawFinds(context, others.map((other) => ({ slot: other, text: String(view.up[other]) })), boardWidth / 2, hudHeight + 34);
        if (slot !== undefined) readyBalls(context, court?.balls.map(({ make }) => make) ?? ["beach"], lookOf(slot).colour);
        if (court && slot !== undefined) drawCourt(context, view, slot, court, now);
        if (!playing && slot !== undefined) drawPlate(context, page.players?.find((player) => player.slot === slot)?.name ?? "", boardWidth / 2, hudHeight + 100);
        const pointer = playing ? (page.pointer ?? page.positions?.[you]) : undefined;
        if (pointer && you !== undefined) drawMarkers(context, [{ slot: you, x: pointer.x, y: pointer.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt + grace,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Juggler",
        lines: ["The circus already called", "Those balls forgot about the ground"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] >= streakLeast).map((slot) => ({ slot, value: game.longest[slot], text: `${game.longest[slot]} in a Row` })),
    }),
} satisfies MiniGame<KeepyUppyGame, KeepyUppyView>;

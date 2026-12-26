import type { BySlot, Marks, MiniGame, MiniGameState, Point, Random, Rectangle, SomeSlots, Wall } from "../Contract.ts";
import { apart, clamp, fenceOf, smooth } from "../Geometry.ts";
import { mostBehind } from "../Lag.ts";
import { traceSoft, type Corner } from "../Outline.ts";
import { lookOf, yoursLast } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { bump, bumpSpeed, contactOf, dashFactor, runnerRadius, shoveStun, touchesAny } from "../Runner.ts";
import { lead, zeros } from "../Rounds.ts";
import { aloft, block, disc, fadeDown, flood, frame, line, oak, ring, shade, shape, type Paint, type Spot, vignette } from "../Scenery.ts";
import { alpha, belowCue, boardHeight, boardWidth, colours, countText, depths, domed, drawLayer, drawPop, drawProgressRing, drawShadowOf, drawShield, drawSoon, drawText, drawZone, ease, fadeFor, glideOf, popFor, ringGap, sizes, strokes, tagHeight, terrain, toldAhead } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { drawStone, drawYard } from "../Toy/Places/RockPaperScissors.ts";
import { inside, paintHedge, shadeLong } from "./BalloonBash.ts";
import { flipped, long, nowAndThen, round, spotsRound, wayRound } from "./Wake.ts";

type Sign = 0 | 1 | 2;
export const [rock, paper, scissors]: [Sign, Sign, Sign] = [0, 1, 2];
const signs = [rock, paper, scissors];

type Signs = { [slot: number]: Sign };

interface Catch extends Point {
    by: number;
    slot: number;
    at: number;
}

interface Plan {
    yard: number;
    turn: number;
    ground: number;
}

export interface RockPaperScissorsGame extends MiniGameState, Plan {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };
    signs: Signs;
    next: Signs | null;
    every: number;
    dealAt: number;
    warned: boolean;
    safe: SomeSlots;
    stunned: SomeSlots;
    points: BySlot;
    lastBy: SomeSlots;
    paybacks: BySlot;
    catches: Catch[];
    pauses: { [pair: string]: number | undefined };
}

export interface RockPaperScissorsView extends Plan {
    endsAt: number;
    starts: { [slot: number]: Point };
    signs: Signs;
    next: Signs | null;
    every: number;
    dealAt: number;
    safe: SomeSlots;
    points: BySlot;
    catches: Catch[];
}

export const length = 65000;
export const everyFor = (count: number): number => (count > 2 ? 12000 : 6000);
export const warnFor = 1500;
export const settleFor = 500;
export const stunFor = 600;
export const safeFor = 1500;
export const cooldown = 2500;
const judgeMost = 100;
const touchDistance = runnerRadius * 2;
const dealTries = 6;

const court = { left: 130, top: 142, right: 1790, bottom: 1000 };
const walls = fenceOf(court.top, court.bottom, court.left, court.right);
const middle: Point = { x: 960, y: 571 };
const [wide, high] = [742, 370];

type Kind = "bench" | "hedge" | "bricks" | "dome" | "planter" | "table" | "tyres" | "pool" | "roundabout" | "sandpit" | "tube" | "cube";
type Solid = Wall & { kind: Kind };
type Lines = "court" | "pitch" | "track" | "squares";

const [dome, planter, tyres, pool, roundabout] = [round("dome", 96), round("planter", 52), round("tyres", 34), round("pool", 92), round("roundabout", 80)];
const [bench, hedge, bricks, table, sandpit, tube, cube] = [long("bench", 164, 38), long("hedge"), long("bricks"), long("table", 176, 98), long("sandpit", 236, 150), long("tube", 170, 72), long("cube", 72, 72)];

export const yards: { lines: Lines; solids: Solid[] }[] = [
    { lines: "court", solids: [bench(560, 340), bench(1190, 290, 38, 164), bench(760, 500, 38, 164), bench(1060, 560), bench(530, 680, 38, 164), bench(800, 820), bench(1230, 700, 38, 164), bench(1390, 480), planter(960, 340)] },
    { lines: "pitch", solids: [dome(960, 571, 112), tyres(640, 400), tyres(700, 440), tyres(1270, 730), tyres(1210, 770), planter(740, 760), planter(1200, 380), bench(420, 560, 38, 164), bench(1460, 420, 38, 164)] },
    { lines: "squares", solids: [hedge(480, 360, 320, 44), hedge(480, 404, 44, 120), hedge(1120, 738, 320, 44), hedge(1396, 618, 44, 120), hedge(1060, 340, 44, 240), hedge(816, 560, 44, 240), planter(1340, 400), planter(600, 750)] },
    { lines: "track", solids: [bricks(730, 360, 340, 40), bricks(1180, 370, 40, 290), bricks(850, 742, 340, 40), bricks(700, 480, 40, 290), tyres(960, 571, 46), cube(440, 360), cube(1410, 710)] },
    { lines: "court", solids: [table(520, 340), table(880, 290), table(1230, 380), table(660, 560), table(1060, 600), table(480, 740), table(850, 790), table(1280, 730)] },
    { lines: "pitch", solids: [pool(620, 420), pool(1010, 720, 116), pool(1340, 400, 84), pool(930, 350, 70), planter(660, 760), bench(1320, 660, 38, 164)] },
    { lines: "track", solids: [roundabout(960, 571, 108), roundabout(560, 560), roundabout(1360, 582), bench(700, 340), bench(1060, 764), planter(720, 780), planter(1200, 362)] },
    { lines: "squares", solids: [tube(500, 380), tube(800, 300, 72, 170), tube(1060, 360), tube(1370, 400, 72, 170), tube(640, 600, 72, 170), tube(860, 640), tube(1180, 620, 72, 170), tube(1330, 770), tube(460, 780)] },
    { lines: "pitch", solids: [cube(600, 330), cube(672, 330), cube(600, 402), cube(900, 420), cube(1180, 320), cube(1252, 320), cube(1252, 392), cube(780, 620), cube(1060, 600), cube(560, 720), cube(930, 800), cube(1002, 800), cube(1330, 690), cube(1330, 762)] },
    { lines: "squares", solids: [planter(540, 440, 62), planter(760, 350), planter(980, 450, 62), planter(1210, 340), planter(1400, 510, 62), planter(660, 630), planter(880, 740, 62), planter(1130, 660), planter(1340, 770), planter(530, 800)] },
    { lines: "court", solids: [hedge(938, 290, 44, 180), hedge(938, 672, 44, 180), hedge(600, 549, 220, 44), hedge(1100, 549, 220, 44), tyres(960, 571, 50), bench(620, 330), bench(1140, 780), planter(1330, 360), planter(590, 780)] },
    { lines: "track", solids: [sandpit(500, 340), sandpit(1040, 300), sandpit(760, 560), sandpit(1250, 590), bench(560, 730), tyres(1000, 830), tyres(1066, 846), planter(860, 400)] },
];
const grounds = 4;

const laid = new Map<number, Solid[]>();
export const solidsOf = ({ yard, turn }: Pick<Plan, "yard" | "turn">): Solid[] => {
    const key = yard * 4 + turn;
    if (!laid.has(key)) laid.set(key, flipped(yards[yard].solids, turn, middle.y));
    return laid.get(key)!;
};
export const startsOf = (slots: readonly number[], plan: Pick<Plan, "yard" | "turn">) => spotsRound(slots, middle, wide, high, solidsOf(plan), runnerRadius + 22);

export const beats = (one: Sign, other: Sign): boolean => (one - other + 3) % 3 === 1;
export const strongerThan = (sign: Sign): Sign => signs[(sign + 1) % 3];

const deal = (random: Random, slots: readonly number[], away?: ReadonlySet<number>, before?: Signs): Signs => {
    const changed = (dealt: Signs) => slots.filter((slot) => dealt[slot] !== before?.[slot]).length;
    const tries = Array.from({ length: dealTries }, () => {
        const first = Math.floor(random() * 3);
        const order = shuffle(random, slots).sort((one, other) => Number(away?.has(one) ?? false) - Number(away?.has(other) ?? false));
        return Object.fromEntries(order.map((slot, place) => [slot, signs[(first + place) % 3]]));
    });
    return tries.reduce((best, each) => (changed(each) > changed(best) ? each : best));
};

type Dealt = Pick<RockPaperScissorsView, "signs" | "next" | "every" | "dealAt" | "safe">;

const dealtAt = (view: Dealt, now: number) => (view.next && now >= view.dealAt ? view.dealAt : view.dealAt - view.every);
const signsAt = (view: Dealt, now: number) => (view.next && now >= view.dealAt ? view.next : view.signs);
const safeUntil = (view: Dealt, slot: number, now: number) => Math.max(view.safe[slot] ?? 0, dealtAt(view, now) + settleFor);

const boulder: readonly Corner[] = [[-0.98, 0.42], [-0.86, -0.3], [-0.3, -0.86], [0.46, -0.8], [0.98, -0.12], [0.88, 0.56], [0.2, 0.84], [-0.6, 0.8]];
const sheet: readonly Corner[] = [[-0.74, -0.96], [0.36, -0.96], [0.74, -0.56], [0.74, 0.96], [-0.74, 0.96]];
const blade: readonly Corner[] = [[-0.13, 0.28], [-0.14, -0.6], [0.04, -1.16], [0.15, -0.5], [0.13, 0.28]];

const paintRock = (context: Paint, reach: number) => {
    const trace = () => traceSoft(context, boulder, 0.34, 0, 0, reach);
    drawShadowOf(context, depths.slight, trace);
    if (drawStone(context, reach)) return;
    context.beginPath();
    trace();
    context.fillStyle = domed(context, terrain.plaster, 0, 0, reach);
    context.fill();
    shape(context, alpha("#ffffff", 0.28), [[-0.7 * reach, -0.24 * reach], [-0.24 * reach, -0.7 * reach], [0.36 * reach, -0.64 * reach], [-0.06 * reach, -0.22 * reach]], reach * 0.2);
    shape(context, "rgba(0, 0, 0, 0.14)", [[0.1 * reach, 0.7 * reach], [0.34 * reach, 0.04 * reach], [0.84 * reach, -0.04 * reach], [0.74 * reach, 0.46 * reach]], reach * 0.2);
    line(context, "rgba(0, 0, 0, 0.3)", reach * 0.09, [[-0.6 * reach, 0.24 * reach], [-0.3 * reach, 0.36 * reach], [-0.26 * reach, 0.62 * reach]]);
};

const paintPaper = (context: Paint, reach: number) => {
    context.rotate(-0.14);
    const trace = () => traceSoft(context, sheet, 0.16, 0, 0, reach);
    drawShadowOf(context, depths.slight, trace);
    context.beginPath();
    trace();
    context.fillStyle = domed(context, "#ffffff", 0, 0, reach);
    context.fill();
    for (const [row, right] of [[-0.42, 0.14], [-0.08, 0.5], [0.26, 0.5], [0.6, 0.1]]) line(context, alpha(terrain.slate, 0.7), reach * 0.11, [[-0.48 * reach, row * reach], [right * reach, row * reach]]);
    shape(context, terrain.capShade, [[0.34 * reach, -0.98 * reach], [0.76 * reach, -0.54 * reach], [0.3 * reach, -0.5 * reach]], reach * 0.12);
};

const traceBlade = (context: Paint, side: number, turn: number, reach: number) =>
    traceSoft(context, blade.map(([x, y]): Corner => [side * (x * Math.cos(turn) - y * Math.sin(turn)), x * Math.sin(turn) + y * Math.cos(turn)]), 0.12, 0, 0.16 * reach, reach);
const traceHandle = (context: Paint, side: number, turn: number, reach: number) => {
    const [x, y] = [-side * Math.sin(turn + 0.26) * 0.64 * reach, (Math.cos(turn + 0.26) * 0.64 + 0.16) * reach];
    context.moveTo(x + reach * 0.27, y);
    context.arc(x, y, reach * 0.27, 0, Math.PI * 2);
};

const paintScissors = (context: Paint, reach: number, open: number) => {
    drawShadowOf(context, depths.slight, () => {
        for (const side of [-1, 1]) {
            traceBlade(context, side, open, reach);
            traceHandle(context, side, open, reach);
        }
    });
    for (const side of [-1, 1]) {
        context.beginPath();
        traceHandle(context, side, open, reach);
        context.lineWidth = reach * 0.22;
        context.strokeStyle = domed(context, terrain.lava, 0, reach * 0.7, reach * 0.7);
        context.stroke();
        context.beginPath();
        traceBlade(context, side, open, reach);
        context.fillStyle = domed(context, side > 0 ? "#ffffff" : terrain.cap, 0, -reach * 0.3, reach * 0.9);
        context.fill();
    }
    disc(context, terrain.slate, 0, reach * 0.16, reach * 0.12);
    disc(context, terrain.cap, -reach * 0.03, reach * 0.13, reach * 0.05);
};

const drawSign = (context: Paint, sign: Sign, x: number, y: number, reach: number, turned: number, now: number) => {
    context.save();
    context.translate(x, y);
    context.scale(Math.max(0.05, Math.abs(turned)), 1);
    if (sign === rock) paintRock(context, reach);
    else if (sign === paper) paintPaper(context, reach);
    else paintScissors(context, reach, 0.34 + 0.12 * Math.sin(now / 240));
    context.restore();
};

const chalk = (context: Paint, x: number, y: number, turn: number, tone: string, bold: number, paint: () => void) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    Object.assign(context, { strokeStyle: alpha(tone, bold), lineWidth: 6, lineCap: "round", lineJoin: "round" });
    context.beginPath();
    paint();
    context.stroke();
    context.restore();
};

const guide = { radius: 168, spot: (sign: number): Spot => [Math.cos(-Math.PI / 2 - (sign * Math.PI * 2) / 3) * 104, Math.sin(-Math.PI / 2 - (sign * Math.PI * 2) / 3) * 104] };
const guides: Point[] = [middle, { x: 400, y: 571 }, { x: 1520, y: 571 }, { x: 700, y: 571 }, { x: 1220, y: 571 }, { x: 960, y: 346 }, { x: 960, y: 796 }, { x: 400, y: 346 }, { x: 1520, y: 346 }, { x: 400, y: 796 }, { x: 1520, y: 796 }];
export const guideOf = (plan: Pick<Plan, "yard" | "turn">): { spot: Point; size: number } | null => {
    const roomy = (size: number) => guides.filter((spot) => !touchesAny(spot, guide.radius * size, solidsOf(plan))).map((spot) => ({ spot, size }));
    return [1, 0.8, 0.62].flatMap(roomy)[0] ?? null;
};

const paintGuide = (context: Paint, plan: Plan, bold = 0.42) => {
    const found = guideOf(plan);
    if (!found) return;
    context.save();
    context.translate(found.spot.x, found.spot.y);
    context.scale(found.size, found.size);
    context.globalCompositeOperation = "destination-out";
    if (bold > 0.5) disc(context, "#000000", 0, 0, guide.radius + 26);
    context.globalCompositeOperation = "source-over";
    disc(context, alpha(terrain.water, bold > 0.5 ? 0.42 : 0.5), 0, 0, guide.radius + 26);
    for (const [grown, width] of [[26, 7], [10, 3]]) ring(context, alpha(terrain.sail, bold + 0.08), width, 0, 0, guide.radius + grown);
    for (const sign of signs) {
        const [from, to] = [0.34, 1.66].map((along) => -Math.PI / 2 - ((sign - along / 2) * Math.PI * 2) / 3);
        const reach = guide.radius * 0.74;
        const at = (angle: number, out = reach): Spot => [Math.cos(angle) * out, Math.sin(angle) * out];
        context.strokeStyle = alpha(terrain.sail, bold * 0.95);
        context.lineWidth = 8;
        context.beginPath();
        context.arc(0, 0, reach, from, to - 0.12);
        context.stroke();
        line(context, alpha(terrain.sail, bold * 0.95), 8, [at(to - 0.24, reach - 17), at(to - 0.1), at(to - 0.24, reach + 17)]);
    }
    chalk(context, ...guide.spot(rock), 0, terrain.sail, bold, () => {
        traceSoft(context, [[-1, 0.5], [-0.84, -0.16], [-0.3, -0.78], [0.36, -0.7], [0.74, -0.16], [1.04, 0.44], [0.8, 0.8], [-0.76, 0.8]], 0.1, 0, 0, 43);
        context.moveTo(-12, -32);
        context.lineTo(2, -5);
        context.lineTo(31, -7);
        context.moveTo(2, -5);
        context.lineTo(-13, 16);
    });
    chalk(context, ...guide.spot(paper), -0.14, terrain.sail, bold, () => {
        traceSoft(context, sheet, 0.16, 0, 0, 40);
        for (const row of [-14, 2, 18]) {
            context.moveTo(-15, row);
            context.lineTo(15, row);
        }
    });
    chalk(context, ...guide.spot(scissors), 0, terrain.sail, bold, () => {
        for (const side of [-1, 1]) {
            traceBlade(context, side, 0.4, 40);
            traceHandle(context, side, 0.4, 40);
        }
    });
    context.restore();
};

const paintWindow = (context: Paint, x: number) => {
    block(context, terrain.capShade, x - 47, 12, 94, 84, 8);
    block(context, terrain.slate, x - 40, 18, 80, 72, 5);
    for (const [left, tone] of [[-36, terrain.ice], [3, terrain.glaze]] as const) block(context, tone, x + left, 22, 33, 64, 3);
    shape(context, alpha("#ffffff", 0.16), [[x - 34, 84], [x - 12, 24], [x - 2, 24], [x - 22, 84]], 4);
    block(context, terrain.capShade, x - 52, 92, 104, 9, 4);
};

const paintSchool = (context: Paint) => {
    const random = seeded(17);
    block(context, terrain.tile, 0, -20, boardWidth, 128, 0);
    for (let row = 0; row < 8; row++) for (let x = -30 + (row % 2) * 24; x < boardWidth; x += 48) if (random() < 0.6) block(context, alpha(pick(random, [terrain.timber, terrain.trunk, terrain.lava]), 0.22), x, -14 + row * 15, 44, 12, 4);
    for (const x of [270, 430, 590, 1330, 1490, 1650]) paintWindow(context, x);
    for (const x of [760, 1160]) for (const [tall, tone] of [[124, terrain.plaster], [0, terrain.capShade]] as const) block(context, tone, x - 22, tall ? -20 : 92, 44, tall || 14, 4);
    block(context, terrain.timber, 866, 0, 188, 108, 10);
    for (const side of [0, 1]) {
        block(context, terrain.gold, 876 + side * 87, 6, 81, 102, 8);
        block(context, terrain.ice, 886 + side * 87, 16, 61, 52, 6);
        disc(context, terrain.timber, side ? 972 : 948, 84, 5);
    }
    block(context, terrain.slab, 836, 104, 248, 14, 5);
    block(context, terrain.capShade, 820, 114, 280, 14, 5);
    for (let bush = 0; bush < 46; bush++) {
        const x = 20 + bush * 41 + between(random, -8, 8);
        if (x > 790 && x < 1130) continue;
        disc(context, pick(random, [terrain.canopy, terrain.crown, terrain.frond]), x, between(random, 108, 116), between(random, 18, 28), between(random, 12, 18));
        if (random() < 0.5) disc(context, pick(random, [terrain.bloom, terrain.sail, terrain.gold]), x + between(random, -10, 10), between(random, 102, 112), 3.4);
    }
};

const paintBike = (context: Paint, x: number, y: number, tone: string) => {
    for (const wheel of [-25, 25]) {
        ring(context, colours.chrome, 5, x + wheel, y - 17, 16);
        ring(context, terrain.capShade, 1.5, x + wheel, y - 17, 12);
        for (let spoke = 0; spoke < 4; spoke++) line(context, alpha(terrain.capShade, 0.6), 1, [[x + wheel + Math.cos(spoke * 0.785) * 12, y - 17 + Math.sin(spoke * 0.785) * 12], [x + wheel - Math.cos(spoke * 0.785) * 12, y - 17 - Math.sin(spoke * 0.785) * 12]]);
    }
    for (const tube of [[[-25, -17], [-10, -41]], [[-10, -41], [16, -40]], [[16, -40], [-3, -17]], [[-3, -17], [-25, -17]], [[-12, -46], [-3, -17]], [[25, -17], [15, -48]]]) line(context, tone, 5, tube.map(([alongX, up]): Spot => [x + alongX, y + up]));
    line(context, colours.chrome, 6, [[x - 20, y - 48], [x - 5, y - 48]]);
    line(context, colours.chrome, 4, [[x + 15, y - 49], [x + 22, y - 53], [x + 25, y - 47]]);
};

const swingAt = { x: 62, y: 372 };
const slideAt = { x: 1856, y: 420 };

const paintSwings = (context: Paint) => {
    const { x, y } = swingAt;
    shade(context, x, y + 4, 74, 22);
    for (const side of [-1, 1]) for (const back of [0, 1]) line(context, back ? terrain.trunk : terrain.plank, 9, [[x + side * 8, y - 168 + back * 10], [x + side * (54 - back * 16), y - back * 16]]);
    line(context, terrain.plank, 11, [[x - 22, y - 168], [x + 22, y - 160]]);
};

const paintSlide = (context: Paint) => {
    const { x, y } = slideAt;
    shade(context, x, y + 4, 70, 20);
    for (const side of [22, 44]) line(context, terrain.drift, 7, [[x + side, y - 132], [x + side, y]]);
    for (let rung = 0; rung < 6; rung++) line(context, terrain.capShade, 5, [[x + 22, y - 16 - rung * 20], [x + 44, y - 16 - rung * 20]]);
    line(context, terrain.gold, 26, [[x + 24, y - 122], [x + 6, y - 118], [x - 18, y - 36], [x - 50, y - 12]]);
    line(context, terrain.thatch, 12, [[x + 22, y - 124], [x + 4, y - 118], [x - 18, y - 40], [x - 48, y - 16]]);
    for (const side of [18, 48]) line(context, terrain.tile, 6, [[x + side, y - 128], [x + side, y - 154]]);
    line(context, terrain.tile, 6, [[x + 18, y - 154], [x + 48, y - 154]]);
};

const paintSandbox = (context: Paint) => {
    const random = seeded(5);
    const [x, y, wide, high] = [12, 640, 106, 232];
    block(context, terrain.plank, x, y, wide, high, 16);
    block(context, terrain.sand, x + 12, y + 12, wide - 24, high - 24, 10);
    for (let heap = 0; heap < 14; heap++) disc(context, alpha(pick(random, [terrain.lane, terrain.plaster]), 0.35), between(random, x + 26, x + wide - 26), between(random, y + 26, y + high - 26), between(random, 8, 20), between(random, 5, 10));
    for (const [castleX, castleY, size] of [[40, 700, 1], [76, 712, 0.8], [58, 722, 1.2]]) {
        block(context, terrain.crop, castleX - 13 * size, castleY - 24 * size, 26 * size, 26 * size, [5, 5, 3, 3]);
        disc(context, terrain.sand, castleX, castleY - 24 * size, 13 * size, 5 * size);
    }
    line(context, terrain.timber, 2, [[58, 694], [58, 668]]);
    shape(context, terrain.tile, [[58, 668], [76, 674], [58, 680]], 2);
    shape(context, terrain.macaw, [[36, 806], [78, 806], [71, 840], [43, 840]], 5);
    disc(context, terrain.glaze, 57, 806, 21, 7);
    disc(context, terrain.sand, 57, 806, 15, 4);
    line(context, terrain.tile, 7, [[84, 762], [98, 784]]);
};

const paintChalk = (context: Paint, plan: Plan, bold = 0.42) => {
    const guided = guideOf(plan);
    const drawing = (x: number, y: number, turn: number, tone: string, paint: () => void) => {
        const spot = { x, y };
        if (!touchesAny(spot, 84, solidsOf(plan)) && !(guided && apart(guided.spot, spot) < 84 + guide.radius * guided.size)) chalk(context, x, y, turn, tone, bold, paint);
    };
    drawing(330, 850, -0.32, terrain.sail, () => {
        for (const [box, side] of [[0, 0], [1, -0.5], [1, 0.5], [2, 0], [3, -0.5], [3, 0.5], [4, 0]]) context.roundRect(box * 50, side * 50 - 25, 48, 48, 8);
    });
    drawing(420, 316, 0.1, colours.warning, () => {
        context.arc(0, 0, 38, 0, Math.PI * 2);
        for (let ray = 0; ray < 12; ray++) {
            const angle = (ray * Math.PI) / 6;
            context.moveTo(Math.cos(angle) * 52, Math.sin(angle) * 52);
            context.lineTo(Math.cos(angle) * (ray % 2 ? 66 : 76), Math.sin(angle) * (ray % 2 ? 66 : 76));
        }
        context.moveTo(17, 10);
        context.arc(0, 8, 17, 0.1, Math.PI - 0.1);
        for (const eye of [-13, 13]) {
            context.moveTo(eye, -10);
            context.lineTo(eye, -9);
        }
    });
    drawing(1500, 850, 0.12, terrain.bloom, () => {
        for (let turn = 0; turn <= 60; turn++) context.lineTo(Math.cos(turn / 4.2) * (4 + turn * 0.78), -24 + Math.sin(turn / 4.2) * (4 + turn * 0.78));
        context.moveTo(-58, 26);
        context.quadraticCurveTo(0, 34, 66, 26);
        context.quadraticCurveTo(84, 12, 78, -22);
        for (const horn of [66, 92]) {
            context.moveTo(78, -22);
            context.lineTo(horn, -46);
        }
    });
    drawing(1520, 330, -0.14, terrain.sail, () => {
        context.roundRect(-40, -16, 80, 62, 5);
        context.moveTo(-54, -14);
        context.lineTo(0, -62);
        context.lineTo(54, -14);
        context.roundRect(-11, 14, 22, 32, 4);
        for (const pane of [-33, 17]) context.roundRect(pane, -4, 16, 16, 3);
    });
    drawing(690, 250, 0.2, terrain.bloom, () => {
        for (let petal = 0; petal < 6; petal++) {
            const angle = (petal * Math.PI) / 3;
            context.moveTo(Math.cos(angle) * 22 + 13, Math.sin(angle) * 22);
            context.arc(Math.cos(angle) * 22, Math.sin(angle) * 22, 13, 0, Math.PI * 2);
        }
        context.moveTo(0, 38);
        context.quadraticCurveTo(12, 62, 2, 88);
    });
    drawing(1220, 884, 0, terrain.sail, () => {
        for (const bar of [-18, 18]) for (const across of [true, false]) {
            context.moveTo(across ? -54 : bar, across ? bar : -54);
            context.lineTo(across ? 54 : bar, across ? bar : 54);
        }
        for (const [x, y] of [[-36, -36], [0, 0], [36, -36]]) {
            context.moveTo(x - 9, y - 9);
            context.lineTo(x + 9, y + 9);
            context.moveTo(x + 9, y - 9);
            context.lineTo(x - 9, y + 9);
        }
        for (const [x, y] of [[0, -36], [-36, 36]]) {
            context.moveTo(x + 10, y);
            context.arc(x, y, 10, 0, Math.PI * 2);
        }
    });
};

const floors: [base: string, tint: string, ...patches: string[]][] = [
    [terrain.shoal, terrain.tile, terrain.ice, terrain.water, terrain.shallows],
    [terrain.grass, terrain.gold, terrain.meadow, terrain.canopy, terrain.field],
    [terrain.timber, terrain.sail, terrain.trunk, terrain.lane, terrain.ruin],
    [terrain.cliff, terrain.macaw, terrain.slate, terrain.shade, terrain.pack],
];

const paintLines = (context: Paint, lines: Lines, tint: string) => {
    const [across, down] = [court.right - court.left, court.bottom - court.top];
    const both = (paint: (at: (x: number) => number, side: number) => void) => {
        for (const side of [0, 1]) paint((x) => (side ? boardWidth - x : x), side);
    };
    const box = (at: (x: number) => number, from: number, to: number, high: number) => [Math.min(at(from), at(to)), middle.y - high / 2, to - from, high] as const;
    const arc = (x: number, radius: number, from: number, to: number, side: number) => {
        context.beginPath();
        context.arc(x, middle.y, radius, side ? Math.PI - to : from, side ? Math.PI - from : to);
    };
    Object.assign(context, { strokeStyle: alpha(terrain.sail, 0.5), lineWidth: 7 });
    if (lines !== "track") frame(context, court.left + 32, court.top + 30, across - 64, down - 60, 26);
    if (lines === "court" || lines === "pitch") {
        line(context, alpha(terrain.sail, 0.5), 7, [[middle.x, court.top + 30], [middle.x, court.bottom - 30]]);
        ring(context, alpha(terrain.sail, 0.5), 7, middle.x, middle.y, 150);
    }
    if (lines === "court") both((at, side) => {
        block(context, alpha(tint, 0.34), ...box(at, 162, 342, 240), 10);
        context.fillStyle = alpha(tint, 0.2);
        arc(at(342), 78, -Math.PI / 2, Math.PI / 2, side);
        context.fill();
        frame(context, ...box(at, 162, 342, 240), 10);
        for (const [x, radius, half] of [[342, 78, Math.PI / 2], [190, 366, Math.PI * 0.38]]) {
            arc(at(x), radius, -half, half, side);
            context.stroke();
        }
    });
    if (lines === "pitch") both((at, side) => {
        block(context, alpha(tint, 0.16), ...box(at, 162, 400, 480), 10);
        for (const [to, high] of [[400, 480], [252, 240]]) frame(context, ...box(at, 162, to, high), 10);
        disc(context, alpha(terrain.sail, 0.5), at(330), middle.y, 8);
        arc(at(330), 120, -0.95, 0.95, side);
        context.stroke();
    });
    if (lines === "track") {
        for (const lane of [0, 1, 2, 3]) frame(context, court.left + 24 + lane * 46, court.top + 22 + lane * 46, across - 48 - lane * 92, down - 44 - lane * 92, 330 - lane * 46);
        for (let row = 0; row < 4; row++) for (let lane = 0; lane < 12; lane++) if ((row + lane) % 2) block(context, alpha(terrain.sail, 0.5), middle.x - 24 + row * 12, court.top + 22 + lane * 11.5, 12, 11.5, 2);
    }
    if (lines === "squares") for (let square = 0; square < 10; square++) {
        const [x, y, wideCell, highCell] = [court.left + 32 + (square % 5) * ((across - 64) / 5), court.top + 30 + Math.floor(square / 5) * ((down - 60) / 2), (across - 64) / 5, (down - 60) / 2];
        if ((square + Math.floor(square / 5)) % 2) block(context, alpha(tint, 0.2), x + 4, y + 4, wideCell - 8, highCell - 8, 18);
        frame(context, x, y, wideCell, highCell, 20);
    }
};

const paintCourt = (context: Paint, { yard, ground }: Plan) => {
    const random = seeded(29);
    const [base, tint, ...patches] = floors[ground];
    const [across, down] = [court.right - court.left, court.bottom - court.top];
    block(context, base, court.left, court.top, across, down, 46);
    context.save();
    context.beginPath();
    context.roundRect(court.left, court.top, across, down, 46);
    context.clip();
    for (let patch = 0; patch < 60; patch++) disc(context, alpha(pick(random, patches), 0.16), between(random, 100, 1820), between(random, 130, 1010), between(random, 60, 200), between(random, 30, 90), between(random, -0.4, 0.4));
    for (let speck = 0; speck < 900; speck++) disc(context, alpha(random() < 0.5 ? terrain.cap : colours.chrome, 0.1), between(random, 130, 1790), between(random, 142, 1000), between(random, 0.8, 2));
    context.restore();
    paintLines(context, yards[yard].lines, tint);
    for (const [from, bend, to] of [[[560, 140], [590, 200], [548, 262]], [[1370, 1000], [1330, 930], [1388, 880]], [[130, 760], [190, 742], [214, 790]], [[1790, 300], [1730, 330], [1700, 296]]] as const) line(context, alpha(colours.chrome, 0.3), strokes.thin, [from, bend, to]);
};

const toys = [terrain.tile, terrain.gold, terrain.macaw, terrain.leaf, terrain.bloom];

const paintRound = (context: Paint, random: Random, { kind, x, y }: Solid, radius: number) => {
    const at = (angle: number, far: number): Spot => [x + Math.cos(angle) * radius * far, y + Math.sin(angle) * radius * far];
    shade(context, x, y, radius * 1.16, radius * 1.16, 0, 0.42);
    if (kind === "dome") {
        disc(context, alpha(colours.chrome, 0.24), x, y, radius);
        for (let spoke = 0; spoke < 10; spoke++) line(context, toys[spoke % 5], 8, [at((spoke * Math.PI) / 5, 0.1), at((spoke * Math.PI) / 5, 0.96)]);
        for (const [far, width, tone] of [[0.96, 11, terrain.tile], [0.68, 9, terrain.gold], [0.38, 9, terrain.macaw]] as const) {
            ring(context, tone, width, x, y, radius * far);
            for (let knot = 0; knot < 10; knot++) disc(context, terrain.cap, ...at((knot * Math.PI) / 5, far), 7);
        }
        disc(context, terrain.cap, x, y, 12);
    } else if (kind === "planter") {
        disc(context, terrain.slab, x, y, radius);
        ring(context, terrain.plaster, 5, x, y, radius - 5);
        disc(context, terrain.timber, x, y, radius - 10);
        for (let leaf = 0; leaf < 12; leaf++) {
            const [spot, size] = [at(leaf * 2.4, 0.62 * Math.sqrt(leaf / 12)), radius * between(random, 0.24, 0.34)];
            disc(context, pick(random, [terrain.crown, terrain.frond, terrain.pine]), ...spot, size);
            disc(context, alpha(terrain.leaf, 0.55), spot[0] - size * 0.3, spot[1] - size * 0.34, size * 0.5);
        }
        for (let blossom = 0; blossom < 10; blossom++) disc(context, pick(random, [terrain.bloom, terrain.sail]), ...at(random() * 7, random() * 0.66), 5);
    } else if (kind === "tyres") {
        disc(context, colours.chrome, x, y, radius);
        for (let tread = 0; tread < 18; tread++) line(context, terrain.cliff, 4, [at((tread * Math.PI) / 9, 0.82), at((tread * Math.PI) / 9, 0.96)]);
        ring(context, terrain.slate, 6, x, y, radius * 0.66);
        disc(context, terrain.shade, x, y, radius * 0.44);
        disc(context, pick(random, toys), x, y, radius * 0.2);
    } else if (kind === "pool") {
        for (let bead = 0; bead < 16; bead++) disc(context, bead % 2 ? terrain.sail : terrain.bloom, ...at((bead * Math.PI) / 8, 0.88), radius * 0.17 + 2);
        ring(context, terrain.gold, 9, x, y, radius * 0.76);
        disc(context, terrain.cascade, x, y, radius * 0.74);
        disc(context, terrain.surf, x - radius * 0.08, y - radius * 0.1, radius * 0.5);
        for (const [angle, far, wide] of [[0.5, 0.4, 0.2], [2.6, 0.46, 0.26], [4.2, 0.4, 0.2]]) ring(context, alpha(terrain.cap, 0.4), strokes.thin, ...at(angle, far), radius * wide, radius * wide * 0.6);
        const [duckX, duckY] = at(5.4, 0.34);
        disc(context, terrain.thatch, duckX, duckY, 17, 13);
        disc(context, terrain.thatch, duckX + 12, duckY - 7, 9);
        disc(context, terrain.lava, duckX + 22, duckY - 6, 6, 4);
    } else disc(context, terrain.drift, x, y, radius);
};

const paintLong = (context: Paint, random: Random, kind: Kind, box: Rectangle) => {
    const { x, y, width, height } = box;
    const [flat, span] = [width > height, Math.max(width, height)];
    const along = (from: number, side: number, long: number, thick: number) => (flat ? [x + from, y + side, long, thick] : [x + side, y + from, thick, long]) as [number, number, number, number];
    const thick = Math.min(width, height);
    shadeLong(context, box);
    if (kind === "hedge") paintHedge(context, random, box);
    else if (kind === "bench") {
        for (const foot of [12, span - 24]) block(context, colours.chrome, ...along(foot, -3, 12, thick + 6), 4);
        for (let slat = 0; slat < 3; slat++) block(context, slat % 2 ? terrain.thatch : terrain.plank, ...along(0, slat * (thick / 3) + 1, span, thick / 3 - 2), 5);
    } else if (kind === "bricks") {
        block(context, terrain.timber, x, y, width, height, 10);
        for (let row = 0; row < 2; row++) for (let brick = 0; brick < span; brick += 32) {
            const [from, to] = [Math.max(2, brick + (row ? -14 : 2)), Math.min(span - 2, brick + (row ? 14 : 30))];
            if (to - from > 8) block(context, pick(random, [terrain.tile, terrain.tile, terrain.lava, terrain.trunk]), ...along(from, 3 + (row * thick) / 2, to - from, thick / 2 - 5), 5);
        }
    } else if (kind === "table") {
        block(context, terrain.macaw, x, y, width, height, 10);
        Object.assign(context, { strokeStyle: terrain.sail, lineWidth: 5 });
        frame(context, x + 7, y + 7, width - 14, height - 14, 6);
        line(context, alpha(terrain.sail, 0.7), strokes.thin, [[x + 8, y + height / 2], [x + width - 8, y + height / 2]]);
        block(context, terrain.capShade, x + width / 2 - 4, y - 6, 8, height + 12, 4);
        const [batX, batY] = [x + width * between(random, 0.14, 0.3), y + height * between(random, 0.3, 0.7)];
        line(context, terrain.plank, 8, [[batX, batY], [batX + 22, batY + 12]]);
        disc(context, terrain.tile, batX, batY, 14);
        disc(context, terrain.sail, x + width * 0.74, y + height * between(random, 0.25, 0.75), 6);
    } else if (kind === "sandpit") {
        block(context, terrain.plank, x, y, width, height, 16);
        block(context, terrain.sand, x + 13, y + 13, width - 26, height - 26, 10);
        for (let heap = 0; heap < 12; heap++) disc(context, alpha(pick(random, [terrain.lane, terrain.plaster]), 0.35), ...inside(box, random, 34), between(random, 10, 24), between(random, 6, 12));
        const [castleX, castleY] = inside(box, random, 62);
        for (const side of [-26, 26]) for (const back of [-20, 16]) disc(context, terrain.crop, castleX + side, castleY + back, 13);
        block(context, terrain.crop, castleX - 26, castleY - 20, 52, 36, 6);
        disc(context, terrain.thatch, castleX, castleY - 2, 15);
        shape(context, terrain.tile, [[castleX, castleY - 4], [castleX + 20, castleY - 12], [castleX, castleY - 20]], 2);
        disc(context, pick(random, toys), x + width - 40, y + height - 36, 14);
        disc(context, terrain.lane, x + width - 40, y + height - 36, 9);
    } else if (kind === "tube") {
        block(context, terrain.rock, x, y, width, height, 14);
        block(context, terrain.capShade, ...along(4, thick * 0.12, span - 8, thick * 0.34), 10);
        for (const end of [5, span - 25]) block(context, terrain.crag, ...along(end, 0, 20, thick), 8);
        for (let paint = 0; paint < 3; paint++) disc(context, alpha(toys[paint], 0.8), x + (flat ? width * (0.3 + paint * 0.2) : width * 0.56), y + (flat ? height * 0.56 : height * (0.3 + paint * 0.2)), 11, 8, random());
    } else {
        const tone = pick(random, toys);
        block(context, tone, x, y, width, height, 12);
        block(context, alpha("#ffffff", 0.2), x + 8, y + 8, width - 16, height - 16, 8);
        drawText(context, pick(random, ["A", "B", "C", "X", "Y", "Z", "7", "3"]), x + width / 2, y + height / 2, { size: sizes.heading, weight: 700, colour: colours.text, align: "center" });
    }
};

const drawRoundabouts = (context: Paint, view: Plan, now: number) => {
    for (const { kind, x, y, radius } of solidsOf(view)) {
        if (kind !== "roundabout" || radius == null) continue;
        const turn = Math.sin(now / 5200 + x) * 5;
        for (let slice = 0; slice < 8; slice++) {
            context.fillStyle = slice % 2 ? "#f2ead6" : ["#e8705a", "#f2b93b", "#5fa8ec", "#6cc070"][slice / 2];
            context.beginPath();
            context.moveTo(x, y);
            context.arc(x, y, radius - 6, turn + (slice * Math.PI) / 4, turn + ((slice + 1) * Math.PI) / 4 + 0.02);
            context.fill();
        }
        for (let bar = 0; bar < 4; bar++) {
            const angle = turn + (bar * Math.PI) / 2 + 0.39;
            const at = (far: number, side: number): Spot => [x + Math.cos(angle + side) * radius * far, y + Math.sin(angle + side) * radius * far];
            line(context, terrain.drift, 7, [at(0.5, -0.4), at(0.74, 0), at(0.5, 0.4)]);
        }
        ring(context, alpha(colours.chrome, 0.3), strokes.ring, x, y, radius - 6);
        disc(context, domed(context, terrain.cap, x, y, radius * 0.2), x, y, radius * 0.2);
    }
};

const paintPencils = (context: Paint) => {
    const tones = [terrain.gold, terrain.tile, terrain.macaw, terrain.leaf, terrain.bloom, terrain.sail];
    for (const bar of [1040, 1066]) block(context, terrain.plank, 0, bar, boardWidth, 9, 3);
    for (let pencil = 0; pencil < 49; pencil++) {
        const [x, top] = [20 + pencil * 40, 1030 + Math.sin(pencil * 1.7) * 5];
        shape(context, terrain.plaster, [[x - 11, top + 2], [x, top - 18], [x + 11, top + 2]], 5);
        disc(context, tones[(pencil * 5) % 6], x, top - 11, 3.4, 4.6);
        block(context, tones[(pencil * 5) % 6], x - 11, top, 22, 80, 4);
        block(context, alpha("#ffffff", 0.18), x - 7, top + 3, 5, 76, 2);
    }
};

const paintPlayground = (context: Paint, plan: Plan) => {
    const random = seeded(8 + plan.yard);
    flood(context, terrain.cliff);
    for (let slab = 0; slab < 70; slab++) disc(context, alpha(pick(random, [terrain.slate, terrain.shade, terrain.pack]), 0.3), random() * boardWidth, random() * boardHeight, between(random, 40, 130), between(random, 20, 60));
    block(context, terrain.grass, 0, 100, 118, 330, [0, 30, 30, 0]);
    block(context, terrain.grass, 1802, 126, 118, 340, [30, 0, 0, 30]);
    paintSchool(context);
    paintCourt(context, plan);
    paintChalk(context, plan);
    paintGuide(context, plan);
    paintSwings(context);
    paintSlide(context);
    paintSandbox(context);
    for (const [x, y, size] of [[1868, 628, 1.5], [1846, 816, 1.25], [1890, 980, 1.6], [36, 560, 1.1], [44, 990, 1.2]]) oak(context, x, y, size);
    for (const [x, tone] of [[180, terrain.macaw], [1716, terrain.leaf], [1790, terrain.tile]] as const) paintBike(context, x, 138, tone);
    for (const x of [690, 1228]) {
        for (const leg of [-34, 28]) block(context, colours.chrome, x + leg, 116, 6, 20, 2);
        for (const slat of [100, 111]) block(context, terrain.plank, x - 44, slat, 88, 8, 3);
    }
    for (const solid of solidsOf(plan)) {
        if (solid.radius == null) paintLong(context, random, solid.kind, solid);
        else paintRound(context, random, solid, solid.radius);
    }
    paintPencils(context);
    flood(context, fadeDown(context, 0, boardHeight, alpha(colours.warning, 0.1), alpha(colours.warning, 0.02), alpha(terrain.water, 0.16)));
    vignette(context, 0.3);
};

const paintMarks = (context: Paint, plan: Plan) => {
    paintLines(context, yards[plan.yard].lines, floors[plan.ground][1]);
    paintChalk(context, plan, 0.7);
    paintGuide(context, plan, 0.8);
};

const drawClouds = (context: Paint, now: number) => {
    for (const [pace, y, wide, high] of [[46, 390, 540, 185], [31, 790, 600, 200]]) shade(context, ((now * pace) / 1000 + y * 3) % 3520 - 800, y, wide, high, -0.1, 0.11);
};

const drawSwingSeats = (context: Paint, now: number) => {
    for (const [back, turn] of [[1, Math.sin(now / 620) * 0.28], [0, Math.sin(now / 560 + 1.4) * 0.2]]) {
        const top: Spot = [swingAt.x + (back ? -13 : 13), swingAt.y - 162 + (back ? 0 : 4)];
        const seat: Spot = [top[0] + Math.sin(turn) * 124, top[1] + Math.cos(turn) * 124];
        line(context, terrain.capShade, strokes.thin, [top, seat]);
        line(context, terrain.lava, 9, [[seat[0] - 14, seat[1] + turn * -10], [seat[0] + 14, seat[1] + turn * 10]]);
    }
};

const sparrows: Spot[] = [[300, 130], [336, 136], [1420, 132], [1824, 556], [92, 606]];
const drawSparrows = (context: Paint, now: number) => {
    for (const [index, [home, y]] of sparrows.entries()) {
        const beat = now / 700 + index * 1.7;
        const hop = Math.abs(Math.sin(beat * Math.PI)) * (Math.floor(beat) % 3 ? 0 : 9);
        const peck = Math.floor(beat) % 3 === 1 ? Math.max(0, Math.sin(beat * Math.PI * 2)) * 4 : 0;
        const [x, faces] = [home + Math.sin(beat / 3) * 14, Math.cos(beat / 3) > 0 ? 1 : -1];
        shade(context, x, y + 7, 9, 3);
        line(context, terrain.timber, 4, [[x - faces * 7, y - hop], [x - faces * 15, y - 3 - hop]]);
        disc(context, terrain.trunk, x, y - hop, 9, 6.5);
        disc(context, terrain.plaster, x + faces * 3, y + 2 - hop, 5, 3.5);
        disc(context, terrain.timber, x + faces * 8, y - 6 - hop + peck, 5);
        disc(context, terrain.gold, x + faces * 13, y - 5 - hop + peck, 2.6, 1.6);
        disc(context, colours.chrome, x + faces * 9, y - 7 - hop + peck, 1.1);
    }
};

const signReach = 27;
const signAbove = 60;
const signOver = (y: number): number => signAbove + (tagHeight + 4) * clamp((y - 844) / 60, 0, 1);
const flipFor = 400;

const faces = new Map<number, { sign: Sign; was: Sign; at: number }>();
const faceOf = (slot: number, sign: Sign, turned: number, now: number): Sign => {
    const face = faces.get(slot);
    if (face?.sign !== sign) faces.set(slot, { sign, was: face?.sign ?? sign, at: now });
    const { was, at } = faces.get(slot)!;
    return turned >= 0 && turned < 0.25 && Math.abs(now - at) < flipFor ? was : sign;
};

export default {
    id: "rockPaperScissors",
    title: "Rock Paper Scissors",
    rules: ["Catch whoever your sign beats", "Green you can catch and red catches you"],
    blurb: "Catch who you beat and flee others",
    track: "chase",
    mouse: "run",
    air: "leaves",
    level: true,
    twists: "all",
    golden: "points",
    noticeTop: belowCue,

    start: (slots, random, goAt, _, away) => {
        const plan = { yard: Math.floor(random() * yards.length), turn: Math.floor(random() * 4), ground: Math.floor(random() * grounds) };
        return {
            ...plan,
            random,
            slots,
            endsAt: goAt + length,
            starts: startsOf(shuffle(random, slots), plan),
            signs: deal(random, slots, away),
            next: null,
            every: everyFor(slots.length),
            dealAt: goAt + everyFor(slots.length),
            warned: false,
            safe: {},
            stunned: {},
            points: zeros(slots),
            lastBy: {},
            paybacks: zeros(slots),
            catches: [],
            pauses: {},
        };
    },

    tick: (game, now, positions, lags, effects) => {
        const seen = now - mostBehind(lags, game.slots, judgeMost);
        const present = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        if (!game.warned && present.length > 1 && present.every((slot) => game.signs[slot] === game.signs[present[0]])) game.dealAt = Math.min(game.dealAt, Math.round(now) + warnFor);
        if (!game.warned && now >= game.dealAt - warnFor && game.dealAt < game.endsAt) {
            game.warned = true;
            effects.push({ kind: "sound", name: "whistle", at: game.dealAt - toldAhead }, { kind: "sound", name: "flip", at: game.dealAt });
        }
        if (game.warned && !game.next && now >= game.dealAt - lead) game.next = deal(game.random, game.slots, game.away, game.signs);
        if (game.next && seen >= game.dealAt) Object.assign(game, { signs: game.next, next: null, warned: false, dealAt: game.dealAt + game.every });
        game.catches = game.catches.filter((each) => now < each.at + popFor);
        const reached = present.flatMap((by) =>
            present.flatMap((victim) => {
                const off = beats(game.signs[by], game.signs[victim]) ? apart(contactOf(positions[by]!, positions[victim]!), positions[victim]!) : Infinity;
                return off < touchDistance ? [{ by, victim, off }] : [];
            }),
        );
        for (const { by, victim } of reached.sort((one, other) => one.off - other.off)) {
            if (!beats(game.signs[by], game.signs[victim]) || now < (game.stunned[by] ?? 0) || seen < safeUntil(game, victim, seen)) continue;
            const [from, to] = [positions[by]!, positions[victim]!];
            const span = apart(from, to) || 1;
            game.signs[victim] = strongerThan(game.signs[by]);
            game.safe[victim] = Math.round(now) + safeFor;
            game.stunned[victim] = Math.round(now) + stunFor;
            game.points[by] += 1;
            if (game.lastBy[by] === victim) {
                game.paybacks[by] += 1;
                delete game.lastBy[by];
            }
            game.lastBy[victim] = by;
            game.catches.push({ by, slot: victim, x: Math.round(to.x), y: Math.round(to.y), at: Math.round(now) });
            effects.push({ kind: "push", slot: victim, x: ((to.x - from.x) / span) * bumpSpeed, y: ((to.y - from.y) / span) * bumpSpeed }, { kind: "stun", slot: victim, until: now + stunFor });
            effects.push({ kind: "sound", name: "tag", slot: by }, { kind: "sound", name: "drop", slot: victim });
        }
        for (const sign of signs) for (const { victim } of bump(present.filter((slot) => game.signs[slot] === sign), positions, game.pauses, now, effects)) game.stunned[victim] = Math.round(now) + shoveStun;
    },

    view: (game, now) => {
        const here = (bySlot: Signs): Signs => Object.fromEntries(Object.entries(bySlot).filter(([slot]) => game.slots.includes(Number(slot)) && !game.away?.has(Number(slot))));
        return {
            yard: game.yard,
            turn: game.turn,
            ground: game.ground,
            endsAt: game.endsAt,
            starts: game.starts,
            signs: here(game.signs),
            next: game.next && here(game.next),
            every: game.every,
            dealAt: game.dealAt,
            safe: Object.fromEntries(Object.entries(game.safe).filter(([, until]) => until! > now)),
            points: game.points,
            catches: game.catches,
        };
    },

    marks: (game, now): Marks => Object.fromEntries(game.slots.filter((slot) => now < (game.stunned[slot] ?? 0)).map((slot) => [slot, { stunned: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls: [...walls, ...solidsOf(view)], dash: { factor: dashFactor, cooldown } }),

    bot: (view, page) => nowAndThen(page, () => {
        const { slot, now, at, positions, luck } = page;
        const [beat, solids] = [Math.floor(now / 600), solidsOf(view)];
        const away = { x: court.left + 120 + luck(`x ${beat}`) * (court.right - court.left - 240), y: court.top + 120 + luck(`y ${beat}`) * (court.bottom - court.top - 240) };
        const roundTo = (target: Point, dash?: boolean) => ({ ...wayRound(at, target, solids, walls), dash });
        const dealt = dealtAt(view, now);
        if (now < dealt + 250 + luck(`late ${dealt}`) * 450 || luck(`rest ${beat}`) < 0.12) return roundTo(away);
        const held = signsAt(view, now);
        const nearest = (wanted: (other: number) => boolean) => Object.keys(held).map(Number).flatMap((other) => (other !== slot && positions[other] && wanted(other) ? [positions[other]] : [])).sort((one, other) => apart(one, at) - apart(other, at))[0];
        const prey = nearest((other) => beats(held[slot], held[other]) && now >= safeUntil(view, other, now) - 300);
        const hunter = nearest((other) => beats(held[other], held[slot]));
        if (hunter && apart(hunter, at) < 250 && !(prey && apart(prey, at) < apart(hunter, at) * 0.7)) {
            const angle = Math.atan2(at.y - hunter.y, at.x - hunter.x) + (luck(`turn ${beat}`) - 0.5) * 1.4;
            const flee = { x: at.x + Math.cos(angle) * 300, y: at.y + Math.sin(angle) * 300 };
            const cornered = flee.x < court.left || flee.x > court.right || flee.y < court.top || flee.y > court.bottom || touchesAny(flee, runnerRadius, solids);
            return roundTo(cornered ? away : flee, apart(hunter, at) < 150 && luck(`dash ${beat}`) < 0.4);
        }
        return prey ? roundTo({ x: prey.x + (luck(`aim ${beat}`) - 0.5) * 50, y: prey.y }, apart(prey, at) < 240 && luck(`dash ${beat}`) < 0.55) : roundTo(away);
    }),

    draw: (context, view, page) => {
        const { now } = page;
        const key = `${view.yard} ${view.turn} ${view.ground}`;
        if (!drawYard(context, { solids: solidsOf(view), key, ground: view.ground, endsAt: view.endsAt }, now, (print) => paintMarks(print, view))) {
            drawLayer(context, "rockPaperScissors", key, (layer) => paintPlayground(layer, view));
            drawRoundabouts(context, view, now);
            drawSwingSeats(context, now);
            drawSparrows(context, now);
        }
        drawClouds(context, now);
        const [held, dealt] = [signsAt(view, now), dealtAt(view, now)];
        const mine = page.you === undefined ? undefined : held[page.you];
        const warning = now < view.dealAt && now >= view.dealAt - warnFor && view.dealAt < view.endsAt;
        for (const [key, sign] of yoursLast(held, page.you)) {
            const slot = Number(key);
            const spot = page.positions?.[slot];
            if (!spot) continue;
            const safeLeft = safeUntil(view, slot, now) - now;
            const prey = mine !== undefined && beats(mine, sign) && safeLeft <= 0;
            const hunter = mine !== undefined && beats(sign, mine) && now >= safeUntil(view, page.you!, now);
            for (const [role, isOn, colour, tint] of [["prey", prey, colours.good, colours.goodTonal], ["hunter", hunter, colours.danger, colours.dangerTonal]] as const) {
                context.globalAlpha = smooth(glideOf(`${role} ${slot}`, isOn, now));
                if (context.globalAlpha) drawZone(context, spot.x, spot.y, runnerRadius + ringGap + strokes.bold + 2 * Math.sin(now / 160), colour, tint);
            }
            context.globalAlpha = 1;
            drawShield(context, slot, now + safeLeft, now, spot.x, spot.y, runnerRadius + ringGap);
            const turnedAt = Math.max(dealt, ...view.catches.filter((each) => each.slot === slot).map((each) => each.at));
            const turned = (now - turnedAt) / flipFor;
            const y = spot.y - signOver(spot.y) + Math.sin(now / 320 + slot * 1.7) * 2.5;
            aloft(context, spot.x, y, signReach * 0.8, signOver(spot.y));
            drawSign(context, faceOf(slot, sign, turned, now), spot.x, y, signReach * (turned >= 0 && turned < 1 ? 1 + 0.35 * Math.sin(turned * Math.PI) : 1), turned >= 0 && turned < 1 ? Math.cos(turned * Math.PI * 2) : 1, now + slot * 300);
            if (warning) drawProgressRing(context, spot.x, y, signReach, (view.dealAt - now) / warnFor, colours.warning);
        }
        for (const { by, x, y, at } of view.catches) {
            drawBurst(context, x, y, 90, lookOf(by).colour, (now - at) / popFor);
            drawPop(context, "+1", x, y - signOver(y) - signReach, now - at, lookOf(by).colour);
        }
        context.globalAlpha = ease((view.dealAt - now) / fadeFor);
        if (warning) drawSoon(context, "New Signs for Everyone", view.dealAt - now, warnFor);
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Grudge Holder",
        lines: ["Never forgets who caught them", "Revenge is best served running"],
        lowest: false,
        entries: game.slots.filter((slot) => game.paybacks[slot] > 0).map((slot) => ({ slot, value: game.paybacks[slot], text: countText(game.paybacks[slot], "Payback") })),
    }),
} satisfies MiniGame<RockPaperScissorsGame, RockPaperScissorsView>;

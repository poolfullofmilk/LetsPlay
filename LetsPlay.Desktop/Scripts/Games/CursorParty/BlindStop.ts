import type { Control, Effect, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded } from "../Random.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { block, cloud, disc, fadeDown, house, line, oak, pool, shadow, shape, smoke, stone, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawResultCards, drawRound, drawText, ease, fadeFor, markers, revealFor, shownFor, sizes, strokes, terrain } from "../Theme.ts";
import { pointsOf } from "./QuickDraw.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// One Round At A Time, Its Start Announced Ahead
export interface BlindStopGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    roundStart: number;
    startAt: number;
    arriveAt: number;
    flagX: number;
    fogX: number;
    announced: boolean;
    endedAt: number | null;

    // Each Stop's Error In Ms, Late Positive, Early Negative
    stops: BySlot;
    nextAt: number;
    totals: BySlot;
    best: { [slot: number]: number | undefined };
}

export interface BlindStopView {
    endsAt: null;
    round: number;
    roundStart: number;
    flagX: number;
    fogX: number;
    startAt: number | null;
    arriveAt: number | null;
    endedAt: number | null;
    stops: BySlot;
    totals: BySlot;
}

export const rounds = 6;

// The Ball Rests On The Start Line, Then Rolls 2.5 To 4.5 S To The Flag
export const readyFor = 1200;
export const travelFrom = 2500;
export const travelTo = 4500;

// Announced Ahead, So Every Page Starts It At Once
export const startLead = 200;

// Fog From 45 To 55% Of The Way, From Round 4 Only 30 To 40%
export const fogEarly: [number, number] = [0.45, 0.55];
export const fogLate: [number, number] = [0.3, 0.4];

// Clicks Count Up To 2 S After The Arrival, Plus 150 Ms On Their Way
export const lateFor = 2000;
export const grace = 150;
export const resultFor = revealFor;

// The Track Across The Middle, Flag Anywhere On Its Right Part
export const startX = 240;
export const flagFrom = 1180;
export const flagTo = 1600;
const laneLeft = 160;
const laneRight = 1760;
const trackY = 540;
const laneHeight = 112;
const laneTop = trackY - laneHeight / 2;
const ballRadius = 24;
const fogEdge = 160;
const flagHeight = 104;
const pointer: Control = { mode: "point" };
const middle = boardWidth / 2;
const statusY = 680;

export const roundOf = (random: Random, round: number, now: number) => {
    const flagX = Math.round(between(random, flagFrom, flagTo));
    const travel = between(random, travelFrom, travelTo);
    const [low, high] = round <= 3 ? fogEarly : fogLate;
    const fogX = Math.round(startX + between(random, low, high) * (flagX - startX));
    const startAt = Math.round(now + readyFor);
    return { roundStart: now, startAt, arriveAt: Math.round(startAt + travel), flagX, fogX, announced: false, endedAt: null, stops: {} };
};

// Where The Ball Rolls At A Moment, On The Start Line Until It Starts
export const ballAt = (view: Pick<BlindStopView, "flagX" | "startAt" | "arriveAt">, now: number): number => {
    if (view.startAt === null || view.arriveAt === null || now <= view.startAt) return startX;
    return Math.min(laneRight - ballRadius, startX + ((view.flagX - startX) * (now - view.startAt)) / (view.arriveAt - view.startAt));
};

// Where The Ball Was At A Stop, Its Error In Ms From The Flag
export const stopX = (view: Pick<BlindStopView, "flagX" | "startAt" | "arriveAt">, error: number): number => {
    const speed = view.startAt === null || view.arriveAt === null ? 0 : (view.flagX - startX) / (view.arriveAt - view.startAt);
    return Math.min(laneRight - ballRadius, Math.max(laneLeft + ballRadius, view.flagX + error * speed));
};

// Late Reads +120 Ms, Early -80 Ms
export const errorText = (error: number): string => `${error > 0 ? "+" : ""}${error}ms`;

const errorsOf = (stops: BySlot): BySlot => Object.fromEntries(Object.entries(stops).map(([slot, error]) => [slot, Math.abs(error)]));

const settle = (game: BlindStopGame, now: number, effects: Effect[]) => {
    const errors = errorsOf(game.stops);
    for (const slot of Object.keys(errors).map(Number)) {
        game.totals[slot] += pointsOf(errors, slot);
        game.best[slot] = Math.min(game.best[slot] ?? Infinity, errors[slot]);
    }
    game.endedAt = now;
    game.nextAt = now + resultFor;
    const closest = Math.min(...Object.values(errors));
    effects.push({ kind: "note", text: `Finished Round ${game.round} Of ${rounds}, ${Number.isFinite(closest) ? `Closest ${closest}ms` : "Nobody Stopped"}` });
};

// Dew Tufts Over A Stretch Of Rough
const paintTufts = (context: Paint, random: Random, count: number, top: number, bottom: number) => {
    for (let tuft = 0; tuft < count; tuft++) {
        const [x, y] = [random() * boardWidth, between(random, top, bottom)];
        if (y > 430 && y < 660 && x > 90 && x < 1830) continue;
        const size = 0.6 + ((y - 380) / 700) * 0.9;
        for (const lean of [-7, 0, 7]) line(context, random() < 0.5 ? terrain.tuft : terrain.grass, 2.5 * size, [[x + lean * 0.4 * size, y], [x + lean * size, y - between(random, 11, 18) * size]]);
    }
};

// A Sheep Grazing Behind The Wall
const paintSheep = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 18 * size);
    for (const leg of [-9, -4, 5, 10]) block(context, terrain.timber, x + leg * size, y - 9 * size, 2.5 * size, 9 * size, 0);
    for (const [alongX, up, radius] of [[-8, 14, 8], [0, 17, 9], [8, 14, 8]]) disc(context, terrain.capShade, x + alongX * size, y - up * size, radius * size);
    disc(context, terrain.timber, x + 18 * size, y - 10 * size, 5 * size, 4 * size, 0.5);
};

const paintGorse = (context: Paint, random: Random, x: number, y: number, size: number) => {
    shadow(context, x, y, 46 * size);
    for (const [alongX, up, radius] of [[-28, 14, 22], [26, 14, 22], [0, 24, 30]]) disc(context, terrain.thicket, x + alongX * size, y - up * size, radius * size);
    for (const [alongX, up, radius] of [[-24, 22, 13], [18, 24, 13], [-4, 38, 15]]) disc(context, terrain.canopy, x + alongX * size, y - up * size, radius * size);
    for (let bloom = 0; bloom < 16; bloom++) disc(context, terrain.gold, x + between(random, -40, 40) * size, y - between(random, 6, 48) * size, 2.5 * size);
};

// A Misty Moor At Dawn, The Green Across Its Middle
const paintMoor = (context: Paint) => {
    const random = seeded(14);
    context.fillStyle = terrain.snow;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.fillStyle = fadeDown(context, 0, 400, alpha(colours.chrome, 0.5), alpha(terrain.slate, 0.6), alpha(terrain.bloom, 0.35), alpha(terrain.thatch, 0.75));
    context.fillRect(0, 0, boardWidth, 420);
    drawGlow(context, 560, 330, 520, terrain.sail);
    disc(context, alpha(terrain.sail, 0.75), 560, 306, 44);
    for (const [x, y, size, strength] of [[300, 210, 1.5, 0.12], [900, 176, 1.9, 0.1], [1370, 224, 1.6, 0.12], [1720, 168, 1.4, 0.1]]) cloud(context, alpha(terrain.cap, strength), x, y, size);
    // Moor Behind Moor, Mist Lying Between
    for (const [colour, hills] of [
        [terrain.slate, [[-200, 460], [-60, 320], [260, 270], [620, 330], [980, 262], [1380, 330], [1700, 268], [2120, 330], [2120, 460]]],
        [terrain.cliff, [[-200, 480], [-80, 350], [180, 340], [520, 372], [820, 320], [1160, 366], [1500, 316], [1860, 352], [2120, 340], [2120, 480]]],
        [terrain.lichen, [[-200, 560], [-100, 392], [320, 376], [760, 404], [1180, 376], [1640, 400], [2120, 372], [2120, 560]]],
    ] as [string, Spot[]][]) {
        pool(context, colour, hills);
        context.fillStyle = fadeDown(context, 300, 430, alpha(terrain.capShade, 0), alpha(terrain.capShade, 0.3));
        context.fillRect(0, 300, boardWidth, 130);
    }
    // Standing Stones, A Cottage Awake, Trees And Sheep
    for (const [x, high] of [[1192, 46], [1222, 58], [1262, 62], [1300, 54], [1330, 42]]) {
        shadow(context, x, 382, 13);
        shape(context, terrain.crag, [[x - 9, 382], [x - 7, 386 - high], [x + 6, 380 - high], [x + 10, 382]]);
        shape(context, terrain.rock, [[x - 9, 382], [x - 7, 386 - high], [x, 383 - high], [x - 1, 382]]);
    }
    for (const x of [1207, 1281]) block(context, terrain.crag, x - 24, 318 + (x % 5), 50, 9, 2);
    house(context, 300, 398, 1.5, terrain.slab, terrain.timber, true);
    block(context, terrain.slab, 318, 320, 12, 20, 1);
    for (const [x, y, size] of [[120, 396, 1.2], [160, 404, 1.5], [66, 408, 1.6], [1560, 396, 1.3], [1604, 404, 1.6], [1650, 398, 1.2], [1860, 404, 1.5]]) oak(context, x, y, size);
    for (const [x, y, size] of [[450, 404, 1], [520, 412, 1.15], [690, 406, 1], [930, 410, 1.1], [980, 402, 0.95]]) paintSheep(context, x, y, size);
    // Rough, A Dry Stone Wall Along It
    context.fillStyle = fadeDown(context, 412, boardHeight, terrain.moss, terrain.moss, terrain.canopy, terrain.jungle);
    context.fillRect(0, 420, boardWidth, boardHeight);
    for (let x = -10; x < boardWidth; x += 25) {
        block(context, pick(random, [terrain.stone, terrain.crag, terrain.ruin]), x, 410 + between(random, -2, 2), 27, 14, 5);
        block(context, pick(random, [terrain.stone, terrain.ruin, terrain.slab]), x + 10, 399 + between(random, -2, 2), 24, 13, 5);
    }
    block(context, terrain.shadow, 0, 422, boardWidth, 8, 0);
    // Heather In Drifts, Bunkers And A Burn
    for (let drift = 0; drift < 46; drift++) disc(context, alpha(terrain.bloom, 0.12), random() * boardWidth, between(random, 690, 1000), between(random, 30, 90), between(random, 8, 18));
    paintTufts(context, random, 260, 436, 1000);
    pool(context, terrain.water, [[1360, 1130], [1420, 1000], [1560, 930], [1740, 900], [1990, 876], [1990, 950], [1800, 980], [1640, 1030], [1560, 1130]]);
    pool(context, terrain.shoal, [[1400, 1130], [1450, 1020], [1590, 952], [1760, 920], [1990, 896], [1990, 926], [1790, 950], [1610, 1010], [1520, 1130]]);
    for (const [x, y, wide, high] of [[360, 712, 170, 34], [900, 700, 130, 24]]) {
        disc(context, terrain.canopy, x, y + 4, wide + 12, high + 10);
        disc(context, terrain.lane, x, y, wide, high);
        disc(context, terrain.sand, x + 8, y + 5, wide - 14, high - 8);
        for (let rake = -3; rake < 4; rake++) line(context, terrain.shadow, strokes.hair, [[x - wide * 0.7, y + rake * high * 0.2], [x, y + rake * high * 0.2 + 5], [x + wide * 0.7, y + rake * high * 0.2]]);
    }
    // The Green In Stripes, The Ball's Way A Shade Lighter
    pool(context, terrain.canopy, [[60, 540], [70, 440], [500, 436], [960, 446], [1420, 436], [1850, 440], [1870, 540], [1850, 646], [1420, 650], [960, 640], [500, 652], [70, 646]]);
    context.save();
    pool(context, terrain.grass, [[74, 540], [84, 448], [500, 444], [960, 454], [1420, 444], [1836, 448], [1856, 540], [1836, 638], [1420, 642], [960, 632], [500, 644], [84, 638]]);
    context.clip();
    for (let stripe = 0; stripe < 16; stripe++) block(context, alpha(terrain.tuft, 0.28), 60 + stripe * 120, 430, 60, 230, 0);
    context.restore();
    block(context, terrain.moss, laneLeft - 4, laneTop - 4, laneRight - laneLeft + 8, laneHeight + 8, laneHeight / 2 + 4);
    block(context, terrain.tuft, laneLeft, laneTop, laneRight - laneLeft, laneHeight, laneHeight / 2);
    context.save();
    context.beginPath();
    context.roundRect(laneLeft, laneTop, laneRight - laneLeft, laneHeight, laneHeight / 2);
    context.clip();
    for (let stripe = 0; stripe < 14; stripe++) block(context, alpha(terrain.leaf, 0.22), laneLeft + stripe * 120, laneTop, 60, laneHeight, 0);
    block(context, terrain.shadow, laneLeft, laneTop, laneRight - laneLeft, 5, 0);
    context.restore();
    // The Tee's Line Where The Ball Rests
    block(context, alpha(terrain.cap, alphas.faded), startX - 1.5, laneTop + 12, 3, laneHeight - 24, 1);
    for (const y of [laneTop + 10, laneTop + laneHeight - 10]) {
        disc(context, terrain.shadow, startX + 2, y + 3, 7, 4);
        disc(context, terrain.tile, startX, y, 6);
    }
    for (const [x, y, size] of [[90, 880, 1.6], [640, 930, 1.2], [1180, 964, 1.3], [1870, 800, 1.5], [1270, 742, 1]]) paintGorse(context, random, x, y, size);
    for (const [x, y, size] of [[210, 972, 1.5], [1010, 906, 1.1], [1660, 772, 1.3]]) stone(context, "cove", x, y, size);
    vignette(context, 0.32);
};

// The Golfer By The Tee Swings As The Ball Starts
const drawGolfer = (context: Paint, since: number) => {
    const [x, y] = [startX - 72, laneTop - 2];
    const swing = since < 0 ? 0 : since < 130 ? ease(since / 130) : 1 - ease((since - 900) / 500);
    shadow(context, x, y, 34);
    for (const [foot, knee] of [[-14, -11], [14, 12]]) {
        line(context, terrain.shade, 15, [[x, y - 74], [x + knee, y - 38], [x + foot, y - 6]]);
        block(context, terrain.timber, x + foot - 8, y - 8, 24, 9, 4);
    }
    // Leaning Over The Ball, Both Hands On The Grip
    const hands: Spot = [x + 40 + swing * 8, y - 66];
    const head: Spot = [startX - 30 + swing * 46, trackY + 14 - swing * 12];
    line(context, terrain.tile, 33, [[x, y - 82], [x + 13, y - 112]]);
    line(context, terrain.capShade, 4, [hands, head]);
    line(context, terrain.shade, 6, [hands, [hands[0] + (head[0] - hands[0]) * 0.18, hands[1] + (head[1] - hands[1]) * 0.18]]);
    block(context, terrain.cap, head[0] - 6, head[1] - 7, 13, 18, 3);
    line(context, terrain.tile, 13, [[x + 16, y - 116], [x + 34, y - 92], hands]);
    line(context, terrain.shadow, 13, [[x + 16, y - 116], [x + 34, y - 92], hands]);
    disc(context, terrain.plaster, hands[0], hands[1], 7);
    disc(context, terrain.plaster, x + 27, y - 138, 14);
    // His Cap, Its Peak Toward The Ball
    context.fillStyle = terrain.shade;
    context.beginPath();
    context.ellipse(x + 26, y - 139, 16, 15, 0.45, Math.PI, Math.PI * 2);
    context.fill();
    line(context, terrain.shade, 5, [[x + 30, y - 137], [x + 49, y - 128]]);
};

// The Pin, A Line Down To The Stops
const drawFlag = (context: Paint, x: number, now: number) => {
    const top = laneTop - flagHeight;
    line(context, alpha(colours.accent, alphas.soft), strokes.hair, [[x, trackY], [x, laneTop + laneHeight]], "butt");
    disc(context, alpha(colours.chrome, alphas.soft), x, trackY + 3, 17, 7);
    line(context, terrain.cap, 5, [[x, trackY + 2], [x, top]]);
    const wave = (along: number) => Math.sin(now / 210 - along / 15) * (along / 16);
    context.fillStyle = colours.accent;
    context.beginPath();
    context.moveTo(x + 2, top + 1);
    for (let along = 0; along <= 66; along += 11) context.lineTo(x + 2 + along, top + 3 + along * 0.17 + wave(along));
    for (let along = 66; along >= 0; along -= 11) context.lineTo(x + 2 + along, top + 42 - along * 0.2 + wave(along));
    context.fill();
    disc(context, terrain.cap, x, top - 2, 5);
};

// A Golf Ball, Its Dimples Turning As It Rolls
const drawBall = (context: Paint, x: number) => {
    disc(context, "rgba(0, 0, 0, 0.35)", x + 5, trackY + ballRadius - 1, ballRadius * 0.95, 7);
    disc(context, terrain.cap, x, trackY, ballRadius);
    disc(context, "#ffffff", x - 3, trackY - 3, ballRadius - 5);
    const turned = (x - startX) / ballRadius;
    context.fillStyle = alpha(terrain.crag, alphas.faded);
    context.beginPath();
    for (const [row, count] of [[-0.62, 5], [-0.1, 7], [0.42, 6]]) {
        const reach = Math.sqrt(1 - row * row);
        for (let dimple = 0; dimple < count; dimple++) {
            const angle = turned + (dimple * Math.PI * 2) / count + row;
            if (Math.cos(angle) < 0.15) continue;
            const dimpleX = x + Math.sin(angle) * reach * ballRadius * 0.86;
            context.moveTo(dimpleX + 3, trackY + row * ballRadius * 0.86);
            context.ellipse(dimpleX, trackY + row * ballRadius * 0.86, 3 * Math.cos(angle), 3, 0, 0, Math.PI * 2);
        }
    }
    context.fill();
};

// A Fog Bank Starting Exactly At fogX, Its Edges Rolling
const drawFog = (context: Paint, fogX: number, strength: number, now: number) => {
    if (strength <= 0) return;
    const base = context.globalAlpha;
    const fog = context.createLinearGradient(fogX, 0, fogX + fogEdge, 0);
    fog.addColorStop(0, alpha(terrain.drift, 0));
    fog.addColorStop(1, terrain.drift);
    context.fillStyle = fog;
    for (const [reach, thick, pace] of [[66, 0.22, 2100], [40, 0.4, 1700], [18, 0.6, 1300]]) {
        const roll = (x: number, side: number) => Math.sin(x / 97 + now / pace + side) * 15 + Math.sin(x / 41 - now / (pace * 1.3) + side * 2) * 7;
        context.globalAlpha = base * strength * thick;
        context.beginPath();
        context.moveTo(fogX, laneTop - reach);
        for (let x = fogX; x <= boardWidth + 30; x += 30) context.lineTo(x, laneTop - reach + roll(x, 0));
        for (let x = boardWidth + 30; x >= fogX - 30; x -= 30) context.lineTo(Math.max(fogX, x), laneTop + laneHeight + reach + roll(x, 2));
        context.fill();
    }
    // Over The Ball's Way It Hides Everything
    context.globalAlpha = base * strength;
    context.fillRect(fogX, laneTop - 8, boardWidth - fogX, laneHeight + 16);
    // Billows Drift Along It, None Reaching Out Before Its Start
    const billow = context.createRadialGradient(0, 0, 0, 0, 0, 100);
    billow.addColorStop(0, alpha(terrain.capShade, 0.62));
    billow.addColorStop(0.5, alpha(terrain.capShade, 0.3));
    billow.addColorStop(1, alpha(terrain.capShade, 0));
    context.fillStyle = billow;
    const span = boardWidth + 240 - fogX;
    for (let puff = 0; puff < 34; puff++) {
        const along = (puff * 173 + now / (46 + (puff % 5) * 9)) % span;
        const size = 0.8 + (puff % 4) * 0.22;
        const y = [laneTop - 44, laneTop + laneHeight + 26, laneTop + 8, trackY + 30][puff % 4] + Math.sin(now / 1500 + puff) * 9;
        context.save();
        context.globalAlpha = base * strength * Math.min(1, along / 260);
        context.translate(fogX + 100 * size * 1.5 + along, y);
        context.scale(size * 1.5, size * 0.72);
        context.fillRect(-100, -100, 200, 200);
        context.restore();
    }
    context.globalAlpha = base;
};

export default {
    id: "blindStop",
    title: "Blind Stop",
    rule: "Click when the ball reaches the flag, it rolls on hidden in the fog",
    blurb: "Time the ball you cannot see",
    track: "tense",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({ random, slots, goAt, round: 1, ...roundOf(random, 1, goAt), nextAt: goAt, totals: Object.fromEntries(slots.map((slot) => [slot, 0])), best: {} }),

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt) Object.assign(game, { round: game.round + 1, ...roundOf(game.random, game.round + 1, now) });
            return;
        }
        if (!game.announced && now >= game.startAt - startLead) {
            game.announced = true;
            effects.push({ kind: "sound", name: "signal", at: game.startAt });
        }
        // Away Players Never Hold A Round Up, Clicks On Their Way Get 150 Ms
        const everyone = game.slots.every((slot) => game.away?.has(slot) || slot in game.stops);
        if ((now >= game.startAt && everyone) || now >= game.arriveAt + lateFor + grace) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || slot in game.stops) return;
        // A Click Counts At Its Arrival Minus That Player's Lag, Never Before The Ball Rolled
        const at = now - message.lag;
        if (at < game.startAt || at > game.arriveAt + lateFor) return;
        game.stops[slot] = Math.round(at - game.arriveAt);
        effects.push({ kind: "sound", name: "tick", slot });
    },

    // The Start And Arrival Show Only Once Announced
    view: (game) => ({
        endsAt: null,
        round: game.round,
        roundStart: game.roundStart,
        flagX: game.flagX,
        fogX: game.fogX,
        startAt: game.announced ? game.startAt : null,
        arriveAt: game.announced ? game.arriveAt : null,
        endedAt: game.endedAt,
        stops: game.stops,
        totals: game.totals,
    }),

    // Every Pointer Hidden The Whole Game, Yours Too, So No Hand Follows The Ball
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Clicks At A Guessed Arrival, Off By Hundreds Of Ms
    bot: (view, page) => {
        if (view.endedAt !== null || view.arriveAt === null || page.slot in view.stops) return null;
        const guess = view.arriveAt + (page.luck(`first ${view.round}`) + page.luck(`second ${view.round}`) - 1) * 400;
        return page.now >= guess ? { click: true } : null;
    },

    draw: (context, view, page) => {
        const now = page.now;
        const you = page.you;
        const endedAt = view.endedAt;
        const since = view.startAt === null ? -1 : now - view.startAt;
        drawLayer(context, "blindStop", "moor", paintMoor);
        smoke(context, 324, 318, now, 1.1);
        drawGolfer(context, since);
        drawRound(context, view.round, rounds);
        // The Ball Wipes The Dew, Then Rolls Under The Fog
        if (endedAt === null) {
            const x = ballAt(view, now);
            block(context, alpha(terrain.canopy, alphas.faded), startX, trackY - 11, x - startX, 24, 12);
            drawBall(context, x);
        }
        // The Fog Rolls In First And Thins At The Reveal
        drawFog(context, view.fogX, endedAt === null ? ease((now - view.roundStart) / 500) : 1 - 0.6 * ease((now - endedAt) / 400), now);
        drawFlag(context, view.flagX, now);
        // Your Stop Answers At Once, Fading In
        const stopped = endedAt === null && you !== undefined && you in view.stops;
        const answered = ease(shownFor("blindStop", stopped ? view.round : null, now) / fadeFor);
        if (endedAt === null) {
            context.globalAlpha = answered;
            if (stopped) drawText(context, "Stopped", middle, statusY, { size: sizes.heading, weight: 700, colour: colours.accent, align: "center" });
            context.globalAlpha = 1;
            return;
        }
        // The Reveal: The Ball At The Flag, Each Stop Where The Ball Was Then
        context.globalAlpha = ease((now - endedAt) / fadeFor);
        drawBall(context, view.flagX);
        const slots = Object.keys(view.totals).map(Number);
        const stops = slots.filter((slot) => slot in view.stops).sort((first, second) => Math.abs(view.stops[first]) - Math.abs(view.stops[second]));
        for (const slot of stops) line(context, lookOf(slot).colour, strokes.thin, [[stopX(view, view.stops[slot]), trackY + 30], [stopX(view, view.stops[slot]), laneTop + laneHeight + 14]]);
        drawMarkers(
            context,
            stops.map((slot) => ({ slot, x: stopX(view, view.stops[slot]), y: laneTop + laneHeight + 32, size: markers.card })),
        );
        context.globalAlpha = 1;
        // Cards Closest First, Then Who Never Stopped
        const errors = errorsOf(view.stops);
        drawResultCards(
            context,
            [...stops, ...slots.filter((slot) => !(slot in view.stops))].map((slot) => {
                const scored = slot in errors ? pointsOf(errors, slot) : 0;
                const value = !(slot in view.stops) ? "No Stop" : scored ? `${errorText(view.stops[slot])} +${scored}` : errorText(view.stops[slot]);
                return { slot, value, colour: !(slot in view.stops) ? colours.danger : scored ? colours.good : colours.text, scored: scored > 0, since: endedAt };
            }),
            page,
        );
    },

    scoreOf: (view, slot) => String(view.totals[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.totals[slot] })),

    resultOf: (game, slot) => countText(game.totals[slot], "Point"),

    award: (game) => ({
        title: "Clockwork",
        lines: ["Counted it to the millisecond", "Runs on a timer"],
        lowest: true,
        entries: game.slots.filter((slot) => game.best[slot] !== undefined).map((slot) => ({ slot, value: game.best[slot]!, text: `${game.best[slot]}ms` })),
    }),
} satisfies MiniGame<BlindStopGame, BlindStopView>;

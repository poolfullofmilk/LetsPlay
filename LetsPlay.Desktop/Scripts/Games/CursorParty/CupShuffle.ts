import type { Control, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { between, pick, seeded, whole } from "../Random.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { block, disc, flame, line, shape, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawFinds, drawGlow, drawLayer, drawRound, ease, fadeFor, gap, pointerSize, pressFor, radii, revealFor, ringGap, shownFor, strokes, terrain } from "../Theme.ts";

// One Round's Cups And Swaps, Enough For Every Page To Animate The Same
export interface Shuffle {
    round: number;
    at: number;
    cups: number;

    // Places In The Row, Left To Right
    ball: number;

    // The Cup At The First Place Goes Over, The Other Under
    swaps: [number, number][];
    swapFor: number;

    // Time Between Swap Starts, Shorter Than One Swap
    stride: number;
    shuffledAt: number;
}

interface Guess {
    slot: number;
    place: number;
    seen: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface CupShuffleGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    shuffle: Shuffle | null;
    guesses: Guess[];
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: SomeSlots;
}

export interface CupShuffleView {
    endsAt: null;
    round: number;
    shuffle: Shuffle | null;
    picks: BySlot;
    endedAt: number | null;
    points: BySlot;
}

export const cupCounts = [4, 5, 5, 6, 6, 6, 6, 6];
export const rounds = cupCounts.length;
export const fewestSwaps = 10;
export const mostSwaps = 24;
export const slowestSwap = 300;
export const quickestSwap = 150;

// From Round 2 Each Swap Starts Before The Last Ends
export const overlapFrom = 2;
export const overlapShare = 0.6;
export const showFor = 1200;
export const liftFor = 300;
export const guessFor = 4000;
export { revealFor };
export const rightPoints = 2;
export const firstBonus = 1;

// Rounds Announced Ahead, So Pages Show Them With The Host
export const lead = 150;
export const grace = 150;

// The First Round Waits Until The Go Has Gone
export const firstAfter = 600;

// The Row Sits Midway Between The Notice And The Pills
export const rowY = 600;
export const spacing = 300;
export const cupWidth = 150;
export const cupHeight = 140;
export const laneHeight = 190;
const cupTop = 110;
const rimHeight = 18;
const liftBy = 110;
const ballRadius = 24;
const reach = 16;
const pointer: Control = { mode: "point" };

export const xOf = (cups: number, place: number): number => boardWidth / 2 + (place - (cups - 1) / 2) * spacing;

const swapsFrom = (shuffle: Shuffle): number => shuffle.at + showFor + liftFor;

// Any Two Cups, The First Going Over
const anySwap = (random: Random, cups: number): [number, number] => {
    const over = whole(random, 0, cups - 1);
    return [over, (over + whole(random, 1, cups - 1)) % cups];
};

// A Swap That May Run Beside The Last One
const besideSwap = (random: Random, cups: number, before: [number, number] | undefined): [number, number] => {
    const pairs: [number, number][] = [];
    for (let low = 0; low < cups; low++) {
        for (let high = low + 1; high < cups; high++) {
            const roomy = low >= 2 || high <= cups - 3;
            const apart = !before || high < Math.min(...before) || low > Math.max(...before);
            if (roomy && apart) pairs.push([low, high]);
        }
    }
    const [low, high] = pick(random, pairs);
    return random() < 0.5 ? [low, high] : [high, low];
};

// Swaps Grow And Quicken, Two At Once From Round 2
export const shuffleOf = (random: Random, round: number, at: number): Shuffle => {
    const share = (round - 1) / (rounds - 1);
    const cups = cupCounts[round - 1];
    const swapFor = Math.round(slowestSwap - (slowestSwap - quickestSwap) * share);
    const overlapping = round >= overlapFrom;
    const stride = overlapping ? Math.round(swapFor * overlapShare) : swapFor;
    const swaps: [number, number][] = [];
    for (let count = Math.round(fewestSwaps + (mostSwaps - fewestSwaps) * share); count > 0; count--) swaps.push(overlapping ? besideSwap(random, cups, swaps.at(-1)) : anySwap(random, cups));
    return { round, at, cups, ball: whole(random, 0, cups - 1), swaps, swapFor, stride, shuffledAt: at + showFor + liftFor + (swaps.length - 1) * stride + swapFor };
};

// Ponytail: A Modified Client Can Work Out The Final Cup From The View, The Same Limit As Aiming; The Animation Needs It
export const finalOf = (shuffle: Shuffle): number => shuffle.swaps.reduce((ball, [over, under]) => (ball === over ? under : ball === under ? over : ball), shuffle.ball);

// Where Each Cup Is Now, Pairs Swapping On Arcs
export const cupsAt = (shuffle: Shuffle, now: number): Point[] => {
    const spots = [...Array(shuffle.cups).keys()].map((place) => ({ x: xOf(shuffle.cups, place), y: rowY }));
    const since = now - swapsFrom(shuffle);
    // One Swap Under Way, Or Two Overlapping
    for (let index = Math.max(0, Math.floor((since - shuffle.swapFor) / shuffle.stride) + 1); index < shuffle.swaps.length && index * shuffle.stride <= since; index++) {
        const [over, under] = shuffle.swaps[index];
        const share = (since - index * shuffle.stride) / shuffle.swapFor;
        // Up Or Down First, Across After, No Cup Collisions
        const across = share < 0.5 ? 4 * share ** 3 : 1 - (2 - 2 * share) ** 3 / 2;
        const rise = laneHeight * Math.sin(Math.PI * share);
        const from = spots[over];
        const to = spots[under];
        spots[over] = { x: from.x + (to.x - from.x) * across, y: rowY - rise };
        spots[under] = { x: to.x + (from.x - to.x) * across, y: rowY + rise };
    }
    return spots;
};

// Made 150 Ms Before The Cups Show
const startRound = (game: CupShuffleGame, effects: Effect[]) => {
    game.round += 1;
    game.shuffle = shuffleOf(game.random, game.round, game.nextAt);
    game.guesses = [];
    game.endedAt = null;
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${game.shuffle.cups} Cups, ${game.shuffle.swaps.length} Swaps` }, { kind: "sound", name: "signal", at: game.shuffle.shuffledAt });
};

// Right Guesses Score, The First By Seen Time Scores More
const settle = (game: CupShuffleGame, shuffle: Shuffle, now: number, effects: Effect[]) => {
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    const answer = finalOf(shuffle);
    const right = game.guesses.filter((guess) => guess.place === answer).sort((first, second) => first.seen - second.seen);
    right.forEach(({ slot, seen }, index) => {
        const time = Math.round(seen - shuffle.shuffledAt);
        game.points[slot] += rightPoints + (index === 0 ? firstBonus : 0);
        game.fastest[slot] = Math.min(game.fastest[slot] ?? time, time);
    });
    for (const guess of game.guesses) effects.push({ kind: "sound", name: guess.place === answer ? "coin" : "miss", slot: guess.slot });
};

const placeAt = (cups: number, spot: Point): number => {
    const place = [...Array(cups).keys()].find((each) => Math.abs(spot.x - xOf(cups, each)) <= cupWidth / 2 + reach);
    return place !== undefined && Math.abs(spot.y - rowY) <= cupHeight / 2 + reach ? place : -1;
};

// Narrower At The Top, Rounder There, Grown For Rings
const traceCup = (context: CanvasRenderingContext2D, x: number, y: number, grow = 0) => {
    const top = y - cupHeight / 2 - grow;
    const bottom = y + cupHeight / 2 + grow;
    const upper = cupTop / 2 + grow;
    const lower = cupWidth / 2 + grow;
    context.moveTo(x, top);
    context.arcTo(x + upper, top, x + lower, bottom, radii.panel + grow);
    context.arcTo(x + lower, bottom, x - lower, bottom, radii.small + grow);
    context.arcTo(x - lower, bottom, x - upper, top, radii.small + grow);
    context.arcTo(x - upper, top, x, top, radii.panel + grow);
    context.closePath();
};

const ringCup = (context: CanvasRenderingContext2D, spot: Point, colour: string, strength: number) => {
    const base = context.globalAlpha;
    context.globalAlpha = base * strength;
    context.beginPath();
    traceCup(context, spot.x, spot.y, ringGap);
    context.lineWidth = strokes.ring;
    context.strokeStyle = colour;
    context.stroke();
    context.globalAlpha = base;
};

// Who Picked Each Cup, Under The Row, The Right Cup's Tag Green
const drawPicks = (context: CanvasRenderingContext2D, shuffle: Shuffle, picks: BySlot, answer: number) => {
    for (let place = 0; place < shuffle.cups; place++) {
        const finds = Object.keys(picks).map(Number).filter((slot) => picks[slot] === place).map((slot) => ({ slot }));
        drawFinds(context, finds, xOf(shuffle.cups, place), rowY + cupHeight / 2 + gap, place === answer ? colours.goodTonal : null);
    }
};

// The Table's Far Edge And The Candles On Its Corners
const tableTop = 316;
const candles: readonly Spot[] = [[118, 262], [1802, 262]];

// Out Of Focus: One Box At Growing Sizes, Each Faint
const paintSoft = (context: Paint, colour: string, x: number, y: number, width: number, height: number, radius = 8) => {
    for (const grow of [12, 8, 4, 0]) block(context, alpha(colour, 0.34), x - grow, y - grow, width + grow * 2, height + grow * 2, radius + grow);
};

const paintSoftDisc = (context: Paint, colour: string, x: number, y: number, radius: number, core = 0.7) => {
    const soft = context.createRadialGradient(x, y, radius * core, x, y, radius);
    soft.addColorStop(0, colour);
    soft.addColorStop(1, alpha(colour, 0));
    context.fillStyle = soft;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
};

// Somebody Drinking At The Back
const paintGuest = (context: Paint, x: number, coat: string, hat: string) => {
    paintSoft(context, coat, x - 62, tableTop - 118, 124, 150, 46);
    paintSoft(context, terrain.trunk, x - 24, tableTop - 178, 48, 56, 24);
    paintSoft(context, hat, x - 46, tableTop - 182, 92, 12, 6);
    paintSoft(context, hat, x - 27, tableTop - 212, 54, 34, 12);
    paintSoft(context, terrain.gold, x + 58, tableTop - 72, 30, 40, 6);
};

// A Candle Half Burnt In Its Brass Holder
const paintCandle = (context: Paint, x: number, y: number) => {
    disc(context, terrain.shadow, x + 8, y + 92, 78, 17);
    disc(context, terrain.timber, x, y + 88, 60, 14);
    disc(context, terrain.gold, x, y + 84, 58, 13);
    disc(context, terrain.timber, x, y + 82, 42, 8);
    block(context, terrain.gold, x - 22, y + 58, 44, 26, 5);
    block(context, terrain.shadow, x + 4, y + 58, 18, 26, 5);
    block(context, terrain.sail, x - 16, y + 4, 32, 62, 6);
    block(context, terrain.shadow, x + 4, y + 8, 12, 56, 4);
    for (const [drop, high] of [[-16, 30], [-6, 18], [8, 38]]) block(context, terrain.plaster, x + drop, y + 6, 8, high, 4);
    disc(context, terrain.plaster, x, y + 5, 16, 5);
    line(context, colours.chrome, strokes.thin, [[x, y + 4], [x, y - 7]]);
};

const paintCoins = (context: Paint, random: Random, x: number, y: number, count: number) => {
    for (let coin = 0; coin < count; coin++) {
        const [coinX, coinY] = [x + between(random, -46, 46), y + between(random, -17, 17)];
        disc(context, terrain.shadow, coinX + 3, coinY + 5, 17, 10);
        disc(context, terrain.lane, coinX, coinY + 3, 16, 9.5);
        disc(context, terrain.gold, coinX, coinY, 16, 9.5);
        disc(context, terrain.thatch, coinX, coinY, 10, 5.5);
    }
};

const paintCard = (context: Paint, x: number, y: number, turn: number, colour: string) => {
    context.save();
    context.translate(x, y);
    context.scale(1, 0.72);
    context.rotate(turn);
    block(context, terrain.shadow, -26, -38, 60, 86, 7);
    block(context, terrain.plaster, -30, -43, 60, 86, 7);
    for (const [pipX, pipY] of [[-14, -24], [14, 24], [0, 0]]) shape(context, colour, [[pipX, pipY - 10], [pipX + 7, pipY], [pipX, pipY + 10], [pipX - 7, pipY]]);
    context.restore();
};

const paintDie = (context: Paint, x: number, y: number, size: number) => {
    disc(context, terrain.shadow, x + 8, y + size * 1.4, size * 1.5, size * 0.45);
    shape(context, terrain.sail, [[x, y - size], [x + size * 1.1, y - size * 0.5], [x, y], [x - size * 1.1, y - size * 0.5]]);
    shape(context, terrain.plaster, [[x - size * 1.1, y - size * 0.5], [x, y], [x, y + size * 1.2], [x - size * 1.1, y + size * 0.7]]);
    shape(context, terrain.thatch, [[x + size * 1.1, y - size * 0.5], [x, y], [x, y + size * 1.2], [x + size * 1.1, y + size * 0.7]]);
    for (const [pipX, pipY] of [[-0.8, -0.05], [-0.3, 0.85], [-0.55, 0.4], [0.35, 0.65], [0.75, 0.1], [0, -0.5]]) disc(context, colours.chrome, x + pipX * size, y + pipY * size, size * 0.13, size * 0.13);
};

// A Tankard Of Ale, Its Foam Over The Brim
const paintTankard = (context: Paint, x: number, y: number) => {
    disc(context, terrain.shadow, x + 12, y, 66, 15);
    line(context, terrain.crag, 13, [[x - 38, y - 88], [x - 78, y - 84], [x - 78, y - 30], [x - 40, y - 24]]);
    block(context, terrain.plank, x - 44, y - 108, 88, 110, 10);
    for (let stave = 0; stave < 5; stave++) block(context, terrain.shadow, x - 28 + stave * 17, y - 106, 3, 104, 0);
    block(context, terrain.shadow, x + 12, y - 108, 32, 110, 10);
    for (const band of [-88, -24]) block(context, terrain.crag, x - 47, y + band, 94, 11, 3);
    for (const [along, size] of [[-32, 17], [-8, 21], [18, 19], [37, 14]]) disc(context, terrain.sail, x + along, y - 110, size, size * 0.66);
};

// A Tavern Table By Candle Light, The Room Behind Blurred
const paintTavern = (context: Paint) => {
    const random = seeded(27);
    context.fillStyle = terrain.timber;
    context.fillRect(0, 0, boardWidth, tableTop);
    context.fillStyle = alpha(colours.chrome, 0.62);
    context.fillRect(0, 0, boardWidth, tableTop);
    // Beams, Shelves Of Bottles, Barrels And The Hearth
    for (const x of [290, 780, 1150, 1640]) paintSoft(context, terrain.timber, x, -20, 30, tableTop, 2);
    paintSoft(context, terrain.timber, -20, 66, boardWidth + 40, 22, 2);
    for (const [left, right] of [[360, 740], [1220, 1600]]) {
        for (const shelf of [172, 262]) {
            paintSoft(context, terrain.trunk, left, shelf, right - left, 9, 2);
            for (let x = left + 22; x < right - 20; x += between(random, 34, 56)) {
                const [tone, high] = [pick(random, [terrain.reed, terrain.tile, terrain.glaze, terrain.moss, terrain.lane]), between(random, 34, 54)];
                paintSoft(context, tone, x - 8, shelf - high * 0.7, 16, high * 0.7, 5);
                paintSoft(context, tone, x - 3, shelf - high, 6, high * 0.5, 2);
            }
        }
    }
    for (const [x, y] of [[40, 250], [206, 250], [124, 130], [1714, 250], [1880, 250], [1796, 130]]) {
        for (const [tone, size] of [[terrain.trunk, 74], [terrain.lane, 58], [terrain.timber, 48]] as const) paintSoftDisc(context, tone, x, y, size);
    }
    paintSoft(context, terrain.stone, 820, 158, 280, 180, 60);
    paintSoft(context, colours.chrome, 856, 192, 208, 150, 70);
    drawGlow(context, 960, 290, 330, terrain.lava);
    for (const [tone, x, y, size] of [[terrain.tile, 920, 300, 52], [terrain.tile, 1000, 296, 56], [terrain.lava, 946, 278, 46], [terrain.lava, 984, 300, 44], [terrain.gold, 960, 304, 34]] as const) paintSoftDisc(context, tone, x, y, size, 0.2);
    paintGuest(context, 560, terrain.slate, terrain.shade);
    paintGuest(context, 1400, terrain.moss, terrain.timber);
    paintGuest(context, 1270, terrain.tile, terrain.shade);
    // Far Lanterns Blur Into Discs Of Light
    for (const [x, y, size] of [[330, 112, 30], [690, 108, 22], [820, 150, 26], [1130, 132, 30], [1250, 104, 20], [1620, 120, 28], [480, 96, 16], [1480, 92, 18]]) disc(context, alpha(colours.warning, 0.16), x, y, size);
    // The Table, Broad Planks Toward You, Their Grain And Knots
    const seams = [tableTop, 378, 452, 540, 644, 766, 906, boardHeight];
    for (let plank = 0; plank < seams.length - 1; plank++) {
        const [top, bottom] = [seams[plank], seams[plank + 1]];
        block(context, plank % 2 ? terrain.trunk : terrain.lane, 0, top, boardWidth, bottom - top, 0);
        context.fillStyle = alpha(terrain.timber, plank % 3 ? 0.5 : 0.66);
        context.fillRect(0, top, boardWidth, bottom - top);
        for (let grain = 0; grain < 13; grain++) {
            const [y, from, long] = [between(random, top + 5, bottom - 5), random() * boardWidth - 200, between(random, 240, 900)];
            line(context, grain % 3 ? "rgba(0, 0, 0, 0.09)" : "rgba(255, 255, 255, 0.035)", between(random, 1.5, 4), [[from, y], [from + long * 0.35, y + between(random, -5, 5)], [from + long * 0.7, y + between(random, -5, 5)], [from + long, y]]);
        }
        for (let knot = 0; knot < 2; knot++) {
            const [x, y] = [random() * boardWidth, (top + bottom) / 2 + between(random, -10, 10)];
            for (const [size, tone] of [[1, 0.1], [0.66, 0.12], [0.34, 0.2]]) disc(context, `rgba(0, 0, 0, ${tone})`, x, y, 34 * size, 11 * size);
        }
        const joint = between(random, 300, 1620);
        block(context, "rgba(0, 0, 0, 0.26)", joint, top, 3, bottom - top, 0);
        for (const side of [-14, 15]) for (const nail of [0.3, 0.7]) disc(context, "rgba(0, 0, 0, 0.3)", joint + side, top + (bottom - top) * nail, 3.5, 2.5);
        block(context, "rgba(0, 0, 0, 0.3)", 0, bottom - 2, boardWidth, 4, 0);
        block(context, "rgba(255, 255, 255, 0.05)", 0, top + 2, boardWidth, 2, 0);
    }
    block(context, terrain.plank, 0, tableTop - 5, boardWidth, 8, 0);
    // Rings Old Mugs Left
    for (const [x, y] of [[392, 862], [1330, 388], [1560, 872]]) {
        context.strokeStyle = "rgba(0, 0, 0, 0.16)";
        context.lineWidth = strokes.bold;
        context.beginPath();
        context.ellipse(x, y, 46, 25, 0, 0, Math.PI * 2);
        context.stroke();
    }
    paintCoins(context, random, 560, 958, 7);
    paintCoins(context, random, 1150, 972, 4);
    paintCoins(context, random, 1856, 560, 5);
    paintCoins(context, random, 60, 640, 4);
    for (const [x, turn, colour] of [[232, -0.5, terrain.tile], [276, -0.16, terrain.shade], [322, 0.2, terrain.tile], [364, 0.55, terrain.shade]] as const) paintCard(context, x, 956 + Math.abs(turn) * 14, turn, colour);
    paintDie(context, 1420, 944, 20);
    paintDie(context, 1482, 970, 20);
    paintTankard(context, 1786, 994);
    for (const [x, y] of candles) paintCandle(context, x, y);
    vignette(context, 0.5);
};

// The Candles Burn And Light The Table, A Little Unsteady
const drawCandleLight = (context: Paint, now: number) => {
    for (const [x, y] of candles) {
        const flicker = 1 + 0.03 * Math.sin(now / 130 + x) + 0.02 * Math.sin(now / 71 + x);
        context.globalAlpha = alphas.soft;
        drawGlow(context, x, y + 40, 560 * flicker, terrain.lava);
        context.globalAlpha = 1;
        flame(context, x, y, now, 1.7);
    }
};

// One Strip Down Every Cup's Taper, In Shares Of It
const fillCups = (context: Paint, spots: readonly Point[], colour: string, from: number, to: number, high: number, low: number) => {
    const halfAt = (down: number) => cupTop / 2 + ((cupWidth - cupTop) / 2) * down;
    context.fillStyle = colour;
    context.beginPath();
    for (const { x, y } of spots) {
        const [top, bottom] = [y - cupHeight / 2 + cupHeight * high, y - cupHeight / 2 + cupHeight * low];
        context.moveTo(x + halfAt(high) * from, top);
        context.lineTo(x + halfAt(high) * to, top);
        context.lineTo(x + halfAt(low) * to, bottom);
        context.lineTo(x + halfAt(low) * from, bottom);
        context.closePath();
    }
    context.fill();
};

// Pewter Beakers Upside Down, Every One Exactly The Same
const drawBeakers = (context: Paint, spots: readonly Point[]) => {
    context.beginPath();
    spots.forEach((spot) => traceCup(context, spot.x, spot.y));
    context.fillStyle = terrain.rock;
    context.fill();
    fillCups(context, spots, alpha("#ffffff", 0.2), -0.93, -0.3, 0.13, 0.9);
    fillCups(context, spots, alpha("#ffffff", 0.3), -0.78, -0.58, 0.13, 0.9);
    fillCups(context, spots, "rgba(0, 0, 0, 0.17)", 0.24, 1, 0.13, 0.9);
    fillCups(context, spots, "rgba(0, 0, 0, 0.17)", 0.66, 1, 0.13, 0.9);
    for (const [high, low] of [[0.2, 0.27], [0.68, 0.77]]) {
        fillCups(context, spots, terrain.gold, -1, 1, high, low);
        fillCups(context, spots, alpha("#ffffff", 0.3), -0.8, -0.5, high, low);
        fillCups(context, spots, "rgba(0, 0, 0, 0.24)", 0.4, 1, high, low);
    }
    for (const [tone, left, wide] of [[terrain.capShade, 0, cupWidth], [terrain.cap, 12, 44], ["rgba(0, 0, 0, 0.2)", cupWidth - 56, 56]] as const) {
        context.beginPath();
        spots.forEach((spot) => context.roundRect(spot.x - cupWidth / 2 + left, spot.y + cupHeight / 2 - rimHeight, wide, rimHeight, radii.small));
        context.fillStyle = tone;
        context.fill();
    }
};

// A Glass Marble, Bright On The Dark Wood
const drawMarble = (context: Paint, x: number, y: number) => {
    drawGlow(context, x, y, 92, colours.accent);
    disc(context, "rgba(0, 0, 0, 0.4)", x + 5, y + ballRadius - 1, ballRadius * 1.05, 7);
    disc(context, colours.accent, x, y, ballRadius);
    line(context, colours.accentBlue, 8, [[x - 15, y + 9], [x + 1, y - 3], [x + 16, y + 7]]);
    disc(context, alpha(colours.chrome, 0.12), x + 3, y + 5, ballRadius - 5);
    disc(context, "#ffffff", x - 8, y - 10, 7, 4.5, -0.6);
};

const drawCups = (context: CanvasRenderingContext2D, view: CupShuffleView, shuffle: Shuffle, now: number, you: number | undefined, pointerAt: Point | undefined) => {
    // Fades In As It Shows, Out Before The Next
    const fade = Math.min(ease((now - shuffle.at) / fadeFor), view.endedAt === null ? 1 : ease((view.endedAt + revealFor - lead - now) / fadeFor));
    if (fade <= 0) return;
    const ended = view.endedAt;
    const ball = ended === null ? shuffle.ball : finalOf(shuffle);
    // The Ball's Cup Lifts First, Every Cup At The Reveal
    const liftOf = (place: number) => (ended !== null ? ease((now - ended) / liftFor) : place === ball ? 1 - ease((now - shuffle.at - showFor) / liftFor) : 0);
    const spots = cupsAt(shuffle, now).map((spot, place) => ({ x: spot.x, y: spot.y - liftBy * liftOf(place) }));
    context.globalAlpha = fade;
    // Shadows Stay On The Table, Fainter Under A Lifted Cup
    spots.forEach((spot, place) => {
        const lift = liftOf(place);
        for (const [wide, high] of [[104, 22], [88, 15]]) disc(context, `rgba(0, 0, 0, ${0.24 - lift * 0.12})`, spot.x + 8, spot.y + liftBy * lift + cupHeight / 2 + 1, wide * (1 - lift * 0.15), high);
    });
    if (liftOf(ball) > 0) drawMarble(context, xOf(shuffle.cups, ball), rowY + cupHeight / 2 - ballRadius);
    drawBeakers(context, spots);
    // Your Guess Rings At Once, The Cup Under You Before, Each Fading In
    const pick = you === undefined ? undefined : view.picks[you];
    const open = ended === null && now >= shuffle.shuffledAt && now < shuffle.shuffledAt + guessFor;
    const hovered = open && pick === undefined && pointerAt ? placeAt(shuffle.cups, pointerAt) : -1;
    const hover = ease(shownFor("cupHover", hovered >= 0 ? hovered : null, now) / pressFor);
    const picked = ease(shownFor("cupPick", pick === undefined ? null : `${shuffle.round} ${pick}`, now) / fadeFor);
    if (hovered >= 0) ringCup(context, spots[hovered], colours.textFaint, hover);
    if (pick !== undefined) ringCup(context, spots[pick], colours.accent, picked);
    if (ended !== null) {
        context.globalAlpha = fade * ease((now - ended) / fadeFor);
        drawPicks(context, shuffle, view.picks, ball);
    }
    context.globalAlpha = 1;
};

export default {
    id: "cupShuffle",
    title: "Cup Shuffle",
    rule: "Follow the ball's cup, click it once the cups stop",
    blurb: "Keep your eye on the ball",
    track: "circus",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        round: 0,
        shuffle: null,
        guesses: [],
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        fastest: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const shuffle = game.shuffle;
        if (!shuffle || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        // Everyone Present Guessed, Or 4 S And The 150 Ms Wait
        const everyone = game.slots.every((slot) => game.away?.has(slot) || game.guesses.some((guess) => guess.slot === slot));
        if (!(everyone && now >= shuffle.shuffledAt) && now < shuffle.shuffledAt + guessFor + grace) return;
        settle(game, shuffle, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const shuffle = game.shuffle;
        if (!shuffle || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.guesses.some((guess) => guess.slot === slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        if (seen < shuffle.shuffledAt || seen >= shuffle.shuffledAt + guessFor) return;
        const place = placeAt(shuffle.cups, message);
        if (place < 0) return;
        game.guesses.push({ slot, place, seen });
        effects.push({ kind: "sound", name: "tick", slot });
    },

    // Each Round Shows Only From Its Announcement, 150 Ms Ahead
    view: (game) => ({
        endsAt: null,
        round: game.round,
        shuffle: game.shuffle,
        picks: Object.fromEntries(game.guesses.map((guess) => [guess.slot, guess.place])),
        endedAt: game.endedAt,
        points: game.points,
    }),

    // Nobody Follows A Rival To The Cup
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Loses The Cup More Often As The Rounds Quicken
    bot: (view, { slot, now, luck }) => {
        const shuffle = view.shuffle;
        if (!shuffle || view.picks[slot] !== undefined || now < shuffle.shuffledAt + 350 + luck(`wait ${shuffle.round}`) * 1300) return null;
        const answer = finalOf(shuffle);
        const place = luck(`lost ${shuffle.round}`) < 0.12 + shuffle.round * 0.08 ? Math.floor(luck(`guess ${shuffle.round}`) * shuffle.cups) : answer;
        return { x: xOf(shuffle.cups, place), y: rowY, click: true };
    },

    draw: (context, view, page) => {
        drawLayer(context, "cupShuffle", "tavern", paintTavern);
        drawCandleLight(context, page.now);
        drawRound(context, Math.max(view.round, 1), rounds);
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (view.shuffle) drawCups(context, view, view.shuffle, page.now, you, spot);
        // Every Pointer Hidden, Yours Drawn Here
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Tracker",
        lines: ["Never lost the cup", "Eyes on the ball"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: `${fastest}ms` }];
        }),
    }),
} satisfies MiniGame<CupShuffleGame, CupShuffleView>;

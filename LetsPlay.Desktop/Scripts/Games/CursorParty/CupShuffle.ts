import type { Control, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { pick, whole } from "../Random.ts";
import { belowRound, boardWidth, colours, countText, depths, drawFinds, drawRound, drawShadowOf, ease, fadeFor, gap, pointerSize, pressFor, radii, revealFor, ringGap, shownFor, strokes } from "../Theme.ts";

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

export const cupCounts = [4, 4, 5, 5, 6, 6];
export const rounds = cupCounts.length;
export const fewestSwaps = 6;
export const mostSwaps = 14;
export const slowestSwap = 440;
export const quickestSwap = 230;

// From Round 5 Each Swap Starts Before The Last Ends
export const overlapFrom = 5;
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

// Swaps Grow And Quicken, Two At Once From Round 5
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
    if (liftOf(ball) > 0) {
        const x = xOf(shuffle.cups, ball);
        const y = rowY + cupHeight / 2 - ballRadius;
        drawShadowOf(context, depths.slight, () => context.arc(x, y, ballRadius, 0, Math.PI * 2));
        context.beginPath();
        context.arc(x, y, ballRadius, 0, Math.PI * 2);
        context.fillStyle = colours.accent;
        context.fill();
    }
    drawShadowOf(context, depths.slight, () => spots.forEach((spot) => traceCup(context, spot.x, spot.y)));
    context.beginPath();
    spots.forEach((spot) => traceCup(context, spot.x, spot.y));
    context.fillStyle = colours.lifted;
    context.fill();
    context.lineWidth = strokes.hair;
    context.strokeStyle = colours.lineStrong;
    context.stroke();
    context.beginPath();
    spots.forEach((spot) => context.roundRect(spot.x - cupWidth / 2, spot.y + cupHeight / 2 - rimHeight, cupWidth, rimHeight, radii.small));
    context.fillStyle = colours.lineStrong;
    context.fill();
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
    track: "tense",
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

    draw: (context, view, page) => {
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

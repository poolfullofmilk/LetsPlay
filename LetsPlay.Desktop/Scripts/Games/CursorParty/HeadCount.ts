import type { Control, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarker, drawMarkers } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { block, disc, line, oak, shape, stone, tuft } from "../Scenery.ts";
import type { Box } from "../Theme.ts";
import { alphas, belowRound, boardHeight, boardWidth, colours, countText, depths, drawBoxes, drawLayer, drawPop, drawRound, drawText, drawTimerIn, ease, fadeFor, gap, padding, pillHeight, pointerSize, pressFor, radii, ringGap, shownFor, sizes, strokes, terrain, textWidth, timerWidth } from "../Theme.ts";
import { bounceIn, drawHat } from "../Toon.ts";

// What To Count, An Animal Or Anything Wearing A Hat
export type Ask = "duck" | "frog" | "mouse" | "hat";

// A Walker, And When It Sets Off
export interface Walker {
    kind: number;
    hat: number;
    lane: number;
    at: number;
}

export interface Parade {
    round: number;
    ask: Ask;
    walkers: Walker[];

    // Each Lane's Way, And How Long A Crossing Takes
    ways: number[];
    crossFor: number;
    at: number;
    opensAt: number;
    until: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface HeadCountGame extends MiniGameState {
    random: Random;
    round: number;
    asks: Ask[];
    parade: Parade | null;

    // This Round's Picks, And When The Last One Came
    picks: SomeSlots;
    pickedAt: number;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    exact: BySlot;
}

export interface HeadCountView {
    endsAt: null;
    round: number;
    parade: Parade | null;
    picked: number[];

    // Everyone's Picks, Only Once The Round Is Over
    picks: SomeSlots;
    endedAt: number | null;
    points: BySlot;
}

export const rounds = 4;
export const animals = ["duck", "frog", "mouse"] as const;
const names: { [ask in Ask]: string } = { duck: "Ducks", frog: "Frogs", mouse: "Mice", hat: "Hats" };

// Read What To Count, Watch, Then Answer
export const readFor = 1400;
export const paradeFor = 6500;
export const answerFor = 6000;
export const revealFor = 3500;

// Everyone Picked, Yet A Change Of Mind Still Counts
export const settleFor = 1200;

// Announced Ahead, So Pages Show It With The Host
export const lead = 150;
export const grace = 150;
export const firstAfter = 600;

// An Exact Count, One Less For Each Off
export const exactPays = 5;

// How Many Walk And Count, Round By Round
const crowds = [
    { least: 10, most: 12, right: [4, 7], crossFor: 3600 },
    { least: 14, most: 17, right: [6, 10], crossFor: 3200 },
    { least: 18, most: 21, right: [8, 13], crossFor: 2900 },
    { least: 22, most: 25, right: [9, 15], crossFor: 2600 },
] as const;

// Five Paths Nobody Crosses, So No Walker Ever Hides Another
const lanes = [372, 502, 632, 762, 892];
const outside = 90;
export const apart = 150;

// The Numbers 1 To 20 In Two Rows
export const numbers = 20;
const pad = { width: 128, height: 112, top: 560 };
const padLeft = (boardWidth - 10 * pad.width - 9 * gap) / 2;
export const padBoxes: Box[] = Array.from({ length: numbers }, (_, index) => ({ x: padLeft + (index % 10) * (pad.width + gap), y: pad.top + Math.floor(index / 10) * (pad.height + gap), width: pad.width, height: pad.height, radius: radii.panel }));
const pointer: Control = { mode: "point" };

const counts = (walker: Walker, ask: Ask) => (ask === "hat" ? walker.hat > 0 : animals[walker.kind] === ask);
export const countOf = (parade: Parade): number => parade.walkers.filter((walker) => counts(walker, parade.ask)).length;

// Where A Walker Is, From The Clock Alone
export const placeOf = (parade: Parade, walker: Walker, now: number): Point | null => {
    const share = (now - parade.at - readFor - walker.at) / parade.crossFor;
    if (share < 0 || share > 1) return null;
    const along = (boardWidth + outside * 2) * share - outside;
    return { x: parade.ways[walker.lane] > 0 ? along : boardWidth - along, y: lanes[walker.lane] };
};

export const paradeOf = (random: Random, round: number, ask: Ask, at: number): Parade => {
    const { least, most, right, crossFor } = crowds[round - 1];
    const total = Math.round(between(random, least, most));
    const wanted = Math.round(between(random, right[0], right[1]));
    // Each Lane Keeps Its Walkers apart Px Apart
    const spacing = (apart * crossFor) / (boardWidth + outside * 2);
    const taken: number[][] = lanes.map(() => []);
    const walkers = Array.from({ length: total }, (_, index): Walker => {
        const others = [0, 1, 2].filter((kind) => animals[kind] !== ask);
        const matching = index < wanted;
        const kind = ask === "hat" ? Math.floor(random() * 3) : matching ? animals.findIndex((animal) => animal === ask) : pick(random, others);
        // Hats Turn Up Before They Are Asked For, To Mislead
        const hatted = ask === "hat" ? matching : round > 1 && random() < 0.3;
        for (;;) {
            const lane = Math.floor(random() * lanes.length);
            const setsOff = Math.round(random() * (paradeFor - crossFor));
            if (taken[lane].some((other) => Math.abs(other - setsOff) < spacing)) continue;
            taken[lane].push(setsOff);
            return { kind, hat: hatted ? 1 + Math.floor(random() * 9) : 0, lane, at: setsOff };
        }
    });
    const opensAt = at + readFor + paradeFor;
    return { round, ask, walkers: shuffle(random, walkers), ways: lanes.map(() => (random() < 0.5 ? 1 : -1)), crossFor, at, opensAt, until: opensAt + answerFor };
};

const pointsFor = (picked: number | undefined, count: number) => (picked === undefined ? 0 : Math.max(0, exactPays - Math.abs(picked - count)));

// Made 150 Ms Before The Parade Is Announced
const startRound = (game: HeadCountGame, effects: Effect[]) => {
    game.round += 1;
    game.parade = paradeOf(game.random, game.round, game.asks[game.round - 1], game.nextAt);
    game.picks = {};
    game.pickedAt = 0;
    game.endedAt = null;
    effects.push({ kind: "sound", name: "ready", at: game.nextAt }, { kind: "sound", name: "signal", at: game.parade.opensAt }, { kind: "note", text: `Started Round ${game.round}, ${countOf(game.parade)} ${names[game.parade.ask]}` });
};

// Each Walker Drawn Facing Right, Its Feet At 0
const walkers: ((context: Paint, step: number) => void)[] = [
    (context, step) => {
        // Duck
        for (const side of [-1, 1]) line(context, "#f97316", 6, [[side * 9, -12], [side * 9 + step * side * 9, 0], [side * 9 + step * side * 9 + 9, 0]]);
        shape(context, "#f5b921", [[-34, -44], [-58, -60], [-44, -26]]);
        disc(context, "#fcd34d", -4, -34, 40, 27);
        disc(context, "#f5b921", -10, -32, 22, 14, 0.2);
        disc(context, "#fcd34d", 24, -68, 22);
        shape(context, "#f97316", [[42, -76], [64, -66], [42, -58]]);
        disc(context, "#1b1b20", 31, -73, 4.5);
        disc(context, "#ffffff", 32.5, -74.5, 1.6);
    },
    (context, step) => {
        // Frog
        for (const side of [-1, 1]) disc(context, "#15803d", side * 24 - 4 + step * 4, -8, 17, 8);
        disc(context, "#4ade80", 0, -30, 36, 26);
        disc(context, "#bbf7d0", 6, -22, 23, 15);
        for (const side of [-1, 1]) {
            disc(context, "#4ade80", side * 15 + 6, -55, 12);
            disc(context, "#ffffff", side * 15 + 8, -56, 8);
            disc(context, "#1b1b20", side * 15 + 10, -56, 4.5);
        }
        line(context, "#15803d", 3.5, [[-8, -36], [6, -31], [22, -36]]);
    },
    (context, step) => {
        // Mouse
        line(context, "#f9a8d4", 5, [[-34, -18], [-54, -26 - step * 6], [-70, -14]]);
        for (const side of [-1, 1]) disc(context, "#f9a8d4", side * 16 + step * side * 6, -4, 10, 5);
        disc(context, "#a8b3c4", -4, -27, 38, 24);
        disc(context, "#c9d1dd", 26, -36, 22, 19);
        for (const ear of [10, 30]) {
            disc(context, "#a8b3c4", ear, -58, 14);
            disc(context, "#f9a8d4", ear, -58, 8.5);
        }
        disc(context, "#1b1b20", 33, -40, 4.5);
        disc(context, "#ffffff", 34.5, -41.5, 1.6);
        disc(context, "#ec4899", 48, -33, 4.5);
    },
];
const heads = [{ x: 24, y: -86 }, { x: 6, y: -64 }, { x: 22, y: -62 }];

const drawWalker = (context: Paint, { kind, hat }: Pick<Walker, "kind" | "hat">, x: number, y: number, way: number, size: number, beat: number) => {
    const step = Math.sin(beat);
    const hop = Math.abs(step) * (kind === 1 ? 26 : 6);
    disc(context, "rgba(0, 0, 0, 0.28)", x, y + 2, 42 * size * (1 - hop / 90), 9 * size);
    context.save();
    context.translate(x, y - hop * size);
    context.scale(way * size, size);
    context.rotate(kind === 0 ? step * 0.07 : 0);
    walkers[kind](context, kind === 1 ? 0 : step);
    drawHat(context, hat, heads[kind].x, heads[kind].y, 17);
    context.restore();
};

// A Garden In The Sun, Five Paths Between Flower Beds
const paintGarden = (context: Paint) => {
    const random = seeded(48);
    context.fillStyle = terrain.grass;
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (let stripe = 0; stripe < boardWidth; stripe += 240) block(context, terrain.meadow, stripe, 0, 120, boardHeight, 0);
    for (const lane of lanes) {
        block(context, terrain.shadow, -20, lane - 24, boardWidth + 40, 56, 0);
        block(context, terrain.lane, -20, lane - 28, boardWidth + 40, 52, 0);
        block(context, terrain.sand, -20, lane - 24, boardWidth + 40, 40, 0);
        for (let pebble = 0; pebble < 34; pebble++) disc(context, terrain.lane, random() * boardWidth, lane - 18 + random() * 28, between(random, 3, 7), between(random, 2, 4));
        for (let blade = 0; blade < 26; blade++) tuft(context, terrain.leaf, random() * boardWidth, lane + between(random, 36, 92), between(random, 0.7, 1.2));
        for (let flower = 0; flower < 16; flower++) {
            const [x, y] = [random() * boardWidth, lane + between(random, 42, 88)];
            const colour = pick(random, [terrain.bloom, terrain.gold, terrain.sail, terrain.macaw]);
            for (let petal = 0; petal < 5; petal++) disc(context, colour, x + Math.cos(petal * 1.257) * 6, y + Math.sin(petal * 1.257) * 5, 4.5);
            disc(context, terrain.thatch, x, y, 3.5);
        }
    }
    for (let bush = 0; bush < 17; bush++) oak(context, bush * 120 + between(random, -20, 20), 262 + random() * 12, 0.9);
    for (let edging = 0; edging < 12; edging++) stone(context, "cove", 60 + edging * 165 + random() * 50, 1010 + random() * 40, 0.8);
};

const drawAsk = (context: Paint, parade: Parade, now: number) => {
    const text = `Count the ${names[parade.ask]}`;
    const width = textWidth(context, text, sizes.heading, 700) + 150;
    const pop = bounceIn((now - parade.at) / 350);
    context.save();
    context.translate(boardWidth / 2, belowRound + 48);
    context.scale(pop, pop);
    drawBoxes(context, [{ x: -width / 2, y: -44, width, height: 88, radius: radii.pill }], { fill: colours.popover, depth: depths.panel });
    if (parade.ask === "hat") drawHat(context, 2, -width / 2 + 62, 22, 26);
    else drawWalker(context, { kind: animals.findIndex((animal) => animal === parade.ask), hat: 0 }, -width / 2 + 60, 30, 1, 0.72, 0);
    drawText(context, text, -width / 2 + 112, 2, { size: sizes.heading, weight: 700 });
    context.restore();
};

const drawPads = (context: Paint, view: HeadCountView, parade: Parade, own: number | undefined, spot: Point | undefined, now: number) => {
    const ended = view.endedAt;
    const settled = ended === null ? 0 : ease((now - ended) / fadeFor);
    const right = countOf(parade);
    drawBoxes(context, padBoxes, { fill: colours.popover });
    for (const [index, box] of padBoxes.entries()) {
        const number = index + 1;
        const mine = own === number;
        const over = ended === null && spot && spot.x >= box.x && spot.x <= box.x + box.width && spot.y >= box.y && spot.y <= box.y + box.height;
        const fill = number === right && settled ? colours.goodTonal : mine ? colours.tonal : over ? colours.hover : null;
        if (fill) {
            context.fillStyle = fill;
            context.beginPath();
            context.roundRect(box.x, box.y, box.width, box.height, box.radius);
            context.fill();
        }
        // Whoever Picked It Moves In Under The Number
        const pickers = ended === null ? [] : Object.keys(view.picks).map(Number).filter((slot) => view.picks[slot] === number);
        const up = pickers.length ? 22 * settled : 0;
        drawText(context, String(number), box.x + box.width / 2, box.y + box.height / 2 - up, { size: sizes.heading, weight: 700, colour: number === right && settled ? colours.good : mine ? colours.accent : colours.text, align: "center" });
        const spacing = Math.min(30, (box.width - 36) / Math.max(1, pickers.length - 1));
        context.globalAlpha = settled;
        for (const [place, slot] of pickers.entries()) drawMarker(context, slot, box.x + box.width / 2 + (place - (pickers.length - 1) / 2) * spacing, box.y + box.height - 28, 11);
        context.globalAlpha = 1;
        if (!mine && !(number === right && settled)) continue;
        context.beginPath();
        context.roundRect(box.x - ringGap / 2, box.y - ringGap / 2, box.width + ringGap, box.height + ringGap, box.radius + ringGap / 2);
        context.lineWidth = strokes.ring;
        context.strokeStyle = number === right && settled ? colours.good : colours.accent;
        context.stroke();
    }
};

// What To Do, Then How You Did
const drawLineOf = (context: Paint, view: HeadCountView, parade: Parade, own: number | undefined, playing: boolean, now: number) => {
    const count = countOf(parade);
    const y = pad.top - 80;
    if (view.endedAt === null) {
        const width = timerWidth(context);
        const text = own === undefined ? "How many did you count" : "Click another to change your mind";
        const wide = textWidth(context, text, sizes.title, 700) + width + padding;
        drawText(context, text, (boardWidth - wide) / 2, y + pillHeight / 2, { size: sizes.title, weight: 700 });
        const box = { x: (boardWidth + wide) / 2 - width, y, width, height: pillHeight, radius: radii.pill };
        drawBoxes(context, [box]);
        return drawTimerIn(context, box, parade.until - now);
    }
    const pop = bounceIn((now - view.endedAt) / 350);
    context.save();
    context.translate(boardWidth / 2, y + pillHeight / 2);
    context.scale(pop, pop);
    drawText(context, `There were ${count}`, 0, 0, { size: sizes.heading, weight: 700, colour: colours.good, align: "center" });
    context.restore();
    if (!playing || own === undefined) return;
    const off = Math.abs(own - count);
    drawPop(context, `${off ? `Off by ${off}` : "Exact"}, +${pointsFor(own, count)}`, padBoxes[own - 1].x + pad.width / 2, padBoxes[own - 1].y - 14, (now - view.endedAt) / 3, off ? colours.warning : colours.good);
};

export default {
    id: "headCount",
    title: "Head Count",
    rule: "Count only what it asks for, then pick your number",
    blurb: "Ducks, frogs, mice and hats",
    track: "think",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        round: 0,
        // Every Animal Once, Hats Last
        asks: [...shuffle(random, [...animals]), "hat"],
        parade: null,
        picks: {},
        pickedAt: 0,
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        exact: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        const parade = game.parade;
        if (!parade || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        if (now < parade.opensAt) return;
        const everyone = game.slots.every((slot) => game.away?.has(slot) || game.picks[slot] !== undefined);
        if (now < parade.until + grace && !(everyone && now >= game.pickedAt + settleFor)) return;
        game.endedAt = Math.round(now);
        game.nextAt = game.endedAt + revealFor;
        const count = countOf(parade);
        for (const slot of game.slots) {
            const points = pointsFor(game.picks[slot], count);
            game.points[slot] += points;
            if (points === exactPays) game.exact[slot] += 1;
            effects.push({ kind: "sound", name: points === exactPays ? "win" : points ? "hit" : "miss", slot });
        }
    },

    click: (game, slot, message, now, effects) => {
        const parade = game.parade;
        if (!parade || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        if (seen < parade.opensAt || seen >= parade.until) return;
        const index = padBoxes.findIndex((box) => message.x >= box.x && message.x <= box.x + box.width && message.y >= box.y && message.y <= box.y + box.height);
        if (index < 0 || game.picks[slot] === index + 1) return;
        game.picks[slot] = index + 1;
        game.pickedAt = now;
        effects.push({ kind: "sound", name: "tick", slot });
    },

    view: (game) => ({
        endsAt: null,
        round: game.round,
        parade: game.parade,
        picked: game.slots.filter((slot) => game.picks[slot] !== undefined),
        picks: game.endedAt === null ? {} : game.picks,
        endedAt: game.endedAt,
        points: game.points,
    }),

    // Only Your Own Pick Before The Reveal
    secret: (game, slot) => game.picks[slot] ?? null,

    // Nobody Follows A Rival To The Number
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Counts Well, Off By One Or Two Now And Then
    bot: (view, page) => {
        const parade = view.parade;
        if (!parade || view.endedAt !== null || view.picked.includes(page.slot) || page.now < parade.opensAt + 700 + page.luck(`late ${parade.round}`) * 2200) return null;
        const slip = page.luck(`slip ${parade.round}`);
        const off = slip < 0.4 ? 0 : slip < 0.8 ? 1 : 2;
        const picked = countOf(parade) + off * (page.luck(`way ${parade.round}`) < 0.6 ? -1 : 1);
        const box = padBoxes[Math.min(numbers, Math.max(1, picked)) - 1];
        return { x: box.x + box.width / 2, y: box.y + box.height / 2, click: true };
    },

    draw: (context, view, page) => {
        const { now, you, secret } = page;
        drawLayer(context, "headCount", "garden", paintGarden);
        drawRound(context, Math.max(view.round, 1), rounds);
        const parade = view.parade;
        const playing = you !== undefined && view.points[you] !== undefined;
        const spot = playing ? page.positions?.[you] : undefined;
        if (parade && now >= parade.at) {
            for (const walker of parade.walkers) {
                const place = placeOf(parade, walker, now);
                if (place) drawWalker(context, walker, place.x, place.y, parade.ways[walker.lane], 1, (now - parade.at - walker.at) / (walker.kind === 1 ? 150 : 95));
            }
            drawAsk(context, parade, now);
            if (now >= parade.opensAt) {
                const own = typeof secret === "number" ? secret : undefined;
                context.globalAlpha = ease((now - parade.opensAt) / fadeFor);
                if (context.globalAlpha === 1) {
                    drawPads(context, view, parade, own, spot ?? undefined, now);
                    drawLineOf(context, view, parade, own, playing, now);
                } else drawBoxes(context, padBoxes, { fill: colours.popover });
                context.globalAlpha = 1;
            }
        }
        // Every Pointer Hidden, Yours Drawn Here
        if (!playing || !spot) return;
        const pressed = 1 - 0.25 * (1 - ease(shownFor("headCount pick", typeof secret === "number" ? secret : null, now) / pressFor));
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize * pressed, alpha: parade && now < parade.opensAt ? alphas.soft : 1 }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Bean Counter",
        lines: ["Never loses count", "Nothing walked past them"],
        lowest: false,
        entries: game.slots.filter((slot) => game.exact[slot] >= 2).map((slot) => ({ slot, value: game.exact[slot], text: `${game.exact[slot]} Exact` })),
    }),
} satisfies MiniGame<HeadCountGame, HeadCountView>;

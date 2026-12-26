import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Random, SomeSlots } from "../Contract.ts";
import { clamp, isIn } from "../Geometry.ts";
import { isClick, pointing } from "../Contract.ts";
import { drawMarker, drawMarkers, yoursLast } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { block, disc, line, oak, shape, rocks, tuft, shade, flood } from "../Scenery.ts";
import type { Box } from "../Theme.ts";
import { belowRound, boardHeight, boardWidth, colours, countText, depths, drawBoxes, drawLayer, drawPlate, drawPop, drawRound, drawText, drawTimerIn, ease, fadeFor, gap, markers, padding, pillHeight, pointerSize, pressFor, radii, shownFor, sizes, terrain, textWidth, timerWidth, drawOutline } from "../Theme.ts";
import { bounceIn, drawHat, hats } from "../Toon.ts";
import { firstAfter, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { bali, drawRiceLife, drawVale, layRice, layVale, signHat, walkerToy } from "../Toy/Places/HeadCount.ts";

interface Ask {
    text: string;
    kinds?: number[];
    hat?: boolean | number;
    way?: number;
}

interface Walker {
    kind: number;
    hat: number;
    lane: number;
    at: number;
}

interface Parade {
    round: number;
    ask: Ask;
    walkers: Walker[];
    ways: number[];
    crossFors: number[];
    sway: number;
    late: boolean;
    at: number;
    opensAt: number;
    until: number;
}

export interface HeadCountGame extends MiniGameState {
    random: Random;
    round: number;
    asks: Ask[];
    parade: Parade | null;
    picks: SomeSlots;
    pickedAt: number;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    exact: BySlot;
}

interface HeadCountView {
    endsAt: null;
    round: number;
    parade: Parade | null;
    picked: number[];
    picks: SomeSlots;
    endedAt: number | null;
    points: BySlot;
}

const animals = ["Ducks", "Frogs", "Mice", "Rabbits"];
const every = [0, 1, 2, 3];
const single: Ask[] = every.map((kind) => ({ text: `the ${animals[kind]}`, kinds: [kind] }));
export const asks: Ask[][] = [
    single,
    [{ text: "the Hats", hat: true }, { text: "the Animals Without a Hat", hat: false }, { text: "the Crowns", hat: 3 }, { text: "the Cowboy Hats", hat: 5 }, { text: "the Wizard Hats", hat: 6 }],
    every.flatMap((kind) => [{ text: `the ${animals[kind]} in a Hat`, kinds: [kind], hat: true }, { text: `the ${animals[kind]} Without a Hat`, kinds: [kind], hat: false }]),
    [
        ...every.map((kind) => ({ text: `Everyone But the ${animals[kind]}`, kinds: every.filter((other) => other !== kind) })),
        ...every.flatMap((kind) => every.slice(kind + 1).map((other) => ({ text: `the ${animals[kind]} and ${animals[other]}`, kinds: [kind, other] }))),
        ...every.flatMap((kind) => [-1, 1].map((way) => ({ text: `the ${animals[kind]} Going ${way > 0 ? "Right" : "Left"}`, kinds: [kind], way }))),
    ],
    [...single, { text: "the Hats", hat: true }],
];
export const rounds = asks.length;

export const readFor = 1800;
export const paradeFor = 6500;
export const answerFor = 6000;
export const revealFor = 3500;

export const settleFor = 1200;

export const exactPays = 5;

const crowds = [
    { least: 15, most: 18, right: [5, 9], crossFor: 3400, sway: 0 },
    { least: 19, most: 22, right: [6, 11], crossFor: 3100, sway: 0 },
    { least: 23, most: 26, right: [6, 11], crossFor: 2900, sway: 40 },
    { least: 26, most: 30, right: [8, 14], crossFor: 2700, sway: 60 },
    { least: 20, most: 24, right: [5, 9], crossFor: 2900, sway: 40 },
] as const;

const lanes = [372, 502, 632, 762, 892];
const outside = 140;
export const apart = 150;

export const numbers = 20;
const pad = { width: 128, height: 112, top: 560 };
const padLeft = (boardWidth - 10 * pad.width - 9 * gap) / 2;
export const padBoxes: Box[] = Array.from({ length: numbers }, (_, index) => ({ x: padLeft + (index % 10) * (pad.width + gap), y: pad.top + Math.floor(index / 10) * (pad.height + gap), width: pad.width, height: pad.height, radius: radii.panel }));
const counts = ({ kind, hat, lane }: Omit<Walker, "at">, ask: Ask, ways: readonly number[]) => (!ask.kinds || ask.kinds.includes(kind)) && (ask.hat === undefined || (typeof ask.hat === "number" ? hat === ask.hat : hat > 0 === ask.hat)) && (!ask.way || ways[lane] === ask.way);
export const countOf = ({ walkers, ask, ways }: Parade): number => walkers.filter((walker) => counts(walker, ask, ways)).length;

export const placeOf = (parade: Parade, walker: Walker, now: number): Point | null => {
    const share = (now - parade.at - readFor - walker.at) / parade.crossFors[walker.lane];
    if (share < 0 || share > 1) return null;
    const along = (boardWidth + outside * 2) * share - outside + parade.sway * Math.sin((now - parade.at) / 420 + walker.lane * 2);
    return { x: parade.ways[walker.lane] > 0 ? along : boardWidth - along, y: lanes[walker.lane] };
};

export const paradeOf = (random: Random, round: number, ask: Ask, at: number): Parade => {
    const { least, most, right, crossFor, sway } = crowds[round - 1];
    const total = Math.round(between(random, least, most));
    const wanted = Math.round(between(random, right[0], right[1]));
    const ways = shuffle(random, [1, 1, -1, -1, pick(random, [1, -1])]);
    const crossFors = lanes.map(() => Math.round(crossFor * between(random, 0.85, 1.1)));
    const taken: number[][] = lanes.map(() => []);
    const walkers = Array.from({ length: total }, (_, index): Walker => {
        for (;;) {
            const lane = Math.floor(random() * lanes.length);
            const walker = { kind: pick(random, every), hat: random() < 0.5 ? 1 + Math.floor(random() * (hats.length - 1)) : 0, lane, at: Math.round(random() * (paradeFor - crossFors[lane])) };
            const spacing = (apart * crossFors[lane]) / (boardWidth + outside * 2);
            if (counts(walker, ask, ways) !== index < wanted || taken[lane].some((other) => Math.abs(other - walker.at) < spacing)) continue;
            taken[lane].push(walker.at);
            return walker;
        }
    });
    const opensAt = at + readFor + paradeFor;
    return { round, ask, walkers: shuffle(random, walkers), ways, crossFors, sway, late: round === rounds, at, opensAt, until: opensAt + answerFor };
};

const pointsFor = (picked: number | undefined, count: number) => (picked === undefined ? 0 : Math.max(0, exactPays - Math.abs(picked - count)));

const startRound = (game: HeadCountGame, effects: Effect[]) => {
    game.round += 1;
    game.parade = paradeOf(game.random, game.round, game.asks[game.round - 1], game.nextAt);
    game.picks = {};
    game.pickedAt = 0;
    game.endedAt = null;
    effects.push({ kind: "sound", name: "ready", at: game.nextAt }, { kind: "sound", name: "signal", at: game.parade.opensAt }, { kind: "note", text: `Started Round ${game.round}, ${countOf(game.parade)} Are ${game.parade.ask.text}` });
};

const walkers: ((context: Paint, step: number) => void)[] = [
    (context, step) => {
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
    (context, step) => {
        for (const side of [-1, 1]) disc(context, "#d9c4a5", side * 18 - 2 + step * side * 5, -5, 14, 6);
        disc(context, "#ffffff", -38, -24, 11);
        disc(context, "#ead9c0", -4, -28, 36, 25);
        for (const [x, tilt] of [[6, -0.35], [24, 0]]) {
            disc(context, "#ead9c0", x, -82, 9, 26, tilt);
            disc(context, "#f9a8d4", x, -80, 4.5, 18, tilt);
        }
        disc(context, "#f6ebda", 24, -48, 22, 20);
        disc(context, "#1b1b20", 32, -52, 4.5);
        disc(context, "#ffffff", 33.5, -53.5, 1.6);
        disc(context, "#ec4899", 45, -46, 4);
    },
];
const heads = [{ x: 24, y: -86 }, { x: 6, y: -64 }, { x: 22, y: -62 }, { x: 24, y: -66 }];
const hops = [6, 26, 6, 20];
const beats = [95, 150, 95, 120];

const drawWalker = (context: Paint, { kind, hat }: Pick<Walker, "kind" | "hat">, x: number, y: number, way: number, size: number, beat: number) => {
    const step = Math.sin(beat);
    const hop = Math.abs(step) * hops[kind];
    shade(context, x + 10 * size + hop * 0.7, y + 1, 46 * size * (1 - hop / 90), 10 * size, -0.05, 0.38);
    if (walkerToy(context, kind, hat, x, y, way, size, step, hop, beat)) return;
    context.save();
    context.translate(x, y - hop * size);
    context.scale(way * size, size);
    context.rotate(kind === 0 ? step * 0.07 : 0);
    walkers[kind](context, kind === 1 ? 0 : step);
    drawHat(context, hat, heads[kind].x, heads[kind].y, 17);
    context.restore();
};

const paintGarden = (context: Paint) => {
    const random = seeded(48);
    flood(context, terrain.grass);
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
    for (let edging = 0; edging < 12; edging++) rocks(context, 60 + edging * 165 + random() * 50, 1010 + random() * 40, 0.8);
};

const middles = [[0.5, -1], [13.5, 10.5], [9, 9], [-5, 0]];
const hatMiddles: { [hat: number]: number } = { 2: 4, 3: 5.5, 5: 9, 6: 0 };
const drawAsk = (context: Paint, { ask, at, opensAt, late }: Parade, now: number) => {
    const waits = late && now < opensAt;
    const text = waits ? "Remember Everyone" : `Count ${ask.text}`;
    const { kinds = [], hat, way = 1 } = waits ? {} : ask;
    const shown = kinds.length < 3 ? kinds : [];
    const icons = shown.length || (hat && !kinds.length ? 1 : 0);
    const width = textWidth(context, text, sizes.heading, 700) + 60 + icons * 92;
    const pop = bounceIn((now - (late && !waits ? opensAt : at)) / 350);
    context.save();
    context.translate(boardWidth / 2, belowRound + 44);
    context.scale(pop, pop);
    drawBoxes(context, [{ x: -width / 2, y: -44, width, height: 88, radius: radii.pill }], { fill: colours.popover, depth: depths.panel });
    const worn = hat === true ? 2 : Number(hat);
    const hatY = 22 - (hatMiddles[worn] ?? 4);
    if (icons > shown.length && !signHat(context, worn, -width / 2 + 66, hatY)) drawHat(context, worn, -width / 2 + 66, hatY, 24);
    for (const [place, kind] of shown.entries()) drawWalker(context, { kind, hat: hat ? 2 : 0 }, -width / 2 + 66 + place * 92, 32 - middles[kind][hat ? 1 : 0], way, hat ? 0.56 : 0.66, 0);
    drawText(context, text, -width / 2 + 30 + icons * 92, 2, { size: sizes.heading, weight: 700 });
    context.restore();
};

const drawPads = (context: Paint, view: HeadCountView, parade: Parade, own: number | undefined, spot: Point | undefined, { now, you }: DrawPage) => {
    const ended = view.endedAt;
    const settled = ended === null ? 0 : ease((now - ended) / fadeFor);
    const right = countOf(parade);
    const isOver = (box: Box) => ended === null && spot && isIn(box, spot);
    const base = context.globalAlpha;
    drawBoxes(context, padBoxes.map((box, index) => ({ ...box, tint: index + 1 === right && settled ? colours.goodTonal : index + 1 === own ? colours.tonal : isOver(box) ? colours.hover : null })), { fill: colours.popover });
    for (const [index, box] of padBoxes.entries()) {
        const number = index + 1;
        const mine = own === number;
        const pickers = ended === null ? [] : yoursLast(view.picks, you).flatMap(([slot, picked]) => (picked === number ? [Number(slot)] : []));
        const up = pickers.length ? 22 * settled : 0;
        drawText(context, String(number), box.x + box.width / 2, box.y + box.height / 2 - up, { size: sizes.heading, weight: 700, colour: number === right && settled ? colours.good : mine ? colours.accent : colours.text, align: "center" });
        const spacing = Math.min(30, (box.width - 36) / Math.max(1, pickers.length - 1));
        context.globalAlpha = base * settled;
        for (const [place, slot] of pickers.entries()) drawMarker(context, slot, box.x + box.width / 2 + (place - (pickers.length - 1) / 2) * spacing, box.y + box.height - 28, markers.small);
        context.globalAlpha = base;
        if (number === right && settled) drawOutline(context, box, colours.good);
        else if (mine) drawOutline(context, box, colours.accent);
    }
};

const drawLineOf = (context: Paint, view: HeadCountView, parade: Parade, own: number | undefined, playing: boolean, now: number) => {
    const count = countOf(parade);
    const y = pad.top - 80;
    if (view.endedAt === null) {
        const width = timerWidth(context);
        const text = own === undefined ? "How many did you count" : "Click another to change your mind";
        const wide = padding + textWidth(context, text, sizes.title, 700) + width;
        const box = { x: (boardWidth - wide) / 2, y, width: wide, height: pillHeight, radius: radii.pill };
        drawBoxes(context, [box]);
        drawText(context, text, box.x + padding, y + pillHeight / 2, { size: sizes.title, weight: 700 });
        return drawTimerIn(context, { ...box, x: box.x + wide - width, width }, parade.until - now);
    }
    const pop = bounceIn((now - view.endedAt) / 350);
    context.save();
    context.translate(boardWidth / 2, y - pillHeight / 2);
    context.scale(pop, pop);
    drawPlate(context, `There were ${count}`, 0, 0, sizes.heading);
    context.restore();
    if (!playing || own === undefined) return;
    const off = Math.abs(own - count);
    drawPop(context, `${off ? `Off by ${off}` : "Exact"} · +${pointsFor(own, count)}`, padBoxes[own - 1].x + pad.width / 2, padBoxes[own - 1].y - gap, (now - view.endedAt) / 3, off ? colours.warning : colours.good);
};

export default {
    id: "headCount",
    title: "Head Count",
    rules: ["Count only what it asks for", "Then pick your number"],
    blurb: "Count the animals going by",
    track: "puzzle",
    mouse: "point",
    air: "petals",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        round: 0,
        asks: asks.map((level) => pick(random, level)),
        parade: null,
        picks: {},
        pickedAt: 0,
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: zeros(slots),
        exact: zeros(slots),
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
        const seen = now - message.lag;
        if (seen < parade.opensAt || seen >= parade.until) return;
        const index = padBoxes.findIndex((box) => isIn(box, message));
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

    secret: (game, slot) => game.picks[slot] ?? null,

    luckySpots: () => [],

    marks: allHidden,

    control: () => pointing,

    bot: (view, page) => {
        const parade = view.parade;
        if (!parade || view.endedAt !== null || view.picked.includes(page.slot) || page.now < parade.opensAt + 700 + page.luck(`late ${parade.round}`) * 2200) return null;
        const slip = page.luck(`slip ${parade.round}`);
        const off = slip < 0.4 ? 0 : slip < 0.8 ? 1 : 2;
        const picked = countOf(parade) + off * (page.luck(`way ${parade.round}`) < 0.6 ? -1 : 1);
        const box = padBoxes[clamp(picked, 1, numbers) - 1];
        return { x: box.x + box.width / 2, y: box.y + box.height / 2, click: true };
    },

    draw: (context, view, page) => {
        const { now, you, secret } = page;
        if (bali.sky(context, "headCount", now, 0) && bali.layer(context, "headCount vale", "vale", layVale)) {
            bali.hazed(context, 420, () => drawVale(context, now));
            bali.layer(context, "headCount", "rice", layRice);
            bali.hazed(context, 900, () => drawRiceLife(context, now));
        } else drawLayer(context, "headCount", "garden", paintGarden);
        drawRound(context, Math.max(view.round, 1), rounds);
        const parade = view.parade;
        const playing = you !== undefined && view.points[you] !== undefined;
        const spot = playing ? page.positions?.[you] : undefined;
        if (parade && now >= parade.at) {
            for (const walker of parade.walkers) {
                const place = placeOf(parade, walker, now);
                if (place) drawWalker(context, walker, place.x, place.y, parade.ways[walker.lane], 1, (now - parade.at - walker.at) / beats[walker.kind]);
            }
            drawAsk(context, parade, now);
            if (now >= parade.opensAt) {
                const own = typeof secret === "number" ? secret : undefined;
                context.globalAlpha = ease((now - parade.opensAt) / fadeFor);
                drawPads(context, view, parade, own, spot, page);
                drawLineOf(context, view, parade, own, playing, now);
                context.globalAlpha = 1;
            }
        }
        if (!playing || !spot || (parade && now < parade.opensAt)) return;
        const pressed = 1 - 0.25 * (1 - ease(shownFor("headCount pick", typeof secret === "number" ? secret : null, now) / pressFor));
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize * pressed }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Bean Counter",
        lines: ["Never loses count", "Nothing walked past them"],
        lowest: false,
        entries: game.slots.filter((slot) => game.exact[slot] >= 2).map((slot) => ({ slot, value: game.exact[slot], text: `${game.exact[slot]} Exact` })),
    }),
} satisfies MiniGame<HeadCountGame, HeadCountView>;

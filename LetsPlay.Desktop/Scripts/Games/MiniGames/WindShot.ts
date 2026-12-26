import { type BySlot, type DrawPage, type Effect, type MiniGame, type MiniGameState, type Point, type Random, isClick, pointing } from "../Contract.ts";
import { clamp, mix, smooth } from "../Geometry.ts";
import { drawMarker, drawMarkers, lookOf } from "../Players.ts";
import { between, newSeed, pick, seeded, shuffle, whole } from "../Random.ts";
import { type Paint, type Spot, block, bush, cloud, disc, flood, line, oak, ring, shade, shadow, shape, vignette, wash } from "../Scenery.ts";
import { alpha, belowRound, boardWidth, cardsTop, colours, countText, domed, drawFinds, drawLayer, drawPlate, drawPop, drawResultCards, drawRound, drawText, ease, fadeFor, markers, pillHeight, pointerSize, roundTop, sizes, strokes, swell, terrain } from "../Theme.ts";
import { answerFor, firstAfter, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { arrowStep, arrowToy, bannerToy, drawComingSign, drawFairLife, drawGrass, drawMoves, drawSockToy, drawWayToy, fair, layFair, layStand, pieceToy, way } from "../Toy/Places/WindShot.ts";
import { layAhead } from "../Toy/Toys.ts";
import { paintCastle, paintSign, waving } from "./MiniGolf.ts";

interface Turn {
    at: number;
    wind: number;
}

interface End {
    round: number;
    kind: Kind;
    seed: number;
    at: number;
    until: number;
    wind: number;
    turn: Turn | null;
}

interface Shot extends Point {
    part: number;
    score: number;
    at: number;
}

type Shots = { [slot: number]: Shot };

export interface WindShotGame extends MiniGameState {
    random: Random;
    order: Kind[];
    end: End;
    called: number;
    next: End | null;
    shots: Shots;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    tens: BySlot;
}

interface WindShotView {
    endsAt: number;
    end: End;
    next: End | null;
    shot: number[];
    shots: Shots | null;
    endedAt: number | null;
    points: BySlot;
}

export const rounds = 10;
export const shootFor = 7000;
export const revealFor = 3000;
export const turnsFrom = 4;
export const turnTold = 1000;
export const turnFor = 500;

export const ringWidth = 32;
export const best = 10;
const swayBy = { x: 42, y: 30 };

type Look = "rings" | "apple" | "head" | "straw" | "shield" | "duck" | "plate" | "boar" | "bush" | "bale" | "balloon" | "pumpkin" | "aloft";
interface Piece extends Point {
    look: Look;
    radius: number;
    worth: number;
    rings?: number;
    squeeze?: number;
    turned?: number;
}

type Parts = (since: number, over: number) => Piece[];
interface Stand {
    parts: Parts;
    flies?: boolean;
    x?: number;
    tone: number;
}

const ringed = (x: number, y: number, radius: number, rings = 5, look: Look = "rings"): Piece => ({ look, x, y, radius, worth: best, rings });
const wave = (since: number, turn: number, late = 0): number => Math.sin((since / turn + late) * Math.PI * 2);
const grown = (share: number): number => clamp(Math.min(share, 1 - share) * 9, 0.02, 1);
const sided = (random: Random): number => (random() < 0.5 ? -1 : 1);
const range = (count: number): number[] => Array.from({ length: count }, (_, index) => index);

const field = { left: 560, right: 1580, middle: 1070, ground: 872 };
const high = 206;
const beltRows = [{ y: 408, radius: 48, worths: [10, 7] }, { y: 622, radius: 60, worths: [5, 3] }];
const balesAt = [0, 1, 2, 3].map((index) => ({ x: 670 + index * 268, y: 770 + (index % 2) * 26 }));

const kinds = {
    still: (random) => {
        const x = between(random, 890, 1250);
        return { parts: () => [ringed(x, 520, 320, 10)] };
    },
    shields: (random) => {
        const [x, worths] = [between(random, 890, 1250), shuffle(random, [1, 2, 3, 4, 5, 6, 7, 8, 10])];
        return { x, parts: () => worths.map((worth, index) => ({ look: "shield", x: x + ((index % 3) - 1) * 176, y: 336 + Math.floor(index / 3) * 170, radius: 74, worth })) };
    },
    apples: (random) => {
        const count = whole(random, 3, 4);
        const men = range(count).map((index) => ({ x: field.left + 60 + (index + between(random, 0.3, 0.7)) * ((field.right - field.left - 120) / count), foot: between(random, 790, 850), size: between(random, 0.95, 1.25) }));
        return { parts: () => men.flatMap(({ x, foot, size }): Piece[] => [{ look: "straw", x, y: foot - 178 * size, radius: 80 * size, worth: 3 }, { look: "head", x, y: foot - 296 * size, radius: 44 * size, worth: 3 }, { look: "apple", x, y: foot - 296 * size - 72, radius: 38, worth: best }]) };
    },
    far: (random) => {
        const x = between(random, 720, 1440);
        return { parts: () => [ringed(x, between(seeded(Math.round(x)), 420, 490), 100)] };
    },
    scales: (random) => {
        const [x, side] = [between(random, 1045, 1095), sided(random)];
        return { x, parts: (since) => [-1, 1].map((end) => { const lean = wave(since, 5400) * 0.36 * side; return ringed(x + end * 320 * Math.cos(lean), 300 + end * 320 * Math.sin(lean) + 226, 160); }) };
    },
    glide: (random) => {
        const [side, pace] = [sided(random), between(random, 4600, 6000)];
        return { parts: (since) => [ringed(field.middle + wave(since, pace) * side * 215, 530, 290, 10)] };
    },
    lift: (random) => {
        const [x, side] = [between(random, 820, 1320), sided(random)];
        return { x, parts: (since) => [ringed(x, 515 + wave(since, 4400) * side * 160, 180)] };
    },
    swing: (random) => {
        const [x, side] = [between(random, 1040, 1100), sided(random)];
        return { x, parts: (since) => { const lean = wave(since, 3800) * side * 0.82; return [ringed(x + Math.sin(lean) * 370, high + Math.cos(lean) * 370, 160)]; } };
    },
    spin: (random) => {
        const x = between(random, 850, 1290);
        return { x, parts: (since, over) => [{ ...ringed(x, 510, 280, 10), squeeze: Math.max(0.08, Math.abs(Math.cos((since / 5200) * Math.PI * 2)), over) }] };
    },
    boar: (random) => {
        const [side, late] = [sided(random), random()];
        const bushes = shuffle(random, [0, 1, 2, 3]).slice(0, 2).map((index) => 740 + index * 210);
        return {
            parts: (since) => {
                const turn = (since / 2600 + late) % 2;
                const way = turn < 1 ? side : -side;
                const [x, y] = [field.middle + side * ((turn < 1 ? turn : 2 - turn) - 0.5) * 700, 640 - Math.abs(wave(since, 900)) * 34];
                return [{ look: "boar", x: x - way * 40, y, radius: 118, squeeze: 1.5, worth: 2, turned: way }, ringed(x - way * 22, y, 88), ...bushes.map((at): Piece => ({ look: "bush", x: at, y: 724, radius: 96, worth: 0 }))];
            },
        };
    },
    ducks: (random) => {
        const [side, late] = [sided(random), random()];
        return {
            parts: (since) => beltRows.flatMap(({ y, radius, worths }, row) => range(6).map((index): Piece => {
                const share = (since / (row ? 7600 : 9400) + index / 6 + late) % 1;
                return { look: "duck", x: field.middle - (row ? side : -side) * (0.5 - share) * 920, y: y + wave(since, 1300, index * 0.3) * 8, radius: radius * grown(share), worth: worths[index % 2], turned: row ? side : -side };
            })),
        };
    },
    wheel: (random) => {
        const [x, side, worths] = [between(random, 890, 1250), sided(random), shuffle(random, [1, 2, 3, 4, 5, 6, 8, 10])];
        return { x, parts: (since) => worths.map((worth, index) => { const turn = (since / 8400) * side + index / 8; return { look: "plate", x: x + wave(0, 1, turn) * 246, y: 490 + wave(0, 1, turn + 0.25) * 246, radius: 64, worth }; }) };
    },
    balloons: (random) => {
        const order = shuffle(random, range(11));
        const set = order.map((place, index) => ({ x: field.left + 10 + (place + 0.5) * 91, late: (index * 0.618) % 1, pace: between(random, 6200, 8600), size: index % 3 }));
        return {
            flies: true,
            parts: (since) => set.map(({ x, late, pace, size }, index): Piece => { const share = (since / pace + late) % 1; return { look: "balloon", x: x + wave(since, 2600, index * 0.21) * 26, y: 880 - share * 720, radius: [40, 56, 76][size] * grown(share), worth: [10, 6, 3][size], turned: index }; }),
        };
    },
    aloft: (random) => {
        const [side, top] = [sided(random), between(random, 300, 350)];
        return { parts: (since) => { const share = ease(since / (shootFor + 1600)); return [ringed(field.middle - side * 290 + side * 620 * share, 520 - (520 - top) * share, 220 - 130 * share, 5, "aloft")]; } };
    },
    popup: (random) => {
        const [order, pace] = [shuffle(random, range(4)), between(random, 4700, 5700)];
        return {
            parts: (since, over) => [
                ...balesAt.map(({ x, y }, index): Piece => { const turn = (since / pace + order[index] / 4) % 1; const up = Math.max(over, clamp(Math.min(turn, 0.42 - turn) * 11, 0, 1)); return ringed(x, y + 12 - 196 * up, 56 + 50 * up); }),
                ...balesAt.map(({ x, y }): Piece => ({ look: "bale", x, y, radius: 82, squeeze: 1.46, worth: 0 })),
            ],
        };
    },
    tossed: (random) => {
        const [side, first, pace] = [sided(random), whole(random, 0, 2), between(random, 3500, 4300)];
        const set = range(6).map((index) => ({ late: index / 6, rise: 410 + ((index * 5) % 6) * 38, size: (index + first) % 3 }));
        return {
            flies: true,
            parts: (since) => set.map(({ late, rise, size }): Piece => { const share = (since / pace + late) % 1; return { look: "pumpkin", x: field.middle - side * (0.5 - share) * 840, y: 850 - 4 * rise * share * (1 - share), radius: [42, 54, 68][size] * grown(share), worth: [10, 6, 3][size], turned: share * side }; }),
        };
    },
} satisfies { [kind: string]: (random: Random) => Omit<Stand, "tone"> };

type Kind = keyof typeof kinds;
export const ranks: Kind[][] = [["still", "shields", "apples", "far", "scales"], ["glide", "lift", "swing", "spin", "boar", "ducks"], ["wheel", "balloons", "aloft", "popup", "tossed"]];
const orderOf = (random: Random): Kind[] => ranks.flatMap((rank, index) => shuffle(random, rank).slice(0, index === 1 ? 4 : 3));

const known = new Map<string, Stand>();
export const standOf = ({ seed, kind }: Pick<End, "seed" | "kind">): Stand => {
    const key = `${kind} ${seed}`;
    const found = known.get(key);
    if (found) return found;
    const random = seeded(seed);
    const stand: Stand = { tone: whole(random, 0, palettes.length - 1), ...kinds[kind](random) };
    if (known.size > 20) known.clear();
    known.set(key, stand);
    return stand;
};

export const partsAt = (end: End, at: number, over = 0): Piece[] => standOf(end).parts(Math.max(0, at - end.at), over);

const scoreOn = ({ x, y, radius, squeeze = 1, worth, rings }: Piece, spot: Point): number | null => {
    const [across, down] = [(spot.x - x) / (radius * squeeze), (spot.y - y) / radius];
    const far = Math.sqrt(across * across + down * down);
    return far >= 1 ? null : rings ? best - Math.floor(far * rings) * (best / rings) : worth;
};

export const swayAt = (at: number): Point => ({ x: Math.sin(at / 520) * swayBy.x, y: Math.sin(at / 370 + 1) * swayBy.y });

const blowingAt = ({ wind, turn }: End, at: number): number => (turn ? mix(wind, turn.wind, ease((at - turn.at) / turnFor)) : wind);
export const windAt = (end: End, at: number): number => Math.round(blowingAt(end, at));

export const shotOf = (end: End, aim: Point, at: number): Shot => {
    const sway = swayAt(at);
    const spot = { x: Math.round(aim.x + sway.x + windAt(end, at) * ringWidth), y: Math.round(aim.y + sway.y) };
    const scores = partsAt(end, at).map((part) => scoreOn(part, spot));
    const part = scores.findLastIndex((score) => score !== null);
    return { ...spot, part, at: Math.round(at), score: scores[part] ?? 0 };
};

export const stuckAt = (end: End, shot: Shot, at: number, over = 0): Point => {
    if (shot.part < 0 || standOf(end).flies) return shot;
    const [was, is] = [partsAt(end, shot.at)[shot.part], partsAt(end, at, over)[shot.part]];
    return { x: is.x + (((shot.x - was.x) / (was.squeeze ?? 1)) * (is.squeeze ?? 1) * is.radius) / was.radius, y: is.y + ((shot.y - was.y) * is.radius) / was.radius };
};

const windOf = (random: Random, round: number): number => whole(random, round > 3 ? 2 : 1, Math.min(7, round + 3)) * sided(random);

export const endOf = (random: Random, order: readonly Kind[], round: number, at: number): End => {
    const wind = windOf(random, round);
    let after = windOf(random, round);
    while (Math.abs(after - wind) < 3) after = windOf(random, round);
    const turn = round >= turnsFrom && round % 2 === 0 ? { at: at + Math.round(between(random, 2200, 3800)), wind: after } : null;
    return { round, kind: order[round - 1], seed: newSeed(random), at, until: at + shootFor, wind, turn };
};

const startEnd = (game: WindShotGame, effects: Effect[]) => {
    Object.assign(game, { end: game.next, next: null, called: 0, shots: {}, endedAt: null });
    effects.push({ kind: "note", text: `Started Arrow ${game.end.round} Of ${rounds}` });
};

const settle = (game: WindShotGame, now: number, effects: Effect[]) => {
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    game.next = game.end.round < rounds ? endOf(game.random, game.order, game.end.round + 1, game.nextAt) : null;
    for (const slot of game.slots) {
        const score = game.shots[slot]?.score ?? 0;
        game.points[slot] += score;
        if (score === best) game.tens[slot] += 1;
        effects.push({ kind: "sound", name: score === best ? "perfect" : score ? "coin" : "miss", slot });
    }
};

const isShot = (value: unknown): value is Shot => typeof value === "object" && value !== null && "x" in value && typeof value.x === "number" && "y" in value && typeof value.y === "number" && "score" in value && typeof value.score === "number" && "part" in value && typeof value.part === "number" && "at" in value && typeof value.at === "number";

let loosed: { clickedAt: number; shot: Shot | null } = { clickedAt: 0, shot: null };
export const yourShot = ({ end }: Pick<WindShotView, "end">, { now, secret, clickedAt, pointer }: Pick<DrawPage, "now" | "secret" | "clickedAt" | "pointer">): Shot | null => {
    if (isShot(secret)) return secret;
    if (clickedAt !== undefined && pointer && clickedAt !== loosed.clickedAt && (!loosed.shot || now >= loosed.shot.at + answerFor)) loosed = { clickedAt, shot: clickedAt >= end.at && clickedAt < end.until ? shotOf(end, pointer, clickedAt) : null };
    return loosed.shot && loosed.shot.at >= end.at && now < loosed.shot.at + answerFor ? loosed.shot : null;
};

const meadow = 640;
const post = { x: 330, top: 186, foot: 800 };
const board = { x: post.x - 140, y: 356, width: 280, height: 176 };

const pavilion = (context: Paint, x: number, foot: number, size: number, cloth: string) => {
    const at = (across: number, up: number): Spot => [x + across * size, foot - up * size];
    shade(context, x, foot, 104 * size, 20 * size);
    for (let panel = 0; panel < 8; panel++) {
        const [from, to] = [panel / 4 - 1, (panel + 1) / 4 - 1];
        shape(context, panel % 2 ? terrain.sail : cloth, [at(from * 84, 0), at(from * 74, 104), at(to * 74, 104), at(to * 84, 0)], 3);
    }
    shape(context, colours.chrome, [at(-17, 0), at(0, 88), at(17, 0)], 8);
    shape(context, terrain.shadow, [at(38, 0), at(34, 104), at(74, 104), at(84, 0)], 3);
    for (let panel = 0; panel < 8; panel++) {
        const [from, to] = [panel / 4 - 1, (panel + 1) / 4 - 1];
        shape(context, panel % 2 ? cloth : terrain.sail, [at(from * 92, 100), at(0, 196), at(to * 92, 100)], 3);
        disc(context, panel % 2 ? cloth : terrain.sail, ...at((from + to) * 46, 100), 11.5 * size, 13 * size);
    }
    line(context, terrain.timber, 5 * size, [at(0, 190), at(0, 246)]);
};

const tents = [
    { x: 96, foot: 742, size: 0.95, cloth: terrain.slate },
    { x: 1430, foot: 694, size: 0.66, cloth: terrain.leaf },
    { x: 1640, foot: 742, size: 1.05, cloth: terrain.tile },
    { x: 1846, foot: 712, size: 0.86, cloth: terrain.gold },
];

const folkTones = [terrain.tile, terrain.slate, terrain.gold, terrain.plank, terrain.bloom, terrain.drift];
const skins = ["#b98d66", "#8f6547", "#c79d78", "#6d4b36"];

const villager = (context: Paint, random: Random, x: number, foot: number, size: number) => {
    const [cloth, hat, kind] = [pick(random, folkTones), pick(random, folkTones), random()];
    const tall = between(random, 0.92, 1.12) * size;
    shape(context, cloth, [[x - 25 * tall, foot], [x - 18 * tall, foot - 66 * tall], [x + 18 * tall, foot - 66 * tall], [x + 25 * tall, foot]], 16);
    disc(context, pick(random, skins), x, foot - 80 * tall, 17 * tall);
    if (kind < 0.35) shape(context, hat, [[x - 20 * tall, foot - 82 * tall], [x + 3 * tall, foot - 124 * tall], [x + 20 * tall, foot - 82 * tall]], 9);
    else if (kind < 0.7) {
        disc(context, hat, x, foot - 90 * tall, 25 * tall, 7 * tall);
        disc(context, hat, x, foot - 97 * tall, 14 * tall, 11 * tall);
    } else disc(context, hat, x, foot - 90 * tall, 18 * tall, 11 * tall);
};

const paintRope = (context: Paint, from: number, to: number, y: number) => {
    const count = Math.round((to - from) / 150);
    const step = (to - from) / count;
    for (let span = 0; span < count; span++) line(context, terrain.sail, 7, [[from + span * step, y - 52], [from + (span + 0.5) * step, y - 22], [from + (span + 1) * step, y - 52]]);
    for (let stake = 0; stake <= count; stake++) {
        shadow(context, from + stake * step, y, 14);
        block(context, terrain.timber, from + stake * step - 7, y - 64, 14, 66, 6);
        disc(context, terrain.gold, from + stake * step, y - 66, 9);
    }
};

const paintPost = (context: Paint) => {
    shadow(context, post.x, post.foot, 30);
    block(context, terrain.timber, post.x - 9, post.top - 20, 18, post.foot - post.top + 20, 8);
    block(context, terrain.trunk, post.x - 7, post.top - 18, 6, post.foot - post.top + 16, 3);
    disc(context, terrain.gold, post.x, post.top - 24, 13);
    block(context, terrain.trunk, board.x - 12, board.y - 12, board.width + 24, board.height + 24, 30);
    block(context, "#3a2c22", board.x, board.y, board.width, board.height, 20);
    for (const [x, y] of [[-2, -2], [board.width + 2, -2], [-2, board.height + 2], [board.width + 2, board.height + 2]]) disc(context, terrain.gold, board.x + x, board.y + y, 5);
};

const paintMeadow = (context: Paint) => {
    const random = seeded(47);
    flood(context, terrain.meadow);
    wash(context, ["#3f6f96", "#5c8fae", "#8db3bd", "#b7c4ae"], 0, 0, boardWidth, 600);
    for (const [x, y, size, strength] of [[250, 190, 1.2, 0.5], [760, 150, 0.9, 0.4], [1230, 210, 1.4, 0.45], [1750, 160, 1, 0.5]]) cloud(context, alpha("#ffffff", strength), x, y, size);
    for (const [colour, base, high, sway] of [["#6b8f8f", 520, 46, 0.4], ["#557f63", 566, 34, 2.2]] as const) {
        context.fillStyle = colour;
        context.beginPath();
        context.moveTo(0, 700);
        for (let x = 0; x <= boardWidth; x += 30) context.lineTo(x, base - Math.sin(x / 260 + sway) * high - Math.sin(x / 97 + sway) * 8);
        context.lineTo(boardWidth, 700);
        context.fill();
    }
    paintCastle(context, { x: 1560, y: 432, size: 0.78 });
    for (let x = 1400; x < 1760; x += 44) bush(context, random, x, 552 + (x % 3) * 4, 1.5);
    for (const [x, y, size] of [[560, 590, 1.5], [1330, 604, 1.3], [40, 560, 1.4]]) oak(context, x, y, size);
    for (let x = -20; x < boardWidth + 60; x += 46) {
        const high = between(random, 88, 112);
        block(context, terrain.crown, x - 34, 644 - high, 74, high + 20, 30);
        disc(context, terrain.frond, x - 6, 650 - high, 32, 20);
        for (let leaf = 0; leaf < 7; leaf++) disc(context, alpha(random() < 0.5 ? terrain.leaf : terrain.canopy, 0.7), x + between(random, -30, 30), 644 - random() * (high - 14), between(random, 5, 10), between(random, 4, 7));
        if (random() < 0.3) disc(context, pick(random, [terrain.bloom, terrain.sail]), x + between(random, -24, 24), 640 - random() * high * 0.8, 6);
    }
    wash(context, [terrain.grass, terrain.meadow, terrain.grass], 0, meadow, boardWidth, 440);
    for (let stripe = 0; stripe < 11; stripe++) shape(context, alpha(terrain.leaf, stripe % 2 ? 0.28 : 0), [[boardWidth / 2 + (stripe - 5.5) * 130, meadow], [boardWidth / 2 + (stripe - 4.5) * 130, meadow], [boardWidth / 2 + (stripe - 4.5) * 330, 1090], [boardWidth / 2 + (stripe - 5.5) * 330, 1090]], 2);
    for (let blade = 0; blade < 130; blade++) {
        const [x, y] = [random() * boardWidth, between(random, meadow + 20, 1060)];
        for (const lean of [-6, 0, 6]) line(context, alpha(terrain.leaf, 0.8), 2.5, [[x + lean * 0.3, y], [x + lean, y - 14]]);
        if (blade % 4 === 0) disc(context, pick(random, [terrain.sail, terrain.gold, terrain.bloom]), x, y - 15, 4);
    }
    for (const { x, foot, size, cloth } of tents) pavilion(context, x, foot, size, cloth);
    paintPost(context);
    for (const [from, to] of [[18, 520], [1580, 1902]]) {
        for (let x = from + 16; x < to; x += 58) villager(context, random, x + between(random, -8, 8), 858, 1);
        for (let x = from + 44; x < to - 30; x += 58) villager(context, random, x + between(random, -8, 8), 906, 1.12);
        paintRope(context, from, to, 934);
    }
    paintSign(context);
    vignette(context, 0.3);
};

const layMeadow = layFair(tents, post, board, roundTop);
const sockTones = ["#e8694f", "#fff3df"];
const drawSock = (context: Paint, wind: number, now: number) => {
    const lift = clamp(Math.abs(wind) / 6, 0.12, 1);
    const side = wind < 0 ? -1 : 1;
    let [x, y, angle] = [post.x + side * 8, post.top, Math.PI / 2 - lift * 1.45];
    const spots = Array.from({ length: 6 }, (_, part): [number, number, number] => {
        const bent = angle + Math.sin(now / 230 - part * 0.9) * 0.1 * lift;
        const spot: [number, number, number] = [x, y, side < 0 ? Math.PI - bent : bent];
        [x, y, angle] = [x + Math.cos(bent) * 29 * side, y + Math.sin(bent) * 29, angle + 0.05 * (1 - lift)];
        return spot;
    });
    if (drawSockToy(context, spots)) return;
    [x, y, angle] = [post.x + side * 8, post.top, Math.PI / 2 - lift * 1.45];
    for (let part = 0; part < 6; part++) {
        const bent = angle + Math.sin(now / 230 - part * 0.9) * 0.1 * lift;
        const [wide, narrow, long] = [27 - part * 2.6, 24.4 - part * 2.6, 29];
        const [endX, endY] = [x + Math.cos(bent) * long * side, y + Math.sin(bent) * long];
        const [acrossX, acrossY] = [-Math.sin(bent) * side, Math.cos(bent)];
        shape(context, sockTones[part % 2], [[x - acrossX * wide, y - acrossY * wide], [endX - acrossX * narrow, endY - acrossY * narrow], [endX + acrossX * narrow, endY + acrossY * narrow], [x + acrossX * wide, y + acrossY * wide]], 5);
        [x, y, angle] = [endX, endY, angle + 0.05 * (1 - lift)];
    }
};

const drawWay = (context: Paint, x: number, y: number, size: number, wind: number) => {
    if (!wind) return;
    context.save();
    context.translate(x, y);
    context.scale(clamp(wind, -1, 1) * size, size);
    if (!drawWayToy(context)) shape(context, colours.warning, way, 9);
    context.restore();
};

const signAt = ({ end, next, endedAt }: WindShotView, at: number): number => {
    const blown = blowingAt(end, Math.min(at, endedAt ?? at));
    return next ? mix(blown, next.wind, ease((at - next.at + lead) / turnFor + 1)) : blown;
};

const drawWind = (context: Paint, wind: number, now: number) => {
    const y = board.y + board.height / 2;
    drawWay(context, post.x - 56 + Math.sin(now / 260) * 5, y - 2, 1, wind);
    drawText(context, String(Math.abs(Math.round(wind))), post.x + 72, y, { size: sizes.huge, weight: 700, align: "center" });
};

const drawComing = (context: Paint, { end: { at, turn }, endedAt }: WindShotView, now: number) => {
    if (!turn) return;
    const left = turn.at - now;
    const shown = ease((now - at + lead) / 260) * (1 - ease((-left - turnFor / 2) / fadeFor)) * (endedAt === null ? 1 : 1 - ease((now - endedAt) / fadeFor));
    if (shown <= 0) return;
    const [top, middle] = [board.y + board.height + 8, 92];
    swell(context, post.x, top, shown, () => {
        if (!drawComingSign(context)) {
            disc(context, terrain.trunk, 0, middle, 72);
            disc(context, "#3a2c22", 0, middle, 58);
        }
        drawWay(context, -20, middle - 1, 0.44, turn.wind);
        drawText(context, String(Math.abs(turn.wind)), 28, middle, { size: sizes.heading, weight: 700, align: "center" });
        context.lineWidth = strokes.bold;
        context.lineCap = "round";
        context.strokeStyle = colours.warning;
        context.beginPath();
        context.arc(0, middle, 65, -Math.PI / 2, -Math.PI / 2 + clamp(left / (turn.at - at), 0.001, 1) * Math.PI * 2);
        context.stroke();
    }, 0.13 * Math.sin(now / 75) * ease(1 - left / turnTold) * Number(left < turnTold));
    if (left <= 0) return;
    context.globalAlpha = Math.min(1, shown, left / 300);
    drawPlate(context, `Turns in ${Math.ceil(left / 1000)}s`, post.x, top + middle + 104, sizes.body, colours.warningTonal);
    context.globalAlpha = 1;
};

const swungAt = ({ end, next, endedAt }: WindShotView, at: number): number => {
    const { wind, turn } = end;
    const swung = turn ? mix(wind, turn.wind, smooth(clamp((Math.min(at, endedAt ?? at) - turn.at + turnTold) / (turnTold + turnFor), 0, 1))) : wind;
    return next ? mix(swung, next.wind, smooth(clamp((at - next.at + lead) / turnTold + 1, 0, 1))) : swung;
};

const gustFor = 1800;
const drawGusts = (context: Paint, view: WindShotView, now: number) => {
    const { end, endedAt } = view;
    const shown = endedAt === null ? (end.round > 1 ? ease((now - end.at + lead) / 400) : 1) : 1 - ease((now - endedAt) / 400);
    for (let gust = 0; gust < 22; gust++) {
        const [age, turn] = [(now + gust * 397) % gustFor, Math.floor((now + gust * 397) / gustFor)];
        const wind = swungAt(view, now - age / 2);
        const [x, y] = [((gust * 397 + turn * 613) % (boardWidth + 200)) - 100 + wind * age * 0.075, 150 + ((gust * 211 + turn * 149) % 720) + Math.sin(now / 900 + gust) * 14];
        const long = 46 + Math.abs(wind) * 20;
        line(context, alpha("#ffffff", (0.12 + Math.abs(wind) * 0.045) * shown * Math.sin((age / gustFor) * Math.PI)), 4, [[x - long / 2, y + 5], [x - long / 6, y - 7], [x + long / 6, y + 7], [x + long / 2, y - 3]]);
    }
};

const timber = { dark: "#6d4f35", light: "#8d6a48", pale: "#a77e55", deep: "#4c3524" };
const gold = "#e2a832";
const toneOf = (worth: number): string => (worth === best ? gold : worth > 5 ? "#d2553f" : worth > 2 ? "#3f7fc0" : "#4a9a80");

const beam = (context: Paint, from: Spot, to: Spot, width: number) => {
    line(context, timber.dark, width, [from, to]);
    line(context, timber.light, width * 0.4, [[from[0] - width * 0.2, from[1] - width * 0.1], [to[0] - width * 0.2, to[1] - width * 0.1]]);
};
const rope = (context: Paint, from: Spot, to: Spot) => {
    line(context, alpha(colours.chrome, 0.3), 11, [from, to]);
    line(context, "#d9bb85", 7, [from, to]);
};
const knob = (context: Paint, x: number, y: number, reach: number) => disc(context, domed(context, gold, x, y, reach), x, y, reach);

const drawEasel = (context: Paint, { x, y, radius }: Piece, wheels = false) => {
    const size = radius / 320;
    shade(context, x, field.ground + 20, 300 * size, 26);
    for (const side of [-1, 1]) beam(context, [x + side * 120 * size, y - 120 * size], [x + side * 236 * size, field.ground], 26);
    if (wheels) for (const side of [-1, 1]) for (const [reach, colour] of [[26, timber.deep], [19, timber.pale], [6, timber.deep]] as const) disc(context, colour, x + side * 236 * size, field.ground, reach);
};

const drawGallows = (context: Paint, left: number, right: number) => {
    for (const x of [left, right]) {
        shade(context, x, field.ground + 6, 70, 16);
        for (const side of [-1, 1]) beam(context, [x, high], [x + side * 44, field.ground], 20);
    }
    beam(context, [left - 30, high], [right + 30, high], 26);
    for (const x of [left - 34, right + 34]) knob(context, x, high, 15);
};

const drawBacks: { [kind in Kind]?: (context: Paint, parts: readonly Piece[], x: number) => void } = {
    still: (context, [butt]) => drawEasel(context, butt),
    shields: (context, _, x) => {
        shade(context, x, field.ground + 6, 320, 24);
        for (const side of [-1, 1]) beam(context, [x + side * 292, 246], [x + side * 292, field.ground], 26);
        for (const y of [300, 470, 640, 770]) beam(context, [x - 292, y], [x + 292, y], 20);
        for (const side of [-1, 1]) knob(context, x + side * 292, 240, 17);
    },
    far: (context, [{ x, y }]) => {
        shade(context, x, 742, 330, 30);
        for (const [colour, across, wide, tall] of [["#3c9148", 0, 310, 170], ["#58b457", -26, 262, 146]] as const) shape(context, colour, [[x + across - wide, 742], [x + across - wide * 0.55, 742 - tall * 0.8], [x + across, 742 - tall], [x + across + wide * 0.55, 742 - tall * 0.8], [x + across + wide, 742]], 120);
        for (const [across, up] of [[-190, 48], [-120, 90], [130, 84], [200, 40], [60, 54], [-40, 40]]) disc(context, across % 4 ? "#f2a0bd" : "#f7d774", x + across, 730 - up, 6);
        for (const side of [-1, 1]) beam(context, [x + side * 34, y], [x + side * 66, 606], 14);
    },
    scales: (context, parts, x) => {
        shade(context, x, field.ground + 6, 120, 20);
        beam(context, [x, 300], [x, field.ground], 34);
        beam(context, [x - 90, field.ground], [x + 90, field.ground], 26);
        for (const part of parts) for (const side of [-1, 1]) rope(context, [part.x, part.y - 226], [part.x + side * 84, part.y - 110]);
        beam(context, [parts[0].x, parts[0].y - 226], [parts[1].x, parts[1].y - 226], 26);
        knob(context, x, 300, 24);
    },
    glide: (context, [butt]) => {
        line(context, alpha(colours.chrome, 0.4), 12, [[field.left, 900], [field.right, 900]]);
        line(context, "#9a9fa8", 5, [[field.left, 898], [field.right, 898]]);
        drawEasel(context, butt, true);
    },
    lift: (context, [{ y, radius }], x) => {
        drawGallows(context, x - radius - 70, x + radius + 70);
        for (const side of [-1, 1]) rope(context, [x + side * 70, high], [x + side * 70, y - radius + 20]);
    },
    swing: (context, [{ x, y }], middle) => {
        drawGallows(context, middle - 480, middle + 480);
        rope(context, [middle, high], [x, y]);
        knob(context, middle, high, 17);
    },
    spin: (context, [{ y }], x) => {
        shade(context, x, field.ground + 6, 150, 22);
        for (const side of [-1, 1]) beam(context, [x, field.ground - 70], [x + side * 110, field.ground], 20);
        beam(context, [x, y - 306], [x, field.ground], 28);
        knob(context, x, y - 312, 19);
    },
    boar: (context) => {
        line(context, alpha(colours.chrome, 0.35), 12, [[field.left - 40, 806], [field.right + 40, 806]]);
        line(context, "#9a9fa8", 5, [[field.left - 40, 804], [field.right + 40, 804]]);
    },
    ducks: (context) => {
        const [left, right] = [field.middle - 500, field.middle + 500];
        shade(context, field.middle, field.ground + 6, 530, 26);
        block(context, "#2f4f7a", left, 250, right - left, 550, 10);
        for (let streak = 0; streak < 11; streak++) block(context, alpha("#ffffff", 0.05), left + 16 + streak * 92, 260, 44, 530, 4);
        for (const { y, radius } of beltRows) {
            for (let crest = 0; crest < 20; crest++) disc(context, "#4d9bd0", left + 25 + crest * 50, y + radius * 0.94, 32, 22);
            block(context, "#3c82b8", left, y + radius * 0.94, right - left, 42, 0);
        }
        block(context, timber.dark, left, 752, right - left, 110, 8);
        block(context, timber.light, left, 752, right - left, 16, 6);
        for (const x of [left, right]) block(context, timber.dark, x - 16, 230, 32, 636, 8);
        for (let strip = 0; strip < 12; strip++) {
            const [x, wide] = [left - 28 + strip * 88, 88];
            block(context, strip % 2 ? "#f3e9d8" : "#d2553f", x, 212, wide, 74, [0, 0, 44, 44]);
        }
    },
    wheel: (context, parts, x) => {
        shade(context, x, field.ground + 6, 230, 24);
        for (const side of [-1, 1]) beam(context, [x, 490], [x + side * 170, field.ground], 28);
        for (const part of parts) line(context, timber.light, 13, [[x, 490], [part.x, part.y]]);
        ring(context, timber.dark, 16, x, 490, 246);
        ring(context, timber.pale, 6, x, 490, 244);
        knob(context, x, 490, 30);
    },
    popup: (context) => balesAt.forEach(({ x, y }) => shade(context, x, y + 80, 170, 26)),
    tossed: (context) => {
        for (const side of [-1, 1]) {
            const x = field.middle + side * 420;
            shade(context, x, 892, 120, 24);
            shape(context, timber.dark, [[x - 96, 800], [x + 96, 800], [x + 74, 894], [x - 74, 894]], 12);
            for (const y of [822, 852, 880]) line(context, timber.light, 7, [[x - 86 + (y - 800) * 0.2, y], [x + 86 - (y - 800) * 0.2, y]]);
        }
    },
};

const palettes = [
    ["#b99a63", "#4b586b", "#3f74ad", "#c2503f", gold],
    ["#b98f63", "#2f8069", "#b98f63", "#2f8069", gold],
    ["#7a5aa8", "#b96a98", "#7a5aa8", "#b96a98", gold],
    ["#c2503f", "#c79a6a", "#c2503f", "#c79a6a", gold],
    ["#2f6f96", "#4ba0a8", "#2f6f96", "#4ba0a8", gold],
];

const drawRings = (context: Paint, { x, y, radius, rings = best, squeeze = 1 }: Piece, tone: number) => {
    const each = radius / rings;
    context.save();
    context.translate(x, y);
    context.scale(squeeze, 1);
    disc(context, alpha(colours.chrome, 0.26), 0, 0, radius + 10 + radius * 0.04);
    disc(context, "#80603c", 0, 0, radius + 4 + radius * 0.03);
    for (let index = 0; index < rings; index++) disc(context, palettes[tone][Math.floor((index * 5) / rings)], 0, 0, radius - index * each);
    context.strokeStyle = alpha("#ffffff", 0.34);
    context.lineWidth = strokes.thin;
    context.beginPath();
    for (let index = 1; index < rings; index++) {
        context.moveTo(radius - index * each, 0);
        context.arc(0, 0, radius - index * each, 0, Math.PI * 2);
    }
    context.stroke();
    disc(context, alpha("#ffffff", 0.1), -radius * 0.28, -radius * 0.34, radius * 0.6, radius * 0.47, -0.6);
    context.restore();
};

const drawNumbers = (context: Paint, { x, y, radius, rings = best, squeeze = 1 }: Piece) => {
    const each = radius / rings;
    context.save();
    context.translate(x, y);
    context.scale(squeeze, 1);
    if (each > 26) for (let index = 0; index < rings - 1; index++) for (const side of [-1, 1]) drawText(context, String((index + 1) * (best / rings)), side * (radius - (index + 0.5) * each), 0, { weight: 700, align: "center" });
    drawText(context, String(best), 0, 1, { size: each > 26 ? sizes.label : Math.max(14, Math.round(each * 1.1)), weight: 700, align: "center" });
    context.restore();
};

const drawWorth = (context: Paint, { x, y, radius, worth }: Piece, down = 0) => {
    if (radius > 26) drawText(context, String(worth), x, y + down, { size: radius > 50 ? sizes.heading : sizes.title, weight: 700, align: "center" });
};

const drawWords: { [look in Look]?: (context: Paint, part: Piece) => void } = {
    rings: drawNumbers,
    aloft: drawNumbers,
    straw: (context, part) => drawWorth(context, part, (-4 * part.radius) / 80),
    apple: (context, { x, y, worth }) => drawText(context, String(worth), x, y, { size: sizes.title, weight: 700, align: "center" }),
    shield: (context, { x, y, worth }) => drawText(context, String(worth), x, y, { size: sizes.heading, weight: 700, align: "center" }),
    duck: (context, part) => drawWorth(context, part, part.radius * 0.06),
    plate: (context, part) => drawWorth(context, part),
    balloon: (context, part) => drawWorth(context, part),
    pumpkin: (context, part) => drawWorth(context, part),
};

const drawParts: { [look in Look]: (context: Paint, part: Piece, tone: number, now: number) => void } = {
    rings: drawRings,
    straw: (context, { x, y, radius }) => {
        const size = radius / 80;
        shade(context, x, y + 178 * size, 78 * size, 16 * size);
        beam(context, [x, y - 40 * size], [x, y + 176 * size], 18 * size);
        line(context, "#d9b35c", 30 * size, [[x - 128 * size, y - 34 * size], [x + 128 * size, y - 34 * size]]);
        for (const side of [-1, 1]) for (const lean of [-16, -5, 6, 17]) line(context, "#f0d283", 5, [[x + side * 128 * size, y - 34 * size], [x + side * 154 * size, y + (lean - 34) * size]]);
        for (const lean of [-44, -24, -4, 18, 40]) line(context, "#f0d283", 7, [[x + lean * size, y + 62 * size], [x + lean * 1.3 * size, y + 96 * size]]);
        shape(context, "#3f7fc0", [[x - 96 * size, y - 58 * size], [x + 96 * size, y - 58 * size], [x + 92 * size, y - 10 * size], [x + 60 * size, y - 6 * size], [x + 68 * size, y + 78 * size], [x - 68 * size, y + 78 * size], [x - 60 * size, y - 6 * size], [x - 92 * size, y - 10 * size]], 16);
        line(context, "#2f5f92", 9, [[x - 64 * size, y + 48 * size], [x + 64 * size, y + 48 * size]], "butt");
    },
    head: (context, { x, y, radius }) => {
        shape(context, "#d2553f", [[x - radius * 0.8, y + radius * 0.75], [x + radius * 0.8, y + radius * 0.75], [x + radius * 0.5, y + radius * 1.3], [x - radius * 0.5, y + radius * 1.3]], 8);
        disc(context, domed(context, "#dcb878", x, y, radius), x, y, radius, radius * 1.04);
        for (const side of [-1, 1]) {
            disc(context, "#3a2c22", x + side * radius * 0.36, y - radius * 0.1, 6);
            disc(context, "#e79a7a", x + side * radius * 0.56, y + radius * 0.24, 7, 5);
        }
        line(context, "#3a2c22", 4, [[x - radius * 0.34, y + radius * 0.4], [x - radius * 0.12, y + radius * 0.52], [x + radius * 0.12, y + radius * 0.52], [x + radius * 0.34, y + radius * 0.4]]);
    },
    apple: (context, { x, y, radius }) => {
        line(context, timber.deep, 6, [[x, y - radius * 0.7], [x + 5, y - radius * 1.3]]);
        disc(context, "#6cb35c", x + 18, y - radius * 1.12, 15, 7, -0.5);
        disc(context, domed(context, "#d8402f", x, y, radius), x, y, radius);
    },
    shield: (context, { x, y, radius, worth }) => {
        const at = (size: number): Spot[] => [[x - size, y - size * 0.86], [x, y - size], [x + size, y - size * 0.86], [x + size * 0.94, y + size * 0.2], [x, y + size * 1.08], [x - size * 0.94, y + size * 0.2]];
        shape(context, alpha(colours.chrome, 0.28), at(radius + 7), 22);
        shape(context, "#e9dcc2", at(radius), 20);
        shape(context, toneOf(worth), at(radius - 9), 16);
        shape(context, alpha("#ffffff", 0.14), [[x, y - radius + 10], [x + radius - 10, y - radius * 0.76], [x + radius * 0.82, y + radius * 0.16], [x, y + radius * 0.92]], 12);
    },
    duck: (context, { x, y, radius, worth, turned = 1 }) => {
        const tone = toneOf(worth);
        const at = (across: number, up: number): Spot => [x + across * radius * turned, y - up * radius];
        shape(context, tone, [at(-0.6, 0.1), at(-1.35, 0.62), at(-0.9, -0.5)], 8);
        shape(context, "#f09a3a", [at(0.95, 0.95), at(1.5, 0.72), at(0.95, 0.58)], 6);
        disc(context, domed(context, tone, ...at(0.58, 0.8), radius * 0.46), ...at(0.58, 0.8), radius * 0.46);
        disc(context, domed(context, tone, x, y, radius), ...at(0, -0.06), radius * 1.04, radius * 0.8);
        disc(context, "#ffffff", ...at(0.7, 0.9), radius * 0.13);
        disc(context, "#22282f", ...at(0.74, 0.9), radius * 0.07);
    },
    plate: (context, { x, y, radius, worth }) => {
        disc(context, alpha(colours.chrome, 0.28), x, y + 3, radius + 6);
        disc(context, "#e9dcc2", x, y, radius);
        disc(context, domed(context, toneOf(worth), x, y, radius - 8), x, y, radius - 8);
    },
    boar: (context, { x, y, radius, turned = 1 }, _tone, now) => {
        const at = (across: number, up: number): Spot => [x + across * radius * turned, y - up * radius];
        shade(context, x, 806, radius * 1.5, 18);
        for (const [index, leg] of [-0.95, -0.6, 0.5, 0.85].entries()) line(context, "#5d4030", radius * 0.2, [at(leg, -0.5), at(leg + Math.sin(now / 90 + index * 1.7) * 0.2, -1.14)]);
        shape(context, "#5d4030", [at(-1.2, 0.66), at(-0.6, 1.12), at(0.3, 1.16), at(1.06, 0.7), at(0.2, 0.5), at(-0.9, 0.4)], 16);
        line(context, "#5d4030", radius * 0.1, [at(-1.36, 0.2), at(-1.66, 0.46), at(-1.56, 0.7)]);
        disc(context, domed(context, "#8a6247", x, y, radius * 1.2), x, y, radius * 1.46, radius * 0.94);
        disc(context, "#94694c", ...at(1.28, -0.08), radius * 0.56, radius * 0.52);
        shape(context, "#5d4030", [at(0.98, 0.34), at(1.02, 0.84), at(1.36, 0.42)], 10);
        disc(context, "#c98f74", ...at(1.78, -0.2), radius * 0.16, radius * 0.24);
        shape(context, "#f3e9d8", [at(1.42, -0.42), at(1.66, -0.02), at(1.64, -0.46)], 5);
        disc(context, "#22282f", ...at(1.36, 0.1), radius * 0.07);
    },
    bush: (context, { x, y, radius }) => {
        shade(context, x, y + radius * 0.95, radius * 1.3, 20);
        for (const [colour, across, down, share] of [["#3f7d48", -0.5, 0.36, 0.6], ["#3f7d48", 0.5, 0.36, 0.6], ["#4f9455", 0, 0, 0.82], ["#62aa62", -0.2, -0.22, 0.5]] as const) disc(context, colour, x + across * radius, y + down * radius, radius * share);
        for (const [across, down] of [[-0.5, 0.2], [0.1, -0.4], [0.5, 0.3], [0, 0.4], [0.36, -0.1], [-0.3, -0.14]]) disc(context, "#f2a0bd", x + across * radius, y + down * radius, 8);
    },
    bale: (context, { x, y }) => {
        block(context, "#b5873a", x - 122, y - 70, 244, 160, 20);
        block(context, "#dfb456", x - 118, y - 70, 236, 146, 18);
        for (let straw = 0; straw < 16; straw++) line(context, straw % 2 ? "#f2d27f" : "#c4973f", 4, [[x - 104 + (straw % 8) * 28, y - 46 + straw * 7], [x - 86 + (straw % 8) * 28, y - 52 + straw * 7]]);
        for (const across of [-54, 54]) block(context, "#a5502f", x + across - 6, y - 71, 12, 150, 4);
    },
    balloon: (context, { x, y, radius, worth, turned = 0 }) => {
        const tone = toneOf(worth);
        line(context, alpha("#ffffff", 0.6), 3, [[x, y + radius * 1.16], [x + Math.sin(y / 60 + turned) * 8, y + radius * 1.16 + 34], [x, y + radius * 1.16 + 64]]);
        shape(context, tone, [[x, y + radius * 0.9], [x - radius * 0.2, y + radius * 1.22], [x + radius * 0.2, y + radius * 1.22]], 4);
        disc(context, domed(context, tone, x, y, radius), x, y, radius, radius * 1.08);
        disc(context, alpha("#ffffff", 0.4), x - radius * 0.42, y - radius * 0.5, radius * 0.2, radius * 0.3, 0.6);
    },
    pumpkin: (context, { x, y, radius, turned = 0 }) => {
        context.save();
        context.translate(x, y);
        context.rotate(turned * 7);
        block(context, "#4f7d3a", -6, -radius * 1.2, 13, radius * 0.4, 5);
        for (const [across, wide] of [[-0.5, 0.5], [0.5, 0.5], [-0.22, 0.46], [0.22, 0.46], [0, 0.4]]) disc(context, domed(context, across % 0.5 ? "#ee8f35" : "#c96a1f", across * radius, 0, radius), across * radius, 0, wide * radius, radius * 0.92);
        context.restore();
    },
    aloft: (context, part, tone) => {
        const { x, y, radius } = part;
        for (const side of [-1, 1]) line(context, "#d9bb85", Math.max(3, radius * 0.03), [[x + side * radius * 0.7, y + radius * 0.9], [x + side * radius * 0.24, y + radius * 1.62]]);
        disc(context, alpha(colours.chrome, 0.16), x, y, radius * 1.2 + 6, radius * 1.22 + 6);
        for (const [across, colour] of [[1.18, "#d2553f"], [0.9, "#f3e9d8"], [0.56, "#d2553f"], [0.2, "#f3e9d8"]] as const) disc(context, colour, x, y, across * radius, radius * 1.2);
        shape(context, "#d2553f", [[x - radius * 0.62, y + radius], [x + radius * 0.62, y + radius], [x + radius * 0.3, y + radius * 1.34], [x - radius * 0.3, y + radius * 1.34]], radius * 0.1);
        block(context, "#80603c", x - radius * 0.28, y + radius * 1.58, radius * 0.56, radius * 0.4, radius * 0.1);
        block(context, timber.pale, x - radius * 0.31, y + radius * 1.55, radius * 0.62, radius * 0.1, radius * 0.05);
        drawRings(context, part, tone);
    },
};

const burstFor = 520;
const drawBurstAt = (context: Paint, { x, y }: Point, colour: string, age: number) => {
    if (age < 0 || age >= burstFor) return;
    const share = ease(age / burstFor);
    context.globalAlpha = 1 - share;
    for (let shred = 0; shred < 9; shred++) {
        const [turn, far] = [(shred / 9) * Math.PI * 2 + 0.3, 22 + share * (64 + (shred % 3) * 26)];
        disc(context, colour, x + Math.cos(turn) * far, y + Math.sin(turn) * far + share * 26, 15 - share * 7, 8, turn);
    }
    context.globalAlpha = 1;
};

const drawTarget = (context: Paint, end: End, now: number, over: number, popped: readonly (Shot & { gone: number })[]) => {
    const { tone, x = field.middle, flies } = standOf(end);
    const parts = partsAt(end, now, over);
    const base = context.globalAlpha;
    if (end.round > 1) context.globalAlpha = base * ease((now - end.at + lead) / 260);
    const isLaid = fair.layer(context, `windShot stand ${end.round % 2}`, `${end.kind} ${end.seed}`, layStand(end.kind, parts, x, palettes[tone], toneOf));
    if (isLaid) drawMoves(context, end.kind, parts, x);
    else drawBacks[end.kind]?.(context, parts, x);
    for (const [index, part] of parts.entries()) {
        if (flies && popped.some((shot) => shot.part === index)) continue;
        if (!isLaid || !pieceToy(context, end.kind, part, tone, palettes[tone], toneOf(part.worth), now)) drawParts[part.look](context, part, tone, now);
        drawWords[part.look]?.(context, part);
    }
    context.globalAlpha = base;
};

const drawBanners = (context: Paint, wind: number, now: number) => {
    for (const [at, { x, foot, size }] of tents.entries()) if (!bannerToy(context, x, foot - 240 * size, wind, size * 1.2, at, now)) shape(context, "#f0b45c", waving(x, foot - 244 * size, (wind < 0 ? -1 : 1) * (26 + Math.abs(wind) * 5) * size, 26 * size, now), 4);
};

const drawAhead = (context: Paint, end: End, now: number, slots: readonly number[]) => {
    drawTarget(context, end, end.at, 0, []);
    for (const slot of slots) for (let step = -2; step < 3; step++) drawArrow(context, slot, { x: 0, y: 0 }, step * arrowStep, 1, !step);
    for (const wind of [-7, -4, -1, 1, 4, 7]) {
        drawBanners(context, wind, now);
        drawSock(context, wind, now);
    }
    drawComingSign(context);
    drawWayToy(context);
    drawGrass(context, 0, now);
    drawFairLife(context, 7, 6000);
};

const drawArrow = (context: Paint, slot: number, hit: Point, fan: number, size: number, yours: boolean) =>
    swell(context, hit.x, hit.y, size, () => {
        const at = (far: number, aside = 0): Spot => [-Math.sin(fan) * far - Math.cos(fan) * aside, Math.cos(fan) * far - Math.sin(fan) * aside];
        const { colour } = lookOf(slot);
        const [x, y] = at(68);
        disc(context, alpha(colours.chrome, 0.5), 0, 0, 8);
        if (!arrowToy(context, colour, fan, yours ? "#f4f4f4" : "#5a5a5a")) {
            line(context, "#f7ead0", 6, [at(0), at(58)]);
            for (const aside of [-1, 1]) line(context, colour, 6, [at(34), at(50, aside * 11)]);
            disc(context, yours ? colours.text : alpha(colours.chrome, 0.4), x, y, 20);
            disc(context, colours.page, x, y, 17);
        }
        drawMarker(context, slot, x, y, markers.card - 3);
    });

export const flyFor = 280;
const drawFlying = (context: Paint, slot: number, shot: Shot, to: Point, now: number) => {
    const share = clamp((now - shot.at) / flyFor, 0, 1);
    const from = { x: boardWidth / 2, y: 1060 };
    drawArrow(context, slot, { x: from.x + (to.x - from.x) * ease(share), y: from.y + (to.y - from.y) * ease(share) - Math.sin(share * Math.PI) * 60 }, 0, 2.6 - 1.6 * ease(share), true);
};

const drawSight = (context: Paint, slot: number, { x, y }: Point) => {
    for (const [colour, width] of [[alpha(colours.chrome, 0.5), 9], ["#ffffff", 4]] as const) {
        ring(context, colour, width, x, y, 30);
        for (const [alongX, alongY] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(context, colour, width, [[x + alongX * 20, y + alongY * 20], [x + alongX * 42, y + alongY * 42]]);
    }
    drawMarkers(context, [{ slot, x, y, size: pointerSize - 3 }]);
};

const anotherTry = 420;

export default {
    id: "windShot",
    title: "Wind Shot",
    rules: ["Aim against the wind", "Hit the highest number", "Small sign shows the next wind"],
    blurb: "Shoot arrows against the wind",
    track: "western",
    mouse: "point",
    air: "leaves",
    noticeTop: belowRound + pillHeight,

    start: (slots, random, goAt) => {
        const order = orderOf(random);
        return { slots, random, order, end: endOf(random, order, 1, Math.round(goAt) + firstAfter), called: 0, next: null, shots: {}, endedAt: null, nextAt: 0, points: zeros(slots), tens: zeros(slots) };
    },

    tick: (game, now, _positions, _lags, effects) => {
        const { end } = game;
        if (game.endedAt !== null) {
            if (end.round < rounds && now >= game.nextAt - lead) startEnd(game, effects);
            return;
        }
        const call = end.turn && [{ name: "whistle", at: end.turn.at - turnTold }, { name: "glide", at: end.turn.at }][game.called];
        if (call && now >= call.at - lead) {
            game.called += 1;
            effects.push({ kind: "sound", ...call });
        }
        const present = game.slots.filter((slot) => !game.away?.has(slot));
        if (now >= end.until + grace || (now >= end.at && present.every((slot) => game.shots[slot] && now >= game.shots[slot].at + flyFor + grace))) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const { end } = game;
        if (!isClick(message) || game.endedAt !== null || game.shots[slot] || !game.slots.includes(slot)) return;
        const seen = now - message.lag;
        if (seen < end.at || seen >= end.until) return;
        game.shots[slot] = shotOf(end, message, seen);
        effects.push({ kind: "sound", name: "flap", slot }, { kind: "sound", name: "land", slot, at: game.shots[slot].at + flyFor });
    },

    view: (game) => ({
        endsAt: game.endedAt === null ? game.end.until : game.nextAt,
        end: game.end,
        next: game.next,
        shot: game.slots.filter((slot) => game.shots[slot]),
        shots: game.endedAt === null ? null : Object.fromEntries(game.slots.flatMap((slot) => (game.shots[slot] ? [[slot, game.shots[slot]]] : []))),
        endedAt: game.endedAt,
        points: game.points,
    }),

    secret: (game, slot) => game.shots[slot] ?? null,

    marks: allHidden,

    control: () => pointing,

    bot: ({ end, endedAt, shot }, { slot, now, luck }) => {
        if (endedAt !== null || now < end.at || shot.includes(slot)) return null;
        const key = end.round;
        const first = end.at + 1800 + 4400 * luck(`think ${key}`);
        const at = first + anotherTry * Math.max(0, Math.ceil((now - first - 50) / anotherTry));
        const parts = partsAt(end, at);
        const open = parts.filter((part, index) => part.worth > 2 && part.radius > 30 && parts.findLastIndex((other) => scoreOn(other, part) !== null) === index).sort((one, other) => other.worth - one.worth || one.x - other.x);
        const part = open[Math.floor(luck(`pick ${key}`) * Math.min(4, open.length))];
        if (!part) return null;
        const sway = swayAt(at);
        const seen = luck(`slip ${key}`) < 0.1 ? 0 : windAt(end, now - 350);
        const [turn, far] = [luck(`turn ${key}`) * Math.PI * 2, Math.sqrt(luck(`far ${key}`)) * (34 + part.radius * 0.26)];
        return { x: part.x - seen * ringWidth - sway.x + Math.cos(turn) * far, y: part.y - sway.y + Math.sin(turn) * far, click: now >= at - 20 };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const { end, endedAt, shots } = view;
        const coming = view.next ?? (now < end.at ? end : null);
        if (coming) layAhead(`windShot ${coming.round} ${coming.seed}`, () => drawAhead(context, coming, now, Object.keys(view.points).map(Number)));
        const wind = swungAt(view, now);
        if (!fair.sky(context, "windShot", now + wind * 2500, 6) || !fair.layer(context, "windShot", "meadow", layMeadow)) drawLayer(context, "windShot", "meadow", paintMeadow, 1.5);
        drawFairLife(context, wind, now);
        drawBanners(context, wind, now);
        drawSock(context, wind, now);
        drawGusts(context, view, now);
        const live = now >= end.at;
        context.globalAlpha = end.round > 1 ? 1 : ease((now - end.at) / fadeFor);
        drawWind(context, signAt(view, now), now);
        context.globalAlpha = 1;
        drawComing(context, view, now);
        drawGrass(context, wind, now);
        drawRound(context, end.round, rounds, true);
        const mine = you !== undefined && view.points[you] !== undefined && endedAt === null ? yourShot(view, page) : null;
        const over = endedAt === null ? 0 : ease((now - endedAt) / fadeFor);
        const popped = [...Object.values(shots ?? {}).map((shot) => ({ ...shot, gone: endedAt ?? 0 })), ...(mine && now >= mine.at + flyFor ? [{ ...mine, gone: mine.at + flyFor }] : [])];
        const leaving = endedAt === null || end.round === rounds ? 1 : ease((view.endsAt - lead - now) / fadeFor);
        context.globalAlpha = leaving;
        drawTarget(context, end, endedAt ?? now, over, popped);
        context.globalAlpha = 1;
        if (standOf(end).flies) for (const shot of popped) if (shot.part >= 0) drawBurstAt(context, shot, toneOf(shot.score), now - shot.gone);
        const playing = you !== undefined && view.points[you] !== undefined;
        const pointer = playing ? (page.pointer ?? page.positions?.[you]) : undefined;
        if (shots && endedAt !== null) {
            const order = Object.keys(view.points).map(Number).sort((one, other) => (shots[other]?.score ?? -1) - (shots[one]?.score ?? -1) || one - other);
            const stuck = order.filter((slot) => shots[slot] && shots[slot].x > 0 && shots[slot].x < boardWidth && shots[slot].y < 900);
            const fanned = stuck.toReversed().map((slot, place) => ({ slot, place }));
            for (const { slot, place } of fanned.sort((one, other) => Number(one.slot === you) - Number(other.slot === you))) {
                context.globalAlpha = leaving * (slot === you ? 1 : over);
                drawArrow(context, slot, stuckAt(end, shots[slot], endedAt, over), over * (place - (stuck.length - 1) / 2) * Math.min(0.5, 2.6 / stuck.length), 1 + 0.3 * (1 - over), slot === you);
                context.globalAlpha = 1;
            }
            const yours = you !== undefined && shots[you] ? stuckAt(end, shots[you], endedAt, over) : null;
            if (yours) drawPop(context, `+${shots[you!].score}`, yours.x, yours.y - 34, (now - endedAt) / 2, colours.warning);
            context.save();
            context.globalAlpha = leaving;
            context.translate(0, 856 - cardsTop);
            drawResultCards(context, order.map((slot, place) => ({ slot, value: shots[slot] ? (shots[slot].score ? `+${shots[slot].score}` : "Missed") : "No Shot", scored: (shots[slot]?.score ?? 0) > 0, since: endedAt + 150 + place * 50 })), page);
            context.restore();
        } else if (playing) {
            if (mine) drawFlying(context, you, mine, stuckAt(end, mine, now), now);
            else if (pointer && live && now < end.until) {
                const sway = swayAt(now);
                drawSight(context, you, { x: pointer.x + sway.x, y: pointer.y + sway.y });
            }
        }
        if (!live || over === 1) return;
        context.globalAlpha = 1 - over;
        drawFinds(context, view.shot.map((slot) => ({ slot })), boardWidth / 2, belowRound);
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.end.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Robin Hood",
        lines: ["Would have split the arrow before it", "The wind works for them"],
        lowest: false,
        entries: game.slots.filter((slot) => game.tens[slot] > 0).map((slot) => ({ slot, value: game.tens[slot], text: countText(game.tens[slot], "Ten") })),
    }),
} satisfies MiniGame<WindShotGame, WindShotView>;

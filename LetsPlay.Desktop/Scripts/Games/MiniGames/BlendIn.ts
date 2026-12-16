import type { DrawPage, Effect, Lags, MiniGame, MiniGameState, Point, Position, Positions, Random, BySlot } from "../Contract.ts";
import { behindHost } from "../Lag.ts";
import { apart, clamp, fenceOf } from "../Geometry.ts";
import { drawMarker, drawShape, lookOf, trace } from "../Players.ts";
import { between, newSeed, pick, seeded, shuffle, whole } from "../Random.ts";
import { dashCooldown, dashMilliseconds, runnerRadius } from "../Runner.ts";
import { type Paint, block, bulbs, disc, fountain, glint, lamp, nightfall, shadow, shape, spray, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, depths, drawBoxes, drawGlow, drawLayer, drawPop, drawProgressRing, drawRim, drawShadowOf, drawShadows, drawText, ease, fadeFor, fitText, gap, hitFor, hitGrowth, hudHeight, popFor, radii, ringGap, shownFor, sizes, strokes, tagHeight, terrain, textWidth } from "../Theme.ts";

export interface Crowd {
    seed: number;
    count: number;
}

interface Leg {
    from: Point;
    to: Point;
    leaves: number;
    arrives: number;
}

interface Walk {
    random: Random;
    pedestals: readonly Point[];
    first: Point;
    legs: Leg[];
}

interface Pop extends Point {
    slot: number;
    at: number;
    points: number;
}

type SomeSlots = { [slot: number]: number | undefined };

export interface BlendInGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    crowd: Crowd;
    pedestals: Point[];
    starts: { [slot: number]: Point };
    stars: { [pedestal: number]: number };
    relights: { at: number; from: number }[];
    points: BySlot;
    catches: BySlot;
    tackledUntil: SomeSlots;
    struck: SomeSlots;
    stunned: SomeSlots;
    revealed: SomeSlots;
    immune: SomeSlots;
    pops: Pop[];
}

export interface BlendInView {
    endsAt: number;
    goAt: number;
    crowd: Crowd;
    pedestals: Point[];
    starts: { [slot: number]: Point };
    stars: { [pedestal: number]: number };
    points: BySlot;
    struck: SomeSlots;
    revealed: SomeSlots;
    pops: Pop[];
    away: number[];
}

export const length = 60000;

export const room = { left: 80, right: 1840, top: 130, bottom: 980 };
export const walkSpeed = 220;

const crowdBase = 12;
const crowdEach = 3;
const crowdMost = 36;

export const pauses: [number, number] = [400, 2600];
export const firstPause: [number, number] = [0, 2000];
export const pedestalShare = 0.6;
export const pedestalDrift = 30;

export const pedestalCount = 8;
export const pedestalInset = 120;
export const pedestalGap = 260;
export const startGap = 120;

export const starCount = 3;
export const starReach = 34;
export const relightAfter = 1000;

export const spawnLead = 150;

export const tackleReach = runnerRadius * 2;
export const tacklePause = 550;
export const catchPoints = 2;
export const caughtStun = 1200;
export const caughtReveal = 2500;
export const immuneFor = 6000;
export const botCost = 1;
export const missStun = 1000;
export const missReveal = 3000;

export const levelMost = 100;

const pathMost = 100;
const spotTries = 200;
const layoutTries = 20;
const walksMost = 400;
const starSize = 18;
const nameWidth = 240;

const fence = fenceOf(room.top - runnerRadius, room.bottom + runnerRadius, room.left - runnerRadius, room.right + runnerRadius);

const grid: Point[] = [...Array(pedestalCount).keys()].map((index) => ({
    x: Math.round(room.left + pedestalInset + (((index % 4) + 0.5) * (room.right - room.left - pedestalInset * 2)) / 4),
    y: Math.round(room.top + pedestalInset + ((Math.floor(index / 4) + 0.5) * (room.bottom - room.top - pedestalInset * 2)) / 2),
}));

export const crowdOf = (players: number) => Math.min(crowdMost, crowdBase + crowdEach * players);

const spotIn = (random: Random, inset: number): Point => ({ x: whole(random, room.left + inset, room.right - inset), y: whole(random, room.top + inset, room.bottom - inset) });

const clearanceOf = (spot: Point, others: readonly Point[]) => Math.min(Infinity, ...others.map((other) => apart(spot, other)));

const clearSpot = (random: Random, others: readonly Point[]): Point => {
    let best = spotIn(random, 0);
    let clearest = clearanceOf(best, others);
    for (let attempt = 1; attempt < spotTries && clearest < startGap; attempt++) {
        const spot = spotIn(random, 0);
        const clearance = clearanceOf(spot, others);
        if (clearance <= clearest) continue;
        best = spot;
        clearest = clearance;
    }
    return best;
};

const pedestalsOf = (random: Random): Point[] => {
    for (let layout = 0; layout < layoutTries; layout++) {
        const pedestals: Point[] = [];
        for (let attempt = 0; attempt < spotTries && pedestals.length < pedestalCount; attempt++) {
            const spot = spotIn(random, pedestalInset);
            if (pedestals.every((other) => apart(spot, other) >= pedestalGap)) pedestals.push(spot);
        }
        if (pedestals.length === pedestalCount) return pedestals;
    }
    return grid;
};

const startsOf = (slots: number[], random: Random, pedestals: readonly Point[]) => {
    const starts: { [slot: number]: Point } = {};
    for (const slot of slots) starts[slot] = clearSpot(random, [...pedestals, ...Object.values(starts)]);
    return starts;
};

const sameSpots = (first: readonly Point[], second: readonly Point[]) => first === second || (first.length === second.length && first.every((spot, place) => spot.x === second[place].x && spot.y === second[place].y));

const walks = new Map<string, Walk>();

const walkOf = (crowd: Crowd, index: number, pedestals: readonly Point[]): Walk => {
    const key = `${crowd.seed} ${index}`;
    const known = walks.get(key);
    if (known && sameSpots(known.pedestals, pedestals)) return known;
    if (walks.size > walksMost) walks.clear();
    const random = seeded(crowd.seed + index * 7919);
    const walk: Walk = { random, pedestals, first: clearSpot(random, pedestals), legs: [] };
    walks.set(key, walk);
    return walk;
};

const stopOf = (walk: Walk): Point => {
    if (walk.random() >= pedestalShare) return spotIn(walk.random, 0);
    const pedestal = pick(walk.random, walk.pedestals);
    return { x: pedestal.x + whole(walk.random, -pedestalDrift, pedestalDrift), y: pedestal.y + whole(walk.random, -pedestalDrift, pedestalDrift) };
};

const extend = (walk: Walk) => {
    const last = walk.legs.at(-1);
    const from = last?.to ?? walk.first;
    const leaves = last ? last.arrives + whole(walk.random, ...pauses) : whole(walk.random, ...firstPause);
    const to = stopOf(walk);
    walk.legs.push({ from, to, leaves, arrives: leaves + Math.ceil((apart(from, to) / walkSpeed) * 1000) });
};

export const botAt = (crowd: Crowd, index: number, now: number, goAt: number, pedestals: readonly Point[]): Point => {
    const walk = walkOf(crowd, index, pedestals);
    const played = Math.min(now - goAt, length);
    while ((walk.legs.at(-1)?.leaves ?? -Infinity) <= played) extend(walk);
    for (let place = walk.legs.length - 2; place >= 0; place--) {
        const leg = walk.legs[place];
        if (leg.leaves > played) continue;
        if (played >= leg.arrives) return leg.to;
        const share = (played - leg.leaves) / (leg.arrives - leg.leaves);
        return { x: leg.from.x + (leg.to.x - leg.from.x) * share, y: leg.from.y + (leg.to.y - leg.from.y) * share };
    }
    return walk.first;
};

export const botsAt = (crowd: Crowd, now: number, goAt: number, pedestals: readonly Point[]): Point[] => [...Array(crowd.count).keys()].map((index) => botAt(crowd, index, now, goAt, pedestals));

const levelOf = (present: readonly number[], lags: Lags) => Math.max(0, ...present.map((slot) => behindHost(lags, slot, levelMost)));

const reachOf = (dasher: Position, spot: Point) => {
    const from = dasher.from && apart(dasher, dasher.from) <= pathMost ? dasher.from : dasher;
    const alongX = dasher.x - from.x;
    const alongY = dasher.y - from.y;
    const span = alongX ** 2 + alongY ** 2;
    const share = span > 0 ? clamp(((spot.x - from.x) * alongX + (spot.y - from.y) * alongY) / span, 0, 1) : 1;
    return Math.hypot(spot.x - from.x - alongX * share, spot.y - from.y - alongY * share);
};

const relight = (game: BlendInGame, now: number) => {
    while (game.relights.length && now >= game.relights[0].at - spawnLead) {
        const { at, from } = game.relights.shift()!;
        const dark = [...game.pedestals.keys()].filter((index) => game.stars[index] === undefined && index !== from);
        const lit = Math.round(Math.max(at, now));
        if (lit < game.endsAt) game.stars[pick(game.random, dark)] = lit;
    }
};

const takeStars = (game: BlendInGame, present: readonly number[], positions: Positions, now: number, effects: Effect[]) => {
    for (const [key, lit] of Object.entries(game.stars)) {
        if (now < lit) continue;
        const pedestal = game.pedestals[Number(key)];
        let taker: number | null = null;
        let nearest = Infinity;
        for (const slot of present) {
            const distance = apart(positions[slot]!, pedestal);
            if (distance > starReach || distance >= nearest) continue;
            taker = slot;
            nearest = distance;
        }
        if (taker === null) continue;
        delete game.stars[Number(key)];
        game.points[taker] += 1;
        game.relights.push({ at: Math.round(now) + relightAfter, from: Number(key) });
        game.pops.push({ slot: taker, x: pedestal.x, y: pedestal.y, at: Math.round(now), points: 1 });
        effects.push({ kind: "sound", name: "coin", slot: taker });
    }
};

const strike = (game: BlendInGame, slot: number, at: number, stunFor: number, showFor: number, effects: Effect[]) => {
    const until = Math.max(game.stunned[slot] ?? 0, at + stunFor);
    game.struck[slot] = at;
    game.stunned[slot] = until;
    game.revealed[slot] = Math.max(game.revealed[slot] ?? 0, at + showFor);
    effects.push({ kind: "stun", slot, until });
};

const tackle = (game: BlendInGame, present: readonly number[], positions: Positions, lags: Lags, now: number, effects: Effect[]) => {
    const tackles: { by: number; rival: number | null }[] = [];
    let bots: Point[] | null = null;
    for (const by of present) {
        const dasher = positions[by]!;
        if (!dasher.dashing || now < (game.tackledUntil[by] ?? 0) || now < (game.stunned[by] ?? 0)) continue;
        let rival: number | null = null;
        let nearest = tackleReach;
        for (const other of present) {
            if (other === by || now < (game.immune[other] ?? 0)) continue;
            const distance = reachOf(dasher, positions[other]!);
            if (distance >= nearest) continue;
            rival = other;
            nearest = distance;
        }
        if (rival === null) {
            bots ??= botsAt(game.crowd, now - levelOf(present, lags), game.goAt, game.pedestals);
            if (!bots.some((bot) => reachOf(dasher, bot) < tackleReach)) continue;
        }
        tackles.push({ by, rival });
    }
    const at = Math.round(now);
    for (const { by, rival } of tackles) {
        game.tackledUntil[by] = at + tacklePause;
        if (rival === null) {
            const cost = Math.min(botCost, game.points[by]);
            game.points[by] -= cost;
            strike(game, by, at, missStun, missReveal, effects);
            if (cost) game.pops.push({ slot: by, x: Math.round(positions[by]!.x), y: Math.round(positions[by]!.y), at, points: -cost });
            effects.push({ kind: "sound", name: "miss", slot: by });
            continue;
        }
        game.points[by] += catchPoints;
        game.catches[by] += 1;
        strike(game, rival, at, caughtStun, caughtReveal, effects);
        game.immune[rival] = at + immuneFor;
        game.pops.push({ slot: by, x: Math.round(positions[rival]!.x), y: Math.round(positions[rival]!.y), at, points: catchPoints });
        effects.push({ kind: "sound", name: "hit", slot: by }, { kind: "sound", name: "bump", slot: rival });
    }
};

const revealOf = (view: BlendInView, slot: number, now: number) => {
    const since = view.struck[slot];
    const until = view.revealed[slot];
    return since === undefined || until === undefined ? 0 : Math.min(ease((now - since) / fadeFor), ease((until - now) / fadeFor));
};

const walking = (view: BlendInView, page: DrawPage) =>
    Object.keys(view.starts).flatMap((key) => {
        const position = page.positions?.[Number(key)];
        return position && !view.away.includes(Number(key)) ? [{ slot: Number(key), position }] : [];
    });

const lamps: readonly (readonly [x: number, y: number])[] = [[30, 250], [30, 900], [1890, 190], [1890, 620], [1890, 1004], [226, 112], [628, 112], [1292, 112], [1694, 112]];

const front = (context: Paint, left: number, width: number, wall: string, roof: string, lit: number) => {
    block(context, wall, left, -10, width, 96, 0);
    block(context, terrain.shadow, left + width - 14, -10, 14, 96, 0);
    block(context, roof, left - 4, -10, width + 8, 22, 2);
    const windows = Math.floor(width / 58);
    for (let place = 0; place < windows; place++) {
        const x = left + ((place + 0.5) * width) / windows;
        block(context, terrain.timber, x - 18, 26, 36, 30);
        block(context, (place + lit) % 3 ? terrain.water : colours.warning, x - 10, 29, 20, 25, 1);
        block(context, wall, x - 1.5, 29, 3, 25, 0);
        if ((place + lit) % 3 === 0) drawGlow(context, x, 42, 52, colours.warning);
    }
};

const stall = (context: Paint, x: number, cloth: string, goods: string) => {
    shadow(context, x, 110, 74);
    block(context, terrain.timber, x - 62, 72, 124, 36, 3);
    for (const side of [-60, 56]) block(context, terrain.trunk, x + side, 40, 5, 68, 1);
    for (let crate = 0; crate < 3; crate++) {
        block(context, terrain.plank, x - 54 + crate * 38, 78, 32, 22, 3);
        for (let piece = 0; piece < 5; piece++) disc(context, crate === 1 ? terrain.leaf : goods, x - 48 + crate * 38 + piece * 5.5, 80 - (piece % 2) * 4, 4.5);
    }
    for (let stripe = 0; stripe < 8; stripe++) {
        const left = x - 72 + stripe * 18;
        block(context, stripe % 2 ? terrain.sail : cloth, left, 30, 18, 34, 0);
        disc(context, stripe % 2 ? terrain.sail : cloth, left + 9, 64, 9, 7);
    }
    block(context, terrain.shadow, x - 72, 52, 144, 12, 0);
};

const parasol = (context: Paint, x: number, y: number, cloth: string) => {
    for (const [alongX, alongY] of [[-36, -16], [-36, 18], [8, 40], [8, -40]]) block(context, terrain.trunk, x + alongX - 8, y + alongY - 8, 16, 16, 5);
    disc(context, terrain.shadow, x + 6, y + 8, 34);
    for (let panel = 0; panel < 8; panel++) {
        context.fillStyle = panel % 2 ? terrain.sail : cloth;
        context.beginPath();
        context.moveTo(x, y);
        context.arc(x, y, 33, (panel * Math.PI) / 4, ((panel + 1) * Math.PI) / 4);
        context.fill();
    }
    disc(context, terrain.trunk, x, y, 4);
};

const planter = (context: Paint, seed: number, left: number, y: number, width: number) => {
    const random = seeded(seed);
    block(context, terrain.shadow, left + 3, y + 2, width, 24, 4);
    block(context, terrain.stone, left, y, width, 22, 4);
    for (let flower = 0; flower < width / 7; flower++) {
        const x = left + 5 + random() * (width - 10);
        disc(context, random() < 0.5 ? terrain.frond : terrain.leaf, x, y - random() * 5, 8, 6);
        if (random() < 0.4) disc(context, pick(random, [terrain.bloom, terrain.gold, terrain.sail]), x, y - 3 - random() * 5, 3.5);
    }
};

const paintSquare = (context: Paint) => {
    const random = seeded(29);
    context.fillStyle = terrain.floor;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.save();
    context.translate(960, 555);
    for (let ring = 1; ring < 56; ring++) {
        const [count, banded] = [Math.round((ring * 20 * Math.PI * 2) / 31), ring === 2 || ring % 11 === 0];
        for (let cobble = 0; cobble < count; cobble++) {
            const turn = ((cobble + (ring % 2) / 2) * Math.PI * 2) / count;
            const [x, y] = [Math.cos(turn) * ring * 20, Math.sin(turn) * ring * 20];
            if (Math.abs(x) > 990 || Math.abs(y) > 570) continue;
            context.rotate(turn);
            block(context, alpha(banded ? terrain.slab : random() < 0.75 ? terrain.stone : terrain.ruin, between(random, 0.5, 0.85)), ring * 20 - 8.5, -between(random, 12.5, 14), 17, between(random, 25, 28), 6);
            context.rotate(-turn);
        }
    }
    context.restore();
    context.strokeStyle = alpha(terrain.sail, 0.32);
    context.lineWidth = strokes.ring;
    context.lineCap = "round";
    context.beginPath();
    for (let square = 0; square < 7; square++) context.roundRect(330 + square * 44, 830 - (square % 3 === 1 ? 22 : 0), 42, square % 3 === 1 ? 88 : 44, 8);
    context.moveTo(1580, 290);
    context.arc(1545, 290, 35, 0, Math.PI * 2);
    for (let ray = 0; ray < 10; ray++) {
        const turn = (ray * Math.PI) / 5;
        context.moveTo(1545 + Math.cos(turn) * 48, 290 + Math.sin(turn) * 48);
        context.lineTo(1545 + Math.cos(turn) * 68, 290 + Math.sin(turn) * 68);
    }
    context.moveTo(1400, 880);
    context.lineTo(1400, 810);
    context.lineTo(1445, 770);
    context.lineTo(1490, 810);
    context.lineTo(1490, 880);
    context.lineTo(1400, 880);
    context.roundRect(1434, 840, 22, 40, 6);
    context.stroke();
    for (const [x, y, wide] of [[520, 320, 92], [1230, 420, 70], [820, 900, 80]]) {
        disc(context, alpha(terrain.slate, 0.4), x, y, wide, wide * 0.42, 0.1);
        disc(context, alpha(terrain.shallows, 0.45), x - wide * 0.12, y - 4, wide * 0.7, wide * 0.24, 0.1);
    }
    for (let leaf = 0; leaf < 80; leaf++) disc(context, alpha([terrain.tile, terrain.gold, terrain.crop][leaf % 3], 0.55), random() * boardWidth, between(random, 130, 1000), 7, 3.5, random() * 3);
    context.strokeStyle = terrain.slab;
    context.lineWidth = strokes.bold;
    context.beginPath();
    context.roundRect(room.left - runnerRadius, room.top - runnerRadius, room.right - room.left + runnerRadius * 2, room.bottom - room.top + runnerRadius * 2, radii.panel);
    context.stroke();
    for (const [left, width, wall, roof, lit] of [[-10, 230, terrain.plaster, terrain.tile, 0], [220, 190, terrain.sand, terrain.slate, 1], [410, 210, terrain.plaster, terrain.tile, 2], [620, 340, terrain.slab, terrain.slate, 0], [960, 330, terrain.plaster, terrain.tile, 1], [1290, 200, terrain.sand, terrain.slate, 0], [1490, 210, terrain.plaster, terrain.tile, 2], [1700, 230, terrain.slab, terrain.slate, 1]] as const) front(context, left, width, wall, roof, lit);
    for (const [x, cloth, goods] of [[340, terrain.tile, terrain.lava], [514, terrain.slate, terrain.gold], [1404, terrain.moss, terrain.bloom], [1578, terrain.tile, terrain.crop]] as const) stall(context, x, cloth, goods);
    fountain(context, 0, 560, 1);
    for (const [x, y, cloth] of [[1888, 330, terrain.tile], [1888, 470, terrain.slate], [1888, 800, terrain.tile]] as const) parasol(context, x, y, cloth);
    for (const [seed, left] of [[61, 64], [62, 380], [63, 700], [64, 1020], [65, 1340], [66, 1660]]) planter(context, seed, left, 1006, 200);
    for (const [x, y] of [[24, 130], [40, 152], [20, 396], [26, 760]]) {
        shadow(context, x, y + 6, 18);
        block(context, terrain.trunk, x - 15, y - 22, 30, 28, 8);
        for (const band of [-16, -2]) block(context, terrain.crag, x - 16, y + band, 32, 3, 1);
        disc(context, terrain.plank, x, y - 22, 14, 6);
    }
    nightfall(context, 0.22, 0.22);
    for (const [x, y] of lamps) {
        lamp(context, x, y, 58);
        context.save();
        context.translate(x, y + 10);
        context.scale(1, 0.6);
        context.globalAlpha = alphas.soft;
        drawGlow(context, 0, 0, 340, colours.warning);
        context.restore();
    }
    for (const [from, to] of [[226, 628], [1292, 1694]]) bulbs(context, [from, 50], [to, 50], 26, 9);
    vignette(context, 0.35);
};

const podium = (context: Paint, { x, y }: Point) => {
    disc(context, terrain.shadow, x + 4, y + 7, starReach + 2);
    disc(context, terrain.ruin, x, y, starReach);
    disc(context, terrain.slab, x - 1, y - 2, starReach - 3);
    disc(context, terrain.stone, x + 1, y - 1, 25);
    disc(context, terrain.plaster, x - 0.5, y - 4, 23.5);
    disc(context, terrain.slab, x + 0.5, y - 3, 21.5);
};

const drawLife = (context: Paint, now: number) => {
    spray(context, 0, 560, 1, now);
    for (const [index, [x, y]] of [[34, 486], [52, 636], [24, 660], [1876, 720], [1902, 896], [50, 330]].entries()) {
        const peck = Math.max(0, Math.sin(now / 260 + index * 2)) * Math.max(0, Math.sin(now / 1900 + index)) * 5;
        const way = index % 2 ? -1 : 1;
        disc(context, terrain.shadow, x, y + 3, 9, 3);
        shape(context, terrain.crag, [[x - way * 5, y - 5], [x - way * 14, y - 3], [x - way * 5, y - 1]]);
        disc(context, terrain.rock, x, y - 4, 8, 5);
        disc(context, terrain.slate, x + way * 7, y - 9 + peck, 3.5);
    }
    for (let leaf = 0; leaf < 12; leaf++) {
        const blown = (now / (17000 + leaf * 1300) + leaf * 0.381) % 1;
        disc(context, alpha(leaf % 2 ? terrain.lava : terrain.gold, 0.5 * Math.sin(blown * Math.PI)), blown * boardWidth, 150 + ((leaf * 311) % 800) + Math.sin(now / 900 + leaf) * 30, 5, 2.5, now / 500 + leaf);
    }
};
const drawStars = (context: CanvasRenderingContext2D, view: BlendInView, now: number) => {
    const stars = [
        ...Object.entries(view.stars).map(([key, lit]) => ({ ...view.pedestals[Number(key)], alpha: ease((now - lit) / fadeFor) })),
        ...view.pops.filter((pop) => pop.points === 1).map((pop) => ({ x: pop.x, y: pop.y, alpha: 1 - ease((now - pop.at) / fadeFor) })),
    ];
    for (const star of stars) {
        if (star.alpha <= 0) continue;
        context.globalAlpha = star.alpha;
        drawGlow(context, star.x, star.y, starReach * 2.4, colours.warning);
        drawShadowOf(context, depths.slight, () => trace(context, "star", star.x, star.y, starSize));
        drawShape(context, "star", star.x, star.y, starSize, colours.warning);
        glint(context, terrain.cap, star.x - 5, star.y - 7, 4 + 3 * Math.sin(now / 260 + star.x));
    }
    context.globalAlpha = 1;
};

const drawCrowd = (context: CanvasRenderingContext2D, view: BlendInView, page: DrawPage) => {
    const walkers = botsAt(view.crowd, page.now, view.goAt, view.pedestals).map((bot) => ({ x: bot.x, y: bot.y, alpha: 1 }));
    for (const { slot, position } of walking(view, page)) walkers.push({ x: position.x, y: position.y, alpha: 1 - revealOf(view, slot, page.now) });
    walkers.sort((first, second) => first.y - second.y || first.x - second.x);
    drawShadows(
        context,
        walkers.map((walker) => ({ x: walker.x - runnerRadius, y: walker.y - runnerRadius, width: runnerRadius * 2, height: runnerRadius * 2, radius: runnerRadius })),
    );
    for (const walker of walkers) {
        if (walker.alpha <= 0) continue;
        context.globalAlpha = walker.alpha;
        disc(context, terrain.wall, walker.x, walker.y, runnerRadius + strokes.hair);
        disc(context, terrain.drift, walker.x, walker.y, runnerRadius);
        disc(context, terrain.capShade, walker.x - 1.5, walker.y - 1.5, runnerRadius - 2.5);
        disc(context, terrain.slate, walker.x + 0.5, walker.y + 0.5, 11);
        disc(context, terrain.cap, walker.x - 0.5, walker.y - 1.5, 9.5);
        disc(context, terrain.capShade, walker.x + 1.5, walker.y + 0.5, 6);
        disc(context, terrain.cap, walker.x - 0.5, walker.y - 1, 5.5);
    }
    context.globalAlpha = 1;
};

const drawRevealed = (context: CanvasRenderingContext2D, view: BlendInView, page: DrawPage) => {
    for (const { slot, position } of walking(view, page)) {
        const shown = revealOf(view, slot, page.now);
        if (shown <= 0) continue;
        const burst = ease((page.now - (view.struck[slot] ?? page.now)) / hitFor);
        if (burst < 1) {
            context.globalAlpha = 1 - burst;
            context.beginPath();
            context.arc(position.x, position.y, runnerRadius + ringGap + hitGrowth * burst, 0, Math.PI * 2);
            context.lineWidth = strokes.ring;
            context.strokeStyle = colours.warning;
            context.stroke();
        }
        context.globalAlpha = shown;
        drawMarker(context, slot, position.x, position.y, runnerRadius);
        const name = fitText(context, page.players?.find((player) => player.slot === slot)?.name ?? "", nameWidth, sizes.label, 500);
        if (!name) continue;
        const width = textWidth(context, name, sizes.label, 500) + gap * 2;
        const above = position.y - runnerRadius - ringGap - tagHeight;
        const box = { x: clamp(position.x - width / 2, gap, boardWidth - gap - width), y: above < hudHeight ? position.y + runnerRadius + ringGap : above, width, height: tagHeight, radius: radii.pill, tint: slot === page.you ? colours.tonal : null };
        drawBoxes(context, [box]);
        drawText(context, name, box.x + width / 2, box.y + tagHeight / 2, { size: sizes.label, weight: 500, colour: slot === page.you ? colours.text : colours.textSoft, align: "center" });
    }
    context.globalAlpha = 1;
};

const drawYou = (context: CanvasRenderingContext2D, view: BlendInView, page: DrawPage) => {
    const you = page.you;
    const position = you === undefined ? undefined : page.positions?.[you];
    if (you === undefined || !position || !(you in view.starts) || view.away.includes(you)) return;
    const rested = shownFor("blendInDash", position.dashing ? "dash" : "rest", page.now) + (position.dashing ? 0 : dashMilliseconds);
    drawProgressRing(context, position.x, position.y, runnerRadius, page.now < view.goAt ? 1 : rested / dashCooldown, colours.accent);
    const struck = view.struck[you];
    if (struck !== undefined && page.now >= struck) drawRim(context, colours.danger, 1 - ease((page.now - struck) / hitFor));
};

export default {
    id: "blendIn",
    title: "Blend In",
    rules: ["Hide in the crowd and grab stars", "Dash to tackle a rival you spot"],
    blurb: "Hide in the crowd and catch rivals",
    track: "sneak",
    mouse: "run",
    level: true,

    start: (slots, random, goAt) => {
        const seed = newSeed(random);
        const pedestals = pedestalsOf(random);
        const lit = shuffle(random, [...pedestals.keys()]).slice(0, starCount);
        return {
            random,
            slots,
            goAt,
            endsAt: goAt + length,
            crowd: { seed, count: crowdOf(slots.length) },
            pedestals,
            starts: startsOf(slots, random, pedestals),
            stars: Object.fromEntries(lit.map((index) => [index, goAt])),
            relights: [],
            points: Object.fromEntries(slots.map((slot) => [slot, 0])),
            catches: Object.fromEntries(slots.map((slot) => [slot, 0])),
            tackledUntil: {},
            struck: {},
            stunned: {},
            revealed: {},
            immune: {},
            pops: [],
        };
    },

    tick: (game, now, positions, lags, effects) => {
        const present = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        relight(game, now);
        takeStars(game, present, positions, now, effects);
        tackle(game, present, positions, lags, now, effects);
        for (const slot of game.slots) {
            if (now < (game.revealed[slot] ?? Infinity)) continue;
            delete game.revealed[slot];
            delete game.struck[slot];
        }
        if (game.pops.length) game.pops = game.pops.filter((pop) => now < pop.at + popFor);
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        crowd: game.crowd,
        pedestals: game.pedestals,
        starts: game.starts,
        stars: Object.fromEntries(Object.entries(game.stars).filter(([, lit]) => now >= lit - spawnLead)),
        points: game.points,
        struck: game.struck,
        revealed: game.revealed,
        pops: game.pops,
        away: [...(game.away ?? [])],
    }),

    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], speed: walkSpeed, walls: fence }),

    bot: (view, page) => {
        if (page.now < view.goAt) return null;
        const clumsy = Object.keys(view.revealed).map(Number).find((slot) => slot !== page.slot && page.positions[slot] && view.pops.some((pop) => pop.slot === slot && pop.points < 0));
        if (clumsy !== undefined && page.luck(`hunt ${clumsy} ${view.struck[clumsy]}`) < 0.6) {
            const prey = page.positions[clumsy]!;
            return { x: prey.x, y: prey.y, dash: apart(prey, page.at) < 170 && page.now > (view.struck[clumsy] ?? 0) + 300 + page.luck(`strike ${clumsy}`) * 400 };
        }
        const wanted = Object.entries(view.stars)
            .filter(([key, lit]) => page.now >= lit + 300 + page.luck(`star ${key} ${lit}`) * 500 && page.luck(`want ${key} ${lit}`) < 0.5)
            .map(([key]) => view.pedestals[Number(key)])
            .sort((first, second) => apart(first, page.at) - apart(second, page.at));
        if (wanted.length) return wanted[0];
        return botAt(view.crowd, Math.floor(page.luck(`mimic ${Math.floor((page.now - view.goAt) / 7000)}`) * view.crowd.count), page.now + 500, view.goAt, view.pedestals);
    },

    draw: (context, view, page) => {
        drawLayer(context, "blendIn", String(view.crowd.seed), (layer) => {
            paintSquare(layer);
            for (const pedestal of view.pedestals) podium(layer, pedestal);
        }, 1.8);
        drawLife(context, page.now);
        drawCrowd(context, view, page);
        drawStars(context, view, page.now);
        drawRevealed(context, view, page);
        drawYou(context, view, page);
        for (const pop of view.pops) drawPop(context, pop.points > 0 ? `+${pop.points}` : String(pop.points), pop.x, pop.y - runnerRadius - gap, page.now - pop.at, pop.points > 0 ? lookOf(pop.slot).colour : colours.textSoft);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Sherlock",
        lines: ["Knew exactly who was who", "Nobody fooled them"],
        lowest: false,
        entries: game.slots.filter((slot) => game.catches[slot] > 0).map((slot) => ({ slot, value: game.catches[slot], text: countText(game.catches[slot], "Catch", "Catches") })),
    }),
} satisfies MiniGame<BlendInGame, BlendInView>;

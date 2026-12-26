import type { BotPage, BySlot, Control, DrawPage, Effect, MiniGame, MiniGameState, Point, Positions, Random, Rectangle, SomeSlots, Wall } from "../Contract.ts";
import { apart, clamp, fenceOf, inBand, nearestOn } from "../Geometry.ts";
import { mostBehind } from "../Lag.ts";
import { lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { lead, zeros } from "../Rounds.ts";
import { runnerRadius, runnerSpeed, touchesAny } from "../Runner.ts";
import { beam, block, disc, drawMirrored, fadeDown, flood, line, type Paint, pool, ring, shade, shadow, shape, type Spot, tuft, vignette } from "../Scenery.ts";
import { alpha, alphas, belowCue, boardHeight, boardWidth, colours, countText, domed, drawGlow, drawLayer, drawPop, drawShield, drawSoon, drawStill, drawZone, ease, fadeFor, gap, hudHeight, popFor, ringGap, strokes, terrain, toldAhead } from "../Theme.ts";
import { bubbleAt, drawBurst } from "../Toon.ts";
import { crumbToy, drawDepths, fishToy, frySwim, guestsAhead, jellyToy, pufferToy, sharkToy, whaleToy } from "../Toy/Places/BigFish.ts";
import { spotsRound, wayRound } from "./Wake.ts";

interface Crossing extends Point {
    toX: number;
    toY: number;
    at: number;
    until: number;
}

export interface Shoal extends Crossing {
    left: number;
    gold?: true;
}

interface Bream extends Crossing {
    weight: number;
}

interface Bite extends Point {
    by: number | null;
    victim: number | null;
    worth: number;
    lost: number;
    at: number;
}

interface Puffer extends Point {
    at: number;
}

interface Jelly extends Point {
    at: number;
}

interface Feast {
    at: number;
    seed: number;
    left: number;
}

export type Happening = "pack" | "whale" | "jellies" | "gold" | "feast" | "puffer";

export interface BigFishGame extends MiniGameState {
    goAt: number;
    endsAt: number;
    random: Random;
    water: string;
    mirrored: boolean;
    solids: Rectangle[];
    den: Rectangle;
    denned: number[];
    safeFor: number;
    starts: { [slot: number]: Point };
    nextId: number;
    shoals: { [id: string]: Shoal };
    shoalAt: number;
    breams: { [id: string]: Bream };
    breamAt: number;
    sharks: { [id: string]: Crossing };
    sharkAt: number;
    deck: Happening[];
    happening: { kind: Happening; at: number } | null;
    happensAt: number;
    whale: Crossing | null;
    trailAt: number;
    dragAt: number;
    jellies: Jelly[];
    feast: Feast | null;
    puffer: Puffer | null;
    weights: BySlot;
    crumbs: BySlot;
    struck: SomeSlots;
    bitAt: SomeSlots;
    bites: Bite[];
    bitten: BySlot;
}

interface BigFishView
    extends Pick<BigFishGame, "endsAt" | "water" | "mirrored" | "solids" | "den" | "denned" | "safeFor" | "starts" | "shoals" | "breams" | "sharks" | "happening" | "whale" | "jellies" | "feast" | "puffer" | "weights" | "struck" | "bitAt" | "bites"> {}

export const length = 70000;
export const startWeight = 10;
export const slowest = { speed: 500, weight: 70 };
export const fullAt = 15;
export const slim = 20;

export const fry = { count: 8, radius: 10, worth: 1, speed: 130, rise: 600, gold: 3, goldSpeed: 260 };
export const bream = { worth: 3, weights: [13, 34], speed: 220, every: 4500 } as const;
export const shark = { speed: 760, reach: 110, half: 34, first: 6000, every: 9000, warn: 1200, share: 1 / 3 };
export const whale = { speed: 330, reach: 330, half: 150, pull: 520, every: 100, trail: 900 };
export const jelly = { count: 11, radius: 30, speed: 118, share: 1 / 10 };
export const feast = { count: 30, radius: 9, over: 5000, speed: 105 };
export const puffer = { reach: 300, swells: 2600, shows: 700 };

export const happenings: { [kind in Happening]: { says: string; lasts: number } } = {
    pack: { says: "Shark Pack", lasts: 6000 },
    whale: { says: "Here Comes the Whale", lasts: 9500 },
    jellies: { says: "Jellyfish", lasts: 10500 },
    gold: { says: "Golden Shoal", lasts: 8500 },
    feast: { says: "Feeding Time", lasts: 11500 },
    puffer: { says: "Puffer Fish", lasts: 7500 },
};
export const happensFrom = [11000, 30000, 49000];

export const biteFrom = 1.3;
export const biteShare = 1 / 5;
export const chewFor = 2500;
export const stunFor = 600;
export const safeWith = (players: number): number => (players < 3 ? 6000 : players < 5 ? 4000 : 3000);
const thrownAt = 1400;

const levelMost = 100;
const spotTries = 8;
export const shoalsMost = 9;

const walls = fenceOf(hudHeight, boardHeight - hudHeight);

export const bodyOf = (weight: number): number => 12 + 5.7 * Math.sqrt(Math.min(weight, 120));

export const speedOf = (weight: number): number => Math.round(runnerSpeed - (runnerSpeed - slowest.speed) * clamp((weight - startWeight) / (slowest.weight - startWeight), 0, 1));

export const eats = (weight: number, other: number): boolean => other > startWeight && weight >= other * biteFrom;

const isSafe = (view: Pick<BigFishView, "struck" | "safeFor">, slot: number, now: number): boolean => now < (view.struck[slot] ?? -Infinity) + view.safeFor;

export const bites = (view: Pick<BigFishView, "weights" | "struck" | "bitAt" | "denned" | "safeFor">, by: number, victim: number, now: number): boolean =>
    eats(view.weights[by] ?? startWeight, view.weights[victim] ?? startWeight) && !isSafe(view, victim, now) && view.denned.includes(by) === view.denned.includes(victim) && now >= (view.bitAt[by] ?? -Infinity) + chewFor && now >= (view.struck[by] ?? -Infinity) + stunFor;

const shoalEvery = (present: number): number => (fry.count * 1000) / (0.6 + present * 0.95);
const breamsFor = (present: number) => 1 + Math.round(present / 4);

const grown = ({ x, y, width, height }: Rectangle, by: number): Rectangle => ({ x: x - by, y: y - by, width: width + by * 2, height: height + by * 2 });
const within = ({ x, y, width, height }: Rectangle, spot: Point): boolean => spot.x > x && spot.x < x + width && spot.y > y && spot.y < y + height;
const denMouth = 60;

export const solidsFor = ({ solids, den, denned, weights }: Pick<BigFishView, "solids" | "den" | "denned" | "weights">, slot: number): Wall[] => {
    const weight = weights[slot] ?? startWeight;
    if (denned.includes(slot)) return [...walls, ...solids];
    const body = bodyOf(weight) * 0.72 - runnerRadius;
    return [...walls, ...solids.map((solid) => grown(solid, body)), ...(weight > slim ? [grown(den, body)] : [])];
};

const alongOf = ({ x, y, toX, toY, at, until }: Crossing, now: number): Point => {
    const share = (now - at) / (until - at);
    return { x: x + (toX - x) * share, y: y + (toY - y) * share };
};

export const breamAt = (fish: Bream, now: number): Point => {
    const { x, y } = alongOf(fish, now);
    return { x, y: y + Math.sin(now / 900 + fish.weight) * 26 };
};

export const fryAt = (shoal: Shoal, index: number, now: number): Point => {
    const { x, y } = alongOf(shoal, now);
    const [turn, reach] = [index * 2.4 + shoal.y + now / 1300, 25 * Math.sqrt(index + 0.5)];
    return { x: x + Math.cos(turn) * reach * 1.15, y: y + Math.sin(turn) * reach * 0.8 + Math.sin(now / 240 + index * 1.7) * 4 };
};

export const jellyAt = ({ x, y, at }: Jelly, now: number): Point => ({ x: x + Math.sin(now / 1100 + x) * 46, y: y - ((now - at) / 1000) * jelly.speed + Math.sin(now / 420 + x) * 9 });

const everyFlake = [...Array(feast.count).keys()];
export const flakeAt = ({ at, seed }: Feast, index: number, now: number): Point & { at: number } => {
    const random = seeded(seed + index * 31);
    const [x, falls] = [between(random, 140, boardWidth - 140), at + (index / feast.count) * feast.over];
    return { x: x + Math.sin(now / 700 + index) * 22, y: hudHeight + 8 + ((now - falls) / 1000) * feast.speed, at: falls };
};

const everyFry = [...Array(fry.count).keys()];
const leftOf = (shoal: Shoal) => everyFry.filter((index) => (shoal.left >> index) & 1);

const travel = (from: Point, to: Point, at: number, speed: number): Crossing => ({ x: Math.round(from.x), y: Math.round(from.y), toX: Math.round(to.x), toY: Math.round(to.y), at: Math.round(at), until: Math.round(at + (apart(from, to) / speed) * 1000) });

const isClear = ({ solids, den }: BigFishGame, from: Point, to: Point, room: number): boolean => {
    const steps = Math.ceil(apart(from, to) / 50);
    return Array.from({ length: steps + 1 }, (_, step) => ({ x: from.x + ((to.x - from.x) * step) / steps, y: from.y + ((to.y - from.y) * step) / steps })).every((spot) => !touchesAny(spot, room, [...solids, den]));
};

const roomOf = (spot: Point, others: readonly Point[]) => Math.min(Infinity, ...others.map((other) => apart(other, spot)));

const released = (game: BigFishGame, positions: Positions, at: number, gold = false): Shoal => {
    const { random } = game;
    const others = [...game.slots.flatMap((slot) => positions[slot] ?? []), ...Object.values(game.shoals).map((shoal) => alongOf(shoal, at))];
    const ways = Array.from({ length: spotTries * 5 }, (_, tries) => {
        const from = { x: between(random, 150, boardWidth - 150), y: between(random, 200, boardHeight - 200) };
        const side = from.x < boardWidth / 2 ? 1 : -1;
        const shorter = 1 - (tries / spotTries) * 0.17;
        return { ...from, to: inBand({ x: from.x + side * between(random, 520, 1100) * shorter, y: from.y + between(random, -260, 260) * shorter }, 90) };
    });
    const clear = ways.filter((way) => isClear(game, way, way.to, 62));
    const list = clear.length ? clear : ways.filter((way) => isClear(game, way, way, 62));
    const { to, ...from } = list.slice(0, spotTries).reduce((best, way) => (roomOf(way, others) > roomOf(best, others) ? way : best), list[0] ?? ways[0]);
    return { ...travel(from, to, at, gold ? fry.goldSpeed : fry.speed), left: 2 ** fry.count - 1, ...(gold && { gold }) };
};
const unleash = (game: BigFishGame, prey: Point, at: number) => {
    const { random } = game;
    const side = prey.x < boardWidth / 2 ? 1 : -1;
    const from = { x: boardWidth / 2 + side * (boardWidth / 2 + 260), y: clamp(prey.y + between(random, -240, 240), 160, boardHeight - 160) };
    const slope = (prey.y - from.y) / (prey.x - from.x);
    game.sharks[game.nextId++] = travel(from, { x: boardWidth - from.x, y: from.y + slope * (boardWidth - from.x * 2) }, at + shark.warn, shark.speed);
};

const helps = (kind: Happening): boolean => kind === "gold" || kind === "feast";
const begin = (game: BigFishGame, kind: Happening, here: readonly number[], positions: Positions, at: number, effects: Effect[]) => {
    const { random } = game;
    const heaviest = [...here].sort((one, other) => game.weights[other] - game.weights[one]);
    game.happening = { kind, at };
    effects.push({ kind: "sound", name: helps(kind) ? "star" : "whistle", at });
    if (kind === "pack") for (const [index, late] of [300, 1500, 2700].entries()) unleash(game, heaviest[index] === undefined ? { x: between(random, 300, 1620), y: between(random, 260, 820) } : positions[heaviest[index]]!, at + late);
    if (kind === "whale") {
        const [side, y] = [random() < 0.5 ? -1 : 1, between(random, 380, 700)];
        const edge = boardWidth / 2 + whale.reach + 60;
        game.whale = travel({ x: boardWidth / 2 - side * edge, y }, { x: boardWidth / 2 + side * edge, y: clamp(y + between(random, -120, 120), 360, 720) }, at + 600, whale.speed);
        game.trailAt = at + 2000;
    }
    if (kind === "jellies") {
        const lanes = shuffle(random, [...Array(jelly.count).keys()]);
        game.jellies = lanes.map((lane, index) => ({ x: Math.round(150 + (lane * (boardWidth - 300)) / (jelly.count - 1) + between(random, -40, 40)), y: boardHeight + 10, at: Math.round(at + index * 190) }));
    }
    if (kind === "gold") for (const late of [0, 2600]) game.shoals[game.nextId++] = released(game, positions, at + late, true);
    if (kind === "feast") game.feast = { at, seed: whole(random, 1, 9999), left: 2 ** feast.count - 1 };
    if (kind === "puffer") {
        const crowd = heaviest.length ? positions[pick(random, heaviest.slice(0, 3))]! : { x: 960, y: 540 };
        game.puffer = { x: Math.round(clamp(crowd.x, 340, boardWidth - 340)), y: Math.round(clamp(crowd.y, 380, 740)), at: at + puffer.swells };
        effects.push({ kind: "sound", name: "boom", at: game.puffer.at });
    }
};

const stock = (game: BigFishGame, here: readonly number[], positions: Positions, now: number, effects: Effect[]) => {
    const { random } = game;
    while (now >= game.shoalAt) {
        if (Object.keys(game.shoals).length < shoalsMost && now + lead < game.endsAt) game.shoals[game.nextId++] = released(game, positions, now + lead);
        game.shoalAt += shoalEvery(here.length) * between(random, 0.7, 1.3);
    }
    while (now >= game.breamAt) {
        if (Object.keys(game.breams).length < breamsFor(here.length)) {
            const side = random() < 0.5 ? -100 : boardWidth + 100;
            const heights = Array.from({ length: 12 }, () => between(random, 210, boardHeight - 210));
            const y = heights.find((height) => isClear(game, { x: 0, y: height }, { x: boardWidth, y: height }, 80)) ?? heights[0];
            game.breams[game.nextId++] = { ...travel({ x: side, y }, { x: boardWidth - side, y }, now + lead, bream.speed), weight: Math.round(between(random, ...bream.weights)) };
        }
        game.breamAt += (bream.every / breamsFor(here.length)) * between(random, 0.7, 1.3);
    }
    if (game.happening && now >= game.happening.at + happenings[game.happening.kind].lasts) Object.assign(game, { happening: null, jellies: [], feast: null, puffer: null, sharkAt: Math.max(game.sharkAt, now + 1500) });
    if (now >= game.happensAt && here.length) {
        const kind = game.deck.shift();
        game.happensAt = kind ? game.goAt + (happensFrom[happensFrom.length - game.deck.length] ?? Infinity) : Infinity;
        if (kind) begin(game, kind, here, positions, Math.round(now) + lead, effects);
    }
    if (now < game.sharkAt || game.happening || !here.length) return;
    game.sharkAt = now + shark.every;
    const most = Math.max(...here.map((slot) => game.weights[slot]));
    unleash(game, positions[pick(random, here.filter((slot) => game.weights[slot] === most))]!, now + lead);
    effects.push({ kind: "sound", name: "signal", at: Math.round(now) + lead });
};

const feed = (game: BigFishGame, slot: number, worth: number): number => {
    const fed = game.crumbs[slot] + worth * Math.min(1, (fullAt / game.weights[slot]) ** 1.4);
    game.crumbs[slot] = fed % 1;
    game.weights[slot] += Math.floor(fed);
    return Math.floor(fed);
};

const hurt = (game: BigFishGame, victim: number, by: number | null, spot: Point, push: Point, now: number, effects: Effect[], share = biteShare) => {
    const weight = game.weights[victim];
    const lost = Math.min(Math.max(1, Math.floor(weight * share)), weight - startWeight);
    game.weights[victim] -= lost;
    game.struck[victim] = Math.round(now);
    if (by !== null) {
        game.bitten[by] += 1;
        game.bitAt[by] = Math.round(now);
    }
    game.bites.push({ by, victim, worth: by === null ? 0 : feed(game, by, lost), lost, x: Math.round(spot.x), y: Math.round(spot.y), at: Math.round(now) });
    effects.push({ kind: "push", slot: victim, x: push.x * thrownAt, y: push.y * thrownAt }, { kind: "stun", slot: victim, until: Math.round(now) + stunFor });
    effects.push({ kind: "sound", name: by === null ? "crash" : "bump", slot: victim }, ...(by === null ? [] : [{ kind: "sound", name: "hit", slot: by } as const]));
};

const wayFrom = (from: Point, to: Point): Point => {
    const off = apart(from, to) || 1;
    return { x: (to.x - from.x) / off, y: (to.y - from.y) / off };
};

export const sharkTouches = (hunter: Crossing, spot: Point, weight: number, now: number): boolean => {
    const [middle, way] = [alongOf(hunter, now), wayFrom(hunter, { x: hunter.toX, y: hunter.toY })];
    const at = (along: number) => ({ x: middle.x + way.x * along, y: middle.y + way.y * along });
    return apart(spot, nearestOn(at(-shark.reach), at(shark.reach), spot)) < shark.half + bodyOf(weight) * 0.8;
};

const closestOf = (game: BigFishGame, slots: readonly number[], positions: Positions, spot: Point, radius: number): number | null => {
    const near = slots.map((slot) => ({ slot, gap: apart(positions[slot]!, spot) - bodyOf(game.weights[slot]) - radius })).filter((each) => each.gap < 0);
    return near.length ? near.reduce((best, each) => (each.gap < best.gap ? each : best)).slot : null;
};

const strikeAll = (game: BigFishGame, here: readonly number[], positions: Positions, seenAt: number, now: number, effects: Effect[]) => {
    const open = () => here.filter((slot) => game.weights[slot] > startWeight && !isSafe(game, slot, now) && !game.denned.includes(slot));
    for (const [id, hunter] of Object.entries(game.sharks)) {
        const way = wayFrom(hunter, { x: hunter.toX, y: hunter.toY });
        for (const victim of seenAt >= hunter.at ? open() : []) {
            const spot = positions[victim]!;
            if (!sharkTouches(hunter, spot, game.weights[victim], seenAt)) continue;
            const side = (spot.x - hunter.x) * way.y - (spot.y - hunter.y) * way.x > 0 ? 1 : -1;
            hurt(game, victim, null, spot, { x: way.y * side, y: -way.x * side }, now, effects, shark.share);
        }
        if (seenAt >= hunter.until) delete game.sharks[id];
    }
    for (const each of game.jellies) {
        const at = jellyAt(each, seenAt);
        if (seenAt < each.at || at.y < -60) continue;
        for (const victim of open()) if (apart(positions[victim]!, at) < jelly.radius + bodyOf(game.weights[victim]) * 0.8) hurt(game, victim, null, at, wayFrom(at, positions[victim]!), now, effects, jelly.share);
    }
    if (game.puffer && seenAt >= game.puffer.at && seenAt < game.puffer.at + 120) for (const victim of open()) if (apart(positions[victim]!, game.puffer) < puffer.reach) hurt(game, victim, null, positions[victim]!, wayFrom(game.puffer, positions[victim]!), now, effects);
};

const dragAlong = (game: BigFishGame, here: readonly number[], positions: Positions, now: number, effects: Effect[]) => {
    if (!game.whale) return;
    if (now >= game.whale.until) return void (game.whale = null);
    if (now < game.whale.at || now < game.dragAt) return;
    game.dragAt = now + whale.every;
    const [middle, way] = [alongOf(game.whale, now), wayFrom(game.whale, { x: game.whale.toX, y: game.whale.toY })];
    for (const slot of here) {
        const spot = positions[slot]!;
        const [along, aside] = [(spot.x - middle.x) * way.x + (spot.y - middle.y) * way.y, Math.abs((spot.y - middle.y) * way.x - (spot.x - middle.x) * way.y)];
        if (aside > whale.half || Math.abs(along) > whale.reach || now < (game.struck[slot] ?? -Infinity) + stunFor) continue;
        effects.push({ kind: "push", slot, x: Math.round(way.x * whale.pull), y: Math.round(way.y * whale.pull) });
    }
    if (now < game.trailAt || now + 4000 > game.endsAt) return;
    game.trailAt = now + whale.trail;
    const tail = { x: middle.x - way.x * whale.reach, y: middle.y - way.y * whale.reach };
    const to = inBand({ x: tail.x + way.x * 460, y: tail.y + between(game.random, -220, 220) }, 90);
    if (tail.x > 120 && tail.x < boardWidth - 120 && isClear(game, tail, to, 50)) game.shoals[game.nextId++] = { ...travel(tail, to, now + lead, fry.speed), left: 2 ** fry.count - 1 };
};

interface Water {
    solids: (random: Random) => { solids: Rectangle[]; den: Rectangle };
    paint: (context: Paint) => void;
    solid: (context: Paint, solid: Rectangle, index: number) => void;
    tunnel: (context: Paint, den: Rectangle) => void;
    visitor: "turtle" | "ray" | "penguin";
}

const columns = [370, 606, 842, 1078, 1314, 1550];
const tunnelWall = 40;
interface Lay {
    floor: number;
    top: number;
    wide: readonly [number, number];
    high?: readonly [number, number];
    low?: readonly [number, number];
    kept?: true;
}

export const passage = 112;
const clearance = (one: Rectangle, other: Rectangle): number => Math.hypot(Math.max(one.x - other.x - other.width, other.x - one.x - one.width, 0), Math.max(one.y - other.y - other.height, other.y - one.y - one.height, 0));

const laid = (random: Random, lay: Lay, slimmer = 0): { solids: Rectangle[]; den: Rectangle } => {
    const { floor, top, wide, high = [470, 720], low = [300, 470], kept } = lay;
    const first = whole(random, 0, kept ? 1 : columns.length - 2);
    const den = { x: columns[first] - 60 + whole(random, -12, 12), y: whole(random, 800, 842), width: whole(random, 320, 360), height: 92 };
    const roof = { x: den.x, y: den.y - tunnelWall, width: den.width, height: tunnelWall };
    const base = { x: den.x, y: den.y + den.height, width: den.width, height: boardHeight - den.y - den.height };
    const free = shuffle(random, columns.filter((_, column) => column !== first && column !== first + 1 && !(kept && (column === 3 || column === 4)))).slice(0, floor + top);
    const shift = Math.max(0, 24 - slimmer * 2);
    const spires = free.map((middle, index) => {
        const width = Math.round(whole(random, ...wide) * (1 - slimmer * 0.03));
        const x = Math.round(middle + whole(random, -shift, shift) - width / 2);
        const edge = index < floor ? whole(random, ...high) : whole(random, ...low);
        return index < floor ? { x, y: edge, width, height: boardHeight - edge } : { x, y: 0, width, height: edge };
    });
    const tight = [roof, ...spires].some((one, index, all) => all.slice(index + 1).some((other) => clearance(one, other) < passage));
    return tight ? laid(random, lay, slimmer + 1) : { den, solids: [roof, base, ...spires] };
};

const paintDepths = (context: Paint, seed: number, { water, glow, peaks, floor, ripple, tufts, surface = terrain.cap }: { water: readonly string[]; glow: string; peaks: string; floor: readonly [string, string]; ripple: string; tufts: readonly string[]; surface?: string }) => {
    const random = seeded(seed);
    flood(context, fadeDown(context, 0, boardHeight, ...water));
    drawGlow(context, 1060, -80, 900, glow);
    drawGlow(context, 1060, -60, 420, surface);
    for (let wave = 0; wave < 34; wave++) {
        const [x, y, half] = [random() * boardWidth, 60 + random() ** 2 * 90, between(random, 30, 90)];
        line(context, alpha(surface, 0.16), strokes.thin, [[x - half, y], [x - half / 2, y - 7], [x, y], [x + half / 2, y + 6], [x + half, y]]);
    }
    for (const [strength, count] of [[0.3, 4], [0.5, 5]]) {
        for (let peak = 0; peak < count; peak++) {
            const [x, top, wide] = [((peak + random()) * boardWidth) / count, between(random, 540, 800), between(random, 220, 360)];
            pool(context, alpha(peaks, strength), [[x - wide, 1120], [x - wide * 0.72, top + 190], [x - wide * 0.3, top + 70], [x - wide * 0.1, top], [x + wide * 0.22, top + 26], [x + wide * 0.4, top + 150], [x + wide * 0.8, top + 240], [x + wide, 1120]]);
        }
    }
    for (const [lift, tone] of [[38, floor[0]], [0, floor[1]]] as const) {
        const edge = Array.from({ length: 25 }, (_, step): Spot => [step * 80, 1000 - lift + Math.sin(step * 0.8 + lift) * 13 + Math.sin(step * 0.31) * 9]);
        shape(context, tone, [...edge, [1960, 1120], [-40, 1120]], 30);
    }
    for (let grain = 0; grain < 60; grain++) {
        const [x, y, half] = [random() * boardWidth, between(random, 1016, 1074), between(random, 18, 46)];
        line(context, ripple, strokes.thin, [[x - half, y], [x, y - 6], [x + half, y]]);
    }
    for (let grain = 0; grain < 200; grain++) disc(context, alpha(random() < 0.5 ? terrain.sail : colours.chrome, 0.16), random() * boardWidth, between(random, 1006, boardHeight), between(random, 1, 3.5));
    if (tufts.length) for (let blade = 0; blade < 44; blade++) tuft(context, pick(random, tufts), between(random, 40, 1900), between(random, 996, 1030), between(random, 0.8, 1.9));
};

const spireOf = ({ x, y, width, height }: Rectangle, out: number, seed: number, taper: number): Spot[] => {
    const random = seeded(seed);
    const top = y === 0;
    const end = top ? height : y;
    const steps = 6;
    const side = (way: number) =>
        Array.from({ length: steps + 1 }, (_, step): Spot => {
            const share = step / steps;
            const slim = 1 - taper * (1 - share) ** 2;
            return [x + width / 2 + way * (width / 2) * slim + way * (out + between(random, -3, 5)), end + (top ? -1 : 1) * (share * (top ? height + 40 : boardHeight + 40 - y) - out)];
        });
    return [...side(-1), ...side(1).reverse()];
};

const paintSpire = (context: Paint, solid: Rectangle, [dark, plain, light]: readonly [string, string, string], taper = 0) => {
    const { x, y, width, height } = solid;
    const seed = Math.round(x * 3 + y + height);
    const random = seeded(seed);
    shade(context, x + width / 2, y + height / 2, width * 0.9, Math.min(height, 700) * 0.58);
    shape(context, dark, spireOf(solid, 3, seed, taper), 26);
    shape(context, plain, spireOf({ ...solid, x: x + width * 0.05, width: width * 0.8 }, -3, seed, taper), 24);
    shape(context, light, spireOf({ ...solid, x: x + width * 0.12, width: width * 0.36 }, -10, seed, taper), 20);
    for (let pit = 0; pit < 14; pit++) disc(context, alpha(random() < 0.6 ? colours.chrome : terrain.cap, 0.12), x + between(random, 0.24, 0.8) * width, between(random, Math.max(y, 80) + 30, Math.min(y + height, 1000) - 20), between(random, 4, 11), between(random, 3, 8));
};

const paintCave = (context: Paint, den: Rectangle, inside: string, [dark, plain, light]: readonly [string, string, string]) => {
    const { x, y, width, height } = den;
    shade(context, x + width / 2, y + height / 2, width * 0.62, height * 1.5);
    block(context, inside, x + 4, y - 6, width - 8, height + 12, 26);
    const mass = (top: number, bottom: number, out: number): Spot[] => [[x - out, (top + bottom) / 2], [x - out * 0.4, top - out], [x + width * 0.3, top - out - 6], [x + width * 0.66, top - out + 2], [x + width + out * 0.4, top - out], [x + width + out, (top + bottom) / 2], [x + width + out * 0.4, bottom + out], [x + width * 0.5, bottom + out], [x - out * 0.4, bottom + out]];
    for (const [top, bottom] of [[y - tunnelWall, y], [y + height, boardHeight + 60]]) {
        shape(context, dark, mass(top, bottom, 2), 16);
        shape(context, plain, mass(top + 3, bottom - 8, -3), 14);
        block(context, light, x + 18, top + 6, width - 60, 9, 5);
    }
};

const coral = (context: Paint, colour: string, x: number, y: number, size: number, lean: number) => {
    const branch = (fromX: number, fromY: number, turn: number, reach: number, width: number) => {
        const to: Spot = [fromX + Math.cos(turn) * reach, fromY + Math.sin(turn) * reach];
        line(context, colour, width, [[fromX, fromY], to]);
        if (width > 4 * size) for (const side of [-0.62, 0, 0.58]) branch(...to, turn + side, reach * 0.76, width * 0.7);
    };
    branch(x, y, lean - Math.PI / 2, 26 * size, 11 * size);
};

const brain = (context: Paint, colour: string, x: number, y: number, size: number) => {
    disc(context, domed(context, colour, x, y, size), x, y, size, size * 0.8);
    for (let groove = -2; groove <= 2; groove++) {
        const high = size * 0.6 * Math.sqrt(1 - (groove / 3.1) ** 2);
        line(context, terrain.shadow, strokes.thin, [-1, -0.5, 0, 0.5, 1].map((down): Spot => [x + groove * size * 0.32 + (down % 1 ? 5 : -4), y + down * high]));
    }
};

const tubes = (context: Paint, colour: string, x: number, y: number, size: number, turn = 0) => {
    for (const [across, high] of [[-22, 52], [20, 62], [-2, 84], [38, 38]]) {
        context.save();
        context.translate(x + across * size, y);
        context.rotate(turn + across / 160);
        block(context, colour, -9 * size, -high * size, 18 * size, (high + 8) * size, 9 * size);
        disc(context, terrain.timber, 0, (9 - high) * size, 6 * size, 4.5 * size);
        context.restore();
    }
};

const shelf = (context: Paint, x: number, y: number, size: number) => {
    block(context, terrain.crag, x - 6 * size, y, 12 * size, 34 * size, 4);
    disc(context, terrain.lava, x, y, 52 * size, 13 * size);
    disc(context, alpha(terrain.sail, 0.3), x - 8 * size, y - 4 * size, 36 * size, 6 * size);
};

const anemone = (context: Paint, colour: string, x: number, y: number, size: number) => {
    for (let arm = 0; arm < 13; arm++) {
        const [turn, reach] = [(-arm * Math.PI) / 12, (arm % 2 ? 26 : 32) * size];
        const tip: Spot = [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach];
        line(context, colour, 6 * size, [[x, y], [(x + tip[0]) / 2, y + (tip[1] - y) * 0.7], tip]);
        disc(context, alpha(terrain.sail, 0.6), ...tip, 3.4 * size);
    }
    disc(context, terrain.crag, x, y + 3 * size, 18 * size, 9 * size);
};

const growth = (context: Paint, x: number, y: number, size: number, kind: number) => {
    const tone = [terrain.tile, terrain.bloom, terrain.thatch, terrain.lava, terrain.lichen][kind % 5];
    if (kind % 4 === 0) coral(context, tone, x, y + 4, size, 0.1);
    else if (kind % 4 === 1) brain(context, tone, x, y - 8 * size, 26 * size);
    else if (kind % 4 === 2) tubes(context, tone, x, y + 4, size * 0.8);
    else anemone(context, tone, x, y, size);
};

const paintWall = (context: Paint) => {
    const random = seeded(17);
    const cliff = (inward: number): Spot[] => [[-60, 40], [150 - inward, 30], [206 - inward, 150], [132 - inward, 262], [186 - inward, 380], [116 - inward, 500], [196 - inward, 640], [150 - inward, 742], [262 - inward, 850], [300 - inward, 960], [430 - inward, 1110], [-60, 1110]];
    for (const [inward, tone] of [[-26, terrain.shade], [0, terrain.cliff], [46, terrain.crag], [104, terrain.pack]] as const) pool(context, tone, cliff(inward));
    for (let pit = 0; pit < 70; pit++) disc(context, alpha(random() < 0.6 ? colours.chrome : terrain.capShade, 0.14), between(random, 0, 190), between(random, 90, 1060), between(random, 5, 22), between(random, 4, 12), random());
    for (const [x, y, wide] of [[150, 152, 60], [130, 392, 56], [140, 652, 64], [206, 868, 70]]) {
        disc(context, terrain.moss, x, y, wide, 15);
        disc(context, terrain.leaf, x - 8, y - 5, wide * 0.7, 8);
    }
    tubes(context, terrain.thatch, 124, 148, 1);
    brain(context, terrain.bloom, 186, 138, 26);
    coral(context, terrain.tile, 132, 386, 1.35, 0.3);
    anemone(context, terrain.lichen, 60, 470, 1.1);
    shelf(context, 150, 630, 1.1);
    coral(context, terrain.bloom, 76, 650, 1.2, -0.1);
    brain(context, terrain.lichen, 196, 848, 36);
    tubes(context, terrain.tile, 98, 872, 1.1, 0.06);
    coral(context, terrain.thatch, 284, 946, 1.1, 0.25);
    anemone(context, terrain.bloom, 50, 270, 0.9);
};

const paintBoat = (context: Paint, x: number, y: number) => {
    shadow(context, x, y + 34, 190);
    context.save();
    context.translate(x, y);
    context.rotate(-0.13);
    line(context, terrain.trunk, 9, [[-30, -34], [96, -104]]);
    disc(context, terrain.trunk, 112, -113, 24, 10, -0.5);
    shape(context, terrain.shade, [[-168, -62], [-120, -42], [0, -34], [124, -44], [186, -78], [150, -18], [-140, -14]], 18);
    for (const [seat, wide] of [[-80, 26], [26, 30]]) block(context, terrain.timber, seat, -38, wide, 18, 5);
    shape(context, terrain.timber, [[-176, -66], [-130, -30], [0, -18], [130, -28], [196, -84], [160, 24], [96, 46], [-96, 46], [-146, 22]], 22);
    shape(context, alpha(terrain.shade, 0.45), [[-150, 2], [0, 14], [172, -14], [160, 24], [96, 46], [-96, 46], [-146, 22]], 22);
    for (const down of [0, 20]) line(context, alpha(terrain.shade, 0.7), strokes.thin, [[-150 + down * 0.6, down - 14], [0, down - 2], [162 - down * 0.5, down - 24]]);
    shape(context, colours.chrome, [[-84, 2], [-52, -6], [-30, 8], [-42, 30], [-76, 28]], 8);
    for (const [spotX, spotY, wide] of [[90, 30, 34], [-132, 8, 20], [20, 40, 30], [-30, -20, 26], [150, -30, 22]]) disc(context, terrain.moss, spotX, spotY, wide, 8, -0.1);
    line(context, terrain.trunk, 8, [[180, -76], [186, -150], [150, -164]]);
    context.restore();
};

const lantern: Spot = [1434, 806];

const drawLantern = (context: Paint, now: number) => {
    const [x, y] = [lantern[0] + Math.sin(now / 1100) * 5, lantern[1]];
    drawGlow(context, x, y + 26, 150 + 14 * Math.sin(now / 420), colours.warning);
    line(context, terrain.timber, strokes.thin, [[lantern[0], y - 4], [x, y + 10]]);
    block(context, terrain.timber, x - 12, y + 8, 24, 8, 4);
    disc(context, domed(context, colours.warning, x, y + 27, 13), x, y + 27, 11, 14);
    block(context, terrain.timber, x - 13, y + 38, 26, 7, 3);
};

const stone = [terrain.shade, terrain.cliff, terrain.crag] as const;
const sandstone = ["#4a3a33", "#6d5346", "#836555"] as const;
const marble = ["#4c5558", "#6f7875", "#848b84"] as const;
const frost = ["#456a7e", "#648899", "#7f9eac"] as const;
const basalt = ["#23232e", "#3a3947", "#4c4a5b"] as const;
const concrete = ["#4b5350", "#6d7672", "#858d88"] as const;
const wood = ["#3f3226", terrain.timber, terrain.trunk] as const;

const waters: { [water: string]: Water } = {
    reef: {
        solids: (random) => laid(random, { floor: 2, top: 0, wide: [110, 150], high: [540, 720], kept: true }),
        visitor: "turtle",
        paint: (context) => {
            paintDepths(context, 71, { water: ["#4f9097", "#2f6c81", "#22536b", "#1b4259", "#16354a"], glow: terrain.cascade, peaks: terrain.water, floor: [terrain.ruin, terrain.sand], ripple: terrain.deep, tufts: [terrain.reed, terrain.moss, terrain.frond] });
            for (const [x, y, wide, high] of [[1690, 1010, 120, 66], [1830, 990, 130, 100], [1590, 1030, 70, 40], [560, 1030, 70, 36], [900, 1036, 54, 26]]) {
                disc(context, terrain.crag, x, y, wide, high);
                disc(context, terrain.pack, x - wide * 0.18, y - high * 0.22, wide * 0.7, high * 0.62);
                disc(context, terrain.moss, x - wide * 0.22, y - high * 0.64, wide * 0.5, high * 0.18);
            }
            coral(context, terrain.tile, 1612, 994, 1.2, -0.2);
            brain(context, terrain.lichen, 1716, 944, 30);
            tubes(context, terrain.bloom, 1880, 916, 1.1, -0.05);
            paintBoat(context, 1250, 966);
            paintWall(context);
        },
        solid: (context, solid, index) => {
            paintSpire(context, solid, stone);
            const { x, y, width } = solid;
            disc(context, terrain.moss, x + width / 2, y + 4, width * 0.56, 13);
            for (const [place, across] of [0.18, 0.52, 0.86].entries()) growth(context, x + across * width, y, 0.95, index * 2 + place);
            shelf(context, x + width * 0.94, y + 110, 0.7);
            anemone(context, terrain.bloom, x + width * 0.2, y + 190, 0.7);
        },
        tunnel: (context, den) => {
            paintCave(context, den, "#12202b", stone);
            for (const [place, across] of [0.08, 0.34, 0.62, 0.9].entries()) growth(context, den.x + across * den.width, den.y - tunnelWall, 0.8, place + 1);
        },
    },
    wreck: {
        solids: (random) => laid(random, { floor: 3, top: 0, wide: [40, 48], high: [360, 560] }),
        visitor: "ray",
        paint: (context) => {
            paintDepths(context, 19, { water: ["#4a8f88", "#2a6d74", "#1f5362", "#193f50", "#142f40"], glow: terrain.cascade, peaks: "#17323f", floor: [terrain.stone, terrain.ruin], ripple: terrain.deep, tufts: [terrain.reed, terrain.moss] });
            const ghost = alpha("#132834", 0.62);
            shape(context, ghost, [[980, 640], [1080, 700], [1500, 700], [1700, 600], [1760, 610], [1660, 900], [1560, 990], [1080, 990], [1000, 880]], 30);
            for (const [x, top] of [[1180, 250], [1430, 190]]) {
                line(context, ghost, 18, [[x, 700], [x + 10, top]]);
                for (const [down, half] of [[70, 90], [210, 120]]) line(context, ghost, 10, [[x - half, top + down + 12], [x + half, top + down - 8]]);
            }
            for (const [x, y] of [[150, 1000], [1730, 1010]]) {
                shadow(context, x, y + 22, 70);
                block(context, terrain.timber, x - 58, y - 34, 116, 58, 8);
                block(context, terrain.gold, x - 46, y - 48, 92, 20, 9);
                shape(context, terrain.trunk, [[x - 62, y - 44], [x - 50, y - 86], [x + 50, y - 86], [x + 62, y - 44]], 16);
                for (const band of [-40, 32]) block(context, terrain.gold, x + band, y - 84, 9, 106, 3);
                for (let coin = 0; coin < 9; coin++) disc(context, terrain.gold, x - 80 + coin * 21, y + 24 - (coin % 3) * 5, 8, 5);
            }
        },
        solid: (context, solid, index) => {
            const { x, y, width } = solid;
            paintSpire(context, solid, wood);
            const middle = x + width / 2;
            line(context, terrain.timber, 13, [[middle - 92, y + 96], [middle + 96, y + 84]]);
            shape(context, terrain.sail, [[middle - 80, y + 102], [middle + 82, y + 92], [middle + 70, y + 196], [middle + 42, y + 168], [middle + 18, y + 214], [middle - 20, y + 178], [middle - 56, y + 206]], 12);
            block(context, terrain.trunk, x - 16, y - 2, width + 32, 26, 8);
            for (let rail = 0; rail < 4; rail++) block(context, terrain.timber, x - 14 + (rail * (width + 22)) / 3, y - 22, 7, 24, 3);
            if (index % 2) shape(context, terrain.tile, [[middle, y - 70], [middle + 54, y - 58], [middle, y - 40]], 6);
            line(context, terrain.timber, 6, [[middle, y], [middle, y - 72]]);
        },
        tunnel: (context, den) => {
            paintCave(context, den, "#171d22", wood);
            const { x, y, width, height } = den;
            for (let rib = 0; rib < 5; rib++) line(context, alpha(terrain.trunk, 0.5), 10, [[x + 40 + rib * ((width - 80) / 4), y + 4], [x + 48 + rib * ((width - 80) / 4), y + height / 2], [x + 40 + rib * ((width - 80) / 4), y + height - 4]]);
            for (let port = 0; port < 4; port++) {
                const left = x + 50 + port * ((width - 100) / 3);
                disc(context, terrain.gold, left, y - 18, 13);
                disc(context, terrain.water, left, y - 18, 8);
            }
        },
    },
    canyon: {
        solids: (random) => laid(random, { floor: 2, top: 2, wide: [120, 170], high: [610, 760], low: [280, 400] }),
        visitor: "turtle",
        paint: (context) => {
            paintDepths(context, 5, { water: ["#58a09c", "#3a7f89", "#2b6574", "#234f5f", "#1d3d4c"], glow: "#9fc4b4", peaks: "#4c3f3d", floor: ["#62503f", "#7d6853"], ripple: terrain.deep, tufts: [terrain.crop, terrain.lichen] });
            const random = seeded(8);
            for (const side of [0, 1]) for (const [out, tone] of [[210, sandstone[0]], [170, sandstone[1]], [110, sandstone[2]]] as const) pool(context, tone, [[side * boardWidth + (side ? 60 : -60), -60], ...Array.from({ length: 13 }, (_, step): Spot => [side * boardWidth + (side ? -1 : 1) * (out + Math.sin(step * 1.7 + side) * 26 - (step < 3 ? 30 : 0)), step * 96 - 40]), [side * boardWidth + (side ? 60 : -60), 1140]]);
            for (let vein = 0; vein < 22; vein++) {
                const [side, y] = [vein % 2, between(random, 100, 1000)];
                line(context, alpha(sandstone[0], 0.5), 6, [[side * boardWidth + (side ? -1 : 1) * 8, y], [side * boardWidth + (side ? -1 : 1) * 80, y + between(random, -10, 10)], [side * boardWidth + (side ? -1 : 1) * 150, y + between(random, -8, 14)]]);
            }
        },
        solid: (context, solid) => {
            const { x, y, width, height } = solid;
            paintSpire(context, solid, sandstone, 0.1);
            const random = seeded(x + y);
            for (let band = Math.max(y, 70) + 46; band < Math.min(y + height, 1000) - 24; band += between(random, 44, 74)) line(context, alpha(random() < 0.5 ? sandstone[0] : "#a58a70", 0.6), between(random, 7, 14), [[x + width * 0.14, band], [x + width * 0.5, band + between(random, -8, 8)], [x + width * 0.84, band + between(random, -5, 5)]]);
            if (y) for (const across of [0.3, 0.66]) tuft(context, terrain.leaf, x + across * width, y + 6, 1.8);
        },
        tunnel: (context, den) => {
            paintCave(context, den, "#24171a", sandstone);
            for (const [across, tone] of [[0.2, terrain.macaw], [0.26, terrain.bloom], [0.74, terrain.macaw]] as const) shape(context, tone, [[den.x + across * den.width - 12, den.y + den.height], [den.x + across * den.width - 4, den.y + den.height - 34], [den.x + across * den.width + 12, den.y + den.height]], 4);
        },
    },
    ruins: {
        solids: (random) => laid(random, { floor: 3, top: 0, wide: [66, 78], high: [400, 700] }),
        visitor: "turtle",
        paint: (context) => {
            paintDepths(context, 44, { water: ["#5fa5a8", "#3f8794", "#306e80", "#26586b", "#1f4558"], glow: "#b7cfc0", peaks: "#2b4a57", floor: ["#77755f", "#94907a"], ripple: terrain.deep, tufts: [terrain.frond, terrain.leaf] });
            const ghost = alpha("#26495a", 0.8);
            shape(context, ghost, [[1180, 560], [1440, 440], [1700, 560]], 10);
            block(context, ghost, 1170, 560, 540, 40, 6);
            for (let column = 0; column < 6; column++) block(context, ghost, 1190 + column * 92, 600, 44, 300, 6);
            for (let step = 0; step < 3; step++) block(context, ghost, 1140 - step * 34, 900 + step * 34, 600 + step * 68, 36, 6);
            const [x, y] = [196, 900];
            shadow(context, x, y + 104, 120);
            shape(context, marble[0], [[x - 92, y + 110], [x - 96, y - 20], [x - 60, y - 104], [x + 20, y - 122], [x + 78, y - 80], [x + 92, y + 6], [x + 70, y + 110]], 34);
            shape(context, marble[1], [[x - 84, y + 100], [x - 86, y - 18], [x - 54, y - 94], [x + 14, y - 110], [x + 56, y - 76], [x + 66, y + 6], [x + 50, y + 100]], 30);
            for (const eye of [-34, 26]) {
                disc(context, marble[0], x + eye, y - 12, 18, 12);
                line(context, marble[0], 9, [[x + eye - 20, y - 36], [x + eye, y - 44], [x + eye + 20, y - 36]]);
            }
            shape(context, marble[2], [[x - 12, y - 14], [x + 4, y - 14], [x + 12, y + 34], [x - 20, y + 34]], 8);
            line(context, marble[0], 9, [[x - 30, y + 62], [x, y + 56], [x + 28, y + 64]]);
            for (const [left, top, wide] of [[x - 40, y - 108, 46], [x + 46, y - 72, 30]]) disc(context, terrain.moss, left, top, wide, 12);
        },
        solid: (context, solid, index) => {
            const { x, y, width } = solid;
            shade(context, x + width / 2, 760, width, 300);
            block(context, marble[0], x - 2, y + 20, width + 4, boardHeight - y, 6);
            for (let flute = 0; flute < 4; flute++) block(context, flute % 2 ? marble[1] : marble[2], x + 4 + (flute * (width - 8)) / 4, y + 24, (width - 12) / 4, boardHeight - y, 5);
            for (const [down, out, high] of [[0, 3, 18], [18, 0, 14]]) {
                block(context, marble[0], x - out, y + down, width + out * 2, high, 7);
                block(context, marble[2], x - out + 3, y + down + 2, width + out * 2 - 10, high * 0.5, 5);
            }
            for (let drum = y + 130; drum < 990; drum += 118) block(context, alpha(marble[0], 0.7), x, drum, width, 7, 3);
            disc(context, terrain.moss, x + width * 0.6, y + 4, width * 0.4, 10);
            line(context, terrain.frond, 7, [[x + width * 0.86, y + 8], [x + width * 1.02, y + 70], [x + width * 0.84, y + 130 + index * 14]]);
            if (index % 2) anemone(context, terrain.tile, x + width * 0.36, y - 2, 0.8);
        },
        tunnel: (context, den) => {
            paintCave(context, den, "#1c262c", marble);
            const { x, y, width, height } = den;
            for (const [top, high] of [[y - tunnelWall, tunnelWall], [y + height, 46]]) for (let joint = 1; joint < 6; joint++) line(context, alpha(marble[0], 0.8), 5, [[x + (joint * width) / 6, top + 5], [x + (joint * width) / 6 + 3, top + high - 5]]);
            for (const across of [0.16, 0.78]) disc(context, terrain.moss, x + across * width, y - tunnelWall + 4, 46, 11);
        },
    },
    ice: {
        solids: (random) => laid(random, { floor: 1, top: 3, wide: [140, 190], high: [700, 800], low: [330, 560] }),
        visitor: "penguin",
        paint: (context) => {
            paintDepths(context, 63, { water: ["#8fb9c6", "#5f95ac", "#447a96", "#32627f", "#274c66"], glow: terrain.cap, peaks: "#4d7c93", floor: ["#6d8f9f", "#93acb7"], ripple: "rgba(40, 70, 90, 0.18)", tufts: [], surface: "#ffffff" });
            shape(context, "#8fabb8", [[-60, -60], [1980, -60], [1980, 96], ...Array.from({ length: 24 }, (_, step): Spot => [1920 - step * 84, 98 + Math.sin(step * 1.9) * 13 + (step % 5 === 2 ? -30 : 0)]), [-60, 100]], 18);
            shape(context, "#b4c6cf", [[-60, -60], [1980, -60], [1980, 78], ...Array.from({ length: 24 }, (_, step): Spot => [1920 - step * 84, 80 + Math.sin(step * 1.9) * 10 + (step % 5 === 2 ? -30 : 0)]), [-60, 80]], 18);
            for (const [x, high, wide] of [[90, 250, 120], [230, 150, 80], [1780, 290, 130], [1650, 160, 84]]) {
                shape(context, frost[0], [[x - wide, 1060], [x - wide * 0.5, 1030 - high * 0.6], [x, 1020 - high], [x + wide * 0.4, 1030 - high * 0.5], [x + wide, 1060]], 12);
                shape(context, frost[2], [[x - wide * 0.8, 1056], [x - wide * 0.44, 1030 - high * 0.54], [x, 1030 - high], [x - wide * 0.06, 1050]], 10);
            }
        },
        solid: (context, solid) => {
            paintSpire(context, solid, frost, solid.y ? 0.12 : 0.34);
            const { x, y, width, height } = solid;
            for (const [across, down, reach] of [[0.36, 0.3, 46], [0.62, 0.52, 36], [0.44, 0.7, 26]]) line(context, alpha("#dfeaf0", 0.8), 6, [[x + across * width, Math.max(y, 90) + down * (Math.min(y + height, 1000) - Math.max(y, 90))], [x + across * width + 12, Math.max(y, 90) + down * (Math.min(y + height, 1000) - Math.max(y, 90)) + reach]]);
        },
        tunnel: (context, den) => {
            paintCave(context, den, "#22465c", frost);
            for (let icicle = 0; icicle < 7; icicle++) shape(context, "#93b1be", [[den.x + 34 + icicle * ((den.width - 80) / 6), den.y - 4], [den.x + 52 + icicle * ((den.width - 80) / 6), den.y - 4], [den.x + 43 + icicle * ((den.width - 80) / 6), den.y + 12 + (icicle % 3) * 8]], 4);
        },
    },
    vents: {
        solids: (random) => laid(random, { floor: 4, top: 0, wide: [70, 96], high: [520, 780] }),
        visitor: "ray",
        paint: (context) => {
            paintDepths(context, 27, { water: ["#4d6f92", "#3a5680", "#33456f", "#31365c", "#3a2c49"], glow: "#6f93b8", peaks: "#262743", floor: ["#33303f", "#4a4352"], ripple: "rgba(0, 0, 0, 0.2)", tufts: [terrain.bloom, terrain.slate] });
            for (const [x, wide] of [[200, 190], [760, 120], [1240, 150], [1760, 210]]) {
                drawGlow(context, x, 1060, wide * 1.8, terrain.lava);
                shape(context, terrain.lava, [[x - wide * 0.6, 1072], [x - wide * 0.2, 1050], [x + wide * 0.1, 1062], [x + wide * 0.6, 1046], [x + wide * 0.7, 1080], [x - wide * 0.5, 1090]], 10);
                line(context, terrain.gold, 6, [[x - wide * 0.4, 1072], [x, 1064], [x + wide * 0.5, 1060]]);
            }
            for (const [x, y, size] of [[70, 1004, 1.2], [150, 1016, 0.9], [1840, 1004, 1.2], [1660, 1014, 0.9]]) {
                for (const lean of [-12, 0, 13]) line(context, terrain.sail, 9 * size, [[x + lean, y], [x + lean * 1.8, y - 40 * size], [x + lean * 1.5, y - 72 * size]]);
                for (const lean of [-12, 0, 13]) disc(context, terrain.tile, x + lean * 1.5, y - 78 * size, 9 * size, 12 * size);
            }
        },
        solid: (context, solid) => {
            paintSpire(context, solid, basalt, 0.16);
            const { x, y, width } = solid;
            drawGlow(context, x + width / 2, y, width * 1.3, terrain.lava);
            disc(context, basalt[0], x + width / 2, y + 2, width * 0.42, 13);
            disc(context, terrain.lava, x + width / 2, y + 2, width * 0.32, 8);
            disc(context, terrain.gold, x + width / 2, y + 3, width * 0.18, 4);
            for (const [from, to] of [[0.3, 0.46], [0.62, 0.5]]) line(context, alpha(terrain.lava, 0.9), 5, [[x + from * width, y + 60], [x + to * width, y + 110], [x + from * width, y + 170]]);
        },
        tunnel: (context, den) => {
            paintCave(context, den, "#171320", basalt);
            drawGlow(context, den.x + den.width / 2, den.y + den.height, den.width * 0.42, terrain.lava);
            for (const across of [0.2, 0.52, 0.8]) line(context, terrain.lava, 5, [[den.x + across * den.width - 20, den.y - 30], [den.x + across * den.width, den.y - 20], [den.x + across * den.width + 22, den.y - 28]]);
        },
    },
    harbour: {
        solids: (random) => laid(random, { floor: 0, top: 4, wide: [46, 56], low: [430, 690] }),
        visitor: "ray",
        paint: (context) => {
            paintDepths(context, 90, { water: ["#5f9c86", "#40806f", "#316961", "#285352", "#213f43"], glow: "#8fb79c", peaks: "#25474a", floor: ["#5c5b48", "#78745a"], ripple: terrain.deep, tufts: [terrain.reed, terrain.frond, terrain.moss] });
            shape(context, alpha("#1d3a3e", 0.8), [[1160, -40], [1760, -40], [1716, 96], [1600, 150], [1310, 150], [1200, 92]], 40);
            line(context, alpha("#1d3a3e", 0.8), 14, [[1640, 140], [1660, 196]]);
            const [x, y] = [190, 980];
            shadow(context, x, y + 40, 150);
            shape(context, terrain.tile, [[x - 150, y + 22], [x - 146, y - 22], [x - 86, y - 34], [x - 46, y - 82], [x + 50, y - 84], [x + 92, y - 34], [x + 146, y - 22], [x + 150, y + 22]], 18);
            for (const [left, wide] of [[x - 64, 52], [x + 2, 60]]) shape(context, terrain.water, [[left - 10, y - 36], [left + 8, y - 70], [left + wide, y - 70], [left + wide + 8, y - 36]], 8);
            for (const wheel of [-88, 88]) {
                disc(context, terrain.shade, x + wheel, y + 24, 33);
                disc(context, terrain.drift, x + wheel, y + 24, 14);
            }
            for (const [left, wide] of [[-120, 40], [20, 60], [100, 34]]) disc(context, terrain.moss, x + left, y - 24, wide, 10);
            for (const [left, top] of [[1700, 1000], [1780, 1012], [1742, 972]]) {
                disc(context, terrain.shade, left, top, 42);
                disc(context, terrain.water, left, top, 19);
            }
        },
        solid: (context, solid, index) => {
            const { x, y, width, height } = solid;
            paintSpire(context, solid, wood);
            if (!index) {
                block(context, terrain.timber, -20, 60, boardWidth + 40, 30, 4);
                for (let plank = 0; plank < 34; plank++) block(context, plank % 2 ? terrain.trunk : terrain.plank, plank * 58 - 10, 36, 54, 34, 5);
            }
            for (let shell = 0; shell < 12; shell++) disc(context, shell % 3 ? terrain.sail : terrain.lichen, x + ((shell * 37) % width), y + height - 14 - ((shell * 53) % 130), 5);
            for (const down of [0.36, 0.42]) line(context, terrain.thatch, 9, [[x - 4, height * down], [x + width / 2, height * down + 7], [x + width + 4, height * down]]);
            if (index % 2) {
                disc(context, terrain.shade, x + width / 2, height * 0.62, width * 0.72, width * 0.86);
                disc(context, terrain.timber, x + width / 2, height * 0.62, width * 0.3, width * 0.42);
            }
        },
        tunnel: (context, den) => {
            paintCave(context, den, "#162224", concrete);
            const { x, y, width, height } = den;
            for (const side of [x - 4, x + width - 22]) {
                block(context, concrete[0], side, y - tunnelWall - 6, 26, tunnelWall + 10, 8);
                block(context, concrete[0], side, y + height - 4, 26, 70, 8);
            }
            for (const across of [0.3, 0.66]) disc(context, terrain.moss, x + across * width, y - tunnelWall + 3, 52, 11);
        },
    },
};

const paintWater = (context: Paint, { water, mirrored, solids, den }: BigFishView) => {
    drawMirrored(context, mirrored, () => waters[water].paint(context));
    waters[water].tunnel(context, den);
    for (const [index, solid] of solids.slice(2).entries()) waters[water].solid(context, solid, index);
    vignette(context, 0.4);
};

const weeds = [1692, 1758, 1806, 1862, 1906].map((x, index) => ({ x, high: 520 + ((index * 173) % 330), wide: 13 + (index % 3) * 3 }));

const drawKelp = (context: Paint, now: number) => {
    for (const { x, high, wide } of weeds) {
        const at = (share: number): Spot => [x + Math.sin(now / 1700 + x + share * 3) * 46 * share, 1050 - high * share];
        line(context, terrain.canopy, wide, [0, 0.2, 0.4, 0.6, 0.8, 1].map(at));
        context.fillStyle = terrain.frond;
        context.beginPath();
        for (let leaf = 1; leaf < 15; leaf++) {
            const [leafX, leafY] = at(leaf / 15);
            const side = leaf % 2 ? 1 : -1;
            context.moveTo(leafX, leafY);
            context.ellipse(leafX + side * 25, leafY - 10, 27, 8, side * (-0.45 + 0.12 * Math.sin(now / 800 + leaf)), side > 0 ? Math.PI : 0, side > 0 ? Math.PI * 3 : Math.PI * 2);
        }
        context.fill();
        line(context, alpha(terrain.leaf, alphas.soft), wide * 0.3, [0, 0.2, 0.4, 0.6, 0.8, 1].map(at));
    }
};

const drawVisitor = (context: Paint, kind: Water["visitor"], now: number) => {
    const along = (now / (kind === "penguin" ? 14 : 30)) % 3200;
    const [x, y, paddle] = [2300 - along, 300 + Math.sin(now / 2600) * 40 + (kind === "penguin" ? Math.sin(now / 900) * 60 : 0), Math.sin(now / (kind === "penguin" ? 240 : 620))];
    context.save();
    context.globalAlpha = 0.5;
    context.translate(x, y);
    context.rotate(Math.sin(now / 2600) * 0.1);
    if (kind === "turtle") {
        for (const [from, reach, swing] of [[-26, 52, paddle], [34, 34, -paddle]]) disc(context, terrain.shoal, from - 8, 16 + swing * 9, reach * 0.36, 9, -0.9 - swing * 0.5);
        disc(context, terrain.shoal, -58, -2, 16, 12);
        disc(context, terrain.water, 0, 0, 48, 25);
        disc(context, terrain.shoal, -6, -6, 34, 13);
    } else if (kind === "ray") {
        line(context, terrain.water, 5, [[40, 2], [96, 6 + paddle * 4], [140, paddle * 10]]);
        shape(context, terrain.water, [[-52, 0], [-10, -20], [34, -54 - paddle * 18], [48, 0], [30, 34 + paddle * 14], [-10, 16]], 16);
        shape(context, terrain.shoal, [[-40, -3], [-6, -14], [24, -34 - paddle * 12], [34, -2]], 10);
    } else {
        disc(context, terrain.water, 0, 0, 42, 19);
        disc(context, terrain.cap, -4, 6, 32, 10);
        disc(context, terrain.water, -42, -5, 16, 13);
        shape(context, terrain.lava, [[-56, -7], [-72, -2], [-56, 2]], 3);
        disc(context, terrain.water, 8, 4 + paddle * 10, 9, 22, 0.9);
        shape(context, terrain.lava, [[38, -4], [56, -12], [58, 8], [40, 6]], 4);
    }
    context.restore();
};

const drawSea = (context: Paint, view: BigFishView, now: number) => {
    if (drawDepths(context, view, now)) return;
    const { water, mirrored, solids } = view;
    drawLayer(context, "bigFish", JSON.stringify([water, mirrored, solids]), (layer) => paintWater(layer, view));
    for (let ray = 0; ray < 5; ray++) {
        const x = 460 + ray * 290 + Math.sin(now / 5600 + ray * 1.7) * 70;
        beam(context, terrain.cap, 0.14 + 0.05 * Math.sin(now / 2700 + ray * 2), [x, -60], [x - 330 + ray * 130, 1000], 50, 250);
    }
    drawMirrored(context, mirrored, () => {
        drawVisitor(context, waters[water].visitor, now);
        if (water === "reef") drawLantern(context, now);
        if (water === "reef" || water === "harbour") drawKelp(context, now);
    });
    if (water !== "vents") return;
    context.strokeStyle = alpha(terrain.cap, 0.5);
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (const { x, y, width } of solids.slice(2)) {
        for (let bubble = 0; bubble < 9; bubble++) {
            const rise = (now / 2600 + bubble / 9) % 1;
            const [left, top, size] = [x + width / 2 + Math.sin(now / 300 + bubble * 2) * (8 + rise * 22), y - 10 - rise * 260, 4 + rise * 9];
            context.moveTo(left + size, top);
            context.arc(left, top, size, 0, Math.PI * 2);
        }
    }
    context.stroke();
};

interface Stance extends Point {
    side: number;
    pitch: number;
    gone: number;
    size: number;
    weight: number;
    ateAt: number;
    at: number;
}

const stances = new Map<string, Stance>();
let stancesOf = 0;
const stanceOf = (key: string, spot: Point, weight: number, now: number): Stance => {
    const last = stances.get(key);
    if (!last || now < last.at || now - last.at > 500) {
        const fresh = { x: spot.x, y: spot.y, side: spot.x < boardWidth / 2 ? 1 : -1, pitch: 0, gone: 0, size: bodyOf(weight), weight, ateAt: -Infinity, at: now };
        stances.set(key, fresh);
        return fresh;
    }
    const [alongX, alongY] = [spot.x - last.x, spot.y - last.y];
    const moved = Math.hypot(alongX, alongY);
    const share = 1 - Math.exp((last.at - now) / 70);
    if (moved > 0.3) {
        if (Math.abs(alongX) > moved * 0.2) last.side = clamp(last.side + Math.sign(alongX) * share * 1.8, -1, 1);
        last.pitch += (Math.atan2(alongY, Math.abs(alongX) + moved * 0.6) - last.pitch) * share;
    } else last.pitch -= last.pitch * share;
    if (weight > last.weight) last.ateAt = now;
    return Object.assign(last, { x: spot.x, y: spot.y, gone: last.gone + moved + (now - last.at) * 0.06, size: last.size + (bodyOf(weight) - last.size) * share, weight, at: now });
};

const drawFish = (context: Paint, { x, y, side, pitch, gone, size: plain, ateAt }: Stance, now: number, tones: { body: string; fins: string; stripes?: string }) => {
    const chew = clamp((now - ateAt) / 220, 0, 1);
    const size = plain * (1 + 0.1 * Math.sin(chew * Math.PI));
    const facing = side < 0 ? -1 : 1;
    if (fishToy(context, x, y, { side, turn: pitch * facing, beat: gone / 26, size, chew }, tones)) return;
    const swing = Math.sin(gone / 26);
    context.save();
    context.translate(x, y);
    context.rotate(pitch * facing);
    context.save();
    context.scale(facing * Math.max(0.3, Math.abs(side)), 1);
    const at = (along: number, down: number): Spot => [along * size, down * size];
    shape(context, tones.fins, [at(-0.82, 0), at(-1.5, -0.66 + swing * 0.14), at(-1.78, -0.6 + swing * 0.2), at(-1.46, swing * 0.16), at(-1.78, 0.6 + swing * 0.2), at(-1.5, 0.66 + swing * 0.14)], size * 0.22);
    shape(context, tones.fins, [at(0.5, -0.66), at(0.1, -1.28), at(-0.44, -1.22), at(-0.72, -0.5)], size * 0.3);
    shape(context, tones.fins, [at(0.1, 0.7), at(-0.16, 1.22), at(-0.52, 1.14), at(-0.6, 0.5)], size * 0.24);
    context.restore();
    disc(context, domed(context, tones.body, 0, 0, size), 0, 0, size * 1.12, size * 0.88);
    context.scale(facing * Math.max(0.3, Math.abs(side)), 1);
    disc(context, alpha(terrain.sail, 0.24), ...at(0.1, 0.42), size * 0.78, size * 0.36);
    if (tones.stripes) for (const [along, high] of [[-0.62, 0.5], [-0.22, 0.68], [0.18, 0.7]]) line(context, tones.stripes, size * 0.14, [at(along, -high), at(along - 0.12, 0), at(along, high * 0.8)]);
    if (chew < 1) disc(context, terrain.shade, ...at(1.02, 0.18), size * 0.2 * Math.sin(chew * Math.PI), size * 0.26 * Math.sin(chew * Math.PI));
    else line(context, terrain.shade, strokes.thin, [at(1.06, 0.16), at(0.94, 0.26), at(0.82, 0.24)]);
    disc(context, "#ffffff", ...at(0.74, -0.2), size * 0.19);
    disc(context, colours.chrome, ...at(0.79, -0.19), size * 0.1);
    disc(context, "#ffffff", ...at(0.76, -0.24), size * 0.04);
    context.restore();
};

const eaten = new Map<string, number>();
const puffs: (Point & { at: number })[] = [];
const puffFor = 420;

const watchFry = (view: BigFishView, now: number) => {
    for (const [id, shoal] of Object.entries(view.shoals)) {
        const before = eaten.get(id) ?? shoal.left;
        for (const index of leftOf({ ...shoal, left: before & ~shoal.left })) puffs.push({ ...fryAt(shoal, index, now), at: now });
        eaten.set(id, shoal.left);
    }
    for (const id of eaten.keys()) if (!view.shoals[id]) eaten.delete(id);
    while (puffs.length && Math.abs(now - puffs[0].at) >= puffFor) puffs.shift();
};

const drawFry = (context: Paint, view: BigFishView, now: number) => {
    const shown = Object.values(view.shoals).flatMap((shoal) => {
        const size = Math.min(ease((now - shoal.at) / fry.rise), ease((shoal.until + fry.rise - now) / fry.rise));
        if (size <= 0) return [];
        const side = Math.sign(shoal.toX - shoal.x) || 1;
        return leftOf(shoal).map((index) => ({ ...fryAt(shoal, index, now), side, size: size * (0.95 + (index % 3) * 0.12), beat: Math.sin(now / 70 + index * 2), risen: size >= 1, seen: 0.45 + 0.55 * clamp((size - 0.97) / 0.03, 0, 1), gold: shoal.gold === true }));
    });
    const batch = (colour: string, strength: number, trace: (each: (typeof shown)[number]) => void, gold?: boolean) => {
        for (const risen of [false, true]) {
            context.fillStyle = alpha(colour, risen ? strength : strength * 0.4);
            context.beginPath();
            for (const each of shown) if (each.risen === risen && (gold === undefined || each.gold === gold)) trace(each);
            context.fill();
        }
    };
    const oval = (x: number, y: number, wide: number, high: number, turn = 0) => {
        context.moveTo(x + Math.cos(turn) * wide, y + Math.sin(turn) * wide);
        context.ellipse(x, y, wide, high, turn, 0, Math.PI * 2);
    };
    for (const { x, y, gold } of shown) if (gold) drawGlow(context, x, y, 30, colours.warning);
    if (frySwim(context, shown, now)) return;
    batch(colours.chrome, 0.12, ({ x, y, size }) => oval(x, y, 18 * size, 13 * size));
    for (const [gold, tail, body] of [[false, terrain.lava, "#ffb45e"], [true, "#d99a1f", "#ffd84a"]] as const) {
        const big = gold ? 1.3 : 1;
        batch(tail, 1, ({ x, y, side, size, beat }) => {
            for (const lobe of [-1, 1]) oval(x - side * 16 * size * big, y + (lobe * 4 + beat * 1.5) * size, 7 * size * big, 3.6 * size * big, side * lobe * -0.6);
        }, gold);
        batch(body, 1, ({ x, y, size }) => oval(x, y, 13 * size * big, 8 * size * big), gold);
    }
    batch("#ffe3b0", 0.9, ({ x, y, size }) => oval(x - 2 * size, y - 3 * size, 8 * size, 3 * size));
    batch(colours.chrome, 1, ({ x, y, side, size }) => oval(x + side * 8 * size, y - 1.5 * size, 1.8 * size, 1.8 * size));
};

const drawPuffs = (context: Paint, now: number) => {
    for (const { x, y, at } of puffs) {
        const share = clamp((now - at) / puffFor, 0, 1);
        context.globalAlpha = 1 - share ** 2;
        for (let bubble = 0; bubble < 5; bubble++) {
            const [turn, reach] = [bubble * 1.26 + x, 8 + ease(share) * 18];
            bubbleAt(context, x + Math.cos(turn) * reach, y + Math.sin(turn) * reach - share * 16, 0.3 + (bubble % 3) * 0.13);
        }
    }
    context.globalAlpha = 1;
};

const sharkBody: Spot[] = [[128, 2], [96, -22], [30, -36], [-50, -24], [-112, -6], [-112, 8], [-40, 26], [40, 32], [100, 20]];
const drawShark = (context: Paint, hunter: Crossing, now: number) => {
    const warned = now - hunter.at + shark.warn;
    if (warned < 0) return;
    const to = { x: hunter.toX, y: hunter.toY };
    const way = wayFrom(hunter, to);
    const turn = Math.atan2(way.y, way.x);
    const left = way.x < 0;
    const at = ({ x, y }: Point, paint: () => void) => {
        context.save();
        context.translate(x, y);
        context.rotate(turn);
        if (left) context.scale(1, -1);
        paint();
        context.restore();
    };
    context.globalAlpha = Math.min(ease(warned / fadeFor), ease((hunter.until - now) / fadeFor));
    line(context, colours.dangerTonal, shark.half * 2, [[hunter.x, hunter.y], [to.x, to.y]]);
    for (const side of [-shark.half, shark.half]) line(context, alpha(colours.danger, alphas.faded), strokes.thin, [[hunter.x - way.y * side, hunter.y + way.x * side], [to.x - way.y * side, to.y + way.x * side]]);
    const swing = Math.sin(now / 90) * 12;
    const tail: Spot[] = [[-96, 0], [-150, -50 + swing], [-166, -44 + swing], [-138, swing * 0.8], [-160, 34 + swing], [-146, 40 + swing]];
    const fins: Spot[][] = [[[22, -30], [-14, -78], [-32, -76], [-30, -26]], [[34, 22], [4, 66], [-16, 66], [-8, 24]]];
    if (now < hunter.at) {
        const share = warned / shark.warn;
        const pose = Math.round(swing / 3) * 3;
        context.globalAlpha *= alphas.soft * Math.min(1, (1 - share) * 4);
        at({ x: hunter.x + (to.x - hunter.x) * share, y: hunter.y + (to.y - hunter.y) * share }, () => drawStill(context, `shadow shark ${pose}`, [-16, 0, 340, 200], (still) => {
            still.filter = "blur(4px)";
            still.translate(16, 0);
            for (const part of [tail.map(([x, y]): Spot => [x, x < -100 ? y - swing + pose : y]), ...fins, sharkBody]) shape(still, colours.chrome, part, 12);
        }));
    } else if (!sharkToy(context, alongOf(hunter, now), turn, left, now)) {
        at(alongOf(hunter, now), () => {
            for (const part of [tail, ...fins]) shape(context, terrain.slate, part, 12);
            shape(context, terrain.drift, sharkBody, 30);
            shape(context, alpha(terrain.cap, 0.35), [[100, -14], [30, -30], [-50, -19], [-90, -8], [-40, -12], [40, -18]], 14);
            shape(context, terrain.cap, [[118, 8], [60, 8], [-40, 6], [-100, 4], [-40, 24], [40, 30], [98, 19]], 14);
            for (const gill of [34, 44, 54]) line(context, terrain.slate, strokes.thin, [[gill, -12], [gill - 5, 0], [gill, 10]]);
            shape(context, colours.chrome, [[112, 10], [70, 8], [78, 22], [100, 20]], 6);
            for (const tooth of [78, 88, 98]) shape(context, "#ffffff", [[tooth - 5, 9], [tooth + 5, 9.5], [tooth, 17]], 2);
            disc(context, "#ffffff", 84, -10, 7);
            disc(context, colours.chrome, 86, -9, 4);
            line(context, terrain.slate, strokes.ring, [[74, -20], [94, -14]]);
        });
    }
    context.globalAlpha = 1;
};

const drawWhale = (context: Paint, crossing: Crossing, now: number) => {
    if (now < crossing.at) return;
    const { x, y } = alongOf(crossing, now);
    const way = crossing.toX > crossing.x ? 1 : -1;
    const beat = Math.sin(now / 420);
    for (let streak = 0; streak < 12; streak++) {
        const [pass, down] = [(now / 900 + streak * 0.37) % 1, ((streak * 0.618) % 1) * 2 - 1];
        const left = x + way * (whale.reach - pass * whale.reach * 2.4);
        context.globalAlpha = Math.sin(pass * Math.PI);
        for (let bubble = 0; bubble < 4; bubble++) bubbleAt(context, left - way * bubble * 40, y + down * whale.half + beat * 5 + Math.sin(bubble * 2.2 + streak) * 9, 0.62 - bubble * 0.12);
    }
    context.globalAlpha = 1;
    const tip = Math.atan2(crossing.toY - crossing.y, Math.abs(crossing.toX - crossing.x)) + beat * 0.012;
    if (whaleToy(context, x, y, way, tip, now)) return;
    context.save();
    context.translate(x, y);
    context.scale(way, 1);
    context.rotate(tip);
    disc(context, "rgba(10, 34, 54, 0.16)", -20, 12, 320, 128);
    shape(context, "#35566f", [[-210, -10], [-300, -20 + beat * 12], [-380, -78 + beat * 34], [-352, -8 + beat * 24], [-382, 50 + beat * 34], [-296, 30 + beat * 12], [-206, 34]], 24);
    shape(context, "#4b7794", [[-236, -18], [-120, -92], [60, -118], [220, -84], [300, -18], [288, 40], [180, 92], [20, 100], [-140, 62], [-236, 26]], 70);
    shape(context, "#dfe9ec", [[296, 16], [280, 46], [176, 92], [20, 100], [-110, 70], [40, 60], [180, 36]], 34);
    for (let fold = 0; fold < 5; fold++) line(context, alpha("#8fa9b6", 0.8), strokes.ring, [[250 - fold * 10, 42 + fold * 9], [140 - fold * 10, 66 + fold * 7], [10 - fold * 10, 74 + fold * 5]]);
    line(context, "#2d4a60", strokes.bold, [[298, 14], [230, 26], [176, 16]]);
    disc(context, "#ffffff", 172, -10, 13);
    disc(context, colours.chrome, 175, -9, 8);
    disc(context, "#ffffff", 172, -13, 3);
    shape(context, "#35566f", [[60, 66], [96, 62], [40, 128 + beat * 20], [-34, 158 + beat * 26], [-8, 110 + beat * 10]], 22);
    for (const [left, top, size] of [[-60, -50, 15], [-20, -78, 10], [40, -70, 12], [-110, -30, 10]]) disc(context, alpha("#8fb3c6", 0.6), left, top, size, size * 0.7);
    context.restore();
};

const drawJelly = (context: Paint, each: Jelly, now: number) => {
    const { x, y } = jellyAt(each, now);
    if (now < each.at || y < -90 || y > boardHeight + 60) return;
    const beat = Math.sin(now / 300 + each.x);
    const [wide, high] = [jelly.radius * (1.06 + beat * 0.1), jelly.radius * (1 - beat * 0.12)];
    drawGlow(context, x, y, 66, colours.danger);
    if (jellyToy(context, x, y, beat, now)) return;
    for (let arm = -3; arm <= 3; arm++) line(context, alpha(arm % 2 ? "#ffb3d9" : "#e07ac0", 0.85), 4, [0, 1, 2, 3].map((part): Spot => [x + arm * 8 + Math.sin(now / 260 + part + arm) * part * 3.4, y + high * 0.3 + part * 17]));
    shape(context, "#d95fb0", [[x - wide, y + high * 0.42], [x - wide * 0.94, y - high * 0.3], [x - wide * 0.5, y - high], [x + wide * 0.5, y - high], [x + wide * 0.94, y - high * 0.3], [x + wide, y + high * 0.42], [x + wide * 0.4, y + high * 0.24], [x, y + high * 0.46], [x - wide * 0.4, y + high * 0.24]], 16);
    disc(context, alpha("#ffd3ea", 0.7), x - wide * 0.24, y - high * 0.42, wide * 0.44, high * 0.28, -0.3);
    for (const side of [-1, 1]) {
        disc(context, "#ffffff", x + side * 10, y - 2, 6);
        disc(context, colours.chrome, x + side * 10 + 1, y - 1, 3.4);
    }
};

const drawFlakes = (context: Paint, scattered: Feast, now: number) => {
    const shown = everyFlake.filter((index) => (scattered.left >> index) & 1).map((index) => flakeAt(scattered, index, now)).filter(({ y, at }) => now > at && y < boardHeight - 40);
    if (crumbToy(context, shown)) return;
    for (const [tone, size, lift] of [["rgba(0, 0, 0, 0.14)", 13, 3], ["#c98d45", 10.5, 0], ["#f4cf8d", 7, -2]] as const) {
        context.fillStyle = tone;
        context.beginPath();
        for (const { x, y } of shown) {
            context.moveTo(x + size, y + lift);
            context.ellipse(x, y + lift, size, size * 0.78, x, 0, Math.PI * 2);
        }
        context.fill();
    }
};

const drawPuffer = (context: Paint, { x, y, at }: Puffer, now: number) => {
    const share = (now - at + puffer.swells) / puffer.swells;
    if (share < 0) return;
    if (share >= 1) {
        const gone = (now - at) / puffer.shows;
        if (gone >= 1) return;
        const [far, way] = [puffer.reach * ease(gone * 1.5), x < boardWidth / 2 ? 1 : -1];
        const wave = context.createRadialGradient(x, y, far * 0.4, x, y, far);
        for (const [stop, strength] of [[0, 0], [0.75, 0.3], [0.94, 0.62], [1, 0]]) wave.addColorStop(stop, alpha(terrain.cap, strength * (1 - gone)));
        context.fillStyle = wave;
        context.fillRect(x - far, y - far, far * 2, far * 2);
        for (let bubble = 0; bubble < 34; bubble++) {
            const [turn, share] = [bubble * 2.4, ease(gone * (1 + (bubble % 5) * 0.12))];
            const reach = puffer.reach * (0.24 + 0.68 * ((bubble * 0.7549) % 1)) * share;
            context.globalAlpha = 1 - gone ** 2;
            bubbleAt(context, x + Math.cos(turn) * reach, y + Math.sin(turn) * reach - gone * gone * 50, (0.5 + (bubble % 4) * 0.28) * (0.5 + 0.5 * share));
        }
        context.globalAlpha = clamp((1 - gone) * 4, 0, 1);
        pufferToy(context, x + way * 640 * gone, y - Math.sin(gone * Math.PI) * 150, 92 - 58 * ease(gone * 3), now, way * gone * Math.PI * 2);
        context.globalAlpha = 1;
        return;
    }
    context.globalAlpha = Math.min(1, share * 5);
    drawZone(context, x, y, puffer.reach, colours.danger, colours.dangerTonal, strokes.ring);
    ring(context, colours.danger, strokes.thin, x, y, puffer.reach * (1 - share));
    context.globalAlpha = 1;
    const size = 30 + 62 * ease(share) + Math.sin(now / 60) * share * 3;
    if (pufferToy(context, x, y, size, now)) return;
    for (let spike = 0; spike < 16; spike++) {
        const turn = (spike * Math.PI) / 8;
        line(context, "#b98a2e", 6, [[x + Math.cos(turn) * size * 0.9, y + Math.sin(turn) * size * 0.9], [x + Math.cos(turn) * size * 1.24, y + Math.sin(turn) * size * 1.24]]);
    }
    shape(context, "#d9a53c", [[x - size * 0.8, y - 6], [x - size * 1.4, y - size * 0.36], [x - size * 1.34, y + size * 0.36], [x - size * 0.8, y + 8]], 10);
    disc(context, domed(context, "#f0c256", x, y, size), x, y, size);
    disc(context, "#fbeecb", x, y + size * 0.4, size * 0.72, size * 0.5);
    for (const side of [0.12, 0.66]) {
        disc(context, "#ffffff", x + side * size, y - size * 0.26, size * 0.2);
        disc(context, colours.chrome, x + side * size + 2, y - size * 0.24, size * 0.11);
    }
    disc(context, terrain.shade, x + size * 0.4, y + size * 0.16, size * 0.13, size * (0.07 + share * 0.08));
};

const breamTones = { body: terrain.bloom, fins: terrain.tile, stripes: alpha(terrain.sail, 0.55) };
const tonesOf = (slot: number) => ({ body: `color-mix(in srgb, ${lookOf(slot).colour} 64%, ${terrain.snow})`, fins: lookOf(slot).colour });

const drawFishes = (context: Paint, view: BigFishView, { now, positions, you }: DrawPage) => {
    guestsAhead(context, Object.keys(view.weights).map((slot) => tonesOf(Number(slot))), breamTones);
    if (stancesOf !== view.endsAt) for (const kept of [stances, eaten]) kept.clear();
    stancesOf = view.endsAt;
    const own = you === undefined ? undefined : view.weights[you];
    const ringAt = ({ x, y, size }: Stance, colour: string) => ring(context, colour, strokes.ring, x, y, size + gap);
    if (view.whale) drawWhale(context, view.whale, now);
    watchFry(view, now);
    drawFry(context, view, now);
    const stays = view.happening ? ease((view.happening.at + happenings[view.happening.kind].lasts - now) / fadeFor) : 1;
    context.globalAlpha = stays;
    if (view.feast) drawFlakes(context, view.feast, now);
    context.globalAlpha = 1;
    drawPuffs(context, now);
    for (const [id, fish] of Object.entries(view.breams)) {
        if (now < fish.at) continue;
        const stance = stanceOf(`bream ${id}`, breamAt(fish, now), fish.weight, now);
        drawFish(context, stance, now, breamTones);
        if (own !== undefined && own > fish.weight) ringAt(stance, colours.good);
    }
    const swimmers = Object.entries(positions ?? {}).flatMap(([key, spot]) => (spot ? [{ slot: Number(key), spot, weight: view.weights[Number(key)] ?? startWeight }] : []));
    for (const { slot, spot, weight } of swimmers.sort((one, other) => Number(one.slot === you) - Number(other.slot === you) || other.weight - one.weight)) {
        const stance = stanceOf(`player ${slot}`, spot, weight, now);
        drawFish(context, stance, now, tonesOf(slot));
        drawShield(context, slot, (view.struck[slot] ?? -Infinity) + view.safeFor, now, spot.x, spot.y, stance.size + ringGap);
        if (own === undefined || slot === you || isSafe(view, slot, now)) continue;
        if (bites(view, you!, slot, now)) ringAt(stance, colours.good);
        else if (bites(view, slot, you!, now)) ringAt(stance, colours.danger);
    }
    context.globalAlpha = stays;
    for (const each of view.jellies) drawJelly(context, each, now);
    context.globalAlpha = 1;
    if (view.puffer) drawPuffer(context, view.puffer, now);
    for (const hunter of Object.values(view.sharks)) drawShark(context, hunter, now);
    for (const { by, victim, worth, lost, x, y, at } of view.bites) {
        drawBurst(context, x, y, 70 + lost * 3, by === null ? colours.danger : lookOf(by).colour, (now - at) / popFor);
        if (by !== null && worth > 0) drawPop(context, `+${worth}`, x, y - 44, now - at, lookOf(by).colour);
        if (victim !== null && victim === you) drawPop(context, `-${lost}`, x, y + 44, now - at, colours.danger);
    }
    if (view.happening) drawSoon(context, happenings[view.happening.kind].says, view.happening.at + toldAhead - now, toldAhead, helps(view.happening.kind) ? colours.tonal : undefined);
};

const thought = (view: BigFishView, { slot, now, at, positions, luck }: BotPage) => {
    const own = view.weights[slot] ?? startWeight;
    const solids = solidsFor(view, slot);
    const to = (target: Point) => wayRound(at, target, solids, []);
    const rivals = Object.entries(positions).flatMap(([key, spot]) => (spot && Number(key) !== slot ? [{ key: Number(key), x: spot.x, y: spot.y, weight: view.weights[Number(key)] ?? startWeight }] : [])).sort((one, other) => apart(one, at) - apart(other, at));
    const away = (from: Point, reach: number) => {
        const turn = Math.atan2(at.y - from.y, at.x - from.x);
        const open = [0, 0.7, -0.7, 1.4, -1.4, 2, -2].map((aside) => ({ x: at.x + Math.cos(turn + aside) * reach, y: at.y + Math.sin(turn + aside) * reach })).find((spot) => spot.x > 60 && spot.x < boardWidth - 60 && spot.y > 140 && spot.y < boardHeight - 140 && !touchesAny(spot, runnerRadius, solids));
        return open ?? { x: boardWidth / 2, y: boardHeight / 2 };
    };
    for (const hunter of Object.values(view.sharks)) {
        if (now <= hunter.at - shark.warn + 350 + luck(`shark ${hunter.at}`) * 900 || luck(`asleep ${hunter.at}`) >= 0.75) continue;
        const on = nearestOn(hunter, { x: hunter.toX, y: hunter.toY }, at);
        if (apart(on, at) < shark.half + bodyOf(own) + 30) return away(on, 220);
    }
    if (view.puffer && now < view.puffer.at && now > view.puffer.at - puffer.swells + 500 + luck(`puffer ${view.puffer.at}`) * 1500 && apart(view.puffer, at) < puffer.reach + 40) return to(away(view.puffer, 260));
    const beat = Math.floor(now / 700);
    const sting = view.jellies.map((each) => jellyAt(each, now + 300)).find((each) => apart(each, at) < jelly.radius + bodyOf(own) + 34);
    if (sting && own > startWeight && luck(`sting ${beat}`) < 0.7) return away(sting, 160);
    const danger = rivals.find((rival) => bites(view, rival.key, slot, now) && apart(rival, at) < 210 + bodyOf(rival.weight) && luck(`blind ${rival.key} ${beat}`) < 0.75);
    if (danger) {
        const { x, y, width, height } = view.den;
        const hole = { x: x + width / 2, y: y + height / 2 };
        if (own <= slim && apart(hole, at) < 420 && luck(`hide ${beat >> 2}`) < 0.6) return to(Math.abs(at.y - hole.y) < height / 2 ? hole : { x: at.x < hole.x ? x - 40 : x + width + 40, y: hole.y });
        return { ...to(away(danger, 260)), dash: apart(danger, at) < 170 && luck(`flee ${beat}`) < 0.4 };
    }
    const prey = rivals.find((rival) => bites(view, slot, rival.key, now) && apart(rival, at) < 330 && luck(`hunt ${rival.key} ${Math.floor(now / 1600)}`) < 0.55);
    if (prey) return { ...to(prey), dash: apart(prey, at) < 240 && luck(`lunge ${beat}`) < 0.5 };
    const meals = [
        ...Object.entries(view.breams).flatMap(([id, fish]) => (own > fish.weight && now > fish.at + 500 + luck(`bream ${id}`) * 800 ? [{ ...breamAt(fish, now + 150), worth: 420 }] : [])),
        ...Object.entries(view.shoals).flatMap(([id, shoal]) => {
            if (now < shoal.at + 300 + luck(`shoal ${id}`) * 700 || now > shoal.until) return [];
            const left = leftOf(shoal);
            const spots = apart(alongOf(shoal, now), at) < 300 ? left.map((index) => fryAt(shoal, index, now + 80)) : [alongOf(shoal, now)];
            return [{ ...spots.reduce((best, spot) => (apart(spot, at) < apart(best, at) ? spot : best)), worth: left.length * (shoal.gold ? 90 : 40) + luck(`taste ${id}`) * 260 }];
        }),
        ...(view.feast ? everyFlake.filter((index) => (view.feast!.left >> index) & 1).map((index) => ({ ...flakeAt(view.feast!, index, now + 100), worth: 300 + luck(`flake ${index}`) * 120 })).filter((flake) => now > flake.at + 400 && flake.y < 880) : []),
    ].filter((meal) => Math.abs(meal.x - boardWidth / 2) < boardWidth / 2 - 30);
    const best = meals.reduce<(typeof meals)[number] | null>((most, meal) => (!most || meal.worth - apart(meal, at) > most.worth - apart(most, at) ? meal : most), null);
    return to(best ?? { x: 300 + luck(`x ${beat >> 1}`) * 1320, y: 260 + luck(`y ${beat >> 1}`) * 460 });
};

export default {
    id: "bigFish",
    title: "Big Fish",
    rules: ["Eat to grow the heaviest", "Green rings are food", "Red rings eat you"],
    blurb: "Eat and grow without being eaten",
    track: "jungle",
    mouse: "run",
    air: "bubbles",
    noticeTop: belowCue,
    level: true,
    luckySpots: ({ solids, den }) => {
        const spots: Point[] = [];
        for (let x = 160; x <= boardWidth - 160; x += 80) for (let y = 220; y <= 860; y += 80) if (!touchesAny({ x, y }, 80, [...solids, den])) spots.push({ x, y });
        return spots;
    },

    start: (slots, random, goAt): BigFishGame => {
        const water = pick(random, Object.keys(waters));
        const { solids, den } = waters[water].solids(random);
        return {
            random,
            slots,
            goAt,
            endsAt: goAt + length,
            water,
            mirrored: random() < 0.5,
            solids,
            den,
            denned: [],
            safeFor: safeWith(slots.length),
            starts: spotsRound(shuffle(random, slots), { x: boardWidth / 2, y: 500 }, 760, 310, [...solids, den], 56),
            nextId: 0,
            shoals: {},
            shoalAt: goAt,
            breams: {},
            breamAt: goAt + 1500,
            sharks: {},
            sharkAt: goAt + shark.first,
            deck: shuffle(random, Object.keys(happenings) as Happening[]).slice(0, happensFrom.length),
            happening: null,
            happensAt: goAt + happensFrom[0],
            whale: null,
            trailAt: 0,
            dragAt: 0,
            jellies: [],
            feast: null,
            puffer: null,
            weights: Object.fromEntries(slots.map((slot) => [slot, startWeight])),
            crumbs: zeros(slots),
            struck: {},
            bitAt: {},
            bites: [],
            bitten: zeros(slots),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        const here = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        const seenAt = now - mostBehind(lags, here, levelMost);
        const mouth = { ...game.den, x: game.den.x - denMouth, width: game.den.width + denMouth * 2 };
        game.denned = here.filter((slot) => within(mouth, positions[slot]!) && (game.denned.includes(slot) || game.weights[slot] <= slim));
        if (!game.nextId) for (let shoal = 0; shoal < 2 + here.length / 3; shoal++) game.shoals[game.nextId++] = released(game, positions, now + lead);
        stock(game, here, positions, now, effects);
        dragAlong(game, here, positions, now, effects);
        const able = here.filter((slot) => now >= (game.struck[slot] ?? -Infinity) + stunFor);
        for (const [id, shoal] of Object.entries(game.shoals)) {
            for (const index of seenAt >= shoal.at + fry.rise && seenAt < shoal.until ? leftOf(shoal) : []) {
                const slot = closestOf(game, able, positions, fryAt(shoal, index, seenAt), fry.radius);
                if (slot === null) continue;
                shoal.left -= 2 ** index;
                feed(game, slot, shoal.gold ? fry.gold : fry.worth);
                effects.push({ kind: "sound", name: shoal.gold ? "gem" : "coin", slot });
            }
            if (!shoal.left || now >= shoal.until + fry.rise) delete game.shoals[id];
        }
        for (const index of game.feast ? everyFlake : []) {
            if (!game.feast || !((game.feast.left >> index) & 1)) continue;
            const { at, ...spot } = flakeAt(game.feast, index, seenAt);
            const slot = seenAt < at || spot.y > boardHeight - 40 ? null : closestOf(game, able, positions, spot, feast.radius);
            if (slot === null) continue;
            game.feast.left -= 2 ** index;
            feed(game, slot, fry.worth);
            effects.push({ kind: "sound", name: "coin", slot });
        }
        for (const [id, fish] of Object.entries(game.breams)) {
            const spot = breamAt(fish, seenAt);
            const slot = seenAt < fish.at ? null : closestOf(game, able.filter((each) => game.weights[each] > fish.weight), positions, spot, bodyOf(fish.weight) * 0.7);
            if (slot !== null) {
                effects.push({ kind: "sound", name: "gem", slot });
                game.bites.push({ by: slot, victim: null, worth: feed(game, slot, bream.worth), lost: 0, x: Math.round(spot.x), y: Math.round(spot.y), at: Math.round(now) });
            }
            if (slot !== null || now >= fish.until) delete game.breams[id];
        }
        for (const by of [...able].sort((one, other) => game.weights[other] - game.weights[one])) {
            for (const victim of here) {
                const [one, other] = [positions[by]!, positions[victim]!];
                if (victim !== by && bites(game, by, victim, now) && apart(one, other) < (bodyOf(game.weights[by]) + bodyOf(game.weights[victim])) * 0.9) hurt(game, victim, by, other, wayFrom(one, apart(one, other) ? other : { x: one.x + 1, y: one.y }), now, effects);
            }
        }
        strikeAll(game, here, positions, seenAt, now, effects);
        game.bites = game.bites.filter((bite) => now < bite.at + popFor);
    },

    view: ({ endsAt, water, mirrored, solids, den, denned, safeFor, starts, shoals, breams, sharks, happening, whale, jellies, feast, puffer, weights, struck, bitAt, bites }) => ({ endsAt, water, mirrored, solids, den, denned, safeFor, starts, shoals, breams, sharks, happening, whale, jellies, feast, puffer, weights, struck, bitAt, bites }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.struck[slot] ?? -Infinity) + stunFor).map((slot) => [slot, { stunned: true }])),

    control: (view, slot): Control => ({ mode: "run", faceless: true, at: view.starts[slot], speed: speedOf(view.weights[slot] ?? startWeight), walls: solidsFor(view, slot) }),

    bot: (view, page) => thought(view, page),

    draw: (context, view, page) => {
        drawSea(context, view, page.now);
        drawFishes(context, view, page);
    },

    scoreOf: (view, slot) => `${view.weights[slot] ?? startWeight} kg`,

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.weights[slot] ?? 0 })),

    resultOf: (game, slot) => `${game.weights[slot] ?? 0} kg`,

    award: (game) => ({
        title: "Food Chain",
        lines: ["There is always a bigger fish", "Table manners are for small fry"],
        lowest: false,
        entries: game.slots.filter((slot) => game.bitten[slot] > 0).map((slot) => ({ slot, value: game.bitten[slot], text: countText(game.bitten[slot], "Bite") })),
    }),
} satisfies MiniGame<BigFishGame, BigFishView>;

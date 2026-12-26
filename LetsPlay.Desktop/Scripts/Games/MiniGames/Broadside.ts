import type { BotMove, BotPage, BySlot, Control, DrawPage, Effect, Lags, MiniGame, MiniGameState, Pillar, Point, Position, Positions, Random, SomeSlots, Wall } from "../Contract.ts";
import { angleBetween, apart, clamp, fenceOf, nearestOn, roomiest } from "../Geometry.ts";
import { behindHost } from "../Lag.ts";
import { drawMarker, lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { lead, zeros } from "../Rounds.ts";
import { runnerDrawn, runnerRadius, touchesAny } from "../Runner.ts";
import { aloft, block, bush, disc, flood, glint, house, jungleTree, line, oak, type Paint, palm, pine, pool, ring, rocks, shade, shadow, shape, smoke, type Spot, tuft, vignette } from "../Scenery.ts";
import { alpha, belowCue, boardHeight, boardWidth, colours, countText, domed, drawGlow, drawLayer, drawPop, drawShield, drawSoon, drawZone, ease, fadeFor, glideOf, hudHeight, popFor, strokes, terrain, toldAhead } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { hasToys } from "../Toy/Toys.ts";
import { drawBang, drawCoast, drawEddy, drawFogBank, drawHull, drawIronBall, drawMuzzle, drawSeaGull, drawShipSmoke, drawSurf, drawTentacle, planked } from "../Toy/Places/Broadside.ts";
import { drawSplash } from "../Toy/Splash.ts";
import { drawProp } from "../TreasureTrail/Props.ts";

interface Volley extends Point {
    slot: number;
    way: number;
    at: number;
    ends: number[];
}

interface Fired extends Volley {
    seen: SomeSlots;
    hit: number[];
}

interface Afloat extends Point {
    born: number;
}

interface Crate extends Afloat {
    mends: boolean;
}

interface Hit extends Point {
    by: number;
    at: number;
    points: number;
}

interface Wreck extends Point {
    slot: number;
    way: number;
    at: number;
}

export type Peril = "whirl" | "fort" | "fog" | "reef" | "barrels" | "kraken";

interface Blast extends Point {
    kind: "ball" | "arm" | "powder";
    at: number;
    from?: Point;
}

interface Aimed extends Blast {
    judged: number[];
}

interface Bank extends Pillar {
    turn: number;
}

interface Course extends Point {
    way: number;
}

interface Ship extends Course {
    slot: number;
}

export interface BroadsideGame extends MiniGameState {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };
    headings: BySlot;
    coast: string;
    perils: { kind: Peril; from: number }[];
    told: number;
    whirl: Point;
    isles: Pillar[];
    open: Point[];
    banks: Bank[];
    barrels: { [id: string]: Afloat };
    barrelAt: number;
    blasts: Aimed[];
    blastAt: number;
    pullAt: number;
    courses: { [slot: number]: Course };
    signalled: { [slot: number]: boolean | undefined };
    pauses: { [pair: string]: number | undefined };
    nextId: number;
    volleys: { [id: string]: Fired };
    crates: { [id: string]: Crate };
    crateAt: number;
    touched: { [id: string]: { slot: number; at: number } | undefined };
    planks: BySlot;
    backAt: SomeSlots;
    landed: { [slot: number]: boolean | undefined };
    wrecks: Wreck[];
    hits: Hit[];
    points: BySlot;
    sunk: BySlot;
}

interface BroadsideView extends Pick<BroadsideGame, "endsAt" | "starts" | "headings" | "coast" | "perils" | "whirl" | "isles" | "banks" | "barrels" | "crates" | "planks" | "backAt" | "wrecks" | "hits" | "points"> {
    volleys: { [id: string]: Volley };
    blasts: Blast[];
}

export const length = 70000;
export const sailSpeed = 300;
export const turnRate = 2.2;
export const fireEvery = 1600;
export const planksFull = 3;
export const sinkPoints = 2;
export const sinkFor = 1500;
export const safeFor = 2000;

export const flight = { speed: 640, most: 320 };
const ballRadius = 8;
export const guns = [-28, 0, 28];
export const hull = { half: 28, radius: 22 };

export const crateFirst = 5000;
export const crateEvery = 6000;
export const cratePoints = 2;
const crateReach = 50;
const mendShare = 0.4;
const cratesMost = 3;

export const judgeWindow = 100;
const splashFor = 450;
const flightFor = (flight.most / flight.speed) * 1000;
const bumpReach = 58;
const bumpSpeed = 420;
const bumpPause = 250;
const spotTries = 8;

export const reef = 36;
export const room = { isles: 150, edges: 150, starts: 60, reef: 110 };
export const bay = { left: 44, right: boardWidth - 44, top: hudHeight + 40, bottom: boardHeight - hudHeight - 36 };

export const perils: { [kind in Peril]: string } = { whirl: "Whirlpool", fort: "The Fort Fires", fog: "Fog", reef: "A Long Reef", barrels: "Powder Barrels", kraken: "Kraken" };

export const eddy = { radius: 215, pull: 190, spin: 150, every: 100 };
export const powder = { radius: 22, reach: 118, count: 7, every: 1500 };
export const blast = { reach: 62, warn: 1300, shows: 900, fort: 2300, range: 700, kraken: 4600, arms: 3 };
const rockRadius = 28;
const reefStep = 96;
const isRock = ({ radius }: Pillar) => radius <= rockRadius;

const activeAt = (view: Pick<BroadsideGame, "perils">, kind: Peril, now: number): boolean => view.perils.some((peril) => peril.kind === kind && now >= peril.from);

export const bankAt = ({ x, y, radius, turn }: Bank, now: number): Pillar => ({ x: x + Math.sin(now / 7000 + turn) * 300, y: y + Math.cos(now / 5600 + turn * 2) * 110, radius });

const inFog = (view: Pick<BroadsideGame, "perils" | "banks">, spot: Point, now: number): boolean => activeAt(view, "fog", now) && view.banks.some((bank) => apart(bankAt(bank, now), spot) < bank.radius);

const fence = fenceOf(bay.top, bay.bottom, bay.left, bay.right);

export const wallsOf = (isles: readonly Pillar[]): Wall[] => [...fence, ...isles.map((isle) => ({ ...isle, radius: isle.radius + reef }))];

const ahead = ({ x, y }: Point, way: number, reach: number): Point => ({ x: x + Math.cos(way) * reach, y: y + Math.sin(way) * reach });

const runOf = (spot: Point, way: number, walls: readonly Wall[], most: number): number => {
    let reach = 0;
    while (reach < most && !touchesAny(ahead(spot, way, reach + 30), 30, walls)) reach += 30;
    return reach;
};

const freestFrom = (spot: Point, isles: readonly Pillar[]): number => {
    const walls = wallsOf(isles);
    const ways = Array.from({ length: 12 }, (_, turn) => (turn * Math.PI) / 6);
    const reaches = ways.map((way) => runOf(spot, way, walls, 600));
    return Math.round(ways[reaches.indexOf(Math.max(...reaches))] * 1000) / 1000;
};

const layReef = (random: Random, starts: readonly Point[]): Pillar[] => {
    const [down, phase] = [random() < 0.5, random() * Math.PI * 2];
    const [middle, lean, swing] = down ? [between(random, 820, 1100), between(random, -0.16, 0.16), between(random, 50, 100)] : [random() < 0.5 ? 350 : 735, between(random, -0.04, 0.04), between(random, 20, 46)];
    const [from, to] = down ? [bay.top - 10, bay.bottom + 10] : [bay.left - 10, bay.right + 10];
    const steps = Math.round((to - from) / reefStep);
    const gaps = down ? [whole(random, 1, 2), whole(random, steps - 4, steps - 3)] : [whole(random, 2, 4), whole(random, 8, 10), whole(random, steps - 5, steps - 4)];
    return Array.from({ length: steps + 1 }, (_, step) => {
        const along = from + (step * (to - from)) / steps;
        const aside = (along - (from + to) / 2) * lean + Math.sin((step / steps) * Math.PI * 2 + phase) * swing;
        return { step, x: Math.round(down ? middle + aside : along), y: Math.round(down ? along : middle + aside), radius: rockRadius };
    })
        .filter(({ step, ...rock }) => !gaps.some((gap) => step === gap || step === gap + 1) && starts.every((start) => apart(rock, start) >= rockRadius + reef + room.starts))
        .map(({ step, ...rock }) => rock);
};

const layIsles = (random: Random, starts: readonly Point[], rocks: readonly Pillar[], whirl: Point | null): Pillar[] => {
    const [least, full] = whirl || rocks.length ? [3, 4] : [5, 7];
    const most = whole(random, least, full);
    let isles: Pillar[] = [];
    for (let tries = 0; isles.length < Math.max(1, least - tries / 20); tries++) {
        isles = [];
        for (let attempt = 0; isles.length < most && attempt < 300; attempt++) {
            const radius = isles.length ? whole(random, 42, 74) : 84;
            const clear = radius + reef + room.edges;
            const isle = { x: whole(random, bay.left + clear, bay.right - clear), y: whole(random, bay.top + clear, bay.bottom - clear), radius };
            if (isles.every((other) => apart(isle, other) >= radius + other.radius + reef * 2 + room.isles) && starts.every((start) => apart(isle, start) >= radius + reef + room.starts) && rocks.every((rock) => apart(isle, rock) >= radius + rockRadius + reef * 2 + room.reef) && (!whirl || apart(isle, whirl) >= radius + reef + eddy.radius)) isles.push(isle);
        }
    }
    return [...isles, ...rocks];
};

export const volleyFrom = (slot: number, spot: Point, way: number, isles: readonly Pillar[], at: number): Volley => {
    const volley = { slot, x: Math.round(spot.x), y: Math.round(spot.y), way: Math.round(way * 1000) / 1000, at: Math.round(at) };
    const ends = [...guns, ...guns].map((_, ball) => {
        let gone = 0;
        while (gone < flight.most && !touchesAny(ballAt(volley, ball, gone), 0, isles)) gone += 8;
        return gone;
    });
    return { ...volley, ends };
};

export const ballAt = ({ x, y, way }: Pick<Volley, "x" | "y" | "way">, ball: number, gone: number): Point => {
    const side = ball < guns.length ? -1 : 1;
    return ahead(ahead({ x, y }, way, guns[ball % guns.length]), way + (side * Math.PI) / 2, hull.radius + gone);
};

const goneAt = (volley: Volley, now: number): number => clamp(((now - volley.at) / 1000) * flight.speed, 0, flight.most);

const strikes = (from: Point, to: Point, ship: Course): boolean => [-hull.half, 0, hull.half].some((along) => apart(nearestOn(from, to, ahead(ship, ship.way, along)), ahead(ship, ship.way, along)) < hull.radius + ballRadius);

const courseAfter = (course: Course, { x, y }: Point): Course => (apart(course, { x, y }) < 12 ? course : { x, y, way: apart(course, { x, y }) > 150 ? course.way : Math.atan2(y - course.y, x - course.x) });

export const isBack = (backAt: number | undefined, now: number): boolean => now >= (backAt ?? -Infinity);
const isSafe = (backAt: number | undefined, now: number): boolean => now < (backAt ?? -Infinity) + safeFor;

const afloat = (game: BroadsideGame, slot: number, now: number) => isBack(game.backAt[slot], now) && !isSafe(game.backAt[slot], now);

const strike = (game: BroadsideGame, by: number | null, { slot: victim, ...ship }: Ship, spot: Point, now: number, effects: Effect[]) => {
    game.planks[victim] -= 1;
    const sinks = game.planks[victim] <= 0;
    if (by !== null && by !== victim) {
        const points = sinks ? 1 + sinkPoints : 1;
        game.points[by] = (game.points[by] ?? 0) + points;
        game.hits.push({ by, x: Math.round(spot.x), y: Math.round(spot.y), at: Math.round(now), points });
        effects.push({ kind: "sound", name: "hit", slot: by });
    }
    effects.push({ kind: "sound", name: sinks ? "crash" : "bump", slot: victim });
    if (!sinks) return;
    if (by !== null && by !== victim) game.sunk[by] = (game.sunk[by] ?? 0) + 1;
    game.backAt[victim] = Math.round(now) + sinkFor;
    game.landed[victim] = false;
    game.wrecks.push({ slot: victim, x: Math.round(ship.x), y: Math.round(ship.y), way: Math.round(ship.way * 1000) / 1000, at: Math.round(now) });
    effects.push({ kind: "sound", name: "splash" });
};

const fly = (game: BroadsideGame, volley: Fired, fleet: readonly Ship[], lags: Lags, now: number, effects: Effect[]) => {
    for (const ship of fleet) {
        const { slot } = ship;
        const [from, to] = [volley.seen[slot] ?? volley.at, now - behindHost(lags, slot, judgeWindow)];
        if (slot === volley.slot || to <= from || from >= volley.at + flightFor) continue;
        volley.seen[slot] = to;
        for (const [ball, end] of volley.ends.entries()) {
            const [before, after] = [goneAt(volley, from), Math.min(end, goneAt(volley, to))];
            if (before >= end || !strikes(ballAt(volley, ball, before), ballAt(volley, ball, after), ship)) continue;
            volley.ends[ball] = Math.round(after);
            if (volley.hit.includes(slot) || !afloat(game, slot, now)) continue;
            volley.hit.push(slot);
            strike(game, volley.slot, ship, ballAt(volley, ball, after), now, effects);
        }
    }
};

const blowUp = (game: BroadsideGame, id: string, by: number | null, fleet: readonly Ship[], now: number, effects: Effect[]) => {
    const barrel = game.barrels[id];
    delete game.barrels[id];
    game.blasts.push({ kind: "powder", x: barrel.x, y: barrel.y, at: Math.round(now), judged: game.slots });
    effects.push({ kind: "sound", name: "boom" });
    for (const ship of fleet) if (apart(ship, barrel) < powder.reach && afloat(game, ship.slot, now)) strike(game, by, ship, ship, now, effects);
};

const floatBarrels = (game: BroadsideGame, fleet: readonly Ship[], now: number, effects: Effect[]) => {
    if (!activeAt(game, "barrels", now)) return;
    while (now >= game.barrelAt) {
        const floating = Object.values(game.barrels);
        if (floating.length < powder.count) game.barrels[game.nextId++] = { ...roomiest(spotTries, [...fleet, ...floating, ...Object.values(game.crates)], () => pick(game.random, game.open)), born: Math.round(now) + lead };
        game.barrelAt += floating.length < powder.count - 2 ? powder.every / 5 : powder.every;
    }
    for (const [id, barrel] of Object.entries(game.barrels)) {
        if (now < barrel.born) continue;
        const shot = Object.values(game.volleys).find((volley) => {
            const [before, after] = [now < volley.at + judgeWindow + 40 ? 0 : goneAt(volley, now - 40), goneAt(volley, now)];
            return volley.ends.some((end, ball) => before < end && apart(nearestOn(ballAt(volley, ball, before), ballAt(volley, ball, Math.min(end, after)), barrel), barrel) < powder.radius + ballRadius);
        });
        if (shot) blowUp(game, id, shot.slot, fleet, now, effects);
        else if (fleet.some((ship) => afloat(game, ship.slot, now) && [-hull.half, 0, hull.half].some((along) => apart(ahead(ship, ship.way, along), barrel) < hull.radius + powder.radius))) blowUp(game, id, null, fleet, now, effects);
    }
};

const aimBlasts = (game: BroadsideGame, fleet: readonly Ship[], lags: Lags, now: number, effects: Effect[]) => {
    const { random } = game;
    const [fires, rises] = [activeAt(game, "fort", now), activeAt(game, "kraken", now)];
    while ((fires || rises) && now >= game.blastAt && now + lead + blast.warn < game.endsAt) {
        const at = Math.round(now) + lead + blast.warn;
        const [fort] = game.isles;
        const afloats = shuffle(random, fleet.filter((ship) => afloat(game, ship.slot, now) && (rises || apart(ship, fort) < blast.range)));
        const near = fires ? afloats.sort((one, other) => apart(one, fort) - apart(other, fort)).slice(0, 1) : afloats.slice(0, blast.arms);
        for (const ship of near) {
            const spot = ahead(ship, ship.way + between(random, -0.35, 0.35), sailSpeed * (blast.warn / 1000) * between(random, 0.7, 1.05));
            const clear = { x: Math.round(clamp(spot.x, bay.left + 40, bay.right - 40)), y: Math.round(clamp(spot.y, bay.top + 40, bay.bottom - 40)) };
            if (game.blasts.every((other) => apart(other, clear) > blast.reach * 2) && !touchesAny(clear, 30, game.isles)) game.blasts.push({ kind: fires ? "ball" : "arm", ...clear, at, judged: [], ...(fires && { from: { x: fort.x, y: fort.y - 40 } }) });
        }
        if (near.length) effects.push({ kind: "sound", name: fires ? "shot" : "signal", at: at - blast.warn }, { kind: "sound", name: "splash", at });
        game.blastAt += fires && rises ? 2300 : fires ? blast.fort : blast.kraken;
    }
    for (const aimed of game.blasts) {
        for (const ship of fleet) {
            if (aimed.judged.includes(ship.slot) || now - behindHost(lags, ship.slot, judgeWindow) < aimed.at) continue;
            aimed.judged.push(ship.slot);
            const on = [-hull.half, 0, hull.half].some((along) => apart(ahead(ship, ship.way, along), aimed) < blast.reach);
            if (on && now < aimed.at + 250 && afloat(game, ship.slot, now)) strike(game, null, ship, ship, now, effects);
        }
    }
    game.blasts = game.blasts.filter((aimed) => now < aimed.at + blast.shows);
};

const swirl = (game: BroadsideGame, fleet: readonly Ship[], now: number, effects: Effect[]) => {
    if (!activeAt(game, "whirl", now) || now < game.pullAt) return;
    game.pullAt = now + eddy.every;
    for (const ship of fleet) {
        const off = apart(ship, game.whirl);
        if (off > eddy.radius || off < 1 || Object.entries(game.pauses).some(([pair, until]) => pair.split(":").includes(String(ship.slot)) && now < (until ?? 0))) continue;
        const [inX, inY] = [(game.whirl.x - ship.x) / off, (game.whirl.y - ship.y) / off];
        const strength = 0.35 + 0.65 * (1 - off / eddy.radius);
        const pull = eddy.pull * Math.min(1, off / 60);
        effects.push({ kind: "push", slot: ship.slot, x: Math.round((inX * pull + inY * eddy.spin) * strength), y: Math.round((inY * pull - inX * eddy.spin) * strength) });
    }
};

const nudge = (game: BroadsideGame, fleet: readonly Ship[], now: number, effects: Effect[]) => {
    for (const [index, one] of fleet.entries()) {
        for (const other of fleet.slice(index + 1)) {
            const pair = `${one.slot}:${other.slot}`;
            const off = apart(one, other);
            if (off >= bumpReach || now < (game.pauses[pair] ?? 0)) continue;
            game.pauses[pair] = now + bumpPause;
            const [pushX, pushY] = off > 0 ? [((other.x - one.x) / off) * bumpSpeed, ((other.y - one.y) / off) * bumpSpeed] : [bumpSpeed, 0];
            effects.push({ kind: "push", slot: other.slot, x: pushX, y: pushY }, { kind: "push", slot: one.slot, x: -pushX, y: -pushY });
        }
    }
};

const bringBack = (game: BroadsideGame, fleet: readonly Ship[], now: number, effects: Effect[]) => {
    for (const slot of game.slots) {
        const backAt = game.backAt[slot];
        if (backAt === undefined || game.landed[slot] || now < backAt - lead) continue;
        const spot = roomiest(spotTries, fleet, () => pick(game.random, game.open));
        const way = freestFrom(spot, game.isles);
        game.landed[slot] = true;
        game.planks[slot] = planksFull;
        game.headings[slot] = way;
        game.courses[slot] = { ...spot, way };
        effects.push({ kind: "snap", slot, ...spot });
    }
};

const fetchCrates = (game: BroadsideGame, fleet: readonly Ship[], lags: Lags, now: number, effects: Effect[]) => {
    if (now >= game.crateAt) {
        game.crateAt += crateEvery;
        if (Object.keys(game.crates).length < cratesMost && now + lead < game.endsAt) {
            const deep = activeAt(game, "whirl", now) && Object.values(game.crates).every((other) => apart(other, game.whirl) > crateReach);
            const crate = { ...(deep ? game.whirl : roomiest(spotTries, [...fleet, ...Object.values(game.crates), ...Object.values(game.barrels)], () => pick(game.random, game.open))), born: Math.round(now) + lead, mends: fleet.some(({ slot }) => game.planks[slot] < planksFull) && game.random() < mendShare };
            game.crates[game.nextId++] = crate;
            effects.push({ kind: "sound", name: "signal", at: crate.born });
        }
    }
    for (const [id, crate] of Object.entries(game.crates)) {
        for (const ship of fleet) {
            const at = now - behindHost(lags, ship.slot, judgeWindow);
            if (at >= crate.born && apart(ship, crate) < crateReach && at < (game.touched[id]?.at ?? Infinity)) game.touched[id] = { slot: ship.slot, at };
        }
        const first = game.touched[id];
        if (!first || now < first.at + judgeWindow) continue;
        game.points[first.slot] = (game.points[first.slot] ?? 0) + cratePoints;
        game.hits.push({ by: first.slot, x: crate.x, y: crate.y, at: Math.round(now), points: cratePoints });
        effects.push({ kind: "sound", name: crate.mends ? "heal" : "gem", slot: first.slot });
        if (crate.mends) game.planks[first.slot] = planksFull;
        delete game.crates[id];
        delete game.touched[id];
    }
};

const coastOf = (seed: number, x: number, y: number, radius: number): Spot[] => {
    const random = seeded(seed);
    return Array.from({ length: 14 }, (_, corner): Spot => {
        const [turn, reach] = [(corner * Math.PI) / 7, radius * between(random, 1.0, 1.09)];
        return [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach];
    });
};

const paintFort = (context: Paint, x: number, y: number) => {
    shadow(context, x, y + 4, 62);
    const wall = (left: number, top: number, width: number, height: number) => {
        block(context, terrain.slab, left, top, width, height, 6);
        block(context, terrain.shadow, left, top + height * 0.55, width, height * 0.45, 6);
        for (let tooth = 0; tooth * 17 < width - 8; tooth++) block(context, terrain.slab, left + tooth * 17, top - 9, 11, 14, 3);
    };
    wall(x - 46, y - 58, 92, 34);
    wall(x - 58, y - 78, 28, 80);
    wall(x + 30, y - 78, 28, 80);
    wall(x - 34, y - 26, 68, 30);
    block(context, terrain.timber, x - 10, y - 18, 20, 22, [10, 10, 2, 2]);
    for (const side of [-44, 44]) {
        block(context, colours.chrome, x + side - 4, y - 46, 8, 13, 4);
        line(context, terrain.timber, 3.5, [[x + side, y - 80], [x + side, y - 112]]);
        shape(context, terrain.tile, [[x + side, y - 112], [x + side + 24, y - 105], [x + side, y - 96]], 5);
    }
    for (const moss of [-40, 8, 38]) disc(context, terrain.moss, x + moss, y - 4, 12, 4);
};

const paintJetty = (context: Paint, { x, y, radius }: Pillar) => {
    const out = radius + reef - 4;
    for (const post of [0.7, 0.98]) for (const side of [-13, 13]) disc(context, terrain.timber, x - out * post, y + 14 + side, 5);
    block(context, terrain.trunk, x - out, y + 2, out * 0.62, 24, 4);
    for (let plank = 0; plank * 11 < out * 0.6; plank++) line(context, terrain.timber, 2, [[x - out + 6 + plank * 11, y + 4], [x - out + 6 + plank * 11, y + 24]]);
    house(context, x + 10, y + 12, 1.05, terrain.plank, terrain.thatch);
};

interface Coast {
    sea: string;
    glow: string;
    bed: readonly string[];
    rim: string;
    sand: string;
    grass: readonly [string, string];
    stone: readonly [string, string];
    tree: (context: Paint, random: Random, x: number, y: number, size: number) => void;
}

const coasts: { [coast: string]: Coast } = {
    palms: {
        sea: "#24656f",
        glow: terrain.cascade,
        bed: [terrain.pine, terrain.canopy, terrain.tile],
        rim: terrain.trunk,
        sand: terrain.sand,
        grass: [terrain.meadow, terrain.leaf],
        stone: [terrain.crag, terrain.rock],
        tree: (context, random, x, y, size) => {
            const kind = random();
            if (kind < 0.7) palm(context, x, y, size);
            else if (kind < 0.88) bush(context, random, x, y, size);
            else oak(context, x, y, size * 0.9);
        },
    },
    fjord: {
        sea: "#25566f",
        glow: "#5c8dac",
        bed: [terrain.shade, terrain.slate],
        rim: terrain.shade,
        sand: "#80868b",
        grass: ["#5d7f68", "#a3afba"],
        stone: [terrain.cliff, terrain.drift],
        tree: (context, _, x, y, size) => pine(context, x, y, size, true),
    },
    jungle: {
        sea: "#235a56",
        glow: "#4d8f86",
        bed: [terrain.jungle, terrain.reed, terrain.bloom],
        rim: terrain.timber,
        sand: "#7d7550",
        grass: [terrain.canopy, terrain.crown],
        stone: [terrain.stone, terrain.lichen],
        tree: (context, _, x, y, size) => jungleTree(context, x, y, size * 1.15),
    },
    desert: {
        sea: "#2b5d7c",
        glow: "#5f93aa",
        bed: [terrain.tile, terrain.lava],
        rim: "#6f4632",
        sand: "#a3714c",
        grass: ["#a98c52", "#b89d63"],
        stone: ["#6f4632", "#94603f"],
        tree: (context, random, x, y, size) => {
            if (random() < 0.45) return rocks(context, x, y, size * 1.5, "#6f4632", "#94603f");
            shadow(context, x, y, 10 * size);
            for (const [side, low, high] of [[-11, 14, 30], [11, 20, 36]]) line(context, terrain.frond, 8 * size, [[x, y - low * size], [x + side * size, y - low * size], [x + side * size, y - high * size]]);
            line(context, terrain.leaf, 11 * size, [[x, y - 2], [x, y - 46 * size]]);
            disc(context, terrain.bloom, x, y - 50 * size, 4 * size);
        },
    },
};

const paintRock = (context: Paint, { x, y, radius }: Pillar, { stone: [dark, light] }: Coast) => {
    const random = seeded(x * 3 + y);
    for (const [out, strength] of [[reef + 6, 0.16], [reef - 12, 0.24], [10, 0.5]]) pool(context, alpha("#8a9aa0", strength), coastOf(x + y, x, y, radius + out));
    for (const [across, down, share] of [[-0.62, 0.36, 0.6], [0.66, 0.3, 0.56], [0, -0.1, 1]]) {
        const [left, top, size] = [x + across * radius, y + down * radius, radius * share * between(random, 0.94, 1.1)];
        disc(context, dark, left, top, size, size * 0.92);
        disc(context, light, left - size * 0.16, top - size * 0.24, size * 0.68, size * 0.56);
    }
};

const paintIsle = (context: Paint, isle: Pillar, kind: number, coast: Coast) => {
    const { x, y, radius } = isle;
    const random = seeded(x * 7 + y);
    const seed = x + y;
    for (const [out, tone, strength] of [[reef + 14, coast.glow, 0.28], [reef - 4, coast.glow, 0.42], [17, terrain.foam, 1]] as const) pool(context, strength < 1 ? alpha(tone, strength) : tone, coastOf(seed, x, y, radius + out));
    pool(context, coast.rim, coastOf(seed, x, y, radius));
    pool(context, coast.sand, coastOf(seed, x, y - 2, radius * 0.94));
    for (let grain = 0; grain < 26; grain++) {
        const [turn, far] = [random() * Math.PI * 2, radius * between(random, 0.72, 0.9)];
        disc(context, alpha(random() < 0.5 ? terrain.sail : terrain.timber, 0.4), x + Math.cos(turn) * far, y + Math.sin(turn) * far, 2);
    }
    pool(context, coast.grass[0], coastOf(seed + 9, x, y - 3, radius * 0.62));
    pool(context, coast.grass[1], coastOf(seed + 4, x - 3, y - 7, radius * 0.46));
    if (kind === 0) return paintFort(context, x, y + 24);
    const back = (across: number, down: number): [number, number] => [x + across * radius, y + down * radius];
    if (kind === 1) paintJetty(context, isle);
    else if (random() < 0.5) rocks(context, ...back(0.3, 0.5), 1.1, ...coast.stone);
    else coast.tree(context, random, ...back(0.34, 0.46), 0.9);
    for (const [across, down, size] of shuffle(random, [[-0.42, -0.1, 1.35], [0.46, -0.16, 1.2], [0.06, -0.34, 1.5], [-0.16, 0.34, 1.1]] as const).slice(0, kind === 1 ? 1 : 3).sort((one, other) => one[1] - other[1])) coast.tree(context, random, ...back(across, kind === 1 ? -0.4 : down), size);
};

const shoreAt = (along: number, wave: number) => Math.sin(along / 130 + wave) * 11 + Math.sin(along / 57 + wave * 2) * 5;

const rim = (deep: number): Spot[] => {
    const spots: Spot[] = [];
    for (let x = 100; x <= boardWidth - 100; x += 46) spots.push([x, hudHeight + deep + shoreAt(x, 1)]);
    for (let y = 190; y <= 900; y += 46) spots.push([boardWidth - 8 - deep + shoreAt(y, 2) * 0.6, y]);
    for (let x = boardWidth - 100; x >= 100; x -= 46) spots.push([x, boardHeight - hudHeight - deep + 8 + shoreAt(x, 3)]);
    for (let y = 900; y >= 190; y -= 46) spots.push([8 + deep + shoreAt(y, 4) * 0.6, y]);
    return spots;
};
const shoreline = rim(4);

const paintShore = (context: Paint, coast: Coast) => {
    const random = seeded(23);
    const around = (tone: string, deep: number) => {
        context.fillStyle = tone;
        context.beginPath();
        context.rect(-40, -40, boardWidth + 80, boardHeight + 80);
        const spots = rim(deep);
        for (let index = 0; index <= spots.length; index++) {
            const [one, next] = [spots[index % spots.length], spots[(index + 1) % spots.length]];
            const middle: Spot = [(one[0] + next[0]) / 2, (one[1] + next[1]) / 2];
            if (index) context.quadraticCurveTo(...one, ...middle);
            else context.moveTo(...middle);
        }
        context.fill("evenodd");
    };
    for (const [tone, deep] of [[alpha(coast.glow, 0.22), 46], [alpha(coast.glow, 0.4), 28], [terrain.foam, 12], [coast.rim, 4], [coast.sand, -4], [coast.grass[0], -34]] as const) around(tone, deep);
    for (let tree = 0; tree < 54; tree++) {
        const [x, y, size] = [between(random, 20, boardWidth - 20), tree % 2 ? between(random, 26, 66) : between(random, 1046, 1090), between(random, 0.9, 1.5)];
        coast.tree(context, random, x, y, size);
    }
    for (let blade = 0; blade < 40; blade++) tuft(context, terrain.leaf, random() * boardWidth, blade % 2 ? between(random, 34, 58) : between(random, 1034, 1070), between(random, 0.7, 1.2));
    for (const [x, y, size] of [[14, 190, 1.4], [20, 420, 1.1], [10, 690, 1.5], [26, 905, 1.2], [1904, 250, 1.3], [1898, 520, 1.1], [1910, 760, 1.5], [1896, 930, 1.1]]) rocks(context, x, y, size, ...coast.stone);
};

const paintWaters = (context: Paint, isles: readonly Pillar[], coast: Coast) => {
    const random = seeded(58);
    flood(context, coast.sea);
    for (let patch = 0; patch < 34; patch++) {
        const [x, y, wide, tilt] = [random() * boardWidth, between(random, 60, 1020), between(random, 160, 340), between(random, -0.3, 0.3)];
        if (patch % 2) shade(context, x, y, wide, wide * 0.42, tilt, 0.11);
        else {
            context.globalAlpha = 0.4;
            drawGlow(context, x, y, wide, coast.glow);
            context.globalAlpha = 1;
        }
    }
    for (let bed = 0; bed < 22; bed++) {
        const [x, y, tone] = [random() * boardWidth, between(random, 130, 960), pick(random, coast.bed)];
        for (let lump = 0; lump < 7; lump++) disc(context, alpha(tone, 0.16), x + between(random, -46, 46), y + between(random, -20, 20), between(random, 8, 22), between(random, 6, 13));
    }
    context.strokeStyle = alpha(terrain.cap, 0.07);
    context.lineWidth = strokes.thin;
    context.beginPath();
    for (let web = 0; web < 260; web++) {
        const [x, y, wide] = [random() * boardWidth, between(random, 70, 1010), between(random, 16, 34)];
        context.moveTo(x - wide, y);
        context.quadraticCurveTo(x, y - wide * 0.7, x + wide, y + between(random, -6, 6));
    }
    context.stroke();
    paintShore(context, coast);
    const green = isles.filter((isle) => !isRock(isle));
    const jetty = green.length > 1 ? green.slice(1).reduce((most, isle) => (isle.radius > most.radius ? isle : most)) : null;
    for (const isle of [...isles].sort((one, other) => one.y - other.y)) {
        if (isRock(isle)) paintRock(context, isle, coast);
        else paintIsle(context, isle, isle === isles[0] ? 0 : isle === jetty ? 1 : 2, coast);
    }
    vignette(context, 0.3);
};

const glitters = Array.from({ length: 46 }, (_, index) => {
    const random = seeded(index + 400);
    return { x: random() * boardWidth, y: between(random, 120, 960), wide: between(random, 8, 22), at: random() * 7, pace: between(random, 500, 900) };
});

const drawWater = (context: Paint, { isles, coast }: BroadsideView, now: number) => {
    if (drawCoast(context, coast, isles, shoreline, now)) return;
    drawLayer(context, "broadside", `${coast} ${JSON.stringify(isles)}`, (layer) => paintWaters(layer, isles, coasts[coast]));
    for (const { x, y, radius } of isles.filter((isle) => !isRock(isle))) {
        for (const late of [0, 0.5]) {
            const share = (now / 3600 + late + x / 700) % 1;
            ring(context, alpha("#ffffff", 0.3 * Math.sin(share * Math.PI)), strokes.ring * (1.2 - share * 0.6), x, y, radius + 34 - share * 24);
        }
    }
    for (const { x, y, wide, at, pace } of glitters) {
        const shine = Math.sin(now / pace + at);
        if (shine > 0.3) line(context, alpha("#ffffff", (shine - 0.3) * 0.45), strokes.thin, [[x - wide, y], [x, y - 4], [x + wide, y]]);
    }
};

export const drawGull = (context: Paint, x: number, y: number, turn: number, beat: number) => {
    const span = 17 + 5 * Math.sin(beat);
    disc(context, alpha(colours.chrome, 0.16), x + 16, y + 34, 13, 7);
    for (const side of [-1, 1]) {
        const wing = ahead(ahead({ x, y }, turn + (side * Math.PI) / 2, span), turn, -7);
        const bend = ahead(ahead({ x, y }, turn + (side * Math.PI) / 2, span * 0.5), turn, 5);
        line(context, terrain.cap, 6, [[x, y], [bend.x, bend.y], [wing.x, wing.y]]);
    }
    const beak = ahead({ x, y }, turn, 11);
    disc(context, "#ffffff", x, y, 10, 5, turn);
    disc(context, terrain.lava, beak.x, beak.y, 3);
};

const gulls = [[420, 330], [980, 240], [1500, 420], [1120, 800]];
const drawGulls = (context: Paint, now: number) => {
    for (const [gull, [x, y]] of gulls.entries()) {
        const glide = now / (4600 + gull * 700) + gull * 2.1;
        const flight = [x + Math.cos(glide) * 190, y + Math.sin(glide) * 90, glide + Math.PI / 2, now / 170 + gull * 2] as const;
        shade(context, flight[0] + 30, flight[1] + 42, 17, 9, 0, 0.22);
        if (!drawSeaGull(context, ...flight)) drawGull(context, ...flight);
    }
};

interface Sight extends Course {
    shown: number;
    at: number;
    thrown: number;
    volley?: Volley;
}

const sights = new Map<number, Sight>();
let sightsOf = 0;
let lastAim: { slot: number; spot: Point; sight: Sight } | undefined;
const sightOf = (slot: number, spot: Position, view: BroadsideView, now: number): Sight => {
    if (sightsOf !== view.endsAt) sights.clear();
    sightsOf = view.endsAt;
    const last = sights.get(slot);
    const fresh = !last || apart(last, spot) > 150;
    const course = fresh ? { x: spot.x, y: spot.y, way: view.headings[slot] ?? 0 } : courseAfter(last, spot);
    const shown = fresh ? course.way : last.shown + angleBetween(last.shown, course.way) * (1 - Math.exp((last.at - now) / 110));
    const fires = spot.dashing && isBack(view.backAt[slot], now) && !(last && Math.abs(now - last.thrown) < fireEvery * 0.7);
    const sight = { ...course, shown, at: now, thrown: fires ? now : (last?.thrown ?? -Infinity), volley: fires ? volleyFrom(slot, spot, course.way, view.isles, now) : last?.volley };
    sights.set(slot, sight);
    return sight;
};

const paintShip = (context: Paint, slot: number, planks: number, now: number, recoil: number) => {
    const { colour } = lookOf(slot);
    for (const side of [-1, 1]) line(context, alpha("#ffffff", 0.4), strokes.ring, [[52, side * 9], [22, side * 31], [-22, side * (38 + Math.sin(now / 160) * 2)]]);
    for (const along of [-56, -66]) disc(context, alpha("#ffffff", 0.24), along, Math.sin(now / 130 + along) * 4, 9, 12);
    shade(context, 0, 0, 62, 32);
    for (const along of guns) for (const side of [-1, 1]) block(context, colours.chrome, along - 5, side > 0 ? 14 : -32 + recoil * 6, 10, 18 - recoil * 6, 4);
    line(context, terrain.timber, strokes.ring, [[50, 0], [76, 0]]);
    shape(context, terrain.timber, planked, 16);
    context.save();
    context.scale(0.86, 0.78);
    shape(context, "#b98f5f", planked, 16);
    context.restore();
    for (const across of [-9, 0, 9]) line(context, alpha(terrain.timber, 0.5), 2, [[-38, across], [38 - Math.abs(across), across]]);
    for (let hole = planks; hole < planksFull; hole++) {
        const [holeX, holeY] = hole === 2 ? [-33, 11] : [30, -9];
        disc(context, terrain.timber, holeX, holeY, 9, 7);
        disc(context, colours.chrome, holeX, holeY, 6.5, 4.5);
    }
    const wave = Math.sin(now / 140) * 4;
    line(context, colour, 11, [[-52, 0], [-62, wave * 0.4], [-72, wave]]);
    const billow = 3 * Math.sin(now / 700 + slot);
    const sail = (mast: number, half: number, deep: number) => {
        line(context, terrain.timber, 4, [[mast, -half - 3], [mast, half + 3]]);
        const cloth = (from: number, to: number, tone: string) => shape(context, tone, [[mast + 1, half * from], [mast + (deep + billow) * (1 - Math.max(from ** 2, to ** 2) * 0.4), half * from * 0.94], [mast + (deep + billow) * (1 - Math.min(from ** 2, to ** 2) * 0.1), (half * (from + to)) / 2], [mast + (deep + billow) * (1 - Math.max(from ** 2, to ** 2) * 0.4), half * to * 0.94], [mast + 1, half * to]], 5);
        cloth(-1, 1, "#f2ecdc");
        cloth(-0.45, 0.45, colour);
    };
    sail(21, 31, 12);
    sail(-42, 25, 11);
};
const drawShip = (context: Paint, slot: number, { x, y }: Point, way: number, planks: number, now: number, recoil = 0) => {
    shade(context, x + 10, y + 14, 66, 28, way, 0.4);
    context.save();
    context.translate(x, y);
    context.rotate(way + Math.sin(now / 620 + slot) * 0.025);
    if (!drawHull(context, slot, lookOf(slot).colour, planks, now, recoil)) paintShip(context, slot, planks, now, recoil);
    context.restore();
    const smoked = (along: number, late: number, size: number) => {
        const fire = [x + Math.cos(way) * along, y + Math.sin(way) * along, now + slot * late, size] as const;
        if (!drawShipSmoke(context, ...fire)) smoke(context, ...fire);
    };
    if (planks < planksFull) smoked(-30, 900, planks === 1 ? 2 : 1.2);
    if (planks === 1) smoked(26, 1300, 1.8);
};

const ripple = (context: Paint, strength: number, x: number, y: number, reach: number) => {
    if (!drawSurf(context, strength, x, y, reach)) ring(context, alpha("#ffffff", strength), strokes.ring, x, y, reach);
};

const drawWreck = (context: Paint, { slot, x, y, way, at }: Wreck, now: number) => {
    const share = clamp((now - at) / sinkFor, 0, 1);
    if (share >= 1) return;
    for (const late of [0, 0.2, 0.4]) {
        const grown = clamp((share - late) / 0.6, 0, 1);
        ripple(context, 0.5 * Math.sin(grown * Math.PI), x, y, 24 + grown * 70);
    }
    context.save();
    context.globalAlpha = 1 - ease(clamp((share - 0.35) / 0.6, 0, 1));
    context.translate(x, y);
    context.rotate(share * 0.9);
    context.scale(1 - share * 0.5, 1 - share * 0.5);
    drawShip(context, slot, { x: 0, y: 0 }, way, 1, now);
    context.restore();
    for (let plank = 0; plank < 5; plank++) {
        const [turn, reach] = [plank * 1.3 + x, 20 + ease(share) * 60];
        context.save();
        context.globalAlpha = 1 - share;
        context.translate(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach);
        context.rotate(turn + share * 3);
        block(context, terrain.plank, -12, -4, 24, 8, 4);
        context.restore();
    }
};

const drawCrate = (context: Paint, { x, y, born, mends }: Crate, now: number) => {
    if (now < born) return;
    const grown = ease((now - born) / fadeFor);
    const bob = Math.sin(now / 420 + x) * 3;
    context.globalAlpha = grown;
    drawGlow(context, x, y, 74 + Math.sin(now / 260) * 6, mends ? colours.danger : colours.warning);
    const spread = (now / 1500 + x) % 1;
    ring(context, alpha("#ffffff", 0.4 * (1 - spread)), strokes.thin, x, y + 6, 26 + spread * 22, 18 + spread * 15);
    context.save();
    context.translate(x, y + bob);
    context.rotate(-0.14 + Math.sin(now / 640 + x) * 0.07);
    shade(context, 0, 4, 30, 26);
    block(context, terrain.timber, -24, -22, 48, 44, 8);
    for (const down of [-18, -4.5, 9]) block(context, "#c99b62", -20, down, 40, 11, 4);
    for (const side of [-20, 10]) block(context, "#a5783f", side, -19, 10, 38, 4);
    if (mends) drawProp(context, "heart", 0, -1, { size: 0.5 + 0.04 * Math.sin(now / 180) });
    else glint(context, colours.warning, 0, -1, 15);
    context.restore();
    context.globalAlpha = 1;
};

const drawBall = (context: Paint, x: number, y: number, reach: number) => {
    if (!drawIronBall(context, x, y, reach)) disc(context, domed(context, "#3c434b", x, y, reach), x, y, reach);
};

const drawVolley = (context: Paint, volley: Volley, now: number) => {
    const gone = goneAt(volley, now);
    const age = now - volley.at;
    if (age < 0) return;
    for (const [ball, end] of volley.ends.entries()) {
        if (age < 320) {
            const { x, y } = ballAt(volley, ball, 6 + age * 0.05);
            const [reach, left] = [7 + age * 0.04, 0.75 * (1 - age / 320)];
            if (!drawMuzzle(context, x, y, reach, left)) disc(context, alpha("#ffffff", left), x, y, reach);
        }
        if (gone < end) {
            const { x, y } = ballAt(volley, ball, gone);
            const high = Math.sin((gone / flight.most) * Math.PI);
            aloft(context, x, y, ballRadius * 1.1, 5 + high * 16, 0.5);
            drawBall(context, x, y, ballRadius * (1 + high * 0.35));
            continue;
        }
        const splash = (age - (end / flight.speed) * 1000) / splashFor;
        if (splash >= 1) continue;
        const { x, y } = ballAt(volley, ball, end);
        if (drawSplash(context, x, y, 30, splash * splashFor, 0.9)) continue;
        ring(context, alpha("#ffffff", 0.8 * (1 - splash)), strokes.thin, x, y, 6 + ease(splash) * 20);
        for (let drop = 0; drop < 5; drop++) {
            const [turn, reach] = [drop * 1.26 + ball, ease(splash) * 22];
            disc(context, alpha("#ffffff", 0.85 * (1 - splash)), x + Math.cos(turn) * reach, y + Math.sin(turn) * reach - Math.sin(splash * Math.PI) * 10, 3.4);
        }
    }
};

const drawAim = (context: Paint, slot: number, spot: Point, sight: Sight, view: BroadsideView, now: number, shown: number) => {
    const volley = volleyFrom(slot, spot, sight.way, view.isles, now);
    const loaded = ease((now - sight.thrown - fireEvery + fadeFor) / fadeFor);
    context.globalAlpha = shown;
    for (const [ball, end] of volley.ends.entries()) {
        for (let gone = 26; gone < end - 10; gone += 24) {
            const { x, y } = ballAt(volley, ball, gone);
            disc(context, alpha(terrain.cap, 0.16 + 0.34 * loaded), x, y, 2.6);
        }
        const { x, y } = ballAt(volley, ball, end);
        ring(context, alpha(terrain.cap, 0.2 + 0.4 * loaded), strokes.hair, x, y, ballRadius);
    }
    context.globalAlpha = 1;
};

const drawWhirl = (context: Paint, { x, y }: Point, now: number, grown: number) => {
    if (grown <= 0) return;
    const reach = eddy.radius * grown;
    const deep = context.createRadialGradient(x, y, 0, x, y, reach);
    for (const [share, strength] of [[0, 0.85], [0.25, 0.6], [0.65, 0.3], [1, 0]]) deep.addColorStop(share, `rgba(8, 44, 66, ${strength})`);
    context.fillStyle = deep;
    context.beginPath();
    context.arc(x, y, reach, 0, Math.PI * 2);
    context.fill();
    for (let arm = 0; !drawEddy(context, { x, y }, now, grown) && arm < 5; arm++) {
        const spin = now / 620 + (arm * Math.PI * 2) / 5;
        const swirled = (from: number, to: number) => Array.from({ length: 9 }, (_, step): Spot => {
            const share = from + ((to - from) * step) / 8;
            return [x + Math.cos(spin + share * 4.4) * reach * (1 - share), y + Math.sin(spin + share * 4.4) * reach * (1 - share)];
        });
        line(context, alpha("#ffffff", 0.34), strokes.bold, swirled(0.06, 0.5));
        line(context, alpha("#ffffff", 0.55), strokes.ring, swirled(0.4, 0.92));
    }
    disc(context, "rgba(6, 30, 48, 0.8)", x, y, 20 * grown);
};

const drawBarrel = (context: Paint, { x, y, born }: Afloat, now: number) => {
    if (now < born) return;
    const [size, grown] = [powder.radius, 0.5 + 0.5 * ease((now - born) / fadeFor)];
    const bob = Math.sin(now / 480 + x) * 3;
    ring(context, alpha("#ffffff", 0.35), strokes.thin, x, y + 4, size * grown * 1.5 + bob, size * grown * 1.2 + bob);
    context.save();
    context.translate(x, y + bob);
    context.scale(grown, grown);
    context.rotate(Math.sin(now / 700 + y) * 0.12);
    block(context, colours.chrome, -size * 0.92, -size * 1.1, size * 1.84, size * 2.2, size * 0.7);
    block(context, "#d8473f", -size * 0.8, -size, size * 1.6, size * 2, size * 0.6);
    if (!hasToys()) block(context, "#ee7a6c", -size * 0.56, -size * 0.84, size * 0.34, size * 1.68, size * 0.17);
    for (const down of [-0.62, 0.44]) block(context, "#3c434b", -size * 0.84, down * size, size * 1.68, size * 0.2, 2);
    disc(context, "#f5f0e4", 0, 0, size * 0.42);
    disc(context, "#3c434b", 0, size * 0.03, size * 0.25);
    line(context, "#f2c14e", 4, [[0, -size * 0.2], [size * 0.2, -size * 0.42]]);
    context.restore();
    glint(context, colours.warning, x + size * 0.5, y + bob - size * 1.1, 7 + 3 * Math.sin(now / 90 + x));
};

const drawTarget = (context: Paint, { kind, x, y, at }: Blast, now: number) => {
    const share = (now - at + blast.warn) / blast.warn;
    if (kind === "powder" || share < 0 || share >= 1) return;
    if (kind === "arm") {
        disc(context, alpha("#0b2c40", 0.6 * share), x, y, blast.reach * ease(share), blast.reach * 0.86 * ease(share));
        for (let bubble = 0; bubble < 9; bubble++) {
            const [turn, rise] = [bubble * 2.4, (now / 520 + bubble * 0.37) % 1];
            ring(context, alpha("#ffffff", 0.7 * (1 - rise)), strokes.hair, x + Math.cos(turn) * blast.reach * 0.6, y + Math.sin(turn) * blast.reach * 0.5 - rise * 16, 4 + rise * 8);
        }
    }
    context.globalAlpha = Math.min(1, share * 4);
    drawZone(context, x, y, blast.reach, colours.danger, colours.dangerTonal, strokes.ring);
    ring(context, colours.danger, strokes.thin, x, y, blast.reach * (1 - share));
    context.globalAlpha = 1;
};

const drawArm = (context: Paint, x: number, y: number, share: number, now: number) => {
    const up = share < 0.18 ? ease(share / 0.18) : 1 - ease((share - 0.5) / 0.5);
    if (up <= 0) return;
    const side = Math.round(x) % 2 ? 1 : -1;
    if (drawTentacle(context, x, y, side, up, now)) return;
    const curl = Math.sin(now / 150) * 6;
    const at = (along: number): Point => ({ x: x + side * (Math.sin(along * 3.3) * 42 + along * curl), y: y + 14 - along * 132 * up });
    const blobs = (colour: string, parts: readonly number[], blob: (part: number) => readonly [left: number, top: number, wide: number, high: number]) => {
        context.fillStyle = colour;
        context.beginPath();
        for (const part of parts) {
            const [left, top, wide, high] = blob(part);
            const spot = at(part / 22);
            context.moveTo(spot.x + left + wide, spot.y + top);
            context.ellipse(spot.x + left, spot.y + top, wide, high, 0, 0, Math.PI * 2);
        }
        context.fill();
    };
    const along = [...Array(23).keys()];
    blobs("#4d2f63", along, (part) => [0, 0, 25 - part * 0.82, 22 - part * 0.72]);
    blobs("#a267bf", along, (part) => [-3, -3, 19 - part * 0.64, 17 - part * 0.58]);
    blobs("#f3cfe4", [2, 5, 8, 11, 14, 17], (part) => [side * (11 - part * 0.3), 0, 5.6 - part * 0.15, 5.6 - part * 0.15]);
    for (const [reach, strength] of [[46, 0.5], [64, 0.28]]) ring(context, alpha("#ffffff", strength * up), strokes.ring, x, y + 16, reach, reach * 0.42);
};

const drawBlast = (context: Paint, { kind, x, y, at, from }: Blast, now: number) => {
    const left = at - now;
    if (from && left > 0 && left < 900) {
        const share = 1 - left / 900;
        const [ballX, ballY, high] = [from.x + (x - from.x) * share, from.y + (y - from.y) * share, Math.sin(share * Math.PI) * 130];
        aloft(context, ballX, ballY - high, 17, high, 0.6);
        drawBall(context, ballX, ballY - high, 13 + high * 0.04);
        return;
    }
    if (left > 0) return;
    const share = -left / blast.shows;
    if (kind === "arm") return drawArm(context, x, y, share, now);
    const reach = kind === "powder" ? powder.reach : blast.reach;
    const isToy = kind === "powder" ? drawBang(context, x, y, reach, share) : drawSplash(context, x, y, reach * 1.4, -left, 0.9);
    if (kind === "powder" || !isToy) drawBurst(context, x, y, reach * 1.1, kind === "powder" ? colours.warning : "#ffffff", share * 1.4, 16);
    if (!isToy && share < 0.5) disc(context, alpha(kind === "powder" ? "#ffb347" : "#ffffff", 0.7 * (1 - share * 2)), x, y, reach * (0.4 + ease(share * 2) * 0.5));
    for (const late of [0, 0.2]) if (share > late) ripple(context, 0.7 * (1 - share), x, y, reach * ease((share - late) * 1.6));
};

const puffs = Array.from({ length: 13 }, (_, puff) => ({ turn: (puff * Math.PI * 2) / 13, out: 0.74 + 0.1 * Math.sin(puff * 2.7), size: 0.3 + 0.09 * Math.sin(puff * 1.9 + 1) }));
const drawBank = (context: Paint, { x, y, radius }: Pillar, now: number, shown: number) => {
    if (drawFogBank(context, { x, y, radius }, now, shown)) return;
    const roll = now / 9000 + radius;
    const lobes = (shrunk: number, lift: number) => {
        context.beginPath();
        context.arc(x, y - lift, radius * 0.8 * shrunk, 0, Math.PI * 2);
        for (const { turn, out, size } of puffs) {
            const [left, top, round] = [x + Math.cos(turn + roll) * out * radius * shrunk, y - lift + Math.sin(turn + roll) * out * radius * shrunk, (size + 0.03 * Math.sin(now / 900 + turn * 3)) * radius * shrunk];
            context.moveTo(left + round, top);
            context.arc(left, top, round, 0, Math.PI * 2);
        }
        context.fill();
    };
    for (const [tone, shrunk, lift] of [["150, 178, 194, 0.22", 1.09, -8], ["196, 214, 224, 0.97", 1, 0], ["220, 232, 238, 0.95", 0.86, 10], ["240, 246, 249, 0.9", 0.62, 22]] as const) {
        context.fillStyle = `rgba(${tone})`;
        context.globalAlpha = shown;
        lobes(shrunk, lift);
    }
    context.globalAlpha = 1;
};

const drawFleet = (context: Paint, view: BroadsideView, page: DrawPage) => {
    const { now, positions, you } = page;
    if (now < view.endsAt - length) {
        for (const mends of [false, true]) drawCrate(context, { x: 0, y: 0, born: 0, mends }, now);
        drawBarrel(context, { x: 0, y: 0, born: 0 }, now);
    }
    drawWater(context, view, now);
    const whirled = view.perils.find(({ kind }) => kind === "whirl");
    if (whirled) drawWhirl(context, view.whirl, now, ease((now - whirled.from + 900) / 900));
    for (const aimed of view.blasts) drawTarget(context, aimed, now);
    for (const barrel of Object.values(view.barrels)) drawBarrel(context, barrel, now);
    for (const crate of Object.values(view.crates)) drawCrate(context, crate, now);
    for (const wreck of view.wrecks) drawWreck(context, wreck, now);
    const fleet = Object.entries(positions ?? {}).flatMap(([key, spot]) => {
        const slot = Number(key);
        return spot && isBack(view.backAt[slot], now) ? [{ slot, spot, sight: sightOf(slot, spot, view, now) }] : [];
    });
    const yours = fleet.find(({ slot }) => slot === you);
    if (yours) lastAim = yours;
    const aims = ease(glideOf("broadsideAim", yours !== undefined, now));
    if (lastAim && aims) drawAim(context, lastAim.slot, lastAim.spot, lastAim.sight, view, now, aims);
    const foggy = activeAt(view, "fog", now);
    const veiled = ({ slot, spot }: (typeof fleet)[number]) => foggy && slot === you && inFog(view, spot, now);
    const launch = ({ slot, spot, sight }: (typeof fleet)[number]) => {
        const recoil = clamp(1 - (now - sight.thrown) / 260, 0, 1);
        context.globalAlpha = ease((now - (view.backAt[slot] ?? -Infinity)) / fadeFor);
        drawShip(context, slot, spot, sight.shown, view.planks[slot] ?? planksFull, now, recoil);
        context.globalAlpha = 1;
        if (foggy) drawMarker(context, slot, spot.x, spot.y, runnerRadius * runnerDrawn);
        drawShield(context, slot, (view.backAt[slot] ?? -Infinity) + safeFor, now, spot.x, spot.y, 66);
    };
    for (const ship of fleet.sort((one, other) => Number(one.slot === you) - Number(other.slot === you))) if (!veiled(ship)) launch(ship);
    if (foggy) for (const bank of view.banks) drawBank(context, bankAt(bank, now), now, ease((now - view.perils.find(({ kind }) => kind === "fog")!.from) / 1200));
    for (const ship of fleet) if (veiled(ship)) launch(ship);
    const volleys = Object.values(view.volleys);
    const own = you === undefined ? undefined : sights.get(you);
    if (own?.volley && now - own.thrown < 400 && !volleys.some(({ slot, at }) => slot === you && at > own.thrown - 150)) volleys.push(own.volley);
    for (const volley of volleys) drawVolley(context, volley, now);
    for (const aimed of view.blasts) drawBlast(context, aimed, now);
    drawGulls(context, now);
    for (const { by, x, y, at, points } of view.hits) {
        drawBurst(context, x, y, points > 1 ? 110 : 64, lookOf(by).colour, (now - at) / popFor, points > 1 ? 14 : 9);
        drawPop(context, `+${points}`, x, y - 34, now - at, lookOf(by).colour);
    }
    for (const { kind, from } of view.perils) drawSoon(context, perils[kind], from - now);
};

const steerOf = (view: BroadsideView, { slot, now, at, positions, luck, noticed }: BotPage): BotMove => {
    const last = (noticed?.get("broadside") ?? { course: { ...at, way: view.headings[slot] ?? 0 }, fired: 0, spots: positions, now, way: null }) as { course: Course; fired: number; spots: Positions; now: number; way: number | null };
    const course = apart(last.course, at) > 150 ? { ...at, way: view.headings[slot] ?? 0 } : courseAfter(last.course, at);
    const seen = { course, fired: last.fired, spots: positions, now, way: last.way };
    noticed?.set("broadside", seen);
    const beat = Math.floor(now / 800);
    const off = (way: number) => angleBetween(course.way, way);
    const rivals = Object.entries(positions)
        .flatMap(([key, spot]) => {
            const before = last.spots[Number(key)] ?? spot;
            const share = now > last.now ? 1000 / (now - last.now) : 0;
            return spot && before && Number(key) !== slot && isBack(view.backAt[Number(key)], now) && (apart(spot, at) < 190 || !inFog(view, spot, now)) ? [{ key, x: spot.x, y: spot.y, velocity: { x: (spot.x - before.x) * share, y: (spot.y - before.y) * share }, safe: isSafe(view.backAt[Number(key)], now), distance: apart(spot, at) }] : [];
        })
        .sort((one, other) => one.distance - other.distance);
    const ready = now > last.fired + fireEvery * (1.03 + luck(`wait ${last.fired}`) * 0.5);
    const target = rivals.find(({ x, y, velocity, safe, distance }) => {
        if (safe || distance > flight.most + 60) return false;
        const late = Math.min(0.5, distance / flight.speed) * (0.5 + luck(`lead ${last.fired}`) * 0.8);
        const [gapX, gapY] = [x + velocity.x * late - at.x, y + velocity.y * late - at.y];
        const [along, aside] = [gapX * Math.cos(course.way) + gapY * Math.sin(course.way), Math.abs(gapY * Math.cos(course.way) - gapX * Math.sin(course.way))];
        return Math.abs(along) < 52 && aside < flight.most + 20 && aside > 24;
    });
    const dash = ready && target !== undefined && luck(`fire ${Math.floor(now / 120)}`) < 0.5;
    if (dash) seen.fired = now;
    if (seen.way !== null && Math.floor(now / 100) === Math.floor(last.now / 100)) return { ...ahead(at, seen.way, 200), dash };
    const crate = Object.values(view.crates).filter((each) => now > each.born + 400 && apart(each, at) < 620).sort((one, other) => apart(one, at) - apart(other, at))[0];
    const prey = rivals.find(({ safe, key }) => !safe && luck(`prey ${key} ${beat >> 2}`) < 0.75) ?? rivals[0];
    const wish = () => {
        if (crate && luck(`crate ${crate.born}`) < 0.8) return Math.atan2(crate.y - at.y, crate.x - at.x);
        if (!prey) return luck(`roam ${beat >> 1}`) * Math.PI * 2;
        const to = Math.atan2(prey.y - at.y, prey.x - at.x);
        const side = off(to) > 0 ? 1 : -1;
        return prey.distance > 300 ? to - side * 0.35 : prey.distance > 110 ? to - side * (Math.PI / 2 - 0.25) : to + Math.PI - side * 0.8;
    };
    const wanted = wish() + (luck(`drift ${beat}`) - 0.5) * 0.5;
    const walls = wallsOf(view.isles);
    const dangers = [...view.blasts.filter((aimed) => now < aimed.at && now > aimed.at - blast.warn + 250 + luck(`look ${aimed.at}`) * 900).map(({ x, y }) => ({ x, y, reach: blast.reach + 34 })), ...Object.values(view.barrels).map(({ x, y }) => ({ x, y, reach: 64 }))];
    const risk = (way: number) => dangers.filter((danger) => apart(nearestOn(at, ahead(at, way, 260), danger), danger) < danger.reach).length;
    const ways = [-1.8, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.8].map((turn) => {
        const way = course.way + turn;
        return { way, worth: Math.min(1, runOf(at, way, walls, 240) / 240) * 3 - Math.abs(angleBetween(wanted, way)) - risk(way) * 1.6 };
    });
    seen.way = ways.reduce((best, each) => (each.worth > best.worth ? each : best)).way;
    return { ...ahead(at, seen.way, 200), dash };
};

export default {
    id: "broadside",
    title: "Broadside",
    rules: ["Right click fires both sides", "Three hits sink a ship", "Crates pay 2"],
    blurb: "Sail close and fire both sides",
    track: "shanty",
    mouse: "run",
    air: "glitter",
    golden: "points",
    noticeTop: belowCue,
    luckySpots: (game) => game.open,

    start: (slots, random, goAt, spots): BroadsideGame => {
        const starts = Object.fromEntries(Object.entries(spots).map(([slot, { x, y }]) => [slot, { x: clamp(x, bay.left + 60, bay.right - 60), y: clamp(y, bay.top + 60, bay.bottom - 60) }]));
        const drawn = shuffle(random, Object.keys(perils) as Peril[]).slice(0, 2);
        const [first, second] = drawn[1] === "reef" ? [drawn[1], drawn[0]] : drawn;
        const rocksLaid = first === "reef" ? layReef(random, Object.values(starts)) : [];
        const whirl = drawn.includes("whirl") ? roomiest(40, [...Object.values(starts), ...rocksLaid], () => ({ x: whole(random, 480, boardWidth - 480), y: whole(random, 430, 720) })) : null;
        const isles = layIsles(random, Object.values(starts), rocksLaid, whirl);
        const walls = wallsOf(isles);
        const open: Point[] = [];
        for (let x = bay.left + 100; x <= bay.right - 100; x += 76) for (let y = bay.top + 100; y <= bay.bottom - 100; y += 74) if (!touchesAny({ x, y }, 70, walls)) open.push({ x, y });
        const headings = Object.fromEntries(Object.entries(starts).map(([slot, spot]) => [slot, freestFrom(spot, isles)]));
        return {
            random,
            slots,
            endsAt: goAt + length,
            starts,
            headings,
            coast: pick(random, Object.keys(coasts)),
            perils: [{ kind: first, from: goAt }, { kind: second, from: goAt + length / 2 }],
            told: 1,
            whirl: whirl ?? { x: 0, y: 0 },
            isles,
            open,
            banks: [430, 960, 1490].map((x) => ({ x: x + whole(random, -60, 60), y: whole(random, 380, 740), radius: whole(random, 175, 220), turn: whole(random, 0, 6) })),
            barrels: {},
            barrelAt: goAt + (first === "barrels" ? 0 : length / 2),
            blasts: [],
            blastAt: goAt + 2000 + (first === "fort" || first === "kraken" ? 0 : length / 2 - 2000),
            pullAt: 0,
            courses: Object.fromEntries(Object.entries(starts).map(([slot, spot]) => [slot, { ...spot, way: headings[Number(slot)] }])),
            signalled: {},
            pauses: {},
            nextId: 0,
            volleys: {},
            crates: {},
            crateAt: goAt + crateFirst,
            touched: {},
            planks: Object.fromEntries(slots.map((slot) => [slot, planksFull])),
            backAt: {},
            landed: {},
            wrecks: [],
            hits: [],
            points: zeros(slots),
            sunk: zeros(slots),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        const coming = game.perils[game.told];
        if (coming && now >= coming.from - toldAhead - lead) {
            game.told++;
            effects.push({ kind: "sound", name: "whistle", at: coming.from - toldAhead });
        }
        const fleet: Ship[] = [];
        for (const slot of game.slots) {
            const spot = positions[slot];
            if (!spot || game.away?.has(slot)) continue;
            if (isBack(game.backAt[slot], now)) {
                game.courses[slot] = courseAfter(game.courses[slot], spot);
                fleet.push({ slot, x: spot.x, y: spot.y, way: game.courses[slot].way });
                if (spot.dashing && !game.signalled[slot]) {
                    game.volleys[game.nextId++] = { ...volleyFrom(slot, spot, game.courses[slot].way, game.isles, now - behindHost(lags, slot, judgeWindow)), seen: {}, hit: [] };
                    effects.push({ kind: "sound", name: "shot", slot });
                }
            }
            game.signalled[slot] = spot.dashing;
        }
        for (const [id, volley] of Object.entries(game.volleys)) {
            fly(game, volley, fleet, lags, now, effects);
            if (now >= volley.at + flightFor + judgeWindow + splashFor) delete game.volleys[id];
        }
        floatBarrels(game, fleet, now, effects);
        aimBlasts(game, fleet, lags, now, effects);
        swirl(game, fleet, now, effects);
        nudge(game, fleet, now, effects);
        bringBack(game, fleet, now, effects);
        fetchCrates(game, fleet, lags, now, effects);
        game.hits = game.hits.filter((hit) => now < hit.at + popFor);
        game.wrecks = game.wrecks.filter((wreck) => now < wreck.at + sinkFor);
    },

    view: ({ endsAt, starts, headings, coast, perils, whirl, isles, banks, barrels, blasts, volleys, crates, planks, backAt, wrecks, hits, points }) => ({
        endsAt,
        starts,
        headings,
        coast,
        perils,
        whirl,
        isles,
        banks,
        barrels,
        blasts: blasts.map(({ judged, ...aimed }) => aimed),
        volleys: Object.fromEntries(Object.entries(volleys).map(([id, { seen, hit, ...volley }]) => [id, volley])),
        crates,
        planks,
        backAt,
        wrecks,
        hits,
        points,
    }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => !isBack(game.backAt[slot], now) || inFog(game, game.courses[slot] ?? game.whirl, now)).map((slot) => [slot, { hidden: true }])),

    control: (view, slot, now): Control => ({ mode: "run", at: view.starts[slot], speed: sailSpeed, walls: wallsOf(view.isles), steer: { turn: turnRate, heading: view.headings[slot] ?? 0 }, dash: { factor: 1, cooldown: fireEvery }, frozen: !isBack(view.backAt[slot], now) }),

    bot: (view, page) => steerOf(view, page),

    draw: drawFleet,

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Sea Dog",
        lines: ["The sea floor sends its regards", "Never once said sorry"],
        lowest: false,
        entries: game.slots.filter((slot) => game.sunk[slot] > 0).map((slot) => ({ slot, value: game.sunk[slot], text: countText(game.sunk[slot], "Ship") })),
    }),
} satisfies MiniGame<BroadsideGame, BroadsideView>;

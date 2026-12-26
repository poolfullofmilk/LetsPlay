import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Pillar, Point, Positions, Random, Wall } from "../Contract.ts";
import { angleBetween, apart, clamp, fenceOf, smooth } from "../Geometry.ts";
import { mostBehind } from "../Lag.ts";
import { lookOf, yoursLast } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { knockedMarks, lead, zeros } from "../Rounds.ts";
import { bump, nearestTo, runnerRadius, shoveStun, touchesAny } from "../Runner.ts";
import { aloft, block, bulbs, cloud, disc, fadeDown, flood, frame, glint, line, moon, type Paint, palm, pool, ring, shade, shape, type Spot, stars, vignette } from "../Scenery.ts";
import { drawHandTray, drawHound, drawJets, drawPair, drawPetal, drawSpill, drawTaverna, drawTumbler, drawWaiting } from "../Toy/Places/DontSpill.ts";
import { alpha, alphas, boardHeight, boardWidth, castShadows, colours, countText, domed, drawGlow, drawLayer, drawPlate, drawPop, drawProgressRing, drawSoon, drawZone, ease, fadeFor, glideOf, popFor, ringGap, strokes, terrain, toldAhead } from "../Theme.ts";

interface Slosh extends Point {
    at: number;
    run: Point;
    fast: Point;
    calm: Point;
}

interface Tray {
    at: number;
    glasses: number;
    tippedAt: number | null;
}

interface Serving extends Point {
    slot: number;
    at: number;
    glasses: number;
    worth: number;
}

interface Puddle extends Point {
    at: number;
    glass: number;
}

export const happenings = { dancers: 10000, rain: 9000, dog: 9000, toast: 6000, gust: 6000, double: 12000 } as const;
interface Happening {
    kind: keyof typeof happenings;
    at: number;
}

type Step = readonly [x: number, y: number, at: number];
interface Walker {
    dog?: true;
    path: Step[];
}

export const centres = {
    none: null,
    fountain: { radius: 86 },
    pond: { radius: 104 },
    flowers: { width: 340, height: 88 },
    hedges: { width: 96, height: 300 },
} as const;
interface Centre {
    kind: keyof typeof centres;
    wall: Wall | null;
}

export interface DontSpillView {
    endsAt: number;
    starts: { [slot: number]: Point };
    look: number;
    centre: Centre;
    tables: Point[];
    happens: Happening[];
    walkers: Walker[];
    double: number | null;
    lit: { [table: number]: number };
    trays: { [slot: number]: Tray };
    servings: Serving[];
    puddles: Puddle[];
    points: BySlot;
}

export interface DontSpillGame extends MiniGameState, DontSpillView {
    starts: { [slot: number]: Point };
    random: Random;
    sloshes: { [slot: number]: Slosh };
    pauses: { [pair: string]: number | undefined };
    knocked: { [slot: number]: number | undefined };
    fullTrays: BySlot;
    happened: Happening["kind"][];
    told: number;
}

export const length = 70000;
export const glassesMost = 5;
export const carrySpeed = 620;
export const room = { left: 170, right: 1846, top: 200, bottom: 956 };
export const barReach = runnerRadius + 8;
export const tableRadius = 58;
export const serveReach = tableRadius + runnerRadius + 12;
const tableGap = 226;
const stage: Pillar = { x: boardWidth - 20, y: 838, radius: 196 };

const smoothFor = 60;
const calmFor = 150;
export const sloshLimit = 210;
export const tipEvery = 350;
export const relitAfter = 400;
export const gustFactor = 1.8;
export const walkerReach = { couple: 36, dog: 28 };
const walkerPaces = { couple: 150, dog: 520 };
export const walkerPush = 800;
const walkerPause = 900;
const judgeMost = 100;
const puddleFor = 4000;
const puddlesMost = 24;
const dryFor = 1200;
const servedFor = 1600;
const fallFor = 420;
const slideAhead = 200;

export const litFor = (count: number): number => clamp(Math.ceil(count / 2) + 1, 2, 5);

const mix = (from: Point, to: Point, share: number): Point => ({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share });

export const stillAt = ({ x, y }: Point, at: number): Slosh => ({ x, y, at, run: { x: 0, y: 0 }, fast: { x: 0, y: 0 }, calm: { x: 0, y: 0 } });

export const sloshOn = (last: Slosh, { x, y }: Point, at: number): Slosh => {
    const passed = at - last.at;
    if (passed <= 0) return last;
    const [soft, slow] = [1 - Math.exp(-passed / smoothFor), 1 - Math.exp(-passed / calmFor)];
    const run = mix(last.run, { x: ((x - last.x) / passed) * 1000, y: ((y - last.y) / passed) * 1000 }, soft);
    const fast = mix(last.fast, run, soft);
    return { x, y, at, run, fast, calm: mix(last.calm, fast, slow) };
};

export const tiltOf = ({ fast, calm }: Slosh, gusty = false): Point => {
    const limit = sloshLimit / (gusty ? gustFactor : 1);
    return { x: (fast.x - calm.x) / limit, y: (fast.y - calm.y) / limit };
};

const isOn = (happens: readonly Happening[], kind: Happening["kind"], now: number): boolean => happens.some((each) => each.kind === kind && now >= each.at && now < each.at + happenings[kind]);

const atBar = (spot: Point) => spot.x <= room.left + barReach;

const layCentre = (random: Random): Centre => {
    const kind = pick(random, Object.keys(centres) as (keyof typeof centres)[]);
    const size = centres[kind];
    const [x, y] = [whole(random, 960, 1180), whole(random, 500, 660)];
    return { kind, wall: !size ? null : "radius" in size ? { x, y, ...size } : { x: x - size.width / 2, y: y - size.height / 2, ...size } };
};

const layTables = (random: Random, { wall }: Centre): Point[] => {
    for (;;) {
        const tables: Point[] = [];
        for (let attempt = 0; tables.length < 9 && attempt < 300; attempt++) {
            const spot = { x: whole(random, room.left + 420, room.right - 100), y: whole(random, room.top + 100, room.bottom - 100) };
            if (tables.every((table) => apart(table, spot) > tableGap) && apart(spot, stage) > stage.radius + tableRadius + 60 && (!wall || !touchesAny(spot, tableRadius + 64, [wall]))) tables.push(spot);
        }
        if (tables.length === 9) return tables;
    }
};

const light = (game: DontSpillGame, at: number, served?: number) => {
    const dark = game.tables.flatMap((_, table) => (table in game.lit || table === served ? [] : [table]));
    if (dark.length) game.lit[pick(game.random, dark)] = Math.round(at);
};

const builtOf = new Map<string, Wall[]>();
const wallsOf = ({ tables, centre: { wall } }: Pick<DontSpillView, "tables" | "centre">): Wall[] => {
    const key = JSON.stringify([tables, wall]);
    const known = builtOf.get(key);
    if (known) return known;
    const walls = [...fenceOf(room.top, room.bottom, room.left, room.right), stage, ...(wall ? [wall] : []), ...tables.map(({ x, y }) => ({ x, y, radius: tableRadius }))];
    builtOf.clear();
    builtOf.set(key, walls);
    return walls;
};

export const strollOf = (random: Random, walls: readonly Wall[], at: number, dog: boolean): Walker => {
    const [reach, pace] = dog ? [walkerReach.dog, walkerPaces.dog] : [walkerReach.couple, walkerPaces.couple];
    const free = (from: Point, to: Point) => {
        const steps = Math.ceil(apart(from, to) / 36);
        for (let step = steps; step >= 0; step--) if (touchesAny(mix(from, to, step / (steps || 1)), reach + 6, walls)) return false;
        return true;
    };
    const anywhere = () => ({ x: whole(random, room.left + 300, room.right - 60), y: whole(random, room.top + 60, room.bottom - 60) });
    let spot = anywhere();
    while (!free(spot, spot)) spot = anywhere();
    const path: Step[] = [[spot.x, spot.y, at]];
    const until = at + happenings[dog ? "dog" : "dancers"];
    for (let attempt = 0; path.at(-1)![2] < until; attempt++) {
        const back = attempt > 150 ? path.at(-2) : undefined;
        const next = back ? { x: back[0], y: back[1] } : anywhere();
        const far = apart(spot, next);
        if (attempt > 150 && !back) return strollOf(random, walls, at, dog);
        if (!back && (far < (dog ? 300 : 160) || far > (dog ? 900 : 520) || !free(spot, next))) continue;
        path.push([next.x, next.y, path.at(-1)![2] + Math.round((far / pace) * 1000)]);
        [spot, attempt] = [next, 0];
    }
    return dog ? { dog, path } : { path };
};

export const walkerAt = ({ path, dog }: Walker, time: number): Point | null => {
    if (time < path[0][2] || time >= Math.min(path.at(-1)![2], path[0][2] + happenings[dog ? "dog" : "dancers"])) return null;
    const place = path.findLastIndex((step) => time >= step[2]);
    const [[x, y, at], [toX, toY, until]] = [path[place], path[place + 1]];
    return mix({ x, y }, { x: toX, y: toY }, (time - at) / (until - at));
};

const jostle = (game: DontSpillGame, present: readonly number[], positions: Positions, seenAt: number, now: number, effects: Effect[]) => {
    for (const [place, walker] of game.walkers.entries()) {
        const at = walkerAt(walker, seenAt);
        if (!at) continue;
        for (const slot of present) {
            const spot = positions[slot]!;
            const off = apart(at, spot);
            const key = `walker ${place}:${slot}`;
            if (off >= runnerRadius + (walker.dog ? walkerReach.dog : walkerReach.couple) || now < (game.pauses[key] ?? 0)) continue;
            game.pauses[key] = now + walkerPause;
            game.knocked[slot] = now + shoveStun / 2;
            effects.push({ kind: "push", slot, x: ((spot.x - at.x) / (off || 1)) * walkerPush, y: ((spot.y - at.y) / (off || 1)) * walkerPush }, { kind: "sound", name: "bump", slot });
        }
    }
};

const rings = { dancers: "match", rain: "splash", dog: "spawn", toast: "cheer", gust: "glide", double: "star" } as const;
const helps = (kind: Happening["kind"]): boolean => kind === "toast" || kind === "double";
const happen = (game: DontSpillGame, now: number, effects: Effect[]) => {
    const next = game.happens[game.told];
    if (next && now >= next.at - toldAhead - lead) {
        game.told += 1;
        if (!helps(next.kind)) effects.push({ kind: "sound", name: "whistle", at: next.at - toldAhead });
    }
    for (const { kind, at } of game.happens) {
        if (now < at - lead || now >= at + happenings[kind]) continue;
        if (kind === "double" && now >= at && (game.double === null || !(game.double in game.lit))) game.double = Number(pick(game.random, Object.keys(game.lit)));
        if (game.happened.includes(kind)) continue;
        game.happened.push(kind);
        effects.push({ kind: "sound", name: rings[kind], at });
        if (kind === "toast") for (const table of game.tables.keys()) game.lit[table] ??= at;
    }
    if (game.double !== null && !isOn(game.happens, "double", now)) game.double = null;
};

const pour = (game: DontSpillGame, slot: number, spot: Point, now: number, effects: Effect[]) => {
    if (game.trays[slot]?.glasses !== glassesMost) {
        game.trays[slot] = { at: Math.round(now), glasses: glassesMost, tippedAt: null };
        effects.push({ kind: "sound", name: "ding", slot });
    }
    game.sloshes[slot] = stillAt(spot, now);
};

const carry = (game: DontSpillGame, slot: number, spot: Point, now: number, effects: Effect[]) => {
    const tray = game.trays[slot];
    const slosh = (game.sloshes[slot] = sloshOn(game.sloshes[slot] ?? stillAt(spot, now), spot, now));
    const { x, y } = tiltOf(slosh, isOn(game.happens, "gust", now));
    if (tray.glasses && Math.hypot(x, y) > 1 && now >= (tray.tippedAt ?? -Infinity) + tipEvery) {
        Object.assign(tray, { glasses: tray.glasses - 1, tippedAt: Math.round(now) });
        game.puddles.push({ x: Math.round(spot.x), y: Math.round(spot.y), at: Math.round(now), glass: tray.glasses });
        effects.push({ kind: "sound", name: "splash", slot });
    }
};

const sea = { horizon: 112, shore: 172 };
const sun = { x: 1290, y: sea.horizon + 4 };

interface Look {
    sky: readonly [string, string, string];
    night?: true;
    tiles: readonly string[];
    chair: string;
    cloth: string;
    dots: string;
}

const looks: readonly Look[] = [
    { sky: [terrain.slate, terrain.bloom, terrain.sand], tiles: [terrain.slate, terrain.cliff, terrain.slate, terrain.ruin], chair: terrain.tile, cloth: terrain.rock, dots: terrain.crag },
    { sky: [terrain.shade, terrain.water, terrain.slate], night: true, tiles: [terrain.tile, terrain.ruin, terrain.timber, terrain.tile], chair: terrain.slate, cloth: terrain.slab, dots: terrain.tile },
    { sky: [terrain.macaw, terrain.glaze, terrain.bloom], tiles: [terrain.canopy, terrain.reed, terrain.ice, terrain.pine], chair: terrain.gold, cloth: terrain.rock, dots: terrain.frond },
    { sky: [terrain.cliff, terrain.tile, terrain.sand], tiles: [terrain.trunk, terrain.ruin, terrain.lane, terrain.timber], chair: terrain.macaw, cloth: terrain.slab, dots: terrain.macaw },
];

const paintSea = (context: Paint, { sky, night }: Look) => {
    context.fillStyle = fadeDown(context, 0, sea.horizon, ...sky);
    context.fillRect(0, 0, boardWidth, sea.horizon);
    if (night) {
        stars(context, 9, 0, 0, boardWidth, sea.horizon - 8, 90);
        moon(context, sun.x, 74, 28);
    } else {
        drawGlow(context, sun.x, sun.y, 330, terrain.lava);
        disc(context, colours.warning, sun.x, sun.y, 44);
    }
    castShadows(context, 0);
    for (const [x, y, size] of [[520, 84, 0.9], [760, 60, 0.6], [1060, 92, 0.8], [1560, 78, 1], [1800, 96, 0.7]]) cloud(context, alpha(terrain.plaster, 0.6), x, y, size);
    shape(context, terrain.cliff, [[150, 128], [230, 84], [330, 66], [430, 92], [560, 116], [640, 128]], 40);
    shape(context, terrain.bank, [[1640, 128], [1740, 96], [1830, 78], [1960, 70], [1960, 128]], 40);
    castShadows(context);
    block(context, terrain.cap, 1822, 34, 14, 48, 4);
    block(context, terrain.tile, 1822, 48, 14, 12, 2);
    block(context, terrain.tile, 1818, 24, 22, 12, 5);
    context.fillStyle = fadeDown(context, sea.horizon, sea.shore, terrain.surf, terrain.shallows, terrain.water);
    context.fillRect(0, sea.horizon, boardWidth, sea.shore - sea.horizon + 10);
    for (let glitter = 0; glitter < 9; glitter++) block(context, alpha(night ? terrain.cap : colours.warning, 0.7 - glitter * 0.06), sun.x - 46 + glitter * 2, sea.horizon + 3 + glitter * 7, 92 - glitter * 4, 3, 2);
};

const paintRail = (context: Paint) => {
    block(context, terrain.slab, 0, 188, boardWidth, 14, 4);
    for (let x = 10; x < boardWidth; x += 30) {
        block(context, terrain.plaster, x, 154, 10, 36, 4);
        disc(context, terrain.plaster, x + 5, 174, 8, 10);
    }
    block(context, terrain.capShade, -10, 146, boardWidth + 20, 13, 6);
    for (let x = 330; x < boardWidth; x += 390) {
        block(context, terrain.slab, x - 17, 140, 34, 62, 5);
        block(context, terrain.capShade, x - 22, 134, 44, 10, 5);
        disc(context, terrain.tile, x, 122, 18, 14);
        for (const [along, up, tone] of [[-12, 112, terrain.frond], [12, 112, terrain.leaf], [0, 106, terrain.frond], [-7, 103, terrain.tile], [8, 105, terrain.lava], [1, 98, terrain.tile]] as const) disc(context, tone, x + along, up, 9, 8);
    }
};

const paintFloor = (context: Paint, { tiles }: Look) => {
    const random = seeded(23);
    castShadows(context, 0);
    block(context, terrain.shade, 0, sea.shore + 24, boardWidth, boardHeight, 0);
    const size = 88;
    for (let row = 0; row < 11; row++) {
        for (let column = -1; column < 23; column++) {
            const [x, y] = [column * size + (row % 2) * (size / 2), 200 + row * size];
            block(context, alpha(pick(random, tiles), between(random, 0.4, 0.62)), x + 2, y + 2, size - 4, size - 4, 10);
        }
    }
    context.strokeStyle = alpha(terrain.gold, alphas.faded);
    for (const [inset, width] of [[22, strokes.ring], [34, strokes.hair]]) {
        context.lineWidth = width;
        frame(context, room.left + 100 + inset, room.top + inset, room.right - room.left - 100 - inset * 2, room.bottom - room.top - inset * 2, 60 - inset);
    }
    castShadows(context);
};

const person = (context: Paint, x: number, y: number, shirt: string, hair: string, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    disc(context, shirt, 0, 0, 13, 24);
    for (const side of [-1, 1]) line(context, shirt, 9, [[2, side * 19], [16, side * 22], [24, side * 12]]);
    disc(context, terrain.thatch, 2, 0, 12, 12);
    disc(context, hair, -2, 0, 12, 12.5);
    context.restore();
};

const drinks = [colours.warning, terrain.bloom, terrain.leaf, terrain.lava, terrain.macaw];

const paintTray = (context: Paint, x: number, y: number) => {
    disc(context, terrain.drift, x, y, 25);
    disc(context, terrain.rock, x, y, 21);
    for (const [glass, drink] of drinks.entries()) {
        const [glassX, glassY] = [x + Math.cos(glass * 1.257) * 12, y + Math.sin(glass * 1.257) * 12];
        disc(context, terrain.cap, glassX, glassY, 6);
        disc(context, drink, glassX, glassY, 4.4);
    }
};

const paintBar = (context: Paint) => {
    const random = seeded(41);
    const [from, to] = [room.top, room.bottom];
    block(context, terrain.timber, -20, from, 100, to - from, 8);
    for (let bottle = 0; bottle < 46; bottle++) {
        const [x, y] = [bottle % 2 ? 34 : 14, from + 22 + Math.floor(bottle / 2) * 33];
        const tone = pick(random, [terrain.frond, terrain.tile, terrain.canopy, terrain.macaw, terrain.trunk, terrain.sail]);
        block(context, tone, x - 9, y - 7, 15, 14, 5);
        block(context, tone, x + 4, y - 3, 9, 6, 3);
        block(context, alpha(terrain.cap, 0.35), x - 6, y - 5, 9, 3, 1.5);
    }
    block(context, terrain.shade, 52, from, 62, to - from, 0);
    for (const [y, turn] of [[360, 0.1], [610, -0.15], [850, 0.2]]) person(context, 80, y, terrain.cap, y === 610 ? terrain.timber : terrain.trunk, turn);
    block(context, terrain.trunk, 112, from - 4, 58, to - from + 8, 14);
    block(context, terrain.plank, 112, from - 4, 49, to - from + 8, 14);
    for (const grain of [124, 136, 150]) line(context, alpha(terrain.trunk, 0.5), strokes.hair, [[grain, from + 14], [grain + 3, (from + to) / 2], [grain, to - 14]]);
    for (let y = from + 60; y < to - 30; y += 110) paintTray(context, 138, y);
    for (let y = from + 115; y < to - 30; y += 110) {
        disc(context, terrain.slab, 134, y, 8);
        disc(context, y % 220 < 110 ? terrain.leaf : terrain.gold, 146, y + 12, 6);
    }
};

const paintTable = (context: Paint, { chair: seat, cloth, dots }: Look, { x, y }: Point, turn: number) => {
    shade(context, x, y + 3, tableRadius * 1.1);
    for (let chair = 0; chair < 4; chair++) {
        context.save();
        context.translate(x, y);
        context.rotate(turn + (chair * Math.PI) / 2);
        block(context, terrain.trunk, 30, -19, 28, 38, 11);
        block(context, seat, 30, -15, 20, 30, 9);
        context.restore();
    }
    disc(context, terrain.crag, x, y, 45);
    disc(context, cloth, x, y, 41);
    for (let fold = 0; fold < 14; fold++) {
        const at = (reach: number): Spot => [x + Math.cos(turn + fold * 0.449) * reach, y + Math.sin(turn + fold * 0.449) * reach];
        line(context, alpha(dots, alphas.others), strokes.thin, [at(31), at(42)]);
    }
    disc(context, terrain.drift, x, y, 10);
    disc(context, terrain.crag, x, y, 7);
};

const paintStage = (context: Paint) => {
    const { x, y, radius } = stage;
    context.save();
    context.beginPath();
    context.rect(0, 0, boardWidth, boardHeight);
    context.clip();
    for (const [tone, reach] of [[terrain.trunk, radius], [terrain.gold, radius - 9], [terrain.trunk, radius - 13], [terrain.plank, radius - 17]] as const) disc(context, tone, x, y, reach);
    castShadows(context, 0);
    for (let board = 1; board < 9; board++) ring(context, alpha(terrain.trunk, 0.5), strokes.hair, x, y, board * 20);
    castShadows(context);
    shape(context, colours.chrome, [[1806, 730], [1880, 712], [1912, 746], [1902, 800], [1848, 808], [1812, 790]], 26);
    block(context, terrain.sail, 1800, 736, 14, 56, 4);
    for (let key = 0; key < 8; key++) block(context, colours.chrome, 1800, 740 + key * 6.4, 8, 3, 1);
    for (const [drumX, drumY, reach] of [[1834, 912, 17], [1866, 940, 22], [1832, 954, 14]]) {
        disc(context, terrain.tile, drumX, drumY, reach);
        disc(context, terrain.cap, drumX, drumY, reach - 4);
    }
    disc(context, terrain.gold, 1846, 978, 13);
    context.restore();
};

const pots: Spot[] = [[1884, 300], [1880, 452], [1886, 606], [1884, 1056]];
const paintPots = (context: Paint) => {
    block(context, terrain.slab, 0, room.bottom, boardWidth, 16, 6);
    block(context, terrain.slab, room.right, room.top, 12, room.bottom - room.top, 6);
    block(context, terrain.crown, 0, room.bottom + 14, boardWidth, boardHeight, 0);
    block(context, terrain.crown, room.right + 10, room.top, boardWidth, room.bottom - room.top, 0);
    const random = seeded(3);
    castShadows(context, 0);
    for (let leaf = 0; leaf < 1700; leaf++) {
        const [x, y] = leaf % 3 ? [random() * boardWidth, between(random, room.bottom + 18, boardHeight)] : [between(random, room.right + 16, boardWidth), between(random, room.top, boardHeight)];
        disc(context, alpha(leaf % 41 ? pick(random, [terrain.frond, terrain.leaf, terrain.canopy]) : terrain.bloom, alphas.soft), x, y, between(random, 5, 12), between(random, 4, 8), random() * 3);
    }
    castShadows(context);
    for (const [x, y] of pots) {
        block(context, terrain.tile, x - 24, y - 12, 48, 38, [6, 6, 17, 17]);
        block(context, terrain.tile, x - 28, y - 19, 56, 12, 6);
        palm(context, x, y - 14, 1.9);
    }
};

const paintCentre = (context: Paint, { kind, wall }: Centre) => {
    if (!wall) return;
    const random = seeded(19);
    if (wall.radius !== undefined) {
        const { x, y, radius } = wall;
        shade(context, x, y + 3, radius * 1.12);
        for (const [tone, reach] of [[terrain.crag, radius], [terrain.slab, radius - 4], [terrain.crag, radius - 15], [terrain.pool, radius - 18]] as const) disc(context, tone, x, y, reach);
        for (let stone = 0; stone < 18; stone++) line(context, alpha(terrain.crag, alphas.others), strokes.hair, [[x + Math.cos(stone * 0.349) * (radius - 14), y + Math.sin(stone * 0.349) * (radius - 14)], [x + Math.cos(stone * 0.349) * (radius - 5), y + Math.sin(stone * 0.349) * (radius - 5)]]);
        castShadows(context, 0);
        disc(context, alpha(terrain.shallows, 0.8), x - 8, y - 8, radius * 0.6, radius * 0.5);
        castShadows(context);
        if (kind === "fountain") for (const [tone, reach] of [[terrain.crag, 33], [terrain.slab, 30], [terrain.shallows, 22], [terrain.slab, 9]] as const) disc(context, tone, x, y, reach);
        else for (const [aside, down, reach] of [[-42, -30, 19], [38, -38, 15], [30, 36, 21], [-34, 40, 14], [-4, 58, 11]]) {
            disc(context, terrain.frond, x + aside, y + down, reach, reach * 0.9);
            if (reach > 14) for (const petal of [0, 1.26, 2.51, 3.77, 5.03]) disc(context, terrain.bloom, x + aside + Math.cos(petal) * 5, y + down + Math.sin(petal) * 5, 5);
        }
        return;
    }
    const { x, y, width, height } = wall;
    shade(context, x + width / 2, y + height / 2, width * 0.58, height * 0.6);
    block(context, terrain.slab, x, y, width, height, 26);
    block(context, terrain.crag, x + 7, y + 7, width - 14, height - 14, 20);
    block(context, terrain.crown, x + 9, y + 9, width - 18, height - 18, 18);
    castShadows(context, 0);
    for (let leaf = 0; leaf < (width * height) / 90; leaf++) disc(context, alpha(pick(random, [terrain.frond, terrain.leaf, terrain.canopy]), alphas.others), between(random, x + 18, x + width - 18), between(random, y + 18, y + height - 18), between(random, 5, 11), between(random, 4, 8), random() * 3);
    castShadows(context);
    for (let flower = 0; flower < (kind === "flowers" ? 26 : 7); flower++) {
        const [flowerX, flowerY, tone] = [between(random, x + 24, x + width - 24), between(random, y + 24, y + height - 24), pick(random, [terrain.bloom, terrain.tile, terrain.gold, terrain.plaster])];
        for (const petal of [0, 1.26, 2.51, 3.77, 5.03]) disc(context, tone, flowerX + Math.cos(petal) * 6, flowerY + Math.sin(petal) * 6, 5.5);
        disc(context, terrain.timber, flowerX, flowerY, 3);
    }
};

const strings: readonly (readonly [Spot, Spot, number])[] = [[[40, 96], [430, 92], 46], [[430, 92], [820, 96], 44], [[820, 96], [1210, 92], 46], [[1210, 92], [1600, 96], 44], [[1600, 96], [1920, 84], 40]];

const paintTerrace = (context: Paint, look: Look, centre: Centre, tables: readonly Point[]) => {
    flood(context, terrain.shade);
    paintFloor(context, look);
    paintSea(context, look);
    paintRail(context);
    paintPots(context);
    paintStage(context);
    paintBar(context);
    context.fillStyle = "rgba(40, 24, 74, 0.3)";
    context.fillRect(0, 203, boardWidth, boardHeight);
    for (const { x, y } of tables) drawGlow(context, x, y, 190, terrain.lane);
    for (const y of [330, 590, 850]) drawGlow(context, 150, y, 260, terrain.gold);
    drawGlow(context, 1840, 840, 280, terrain.gold);
    paintCentre(context, centre);
    for (const [place, table] of tables.entries()) paintTable(context, look, table, place * 0.7);
    for (const post of [430, 820, 1210, 1600]) line(context, colours.chrome, 7, [[post, 92], [post, 198]]);
    for (const [from, to, sag] of strings) bulbs(context, from, to, sag, 9, from[0]);
    vignette(context, 0.35);
};

const drawEvening = (context: Paint, now: number) => {
    for (let glitter = 0; glitter < 22; glitter++) {
        const shine = Math.sin(now / 520 + glitter * 2.4);
        if (shine > 0) block(context, alpha(glitter % 3 ? terrain.cap : colours.warning, shine * 0.55), ((glitter * 397) % 1500) + 260 + Math.sin(now / 1700 + glitter) * 12, sea.horizon + 8 + ((glitter * 13) % 28), 26 * shine, 3, 2);
    }
    for (const [x, pace, size] of [[700, 0.004, 1], [980, -0.003, 0.75]]) {
        const [boatX, boatY] = [x + ((now * pace) % 60), sea.horizon + 14 * size + Math.sin(now / 900 + x) * 1.5];
        shape(context, terrain.trunk, [[boatX - 19 * size, boatY], [boatX + 20 * size, boatY], [boatX + 12 * size, boatY + 9 * size], [boatX - 12 * size, boatY + 9 * size]], 5);
        shape(context, terrain.cap, [[boatX + 2, boatY - 36 * size], [boatX + 17 * size, boatY - 4], [boatX + 2, boatY - 4]], 5);
        shape(context, terrain.plaster, [[boatX - 2, boatY - 30 * size], [boatX - 2, boatY - 4], [boatX - 13 * size, boatY - 4]], 5);
    }
    const beat = now / 260;
    person(context, 1780 + Math.sin(beat / 2) * 1.5, 764, terrain.sail, terrain.trunk, Math.sin(beat) * 0.08);
    person(context, 1890, 910 + Math.cos(beat / 2) * 2, terrain.slate, terrain.timber, Math.PI + Math.sin(beat) * 0.14);
    context.save();
    context.translate(1762, 862);
    context.rotate(Math.sin(beat / 2) * 0.06);
    disc(context, terrain.trunk, 0, 14, 17, 21);
    disc(context, terrain.trunk, 0, -8, 13, 15);
    line(context, terrain.timber, 6, [[0, 18], [0, -44]]);
    context.restore();
    person(context, 1786, 862, terrain.plaster, terrain.timber, Math.PI - Math.sin(beat) * 0.1);
    for (const [place, [x, y]] of ([[1738, 800], [1742, 914], [1812, 1000], [1806, 676]] as const).entries()) drawGlow(context, x, y, 34 + 6 * Math.sin(now / 500 + place * 2), colours.warning);
};

const drawLit = (context: Paint, { x, y }: Point, share: number, now: number, drawTable?: () => void) => {
    const grown = smooth(share);
    if (grown <= 0) return;
    const pulse = 0.5 + 0.5 * Math.sin(now / 260 + x);
    context.globalAlpha = grown;
    drawGlow(context, x, y, 150 + pulse * 16, colours.warning);
    drawZone(context, x, y, (serveReach - runnerRadius) * (0.8 + 0.2 * grown), alpha(colours.warning, alphas.soft + pulse * 0.3), alpha(colours.warning, 0.1), strokes.ring);
    if (drawTable) {
        drawTable();
        context.globalAlpha = 1;
        return;
    }
    context.fillStyle = domed(context, `color-mix(in srgb, ${colours.warning} 22%, white)`, x, y, 45);
    context.beginPath();
    context.arc(x, y, 45, 0, Math.PI * 2);
    context.fill();
    block(context, terrain.gold, x - 12, y + 3, 24, 8, 4);
    context.fillStyle = domed(context, colours.warning, x, y - 6, 15);
    context.beginPath();
    context.roundRect(x - 12, y - 19, 24, 24, 11);
    context.fill();
    disc(context, "#ffffff", x, y - 5 - pulse, 4.5, 7.5 + Math.sin(now / 80 + y));
    context.globalAlpha = 1;
};

const drawPuddle = (context: Paint, { x, y, at, glass }: Puddle, now: number) => {
    const age = now - at;
    const grown = ease(age / 260);
    if (grown <= 0) return;
    const size = 24 * grown;
    context.globalAlpha = clamp((puddleFor - age) / dryFor, 0, 1);
    if (drawSpill(context, glass, x, y, grown)) {
        context.globalAlpha = 1;
        return;
    }
    context.globalAlpha *= alphas.soft;
    pool(context, drinks[glass], [[x - size, y + 4], [x - size * 0.4, y - size * 0.55], [x + size * 0.5, y - size * 0.45], [x + size * 1.1, y + 3], [x + size * 0.45, y + size * 0.6], [x - size * 0.5, y + size * 0.5]]);
    context.beginPath();
    for (let drop = 0; drop < 7; drop++) {
        const [dropX, dropY, reach] = [x + Math.cos(drop * 0.9) * size * (1.2 + (drop % 3) * 0.25), y + Math.sin(drop * 0.9) * size * (0.9 + (drop % 3) * 0.2), 3.5 - (drop % 3)];
        context.moveTo(dropX + reach, dropY);
        context.arc(dropX, dropY, reach, 0, Math.PI * 2);
    }
    context.fill();
    disc(context, "#ffffff", x - size * 0.3, y - size * 0.12, size * 0.22, size * 0.09, -0.3);
    context.globalAlpha = 1;
};

const glassSpots: Spot[] = [[0, 3], [-30, 0], [30, 0], [-16, -8], [16, -8]];
const trayAbove = 64;
const drawTray = (context: Paint, { x, y }: Point, { glasses, at, tippedAt }: Tray, tilt: Point, slot: number, now: number) => {
    const lean = clamp(tilt.x, -1.4, 1.4);
    const shown = ease((now - at) / fadeFor);
    const [trayX, trayY] = [x - lean * 7, y - trayAbove - clamp(tilt.y, -1.4, 1.4) * 4];
    aloft(context, trayX, trayY, 46 * shown, trayAbove, 0.4);
    line(context, lookOf(slot).colour, 8, [[x, y - 14], [x - lean * 2, y - 34], [trayX, trayY + 7]]);
    context.save();
    context.translate(trayX, trayY);
    context.rotate(-lean * 0.2);
    context.scale(shown, shown);
    const isKept = drawHandTray(context, glasses, lean);
    if (!isKept) shade(context, 0, 6, 50, 15, 0, 0.35);
    if (!isKept) {
        disc(context, terrain.crag, 0, 3, 51, 17);
        context.fillStyle = domed(context, terrain.drift, 0, 0, 50);
        context.beginPath();
        context.ellipse(0, 0, 51, 16, 0, 0, Math.PI * 2);
        context.fill();
    }
    for (const glass of isKept ? [glasses] : [3, 4, 1, 2, 0]) {
        const fallen = glass < glasses ? 0 : glass === glasses && tippedAt !== null ? (now - tippedAt) / fallFor : 1;
        if (fallen >= 1 || glass >= glassesMost) continue;
        const [alongX, alongY] = glassSpots[glass];
        const side = glass % 2 ? -1 : 1;
        context.save();
        context.globalAlpha = 1 - fallen ** 3;
        context.translate(alongX + side * fallen * 34, alongY + fallen ** 2 * 74);
        context.rotate(side * fallen * 2.6);
        if (isKept && drawTumbler(context, glass, 0, 0)) {
            context.restore();
            continue;
        }
        block(context, alpha("#ffffff", alphas.soft), -8, -31, 16, 32, [5, 5, 7, 7]);
        context.fillStyle = drinks[glass];
        context.beginPath();
        context.moveTo(-6, -21 - lean * 6);
        context.lineTo(6, -21 + lean * 6);
        context.lineTo(5.5, -4);
        context.quadraticCurveTo(0, 0, -5.5, -4);
        context.fill();
        block(context, alpha("#ffffff", alphas.others), -5, -28, 2.5, 20, 1);
        context.restore();
    }
    context.restore();
};

const drawServing = (context: Paint, { slot, x, y, at, glasses, worth }: Serving, now: number) => {
    const age = now - at;
    const { colour } = lookOf(slot);
    context.globalAlpha = clamp((servedFor - age) / 400, 0, 1);
    for (let glass = 0; glass < glasses; glass++) {
        const [glassX, glassY] = [x + Math.cos(glass * 1.257 - 1.57) * 27, y + Math.sin(glass * 1.257 - 1.57) * 27];
        const size = 8 * ease((age - glass * 50) / 160);
        if (size <= 0 || drawTumbler(context, glass, glassX, glassY, size / 17)) continue;
        disc(context, "#ffffff", glassX, glassY, size);
        disc(context, drinks[glass], glassX, glassY, size * 0.74);
    }
    context.globalAlpha = 1;
    const share = age / popFor;
    for (let spark = 0; spark < 12 && share >= 0 && share < 1; spark++) glint(context, alpha(spark % 2 ? colours.warning : colour, 1 - share), x + Math.cos(spark * 0.524) * (40 + 60 * ease(share)), y + Math.sin(spark * 0.524) * (40 + 60 * ease(share)), 13 * (1 - share * 0.6));
    drawPop(context, `+${worth}`, x, y - tableRadius, age, colour);
};

const litIn = 260;
const ballAhead = 380;
const shownOf = ({ path, dog }: Walker, now: number): number => ease(Math.min(now - path[0][2], Math.min(path.at(-1)![2], path[0][2] + happenings[dog ? "dog" : "dancers"]) - now) / 300);
const drawCouple = (context: Paint, { x, y }: Point, place: number, grown: number, now: number, look: number | null) => {
    if (look !== null) {
        context.globalAlpha = grown;
        drawPair(context, look, { x, y }, place, now / 420 + place * 2);
        context.globalAlpha = 1;
        return;
    }
    const [shirt, dress, hair] = ([[terrain.cap, terrain.bloom, terrain.timber], [terrain.drift, terrain.lava, terrain.trunk], [terrain.sail, terrain.macaw, terrain.timber]] as const)[place % 3];
    context.save();
    context.translate(x, y);
    context.scale(grown, grown);
    context.rotate(now / 420 + place * 2);
    shade(context, 0, 0, 50, 46, 0, 0.4);
    const flare = 27 + Math.sin(now / 210) * 1.5;
    disc(context, domed(context, dress, 14, 0, 29), 14, 0, flare, 29);
    for (let fold = 0; fold < 11; fold++) line(context, alpha("#ffffff", alphas.soft), strokes.hair, [[14 + Math.cos(fold * 0.571) * 15, Math.sin(fold * 0.571) * 15], [14 + Math.cos(fold * 0.571) * (flare - 3), Math.sin(fold * 0.571) * 26]]);
    person(context, -19, 0, shirt, hair, 0);
    person(context, 14, 0, dress, terrain.thatch, Math.PI);
    context.restore();
};

const drawDog = (context: Paint, walker: Walker, spot: Point | null, now: number, look: number | null) => {
    const ball = walkerAt(walker, now + ballAhead);
    const ahead = walkerAt(walker, now + 120) ?? walkerAt(walker, now + 20) ?? spot;
    if (look !== null) return drawHound(context, look, spot, ball, spot && ahead ? Math.atan2(ahead.y - spot.y, ahead.x - spot.x) : 0, now, shownOf(walker, now), shownOf(walker, now + ballAhead));
    if (ball) {
        const [ballX, ballY] = [ball.x, ball.y - Math.abs(Math.sin(now / 130)) * 16];
        shade(context, ball.x, ball.y + 8, 13, 7);
        disc(context, domed(context, colours.good, ballX, ballY, 11), ballX, ballY, 11);
        line(context, "#ffffff", strokes.hair, [[ballX - 8, ballY - 5], [ballX, ballY - 1], [ballX + 8, ballY - 5]]);
    }
    if (!spot || !ahead) return;
    const run = Math.sin(now / 45);
    context.save();
    context.translate(spot.x, spot.y);
    context.rotate(Math.atan2(ahead.y - spot.y, ahead.x - spot.x));
    shade(context, -6, 2, 44, 24);
    line(context, terrain.trunk, 8, [[-30, 0], [-42, Math.sin(now / 60) * 9], [-50, Math.sin(now / 60) * 14]]);
    for (const [along, side, way] of [[16, -1, 1], [16, 1, -1], [-22, -1, -1], [-22, 1, 1]]) disc(context, terrain.sail, along + run * way * 9, side * 15, 9, 6);
    disc(context, domed(context, terrain.thatch, -6, 0, 30), -6, 0, 30, 17);
    disc(context, terrain.trunk, -14, -5, 12, 9);
    line(context, terrain.tile, 7, [[16, -12], [18, 0], [16, 12]]);
    disc(context, domed(context, terrain.thatch, 28, 0, 16), 28, 0, 15, 14);
    for (const side of [-1, 1]) {
        disc(context, terrain.trunk, 23, side * 14, 10, 6, side * 0.5 + run * 0.2 * side);
        disc(context, colours.chrome, 33, side * 6, 2.5);
    }
    disc(context, terrain.sail, 39, 0, 7, 7);
    disc(context, colours.chrome, 44, 0, 3.5);
    context.restore();
};

const drawWeather = (context: Paint, { happens }: DontSpillView, now: number) => {
    for (const { kind, at } of happens) {
        const age = now - at;
        if ((kind !== "rain" && kind !== "gust") || age < -600 || age > happenings[kind]) continue;
        const strength = clamp(Math.min((age + 600) / 600, (happenings[kind] - age) / 600), 0, 1);
        context.globalAlpha = strength;
        if (kind === "rain") {
            flood(context, "rgba(40, 70, 120, 0.22)");
            for (let drop = 0; drop < 26; drop++) {
                const grown = (now / 700 + drop * 0.37) % 1;
                const turn = Math.floor(now / 700 + drop * 0.37) * 7 + drop;
                ring(context, alpha(colours.accent, 0.6 * (1 - grown)), strokes.hair, room.left + 40 + ((turn * 397) % 1600), room.top + 30 + ((turn * 211) % 700), 6 + grown * 24, 4 + grown * 14);
            }
            context.beginPath();
            for (let streak = 0; streak < 130; streak++) {
                const fall = (now * (1.5 + (streak % 5) * 0.12) + streak * 173) % 1180;
                const x = ((streak * 271) % 2040) - fall * 0.16;
                context.moveTo(x, fall - 60);
                context.lineTo(x - 6, fall - 24);
            }
            context.strokeStyle = alpha(colours.accent, alphas.soft);
            context.lineWidth = strokes.hair;
            context.stroke();
        } else {
            context.beginPath();
            for (let gust = 0; gust < 13; gust++) {
                const x = ((now * (1.3 + (gust % 4) * 0.16) + gust * 431) % 2500) - 400;
                const y = room.top + 30 + ((gust * 263) % 720);
                context.moveTo(x, y);
                context.bezierCurveTo(x + 90, y - 22, x + 180, y + 22, x + 280, y - 4);
            }
            context.strokeStyle = alpha("#ffffff", alphas.soft);
            context.lineWidth = strokes.thin;
            context.stroke();
            for (let leaf = 0; leaf < 16; leaf++) {
                const [x, y, turn] = [((now * (0.9 + (leaf % 5) * 0.12) + leaf * 337) % 2200) - 140, room.top + 20 + ((leaf * 197) % 740) + Math.sin(now / 160 + leaf) * 18, now / 130 + leaf];
                if (!drawPetal(context, leaf, x, y, turn)) disc(context, leaf % 3 ? terrain.leaf : terrain.gold, x, y, 11, 5, turn);
            }
        }
        context.globalAlpha = 1;
    }
};

const told = { dancers: "Dancers", rain: "Rain", dog: "Loose Dog", toast: "Toast", gust: "Gust", double: "Double Table" } as const;
const drawTold = (context: Paint, { happens }: DontSpillView, now: number) => {
    for (const { kind, at } of happens) drawSoon(context, told[kind], at - now, toldAhead, helps(kind) ? colours.tonal : undefined);
};

const drawHappenings = (context: Paint, { centre, walkers, double, tables }: DontSpillView, now: number, look: number | null) => {
    if (centre.kind === "fountain" && centre.wall && look !== null) drawJets(context, centre.wall, look, now);
    else if (centre.kind === "fountain" && centre.wall) {
        const { x, y } = centre.wall;
        for (const wave of [0, 0.5]) {
            const grown = (now / 1600 + wave) % 1;
            ring(context, alpha(terrain.cap, 0.6 * (1 - grown)), strokes.hair, x, y, 22 + grown * 42);
        }
        for (let drop = 0; drop < 10; drop++) {
            const fall = (now / 800 + drop * 0.31) % 1;
            disc(context, alpha(terrain.cap, 0.9 - fall * 0.5), x + Math.cos(drop * 0.63) * fall * 46, y + Math.sin(drop * 0.63) * fall * 46 - Math.sin(fall * Math.PI) * 24, 3.5);
        }
    }
    for (const [place, walker] of walkers.entries()) {
        const spot = walkerAt(walker, now);
        if (walker.dog) drawDog(context, walker, spot, now, look);
        else if (spot) drawCouple(context, spot, place, shownOf(walker, now), now, look);
    }
    for (const [table, { x, y }] of tables.entries()) {
        const share = smooth(glideOf(`double table ${table}`, table === double, now, litIn));
        if (!share) continue;
        context.globalAlpha = share;
        ring(context, colours.warning, strokes.bold, x, y, tableRadius + 22 + Math.sin(now / 150) * 4);
        for (let spark = 0; spark < 6; spark++) glint(context, colours.warning, x + Math.cos(now / 900 + spark * 1.05) * 84, y + Math.sin(now / 900 + spark * 1.05) * 84, 11);
        drawPlate(context, "x2", x, y - 72, 28, colours.warningTonal);
        context.globalAlpha = 1;
    }
};

const seen = new Map<number, { taken: number; slosh: Slosh }>();
const sloshSeen = (slot: number, spot: Point, tray: Tray, now: number): Slosh => {
    const last = seen.get(slot);
    const slosh = !last || last.taken !== tray.at || now < last.slosh.at || now > last.slosh.at + 500 || atBar(spot) ? stillAt(spot, now) : sloshOn(last.slosh, spot, now);
    seen.set(slot, { taken: tray.at, slosh });
    return slosh;
};

const drawWaiters = (context: Paint, view: DontSpillView, { positions, now, you }: DrawPage) => {
    for (const [key, spot] of yoursLast(positions, you)) {
        const slot = Number(key);
        const tray = view.trays[slot];
        if (!spot || !tray) continue;
        const tilt = tiltOf(sloshSeen(slot, spot, tray, now), isOn(view.happens, "gust", now));
        if (slot === you) {
            const share = Math.hypot(tilt.x, tilt.y);
            drawProgressRing(context, spot.x, spot.y, runnerRadius + ringGap, Math.max(0.02, share), share >= 1 ? colours.danger : share > 0.6 ? colours.warning : colours.good);
        }
        drawTray(context, spot, tray, tilt, slot, now);
    }
};

export default {
    id: "dontSpill",
    title: "Don't Spill",
    rules: ["Take a tray at the bar", "Serve the lit tables", "Sudden moves spill the drinks"],
    blurb: "Carry full glasses with a calm hand",
    track: "kitchen",
    mouse: "run",
    air: "notes",
    golden: "points",
    level: true,

    start: (slots, random, goAt) => {
        const centre = layCentre(random);
        const tables = layTables(random, centre);
        const walls = wallsOf({ tables, centre });
        const happens = shuffle(random, Object.keys(happenings) as Happening["kind"][]).slice(0, 3).map((kind, place) => ({ kind, at: Math.round(goAt) + [10000, 29000, 48000][place] + whole(random, 0, 3000) }));
        const game: DontSpillGame = {
            random,
            slots,
            endsAt: goAt + length,
            starts: Object.fromEntries(shuffle(random, slots).map((slot, place) => [slot, { x: room.left + 190 + (slots.length > 8 ? (place % 2) * 90 - 45 : 0), y: Math.round(room.top + ((place + 0.5) * (room.bottom - room.top)) / slots.length) }])),
            look: whole(random, 0, looks.length - 1),
            centre,
            tables,
            happens,
            walkers: happens.flatMap(({ kind, at }) => (kind === "dog" ? [strollOf(random, walls, at, true)] : kind === "dancers" ? [0, 1, 2].map(() => strollOf(random, walls, at, false)) : [])),
            double: null,
            happened: [],
            told: 0,
            lit: {},
            trays: {},
            servings: [],
            puddles: [],
            points: zeros(slots),
            sloshes: {},
            pauses: {},
            knocked: {},
            fullTrays: zeros(slots),
        };
        for (let table = litFor(slots.length); table > 0; table--) light(game, goAt);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        for (const { victim } of bump(game.slots.filter((slot) => !game.away?.has(slot)), positions, game.pauses, now, effects)) game.knocked[victim] = now + shoveStun;
        for (const slot of Object.keys(game.trays).map(Number)) if (!game.slots.includes(slot) || game.away?.has(slot)) delete game.trays[slot];
        const present = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        happen(game, now, effects);
        jostle(game, present, positions, now - mostBehind(lags, present, judgeMost), now, effects);
        for (const slot of present) {
            const spot = positions[slot]!;
            if (atBar(spot)) pour(game, slot, spot, now, effects);
            else if (game.trays[slot]) carry(game, slot, spot, now, effects);
        }
        for (const [key, litAt] of Object.entries(game.lit)) {
            const table = game.tables[Number(key)];
            const slot = now >= litAt ? nearestTo(table, present.filter((each) => game.trays[each]?.glasses), positions, serveReach) : null;
            if (slot === null) continue;
            const { glasses } = game.trays[slot];
            const worth = glasses * (game.double === Number(key) ? 2 : 1);
            game.points[slot] += worth;
            if (glasses === glassesMost) game.fullTrays[slot] += 1;
            delete game.trays[slot];
            delete game.lit[Number(key)];
            if (Object.keys(game.lit).length < litFor(game.slots.length)) light(game, now + relitAfter, Number(key));
            game.servings.push({ slot, x: table.x, y: table.y, at: Math.round(now), glasses, worth });
            effects.push({ kind: "sound", name: glasses === glassesMost ? "perfect" : "coin", slot });
        }
        if (game.servings.length) game.servings = game.servings.filter(({ at }) => now < at + servedFor);
        if (game.puddles.length) game.puddles = game.puddles.filter(({ at }) => now < at + puddleFor);
        for (const old of game.puddles.slice(0, -puddlesMost)) old.at = Math.min(old.at, Math.round(now) - puddleFor + dryFor);
    },

    view: ({ endsAt, starts, look, centre, tables, happens, walkers, double, lit, trays, servings, puddles, points }) => ({ endsAt, starts, look, centre, tables, happens, walkers, double, lit, trays, servings, puddles, points }),

    marks: knockedMarks,

    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], walls: wallsOf(view), ...(view.trays[slot] && { speed: carrySpeed }), ...(isOn(view.happens, "rain", now) && { slippery: true }) }),

    bot: (view, page) => {
        const tray = view.trays[page.slot];
        const last = (page.noticed?.get("dontSpill") ?? { x: page.at.x, y: page.at.y, now: page.now - 17 }) as Point & { now: number };
        page.noticed?.set("dontSpill", { ...page.at, now: page.now });
        if (!tray?.glasses) return { x: room.left - 60, y: page.at.y + (page.luck(`bar ${tray?.at ?? view.servings.length}`) - 0.5) * 120, dash: !tray && page.luck(`dash ${Math.floor(page.now / 1500)}`) < 0.2 };
        const key = tray.at;
        const goals = Object.entries(view.lit).filter(([, litAt]) => page.now > litAt + 200 + page.luck(`late ${litAt}`) * 400);
        const worthOf = ([table]: [string, number]) => apart(view.tables[Number(table)], page.at) * (0.5 + page.luck(`want ${key} ${table}`)) * (view.double === Number(table) ? 0.5 : 1);
        const goal = goals.sort((one, other) => worthOf(one) - worthOf(other))[0];
        if (!goal) return null;
        const table = view.tables[Number(goal[0])];
        const passed = clamp(page.now - last.now, 1, 250);
        const pace = (apart(page.at, last) / passed) * 1000;
        let [wayX, wayY] = [table.x - page.at.x, table.y - page.at.y];
        const off = Math.hypot(wayX, wayY) || 1;
        [wayX, wayY] = [wayX / off, wayY / off];
        const { wall } = view.centre;
        const walkers = view.walkers.flatMap((walker) => walkerAt(walker, page.now + 200) ?? []);
        const middle = !wall ? [] : wall.radius === undefined ? [{ x: wall.x + wall.width / 2, y: wall.y + wall.height / 2, radius: Math.max(wall.width, wall.height) / 2 }] : [wall];
        for (const other of [...view.tables.filter((each) => each !== table).map((each) => ({ ...each, radius: tableRadius })), ...middle, ...walkers.map((each) => ({ ...each, radius: walkerReach.couple })), stage]) {
            const [besideX, besideY] = [other.x - page.at.x, other.y - page.at.y];
            const [ahead, aside] = [besideX * wayX + besideY * wayY, besideX * wayY - besideY * wayX];
            const clear = other.radius + 46;
            if (ahead < 0 || ahead > 330 || ahead > off || Math.abs(aside) > clear) continue;
            const turn = (aside > 0 ? 1 : -1) * Math.min(1.2, (clear - Math.abs(aside)) / Math.max(60, ahead - 40));
            [wayX, wayY] = [wayX - wayY * turn, wayY + wayX * turn];
        }
        const want = Math.atan2(wayY, wayX);
        const was = pace > 60 ? Math.atan2(page.at.y - last.y, page.at.x - last.x) : want;
        const hasty = page.luck(`hasty ${key}`);
        const eased = isOn(view.happens, "gust", page.now) && page.luck(`eased ${key}`) < 0.7 ? 0.5 : 1;
        const most = (1.9 + hasty * 1.8) * eased * (passed / 1000);
        if (isOn(view.happens, "rain", page.now)) return { x: page.at.x + wayX * slideAhead, y: page.at.y + wayY * slideAhead };
        const turn = clamp(angleBetween(was, want), -most, most);
        const reach = Math.min(carrySpeed, Math.max(pace, 90) + (700 + hasty ** 2 * 1900) * eased * (passed / 1000)) * (passed / 1000);
        return { x: page.at.x + Math.cos(was + turn) * reach, y: page.at.y + Math.sin(was + turn) * reach };
    },

    draw: (context, view, page) => {
        const { now, you = -1 } = page;
        const isBuilt = drawTaverna(context, view, now);
        if (!isBuilt) {
            drawLayer(context, "dontSpill", JSON.stringify([view.look, view.centre, view.tables]), (layer) => paintTerrace(layer, looks[view.look], view.centre, view.tables), 1.8);
            drawEvening(context, now);
        }
        const empty = ease(glideOf("dontSpillBar", view.points[you] !== undefined && !view.trays[you]?.glasses, now));
        if (empty) {
            context.globalAlpha = empty * (0.6 + 0.4 * Math.sin(now / 220));
            block(context, colours.accent, room.left - 8, room.top, 8, room.bottom - room.top, 4);
            context.globalAlpha = 1;
        }
        for (const puddle of view.puddles) drawPuddle(context, puddle, now);
        for (const [table, spot] of view.tables.entries()) drawLit(context, spot, glideOf(`waiting table ${table}`, now >= (view.lit[table] ?? Infinity), now, litIn), now, isBuilt ? () => drawWaiting(context, view.look, table, spot, now) : undefined);
        for (const serving of view.servings) drawServing(context, serving, now);
        drawHappenings(context, view, now, isBuilt ? view.look : null);
        drawWaiters(context, view, page);
        drawWeather(context, view, now);
        drawTold(context, view, now);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Steady Hands",
        lines: ["Not a drop on the floor", "Walks like the tray is glued on"],
        lowest: false,
        entries: game.slots.filter((slot) => game.fullTrays[slot] > 0).map((slot) => ({ slot, value: game.fullTrays[slot], text: countText(game.fullTrays[slot], "Full Tray") })),
    }),
} satisfies MiniGame<DontSpillGame, DontSpillView>;

import type { BotMove, Control, DrawPage, Effect, Lags, MiniGame, MiniGameState, Point, Position, Positions, Random, Rectangle } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between, pick, seeded, whole } from "../Random.ts";
import { runnerRadius, touches, touchesAny } from "../Runner.ts";
import { block, disc, glint, line, type Paint, shape, smoke, type Spot, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawPop, drawShield, drawZone, ease, fadeFor, hudHeight, popFor, ringGap, strokes, terrain } from "../Theme.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// From Here To There And When, Settled At The Throw
export interface Pie extends Point {
    slot: number;
    toX: number;
    toY: number;
    at: number;
    until: number;
    cake?: true;
}

// A Pie In The Air, Judged Rival By Rival
export interface Thrown extends Pie {
    id: number;
    seen: { [slot: number]: number | undefined };
}

// Cream Where A Pie Ended, Its Points When It Hit
export interface Splat extends Point {
    slot: number;
    at: number;
    points?: number;
    cake?: true;
}

// A Cake Going Off, Judged Runner By Runner
export interface Burst extends Point {
    slot: number;
    at: number;
    judged: number[];
}

// The Way A Runner Last Moved, And From Where
export interface Aim extends Point {
    wayX: number;
    wayY: number;
}

export interface FoodFightGame extends MiniGameState {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };
    tables: Rectangle[];
    aims: { [slot: number]: Aim };
    signalled: { [slot: number]: boolean | undefined };
    nextId: number;
    pies: Thrown[];
    bursts: Burst[];
    splats: { [id: string]: Splat };
    cakeAt: number;
    cake: (Point & { born: number }) | null;

    // The First To Touch The Cake By Their Own Clock
    touched: { slot: number; at: number } | null;
    holding: { [slot: number]: true };

    // Each Runner's Last Hit, Stunned And Then Safe
    struck: { [slot: number]: number | undefined };
    points: BySlot;
    taken: BySlot;
}

export interface FoodFightView {
    endsAt: number;
    starts: { [slot: number]: Point };
    tables: Rectangle[];

    // Keyed By Id, So A Patch Carries New Ones
    pies: { [id: string]: Pie };
    splats: { [id: string]: Splat };
    cake: (Point & { born: number }) | null;
    holding: { [slot: number]: true };
    struck: { [slot: number]: number | undefined };
    points: BySlot;
}

export const length = 45000;
export const runSpeed = 560;
export const throwEvery = 900;

// Px/s And Px
export const flight = { speed: 1050, most: 680 };
export const pieRadius = 18;
export const hitReach = pieRadius + runnerRadius;

// A Pie That Flew This Far Pays 2
export const farThrow = 450;
export const stunFor = 700;
export const safeFor = 2000;
export const cakeFirst = 6000;
export const cakeEvery = 9000;
export const cakeReach = 44;
export const burstReach = 130;

// Announced Ahead So Pages Show It With The Host
export const cakeLead = 150;

// The Longest A Player's Lag Holds Back Their Judging
export const judgeWindow = 100;
export const splatsKept = 16;
const spotTries = 8;

// Thin Enough To Skim The Table Its Thrower Leans On
const pieWidth = 12;

// The Kitchen Wall, The Side Walls And The Score Pills
export const kitchen = { x: 0, y: 0, width: boardWidth, height: 150 };
const side = 20;
export const walls = [kitchen, { x: 0, y: 0, width: side, height: boardHeight }, { x: boardWidth - side, y: 0, width: side, height: boardHeight }, { x: 0, y: boardHeight - hudHeight, width: boardWidth, height: hudHeight }];

// Room Left Round Every Table, So Two Runners Always Pass
export const room = { edges: 90, tables: 120 };

const held = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
const far = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.y - other.y);
export const safeUntil = (struck: number | undefined) => (struck ?? -Infinity) + safeFor;

export const gapBetween = (one: Rectangle, other: Rectangle) => Math.hypot(Math.max(0, other.x - one.x - one.width, one.x - other.x - other.width), Math.max(0, other.y - one.y - one.height, one.y - other.y - other.height));

// Each Table Has A Twin Across The Middle
const layTables = (random: Random, starts: Point[]): Rectangle[] => {
    const most = whole(random, 3, 4) * 2;
    const [top, bottom] = [kitchen.height + room.edges, boardHeight - hudHeight - room.edges];
    let tables: Rectangle[] = [];
    while (tables.length < 6) {
        tables = [];
        for (let attempt = 0; tables.length < most && attempt < 300; attempt++) {
            const [width, height] = random() < 0.6 ? [250, 80] : [80, 250];
            const table = { x: whole(random, side + room.edges, boardWidth - side - room.edges - width), y: whole(random, top, bottom - height), width, height };
            const twin = { ...table, x: boardWidth - table.x - width, y: top + bottom - table.y - height };
            const clear = (one: Rectangle) => tables.every((other) => gapBetween(one, other) >= room.tables) && !starts.some((start) => touches(start, room.edges, one));
            if (gapBetween(table, twin) >= room.tables && clear(table) && clear(twin)) tables.push(table, twin);
        }
    }
    return tables;
};

// Toward The Middle Before The First Step
export const facing = ({ x, y }: Point): Aim => {
    const off = Math.hypot(boardWidth / 2 - x, boardHeight / 2 - y) || 1;
    return { x, y, wayX: (boardWidth / 2 - x) / off, wayY: (boardHeight / 2 - y) / off };
};

// A New Way Every 5 Px
export const aimAfter = (aim: Aim, { x, y }: Point): Aim => {
    const moved = far(aim, { x, y });
    return moved < 5 ? aim : { x, y, wayX: (x - aim.x) / moved, wayY: (y - aim.y) / moved };
};

// From The Runner's Edge To Whatever Stops It
export const throwFrom = (slot: number, spot: Point, { wayX, wayY }: Pick<Aim, "wayX" | "wayY">, tables: readonly Rectangle[], at: number): Pie => {
    const after = (gone: number): Point => ({ x: Math.round(spot.x + wayX * (runnerRadius + gone)), y: Math.round(spot.y + wayY * (runnerRadius + gone)) });
    let gone = 0;
    while (gone < flight.most && !touchesAny(after(gone + 4), pieWidth, walls) && !touchesAny(after(gone + 4), pieWidth, tables)) gone += 4;
    const [from, to] = [after(0), after(gone)];
    return { slot, x: from.x, y: from.y, toX: to.x, toY: to.y, at: Math.round(at), until: Math.round(at + (gone / flight.speed) * 1000) };
};

export const pieAt = ({ x, y, toX, toY, at, until }: Pie, time: number): Point => {
    const share = held((time - at) / (until - at || 1), 0, 1);
    return { x: x + (toX - x) * share, y: y + (toY - y) * share };
};

// What They Do Arrives Their Lag Beyond The Host's
const delayOf = (lags: Lags, slot: number) => held((lags[slot] ?? 0) - (lags[0] ?? 0), 0, judgeWindow);

// How Near They Came And When, Both Moving Straight
const passOf = (pie: Pie, from: number, to: number, spot: Position) => {
    const [start, end] = [pieAt(pie, from), pieAt(pie, to)];
    const before = spot.from ?? spot;
    const gap = { x: start.x - before.x, y: start.y - before.y };
    const change = { x: end.x - spot.x - gap.x, y: end.y - spot.y - gap.y };
    const share = held(-(gap.x * change.x + gap.y * change.y) / (change.x ** 2 + change.y ** 2 || 1), 0, 1);
    return { distance: Math.hypot(gap.x + change.x * share, gap.y + change.y * share), time: from + (to - from) * share };
};

const addSplat = (game: FoodFightGame, splat: Splat) => {
    game.splats[game.nextId++] = { ...splat, x: Math.round(splat.x), y: Math.round(splat.y), at: Math.round(splat.at) };
    for (const id of Object.keys(game.splats).slice(0, -splatsKept)) delete game.splats[id];
};

const strike = (game: FoodFightGame, slot: number, by: number, points: number, { x, y }: Point, now: number, effects: Effect[]) => {
    game.struck[slot] = Math.round(now);
    game.taken[slot] += 1;
    game.points[by] += points;
    addSplat(game, { slot: by, x, y, at: now, points });
    effects.push({ kind: "stun", slot, until: Math.round(now) + stunFor }, { kind: "sound", name: "splash", slot }, { kind: "sound", name: "hit", slot: by });
};

const burst = (game: FoodFightGame, slot: number, { x, y }: Point, at: number, effects: Effect[]) => {
    game.bursts.push({ slot, x, y, at, judged: [] });
    addSplat(game, { slot, x, y, at, cake: true });
    effects.push({ kind: "sound", name: "boom" });
};

// Whether It Flies On, Judged Where Each Rival Saw It
const fly = (game: FoodFightGame, pie: Thrown, present: number[], positions: Positions, lags: Lags, now: number, effects: Effect[]): boolean => {
    for (const slot of game.slots) {
        const [from, to] = [pie.seen[slot] ?? pie.at, now - delayOf(lags, slot)];
        if (slot === pie.slot || to <= from || from >= pie.until) continue;
        pie.seen[slot] = to;
        // Past Whoever Is Away, Never Judged Once They Return
        if (!present.includes(slot)) continue;
        const { distance, time } = passOf(pie, from, to, positions[slot]!);
        if (distance >= hitReach) continue;
        // Ponytail: Of Two In Line The Quicker Link Comes First
        const spot = pieAt(pie, time);
        if (pie.cake) burst(game, pie.slot, spot, to, effects);
        else if (now < safeUntil(game.struck[slot])) addSplat(game, { slot: pie.slot, ...spot, at: now });
        else strike(game, slot, pie.slot, far(pie, spot) >= farThrow ? 2 : 1, positions[slot]!, now, effects);
        return false;
    }
    // Over Once Everyone Has Seen It Land
    if (now < pie.until + judgeWindow) return true;
    const spot = { x: pie.toX, y: pie.toY };
    if (pie.cake) burst(game, pie.slot, spot, pie.until, effects);
    else addSplat(game, { slot: pie.slot, ...spot, at: pie.until });
    return false;
};

// The Best Of 8 Free Spots, Far From Whoever Leads
const serve = (game: FoodFightGame, present: number[], positions: Positions, now: number) => {
    const lead = Math.max(...present.map((slot) => game.points[slot]));
    const leaders = present.filter((slot) => game.points[slot] === lead).map((slot) => positions[slot]!);
    let best = { x: boardWidth / 2, y: 579 };
    let bestRoom = 0;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        const spot = { x: whole(game.random, 110, boardWidth - 110), y: whole(game.random, 240, 918) };
        const open = touchesAny(spot, cakeReach + 30, game.tables) ? 0 : Math.min(boardWidth, ...leaders.map((leader) => far(leader, spot)));
        if (open > bestRoom) {
            best = spot;
            bestRoom = open;
        }
    }
    return { ...best, born: Math.round(now) + cakeLead };
};

// A Bowl, A Cup And Something To Eat
const paintTray = (context: Paint, x: number, y: number, long: boolean, random: Random) => {
    const [along, across] = long ? [1, 0] : [0, 1];
    const at = (forth: number, aside: number): Spot => [x + along * forth - across * aside, y + across * forth + along * aside];
    const [wide, high] = long ? [56, 28] : [28, 56];
    block(context, terrain.shadow, x - wide / 2 - 2, y - high / 2 + 3, wide, high, 5);
    block(context, pick(random, [terrain.slate, terrain.pack, terrain.tile]), x - wide / 2, y - high / 2, wide, high, 5);
    block(context, terrain.foam, x - wide / 2 + 3, y - high / 2 + 3, wide - 6, high - 6, 3);
    if (random() < 0.15) return;
    disc(context, terrain.cap, ...at(-12, 0), 10);
    disc(context, pick(random, [terrain.tile, terrain.crop, terrain.frond, terrain.lane]), ...at(-12, 0), 7.5);
    disc(context, terrain.foam, ...at(-14, -2), 3);
    disc(context, terrain.capShade, ...at(20, -6), 5.5);
    disc(context, pick(random, [terrain.timber, terrain.cap, terrain.gold]), ...at(20, -6), 4);
    if (random() < 0.5) disc(context, pick(random, [terrain.leaf, terrain.tile]), ...at(8, 6), 5.5);
    else disc(context, terrain.thatch, ...at(7, 6), 7, 5, long ? 0 : Math.PI / 2);
    line(context, terrain.capShade, strokes.hair, [at(1, -9), at(11, -9)]);
};

// The Top Over Its Front Edge, Trays Down Both Sides
const paintTable = (context: Paint, { x, y, width, height }: Rectangle, random: Random) => {
    for (const grown of [14, 8]) block(context, terrain.shadow, x - grown / 2, y + 8, width + grown, height + grown / 2, 16);
    block(context, terrain.timber, x, y, width, height, 12);
    block(context, terrain.trunk, x + 8, y + height - 10, width - 16, 3, 1);
    block(context, terrain.plank, x, y, width, height - 14, 12);
    const long = width > height;
    const [middleX, middleY] = [x + width / 2, y + (height - 14) / 2];
    // Boards Along Its Length
    for (let board = -1; board < 2; board++) {
        const [fromX, fromY, toX, toY] = long ? [x + 6, middleY + board * 17, x + width - 6, middleY + board * 17] : [middleX + board * 20, y + 6, middleX + board * 20, y + height - 20];
        line(context, alpha(terrain.trunk, 0.6), strokes.hair, [[fromX, fromY], [toX, toY]]);
    }
    for (let place = 0; place < 6; place++) {
        const [along, aside] = [(Math.floor(place / 2) - 1) * 78 + between(random, -5, 5), place % 2 ? 17 : -17];
        if (random() < 0.88) paintTray(context, middleX + (long ? along : aside * 1.15), middleY + (long ? aside : along), long, random);
    }
};

// Swing Doors With Lit Portholes
const paintDoors = (context: Paint, x: number) => {
    block(context, terrain.timber, x - 8, 16, 136, 134, 4);
    for (const leaf of [0, 61]) {
        block(context, terrain.slate, x + leaf, 22, 59, 128, 2);
        disc(context, terrain.drift, x + leaf + 29.5, 92, 17);
        disc(context, colours.warning, x + leaf + 29.5, 92, 13);
        block(context, terrain.capShade, x + leaf + 4, 126, 51, 20, 2);
    }
    for (const leaf of [0, 61]) drawGlow(context, x + leaf + 29.5, 92, 54, colours.warning);
};

// Snacks In Rows Behind Lit Glass
const paintMachine = (context: Paint, x: number, random: Random) => {
    block(context, terrain.shadow, x - 8, 30, 136, 126, 6);
    block(context, terrain.tile, x, 10, 120, 140, 6);
    block(context, terrain.shadow, x + 88, 10, 32, 140, 6);
    block(context, colours.chrome, x + 10, 20, 72, 98, 4);
    for (let snack = 0; snack < 20; snack++) block(context, pick(random, [terrain.crop, terrain.leaf, terrain.macaw, terrain.sail, terrain.tile]), x + 15 + (snack % 5) * 13, 28 + Math.floor(snack / 5) * 22, 9, 14, 2);
    for (const shelf of [43, 65, 87, 109]) block(context, terrain.drift, x + 12, shelf, 68, 2, 0);
    block(context, colours.chrome, x + 18, 126, 56, 14, 3);
    block(context, terrain.capShade, x + 94, 60, 16, 22, 2);
    block(context, colours.good, x + 97, 64, 10, 5, 1);
    drawGlow(context, x + 46, 80, 92, colours.accent);
};

// Notes And A Cake Poster Pinned On Cork
const paintBoard = (context: Paint, x: number) => {
    block(context, terrain.timber, x, 40, 148, 96, 4);
    block(context, terrain.thatch, x + 5, 45, 138, 86, 2);
    for (const [across, down, wide, high, colour] of [[12, 52, 34, 44, terrain.cap], [54, 54, 30, 34, terrain.shallows], [52, 94, 36, 28, terrain.capShade], [16, 102, 26, 22, terrain.crop], [96, 56, 40, 60, terrain.sail]] as const) {
        block(context, terrain.shadow, x + across - 2, down + 3, wide, high, 1);
        block(context, colour, x + across, down, wide, high, 1);
        disc(context, terrain.tile, x + across + wide / 2, down + 4, 2.5);
    }
    for (let row = 0; row < 4; row++) block(context, terrain.pack, x + 17, 64 + row * 7, 22 - (row % 2) * 6, 2, 0);
    block(context, terrain.bloom, x + 104, 86, 24, 12, 2);
    block(context, terrain.plank, x + 104, 94, 24, 10, 1);
};

const pans = [terrain.crop, terrain.frond, terrain.tile, terrain.plaster, terrain.lane, terrain.canopy, terrain.plank, terrain.sail];

// Steel Pans Under Warm Lamps All Along The Counter
const paintCounter = (context: Paint, random: Random) => {
    block(context, terrain.shadow, 466, 146, 1008, 22, 8);
    block(context, terrain.slate, 470, 108, 1000, 42, 3);
    for (let panel = 0; panel < 10; panel++) block(context, terrain.shadow, 476 + panel * 100, 114, 88, 30, 3);
    block(context, terrain.drift, 462, 66, 1016, 48, 5);
    block(context, terrain.capShade, 462, 108, 1016, 6, 3);
    for (const [place, food] of pans.entries()) {
        const x = 490 + place * 121;
        block(context, terrain.crag, x - 4, 70, 112, 36, 5);
        block(context, food, x, 74, 104, 28, 4);
        for (let lump = 0; lump < 26; lump++) disc(context, lump % 2 ? terrain.foam : terrain.shadow, x + between(random, 6, 98), between(random, 78, 98), between(random, 2, 4.5));
        line(context, terrain.cap, 3, [[x + 70, 92], [x + 88, 78], [x + 98, 62]]);
    }
};

// The Canteen At Lunch, Painted Once
const paintRoom = (context: Paint, tables: readonly Rectangle[]) => {
    const random = seeded(29);
    context.fillStyle = terrain.snow;
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (let row = 0; row < 12; row++) {
        for (let column = 0; column < 24; column++) {
            const tone = (row + column) % 2 ? alpha(terrain.pack, between(random, 0.26, 0.34)) : alpha(terrain.shade, between(random, 0.5, 0.65));
            block(context, tone, side + column * 80, kitchen.height + row * 80, 80, 80, 0);
        }
    }
    for (let scuff = 0; scuff < 60; scuff++) {
        const [x, y, turn] = [between(random, 60, 1860), between(random, 180, 1000), random() * Math.PI];
        line(context, alpha(terrain.drift, 0.12), strokes.thin, [[x, y], [x + Math.cos(turn) * 24, y + Math.sin(turn) * 24], [x + Math.cos(turn + 0.5) * 46, y + Math.sin(turn + 0.5) * 46]]);
    }
    // Noon Through The West Windows Lies Across The Tiles
    for (const y of [300, 540, 780]) {
        for (const [across, down] of [[60, -50], [60, 34], [196, 14], [196, 98]]) shape(context, alpha(terrain.sail, 0.12), [[across, y + down], [across + 124, y + down + 58], [across + 124, y + down + 132], [across, y + down + 74]]);
    }
    // The Kitchen Wall In Pale Tiles Over A Dark Skirting
    block(context, terrain.pack, 0, 0, boardWidth, kitchen.height, 0);
    for (let x = 0; x < boardWidth; x += 32) for (let y = 6; y < 140; y += 22) block(context, alpha(terrain.capShade, between(random, 0.16, 0.26)), x + (y % 4 ? 16 : 0), y, 30, 20, 2);
    block(context, terrain.shade, 0, kitchen.height - 8, boardWidth, 8, 0);
    for (const x of [0, boardWidth - side]) block(context, terrain.shade, x, kitchen.height, side, boardHeight, 0);
    for (const y of [300, 540, 780]) {
        block(context, terrain.timber, 2, y - 66, 16, 132, 2);
        block(context, terrain.cap, 5, y - 62, 11, 124, 1);
        drawGlow(context, 12, y, 110, colours.warning);
    }
    paintDoors(context, 96);
    paintBoard(context, 270);
    paintCounter(context, random);
    paintMachine(context, 1530, random);
    paintDoors(context, 1712);
    for (const table of tables) paintTable(context, table, random);
    vignette(context, 0.34);
};

// Blobs And Drops Joined Into One Soft Splash
const drawCream = (context: Paint, colour: string, x: number, y: number, size: number, seed: number) => {
    const random = seeded(seed);
    context.fillStyle = colour;
    context.beginPath();
    context.arc(x, y, size * 0.6, 0, Math.PI * 2);
    for (let lobe = 0; lobe < 12; lobe++) {
        const angle = ((lobe + random() * 0.8) * Math.PI) / 6;
        const [out, reach] = lobe % 3 ? [between(random, 0.5, 0.74), between(random, 0.16, 0.26)] : [between(random, 0.84, 0.93), between(random, 0.05, 0.07)];
        const [lobeX, lobeY] = [x + Math.cos(angle) * size * out, y + Math.sin(angle) * size * out];
        context.moveTo(lobeX + size * reach, lobeY);
        context.arc(lobeX, lobeY, size * reach, 0, Math.PI * 2);
    }
    context.fill();
};

const splatFor = 8000;

// Every Splash This Page Saw, Until It Is Wiped Up
const mess = new Map<string, Splat>();
const drawMess = (context: Paint, splats: readonly Splat[], now: number) => {
    for (const splat of splats) mess.set(`${splat.at} ${splat.x} ${splat.y}`, splat);
    for (const [key, { slot, x, y, at, cake }] of mess) {
        const age = now - at;
        if (age < -1000 || age >= splatFor) {
            mess.delete(key);
            continue;
        }
        const size = (cake ? burstReach : 36) * (0.5 + ease(age / 160) / 2);
        context.globalAlpha = held((splatFor - age) / 3000, 0, 1);
        drawCream(context, alpha(lookOf(slot).colour, 0.5), x, y, size, x + y);
        drawCream(context, alpha(terrain.sail, 0.62), x - size * 0.04, y - size * 0.06, size * 0.66, x * 3 + y);
    }
    context.globalAlpha = 1;
};

// Rim And Cherry In The Thrower's Colour
const drawPie = (context: Paint, x: number, y: number, size: number, colour: string, turn: number) => {
    disc(context, terrain.shadow, x - 3, y + size * 0.7, size, size * 0.7);
    disc(context, colour, x, y, size);
    disc(context, terrain.thatch, x, y, size * 0.84);
    disc(context, terrain.sail, x, y, size * 0.62);
    const curl = (angle: number, reach: number): Spot => [x + Math.cos(turn + angle) * size * reach, y + Math.sin(turn + angle) * size * reach];
    line(context, terrain.capShade, strokes.hair, [curl(0, 0.5), curl(1.6, 0.46), curl(3.2, 0.36), curl(4.8, 0.24)]);
    disc(context, colour, x, y, size * 0.2);
};

// Two Tiers Of Cream With Three Candles
const drawCake = (context: Paint, x: number, y: number, size: number, now: number) => {
    const at = (across: number, up: number): Spot => [x + across * size, y - up * size];
    const tier = (wide: number, low: number, high: number) => {
        block(context, terrain.bloom, x - wide * size, y - high * size, wide * 2 * size, (high - low) * size, 4 * size);
        block(context, terrain.cap, x - wide * size, y - high * size, wide * 2 * size, 7 * size, 4 * size);
        for (let drip = 0; drip < 5; drip++) disc(context, terrain.cap, ...at(-wide + (wide * (drip * 2 + 1)) / 5, high - 7), (wide / 5) * size, (3 + (drip % 2) * 3) * size);
    };
    tier(24, -2, 16);
    tier(15, 16, 30);
    for (const candle of [-8, 0, 8]) {
        block(context, colours.accent, ...at(candle - 1.5, 39), 3 * size, 9 * size, 1);
        disc(context, colours.warning, ...at(candle, 43 + Math.sin(now / 90 + candle)), 2.4 * size, 4 * size);
    }
};

// Glows Until Somebody Takes The Cake
const drawTrolley = (context: Paint, { x, y, born }: Point & { born: number }, now: number) => {
    context.globalAlpha = ease((now - born) / fadeFor);
    drawGlow(context, x, y, 120 + Math.sin(now / 240) * 12, colours.warning);
    disc(context, terrain.shadow, x, y + 30, 38, 10);
    for (const wheel of [-26, 26]) disc(context, colours.chrome, x + wheel, y + 28, 5);
    for (const post of [-28, 25]) block(context, terrain.drift, x + post, y - 4, 3, 30, 1);
    for (const shelf of [18, 2]) block(context, terrain.capShade, x - 32, y + shelf, 64, 6, 2);
    drawCake(context, x, y, 1, now);
    context.globalAlpha = 1;
};

// How This Page Last Saw Each Runner Move And Throw
const hands = new Map<number, { aim: Aim; thrown: number; pie?: Pie }>();

// Pies That Touched You Here, Felt At Once
const felt = new Map<string, number>();
let handsOf = 0;
const handOf = (slot: number, spot: Position, view: FoodFightView, now: number) => {
    // Another Game Starts With Empty Hands
    if (handsOf !== view.endsAt) for (const kept of [hands, felt]) kept.clear();
    handsOf = view.endsAt;
    const last = hands.get(slot);
    // A Jump Is Never A Step
    const aim = aimAfter(last && far(last.aim, spot) < 150 ? last.aim : facing(spot), spot);
    const ready = !last || Math.abs(now - last.thrown) > throwEvery * 0.7;
    const hand = spot.dashing && ready ? { aim, thrown: now, pie: { ...throwFrom(slot, spot, aim, view.tables, now), ...(view.holding[slot] && { cake: true as const }) } } : { aim, thrown: last?.thrown ?? -Infinity, pie: last?.pie };
    hands.set(slot, hand);
    return hand;
};

// Dots To Where Your Pie Ends, Gold For 2
const drawAim = (context: Paint, slot: number, spot: Point, aim: Aim, view: FoodFightView, now: number) => {
    const pie = throwFrom(slot, spot, aim, view.tables, now);
    const reach = far(pie, { x: pie.toX, y: pie.toY });
    for (let gone = 34; gone < reach; gone += 22) disc(context, alpha(gone < farThrow ? terrain.cap : colours.warning, alphas.soft), pie.x + aim.wayX * gone, pie.y + aim.wayY * gone, 3);
    if (view.holding[slot]) drawZone(context, pie.toX, pie.toY, burstReach, alpha(colours.warning, alphas.soft), colours.warningTonal, strokes.thin);
    else drawZone(context, pie.toX, pie.toY, pieRadius, alpha(reach < farThrow ? terrain.cap : colours.warning, alphas.soft), terrain.deep, strokes.thin);
};

const drawPies = (context: Paint, view: FoodFightView, { now, positions, you }: DrawPage) => {
    const own = you === undefined ? undefined : hands.get(you);
    const spot = you === undefined ? undefined : positions?.[you];
    const pies = Object.values(view.pies);
    // Your Own Leaves Your Hand Before The Host Knows
    const known = [...pies, ...Object.values(view.splats)].some(({ slot, at }) => slot === you && own && at > own.thrown - 100);
    if (own?.pie && !known && now - own.thrown < 400) pies.push(own.pie);
    for (const pie of pies) {
        const { x, y } = pieAt(pie, now);
        const key = `${pie.slot} ${pie.at}`;
        if (spot && pie.slot !== you && now < pie.until && now >= safeUntil(view.struck[you!]) && Math.hypot(spot.x - x, spot.y - y) < hitReach && !felt.has(key)) felt.set(key, now);
        const { colour } = lookOf(pie.slot);
        if (now >= pie.until || now - (felt.get(key) ?? -Infinity) < 300) {
            const [creamX, creamY] = now >= pie.until ? [pie.toX, pie.toY] : [spot!.x, spot!.y];
            drawCream(context, alpha(colour, 0.5), creamX, creamY, pie.cake ? burstReach : 36, creamX + creamY);
            continue;
        }
        const turn = Math.atan2(pie.toY - pie.y, pie.toX - pie.x);
        // Drops Of Cream Behind It
        for (let drop = 1; drop < 6; drop++) disc(context, alpha(drop % 2 ? terrain.sail : colour, alphas.others - drop * 0.12), x - Math.cos(turn) * (8 + drop * 14), y - Math.sin(turn) * (8 + drop * 14) + Math.sin(now / 40 + drop * 2) * 3, 8.5 - drop * 1.3);
        if (pie.cake) {
            drawGlow(context, x, y, 70, colours.warning);
            drawCake(context, x, y + 14, 1, now);
        } else drawPie(context, x, y, pieRadius, colour, now / 70);
    }
    for (const [key, at] of felt) if (Math.abs(now - at) > splatFor) felt.delete(key);
};

const drawCanteen = (context: Paint, view: FoodFightView, page: DrawPage) => {
    const { now, you } = page;
    drawLayer(context, "foodFight", JSON.stringify(view.tables), (layer) => paintRoom(layer, view.tables));
    for (const pan of [0, 2, 5, 7]) smoke(context, 542 + pan * 121, 88, now + pan * 900, 1.7);
    drawMess(context, Object.values(view.splats), now);
    if (view.cake) drawTrolley(context, view.cake, now);
    const runners = Object.entries(page.positions ?? {}).flatMap(([key, spot]) => (spot ? [{ slot: Number(key), spot, hand: handOf(Number(key), spot, view, now) }] : []));
    for (const { slot, spot, hand } of runners) if (slot === you) drawAim(context, slot, spot, hand.aim, view, now);
    for (const { slot, spot: { x, y }, hand: { aim, thrown } } of runners) {
        const { colour } = lookOf(slot);
        const struck = view.struck[slot] ?? -Infinity;
        const age = now - struck;
        disc(context, terrain.shadow, x - 2, y + 14, 22, 12);
        // Cream All Over Whoever Was Hit
        if (age >= 0 && age < safeFor) {
            context.globalAlpha = held((safeFor - age) / 400, 0, 1);
            drawCream(context, terrain.sail, x, y + 3, 33, struck);
            drawShield(context, x, y, runnerRadius + ringGap + 6);
            context.globalAlpha = 1;
        }
        // Both Hands Hold The Next Pie Out In Front
        const grown = now - thrown < 0 ? 1 : ease((now - thrown - throwEvery * 0.6) / (throwEvery * 0.4));
        const [pieX, pieY] = [x + aim.wayX * 33, y + aim.wayY * 33];
        for (const hand of [-1, 1]) line(context, alpha(colour, alphas.others), 6, [[x - aim.wayY * hand * 13, y + aim.wayX * hand * 13], [pieX - aim.wayY * hand * 9, pieY + aim.wayX * hand * 9]]);
        if (view.holding[slot] && now - thrown > throwEvery) {
            drawGlow(context, x, y - 50, 60, colours.warning);
            drawCake(context, x, y - 38, 0.9, now);
        } else if (grown > 0.05) drawPie(context, pieX, pieY, 12 * grown, colour, 0);
    }
    drawPies(context, view, page);
    for (const { slot, x, y, at, points, cake } of mess.values()) {
        if (points) drawPop(context, `+${points}`, x, y - 40, now - at, lookOf(slot).colour);
        if (cake && now >= at && now - at < popFor) glint(context, alpha(terrain.cap, 1 - (now - at) / popFor), x, y, burstReach * ease((now - at) / popFor));
    }
};

// A Way Clear Of Tables For A Runner
const opens = (from: Point, to: Point, tables: readonly Rectangle[]) => {
    const steps = Math.ceil(far(from, to) / 20);
    return !Array.from({ length: steps }, (_, step) => ({ x: from.x + ((to.x - from.x) * (step + 1)) / steps, y: from.y + ((to.y - from.y) * (step + 1)) / steps })).some((spot) => touchesAny(spot, runnerRadius + 2, tables));
};

export default {
    id: "foodFight",
    title: "Food Fight",
    rule: "Right click throws a pie the way you run, hide behind the tables",
    blurb: "Pies, tables and no manners",
    track: "circus",
    mouse: "run",

    start: (slots, random, goAt, spots): FoodFightGame => {
        // Nobody Starts Against The Counter
        const starts = Object.fromEntries(Object.entries(spots).map(([slot, { x, y }]) => [slot, { x, y: Math.max(y, kitchen.height + 60) }]));
        return {
            random,
            slots,
            endsAt: goAt + length,
            starts,
            tables: layTables(random, Object.values(starts)),
            aims: {},
            signalled: {},
            nextId: 0,
            pies: [],
            bursts: [],
            splats: {},
            cakeAt: goAt + cakeFirst,
            cake: null,
            touched: null,
            holding: {},
            struck: {},
            points: Object.fromEntries(slots.map((slot) => [slot, 0])),
            taken: Object.fromEntries(slots.map((slot) => [slot, 0])),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        // Away Players Neither Hit Nor Get Hit
        const present = game.slots.filter((slot) => !game.away?.has(slot) && positions[slot]);
        for (const slot of present) {
            const spot = positions[slot]!;
            game.aims[slot] = aimAfter(game.aims[slot] ?? facing(spot), spot);
            // One Right Click Is One Pie, Thrown When They Clicked
            if (spot.dashing && !game.signalled[slot]) {
                const pie = throwFrom(slot, spot, game.aims[slot], game.tables, now - delayOf(lags, slot));
                game.pies.push({ ...pie, ...(game.holding[slot] && { cake: true }), id: game.nextId++, seen: {} });
                delete game.holding[slot];
            }
            game.signalled[slot] = spot.dashing;
        }
        game.pies = game.pies.filter((pie) => fly(game, pie, present, positions, lags, now, effects));

        // A Cake Catches Everyone Near, Tables Or Not
        for (const { slot: by, x, y, at, judged } of game.bursts) {
            for (const slot of present) {
                if (slot === by || judged.includes(slot) || now < at + delayOf(lags, slot)) continue;
                judged.push(slot);
                if (far(positions[slot]!, { x, y }) < burstReach && now >= safeUntil(game.struck[slot])) strike(game, slot, by, 1, positions[slot]!, now, effects);
            }
        }
        game.bursts = game.bursts.filter(({ at }) => now < at + judgeWindow);

        if (now >= game.cakeAt) {
            game.cakeAt += cakeEvery;
            if (!game.cake) {
                game.cake = serve(game, present, positions, now);
                effects.push({ kind: "sound", name: "signal", at: game.cake.born });
            }
        }
        if (!game.cake) return;
        // First There By Their Own Clock Carries It
        for (const slot of present) {
            const at = now - delayOf(lags, slot);
            if (at >= game.cake.born && far(positions[slot]!, game.cake) < cakeReach && at < (game.touched?.at ?? Infinity)) game.touched = { slot, at };
        }
        if (!game.touched || now < game.touched.at + judgeWindow) return;
        game.holding[game.touched.slot] = true;
        effects.push({ kind: "sound", name: "gem", slot: game.touched.slot });
        game.cake = null;
        game.touched = null;
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        tables: game.tables,
        pies: Object.fromEntries(game.pies.map(({ id, seen, ...pie }) => [id, pie])),
        splats: game.splats,
        cake: game.cake,
        holding: game.holding,
        struck: game.struck,
        points: game.points,
    }),

    // Stars Circle A Runner Stunned By A Pie
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.struck[slot] ?? -Infinity) + stunFor).map((slot) => [slot, { stunned: true }])),

    // Right Click Only Signals A Throw
    control: (view, slot): Control => ({ mode: "run", at: view.starts[slot], speed: runSpeed, walls: [...walls, ...view.tables], dash: { factor: 1, cooldown: throwEvery } }),

    // Darts Out, Throws At The Nearest, Runs For Cover
    bot: (view, { slot, now, at, positions, luck, noticed }): BotMove => {
        const last = (noticed?.get("foodFight") ?? { now: 0, at, positions, threw: 0 }) as { now: number; at: Point; positions: Positions; threw: number };
        const seen = { now, at, positions, threw: last.threw };
        noticed?.set("foodFight", seen);
        // Steps Aside For Some Of The Pies Coming At It
        for (const [id, pie] of Object.entries(view.pies)) {
            const reach = far(pie, { x: pie.toX, y: pie.toY }) || 1;
            const [wayX, wayY] = [(pie.toX - pie.x) / reach, (pie.toY - pie.y) / reach];
            const [ahead, aside] = [(at.x - pie.x) * wayX + (at.y - pie.y) * wayY, (at.y - pie.y) * wayX - (at.x - pie.x) * wayY];
            if (pie.slot === slot || now < pie.at + 220 || luck(`dodge ${id}`) > 0.35 || Math.abs(aside) > 50 || ahead < 0 || ahead > reach) continue;
            const turn = aside < 0 ? -160 : 160;
            return { x: at.x - wayY * turn, y: at.y + wayX * turn };
        }
        if (view.cake && far(view.cake, at) < 700 && opens(at, view.cake, view.tables)) return { x: view.cake.x, y: view.cake.y };
        const rivals = Object.entries(positions)
            .flatMap(([key, spot]) => (spot && Number(key) !== slot ? [{ ...spot, safe: now < safeUntil(view.struck[Number(key)]) - 300, before: last.positions[Number(key)] ?? spot, distance: far(spot, at) }] : []))
            .sort((one, other) => one.distance - other.distance);
        const loaded = now > last.threw + throwEvery * (1 + luck(`wait ${last.threw}`));
        for (const { x, y, before, distance } of loaded ? rivals.filter(({ safe }) => !safe).slice(0, 3) : []) {
            if (distance > 560 || !opens(at, { x, y }, view.tables)) continue;
            // Where They Will Be, More Or Less
            const ahead = ((distance / flight.speed) * 1000 * 0.8) / (now - last.now);
            const aim = Math.atan2(y + (y - before.y) * ahead - at.y, x + (x - before.x) * ahead - at.x) + (luck(`aim ${last.threw}`) - 0.5) * 0.3;
            // It Throws The Way It Runs, So Never While Stunned
            const dash = far(at, last.at) > 2;
            if (dash) seen.threw = now;
            return { x: at.x + Math.cos(aim) * 200, y: at.y + Math.sin(aim) * 200, dash };
        }
        // Hunts With A Pie In Hand, Hides Without
        const beat = Math.floor(now / 900);
        const corners = view.tables.flatMap(({ x, y, width, height }, table) =>
            [-40, width + 40].flatMap((across) => [-40, height + 40].map((down) => {
                const corner = { x: x + across, y: y + down };
                return { ...corner, worth: luck(`corner ${beat} ${table} ${across} ${down}`) + (loaded ? -1 : 1) * Math.min(1, ...rivals.slice(0, 3).map((rival) => far(rival, corner) / 500)) };
            })),
        );
        return corners.sort((one, other) => other.worth - one.worth).find((corner) => opens(at, corner, view.tables)) ?? {};
    },

    draw: drawCanteen,

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Pie Magnet",
        lines: ["Wore more than they threw", "Somebody get a towel"],
        lowest: false,
        entries: game.slots.filter((slot) => game.taken[slot] >= 3).map((slot) => ({ slot, value: game.taken[slot], text: `${game.taken[slot]} Pies Taken` })),
    }),
} satisfies MiniGame<FoodFightGame, FoodFightView>;

import type { Control, DrawPage, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { drawShape, lookOf } from "../Players.ts";
import { between, pick, seeded } from "../Random.ts";
import { beam, block, disc, house, line, nightfall, oak, type Paint, pool, shape, smoke, type Spot, tuft, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawPop, ease, hudHeight, popFor, strokes, terrain } from "../Theme.ts";

// When Each Kind Notices A Dog, How Fast It Flees
export const kinds = {
    white: { notices: 150, speeds: [150, 430], worth: 1 },
    black: { notices: 200, speeds: [150, 520], worth: 3 },
};

export type SheepKind = keyof typeof kinds;

// A Sheep's Last Step, From And To
export type Path = [fromX: number, fromY: number, x: number, y: number];

export interface Sheep extends Point {
    id: number;
    kind: SheepKind;

    // Px/s
    velocityX: number;
    velocityY: number;
    path: Path;

    // The Grass It Walks To Next
    goal?: Point & { pace: number; from: number };

    // The Way A Bark Sends It
    bolt?: Point & { until: number };
}

// A Sheep Just Home And Where It Hopped Over
export interface Arrival extends Point {
    slot: number;
    place: number;
    at: number;
}

export interface SheepdogGame extends MiniGameState {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };
    flock: Sheep[];
    flockAt: number;
    nextId: number;

    // When The Next Sheep Trot In
    due: number[];
    blackAt: number;

    // Each Pen's Sheep In Order, w Or b
    pens: { [slot: number]: string };
    arrivals: { [id: string]: Arrival };
    barked: { [slot: number]: boolean | undefined };

    // Each Player's Last Arrivals And Most At Once
    latest: { [slot: number]: number[] };
    atOnce: { [slot: number]: number };
}

export interface SheepdogView {
    endsAt: number;
    starts: { [slot: number]: Point };

    // By Id, Each Glides Along Its Path From flockAt
    flock: { [id: string]: Path };
    flockAt: number;
    black: number | null;
    pens: { [slot: number]: string };
    shut: number[];
    arrivals: { [id: string]: Arrival };
}

export const length = 50000;
export const penRadius = 88;
export const flockFor = (players: number) => 8 + Math.round(players / 2);
export const nextAfter = 1200;
export const blackFirst = 8000;
export const blackAfter = 4000;
export const strollSpeed = 30;
export const trotSpeed = 260;
export const apart = 40;

// A Right Click Makes Every Sheep In Reach Bolt
export const bark = { reach: 270, speed: 680, lasts: 600, every: 3000 };

// Home Within This Long Of Each Other Is At Once
export const onceWithin = 2000;

// The View Moves The Flock Every Fourth Tick
export const flockEvery = 4000 / 60;

// Sheep Keep Within reach Of This, So Corners Are Round
export const paddock = { left: 384, right: 1536, top: 440, bottom: 640, reach: 300 };

// Every Pen Stands Against The Rail
export const pensAt = 232;

// Nobody Hides Under The Score Pills
const walls = [{ x: 0, y: boardHeight - hudHeight, width: boardWidth, height: hudHeight }];
const spotTries = 12;

// Newcomers Set Off This Far Outside The Paddock
const outside = 70;

// How Quickly A Sheep Takes A New Speed
const grips = { calm: 4, scared: 7, bolting: 16 };

// Scared Sheep This Near Each Other Run As One Herd
const herdReach = 130;

// A Sheep Looks This Far For A Way Round
const lookAhead = 110;
const turns = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.45, -2.45, 2.8, -2.8];

const held = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
const far = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.y - other.y);

// The Way Out From The Paddock's Middle
const offMiddle = ({ x, y }: Point): Point => ({ x: x - held(x, paddock.left, paddock.right), y: y - held(y, paddock.top, paddock.bottom) });
export const outBy = (spot: Point) => {
    const { x, y } = offMiddle(spot);
    return Math.hypot(x, y);
};

// The Same Way Out, But This Far
const outTo = (spot: Point, reach: number): Point => {
    const off = offMiddle(spot);
    const share = reach / (outBy(spot) || 1);
    return { x: Math.round(spot.x + off.x * (share - 1)), y: Math.round(spot.y + off.y * (share - 1)) };
};

/// So Far Round The Pens' Ring, From The Left
const railSpot = (share: number): Point => {
    const [wide, high, bend] = [paddock.right - paddock.left, paddock.bottom - paddock.top, (Math.PI / 2) * pensAt];
    let left = share * (wide + high + bend * 2) * 2 + high / 2;
    for (let side = 0; ; side++) {
        // Each Side Runs To Its Corner, Then Round It
        const corner = { x: side % 4 === 1 || side % 4 === 2 ? paddock.right : paddock.left, y: side % 4 < 2 ? paddock.top : paddock.bottom };
        const long = side % 2 ? wide : high;
        const back = Math.max(0, long - left);
        const turn = Math.PI * (1 + side / 2) + Math.max(0, left - long) / pensAt;
        if (left <= long + bend) return { x: corner.x + Math.cos(turn) * pensAt + Math.sin(turn) * back, y: corner.y + Math.sin(turn) * pensAt - Math.cos(turn) * back };
        left -= long + bend;
    }
};

// Held Inside The Rail And Out Of Shut Pens
const keepIn = (spot: Point, from: Point, shut: readonly Point[], room = penRadius): Point => {
    const off = offMiddle(spot);
    const over = 1 - Math.min(1, Math.max(paddock.reach, outBy(from)) / (outBy(spot) || 1));
    let kept = { x: spot.x - off.x * over, y: spot.y - off.y * over };
    for (const pen of shut) {
        const out = room / (far(kept, pen) || 1);
        if (out > 1) kept = { x: pen.x + (kept.x - pen.x) * out, y: pen.y + (kept.y - pen.y) * out };
    }
    return kept;
};

// Runs On A Little When The Next View Is Late
export const along = ([fromX, fromY, x, y]: Path, since: number): Point => {
    const share = held(since / flockEvery, 0, 2.5);
    return { x: fromX + (x - fromX) * share, y: fromY + (y - fromY) * share };
};

const kindOf = (letter: string): SheepKind => (letter === "b" ? "black" : "white");
export const worthOf = (pen: string | undefined) => [...(pen ?? "")].reduce((sum, letter) => sum + kinds[kindOf(letter)].worth, 0);

// Over The Rail Between Two Pens, Each Gap In Turn
const trotIn = (game: SheepdogGame, kind: SheepKind, dogs: readonly Point[], now: number): Sheep => {
    const pens = Object.values(game.starts);
    const gap = game.nextId % pens.length;
    const gate = railSpot((gap + 0.5) / pens.length);
    const from = outTo(gate, paddock.reach + outside);
    const rail = outTo(gate, paddock.reach);
    const inward = { x: (rail.x - from.x) / outside, y: (rail.y - from.y) / outside };
    let best = rail;
    let bestRoom = -Infinity;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        const deep = between(game.random, 140, 480);
        const aside = between(game.random, -700, 700) / pens.length;
        const spot = { x: Math.round(rail.x + inward.x * deep - inward.y * aside), y: Math.round(rail.y + inward.y * deep + inward.x * aside) };
        const uneven = Math.abs(far(spot, pens[gap]) - far(spot, pens[(gap + 1) % pens.length]));
        const room = Math.min(...[...dogs, ...game.flock, ...pens].map((other) => far(spot, other))) - uneven / 2;
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    const sheep: Sheep = { id: game.nextId++, kind, ...from, velocityX: 0, velocityY: 0, path: [from.x, from.y, from.x, from.y], goal: { ...best, pace: trotSpeed, from: now } };
    game.flock.push(sheep);
    return sheep;
};

// Away From Every Dog In Reach, The Nearer Counting More
const fearOf = (sheep: Sheep, dogs: readonly Point[]) => {
    const fear = { x: 0, y: 0, most: 0 };
    for (const dog of dogs) {
        const distance = far(sheep, dog) || 1;
        const near = 1 - distance / kinds[sheep.kind].notices;
        if (near <= 0) continue;
        fear.x += ((sheep.x - dog.x) / distance) * near;
        fear.y += ((sheep.y - dog.y) / distance) * near;
        fear.most = Math.max(fear.most, near);
    }
    return fear;
};

// Scared Sheep Close Up And Run Along Together
const withHerd = (sheep: Sheep, fear: Point, herd: readonly Sheep[]): Point => {
    const size = Math.hypot(fear.x, fear.y) || 1;
    const way = { x: fear.x / size, y: fear.y / size };
    const others = herd.filter((other) => other !== sheep && far(sheep, other) < herdReach);
    if (!others.length) return way;
    const sum = (of: (other: Sheep) => number) => others.reduce((total, other) => total + of(other), 0);
    const [towardX, towardY] = [sum((other) => other.x - sheep.x), sum((other) => other.y - sheep.y)];
    const [theirsX, theirsY] = [sum((other) => other.velocityX), sum((other) => other.velocityY)];
    const gap = Math.hypot(towardX, towardY) || 1;
    const pace = Math.hypot(theirsX, theirsY) || 1;
    const pull = held((gap / others.length - apart) / 60, 0, 1);
    return { x: way.x + ((towardX / gap) * pull + theirsX / pace) / 2, y: way.y + ((towardY / gap) * pull + theirsY / pace) / 2 };
};

// The Least Turn That Gets Somewhere, So Nothing Holds It
const wayRound = (sheep: Sheep, way: Point, shut: readonly Point[]): Point => {
    const heading = Math.atan2(way.y, way.x);
    const pace = Math.hypot(sheep.velocityX, sheep.velocityY) || 1;
    let best = way;
    let bestWorth = -Infinity;
    for (const turn of turns) {
        const next = { x: Math.cos(heading + turn), y: Math.sin(heading + turn) };
        const ahead = keepIn({ x: sheep.x + next.x * lookAhead, y: sheep.y + next.y * lookAhead }, sheep, shut);
        const worth = far(ahead, sheep) / lookAhead - Math.abs(turn) / Math.PI + (next.x * sheep.velocityX + next.y * sheep.velocityY) / pace / 8;
        if (worth > bestWorth) {
            best = next;
            bestWorth = worth;
        }
    }
    return best;
};

// The Speed A Sheep Wants, Bolting, Scared Or Calm
const wish = (game: SheepdogGame, sheep: Sheep, fear: ReturnType<typeof fearOf>, herd: readonly Sheep[], shut: readonly Point[], now: number) => {
    const bolting = sheep.bolt && now < sheep.bolt.until ? sheep.bolt : null;
    if (bolting || fear.most) {
        delete sheep.goal;
        const [slowest, quickest] = kinds[sheep.kind].speeds;
        const way = wayRound(sheep, bolting ?? withHerd(sheep, fear, herd), shut);
        const speed = bolting ? bark.speed : slowest + (quickest - slowest) * fear.most;
        return { x: way.x * speed, y: way.y * speed, grip: bolting ? grips.bolting : grips.scared };
    }
    // Grazes A While, Then Strolls On Round Every Pen
    if (!sheep.goal || far(sheep, sheep.goal) < 6) {
        const next = { x: sheep.x + between(game.random, -90, 90) + (boardWidth / 2 - sheep.x) * 0.1, y: sheep.y + between(game.random, -60, 60) + (boardHeight / 2 - sheep.y) * 0.1 };
        sheep.goal = { ...keepIn(next, sheep, Object.values(game.starts), penRadius + 20), pace: strollSpeed, from: now + between(game.random, 600, 5000) };
    }
    const left = far(sheep, sheep.goal) || 1;
    const speed = now < sheep.goal.from ? 0 : sheep.goal.pace;
    return { x: ((sheep.goal.x - sheep.x) / left) * speed, y: ((sheep.goal.y - sheep.y) / left) * speed, grip: grips.calm };
};

// Every Sheep Is Judged From Where All Stood Before
const moveFlock = (game: SheepdogGame, dogs: readonly Point[], shut: readonly Point[], now: number) => {
    const seconds = 1 / 60;
    // A Newcomer Minds No Dog Until It Is Inside
    const fears = game.flock.map((sheep) => fearOf(sheep, outBy(sheep) > paddock.reach + 1 ? [] : dogs));
    const herd = game.flock.filter((sheep, index) => sheep.kind === "white" && fears[index].most);
    const wishes = game.flock.map((sheep, index) => wish(game, sheep, fears[index], sheep.kind === "white" ? herd : [], shut, now));
    const before = game.flock.map(({ x, y }) => ({ x, y }));
    for (const [index, sheep] of game.flock.entries()) {
        const { x, y, grip } = wishes[index];
        const aside = { x: 0, y: 0 };
        for (const other of before) {
            const gap = far(sheep, other);
            if (gap >= apart || !gap) continue;
            aside.x += ((sheep.x - other.x) / gap) * (apart - gap) * 5;
            aside.y += ((sheep.y - other.y) / gap) * (apart - gap) * 5;
        }
        sheep.velocityX += (x - sheep.velocityX) * grip * seconds;
        sheep.velocityY += (y - sheep.velocityY) * grip * seconds;
        const kept = keepIn({ x: sheep.x + (sheep.velocityX + aside.x) * seconds, y: sheep.y + (sheep.velocityY + aside.y) * seconds }, sheep, shut);
        // The Rail Takes The Speed That Ran Into It
        sheep.velocityX = (kept.x - sheep.x) / seconds - aside.x;
        sheep.velocityY = (kept.y - sheep.y) / seconds - aside.y;
        sheep.x = kept.x;
        sheep.y = kept.y;
    }
};

// Over The Hurdles, And Another On Its Way
const bringHome = (game: SheepdogGame, sheep: Sheep, slot: number, now: number, effects: Effect[]) => {
    // It Hops From Where Every Page Shows It
    const spot = along(sheep.path, now - game.flockAt);
    game.arrivals[sheep.id] = { slot, place: game.pens[slot].length, x: Math.round(spot.x), y: Math.round(spot.y), at: Math.round(now) };
    game.pens[slot] += sheep.kind === "black" ? "b" : "w";
    game.flock = game.flock.filter((other) => other !== sheep);
    if (sheep.kind === "black") game.blackAt = now + blackAfter;
    else game.due.push(now + nextAfter);
    game.latest[slot] = [...game.latest[slot].filter((time) => now - time <= onceWithin), now];
    game.atOnce[slot] = Math.max(game.atOnce[slot], game.latest[slot].length);
    effects.push({ kind: "sound", name: sheep.kind === "black" ? "gem" : "coin", slot });
};

// The Sun Is Low In The East
const longShadow = (context: Paint, x: number, y: number, reach: number) => disc(context, terrain.shadow, x - reach * 0.6, y, reach, reach * 0.24);

// The Rail's Line, Half A Sheep Outside Where Sheep Stop
const railAt = paddock.reach + 26;
const traceRail = (context: Paint, up: number) => {
    context.beginPath();
    context.roundRect(paddock.left - railAt, paddock.top - railAt - up, paddock.right - paddock.left + railAt * 2, paddock.bottom - paddock.top + railAt * 2, railAt);
};

// Posts Round Each Corner, Then Along The Side After It
const posts = [[paddock.left, paddock.top, 2, 18], [paddock.right, paddock.top, 3, 3], [paddock.right, paddock.bottom, 0, 18], [paddock.left, paddock.bottom, 1, 3]].flatMap(([x, y, quarter, along]) =>
    Array.from({ length: 8 + along }, (_, post): Spot => {
        const turn = ((quarter + Math.min(1, post / 8)) * Math.PI) / 2;
        const run = Math.max(0, post - 8) * 64;
        return [x + Math.cos(turn) * railAt - Math.sin(turn) * run, y + Math.sin(turn) * railAt + Math.cos(turn) * run];
    }),
);

// A Red Barn, Its Windows Lit
const paintBarn = (context: Paint, x: number, y: number) => {
    const at = (across: number, up: number): Spot => [x + across, y - up];
    shape(context, terrain.shadow, [at(-96, 0), at(96, 0), at(40, -26), at(-190, -26)]);
    shape(context, terrain.tile, [at(-92, 0), at(-92, 84), at(-66, 128), at(0, 152), at(66, 128), at(92, 84), at(92, 0)]);
    for (let plank = -84; plank < 92; plank += 12) {
        const high = 150 - Math.abs(plank) * 0.62;
        block(context, terrain.shadow, x + plank, y - high, 2, high, 0);
    }
    for (const [from, to] of [[at(-104, 74), at(-69, 131)], [at(-69, 131), at(0, 157)], [at(0, 157), at(69, 131)], [at(69, 131), at(104, 74)]]) line(context, terrain.slate, 11, [from, to]);
    // Doors Crossed In White Boards
    block(context, terrain.timber, x - 36, y - 62, 72, 62, 0);
    for (const side of [-35, 1]) for (const [from, to] of [[at(side, 2), at(side + 34, 60)], [at(side, 60), at(side + 34, 2)], [at(side, 2), at(side + 34, 2)], [at(side, 60), at(side + 34, 60)], [at(side, 2), at(side, 60)], [at(side + 34, 2), at(side + 34, 60)]]) line(context, terrain.sail, 3, [from, to]);
    for (const side of [-64, 64]) {
        block(context, terrain.sail, x + side - 15, y - 56, 30, 34, 2);
        block(context, colours.warning, x + side - 12, y - 53, 24, 28, 1);
        block(context, terrain.timber, x + side - 1.5, y - 53, 3, 28, 0);
        block(context, terrain.timber, x + side - 12, y - 40.5, 24, 3, 0);
    }
};

// A Round Bale Lying On Its Side
const paintBale = (context: Paint, x: number, y: number, size: number) => {
    longShadow(context, x, y, 38 * size);
    block(context, terrain.crop, x - 6 * size, y - 44 * size, 46 * size, 44 * size, 10 * size);
    block(context, terrain.shadow, x + 14 * size, y - 44 * size, 26 * size, 44 * size, 10 * size);
    disc(context, terrain.thatch, x - 4 * size, y - 22 * size, 17 * size, 22 * size);
    context.strokeStyle = alpha(terrain.lane, 0.8);
    context.lineWidth = strokes.hair;
    for (const share of [0.75, 0.5, 0.24]) {
        context.beginPath();
        context.ellipse(x - 4 * size, y - 22 * size, 17 * size * share, 22 * size * share, 0, 0, Math.PI * 2);
        context.stroke();
    }
};

// An Old Tractor At Rest, Its Nose To The West
const paintTractor = (context: Paint, x: number, y: number) => {
    longShadow(context, x, y, 92);
    block(context, terrain.slab, x - 66, y - 92, 5, 34, 2);
    block(context, terrain.frond, x - 82, y - 60, 76, 30, 8);
    block(context, terrain.leaf, x - 82, y - 60, 76, 9, 5);
    for (let slit = 0; slit < 4; slit++) block(context, terrain.canopy, x - 76 + slit * 9, y - 46, 4, 13, 1);
    block(context, terrain.frond, x - 12, y - 54, 56, 30, 6);
    for (const post of [-8, 38]) block(context, terrain.canopy, x + post, y - 106, 5, 56, 1);
    block(context, terrain.frond, x - 16, y - 110, 66, 9, 4);
    block(context, terrain.timber, x + 12, y - 68, 20, 16, 4);
    for (const [wheelX, reach] of [[-58, 19], [26, 33]]) {
        disc(context, colours.chrome, x + wheelX, y - reach, reach);
        disc(context, terrain.shade, x + wheelX, y - reach, reach * 0.74);
        disc(context, terrain.gold, x + wheelX, y - reach, reach * 0.42);
        disc(context, terrain.timber, x + wheelX, y - reach, reach * 0.14);
    }
};

// A Tin Milk Churn
const paintChurn = (context: Paint, x: number, y: number) => {
    block(context, terrain.drift, x - 13, y - 34, 26, 35, 6);
    block(context, terrain.capShade, x + 2, y - 33, 8, 32, 4);
    block(context, terrain.drift, x - 8, y - 44, 16, 12, 3);
    block(context, terrain.capShade, x - 10, y - 48, 20, 6, 3);
    block(context, terrain.pack, x - 13, y - 25, 26, 3, 0);
};

// The Duck Pond In Its Hollow, Reeds Round It
const pond: Spot = [66, 948];
const paintPond = (context: Paint) => {
    const random = seeded(12);
    const [x, y] = pond;
    disc(context, terrain.lane, x, y, 124, 62);
    disc(context, terrain.water, x, y + 3, 114, 53);
    disc(context, terrain.shoal, x - 4, y + 6, 92, 40);
    disc(context, terrain.shallows, x - 10, y + 9, 60, 23);
    for (const [leafX, leafY] of [[40, 28], [62, 18], [-40, -24]]) disc(context, terrain.frond, x + leafX, y + leafY, 9, 5);
    for (let reed = 0; reed < 26; reed++) {
        const angle = between(random, -1.2, 0.9);
        tuft(context, pick(random, [terrain.moss, terrain.reed, terrain.crop]), x + Math.cos(angle) * 118, y + Math.sin(angle) * 58 + 6, between(random, 0.7, 1.3));
    }
};

// A Duck Afloat, A Ripple Behind It
const drawDuck = (context: Paint, x: number, y: number, faces: number) => {
    line(context, terrain.wave, strokes.hair, [[x - faces * 12, y + 5], [x - faces * 30, y + 9]]);
    disc(context, terrain.sail, x, y, 12, 7);
    disc(context, terrain.sail, x - faces * 10, y - 4, 5, 3, faces * 0.5);
    disc(context, terrain.sail, x + faces * 9, y - 9, 5.5);
    shape(context, colours.warning, [[x + faces * 13, y - 11], [x + faces * 20, y - 8], [x + faces * 13, y - 6]]);
    disc(context, colours.chrome, x + faces * 11, y - 10, 1.2);
};

const chimney: Spot = [1462, 22];

// The Whole Farm At First Light, Painted Once
const paintFarm = (context: Paint) => {
    const random = seeded(47);
    context.fillStyle = terrain.crown;
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (let patch = 0; patch < 60; patch++) disc(context, alpha(pick(random, [terrain.canopy, terrain.moss]), 0.3), random() * boardWidth, random() * boardHeight, between(random, 50, 150), between(random, 20, 50));
    // The Yard And Its Track Down The West Side
    pool(context, terrain.lane, [[-60, 60], [250, 60], [270, 160], [130, 250], [70, 420], [60, 800], [-60, 880]]);
    for (const rut of [12, 36]) line(context, alpha(terrain.timber, 0.5), 7, [[rut + 60, 210], [rut, 400], [rut - 4, 620], [rut, 860]]);
    context.save();
    traceRail(context, 0);
    context.fillStyle = terrain.field;
    context.fill();
    context.clip();
    // Mown Bands, Clover And Worn Grass Along The Rail
    for (let band = 0; band < 24; band++) shape(context, alpha(band % 2 ? terrain.crop : terrain.meadow, 0.16), [[band * 110 - 420, 1000], [band * 110 - 310, 1000], [band * 110 + 70, 80], [band * 110 - 40, 80]]);
    for (let patch = 0; patch < 46; patch++) disc(context, alpha(pick(random, [terrain.meadow, terrain.moss, terrain.crop]), 0.2), between(random, 60, 1860), between(random, 120, 960), between(random, 50, 170), between(random, 20, 60), between(random, -0.2, 0.2));
    context.strokeStyle = alpha(terrain.lane, 0.34);
    for (const width of [40, 76]) {
        context.lineWidth = width;
        traceRail(context, 0);
        context.stroke();
    }
    for (let blade = 0; blade < 150; blade++) tuft(context, alpha(pick(random, [terrain.leaf, terrain.meadow, terrain.crop]), 0.4), between(random, 70, 1850), between(random, 130, 960), between(random, 0.4, 0.7));
    for (let flower = 0; flower < 170; flower++) disc(context, alpha(pick(random, [terrain.sail, terrain.sail, colours.warning]), 0.4), between(random, 70, 1850), between(random, 130, 960), between(random, 1.5, 2.6));
    // Trees In The East Throw Their Shade Right Across
    for (const [y, wide] of [[270, 50], [450, 64], [640, 44], [800, 70]]) beam(context, colours.chrome, 0.5, [1900, y], [900, y + 230], wide, wide * 2.4);
    context.restore();
    // The Farmhouse, A Hedge And Trees Beyond The Rail
    for (let bush = 0; bush < 60; bush++) disc(context, pick(random, [terrain.canopy, terrain.crown, terrain.frond]), 330 + bush * 22, between(random, 86, 104), between(random, 16, 26), between(random, 12, 20));
    house(context, 1440, 108, 1.5, terrain.plaster, terrain.tile, true);
    block(context, terrain.crag, chimney[0] - 6, chimney[1], 12, 22, 0);
    for (const [x, y, size] of [[300, 108, 1], [1230, 112, 1.1], [1560, 112, 1.2], [1650, 116, 0.9], [980, 108, 0.8], [1902, 300, 1.2], [1896, 470, 1], [1904, 620, 1.2], [1894, 780, 1], [22, 520, 0.9], [14, 700, 1.1], [420, 108, 0.8]]) oak(context, x, y, size);
    paintBarn(context, 92, 170);
    for (const [x, y, size] of [[214, 124, 0.8], [16, 262, 1], [52, 300, 0.8]]) paintBale(context, x, y, size);
    paintTractor(context, 1826, 182);
    paintPond(context);
    // Churns On Their Stand, Bales Waiting For The Cart
    longShadow(context, 1826, 964, 70);
    block(context, terrain.trunk, 1770, 944, 112, 9, 2);
    for (const leg of [1776, 1868]) block(context, terrain.timber, leg, 952, 8, 20, 1);
    for (const x of [1792, 1824, 1856]) paintChurn(context, x, 945);
    for (const [x, y, size] of [[1874, 884, 0.9], [1750, 1000, 0.7]]) paintBale(context, x, y, size);
    for (let blade = 0; blade < 60; blade++) tuft(context, alpha(terrain.leaf, 0.6), between(random, 200, 1740), between(random, 984, 1010), between(random, 0.6, 1));
    // The Rail, Two Bars On Posts
    context.lineWidth = 8;
    context.strokeStyle = terrain.shadow;
    context.save();
    context.translate(-16, 4);
    traceRail(context, 0);
    context.stroke();
    context.restore();
    for (const [up, tone] of [[8, terrain.trunk], [20, terrain.plank]] as const) {
        context.lineWidth = 5;
        context.strokeStyle = tone;
        traceRail(context, up);
        context.stroke();
    }
    for (const [x, y] of posts) {
        block(context, terrain.shadow, x - 30, y - 2, 30, 5, 2);
        block(context, terrain.timber, x - 4, y - 27, 8, 29, 2);
        block(context, terrain.thatch, x + 1, y - 27, 3, 27, 1);
    }
    // Night In The West, First Sun From The East
    nightfall(context, 0.24, 0.1);
    const dawn = context.createLinearGradient(boardWidth, 160, 200, 820);
    dawn.addColorStop(0, alpha(colours.warning, 0.32));
    dawn.addColorStop(0.5, alpha(colours.warning, 0.07));
    dawn.addColorStop(1, alpha(terrain.slate, 0.22));
    context.fillStyle = dawn;
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (const [to, wide] of [[[760, 980], 300], [[1180, 1040], 220], [[420, 640], 240]] as const) beam(context, colours.warning, 0.16, [1960, 60], to, 40, wide);
    for (const side of [-64, 64]) drawGlow(context, 92 + side, 131, 90, colours.warning);
    for (const side of [-13, 13]) drawGlow(context, 1440 + side * 1.5, 86, 50, colours.warning);
    vignette(context, 0.3);
};

// How This Page Last Drew Each Animal
interface Stance extends Point {
    angle: number;
    gone: number;
    low: number;
    at: number;
}

// Sheep Ease This Long, So Late Views Never Jerk Them
const easeFor = 40;

const stances = new Map<string, Stance>();
const stanceOf = (key: string, spot: Point, facing: number, now: number, easing = 0): Stance => {
    const last = stances.get(key);
    // A Jump Is Another Game's Animal
    if (!last || far(last, spot) > 150) {
        const fresh = { x: spot.x, y: spot.y, angle: facing, gone: 0, low: 0, at: now };
        stances.set(key, fresh);
        return fresh;
    }
    const share = easing ? 1 - Math.exp(-Math.max(0, now - last.at) / easing) : 1;
    const [x, y] = [last.x + (spot.x - last.x) * share, last.y + (spot.y - last.y) * share];
    const moved = far(last, { x, y });
    if (moved > 0.2) {
        const turn = Math.atan2(y - last.y, x - last.x) - last.angle;
        last.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, moved / 24);
    }
    last.low += ((moved > 0.2 ? 0 : 1) - last.low) * held((now - last.at) / 250, 0, 1);
    return Object.assign(last, { x, y, gone: last.gone + moved, at: now });
};

const drawFace = (context: Paint, x: number, y: number, ahead: number, black: boolean) => {
    const tone = black ? colours.chrome : terrain.shade;
    for (const side of [-1, 1]) disc(context, tone, x + side * 7.5, y - 2.5, 4.5, 2.4, side * 0.45);
    disc(context, tone, x, y, 5.6, 7.6, -ahead * 0.45);
    disc(context, black ? terrain.snow : terrain.sail, x - ahead * 1.5, y - 7, 5, 3.6);
};

// Wool In Soft Bumps, Its Shade Below
const drawWool = (context: Paint, x: number, y: number, black: boolean) => {
    disc(context, black ? colours.chrome : terrain.capShade, x, y + 1, 18, 13);
    context.fillStyle = black ? terrain.snow : terrain.sail;
    context.beginPath();
    for (const [across, up, reach] of [[-11, 4, 7.5], [-4, 8, 8], [5, 8, 8], [12, 3, 7.5], [1, 1, 10]]) {
        context.moveTo(x + across + reach, y - up);
        context.ellipse(x + across, y - up, reach, reach * 0.85, 0, 0, Math.PI * 2);
    }
    context.fill();
};

// Its Legs Trot As Far As It Went
const drawSheep = (context: Paint, { x, y, angle, gone, low }: Stance, black: boolean, lift: number) => {
    const [ahead, down] = [Math.cos(angle), Math.sin(angle) * 0.6];
    const top = y - lift - Math.abs(Math.sin(gone / 14)) * 2;
    if (black) drawGlow(context, x, y, 62, colours.warning);
    longShadow(context, x, y + 13, 24);
    context.strokeStyle = black ? colours.chrome : terrain.shade;
    context.lineWidth = 3.5;
    context.lineCap = "round";
    context.beginPath();
    for (const [back, side] of [[-9, -1], [-9, 1], [9, 1], [9, -1]]) {
        const swing = lift > 4 ? back * 0.7 : Math.sin(gone / 9 + (back * side > 0 ? 0 : Math.PI)) * 4.5;
        const [hipX, hipY] = [x + ahead * back - down * side * 8, top + 6 + down * back + ahead * side * 3];
        context.moveTo(hipX, hipY);
        context.lineTo(hipX + ahead * swing, hipY + 8 + down * swing);
    }
    context.stroke();
    const head = () => {
        drawFace(context, x + ahead * 19, top - 6 + down * 15 + low * 10, ahead, black);
        if (black) disc(context, colours.warning, x + ahead * 14, top + 5 + down * 14, 4);
    };
    if (down < 0) head();
    drawWool(context, x, top - 1, black);
    if (down >= 0) head();
};

// The Player's Shape Rides On Its Back
const drawDog = (context: Paint, { x, y, angle, gone }: Stance, now: number) => {
    const [ahead, down] = [Math.cos(angle), Math.sin(angle) * 0.62];
    const at = (forth: number, up: number, side = 0): Spot => [x + ahead * forth - down * side, y + 8 + down * forth + ahead * side * 0.6 - up];
    longShadow(context, x, y + 23, 32);
    context.strokeStyle = colours.chrome;
    context.lineWidth = 4.5;
    context.lineCap = "round";
    context.beginPath();
    for (const [back, side] of [[-15, -1], [-15, 1], [16, 1], [16, -1]]) {
        const swing = Math.sin(gone / 13 + (back * side > 0 ? 0 : Math.PI)) * 8;
        context.moveTo(...at(back, -4, side * 8));
        context.lineTo(...at(back + swing, -15, side * 8));
    }
    context.stroke();
    const tail = () => {
        const wag = Math.sin(now / 95) * 7;
        line(context, colours.chrome, 7, [at(-19, 3), at(-30, 6, wag * 0.5), at(-38, 14, wag)]);
        disc(context, terrain.sail, ...at(-38, 14, wag), 3.6);
    };
    const head = () => {
        for (const side of [-1, 1]) {
            const [earX, earY] = at(33, 15, side * 8);
            shape(context, colours.chrome, [[earX - 5, earY + 3], [earX + side * 2, earY - 9], [earX + 5, earY + 3]]);
        }
        disc(context, colours.chrome, ...at(36, 10), 10, 9);
        line(context, terrain.sail, 3.5, [at(32, 17), at(40, 11)]);
        disc(context, terrain.sail, ...at(43, 6), 5.4, 4.6);
        disc(context, colours.chrome, ...at(47, 7), 2.4);
    };
    if (down < 0) head();
    else tail();
    line(context, colours.chrome, 23, [at(-15, 0), at(14, 1)]);
    line(context, terrain.sail, 15, [at(19, -1), at(21, 0)]);
    if (down < 0) tail();
    else head();
};

// Sheep At Home Turn Out Like A Sunflower's Seeds
const placeIn = (pen: Point, place: number): Point => {
    const [turn, reach] = [place * 2.4 + pen.x, Math.min(70, 16 * Math.sqrt(place + 0.5))];
    return { x: pen.x + Math.cos(turn) * reach, y: pen.y + Math.sin(turn) * reach };
};

// Half A Pen's Pales, Their Bar In The Owner's Colour
const drawHurdles = (context: Paint, { x, y }: Point, front: boolean, colour: string) => {
    const from = front ? 0 : Math.PI;
    context.lineCap = "round";
    context.strokeStyle = terrain.plank;
    context.lineWidth = 4;
    context.beginPath();
    for (let pale = 0; pale <= 20; pale++) {
        const [paleX, paleY] = [x + Math.cos(from + (pale * Math.PI) / 20) * penRadius, y + Math.sin(from + (pale * Math.PI) / 20) * penRadius];
        context.moveTo(paleX, paleY);
        context.lineTo(paleX, paleY - 19);
    }
    context.stroke();
    context.strokeStyle = colour;
    context.lineWidth = strokes.ring;
    context.beginPath();
    context.arc(x, y - 11, penRadius, from, from + Math.PI);
    context.stroke();
};

const hopFor = 420;

// Straw, The Owner's Shape And The Sheep At Home
const paintPen = (context: Paint, slot: number, pen: Point, letters: string, shut: boolean) => {
    const { colour, shape: mark } = lookOf(slot);
    const random = seeded(slot + 1);
    disc(context, terrain.timber, pen.x, pen.y, penRadius);
    disc(context, alpha(terrain.lane, 0.6), pen.x, pen.y, penRadius);
    context.strokeStyle = alpha(terrain.thatch, 0.5);
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (let straw = 0; straw < 70; straw++) {
        const [angle, reach, lean] = [random() * Math.PI * 2, Math.sqrt(random()) * 78, random() * Math.PI];
        const [strawX, strawY] = [pen.x + Math.cos(angle) * reach, pen.y + Math.sin(angle) * reach];
        context.moveTo(strawX - Math.cos(lean) * 7, strawY - Math.sin(lean) * 4);
        context.lineTo(strawX + Math.cos(lean) * 7, strawY + Math.sin(lean) * 4);
    }
    context.stroke();
    drawShape(context, mark, pen.x, pen.y, 36, colour, alphas.soft);
    drawHurdles(context, pen, false, colour);
    const home = [...letters].map((letter, place) => ({ ...placeIn(pen, place), black: letter === "b" })).sort((one, other) => one.y - other.y);
    for (const { x, y, black } of home) {
        disc(context, terrain.shadow, x - 5, y + 9, 20, 7);
        drawWool(context, x, y, black);
    }
    if (shut) disc(context, alpha(colours.chrome, alphas.soft), pen.x, pen.y, penRadius);
};

const drawPens = (context: Paint, view: SheepdogView, now: number) => {
    const hopping = Object.values(view.arrivals).filter((arrival) => now < arrival.at + hopFor);
    const settled = Object.entries(view.pens).map(([key, letters]) => {
        const slot = Number(key);
        const still = Math.min(letters.length, ...hopping.filter((arrival) => arrival.slot === slot).map((arrival) => arrival.place));
        return { slot, letters: letters.slice(0, still), shut: view.shut.includes(slot), look: lookOf(slot) };
    });
    drawLayer(context, "sheepdogPens", JSON.stringify([view.starts, settled]), (layer) => {
        for (const { slot, letters, shut } of settled) paintPen(layer, slot, view.starts[slot], letters, shut);
    });
    // Their Faces Dip To The Straw One By One
    for (const { slot, letters } of settled) {
        for (const [place, letter] of [...letters].entries()) {
            const { x, y } = placeIn(view.starts[slot], place);
            const faces = place % 2 ? 1 : -1;
            drawFace(context, x + faces * 13, y - 4 + 5 * Math.max(0, Math.sin(now / 900 + place * 2.3 + slot)), faces, letter === "b");
        }
    }
};

// Where This Page Saw Each Dog Start To Bark
const barks = new Map<string, Point & { at: number }>();
const ringFor = 450;

const drawBarks = (context: Paint, { positions, now }: DrawPage) => {
    for (const [key, spot] of Object.entries(positions ?? {})) {
        const last = barks.get(key);
        // One Right Click Is One Ring
        if (spot?.dashing && !(last && Math.abs(now - last.at) < bark.every / 2)) barks.set(key, { x: spot.x, y: spot.y, at: now });
    }
    for (const [key, { x, y, at }] of barks) {
        const share = (now - at) / ringFor;
        if (share < 0 || share >= 1) continue;
        context.strokeStyle = alpha(lookOf(Number(key)).colour, 0.9 * (1 - share));
        for (const [late, width] of [[0, strokes.bold], [0.16, strokes.thin]]) {
            context.lineWidth = width;
            context.beginPath();
            context.arc(x, y, 30 + ease(share - late) * (bark.reach - 30), 0, Math.PI * 2);
            context.stroke();
        }
    }
};

// Mist Drifts Over The Hollows
const drawMist = (context: Paint, now: number) => {
    for (const [x, y, wide, high, pace] of [[120, 900, 420, 110, 5200], [1500, 960, 520, 90, 6900], [520, 170, 460, 80, 6100], [1780, 420, 300, 130, 7300]]) {
        context.save();
        context.translate(x + Math.sin(now / pace + x) * 70, y + Math.cos(now / pace / 1.3) * 8);
        context.scale(wide, high);
        const mist = context.createRadialGradient(0, 0, 0, 0, 0, 1);
        mist.addColorStop(0, alpha(terrain.cap, 0.2));
        mist.addColorStop(1, alpha(terrain.cap, 0));
        context.fillStyle = mist;
        context.fillRect(-1, -1, 2, 2);
        context.restore();
    }
};

export default {
    id: "sheepdog",
    title: "Sheepdog",
    rule: "Drive the sheep into your own pen, right click barks",
    blurb: "Round them up, bring them home",
    track: "shanty",
    mouse: "run",
    level: true,

    start: (slots, random, goAt) => {
        // Round The Rail By Seat, Neighbours Side By Side
        const ring = [...slots].sort((one, other) => one - other);
        const game: SheepdogGame = {
            random,
            slots,
            endsAt: goAt + length,
            starts: Object.fromEntries(ring.map((slot, place) => [slot, outTo(railSpot(place / ring.length), pensAt)])),
            flock: [],
            flockAt: goAt,
            nextId: 0,
            due: [],
            blackAt: goAt + blackFirst,
            pens: Object.fromEntries(slots.map((slot) => [slot, ""])),
            arrivals: {},
            barked: {},
            latest: Object.fromEntries(slots.map((slot) => [slot, []])),
            atOnce: Object.fromEntries(slots.map((slot) => [slot, 0])),
        };
        // The First Flock Already Grazes Where It Would Trot To
        while (game.flock.length < flockFor(slots.length)) {
            const sheep = trotIn(game, "white", [], goAt);
            const { x, y } = sheep.goal!;
            Object.assign(sheep, { x, y, path: [x, y, x, y] });
        }
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        const open = game.slots.filter((slot) => !game.away?.has(slot));
        const dogs = open.flatMap((slot) => positions[slot] ?? []);
        // Pens Of Away Players And Leavers Turn Sheep Aside
        const shut = Object.entries(game.starts).flatMap(([slot, pen]) => (open.includes(Number(slot)) ? [] : [pen]));
        for (const slot of open) {
            const dog = positions[slot];
            // One Right Click Is One Bark
            if (dog?.dashing && !game.barked[slot]) {
                for (const sheep of game.flock) {
                    const distance = far(sheep, dog) || 1;
                    if (distance < bark.reach && outBy(sheep) <= paddock.reach + 1) sheep.bolt = { x: (sheep.x - dog.x) / distance, y: (sheep.y - dog.y) / distance, until: now + bark.lasts };
                }
                effects.push({ kind: "sound", name: "bump" });
            }
            game.barked[slot] = dog?.dashing;
        }
        moveFlock(game, dogs, shut, now);
        for (const sheep of game.flock) {
            const slot = open.find((slot) => far(sheep, game.starts[slot]) < penRadius);
            if (slot !== undefined) bringHome(game, sheep, slot, now, effects);
        }
        for (const time of game.due) if (now >= time) trotIn(game, "white", dogs, now);
        game.due = game.due.filter((time) => now < time);
        if (now >= game.blackAt) {
            game.blackAt = Infinity;
            trotIn(game, "black", dogs, now);
            effects.push({ kind: "sound", name: "signal" });
        }
        for (const [id, arrival] of Object.entries(game.arrivals)) if (now >= arrival.at + popFor) delete game.arrivals[id];
        // A Millisecond Of Slack, So Rounding Never Costs A Tick
        if (now < game.flockAt + flockEvery - 1) return;
        game.flockAt = Math.round(now);
        for (const sheep of game.flock) sheep.path = [sheep.path[2], sheep.path[3], Math.round(sheep.x), Math.round(sheep.y)];
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        flock: Object.fromEntries(game.flock.map((sheep) => [sheep.id, sheep.path])),
        flockAt: game.flockAt,
        black: game.flock.find((sheep) => sheep.kind === "black")?.id ?? null,
        pens: game.pens,
        shut: Object.keys(game.starts).map(Number).filter((slot) => !game.slots.includes(slot) || game.away?.has(slot)),
        arrivals: game.arrivals,
    }),

    // Right Click Only Signals A Bark
    control: (view, slot): Control => ({ mode: "run", at: view.starts[slot], walls, dash: { factor: 1, cooldown: bark.every } }),

    // Goes Round Behind A Sheep And Pushes It Home
    bot: (view, { slot, now, at, positions, luck }) => {
        const choices = Object.entries(view.flock).map(([id, path]) => {
            const spot = along(path, now - view.flockAt);
            const taken = Object.entries(positions).some(([key, rival]) => rival && Number(key) !== slot && far(rival, spot) < Math.min(200, far(at, spot)));
            return { ...spot, cost: far(spot, view.starts[slot]) + far(spot, at) * 0.8 + (taken ? 500 : 0) - (Number(id) === view.black ? 300 : 0) + luck(`sheep ${id}`) * 150 };
        });
        if (!choices.length || luck(`rest ${Math.floor(now / 900)}`) < 0.45) return null;
        const home = view.starts[slot];
        const sheep = choices.reduce((best, choice) => (choice.cost < best.cost ? choice : best));
        const behind = Math.atan2(sheep.y - home.y, sheep.x - home.x) + (luck(`aim ${Math.floor(now / 500)}`) - 0.5) * 0.8;
        const own = Math.atan2(at.y - sheep.y, at.x - sheep.x);
        const turn = Math.atan2(Math.sin(behind - own), Math.cos(behind - own));
        const [angle, gap] = Math.abs(turn) < 0.6 ? [behind, 95] : [own + held(turn, -0.8, 0.8), 170];
        const aim = { x: sheep.x + Math.cos(angle) * gap, y: sheep.y + Math.sin(angle) * gap };
        // It Trots At 420 Px/s Where A Person Sprints
        const step = Math.min(1, 7 / (far(at, aim) || 1));
        return { x: at.x + (aim.x - at.x) * step, y: at.y + (aim.y - at.y) * step, dash: Math.abs(turn) < 0.2 && far(sheep, home) < 380 && far(sheep, at) < 200 && luck(`bark ${Math.floor(now / 400)}`) < 0.3 };
    },

    draw: (context, view, page) => {
        const { now } = page;
        drawLayer(context, "sheepdog", "farm", paintFarm);
        smoke(context, ...chimney, now);
        for (const [index, [across, down]] of [[-20, -14], [24, 8], [-46, 14]].entries()) {
            const swim = now / 5200 + index * 2.3;
            drawDuck(context, pond[0] + across + Math.sin(swim) * 22, pond[1] + down + Math.sin(now / 700 + index) * 1.2, Math.cos(swim) > 0 ? 1 : -1);
        }
        drawPens(context, view, now);
        // Whatever Stands Nearer Is Drawn Later
        const standing: { y: number; draw: () => void }[] = [];
        for (const [id, path] of Object.entries(view.flock)) {
            const spot = along(path, now - view.flockAt);
            const stance = stanceOf(`sheep ${id}`, spot, Number(id) * 2.4, now, easeFor);
            // A Hop Over The Rail On Its Way In
            const lift = 24 * Math.max(0, 1 - ((outBy(stance) - railAt) / (railAt - paddock.reach)) ** 2);
            standing.push({ y: stance.y, draw: () => drawSheep(context, stance, Number(id) === view.black, lift) });
        }
        for (const [id, { slot, place, x, y, at }] of Object.entries(view.arrivals)) {
            const share = held((now - at) / hopFor, 0, 1);
            if (share === 1) continue;
            const pen = view.starts[slot];
            const spot = placeIn(pen, place);
            const stance = stanceOf(`sheep ${id}`, { x: x + (spot.x - x) * share, y: y + (spot.y - y) * share }, 0, now, easeFor);
            standing.push({ y: pen.y + penRadius + 1, draw: () => drawSheep(context, stance, view.pens[slot][place] === "b", 30 * Math.sin(share * Math.PI)) });
        }
        for (const [key, spot] of Object.entries(page.positions ?? {})) {
            if (!spot) continue;
            const stance = stanceOf(`dog ${key}`, spot, Math.atan2(boardHeight / 2 - spot.y, boardWidth / 2 - spot.x), now);
            standing.push({ y: spot.y, draw: () => drawDog(context, stance, now) });
        }
        for (const key of Object.keys(view.pens)) {
            const { x, y } = view.starts[Number(key)];
            const { colour, shape: mark } = lookOf(Number(key));
            standing.push({
                y: y + penRadius,
                draw: () => {
                    drawHurdles(context, { x, y }, true, colour);
                    block(context, terrain.timber, x - 21, y + penRadius - 26, 42, 32, 6);
                    block(context, terrain.trunk, x - 18, y + penRadius - 23, 36, 26, 4);
                    drawShape(context, mark, x, y + penRadius - 10, 8, colour);
                },
            });
        }
        for (const { draw } of standing.sort((one, other) => one.y - other.y)) draw();
        drawMist(context, now);
        drawBarks(context, page);
        for (const { slot, x, y, at, place } of Object.values(view.arrivals)) drawPop(context, `+${kinds[kindOf(view.pens[slot][place])].worth}`, x, y - 34, now - at, lookOf(slot).colour);
    },

    scoreOf: (view, slot) => String(worthOf(view.pens[slot])),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: worthOf(game.pens[slot]) })),

    resultOf: (game, slot) => countText(worthOf(game.pens[slot]), "Point"),

    award: (game) => ({
        title: "Good Dog",
        lines: ["Who is a good dog, then", "Never lost one on the way"],
        lowest: false,
        entries: game.slots.filter((slot) => game.atOnce[slot] >= 2).map((slot) => ({ slot, value: game.atOnce[slot], text: `${game.atOnce[slot]} at Once` })),
    }),
} satisfies MiniGame<SheepdogGame, SheepdogView>;

import type { BotMove, BotPage, BySlot, Control, DrawPage, Effect, MiniGame, MiniGameState, Pillar, Point, Positions, Random, Rectangle, SomeSlots, Wall } from "../Contract.ts";
import { apart, clamp, fenceOf, mix, roomiest } from "../Geometry.ts";
import { mostBehind } from "../Lag.ts";
import { lookOf, yoursLast } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { lead, zeros } from "../Rounds.ts";
import { bump, nearestTo, runnerRadius, shoveStun, touchesAny } from "../Runner.ts";
import { block, bush, disc, drawMirrored, flood, house, lamp, line, litOnce, luckAt, lure, type Paint, pine, pool, ring, rocks, shade, shadow, shape, shine, type Spot, tuft, vignette } from "../Scenery.ts";
import { alpha, belowCue, boardHeight, boardWidth, colours, domed, drawGlow, drawLayer, drawPlate, drawPop, drawSoon, ease, fadeFor, glideOf, hitFor, hudHeight, popFor, strokes, terrain } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import type { Coast } from "../Toy/Beach.ts";
import { alongEdge, laceAt, layBeach, laySea, layThings, seas } from "../Toy/Beach.ts";
import { cutter, foam, foamKinds, gull as gullToy, gullPhases, seaShell } from "../Toy/Seaside.ts";
import type { Wanted } from "../Toy/Toys.ts";
import { drawToy, drawToyLayer, hasToys, inWeather } from "../Toy/Toys.ts";
import { drawGull } from "./Broadside.ts";
import { flipped, wayRound } from "./Wake.ts";

type WaveKind = "plain" | "slanted" | "gap" | "tongue" | "fingers" | "double" | "big" | "quick" | "side";

export interface Wave {
    kind: WaveKind;
    at: number;
    reach: number;
    spot: number;
}

interface Shell extends Point {
    worth: number;
    born: number;
}

interface Pop extends Point {
    slot: number;
    worth: number;
    at: number;
    home?: true;
}

export interface HighTideGame extends MiniGameState {
    endsAt: number;
    random: Random;
    beach: string;
    mirrored: boolean;
    walls: Wall[];
    open: Point[];
    starts: { [slot: number]: Point };
    nextId: number;
    shells: { [id: string]: Shell };
    shellAt: number;
    deck: (readonly [kind: WaveKind, side: number])[];
    wave: Wave | null;
    waveAt: number;
    washed: boolean;
    carried: BySlot;
    points: BySlot;
    best: BySlot;
    struck: SomeSlots;
    knocked: SomeSlots;
    pauses: { [pair: string]: number | undefined };
    pops: Pop[];
}

interface HighTideView extends Pick<HighTideGame, "endsAt" | "beach" | "mirrored" | "walls" | "starts" | "shells" | "wave" | "carried" | "points" | "struck" | "pops"> {}

export const length = 70000;
export const dry = 380;
export const rest = 1640;
const [shellTop, shellBottom] = [hudHeight + 70, boardHeight - hudHeight - 40];

export const pace = { empty: 560, each: 14, least: 360 };
const ebbSpeed = 640;
const pulled = 0.22;
const furthest = 1260;
export const firstWave = 4500;
const quiet = [3200, 1200] as const;

export const waves: { [kind in WaveKind]: { warn: number; speed: number; stand: number; reach: readonly [number, number]; says?: string } } = {
    plain: { warn: 750, speed: 1000, stand: 500, reach: [440, 1100] },
    slanted: { warn: 750, speed: 1000, stand: 500, reach: [420, 540], says: "Slanted Wave" },
    gap: { warn: 900, speed: 1000, stand: 700, reach: [410, 520], says: "Find the Gap" },
    tongue: { warn: 750, speed: 1100, stand: 500, reach: [400, 480], says: "Long Tongue" },
    fingers: { warn: 900, speed: 1000, stand: 600, reach: [420, 540], says: "Three Tongues" },
    double: { warn: 750, speed: 1000, stand: 400, reach: [420, 600], says: "Double Wave" },
    big: { warn: 1200, speed: 620, stand: 1400, reach: [400, 410], says: "Big Slow Wave" },
    quick: { warn: 600, speed: 1700, stand: 100, reach: [640, 980], says: "Quick Wave" },
    side: { warn: 900, speed: 900, stand: 600, reach: [430, 700], says: "From the Side" },
};
export const everyWave = (Object.keys(waves) as WaveKind[]).flatMap((kind) => (kind === "slanted" || kind === "side" ? [-1, 1] : [kind === "plain" ? 0 : 1]).map((side) => [kind, side] as const));

export const stunFor = 700;
const washSpeed = 1700;

export const pearl = 5;
export const shellRadius = 24;
const pearlShare = 0.07;
const spotTries = 6;
const levelMost = 100;

const fence = fenceOf(hudHeight + 24, boardHeight - hudHeight, 0, rest + runnerRadius);

export const worthAt = (x: number): number => clamp(1 + Math.floor((x - dry) / ((rest - dry) / 3)), 1, 3);
export const shellsFor = (present: number): number => 14 + present * 4;
export const trickleEvery = (present: number): number => 1600 / Math.max(1, present);
export const trickleFrom = 800;
export const paceOf = (carried: number): number => Math.max(pace.least, pace.empty - carried * pace.each);

const smooth = (share: number): number => clamp(share, 0, 1) ** 2 * (3 - 2 * clamp(share, 0, 1));

const reachAt = ({ kind, reach, spot }: Wave, y: number): number => {
    const off = Math.abs(y - spot);
    if (kind === "slanted") return reach + (spot < boardHeight / 2 ? y : boardHeight - y) * 0.72;
    if (kind === "gap") return reach + (1420 - reach) * smooth((190 - off) / 90);
    if (kind === "tongue") return 1330 - (1330 - reach) * Math.exp(-((off / 250) ** 2));
    if (kind === "fingers") return reach + (1300 - reach) * smooth(0.5 - 0.95 * Math.cos(((y - spot) / 330) * Math.PI * 2));
    return reach;
};

const drawnTo = (reach: number): number => rest + Math.max(0, furthest - reach) * pulled;
const firstOf = ({ reach }: Wave) => reach + 420;
const doubleTurns = (wave: Wave): [number, number] => {
    const turns = wave.at + ((drawnTo(wave.reach) - firstOf(wave)) / waves.double.speed) * 1000 + 250;
    return [turns, turns + 600];
};

export const standsAt = (wave: Wave): number => {
    const { speed } = waves[wave.kind];
    if (wave.kind === "side") return Math.round(wave.at + (wave.reach / speed) * 1000);
    if (wave.kind !== "double") return Math.round(wave.at + ((drawnTo(wave.reach) - wave.reach) / speed) * 1000);
    return Math.round(doubleTurns(wave)[1] + ((firstOf(wave) + 0.6 * ebbSpeed - wave.reach) / speed) * 1000);
};
export const ebbsAt = (wave: Wave): number => standsAt(wave) + waves[wave.kind].stand;
const overAt = (wave: Wave): number => ebbsAt(wave) + ((wave.kind === "side" ? wave.reach : rest - wave.reach) / ebbSpeed) * 1000;

const bulge = (y: number, now: number): number => Math.sin(y / 170 + now / 2600) * 24 + Math.sin(y / 67 - now / 1900) * 9;

const boxOf = (wall: Wall): Rectangle => (wall.radius != null ? { x: wall.x - wall.radius, y: wall.y - wall.radius, width: wall.radius * 2, height: wall.radius * 2 } : wall);

const leeward = 10;
const held = (walls: readonly Wall[], y: number, edge: number): number =>
    walls.reduce((kept, wall) => {
        const { x, y: top, width, height } = boxOf(wall);
        const stop = x + width * (wall.radius == null ? 1 : 0.8);
        return stop > kept ? kept + (stop - kept) * smooth((leeward - Math.max(top - y, y - top - height)) / 30) : kept;
    }, edge);

export const seaAt = (wave: Wave | null, y: number, now: number, walls: readonly Wall[] = []): number => {
    const edge = () => {
        if (!wave || wave.kind === "side") return rest;
        const { warn, speed } = waves[wave.kind];
        if (now < wave.at - warn) return rest;
        const reach = reachAt(wave, y);
        const far = drawnTo(reach);
        if (now < wave.at) return rest + (far - rest) * ease((now - wave.at + warn) / (warn * 0.8));
        if (now >= ebbsAt(wave)) return Math.min(rest, reach + ((now - ebbsAt(wave)) / 1000) * ebbSpeed);
        if (wave.kind !== "double") return Math.max(reach, far - ((now - wave.at) / 1000) * speed);
        const [turns, again] = doubleTurns(wave);
        const first = firstOf(wave);
        if (now < turns) return Math.max(first, far - ((now - wave.at) / 1000) * speed);
        if (now < again) return first + ((now - turns) / 1000) * ebbSpeed;
        return Math.max(reach, first + 0.6 * ebbSpeed - ((now - again) / 1000) * speed);
    };
    return held(walls, y, edge() + bulge(y, now));
};

const shallow = 40;
export const sideAt = (wave: Wave | null, x: number, now: number, walls: readonly Wall[] = []): number => {
    if (wave?.kind !== "side" || now < wave.at - waves.side.warn) return 0;
    const grown = now < wave.at ? shallow * ease((now - wave.at + waves.side.warn) / waves.side.warn) : now < ebbsAt(wave) ? Math.min(wave.reach, shallow + ((now - wave.at) / 1000) * waves.side.speed) : Math.max(0, wave.reach - ((now - ebbsAt(wave)) / 1000) * ebbSpeed);
    const deep = grown * smooth((x - dry - 10) / 190) + (bulge(x, now) * Math.min(grown, 200)) / 200;
    const over = wave.spot < boardHeight / 2;
    return Math.max(
        0,
        walls.reduce((kept, wall) => {
            const { x: left, y, width, height } = boxOf(wall);
            const stop = (over ? y + height * 0.2 : boardHeight - y - height * 0.8) - hudHeight;
            return stop < kept ? kept + (stop - kept) * smooth((leeward - Math.max(left - x, x - left - width)) / 30) : kept;
        }, deep),
    );
};

export const catches = (wave: Wave | null, { x, y }: Point, now: number, walls: readonly Wall[] = []): boolean => {
    if (!wave || now < wave.at || now >= ebbsAt(wave)) return false;
    if (wave.kind === "side") return (wave.spot < boardHeight / 2 ? y : boardHeight - y) - hudHeight + runnerRadius / 2 < sideAt(wave, x, now, walls);
    return seaAt(wave, y, now, walls) < x - runnerRadius / 2;
};

const scattered = (random: Random, count: number, sizes: readonly [number, number], apartBy = 120): Pillar[] => {
    let laid: Pillar[] = [];
    while (laid.length < count) {
        laid = [];
        for (let attempt = 0; laid.length < count && attempt < 200; attempt++) {
            const radius = whole(random, ...sizes);
            const next = { x: whole(random, dry + 120 + radius, rest - 130 - radius), y: whole(random, hudHeight + 130 + radius, boardHeight - hudHeight - 110 - radius), radius };
            if (laid.every((other) => apart(other, next) >= other.radius + radius + apartBy)) laid.push(next);
        }
    }
    return laid;
};

export const beaches: { [beach: string]: (random: Random) => Wall[] } = {
    flats: () => [],
    boulders: (random) => scattered(random, 7, [42, 66]),
    pier: (random) => {
        const [y, broken] = [whole(random, 410, 610), whole(random, 960, 1240)];
        return [{ x: 620, y, width: broken - 620, height: 64 }, { x: broken + 170, y, width: rest + 90 - broken - 170, height: 64 }];
    },
    groynes: (random) => [250, 445, 640, 835].map((y, row) => ({ x: whole(random, 0, 90) + (row % 2 ? 900 : 560), y: y + whole(random, -22, 22), width: whole(random, 500, 600), height: 26 })),
    wreck: (random) => {
        const hull = { x: whole(random, 720, 900), y: whole(random, 400, 560), width: 430, height: 120 };
        const cargo = scattered(random, 14, [30, 36], 60).filter((crate) => crate.x < hull.x - 110 || crate.x > hull.x + hull.width + 110 || crate.y < hull.y - 110 || crate.y > hull.y + hull.height + 110);
        return [hull, ...cargo.slice(0, 5)];
    },
    harbour: (random) => [
        { x: whole(random, 760, 900), y: 60, width: 58, height: whole(random, 220, 290) },
        { x: whole(random, 1180, 1330), y: whole(random, 750, 820), width: 58, height: 300 },
        { x: whole(random, 560, 640), y: whole(random, 640, 760), width: 130, height: 58 },
        { x: whole(random, 1020, 1240), y: whole(random, 470, 560), width: 150, height: 58 },
    ],
    castles: (random) => scattered(random, 5, [58, 74]),
    boats: (random) =>
        scattered(random, 5, [84, 90], 70).flatMap(({ x, y }) => {
            const turn = between(random, -0.7, 0.7);
            return [-1, 1].map((side) => ({ x: Math.round(x + Math.cos(turn) * 42 * side), y: Math.round(y + Math.sin(turn) * 42 * side), radius: 42 }));
        }),
    pools: (random) => scattered(random, 5, [66, 92]),
};

const layShells = (game: HighTideGame, count: number, from: number, positions: Positions, bornAt: (spot: Point) => number) => {
    const { random } = game;
    for (let left = count - Object.keys(game.shells).length; left > 0; left--) {
        const others = [...Object.values(game.shells), ...Object.values(positions).flatMap((spot) => spot ?? [])];
        const rare = random() < pearlShare;
        const free = game.open.filter(({ x }) => x >= (rare ? rest - 100 : from));
        const spot = roomiest(spotTries, others, () => pick(random, free));
        game.shells[game.nextId++] = { ...spot, worth: rare ? pearl : worthAt(spot.x), born: Math.round(bornAt(spot)) };
    }
};

const baredAt = (wave: Wave, { x, y }: Point): number => {
    const from = wave.kind === "side" ? wave.reach - (wave.spot < boardHeight / 2 ? y : boardHeight - y) + hudHeight : x - reachAt(wave, y);
    return ebbsAt(wave) + (Math.max(0, from) / ebbSpeed) * 1000;
};

const startsOf = (slots: readonly number[]): { [slot: number]: Point } =>
    Object.fromEntries(slots.map((slot, place) => [slot, { x: slots.length > 6 && place % 2 ? 236 : 316, y: Math.round(550 + (place - (slots.length - 1) / 2) * Math.min(150, 760 / slots.length)) }]));

const across = <Each extends Point>(mirrored: boolean, spot: Each): Each => (mirrored ? { ...spot, x: boardWidth - spot.x } : spot);
const acrossAll = (mirrored: boolean, positions: Positions): Positions =>
    mirrored ? Object.fromEntries(Object.entries(positions).map(([slot, spot]) => [slot, spot && { ...across(true, spot), from: spot.from && across(true, spot.from) }])) : positions;

interface Look {
    sand: string;
    damp: readonly [string, string, string, string];
    sea: readonly [string, string, string, string];
    shore: (context: Paint, sand: string) => void;
    off: (context: Paint) => void;
    thing: (context: Paint, wall: Wall, index: number, walls: readonly Wall[]) => void;
}

const golden = { sand: "#87744a", damp: ["#776a4e", "#6a604a", "#5b5a4c", "#4d5a56"] } as const;
const pale = { sand: "#8f866f", damp: ["#837b66", "#746f60", "#646a60", "#536664"] } as const;
const rosy = { sand: "#8d705a", damp: ["#80695a", "#716058", "#625b57", "#4f5a5c"] } as const;
const ashen = { sand: "#5f6266", damp: ["#55595e", "#4b5157", "#434b52", "#3a4b54"] } as const;
const silty = { sand: "#7b7452", damp: ["#6c6a4e", "#60634c", "#545d4d", "#475b55"] } as const;

const blue = ["#8fe0e6", "#4fc3d6", "#2ba0c4", "#1d6fa5"] as const;
const green = ["#b0ecd4", "#62d2b4", "#2fae9b", "#1b7d86"] as const;
const deep = ["#a4daf0", "#5aaee0", "#3383c4", "#22579c"] as const;

const paintHut = (context: Paint, colour: string, x: number, y: number) => {
    shadow(context, x, y + 6, 62);
    for (const leg of [-42, 34]) block(context, terrain.timber, x + leg, y - 4, 9, 12, 3);
    block(context, terrain.trunk, x - 56, y - 8, 112, 10, 4);
    for (let plank = 0; plank < 8; plank++) block(context, plank % 2 ? terrain.sail : colour, x - 48 + plank * 12, y - 76 + Math.abs(plank - 3.5) * 3, 12.5, 68 - Math.abs(plank - 3.5) * 3, 2);
    block(context, terrain.timber, x - 15, y - 52, 30, 45, [12, 12, 2, 2]);
    block(context, colour, x - 11, y - 48, 22, 41, [9, 9, 2, 2]);
    disc(context, terrain.sail, x + 6, y - 26, 2.6);
    line(context, terrain.cap, 12, [[x - 58, y - 64], [x, y - 102], [x + 58, y - 64]]);
    for (const side of [-1, 1]) line(context, terrain.cap, 12, [[x, y - 102], [x + side * 58, y - 64]]);
    disc(context, terrain.water, x, y - 74, 8);
    disc(context, terrain.shallows, x - 2, y - 76, 4);
};

const paintParasol = (context: Paint, colour: string, x: number, y: number, size: number) => {
    shade(context, x, y + 4, size * 1.15);
    for (let slice = 0; slice < 10; slice++) {
        const at = (turn: number, reach: number): Spot => [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach];
        const [from, to] = [(slice * Math.PI) / 5, ((slice + 1) * Math.PI) / 5];
        pool(context, slice % 2 ? terrain.sail : colour, [[x, y], at(from, size * 0.5), at(from, size), at((from + to) / 2, size * 1.12), at(to, size), at(to, size * 0.5)]);
    }
    disc(context, terrain.cap, x, y, 5);
};

const paintTowel = (context: Paint, colour: string, x: number, y: number, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, colour, -40, -20, 80, 40, 6);
    for (const stripe of [-28, 20]) block(context, terrain.sail, stripe, -20, 8, 40, 1);
    block(context, terrain.cap, -38, -12, 18, 24, 8);
    context.restore();
};

const paintHuts = (context: Paint) => {
    for (const [colour, y] of [[terrain.tile, 176], [terrain.slate, 322], [terrain.moss, 468], [terrain.thatch, 614], [terrain.cascade, 760], [terrain.bloom, 906]] as const) paintHut(context, colour, 92, y);
    for (const [colour, x, y, turn] of [[terrain.slate, 244, 968, -0.2], [terrain.tile, 226, 140, 0.3]] as const) paintTowel(context, colour, x, y, turn);
    paintParasol(context, terrain.tile, 318, 1000, 44);
    paintParasol(context, terrain.slate, 300, 112, 42);
    for (const [x, y, size] of [[22, 250, 1], [30, 540, 0.8], [20, 836, 1.1], [178, 1010, 0.9], [170, 84, 0.8]]) tuft(context, terrain.leaf, x, y, size * 1.5);
};

const paintCliffs = (context: Paint) => {
    const random = seeded(61);
    const face = (out: number): Spot[] => [[-60, -60], ...Array.from({ length: 21 }, (_, step): Spot => [out + Math.sin(step * 1.3) * 16 + Math.sin(step * 2.9 + out) * 12, step * 58 - 40]), [-60, 1160]];
    for (const [out, tone] of [[232, terrain.shade], [206, terrain.cliff], [164, terrain.crag], [128, terrain.pack], [96, terrain.moss], [70, terrain.meadow], [34, terrain.leaf]] as const) pool(context, tone, face(out));
    for (let crack = 0; crack < 26; crack++) {
        const [x, y] = [between(random, 120, 206), between(random, 70, 1030)];
        line(context, alpha(terrain.shade, 0.5), strokes.ring, [[x, y], [x + between(random, 10, 24), y + between(random, -10, 14)], [x + between(random, 26, 40), y + between(random, 4, 26)]]);
    }
    for (let step = 0; step < 12; step++) block(context, step % 2 ? terrain.plank : terrain.trunk, 106 + step * 13, 516 + step * 7, 20, 54, 4);
    for (const side of [510, 576]) line(context, terrain.timber, 5, [[104, side - 4], [260, side + 82]]);
    for (const [x, y, size] of [[40, 160, 1.5], [54, 330, 1.2], [30, 470, 1.7], [48, 700, 1.4], [34, 880, 1.6], [60, 1010, 1.2]]) bush(context, random, x, y, size);
    for (const [x, y, size] of [[18, 260, 1.5], [22, 610, 1.7], [16, 800, 1.5], [26, 964, 1.4]]) pine(context, x, y, size);
    for (const [x, y, size] of [[246, 190, 1.6], [262, 372, 1.2], [240, 760, 1.8], [266, 930, 1.3], [250, 1030, 1.6]]) rocks(context, x, y, size);
};

const paintStall = (context: Paint, colour: string, x: number, y: number) => {
    shadow(context, x, y + 4, 66);
    block(context, terrain.plank, x - 54, y - 46, 108, 48, 6);
    block(context, terrain.shade, x - 46, y - 66, 92, 30, 4);
    for (const [ware, tone] of [terrain.gold, terrain.tile, terrain.leaf, terrain.bloom, terrain.lava].entries()) disc(context, tone, x - 34 + ware * 17, y - 42, 8);
    for (let stripe = 0; stripe < 8; stripe++) block(context, stripe % 2 ? terrain.sail : colour, x - 64 + stripe * 16, y - 94, 16.5, 34, [4, 4, 8, 8]);
    for (const side of [-56, 50]) block(context, terrain.timber, x + side, y - 70, 6, 72, 3);
};

const paintStalls = (context: Paint) => {
    const random = seeded(29);
    block(context, terrain.slab, -60, -60, 236, 1220, 20);
    for (let row = 0; row < 20; row++) for (let column = 0; column < 4; column++) block(context, alpha(random() < 0.5 ? terrain.cap : terrain.shade, 0.12), column * 44 - 8 + (row % 2) * 20, row * 56 - 20, 38, 50, 6);
    block(context, terrain.cap, 168, -60, 16, 1220, 6);
    for (let post = 0; post < 14; post++) disc(context, terrain.sail, 176, 40 + post * 78, 12);
    for (const [colour, y] of [[terrain.macaw, 214], [terrain.bloom, 404], [terrain.moss, 594], [terrain.lava, 784], [terrain.gold, 974]] as const) paintStall(context, colour, 84, y);
    for (const y of [300, 690]) lamp(context, 158, y + 20, 92);
    for (const [colour, x, y, size] of [[terrain.tile, 268, 150, 42], [terrain.macaw, 246, 430, 36], [terrain.gold, 276, 984, 44]] as const) paintParasol(context, colour, x, y, size);
    paintTowel(context, terrain.bloom, 250, 224, 0.4);
    paintTowel(context, terrain.cascade, 236, 900, -0.3);
};

const paintDunes = (context: Paint, sand: string) => {
    const random = seeded(83);
    for (let hill = 0; hill < 17; hill++) {
        const [x, y, wide] = [between(random, -20, 150), 40 + hill * 64, between(random, 90, 150)];
        shade(context, x, y + 6, wide * 0.95, wide * 0.5);
        disc(context, sand, x, y, wide, wide * 0.44);
        disc(context, alpha(terrain.sail, 0.16), x - 8, y - wide * 0.12, wide * 0.8, wide * 0.26);
        for (let blade = 0; blade < 4; blade++) tuft(context, pick(random, [terrain.leaf, terrain.crop, terrain.frond]), x + between(random, -70, 70), y - between(random, 8, 34), between(random, 1.2, 2.3));
    }
    for (let post = 0; post < 16; post++) block(context, terrain.trunk, 236 + Math.sin(post * 0.7) * 12, 70 + post * 62, 9, 34, 4);
    for (const down of [8, 22]) line(context, alpha(terrain.timber, 0.9), strokes.thin, Array.from({ length: 16 }, (_, post): Spot => [241 + Math.sin(post * 0.7) * 12, 70 + post * 62 + down]));
    paintParasol(context, terrain.bloom, 306, 130, 38);
    paintTowel(context, terrain.gold, 300, 988, 0.2);
};

const paintQuay = (context: Paint) => {
    const random = seeded(47);
    block(context, terrain.slab, -60, -60, 244, 1220, 12);
    for (let stone = 0; stone < 19; stone++) {
        block(context, stone % 2 ? terrain.stone : terrain.rock, 138, stone * 60 - 40, 48, 56, 8);
        block(context, alpha(terrain.cap, 0.12), 144, stone * 60 - 36, 30, 12, 5);
    }
    for (const [y, wall, roof] of [[206, terrain.tile, terrain.slate], [520, terrain.plaster, terrain.tile], [850, terrain.cascade, terrain.shade]] as const) house(context, 66, y, 2.1, wall, roof);
    for (const y of [300, 620, 940]) {
        disc(context, terrain.shade, 162, y, 15);
        disc(context, terrain.crag, 162, y - 5, 11);
    }
    for (const [x, y] of [[40, 300], [84, 316], [58, 270], [44, 640], [92, 628], [50, 960], [96, 972], [70, 932]]) {
        block(context, terrain.plank, x - 20, y - 18, 40, 34, 4);
        line(context, terrain.timber, strokes.thin, [[x - 16, y - 1], [x + 16, y - 1]]);
    }
    for (const y of [410, 730]) for (let coil = 3; coil > 0; coil--) ring(context, coil % 2 ? terrain.thatch : terrain.timber, 6, 100, y, coil * 9, coil * 7);
    for (const [left, top] of [[206, 400], [212, 760]]) {
        for (const post of [0, 104]) block(context, terrain.timber, left + post, top, 8, 60, 4);
        context.strokeStyle = alpha(terrain.sail, 0.5);
        context.lineWidth = strokes.hair;
        context.beginPath();
        for (let knot = 0; knot < 9; knot++) {
            context.moveTo(left + 6 + knot * 12, top + 8 + Math.sin((knot / 8) * Math.PI) * 6);
            context.lineTo(left + 18 + ((knot * 12) % 84), top + 44 + random() * 8);
            context.moveTo(left + 96 - knot * 10, top + 8);
            context.lineTo(left + 80 - ((knot * 10) % 70), top + 50);
        }
        context.stroke();
    }
};

const ripples = (context: Paint, x: number, y: number, wide: number) => {
    for (const [share, strength] of [[1.2, 0.2], [1, 0.36]]) disc(context, `rgba(255, 255, 255, ${strength})`, x, y, wide * share, wide * share * 0.36);
};

const lantern: Spot = [1806, 236];
const paintLight = (context: Paint) => {
    const [x, y] = lantern;
    ripples(context, x, y + 226, 80);
    for (const [along, down, size] of [[-38, 226, 2.4], [40, 232, 2.2], [0, 242, 2.9]]) rocks(context, x + along, y + down, size);
    shape(context, terrain.cap, [[x - 34, y + 218], [x - 22, y + 22], [x + 22, y + 22], [x + 34, y + 218]], 10);
    for (const [top, foot, wide] of [[60, 98, 24], [136, 176, 29]]) shape(context, terrain.tile, [[x - wide + 1.5, y + top], [x + wide - 1.5, y + top], [x + wide + 2, y + foot], [x - wide - 2, y + foot]], 5);
    shape(context, terrain.shadow, [[x + 8, y + 22], [x + 22, y + 22], [x + 34, y + 218], [x + 12, y + 218]], 8);
    for (const [down, high] of [[112, 16], [188, 24]]) block(context, terrain.timber, x - 7, y + down, 14, high, [7, 7, 2, 2]);
    block(context, terrain.shade, x - 32, y + 14, 64, 10, 5);
    block(context, terrain.shallows, x - 17, y - 16, 34, 30, 4);
    disc(context, terrain.gold, x, y - 1, 9);
    shape(context, terrain.tile, [[x - 24, y - 14], [x, y - 44], [x + 24, y - 14]], 8);
};

const paintArch = (context: Paint) => {
    ripples(context, 1800, 420, 116);
    for (const [tone, shift] of [[terrain.shade, 8], [terrain.cliff, 0]] as const) shape(context, tone, [[1706 + shift, 420], [1722 + shift, 300], [1772 + shift, 236], [1838 + shift, 240], [1888 + shift, 306], [1896 + shift, 420], [1846 + shift, 424], [1840 + shift, 340], [1806 + shift, 306], [1770 + shift, 340], [1764 + shift, 424]], 18);
    shape(context, terrain.crag, [[1722, 400], [1736, 306], [1780, 250], [1816, 250], [1776, 296], [1750, 340], [1744, 404]], 16);
    shape(context, terrain.moss, [[1744, 288], [1774, 232], [1838, 236], [1876, 288], [1832, 262], [1782, 260]], 14);
    for (const [x, y, size] of [[1790, 236, 1.5], [1826, 238, 1.2]]) tuft(context, terrain.leaf, x, y, size);
    ripples(context, 1850, 690, 60);
    for (const [x, y, size] of [[1850, 684, 2.8], [1716, 560, 1.6]]) rocks(context, x, y, size);
};

const paintTallShip = (context: Paint) => {
    ripples(context, 1796, 388, 112);
    const sail = (x: number, top: number, wide: number, high: number) => shape(context, terrain.cap, [[x - wide, top], [x + wide, top], [x + wide + 14, top + high * 0.55], [x + wide - 4, top + high], [x - wide, top + high], [x - wide + 10, top + high * 0.5]], 10);
    for (const x of [1752, 1826]) line(context, terrain.timber, 6, [[x, 360], [x, 172]]);
    for (const [x, top, wide, high] of [[1752, 196, 22, 42], [1752, 244, 30, 46], [1752, 296, 34, 44], [1826, 188, 24, 44], [1826, 238, 32, 50], [1826, 294, 36, 46]]) sail(x, top, wide, high);
    shape(context, terrain.tile, [[1752, 172], [1776, 180], [1752, 188]], 4);
    shape(context, terrain.timber, [[1690, 350], [1716, 344], [1874, 344], [1904, 332], [1880, 386], [1848, 398], [1742, 398], [1712, 384]], 14);
    line(context, terrain.gold, 6, [[1704, 360], [1800, 364], [1888, 352]]);
    for (let port = 0; port < 5; port++) block(context, terrain.shade, 1738 + port * 26, 371, 11, 11, 3);
};

const paintIsland = (context: Paint) => {
    ripples(context, 1812, 330, 124);
    pool(context, terrain.sand, [[1700, 334], [1724, 300], [1800, 288], [1890, 296], [1926, 330], [1890, 356], [1800, 362], [1728, 356]]);
    pool(context, terrain.meadow, [[1722, 322], [1746, 288], [1812, 268], [1880, 286], [1906, 320], [1860, 338], [1780, 340]]);
    for (const [x, y, size] of [[1752, 312, 1.7], [1872, 308, 2], [1846, 330, 1.4]]) pine(context, x, y, size);
    house(context, 1800, 326, 1.3, terrain.plaster, terrain.tile);
    ripples(context, 1746, 600, 34);
    rocks(context, 1746, 596, 1.8);
};

const paintBeacons = (context: Paint) => {
    for (const [tone, y] of [[terrain.tile, 300], [terrain.moss, 700]] as const) {
        ripples(context, 1792, y + 66, 82);
        block(context, terrain.slab, 1730, y + 26, 124, 44, 12);
        block(context, terrain.rock, 1738, y + 30, 108, 14, 6);
        shape(context, tone, [[1770, y + 30], [1778, y - 70], [1806, y - 70], [1814, y + 30]], 8);
        block(context, terrain.cap, 1774, y - 30, 36, 18, 4);
        block(context, terrain.shade, 1768, y - 80, 48, 10, 5);
        disc(context, terrain.gold, 1792, y - 92, 13);
    }
};

const paintBoulder = (context: Paint, { x, y, radius = 0 }: Wall, index: number) => {
    const random = luckAt(x, y);
    const wobble = Array.from({ length: 9 }, () => between(random, 1.02, 1.16));
    const rim = (share: number, up: number) => wobble.map((out, corner): Spot => [x + Math.cos((corner * Math.PI) / 4.5) * radius * share * out, y - up + Math.sin((corner * Math.PI) / 4.5) * radius * share * out]);
    shade(context, x, y + 4, radius * 1.2);
    for (const [tone, share, up] of [[terrain.shade, 1, 0], [terrain.crag, 0.96, radius * 0.08], ["#6c7073", 0.74, radius * 0.24], [terrain.rock, 0.4, radius * 0.38]] as const) pool(context, tone, rim(share, up));
    for (let weed = 0; weed < 5; weed++) disc(context, terrain.moss, x + between(random, -0.7, 0.7) * radius, y + between(random, 0.5, 0.84) * radius, radius * 0.2, radius * 0.09);
    for (let barnacle = 0; barnacle < 7; barnacle++) disc(context, terrain.sail, x + between(random, -0.5, 0.6) * radius, y + between(random, -0.1, 0.5) * radius, 3.4);
    if (index % 3 === 0) disc(context, terrain.lava, x + radius * 0.2, y + radius * 0.3, 8, 6);
};

const paintPier = (context: Paint, wall: Wall, index: number) => {
    const { x, y, width, height } = boxOf(wall);
    shade(context, x + width / 2, y + height, width * 0.5, 26, 0, 0.4);
    for (let post = x + 14; post < x + width; post += 74) for (const down of [-4, height - 8]) block(context, terrain.timber, post, y + down, 16, 26, 6);
    block(context, terrain.trunk, x, y, width, height, 8);
    for (let plank = 0; plank * 17 < width - 8; plank++) block(context, plank % 3 ? terrain.plank : terrain.sand, x + 3 + plank * 17, y + 3, 14, height - 8, 3);
    for (const down of [2, height - 8]) {
        line(context, terrain.cap, 6, [[x + 8, y + down], [x + width - 8, y + down]]);
        for (let post = x + 10; post < x + width; post += 56) disc(context, terrain.sail, post, y + down, 7);
    }
    if (!index) return;
    const [middle, low] = [1800, y + height / 2];
    ripples(context, middle, low + 70, 110);
    for (const post of [-74, -20, 34, 78]) block(context, terrain.timber, middle + post, low + 30, 14, 44, 6);
    block(context, terrain.plank, middle - 96, low - 46, 192, 92, 16);
    block(context, terrain.plaster, middle - 66, low - 66, 132, 74, 8);
    for (const window of [-48, -14, 20]) block(context, terrain.water, middle + window, low - 50, 26, 34, [13, 13, 3, 3]);
    shape(context, terrain.tile, [[middle - 88, low - 62], [middle - 40, low - 106], [middle + 40, low - 106], [middle + 88, low - 62]], 14);
    disc(context, terrain.cap, middle, low - 110, 26, 20);
    line(context, terrain.timber, 5, [[middle, low - 126], [middle, low - 160]]);
    shape(context, terrain.gold, [[middle, low - 160], [middle + 28, low - 151], [middle, low - 142]], 4);
};

const paintGroyne = (context: Paint, x: number, y: number, width: number, tall: number) => {
    const random = seeded(Math.round(y));
    shade(context, x + width / 2, y + 6, width * 0.52, 16, 0, 0.25);
    for (const beam of [0.3, 0.68]) line(context, terrain.timber, 7, [[x, y - tall * beam], [x + width, y - tall * beam + 2]]);
    for (let post = x; post < x + width - 10; post += 34) {
        const high = tall * between(random, 0.82, 1.16);
        const wet = high * (0.1 + (post / rest) * 0.36);
        block(context, terrain.trunk, post, y - high, 15, high + 5, 6);
        block(context, terrain.plank, post + 2, y - high, 5, high, 3);
        block(context, terrain.reed, post, y - wet, 15, wet + 5, 6);
    }
};

const paintCargo = (context: Paint, { x, y, radius = 0 }: Wall, index: number) => {
    shade(context, x, y, radius * 1.25);
    if (index % 2) {
        block(context, terrain.timber, x - radius, y - radius, radius * 2, radius * 2, 8);
        for (const down of [-0.84, -0.26, 0.32]) block(context, terrain.plank, x - radius * 0.86, y + down * radius, radius * 1.72, radius * 0.48, 4);
        return line(context, terrain.timber, 7, [[x - radius * 0.7, y + radius * 0.7], [x + radius * 0.7, y - radius * 0.7]]);
    }
    disc(context, terrain.timber, x, y, radius);
    disc(context, terrain.plank, x, y, radius * 0.84);
    for (const hoop of [0.84, 0.5]) ring(context, terrain.shade, 5, x, y, radius * hoop);
    disc(context, terrain.timber, x + radius * 0.2, y, radius * 0.16);
};

const paintWreck = (context: Paint, wall: Wall, index: number) => {
    if (wall.radius != null) return paintCargo(context, wall, index);
    const { x, y, width, height } = wall;
    const at = (along: number, down: number): Spot => [x + along * width, y + down * height];
    shade(context, x + width / 2, y + height * 0.6, width * 0.6, height * 0.8);
    shape(context, terrain.timber, [at(-0.02, 0.1), at(0.1, -0.02), at(0.78, -0.06), at(1.02, 0.4), at(1.04, 0.56), at(0.8, 1.04), at(0.1, 1.02), at(-0.02, 0.84)], 26);
    shape(context, terrain.shade, [at(0.05, 0.2), at(0.14, 0.12), at(0.76, 0.1), at(0.93, 0.44), at(0.93, 0.54), at(0.76, 0.88), at(0.14, 0.88), at(0.05, 0.76)], 22);
    for (const [from, to] of [[0.06, 0.3], [0.5, 0.78]]) for (let plank = 0; plank < 4; plank++) block(context, plank % 2 ? terrain.trunk : terrain.plank, ...at(from, 0.16 + plank * 0.18), (to - from) * width, height * 0.15, 4);
    for (let rib = 0; rib < 8; rib++) line(context, terrain.trunk, 10, [at(0.1 + rib * 0.105, 0.04), at(0.12 + rib * 0.105, 0.5), at(0.1 + rib * 0.105, 0.96)]);
    line(context, terrain.trunk, 18, [at(0.36, 0.5), at(0.62, -0.5), at(0.8, -0.96)]);
    line(context, terrain.timber, 8, [at(0.56, -0.66), at(0.78, -0.26)]);
    shape(context, terrain.sail, [at(0.58, -0.6), at(0.78, -0.24), at(0.7, 0.1), at(0.62, -0.1), at(0.56, 0)], 10);
    for (const [along, down] of [[0.12, 1], [0.4, 1.04], [0.9, 0.86], [0.3, -0.02]]) disc(context, terrain.moss, ...at(along, down), 34, 9);
};

const paintMole = (context: Paint, wall: Wall) => {
    const { x, y, width, height } = boxOf(wall);
    const random = luckAt(x, y);
    shade(context, x + width / 2, y + height / 2, width * 0.8, height * 0.58);
    block(context, terrain.shade, x - 3, y, width + 6, height + 4, 14);
    const [columns, rows] = [Math.max(1, Math.round(width / 58)), Math.max(1, Math.round(height / 54))];
    for (let row = 0; row < rows; row++)
        for (let column = 0; column < columns; column++) {
            const [left, top, wide, high] = [x + (column * width) / columns, y + (row * height) / rows, width / columns - 3, height / rows - 4];
            block(context, pick(random, [terrain.ruin, terrain.rock, terrain.stone, terrain.crag]), left, top, wide, high, 10);
            block(context, alpha(terrain.cap, 0.14), left + 6, top + 5, wide - 14, high * 0.3, 6);
        }
    for (let weed = 0; weed < height / 60; weed++) disc(context, terrain.moss, x + width - 4, y + between(random, 20, height - 10), 8, 20);
    const low = height < width ? y + height / 2 : y < 200 ? y + height - 28 : y + 28;
    disc(context, terrain.shade, x + width / 2, low, 15);
    disc(context, terrain.lava, x + width / 2, low - 5, 11);
};

const paintCastle = (context: Paint, { x, y, radius = 0 }: Wall, index: number) => {
    const [dark, plain, light] = ["#8a6a45", "#a98757", "#c6a673"];
    shade(context, x, y + 4, radius * 1.25);
    disc(context, "#6f5a40", x, y, radius * 1.02);
    disc(context, alpha(terrain.cascade, 0.8), x, y, radius * 0.96);
    disc(context, dark, x, y, radius * 0.84);
    const tower = (left: number, top: number, wide: number, high: number) => {
        block(context, plain, left - wide / 2, top - high, wide, high, 6);
        block(context, terrain.shadow, left, top - high, wide / 2, high, 6);
        for (const tooth of [-0.5, -0.12, 0.26]) block(context, light, left + tooth * wide, top - high - 7, wide * 0.24, 11, 3);
        block(context, light, left - wide / 2, top - high, wide, 6, 3);
    };
    for (const side of [-1, 1]) tower(x + side * radius * 0.5, y - radius * 0.22, radius * 0.42, radius * 0.5);
    block(context, plain, x - radius * 0.6, y - radius * 0.34, radius * 1.2, radius * 0.7, 8);
    tower(x, y + radius * 0.06, radius * 0.5, radius * 0.96);
    for (const side of [-1, 1]) tower(x + side * radius * 0.56, y + radius * 0.5, radius * 0.4, radius * 0.6);
    block(context, dark, x - radius * 0.13, y + radius * 0.1, radius * 0.26, radius * 0.34, [12, 12, 2, 2]);
    line(context, terrain.timber, 4, [[x, y - radius * 0.94], [x, y - radius * 1.42]]);
    shape(context, [terrain.tile, terrain.macaw, terrain.moss, terrain.bloom, terrain.lava][index % 5], [[x, y - radius * 1.42], [x + radius * 0.44, y - radius * 1.28], [x, y - radius * 1.12]], 5);
    for (const [share, tone] of [[0.3, terrain.bloom], [0.66, terrain.cap], [0.86, terrain.lava]] as const) disc(context, tone, x - radius + share * radius * 2, y + radius * 0.68, 5);
};

const paintDinghy = (context: Paint, wall: Wall, index: number, walls: readonly Wall[]) => {
    if (index % 2) return;
    const other = walls[index + 1];
    context.save();
    context.translate((wall.x + other.x) / 2, (wall.y + other.y) / 2);
    context.rotate(Math.atan2(other.y - wall.y, other.x - wall.x));
    shade(context, 0, 2, 104, 56);
    const hull = (share: number) => [[-84, -24], [-74, -40], [20, -44], [62, -30], [90, 0], [62, 30], [20, 44], [-74, 40], [-84, 24]].map(([along, aside]): Spot => [along * share, aside * share]);
    shape(context, terrain.shade, hull(1.03), 16);
    shape(context, [terrain.tile, terrain.macaw, terrain.gold, terrain.moss, terrain.cascade][(index / 2) % 5], hull(0.99), 16);
    shape(context, terrain.cap, hull(0.86), 14);
    shape(context, terrain.timber, hull(0.79), 12);
    for (const plank of [-18, 0, 18]) line(context, terrain.trunk, 5, [[-58, plank], [44, plank]]);
    for (const seat of [-46, -4, 34]) block(context, terrain.plank, seat - 8, -32 + Math.max(0, seat) * 0.3, 16, 64 - Math.max(0, seat) * 0.6, 4);
    line(context, terrain.sail, 6, [[-60, -16], [30, 14]]);
    disc(context, terrain.sail, 40, 17, 14, 6, 0.3);
    context.restore();
};

const paintRockPool = (context: Paint, { x, y, radius = 0 }: Wall, index: number) => {
    const random = luckAt(x, y);
    const at = (along: number, down: number): Spot => [x + along * radius, y + down * radius];
    const arms = (tone: string, width: number, count: number, reach: number, along: number, down: number) => {
        for (let arm = 0; arm < count; arm++) line(context, tone, width, [at(along, down), at(along + Math.cos((arm * Math.PI * 2) / count + x) * reach, down + Math.sin((arm * Math.PI * 2) / count + x) * reach)]);
    };
    shade(context, x, y, radius * 1.2);
    disc(context, terrain.shade, x, y, radius * 0.98);
    disc(context, terrain.pool, x, y, radius * 0.86);
    disc(context, "#2a6672", ...at(-0.08, -0.06), radius * 0.62);
    disc(context, alpha(terrain.cap, 0.3), ...at(-0.26, -0.3), radius * 0.3, radius * 0.12, -0.4);
    arms(index % 2 ? terrain.lava : terrain.bloom, radius * 0.1, 5, 0.2, 0.3, 0.22);
    for (const [along, down, tone] of [[-0.34, 0.34, terrain.bloom], [-0.1, 0.5, terrain.moss], [0.36, -0.34, terrain.frond]] as const) arms(tone, 5, 7, 0.14, along, down);
    for (let stone = 0; stone < 15; stone++) {
        const [turn, size] = [(stone * Math.PI * 2) / 15 + between(random, -0.08, 0.08), between(random, 0.17, 0.25) * radius];
        const [left, top] = at(Math.cos(turn) * 0.86, Math.sin(turn) * 0.86);
        disc(context, terrain.crag, left, top, size, size * 0.86, turn);
        disc(context, pick(random, [terrain.rock, terrain.pack, terrain.stone]), left - size * 0.14, top - size * 0.2, size * 0.66, size * 0.5, turn);
        if (stone % 4 === 0) disc(context, terrain.moss, left + size * 0.2, top + size * 0.3, size * 0.5, size * 0.24);
    }
};

const looks: { [beach: string]: Look } = {
    flats: { ...golden, sea: blue, shore: paintHuts, off: paintLight, thing: () => {} },
    boulders: { ...silty, sea: green, shore: paintCliffs, off: paintArch, thing: paintBoulder },
    pier: { ...pale, sea: blue, shore: paintStalls, off: () => {}, thing: paintPier },
    groynes: { ...pale, sea: deep, shore: paintDunes, off: paintLight, thing: (context, wall) => paintGroyne(context, wall.x, wall.y + 22, boxOf(wall).width, 40) },
    wreck: { ...ashen, sea: deep, shore: paintCliffs, off: paintTallShip, thing: paintWreck },
    harbour: { ...silty, sea: green, shore: paintQuay, off: paintBeacons, thing: paintMole },
    castles: { ...rosy, sea: blue, shore: paintHuts, off: paintTallShip, thing: paintCastle },
    boats: { ...golden, sea: deep, shore: paintQuay, off: paintIsland, thing: paintDinghy },
    pools: { ...rosy, sea: green, shore: paintDunes, off: paintIsland, thing: paintRockPool },
};

const paintSand = (context: Paint, { sand, damp, shore }: Look) => {
    const random = seeded(37);
    const wet = context.createLinearGradient(dry, 0, rest + 120, 0);
    for (const [step, share] of [0, 0.3, 0.7, 1].entries()) wet.addColorStop(share, damp[step]);
    flood(context, wet);
    for (let patch = 0; patch < 40; patch++) disc(context, alpha(patch % 3 ? terrain.shade : sand, 0.09), between(random, dry, 1700), between(random, 90, 1010), between(random, 60, 190), between(random, 24, 70), between(random, 1.2, 1.9));
    for (const [tone, shift] of [[alpha(terrain.shade, 0.2), 0], [alpha(terrain.cap, 0.09), 6]] as const) {
        context.strokeStyle = tone;
        context.lineWidth = strokes.ring;
        context.beginPath();
        const rib = seeded(90);
        for (let left = dry + 34; left < 1800; left += between(rib, 22, 34)) {
            const spotAt = (y: number): Spot => [left + shift + Math.sin(y / 140 + left / 310) * 16 + Math.sin(y / 52 + left / 90) * 4, y];
            for (let y = 60 - rib() * 200; y < 1040; y += between(rib, 20, 90)) {
                const until = y + between(rib, 60, 320);
                context.moveTo(...spotAt(y));
                for (; y < until; y += 14) context.lineTo(...spotAt(y));
            }
        }
        context.stroke();
    }
    for (const [x, y, wide, high] of [[1180, 340, 110, 34], [760, 820, 120, 30], [1400, 730, 96, 36], [560, 300, 84, 24], [980, 600, 90, 22]]) {
        disc(context, alpha(terrain.cascade, 0.2), x, y, wide, high);
        disc(context, alpha(terrain.cap, 0.14), x - wide * 0.2, y - high * 0.2, wide * 0.56, high * 0.4);
    }
    for (let grain = 0; grain < 320; grain++) disc(context, alpha(random() < 0.5 ? terrain.sail : colours.chrome, 0.2), between(random, dry, 1780), between(random, 80, 1020), between(random, 1, 2.6));
    const edge = Array.from({ length: 30 }, (_, step): Spot => [dry + Math.sin(step * 0.9) * 5 + Math.sin(step * 2.3) * 2, step * 40 - 40]);
    shape(context, alpha(terrain.shade, 0.3), [[-60, -60], ...edge.map(([x, y]): Spot => [x + 12, y]), [-60, 1140]], 20);
    shape(context, sand, [[-60, -60], ...edge, [-60, 1140]], 20);
    for (let dune = 0; dune < 26; dune++) disc(context, alpha(dune % 2 ? terrain.sail : terrain.trunk, 0.1), between(random, 0, 330), between(random, 60, 1040), between(random, 40, 110), between(random, 10, 26), between(random, -0.3, 0.3));
    for (let grain = 0; grain < 260; grain++) disc(context, alpha(random() < 0.5 ? terrain.sail : terrain.timber, 0.35), between(random, 0, dry - 12), between(random, 70, 1020), between(random, 1, 2.2));
    for (let weed = 0; weed < 46; weed++) {
        const [x, y] = [dry + between(random, -9, 7), 70 + weed * 21];
        line(context, pick(random, [terrain.timber, terrain.moss, terrain.reed]), between(random, 3, 6), [[x - 7, y], [x + between(random, -6, 10), y + 8], [x + 3, y + 18]]);
    }
    for (let step = 0; step < 22; step++) for (const side of [-1, 1]) disc(context, alpha(terrain.trunk, 0.4), 206 + step * 7 + side * 7, 1000 - step * 41 + side * 9, 5, 8, 0.2);
    paintGroyne(context, dry - 24, 100, rest + 110 - dry, 46);
    shore(context, sand);
    paintGroyne(context, dry - 24, 1040, rest + 110 - dry, 34);
    for (const [x, y, size] of [[520, 1034, 1.2], [900, 1044, 1.5], [1290, 1036, 1.3], [1560, 1044, 1.6], [640, 108, 0.9], [1120, 106, 1.1], [1500, 108, 1.2]]) rocks(context, x, y, size);
    vignette(context, 0.3);
};

const drawBoat = (context: Paint, x: number, y: number, now: number) => {
    const bob = Math.sin(now / 900) * 4;
    context.save();
    context.translate(x, y + bob);
    context.rotate(Math.sin(now / 1100) * 0.05);
    if (drawToy(context, "tide boat", 0, 0, [170, 150, 14], cutter)) return context.restore();
    disc(context, "rgba(255, 255, 255, 0.3)", 0, 20, 56, 9);
    shape(context, terrain.slate, [[-52, -8], [52, -12], [38, 20], [-40, 20]], 10);
    block(context, terrain.cap, -51, -10, 102, 7, 3);
    block(context, terrain.sail, -30, -40, 36, 32, 6);
    block(context, terrain.shallows, -24, -34, 12, 12, 3);
    line(context, terrain.timber, 4, [[18, -10], [18, -62]]);
    shape(context, terrain.gold, [[18, -62], [40, -55], [18, -47]], 4);
    context.restore();
};

const spill = (context: Paint, fill: string | CanvasGradient, front: readonly Spot[], corners: readonly Spot[]) => {
    context.fillStyle = fill;
    context.beginPath();
    context.moveTo(...corners[0]);
    for (const [index, spot] of front.entries()) {
        const next = front[index + 1] ?? spot;
        if (index) context.quadraticCurveTo(...spot, (spot[0] + next[0]) / 2, (spot[1] + next[1]) / 2);
        else context.lineTo(...spot);
    }
    for (const corner of corners.slice(1)) context.lineTo(...corner);
    context.fill();
};

const foams = { rolling: [[4, 22, 1], [40, 9, 0.75], [92, 7, 0.5], [160, 6, 0.36], [250, 5, 0.26]], calm: [[2, 12, 0.95], [38, 6, 0.5], [104, 5, 0.3]] } as const;

const drawWater = (context: Paint, sea: Look["sea"], now: number, rolling: boolean, depth: CanvasGradient, moved: (off: number) => Spot[], corners: readonly Spot[]) => {
    for (const [step, share] of [0, 0.08, 0.35, 1].entries()) depth.addColorStop(share, alpha(sea[step], rolling ? 0.95 : 0.86));
    spill(context, alpha(colours.chrome, 0.12), moved(-16), corners);
    spill(context, depth, moved(0), corners);
    for (const [off, width, strength] of rolling ? foams.rolling : foams.calm) line(context, alpha("#ffffff", strength), width, moved(off + Math.sin(now / 700 + off) * 7));
    if (!rolling) return;
    const edge = moved(-6);
    const beyond = moved(-32);
    context.fillStyle = "#ffffff";
    context.beginPath();
    for (let drop = 0; drop < 46; drop++) {
        const jump = Math.abs(Math.sin(now / 130 + drop * 1.9));
        const step = (drop * 173) % edge.length;
        const [x, y] = [edge[step][0] + (beyond[step][0] - edge[step][0]) * jump, edge[step][1] + (beyond[step][1] - edge[step][1]) * jump];
        const size = (3 + (drop % 4) * 1.6) * (1.2 - jump * 0.6);
        context.moveTo(x + size, y);
        context.arc(x, y, size, 0, Math.PI * 2);
    }
    context.fill();
};

const coastOf = (beach: string, mirrored: boolean): Coast => {
    const { damp, sea } = looks[beach];
    return { beach, mirrored, sand: damp === golden.damp ? "golden" : damp === pale.damp ? "pale" : damp === rosy.damp ? "rosy" : damp === ashen.damp ? "ashen" : "silty", sea: sea === blue ? "blue" : sea === green ? "green" : "deep" };
};

const cornered = (front: readonly Spot[]): Spot[] =>
    front.flatMap((spot, at) => {
        if (!at || at === front.length - 1) return [spot];
        const [from, to] = [front[at - 1], front[at + 1]].map(([x, y]): Spot => {
            const share = Math.min(0.5, 24 / (Math.hypot(x - spot[0], y - spot[1]) || 1));
            return [spot[0] + (x - spot[0]) * share, spot[1] + (y - spot[1]) * share];
        });
        return [from, [(from[0] + 2 * spot[0] + to[0]) / 4, (from[1] + 2 * spot[1] + to[1]) / 4], to];
    });
const lapped = (front: readonly Spot[], now: number, inward: Point): Spot[] =>
    front.slice(1).flatMap((to, at) => {
        const from = front[at];
        const [alongX, alongY] = [to[0] - from[0], to[1] - from[1]];
        const long = Math.hypot(alongX, alongY);
        if (long < 1) return [];
        const [steps, begins] = [Math.min(12, Math.ceil(long / 15)), inward.x ? from[1] : from[0]];
        return Array.from({ length: steps }, (_, step): Spot => {
            const [x, y] = [from[0] + (alongX * step) / steps, from[1] + (alongY * step) / steps];
            const along = begins + (long * step) / steps;
            const off = 3.6 * Math.sin(along / 21) + 2 * Math.sin(along / 10 + now / 800);
            return [x - (alongY / long) * off, y + (alongX / long) * off];
        });
    });
const foamOf = (variant: number): Wanted => ({ key: `foam ${variant}`, box: [64, 60], build: foam(variant) });
const foamsOf = () => Array.from({ length: foamKinds }, (_, variant) => foamOf(variant));
const drawToyWater = (context: Paint, { sea, mirrored }: Coast, now: number, rolling: number, front: readonly Spot[], corners: readonly Spot[], inward: Point, open = front) => {
    const flip = (spots: readonly Spot[]) => spots.map(([x, y]): Spot => [mirrored ? boardWidth - x : x, y]);
    const [lap, wide] = [front, open].map((spots) => lapped(cornered(spots), now, inward));
    const [edge, back] = [flip(lap), flip(corners)];
    const shifted = (off: number, uneven = 0, phase = off, from = lap) =>
        flip(
            from.map(([x, y]) => {
                const along = inward.x ? y : x;
                const far = uneven ? off * (1 + uneven * (0.3 * Math.sin(along / 24 + phase) + 0.2 * Math.sin(along / 11 + phase * 2))) : off;
                return [x + inward.x * far, y + inward.y * far];
            }),
        );
    for (const [width, strength] of [[74, 0.06], [38, 0.09]]) line(context, alpha("#5f4a3c", strength), width * mix(1, 1.4, rolling), shifted(0));
    context.save();
    context.beginPath();
    context.moveTo(...back[0]);
    for (const spot of edge) context.lineTo(...spot);
    for (const corner of back.slice(1)) context.lineTo(...corner);
    context.clip();
    context.globalAlpha = 0.93;
    drawToyLayer(context, "highTideSea", `${sea} ${mirrored}`, (toys) => laySea(toys, { sea, mirrored }), { pool: [0, 0, 1, 0] }, { dense: 0.5 });
    context.globalAlpha = 1;
    for (const [off, width, strength] of [[60, 190, 0.06], [52, 160, 0.06], [44, 132, 0.07], [36, 106, 0.07], [28, 82, 0.08], [20, 58, 0.1], [12, 36, 0.12]]) line(context, alpha(seas[sea][0], strength), width, shifted(off, 0, off, wide));
    context.fillStyle = laceAt(context.canvas.width / boardWidth);
    const lead = Math.min(...front.map(([x, y]) => x * inward.x + y * inward.y));
    const [rideX, rideY] = [inward.x * lead * (mirrored ? -1 : 1), inward.y * lead];
    for (const [off, strength, phase] of [[mix(96, 210, rolling), mix(0.14, 0.16, rolling), 96], [mix(44, 120, rolling), mix(0.34, 0.3, rolling), 44], [62 * rolling, 0.5, 62]]) {
        if (!off) continue;
        context.beginPath();
        context.moveTo(...edge[0]);
        for (const spot of edge) context.lineTo(...spot);
        for (const spot of shifted(off, 1, phase, wide).toReversed()) context.lineTo(...spot);
        context.globalAlpha = strength;
        context.translate(rideX, rideY);
        context.fill();
        context.translate(-rideX, -rideY);
    }
    context.restore();
    for (const [reach, tone] of [[15, alpha("#ffffff", 0.5)], [9, "#f1f7f7"]] as const) {
        context.beginPath();
        for (const [at, spot] of [...shifted(-2, 2), ...shifted(reach * mix(1, 1.9, rolling), 1.5, reach).toReversed()].entries()) at ? context.lineTo(...spot) : context.moveTo(...spot);
        context.fillStyle = tone;
        context.fill();
    }
    alongEdge(flip(front).map(([x, y]) => ({ x, y })), mix(15, 17, rolling), (x, y, share, place) => {
        const luck = luckAt(place, 7)();
        if (luck < 0.14) return;
        const { key, box, build } = foamOf((place * 5) % foamKinds);
        const size = share * mix(0.5, 0.86, rolling) * (0.34 + 0.98 * luck ** 1.8 + 0.05 * Math.sin(now / 260 + place));
        const aside = 2 + luckAt(place, 23)() * mix(15, 22, rolling);
        drawToy(context, key, x + (mirrored ? -aside : aside) * inward.x, y + inward.y * aside, box, build, { size, others: foamsOf });
    });
};

const drawToySea = (context: Paint, { wave, walls, beach, mirrored }: HighTideView, now: number) => {
    const coast = coastOf(beach, mirrored);
    const aside = wave?.kind === "side" && now >= wave.at - waves.side.warn;
    const rolling = wave ? ease((now - wave.at) / hitFor) * (1 - ease((now - ebbsAt(wave)) / hitFor)) : 0;
    const frontOf = (held?: typeof walls) => Array.from({ length: 58 }, (_, step): Spot => [seaAt(wave, step * 20 - 30, now, held), step * 20 - 30]);
    drawToyWater(context, coast, now, aside ? 0 : rolling, frontOf(walls), [[boardWidth + 60, -60], [boardWidth + 60, boardHeight + 60]], { x: 1, y: 0 }, frontOf());
    if (!aside) return;
    const over = wave.spot < boardHeight / 2;
    const reaches = Array.from({ length: 80 }, (_, step): Spot => [dry + step * 20, sideAt(wave, dry + step * 20, now, walls)]);
    const back = over ? -60 : boardHeight + 60;
    if (reaches.some(([, reach]) => reach > 3)) drawToyWater(context, coast, now, rolling, [[dry, back], ...reaches.map(([x, reach]): Spot => [x, reach < 3 ? back : over ? hudHeight + reach : boardHeight - hudHeight - reach])], [[dry, back], [boardWidth + 60, back]], { x: 0, y: over ? -1 : 1 });
};

const drawSea = (context: Paint, { wave, walls, beach }: HighTideView, now: number) => {
    const { sea } = looks[beach];
    const aside = wave?.kind === "side" && now >= wave.at - waves.side.warn;
    const rolling = wave !== null && now >= wave.at && now < ebbsAt(wave);
    const front = Array.from({ length: 58 }, (_, step): Spot => [seaAt(wave, step * 20 - 30, now, walls), step * 20 - 30]);
    const nearest = Math.min(...front.map(([x]) => x));
    drawWater(context, sea, now, rolling && !aside, context.createLinearGradient(nearest - 40, 0, Math.max(nearest + 420, boardWidth), 0), (off) => front.map(([x, y]): Spot => [x + off, y]), [[boardWidth + 60, -60], [boardWidth + 60, boardHeight + 60]]);
    for (let shine = 0; shine < 26; shine++) {
        const [x, y, glow] = [rest + 40 + ((shine * 97) % 260), (shine * 211) % 1080, Math.sin(now / 640 + shine * 1.7)];
        if (glow > 0.2) line(context, alpha("#ffffff", (glow - 0.2) * 0.4), strokes.thin, [[x - 16, y], [x, y - 4], [x + 16, y]]);
    }
    if (!aside) return;
    const over = wave.spot < boardHeight / 2;
    const yAt = (reach: number) => (over ? hudHeight + reach : boardHeight - hudHeight - reach);
    const reaches = Array.from({ length: 80 }, (_, step): Spot => [dry + step * 20, sideAt(wave, dry + step * 20, now, walls)]);
    const most = Math.max(...reaches.map(([, reach]) => reach));
    const back = over ? -60 : boardHeight + 60;
    if (most > 3) drawWater(context, sea, now, rolling, context.createLinearGradient(0, yAt(most + 40), 0, yAt(Math.min(-80, most - 460))), (off) => reaches.map(([x, reach]): Spot => [x, yAt(reach < 3 ? -40 : reach - off)]), [[dry, back], [boardWidth + 60, back]]);
};

const traceFan = (context: Paint, colour: string, x: number, y: number, size: number) => {
    const at = (turn: number, reach: number): Spot => [x + Math.sin(turn) * reach * size, y + (0.55 - Math.cos(turn) * reach) * size];
    shape(context, colour, [at(0.5, 0.2), at(1.15, 1.06), at(0.72, 1.36), at(0.36, 1.5), at(0, 1.56), at(-0.36, 1.5), at(-0.72, 1.36), at(-1.15, 1.06), at(-0.5, 0.2)], size * 0.3);
    block(context, colour, x - size * 0.42, y + size * 0.36, size * 0.84, size * 0.3, size * 0.14);
    for (const rib of [-0.8, -0.4, 0, 0.4, 0.8]) line(context, "rgba(90, 50, 40, 0.28)", size * 0.1, [at(rib, 0.36), at(rib, 1.22)]);
    line(context, "rgba(255, 255, 255, 0.75)", size * 0.13, [at(-0.82, 1.1), at(-0.46, 1.32)]);
};

const drawShell = (context: Paint, { x, y, worth }: Point & { worth: number }, size: number, now: number) => {
    if (worth === pearl) drawGlow(context, x, y, 66 + Math.sin(now / 260) * 6, colours.warning);
    const shellOf = (each: number): Wanted => ({ key: `sea shell ${each}`, box: [92, 92], build: seaShell(each) });
    if (drawToy(context, `sea shell ${worth}`, x, y, [92, 92], seaShell(worth), { size: size / shellRadius, others: () => [1, 2, 3, pearl].map(shellOf) })) return;
    for (const reach of [1.24, 1.1, 0.96]) disc(context, "rgba(0, 0, 0, 0.08)", x, y + size * 0.08, size * reach);
    if (worth === 1) return traceFan(context, "#f6e7c8", x, y, size * 0.74);
    if (worth === 3) return traceFan(context, "#ff9d8a", x, y, size);
    if (worth === 2) {
        const at = (along: number, down: number): Spot => [x + (along * 0.9 - down * 0.35) * size, y + (along * 0.35 + down * 0.9) * size];
        shape(context, "#e0a15e", [at(1.2, 0), at(0.3, -0.66), at(-0.5, -0.72), at(-0.98, -0.2), at(-0.9, 0.4), at(-0.2, 0.7), at(0.5, 0.42)], size * 0.34);
        shape(context, "#fbe3bd", [at(0.62, 0.1), at(-0.1, 0.1), at(-0.5, 0.36), at(-0.1, 0.58), at(0.42, 0.34)], size * 0.2);
        for (const turn of [-0.46, -0.08, 0.32]) line(context, "rgba(120, 66, 30, 0.4)", size * 0.11, [at(turn, -0.6 + Math.abs(turn) * 0.2), at(turn - 0.12, -0.26), at(turn, 0.02)]);
        return line(context, "rgba(255, 255, 255, 0.7)", size * 0.13, [at(-0.62, -0.34), at(-0.3, -0.54)]);
    }
    traceFan(context, "#9fb4c9", x, y - size * 0.34, size * 0.9);
    disc(context, "#6f87a3", x, y + size * 0.36, size, size * 0.5);
    disc(context, "#dfe9f3", x, y + size * 0.3, size * 0.82, size * 0.36);
    disc(context, domed(context, "#fffdf4", x, y + size * 0.1, size * 0.4), x, y + size * 0.1, size * 0.4);
};

const gullOf = (phase: number): Wanted => ({ key: `gull ${phase}`, box: [110, 110], build: gullToy(phase), floats: true });
const drawToyGull = (context: Paint, x: number, y: number, turn: number, beat: number): boolean => {
    const { key, box, build } = gullOf(((Math.floor((beat / (Math.PI * 2)) * gullPhases) % gullPhases) + gullPhases) % gullPhases);
    if (!hasToys()) return false;
    shade(context, x + Math.sign(context.getTransform().a) * 28, y + 40, 22, 15, 0, 0.36);
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    drawToy(context, key, 0, 0, box, build, { floats: true, steady: true, others: () => Array.from({ length: gullPhases }, (_, phase) => gullOf(phase)) });
    context.restore();
    return true;
};

const loadTop = 50;
const tagFlips = 940;

const drawBeach = (context: Paint, view: HighTideView, page: DrawPage) => {
    const { now, positions, you } = page;
    const { beach, mirrored, walls, wave } = view;
    const placed = JSON.stringify([beach, mirrored, walls]);
    const coast = coastOf(beach, mirrored);
    const { off, thing } = looks[beach];
    if (!drawToyLayer(context, "highTide", placed, (toys) => layBeach(toys, coast, walls), { pool: [960, 540, 1500, 0.1] })) drawLayer(context, "highTide", `${beach} ${mirrored}`, (layer) => drawMirrored(layer, mirrored, () => paintSand(layer, looks[beach])));
    const loaded = you === undefined ? 0 : (view.carried[you] ?? 0);
    const lit = glideOf("highTideDry", loaded > 0, now, fadeFor, fadeFor);
    if (lit)
        drawMirrored(context, mirrored, () => {
            const beat = 0.5 + 0.5 * Math.sin(now / 240);
            context.globalAlpha = lit;
            line(context, alpha(colours.good, 0.35 + 0.35 * beat), strokes.bold, [[dry, 108], [dry, 1000]]);
            for (let row = 0; row < 5; row++) line(context, alpha(colours.good, 0.5 + 0.4 * beat), strokes.bold, [[dry - 14 - beat * 8, 206 + row * 180 - 15], [dry - 30 - beat * 8, 206 + row * 180], [dry - 14 - beat * 8, 206 + row * 180 + 15]]);
            context.globalAlpha = 1;
        });
    for (const shell of Object.values(view.shells)) {
        if (now <= shell.born) continue;
        const { x, y, worth } = across(mirrored, shell);
        const grown = ease((now - shell.born) / fadeFor);
        context.globalAlpha = worth === pearl ? 1 : 0.6;
        const bob = lure(context, x, y, shellRadius * 1.3, now, grown);
        context.globalAlpha = 1;
        drawShell(context, { x, y: y + bob, worth }, shellRadius * grown, now);
        if (worth === pearl) shine(context, x, y + bob, shellRadius, litOnce(now - shell.born - fadeFor));
    }
    if (hasToys()) drawToySea(context, view, now);
    else drawMirrored(context, mirrored, () => drawSea(context, view, now));
    const paintThings = (layer: Paint) => {
        off(layer);
        for (const [index, wall] of [...walls.entries()].sort((one, other) => one[1].y - other[1].y)) thing(layer, wall, index, walls);
    };
    if (!drawToyLayer(context, "highTideThings", placed, (toys) => layThings(toys, coast, walls), { pool: [0, 0, 1, 0] })) drawLayer(context, "highTideThings", placed, (layer) => drawMirrored(layer, mirrored, () => paintThings(layer)));
    drawMirrored(context, mirrored, () => {
        if (looks[beach].off === paintLight) drawGlow(context, ...lantern, 90 + 30 * Math.sin(now / 900), colours.warning);
        inWeather({}, () => {
            drawBoat(context, 1812, 850, now);
            for (let gull = 0; gull < 3; gull++) {
                const glide = now / (5200 + gull * 800) + gull * 2.4;
                const [x, y, turn, beat] = [[1500, 820, 1640][gull] + Math.cos(glide) * 210, [240, 330, 700][gull] + Math.sin(glide) * 90, glide + Math.PI / 2, now / 170 + gull * 2];
                if (!drawToyGull(context, x, y, turn, beat)) drawGull(context, x, y, turn, beat);
            }
        }, true);
    });
    for (const [key, spot] of yoursLast(positions, you)) {
        const load = view.carried[Number(key)] ?? 0;
        if (!spot || !load) continue;
        const swing = (clamp((170 - spot.y) / 50, 0, 1) * Math.PI) / 2;
        const [x, y] = [spot.x + Math.sin(swing) * 78, spot.y - (spot.y > tagFlips ? loadTop * 2 : Math.cos(swing) * loadTop)];
        drawPlate(context, `  ${load}`, x, y, undefined, Number(key) === you ? colours.tonal : null);
        drawShell(context, { x: x - (load > 9 ? 20 : 13), y: y + (hasToys() ? 4 : 1), worth: 3 }, 12, now);
    }
    for (const { slot, worth, home, at, ...spot } of view.pops) {
        const { x, y } = across(mirrored, spot);
        drawBurst(context, x, y, home ? 70 + worth * 5 : 40, lookOf(slot).colour, (now - at) / popFor, home ? 14 : 7);
        const up = home ? 30 : y < 226 ? -110 : loadTop + 44;
        if (worth > 0) drawPop(context, `+${worth}`, x, y - up, now - at, home ? colours.warning : lookOf(slot).colour);
        else if (slot === you) drawPop(context, String(worth), x, y - 30, now - at, colours.danger);
    }
    const says = wave && waves[wave.kind].says;
    if (!says) return;
    context.globalAlpha = ease((overAt(wave) - now) / fadeFor);
    drawSoon(context, says, wave.at - now, waves[wave.kind].warn);
    context.globalAlpha = 1;
};

const clearOf = (wave: Wave, walls: readonly Wall[], { x, y }: Point): number => {
    if (x < dry) return Infinity;
    if (wave.kind !== "side") return held(walls, y, reachAt(wave, y)) - x;
    return (wave.spot < boardHeight / 2 ? y : boardHeight - y) - hudHeight - sideAt(wave, x, standsAt(wave), walls);
};

const plan = (view: HighTideView, { slot, now, at, luck }: BotPage): BotMove => {
    const { wave, walls } = view;
    const load = view.carried[slot] ?? 0;
    const speed = paceOf(load) / 1000;
    const through = (target: Point): BotMove => wayRound(at, target, walls, []);
    const home = { x: dry - 60, y: clamp(at.y + (luck(`home ${load}`) - 0.5) * 120, 180, 940) };
    const { warn } = wave ? waves[wave.kind] : waves.plain;
    const coming = wave && now < ebbsAt(wave);
    if (coming && now > wave.at - warn + 220 + luck(`hear ${wave.at}`) * 480) {
        const guess = { ...wave, reach: wave.reach + (luck(`guess ${wave.at}`) - 0.35) * 260, spot: wave.spot + (luck(`spot ${wave.at}`) - 0.5) * 120 };
        const near = clearOf(guess, walls, at);
        if (near > 70) return coming && at.x > dry ? { x: at.x, y: at.y } : home;
        const spots = [0, 60, -60, 130, -130, 210, -210, 300, -300].flatMap((off) => {
            const y = at.y + off;
            return y < 130 || y > 980 ? [] : [0, -150, -320, -520].map((back) => ({ x: Math.max(dry - 30, at.x + back), y }));
        });
        const safe = spots.filter((spot) => clearOf(guess, walls, spot) > 80 && !touchesAny(spot, runnerRadius, walls));
        const best = safe.reduce<Point>((most, spot) => (apart(spot, at) < apart(most, at) ? spot : most), home);
        return { ...through(best), dash: near < -60 || (wave.kind !== "side" && seaAt(wave, at.y, now, walls) - at.x < 260) };
    }
    const full = 5 + luck(`greed ${Math.floor(now / 5000)}`) * 12;
    const late = (view.endsAt - now) * speed < at.x - dry + 260;
    if (load && (load >= full || late)) return through(home);
    const beat = Math.floor(now / 1400);
    const open = Object.entries(view.shells).filter(([id, shell]) => now > shell.born + 200 + luck(`see ${id}`) * 400 && (!coming || clearOf(wave, walls, shell) > 60));
    const best = open.map(([id, { x, y, worth }]) => ({ x, y, cost: apart({ x, y }, at) / worth ** 0.6 + luck(`like ${id} ${beat}`) * 160 })).reduce<(Point & { cost: number }) | null>((most, shell) => (!most || shell.cost < most.cost ? shell : most), null);
    return through(best ?? { x: dry + 120, y: at.y });
};

export default {
    id: "highTide",
    title: "High Tide",
    rules: ["Bring shells to the dry sand", "A heavy load slows you", "Run from the wave"],
    blurb: "Grab shells and outrun the wave",
    track: "party",
    mouse: "run",
    air: "glitter",
    golden: "points",
    twists: "all",
    level: true,
    noticeTop: belowCue,

    start: (slots, random, goAt): HighTideGame => {
        const beach = pick(random, Object.keys(beaches));
        const walls = beaches[beach](random);
        const open: Point[] = [];
        for (let x = dry + 60; x <= rest - 34; x += 34) for (let y = shellTop; y <= shellBottom; y += 34) if (!touchesAny({ x, y }, shellRadius + runnerRadius, walls)) open.push({ x, y });
        const game: HighTideGame = {
            random,
            slots,
            endsAt: goAt + length,
            beach,
            mirrored: random() < 0.5,
            walls,
            open,
            starts: startsOf(shuffle(random, slots)),
            nextId: 0,
            shells: {},
            shellAt: goAt,
            deck: [everyWave[0], ...shuffle(random, everyWave.slice(1))],
            wave: null,
            waveAt: goAt + firstWave,
            washed: false,
            carried: zeros(slots),
            points: zeros(slots),
            best: zeros(slots),
            struck: {},
            knocked: {},
            pauses: {},
            pops: [],
        };
        layShells(game, shellsFor(slots.length), dry + 60, {}, () => goAt - waves.plain.warn);
        return game;
    },

    tick: (game, now, seen, lags, told) => {
        const positions = acrossAll(game.mirrored, seen);
        const effects: Effect[] = [];
        const here = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        const seenAt = now - mostBehind(lags, here, levelMost);
        if (!game.wave && now >= game.waveAt) {
            const [kind, side] = game.deck.shift() ?? pick(game.random, everyWave);
            const { warn, reach } = waves[kind];
            const spot = kind === "slanted" || kind === "side" ? (side < 0 ? 0 : boardHeight) : whole(game.random, 300, 780);
            game.wave = { kind, at: Math.round(now) + lead + warn, reach: whole(game.random, ...reach), spot };
            game.washed = false;
            effects.push({ kind: "sound", name: "ghost", at: game.wave.at - warn }, { kind: "sound", name: "splash", at: game.wave.at });
        }
        const { wave, walls } = game;
        if (wave && !game.washed && now >= standsAt(wave)) {
            game.washed = true;
            layShells(game, shellsFor(here.length), wave.kind === "side" ? dry + 60 : Math.min(wave.reach + 50, trickleFrom), {}, (spot) => baredAt(wave, spot));
        }
        while (now >= game.shellAt) {
            layShells(game, Math.min(shellsFor(here.length), Object.keys(game.shells).length + 1), trickleFrom, positions, () => now + lead);
            game.shellAt += trickleEvery(here.length);
        }
        for (const slot of here) {
            const { x, y } = positions[slot]!;
            if (!wave || !catches(wave, { x, y }, seenAt, walls) || (game.struck[slot] ?? -Infinity) >= wave.at) continue;
            game.struck[slot] = Math.round(now);
            game.pops.push({ slot, worth: 0 - game.carried[slot], x: Math.round(x), y: Math.round(y), at: Math.round(now) });
            game.carried[slot] = 0;
            const aside = wave.kind === "side" ? (wave.spot < boardHeight / 2 ? 1 : -1) : 0;
            effects.push({ kind: "push", slot, x: -washSpeed * (aside ? 0.3 : 1), y: washSpeed * aside }, { kind: "stun", slot, until: Math.round(now) + stunFor }, { kind: "sound", name: "crash", slot });
        }
        const able = here.filter((slot) => now >= (game.struck[slot] ?? -Infinity) + stunFor);
        for (const [id, { x, y, worth, born }] of Object.entries(game.shells)) {
            const taker = seenAt < born ? null : nearestTo({ x, y }, able, positions, runnerRadius + shellRadius);
            if (taker === null) continue;
            delete game.shells[id];
            game.carried[taker] += worth;
            game.pops.push({ slot: taker, worth, x, y, at: Math.round(now) });
            effects.push({ kind: "sound", name: worth === pearl ? "gem" : "coin", slot: taker });
        }
        for (const slot of here) {
            const load = game.carried[slot];
            const { x, y } = positions[slot]!;
            if (!load || x > dry) continue;
            game.points[slot] += load;
            game.best[slot] = Math.max(game.best[slot], load);
            game.carried[slot] = 0;
            game.pops.push({ slot, worth: load, x: Math.round(x), y: Math.round(y), at: Math.round(now), home: true });
            effects.push({ kind: "sound", name: "cash", slot });
        }
        for (const { victim } of bump(here, positions, game.pauses, now, effects)) game.knocked[victim] = Math.round(now) + shoveStun;
        if (wave && seenAt >= overAt(wave)) {
            const gone = clamp(1 - (game.endsAt - now) / length, 0, 1);
            game.wave = null;
            game.waveAt = now + (quiet[0] + (quiet[1] - quiet[0]) * gone) * between(game.random, 0.75, 1.25);
        }
        game.pops = game.pops.filter((pop) => now < pop.at + popFor);
        told.push(...effects.map((effect) => (effect.kind === "push" && game.mirrored ? { ...effect, x: -effect.x } : effect)));
    },

    view: ({ endsAt, beach, mirrored, walls, starts, shells, wave, carried, points, struck, pops }) => ({ endsAt, beach, mirrored, walls, starts, shells, wave, carried, points, struck, pops }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < Math.max(game.knocked[slot] ?? -Infinity, (game.struck[slot] ?? -Infinity) + stunFor)).map((slot) => [slot, { knocked: true }])),

    control: ({ starts, carried, walls, mirrored }, slot): Control => ({ mode: "run", at: across(mirrored, starts[slot]), speed: paceOf(carried[slot] ?? 0), walls: flipped([...fence, ...walls], mirrored ? 1 : 0, 0) }),

    bot: (view, page) => {
        const move = plan(view, { ...page, at: across(view.mirrored, page.at) });
        return { ...move, ...across(view.mirrored, { x: move.x ?? 0, y: move.y ?? 0 }) };
    },

    draw: drawBeach,

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    luckySpots: (game) => game.open.map((spot) => across(game.mirrored, spot)),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => `${game.points[slot] ?? 0} Brought In`,

    award: (game) => ({
        title: "Beachcomber",
        lines: ["Pockets full of sand", "The sea would like those back"],
        lowest: false,
        entries: game.slots.filter((slot) => game.best[slot] >= 3).map((slot) => ({ slot, value: game.best[slot], text: `${game.best[slot]} in One Go` })),
    }),
} satisfies MiniGame<HighTideGame, HighTideView>;

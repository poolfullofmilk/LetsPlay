import type { Effect, Lags, MiniGame, MiniGameState, Pillar, Point, BySlot, Random, SomeSlots } from "../Contract.ts";
import { endRound, ghostMarks, knockedMarks, lastStanding, lead, startRound, zeros, roundBreak } from "../Rounds.ts";
import { angleBetween, apart, clamp } from "../Geometry.ts";
import { mostBehind } from "../Lag.ts";
import type { Corner } from "../Outline.ts";
import { outlinesOf, traceSoft } from "../Outline.ts";
import { between, seeded, shuffle } from "../Random.ts";
import { bump, shoveStun } from "../Runner.ts";
import { block, disc, pine, shape, flood } from "../Scenery.ts";
import { drawHoles, drawLapland, drawShard } from "../Toy/Places/ThinIce.ts";
import { drawSplash as drawDrops } from "../Toy/Splash.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countFrom, countText, drawBetweenRounds, drawGlow, drawLayer, drawSoon, ease, fadeFor, fadeOutFor, middle, revealFor, softLines, strokes, terrain, toldAhead } from "../Theme.ts";

interface Ice {
    iceAt: number;
    strength: number;
    cracks: { [tile: number]: number[] | undefined };
}

export interface ThinIceGame extends MiniGameState, Ice {
    random: Random;
    plans: number[];
    round: number;
    told: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    starts: { [slot: number]: Point & { heading: number } };
    out: SomeSlots;
    sank: { [slot: number]: Point | undefined };
    knocked: SomeSlots;
    pauses: { [pair: string]: number | undefined };
    stood: { [slot: number]: { tile: number; at: number } | undefined };
    wet: SomeSlots;
    points: BySlot;
    opened: BySlot;
}

interface ThinIceView extends Ice {
    endsAt: number;
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    starts: { [slot: number]: Point & { heading: number } };
    out: SomeSlots;
    sank: { [slot: number]: Point | undefined };
    points: BySlot;
}

export const rounds = 3;
export const roundFor = 30000;
export const speed = 420;

const turn = 5;

export const leap = { factor: 1.6, cooldown: 3000 };

export const iceShove = 1000;

export const nudge = 0.3;

export const breakFor = 800;

export const crackPause = 400;

export const holdFor = 1000;

export const graceFor = 80;

const levelMost = 100;

export const thawFrom = 18000;
export const thawTo = 28000;

const frozenBy = 1500;

const tileRadius = 46;
const across = tileRadius * Math.sqrt(3);
const down = tileRadius * 1.5;
const lake = { across: 800, down: 410, power: 2.6 };

const spots = [...Array(13 * 23).keys()].map((index) => {
    const row = Math.floor(index / 23) - 6;
    return { x: middle.x + ((index % 23) - 11 + (row % 2 ? 0.5 : 0)) * across, y: middle.y + row * down };
});
const inLake = (spot: Point) => Math.abs((spot.x - middle.x) / lake.across) ** lake.power + Math.abs((spot.y - middle.y) / lake.down) ** lake.power <= 1;
export const tiles = spots.filter(inLake);

export const banks: Pillar[] = spots.filter((spot) => !inLake(spot) && tiles.some((tile) => apart(tile, spot) < across + 1)).map((spot) => ({ ...spot, radius: 36 }));

export const ponds: (readonly [number, number, number])[][] = [
    [[0, 0, 150]],
    [[-290, 0, 100], [290, 0, 100]],
    [[-360, -70, 66], [-125, 90, 66], [125, -90, 66], [360, 70, 66]],
    [-420, -340, -260, -180, 180, 260, 340, 420].map((x) => [x, 0, 46]),
    Array.from({ length: 24 }, (_, spot) => (spot * Math.PI) / 12).filter((angle) => Math.abs(Math.cos(angle)) > 0.3).map((angle) => [Math.cos(angle) * 270, Math.sin(angle) * 140, 42]),
    [[-250, -60, 50], [-250, 20, 50], [-250, 100, 50], [250, 60, 50], [250, -20, 50], [250, -100, 50], [0, 0, 60]],
];

const tileOfSpot = spots.map((spot) => tiles.indexOf(spot));

export const tileAt = (point: Point): number => {
    const above = Math.floor((point.y - middle.y) / down);
    let found = -1;
    let nearest = Infinity;
    for (const row of [above, above + 1]) {
        const column = Math.round((point.x - middle.x) / across - (row % 2 ? 0.5 : 0));
        const index = (row + 6) * 23 + column + 11;
        if (Math.abs(row) > 6 || Math.abs(column) > 11) continue;
        const distance = apart(spots[index], point);
        if (distance >= nearest) continue;
        nearest = distance;
        found = tileOfSpot[index];
    }
    return found;
};

const thawRandom = seeded(5);
export const thaw = tiles.map((tile) => {
    const out = Math.min(1, Math.hypot((tile.x - middle.x) / lake.across, (tile.y - middle.y) / lake.down));
    return Math.round(thawFrom + (thawTo - thawFrom) * clamp(1 - out + between(thawRandom, -0.04, 0.04), 0, 1));
});

export const openAt = (ice: Ice, tile: number): number => {
    const cracks = ice.cracks[tile];
    const worn = cracks && cracks.length >= ice.strength ? cracks[cracks.length - 1] : Infinity;
    return ice.iceAt + Math.min(worn, thaw[tile]) + breakFor;
};

export const strengthOf = (count: number): number => (count <= 4 ? 2 : count <= 7 ? 3 : 4);

const startsOf = (slots: readonly number[]): ThinIceGame["starts"] =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(middle.x + Math.cos(angle) * lake.across * 0.72), y: Math.round(middle.y + Math.sin(angle) * lake.down * 0.72), heading: Math.atan2(Math.cos(angle) * lake.down, -Math.sin(angle) * lake.across) }];
        }),
    );

const pondsOf = ({ plans, round, strength }: ThinIceGame): Ice["cracks"] =>
    Object.fromEntries(tiles.flatMap((tile, index) => (ponds[plans[round % plans.length]].some(([x, y, reach]) => apart(tile, { x: middle.x + x, y: middle.y + y }) < reach) ? [[index, Array<number>(strength).fill(-frozenBy - breakFor)]] : [])));

const seenLate = (slots: readonly number[], lags: Lags): number => mostBehind(lags, slots, levelMost);

const nextRound = (game: ThinIceGame, effects: Effect[]) => {
    Object.assign(game, { round: game.round + 1, goAt: game.endedAt! + roundBreak, endedAt: null, winner: null, starts: startsOf(shuffle(game.random, game.slots)), out: {}, sank: {}, knocked: {}, stood: {}, wet: {} });
    startRound(game.slots, game.starts, `Round ${game.round}`, effects);
};

const wear = (game: ThinIceGame, slot: number, tile: number, now: number) => {
    const stood = game.stood[slot];
    if (stood?.tile === tile && now - stood.at < breakFor) return;
    game.stood[slot] = { tile, at: now };
    const cracks = (game.cracks[tile] ??= []);
    const at = Math.round(now - game.iceAt);
    if (cracks.length >= game.strength || at - (cracks.at(-1) ?? -Infinity) < crackPause) return;
    cracks.push(at);
    if (cracks.length === game.strength) game.opened[slot] += 1;
};

const corners = [...Array(6).keys()].map((corner) => ({ x: Math.sin((corner * Math.PI) / 3), y: -Math.cos((corner * Math.PI) / 3) }));

const cornersOf = (tile: number) => corners.map(({ x, y }): Corner => [tiles[tile].x + x * tileRadius, tiles[tile].y + y * tileRadius]);
const traceTile = (context: CanvasRenderingContext2D, tile: number) => traceSoft(context, cornersOf(tile), 0);

const crackRandom = seeded(23);
const patterns = tiles.map((tile) => {
    const hub = { x: tile.x + between(crackRandom, -12, 12), y: tile.y + between(crackRandom, -12, 12) };
    const turned = crackRandom() * Math.PI;
    const rays = corners.map((_, index) => {
        const angle = turned + (index * 2 * Math.PI * 2) / 6 + (index > 2 ? Math.PI / 3 : 0) + between(crackRandom, -0.3, 0.3);
        const end = { x: tile.x + Math.cos(angle) * tileRadius * 0.84, y: tile.y + Math.sin(angle) * tileRadius * 0.84 };
        const bend = between(crackRandom, -9, 9);
        return { middle: { x: (hub.x + end.x) / 2 + Math.sin(angle) * bend, y: (hub.y + end.y) / 2 - Math.cos(angle) * bend }, end };
    });
    return { hub, rays };
});

const growFor = 250;
const shardsFor = 600;
const splashFor = 900;

const snowman = (context: CanvasRenderingContext2D, x: number, y: number) => {
    disc(context, terrain.shadow, x + 4, y, 24, 7);
    disc(context, terrain.cap, x, y - 15, 19, 17);
    disc(context, terrain.cap, x, y - 40, 14);
    disc(context, terrain.cap, x, y - 59, 10);
    block(context, colours.danger, x - 10, y - 52, 20, 5);
    block(context, colours.danger, x + 4, y - 50, 5, 15);
    block(context, colours.chrome, x - 12, y - 70, 24, 4);
    block(context, colours.chrome, x - 8, y - 83, 16, 14);
    for (const side of [-4, 4]) disc(context, colours.chrome, x + side, y - 61, 1.6);
    shape(context, terrain.lava, [[x, y - 59], [x + 10, y - 56], [x, y - 55]]);
};

const cabin = (context: CanvasRenderingContext2D, x: number, y: number) => {
    disc(context, terrain.shadow, x + 6, y, 62, 13);
    block(context, terrain.timber, x - 46, y - 42, 92, 42, 6);
    for (let log = 0; log < 4; log++) block(context, terrain.shadow, x - 46, y - 34 + log * 10, 92, 2);
    block(context, terrain.trunk, x + 20, y - 92, 14, 34);
    shape(context, terrain.cap, [[x - 60, y - 36], [x - 30, y - 82], [x + 30, y - 82], [x + 60, y - 36]]);
    shape(context, terrain.capShade, [[x - 60, y - 36], [x - 55, y - 44], [x + 55, y - 44], [x + 60, y - 36]]);
    block(context, terrain.trunk, x - 9, y - 28, 18, 28);
    for (const side of [-29, 29]) {
        drawGlow(context, x + side, y - 20, 34, colours.warning);
        block(context, colours.warning, x + side - 8, y - 27, 16, 13);
    }
};

const lantern = (context: CanvasRenderingContext2D, x: number, y: number) => {
    disc(context, terrain.shadow, x + 2, y, 9, 3);
    block(context, terrain.timber, x - 2, y - 46, 4, 46);
    drawGlow(context, x, y - 50, 60, colours.warning);
    block(context, colours.warning, x - 5, y - 57, 10, 13);
    shape(context, colours.chrome, [[x - 8, y - 56], [x, y - 64], [x + 8, y - 56]]);
};

const everyTile = [...tiles.keys()];
const lakeRim = outlinesOf(everyTile.map(cornersOf))[0];

const fillIce = (context: CanvasRenderingContext2D) => {
    for (const colour of [terrain.glaze, alpha(colours.accent, 0.3)]) {
        context.fillStyle = colour;
        context.fill();
    }
};

const paintLake = (context: CanvasRenderingContext2D) => {
    const random = seeded(11);
    flood(context, terrain.snow);
    context.globalAlpha = alphas.tint;
    for (let drift = 0; drift < 70; drift++) disc(context, random() < 0.5 ? terrain.powder : terrain.shade, random() * boardWidth, random() * boardHeight, between(random, 50, 150), between(random, 14, 34));
    context.globalAlpha = 1;
    context.save();
    context.beginPath();
    for (const tile of everyTile) traceTile(context, tile);
    fillIce(context);
    context.clip();
    for (let patch = 0; patch < 34; patch++) disc(context, alpha(random() < 0.6 ? colours.accent : terrain.water, 0.07), between(random, 160, 1760), between(random, 140, 940), between(random, 60, 210), between(random, 24, 70));
    context.strokeStyle = alpha(terrain.cap, alphas.tint);
    context.lineWidth = strokes.hair;
    context.lineCap = "round";
    context.beginPath();
    for (let scratch = 0; scratch < 80; scratch++) {
        const [x, y, radius, from] = [between(random, 160, 1760), between(random, 140, 940), between(random, 60, 260), random() * Math.PI * 2];
        context.moveTo(x + Math.cos(from) * radius, y + Math.sin(from) * radius);
        context.arc(x, y, radius, from, from + between(random, 0.15, 0.7));
    }
    context.stroke();
    context.restore();
    context.strokeStyle = colours.line;
    context.beginPath();
    for (const tile of everyTile) traceTile(context, tile);
    context.stroke();
};

const paintBanks = (context: CanvasRenderingContext2D) => {
    for (const [colour, lift, size] of [
        [terrain.shadow, 12, 1.1],
        [terrain.pack, 6, 1.08],
        [terrain.drift, 1, 1.06],
        [terrain.capShade, -6, 1],
        [terrain.cap, -13, 0.94],
    ] as const) {
        const uneven = seeded(17);
        for (const bank of banks) disc(context, colour, bank.x + between(uneven, -6, 6), bank.y + lift, 47 * size * between(uneven, 0.9, 1.15), 38 * size * between(uneven, 0.9, 1.1));
    }
    const pines: [x: number, y: number, size: number][] = [
        [34, 190, 1], [96, 150, 0.8], [150, 232, 0.9], [60, 300, 0.75], [232, 150, 0.7], [30, 420, 0.8],
        [1880, 200, 1], [1826, 296, 0.85], [1770, 152, 0.75], [1890, 400, 0.8],
        [30, 760, 0.85], [70, 880, 1], [140, 968, 0.9], [34, 1010, 0.8], [226, 1000, 0.7],
        [1886, 720, 0.8], [1858, 860, 0.95], [1896, 980, 0.9], [1700, 1004, 0.75],
        [24, 600, 0.7], [1898, 560, 0.7],
    ];
    for (const [x, y, size] of pines) pine(context, x, y, size, true);
    cabin(context, 1690, 170);
    snowman(context, 1790, 985);
    lantern(context, 300, 168);
    lantern(context, 1640, 960);
    lantern(context, 268, 958);
};

let holes: { open: string; outlines: Corner[][] } = { open: "", outlines: [] };
const drawWater = (context: CanvasRenderingContext2D, open: readonly number[], now: number, isToy: boolean, drawAfloat: () => void) => {
    if (!open.length) return;
    if (holes.open !== open.join()) holes = { open: open.join(), outlines: outlinesOf(open.map(cornersOf)) };
    if (isToy) return drawHoles(context, holes.outlines, lakeRim, open.map((tile) => tiles[tile]), now, drawAfloat);
    const pour = (colour: string, drop: number) => {
        context.save();
        context.translate(0, drop);
        context.beginPath();
        for (const outline of holes.outlines) traceSoft(context, outline, 16);
        context.fillStyle = colour;
        context.fill();
        context.restore();
    };
    pour(terrain.cascade, 0);
    context.save();
    context.beginPath();
    for (const outline of holes.outlines) traceSoft(context, outline, 16);
    context.clip();
    pour(terrain.shallows, 5);
    pour(terrain.water, 13);
    context.strokeStyle = terrain.wave;
    context.lineWidth = strokes.hair;
    context.lineCap = "round";
    context.beginPath();
    for (const tile of open) {
        const { x, y } = tiles[tile];
        const sway = Math.sin(now / 1300 + tile * 1.7) * 9;
        const row = (tile % 3) * 9 - 4;
        context.moveTo(x + sway - 13, y + row);
        context.quadraticCurveTo(x + sway, y + row - 6, x + sway + 13, y + row);
    }
    context.stroke();
    context.restore();
    drawAfloat();
};

const drawShards = (context: CanvasRenderingContext2D, tile: number, share: number, isToy: boolean) => {
    const base = context.globalAlpha;
    const { hub } = patterns[tile];
    const size = 1 - share * 0.55;
    context.globalAlpha = base * (1 - share) ** (isToy ? 0.7 : 1.5);
    context.beginPath();
    let isShown = isToy;
    for (const [index, corner] of corners.entries()) {
        const next = corners[(index + 1) % corners.length];
        const points = [hub, ...[corner, next].map((each) => ({ x: tiles[tile].x + each.x * tileRadius, y: tiles[tile].y + each.y * tileRadius }))];
        const centre = { x: (points[0].x + points[1].x + points[2].x) / 3, y: (points[0].y + points[1].y + points[2].y) / 3 };
        const [moveX, moveY] = [(centre.x - hub.x) * share * 0.3, (centre.y - hub.y) * share * 0.3 + share * 6];
        isShown &&= drawShard(context, centre.x + moveX * 1.4 + 5 * Math.sin(index * 5 + tile), centre.y + moveY * 1.6 + 5 * Math.sin(index * 3 + tile), index * 1.05 + (0.5 + share) * (index % 2 ? 1 : -0.8), size * (0.76 + 0.3 * ((index * 0.62 + tile * 0.37) % 1)), index + tile);
        if (!isShown) traceSoft(context, points.map((point) => [centre.x + (point.x - centre.x) * size + moveX, centre.y + (point.y - centre.y) * size + moveY]), 10 * size);
    }
    if (!isShown) fillIce(context);
    context.globalAlpha = base;
};

const drawRings = (context: CanvasRenderingContext2D, spot: Point, share: number) => {
    if (share < 0 || share >= 1) return;
    const base = context.globalAlpha;
    context.globalAlpha = base * (1 - share);
    context.strokeStyle = terrain.cap;
    context.lineWidth = strokes.thin;
    for (const late of [0, 0.25]) {
        if (share <= late) continue;
        context.beginPath();
        context.ellipse(spot.x, spot.y, 16 + ease(share - late) * 60, 10 + ease(share - late) * 36, 0, 0, Math.PI * 2);
        context.stroke();
    }
    context.globalAlpha = base;
};

const drawIce = (context: CanvasRenderingContext2D, view: ThinIceView, now: number, isToy: boolean) => {
    context.globalAlpha = view.iceAt === view.goAt ? 1 : 1 - ease((now - view.goAt + countFrom * 1000) / fadeOutFor);
    const base = context.globalAlpha;
    if (base <= 0) {
        context.globalAlpha = 1;
        return;
    }
    const open: number[] = [];
    const lines: { tile: number; rays: number; grown: number }[] = [];
    for (const tile of everyTile) {
        const left = openAt(view, tile) - now;
        if (left <= 0) {
            open.push(tile);
            continue;
        }
        const cracks = view.cracks[tile] ?? [];
        const going = 1 - left / breakFor;
        if (!cracks.length && going <= 0) continue;
        const since = now - view.iceAt - (cracks.at(-1) ?? thaw[tile]);
        const grown = ease((going > 0 ? going * breakFor : since) / growFor);
        context.globalAlpha = base * (0.14 * Math.min(Math.max(0, cracks.length - 1 + ease(since / growFor)), view.strength - 1) + 0.5 * Math.max(0, going));
        context.fillStyle = isToy ? "#126a96" : terrain.water;
        context.beginPath();
        traceTile(context, tile);
        context.fill();
        const worn = going > 0 ? 1 : cracks.length / view.strength;
        lines.push({ tile, rays: Math.ceil(corners.length * worn), grown });
    }
    context.globalAlpha = base;
    softLines(context);
    for (const [colour, wide, below] of [["#1d5f8c66", 3.4, 1.4], [alpha(terrain.cap, alphas.others), strokes.hair, 0]] as const) {
        context.save();
        context.translate(below * 0.6, below);
        context.beginPath();
        for (const { tile, rays, grown } of lines) {
            const { hub, rays: all } = patterns[tile];
            for (const ray of all.slice(0, rays)) {
                context.moveTo(hub.x, hub.y);
                context.lineTo(hub.x + (ray.middle.x - hub.x) * grown, hub.y + (ray.middle.y - hub.y) * grown);
                context.lineTo(hub.x + (ray.end.x - hub.x) * grown, hub.y + (ray.end.y - hub.y) * grown);
            }
        }
        context.strokeStyle = colour;
        context.lineWidth = wide;
        context.stroke();
        context.restore();
    }
    drawWater(context, open, now, isToy, () => {
        for (const tile of open) {
            const share = (now - openAt(view, tile)) / shardsFor;
            if (share < 1) drawShards(context, tile, share, isToy);
        }
        for (const [key, spot] of Object.entries(view.sank)) if (spot) drawRings(context, spot, (now - (view.out[Number(key)] ?? 0)) / splashFor);
    });
    context.globalAlpha = 1;
};

const drawSplash = (context: CanvasRenderingContext2D, spot: Point, age: number) => {
    if (age < 0 || age >= splashFor || drawDrops(context, spot.x, spot.y, 52, age, 0.7)) return;
    const share = age / splashFor;
    context.globalAlpha = 1 - share;
    for (let drop = 0; drop < 8; drop++) {
        const angle = (drop * Math.PI * 2) / 8 + 0.3;
        const reach = 20 + (34 + (drop % 3) * 14) * ease(share);
        disc(context, terrain.cap, spot.x + Math.cos(angle) * reach, spot.y + Math.sin(angle) * reach * 0.6 - Math.sin(share * Math.PI) * (34 + (drop % 2) * 14), 5 * (1 - share));
    }
    context.globalAlpha = 1;
};

const thinkEvery = 350;
const trustFor = 160;
const leapReach = 200;
const around = tiles.map((tile) => everyTile.filter((other) => apart(tiles[other], tile) < across * 3.1));
const ways = [...Array(16).keys()].map((way) => ({ x: Math.cos((way * Math.PI) / 8), y: Math.sin((way * Math.PI) / 8) }));

export default {
    id: "thinIce",
    title: "Thin Ice",
    rules: ["Outlast the rest", "The ice breaks behind you", "Right click leaps over a gap"],
    blurb: "Keep skating as the ice gives way",
    track: "frost",
    mouse: "run",
    air: "snow",
    level: true,
    luckySpots: (game, now) => tiles.filter((tile, index) => openAt(game, index) > now + 5000),

    start: (slots, random, goAt) => ({
        random,
        plans: shuffle(random, [...ponds.keys()]),
        slots,
        round: 1,
        told: 0,
        goAt,
        endedAt: null,
        winner: null,
        starts: startsOf(shuffle(random, slots)),
        iceAt: goAt,
        strength: strengthOf(slots.length),
        cracks: {},
        out: {},
        sank: {},
        knocked: {},
        pauses: {},
        stood: {},
        wet: {},
        points: zeros(slots),
        opened: zeros(slots),
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            if (game.round < rounds && now >= game.endedAt + revealFor) nextRound(game, effects);
            return;
        }
        if (game.iceAt !== game.goAt && now >= game.goAt - frozenBy) Object.assign(game, { iceAt: game.goAt, cracks: pondsOf(game) });
        if (now < game.goAt) return;
        const thawsAt = game.goAt + thawFrom;
        if (game.told < game.round && now >= thawsAt - toldAhead - lead) {
            game.told = game.round;
            effects.push({ kind: "sound", name: "whistle", at: thawsAt - toldAhead });
        }
        for (const slot of game.slots) if (game.away?.has(slot)) game.out[slot] ??= Math.round(now);
        const skating = game.slots.filter((slot) => game.out[slot] === undefined && positions[slot]);
        const bumps: Effect[] = [];
        for (const { victim } of bump(skating, positions, game.pauses, now, bumps, iceShove)) game.knocked[victim] = now + shoveStun;
        for (const effect of bumps) effects.push(effect.kind === "push" && Math.hypot(effect.x, effect.y) < iceShove - 1 ? { ...effect, x: effect.x * nudge, y: effect.y * nudge } : effect);
        const seenAt = now - seenLate(skating, lags);
        const sunk = skating.filter((slot) => {
            const position = positions[slot]!;
            const tile = tileAt(position);
            if (position.dashing || tile < 0) {
                delete game.wet[slot];
                delete game.stood[slot];
                return false;
            }
            if (openAt(game, tile) <= seenAt) return now - (game.wet[slot] ??= now) >= graceFor;
            delete game.wet[slot];
            if (now >= game.goAt + holdFor) wear(game, slot, tile, now);
            return false;
        });
        for (const slot of sunk) {
            game.out[slot] = Math.round(now);
            game.sank[slot] = { x: Math.round(positions[slot]!.x), y: Math.round(positions[slot]!.y) };
        }
        if (sunk.length) effects.push({ kind: "sound", name: "splash" });
        const left = game.slots.filter((slot) => game.out[slot] === undefined);
        for (const slot of left) game.points[slot] += sunk.length;
        if (left.length <= 1 || now >= game.goAt + roundFor) {
            game.winner = lastStanding(left);
            endRound(game, rounds, roundBreak, now, effects);
        }
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? roundBreak : revealFor) : now < game.goAt ? game.goAt : game.goAt + roundFor,
        round: game.round,
        goAt: game.goAt,
        endedAt: game.endedAt,
        winner: game.winner,
        starts: game.starts,
        iceAt: game.iceAt,
        strength: game.strength,
        cracks: game.cracks,
        out: game.out,
        sank: game.sank,
        points: game.points,
    }),

    marks: (game, now) => ({ ...knockedMarks(game, now), ...ghostMarks(game) }),

    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], speed, steer: { turn, heading: view.starts[slot].heading }, walls: banks, dash: leap, frozen: now < view.goAt || view.endedAt !== null }),

    draw: (context, view, page) => {
        const isToy = drawLapland(context, lakeRim, tiles, page.now);
        if (!isToy) drawLayer(context, "thinIce", "lake", paintLake);
        drawIce(context, view, page.now, isToy);
        if (!isToy) drawLayer(context, "thinIceBanks", "banks", paintBanks);
        for (const [key, spot] of Object.entries(view.sank)) if (spot) drawSplash(context, spot, page.now - (view.out[Number(key)] ?? 0));
        context.globalAlpha = 1 - ease((page.now - (view.endedAt ?? page.now)) / fadeFor);
        drawSoon(context, "The Ice Thaws From the Edge", view.goAt + thawFrom - page.now);
        context.globalAlpha = 1;
        drawBetweenRounds(context, view, page, rounds);
    },

    bot: (view, page) => {
        if (page.now < view.goAt || view.endedAt !== null || view.out[page.slot] !== undefined) return null;
        const thought = Math.floor(page.now / thinkEvery + page.luck("beat"));
        const holds = (tile: number, after: number) => tile >= 0 && openAt(view, tile) > page.now + after + trustFor;
        const at = (way: Point, distance: number) => ({ x: page.at.x + way.x * distance, y: page.at.y + way.y * distance });
        const rivals = Object.entries(page.positions).flatMap(([key, spot]) => (spot && Number(key) !== page.slot && view.out[Number(key)] === undefined ? [spot] : []));
        const from = page.positions[page.slot]?.from ?? page.at;
        const facing = apart(page.at, from) > 1 ? Math.atan2(page.at.y - from.y, page.at.x - from.x) : view.starts[page.slot].heading;
        const onward = (way: Point) => way.x * Math.cos(facing) + way.y * Math.sin(facing);
        const glide = (way: Point) => {
            const step = across / 3;
            const most = (turn * step) / speed;
            const want = Math.atan2(way.y, way.x);
            let [spot, heading, reach] = [page.at, facing, 0];
            while (reach < 480) {
                heading += clamp(angleBetween(heading, want), -most, most);
                const next = { x: spot.x + Math.cos(heading) * step, y: spot.y + Math.sin(heading) * step };
                if (!holds(tileAt(next), ((reach + step) / speed) * 1000)) break;
                [spot, reach] = [next, reach + step];
            }
            return { spot, reach };
        };
        const worthOf = (spot: Point, after: number) => {
            const tile = tileAt(spot);
            if (tile < 0) return 0;
            return around[tile].filter((near) => holds(near, after)).length - rivals.filter((rival) => apart(rival, spot) < 240).length * 9;
        };
        const runs = ways.map((way, index) => {
            const { spot, reach } = glide(way);
            return { way, reach, worth: reach * 0.06 + (reach > across ? worthOf(spot, 1500) : -50) + onward(way) * 7 + page.luck(`way ${thought} ${index}`) * 8 };
        });
        const best = runs.reduce((most, run) => (run.worth > most.worth ? run : most));
        const prey = rivals.find((rival) => apart(rival, page.at) < 110 && holds(tileAt(rival), 300) && !holds(tileAt({ x: rival.x * 2.4 - page.at.x * 1.4, y: rival.y * 2.4 - page.at.y * 1.4 }), 300));
        if (prey && page.luck(`shove ${Math.floor(page.now / 1500)}`) < 0.35) return { x: prey.x, y: prey.y, dash: true };
        if (best.reach > across) return at(best.way, best.reach);
        const landing = ways.filter((way) => onward(way) > 0.8 && holds(tileAt(at(way, leapReach)), 600)).reduce<{ way: Point; worth: number } | null>((most, way) => {
            const worth = worthOf(at(way, leapReach), 1000);
            return most && most.worth >= worth ? most : { way, worth };
        }, null);
        return landing ? { ...at(landing.way, leapReach), dash: page.luck(`leap ${thought}`) < 0.7 } : at(best.way, best.reach);
    },

    outs: (view) => Object.keys(view.out).map(Number),

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + revealFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => `${game.points[slot]} Outlasted`,

    award: (game) => ({
        title: "Ice Breaker",
        lines: ["Left nothing to stand on", "The lake remembers every step"],
        lowest: false,
        entries: game.slots.filter((slot) => game.opened[slot] > 0).map((slot) => ({ slot, value: game.opened[slot], text: countText(game.opened[slot], "Hole") })),
    }),
} satisfies MiniGame<ThinIceGame, ThinIceView>;

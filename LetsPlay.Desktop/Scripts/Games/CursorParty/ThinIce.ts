import type { Effect, Lags, Marks, MiniGame, MiniGameState, Pillar, Point } from "../Contract.ts";
import { between, seeded } from "../Random.ts";
import { bump, shoveStun } from "../Runner.ts";
import { disc, shape } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countFrom, countText, drawBetweenRounds, drawGlow, drawLayer, ease, fadeOutFor, revealFor, strokes, terrain } from "../Theme.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// Tile Open Rules: Crack Times In Ms From iceAt, Capacity
export interface Ice {
    iceAt: number;
    strength: number;
    cracks: { [tile: number]: number[] | undefined };
}

export interface ThinIceGame extends MiniGameState, Ice {
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    starts: { [slot: number]: Point };
    out: { [slot: number]: number | undefined };
    sank: { [slot: number]: Point | undefined };
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };

    // Last Cracked Tile Per Runner, And Since When Over Water
    stood: { [slot: number]: { tile: number; at: number } | undefined };
    wet: { [slot: number]: number | undefined };
    points: BySlot;
    opened: BySlot;
}

export interface ThinIceView extends Ice {
    endsAt: number;
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    starts: { [slot: number]: Point };
    out: { [slot: number]: number | undefined };
    sank: { [slot: number]: Point | undefined };
    points: BySlot;
}

export const rounds = 3;
export const roundFor = 30000;
export const speed = 420;

// Leap Carries 200 Px, Over Two Open Tiles Max
export const leap = { factor: 1.6, cooldown: 3000 };

// A Dash Shoves 250 Px, About Three Tiles
export const iceShove = 1000;

// A Plain Bump At This Share, 50 Px
export const nudge = 0.3;

// Tile Opens This Long After Last Crack, Standing Recracks It
export const breakFor = 800;

// One Crack A Tile Each This Often, Whoever Crosses It
export const crackPause = 400;

// The Ice Holds This Long After Go
export const holdFor = 1000;

// Over Water This Long Is Out, Edges Forgiven
export const graceFor = 80;

// How Far Back A Levelled Runner Is Judged At Most
const levelMost = 100;

// The Rim Gives Way First, The Middle Last
export const thawFrom = 18000;
export const thawTo = 28000;

// Result Shows, Then A Party Style Count, Holes Freeze Over
export const showFor = revealFor;
export const breakBetween = showFor + countFrom * 1000;
const frozenBy = 1500;

// Hexagons On A Lake 1600 By 820, Point Up
export const tileRadius = 46;
const across = tileRadius * Math.sqrt(3);
const down = tileRadius * 1.5;
export const middle: Point = { x: boardWidth / 2, y: boardHeight / 2 };
const lake = { across: 800, down: 410, power: 2.6 };

const spots = [...Array(13 * 23).keys()].map((index) => {
    const row = Math.floor(index / 23) - 6;
    return { x: middle.x + ((index % 23) - 11 + (row % 2 ? 0.5 : 0)) * across, y: middle.y + row * down };
});
const inLake = (spot: Point) => Math.abs((spot.x - middle.x) / lake.across) ** lake.power + Math.abs((spot.y - middle.y) / lake.down) ** lake.power <= 1;
export const tiles = spots.filter(inLake);

// Snow Banks On Hexagons Off The Ice Keep Runners In
export const banks: Pillar[] = spots.filter((spot) => !inLake(spot) && tiles.some((tile) => Math.hypot(tile.x - spot.x, tile.y - spot.y) < across + 1)).map((spot) => ({ ...spot, radius: 36 }));

// Tile Row And Column Lookup, For Instant Point Search
const tileOfSpot = spots.map((spot) => tiles.indexOf(spot));

// Tile Under A Point, -1 Off Ice, By Nearest Centre
export const tileAt = (point: Point): number => {
    const above = Math.floor((point.y - middle.y) / down);
    let found = -1;
    let nearest = Infinity;
    for (const row of [above, above + 1]) {
        const column = Math.round((point.x - middle.x) / across - (row % 2 ? 0.5 : 0));
        const index = (row + 6) * 23 + column + 11;
        if (Math.abs(row) > 6 || Math.abs(column) > 11) continue;
        const distance = Math.hypot(spots[index].x - point.x, spots[index].y - point.y);
        if (distance >= nearest) continue;
        nearest = distance;
        found = tileOfSpot[index];
    }
    return found;
};

// Self Crack Times In Ms From Go, Rim First, Uneven
const thawRandom = seeded(5);
export const thaw = tiles.map((tile) => {
    const out = Math.min(1, Math.hypot((tile.x - middle.x) / lake.across, (tile.y - middle.y) / lake.down));
    return Math.round(thawFrom + (thawTo - thawFrom) * Math.min(1, Math.max(0, 1 - out + between(thawRandom, -0.04, 0.04))));
});

// Tile Opens When Worn Through Or Thawed, Whichever First
export const openAt = (ice: Ice, tile: number): number => {
    const cracks = ice.cracks[tile];
    const worn = cracks && cracks.length >= ice.strength ? cracks[cracks.length - 1] : Infinity;
    return ice.iceAt + Math.min(worn, thaw[tile]) + breakFor;
};

// More Runners Mean More Cracks Held Per Tile
export const strengthOf = (count: number): number => (count <= 4 ? 2 : count <= 7 ? 3 : 4);

// Starts Evenly Round The Lake
export const startsOf = (slots: readonly number[]): { [slot: number]: Point } =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(middle.x + Math.cos(angle) * lake.across * 0.72), y: Math.round(middle.y + Math.sin(angle) * lake.down * 0.72) }];
        }),
    );

// Judging Delay: Slowest Friend's Lag Beyond Host's
const seenLate = (slots: readonly number[], lags: Lags): number => Math.min(levelMost, Math.max(0, ...slots.map((slot) => (lags[slot] ?? 0) - (lags[0] ?? 0))));

const endRound = (game: ThinIceGame, left: number[], now: number, effects: Effect[]) => {
    game.endedAt = now;
    game.winner = left.length === 1 ? left[0] : null;
    effects.push({ kind: "sound", name: "finish" });
    if (game.round === rounds) return;
    // The Next Count, Heard Together On Every Page
    const next = now + breakBetween;
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: next - count * 1000 });
    effects.push({ kind: "sound", name: "go", at: next });
};

const nextRound = (game: ThinIceGame, effects: Effect[]) => {
    Object.assign(game, { round: game.round + 1, goAt: game.endedAt! + breakBetween, endedAt: null, winner: null, out: {}, sank: {}, knocked: {}, stood: {}, wet: {} });
    // Back On Their Spots, Frozen Until Go
    for (const slot of game.slots) effects.push({ slot, kind: "snap", x: game.starts[slot].x, y: game.starts[slot].y });
    effects.push({ kind: "note", text: `Started Round ${game.round}` });
};

// Entering Cracks A Tile, As Does Every 0.8 S
const wear = (game: ThinIceGame, slot: number, tile: number, now: number) => {
    const stood = game.stood[slot];
    if (stood?.tile === tile && now - stood.at < breakFor) return;
    game.stood[slot] = { tile, at: now };
    const cracks = (game.cracks[tile] ??= []);
    const at = Math.round(now - game.iceAt);
    // Wavering On A Seam Never Breaks Both Tiles Together
    if (cracks.length >= game.strength || at - (cracks.at(-1) ?? -Infinity) < crackPause) return;
    cracks.push(at);
    if (cracks.length === game.strength) game.opened[slot] += 1;
};

const corners = [...Array(6).keys()].map((corner) => ({ x: Math.sin((corner * Math.PI) / 3), y: -Math.cos((corner * Math.PI) / 3) }));

const traceTile = (context: CanvasRenderingContext2D, tile: number, drop = 0) => {
    corners.forEach((corner, index) => {
        const x = tiles[tile].x + corner.x * tileRadius;
        const y = tiles[tile].y + corner.y * tileRadius + drop;
        if (index) context.lineTo(x, y);
        else context.moveTo(x, y);
    });
    context.closePath();
};

const fillTiles = (context: CanvasRenderingContext2D, list: readonly number[], colour: string, drop = 0) => {
    context.beginPath();
    for (const tile of list) traceTile(context, tile, drop);
    context.fillStyle = colour;
    context.fill();
    // Neighbours Meet Without A Seam
    context.strokeStyle = colour;
    context.lineWidth = strokes.hair;
    context.lineJoin = "round";
    context.stroke();
};

// Crack Pattern: A Hub And Six Crooked Rays To Rim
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

// Cracks Grow Out Of The Hub Over 0.25 S
const growFor = 250;
const shardsFor = 600;
const splashFor = 900;

const pine = (context: CanvasRenderingContext2D, x: number, y: number, size: number) => {
    disc(context, terrain.shadow, x + 3 * size, y, 17 * size, 5 * size);
    context.fillStyle = terrain.trunk;
    context.fillRect(x - 3 * size, y - 10 * size, 6 * size, 10 * size);
    for (const [top, half, base] of [
        [-38, 23, -5],
        [-54, 18, -23],
        [-68, 13, -41],
    ]) {
        shape(context, terrain.pine, [[x, y + top * size], [x + half * size, y + base * size], [x - half * size, y + base * size]]);
        // Snow Lies On The Lit Side
        shape(context, terrain.cap, [[x, y + top * size], [x - half * size, y + base * size], [x - half * 0.3 * size, y + (base - 6) * size]]);
    }
};

const snowman = (context: CanvasRenderingContext2D, x: number, y: number) => {
    disc(context, terrain.shadow, x + 4, y, 24, 7);
    disc(context, terrain.cap, x, y - 15, 19, 17);
    disc(context, terrain.cap, x, y - 40, 14);
    disc(context, terrain.cap, x, y - 59, 10);
    context.fillStyle = colours.danger;
    context.fillRect(x - 10, y - 52, 20, 5);
    context.fillRect(x + 4, y - 50, 5, 15);
    context.fillStyle = colours.chrome;
    context.fillRect(x - 12, y - 70, 24, 4);
    context.fillRect(x - 8, y - 83, 16, 14);
    for (const side of [-4, 4]) disc(context, colours.chrome, x + side, y - 61, 1.6);
    shape(context, terrain.lava, [[x, y - 59], [x + 10, y - 56], [x, y - 55]]);
};

// A Cabin, Its Windows Lit, Snow On The Roof
const cabin = (context: CanvasRenderingContext2D, x: number, y: number) => {
    disc(context, terrain.shadow, x + 6, y, 62, 13);
    context.fillStyle = terrain.timber;
    context.fillRect(x - 46, y - 42, 92, 42);
    context.fillStyle = terrain.shadow;
    for (let log = 0; log < 4; log++) context.fillRect(x - 46, y - 34 + log * 10, 92, 2);
    context.fillStyle = terrain.trunk;
    context.fillRect(x + 20, y - 92, 14, 34);
    shape(context, terrain.cap, [[x - 60, y - 36], [x - 30, y - 82], [x + 30, y - 82], [x + 60, y - 36]]);
    shape(context, terrain.capShade, [[x - 60, y - 36], [x - 55, y - 44], [x + 55, y - 44], [x + 60, y - 36]]);
    context.fillStyle = terrain.trunk;
    context.fillRect(x - 9, y - 28, 18, 28);
    for (const side of [-29, 29]) {
        drawGlow(context, x + side, y - 20, 34, colours.warning);
        context.fillStyle = colours.warning;
        context.fillRect(x + side - 8, y - 27, 16, 13);
    }
};

// A Lantern On A Post Over The Snow
const lantern = (context: CanvasRenderingContext2D, x: number, y: number) => {
    disc(context, terrain.shadow, x + 2, y, 9, 3);
    context.fillStyle = terrain.timber;
    context.fillRect(x - 2, y - 46, 4, 46);
    drawGlow(context, x, y - 50, 60, colours.warning);
    context.fillStyle = colours.warning;
    context.fillRect(x - 5, y - 57, 10, 13);
    shape(context, colours.chrome, [[x - 8, y - 56], [x, y - 64], [x + 8, y - 56]]);
};

const everyTile = [...tiles.keys()];

// Pale Blue, Its Glaze Under A Light Tint
const fillIce = (context: CanvasRenderingContext2D) => {
    for (const colour of [terrain.glaze, alpha(colours.accent, 0.3)]) {
        context.fillStyle = colour;
        context.fill();
    }
};

// Snow And The Whole Ice, Painted Once
const paintLake = (context: CanvasRenderingContext2D) => {
    const random = seeded(11);
    context.fillStyle = terrain.snow;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.globalAlpha = alphas.tint;
    for (let drift = 0; drift < 70; drift++) disc(context, random() < 0.5 ? terrain.powder : terrain.shade, random() * boardWidth, random() * boardHeight, between(random, 50, 150), between(random, 14, 34));
    context.globalAlpha = 1;
    context.save();
    context.beginPath();
    for (const tile of everyTile) traceTile(context, tile);
    fillIce(context);
    context.clip();
    // Cloudy Patches In The Ice
    for (let patch = 0; patch < 34; patch++) disc(context, alpha(random() < 0.6 ? colours.accent : terrain.water, 0.07), between(random, 160, 1760), between(random, 140, 940), between(random, 60, 210), between(random, 24, 70));
    // Scratches Old Skates Left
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
    // Faint Seams Show Where It Will Break
    context.strokeStyle = colours.line;
    context.beginPath();
    for (const tile of everyTile) traceTile(context, tile);
    context.stroke();
};

// Banks And Lake Surroundings, Painted Once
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
    for (const [x, y, size] of pines) pine(context, x, y, size);
    cabin(context, 1690, 170);
    snowman(context, 1790, 985);
    lantern(context, 300, 168);
    lantern(context, 1640, 960);
    lantern(context, 268, 958);
};

// Dark Water, Ice Cut Edge On Top, Slow Shimmer
const drawWater = (context: CanvasRenderingContext2D, open: readonly number[], now: number) => {
    if (!open.length) return;
    fillTiles(context, open, terrain.cascade);
    context.save();
    context.beginPath();
    for (const tile of open) traceTile(context, tile);
    context.clip();
    fillTiles(context, open, terrain.shallows, 5);
    fillTiles(context, open, terrain.water, 13);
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
};

// Six Shards Drift And Sink From A New Hole
const drawShards = (context: CanvasRenderingContext2D, tile: number, share: number) => {
    const base = context.globalAlpha;
    const { hub } = patterns[tile];
    const size = 1 - share * 0.55;
    context.globalAlpha = base * (1 - share) ** 1.5;
    context.beginPath();
    for (const [index, corner] of corners.entries()) {
        const next = corners[(index + 1) % corners.length];
        const points = [hub, ...[corner, next].map((each) => ({ x: tiles[tile].x + each.x * tileRadius, y: tiles[tile].y + each.y * tileRadius }))];
        const centre = { x: (points[0].x + points[1].x + points[2].x) / 3, y: (points[0].y + points[1].y + points[2].y) / 3 };
        const [moveX, moveY] = [(centre.x - hub.x) * share * 0.3, (centre.y - hub.y) * share * 0.3 + share * 6];
        points.forEach((point, order) => {
            const x = centre.x + (point.x - centre.x) * size + moveX;
            const y = centre.y + (point.y - centre.y) * size + moveY;
            if (order) context.lineTo(x, y);
            else context.moveTo(x, y);
        });
        context.closePath();
    }
    fillIce(context);
    context.globalAlpha = base;
};

// Cracks On Worn Tiles, Water And Shards On Open Ones
const drawIce = (context: CanvasRenderingContext2D, view: ThinIceView, now: number) => {
    // The Last Round's Holes Freeze Over As The Count Starts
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
        // Each Crack Darkens The Tile, Until It Goes
        context.globalAlpha = base * (0.14 * Math.min(cracks.length, view.strength - 1) + 0.5 * Math.max(0, going));
        context.fillStyle = terrain.water;
        context.beginPath();
        traceTile(context, tile);
        context.fill();
        const worn = going > 0 ? 1 : cracks.length / view.strength;
        lines.push({ tile, rays: Math.ceil(corners.length * worn), grown: ease((going > 0 ? going * breakFor : since) / growFor) });
    }
    context.globalAlpha = base;
    context.strokeStyle = alpha(terrain.cap, alphas.others);
    context.lineWidth = strokes.hair;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    for (const { tile, rays, grown } of lines) {
        const { hub, rays: all } = patterns[tile];
        for (const ray of all.slice(0, rays)) {
            context.moveTo(hub.x, hub.y);
            context.lineTo(hub.x + (ray.middle.x - hub.x) * grown, hub.y + (ray.middle.y - hub.y) * grown);
            context.lineTo(hub.x + (ray.end.x - hub.x) * grown, hub.y + (ray.end.y - hub.y) * grown);
        }
    }
    context.stroke();
    drawWater(context, open, now);
    for (const tile of open) {
        const share = (now - openAt(view, tile)) / shardsFor;
        if (share < 1) drawShards(context, tile, share);
    }
    context.globalAlpha = 1;
};

// Rings Spread And Drops Fly Where A Runner Went Through
const drawSplash = (context: CanvasRenderingContext2D, spot: Point, age: number) => {
    if (age < 0 || age >= splashFor) return;
    const share = age / splashFor;
    context.globalAlpha = 1 - share;
    context.strokeStyle = terrain.cap;
    context.lineWidth = strokes.thin;
    for (const late of [0, 0.25]) {
        if (share <= late) continue;
        context.beginPath();
        context.ellipse(spot.x, spot.y, 16 + ease(share - late) * 60, 10 + ease(share - late) * 36, 0, 0, Math.PI * 2);
        context.stroke();
    }
    for (let drop = 0; drop < 8; drop++) {
        const angle = (drop * Math.PI * 2) / 8 + 0.3;
        const reach = 20 + (34 + (drop % 3) * 14) * ease(share);
        disc(context, terrain.cap, spot.x + Math.cos(angle) * reach, spot.y + Math.sin(angle) * reach * 0.6 - Math.sin(share * Math.PI) * (34 + (drop % 2) * 14), 5 * (1 - share));
    }
    context.globalAlpha = 1;
};

// Bot Rethinks Every 0.35 S, Slightly Wrong, Trusts Ice Ahead
const thinkEvery = 350;
const trustFor = 160;
const leapReach = 200;
const around = tiles.map((tile) => everyTile.filter((other) => Math.hypot(tiles[other].x - tile.x, tiles[other].y - tile.y) < across * 3.1));
const ways = [...Array(16).keys()].map((way) => ({ x: Math.cos((way * Math.PI) / 8), y: Math.sin((way * Math.PI) / 8) }));

export default {
    id: "thinIce",
    title: "Thin Ice",
    rule: "Keep skating, the ice breaks behind you, right click leaps",
    blurb: "Keep skating, the ice gives way",
    track: "chase",
    mouse: "run",
    level: true,

    start: (slots, random, goAt) => ({
        slots,
        round: 1,
        goAt,
        endedAt: null,
        winner: null,
        starts: startsOf(slots),
        iceAt: goAt,
        strength: strengthOf(slots.length),
        cracks: {},
        out: {},
        sank: {},
        knocked: {},
        pauses: {},
        stood: {},
        wet: {},
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        opened: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            // The Next Round's Count Starts After The Result
            if (game.round < rounds && now >= game.endedAt + showFor) nextRound(game, effects);
            return;
        }
        // Fresh Ice Once Every Page Saw Holes Freeze
        if (game.iceAt !== game.goAt && now >= game.goAt - frozenBy) Object.assign(game, { iceAt: game.goAt, cracks: {} });
        if (now < game.goAt) return;
        // Away Players Are Out At Once, Outlasting Them Earns Nothing
        for (const slot of game.slots) if (game.away?.has(slot)) game.out[slot] ??= Math.round(now);
        const skating = game.slots.filter((slot) => game.out[slot] === undefined && positions[slot]);
        // Dash Shoves, A Plain Touch Only Nudges On Thin Ice
        const bumps: Effect[] = [];
        for (const { victim } of bump(skating, positions, game.pauses, now, bumps, iceShove)) game.knocked[victim] = now + shoveStun;
        for (const effect of bumps) effects.push(effect.kind === "push" && Math.hypot(effect.x, effect.y) < iceShove - 1 ? { ...effect, x: effect.x * nudge, y: effect.y * nudge } : effect);
        // Runners And Ice Judged As Old As Slowest Friend's
        const seenAt = now - seenLate(skating, lags);
        const sunk = skating.filter((slot) => {
            const position = positions[slot]!;
            const tile = tileAt(position);
            // A Leap Is In The Air, Touching Nothing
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
        // Everyone Still Up Outlasted Each Rival Who Sank
        const left = game.slots.filter((slot) => game.out[slot] === undefined);
        for (const slot of left) game.points[slot] += sunk.length;
        if (left.length <= 1 || now >= game.goAt + roundFor) endRound(game, left, now, effects);
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? breakBetween : showFor) : now < game.goAt ? game.goAt : game.goAt + roundFor,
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

    // Ghosts Once Sunk, Stars While Knocked By A Dash
    marks: (game, now) => {
        const marks: Marks = {};
        for (const slot of game.slots) {
            if (game.out[slot] !== undefined) marks[slot] = { ghost: true };
            else if (now < (game.knocked[slot] ?? 0)) marks[slot] = { knocked: true };
        }
        return marks;
    },

    // Still Before Go And Once The Round Ends
    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], speed, walls: banks, dash: leap, frozen: now < view.goAt || view.endedAt !== null }),

    draw: (context, view, page) => {
        drawLayer(context, "thinIce", "lake", paintLake);
        drawIce(context, view, page.now);
        drawLayer(context, "thinIceBanks", "banks", paintBanks);
        for (const [key, spot] of Object.entries(view.sank)) if (spot) drawSplash(context, spot, page.now - (view.out[Number(key)] ?? 0));
        drawBetweenRounds(context, view, page, rounds);
    },

    // Toward The Longest Run Of Ice, Leaping When Cornered
    bot: (view, page) => {
        if (page.now < view.goAt || view.endedAt !== null || view.out[page.slot] !== undefined) return null;
        const thought = Math.floor(page.now / thinkEvery + page.luck("beat"));
        const holds = (tile: number, after: number) => tile >= 0 && openAt(view, tile) > page.now + after + trustFor;
        const at = (way: Point, distance: number) => ({ x: page.at.x + way.x * distance, y: page.at.y + way.y * distance });
        const rivals = Object.entries(page.positions).flatMap(([key, spot]) => (spot && Number(key) !== page.slot && view.out[Number(key)] === undefined ? [spot] : []));
        // It Likes To Glide On The Way It Goes
        const from = page.positions[page.slot]?.from ?? page.at;
        const pace = Math.hypot(page.at.x - from.x, page.at.y - from.y) || 1;
        const onward = (way: Point) => (way.x * (page.at.x - from.x) + way.y * (page.at.y - from.y)) / pace;
        // The Ice Left Round A Spot, Less Where Rivals Are
        const worthOf = (spot: Point, after: number) => {
            const tile = tileAt(spot);
            if (tile < 0) return 0;
            return around[tile].filter((near) => holds(near, after)).length - rivals.filter((rival) => Math.hypot(rival.x - spot.x, rival.y - spot.y) < 240).length * 9;
        };
        const runs = ways.map((way, index) => {
            let reach = 0;
            while (reach < 360 && holds(tileAt(at(way, reach + across / 2)), ((reach + across / 2) / speed) * 1000)) reach += across / 2;
            // A Way Blocked At Once Is No Way
            return { way, reach, worth: reach * 0.06 + (reach > across ? worthOf(at(way, reach), 1500) : -50) + onward(way) * 7 + page.luck(`way ${thought} ${index}`) * 8 };
        });
        const best = runs.reduce((most, run) => (run.worth > most.worth ? run : most));
        // A Rival Close By With Water Behind
        const prey = rivals.find((rival) => Math.hypot(rival.x - page.at.x, rival.y - page.at.y) < 110 && holds(tileAt(rival), 300) && !holds(tileAt({ x: rival.x * 2.4 - page.at.x * 1.4, y: rival.y * 2.4 - page.at.y * 1.4 }), 300));
        if (prey && page.luck(`shove ${Math.floor(page.now / 1500)}`) < 0.35) return { x: prey.x, y: prey.y, dash: true };
        if (best.reach > across) return at(best.way, best.reach);
        // Cornered: Over The Water To Where The Most Ice Is
        const landing = ways.filter((way) => holds(tileAt(at(way, leapReach)), 600)).reduce<{ way: Point; worth: number } | null>((most, way) => {
            const worth = worthOf(at(way, leapReach), 1000);
            return most && most.worth >= worth ? most : { way, worth };
        }, null);
        return landing ? { ...at(landing.way, leapReach), dash: page.luck(`leap ${thought}`) < 0.7 } : at(best.way, best.reach);
    },

    outs: (view) => Object.keys(view.out).map(Number),

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + showFor,

    // Ranked By Rivals Outlasted Over The Three Rounds
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => `${game.points[slot]} Outlasted`,

    award: (game) => ({
        title: "Ice Breaker",
        lines: ["Left nothing to stand on", "The lake remembers every step"],
        lowest: false,
        entries: game.slots.filter((slot) => game.opened[slot] > 0).map((slot) => ({ slot, value: game.opened[slot], text: countText(game.opened[slot], "Hole") })),
    }),
} satisfies MiniGame<ThinIceGame, ThinIceView>;

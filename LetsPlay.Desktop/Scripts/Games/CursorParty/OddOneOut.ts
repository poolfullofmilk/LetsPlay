import type { Control, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { drawMarkers, drawShape } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { beam, block, disc, line, shadow, shape, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawFinds, drawGlow, drawLayer, drawProgressRing, drawRound, ease, fadeFor, gap, hudHeight, pointerSize, revealFor, shownFor, strokes, tagHeight, terrain } from "../Theme.ts";

export type OddKind = "shape" | "shade" | "turn";

export interface Look {
    shape: Shape;
    alpha: number;

    // Degrees, Clockwise
    turn: number;
}

// One Round's Shapes And When They Can Be Clicked
export interface Field {
    round: number;
    kind: OddKind;
    at: number;
    until: number;
    colour: string;
    look: Look;
    oddLook: Look;
    spots: Point[];
    odd: number;
}

// A Right Click Waiting Until Its Place Is Sure
interface Claim {
    slot: number;
    seen: number;
}

export interface Find {
    slot: number;
    points: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface OddOneOutGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    field: Field | null;

    // Who Clicked The Odd One This Round, Placed Or Not
    found: number[];
    claims: Claim[];
    finds: Find[];
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: SomeSlots;
    lockedUntil: SomeSlots;
}

export interface OddOneOutView {
    endsAt: null;
    round: number;
    field: Field | null;
    found: number[];
    finds: Find[];
    endedAt: number | null;
    points: BySlot;
    locks: SomeSlots;
}

// Each Round, How The Odd One Differs And How Much
export const plan: { kind: OddKind; by: number }[] = [
    { kind: "shape", by: 0 },
    { kind: "shape", by: 0 },
    { kind: "shape", by: 0 },
    { kind: "shade", by: 0.3 },
    { kind: "shade", by: 0.22 },
    { kind: "shade", by: 0.15 },
    { kind: "turn", by: 30 },
    { kind: "turn", by: 20 },
];

export const rounds = plan.length;
export const fewest = 16;
export const most = 36;
export const roundFor = 8000;
export { revealFor };
export const lockFor = 1000;
export const placePoints = [3, 2, 1];

// Fields Announced Ahead, So Pages Show Them With The Host
export const lead = 150;
export const claimWindow = 150;

// The First Field Waits Until The Go Has Gone
export const firstAfter = 600;

// A 9 By 4 Grid, One Nudged Shape A Cell
export const columns = 9;
export const rows = 4;
export const cellWidth = 192;
export const cellHeight = 208;
export const fieldLeft = (boardWidth - columns * cellWidth) / 2;
export const fieldTop = 184;
export const nudge = 28;
export const shapeSize = 40;
export const reach = 64;
const shadeAlpha = 0.7;
const ringRadius = shapeSize + 24;
const pointer: Control = { mode: "point" };
const shapes: Shape[] = ["circle", "square", "triangle", "diamond", "star", "hexagon", "plus", "ring"];

// Round Shapes Look The Same At Any Turn
const turnable: Shape[] = ["square", "triangle", "diamond", "star", "hexagon", "plus"];
const fieldColours = [colours.accent, colours.good, colours.warning, colours.text];

// Built Fair: Shapes Never Overlap, The Odd One Plainly Differs
export const fieldOf = (random: Random, round: number, at: number): Field => {
    const { kind, by } = plan[round - 1];
    const shape = pick(random, kind === "turn" ? turnable : shapes);
    const look = { shape, alpha: kind === "shade" ? shadeAlpha : 1, turn: kind === "turn" ? whole(random, 0, 359) : 0 };
    const away = random() < 0.5 ? -by : by;
    const oddLook =
        kind === "shape" ? { ...look, shape: pick(random, shapes.filter((other) => other !== shape)) } : kind === "shade" ? { ...look, alpha: Math.round((look.alpha + away) * 100) / 100 } : { ...look, turn: look.turn + away };
    const count = Math.round(fewest + ((most - fewest) * (round - 1)) / (rounds - 1));
    const spots = shuffle(random, [...Array(columns * rows).keys()])
        .slice(0, count)
        .map((cell) => ({
            x: Math.round(fieldLeft + ((cell % columns) + 0.5) * cellWidth + between(random, -nudge, nudge)),
            y: Math.round(fieldTop + (Math.floor(cell / columns) + 0.5) * cellHeight + between(random, -nudge, nudge)),
        }));
    return { round, kind, at, until: at + roundFor, colour: pick(random, fieldColours), look, oddLook, spots, odd: whole(random, 0, count - 1) };
};

// Made 150 Ms Before The Field Shows
const startRound = (game: OddOneOutGame, effects: Effect[]) => {
    game.round += 1;
    game.field = fieldOf(game.random, game.round, game.nextAt);
    game.found = [];
    game.claims = [];
    game.finds = [];
    game.endedAt = null;
    const kind = game.field.kind;
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${game.field.spots.length} Shapes, Odd By ${kind[0].toUpperCase()}${kind.slice(1)}` });
};

// Earliest First, Each Place Final Once Nothing Earlier Can Arrive
const judge = (game: OddOneOutGame, field: Field, now: number) => {
    game.claims.sort((first, second) => first.seen - second.seen);
    while (game.claims.length && now >= game.claims[0].seen + claimWindow) {
        const { slot, seen } = game.claims.shift()!;
        if (game.finds.length >= placePoints.length) continue;
        const points = placePoints[game.finds.length];
        const time = Math.round(seen - field.at);
        game.finds.push({ slot, points });
        game.points[slot] += points;
        game.fastest[slot] = Math.min(game.fastest[slot] ?? time, time);
    }
};

// Inside Every Bubble, Exactly As Dark As The Plain Surface
const still = "#1b2c36";
const bed = 968;

const coral = (context: Paint, colour: string, x: number, y: number, size: number, lean: number) => {
    const branch = (fromX: number, fromY: number, turn: number, length: number, width: number) => {
        const [toX, toY] = [fromX + Math.cos(turn) * length, fromY + Math.sin(turn) * length];
        line(context, colour, width, [
            [fromX, fromY],
            [toX, toY],
        ]);
        if (width < 5 * size) return;
        for (const side of [-0.55, 0.5]) branch(toX, toY, turn + side, length * 0.74, width * 0.72);
    };
    shadow(context, x, y, 34 * size);
    branch(x, y, -Math.PI / 2 + lean, 34 * size, 13 * size);
};

const rockPile = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 80 * size);
    for (const [along, up, wide, high] of [
        [-40, 18, 42, 30],
        [36, 22, 50, 36],
        [0, 52, 44, 36],
    ]) {
        disc(context, terrain.crag, x + along * size, y - up * size, wide * size, high * size);
        disc(context, terrain.rock, x + (along - 8) * size, y - (up + 10) * size, wide * 0.66 * size, high * 0.5 * size);
        disc(context, terrain.moss, x + (along - 12) * size, y - (up + high * 0.62) * size, wide * 0.4 * size, 6 * size);
    }
};

// A Sunken Castle, Its Windows Faintly Lit
const castle = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 92);
    for (const [along, wide, high] of [
        [-58, 40, 118],
        [18, 44, 150],
        [-22, 48, 82],
    ]) {
        block(context, terrain.slab, x + along, y - high, wide, high, 2);
        block(context, terrain.shadow, x + along + wide * 0.6, y - high, wide * 0.4, high, 0);
        for (let tooth = 0; tooth < 3; tooth++) block(context, terrain.slab, x + along + (tooth * (wide - 8)) / 2 - 1, y - high - 9, 10, 11, 1);
        block(context, alpha(colours.warning, alphas.soft), x + along + wide / 2 - 5, y - high + 24, 10, 16, 5);
    }
    block(context, terrain.timber, x - 8, y - 36, 24, 36, 12);
};

// The Tank: Sand, Corals And A Castle Along The Foot
const paintTank = (context: Paint) => {
    const random = seeded(83);
    wash(context, ["#2f6076", "#22495c", "#183340", "#132833"], 0, 0, boardWidth, boardHeight);
    for (const [x, reach] of [
        [420, 520],
        [1180, 620],
        [1760, 420],
    ]) drawGlow(context, x, -60, reach, terrain.cascade);
    for (let far = 0; far < 9; far++) disc(context, alpha("#132833", 0.5), far * 240 + between(random, -60, 60), bed + 10, between(random, 130, 220), between(random, 90, 230));

    // A Wreck Far Off In The Murk
    context.save();
    context.translate(1130, 930);
    context.rotate(-0.14);
    shape(context, "#1a3541", [[-250, -90], [-214, -84], [-196, -54], [150, -58], [226, -112], [196, 60], [-210, 60]]);
    for (const [mast, high] of [[-110, 250], [46, 310]]) {
        line(context, "#1a3541", 13, [[mast, -50], [mast + 8, -high]]);
        line(context, "#1a3541", 7, [[mast - 62, -high * 0.72], [mast + 76, -high * 0.76]]);
    }
    shape(context, alpha("#1a3541", 0.7), [[-50, -230], [108, -236], [84, -150], [40, -176], [-6, -132]]);
    for (const port of [-130, -60, 10, 80]) disc(context, "#12262f", port, -18, 13);
    context.restore();

    // Sand In Two Banks, Ripples And Pebbles On Them
    for (const [lift, colour] of [
        [26, "#4d4a3c"],
        [0, "#5d573f"],
    ] as const) {
        context.fillStyle = colour;
        context.beginPath();
        context.moveTo(0, boardHeight);
        for (let x = 0; x <= boardWidth; x += 40) context.lineTo(x, bed - lift + Math.sin(x / 190 + lift) * 14 + Math.sin(x / 83) * 6);
        context.lineTo(boardWidth, boardHeight);
        context.fill();
    }
    for (let grain = 0; grain < 260; grain++) disc(context, alpha(random() < 0.5 ? terrain.sail : colours.chrome, 0.16), random() * boardWidth, between(random, bed + 14, boardHeight), between(random, 1, 4));
    for (let ripple = 0; ripple < 46; ripple++) {
        const [x, y, half] = [random() * boardWidth, between(random, bed + 18, boardHeight - 6), between(random, 20, 50)];
        line(context, terrain.deep, strokes.thin, [
            [x - half, y],
            [x, y - 7],
            [x + half, y],
        ]);
    }
    rockPile(context, 92, 1000, 1.2);
    rockPile(context, 1850, 996, 1.3);
    rockPile(context, 720, 1034, 0.6);
    castle(context, 1660, 1012);
    for (const [colour, x, y, size, lean] of [
        [terrain.tile, 214, 1010, 1, 0.1],
        [terrain.bloom, 300, 1026, 0.7, -0.2],
        [terrain.gold, 1500, 1026, 0.8, 0.15],
        [terrain.tile, 1776, 1030, 0.7, -0.1],
        [terrain.bloom, 1130, 1034, 0.6, 0.1],
        [terrain.lava, 480, 1036, 0.6, 0.2],
    ] as const) coral(context, colour, x, y, size, lean);
    // An Anchor, Starfish And Shells Lie In The Sand
    context.strokeStyle = terrain.crag;
    context.lineWidth = 11;
    context.lineCap = "round";
    context.beginPath();
    context.arc(606, 972, 46, 0.35, Math.PI - 0.1);
    context.moveTo(596, 1014);
    context.lineTo(626, 900);
    context.moveTo(592, 916);
    context.lineTo(652, 932);
    context.stroke();
    for (const [x, y, size, colour, tilt] of [[404, 1052, 17, terrain.lava, 0.3], [1010, 1058, 14, terrain.bloom, 0.9], [1392, 1052, 16, terrain.gold, 0.1]] as const) for (let arm = 0; arm < 5; arm++) line(context, colour, size * 0.5, [[x, y], [x + Math.cos(tilt + (arm * Math.PI * 2) / 5) * size, y + Math.sin(tilt + (arm * Math.PI * 2) / 5) * size * 0.7]]);
    for (const [x, y] of [[540, 1060], [1240, 1064], [1590, 1062]]) {
        shape(context, terrain.plaster, [[x - 13, y - 7], [x - 7, y - 15], [x, y - 17], [x + 7, y - 15], [x + 13, y - 7], [x, y + 3]]);
        for (const rib of [-6, 0, 6]) line(context, terrain.shadow, 2, [[x, y + 2], [x + rib, y - 14]]);
    }
    // An Old Chest, A Little Gold In It
    shadow(context, 900, 1036, 44);
    block(context, terrain.trunk, 864, 1004, 72, 32, 4);
    disc(context, terrain.gold, 900, 1004, 30, 8);
    block(context, terrain.timber, 862, 982, 76, 16, 8);
    vignette(context, 0.36);
    context.fillStyle = alpha(colours.chrome, 0.16);
    context.fillRect(0, 0, boardWidth, boardHeight);
};

const weeds = [34, 70, 128, 176, 1448, 1560, 1786, 1832, 1890].map((x, index) => ({ x, high: 190 + ((index * 97) % 210), wide: 12 + (index % 3) * 3 }));

// Rays Sway, Weeds Wave, Dim Fish Pass, Bubbles Climb
const drawWater = (context: Paint, now: number) => {
    for (let ray = 0; ray < 4; ray++) {
        const x = 260 + ray * 440 + Math.sin(now / 5200 + ray * 1.7) * 90;
        beam(context, terrain.cap, 0.09 + 0.03 * Math.sin(now / 2900 + ray * 2), [x, -40], [x - 190 + ray * 60, 980], 60, 260);
    }
    context.fillStyle = alpha("#10222b", 0.7);
    context.beginPath();
    for (let fish = 0; fish < 13; fish++) {
        const ahead = fish < 7 ? 1 : -1;
        const along = (now / (34 + (fish % 2) * 2) + fish * 46 + (fish < 7 ? 0 : 1100)) % (boardWidth + 700);
        const x = ahead > 0 ? along - 350 : boardWidth + 350 - along;
        const y = (fish < 7 ? 330 : 760) + Math.sin(fish * 2.3) * 46 + Math.sin(now / 900 + fish) * 8;
        context.moveTo(x + 17, y);
        context.ellipse(x, y, 17, 7, 0, 0, Math.PI * 2);
        context.moveTo(x - ahead * 13, y);
        context.lineTo(x - ahead * 27, y - 8);
        context.lineTo(x - ahead * 27, y + 8);
    }
    context.fill();
    for (const weed of weeds) {
        const sway = (share: number) => Math.sin(now / 1300 + weed.x + share * 2.4) * 34 * share;
        const spine = [0, 0.25, 0.5, 0.75, 1].map((share) => [weed.x + sway(share), 1030 - weed.high * share] as const);
        line(context, terrain.pine, weed.wide, spine);
        line(context, alpha(terrain.frond, alphas.soft), weed.wide * 0.35, spine);
    }
    context.strokeStyle = alpha(terrain.cap, alphas.faded);
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (let bubble = 0; bubble < 30; bubble++) {
        const rise = (now / (9000 + (bubble % 4) * 1700) + bubble * 0.37) % 1;
        const x = [60, 700, 900, 1330, 1860][bubble % 5] + Math.sin(rise * 14 + bubble) * 12;
        const size = 2.5 + (bubble % 3) * 1.5;
        context.moveTo(x + size, 1010 - rise * 960);
        context.arc(x, 1010 - rise * 960, size, 0, Math.PI * 2);
    }
    context.stroke();
};

// Bubbles Over Exactly What A Click Reaches, Every One Alike
const drawBubbles = (context: Paint, spots: readonly Point[]) => {
    const ring = (radius: number, lift = 0) => {
        context.beginPath();
        for (const { x, y } of spots) {
            context.moveTo(x + radius, y + lift);
            context.arc(x, y + lift, radius, 0, Math.PI * 2);
        }
    };
    ring(reach + 2, 8);
    context.fillStyle = alpha(colours.chrome, alphas.tint);
    context.fill();
    ring(reach);
    context.fillStyle = still;
    context.fill();
    for (const [width, strength] of [
        [12, 0.09],
        [7, 0.12],
        [strokes.thin, 0.42],
    ]) {
        ring(reach - width / 2);
        context.lineWidth = width;
        context.strokeStyle = alpha(terrain.cap, strength);
        context.stroke();
    }
    // A Gleam On Each Rim, In The Same Place
    context.strokeStyle = alpha("#ffffff", 0.7);
    context.lineWidth = 4.5;
    context.lineCap = "round";
    context.beginPath();
    for (const { x, y } of spots) {
        context.moveTo(x + Math.cos(-2.7) * (reach - 6), y + Math.sin(-2.7) * (reach - 6));
        context.arc(x, y, reach - 6, -2.7, -2.05);
        context.moveTo(x + Math.cos(-1.85) * (reach - 6), y + Math.sin(-1.85) * (reach - 6));
        context.arc(x, y, reach - 6, -1.85, -1.78);
    }
    context.stroke();
    context.strokeStyle = alpha("#ffffff", 0.2);
    context.beginPath();
    for (const { x, y } of spots) {
        context.moveTo(x + Math.cos(0.35) * (reach - 6), y + Math.sin(0.35) * (reach - 6));
        context.arc(x, y, reach - 6, 0.35, 1.2);
    }
    context.stroke();
};

const drawField = (context: Paint, view: OddOneOutView, field: Field, now: number, you: number | undefined) => {
    // Fades In As It Shows, Out Before The Next
    const fade = Math.min(ease((now - field.at) / fadeFor), view.endedAt === null ? 1 : ease((view.endedAt + revealFor - lead - now) / fadeFor));
    if (fade <= 0) return;
    const settled = view.endedAt === null ? 0 : ease((now - view.endedAt) / fadeFor);
    context.globalAlpha = fade;
    drawBubbles(context, field.spots);
    field.spots.forEach((spot, index) => {
        const look = index === field.odd ? field.oddLook : field.look;
        context.save();
        context.translate(spot.x, spot.y);
        context.rotate((look.turn * Math.PI) / 180);
        // The Reveal Fades Every Shape But The Odd One
        drawShape(context, look.shape, 0, 0, shapeSize, field.colour, look.alpha * (index === field.odd ? 1 : 1 - (1 - alphas.faded) * settled));
        context.restore();
    });
    const odd = field.spots[field.odd];
    const mine = you !== undefined && view.found.includes(you);
    // Your Find Rings Green At Once, Everyone's At The Reveal, Clear Of Corners Reaching Past shapeSize
    const found = ease(shownFor("oddOneOut", mine ? field.round : null, now) / fadeFor);
    context.globalAlpha = fade * (mine ? found : settled);
    context.beginPath();
    context.arc(odd.x, odd.y, ringRadius, 0, Math.PI * 2);
    context.lineWidth = strokes.ring;
    context.strokeStyle = mine ? colours.good : colours.accent;
    context.stroke();
    // Who Found It In Order, Under The Ring, Above It When Below Would Reach The Pills
    context.globalAlpha = fade * settled;
    const below = odd.y + ringRadius + gap;
    if (settled > 0)
        drawFinds(
            context,
            view.finds.map((find) => ({ slot: find.slot, text: `+${find.points}` })),
            odd.x,
            below + tagHeight > boardHeight - hudHeight ? odd.y - ringRadius - gap - tagHeight : below,
        );
    context.globalAlpha = 1;
};

export default {
    id: "oddOneOut",
    title: "Odd One Out",
    rule: "Click the shape that differs, the first three score",
    blurb: "Spot the shape that differs",
    track: "think",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        round: 0,
        field: null,
        found: [],
        claims: [],
        finds: [],
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        fastest: {},
        lockedUntil: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const field = game.field;
        if (!field || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        judge(game, field, now);
        // After 3 Finds, Everyone Present Finding It, Or 8 S
        const everyone = game.slots.every((slot) => game.away?.has(slot) || game.finds.some((find) => find.slot === slot));
        if (game.finds.length < placePoints.length && !everyone && now < field.until + claimWindow) return;
        game.endedAt = Math.round(now);
        game.nextAt = game.endedAt + revealFor;
    },

    click: (game, slot, message, now, effects) => {
        const field = game.field;
        if (!field || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.found.includes(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        if (seen < field.at || seen >= field.until || seen < (game.lockedUntil[slot] ?? -Infinity)) return;
        const index = field.spots.findIndex((other) => Math.hypot(message.x - other.x, message.y - other.y) < reach);
        if (index < 0) return;
        if (index === field.odd) {
            game.found.push(slot);
            game.claims.push({ slot, seen });
            effects.push({ kind: "sound", name: "hit", slot });
            return;
        }
        // A Wrong Shape Locks Clicks For 1 S
        game.lockedUntil[slot] = Math.round(seen + lockFor);
        effects.push({ kind: "sound", name: "miss", slot });
    },

    // Each Field Shows Only From Its Announcement, 150 Ms Ahead
    view: (game) => ({
        endsAt: null,
        round: game.round,
        field: game.field,
        found: game.found,
        finds: game.finds,
        endedAt: game.endedAt,
        points: game.points,
        locks: game.lockedUntil,
    }),

    // Nobody Follows A Rival To The Answer
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Spots Odd One After A Pause, Slower When Subtle, Errs
    bot: (view, page) => {
        const field = view.field;
        if (!field || view.endedAt !== null || view.found.includes(page.slot) || page.now < field.at) return null;
        // A Wrong Click Starts Another Try After Its Lock
        const lock = view.locks[page.slot] ?? 0;
        const key = `${field.round} ${lock}`;
        const subtle = field.kind === "shape" ? 1 : 1.5;
        if (page.now < Math.max(field.at, lock) + (1200 + page.luck(`late ${key}`) * 3200) * subtle) return null;
        const index = page.luck(`sees ${key}`) < 0.8 / subtle + 0.1 ? field.odd : Math.floor(page.luck(`other ${key}`) * field.spots.length);
        const spot = field.spots[index];
        return { x: spot.x + (page.luck(`x ${key}`) - 0.5) * 40, y: spot.y + (page.luck(`y ${key}`) - 0.5) * 40, click: true };
    },

    draw: (context, view, page) => {
        drawLayer(context, "oddOneOut", "tank", paintTank);
        drawWater(context, page.now);
        drawRound(context, Math.max(view.round, 1), rounds);
        const you = page.you;
        if (view.field) drawField(context, view, view.field, page.now, you);
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you === undefined || !spot) return;
        // Every Pointer Hidden, Yours Drawn Here, Faded While Locked
        const left = (view.locks[you] ?? 0) - page.now;
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize, alpha: left > 0 ? alphas.faded : 1 }]);
        if (left > 0) drawProgressRing(context, spot.x, spot.y, pointerSize, 1 - left / lockFor, colours.textFaint);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Eagle Eye",
        lines: ["Spotted it at once", "Nothing hides from them"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: `${fastest}ms` }];
        }),
    }),
} satisfies MiniGame<OddOneOutGame, OddOneOutView>;

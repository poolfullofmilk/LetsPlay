import type { Control, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, seeded, shuffle } from "../Random.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { block, cloud, disc, fadeDown, line, moon, mountain, pool, shadow, shape, stars, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawFinds, drawGlow, drawLayer, drawPop, drawRound, drawText, ease, fadeFor, gap, pointerSize, pressFor, ringGap, shownFor, sizes, strokes, tagHeight, terrain } from "../Theme.ts";

// One Round's Pads, Worth 1 Up To Their Count
export interface Prizes {
    round: number;
    at: number;
    until: number;
    values: number[];
}

interface Pick {
    slot: number;
    pad: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface LoneWolfGame extends MiniGameState {
    random: Random;
    pads: number;
    round: number;
    prizes: Prizes | null;
    picks: Pick[];
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    alone: BySlot;
}

export interface LoneWolfView {
    endsAt: null;
    round: number;
    prizes: Prizes | null;

    // Who Picked, In Order; Which Pad Only From The Reveal
    picked: number[];
    picks: BySlot | null;
    endedAt: number | null;
    points: BySlot;
}

// Only Your Own Pad, Before Anyone Else Sees It
export interface LoneWolfSecret {
    pick: number | null;
}

export const rounds = 8;
export const pickFor = 5000;
export const showFor = 2000;
export const lastFactor = 2;

// Rounds Announced Ahead, So Pages Show Them With The Host
export const lead = 150;
export const grace = 150;

// The First Round Waits Until The Go Has Gone
export const firstAfter = 600;

// Pads In A Centred Row, Midway Down The Board
export const padRadius = 90;
export const padSpacing = 240;
export const rowY = 560;
export const reach = 16;
const doubleY = rowY - padRadius - 64;
const pointer: Control = { mode: "point" };

// 3 Pads For 2 Or 3 Players, Up To 7
export const padCountOf = (players: number): number => (players <= 3 ? 3 : players <= 5 ? 4 : players === 6 ? 5 : players <= 8 ? 6 : 7);

export const padX = (pads: number, pad: number): number => boardWidth / 2 + (pad - (pads - 1) / 2) * padSpacing;

export const padAt = (pads: number, spot: Point): number => [...Array(pads).keys()].find((pad) => Math.hypot(spot.x - padX(pads, pad), spot.y - rowY) <= padRadius + reach) ?? -1;

// Values Drawn Afresh Each Round, Doubled In The Last
export const prizesOf = (random: Random, round: number, pads: number, at: number): Prizes => ({
    round,
    at,
    until: at + pickFor,
    values: shuffle(
        random,
        [...Array(pads).keys()].map((index) => index + 1),
    ).map((value) => (round === rounds ? value * lastFactor : value)),
});

// Made 150 Ms Before The Pads Show
const startRound = (game: LoneWolfGame, effects: Effect[]) => {
    game.round += 1;
    game.prizes = prizesOf(game.random, game.round, game.pads, game.nextAt);
    game.picks = [];
    game.endedAt = null;
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${game.pads} Pads` });
};

// A Lone Pick Pays Its Value, A Shared Pad Nobody
const settle = (game: LoneWolfGame, prizes: Prizes, now: number, effects: Effect[]) => {
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + showFor;
    let alone = 0;
    for (const pick of game.picks) {
        if (game.picks.filter((other) => other.pad === pick.pad).length > 1) {
            effects.push({ kind: "sound", name: "miss", slot: pick.slot });
            continue;
        }
        alone += 1;
        game.points[pick.slot] = (game.points[pick.slot] ?? 0) + prizes.values[pick.pad];
        game.alone[pick.slot] = (game.alone[pick.slot] ?? 0) + 1;
        effects.push({ kind: "sound", name: "coin", slot: pick.slot });
    }
    effects.push({ kind: "note", text: `Settled Round ${prizes.round}, ${alone} Alone, ${game.picks.length - alone} Shared` });
};

const isSecret = (value: unknown): value is LoneWolfSecret => typeof value === "object" && value !== null && "pick" in value && (value.pick === null || typeof value.pick === "number");

// Where The Wolf Stands On Its Rock Before The Moon
const wolfAt: Spot = [1512, 338];

// A Pine, Darker On Its Side Away From The Moon
const paintPine = (context: Paint, colour: string, x: number, y: number, size: number) => {
    block(context, terrain.timber, x - 5 * size, y - 22 * size, 10 * size, 22 * size, 0);
    for (const [top, half, foot] of [[-66, 46, -14], [-104, 38, -50], [-140, 30, -88], [-172, 20, -126]]) {
        shape(context, colour, [[x, y + top * size], [x + half * size, y + foot * size], [x + half * 0.4 * size, y + (foot - 7) * size], [x, y + (foot + 3) * size], [x - half * 0.4 * size, y + (foot - 7) * size], [x - half * size, y + foot * size]]);
        shape(context, terrain.shadow, [[x, y + top * size], [x - half * size, y + foot * size], [x - half * 0.4 * size, y + (foot - 7) * size], [x - half * 0.1 * size, y + foot * size]]);
    }
};

const paintFern = (context: Paint, x: number, y: number, size: number) => {
    for (const lean of [-1.25, -0.8, -0.35, 0.1, 0.55, 1, 1.35]) line(context, Math.abs(lean) < 0.7 ? terrain.crown : terrain.canopy, 6 * size, [[x, y], [x + Math.sin(lean) * 28 * size, y - Math.cos(lean) * 44 * size], [x + Math.sin(lean) * 62 * size, y - Math.cos(lean) * 40 * size + 8 * size]]);
};

const paintMushrooms = (context: Paint, x: number, y: number, size: number) => {
    for (const [along, high] of [[-15, 15], [0, 25], [16, 12]]) {
        block(context, terrain.plaster, x + (along - 3.5) * size, y - high * size, 7 * size, high * size, 3 * size);
        context.fillStyle = terrain.tile;
        context.beginPath();
        context.ellipse(x + along * size, y - (high - 3) * size, 13 * size, 12 * size, 0, Math.PI, Math.PI * 2);
        context.fill();
        for (const dot of [-5, 4]) disc(context, terrain.sail, x + (along + dot) * size, y - (high + 3) * size, 1.8 * size);
    }
};

// The Clearing Under The Moon, Everything That Stands Still
const paintForest = (context: Paint) => {
    const random = seeded(52);
    context.fillStyle = terrain.water;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.fillStyle = fadeDown(context, 0, 460, alpha(colours.chrome, 0.76), alpha(colours.chrome, 0.46), alpha(terrain.slate, 0.4));
    context.fillRect(0, 0, boardWidth, 480);
    stars(context, 77, 0, 0, boardWidth, 400, 210);
    moon(context, wolfAt[0] - 8, 234, 104);
    for (const [x, y, size] of [[330, 250, 1.7], [760, 300, 1.4], [1130, 226, 1.2]]) cloud(context, alpha(terrain.slate, 0.2), x, y, size);
    // Woods Behind Woods, Each Nearer One Darker
    context.globalAlpha = alphas.faded;
    for (const [x, size] of [[420, 1.5], [760, 1.15], [1090, 1.3]]) mountain(context, x, 470, size);
    context.globalAlpha = 1;
    for (const [colour, foot, low, high, every] of [[terrain.snow, 430, 0.75, 1.05, 44], [terrain.shade, 444, 0.8, 1.25, 52], [terrain.thicket, 462, 0.8, 1.4, 66]] as const) {
        for (let x = -10; x < boardWidth + 40; x += every * between(random, 0.6, 1.3)) {
            // The Wolf Keeps The Moon To Itself
            const free = Math.min(1, Math.abs(x - wolfAt[0]) / 330);
            paintPine(context, colour, x, foot + between(random, -5, 5), between(random, low, high) * (0.45 + 0.55 * free));
        }
        context.fillStyle = fadeDown(context, 330, 470, alpha(terrain.slate, 0), alpha(terrain.slate, 0.22));
        context.fillRect(0, 330, boardWidth, 140);
    }
    // The Clearing, Moonlight Pooled On Its Grass
    context.fillStyle = fadeDown(context, 440, boardHeight, terrain.canopy, terrain.thicket, terrain.jungle);
    context.beginPath();
    for (let x = 0; x <= boardWidth; x += 60) context.lineTo(x, 440 + Math.sin(x / 210) * 7);
    context.lineTo(boardWidth, boardHeight);
    context.lineTo(0, boardHeight);
    context.fill();
    context.save();
    context.translate(boardWidth / 2, 640);
    context.scale(1, 0.3);
    drawGlow(context, 0, 0, 980, terrain.drift);
    context.restore();
    for (let patch = 0; patch < 60; patch++) disc(context, alpha(random() < 0.5 ? terrain.crown : colours.chrome, 0.14), random() * boardWidth, between(random, 480, 1060), between(random, 40, 130), between(random, 7, 18));
    for (let tuft = 0; tuft < 170; tuft++) {
        const [x, y] = [random() * boardWidth, between(random, 480, 1000)];
        for (const lean of [-6, 0, 6]) line(context, alpha(terrain.tuft, alphas.soft), 2, [[x + lean * 0.3, y], [x + lean, y - between(random, 8, 16)]]);
    }
    // The Wolf's Rock, Lit From The Moon's Side
    const [rockX, rockY] = wolfAt;
    shadow(context, rockX, 462, 220);
    shape(context, terrain.shade, [[rockX - 236, 468], [rockX - 190, 396], [rockX - 128, 372], [rockX - 106, rockY], [rockX + 112, rockY - 3], [rockX + 140, 384], [rockX + 206, 412], [rockX + 244, 468]]);
    shape(context, terrain.cliff, [[rockX - 106, rockY], [rockX + 112, rockY - 3], [rockX + 92, rockY + 17], [rockX + 10, rockY + 25], [rockX - 88, rockY + 16]]);
    shape(context, terrain.snow, [[rockX - 128, 372], [rockX - 106, rockY], [rockX - 88, rockY + 16], [rockX - 60, 400], [rockX - 120, 440], [rockX - 190, 396]]);
    shape(context, terrain.snow, [[rockX + 10, rockY + 25], [rockX + 92, rockY + 17], [rockX + 124, 410], [rockX + 60, 452], [rockX + 22, 420]]);
    for (const [along, wide] of [[-226, 34], [-170, 44], [-96, 30], [-20, 46], [60, 34], [128, 42], [206, 40]]) {
        disc(context, terrain.canopy, rockX + along, 470, wide, 13);
        for (const lean of [-9, 0, 9]) line(context, terrain.crown, strokes.thin, [[rockX + along + lean * 0.5, 466], [rockX + along + lean * 1.6, 446 + Math.abs(lean)]]);
    }
    for (const [x, y, size] of [[rockX - 176, 400, 34], [rockX + 176, 412, 30], [rockX - 40, 362, 20]]) disc(context, alpha(terrain.moss, alphas.soft), x, y, size, size * 0.24);
    // Dark Trunks Frame It, Ferns And Mushrooms At Their Feet
    for (const [x, y, size] of [[1180, 478, 0.9], [60, 560, 1.9], [196, 500, 1.4], [1868, 556, 1.9], [1742, 486, 1.15], [8, 820, 2.5], [1920, 830, 2.6]]) {
        shadow(context, x, y, 40 * size);
        paintPine(context, terrain.reed, x, y, size);
    }
    // A Fallen Log
    disc(context, terrain.shadow, 520, 942, 150, 18);
    line(context, terrain.trunk, 46, [[400, 916], [640, 906]], "butt");
    line(context, terrain.shadow, 16, [[400, 932], [640, 922]], "butt");
    disc(context, terrain.trunk, 640, 906, 11, 23);
    disc(context, terrain.plank, 401, 916, 12, 23);
    disc(context, terrain.trunk, 401, 916, 7, 14);
    for (const [along, high] of [[470, 16], [548, 11]]) disc(context, terrain.moss, along, 894, high * 2, high * 0.6);
    for (const [x, y, size] of [[160, 946, 1.3], [300, 990, 1], [1790, 936, 1.3], [1640, 986, 1.1], [1240, 968, 0.9], [760, 984, 0.8]]) paintFern(context, x, y, size);
    for (const [x, y, size] of [[704, 930, 1.3], [1500, 944, 1.4], [242, 862, 1]]) paintMushrooms(context, x, y, size);
    for (const [x, y, size] of [[1370, 960, 1.4], [1010, 950, 1], [90, 1002, 1.5]]) {
        shadow(context, x, y, 22 * size);
        disc(context, terrain.cliff, x, y - 8 * size, 22 * size, 13 * size);
        disc(context, terrain.crag, x - 5 * size, y - 12 * size, 13 * size, 7 * size);
    }
    vignette(context, 0.45);
};

// A Stump For Every Prize, Its Face Exactly The Pad
const paintStumps = (context: Paint, pads: number) => {
    for (let pad = 0; pad < pads; pad++) {
        const random = seeded(pad + 60);
        const x = padX(pads, pad);
        disc(context, terrain.shadow, x + 10, rowY + 54, padRadius + 32, padRadius * 0.86);
        // Roots And Bark Under The Face
        for (const [root, down] of [[-98, 70], [-44, 112], [38, 114], [96, 74]]) line(context, terrain.timber, 34, [[x + root * 0.6, rowY + 40], [x + root, rowY + down]]);
        disc(context, terrain.timber, x, rowY + 24, padRadius, padRadius);
        for (let groove = -3; groove < 4; groove++) line(context, terrain.shadow, 4, [[x + groove * 24, rowY + Math.sqrt(1 - (groove * 0.26) ** 2) * padRadius], [x + groove * 25, rowY + 20 + Math.sqrt(1 - (groove * 0.26) ** 2) * padRadius]]);
        disc(context, terrain.trunk, x, rowY, padRadius);
        disc(context, terrain.lane, x, rowY, padRadius - 7);
        disc(context, terrain.plank, x - 2, rowY - 3, padRadius - 13);
        // Its Years, And The Cracks Across Them
        context.strokeStyle = alpha(terrain.trunk, alphas.soft);
        context.lineWidth = strokes.hair;
        context.beginPath();
        for (const ring of [76, 64, 53]) {
            context.moveTo(x + ring, rowY);
            context.ellipse(x, rowY, ring, ring * between(random, 0.95, 1), random() * 3, 0, Math.PI * 2);
        }
        context.stroke();
        for (let crack = 0; crack < 3; crack++) {
            const angle = random() * Math.PI * 2;
            line(context, terrain.trunk, strokes.thin, [[x + Math.cos(angle) * 58, rowY + Math.sin(angle) * 58], [x + Math.cos(angle) * 82, rowY + Math.sin(angle) * 82]]);
        }
        disc(context, terrain.moss, x - 56, rowY + 92, 26, 12);
        disc(context, terrain.tuft, x - 60, rowY + 88, 15, 6);
        // A Hollow Keeps The Number Dark Behind
        disc(context, terrain.trunk, x, rowY, 49);
        disc(context, colours.chrome, x + 1, rowY + 2, 46);
    }
};

// The Wolf Looks On And Howls For A Lone Pick
const drawWolf = (context: Paint, howl: number, now: number) => {
    const sway = Math.sin(now / 620) * 7;
    const fur = colours.page;
    context.save();
    context.translate(...wolfAt);
    line(context, fur, 20, [[78, -86], [108, -74 + sway * 0.4], [124, -32 + sway]]);
    line(context, fur, 9, [[112, -58 + sway * 0.6], [126, -26 + sway], [124, -14 + sway * 1.3]]);
    for (const [hip, knee, foot] of [[[-46, -56], [-52, -28], [-50, -4]], [[-28, -54], [-26, -28], [-30, -4]], [[58, -64], [76, -34], [62, -4]], [[72, -66], [90, -36], [80, -4]]] as const) {
        line(context, fur, 13, [hip, knee, foot]);
        block(context, fur, foot[0] - 13, -8, 18, 8, 4);
    }
    pool(context, fur, [[-76, -70], [-58, -112], [-6, -104], [50, -108], [94, -84], [82, -48], [30, -50], [-40, -38]]);
    // Rough Fur On Chest And Shoulders
    shape(context, fur, [[-66, -104], [-86, -84], [-74, -82], [-86, -62], [-70, -62], [-72, -44], [-40, -42]]);
    shape(context, fur, [[-40, -108], [-18, -120], [-14, -110], [8, -115], [6, -102], [-30, -94]]);
    // Neck And Head Turn Up Together
    context.translate(-48, -88);
    context.rotate(howl * 0.92 + Math.sin(now / 1700) * 0.04 * (1 - howl));
    shape(context, fur, [[22, -18], [8, 30], [-26, 22], [-52, -14], [-38, -44]]);
    disc(context, fur, -44, -30, 22, 18);
    shape(context, fur, [[-50, -46], [-92, -26], [-94, -18], [-52, -12]]);
    if (howl > 0.5) shape(context, fur, [[-48, -18], [-84, -6], [-80, -1], [-44, -8]]);
    shape(context, fur, [[-44, -42], [-36, -72], [-24, -40]]);
    shape(context, fur, [[-30, -42], [-18, -68], [-12, -34]]);
    disc(context, colours.warning, -56, -32, howl > 0.5 ? 1.6 : 3, howl > 0.5 ? 1 : 2.2);
    context.restore();
    if (howl <= 0) return;
    context.strokeStyle = alpha(terrain.cap, alphas.faded * howl);
    context.lineWidth = strokes.thin;
    context.beginPath();
    for (let wave = 0; wave < 3; wave++) {
        const reach = 30 + ((now / 16 + wave * 34) % 102);
        context.moveTo(wolfAt[0] - 128 + Math.cos(-2.6) * reach, wolfAt[1] - 184 + Math.sin(-2.6) * reach);
        context.arc(wolfAt[0] - 128, wolfAt[1] - 184, reach, -2.6, -1.6);
    }
    context.stroke();
};

// Eyes Between The Trees, Red Over A Clash
const drawEyes = (context: Paint, angry: number, now: number) => {
    for (const [index, [x, y]] of [[92, 396], [352, 420], [604, 408], [888, 424], [1094, 398], [1828, 402]].entries()) {
        const open = Math.min(1, Math.max(0, Math.sin(now / 1900 + index * 2.3) * 5 - 1)) * (Math.sin(now / 310 + index * 4) > -0.96 ? 1 : 0.1);
        const wide = Math.max(open, angry);
        if (wide <= 0) continue;
        for (const side of [-8, 8]) {
            disc(context, alpha(colours.warning, alphas.soft * (1 - angry)), x + side, y, 3.6, 3 * wide);
            if (angry > 0) disc(context, alpha(colours.danger, angry), x + side, y, 5, 3.4 * wide, side > 0 ? -0.4 : 0.4);
        }
    }
};

// Fireflies Wander Over The Clearing
const drawFireflies = (context: Paint, now: number) => {
    for (let fly = 0; fly < 16; fly++) {
        const x = 60 + ((fly * 277) % (boardWidth - 120)) + Math.sin(now / 2300 + fly * 1.9) * 60;
        const y = 480 + ((fly * 131) % 480) + Math.cos(now / 1900 + fly * 2.7) * 34;
        const light = Math.max(0, Math.sin(now / 700 + fly * 2.1));
        disc(context, alpha(colours.warning, 0.14 * light), x, y, 9);
        disc(context, alpha(colours.warning, 0.75 * light), x, y, 2.5);
    }
};

// As Many Coins Round A Number As It Is Worth
const drawCoins = (context: Paint, x: number, value: number, taken: number, spilt: number) => {
    const base = context.globalAlpha;
    for (let coin = 0; coin < value; coin++) {
        const angle = -Math.PI / 2 + (coin * Math.PI * 2) / value;
        const reach = 67 + spilt * (70 + (coin % 3) * 18);
        const coinX = x + Math.cos(angle) * reach * (1 - taken * 0.7);
        const coinY = rowY + Math.sin(angle) * reach * (1 - taken * 0.7) - taken * (120 + (coin % 4) * 26) + spilt * spilt * 60;
        context.globalAlpha = base * (1 - Math.max(taken, spilt) ** 3);
        disc(context, terrain.shadow, coinX + 2, coinY + 4, 12);
        disc(context, terrain.gold, coinX, coinY, 12);
        disc(context, colours.warning, coinX - 0.5, coinY - 1, 9.5);
        disc(context, terrain.gold, coinX, coinY, 5.5);
    }
    context.globalAlpha = base;
};

// Claw Marks Across A Stump Two Or More Picked
const drawClaws = (context: Paint, x: number, age: number) => {
    for (const [claw, along] of [-34, 0, 34].entries()) {
        const grown = ease((age - claw * 60) / 170);
        if (grown <= 0) continue;
        const [fromX, fromY] = [x + along + 30, rowY - 66 + Math.abs(along) * 0.3];
        const [toX, toY] = [x + along - 30, rowY + 68 - Math.abs(along) * 0.3];
        const at = (share: number, off: number): Spot => [fromX + (toX - fromX) * share * grown + off, fromY + (toY - fromY) * share * grown];
        shape(context, colours.danger, [at(0, 0), at(0.4, 7), at(1, 0), at(0.45, -7)]);
    }
};

const ringPad = (context: CanvasRenderingContext2D, x: number, colour: string, strength: number) => {
    if (strength <= 0) return;
    const base = context.globalAlpha;
    context.globalAlpha = base * strength;
    context.beginPath();
    context.arc(x, rowY, padRadius + ringGap, 0, Math.PI * 2);
    context.lineWidth = strokes.ring;
    context.strokeStyle = colour;
    context.stroke();
    context.globalAlpha = base;
};

const drawPads = (context: CanvasRenderingContext2D, view: LoneWolfView, prizes: Prizes, now: number, you: number | undefined, spot: Point | undefined, secret: unknown) => {
    // Fades In As It Shows, Out Before The Next
    const fade = Math.min(ease((now - prizes.at) / fadeFor), view.endedAt === null ? 1 : ease((view.endedAt + showFor - lead - now) / fadeFor));
    if (fade <= 0) return;
    const pads = prizes.values.length;
    const picks = view.picks;
    const settled = view.endedAt === null ? 0 : ease((now - view.endedAt) / fadeFor);
    const pickers = prizes.values.map((value, pad) => (picks ? Object.keys(picks).map(Number).filter((slot) => picks[slot] === pad) : []));
    // A Lone Pick Glows, Clashes Are Clawed, The Rest Darken
    const age = view.endedAt === null ? 0 : now - view.endedAt;
    const leaping = Math.min(1, age / 900);
    prizes.values.forEach((value, pad) => {
        const x = padX(pads, pad);
        const [lone, clash] = [pickers[pad].length === 1, pickers[pad].length > 1];
        context.globalAlpha = fade * settled;
        if (lone) drawGlow(context, x, rowY, 230, colours.good);
        if (lone || clash) disc(context, alpha(lone ? colours.good : colours.danger, alphas.faded), x, rowY, padRadius);
        else if (picks) disc(context, alpha(colours.chrome, alphas.soft), x, rowY, padRadius);
        context.globalAlpha = fade * (picks && !lone && !clash ? 1 - (1 - alphas.faded) * settled : 1);
        drawCoins(context, x, value, lone ? leaping ** 2 : 0, clash ? ease(leaping) : 0);
        if (clash) drawClaws(context, x, age);
        const shake = clash && age < 320 ? Math.sin(age / 16) * 6 * (1 - age / 320) : 0;
        drawText(context, String(value), x + shake, rowY + 4, { size: sizes.display, weight: 700, align: "center" });
    });
    context.globalAlpha = fade;
    if (prizes.round === rounds) drawText(context, "Double", boardWidth / 2, doubleY, { size: sizes.body, weight: 700, colour: colours.accent, align: "center" });
    // Your Pick Rings At Once, Your Hover Faintly Before
    const own = you === undefined ? null : picks ? (picks[you] ?? null) : isSecret(secret) ? secret.pick : null;
    const open = view.endedAt === null && now >= prizes.at && now < prizes.until;
    const hovered = open && own === null && spot ? padAt(pads, spot) : -1;
    const hover = ease(shownFor("loneWolfHover", hovered >= 0 ? hovered : null, now) / pressFor);
    const picked = ease(shownFor("loneWolfPick", own === null ? null : `${prizes.round} ${own}`, now) / fadeFor);
    if (hovered >= 0) ringPad(context, padX(pads, hovered), colours.textFaint, hover);
    if (own !== null) ringPad(context, padX(pads, own), colours.accent, picked);
    // Who Picked Each Pad, Lone Picks Rising As Points
    const ended = view.endedAt;
    if (ended !== null && settled > 0) {
        context.globalAlpha = fade * settled;
        pickers.forEach((slots, pad) => {
            const x = padX(pads, pad);
            const lone = slots.length === 1;
            drawFinds(
                context,
                slots.map((slot) => ({ slot })),
                x,
                rowY + padRadius + gap,
                lone ? colours.goodTonal : colours.dangerTonal,
            );
            if (slots.length > 1) drawText(context, "Shared", x, rowY + padRadius + gap * 2 + tagHeight + sizes.label / 2, { size: sizes.label, weight: 700, colour: colours.danger, align: "center" });
        });
        context.globalAlpha = fade;
        pickers.forEach((slots, pad) => {
            if (slots.length === 1) drawPop(context, `+${prizes.values[pad]}`, padX(pads, pad), rowY - padRadius - gap, now - ended, lookOf(slots[0]).colour);
        });
    }
    context.globalAlpha = 1;
};

export default {
    id: "loneWolf",
    title: "Lone Wolf",
    rule: "Pick a prize nobody else picks, a shared prize pays nobody",
    blurb: "Take the prize nobody else wants",
    track: "think",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        pads: padCountOf(slots.length),
        round: 0,
        prizes: null,
        picks: [],
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        alone: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        const prizes = game.prizes;
        if (!prizes || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        // Everyone Present Picked, Or 5 S Plus The Wait
        const everyone = now >= prizes.at && game.slots.every((slot) => game.away?.has(slot) || game.picks.some((pick) => pick.slot === slot));
        if (!everyone && now < prizes.until + grace) return;
        settle(game, prizes, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const prizes = game.prizes;
        if (!prizes || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.picks.some((pick) => pick.slot === slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        if (seen < prizes.at || seen >= prizes.until) return;
        const pad = padAt(game.pads, message);
        if (pad < 0) return;
        game.picks.push({ slot, pad });
        effects.push({ kind: "sound", name: "tick", slot });
    },

    // Rounds Show From Their Announcement, Picks From The Reveal
    view: (game) => ({
        endsAt: null,
        round: game.round,
        prizes: game.prizes,
        picked: game.picks.map((pick) => pick.slot),
        picks: game.endedAt === null ? null : Object.fromEntries(game.picks.map((pick) => [pick.slot, pick.pad])),
        endedAt: game.endedAt,
        points: game.points,
    }),

    secret: (game, slot): LoneWolfSecret => ({ pick: game.picks.find((pick) => pick.slot === slot)?.pad ?? null }),

    // Nobody Follows A Rival To A Pad
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Pauses, Then Picks Pad Favouring Big Prizes, Guessing Crowd
    bot: (view, page) => {
        const prizes = view.prizes;
        if (!prizes || view.endedAt !== null || view.picked.includes(page.slot) || page.now < prizes.at + 800 + page.luck(`late ${prizes.round}`) * 2500) return null;
        const scores = prizes.values.map((value, pad) => value * (0.4 + page.luck(`pad ${prizes.round} ${pad}`) * 1.2));
        const pad = scores.indexOf(Math.max(...scores));
        return { x: padX(prizes.values.length, pad) + (page.luck(`x ${prizes.round}`) - 0.5) * 60, y: rowY + (page.luck(`y ${prizes.round}`) - 0.5) * 60, click: true };
    },

    draw: (context, view, page) => {
        const prizes = view.prizes;
        const pads = prizes?.values.length ?? padCountOf(Object.keys(view.points).length);
        drawLayer(context, "loneWolf", "forest", paintForest);
        // The Reveal Brings A Howl, A Clash Red Eyes
        const chosen = Object.values(view.picks ?? {});
        const countOf = (pad: number) => chosen.filter((other) => other === pad).length;
        const stirred = view.endedAt === null ? 0 : Math.min(ease((page.now - view.endedAt) / 260), ease((view.endedAt + showFor - lead - page.now) / 260));
        drawWolf(context, chosen.some((pad) => countOf(pad) === 1) ? stirred : 0, page.now);
        drawEyes(context, chosen.some((pad) => countOf(pad) > 1) ? stirred : 0, page.now);
        // Mist Creeps Along The Edge Of The Wood
        for (const [drift, y] of [432, 450, 440].entries()) for (const size of [1, 0.7]) disc(context, alpha(terrain.drift, 0.06), ((drift * 800 + page.now / 45) % (boardWidth + 900)) - 450, y, 430 * size, 24 * size);
        drawLayer(context, "loneWolfStumps", String(pads), (layer) => paintStumps(layer, pads));
        drawFireflies(context, page.now);
        drawRound(context, Math.max(view.round, 1), rounds);
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        // Who Has Picked, So Everyone Sees Who Is Still Thinking
        if (prizes && view.endedAt === null && page.now >= prizes.at && view.picked.length)
            drawFinds(
                context,
                view.picked.map((slot) => ({ slot })),
                boardWidth / 2,
                belowRound,
            );
        if (prizes) drawPads(context, view, prizes, page.now, you, spot, page.secret);
        // Every Pointer Hidden, Yours Drawn Here
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Mind Reader",
        lines: ["Always found the empty spot", "Zigged when everyone zagged"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.alone[slot] ?? 0) >= 2).map((slot) => ({ slot, value: game.alone[slot], text: `${game.alone[slot]} Alone` })),
    }),
} satisfies MiniGame<LoneWolfGame, LoneWolfView>;

import type { Control, Effect, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarker, lookOf } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { block, cloud, disc, fadeDown, line, shadow, shape, stars, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawResultCards, drawRound, drawText, ease, fadeFor, revealFor, ringGap, sizes, strokes, terrain } from "../Theme.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// One Round At A Time, Its Signal Hidden Until Announced
export interface QuickDrawGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    roundStart: number;
    signalAt: number;
    announced: boolean;
    endedAt: number | null;
    nextAt: number;
    reactions: BySlot;
    early: number[];
    totals: BySlot;
    best: { [slot: number]: number | undefined };
}

export interface QuickDrawView {
    endsAt: null;
    round: number;
    roundStart: number;
    signalAt: number | null;
    endedAt: number | null;
    reactions: BySlot;
    early: number[];
    totals: BySlot;
}

export const rounds = 8;
export const waitFrom = 1500;
export const waitTo = 4500;

// Announced Ahead, So Every Page Shows It At Once
export const signalLead = 200;
export const clickFor = 1500;
// Quicker Than This After The Signal Is A Guess
export const guessUnder = 100;
export const grace = 150;
export const resultFor = revealFor;
const pointsByPlace = [3, 2, 1];

// The Lamp Sits In The Middle, The Result Cards Below It
const middle = boardWidth / 2;
export const lampY = 540;
export const lampRadius = 150;

// Pointers Stay Out Of The Lamp, So Nobody Sits On It
const rimRadius = lampRadius + ringGap;
export const pointer: Control = { mode: "point", walls: [{ x: middle, y: lampY, radius: rimRadius }] };

// A Hidden Wait, 1.5 To 4.5 S
const roundFrom = (random: Random, now: number) => ({ roundStart: now, signalAt: Math.round(now + between(random, waitFrom, waitTo)), announced: false, endedAt: null, reactions: {}, early: [] });

// The Fastest Three Score 3, 2 And 1, Ties Share
export const pointsOf = (reactions: BySlot, slot: number) => pointsByPlace[Object.values(reactions).filter((other) => other < reactions[slot]).length] ?? 0;

const settle = (game: QuickDrawGame, now: number, effects: Effect[]) => {
    for (const slot of Object.keys(game.reactions).map(Number)) {
        game.totals[slot] += pointsOf(game.reactions, slot);
        game.best[slot] = Math.min(game.best[slot] ?? Infinity, game.reactions[slot]);
    }
    game.endedAt = now;
    game.nextAt = now + resultFor;
    const quickest = Math.min(...Object.values(game.reactions));
    effects.push({ kind: "note", text: `Finished Round ${game.round} Of ${rounds}, ${Number.isFinite(quickest) ? `Fastest ${quickest}ms` : "Nobody Reacted"}` });
};

// The Lamp's Words For You, Before And After The Signal
const lampTexts = (view: QuickDrawView, you?: number) => {
    if (you === undefined) return ["Wait", "Click"];
    if (view.early.includes(you)) return ["Too Soon", "Too Soon"];
    if (you in view.reactions) return ["Wait", `${view.reactions[you]}ms`];
    return ["Wait", view.endedAt !== null && you in view.totals ? "Too Slow" : "Click"];
};

// The Street Runs To A Point Behind The Lantern
const skyline = 640;
const beamY = 296;

// What Each House Front Hangs Out As Its Sign
type Trade = "saloon" | "sheriff" | "bank" | "smith" | "store";

const paintSign = (context: Paint, trade: Trade, x: number, y: number, size: number) => {
    block(context, terrain.timber, x - 40 * size, y - 17 * size, 80 * size, 34 * size, 4 * size);
    if (trade === "saloon") {
        block(context, terrain.gold, x - 9 * size, y - 10 * size, 16 * size, 21 * size, 3 * size);
        block(context, terrain.gold, x + 6 * size, y - 5 * size, 8 * size, 11 * size, 4 * size);
        disc(context, terrain.sail, x - 1 * size, y - 11 * size, 10 * size, 4 * size);
    } else if (trade === "sheriff") shape(context, terrain.gold, [...Array(10).keys()].map((corner): Spot => [x + Math.sin((corner * Math.PI) / 5) * (corner % 2 ? 6 : 14) * size, y - Math.cos((corner * Math.PI) / 5) * (corner % 2 ? 6 : 14) * size]));
    else if (trade === "bank") {
        disc(context, terrain.gold, x, y, 12 * size);
        disc(context, terrain.timber, x, y, 8 * size);
        disc(context, terrain.gold, x, y, 5 * size);
    } else if (trade === "smith") line(context, terrain.rock, 5 * size, [[x - 8 * size, y + 11 * size], [x - 13 * size, y - 8 * size], [x, y - 16 * size], [x + 13 * size, y - 8 * size], [x + 8 * size, y + 11 * size]]);
    else for (const side of [-12, 0, 12]) disc(context, terrain.plaster, x + side * size, y + 3 * size, 7 * size, 9 * size);
};

// A False Front Of Planks, Its Sign Over The Porch
const paintFront = (context: Paint, x: number, y: number, width: number, height: number, wall: string, trade: Trade) => {
    const [left, size] = [x - width / 2, width / 250];
    shadow(context, x, y, width * 0.6);
    // Its Roofed Body Shows Behind The Front
    block(context, terrain.timber, left + 12 * size, y - height * 0.8, width - 24 * size, height * 0.8, 0);
    block(context, wall, left, y - height * 0.86, width, height * 0.86, 0);
    shape(context, wall, [[left, y - height * 0.85], [left, y - height * 0.93], [left + width * 0.22, y - height * 0.93], [left + width * 0.28, y - height], [left + width * 0.72, y - height], [left + width * 0.78, y - height * 0.93], [left + width, y - height * 0.93], [left + width, y - height * 0.85]]);
    for (let plank = 1; plank < 11; plank++) block(context, colours.hover, left + (width * plank) / 11, y - height * 0.92, 2.5 * size, height * 0.92, 0);
    block(context, terrain.trunk, left + width * 0.25, y - height - 5 * size, width * 0.5, 9 * size, 2);
    for (const side of [0, 0.76]) block(context, terrain.trunk, left + width * side - 4 * size, y - height * 0.93 - 5 * size, width * 0.24 + 8 * size, 9 * size, 2);
    paintSign(context, trade, x, y - height * 0.87, size * 1.2);
    for (const along of [0.2, 0.5, 0.8]) {
        const [windowX, windowY] = [left + width * along, y - height * 0.68];
        block(context, terrain.trunk, windowX - 19 * size, windowY - 5 * size, 38 * size, 54 * size, 2);
        const lit = along === 0.5 ? trade !== "bank" : trade === "saloon" || trade === "store";
        block(context, lit ? alpha(colours.warning, 0.85) : terrain.shade, windowX - 15 * size, windowY, 30 * size, 45 * size, 1);
        for (const bar of [[-1.5, 0, 3, 45], [-15, 20, 30, 3]]) block(context, terrain.trunk, windowX + bar[0] * size, windowY + bar[1] * size, bar[2] * size, bar[3] * size, 0);
    }
    // Under The Porch: Two Windows And The Door
    block(context, terrain.shadow, left, y - height * 0.43, width, height * 0.43, 0);
    for (const along of [0.2, 0.8]) block(context, trade === "bank" ? terrain.shade : alpha(colours.warning, 0.7), left + width * along - 24 * size, y - height * 0.3, 48 * size, height * 0.16, 2);
    block(context, trade === "saloon" ? alpha(colours.warning, 0.75) : terrain.timber, x - 21 * size, y - height * 0.33, 42 * size, height * 0.33, 2);
    if (trade === "saloon") for (const side of [-1, 1]) block(context, terrain.trunk, x + (side < 0 ? -20 : 1) * size, y - height * 0.25, 19 * size, height * 0.15, 3 * size);
    shape(context, terrain.trunk, [[left - 2, y - height * 0.47], [left + width + 2, y - height * 0.47], [left + width + 20 * size, y - height * 0.385], [left - 20 * size, y - height * 0.385]]);
    shape(context, terrain.shadow, [[left - 18 * size, y - height * 0.4], [left + width + 18 * size, y - height * 0.4], [left + width + 20 * size, y - height * 0.385], [left - 20 * size, y - height * 0.385]]);
    for (const along of [0, 0.34, 0.66, 1]) block(context, terrain.plank, left - 12 * size + (width + 16 * size) * along, y - height * 0.39, 8 * size, height * 0.39, 1);
    block(context, terrain.plank, left - 22 * size, y - 9 * size, width + 44 * size, 13 * size, 2);
};

// A Barrel On Its End, Banded
const paintBarrel = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 22 * size);
    block(context, terrain.plank, x - 17 * size, y - 42 * size, 34 * size, 42 * size, 8 * size);
    block(context, terrain.shadow, x + 4 * size, y - 42 * size, 13 * size, 42 * size, 8 * size);
    for (const band of [-34, -12]) block(context, terrain.crag, x - 18 * size, y + band * size, 36 * size, 4 * size, 1);
};

const paintCactus = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 22 * size);
    for (const [colour, off] of [[terrain.moss, 0], [terrain.tuft, -3]] as const) {
        const width = (off ? 7 : 15) * size;
        line(context, colour, width, [[x + off * size, y - 4 * size], [x + off * size, y - 84 * size]]);
        line(context, colour, width * 0.75, [[x + off * size, y - 30 * size], [x + (off - 26) * size, y - 32 * size], [x + (off - 26) * size, y - 62 * size]]);
        line(context, colour, width * 0.75, [[x + off * size, y - 42 * size], [x + (off + 24) * size, y - 43 * size], [x + (off + 24) * size, y - 70 * size]]);
    }
};

// A Flat Topped Rock, Lit From The Sundown Side
const paintMesa = (context: Paint, x: number, y: number, width: number, height: number) => {
    shape(context, terrain.timber, [[x - width / 2, y], [x - width * 0.36, y - height * 0.55], [x - width * 0.31, y - height], [x + width * 0.28, y - height], [x + width * 0.35, y - height * 0.5], [x + width / 2, y]]);
    shape(context, alpha(terrain.lava, 0.28), [[x - width / 2, y], [x - width * 0.36, y - height * 0.55], [x - width * 0.31, y - height], [x - width * 0.12, y - height], [x - width * 0.18, y - height * 0.5], [x - width * 0.26, y]]);
    for (const layer of [0.28, 0.52, 0.74]) block(context, terrain.shadow, x - width * (0.45 - layer * 0.13), y - height * layer, width * (0.9 - layer * 0.28), 4, 2);
};

const paintWaterTower = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 80);
    for (const leg of [-58, -20, 20, 58]) line(context, terrain.timber, 8, [[x + leg * 0.8, y - 180], [x + leg, y]]);
    for (const [from, to] of [[-58, 58], [58, -58]]) line(context, terrain.timber, 5, [[x + from, y - 20], [x + to * 0.85, y - 170]]);
    block(context, terrain.trunk, x - 76, y - 196, 152, 14, 3);
    block(context, terrain.plank, x - 66, y - 306, 132, 112, 8);
    for (let stave = 1; stave < 8; stave++) block(context, colours.hover, x - 66 + stave * 16.5, y - 306, 3, 112, 0);
    block(context, terrain.shadow, x + 18, y - 306, 48, 112, 8);
    for (const band of [-290, -252, -214]) block(context, terrain.crag, x - 68, y + band, 136, 6, 2);
    shape(context, terrain.tile, [[x - 80, y - 302], [x, y - 360], [x + 80, y - 302]]);
    shape(context, terrain.shadow, [[x, y - 360], [x + 80, y - 302], [x + 10, y - 302]]);
};

// Sundown Over The Main Street, Everything That Stands Still
const paintStreet = (context: Paint) => {
    const random = seeded(4);
    context.fillStyle = terrain.shade;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.fillStyle = fadeDown(context, 0, skyline, alpha(colours.chrome, 0.35), alpha(terrain.bloom, 0.26), alpha(terrain.lava, 0.62), alpha(colours.warning, 0.5));
    context.fillRect(0, 0, boardWidth, skyline);
    stars(context, 6, 0, 0, boardWidth, 190, 60);
    drawGlow(context, 690, 590, 420, terrain.lava);
    disc(context, terrain.lava, 690, 590, 62);
    disc(context, alpha(colours.warning, alphas.faded), 690, 590, 62);
    for (const [x, y, size] of [[560, 318, 1.5], [1240, 258, 1.8], [1500, 372, 1.4], [250, 230, 1.5], [860, 220, 1.1]]) cloud(context, alpha(terrain.bloom, 0.2), x, y, size);
    paintMesa(context, 790, skyline + 6, 250, 92);
    paintMesa(context, 1150, skyline + 6, 330, 128);
    paintMesa(context, 560, skyline + 6, 210, 60);
    // Dust Of The Street, Its Ruts Running To One Point
    context.fillStyle = fadeDown(context, skyline, boardHeight, terrain.lane, terrain.timber, terrain.trunk);
    context.fillRect(0, skyline, boardWidth, boardHeight);
    context.fillStyle = fadeDown(context, skyline, boardHeight, alpha(colours.chrome, 0.12), alpha(colours.chrome, 0.5));
    context.fillRect(0, skyline, boardWidth, boardHeight);
    for (const [foot, wide] of [[420, 18], [560, 18], [1360, 18], [1500, 18]]) shape(context, terrain.shadow, [[boardWidth / 2, skyline], [boardWidth / 2 + 1, skyline], [foot + wide, boardHeight], [foot - wide, boardHeight]]);
    for (let pebble = 0; pebble < 110; pebble++) {
        const down = random();
        disc(context, random() < 0.5 ? terrain.shadow : colours.line, random() * boardWidth, skyline + 30 + down * 410, 3 + down * 9, 1.5 + down * 2.5);
    }
    paintWaterTower(context, 1400, 712);
    for (const [x, high] of [[812, 90], [760, 130], [684, 190]]) {
        block(context, terrain.timber, x - 3, skyline + 24 - high, 6, high, 0);
        block(context, terrain.timber, x - high * 0.14, skyline + 32 - high, high * 0.28, 4, 0);
    }
    for (const [from, to] of [[[684, 486], [760, 552]], [[760, 552], [812, 586]], [[560, 396], [684, 486]]]) line(context, alpha(colours.chrome, alphas.soft), strokes.hair, [[from[0], from[1]], [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 16], [to[0], to[1]]]);
    paintFront(context, 690, 686, 92, 118, terrain.crag, "store");
    paintFront(context, 592, 704, 140, 184, terrain.slab, "bank");
    paintFront(context, 420, 742, 230, 300, terrain.tile, "sheriff");
    paintFront(context, 140, 806, 350, 474, terrain.plank, "saloon");
    paintFront(context, 1236, 686, 92, 112, terrain.slab, "smith");
    paintFront(context, 1540, 742, 226, 286, terrain.slate, "store");
    paintFront(context, 1790, 806, 340, 440, terrain.lichen, "smith");
    // Evening Lies On The Fronts, Their Lamps Stay Warm
    for (const from of [0, boardWidth]) {
        const dusk = context.createLinearGradient(from, 0, from ? 1180 : 740, 0);
        dusk.addColorStop(0, alpha(colours.chrome, 0.55));
        dusk.addColorStop(1, alpha(colours.chrome, 0));
        context.fillStyle = dusk;
        context.fillRect(from ? 1180 : 0, 0, 740, boardHeight);
    }
    for (const [x, y, size] of [[140, 740, 190], [420, 700, 110], [1540, 700, 120], [1790, 740, 170]]) drawGlow(context, x, y, size, colours.warning);
    paintBarrel(context, 350, 822, 1.25);
    paintBarrel(context, 395, 832, 1.1);
    paintBarrel(context, 1600, 812, 1.2);
    paintCactus(context, 1322, 736, 0.9);
    paintCactus(context, 60, 968, 1.7);
    paintCactus(context, 1846, 976, 1.5);
    // A Wagon Wheel Leans On A Trough
    block(context, terrain.trunk, 1440, 800, 120, 30, 4);
    disc(context, terrain.water, 1500, 802, 56, 6);
    vignette(context, 0.35);
};

// The Lantern's Beam On Two Posts Over The Street
const paintFrame = (context: Paint) => {
    for (const side of [-1, 1]) {
        const x = middle + side * 226;
        shadow(context, x, 742, 34);
        block(context, terrain.trunk, x - 14, beamY, 28, 446, 3);
        block(context, terrain.shadow, x + 2, beamY, 12, 446, 3);
        line(context, terrain.trunk, 14, [[x, beamY + 96], [x - side * 78, beamY + 18]]);
        for (const rope of [0, 8, 16]) line(context, terrain.thatch, 5, [[x - 16, beamY + 34 + rope], [x + 16, beamY + 30 + rope]]);
    }
    block(context, terrain.trunk, middle - 270, beamY - 4, 540, 30, 4);
    block(context, terrain.shadow, middle - 270, beamY + 14, 540, 12, 4);
    // A Steer's Skull Over The Street
    for (const side of [-1, 1]) line(context, terrain.plaster, 9, [[middle + side * 16, beamY - 20], [middle + side * 52, beamY - 18], [middle + side * 66, beamY - 50]]);
    shape(context, terrain.sail, [[middle - 22, beamY - 34], [middle + 22, beamY - 34], [middle + 14, beamY - 4], [middle + 9, beamY + 22], [middle - 9, beamY + 22], [middle - 14, beamY - 4]]);
    for (const side of [-1, 1]) disc(context, colours.chrome, middle + side * 11, beamY - 15, 5, 6);
    // The Lantern's Hood, Straps And Rim, Its Glass Left Open
    for (const side of [-1, 1]) line(context, terrain.crag, 7, [[middle + side * 60, beamY + 24], [middle + side * 60, lampY - 130]]);
    disc(context, terrain.shadow, middle, lampY + 12, rimRadius + 12);
    block(context, terrain.shade, middle - 84, lampY + rimRadius - 18, 168, 44, 10);
    shape(context, terrain.shade, [[middle - 118, lampY - 128], [middle - 70, lampY - 190], [middle + 70, lampY - 190], [middle + 118, lampY - 128]]);
    disc(context, terrain.crag, middle, lampY, rimRadius);
    disc(context, terrain.shade, middle + 2, lampY + 3, rimRadius - 4);
    for (let bolt = 0; bolt < 12; bolt++) disc(context, terrain.rock, middle + Math.cos(bolt * 0.5236 + 0.26) * (lampRadius + 6), lampY + Math.sin(bolt * 0.5236 + 0.26) * (lampRadius + 6), 3);
};

// Dry Twigs Roll And Hop Across, Dust Behind Them
const drawTumbleweed = (context: Paint, y: number, radius: number, pace: number, offset: number, now: number) => {
    const span = boardWidth + 500;
    const x = ((now * pace + offset) % span) - 250;
    const hop = Math.abs(Math.sin(x / 130)) * radius * 1.1;
    disc(context, terrain.shadow, x, y + radius, radius * (1 - hop / radius / 4), radius * 0.2);
    for (let puff = 1; puff < 4; puff++) disc(context, alpha(terrain.sand, 0.22 - puff * 0.05), x - puff * radius * 1.1, y + radius * 0.8, radius * 0.3 * puff, radius * 0.16 * puff);
    const turn = x / radius;
    context.lineWidth = Math.max(2, radius * 0.1);
    for (const [colour, shift] of [[terrain.lane, 0], [terrain.thatch, 0.9]] as const) {
        context.strokeStyle = colour;
        context.beginPath();
        for (let twig = 0; twig < 5; twig++) {
            const angle = turn + shift + twig * 1.256;
            const [twigX, twigY] = [x + Math.cos(angle) * radius * 0.3, y - hop + Math.sin(angle) * radius * 0.3];
            context.moveTo(twigX + radius * 0.68, twigY);
            context.ellipse(twigX, twigY, radius * 0.68, radius * 0.42, angle, 0, Math.PI * 2);
        }
        context.stroke();
    }
};

// Two Buzzards Wheel High Over The Street
const drawBuzzards = (context: Paint, now: number) => {
    for (const [middleX, middleY, reach, late] of [[1130, 210, 150, 0], [1230, 236, 110, 2.4]]) {
        const angle = now / 4200 + late;
        const [x, y] = [middleX + Math.cos(angle) * reach, middleY + Math.sin(angle) * reach * 0.26];
        const lift = 7 + Math.sin(now / 900 + late) * 3;
        line(context, colours.chrome, 4, [[x - 26, y - lift], [x - 11, y - 5], [x, y]]);
        line(context, colours.chrome, 4, [[x + 26, y - lift], [x + 11, y - 5], [x, y]]);
    }
};

// The Glass, Dark While It Waits, Bright Green Once Lit
const drawLantern = (context: Paint, lit: number, now: number) => {
    disc(context, colours.chrome, middle, lampY, lampRadius);
    if (lit < 1) disc(context, alpha(colours.danger, (0.1 + 0.03 * Math.sin(now / 500)) * (1 - lit)), middle, lampY, lampRadius);
    if (lit > 0) {
        context.globalAlpha = lit;
        // Its Light Falls On The Street And The Posts
        drawGlow(context, middle, lampY, 640, colours.good);
        context.save();
        context.translate(middle, 800);
        context.scale(1, 0.15);
        drawGlow(context, 0, 0, 640, colours.good);
        context.restore();
        context.fillStyle = alpha(colours.good, alphas.tint);
        context.beginPath();
        for (let ray = 0; ray < 12; ray++) {
            const angle = (ray * Math.PI) / 6 + now / 4000;
            context.moveTo(middle + Math.cos(angle - 0.04) * rimRadius, lampY + Math.sin(angle - 0.04) * rimRadius);
            context.lineTo(middle + Math.cos(angle - 0.1) * 330, lampY + Math.sin(angle - 0.1) * 330);
            context.lineTo(middle + Math.cos(angle + 0.1) * 330, lampY + Math.sin(angle + 0.1) * 330);
            context.lineTo(middle + Math.cos(angle + 0.04) * rimRadius, lampY + Math.sin(angle + 0.04) * rimRadius);
        }
        context.fill();
        disc(context, colours.good, middle, lampY, lampRadius);
        disc(context, alpha("#ffffff", 0.16), middle, lampY, lampRadius * 0.76);
        disc(context, alpha("#ffffff", 0.16), middle, lampY, lampRadius * 0.5);
        context.globalAlpha = 1;
    }
    // Rings In The Glass, A Shine On Its Upper Left
    context.strokeStyle = colours.line;
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (const share of [0.5, 0.76, 0.9]) {
        context.moveTo(middle + lampRadius * share, lampY);
        context.arc(middle, lampY, lampRadius * share, 0, Math.PI * 2);
    }
    context.stroke();
    disc(context, alpha("#ffffff", 0.1), middle - 74, lampY - 84, 44, 20, -0.75);
};

// Everyone's Bottle Bursts As They Draw, Tips Over Too Soon
const railY = 954;
const shatterFor = 500;
const drawBottles = (context: Paint, view: QuickDrawView, now: number) => {
    const slots = Object.keys(view.totals).map(Number);
    const left = middle - ((slots.length - 1) * 104) / 2;
    for (const x of [left - 70, middle, left + (slots.length - 1) * 104 + 70]) block(context, terrain.timber, x - 8, railY, 16, 66, 2);
    block(context, terrain.trunk, left - 96, railY, (slots.length - 1) * 104 + 192, 15, 4);
    block(context, terrain.shadow, left - 96, railY + 9, (slots.length - 1) * 104 + 192, 6, 3);
    slots.forEach((slot, place) => {
        const x = left + place * 104;
        const { colour } = lookOf(slot);
        const age = slot in view.reactions && view.signalAt !== null ? now - view.signalAt - view.reactions[slot] : -1;
        if (age >= 0) {
            const share = age / shatterFor;
            if (share >= 1) return;
            context.globalAlpha = 1 - share;
            for (let shard = 0; shard < 9; shard++) {
                const angle = -Math.PI * (0.08 + shard * 0.105);
                const reach = (30 + (shard % 3) * 20) * ease(share);
                disc(context, shard % 3 ? colour : terrain.cap, x + Math.cos(angle) * reach, railY - 26 + Math.sin(angle) * reach + 70 * share * share, 6 * (1 - share * 0.5), 3, angle + share * 8);
            }
            context.globalAlpha = 1;
            return;
        }
        context.save();
        context.translate(x, railY);
        if (view.early.includes(slot)) {
            context.translate(28, -14);
            context.rotate(-Math.PI / 2);
            context.globalAlpha = alphas.soft;
        } else disc(context, terrain.shadow, 3, 1, 20, 4);
        for (const [tone, inset] of [[terrain.glaze, 0], [terrain.cascade, 4]] as const) {
            block(context, tone, -17, -46, 34 - inset * 2, 46, 8);
            block(context, tone, -7, -68, 14 - inset, 28, 3);
        }
        block(context, terrain.plank, -6, -75, 12, 9, 2);
        block(context, terrain.plaster, -17, -35, 34, 28, 0);
        block(context, alpha("#ffffff", alphas.faded), -12, -44, 4, 7, 2);
        drawMarker(context, slot, 0, -21, 10);
        context.restore();
    });
};

export default {
    id: "quickDraw",
    title: "Quick Draw",
    rule: "Click the moment the light turns green, too soon sits the round out",
    blurb: "Click first when it turns green",
    track: "tense",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({ random, slots, goAt, round: 1, ...roundFrom(random, goAt), nextAt: goAt, totals: Object.fromEntries(slots.map((slot) => [slot, 0])), best: {} }),

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt) Object.assign(game, { round: game.round + 1, ...roundFrom(game.random, now) });
            return;
        }
        if (!game.announced && now >= game.signalAt - signalLead) {
            game.announced = true;
            effects.push({ kind: "sound", name: "signal", at: game.signalAt });
        }
        // Clicks Still On Their Way Get 150 Ms
        // Away Players Never Hold A Round Up
        const everyone = game.slots.every((slot) => game.away?.has(slot) || slot in game.reactions || game.early.includes(slot));
        if (now >= game.signalAt && (everyone || now >= game.signalAt + clickFor + grace)) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || slot in game.reactions || game.early.includes(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        // Clicks Before The Round Meant The Previous Screen
        const at = now - message.lag;
        if (at < game.roundStart) return;
        if (at < game.signalAt + guessUnder) {
            game.early.push(slot);
            effects.push({ kind: "sound", name: "miss", slot });
            return;
        }
        const reaction = Math.round(at - game.signalAt);
        if (reaction > clickFor) return;
        game.reactions[slot] = reaction;
        effects.push({ kind: "sound", name: "hit", slot });
    },

    // The Signal Moment Shows Only Once Announced
    view: (game) => ({
        endsAt: null,
        round: game.round,
        roundStart: game.roundStart,
        signalAt: game.announced ? game.signalAt : null,
        endedAt: game.endedAt,
        reactions: game.reactions,
        early: game.early,
        totals: game.totals,
    }),

    control: () => pointer,

    // Clicks 250 To 650 Ms After Signal, Rarely Early
    bot: (view, { slot, now, luck }) => {
        if (view.endedAt !== null || slot in view.reactions || view.early.includes(slot)) return null;
        if (view.signalAt === null) return luck(`jump ${view.round}`) < 0.05 && now > view.roundStart + 1000 ? { click: true } : null;
        return now >= view.signalAt + 250 + luck(`react ${view.round}`) * 400 ? { click: true } : null;
    },

    draw: (context, view, page) => {
        const now = page.now;
        drawLayer(context, "quickDraw", "street", paintStreet);
        drawBuzzards(context, now);
        drawTumbleweed(context, 712, 17, 0.07, 300, now);
        drawLayer(context, "quickDrawFrame", "frame", paintFrame);
        drawRound(context, view.round, rounds);
        // The Lamp Turns Green On Every Page At Once
        const lit = view.signalAt === null ? 0 : ease((now - view.signalAt) / fadeFor);
        drawLantern(context, lit, now);
        drawBottles(context, view, now);
        drawTumbleweed(context, 880, 34, 0.15, 1500, now);
        const [before, after] = lampTexts(view, page.you);
        for (const [text, alpha, colour] of [
            [before, 1 - lit, page.you !== undefined && view.early.includes(page.you) ? colours.danger : colours.textSoft],
            [after, lit, colours.chrome],
        ] as const) {
            if (alpha <= 0) continue;
            context.globalAlpha = alpha;
            drawText(context, text, middle, lampY, { size: text.length > 5 ? sizes.heading : sizes.display, weight: 700, colour, align: "center" });
        }
        context.globalAlpha = 1;
        // Results As Cards After The Round, Fastest First
        const endedAt = view.endedAt;
        if (endedAt === null) return;
        const slots = [...Object.keys(view.reactions).map(Number).sort((first, second) => view.reactions[first] - view.reactions[second]), ...view.early];
        drawResultCards(
            context,
            slots.map((slot) => {
                const reacted = slot in view.reactions;
                const scored = reacted ? pointsOf(view.reactions, slot) : 0;
                const value = !reacted ? "Too Soon" : scored ? `${view.reactions[slot]}ms +${scored}` : `${view.reactions[slot]}ms`;
                return { slot, value, colour: !reacted ? colours.danger : scored ? colours.good : colours.text, scored: scored > 0, since: endedAt };
            }),
            page,
        );
    },

    outs: (view) => view.early,

    scoreOf: (view, slot) => String(view.totals[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.totals[slot] })),

    resultOf: (game, slot) => countText(game.totals[slot], "Point"),

    award: (game) => ({
        title: "Lightning",
        lines: ["Clicked before the light finished", "Fastest finger at the table"],
        lowest: true,
        entries: game.slots.filter((slot) => game.best[slot] !== undefined).map((slot) => ({ slot, value: game.best[slot]!, text: `${game.best[slot]}ms` })),
    }),
} satisfies MiniGame<QuickDrawGame, QuickDrawView>;

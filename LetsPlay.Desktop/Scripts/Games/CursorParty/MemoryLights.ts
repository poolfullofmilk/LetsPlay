import type { Control, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers, drawShape, looks } from "../Players.ts";
import { between as amid, seeded, whole } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { beam, block, disc, oak, pool, shadow, shape, stone, tuft, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawBoxes, drawGlow, drawLayer, drawRound, drawText, drawTimerIn, ease, fadeFor, pillHeight, pointerSize, pressFor, radii, shownFor, sizes, strokes, terrain, timerWidth } from "../Theme.ts";

// One Light Of The Sequence And When It Lights
export interface Light {
    pad: number;
    at: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

// Round Fields Keep The Last Round Until The Next Starts
export interface MemoryLightsGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    round: number;

    // One More Light Each Round, The Same For Everyone
    sequence: number[];
    lights: Light[];
    announced: number;
    litFor: number;
    playFrom: number;
    playUntil: number;
    endedAt: number | null;
    nextAt: number;

    // Right Pads This Round, And When The Last Arrived
    steps: BySlot;
    stepAt: SomeSlots;
    rounds: BySlot;
    taken: BySlot;
    longest: BySlot;

    // The Round Each Player Went Out In
    out: SomeSlots;
}

export interface MemoryLightsView {
    endsAt: number;
    music: boolean;
    round: number;
    lights: Light[];
    litFor: number;
    playFrom: number;
    playUntil: number;
    endedAt: number | null;
    hidden: boolean;
    steps: BySlot;
    stepAt: SomeSlots;
    rounds: BySlot;
    out: SomeSlots;
}

// What Your Page Shows Inside The Ring
interface Status {
    text: string;
    colour: string;
    hint?: string;
    steps?: number;
}

export const length = 60000;
export const pads = 6;
export const ringRadius = 300;
export const padRadius = 100;
export const firstLength = 3;

// Lit Shorter Each Round, Dark Between Two Lights
export const litLongest = 600;
export const litShortest = 450;
export const litStep = 25;
export const darkFor = 200;
export const leadIn = 600;

// Playback Takes 1.5 S A Light Plus 2 S Spare
export const stepFor = 1500;
export const spareFor = 2000;
export const restFor = 1000;

// A Round Starts Only If A Quick Playback Fits
export const briskFor = 500;

// Lights And Tones Announced Ahead, So Pages Show Them Together
export const lead = 150;

// The Wait For Clicks In Flight, As Long As The Board's Most Lag
export const grace = 150;
export const doubleFor = 300;
const flashFor = 300;
const shapeSize = 34;
const pointer: Control = { mode: "point" };

// The Ring Sits Midway Between The Notice And The Pills
export const middle: Point = { x: boardWidth / 2, y: 600 };

// Six Pads Clockwise From Upper Right, Clear Of The Hud
export const padSpots: Point[] = [...Array(pads).keys()].map((pad) => {
    const angle = ((pad - 1) * Math.PI) / 3;
    return { x: Math.round(middle.x + Math.cos(angle) * ringRadius), y: Math.round(middle.y + Math.sin(angle) * ringRadius) };
});

export const padAt = (point: Point) => padSpots.findIndex((spot) => Math.hypot(point.x - spot.x, point.y - spot.y) <= padRadius);
export const lightsIn = (round: number) => firstLength + round - 1;
export const litOf = (round: number) => Math.max(litShortest, litLongest - (round - 1) * litStep);

// From A Round's Start Until Its Last Light Goes Out
export const showFor = (round: number) => leadIn + lightsIn(round) * (litOf(round) + darkFor) - darkFor;

// Present And Not Out, Away Players Take No Part
const inPlay = (game: MemoryLightsGame) => game.slots.filter((slot) => !game.away?.has(slot) && game.out[slot] === undefined);
const between = (game: MemoryLightsGame) => game.round === 0 || game.endedAt !== null;

// Someone Left To Play, And Time Left To Play It
const nextFits = (game: MemoryLightsGame, now: number) => inPlay(game).length > 0 && now + showFor(game.round + 1) + lightsIn(game.round + 1) * briskFor <= game.endsAt;

// Hidden From Just Before Playback Until The Round Settles
const hiding = (game: MemoryLightsGame, now: number) => game.round > 0 && game.endedAt === null && now >= game.playFrom - lead;

const putOut = (game: MemoryLightsGame, slot: number, effects: Effect[]) => {
    game.out[slot] = game.round;
    effects.push({ kind: "sound", name: "out", slot });
};

const startRound = (game: MemoryLightsGame, now: number, effects: Effect[]) => {
    game.round += 1;
    // Never The Same Pad Twice Running
    while (game.sequence.length < lightsIn(game.round)) {
        const last = game.sequence.at(-1);
        game.sequence.push(last === undefined ? whole(game.random, 0, pads - 1) : (last + whole(game.random, 1, pads - 1)) % pads);
    }
    game.litFor = litOf(game.round);
    game.lights = game.sequence.map((pad, index) => ({ pad, at: Math.round(now + leadIn + index * (game.litFor + darkFor)) }));
    game.announced = 0;
    game.playFrom = Math.round(now + showFor(game.round));
    game.playUntil = game.playFrom + game.lights.length * stepFor + spareFor;
    game.endedAt = null;
    game.steps = Object.fromEntries(game.slots.map((slot) => [slot, 0]));
    game.stepAt = {};
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${game.lights.length} Lights` });
};

// Lit Over Its Span, Fading In And Out
const litAt = (age: number, span: number) => (age < 0 || age > span ? 0 : Math.min(ease(age / fadeFor), ease((span - age) / fadeFor)));

const statusOf = (view: MemoryLightsView, now: number, you: number | undefined): Status | null => {
    if (!view.round) return null;
    const steps = you === undefined ? undefined : view.steps[you];
    if (you !== undefined && view.out[you] !== undefined) return { text: "Out", colour: colours.danger, hint: "Watching the others" };
    if (steps === undefined || now < view.playFrom || (view.endedAt !== null && steps < view.lights.length)) return { text: "Watch", colour: colours.accent };
    if (steps >= view.lights.length) return { text: "Done", colour: colours.good, hint: view.endedAt === null ? "Waiting for the others" : undefined };
    return { text: "Your Turn", colour: colours.accent, steps };
};

const night = "#0b1233";
const pond = { across: 186, down: 178 };

const fern = (context: Paint, x: number, y: number, size: number) => {
    for (const lean of [-2.6, -2.1, -1.57, -1.04, -0.54]) {
        const tip = { x: x + Math.cos(lean) * 44 * size, y: y + Math.sin(lean) * 34 * size };
        context.strokeStyle = terrain.frond;
        context.lineCap = "round";
        context.lineWidth = 2.5 * size;
        context.beginPath();
        context.moveTo(x, y);
        context.quadraticCurveTo(x + Math.cos(lean) * 18 * size, y + Math.sin(lean) * 34 * size, tip.x, tip.y);
        for (let leaf = 2; leaf < 8; leaf++) {
            const share = leaf / 8;
            const [middleX, middleY] = [x + (tip.x - x) * share, y + (tip.y - y) * share - Math.sin(share * Math.PI) * 5 * size];
            for (const side of [-1, 1]) {
                context.moveTo(middleX, middleY);
                context.lineTo(middleX + side * (11 - leaf) * size, middleY + 3 * size);
            }
        }
        context.stroke();
    }
};

// A Great Old Trunk Rising Off The Board, Roots Spread
const trunk = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 74 * size);
    shape(context, terrain.timber, [
        [x - 34 * size, -10],
        [x - 40 * size, y - 60 * size],
        [x - 78 * size, y + 4 * size],
        [x - 26 * size, y - 8 * size],
        [x - 6 * size, y + 12 * size],
        [x + 20 * size, y - 8 * size],
        [x + 74 * size, y + 2 * size],
        [x + 40 * size, y - 62 * size],
        [x + 36 * size, -10],
    ]);
    shape(context, terrain.shadow, [
        [x + 8 * size, -10],
        [x + 12 * size, y - 50 * size],
        [x + 20 * size, y - 8 * size],
        [x + 74 * size, y + 2 * size],
        [x + 40 * size, y - 62 * size],
        [x + 36 * size, -10],
    ]);
    for (const [along, from] of [
        [-22, 90],
        [-8, 180],
        [22, 130],
    ]) block(context, terrain.shadow, x + along * size, y - from * size, 4 * size, 70 * size, 2);
    disc(context, terrain.moss, x - 30 * size, y - 22 * size, 16 * size, 7 * size, 0.7);
};

const door = (context: Paint, x: number, y: number) => {
    drawGlow(context, x, y - 14, 80, colours.warning);
    block(context, terrain.trunk, x - 13, y - 34, 26, 36, 13);
    block(context, colours.warning, x - 9, y - 29, 18, 30, 9);
    block(context, terrain.trunk, x - 1, y - 29, 2, 30, 0);
    disc(context, terrain.trunk, x + 4, y - 13, 1.6);
};

// Little Brown Toadstools, Never The Colour Of A Pad
const toadstool = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 12 * size);
    block(context, terrain.plaster, x - 4 * size, y - 16 * size, 8 * size, 16 * size, 3 * size);
    context.fillStyle = terrain.trunk;
    context.beginPath();
    context.arc(x, y - 14 * size, 15 * size, Math.PI, 0);
    context.fill();
    for (const [along, up] of [
        [-7, 19],
        [1, 24],
        [8, 18],
    ]) disc(context, terrain.plaster, x + along * size, y - up * size, 2.2 * size);
};

// The Clearing By Night, A Pond In Its Middle
const paintForest = (context: Paint) => {
    const random = seeded(47);
    wash(context, [terrain.jungle, terrain.thicket, terrain.jungle], 0, 0, boardWidth, boardHeight);
    // Leaves Massed Between The Trunks
    for (let leaf = 0; leaf < 260; leaf++) {
        const side = random();
        const spot = side < 0.5 ? { x: random() * boardWidth, y: random() * 150 } : { x: random() < 0.5 ? random() * 190 : boardWidth - random() * 190, y: random() * boardHeight };
        disc(context, alpha(random() < 0.4 ? terrain.crown : terrain.canopy, 0.5), spot.x, spot.y, amid(random, 26, 64), amid(random, 20, 46), amid(random, -0.6, 0.6));
    }
    const round = (reach: number): [x: number, y: number][] => Array.from({ length: 18 }, (_, corner) => [middle.x + Math.cos((corner * Math.PI) / 9) * reach * (1 + (corner % 3) * 0.05), middle.y + Math.sin((corner * Math.PI) / 9) * reach * 0.62 * (1 + ((corner + 1) % 3) * 0.05)]);
    pool(context, terrain.canopy, round(800));
    pool(context, terrain.crown, round(690));
    pool(context, alpha(terrain.grass, 0.7), round(560));
    for (let patch = 0; patch < 120; patch++) {
        const [angle, reach] = [random() * Math.PI * 2, amid(random, 200, 700)];
        tuft(context, random() < 0.5 ? terrain.frond : terrain.tuft, middle.x + Math.cos(angle) * reach, middle.y + Math.sin(angle) * reach * 0.62, amid(random, 0.7, 1.3));
    }

    // The Pond In Its Stones
    for (let pebble = 0; pebble < 34; pebble++) {
        const angle = (pebble * Math.PI) / 17;
        const [x, y] = [middle.x + Math.cos(angle) * (pond.across + 6), middle.y + Math.sin(angle) * (pond.down + 6)];
        disc(context, terrain.shadow, x + 3, y + 7, 21, 15);
        disc(context, pebble % 3 ? terrain.crag : terrain.rock, x, y, amid(random, 15, 22), amid(random, 11, 16), random());
    }
    disc(context, terrain.water, middle.x, middle.y, pond.across, pond.down);
    disc(context, alpha(colours.chrome, 0.3), middle.x, middle.y, pond.across, pond.down);
    disc(context, alpha(colours.chrome, 0.22), middle.x, middle.y + 10, pond.across - 26, pond.down - 30);
    for (const [x, y, size, turn] of [
        [-128, 84, 26, 0.4],
        [-96, 116, 18, 2],
        [126, -88, 24, 3.4],
        [142, 62, 16, 1.2],
        [-20, 152, 20, 4.4],
    ]) {
        context.fillStyle = terrain.leaf;
        context.beginPath();
        context.moveTo(middle.x + x, middle.y + y);
        context.ellipse(middle.x + x, middle.y + y, size, size * 0.66, 0, turn, turn + 5.6);
        context.fill();
        if (size > 23) disc(context, terrain.bloom, middle.x + x + 4, middle.y + y - 5, 7, 5);
    }

    for (const [x, y, size] of [
        [120, 330, 1.1],
        [1800, 360, 1.15],
        [372, 226, 0.8],
        [1560, 214, 0.85],
        [44, 720, 1.2],
        [1880, 760, 1.2],
        [716, 190, 0.6],
        [1216, 186, 0.6],
    ]) trunk(context, x, y, size);
    for (const [x, y, size] of [
        [230, 420, 1.5],
        [1690, 470, 1.5],
        [150, 900, 1.8],
        [1774, 936, 1.8],
        [520, 220, 1.2],
        [1400, 226, 1.3],
        [320, 1010, 1.5],
        [1590, 1030, 1.4],
        [60, 1060, 1.7],
        [1880, 1070, 1.7],
    ]) oak(context, x, y, size);
    for (const [x, y, size] of [
        [268, 560, 1.2],
        [1660, 620, 1.2],
        [330, 800, 1.1],
        [1600, 840, 1.1],
        [470, 960, 1.2],
        [1450, 980, 1.2],
        [960, 1010, 1.1],
        [760, 1030, 0.9],
        [1160, 1026, 0.9],
    ]) fern(context, x, y, size);
    for (const [x, y, size] of [
        [420, 420, 1],
        [1500, 400, 1.2],
        [384, 700, 1.3],
        [1530, 740, 1],
        [840, 960, 0.9],
    ]) stone(context, "cove", x, y, size);

    for (const [x, y, size] of [
        [300, 470, 1.2],
        [322, 482, 0.8],
        [1570, 520, 1.3],
        [1598, 530, 0.9],
        [560, 996, 1.1],
        [1330, 990, 1.2],
        [1356, 1000, 0.8],
        [600, 250, 0.9],
        [1290, 240, 0.8],
        [420, 850, 0.9],
    ]) toadstool(context, x, y, size);

    // Night Falls Over It All, Then What Glows In It
    context.fillStyle = alpha(night, 0.52);
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (const [from, to] of [
        [700, 560],
        [1020, 960],
        [1330, 1420],
    ]) beam(context, terrain.cap, 0.11, [from, 0], [to, 900], 60, 330);
    disc(context, alpha(terrain.cap, 0.12), middle.x + 70, middle.y - 112, 34, 20);
    door(context, 124, 336);
    door(context, 1796, 366);
    vignette(context, 0.42);
};

// Fireflies Wander And Blink, Rings Widen On The Pond
const drawNightLife = (context: Paint, now: number) => {
    context.strokeStyle = alpha(terrain.cap, 0.1);
    context.lineWidth = strokes.hair;
    for (const [x, y, late] of [
        [-70, -90, 0],
        [80, 96, 0.5],
    ]) {
        const share = (now / 5200 + late) % 1;
        context.globalAlpha = 1 - share;
        context.beginPath();
        context.ellipse(middle.x + x, middle.y + y, 8 + share * 60, 5 + share * 38, 0, 0, Math.PI * 2);
        context.stroke();
    }
    context.globalAlpha = 1;
    for (let fly = 0; fly < 30; fly++) {
        const blink = Math.max(0, Math.sin(now / 700 + fly * 1.9));
        if (!blink) continue;
        const angle = fly * 2.4;
        const x = middle.x + Math.cos(angle) * (420 + (fly % 5) * 108) + Math.sin(now / 1900 + fly) * 34;
        const y = middle.y - 40 + Math.sin(angle) * (290 + (fly % 4) * 52) + Math.cos(now / 1500 + fly * 2) * 24;
        disc(context, alpha(colours.warning, 0.13 * blink), x, y, 9);
        disc(context, alpha(colours.warning, 0.9 * blink), x, y, 2.4);
    }
};

// Pale Warts Round Each Cap, Clear Of The Shape
const wartRandom = seeded(9);
const warts = padSpots.map(() => Array.from({ length: 7 }, (_, wart) => ({ angle: (wart * Math.PI) / 3.5 + amid(wartRandom, -0.3, 0.3), reach: amid(wartRandom, 68, 80), size: wart % 2 ? amid(wartRandom, 5, 8) : amid(wartRandom, 10, 14) })));

// A Mushroom From Above, Glowing Far Round Itself Once Lit
const drawPad = (context: Paint, pad: number, lit: number, hover: number) => {
    const { x, y } = padSpots[pad];
    const look = looks[pad];
    // Its Stem In The Cap's Shade, Standing In Grass
    disc(context, alpha(colours.chrome, alphas.faded), x + 8, y + 112, 74, 18);
    shape(context, terrain.capShade, [
        [x - 24, y + 60],
        [x + 24, y + 60],
        [x + 32, y + 122],
        [x - 32, y + 122],
    ]);
    shape(context, alpha(night, 0.62 - 0.3 * lit), [
        [x - 24, y + 60],
        [x + 24, y + 60],
        [x + 33, y + 123],
        [x - 33, y + 123],
    ]);
    for (const side of [-34, -8, 22, 42]) tuft(context, terrain.pine, x + side, y + 126, 1.1);
    disc(context, alpha(colours.chrome, 0.3), x + 4, y + 9, padRadius, padRadius);
    if (lit > 0) {
        context.globalAlpha = lit;
        for (const reach of [padRadius * 2.7, padRadius * 1.9]) drawGlow(context, x, y, reach, look.colour);
        context.globalAlpha = 1;
    }
    disc(context, colours.surface, x, y, padRadius);
    disc(context, alpha(look.colour, 0.3 + 0.14 * hover + 0.7 * lit * (0.7 - 0.14 * hover)), x, y, padRadius);
    disc(context, alpha(look.colour, 0.16 + 0.3 * lit), x - 6, y - 10, padRadius * 0.82);
    // Its Lower Rim Turns Away From The Light
    context.beginPath();
    context.arc(x, y, padRadius, 0, Math.PI * 2);
    context.ellipse(x - 5, y - 9, padRadius * 0.95, padRadius * 0.93, 0, 0, Math.PI * 2, true);
    context.fillStyle = alpha(colours.chrome, 0.34 * (1 - lit * 0.6));
    context.fill();
    context.fillStyle = alpha("#ffffff", 0.2 + 0.5 * lit);
    context.beginPath();
    for (const { angle, reach, size } of warts[pad]) {
        const [spotX, spotY] = [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
        context.moveTo(spotX + size, spotY);
        context.arc(spotX, spotY, size, 0, Math.PI * 2);
    }
    context.fill();
    // A Sheen Along Its Upper Edge
    context.strokeStyle = alpha("#ffffff", 0.14 + 0.3 * lit);
    context.lineWidth = strokes.ring;
    context.lineCap = "round";
    context.beginPath();
    context.arc(x, y, padRadius - 7, -2.75, -1.9);
    context.stroke();
    // The Shape Turns Dark As It Lights, Never Colour Alone
    drawShape(context, look.shape, x, y, shapeSize, look.colour, 1 - lit);
    drawShape(context, look.shape, x, y, shapeSize, colours.chrome, lit);
};

// Spores Rise From A Lit Cap, Light On The Water
const drawSpores = (context: Paint, pad: number, lit: number, now: number) => {
    const { x, y } = padSpots[pad];
    for (let spore = 0; spore < 12; spore++) {
        const rise = (now / 1500 + spore * 0.29) % 1;
        disc(context, alpha(looks[pad].colour, lit * (1 - rise)), x + Math.sin(spore * 2.4) * 92 + Math.sin(rise * 5 + spore) * 10, y + 30 - rise * 170, 4 * (1 - rise * 0.5));
    }
    context.save();
    context.beginPath();
    context.ellipse(middle.x, middle.y, pond.across - 4, pond.down - 4, 0, 0, Math.PI * 2);
    context.clip();
    context.globalAlpha = lit;
    drawGlow(context, middle.x + (x - middle.x) * 0.5, middle.y + (y - middle.y) * 0.5, 130, looks[pad].colour);
    context.restore();
};

const drawMiddle = (context: Paint, view: MemoryLightsView, now: number, status: Status | null) => {
    if (!status) return;
    drawRound(context, view.round);
    const steps = status.steps;
    // Your Turn Fades In As Playback Opens
    context.globalAlpha = steps === undefined ? 1 : ease((now - view.playFrom) / fadeFor);
    drawText(context, status.text, middle.x, middle.y - 56, { size: sizes.heading, weight: 700, colour: status.colour, align: "center" });
    if (status.hint) drawText(context, status.hint, middle.x, middle.y, { size: sizes.body, colour: colours.textSoft, align: "center" });
    if (steps === undefined) return;
    // Your Right Pads As Dots, Then The Time Left
    view.lights.forEach((light, index) => {
        context.beginPath();
        context.arc(middle.x + (index - (view.lights.length - 1) / 2) * 28, middle.y, 7, 0, Math.PI * 2);
        context.fillStyle = index < steps ? colours.accent : colours.lineStrong;
        context.fill();
    });
    const width = timerWidth(context);
    const box = { x: middle.x - width / 2, y: middle.y + 32, width, height: pillHeight, radius: radii.pill };
    drawBoxes(context, [box]);
    drawTimerIn(context, box, Math.min(view.playUntil, view.endsAt) - now);
    context.globalAlpha = 1;
};

export default {
    id: "memoryLights",
    title: "Memory Lights",
    rule: "Watch the lights, then play them back",
    blurb: "Play the lights back in order",
    track: "think",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        round: 0,
        sequence: [],
        lights: [],
        announced: 0,
        litFor: litLongest,
        playFrom: 0,
        playUntil: 0,
        endedAt: null,
        nextAt: goAt,
        steps: {},
        stepAt: {},
        rounds: Object.fromEntries(slots.map((slot) => [slot, 0])),
        taken: Object.fromEntries(slots.map((slot) => [slot, 0])),
        longest: Object.fromEntries(slots.map((slot) => [slot, 0])),
        out: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        if (between(game)) {
            if (now >= game.nextAt && nextFits(game, now)) startRound(game, now, effects);
            return;
        }
        // Each Tone Goes Out With Its Light, Played Together
        for (; game.announced < game.lights.length && game.lights[game.announced].at - lead <= now; game.announced++) {
            effects.push({ kind: "sound", name: `pad${game.lights[game.announced].pad}`, at: game.lights[game.announced].at });
        }
        if (now < game.playFrom) return;
        // Finishing Early Waits, Too Slow Is Out After The Grace
        const waiting = inPlay(game).filter((slot) => (game.steps[slot] ?? 0) < game.lights.length);
        if (waiting.length && now < game.playUntil + grace) return;
        for (const slot of waiting) putOut(game, slot, effects);
        game.endedAt = Math.round(now);
        game.nextAt = game.endedAt + restFor;
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || between(game) || !game.slots.includes(slot) || game.out[slot] !== undefined) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        const step = game.steps[slot] ?? 0;
        if (seen < game.playFrom || seen >= Math.min(game.playUntil, game.endsAt) || step >= game.lights.length) return;
        const pad = padAt(message);
        // A Double Click On The Pad Just Pressed Is One Press, The Sequence Never Repeats A Pad
        if (pad < 0 || (step > 0 && pad === game.lights[step - 1].pad && now - (game.stepAt[slot] ?? -Infinity) < doubleFor)) return;
        if (pad !== game.lights[step].pad) {
            putOut(game, slot, effects);
            return;
        }
        game.steps[slot] = step + 1;
        game.stepAt[slot] = Math.round(now);
        effects.push({ kind: "sound", name: `pad${pad}`, slot });
        if (step + 1 < game.lights.length) return;
        // Timed From The Moment Playback Opened
        game.rounds[slot] += 1;
        game.taken[slot] += Math.round(seen - game.playFrom);
        game.longest[slot] = game.lights.length;
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        // The Tones Need Silence, So The Music Rests
        music: false,
        round: game.round,
        // Only Lights Announced So Far, Never The Rest
        lights: game.lights.filter((light) => light.at - lead <= now),
        litFor: game.litFor,
        playFrom: game.playFrom,
        playUntil: game.playUntil,
        endedAt: game.endedAt,
        hidden: hiding(game, now),
        steps: game.steps,
        stepAt: game.stepAt,
        rounds: game.rounds,
        out: game.out,
    }),

    // Nobody Copies: Every Pointer Hidden While Playing Back
    marks: (game, now) => (hiding(game, now) ? Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])) : {}),

    control: () => pointer,

    // Replays Lights At Human Pace, Sometimes Forgetting One
    bot: (view, { slot, now, luck }) => {
        const step = view.steps[slot] ?? 0;
        if (view.out[slot] !== undefined || view.endedAt !== null || now < view.playFrom || now >= view.playUntil || step >= view.lights.length) return null;
        if (now < (view.stepAt[slot] ?? view.playFrom) + 300 + luck(`pace ${view.round} ${step}`) * 500) return null;
        const forgot = luck(`recall ${view.round} ${step}`) > 0.97 - view.round * 0.015;
        const pad = forgot ? (view.lights[step].pad + 1 + Math.floor(luck(`slip ${view.round} ${step}`) * (pads - 1))) % pads : view.lights[step].pad;
        return { x: padSpots[pad].x, y: padSpots[pad].y, click: true };
    },

    draw: (context, view, page) => {
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        const status = statusOf(view, page.now, you);
        // Lit By The Show, Then By Your Own Right Pads
        const lit = padSpots.map(() => 0);
        for (const light of view.lights) lit[light.pad] = Math.max(lit[light.pad], litAt(page.now - light.at, view.litFor));
        const stepAt = you === undefined ? undefined : view.stepAt[you];
        const last = view.lights[(you === undefined ? 0 : (view.steps[you] ?? 0)) - 1];
        if (last && stepAt !== undefined) lit[last.pad] = Math.max(lit[last.pad], litAt(page.now - stepAt, flashFor));
        const hovered = status?.steps !== undefined && spot ? padAt(spot) : -1;
        const hover = ease(shownFor("memoryLights", hovered >= 0 ? hovered : null, page.now) / pressFor);
        drawLayer(context, "memoryLights", "forest", paintForest);
        drawNightLife(context, page.now);
        padSpots.forEach((pad, index) => drawPad(context, index, lit[index], index === hovered ? hover : 0));
        lit.forEach((light, pad) => {
            if (light > 0) drawSpores(context, pad, light, page.now);
        });
        drawMiddle(context, view, page.now, status);
        // Every Pointer Is Hidden, So Yours Is Drawn Here
        if (view.hidden && spot && you !== undefined) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    outs: (view) => Object.keys(view.out).map(Number),

    scoreOf: (view, slot) => (view.out[slot] !== undefined ? "Out" : String(view.rounds[slot] ?? 0)),

    // Time Is Up, Everyone Is Out, Or No Round Fits
    done: (game, now) => now >= game.endsAt + grace || (between(game) && now >= game.nextAt && !nextFits(game, now)),

    // Rounds First, Then Less Time, Never Worth A Round
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.rounds[slot] * length - game.taken[slot] })),

    resultOf: (game, slot) => countText(game.rounds[slot], "Round"),

    award: (game) => ({
        title: "Elephant",
        lines: ["Never forgets a light", "A memory like a vault"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] > 0).map((slot) => ({ slot, value: game.longest[slot], text: `${game.longest[slot]} Lights` })),
    }),
} satisfies MiniGame<MemoryLightsGame, MemoryLightsView>;

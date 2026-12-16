// The Cartoon Touch Every Game Shares
import type { Point } from "./Contract.ts";
import { boardHeight, boardWidth } from "./Theme.ts";

type Paint = CanvasRenderingContext2D;

const clock = () => performance.now();

// A Steady Number From 0 To 1 For Each Seed
const steady = (seed: number): number => {
    const wave = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return wave - Math.floor(wave);
};

// Over Its Mark Once, Then Settled
export const bounceIn = (share: number): number => {
    const left = Math.min(1, Math.max(0, share)) - 1;
    return 1 + 2.7 * left ** 3 + 1.7 * left ** 2;
};

const blob = (context: Paint, colour: string, x: number, y: number, wide: number, high = wide, turn = 0) => {
    context.fillStyle = colour;
    context.beginPath();
    context.ellipse(x, y, wide, high, turn, 0, Math.PI * 2);
    context.fill();
};

const outline = (context: Paint, colour: string, points: readonly (readonly [x: number, y: number])[]) => {
    context.fillStyle = colour;
    context.beginPath();
    for (const [x, y] of points) context.lineTo(x, y);
    context.closePath();
    context.fill();
};

// Two Eyes That Blink And Look Where They Go
export interface Gaze {
    angle?: number;
    hurt?: boolean;
}

export const drawFace = (context: Paint, slot: number, x: number, y: number, size: number, gaze: Gaze = {}): void => {
    const now = clock() + slot * 733;
    const open = now % 3400 < 130 ? 0.12 : 1;
    const look = gaze.angle === undefined ? { x: Math.sin(now / 1900) * 0.3, y: Math.cos(now / 2700) * 0.2 } : { x: Math.cos(gaze.angle) * 0.5, y: Math.sin(gaze.angle) * 0.5 };
    const reach = size * 0.27;
    for (const side of [-1, 1]) {
        const eyeX = x + side * size * 0.34;
        if (gaze.hurt) {
            // Two Little Crosses While Dizzy
            context.strokeStyle = "#1b1b20";
            context.lineWidth = Math.max(1.5, size * 0.12);
            context.lineCap = "round";
            context.beginPath();
            for (const lean of [-1, 1]) {
                context.moveTo(eyeX - reach * 0.6, y - reach * 0.6 * lean);
                context.lineTo(eyeX + reach * 0.6, y + reach * 0.6 * lean);
            }
            context.stroke();
            continue;
        }
        blob(context, "#1b1b20", eyeX, y, reach + size * 0.06, (reach * 1.2 + size * 0.06) * open);
        blob(context, "#ffffff", eyeX, y, reach, reach * 1.2 * open);
        if (open === 1) blob(context, "#1b1b20", eyeX + look.x * reach, y + look.y * reach, reach * 0.52);
    }
};

// Hats, Each Drawn Around The Top Of A Head
export const hats = ["None", "Cap", "Top Hat", "Crown", "Party Hat", "Cowboy", "Wizard", "Halo", "Chef", "Horns"];

const brims: ((context: Paint, size: number) => void)[] = [
    () => {},
    (context, size) => {
        context.fillStyle = "#ef4444";
        context.beginPath();
        context.arc(0, 0, size * 0.75, Math.PI, 0);
        context.fill();
        blob(context, "#b91c1c", size * 0.72, -size * 0.04, size * 0.6, size * 0.15);
        blob(context, "#fde047", 0, -size * 0.75, size * 0.13);
    },
    (context, size) => {
        blob(context, "#111827", 0, 0, size, size * 0.2);
        context.fillStyle = "#1f2937";
        context.fillRect(-size * 0.6, -size * 1.15, size * 1.2, size * 1.15);
        context.fillStyle = "#ef4444";
        context.fillRect(-size * 0.6, -size * 0.36, size * 1.2, size * 0.24);
    },
    (context, size) => {
        outline(context, "#fbbf24", [[-size * 0.8, 0], [-size * 0.9, -size * 0.85], [-size * 0.42, -size * 0.42], [0, -size], [size * 0.42, -size * 0.42], [size * 0.9, -size * 0.85], [size * 0.8, 0]]);
        for (const side of [-1, 0, 1]) blob(context, side ? "#ef4444" : "#38bdf8", side * size * 0.45, -size * 0.16, size * 0.12);
    },
    (context, size) => {
        outline(context, "#ec4899", [[-size * 0.6, 0], [0, -size * 1.4], [size * 0.6, 0]]);
        outline(context, "#fde047", [[-size * 0.43, -size * 0.4], [-size * 0.26, -size * 0.8], [size * 0.26, -size * 0.8], [size * 0.43, -size * 0.4]]);
        blob(context, "#22d3ee", 0, -size * 1.4, size * 0.24);
    },
    (context, size) => {
        blob(context, "#92400e", 0, 0, size * 1.3, size * 0.24);
        blob(context, "#b45309", 0, -size * 0.32, size * 0.64, size * 0.5);
        context.fillStyle = "#fde68a";
        context.fillRect(-size * 0.62, -size * 0.28, size * 1.24, size * 0.14);
    },
    (context, size) => {
        blob(context, "#4338ca", 0, 0, size * 1.1, size * 0.22);
        outline(context, "#6366f1", [[-size * 0.66, 0], [size * 0.28, -size * 1.65], [size * 0.66, 0]]);
        blob(context, "#fde047", size * 0.05, -size * 0.6, size * 0.15);
        blob(context, "#fde047", size * 0.28, -size * 1.65, size * 0.13);
    },
    (context, size) => {
        context.strokeStyle = "#fde047";
        context.lineWidth = size * 0.2;
        context.beginPath();
        context.ellipse(0, -size * 0.5, size * 0.75, size * 0.24, 0, 0, Math.PI * 2);
        context.stroke();
    },
    (context, size) => {
        for (const [x, y] of [[-0.46, -0.72], [0.46, -0.72], [0, -0.95]]) blob(context, "#ffffff", x * size, y * size, size * 0.46);
        context.fillStyle = "#e5e7eb";
        context.fillRect(-size * 0.62, -size * 0.6, size * 1.24, size * 0.6);
    },
    (context, size) => {
        for (const side of [-1, 1]) outline(context, "#f8fafc", [[side * size * 0.3, 0], [side * size * 1.05, -size * 0.95], [side * size * 0.85, size * 0.12]]);
        blob(context, "#78716c", 0, 0, size * 0.7, size * 0.22);
    },
];

export const drawHat = (context: Paint, hat: number, x: number, y: number, size: number): void => {
    if (!brims[hat] || !hat) return;
    context.save();
    context.translate(x, y);
    context.rotate(Math.sin(clock() / 430 + x) * 0.06 - 0.08);
    brims[hat](context, size);
    context.restore();
};

// Trails, Little Things Left Behind Whoever Moves
export const trails = ["None", "Stars", "Hearts", "Bubbles", "Fire", "Rainbow", "Snow", "Confetti"];
const bright = ["#f43f5e", "#f97316", "#facc15", "#22c55e", "#38bdf8", "#a855f7"];
const trailFor = 700;
const trailStep = 16;

interface Crumb extends Point {
    at: number;
    number: number;
}
const paths = new Map<number, { last: Point; count: number; crumbs: Crumb[] }>();

const starAt = (context: Paint, colour: string, x: number, y: number, reach: number, turn: number) =>
    outline(
        context,
        colour,
        Array.from({ length: 10 }, (_, corner) => {
            const far = corner % 2 ? reach * 0.45 : reach;
            return [x + Math.cos(turn + (corner * Math.PI) / 5) * far, y + Math.sin(turn + (corner * Math.PI) / 5) * far] as const;
        }),
    );

const heartAt = (context: Paint, colour: string, x: number, y: number, reach: number) => {
    for (const side of [-1, 1]) blob(context, colour, x + side * reach * 0.42, y - reach * 0.25, reach * 0.55);
    outline(context, colour, [[x - reach * 0.9, y - reach * 0.02], [x + reach * 0.9, y - reach * 0.02], [x, y + reach]]);
};

// Drawn Under Everyone, Forgets Whoever Jumped Or Went
export const drawTrailOf = (context: Paint, slot: number, trail: number, spot: Point, size: number): void => {
    if (!trail) return;
    const now = clock();
    const path = paths.get(slot) ?? { last: { ...spot }, count: 0, crumbs: [] };
    paths.set(slot, path);
    const moved = Math.hypot(spot.x - path.last.x, spot.y - path.last.y);
    if (moved > 300) path.last = { x: spot.x, y: spot.y };
    else if (moved >= trailStep) {
        path.crumbs.push({ x: path.last.x, y: path.last.y, at: now, number: path.count++ });
        path.last = { x: spot.x, y: spot.y };
    }
    path.crumbs = path.crumbs.filter((crumb) => now - crumb.at < trailFor).slice(-40);
    const base = context.globalAlpha;
    for (const { x, y, at, number } of path.crumbs) {
        const share = (now - at) / trailFor;
        const [one, other] = [steady(number + 1) - 0.5, steady(number + 57) - 0.5];
        const [driftX, driftY] = [x + one * size * 1.4, y + other * size * 1.4];
        const reach = size * (0.5 + 0.25 * one) * (1 - share * 0.6);
        context.globalAlpha = base * (1 - share) * 0.85;
        if (trail === 1) starAt(context, "#fde047", driftX, driftY, reach, number + share * 3);
        else if (trail === 2) heartAt(context, "#fb7185", driftX, driftY - share * 24, reach);
        else if (trail === 3) {
            context.strokeStyle = "#bae6fd";
            context.lineWidth = 2;
            context.beginPath();
            context.arc(driftX, driftY - share * 34, reach, 0, Math.PI * 2);
            context.stroke();
        } else if (trail === 4) blob(context, share < 0.3 ? "#fde047" : share < 0.6 ? "#fb923c" : "#ef4444", driftX, driftY - share * 20, reach * 1.1);
        else if (trail === 5) bright.forEach((colour, band) => blob(context, colour, x, y + (band - 2.5) * size * 0.24, size * 0.36, size * 0.13));
        else if (trail === 6) blob(context, "#ffffff", driftX, driftY + share * 20, reach * 0.6);
        else {
            context.save();
            context.translate(driftX, driftY + share * 26);
            context.rotate(number + share * 6);
            context.fillStyle = bright[number % bright.length];
            context.fillRect(-reach * 0.6, -reach * 0.3, reach * 1.2, reach * 0.6);
            context.restore();
        }
    }
    context.globalAlpha = base;
};

// Stars And Dots Flying Out, share From 0 To 1
export const drawBurst = (context: Paint, x: number, y: number, reach: number, colour: string, share: number, pieces = 12): void => {
    if (share <= 0 || share >= 1) return;
    const base = context.globalAlpha;
    const out = 1 - (1 - share) ** 3;
    context.globalAlpha = base * (1 - share);
    for (let piece = 0; piece < pieces; piece++) {
        const angle = (piece / pieces) * Math.PI * 2 + steady(piece) * 0.5;
        const far = reach * out * (0.6 + steady(piece + 9) * 0.4);
        const [pieceX, pieceY] = [x + Math.cos(angle) * far, y + Math.sin(angle) * far + share * share * reach * 0.3];
        if (piece % 2) starAt(context, "#fde047", pieceX, pieceY, reach * 0.12, angle + share * 5);
        else blob(context, colour, pieceX, pieceY, reach * 0.07);
    }
    context.globalAlpha = base;
};

// What Drifts Through The Air Of Each Mini Game
type Air = "petals" | "leaves" | "bubbles" | "snow" | "paper" | "fireflies" | "embers" | "glitter" | "notes" | "steam";
const airs: { [game: string]: Air | undefined } = {
    fruitSlice: "petals",
    sumoRing: "petals",
    statues: "petals",
    cursorTag: "petals",
    sheepdog: "leaves",
    kingOfTheHill: "leaves",
    blindStop: "leaves",
    glassBridge: "leaves",
    headCount: "petals",
    steadyHand: "leaves",
    oddOneOut: "bubbles",
    slalom: "snow",
    thinIce: "snow",
    slideShot: "snow",
    colorCall: "paper",
    targetRush: "paper",
    goldenGoal: "paper",
    wallBall: "paper",
    spinJump: "paper",
    lapDash: "paper",
    hoops: "paper",
    paintGrab: "paper",
    loneWolf: "fireflies",
    memoryLights: "fireflies",
    caveFlight: "fireflies",
    mazeRace: "fireflies",
    cupShuffle: "embers",
    shortFuse: "embers",
    quickDraw: "embers",
    cashOut: "embers",
    beatDrop: "notes",
    musicalChairs: "notes",
    wordTrap: "notes",
    orderUp: "steam",
    fairShare: "steam",
    pipeRush: "steam",
};

const wrap = (value: number, most: number) => ((value % most) + most) % most;

// Small And Soft, So It Never Hides What Counts
export const drawAir = (context: Paint, game: string | null, now: number): void => {
    const air = airs[game ?? ""] ?? "glitter";
    const rising = air === "bubbles" || air === "embers" || air === "notes" || air === "steam";
    const base = context.globalAlpha;
    for (let piece = 0; piece < 30; piece++) {
        const [home, height, pace, own] = [steady(piece), steady(piece + 40), steady(piece + 80), steady(piece + 120)];
        const speed = (air === "glitter" || air === "fireflies" ? 6 : 34 + pace * 46) * (rising ? -1 : 1);
        const x = wrap(home * 2000 + Math.sin(now / 1400 + own * 6) * 40 + (rising ? 0 : now * 0.016), 2000) - 40;
        const y = wrap(height * 1180 + (now / 1000) * speed, 1180) - 50;
        const reach = 5 + own * 6;
        const turn = now / 900 + own * 6;
        const twinkle = 0.5 + 0.5 * Math.sin(now / 480 + own * 9);
        context.globalAlpha = base * 0.5;
        if (air === "petals") blob(context, own < 0.5 ? "#fbcfe8" : "#f9a8d4", x, y, reach, reach * (0.35 + 0.3 * twinkle), turn);
        else if (air === "leaves") blob(context, ["#a3e635", "#facc15", "#fb923c"][piece % 3], x, y, reach * 1.2, reach * (0.3 + 0.3 * twinkle), turn);
        else if (air === "bubbles") {
            context.strokeStyle = "#cffafe";
            context.lineWidth = 2;
            context.beginPath();
            context.arc(x, y, reach * 1.2, 0, Math.PI * 2);
            context.stroke();
            blob(context, "#ffffff", x - reach * 0.4, y - reach * 0.4, reach * 0.25);
        } else if (air === "snow") blob(context, "#ffffff", x, y, reach * 0.7);
        else if (air === "paper") {
            context.save();
            context.translate(x, y);
            context.rotate(turn);
            context.fillStyle = bright[piece % bright.length];
            context.fillRect(-reach, -reach * 0.5 * twinkle, reach * 2, reach * twinkle);
            context.restore();
        } else if (air === "embers") {
            context.globalAlpha = base * 0.7 * twinkle;
            blob(context, own < 0.5 ? "#fdba74" : "#fde047", x, y, reach * 0.45);
        } else if (air === "steam") {
            context.globalAlpha = base * 0.06;
            blob(context, "#ffffff", x, y, reach * 8, reach * 6);
        } else if (air === "notes") {
            context.strokeStyle = bright[piece % bright.length];
            context.lineWidth = 3;
            blob(context, bright[piece % bright.length], x, y, reach * 0.8, reach * 0.6, -0.4);
            context.beginPath();
            context.moveTo(x + reach * 0.7, y);
            context.lineTo(x + reach * 0.7, y - reach * 2.4);
            context.lineTo(x + reach * 1.6, y - reach * 1.9);
            context.stroke();
        } else {
            context.globalAlpha = base * 0.75 * twinkle;
            const colour = air === "fireflies" ? "#d9f99d" : "#fef9c3";
            if (air === "fireflies") blob(context, colour, x, y, reach * 0.5);
            else starAt(context, colour, x, y, reach * twinkle, 0);
        }
    }
    context.globalAlpha = base;
};

// Big Sounds Shake The Board, Unless Motion Is Unwanted
const jolts: { [sound: string]: number | undefined } = { boom: 14, thunder: 14, out: 9, crash: 10, snap: 7, hit: 4 };
let jolt = { at: -Infinity, power: 0 };
const joltFor = 420;

export const shakeFor = (sound: string, delay: number): void => {
    const power = jolts[sound];
    if (power) jolt = { at: clock() + Math.max(0, delay), power };
};

export const shakeNow = (): Point => {
    const share = (clock() - jolt.at) / joltFor;
    if (share < 0 || share >= 1 || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return { x: 0, y: 0 };
    const power = jolt.power * (1 - share) ** 2;
    return { x: Math.sin(share * 42) * power, y: Math.cos(share * 35) * power };
};

// Keys 1 To 6, In Their Order On The Keyboard
export const emotes = ["😂", "😭", "😡", "👏", "😱", "❤️"];
export const emoteFor = 2400;

export const drawEmote = (context: Paint, emote: number, x: number, y: number, size: number, age: number): void => {
    if (!emotes[emote] || age < 0 || age >= emoteFor) return;
    const base = context.globalAlpha;
    context.save();
    context.globalAlpha = base * Math.min(1, (emoteFor - age) / 300);
    context.translate(x, y - Math.abs(Math.sin(age / 260)) * size * 0.16);
    context.rotate(Math.sin(age / 190) * 0.14);
    const grown = bounceIn(age / 320);
    context.scale(grown, grown);
    blob(context, "rgba(0, 0, 0, 0.3)", size * 0.07, size * 0.1, size * 0.74);
    blob(context, "#ffffff", 0, 0, size * 0.74);
    context.font = `${size}px "Segoe UI Emoji", sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#000000";
    context.fillText(emotes[emote], 0, size * 0.06);
    context.restore();
};

// Rays Turning Behind A Winner, In Their Colour
export const drawRays = (context: Paint, x: number, y: number, colour: string, now: number): void => {
    const reach = boardWidth;
    for (let ray = 0; ray < 14; ray++) {
        const angle = (ray / 14) * Math.PI * 2 + now / 2600;
        outline(context, ray % 2 ? colour : "#ffffff", [[x, y], [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach], [x + Math.cos(angle + 0.22) * reach, y + Math.sin(angle + 0.22) * reach]]);
    }
};

// Paper Shot Up From Both Lower Corners, Falling Back Down
export const drawConfetti = (context: Paint, colours: readonly string[], age: number): void => {
    const seconds = age / 1000;
    for (let paper = 0; paper < 110; paper++) {
        const side = paper % 2 ? 1 : -1;
        const [wide, high, own] = [steady(paper + 3), steady(paper + 203), steady(paper + 403)];
        const x = boardWidth / 2 + side * boardWidth * 0.5 - side * (250 + wide * 900) * seconds * (1 - 0.12 * seconds);
        const y = boardHeight - (900 + high * 700) * seconds + 560 * seconds * seconds;
        context.save();
        context.translate(x, y);
        context.rotate(own * 6 + seconds * 7 * side);
        context.fillStyle = colours[paper % colours.length];
        context.fillRect(-11, -6 * Math.cos(seconds * 9 + own * 6), 22, 12 * Math.cos(seconds * 9 + own * 6));
        context.restore();
    }
};

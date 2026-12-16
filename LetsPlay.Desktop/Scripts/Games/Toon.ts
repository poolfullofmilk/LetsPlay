import type { Point } from "./Contract.ts";
import { clamp } from "./Geometry.ts";
import { traceSoft } from "./Outline.ts";
import { boardHeight, boardWidth, depths, drawShadowOf } from "./Theme.ts";

type Paint = CanvasRenderingContext2D;

const clock = () => performance.now();

const steady = (seed: number): number => {
    const wave = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return wave - Math.floor(wave);
};

export const bounceIn = (share: number): number => {
    const left = clamp(share, 0, 1) - 1;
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
    traceSoft(context, points, 3);
    context.fill();
};

const slab = (context: Paint, colour: string, x: number, y: number, wide: number, high: number, radius = Math.min(wide, high) * 0.4) => {
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(x, y, wide, high, radius);
    context.fill();
};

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
        slab(context, "#1f2937", -size * 0.6, -size * 1.15, size * 1.2, size * 1.15, size * 0.2);
        slab(context, "#ef4444", -size * 0.6, -size * 0.36, size * 1.2, size * 0.24, 0);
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
        slab(context, "#fde68a", -size * 0.62, -size * 0.28, size * 1.24, size * 0.14);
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
        slab(context, "#e5e7eb", -size * 0.62, -size * 0.6, size * 1.24, size * 0.6, size * 0.16);
    },
    (context, size) => {
        for (const side of [-1, 1]) outline(context, "#f8fafc", [[side * size * 0.3, 0], [side * size * 1.05, -size * 0.95], [side * size * 0.85, size * 0.12]]);
        blob(context, "#78716c", 0, 0, size * 0.7, size * 0.22);
    },
    (context, size) => {
        outline(context, "#b45309", [[-size * 0.98, size * 0.12], [-size * 1.16, -size * 1.12], [-size * 0.5, -size * 0.6], [0, -size * 1.42], [size * 0.5, -size * 0.6], [size * 1.16, -size * 1.12], [size * 0.98, size * 0.12]]);
        outline(context, "#ffd24a", [[-size * 0.88, size * 0.04], [-size * 1.04, -size * 0.98], [-size * 0.5, -size * 0.48], [0, -size * 1.24], [size * 0.5, -size * 0.48], [size * 1.04, -size * 0.98], [size * 0.88, size * 0.04]]);
        for (const [along, up] of [[-1.08, -1.1], [0, -1.38], [1.08, -1.1]]) blob(context, "#fff3c4", along * size, up * size, size * 0.17);
        for (const side of [-1, 0, 1]) blob(context, side ? "#38bdf8" : "#ef4444", side * size * 0.5, -size * 0.16, size * 0.15);
    },
];

export const drawHat = (context: Paint, hat: number, x: number, y: number, size: number): void => {
    if (!brims[hat] || !hat) return;
    context.save();
    context.translate(x, y);
    context.rotate(-0.08);
    brims[hat](context, size);
    context.restore();
};

const bright = ["#f43f5e", "#f97316", "#facc15", "#22c55e", "#38bdf8", "#a855f7"];

const starAt = (context: Paint, colour: string, x: number, y: number, reach: number, turn: number) =>
    outline(
        context,
        colour,
        Array.from({ length: 10 }, (_, corner) => {
            const far = corner % 2 ? reach * 0.45 : reach;
            return [x + Math.cos(turn + (corner * Math.PI) / 5) * far, y + Math.sin(turn + (corner * Math.PI) / 5) * far] as const;
        }),
    );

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

export type Air = "petals" | "leaves" | "bubbles" | "snow" | "paper" | "fireflies" | "embers" | "glitter" | "notes" | "steam";

const wrap = (value: number, most: number) => ((value % most) + most) % most;

export const drawAir = (context: Paint, now: number, air: Air = "glitter"): void => {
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
            slab(context, bright[piece % bright.length], -reach, -reach * 0.5 * twinkle, reach * 2, reach * twinkle);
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
    drawShadowOf(context, depths.panel, () => context.arc(0, 0, size * 0.74, 0, Math.PI * 2));
    blob(context, "#ffffff", 0, 0, size * 0.74);
    context.font = `${size}px "Segoe UI Emoji", sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#000000";
    context.fillText(emotes[emote], 0, size * 0.06);
    context.restore();
};

export const drawRays = (context: Paint, x: number, y: number, colour: string, now: number): void => {
    const reach = boardWidth;
    for (let ray = 0; ray < 14; ray++) {
        const angle = (ray / 14) * Math.PI * 2 + now / 2600;
        outline(context, ray % 2 ? colour : "#ffffff", [[x, y], [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach], [x + Math.cos(angle + 0.22) * reach, y + Math.sin(angle + 0.22) * reach]]);
    }
};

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
        const flat = Math.abs(Math.cos(seconds * 9 + own * 6));
        slab(context, colours[paper % colours.length], -11, -6 * flat, 22, 12 * flat);
        context.restore();
    }
};

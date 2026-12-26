import type { Point } from "./Contract.ts";
import { clamp } from "./Geometry.ts";
import type { Corner } from "./Outline.ts";
import { traceSoft } from "./Outline.ts";
import { alpha, boardHeight, boardWidth, depths, domed, drawShadowOf, drawStill, swell } from "./Theme.ts";
import { spun } from "./Toy/Mould.ts";
import { recorded } from "./Toy/Record.ts";
import { drawPuff, steam } from "./Toy/Smoke.ts";
import { drawToy, hasToys, keepToys, type Wanted } from "./Toy/Toys.ts";

type Paint = CanvasRenderingContext2D;

const clock = () => performance.now();

export const steady = (seed: number): number => {
    const wave = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return wave - Math.floor(wave);
};

export const bounceIn = (share: number): number => {
    const left = clamp(share, 0, 1) - 1;
    return 1 + 2.7 * left ** 3 + 1.7 * left ** 2;
};

const blob = (context: Paint, colour: string | CanvasGradient, x: number, y: number, wide: number, high = wide, turn = 0) => {
    context.fillStyle = colour;
    context.beginPath();
    context.ellipse(x, y, wide, high, turn, 0, Math.PI * 2);
    context.fill();
};

const outline = (context: Paint, colour: string | CanvasGradient, points: readonly (readonly [x: number, y: number])[], soft = 3) => {
    context.fillStyle = colour;
    context.beginPath();
    traceSoft(context, points, soft);
    context.fill();
};

export const hats = ["None", "Cap", "Top Hat", "Crown", "Party Hat", "Cowboy", "Wizard", "Halo", "Chef", "Plunger"];

interface Piece {
    colour: string;
    trace: (context: Paint, x: number, y: number, size: number) => void;
}

const dot = (colour: string, along: number, up: number, wide: number, high = wide, hole = 0): Piece => ({
    colour,
    trace: (context, x, y, size) => {
        const [left, top] = [x + along * size, y - up * size];
        for (const [share, back] of [[1, false], [hole, true]] as const) {
            if (!share) continue;
            context.moveTo(left + wide * share * size, top);
            context.ellipse(left, top, wide * share * size, (high - wide * (1 - share)) * size, 0, 0, Math.PI * 2, back);
        }
    },
});

const bar = (colour: string, left: number, up: number, wide: number, high: number, radius = Math.min(wide, high) / 2): Piece => ({ colour, trace: (context, x, y, size) => context.roundRect(x + left * size, y - up * size, wide * size, high * size, radius * size) });

const dome = (colour: string, reach: number): Piece => ({
    colour,
    trace: (context, x, y, size) => {
        context.moveTo(x - reach * size, y);
        context.arc(x, y, reach * size, Math.PI, 0);
    },
});

const soft = (colour: string, corners: readonly Corner[], reach: number): Piece => ({ colour, trace: (context, x, y, size) => traceSoft(context, corners, reach, x, y, size) });

const crownOf = (grown: number): Piece[] => [
    soft("#ffc93c", ([[-0.8, 0.12], [-0.96, -0.86], [-0.44, -0.46], [0, -1.08], [0.44, -0.46], [0.96, -0.86], [0.8, 0.12]] as const).map(([x, y]) => [x * grown, y * grown] as const), 0.16 * grown),
    ...[-0.9, 0, 0.9].map((along) => dot("#ffe08a", along * grown, (along ? 0.82 : 1) * grown, 0.16 * grown)),
    bar("#f59e0b", -0.86 * grown, 0.16 * grown, 1.72 * grown, 0.3 * grown),
];

const pieces: Piece[][] = [
    [],
    [dome("#ef4444", 0.78), bar("#b91c1c", -0.82, 0.12, 2.2, 0.28)],
    [bar("#334155", -0.6, 1.2, 1.2, 1.3, 0.22), bar("#ef4444", -0.6, 0.34, 1.2, 0.26, 0), bar("#1e293b", -1.05, 0.12, 2.1, 0.28)],
    crownOf(1),
    [soft("#ec4899", [[-0.78, 0.14], [0, -1.55], [0.78, 0.14]], 0.3), bar("#fde047", -0.5, 0.4, 1, 0.24), dot("#fde047", 0, 1.32, 0.24)],
    [soft("#b45309", [[-0.64, 0], [-0.52, -0.98], [0, -0.78], [0.52, -0.98], [0.64, 0]], 0.26), bar("#fde68a", -0.6, 0.3, 1.2, 0.2, 0), soft("#92400e", [[-1.32, -0.52], [-1.44, -0.2], [-0.84, 0.2], [0.84, 0.2], [1.44, -0.2], [1.32, -0.52], [0.8, -0.12], [-0.8, -0.12]], 0.17)],
    [soft("#6366f1", [[-0.78, 0.06], [0.1, -1.8], [0.78, 0.06]], 0.34), dot("#fde047", 0.02, 0.62, 0.17), bar("#4338ca", -1.1, 0.14, 2.2, 0.3)],
    [dot("#ffe04a", 0, 0.66, 0.82, 0.32, 0.76)],
    [dot("#ffffff", -0.46, 0.78, 0.44), dot("#ffffff", 0.46, 0.78, 0.44), dot("#ffffff", 0, 0.98, 0.48), bar("#d8dee9", -0.6, 0.62, 1.2, 0.74, 0.16)],
    [bar("#c98b4b", -0.12, 1.75, 0.24, 1.3), dome("#ef4444", 0.62), bar("#b91c1c", -0.78, 0.12, 1.56, 0.28)],
    crownOf(1.3),
];

export const traceHat = (context: Paint, hat: number, x: number, y: number, size: number): void => pieces[hat]?.forEach((piece) => piece.trace(context, x, y, size));

export const drawHat = (context: Paint, hat: number, x: number, y: number, size: number): void => {
    for (const { colour, trace } of pieces[hat] ?? []) {
        context.fillStyle = colour;
        context.beginPath();
        trace(context, x, y, size);
        context.fill();
    }
};

const bright = ["#f43f5e", "#f97316", "#facc15", "#22c55e", "#38bdf8", "#a855f7"];

const starred = (still: Paint, whole: number) =>
    outline(
        still,
        domed(still, "#fde047", 0, 0, whole),
        Array.from({ length: 10 }, (_, corner) => {
            const far = corner % 2 ? whole * 0.45 : whole;
            return [Math.cos((corner * Math.PI) / 5) * far, Math.sin((corner * Math.PI) / 5) * far] as const;
        }),
        whole * 0.24,
    );
const star: Wanted = { key: "burst star", box: [96, 96], floats: true, build: (toys) => recorded((still) => starred(still, 36), 1, false)(toys) };
const starAt = (context: Paint, x: number, y: number, reach: number, turn: number) => {
    if (reach <= 0) return;
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    if (!drawToy(context, star.key, 0, 0, star.box, star.build, { floats: true, steady: true, size: reach / 36 })) {
        const whole = Math.ceil(reach);
        context.scale(reach / whole, reach / whole);
        drawStill(context, `splash star ${whole}`, [0, 0, whole * 2 + 4, whole * 2 + 4], (still) => starred(still, whole));
    }
    context.restore();
};

const bead = [[0, "rgba(255, 255, 255, 0.9)"], [0.13, "rgba(255, 255, 255, 0.5)"], [0.42, "rgba(255, 255, 255, 0)"], [0.56, "rgba(70, 20, 50, 0)"], [0.98, "rgba(70, 20, 50, 0.55)"]] as const;
const beadAt = (context: Paint, colour: string, x: number, y: number, reach: number, scale: number) =>
    swell(context, x, y, scale, () =>
        drawStill(context, `splash bead ${colour} ${reach}`, [0, 0, reach * 2 + 4, reach * 2 + 4], (still) => {
            const light = still.createRadialGradient(-0.36 * reach, -0.42 * reach, 0, -0.14 * reach, -0.17 * reach, 1.2 * reach);
            for (const [stop, tone] of bead) light.addColorStop(stop, tone);
            for (const tone of [colour, light]) blob(still, tone, 0, 0, reach);
        }),
    );

export const drawBurst = (context: Paint, x: number, y: number, reach: number, colour: string, share: number, pieces = 12, from = 0): void => {
    if (share <= 0 || share >= 1) return;
    const base = context.globalAlpha;
    const [out, left] = [1 - (1 - share) ** 3, Math.min(1, 0.25 + share * 6) * (1 - share ** 3)];
    context.globalAlpha = base * Math.min(1, (1 - share) * 2.5);
    for (let piece = 0; piece < pieces; piece++) {
        const angle = (piece / pieces) * Math.PI * 2 + steady(piece) * 0.5;
        const far = from + (reach - from) * out * (0.6 + steady(piece + 9) * 0.4);
        const [pieceX, pieceY] = [x + Math.cos(angle) * far, y + Math.sin(angle) * far + share * share * reach * 0.3];
        if (piece % 2) starAt(context, pieceX, pieceY, reach * 0.12 * left, angle + share * 5);
        else beadAt(context, colour, pieceX, pieceY, Math.ceil(reach * 0.07), left);
    }
    context.globalAlpha = base;
};

const wrap = (value: number, most: number) => ((value % most) + most) % most;

const slipPoses = 16;
const slipTurn = (pose: number) => (pose / slipPoses) * Math.PI * 2;
const slipHigh = (roll: number) => Math.abs(Math.cos(roll)) + Math.abs(Math.sin(roll)) / 6;
const slips = new Map<string, Wanted[]>();
const slipsOf = (colour: string): Wanted[] => {
    const kept = slips.get(colour) ?? Array.from({ length: slipPoses }, (_, pose): Wanted => ({
        key: `slip ${colour} ${pose}`,
        box: [30, 24],
        floats: true,
        build: (toys) => toys.facing(0, 0, 0, () => toys.loose.within(spun(slipTurn(pose), 0), () => {
            for (const side of [1, -1]) toys.loose.sheet({ kind: "enamel", colour }, 13, 3, (along, down) => [(along - 0.5) * 22, (down - 0.5) * 12 * Math.sqrt(1 - Math.abs(2 * along - 1) ** 8), side * 0.8 + 1.8 - 5 * (2 * along - 1) ** 2], side);
        })),
    }));
    slips.set(colour, kept);
    return kept;
};
export const slipAt = (context: Paint, colour: string, x: number, y: number, size: number, roll: number, turn: number): void => {
    const poses = slipsOf(colour);
    const pose = Math.round((wrap(roll, Math.PI * 2) / (Math.PI * 2)) * slipPoses) % slipPoses;
    const [{ key, box, build }, high] = [poses[pose], slipHigh(slipTurn(pose))];
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.scale(size, (size * slipHigh(roll)) / high);
    if (!drawToy(context, key, 0, 0, box, build, { floats: true, steady: true, others: () => poses })) {
        context.fillStyle = colour;
        context.beginPath();
        context.roundRect(-11, -6 * high, 22, 12 * high, 12 * high * 0.4);
        context.fill();
    }
    context.restore();
};
export const readyBits = (context: Paint, tones: readonly string[]): void => void keepToys(context, [star, ...tones.flatMap(slipsOf)], 1, true);

export type Air = "petals" | "leaves" | "bubbles" | "snow" | "paper" | "fireflies" | "embers" | "glitter" | "notes" | "steam";

const flakeAt = (context: Paint, key: string, x: number, y: number, size: number, open: number, turn: number, paint: (still: Paint) => void) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.scale(size, size * open);
    drawStill(context, `splash ${key}`, [0, 0, 44, 44], paint);
    context.restore();
};

const sheenOf = (still: Paint, tones: readonly string[]) => {
    const sheen = still.createLinearGradient(-6, -11, 6, 11);
    tones.forEach((tone, place) => sheen.addColorStop(place / (tones.length - 1), tone));
    return sheen;
};

export const petalAt = (context: Paint, tone: string, x: number, y: number, size: number, open: number, turn: number) =>
    flakeAt(context, `petal ${tone}`, x, y, size, open, turn, (still) => {
        still.fillStyle = sheenOf(still, ["#ffeef6", tone, "#c9648f"]);
        still.beginPath();
        still.moveTo(-12, 0);
        still.bezierCurveTo(-7, -11, 6, -12, 12, -4);
        still.quadraticCurveTo(7, 0, 12, 4);
        still.bezierCurveTo(6, 12, -7, 11, -12, 0);
        still.fill();
    });

const leaves = [["#d9f08a", "#8cc63a", "#4c8524"], ["#ffe89a", "#eab42a", "#a87412"], ["#ffc48a", "#ea7f36", "#a4481a"]] as const;
const leafAt = (context: Paint, kind: number, x: number, y: number, size: number, open: number, turn: number) =>
    flakeAt(context, `leaf ${kind}`, x, y, size, open, turn, (still) => {
        still.fillStyle = sheenOf(still, leaves[kind]);
        still.beginPath();
        still.moveTo(-13, 1);
        still.bezierCurveTo(-7, -10, 5, -10, 14, -1);
        still.bezierCurveTo(6, 9, -6, 10, -13, 1);
        still.fill();
        still.strokeStyle = leaves[kind][2];
        still.lineWidth = 1.2;
        still.beginPath();
        still.moveTo(-17, 2);
        still.quadraticCurveTo(-4, -2, 9, -0.6);
        still.stroke();
    });

export const bubbleAt = (context: Paint, x: number, y: number, size: number) =>
    flakeAt(context, "bubble", x, y, size, 1, 0, (still) => {
        for (const [left, up, reach, stops] of [[0, 0, 15, [[0, 0.04], [0.7, 0.1], [0.92, 0.6], [1, 0]]], [-5, -6, 6, [[0, 0.95], [0.4, 0.5], [1, 0]]]] as const) {
            const skin = still.createRadialGradient(left, up, 0, left, up, reach);
            for (const [stop, strength] of stops) skin.addColorStop(stop, `rgba(226, 251, 255, ${strength})`);
            still.fillStyle = skin;
            still.fillRect(-20, -20, 40, 40);
        }
    });

export const glintAt = (context: Paint, tone: string, rays: number, x: number, y: number, size: number) =>
    flakeAt(context, `glint ${tone} ${rays}`, x, y, size, 1, 0, (still) => {
        const glow = still.createRadialGradient(0, 0, 0, 0, 0, 20);
        for (const [stop, strength] of [[0, 1], [0.2, 0.9], [0.36, 0.26], [1, 0]]) glow.addColorStop(stop, alpha(tone, strength));
        still.fillStyle = glow;
        still.fillRect(-20, -20, 40, 40);
        if (rays) outline(still, "#ffffff", Array.from({ length: rays * 2 }, (_, corner) => [Math.cos((corner * Math.PI) / rays) * (corner % 2 ? 2.2 : 18), Math.sin((corner * Math.PI) / rays) * (corner % 2 ? 2.2 : 18)] as const), 0.8);
    });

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
        if (air === "petals") petalAt(context, own < 0.5 ? "#f7bcdb" : "#f29ac8", x, y, reach / 11, 0.45 + 0.5 * twinkle, turn);
        else if (air === "leaves") leafAt(context, piece % 3, x, y, reach / 10, 0.3 + 0.6 * twinkle, turn);
        else if (air === "bubbles") bubbleAt(context, x, y, reach / 11);
        else if (air === "snow") glintAt(context, "#ffffff", 0, x, y, reach / 9);
        else if (air === "paper") slipAt(context, bright[piece % bright.length], x, y, reach / 11, now / 960 + own * 4.5, turn);
        else if (air === "embers") {
            context.globalAlpha = base * twinkle;
            glintAt(context, own < 0.5 ? "#fdba74" : "#fde047", 0, x, y, reach / 11);
        } else if (air === "steam") {
            context.globalAlpha = base * (hasToys() ? 0.09 : 0.06);
            if (hasToys()) drawPuff(context, steam, piece, x, y, reach * 17, 0.4 * Math.sin(turn / 3));
            else blob(context, "#ffffff", x, y, reach * 8, reach * 6);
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
            context.globalAlpha = base * twinkle;
            const isFly = air === "fireflies";
            glintAt(context, isFly ? "#d9f99d" : "#fef9c3", isFly ? 0 : 4, x, y, (reach / 11) * (isFly ? 1 : twinkle));
        }
    }
    context.globalAlpha = base;
};

const jolts: { [sound: string]: number | undefined } = { boom: 14, thunder: 14, out: 9, crash: 10, pop: 8, snap: 7, hit: 4 };
let jolt = { at: -Infinity, power: 0 };
const joltFor = 420;

export const shakeFor = (sound: string, delay: number): void => {
    const power = jolts[sound];
    if (power) jolt = { at: clock() + Math.max(0, delay), power };
};

export const shakeNow = (): Point => {
    const share = (clock() - jolt.at) / joltFor;
    if (share < 0 || share >= 1) return { x: 0, y: 0 };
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
    for (let paper = 0; paper < 80; paper++) {
        const side = paper % 2 ? 1 : -1;
        const [wide, high, own] = [steady(paper + 3), steady(paper + 203), steady(paper + 403)];
        const x = boardWidth / 2 + side * boardWidth * 0.5 - side * (250 + wide * 900) * seconds * (1 - 0.12 * seconds);
        const y = boardHeight - (900 + high * 700) * seconds + 560 * seconds * seconds;
        if (y < boardHeight + 20) slipAt(context, colours[paper % colours.length], x, y, 1, seconds * 9 + own * 6, own * 6 + seconds * 7 * side);
    }
};

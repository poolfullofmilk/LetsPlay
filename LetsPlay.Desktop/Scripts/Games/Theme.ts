import type { DrawPage, ScorePill } from "./Contract.ts";
import { clamp } from "./Geometry.ts";
import { traceSoft } from "./Outline.ts";
import { drawBurst } from "./Toon.ts";
import { drawMarker, drawMarkers, lookOf } from "./Players.ts";

export const boardWidth = 1920;
export const boardHeight = 1080;
export const hudHeight = 72;

export const alpha = (colour: string, share: number): string => `${colour}${Math.round(share * 255).toString(16).padStart(2, "0")}`;

export const alphas = { tint: 0.2, faded: 0.35, soft: 0.6, others: 0.8 };

const hues = { accentBlue: "#3d8bfd", warning: "#f5b544", danger: "#f64e62", good: "#0bba83" };
export const colours = {
    page: "#202020",
    surface: "#2a2a2a",
    chrome: "#141414",
    lifted: "#3f3f3f",
    line: "rgba(255, 255, 255, 0.10)",
    lineStrong: "rgba(255, 255, 255, 0.15)",
    text: "rgba(255, 255, 255, 0.85)",
    textSoft: "rgba(255, 255, 255, 0.60)",
    textFaint: "rgba(255, 255, 255, 0.35)",
    glass: "rgba(20, 20, 20, 0.76)",
    popover: "rgba(42, 42, 42, 0.92)",
    coin: "#d97706",
    hover: "rgba(0, 0, 0, 0.12)",
    accent: "#b1d1fe",
    ...hues,
    tonal: alpha(hues.accentBlue, alphas.tint),
    dangerTonal: alpha(hues.danger, alphas.tint),
    warningTonal: alpha(hues.warning, alphas.tint),
    goodTonal: alpha(hues.good, alphas.tint),
};

export const terrain = {
    shadow: "rgba(0, 0, 0, 0.22)",
    foam: "rgba(255, 255, 255, 0.22)",
    wave: "rgba(255, 255, 255, 0.10)",
    water: "#1f3a4d",
    deep: "rgba(0, 0, 0, 0.14)",
    shoal: "#234558",
    shallows: "#2a5269",
    surf: "#59788a",
    tuft: "#4c7c52",
    sand: "#8a7953",
    grass: "#3f6644",
    meadow: "#477049",
    leaf: "#5fa05a",
    frond: "#46804a",
    trunk: "#7c6449",
    rock: "#7a7d80",
    crag: "#5f6367",
    plank: "#927853",
    lane: "#75694a",
    crop: "#8d8448",
    field: "#5d7a41",
    plaster: "#b9ad94",
    tile: "#96584a",
    slate: "#566577",
    thatch: "#a08a55",
    sail: "#d8d4c8",
    lava: "#e0753d",
    snow: "#39434d",
    shade: "#2f3841",
    cliff: "#4a5560",
    bank: "#465260",
    drift: "#7d8a97",
    pack: "#5c6875",
    powder: "#66727f",
    cap: "#d3dbe2",
    capShade: "#a3afba",
    ice: "#33566c",
    glaze: "#3f6880",
    pine: "#34654b",
    jungle: "#182c20",
    thicket: "#1e3827",
    canopy: "#254630",
    crown: "#305839",
    wall: "#3d3f34",
    ruin: "#67624f",
    slab: "#858070",
    floor: "#4b4a3d",
    reed: "#2c4a36",
    pool: "#1f4c57",
    cascade: "#5b8a98",
    moss: "#3f6543",
    lichen: "#66684f",
    stone: "#5d5a4b",
    bloom: "#d58aa8",
    macaw: "#4f86c6",
    gold: "#b0933f",
    timber: "#5d4a36",
};

export const sizes = { label: 24, body: 28, title: 32, heading: 40, display: 72, huge: 112 };
export const radii = { board: 30, panel: 28, pill: 22, inner: 14, small: 8 };
export const gap = 16;
export const edge = 48;
export const pillHeight = 56;
export const tagHeight = 36;
export const padding = 20;
const pillTop = (hudHeight - pillHeight) / 2;

export const strokes = { hair: 2, thin: 3, ring: 5, bold: 6 };
export const markers = { small: 10, card: 14 };
export const pointerSize = 12;
export const ringGap = 12;
export const tileGap = gap / 2;

export const depths = {
    slight: { blur: 10, alpha: 0.2 },
    panel: { blur: 20, alpha: 0.4 },
};

type Depth = typeof depths.slight;

export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    tint?: string | null;
}

interface TextStyle {
    size?: number;
    weight?: number;
    colour?: string;
    align?: CanvasTextAlign;
}

interface Notice {
    text: string;
    top?: number;
    soft?: boolean;
    bad?: boolean;
}

interface Hud {
    title?: string | null;
    progress?: string | null;
    rule?: string | null;
    endsAt?: number | null;
    now?: number | null;
    scores?: ScorePill[] | null;
    you?: number;
    notice?: Notice | null;
}

export const scoresAt = { x: 1650, y: hudHeight / 2, reach: 36 };

export const fadeFor = 150;
export const pressFor = 120;
export const ease = (share: number): number => 1 - (1 - clamp(share, 0, 1)) ** 3;

export const revealFor = 1500;
export const fadeOutFor = 1000;

const hurryFor = 10000;

export const font = (size: number, weight = 400): string => `${weight} ${size}px Nunito, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;

const namesFrom = 0xe000;
const nameEnd = "\uE010";
const nameParts = /([\uE000-\uE009][^\uE010]*\uE010?)/;
export const named = (slot: number, name: string): string => `${String.fromCharCode(namesFrom + slot)}${name}${nameEnd}`;
const plainOf = (text: string) => text.replace(/[\uE000-\uE010]/g, "");

const newCanvas = (): HTMLCanvasElement | undefined => {
    const canvas = globalThis.document?.createElement?.("canvas");
    // A reset of the graphics card wipes every picture kept
    canvas?.addEventListener?.("contextlost", () => [layers, glows, stills].forEach((kept) => kept.clear()));
    return canvas;
};

const glows = new Map<string, HTMLCanvasElement>();
const glowsKept = 80;
const glowStep = 16;
const glowOf = (text: string, size: number, weight: number, width: number) => {
    const key = `${size} ${weight} ${text}`;
    const known = glows.get(key);
    if (known) return known;
    const canvas = newCanvas();
    const own = canvas?.getContext("2d");
    if (!canvas || !own) return null;
    Object.assign(canvas, { width: Math.ceil(width + size * 2), height: Math.ceil(size * 3) });
    Object.assign(own, { font: font(size, weight), textAlign: "center", textBaseline: "middle", lineJoin: "round", strokeStyle: "#000000", lineWidth: Math.min(size, sizes.heading) * 0.28, shadowColor: "rgba(0, 0, 0, 0.3)", shadowBlur: Math.min(size, sizes.heading) * 0.3, shadowOffsetX: canvas.width });
    own.strokeText(text, -canvas.width / 2, canvas.height / 2);
    if (glows.size >= glowsKept) glows.delete(glows.keys().next().value!);
    if (globalThis.document.fonts?.status !== "loading") glows.set(key, canvas);
    return canvas;
};

// How far above the middle a browser sets capitals and digits, in letter sizes
const capitalsAbove = 0.11;
export const drawText = (context: CanvasRenderingContext2D, text: string, x: number, y: number, { size = sizes.label, weight = 400, colour = colours.text, align = "left" }: TextStyle = {}): void => {
    context.font = font(size, weight);
    if (nameParts.test(text)) {
        let left = x - textWidth(context, text, size, weight) * (align === "right" ? 1 : align === "center" ? 0.5 : 0);
        for (const part of text.split(nameParts).filter(Boolean)) {
            const plain = plainOf(part);
            drawText(context, plain, left, y, { size, weight, colour: plain === part ? colour : `color-mix(in srgb, ${lookOf(part.charCodeAt(0) - namesFrom).colour} 80%, white)` });
            left += textWidth(context, plain, size, weight);
        }
        return;
    }
    context.fillStyle = colour;
    context.textAlign = align;
    context.textBaseline = "middle";
    const middle = y + size * capitalsAbove;
    if (size >= sizes.title && colour !== colours.chrome) {
        // Text that grows reuses one picture, drawn a little larger
        const drawn = Math.ceil(size / glowStep) * glowStep;
        const scale = size / drawn;
        const width = textWidth(context, text, size, weight);
        const glow = glowOf(text, drawn, weight, width / scale);
        // High makes new smaller copies on every draw
        context.imageSmoothingQuality = "low";
        if (glow) context.drawImage(glow, x - (glow.width * scale) / 2 + width * (align === "right" ? -0.5 : align === "center" ? 0 : 0.5), middle - (glow.height * scale) / 2, glow.width * scale, glow.height * scale);
        context.imageSmoothingQuality = "high";
    }
    context.fillText(text, x, middle);
};

const measured = new Map<string, number | string>();
const remember = <Value extends number | string>(key: string, value: Value): Value => {
    // Not kept before the font is in, or a fallback's width would stick
    if ((globalThis.document?.fonts?.status ?? "loaded") !== "loaded") return value;
    if (measured.size > 2000) measured.clear();
    measured.set(key, value);
    return value;
};

export const textWidth = (context: CanvasRenderingContext2D, text: string | number, size: number, weight = 400): number => {
    const key = `w ${size} ${weight} ${text}`;
    const known = measured.get(key);
    if (typeof known === "number") return known;
    context.font = font(size, weight);
    return remember(key, context.measureText(plainOf(String(text))).width);
};

export const fitText = (context: CanvasRenderingContext2D, text: string | number, width: number, size: number, weight = 400): string => {
    let fitted = String(text);
    if (textWidth(context, fitted, size, weight) <= width) return fitted;
    const key = `f ${width} ${size} ${weight} ${fitted}`;
    const known = measured.get(key);
    if (typeof known === "string") return known;
    context.font = font(size, weight);
    const letters = [...fitted];
    while (letters.length > 2 && context.measureText(plainOf(`${letters.join("")}…`)).width > width) letters.pop();
    return remember(key, letters.length > 2 ? `${letters.join("").trimEnd()}…` : "");
};

const timeText = (milliseconds: number): string => {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export const durationText = (milliseconds: number): string => {
    const tenths = Math.round(Math.max(0, milliseconds) / 100);
    const hours = Math.floor(tenths / 36000);
    const minutes = Math.floor(tenths / 600) % 60;
    const rest = (tenths % 600) / 10;
    const text = `${hours ? `${hours}h` : ""}${minutes ? `${minutes}m` : ""}`;
    return rest > 0 || !text ? `${text}${rest}s` : text;
};

export const countText = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`;

const showing = new Map<string, { what: string | number; since: number }>();
export const shownFor = (role: string, what: string | number | null, now: number): number => {
    if (what === null) {
        showing.delete(role);
        return 0;
    }
    const last = showing.get(role);
    if (last?.what === what) return now - last.since;
    showing.set(role, { what, since: now });
    return 0;
};

// Soft rings, never shadowBlur: that cost whole milliseconds a frame
export const drawShadowOf = (context: CanvasRenderingContext2D, depth: Depth, outline: () => void): void => {
    context.save();
    context.beginPath();
    outline();
    context.strokeStyle = "#000000";
    context.lineJoin = "round";
    const rings = depth.blur * 1.2;
    context.globalAlpha *= 1 - (1 - depth.alpha) ** (1 / rings);
    for (let ring = rings / 2 + 1; ring <= rings; ring++) {
        context.lineWidth = depth.blur * ((4 * ring) / rings - 2);
        context.stroke();
    }
    context.restore();
};

export const shadowRoom = (depth: Depth): number => depth.blur * 2 + 4;

const shadowOf = (context: CanvasRenderingContext2D, boxes: readonly Box[], depth: Depth) => {
    const [left, top] = [Math.min(...boxes.map((box) => box.x)), Math.min(...boxes.map((box) => box.y))];
    const [wide, tall] = [Math.max(...boxes.map((box) => box.x + box.width)) - left, Math.max(...boxes.map((box) => box.y + box.height)) - top];
    // Whole pixels, so what grows shares its pictures
    const half = (value: number) => Math.round(value * 2) / 2;
    const placed = boxes.map((box) => [half(box.x - left - wide / 2), half(box.y - top - tall / 2), Math.round(box.width), Math.round(box.height), Math.round(box.radius)] as const);
    const room = shadowRoom(depth);
    drawStill(context, `shadow ${depth.blur} ${depth.alpha} ${placed.join(" ")}`, [left + wide / 2, top + tall / 2, wide + room, tall + room], (still) => drawShadowOf(still, depth, () => placed.forEach((box) => still.roundRect(...box))), 1);
};

export const drawShadows = (context: CanvasRenderingContext2D, boxes: readonly Box[], depth: Depth = depths.slight): void => {
    if (!boxes.length) return;
    const reach = depth.blur * 2;
    const touching = boxes.some((box, index) => boxes.slice(index + 1).some((other) => Math.max(box.x - other.x - other.width, other.x - box.x - box.width, box.y - other.y - other.height, other.y - box.y - box.height) < reach));
    if (touching) shadowOf(context, boxes, depth);
    else for (const box of boxes) shadowOf(context, [box], depth);
};

export const drawBoxes = (context: CanvasRenderingContext2D, boxes: readonly Box[], { fill = colours.glass, depth = depths.slight }: { fill?: string; depth?: Depth | null } = {}): void => {
    if (!boxes.length) return;
    if (depth) drawShadows(context, boxes, depth);
    // Each by itself: one path of many boxes costs the graphics card far more
    for (const box of boxes) {
        context.beginPath();
        context.roundRect(box.x, box.y, box.width, box.height, box.radius);
        for (const colour of [fill, box.tint]) {
            if (!colour) continue;
            context.fillStyle = colour;
            context.fill();
        }
    }
};

export const drawPicture = (context: CanvasRenderingContext2D, picture: CanvasImageSource | null | undefined, x: number, y: number, width: number, height: number, radius: number | number[]): void => {
    context.save();
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fillStyle = colours.line;
    context.fill();
    context.clip();
    if (picture) context.drawImage(picture, x, y, width, height);
    context.restore();
};

export const softLines = (context: CanvasRenderingContext2D): void => {
    context.lineCap = "round";
    context.lineJoin = "round";
};

const layers = new Map<string, { key: string; canvas: HTMLCanvasElement }>();

const daylight = 1.78;

// Only for a layer: blur costs too much every frame
export const castShadows = (layer: CanvasRenderingContext2D, strength = 0.15): void => void Object.assign(layer, { shadowColor: `rgba(0, 0, 0, ${strength})`, shadowBlur: 11 * layer.getTransform().a });

export const overLayer: { first: boolean; draw: (() => void) | null } = { first: true, draw: null };

const layersKept = 8;
const finestWidth = 2560;
export const drawLayer = (context: CanvasRenderingContext2D, role: string, key: string, paint: (layer: CanvasRenderingContext2D) => void, brightness: number | null = daylight): void => {
    const { width, height } = context.canvas;
    const sized = `${key} ${width} ${height}`;
    let layer = layers.get(role);
    if (layer?.key !== sized) {
        const canvas = layer?.canvas ?? newCanvas();
        // Twice as large and shrunk once bright, or brightening turns every soft edge into steps
        const painted = brightness ? newCanvas() : canvas;
        const finer = brightness && width <= finestWidth ? 2 : 1;
        const own = painted?.getContext("2d");
        if (!canvas || !painted || !own) return paint(context);
        Object.assign(painted, { width: width * finer, height: height * finer });
        const { a, b, c, d } = context.getTransform();
        own.setTransform(a * finer, b * finer, c * finer, d * finer, 0, 0);
        softLines(own);
        castShadows(own, brightness ? undefined : 0);
        paint(own);
        castShadows(own, 0);
        if (brightness) {
            own.resetTransform();
            own.globalCompositeOperation = "copy";
            own.filter = `brightness(${brightness}) saturate(1.45)`;
            own.drawImage(painted, 0, 0);
            Object.assign(canvas, { width, height });
            canvas.getContext("2d")!.drawImage(painted, 0, 0, width, height);
            painted.width = 0;
        }
        layer = { key: sized, canvas };
    }
    layers.delete(role);
    layers.set(role, layer);
    if (layers.size > layersKept) layers.delete(layers.keys().next().value!);
    const { e: across, f: down } = context.getTransform();
    context.save();
    context.resetTransform();
    // Once more unshifted, or a shake would bare the board's edge
    if (overLayer.first && (across || down)) context.drawImage(layer.canvas, 0, 0);
    context.drawImage(layer.canvas, Math.round(across), Math.round(down));
    context.restore();
    overLayer.first = false;
    const over = overLayer.draw;
    overLayer.draw = null;
    over?.();
};

const stills = new Map<string, HTMLCanvasElement>();
const asked = new Set<string>();
const askedKept = 400;
const stillPixels = 24e6;
// What is drawn the same twice becomes a picture: a path costs the graphics card many times more
export const drawStill = (context: CanvasRenderingContext2D, key: string, [x, y, wide, tall, up = 0]: readonly [x: number, y: number, wide: number, tall: number, up?: number], paint: (still: CanvasRenderingContext2D) => void, finer = 2): void => {
    const { a, b } = context.getTransform();
    const board = context.canvas.width / boardWidth || 1;
    // What grows reuses the next larger of a few sizes
    const grown = 2 ** (Math.ceil(Math.log2(Math.hypot(a, b) / board) * 4 - 0.01) / 4);
    const scale = board * grown * (context.canvas.width > finestWidth ? 1 : finer);
    const sized = `${key} ${scale.toFixed(2)}`;
    let still = stills.get(sized);
    if (!still) {
        if (asked.size > askedKept) asked.clear();
        still = asked.delete(sized) ? newCanvas() : void asked.add(sized);
        const own = still?.getContext("2d");
        if (!still || !own) {
            context.save();
            context.translate(x, y);
            paint(context);
            return context.restore();
        }
        Object.assign(still, { width: Math.ceil(wide * scale), height: Math.ceil(tall * scale) });
        own.setTransform(scale, 0, 0, scale, still.width / 2, still.height / 2 + up * scale);
        softLines(own);
        paint(own);
        let held = still.width * still.height;
        for (const kept of stills.values()) held += kept.width * kept.height;
        for (const [oldest, { width, height }] of stills) {
            if (held <= stillPixels) break;
            stills.delete(oldest);
            held -= width * height;
        }
    }
    stills.delete(sized);
    stills.set(sized, still);
    const [width, height] = [still.width / scale, still.height / scale];
    context.imageSmoothingQuality = "low";
    context.drawImage(still, x - width / 2, y - up - height / 2, width, height);
    context.imageSmoothingQuality = "high";
};

export const strokeGlow = (context: CanvasRenderingContext2D, colour: string, layers: readonly (readonly [width: number, strength: number])[]): void => {
    for (const [width, strength] of layers) {
        context.lineWidth = width;
        context.strokeStyle = alpha(colour, strength);
        context.stroke();
    }
};

export const drawZone = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string, tint: string, width = strokes.bold): void => {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = tint;
    context.fill();
    context.lineWidth = width;
    context.strokeStyle = colour;
    context.stroke();
};

export const drawShield = (context: CanvasRenderingContext2D, x: number, y: number, radius: number): void => drawZone(context, x, y, radius, colours.accent, colours.tonal, strokes.thin);

export const drawGlow = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string): void => {
    const glow = context.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, alpha(colour, alphas.faded));
    glow.addColorStop(1, alpha(colour, 0));
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
};

// The dice's light, from the same side everywhere
export const domed = (context: CanvasRenderingContext2D, colour: string, x: number, y: number, reach: number): CanvasGradient => {
    const light = context.createRadialGradient(x - reach * 0.45, y - reach * 0.55, 0, x, y, reach * 1.35);
    light.addColorStop(0, `color-mix(in srgb, ${colour} 72%, white)`);
    light.addColorStop(0.5, colour);
    light.addColorStop(1, `color-mix(in srgb, ${colour} 82%, black)`);
    return light;
};

export const drawProgressRing = (context: CanvasRenderingContext2D, x: number, y: number, size: number, share: number, colour: string): void => {
    const radius = size + ringGap / 2;
    context.lineWidth = strokes.thin;
    context.lineCap = "round";
    context.strokeStyle = colours.lineStrong;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = colour;
    context.beginPath();
    context.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + clamp(share, 0, 1) * Math.PI * 2);
    context.stroke();
};

const rimWidth = 12;
export const drawRim = (context: CanvasRenderingContext2D, colour: string, alpha: number): void => {
    if (alpha <= 0) return;
    const base = context.globalAlpha;
    context.globalAlpha = base * Math.min(1, alpha);
    context.strokeStyle = colour;
    context.lineWidth = rimWidth;
    context.beginPath();
    context.roundRect(rimWidth / 2, rimWidth / 2, boardWidth - rimWidth, boardHeight - rimWidth, radii.board - rimWidth / 2);
    context.stroke();
    context.globalAlpha = base;
};

export const drawCross = (context: CanvasRenderingContext2D, x: number, y: number, reach: number): void => {
    context.lineCap = "round";
    for (const [width, colour] of [
        [reach * 0.6, colours.chrome],
        [reach * 0.32, colours.danger],
    ] as const) {
        context.beginPath();
        for (const side of [-1, 1]) {
            context.moveTo(x - reach, y - reach * side);
            context.lineTo(x + reach, y + reach * side);
        }
        context.lineWidth = width;
        context.strokeStyle = colour;
        context.stroke();
    }
};

export const hitFor = 300;
export const hitGrowth = 40;

const traceGem = (context: CanvasRenderingContext2D, x: number, y: number, reach: number) => {
    traceSoft(context, [[x - reach, y - reach * 0.25], [x - reach * 0.55, y - reach * 0.75], [x + reach * 0.55, y - reach * 0.75], [x + reach, y - reach * 0.25], [x, y + reach]], reach * 0.3);
};

const facets: [shade: string, corners: [along: number, down: number][]][] = [
    ["rgba(255, 255, 255, 0.5)", [[-0.6, -0.8], [0.6, -0.8], [0.34, -0.25], [-0.34, -0.25]]],
    ["rgba(255, 255, 255, 0.28)", [[-0.6, -0.8], [-0.34, -0.25], [-1.1, -0.25]]],
    ["rgba(0, 0, 0, 0.08)", [[0.6, -0.8], [0.34, -0.25], [1.1, -0.25]]],
    ["rgba(255, 255, 255, 0.2)", [[-0.34, -0.25], [0.34, -0.25], [0, 1.1]]],
    ["rgba(0, 0, 0, 0.2)", [[0.34, -0.25], [1.1, -0.25], [0, 1.1]]],
];

export const drawGem = (context: CanvasRenderingContext2D, x: number, y: number, reach: number, colour: string = colours.warning): void => {
    drawShadowOf(context, depths.slight, () => traceGem(context, x, y, reach));
    context.beginPath();
    traceGem(context, x, y, reach);
    context.fillStyle = colour;
    context.fill();
    context.save();
    context.clip();
    for (const [shade, corners] of facets) {
        context.fillStyle = shade;
        context.beginPath();
        for (const [along, down] of corners) context.lineTo(x + along * reach, y + down * reach);
        context.fill();
    }
    context.restore();
};

export const popFor = 600;
export const popRise = 40;
export const drawPop = (context: CanvasRenderingContext2D, text: string, x: number, y: number, age: number, colour: string): void => {
    if (age < 0 || age >= popFor) return;
    const share = ease(age / popFor);
    const base = context.globalAlpha;
    context.globalAlpha = base * (1 - share);
    drawText(context, text, x, y - share * popRise, { size: sizes.body, weight: 700, colour, align: "center" });
    context.globalAlpha = base;
};

const hurryOf = (left: number): number => ease((hurryFor - left) / fadeFor);

const drawClock = (context: CanvasRenderingContext2D, x: number, y: number, left: number): void => {
    const base = context.globalAlpha;
    const hurry = hurryOf(left);
    const share = clamp(left / hurryFor, 0, 1);
    context.lineWidth = strokes.ring;
    context.lineCap = "round";
    context.strokeStyle = colours.line;
    context.beginPath();
    context.arc(x, y, 11, 0, Math.PI * 2);
    context.stroke();
    if (share <= 0) return;
    for (const [colour, strength] of [
        [colours.accent, 1 - hurry],
        [colours.warning, hurry],
    ] as const) {
        if (strength <= 0) continue;
        context.globalAlpha = base * strength;
        context.strokeStyle = colour;
        context.beginPath();
        context.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2);
        context.stroke();
    }
    context.globalAlpha = base;
};

const drawTime = (context: CanvasRenderingContext2D, x: number, y: number, left: number): void => {
    const base = context.globalAlpha;
    const hurry = hurryOf(left);
    const text = timeText(left);
    if (hurry < 1) drawText(context, text, x, y, { size: sizes.title, weight: 700, colour: colours.text, align: "center" });
    if (hurry <= 0) return;
    context.globalAlpha = base * hurry;
    drawText(context, text, x, y, { size: sizes.title, weight: 700, colour: colours.warning, align: "center" });
    context.globalAlpha = base;
};

const clockWidth = 22;
export const timerWidth = (context: CanvasRenderingContext2D): number => padding * 2 + clockWidth + ringGap + textWidth(context, "00:00", sizes.title, 700);

export const drawTimerIn = (context: CanvasRenderingContext2D, box: Box, left: number): void => {
    const middle = box.y + box.height / 2;
    drawClock(context, box.x + padding + clockWidth / 2, middle, left);
    drawTime(context, box.x + (box.width + clockWidth + ringGap) / 2, middle, left);
};

const scrim = 110;
const drawScrims = (context: CanvasRenderingContext2D): void => {
    for (const side of [0, boardHeight]) {
        const fade = context.createLinearGradient(0, side, 0, Math.abs(side - scrim));
        for (const [share, strength] of [
            [0, 0.86],
            [0.5, 0.6],
            [0.75, 0.2],
            [1, 0],
        ]) fade.addColorStop(share, `rgba(14, 16, 24, ${strength * 0.95})`);
        context.fillStyle = fade;
        context.fillRect(0, side ? boardHeight - scrim : 0, boardWidth, scrim);
    }
};

export const namedPills = 8;
export const pillBoxes = (count: number): Box[] => {
    const apart = gap * 2;
    const width = Math.min(320, (boardWidth - edge * 2 - (count - 1) * apart) / count);
    const left = (boardWidth - (count * width + (count - 1) * apart)) / 2;
    return Array.from({ length: count }, (_, place) => ({ x: left + place * (width + apart), y: boardHeight - pillTop - pillHeight, width, height: pillHeight, radius: radii.pill }));
};

export const pillsAt = new Map<number, Box>();

const cheerFor = 650;
const counted = new Map<number, { value: string; at: number; gain: number }>();
const cheerOf = (slot: number, value: string): { cheer: number; gain: number } => {
    const last = counted.get(slot);
    const gain = last ? parseFloat(value) - parseFloat(last.value) : 0;
    if (last?.value !== value) counted.set(slot, { value, gain, at: gain > 0 ? performance.now() : -Infinity });
    const shown = counted.get(slot)!;
    return { cheer: (performance.now() - shown.at) / cheerFor, gain: shown.gain };
};

const scoreLeft = markers.card * 2 + ringGap;
const drawScores = (context: CanvasRenderingContext2D, scores: readonly ScorePill[], you?: number): void => {
    const count = scores.length;
    const boxes = pillBoxes(count);
    const middle = boardHeight - pillTop - pillHeight / 2 - 3;
    scores.forEach((score, place) => {
        const box = boxes[place];
        pillsAt.set(score.slot, box);
        const { cheer, gain } = cheerOf(score.slot, String(score.value));
        const jump = cheer < 1 ? Math.sin(cheer * Math.PI) : 0;
        if (score.tint) drawBoxes(context, [{ ...box, x: box.x - 14, width: box.width + 28 }], { fill: score.tint, depth: null });
        if (score.active) {
            context.globalAlpha = 0.7 + 0.3 * Math.sin(performance.now() / 260);
            drawBoxes(context, [{ ...box, x: box.x - 14, width: box.width + 28, tint: alpha(lookOf(score.slot).colour, alphas.tint) }], { fill: colours.chrome, depth: null });
        }
        context.fillStyle = score.out ? colours.danger : alpha(lookOf(score.slot).colour, score.slot === you ? 1 : alphas.soft);
        context.globalAlpha = score.note ? alphas.faded : 1;
        context.beginPath();
        context.roundRect(box.x, box.y + box.height - strokes.ring, box.width, strokes.ring, strokes.ring / 2);
        context.fill();
        drawMarker(context, score.slot, box.x + markers.card, middle - jump * 14, markers.card * (1 + jump * 0.3));
        drawBurst(context, box.x + box.width - 20, middle, 90, lookOf(score.slot).colour, cheer);
        if (score.slot === you && Number.isInteger(gain)) drawPop(context, `+${gain}`, box.x + box.width - 14, box.y - 6, cheer * popFor, colours.warning);
        if (score.out) context.globalAlpha = alphas.soft;

        const state = score.note ?? (score.out && score.value !== "Out" ? "Out" : null);
        const awayWidth = state ? textWidth(context, state, sizes.label, 700) + 12 : 0;
        const value = fitText(context, String(score.value), box.width - scoreLeft - awayWidth, sizes.title, 700);
        const valueWidth = textWidth(context, value, sizes.title, 700);
        drawText(context, value, box.x + box.width, middle - jump * 8, { size: sizes.title * (1 + jump * 0.35), weight: 700, align: "right" });
        const room = box.width - scoreLeft - valueWidth - 12 - awayWidth;
        const name = count <= namedPills && room > 40 ? fitText(context, score.name ?? "", room, sizes.body, 600) : "";
        if (name) drawText(context, name, box.x + scoreLeft, middle, { size: sizes.body, weight: 600 });
        context.globalAlpha = 1;
        if (state) drawText(context, state, box.x + box.width - valueWidth - 12, middle, { size: sizes.label, weight: 700, align: "right" });
        if (score.out) drawCross(context, box.x + markers.card, middle, markers.card * 1.2);
    });
};

export const countFrom = 3;
export const goFor = 600;

export const drawCount = (context: CanvasRenderingContext2D, text: string, age: number): void => {
    const radius = sizes.huge;
    const shown = ease(age / fadeFor);
    context.globalAlpha = text === String(countFrom) ? shown : 1;
    drawBoxes(context, [{ x: boardWidth / 2 - radius, y: boardHeight / 2 - radius, width: radius * 2, height: radius * 2, radius }], { fill: colours.chrome, depth: depths.panel });
    context.globalAlpha = shown;
    drawText(context, text, boardWidth / 2, boardHeight / 2, { size: text.length > 2 ? sizes.display : sizes.huge, weight: 700, align: "center" });
    context.globalAlpha = 1;
};

export const noticeLog = { bottom: 0 };

export const drawNotice = (context: CanvasRenderingContext2D, notice: Notice): void => {
    const width = textWidth(context, notice.text, sizes.body, 700) + padding * 2 + gap;
    const box = { x: (boardWidth - width) / 2, y: notice.top ?? hudHeight + gap, width, height: pillHeight, radius: radii.pill, tint: notice.soft ? null : notice.bad ? colours.dangerTonal : colours.tonal };
    noticeLog.bottom = Math.max(noticeLog.bottom, box.y + box.height);
    drawBoxes(context, [box]);
    drawText(context, notice.text, boardWidth / 2, box.y + pillHeight / 2, { size: sizes.body, weight: 700, colour: notice.soft ? colours.textSoft : colours.text, align: "center" });
};

export const stampFor = 1800;
export const newsOutFor = 3500;
export const drawStamp = (context: CanvasRenderingContext2D, text: string, age: number): void => {
    if (age >= stampFor) return;
    const size = 1 + 0.5 * (1 - ease(age / fadeFor));
    const width = textWidth(context, text, sizes.huge, 700) + sizes.huge;
    const height = sizes.huge * 1.7;
    context.save();
    context.globalAlpha = Math.min(1, age / fadeFor, (stampFor - age) / fadeFor);
    context.translate(boardWidth / 2, boardHeight / 2);
    context.scale(size, size);
    drawBoxes(context, [{ x: -width / 2, y: -height / 2, width, height, radius: radii.board, tint: colours.dangerTonal }], { fill: colours.chrome, depth: depths.panel });
    drawText(context, text, 0, 0, { size: sizes.huge, weight: 700, align: "center" });
    context.restore();
};

interface RoundsView {
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    out: { [slot: number]: number | undefined };
    points: { [slot: number]: number };
}

export const isWatching = (page: DrawPage): boolean => Boolean(page.players?.some((player) => player.slot === page.you && player.watching));

const roundNoticeOf = (view: RoundsView, page: DrawPage, rounds: number) => {
    const you = page.you ?? -1;
    if (view.points[you] === undefined || isWatching(page)) return null;
    if (view.endedAt !== null) {
        const name = page.players?.find((player) => player.slot === view.winner)?.name;
        const draw = Object.keys(view.points).every((slot) => view.out[Number(slot)] !== undefined);
        return { text: name ? `${name} wins round ${view.round}` : `Round ${view.round} is ${draw ? "a draw" : "over"}`, since: view.endedAt };
    }
    if (view.round > 1 && page.now < view.goAt) return { text: `Round ${view.round} of ${rounds}`, since: view.goAt - countFrom * 1000 };
    return null;
};

export const drawBetweenRounds = (context: CanvasRenderingContext2D, view: RoundsView, page: DrawPage, rounds: number): void => {
    const notice = roundNoticeOf(view, page, rounds);
    if (notice) {
        context.globalAlpha = ease((page.now - notice.since) / fadeFor);
        drawNotice(context, notice);
        context.globalAlpha = 1;
    }
    const left = view.goAt - page.now;
    if (view.round > 1 && left > 0 && left <= countFrom * 1000) drawCount(context, String(Math.ceil(left / 1000)), Math.ceil(left / 1000) * 1000 - left);
    else if (view.round > 1 && view.endedAt === null && left <= 0 && -left < goFor) drawCount(context, "Go", -left);
};

export const roundTop = hudHeight + 40;
export const belowRound = roundTop + sizes.body / 2 + gap;
export const drawRound = (context: CanvasRenderingContext2D, round: number, rounds?: number): void =>
    drawText(context, rounds ? `Round ${round} of ${rounds}` : `Round ${round}`, boardWidth / 2, roundTop, { size: sizes.body, weight: 700, colour: colours.textSoft, align: "center" });

export const cueTop = hudHeight + gap;
export const belowCue = cueTop + pillHeight + gap;
export const drawCue = (context: CanvasRenderingContext2D, text: string, colour: string, tint: string | null, markWidth: number): Box => {
    const fitted = fitText(context, text, boardWidth - edge * 2 - gap * 3 - markWidth, sizes.body, 700);
    const width = gap * 3 + markWidth + textWidth(context, fitted, sizes.body, 700);
    const box = { x: (boardWidth - width) / 2, y: cueTop, width, height: pillHeight, radius: radii.pill, tint };
    drawBoxes(context, [box]);
    drawText(context, fitted, box.x + gap * 2 + markWidth, cueTop + pillHeight / 2, { size: sizes.body, weight: 700, colour });
    return box;
};

const bars = 5;
const barWidth = 6;
const barSpace = 4;
export const drawMusicCue = (context: CanvasRenderingContext2D, text: string, colour: string, tint: string | null, playing: boolean, now: number): void => {
    const box = drawCue(context, text, colours.text, tint, bars * barWidth + (bars - 1) * barSpace);
    const middle = cueTop + pillHeight / 2;
    context.fillStyle = colour;
    context.beginPath();
    for (let bar = 0; bar < bars; bar++) {
        const height = playing ? 8 + 20 * (0.5 + 0.5 * Math.sin(now / 140 + bar * 1.9)) : barWidth;
        context.roundRect(box.x + gap + bar * (barWidth + barSpace), middle - height / 2, barWidth, height, barWidth / 2);
    }
    context.fill();
};

export const drawFinds = (context: CanvasRenderingContext2D, finds: readonly { slot: number; text?: string }[], x: number, y: number, tint: string | null = null): void => {
    if (!finds.length) return;
    const widths = finds.map((find) => markers.small * 2 + (find.text ? tileGap + textWidth(context, find.text, sizes.label, 700) : 0));
    const width = gap * 2 + widths.reduce((sum, each) => sum + each + gap, -gap);
    const left = clamp(x - width / 2, edge, boardWidth - edge - width);
    const lefts = widths.map((each, index) => left + gap + widths.slice(0, index).reduce((sum, earlier) => sum + earlier + gap, 0));
    const middle = y + tagHeight / 2;
    drawBoxes(context, [{ x: left, y, width, height: tagHeight, radius: radii.pill, tint }]);
    drawMarkers(
        context,
        finds.map((find, index) => ({ slot: find.slot, x: lefts[index] + markers.small, y: middle, size: markers.small })),
    );
    finds.forEach((find, index) => {
        if (find.text) drawText(context, find.text, lefts[index] + markers.small * 2 + tileGap, middle, { size: sizes.label, weight: 700 });
    });
};

export const drawOutline = (context: CanvasRenderingContext2D, box: Box, colour: string): void => {
    context.beginPath();
    context.roundRect(box.x - ringGap / 2, box.y - ringGap / 2, box.width + ringGap, box.height + ringGap, box.radius + ringGap / 2);
    context.lineWidth = strokes.ring;
    context.strokeStyle = colour;
    context.stroke();
};

export const drawPlate = (context: CanvasRenderingContext2D, text: string, x: number, y: number, size: number = sizes.label, tint: string | null = null): void => {
    const [width, height] = [textWidth(context, text, size, 700) + size, size * 1.5];
    drawBoxes(context, [{ x: x - width / 2, y: y - height / 2, width, height, radius: radii.pill, tint }]);
    drawText(context, text, x, y, { size, weight: 700, align: "center" });
};

export interface Card {
    slot: number;
    value: string;
    scored: boolean;
    since: number;
    tint?: string;
}

export const cardsTop = 740;
const cardWidth = 200;
const cardHeight = 132;

export const drawResultCards = (context: CanvasRenderingContext2D, cards: readonly Card[], page: DrawPage): void => {
    const base = context.globalAlpha;
    const shown = cards.map((card) => base * ease((page.now - card.since) / fadeFor));
    const width = Math.min(cardWidth, (boardWidth - edge * 2 - (cards.length - 1) * gap) / cards.length);
    const boxes = cards.map((card, place) => ({ x: (boardWidth - width) / 2 + (place - (cards.length - 1) / 2) * (width + gap), y: cardsTop, width, height: cardHeight, radius: radii.panel, tint: card.tint ?? (card.scored ? colours.goodTonal : null) }));
    boxes.forEach((box, place) => {
        context.globalAlpha = shown[place];
        drawShadows(context, [box]);
    });
    cards.forEach((card, place) => {
        const x = boxes[place].x + width / 2;
        const name = page.players?.find((player) => player.slot === card.slot)?.name ?? "";
        context.globalAlpha = shown[place];
        drawBoxes(context, [boxes[place]], { depth: null });
        drawMarkers(context, [{ slot: card.slot, x, y: cardsTop + 34, size: markers.card }]);
        drawText(context, fitText(context, name, width - gap * 2, sizes.label, 500), x, cardsTop + 72, { size: sizes.label, weight: 500, colour: colours.textSoft, align: "center" });
        const valueSize = Math.min(sizes.title, Math.floor((sizes.title * (width - gap * 2)) / textWidth(context, card.value, sizes.title, 700)));
        drawText(context, card.value, x, cardsTop + 106, { size: valueSize, weight: 700, colour: card.scored ? colours.text : colours.textSoft, align: "center" });
    });
    context.globalAlpha = base;
};

export const drawHud = (context: CanvasRenderingContext2D, { title, progress, rule, endsAt, now, scores, you, notice }: Hud): void => {
    drawScrims(context);
    const middle = pillTop + pillHeight / 2;
    const named = title ? textWidth(context, title, sizes.title, 700) + gap : 0;
    const titleWidth = named + (progress ? textWidth(context, progress, sizes.label) + gap * 2 : gap);
    if (progress) drawText(context, progress, edge + named, middle + 3, { size: sizes.label, colour: colours.textSoft });
    if (title) drawText(context, title, edge, middle, { size: sizes.title, weight: 700, colour: "#ffffff" });
    const timed = endsAt != null && now != null;
    const timer = timerWidth(context);
    if (timed) drawTimerIn(context, { x: boardWidth - edge - timer + padding, y: pillTop, width: timer, height: pillHeight, radius: 0 }, endsAt - now);
    if (rule) {
        const from = edge + titleWidth;
        const to = scoresAt.x - scoresAt.reach * 2;
        const text = fitText(context, rule, to - from, sizes.body, 500);
        const width = textWidth(context, text, sizes.body, 500);
        drawText(context, text, clamp((boardWidth - width) / 2, from, to - width), middle, { size: sizes.body, weight: 500 });
    }
    if (scores?.length) drawScores(context, scores, you);
    if (notice) drawNotice(context, notice);
};

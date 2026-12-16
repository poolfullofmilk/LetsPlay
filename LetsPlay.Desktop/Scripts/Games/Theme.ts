import type { DrawPage, ScorePill } from "./Contract.ts";
import { drawBurst } from "./Toon.ts";
import { drawMarker, drawMarkers, lookOf } from "./Players.ts";

// The Board Every Page Draws, Scaled To Its Window
export const boardWidth = 1920;
export const boardHeight = 1080;
export const hudHeight = 72;

// A Hex Colour At A Share Of Its Strength
export const alpha = (colour: string, share: number): string => `${colour}${Math.round(share * 255).toString(16).padStart(2, "0")}`;

// Alphas On One Scale: Tints, Faded Things And Glows, Soft Things, Other Players Beside Your Own
export const alphas = { tint: 0.2, faded: 0.35, soft: 0.6, others: 0.8 };

// The App's Tokens, Nothing Else, Each Tonal Its Colour At A Tint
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
    hover: "rgba(0, 0, 0, 0.12)",
    accent: "#b1d1fe",
    ...hues,
    tonal: alpha(hues.accentBlue, alphas.tint),
    dangerTonal: alpha(hues.danger, alphas.tint),
    warningTonal: alpha(hues.warning, alphas.tint),
    goodTonal: alpha(hues.good, alphas.tint),
};

// Ground And Scenery, Muted Tones
export const terrain = {
    shadow: "rgba(0, 0, 0, 0.22)",
    foam: "rgba(255, 255, 255, 0.22)",
    wave: "rgba(255, 255, 255, 0.10)",
    water: "#1f3a4d",
    deep: "rgba(0, 0, 0, 0.14)",
    shoal: "#234558",
    shallows: "#2a5269",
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

// Text Sizes, Radii And Spacing On One Scale
export const sizes = { label: 24, body: 28, title: 32, heading: 40, display: 72, huge: 112 };
export const radii = { board: 30, panel: 20, pill: 15, inner: 10, small: 6 };
export const gap = 16;
// Side Margin, So Corner Pills Clear The Board's Rounded Corners
export const edge = 48;
export const pillHeight = 56;
export const tagHeight = 36;
// Text Keeps This Far From The Ends Of Its Pill Or Row
export const padding = 20;
const pillTop = (hudHeight - pillHeight) / 2;

// Lines On One Scale: Hairlines, Thin Outlines, Rings, Bold Rims
export const strokes = { hair: 2, thin: 3, ring: 5, bold: 6 };
// Markers Beside Text: Small In Tags And Pills, Larger On Cards
export const markers = { small: 10, card: 14 };
// Your Pointer Where A Game Draws It, And How Far A Ring Sits Outside What It Marks
export const pointerSize = 12;
export const ringGap = 12;
// Tiles Of A Grid Sit Half A Gap Apart
export const tileGap = gap / 2;

// The App's Depths, One Soft Layer Each
export const depths = {
    slight: { drop: 2, blur: 10, alpha: 0.2 },
    panel: { drop: 4, blur: 20, alpha: 0.4 },
};

export type Depth = typeof depths.slight;

// A Rounded Box, Tinted Over The Glass By tint
export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    tint?: string | null;
}

export interface TextStyle {
    size?: number;
    weight?: number;
    colour?: string;
    align?: CanvasTextAlign;
    baseline?: CanvasTextBaseline;
}

export interface Notice {
    text: string;
    top?: number;
    soft?: boolean;
    bad?: boolean;
}

// What drawHud Shows, Every Part Left Out When Missing
export interface Hud {
    title?: string | null;

    // How Far The Party Is, Soft Beside The Title
    progress?: string | null;
    rule?: string | null;
    endsAt?: number | null;
    now?: number | null;
    scores?: ScorePill[] | null;
    you?: number;
    notice?: Notice | null;
}

// The Scoreboard's Button, open While Its Table Shows
export const scoresAt = { x: 1650, y: hudHeight / 2, reach: 36, open: false };

// Fades Take 150 Ms, Hovers And Presses 120 Ms, Eased Out
export const fadeFor = 150;
export const pressFor = 120;
export const ease = (share: number): number => 1 - (1 - Math.min(1, Math.max(0, share))) ** 3;

// Reveals And Results Show 1.5 S, Things Leaving Fade Over 1 S
export const revealFor = 1500;
export const fadeOutFor = 1000;

// Timer Drains And Turns Amber In The Last 10 S
export const hurryFor = 10000;

export const font = (size: number, weight = 400): string => `${weight} ${size}px Nunito, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;

const stateInks = new Set([colours.danger, colours.good, colours.warning]);
export const drawText = (context: CanvasRenderingContext2D, text: string, x: number, y: number, { size = sizes.label, weight = 400, colour = colours.text, align = "left", baseline = "middle" }: TextStyle = {}): void => {
    context.font = font(size, weight);
    context.fillStyle = colour;
    context.textAlign = align;
    context.textBaseline = baseline;
    // Big And Coloured Words Keep A Dark Edge
    if ((size >= sizes.title && colour !== colours.chrome) || stateInks.has(colour)) {
        context.lineJoin = "round";
        context.lineWidth = size * 0.13;
        context.strokeStyle = "rgba(22, 16, 46, 0.8)";
        context.strokeText(text, x, y);
    }
    context.fillText(text, x, y);
};

// Every Frame Measures The Same Names And Numbers, So Each Is Measured Once
// Ponytail: Cleared Whole Past 2000, A Smarter Eviction Only If Games Show Endless Text
const measured = new Map<string, number | string>();
const remember = <Value extends number | string>(key: string, value: Value): Value => {
    // Not Before The Font Is In, Or A Fallback's Width Would Stick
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
    return remember(key, context.measureText(String(text)).width);
};

// Cut With An Ellipsis To Fit, Nothing Under Two Letters
export const fitText = (context: CanvasRenderingContext2D, text: string | number, width: number, size: number, weight = 400): string => {
    let fitted = String(text);
    if (textWidth(context, fitted, size, weight) <= width) return fitted;
    const key = `f ${width} ${size} ${weight} ${fitted}`;
    const known = measured.get(key);
    if (typeof known === "string") return known;
    // Cut By Code Points, Never Inside An Emoji
    context.font = font(size, weight);
    const letters = [...fitted];
    while (letters.length > 2 && context.measureText(`${letters.join("")}…`).width > width) letters.pop();
    return remember(key, letters.length > 2 ? `${letters.join("").trimEnd()}…` : "");
};

// Seconds Left As 0:42, Never Below Zero
export const timeText = (milliseconds: number): string => {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

// A Time Taken, As LetsClip Writes It: 0.3s, 45s, 1m5.2s, 1h2m, Zero Parts Left Out
export const durationText = (milliseconds: number): string => {
    const tenths = Math.round(Math.max(0, milliseconds) / 100);
    const hours = Math.floor(tenths / 36000);
    const minutes = Math.floor(tenths / 600) % 60;
    const rest = (tenths % 600) / 10;
    const text = `${hours ? `${hours}h` : ""}${minutes ? `${minutes}m` : ""}`;
    return rest > 0 || !text ? `${text}${rest}s` : text;
};

// A Count With Its Noun, 1 Hit Or 3 Hits
export const countText = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`;

// How Long A Role Has Shown Its Current Thing On This Page, For Fades The View Cannot Time: Hovers And Your Own Picks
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

// Depth As Soft Rings Round The Outline, Never A Blur: 12 Of Them, So No Step Shows
const rings = 12;

export const drawShadowOf = (context: CanvasRenderingContext2D, depth: Depth, outline: () => void): void => {
    context.save();
    context.beginPath();
    outline();
    context.strokeStyle = "#000000";
    context.lineJoin = "round";
    context.translate(0, depth.drop);
    // Rings Span The Blur Round The Edge, Half Dark There
    context.globalAlpha *= 1 - (1 - depth.alpha) ** (1 / rings);
    for (let ring = rings / 2 + 1; ring <= rings; ring++) {
        context.lineWidth = depth.blur * ((4 * ring) / rings - 2);
        context.stroke();
    }
    context.restore();
};

export const drawShadows = (context: CanvasRenderingContext2D, boxes: readonly Box[], depth: Depth = depths.slight): void => {
    if (!boxes.length) return;
    drawShadowOf(context, depth, () => {
        for (const box of boxes) context.roundRect(box.x, box.y, box.width, box.height, box.radius);
    });
};

// Floating Boxes: Shadow Once, Glass Once, Then Tints
export const drawBoxes = (context: CanvasRenderingContext2D, boxes: readonly Box[], { fill = colours.glass, depth = depths.slight }: { fill?: string; depth?: Depth | null } = {}): void => {
    if (!boxes.length) return;
    if (depth) drawShadows(context, boxes, depth);
    context.fillStyle = fill;
    context.beginPath();
    for (const box of boxes) context.roundRect(box.x, box.y, box.width, box.height, box.radius);
    context.fill();
    for (const box of boxes) {
        if (!box.tint) continue;
        context.fillStyle = box.tint;
        context.beginPath();
        context.roundRect(box.x, box.y, box.width, box.height, box.radius);
        context.fill();
    }
};

// Still Layers, Painted Once At The Canvas's Own Size
const layers = new Map<string, { key: string; canvas: HTMLCanvasElement }>();

// Cartoon Daylight: Each Still Scene Brought Towards The Same Light
const daylight = 1.7;

// Dark Scenes Listed By Hand, Reading Pixels Back Stalls
const darker: { [role: string]: number | undefined } = {
    musicalChairs: 1.8,
    quickDraw: 1.8,
    statues: 1.8,
    blendIn: 1.8,
    shortFuse: 1.8,
    glassBridgeDepth: 1.8,
    cursorTag: 1.9,
    sketchItDesk: 1.9,
    glassBridge: 1.9,
    mazeRace: 2.0,
    jaywalk: 2.0,
    hoops: 2.0,
    steadyHand: 2.1,
    pipeRushRoom: 2.1,
    orderUp: 2.1,
    quickDrawFrame: 2.3,
    oddOneOut: 2.3,
    cashOut: 2.4,
    loneWolf: 2.4,
    fruitSlice: 2.4,
    targetRush: 2.5,
    lightTrails: 2.5,
    memoryLights: 2.5,
    gemHeist: 2.5,
    wordTrap: 2.5,
    towerStack: 2.5,
    towerStackCrane: 2.5,
    "spin stage": 2.5,
    wallBall: 2.5,
    sketchIt: 2.5,
    pipeRush: 2.5,
    chainReaction: 2.5,
};
const gradeOf = (role: string): string => `brightness(${darker[role] ?? daylight}) saturate(1.45)`;

// Drawn Once, Right Over A Frame's First Still Layer
export const overLayer: { first: boolean; draw: (() => void) | null } = { first: true, draw: null };

// More Than One Game Draws, All Would Fill Memory
const layersKept = 8;
export const drawLayer = (context: CanvasRenderingContext2D, role: string, key: string, paint: (layer: CanvasRenderingContext2D) => void, graded = true): void => {
    const { width, height } = context.canvas;
    const sized = `${key} ${width} ${height}`;
    let layer = layers.get(role);
    if (layer?.key !== sized) {
        const canvas = layer?.canvas ?? globalThis.document?.createElement?.("canvas");
        const own = canvas?.getContext("2d");
        // Outside A Page Nothing Can Be Kept
        if (!canvas || !own) return paint(context);
        Object.assign(canvas, { width, height });
        // Never Painted Mid Shake, It Would Stay Crooked
        const { a, b, c, d } = context.getTransform();
        own.setTransform(a, b, c, d, 0, 0);
        paint(own);
        // Every Still Scene Brighter And Richer, In One Place
        if (graded) {
            own.save();
            own.resetTransform();
            own.globalCompositeOperation = "copy";
            own.filter = gradeOf(role);
            own.drawImage(canvas, 0, 0);
            own.restore();
        }
        layer = { key: sized, canvas };
    }
    // The Last Used Moves To The End, The First Goes
    layers.delete(role);
    layers.set(role, layer);
    if (layers.size > layersKept) layers.delete(layers.keys().next().value!);
    const { e: across, f: down } = context.getTransform();
    context.save();
    context.resetTransform();
    // A Shake Moves It, A Still One Fills The Edges
    if (overLayer.first && (across || down)) context.drawImage(layer.canvas, 0, 0);
    context.drawImage(layer.canvas, Math.round(across), Math.round(down));
    context.restore();
    overLayer.first = false;
    const over = overLayer.draw;
    overLayer.draw = null;
    over?.();
};

// A Round Zone: Its Tint Inside, Its Colour Round The Rim
export const drawZone = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string, tint: string, width = strokes.bold): void => {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = tint;
    context.fill();
    context.lineWidth = width;
    context.strokeStyle = colour;
    context.stroke();
};

// A Shield: Tinted, Its Light Blue Rim Thin
export const drawShield = (context: CanvasRenderingContext2D, x: number, y: number, radius: number): void => drawZone(context, x, y, radius, colours.accent, colours.tonal, strokes.thin);

// A Soft Glow, Faded In The Middle To Nothing At Its Radius
export const drawGlow = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string): void => {
    const glow = context.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, alpha(colour, alphas.faded));
    glow.addColorStop(1, alpha(colour, 0));
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
};

// A Thin Ring Filling Clockwise From The Top Over Its Track, Half A Ring Gap Outside size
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
    context.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + Math.min(1, Math.max(0, share)) * Math.PI * 2);
    context.stroke();
};

// The Board's Rim In One Colour: Amber While Statues Freezes, Red On Your Own Hit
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

// A Red Cross Over Whoever Is Out, Edged Dark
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

// A Hit Shows 300 Ms: A Ring Bursts 40 Px Round The Runner On Every Page, Your Own Also Flashes The Rim
export const hitFor = 300;
export const hitGrowth = 40;

// A Gold Gem With Facets, Gem Heist's And Treasure Trail's: Its Outline, Then The Gem
const traceGem = (context: CanvasRenderingContext2D, x: number, y: number, reach: number) => {
    context.moveTo(x - reach, y - reach * 0.25);
    context.lineTo(x - reach * 0.55, y - reach * 0.75);
    context.lineTo(x + reach * 0.55, y - reach * 0.75);
    context.lineTo(x + reach, y - reach * 0.25);
    context.lineTo(x, y + reach);
    context.closePath();
};

export const drawGem = (context: CanvasRenderingContext2D, x: number, y: number, reach: number): void => {
    drawShadowOf(context, depths.slight, () => traceGem(context, x, y, reach));
    context.beginPath();
    traceGem(context, x, y, reach);
    context.fillStyle = colours.warning;
    context.fill();
    // Facets: The Table, Then Lines Down To The Point
    context.beginPath();
    context.moveTo(x - reach, y - reach * 0.25);
    context.lineTo(x + reach, y - reach * 0.25);
    for (const side of [-1, 1]) {
        context.moveTo(x + side * reach * 0.55, y - reach * 0.75);
        context.lineTo(x + side * reach * 0.3, y - reach * 0.25);
        context.lineTo(x, y + reach);
    }
    context.lineWidth = strokes.hair;
    context.strokeStyle = colours.hover;
    context.stroke();
    context.beginPath();
    context.arc(x - reach * 0.45, y - reach * 0.48, reach * 0.14, 0, Math.PI * 2);
    context.fillStyle = colours.text;
    context.fill();
};

// Points Pop Up, Rising 40 Px As They Fade Over 600 Ms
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

// Ring Drains Over The Last 10 S, Blue To Amber
const hurryOf = (left: number): number => ease((hurryFor - left) / fadeFor);

const drawClock = (context: CanvasRenderingContext2D, x: number, y: number, left: number): void => {
    const base = context.globalAlpha;
    const hurry = hurryOf(left);
    const share = Math.min(1, Math.max(0, left / hurryFor));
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

// A Fixed Width, So Ticking Digits Never Shift It
export const timerWidth = (context: CanvasRenderingContext2D): number => padding * 2 + 22 + 12 + textWidth(context, "00:00", sizes.title, 700);

// The Timer Inside A Box Already Drawn
export const drawTimerIn = (context: CanvasRenderingContext2D, box: Box, left: number): void => {
    const middle = box.y + box.height / 2;
    drawClock(context, box.x + padding + 11, middle, left);
    drawTime(context, box.x + padding + 34 + (box.width - padding * 2 - 34) / 2, middle, left);
};

// Dark Fades Behind The Top And Bottom Rows, No Boxes
const scrim = 110;
const drawScrims = (context: CanvasRenderingContext2D): void => {
    for (const side of [0, boardHeight]) {
        const fade = context.createLinearGradient(0, side, 0, Math.abs(side - scrim));
        for (const [share, strength] of [
            [0, 0.86],
            [0.5, 0.6],
            [0.75, 0.2],
            [1, 0],
        ]) fade.addColorStop(share, `rgba(24, 18, 58, ${strength * 0.85})`);
        context.fillStyle = fade;
        context.fillRect(0, side ? boardHeight - scrim : 0, boardWidth, scrim);
    }
};

// Bottom Row: Each Player's Shape, Name And Score, You Tinted; Past 8 A Name Would Keep 3 Letters, So Every Pill Shows Shape And Score Alone
export const namedPills = 8;
export const pillBoxes = (count: number): Box[] => {
    const apart = gap * 2;
    const width = Math.min(320, (boardWidth - edge * 2 - (count - 1) * apart) / count);
    const left = (boardWidth - (count * width + (count - 1) * apart)) / 2;
    return Array.from({ length: count }, (_, place) => ({ x: left + place * (width + apart), y: boardHeight - pillTop - pillHeight, width, height: pillHeight, radius: radii.pill }));
};

// Each Score's Pill As Last Drawn
export const pillsAt = new Map<number, Box>();

// When A Score Last Went Up, Its Pill Cheers Then
const cheerFor = 650;
const counted = new Map<number, { value: string; at: number }>();
const cheerOf = (slot: number, value: string): number => {
    const last = counted.get(slot);
    if (last?.value !== value) counted.set(slot, { value, at: last && parseFloat(value) > parseFloat(last.value) ? performance.now() : -Infinity });
    return (performance.now() - counted.get(slot)!.at) / cheerFor;
};

// Where A Name Starts, After The Shape
const scoreLeft = markers.card * 2 + 12;
const drawScores = (context: CanvasRenderingContext2D, scores: readonly ScorePill[], you?: number): void => {
    const count = scores.length;
    const boxes = pillBoxes(count);
    const middle = boardHeight - pillTop - pillHeight / 2 - 3;
    scores.forEach((score, place) => {
        const box = boxes[place];
        pillsAt.set(score.slot, box);
        const cheer = cheerOf(score.slot, String(score.value));
        const jump = cheer < 1 ? Math.sin(cheer * Math.PI) : 0;
        // A Line In Their Colour, Yours Full, Red Once Out
        context.fillStyle = score.out ? colours.danger : alpha(lookOf(score.slot).colour, score.slot === you ? 1 : alphas.soft);
        context.globalAlpha = score.away ? alphas.faded : 1;
        context.beginPath();
        context.roundRect(box.x, box.y + box.height - strokes.ring, box.width, strokes.ring, strokes.ring / 2);
        context.fill();
        drawMarker(context, score.slot, box.x + markers.card, middle - jump * 14, markers.card * (1 + jump * 0.3));
        drawBurst(context, box.x + box.width - 20, middle, 90, lookOf(score.slot).colour, cheer);
        if (score.out) context.globalAlpha = alphas.soft;

        // Away Or Out Reads As A Word Before The Score
        const state = score.away ? "Away" : score.out && score.value !== "Out" ? "Out" : null;
        const awayWidth = state ? textWidth(context, state, sizes.label, 700) + 12 : 0;
        const value = fitText(context, String(score.value), box.width - scoreLeft - awayWidth, sizes.title, 700);
        const valueWidth = textWidth(context, value, sizes.title, 700);
        drawText(context, value, box.x + box.width, middle - jump * 8, { size: sizes.title * (1 + jump * 0.35), weight: 700, colour: score.value === "Out" ? colours.danger : colours.text, align: "right" });
        const room = box.width - scoreLeft - valueWidth - 12 - awayWidth;
        const name = count <= namedPills && room > 40 ? fitText(context, score.name ?? "", room, sizes.body, 600) : "";
        if (name) drawText(context, name, box.x + scoreLeft, middle, { size: sizes.body, weight: 600, colour: score.slot === you ? colours.accent : colours.text });
        context.globalAlpha = 1;
        if (state) drawText(context, state, box.x + box.width - valueWidth - 12, middle, { size: sizes.label, weight: 700, colour: score.away ? colours.warning : colours.danger, align: "right" });
        if (score.out) drawCross(context, box.x + markers.card, middle, markers.card * 1.2);
    });
};

// The Last 3 S Count Down, Then Go Shows Briefly
export const countFrom = 3;
export const goFor = 600;

// A Big Count In The Middle, Each Fading In
export const drawCount = (context: CanvasRenderingContext2D, text: string, age: number): void => {
    const radius = sizes.huge;
    const shown = ease(age / fadeFor);
    // Solid Disc Fades In Once, No Game Shows Through
    context.globalAlpha = text === String(countFrom) ? shown : 1;
    drawBoxes(context, [{ x: boardWidth / 2 - radius, y: boardHeight / 2 - radius, width: radius * 2, height: radius * 2, radius }], { fill: colours.chrome, depth: depths.panel });
    context.globalAlpha = shown;
    drawText(context, text, boardWidth / 2, boardHeight / 2 + 4, { size: text.length > 2 ? sizes.display : sizes.huge, weight: 700, colour: colours.accent, align: "center" });
    context.globalAlpha = 1;
};

// Lowest Notice Drawn This Frame, So Hints Stack Below It
export const noticeLog = { bottom: 0 };

// One Line Under The Top Row, Light Blue Or Soft
export const drawNotice = (context: CanvasRenderingContext2D, notice: Notice): void => {
    const width = textWidth(context, notice.text, sizes.body, 700) + padding * 2 + 16;
    const box = { x: (boardWidth - width) / 2, y: notice.top ?? hudHeight + gap, width, height: pillHeight, radius: radii.pill, tint: notice.soft ? null : notice.bad ? colours.dangerTonal : colours.tonal };
    noticeLog.bottom = Math.max(noticeLog.bottom, box.y + box.height);
    drawBoxes(context, [box]);
    drawText(context, notice.text, boardWidth / 2, box.y + pillHeight / 2, { size: sizes.body, weight: 700, colour: notice.soft ? colours.textSoft : notice.bad ? colours.danger : colours.accent, align: "center" });
};

// Your Own Out, Stamped Big In The Middle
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
    drawText(context, text, 0, 4, { size: sizes.huge, weight: 700, colour: colours.danger, align: "center" });
    context.restore();
};

// What A Rounds Game Shows Between Rounds
export interface RoundsView {
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    out: { [slot: number]: number | undefined };
    points: { [slot: number]: number };
}

// Back In Their Seat Mid Game, So They Only Watch
export const isWatching = (page: DrawPage): boolean => Boolean(page.players?.some((player) => player.slot === page.you && player.watching));

// One Line: The Result Or The Next Round
const roundNoticeOf = (view: RoundsView, page: DrawPage, rounds: number) => {
    const you = page.you ?? -1;
    if (view.points[you] === undefined || isWatching(page)) return null;
    if (view.endedAt !== null) {
        const name = page.players?.find((player) => player.slot === view.winner)?.name;
        // Nobody Left Means The Last Went Out Together
        const draw = Object.keys(view.points).every((slot) => view.out[Number(slot)] !== undefined);
        return { text: name ? `${name} wins round ${view.round}` : `Round ${view.round} is ${draw ? "a draw" : "over"}`, since: view.endedAt };
    }
    if (view.round > 1 && page.now < view.goAt) return { text: `Round ${view.round} of ${rounds}`, since: view.goAt - countFrom * 1000 };
    return null;
};

// That Line Fading In, Then 3 2 1 Go Before Each Round But The First, Which Counts With The Party
export const drawBetweenRounds = (context: CanvasRenderingContext2D, view: RoundsView, page: DrawPage, rounds: number): void => {
    const notice = roundNoticeOf(view, page, rounds);
    if (notice) {
        context.globalAlpha = ease((page.now - notice.since) / fadeFor);
        drawNotice(context, notice);
        context.globalAlpha = 1;
    }
    const left = view.goAt - page.now;
    if (view.round > 1 && left > 0 && left <= countFrom * 1000) drawCount(context, String(Math.ceil(left / 1000)), Math.ceil(left / 1000) * 1000 - left);
    // A Round Already Over Shows No Go
    else if (view.round > 1 && view.endedAt === null && left <= 0 && -left < goFor) drawCount(context, "Go", -left);
};

// The Round Under The Top Row, Notices Below It: Round 2 of 6, Or Round 3 Without A Count
export const roundTop = hudHeight + 40;
export const belowRound = roundTop + sizes.body / 2 + gap;
export const drawRound = (context: CanvasRenderingContext2D, round: number, rounds?: number): void =>
    drawText(context, rounds ? `Round ${round} of ${rounds}` : `Round ${round}`, boardWidth / 2, roundTop, { size: sizes.body, weight: 700, colour: colours.textSoft, align: "center" });

// A Cue Under The Top Row, Its Mark Drawn Left Of The Text, Notices Below It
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

// Bars Dance In The Cue While The Music Plays, So Sound Is Optional
const bars = 5;
const barWidth = 6;
const barSpace = 4;
export const drawMusicCue = (context: CanvasRenderingContext2D, text: string, colour: string, tint: string | null, playing: boolean, now: number): void => {
    const box = drawCue(context, text, colour, tint, bars * barWidth + (bars - 1) * barSpace);
    const middle = cueTop + pillHeight / 2;
    context.fillStyle = colour;
    context.beginPath();
    for (let bar = 0; bar < bars; bar++) {
        const height = playing ? 8 + 20 * (0.5 + 0.5 * Math.sin(now / 140 + bar * 1.9)) : barWidth;
        context.roundRect(box.x + gap + bar * (barWidth + barSpace), middle - height / 2, barWidth, height, barWidth / 2);
    }
    context.fill();
};

// Who Scored Or Picked: Their Markers, Each With Its Text, In One Tag Centred On x
export const drawFinds = (context: CanvasRenderingContext2D, finds: readonly { slot: number; text?: string }[], x: number, y: number, tint: string | null = null): void => {
    if (!finds.length) return;
    const widths = finds.map((find) => markers.small * 2 + (find.text ? gap / 2 + textWidth(context, find.text, sizes.label, 700) : 0));
    const width = gap * 2 + widths.reduce((sum, each) => sum + each + gap, -gap);
    const left = Math.min(Math.max(x - width / 2, edge), boardWidth - edge - width);
    const lefts = widths.map((each, index) => left + gap + widths.slice(0, index).reduce((sum, earlier) => sum + earlier + gap, 0));
    const middle = y + tagHeight / 2;
    drawBoxes(context, [{ x: left, y, width, height: tagHeight, radius: radii.pill, tint }]);
    drawMarkers(
        context,
        finds.map((find, index) => ({ slot: find.slot, x: lefts[index] + markers.small, y: middle, size: markers.small })),
    );
    finds.forEach((find, index) => {
        if (find.text) drawText(context, find.text, lefts[index] + markers.small * 2 + gap / 2, middle, { size: sizes.label, weight: 700 });
    });
};

// A Result Card: Whose, Its Value In Colour, Green Once It Scored, Fading In From since
export interface Card {
    slot: number;
    value: string;
    colour: string;
    scored: boolean;
    since: number;
}

// Result Cards In One Centred Row, Low On The Board
export const cardsTop = 740;
const cardWidth = 200;
const cardHeight = 128;

export const drawResultCards = (context: CanvasRenderingContext2D, cards: readonly Card[], page: DrawPage): void => {
    const base = context.globalAlpha;
    const shown = cards.map((card) => base * ease((page.now - card.since) / fadeFor));
    // Narrower Past 8, So 10 Still Fit Between The Edges
    const width = Math.min(cardWidth, (boardWidth - edge * 2 - (cards.length - 1) * gap) / cards.length);
    const boxes = cards.map((card, place) => ({ x: (boardWidth - width) / 2 + (place - (cards.length - 1) / 2) * (width + gap), y: cardsTop, width, height: cardHeight, radius: radii.panel, tint: card.scored ? colours.goodTonal : null }));
    // Every Shadow First, So None Darkens A Card Beside It
    boxes.forEach((box, place) => {
        context.globalAlpha = shown[place];
        drawShadows(context, [box]);
    });
    cards.forEach((card, place) => {
        const x = boxes[place].x + width / 2;
        const name = page.players?.find((player) => player.slot === card.slot)?.name ?? "";
        context.globalAlpha = shown[place];
        drawBoxes(context, [boxes[place]], { depth: null });
        drawMarkers(context, [{ slot: card.slot, x, y: cardsTop + 36, size: markers.card }]);
        drawText(context, fitText(context, name, width - gap * 2, sizes.label, 500), x, cardsTop + 76, { size: sizes.label, weight: 500, colour: colours.textSoft, align: "center" });
        // A Value Too Wide Shrinks Rather Than Lose Its Digits
        const valueSize = Math.min(sizes.title, Math.floor((sizes.title * (width - gap * 2)) / textWidth(context, card.value, sizes.title, 700)));
        drawText(context, card.value, x, cardsTop + 108, { size: valueSize, weight: 700, colour: card.colour, align: "center" });
    });
    context.globalAlpha = base;
};

// Floating Glass: Title Left, Rule Centred, Time Right, Scores Below
export const drawHud = (context: CanvasRenderingContext2D, { title, progress, rule, endsAt, now, scores, you, notice }: Hud): void => {
    drawScrims(context);
    const middle = pillTop + pillHeight / 2;
    const named = title ? textWidth(context, title, sizes.title, 700) + gap : 0;
    const titleWidth = named + (progress ? textWidth(context, progress, sizes.label) + gap * 2 : gap);
    if (progress) drawText(context, progress, edge + named, middle + 2, { size: sizes.label, colour: colours.textSoft });
    if (title) drawText(context, title, edge, middle, { size: sizes.title, weight: 700, colour: "#ffffff" });
    // Its Right Edge On The Last Score's
    const timed = endsAt != null && now != null;
    const timer = timerWidth(context);
    if (timed) drawTimerIn(context, { x: boardWidth - edge - timer + padding, y: pillTop, width: timer, height: pillHeight, radius: 0 }, endsAt - now);
    if (rule) {
        // Centred On The Board, Pushed Clear Of Title And Timer
        const from = edge + titleWidth;
        const to = scoresAt.x - scoresAt.reach * 2;
        const text = fitText(context, rule, to - from, sizes.body, 500);
        const width = textWidth(context, text, sizes.body, 500);
        drawText(context, text, Math.min(Math.max((boardWidth - width) / 2, from), to - width), middle, { size: sizes.body, weight: 500 });
    }
    if (scores?.length) drawScores(context, scores, you);
    if (notice) drawNotice(context, notice);
};

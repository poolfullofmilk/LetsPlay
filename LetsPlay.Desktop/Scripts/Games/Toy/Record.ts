import { clamp } from "../Geometry.ts";
import { colours, terrain } from "../Theme.ts";
import type { Diorama, Piece, Stand } from "./Diorama.ts";
import type { Flat, Kind, Mould, Rgba, Skin } from "./Mould.ts";
import { areaOf, moved, placed, rgbaOf, sized, spun } from "./Mould.ts";
import type { Turned } from "./Outlines.ts";
import { boundsOf, crossed, evened, Field, grownLoop, holds, joined, nested, Outlines, roundOf, shareIn, stroked, thinned, without } from "./Outlines.ts";
import { lampsAtOnce } from "./Shaders.ts";
import type { Mood } from "./Stage.ts";
import { lean, rise } from "./Stage.ts";
import type { Box, Build } from "./Toys.ts";
import { drawToy, hasToys } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;

const wide = 1920;
const high = 1080;
const cell = 8;

const dressed: { [name in keyof typeof terrain]?: readonly [Kind, string] } = {
    water: ["water", "#2f8fbf"],
    shoal: ["water", "#56b4d0"],
    shallows: ["water", "#3fa3c9"],
    surf: ["water", "#a4e2e8"],
    pool: ["water", "#2f9aa8"],
    cascade: ["water", "#9fe0ea"],
    sand: ["sand", "#ecd7a4"],
    lane: ["sand", "#d2ba92"],
    grass: ["grass", "#8cc063"],
    meadow: ["grass", "#97c96c"],
    field: ["grass", "#a8c860"],
    jungle: ["grass", "#5f9a58"],
    tuft: ["felt", "#79b860"],
    leaf: ["felt", "#7fc25a"],
    frond: ["felt", "#5fae50"],
    reed: ["felt", "#5f9a5c"],
    moss: ["felt", "#7fb066"],
    lichen: ["felt", "#b5b878"],
    pine: ["foliage", "#3f8a5c"],
    thicket: ["foliage", "#4a8650"],
    canopy: ["foliage", "#569c5c"],
    crown: ["foliage", "#64ae62"],
    crop: ["cloth", "#dcc45c"],
    trunk: ["wood", "#8a5f3f"],
    timber: ["wood", "#7a5235"],
    plank: ["wood", "#c8955c"],
    thatch: ["wood", "#dcb060"],
    rock: ["stone", "#aeb0b2"],
    crag: ["stone", "#8a8e92"],
    cliff: ["stone", "#93a3b3"],
    wall: ["stone", "#9a9c84"],
    ruin: ["stone", "#cfc7a8"],
    slab: ["stone", "#ddd6c2"],
    floor: ["stone", "#a9a68c"],
    stone: ["stone", "#b5b096"],
    plaster: ["clay", "#fff0d6"],
    tile: ["painted", "#d9583f"],
    slate: ["painted", "#5f86a8"],
    macaw: ["painted", "#4f9fe8"],
    sail: ["cloth", "#fff8ea"],
    lava: ["glow", "#ff8a3c"],
    snow: ["cotton", "#e6eef7"],
    bank: ["cotton", "#cfdbe8"],
    drift: ["cotton", "#e0e9f3"],
    pack: ["cotton", "#d3deea"],
    powder: ["cotton", "#eaf1f9"],
    cap: ["cotton", "#ffffff"],
    capShade: ["cotton", "#d8e3ee"],
    ice: ["glass", "#a9d8ec"],
    glaze: ["glass", "#8cc6e0"],
    bloom: ["clay", "#ff9fc0"],
    gold: ["metal", "#ffce4a"],
};
const grainOf = (loops: readonly Flat[][]): number => {
    const [homeX, homeY] = loops[0][0];
    let [area, across, down, farX, farY, skew] = [0, 0, 0, 0, 0, 0];
    for (const loop of loops)
        loop.forEach((spot, index) => {
            const next = loop[(index + 1) % loop.length];
            const [a, b, c, d] = [spot[0] - homeX, spot[1] - homeY, next[0] - homeX, next[1] - homeY];
            const share = a * d - c * b;
            area += share / 2;
            across += (share * (a + c)) / 6;
            down += (share * (b + d)) / 6;
            farX += (share * (a * a + a * c + c * c)) / 12;
            farY += (share * (b * b + b * d + d * d)) / 12;
            skew += (share * (a * d + 2 * a * b + 2 * c * d + c * b)) / 24;
        });
    const [wide, high, lean] = [farX / area - (across / area) ** 2, farY / area - (down / area) ** 2, skew / area - (across * down) / area ** 2];
    return Math.hypot(wide - high, 2 * lean) < 0.3 * (wide + high) ? 0 : (0.5 * Math.atan2(2 * lean, wide - high) + Math.PI) % Math.PI;
};
const hexOf = ([red, green, blue]: Rgba): string => `#${[red, green, blue].map((part) => Math.round(clamp(part, 0, 1) * 255).toString(16).padStart(2, "0")).join("")}`;
let wardrobe: Map<string, Skin> | null = null;
const dressOf = (hex: string): Skin | undefined => {
    wardrobe ??= new Map(Object.entries(dressed).map(([name, [kind, colour]]) => [terrain[name as keyof typeof terrain], { kind, colour }]));
    return wardrobe.get(hex);
};
const daylit = (colour: Rgba, brightness: number): Rgba => {
    const [red, green, blue] = colour.map((part) => part * (brightness > 1 ? 0.12 + brightness * 0.84 : brightness));
    const grey = red * 0.3 + green * 0.59 + blue * 0.11;
    const rich = [red, green, blue].map((part) => Math.max(0, grey + (part - grey) * 1.28));
    const most = Math.max(...rich, 0.001);
    const fit = most > 0.94 ? 0.94 / most : 1;
    return [rich[0] * fit, rich[1] * fit, rich[2] * fit, Math.min(1, colour[3] / (brightness > 1 ? fit : 1))];
};

interface Recording {
    toys: Diorama;
    isNight: boolean;
    isSide: boolean;
    darken: (isSky: boolean) => boolean;
    glow: string | null;
    heightAt: (x: number, y: number) => number;
    toneAt: (x: number, y: number) => Rgba;
    stamp: (x: number, y: number, z: number, wide: number, high: number) => void;
    stood: { piece: Piece; open: Flat[]; shade: { left: number } }[];
    lay: (loops: readonly Flat[][], colour: string, thick: number) => void;
}
const recordings = new WeakMap<object, Recording>();
interface Laid {
    piece: Piece;
    loops: readonly Flat[][];
    top: number;
    tone: number;
    make: (loops: readonly Flat[][]) => Piece["build"];
}
interface Tile {
    strength: number;
    skin: Skin;
    level: number;
    groups: Flat[][][];
    laid?: Laid;
}
const spread = new Set<Kind>(["sand", "stone", "floor", "grass", "water", "sea", "cotton"]);
const natural = new Set<Kind | undefined>(["sand", "grass", "water", "sea", "cotton"]);
const isWet = (kind: Kind | undefined): boolean => kind === "water" || kind === "sea";
const isLeafy = (kind: Kind): boolean => kind === "felt" || kind === "foliage";
const lawns = new Set<Kind | undefined>(["grass", "felt", "foliage"]);
const sizeOf = (loops: readonly Flat[][]): { area: number; round: number; narrow: number } => {
    const area = Math.abs(loops.reduce((sum, loop) => sum + areaOf(loop), 0));
    const round = loops.reduce((sum, loop) => sum + roundOf(loop), 0);
    return { area, round, narrow: (2 * area) / round };
};
const sidesOf = (loops: readonly Flat[][], round: number): number => loops.flatMap((loop) => loop.filter(([x, y], at) => Math.hypot(x - loop.at(at - 1)![0], y - loop.at(at - 1)![1]) > 0.1 * round)).length;
const isOval = (loops: readonly Flat[][]): boolean => {
    const [left, top, right, bottom] = boundsOf(loops);
    const [across, down] = [right - left, bottom - top];
    return loops.length === 1 && loops[0].length > 11 && Math.max(across, down) < Math.min(190, 1.8 * Math.min(across, down)) && Math.abs(Math.abs(areaOf(loops[0])) / (across * down) - Math.PI / 4) < 0.03;
};
const apart = (one: Rgba, other: Rgba): number => Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
const litOf = (colour: string): number => rgbaOf(colour).reduce((sum, part, at) => sum + part * [0.3, 0.59, 0.11, 0][at], 0);
interface Noted extends CanvasGradient {
    stops?: string[];
    isRound?: boolean;
    lit?: (readonly [y: number, tone: Rgba])[];
}
const mixed = (from: Rgba, to: Rgba, share: number): Rgba => from.map((part, at) => part + (to[at] - part) * share) as unknown as Rgba;
const addStop = function (this: Noted, offset: number, colour: string) {
    this.stops!.push(colour);
    CanvasGradient.prototype.addColorStop.call(this, offset, colour);
};
export const noteStops = (gradient: CanvasGradient, isRound: boolean): Noted => Object.assign(gradient, { stops: [], isRound, addColorStop: addStop });

export const toned = (colour: string, brightness = 1.78): string => dressOf(hexOf(rgbaOf(colour)))?.colour ?? hexOf(daylit(rgbaOf(colour), brightness));

const unitsOf = (context: { getTransform(): DOMMatrix }, dense: number): Turned => {
    const { a, b, c, d, e, f } = context.getTransform();
    return [a / dense, b / dense, c / dense, d / dense, e / dense, f / dense];
};

const nightMood: Partial<Mood> = { tint: [0.64, 0.73, 0.96], front: 2, contrast: 1.1, richness: 1.06, pool: [900, 500, 1250, 0.36] };
export const darken = (context: Paint, isSky = false): boolean => recordings.get(context)?.darken(isSky) ?? false;
export const glowing = (context: Paint, colour: string, draw: () => void): void => {
    const recording = recordings.get(context);
    if (recording) recording.glow = colour;
    draw();
    if (recording) recording.glow = null;
};

export const stand = (context: Paint, key: string, build: (isNight: boolean) => Mould, x: number, y: number, options: Stand = {}): boolean => {
    const recording = recordings.get(context);
    const size = options.size ?? 1;
    if (!recording) {
        if (!hasToys()) return false;
        const step = 2 ** (Math.round(Math.log2(size) * 3) / 3);
        return drawToy(context, `${key} ${step.toFixed(2)} ${options.tint} ${options.other} ${(options.turn ?? 0).toFixed(1)}`, x, y, [150 * step, 160 * step, 44 * step, 16 * step], (toys) => toys.put(build(false), 0, 0, { ...options, size: step, z: 0 }), { size: size / step });
    }
    const [a, b, c, d, e, f] = unitsOf(context, recording.toys.dense);
    const [spotX, spotY] = [a * x + c * y + e, b * x + d * y + f];
    const z = recording.heightAt(spotX, spotY);
    const grown = size * Math.hypot(c, d);
    const { toys } = recording;
    const { veil, ...rest } = options;
    const isSide = recording.isSide || veil !== undefined;
    const under = veil === undefined ? null : recording.toneAt(spotX, spotY - 30 * grown);
    const tint = under ? hexOf(mixed(under, rgbaOf(options.tint ?? "#ffffff"), 0.3 + 0.7 * Math.min(1, veil! * 2)).map((part) => part * 0.96) as unknown as Rgba) : options.tint;
    const shade = { left: 1 };
    const dimmed = (tone = "#ffffff") => (shade.left < 1 ? hexOf(rgbaOf(tone).map((part) => part * shade.left) as unknown as Rgba) : tone);
    const upright = (own: Diorama) => own.copy(build(recording.isNight), placed(moved(spotX, spotY + rise * z, z + 4), sized(grown * 0.88, grown * 0.88 * lean, grown * 0.88 * lean), spun(-Math.atan(rise), 0), spun(1.36, 0), spun(options.turn ?? 0)), dimmed(tint), dimmed(options.other ?? tint), (spotX * 0.37 + spotY * 0.73) % 29);
    const piece: Piece = { mark: `${key} ${isSide} ${spotX.toFixed(1)} ${spotY.toFixed(1)} ${z.toFixed(1)} ${grown.toFixed(2)} ${tint}`, spot: [spotX - (under ? 100 : 60) * grown, spotY - 110 * grown, spotX + (under ? 100 : 60) * grown, spotY + 30 * grown], high: z + 60 * grown, build: (own) => (isSide ? upright(own) : own.put(build(recording.isNight), spotX, spotY + rise * z, { z, ...rest, tint: dimmed(tint), other: dimmed(rest.other ?? tint), size: grown })) };
    toys.pieces.push(piece);
    const spots = (under ? [[0, -12], [-62, -12], [62, -12], [0, -52]] : [[0, -1], [0, -38], [-15, -18], [15, -18]]).map(([aside, up]): Flat => [spotX + aside * grown, spotY + up * grown]);
    for (const open of under ? spots.map((spot) => [spot]) : [spots]) recording.stood.push({ piece, open, shade });
    toys.top = Math.max(toys.top, z + 110 * grown);
    if (!under) recording.stamp(spotX, spotY, z, 17 * grown, 40 * grown);
    return true;
};
export const pose = (context: Paint, key: string, shape: (loose: Mould) => void, x: number, y: number, reach: number, size = 1): void => {
    const recording = recordings.get(context)!;
    const { toys } = recording;
    const turned = unitsOf(context, toys.dense);
    const [a, b, c, d] = turned.map((part) => part * size);
    const [spotX, spotY] = [turned[0] * x + turned[2] * y + turned[4], turned[1] * x + turned[3] * y + turned[5]];
    const grown = Math.hypot(c, d);
    const z = recording.heightAt(spotX, spotY) + reach * 0.45 * grown;
    toys.pieces.push({ mark: `${key} ${[a, b, c, d, spotX, spotY, z].map((part) => part.toFixed(1))}`, spot: [spotX - reach * grown, spotY - reach * grown, spotX + reach * grown, spotY + reach * grown], high: z + reach * grown, build: (own) => own.facing(spotX, spotY + rise * z, z, () => own.loose.within([a, c, 0, 0, b, d, 0, 0, 0, 0, grown, 0], () => shape(own.loose))) });
    toys.top = Math.max(toys.top, z + reach * grown);
};
export const movingTone = (hex: string): string => {
    const skin = dressOf(hex);
    if (skin && (skin.kind !== "cotton" || hex === terrain.cap)) return hex;
    const [red, green, blue] = rgbaOf(hex);
    const grey = red * 0.3 + green * 0.59 + blue * 0.11;
    const now = skin ? rgbaOf(skin.colour) : null;
    return hexOf([red, green, blue].map((part, at) => (now ? part * 0.65 + now[at] * 0.35 : grey + (part - grey) * 0.8)) as unknown as Rgba);
};
export const isRecording = (context: Paint): boolean => recordings.has(context);

export const layLand = (context: Paint, bands: readonly { colour: string; width: number; drop?: number }[], trails: readonly Flat[][], scraps: readonly Flat[][], fills: readonly Flat[][]): boolean => {
    const recording = recordings.get(context);
    if (!recording) return false;
    const cell = 10;
    const reach = Math.max(...bands.map(({ width }) => width)) / 2 + cell * 3;
    const room = [-100, -100, wide + 200, high + 200, cell] as const;
    const near = new Field(...room);
    const inner = Field.of([...scraps, ...fills].map((loop) => (areaOf(loop) > 0 ? [...loop] : loop.toReversed())), ...room);
    for (const trail of trails) for (let index = 1; index < trail.length; index++) near.near(trail[index - 1], trail[index], reach);
    for (const scrap of scraps) scrap.forEach((spot, index) => near.near(spot, scrap[(index + 1) % scrap.length], reach));
    let raised = 0;
    for (const { colour, width, drop = 0 } of bands) {
        if (drop) {
            raised = Math.max(raised, drop);
            continue;
        }
        const field = new Field(...room);
        near.far.forEach((far, at) => {
            const [one, other] = [far - width / 2, inner.far[at]];
            const blend = clamp(0.5 + (0.5 * (other - one)) / 44, 0, 1);
            field.far[at] = other + (one - other) * blend - 44 * blend * (1 - blend);
        });
        const kind = dressOf(hexOf(rgbaOf(colour)))?.kind;
        field.soften(2, 60);
        recording.lay(field.contours(), colour, (kind === "water" ? 0.7 : kind === "sand" ? 4 : 5) + raised * 0.6);
        raised = 0;
    }
    return true;
};

const tallest = 110;
const beyond = ([x, y]: Flat): Flat => [x < 0.5 ? Math.min(x, -60) : x > wide - 0.5 ? Math.max(x, wide + 60) : x, y < 0.5 ? Math.min(y, -45) : y > high - 0.5 ? Math.max(y, high + 50) : y];
const whole: Flat[][] = [[[-70, -50], [wide + 70, -50], [wide + 70, high + 60], [-70, high + 60]]];

export const recorded = (paint: (context: Paint) => void, brightness: number, grounded = true, style?: Partial<Mood>): Build => (toys) => {
    const { loose, dense, extent, pieces } = toys;
    const native = toys.print();
    const context = native as unknown as Paint;
    const plain = Object.getPrototypeOf(native) as OffscreenCanvasRenderingContext2D;
    const bare: { fill(rule?: CanvasFillRule): void; clip(rule?: CanvasFillRule): void; stroke(): void; setTransform(...rest: Turned): void } = plain;
    const { frame } = loose;
    const [columns, rows] = [Math.ceil(extent[0] / cell), Math.ceil(extent[1] / cell)];
    const raster = new Float32Array(columns * rows);
    const heightAt = (x: number, y: number) => raster[Math.floor(clamp(y / cell, 0, rows - 1)) * columns + Math.floor(clamp(x / cell, 0, columns - 1))];
    const stamp = (x: number, y: number, z: number, across: number, high: number) => {
        for (let up = 0; up < high; up += cell)
            for (let aside = -across; aside <= across; aside += cell) {
                const [column, row] = [Math.floor((x + aside) / cell), Math.floor((y - up) / cell)];
                if (column >= 0 && row >= 0 && column < columns && row < rows) raster[row * columns + column] = Math.max(raster[row * columns + column], Math.min(100, z + up * 1.15));
            }
    };
    let ground: Skin | null = null;
    let isDeep = false;
    let isBlack = false;
    const darkenHere = (isSky: boolean): boolean => {
        if (!style || (isSky && !isWet(ground?.kind) && !isDeep && !(isBlack && !recording.isSide))) return false;
        if (isSky) Object.assign(ground!, { kind: "paper", colour: isBlack ? "#22344f" : "#4472a6", glow: 0.12 });
        Object.assign(style, nightMood, isSky ? null : { tint: [0.3, 0.43, 0.8] });
        return (recording.isNight = true);
    };
    let sky: Noted["lit"];
    const suns: Flat[] = [];
    const blendAt = (lit: NonNullable<Noted["lit"]>, y: number): Rgba => {
        const next = lit.find(([at]) => at >= y) ?? lit.at(-1)!;
        const last = lit.findLast(([at]) => at < y) ?? next;
        return mixed(last[1], next[1], next === last ? 0 : (y - last[0]) / (next[0] - last[0]));
    };
    const toneAt = (x: number, y: number): Rgba => {
        if (!sky || !ground) return rgbaOf(worn[tones[cellAt(x, y)]]?.colour ?? "#ffffff");
        const over = blendAt(sky, y);
        return mixed(rgbaOf(ground.colour), over, over[3]);
    };
    const recording: Recording = { toys, heightAt, toneAt, stamp, stood: [], isNight: false, isSide: false, glow: null, darken: darkenHere, lay: (loops, colour, more) => {
            const fitted = fits(loops);
            nested(fitted).forEach((group) => lay(group, { ...skinFor(rgbaOf(colour), group) }, more));
            erase(() => {
                native.setTransform(dense, 0, 0, dense, frame[3] * dense, frame[7] * dense);
                plain.beginPath.call(native);
                for (const loop of fitted) loop.forEach((spot, at) => (at ? plain.lineTo : plain.moveTo).call(native, ...spot));
                bare.fill.call(native);
            });
        },
    };
    recordings.set(context, recording);
    let known: Turned | null = null;
    const units = () => (known ??= unitsOf(native, dense));
    const path = new Outlines(units);
    let home: Flat[][] | null = null;
    const homes: (Flat[][] | null)[] = [];
    const dimOf = (colour: Rgba) => (brightness > 1 && brightness < 1.78 ? (litOf(hexOf(daylit(colour, brightness))) / litOf(hexOf(daylit(colour, 1.78)))) ** 0.7 : 1);
    const covered = new Uint8Array(raster.length);
    const laid: Laid[] = [];
    const worn: Skin[] = [];
    const inlaid = new Set<number>();
    const lights = new Map<string, Rgba>();
    const tiles = new Map<string, Tile | null>();
    const tones = new Int16Array(raster.length).fill(-1);
    let isLaid = false;
    let isSnowy = false;
    let isBlock = false;

    const styled = (style: Paint["fillStyle"]): { colour: Rgba; blend: Rgba[] | null; isDomed?: boolean } => {
        if (typeof style === "string") return { colour: rgbaOf(style), blend: null };
        const { stops, isRound } = style as Noted;
        const blend = stops?.map(rgbaOf) ?? [[1, 1, 1, 0] as const];
        if (isRound && blend!.length === 3 && blend!.every((part) => part[3] === 1)) return { colour: blend![1], blend: null, isDomed: true };
        const total = blend!.reduce((sum, part) => sum.map((value, index) => value + part[index]) as unknown as Rgba, [0, 0, 0, 0] as Rgba);
        return { colour: total.map((value) => value / blend!.length) as unknown as Rgba, blend };
    };
    const isDark = ([red, green, blue]: Rgba) => red + green + blue < 0.36;
    const skinFor = (colour: Rgba, loops: readonly Flat[][], blend: readonly Rgba[] | null = null): Skin => {
        const skin = dressFor(colour, loops, blend);
        lights.set(skin.colour, daylit(colour, brightness));
        return skin;
    };
    const calm = (colour: Rgba, own: Rgba, below: string, isMark = false): { tone: Rgba; share: number } => {
        const [lit, beneath] = [daylit(colour, brightness), rgbaOf(below)];
        const was = lights.get(below) ?? beneath;
        const share = apart(lit, was) / Math.max(0.01, apart(own, beneath));
        if (!isMark && share > 1.2) return { tone: beneath.map((part, at) => clamp(part + lit[at] - was[at], 0, 1)) as unknown as Rgba, share: 1 };
        return { tone: own, share: clamp(share, isMark ? 1 : 0.35, isMark ? 1.5 : 1) };
    };
    const isSnow = (skin: Skin | null | undefined): boolean => grounded && skin?.kind === "cotton" && ground?.kind === "cotton";
    const wornBy = (colour: Rgba): Skin | undefined => {
        const known = dressOf(hexOf(colour));
        return known?.kind === "cotton" && isLaid && grounded && !isSnowy && known.colour !== "#ffffff" ? undefined : known;
    };
    const dressFor = (colour: Rgba, loops: readonly Flat[][], blend: readonly Rgba[] | null): Skin => {
        const { area, narrow } = sizeOf(loops);
        const corners = loops[0].length;
        if (recording.glow) return { kind: "glow", colour: recording.glow, glow: isBlock ? 0.12 : 0.42 };
        const known = wornBy(colour);
        const beneath = beneathOf(loops);
        const last = laid.at(-1);
        const isWooden = beneath === "wood" || (last !== undefined && worn[last.tone].kind === "wood" && sizeOf(last.loops).area > area * 0.05);
        if (known?.kind === "sand" && grounded && area < (isWooden && isBlock ? 1e6 : 300000)) {
            if (isBlock && area > 6.2 * narrow * narrow && (isWooden || !natural.has(ground?.kind))) return { kind: "wood", colour: area > 120000 ? hexOf(daylit(colour, brightness)) : known.colour };
            if (!natural.has(beneath) && (area < 4000 || (isBlock && !isWooden))) return { kind: isBlock ? "painted" : "clay", colour: known.colour };
        }
        if (known?.kind === "stone" && isBlock && recording.isSide) return { kind: "clay", colour: known.colour };
        if (known && !grounded && (known.kind === "sand" || known.kind === "water" || known.kind === "felt" || (known.kind === "stone" && isBlock))) return { kind: "clay", colour: known.colour };
        if (known?.kind === "stone" && !grounded && area > 12000) return { kind: "floor", colour: hexOf(daylit(colour, brightness)) };
        if (known && ((area > 120000 && (known.kind === "wood" || known.kind === "stone" || known.kind === "cotton")) || isSnow(known))) {
            const isDisc = known.kind === "wood" && area > 3 * narrow * narrow && corners > 12;
            const lit = daylit(colour, brightness);
            return { kind: isDisc ? "clay" : known.kind === "stone" ? "floor" : known.kind, colour: hexOf(known.kind === "cotton" ? (lit.map((part) => part ** 0.75) as unknown as Rgba) : lit) };
        }
        const dim = known && dimOf(colour);
        if (dim) return dim < 1 ? { ...known, colour: hexOf(rgbaOf(known.colour).map((part) => part * dim) as unknown as Rgba) } : known;
        const lit = daylit(colour, brightness);
        const [red, green, blue] = lit;
        const stops = blend?.map((part) => dressOf(hexOf(part))?.kind).filter(Boolean) ?? [];
        if (grounded && area > 300000 && boundsOf(loops)[1] > 100 && stops.filter((kind) => kind === "cotton").length > 1) isSnowy = true;
        const isGreen = green > red * 1.12 && green > blue * (blend && !stops.length ? 1.4 : 1.12) && (!stops.length || stops.some((kind) => lawns.has(kind)));
        const isWhole = area > 2e6 && !blend;
        const isSea = isWhole && Math.min(colour[1], colour[2]) > colour[0] * 2;
        const isTable = isWhole && colour[0] > colour[1] * 1.25 && colour[1] > colour[2] * 1.3;
        const kind: Kind = isSea ? "sea" : isTable ? "wood" : area > 90000 ? (isGreen ? "grass" : blend || Math.min(...colour.slice(0, 3)) > 0.36 ? "paper" : "felt") : corners > 40 ? "clay" : "painted";
        return { kind, colour: hexOf(isSea ? [red * 0.84, green * 0.84, blue * 0.88, 1] : lit) };
    };
    const cellAt = (x: number, y: number) => Math.floor(clamp(y / cell, 0, rows - 1)) * columns + Math.floor(clamp(x / cell, 0, columns - 1));
    const cellsOf = (loops: readonly Flat[][]): number[] => {
        const [left, top, right, bottom] = boundsOf(loops);
        const found: number[] = [];
        const [first, last] = [Math.max(0, Math.floor(top / cell)), Math.min(rows - 1, Math.floor(bottom / cell))];
        const crossings: number[][] = Array.from({ length: Math.max(0, last - first + 1) }, () => []);
        const levelOf = (row: number) => clamp((row + 0.5) * cell, top + 0.01, bottom - 0.01);
        for (const loop of loops)
            loop.forEach(([fromX, fromY], index) => {
                const [toX, toY] = loop[(index + 1) % loop.length];
                const [low, high] = fromY < toY ? [fromY, toY] : [toY, fromY];
                for (let row = Math.max(first, Math.floor(low / cell)); row <= Math.min(last, Math.floor(high / cell)); row++) {
                    const y = levelOf(row);
                    if (y > low && y <= high) crossings[row - first].push(fromX + ((toX - fromX) * (y - fromY)) / (toY - fromY));
                }
            });
        crossings.forEach((list, row) => {
            list.sort((one, other) => one - other);
            for (let place = 0; place + 1 < list.length; place += 2) {
                const [from, to] = [Math.max(0, Math.ceil(list[place] / cell - 0.5)), Math.min(columns - 1, Math.floor(list[place + 1] / cell - 0.5))];
                for (let column = from; column <= to; column++) found.push((row + first) * columns + column);
            }
        });
        if (!found.length) found.push(cellAt((left + right) / 2, (top + bottom) / 2));
        return found;
    };
    let [stoodAt, foot]: [number, number | undefined] = [0, undefined];
    let filled: { loops: unknown; colour: string; from: number; foot: number } | null = null;
    const keep = (loops: readonly Flat[][], skin: Skin, tone: number, cells: readonly number[], [deep, top, bevel, steps]: readonly [number, number, number, number], lift = rise * top) => {
        const spot = boundsOf(loops);
        if (skin.kind === "wood" || skin.kind === "painted") skin.turn = grainOf(loops);
        const make: Laid["make"] = (loops) => (own) => nested(loops).forEach((group) => own.loose.slab(skin, group.map((loop) => loop.map(([x, y]) => [x, y + lift] as const)), deep - 1.5, top - deep + 1.5, bevel, steps, false));
        const piece: Piece = { mark: `${skin.kind} ${skin.colour} ${[top, ...spot, areaOf(loops[0])].reduce((mark, part) => Math.imul(mark ^ Math.round(part * 10), 16777619), 7)}`, spot, high: top, build: make(loops) };
        pieces.push(piece);
        laid.push({ piece, loops, top, tone, make });
        for (const at of cells) {
            raster[at] = top;
            covered[at] = 1;
            tones[at] = tone;
        }
        toys.top = Math.max(toys.top, top + 20);
        return top;
    };
    const drop = (each: Laid) => {
        delete each.piece.build;
        laid.splice(laid.indexOf(each), 1);
    };
    const sink = (whole: readonly Flat[][], skin: Skin, tone: number, cells: readonly number[], bank: number): number => {
        const [left, top, right, bottom] = laid[0].piece.spot;
        const loops = crossed(whole, [[[left + 1, top + 1], [right - 1, top + 1], [right - 1, bottom - 1], [left + 1, bottom - 1]]]);
        if (!loops.length) return bank;
        const bed = Math.max(-1.2, bank - 5.5);
        const box = boundsOf(loops);
        for (const each of laid.filter(({ top, piece: { spot } }) => top > bed && spot[0] < box[2] && spot[2] > box[0] && spot[1] < box[3] && spot[3] > box[1])) {
            const [inside, around] = [shareIn(each.loops, (x, y) => holds(loops, x, y)), shareIn(loops, (x, y) => holds(each.loops, x, y))];
            if (inside > 0.98) {
                drop(each);
                continue;
            }
            if (inside < 0.002 && around < 0.002) continue;
            const isSame = areaOf(each.loops[0]) > 0 === areaOf(loops[0]) > 0;
            each.loops = around > 0.998 ? [...each.loops, ...(isSame ? loops.map((loop) => loop.toReversed()) : loops)] : without(each.loops, loops);
            if (each.loops.length) each.piece.build = each.make(each.loops);
            else drop(each);
        }
        stoodAt = bed;
        return keep(loops, skin, tone, cells, [bed, bed, 0.4, 1]);
    };
    const lay = (loops: readonly Flat[][], skin: Skin, more?: number, isDomed = false): number => {
        const { area, round, narrow } = sizeOf(loops);
        const known = worn.findIndex((each) => each.kind === skin.kind && each.colour === skin.colour);
        const tone = known < 0 ? worn.push(skin) - 1 : known;
        const isSpread = spread.has(skin.kind);
        const cells = cellsOf(loops);
        const skip = Math.ceil(cells.length / 400);
        const under: number[] = [];
        let level = 0;
        for (let at = 0; at < cells.length; at += skip) {
            if (isSpread && tones[cells[at]] === tone) level = Math.max(level, raster[cells[at]]);
            else under.push(raster[cells[at]]);
        }
        under.sort((one, other) => one - other);
        const beneath = worn[tones[cells[cells.length >> 1]]]?.kind;
        const isOpen = grounded && isLaid && more === undefined && foot === undefined && narrow > 9 && area > 1500 && !isWet(beneath);
        if (isOpen && ((skin.kind === "water" && beneath !== "painted" && beneath !== "clay") || (skin.kind === "sand" && beneath === "grass" && area < 12 * narrow * narrow))) return sink(loops, skin, tone, cells, under[under.length >> 1] ?? level);
        const isGround = grounded && !isLaid && cells.length > raster.length * 0.34;
        const full = more ?? (skin.kind === "glow" && isBlock ? 0.6 : isGround ? (cells.length > raster.length * 0.98 ? 7 : 2) : skin.kind === "water" && isWet(beneath) ? 0.4 : area > 8000 && skin.kind === "grass" && ground?.kind === "grass" ? 0.3 : area > 60000 ? 2.4 : isSpread && narrow > 16 && area > 12 * narrow * narrow ? 3 : clamp(Math.min(0.15 * Math.sqrt(area), 0.6 * narrow), Math.min(2.6, 0.6 * narrow), 15));
        const onto = (top: number) => Math.min(top, (top - full) / (1 - full / tallest));
        const [left, first, right, last] = boundsOf(loops);
        const spots: readonly Flat[] = [[(left + right) / 2, (first + last) / 2], ...loops[0]];
        const held = grounded || area > 200 ? 0 : laid.reduce((most, { top, loops: own, piece: { spot } }) => (top > most && spot[0] < right && spot[2] > left && spot[1] < last && spot[3] > first && spots.some(([x, y]) => holds(own, x, y)) ? top : most), 0);
        const floor = foot ?? (under.length ? Math.max(held, under[Math.floor((under.length - 1) * (area < 90000 ? 0.92 : 0.5))]) : onto(level));
        const isUnder = (x: number, y: number) => x > left && x < right && y > first && y < last && holds(loops, x, y);
        const higher = foot !== undefined || area < 200 ? [] : laid.filter(({ top, piece: { spot } }) => top > floor + 0.35 && spot[0] < right && spot[2] > left && spot[1] < last && spot[3] > first).map((each) => ({ each, share: shareIn(each.loops, isUnder) })).filter(({ share }) => share > 0.02);
        const met = (under[Math.floor((under.length - 1) * 0.97)] ?? level) + 0.35;
        const base = higher.reduce((most, { each, share }) => (share < 0.98 && (share > 0.2 || each.top < met) && each.top < floor + 40 ? Math.max(most, each.tone === tone ? onto(each.top) : each.top) : most), floor);
        const thick = full * clamp(1 - base / tallest, 0.02, 1);
        stoodAt = base;
        const top = base + thick + (Math.abs(Math.round(left * 7 + first * 13 + right * 3)) % 17) * 0.02;
        for (const each of recording.stood) {
            if (!each.open.some(([x, y]) => x > left && x < right && y > first && y < last)) continue;
            each.open = each.open.filter(([x, y]) => !holds(loops, x, y));
            if (!each.open.length) delete each.piece.build;
        }
        for (const { each, share } of higher) {
            if (share < 0.98 && each.top < top + (each.tone === tone ? 0.4 : 0)) continue;
            const own = share < 0.98 ? cellsOf(each.loops) : [];
            const isSeen = own.length > 0 && (own.length < 12 || own.some((at) => raster[at] === Math.fround(each.top)));
            each.loops = isSeen ? without(each.loops, loops) : [];
            if (each.loops.length) each.piece.build = each.make(each.loops);
            else drop(each);
        }
        const deep = grounded && narrow > 14 && area > 6000 ? Math.min(base, floor) : base;
        const bevel = isDomed ? Math.min(thick * 0.86, (right - left) * 0.3, (last - first) * 0.3, round * round > 22 * area ? (0.6 * area) / round : Infinity) : Math.min(thick * 0.8, 7);
        const lift = rise * top - bevel / 2;
        if (isGround) {
            isLaid = true;
            isSnowy ||= skin.kind === "cotton";
            isBlack = skin.kind === "felt" && litOf(skin.colour) < 0.24;
            ground = skin;
            if (skin.kind === "grass") toys.blades = 6;
            else if (recording.isSide && skin.kind === "paper") skin.glow = 0.06;
        }
        return keep(loops, skin, tone, cells, [deep, top, bevel, area < 160 ? 2 : isDomed ? 7 : 3], lift);
    };
    const erase = (draw: () => void) => {
        plain.save.call(native);
        native.globalCompositeOperation = "destination-out";
        native.globalAlpha = 1;
        native.fillStyle = native.strokeStyle = "#000000";
        draw();
        plain.restore.call(native);
    };
    const paintOver = (key: "fillStyle" | "strokeStyle", { colour, blend }: ReturnType<typeof styled>, draw: () => void, isBroad = false, at?: Flat, isMark = key === "strokeStyle") => {
        const isShade = colour[0] < 0.02 && (colour[3] > 0.9 || [terrain.shadow, terrain.deep].some((shade) => Math.abs(colour[3] - rgbaOf(shade)[3]) < 0.004) || colour[3] * native.globalAlpha < 0.1);
        const isInk = !blend && !isShade && (colour[0] > 0.02 || !isBroad);
        const isDim = !isInk && (blend ? blend.every(isDark) : isDark(colour));
        if (isDim && !isBroad) return;
        const [before, strength] = [native[key], native.globalAlpha];
        if (isDim) native.globalAlpha *= 0.45;
        else if (isInk && key === "fillStyle" && isDark(colour)) native.globalAlpha *= 0.65;
        if (!blend) {
            const [dressed, beneath] = [wornBy(colour), at && worn[tones[cellAt(...at)]]];
            const wet = grounded && !isBlock && dressed?.kind === "water" && beneath && !isWet(beneath.kind) ? 0.45 : 1;
            const [red, green, blue, own] = daylit(colour, brightness);
            const plain = (dressed && !isSnow(dressed) ? rgbaOf(dressed.colour).map((part) => part * wet) : [red, green, blue]) as unknown as Rgba;
            const { tone, share } = grounded && beneath && !isDark(colour) ? calm(colour, plain, beneath.colour, isMark) : { tone: plain, share: 1 };
            native[key] = `rgba(${tone[0] * 255}, ${tone[1] * 255}, ${tone[2] * 255}, ${Math.min(1, own * share)})`;
        }
        draw();
        native[key] = before;
        native.globalAlpha = strength;
    };
    const fits = (loops: readonly Flat[][]): Flat[][] => {
        const clean = loops.map((loop) => thinned(loop, Math.abs(areaOf(loop)) < 160 ? 1.3 : 0.4)).filter((loop) => loop.length > 2 && Math.abs(areaOf(loop)) > 3);
        if (!clean.length) return [];
        if (grounded && !home) clean.forEach((loop, at) => loop.length === 4 && loop.every(([x, y], corner) => x === loop[(corner + 1) % 4][0] || y === loop[(corner + 1) % 4][1]) && (clean[at] = loop.map(beyond)));
        const [left, top, right, bottom] = boundsOf(clean);
        const fitted = !grounded ? clean : left < -80 || top < -60 || right > wide + 80 || bottom > high + 70 ? crossed(clean, whole) : clean;
        return home && fitted.length ? crossed(fitted, home) : fitted;
    };
    const isThin = ({ colour, blend }: ReturnType<typeof styled>) => !recording.glow && (native.globalCompositeOperation !== "source-over" || colour[3] * native.globalAlpha < (home ? 0.82 : 0.72) || (blend !== null && blend.some(([, , , part]) => part < 0.8)));
    const solid = (style: ReturnType<typeof styled>, loops: readonly Flat[][], draw: () => void, key: "fillStyle" | "strokeStyle") => {
        if (!recording.glow && !style.blend && hexOf(style.colour) === colours.warning) {
            const [size, strength] = [Math.abs(areaOf(loops[0] ?? [])), style.colour[3] * native.globalAlpha];
            if (recording.isNight && size < 300 ? strength > 0.12 : (recording.isNight || recording.isSide) && isBlock && size < 20000 && strength > 0.5) return glowing(context, "#ffc414", () => solid({ colour: [1, 0.77, 0.08, 1], blend: null }, loops, draw, key));
        }
        const [backLeft, backTop, backRight, backBottom] = boundsOf(loops);
        if (grounded && style.blend && key === "fillStyle" && !(native[key] as Noted).isRound && native.globalCompositeOperation === "source-over" && backLeft < 2 && backTop < 2 && backRight > wide - 2 && backBottom > 180 && style.colour[3] * native.globalAlpha > (laid.length < 6 ? 0.38 : 0.9)) {
            recording.isSide = true;
            sky ??= (native[key] as Noted).lit;
            isDeep ||= isWet(ground?.kind);
            if (ground && ground.kind !== "grass") Object.assign(ground, { kind: "paper", glow: 0.06 });
        }
        const [middle, wideness] = [[(backLeft + backRight) / 2, (backTop + backBottom) / 2] as const, backRight - backLeft];
        if (recording.isSide && !recording.glow && key === "fillStyle" && (native[key] as Noted).isRound && !isDark(style.colour)) suns.push(middle);
        else if (!recording.glow && loops.length === 1 && wideness > 40 && Math.abs(wideness - backBottom + backTop) < 2 && Math.abs(areaOf(loops[0])) < 0.8 * wideness * wideness && litOf(hexOf(daylit(style.colour, brightness))) > 0.7 && !isThin(style) && suns.some(([x, y]) => Math.hypot(x - middle[0], y - middle[1]) < 40)) return glowing(context, hexOf(daylit(style.colour, brightness)), () => solid({ colour: [...style.colour.slice(0, 3), 1] as unknown as Rgba, blend: null }, loops, draw, key));
        const tile = tileOf(style, loops);
        const first = tiles.get(hexOf(style.colour));
        if (tile && first !== undefined && first?.strength !== tile.strength) {
            if (first?.laid) {
                drop(first.laid);
                layTile(first);
            }
            tiles.set(hexOf(style.colour), null);
            layTile(tile);
            return erase(draw);
        }
        if (tile && first === undefined) tiles.set(hexOf(style.colour), tile);
        if (isThin(style) || isVeil(style, loops)) {
            const [left, top, right, bottom] = boundsOf(loops);
            const [glow, reach] = [style.blend?.[0], Math.max(right - left, bottom - top) / 2];
            if (grounded && glow && key === "fillStyle" && (native[key] as Noted).isRound && !isDark(glow) && glow[3] > 0.1 && style.blend!.at(-1)![3] < 0.02 && reach > 20 && reach < 460 && Math.min(right - left, bottom - top) > reach && toys.lamps.length < lampsAtOnce) {
                const near = Math.max(16, reach * 0.35);
                const up = near + heightAt((left + right) / 2, (top + bottom) / 2);
                toys.light([(left + right) / 2, (top + bottom) / 2 + up * rise, up], reach * 1.7, hexOf(glow.map((part) => 0.08 + part * 0.92) as unknown as Rgba), glow[3] * native.globalAlpha * 3.4);
                const whole = native.globalAlpha;
                native.globalAlpha *= 0.7;
                paintOver(key, style, draw);
                native.globalAlpha = whole;
                return;
            }
            const { area, round, narrow } = sizeOf(loops);
            const { lit, isRound } = native[key] as Noted;
            if (area > 90000 && key === "fillStyle" && !isRound && !recording.isNight && (style.blend?.every(isDark) ?? isDark(style.colour)))
                for (const { open: [spot], shade } of recording.stood) if (spot && spot[0] > left && spot[0] < right && spot[1] > top && spot[1] < bottom) shade.left *= 1 - (lit ? blendAt(lit, spot[1])[3] : style.colour[3]) * native.globalAlpha * 0.7;
            const isPatch = natural.has(worn[tones[cellAt((left + right) / 2, (top + bottom) / 2)]]?.kind) || style.colour[3] * native.globalAlpha < 0.16;
            const isSoft = grounded && isPatch && key === "fillStyle" && !(native[key] as Noted).isRound && style.colour[3] * native.globalAlpha < 0.45 && narrow > 14 && area > (sidesOf(loops, round) ? 40000 : 2400) && area < 0.9 * (right - left) * (bottom - top);
            const spill = () => {
                native.filter = `blur(${clamp(narrow * 0.07, 2, 14) * dense}px)`;
                draw();
                native.filter = "none";
            };
            return paintOver(key, style, isSoft ? spill : draw, key === "fillStyle" && loops.length === 1 && loops[0].length < 9 && !(native[key] as Noted).isRound && (Math.min(right, wide) - Math.max(left, 0)) * (Math.min(bottom, high) - Math.max(top, 0)) > 90000, loops[0]?.[0], key === "strokeStyle" || narrow < 12);
        }
        const groups = nested(fits(loops));
        if (!groups.length) return;
        if (groups.every((group) => isGroove(group, style.colour))) return paintOver(key, style, draw);
        const boxes = groups.map(boundsOf);
        const isPlate = boxes.length > 8 && boxes.filter((box) => boxes.some((other) => other !== box && box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1])).length > boxes.length / 2;
        const isWhole = isPlate && groups.every((group) => group.length === 1);
        for (const group of isWhole ? nested(joined(groups.flat())) : groups) {
            const skin = { ...skinFor(style.colour, group, style.blend) };
            const isDomed = style.isDomed || ((skin.kind === "cotton" ? grounded : isLeafy(skin.kind) && !isWet(beneathOf(group))) && isOval(group));
            const isHeap = isPlate && skin.kind === "cotton";
            lay(group, skin, isHeap ? 13 : isDomed ? clamp(0.3 * Math.sqrt(Math.abs(areaOf(group[0]))), 3, 34) : isPlate ? 4 : undefined, isDomed || isHeap);
        }
        if (tile) tile.laid = laid.at(-1);
        erase(draw);
        if (style.blend) draw();
    };
    const isVeil = ({ colour }: ReturnType<typeof styled>, loops: readonly Flat[][]): boolean => !recording.glow && colour[3] * native.globalAlpha < 0.93 && loops.length === 1 && Math.abs(areaOf(loops[0])) > 600000;
    const layTile = ({ groups, skin, level }: Tile) => {
        foot = level;
        for (const group of groups) lay(group, skin, 1);
        foot = undefined;
        inlaid.add(laid.at(-1)!.tone);
    };
    const tileOf = ({ colour, blend }: ReturnType<typeof styled>, loops: readonly Flat[][]): Tile | null => {
        const strength = colour[3] * native.globalAlpha;
        if (!grounded || blend || recording.glow || loops.length !== 1 || strength < 0.25 || strength > 0.93 || native.globalCompositeOperation !== "source-over") return null;
        const { area, round, narrow } = sizeOf(loops);
        const isPlank = area > 6.2 * narrow * narrow;
        const sides = isBlock ? 4 : sidesOf(loops, round);
        if (area < 300 || area > 40000 || narrow < 8 || !(sides === 4 || (sides === 2 && isPlank))) return null;
        const cells = cellsOf(loops);
        const middle = cells[cells.length >> 1];
        const tone = tones[middle];
        const below = worn[tone];
        if (!below || inlaid.has(tone) || cells.filter((at) => tones[at] === tone).length < cells.length * 0.8) return null;
        const groups = nested(fits(loops));
        if (!groups.length) return null;
        const own = skinFor(colour, loops);
        const belowTone = rgbaOf(below.colour);
        const { tone: ownTone, share: kept } = calm(colour, rgbaOf(own.colour), below.colour);
        const share = (Math.round(strength * 12) / 12) * kept;
        const isOf = (kind: Kind) => own.kind === kind || below.kind === kind;
        if (sides === 2 && !isOf("wood")) return null;
        const kind: Kind = isPlank && isOf("wood") ? (narrow < 26 ? "painted" : "wood") : isOf("stone") || isOf("floor") ? "floor" : below.kind === "grass" || below.kind === "sand" ? below.kind : "clay";
        const skin = { kind, colour: hexOf(ownTone.map((part, at) => part * share + belowTone[at] * (1 - share)) as unknown as Rgba) };
        return { strength, skin, level: raster[middle], groups };
    };
    const isGroove = (loops: readonly Flat[][], colour: Rgba): boolean => {
        const { area, narrow } = sizeOf(loops);
        const skin = narrow < 7 && area > 24 * narrow * narrow ? dressOf(hexOf(colour)) : undefined;
        if (!skin) return false;
        const cells = cellsOf(loops);
        const below = worn[tones[cells[cells.length >> 1]]];
        return (below?.kind === skin.kind || (below?.kind === "floor" && skin.kind === "stone")) && litOf(skin.colour) < litOf(below.colour);
    };
    const beneathOf = (loops: readonly Flat[][]): Kind | undefined => {
        const [left, top, right, bottom] = boundsOf(loops);
        return worn[tones[cellAt((left + right) / 2, (top + bottom) / 2)]]?.kind;
    };
    const loopsOf = () => path.loops.map(({ spots }) => spots);
    const noted = (gradient: CanvasGradient, isRound: boolean, from = 0, to = 0): CanvasGradient => {
        const own = noteStops(gradient, isRound);
        own.lit = [];
        own.addColorStop = (offset, colour) => {
            own.stops!.push(colour);
            const raw = rgbaOf(colour);
            const lit = daylit(raw, brightness);
            const tone = isRound && raw[3] < 0.5 && raw[0] > raw[2] && !isDark(raw) ? mixed(lit, raw.map((part, at) => (at < 3 ? Math.min(1, part * Math.max(1.3, brightness)) : lit[3])) as unknown as Rgba, 0.5) : lit;
            own.lit!.push([from + (to - from) * offset, tone]);
            CanvasGradient.prototype.addColorStop.call(gradient, offset, `rgba(${tone[0] * 255}, ${tone[1] * 255}, ${tone[2] * 255}, ${tone[3]})`);
        };
        return gradient;
    };
    const note = (what: string, loops: readonly Flat[][], { colour, blend }: ReturnType<typeof styled>, room = 0) => {
        const look = `${what} ${[...(blend ?? [colour]).flat(), native.globalAlpha, room].map((part) => Math.round(part * 100))}`;
        for (const loop of loops) {
            const [left, top, right, bottom] = boundsOf([loop]);
            pieces.push({ mark: `${look} ${loop.length} ${left.toFixed(1)} ${top.toFixed(1)} ${right.toFixed(1)} ${bottom.toFixed(1)}`, spot: [left - room, top - room, right + room, bottom + room], high: 0 });
        }
    };
    const noteAll = (what: string, style: ReturnType<typeof styled>) => note(`${what} ${units().map((part) => part.toFixed(1))}`, [[...whole[0]]], style);
    const own = {
        beginPath: () => ((isBlock = false), path.beginPath(), plain.beginPath.call(native)),
        moveTo: (x: number, y: number) => (path.moveTo(x, y), plain.moveTo.call(native, x, y)),
        lineTo: (x: number, y: number) => (path.lineTo(x, y), plain.lineTo.call(native, x, y)),
        closePath: () => (path.closePath(), plain.closePath.call(native)),
        quadraticCurveTo: (a: number, b: number, x: number, y: number) => (path.quadraticCurveTo(a, b, x, y), plain.quadraticCurveTo.call(native, a, b, x, y)),
        bezierCurveTo: (a: number, b: number, c: number, d: number, x: number, y: number) => (path.bezierCurveTo(a, b, c, d, x, y), plain.bezierCurveTo.call(native, a, b, c, d, x, y)),
        arc: (x: number, y: number, reach: number, from: number, to: number, back?: boolean) => (path.arc(x, y, reach, from, to, back), plain.arc.call(native, x, y, reach, from, to, back)),
        ellipse: (x: number, y: number, a: number, b: number, tilt: number, from: number, to: number, back?: boolean) => (path.ellipse(x, y, a, b, tilt, from, to, back), plain.ellipse.call(native, x, y, a, b, tilt, from, to, back)),
        rect: (x: number, y: number, a: number, b: number) => ((isBlock = true), path.rect(x, y, a, b), plain.rect.call(native, x, y, a, b)),
        roundRect: (x: number, y: number, a: number, b: number, radii?: number | number[]) => ((isBlock = true), path.roundRect(x, y, a, b, radii), plain.roundRect.call(native, x, y, a, b, radii)),
        arcTo: (a: number, b: number, x: number, y: number, reach: number) => (path.arcTo(a, b, x, y), plain.arcTo.call(native, a, b, x, y, reach)),
        save: () => (homes.push(home), plain.save.call(native)),
        restore: () => ((home = homes.pop() ?? null), (known = null), plain.restore.call(native)),
        translate: (x: number, y: number) => ((known = null), plain.translate.call(native, x, y)),
        scale: (x: number, y: number) => ((known = null), plain.scale.call(native, x, y)),
        rotate: (turn: number) => ((known = null), plain.rotate.call(native, turn)),
        transform: (...rest: [number, number, number, number, number, number]) => ((known = null), plain.transform.call(native, ...rest)),
        setTransform: (...rest: Turned) => ((known = null), bare.setTransform.call(native, ...rest)),
        resetTransform: () => ((known = null), plain.resetTransform.call(native)),
        clip: (first?: Path2D | CanvasFillRule, rule?: CanvasFillRule) => {
            if (first instanceof Path2D) return plain.clip.call(native, first, rule);
            const loops = (first === "evenodd" ? evened(loopsOf()) : loopsOf()).map((loop) => thinned(loop)).filter((loop) => loop.length > 2);
            const [left, top, right, bottom] = boundsOf(loops);
            if (loops.length !== 1 || loops[0].length > 5 || left > 0 || top > 0 || right < wide || bottom < high) home = home ? crossed(loops, home) : loops;
            bare.clip.call(native, first);
        },
        fill: (first?: Path2D | CanvasFillRule, rule?: CanvasFillRule) => {
            const style = styled(native.fillStyle);
            if (first instanceof Path2D) {
                noteAll("shape", style);
                return paintOver("fillStyle", style, () => plain.fill.call(native, first, rule));
            }
            note("fill", loopsOf(), style);
            const from = pieces.length;
            solid(style, first === "evenodd" ? evened(loopsOf()) : loopsOf(), () => bare.fill.call(native, first), "fillStyle");
            filled = pieces.length === from + 1 && path.loops.length === 1 ? { loops: path.loops, colour: hexOf(style.colour), from, foot: stoodAt } : null;
        },
        stroke: (first?: Path2D) => {
            const style = styled(native.strokeStyle);
            const [a, b] = units();
            const width = native.lineWidth * Math.hypot(a, b);
            if (first) {
                noteAll("line", style);
                return paintOver("strokeStyle", style, () => plain.stroke.call(native, first));
            }
            note("stroke", loopsOf(), style, width / 2);
            const draw = () => bare.stroke.call(native);
            if (width < 2.2 || path.loops.length > 400 || isThin(style)) return paintOver("strokeStyle", style, draw, false, path.loops[0]?.spots[0]);
            const [{ spots: [begun, ...rest], closed }] = path.loops.length ? path.loops : [{ spots: [], closed: false }];
            const end = rest.at(-1);
            if (filled?.loops === path.loops && end && (closed || Math.hypot(end[0] - begun[0], end[1] - begun[1]) < 1) && filled.colour === hexOf(style.colour) && pieces.length <= filled.from + 2) {
                const { from, foot: stood } = filled;
                const plate = laid.findLast(({ piece }) => piece === pieces[from]);
                if (plate) drop(plate);
                foot = stood;
                solid(style, [grownLoop(thinned(path.loops[0].spots, 0.8), width / 2)], draw, "strokeStyle");
                foot = undefined;
                filled = null;
                return;
            }
            const lines = path.loops.filter(({ spots }) => spots.length).map(({ spots, closed }) => (closed ? [...spots, spots[0]] : spots));
            const strips = stroked(lines, width, native.lineCap === "butt", native.getLineDash().map((part) => part * Math.hypot(a, b)), native.lineDashOffset * Math.hypot(a, b));
            solid(style, strips, draw, "strokeStyle");
        },
        fillText: (text: string, x: number, y: number, most?: number) => {
            const { width, actualBoundingBoxAscent: above, actualBoundingBoxDescent: below, actualBoundingBoxLeft: before } = plain.measureText.call(native, text);
            const [a, b, c, d, e, f] = units();
            note(`text ${text} ${native.font}`, [[[x - before, y - above], [x + width, y - above], [x + width, y + below], [x - before, y + below]].map(([left, top]): Flat => [a * left + c * top + e, b * left + d * top + f])], styled(native.fillStyle));
            plain.fillText.call(native, text, x, y, most);
        },
        fillRect: (x: number, y: number, a: number, b: number) => (own.beginPath(), own.rect(x, y, a, b), own.fill()),
        strokeRect: (x: number, y: number, a: number, b: number) => (own.beginPath(), own.rect(x, y, a, b), own.stroke()),
        createLinearGradient: (...rest: [number, number, number, number]) => noted(plain.createLinearGradient.call(native, ...rest), false, rest[1], rest[3]),
        createRadialGradient: (...rest: [number, number, number, number, number, number]) => noted(plain.createRadialGradient.call(native, ...rest), true),
        createConicGradient: (...rest: [number, number, number]) => noted(plain.createConicGradient.call(native, ...rest), false),
    };
    const drawImage = plain.drawImage as (...rest: unknown[]) => void;
    Object.assign(native, own, {
        drawImage: (...rest: unknown[]) => {
            noteAll(`picture ${rest.slice(1)}`, styled("#000000"));
            const before = native.filter;
            native.filter = `${before === "none" ? "" : before} brightness(${brightness}) saturate(1.45)`;
            drawImage.call(native, ...rest);
            native.filter = before;
        },
    });
    native.lineCap = native.lineJoin = "round";
    paint(context);
    recordings.delete(context);
    if (recording.isNight) for (const lamp of toys.lamps) Object.assign(lamp, { power: lamp.power * 2.4, reach: lamp.reach * 1.4 });
    const isWhole = covered.reduce((sum, one) => sum + one, 0) > covered.length * 0.9;
    toys.isOpen = !isWhole;
    if (grounded) pieces.push({ mark: `table ${isWhole}`, spot: [-80, -80, wide + 80, high + 80], high: 0, build: (own) => own.loose.box(isWhole ? { kind: "clay", colour: "#b9b2a6" } : { kind: "shadow", colour: "#ffffff" }, wide / 2, high / 2, -30, wide + 160, high + 160, isWhole ? 28 : 29.5, isWhole ? 2 : 0) });
};

export const flat = new Set<string>();
const room = 36;
const papers = /^(shadow|slab|word|halo|plate|banner|track|card|splash|arrow|sweep) /;
export const drawRecorded = (context: Paint, key: string, x: number, y: number, [across, down, up = 0]: Box, paint: (still: Paint) => void, finer: number): boolean => {
    if (recordings.has(context)) {
        context.save();
        context.translate(x, y);
        paint(context);
        context.restore();
        return true;
    }
    if (flat.has(key) || across * down < 2400 || papers.test(key) || !hasToys()) return false;
    const build: Build = (toys) => {
        const before = toys.pieces.filter((piece) => piece.build).length;
        recorded(paint, 1, false)(toys);
        if (toys.pieces.filter((piece) => piece.build).length === before) flat.add(key);
    };
    return drawToy(context, `flat ${key}`, x, y, [across + room, down + room, up, room / 3], build, { finer: Math.min(finer, 1.5) }) && !flat.has(key);
};

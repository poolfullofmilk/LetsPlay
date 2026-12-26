import { quality, qualityName } from "../Quality.ts";
import type { QualityName } from "../Quality.ts";
import { pulled, tidyPainted, within } from "../Theme.ts";
import type { Piece, Rect, View } from "./Diorama.ts";
import { Diorama, measureOf } from "./Diorama.ts";
import { focus, sharp } from "./Focus.ts";
import type { Mould, Vec } from "./Mould.ts";
import { moved } from "./Mould.ts";
import type { Relief } from "./Light.ts";
import { castRelief, dropRelief, flicker, lightUp, noteLayer, noteStill, openLight, withLight } from "./Light.ts";
import { flat } from "./Record.ts";
import type { Mood, Shot } from "./Stage.ts";
import { reliefBy, wetBy } from "./Shaders.ts";
import { boardCamera, lean, mood, rise, stage } from "./Stage.ts";
import type { Wet } from "./Water.ts";
import { dropPool, flow, keepPool, noteFloat } from "./Water.ts";
import type { Weather } from "./Weather.ts";
import { drawWeather, inMist, weathered } from "./Weather.ts";

type Paint = CanvasRenderingContext2D;
export type Build = (toys: Diorama) => void;
export type Box = readonly [wide: number, tall: number, up?: number, aside?: number];
export interface Wanted {
    key: string;
    box: Box;
    build: Build;
    floats?: boolean;
    recipe?: unknown;
    shade?: Shade;
}
interface Shade {
    mark: string;
    style: Partial<Mood>;
    weather?: Weather | null;
}

export interface Still {
    sheet: ImageBitmap;
    left: number;
    top: number;
    wide: number;
    tall: number;
}

interface LayerWanted {
    key: string;
    build: Build;
    style?: Partial<Mood>;
    camera: Partial<View>;
    weather: Weather | null;
    isLaid: boolean;
}
type Size = readonly [width: number, height: number];
type Work<Result> = Generator<Shot, Result, ImageBitmap>;
type Marked = Pick<Piece, "mark" | "spot" | "high">;
export interface LaidLayer {
    key: string;
    size: string;
    weather?: Weather | null;
    pieces: readonly Marked[];
}
export interface Grove {
    dense: number;
    stills: (Still & { up: number; aside: number })[];
    trees: { x: number; y: number; leaning: number; share: number; still: number }[];
}
export interface Shown {
    picture: ImageBitmap | OffscreenCanvas;
    left: number;
    top: number;
}
export interface Patch extends Shown {
    picture: ImageBitmap;
    relief?: ImageBitmap;
    wet?: Patch;
}
interface Cell extends Still {
    burns?: boolean;
    sized: string;
    dense: number;
}
export interface Ask {
    id: number;
    what: string;
    args: unknown;
    quality: QualityName;
    size: Size;
    turned: readonly [number, number, number, number, number, number];
    isAhead: boolean;
    kept: string[];
    heard: number;
}
export interface Recipes {
    recipes: (Omit<Wanted, "build"> & { scale: number })[];
}
export interface Hello {
    slow: string | null;
    faces: { family: string; source: string; weight: string; range: string }[];
}
export type Made = { layer: { role: string; key: string; size: string; whole?: Patch; patches?: Patch[]; grove?: Grove } } | { sheet: { cells: Cell[]; flat: string[]; isAhead: boolean } } | { done: number } | { off: string };

const boardWide = 1920;
const wholeBoard: Rect = [0, 0, 1920, 1080];
const layerRounds = 10;
const probed = 8;
const probedFrom = 2 ** 16;
const mendsAtOnce = 5;
const mendsMost = 700000;
const stillRounds = 10;
const sheetWide = 2048;
const sheetHigh = 1440;
const layerPixels = 30e6;
const stillPixels = 48e6;
const keptFor = 240000;
const inUseFor = 5000;
const leftFor = 1000;

const holdFor = 500;
const staleFor = 1000;
const fadeFor = 250;
const aheadFor = 5000;
const triesMost = 3;

const mirroredFrom = 130;
const tornBetween = (before: readonly Marked[], after: readonly Marked[], above: number): Rect[] | null => {
    const [old, fresh] = [before, after].map((pieces) => new Set(pieces.map(({ mark }) => mark)));
    const torn: Rect[] = [];
    for (const { spot: [left, top, right, bottom], high } of [...before.filter(({ mark }) => !fresh.has(mark)), ...after.filter(({ mark }) => !old.has(mark))]) {
        const far = 16 + high * 2;
        let rect: Rect = [Math.max(0, left - far), Math.max(0, top - far - above), Math.min(1920, right + far), Math.min(1080, bottom + far)];
        if (rect[0] >= rect[2] || rect[1] >= rect[3]) continue;
        for (let place = 0; place < torn.length; place++) {
            const other = torn[place];
            if (other[0] > rect[2] || other[2] < rect[0] || other[1] > rect[3] || other[3] < rect[1]) continue;
            rect = [Math.min(rect[0], other[0]), Math.min(rect[1], other[1]), Math.max(rect[2], other[2]), Math.max(rect[3], other[3])];
            torn.splice(place, 1);
            place = -1;
        }
        torn.push(rect);
    }
    const area = torn.reduce((sum, [left, top, right, bottom]) => sum + (right - left) * (bottom - top), 0);
    return torn.length <= mendsAtOnce && area < mendsMost ? torn : null;
};

const free = (picture: ImageBitmap | OffscreenCanvas): void => {
    if (picture instanceof ImageBitmap) picture.close();
    else picture.width = picture.height = 0;
};
const handed = (canvas: OffscreenCanvas): ImageBitmap => {
    const picture = canvas.transferToImageBitmap();
    free(canvas);
    return picture;
};
const underlaid = (picture: ImageBitmap, { isOpen, paint }: Diorama, left = 0, top = 0): ImageBitmap => {
    if (!isOpen || !paint) return picture;
    const canvas = new OffscreenCanvas(picture.width, picture.height);
    const context = canvas.getContext("2d")!;
    context.drawImage(paint, -left, -top);
    context.drawImage(picture, 0, 0);
    picture.close();
    return handed(canvas);
};
const halved = (picture: ImageBitmap | OffscreenCanvas): OffscreenCanvas => {
    const canvas = new OffscreenCanvas(Math.ceil(picture.width / 2), Math.ceil(picture.height / 2));
    const context = canvas.getContext("2d")!;
    context.globalCompositeOperation = "lighter";
    for (let time = 0; time < 3; time++) context.drawImage(picture, 0, 0, picture.width / 2, picture.height / 2);
    if (picture instanceof OffscreenCanvas) free(picture);
    return canvas;
};
const cutOut = (sheet: ImageBitmap, boxes: readonly Rect[]): Still[] => {
    const [across, down] = [Math.ceil(sheet.width / probed), Math.ceil(sheet.height / probed)];
    const probe = sheet.width * sheet.height < probedFrom ? null : halved(halved(halved(sheet)));
    const data = probe?.getContext("2d")!.getImageData(0, 0, across, down).data;
    if (probe) free(probe);
    const cut = boxes.map(([left, top, right, bottom]): Still => {
        let [west, north, east, south] = [across, down, 0, 0];
        for (let line = Math.floor(top / probed); line * probed < bottom; line++)
            for (let column = Math.floor(left / probed); column * probed < right; column++) {
                if (data && !data[(line * across + column) * 4 + 3]) continue;
                west = Math.min(west, column);
                north = Math.min(north, line);
                east = Math.max(east, column);
                south = line;
            }
        const [x, y] = [Math.max(left, (west - 1) * probed), Math.max(top, (north - 1) * probed)];
        const [wide, high] = [Math.max(1, Math.min(right, (east + 2) * probed) - x), Math.max(1, Math.min(bottom, (south + 2) * probed) - y)];
        const still = { left: left - x, top: top - y, wide: right - left, tall: bottom - top };
        if (wide === sheet.width && high === sheet.height) return { sheet, ...still };
        const canvas = new OffscreenCanvas(wide, high);
        canvas.getContext("2d")!.drawImage(sheet, -x, -y);
        return { sheet: handed(canvas), ...still };
    });
    if (cut.every((still) => still.sheet !== sheet)) sheet.close();
    return cut;
};
const cropped = (picture: ImageBitmap): Patch => {
    const [{ sheet, left, top }] = cutOut(picture, [[0, 0, picture.width, picture.height]]);
    return { picture: sheet, left: -left, top: -top };
};
const groveMost = 60;
function* layGrove(toys: Diorama, style?: Partial<Mood>): Work<Grove | undefined> {
    const kinds: { mould: Mould; tint: string; other: string; turn: number; size: number }[] = [];
    const placed = toys.settle().map(({ mould, x, y, stand: { size = 1, turn = 0, tint = "#ffffff", other = tint, z, leaning = 0 } }) => {
        let still = kinds.findIndex((kind) => kind.mould === mould && kind.tint === tint && kind.other === other);
        if (still < 0 && kinds.length >= groveMost) still = kinds.findIndex((kind) => kind.mould === mould);
        if (still < 0) still = kinds.push({ mould, tint, other, turn, size }) - 1;
        kinds[still].size = Math.max(kinds[still].size, size);
        return { x, y: y - rise * z, leaning, size, still };
    });
    if (!placed.length) return undefined;
    const wanted = kinds.map(({ mould, size, ...stand }, place): Wanted => {
        const [reach, high] = measureOf(mould).map((far) => far * size);
        const [left, right, top, bottom] = [-reach - 8, reach + high * 0.62 + 8, -rise * lean * high - reach * lean - 8, reach * lean + high * 0.28 + 8];
        return { key: `${place}`, box: [right - left, bottom - top, -(top + bottom) / 2, (left + right) / 2], build: (own) => own.put(mould, 0, 0, { ...stand, size, z: 0 }) };
    });
    const stills: Grove["stills"] = [];
    for (let missing: readonly Wanted[] = wanted; missing.length; ) {
        const { cells, rest } = yield* laySheet(missing, toys.dense, style);
        for (const { sized, ...still } of cells) {
            const place = parseInt(sized);
            const [, , up = 0, aside = 0] = wanted[place].box;
            stills[place] = { ...still, up, aside };
        }
        missing = rest;
    }
    return { dense: toys.dense, stills, trees: placed.map(({ size, ...tree }) => ({ ...tree, share: size / kinds[tree.still].size })) };
}

export function* layLayer({ key, build, style, camera, weather }: LayerWanted, size: string, before: LaidLayer | undefined, hand: (grove?: Grove) => void): Work<{ laid: LaidLayer; whole?: Patch; patches?: Patch[] }> {
    const [width, height] = laidOn(size);
    const [left, top, right, bottom] = camera.part ?? wholeBoard;
    const [wide, high] = [Math.round((width * (right - left)) / boardWide), Math.round((height * (bottom - top)) / wholeBoard[3])];
    const toys = new Diorama();
    toys.dense = width / boardWide;
    focus.weather = weather;
    build(toys);
    const laid = { key, size, weather, pieces: toys.loose.ends || toys.copies.size ? [] : toys.pieces.map(({ mark, spot, high }) => ({ mark, spot, high })) };
    hand(yield* layGrove(toys, style));
    const relief = () => (quality().light === "none" ? undefined : stage()!.relief());
    const isWet = [toys.loose, ...toys.copies.keys()].some((mould) => mould.isWet);
    const wet = ({ picture, left, top }: Shown) => {
        if (!isWet || quality().water === "still") return undefined;
        const mask = stage()!.wet();
        const canvas = new OffscreenCanvas(mask.width, mask.height);
        const context = canvas.getContext("2d")!;
        context.drawImage(mask, 0, 0);
        mask.close();
        context.globalCompositeOperation = "source-in";
        context.drawImage(picture, left / wetBy, top / wetBy, picture.width / wetBy, picture.height / wetBy);
        return handed(canvas);
    };
    const torn = before?.size === laid.size && before.weather === weather && before.pieces.length && laid.pieces.length && !(camera.view ?? camera.part) ? tornBetween(before.pieces, laid.pieces, isWet ? mirroredFrom : 0) : null;
    if (!torn) {
        const whole = cropped(underlaid(yield toys.shot(wide, high, layerRounds, style, camera), toys, Math.round(left * toys.dense), Math.round(top * toys.dense)));
        if (toys.paint) free(toys.paint);
        const water = wet(whole);
        return { laid, whole: { ...whole, relief: relief(), wet: water && cropped(water) } };
    }
    const scale = wide / boardWide;
    const patches: Patch[] = [];
    for (const rect of torn) {
        const [left, top, right, bottom] = rect.map((side, place) => (place < 2 ? Math.floor : Math.ceil)((side * scale) / reliefBy) * reliefBy);
        const own: Rect = [left / scale, top / scale, right / scale, bottom / scale];
        const picture = underlaid(yield toys.near(own).shot(right - left, bottom - top, layerRounds, style, { ...camera, part: own }), toys, left, top);
        const water = wet({ picture, left: 0, top: 0 });
        patches.push({ left, top, picture, relief: relief(), wet: water && { picture: water, left: left / wetBy, top: top / wetBy } });
    }
    if (toys.paint) free(toys.paint);
    return { laid, patches };
}

export function* laySheet(wanted: readonly Wanted[], scale: number, style?: Partial<Mood>): Work<{ cells: Cell[]; rest: readonly Wanted[] }> {
    const room = 40;
    const gap = Math.ceil(room * scale);
    let [x, y, row, wide] = [0, 0, 0, 0];
    const cells: (Wanted & { left: number; top: number; across: number; down: number })[] = [];
    const [{ shade }] = wanted;
    const alike = wanted.filter((want) => want.shade?.mark === shade?.mark).sort((one, other) => other.box[1] - one.box[1]);
    const others = wanted.filter((want) => want.shade?.mark !== shade?.mark);
    for (const want of alike) {
        const [across, down] = [Math.ceil(want.box[0] * scale), Math.ceil(want.box[1] * scale)];
        if (x && x + across > sheetWide) [x, y, row] = [0, y + row + gap, 0];
        if (cells.length && y + down > sheetHigh) break;
        cells.push({ ...want, left: x, top: y, across, down });
        wide = Math.max(wide, x + across);
        x += across + gap;
        row = Math.max(row, down);
    }
    const high = Math.max(...cells.map(({ top, down }) => top + down));
    const toys = new Diorama();
    toys.top = 24;
    toys.dense = scale;
    toys.extent = [wide / scale, high / scale];
    const outside = focus.weather;
    focus.weather = shade?.weather ?? null;
    for (const { box, left, top, across, down, build, floats } of cells) {
        const [, , up = 0, aside = 0] = box;
        const [middleX, middleY] = [(left + across / 2) / scale - aside, (top + down / 2) / scale + up];
        toys.loose.within(moved(middleX, middleY), () => {
            build(toys);
            if (!floats) toys.loose.box({ kind: "shadow", colour: "#ffffff" }, aside, -up, -9, across / scale + 2, down / scale + 2, 8.9, 0);
        });
    }
    focus.weather = outside;
    const tilt = 0.34 * Math.max(...cells.map(({ box }) => box[1]));
    const low: Vec = [-room, -room, -12 - tilt];
    const far: Vec = [wide / scale + room, high / scale + room, toys.top + tilt];
    const sheet = underlaid(yield [toys.scene(low, far), boardCamera(0, 0, wide / scale, high / scale, low, far), wide, high, stillRounds, { ...mood, ...style, ...shade?.style, pool: [0, 0, 1, 0], window: mood.window, veil: mood.veil }], toys);
    if (toys.paint) free(toys.paint);
    const cut = cutOut(sheet, cells.map(({ left, top, across, down }): Rect => [left, top, left + across, top + down]));
    return { cells: cut.map((still, place) => ({ sized: sizedOf(cells[place].key, scale), dense: scale, ...still })), rest: [...alike.slice(cells.length), ...others] };
}

const atOnce = <Result>(work: Work<Result>): Result => {
    let step = work.next();
    while (!step.done) step = work.next(stage()!.take(step.value));
    return step.value;
};

export const sizeOf = ({ canvas: { width, height } }: Paint, dense = 1): string => {
    const finest = Math.min(1, quality().widest / width) * dense;
    return `${Math.round(width * finest)} ${Math.round(height * finest)} ${qualityName()}`;
};
const laidOn = (size: string): number[] => size.split(" ", 2).map(Number);
export interface Used {
    used: number;
    isShared: boolean;
    isAhead?: boolean;
}
interface Layer extends LaidLayer, Shown, Relief, Wet, Used {
    board: number[];
    grove?: Grove;
    staleSince: number;
}
const layers = new Map<string, Layer>();
const stills = new Map<string, Cell & Used>();
const newest = new Map<string, string>();
const sizedOf = (key: string, scale: number): string => `${key} ${scale.toFixed(2)}`;
export const markOf = (role: string, key: string, size: string): string => `${role} | ${key} | ${size}`;

let stagePlace = "";
let stageSince = 0;
let stageBefore = 0;
let isInGame = false;
let isTrying = false;
let isLaying = false;
const laid = new Set<Partial<Used>>();
export const use = (kept: Partial<Used>): void => {
    kept.used = performance.now();
    kept.isAhead = isTrying;
    if (!isInGame && !isTrying) kept.isShared = true;
    if (isLaying) laid.add(kept);
};
const enter = (place: string): void => {
    if (place === stagePlace) return;
    [stagePlace, stageBefore, stageSince, isInGame] = [place, stageSince, performance.now(), place.includes(" ")];
    if (shop) setTimeout(tidy, leftFor);
};
export const leaveStage = (): void => enter("");

const isLeft = ({ used, isShared, isAhead }: Used): boolean => !isShared && used < (isAhead ? stageBefore : stageSince);

const fell = (grove?: Grove) => grove?.stills.forEach(({ sheet }) => sheet.close());
const dropLayer = (layer: Layer): void => {
    dropRelief(layer);
    dropPool(layer);
    fell(layer.grove);
    free(layer.picture);
    if (layer.wet) free(layer.wet.picture);
};
export const sweep = <Kept extends Used>(all: Map<string, Kept>, most: number, pictureOf: (kept: Kept) => { width: number; height: number }, drop: (kept: Kept) => void): void => {
    const time = performance.now();
    const areaOf = (kept: Kept) => pictureOf(kept).width * pictureOf(kept).height;
    let held = [...all.values()].reduce((sum, kept) => sum + areaOf(kept), 0);
    for (const [key, kept] of [...all].sort(([, one], [, other]) => one.used - other.used)) {
        const idle = time - kept.used;
        const isOld = kept.isShared ? idle >= keptFor : isLeft(kept) && time - stageSince >= leftFor;
        if (!isOld && (held <= most || idle < inUseFor)) continue;
        held -= areaOf(kept);
        all.delete(key);
        drop(kept);
    }
};
const tidy = (): void => {
    sweep(layers, layerPixels, ({ picture }) => picture, dropLayer);
    sweep(stills, stillPixels, ({ sheet }) => sheet, ({ sheet }) => sheet.close());
    tidyPainted();
};
const mended = (old: Shown, patches: readonly Patch[]): Shown => {
    const [all, before] = [[old, ...patches], old.picture];
    const [left, top] = [Math.min(...all.map((each) => each.left)), Math.min(...all.map((each) => each.top))];
    const [wide, high] = [Math.max(...all.map((each) => each.left + each.picture.width)) - left, Math.max(...all.map((each) => each.top + each.picture.height)) - top];
    const isRoomy = before instanceof OffscreenCanvas && before.width === wide && before.height === high;
    const picture = isRoomy ? before : new OffscreenCanvas(wide, high);
    const context = picture.getContext("2d")!;
    if (!isRoomy) context.drawImage(before, old.left - left, old.top - top);
    for (const patch of patches) {
        context.clearRect(patch.left - left, patch.top - top, patch.picture.width, patch.picture.height);
        context.drawImage(patch.picture, patch.left - left, patch.top - top);
        patch.picture.close();
    }
    return { picture, left, top };
};
const keepLayer = (role: string, { key, size, pieces }: LaidLayer, whole?: Patch, patches: Patch[] = [], grove?: Grove) => {
    const old = layers.get(role);
    const shown = whole ?? (old && mended(old, patches));
    if (!shown) return;
    if (old && old.picture !== shown.picture) free(old.picture);
    if (old && whole) {
        dropRelief(old);
        dropPool(old);
    }
    const wet = whole ? whole.wet : old?.wet && mended(old.wet, patches.flatMap(({ wet }) => wet ?? []));
    if (old?.wet && old.wet.picture !== wet?.picture) free(old.wet.picture);
    const cast = whole ? castRelief(undefined, [{ ...whole, left: 0, top: 0 }]) : castRelief(old!.cast, patches);
    if (!grove && old?.key === key && old.size === size) grove = old.grove;
    else fell(old?.grove);
    layers.set(role, { key, size, pieces, ...shown, cast, wet, pool: keepPool(whole ? undefined : old?.pool, wet), from: old?.from, board: laidOn(size), grove, used: performance.now(), isShared: old?.isShared ?? false, isAhead: true, staleSince: 0 });
    hopeless.delete(markOf(role, key, size));
    tidy();
};
const keepCells = (cells: readonly Cell[], isAhead: boolean) => {
    for (const cell of cells) {
        const { sized, sheet } = cell;
        hopeless.delete(sized);
        const own = { used: performance.now(), isShared: !isAhead && !isInGame, isAhead: true };
        const old = stills.get(sized);
        if (old) {
            Object.assign(old, { ...own, isShared: old.isShared || own.isShared });
            sheet.close();
            continue;
        }
        stills.set(sized, { ...cell, ...own, burns: /^(?!flat ).*(flame|fire) ?\d/.test(sized) });
        newest.set(sized.slice(0, sized.lastIndexOf(" ")), sized);
    }
    tidy();
};
export const forgetToys = (): void => {
    layers.forEach(dropLayer);
    stills.forEach(({ sheet }) => sheet.close());
    [layers, stills, newest].forEach((kept) => kept.clear());
};

interface Found {
    layers: Map<string, LayerWanted>;
    stills: Map<string, { wanted: Wanted; scale: number; isLaid: boolean }>;
}
let found: Found | null = null;
export const startFinding = (): Found => (found = { layers: new Map(), stills: new Map() });
export const isFinding = (): boolean => found !== null;

let shop: Worker | null = null;
let isOff = false;
let isToying = false;
export const isStopgap = (): boolean => shop !== null && !isToying;
let isBare = false;
let heard = 0;
let asks = 0;
const missed = new Set<string>();
const hopeless = new Set<string>();
let isLacking = false;
const lack = (mark: string): void => {
    missed.add(mark);
    isLacking ||= !isLaying;
};
const miss = (mark: string) => void (!shop || hopeless.has(mark) || lack(mark));
const keptOf = (key: string, scale: number): Cell | undefined => {
    const sized = sizedOf(key, scale);
    if (!stills.has(sized)) miss(sized);
    const still = stills.get(sized) ?? stills.get(newest.get(key) ?? "");
    if (still) use(still);
    return still;
};
export const lackedIn = (paint: () => void): string[] => {
    const [before, { isAired }] = [[...missed], focus];
    missed.clear();
    focus.isAired = true;
    paint();
    focus.isAired = isAired;
    const lacked = [...missed];
    for (const mark of before) missed.add(mark);
    return lacked;
};
export const isAnswered = (mark: string): boolean => stills.has(mark) || hopeless.has(mark) || [...layers].some(([role, { key, size }]) => markOf(role, key, size) === mark);

let lit: ReturnType<typeof stage> | undefined;
export const hasToys = (): boolean => {
    if (found) return true;
    if (shop || isOff) return isToying;
    const now = stage();
    if (now !== lit) {
        forgetToys();
        lit = now;
    }
    return now !== null;
};

const keyIn = (key: string) => (focus.weather ? `${key} ${focus.weather}` : key);
export const drawToyLayer = (context: Paint, role: string, plain: string, build: Build, own?: Partial<Mood>, camera?: Partial<View>): boolean => {
    if (!hasToys()) return false;
    const isSky = role.endsWith(" sky");
    const [key, style] = [keyIn(plain), isSky ? own : weathered(own, role.startsWith("spaces"))];
    const wanted = { key, build, style, camera: { sharp, ...camera }, weather: focus.weather, isLaid: isLaying };
    if (found) return Boolean(found.layers.set(role, wanted));
    const { width, height } = context.canvas;
    const size = sizeOf(context, camera?.dense);
    const time = performance.now();
    let layer = layers.get(role);
    if (layer?.key === key && layer.size === size) layer.staleSince = 0;
    else if (shop) {
        const mark = markOf(role, key, size);
        if (hopeless.has(mark)) return false;
        lack(mark);
        if (layer) layer.staleSince = layer.key === key ? 0 : layer.staleSince || time;
        if (!layer || (layer.key !== key && time - layer.staleSince > staleFor)) isBare = true;
        if (!layer) return true;
    } else {
        let grove: Grove | undefined;
        const { laid, whole, patches } = atOnce(layLayer(wanted, size, layer, (made) => (grove = made)));
        keepLayer(role, laid, whole, patches, grove);
        layer = layers.get(role)!;
    }
    use(layer);
    Object.assign(layer, { part: camera?.part, style, isFront: !!camera?.view, foot: camera?.foot });
    noteLayer(context, layer);
    const { e: across, f: down } = context.getTransform();
    const { picture, left, top, board } = layer;
    const [growX, growY] = [width / board[0], height / board[1]];
    const [aside, below] = (camera?.part ?? wholeBoard).map((side) => (side * width) / boardWide);
    const show = (x: number, y: number) => context.drawImage(picture, Math.round(x + aside) + left * growX, Math.round(y + below) + top * growY, picture.width * growX, picture.height * growY);
    context.save();
    context.resetTransform();
    if (across || down) {
        context.save();
        context.beginPath();
        context.rect(0, 0, width, height);
        context.rect(Math.round(across), Math.round(down), width, height);
        context.clip("evenodd");
        show(0, 0);
        context.restore();
    }
    show(across, down);
    context.restore();
    flow(context, layer, Math.round(across + aside), Math.round(down + below), wetBy * growX);
    if (!isSky) drawWeather(context, camera?.horizon);
    return true;
};

export const hasLayer = (context: Paint, role: string, key: string): boolean => {
    const layer = layers.get(role);
    if (!hasToys() || layer?.key !== keyIn(key)) return false;
    if (layer.size !== sizeOf(context)) miss(markOf(role, layer.key, sizeOf(context)));
    use(layer);
    noteLayer(context, layer);
    return true;
};

export const groveOf = (role: string): readonly { x: number; y: number }[] => layers.get(role)?.grove?.trees ?? [];
export const drawGrove = (context: Paint, role: string, leanOf: (x: number, y: number) => number): void => {
    const { dense, stills: pictures, trees } = layers.get(role)?.grove ?? { dense: 1, stills: [], trees: [] };
    context.imageSmoothingQuality = "low";
    for (const { x, y, leaning, share, still } of trees) {
        const { sheet, left, top, wide, tall, up, aside } = pictures[still];
        context.save();
        if (focus.weather) context.globalAlpha *= inMist(context, x, y);
        context.translate(x, y);
        context.transform(share, 0, -(leaning + leanOf(x, y)) * share, share, 0, 0);
        context.drawImage(sheet, left, top, wide, tall, aside - wide / dense / 2, -up - tall / dense / 2, wide / dense, tall / dense);
        context.restore();
    }
    context.imageSmoothingQuality = "high";
};

const scaleOf = (context: Paint, finer: number, steady = false): number => {
    const board = context.canvas.width / boardWide || 1;
    if (steady) return board * finer;
    const { a, b } = context.getTransform();
    return board * 2 ** Math.max(-1, Math.ceil(Math.log2(Math.hypot(a, b) / board / pulled || 1) * 2 - 0.01) / 2) * finer;
};

const shades = new WeakMap<Partial<Mood>, Shade>();
const shadeOf = ({ pool, window, ...style }: Partial<Mood>, weather: Weather | null): Shade => {
    if ((style.lamp?.[1] ?? 0) >= 0) {
        delete style.lamp;
        delete style.spread;
    }
    return { style, weather, mark: [...JSON.stringify(style)].reduce((hash, letter) => Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(36) };
};
const roomFor = (box: Box, floats: boolean | undefined, lamp: Vec | undefined): Box => {
    if (floats || !lamp) return box;
    const [wide, tall, up = 0, aside = 0] = box;
    const [right, down] = [0, 1].map((axis) => Math.max(0, mood.lamp[axis] / mood.lamp[2] - lamp[axis] / lamp[2]) * (up + tall / 2));
    return [wide + right, tall + down, up - down / 2, aside + right / 2];
};
let shade: Shade | undefined;
export const inMood = (plain: Partial<Mood>, draw: () => void, isBright = false, isPart = false): void => {
    const [before, style] = [shade, isBright ? plain : weathered(plain, !isPart)];
    shade = shades.get(style);
    if (!shade) shades.set(style, (shade = shadeOf(style, style === plain ? null : focus.weather)));
    try {
        draw();
    } finally {
        shade = before;
    }
};

export const inWeather = (plain: Partial<Mood>, draw: () => void, isPart = false): void => (focus.weather ? inMood(plain, draw, false, isPart) : draw());

export const keepToys = (context: Paint, asked: readonly Wanted[], finer = 1, steady = false): boolean => {
    if (!shop && !hasToys()) return false;
    const scale = scaleOf(context, finer, steady);
    const wanted = shade ? asked.map((want) => ({ ...want, key: `${want.key} ${shade!.mark}`, box: roomFor(want.box, want.floats, shade!.style.lamp), shade })) : asked;
    if (found) for (const want of wanted) found.stills.set(sizedOf(want.key, scale), { wanted: want, scale, isLaid: isLaying && (found.stills.get(sizedOf(want.key, scale))?.isLaid ?? true) });
    const isMissing = ({ key }: Wanted) => {
        const still = stills.get(sizedOf(key, scale));
        if (still) use(still);
        return !still;
    };
    let missing = found ? [] : wanted.filter(isMissing);
    if (!missing.length) return true;
    if (shop) {
        const recipes = missing.flatMap(({ build, ...want }) => (want.recipe && !hopeless.has(sizedOf(want.key, scale)) ? [{ ...want, scale }] : []));
        for (const { key } of recipes) hopeless.add(sizedOf(key, scale));
        if (recipes.length) shop.postMessage({ recipes } satisfies Recipes);
        for (const { key, recipe } of missing) if (!recipe) miss(sizedOf(key, scale));
        return missing.every(({ key }) => keptOf(key, scale));
    }
    while (missing.length) {
        const { cells, rest } = atOnce(laySheet(missing, scale));
        keepCells(cells, isTrying);
        missing = [...rest];
    }
    return true;
};

export const stillOf = (context: Paint, key: string, finer = 1): Cell | undefined => keptOf(key, scaleOf(context, finer, true));
export const isKept = (still: Still & Partial<Used>): boolean => {
    const isOpen = still.sheet.width > 0;
    if (isOpen) use(still);
    return isOpen;
};

export const drawToy = (context: Paint, key: string, x: number, y: number, box: Box, build: Build, { finer = 1, floats = false, size = 1, steady = false, mirrors = true, others }: { finer?: number; floats?: boolean; size?: number; steady?: boolean; mirrors?: boolean; others?: () => readonly Wanted[] } = {}): boolean => {
    if (within || !hasToys()) return false;
    const scale = scaleOf(context, finer, steady);
    const own = shade ? `${key} ${shade.mark}` : key;
    if (!stills.has(sizedOf(own, scale))) keepToys(context, [{ key, box, build, floats }, ...(shop ? [] : (others?.() ?? []).filter((other) => other.key !== key))], finer, steady);
    if (found) return true;
    const still = keptOf(own, scale);
    if (!still) return false;
    const [width, height] = [(still.wide / still.dense) * size, (still.tall / still.dense) * size];
    const [, , up = 0, aside = 0] = roomFor(box, floats, shade?.style.lamp);
    const [left, top] = [x + aside * size - width / 2, y - up * size - height / 2];
    const before = context.globalAlpha;
    if (shade?.weather) context.globalAlpha = before * inMist(context, x, y);
    context.drawImage(still.sheet, still.left, still.top, still.wide, still.tall, left, top, width, height);
    context.globalAlpha = before;
    if (mirrors) noteFloat(context, still, [left, top, width, height], box, x, y);
    noteStill(context, still, left, top, width, height);
    if (still.burns) lightUp(context, [x, y, -height], height * 6, "#ff9a3c", 1.7 * flicker(x + y));
    return true;
};

interface Show {
    place: string;
    since: number;
    holds: number;
    isSettled: boolean;
    isPainted: boolean;
    tries: number;
    veil: OffscreenCanvas | null;
    isShotDue: boolean;
    fadesFrom: number;
    isAsking: boolean;
}
const shows = new WeakMap<Paint, Show>();
const waiting = new Map<number, { missed: string[]; then: () => void }>();

const ask = (context: Paint, what: string, args: () => unknown, isAhead: boolean, then: () => void) => {
    const { width, height } = context.canvas;
    const { a, b, c, d, e, f } = context.getTransform();
    const id = ++asks;
    waiting.set(id, { missed: isAhead ? [] : [...missed], then });
    shop!.postMessage({ id, what, args: args(), quality: qualityName(), size: [width, height], turned: [a, b, c, d, e, f], isAhead, heard, kept: [...[...stills].flatMap(([sized, still]) => (isLeft(still) ? [] : [sized])), ...[...layers].flatMap(([role, layer]) => (isLeft(layer) ? [] : [markOf(role, layer.key, layer.size)]))] } satisfies Ask);
};

const hear = (made: Made) => {
    heard++;
    if ("layer" in made) {
        const { role, key, size, whole, patches, grove } = made.layer;
        keepLayer(role, { key, size, pieces: [] }, whole, patches, grove);
    } else if ("sheet" in made) {
        keepCells(made.sheet.cells, made.sheet.isAhead);
        for (const key of made.sheet.flat) flat.add(key);
    } else if ("done" in made) {
        const asked = waiting.get(made.done);
        waiting.delete(made.done);
        const here = new Set([...stills.keys(), ...[...layers].map(([role, { key, size }]) => markOf(role, key, size))]);
        for (const mark of asked?.missed ?? []) if (!here.has(mark)) hopeless.add(mark);
        asked?.then();
    } else {
        closeShop();
        if (made.off) sessionStorage.setItem(slowCard, made.off);
    }
};

const slowCard = "letsPlaySlowCard";
const closeShop = () => {
    shop?.terminate();
    [shop, isOff] = [null, true];
    for (const { then } of waiting.values()) then();
    waiting.clear();
    forgetToys();
};
export const openShop = (): void => {
    if (shop || isOff || typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return;
    shop = new Worker(new URL("./Workshop.js", import.meta.url), { type: "module" });
    shop.onmessage = ({ data }: MessageEvent<Made>) => hear(data);
    shop.onerror = closeShop;
    const faces = [...document.styleSheets].flatMap(({ href, cssRules }) =>
        [...cssRules].flatMap((rule) => {
            if (!(rule instanceof CSSFontFaceRule)) return [];
            const said = (name: string) => rule.style.getPropertyValue(name);
            return [{ family: said("font-family"), source: said("src").replace(/url\("([^"]+)"\)/g, (_, file: string) => `url("${new URL(file, href ?? location.href)}")`), weight: said("font-weight"), range: said("unicode-range") }];
        }),
    );
    shop.postMessage({ slow: sessionStorage.getItem(slowCard), faces } satisfies Hello);
    setInterval(tidy, inUseFor);
    openLight();
};

const asPainted = (draw: () => void): void => {
    const was = isToying;
    isToying = false;
    draw();
    isToying = was;
};

const asTried = (draw: () => void): void => {
    const [was, marks, before, lacking] = [isBare, [...missed], isTrying, isLacking];
    isTrying = true;
    withLight(null, draw);
    [isBare, isTrying, isLacking] = [was, before, lacking];
    missed.clear();
    for (const mark of marks) missed.add(mark);
};

let laidAhead = "";
let onStage: Paint | null = null;
export const layAhead = (place: string, draw: () => void): void => {
    if (!found && (!shop || !isToying)) return;
    if (!found && place === laidAhead) return laid.forEach(use);
    const [was, before, own] = [isBare, missed.size, { ...focus }];
    laid.clear();
    isLaying = true;
    onStage?.save();
    onStage?.beginPath();
    onStage?.clip();
    withLight(null, draw);
    isLaying = false;
    onStage?.restore();
    Object.assign(focus, own);
    isBare = was;
    if (missed.size === before) laidAhead = place;
};

const comings = new Map<string, number>();
export const comingAs = (context: Paint, what: string, place: string, args: () => unknown): typeof asPainted | null => {
    if (!shop) return found ? null : asTried;
    const time = performance.now();
    if (!comings.has(place)) {
        comings.clear();
        comings.set(place, time);
        ask(context, what, args, true, () => comings.set(place, Infinity));
    }
    const since = comings.get(place)!;
    if (since === Infinity) return asTried;
    return time - since < aheadFor ? null : asPainted;
};

const veiled = (context: Paint, veil: OffscreenCanvas, alpha: number) => {
    context.save();
    context.resetTransform();
    context.globalAlpha = alpha;
    if (alpha === 1) context.globalCompositeOperation = "copy";
    context.drawImage(veil, 0, 0, context.canvas.width, context.canvas.height);
    context.restore();
};

export const asToys = (context: Paint, what: string, place: string, args: () => unknown, draw: () => void): boolean => {
    enter(place);
    if (!shop) {
        draw();
        return true;
    }
    onStage = context;
    const time = performance.now();
    let show = shows.get(context);
    if (!show) shows.set(context, (show = { place: "", since: 0, holds: 0, isSettled: false, isPainted: false, tries: 0, veil: null, isShotDue: false, fadesFrom: -Infinity, isAsking: false }));
    if (show.place !== place) Object.assign(show, { place, since: time, holds: holdFor, isSettled: false, isPainted: false, tries: triesMost, isShotDue: true, fadesFrom: -Infinity });
    if (show.isShotDue) {
        show.isShotDue = false;
        const { width, height } = context.canvas;
        show.veil = Object.assign(show.veil ?? new OffscreenCanvas(1, 1), { width, height });
        show.veil.getContext("2d")!.drawImage(context.canvas, 0, 0);
    }
    isBare = isLacking = false;
    isToying = !show.isPainted;
    draw();
    if (isToying && (isBare || (!show.isSettled && isLacking))) {
        if (time - show.since < show.holds) veiled(context, show.veil!, 1);
        else {
            if (show.isSettled && time - show.fadesFrom > staleFor) show.tries = triesMost;
            Object.assign(show, { isPainted: true, holds: 0 });
            asPainted(draw);
            isToying = false;
        }
    } else if (isToying && !show.isSettled) {
        show.isSettled = true;
        if (time > show.since) show.fadesFrom = time;
    }
    const share = (time - show.fadesFrom) / fadeFor;
    if (share < 1) veiled(context, show.veil!, 1 - share);
    else if (show.isSettled && show.veil?.width) show.veil.width = show.veil.height = 0;
    const isMissing = missed.size > 0;
    if (!show.isAsking && (isMissing || (show.isPainted && show.tries > 0))) {
        const asked = show;
        asked.isAsking = true;
        ask(context, what, args, false, () => {
            asked.isAsking = false;
            if (asked.isPainted && asked.place === place && asked.tries-- > 0) Object.assign(asked, { isPainted: false, isSettled: false, since: performance.now() - 1, isShotDue: true });
        });
    }
    missed.clear();
    return !isMissing && !show.isAsking && share >= 1;
};

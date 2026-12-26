import { clamp } from "../Geometry.ts";
import { between, seeded } from "../Random.ts";
import type { Diorama } from "./Diorama.ts";
import { flagToy, splined } from "./Front.ts";
import { blend, colourOf, sampled, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { lumps, moved, placed, spun } from "./Mould.ts";
import { Field } from "./Outlines.ts";
import { brass, lanterns, luck } from "./Props.ts";
import type { Mood } from "./Stage.ts";
import { drawToyLayer, inWeather } from "./Toys.ts";

export type Paint = CanvasRenderingContext2D;
export interface Lane {
    id: string;
    lap: number;
    steps: number;
    at: (along: number, across?: number) => { x: number; y: number; heading: number };
    bends: readonly { from: number; to: number; side: number }[];
    pads: readonly { x: number; y: number; heading: number }[];
    paint: (print: Paint) => void;
}

export const half = 84;
export const flat = -2;
export const of = <Item>(list: readonly Item[], place: number): Item => list[((Math.floor(place) % list.length) + list.length) % list.length];
export const splinedFlat = (spots: readonly Flat[], steps = 9): Flat[] => splined(spots.map(([x, y]): Vec => [x, y, 0]), steps).map(([x, y]) => [x, y]);
export const vecs = (...tones: string[]): Vec[] => tones.map(colourOf);
export const away = (x: number, y: number, [atX, atY, wide, high]: readonly [number, number, number, number]): number => Math.hypot((x - atX) / wide, (y - atY) / high);

interface Ground {
    toys: Diorama;
    lane: Lane;
    farAt: (x: number, y: number) => number;
    isInside: (x: number, y: number) => boolean;
    isFree: (x: number, y: number, reach: number, tall: number) => boolean;
}
export interface Look {
    mood: Partial<Mood>;
    road: readonly [plain: string, worn: string];
    edge: Skin;
    kerbs: readonly [string, string];
    bed?: string;
    beds?: readonly number[];
    blades?: number;
    fine?: readonly (readonly [left: number, top: number, wide: number, high: number])[];
    level?: readonly (readonly [left: number, top: number, right: number, bottom: number])[];
    highAt: (x: number, y: number, far: number, inside: boolean) => number;
    coatAt: (x: number, y: number, far: number, high: number, steep: number, inside: boolean) => readonly [Kind, Vec];
    dress: (ground: Ground) => void;
    life: (context: Paint, now: number) => void;
}

export const walk = (line: readonly Flat[], gap: number, put: (x: number, y: number, turn: number, place: number) => void): void => {
    let [left, place] = [gap / 2, 0];
    line.slice(1).forEach(([toX, toY], at) => {
        const [x, y] = line[at];
        const long = Math.hypot(toX - x, toY - y);
        for (; left < long; left += gap) put(x + ((toX - x) * left) / long, y + ((toY - y) * left) / long, Math.atan2(toY - y, toX - x), place++);
        left -= long;
    });
};
export const alongside = (lane: Lane, from: number, to: number, across: number, step = 10): Flat[] => {
    const line: Flat[] = [];
    for (let along = from; along < to; along += step) { const { x, y } = lane.at(along, across); line.push([x, y]); }
    return line;
};

const kerb = (): Mould => model("race kerb", (mould) => mould.box({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, -1, 16.5, 12, 3.3, 1.3));
const layRoad = (toys: Diorama, lane: Lane, { road, edge, kerbs, bed, beds = [] }: Look): void => {
    const { loose } = toys;
    const { at, lap, steps, bends } = lane;
    const [plain, worn] = road.map(colourOf);
    const outs = [-half, -60, -36, -12, 12, 36, 60, half];
    loose.wear({ kind: "stone", colour: "#ffffff" });
    loose.weave(steps, outs.length, (along, across) => {
        const { x, y } = at((along / steps) * lap, outs[across]);
        loose.dye(blend(plain, worn, clamp(0.45 + 1.5 * lumps(x / 80, y / 60, 3), 0, 1)));
        loose.corner(x, y, 0, 0, 0, 1);
    }, true);
    const middle = Array.from({ length: steps + 2 }, (_, place): Flat => { const { x, y } = at((place / steps) * lap); return [x, y]; });
    for (const side of [-1, 1]) toys.lane(edge, middle, [[half, -0.4], [half + 0.8, 1.3], [half + 3, 1.9], [half + 5.4, 1.4], [half + 7, -4]].map(([out, up]): Flat => [side * out, up]));
    for (const { from, to, side } of bends) for (const out of [-1, 1]) {
        const reach = out === side ? 46 : 14;
        walk(alongside(lane, from - reach, to + reach, out * (half - 6)), 17, (x, y, turn, place) => toys.copy(kerb(), placed(moved(x, y), spun(turn)), kerbs[place % 2]));
    }
    lane.paint(toys.print(-0.3, 0.3) as unknown as Paint);
    for (const { x, y, heading } of lane.pads) loose.within(placed(moved(x, y), spun(heading)), () => {
        loose.box({ kind: "enamel", colour: "#2c4468" }, 0, 0, -1, 92, 64, 2.6, 1.2);
        loose.box({ kind: "enamel", colour: "#1f304c" }, 0, 0, 0.5, 84, 56, 1.6, 0.5);
        for (const side of [-1, 1]) for (const [x, y] of [[-43, 29], [43, 29]]) loose.ball(brass, x, side * y, 1.6, 1.6, 1.6, 0.8);
    });
    if (bed) loose.wear({ kind: "sand", colour: bed });
    for (const { from, to, side } of beds.map((place) => bends[place])) {
        const rows = Math.ceil((to - from + 100) / 8);
        loose.weave(17, rows + 1, (across, row) => {
            const along = from - 50 + (row / rows) * (to - from + 100);
            const end = Math.min(along - from + 50, to + 50 - along);
            const wide = 33 * Math.sqrt(1 - (1 - clamp(end / 33, 0, 1)) ** 2);
            const [{ x, y }, isRim] = [at(along, -side * (half + 46 + (across / 8 - 1) * wide)), across === 0 || across === 16];
            const slope = isRim ? 0 : across % 2 ? 0.34 : -0.34;
            const { heading } = at(along);
            loose.corner(x, y, isRim || end < 1 ? flat - 2 : flat + 1.2 + (across % 4 < 2 ? 0.5 : -0.5), Math.sin(heading) * slope, -Math.cos(heading) * slope, 1);
        });
    }
};

const layLand = (toys: Diorama, lane: Lane, { blades = 0, fine = [], level = [], beds: bedded = [], highAt, coatAt }: Look): Ground => {
    const reach = 420 + half;
    const field = new Field(-130, -150, 2180, 1380, 14, reach);
    const spots = Array.from({ length: Math.ceil(lane.lap / 28) + 1 }, (_, place): Flat => { const { x, y } = lane.at(Math.min(lane.lap - 1, place * 28)); return [x, y]; });
    spots.forEach((spot, place) => field.near(spot, spots[(place + 1) % spots.length], reach));
    const beds = new Field(-130, -150, 2180, 1380, 14, reach);
    for (const { from, to, side } of bedded.map((place) => lane.bends[place])) { const line = alongside(lane, from - 20, to + 20, -side * (half + 46), 24); line.slice(1).forEach((spot, place) => beds.near(line[place], spot, 220, 36)); }
    const loop = Field.of([spots.slice(0, -1)], -130, -150, 2180, 1380, 14);
    const isInside = (x: number, y: number) => sampled(loop, x, y) < 0;
    const farAt = (x: number, y: number) => sampled(field, x, y) - half;
    const evenAt = (x: number, y: number) => level.reduce((least, [left, top, right, bottom]) => Math.min(least, smooth(0, 46, Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)))), smooth(4, 60, sampled(beds, x, y)));
    const high = (x: number, y: number) => { const raw = highAt(x, y, farAt(x, y), isInside(x, y)); return raw > flat ? flat + (raw - flat) * evenAt(x, y) : raw; };
    toys.lowest = -200;
    toys.blades = blades;
    const sheets = [[-45, -45, 2020, 1220, 12, 0], ...fine.map((rect) => [...rect, 5.4, 0.5] as const)].map(([left, top, wide, tall, step, lift]) => {
        const [fars, highs] = [new Field(left, top, wide, tall, step), new Field(left, top, wide, tall, step)];
        const { columns, rows } = highs;
        for (let at = 0; at < columns * rows; at++) {
            const [x, y] = [left + (at % columns) * step, top + Math.floor(at / columns) * step];
            const far = (fars.far[at] = farAt(x, y));
            highs.far[at] = far < -20 ? flat - 3 : high(x, y);
        }
        const up = (column: number, row: number) => highs.far[clamp(row, 0, rows - 1) * columns + clamp(column, 0, columns - 1)];
        toys.loose.weave(columns, rows, (column, row) => {
            const [x, y, far, z] = [left + column * step, top + row * step, fars.far[row * columns + column], up(column, row)];
            if (far < -20) return toys.loose.corner(x, y, z, 0, 0, 1);
            const [slantX, slantY] = [up(column - 1, row) - up(column + 1, row), up(column, row - 1) - up(column, row + 1)];
            const [kind, tone] = coatAt(x, y, far, z, Math.hypot(slantX, slantY) / (step * 2), isInside(x, y));
            const isRim = lift > 0 && (column === 0 || row === 0 || column === columns - 1 || row === rows - 1);
            toys.loose.wear({ kind, colour: "#ffffff" });
            toys.loose.dye(tone);
            toys.loose.corner(x, y, z + (isRim ? -3 : lift), slantX, slantY, step * 2);
        });
        return { highs, right: left + wide, bottom: top + tall };
    }).reverse();
    toys.rises.push((x, y) => sampled((sheets.find(({ highs, right, bottom }) => x > highs.left && x < right && y > highs.top && y < bottom) ?? sheets[sheets.length - 1]).highs, x, y));
    const isFree = (x: number, y: number, wide: number, tall: number) => {
        const z = toys.heightAt(x, y);
        return farAt(x, y) > wide * 0.6 + 14 && farAt(x, y - 0.75 * (z + tall * 0.55)) > wide + 4 && farAt(x, y - 0.75 * (z + tall)) > wide * 0.5 + 4;
    };
    return { toys, lane, farAt, isInside, isFree };
};

export const outside = ({ toys, lane }: Ground, place: number, gap: number, put: (x: number, y: number, turn: number, at: number) => void, { out = 17, more = 34, breaks = 0.24 }): void => {
    const { from, to, side } = lane.bends[place];
    walk(alongside(lane, from - more, to + more, -side * (half + out)), gap, (x, y, turn, at) => {
        if (luck(place + 3, Math.floor(at / 5)) > breaks) put(x, y + 9 * Math.max(0, -side * Math.cos(turn)), turn, at);
    });
    toys.top = Math.max(toys.top, 60);
};
export const wood = ({ toys, isFree }: Ground, seed: number, [gap, wide, tall]: readonly [number, number, number], isWood: (x: number, y: number) => boolean, put: (x: number, y: number, at: number, share: number) => void): void => {
    const random = seeded(seed);
    let at = 0;
    for (let y = 0; y < 1150; y += gap * 0.72) for (let x = -20 + (at % 2) * gap * 0.5; x < 1950; x += gap) {
        const [atX, atY, share] = [x + between(random, -0.36, 0.36) * gap, y + between(random, -0.3, 0.3) * gap, random()];
        if (isWood(atX, atY) && isFree(atX, atY, wide, tall)) put(atX, atY, at++, share);
    }
    toys.top = Math.max(toys.top, 130);
};
export const inAny = (x: number, y: number, zones: readonly (readonly [left: number, top: number, right: number, bottom: number])[]): boolean => zones.some(([left, top, right, bottom]) => x > left && x < right && y > top && y < bottom);
export const flagAt = (toys: Diorama, [x, y, z]: Flag): void => { toys.loose.post({ kind: "painted", colour: "#efe6d2" }, x, y, z - 46, 1.3, 47, 0.8); toys.loose.ball(brass, x, y, z + 2, 2.2); };
export type Flag = readonly [x: number, y: number, z: number, colour: string];
export const circled = (now: number, takes: number, wide: number, high: number): readonly [x: number, y: number, heading: number, step: number] => {
    const turn = now / takes;
    const heading = Math.atan2(Math.cos(turn) * high, -Math.sin(turn) * wide);
    return [Math.cos(turn) * wide, Math.sin(turn) * high, heading, (Math.round((heading / Math.PI) * 8) + 16) % 16];
};
export const headings = Array.from({ length: 16 }, (_, step) => step);
export const banner = (context: Paint, now: number, flags: readonly Flag[]): void => { for (const [at, [x, y, z, colour]] of flags.entries()) flagToy(context, colour, x + 1, y - 0.75 * z + 7, now, { wide: 27, high: 14, drop: 6, seed: at * 0.7 }); };

export const ledge = (share: number, count: number): number => (Math.floor(share * count) + smooth(0.5, 1, (share * count) % 1)) / count;
export const drawLook = (context: Paint, game: string, id: string, look: Look, lane: () => Lane, now: number): boolean => {
    if (!drawToyLayer(context, game, id, (toys) => {
        const own = lane();
        const ground = layLand(toys, own, look);
        layRoad(toys, own, look);
        look.dress(ground);
        const lit: Flat[] = [];
        for (const side of [-1, 1]) walk(alongside(own, 0, own.lap, side * (half + 62), 12), 540, (x, y) => { if (ground.isFree(x, y, 8, 60) && x > 30 && x < 1890 && y > 90 && y < 1010) lit.push([x, y]); });
        lanterns(toys, lit);
    }, look.mood)) return false;
    inWeather(look.mood ?? {}, () => look.life(context, now));
    return true;
};

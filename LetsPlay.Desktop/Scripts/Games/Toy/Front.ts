import type { Random } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { between, pick, seeded } from "../Random.ts";
import { shade } from "../Scenery.ts";
import { boardHeight, boardWidth } from "../Theme.ts";
import type { Diorama, Rect, Stand, View } from "./Diorama.ts";
import { bulge, bump } from "./Diorama.ts";
import { focus, landDeep, without } from "./Focus.ts";
import { blend, colourOf, froth, smooth } from "./Isle.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { lumps, moved, placed, sized, spun } from "./Mould.ts";
import type { Fence } from "./Outdoors.ts";
import { fenced, strung } from "./Outdoors.ts";
import type { Mood } from "./Stage.ts";
import type { Box, Build, Wanted } from "./Toys.ts";
import { drawToy, drawToyLayer, inWeather } from "./Toys.ts";
import type { Weather } from "./Weather.ts";
import { clearAt } from "./Weather.ts";

type Paint = CanvasRenderingContext2D;

export interface Sky {
    bands: readonly string[];
    haze: string;
    reach: number;
    cloud?: string;
    sun?: readonly [tone: string, halo: string, strength: number];
    stars?: number;
    mood: Partial<Mood>;
}
export const skies = {
    day: { bands: ["#58aee8", "#8accf0", "#c4e6f1", "#fbeed6"], haze: "#d3e8e8", reach: 9000, cloud: "#ffffff", sun: ["#fff0b8", "#fff2c4", 0.96], mood: { lamp: [-0.52, 0.36, 0.78], front: 1.2, exposure: 1.14 } },
    evening: { bands: ["#5a6fbd", "#a98fc9", "#f3a98f", "#ffd993"], haze: "#dcc39c", reach: 16000, cloud: "#ffc9b4", sun: ["#ffc06a", "#ffe6b0", 0.8], mood: { lamp: [-0.72, 0.42, 0.55], tint: [1.16, 0.95, 0.76], dome: [0.4, 0.4, 0.54], front: 1.4, exposure: 1.1 } },
    night: { bands: ["#152250", "#24407f", "#3d659f", "#6d93bd"], haze: "#9dbbdd", reach: 8000, cloud: "#5b7db4", sun: ["#f3ecd4", "#8fb0e6", 0.5], stars: 110, mood: { lamp: [-0.5, 0.4, 0.77], tint: [0.4, 0.55, 0.9], front: 1.6, contrast: 1.1, richness: 1.12 } },
    sea: { bands: ["#7fdbe4", "#46b3d0", "#2483b3", "#1a6596"], haze: "#2681ae", reach: 2600, mood: { lamp: [-0.3, 0.34, 0.89], tint: [0.72, 1, 1.08], dome: [0.46, 0.5, 0.56], front: 1.2, exposure: 1.1 } },
    room: { bands: ["#e8cfa8", "#e8cfa8"], haze: "#f1dcc0", reach: 30000, mood: { lamp: [-0.46, 0.56, 0.69], tint: [1.06, 1, 0.92], front: 1.6, exposure: 1.08 } },
} satisfies Record<string, Sky>;
const heavens: { [weather in Weather]: Sky } = {
    evening: skies.evening,
    night: { ...skies.night, stars: 70 },
    rain: { bands: ["#8799ab", "#a3b1bd", "#bcc7ce", "#cdd4d6"], haze: "#aab7c0", reach: 5200, cloud: "#a4b0ba", mood: {} },
    fog: { bands: ["#aebbc5", "#bcc8d0", "#c8d2d7", "#ced7da"], haze: "#c4ced4", reach: 3600, mood: {} },
};

interface Setting {
    foot: number;
    horizon: number;
    sky: keyof typeof skies | Sky;
    sun?: readonly [px: number, row: number, reach?: number];
    deep?: number;
    tall?: number;
    seed?: number;
    mood?: Partial<Mood>;
}

const far = 2600;
const sheetEnd = 1140;
const skyUnder = 12;
export const toned = (one: string, other: string, share: number): string => `rgb(${blend(colourOf(one), colourOf(other), share).map((part) => Math.round(part * 255)).join(", ")})`;

export const splined = (spots: readonly Vec[], steps: number): Vec[] =>
    Array.from({ length: (spots.length - 1) * steps + 1 }, (_, step) => {
        const part = Math.min(spots.length - 2, Math.floor(step / steps));
        const share = step / steps - part;
        const [before, from, to, after] = [spots[Math.max(0, part - 1)], spots[part], spots[part + 1], spots[Math.min(spots.length - 1, part + 2)]];
        const [x, y, z] = [0, 1, 2].map((axis) => from[axis] + 0.5 * share * (to[axis] - before[axis] + share * (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis] + share * (3 * (from[axis] - to[axis]) + after[axis] - before[axis]))));
        return [x, y, z];
    });

export const cloudOf = (variant: number, tone: string): Build => (toys) => toys.facing(0, 0, 40, () => {
    const random = seeded(variant * 31 + 7);
    const long = [92, 128, 70, 108][variant % 4];
    const count = [7, 10, 5, 8][variant % 4];
    for (let puff = 0; puff < count; puff++) {
        const share = (puff + 0.5) / count;
        const high = Math.sin(share * Math.PI) ** 0.8;
        const reach = 18 + 26 * high + random() * 8;
        toys.loose.blob({ kind: "cotton", colour: tone }, (share - 0.5) * 2 * long, -reach * 0.42 - high * 16 * random(), random() * 14, reach * 1.12, reach * 0.86, reach * 0.7, 0.14, puff + variant * 11, 2.6, 40);
    }
    toys.loose.blob({ kind: "cotton", colour: tone }, 0, -6, 4, long * 0.92, 17, 24, 0.12, variant + 40, 2.2, 48);
});
const cloudBox = [380, 200, 30, 10] as const;

export interface Spot {
    x: number;
    y: number;
    z: number;
    grown: number;
}
type Shape = (variant: number) => Mould;

export class Place {
    readonly toys: Diorama;
    readonly front: Front;
    readonly random: Random;

    constructor(toys: Diorama, front: Front) {
        toys.squash = 1;
        [this.toys, this.front, this.random] = [toys, front, seeded(front.seed)];
    }

    on(px: number, row: number, away: number): Spot {
        const { eye, high } = this.front;
        const grown = (far + away) / far;
        return { x: 960 + (px - 960) * grown, y: -away, z: high - (row - eye) * grown, grown };
    }

    at(px: number, row: number): Spot {
        const isUnder = (away: number) => {
            const { x, y, z } = this.on(px, row, away);
            return z <= this.toys.heightAt(x, y);
        };
        let [near, away] = [-this.front.near, -this.front.near];
        while (away < this.front.deep + 1500 && !isUnder(away)) [near, away] = [away, (away + far) * 1.03 - far];
        for (let half = 0; half < 11; half++) {
            const middle = (near + away) / 2;
            if (isUnder(middle)) away = middle;
            else near = middle;
        }
        return this.on(px, row, away);
    }

    tone(colour: string, away: number): string {
        const { haze, reach } = this.front.air;
        return away > 0 ? toned(colour, haze, 1 - Math.exp(-away / reach)) : colour;
    }

    put(mould: Mould, px: number, row: number, { size = 1, tint = "#ffffff", other = tint, z = 0, ...rest }: Stand = {}, spot = this.at(px, row)): Spot {
        this.toys.put(mould, spot.x, spot.y, { size: size * spot.grown, tint: this.tone(tint, -spot.y), other: this.tone(other, -spot.y), z: spot.z + z * spot.grown, ...rest });
        return spot;
    }

    strew(shapes: readonly Shape[], count: number, [left, top, right, bottom]: Rect, { size: [least, most], tints, others, apart = 26, turn = 6.28, clumps = 1, z = 0, skip }: { size: Flat; tints?: readonly string[]; others?: readonly string[]; apart?: number; turn?: number; clumps?: number; z?: number; skip?: (px: number, row: number) => boolean }): void {
        const { random } = this;
        const near = this.at((left + right) / 2, bottom).grown;
        const home = random() * 90;
        const stood: { px: number; row: number; look: number }[] = [];
        for (let tries = 0; tries < count * 14 && stood.length < count; tries++) {
            const [px, row] = [between(random, left, right), between(random, top, bottom)];
            if (lumps(px / 150, row / 46, home) + 0.5 < random() * clumps * 0.8 || skip?.(px, row)) continue;
            const closest = stood.reduce((best, other) => (Math.hypot(other.px - px, (other.row - row) * 3) < Math.hypot(best.px - px, (best.row - row) * 3) ? other : best), { px: 1e6, row: 0, look: -1 });
            if (Math.hypot(closest.px - px, (closest.row - row) * 3) < apart) continue;
            let look = Math.floor(random() * 60);
            if (look % 4 === closest.look % 4) look++;
            stood.push({ px, row, look });
            const spot = this.at(px, row);
            this.put(shapes[look % shapes.length](Math.floor(look / shapes.length) % 4), px, row, { size: (between(random, least, most) * near) / spot.grown, tint: tints && pick(random, tints), other: others && pick(random, others), turn: between(random, -turn / 2, turn / 2), leaning: between(random, -0.05, 0.05), z }, spot);
        }
    }

    #built(away: number): number {
        const { deep } = this.front;
        return away <= deep ? away : deep + 600 * (1 - Math.exp((deep - away) / 3000));
    }

    hill(colour: string, px: number, row: number, wide: number, away: number, kind: Skin["kind"] = "felt", uneven = 0.07): void {
        const { toys, front } = this;
        const at = this.#built(away);
        const top = this.on(px, row, at);
        const foot = Math.min(0, this.on(px, front.horizon, at).z) - 60;
        const [halfWide, halfDeep, high] = [(wide / 2) * top.grown, Math.min(Math.max(260, (wide / 5) * top.grown), front.deep + 640 - at), top.z - foot];
        const skin: Skin = { kind, colour: this.tone(colour, away) };
        const risen = bulge(top.x, top.y, halfWide, halfDeep, uneven);
        toys.rises.push((x, y) => foot + risen(x, y) * high);
        toys.swell(top.x, top.y, halfWide, halfDeep, Array.from({ length: 15 }, (_, ring) => [ring / 14, foot + bump(ring / 14) * high, skin] as const), uneven);
    }

    #hazed(tone: Vec, y: number): Vec {
        const { haze, reach } = this.front.air;
        return y < 0 ? blend(tone, colourOf(haze), 1 - Math.exp(y / reach)) : tone;
    }

    #sheet(skin: Skin, spots: readonly (readonly Vec[])[], toneOf: (spot: Vec) => Vec, further = 0): void {
        const { loose } = this.toys;
        const [columns, rows] = [spots[0].length, spots.length];
        loose.wear(skin);
        loose.weave(columns, rows, (column, row) => {
            const spot = spots[row][column];
            const [west, east, near, away] = [spots[row][Math.max(0, column - 1)], spots[row][Math.min(columns - 1, column + 1)], spots[Math.max(0, row - 1)][column], spots[Math.min(rows - 1, row + 1)][column]];
            const [ax, ay, az, bx, by, bz] = [east[0] - west[0], east[1] - west[1], east[2] - west[2], near[0] - away[0], near[1] - away[1], near[2] - away[2]];
            loose.dye(this.#hazed(toneOf(spot), spot[1] - further));
            loose.corner(...spot, ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
        });
    }

    range(crest: readonly Flat[], away: number, { colour, snow, line = 0.45, soft = 12, rough = 0.5, kind = "stone", glow, deep = 900 }: { colour: string; snow?: string; line?: number; soft?: number; rough?: number; kind?: Skin["kind"]; glow?: number; deep?: number }): void {
        const { toys } = this;
        const at = this.#built(away);
        const peaks = crest.map(([px, row]) => this.on(px, row, at));
        const { grown } = peaks[0];
        const [first, last] = [peaks[0].x, peaks[peaks.length - 1].x];
        const sharpAt = (x: number) => {
            const next = Math.max(1, peaks.findIndex((peak) => peak.x >= Math.min(x, last)));
            const [from, to] = [peaks[next - 1], peaks[next]];
            return from.z + (to.z - from.z) * clamp((x - from.x) / (to.x - from.x), 0, 1);
        };
        const crestAt = (x: number) => [-1, -0.5, 0, 0.5, 1].reduce((sum, side) => sum + sharpAt(x + side * soft * grown) / 5, 0);
        const heightOf = (x: number, share: number) => {
            const fold = rough * lumps(x / (49 * grown), share * 2.6, away * 0.01);
            return crestAt(x + fold * 75 * grown * share) * Math.max(0, (1 - share) ** 1.2 + fold * 1.3 * share * (1 - share));
        };
        toys.rises.push((x, y) => (x < first || x > last || y < -at || y > deep - at ? 0 : heightOf(x, (y + at) / deep)));
        const [columns, rows] = [151, 16];
        const [base, white] = [colourOf(colour), colourOf(snow ?? colour)];
        this.#sheet({ kind, colour, glow }, Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (_, column): Vec => {
            const [x, share] = [first + ((last - first) * column) / (columns - 1), 1 - row / (rows - 1)];
            return [x, deep * share - at, heightOf(x, share) - (row ? 0 : 40)];
        })), ([x, y, z]) => (snow ? blend(base, white, smooth(line - 0.08, line + 0.1, z / Math.max(1, crestAt(x)) + 0.5 * lumps(x / (26 * grown), y / 120, 3))) : base), away - at);
    }

    ground(skin: Skin | null, { edge, back, foam, lip = 16, rough = 1, toneAt }: { edge?: (px: number) => number; back?: (px: number) => number; foam?: string; lip?: number; rough?: number; toneAt?: (x: number, away: number) => string } = {}): void {
        const { toys, front } = this;
        const [columns, rows] = [toneAt ? 161 : 81, 40];
        const startOf = (px: number) => (edge ? front.reachOf(edge(px)) : far - front.near);
        const endOf = (px: number) => (back ? front.reachOf(back(px)) : front.deep + far);
        const rise = (x: number, y: number): number => {
            const reach = far - y;
            const px = 960 + ((x - 960) * far) / reach;
            const [inland, left] = [reach - startOf(px), endOf(px) - reach];
            if (inland <= 0 || (back && left <= 0)) return 0;
            const wave = 34 + 20 * Math.sin(x * 0.0029 + front.seed) + 14 * Math.sin(y * 0.0043 + x * 0.0016);
            const from = edge ? 0 : far - startOf(px);
            return (edge ? lip * (1 - Math.exp(-inland / 26)) : 0) * (back ? 1 - Math.exp(-left / 40) : 1) + rough * wave * smooth(from + 100, from + 1000, inland) * (back ? smooth(0, 500, left) : 1);
        };
        toys.rises.push(rise);
        if (!skin) return;
        const bank = edge ? 4 : 0;
        const spots = Array.from({ length: rows + 2 }, (_, row) => Array.from({ length: columns }, (_, column): Vec => {
            const px = 960 + (column / (columns - 1) - 0.5) * 2160;
            const [first, last] = [startOf(px), endOf(px)];
            const [from, to] = [(far * front.high) / first, (far * front.high) / last];
            const reach = row < bank ? first + [-24, 2, 14, 36][row] : (far * front.high) / (from + (to - from) * ((Math.min(row, rows - 1) - bank + 0.6) / (rows - 0.4 - bank)));
            const [x, y] = [960 + ((px - 960) * reach) / far, far - reach];
            return row > rows ? [x, y - 30, -300] : [x, y, edge && !row ? -20 : rise(x, y)];
        }));
        const base = colourOf(skin.colour);
        this.#sheet(skin, spots, ([x, y]) => (toneAt ? colourOf(toneAt(x, -y)) : base));
        if (foam && edge) froth(toys.loose, Array.from({ length: 109 }, (_, step): Flat => {
            const px = -120 + step * 20;
            const { x, y } = this.on(px, 0, front.reachOf(edge(px)) - far - 6);
            return [x, y];
        }), 1, 7, (share) => 11 + 7 * lumps(share * 40, 1, 2), false, this.tone(foam, 1200));
    }

    tiles(skin: Skin, tones: readonly string[], [left, top, right, bottom]: Rect, [wide, deep]: Flat, { high = 4, shift = 0.5 }: { high?: number; shift?: number } = {}): void {
        const { toys, random, front } = this;
        const [near, back] = [front.reachOf(bottom) - far, front.reachOf(top) - far];
        for (let line = 0; line < (back - near) / deep; line++) {
            const away = near + (line + 0.5) * deep;
            const [from, to] = [this.on(left, 0, away).x, this.on(right, 0, away).x];
            for (let place = Math.floor(from / wide); place <= to / wide; place++) {
                const x = (place + 0.5 + (line % 2) * shift) * wide;
                toys.loose.box({ ...skin, colour: this.tone(pick(random, tones), away) }, x, -away, toys.heightAt(x, -away) - 10, wide - 5, deep - 5, 10 + high + random() * 1.4, 3);
            }
        }
    }

    strip(skin: Skin, spots: readonly (readonly [px: number, row: number, wide: number])[], high = 3): void {
        const { toys } = this;
        const along = splined(spots.map(([px, row, wide]): Vec => {
            const { x, y, grown } = this.at(px, row);
            return [x, y, (wide / 2) * grown];
        }), 8);
        const profile = [[-1, -5], [-0.92, 0.7], [-0.4, 1], [0.4, 1], [0.92, 0.7], [1, -5]] as const;
        const base = colourOf(skin.colour);
        toys.loose.wear(skin);
        toys.loose.weave(profile.length, along.length, (side, step) => {
            const [[x, y, half], from, to] = [along[step], along[Math.max(0, step - 1)], along[Math.min(along.length - 1, step + 1)]];
            const [wayX, wayY] = [to[0] - from[0], to[1] - from[1]];
            const long = Math.hypot(wayX, wayY) || 1;
            const [out, up] = profile[side];
            const [atX, atY] = [x - (wayY / long) * out * half, y + (wayX / long) * out * half];
            toys.loose.dye(this.#hazed(base, y));
            toys.loose.corner(atX, atY, toys.heightAt(atX, atY) + up * high, -(wayY / long) * out * 0.3, Math.max(0, (wayX / long) * out * 0.3), 1);
        });
    }

    fence(kind: Fence, spots: readonly Flat[], { size = 1, tint = "#ffffff" }: { size?: number; tint?: string }): void {
        const at = spots.map(([px, row]) => this.at(px, row));
        fenced(this.toys, kind, at.map(({ x, y }): Flat => [x, y]), { size: size * at[0].grown, tint: this.tone(tint, -at[0].y) });
    }

    strung(what: "pennants" | "bulbs" | "lanterns", spots: readonly Flat[], away: number, { sag = 26, size = 1, seed = 1, ...rest }: Parameters<typeof strung>[4] = {}): void {
        const at = spots.map(([px, row]) => this.on(px, row, away));
        for (let part = 1; part < at.length; part++) {
            const [from, to] = [at[part - 1], at[part]];
            strung(this.toys, [from.x, from.y, from.z], [to.x, to.y, to.z], what, { sag: sag * from.grown, size: size * from.grown, seed: seed + part, ...rest });
        }
    }

    water(tones: readonly string[], to: number, { kind = "sea", end = sheetEnd, mirror = [] }: { kind?: "water" | "sea"; end?: number; mirror?: readonly (readonly [px: number, half: number, long: number, colour: string, share: number])[] } = {}): void {
        const { front } = this;
        const { loose } = this.toys;
        const shades = tones.map(colourOf);
        const [columns, rows] = [161, 61];
        loose.wear({ kind, colour: "#ffffff" });
        loose.weave(columns, rows, (column, line) => {
            const [px, share] = [960 + (column / (columns - 1) - 0.5) * 2160, line / (rows - 1)];
            const row = to + (end - to) * share ** 1.3;
            const at = Math.min(shades.length - 1.001, share ** 0.8 * (shades.length - 1));
            let tone = blend(shades[Math.floor(at)], shades[Math.floor(at) + 1], at % 1);
            for (const [middle, half, long, colour, strength] of mirror) tone = blend(tone, colourOf(colour), strength * Math.exp(-(((px - middle) / half) ** 4)) * (1 - smooth(0, long, row - to)));
            const { x, y } = this.on(px, row, front.reachOf(row) - far);
            loose.dye(tone);
            loose.corner(x, y, 0, 0, 0, 1);
        });
    }

    flat(shape: () => void, away = 0): void {
        const { eye, high } = this.front;
        const grown = (far + away) / far;
        this.toys.loose.within(placed(moved(960 - 960 * grown, -away, high + eye * grown), sized(grown), spun(-Math.PI / 2, 0)), shape);
    }
}

export class Front {
    readonly foot: number;
    readonly horizon: number;
    readonly deep: number;
    readonly eye: number;
    readonly high: number;
    readonly near: number;
    readonly seed: number;
    readonly mood: Partial<Mood>;
    readonly view: View;
    readonly #air: Sky;
    readonly #sun?: Setting["sun"];

    constructor({ foot, horizon, sky, sun, deep = 3000, tall = 900, seed = 7, mood }: Setting) {
        const share = (far + deep) / far;
        const eye = (horizon * share - foot) / (share - 1);
        const high = foot - eye;
        const near = far - (far * high) / (sheetEnd - eye);
        const [first, last] = [600, 16000];
        const [a, b] = [(last + first) / (last - first), (-2 * last * first) / (last - first)];
        const up = 1 - eye / 540;
        const wide = 1010 * share;
        [this.foot, this.horizon, this.deep, this.eye, this.high, this.near, this.seed, this.#sun] = [foot, horizon, deep, eye, high, near, seed, sun];
        this.#air = typeof sky === "string" ? skies[sky] : sky;
        this.mood = { pool: [960, -700, 3400, 0.3], ...this.#air.mood, ...mood };
        this.view = { view: { matrix: [far / 960, 0, 0, -far, 0, -up, far / 540, far * up - (high * far) / 540, 0, -a, 0, a * far + b, 0, -1, 0, far], eye: [960, far, high, 1] }, low: [960 - wide, -deep - 700, -70], high: [960 + wide, near, tall], foot, horizon };
    }

    get air(): Sky {
        return focus.weather ? heavens[focus.weather] : this.#air;
    }

    reachOf(row: number): number {
        return (far * this.high) / (row - this.eye);
    }

    seen(px: number, row: number, size: number, [x, y, z]: Vec, ground = 0): Flat {
        const high = this.high - ground;
        const grown = high / (row - this.eye);
        const [own, share] = [size * grown, far / (far * grown - y * size * grown)];
        return [960 + ((px - 960) * grown + x * own) * share, this.eye + (high - z * own) * share];
    }

    cast(context: Paint, px: number, row: number, wide: number, tall: number, { up = 0, ground = 0, strength = 0.34 }: { up?: number; ground?: number; strength?: number } = {}): void {
        const [x, y, z] = this.mood.lamp!;
        const tip = (this.high - ground) / far;
        const [aside, away] = [-x / z, (y / z) * tip];
        const near = 1 / (1 + up / wide);
        for (const share of [0.45, 1]) {
            const middle = up + (tall * share) / 2;
            shade(context, px + aside * middle, row - away * middle, (aside * tall * share + wide) * 0.42, Math.max(3, wide * tip * 0.62), -Math.atan2(away, aside), strength * near * 0.7);
        }
        shade(context, px + aside * up, row - away * up, wide * 0.42, Math.max(3, wide * tip * 0.5), 0, strength * near * near);
    }

    layer(context: Paint, role: string, key: string, lay: (place: Place) => void, part?: Rect, isSkied = false): boolean {
        return drawToyLayer(context, role, key, (toys) => {
            const place = new Place(toys, this);
            lay(place);
            if (!isSkied) return;
            const { x, y, z, grown } = place.on(0, 0, this.deep + 700);
            toys.loose.within(placed(moved(x, y, z), sized(grown), spun(-Math.PI / 2, 0)), () => this.#heaven(toys, true));
        }, this.mood, part ? this.#cropped(part) : this.view);
    }

    #cropped(part: Rect): View {
        const [left, top, right, bottom] = part;
        const { view: { matrix, eye }, low, high } = this.view;
        const [across, down, deepest] = [boardWidth / (right - left), boardHeight / (bottom - top), far - low[1]];
        const [aside, up] = [across - 1 - (2 * left) / (right - left), 1 - down + (2 * top) / (bottom - top)];
        const row = (at: number, scale = 1, shift = 0) => [0, 1, 2, 3].map((column) => scale * matrix[at * 4 + column] + shift * matrix[12 + column]);
        const edge = (px: number) => 960 + ((px - 960) * deepest) / far;
        return { view: { matrix: [...row(0, across, aside), ...row(1, down, up), ...row(2), ...row(3)], eye }, low: [edge(left - 40), low[1], low[2]], high: [edge(right + 40), far - this.reachOf(bottom + 30), high[2]], foot: this.foot, part, horizon: this.horizon };
    }

    #heaven({ loose }: Diorama, isBehind: boolean): void {
        const { air, horizon, seed } = this;
        const sun = air.sun && this.#sun;
        const shades = air.bands.map(colourOf);
        const [tone, halo, strength] = air.sun ?? ["#ffffff", "#ffffff", 0];
        const reach = sun?.[2] ?? 58;
        const [columns, rows] = [65, 37];
        loose.wear({ kind: "sky", colour: "#ffffff", glow: isBehind ? 0.3 : 0 });
        loose.weave(columns, rows, (column, line) => {
            const [px, row] = [(column / (columns - 1)) * 2080 - 80, (line / (rows - 1)) * 1240 - 80];
            const at = clamp((row / horizon) * (shades.length - 1), 0, shades.length - 1.001);
            const band = blend(shades[Math.floor(at)], shades[Math.floor(at) + 1], at % 1);
            loose.dye(sun ? blend(band, colourOf(halo), strength * Math.exp(-Math.hypot(px - sun[0], row - sun[1]) / ((190 * reach) / 58))) : band);
            loose.corner(px, row, 0, 0, isBehind ? 0.954 : 0, isBehind ? 0.3 : 1);
        });
        const random = seeded(seed + 50);
        for (let star = 0; star < (air.stars ?? 0); star++) {
            const [px, row, wide] = [random() * boardWidth, 70 + random() ** 1.3 * (horizon - Math.min(190, horizon / 2)), between(random, 1.4, 3.6)];
            if (!sun || Math.hypot(px - sun[0], row - sun[1]) > reach + 42) loose.ball({ kind: "sky", colour: star % 5 ? "#fff6dc" : "#bcd4ff", glow: 0.5 }, px, row, 0.2, wide, wide, 0.4);
        }
        if (sun) loose.within(moved(sun[0], sun[1]), () => {
            loose.ball({ kind: "sky", colour: tone, glow: isBehind ? 0.3 : 0.12 }, 0, 0, 0, reach, reach, 9);
            if (air.stars) for (const [x, y, wide] of [[-18, -14, 13], [20, 8, 9], [-6, 24, 10], [22, -24, 6]]) loose.ball({ kind: "sky", colour: isBehind ? toned(tone, "#5a4a44", 0.2) : "#d8cfb4", glow: isBehind ? 0.3 : 0.1 }, (x * reach) / 58, (y * reach) / 58, 8.6 - (x * x + y * y) * 0.0014, (wide * reach) / 58, (wide * reach) / 58, 1);
        });
    }

    sky(context: Paint, role: string, now: number, clouds = 4): boolean {
        if (this.#air.stars) without("evening", "night");
        const { air, horizon } = this;
        context.fillStyle = air.bands.at(-1)!;
        context.fillRect(0, horizon, boardWidth, boardHeight - horizon);
        const isDrawn = drawToyLayer(context, `${role} sky`, `${air.haze} ${horizon} ${this.#sun}`, (toys) => this.#heaven(toys, false), { pool: [900, 420, 1700, 0.16] }, { part: [0, 0, boardWidth, Math.min(boardHeight, horizon + skyUnder)] });
        if (isDrawn) this.clouds(context, now, clouds);
        return isDrawn;
    }

    hazed(context: Paint, row: number, draw: () => void): void {
        const [before, away] = [context.globalAlpha, Math.max(0, this.reachOf(row) - far)];
        const clear = clearAt(away / landDeep);
        context.globalAlpha = before * clear * (clear + (1 - clear) * Math.exp(-away / this.air.reach));
        inWeather(this.mood, draw, true);
        context.globalAlpha = before;
    }

    clouds(context: Paint, now: number, count = 4): void {
        const { air: { cloud: tone }, horizon, seed } = this;
        if (!tone) return;
        const random = seeded(seed + 100);
        for (let cloud = 0; cloud < count; cloud++) {
            const [home, row, size] = [(cloud + random() * 0.8) * (2500 / count), between(random, 0.17, 0.62) * horizon, between(random, 0.6, 1.25)];
            drawToy(context, `cloud ${tone} ${cloud % 4}`, ((home + now * 0.009 * size) % 2400) - 240, row, cloudBox, cloudOf(cloud % 4, tone), { size, finer: 0.3, floats: true });
        }
    }
}

export const standing = (build: Build, tip = 0.1): Build => (toys) => {
    const before = toys.squash;
    toys.squash = 1;
    toys.facing(0, 0, 0, () => toys.loose.within(spun(Math.PI / 2 - tip, 0), () => build(toys)));
    toys.squash = before;
};

export const flatToy = (key: string, box: Box, shape: (mould: Mould) => void): Wanted => ({ key, box, floats: true, build: (toys) => toys.facing(0, 0, 0, () => shape(toys.loose)) });
export const showToy = (context: Paint, { key, box, build }: Wanted, x: number, y: number, { turn = 0, size = 1, others }: { turn?: number; size?: number; others?: () => readonly Wanted[] } = {}): boolean => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    const isDrawn = drawToy(context, key, 0, 0, box, build, { floats: true, steady: true, size, others });
    context.restore();
    return isDrawn;
};
const waves = 12;
export const flagToy = (context: Paint, colour: string, x: number, y: number, now: number, { wide = 56, high = 28, drop = 14, tip = 0.14, way = 1, size = 1, seed = 0 }: { wide?: number; high?: number; drop?: number; tip?: number; way?: 1 | -1; size?: number; seed?: number } = {}): boolean => {
    const waved = (wave: number): Wanted => flatToy(`flag ${colour} ${wide} ${high} ${drop} ${tip} ${way} ${wave}`, [wide + 10, high + drop + 12, Math.ceil(high / 2) - (high + drop) / 2 - 1, (way * wide) / 2], (mould) => mould.sheet({ kind: "cloth", colour }, Math.ceil(wide / 3.4), 7, (share, down) => {
        const across = way > 0 ? share : 1 - share;
        const beat = Math.sin((wave / waves) * Math.PI * 2 - (across * wide) / 10.4) * across;
        return [way * across * wide, across * across * drop + (down - 0.5) * high * (1 - across * (1 - tip)) + beat * (3 + wide * 0.06), beat * 10];
    }));
    return showToy(context, waved(Math.floor(now / 90 + seed * 5) % waves), x, y, { size, others: () => Array.from({ length: waves }, (_, wave) => waved(wave)) });
};

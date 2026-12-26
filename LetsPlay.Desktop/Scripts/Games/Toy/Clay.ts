import { clamp } from "../Geometry.ts";
import { blend, colourOf } from "./Isle.ts";
import type { Frame, Mould, Skin, Vec } from "./Mould.ts";
import { moved, placed, spun, still } from "./Mould.ts";

export interface Lump {
    low: Vec;
    high: Vec;
    soft: number;
    cuts?: boolean;
    far: (x: number, y: number, z: number) => number;
}
type Tone = (x: number, y: number, z: number) => Vec;
export interface Coat {
    skin: Skin;
    lumps: readonly Lump[];
    grown?: number;
    tone?: Tone;
}

export const egg = (x: number, y: number, z: number, wide: number, deep = wide, high = wide, soft = 3, turned: Frame = still): Lump => {
    const [a, b, c, , d, e, f, , g, h, i] = turned;
    const reach = (p: number, q: number, r: number) => Math.hypot(p * wide, q * deep, r * high);
    const [farX, farY, farZ] = [reach(a, b, c), reach(d, e, f), reach(g, h, i)];
    const [thinX, thinY, thinZ] = [1 / wide, 1 / deep, 1 / high];
    const least = -Math.min(wide, deep, high);
    return {
        low: [x - farX, y - farY, z - farZ],
        high: [x + farX, y + farY, z + farZ],
        soft,
        far: (atX, atY, atZ) => {
            const p = atX - x;
            const q = atY - y;
            const r = atZ - z;
            const u = (a * p + d * q + g * r) * thinX;
            const v = (b * p + e * q + h * r) * thinY;
            const w = (c * p + f * q + i * r) * thinZ;
            const out = u * u + v * v + w * w;
            if (out < 0.0004) return least;
            const steep = u * u * thinX * thinX + v * v * thinY * thinY + w * w * thinZ * thinZ;
            return (out - Math.sqrt(out)) / Math.sqrt(steep);
        },
    };
};

export const bone = ([fromX, fromY, fromZ]: Vec, [toX, toY, toZ]: Vec, reach: number, end = reach, soft = 3): Lump => {
    const wayX = toX - fromX;
    const wayY = toY - fromY;
    const wayZ = toZ - fromZ;
    const long = 1 / (wayX * wayX + wayY * wayY + wayZ * wayZ || 1);
    return {
        low: [Math.min(fromX - reach, toX - end), Math.min(fromY - reach, toY - end), Math.min(fromZ - reach, toZ - end)],
        high: [Math.max(fromX + reach, toX + end), Math.max(fromY + reach, toY + end), Math.max(fromZ + reach, toZ + end)],
        soft,
        far: (x, y, z) => {
            const p = x - fromX;
            const q = y - fromY;
            const r = z - fromZ;
            const on = (p * wayX + q * wayY + r * wayZ) * long;
            const share = on < 0 ? 0 : on > 1 ? 1 : on;
            const u = p - wayX * share;
            const v = q - wayY * share;
            const w = r - wayZ * share;
            return Math.sqrt(u * u + v * v + w * w) - reach - (end - reach) * share;
        },
    };
};
export const limb = (spots: readonly Vec[], reach: number, end = reach, soft = 3): Lump[] => {
    const at = (place: number) => reach + ((end - reach) * place) / (spots.length - 1);
    return spots.slice(1).map((spot, place) => bone(spots[place], spot, at(place), at(place + 1), soft));
};

export const block = (x: number, y: number, z: number, wide: number, deep: number, high: number, round: number, soft = 3): Lump => {
    const halfX = wide / 2 - round;
    const halfY = deep / 2 - round;
    const halfZ = high / 2 - round;
    return {
        low: [x - wide / 2, y - deep / 2, z - high / 2],
        high: [x + wide / 2, y + deep / 2, z + high / 2],
        soft,
        far: (atX, atY, atZ) => {
            const p = Math.abs(atX - x) - halfX;
            const q = Math.abs(atY - y) - halfY;
            const r = Math.abs(atZ - z) - halfZ;
            const u = p > 0 ? p : 0;
            const v = q > 0 ? q : 0;
            const w = r > 0 ? r : 0;
            const deepest = p > q ? (p > r ? p : r) : q > r ? q : r;
            return Math.sqrt(u * u + v * v + w * w) + (deepest < 0 ? deepest : 0) - round;
        },
    };
};

export const where = (far: Lump["far"]): Lump => ({ low: [0, 0, 0], high: [0, 0, 0], soft: 0, far });
export const below = (height: number): Lump => where((_, __, z) => z - height);
export const above = (height: number): Lump => where((_, __, z) => height - z);
export const behind = (place: number): Lump => where((x) => x - place);
export const cut = (lump: Lump): Lump => ({ ...lump, cuts: true });
export const sides = [-1, 1] as const;
export const both = (shape: (side: 1 | -1) => readonly Lump[]): Lump[] => sides.flatMap(shape);

export const mixed = (one: string, other: string, share: number): string => `#${blend(colourOf(one), colourOf(other), share).map((part) => Math.round(part * 255).toString(16).padStart(2, "0")).join("")}`;
export const clay = (colour: string): Skin => ({ kind: "clay", colour });
export const gloss = (colour: string): Skin => ({ kind: "enamel", colour });
export const pupil = gloss("#2b2328");
export const eye = (mould: Mould, x: number, y: number, z: number, reach: number, turn: number, skin = pupil): void =>
    mould.within(placed(moved(x, y, z), spun(turn)), () => {
        mould.blob(skin, 0, 0, 0, reach * 0.62, reach, reach * 1.12, 0, 0, 1, 12);
        mould.blob(gloss("#fff3de"), reach * 0.42, 0, reach * 0.5, reach * 0.3, reach * 0.34, reach * 0.34, 0, 0, 1, 7);
    });
export const eyes = (mould: Mould, [x, y, z]: Vec, [wide, deep, high]: Vec, apart: number, up: number, reach: number, facing = 0): void => {
    for (const side of sides) {
        const turn = facing + side * apart;
        eye(mould, x + Math.cos(turn) * Math.cos(up) * wide, y + Math.sin(turn) * Math.cos(up) * deep, z + Math.sin(up) * high, reach, turn);
    }
};

interface Grid {
    low: Vec;
    counts: Vec;
    cell: number;
}

const fieldOf = ({ low, counts: [columns, rows, floors], cell }: Grid, lumps: readonly Lump[]): Float32Array => {
    const field = new Float32Array(columns * rows * floors).fill(99);
    for (const { low: from, high: to, soft, cuts, far } of lumps) {
        const near = soft + cell * 2;
        const first = (axis: 0 | 1 | 2) => Math.max(0, Math.floor((from[axis] - near - low[axis]) / cell));
        const last = (axis: 0 | 1 | 2, count: number) => Math.min(count - 1, Math.ceil((to[axis] + near - low[axis]) / cell));
        const [left, right, back, front, foot, top] = [first(0), last(0, columns), first(1), last(1, rows), first(2), last(2, floors)];
        for (let floor = foot; floor <= top; floor++)
            for (let row = back; row <= front; row++)
                for (let column = left, at = (floor * rows + row) * columns + left; column <= right; column++, at++) field[at] = melted(field[at], far(low[0] + column * cell, low[1] + row * cell, low[2] + floor * cell), soft, cuts);
    }
    return field;
};
const melted = (now: number, own: number, soft: number, cuts = false): number => {
    const other = cuts ? -own : own;
    const gap = soft - Math.abs(now - other);
    const bulge = gap > 0 ? (gap * gap * 0.25) / soft : 0;
    return cuts ? Math.max(now, other) + bulge : Math.min(now, other) - bulge;
};

interface Hide {
    corners: number[];
    faces: number[];
}
const edges = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7]);
const hideOf = ({ low, counts: [columns, rows, floors], cell }: Grid, field: Float32Array): Hide => {
    const storey = columns * rows;
    const ids = new Int32Array(field.length);
    const signs = new Float64Array(8);
    const [corners, faces]: [number[], number[]] = [[], []];
    for (let floor = 1; floor < floors - 2; floor++)
        for (let row = 1; row < rows - 2; row++)
            for (let column = 1, at = floor * storey + row * columns + 1; column < columns - 2; column++, at++) {
                if (field[at] > cell * 2.2 || field[at] < cell * -2.2) continue;
                let inside = 0;
                for (let corner = 0; corner < 8; corner++) {
                    signs[corner] = field[at + (corner & 1) + (corner & 2 ? columns : 0) + (corner & 4 ? storey : 0)];
                    if (signs[corner] < 0) inside++;
                }
                if (!inside || inside === 8) continue;
                let [x, y, z, crossed] = [0, 0, 0, 0];
                for (let edge = 0; edge < 24; edge += 2) {
                    const one = edges[edge];
                    const other = edges[edge + 1];
                    if (signs[one] < 0 === signs[other] < 0) continue;
                    const share = signs[one] / (signs[one] - signs[other]);
                    x += (one & 1) + ((other & 1) - (one & 1)) * share;
                    y += ((one >> 1) & 1) + (((other >> 1) & 1) - ((one >> 1) & 1)) * share;
                    z += (one >> 2) + ((other >> 2) - (one >> 2)) * share;
                    crossed++;
                }
                x /= crossed;
                y /= crossed;
                z /= crossed;
                let [off, outX, outY, outZ] = [0, 0, 0, 0];
                for (let corner = 0; corner < 8; corner++) {
                    const spot = at + (corner & 1) + (corner & 2 ? columns : 0) + (corner & 4 ? storey : 0);
                    const weight = (corner & 1 ? x : 1 - x) * (corner & 2 ? y : 1 - y) * (corner & 4 ? z : 1 - z);
                    off += field[spot] * weight;
                    outX += (field[spot + 1] - field[spot - 1]) * weight;
                    outY += (field[spot + columns] - field[spot - columns]) * weight;
                    outZ += (field[spot + storey] - field[spot - storey]) * weight;
                }
                const steep = Math.sqrt(outX * outX + outY * outY + outZ * outZ) || 1;
                const push = clamp((2 * off) / steep, -1, 1) / steep;
                corners.push(low[0] + (column + x - outX * push) * cell, low[1] + (row + y - outY * push) * cell, low[2] + (floor + z - outZ * push) * cell, outX / steep, outY / steep, outZ / steep);
                ids[at] = corners.length / 6 - 1;
                const isIn = signs[0] < 0;
                if (isIn !== signs[1] < 0) faces.push(ids[at], ids[at - columns], ids[at - columns - storey], ids[at], ids[at - columns - storey], ids[at - storey]);
                if (isIn !== signs[2] < 0) faces.push(ids[at], ids[at - 1], ids[at - 1 - storey], ids[at], ids[at - 1 - storey], ids[at - storey]);
                if (isIn !== signs[4] < 0) faces.push(ids[at], ids[at - 1], ids[at - 1 - columns], ids[at], ids[at - 1 - columns], ids[at - columns]);
            }
    return { corners, faces };
};

const laid = (mould: Mould, { corners }: Hide, faces: readonly number[], skin: Skin, tone?: Tone, grown = 0): void => {
    const ids = new Int32Array(corners.length / 6);
    mould.wear(skin);
    for (let at = 0; at < faces.length; at++) {
        const corner = faces[at];
        if (!ids[corner]) {
            const [x, y, z, outX, outY, outZ] = [corners[corner * 6], corners[corner * 6 + 1], corners[corner * 6 + 2], corners[corner * 6 + 3], corners[corner * 6 + 4], corners[corner * 6 + 5]];
            if (tone) mould.dye(tone(x, y, z));
            ids[corner] = mould.corner(x + outX * grown, y + outY * grown, z + outZ * grown, outX, outY, outZ) + 1;
        }
        if (at % 3 === 2) mould.face(ids[faces[at - 2]] - 1, ids[faces[at - 1]] - 1, ids[corner] - 1);
    }
};

const coated = (mould: Mould, hide: Hide, faces: readonly number[], { skin, lumps, grown = 0, tone }: Coat): number[] => {
    const { corners } = hide;
    const deep = (x: number, y: number, z: number) => lumps.reduce((now, { far, soft, cuts }) => melted(now, far(x, y, z), soft, cuts), 99);
    const depths = Float32Array.from({ length: corners.length / 6 }, (_, corner) => deep(corners[corner * 6], corners[corner * 6 + 1], corners[corner * 6 + 2]));
    const cuts = new Map<number, number>();
    const crossing = (one: number, other: number): number => {
        const key = Math.min(one, other) * depths.length + Math.max(one, other);
        const known = cuts.get(key);
        if (known !== undefined) return known;
        const spotAt = (share: number, part: number) => corners[one * 6 + part] + (corners[other * 6 + part] - corners[one * 6 + part]) * share;
        let [from, to, near, far] = [0, 1, depths[one], depths[other]];
        let share = near / (near - far);
        for (let step = 0; step < 3; step++) {
            const here = deep(spotAt(share, 0), spotAt(share, 1), spotAt(share, 2));
            if (here < 0 === near < 0) [from, near] = [share, here];
            else [to, far] = [share, here];
            share = from + (to - from) * (near / (near - far || 1));
        }
        corners.push(spotAt(share, 0), spotAt(share, 1), spotAt(share, 2), spotAt(share, 3), spotAt(share, 4), spotAt(share, 5));
        cuts.set(key, corners.length / 6 - 1);
        return corners.length / 6 - 1;
    };
    const [inner, outer, rim]: [number[], number[], number[]] = [[], [], []];
    for (let at = 0; at < faces.length; at += 3) {
        const three = [faces[at], faces[at + 1], faces[at + 2]];
        const isIn = three.map((corner) => depths[corner] < 0);
        const count = isIn.filter(Boolean).length;
        if (count === 0 || count === 3) (count ? inner : outer).push(...three);
        else {
            const lone = isIn.indexOf(count === 1);
            const [tip, second, third] = [three[lone], three[(lone + 1) % 3], three[(lone + 2) % 3]];
            const [one, other] = [crossing(tip, second), crossing(tip, third)];
            (count === 1 ? inner : outer).push(tip, one, other);
            (count === 1 ? outer : inner).push(one, second, third, one, third, other);
            rim.push(one, other);
        }
    }
    laid(mould, hide, inner, skin, tone, grown);
    if (grown) {
        const [tops, feet] = [new Map<number, number>(), new Map<number, number>()];
        for (const corner of cuts.values()) {
            const [x, y, z, upX, upY, upZ] = corners.slice(corner * 6, corner * 6 + 6);
            const step = grown * 0.3;
            let [outX, outY, outZ] = [deep(x + step, y, z) - deep(x - step, y, z), deep(x, y + step, z) - deep(x, y - step, z), deep(x, y, z + step) - deep(x, y, z - step)];
            const rising = outX * upX + outY * upY + outZ * upZ;
            [outX, outY, outZ] = [outX - upX * rising, outY - upY * rising, outZ - upZ * rising];
            const long = Math.hypot(outX, outY, outZ) || 1;
            [outX, outY, outZ] = [outX / long, outY / long, outZ / long];
            if (tone) mould.dye(tone(x, y, z));
            tops.set(corner, mould.corner(x + upX * grown, y + upY * grown, z + upZ * grown, outX * 0.7 + upX, outY * 0.7 + upY, outZ * 0.7 + upZ));
            feet.set(corner, mould.corner(x + outX * grown * 0.4 - upX * 0.2, y + outY * grown * 0.4 - upY * 0.2, z + outZ * grown * 0.4 - upZ * 0.2, outX + upX * 0.2, outY + upY * 0.2, outZ + upZ * 0.2));
        }
        for (let at = 0; at < rim.length; at += 2) {
            const [one, other, foot, last] = [tops.get(rim[at]) ?? 0, tops.get(rim[at + 1]) ?? 0, feet.get(rim[at]) ?? 0, feet.get(rim[at + 1]) ?? 0];
            mould.face(one, other, foot);
            mould.face(other, last, foot);
        }
    }
    return outer;
};

export const sculpt = (mould: Mould, skin: Skin, cell: number, lumps: readonly Lump[], coats: readonly Coat[] = [], tone?: Tone): void => {
    const solid = lumps.filter(({ cuts }) => !cuts);
    const least = (axis: 0 | 1 | 2) => Math.min(...solid.map(({ low }) => low[axis])) - cell * 3;
    const low: Vec = [least(0), least(1), least(2)];
    const count = (axis: 0 | 1 | 2) => Math.ceil((Math.max(...solid.map(({ high }) => high[axis])) + cell * 3 - low[axis]) / cell) + 1;
    const grid: Grid = { low, counts: [count(0), count(1), count(2)], cell };
    const hide = hideOf(grid, fieldOf(grid, lumps));
    laid(mould, hide, [...coats].reverse().reduce((faces, coat) => coated(mould, hide, faces, coat), hide.faces), skin, tone);
};

import type { Point } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import type { Board } from "../TreasureTrail/Map.ts";
import type { Diorama } from "./Diorama.ts";
import type { Flat, Kind, Mould, Vec } from "./Mould.ts";
import { eased, lumps, rgbaOf } from "./Mould.ts";
import { model, variants } from "./Models.ts";
import { Field } from "./Outlines.ts";

export const [left, top, wide, high, cell] = [-36, -36, 1992, 1188, 6];
export const seaLevel = -13;
const roadHalf = 22;
const lip = 10;

export const colourOf = (colour: string): Vec => {
    const [red, green, blue] = rgbaOf(colour);
    return [red, green, blue];
};
export const blend = (one: Vec, other: Vec, share: number): Vec => [one[0] + (other[0] - one[0]) * share, one[1] + (other[1] - one[1]) * share, one[2] + (other[2] - one[2]) * share];
export const smooth = (from: number, to: number, value: number): number => {
    const share = clamp((value - from) / (to - from), 0, 1);
    return share * share * (3 - 2 * share);
};
export const flat = ({ x, y }: Point): Flat => [x, y];
export const chance = (x: number, y: number, which: number): number => lumps(Math.round(x * 3), Math.round(y * 3), which) + 0.5;
export const pick = <Item>(list: readonly Item[], share: number): Item => list[Math.min(list.length - 1, Math.floor(clamp(share, 0, 1) * list.length))];
export const ladder = (steps: readonly (readonly [at: number, colour: Vec])[], value: number): Vec => {
    const next = steps.findIndex(([at]) => at > value);
    if (next === 0) return steps[0][1];
    if (next < 0) return steps[steps.length - 1][1];
    const [from, to] = [steps[next - 1], steps[next]];
    return blend(from[1], to[1], (value - from[0]) / (to[0] - from[0]));
};

export interface IsleLook {
    shore: number;
    beach: (x: number, y: number) => number;
    grass: (x: number, y: number) => Vec;
    sand: readonly [dry: string, wet: string];
    road: readonly [middle: string, edge: string];
    paving: readonly string[];
    sea: readonly (readonly [away: number, colour: string])[];
    foam: string;
    bumps: number;
    shoals: readonly (readonly [x: number, y: number, size: number])[];
    rise?: (x: number, y: number) => number;
    wears?: (x: number, y: number) => Kind;
    coat?: (x: number, y: number) => readonly [dry: Vec, wet: Vec, middle: Vec, side: Vec];
    water?: (x: number, y: number, away: number) => Vec;
    isPaved?: (x: number, y: number) => boolean;
    rivers?: readonly (readonly [half: number, ...points: Flat[]])[];
}

export interface Isle {
    inland: (x: number, y: number) => number;
    offRoad: (x: number, y: number) => number;
    isClear: (x: number, y: number, reach: number, tall: number) => boolean;
}

export const sampled = (field: Field, x: number, y: number): number => {
    const { far, columns, rows } = field;
    const [across, down] = [clamp((x - field.left) / field.cell, 0, columns - 1.001), clamp((y - field.top) / field.cell, 0, rows - 1.001)];
    const [column, row] = [Math.floor(across), Math.floor(down)];
    const [a, b] = [across - column, down - row];
    const at = row * columns + column;
    return (far[at] * (1 - a) + far[at + 1] * a) * (1 - b) + (far[at + columns] * (1 - a) + far[at + columns + 1] * a) * b;
};

export const spreadOut = ({ far, columns, rows }: Field): void => {
    const slant = cell * Math.SQRT2;
    for (const way of [1, -1]) {
        const [first, last] = way > 0 ? [0, rows] : [rows - 1, -1];
        for (let row = first; row !== last; row += way)
            for (let step = 0; step < columns; step++) {
                const column = way > 0 ? step : columns - 1 - step;
                const at = row * columns + column;
                const back = at - way * columns;
                const hasBack = row !== first;
                const [hasSide, hasOther] = [step > 0, step < columns - 1];
                if (far[at] > 0) {
                    let near = far[at];
                    if (hasSide) near = Math.min(near, far[at - way] + cell);
                    if (hasBack) {
                        near = Math.min(near, far[back] + cell);
                        if (hasSide) near = Math.min(near, far[back - way] + slant);
                        if (hasOther) near = Math.min(near, far[back + way] + slant);
                    }
                    far[at] = Math.max(0.01, near);
                } else {
                    let near = far[at];
                    if (hasSide) near = Math.max(near, far[at - way] - cell);
                    if (hasBack) {
                        near = Math.max(near, far[back] - cell);
                        if (hasSide) near = Math.max(near, far[back - way] - slant);
                        if (hasOther) near = Math.max(near, far[back + way] - slant);
                    }
                    far[at] = Math.min(-0.01, near);
                }
            }
    }
};

export const terrain = (toys: Diorama, kind: Kind | ((x: number, y: number) => Kind), { columns, rows }: Field, up: Float32Array, toneAt: (at: number, x: number, y: number) => Vec, isShown: (at: number) => boolean, step = 1): void => {
    const { loose } = toys;
    const named = new Int32Array(columns * rows).fill(-1);
    let worn: Kind | null = null;
    const cornerOf = (column: number, row: number): number => {
        const at = row * columns + column;
        if (named[at] >= 0) return named[at];
        const x = left + column * cell;
        const y = top + row * cell;
        const east = Math.min(columns - 1, column + step);
        const west = Math.max(0, column - step);
        const south = Math.min(rows - 1, row + step);
        const north = Math.max(0, row - step);
        const wanted = typeof kind === "function" ? kind(x, y) : kind;
        if (wanted !== worn) loose.wear({ kind: (worn = wanted), colour: "#ffffff" });
        loose.dye(toneAt(at, x, y));
        return (named[at] = loose.corner(x, y, up[at], -(up[row * columns + east] - up[row * columns + west]) / ((east - west) * cell), -(up[south * columns + column] - up[north * columns + column]) / ((south - north) * cell), 1));
    };
    for (let row = 0; row + step < rows; row += step)
        for (let column = 0; column + step < columns; column += step) {
            const at = row * columns + column;
            if (!isShown(at) && !isShown(at + step) && !isShown(at + step * columns) && !isShown(at + step * columns + step)) continue;
            const one = cornerOf(column, row);
            const other = cornerOf(column + step, row);
            const third = cornerOf(column, row + step);
            const fourth = cornerOf(column + step, row + step);
            const isFalling = Math.abs(up[at] - up[at + step * columns + step]) < Math.abs(up[at + step] - up[at + step * columns]);
            loose.face(one, other, isFalling ? fourth : third);
            loose.face(isFalling ? one : other, fourth, third);
        }
};

export const cobble = (variant: number) =>
    model(`cobble ${variant}`, (mould) => {
        mould.wear({ kind: "stone", colour: "#ffffff", tint: 1 });
        const sides = 9;
        const ridges = eased([[6.4, 0], [6.1, 3.4], [0, 3.9]], 2);
        mould.weave(
            sides,
            ridges.length,
            (side, ring) => {
                const turn = (side / sides) * Math.PI * 2;
                const [reach, up, outward, upward] = ridges[ring];
                const swell = 1 + 0.5 * lumps(Math.cos(turn) * 1.3 + variant * 5.1, Math.sin(turn) * 1.3, 0.5);
                mould.corner(Math.cos(turn) * reach * swell * 1.14, Math.sin(turn) * reach * swell * 0.92, up, Math.cos(turn) * outward, Math.sin(turn) * outward, upward);
            },
            true,
        );
    });

export const walk = (points: readonly Point[], step: number, each: (x: number, y: number, turn: number, place: number) => void): void => {
    let [left, place] = [0, 0];
    points.slice(1).forEach((to, index) => {
        const from = points[index];
        const long = Math.hypot(to.x - from.x, to.y - from.y);
        const turn = Math.atan2(to.y - from.y, to.x - from.x);
        for (; left <= long; left += step) each(from.x + Math.cos(turn) * left, from.y + Math.sin(turn) * left, turn, place++);
        left -= long;
    });
};

const crest = [[-1, -0.6, -1, 0.3], [-0.6, 0.4, -0.5, 1], [0, 0.7, 0, 1], [0.6, 0.4, 0.5, 1], [1, -0.6, 1, 0.3]];
export const froth = (mould: Mould, points: readonly Flat[], z: number, up: number, thick: (share: number, x: number, y: number) => number, closed = false, colour = "#f7fffb"): void => {
    const count = points.length;
    mould.wear({ kind: "cotton", colour });
    mould.weave(
        count,
        crest.length,
        (at, row) => {
            const [x, y] = points[at];
            const [before, after] = closed ? [points[(at + count - 1) % count], points[(at + 1) % count]] : [points[Math.max(0, at - 1)], points[Math.min(count - 1, at + 1)]];
            const long = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
            const [outX, outY] = [(before[1] - after[1]) / long, (after[0] - before[0]) / long];
            const [aside, rise, lean, upward] = crest[row];
            const half = thick(at / (count - 1), x, y);
            mould.corner(x + outX * aside * half, y + outY * aside * half, z + rise * up, outX * lean, outY * lean, upward);
        },
        closed,
    );
};

export const layIsle = (toys: Diorama, board: Board, look: IsleLook): Isle => {
    const fresh = () => new Field(left, top, wide, high, cell);
    const coast = fresh();
    const road = fresh();
    const half = look.shore / 2;
    const rings = [...board.fills, ...board.scraps].map((ring) => ring.map(flat));
    for (const { points, bridge } of board.trails) {
        if (bridge) continue;
        const sparse = points.filter((_, place) => place % 3 === 0 || place === points.length - 1);
        sparse.slice(1).forEach((to, index) => {
            coast.near(flat(sparse[index]), flat(to), half + 12, half);
            road.near(flat(sparse[index]), flat(to), 78, roadHalf);
        });
    }
    for (const space of board.islets) coast.near(flat(board.spaces[space]), flat(board.spaces[space]), half + 12, half);
    for (const space of board.islets) road.near(flat(board.spaces[space]), flat(board.spaces[space]), 78, roadHalf + 6);
    for (const [x, y, size] of look.shoals) coast.near([x, y], [x, y], 60, size * 16 - 32);
    const inside = Field.of(rings, left, top, wide, high, cell);
    for (const ring of rings) ring.forEach((from, index) => coast.near(from, ring[(index + 1) % ring.length], half + 12, half));
    const rivers = fresh();
    for (const [wide, ...points] of look.rivers ?? []) points.slice(1).forEach((to, index) => rivers.near(points[index], to, wide + 30, wide));
    const { columns, rows, far } = coast;
    const count = columns * rows;
    const wander = new Float32Array(count);
    for (let at = 0; at < count; at++) {
        const x = left + (at % columns) * cell;
        const y = top + Math.floor(at / columns) * cell;
        wander[at] = lumps(x / 74, y / 74, 1.5);
        if (inside.far[at] < 0) far[at] = Math.min(far[at], -half);
        if (far[at] < 1e3) far[at] += wander[at] * 34 + lumps(x / 27, y / 27, 5.5) * 10;
        if (rivers.far[at] < 30) far[at] = Math.max(far[at], lumps(x / 21, y / 21, 6.5) * 9 - rivers.far[at]);
    }
    spreadOut(coast);
    coast.soften(1, 420);
    const [ground, turf, sea, green] = [new Float32Array(count), new Float32Array(count), new Float32Array(count).fill(seaLevel), new Float32Array(count)];
    for (let at = 0; at < count; at++) {
        const x = left + (at % columns) * cell;
        const y = top + Math.floor(at / columns) * cell;
        const inland = -far[at];
        if (inland < -45) {
            [ground[at], turf[at], green[at]] = [seaLevel - 14, -14, -30];
            continue;
        }
        const off = road.far[at] + lumps(x / 16, y / 16, 8.5) * 6;
        const edge = inland < -30 ? -30 : Math.min(inland - look.beach(x, y) - lumps(x / 21, y / 21, 3.5) * 12, off);
        green[at] = edge;
        ground[at] = inland <= 0 ? seaLevel + Math.max(-14, inland * 0.5) : Math.min(-3.6, seaLevel + inland * 0.36) + (road.far[at] < 0 ? 1.4 * Math.min(1, -road.far[at] / 14) : 0) + Math.min(0, look.rise?.(x, y) ?? 0) * smooth(4, 15, off);
        const round = clamp(edge / lip, 0, 1);
        turf[at] = edge <= 0 ? -14 : -8 + 8 * Math.sqrt(1 - (1 - round) ** 2) + look.bumps * smooth(8, 70, edge) * (0.55 + wander[at] * 1.3) + (look.rise ? look.rise(x, y) * smooth(4, 26, edge) : 0);
    }
    const [drySand, wetSand, roadMiddle, roadSide] = [...look.sand, ...look.road].map(colourOf);
    const depths = look.sea.map(([away, colour]) => [away, colourOf(colour)] as const);
    terrain(
        toys,
        "sand",
        coast,
        ground,
        (at, x, y) => {
            const inland = -far[at];
            const [dry, wet, middle, side] = look.coat?.(x, y) ?? [drySand, wetSand, roadMiddle, roadSide];
            const beach = blend(wet, dry, smooth(1, 15, inland));
            return road.far[at] > 22 ? beach : blend(blend(middle, side, smooth(-15, 1, road.far[at])), beach, smooth(4, 20, road.far[at]));
        },
        (at) => green[at] < lip + 6 && far[at] < 40,
    );
    terrain(toys, look.wears ?? "grass", coast, turf, (_, x, y) => look.grass(x, y), (at) => green[at] > -4);
    terrain(
        toys,
        "sea",
        coast,
        sea,
        (at, x, y) => {
            const away = Math.max(0, far[at] * (1 + wander[at] * 0.7));
            return look.water?.(x, y, away) ?? ladder(depths, away);
        },
        (at) => far[at] > -12,
        3,
    );
    for (const [level, thick, rest] of [
        [1, 0, 0],
        [14, 2.3, 5],
        [25, 1.5, 20],
    ])
        for (const loop of coast.contours(level, 0.6)) {
            if (loop.length < 12) continue;
            if (!rest) froth(toys.loose, loop, seaLevel, 1.3, (_, x, y) => 1.7 + 6.4 * Math.max(0, lumps(x / 38, y / 38, 3.5) + 0.26), true, look.foam);
            else
                for (let from = 0; from + 8 < loop.length; ) {
                    const part = loop.slice(from, from + 8 + Math.floor((lumps(from * 0.71, level, 7.5) + 0.5) * 16));
                    froth(toys.loose, part, seaLevel, 0.5, (share) => thick * Math.sin(Math.PI * share) ** 0.75 + 0.05, false, look.foam);
                    from += part.length + rest + Math.floor((lumps(from * 0.37, level, 2.5) + 0.5) * rest * 2);
                }
        }
    toys.rises.push((x, y) => {
        const [column, row] = [clamp(Math.round((x - left) / cell), 0, columns - 1), clamp(Math.round((y - top) / cell), 0, rows - 1)];
        return Math.max(ground[row * columns + column], turf[row * columns + column]);
    });
    const isOnSpace = (x: number, y: number, room: number) => board.spaces.some((spot) => Math.hypot(spot.x - x, spot.y - y) < room);
    for (const { points, bridge } of board.trails)
        if (!bridge)
            walk(points, 12.4, (x, y, turn, place) => {
                for (const lane of [-1, 0, 1]) {
                    const [jitterX, jitterY] = [lumps(x * 0.31, y * 0.31, lane + 4.5) * 5, lumps(x * 0.31, y * 0.31, lane + 9.5) * 5];
                    const [on, aside] = [(lane === 0 ? 6 : 0) + jitterX, lane * 12.6 + jitterY];
                    const [atX, atY] = [x + Math.cos(turn) * on - Math.sin(turn) * aside, y + Math.sin(turn) * on + Math.cos(turn) * aside];
                    if (sampled(road, atX, atY) > -5 || isOnSpace(atX, atY, 27) || look.isPaved?.(atX, atY) === false) continue;
                    const pick = Math.floor((lumps(atX * 0.9, atY * 0.9, 3.5) + 0.5) * 97 + place * 3 + lane);
                    toys.put(cobble(Math.abs(pick) % variants), atX, atY, { size: 0.86 + 0.34 * (lumps(atX, atY, 6.5) + 0.5), turn: turn + jitterX * 0.12, tint: look.paving[Math.abs(pick * 7) % look.paving.length], z: -3.4 });
                }
            });
    return {
        inland: (x, y) => -sampled(coast, x, y),
        offRoad: (x, y) => sampled(road, x, y),
        isClear: (x, y, reach, tall) => board.spaces.every((spot) => Math.abs(spot.x - x) > reach + 30 || spot.y < y - tall - 30 || spot.y > y + 34) && sampled(road, x, y) > reach * 0.4 && sampled(road, x, y - tall * 0.5) > 0,
    };
};

export const mesa = (toys: Diorama, x: number, y: number, wide: number, deep: number, up: number, rock: string, grass: string, seed: number): void => {
    const { loose } = toys;
    const sides = 80;
    const edge = (turn: number, grown: number, rough: number, z: number): Vec => {
        const swell = grown + rough * (lumps(Math.cos(turn) * 4.2 + seed * 9, Math.sin(turn) * 4.2, z * 0.07 + 0.5) + 0.6 * lumps(Math.cos(turn) * 9 + seed * 5, Math.sin(turn) * 9, z * 0.16 + 3.5)) + 0.07 * Math.sin(turn * 2 + seed) + 0.05 * Math.sin(turn * 3 + seed * 2);
        return [x + Math.cos(turn) * wide * swell, y + Math.sin(turn) * deep * swell, z];
    };
    const turnOf = (side: number) => (side / sides) * Math.PI * 2;
    const layers = 9;
    loose.wear({ kind: "stone", colour: "#ffffff" });
    const [tone, pale] = [colourOf(rock), colourOf("#e8d8b8")];
    const wall = (side: number, layer: number) => edge(turnOf(side), 1.16 - 0.2 * (layer / (layers - 1)) ** 0.7, 0.24, -6 + ((up + 3) * layer) / (layers - 1));
    loose.weave(
        sides,
        layers,
        (side, layer) => {
            const [here, east, west, over, under] = [wall(side, layer), wall(side + 0.5, layer), wall(side - 0.5, layer), wall(side, layer + 0.4), wall(side, layer - 0.4)];
            const [ax, ay, bx, by, bz] = [east[0] - west[0], east[1] - west[1], over[0] - under[0], over[1] - under[1], over[2] - under[2]];
            loose.dye(blend(tone, pale, clamp(0.3 + 0.9 * lumps(here[0] * 0.05, here[1] * 0.05, here[2] * 0.22), 0, 0.7)));
            loose.corner(...here, ay * bz, -ax * bz, ax * by - ay * bx);
        },
        true,
    );
    const rings = [[1.05, -5.4], [1.08, -3], [1.05, -0.6], [0.98, 0], [0.6, 0.3], [0, 0.4]];
    loose.wear({ kind: "grass", colour: grass });
    loose.weave(
        sides,
        rings.length,
        (side, ring) => {
            const turn = turnOf(side);
            const [grown, drop] = rings[ring];
            const drip = ring < 2 ? 1 + 1.3 * Math.max(0, lumps(Math.cos(turn) * 7 + seed, Math.sin(turn) * 7, 1.5) * 2) : 1;
            const [atX, atY] = edge(turn, grown - 0.02, 0.05, 4);
            loose.corner(ring === rings.length - 1 ? x : atX, ring === rings.length - 1 ? y : atY, up + drop * drip, ring < 3 ? Math.cos(turn) : 0, ring < 3 ? Math.sin(turn) : 0, [-0.4, 0.2, 1, 3, 3, 3][ring]);
        },
        true,
    );
    toys.rises.push((atX, atY) => (Math.hypot((atX - x) / wide, (atY - y) / deep) < 0.97 ? up : toys.lowest));
    toys.top = Math.max(toys.top, up + 60);
};

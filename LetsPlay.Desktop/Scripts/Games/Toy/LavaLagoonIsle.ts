import { clamp, mix } from "../Geometry.ts";
import type { Board } from "../TreasureTrail/Map.ts";
import type { Diorama } from "./Diorama.ts";
import type { Isle, IsleLook } from "./Isle.ts";
import { blend, chance, colourOf, froth, layIsle, pick, sampled, seaLevel, smooth, spreadOut, walk } from "./Isle.ts";
import { covePalm, coveStone, torch } from "./IsleModels.ts";
import { person } from "./Folk.ts";
import { splined } from "./Front.ts";
import { hibiscus, hutOnStilts, reef, turtle } from "./LagoonLand.ts";
import { fern, hexagon, hut, lavaStone, tiki } from "./LavaLagoonModels.ts";
import { instrument } from "./Indoors.ts";
import { campTent, plane } from "./LostTempleModels.ts";
import { bush, flower, model, oak, palm, rock, tree, tuft } from "./Models.ts";
import type { Flat, Kind, Mould, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { longBoat, seat, strung } from "./Outdoors.ts";
import { Field } from "./Outlines.ts";
import { parasol, starfish } from "./PirateIsle.ts";
import { fieldstone, flagstone, layWater, luck, whole } from "./Props.ts";
import { sandCastle, seaShell, towel } from "./Seaside.ts";
import { chest, drift, fishBox, netRack, surfboard } from "./Shores.ts";
import { penguin } from "./WinterLand.ts";

const scale = (...colours: readonly string[]) => {
    const steps = colours.map(colourOf);
    return (share: number): Vec => {
        const at = clamp(share, 0, 0.9999) * (steps.length - 1);
        return blend(steps[Math.floor(at)], steps[Math.floor(at) + 1], at % 1);
    };
};
const frame = [-36, -36, 1992, 1188] as const;
const within = (loop: readonly Flat[], cell = 12, most = 36) => {
    const field = Field.of([[...loop]], ...frame, cell);
    if (most > 36) spreadOut(field);
    field.soften(1, most);
    return (x: number, y: number): number => sampled(field, x, y);
};
const beside = (lines: readonly (readonly Flat[])[], reach: number) => {
    const field = new Field(...frame, 8, reach);
    for (const line of lines) line.slice(1).forEach((to, index) => field.near(line[index], to, reach));
    return (x: number, y: number): number => sampled(field, x, y);
};
const rounded = (loop: readonly Flat[], steps: number): Flat[] =>
    loop.flatMap((from, index) => {
        const [before, to, after] = [loop.at(index - 1)!, loop[(index + 1) % loop.length], loop[(index + 2) % loop.length]];
        return Array.from({ length: steps }, (_, step): Flat => {
            const t = step / steps;
            const at = (axis: 0 | 1) => 0.5 * (2 * from[axis] + (to[axis] - before[axis]) * t + (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis]) * t * t + (3 * from[axis] - before[axis] - 3 * to[axis] + after[axis]) * t * t * t);
            return [at(0), at(1)];
        });
    });

const lake = rounded([[800, 470], [885, 385], [1000, 415], [1108, 500], [1114, 625], [1058, 744], [965, 818], [868, 798], [797, 700], [774, 580]], 9);
const reefLine: readonly Flat[] = [[1640, 262], [1742, 372], [1796, 486], [1786, 600], [1706, 704], [1596, 802], [1462, 876], [1336, 936], [1190, 1010], [1050, 1046]];
export const bubbles = [[1010, 500, 13, 0], [1060, 600, 10, 900], [860, 690, 12, 1700], [980, 740, 14, 2600], [835, 560, 9, 3300], [1005, 655, 8, 4100]] as const;
export const vents = [[596, 306], [788, 378], [1008, 850]] as const;

const heart: Flat = [676, 424];
const peak = 186;
const feet = ([[-124, -38], [-104, -6], [-78, 20], [-36, 54], [16, 80], [64, 88], [100, 74], [122, 24], [134, -18], [112, -56], [28, -80], [-64, -70]] as const)
    .map(([x, y]): Flat => [(Math.atan2(y, x) + whole) % whole, Math.hypot(x, y)])
    .toSorted(([one], [other]) => one - other);
const footAt = (turn: number): number => {
    const at = ((turn % whole) + whole) % whole;
    const next = feet.findIndex(([each]) => each > at);
    const [to, from] = [feet[Math.max(0, next)], feet.at(Math.max(-1, next - 1))!];
    return mix(from[1], to[1], smooth(0, 1, ((at - from[0] + whole) % whole) / ((to[0] - from[0] + whole) % whole)));
};
const lipAt = (turn: number): number => (1 + 0.2 * lumps(Math.cos(turn) * 2.6, Math.sin(turn) * 2.6, 4.5)) / Math.hypot(Math.cos(turn) / 34, Math.sin(turn) / 27);
const flows = [
    { way: (share: number) => 0.93 + 0.36 * share + 0.12 * Math.sin(share * 8.5), to: 0, thick: 9 },
    { way: (share: number) => 2.36 - 0.32 * share + 0.13 * Math.sin(share * 7 + 1), to: 0.3, thick: 6.4 },
    { way: (share: number) => 0.2 + 0.36 * share + 0.1 * Math.sin(share * 9), to: 0.5, thick: 5 },
] as const;
const slope = (turn: number, share: number): Vec => {
    const [cos, sin, far] = [Math.cos(turn), Math.sin(turn), mix(footAt(turn), lipAt(turn), share)];
    const gully = lumps(cos * 4.6, sin * 4.6, share * 1.3 + 2.5) + 0.5 * lumps(cos * 9.4, sin * 9.4, share * 2.2 + 7.5);
    const carved = flows.reduce((sum, { way, to, thick }) => {
        const away = Math.abs(turn - way(share)) * far;
        return sum + (share > to - 0.04 && away < 40 ? 5.4 * Math.exp(-((away / thick) ** 2)) - 3.4 * Math.exp(-(((away - thick * 1.7) / 4) ** 2)) : 0);
    }, 0);
    return [heart[0] + cos * far, heart[1] + sin * far, peak * (0.24 * share + 0.76 * share ** 2.1) + gully * 30 * Math.sin(Math.PI * share ** 0.7) + 15 * lumps(cos * 3.4, sin * 3.4, 3.5) * share ** 6 - 13 * share ** 9 * Math.exp(-(((turn - 1.3) / 0.36) ** 2)) - carved * Math.min(1, share * 6)];
};

const stream = (mould: Mould, path: readonly Vec[], half: (share: number) => number, seed: number, dark = 1.5, melts = 9): void => {
    for (const [colour, glow, up, wide] of [["#35272b", 0, 1.4, dark], ["#d8330a", 0.1, 2.4, 1], ["#ff7414", 0.15, 3.1, 0.68], ["#ffc23c", 0.2, 3.7, 0.3]] as const) {
        mould.wear({ kind: "clay", colour, glow });
        mould.weave(7, path.length, (across, at) => {
            const [before, after] = [path[Math.max(0, at - 1)], path[Math.min(path.length - 1, at + 1)]];
            const [fx, fy, fz] = [after[0] - before[0], after[1] - before[1], after[2] - before[2]];
            const long = Math.hypot(fx, fy) || 1;
            const [sideX, sideY, out] = [-fy / long, fx / long, across / 3 - 1];
            const reach = half(at / (path.length - 1)) * wide * (1 + 0.7 * lumps(at * 0.31, wide * 9 + seed, out + 2.5));
            const [x, y, z] = path[at];
            const far = Math.hypot(fx, fy, fz) || 1;
            mould.dye(blend(colourOf(colour), molten(x, y, 0.62), smooth(melts, melts + 0.12, at / (path.length - 1))));
            mould.corner(x + sideX * out * reach, y + sideY * out * reach, z + up - 2 * ((out * wide) / dark) ** 2, (-sideY * -fz) / far + sideX * out, (sideX * -fz) / far + sideY * out, (sideX * fy - sideY * fx) / far);
        });
    }
};

const mountain = (toys: Diorama): void => {
    const { loose } = toys;
    const [sides, rings] = [118, 35];
    const rock = scale("#74605a", "#735e59", "#94604c", "#5f4c50", "#7c4d43", "#4b3b42", "#55302e");
    const [pale, black, ember] = ["#c9a184", "#332629", "#a8391a"].map(colourOf);
    loose.wear({ kind: "stone", colour: "#ffffff" });
    loose.weave(sides, rings, (side, ring) => {
        const turn = (side / sides) * whole;
        const share = Math.min(1, ring / (rings - 5));
        const inner = Math.max(0, ring - (rings - 5));
        const spot = (atTurn: number, atShare: number): Vec => {
            const [x, y, z] = slope(atTurn, atShare);
            return [x, y, z - (atShare <= 0 ? 5 : 0)];
        };
        const here = spot(turn, share);
        if (inner) {
            const drop = [0, 0.1, 0.2, 0.3, 0.36, 0.4][inner];
            loose.dye(blend(blend(rock(0.9), black, 0.6), ember, inner / 5));
            return loose.corner(here[0] - (here[0] - heart[0]) * drop, here[1] - (here[1] - heart[1]) * drop, here[2] + [0, 1.6, -3, -12, -20, -27][inner], -Math.cos(turn) * inner, -Math.sin(turn) * inner, 1.6);
        }
        const [east, west, over, under] = [spot(turn + 0.02, share), spot(turn - 0.02, share), spot(turn, Math.min(1, share + 0.012)), spot(turn, Math.max(0.0001, share - 0.012))];
        const [ax, ay, az, bx, by, bz] = [east[0] - west[0], east[1] - west[1], east[2] - west[2], over[0] - under[0], over[1] - under[1], over[2] - under[2]];
        const band = share + 0.24 * lumps(Math.cos(turn) * 3 + share * 4, Math.sin(turn) * 3, share * 5);
        const near = flows.reduce((least, { way, to }) => (share > to - 0.05 ? Math.min(least, Math.abs(turn - way(share)) * Math.hypot(here[0] - heart[0], here[1] - heart[1])) : least), 99);
        const streak = lumps(Math.cos(turn) * 8, Math.sin(turn) * 8, share * 1.6 + 1.5);
        loose.dye(blend(blend(rock(band), pale, clamp(streak * 1.3, 0, 0.5) * (1 - share * 0.6)), black, 0.72 * smooth(26, 10, near)));
        loose.corner(...here, ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
    }, true);
    const pool = scale("#ffd24a", "#ff8a1c", "#d83c0a");
    loose.wear({ kind: "clay", colour: "#ffffff", glow: 0.06 });
    loose.weave(32, 6, (side, ring) => {
        const turn = (side / 32) * whole;
        loose.dye(pool(ring / 5 + 0.7 * lumps(Math.cos(turn) * ring * 0.6, Math.sin(turn) * ring * 0.6, 1.5)));
        loose.corner(heart[0] + Math.cos(turn) * ring * 0.14 * lipAt(turn), heart[1] + Math.sin(turn) * ring * 0.14 * lipAt(turn), peak - 25, 0, 0, 1);
    }, true);
    for (const [place, { way, to, thick }] of flows.entries()) {
        const steps = Math.round(46 * (1 - to));
        const path = Array.from({ length: steps }, (_, step): Vec => slope(way(1 - (step / (steps - 1)) * (1 - to)), 1 - (step / (steps - 1)) * (1 - to)));
        const [x, y, z] = path[0];
        path.unshift([mix(x, heart[0], 0.32), mix(y, heart[1], 0.32), z - 7]);
        if (!place) for (let step = 0; step < 23; step++) path.push([746 + step * 4.2, 513 + 4 * Math.sin(step * 0.3), 0.6 - 2 * smooth(0, 9, step) - 10.6 * smooth(8, 16, step)]);
        stream(loose, path, place ? (share) => thick * (0.7 + 0.5 * share) * Math.sqrt(1 - share ** 6) : (share) => thick * (0.6 + 0.8 * share) * Math.sqrt(Math.min(1, 9 * (1 - share))), place * 5, 1.5, place ? 9 : 0.8);
    }
    toys.rises.push((x, y) => {
        const [awayX, awayY] = [x - heart[0], y - heart[1]];
        const [turn, far] = [(Math.atan2(awayY, awayX) + whole) % whole, Math.hypot(awayX, awayY)];
        const share = (footAt(turn) - far) / (footAt(turn) - lipAt(turn));
        return share <= 0 ? seaLevel : slope(turn, Math.min(1, share))[2];
    });
    toys.top = Math.max(toys.top, peak + 26);
};

const hot = scale("#3c0a0a", "#8f1806", "#cf3706", "#f4600c", "#ff8f1f", "#ffcb4a");
export const molten = (x: number, y: number, warm: number): Vec => {
    const bend = lumps(x / 60, y / 52, 3.5) * 2.4;
    return hot(warm + 0.34 * (1 - Math.min(1, Math.abs(lumps(x / 34 + bend, y / 30 - bend, 1.5)) * 5)) + 0.5 * lumps(x / 48 + bend, y / 40, 8.5));
};
const open = [[822, 516, 84], [952, 706, 24], [1036, 706, 24], ...bubbles.map(([x, y]) => [x, y, 22])];
const lava = ({ loose }: Diorama, lakeAt: (x: number, y: number) => number, stepsAt: (x: number, y: number) => number): void => {
    const [left, top, cell, columns, rows] = [764, 372, 5, 74, 93];
    const named = new Int32Array(columns * rows).fill(-1);
    loose.wear({ kind: "clay", colour: "#ffffff", glow: 0.05 });
    const cornerOf = (column: number, row: number): number => {
        const at = row * columns + column;
        if (named[at] >= 0) return named[at];
        const [x, y] = [left + column * cell, top + row * cell];
        loose.dye(molten(x, y, 0.16 + 0.46 * smooth(-6, -92, lakeAt(x, y)) + 0.2 * smooth(30, 8, stepsAt(x, y)) + 0.44 * smooth(74, 8, Math.hypot(x - 822, (y - 526) * 1.4))));
        return (named[at] = loose.corner(x, y, seaLevel + 1.4 * lumps(x / 26, y / 22, 5.5), 2.4 * lumps(x / 15, y / 13, 2.5), 2.4 * lumps(x / 15, y / 13, 9.5), 1));
    };
    for (let row = 0; row < rows - 1; row++)
        for (let column = 0; column < columns - 1; column++) {
            if (lakeAt(left + column * cell, top + row * cell) > 5) continue;
            const [one, other, third] = [cornerOf(column, row), cornerOf(column + 1, row), cornerOf(column, row + 1)];
            loose.face(one, other, third);
            loose.face(other, cornerOf(column + 1, row + 1), third);
        }
    const [apart, lower] = [31, 25];
    const isThere = (column: number, row: number) => lumps(column * 1.9, row * 2.7, 4.5) > -0.17;
    const middle = (column: number, row: number): Flat => [left + (column + 0.5 * (row & 1)) * apart + 25 * lumps(column * 1.7, row * 2.3, 1.5), top + row * lower + 21 * lumps(column * 2.1, row * 1.3, 6.5)];
    for (let row = -1; row < 20; row++)
        for (let column = -1; column < 13; column++) {
            const [x, y] = middle(column, row);
            const away = lakeAt(x, y);
            const crusted = 0.16 + 0.84 * smooth(-120, -10, away) + 1.15 * lumps(x / 60, y / 52, 4.5) - open.reduce((most, [atX, atY, reach]) => Math.max(most, smooth(reach, reach * 0.4, Math.hypot(x - atX, y - atY))), 0);
            if (away > -4 || crusted < 0.4 || stepsAt(x, y) < 24 || !isThere(column, row)) continue;
            const gap = 1.5 + 4.6 * (1 - clamp(crusted, 0, 1));
            let shape: Flat[] = [[x - 40, y - 40], [x + 40, y - 40], [x + 40, y + 40], [x - 40, y + 40]];
            for (let down = -2; down <= 2; down++)
                for (let across = -2; across <= 2; across++) {
                    if ((!down && !across) || !isThere(column + across, row + down)) continue;
                    const [toX, toY] = middle(column + across, row + down);
                    const [wayX, wayY] = [toX - x, toY - y];
                    const far = Math.hypot(wayX, wayY);
                    const over = ([atX, atY]: Flat) => ((atX - x) * wayX + (atY - y) * wayY) / far - far / 2 + gap;
                    shape = shape.flatMap((from, place) => {
                        const to = shape[(place + 1) % shape.length];
                        const [one, other] = [over(from), over(to)];
                        const crossing: Flat = [mix(from[0], to[0], one / (one - other)), mix(from[1], to[1], one / (one - other))];
                        return one <= 0 ? (other <= 0 ? [from] : [from, crossing]) : other <= 0 ? [crossing] : [];
                    });
                }
            if (shape.length < 3) continue;
            const soft = shape.flatMap((from, place): Flat[] => {
                const to = shape[(place + 1) % shape.length];
                return [[mix(from[0], to[0], 0.22), mix(from[1], to[1], 0.22)], [mix(from[0], to[0], 0.78), mix(from[1], to[1], 0.78)]];
            });
            loose.slab({ kind: "stone", colour: pick(["#40313a", "#4c3a3e", "#372a31", "#574446"], chance(x, y, 2)) }, [soft], seaLevel - 2, 4.2 + 1.6 * chance(x, y, 3), 1.8, 2, false);
        }
};

const basin = (toys: Diorama, x: number, y: number, wide: number, deep: number, up: number, seed: number): void => {
    const { loose } = toys;
    const [sides, low] = [76, -6];
    const edge = (turn: number) => 0.96 + 0.075 * Math.abs(Math.sin(turn * 4.5 + seed)) + 0.13 * lumps(Math.cos(turn) * 1.7 + seed, Math.sin(turn) * 1.7, 0.5);
    const rows = [[1.2, low], [1.13, mix(low, up, 0.5)], [1.08, up - 1.6], [1.03, up + 0.7], [0.97, up + 0.5], [0.92, up - 2.6]] as const;
    const [cream, rust, white] = ["#f0dfc2", "#d98b4c", "#fbf1dd"].map(colourOf);
    loose.wear({ kind: "stone", colour: "#ffffff" });
    loose.weave(sides, rows.length, (side, ring) => {
        const turn = (side / sides) * whole;
        const [share, z] = rows[ring];
        const drip = 0.03 * Math.sin(turn * 31 + seed) * (ring < 3 ? 1 : 0);
        loose.dye(blend(ring > 2 ? white : cream, rust, ring > 3 ? 0.2 : clamp(1.6 * lumps(Math.cos(turn) * 5 + seed, Math.sin(turn) * 5, ring * 0.3) + (ring ? 0.12 : 0.4), 0, 0.8)));
        const reach = edge(turn) * (share + drip);
        loose.corner(x + Math.cos(turn) * reach * wide, y + Math.sin(turn) * reach * deep, z, Math.cos(turn) * [1, 1, 1, 0.5, -0.4, -1][ring], Math.sin(turn) * [1, 1, 1, 0.5, -0.4, -1][ring], [0.2, 0.2, 0.5, 1, 1, 0.6][ring]);
    }, true);
    layWater(toys, edge, { x, y, wide, high: deep }, wide > 44 ? ["#2a8fcb", "#35b4d6", "#6fdcd2", "#c9e59a", "#f6cd62", "#ee9a4c"] : ["#39b3d6", "#5fd2d8", "#9fe6d4", "#dff0c4"], up - 1.5, "water", 0.97);
    toys.rises.push((atX, atY) => (Math.hypot((atX - x) / wide, (atY - y) / deep) < 1.06 ? up : seaLevel));
};

export const lavaIsle = (toys: Diorama, board: Board): void => {
    toys.blades = 5;
    toys.lowest = seaLevel;
    const ways = board.trails.map(({ points }) => points.map(({ x, y }): Flat => [x, y]));
    const through = (...spaces: readonly number[]) => spaces.map((space): Flat => [board.spaces[space].x, board.spaces[space].y]);
    const lakeAt = within(lake, 8, 130);
    const ashAt = within(through(1, 7, 8, 9, 10, 6, 15, 16, 14, 36, 37, 32, 39, 40, 41, 38, 42, 43, 11, 13, 12));
    const wildAt = within(through(6, 18, 19, 20, 21, 17, 23, 22, 14, 16, 15));
    const homeAt = within(through(14, 22, 23, 17, 25, 26, 27, 28, 24, 31, 30, 29));
    const hotAt = within(through(0, 2, 3, 4, 5, 1, 12, 13, 11, 43, 42, 38, 46, 45, 44));
    const calmAt = within([...reefLine, [820, 1010], [640, 560], [1300, 240]], 12, 130);
    const basaltAt = beside([1, 2, 3, 9, 11].map((way) => ways[way]), 44);
    const earthAt = beside([4, 5].map((way) => ways[way]), 44);
    const stepsAt = beside([ways[13], ways[14]], 44);
    const trodAt = beside([[[1352, 430], [1395, 484], [1510, 446]], [[1478, 566], [1395, 484], [1300, 492]]], 30);
    const gloomAt = (x: number, y: number) => smooth(70, -70, (x - 980) * 0.66 + (y - 120) * 0.75 + 34 * lumps(x / 90, y / 90, 6.5));
    const springs = [[600, 746, 71, 37], [519, 694, 45, 25], [668, 696, 40, 22], [430, 528, 70, 52]] as const;
    const springAt = (x: number, y: number) => springs.reduce((least, [atX, atY, wide, deep]) => Math.min(least, Math.hypot((x - atX) / wide, (y - atY) / deep)), 9);
    const [ash, moss, mint, wild, home, lawn, crusted] = [scale("#4a3d43", "#6b5552", "#93705f", "#5a484d", "#a87a5c", "#d0a552"), scale("#5d7a43", "#7fa24b", "#93b455"), scale("#79c07a", "#93cf78", "#b4dc86"), scale("#2f8448", "#41994b", "#62b04d"), scale("#e9c383", "#f0d199", "#e2b774"), scale("#7dc552", "#9bd257", "#c0df66"), scale("#f1e2c6", "#eab574", "#f4e8cf", "#d9874c")];
    const [golden, cinder] = [["#f6dda8", "#ddb57c", "#e9c68e", "#c39663"], ["#6d5d60", "#41383f", "#75605c", "#4f4146"]].map((four) => four.map(colourOf));
    const [earth, chalky] = [["#c98f58", "#8a5f38"], ["#d3b27c", "#9f8355"]].map((two) => two.map(colourOf));
    const lagoon = scale("#b8f3df", "#8ceadb", "#5cdcd6", "#43cbd3", "#52d3d2");
    const deep = scale("#2fb3cf", "#1f8fc4", "#1b78b6", "#1a63a2");
    const dim = scale("#7fd0c4", "#3fb0bd", "#2597bd", "#1f82b6", "#1c6dab");
    const look: IsleLook = {
        shore: 150,
        beach: (x, y) => (x > 1660 && y < 310 ? 30 + 46 * lumps(x / 34, y / 34, 1.5) : 22 + 24 * (lumps(x / 96, y / 96, 2.5) + 0.35) + 10 * smooth(1200, 1500, x)),
        grass: (x, y) => {
            const wander = 0.5 + 0.95 * lumps(x / 58, y / 58, 4.5) + 0.3 * lumps(x / 19, y / 19, 2.5);
            const outside = blend(lawn(wander), moss(wander), gloomAt(x, y));
            const north = blend(outside, wild(wander), smooth(860, 980, x) * smooth(330, 250, y) * smooth(1640, 1560, x));
            let tone = blend(north, ash(wander), smooth(16, -10, ashAt(x, y)));
            tone = blend(tone, mint(wander), smooth(14, -10, hotAt(x, y)));
            tone = blend(tone, wild(wander), smooth(14, -10, wildAt(x, y)));
            tone = blend(tone, blend(home(wander), golden[1], 0.75 * smooth(17, 8, trodAt(x, y) + 9 * lumps(x / 15, y / 15, 6.5))), smooth(10, -8, homeAt(x, y)));
            const spring = springAt(x, y);
            if (spring < 1.8) tone = blend(tone, crusted(0.5 + 1.3 * lumps(Math.atan2(y - 720, x - 590) * 5, spring * 2, 1.5)), smooth(1.62, 1.22, spring + 0.3 * lumps(x / 13, y / 13, 3.5)));
            return tone;
        },
        wears: (x, y): Kind => (ashAt(x, y) < 0 || homeAt(x, y) < -2 || springAt(x, y) < 1.36 ? "sand" : "grass"),
        rise: (x, y) => {
            const away = lakeAt(x, y);
            return -21 * smooth(5, -13, away) + 5 * smooth(-2, 10, away) * smooth(46, 14, away) - 12 * smooth(26, 10, Math.hypot(x - clamp(x, 738, 800), y - 516)) + 12 * smooth(-4, -30, wildAt(x, y)) * (0.6 + lumps(x / 50, y / 50, 1.5)) - 5 * smooth(0, -20, homeAt(x, y));
        },
        coat: (x, y) => {
            const gloom = gloomAt(x, y);
            const [black, brown] = [Math.max(smooth(40, 26, basaltAt(x, y)), smooth(44, 40, stepsAt(x, y))), smooth(40, 26, earthAt(x, y))];
            const [dry, wet] = [0, 1].map((which) => blend(golden[which], cinder[which], Math.max(gloom, black, smooth(4, -4, lakeAt(x, y)))));
            const white = smooth(760, 640, x);
            const road = (which: 0 | 1) => blend(blend(blend(golden[2 + which], chalky[which], white), earth[which], brown), cinder[2 + which], black);
            return [dry, wet, road(0), road(1)];
        },
        sand: ["#f6dda8", "#ddb57c"],
        road: ["#e9c68e", "#c39663"],
        paving: ["#ffffff"],
        isPaved: () => false,
        sea: [[0, "#8ceadb"], [320, "#1a63a2"]],
        water: (x, y, away) => {
            const [calm, patch] = [calmAt(x, y), lumps(x / 62, y / 50, 7.5)];
            const inner = lagoon(away / 150 + patch * 0.5);
            const outer = deep(calm / 110 + patch * 0.2);
            return blend(blend(outer, inner, smooth(16, -14, calm)), dim(away / 210 + patch * 0.16), Math.max(gloomAt(x, y), smooth(940, 760, x)));
        },
        foam: "#f4fdf9",
        bumps: 9,
        shoals: [],
    };
    const isle = layIsle(toys, board, look);
    mountain(toys);
    lava(toys, lakeAt, stepsAt);
    causeway(toys, board, isle, lakeAt, basaltAt, stepsAt);
    for (const [x, y, wide, tall, up, seed] of [[424, 494, 36, 19, 42, 1], [398, 512, 30, 17, 32, 4], [454, 510, 34, 18, 31, 2], [426, 530, 40, 20, 22, 7], [480, 530, 27, 16, 19, 3], [396, 544, 28, 16, 12, 5], [448, 552, 38, 18, 11, 8], [519, 694, 45, 25, 9, 2], [668, 696, 40, 22, 8, 6], [600, 746, 71, 37, 4, 1]] as const) basin(toys, x, y, wide, tall, up, seed);
    roads(toys, ways, isle);
    reefs(toys);
    for (const [variant, x, y, size, tint] of [[0, 1352, 416, 0.95, "#e0b45c"], [1, 1510, 428, 1.05, "#d9a94e"], [2, 1478, 552, 0.9, "#e6bd68"], [2, 1288, 694, 1, "#dcae55"]] as const) toys.put(hut(variant), x, y, { size, tint });
    for (const [variant, x, y, size] of [[1, 1118, 334, 0.92], [0, 1184, 350, 1], [2, 1252, 349, 0.84], [3, 820, 334, 0.74]] as const) toys.put(tiki(variant), x, y, { size });
    stories(toys);
    plants(toys, isle, { ashAt, wildAt, homeAt, hotAt, lakeAt, gloomAt });
    for (const [x, y] of [[838, 510], [818, 610], [850, 720], [930, 778], [1030, 726], [1074, 620], [1056, 510], [980, 440], [896, 440], [925, 640]]) toys.light([x, y, -34], 150, "#ff5a14", 2.4);
    toys.light([heart[0], heart[1], peak - 34], 80, "#ff6a1e", 2.4);
    toys.light([748, 530, -8], 76, "#ff5a14", 2);
    toys.light([1395, 480, 16], 96, "#ff9a3c", 1.5);
    for (const [x, y] of fires) toys.light([x, y, 38], 64, "#ffa54a", 0.9);
};

export const lavaSpace = (variant: number, x: number, y: number): Mould =>
    lavaStone(x > 1210 && y > 480 && y < 610 && x < 1440 ? "tiki" : x > 1440 || (y > 690 && x > 1200) || (y > 840 && x > 830) || (x < 390 && y > 850) ? "rope" : x > 930 && (y < 330 || x > 1240) ? "moss" : x < 460 || (y > 840 && x < 720) ? (y < 360 ? "basalt" : "sinter") : "basalt", variant);
export const lavaStep = (variant: number): Mould => lavaStone("basalt", variant);
export const fires: readonly Flat[] = [[1330, 470], [1440, 414], [1058, 340], [1222, 300]];

const causeway = (toys: Diorama, board: Board, isle: Isle, lakeAt: (x: number, y: number) => number, basaltAt: (x: number, y: number) => number, stepsAt: (x: number, y: number) => number): void => {
    const [apart, lower] = [15.6, 15.4];
    const home = board.spaces[board.lair!];
    for (let column = 0; column * apart < 1240; column++)
        for (let row = 0; row * lower < 960; row++) {
            const [x, y] = [column * apart, (row + 0.5 * (column & 1)) * lower];
            const [away, luckily, other] = [lakeAt(x, y), chance(x, y, 1), chance(x, y, 5)];
            const isRoad = basaltAt(x, y) < 19 && isle.offRoad(x, y) < 2;
            const isIslet = Math.hypot(x - home.x, (y - home.y) * 1.15) < 47 + 12 * luckily;
            const isStep = stepsAt(x, y) < 13 + 5 * other;
            const isRim = away > -17 + 9 * luckily && away < 13 + 9 * other && isle.offRoad(x, y) > 4 && (x > 815 || Math.abs(y - 517) > 15) && Math.hypot(x - heart[0], y - heart[1]) > footAt(Math.atan2(y - heart[1], x - heart[0])) + 5;
            if (!isRoad && !isIslet && !isStep && !isRim) continue;
            if (board.spaces.some((space) => Math.hypot(space.x - x, space.y - y) < 21)) continue;
            const back = smooth(700, 470, y);
            const top = isRoad ? -1.7 + 1.5 * luckily : isIslet ? -2.6 + 8 * luckily * other : isStep ? -5.4 + 5 * luckily : -6 + (15 + 12 * back) * luckily * smooth(-19, 2, away) + 3 * other;
            const tones = isRoad ? ["#c6b8ad", "#b3a4a0", "#d3c5b3", "#a89a9b"] : isIslet || isStep ? ["#9b8b8c", "#8a7a7e", "#aa9a96"] : ["#6f6065", "#7f6e6f", "#5e5159", "#8b7872"];
            toys.copy(hexagon(Math.floor(other * 4)), placed(moved(x, y, top), sized(1, 0.86, 1), spun(Math.floor(luckily * 6) * (whole / 6))), pick(tones, chance(x, y, 8)));
        }
};

const roads = (toys: Diorama, ways: readonly (readonly Flat[])[], isle: Isle): void => {
    const points = (way: number) => ways[way].map(([x, y]) => ({ x, y }));
    const board = (variant: number) => model(`lava board ${variant}`, (mould) => mould.within(moved(0, variant * 31), () => mould.box({ kind: "wood", colour: "#ffffff", tint: 1, along: 1 }, 0, -variant * 31, 0, 8.4, 42, 3.6, 1.3)));
    for (const way of [6, 8, 10, 15])
        walk(points(way), 9.1, (x, y, turn, place) => toys.copy(board(place % 3), placed(moved(x, y, -4.4 + chance(x, y, 4)), sized(1, 1, 0.8), spun(turn + 0.1 * (chance(x, y, 2) - 0.5)), sized(1, 0.94 + 0.16 * chance(x, y, 3), 1)), pick(["#d9a866", "#c8935a", "#e4b97a", "#b98750"], chance(x, y, 6))));
    const laid = (way: number, step: number, lanes: readonly number[], size: number, tones: readonly string[]) =>
        walk(points(way), step, (x, y, turn, place) => {
            for (const lane of lanes) {
                const [on, aside] = [(place + lane) % 2 ? 5 : -5, lane + 4 * (chance(x, y + lane, 1) - 0.5)];
                const [atX, atY] = [x + Math.cos(turn) * on - Math.sin(turn) * aside, y + Math.sin(turn) * on + Math.cos(turn) * aside];
                if (isle.offRoad(atX, atY) > -4) continue;
                toys.put(flagstone(place * 2 + (lane > 0 ? 1 : 0)), atX, atY, { z: -3.4, size: size * (0.85 + 0.3 * chance(atX, atY, 2)), turn: turn + 3 * chance(atX, atY, 3), tint: pick(tones, chance(atX, atY, 4)) });
            }
        });
    for (const way of [4, 5]) laid(way, 19, [-10, 10], 0.74, ["#d6d2b4", "#bfc39c", "#e3d9bd", "#a9b48a"]);
    for (const way of [0, 12]) laid(way, 18, [-11, 10], 0.78, ["#f3e6cb", "#e4d3b3", "#d9cdb8", "#efdcb8"]);
    walk(points(7), 13, (x, y, turn, place) => {
        for (const side of [-19, 19]) {
            const aside = side + 3 * (chance(x, y + side, 1) - 0.5);
            toys.put(flagstone(place + side), x - Math.sin(turn) * aside, y + Math.cos(turn) * aside, { z: -2.6, size: 0.36 + 0.14 * chance(x, y + side, 2), turn: place, tint: pick(["#fff3dc", "#f4d9c2", "#e9e0d0"], chance(x, y, 3)) });
        }
    });
};

const stack = (toys: Diorama, x: number, y: number, reach: number, high: number): void => {
    const wet = new Field(x - 90, y - 80, 180, 160, 5, 60);
    for (let row = -4; row <= 4; row++)
        for (let column = -5; column <= 5; column++) {
            const [atX, atY] = [x + column * 15.6, y + (row + 0.5 * (column & 1)) * 15.4];
            const far = Math.hypot(atX - x, (atY - y) * 1.3) / (reach * (0.75 + 0.5 * chance(atX, atY, 1)));
            if (far >= 1) continue;
            wet.near([atX, atY], [atX, atY], 40);
            toys.copy(hexagon((row + column) & 3), placed(moved(atX, atY, (high ? seaLevel + 3 : toys.heightAt(atX, atY) - 6) + (high || 26) * (1 - far * far) * (0.55 + 0.6 * chance(atX, atY, 2))), sized(1, 0.86, 1)), pick(["#7a6a6e", "#66585f", "#8f7f7c"], chance(atX, atY, 3)));
        }
    for (const loop of high ? wet.contours(11.4, 0.05) : []) froth(toys.loose, loop, seaLevel, 1.2, (_, atX, atY) => 8 * Math.max(0.004, lumps(atX / 13, atY / 13, 2.5) + 0.12), true);
};

export const berths: readonly Flat[] = [[140, 960], [182, 972], [226, 978], [270, 978], [314, 970], [356, 950], [120, 924], [396, 924], [212, 856], [292, 850]];
const stories = (toys: Diorama): void => {
    berths.forEach(([x, y], seat) => toys.put(coveStone("log", seat % 3), x, y + 11, { z: Math.min(0, toys.heightAt(x, y + 11) + 5), size: 0.5, turn: seat * 2.1, tint: pick(["#e9c79a", "#d9ae7c", "#f1d9b2"], chance(x, y, 2)) }));
    const { loose } = toys;
    const lay = (x: number, y: number, shape: () => void, turn = 0, z = toys.heightAt(x, y)) => loose.within(placed(moved(x, y, z), sized(1, 1, 0.8), spun(turn)), shape);
    for (const [x, y, reach, high] of [[92, 306, 40, 56], [136, 336, 21, 16], [1856, 344, 30, 34], [1836, 752, 22, 14], [1436, 1040, 30, 24], [1004, 86, 34, 62], [960, 106, 20, 14], [50, 560, 24, 20], [566, 62, 38, 44], [612, 88, 18, 10], [870, 366, 21, 0], [560, 402, 17, 0], [1048, 838, 24, 0], [826, 838, 17, 0], [1136, 516, 15, 0], [762, 716, 15, 0]]) stack(toys, x, y, reach, high);
    for (const [x, y] of fires) toys.put(torch(), x, y, { size: 1.12 });
    for (const [x, y, turn, long, seed] of [[545, 318, 0.4, 9, 1], [512, 372, -0.3, 8, 2], [846, 344, 0.7, 7, 3], [1022, 818, -0.5, 8, 5], [772, 640, 1.4, 8, 6], [1118, 486, 1.2, 9, 7], [776, 470, 0.4, 6, 8], [596, 498, 0.9, 7, 9]] as const) {
        let [atX, atY, way]: number[] = [x, y, turn];
        stream(loose, Array.from({ length: long * 2 }, (_, step): Vec => {
            way += 1.3 * (luck(seed, step) - 0.5);
            [atX, atY] = [atX + Math.cos(way) * 4, atY + Math.sin(way) * 3.2];
            return [atX, atY, toys.heightAt(atX, atY) - 1.2];
        }), (share) => 0.2 + 2.1 * Math.sin(share * Math.PI) ** 0.6, seed, 3.4);
    }
    for (let place = 0; place < 9; place++) toys.put(fieldstone(place), 1395 + Math.cos(place * 0.7) * 17, 480 + Math.sin(place * 0.7) * 11, { size: 0.42, turn: place, tint: "#9c9189" });
    lay(1395, 480, () => {
        for (const turn of [0.5, 1.6, 2.7]) loose.within(placed(spun(turn), spun(0.34, 1)), () => loose.tube({ kind: "wood", colour: "#7a4e30" }, [[-12, 0, 5], [12, 0, 5]], 2.6, 9));
    });
    for (const x of [421, 489]) toys.put(covePalm(1), x, 640, { size: 1.05, turn: x > 450 ? 2.9 : 0.4, tint: "#5cb84a" });
    for (const [place, x] of [1334, 1349, 1364].entries()) toys.put(surfboard(place), x, 688, { size: 0.86, turn: 0.08 * (place - 1) });
    lay(1349, 682, () => {
        for (const x of [-24, 24]) loose.post({ kind: "wood", colour: "#a9763f" }, x, 0, -2, 2, 34, 0.6);
        loose.tube({ kind: "wood", colour: "#c9935a" }, [[-28, 1, 27], [28, 1, 27]], 1.8, 8);
    });
    toys.put(hutOnStilts(), 250, 816, { z: seaLevel + 4, size: 0.8, turn: 0.06 });
    lay(250, 852, () => { for (let plank = 0; plank < 6; plank++) loose.box({ kind: "wood", colour: plank % 2 ? "#c99a62" : "#b88850", along: 0 }, (plank % 3) - 1, plank * 6.6 - 14, 0.6 * plank, 19, 5.8, 3, 0.9); }, 0, -4);
    for (const [mould, x, y, stand] of [
        [covePalm(0), 1774, 196, { size: 1.15, tint: "#5cb84a" }], [covePalm(3), 1828, 214, { size: 0.8, tint: "#74c24c" }], [chest(), 1800, 208, { size: 0.62, turn: 0.2 }], [plane(), 1836, 156, { size: 0.5, turn: 2.5, leaning: 0.2 }], [drift(1), 1724, 262, { size: 0.5, turn: 0.4 }], [hibiscus(1), 1722, 178, { size: 0.62, tint: "#ff6f91", other: "#ffd76a" }], [fern(2), 1758, 152, { size: 0.6, tint: "#7cc152" }], [bush(1), 1796, 150, { size: 0.42, tint: "#4aa84e" }], [hibiscus(0), 1842, 246, { size: 0.5, tint: "#ffb23e", other: "#ffd76a" }], [fern(0), 1762, 240, { size: 0.42, tint: "#5cb84a" }], [tuft(), 1716, 212, { size: 1.2, tint: "#7cc152" }], [tuft(), 1792, 236, { size: 1, tint: "#9ccc58" }], [tuft(), 1746, 188, { size: 1.1, tint: "#4aa84e" }],
        [person({ legs: "walk", arms: "reach", head: "straw", shirt: "#4f93b8", wears: "shorts" }), 372, 350, { size: 0.8, turn: 2.2 }], [person({ arms: "reach", legs: "floor", head: "ponytail", shirt: "#e2a24a" }), 900, 846, { size: 0.85, turn: 2.9 }], [campTent(), 524, 356, { size: 0.5, turn: 0.3 }], [seat(1), 1334, 512, { size: 0.42, turn: 0.75 }], [seat(1), 1392, 532, { size: 0.46, turn: 0.1 }], [seat(1), 1454, 516, { size: 0.42, turn: -0.6 }], [instrument(7), 1470, 484, { size: 0.86, tint: "#b0673a", other: "#e0483e" }], [instrument(7), 1484, 494, { size: 0.64, tint: "#8f4f33", other: "#ffd23f" }], [netRack(), 1432, 350, { size: 0.56, turn: 0.2 }], [fishBox(1), 1468, 366, { size: 0.6, turn: 0.4 }],
        [longBoat(4), 1590, 652, { size: 0.36, turn: -0.92, tint: "#d8583c", other: "#ffd76a" }], [covePalm(4), 1086, 372, { size: 0.9, tint: "#6fbf4e" }], [covePalm(4), 1296, 300, { size: 0.8, tint: "#5cb84a" }], [covePalm(3), 1430, 296, { size: 0.8, tint: "#74c24c" }],
        [parasol(), 1312, 816, { tint: "#ef5b4c", other: "#fff3dc", turn: 0.3 }], [towel(1), 1353, 817, { size: 0.42, turn: 1.2 }], [penguin(3), 1348, 821, { size: 0.5, turn: 0.3 }], [parasol(), 1396, 780, { tint: "#2fa79b", other: "#fff3dc", turn: -0.5 }], [towel(2), 1412, 775, { size: 0.42, turn: 1.7 }],
        [sandCastle(2), 1117, 896, { size: 0.3, tint: "#e8c07a" }], [starfish(), 1062, 962, { tint: "#ff8a5c" }], [starfish(), 1156, 868, { tint: "#ff7d9c", turn: 1 }], [starfish(), 1668, 420, { tint: "#ffb23e", turn: 2 }], [drift(0), 846, 968, { size: 0.6, turn: -0.2 }], [drift(2), 300, 520, { size: 0.5, turn: 1.3 }],
    ] as const) toys.put(mould, x, y, stand);
    for (let young = 0; young < 7; young++) toys.put(turtle(), 604 + young * 17, 950 + 18 * (young / 6) ** 2 + 7 * luck(young, 2) + young * 2, { size: 0.17 + 0.03 * luck(young, 3), turn: 0.4 + 0.5 * luck(young, 4), z: toys.heightAt(620, 960) + 1 });
    for (const [place, [x, y]] of vents.entries()) lay(x, y, () => {
        loose.lathe({ kind: "stone", colour: "#d9a545" }, 0, 0, -3, eased([[15, 0], [10, 5], [6, 10], [4.4, 9], [3.4, 3]], 3), 22);
        loose.lathe({ kind: "stone", colour: "#5a474a" }, 0, 0, -3, eased([[19, 0], [13, 3.4], [10, 5]], 2), 22);
        loose.ball({ kind: "clay", colour: "#ff7a1e", glow: 0.12 }, 0, 0, 2, 4, 4, 2);
    }, place);
    for (const [x, y, turn, high] of [[828, 412, 0.3, 40], [600, 376, 1.2, 36], [1129, 650, 4, 36], [1030, 814, 5, 30]] as const) lay(x, y, () => {
        for (const [from, to, end, thick] of [[[0, 0, -3], [2, 1, high * 0.5], [-3, 0, high], 4.2], [[1, 0, high * 0.4], [9, 1, high * 0.6], [13, 2, high * 0.86], 2.4], [[0, 0, high * 0.6], [-8, -1, high * 0.74], [-11, 0, high * 0.92], 1.9]] as const) loose.tube({ kind: "wood", colour: "#3d3035", along: 2 }, [from, to, end], (share) => thick * (1.2 - 0.6 * share), 9);
        loose.ball({ kind: "clay", colour: "#ff6a1a", glow: 0.1 }, -3, 0, high, 2, 2, 1.6);
    }, turn);
    lay(590, 946, () => {
        loose.blob({ kind: "sand", colour: "#d9b070" }, 0, 0, -1, 15, 11, 4, 0.2, 3);
        for (let egg = 0; egg < 6; egg++) loose.ball({ kind: "enamel", colour: "#fff4e2" }, Math.cos(egg * 1.1) * 6, Math.sin(egg * 1.1) * 4, 3, 2.8, 2.6, 3);
    });
    lay(968, 848, () => {
        loose.blob({ kind: "stone", colour: "#5c4d52" }, 0, 0, 2, 17, 13, 7, 0.2, 5);
        loose.slab({ kind: "enamel", colour: "#fff8ea" }, [rounded([[-9, -1], [-3, -7], [5, -6], [10, 0], [5, 6], [-4, 5]], 6)], 7.4, 2, 1);
        loose.ball({ kind: "enamel", colour: "#ffb92e" }, 1, -1, 9, 3.6, 3.6, 2.6);
    });
    lay(900, 830, () => loose.tube({ kind: "wood", colour: "#9c6b40" }, [[1, 9, 12], [-5, -12, 6]], 0.9, 5));
    loose.within(placed(moved(894, 817, 5)), () => loose.ball({ kind: "cotton", colour: "#fff0dc" }, 0, 0, 0, 3.4, 3.2, 3.4));
    const bent: readonly Vec[] = [[6.4, -7, 0], [0, -10, 0], [-6, -6.4, 0], [0, 0, 0], [6, 6.4, 0], [0, 10, 0], [-6.4, 7, 0]];
    for (const [letter, dots] of [bent, Array.from({ length: 9 }, (_, step): Vec => [6.6 * Math.sin(step * 0.785), -10 * Math.cos(step * 0.785), 0]), bent].entries())
        walk(splined(dots, 5).map(([x, y]) => ({ x: 1768 + letter * 22 + x, y: 266 + y })), 4.3, (x, y, _, dot) => toys.put(fieldstone(dot + letter), x, y, { size: 0.19, turn: dot, tint: "#7d747c" }));
    strung(toys, [1376, 396, 40], [1476, 402, 44], "pennants", { sag: 5, size: 0.62, tones: ["#ff7a8a", "#ffd23f", "#fff3dc", "#4cc0b0"] });
    strung(toys, [1330, 468, 34], [1322, 408, 36], "pennants", { sag: 4, size: 0.6, tones: ["#ffd23f", "#ff7a8a", "#4cc0b0"] });
    for (const [place, [x, y]] of [[1300, 838], [1500, 742], [1640, 520], [760, 962], [446, 912], [1680, 356]].entries()) loose.within(placed(moved(x, y, toys.heightAt(x, y)), sized(0.26), spun(place * 1.7)), () => seaShell(place % 3)(toys));
};

const reefs = (toys: Diorama): void => {
    const { loose } = toys;
    const line = splined(reefLine.map(([x, y]): Vec => [x, y, 0]), 6).map(([x, y]) => ({ x, y }));
    walk(line, 21, (x, y, turn, place) => {
        const [out, on] = [64 * (chance(x, y, 1) - 0.66), 18 * (chance(x, y, 2) - 0.5)];
        const [atX, atY] = [x + Math.sin(turn) * out + Math.cos(turn) * on, y - Math.cos(turn) * out + Math.sin(turn) * on];
        if (chance(x, y, 3) < 0.44 || lumps(x / 70, y / 70, 5.5) < -0.16) return;
        toys.put(reef(place), atX, atY, { z: seaLevel - 2, size: 0.36 + 0.62 * chance(x, y, 4) ** 1.6, turn: 0.4 * (chance(x, y, 5) - 0.5), tint: pick(["#d08a86", "#cfa472", "#c08fb4", "#9590c8", "#cc9478"], chance(x, y, 6)), other: pick(["#cdbd86", "#c99ab4", "#86c4bc"], chance(x, y, 7)) });
    });
    for (const [aside, thick, rare] of [[12, 2.4, 0.3], [34, 1.7, 0.62]]) walk(line, 58, (x, y, turn) => {
        if (y < 400 || chance(x, aside, 1) < rare || Math.hypot(x - 1700, (y - 866) * 1.5) < 190) return;
        const [long, lean, off] = [26 + 24 * chance(x, aside, 2), 0.24 * (chance(x, aside, 3) - 0.5), aside + 6 * (chance(x, aside, 4) - 0.5)];
        froth(loose, Array.from({ length: 15 }, (_, step): Flat => {
            const [on, out] = [(step / 14 - 0.5) * long, off + 0.14 * long * Math.cos((step / 14 - 0.5) * Math.PI)];
            return [x + Math.cos(turn + lean) * on + Math.sin(turn + lean) * out, y + Math.sin(turn + lean) * on - Math.cos(turn + lean) * out];
        }), seaLevel, 1.3, (share, atX, atY) => 0.1 + thick * Math.sin(Math.PI * share) * (0.6 + 1.6 * Math.max(0, lumps(atX / 12, atY / 12, 3.5) + 0.2)), false, "#c4f2ec");
    });
};

type Fields = Record<"ashAt" | "wildAt" | "homeAt" | "hotAt" | "lakeAt" | "gloomAt", (x: number, y: number) => number>;
const taken: readonly (readonly [x: number, y: number, wide: number, deep: number])[] = [
    [546, 602, 78, 74], [434, 706, 22, 46], [870, 366, 30, 24], [1048, 838, 34, 26], [560, 402, 24, 20], [828, 412, 18, 16], [1030, 814, 18, 16], ...vents.map(([x, y]) => [x, y, 24, 20] as const), [676, 430, 150, 104], [600, 746, 92, 52], [519, 694, 58, 36], [668, 696, 54, 32], [430, 536, 88, 64], [455, 630, 60, 40], [925, 590, 70, 60],
    [1352, 412, 54, 36], [1510, 424, 60, 38], [1478, 548, 50, 34], [1288, 694, 58, 36], [1352, 690, 40, 26], [1395, 480, 78, 52], [1184, 344, 44, 26], [1118, 330, 26, 20], [1252, 346, 26, 20], [820, 332, 24, 20], [1778, 196, 140, 140], [252, 840, 50, 60],
];
const shown: typeof taken = [[1352, 450, 58, 66], [1510, 460, 64, 66], [1478, 590, 54, 66], [1288, 736, 66, 70], [1356, 726, 44, 60], [1184, 400, 56, 84], [1118, 376, 34, 62], [1252, 390, 34, 62], ...fires.map(([x, y]) => [x, y + 28, 24, 46] as const)];
const plants = (toys: Diorama, isle: Isle, { ashAt, wildAt, homeAt, hotAt, lakeAt, gloomAt }: Fields): void => {
    const isOff = (spots: typeof taken, x: number, y: number) => spots.every(([atX, atY, wide, deep]) => Math.hypot((x - atX) / wide, (y - atY) / deep) > 1);
    const shades = { palm: ["#5cb84a", "#74c24c", "#4aa552", "#93c94e"], wild: ["#2f8a4a", "#3f9c4c", "#57ac4a", "#2a7a48", "#74b94c"], fern: ["#4aa84e", "#7cc152", "#2f9458", "#9ccc58"], bloom: ["#ff6f91", "#ffb23e", "#ff8a5c", "#f9d84a", "#d98aff"] };
    for (let row = 0; row < 48; row++)
        for (let column = 0; column < 84; column++) {
            const [seedX, seedY] = [column * 23 + 3, row * 22 + 60];
            const [x, y] = [seedX + 17 * (chance(seedX, seedY, 1) - 0.5) + (row & 1) * 11, seedY + 15 * (chance(seedX, seedY, 2) - 0.5)];
            const [which, dice, variant] = [chance(x, y, 3), chance(x, y, 4), Math.floor(chance(x, y, 5) * 4)];
            const inland = isle.inland(x, y);
            if (inland > 6 && inland < 25 && x < 900 && gloomAt(x, y) > 0.4 && which < 0.5) toys.put(dice < 0.9 ? rock(variant) : tuft(), x, y, { size: dice < 0.9 ? 0.12 + 0.34 * dice ** 2 : 0.9, turn: which * 12, tint: dice < 0.9 ? pick(["#6b5b60", "#8a7a7c", "#574b50"], dice) : "#7fa24b" });
            if (inland < 24 || !isOff(taken, x, y) || lakeAt(x, y) < 26) continue;
            const [turn, tone, leaning, grown] = [chance(x, y, 6) * 6.3, (variant / 4 + Math.round(chance(x, y, 7))) / 2, (chance(x, y, 8) - 0.5) * 0.18, 0.8 + 0.42 * chance(x, y, 9)];
            const low = () => isle.isClear(x, y, 13, 12);
            const tall = (reach: number, high: number) => isOff(shown, x, y) && isle.isClear(x, y, reach, high);
            const sprout = (thick: number) => low() && which < thick && toys.put(tuft(), x, y, { size: 0.9 + dice * 0.5, turn, tint: pick(shades.fern, tone) });
            if (ashAt(x, y) < -6) {
                if (which < 0.44 && low()) toys.put(dice < 0.8 ? rock(variant) : fern(variant), x, y, dice < 0.8 ? { size: 0.24 + 0.5 * dice ** 2, turn, tint: pick(["#8b7674", "#6f5f63", "#a0857a"], tone) } : { size: 0.42 * grown, turn, tint: "#a9b84a" });
                continue;
            }
            const isWild = wildAt(x, y) < -4 || (x > 900 && y < 230);
            if (isWild) {
                if (which < 0.62 && tall(17, 62)) toys.grow(dice < 0.55 ? tree(variant) : dice < 0.8 ? oak(variant) : palm(variant), x, y, { size: grown * 0.92, turn, tint: pick(shades.wild, tone), leaning });
                else if (low()) toys.put(dice < 0.62 ? fern(variant) : dice < 0.8 ? hibiscus(variant) : bush(variant), x, y, { size: 0.7 * grown + 0.1, turn, tint: dice < 0.62 || dice > 0.8 ? pick(shades.fern, tone) : pick(shades.bloom, tone), other: "#ffd76a" });
            } else if (homeAt(x, y) < -4) {
                if (which < 0.14 && tall(16, 62)) toys.grow(dice < 0.6 ? covePalm(variant) : palm(variant), x, y, { size: grown, turn, tint: pick(shades.palm, tone), leaning });
                else sprout(0.24);
            } else if (hotAt(x, y) < -4) {
                if (which < 0.17 && tall(16, 60)) toys.grow(dice < 0.4 ? covePalm(variant) : dice < 0.55 ? oak(variant) : palm(variant), x, y, { size: grown * 0.92, turn, tint: pick(shades.palm, tone), leaning });
                else if (which < 0.34 && low()) toys.put(dice < 0.5 ? fern(variant) : bush(variant), x, y, { size: 0.6 * grown, turn, tint: pick(shades.fern, tone) });
                else if (which < 0.54 && low()) toys.put(flower(variant), x, y, { size: 0.9 + 0.5 * dice, turn, tint: pick(shades.bloom, tone) });
                else sprout(0.78);
            } else if (inland > 40 || dice < 0.4) {
                const dark = gloomAt(x, y) > 0.5;
                if (which < (dark ? 0.16 : 0.3) && tall(16, 60)) toys.grow(dice < 0.4 ? covePalm(variant) : palm(variant), x, y, { size: grown, turn, tint: pick(shades.palm, tone), leaning });
                else if (which < 0.5 && low()) toys.put(dice < 0.5 ? fern(variant) : dice < 0.75 ? bush(variant) : hibiscus(variant), x, y, { size: 0.62 * grown, turn, tint: dice < 0.75 ? pick(shades.fern, tone) : pick(shades.bloom, tone), other: "#ffd76a" });
                else sprout(0.62);
            }
        }
};

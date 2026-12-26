import { clamp, smooth } from "../Geometry.ts";
import { mixed, sides } from "./Clay.ts";
import { blend, colourOf } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { Field } from "./Outlines.ts";
import { every, facade, luck, skin, whole } from "./Props.ts";

const shells = ["#d3a078", "#e2d1b6", "#c68f66", "#d9b48e"];
export const hensEgg = (mould: Mould, x: number, y: number, tone: number): void => mould.lathe(skin("clay", shells[tone % 4]), x, y, 0, every(15, (step) => { const turn = (step / 14) * Math.PI; return [Math.sin(turn) * 21.5 * (1 + 0.12 * Math.cos(turn)), 28 - 28 * Math.cos(turn), Math.sin(turn), -Math.cos(turn)]; }), 30);
export const eggTray = (variant: number): Mould =>
    model(`bakery eggs${variant}`, (mould) => {
        const flat = (at: number, half: number) => Math.min(1, (half - Math.abs(at)) / 9);
        mould.sheet(skin("paper", "#8693a0"), 91, 73, (across, down) => {
            const [x, y] = [(across - 0.5) * 316, (down - 0.5) * 256];
            const share = Math.max(0, Math.min(flat(x, 156), flat(y, 126)));
            return [x, y, 16 + share * (1 + 8.6 * (Math.cos((x / 60) * whole) + Math.cos((y / 60) * whole)))];
        });
        for (const way of sides) { mould.box(skin("paper", "#8693a0"), 0, way * 128, 6, 318, 5, 13, 2); mould.box(skin("paper", "#8693a0"), way * 158, 0, 6, 5, 258, 13, 2); }
        for (let egg = 0; egg < 20; egg++) {
            if (luck(egg, variant + 40) < 0.2) continue;
            mould.within(placed(moved(((egg % 5) - 2) * 60, (Math.floor(egg / 5) - 1.5) * 60, 4), spun(0.34 * (luck(egg, 1) - 0.5), 1), spun(0.24 * (luck(egg, 2) - 0.5), 0)), () => hensEgg(mould, 0, 0, Math.floor(luck(egg, variant + 3) * 4)));
        }
    });

export const flourSack = (): Mould =>
    model("bakery sack", (mould) => {
        const canvas = skin("cloth", "#c3ad86");
        const wavy = (turn: number, up: number) => 1 + 0.03 * Math.sin(turn * 7 + up * 5) + 0.02 * Math.sin(turn * 4 - up * 9);
        const ringed = (up: number, reach: number): Vec[] => every(49, (step) => { const turn = (step / 48) * whole; const far = reach * wavy(turn, up); return [Math.cos(turn) * far, Math.sin(turn) * far * 0.84, up * 128 + 3 * Math.sin(turn * 5) * up]; });
        const reachAt = (up: number) => 70 + 16 * Math.sin(Math.PI * Math.min(1, up * 0.86 + 0.1)) - 9 * up;
        mould.sheet(canvas, 73, 26, (across, down) => {
            const [turn, up] = [across * whole, 1 - down];
            const reach = reachAt(up) * wavy(turn, up);
            return [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.84, up * 128];
        }, -1);
        for (const up of [0.36, 0.42, 0.52]) mould.tube(skin("cloth", "#4f7390"), ringed(up, reachAt(up) - 0.6).map(([x, y, z]): Vec => [x, y, z]), up > 0.5 ? 4 : 2.4, 6);
        mould.tube(canvas, ringed(1, 72), (share) => 11 + 2 * Math.sin(share * whole * 6), 12);
        mould.blob(skin("cotton", "#e6d9bf"), 0, 0, 104, 68, 58, 26, 0.1, 5, 2.2, 40);
        mould.within(placed(moved(4, 2, 136), spun(-2.5), spun(0.5, 1)), () => {
            mould.within(spun(Math.PI / 2, 1), () => mould.lathe(skin("wood", "#a87645"), 0, 0, 0, eased([[0, -30], [20, -26], [25, 34], [22, 34], [17, -20], [0, -23]], [0, 8, 1.4, 1.4, 6, 0]), 26, Math.PI));
            mould.tube(skin("wood", "#8f5f36"), [[-26, 0, 0], [-58, 0, 5], [-88, 0, 4]], (share) => 6 + 3.4 * share, 12);
        });
    });

export const bakersPin = (): Mould =>
    model("bakery pin", (mould) => mould.within(placed(moved(0, 0, 37), spun(Math.PI / 2, 1)), () => {
        mould.lathe(skin("wood", "#c39461"), 0, 0, -146, eased([[0, 0], [31, 0], [35, 8], [35, 284], [31, 292], [0, 292]], [0, 5, 8, 8, 5, 0]), 44);
        for (const way of sides) mould.within(placed(moved(0, 0, way * 146), sized(1, 1, way)), () => mould.lathe(skin("wood", "#83512f"), 0, 0, 0, eased([[0, 0], [9, 0], [10, 8], [15, 20], [15, 52], [10, 64], [0, 66]], [0, 1, 4, 10, 10, 6, 0]), 24));
    }));

export const risingBowl = (): Mould =>
    model("bakery bowl", (mould) => {
        mould.lathe(skin("enamel", "#3f6880"), 0, 0, 0, eased([[0, 0], [70, 0], [104, 30], [122, 84], [126, 92], [118, 92], [110, 60]], [0, 6, 26, 6, 3, 3, 0]), 64);
        const [stripes, wide] = [31, 11.6];
        const lines = every(stripes * 3, (line) => (Math.floor(line / 3) - stripes / 2 + [0.04, 0.5, 0.96][line % 3]) * wide);
        const upAt = (x: number, y: number): Vec => {
            const [far, turn] = [Math.hypot(x, y) || 1, Math.atan2(y, x)];
            const fall = Math.max(0, far - 124);
            const reach = Math.min(far, 124 + Math.min(fall, 80) * 0.4 + Math.max(0, fall - 80) * 0.9) + Math.min(fall, 60) * 0.12 * Math.sin(turn * 11 + 1);
            return [(x / far) * reach, (y / far) * reach, Math.max(3 + 2 * Math.sin(turn * 9), 95 + 34 * Math.cos((Math.min(1, far / 124) * Math.PI) / 2) ** 0.8 - fall * 1.12 + 1.6 * Math.sin(turn * 5 + far * 0.05))];
        };
        const [plain, once, twice] = ["#dccfb4", "#c5837a", "#a83f42"].map(colourOf);
        mould.wear(skin("cloth", "#ffffff"));
        mould.weave(lines.length, lines.length, (column, row) => {
            const [x, y] = [lines[column], lines[row]];
            const [here, east, south] = [upAt(x, y), upAt(x + 2, y), upAt(x, y + 2)];
            const [a, b] = [here.map((at, axis) => east[axis] - at), here.map((at, axis) => south[axis] - at)];
            mould.dye([plain, once, twice][(Math.floor(column / 3) % 2) + (Math.floor(row / 3) % 2)]);
            mould.corner(...here, a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
        });
    });

export const breadPeel = (): Mould =>
    model("bakery peel", (mould) => mould.slab({ ...skin("wood", "#b8894f"), along: 1 }, [softly([[-84, -104], [84, -104], [92, 40], [40, 96], [15, 118], [13, 640], [-13, 640], [-15, 118], [-40, 96], [-92, 40]], [16, 16, 30, 24, 14, 6, 6, 14, 24, 30], true)], 0, 9, 3.4, 3));

const clays = ["#a4583f", "#93503a", "#b0664a", "#87483a"];
export const ovenMouth = { half: 112, spring: 76, mantel: 342 };
export const brickOven = (): Mould =>
    model("bakery oven", (mould) => {
        const { half, spring, mantel } = ovenMouth;
        const body = skin("clay", "#6f5a4d");
        mould.box(skin("clay", "#33241f"), 0, -108, 0, 2 * half + 40, 215, 9, 2);
        for (const way of sides) mould.box(body, way * 230, -116, 0, 230, 226, 336, 4);
        mould.box(body, 0, -116, 192, 300, 226, 144, 4);
        mould.box(skin("clay", "#a68a70"), 0, -118, 330, 660, 200, 260, 10);
        for (const [column, row] of [[-5.4, 0], [-4.4, 0], [-4.9, 1], [-3.9, 1], [-4.5, 2], [3.2, 1], [4.2, 1], [3.7, 2]]) mould.box(skin("stone", clays[Math.abs(Math.round(column + row)) % 4]), column * 58, -20, 352 + row * 26, 54, 8, 22, 3);
        facade(mould, 0, -3, 0, () => {
            const arch: Flat[] = [...every(21, (step): Flat => [-Math.cos((step / 20) * Math.PI) * half, -spring - Math.sin((step / 20) * Math.PI) * half]), [half, 0], [-half, 0]];
            mould.slab(skin("clay", "#5f4c42"), [[[-345, 0], [345, 0], [345, -337.4], [-345, -337.4]], arch], -30, 32, 2);
            for (let row = 0; row < 13; row++) {
                const up = 13 + row * 26;
                const clear = up < spring ? half + 36 : Math.sqrt(Math.max(0, (half + 33) ** 2 - (up - spring) ** 2));
                for (let brick = -7; brick < 7; brick++) {
                    const from = brick * 60 + (row % 2) * 30;
                    const [left, right] = !clear ? [from, from + 56] : from + 28 > 0 ? [Math.max(from, clear), from + 56] : [from, Math.min(from + 56, -clear)];
                    if (right - left < 9 || Math.abs(left + right) > 680) continue;
                    mould.box(skin("stone", clays[Math.floor(luck(row, brick + 9) * 4)]), (left + right) / 2, -up, 0, right - left, 22, 5 + 2 * luck(brick, row), 3.4);
                }
            }
            for (let wedge = 0; wedge < 13; wedge++) {
                const [turn, isKey] = [((wedge + 0.5) / 13) * Math.PI, wedge === 6];
                mould.within(placed(moved(-Math.cos(turn) * (half + 17), -spring - Math.sin(turn) * (half + 17)), spun(turn)), () => mould.box(skin("stone", isKey ? "#c9a27c" : clays[wedge % 3]), 0, 0, 0, isKey ? 44 : 34, 29, 11, 4));
            }
            for (const way of sides) for (let block = 0; block < 3; block++) mould.box(skin("stone", clays[(block + 1) % 3]), way * (half + 17), -13 - block * 25, 0, 34, 23, 10, 4);
        });
        mould.box(skin("stone", "#8b7a6c"), 0, 24, 0, 330, 52, 13, 5);
        mould.box(skin("wood", "#6a4530"), 0, 4, mantel - 26, 700, 34, 26, 5);
        for (let coal = 0; coal < 78; coal++) {
            const isHot = luck(coal, 3) < 0.56;
            mould.blob(isHot ? { kind: "glow", colour: luck(coal, 4) < 0.5 ? "#8f2c00" : "#c25a00", glow: 0.22 } : skin("clay", "#4a322a"), (luck(coal, 1) - 0.5) * 2.04 * half, -142 + 62 * luck(coal, 2), 12 + 8 * luck(coal, 5), 9 + 6 * luck(coal, 6), 7 + 5 * luck(coal, 7), 6 + 4 * luck(coal, 8), 0.24, coal, 2, 9);
        }
    });

export const benchTop = (mould: Mould, top: number, tones: readonly [string, string]): void => {
    for (let row = 0, y = top; y < 1190; row++) {
        const deep = 116 + 36 * luck(row, 1);
        for (let piece = 0, x = -90 - 500 * luck(row, 2); x < 2010; piece++) {
            const long = 820 + 420 * luck(row, piece + 3);
            mould.box(skin("wood", mixed(...tones, luck(row, piece + 7))), x + long / 2, y + deep / 2, -16, long - 1.4, deep - 1.4, 16, 1.2);
            x += long;
        }
        y += deep;
    }
};

type Loops = readonly (readonly Flat[])[];
interface Tray {
    readonly left: number;
    readonly top: number;
    readonly columns: number;
    readonly rows: number;
}
const crumb = 4;
const awayFrom = ({ left, top, columns, rows }: Tray, loops: Loops, far: number): Float32Array => {
    const field = new Field(left, top, (columns - 1) * crumb, (rows - 1) * crumb, crumb, far);
    for (const loop of loops) loop.forEach((from, index) => field.near(from, loop[(index + 1) % loop.length], far));
    return field.far;
};
const lineAt = ({ left, top, columns, rows }: Tray, field: Float32Array, level: number): Flat[][] => {
    const next = new Map<number, number>();
    for (let row = 0; row < rows - 1; row++) for (let column = 0; column < columns - 1; column++) {
        const node = row * columns + column;
        const isIn = [node, node + 1, node + columns + 1, node + columns].map((corner) => field[corner] > level);
        if (isIn.every((is) => is === isIn[0])) continue;
        const sides = [node * 2, node * 2 + 3, (node + columns) * 2, node * 2 + 1];
        for (let side = 0; side < 4; side++) if (!isIn[side] && isIn[(side + 1) % 4]) {
            let out = side + 1;
            while (isIn[(out + 1) % 4]) out++;
            next.set(sides[side], sides[out % 4]);
        }
    }
    const loops: Flat[][] = [];
    for (const start of next.keys()) {
        const loop: Flat[] = [];
        for (let side = start; next.has(side); ) {
            const [node, isDown] = [side >> 1, side & 1];
            const share = (level - field[node]) / (field[node + (isDown ? columns : 1)] - field[node]);
            loop.push([left + ((node % columns) + (isDown ? 0 : share)) * crumb, top + (Math.floor(node / columns) + (isDown ? share : 0)) * crumb]);
            const after = next.get(side)!;
            next.delete(side);
            side = after;
        }
        if (loop.length > 5) loops.push(loop);
    }
    return loops;
};

export const pastry = (mould: Mould, loops: Loops, [crust, edge, top]: readonly string[], within = 0): { filling: Loops; piping: Loops } => {
    const [wide, soft] = [22, 11];
    const spots = loops.flat();
    const [low, high] = [Math.min, Math.max].map((most) => ([0, 1] as const).map((axis) => most(...spots.map((spot) => spot[axis]))));
    const tray: Tray = { left: low[0] - crumb * 2.5, top: low[1] - crumb * 2.5, columns: Math.ceil((high[0] - low[0]) / crumb) + 6, rows: Math.ceil((high[1] - low[1]) / crumb) + 6 };
    const { columns, rows } = tray;
    const inside = awayFrom(tray, loops, wide + soft + 90);
    for (let row = 0; row < rows; row++) {
        const y = tray.top + row * crumb + 0.013;
        const crossed = loops.flatMap((loop) => loop.flatMap(([fromX, fromY], index) => { const [toX, toY] = loop[(index + 1) % loop.length]; return fromY > y === toY > y ? [] : [fromX + ((toX - fromX) * (y - fromY)) / (toY - fromY)]; })).sort((one, other) => one - other);
        for (let [column, past] = [0, 0]; column < columns; column++) {
            while (crossed[past] < tray.left + column * crumb) past++;
            if (past % 2 === 0) inside[row * columns + column] *= -1;
        }
    }
    const seen = new Uint8Array(columns * rows);
    for (let start = 0; start < seen.length; start++) {
        if (seen[start] || inside[start] < wide + soft) continue;
        const patch = [start];
        seen[start] = 1;
        for (const node of patch) for (const next of [node - 1, node + 1, node - columns, node + columns]) if (!seen[next] && inside[next] >= wide + soft) { seen[next] = 1; patch.push(next); }
        if (patch.length < 40) for (const node of patch) inside[node] = wide + soft - 0.1;
    }
    const outside = awayFrom(tray, lineAt(tray, inside, wide + soft), wide * 1.4 + soft);
    let filled = inside.map((deep, node) => (deep <= 0 ? -wide : deep >= wide + soft ? deep - wide : soft - outside[node]));
    for (let pass = 0; pass < 3; pass++) filled = filled.map((deep, node, before) => (inside[node] <= 0 ? deep : (2 * deep + before[node - 1] + before[node + 1] + before[node - columns] + before[node + columns]) / 6));
    const shares = inside.map((deep, node) => (deep <= 0 ? deep / wide : deep / (deep + Math.max(0, -filled[node]))));
    const [foot, level, crest] = [-12, 2, 15];
    const [dark, light, inner] = [crust, edge, top].map(colourOf);
    const across = (field: Float32Array, node: number): Flat => [(field[node + 1] - field[node - 1]) / (2 * crumb), (field[node + columns] - field[node - columns]) / (2 * crumb)];
    const laid = (field: Float32Array, cornerAt: (node: number, x: number, y: number) => void, rimAt: (node: number, x: number, y: number, isOuter: boolean) => void): void => {
        const corners = new Map<number, number>();
        const spotOf = (node: number): Flat => [tray.left + (node % columns) * crumb, tray.top + Math.floor(node / columns) * crumb];
        const once = (key: number, make: () => void): number => {
            const known = corners.get(key) ?? mould.corners;
            if (known === mould.corners) make();
            corners.set(key, known);
            return known;
        };
        const cutAt = (node: number, other: number) => once((Math.min(node, other) + 1) * columns * rows + Math.max(node, other), () => {
            const [[x, y], [toX, toY], share] = [spotOf(node), spotOf(other), field[node] / (field[node] - field[other])];
            rimAt(node, x + (toX - x) * share, y + (toY - y) * share, inside[other] <= 0);
        });
        for (let row = 0; row < rows - 1; row++) for (let column = 0; column < columns - 1; column++) {
            const node = row * columns + column;
            for (const three of [[node, node + 1, node + columns], [node + 1, node + columns + 1, node + columns]]) {
                if (three.every((one) => field[one] <= 0)) continue;
                const line = three.flatMap((one, place) => {
                    const [other, isIn] = [three[(place + 1) % 3], field[one] > 0];
                    return [...(isIn ? [once(one, () => cornerAt(one, ...spotOf(one)))] : []), ...(isIn === field[other] > 0 ? [] : [isIn ? cutAt(one, other) : cutAt(other, one)])];
                });
                for (let place = 2; place < line.length; place++) mould.face(line[0], line[place - 1], line[place]);
            }
        }
    };
    mould.wear(skin("clay", crust));
    laid(inside.map((deep, node) => Math.min(deep, -filled[node])), (node, x, y) => {
        const [[wayX, wayY], share] = [across(shares, node), shares[node]];
        const [bend, from] = [2 * share - 1, share < 0.5 ? foot : level];
        const round = Math.sqrt(Math.max(0.05, 1 - bend * bend));
        const steep = (-2 * bend * (crest - from)) / round;
        mould.dye(blend(dark, light, smooth(clamp((share - 0.2) / 0.6, 0, 1))));
        mould.corner(x, y, from + (crest - from) * round, -steep * wayX, -steep * wayY, 1);
    }, (node, x, y, isOuter) => {
        const [wayX, wayY] = across(isOuter ? inside : filled, node);
        mould.dye(isOuter ? dark : light);
        mould.corner(x, y, isOuter ? foot : level, isOuter ? -wayX : wayX, isOuter ? -wayY : wayY, 0.4);
    });
    mould.dye(inner);
    laid(filled, (node, x, y) => void mould.corner(x, y, level + 3 * (1 - Math.exp(-filled[node] / 40)), 0, 0, 1), (_, x, y) => void mould.corner(x, y, level, 0, 0, 1));
    return { filling: lineAt(tray, filled, within), piping: lineAt(tray, filled, -5) };
};

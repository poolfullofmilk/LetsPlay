import type { BySlot, Point, Positions } from "../Contract.ts";
import { apart } from "../Geometry.ts";
import { lookOf, trace } from "../Players.ts";
import { alpha, drawGlow, drawLayer } from "../Theme.ts";
import { mixed } from "./Clay.ts";

type Paint = CanvasRenderingContext2D;
interface WallGrid {
    top: number;
    cell: number;
    columns: number;
}
interface Trails {
    goAt: number;
    trails: { [slot: number]: BySlot };
    out: { [slot: number]: number | undefined };
}
type Box = readonly [left: number, upper: number, right: number, lower: number];
interface Spot extends Point {
    far: number;
}
interface Line {
    spots: Spot[];
    held: Point[];
    isOut: boolean;
}

const [spotEvery, longest, holdBack, missedFor, lateBy, bucketFor] = [14, 24, 18, 150, 100, 60];
const lines = new Map<number, Line>();
const torn = new Map<number, Box>();
const seen = { goAt: NaN, at: 0, turn: 0 };

const tear = (slot: number, spots: readonly Point[]): void => {
    const [left, upper, right, lower] = torn.get(slot) ?? [Infinity, Infinity, -Infinity, -Infinity];
    const [across, down] = [spots.map(({ x }) => x), spots.map(({ y }) => y)];
    torn.set(slot, [Math.min(left, ...across), Math.min(upper, ...down), Math.max(right, ...across), Math.max(lower, ...down)]);
    seen.turn++;
};
const add = (slot: number, { spots }: Line, { x, y }: Point): void => {
    const last = spots.at(-1);
    const long = last ? apart(last, { x, y }) : 0;
    const count = Math.max(1, Math.ceil(long / longest));
    for (let part = 1; part <= count; part++) spots.push(last ? { x: last.x + ((x - last.x) * part) / count, y: last.y + ((y - last.y) * part) / count, far: last.far + (long * part) / count } : { x, y, far: 0 });
    tear(slot, spots.slice(-count - 3));
};
const spotsIn = ({ top, cell, columns }: WallGrid, trail: BySlot, from: number, until: number): Point[] => {
    const sums: (Point & { count: number })[] = [];
    for (const key in trail) {
        const [spot, at] = [Number(key), trail[key]];
        if (at <= from || at > until) continue;
        const sum = (sums[Math.floor(at / bucketFor)] ??= { x: 0, y: 0, count: 0 });
        sum.x += ((spot % columns) + 0.5) * cell;
        sum.y += top + (Math.floor(spot / columns) + 0.5) * cell;
        sum.count++;
    }
    const spots = sums.filter(Boolean).map(({ x, y, count }) => ({ x: x / count, y: y / count }));
    return spots.map((spot, place) => {
        const [before, after] = [spots[place - 1] ?? spot, spots[place + 1] ?? spot];
        return { x: (before.x + spot.x * 2 + after.x) / 4, y: (before.y + spot.y * 2 + after.y) / 4 };
    });
};
const end = (grid: WallGrid, slot: number, line: Line, trail: BySlot): void => {
    line.isOut = true;
    const last = spotsIn(grid, trail, Math.max(...Object.values(trail)) - bucketFor / 2, Infinity).at(-1);
    if (!last) return;
    const { spots, held } = line;
    while (spots.length > 1 && apart(spots.at(-2)!, last) < apart(spots.at(-1)!, last)) {
        tear(slot, spots.slice(-4));
        spots.pop();
    }
    for (const spot of [...held, last]) if (!spots.length || apart(spot, last) < apart(spots.at(-1)!, last) - 6) add(slot, line, spot);
};
const note = (grid: WallGrid, { goAt, trails, out }: Trails, positions: Positions | undefined, now: number): number => {
    const isNew = seen.goAt !== goAt;
    if (isNew) lines.clear();
    const before = isNew ? -1 : seen.at - goAt;
    const isMissed = isNew || Math.abs(now - seen.at) > missedFor;
    Object.assign(seen, { goAt, at: now });
    for (const key in trails) {
        const slot = Number(key);
        const line = lines.get(slot) ?? { spots: [], held: [], isOut: false };
        lines.set(slot, line);
        if (line.isOut) continue;
        if (isMissed) for (const spot of [...line.held.splice(0), ...spotsIn(grid, trails[slot], before, now - goAt - lateBy)]) add(slot, line, spot);
        if (out[slot] !== undefined) {
            end(grid, slot, line, trails[slot]);
            continue;
        }
        const at = positions?.[slot];
        if (!at || now < goAt) continue;
        const last = line.held.at(-1) ?? line.spots.at(-1);
        if (!last || apart(at, last) >= spotEvery) line.held.push({ x: at.x, y: at.y });
        while (line.held.length && apart(at, line.held[0]) >= holdBack) add(slot, line, line.held.shift()!);
    }
    return seen.turn;
};

const [half, wallHigh, markEvery, halo, near, tornReach] = [20, 12, 116, 56, 90, 66];
const tonesOf = new Map<string, { deep: string; edge: string; face: string; light: string; crest: string }>();
const wallTones = (colour: string) => {
    const known = tonesOf.get(colour) ?? { deep: mixed(colour, "#0b1238", 0.52), edge: mixed(colour, "#14205e", 0.2), face: mixed(colour, "#ffffff", 0.06), light: mixed(colour, "#ffffff", 0.34), crest: mixed(colour, "#ffffff", 0.66) };
    tonesOf.set(colour, known);
    return known;
};
interface Bend extends Spot {
    across: number;
    down: number;
}
const bendsOf = (spots: readonly Spot[]): Bend[] => {
    const soft = spots.map(({ x, y, far }, place) => {
        const [before, after] = [spots[place - 1] ?? spots[place], spots[place + 1] ?? spots[place]];
        return { x: (before.x + x * 2 + after.x) / 4, y: (before.y + y * 2 + after.y) / 4, far };
    });
    return soft.map((spot, place) => {
        const [before, after] = [soft[place - 1] ?? spot, soft[place + 1] ?? spot];
        const long = apart(before, after) || 1;
        return { ...spot, across: (after.y - before.y) / long, down: (before.x - after.x) / long };
    });
};
const runsIn = (spots: readonly Spot[], [left, upper, right, lower]: Box): Spot[][] => {
    const runs: Spot[][] = [];
    let isNear = false;
    for (const spot of spots) {
        const was = isNear;
        isNear = spot.x > left - near && spot.x < right + near && spot.y > upper - near && spot.y < lower + near;
        if (isNear && !was) runs.push([]);
        if (isNear) runs.at(-1)!.push(spot);
    }
    return runs.filter(({ length }) => length > 1);
};
const outline = (layer: Paint, bends: readonly Bend[], down: number): void => {
    const last = bends.length - 1;
    layer.beginPath();
    for (const side of [1, -1]) {
        const at = (place: number): Point => {
            const bend = bends[side > 0 ? place : last - place];
            return { x: bend.x + bend.across * half * side, y: bend.y + bend.down * half * side + down };
        };
        if (side > 0) layer.moveTo(at(0).x, at(0).y);
        for (let place = 1; place < last; place++) {
            const [spot, next] = [at(place), at(place + 1)];
            layer.quadraticCurveTo(spot.x, spot.y, (spot.x + next.x) / 2, (spot.y + next.y) / 2);
        }
        const tip = bends[side > 0 ? last : 0];
        const turn = Math.atan2(tip.down * side, tip.across * side);
        layer.arc(tip.x, tip.y + down, half, turn, turn + Math.PI);
    }
};
const middle = (layer: Paint, bends: readonly Bend[], down: number): void => {
    layer.beginPath();
    layer.moveTo(bends[0].x, bends[0].y + down);
    for (let place = 1; place < bends.length; place++) {
        const [spot, next] = [bends[place], bends[place + 1] ?? bends[place]];
        layer.quadraticCurveTo(spot.x, spot.y + down, (spot.x + next.x) / 2, (spot.y + next.y) / 2 + down);
    }
};
const drawWalls = (layer: Paint, box: Box): void => {
    const walls = [...lines].flatMap(([slot, { spots }]) => runsIn(spots, box).map((run) => ({ look: lookOf(slot), bends: bendsOf(run) })));
    const stroke = (tone: string, wide: number) => {
        layer.strokeStyle = tone;
        layer.lineWidth = wide;
        layer.stroke();
    };
    layer.lineJoin = "round";
    layer.lineCap = "round";
    layer.globalAlpha = 0.6;
    for (const { look, bends } of walls) for (const { x, y, far } of bends) if (Math.floor(far / 30) !== Math.floor((far - spotEvery) / 30)) drawGlow(layer, x, y + 6, halo, look.colour);
    layer.globalAlpha = 0.24;
    for (const { look, bends } of walls) {
        outline(layer, bends, wallHigh);
        layer.fillStyle = look.colour;
        layer.fill();
    }
    layer.globalAlpha = 1;
    for (const { look, bends } of walls) {
        const { deep, edge, face, light, crest } = wallTones(look.colour);
        layer.save();
        outline(layer, bends, 0);
        layer.clip();
        layer.fillStyle = deep;
        layer.fill();
        stroke(alpha(look.colour, 0.5), 8);
        outline(layer, bends, -wallHigh);
        layer.fillStyle = edge;
        layer.fill();
        middle(layer, bends, -wallHigh / 2);
        for (const [tone, wide] of [[alpha(face, 0.55), 31], [alpha(face, 0.7), 25], [alpha(light, 0.4), 19]] as const) stroke(tone, wide);
        outline(layer, bends, -wallHigh);
        stroke(alpha(crest, 0.9), 3);
        outline(layer, bends, 0);
        stroke(alpha(crest, 0.6), 3);
        layer.restore();
        middle(layer, bends, -wallHigh / 2);
        for (const [wide, strength] of [[13, 0.22], [8, 0.34], [4, 0.96]]) stroke(alpha("#ffffff", strength), wide);
        layer.fillStyle = "rgba(20,22,44,.92)";
        layer.beginPath();
        for (const [place, { x, y, far }] of bends.entries()) if (place && Math.floor((far - 60) / markEvery) !== Math.floor((bends[place - 1].far - 60) / markEvery)) trace(layer, look.shape, x, y - wallHigh / 2, 8);
        layer.fill();
    }
};
const mendWalls = (layer: Paint, [left, upper, right, lower]: Box): void => {
    const { a: scale } = layer.getTransform();
    const [x, y, endX, endY] = [Math.floor((left - tornReach) * scale), Math.floor((upper - tornReach) * scale), Math.ceil((right + tornReach) * scale), Math.ceil((lower + tornReach) * scale)];
    layer.save();
    layer.resetTransform();
    layer.beginPath();
    layer.rect(x, y, endX - x, endY - y);
    layer.clip();
    layer.clearRect(x, y, endX - x, endY - y);
    layer.scale(scale, scale);
    drawWalls(layer, [x / scale, y / scale, endX / scale, endY / scale]);
    layer.restore();
};
export const drawLightWalls = (context: Paint, role: string, grid: WallGrid, view: Trails, positions: Positions | undefined, now: number): void => {
    const all: Box = [0, 0, 1920, 1080];
    drawLayer(context, role, `${view.goAt} ${note(grid, view, positions, now)}`, (layer) => {
        drawWalls(layer, all);
        torn.clear();
    }, null, (layer, before) => {
        if (Number(before.split(" ")[0]) === view.goAt) for (const box of torn.values()) mendWalls(layer, box);
        else {
            layer.clearRect(...all);
            drawWalls(layer, all);
        }
        torn.clear();
    });
};
export const tipOf = (slot: number): Point | undefined => lines.get(slot)?.spots.at(-1);

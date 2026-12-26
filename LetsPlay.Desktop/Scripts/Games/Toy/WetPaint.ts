import { outlinesOf, traceSoft } from "../Outline.ts";
import { lookOf, trace } from "../Players.ts";
import { boardHeight, boardWidth } from "../Theme.ts";
import type { Diorama } from "./Diorama.ts";
import type { Flat } from "./Mould.ts";
import { rgbaOf } from "./Mould.ts";
import { Outlines, thinned } from "./Outlines.ts";
import { luck } from "./Props.ts";
import type { Wanted } from "./Toys.ts";
import { isKept, keepToys, stillOf } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;
interface PaintField {
    columns: number;
    rows: number;
    cell: number;
    top: number;
    owned: Int8Array;
    fresh: Int8Array;
}

const quarters: readonly Flat[] = [[-1, -1], [0, -1], [0, 0], [-1, 0]];
const outlinesFor = (mask: number): Flat[][] => {
    const path = new Outlines();
    const cells = quarters.flatMap(([x, y], place) => ((mask >> place) & 1 ? [[[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(([across, down]): Flat => [across * 44, down * 44])] : []));
    for (const corners of outlinesOf(cells)) traceSoft(path, corners, 16);
    return path.loops.map(({ spots }) => thinned(spots));
};
const laid = (colour: string, mask: number) => ({ loose }: Diorama): void => { for (const loop of outlinesFor(mask)) loose.slab({ kind: "glow", colour }, [loop], 0, 1, 1, 1, false); };
const dried = (colour: string): string => `rgb(${rgbaOf(colour).slice(0, 3).map((tone, at) => Math.max(0, Math.round((tone * 219 - [30, 35, 39][at]) / 0.77))).join()})`;

export const keepPaint = (context: Paint, slots: readonly number[]): boolean => {
    const scale = context.canvas.width / boardWidth;
    const side = (2 * Math.ceil(22 * scale) - 0.001) / scale;
    const tile = (key: string, build: Wanted["build"]): Wanted => ({ key: `paint ${key}`, box: [side, side], floats: true, build });
    return keepToys(context, [1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14, 15].flatMap((mask) => slots.map((slot) => lookOf(slot).colour).flatMap((colour) => [
        tile(`wet ${colour} ${mask}`, laid(colour, mask)),
        tile(`dry ${colour} ${mask}`, laid(dried(colour), mask)),
    ])), 1, true);
};

const weave = 240;
let linen: CanvasPattern | null = null;
const linenOf = (layer: Paint): CanvasPattern => {
    if (linen) return linen;
    const cloth = new OffscreenCanvas(weave, weave);
    const thread = cloth.getContext("2d")!;
    for (let at = 0; at < weave; at += 2) {
        for (const isAcross of [true, false]) {
            const start = weave * luck(at, isAcross ? 1 : 2);
            for (let from = 0, part = 0; from < weave; part++) {
                const [long, tone] = [Math.min(weave - from, 24 + 70 * luck(at + part * 7, isAcross ? 3 : 4)), luck(at * 3 + part, isAcross ? 5 : 6) - 0.5];
                thread.fillStyle = `rgba(${tone < 0 ? "20,16,30" : "255,250,240"},${Math.abs(tone) * 0.13})`;
                for (const along of [start + from, start + from - weave]) thread.fillRect(isAcross ? along : at, isAcross ? at : along, isAcross ? long : 2, isAcross ? 2 : long);
                from += long;
            }
        }
    }
    return (linen = layer.createPattern(cloth, "repeat")!);
};

const count = [0, 1, 1, 2];
const southOf = (mask: number): number => count[mask >> 2] - count[mask & 3];
const groupsOf = (cells: readonly number[], ownerAt: (cell: number) => number | undefined): (readonly [owner: number, mask: number])[] => {
    const masks = new Map<number, number>();
    for (const [place, cell] of cells.entries()) {
        const owner = ownerAt(cell) ?? -1;
        if (owner >= 0) masks.set(owner, (masks.get(owner) ?? 0) | (1 << place));
    }
    return [...masks].flatMap(([owner, mask]) => (mask === 5 || mask === 10 ? [mask & 3, mask & 12] : [mask]).map((part) => [owner, part] as const)).sort(([, one], [, other]) => southOf(one) - southOf(other));
};

export const layPaint = (layer: Paint, { columns, rows, cell, top, owned, fresh }: PaintField, changed: readonly number[]): void => {
    const { a: scale } = layer.getTransform();
    const wide = columns + 1;
    const torn = changed.flatMap((index) => {
        const [column, row] = [index % columns, Math.floor(index / columns)];
        return (column + row) % 2 ? [index] : [index, ...(column ? [index - 1] : []), ...(column < columns - 1 ? [index + 1] : []), ...(row ? [index - columns] : []), ...(row < rows - 1 ? [index + columns] : [])];
    });
    const corners = new Set(torn.flatMap((index) => { const corner = index + Math.floor(index / columns); return [corner, corner + 1, corner + wide, corner + wide + 1]; }));
    const spots = [...corners].map((corner) => {
        const [column, row] = [corner % wide, Math.floor(corner / wide)];
        const [left, right, up, down] = [(column - 0.5) * cell, (column + 0.5) * cell, top + (row - 0.5) * cell, top + (row + 0.5) * cell].map((edge) => Math.round(edge * scale));
        const cells = quarters.map(([x, y]) => (column + x < 0 || column + x >= columns || row + y < 0 || row + y >= rows ? -1 : (row + y) * columns + column + x));
        return { left, up, across: right - left, deep: down - up, x: Math.round(column * cell * scale), y: Math.round((top + row * cell) * scale), cells };
    });
    type Spot = (typeof spots)[number];
    const show = (key: string, mask: number, { left, up, across, deep, x, y }: Spot) => {
        const still = stillOf(layer, `paint ${key} ${mask}`);
        if (!still || !isKept(still)) return;
        const grown = still.dense / scale;
        layer.drawImage(still.sheet, still.left + still.wide / 2 + (left - x) * grown, still.top + still.tall / 2 + (up - y) * grown, across * grown, deep * grown, left, up, across, deep);
    };
    layer.save();
    layer.resetTransform();
    layer.imageSmoothingEnabled = false;
    layer.globalAlpha = 0.72;
    for (const spot of spots) {
        layer.clearRect(spot.left, spot.up, spot.across, spot.deep);
        for (const [owner, mask] of groupsOf(spot.cells, (cell) => owned[cell])) show(`dry ${lookOf(owner).colour}`, mask, spot);
        for (const [owner, mask] of groupsOf(spot.cells, (cell) => fresh[cell])) show(`wet ${lookOf(owner).colour}`, mask, spot);
    }
    layer.globalAlpha = 1;
    layer.beginPath();
    for (const { left, up, across, deep } of spots) layer.rect(left, up, across, deep);
    layer.clip();
    layer.scale(scale, scale);
    layer.globalCompositeOperation = "source-atop";
    layer.fillStyle = linenOf(layer);
    layer.fillRect(0, 0, boardWidth, boardHeight);
    layer.globalCompositeOperation = "source-over";
    layer.fillStyle = "rgba(16,18,26,.5)";
    layer.beginPath();
    for (const index of new Set(spots.flatMap(({ cells }) => cells))) {
        const owner = owned[index] ?? -1;
        if (owner < 0) continue;
        const [column, row] = [index % columns, Math.floor(index / columns)];
        const isJoined = (column > 0 && owned[index - 1] === owner) || (column < columns - 1 && owned[index + 1] === owner) || owned[index - columns] === owner || owned[index + columns] === owner;
        if ((column + row) % 2 === 0 || !isJoined) trace(layer, lookOf(owner).shape, (column + 0.5) * cell, top + (row + 0.5) * cell, 6.5);
    }
    layer.fill();
    layer.restore();
};

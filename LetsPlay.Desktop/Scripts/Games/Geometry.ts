import type { Point, Rectangle } from "./Contract.ts";
import { boardHeight, boardWidth, hudHeight } from "./Theme.ts";

export const apart = (one: Point, other: Point): number => Math.hypot(one.x - other.x, one.y - other.y);

export const clamp = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), high);

export const fenceOf = (top: number, bottom: number, left = 0, right: number = boardWidth): Rectangle[] =>
    [
        { x: 0, y: 0, width: boardWidth, height: top },
        { x: 0, y: bottom, width: boardWidth, height: boardHeight - bottom },
        { x: 0, y: 0, width: left, height: boardHeight },
        { x: right, y: 0, width: boardWidth - right, height: boardHeight },
    ].filter((wall) => wall.width > 0);

export const tilesOf = (left: number, top: number, size: number, columns: number, rows: number) => ({
    tileAt: (point: Point): number => {
        const [column, row] = [Math.floor((point.x - left) / size), Math.floor((point.y - top) / size)];
        return column < 0 || column >= columns || row < 0 || row >= rows ? -1 : row * columns + column;
    },
    centreOf: (tile: number): Point => ({ x: left + ((tile % columns) + 0.5) * size, y: top + (Math.floor(tile / columns) + 0.5) * size }),
});

export const inBand = (point: Point, radius: number): Point => ({
    x: Math.round(clamp(point.x, radius, boardWidth - radius)),
    y: Math.round(clamp(point.y, hudHeight + radius, boardHeight - hudHeight - radius)),
});

import type { Standing } from "./Contract.ts";
import { depths, drawShadowOf, strokes } from "./Theme.ts";

export type Shape = "circle" | "square" | "triangle" | "diamond" | "star" | "hexagon" | "plus" | "ring";

export interface Look {
    colour: string;
    shape: Shape;
}

// One Shape drawMarkers Draws, Solid Unless alpha Says Less
export interface Marker {
    slot: number;
    x: number;
    y: number;
    size: number;
    alpha?: number;
}

// Eight Colour And Shape Pairs, Never Colour Alone
export const looks: Look[] = [
    { colour: "#e69f00", shape: "circle" },
    { colour: "#56b4e9", shape: "square" },
    { colour: "#009e73", shape: "triangle" },
    { colour: "#f0e442", shape: "diamond" },
    { colour: "#d55e00", shape: "star" },
    { colour: "#cc79a7", shape: "hexagon" },
    { colour: "#f2f2f2", shape: "plus" },
    { colour: "#a78bfa", shape: "ring" },
];

// Lobby Claimed Looks By Slot, Else The Seat's Own
const claimed = new Map<number, number>();

export const useLooks = (bySlot: { [slot: number]: unknown }): void => {
    claimed.clear();
    for (const [slot, look] of Object.entries(bySlot)) if (Number.isInteger(look) && looks[look as number]) claimed.set(Number(slot), look as number);
};

export const lookOf = (slot: number): Look => looks[claimed.get(slot) ?? slot % looks.length];

// One Per Player Beaten Plus One, Ties Beat The Same
export const placementPoints = (standings: readonly Standing[]): { [slot: number]: number } => {
    const points: { [slot: number]: number } = {};
    for (const standing of standings) {
        points[standing.slot] = 1 + standings.filter((other) => other.score < standing.score).length;
    }
    return points;
};

// Highest First, For A Line In The Log
export const standingsText = (players: readonly { name: string; score: number }[]): string =>
    [...players]
        .sort((first, second) => second.score - first.score)
        .map((player) => `${player.name} ${player.score}`)
        .join(", ");

// Adds The Outline To The Current Path
export const trace = (context: CanvasRenderingContext2D, shape: Shape, x: number, y: number, size: number): void => {
    if (shape === "circle") {
        context.moveTo(x + size, y);
        context.arc(x, y, size, 0, Math.PI * 2);
    } else if (shape === "ring") {
        // A Ring Is Two Circles, The Inner One Reversed
        context.moveTo(x + size * 1.2, y);
        context.arc(x, y, size * 1.2, 0, Math.PI * 2);
        context.moveTo(x + size * 0.72, y);
        context.arc(x, y, size * 0.72, 0, Math.PI * 2, true);
    } else if (shape === "square") {
        context.roundRect(x - size * 0.82, y - size * 0.82, size * 1.64, size * 1.64, size * 0.3);
    } else if (shape === "diamond") {
        context.moveTo(x, y - size * 1.1);
        context.lineTo(x + size * 1.1, y);
        context.lineTo(x, y + size * 1.1);
        context.lineTo(x - size * 1.1, y);
        context.closePath();
    } else if (shape === "plus") {
        const arm = size * 0.38;
        const reach = size;
        context.moveTo(x - arm, y - reach);
        context.lineTo(x + arm, y - reach);
        context.lineTo(x + arm, y - arm);
        context.lineTo(x + reach, y - arm);
        context.lineTo(x + reach, y + arm);
        context.lineTo(x + arm, y + arm);
        context.lineTo(x + arm, y + reach);
        context.lineTo(x - arm, y + reach);
        context.lineTo(x - arm, y + arm);
        context.lineTo(x - reach, y + arm);
        context.lineTo(x - reach, y - arm);
        context.lineTo(x - arm, y - arm);
        context.closePath();
    } else {
        // Triangle, Star And Hexagon Are Regular Polygons
        const corners = shape === "triangle" ? 3 : shape === "star" ? 10 : 6;
        const reach = shape === "triangle" ? size * 1.2 : size * 1.05;
        for (let corner = 0; corner < corners; corner++) {
            const angle = -Math.PI / 2 + (corner * Math.PI * 2) / corners;
            const length = shape === "star" && corner % 2 ? reach * 0.5 : reach;
            const pointX = x + Math.cos(angle) * length;
            const pointY = y + Math.sin(angle) * length + (shape === "triangle" ? size * 0.2 : 0);
            if (corner === 0) context.moveTo(pointX, pointY);
            else context.lineTo(pointX, pointY);
        }
        context.closePath();
    }
};

// Soft Corners: Filled, Then Stroked Round In The Same Colour
export const drawShape = (context: CanvasRenderingContext2D, shape: Shape, x: number, y: number, size: number, colour: string, alpha = 1): void => {
    const before = context.globalAlpha;
    context.globalAlpha = before * alpha;
    context.beginPath();
    trace(context, shape, x, y, size);
    context.fillStyle = colour;
    context.fill();
    if (shape !== "circle" && shape !== "ring") {
        context.lineJoin = "round";
        context.lineWidth = size * 0.3;
        context.strokeStyle = colour;
        context.stroke();
    }
    context.globalAlpha = before;
};

// Which Way A Runner Or The Cursor Heads: A Small Soft Point Just Outside It
export const drawHeading = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, angle: number, colour: string, alpha = 1): void => {
    const before = context.globalAlpha;
    context.globalAlpha = before * alpha;
    context.beginPath();
    for (const [distance, turn] of [
        [radius + 13, 0],
        [radius + 6, 0.32],
        [radius + 6, -0.32],
    ]) context.lineTo(x + Math.cos(angle + turn) * distance, y + Math.sin(angle + turn) * distance);
    context.closePath();
    context.fillStyle = colour;
    context.fill();
    context.lineJoin = "round";
    context.lineWidth = strokes.thin;
    context.strokeStyle = colour;
    context.stroke();
    context.globalAlpha = before;
};

export const drawMarker = (context: CanvasRenderingContext2D, slot: number, x: number, y: number, size: number, alpha = 1): void => {
    const look = lookOf(slot);
    drawShape(context, look.shape, x, y, size, look.colour, alpha);
};

// Many Markers Under One Shadow, Faded Ones Without
export const drawMarkerShadows = (context: CanvasRenderingContext2D, markers: readonly Marker[]): void => {
    const solid = markers.filter((marker) => (marker.alpha ?? 1) >= 1);
    if (!solid.length) return;
    drawShadowOf(context, depths.slight, () => {
        for (const marker of solid) trace(context, lookOf(marker.slot).shape, marker.x, marker.y, marker.size);
    });
};

export const drawMarkers = (context: CanvasRenderingContext2D, markers: readonly Marker[]): void => {
    drawMarkerShadows(context, markers);
    for (const marker of markers) drawMarker(context, marker.slot, marker.x, marker.y, marker.size, marker.alpha ?? 1);
};

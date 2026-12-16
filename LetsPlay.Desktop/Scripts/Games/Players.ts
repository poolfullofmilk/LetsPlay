import type { Point, Standing } from "./Contract.ts";
import { depths, drawShadowOf, strokes } from "./Theme.ts";
import { drawFace, drawHat, hats, trails } from "./Toon.ts";
import type { Gaze } from "./Toon.ts";

export type Shape = "circle" | "square" | "triangle" | "diamond" | "star" | "hexagon" | "plus" | "ring" | "heart" | "moon";

export interface Look {
    colour: string;
    shape: Shape;

    // Places In hats And trails, 0 Is None
    hat?: number;
    trail?: number;
}

// One Shape drawMarkers Draws, Solid Unless alpha Says Less
export interface Marker {
    slot: number;
    x: number;
    y: number;
    size: number;
    alpha?: number;
    gaze?: Gaze;
}

// Ten Shapes And Ten Colours, Each Claimed Apart, A Player Never Told Apart By Colour Alone
export const playerShapes: Shape[] = ["circle", "square", "triangle", "diamond", "star", "hexagon", "plus", "ring", "heart", "moon"];
export const playerColours: string[] = ["#e69f00", "#56b4e9", "#009e73", "#f0e442", "#d55e00", "#cc79a7", "#f2f2f2", "#a78bfa", "#7bd389", "#3a7bd5"];

// A Seat's Own Pair, The Shape And Colour Of The Same Number
export const looks: Look[] = playerShapes.map((shape, index) => ({ shape, colour: playerColours[index] }));

// Lobby Claimed Looks By Slot, Else The Seat's Own
const claimed = new Map<number, Look>();

const isIndex = (value: unknown, count: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < count;

export const useLooks = (bySlot: { [slot: number]: { shape?: unknown; colour?: unknown; hat?: unknown; trail?: unknown } }): void => {
    claimed.clear();
    for (const [slot, { shape, colour, hat, trail }] of Object.entries(bySlot)) if (isIndex(shape, playerShapes.length) && isIndex(colour, playerColours.length)) claimed.set(Number(slot), { shape: playerShapes[shape], colour: playerColours[colour], hat: isIndex(hat, hats.length) ? hat : 0, trail: isIndex(trail, trails.length) ? trail : 0 });
};

export const lookOf = (slot: number): Look => claimed.get(slot) ?? looks[slot % looks.length];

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

// A Moon Is A Disc Less A Smaller One Up And To The Right: Where Their Edges Cross, As Angles On Each
const bite = { x: 0.48, y: -0.3, radius: 0.82 };
const moonEdges = (() => {
    const apart = Math.hypot(bite.x, bite.y);
    const along = (1 - bite.radius ** 2 + apart ** 2) / (2 * apart);
    const across = Math.sqrt(1 - along ** 2);
    const [alongX, alongY] = [(bite.x / apart) * along, (bite.y / apart) * along];
    const [lower, upper] = [
        { x: alongX - (bite.y / apart) * across, y: alongY + (bite.x / apart) * across },
        { x: alongX + (bite.y / apart) * across, y: alongY - (bite.x / apart) * across },
    ];
    return {
        outerFrom: Math.atan2(lower.y, lower.x),
        outerTo: Math.atan2(upper.y, upper.x),
        innerFrom: Math.atan2(upper.y - bite.y, upper.x - bite.x),
        innerTo: Math.atan2(lower.y - bite.y, lower.x - bite.x),
    };
})();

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
    } else if (shape === "heart") {
        // A Square On Its Corner With Half Circles On Its Upper Sides, Its Box Centred
        const corner = size * 0.85;
        const down = size * 0.09;
        context.moveTo(x, y + corner + down);
        context.lineTo(x - corner, y + down);
        context.arc(x - corner / 2, y - corner / 2 + down, size * 0.6, Math.PI * 0.75, Math.PI * 1.75);
        context.arc(x + corner / 2, y - corner / 2 + down, size * 0.6, Math.PI * 1.25, Math.PI * 2.25);
        context.closePath();
    } else if (shape === "moon") {
        // The Disc's Outer Edge The Long Way Round, Then The Bite's Edge Back
        const radius = size * 1.15;
        context.moveTo(x + Math.cos(moonEdges.outerFrom) * radius, y + Math.sin(moonEdges.outerFrom) * radius);
        context.arc(x, y, radius, moonEdges.outerFrom, moonEdges.outerTo);
        context.arc(x + bite.x * radius, y + bite.y * radius, bite.radius * radius, moonEdges.innerFrom, moonEdges.innerTo, true);
        context.closePath();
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

// Where The Eyes Sit, In Shares Of size
const eyeSpots: { [shape in Shape]?: Point } = { triangle: { x: 0, y: 0.2 }, heart: { x: 0, y: -0.14 }, moon: { x: -0.4, y: 0.1 } };

// Too Small For A Face Or A Hat Below This
const faceLeast = 11;

export const drawMarker = (context: CanvasRenderingContext2D, slot: number, x: number, y: number, size: number, alpha = 1, gaze?: Gaze): void => drawLook(context, lookOf(slot), slot, x, y, size, alpha, gaze);

// A Look Nobody Holds, As On The Start Screen
export const drawLook = (context: CanvasRenderingContext2D, look: Look, slot: number, x: number, y: number, size: number, alpha = 1, gaze?: Gaze): void => {
    drawShape(context, look.shape, x, y, size, look.colour, alpha);
    if (size < faceLeast) return;
    const before = context.globalAlpha;
    context.globalAlpha = before * alpha;
    const eyes = eyeSpots[look.shape] ?? { x: 0, y: 0 };
    drawFace(context, slot, x + eyes.x * size, y + eyes.y * size, size, gaze);
    drawHat(context, look.hat ?? 0, x, y - size * 0.82, size * 0.82);
    context.globalAlpha = before;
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
    for (const marker of markers) drawMarker(context, marker.slot, marker.x, marker.y, marker.size, marker.alpha ?? 1, marker.gaze);
};

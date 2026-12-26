import type { Point, Standing } from "./Contract.ts";
import { apart, clamp } from "./Geometry.ts";
import type { Corner } from "./Outline.ts";
import { traceSoft } from "./Outline.ts";
import { alphas, boardWidth, depths, domed, drawShadowOf, drawStill, shadowRoom, softLines, strokes } from "./Theme.ts";
import { drawHat, hats, traceHat } from "./Toon.ts";
import type { Face, Mood } from "./Toy/Alive.ts";
import { calm, everyFace, faceToy, lifeOf, paintFace, seatOf } from "./Toy/Alive.ts";
import { noteThing } from "./Toy/Light.ts";
import { playerToy, tokenBox, tokenUp } from "./Toy/Tokens.ts";
import type { Wanted } from "./Toy/Toys.ts";
import { drawToy, hasToys, keepToys } from "./Toy/Toys.ts";

export type Shape = "circle" | "square" | "triangle" | "diamond" | "star" | "hexagon" | "plus" | "ring" | "heart" | "moon";

export interface Look {
    colour: string;
    shape: Shape;
    hat?: number;
}

export interface Marker {
    slot: number;
    x: number;
    y: number;
    size: number;
    alpha?: number;
    mood?: Mood | null;
}

export const playerShapes: Shape[] = ["circle", "square", "triangle", "diamond", "star", "hexagon", "plus", "ring", "heart", "moon"];
export const playerColours: string[] = ["#f4434c", "#4b8dff", "#ffe04a", "#35c45e", "#ff9838", "#a76bff", "#ff86cb", "#3cdbe0", "#b3784c", "#f4f4f4"];

export const looks: Look[] = playerShapes.map((shape, index) => ({ shape, colour: playerColours[index] }));

export const claimed = new Map<number, Look>();

const isIndex = (value: unknown, count: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < count;

export const useLooks = (bySlot: { [slot: number]: { shape?: unknown; colour?: unknown; hat?: unknown } }): void => {
    claimed.clear();
    for (const [slot, { shape, colour, hat }] of Object.entries(bySlot)) if (isIndex(shape, playerShapes.length) && isIndex(colour, playerColours.length)) claimed.set(Number(slot), { shape: playerShapes[shape], colour: playerColours[colour], hat: isIndex(hat, hats.length) ? hat : 0 });
};

export const lookOf = (slot: number): Look => claimed.get(slot) ?? looks[slot % looks.length];

export const placementPoints = (standings: readonly Standing[]): { [slot: number]: number } => {
    const points: { [slot: number]: number } = {};
    for (const standing of standings) {
        points[standing.slot] = 1 + standings.filter((other) => other.score < standing.score).length;
    }
    return points;
};

export const standingsText = (players: readonly { name: string; score: number }[]): string =>
    [...players]
        .sort((first, second) => second.score - first.score)
        .map((player) => `${player.name} ${player.score}`)
        .join(", ");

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

const polygon = (count: number, reachOf: (corner: number) => number, down = 0): Corner[] =>
    Array.from({ length: count }, (_, corner) => {
        const angle = -Math.PI / 2 + (corner * Math.PI * 2) / count;
        return [Math.cos(angle) * reachOf(corner), Math.sin(angle) * reachOf(corner) + down];
    });
const arm = 0.38;
const outlines = {
    diamond: { reach: 0.36, corners: polygon(4, () => 1.1) },
    plus: { reach: 0.22, corners: [[-arm, -1], [arm, -1], [arm, -arm], [1, -arm], [1, arm], [arm, arm], [arm, 1], [-arm, 1], [-arm, arm], [-1, arm], [-1, -arm], [-arm, -arm]] as Corner[] },
    triangle: { reach: 0.44, corners: polygon(3, () => 1.2, 0.2) },
    star: { reach: 0.2, corners: polygon(10, (corner) => (corner % 2 ? 0.525 : 1.05)) },
    hexagon: { reach: 0.32, corners: polygon(6, () => 1.05) },
};

export const trace = (context: CanvasPath, shape: Shape, x: number, y: number, size: number): void => {
    if (shape === "circle") {
        context.moveTo(x + size, y);
        context.arc(x, y, size, 0, Math.PI * 2);
    } else if (shape === "ring") {
        context.moveTo(x + size * 1.2, y);
        context.arc(x, y, size * 1.2, 0, Math.PI * 2);
        context.moveTo(x + size * 0.72, y);
        context.arc(x, y, size * 0.72, 0, Math.PI * 2, true);
    } else if (shape === "heart") {
        const corner = size * 0.85;
        const down = size * 0.09;
        const tip = y + corner + down;
        context.moveTo(x + corner * 0.24, tip - corner * 0.24);
        context.quadraticCurveTo(x, tip, x - corner * 0.24, tip - corner * 0.24);
        context.lineTo(x - corner, y + down);
        context.arc(x - corner / 2, y - corner / 2 + down, size * 0.6, Math.PI * 0.75, Math.PI * 1.69);
        context.arc(x + corner / 2, y - corner / 2 + down, size * 0.6, Math.PI * 1.31, Math.PI * 2.25);
        context.lineTo(x + corner * 0.24, tip - corner * 0.24);
    } else if (shape === "moon") {
        const radius = size * 1.15;
        context.moveTo(x + Math.cos(moonEdges.outerFrom) * radius, y + Math.sin(moonEdges.outerFrom) * radius);
        context.arc(x, y, radius, moonEdges.outerFrom, moonEdges.outerTo);
        context.arc(x + bite.x * radius, y + bite.y * radius, bite.radius * radius, moonEdges.innerFrom, moonEdges.innerTo, true);
    } else if (shape === "square") {
        const [far, round] = [size * 0.4, size * 0.42];
        context.moveTo(x - far - round, y - far);
        for (const [corner, [across, down]] of [[-far, -far], [far, -far], [far, far], [-far, far]].entries()) context.arc(x + across, y + down, round, (corner / 2 + 1) * Math.PI, (corner / 2 + 1.5) * Math.PI);
        context.closePath();
    } else {
        const { corners, reach } = outlines[shape];
        traceSoft(context, corners, reach, x, y, size);
    }
};

export const drawShape = (context: CanvasRenderingContext2D, shape: Shape, x: number, y: number, size: number, colour: string, alpha = 1): void => {
    const before = context.globalAlpha;
    context.globalAlpha = before * alpha;
    context.beginPath();
    trace(context, shape, x, y, size);
    context.fillStyle = context.strokeStyle = domed(context, colour, x, y, size);
    context.fill();
    if (shape !== "circle" && shape !== "ring") {
        softLines(context);
        context.lineWidth = size * 0.3;
        context.stroke();
    }
    context.globalAlpha = before;
};

export const drawHeading = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, angle: number, colour: string, alpha: number): void => {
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

const hatLeast = 11;

let crowned: number | null = null;
export const crown = (slot: number | null): void => void (crowned = slot);

export const hatShare = 0.82;
export const wornBy = (slot: number): Look => (slot === crowned ? { ...lookOf(slot), hat: hats.length } : lookOf(slot));

export const drawMarker = (context: CanvasRenderingContext2D, slot: number, x: number, y: number, size: number, alpha = 1, mood?: Mood | null, look = wornBy(slot), floats = false): void => {
    const life = mood || (mood === undefined && alpha > alphas.soft) ? lifeOf(context, slot, x, y, size, mood) : null;
    if (!life) return drawLook(context, look, x, y, size, alpha, floats, mood && { ...calm, mood });
    context.save();
    context.translate(x, y);
    context.transform(life.wide, life.slant, life.slant, life.high, 0, 0);
    context.rotate(life.lean);
    drawLook(context, look, 0, 0, size, alpha, floats, life);
    context.restore();
};

const drawWorn = (context: CanvasRenderingContext2D, name: string, look: Look, x: number, y: number, size: number, room: number, paint: (still: CanvasRenderingContext2D, hat: number, whole: number) => void) => {
    const hat = size < hatLeast ? 0 : (look.hat ?? 0);
    const whole = Math.max(1, Math.ceil(size));
    context.save();
    context.translate(x, y);
    context.scale(size / whole, size / whole);
    drawStill(context, `${name} ${look.shape} ${hat} ${whole}`, [0, 0, whole * 3.4 + room, whole * 5.4 + room], (still) => paint(still, hat, whole), room ? 1 : 2);
    context.restore();
};

const tokenSteps = [9, 12, 15, 19, 24, 30, 38];
const steppedTo = (size: number): number => 2 ** (Math.ceil(Math.log2(Math.max(tokenSteps[1], size)) * 3 - 0.05) / 3);
const tokenOf = (look: Look, wanted: number, plain = wanted): Wanted => {
    const size = steppedTo(wanted);
    const hat = plain < hatLeast ? 0 : (look.hat ?? 0);
    return { key: `player ${look.colour} ${look.shape} ${hat} ${size}`, box: tokenBox(size), build: playerToy(look, hat, size, trace) };
};
const tokenFiner = 1.5;
export const keepFloating = (context: CanvasRenderingContext2D, slots: readonly number[], size: number): boolean =>
    keepToys(context, slots.map((slot) => tokenOf(wornBy(slot), size)).map(({ key, box, build }) => ({ key: `${key} up`, box, build, floats: true })), tokenFiner, true);
const everyToken = (): Wanted[] => {
    const seen = new Set<string>();
    return (claimed.size ? [...claimed.keys()] : [...looks.keys()]).flatMap((slot) => tokenSteps.map((size) => tokenOf(wornBy(slot), size))).filter(({ key }) => !seen.has(key) && seen.add(key));
};

const faceLeast = 8.9;
const faceShare = (context: CanvasRenderingContext2D, grown: number, { mood }: Face): number => (grown * context.canvas.width < faceLeast * boardWidth ? 0 : clamp((context.globalAlpha - (mood === "bump" || mood === "win" || mood === "lose" ? alphas.faded : alphas.soft)) * 8, 0, 1));
const drawFace = (context: CanvasRenderingContext2D, { shape }: Look, x: number, y: number, size: number, grown: number, life: Face): void => {
    const [seatX, seatY, share] = seatOf(shape, life);
    for (const wanted of [grown * share, tokenSteps.at(-1)!]) {
        const step = steppedTo(wanted);
        const { key, box, build } = faceToy(shape, life.mood, step, tokenFiner);
        if (drawToy(context, key, x + seatX * size, y + seatY * size, box, build, { finer: tokenFiner, floats: true, size: (size * share) / step, steady: true, others: () => everyFace([...new Set([...tokenSteps.map(steppedTo), step])], tokenFiner) })) return;
    }
};

export const drawBumped = (context: CanvasRenderingContext2D, slot: number, x: number, y: number, size: number, alpha = 1, floats = false): void => drawLook(context, wornBy(slot), x, y, size, alpha, floats, { ...calm, mood: "bump" });

export const drawLook = (context: CanvasRenderingContext2D, look: Look, x: number, y: number, size: number, alpha = 1, floats = false, life: Face | null = calm): void => {
    const before = context.globalAlpha;
    context.globalAlpha = before * alpha;
    noteThing(context, x, y, size * 1.2, size * 1.2, size * 1.5);
    const { a, b, c, d } = context.getTransform();
    const grown = (size * Math.sqrt(Math.abs(a * d - b * c)) * boardWidth) / (context.canvas.width || boardWidth);
    const share = life ? faceShare(context, grown, life) : 0;
    for (const wanted of [grown, tokenSteps.at(-1)!]) {
        const { key, box, build } = tokenOf(look, wanted, size);
        if (!drawToy(context, floats ? `${key} up` : key, x, y + tokenUp(size), box, build, { finer: tokenFiner, floats, size: size / steppedTo(wanted), steady: true, others: floats ? () => [] : everyToken })) continue;
        context.globalAlpha *= share;
        if (life && share) drawFace(context, look, x, y, size, grown, life);
        return void (context.globalAlpha = before);
    }
    drawWorn(context, `look ${share > 0} ${look.colour}`, look, x, y, size, 0, (still, hat, whole) => {
        drawShape(still, look.shape, 0, 0, whole, look.colour);
        if (share) paintFace(still, look.shape, whole);
        drawHat(still, hat, 0, -hatShare * whole, hatShare * whole);
    });
    context.globalAlpha = before;
};

export const yoursLast = <Each>(bySlot: { [slot: number]: Each } | undefined, you: number | undefined): [string, Each][] => Object.entries(bySlot ?? {}).sort(([one], [other]) => Number(one === String(you)) - Number(other === String(you)));

const crowdReach = 120;
export const ghostly = (spot: Point, ghosts: readonly Point[]): number => 1 - (1 - alphas.ghost) ** (1 / Math.max(1, ghosts.reduce((crowd, other) => crowd + Math.max(0, 1 - apart(spot, other) / crowdReach), 0)));

export const drawMarkerShadows = (context: CanvasRenderingContext2D, markers: readonly Marker[]): void => {
    if (hasToys()) return;
    for (const { slot, x, y, size, alpha = 1 } of markers) {
        if (alpha < 1) continue;
        const look = wornBy(slot);
        drawWorn(context, "worn shadow", look, x, y, size, shadowRoom(depths.slight), (still, hat, whole) =>
            drawShadowOf(still, depths.slight, () => {
                trace(still, look.shape, 0, 0, whole);
                traceHat(still, hat, 0, -hatShare * whole, hatShare * whole);
            }),
        );
    }
};

export const drawMarkers = (context: CanvasRenderingContext2D, markers: readonly Marker[]): void => {
    drawMarkerShadows(context, markers);
    for (const { slot, x, y, size, alpha, mood } of markers) drawMarker(context, slot, x, y, size, alpha, mood);
};

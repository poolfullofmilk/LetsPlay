import type { Control, DrawPage, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded, freshOf } from "../Random.ts";
import { type Paint, block, disc, line, nightfall, shadow, shape, smoke, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawBoxes, drawFinds, drawGlow, drawLayer, drawProgressRing, drawRound, drawText, ease, edge, fadeFor, fitText, gap, hudHeight, markers, padding, pointerSize, radii, shownFor, sizes, strokes, tagHeight, terrain, textWidth } from "../Theme.ts";

// A Spot On A Line, Turning Sharply When Marked 1
type Knot = [x: number, y: number, sharp?: 1];

// One Round's Drawing: Which, How It Sits And When
export interface Sketch {
    round: number;
    drawing: number;
    mirrored: boolean;

    // Degrees, Clockwise
    turn: number;
    at: number;
    drawAt: number;
    until: number;
}

// When A Pen Went Down And Up, By Seen Time
export interface Pen {
    from: number | null;
    to: number | null;
}

// A Judged Drawing, x And y In Turn
interface Sheet {
    percent: number;
    ink: number[];
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface SketchItGame extends MiniGameState {
    random: Random;
    round: number;
    sketch: Sketch | null;
    pens: { [slot: number]: Pen };
    inks: { [slot: number]: Point[] };
    sheets: { [slot: number]: Sheet } | null;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    best: BySlot;
}

export interface SketchItView {
    endsAt: number | null;
    round: number;
    sketch: Sketch | null;

    // Who Is Done, Their Drawings Only From The Reveal
    finished: number[];
    sheets: { [slot: number]: Sheet } | null;
    endedAt: number | null;
    points: BySlot;
}

// Five Lists, Harder Each Time, 100 By 100
const lists: Knot[][][] = [
    [
        // Zigzag, Heart, Moon, Bolt, Wave, Drop
        [[4, 72, 1], [22, 28, 1], [41, 72, 1], [59, 28, 1], [78, 72, 1], [96, 28, 1]],
        [[50, 92, 1], [14, 52], [8, 26], [28, 10], [50, 30, 1], [72, 10], [92, 26], [86, 52], [50, 92, 1]],
        [[66, 6, 1], [30, 16], [12, 50], [30, 84], [66, 94, 1], [46, 74], [40, 50], [46, 26], [66, 6, 1]],
        [[60, 4, 1], [20, 56, 1], [46, 56, 1], [36, 96, 1], [80, 40, 1], [53, 40, 1], [60, 4, 1]],
        [[4, 60, 1], [18, 24], [34, 56], [50, 84], [66, 52], [82, 20], [96, 50, 1]],
        [[50, 6, 1], [26, 46], [22, 72], [50, 94], [78, 72], [74, 46], [50, 6, 1]],
    ],
    [
        // Fish, Arrow, Crown, Mushroom, Spiral, Bell, Apple
        [[6, 26, 1], [32, 50], [62, 74], [96, 50, 1], [62, 26], [32, 50], [6, 74, 1], [16, 50], [6, 26, 1]],
        [[4, 38, 1], [54, 38, 1], [54, 14, 1], [96, 50, 1], [54, 86, 1], [54, 62, 1], [4, 62, 1], [4, 38, 1]],
        [[14, 84, 1], [6, 28, 1], [30, 54, 1], [50, 14, 1], [70, 54, 1], [94, 28, 1], [86, 84, 1], [14, 84, 1]],
        [[6, 52, 1], [16, 22], [50, 8], [84, 22], [94, 52, 1], [62, 52, 1], [68, 92, 1], [32, 92, 1], [38, 52, 1], [6, 52, 1]],
        [[50, 52, 1], [60, 46], [58, 64], [40, 66], [32, 46], [50, 28], [76, 36], [82, 64], [56, 88], [20, 80], [8, 48], [24, 14, 1]],
        [[12, 80, 1], [24, 64], [28, 36], [50, 10], [72, 36], [76, 64], [88, 80, 1], [12, 80, 1]],
        [[50, 26, 1], [30, 16], [10, 36], [16, 70], [36, 92], [50, 86], [64, 92], [84, 70], [90, 36], [70, 16], [50, 26, 1], [60, 4, 1]],
    ],
    [
        // Star, House, Boat, Cat, Mug, Rocket, Cactus
        [[50, 4, 1], [62, 38, 1], [97, 39, 1], [69, 60, 1], [79, 94, 1], [50, 74, 1], [21, 94, 1], [31, 60, 1], [3, 39, 1], [38, 38, 1], [50, 4, 1]],
        [[20, 92, 1], [20, 46, 1], [6, 46, 1], [50, 8, 1], [94, 46, 1], [80, 46, 1], [80, 92, 1], [60, 92, 1], [60, 62, 1], [40, 62, 1], [40, 92, 1], [20, 92, 1]],
        [[48, 68, 1], [6, 68, 1], [24, 92, 1], [76, 92, 1], [94, 68, 1], [48, 68, 1], [48, 6, 1], [86, 56, 1], [48, 56, 1]],
        [[12, 6, 1], [34, 26, 1], [66, 26, 1], [88, 6, 1], [94, 52], [78, 82], [50, 94], [22, 82], [6, 52], [12, 6, 1]],
        [[12, 14, 1], [18, 92, 1], [64, 92, 1], [67, 70, 1], [90, 62], [92, 32], [70, 32, 1], [71, 14, 1], [12, 14, 1]],
        [[50, 4, 1], [66, 26], [68, 58, 1], [90, 84, 1], [66, 78, 1], [60, 94, 1], [40, 94, 1], [34, 78, 1], [10, 84, 1], [32, 58, 1], [34, 26], [50, 4, 1]],
        [[38, 94, 1], [38, 68, 1], [18, 62], [12, 34, 1], [24, 34, 1], [28, 50, 1], [38, 52, 1], [38, 16], [50, 4], [62, 16], [62, 40, 1], [72, 38, 1], [76, 20, 1], [88, 20, 1], [84, 50], [62, 56, 1], [62, 94, 1], [38, 94, 1]],
    ],
    [
        // Key, Umbrella, Duck, Tree, Rabbit, Car, Plane
        [[38, 42, 1], [24, 30], [7, 40], [7, 60], [24, 70], [38, 58, 1], [64, 58, 1], [64, 74, 1], [75, 74, 1], [75, 58, 1], [84, 58, 1], [84, 70, 1], [95, 70, 1], [95, 42, 1], [38, 42, 1]],
        [[50, 42, 1], [36, 52, 1], [21, 43], [6, 52, 1], [18, 20], [50, 6], [82, 20], [94, 52, 1], [79, 43], [64, 52, 1], [50, 42, 1], [50, 82], [41, 94], [30, 84]],
        [[4, 34, 1], [20, 28], [26, 12], [42, 6], [57, 18], [54, 38], [72, 50], [96, 38, 1], [90, 70], [66, 88], [36, 86], [18, 68], [26, 46], [4, 34, 1]],
        [[50, 4, 1], [72, 30, 1], [60, 30, 1], [84, 56, 1], [66, 56, 1], [94, 82, 1], [57, 82, 1], [57, 96, 1], [43, 96, 1], [43, 82, 1], [6, 82, 1], [34, 56, 1], [16, 56, 1], [40, 30, 1], [28, 30, 1], [50, 4, 1]],
        [[30, 94, 1], [20, 68], [34, 44, 1], [22, 8], [38, 10], [46, 38, 1], [54, 38, 1], [62, 10], [78, 8], [66, 44, 1], [80, 68], [70, 94, 1], [30, 94, 1]],
        [[4, 74, 1], [6, 52], [24, 46, 1], [36, 24, 1], [66, 24, 1], [80, 46, 1], [94, 52], [96, 74, 1], [86, 74, 1], [76, 60], [66, 74, 1], [36, 74, 1], [26, 60], [16, 74, 1], [4, 74, 1]],
        [[50, 2], [58, 14], [59, 36, 1], [97, 60, 1], [97, 72, 1], [59, 58, 1], [56, 80, 1], [70, 92, 1], [70, 98, 1], [50, 92, 1], [30, 98, 1], [30, 92, 1], [44, 80, 1], [41, 58, 1], [3, 72, 1], [3, 60, 1], [41, 36, 1], [42, 14], [50, 2]],
    ],
    [
        // Dinosaur, Castle, Butterfly, Snail, Robot, Octopus
        [[4, 24], [11, 10], [24, 13], [29, 30], [36, 45], [54, 41], [72, 50], [84, 66], [98, 82, 1], [76, 75, 1], [76, 94, 1], [64, 94, 1], [62, 78, 1], [44, 78, 1], [42, 94, 1], [30, 94, 1], [28, 72], [18, 50], [15, 29, 1], [4, 24]],
        [[6, 92, 1], [6, 18, 1], [14, 18, 1], [14, 28, 1], [22, 28, 1], [22, 18, 1], [30, 18, 1], [30, 48, 1], [42, 48, 1], [42, 38, 1], [58, 38, 1], [58, 48, 1], [70, 48, 1], [70, 18, 1], [78, 18, 1], [78, 28, 1], [86, 28, 1], [86, 18, 1], [94, 18, 1], [94, 92, 1], [61, 92, 1], [60, 72], [50, 62], [40, 72], [39, 92, 1], [6, 92, 1]],
        [[50, 32, 1], [64, 10], [92, 10], [88, 40], [57, 50, 1], [84, 62], [78, 90], [58, 84], [50, 62, 1], [42, 84], [22, 90], [16, 62], [43, 50, 1], [12, 40], [8, 10], [36, 10], [50, 32, 1]],
        [[58, 48], [64, 42], [67, 52], [56, 60], [44, 48], [50, 30], [70, 26], [84, 44], [80, 68, 1], [98, 88, 1], [28, 88], [12, 80], [12, 58], [4, 36, 1], [15, 54, 1], [24, 36, 1], [26, 62], [40, 70, 1]],
        [[30, 6, 1], [30, 38, 1], [42, 38, 1], [42, 46, 1], [22, 46, 1], [6, 70, 1], [16, 76, 1], [27, 60, 1], [27, 94, 1], [44, 94, 1], [44, 78, 1], [56, 78, 1], [56, 94, 1], [73, 94, 1], [73, 60, 1], [84, 76, 1], [94, 70, 1], [78, 46, 1], [58, 46, 1], [58, 38, 1], [70, 38, 1], [70, 6, 1], [30, 6, 1]],
        [[50, 6], [76, 20], [76, 48, 1], [95, 66], [90, 86, 1], [75, 66, 1], [72, 94, 1], [60, 70, 1], [50, 96, 1], [40, 70, 1], [28, 94, 1], [25, 66, 1], [10, 86, 1], [5, 66], [24, 48, 1], [24, 20], [50, 6]],
    ],
];

// Nine Rounds, Lists Come Back With Another Drawing
export const drawings = [0, 1, 1, 2, 2, 3, 3, 4, 4].map((list) => lists[list]);
export const rounds = drawings.length;

// The Drawing Shows 2 S, Then Fades Over The Rest
export const showFor = 2000;
export const vanishFor = 400;
export const drawFor = 8000;
export const revealFor = 4500;

// Ink Runs Over The Drawing While The Percent Counts Up
const traceFor = 1200;

// Drawings Announced Ahead, So Pages Show Them With The Host
export const lead = 150;
export const grace = 150;

// The First Drawing Waits Until The Go Has Gone
export const firstAfter = 600;

// A Second Click Sooner Than This Never Lifts The Pen
export const holdLeast = 400;

// A Spot Every 16 Px, So Pace Never Counts
export const spacing = 16;
export const mostInk = 400;

// Right Within near Px, Worth Nothing Past far
const near = spacing / 2;
const far = 70;

// The Reveal Sends Each Drawing In This Many Spots
export const mostShown = 50;

// The Paper, Below The Tag Of Who Is Done
export const paper = { x: 440, y: belowRound + tagHeight + gap, width: 1040, height: boardHeight - hudHeight - gap * 2 - tagHeight - belowRound - gap };
const middle = { x: paper.x + paper.width / 2, y: paper.y + paper.height / 2 };
const drawingSize = 600;
const dotGap = 80;
const inkWidth = strokes.bold * 2;

// How Much Paper A Reveal Card Shows
const frameSize = 740;
const captionHeight = 56;
const widestCard = 600;
const pointer: Control = { mode: "point" };

const onPaper = (spot: Point): Point => ({ x: Math.min(Math.max(spot.x, paper.x), paper.x + paper.width), y: Math.min(Math.max(spot.y, paper.y), paper.y + paper.height) });

// Smooth Through Its Knots, Straight Into Sharp Ones
export const lineOf = (sketch: Pick<Sketch, "round" | "drawing" | "mirrored" | "turn">): Point[] => {
    const knots = drawings[sketch.round - 1][sketch.drawing];
    const angle = (sketch.turn * Math.PI) / 180;
    const scale = drawingSize / 100;
    const spots = knots.map(([x, y]) => {
        const [across, down] = [(x - 50) * scale * (sketch.mirrored ? -1 : 1), (y - 50) * scale];
        return { x: middle.x + across * Math.cos(angle) - down * Math.sin(angle), y: middle.y + across * Math.sin(angle) + down * Math.cos(angle) };
    });
    const line = [spots[0]];
    const steps = 12;
    for (let index = 0; index + 1 < spots.length; index++) {
        const [from, to] = [spots[index], spots[index + 1]];
        const before = knots[index][2] ? from : (spots[index - 1] ?? from);
        const after = knots[index + 1][2] ? to : (spots[index + 2] ?? to);
        // Catmull-Rom Between Two Knots
        for (let step = 1; step <= steps; step++) {
            const share = step / steps;
            const along = (start: number, first: number, second: number, end: number) => 0.5 * (2 * first + (second - start) * share + (2 * start - 5 * first + 4 * second - end) * share ** 2 + (3 * first - start - 3 * second + end) * share ** 3);
            line.push({ x: along(before.x, from.x, to.x, after.x), y: along(before.y, from.y, to.y, after.y) });
        }
    }
    return line;
};

// Ink Grows To A Spot In Even Steps, Whole Pixels
export const extend = (ink: Point[], to: Point): Point[] => {
    for (;;) {
        const last = ink[ink.length - 1];
        const distance = Math.hypot(to.x - last.x, to.y - last.y);
        if (distance < spacing || ink.length >= mostInk) return ink;
        ink.push({ x: Math.round(last.x + ((to.x - last.x) * spacing) / distance), y: Math.round(last.y + ((to.y - last.y) * spacing) / distance) });
    }
};

// How Close One Line Lies To Another, 0 To 1
const closeness = (spots: readonly Point[], others: readonly Point[]) => {
    let sum = 0;
    for (const spot of spots) {
        let least = Infinity;
        for (const other of others) least = Math.min(least, (spot.x - other.x) ** 2 + (spot.y - other.y) ** 2);
        sum += Math.min(1, Math.max(0, (far - Math.sqrt(least)) / (far - near)));
    }
    return sum / spots.length;
};

// Judged Both Ways, The Worse Counts, So Scribbles Lose
export const percentOf = (line: readonly Point[], ink: readonly Point[]): number => {
    if (ink.length < 2) return 0;
    const even = line.reduce(extend, [line[0]]);
    return Math.round(100 * Math.min(closeness(ink, even), closeness(even, ink)));
};

// Drops The Flattest Spots First, So Corners Stay
export const thinned = (ink: readonly Point[]): number[] => {
    const kept = [...ink];
    const bend = (index: number) => Math.abs((kept[index].x - kept[index - 1].x) * (kept[index + 1].y - kept[index - 1].y) - (kept[index + 1].x - kept[index - 1].x) * (kept[index].y - kept[index - 1].y));
    while (kept.length > mostShown) {
        let flattest = 1;
        for (let index = 2; index + 1 < kept.length; index++) if (bend(index) < bend(flattest)) flattest = index;
        kept.splice(flattest, 1);
    }
    return kept.flatMap((spot) => [Math.round(spot.x - paper.x), Math.round(spot.y - paper.y)]);
};

// Made 150 Ms Before The Drawing Shows
const startRound = (game: SketchItGame, effects: Effect[]) => {
    game.round += 1;
    const at = game.nextAt;
    const drawAt = at + showFor + vanishFor;
    game.sketch = { round: game.round, drawing: freshOf(game.random, drawings, game.round, game.sketch?.drawing), mirrored: pick(game.random, [false, true]), turn: Math.round(between(game.random, -15, 15)), at, drawAt, until: drawAt + drawFor };
    game.pens = {};
    game.inks = {};
    game.sheets = null;
    game.endedAt = null;
    effects.push({ kind: "sound", name: "ready", at }, { kind: "sound", name: "go", at: drawAt }, { kind: "note", text: `Started Round ${game.round}` });
};

// Everyone Present Is Judged, Their Percent Their Points
const settle = (game: SketchItGame, sketch: Sketch, now: number, effects: Effect[]) => {
    const line = lineOf(sketch);
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    game.sheets = {};
    for (const slot of game.slots) {
        if (game.away?.has(slot)) continue;
        const ink = game.inks[slot] ?? [];
        const percent = percentOf(line, ink);
        game.sheets[slot] = { percent, ink: thinned(ink) };
        game.points[slot] = (game.points[slot] ?? 0) + percent;
        game.best[slot] = Math.max(game.best[slot] ?? 0, percent);
    }
    effects.push({ kind: "sound", name: "award" }, { kind: "note", text: `Settled Round ${sketch.round}, Best ${Math.max(0, ...Object.values(game.sheets).map((sheet) => sheet.percent))}%` });
};

const isPen = (value: unknown): value is Pen => typeof value === "object" && value !== null && "from" in value && "to" in value;
const noPen: Pen = { from: null, to: null };

// Your Click Shows At Once, Until The Host Answers
export const penOf = (sketch: Sketch, page: Pick<DrawPage, "secret" | "clickedAt">): Pen => {
    const pen = isPen(page.secret) ? page.secret : noPen;
    const clicked = page.clickedAt !== undefined && page.clickedAt >= sketch.drawAt && page.clickedAt < sketch.until ? page.clickedAt : null;
    const from = pen.from ?? clicked;
    return { from, to: pen.to ?? (from !== null && clicked !== null && clicked >= from + holdLeast ? clicked : null) };
};

const strokeLine = (context: CanvasRenderingContext2D, spots: readonly Point[], colour: string) => {
    if (!spots.length) return;
    context.beginPath();
    context.moveTo(spots[0].x, spots[0].y);
    for (const spot of spots) context.lineTo(spot.x, spot.y);
    context.lineWidth = inkWidth;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = colour;
    context.stroke();
};

// This Page's Own Pointer This Round, Stamped Like A Click
interface Step extends Point {
    at: number;
}
let trail: { key: string; steps: Step[] } = { key: "", steps: [] };
const clickBehind = 2000 / 60;

// Your Ink From Your Own Pointer, So It Never Lags
const drawOwn = (context: CanvasRenderingContext2D, sketch: Sketch, page: DrawPage, you: number, spot: Point) => {
    // Ponytail: A Reload Hides Your Ink, The Host Keeps It
    const key = `${you} ${sketch.at}`;
    if (trail.key !== key) trail = { key, steps: [] };
    const last = trail.steps.at(-1);
    if (page.now < sketch.until + clickBehind && (!last || Math.hypot(spot.x - last.x, spot.y - last.y) >= strokes.thin)) trail.steps.push({ ...spot, at: page.now - clickBehind });
    const { from, to } = penOf(sketch, page);
    if (from === null) return;
    const start = Math.max(0, trail.steps.findLastIndex((step) => step.at <= from));
    strokeLine(
        context,
        trail.steps.filter((step, index) => index >= start && step.at <= (to ?? sketch.until)),
        lookOf(you).colour,
    );
};

// A Pencil Lying Down, Its Tip Toward turn
const pencil = (context: Paint, x: number, y: number, length: number, turn: number, paint: string) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, terrain.shadow, -length / 2 + 4, 0, length, 15, 4);
    block(context, paint, -length / 2, -8, length - 26, 15, 2);
    block(context, alpha(terrain.cap, alphas.faded), -length / 2, -8, length - 26, 4, 1);
    block(context, terrain.shadow, -length / 2, 2, length - 26, 5, 1);
    block(context, terrain.drift, -length / 2, -8, 14, 15, 1);
    block(context, terrain.bloom, -length / 2 - 11, -7, 12, 13, 4);
    shape(context, terrain.plaster, [[length / 2 - 26, -8], [length / 2 - 6, -2.5], [length / 2 - 6, 2], [length / 2 - 26, 7]]);
    shape(context, paint, [[length / 2 - 8, -3], [length / 2, -0.5], [length / 2 - 8, 2.5]]);
    context.restore();
};

// A Scrap With An Old Doodle, Each Its Own
const scrap = (context: Paint, x: number, y: number, turn: number, width: number, height: number, doodle: () => void) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, terrain.shadow, -width / 2 + 5, -height / 2 + 7, width, height, 3);
    block(context, terrain.plaster, -width / 2, -height / 2, width, height, 2);
    block(context, alpha(terrain.sail, alphas.faded), -width / 2, -height / 2, width, height * 0.4, 2);
    doodle();
    context.restore();
};

const crumpled = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y + 14 * size, 34 * size);
    shape(context, terrain.drift, [[x - 30 * size, y + 4 * size], [x - 20 * size, y - 22 * size], [x + 4 * size, y - 30 * size], [x + 28 * size, y - 14 * size], [x + 30 * size, y + 10 * size], [x + 8 * size, y + 22 * size], [x - 18 * size, y + 20 * size]]);
    shape(context, terrain.sail, [[x - 30 * size, y + 4 * size], [x - 20 * size, y - 22 * size], [x + 4 * size, y - 30 * size], [x + 2 * size, y - 4 * size]]);
    shape(context, terrain.capShade, [[x + 4 * size, y - 30 * size], [x + 28 * size, y - 14 * size], [x + 2 * size, y - 4 * size]]);
    shape(context, terrain.capShade, [[x - 30 * size, y + 4 * size], [x + 2 * size, y - 4 * size], [x - 18 * size, y + 20 * size]]);
};

// A Jar Of Brushes And Pencils
const jar = (context: Paint, x: number, y: number) => {
    shadow(context, x + 6, y, 62);
    for (const [lean, high, paint] of [[-34, 128, terrain.tile], [-16, 168, terrain.gold], [4, 146, terrain.slate], [22, 176, terrain.trunk], [40, 132, terrain.moss]] as const) {
        line(context, paint, 10, [[x + lean * 0.5, y - 60], [x + lean, y - high]]);
        disc(context, high > 160 ? terrain.timber : terrain.plaster, x + lean * 1.03, y - high - 6, high > 160 ? 9 : 5, high > 160 ? 17 : 10, lean / 90);
    }
    block(context, terrain.slate, x - 42, y - 84, 84, 84, 12);
    block(context, terrain.shadow, x + 10, y - 84, 32, 84, 12);
    block(context, alpha(terrain.cap, alphas.tint), x - 34, y - 74, 10, 62, 5);
    for (const band of [-62, -20]) block(context, terrain.drift, x - 42, y + band, 84, 5, 0);
};

// The Desk: Warm Boards, Tools At Both Sides, A Lamp
const paintDesk = (context: Paint) => {
    const random = seeded(101);
    context.fillStyle = terrain.timber;
    context.fillRect(0, 0, boardWidth, boardHeight);
    const high = 135;
    for (let board = 0; board < boardHeight / high; board++) {
        const top = board * high;
        block(context, alpha(board % 2 ? terrain.trunk : terrain.timber, between(random, 0.35, 0.7)), 0, top, boardWidth, high, 0);
        for (let grain = 0; grain < 15; grain++) {
            const [x, y, wide] = [random() * boardWidth, top + between(random, 8, high - 8), between(random, 240, 900)];
            line(context, alpha(random() < 0.6 ? colours.chrome : terrain.plank, between(random, 0.1, 0.24)), between(random, 1.2, 3.4), [[x - wide / 2, y], [x - wide / 6, y + between(random, -7, 7)], [x + wide / 6, y + between(random, -7, 7)], [x + wide / 2, y]]);
        }
        if (random() < 0.7) {
            const [x, y] = [between(random, 60, boardWidth - 60), top + high / 2];
            for (const [size, colour] of [[26, terrain.trunk], [18, terrain.timber], [9, colours.chrome]] as const) disc(context, alpha(colour, 0.5), x, y, size * 1.7, size * 0.7);
        }
        block(context, alpha(colours.chrome, 0.5), 0, top - 2, boardWidth, 4, 0);
        for (const seam of [((board * 733) % 1500) + 200]) block(context, alpha(colours.chrome, 0.4), seam, top, 3, high, 0);
    }
    // Old Paint And A Cup's Ring
    for (const [x, y, size, paint] of [[392, 1010, 9, terrain.macaw], [1530, 190, 12, terrain.tile], [1556, 210, 5, terrain.tile], [60, 700, 8, terrain.gold], [1890, 470, 10, terrain.macaw]] as const) disc(context, alpha(paint, alphas.soft), x, y, size, size * 0.8);
    context.strokeStyle = alpha(colours.chrome, alphas.tint);
    context.lineWidth = 6;
    context.beginPath();
    context.arc(1730, 800, 52, 0.4, 5.6);
    context.stroke();
    scrap(context, 330, 330, -0.2, 190, 240, () => {
        for (const [lean, tall] of [[-40, 50], [0, 80], [44, 60]]) line(context, terrain.slate, 3, [[lean, 80], [lean + 6, 80 - tall * 0.6], [lean - 4, 80 - tall * 1.5]]);
        for (const [x, y] of [[-44, 0], [-4, -44], [40, -14]]) for (let petal = 0; petal < 5; petal++) disc(context, terrain.slate, x + Math.cos(petal * 1.257) * 13, y + Math.sin(petal * 1.257) * 13, 7);
    });
    scrap(context, 1590, 420, 0.14, 210, 170, () => {
        line(context, terrain.slate, 3, [[-86, 46], [-40, 40], [0, 50], [86, 42]]);
        shape(context, alpha(terrain.slate, alphas.soft), [[-70, 42], [-26, -40], [6, 10], [30, -22], [72, 42]]);
        disc(context, alpha(terrain.slate, alphas.soft), 62, -50, 15);
    });
    jar(context, 130, 560);
    // The Eraser, Its Crumbs Round It
    context.save();
    context.translate(316, 640);
    context.rotate(-0.3);
    block(context, terrain.shadow, -44, -18, 96, 48, 8);
    block(context, terrain.bloom, -48, -24, 96, 46, 8);
    block(context, terrain.sail, -48, -24, 56, 46, 8);
    block(context, terrain.slate, -20, -24, 34, 46, 0);
    context.restore();
    for (let crumb = 0; crumb < 16; crumb++) disc(context, alpha(terrain.bloom, alphas.soft), between(random, 240, 400), between(random, 676, 716), between(random, 2, 4), 2);
    pencil(context, 220, 780, 270, -0.5, terrain.gold);
    pencil(context, 320, 890, 210, 0.2, terrain.tile);
    crumpled(context, 80, 900, 1.15);
    crumpled(context, 1600, 930, 0.9);
    // An Ink Pot, Its Feather Beside It
    shadow(context, 1640, 690, 46);
    block(context, terrain.water, 1600, 622, 78, 70, 12);
    block(context, alpha(terrain.cap, alphas.tint), 1608, 632, 9, 50, 4);
    block(context, terrain.deep, 1650, 622, 28, 70, 12);
    disc(context, terrain.cliff, 1639, 622, 28, 10);
    disc(context, colours.chrome, 1639, 621, 21, 7);
    line(context, terrain.sail, 4, [[1640, 618], [1672, 560], [1722, 494]]);
    for (const [colour, aside] of [[terrain.capShade, 9], [terrain.sail, -9]] as const) line(context, colour, 17, [[1674 + aside, 560], [1696 + aside * 1.4, 520], [1730 + aside * 0.4, 486]]);
    // A Paint Box, Its Pans Worn
    context.save();
    context.translate(1770, 280);
    context.rotate(0.1);
    block(context, terrain.shadow, -114, -70, 240, 158, 12);
    block(context, terrain.cliff, -120, -78, 240, 156, 12);
    block(context, terrain.shade, -108, -66, 216, 132, 8);
    for (const [place, paint] of [terrain.tile, terrain.lava, terrain.gold, terrain.moss, terrain.macaw, terrain.slate, terrain.bloom, terrain.sail].entries()) {
        const [x, y] = [-98 + (place % 4) * 51, -56 + Math.floor(place / 4) * 60];
        block(context, terrain.drift, x, y, 45, 52, 5);
        block(context, paint, x + 4, y + 4, 37, 44, 4);
        disc(context, terrain.shadow, x + 22, y + 28, 12, 9);
    }
    context.restore();
    pencil(context, 1740, 930, 250, 2.7, terrain.moss);
    // The Mug, Seen From Over The Desk
    disc(context, terrain.shadow, 1816, 766, 62, 54);
    for (const [colour, width] of [[terrain.tile, 18], [terrain.timber, 6]] as const) line(context, colour, width, [[1856, 734], [1902, 742], [1858, 776]]);
    disc(context, terrain.tile, 1810, 752, 56, 52);
    disc(context, terrain.plaster, 1810, 748, 50, 45);
    disc(context, terrain.timber, 1810, 751, 43, 37);
    disc(context, alpha(terrain.trunk, alphas.others), 1798, 744, 24, 14);
    nightfall(context, 0.1, 0.32);
    // The Lamp's Arm Reaches In, Its Light Over The Paper
    for (const [x, y, size, squeeze] of [[560, 330, 760, 0.85], [420, 250, 420, 0.8]]) {
        context.save();
        context.translate(x, y);
        context.scale(1, squeeze);
        context.globalAlpha = alphas.soft;
        drawGlow(context, 0, 0, size, colours.warning);
        context.restore();
    }
    disc(context, terrain.shadow, 76, 224, 70, 50);
    disc(context, terrain.cliff, 70, 212, 64, 46);
    disc(context, terrain.slate, 68, 207, 56, 39);
    line(context, colours.chrome, 11, [[68, 206], [128, 108]]);
    line(context, terrain.drift, 4, [[65, 204], [125, 106]]);
    line(context, colours.chrome, 11, [[128, 108], [258, 168]]);
    line(context, terrain.drift, 4, [[130, 104], [258, 164]]);
    disc(context, terrain.cliff, 128, 107, 11);
    shape(context, terrain.slate, [[236, 140], [280, 134], [344, 196], [264, 238]]);
    shape(context, terrain.drift, [[236, 140], [254, 138], [288, 226], [264, 238]]);
    disc(context, colours.warning, 305, 218, 45, 15, -0.48);
    disc(context, terrain.cap, 305, 218, 28, 8, -0.48);
    vignette(context, 0.4);
};

// A Moth Circles The Lamp, Steam Curls Off The Mug
const drawLife = (context: Paint, now: number) => {
    const [x, y] = [330 + Math.cos(now / 610) * 64 + Math.sin(now / 270) * 14, 236 + Math.sin(now / 480) * 40];
    const beat = 3 + 6 * Math.abs(Math.sin(now / 45));
    for (const way of [-1, 1]) disc(context, terrain.plaster, x + way * 6, y, beat, 6, way * 0.5);
    disc(context, terrain.trunk, x, y, 2.5, 7);
    smoke(context, 1806, 738, now, 1.9);
};

// Charcoal Paper Taped Down Over Another Sheet
const drawPaper = (context: CanvasRenderingContext2D) =>
    drawLayer(context, "sketchIt", "paper", (layer) => {
        layer.save();
        layer.translate(middle.x, middle.y);
        layer.rotate(-0.012);
        block(layer, terrain.shadow, -paper.width / 2 - 2, -paper.height / 2 + 8, paper.width + 14, paper.height + 10, 6);
        block(layer, terrain.ruin, -paper.width / 2 - 6, -paper.height / 2 - 2, paper.width + 12, paper.height + 8, 5);
        layer.restore();
        drawBoxes(layer, [{ ...paper, radius: radii.small }], { fill: colours.surface });
        for (const [x, y, turn] of [[paper.x, paper.y, -0.78], [paper.x + paper.width, paper.y, 0.78], [paper.x, paper.y + paper.height, 0.78], [paper.x + paper.width, paper.y + paper.height, -0.78]]) {
            layer.save();
            layer.translate(x, y);
            layer.rotate(turn);
            block(layer, alpha(terrain.sand, alphas.others), -52, -15, 104, 30, 2);
            block(layer, alpha(terrain.plaster, alphas.tint), -52, -15, 104, 9, 2);
            layer.restore();
        }
        layer.fillStyle = colours.lineStrong;
        layer.beginPath();
        for (let x = middle.x % dotGap; x < paper.x + paper.width - gap; x += dotGap)
            for (let y = middle.y % dotGap; y < paper.y + paper.height - gap; y += dotGap) {
                if (x < paper.x + gap || y < paper.y + gap) continue;
                layer.moveTo(x + strokes.thin, y);
                layer.arc(x, y, strokes.thin, 0, Math.PI * 2);
            }
        layer.fill();
    });

// Every Drawing Over The Original, Best First
const drawSheets = (context: CanvasRenderingContext2D, sketch: Sketch, sheets: { [slot: number]: Sheet }, age: number, page: DrawPage) => {
    const slots = Object.keys(sheets).map(Number).sort((first, second) => sheets[second].percent - sheets[first].percent);
    if (!slots.length) return;
    const rows = slots.length > 5 ? 2 : 1;
    const columns = Math.ceil(slots.length / rows);
    const top = belowRound;
    const room = boardHeight - hudHeight - gap - top;
    const size = Math.floor(Math.min(widestCard, (boardWidth - edge * 2 - (columns - 1) * gap) / columns, (room - (rows - 1) * gap) / rows - captionHeight));
    const traced = ease(age / traceFor);
    const settled = ease((age - traceFor) / fadeFor);
    const most = sheets[slots[0]].percent;
    const line = lineOf(sketch);
    const base = context.globalAlpha;
    const boxes = slots.map((slot, place) => {
        const row = Math.floor(place / columns);
        const inRow = Math.min(columns, slots.length - row * columns);
        return { x: boardWidth / 2 + ((place % columns) - inRow / 2) * (size + gap) + gap / 2, y: top + (room - rows * (size + captionHeight) - (rows - 1) * gap) / 2 + row * (size + captionHeight + gap), width: size, height: size + captionHeight, radius: radii.panel };
    });
    drawBoxes(context, boxes, { fill: colours.surface });
    slots.forEach((slot, place) => {
        const box = boxes[place];
        const { percent, ink } = sheets[slot];
        const won = percent === most && percent > 0;
        if (won) {
            context.globalAlpha = base * settled;
            drawBoxes(context, [{ ...box }], { fill: colours.goodTonal, depth: null });
            context.globalAlpha = base;
        }
        context.save();
        context.beginPath();
        context.roundRect(box.x, box.y, size, size, radii.panel);
        context.clip();
        context.translate(box.x + size / 2, box.y + size / 2);
        context.scale(size / frameSize, size / frameSize);
        context.translate(-middle.x, -middle.y);
        strokeLine(context, line, colours.textFaint);
        const spots = Array.from({ length: ink.length / 2 }, (value, index) => ({ x: paper.x + ink[index * 2], y: paper.y + ink[index * 2 + 1] }));
        strokeLine(context, spots.slice(0, Math.ceil(spots.length * traced)), lookOf(slot).colour);
        context.restore();
        const name = page.players?.find((player) => player.slot === slot)?.name ?? "";
        const text = `${Math.round(percent * traced)}%`;
        const baseline = box.y + size + captionHeight / 2 - gap / 4;
        drawMarkers(context, [{ slot, x: box.x + padding + markers.small, y: baseline, size: markers.small }]);
        drawText(context, fitText(context, name, size - padding * 2 - 32 - textWidth(context, "100%", sizes.title, 700) - gap / 2, sizes.label, 500), box.x + padding + 32, baseline, { size: sizes.label, weight: 500, colour: slot === page.you ? colours.accent : colours.textSoft });
        drawText(context, text, box.x + size - padding, baseline, { size: sizes.title, weight: 700, colour: won && settled > 0 ? colours.good : colours.text, align: "right" });
    });
};

// What To Do Next, On The Paper
const hintOf = (sketch: Sketch, page: DrawPage) => {
    if (page.now < sketch.drawAt) return "Remember It";
    const { from, to } = penOf(sketch, page);
    return from === null ? "Click to Start" : to === null ? "Click to Finish" : "Done";
};

export default {
    id: "sketchIt",
    title: "Sketch It",
    rule: "Remember the drawing, then click and draw it in one line",
    blurb: "Draw it again from memory",
    track: "think",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        round: 0,
        sketch: null,
        pens: {},
        inks: {},
        sheets: null,
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        best: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const sketch = game.sketch;
        if (!sketch || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        for (const slot of game.slots) {
            const pen = game.pens[slot];
            const position = positions[slot];
            // A Pen Runs Until Its Player Sees The End
            const seen = now - Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), grace);
            if (!pen || pen.to !== null || !position || seen >= sketch.until) continue;
            if (extend(game.inks[slot], onPaper(position)).length >= mostInk) pen.to = Math.round(seen);
        }
        // Everyone Present Done, Or 8 S Plus The Wait
        const everyone = now >= sketch.drawAt && game.slots.every((slot) => game.away?.has(slot) || (game.pens[slot] ?? noPen).to !== null);
        if (everyone || now >= sketch.until + grace) settle(game, sketch, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const sketch = game.sketch;
        if (!sketch || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = Math.round(now - message.lag);
        if (seen < sketch.drawAt || seen >= sketch.until) return;
        const pen = game.pens[slot];
        if (!pen) {
            const spot = onPaper(message);
            game.pens[slot] = { from: seen, to: null };
            game.inks[slot] = [{ x: Math.round(spot.x), y: Math.round(spot.y) }];
            effects.push({ kind: "sound", name: "tick", slot });
        } else if (pen.to === null && seen >= pen.from! + holdLeast) {
            extend(game.inks[slot], onPaper(message));
            pen.to = seen;
            effects.push({ kind: "sound", name: "hit", slot });
        }
    },

    // Time To Look, To Draw, To The Next Round
    view: (game, now) => ({
        endsAt: !game.sketch || game.endedAt !== null ? game.nextAt : now < game.sketch.drawAt ? game.sketch.drawAt : game.sketch.until,
        round: game.round,
        sketch: game.sketch,
        finished: game.slots.filter((slot) => (game.pens[slot] ?? noPen).to !== null),
        sheets: game.sheets,
        endedAt: game.endedAt,
        points: game.points,
    }),

    // Only Your Own Pen, Your Page Draws Its Ink Itself
    secret: (game, slot): Pen => game.pens[slot] ?? noPen,

    // Nobody Follows A Rival's Pen
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    bot: (view, page) => {
        const sketch = view.sketch;
        const pen = isPen(page.secret) ? page.secret : noPen;
        if (!sketch || view.endedAt !== null || pen.to !== null || page.now < sketch.drawAt + 300 + 500 * page.luck(`start ${sketch.round}`)) return null;
        const line = lineOf(sketch);
        const luck = (key: string) => page.luck(`${key} ${sketch.round}`) - 0.5;
        const share = pen.from === null ? 0 : (page.now - pen.from) / (4200 + 1600 * luck("pace"));
        const spot = line[Math.min(line.length - 1, Math.floor(share * line.length))];
        // Remembered A Little Off, With A Slow Wobble
        const size = 1 + 0.36 * luck("size");
        const wobble = 14 + 30 * (0.5 + luck("hand"));
        const aim = { x: middle.x + (spot.x - middle.x) * size + 100 * luck("across") + wobble * Math.sin(share * 17 + 9 * luck("sway")), y: middle.y + (spot.y - middle.y) * size + 100 * luck("down") + wobble * Math.sin(share * 23 + 9 * luck("roll")) };
        return { ...aim, click: pen.from === null || share >= 1.05 };
    },

    draw: (context, view, page) => {
        drawLayer(context, "sketchItDesk", "desk", paintDesk);
        drawLife(context, page.now);
        drawRound(context, Math.max(view.round, 1), rounds);
        const { sketch, endedAt } = view;
        const you = page.you;
        const base = context.globalAlpha;
        // The Paper Makes Way For The Reveal
        const revealed = endedAt === null ? 0 : Math.min(ease((page.now - endedAt) / fadeFor), ease((endedAt + revealFor - lead - page.now) / fadeFor));
        const paperShown = endedAt === null ? ease((page.now - (sketch?.at ?? Infinity)) / fadeFor) : 1 - ease((page.now - endedAt) / fadeFor);
        if (sketch && paperShown > 0) {
            context.globalAlpha = base * paperShown;
            drawPaper(context);
            const hint = hintOf(sketch, page);
            context.globalAlpha = base * paperShown * ease(shownFor("sketchItHint", hint, page.now) / fadeFor);
            drawText(context, hint, middle.x, paper.y + gap + sizes.body / 2, { size: sizes.body, weight: 700, colour: hint === "Done" ? colours.good : colours.accent, align: "center" });
            const shown = Math.min(1, Math.max(0, (sketch.drawAt - page.now) / vanishFor));
            context.globalAlpha = base * paperShown * shown;
            if (shown > 0) strokeLine(context, lineOf(sketch), colours.text);
            context.globalAlpha = base * paperShown;
            const spot = you === undefined ? undefined : page.positions?.[you];
            if (you !== undefined && spot && page.now >= sketch.drawAt) drawOwn(context, sketch, page, you, onPaper(spot));
            if (endedAt === null && view.finished.length)
                drawFinds(
                    context,
                    view.finished.map((slot) => ({ slot })),
                    middle.x,
                    belowRound,
                );
        }
        if (sketch && view.sheets && endedAt !== null && revealed > 0) {
            context.globalAlpha = base * revealed;
            drawSheets(context, sketch, view.sheets, page.now - endedAt, page);
        }
        context.globalAlpha = base;
        // Every Pointer Hidden, Yours Ringed By The Time Left
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you === undefined || !spot) return;
        const drawing = sketch && endedAt === null && page.now >= sketch.drawAt && penOf(sketch, page).to === null;
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
        if (drawing) drawProgressRing(context, spot.x, spot.y, pointerSize, (sketch.until - page.now) / drawFor, sketch.until - page.now < 2500 ? colours.warning : colours.accent);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Old Master",
        lines: ["Drew it as if it never left", "A steady hand with a long memory"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.best[slot] ?? 0) > 0).map((slot) => ({ slot, value: game.best[slot], text: `${game.best[slot]}% Alike` })),
    }),
} satisfies MiniGame<SketchItGame, SketchItView>;

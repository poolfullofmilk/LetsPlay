import type { DrawPage, Effect, MiniGame, MiniGameState, Point, Random, BySlot } from "../Contract.ts";
import { luckyFor } from "../CursorParty/Lucky.ts";
import { apart, clamp } from "../Geometry.ts";
import { behindHost } from "../Lag.ts";
import { isClick, pointing } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded, freshOf } from "../Random.ts";
import { closeness, curveOf, drawChalk, evenly, extend, finish, mostInk, outlines, upTo } from "./Drawings.ts";
import { bodyOf } from "./Pictures.ts";
import { type Paint, block, disc, line, nightfall, shadow, shape, smoke, vignette, flood } from "../Scenery.ts";
import type { Box } from "../Theme.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawBoxes, drawFinds, drawGlow, drawLayer, drawProgressRing, drawRound, drawText, ease, edge, fadeFor, fitText, gap, hudHeight, markers, padding, pointerSize, radii, shownFor, ringGap, sizes, strokes, tagHeight, terrain, textWidth } from "../Theme.ts";
import { firstAfter, grace, lead, clickBehind, zeros, allHidden } from "../Rounds.ts";
import { camp, drawCard, lamplit, layCamp, layPaper, readyCards, stirCamp } from "../Toy/Places/SketchIt.ts";
import { drawToyLayer, layAhead } from "../Toy/Toys.ts";

export interface Sketch {
    round: number;
    drawing: number;
    mirrored: boolean;
    turn: number;
    at: number;
    drawAt: number;
    until: number;
}

interface Pen {
    from: number | null;
    to: number | null;
}

interface Sheet {
    percent: number;
    ink: number[];
}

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

interface SketchItView {
    endsAt: number | null;
    round: number;
    sketch: Sketch | null;
    finished: number[];
    sheets: { [slot: number]: Sheet } | null;
    endedAt: number | null;
    points: BySlot;
}

const pictured = [["Pillow", "Sausage"], ["Bone", "Lips", "Sock", "Tooth"], ["Boot", "Mustache", "Underpants", "Whale"], ["Frog", "Shark"], []];
const levels = ([
    ["zigzag", "heart", "moon", "lightning", "wave", "drop"],
    ["fish", "arrow", "crown", "mushroom", "spiral", "bell", "apple"],
    ["star", "house", "sailboat", "cat", "mug", "rocket", "cactus"],
    ["key", "umbrella", "duck", "pine", "rabbit", "car", "plane"],
    ["dinosaur", "castle", "butterfly", "snail", "robot", "octopus"],
] satisfies (keyof typeof outlines)[][]).map((names, level) => [...names.map((name) => outlines[name]), ...pictured[level].map(bodyOf)]);

export const drawings = [0, 1, 1, 2, 2, 3, 3, 4].map((level) => levels[level]);
export const rounds = drawings.length;

export const showFor = 2000;
export const vanishFor = 400;
export const drawFor = 8000;
export const revealFor = 4500;

const traceFor = 1200;

export const holdLeast = 400;

export const mostShown = 50;

export const paper = { x: 440, y: belowRound + tagHeight + gap, width: 1040, height: boardHeight - hudHeight - gap * 2 - tagHeight - belowRound - gap };
const middle = { x: paper.x + paper.width / 2, y: paper.y + paper.height / 2 };
const drawingSize = 600;
const dotGap = 80;
const inkWidth = strokes.bold * 2;

const frameSize = 740;
const captionHeight = 56;
const widestCard = 600;
const onPaper = (spot: Point): Point => ({ x: clamp(spot.x, paper.x, paper.x + paper.width), y: clamp(spot.y, paper.y, paper.y + paper.height) });

export const lineOf = (sketch: Pick<Sketch, "round" | "drawing" | "mirrored" | "turn">): Point[] => {
    const angle = (sketch.turn * Math.PI) / 180;
    const scale = drawingSize / 100;
    return curveOf(drawings[sketch.round - 1][sketch.drawing], 6).map(({ x, y }) => {
        const [across, down] = [(x - 50) * scale * (sketch.mirrored ? -1 : 1), (y - 50) * scale];
        return { x: middle.x + across * Math.cos(angle) - down * Math.sin(angle), y: middle.y + across * Math.sin(angle) + down * Math.cos(angle) };
    });
};

const frameOf = (spots: readonly Point[]) => {
    const [x, y] = [spots.reduce((sum, spot) => sum + spot.x, 0) / spots.length, spots.reduce((sum, spot) => sum + spot.y, 0) / spots.length];
    return { x, y, size: spots.reduce((sum, spot) => sum + apart(spot, { x, y }), 0) / spots.length };
};

const laidOver = (ink: readonly Point[], line: readonly Point[]): Point[] => {
    const [from, to] = [frameOf(ink), frameOf(line)];
    const size = clamp(to.size / Math.max(1, from.size), 0.7, 1.4);
    return ink.map(({ x, y }) => ({ x: to.x + (x - from.x) * size, y: to.y + (y - from.y) * size }));
};

const shapeShare = 0.6;
const shapeFar = 50;

export const percentOf = (line: readonly Point[], ink: readonly Point[]): number => {
    if (ink.length < 2) return 0;
    const even = line.reduce(extend, [line[0]]);
    const alike = (spots: readonly Point[], far?: number) => Math.min(closeness(spots, even, far), closeness(even, spots, far));
    const spared = clamp(1.8 - (ink.length / even.length) * 0.5, 0.3, 1);
    return Math.round(100 * spared * Math.max(alike(ink), shapeShare * alike(laidOver(ink, even), shapeFar) + (1 - shapeShare) * alike(ink)));
};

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
        game.best[slot] = Math.max(game.best[slot], percent);
    }
    effects.push({ kind: "sound", name: "award" }, { kind: "note", text: `Settled Round ${sketch.round}, Best ${Math.max(0, ...Object.values(game.sheets).map((sheet) => sheet.percent))}%` });
};

const isPen = (value: unknown): value is Pen => typeof value === "object" && value !== null && "from" in value && "to" in value;
const noPen: Pen = { from: null, to: null };

export const penOf = (sketch: Sketch, page: Pick<DrawPage, "secret" | "clickedAt">): Pen => {
    const pen = isPen(page.secret) ? page.secret : noPen;
    const clicked = page.clickedAt !== undefined && page.clickedAt >= sketch.drawAt && page.clickedAt < sketch.until ? page.clickedAt : null;
    const from = pen.from ?? clicked;
    return { from, to: pen.to ?? (from !== null && clicked !== null && clicked >= from + holdLeast ? clicked : null) };
};

const strokeLine = (context: CanvasRenderingContext2D, spots: readonly Point[], colour: string, traced = 1, isDrawing = false) => {
    if (!spots.length) return;
    const line = evenly(spots);
    drawChalk(context, traced < 1 ? upTo([line], line.length * traced) : [line], colour, inkWidth, isDrawing);
};

interface Step extends Point {
    at: number;
}
let trail: { key: string; steps: Step[] } = { key: "", steps: [] };

const drawOwn = (context: CanvasRenderingContext2D, sketch: Sketch, page: DrawPage, you: number, spot: Point) => {
    const key = `${you} ${sketch.at}`;
    if (trail.key !== key) trail = { key, steps: [] };
    const last = trail.steps.at(-1);
    if (page.now < sketch.until + clickBehind && (!last || apart(spot, last) >= strokes.thin)) trail.steps.push({ ...spot, at: page.now - clickBehind });
    const { from, to } = penOf(sketch, page);
    if (from === null) return;
    const start = Math.max(0, trail.steps.findLastIndex((step) => step.at <= from));
    const steps: Point[] = trail.steps.filter((step, index) => index >= start && step.at <= (to ?? sketch.until));
    const isDrawing = to === null && page.now < sketch.until;
    strokeLine(context, isDrawing ? [...steps, spot] : steps, lookOf(you).colour, 1, isDrawing);
};

const pencil = (context: Paint, x: number, y: number, length: number, turn: number, paint: string) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, paint, -length / 2, -8, length - 26, 15, 2);
    block(context, alpha(terrain.cap, alphas.faded), -length / 2, -8, length - 26, 4, 1);
    block(context, terrain.shadow, -length / 2, 2, length - 26, 5, 1);
    block(context, terrain.drift, -length / 2, -8, 14, 15, 1);
    block(context, terrain.bloom, -length / 2 - 11, -7, 12, 13, 4);
    shape(context, terrain.plaster, [[length / 2 - 26, -8], [length / 2 - 6, -2.5], [length / 2 - 6, 2], [length / 2 - 26, 7]]);
    shape(context, paint, [[length / 2 - 8, -3], [length / 2, -0.5], [length / 2 - 8, 2.5]]);
    context.restore();
};

const scrap = (context: Paint, x: number, y: number, turn: number, width: number, height: number, doodle: () => void) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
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

const paintDesk = (context: Paint) => {
    const random = seeded(101);
    flood(context, terrain.timber);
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
        block(context, alpha(colours.chrome, 0.4), ((board * 733) % 1500) + 200, top, 3, high, 0);
    }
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
    context.save();
    context.translate(316, 640);
    context.rotate(-0.3);
    block(context, terrain.bloom, -48, -24, 96, 46, 8);
    block(context, terrain.sail, -48, -24, 56, 46, 8);
    block(context, terrain.slate, -20, -24, 34, 46, 0);
    context.restore();
    for (let crumb = 0; crumb < 16; crumb++) disc(context, alpha(terrain.bloom, alphas.soft), between(random, 240, 400), between(random, 676, 716), between(random, 2, 4), 2);
    pencil(context, 220, 780, 270, -0.5, terrain.gold);
    pencil(context, 320, 890, 210, 0.2, terrain.tile);
    crumpled(context, 80, 900, 1.15);
    crumpled(context, 1600, 930, 0.9);
    shadow(context, 1640, 690, 46);
    block(context, terrain.water, 1600, 622, 78, 70, 12);
    block(context, alpha(terrain.cap, alphas.tint), 1608, 632, 9, 50, 4);
    block(context, terrain.deep, 1650, 622, 28, 70, 12);
    disc(context, terrain.cliff, 1639, 622, 28, 10);
    disc(context, colours.chrome, 1639, 621, 21, 7);
    line(context, terrain.sail, 4, [[1640, 618], [1672, 560], [1722, 494]]);
    for (const [colour, aside] of [[terrain.capShade, 9], [terrain.sail, -9]] as const) line(context, colour, 17, [[1674 + aside, 560], [1696 + aside * 1.4, 520], [1730 + aside * 0.4, 486]]);
    context.save();
    context.translate(1770, 280);
    context.rotate(0.1);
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
    disc(context, terrain.shadow, 1816, 766, 62, 54);
    for (const [colour, width] of [[terrain.tile, 18], [terrain.timber, 6]] as const) line(context, colour, width, [[1856, 734], [1902, 742], [1858, 776]]);
    disc(context, terrain.tile, 1810, 752, 56, 52);
    disc(context, terrain.plaster, 1810, 748, 50, 45);
    disc(context, terrain.timber, 1810, 751, 43, 37);
    disc(context, alpha(terrain.trunk, alphas.others), 1798, 744, 24, 14);
    nightfall(context, 0.1, 0.32);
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

const drawLife = (context: Paint, now: number) => {
    const [x, y] = [330 + Math.cos(now / 610) * 64 + Math.sin(now / 270) * 14, 236 + Math.sin(now / 480) * 40];
    const beat = 3 + 6 * Math.abs(Math.sin(now / 45));
    for (const way of [-1, 1]) disc(context, terrain.plaster, x + way * 6, y, beat, 6, way * 0.5);
    disc(context, terrain.trunk, x, y, 2.5, 7);
    smoke(context, 1806, 738, now, 1.9);
};

const dotsAlong = (from: number, long: number, home: number): number[] => Array.from({ length: Math.ceil(boardWidth / dotGap) }, (_, step) => (home % dotGap) + step * dotGap).filter((at) => at >= from + gap && at < from + long - gap);
const drawPaper = (context: CanvasRenderingContext2D) => {
    if (drawToyLayer(context, "sketchIt", "paper", (toys) => layPaper(toys, paper, dotsAlong(paper.x, paper.width, middle.x).flatMap((x) => dotsAlong(paper.y, paper.height, middle.y).map((y) => [x, y] as const))), lamplit)) return;
    drawLayer(context, "sketchIt", "paper", (layer) => {
        layer.save();
        layer.translate(middle.x, middle.y);
        layer.rotate(-0.012);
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
    }, 2.5);
};

const cardsFor = (count: number): Box[] => {
    const rows = count > 5 ? 2 : 1;
    const columns = Math.ceil(count / rows);
    const top = belowRound;
    const room = boardHeight - hudHeight - gap - top;
    const size = Math.floor(Math.min(widestCard, (boardWidth - edge * 2 - (columns - 1) * gap) / columns, (room - (rows - 1) * gap) / rows - captionHeight));
    return Array.from({ length: count }, (_, place) => {
        const row = Math.floor(place / columns);
        const inRow = Math.min(columns, count - row * columns);
        return { x: boardWidth / 2 + ((place % columns) - inRow / 2) * (size + gap) + gap / 2, y: top + (room - rows * (size + captionHeight) - (rows - 1) * gap) / 2 + row * (size + captionHeight + gap), width: size, height: size + captionHeight, radius: radii.panel };
    });
};

const drawSheets = (context: CanvasRenderingContext2D, sketch: Sketch, sheets: { [slot: number]: Sheet }, age: number, page: DrawPage) => {
    const slots = Object.keys(sheets).map(Number).sort((first, second) => sheets[second].percent - sheets[first].percent);
    if (!slots.length) return;
    const traced = ease(age / traceFor);
    const settled = ease((age - traceFor) / fadeFor);
    const most = sheets[slots[0]].percent;
    const line = lineOf(sketch);
    const base = context.globalAlpha;
    const boxes = cardsFor(slots.length);
    const size = boxes[0].width;
    if (!boxes.map((box) => drawCard(context, box, false)).every(Boolean)) drawBoxes(context, boxes, { fill: colours.surface });
    slots.forEach((slot, place) => {
        const box = boxes[place];
        const { percent, ink } = sheets[slot];
        const won = percent === most && percent > 0;
        if (won) {
            context.globalAlpha = base * settled;
            if (!drawCard(context, box, true)) drawBoxes(context, [box], { fill: colours.goodTonal, depth: null });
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
        strokeLine(context, spots, lookOf(slot).colour, traced);
        context.restore();
        const name = page.players?.find((player) => player.slot === slot)?.name ?? "";
        const text = `${Math.round(percent * traced)}%`;
        const baseline = box.y + size + captionHeight / 2 - gap / 4;
        const inset = padding + markers.small * 2 + ringGap;
        drawMarkers(context, [{ slot, x: box.x + padding + markers.small, y: baseline, size: markers.small }]);
        drawText(context, fitText(context, name, size - padding - inset - textWidth(context, "100%", sizes.title, 700) - gap / 2, sizes.label, 500), box.x + inset, baseline, { size: sizes.label, weight: 500, colour: slot === page.you ? colours.text : colours.textSoft });
        drawText(context, text, box.x + size - padding, baseline, { size: sizes.title, weight: 700, align: "right" });
    });
};

const hintOf = (sketch: Sketch, page: DrawPage) => {
    if (page.now < sketch.drawAt) return "Remember it";
    const { from, to } = penOf(sketch, page);
    return from === null ? "Click to start" : to === null ? "Click to finish" : "Done";
};

export default {
    id: "sketchIt",
    title: "Sketch It",
    rules: ["Remember the drawing", "Then draw it in one line"],
    blurb: "Draw it again from memory",
    track: "think",
    mouse: "point",
    luckySpots: ({ sketch, endedAt }, now) => (sketch && endedAt === null && now < sketch.until - luckyFor ? [[232, 175], [398, 400], [1510, 640], [1745, 680]].map(([x, y]) => ({ x, y })) : []),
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
        points: zeros(slots),
        best: zeros(slots),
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
            const seen = now - behindHost(lags, slot, grace);
            if (!pen || pen.to !== null || !position || seen >= sketch.until) continue;
            if (extend(game.inks[slot], onPaper(position)).length >= mostInk) pen.to = Math.round(seen);
        }
        const everyone = now >= sketch.drawAt && game.slots.every((slot) => game.away?.has(slot) || (game.pens[slot] ?? noPen).to !== null);
        if (everyone || now >= sketch.until + grace) settle(game, sketch, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const sketch = game.sketch;
        if (!sketch || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot)) return;
        const seen = Math.round(now - message.lag);
        if (seen < sketch.drawAt || seen >= sketch.until) return;
        const pen = game.pens[slot];
        if (!pen) {
            const spot = onPaper(message);
            game.pens[slot] = { from: seen, to: null };
            game.inks[slot] = [{ x: Math.round(spot.x), y: Math.round(spot.y) }];
            effects.push({ kind: "sound", name: "tick", slot });
        } else if (pen.to === null && seen >= pen.from! + holdLeast) {
            finish(game.inks[slot], onPaper(message));
            pen.to = seen;
            effects.push({ kind: "sound", name: "hit", slot });
        }
    },

    view: (game, now) => ({
        endsAt: !game.sketch || game.endedAt !== null ? game.nextAt : now < game.sketch.drawAt ? game.sketch.drawAt : game.sketch.until,
        round: game.round,
        sketch: game.sketch,
        finished: game.slots.filter((slot) => (game.pens[slot] ?? noPen).to !== null),
        sheets: game.sheets,
        endedAt: game.endedAt,
        points: game.points,
    }),

    secret: (game, slot): Pen => game.pens[slot] ?? noPen,

    marks: allHidden,

    control: () => pointing,

    bot: (view, page) => {
        const sketch = view.sketch;
        const pen = isPen(page.secret) ? page.secret : noPen;
        if (!sketch || view.endedAt !== null || pen.to !== null || page.now < sketch.drawAt + 300 + 500 * page.luck(`start ${sketch.round}`)) return null;
        const line = lineOf(sketch);
        const luck = (key: string) => page.luck(`${key} ${sketch.round}`) - 0.5;
        const share = pen.from === null ? 0 : (page.now - pen.from) / (4200 + 1600 * luck("pace"));
        const spot = line[Math.min(line.length - 1, Math.floor(share * line.length))];
        const size = 1 + 0.36 * luck("size");
        const wobble = 14 + 30 * (0.5 + luck("hand"));
        const aim = { x: middle.x + (spot.x - middle.x) * size + 100 * luck("across") + wobble * Math.sin(share * 17 + 9 * luck("sway")), y: middle.y + (spot.y - middle.y) * size + 100 * luck("down") + wobble * Math.sin(share * 23 + 9 * luck("roll")) };
        return { ...aim, click: pen.from === null || share >= 1.05 };
    },

    draw: (context, view, page) => {
        const { sketch, endedAt } = view;
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        const drawing = sketch && endedAt === null && page.now >= sketch.drawAt && penOf(sketch, page).to === null;
        layAhead("sketchIt", () => drawPaper(context));
        if (drawToyLayer(context, "sketchItDesk", "camp", layCamp, camp)) {
            stirCamp(context, page.now, (drawing && spot) || null);
            readyCards(context, cardsFor(Object.keys(view.points).length)[0]);
        } else {
            drawLayer(context, "sketchItDesk", "desk", paintDesk, 1.9);
            drawLife(context, page.now);
        }
        drawRound(context, Math.max(view.round, 1), rounds);
        const base = context.globalAlpha;
        const revealed = endedAt === null ? 0 : Math.min(ease((page.now - endedAt) / fadeFor), view.round === rounds ? 1 : ease((endedAt + revealFor - lead - page.now) / fadeFor));
        const inked = endedAt === null ? ease((page.now - (sketch?.at ?? Infinity)) / fadeFor) : 1 - ease((page.now - endedAt) / fadeFor);
        const since = page.now - (endedAt ?? page.now);
        const paperShown = endedAt === null ? (view.round > 1 ? 1 : inked) : Math.max(1 - ease(since / fadeFor - 1), view.round === rounds ? 0 : ease((since - revealFor + lead) / fadeFor + 2));
        if (paperShown > 0) {
            context.globalAlpha = base * paperShown;
            drawPaper(context);
        }
        if (sketch && inked > 0) {
            const hint = hintOf(sketch, page);
            context.globalAlpha = base * inked * ease(shownFor("sketchItHint", hint, page.now) / fadeFor);
            drawText(context, hint, middle.x, paper.y + gap + sizes.body / 2, { size: sizes.body, weight: 700, align: "center" });
            const shown = clamp((sketch.drawAt - page.now) / vanishFor, 0, 1);
            context.globalAlpha = base * inked * shown;
            if (shown > 0) strokeLine(context, lineOf(sketch), colours.text);
            context.globalAlpha = base * inked;
            if (you !== undefined && spot && page.now >= sketch.drawAt) drawOwn(context, sketch, page, you, onPaper(spot));
            drawFinds(context, view.finished.map((slot) => ({ slot })), middle.x, belowRound);
        }
        if (sketch && view.sheets && endedAt !== null && revealed > 0) {
            context.globalAlpha = base * revealed;
            drawSheets(context, sketch, view.sheets, page.now - endedAt, page);
        }
        context.globalAlpha = base;
        if (you === undefined || !spot) return;
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
        if (drawing) drawProgressRing(context, spot.x, spot.y, pointerSize, (sketch.until - page.now) / drawFor, sketch.until - page.now < 2500 ? colours.warning : colours.accent);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Old Master",
        lines: ["Drew it as if it never left", "A steady hand with a long memory"],
        lowest: false,
        entries: game.slots.filter((slot) => game.best[slot] > 0).map((slot) => ({ slot, value: game.best[slot], text: `${game.best[slot]}% Alike` })),
    }),
} satisfies MiniGame<SketchItGame, SketchItView>;

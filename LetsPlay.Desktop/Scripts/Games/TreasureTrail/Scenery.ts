import type { Point } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { disc, vignette } from "../Scenery.ts";
import type { Paint } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, drawLayer, softLines, strokes } from "../Theme.ts";
import type { BoardSpec } from "./Boards/Board.ts";
import { woodenBridge } from "./Boards/Pieces.ts";
import type { Board } from "./Map.ts";

const cornerBlur = 24;
const softener = (context: Paint) => {
    const canvas = document.createElement("canvas");
    const still = context.getTransform();
    const blur = cornerBlur * still.a;
    // Wider all round, or the blur would fade the land out at the board's edge
    const rim = Math.ceil(blur * 3);
    Object.assign(canvas, { width: context.canvas.width + rim * 2, height: context.canvas.height + rim * 2 });
    const mask = canvas.getContext("2d")!;
    return (colour: string, draw: (mask: Paint) => void) => {
        const cover = (tone: string, how: GlobalCompositeOperation) => {
            mask.globalCompositeOperation = how;
            mask.fillStyle = tone;
            mask.fillRect(0, 0, canvas.width, canvas.height);
        };
        mask.resetTransform();
        cover("#000000", "source-over");
        mask.save();
        mask.setTransform(still.a, still.b, still.c, still.d, rim, rim);
        softLines(mask);
        mask.fillStyle = mask.strokeStyle = "#ffffff";
        draw(mask);
        mask.restore();
        mask.save();
        mask.globalCompositeOperation = "copy";
        mask.filter = `blur(${blur}px) contrast(${blur * 2.5})`;
        mask.drawImage(canvas, 0, 0);
        mask.restore();
        context.save();
        context.resetTransform();
        context.globalCompositeOperation = "multiply";
        context.filter = "invert(1)";
        context.drawImage(canvas, -rim, -rim);
        context.filter = "none";
        cover(colour, "multiply");
        context.globalCompositeOperation = "lighter";
        context.drawImage(canvas, -rim, -rim);
        context.restore();
    };
};

const paintStill = (context: Paint, board: Board) => {
    const { spec } = board;
    const { ground } = spec;
    const land = board.trails.filter((trail) => !trail.bridge);
    context.fillStyle = ground.open;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.strokeStyle = ground.speck;
    context.lineWidth = strokes.hair;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    for (const speck of board.specks) {
        context.moveTo(speck.x - 14, speck.y);
        context.quadraticCurveTo(speck.x, speck.y - 8, speck.x + 14, speck.y);
    }
    context.stroke();
    spec.under(context);
    const trace = (onto: Paint, corners: readonly Point[]) => corners.forEach((point, index) => (index ? onto.lineTo(point.x, point.y) : onto.moveTo(point.x, point.y)));
    const soft = softener(context);
    for (const { colour, width, drop = 0 } of ground.bands) {
        soft(colour, (mask) => {
            mask.translate(0, drop);
            mask.lineWidth = width;
            mask.beginPath();
            for (const trail of land) trace(mask, trail.points);
            for (const scrap of board.scraps) {
                trace(mask, scrap);
                mask.closePath();
            }
            for (const islet of board.islets) trace(mask, [board.spaces[islet], { x: board.spaces[islet].x + 0.1, y: board.spaces[islet].y }]);
            mask.stroke();
            for (const filled of [...board.scraps, ...board.fills]) {
                mask.beginPath();
                trace(mask, filled);
                mask.fill();
            }
        });
    }
    board.patches.forEach((patch, index) => disc(context, ground.patch, patch.x, patch.y, 20 + (index % 7) * 3, 11 + (index % 5) * 2));
    context.strokeStyle = ground.tuft;
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (const tuft of board.tufts) {
        context.moveTo(tuft.x - 5, tuft.y);
        context.lineTo(tuft.x - 2, tuft.y - 7);
        context.moveTo(tuft.x + 1, tuft.y);
        context.lineTo(tuft.x + 4, tuft.y - 6);
    }
    context.stroke();
    spec.detail(context);
    for (const trail of board.trails) if (trail.bridge) (spec.bridge ?? woodenBridge)(context, trail.points[0], trail.points.at(-1)!);
    const spots = land.map((trail) => trail.spaces.map((space) => board.spaces[space]));
    for (const [colour, width, dash] of [
        [alpha(ground.trail, 0.55), 26, []],
        [colours.textSoft, strokes.bold, [1, 15]],
    ] as const) {
        context.strokeStyle = colour;
        context.lineWidth = width;
        context.lineCap = "round";
        context.setLineDash([...dash]);
        context.beginPath();
        for (const trail of spots) trace(context, trail);
        context.stroke();
    }
    context.setLineDash([]);
    const standing = [...board.props.map((prop) => ({ y: prop.y, paint: () => (prop.kind === 0 ? spec.grow.tree : spec.grow.stone)(context, prop.x, prop.y, prop.size) })), ...spec.landmarks.map((landmark) => ({ y: landmark.y, paint: () => landmark.paint(context, landmark.x, landmark.y) }))];
    for (const thing of standing.sort((first, second) => first.y - second.y)) thing.paint();
    const light = context.createRadialGradient(boardWidth * 0.2, boardHeight * 0.1, 0, boardWidth * 0.2, boardHeight * 0.1, boardWidth);
    light.addColorStop(0, "rgba(255, 226, 170, 0.20)");
    light.addColorStop(0.45, "rgba(255, 226, 170, 0.04)");
    light.addColorStop(1, "rgba(4, 10, 30, 0.30)");
    context.fillStyle = light;
    context.fillRect(0, 0, boardWidth, boardHeight);
    vignette(context, 0.3);
};

const evening = "#0b1233";
const sunset = "#e0753d";

const drawEvening = (context: Paint, lamps: BoardSpec["lamps"], dusk: number) => {
    if (dusk <= 0) return;
    const glow = context.createLinearGradient(0, boardHeight, boardWidth, 0);
    glow.addColorStop(0, alpha(sunset, 0));
    glow.addColorStop(1, alpha(sunset, 0.2 * Math.sin(Math.PI * dusk)));
    context.fillStyle = glow;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.fillStyle = alpha(evening, 0.5 * dusk);
    context.fillRect(0, 0, boardWidth, boardHeight);
    const lit = clamp(dusk * 2 - 0.6, 0, 1);
    if (lit <= 0) return;
    context.save();
    context.globalAlpha *= lit;
    for (const [x, y, radius] of lamps) drawGlow(context, x, y, radius, colours.warning);
    context.restore();
};

export const drawScenery = (context: Paint, board: Board, now: number, dusk = 0): void => {
    drawLayer(context, "scenery", board.id, (still) => paintStill(still, board));
    board.spec.moving(context, now);
    board.spec.weather?.(context, now);
    drawEvening(context, board.spec.lamps, board.spec.night ? dusk * 0.3 : dusk);
};

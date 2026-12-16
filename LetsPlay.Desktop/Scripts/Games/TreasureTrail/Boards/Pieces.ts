import type { Point } from "../../Contract.ts";
import { apart } from "../../Geometry.ts";
import { block, disc, line, shape } from "../../Scenery.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { boardHeight, boardWidth, colours, drawGlow, strokes, terrain } from "../../Theme.ts";

export const spotsAlong = (from: Point, to: Point): { length: number; at: (walked: number, side: number) => Spot } => {
    const length = apart(to, from);
    const [alongX, alongY] = [(to.x - from.x) / length, (to.y - from.y) / length];
    return { length, at: (walked, side) => [from.x + alongX * walked - alongY * side, from.y + alongY * walked + alongX * side] };
};

export const woodenBridge = (context: Paint, from: Point, to: Point): void => {
    const { length, at } = spotsAlong(from, to);
    line(context, terrain.shadow, 46, [at(34, 0), at(length - 34, 0)], "butt");
    for (let walked = 36; walked < length - 34; walked += 13) line(context, terrain.plank, 9, [at(walked, -20), at(walked, 20)]);
    for (const side of [-24, 24]) {
        line(context, terrain.trunk, strokes.thin, [at(30, side), at(length - 30, side)]);
        for (let walked = 36; walked < length - 30; walked += 52) disc(context, terrain.trunk, ...at(walked, side), 4);
    }
};

const banks = (context: Paint, now: number, pace: number, colour: string) => {
    for (let bank = 0; bank < 4; bank++) {
        const x = ((now / pace + bank * 620) % (boardWidth + 900)) - 450;
        const y = 180 + bank * 230 + Math.sin(now / 9000 + bank) * 30;
        for (const [along, high, wide] of [[-120, 14, 170], [60, -18, 210], [190, 22, 140]]) disc(context, colour, x + along, y + high, wide, wide * 0.36);
    }
};
export const cloudShadows = (context: Paint, now: number): void => banks(context, now, 34, "rgba(0, 0, 0, 0.05)");
export const mist = (context: Paint, now: number): void => banks(context, now, 60, "rgba(255, 255, 255, 0.022)");

export const fallingLeaves = (context: Paint, now: number, tones: readonly string[], count = 14): void => {
    for (let leaf = 0; leaf < count; leaf++) {
        const fall = (now / (11000 + (leaf % 5) * 1300) + leaf * 0.31) % 1;
        const x = ((leaf * 283.7) % boardWidth) + Math.sin(now / 1300 + leaf) * 46;
        disc(context, tones[leaf % tones.length], x, fall * (boardHeight + 40) - 20, 6, 2.6, Math.sin(now / 700 + leaf) * 1.2);
    }
};

export const campfire = (context: Paint, x: number, y: number) => {
    disc(context, terrain.shadow, x, y + 1, 19, 8);
    for (const stoneAt of [-14, -7, 0, 7, 14]) disc(context, terrain.rock, x + stoneAt, y + 3 - Math.abs(stoneAt) * 0.3, 4.5, 3.5);
    line(context, terrain.trunk, 5, [[x - 10, y], [x + 9, y - 7]]);
    line(context, terrain.timber, 5, [[x + 10, y], [x - 9, y - 7]]);
};

export const ship = (context: Paint, x: number, y: number, size: number, heading: 1 | -1, flag: string) => {
    const at = (alongX: number, alongY: number): Spot => [x + alongX * size * heading, y + alongY * size];
    for (const [mast, top] of [
        [-34, -86],
        [0, -112],
        [36, -88],
    ]) {
        line(context, terrain.trunk, 4 * size, [at(mast, -8), at(mast, top)]);
        for (const [low, high, wide] of [
            [-24, -56, 30],
            [-58, top + 8, 22],
        ]) {
            shape(context, terrain.sail, [at(mast - 4, high), at(mast + wide * 0.5, (low + high) / 2 - 4), at(mast - 4, low)], 10 * size);
        }
    }
    shape(context, terrain.timber, [at(-72, -28), at(-48, -22), at(-44, -10), at(50, -10), at(84, -24), at(66, 18), at(-62, 18)], 14 * size);
    line(context, terrain.plank, 4 * size, [at(-62, -2), at(62, -2)]);
    for (const port of [-36, -14, 8, 30]) disc(context, colours.chrome, ...at(port, 7), 3 * size);
    shape(context, flag, [at(0, -126), at(-22, -119), at(0, -112)]);
};

const fading = (context: Paint, age: number, lasts: number, draw: (share: number) => void) => {
    if (age >= lasts) return;
    context.save();
    context.globalAlpha *= Math.min(1, age / 500, (lasts - age) / 900);
    draw(age / lasts);
    context.restore();
};

export const petals = (context: Paint, now: number, age: number): void => fading(context, age, 7000, () => fallingLeaves(context, now * 2.2, ["#ff8fb8", "#ffd166", "#ff6f91", "#fff1f5"], 60));

export const warmRain = (context: Paint, now: number, age: number): void =>
    fading(context, age, 6000, () => {
        for (let drop = 0; drop < 110; drop++) {
            const [x, y] = [(drop * 197.3) % (boardWidth + 80), ((now * 0.9 + drop * 431.7) % (boardHeight + 60)) - 30];
            line(context, drop % 5 ? "rgba(178, 235, 255, 0.55)" : "rgba(255, 170, 190, 0.8)", 3, [[x, y], [x - 8, y + 28]]);
        }
    });

export const tide = (context: Paint, now: number, age: number): void =>
    fading(context, age, 5000, (share) => {
        for (const [row, colour] of ["rgba(120, 215, 245, 0.34)", "rgba(205, 244, 255, 0.4)"].entries()) {
            const reach = Math.sin(share * Math.PI) * (330 - row * 90);
            context.fillStyle = colour;
            context.beginPath();
            context.moveTo(0, boardHeight);
            for (let x = 0; x <= boardWidth; x += 40) context.lineTo(x, boardHeight - reach - Math.sin(x / 120 + now / 420 + row) * 18);
            context.lineTo(boardWidth, boardHeight);
            context.fill();
        }
    });

export const skyLanterns = (context: Paint, now: number, age: number): void =>
    fading(context, age, 8000, (share) => {
        for (let each = 0; each < 26; each++) {
            const x = ((each * 331.7) % boardWidth) + Math.sin(now / 1500 + each) * 18;
            const y = boardHeight + 60 - ((share * 1.5 + ((each * 0.37) % 1)) % 1.3) * (boardHeight + 160);
            const colour = ["#ff9f43", "#ff6b6b", "#feca57"][each % 3];
            drawGlow(context, x, y, 62, colour);
            block(context, colour, x - 14, y - 18, 28, 34, 11);
            block(context, "#fff3c4", x - 6, y - 8, 12, 18, 6);
        }
    });

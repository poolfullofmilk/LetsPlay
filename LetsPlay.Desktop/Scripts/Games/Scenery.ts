import type { Positions, Random } from "./Contract.ts";
import { traceSoft } from "./Outline.ts";
import { between, pick, seeded } from "./Random.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, drawStill, strokes, swell, terrain, toneOf } from "./Theme.ts";
import { flicker, lightUp } from "./Toy/Light.ts";
import * as models from "./Toy/Models.ts";
import { rgbaOf } from "./Toy/Mould.ts";
import { moves } from "./Toy/Movers.ts";
import { darken, glowing, isRecording, movingTone, recorded, stand, toned } from "./Toy/Record.ts";
import { drawPlume, drawPuff, steam } from "./Toy/Smoke.ts";
import { drawToyLayer, hasToys } from "./Toy/Toys.ts";

export type Paint = CanvasRenderingContext2D;
export type Spot = readonly [x: number, y: number];

const fades = [[0, 1], [0.45, 0.85], [0.75, 0.35], [1, 0]] as const;
export const shade = (context: Paint, x: number, y: number, radiusX: number, radiusY = radiusX, tilt = 0, strength = 0.3): void => {
    context.save();
    context.translate(x, y);
    context.rotate(tilt);
    context.scale(1, radiusY / radiusX);
    const soft = context.createRadialGradient(0, 0, 0, 0, 0, radiusX * 1.3);
    for (const [share, left] of fades) soft.addColorStop(share, `rgba(0, 0, 0, ${strength * left})`);
    context.fillStyle = soft;
    context.beginPath();
    context.arc(0, 0, radiusX * 1.3, 0, Math.PI * 2);
    context.fill();
    context.restore();
};

export const aloft = (context: Paint, x: number, y: number, radius: number, up: number, strength = 0.34): void => shade(context, x + up, y + up * 1.4, radius, radius * 0.72, 0, strength / (1 + up / 90));

const castsFrom = 24;
const cast = (context: Paint, wide: number, paint: () => void) => {
    if (wide >= castsFrom || !context.shadowBlur) return paint();
    const colour = context.shadowColor;
    context.shadowColor = "transparent";
    paint();
    context.shadowColor = colour;
};

export const disc = (context: Paint, colour: string | CanvasGradient, x: number, y: number, radiusX: number, radiusY = radiusX, tilt = 0): void => {
    if (colour === terrain.shadow) return shade(context, x, y, radiusX, radiusY, tilt);
    if (moves(context, 0, toneOf(colour), [colour, x, y, radiusX, radiusY, tilt])) return;
    context.fillStyle = colour;
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, tilt, 0, Math.PI * 2);
    cast(context, 2 * Math.min(radiusX, radiusY), () => context.fill());
};

export const ring = (context: Paint, colour: string, width: number, x: number, y: number, radiusX: number, radiusY = radiusX, tilt = 0): void => {
    if (moves(context, 1, colour, [colour, width, x, y, radiusX, radiusY, tilt])) return;
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.beginPath();
    context.ellipse(x, y, Math.max(0, radiusX), Math.max(0, radiusY), tilt, 0, Math.PI * 2);
    cast(context, width, () => context.stroke());
};

export const flood = (context: Paint, fill: Paint["fillStyle"]): void => {
    if (typeof fill === "string" && fill.length === 7 && fill !== colours.surface && !isRecording(context) && drawToyLayer(context, "flood", fill, recorded((wall) => flood(wall, movingTone(fill)), 1))) return;
    context.fillStyle = fill;
    context.fillRect(0, 0, boardWidth, boardHeight);
};

export const shape = (context: Paint, colour: string, corners: readonly Spot[], reach = 14): void => {
    if (moves(context, 2, colour, [colour, corners, reach])) return;
    context.fillStyle = colour;
    context.beginPath();
    traceSoft(context, corners, reach);
    const spanOf = (axis: 0 | 1) => Math.max(...corners.map((corner) => corner[axis])) - Math.min(...corners.map((corner) => corner[axis]));
    cast(context, Math.min(spanOf(0), spanOf(1)), () => context.fill());
};

export const block = (context: Paint, colour: string, x: number, y: number, width: number, height: number, radius: number | number[] = 2): void => {
    if (moves(context, 3, colour, [colour, x, y, width, height, radius])) return;
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(x, y, width, height, typeof radius === "number" ? radius && Math.max(radius, Math.min(Math.abs(width), Math.abs(height), 36) * 0.28) : radius);
    cast(context, Math.min(Math.abs(width), Math.abs(height)), () => context.fill());
};

export const frame = (context: Paint, x: number, y: number, width: number, height: number, radius: number): void => {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    cast(context, context.lineWidth, () => context.stroke());
};

export const traceCurve = (context: Paint, corners: readonly Spot[]): void => {
    context.beginPath();
    context.moveTo(...corners[0]);
    for (let index = 1; index < corners.length - 1; index++) {
        const [corner, next] = [corners[index], corners[index + 1]];
        const last = index === corners.length - 2;
        context.quadraticCurveTo(corner[0], corner[1], last ? next[0] : (corner[0] + next[0]) / 2, last ? next[1] : (corner[1] + next[1]) / 2);
    }
    if (corners.length === 2) context.lineTo(...corners[1]);
};

export const line = (context: Paint, colour: string, width: number, corners: readonly Spot[], cap: CanvasLineCap = "round"): void => {
    if (corners.length > 1 && moves(context, 4, colour, [colour, width, corners, cap])) return;
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.lineCap = cap;
    context.lineJoin = "round";
    traceCurve(context, corners);
    cast(context, width, () => context.stroke());
};

const strands = [[5.2, "", 0.05, 0], [3.4, "", 0.08, 0], [2, "", 0.12, 0], [1.4, colours.chrome, 0.4, -0.16], [1, "", 1, 0], [0.32, "#ffffff", 0.5, 0.24]] as const;
export const thread = (context: Paint, colour: string, width: number, strength: number, [fromX, fromY]: Spot, [toX, toY]: Spot): void => {
    const long = Math.hypot(toX - fromX, toY - fromY);
    if (!long) return;
    const [acrossX, acrossY] = [(fromY - toY) / long, (toX - fromX) / long];
    const lit = (-0.55 * acrossX - 0.83 * acrossY) * width;
    const base = context.globalAlpha;
    context.lineCap = "round";
    for (const [wide, tone, share, up] of strands) {
        const [asideX, asideY] = [acrossX * lit * up, acrossY * lit * up];
        context.globalAlpha = base * strength * share;
        context.strokeStyle = tone || colour;
        context.lineWidth = width * wide;
        context.beginPath();
        context.moveTo(fromX + asideX, fromY + asideY);
        context.lineTo(toX + asideX, toY + asideY);
        context.stroke();
    }
    context.globalAlpha = base;
};

export const pool = (context: Paint, colour: string, corners: readonly Spot[]): void => {
    const middle = (index: number): Spot => {
        const [one, other] = [corners[index % corners.length], corners[(index + 1) % corners.length]];
        return [(one[0] + other[0]) / 2, (one[1] + other[1]) / 2];
    };
    context.fillStyle = colour;
    context.beginPath();
    context.moveTo(...middle(0));
    for (let index = 1; index <= corners.length; index++) context.quadraticCurveTo(...corners[index % corners.length], ...middle(index));
    context.fill();
};

export const shadow = (context: Paint, x: number, y: number, radius: number): void => shade(context, x, y, radius * 1.25, radius * 0.42, 0, 0.4);

export const road = (context: Paint, colour: string, width: number, corners: readonly Spot[]): void => {
    line(context, terrain.shadow, width + 6, corners, "butt");
    line(context, colour, width, corners, "butt");
};

export const luckAt = (x: number, y: number): Random => seeded(Math.round(x) * 7919 + Math.round(y) * 104729);

const leafTones = ["#6fae4c", "#8fbf52", "#4f9a4a", "#a8bf4a", "#5fa562"];
const pineTones = ["#3f8a5c", "#357a55", "#4f9a62", "#5a9a55"];
const palmTones = ["#6fbf4c", "#57a94a", "#86c452"];

export const house = (context: Paint, x: number, y: number, size: number, wall: string, roof: string, lit = false): void => {
    const luck = luckAt(x + 3, y);
    const variant = Math.floor(luck() * 4);
    if (stand(context, `house${variant}${lit}`, (isNight) => models.house(variant, lit || isNight), x, y - 14 * size, { size, tint: toned(wall), other: toned(roof), turn: between(luck, -0.42, 0.42) })) return;
    const random = luckAt(x, y);
    const [ridge, high, door, beams, boxes] = [pick(random, [4, 14, 19]), between(random, 42, 52), pick(random, [-11, 0, 0, 11]), random() < 0.4, random() < 0.5];
    const at = (alongX: number, up: number): Spot => [x + alongX * size, y - up * size];
    shadow(context, x, y, 30 * size);
    block(context, wall, ...at(-19, 26), 38 * size, 26 * size);
    block(context, terrain.shadow, ...at(4, 26), 15 * size, 26 * size);
    if (beams) for (const beam of [-19, -6, 5, 17]) block(context, terrain.timber, ...at(beam, 23), 2 * size, 23 * size, 0);
    shape(context, roof, [at(-26, 22), at(-ridge, high), at(ridge, high), at(26, 22)]);
    shape(context, terrain.shadow, [at(-26, 22), at(-23, 28), at(23, 28), at(26, 22)]);
    block(context, terrain.timber, ...at(door - 5, 15), 10 * size, 15 * size);
    for (const side of [-13, 0, 13].filter((place) => Math.abs(place - door) > 8)) {
        block(context, lit ? colours.warning : terrain.water, ...at(side - 3, 18), 6 * size, 7 * size, 1);
        if (boxes) block(context, terrain.bloom, ...at(side - 4, 10.5), 8 * size, 2 * size, 1);
    }
};

export const church = (context: Paint, x: number, y: number, size: number, wall: string, roof: string, lit = false): void => {
    if (stand(context, `church${lit}`, () => models.church(lit), x - 6 * size, y - 20 * size, { size, tint: toned(wall), other: toned(roof), turn: between(luckAt(x, y), -0.3, 0.3) })) return;
    house(context, x + 18 * size, y, size, wall, roof, lit);
    block(context, wall, x - 24 * size, y - 54 * size, 22 * size, 54 * size);
    shape(context, roof, [
        [x - 28 * size, y - 52 * size],
        [x - 13 * size, y - 90 * size],
        [x + 2 * size, y - 52 * size],
    ]);
    disc(context, lit ? colours.warning : terrain.water, x - 13 * size, y - 40 * size, 5 * size);
    block(context, terrain.timber, x - 18 * size, y - 16 * size, 10 * size, 16 * size);
    block(context, colours.warning, x - 14 * size, y - 100 * size, 2.5 * size, 13 * size, 0);
    block(context, colours.warning, x - 17 * size, y - 96 * size, 8.5 * size, 2.5 * size, 0);
};

export const mountain = (context: Paint, x: number, y: number, size: number): void => {
    const random = luckAt(x, y);
    const at = (alongX: number, up: number): Spot => [x + alongX * size, y - up * size];
    const high = between(random, 138, 160);
    const [left, right] = [
        [between(random, -58, -38), between(random, 62, 92)],
        [between(random, 42, 64), between(random, 62, 96)],
    ];
    const down = ([alongX, up]: number[], share: number): Spot => at(alongX * share, high + (up - high) * share);
    shape(context, terrain.rock, [at(-100, 0), at(left[0], left[1]), at(0, high), at(right[0], right[1]), at(104, 0)], 24 * size);
    shape(context, terrain.crag, [at(8, 0), at(18, 60), at(0, high), at(right[0], right[1]), at(104, 0)], 24 * size);
    shape(context, terrain.shadow, [at(-60, 0), at(left[0] + 8, left[1] - 12), at(-18, 38), at(-26, 0)], 12 * size);
    shape(context, terrain.cap, [at(0, high), down(left, 0.7), at(-20, high - 46), at(-10, high - 62), at(2, high - 44)], 24 * size);
    shape(context, terrain.capShade, [at(0, high), at(2, high - 44), at(14, high - 60), at(22, high - 42), down(right, 0.72)], 24 * size);
    for (const [alongX, wide, deep] of [
        [-70, 48, 15],
        [0, 66, 21],
        [72, 50, 16],
    ]) disc(context, terrain.snow, x + alongX * size, y + 4 * size, wide * size, deep * size);
};

const bareTree = (context: Paint, random: Random, colour: string, x: number, y: number, size: number) => {
    const high = between(random, 44, 60) * size;
    line(context, colour, 5 * size, [[x, y], [x + 3 * size, y - high]]);
    for (const [up, side] of [[0.42, -1], [0.55, 1], [0.7, -1], [0.8, 1]]) line(context, colour, 2.5 * size, [[x + 2 * size, y - high * up], [x + side * 10 * size, y - high * (up + 0.1)], [x + side * between(random, 13, 20) * (1.3 - up) * size, y - high * (up + 0.3)]]);
};

export const pine = (context: Paint, x: number, y: number, size: number, snowy = false): void => {
    const luck = luckAt(x + 5, y);
    const variant = Math.floor(luck() * 4);
    if (stand(context, `pine${variant}${snowy}`, () => models.pine(variant, snowy), x, y, { size: size * between(luck, 0.8, 1.15), tint: pick(luck, pineTones), turn: luck() * 6 })) return;
    const random = luckAt(x, y);
    const [high, wide, count, dry] = [between(random, 54, 88) * size, between(random, 18, 27) * size, 2 + Math.floor(random() * 3), random() < 0.06];
    const colour = pick(random, [terrain.pine, terrain.pine, terrain.canopy, terrain.crown, terrain.moss]);
    shadow(context, x, y, wide * 0.8);
    if (dry) return bareTree(context, random, terrain.trunk, x, y, size);
    block(context, terrain.trunk, x - 3 * size, y - 10 * size, 6 * size, 10 * size, 0);
    const step = (high - 5 * size) / (count + 0.9);
    for (let tier = 0; tier < count; tier++) {
        const [half, foot] = [wide * (1 - tier / (count + 0.7)), y - 5 * size - tier * step];
        const top = foot - step * 1.9;
        shape(context, colour, [[x, top], [x + half, foot], [x + half * 0.45, foot - 3 * size], [x, foot + 2 * size], [x - half * 0.45, foot - 3 * size], [x - half, foot]]);
        shape(context, terrain.shadow, [[x, top], [x + half, foot], [x + half * 0.45, foot - 3 * size], [x + 1, foot + 2 * size]]);
        if (snowy) shape(context, terrain.cap, [[x, top], [x - half, foot], [x - half * 0.3, foot - 6 * size]]);
    }
};

export const bush = (context: Paint, random: Random, x: number, y: number, size: number) => {
    const luck = luckAt(x + 5, y);
    const variant = Math.floor(luck() * 4);
    if (stand(context, `bush${variant}`, () => models.bush(variant), x, y, { size: size * between(luck, 0.8, 1.1), tint: pick(luck, leafTones), turn: luck() * 6 })) return;
    const [wide, flowers] = [between(random, 13, 20) * size, random() < 0.6 ? pick(random, [terrain.bloom, terrain.sail, terrain.gold]) : null];
    shadow(context, x, y, wide);
    for (const [colour, alongX, up, share] of [[terrain.frond, 0.45, 0.42, 0.66], [terrain.frond, -0.35, 0.4, 0.74], [terrain.leaf, -0.2, 0.62, 0.56]] as const) disc(context, colour, x + alongX * wide, y - up * wide, share * wide, share * wide * 0.8);
    if (flowers) for (let flower = 0; flower < 5; flower++) disc(context, flowers, x + between(random, -0.75, 0.75) * wide, y - between(random, 0.25, 1) * wide, 2.2 * size);
};

export const palm = (context: Paint, x: number, y: number, size: number, high = 34): void => {
    const luck = luckAt(x + 5, y);
    const variant = Math.floor(luck() * 4);
    if (stand(context, `palm${variant}`, () => models.palm(variant), x, y, { size: size * between(luck, 0.85, 1.1) * (0.7 + 0.3 * Math.min(1, high / 34)), tint: pick(luck, palmTones), turn: luck() * 6 })) return;
    const random = luckAt(x, y);
    const [lean, tall] = [between(random, -10, 10), high * between(random, 0.8, 1.35)];
    shadow(context, x, y, 13 * size);
    context.strokeStyle = terrain.trunk;
    context.lineCap = "round";
    context.lineWidth = 5 * size;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + lean * 1.4 * size, y - (tall / 2) * size, x + lean * size, y - tall * size);
    context.stroke();
    const top = { x: x + lean * size, y: y - tall * size };
    const swing = between(random, -0.2, 0.2);
    for (const [colour, turns, reach] of [
        [terrain.frond, [-3, -2.2, -0.9, -0.1, 0.5], 22],
        [terrain.leaf, [-2.6, -1.9, -1.2, -0.5, 0.2], 24],
    ] as const) {
        context.strokeStyle = colour;
        context.lineWidth = 6 * size;
        for (const fan of turns) {
            const turn = fan + swing;
            context.beginPath();
            context.moveTo(top.x, top.y);
            context.quadraticCurveTo(top.x + Math.cos(turn) * 16 * size, top.y + Math.sin(turn) * 16 * size - 6 * size, top.x + Math.cos(turn) * reach * size, top.y + Math.sin(turn) * 20 * size + 6 * size);
            context.stroke();
        }
    }
    if (high > 20 && random() < 0.5) for (const nut of [-3, 3]) disc(context, terrain.timber, top.x + nut * size, top.y + 4 * size, 3 * size);
};

const broadLeaves = (context: Paint, random: Random, x: number, y: number, size: number) => {
    if (stand(context, "bush1", () => models.bush(1), x, y, { size: size * 1.3, tint: palmTones[1], turn: random() * 6 })) return;
    shadow(context, x, y, 14 * size);
    for (const lean of [-0.95, 0.95, -0.5, 0.5, 0]) {
        const reach = between(random, 24, 36) * size;
        const [endX, endY] = [x + Math.sin(lean) * reach, y - Math.cos(lean) * reach];
        disc(context, lean > 0 ? terrain.frond : terrain.leaf, (x + endX) / 2, (y + endY) / 2, 5.5 * size, reach / 2, lean);
        line(context, terrain.shadow, size, [[x, y], [endX, endY]]);
    }
};

export const coveTree = (context: Paint, x: number, y: number, size: number): void => {
    const random = luckAt(x + 1, y);
    const kind = random();
    if (kind < 0.62) palm(context, x, y, size);
    else if (kind < 0.84) bush(context, random, x, y, size);
    else oak(context, x, y, size * 0.75);
};

export const jungleTree = (context: Paint, x: number, y: number, size: number): void => {
    const random = luckAt(x + 1, y);
    const kind = random();
    if (kind < 0.4) palm(context, x, y, size, 14);
    else if (kind < 0.65) broadLeaves(context, random, x, y, size);
    else if (kind < 0.85) bush(context, random, x, y, size);
    else palm(context, x, y, size * 1.1, 40);
};

export const rocks = (context: Paint, x: number, y: number, size: number, dark: string = terrain.crag, light: string = terrain.rock): void => {
    const luck = luckAt(x + 5, y);
    const variant = Math.floor(luck() * 4);
    if (stand(context, `rock${variant}`, () => models.rock(variant), x, y - 4 * size, { size: size * between(luck, 0.8, 1.15), tint: toned(light), turn: between(luck, -0.8, 0.8) })) return;
    const random = luckAt(x, y);
    shadow(context, x, y, 16 * size);
    for (let rock = Math.floor(random() * 3); rock >= 0; rock--) {
        const share = rock ? 0.6 : 1;
        const [alongX, wide, high] = [rock ? (rock === 1 ? -1 : 1) * between(random, 10, 14) * size : 0, between(random, 11, 17) * size * share, between(random, 12, 20) * size * share];
        const peak = between(random, -0.35, 0.2) * wide;
        const foot = y + (rock ? 2 * size : 0);
        const at = (across: number, up: number): Spot => [x + alongX + across * wide, foot - up * high];
        const top: Spot = [x + alongX + peak, foot - high];
        shape(context, dark, [at(-1, 0), at(-0.85, 0.5), top, at(0.7, 0.72), at(1, 0)]);
        shape(context, light, [at(-0.85, 0.5), top, at(0.7, 0.72), at(0.05, 0.5)]);
    }
};

export const pillar = (context: Paint, x: number, y: number, height: number): void => {
    shadow(context, x, y, 14);
    block(context, terrain.slab, x - 8, y - height, 16, height);
    block(context, terrain.shadow, x + 2, y - height, 6, height, 0);
    block(context, terrain.slab, x - 11, y - 5, 22, 6);
    block(context, terrain.moss, x - 11, y - height - 4, 22, 6);
};

export const torch = (context: Paint, x: number, y: number): void => {
    shadow(context, x, y, 9);
    block(context, terrain.timber, x - 3, y - 26, 6, 26);
    block(context, terrain.gold, x - 7, y - 30, 14, 6);
};

export const flame = (context: Paint, x: number, y: number, now: number, size = 1): void => {
    const flare = 1 + 0.12 * Math.sin(now / 90 + x) + 0.08 * Math.sin(now / 53 + x * 2);
    drawGlow(context, x, y - 8 * size, 42 * flare * size, terrain.gold);
    lightUp(context, [x, y - 10 * size, 24 * size], 220 * size, "#ff9a3c", 1.3 * flicker(x));
    shape(context, colours.warning, [
        [x - 6 * size, y],
        [x, y - 22 * flare * size],
        [x + 6 * size, y],
    ]);
    disc(context, terrain.cap, x, y - 4 * size, 2.5 * size);
};

export const smoke = (context: Paint, x: number, y: number, now: number, size = 1): void => {
    if (hasToys()) return drawPlume(context, steam, x, y, now, size * 0.44);
    for (let puff = 0; puff < 4; puff++) {
        const rise = (now / 3600 + puff / 4) % 1;
        const [px, py, reach] = [x + (Math.sin(rise * 4 + puff) * 6 + rise * 12) * size, y - rise * 50 * size, (7 + rise * 15) * size];
        const soft = context.createRadialGradient(px, py, 0, px, py, reach);
        for (const [share, left] of fades) soft.addColorStop(share, alpha("#ffffff", 0.34 * Math.sin(rise * Math.PI) * left));
        disc(context, soft, px, py, reach);
    }
};

export const oak = (context: Paint, x: number, y: number, size: number): void => {
    const luck = luckAt(x + 5, y);
    const variant = Math.floor(luck() * 4);
    if (stand(context, `tree${variant}`, () => models.tree(variant), x, y, { size: size * between(luck, 0.85, 1.1), tint: pick(luck, leafTones), turn: luck() * 6 })) return;
    const random = luckAt(x, y);
    const kind = random();
    const [wide, high] = [between(random, 0.85, 1.15) * size, between(random, 0.9, 1.15) * size];
    const [dark, light] = pick(random, [[terrain.frond, terrain.leaf], [terrain.frond, terrain.leaf], [terrain.crown, terrain.frond], [terrain.field, terrain.crop]]);
    shadow(context, x, y, 24 * wide);
    if (kind < 0.2) {
        block(context, terrain.trunk, x - 3 * size, y - 16 * size, 6 * size, 16 * size, 0);
        disc(context, dark, x + 2 * size, y - 42 * high, 14 * wide, 34 * high);
        return disc(context, light, x - 3 * size, y - 48 * high, 8 * wide, 24 * high);
    }
    block(context, kind < 0.4 ? terrain.sail : terrain.trunk, x - 3.5 * size, y - 20 * size, 7 * size, 20 * size, 0);
    if (kind < 0.4) for (const [mark, side] of [[6, -1], [12, 0.4]]) disc(context, terrain.timber, x + side * size, y - mark * size, 1.5 * size, 0.8 * size);
    const side = random() < 0.5 ? -1 : 1;
    disc(context, dark, x + 4 * size, y - 36 * high, 24 * wide, 22 * high);
    disc(context, dark, x + side * 14 * wide, y - 27 * high, 15 * wide, 13 * high);
    disc(context, dark, x - side * 12 * wide, y - 44 * high, 13 * wide, 11 * high);
    disc(context, light, x - 4 * size, y - 41 * high, 17 * wide, 14 * high);
    disc(context, light, x - 14 * wide, y - 29 * high, 7 * wide, 5 * high);
    if (kind > 0.8) for (let blossom = 0; blossom < 9; blossom++) disc(context, terrain.bloom, x + between(random, -20, 18) * wide, y - between(random, 24, 54) * high, 2.6 * size);
};

export const lamp = (context: Paint, x: number, y: number, height: number, lit = true): void => {
    const tall = Math.round(height / 1.6) - 8;
    if (stand(context, `lamp${lit}${tall}`, () => models.lampPost(lit, tall), x, y, { size: 1.25 })) return lit ? drawGlow(context, x, y - height, height * 0.75, colours.warning) : undefined;
    shadow(context, x, y, 9);
    block(context, colours.chrome, x - 2.5, y - height, 5, height);
    block(context, colours.chrome, x - 8, y - height - 4, 16, 5);
    disc(context, lit ? colours.warning : terrain.slab, x, y - height - 8, 6, 7);
    if (lit) drawGlow(context, x, y - height - 8, height * 0.75, colours.warning);
};

export const stars = (context: Paint, seed: number, left: number, top: number, width: number, height: number, count: number): void => {
    const random = seeded(seed);
    const least = darken(context, true) ? 0.45 : 0.15;
    for (let star = 0; star < count; star++) disc(context, alpha("#ffffff", least + random() * 0.45), left + random() * width, top + random() ** 1.6 * height, 0.8 + random() * 1.4);
};

const fans = [colours.danger, colours.warning, terrain.macaw, terrain.leaf, terrain.bloom];
const seatTone = (random: Random, strength: number): string => (random() < 0.12 ? alpha(pick(random, fans), strength * 3.2) : alpha("#ffffff", strength));

export const crowd = (context: Paint, seed: number, left: number, top: number, width: number, rows: number, size: number): void => {
    const random = seeded(seed);
    for (let row = 0; row < rows; row++)
        for (let x = left + (row % 2) * size; x < left + width; x += size * 2) {
            const [spotX, spotY] = [x + (random() - 0.5) * size * 0.5, top + row * size * 1.5 + (random() - 0.5) * size * 0.4];
            const colour = seatTone(random, 0.05 + random() * 0.06);
            disc(context, colour, spotX, spotY, size * 0.42);
            disc(context, colour, spotX, spotY + size * 0.95, size * 0.8, size * 0.6);
        }
};

export const shares = Array.from({ length: 17 }, (_, step) => step / 16);

export const bulbs = (context: Paint, from: Spot, to: Spot, sag: number, count: number, now = 0): void => {
    const at = (share: number): Spot => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share + Math.sin(share * Math.PI) * sag];
    line(context, colours.chrome, strokes.hair, shares.map(at));
    for (let bulb = 1; bulb < count; bulb++) {
        const [x, y] = at(bulb / count);
        const light = 0.6 + 0.4 * Math.sin(now / 600 + bulb * 2.1);
        drawGlow(context, x, y + 5, 14 + 10 * light, colours.warning);
        disc(context, alpha(colours.warning, 0.5 + light / 2), x, y + 5, 4);
    }
};

export const drawMirrored = (context: Paint, mirrored: boolean, paint: () => void): void => {
    context.save();
    if (mirrored) {
        context.translate(boardWidth, 0);
        context.scale(-1, 1);
    }
    paint();
    context.restore();
};

export const vignette = (context: Paint, strength: number): void => {
    const shade = context.createRadialGradient(boardWidth / 2, boardHeight / 2, boardHeight * 0.45, boardWidth / 2, boardHeight / 2, boardWidth * 0.62);
    shade.addColorStop(0, "rgba(0, 0, 0, 0)");
    shade.addColorStop(1, `rgba(0, 0, 0, ${strength * 0.35})`);
    flood(context, shade);
};

export const fadeDown = (context: Paint, from: number, to: number, ...stops: readonly string[]): CanvasGradient => {
    const fill = context.createLinearGradient(0, from, 0, to);
    stops.forEach((colour, index) => fill.addColorStop(index / (stops.length - 1), colour));
    return fill;
};

export const moon = (context: Paint, x: number, y: number, radius: number): void => {
    drawGlow(context, x, y, radius * 5, terrain.slate);
    drawGlow(context, x, y, radius * 2, terrain.capShade);
    glowing(context, "#fff3d6", () => disc(context, terrain.cap, x, y, radius));
    for (const [alongX, alongY, size] of [
        [-0.38, -0.22, 0.26],
        [0.22, 0.34, 0.3],
        [0.42, -0.36, 0.15],
        [-0.22, 0.52, 0.13],
        [0.02, -0.6, 0.11],
    ]) disc(context, alpha(terrain.capShade, 0.7), x + alongX * radius, y + alongY * radius, size * radius, size * radius * 0.88);
};

export const cloud = (context: Paint, colour: string, x: number, y: number, size: number): void => {
    const variant = Math.round(size * 10) % models.puffs.length;
    if (isRecording(context) && y - 52 * size < 130 && Math.abs(x - boardWidth / 2) < 100 * size) return;
    if (isRecording(context) && stand(context, `cloud${variant}`, () => models.cloud(variant), x, y, { size, tint: toned(colour), veil: rgbaOf(colour)[3] })) return;
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(x - 90 * size, y - 24 * size, 180 * size, 24 * size, 12 * size);
    for (const [alongX, up, radius] of models.puffs[variant]) {
        context.moveTo(x + (alongX + radius) * size, y - up * size);
        context.arc(x + alongX * size, y - up * size, radius * size, 0, Math.PI * 2);
    }
    context.fill();
};

export const wash = (context: Paint, tones: readonly string[], x: number, y: number, width: number, height: number, radius = 0): void => {
    context.fillStyle = fadeDown(context, y, y + height, ...tones);
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
};

export const beam = (context: Paint, colour: string, strength: number, from: Spot, to: Spot, narrow: number, wide: number): void => {
    const gradient = context.createLinearGradient(...from, ...to);
    gradient.addColorStop(0, alpha(colour, strength / 3));
    gradient.addColorStop(1, alpha(colour, 0));
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [acrossX, acrossY] = [(to[1] - from[1]) / length / 2, (from[0] - to[0]) / length / 2];
    context.fillStyle = gradient;
    for (const share of [1.12, 0.96, 0.8, 0.6]) {
        context.beginPath();
        context.moveTo(from[0] + acrossX * narrow * share, from[1] + acrossY * narrow * share);
        context.lineTo(to[0] + acrossX * wide * share, to[1] + acrossY * wide * share);
        context.lineTo(to[0] - acrossX * wide * share, to[1] - acrossY * wide * share);
        context.lineTo(from[0] - acrossX * narrow * share, from[1] - acrossY * narrow * share);
        context.fill();
    }
};

export const tuft = (context: Paint, colour: string, x: number, y: number, size: number): void => {
    context.strokeStyle = colour;
    context.lineWidth = 2.5 * size;
    context.lineCap = "round";
    context.beginPath();
    for (const lean of [-11, -5, 1, 7, 12]) {
        context.moveTo(x + lean * 0.3 * size, y);
        context.quadraticCurveTo(x + lean * 0.4 * size, y - 9 * size, x + lean * size, y - (17 - Math.abs(lean) * 0.4) * size);
    }
    context.stroke();
};

export const underfoot = (context: Paint, positions: Positions | undefined): void => {
    for (const [reach, strength] of [
        [34, 0.18],
        [26, 0.28],
    ]) {
        context.fillStyle = alpha(colours.chrome, strength);
        context.beginPath();
        for (const spot of Object.values(positions ?? {})) {
            if (!spot) continue;
            context.moveTo(spot.x + reach, spot.y + 2);
            context.arc(spot.x, spot.y + 2, reach, 0, Math.PI * 2);
        }
        context.fill();
    }
};

export const glint = (context: Paint, colour: string, x: number, y: number, reach: number): void => {
    context.fillStyle = colour;
    context.beginPath();
    for (let corner = 0; corner < 8; corner++) {
        const angle = (corner * Math.PI) / 4;
        const far = corner % 2 ? reach * 0.2 : reach;
        context.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
    }
    context.fill();
};

export const litFor = 480;
export const litOnce = (age: number): number => Math.max(0, 1 - ((age * 2) / litFor - 1) ** 2);
export const shine = (context: Paint, x: number, y: number, radius: number, light: number): void => {
    if (!light) return;
    const [atX, atY] = [x - radius * 0.4, y - radius * 0.44];
    drawGlow(context, atX, atY, radius * 0.7 * light, "#ffffff");
    glint(context, "#fffaf0", atX, atY, (24 + radius * 0.34) * light);
};

export const lure = (context: Paint, x: number, y: number, reach: number, now: number, grown = 1): number => {
    swell(context, x, y, (grown * reach) / 30, () =>
        drawStill(context, "halo lure", [0, 0, 96, 96], (still) => {
            const light = still.createRadialGradient(0, 0, 0, 0, 0, 48);
            for (const [share, strength] of [[0, 0.4], [0.5, 0.24], [0.61, 0.85], [0.68, 0.85], [1, 0]] as const) light.addColorStop(share, alpha(colours.warning, strength));
            still.fillStyle = light;
            still.fillRect(-48, -48, 96, 96);
        }),
    );
    return Math.sin(now / 320 + x) * 3 - 3;
};

export const dots = (context: Paint, colour: string, spots: readonly (readonly [x: number, y: number, reach: number])[]): void => {
    context.fillStyle = colour;
    context.beginPath();
    for (const [x, y, reach] of spots) {
        context.moveTo(x + reach, y);
        context.arc(x, y, reach, 0, Math.PI * 2);
    }
    context.fill();
};

export const dust = (context: Paint, colour: string, x: number, y: number, reach: number, share: number): void => {
    if (share < 0 || share >= 1) return;
    const random = seeded(Math.round(reach));
    const gone = 1 - (1 - share) ** 3;
    const [isToy, base] = [hasToys(), context.globalAlpha];
    const soft = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [stop, left] of fades) soft.addColorStop(stop, alpha(colour, 0.36 * (1 - share) * left));
    for (let puff = 0; puff < 26; puff++) {
        const angle = (puff * Math.PI) / 13 + random() * 0.4;
        const far = reach * (0.6 + gone * (0.2 + random() * 0.5));
        const size = reach * (0.12 + 0.19 * random() ** 2 + 0.14 * share);
        context.save();
        context.translate(x + Math.cos(angle) * far, y + Math.sin(angle) * far - Math.sin(share * Math.PI) * 14);
        if (isToy) {
            context.globalAlpha = base * 0.7 * Math.min(1, share * 12) * (1 - share);
            drawPuff(context, colour, puff, 0, 0, size * 1.6, angle);
        } else {
            context.scale(size, size);
            disc(context, soft, 0, 0, 1);
        }
        context.restore();
    }
};

export const fireball = (context: Paint, x: number, y: number, reach: number, left: number): void => {
    const fire = context.createRadialGradient(x, y, 0, x, y, reach);
    for (const [stop, tone, share] of [[0, "#fff1c9", 1], [0.4, "#fff1c9", 1], [0.7, colours.warning, 0.9], [1, colours.warning, 0]] as const) fire.addColorStop(stop, alpha(tone, share * left));
    disc(context, fire, x, y, reach);
    lightUp(context, [x, y, 40 + reach * 0.8], 160 + reach * 4.4, "#ffb060", 7 * left * Math.min(1, (1 - left) * 8));
};

export const nightfall = (context: Paint, blue: number, dark: number): void => {
    if (blue > 0.3 && darken(context)) return;
    flood(context, alpha(terrain.water, blue));
    flood(context, alpha(colours.chrome, dark));
};

export const fountain = (context: Paint, x: number, y: number, size: number): void => {
    disc(context, terrain.shadow, x + 6 * size, y + 10 * size, 66 * size, 42 * size);
    disc(context, terrain.crag, x, y + 6 * size, 60 * size, 37 * size);
    disc(context, terrain.slab, x, y, 60 * size, 36 * size);
    disc(context, terrain.pool, x, y + 2 * size, 49 * size, 28 * size);
    disc(context, terrain.shallows, x - 8 * size, y - 2 * size, 32 * size, 16 * size);
    block(context, terrain.crag, x - 6 * size, y - 34 * size, 12 * size, 36 * size, 3 * size);
    block(context, terrain.slab, x - 6 * size, y - 34 * size, 7 * size, 36 * size, 3 * size);
    disc(context, terrain.slab, x, y - 34 * size, 24 * size, 10 * size);
    disc(context, terrain.pool, x, y - 36 * size, 18 * size, 6 * size);
};

export const spray = (context: Paint, x: number, y: number, size: number, now: number, strength = 1): void => {
    const high = (14 + 26 * strength + 3 * Math.sin(now / 170)) * size;
    context.strokeStyle = alpha(terrain.cap, 0.45);
    context.lineWidth = 2.5 * size;
    context.lineCap = "round";
    context.beginPath();
    for (const aside of [-38, -20, 20, 38]) {
        context.moveTo(x, y - 36 * size);
        context.quadraticCurveTo(x + aside * 0.6 * size, y - 36 * size - high * 1.4, x + aside * size, y + (Math.abs(aside) > 30 ? -2 : 8) * size);
    }
    context.stroke();
    for (let ripple = 0; ripple < 2; ripple++) {
        const grown = (now / 1400 + ripple / 2) % 1;
        context.strokeStyle = alpha(terrain.cap, 0.3 * (1 - grown));
        context.beginPath();
        context.ellipse(x, y + 2 * size, (18 + 28 * grown) * size, (9 + 17 * grown) * size, 0, 0, Math.PI * 2);
        context.stroke();
    }
};

export const stands = (context: Paint, seed: number, x: number, y: number, radiusAt: (angle: number) => number, rows: number, size: number): void => {
    const random = seeded(seed);
    const deep = size * 2.5;
    const trace = (out: number) => {
        context.beginPath();
        for (let step = 0; step < 240; step++) {
            const angle = (step * Math.PI) / 120;
            const reach = radiusAt(angle) + out;
            context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
        }
        context.closePath();
    };
    for (let row = rows; row >= 0; row--) {
        trace(row * deep);
        context.fillStyle = terrain.shade;
        context.fill();
        context.fillStyle = alpha(colours.chrome, Math.min(0.88, 0.3 + row * 0.07));
        context.fill();
        context.strokeStyle = alpha(terrain.drift, 0.12);
        context.lineWidth = 2;
        context.stroke();
    }
    for (let row = 0; row < rows; row++) {
        let angle = random() * 0.1;
        while (angle < Math.PI * 2) {
            const reach = radiusAt(angle) + (row + 0.5) * deep;
            angle += ((random() < 0.07 ? 5 : 2.1) * size) / reach;
            const [headX, headY] = [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
            const colour = seatTone(random, (0.06 + random() * 0.07) * Math.max(0.35, 1 - row * 0.05));
            disc(context, colour, headX, headY, size * 0.42);
            disc(context, colour, headX, headY + size * 0.8, size * 0.8, size * 0.55);
        }
    }
};

export const finishLine = (context: Paint, x: number): void => {
    const square = 24;
    context.fillStyle = colours.goodTonal;
    context.fillRect(x, 0, boardWidth - x, boardHeight);
    for (const [colour, odd] of [[terrain.capShade, 0], [colours.chrome, 1]] as const) {
        context.fillStyle = colour;
        context.beginPath();
        for (let row = 0; row * square < boardHeight; row++) context.rect(x + ((row + odd) % 2) * square, row * square, square, square);
        context.fill();
    }
};

export const tent = (context: Paint, x: number, y: number, colour: string) => {
    shadow(context, x, y, 26);
    shape(context, colour, [
        [x - 24, y],
        [x, y - 34],
        [x + 24, y],
    ]);
    shape(context, colours.chrome, [
        [x - 7, y],
        [x, y - 24],
        [x + 7, y],
    ]);
};

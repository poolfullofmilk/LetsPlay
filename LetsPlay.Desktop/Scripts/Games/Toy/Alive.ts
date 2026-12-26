import { clamp } from "../Geometry.ts";
import type { Shape } from "../Players.ts";
import { boardWidth } from "../Theme.ts";
import { steady } from "../Toon.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { sized } from "./Mould.ts";
import type { Wanted } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;
const moods = ["calm", "blink", "run", "bump", "win", "lose"] as const;
export type Mood = (typeof moods)[number];
export interface Face {
    mood: Mood;
    seeX: number;
    seeY: number;
}
interface Body extends Face {
    frame: number;
    at: number;
    x: number;
    y: number;
    goX: number;
    goY: number;
    pushX: number;
    pushY: number;
    wayX: number;
    wayY: number;
    rush: number;
    runs: number;
    movedAt: number;
    hitAt: number;
    told: Mood | undefined;
    isAwake: boolean;
    wide: number;
    slant: number;
    high: number;
    lean: number;
}

export const calm: Face = { mood: "calm", seeX: 0, seeY: 0 };
const cast = 20;
const seats: { [shape in Shape]: readonly [x: number, y: number, share: number, slide: number] } = {
    circle: [0, 1, 1, 3.4],
    square: [0, 0, 1, 2.6],
    triangle: [0, 5, 0.86, 1.6],
    diamond: [0, 0, 0.9, 2.2],
    star: [0, 0.5, 0.84, 1.4],
    hexagon: [0, 0, 1, 2.8],
    plus: [0, 0, 0.9, 2.2],
    ring: [0, -4, 0.86, 1.4],
    heart: [0, -2, 1, 2.6],
    moon: [-12.2, 5.5, 0.74, 1],
};

const ink: Skin = { kind: "enamel", colour: "#141927" };
const blush: Skin = { kind: "enamel", colour: "#ff8fa0" };
const tongue: Skin = { kind: "enamel", colour: "#ef5b6b" };
const shine: Skin = { kind: "glow", colour: "#ffffff", glow: 0.5 };
const layFace = (mould: Mould, mood: Mood, isRing: boolean, isSmall: boolean): void => {
    const line = (thick: number, ...spots: Vec[]) => mould.tube(ink, spots, thick, 10);
    const bend = (x: number, y: number, wide: number, high: number, thick: number) => line(thick, ...Array.from({ length: 13 }, (_, step): Vec => [x + (step / 6 - 1) * wide, y + high * ((step / 6 - 1) ** 2 - 0.5), 0.5 - 0.5 * (step / 6 - 1) ** 2]));
    for (const side of [-1, 1]) {
        const x = side * (isRing ? 21.6 : 6.6);
        if (mood === "blink") bend(x, 0, 2.46, 0.5, 0.75);
        else if (mood === "bump") line(0.76, [x + side * 2.4, -2.6, 0.3], [x - side * 1.7, 0, 0.3], [x + side * 2.4, 2.6, 0.3]);
        else if (mood === "win") bend(x, 0, 2.7, 3.6, 0.78);
        else {
            mould.ball(ink, x, mood === "lose" ? 0.6 : 0, 0.2, 2.46, mood === "lose" ? 2.62 : 3.36, 1.6);
            mould.ball(shine, x - 0.78, -1.23, 1.45, 0.78, 0.86, 0.35);
        }
        if (mood === "lose") line(0.75, [x + side * 3.4, -3.4, 0.3], [x - side * 2.4, -6, 0.3]);
        else if (!isSmall) mould.ball(blush, x + side * (isRing ? 0.6 : 3.6), isRing ? 7 : 5, 0, 2.3, 1.5, 0.55);
    }
    if (isRing || isSmall) return;
    if (mood === "win" || mood === "run") {
        mould.slab(ink, [Array.from({ length: 15 }, (_, step): Flat => [3.5 * Math.cos((step / 14) * Math.PI), 4 + 4.2 * Math.sin((step / 14) * Math.PI)])], -0.2, 0.9, 0.5);
        mould.ball(tongue, 0, 6.3, 0.6, 1.8, 1.1, 0.5);
    } else if (mood === "bump") mould.ball(ink, 0, 5.6, 0, 1.7, 1.9, 0.9);
    else bend(0, 5.6, 2.7, mood === "lose" ? 2.4 : -2.6, 0.72);
};
const smallTo = 14;
export const faceToy = (shape: Shape, mood: Mood, size: number, finer: number): Wanted => {
    const isRing = shape === "ring";
    return {
        key: `face ${isRing ? "ring " : ""}${mood} ${size}`,
        box: [size * (isRing ? 2.6 : 1.4), size],
        build: (toys) => toys.facing(0, 0, 0, () => toys.loose.within(sized(size / cast), () => layFace(toys.loose, mood, isRing, (size * toys.dense) / finer < smallTo))),
        floats: true,
    };
};
export const everyFace = (sizes: readonly number[], finer: number): Wanted[] => (["ring", "circle"] as const).flatMap((shape) => moods.flatMap((mood) => sizes.map((size) => faceToy(shape, mood, size, finer))));
export const seatOf = (shape: Shape, { seeX, seeY }: Face): readonly [x: number, y: number, share: number] => {
    const [x, y, share, slide] = seats[shape];
    return [(x + seeX * slide) / cast, (y + seeY * slide * 0.6) / cast, share];
};
export const paintFace = (context: Paint, shape: Shape, size: number): void => {
    const [x, y, share] = seatOf(shape, calm);
    const unit = (size / cast) * share;
    context.fillStyle = context.strokeStyle = ink.colour;
    context.beginPath();
    for (const side of [-1, 1]) {
        const spot = x * size + side * unit * (shape === "ring" ? 21.6 : 6.6);
        context.moveTo(spot + 2.46 * unit, y * size);
        context.ellipse(spot, y * size, 2.46 * unit, 3.36 * unit, 0, 0, Math.PI * 2);
    }
    context.fill();
    if (shape === "ring") return;
    context.beginPath();
    context.arc(x * size, y * size + 4 * unit, 3 * unit, Math.PI * 0.15, Math.PI * 0.85);
    context.lineWidth = 1.4 * unit;
    context.stroke();
};

const bodies = new Map<number, Body[]>();
let [frame, clock, shakenX, shakenY] = [0, 0, 0, 0];
export const wake = (context: Paint, now: number): void => {
    const { e, f } = context.getTransform();
    [frame, clock, shakenX, shakenY] = [frame + 1, now, e, f];
};

const leap = 150;
const bodyAt = (slot: number, x: number, y: number): Body => {
    let own = bodies.get(slot);
    if (!own) bodies.set(slot, (own = []));
    let [found, near]: [Body | undefined, number] = [undefined, leap];
    for (const body of own) {
        const far = body.frame === frame - 1 ? Math.hypot(body.x - x, body.y - y) : leap;
        if (far < near) [found, near] = [body, far];
    }
    if (found) return found;
    const fresh: Body = { ...calm, frame, at: clock, x, y, goX: 0, goY: 0, pushX: 0, pushY: 0, wayX: 0, wayY: 1, rush: 0, runs: 0, movedAt: clock, hitAt: -Infinity, told: undefined, isAwake: false, wide: 1, slant: 0, high: 1, lean: 0 };
    const stale = own.findIndex((body) => body.frame < frame - 1);
    own[stale < 0 ? own.length : stale] = fresh;
    return fresh;
};

const glance = (slot: number, { movedAt }: Body): readonly [x: number, y: number] => {
    const luck = steady(Math.floor(clock / 1900 + slot * 0.37) + slot * 31);
    return luck < 0.4 || clock - movedAt < 700 ? [0, 0] : [Math.cos(luck * 60) * 0.8, Math.sin(luck * 60) * 0.5];
};

const awakeFrom = 17;
const blinkEvery = 4500;
export const lifeOf = (context: Paint, slot: number, left: number, top: number, size: number, told?: Mood): Body | null => {
    if (!frame) return null;
    const { a, b, c, d, e, f } = context.getTransform();
    const board = context.canvas.width / boardWidth || 1;
    const [x, y] = [(a * left + c * top + e - shakenX) / board, (b * left + d * top + f - shakenY) / board];
    const body = bodyAt(slot, x, y);
    const seconds = (clock - body.at) / 1000;
    const follow = (time: number) => 1 - Math.exp(-seconds / time);
    const [rawX, rawY] = seconds > 0 ? [(x - body.x) / seconds, (y - body.y) / seconds] : [body.goX, body.goY];
    [body.frame, body.at, body.x, body.y] = [frame, clock, x, y];
    body.goX += (rawX - body.goX) * follow(0.05);
    body.goY += (rawY - body.goY) * follow(0.05);
    const pace = Math.hypot(body.goX, body.goY);
    body.isAwake ||= pace > 150 || size * Math.sqrt(Math.abs(a * d - b * c)) >= awakeFrom * board;
    if (!body.isAwake && !told) return null;

    if (Math.hypot(rawX, rawY) > 60) [body.movedAt, body.rush] = [clock, pace];
    else if (body.rush > 480 && clock - body.movedAt > 40) [body.hitAt, body.rush] = [clock, 0];
    const power = clamp((pace - 80) / 620, 0, 1) / (pace || 1);
    body.pushX += (body.goX * power - body.pushX) * follow(0.08);
    body.pushY += (body.goY * power - body.pushY) * follow(0.08);
    const push = Math.hypot(body.pushX, body.pushY);
    if (push > 0.05) [body.wayX, body.wayY] = [body.pushX / push, body.pushY / push];
    if (told === "bump" && body.told !== told) [body.hitAt, body.wayX, body.wayY] = [clock, 0, 1];
    body.told = told;

    const [seeX, seeY] = told ? [0, 0] : pace > 60 ? [body.goX / Math.max(260, pace), body.goY / Math.max(260, pace)] : glance(slot, body);
    body.seeX += (seeX - body.seeX) * follow(0.1);
    body.seeY += (seeY - body.seeY) * follow(0.1);
    body.runs += (Number(pace > 420) - body.runs) * follow(0.2);
    const turn = clock / blinkEvery + slot * 0.618;
    const sinceBlink = (turn - Math.floor(turn) - steady(Math.floor(turn) + slot * 17) / 3) * blinkEvery;
    body.mood = told ?? (sinceBlink >= 0 && sinceBlink < 130 ? "blink" : body.runs > (body.mood === "run" ? 0.35 : 0.7) ? "run" : "calm");

    const age = clock - body.hitAt;
    const stretch = 0.1 * push - (age < 600 ? 0.16 * Math.exp(-age / 100) * Math.sin(age / 35) : 0);
    const tall = told === "win" ? 0.12 * Math.abs(Math.sin(clock / 160 + slot)) : told === "lose" ? 0.03 * Math.sin(clock / 420 + slot) - 0.1 : 0.035 * Math.sin(clock / 260 + slot) * (1 - push);
    const wide = 1 + stretch * (1.8 * body.wayX ** 2 - 0.8) - tall * 0.8;
    const high = 1 + stretch * (1.8 * body.wayY ** 2 - 0.8) + tall;
    const slant = 1.8 * stretch * body.wayX * body.wayY;
    const whole = Math.sqrt(wide * high - slant ** 2);
    [body.wide, body.high, body.slant] = [wide / whole, high / whole, slant / whole];
    body.lean = told === "win" ? 0.1 * Math.sin(clock / 320 + slot) : told === "lose" ? 0.1 : 0.14 * body.pushX;
    return body;
};

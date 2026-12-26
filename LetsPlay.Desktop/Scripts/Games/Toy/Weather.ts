import { pick, seeded } from "../Random.ts";
import { quality } from "../Quality.ts";
import { steady } from "../Toon.ts";
import { boardHeight, boardWidth } from "../Theme.ts";
import type { Rect } from "./Diorama.ts";
import { focus, rimDeep, sharp } from "./Focus.ts";
import type { Vec } from "./Mould.ts";
import type { Mood } from "./Stage.ts";
import { mood } from "./Stage.ts";

export type Weather = "evening" | "night" | "rain" | "fog";

const weathers: { [id: string]: readonly Weather[] | undefined } = {
    beatDrop: ["evening", "night", "rain", "fog"],
    blendIn: ["night", "rain", "fog"],
    bossBattle: ["evening", "night", "rain"],
    broadside: ["evening", "night", "rain", "fog"],
    cloudCastle: ["night", "rain", "fog"],
    cursorTag: ["night", "rain"],
    duckLine: ["night", "rain", "fog"],
    frostPeak: ["night", "fog"],
    fruitSlice: ["night", "rain", "fog"],
    glassBridge: ["evening", "night", "rain", "fog"],
    headCount: ["night", "rain", "fog"],
    highTide: ["night", "rain", "fog"],
    hoops: ["night", "rain", "fog"],
    hotPotato: ["night", "rain", "fog"],
    keepyUppy: ["evening", "night", "rain", "fog"],
    kingOfTheHill: ["evening", "night", "rain", "fog"],
    lapDash: ["evening", "night", "rain"],
    lavaLagoon: ["night", "rain", "fog"],
    loneWolf: ["evening", "rain", "fog"],
    lostTemple: ["night", "rain"],
    mazeRace: ["night", "rain", "fog"],
    mineSweep: ["evening", "night", "rain"],
    miniGolf: ["night", "rain", "fog"],
    neonHarbor: ["fog"],
    pirateCove: ["night", "rain", "fog"],
    quickDraw: ["night", "rain", "fog"],
    rockPaperScissors: ["evening", "rain", "fog"],
    sheepdog: ["evening", "night", "rain", "fog"],
    slalom: ["fog"],
    thinIce: ["evening", "night", "fog"],
    timber: ["evening", "night", "rain", "fog"],
    towerStack: ["night", "rain"],
    treasureDig: ["night", "fog"],
    tugOfWar: ["night", "rain", "fog"],
    wallBall: ["night", "rain"],
    windShot: ["evening", "night", "rain", "fog"],
};
export const weatherOf = (id: string, seed: number): Weather | null => {
    const random = seeded(seed ^ 0x3ea7);
    const [list, isToday] = [weathers[id], random() < 0.5];
    return !list || isToday ? null : pick(random, list);
};

interface Turn extends Pick<Mood, "spread" | "front" | "contrast" | "richness" | "wet" | "flame" | "veil"> {
    low: number;
    tint: Vec;
    dome: Vec;
}
const above: { [weather in Weather]?: Partial<Turn> & Partial<Pick<Mood, "pale" | "pool">> } = {
    evening: { low: 0.4, tint: [1.1, 0.76, 0.56], dome: [0.36, 0.36, 0.62], contrast: 1.2, pool: [900, 480, 1250, 0.8] },
    night: { low: 0.6, spread: 0.07, tint: [0.28, 0.43, 0.94], dome: [0.23, 0.29, 0.49], front: 1.2, contrast: 1.2, richness: 1.1, flame: 4, pale: 0.6, pool: [900, 480, 1200, 0.62] },
};
const turns: { [weather in Weather]: Turn } = {
    evening: { low: 0.55, spread: 0.1, tint: [1.02, 0.74, 0.64], dome: [0.33, 0.36, 0.6], front: 1.6, contrast: 1.12, richness: 1.02, wet: 0, flame: 1.4, veil: [0, 0, 0, 0] },
    night: { low: 0.9, spread: 0.16, tint: [0.31, 0.41, 0.82], dome: [0.34, 0.4, 0.54], front: 2, contrast: 1.12, richness: 1.06, wet: 0, flame: 2.6, veil: [0, 0, 0, 0] },
    rain: { low: 1, spread: 0.42, tint: [0.71, 0.76, 0.84], dome: [0.68, 0.71, 0.76], front: 1.6, contrast: 1.12, richness: 0.92, wet: 1, flame: 1.8, veil: [0.36, 0.43, 0.5, 0.55] },
    fog: { low: 1, spread: 0.42, tint: [0.86, 0.9, 0.95], dome: [0.6, 0.63, 0.68], front: 1.6, contrast: 1.04, richness: 0.94, wet: 0.35, flame: 1.4, veil: [0.5, 0.56, 0.6, 0.94] },
};
const movingShare = 0.4;
const aboveShares: { [weather in Weather]?: number } = { evening: 0.2, night: 0.65 };

const known = new Map<string, Mood>();
export const weathered = (style: Partial<Mood> = mood, isMoving = false): Partial<Mood> => {
    const { weather } = focus;
    if (!weather || (style.tint && style.tint[0] < 0.5 && (weather === "evening" || weather === "night"))) return style;
    const key = `${weather} ${isMoving} ${JSON.stringify(style)}`;
    let made = known.get(key);
    if (made) return made;
    const whole = { ...mood, ...style };
    const isAbove = whole.lamp[1] <= 0;
    const { low, tint, dome, ...rest }: Turn & Partial<Mood> = { ...turns[weather], ...(!isAbove ? null : above[weather]) };
    const share = isMoving ? ((isAbove && aboveShares[weather]) || movingShare) : 1;
    const towards = (from: number, to: number) => from + (to - from) * share;
    const each = (from: Vec, to: Vec): Vec => [towards(from[0], to[0]), towards(from[1], to[1]), towards(from[2], to[2])];
    const mixed = Object.fromEntries((["spread", "front", "contrast", "richness"] as const).map((name) => [name, towards(whole[name], rest[name])]));
    made = { ...whole, ...mixed, lamp: [whole.lamp[0], whole.lamp[1], whole.lamp[2] * low], tint: each(whole.tint, tint), dome: each(whole.dome, dome), flame: rest.flame, ...(isMoving ? {} : { wet: rest.wet, veil: rest.veil, pale: rest.pale ?? 0, pool: rest.pool ?? whole.pool }) };
    known.set(key, made);
    return made;
};
type Paint = CanvasRenderingContext2D;
const around = Math.PI * 2;
const drops = 210;
const grounds: { [id: string]: readonly Rect[] | undefined } = {
    cloudCastle: [],
    glassBridge: [[0, 230, 250, 860], [1670, 230, 1920, 860]],
};
const dropFor = 950;
const drawRain = (context: Paint, time: number, horizon?: number): void => {
    const [streaks, ...rings] = Array.from({ length: 5 }, () => new Path2D());
    const [top, tall] = horizon === undefined ? [0, 190] : [horizon + 12, 620];
    const lands = grounds[focus.id ?? ""];
    for (let drop = 0; drop < drops; drop++) {
        const clock = time / dropFor + steady(drop);
        const [turn, share] = [Math.floor(clock), clock % 1];
        const [x, deep] = [steady(drop + turn * 83) * (boardWidth + 80) - 40, steady(drop + turn * 131 + 500)];
        const [y, size] = [top + (boardHeight - top) * deep, horizon === undefined ? 1 : 0.4 + 0.6 * deep];
        if (share < 0.2) {
            const up = (1 - share / 0.2) * tall;
            streaks.moveTo(x + (up + 52 * size) * 0.1, y - up - 52 * size);
            streaks.lineTo(x + up * 0.1, y - up);
        } else if (share < 0.6 && (!lands || lands.some(([left, high, right, low]) => x > left && x < right && y > high && y < low))) {
            const age = (share - 0.2) / 0.4;
            const reach = (3 + 15 * Math.sqrt(age)) * size;
            const ring = rings[Math.floor(age * rings.length)];
            ring.moveTo(x + reach, y);
            ring.ellipse(x, y, reach, reach * (horizon === undefined ? 0.8 : 0.32), 0, 0, around);
        }
    }
    context.strokeStyle = "#dbe8f2";
    context.lineWidth = 1.8;
    context.globalAlpha = 0.42;
    context.stroke(streaks);
    for (const [age, ring] of rings.entries()) {
        context.globalAlpha = 0.34 * (1 - age / rings.length);
        context.stroke(ring);
    }
};

export const clearAt = (away: number, most = 1): number => (focus.weather ? 1 - most * turns[focus.weather].veil[3] * (1 - Math.exp(-(away ** 2))) : 1);
export const inMist = (context: Paint, x: number, y: number): number => {
    const { a, b, c, d, e, f } = context.getTransform();
    const scale = context.canvas.width / boardWidth;
    const [px, py] = [(a * x + c * y + e) / scale, (b * x + d * y + f) / scale];
    const [left, top, right, bottom] = sharp ?? [-1e5, -1e5, 1e5, 1e5];
    return clearAt(Math.hypot(Math.max(left - px, px - right, 0), Math.max(top - py, py - bottom, 0)) / rimDeep, 0.78);
};

let puff: OffscreenCanvas | null = null;
const puffed = (): OffscreenCanvas => {
    if (puff) return puff;
    puff = new OffscreenCanvas(256, 128);
    const own = puff.getContext("2d")!;
    const soft = own.createRadialGradient(0, 0, 0, 0, 0, 64);
    for (let step = 0; step <= 8; step++) soft.addColorStop(step / 8, `rgba(222, 230, 234, ${(1 - (step / 8) ** 2) ** 2})`);
    own.setTransform(2, 0, 0, 1, 128, 64);
    own.fillStyle = soft;
    own.fillRect(-64, -64, 128, 128);
    return puff;
};
const drawWisps = (context: Paint, time: number, horizon?: number): void => {
    const wisp = (x: number, y: number, wide: number, high: number, strength: number) => {
        context.globalAlpha = strength;
        context.drawImage(puffed(), x - wide / 2, y - high / 2, wide, high);
    };
    if (horizon !== undefined) {
        for (let each = 0; each < 6; each++) wisp(((each * 430 + time * (0.007 + 0.004 * steady(each))) % 2760) - 420, horizon - 26 + 78 * steady(each + 9), 760, 70 + 60 * steady(each + 4), 0.5);
        return;
    }
    const [left, topmost, right, bottom] = sharp ?? [0, 0, 0, 0];
    for (let each = 0; each < 8; each++) {
        const [along, isSide] = [0.5 + 0.5 * Math.sin(time / (19000 + 2300 * each) + each * 2.4), each > 5];
        const rim = [topmost, boardHeight - bottom, topmost, boardHeight - bottom, topmost, boardHeight - bottom, left, boardWidth - right][each];
        if (rim < 30) continue;
        if (isSide) wisp(each > 6 ? boardWidth - rim * 0.3 : rim * 0.3, boardHeight * along, rim * 1.5, 520, 0.55);
        else wisp(boardWidth * along, each % 2 ? boardHeight - rim * 0.3 : rim * 0.3, 860, rim * 1.5, 0.55);
    }
};
export const drawWeather = (context: Paint, horizon?: number): void => {
    const { weather, isAired } = focus;
    focus.isAired = true;
    if (isAired || !quality().airs || (weather !== "rain" && weather !== "fog")) return;
    const { width, height } = context.canvas;
    context.save();
    context.setTransform(width / boardWidth, 0, 0, height / boardHeight, 0, 0);
    (weather === "rain" ? drawRain : drawWisps)(context, performance.now(), horizon);
    context.restore();
};

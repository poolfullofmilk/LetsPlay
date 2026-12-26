import type { Random } from "../../Contract.ts";
import { clamp, mix } from "../../Geometry.ts";
import { drawMarker, wornBy } from "../../Players.ts";
import type { Mood } from "../../Toy/Alive.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { disc, line, shade, tuft } from "../../Scenery.ts";
import { drawPlate, drawStill, ease, radii } from "../../Theme.ts";
import { bounceIn, steady } from "../../Toon.ts";
import { castHere } from "../../Toy/Places/DuelStages.ts";
import { drawStill as drawToyStill } from "../../Toy/TrailProps.ts";

export interface Bout {
    seed: number;
    hidden: readonly number[];
    told: readonly number[];
    clicks: readonly [readonly number[], readonly number[]];
}

export interface Shown {
    bout: Bout;
    slots: readonly [number, number];
    time: number;
    times: readonly [number, number];
    ending: { winner: number | null; age: number; stars: number } | null;
}

export interface Kind {
    title: string;
    line: string;
    names?: readonly [Spot, Spot];
    countAt?: number;
    pot?: readonly Spot[];
    hide?(random: Random): number[];
    tell?(bout: Bout, time: number): readonly number[];
    takes(bout: Bout, side: number, time: number): boolean;
    click(bout: Bout, side: number, time: number): string;
    sounds?(bout: Bout, time: number): readonly (readonly [at: number, name: string])[];
    winner(bout: Bout, time: number): number | null | undefined;
    fall?: readonly [after: number, sound: string];
    wants(bout: Bout, side: number, time: number, luck: (key: number) => number): boolean;
    paint(context: Paint): void;
    draw(context: Paint, shown: Shown): readonly [Spot, Spot];
}

const quickest = 14;
export const clicksBy = ({ clicks }: Bout, side: number, time: number): number => clicks[side].filter((click) => click <= time).length;
export const isQuick = (clicks: readonly number[], time: number): boolean => clicks.length < quickest || clicks.at(-quickest)! <= time - 1000;

export const card = { x: 310, y: 160, width: 1300, height: 740, radius: radii.board };
export const middle = card.x + card.width / 2;
export const sides = [0, 1] as const;
export const wayOf = (side: number): number => (side ? 1 : -1);

export const springy = (age: number): number => (age <= 0 ? 0 : age > 1200 ? 1 : 1 - Math.exp(-age / 110) * Math.cos(age / 62));
export const hump = (age: number, lasts: number): number => Math.sin(clamp(age / lasts, 0, 1) * Math.PI);

export const drawStamp = (context: Paint, text: string, x: number, y: number, age: number, size: number, tint?: string, lasts = Infinity): void => {
    const [grown, before] = [bounceIn(age / 260), context.globalAlpha];
    context.save();
    context.globalAlpha = before * clamp((lasts - age) / 150, 0, 1);
    context.translate(x, y);
    context.scale(grown, grown);
    drawPlate(context, text, 0, 0, size, tint);
    context.restore();
};

export const sprig = (context: Paint, tone: string, x: number, y: number, size: number, each: number): void => {
    const [broad, tall] = [[1, 1], [0.6, 1.3], [1.4, 0.7]][each % 3];
    context.save();
    context.translate(x, y);
    context.transform(steady(each) < 0.5 ? -broad : broad, 0, 0.7 * (steady(each + 7) - 0.5), tall, 0, 0);
    tuft(context, tone, 0, 0, size);
    context.restore();
};

export interface Pose {
    size?: number;
    lean?: number;
    stretch?: number;
    lift?: number;
    turn?: number;
    hands?: readonly [Spot, Spot];
    feet?: readonly [Spot, Spot] | null;
    hat?: number;
    alpha?: number;
    mood?: Mood;
    held?: (context: Paint) => void;
}

export const bodySize = 44;
export const legs = 30;
const standing: readonly [Spot, Spot] = [[-19, 0], [19, 0]];
const resting: readonly [Spot, Spot] = [[-60, 26], [60, 26]];

export const drawShade = (context: Paint, x: number, y: number, size = 1, strength = 1): void => {
    if (castHere(context, x, y - 4, 74 * size, 96 * size, 0.42 * strength)) return;
    const before = context.globalAlpha;
    context.globalAlpha = before * strength;
    drawStill(context, `duel shade ${size}`, [x, y, 150 * size, 44 * size], (still) => shade(still, 0, 0, 54 * size, 15 * size, 0, 0.5));
    context.globalAlpha = before;
};

export const limb = (context: Paint, width: number, corners: readonly Spot[]): void => {
    line(context, "#23252f", width, corners);
    line(context, "#4b5064", width * 0.28, corners.map(([x, y]): Spot => [x - width * 0.2, y - width * 0.2]));
};

export const drawFighter = (context: Paint, slot: number, x: number, y: number, { size = 1, lean = 0, stretch = 1, lift = 0, turn = 0, hands = resting, feet = standing, hat, alpha = 1, mood, held }: Pose = {}): Spot => {
    const high = (feet ? legs : 0) + bodySize;
    context.save();
    context.globalAlpha *= alpha;
    context.translate(x, y - lift);
    context.rotate(lean);
    context.scale(size * (2 - stretch), size * stretch);
    if (feet) for (const side of sides) {
        const [footX, footY] = feet[side];
        limb(context, 12, [[wayOf(side) * 13, -legs - 14], [(wayOf(side) * 13 + footX) / 2 + 3 * wayOf(side), (footY - legs - 14) / 2], [footX, footY - 8]]);
        drawToyStill(context, "duel shoe", [footX + 3 * wayOf(side), footY - 6, 34, 20], (still) => disc(still, "#8a5a36", 0, 0, 16, 9));
    }
    context.translate(0, -high);
    context.rotate(turn);
    for (const side of sides) {
        const [handX, handY] = hands[side];
        const from = wayOf(side) * bodySize * 0.75;
        limb(context, 11, [[from, 8], [(from + handX) / 2, (8 + handY) / 2 + 10], [handX, handY]]);
    }
    drawMarker(context, slot, 0, 0, bodySize, 1, mood, hat === undefined ? wornBy(slot) : { ...wornBy(slot), hat }, true);
    held?.(context);
    context.restore();
    return [x + Math.sin(lean) * high * size, y - lift - Math.cos(lean) * high * size];
};

export const turned = (from: Pose, to: Pose, share: number): Pose => {
    const both = (one: readonly [Spot, Spot], other: readonly [Spot, Spot]) => sides.map((side): Spot => [mix(one[side][0], other[side][0], share), mix(one[side][1], other[side][1], share)]) as [Spot, Spot];
    return { ...to, lean: mix(from.lean ?? 0, to.lean ?? 0, share), stretch: mix(from.stretch ?? 1, to.stretch ?? 1, share), lift: mix(from.lift ?? 0, to.lift ?? 0, share), hands: both(from.hands ?? resting, to.hands ?? resting), feet: both(from.feet ?? standing, to.feet ?? standing) };
};

export const wading = (context: Paint, x: number, y: number, wide: number, tall: number, paint: () => void): void => {
    context.save();
    context.beginPath();
    context.ellipse(x, y, wide, tall, 0, 0, Math.PI);
    context.lineTo(x - wide * 3, y - wide * 6);
    context.lineTo(x + wide * 3, y - wide * 6);
    context.clip();
    paint();
    context.restore();
};

export const cheer = (age: number, late = 0): Pose => {
    const beat = Math.abs(Math.sin((age - late) / 170)) * ease(age / 240);
    const wave = Math.sin(age / 90) * 8;
    return { mood: "win", lift: beat * 46, stretch: 0.9 + 0.16 * beat, hands: [[-54, -46 + wave], [54, -46 - wave]] };
};

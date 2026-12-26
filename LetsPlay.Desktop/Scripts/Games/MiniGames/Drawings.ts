import type { Point } from "../Contract.ts";
import { apart, clamp } from "../Geometry.ts";
import { seeded } from "../Random.ts";
import { alpha, alphas } from "../Theme.ts";

type Knot = [x: number, y: number, sharp?: 1];

export const spacing = 16;
export const mostInk = 400;

const near = spacing / 2;

export const extend = (ink: Point[], to: Point): Point[] => {
    for (;;) {
        const last = ink[ink.length - 1];
        const distance = apart(to, last);
        if (distance < spacing || ink.length >= mostInk) return ink;
        ink.push({ x: Math.round(last.x + ((to.x - last.x) * spacing) / distance), y: Math.round(last.y + ((to.y - last.y) * spacing) / distance) });
    }
};

export const finish = (ink: Point[], to: Point): void => {
    if (apart(extend(ink, to)[ink.length - 1], to) > 2 && ink.length < mostInk) ink.push({ x: Math.round(to.x), y: Math.round(to.y) });
};

export const closeness = (spots: readonly Point[], others: readonly Point[], far = 70): number => {
    let sum = 0;
    for (const spot of spots) {
        let least = Infinity;
        for (const other of others) least = Math.min(least, (spot.x - other.x) ** 2 + (spot.y - other.y) ** 2);
        sum += clamp((far - Math.sqrt(least)) / (far - near), 0, 1);
    }
    return sum / spots.length;
};

const towards = (from: Point, to: Point, share: number): Point => ({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share });

export const evenly = (line: readonly Point[]): Point[] => [...line.reduce(extend, [line[0]]), line[line.length - 1]];

export const upTo = (strokes: readonly Point[][], spots: number): Point[][] => {
    let left = spots;
    return strokes.flatMap((stroke) => {
        const own = Math.min(left, stroke.length);
        left -= own;
        const whole = Math.max(1, Math.floor(own));
        return own <= 0 ? [] : whole < stroke.length ? [[...stroke.slice(0, whole), towards(stroke[whole - 1], stroke[whole], Math.max(0, own - whole))]] : [stroke];
    });
};

const traceDrawn = (context: CanvasPath, stroke: readonly Point[], isDone: boolean): void => {
    const start = stroke[0];
    const isRing = isDone && stroke.length > 5 && apart(start, stroke[stroke.length - 1]) < spacing * 1.5;
    const spots = isRing ? stroke.slice(0, stroke.findLastIndex((spot) => apart(spot, start) >= near) + 1) : stroke;
    const at = (index: number): Point | undefined => (isRing ? spots.at(index % spots.length) : spots[index]);
    const soft = spots.map((spot, index) => {
        const [before, after] = [at(index - 1), at(index + 1)];
        return before && after ? towards(spot, towards(before, after, 0.5), Math.min(spacing, apart(spot, before), apart(spot, after)) / spacing / 2) : spot;
    });
    const end = soft[soft.length - 1];
    const first = isRing ? towards(end, soft[0], 0.5) : start;
    context.moveTo(first.x, first.y);
    for (let index = isRing ? 0 : 1; index < soft.length - (isRing ? 0 : 1); index++) {
        const [spot, next] = [soft[index], soft[(index + 1) % soft.length]];
        const { x, y } = towards(spot, next, !isRing && index === soft.length - 2 ? 1 - Math.min(1, apart(spot, next) / spacing) / 2 : 0.5);
        context.quadraticCurveTo(spot.x, spot.y, x, y);
    }
    if (isRing) context.closePath();
    else context.lineTo(end.x + 0.01, end.y);
};

const grain = 128;
const grainsOf = (): OffscreenCanvas[] => {
    const random = seeded(17);
    const rough = Float32Array.from({ length: grain * grain }, () => random() - 0.5);
    const height = (index: number) => {
        let sum = 0;
        for (let down = -2; down <= 2; down++) for (let across = -2; across <= 2; across++) sum += rough[(index + down * grain + across) & (rough.length - 1)] * (down * down + across * across < 3 ? 0.25 : 0.05);
        return sum;
    };
    const heights = rough.map((_, index) => height(index));
    return [[0.03, 0.6], [-0.4, 1]].map(([least, most]) => {
        const sheet = new OffscreenCanvas(grain, grain).getContext("2d")!;
        const picture = sheet.createImageData(grain, grain);
        for (const [index, high] of heights.entries()) picture.data[index * 4 + 3] = 255 * most * clamp((high - least) * 3, 0, 1);
        sheet.putImageData(picture, 0, 0);
        return sheet.canvas;
    });
};

let grains: OffscreenCanvas[] | undefined;
const chalks = new Map<string, readonly (CanvasPattern | string)[]>();
const chalkOf = (context: CanvasRenderingContext2D, colour: string): readonly (CanvasPattern | string)[] => {
    if (typeof OffscreenCanvas === "undefined") return [alpha(colour, alphas.tint), colour];
    grains ??= grainsOf();
    const chalk = chalks.get(colour) ?? grains.map((grainy) => {
        const sheet = new OffscreenCanvas(grain, grain).getContext("2d")!;
        sheet.drawImage(grainy, 0, 0);
        for (const [mix, paint] of [["source-in", colour], ["source-atop", alpha("#ffffff", 0.2)]] as const) {
            sheet.globalCompositeOperation = mix;
            sheet.fillStyle = paint;
            sheet.fillRect(0, 0, grain, grain);
        }
        return context.createPattern(sheet.canvas, "repeat")!;
    });
    chalks.set(colour, chalk);
    return chalk;
};

export const drawChalk = (context: CanvasRenderingContext2D, strokes: readonly Point[][], colour: string, width: number, isDrawing: boolean): void => {
    if (!strokes.length) return;
    context.beginPath();
    strokes.forEach((stroke, index) => traceDrawn(context, stroke, !isDrawing || index < strokes.length - 1));
    context.lineCap = context.lineJoin = "round";
    chalkOf(context, colour).forEach((chalk, layer) => {
        context.strokeStyle = chalk;
        context.lineWidth = layer ? width : width * 1.6;
        context.stroke();
    });
};

export const curveSteps = 12;
export const curveOf = (knots: readonly Readonly<Knot>[], round = 0): Point[] => {
    const spots = knots.map(([x, y]) => ({ x, y }));
    const curve = [spots[0]];
    for (let index = 0; index + 1 < spots.length; index++) {
        const [from, to] = [spots[index], spots[index + 1]];
        const before = knots[index][2] ? from : (spots[index - 1] ?? from);
        const after = knots[index + 1][2] ? to : (spots[index + 2] ?? to);
        for (let step = 1; step <= curveSteps; step++) {
            const share = step / curveSteps;
            const along = (start: number, first: number, second: number, end: number) => 0.5 * (2 * first + (second - start) * share + (2 * start - 5 * first + 4 * second - end) * share ** 2 + (3 * first - start - 3 * second + end) * share ** 3);
            curve.push({ x: along(before.x, from.x, to.x, after.x), y: along(before.y, from.y, to.y, after.y) });
        }
    }
    for (let index = 1; index < knots.length - 1; index++) {
        if (!round || !knots[index][2]) continue;
        const at = index * curveSteps;
        let [from, to] = [at, at];
        while (from > at - curveSteps / 2 && apart(curve[from], spots[index]) < round) from--;
        while (to < at + curveSteps / 2 && apart(curve[to], spots[index]) < round) to++;
        const [start, end] = [curve[from], curve[to]];
        for (let step = from + 1; step < to; step++) {
            const share = (step - from) / (to - from);
            curve[step] = towards(towards(start, spots[index], share), towards(spots[index], end, share), share);
        }
    }
    return curve;
};

export const outlines = {
    zigzag: [[4, 72, 1], [22, 28, 1], [41, 72, 1], [59, 28, 1], [78, 72, 1], [96, 28, 1]],
    heart: [[50, 92, 1], [14, 52], [8, 26], [28, 10], [50, 30, 1], [72, 10], [92, 26], [86, 52], [50, 92, 1]],
    moon: [[66, 6, 1], [30, 16], [12, 50], [30, 84], [66, 94, 1], [46, 74], [40, 50], [46, 26], [66, 6, 1]],
    lightning: [[60, 4, 1], [20, 56, 1], [46, 56, 1], [36, 96, 1], [80, 40, 1], [53, 40, 1], [60, 4, 1]],
    wave: [[4, 60, 1], [18, 24], [34, 56], [50, 84], [66, 52], [82, 20], [96, 50, 1]],
    drop: [[50, 6, 1], [26, 46], [22, 72], [50, 94], [78, 72], [74, 46], [50, 6, 1]],
    fish: [[6, 26, 1], [32, 50], [62, 74], [96, 50, 1], [62, 26], [32, 50], [6, 74, 1], [16, 50], [6, 26, 1]],
    arrow: [[4, 38, 1], [54, 38, 1], [54, 14, 1], [96, 50, 1], [54, 86, 1], [54, 62, 1], [4, 62, 1], [4, 38, 1]],
    crown: [[14, 84, 1], [6, 28, 1], [30, 54, 1], [50, 14, 1], [70, 54, 1], [94, 28, 1], [86, 84, 1], [14, 84, 1]],
    mushroom: [[6, 52, 1], [16, 22], [50, 8], [84, 22], [94, 52, 1], [62, 52, 1], [68, 92, 1], [32, 92, 1], [38, 52, 1], [6, 52, 1]],
    spiral: [[50, 52, 1], [60, 46], [58, 64], [40, 66], [32, 46], [50, 28], [76, 36], [82, 64], [56, 88], [20, 80], [8, 48], [24, 14, 1]],
    bell: [[12, 80, 1], [24, 64], [28, 36], [50, 10], [72, 36], [76, 64], [88, 80, 1], [12, 80, 1]],
    apple: [[50, 26, 1], [30, 16], [10, 36], [16, 70], [36, 92], [50, 86], [64, 92], [84, 70], [90, 36], [70, 16], [50, 26, 1], [60, 4, 1]],
    star: [[50, 4, 1], [62, 38, 1], [97, 39, 1], [69, 60, 1], [79, 94, 1], [50, 74, 1], [21, 94, 1], [31, 60, 1], [3, 39, 1], [38, 38, 1], [50, 4, 1]],
    house: [[20, 92, 1], [20, 46, 1], [6, 46, 1], [50, 8, 1], [94, 46, 1], [80, 46, 1], [80, 92, 1], [60, 92, 1], [60, 62, 1], [40, 62, 1], [40, 92, 1], [20, 92, 1]],
    sailboat: [[48, 68, 1], [6, 68, 1], [24, 92, 1], [76, 92, 1], [94, 68, 1], [48, 68, 1], [48, 6, 1], [86, 56, 1], [48, 56, 1]],
    cat: [[12, 6, 1], [34, 26, 1], [66, 26, 1], [88, 6, 1], [94, 52], [78, 82], [50, 94], [22, 82], [6, 52], [12, 6, 1]],
    mug: [[12, 14, 1], [18, 92, 1], [64, 92, 1], [67, 70, 1], [90, 62], [92, 32], [70, 32, 1], [71, 14, 1], [12, 14, 1]],
    rocket: [[50, 4, 1], [66, 26], [68, 58, 1], [90, 84, 1], [66, 78, 1], [60, 94, 1], [40, 94, 1], [34, 78, 1], [10, 84, 1], [32, 58, 1], [34, 26], [50, 4, 1]],
    cactus: [[38, 94, 1], [38, 68, 1], [18, 62], [12, 34, 1], [24, 34, 1], [28, 50, 1], [38, 52, 1], [38, 16], [50, 4], [62, 16], [62, 40, 1], [72, 38, 1], [76, 20, 1], [88, 20, 1], [84, 50], [62, 56, 1], [62, 94, 1], [38, 94, 1]],
    key: [[38, 42, 1], [24, 30], [7, 40], [7, 60], [24, 70], [38, 58, 1], [64, 58, 1], [64, 74, 1], [75, 74, 1], [75, 58, 1], [84, 58, 1], [84, 70, 1], [95, 70, 1], [95, 42, 1], [38, 42, 1]],
    umbrella: [[50, 42, 1], [36, 52, 1], [21, 43], [6, 52, 1], [18, 20], [50, 6], [82, 20], [94, 52, 1], [79, 43], [64, 52, 1], [50, 42, 1], [50, 82], [41, 94], [30, 84]],
    duck: [[4, 34, 1], [20, 28], [26, 12], [42, 6], [57, 18], [54, 38], [72, 50], [96, 38, 1], [90, 70], [66, 88], [36, 86], [18, 68], [26, 46], [4, 34, 1]],
    pine: [[50, 4, 1], [72, 30, 1], [60, 30, 1], [84, 56, 1], [66, 56, 1], [94, 82, 1], [57, 82, 1], [57, 96, 1], [43, 96, 1], [43, 82, 1], [6, 82, 1], [34, 56, 1], [16, 56, 1], [40, 30, 1], [28, 30, 1], [50, 4, 1]],
    rabbit: [[30, 94, 1], [20, 68], [34, 44, 1], [22, 8], [38, 10], [46, 38, 1], [54, 38, 1], [62, 10], [78, 8], [66, 44, 1], [80, 68], [70, 94, 1], [30, 94, 1]],
    car: [[4, 74, 1], [6, 52], [24, 46, 1], [36, 24, 1], [66, 24, 1], [80, 46, 1], [94, 52], [96, 74, 1], [86, 74, 1], [76, 60], [66, 74, 1], [36, 74, 1], [26, 60], [16, 74, 1], [4, 74, 1]],
    plane: [[50, 2], [58, 14], [59, 36, 1], [97, 60, 1], [97, 72, 1], [59, 58, 1], [56, 80, 1], [70, 92, 1], [70, 98, 1], [50, 92, 1], [30, 98, 1], [30, 92, 1], [44, 80, 1], [41, 58, 1], [3, 72, 1], [3, 60, 1], [41, 36, 1], [42, 14], [50, 2]],
    dinosaur: [[4, 24], [11, 10], [24, 13], [29, 30], [36, 45], [54, 41], [72, 50], [84, 66], [98, 82, 1], [76, 75, 1], [76, 94, 1], [64, 94, 1], [62, 78, 1], [44, 78, 1], [42, 94, 1], [30, 94, 1], [28, 72], [18, 50], [15, 29, 1], [4, 24]],
    castle: [[6, 92, 1], [6, 18, 1], [14, 18, 1], [14, 28, 1], [22, 28, 1], [22, 18, 1], [30, 18, 1], [30, 48, 1], [42, 48, 1], [42, 38, 1], [58, 38, 1], [58, 48, 1], [70, 48, 1], [70, 18, 1], [78, 18, 1], [78, 28, 1], [86, 28, 1], [86, 18, 1], [94, 18, 1], [94, 92, 1], [61, 92, 1], [60, 72], [50, 62], [40, 72], [39, 92, 1], [6, 92, 1]],
    butterfly: [[50, 32, 1], [64, 10], [92, 10], [88, 40], [57, 50, 1], [84, 62], [78, 90], [58, 84], [50, 62, 1], [42, 84], [22, 90], [16, 62], [43, 50, 1], [12, 40], [8, 10], [36, 10], [50, 32, 1]],
    snail: [[58, 48], [64, 42], [67, 52], [56, 60], [44, 48], [50, 30], [70, 26], [84, 44], [80, 68, 1], [98, 88, 1], [28, 88], [12, 80], [12, 58], [4, 36, 1], [15, 54, 1], [24, 36, 1], [26, 62], [40, 70, 1]],
    robot: [[30, 6, 1], [30, 38, 1], [42, 38, 1], [42, 46, 1], [22, 46, 1], [6, 70, 1], [16, 76, 1], [27, 60, 1], [27, 94, 1], [44, 94, 1], [44, 78, 1], [56, 78, 1], [56, 94, 1], [73, 94, 1], [73, 60, 1], [84, 76, 1], [94, 70, 1], [78, 46, 1], [58, 46, 1], [58, 38, 1], [70, 38, 1], [70, 6, 1], [30, 6, 1]],
    octopus: [[50, 6], [76, 20], [76, 48, 1], [95, 66], [90, 86, 1], [75, 66, 1], [72, 94, 1], [60, 70, 1], [50, 96, 1], [40, 70, 1], [28, 94, 1], [25, 66, 1], [10, 86, 1], [5, 66], [24, 48, 1], [24, 20], [50, 6]],
} satisfies { [name: string]: Knot[] };

export const ring = (x: number, y: number, wide: number, high = wide): Knot[] => Array.from({ length: 9 }, (_, turn) => [x + Math.cos((turn * Math.PI) / 4) * wide, y + Math.sin((turn * Math.PI) / 4) * high]);

export const dot = (x: number, y: number): Knot[] => [[x, y, 1], [x, y + 1, 1]];

export const doodles: { [kind: string]: { [word: string]: Knot[][] } } = {
    animals: {
        Cat: [outlines.cat, dot(34, 50), dot(66, 50), [[44, 64, 1], [50, 70, 1], [56, 64, 1]]],
        Duck: [outlines.duck, dot(38, 20)],
        Rabbit: [outlines.rabbit, dot(42, 64), dot(58, 64), [[46, 76, 1], [50, 80, 1], [54, 76, 1]]],
        Fish: [outlines.fish, dot(80, 44)],
        Snail: [outlines.snail],
        Butterfly: [outlines.butterfly, [[50, 32, 1], [40, 16, 1]], [[50, 32, 1], [60, 16, 1]]],
        Octopus: [outlines.octopus, dot(40, 34), dot(60, 34)],
        Dinosaur: [outlines.dinosaur, dot(14, 17)],
        Spider: [ring(50, 54, 15), ring(50, 33, 8), [[10, 30, 1], [24, 24, 1], [38, 46, 1]], [[90, 30, 1], [76, 24, 1], [62, 46, 1]], [[4, 54, 1], [20, 44, 1], [35, 54, 1]], [[96, 54, 1], [80, 44, 1], [65, 54, 1]], [[12, 88, 1], [22, 66, 1], [38, 62, 1]], [[88, 88, 1], [78, 66, 1], [62, 62, 1]]],
        Snake: [[[4, 78, 1], [16, 58], [30, 74], [44, 88], [58, 70], [62, 46], [78, 34, 1]], ring(86, 30, 9, 7), [[95, 28, 1], [100, 22, 1]]],
        Turtle: [[[14, 62, 1], [24, 36], [47, 26], [70, 36], [80, 62, 1], [14, 62, 1]], ring(90, 52, 8), [[24, 62, 1], [24, 76, 1], [34, 76, 1], [34, 62, 1]], [[60, 62, 1], [60, 76, 1], [70, 76, 1], [70, 62, 1]], [[34, 60, 1], [47, 38, 1], [60, 60, 1]]],
        Pig: [ring(50, 54, 38, 34), ring(50, 62, 14, 10), dot(45, 61), dot(55, 61), dot(34, 44), dot(66, 44), [[22, 32, 1], [18, 10, 1], [40, 22, 1]], [[60, 22, 1], [82, 10, 1], [78, 32, 1]]],
    },
    food: {
        Apple: [outlines.apple],
        Mushroom: [outlines.mushroom, ring(36, 34, 6), ring(62, 26, 7)],
        Pizza: [[[50, 96, 1], [12, 22, 1], [50, 8], [88, 22, 1], [50, 96, 1]], [[19, 35, 1], [50, 23], [81, 35, 1]], ring(40, 46, 7), ring(62, 50, 7), ring(50, 70, 6)],
        "Ice Cream": [[[30, 46, 1], [50, 98, 1], [70, 46, 1]], [[26, 46, 1], [24, 22], [50, 4], [76, 22], [74, 46, 1], [26, 46, 1]], [[36, 62, 1], [57, 80, 1]], [[64, 62, 1], [43, 80, 1]]],
        Banana: [[[12, 24, 1], [22, 62], [54, 82], [94, 64, 1], [90, 54, 1], [60, 58], [36, 44], [24, 18, 1], [12, 24, 1]]],
        Carrot: [[[30, 32, 1], [50, 98, 1], [70, 32, 1], [50, 25], [30, 32, 1]], [[50, 25, 1], [34, 4, 1]], [[50, 25, 1], [50, 2, 1]], [[50, 25, 1], [66, 4, 1]], [[37, 54, 1], [47, 56, 1]], [[60, 64, 1], [52, 66, 1]]],
        Cake: [[[14, 50, 1], [14, 92, 1], [86, 92, 1], [86, 50, 1], [14, 50, 1]], [[14, 62], [26, 74], [38, 62], [50, 74], [62, 62], [74, 74], [86, 62]], [[50, 50, 1], [50, 26, 1]], ring(50, 15, 5, 9)],
        Lollipop: [ring(50, 32, 29), [[50, 32], [58, 28], [56, 41], [42, 39], [40, 22], [60, 14], [72, 34]], [[50, 61, 1], [50, 98, 1]]],
    },
    outside: {
        Moon: [outlines.moon],
        Star: [outlines.star],
        Lightning: [outlines.lightning],
        Raindrop: [outlines.drop],
        "Pine Tree": [outlines.pine],
        Cactus: [outlines.cactus],
        Sun: [ring(50, 50, 22), ...[0, 1, 2, 3, 4, 5, 6, 7].map((ray): Knot[] => [30, 46].map((reach) => [50 + Math.cos((ray * Math.PI) / 4) * reach, 50 + Math.sin((ray * Math.PI) / 4) * reach, 1]))],
        Cloud: [[[20, 74, 1], [4, 60], [14, 43], [28, 44, 1], [34, 20], [60, 18], [68, 38, 1], [88, 38], [96, 58], [80, 74, 1], [20, 74, 1]]],
        Flower: [ring(50, 34, 8), ...[0, 1, 2, 3, 4].map((petal) => ring(50 + Math.sin(petal * 1.257) * 20, 34 - Math.cos(petal * 1.257) * 20, 11)), [[50, 62, 1], [50, 98, 1]], [[50, 86, 1], [64, 68], [78, 72, 1], [66, 86], [50, 86, 1]]],
        Rainbow: [[[2, 82, 1], [15, 38], [50, 18], [85, 38], [98, 82, 1]], [[17, 82, 1], [27, 50], [50, 35], [73, 50], [83, 82, 1]], [[32, 82, 1], [38, 62], [50, 53], [62, 62], [68, 82, 1]]],
        Snowman: [ring(50, 74, 24), ring(50, 34, 16), [[28, 19, 1], [72, 19, 1]], [[38, 19, 1], [38, 2, 1], [62, 2, 1], [62, 19, 1]], dot(44, 30), dot(56, 30), [[50, 36, 1], [68, 40, 1], [50, 42, 1]]],
    },
    travel: {
        Car: [outlines.car, ring(19, 74, 8), ring(76, 74, 8)],
        Plane: [outlines.plane],
        Rocket: [outlines.rocket, ring(50, 38, 7)],
        Sailboat: [outlines.sailboat],
        Bicycle: [ring(21, 70, 19), ring(79, 70, 19), [[21, 70, 1], [37, 40, 1], [67, 40, 1], [48, 70, 1], [21, 70, 1]], [[48, 70, 1], [34, 30, 1]], [[26, 30, 1], [42, 30, 1]], [[79, 70, 1], [64, 26, 1], [76, 22, 1]]],
        "Hot Air Balloon": [[[40, 70, 1], [15, 40], [24, 10], [50, 2], [76, 10], [85, 40], [60, 70, 1], [40, 70, 1]], [[50, 2, 1], [36, 36], [46, 70, 1]], [[50, 2, 1], [64, 36], [54, 70, 1]], [[42, 70, 1], [42, 98, 1], [58, 98, 1], [58, 70, 1]], [[42, 84, 1], [58, 84, 1]]],
        Train: [[[8, 76, 1], [8, 24, 1], [38, 24, 1], [38, 48, 1], [90, 48, 1], [90, 76, 1], [8, 76, 1]], [[70, 48, 1], [67, 26, 1], [83, 26, 1], [80, 48, 1]], [[16, 32, 1], [30, 32, 1], [30, 46, 1], [16, 46, 1], [16, 32, 1]], ring(24, 84, 9), ring(50, 84, 9), ring(76, 84, 9)],
    },
    places: {
        House: [outlines.house],
        Castle: [outlines.castle],
        Bridge: [[[2, 64, 1], [98, 64, 1]], [[26, 88, 1], [26, 18, 1]], [[74, 88, 1], [74, 18, 1]], [[2, 62, 1], [26, 18, 1], [38, 46], [50, 55], [62, 46], [74, 18, 1], [98, 62, 1]]],
        Lighthouse: [[[34, 96, 1], [42, 34, 1], [58, 34, 1], [66, 96, 1], [34, 96, 1]], [[40, 34, 1], [40, 18, 1], [60, 18, 1], [60, 34, 1]], [[36, 18, 1], [50, 4, 1], [64, 18, 1], [36, 18, 1]], [[68, 22, 1], [98, 12, 1]], [[68, 29, 1], [98, 40, 1]], [[39, 56, 1], [61, 56, 1]], [[37, 74, 1], [63, 74, 1]]],
        Tent: [[[4, 84, 1], [50, 14, 1], [96, 84, 1], [4, 84, 1]], [[36, 84, 1], [50, 42, 1], [64, 84, 1]]],
        Windmill: [[[36, 97, 1], [43, 42, 1], [57, 42, 1], [64, 97, 1], [36, 97, 1]], [[50, 38, 1], [20, 18, 1], [30, 8, 1], [50, 38, 1]], [[50, 38, 1], [70, 8, 1], [80, 18, 1], [50, 38, 1]], [[50, 38, 1], [80, 58, 1], [70, 68, 1], [50, 38, 1]], [[50, 38, 1], [30, 68, 1], [20, 58, 1], [50, 38, 1]]],
    },
    things: {
        Key: [outlines.key, ring(22, 50, 6)],
        Umbrella: [outlines.umbrella],
        Mug: [outlines.mug],
        Bell: [outlines.bell, ring(50, 86, 7)],
        Crown: [outlines.crown],
        Glasses: [ring(26, 52, 19), ring(74, 52, 19), [[44, 48, 1], [50, 43], [56, 48, 1]], [[8, 46, 1], [2, 34, 1]], [[92, 46, 1], [98, 34, 1]]],
        Clock: [ring(50, 50, 44), [[50, 20, 1], [50, 50, 1], [70, 62, 1]], [[50, 8, 1], [50, 13, 1]], [[92, 50, 1], [87, 50, 1]], [[50, 92, 1], [50, 87, 1]], [[8, 50, 1], [13, 50, 1]]],
        Candle: [[[38, 42, 1], [38, 92, 1], [62, 92, 1], [62, 42, 1], [38, 42, 1]], [[50, 42, 1], [50, 31, 1]], [[50, 31, 1], [40, 21], [50, 2, 1], [60, 21], [50, 31, 1]], [[22, 92, 1], [78, 92, 1]]],
        Ladder: [[[34, 98, 1], [34, 2, 1]], [[66, 98, 1], [66, 2, 1]], ...[14, 32, 50, 68, 86].map((y): Knot[] => [[34, y, 1], [66, y, 1]])],
        "Light Bulb": [[[38, 70, 1], [19, 44], [26, 14], [50, 4], [74, 14], [81, 44], [62, 70, 1], [38, 70, 1]], [[42, 68, 1], [42, 44, 1], [50, 52, 1], [58, 44, 1], [58, 68, 1]], [[39, 79, 1], [61, 79, 1]], [[42, 88, 1], [58, 88, 1]]],
        Envelope: [[[6, 22, 1], [94, 22, 1], [94, 80, 1], [6, 80, 1], [6, 22, 1]], [[6, 22, 1], [50, 56, 1], [94, 22, 1]]],
        Hammer: [[[43, 36, 1], [43, 98, 1], [57, 98, 1], [57, 36, 1]], [[18, 10, 1], [18, 36, 1], [70, 36, 1], [92, 24], [96, 8, 1], [70, 10, 1], [18, 10, 1]]],
    },
    signs: {
        Heart: [outlines.heart],
        Arrow: [outlines.arrow],
        Robot: [outlines.robot, dot(42, 22), dot(58, 22)],
        Ghost: [[[18, 94, 1], [16, 42], [50, 4], [84, 42], [82, 94, 1], [66, 80, 1], [50, 94, 1], [34, 80, 1], [18, 94, 1]], ring(38, 40, 5, 8), ring(62, 40, 5, 8)],
        Eye: [[[4, 50, 1], [26, 26], [50, 18], [74, 26], [96, 50, 1], [74, 74], [50, 82], [26, 74], [4, 50, 1]], ring(50, 50, 18), ring(50, 50, 7)],
        "Music Note": [ring(26, 82, 14, 11), ring(74, 72, 14, 11), [[40, 82, 1], [40, 18, 1], [88, 6, 1], [88, 72, 1]]],
        Anchor: [ring(50, 13, 9), [[50, 22, 1], [50, 95, 1]], [[30, 36, 1], [70, 36, 1]], [[8, 60, 1], [20, 84], [50, 95, 1], [80, 84], [92, 60, 1]]],
    },
};

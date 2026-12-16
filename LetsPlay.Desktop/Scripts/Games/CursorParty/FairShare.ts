import type { Control, DrawPage, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, seeded, freshOf } from "../Random.ts";
import { type Paint, type Spot, block, disc, line, nightfall, pool, shape, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, cardsTop, colours, countText, depths, drawBoxes, drawFinds, drawGlow, drawLayer, drawResultCards, drawRound, drawShadowOf, drawText, ease, fadeFor, gap, markers, pointerSize, radii, shownFor, sizes, strokes, terrain, textWidth } from "../Theme.ts";
import { pointsOf } from "./QuickDraw.ts";

// A Spot On An Outline, Turning Sharply When Marked 1
type Knot = readonly [x: number, y: number, sharp?: 1];

// Drawn On A Sheet Of 100 By 100
interface Treat {
    knots: readonly Knot[];
    crust: string;
    edge: string;
    top: string;

    // Beads Of Cream Along Its Rim
    piped?: string;
    finish: (context: Paint) => void;
}

// One Round's Treat: Which, How It Lies And When
export interface Cake {
    round: number;
    treat: number;

    // Degrees, Clockwise
    turn: number;
    mirrored: boolean;
    pin: Point;
    at: number;
    until: number;
}

// Which Way A Cut Runs, One Side's Share In Thousandths
export interface Cut {
    angle: number;
    share: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };
type Cuts = { [slot: number]: Cut };

export interface FairShareGame extends MiniGameState {
    random: Random;
    round: number;
    cake: Cake | null;
    cuts: Cuts;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;

    // Each Player's Closest, In Tenths Of A Percent
    best: BySlot;
}

export interface FairShareView {
    endsAt: number | null;
    round: number;
    cake: Cake | null;

    // Who Has Cut, Where Only From The Reveal
    done: number[];
    cuts: Cuts | null;
    endedAt: number | null;
    points: BySlot;
}

export const cutFor = 7000;
export const revealFor = 3200;

// Treats Announced Ahead, So Pages Show Them With The Host
export const lead = 150;
export const grace = 150;

// The First Treat Waits Until The Go Has Gone
export const firstAfter = 600;

// Closer To The Pin A Click Points Nowhere
export const aimLeast = 20;

// How Far One Side's Share Swings As The Line Turns
export const swingLeast = 0.35;
const swingMost = 0.8;

// Five Degrees Off The Best Way Costs A Percent
export const slip = Math.PI / 36;
export const slipCosts = 0.01;
const pinClear = 46;
const pointer: Control = { mode: "point" };

// Any Turn Of Any Treat Fits Round Here
export const middle = { x: boardWidth / 2, y: 490 };
export const reach = 280;

// Part Of A Circle, From And To In Degrees
const arc = (x: number, y: number, radius: number, from: number, to: number, count: number): Knot[] =>
    Array.from({ length: count + 1 }, (value, step): Knot => {
        const angle = ((from + ((to - from) * step) / count) * Math.PI) / 180;
        const [alongX, alongY] = [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
        return step % count ? [alongX, alongY] : [alongX, alongY, 1];
    });

// Short Strokes Of Sugar Strewn All Over
const sprinkles = (context: Paint, seed: number, count: number, paints: readonly string[]) => {
    const random = seeded(seed);
    for (let sprinkle = 0; sprinkle < count; sprinkle++) {
        const [x, y, turn] = [random() * 100, random() * 100, random() * Math.PI];
        line(context, paints[sprinkle % paints.length], 1.7, [[x, y], [x + Math.cos(turn) * 3.4, y + Math.sin(turn) * 3.4]]);
    }
};

const cream = "#f3ead8";

// Two A Round, Odder Every Time
const pairs: readonly (readonly Treat[])[] = [
    [
        {
            // Pizza With A Bite Out
            knots: [...arc(50, 50, 48, -18, 288, 14), [57, 14], [66, 19, 1], [65, 30], [76, 29, 1], [82, 38]],
            crust: "#b87f40",
            edge: "#a5432c",
            top: "#e2b25c",
            finish: (context) => {
                for (const [x, y, size] of [[40, 40, 13], [66, 62, 12], [36, 74, 11], [56, 48, 9]]) disc(context, "#ecc67c", x, y, size, size * 0.8);
                for (const [x, y] of [[28, 38], [48, 24], [47, 54], [24, 62], [64, 70], [43, 80], [74, 50]]) {
                    disc(context, "#8f3327", x + 0.5, y + 0.8, 8.4);
                    disc(context, "#b5473a", x, y, 8);
                    for (const [alongX, alongY] of [[-3, -2], [2.5, 1], [-0.5, 4], [3, -4]]) disc(context, "#d27a62", x + alongX, y + alongY, 1.1);
                }
                for (const [x, y, tilt] of [[37, 47, 0.5], [58, 38, -0.7], [34, 68, 1.2], [56, 62, 0.2], [76, 64, 1.9], [53, 87, -0.2], [17, 49, 1.4]]) disc(context, "#4f7c40", x, y, 4.6, 2.2, tilt);
                for (const [x, y] of [[38, 30], [60, 54], [33, 56], [55, 76]]) {
                    disc(context, "#3a3833", x, y, 3);
                    disc(context, "#e2b25c", x, y, 1.3);
                }
            },
        },
        {
            // Cherry Pie, A Slice Gone
            knots: [...arc(50, 50, 48, 24, 316, 14), [50, 50, 1]],
            crust: "#c08445",
            edge: "#93602f",
            top: "#8b2437",
            finish: (context) => {
                const random = seeded(8);
                for (let cherry = 0; cherry < 60; cherry++) disc(context, cherry % 3 ? "#a3304a" : "#6f1a2b", random() * 100, random() * 100, 4.4);
                for (const [top, foot] of [[0, 100], [100, 0]])
                    for (let strip = -93; strip < 100; strip += 17) {
                        line(context, terrain.shadow, 8, [[strip, top + 1], [strip + 100, foot + 1]]);
                        line(context, "#d59c58", 7, [[strip, top], [strip + 100, foot]]);
                        line(context, "#e6b678", 1.6, [[strip - 1.5, top - 1], [strip + 98.5, foot - 1]]);
                    }
            },
        },
    ],
    [
        {
            // Marzipan Pear
            knots: [[50, 3], [62, 11], [64, 28], [77, 46], [85, 68], [73, 90], [50, 97], [27, 90], [15, 68], [23, 46], [36, 28], [38, 11]],
            crust: "#7d8c42",
            edge: "#93a34d",
            top: "#b6c567",
            finish: (context) => {
                for (const size of [1, 0.8, 0.6, 0.4]) disc(context, alpha("#d98e4e", 0.16), 66, 70, 24 * size, 27 * size);
                const random = seeded(4);
                for (let freckle = 0; freckle < 70; freckle++) disc(context, alpha("#6f7d38", 0.6), random() * 100, 24 + random() * 76, 0.9);
                line(context, alpha("#ffffff", 0.35), 4, [[30, 56], [24, 68], [30, 82]]);
                line(context, "#5a4127", 3, [[51, 2], [49, 9], [52, 17]]);
                disc(context, "#5c8a44", 58, 14, 7, 3, 0.5);
            },
        },
        {
            // Heart Cake
            knots: [[50, 95, 1], [15, 60], [4, 31], [22, 8], [50, 24, 1], [78, 8], [96, 31], [85, 60]],
            crust: "#b96a80",
            edge: "#cf8499",
            top: "#e7a9b8",
            piped: cream,
            finish: (context) => {
                sprinkles(context, 21, 120, ["#f6e7ea", "#c2506d", "#f3d18c"]);
                for (const [x, y] of [[33, 34], [67, 34], [50, 62]]) {
                    for (let petal = 0; petal < 6; petal++) disc(context, cream, x + Math.cos(petal * 1.047) * 4.6, y + Math.sin(petal * 1.047) * 4.6, 3.8);
                    disc(context, "#c23a4e", x, y, 4.6);
                    disc(context, alpha("#ffffff", 0.6), x - 1.4, y - 1.6, 1.3);
                }
            },
        },
    ],
    [
        {
            // Croissant
            knots: [[5, 74, 1], [9, 42], [28, 15], [50, 8], [72, 15], [91, 42], [95, 74, 1], [80, 63], [66, 51], [50, 47], [34, 51], [20, 63]],
            crust: "#93602b",
            edge: "#b87c38",
            top: "#d8a052",
            finish: (context) => {
                for (const [fromX, fromY, toX, toY] of [[4, 56, 22, 64], [12, 34, 30, 55], [27, 14, 40, 50], [50, 4, 50, 50], [73, 14, 60, 50], [88, 34, 70, 55], [96, 56, 78, 64]]) {
                    const bend = (fromX - 50) * 0.16;
                    line(context, "#93602b", 3, [[fromX, fromY], [(fromX + toX) / 2 + bend, (fromY + toY) / 2], [toX, toY]]);
                    line(context, "#ecc07a", 2.4, [[fromX + 4, fromY + 1], [(fromX + toX) / 2 + bend + 4, (fromY + toY) / 2], [toX + 2.6, toY - 2]]);
                }
                for (const [x, y, tilt] of [[40, 24, -0.4], [61, 23, 0.4], [21, 43, -0.9], [80, 43, 0.9]]) disc(context, alpha("#ffffff", 0.22), x, y, 6, 2.4, tilt);
            },
        },
        {
            // Fish Pie
            knots: [[3, 50], [18, 27], [44, 17], [68, 32], [79, 45, 1], [98, 22, 1], [91, 50], [98, 78, 1], [79, 55, 1], [68, 68], [44, 83], [18, 73]],
            crust: "#a0682f",
            edge: "#bf8443",
            top: "#dcaa62",
            finish: (context) => {
                for (let row = 0; row < 6; row++)
                    for (let scale = 0; scale < 7; scale++) {
                        const [x, y] = [34 + row * 7.4, 20 + scale * 10 + (row % 2) * 5];
                        line(context, "#a97336", 1.6, [[x, y - 5], [x + 5.4, y - 3.4], [x + 5.4, y + 3.4], [x, y + 5]]);
                    }
                line(context, "#a0682f", 3, [[26, 22], [33, 50], [26, 78]]);
                for (const y of [34, 42, 50, 58, 66]) line(context, "#a97336", 1.6, [[84, 50 + (y - 50) * 0.35], [97, y + (y - 50) * 0.4]]);
                disc(context, cream, 17, 43, 5);
                disc(context, "#2c2420", 17.6, 43.4, 2.7);
                line(context, "#a0682f", 2, [[6, 58], [12, 60], [16, 57]]);
            },
        },
    ],
    [
        {
            // Star Biscuit
            knots: [[50, 2, 1], [62, 36, 1], [98, 38, 1], [70, 60, 1], [80, 95, 1], [50, 75, 1], [20, 95, 1], [30, 60, 1], [2, 38, 1], [38, 36, 1]],
            crust: "#b98646",
            edge: "#d3a35f",
            top: "#5f93ad",
            finish: (context) => {
                sprinkles(context, 33, 130, ["#f3ead8", "#e3b04b", "#d9657a"]);
                for (const [x, y] of [[50, 22], [78, 45], [67, 79], [33, 79], [22, 45], [50, 53]]) {
                    disc(context, terrain.shadow, x + 0.6, y + 1, 4);
                    disc(context, cream, x, y, 4);
                }
            },
        },
        {
            // Gingerbread Man
            knots: [[50, 2], [64, 8], [67, 21], [60, 32, 1], [82, 32], [94, 40], [84, 50], [66, 49, 1], [66, 64], [81, 84], [74, 97], [60, 92], [50, 74, 1], [40, 92], [26, 97], [19, 84], [34, 64], [34, 49, 1], [16, 50], [6, 40], [18, 32], [40, 32, 1], [33, 21], [36, 8]],
            crust: "#7f4a29",
            edge: "#935a33",
            top: "#b0713f",
            finish: (context) => {
                for (const x of [17, 83]) line(context, cream, 2, [[x - 1.6, 33], [x + 1.6, 37], [x - 1.6, 41], [x + 1.6, 45], [x - 1.6, 49]]);
                for (const side of [-1, 1]) line(context, cream, 2, [[50 + side * 15, 80], [50 + side * 19, 86], [50 + side * 23, 81], [50 + side * 27, 85], [50 + side * 31, 80]]);
                for (const side of [-1, 1]) disc(context, cream, 50 + side * 7, 14, 2.4);
                line(context, cream, 2, [[42, 20], [50, 27], [58, 20]]);
                for (const [y, paint] of [[40, "#c23a4e"], [51, "#5c8a44"], [62, "#c23a4e"]] as const) {
                    disc(context, terrain.shadow, 50.6, y + 1, 3.4);
                    disc(context, paint, 50, y, 3.4);
                }
            },
        },
    ],
    [
        {
            // Saint Nicholas' Boot
            knots: [[22, 4, 1], [62, 4, 1], [59, 48], [68, 60], [88, 66], [97, 82], [88, 95], [26, 95], [19, 84], [26, 58]],
            crust: "#7c2a2b",
            edge: "#98383a",
            top: "#b84a46",
            finish: (context) => {
                for (const [x, y, size] of [[24, 92, 17], [95, 88, 18]]) disc(context, "#e0b35a", x, y, size);
                for (let puff = 0; puff < 8; puff++) disc(context, cream, 19 + puff * 6.6, 16 + (puff % 2) * 1.6, 5.6);
                block(context, cream, 10, 0, 60, 16, 0);
                for (const [x, y, tilt] of [[36, 36, 0.5], [47, 36, -0.5]]) disc(context, "#4d7f43", x, y, 6.6, 3.4, tilt);
                for (const [x, y] of [[40, 40], [44.5, 40.6], [42, 36.6]]) disc(context, "#d9455a", x, y, 2.4);
                for (let stitch = 0; stitch < 11; stitch++) disc(context, cream, 30 + stitch * 4.8, 84 - (stitch > 5 ? (stitch - 5) * 0.6 : 0), 1.2);
            },
        },
        {
            // Gingerbread House
            knots: [[4, 50, 1], [24, 30, 1], [24, 10, 1], [36, 10, 1], [36, 18, 1], [50, 4, 1], [96, 50, 1], [84, 50, 1], [84, 96, 1], [16, 96, 1], [16, 50, 1]],
            crust: "#7f4a29",
            edge: "#935a33",
            top: "#b0713f",
            finish: (context) => {
                shape(context, cream, [[0, 54], [24, 30], [24, 6], [38, 6], [38, 16], [50, 2], [100, 52], [88, 52], [50, 18], [12, 54]]);
                for (const [x, long] of [[19, 7], [27, 4], [35, 8], [43, 3], [57, 5], [65, 8], [73, 4], [81, 7]]) disc(context, cream, x, 18 + Math.abs(x - 50) * 0.94 + long * 0.6, 3, long);
                block(context, "#6b3c20", 43, 68, 16, 30, 8);
                disc(context, "#e3b04b", 55, 83, 1.5);
                for (const x of [24, 66]) {
                    block(context, cream, x - 1.6, 58.4, 14.2, 14.2, 2);
                    block(context, "#e3a83f", x, 60, 11, 11, 1);
                    line(context, cream, 1.6, [[x + 5.5, 60], [x + 5.5, 71]]);
                    line(context, cream, 1.6, [[x, 65.5], [x + 11, 65.5]]);
                }
                for (const [x, y, paint] of [[50, 34, "#d9657a"], [38, 46, "#5c9bc4"], [62, 46, "#e3b04b"], [27, 84, "#7fb069"], [76, 84, "#e3b04b"], [33, 90, "#d9657a"], [70, 90, "#5c9bc4"]] as const) disc(context, paint, x, y, 3);
            },
        },
    ],
    [
        {
            // Guitar Cake
            knots: [[43, 2, 1], [58, 2, 1], [57, 17, 1], [54, 18, 1], [54, 45, 1], [67, 44], [72, 55], [66, 65], [79, 78], [71, 95], [49, 98], [27, 95], [19, 78], [32, 65], [26, 55], [31, 44], [44, 45, 1], [44, 18, 1], [41, 17, 1]],
            crust: "#6b3b1f",
            edge: "#955427",
            top: "#cd8443",
            finish: (context) => {
                for (const size of [1, 0.78, 0.56]) disc(context, alpha("#e6ac66", 0.4), 49, 74, 24 * size, 20 * size);
                disc(context, "#eccb93", 49, 64, 9.4);
                disc(context, "#34200f", 49, 64, 7.4);
                block(context, "#3f2615", 43.6, 0, 11, 56, 0);
                block(context, "#3f2615", 38, 0, 24, 17.6, 2);
                block(context, "#3f2615", 38, 80, 22, 5, 1.5);
                for (const fret of [22, 27, 32, 37, 42, 47]) block(context, "#b8a06c", 43.6, fret, 11, 0.9, 0);
                for (const string of [45.8, 48, 50.2, 52.4]) line(context, alpha(cream, 0.85), 0.7, [[string, 5], [string, 82]]);
                for (const [x, y] of [[42.6, 6], [42.6, 12], [56.4, 6], [56.4, 12]]) disc(context, cream, x, y, 1.6);
            },
        },
        {
            // Cinnamon Snail
            knots: [[98, 92, 1], [60, 95], [18, 95], [6, 84], [9, 66], [3, 51], [8, 38], [20, 38], [26, 50], [26, 62, 1], [28, 38], [44, 18], [66, 14], [86, 28], [93, 50], [87, 72, 1]],
            crust: "#8b5a2b",
            edge: "#b07a41",
            top: "#e4bf86",
            finish: (context) => {
                disc(context, terrain.shadow, 61, 50, 35);
                disc(context, "#cf9552", 60, 48, 34);
                const spiral: Spot[] = Array.from({ length: 46 }, (value, step) => [60 + Math.cos(step * 0.42) * (3 + step * 0.64), 48 + Math.sin(step * 0.42) * (3 + step * 0.64)]);
                line(context, "#7d4a22", 4.6, spiral);
                line(context, alpha(cream, 0.9), 2.6, [[34, 34], [46, 60], [52, 22], [62, 66], [68, 20], [78, 62], [86, 36]]);
                disc(context, "#2c2420", 12, 48, 2.3);
                disc(context, alpha("#ffffff", 0.8), 11.3, 47.2, 0.8);
                disc(context, alpha("#d9657a", 0.5), 17, 56, 3, 2.2);
                line(context, "#8b5a2b", 1.6, [[6, 56], [9, 60], [13, 59]]);
            },
        },
    ],
];

// Eight Rounds, Two Pairs Come Back With Their Other Treat
export const treats = [0, 1, 2, 2, 3, 4, 4, 5].map((pair) => pairs[pair]);
export const rounds = treats.length;

// Smooth Through Its Knots, Straight Into Sharp Ones, Closed
const smooth = (knots: readonly Knot[]): Point[] =>
    knots.flatMap((knot, index) => {
        const at = (step: number) => knots[(index + step + knots.length) % knots.length];
        const next = at(1);
        const [before, after] = [knot[2] ? knot : at(-1), next[2] ? next : at(2)];
        const steps = 12;
        // Catmull-Rom Between Two Knots
        return Array.from({ length: steps }, (value, step) => {
            const share = step / steps;
            const along = (side: 0 | 1) => 0.5 * (2 * knot[side] + (next[side] - before[side]) * share + (2 * before[side] - 5 * knot[side] + 4 * next[side] - after[side]) * share ** 2 + (3 * knot[side] - before[side] - 3 * next[side] + after[side]) * share ** 3);
            return { x: along(0), y: along(1) };
        });
    });

// Each Outline Once, Its Middle And Its Size
const shapes = treats.map((pair) =>
    pair.map((treat) => {
        const outline = smooth(treat.knots);
        const [across, down] = [outline.map((spot) => spot.x), outline.map((spot) => spot.y)];
        const heart = { x: (Math.min(...across) + Math.max(...across)) / 2, y: (Math.min(...down) + Math.max(...down)) / 2 };
        return { outline, heart, scale: reach / Math.max(...outline.map((spot) => Math.hypot(spot.x - heart.x, spot.y - heart.y))) };
    }),
);

// A Treat's Edge On The Board, Drawn And Judged
export const outlineOf = ({ round, treat, turn, mirrored }: Pick<Cake, "round" | "treat" | "turn" | "mirrored">): Point[] => {
    const { outline, heart, scale } = shapes[round - 1][treat];
    const angle = (turn * Math.PI) / 180;
    return outline.map((spot) => {
        const [across, down] = [(spot.x - heart.x) * scale * (mirrored ? -1 : 1), (spot.y - heart.y) * scale];
        return { x: middle.x + across * Math.cos(angle) - down * Math.sin(angle), y: middle.y + across * Math.sin(angle) + down * Math.cos(angle) };
    });
};

// A Shape's Area And Where It Balances
const measure = (corners: readonly Point[]) => {
    let [area, x, y] = [0, 0, 0];
    for (const [index, corner] of corners.entries()) {
        const next = corners[(index + 1) % corners.length];
        const part = (corner.x * next.y - next.x * corner.y) / 2;
        area += part;
        x += ((corner.x + next.x) / 3) * part;
        y += ((corner.y + next.y) / 3) * part;
    }
    return { area: Math.abs(area), x: x / area, y: y / area };
};

// What Lies Clockwise Of A Line Through The Pin
export const sideOf = (outline: readonly Point[], pin: Point, angle: number): Point[] => {
    const across = (spot: Point) => (spot.y - pin.y) * Math.cos(angle) - (spot.x - pin.x) * Math.sin(angle);
    return outline.flatMap((corner, index) => {
        const next = outline[(index + 1) % outline.length];
        const [here, there] = [across(corner), across(next)];
        const kept = here >= 0 ? [corner] : [];
        if (here >= 0 === there >= 0) return kept;
        const share = here / (here - there);
        return [...kept, { x: corner.x + (next.x - corner.x) * share, y: corner.y + (next.y - corner.y) * share }];
    });
};

export const shareOf = (outline: readonly Point[], pin: Point, angle: number): number => measure(sideOf(outline, pin, angle)).area / measure(outline).area;

const isInside = (outline: readonly Point[], spot: Point) =>
    outline.reduce((inside, corner, index) => {
        const next = outline[(index + 1) % outline.length];
        return corner.y > spot.y !== next.y > spot.y && spot.x < corner.x + ((next.x - corner.x) * (spot.y - corner.y)) / (next.y - corner.y) ? !inside : inside;
    }, false);

// From The Most One Side Gets To The Least
export const swingOf = (outline: readonly Point[], pin: Point): number => {
    const shares = Array.from({ length: 36 }, (value, step) => shareOf(outline, pin, (step * Math.PI) / 36));
    return 2 * Math.max(...shares.map((share) => Math.abs(share - 0.5)));
};

// The Way That Halves It, Every Half Turn Holds One
export const halvingOf = (outline: readonly Point[], pin: Point): number => {
    let [low, high] = [0, Math.PI];
    const rises = shareOf(outline, pin, 0) < 0.5;
    for (let step = 0; step < 24; step++) {
        const angle = (low + high) / 2;
        if (shareOf(outline, pin, angle) < 0.5 === rises) low = angle;
        else high = angle;
    }
    return low;
};

// Well Inside And Off The Middle, So The Way Matters
export const pinOf = (random: Random, outline: readonly Point[]): Point => {
    let best = { ...middle, swing: 0 };
    for (let attempt = 0; attempt < 400 && best.swing < swingLeast; attempt++) {
        const spot = { x: Math.round(middle.x + between(random, -reach, reach)), y: Math.round(middle.y + between(random, -reach, reach)) };
        if (!isInside(outline, spot) || outline.some((corner) => Math.hypot(corner.x - spot.x, corner.y - spot.y) < pinClear)) continue;
        const swing = swingOf(outline, spot);
        if (swing <= best.swing || swing > swingMost) continue;
        // A Hand's Slip Off The Best Way Has To Cost
        if (swing < swingLeast || Math.abs(shareOf(outline, spot, halvingOf(outline, spot) + slip) - 0.5) >= slipCosts) best = { ...spot, swing };
    }
    return { x: best.x, y: best.y };
};

export const missOf = ({ share }: Cut): number => Math.abs(share - 500);
const percentText = (thousandths: number) => `${(thousandths / 10).toFixed(1)}%`;
const missesOf = (cuts: Cuts): BySlot => Object.fromEntries(Object.entries(cuts).map(([slot, cut]) => [slot, missOf(cut)]));

// Made 150 Ms Before The Treat Shows
const startRound = (game: FairShareGame, effects: Effect[]) => {
    game.round += 1;
    const lies = { round: game.round, treat: freshOf(game.random, treats, game.round, game.cake?.treat), turn: Math.floor(game.random() * 360), mirrored: game.random() < 0.5 };
    game.cake = { ...lies, pin: pinOf(game.random, outlineOf(lies)), at: game.nextAt, until: game.nextAt + cutFor };
    game.cuts = {};
    game.endedAt = null;
    effects.push({ kind: "sound", name: "ready", at: game.nextAt }, { kind: "note", text: `Started Round ${game.round}` });
};

// The Three Closest Score, An Equal Miss Sharing
const settle = (game: FairShareGame, now: number, effects: Effect[]) => {
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    // Whoever Left Takes Their Cut Along
    game.cuts = Object.fromEntries(Object.entries(game.cuts).filter(([slot]) => game.slots.includes(Number(slot))));
    const misses = missesOf(game.cuts);
    for (const slot of Object.keys(misses).map(Number)) {
        game.points[slot] = (game.points[slot] ?? 0) + pointsOf(misses, slot);
        game.best[slot] = Math.min(game.best[slot] ?? Infinity, misses[slot]);
    }
    if (Object.keys(misses).length) effects.push({ kind: "sound", name: "dash", at: game.endedAt + openAfter });
    effects.push({ kind: "note", text: `Settled Round ${game.round}, ${Object.keys(misses).length ? `Closest ${percentText(Math.min(...Object.values(misses)))} Off` : "Nobody Cut"}` });
};

// The Way From Pin To Spot, Null Too Near
const angleTo = (pin: Point, spot: Point) => (Math.hypot(spot.x - pin.x, spot.y - pin.y) < aimLeast ? null : Math.round(Math.atan2(spot.y - pin.y, spot.x - pin.x) * 1000) / 1000);

// The Reveal: Every Cut First, Then The Best One Opens
const openAfter = 1000;
const openFor = 450;

const trace = (context: Paint, corners: readonly Point[]) => {
    context.beginPath();
    for (const [index, { x, y }] of corners.entries()) context[index ? "lineTo" : "moveTo"](x, y);
    context.closePath();
};

// Everything On A Treat Is Cut Off At Its Edge
const paintTreat = (context: Paint, { round, treat, turn, mirrored }: Cake, outline: readonly Point[]) => {
    const { crust, edge, top, piped, finish } = treats[round - 1][treat];
    const { heart, scale, outline: plain } = shapes[round - 1][treat];
    context.save();
    trace(context, outline);
    context.clip();
    context.save();
    context.translate(middle.x, middle.y);
    context.rotate((turn * Math.PI) / 180);
    context.scale(mirrored ? -scale : scale, scale);
    context.translate(-heart.x, -heart.y);
    context.fillStyle = top;
    context.fillRect(-20, -20, 140, 140);
    finish(context);
    // The Crust Last, Round The Whole Rim
    trace(context, plain);
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const [colour, wide, apart] of [[piped, 9.4, 7.6], [edge, 7], [crust, 4]] as const) {
        if (!colour) continue;
        context.setLineDash(apart ? [0, apart] : []);
        context.lineWidth = wide;
        context.strokeStyle = colour;
        context.stroke();
    }
    context.restore();
    // Lamplight From The Upper Left, However It Lies
    const light = context.createLinearGradient(middle.x - reach, middle.y - reach, middle.x + reach, middle.y + reach);
    for (const [share, tone] of [[0, alpha("#fff2d6", 0.3)], [0.45, alpha("#fff2d6", 0)], [0.6, alpha("#1c0f08", 0)], [1, alpha("#1c0f08", 0.34)]] as const) light.addColorStop(share, tone);
    context.fillStyle = light;
    context.fillRect(middle.x - reach, middle.y - reach, reach * 2, reach * 2);
    context.restore();
};

// Where A Cut Meets The Ring Round The Treat
const ring = reach + 18;
const endsOf = (pin: Point, angle: number): [Spot, Spot] => {
    const [x, y] = [pin.x - middle.x, pin.y - middle.y];
    const along = x * Math.cos(angle) + y * Math.sin(angle);
    const half = Math.sqrt(along ** 2 - x ** 2 - y ** 2 + ring ** 2);
    const at = (far: number): Spot => [pin.x + Math.cos(angle) * far, pin.y + Math.sin(angle) * far];
    return [at(-half - along), at(half - along)];
};

const drawCut = (context: Paint, pin: Point, angle: number, colour: string, wide: number, dashes: number[] = []) => {
    context.setLineDash(dashes);
    line(context, alpha(colours.chrome, 0.55), wide + 4, endsOf(pin, angle));
    line(context, colour, wide, endsOf(pin, angle));
    context.setLineDash([]);
};

const drawPin = (context: Paint, { x, y }: Point) => {
    disc(context, terrain.shadow, x + 4, y + 7, 14, 13);
    disc(context, colours.chrome, x, y, 14);
    disc(context, colours.text, x, y, 12);
    disc(context, colours.danger, x, y, 9);
    disc(context, alpha("#ffffff", 0.7), x - 3, y - 3.5, 2.6);
};

// The Table's Own Tones, A Warm Kitchen At Night
const wood = { plank: "#7a5c3e", pale: "#8a6a49", seam: "#4b3524" };
const steel = { dark: "#3a424b", body: "#5d6873", lit: "#93a0ac" };
const sheet = { paper: "#b7a684", fold: "#c6b797", under: "#958564" };

const rollingPin = (context: Paint, x: number, y: number, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, terrain.shadow, -210, -18, 440, 74, 34);
    for (const side of [-1, 1]) {
        block(context, "#8c5a35", side > 0 ? 158 : -216, -13, 58, 26, 13);
        disc(context, "#a36f45", side * 214, 0, 12, 14);
    }
    block(context, "#b98a59", -164, -33, 328, 66, 14);
    block(context, "#cfa473", -160, -27, 320, 18, 9);
    block(context, "#97693f", -160, 14, 320, 14, 7);
    for (const along of [-120, -40, 60, 110]) line(context, alpha("#8c5a35", 0.35), 2, [[along, -20], [along + 46, -16], [along + 90, -21]]);
    context.restore();
};

const egg = (context: Paint, x: number, y: number, colour: string, turn: number) => {
    disc(context, terrain.shadow, x + 5, y + 8, 25, 29, turn);
    disc(context, colour, x, y, 23, 29, turn);
    disc(context, alpha("#ffffff", 0.35), x - 6, y - 9, 9, 11, turn);
};

const whisk = (context: Paint, x: number, y: number, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, terrain.shadow, -200, -8, 180, 32, 12);
    block(context, steel.dark, -206, -14, 170, 28, 13);
    block(context, steel.body, -200, -10, 150, 8, 4);
    for (const bulge of [64, 42, 18, -18, -42, -64]) line(context, bulge > 0 ? steel.lit : steel.body, 4, [[-36, bulge * 0.12], [60, bulge * 1.7], [166, bulge * 1.2], [172, 0]]);
    context.restore();
};

// Jam Seen From Over The Jar
const jam = (context: Paint, x: number, y: number) => {
    disc(context, terrain.shadow, x + 10, y + 14, 78, 74);
    disc(context, "#7f97a0", x, y, 74, 70);
    disc(context, "#a9bcc2", x - 2, y - 3, 69, 65);
    disc(context, "#6d1a2b", x, y, 58, 54);
    disc(context, "#8c2740", x - 5, y - 5, 48, 43);
    for (const [alongX, alongY, size] of [[-22, 10, 8], [14, -16, 10], [22, 16, 7], [-8, -24, 6]]) disc(context, "#a93650", x + alongX, y + alongY, size, size * 0.8);
    disc(context, alpha("#ffffff", 0.4), x - 24, y - 22, 17, 6, -0.7);
    // A Spoon Stuck In It
    line(context, terrain.shadow, 13, [[x + 16, y + 16], [x + 106, y + 74]]);
    line(context, steel.lit, 11, [[x + 10, y + 6], [x + 104, y + 64]]);
    line(context, "#c5d0d8", 3, [[x + 14, y + 5], [x + 100, y + 58]]);
};

// A Bowl Of Dough Under A Dusting Of Flour
const bowl = (context: Paint, x: number, y: number) => {
    disc(context, terrain.shadow, x + 14, y + 20, 128, 122);
    disc(context, "#4c6474", x, y, 122, 116);
    disc(context, "#6d8899", x - 2, y - 4, 115, 109);
    disc(context, "#35495a", x, y, 103, 97);
    pool(context, "#cdb68b", [[x - 84, y - 8], [x - 56, y - 66], [x + 12, y - 78], [x + 74, y - 40], [x + 82, y + 26], [x + 30, y + 74], [x - 44, y + 66]]);
    pool(context, "#dfcba3", [[x - 66, y - 18], [x - 36, y - 58], [x + 18, y - 62], [x + 46, y - 26], [x + 12, y + 8], [x - 40, y + 14]]);
    for (const [fromX, fromY, toX, toY] of [[-30, 34, 26, 44], [22, 12, 58, 2]]) line(context, "#b39a6d", 4, [[x + fromX, y + fromY], [x + (fromX + toX) / 2, y + (fromY + toY) / 2 + 9], [x + toX, y + toY]]);
};

// The Baker's Table From Above, Its Middle Left Free
const paintTable = (context: Paint) => {
    const random = seeded(64);
    context.fillStyle = wood.plank;
    context.fillRect(0, 0, boardWidth, boardHeight);
    const wide = 160;
    for (let plank = 0; plank < boardWidth / wide; plank++) {
        const left = plank * wide;
        block(context, alpha(plank % 2 ? wood.pale : wood.seam, between(random, 0.15, 0.5)), left, 0, wide, boardHeight, 0);
        for (let grain = 0; grain < 12; grain++) {
            const [x, y, long] = [left + between(random, 10, wide - 10), random() * boardHeight, between(random, 160, 620)];
            line(context, alpha(random() < 0.6 ? wood.seam : "#a58460", between(random, 0.12, 0.3)), between(random, 1.2, 3.4), [[x, y - long / 2], [x + between(random, -7, 7), y - long / 6], [x + between(random, -7, 7), y + long / 6], [x, y + long / 2]]);
        }
        block(context, alpha(wood.seam, 0.8), left - 2, 0, 4, boardHeight, 0);
        block(context, alpha(wood.seam, 0.6), left, (plank * 617) % 1000, wide, 3, 0);
    }
    // Flour Swept Over The Wood
    for (let cloud = 0; cloud < 130; cloud++) {
        const [turn, far] = [random() * Math.PI * 2, 330 + random() ** 2 * 620];
        disc(context, alpha("#efe4cf", between(random, 0.02, 0.07)), middle.x + Math.cos(turn) * far * 1.25, middle.y + 60 + Math.sin(turn) * far * 0.72, between(random, 30, 130), between(random, 16, 60), turn + 1.4);
    }
    for (let speck = 0; speck < 420; speck++) disc(context, alpha("#f4ead8", between(random, 0.15, 0.5)), random() * boardWidth, random() * boardHeight, between(random, 0.8, 2.6));
    // A Checked Cloth Under The Bowl
    context.save();
    context.translate(170, 890);
    context.rotate(-0.16);
    block(context, terrain.shadow, -260, -146, 520, 420, 8);
    block(context, "#c9bfa9", -268, -156, 520, 420, 6);
    for (let stripe = 0; stripe < 13; stripe++) {
        block(context, alpha("#5b7f8f", 0.5), -268 + stripe * 40, -156, 20, 420, 0);
        block(context, alpha("#5b7f8f", 0.5), -268, -156 + stripe * 40, 520, 20, 0);
    }
    context.restore();
    bowl(context, 196, 846);
    rollingPin(context, 330, 480, -1.02);
    // Eggs In Their Box, One Cracked Beside It
    context.save();
    context.translate(206, 210);
    context.rotate(0.1);
    block(context, terrain.shadow, -146, -92, 310, 214, 16);
    block(context, "#66707a", -152, -100, 304, 206, 16);
    for (let place = 0; place < 6; place++) {
        const [x, y] = [-96 + (place % 3) * 96, -48 + Math.floor(place / 3) * 98];
        disc(context, "#4a545f", x, y, 40, 42);
        if (place !== 4) egg(context, x, y, place % 2 ? "#d3b08c" : "#e6dac4", place * 0.7 - 1);
    }
    context.restore();
    for (const [x, y, turn] of [[456, 250, 0.6], [500, 224, -0.4]]) {
        disc(context, terrain.shadow, x + 4, y + 6, 21, 17, turn);
        disc(context, "#e6dac4", x, y, 21, 17, turn);
        disc(context, "#bda98a", x + 2, y + 2, 15, 11, turn);
    }
    jam(context, 1560, 214);
    whisk(context, 1610, 560, 1.18);
    // Biscuit Cutters And A Few Berries
    context.strokeStyle = steel.lit;
    context.lineWidth = 6;
    context.beginPath();
    for (let corner = 0; corner <= 10; corner++) context.lineTo(1500 + Math.cos(corner * 0.628 - 1.2) * (corner % 2 ? 25 : 56), 880 + Math.sin(corner * 0.628 - 1.2) * (corner % 2 ? 25 : 56));
    context.stroke();
    context.beginPath();
    context.arc(1636, 930, 44, 0, Math.PI * 2);
    context.stroke();
    for (const [x, y] of [[1440, 370], [1468, 396], [1432, 402], [470, 760], [452, 730]]) {
        disc(context, terrain.shadow, x + 3, y + 5, 13);
        disc(context, "#454f7d", x, y, 13);
        disc(context, "#6a76a8", x - 3, y - 4, 5);
    }
    // The Oven's Front Down The Right Edge
    block(context, terrain.shadow, 1780, -20, 160, 1120, 0);
    block(context, steel.dark, 1796, -20, 140, 1120, 0);
    block(context, steel.body, 1796, -20, 8, 1120, 0);
    block(context, colours.chrome, 1826, 260, 110, 520, 18);
    block(context, steel.lit, 1812, 300, 9, 440, 4);
    for (const y of [150, 210, 850, 910]) {
        disc(context, colours.chrome, 1862, y, 23);
        disc(context, steel.body, 1860, y - 2, 18);
        line(context, steel.lit, 4, [[1860, y - 2], [1870, y - 14]]);
    }
    nightfall(context, 0.12, 0.34);
    // The Lamp Hangs Right Over The Treat
    for (const size of [760, 520]) drawGlow(context, middle.x, middle.y, size, "#f2c88c");
    vignette(context, 0.5);
};

// Paper Under The Treat, Creased And Crumbed
const paintPaper = (context: Paint) => {
    const random = seeded(12);
    const [left, top, wide, high] = [middle.x - 356, middle.y - 296, 712, 592];
    const rim = (grow: number): Spot[] =>
        Array.from({ length: 44 }, (value, step) => {
            const along = step < 12 ? [step / 12, 0] : step < 22 ? [1, (step - 12) / 10] : step < 34 ? [1 - (step - 22) / 12, 1] : [0, 1 - (step - 34) / 10];
            return [left - grow + along[0] * (wide + grow * 2) + Math.sin(step * 2.1) * 4, top - grow + along[1] * (high + grow * 2) + Math.cos(step * 1.7) * 4];
        });
    context.save();
    context.translate(middle.x, middle.y);
    context.rotate(0.035);
    context.translate(-middle.x, -middle.y);
    shape(context, terrain.shadow, rim(8).map(([x, y]) => [x + 8, y + 13]));
    shape(context, sheet.under, rim(3));
    shape(context, sheet.paper, rim(0));
    for (const [fromX, fromY, toX, toY] of [[0.02, 0.3, 0.98, 0.26], [0.34, 0.01, 0.31, 0.99], [0.7, 0.02, 0.73, 0.98]]) {
        line(context, alpha(sheet.fold, 0.8), 5, [[left + wide * fromX, top + high * fromY], [left + wide * toX, top + high * toY]]);
        line(context, alpha(sheet.under, 0.7), 2.5, [[left + wide * fromX + 3, top + high * fromY + 4], [left + wide * toX + 3, top + high * toY + 4]]);
    }
    for (let stain = 0; stain < 7; stain++) disc(context, alpha(sheet.under, 0.3), left + between(random, 60, wide - 60), top + between(random, 60, high - 60), between(random, 20, 60), between(random, 16, 44));
    for (let crumb = 0; crumb < 60; crumb++) disc(context, alpha("#8a6238", 0.8), left + between(random, 20, wide - 20), top + between(random, 20, high - 20), between(random, 1.4, 4), between(random, 1.2, 3));
    // Darker Toward Its Rim, The Light On The Treat
    trace(context, rim(3).map(([x, y]) => ({ x, y })));
    context.clip();
    const dim = context.createRadialGradient(middle.x, middle.y, reach * 0.8, middle.x, middle.y, reach * 1.7);
    dim.addColorStop(0, alpha(colours.chrome, 0.08));
    dim.addColorStop(1, alpha(colours.chrome, 0.5));
    context.fillStyle = dim;
    context.fillRect(left - 20, top - 20, wide + 40, high + 40);
    context.restore();
};

// The Oven Glows, Motes Of Flour Drift Through The Light
const drawLife = (context: Paint, now: number) => {
    const flicker = 0.86 + 0.08 * Math.sin(now / 130) + 0.06 * Math.sin(now / 57);
    drawGlow(context, 1890, 520, 470 * flicker, terrain.lava);
    block(context, alpha(terrain.lava, 0.5 * flicker), 1836, 272, 100, 496, 12);
    block(context, alpha(colours.warning, 0.45 * flicker), 1850, 400, 90, 340, 12);
    for (const y of [400, 520, 640]) block(context, alpha(colours.chrome, alphas.soft), 1836, y, 100, 5, 0);
    // Steam Curls Out Of The Oven
    for (let puff = 0; puff < 5; puff++) {
        const rise = (now / 5200 + puff / 5) % 1;
        context.globalAlpha = 0.75 * Math.sin(rise * Math.PI);
        drawGlow(context, 1812 - rise * 150 + Math.sin(rise * 7 + puff) * 16, 330 - rise * 190, 46 + rise * 70, "#ffffff");
    }
    context.globalAlpha = 1;
    for (let mote = 0; mote < 14; mote++) {
        const [turn, far] = [now / (5200 + mote * 310) + mote * 2.4, 300 + (mote % 5) * 46];
        disc(context, alpha("#fff2d6", 0.14 + 0.12 * Math.sin(now / 900 + mote)), middle.x + Math.cos(turn) * far * 1.2, middle.y + Math.sin(turn * 1.3) * far * 0.8, 2.2);
    }
};

// The Knife, Its Tip Where It Cuts
const drawKnife = (context: Paint, x: number, y: number, angle: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    block(context, terrain.shadow, -336, 4, 320, 30, 12);
    shape(context, steel.lit, [[0, 4], [-28, -9], [-206, -15], [-206, 12], [-60, 12]]);
    shape(context, "#c5d0d8", [[0, 4], [-206, 3], [-206, 12], [-60, 12]]);
    block(context, steel.dark, -220, -16, 18, 30, 4);
    block(context, "#5b3a24", -334, -15, 118, 28, 12);
    for (const rivet of [-306, -276, -246]) disc(context, "#b8a06c", rivet, -1, 4);
    context.restore();
};

// Markers Round The Ring, Pushed Apart Where Cuts Run Close
const markersOf = (pin: Point, cuts: Cuts) => {
    const apart = (markers.small * 2 + 8) / (ring + 34);
    const ends = Object.entries(cuts).map(([slot, { angle }]) => {
        const [, from] = endsOf(pin, angle);
        return { slot: Number(slot), from, turn: Math.atan2(from[1] - middle.y, from[0] - middle.x) };
    });
    ends.sort((first, second) => first.turn - second.turn);
    for (let pass = 0; pass < 60 && ends.length > 1; pass++)
        for (const [place, end] of ends.entries()) {
            const next = ends[(place + 1) % ends.length];
            const short = apart - (next.turn - end.turn + (place === ends.length - 1 ? Math.PI * 2 : 0));
            if (short <= 0) continue;
            end.turn -= short / 2;
            next.turn += short / 2;
        }
    return ends.map(({ slot, from, turn }) => ({ slot, from, x: middle.x + Math.cos(turn) * (ring + 34), y: middle.y + Math.sin(turn) * (ring + 34) }));
};

// The Whole Treat, Painted Once A Round
const drawTreat = (context: Paint, cake: Cake) =>
    drawLayer(context, "fairShareTreat", String(cake.at), (layer) => {
        const outline = outlineOf(cake);
        drawShadowOf(layer, depths.panel, () => trace(layer, outline));
        paintTreat(layer, cake, outline);
    });

// Every Cut On The Whole Treat, The Best Opens It
const drawReveal = (context: Paint, cake: Cake, cuts: Cuts, age: number) => {
    const base = context.globalAlpha;
    const outline = outlineOf(cake);
    const order = Object.keys(cuts).map(Number).sort((first, second) => missOf(cuts[first]) - missOf(cuts[second]));
    const opened = order.length ? ease((age - openAfter) / openFor) : 0;
    const best = cuts[order[0]];
    if (!opened) drawTreat(context, cake);
    else
        for (const [side, share] of [[best.angle, best.share], [best.angle + Math.PI, 1000 - best.share]]) {
            const half = sideOf(outline, cake.pin, side);
            const [alongX, alongY] = [-Math.sin(side) * 34 * opened, Math.cos(side) * 34 * opened];
            context.save();
            context.translate(alongX, alongY);
            drawShadowOf(context, depths.panel, () => trace(context, half));
            trace(context, half);
            context.clip();
            paintTreat(context, cake, outline);
            // Crumb And A Layer Of Jam Where The Knife Went
            line(context, "#e8cf9f", 18, endsOf(cake.pin, side));
            line(context, "#a93650", 6, endsOf(cake.pin, side));
            context.restore();
            const heart = measure(half);
            const width = textWidth(context, percentText(share), sizes.heading, 700) + gap * 2;
            context.globalAlpha = base * opened;
            drawBoxes(context, [{ x: heart.x + alongX - width / 2, y: heart.y + alongY - 30, width, height: 60, radius: radii.pill }]);
            drawText(context, percentText(share), heart.x + alongX, heart.y + alongY + 2, { size: sizes.heading, weight: 700, align: "center" });
            context.globalAlpha = base;
        }
    for (const { slot, from, x, y } of markersOf(cake.pin, cuts)) {
        const place = order.indexOf(slot);
        const shown = ease((age - 60 * (order.length - 1 - place)) / fadeFor);
        context.globalAlpha = base * shown * (1 - opened);
        if (opened < 1) drawCut(context, cake.pin, cuts[slot].angle, lookOf(slot).colour, place ? strokes.thin : strokes.bold);
        context.globalAlpha = base * shown;
        line(context, alpha(lookOf(slot).colour, alphas.soft), strokes.thin, [from, [x, y]]);
        drawMarkers(context, [{ slot, x, y, size: markers.small }]);
    }
    context.globalAlpha = base * (1 - opened);
    drawPin(context, cake.pin);
    context.globalAlpha = base;
    // The Knife Runs Along The Best Cut
    const cutting = (age - openAfter + 330) / 330;
    if (!order.length || cutting <= 0 || cutting >= 1.8) return;
    const [[fromX, fromY], [toX, toY]] = endsOf(cake.pin, best.angle);
    const along = 1.2 * ease(cutting) - 0.1;
    context.globalAlpha = base * Math.min(1, cutting * 4, (1.8 - cutting) * 2);
    drawKnife(context, fromX + (toX - fromX) * along, fromY + (toY - fromY) * along, best.angle);
    context.globalAlpha = base;
};

// Your Own Click Shows At Once, Until The Host Answers
const unansweredFor = 600;
let own: { key: string; clickedAt?: number; angle: number | null } = { key: "", angle: null };
const cutBy = (cake: Cake, page: DrawPage, spot: Point): number | null => {
    if (typeof page.secret === "number") return page.secret;
    const key = `${page.you} ${cake.at}`;
    if (own.key !== key) own = { key, angle: null };
    const clickedAt = page.clickedAt;
    // The Host Took None, So Your Click Is Free Again
    if (own.clickedAt !== undefined && page.now - own.clickedAt >= unansweredFor) own.angle = null;
    if (clickedAt !== undefined && clickedAt !== own.clickedAt && clickedAt >= cake.at && clickedAt < cake.until) own = { key, clickedAt, angle: own.angle ?? angleTo(cake.pin, spot) };
    return own.angle;
};

export default {
    id: "fairShare",
    title: "Fair Share",
    rule: "One click cuts through the pin, make both halves equal",
    blurb: "One cut, two equal halves",
    track: "think",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        round: 0,
        cake: null,
        cuts: {},
        endedAt: null,
        nextAt: Math.round(goAt) + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        best: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const cake = game.cake;
        if (!cake || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        // Everyone Present Has Cut, Or 7 S Plus The Wait
        const everyone = now >= cake.at && game.slots.every((slot) => game.away?.has(slot) || game.cuts[slot]);
        if (everyone || now >= cake.until + grace) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const cake = game.cake;
        if (!cake || !isClick(message) || game.endedAt !== null || game.cuts[slot] || !game.slots.includes(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        const angle = angleTo(cake.pin, message);
        if (angle === null || seen < cake.at || seen >= cake.until) return;
        game.cuts[slot] = { angle, share: Math.round(shareOf(outlineOf(cake), cake.pin, angle) * 1000) };
        effects.push({ kind: "sound", name: "hit", slot });
    },

    view: (game) => ({
        endsAt: game.endedAt === null && game.cake ? game.cake.until : game.nextAt,
        round: game.round,
        cake: game.cake,
        done: game.slots.filter((slot) => game.cuts[slot]),
        cuts: game.endedAt === null ? null : game.cuts,
        endedAt: game.endedAt,
        points: Object.fromEntries(game.slots.map((slot) => [slot, game.points[slot] ?? 0])),
    }),

    // Only Your Own Cut Before The Reveal
    secret: (game, slot): number | null => game.cuts[slot]?.angle ?? null,

    // Nobody Follows A Rival's Pointer
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Finds The Half By Eye, Now And Then Far Off
    bot: (view, { slot, now, luck }) => {
        const cake = view.cake;
        if (!cake || view.cuts || view.done.includes(slot) || now < cake.at + 1500 + 3500 * luck(`think ${cake.round}`)) return null;
        const off = luck(`far ${cake.round}`) < 0.12 ? 1.4 * (luck(`wild ${cake.round}`) - 0.5) : 0.27 * (luck(`one ${cake.round}`) + luck(`other ${cake.round}`) - 1);
        const angle = halvingOf(outlineOf(cake), cake.pin) + off;
        return { x: cake.pin.x + Math.cos(angle) * reach, y: cake.pin.y + Math.sin(angle) * reach, click: true };
    },

    draw: (context, view, page) => {
        const now = page.now;
        drawLayer(context, "fairShare", "table", (layer) => {
            paintTable(layer);
            paintPaper(layer);
        });
        drawLife(context, now);
        drawRound(context, Math.max(view.round, 1), rounds);
        const { cake, cuts, endedAt } = view;
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (cake && cuts && endedAt !== null) {
            context.globalAlpha = ease((endedAt + revealFor - lead - now) / fadeFor);
            drawReveal(context, cake, cuts, now - endedAt);
            const misses = missesOf(cuts);
            const order = Object.keys(view.points).map(Number).sort((first, second) => (misses[first] ?? Infinity) - (misses[second] ?? Infinity) || first - second);
            // Lower Than Usual, Clear Of The Treat
            context.save();
            context.translate(0, 856 - cardsTop);
            drawResultCards(
                context,
                order.map((slot, place) => {
                    const scored = slot in misses && pointsOf(misses, slot) > 0;
                    return { slot, value: slot in misses ? `${percentText(misses[slot])} Off` : "No Cut", colour: scored ? colours.good : slot in misses ? colours.text : colours.textFaint, scored, since: endedAt + 250 + place * 50 };
                }),
                page,
            );
            context.restore();
            context.globalAlpha = 1;
        } else if (cake && now >= cake.at) {
            const shown = ease((now - cake.at) / fadeFor);
            context.globalAlpha = shown;
            drawTreat(context, cake);
            if (you !== undefined && spot) {
                const cut = cutBy(cake, page, spot);
                const aim = now < cake.until ? angleTo(cake.pin, spot) : null;
                if (cut !== null) drawCut(context, cake.pin, cut, lookOf(you).colour, strokes.bold);
                else if (aim !== null) drawCut(context, cake.pin, aim, colours.text, strokes.thin, [16, 14]);
                const hint = cut === null ? "Click to Cut" : "Done";
                context.globalAlpha = shown * ease(shownFor("fairShareHint", hint, now) / fadeFor);
                drawText(context, hint, middle.x, 836, { size: sizes.body, weight: 700, colour: cut === null ? colours.accent : colours.text, align: "center" });
                context.globalAlpha = shown;
            }
            drawPin(context, cake.pin);
            drawFinds(
                context,
                view.done.map((slot) => ({ slot })),
                middle.x,
                836 + gap * 2,
            );
            context.globalAlpha = 1;
        }
        // Every Pointer Hidden, Yours Drawn Here
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Even Steven",
        lines: ["Nobody argues over these halves", "A ruler for an eye"],
        lowest: true,
        entries: game.slots.filter((slot) => game.best[slot] !== undefined).map((slot) => ({ slot, value: game.best[slot], text: `${percentText(game.best[slot])} Off` })),
    }),
} satisfies MiniGame<FairShareGame, FairShareView>;

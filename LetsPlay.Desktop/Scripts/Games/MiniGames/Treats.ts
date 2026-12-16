import { seeded } from "../Random.ts";
import { block, disc, line, pool, shape } from "../Scenery.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { alpha, terrain } from "../Theme.ts";

export type Knot = readonly [x: number, y: number, sharp?: 1];

interface Treat {
    knots: readonly Knot[];
    crust: string;
    edge: string;
    top: string;
    piped?: string;
    finish: (context: Paint) => void;
}

const arc = (x: number, y: number, radius: number, from: number, to: number, count: number): Knot[] =>
    Array.from({ length: count + 1 }, (value, step): Knot => {
        const angle = ((from + ((to - from) * step) / count) * Math.PI) / 180;
        const [alongX, alongY] = [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
        return step % count ? [alongX, alongY] : [alongX, alongY, 1];
    });

const sprinkles = (context: Paint, seed: number, count: number, paints: readonly string[]) => {
    const random = seeded(seed);
    for (let sprinkle = 0; sprinkle < count; sprinkle++) {
        const [x, y, turn] = [random() * 100, random() * 100, random() * Math.PI];
        line(context, paints[sprinkle % paints.length], 1.7, [[x, y], [x + Math.cos(turn) * 3.4, y + Math.sin(turn) * 3.4]]);
    }
};

const cream = "#f3ead8";

const levels: readonly (readonly Treat[])[] = [
    [
        {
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
        {
            knots: [...arc(50, 26, 48, 0, 180, 12), [20, 26, 1], [25, 36], [34, 36], [39, 26, 1]],
            crust: "#2a5c35",
            edge: "#4c8a4f",
            top: "#cf4254",
            finish: (context) => {
                for (const [colour, width, radius] of [["#dfe6c0", 5, 43.5], ["#e9a9a4", 2.4, 39.6]] as const) line(context, colour, width, Array.from({ length: 25 }, (_, step): Spot => [50 + Math.cos((step * Math.PI) / 24) * radius, 26 + Math.sin((step * Math.PI) / 24) * radius]));
                for (const [x, y, tilt] of [[20, 44, 0.5], [34, 50, 0.3], [50, 40, 0], [50, 58, 0], [66, 48, -0.3], [80, 40, -0.5], [58, 32, 0.1], [72, 32, -0.2], [38, 62, 0.2], [63, 60, -0.2]]) disc(context, "#2b1b1e", x, y, 1.6, 2.8, tilt);
            },
        },
        {
            knots: [[50, 6], [72, 4], [91, 22], [84, 42], [96, 62], [80, 87], [58, 82], [40, 96], [16, 84], [18, 60], [4, 42], [18, 18]],
            crust: "#b08d5b",
            edge: "#d8c7a4",
            top: "#efe6d4",
            finish: (context) => {
                pool(context, "#f8f2e6", [[50, 16], [78, 18], [76, 42], [86, 64], [66, 76], [40, 84], [26, 66], [16, 40], [28, 22]]);
                disc(context, "#c98320", 48, 49, 20, 19);
                disc(context, "#e5a32e", 48, 47, 19, 17.6);
                disc(context, "#f0bd50", 44, 42, 11, 8);
                disc(context, alpha("#ffffff", 0.7), 41, 39, 4, 2.4, -0.5);
                for (const [x, y] of [[74, 30], [78, 58], [30, 74], [62, 20], [24, 34], [58, 70], [70, 70], [48, 80]]) disc(context, "#4a4038", x, y, 0.9);
            },
        },
    ],
    [
        {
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
        {
            knots: [[3, 62, 1], [58, 16], [80, 14], [97, 36, 1], [97, 84, 1], [3, 90, 1]],
            crust: "#a8741f",
            edge: "#c8922f",
            top: "#e8c163",
            finish: (context) => {
                shape(context, "#d6a640", [[-4, 65], [101, 38], [101, 101], [-4, 101]], 2);
                line(context, "#f2d68d", 2, [[2, 64], [98, 39]]);
                for (const [x, y, size] of [[24, 76, 7], [50, 66, 9], [76, 74, 6.4], [86, 54, 5], [38, 84, 3.6], [64, 82, 4]]) {
                    disc(context, "#a8741f", x, y, size);
                    disc(context, "#c08a2c", x + 0.8, y + 1.2, size * 0.84);
                }
                for (const [x, y, size] of [[54, 34, 6], [74, 28, 5]]) disc(context, "#cf9f3d", x, y, size, size * 0.55, -0.3);
            },
        },
        {
            knots: [[50, 98, 1], [25, 50, 1], [17, 46], [13, 32], [26, 22], [30, 8], [50, 2], [70, 8], [74, 22], [87, 32], [83, 46], [75, 50, 1]],
            crust: "#8f5f2c",
            edge: "#b98245",
            top: "#eed7b0",
            finish: (context) => {
                shape(context, "#c98f4a", [[18, 48], [82, 48], [50, 104]], 2);
                for (let bar = 0; bar < 6; bar++) for (const side of [-1, 1]) line(context, "#9c6a30", 1.4, [[50 + side * (34 - bar * 11), 48], [50 + side * (-bar * 11 - 2), 100]]);
                for (const [x, y, radius, colour, lit] of [[33, 36, 20, "#e9d3a6", "#f5e6c6"], [67, 36, 20, "#7a4a30", "#946040"], [50, 18, 20, "#d98fa3", "#e9adbc"]] as const) {
                    disc(context, colour, x, y, radius, radius * 0.86);
                    disc(context, lit, x - 5, y - 6, radius * 0.5, radius * 0.32, -0.4);
                }
                for (const [x, y] of [[22, 50], [38, 52], [52, 50], [66, 53], [78, 50]]) disc(context, x < 45 ? "#e9d3a6" : "#7a4a30", x, y, 6, 5);
                disc(context, "#a8263a", 52, 5, 5);
                for (const [x, y, colour] of [[42, 14, "#5c9bc4"], [58, 20, "#e3b04b"], [48, 26, "#7fb069"], [62, 12, "#f3ead8"], [36, 22, "#e3b04b"]] as const) line(context, colour, 1.7, [[x, y], [x + 3, y + 1.6]]);
            },
        },
    ],
    [
        {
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
        {
            knots: [[9, 12, 1], [20, 8, 1], [26, 30], [44, 56], [70, 68], [92, 65], [98, 76, 1], [76, 90], [46, 85], [22, 63], [10, 36]],
            crust: "#7d5a15",
            edge: "#bd8f22",
            top: "#e9c545",
            finish: (context) => {
                line(context, "#c99d2c", 2.6, [[17, 18], [20, 40], [36, 64], [58, 77], [94, 74]]);
                line(context, alpha("#ffffff", 0.35), 3, [[22, 26], [30, 46], [46, 62]]);
                for (const [x, y, size] of [[13, 10, 7], [98, 72, 7]]) disc(context, "#5b4218", x, y, size);
                for (const [x, y, size] of [[30, 58, 1.6], [48, 74, 2.2], [66, 80, 1.4], [40, 62, 1.2], [76, 76, 1.8], [20, 46, 1.4]]) disc(context, "#8f6a1c", x, y, size, size * 0.7);
            },
        },
        {
            knots: [[50, 4], [80, 14], [97, 42], [90, 58, 1], [66, 58, 1], [66, 80], [73, 94], [50, 98], [27, 94], [34, 80], [34, 58, 1], [10, 58, 1], [3, 42], [20, 14]],
            crust: "#6f211d",
            edge: "#93302a",
            top: "#bd4036",
            finish: (context) => {
                shape(context, "#e2d3b4", [[32, 54], [68, 54], [78, 102], [22, 102]], 6);
                disc(context, "#b7a078", 50, 59, 22, 4);
                line(context, "#cdba94", 2, [[42, 68], [40, 90]]);
                for (const [x, y, size] of [[28, 26, 7.4], [54, 18, 6], [76, 34, 7], [48, 40, 8], [18, 46, 4.6], [70, 50, 3.6], [90, 48, 4]]) disc(context, cream, x, y, size, size * 0.86);
                disc(context, alpha("#ffffff", 0.3), 34, 13, 9, 3, -0.5);
            },
        },
    ],
    [
        {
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
        {
            knots: [[13, 5, 1], [36, 21], [50, 18], [64, 21], [87, 5, 1], [93, 40], [94, 60], [78, 87], [50, 96], [22, 87], [6, 60], [7, 40]],
            crust: "#7c4c28",
            edge: "#a86e38",
            top: "#d79c5a",
            finish: (context) => {
                for (const side of [-1, 1]) {
                    shape(context, "#e0a0a6", [[50 + side * 33, 14], [50 + side * 37, 32], [50 + side * 22, 25]], 3);
                    disc(context, "#2c2420", 50 + side * 18, 50, 5, 6.4);
                    disc(context, "#ffffff", 50 + side * 18 - 1.6, 47.6, 1.7);
                    disc(context, alpha("#d9657a", 0.5), 50 + side * 28, 64, 6, 4);
                    for (const rise of [-4, 4]) line(context, cream, 1.7, [[50 + side * 24, 66 + rise * 0.4], [50 + side * 42, 65 + rise]]);
                    line(context, "#2c2420", 2, [[50, 66], [50 + side * 5, 71], [50 + side * 10, 68]]);
                    line(context, "#a86e38", 3, [[50 + side * 9, 22], [50 + side * 8, 34]]);
                }
                line(context, "#a86e38", 3, [[50, 20], [50, 36]]);
                shape(context, "#c25a6c", [[46, 60], [54, 60], [50, 66]], 2);
            },
        },
        {
            knots: [[50, 2, 1], [69, 29, 1], [61, 29, 1], [81, 56, 1], [71, 56, 1], [95, 85, 1], [58, 85, 1], [58, 98, 1], [42, 98, 1], [42, 85, 1], [5, 85, 1], [29, 56, 1], [19, 56, 1], [39, 29, 1], [31, 29, 1]],
            crust: "#254a2d",
            edge: "#33663c",
            top: "#4a8a52",
            finish: (context) => {
                block(context, "#7a5230", 38, 85, 24, 16, 0);
                for (const [left, right, y] of [[34, 66, 26], [24, 76, 52], [12, 88, 79]]) line(context, cream, 3, [[left, y - 3], [(left + right) / 2, y + 3], [right, y - 3]]);
                for (const [x, y, colour] of [[50, 18, "#c23a4e"], [40, 40, "#e3b04b"], [60, 42, "#5c9bc4"], [50, 64, "#d9657a"], [34, 68, "#5c9bc4"], [68, 68, "#e3b04b"], [22, 80, "#c23a4e"], [78, 80, "#7fb0d8"]] as const) {
                    disc(context, colour, x, y, 3.4);
                    disc(context, alpha("#ffffff", 0.6), x - 1, y - 1.1, 1);
                }
                disc(context, "#e8c24a", 50, 7, 4);
            },
        },
    ],
    [
        {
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
        {
            knots: [[58, 4], [76, 10], [81, 26], [98, 30, 1], [89, 42], [76, 46], [90, 60], [92, 80], [70, 95], [34, 95], [10, 80], [2, 49, 1], [24, 60], [42, 51], [44, 36], [40, 18]],
            crust: "#946714",
            edge: "#c28f20",
            top: "#edc546",
            finish: (context) => {
                shape(context, "#cf6b23", [[78, 22], [104, 27], [92, 46], [74, 44]], 4);
                line(context, "#a44f15", 1.8, [[78, 35], [94, 33]]);
                disc(context, "#2c2420", 66, 22, 4, 4.8);
                disc(context, "#ffffff", 64.6, 20, 1.5);
                disc(context, "#d1a02b", 46, 72, 24, 15, -0.2);
                disc(context, "#f4d872", 44, 69, 22, 13, -0.2);
                for (const [x, y] of [[26, 74], [34, 79], [43, 82]]) line(context, "#c28f20", 2, [[x, y - 8], [x + 5, y]]);
                disc(context, alpha("#d9657a", 0.45), 60, 34, 5, 3.4);
            },
        },
        {
            knots: [[50, 2, 1], [66, 22], [70, 50], [91, 72, 1], [91, 91, 1], [68, 81, 1], [61, 95, 1], [39, 95, 1], [32, 81, 1], [9, 91, 1], [9, 72, 1], [30, 50], [34, 22]],
            crust: "#4e5d6e",
            edge: "#70859a",
            top: "#c8d3dc",
            finish: (context) => {
                shape(context, "#b8433c", [[50, -2], [72, 26], [28, 26]], 3);
                for (const side of [-1, 1]) shape(context, "#b8433c", [[50 + side * 19, 50], [50 + side * 46, 70], [50 + side * 46, 96], [50 + side * 18, 83]], 3);
                block(context, "#d98a2f", 36, 84, 28, 16, 0);
                block(context, "#70859a", 32, 78, 36, 6, 2);
                disc(context, "#70859a", 50, 44, 11);
                disc(context, "#3f88b5", 50, 44, 8);
                disc(context, alpha("#ffffff", 0.65), 47, 41, 3, 2, -0.6);
                for (const y of [62, 70]) line(context, "#b8433c", 2.4, [[33, y], [67, y]]);
                line(context, alpha("#ffffff", 0.5), 2.4, [[38, 32], [36, 56]]);
            },
        },
    ],
    [
        {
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
        {
            knots: [[5, 18], [15, 6], [29, 9], [33, 24], [31, 45], [46, 40], [66, 44], [80, 62], [98, 73, 1], [82, 81], [73, 79], [71, 96, 1], [58, 96, 1], [56, 81], [41, 81], [39, 96, 1], [26, 96, 1], [24, 75], [16, 53], [18, 30], [8, 27]],
            crust: "#31573c",
            edge: "#477652",
            top: "#71a873",
            finish: (context) => {
                disc(context, "#a8cf9d", 46, 74, 22, 8);
                for (const [x, y, size] of [[44, 50, 5], [60, 54, 6], [72, 66, 4], [26, 56, 4], [26, 36, 3.4], [52, 62, 3], [84, 73, 2.6], [25, 22, 2.6]]) disc(context, "#4f8656", x, y, size, size * 0.8);
                disc(context, "#2c2420", 17, 14, 2.4, 2.9);
                disc(context, "#ffffff", 16.2, 13, 0.9);
                line(context, "#31573c", 1.8, [[7, 21], [12, 23], [17, 21]]);
                for (const x of [29, 33.5, 61, 65.5]) line(context, cream, 2, [[x, 95], [x + 1.6, 95]]);
                disc(context, alpha("#d9657a", 0.5), 21, 20, 2.8, 2);
            },
        },
        {
            knots: [[50, 4], [76, 14], [84, 40], [78, 56], [96, 64], [98, 85, 1], [84, 77], [74, 95], [62, 79], [50, 97], [38, 79], [26, 95], [16, 77], [2, 85, 1], [4, 64], [22, 56], [16, 40], [24, 14]],
            crust: "#632d55",
            edge: "#834070",
            top: "#ad6294",
            finish: (context) => {
                disc(context, "#c584ad", 42, 22, 17, 9, -0.4);
                for (const side of [-1, 1]) {
                    disc(context, cream, 50 + side * 12, 42, 7, 8);
                    disc(context, "#2c2420", 50 + side * 11, 43, 3.8, 4.8);
                    disc(context, "#ffffff", 50 + side * 11 - 1.4, 41, 1.3);
                    disc(context, alpha("#e88aa0", 0.6), 50 + side * 22, 52, 4.6, 3);
                    for (const [x, y] of [[40, 70], [43, 77], [24, 80], [22, 87], [0, 82], [0, 89]]) disc(context, "#d7a2c4", 50 + side * x, y, 2.2, 1.7);
                }
                line(context, "#2c2420", 2.2, [[43, 55], [50, 59], [57, 55]]);
            },
        },
    ],
];

export const treats = [0, 1, 2, 2, 3, 4, 4, 5].map((level) => levels[level]);

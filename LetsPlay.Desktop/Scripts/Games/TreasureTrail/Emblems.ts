import { drawIcon } from "../Icons.ts";
import { drawShape } from "../Players.ts";
import { block, disc, line, shape } from "../Scenery.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { castShadows, colours, domed, drawGem, drawText } from "../Theme.ts";
import type { BoardEvent } from "./Boards/Board.ts";
import { boat } from "./Boards/Tricks.ts";
import { drawStill } from "../Toy/TrailProps.ts";
import { drawChest, drawKey, drawMerchant } from "./Finds.ts";

export type Emblem = BoardEvent["kind"] | "rush" | "merchant" | "chest" | "key" | "ferry" | "ice" | "doors" | "stones" | "rainbow" | "monorail" | "help" | "star" | "gem" | "heart" | "broken";

const gold = "#ffc93c";
const amber = "#c2700a";

const coin = (context: Paint, x: number, y: number, reach: number) => {
    disc(context, amber, x, y + reach * 0.18, reach);
    disc(context, domed(context, gold, x, y, reach), x, y, reach);
    disc(context, "#f59e0b", x, y, reach * 0.72);
    drawShape(context, "star", x, y, reach * 0.42, "#fff3c4");
};

const times = (context: Paint, x: number, y: number, reach: number) => {
    disc(context, domed(context, colours.danger, x, y, reach), x, y, reach);
    drawText(context, "x2", x, y, { size: reach * 1.25, weight: 900, colour: "#ffffff", align: "center" });
};

const pip = (context: Paint, x: number, y: number) => disc(context, "#2b2d3a", x, y, 5.5);

const paints: { [emblem in Emblem]: (context: Paint) => void } = {
    star: (context) => drawShape(context, "star", 0, 2, 42, gold),
    gem: (context) => drawGem(context, 0, -2, 40),
    heart: (context) => drawShape(context, "heart", 0, 0, 38, colours.danger),
    broken: (context) => {
        drawShape(context, "heart", 0, 0, 38, "#b3324a");
        line(context, "#3a0813", 7, [[2, -30], [-9, -12], [9, 2], [-6, 16], [0, 34]]);
    },
    coins: (context) => {
        coin(context, -22, 16, 23);
        coin(context, 23, 18, 22);
        coin(context, 1, -14, 27);
    },
    lights: (context) => {
        context.rotate(-0.16);
        block(context, "#b9b2a0", -34, -27, 62, 62, 16);
        block(context, "#fbf6ea", -34, -34, 62, 62, 16);
        for (const [x, y] of [[-20, -20], [14, -20], [-3, -3], [-20, 14], [14, 14]]) pip(context, x, y);
        context.rotate(0.16);
        times(context, 25, 24, 20);
    },
    gifts: (context) => {
        for (const side of [-1, 1]) {
            context.save();
            context.rotate(side * 0.5);
            disc(context, "#e0a800", side * 4, -33, 13, 9, side * -0.5);
            disc(context, "#ffe58a", side * 4, -33, 6, 3.5, side * -0.5);
            context.restore();
        }
        block(context, "#1d4fd0", -32, -10, 64, 48, 10);
        block(context, "#4b8dff", -38, -24, 76, 22, 8);
        block(context, gold, -8, -24, 16, 62, 4);
    },
    gems: (context) => {
        drawGem(context, -27, 14, 19);
        drawGem(context, 28, 12, 20);
        drawGem(context, 0, -8, 30);
    },
    sale: (context) => {
        context.rotate(-0.24);
        shape(context, "#9f1230", [[-44, 4], [-20, -24], [42, -24], [42, 32], [-20, 32]], 10);
        shape(context, "#f43f5e", [[-44, -2], [-20, -30], [42, -30], [42, 26], [-20, 26]], 10);
        disc(context, "#4a0a1a", -24, -2, 6);
        drawText(context, "1/2", 13, -2, { size: 34, weight: 900, colour: "#ffffff", align: "center" });
    },
    care: (context) => {
        drawShape(context, "heart", -4, -6, 34, colours.danger);
        disc(context, "#1e4fb8", 24, 24, 21);
        disc(context, domed(context, "#4b8dff", 24, 22, 20), 24, 21, 20);
        drawIcon(context, "shield", 24, 21, 14, "#ffffff");
    },
    rush: (context) => {
        shape(context, "#e2470f", [[-38, 10], [-34, -22], [-20, -8], [-14, -44], [4, -22], [18, -48], [24, -12], [38, -24], [38, 12], [20, 40], [-20, 40]], 12);
        shape(context, "#ff9d2e", [[-26, 14], [-22, -8], [-10, 0], [-2, -24], [10, -6], [22, -12], [26, 14], [14, 34], [-14, 34]], 10);
        drawGem(context, 0, 8, 22, "#fff0b8");
        times(context, 28, 28, 18);
    },
    merchant: (context) => {
        context.translate(0, 24);
        drawMerchant(context, 0, 0, 0);
    },
    chest: (context) => {
        context.scale(1.4, 1.4);
        drawChest(context, 0, 6, 0);
    },
    key: (context) => {
        context.rotate(-0.5);
        drawKey(context, -6, -4, 2);
    },
    ferry: (context) => {
        context.scale(0.74, 0.74);
        boat(context, 0, 26, 0);
    },
    ice: (context) => {
        disc(context, "#1d5f8a", 0, 6, 46, 36);
        disc(context, "#9fdcf7", 0, 0, 44, 33);
        disc(context, "#e6f8ff", -8, -6, 28, 18);
        for (const way of [0.3, 1.9, 3.4, 4.9]) line(context, "#1b4f74", 5, [[2, 2], [2 + Math.cos(way) * 16, 2 + Math.sin(way) * 12], [2 + Math.cos(way + 0.3) * 34, 2 + Math.sin(way + 0.3) * 25]]);
    },
    doors: (context) => {
        block(context, "#7a6a44", -40, -38, 80, 80, 12);
        block(context, "#2e2718", -27, -24, 54, 66, 10);
        block(context, "#c9b27a", -27, -24, 54, 40, 8);
        for (const side of [-1, 1]) disc(context, "#4d442f", side * 12, -10, 6, 5);
        block(context, "#4d442f", -13, 1, 26, 7, 3);
    },
    stones: (context) => {
        disc(context, "#b83a0c", 0, 20, 47, 22);
        disc(context, "#ff8a2a", 0, 15, 45, 20);
        for (const [x, y, reach] of [[-24, 8, 17], [20, -2, 20]]) {
            disc(context, "#3a3036", x, y + 7, reach, reach * 0.8);
            disc(context, "#8c7f86", x, y, reach, reach * 0.8);
        }
        disc(context, "#ffd27a", 2, 28, 7, 4);
    },
    rainbow: (context) => {
        ["#ff5964", "#ff9d3c", "#ffdc4a", "#4fcf6b", "#3f9dff", "#a071ff"].forEach((colour, band) => {
            const reach = 43 - band * 6.4;
            line(context, colour, 7, Array.from({ length: 9 }, (_, step): Spot => [-Math.cos((step * Math.PI) / 8) * reach, 22 - Math.sin((step * Math.PI) / 8) * reach * 1.25]));
        });
        for (const side of [-1, 1]) for (const [x, y, reach] of [[14, 6, 12], [-2, 0, 15], [-15, 7, 11]]) disc(context, "#ffffff", side * 30 + x, 22 + y, reach);
    },
    monorail: (context) => {
        block(context, "#3d3d66", -46, 28, 92, 12, 5);
        block(context, "#b3377c", -34, -30, 68, 62, 24);
        block(context, "#f4f5ff", -34, -36, 68, 62, 24);
        block(context, "#28335c", -24, -26, 48, 24, 10);
        block(context, "#7fe3ff", -20, -23, 20, 9, 4);
        block(context, "#ff6fb5", -34, 4, 68, 9, 2);
        for (const side of [-1, 1]) disc(context, gold, side * 20, 19, 5);
    },
    help: (context) => {
        drawText(context, "?", 0, 0, { size: 84, weight: 900, colour: "#ffffff", align: "center" });
    },
};

export const drawEmblem = (context: Paint, emblem: Emblem, x: number, y: number, reach: number): void => {
    context.save();
    context.translate(x, y);
    context.scale(reach / 50, reach / 50);
    drawStill(context, `emblem ${emblem}`, [0, 0, 160, 160], (still) => {
        castShadows(still, 0.25);
        paints[emblem](still);
    });
    context.restore();
};

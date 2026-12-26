import { drawShape } from "../Players.ts";
import { block, disc, line, shape } from "../Scenery.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { swell } from "../Theme.ts";
import { drawStill } from "../Toy/TrailProps.ts";
import { drawDie } from "./Die.ts";
import { drawEmblem } from "./Emblems.ts";
import { drawBall, drawFlame, drawMirror, drawProp, drawScroll, drawTrap, gold, white } from "./Props.ts";
import type { Item } from "./Turn.ts";

const rose = "#f4434c";
const sky = "#4b8dff";
const leaf = "#35c45e";

const standDie = (context: Paint, value: number, x: number, y: number, size: number): void =>
    swell(context, x, y, size / 100, () => drawStill(context, `item die ${value}`, [0, 0, 180, 180], (still) => drawDie(still, value, { x: 0, y: 0, size: 100, spin: 0, tilt: 1, lift: 0 })));

const glint = (context: Paint, x: number, y: number, size = 0.7, colour = gold) => drawProp(context, "glint", x, y, { size, colour });

const arrows = (context: Paint, reach: number) => {
    for (const side of [-1, 1]) {
        const y = side * 11;
        for (const [colour, more] of [["rgba(10, 14, 30, 0.55)", 4], [white, 0]] as const) {
            line(context, colour, 6 + more, [[-side * reach, y], [side * (reach - 6), y]]);
            shape(context, colour, [[side * (reach - 6), y - 9 - more / 2], [side * (reach + 8 + more / 2), y], [side * (reach - 6), y + 9 + more / 2]], 2);
        }
    }
};

const crest: Spot[] = [[-29, -29], [0, -37], [29, -29], [26, 8], [0, 37], [-26, 8]];

const pictures: { [item in Item]: (context: Paint) => void } = {
    twice: (context) => {
        standDie(context, 5, -29, 3, 45);
        standDie(context, 6, 29, -3, 45);
    },
    triple: (context) => {
        standDie(context, 4, -48, 6, 38);
        standDie(context, 6, 48, 6, 38);
        standDie(context, 5, 0, -6, 42);
    },
    number: (context) => {
        standDie(context, 6, 0, 0, 50);
        glint(context, -46, -16);
        glint(context, 45, 14, 0.9);
        glint(context, 40, -24, 0.5);
    },
    boots: (context) => {
        for (const [y, long] of [[-14, 26], [0, 38], [14, 22]]) line(context, "rgba(255, 255, 255, 0.55)", 5, [[-44 - long, y], [-44, y]]);
        drawProp(context, "boot", 8, 0, { size: 1.3 });
    },
    again: (context) => {
        const round = Array.from({ length: 19 }, (_, step): Spot => [Math.cos(step * 0.28 - 0.6) * 35, Math.sin(step * 0.28 - 0.6) * 35]);
        for (const [colour, more] of [["rgba(10, 14, 30, 0.55)", 5], [white, 0]] as const) {
            line(context, colour, 8 + more, round);
            shape(context, colour, [[-2 - more, -49 - more], [20 + more * 1.4, -36], [-2 - more, -21 + more]], 3);
        }
        standDie(context, 6, 0, 0, 34);
    },
    balloon: (context) => {
        for (const [x, y, colour] of [[-30, 2, sky], [30, 0, gold], [0, -8, rose]] as const) {
            line(context, "rgba(255, 255, 255, 0.7)", 2, [[x, y + 26], [x * 0.3, 42]]);
            drawProp(context, "balloon", x, y, { size: 0.54, colour });
        }
    },
    swap: (context) => {
        drawShape(context, "circle", -60, 0, 23, rose);
        drawShape(context, "triangle", 60, 1, 24, "#ffe04a");
        arrows(context, 24);
    },
    cannon: (context) => {
        for (const [x, y, reach] of [[58, -30, 13], [74, -24, 10], [70, -38, 9]]) disc(context, "rgba(255, 255, 255, 0.85)", x, y, reach);
        drawProp(context, "barrel", 0, -4, { size: 0.76, turn: -0.42 });
        drawProp(context, "wheel", -18, 16, { size: 0.76 });
    },
    twister: (context) => {
        for (let layer = 0; layer < 6; layer++) {
            const reach = 9 + layer * 9;
            swell(context, Math.sin(layer * 1.7) * 6, 33 - layer * 12.5, reach / 100, () => drawStill(context, "item whirl", [0, 0, 210, 100], (still) => {
                disc(still, layer % 2 ? "#dce6f5" : "#a3b6d4", 0, 0, 100, 30);
                line(still, white, 14, Array.from({ length: 7 }, (_, step): Spot => [Math.cos(0.5 + step * 0.36) * 86, Math.sin(0.5 + step * 0.36) * 20]));
            }), layer % 2 ? 0.05 : -0.05);
        }
        disc(context, "#8bcf5f", -52, 8, 6, 3.5, 0.6);
        disc(context, "#c98b4b", 44, 20, 5, 3, -0.6);
    },
    stars: (context) => {
        line(context, "rgba(255, 210, 74, 0.35)", 9, [[-70, 24], [-34, 12], [2, 2], [38, -8]]);
        drawEmblem(context, "star", -58, 18, 14);
        drawEmblem(context, "star", -20, 8, 20);
        drawEmblem(context, "star", 32, -5, 33);
    },
    gold: (context) => {
        drawEmblem(context, "gem", -24, 5, 28);
        drawEmblem(context, "gem", 22, -2, 33);
        glint(context, -52, -16, 0.7, white);
        glint(context, 54, -22, 0.9, white);
    },
    magnet: (context) => {
        drawEmblem(context, "gem", 48, 4, 22);
        drawProp(context, "magnet", -14, 0, { size: 0.95, turn: Math.PI / 2 });
        for (const y of [-9, 9]) line(context, "rgba(255, 255, 255, 0.6)", 3, [[24, y * 1.5], [31, y * 1.7]]);
    },
    map: (context) => {
        drawScroll(context, 0, 0, 1);
    },
    quake: (context) => {
        drawStill(context, "item ground", [0, 12, 150, 70], (still) => {
            block(still, "#5d3518", -66, -4, 132, 28, 9);
            block(still, "#a8703c", -66, -7, 132, 13, 6);
            line(still, "#241006", 9, [[-2, -6], [7, 3], [-6, 12], [4, 23]]);
        });
        swell(context, -34, -14, 1, () => drawEmblem(context, "gem", 0, 0, 23), -0.35);
        swell(context, 34, -18, 1, () => drawEmblem(context, "gem", 0, 0, 19), 0.4);
        for (const [x, y] of [[-6, -10], [8, -22], [2, -34]]) disc(context, "#c98b4b", x, y, 4, 3);
    },
    slots: (context) => {
        drawProp(context, "machine", 0, 1, { size: 0.5 });
        for (const [x, y, size] of [[-58, 14, 12], [56, 12, 14], [-50, -20, 9]]) drawEmblem(context, "star", x, y, size);
    },
    box: (context) => {
        drawProp(context, "crate", 0, 5, { size: 0.86 });
        glint(context, -52, -14, 0.8);
        glint(context, 52, -20);
    },
    shield: (context) => {
        drawStill(context, "item shield", [0, 0, 74, 90], (still) => {
            shape(still, "#0a5a3c", crest.map(([x, y]): Spot => [x * 1.08, y * 1.08 + 3]), 9);
            shape(still, "#eaf6ff", crest, 9);
            shape(still, "#10b27c", crest.map(([x, y]): Spot => [x * 0.76, y * 0.76]), 7);
            shape(still, "#3bd6a0", crest.map(([x, y]): Spot => [Math.min(0, x) * 0.76, y * 0.76]), 5);
            drawShape(still, "star", 0, 0, 12, white);
        });
    },
    mirror: (context) => {
        for (const [colour, more] of [["rgba(70, 0, 12, 0.6)", 5], ["#ff5a5a", 0]] as const) {
            line(context, colour, 7 + more, [[62, -28], [6, -2], [44, 17]]);
            shape(context, colour, [[43 - more, 4 - more], [64 + more, 28 + more * 0.6], [33 - more, 28 + more]], 3);
        }
        drawMirror(context, -21, 0);
    },
    heal: (context) => {
        drawStill(context, "item kit", [0, 0, 100, 90], (still) => {
            line(still, "#aeb8ca", 8, [[-14, -20], [-14, -32], [14, -32], [14, -20]]);
            block(still, "#aeb8ca", -40, -22, 80, 58, 13);
            block(still, "#ffffff", -40, -24, 80, 54, 13);
            block(still, "#e3e9f3", -40, -3, 80, 7, 1);
            drawEmblem(still, "heart", 0, 3, 23);
        });
    },
    trade: (context) => {
        drawEmblem(context, "heart", -56, 0, 27);
        drawEmblem(context, "broken", 58, 0, 27);
        arrows(context, 20);
    },
    trap: (context) => swell(context, 0, 9, 1.42, () => drawTrap(context, 0, 0, rose, 0.12)),
    mine: (context) => drawProp(context, "mineOn", 0, 1, { size: 1.45 }),
    banana: (context) => drawProp(context, "peel", 0, 0, { size: 1.12 }),
    sling: (context) => {
        line(context, "#7a1d24", 6, [[-20, -18], [4, 14], [20, -18]]);
        drawProp(context, "fork", 0, 0, { size: 0.86 });
        drawProp(context, "stone", 4, 12, { size: 0.8, colour: "#8b95ab" });
    },
    rocket: (context) =>
        swell(context, 4, -1, 0.82, () => {
            drawFlame(context, 0, 42, 0, 40, 1.2);
            drawProp(context, "rocket", 0, 0);
        }, 0.95),
    bomb: (context) => {
        drawProp(context, "bomb", 0, 2, { size: 0.86 });
        glint(context, 21, -32, 0.9, "#ff9a3c");
    },
    storm: (context) => {
        drawProp(context, "cloud", 0, -11, { size: 0.42 });
        for (const [x, y, size] of [[-22, 19, 0.8], [14, 22, 1]]) swell(context, x, y, size, () => drawStill(context, "item bolt", [0, 0, 36, 50], (still) => {
            const bolt: Spot[] = [[3, -19], [-11, 4], [-2, 4], [-6, 19], [11, -5], [2, -5], [9, -19]];
            shape(still, "#7a4a00", bolt.map(([left, top]): Spot => [left * 1.25, top * 1.15]), 2);
            shape(still, "#ffdc4a", bolt, 1);
        }));
    },
    bowl: (context) => {
        for (const [x, tilt] of [[24, 0.12], [44, 0.34], [62, 0.6]]) swell(context, x, -2, 1, () => drawStill(context, "item pin", [0, 0, 44, 80], (still) => {
            shape(still, "#9aa6bd", [[-8, -30], [8, -30], [6, -10], [13, 12], [8, 33], [-8, 33], [-13, 12], [-6, -10]], 7);
            shape(still, white, [[-7, -31], [6, -31], [4, -10], [11, 11], [6, 31], [-8, 31], [-12, 11], [-6, -10]], 7);
            line(still, rose, 4, [[-4, -14], [4, -14]]);
        }), tilt);
        swell(context, -18, 5, 1.05, () => drawBall(context, 0, 0, sky, 0.2, 0));
        for (const [y, long] of [[-8, 14], [6, 24], [20, 12]]) line(context, "rgba(255, 255, 255, 0.5)", 4, [[-54 - long, y], [-54, y]]);
    },
    fireworks: (context) => {
        for (const [x, tilt, colour] of [[-30, -0.35, sky], [30, 0.35, leaf], [0, 0, rose]] as const) drawProp(context, "stick", x, Math.abs(tilt) * 12, { size: 0.84, turn: tilt, colour });
        for (const [x, y, colour] of [[-58, -20, "#ff5d8f"], [58, -20, "#5ad1ff"], [-22, -30, gold], [24, -30, gold]] as const) glint(context, x, y, 0.7, colour);
    },
    slow: (context) => {
        drawProp(context, "glass", 0, 0, { size: 0.86, turn: 0.18 });
    },
    pocket: (context) => {
        drawEmblem(context, "gifts", 40, -2, 24);
        drawProp(context, "pocketHand", -22, 2, { size: 0.86 });
    },
    purse: (context) => {
        drawEmblem(context, "star", 42, -2, 25);
        drawProp(context, "purseHand", -22, 2, { size: 0.86 });
    },
    thief: (context) => {
        drawEmblem(context, "gem", 42, 0, 27);
        drawProp(context, "thiefHand", -22, 2, { size: 0.86 });
    },
    whistle: (context) => {
        drawProp(context, "pipe", -20, 4, { size: 0.96 });
        drawStill(context, "item ghost", [52, 0, 60, 72], (still) => {
            for (const x of [-10, 0, 10]) disc(still, "#eef2ff", x, 24, 6, 7);
            block(still, "#eef2ff", -16, -30, 32, 56, 16);
            for (const x of [-6, 6]) disc(still, "#1c2233", x, -10, 3.5, 5.5);
        });
    },
    ufo: (context) => {
        shape(context, "rgba(111, 227, 245, 0.4)", [[-14, 6], [14, 6], [34, 42], [-34, 42]], 4);
        drawShape(context, "square", 0, 28, 9, rose);
        drawProp(context, "saucer", 0, -8, { size: 0.76 });
    },
};

export const drawPicture = (context: Paint, item: Item, x: number, y: number): void => swell(context, x, y, 1, () => pictures[item](context));

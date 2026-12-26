import { block, disc, line, shape, shade, ring } from "../Scenery.ts";
import type { Paint } from "../Scenery.ts";
import { drawBurst } from "../Toon.ts";
import { colours, drawGlow, ease } from "../Theme.ts";
import { drawStill } from "../Toy/TrailProps.ts";

export const drawKey = (context: Paint, x: number, y: number, size: number): void => {
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    drawStill(context, "find key", [0, 0, 56, 48], (still) => {
        for (const [colour, width] of [["#8a5a12", 9], ["#ffd24a", 5]] as const) {
            ring(still, colour, width, -11, 0, 8);
            line(still, colour, width, [[-2, 0], [18, 0]]);
            for (const tooth of [9, 17]) line(still, colour, width, [[tooth, 0], [tooth, 8]]);
        }
    });
    context.restore();
};

const paintChest = (context: Paint, lid: number) => {
    shade(context, 0, 17, 35, 10);
    block(context, "#8f5426", -30, -10, 60, 28, 7);
    if (lid) disc(context, "#ffd24a", 0, -9, 25, 8);
    block(context, "#b06a30", -32, -28 - lid, 64, 20, 10);
    for (const band of [-22, 14]) {
        block(context, "#ffd24a", band, -28 - lid, 8, 20, 2);
        block(context, "#ffd24a", band, -10, 8, 28, 2);
    }
    if (lid) return;
    block(context, "#ffd24a", -9, -15, 18, 19, 6);
    disc(context, "#5a3612", 0, -7, 3.5);
    block(context, "#5a3612", -1.5, -6, 3, 7, 1);
};

export const drawChest = (context: Paint, x: number, y: number, opened: number): void => {
    const step = Math.round(ease(opened * 2.5) * 5);
    const before = context.globalAlpha;
    if (opened > 0) {
        context.globalAlpha = before * Math.min(1, (1 - opened) * 3);
        drawGlow(context, x, y - 14, 130, colours.warning);
    }
    drawStill(context, `find chest ${step}`, [x, y, 90, 110, 20], (still) => paintChest(still, step * 4.4));
    context.globalAlpha = before;
    drawBurst(context, x, y - 20, 120, "#ffd24a", opened, 16);
};

export const drawMerchant = (context: Paint, x: number, y: number, now: number): void => {
    drawStill(context, "find trader", [x, y + Math.sin(now / 500) * 1.5, 50, 110], (still) => {
        disc(still, "#ffd9b0", 0, -24, 11);
        shape(still, "#6c4ad1", [[-15, -29], [0, -50], [15, -29]], 6);
        for (const eye of [-4, 4]) disc(still, "#2b2033", eye, -23, 1.8);
    });
    drawStill(context, "find cart", [x, y, 110, 130, 24], (still) => {
        shade(still, 0, 20, 42, 11);
        for (const wheel of [-24, 24]) {
            disc(still, "#5d3d22", wheel, 14, 10);
            disc(still, "#d9a55f", wheel, 14, 4);
        }
        block(still, "#a86a3d", -36, -10, 72, 22, 7);
        block(still, "#a86a3d", -36, -60, 5, 54, 2);
        block(still, "#a86a3d", 31, -60, 5, 54, 2);
        for (let stripe = 0; stripe < 6; stripe++) {
            const colour = stripe % 2 ? "#fff3d6" : "#e5484d";
            block(still, colour, -42 + stripe * 14, -72, 14, 18, 3);
            disc(still, colour, -35 + stripe * 14, -54, 7, 6);
        }
        disc(still, "#ffd24a", -17, -11, 7, 6);
        disc(still, "#4cc9f0", 17, -12, 6, 7);
    });
};

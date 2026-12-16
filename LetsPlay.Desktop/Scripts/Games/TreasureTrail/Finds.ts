import { block, disc, line, shape } from "../Scenery.ts";
import type { Paint } from "../Scenery.ts";
import { drawBurst } from "../Toon.ts";
import { colours, drawGlow, ease } from "../Theme.ts";

export const drawKey = (context: Paint, x: number, y: number, size: number): void => {
    for (const [colour, width] of [["#8a5a12", 9], ["#ffd24a", 5]] as const) {
        context.strokeStyle = colour;
        context.lineWidth = width * size;
        context.beginPath();
        context.arc(x - 11 * size, y, 8 * size, 0, Math.PI * 2);
        context.stroke();
        line(context, colour, width * size, [[x - 2 * size, y], [x + 18 * size, y]]);
        for (const tooth of [9, 17]) line(context, colour, width * size, [[x + tooth * size, y], [x + tooth * size, y + 8 * size]]);
    }
};

export const drawChest = (context: Paint, x: number, y: number, opened: number): void => {
    const lid = ease(opened * 2.5) * 22;
    context.save();
    if (opened > 0) {
        context.globalAlpha *= Math.min(1, (1 - opened) * 3);
        drawGlow(context, x, y - 14, 130, colours.warning);
    }
    disc(context, "rgba(0, 0, 0, 0.32)", x + 3, y + 17, 35, 10);
    block(context, "#8f5426", x - 30, y - 10, 60, 28, 7);
    if (lid) disc(context, "#ffd24a", x, y - 9, 25, 8);
    block(context, "#b06a30", x - 32, y - 28 - lid, 64, 20, 10);
    for (const band of [-22, 14]) {
        block(context, "#ffd24a", x + band, y - 28 - lid, 8, 20, 2);
        block(context, "#ffd24a", x + band, y - 10, 8, 28, 2);
    }
    if (!lid) {
        block(context, "#ffd24a", x - 9, y - 15, 18, 19, 6);
        disc(context, "#5a3612", x, y - 7, 3.5);
        block(context, "#5a3612", x - 1.5, y - 6, 3, 7, 1);
    }
    context.restore();
    drawBurst(context, x, y - 20, 120, "#ffd24a", opened, 16);
};

export const drawMerchant = (context: Paint, x: number, y: number, now: number): void => {
    const sway = Math.sin(now / 500) * 1.5;
    disc(context, "rgba(0, 0, 0, 0.32)", x + 4, y + 20, 42, 11);
    for (const wheel of [-24, 24]) {
        disc(context, "#5d3d22", x + wheel, y + 14, 10);
        disc(context, "#d9a55f", x + wheel, y + 14, 4);
    }
    block(context, "#a86a3d", x - 36, y - 10, 72, 22, 7);
    disc(context, "#ffd9b0", x, y - 24 + sway, 11);
    shape(context, "#6c4ad1", [[x - 15, y - 29 + sway], [x, y - 50 + sway], [x + 15, y - 29 + sway]], 6);
    for (const eye of [-4, 4]) disc(context, "#2b2033", x + eye, y - 23 + sway, 1.8);
    block(context, "#a86a3d", x - 36, y - 60, 5, 54, 2);
    block(context, "#a86a3d", x + 31, y - 60, 5, 54, 2);
    for (let stripe = 0; stripe < 6; stripe++) {
        const colour = stripe % 2 ? "#fff3d6" : "#e5484d";
        block(context, colour, x - 42 + stripe * 14, y - 72, 14, 18, 3);
        disc(context, colour, x - 35 + stripe * 14, y - 54, 7, 6);
    }
    disc(context, "#ffd24a", x - 17, y - 11, 7, 6);
    disc(context, "#4cc9f0", x + 17, y - 12, 6, 7);
};

import type { Point } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { boardWidth, colours, depths, drawBoxes, drawText, ease, gap, hudHeight, padding, pressFor, radii, shownFor, sizes, textWidth } from "../Theme.ts";

const tipWidth = 430;
const tipLine = 32;

const wrapped = (context: CanvasRenderingContext2D, text: string): string[] =>
    text.split(" ").reduce<string[]>((lines, word) => {
        const last = lines.at(-1);
        const longer = last === undefined ? word : `${last} ${word}`;
        if (last === undefined || textWidth(context, longer, sizes.label) > tipWidth) return [...lines, word];
        return [...lines.slice(0, -1), longer];
    }, []);

export interface Tip extends Point {
    key: string;
    title: string;
    text: string | string[];
}

export const drawTip = (context: CanvasRenderingContext2D, tip: Tip | null, now: number) => {
    const strength = ease(shownFor("trailTip", tip?.key ?? null, now) / pressFor);
    if (!tip) return;
    const lines = [tip.text].flat().flatMap((line) => wrapped(context, line));
    const width = Math.max(textWidth(context, tip.title, sizes.label, 700), ...lines.map((line) => textWidth(context, line, sizes.label))) + padding * 2;
    const height = (lines.length + 1) * tipLine + gap * 1.5;
    const above = tip.y - height - gap / 2 > hudHeight;
    const box = { x: clamp(tip.x - width / 2, gap, boardWidth - gap - width), y: above ? tip.y - height - gap / 2 : tip.y + gap / 2 + (tip.y < hudHeight * 3 ? 0 : gap * 3), width, height, radius: radii.pill };
    context.save();
    context.globalAlpha = strength;
    drawBoxes(context, [box], { fill: colours.popover, depth: depths.panel });
    drawText(context, tip.title, box.x + padding, box.y + gap * 0.75 + tipLine / 2, { size: sizes.label, weight: 700 });
    lines.forEach((line, place) => drawText(context, line, box.x + padding, box.y + gap * 0.75 + tipLine * (place + 1.5), { size: sizes.label, colour: colours.text }));
    context.restore();
};

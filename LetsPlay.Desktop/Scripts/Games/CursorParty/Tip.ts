import type { Point } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { boardWidth, colours, depths, drawSlab, drawText, ease, gap, hudHeight, padding, pressFor, radii, ringGap, shownFor, sizes, slabs, textWidth, tileGap } from "../Theme.ts";

const tipWidth = 430;
const tipLine = 32;

const wrapped = (context: CanvasRenderingContext2D, text: string, most: number, size: number, weight: number): string[] =>
    text.split(" ").reduce<string[]>((lines, word) => {
        const last = lines.at(-1);
        const longer = last === undefined ? word : `${last} ${word}`;
        if (last === undefined || textWidth(context, longer, size, weight) > most) return [...lines, word];
        return [...lines.slice(0, -1), longer];
    }, []);

export const balanced = (context: CanvasRenderingContext2D, text: string, room: number, size: number, weight: number): string[] => {
    let lines = wrapped(context, text, room, size, weight);
    for (let most = room - tileGap; lines.length > 1 && most > 0; most -= tileGap) {
        const even = wrapped(context, text, most, size, weight);
        if (even.length > lines.length) break;
        lines = even;
    }
    return lines;
};

export interface Tip extends Point {
    key: string;
    title: string;
    text: string | string[];
    below?: boolean;
}

export const drawTip = (context: CanvasRenderingContext2D, tip: Tip | null, now: number) => {
    const strength = ease(shownFor("trailTip", tip?.key ?? null, now) / pressFor);
    if (!tip) return;
    const lines = [tip.text].flat().flatMap((line) => balanced(context, line, tipWidth, sizes.label, 600));
    const width = Math.max(textWidth(context, tip.title, sizes.label, 800), ...lines.map((line) => textWidth(context, line, sizes.label, 600))) + padding * 2;
    const height = (lines.length + 1) * tipLine + ringGap * 2 + slabs.lip;
    const above = !tip.below && tip.y - height - tileGap > hudHeight;
    const box = { x: clamp(tip.x - width / 2, gap, boardWidth - gap - width), y: above ? tip.y - height - tileGap : tip.y + tileGap + (tip.below || tip.y < hudHeight * 3 ? 0 : gap * 3), width, height, radius: radii.pill };
    context.save();
    context.globalAlpha = strength;
    drawSlab(context, box, slabs.plain, { depth: depths.panel });
    drawText(context, tip.title, box.x + padding, box.y + ringGap + tipLine / 2, { size: sizes.label, weight: 800 });
    lines.forEach((line, place) => drawText(context, line, box.x + padding, box.y + ringGap + tipLine * (place + 1.5), { size: sizes.label, weight: 600, colour: colours.textSoft }));
    context.restore();
};

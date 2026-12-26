import { between, seeded } from "../Random.ts";
import { boardHeight, boardWidth } from "../Theme.ts";
import type { Flat } from "./Mould.ts";
import { lumps } from "./Mould.ts";

type Paint = CanvasRenderingContext2D;
export interface Water {
    shoreOf: (px: number) => number;
    squeeze: number;
    tones: readonly string[];
    shown: Flat;
    glint: string;
    rim: string;
    seed: number;
}

const column = 6;
export const layMirror = (own: Paint, { shoreOf, squeeze, tones, shown: [far, near], glint, rim, seed }: Water): void => {
    const { canvas } = own;
    const scale = canvas.width / boardWidth;
    const edgeOf = (place: number) => Math.round(place * column * scale);
    const columns = Array.from({ length: boardWidth / column }, (_, place) => ({ px: place * column, shore: shoreOf((place + 0.5) * column), left: edgeOf(place), across: edgeOf(place + 1) - edgeOf(place) }));
    const top = Math.min(...columns.map(({ shore }) => shore));
    const deep = boardHeight - top;
    const sheet = (): OffscreenCanvasRenderingContext2D => {
        const context = new OffscreenCanvas(canvas.width, Math.ceil(deep * scale)).getContext("2d")!;
        context.scale(scale, scale);
        return context;
    };
    const [turned, broken] = [sheet(), sheet()];
    turned.setTransform(1, 0, 0, -1, 0, 0);
    for (const { left, across, shore } of columns) {
        const high = Math.round(Math.min(deep, shore / squeeze) * scale);
        turned.drawImage(canvas, left, shore * scale - high * squeeze, across, high * squeeze, left, -high, across, high);
    }
    for (let row = 0, high = 2; row < deep; row += high) {
        const share = row / deep;
        high = 1.6 + 3.4 * share;
        const sway = (0.8 + 6.4 * share) * Math.sin(row * (0.86 - 0.46 * share) + 7 * lumps(row / 17, seed, 0)) * (0.55 + lumps(row / 6, 3, seed));
        broken.drawImage(turned.canvas, 0, row * scale, canvas.width, (high + 0.6) * scale, sway, row, boardWidth, high + 0.6);
        broken.globalAlpha = 0.32;
        broken.drawImage(turned.canvas, 0, Math.max(0, row - 5 - 9 * share) * scale, canvas.width, (high + 0.6) * scale, -sway * 1.6, row, boardWidth, high + 0.6);
        broken.globalAlpha = 1;
    }
    const fade = broken.createLinearGradient(0, 0, 0, deep);
    fade.addColorStop(0, `rgba(0, 0, 0, ${far})`);
    fade.addColorStop(1, `rgba(0, 0, 0, ${near})`);
    broken.globalCompositeOperation = "destination-in";
    broken.fillStyle = fade;
    broken.fillRect(0, 0, boardWidth, deep);

    const shoreline = (down: number) => columns.forEach(({ px, shore }) => own.lineTo(px + column / 2, shore + down));
    own.save();
    own.beginPath();
    own.moveTo(-9, shoreOf(0));
    shoreline(0);
    own.lineTo(boardWidth + 9, shoreOf(boardWidth));
    own.lineTo(boardWidth + 9, 1090);
    own.lineTo(-9, 1090);
    own.closePath();
    own.clip();
    const depth = own.createLinearGradient(0, top, 0, boardHeight);
    tones.forEach((tone, place) => depth.addColorStop(place / (tones.length - 1), tone));
    own.fillStyle = depth;
    own.fillRect(0, top - 20, boardWidth, deep + 20);
    own.save();
    own.resetTransform();
    for (const { left, across, shore } of columns) own.drawImage(broken.canvas, left, 0, across, broken.canvas.height, left, Math.round(shore * scale), across, broken.canvas.height);
    own.restore();
    turned.canvas.width = broken.canvas.width = 0;
    const random = seeded(seed * 41 + 5);
    for (let dash = 0; dash < 420; dash++) {
        const share = random() ** 0.8;
        const [px, row] = [random() * boardWidth, top + 4 + share * (deep - 4)];
        const long = between(random, 12, 58) * (0.4 + 1.5 * share);
        if (lumps(px / 210, row / 34, seed + 5) < -0.06) continue;
        own.globalAlpha = between(random, 0.05, 0.2) * (1 - 0.4 * share);
        own.fillStyle = dash % 3 ? glint : tones[tones.length - 1];
        own.beginPath();
        own.ellipse(px, row, long, 0.7 + 1.7 * share, 0, 0, Math.PI * 2);
        own.fill();
    }
    own.lineCap = own.lineJoin = "round";
    for (const [down, thick, strength, tone] of [[0, 22, 0.16, tones[tones.length - 1]], [0, 13, 0.24, tones[tones.length - 1]], [0, 6, 0.36, tones[tones.length - 1]]] as const) {
        own.globalAlpha = strength;
        own.lineWidth = thick;
        own.strokeStyle = tone;
        own.beginPath();
        shoreline(down);
        own.stroke();
    }
    own.strokeStyle = rim;
    for (let place = 0; place < columns.length; ) {
        const long = Math.round(between(random, 5, 22));
        const run = columns.slice(place, place + long);
        own.globalAlpha = between(random, 0.12, 0.44);
        own.lineWidth = between(random, 1, 2.4);
        own.beginPath();
        for (const { px, shore } of run) own.lineTo(px, shore + 6 + 3 * lumps(px / 60, 4, seed));
        own.stroke();
        place += long + Math.round(between(random, 1, 8));
    }
    own.restore();
};

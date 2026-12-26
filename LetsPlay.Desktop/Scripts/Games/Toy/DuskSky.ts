import { between, seeded } from "../Random.ts";
import { alpha, drawGlow } from "../Theme.ts";
import { smooth } from "./Isle.ts";
import { luck, whole } from "./Props.ts";

type Paint = CanvasRenderingContext2D;
type Sheet = OffscreenCanvasRenderingContext2D;
export interface Dusk {
    bands: readonly (readonly [at: number, tone: string])[];
    end: number;
    glow: readonly [px: number, row: number, reach: number];
    shade: string;
    banks: readonly (readonly [px: number, row: number, long: number, high: number])[];
    bodies: readonly string[];
    rims: readonly string[];
    moon?: readonly [px: number, row: number, reach: number];
    star?: readonly [px: number, row: number];
    clear?: readonly [px: number, row: number];
    seed?: number;
}

const paintBanks = (own: Paint, { banks, bodies, rims, end }: Dusk): void => {
    const scale = own.canvas.width / 1920;
    const high = Math.ceil((end + 100) * scale);
    const sheet = (): Sheet => {
        const context = new OffscreenCanvas(own.canvas.width, high).getContext("2d")!;
        context.scale(scale, scale);
        return context;
    };
    const [body, rim] = [sheet(), sheet()];
    body.filter = `blur(${scale * 3.4}px)`;
    body.beginPath();
    for (const [bank, [px, row, long, tall]] of banks.entries()) for (let puff = 0; puff < 13; puff++) {
        const share = (puff + 0.5) / 13;
        const bulge = Math.sin(share * Math.PI) ** 0.7;
        const [x, y, wide] = [px + (share - 0.5) * 2 * long, row - tall * bulge * (0.3 + 0.9 * luck(bank, puff)), (long / 13) * (1.5 + luck(puff, bank))];
        body.moveTo(x + wide, y);
        body.ellipse(x, y, wide, tall * (0.24 + 0.7 * bulge * luck(bank + 9, puff)), 0, 0, whole);
    }
    body.fill();
    rim.drawImage(body.canvas, 0, 0, 1920, high / scale);
    rim.globalCompositeOperation = "destination-out";
    rim.filter = `blur(${scale * 3}px)`;
    rim.drawImage(body.canvas, 0, -6, 1920, high / scale);
    rim.filter = body.filter = "none";
    const [first, last] = [Math.min(...banks.map(([, row]) => row)) - 40, Math.max(...banks.map(([, row]) => row)) + 20];
    for (const [context, tones, shown] of [[body, bodies, 0.86], [rim, rims, 1]] as const) {
        const fade = context.createLinearGradient(0, first, 0, last);
        tones.forEach((tone, at) => fade.addColorStop(at / (tones.length - 1), tone));
        context.globalCompositeOperation = "source-in";
        context.fillStyle = fade;
        context.fillRect(0, 0, 1920, high / scale);
        own.globalAlpha = shown;
        own.drawImage(context.canvas, 0, 0, 1920, high / scale);
        context.canvas.width = 0;
    }
    own.globalAlpha = 1;
};

export const paintDusk = (own: Paint, dusk: Dusk): void => {
    const { bands, end, glow: [sunX, sunRow, reach], shade, moon, star, clear, seed = 77 } = dusk;
    const [sky, side] = [own.createLinearGradient(0, 0, 0, end), own.createLinearGradient(sunX, 0, sunX < 960 ? 1920 : 0, 0)];
    for (const [at, tone] of bands) sky.addColorStop(at, tone);
    for (const [at, shown] of [[0, 0], [1, 0.5]]) side.addColorStop(at, alpha(shade, shown));
    for (const fill of [sky, side]) {
        own.fillStyle = fill;
        own.fillRect(0, 0, 1920, end + 140);
    }
    own.save();
    own.translate(sunX, sunRow);
    own.scale(1.7, 1);
    for (const [share, tone] of [[1, "#ff9a4e"], [0.49, "#ffd387"]] as const) { own.globalAlpha = 0.9; drawGlow(own, 0, 0, reach * share, tone); }
    own.restore();
    const random = seeded(seed);
    for (let spark = 0; spark < 330; spark++) {
        const [px, row] = [random() * 1920, 58 + random() ** 1.5 * end * 0.6];
        const shown = (1 - smooth(end * 0.23, end * 0.7, row + Math.max(0, 700 - Math.abs(px - sunX)) * 0.14)) * between(random, 0.3, 1);
        if (shown < 0.06 || (clear && Math.hypot((px - clear[0]) / 130, (row - clear[1]) / 30) < 1)) continue;
        own.globalAlpha = shown;
        own.fillStyle = ["#fff3d8", "#cfdcff", "#f2ecff"][spark % 3];
        own.beginPath();
        own.arc(px, row, spark % 21 ? between(random, 0.5, 1.2) : 1.9, 0, whole);
        own.fill();
        if (spark % 21 === 0) drawGlow(own, px, row, 11, "#cfdcff");
    }
    own.globalAlpha = 1;
    paintBanks(own, dusk);
    if (moon) {
        const [px, row, wide] = moon;
        own.fillStyle = "#ffe9c0";
        own.beginPath();
        own.arc(px, row, wide, 0.2, 3.5);
        own.arc(px + wide * 0.27, row - wide * 0.33, wide * 0.94, 3.3, 0.42, true);
        own.fill();
        own.globalAlpha = 0.5;
        drawGlow(own, px + 2, row + 4, wide * 3, "#ffcf9a");
        own.globalAlpha = 1;
    }
    if (star) {
        drawGlow(own, ...star, 22, "#fff3d8");
        own.fillStyle = "#fffaf0";
        own.beginPath();
        own.arc(...star, 2.8, 0, whole);
        own.fill();
    }
};

import { clamp } from "../Geometry.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { noteThing } from "./Light.ts";
import type { Vec } from "./Mould.ts";
import { lumps } from "./Mould.ts";

type Paint = CanvasRenderingContext2D;
export type Smoke = string | readonly [lit: string, shaded: string];
export const steam: Smoke = ["#ffffff", "#c3cddb"];

const variants = 4;
const curl = (x: number, y: number, z: number): number => 1.1 * lumps(x, y, z) + 0.55 * lumps(x * 2.1, y * 2.1, z + 9.3) + 0.22 * lumps(x * 4.3, y * 4.3, z + 4.7);
const shapes = new Map<string, readonly [wide: number, high: number, clear: Float32Array, light: Float32Array]>();
const shapeOf = (isBank: boolean, variant: number): readonly [wide: number, high: number, clear: Float32Array, light: Float32Array] => {
    const key = `${isBank} ${variant}`;
    const known = shapes.get(key);
    if (known) return known;
    const [wide, high] = isBank ? [336, 112] : [112, 112];
    const [thick, clear, light] = [0, 1, 2].map(() => new Float32Array(wide * high));
    const long = wide / high;
    for (let row = 0; row < high; row++) for (let column = 0; column < wide; column++) {
        const [x, y] = [((column + 0.5) / wide) * 2 - 1, ((row + 0.5) / high) * 2 - 1];
        const [alongX, alongY] = [x * long * (isBank ? 0.62 : 1), y];
        const [bentX, bentY] = [alongX + 0.36 * lumps(alongX * 1.5, alongY * 1.5, variant + 0.5), alongY + 0.36 * lumps(alongX * 1.5 + 9, alongY * 1.5, variant + 0.5)];
        const out = isBank ? Math.hypot(Math.abs(x) ** 1.7, y * 1.08) : Math.hypot(x, y);
        const deep = (isBank ? 1 : 0.86) - out + 0.62 * curl(bentX * 1.7, bentY * 1.7, variant * 3.1 + 0.3);
        thick[row * wide + column] = deep;
        clear[row * wide + column] = smooth(-0.06, isBank ? 0.85 : 0.62, deep) * (1 - smooth(0.72, 1, out));
    }
    const at = (column: number, row: number): number => thick[clamp(row, 0, high - 1) * wide + clamp(column, 0, wide - 1)];
    for (let row = 0; row < high; row++) for (let column = 0; column < wide; column++) {
        const here = at(column, row);
        light[row * wide + column] = clamp(0.6 + 0.62 * (here - at(column - 4, row - 6)) + 0.42 * (here - at(column - 11, row - 16)) - 0.16 * ((row / high) * 2 - 1), 0, 1);
    }
    const made = [wide, high, clear, light] as const;
    shapes.set(key, made);
    return made;
};

export const readySmoke = (): void => {
    for (let variant = 0; variant < variants; variant++) shapeOf(false, variant);
};

const pictures = new Map<string, OffscreenCanvas>();
const [glare, gloom]: readonly Vec[] = [[1, 1, 1], [0.16, 0.13, 0.22]];
const tonesOf = (smoke: Smoke): readonly Vec[] => (typeof smoke === "string" ? [blend(colourOf(smoke), glare, 0.22), blend(colourOf(smoke), gloom, 0.36)] : smoke.map(colourOf));
const pictureOf = (isBank: boolean, variant: number, smoke: Smoke): OffscreenCanvas => {
    const key = `${isBank} ${variant} ${smoke}`;
    const known = pictures.get(key);
    if (known) return known;
    const [wide, high, clear, light] = shapeOf(isBank, variant);
    const sheet = new OffscreenCanvas(wide, high);
    const context = sheet.getContext("2d")!;
    const picture = context.createImageData(wide, high);
    const { data } = picture;
    const [bright, dark] = tonesOf(smoke);
    for (let dot = 0; dot < clear.length; dot++) {
        for (let part = 0; part < 3; part++) data[dot * 4 + part] = 255 * (dark[part] + (bright[part] - dark[part]) * light[dot]);
        data[dot * 4 + 3] = 255 * clear[dot];
    }
    context.putImageData(picture, 0, 0);
    pictures.set(key, sheet);
    return sheet;
};

export const drawPuff = (context: Paint, tones: Smoke, variant: number, x: number, y: number, reach: number, turn = 0): void => {
    noteThing(context, x, y, reach, reach);
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.drawImage(pictureOf(false, variant % variants, tones), -reach, -reach, reach * 2, reach * 2);
    context.restore();
};
export const drawBank = (context: Paint, tones: Smoke, variant: number, x: number, y: number, wide: number, high: number): void => context.drawImage(pictureOf(true, variant % variants, tones), x - wide / 2, y - high / 2, wide, high);

export const drawPlume = (context: Paint, tones: Smoke, x: number, y: number, now: number, size: number, { strong = 0.8, wind = 1, count = 8, takes = 5200 } = {}): void => {
    const base = context.globalAlpha;
    for (let puff = 0; puff < count; puff++) {
        const along = now / takes + puff / count;
        const [age, seed] = [along % 1, puff + Math.floor(along) * count];
        context.globalAlpha = base * strong * smooth(0, 0.14, age) * (1 - age) ** 1.25;
        drawPuff(context, tones, seed, x + (5 * Math.sin(age * 5 + seed * 2.4) + wind * 46 * age ** 1.5) * size, y - 128 * size * (1 - (1 - age) ** 1.25), (11 + 34 * age ** 0.8) * size, 0.7 * Math.sin(seed * 1.7) + 0.5 * age);
    }
    context.globalAlpha = base;
};
export const drawPoof = (context: Paint, tones: Smoke, x: number, y: number, reach: number, share: number, strong = 0.9): void => {
    if (share <= 0 || share >= 1) return;
    const [gone, base] = [1 - (1 - share) ** 4, context.globalAlpha];
    context.globalAlpha = base * strong * smooth(0, 0.05, share) * (1 - share) ** 1.1;
    for (let puff = 0; puff < 11; puff++) {
        const [turn, far] = [puff * 2.4, (puff ? 0.3 + 0.5 * ((puff * 0.618) % 1) : 0) * reach * gone];
        drawPuff(context, tones, puff, x + Math.cos(turn) * far, y + Math.sin(turn) * far - 0.4 * reach * share, reach * (0.24 + 0.36 * gone) * (0.8 + 0.5 * ((puff * 0.37) % 1)), turn + share * 0.8);
    }
    context.globalAlpha = base;
};

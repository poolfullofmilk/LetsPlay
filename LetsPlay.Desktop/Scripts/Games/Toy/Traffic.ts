import { drawGlow, drawStill } from "../Theme.ts";
import { gloss } from "./Clay.ts";
import { colourOf } from "./Isle.ts";
import { lightUp } from "./Light.ts";
import type { Mould, Skin } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { hulled, softly, wheeled } from "./Outdoors.ts";
import { brass, facade, formed, iron, lit, luck, whole } from "./Props.ts";
import { drawToy } from "./Toys.ts";
import type { Wanted } from "./Toys.ts";

export type Vehicle = "bus" | "cab" | "van" | "float";

const glass: Skin = { kind: "glass", colour: "#2c3a4c" };
const under = gloss("#1f2029");
const cream = gloss("#a89672");
const coats: { [vehicle in Vehicle]: readonly string[] } = { bus: ["#7a1f2e", "#6a2233"], cab: ["#24252f", "#2a3148", "#38293a", "#27382f"], van: ["#9d8c6c", "#8a8172", "#93795c"], float: ["#6d8284", "#8a8570"] };
const halves: { [vehicle in Vehicle]: number } = { bus: 19.4, cab: 30.6, van: 23, float: 23 };

const head = (mould: Mould, x: number, y: number, z: number, hair: string, size = 1): void => {
    mould.ball({ kind: "clay", colour: "#c08a68" }, x, y, z, 3.2 * size, 1.6, 3.6 * size);
    mould.ball({ kind: "clay", colour: hair }, x, y + 0.1, z + 1.8 * size, 3.5 * size, 1.7, 2.3 * size);
};
const hairs = ["#3a2a26", "#6b4630", "#8f8478", "#a8763f", "#2a2630"];
const beamed = (mould: Mould, front: number, half: number, z: number): void => {
    for (const side of [-1, 1]) {
        mould.ball(lit("#ffe2a0", 0.75), front - 1.6, side * (half - 6), z, 2.6, 4.2, 3.6);
        mould.ball(lit("#d8302c", 0.5), 2 - front, side * (half - 5), z, 2.2, 3.6, 3);
    }
};
const band = (mould: Mould, skin: Skin, from: number, to: number, y: number, low: number, high: number, round = 1): void => mould.box(skin, (from + to) / 2, y, low, to - from, 1.6, high, round);

const bus = (mould: Mould, wide: number, coat: string, seed: number): void => {
    const [half, end, body] = [halves.bus, wide / 2, gloss(coat)];
    hulled(mould, under, softly([[-end + 3, -2], [-end + 3, -12], [end - 3, -12], [end - 3, -2]], 2), half - 1.4, 1);
    hulled(mould, body, softly([[-end, -5], [-end, -46], [end, -46], [end, -5]], [2, 7, 9, 3]), half, 3.4);
    const [roof, hatchway] = [["#93505a", "#6f2f3a"], ["#a39884", "#7d7364"], ["#74707c", "#565360"]][seed % 3];
    mould.box(gloss(roof), 0, 0, 45.4, wide - 20, half * 2 - 12, 1.4, 0.6);
    for (let hatch = 0; hatch < 3; hatch++) mould.box(gloss(hatchway), (hatch - 1) * wide * 0.29, 0, 46, 15, 13, 2, 0.9);
    const windows = Math.round((wide - 58) / 23);
    const pitch = (wide - 58) / windows;
    for (let place = 0; place < windows; place++) {
        const x = -end + 27 + (place + 0.5) * pitch;
        band(mould, lit("#e6ad62", 0.26), x - pitch / 2 + 2, x + pitch / 2 - 2, half, 14, 10.4);
        if (luck(seed, place) < 0.62) head(mould, x + (luck(place, seed) - 0.5) * 6, half + 0.8, 17.6, hairs[Math.floor(luck(seed + 3, place) * 4.9)]);
    }
    for (let place = 0; place < windows + 2; place++) {
        const at = (wide - 14) / (windows + 2);
        const x = -end + 7 + (place + 0.5) * at;
        band(mould, lit("#d99f5c", 0.2), x - at / 2 + 1.8, x + at / 2 - 1.8, half, 32.4, 9.4);
        if (luck(seed + 6, place) < 0.5) head(mould, x + (luck(place + 4, seed) - 0.5) * 6, half + 0.8, 35.4, hairs[Math.floor(luck(seed + 8, place) * 4.9)]);
    }
    band(mould, cream, -end + 2, end - 2, half + 0.2, 28.2, 2.4);
    band(mould, gloss("#c0ab80"), -wide * 0.2, wide * 0.16, half + 0.7, 25.6, 6.4);
    for (let blot = 0; blot < 5; blot++) band(mould, gloss(["#7a1f2e", "#2f4f6e", "#4f6a4a"][(blot + seed) % 3]), -wide * 0.16 + blot * wide * 0.063, -wide * 0.125 + blot * wide * 0.063, half + 1.2, 27.4, 2.8);
    band(mould, lit("#b9753f", 0.16), -end + 4, -end + 21, half + 0.2, 7, 18);
    mould.box({ kind: "metal", colour: "#d9c48c" }, -end + 21, half + 1, 7, 1.5, 1.5, 18, 0.6);
    mould.ball({ kind: "cloth", colour: "#39496b" }, -end + 12, half + 0.6, 12, 4.4, 2, 6);
    head(mould, -end + 12, half + 1, 20, "#2a2630");
    band(mould, glass, end - 23, end - 5, half + 0.2, 14, 10);
    head(mould, end - 14, half + 0.8, 17.6, "#262b3c");
    for (const x of [-wide * 0.27, wide * 0.31]) for (const side of [-1, 1]) wheeled(mould, x, side * (half - 1.6), 9.4, 5, gloss("#8d3240"));
    beamed(mould, end, half, 9);
};

const cab = (mould: Mould, wide: number, coat: string, seed: number): void => {
    const [half, end, body] = [halves.cab, wide / 2, gloss(coat)];
    const long = (share: number) => wide * share;
    hulled(mould, under, softly([[-end + 5, -2], [-end + 5, -8], [end - 5, -8], [end - 5, -2]], 2), half - 4, 1);
    hulled(mould, body, softly([[-end + 2, -5], [-end + 2, -14], [-long(0.4), -21], [long(0.13), -21], [long(0.16), -24], [end - 15, -22], [end - 3, -16], [end - 3, -5]], [2, 6, 5, 1, 3, 8, 5, 2]), 17, 4);
    hulled(mould, glass, softly([[-long(0.4), -20], [-long(0.35), -33], [long(0.07), -33], [long(0.15), -20]], [2, 4, 4, 2]), 15.6, 2.4);
    hulled(mould, body, softly([[-long(0.37), -30.6], [-long(0.35), -35.4], [long(0.065), -35.4], [long(0.095), -30.6]], [1.6, 4, 4, 1.6]), 16.8, 2.6);
    const wings = [softly([[-end, -4], [-end, -11], [-end + 7, -17.4], [-long(0.19), -17.4], [-long(0.1), -7], [-long(0.1), -4]], [2, 4, 7, 9, 3, 1]), softly([[long(0.09), -4], [long(0.09), -7], [long(0.19), -17.4], [end - 7, -17.4], [end, -11], [end, -4]], [1, 3, 9, 7, 4, 2])];
    for (const side of [-1, 1]) {
        for (const wing of wings) mould.within(sized(1, side, 1), () => facade(mould, 0, 0, 0, () => mould.slab(body, [wing], half - 15, 15, 5, 4)));
        mould.box(body, 0, side * (half - 6), 4, long(0.24), 11, 3.4, 1.4);
        for (const [x, tilt] of [[-long(0.375), 2], [-long(0.13), 0], [long(0.115), -3]]) mould.tube(body, [[x, side * 16, 20], [x + tilt, side * 15.6, 32]], 1.7, 7);
        for (const x of [-long(0.3), long(0.31)]) wheeled(mould, x, side * (half - 2), 8.8, 5);
        mould.box(gloss("#4a4c5a"), long(0.3), side * 5, 23, long(0.2), 1.2, 0.8, 0.3);
        mould.ball(lit("#ffe2a0", 0.75), end - 3, side * 21, 14, 3, 4.6, 4);
        mould.ball(lit("#d8302c", 0.5), 2 - end, side * 22, 11, 2.2, 3.8, 3.2);
    }
    head(mould, -long(0.24), 14.6, 25.4, hairs[seed % 5], 1.1);
    head(mould, long(0.02), 14.6, 25.4, "#5a4a3c", 1.1);
    mould.box({ kind: "metal", colour: "#8f93a2" }, 0, 17.6, 15, long(0.26), 1, 1.2, 0.5);
    mould.box({ kind: "metal", colour: "#a5a8b4" }, end - 1.6, 0, 5, 3, half * 2 - 10, 3, 1);
    mould.box({ kind: "metal", colour: "#8f93a2" }, end - 3.6, 0, 7, 3, 15, 11, 1.6);
    mould.box(lit("#ffa63a", 0.6), long(0.03), 0, 34.6, 8, 20, 4.4, 1.6);
};

const emblem = (mould: Mould, seed: number): void => {
    mould.lathe(gloss(["#7d5a34", "#3a5a58", "#6a3a44"][seed % 3]), 0, 0, 0, eased([[0, 1], [11, 1], [11.6, 0]], [0, 0.6, 0]), 30);
    if (seed % 3 === 0) { mould.ball({ kind: "clay", colour: "#c98f4a" }, 0, 1, 1, 8, 4.8, 2.4); for (const x of [-3.6, 0, 3.6]) mould.box({ kind: "clay", colour: "#e6c48c" }, x, 0, 2.8, 1.2, 5, 0.8, 0.3); }
    else if (seed % 3 === 1) { mould.ball(gloss("#b7b49c"), -1, 0, 1, 7, 3.8, 1.8); mould.slab(gloss("#b7b49c"), [[[5, 0], [10, -4], [10, 4]]], 0.8, 1.4, 0.5); mould.ball(under, -4.6, -0.8, 2.6, 0.8); }
    else for (let petal = 0; petal < 6; petal++) mould.ball(gloss(petal ? "#c9a5a0" : "#cba34e"), petal ? Math.cos(petal * 1.257) * 4.8 : 0, petal ? Math.sin(petal * 1.257) * 4.8 : 0, 1.4, 3.2, 3.2, 1.4);
};
const van = (mould: Mould, wide: number, coat: string, seed: number): void => {
    const [half, end, body, trim] = [halves.van, wide / 2, gloss(coat), gloss(["#7d5a34", "#3a5a58", "#6a3a44"][seed % 3])];
    hulled(mould, under, softly([[-end + 3, -2], [-end + 3, -10], [end - 4, -10], [end - 4, -2]], 2), half - 2, 1);
    hulled(mould, body, softly([[-end, -5], [-end, -37], [end - 9, -37], [end - 0.8, -23], [end, -5]], [2, 5, 6, 6, 3]), half, 3.4);
    facade(mould, 0, 0, 0, () => mould.slab(glass, [[[end - 7.4, -35.6], [end - 1.2, -25], [end - 3.4, -24], [end - 9.6, -34.6]]], 5 - half, half * 2 - 10, 0.6));
    facade(mould, 0, half - 1, 0, () => mould.slab(glass, [softly([[end - 36, -20], [end - 36, -31], [end - 13, -31], [end - 7, -20]], 1.8)], 0, 1.6, 0.5));
    head(mould, end - 23, half + 0.8, 24, hairs[(seed + 2) % 5]);
    for (const x of [end - 41, end - 5]) band(mould, under, x - 0.4, x + 0.4, half - 0.2, 8, 22, 0.3);
    band(mould, trim, -end + 2, end - 2, half + 0.1, 7, 5);
    for (let rib = 0; rib < 5; rib++) mould.box(gloss("#b5a688"), -end + 12 + (rib * (wide - 48)) / 4, 0, 36.4, 3, half * 2 - 9, 1.3, 0.6);
    mould.box(trim, end - 24, 0, 36.4, 12, half * 2 - 14, 2.4, 1);
    facade(mould, -wide * 0.12, half, 23, () => emblem(mould, seed));
    for (const x of [-wide * 0.31, wide * 0.31]) for (const side of [-1, 1]) wheeled(mould, x, side * (half - 1.8), 8.8, 5);
    beamed(mould, end, half - 1, 12.4);
};

const float = (mould: Mould, wide: number, coat: string, seed: number): void => {
    const [half, end, body] = [halves.float, wide / 2, gloss(coat)];
    const wall = wide * 0.22;
    hulled(mould, body, softly([[-end, -5], [-end, -12], [end - 4, -12], [end - 4, -5]], 2), half, 2);
    hulled(mould, body, softly([[wall, -5], [wall, -33], [wide * 0.4, -33], [end - 1, -17], [end, -5]], [1, 2, 8, 4, 2]), half - 0.6, 3.4);
    facade(mould, 0, 0, 0, () => mould.slab(glass, [[[wide * 0.415, -31.6], [end - 4, -18.6], [end - 6, -17.6], [wide * 0.395, -30.6]]], 5 - half, half * 2 - 10, 0.6));
    facade(mould, 0, half - 1, 0, () => mould.slab(glass, [softly([[wall + 7, -18], [wall + 7, -30], [wide * 0.39, -30], [wide * 0.44, -18]], 1.8)], 0, 1.6, 0.5));
    head(mould, wall + 17, half + 0.8, 22, hairs[seed % 5]);
    const crates = Math.floor((wall + end - 8) / 18);
    for (let crate = 0; crate < crates; crate++) for (let row = 0; row < 2; row++) {
        const x = -end + 5 + ((crate + 0.5) * (wall + end - 8)) / crates;
        mould.box({ kind: "wood", colour: ["#7a5a3c", "#6b5a4a", "#80654a"][(crate + row) % 3] }, x, half - 9, 11.4 + row * 10, 16, 15, 7.4, 1);
        for (let bottle = 0; bottle < 4; bottle++) mould.ball({ kind: "enamel", colour: "#c4c1b4" }, x + (bottle - 1.5) * 3.8, half - 3.4, 18.6 + row * 10, 1.7, 1.7, 2.6);
    }
    hulled(mould, gloss("#b3aa90"), softly([[-end, -34], [-end, -37], [wall + 4, -37], [wall + 4, -34]], 1.2), half, 1.4);
    mould.box(gloss(coat), (wall - end) / 2, 0, 36.6, wall + end - 14, half * 2 - 10, 1.2, 0.5);
    for (const x of [-end + 2, (wall - end) / 2]) mould.box(gloss("#b3aa90"), x, half - 1.6, 11, 2, 2, 24, 0.7);
    for (const x of [-wide * 0.3, wide * 0.33]) for (const side of [-1, 1]) wheeled(mould, x, side * (half - 1.8), 7.6, 5, gloss("#b3aa90"));
    beamed(mould, end, half - 1, 10);
};

const builds = { bus, cab, van, float };

export const vehicleToy = (kind: Vehicle, wide: number, seed: number, way: 1 | -1): Wanted => ({
    key: `traffic ${kind} ${wide} ${seed} ${way}`,
    box: [wide + 70, 140, 28 - halves[kind], 8],
    build: (toys) => toys.loose.within(sized(way, 1, 1), () => builds[kind](toys.loose, wide, coats[kind][seed % coats[kind].length], seed)),
});
export const drawVehicle = (context: CanvasRenderingContext2D, kind: Vehicle, seed: number, { x, y, width }: { x: number; y: number; width: number }, way: 1 | -1): boolean => {
    const wide = Math.round(width / 10) * 10;
    const { key, box, build } = vehicleToy(kind, wide, seed, way);
    context.save();
    context.translate(x + width / 2, y + 72 - halves[kind]);
    context.scale(width / wide, 1);
    const isDrawn = drawToy(context, key, 0, 0, box, build, { steady: true });
    context.restore();
    return isDrawn;
};
export const drawBeams = (context: CanvasRenderingContext2D, width: number): void => {
    drawStill(context, "traffic tail", [-6, 0, 60, 88], (still) => { for (const side of [-1, 1]) drawGlow(still, 0, side * 15, 28, "#8f1f1c"); });
    context.translate(width, 0);
    lightUp(context, [-24, 0, 40], 520, "#ffdca0", 3, [0, 0.4]);
    drawStill(context, "traffic beam", [104, 0, 248, 92], (still) => {
        for (const side of [-1, 1]) for (let step = 0; step < 18; step++) {
            const far = (step / 17) ** 1.2;
            still.save();
            still.globalAlpha *= 0.44 * (1 - far) ** 1.2;
            drawGlow(still, far * 180 - 104, side * (15 + far * 5), 14 + far * 24, "#ffd596");
            still.restore();
        }
    });
};

export const canopy = (mould: Mould, reach: number, z: number, tones: readonly string[], panels: number, drop: number): void => {
    const colours = tones.map(colourOf);
    formed(mould, "enamel", panels * 7, 10, (around, down) => { const [turn, inner] = [around * whole, Math.abs(((around * panels) % 1) - 0.5)]; const out = down * reach * (0.94 + 0.12 * inner); return [Math.cos(turn) * out, Math.sin(turn) * out, z - reach * drop * down ** 2 + 0.04 * reach * down * (inner - 0.5)]; }, (around) => colours[Math.floor(around * panels + 0.001) % colours.length]);
    mould.ball(brass, 0, 0, z + 1, 1.6, 1.6, 2.6);
};
const rainwear = [["#28324a", "#46536e"], ["#4a2632", "#74404a"], ["#3c3c30", "#66664c"], ["#362c3e", "#4a3e54"], ["#25403f", "#8a7858"]] as const;
export const passerBy = (look: number, step: 1 | -1, way: 1 | -1): Wanted => ({
    key: `traffic passer ${look} ${step} ${way}`,
    box: [130, 104, 14],
    build: ({ loose }) => loose.within(sized(way, 1, 1), () => {
        const [coat, shade] = rainwear[look];
        for (const side of [-1, 1]) loose.within(moved(side * step * 5, side * 2.6, 0), () => { loose.tube({ kind: "cloth", colour: "#2b2a36" }, [[-side * step * 4, 0, 14], [0, 0, 2]], 2.3, 8); loose.ball(gloss("#2a2226"), 1.4, 0, 1.6, 3.6, 2.2, 1.8); });
        loose.lathe({ kind: "cloth", colour: coat }, 0, 0, 10, eased([[8, 0], [7.4, 4], [5, 18], [3, 21], [0, 21]], [0, 1, 3, 1, 0]), 22);
        loose.ball({ kind: "clay", colour: "#c08a68" }, 0.6, 0, 35, 4.4);
        loose.tube(iron, [[4, 2, 26], [3, 1, 52]], 0.8, 6);
        loose.within(placed(moved(3, 1, 0), spun(0.1, 1)), () => canopy(loose, 19, 53, [coat, shade], 8, 0.46));
    }),
});

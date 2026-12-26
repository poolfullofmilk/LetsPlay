import { drawIcon } from "../Icons.ts";
import { block, disc, line, ring, shade, shape } from "../Scenery.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { alpha, colours, domed, drawGem, font, shadeOf } from "../Theme.ts";
import { steady } from "../Toon.ts";
import { flicker, lightUp } from "../Toy/Light.ts";
import { drawPuff } from "../Toy/Smoke.ts";
import { hasToys } from "../Toy/Toys.ts";
import { drawStill } from "../Toy/TrailProps.ts";

export const white = "#ffffff";
export const gold = "#ffd24a";
export const red = "#e5484d";
const goldDark = "#8a5a12";
const wood = "#b4763f";
const woodDark = "#6b4226";
const iron = "#4b5872";
const ironDark = "#2a3346";
const steel = "#cfd8e6";
const cream = "#fff3d6";

export const dim = (colour: string, share = 62): string => shadeOf(colour, share / 100);
export const pale = (colour: string, share = 60): string => `color-mix(in srgb, ${colour} ${share}%, white)`;

const arch = (x: number, y: number, wide: number, tall: number, from: number, to: number): Spot[] =>
    Array.from({ length: 11 }, (_, step) => {
        const angle = from + ((to - from) * step) / 10;
        return [x + Math.cos(angle) * wide, y + Math.sin(angle) * tall];
    });

const glove = (context: Paint, skin: string, cuff: string, shut: boolean) => {
    const edge = dim(skin, 55);
    const fingers = shut ? ([[20, -13, 8, 0.5], [25, -4, 8, 0.2], [24, 6, 8, -0.2], [17, 13, 7, -0.6]] as const) : ([[27, -19, 13, -0.55], [35, -7, 15, -0.18], [34, 6, 14, 0.18], [25, 17, 12, 0.55]] as const);
    for (const [colour, more] of [[edge, 2.5], [skin, 0]] as const) {
        for (const [x, y, long, tilt] of fingers) disc(context, colour, x, y, long + more, 6.5 + more, tilt);
        disc(context, colour, shut ? 12 : 6, shut ? 15 : 24, 11 + more, 6 + more, shut ? -0.3 : 1);
        disc(context, colour, 7, 0, 18 + more, 17 + more);
    }
    for (const [x, y] of [[9, -8], [12, 0], [9, 8]]) disc(context, alpha(white, 0.35), x, y, 4, 2);
    block(context, dim(cuff, 55), -20, -17, 17, 34, 7);
    block(context, cuff, -18, -15, 13, 30, 6);
};

const paints = {
    boot: [64, 52, (context) => {
        for (const [x, y, reach, tilt] of [[-19, -13, 13, 0.55], [-18, -5, 12, 0.3], [-14, 2, 9, 0.05]] as const) disc(context, dim(white, 70), x, y + 1.5, reach + 1.5, 5.5, tilt);
        for (const [x, y, reach, tilt] of [[-19, -13, 13, 0.55], [-18, -5, 12, 0.3], [-14, 2, 9, 0.05]] as const) disc(context, white, x, y, reach, 4, tilt);
        for (const [colour, more] of [[goldDark, 2.5], ["#ffb01f", 0]] as const) {
            block(context, colour, -10 - more, -18 - more, 16 + more * 2, 24 + more * 2, 6);
            disc(context, colour, 7, 2, 13 + more, 8 + more);
        }
        block(context, goldDark, -13, 4, 36, 9, 4);
        block(context, cream, -12, 5, 34, 5, 2.5);
        block(context, red, -11, -19, 18, 6, 3);
        disc(context, alpha(white, 0.5), 9, -2, 6, 2.5, 0.2);
    }],
    balloon: [96, 116, (context, colour) => {
        shape(context, dim(colour), [[-8, 47], [8, 47], [0, 35]], 3);
        disc(context, dim(colour, 72), 0, 0, 36, 42);
        disc(context, domed(context, colour, 0, -2, 38), 0, -1, 34, 40);
        disc(context, alpha(white, 0.55), -14, -18, 6, 12, 0.55);
        disc(context, alpha(white, 0.4), -20, 0, 3, 5, 0.2);
    }],
    barrel: [156, 76, (context) => {
        disc(context, ironDark, -50, 0, 9);
        shape(context, ironDark, [[-46, -27], [62, -23], [62, 23], [-46, 27]], 22);
        shape(context, iron, [[-43, -24], [60, -20], [60, 20], [-43, 24]], 20);
        shape(context, pale(iron, 62), [[-38, -18], [58, -15], [58, -7], [-38, -8]], 5);
        for (const along of [-24, 18]) {
            block(context, goldDark, along - 1, -27, 11, 54, 4);
            block(context, gold, along, -26, 8, 52, 3);
        }
        block(context, ironDark, 52, -28, 18, 56, 7);
        block(context, iron, 54, -26, 12, 52, 6);
        block(context, pale(iron, 62), 55, -22, 10, 10, 4);
    }],
    wheel: [64, 64, (context) => {
        disc(context, woodDark, 0, 0, 27);
        disc(context, wood, 0, 0, 23);
        disc(context, woodDark, 0, 0, 17);
        for (let spoke = 0; spoke < 4; spoke++) line(context, wood, 5, [[Math.cos((spoke * Math.PI) / 4) * 18, Math.sin((spoke * Math.PI) / 4) * 18], [-Math.cos((spoke * Math.PI) / 4) * 18, -Math.sin((spoke * Math.PI) / 4) * 18]]);
        disc(context, goldDark, 0, 0, 8);
        disc(context, gold, 0, 0, 6);
    }],
    magnet: [80, 84, (context) => {
        const bow: Spot[] = [[-20, 30], [-20, 8], ...arch(0, -6, 20, 20, Math.PI, Math.PI * 2), [20, 8], [20, 30]];
        line(context, dim(red, 55), 23, bow, "butt");
        line(context, red, 18, bow, "butt");
        line(context, alpha(white, 0.45), 4, arch(0, -6, 25, 25, Math.PI * 1.1, Math.PI * 1.5));
        for (const side of [-1, 1]) {
            block(context, dim(steel, 55), side * 20 - 11.5, 17, 23, 17, 4);
            block(context, steel, side * 20 - 9, 18, 18, 14, 3);
        }
    }],
    machine: [150, 170, (context) => {
        shade(context, 0, 66, 62, 14, 0, 0.35);
        line(context, dim(steel, 60), 8, [[46, 14], [60, 12]]);
        disc(context, dim(red, 55), 0, -46, 42, 30);
        disc(context, "#f4556a", 0, -46, 38, 26);
        block(context, dim(red, 55), -50, -46, 100, 112, 16);
        block(context, "#f4556a", -46, -42, 92, 104, 13);
        block(context, alpha(white, 0.28), -42, -40, 10, 98, 5);
        block(context, goldDark, -42, -34, 84, 58, 10);
        block(context, gold, -40, -32, 80, 54, 9);
        block(context, dim(cream, 80), -35, -27, 70, 44, 6);
        for (const reel of [-1, 0, 1]) block(context, cream, reel * 23 - 10.5, -26, 21, 42, 5);
        block(context, goldDark, -36, 32, 72, 20, 7);
        block(context, dim(goldDark, 45), -31, 36, 62, 12, 5);
        block(context, gold, -54, 58, 108, 13, 6);
    }],
    crate: [104, 96, (context) => {
        shade(context, 0, 34, 46, 12, 0, 0.35);
        block(context, "#5b2a9d", -38, -28, 76, 62, 9);
        block(context, "#8b4fe0", -35, -26, 70, 56, 7);
        block(context, alpha(white, 0.22), -32, -24, 9, 52, 4);
        context.font = font(48, 700);
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = dim("#8b4fe0", 45);
        context.fillText("?", 0, 6);
        context.fillStyle = gold;
        context.fillText("?", 0, 3);
    }],
    lid: [112, 44, (context) => {
        block(context, goldDark, -45, -12, 90, 24, 8);
        block(context, gold, -43, -10, 86, 18, 7);
        block(context, alpha(white, 0.55), -38, -8, 62, 5, 2.5);
    }],
    bubble: [116, 116, (context) => {
        const skin = context.createRadialGradient(-10, -12, 6, 0, 0, 46);
        for (const [share, strength] of [[0, 0.02], [0.62, 0.1], [0.86, 0.3], [1, 0.62]] as const) skin.addColorStop(share, `rgba(96, 176, 255, ${strength})`);
        disc(context, skin, 0, 0, 45);
        ring(context, "rgba(214, 238, 255, 0.95)", 3, 0, 0, 44);
        line(context, alpha(white, 0.9), 6, arch(0, 0, 34, 34, Math.PI * 1.08, Math.PI * 1.42));
        disc(context, alpha(white, 0.9), -10, -35, 4, 3, -0.3);
        line(context, alpha(white, 0.45), 4, arch(0, 0, 35, 35, Math.PI * 0.12, Math.PI * 0.38));
    }],
    heart: [72, 72, (context) => {
        drawIcon(context, "heart", 0, 1.5, 30, "#8f1f33");
        drawIcon(context, "heart", 0, 0, 26.5, colours.danger);
        disc(context, alpha(white, 0.6), -11, -10, 6, 4, -0.7);
    }],
    gem: [68, 60, (context) => drawGem(context, 0, 0, 20)],
    mineOn: [64, 56, (context) => mine(context, true)],
    mineOff: [64, 56, (context) => mine(context, false)],
    peel: [84, 72, (context) => {
        const flaps: (readonly Spot[])[] = [
            [[-4, -14], [-20, -15], [-34, 4], [-37, 17], [-24, 11], [-13, 2], [-2, 2]],
            [[4, -14], [20, -15], [34, 4], [37, 17], [24, 11], [13, 2], [2, 2]],
            [[-9, -10], [-13, 8], [-8, 24], [2, 27], [11, 21], [10, 6], [9, -10]],
        ];
        for (const flap of flaps) shape(context, "#a16207", flap.map(([x, y]) => [x * 1.07, y * 1.07 + 1]), 8);
        for (const [index, flap] of flaps.entries()) {
            shape(context, index === 2 ? "#ffe14d" : "#f6c927", flap, 8);
            const tip = flap[3];
            disc(context, "#7a5a12", tip[0] * 0.97, tip[1] * 0.95, 3.4);
        }
        line(context, alpha(white, 0.65), 3.5, [[-4, -4], [-6, 8], [-3, 18]]);
        line(context, alpha(white, 0.5), 3, [[-12, -9], [-23, -2], [-29, 8]]);
        block(context, "#a16207", -6, -26, 12, 16, 4);
        block(context, "#ffe98a", -4, -24, 8, 13, 3);
    }],
    fork: [72, 96, (context) => {
        const arms: Spot[] = [[-20, -30], [-19, -14], [0, 2], [19, -14], [20, -30]];
        line(context, woodDark, 15, [[0, 0], [0, 38]]);
        line(context, woodDark, 14, arms);
        line(context, wood, 10, [[0, 0], [0, 37]]);
        line(context, wood, 9, arms);
        line(context, pale(wood, 70), 3, [[-2, 6], [-2, 32]]);
        for (const side of [-1, 1]) block(context, red, side * 20 - 7, -29, 14, 7, 3);
    }],
    stone: [36, 36, (context, colour) => {
        disc(context, dim(colour, 50), 0, 0, 12.5, 11.5);
        disc(context, domed(context, colour, 0, 0, 11), 0, -0.5, 10.5, 9.5);
        disc(context, alpha(white, 0.5), -3.5, -4, 4, 3, -0.5);
    }],
    rocket: [76, 116, (context) => {
        for (const side of [-1, 1]) {
            shape(context, dim(red, 55), [[side * 13, 6], [side * 31, 28], [side * 30, 41], [side * 11, 32]], 7);
            shape(context, red, [[side * 13, 9], [side * 28, 29], [side * 27, 37], [side * 11, 30]], 6);
        }
        block(context, ironDark, -11, 32, 22, 11, 4);
        shape(context, "#9aa6ba", [[0, -56], [21, -26], [20, 16], [13, 36], [-13, 36], [-20, 16], [-21, -26]], 18);
        shape(context, "#f7f9fc", [[0, -52], [18, -25], [17, 15], [11, 33], [-11, 33], [-17, 15], [-18, -25]], 16);
        shape(context, "#d4dbe7", [[6, -46], [18, -25], [17, 15], [11, 33], [5, 33]], 9);
        shape(context, red, [[0, -54], [14, -33], [13, -25], [-13, -25], [-14, -33]], 8);
        disc(context, ironDark, 0, -6, 10.5);
        disc(context, "#59c3ff", 0, -6, 7.5);
        disc(context, alpha(white, 0.8), -2.5, -9, 2.8, 2);
        block(context, red, -15, 19, 30, 6, 2);
    }],
    bomb: [92, 100, (context) => {
        line(context, "#7c5a35", 6, [[12, -24], [17, -38], [28, -41]]);
        block(context, ironDark, 2, -29, 18, 13, 4);
        disc(context, "#0c1019", 0, 4, 29);
        disc(context, domed(context, "#333f58", 0, 4, 28), 0, 3, 26.5);
        disc(context, alpha(white, 0.75), -10, -7, 7, 4.5, -0.7);
    }],
    bombHot: [92, 100, (context) => {
        line(context, "#7c5a35", 6, [[12, -24], [17, -38], [28, -41]]);
        block(context, "#7a1420", 2, -29, 18, 13, 4);
        disc(context, "#7a1420", 0, 4, 29);
        disc(context, domed(context, "#f43f3f", 0, 4, 28), 0, 3, 26.5);
        disc(context, alpha(white, 0.85), -10, -7, 7, 4.5, -0.7);
    }],
    cloud: [250, 150, (context) => {
        const puffs = [[-66, 14, 38], [-28, -14, 46], [22, -20, 50], [66, 8, 42], [0, 20, 48]] as const;
        for (const [x, y, reach] of puffs) disc(context, "#1c2437", x, y + 5, reach + 4, (reach + 4) * 0.84);
        for (const [x, y, reach] of puffs) disc(context, "#46536f", x, y, reach, reach * 0.84);
        for (const [x, y, reach] of puffs.slice(0, 4)) disc(context, "#67779a", x - 6, y - reach * 0.3, reach * 0.66, reach * 0.42);
    }],
    ball: [72, 72, (context, colour) => {
        disc(context, dim(colour, 45), 0, 0, 28);
        disc(context, domed(context, colour, 0, 0, 27), 0, 0, 26);
        disc(context, alpha(white, 0.75), -10, -12, 7, 4.5, -0.7);
    }],
    stick: [40, 92, (context, colour) => {
        line(context, "#d9b27a", 4, [[0, 0], [0, 40]]);
        block(context, dim(colour), -9, -26, 18, 36, 6);
        block(context, colour, -7, -24, 14, 32, 5);
        for (const down of [-14, -2]) block(context, white, -7, down, 14, 5, 0);
        shape(context, dim(colour), [[0, -44], [13, -22], [-13, -22]], 5);
        shape(context, gold, [[0, -40], [10, -24], [-10, -24]], 4);
    }],
    glass: [72, 92, (context) => {
        shape(context, "rgba(226, 244, 255, 0.95)", [[-20, -30], [20, -30], [18, -13], [5, 0], [18, 13], [20, 30], [-20, 30], [-18, 13], [-5, 0], [-18, -13]], 9);
        for (const sand of [[[-15, -18], [15, -18], [14, -12], [2, 0], [-2, 0], [-14, -12]], [[-16, 28], [16, 28], [13, 20], [0, 11], [-13, 20]]] satisfies Spot[][]) shape(context, "#f0a02c", sand, 4);
        line(context, "#f0a02c", 2.5, [[0, -3], [0, 16]]);
        line(context, alpha(white, 0.8), 3, [[-13, -25], [-12, -15]]);
        for (const side of [-1, 1]) {
            line(context, woodDark, 5, [[side * 25, -32], [side * 25, 32]]);
            block(context, woodDark, -31, side * 34 - 7, 62, 14, 5);
            block(context, wood, -29, side * 34 - 5, 58, 10, 4);
            block(context, pale(wood, 70), -25, side * 34 - 4, 42, 3, 1.5);
        }
    }],
    pocketHand: [108, 84, (context) => glove(context, "#39435c", "#e6ebf5", false)],
    pocketFist: [108, 84, (context) => glove(context, "#39435c", "#e6ebf5", true)],
    purseHand: [108, 84, (context) => glove(context, "#ffb020", "#7c3aed", false)],
    purseFist: [108, 84, (context) => glove(context, "#ffb020", "#7c3aed", true)],
    thiefHand: [108, 84, (context) => glove(context, "#b14cf0", gold, false)],
    thiefFist: [108, 84, (context) => glove(context, "#b14cf0", gold, true)],
    pipe: [92, 72, (context) => {
        for (const [colour, more] of [[goldDark, 3], [gold, 0]] as const) {
            block(context, colour, -36 - more, -20 - more, 46 + more * 2, 17 + more * 2, 5);
            disc(context, colour, 8, 0, 21 + more);
        }
        block(context, dim(goldDark, 60), -14, -22, 13, 9, 2);
        disc(context, goldDark, 8, 0, 8);
        disc(context, alpha(white, 0.75), 1, -11, 7, 3, -0.4);
        ring(context, steel, 4, 33, 3, 6);
    }],
    saucer: [178, 96, (context) => {
        disc(context, "#1c6f8f", 0, -14, 35, 31);
        disc(context, "#8ff0ff", 0, -14, 31, 27);
        disc(context, alpha(white, 0.8), -11, -26, 9, 5, -0.5);
        disc(context, "#28324a", 0, 9, 80, 25);
        disc(context, "#8b9ab8", 0, 5, 77, 21);
        disc(context, "#cbd6ea", 0, 1, 70, 15);
        disc(context, "#6fe3f5", 0, 26, 26, 6);
    }],
    glint: [44, 44, (context, colour) => {
        for (const [tint, more] of [[colour, 1], [white, 0.6]] as const) shape(context, tint, Array.from({ length: 8 }, (_, corner): Spot => [Math.cos((corner * Math.PI) / 4) * (corner % 2 ? 4.5 : 20) * more, Math.sin((corner * Math.PI) / 4) * (corner % 2 ? 4.5 : 20) * more]), 2);
    }],
    puff: [56, 56, (context, colour) => {
        const soft = context.createRadialGradient(-6, -9, 0, 0, 0, 25);
        for (const [share, tone] of [[0, pale(colour, 78)], [0.55, colour], [1, dim(colour, 88)]] as const) soft.addColorStop(share, tone);
        disc(context, soft, 0, 0, 25);
    }],
    fire: [56, 56, (context) => {
        const heat = context.createRadialGradient(-5, -6, 0, 0, 0, 25);
        for (const [share, tone] of [[0, "#fff8d2"], [0.34, "#ffdc55"], [0.68, "#ff9a2e"], [1, "#f2541d"]] as const) heat.addColorStop(share, tone);
        disc(context, heat, 0, 0, 25);
    }],
} satisfies { [name: string]: readonly [wide: number, tall: number, paint: (context: Paint, colour: string) => void] };

function mine(context: Paint, lit: boolean) {
    disc(context, ironDark, 0, 4, 23, 17);
    for (const [x, y] of [[-21, 2], [21, 2], [-13, -10], [13, -10], [0, -15], [-13, 16], [13, 16]]) disc(context, "#94a3b8", x, y, 4.2);
    disc(context, domed(context, iron, 0, 1, 20), 0, 1, 19, 15);
    disc(context, ironDark, 0, -2, 9, 7);
    disc(context, lit ? "#ff5a5a" : "#8b1d2b", 0, -3, 7, 5.5);
    if (lit) disc(context, alpha(white, 0.85), -2, -5, 2.5, 1.6);
}

type Prop = keyof typeof paints;

export const drawProp = (context: Paint, prop: Prop, x: number, y: number, { size = 1, turn = 0, wide = 1, tall = 1, colour = "" } = {}): void => {
    if (size < 0.03 || Math.abs(tall) < 0.03) return;
    const [across, down, paint] = paints[prop];
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.scale(size * wide, size * tall);
    drawStill(context, `prop ${prop} ${colour}`, [0, 0, across + 8, down + 8], (still) => paint(still, colour));
    context.restore();
};

export const drawFume = (context: Paint, colour: string, kind: number, x: number, y: number, size: number, strength: number): void => {
    if (size <= 0 || strength <= 0) return;
    const base = context.globalAlpha;
    context.globalAlpha = base * Math.min(1, strength);
    if (hasToys()) drawPuff(context, colour, kind, x, y, 36 * size, 0.6 * Math.sin(kind * 2.1));
    else drawProp(context, "puff", x, y, { size, colour });
    context.globalAlpha = base;
};

const paintTrap = (context: Paint, colour: string, shut: number, half: number): void => {
    const angle = (shut * Math.PI) / 2;
    const jaw = (side: number) => {
        const up = side * Math.cos(angle) * 13 - Math.sin(angle) * 24;
        const bow = arch(0, 0, 26, Math.abs(up), Math.PI, up < 0 ? Math.PI * 2 : 0);
        for (const [tone, width] of [[ironDark, 9], [steel, 5]] as const) line(context, tone, width, bow);
        for (let tooth = 0; tooth < 5; tooth++) {
            const [left, top] = bow[1 + tooth * 2];
            shape(context, ironDark, [[left - 6, top + 2], [left, top - 13], [left + 6, top + 2]], 2);
            shape(context, white, [[left - 3.5, top], [left, top - 9.5], [left + 3.5, top]], 1.5);
        }
    };
    if (half < 1) {
        disc(context, ironDark, 0, 0, 30, 13);
        disc(context, dim(colour, 55), 0, 0, 15, 8);
        disc(context, colour, 0, -2, 14, 7);
        jaw(-1);
    }
    if (half > -1) jaw(1);
    for (const side of [-1, 1]) disc(context, iron, side * 28, 0, 5, 6);
};

export const drawTrap = (context: Paint, x: number, y: number, colour: string, shut: number, half = 0): void => {
    const step = Math.round(shut * 5);
    drawStill(context, `trap${half < 0 ? "Back" : half > 0 ? "Front" : ""} ${colour} ${step}`, [x, y, 84, 100], (still) => paintTrap(still, colour, step / 5, half));
};

export const drawBall = (context: Paint, x: number, y: number, colour: string, rolled: number, heading: number): void => {
    drawProp(context, "ball", x, y, { colour });
    for (const [across, off] of [[-0.24, 0.1], [0.2, 0], [0, 0.42]]) {
        const [turn, deep] = [rolled + off * 1.4, Math.sqrt(1 - across * across)];
        const [along, front] = [Math.sin(turn) * deep, Math.cos(turn) * deep];
        if (front < 0.15) continue;
        const spot = [along * Math.cos(heading) - across * Math.sin(heading), along * Math.sin(heading) + across * Math.cos(heading)];
        disc(context, "#0f1522", x + spot[0] * 25, y + spot[1] * 25, 4.8 * Math.max(0.35, front), 4.8, heading);
    }
};

export const drawFlame = (context: Paint, x: number, y: number, turn: number, now: number, size = 1): void => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    const long = size * (30 + 7 * Math.sin(now / 21) + 4 * steady(Math.floor(now / 40)));
    lightUp(context, [0, 16 * size, 20 * size], 240 * Math.min(1.2, size), "#ffa04a", 1.2 * flicker(x));
    for (const [colour, wide, share] of [["#ff7a2f", 11, 1], ["#ffc23d", 7.5, 0.72], ["#fff6c9", 4, 0.42]] as const) shape(context, colour, [[-wide * size, 0], [0, long * share], [wide * size, 0], [0, -5 * size]], 6 * size);
    context.restore();
};

export const drawScroll = (context: Paint, x: number, y: number, open: number): void => {
    context.save();
    context.translate(x, y);
    context.save();
    context.scale(open, 1);
    drawStill(context, "item scroll", [0, 0, 100, 74], (still) => {
        block(still, "#8a5f2c", -46, -29, 92, 58, 4);
        block(still, "#f6e3b4", -44, -27, 88, 54, 3);
    });
    if (open > 0.3) {
        for (const [left, top] of [[-27, 13], [-14, 5], [0, 8]]) disc(context, "#8a5f2c", left, top, 5, 2.8);
        drawStill(context, "item mark", [21, -8, 40, 40], (still) => {
            for (const side of [-1, 1]) line(still, red, 6, [[-9, -9 * side], [9, 9 * side]]);
        });
    }
    context.restore();
    for (const side of [-1, 1]) drawStill(context, "item roller", [side * 46 * open, 0, 30, 90], (still) => {
        block(still, "#8a5f2c", -8, -36, 16, 72, 8);
        block(still, "#e2bd78", -5.5, -33, 11, 66, 5.5);
    });
    context.restore();
};

export const drawMirror = (context: Paint, x: number, y: number): void => {
    drawStill(context, "item pane", [x, y, 66, 90], (still) => {
        disc(still, "#8a5a12", 1, 2, 27, 37);
        disc(still, gold, 0, 0, 25, 35);
        disc(still, "#7cc4f2", 0, 0, 18, 28);
        disc(still, "#c8ebff", -3, -5, 12, 20, 0.2);
        line(still, white, 4, [[-11, 0], [0, -17]]);
        line(still, white, 3, [[-4, 8], [6, -7]]);
    });
};

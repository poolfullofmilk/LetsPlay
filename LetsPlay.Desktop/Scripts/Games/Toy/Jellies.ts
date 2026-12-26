import { mixed } from "./Clay.ts";
import { colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { brass, formed, whole } from "./Props.ts";
import { lean, rise } from "./Stage.ts";
import type { Wanted } from "./Toys.ts";
import { drawToy, keepToys } from "./Toys.ts";

type Lump = readonly [x: number, y: number, up: number, wide: number, deep: number, high: number];

export const flavours = ["#e9627f", "#86c65c", "#f3b04a", "#57acdf", "#ab8bea", "#f4ead8"];
const clear = (colour: string): Skin => ({ kind: "enamel", colour, glow: 0.1 });
const [rose, leaf, honey, sky, plum, milk] = flavours.map(clear);
const pale = flavours.map((tone) => clear(mixed(tone, "#fff4dc", 0.55)));
const night: Skin = { kind: "enamel", colour: "#2c2236" };
const cream: Skin = { kind: "enamel", colour: "#f3e7d2" };
const blush: Skin = { kind: "enamel", colour: "#f08a78" };

const lump = (mould: Mould, skin: Skin, x: number, y: number, wide: number, deep: number, high: number, up = high * 0.86, turn = 0): Lump => {
    mould.within(placed(moved(x, y + rise * up, up), spun(turn)), () => mould.ball(skin, 0, 0, 0, wide, deep, high));
    return [x, y + rise * up, up, wide, deep, high];
};
const atop = ([x, y, up, wide, deep, high]: Lump, atX: number, atY: number): Vec => {
    const [lies, stands, off] = [(atY - y) / deep, up / high, (atX - x) / wide];
    const [slope, steep] = [rise / deep, 1 / high];
    const [square, half] = [slope * slope + steep * steep, lies * slope - stands * steep];
    const z = (Math.sqrt(Math.max(0, half * half - square * (lies * lies + stands * stands + off * off - 1))) - half) / square;
    return [atX, atY + rise * z, z];
};
const eyes = (mould: Mould, on: Lump, x: number, y: number, apart: number, size = 2.8): void => {
    for (const side of [-1, 1]) mould.ball(night, ...atop(on, x + side * apart, y), size);
};
const smile = (mould: Mould, skin: Skin, on: Lump, x: number, y: number, wide: number, drop: number, thick = 1.2): void =>
    mould.tube(skin, Array.from({ length: 9 }, (_, step): Vec => atop(on, x + (step / 4 - 1) * wide, y + drop * (1 - (step / 4 - 1) ** 2))), thick, 7);
const puffed = (mould: Mould, colour: string, rim: (share: number) => Flat, high: number, x = 0, y = 0, foot = 0): ((share: number, out: number) => Vec) => {
    const [tone, bright, dim] = [colourOf(colour), colourOf(mixed(colour, "#ffe2b0", 0.16)), colourOf(mixed(colour, "#5a2050", 0.1))];
    const spot = (share: number, out: number): Vec => {
        const [atX, atY] = rim(share);
        const bend = Math.acos(Math.min(1, out) ** 1.7);
        return [x + atX * out, y + atY * out, foot + high * Math.sin(bend) ** 0.9];
    };
    formed(mould, "enamel", 96, 15, (across, down) => spot(across, Math.cos((down * Math.PI) / 2) ** 0.7), (across, down) => {
        const [atX, atY] = rim(across);
        const side = ((atX + atY) / (Math.hypot(atX, atY) || 1)) * Math.cos((down * Math.PI) / 2) * 0.7;
        const to = side > 0 ? bright : dim;
        return [0, 1, 2].map((part) => tone[part] + (to[part] - tone[part]) * Math.abs(side)) as unknown as Vec;
    }, true, 0.1);
    return spot;
};
const heart = (size: number): ((share: number) => Flat) => (share) => {
    const turn = share * whole;
    return [2.15 * size * 16 * Math.sin(turn) ** 3, size * (-2.05 * (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) - 2)];
};
const starry = (out: number, deep: number): ((share: number) => Flat) => (share) => {
    const turn = share * whole;
    const reach = out - deep + deep * Math.cos(5 * turn) + deep * 0.16 * Math.cos(10 * turn);
    return [Math.sin(turn) * reach, -Math.cos(turn) * reach];
};

const looks: readonly ((mould: Mould) => void)[] = [
    (mould) => {
        for (const side of [-1, 1]) {
            const ear = lump(mould, rose, side * 13.4, -26, 8.4, 8.4, 6.6, 12);
            mould.ball(pale[0], ...atop(ear, side * 13, -26), 4.6, 4.6, 3);
            lump(mould, rose, side * 20, 5, 9.6, 8, 7.4, 9, side * 0.6);
            const foot = lump(mould, rose, side * 13.4, 26, 11, 9.6, 9);
            mould.ball(pale[0], ...atop(foot, side * 13.4, 28), 5.4, 4.8, 2.6);
        }
        const body = lump(mould, rose, 0, 12, 20.5, 19, 14);
        mould.ball(pale[0], ...atop(body, 0, 13), 12, 11, 4);
        const head = lump(mould, rose, 0, -14, 19.4, 16, 14.6, 17);
        const snout = lump(mould, pale[0], 0, -8, 8.4, 6.4, 5.4, 27);
        eyes(mould, head, 0, -17, 8.4);
        mould.ball(night, ...atop(snout, 0, -10.6), 3.2, 2.4, 2.4);
    },
    (mould) => {
        puffed(mould, flavours[1], (share) => {
            const turn = share * whole;
            const off = Math.abs(((turn + 2.75 * Math.PI) % whole) - Math.PI);
            const reach = 28 - 6.5 * Math.sin(2 * turn) - 11 * Math.exp(-((off / 0.5) ** 2));
            return [Math.cos(turn) * reach, Math.sin(turn) * reach];
        }, 20, -3, 5);
    },
    (mould) => {
        mould.within(placed(moved(0, 6, 0), sized(1, lean, lean)), () => {
            const ribbed = (from: number, to: number, over: number) => (across: number, down: number): Vec => {
                const [turn, up] = [across * whole, from + (to - from) * down];
                const out = (32 - 9.4 * Math.sin((up / 34) * 1.45) + over) * (1 + 0.035 * Math.cos(turn * 11)) * (up > 27 ? Math.sqrt(Math.max(0, 1 - ((up - 27) / 7.4) ** 2)) : up < 4 ? 0.9 + 0.025 * up : 1);
                return [Math.cos(turn) * out, Math.sin(turn) * out, up];
            };
            const [tone, burnt] = [colourOf(flavours[2]), colourOf("#a5551f")];
            formed(mould, "enamel", 110, 18, ribbed(0, 31, 0), () => tone, true, 0.1);
            formed(mould, "enamel", 110, 14, (across, down) => ribbed(24 + 3.4 * Math.sin(across * whole * 3 + 1) + 2 * Math.sin(across * whole * 7), 34.3, 1.4)(across, down), () => burnt, true, 0.06);
            mould.ball({ kind: "enamel", colour: "#a5551f", glow: 0.06 }, 0, 0, 33, 8, 8, 1.8);
            mould.ball({ kind: "enamel", colour: "#d23a4c" }, 0, 0, 39, 6.4);
            mould.tube({ kind: "clay", colour: "#7a9a4a" }, curve([0, 0, 44], [1, 0, 52], [6, 0, 55]), 0.9, 6);
        });
    },
    (mould) => {
        for (const [y, turn] of [[-11, -0.72], [11, 0.72]] as const) lump(mould, sky, 27.4, y, 15, 7.4, 5.4, 7, turn);
        lump(mould, sky, -5, -16, 13, 7.6, 5, 9, -0.2);
        lump(mould, sky, 2, 18, 8, 6, 4.4, 5, 0.7);
        const body = lump(mould, sky, -6, 0, 27, 19.4, 15);
        for (const x of [2, 11]) mould.tube(pale[3], [-10, -5, 0, 5, 10].map((y): Vec => atop(body, x + 6 - (y * y) / 17, y)), 1.7, 7);
        const eye = atop(body, -18, -5);
        mould.ball(cream, ...eye, 6, 6, 4.4);
        mould.ball(night, eye[0] - 1, eye[1] + 2.4, eye[2] + 3, 3.2, 3.2, 2.4);
        smile(mould, night, body, -26, 4, 4, 2.4, 1);
    },
    (mould) => {
        for (let petal = 0; petal < 6; petal++) {
            const turn = petal * (whole / 6) + whole / 12;
            const [x, y] = [Math.cos(turn) * 20.6, Math.sin(turn) * 20.6];
            const one = lump(mould, plum, x, y, 15.4, 11.4, 9, 8, turn);
            mould.within(placed(moved(...atop(one, x * 1.06, y * 1.06)), spun(turn)), () => mould.ball(pale[4], 0, 0, 0, 7.4, 3.6, 1.6));
        }
        lump(mould, clear("#ffd668"), 0, 0, 11.4, 11, 7, 20);
    },
    (mould) => {
        for (const side of [-1, 1]) {
            const ear = lump(mould, milk, side * 9.6, -23, 7.4, 14.4, 6, 17, side * 0.2);
            mould.within(placed(moved(...atop(ear, side * 9.8, -23)), spun(side * 0.2)), () => mould.ball(blush, 0, 0, 0, 3.4, 8.4, 2));
            lump(mould, milk, side * 18.4, 9, 7.4, 8, 7, 10, side * 0.6);
            lump(mould, milk, side * 12.4, 28, 11.4, 8.4, 8);
        }
        const body = lump(mould, milk, 0, 16, 19.4, 17, 13.4);
        mould.ball({ kind: "enamel", colour: "#fffaf0", glow: 0.1 }, ...atop(body, 0, 17), 11, 9.4, 3.6);
        const head = lump(mould, milk, 0, -5, 19, 15, 14.6, 18);
        eyes(mould, head, 0, -8, 8.2);
        for (const side of [-1, 1]) mould.ball(blush, ...atop(head, side * 13, -1), 3.6, 2.6, 1.4);
        mould.ball(blush, ...atop(head, 0, -3.4), 3, 2.2, 2.2);
    },
    (mould) => {
        const tone = colourOf(flavours[0]);
        formed(mould, "enamel", 96, 40, (across, down) => {
            const [turn, tip] = [across * whole, (0.5 - down * 0.94) * Math.PI];
            const [flat, up, side, stands] = [Math.cos(tip), Math.sin(tip), Math.cos(turn), Math.sin(turn)];
            let [low, high] = [0, 1.7];
            for (let step = 0; step < 24; step++) {
                const far = (low + high) / 2;
                if ((far * far * (flat * flat + 2.25 * up * up) - 1) ** 3 > far ** 5 * (flat * flat * side * side + 0.1125 * up * up) * (flat * stands) ** 3) high = far;
                else low = far;
            }
            return [low * flat * side * 30, 14 - low * flat * stands * 28, 13 + low * up * 23];
        }, () => tone, true, 0.1);
    },
    (mould) => {
        for (const side of [-1, 1]) lump(mould, leaf, side * 21, 25, 14, 8.4, 6.4, 6, side * 0.2);
        const body = lump(mould, leaf, 0, 13, 24, 16.6, 13);
        mould.ball(pale[1], ...atop(body, 0, 18), 14, 9, 4);
        const head = lump(mould, leaf, 0, -6, 30, 19, 14.6, 16);
        for (const side of [-1, 1]) {
            const eye = lump(mould, leaf, side * 14.4, -23, 10.4, 10, 9, 21);
            mould.ball(cream, ...atop(eye, side * 14.2, -23), 6.8, 6.4, 3.4);
            const [x, y, z] = atop(eye, side * 13.6, -22);
            mould.ball(night, x, y + 1.6, z + 2.4, 3.8, 3.8, 2.4);
            mould.ball(blush, ...atop(head, side * 20, 1), 4, 2.8, 1.4);
        }
        smile(mould, clear("#2f6a2c"), head, 0, -2, 13, 7.4, 1.4);
    },
    (mould) => {
        lump(mould, honey, -29, 1, 12.4, 8, 7, 12, 0.7);
        const body = lump(mould, honey, -5, 13, 27, 18.4, 14.6);
        const head = lump(mould, honey, 11, -13, 17, 16, 15, 22);
        lump(mould, { kind: "enamel", colour: "#e96f2f" }, 29.4, -9.4, 10.4, 5.2, 4.2, 24, 0.12);
        const [x, y, z] = atop(body, -11, 12);
        mould.within(placed(moved(x, y, z), spun(-0.34)), () => mould.ball(pale[2], 0, 0, 0, 14, 8, 4));
        mould.ball(night, ...atop(head, 16, -17), 3);
        mould.ball(blush, ...atop(head, 17, -8), 3.6, 2.6, 1.4);
    },
    (mould) => {
        lump(mould, sky, 24, -5, 8.6, 13, 7, 10, 0.46);
        for (const [x, y, turn] of [[17.4, -22, 0.62], [34, -19.6, -0.62]] as const) lump(mould, sky, x, y, 12, 7, 5.4, 13, turn);
        const body = lump(mould, sky, -5, 8, 29, 20.4, 15.6);
        mould.ball(pale[3], ...atop(body, -9, 21), 19.4, 9, 5);
        mould.ball(night, ...atop(body, -20, 5), 3);
        smile(mould, night, body, -27, 11, 4.4, 3, 1.1);
        mould.ball(blush, ...atop(body, -13, 9.4), 3.8, 2.6, 1.4);
    },
    (mould) => {
        for (const [x, y, up] of [[-16, -13, 9], [0, -15, 9], [16, -13, 9], [-8.6, 2, 13], [8.6, 2, 13], [0, 17, 11], [0, -3, 20]] as const) lump(mould, plum, x, y, 12, 11.6, 11, up);
        mould.tube({ kind: "wood", colour: "#8a6a3e", along: 2 }, curve([0, -14, 14], [1, -26, 20], [6, -24, 28]), (share) => 2.4 - share * 0.6, 8);
        for (const [x, y, turn] of [[12, -28, 0.42], [-9, -29, -0.5]] as const) lump(mould, clear("#6fb457"), x, y, 11, 6, 2.6, 17, turn);
    },
    (mould) => {
        puffed(mould, flavours[5], (share) => {
            const [across, along] = [Math.sin(share * whole), -Math.cos(share * whole)];
            const power = along > 0 ? 5 : 2.2;
            const reach = (Math.abs(across / 27) ** power + Math.abs(along / 33) ** power) ** (-1 / power);
            const [x, y] = [across * reach, along * reach];
            return [x, y > 20 ? y + 4.6 * Math.cos((x / 27) * Math.PI * 3) * ((y - 20) / 13) : y];
        }, 19, 0, 5);
        const face: Lump = [0, 4, 0, 31, 36, 20];
        for (const side of [-1, 1]) {
            mould.ball(night, ...atop(face, side * 8.6, -11), 3.6, 4.6, 2.6);
            mould.ball(blush, ...atop(face, side * 16, -2), 3.8, 2.8, 1.4);
        }
        mould.ball(night, ...atop(face, 0, 0), 3.6, 4.4, 2);
    },
    (mould) => {
        const spot = puffed(mould, flavours[0], (share) => {
            const turn = share * whole;
            return [30 * Math.sin(turn) * (1 + 0.27 * Math.cos(turn)), 4 - 30.4 * Math.cos(turn)];
        }, 19, 0, 7);
        for (const [share, out] of [[0.38, 0.72], [0.5, 0.74], [0.62, 0.72], [0.32, 0.44], [0.68, 0.44], [0.44, 0.4], [0.56, 0.42], [0.22, 0.72], [0.78, 0.72], [0.28, 0.9], [0.72, 0.9], [0.5, 0.14]] as const) mould.ball(pale[2], ...spot(share, out), 1.7, 2.6, 1.5);
        for (let part = 0; part < 6; part++) {
            const turn = -Math.PI / 2 + (part - 2.5) * 0.92;
            lump(mould, clear("#6fb457"), Math.cos(turn) * 11, -20 + Math.sin(turn) * 7.4, 11.4, 4.6, 2.8, 17, turn);
        }
        mould.tube(clear("#6fb457"), curve([0, -8, 18], [0, -12, 24], [4, -14, 30]), 2, 8);
    },
    (mould) => {
        mould.tube(clear("#6fb457"), curve([0, 8, 9], [-2, 27, 11], [7, 44, 7], 10), (share) => 2.4 + share, 9);
        for (let part = 0; part < 4; part++) mould.within(placed(moved(0, 5.4, 0), spun((part * whole) / 4 + whole / 8), moved(0, -17.4), spun(0)), () => void puffed(mould, flavours[1], heart(0.53), 12));
        lump(mould, pale[1], 0, 0, 4, 4, 2.6, 8);
    },
    (mould) => {
        puffed(mould, flavours[2], starry(38, 8.4), 18, 0, 8);
        const face: Lump = [0, 8, 0, 34, 34, 18];
        for (const side of [-1, 1]) {
            mould.ball(night, ...atop(face, side * 8.6, -4), 3);
            mould.ball(blush, ...atop(face, side * 15, 3), 3.8, 2.8, 1.4);
        }
        smile(mould, night, face, 0, 3, 5.4, 4, 1.3);
    },
    (mould) => {
        puffed(mould, flavours[3], (share) => {
            const turn = share * whole;
            return [37 * Math.sin(turn) * Math.abs(Math.sin(turn / 2)) ** 1.3, -1 - 36 * Math.cos(turn)];
        }, 19, 0, 7);
        const face: Lump = [0, 16, 0, 30, 26, 19];
        for (const side of [-1, 1]) {
            mould.ball(night, ...atop(face, side * 8, 5), 3);
            mould.ball(blush, ...atop(face, side * 14.6, 11), 3.8, 2.8, 1.4);
        }
        smile(mould, night, face, 0, 11, 5, 4, 1.3);
    },
    (mould) => {
        for (const side of [-1, 1]) {
            const [upper, lower] = [lump(mould, plum, side * 19, -11, 18, 15.4, 8, 9, side * -0.5), lump(mould, plum, side * 14.6, 16, 14, 11.6, 7, 7, side * 0.5)];
            mould.ball(pale[4], ...atop(upper, side * 20, -12), 8.4, 7.4, 2.4);
            mould.ball(pale[4], ...atop(lower, side * 15.4, 17), 6, 5.4, 2.2);
            mould.tube(clear("#5b3f94"), curve([side * 1.6, -14, 15], [side * 4, -22, 20], [side * 10, -22, 24]), 1.2, 7);
            mould.ball(clear("#5b3f94"), side * 10, -22, 24, 2.2);
        }
        lump(mould, clear("#6a4aa8"), 0, 1, 5.6, 24, 7, 13);
    },
    (mould) => {
        for (const [x, y, wide, deep] of [[-9, -10, 17, 15.4], [13, -7, 14, 13], [-23, 9, 13.4, 12], [23, 9, 13.4, 12]] as const) lump(mould, milk, x, y, wide, deep, 12);
        const belly = lump(mould, milk, 0, 8, 25, 16, 15);
        eyes(mould, belly, 0, 2, 9, 3);
        for (const side of [-1, 1]) mould.ball(blush, ...atop(belly, side * 15.6, 9), 3.8, 2.8, 1.4);
        smile(mould, night, belly, 0, 8, 5, 4, 1.3);
    },
];
const bomb = (mould: Mould, colour: string): void => {
    const [turns, ember]: [number, Skin] = [36, { kind: "glow", colour: "#ff9a30", glow: 0.6 }];
    mould.tube(brass, Array.from({ length: turns + 1 }, (_, step): Vec => [Math.cos((step / turns) * whole) * 29, 19 + Math.sin((step / turns) * whole) * 18.6, 22 - Math.sin((step / turns) * whole) * 13.9]), 3.2, 10);
    lump(mould, clear(colour), 0, 2.5, 27, 21.6, 21.6, 22);
    mould.within(placed(moved(9, 4, 41), spun(0.42, 1), spun(0.36, 0)), () => mould.post(brass, 0, 0, 0, 8, 8, 2));
    mould.tube({ kind: "cotton", colour: "#d9b987" }, curve([12, 4, 48], [15, -4, 56], [25, 0, 52]), 2.1, 8);
    for (let ray = 0; ray < 9; ray++) {
        const [turn, far] = [(ray * whole) / 9, ray % 2 ? 9 : 13];
        mould.tube(ember, [[27, 1, 52], [27 + Math.cos(turn) * far, 1 + Math.sin(turn) * far, 52]], (share) => 2.6 - 2.2 * share, 7);
    }
    mould.ball({ kind: "glow", colour: "#ffe27a", glow: 0.8 }, 27, 3, 55, 4.6);
};
const rainbow = (mould: Mould): void => {
    for (const [part, tone] of flavours.entries()) mould.within(placed(moved(0, 6, 0), spun(part * (whole / flavours.length) - Math.PI / 2)), () => mould.lathe(clear(tone), 0, 0, 0, eased([[0, 0], [34, 0], [34, 9], [23, 15], [0, 17]], [0, 4, 7, 14, 0], 6), 16, whole / flavours.length));
    puffed(mould, "#f3e7d2", starry(19, 5), 7, 0, 12, 14);
};

export const jellyBomb = looks.length;
const jelly = (variant: number): Mould => model(`jelly${variant}`, looks[variant] ?? ((mould) => (variant < jellyBomb + flavours.length ? bomb(mould, flavours[variant - jellyBomb]) : rainbow(mould))));

const middleOf = ({ floats, corners }: Mould): Flat => {
    const [low, high] = [[Infinity, Infinity], [-Infinity, -Infinity]];
    for (let at = 0; at < corners * 6; at += 6) for (const [side, spot] of [floats[at], floats[at + 1] - rise * floats[at + 2]].entries()) [low[side], high[side]] = [Math.min(low[side], spot), Math.max(high[side], spot)];
    return [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2];
};
const toys: readonly Wanted[] = Array.from({ length: jellyBomb + flavours.length + 1 }, (_, variant) => ({
    key: `jelly ${variant}`,
    box: variant < jellyBomb ? [104, 110, 3, 2] : [112, 124, -4, 5],
    build: (own) => {
        const [x, y] = middleOf(jelly(variant));
        own.copy(jelly(variant), moved(-x, -y));
    },
}));
const drops: readonly Wanted[] = Array.from({ length: flavours.length + 1 }, (_, kind) => ({ key: `jelly drop ${kind}`, box: [26, 26], floats: true, build: ({ loose }) => loose.ball(clear(flavours[kind] ?? "#ffd98a"), 0, 6, 8, 10, 10, 8) }));
export const keepJellies = (context: CanvasRenderingContext2D, variants: readonly number[]): boolean => keepToys(context, [...variants.map((variant) => toys[variant]), ...drops], 1, true);
export const showDrop = (context: CanvasRenderingContext2D, kind: number, x: number, y: number, size: number): boolean => drawToy(context, drops[kind].key, x, y, drops[kind].box, drops[kind].build, { floats: true, steady: true, size: size / 10 });
export const showJelly = (context: CanvasRenderingContext2D, variant: number): boolean => {
    const { key, box, build } = toys[variant];
    return drawToy(context, key, 0, 0, box, build, { steady: true });
};

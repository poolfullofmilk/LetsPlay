import { bone, both, clay, egg, eyes, sculpt, sides } from "./Clay.ts";
import { colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { cord, gunwale, hulled, of, ringOf, shelled, softly, underOf, wheeled } from "./Outdoors.ts";
import type { OnCell } from "./Props.ts";
import { brass, formed, luck, onCell, whole } from "./Props.ts";

const half = 39.6;
const wood = (colour: string, along: 0 | 1 | 2 = 0): Skin => ({ kind: "wood", colour, along });
const [cloth, felt, powder, paint] = (["cloth", "felt", "sand", "painted"] as const).map((kind) => (colour: string): Skin => ({ kind, colour }));
const print: Skin = { kind: "paper", colour: "#4f3526" };
const dark: Skin = { kind: "clay", colour: "#3f2b20" };
const steel: Skin = { kind: "metal", colour: "#8b97a1" };
const oval = (wide: number, deep: number, x = 0, count = 22): Flat[] => Array.from({ length: count }, (_, step): Flat => [x + Math.cos((step / count) * whole) * wide, Math.sin((step / count) * whole) * deep]);

const stamps = {
    bean: (mould: Mould) => {
        mould.slab(print, [oval(14, 9.4)], 0, 0.8, 0.2);
        mould.tube(wood("#b98d5e"), curve([-13, 2, 0.8], [0, -6, 0.8], [0, 0, 0.8], 5).concat(curve([0, 0, 0.8], [0, 6, 0.8], [13, -2, 0.8], 5).slice(1)), 1.1, 5);
    },
    star: (mould: Mould) => {
        for (let petal = 0; petal < 8; petal++) mould.within(spun((petal / 8) * whole), () => mould.slab(print, [oval(5.6, 2.5, 8.6, 14)], 0, 0.8, 0.2));
        mould.slab(print, [oval(2.4, 2.4)], 0, 0.8, 0.2);
    },
    leaf: (mould: Mould) => {
        mould.slab(print, [Array.from({ length: 24 }, (_, step): Flat => { const share = (step % 12) / 11; return [(step < 12 ? share : 1 - share) * 28 - 14, (step < 12 ? -1 : 1) * 7.6 * Math.sin(share * Math.PI) ** 0.9]; })], 0, 0.8, 0.2);
        mould.tube(wood("#c9a477"), [[-17, 0, 0.8], [12, 0, 0.8]], 0.8, 5);
    },
    up: (mould: Mould) => {
        for (const side of [-1, 1]) mould.slab(print, [([[-7, -1], [0, -11], [7, -1], [2.6, -1], [2.6, 9], [-2.6, 9], [-2.6, -1]] as const).map(([x, y]): Flat => [x + side * 9, y])], 0, 0.8, 0.2);
        mould.box(print, 0, 12.6, 0, 34, 3, 0.8, 0.3);
    },
} as const;
const stamped = (mould: Mould, kind: keyof typeof stamps, y: number, z: number, size: number, turn = 0): void => mould.within(placed(moved(0, y, z), spun(turn), sized(size, size * 0.86, 1)), () => stamps[kind](mould));

interface Wood {
    readonly planks: readonly string[];
    readonly lath: string;
}
const woods: readonly Wood[] = [
    { planks: ["#a5764a", "#b08253", "#9b6c42", "#aa7b4e"], lath: "#875c37" },
    { planks: ["#8c6341", "#966d49", "#835a39"], lath: "#6b4a30" },
    { planks: ["#a48a66", "#ae9470", "#9a805d", "#a88d68"], lath: "#7f6648" },
];
const walled = (mould: Mould, { planks, lath }: Wood, high: number): void => {
    for (let row = 0; row < 3; row++) mould.box(wood(of(planks, row)), 0, half - 2.4, 0.4 + (row * high) / 3, 76.4, 3.8, high / 3 - 1, 1);
    for (const side of [-1, 1]) {
        mould.box(wood(lath, 2), side * 33, half - 1.7, 0, 12, 4, high, 1.4);
        for (const z of [high * 0.18, high * 0.8]) mould.ball(steel, side * 33, half, z, 1.4, 1, 1.4);
    }
};
const crated = (mould: Mould, kind: number, isAcross: boolean, brace = 0): OnCell & { readonly top: number } => {
    const high = 33;
    const own = onCell(half, high + 4);
    const { back, mid, deep } = own;
    const { planks, lath } = woods[kind];
    mould.box(dark, 0, mid, 0, 74, deep - 5, high, 1);
    walled(mould, woods[kind], high);
    const count = isAcross ? 6 : 4;
    for (let board = 0; board < count; board++) {
        const [at, tone] = [(board + 0.5) / count, of(planks, board * 2 + 1)];
        if (isAcross) mould.box(wood(tone, 1), (at - 0.5) * 78.4, mid, high - 3, 78.4 / count - 1.1, deep - 1, 4.4, 1.2);
        else mould.box(wood(tone), 0, back + at * deep, high - 3, 78.4, deep / count - 1.1, 4.4, 1.2);
    }
    for (const side of [-1, 1]) {
        if (isAcross) mould.box(wood(lath), 0, mid + side * (deep / 2 - 5.8), high + 0.6, 78.8, 10.4, 3.4, 1.4);
        else mould.box(wood(lath, 1), side * 33, mid, high + 0.6, 12, deep - 0.4, 3.4, 1.4);
        for (const end of [-1, 1]) mould.ball(steel, isAcross ? end * 33 : side * 33, mid + (isAcross ? side : end) * (deep / 2 - 6), high + 4, 1.6, 1.4, 0.9);
    }
    if (brace) {
        const [wide, tall] = isAcross ? [70, deep - 22] : [56, deep - 4];
        mould.within(placed(moved(0, mid, high + 0.4), spun(brace * Math.atan2(tall, wide))), () => mould.box(wood(lath), 0, 0, 0, Math.hypot(wide, tall) - 7, 9.6, 2.8, 1.2));
    }
    return { ...own, top: high + 1.4 };
};
const roped = (mould: Mould, { mid, deep }: OnCell, top: number): void => {
    const skin = cloth("#c9ab74");
    const [near, far] = [half + 0.8, mid - deep / 2 - 0.6];
    cord(mould, [[-7, near, 1], [-7, near, top], [-7, near - 2, top + 1.6], [-7, far + 2, top + 1.6], [-7, far, top - 2]], 1.9, skin);
    cord(mould, [[-39.6, mid + 2, top - 3], [-38.6, mid + 2, top + 1.8], [38.6, mid + 2, top + 1.8], [39.6, mid + 2, top - 3]], 1.9, skin);
    mould.ball(skin, -7, mid + 2, top + 3, 5.4, 4.6, 3.4);
    for (const side of [-1, 1]) {
        mould.tube(skin, curve([-7, mid + 2, top + 3], [-7 + side * 19, mid - 13, top + 7], [-7 + side * 14, mid + 6, top + 2.4], 9).concat([[-7, mid + 2, top + 3]]), 1.5, 6);
        mould.tube(skin, curve([-7, mid + 2, top + 3], [-7 + side * 5, mid + 9, top + 3.4], [-7 + side * 9, mid + 14, top + 1.6], 6), 1.4, 6);
    }
};

interface Sack {
    readonly at: Vec;
    readonly size: Vec;
    readonly turn?: number;
    readonly tone?: string;
    readonly band?: string;
    readonly mark?: keyof typeof stamps;
}
export const sackLaid = (mould: Mould, { at: [x, y, z], size: [long, wide, high], turn = 0, tone = "#bd9c6a", band, mark }: Sack, seed: number): void =>
    mould.within(placed(moved(x, y, z + high), spun(turn)), () => {
        const raised = (value: number, power: number) => Math.sign(value) * Math.abs(value) ** power;
        const base = colourOf(tone);
        formed(mould, "cloth", 52, 19, (across, down) => {
            const [turned, up] = [across * whole, (0.5 - down) * Math.PI];
            const [c, s, flat] = [Math.cos(turned), Math.sin(turned), Math.cos(up) ** 0.5];
            const ear = flat * (1 + 0.13 * Math.abs(c * s * 2) ** 7 * Math.cos(up) ** 2);
            return [raised(c, 0.5) * ear * long, raised(s, 0.5) * ear * wide, raised(Math.sin(up), 0.85) * high * (1 + 0.24 * lumps(c * 1.9 + seed, s * 1.9, up))];
        }, (across, down) => { const shade = 1 - 0.16 * Math.abs(Math.sin(across * whole * 2)) ** 9 - 0.12 * down; return [base[0] * shade, base[1] * shade, base[2] * shade]; });
        const topAt = (across: number, down: number) => high * Math.max(0, 1 - across ** 4 - down ** 4) ** 0.425 + 0.7;
        for (const from of band ? [-0.66, 0.52] : []) mould.sheet(cloth(band!), 3, 13, (across, down) => { const [a, b] = [from + across * 0.14, down * 1.76 - 0.88]; return [a * long, b * wide, topAt(a, b)]; });
        if (mark) stamped(mould, mark, 0, high * 1.05 + 0.3, Math.min(long * 0.036, wide * 0.066));
    });
const pallet = (mould: Mould, { mid, deep }: OnCell): void => {
    for (let slat = 0; slat < 4; slat++) mould.box(wood(of(woods[2].planks, slat)), 0, mid + (slat - 1.5) * (deep / 4), 3, 78, deep / 4 - 3, 3, 0.9);
    for (const x of [-34, 0, 34]) mould.box(wood("#6b5034", 1), x, mid, 0, 8, deep, 3.4, 0.8);
};
const piled = (mould: Mould, tone: string, band: string, mark: keyof typeof stamps, isCrossed: boolean): void => {
    const own = onCell(half, 36);
    pallet(mould, own);
    const more = { tone, band };
    if (isCrossed) {
        for (const side of [-1, 1]) sackLaid(mould, { at: [side * 19.4, own.mid, 6], size: [deepOf(own), 19.4, 7.6], turn: Math.PI / 2, ...more }, 3 + side);
        for (const side of [-1, 1]) sackLaid(mould, { at: [side * 2, own.mid + side * 13, 20], size: [36, 13, 7.8], turn: side * 0.03, mark: side > 0 ? mark : undefined, ...more }, 8 + side);
    } else {
        for (const side of [-1, 1]) for (const end of [-1, 1]) sackLaid(mould, { at: [side * 20, own.mid + end * 13, 6], size: [19.4, 13.2, 7.4], turn: side * end * 0.06, ...more }, 14 + side + end * 2);
        sackLaid(mould, { at: [0, own.mid + 1, 19.6], size: [33, 15.4, 8.2], turn: -0.44, mark, ...more }, 21);
    }
};
const deepOf = ({ deep }: OnCell): number => deep / 2;

const beans = (mould: Mould, [x, y, z]: Vec, [wide, deep, high]: Vec, count: number, tones: readonly string[], size: number): void => {
    for (let bean = 0; bean < count; bean++) {
        const [turn, far] = [bean * 2.4, Math.sqrt((bean + 0.5) / count)];
        mould.within(placed(moved(x + Math.cos(turn) * far * wide, y + Math.sin(turn) * far * deep, z + high * (1 - far * far)), spun(bean * 1.7), spun(0.5 * Math.sin(bean * 3), 0)), () => mould.ball({ kind: "clay", colour: of(tones, bean) }, 0, 0, 0, size * 1.5, size, size * 0.8));
    }
};
export const roasted = ["#5a3a27", "#4b2f20", "#67442d"];
const scoop = (mould: Mould, x: number, y: number, z: number, turn: number): void =>
    mould.within(placed(moved(x, y, z), spun(turn), spun(-0.42, 1)), () => {
        mould.lathe(steel, 0, 0, 0, eased([[0, 0], [9, 1], [10.4, 6], [9.4, 6], [0, 2]], 0.8), 20);
        mould.tube(wood("#9a6a40"), [[8, 0, 5], [27, 0, 8]], 2, 8);
    });
const open = (mould: Mould, kind: number, high: number): OnCell => {
    const own = onCell(half, high + 1);
    const { back, mid, deep } = own;
    const { planks, lath } = woods[kind];
    mould.box(dark, 0, mid, 0, 72, deep - 6, high * 0.62, 1);
    walled(mould, woods[kind], high);
    mould.box(wood(planks[1]), 0, back + 2.4, 0, 78, 4.8, high, 1.4);
    mould.box(wood(planks[2]), 0, half - 3, high - 4, 78, 5.4, 4.6, 1.4);
    for (const side of [-1, 1]) mould.box(wood(lath, 1), side * 36.6, mid, 0, 5.2, deep, high + 1.1, 1.4);
    return own;
};
const strawed = (mould: Mould, { mid, deep }: OnCell, z: number, seed: number): void => {
    mould.ball(powder("#a98a4e"), 0, mid, z - 3, 34, deep / 2 - 4, 6);
    for (let stem = 0; stem < 64; stem++) {
        const [x, y, turn] = [(luck(seed, stem) - 0.5) * 66, mid + (luck(seed + 1, stem) - 0.5) * (deep - 10), stem * 1.3];
        mould.tube(cloth(of(["#c9a85c", "#b8954c", "#d6ba74"], stem)), curve([x - Math.cos(turn) * 8, y - Math.sin(turn) * 5, z], [x, y, z + 5 + 5 * luck(seed + 2, stem)], [x + Math.cos(turn) * 8, y + Math.sin(turn) * 5, z + 1], 4), 0.75, 4);
    }
};

const kegged = (mould: Mould, x: number, y: number, tone: string, fill?: string): void =>
    mould.within(placed(moved(x, y, 0), sized(1, 0.8, 1)), () => {
        const [reach, high] = [18.8, 26];
        mould.lathe(wood(tone, 2), 0, 0, 0, eased([[0, 0], [15.8, 0], [reach, high / 2], [15.8, high], [13.6, high], [13.4, high - 3], [0, high - 3]], [0, 1, 10, 1, 0.6, 0.4, 0]), 28);
        for (let stave = 0; stave < 14; stave++) mould.within(spun((stave / 14) * whole), () => mould.tube(dark, curve([15.9, 0, 1], [reach + 2.7, 0, high / 2], [15.9, 0, high - 1], 6), 0.5, 4));
        for (const [z, out] of [[4.4, 17.4], [high - 7, 17.6]] as const) mould.lathe({ kind: "metal", colour: "#66707a" }, 0, 0, z, eased([[out - 1, 0], [out + 0.9, 0], [out + 0.9, 3.4], [out - 1, 3.4]], 0.6), 28);
        if (fill) mould.lathe(powder(fill), 0, 0, high - 4, eased([[0, 0], [13.4, 0], [8, 4.4], [0, 9]], [0, 1, 4, 2]), 24);
        else {
            for (const at of [-7, 0, 7]) mould.box(dark, at, 0, high - 3.2, 0.9, 24 - Math.abs(at) * 0.6, 0.7, 0.2);
            mould.ball(wood("#c39a66"), 4, 6, high - 3, 2.6, 2.6, 1.6);
        }
    });
const lyingCask = (mould: Mould): void => {
    const [reach, foot] = [31, 24.2];
    for (const side of [-1, 1]) mould.box(wood("#6b4a30", 1), side * 22, 28, 0, 9, 22, 6, 1.4);
    mould.within(placed(moved(0, foot, reach + 1), spun(Math.PI / 2, 1)), () => {
        const swell = (at: number) => 25.6 + 5.6 * Math.cos((at / 38) * 1.35);
        mould.lathe(wood("#8f6440", 2), 0, 0, 0, eased([[0, -37], [22, -37], [22.6, -39], [26, -39], [31.6, -14], [31.6, 14], [26, 39], [22.6, 39], [22, 37], [0, 37]], [0, 0.4, 0.4, 1, 20, 20, 1, 0.4, 0.4, 0]), 44);
        for (let stave = 0; stave < 22; stave++) mould.within(spun((stave / 22) * whole), () => mould.tube(dark, Array.from({ length: 9 }, (_, step): Vec => [swell((step - 4) * 9.4) - 0.1, 0, (step - 4) * 9.4]), 0.6, 4));
        for (const [at, wide] of [[-34, 4.6], [-20, 5], [20, 5], [34, 4.6]] as const) mould.lathe({ kind: "metal", colour: "#5f6973" }, 0, 0, at, eased([[swell(at) - 1.4, -wide / 2], [swell(at) + 1.4, -wide / 2], [swell(at) + 1.4, wide / 2], [swell(at) - 1.4, wide / 2]], 0.7), 44);
    });
    mould.ball(wood("#c39a66"), 3, foot - 9, reach * 1.95 + 1, 4, 3.4, 2.6);
};
const poured = (mould: Mould, x: number, y: number, z: number, wide: number, deep: number, tone: string): void => mould.within(placed(moved(x, y, z), sized(wide, deep, 1)), () => mould.lathe(powder(tone), 0, 0, 0, [[1, -2, 7.7, 0.7], [0.97, 0, 6.6, 0.8], [0.5, 6.82, 5.5, 0.86], [0.18, 10.45, 4.4, 0.9], [0, 11, 0, 1]], 26));
const spices = ["#c58a2c", "#a3432c", "#7f8a4a", "#8a5a34"];

const rolled = (mould: Mould, [x, y, z]: Vec, long: number, reach: number, [main, trim]: Flat2, isAcross: boolean): void =>
    mould.within(placed(moved(x, y, z), spun(isAcross ? Math.PI / 2 : -Math.PI / 2, isAcross ? 1 : 0)), () => {
        mould.lathe(felt(main), 0, 0, -long / 2, eased([[0, 0], [reach - 1, 0], [reach, 1], [reach, long - 1], [reach - 1, long], [0, long]], [0, 0.5, 0.5, 0.5, 0.5, 0]), 26);
        for (const [at, wide] of [[0.1, 3], [0.17, 1.4], [0.83, 1.4], [0.9, 3], [0.5, 9], [0.43, 1.4], [0.57, 1.4]] as const) mould.lathe(felt(trim), 0, 0, long * (at - 0.5) - wide / 2, [[reach - 1, 0, 0, -1], [reach + 0.35, 0.2, 1, 0], [reach + 0.35, wide - 0.2, 1, 0], [reach - 1, wide, 0, 1]], 26);
        for (const side of isAcross ? [-1, 1] : [1]) {
            mould.lathe(cloth("#c3ab80"), 0, 0, side * (long / 2) + (side > 0 ? 0 : -0.7), [[reach - 1.4, 0, 0, side], [0, side > 0 ? 0.7 : 0, 0, side]].toSorted((one, other) => (one[0] - other[0]) * -side) as [number, number, number, number][], 26);
            mould.tube(felt(main), Array.from({ length: 34 }, (_, step): Vec => { const turn = step * 0.52; return [Math.cos(turn) * reach * (0.9 - step * 0.024), Math.sin(turn) * reach * (0.9 - step * 0.024), side * (long / 2 + 0.6)]; }), 0.95, 5);
        }
    });
type Flat2 = readonly [main: string, trim: string];
const rugTones: readonly Flat2[] = [["#87403a", "#c7a86c"], ["#3f5277", "#b9a57c"], ["#5f6a45", "#c9b07a"], ["#6d3f52", "#c79f6a"], ["#a5713c", "#4b3a3a"]];
export const carpetRoll = (variant: number, long = 150): Mould => model(`cargo roll${variant % 5} ${long}`, (mould) => rolled(mould, [0, 0, 15], long, 15, rugTones[variant % 5], true));

const chest = (mould: Mould, isTurned: boolean): void => {
    const high = 35;
    const { mid, deep } = onCell(half, high + 1.6);
    mould.box(wood(isTurned ? "#b08d5e" : "#bb9565", isTurned ? 1 : 0), 0, mid, 0, 77.6, deep - 1.4, high, 1.6);
    const edge: Skin = { kind: "metal", colour: "#7f8a90" };
    for (const side of [-1, 1]) {
        mould.box(edge, side * 36.8, mid, high - 1.4, 5.6, deep, 3, 1);
        mould.box(edge, 0, mid + side * (deep / 2 - 2.8), high - 1.4, 79, 5.6, 3, 1);
        mould.box(edge, side * 36.8, half - 1.6, 0, 5.6, 3.6, high, 1);
        for (let stud = 0; stud < 6; stud++) mould.ball(steel, (stud - 2.5) * 13.6, mid + side * (deep / 2 - 2.8), high + 1.8, 1.1, 1.1, 0.7);
        for (const end of [-1, 1]) mould.slab(edge, [[[side * 38.4, mid + end * (deep / 2 - 1)], [side * 24, mid + end * (deep / 2 - 1)], [side * 38.4, mid + end * (deep / 2 - 13)]]], high, 2.2, 0.8);
    }
    const label = (tone: string, wide: number, tall: number, z: number) => mould.box({ kind: "paper", colour: tone }, 0, mid, z, wide, tall, 0.8, 0.3);
    label(isTurned ? "#8c4334" : "#4c6b52", 47, deep - 19, high);
    label("#d9c69c", 42, deep - 24, high + 0.4);
    stamped(mould, "leaf", mid, high + 1.1, isTurned ? 1.16 : 1.06, isTurned ? 0.5 : -0.35);
    for (const side of [-1, 1]) mould.box(print, side * 2, half - 0.2, 12 + side * 4, side > 0 ? 30 : 40, 0.8, 4, 0.3);
};
const foldedRugs = (mould: Mould): void => {
    const { mid, deep } = onCell(half, 35);
    for (let rug = 0; rug < 5; rug++) {
        const [[main, trim], shift] = [rugTones[(rug * 2 + 2) % 5], (luck(rug, 5) - 0.5) * 3];
        mould.box(felt(main), shift, mid, rug * 7, 73, deep - 1.4, 7, 3.4);
        mould.box(felt(trim), shift, half - 1.4, rug * 7 + 2.6, 70, 2.6, 1.6, 0.7);
        for (const side of [-1, 1]) for (let tuft = 0; tuft < 9; tuft++) mould.tube(cloth("#c9b68e"), [[shift + side * 36, mid + (tuft - 4) * (deep / 10), rug * 7 + 4], [shift + side * 39.4, mid + (tuft - 4) * (deep / 10) + luck(rug, tuft) * 2 - 1, rug * 7 + 2]], 0.8, 4);
    }
    const plate = (tone: string, wide: number, tall: number, z: number) => mould.box(felt(tone), 0, mid, 35 + z, wide, tall, 0.8, 0.3);
    for (const [step, [tone, wide]] of ([["#c7a86c", 62], ["#87403a", 58], ["#3f5277", 46], ["#87403a", 42]] as const).entries()) plate(tone, wide, deep - 11 - step * 5, step * 0.25 - 0.4);
    for (let gem = 0; gem < 3; gem++) mould.within(placed(moved((gem - 1) * 13.4, mid, 35.7), sized(1, 0.82, 1), spun(Math.PI / 4)), () => { mould.box(felt("#c7a86c"), 0, 0, 0, 9.4, 9.4, 0.9, 0.3); mould.box(felt("#3f5277"), 0, 0, 0.3, 5, 5, 1, 0.3); });
};
const tins = (mould: Mould): void => {
    const { back, deep } = onCell(half, 33);
    for (const [place, tone] of ["#80382f", "#3c5a4a", "#a87c34", "#38486c"].entries()) {
        const [x, y] = [place % 2 ? 19.8 : -19.8, back + (place < 2 ? 0.25 : 0.75) * deep];
        const high = place === 1 ? 24 : 28;
        mould.box({ kind: "enamel", colour: tone }, x, y, 0, 37.6, deep / 2 - 1.4, high, 3);
        for (const z of [2.4, high - 5]) mould.box(brass, x, y, z, 38.2, deep / 2 - 0.8, 1.2, 0.5);
        mould.within(placed(moved(x, y, high - 0.4), sized(1, 0.82, 1)), () => mould.lathe(brass, 0, 0, 0, eased([[0, 0], [11.4, 0], [11, 3.6], [0, 4.4]], [0, 0.6, 1.4, 0]), 26));
        if (place > 1) mould.box({ kind: "paper", colour: "#d3bf92" }, x, y + deep / 4 - 0.4, 8, 20, 0.9, 11, 0.3);
    }
};
const china = (mould: Mould): void => {
    const own = open(mould, 2, 25);
    strawed(mould, own, 20, 6);
    for (const [x, y, size, seed] of [[-20, -4, 1, 1], [17, -5, 0.86, 2], [0, 9, 1.06, 3]] as const) mould.within(placed(moved(x, own.mid + y, 15), sized(size)), () => {
        const glaze = (colour: string): Skin => ({ kind: "enamel", colour });
        mould.lathe(glaze("#bcc9d2"), 0, 0, 0, eased([[0, 0], [8, 0], [13.6, 11], [10, 20], [6.4, 22], [6.4, 25], [0, 25]], [0, 1, 6, 5, 1, 0.6, 0]), 28);
        for (const [z, out] of [[4.4, 11.2], [18, 11.2]] as const) mould.lathe(glaze("#3c5a92"), 0, 0, z, eased([[out - 2, 0], [out + 0.7, 0], [out + 0.7, 1.7], [out - 2, 1.7]], 0.4), 28);
        for (let dot = 0; dot < 9; dot++) mould.within(spun((dot / 9) * whole + seed), () => mould.ball(glaze("#3c5a92"), 13, 0, 11.4, 1.4, 2.6, 3));
        mould.lathe(glaze("#3c5a92"), 0, 0, 24.6, eased([[0, 0], [7.4, 0], [5, 3], [1.6, 4], [0, 5.6]], [0, 0.6, 1.4, 0.6, 0]), 22);
    });
};
const bale = (mould: Mould, tone: string, mark: keyof typeof stamps): void => {
    const own = onCell(half, 33);
    mould.box(cloth(tone), 0, own.mid, 0, 77, own.deep, 32, 8);
    for (const side of [-1, 1]) for (const end of [-1, 1]) mould.ball(cloth(tone), side * 35, own.mid + end * (own.deep / 2 - 4), 29, 5, 4.4, 4);
    for (const x of [-26, 26]) cord(mould, [[x, half + 0.6, 2], [x, half + 0.6, 27], [x, half - 5, 32.8], [x, own.back + 5, 32.8], [x, own.back - 0.6, 27]], 1.7, cloth("#8a6a43"));
    cord(mould, [[-38.8, own.mid, 27], [-34, own.mid, 32.6], [34, own.mid, 32.6], [38.8, own.mid, 27]], 1.7, cloth("#8a6a43"));
    mould.box({ kind: "paper", colour: "#d3bf92" }, 0, own.mid, 33, 30, 24, 1.6, 0.5);
    stamped(mould, mark, own.mid, 34.4, 0.86);
};

const kinds: readonly ((mould: Mould) => void)[] = [
    (mould) => { const own = crated(mould, 0, false); stamped(mould, "bean", own.mid, own.top, 1.5, -0.3); },
    (mould) => void crated(mould, 1, true, 1),
    (mould) => { const own = crated(mould, 2, false); roped(mould, own, own.top + 1.6); },
    (mould) => piled(mould, "#bd9c6a", "#7d4a34", "bean", true),
    (mould) => piled(mould, "#c6a878", "#4f6a5c", "bean", false),
    (mould) => { const own = open(mould, 1, 27); mould.ball({ kind: "clay", colour: "#42291c" }, 0, own.mid, 18, 34, own.deep / 2 - 3, 8); beans(mould, [0, own.mid, 20.6], [31, own.deep / 2 - 7, 7], 150, roasted, 2.2); scoop(mould, 6, own.mid + 1, 27, -0.6); },
    lyingCask,
    (mould) => { for (const [place, tone] of ["#8f6440", "#9c7049", "#85593a", "#936944"].entries()) kegged(mould, place % 2 ? 19.8 : -19.8, place < 2 ? -5 : 24.4, tone); },
    (mould) => { const own = crated(mould, 1, false); stamped(mould, "star", own.mid, own.top, 1.5, 0.2); },
    (mould) => void crated(mould, 0, true, -1),
    (mould) => {
        for (const [place, tone] of spices.entries()) mould.within(placed(moved(place % 2 ? 19.8 : -19.8, place < 2 ? -4.4 : 24.2, 0), sized(1, 0.8, 1)), () => {
            const jute = cloth(of(["#b8996a", "#c4a676", "#ad8d5f"], place));
            mould.lathe(jute, 0, 0, 0, eased([[0, 0], [15.6, 0], [18.6, 10], [16.4, 20], [18.9, 22.4], [16.6, 26], [13.8, 22.4], [13.6, 16]], [0, 5, 6, 3, 1.6, 1.4, 1.2, 0]), 28);
            poured(mould, 0, 0, 20, 13.8, 13.8, tone);
        });
    },
    (mould) => {
        const own = open(mould, 0, 26);
        for (const [place, tone] of ["#a3432c", "#c58a2c", "#6f4a30", "#7f8a4a"].entries()) poured(mould, place % 2 ? 17.6 : -17.6, own.mid + (place < 2 ? -0.24 : 0.24) * (own.deep - 9), 17, 16.6, (own.deep - 11) / 4, tone);
        mould.box(wood("#6b4a30"), 0, own.mid, 6, 69, 3, 17, 1);
        mould.box(wood("#6b4a30", 1), 0, own.mid, 6, 3, own.deep - 6, 17, 1);
    },
    (mould) => {
        const own = open(mould, 2, 24);
        for (let stick = 0; stick < 22; stick++) {
            const [row, column] = [Math.floor(stick / 8), stick % 8];
            mould.tube({ kind: "wood", colour: of(["#8f5530", "#a1633a", "#7f4a2a"], stick), along: 1 }, [[(column - 3.5 + row * 0.5) * 8.4, own.back + 7, 15 + row * 7], [(column - 3.5 + row * 0.5) * 8.4 + luck(3, stick) * 3 - 1.5, half - 7, 15 + row * 7]], 4, 9);
        }
        for (const y of [-9, 9]) cord(mould, [[-34, own.mid + y, 24], [-26, own.mid + y, 34], [26, own.mid + y, 34], [34, own.mid + y, 24]], 1.5);
    },
    (mould) => { for (const [place, tone] of ["#85593a", "#9c7049", "#936944", "#8f6440"].entries()) kegged(mould, place % 2 ? 19.8 : -19.8, place < 2 ? -5 : 24.4, tone, place === 1 ? "#c58a2c" : place === 2 ? "#a3432c" : undefined); },
    (mould) => piled(mould, "#b8996a", "#8c4334", "star", true),
    (mould) => bale(mould, "#a88a5c", "star"),
    (mould) => chest(mould, false),
    (mould) => chest(mould, true),
    (mould) => { const front = 38; for (const [place, x, z] of [[0, -26.2, 13], [1, 0, 13], [2, 26.2, 13], [3, -13, 35.6], [4, 13, 35.6]] as const) rolled(mould, [x, front - 22, z], 44, 12.9, rugTones[place], false); },
    (mould) => { for (const [place, y, z] of [[1, -1.4, 15.6], [4, 24, 15.6], [0, 11, 41]] as const) rolled(mould, [place - 2, y, z], place ? 74 : 77, 15.4, rugTones[place], true); },
    foldedRugs,
    tins,
    china,
    (mould) => bale(mould, "#93805f", "leaf"),
    (mould) => { const own = crated(mould, 0, false); stamped(mould, "up", own.mid + 1, own.top, 1.2); },
];
export const goods = (variant: number): Mould => model(`cargo goods${variant % kinds.length}`, (mould) => kinds[variant % kinds.length](mould));

const [mustard, tar] = [paint("#c0923a"), paint("#3b3a40")];
export const ironColumn = (variant: number): Mould =>
    model(`cargo column${variant % 3}`, (mould) =>
        mould.within(placed(moved(0, 8.6, 0), sized(1, 0.8, 1)), () => {
            const kind = variant % 3;
            const shell = paint(["#58707f", "#5f7480", "#546b7c"][kind]);
            mould.lathe(paint("#46555f"), 0, 0, 0, eased([[0, 0], [43, 0], [43, 3.6], [40.6, 5.4], [0, 5.4]], [0, 1, 1.4, 1, 0]), 52);
            for (let bolt = 0; bolt < 12; bolt++) mould.ball(steel, Math.cos((bolt / 12) * whole + 0.26) * 39.4, Math.sin((bolt / 12) * whole + 0.26) * 39.4, 5.2, 2, 2.2, 1.6);
            mould.lathe(shell, 0, 0, 4, eased([[36.4, 0], [35, 3], [35, 21], [36.8, 22.4], [36.8, 26.4], [32, 26.4], [30.4, 23.6], [0, 23.6]], [0.4, 1.4, 1, 0.8, 1.4, 0.8, 1, 0]), 52);
            for (let slant = 0; slant < 18; slant++) if (kind !== 1) mould.sheet(slant % 2 ? mustard : tar, 4, 2, (across, down) => { const turn = ((slant + across) / 18) * whole + down * 0.24; return [Math.cos(turn) * 35.5, Math.sin(turn) * 35.5, 21 - down * (kind ? 7 : 11)]; });
            if (kind === 1) for (let ring = 0; ring < 3; ring++) mould.tube(cloth(of(["#c2a26b", "#b3935d"], ring)), ringOf(37, 10 + ring * 5, 40), 2.7, 7);
            for (let rivet = 0; rivet < 10; rivet++) mould.ball(steel, Math.cos((rivet / 10) * whole) * 34.4, Math.sin((rivet / 10) * whole) * 34.4, 30.4, 1.7, 1.9, 1.1);
            mould.lathe(paint("#7d95a3"), 0, 0, 26.6, eased([[0, 0], [26, 0], [24, 3.4], [12, 6], [0, 6.6]], [0, 0.8, 3, 6, 0]), 44);
            if (kind === 2) mould.lathe(steel, 0, 0, 32, eased([[0, 0], [9, 0], [8, 3.4], [0, 4.2]], [0, 0.8, 1.6, 0]), 6);
        }),
    );
export const brickPier = (variant: number): Mould =>
    model(`cargo pier${variant % 3}`, (mould) => {
        const high = 34;
        const { mid, deep } = onCell(half, high + 4);
        mould.box({ kind: "clay", colour: "#6f625a" }, 0, mid, 0, 78, deep - 2, high, 1.4);
        for (let course = 0; course < 3; course++) for (let brick = 0; brick < 4; brick++) {
            const [from, to] = [brick * 26 - 52 + (course % 2 ? 13 : 0), brick * 26 - 26 + (course % 2 ? 13 : 0)].map((x) => Math.max(-39.4, Math.min(39.4, x)));
            if (to - from > 3) mould.box({ kind: "stone", colour: of(["#8f4c3b", "#7f4133", "#9a5743", "#86483a"], course * 3 + brick * 2) }, (from + to) / 2, half - 2.2, course * 11.2 + 0.4, to - from - 1.6, 4.6, 9.8, 1.2);
        }
        for (const side of [-1, 1]) {
            mould.box({ kind: "stone", colour: "#9b9488" }, 0, mid + side * (deep / 2 - 5.4), high - 0.6, 79.4, 11, 5, 1.8);
            mould.box({ kind: "stone", colour: "#a39c90" }, side * 33.6, mid, high - 0.6, 12, deep - 22, 5, 1.8);
        }
        mould.box(tar, 0, mid, high - 1, 57, deep - 20, 2, 0.4);
        if (variant % 3 === 1) for (let bar = 0; bar < 7; bar++) mould.box(paint("#5d7482"), (bar - 3) * 8, mid, high + 0.4, 3.8, deep - 20, 2.6, 1);
        else if (variant % 3) {
            mould.box(paint("#536a78"), 0, mid, high, 55, deep - 22, 1.6, 0.6);
            mould.within(placed(moved(0, mid, high + 1.2), sized(1, 0.8, 1)), () => {
                mould.lathe(paint("#7390a0"), 0, 0, 0, eased([[0, 0], [17.4, 0], [17.4, 2.6], [14.4, 3], [13.6, 2.2], [0, 3]], [0, 1, 0.8, 0.6, 0.8, 0]), 36);
                mould.tube(steel, ringOf(7, 5.4, 24), 1.4, 7);
                for (const turn of [0.4, 0.4 + whole / 4]) mould.within(placed(moved(0, 0, 4.4), spun(turn)), () => mould.box(steel, 0, 0, 0, 14, 2, 2, 0.8));
            });
        } else {
            mould.box(paint("#5d7482"), 0, mid, high + 0.4, 54, deep - 23, 3, 1.4);
            for (const x of [-22, 22]) for (const y of [-1, 1]) mould.ball(steel, x, mid + y * (deep / 2 - 15.4), high + 3.6, 1.7, 1.7, 1);
            mould.tube(steel, [[-8, mid, high + 3], [-7, mid, high + 7], [7, mid, high + 7], [8, mid, high + 3]], 1.6, 7);
        }
    });

export const sandwich = (): Mould =>
    model("cargo sandwich", (mould) => {
        const cut = (tone: string, z: number, high: number, grown: number, kind: Skin["kind"] = "clay") => mould.slab({ kind, colour: tone }, [softly([[-13 - grown, -8 - grown * 0.6], [13 + grown, -8 - grown * 0.6], [0, 11 + grown]], 2)], z, high, Math.min(1.2, high / 3));
        for (const z of [0, 8.4]) { cut("#9c6536", z, 3.8, 0.5); cut("#cfa468", z + 0.5, 3.8, -1.2); }
        cut("#6f9445", 3.6, 1.6, 1.8, "cloth");
        cut("#d09a3a", 5, 1.5, 0.9);
        cut("#b9695a", 6.4, 2, 1.3);
    });
export const rat = (phase = 0): Mould =>
    model(`cargo rat${phase % 3}`, (mould) => {
        const [coat, pink, nod] = [clay("#8b7362"), clay("#d58f84"), [0, -1.7, -0.6][phase % 3]];
        const [x, z] = [13, 38 + nod];
        sculpt(
            mould,
            coat,
            1.4,
            [
                egg(-3, 0, 17.6, 22, 23, 18.4), egg(5, 0, 13.4, 20, 21, 13.6), egg(5, 0, 29, 13, 13.6, 11), egg(x, 0, z, 12, 11, 10.4), bone([x + 6, 0, z - 2.4], [x + 17.4, 0, z - 5.4], 7, 2.9),
                ...both((side) => [egg(-3, side * 15, 9, 14.6, 10, 10), egg(16, side * 12.4, 2.6, 8.6, 4.4, 2.8, 1.5), bone([4, side * 16, 26], [25, side * 10.4, 14 + nod * 0.5], 5, 3.4, 2), egg(x + 7.4, side * 5.4, z - 5, 6.2, phase % 3 === 1 ? 6 : 4.8, 5)]),
            ],
            [{ skin: clay("#c6ab8f"), lumps: [egg(16, 0, 14, 14, 16, 15, 0), egg(x + 14, 0, z - 9.4, 13, 9, 5, 0)] }, { skin: pink, lumps: both((side) => [egg(17, side * 12.4, 1.6, 10, 5.2, 2.7, 0), egg(26.6, side * 10, 13.4 + nod * 0.5, 4, 4, 4, 0)]) }],
        );
        for (const side of sides) {
            mould.within(placed(moved(x - 4, side * 9.4, z + 9.6), spun(side * 0.55), spun(side * -0.3, 0), spun(-0.2, 1)), () => sculpt(mould, coat, 1, [egg(0, 0, 0, 1.8, 6.8, 6.8)], [{ skin: pink, lumps: [egg(2, 0, 0, 1.9, 5, 5, 0)] }]));
            for (const way of [-1, 0, 1]) mould.tube(cloth("#d8c7ae"), [[x + 14.6, side * 3, z - 5], [x + 16, side * 11, z - 5 + way * 2.4], [x + 14, side * 17.4, z - 6 + way * 4.6]], 0.36, 4);
        }
        eyes(mould, [x, 0, z], [12.4, 11.4, 10.8], 0.62, 0.26, 2.1);
        mould.blob(clay("#c96f68"), x + 20, 0, z - 5, 1.9, 2.3, 1.9, 0, 0, 1, 10);
        mould.box({ kind: "enamel", colour: "#eadfc4" }, x + 17.6, 0, z - 11.4, 1.4, 3.2, 3.8, 0.5);
        mould.tube(pink, curve([-22, 0, 5], [-38, -22, 2], [-12, -38, 2], 13), (share) => 2.9 - share * 1.9, 9);
    });

const ochre: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
export const forkLift = (): Mould =>
    model("cargo forkLift", (mould) => {
        for (const side of [-1, 1]) { wheeled(mould, -34, side * 20, 11, 8); wheeled(mould, 24, side * 20, 13, 9); }
        hulled(mould, ochre, [...underOf([24, -34], 12.4, 7), ...softly([[-54, -8], [-57, -28], [-46, -42], [-14, -42], [-9, -25], [14, -25], [19, -40], [36, -40], [39, -8]], [2, 6, 8, 5, 3, 3, 5, 5, 2])], 21, 5);
        mould.box(felt("#55392d"), -28, 0, 40, 24, 26, 7, 3);
        mould.within(placed(moved(-42, 0, 44), spun(-0.16, 1)), () => mould.box(felt("#55392d"), 0, 0, 0, 6, 26, 20, 2.8));
        mould.tube(dark, [[24, 0, 38], [10, 0, 52]], 1.8, 7);
        mould.within(placed(moved(9, 0, 53), spun(-0.7, 1)), () => mould.tube(dark, ringOf(9, 0, 24), 1.5, 7));
        for (const side of [-1, 1]) {
            mould.tube(dark, [[-48, side * 17, 38], [-44, side * 17, 88], [26, side * 17, 90], [34, side * 17, 38]], 2, 8);
            mould.box({ kind: "metal", colour: "#59636c" }, 45, side * 12, 3, 6, 6, 98, 1.4);
            mould.box({ kind: "metal", colour: "#7e8991" }, 74, side * 11, 4, 52, 7, 3.4, 1.2);
            mould.ball({ kind: "glow", colour: "#ffe2a6", glow: 0.5 }, 39.4, side * 14, 30, 2, 4, 4);
        }
        for (let slat = 0; slat < 6; slat++) mould.box(dark, -38 + slat * 12, 0, 88.4, 4, 36, 2.4, 1);
        for (const z of [20, 58, 98]) mould.box({ kind: "metal", colour: "#59636c" }, 46, 0, z, 5, 29, 5, 1.4);
        mould.box({ kind: "metal", colour: "#7e8991" }, 49, 0, 6, 4, 30, 16, 1.2);
        mould.within(placed(moved(77, 0, 7.4), sized(0.62, 0.7, 0.86), spun(Math.PI / 2)), () => {
            pallet(mould, { back: -36, mid: 0, deep: 74 });
            for (const [at, turn, tone] of [[[-17, 0, 6], Math.PI / 2, "#b8996a"], [[17, 1, 6], Math.PI / 2, "#c4a676"], [[0, -14, 20], 0.05, "#bd9c6a"], [[1, 15, 20], -0.06, "#c6a878"]] as const) sackLaid(mould, { at, size: [32, 16.4, 7.6], turn, tone }, at[0] + 40);
        });
        mould.tube(dark, [[-52, 12, 40], [-52, 12, 62]], 2.2, 8);
    });
export const platformScales = (): Mould =>
    model("cargo scales", (mould) => {
        const iron = paint("#4f6570");
        mould.box(iron, 0, 6, 0, 52, 44, 6, 2.4);
        mould.box({ kind: "metal", colour: "#7e8991" }, 0, 7, 6, 46, 37, 2.6, 1);
        mould.box(iron, 0, -19, 0, 12, 9, 58, 2.4);
        mould.within(placed(moved(0, -13.6, 66), spun(-Math.PI / 2, 0)), () => {
            mould.lathe(brass, 0, 0, -6, eased([[0, 0], [18.6, 0], [18.6, 8], [16.4, 8], [16.4, 6.4], [0, 6.4]], [0, 2, 1.2, 0.5, 0.4, 0]), 40);
            mould.lathe({ kind: "enamel", colour: "#ddcba6" }, 0, 0, 0.6, [[16.4, 0, 0, 1], [0, 0.3, 0, 1]], 40);
            for (let hour = 0; hour < 12; hour++) mould.within(spun((hour / 12) * whole), () => mould.box(dark, 13.6, 0, 0.7, hour % 3 ? 2.4 : 4, 0.9, 0.5, 0.1));
            mould.within(spun(-0.7), () => mould.box({ kind: "enamel", colour: "#a8402f" }, 5, 0, 1.4, 17, 1.5, 0.8, 0.3));
            mould.ball(brass, 0, 0, 1.8, 2, 2, 1);
        });
        sackLaid(mould, { at: [0, 8, 8.6], size: [20, 13.4, 7.4], turn: 0.1, tone: "#c4a676", band: "#4f6a5c" }, 5);
        sackLaid(mould, { at: [-2, 7, 21], size: [18, 12, 6.8], turn: -0.2, tone: "#b8996a" }, 9);
    });
export const sackBarrow = (): Mould =>
    model("cargo barrow", (mould) => {
        const ash = wood("#8f6440", 2);
        for (const side of [-1, 1]) {
            wheeled(mould, side * 19, -9, 8.4, 5);
            mould.tube(ash, [[side * 13, -2, 2], [side * 13, -7, 34], [side * 14, -13, 62], [side * 14, -21, 74]], 2.5, 9);
            mould.tube(dark, [[side * 14, -18, 70], [side * 14, -25, 80]], 3, 8);
        }
        for (const [y, z] of [[-3, 10], [-5.4, 24], [-8, 38], [-11, 52]] as const) mould.box(ash, 0, y, z, 28, 3, 4, 1);
        mould.box({ kind: "metal", colour: "#66717a" }, 0, 10, 1, 34, 22, 2.4, 0.8);
        for (const [z, tone, turn] of [[3.4, "#b8996a", 0.03], [16.4, "#c4a676", -0.05], [29.4, "#ad8d5f", 0.06]] as const) sackLaid(mould, { at: [0, 9, z], size: [20.6, 12, 7], turn, tone }, z);
    });
export const slungLoad = (rope: number): Mould =>
    model(`cargo slung${rope}`, (mould) => {
        pallet(mould, { back: -29, mid: 0, deep: 58 });
        for (const side of [-1, 1]) sackLaid(mould, { at: [side * 19.4, 0, 6], size: [27, 18.6, 7.6], turn: Math.PI / 2, tone: "#bd9c6a", band: "#7d4a34" }, 3 + side);
        for (const side of [-1, 1]) sackLaid(mould, { at: [0, side * 13, 20], size: [34, 13, 7.8], turn: side * 0.04, tone: "#c6a878", band: "#7d4a34" }, 8 + side);
        for (const x of [-1, 1]) for (const y of [-1, 1]) mould.tube(cloth("#c9ab74"), [[x * 38, y * 26, 2], [x * 35, y * 25, 32], [x * 3, y * 2, 74]], 1.7, 7);
        mould.tube({ kind: "metal", colour: "#7e8991" }, curve([0, 0, 72], [9, 0, 78], [2, 0, 86], 8), 2.4, 8);
        mould.lathe(mustard, 0, 0, 84, eased([[0, 0], [7, 0], [8, 7], [5, 13], [0, 14]], [0, 1.6, 3, 2, 0]), 24);
        mould.tube(cloth("#8f7a55"), [[0, 0, 96], [0, 0, 96 + rope]], 1.8, 6);
    });
export const cargoBarge = (): Mould =>
    model("cargo barge", (mould) => {
        const at = shelled(mould, { kind: "painted", colour: "#ffffff", tint: 1 }, 244, 50, 13, { rise: 7, bow: 3, stern: 6, inner: "#5d422d" });
        gunwale(mould, wood("#96703f"), at, 2);
        mould.slab(wood("#5d422d"), [softly([[-98, -14], [30, -19], [84, -12], [84, 12], [30, 19], [-98, 14]], 8)], 0.4, 2, 0.6);
        for (let board = 0; board < 6; board++) mould.box(wood(of(woods[1].planks, board), 1), 66 + board * 6.6, 0, 9, 6, at(0.55 + board * 0.055, 1)[1] * 1.8, 2.4, 0.8);
        mould.lathe(steel, 92, 0, 11, eased([[0, 0], [4, 0], [3, 6], [4.6, 8], [0, 9]], [0, 1, 1, 1.4, 0]), 16);
        for (const [x, y, tone] of [[-14, -9, "#8f6440"], [-13, 10, "#9c7049"], [4, 0, "#85593a"]] as const) mould.within(placed(moved(x, y, 4), sized(0.5, 0.6, 0.72)), () => kegged(mould, 0, 0, tone));
        for (const [x, y, z, turn, tone] of [[26, -8, 4, 0.1, "#bd9c6a"], [27, 9, 4, -0.12, "#b8996a"], [46, 0, 4, 1.5, "#c4a676"], [33, 1, 14, 0.4, "#c6a878"]] as const) sackLaid(mould, { at: [x, y, z], size: [13, 8.6, 5.4], turn, tone }, x);
        mould.box(paint("#7d4236"), -70, 0, 4, 50, 33, 26, 2.6);
        mould.box(paint("#d0b98c"), -70, 0, 24, 51, 34, 4, 1.4);
        mould.box(paint("#4a5a5c"), -70, 0, 29, 58, 39, 4, 2);
        const warm: Skin = { kind: "glow", colour: "#ffd48a", glow: 0.62 };
        for (const side of [-1, 1]) {
            mould.box(warm, -95.4, side * 8.6, 13, 1.4, 10, 9, 0.4);
            for (const x of [-82, -58]) mould.box(warm, x, side * 16.8, 13, 12, 1.2, 9, 0.4);
        }
        mould.lathe(dark, -56, 8, 30, eased([[0, 0], [4, 0], [4, 15], [5, 16], [5, 19], [0, 19]], [0, 0.6, 0.6, 0.8, 0.8, 0]), 16);
        mould.tube({ kind: "painted", colour: "#a8402f" }, ringOf(6.4, 0, 20).map(([x, y]): Vec => [-70 + x, y, 34.4]), 1.8, 7);
    });
export const quayCrane = (reach: number): Mould =>
    model(`cargo crane${reach}`, (mould) => {
        const iron = paint("#58707f");
        mould.lathe(paint("#46555f"), 0, 0, 0, eased([[0, 0], [12, 0], [12, 5], [7, 8], [0, 8]], [0, 1, 2, 1, 0]), 26);
        mould.lathe(iron, 0, 0, 6, eased([[0, 0], [5.4, 0], [4.4, 140], [0, 142]], [0, 0.6, 1.4, 0]), 20);
        mould.box(iron, reach / 2 - 6, 0, 138, reach + 20, 6, 8, 2);
        mould.tube(iron, [[2, 0, 96], [reach * 0.66, 0, 138]], 2.6, 8);
        mould.within(placed(moved(reach, 3.6, 141), spun(Math.PI / 2, 0)), () => mould.lathe(mustard, 0, 0, 0, eased([[0, 0], [8, 0], [6.4, 3.6], [8, 7.2], [0, 7.2]], [0, 0.6, 1.6, 0.6, 0]), 24));
        mould.box(mustard, -10, 0, 62, 14, 13, 18, 3);
        mould.tube(steel, [[-10, 8, 71], [-10, 15, 71], [-10, 15, 60]], 1.6, 7);
    });

import { mix } from "../Geometry.ts";
import { clay, gloss } from "./Clay.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { awning, lamplit, of, pane, ringOf, steel, upturned } from "./Outdoors.ts";
import { brass, facade, luck, whole } from "./Props.ts";

export const neon = { pink: "#ff4fa6", blue: "#3fbfff", mint: "#3fe0a8", gold: "#ffbe45", violet: "#9a7bff", red: "#ff5a52" } as const;
export type Tone = keyof typeof neon;
export type Icon = "bowl" | "cat" | "star" | "fish" | "heart" | "cup" | "note" | "ghost";
export const tubed = (colour: string, glow = 0.34): Skin => ({ kind: "glow", colour, glow });
export const paint = (colour: string): Skin => ({ kind: "painted", colour });
export const stone = (colour: string): Skin => ({ kind: "stone", colour });
export const metal = (colour: string): Skin => ({ kind: "metal", colour });
export const wood = (colour = "#a3745c"): Skin => ({ kind: "wood", colour });
const own: Skin = { ...paint("#ffffff"), tint: 1 };
const trim: Skin = { ...paint("#ffffff"), tint: 2 };
const night = gloss("#2a2547");
export const warm = tubed("#ffd48a", 0.4);
export const beacon = tubed("#ff5a4a", 0.6);
const [red, tile, brow] = ["#d24a4e", "#4a4f8c", "#e0645a"].map(paint);

export const rounded = (wide: number, high: number, reach: number): Flat[] =>
    [0, 1, 2, 3].flatMap((corner) => Array.from({ length: 5 }, (_, step): Flat => {
        const turn = ((corner + step / 4) * Math.PI) / 2;
        return [(corner === 0 || corner === 3 ? 1 : -1) * (wide / 2 - reach) + Math.cos(turn) * reach, (corner < 2 ? 1 : -1) * (high / 2 - reach) + Math.sin(turn) * reach];
    }));
const bow = (x: number, y: number, wide: number, high: number, from = 0, to = whole, steps = 16): Flat[] => Array.from({ length: steps + 1 }, (_, step): Flat => [x + Math.cos(mix(from, to, step / steps)) * wide, y + Math.sin(mix(from, to, step / steps)) * high]);
const steam = (x: number, y: number): Flat[] => [[x, y], [x + 2, y - 2.4], [x - 0.6, y - 4.8], [x + 1, y - 7]];

const icons: Record<Icon, readonly Flat[][]> = {
    bowl: [[[-13, 0], [13, 0], ...bow(0, 0, 12, 11, 0.2, Math.PI - 0.2, 12), [-13, 0]], steam(-6, -4), steam(0, -4), steam(6, -4)],
    cat: [[[-10, -11], [-4.6, -6.6], [4.6, -6.6], [10, -11], ...bow(0, 1.6, 11, 9.6, -0.5, Math.PI + 0.5, 18), [-10, -11]], bow(-4.4, 1, 1, 1.4), bow(4.4, 1, 1, 1.4), [[-2, 5.4], [0, 6.8], [2, 5.4]]],
    star: [Array.from({ length: 11 }, (_, corner): Flat => [Math.sin(corner * 0.6283) * (corner % 2 ? 5.6 : 13), -Math.cos(corner * 0.6283) * (corner % 2 ? 5.6 : 13)])],
    fish: [[...bow(-3, 0, 10.4, 6.6, 0.5, whole - 0.5, 20), [13, 6.6], [10.6, 0], [13, -6.6], [6.1, 3.2]], bow(-8, -1.4, 0.9, 0.9)],
    heart: [Array.from({ length: 25 }, (_, step): Flat => { const turn = (step / 24) * whole; return [12.4 * Math.sin(turn) ** 3, -0.8 * (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) - 0.6]; })],
    cup: [[[-9, -3], [6, -3], [5, 9], [2.4, 11], [-5.4, 11], [-8, 9], [-9, -3]], bow(6, 2.6, 5.4, 4, -1.3, 1.5, 9), steam(-4, -6), steam(1.6, -6)],
    note: [[...bow(-6, 8, 4, 3, 0, whole, 12), [-2, 8], [-2, -10], [9, -12.4], [9, 5]], bow(5, 5.4, 4, 3)],
    ghost: [[...bow(0, -3, 10, 10, Math.PI, whole, 14), [10, 11], [6.6, 7.4], [3.3, 11], [0, 7.4], [-3.3, 11], [-6.6, 7.4], [-10, 11], [-10, -3]], bow(-3.8, -3, 1.2, 1.9), bow(3.8, -3, 1.2, 1.9)],
};
export const sign = (icon: Icon, isOn = true): Mould =>
    model(`neon sign ${icon}${isOn}`, (mould) => {
        mould.slab(metal("#5d5a80"), [rounded(42, 42, 11)], -5, 4, 1.4);
        mould.slab(night, [rounded(38.6, 38.6, 9.4)], -3, 2.8, 1);
        const glass: Skin = isOn ? { kind: "glow", colour: "#ffffff", tint: 1, glow: 0.3 } : { kind: "glass", colour: "#6b5f8d" };
        const loop = rounded(35, 35, 8);
        mould.tube(glass, [...loop, loop[0], loop[1]].map(([x, y]): Vec => [x, y, 1]), 1, 7);
        for (const line of icons[icon]) mould.tube(glass, line.map(([x, y]): Vec => [x, y, 1.2]), 1.5, 8);
    });

const roofs = {
    flat: (mould: Mould, wide: number, deep: number, seed: number): void => {
        for (let unit = 0; unit < 3; unit++) mould.box(paint(of(["#8d93b5", "#7a7fa6", "#9a9cc0"], unit + seed)), (unit - 1) * wide * 0.28, (luck(seed, unit) - 0.6) * deep * 0.4, 0, wide * 0.2, deep * 0.24, 5 + 4 * luck(seed, unit + 4), 1.2);
        mould.tube(steel, [[-wide * 0.3, -deep * 0.2, 4], [wide * 0.3, -deep * 0.2, 4]], 1, 6);
    },
    tank: (mould: Mould, wide: number, deep: number, seed: number): void => {
        roofs.flat(mould, wide * 0.8, deep, seed);
        const x = wide * (seed % 2 ? 0.2 : -0.2);
        for (const [legX, legY] of [[-6, -5], [6, -5], [-6, 5], [6, 5]]) mould.tube(steel, [[x + legX, legY, 0], [x + legX, legY, 13]], 1, 5);
        mould.lathe({ ...wood("#b5805f"), along: 2 }, x, 0, 12, eased([[0, 0], [10, 0], [10, 15], [0, 15]], 1), 20);
        mould.lathe(paint("#6a5f9c"), x, 0, 26.6, eased([[0, 0], [11.4, 0], [0, 8]], [0, 0.8, 0]), 20);
    },
    mast: (mould: Mould, wide: number, deep: number, seed: number): void => {
        roofs.flat(mould, wide, deep, seed);
        mould.tube(steel, [[0, 0, 0], [0, 0, 40]], (share) => 1.9 - 1.1 * share, 7);
        for (const up of [16, 27]) mould.tube(steel, [[-7 + up * 0.1, 0, up], [7 - up * 0.1, 0, up]], 0.8, 5);
        mould.ball(beacon, 0, 0, 42, 2.6);
    },
    garden: (mould: Mould, wide: number, deep: number, seed: number): void => {
        mould.box(clay("#8a5a5c"), 0, deep * 0.16, 0, wide * 0.8, deep * 0.4, 4, 1.2);
        for (let plant = 0; plant < 7; plant++) mould.blob({ kind: "foliage", colour: of(["#58a368", "#7cbf6a", "#3f8a63", "#e88aae"], plant + seed) }, (plant / 6 - 0.5) * wide * 0.7, deep * (0.1 + 0.16 * luck(seed, plant)), 6, 5.6 + 2 * luck(seed, plant + 9), 5, 5.4, 0.4, plant + seed, 2, 12);
        for (const side of [-1, 1]) mould.tube(wood(), [[side * wide * 0.3, -deep * 0.24, 0], [side * wide * 0.3, -deep * 0.24, 17]], 1.2, 6);
        mould.box({ kind: "cloth", colour: "#f3d9c0" }, 0, -deep * 0.24, 16, wide * 0.7, deep * 0.36, 1.6, 0.7);
    },
    slope: (mould: Mould, wide: number, deep: number): void => upturned(mould, trim, 0, 0, 1, wide * 1.24, deep * 1.36, 20, paint("#c2466c"), 6),
    dome: (mould: Mould, wide: number, deep: number): void => {
        const reach = Math.min(wide, deep) * 0.42;
        mould.lathe(trim, 0, 0, 0, eased([[0, 0], [reach + 3, 0], [reach + 3, 5], [0, 5]], 1.2), 28);
        mould.lathe({ kind: "glass", colour: "#7fc4e6", glow: 0.12 }, 0, 0, 4, eased([[reach, 0], [reach * 0.94, reach * 0.4], [reach * 0.6, reach * 0.82], [0, reach]], [0, 4, 4, 0], 4), 28);
        for (let rib = 0; rib < 8; rib++) mould.within(spun((rib / 8) * whole), () => mould.tube(brass, Array.from({ length: 7 }, (_, step): Vec => [Math.cos((step / 6) * 1.57) * reach * 1.02, 0, 4 + Math.sin((step / 6) * 1.57) * reach * 1.02]), 0.7, 5));
        mould.ball(tubed(neon.gold, 0.5), 0, 0, reach + 7, 2.6);
    },
};
export type Front = readonly [wide: number, high: number, deep: number, face: number, roof: keyof typeof roofs, seed: number, tone?: Tone];
export const paneOf = ([wide, high, , face, , , tone]: Front, row: number, place: number) => {
    const [foot, flat] = [tone ? 33 : 24, high - 4];
    const [rows, across] = [Math.max(1, Math.round((flat - foot - 4) / 19)), Math.max(2, Math.round((wide - 6) / (face === 3 ? 11 : 13)))];
    const [pitch, gap] = [(flat - foot - 3) / rows, (wide - 7) / across];
    const [broad, tall, low] = [[0.6, 0.72, 1.4], [0.92, 0.62, 1], [0.66, 0.72, 1], [0.56, 0.92, -1]][face];
    return { rows, across, gap, foot, flat, x: (place - (across - 1) / 2) * gap, up: foot + 3 + row * pitch + low, wide: gap * broad, high: pitch * tall - (face ? 0 : 2.8) };
};

export const house = (front: Front): Mould =>
    model(`neon house ${front.join()}`, (mould) => {
        const [wide, high, deep, face, roof, seed, tone] = front;
        const [half, { rows, across, gap, foot, flat }] = [deep / 2, paneOf(front, 0, 0)];
        mould.box(stone("#77759c"), 0, 0, -6, wide + 3, deep + 3, 9, 1.4);
        mould.box(own, 0, 0, 0, wide, deep, high, 2.6);
        mould.box(trim, 0, 0, high - 1, wide + 4, deep + 4, 5, 1.6);
        mould.box({ ...own, colour: "#8f8fa8" }, 0, -0.4, high + 1.4, wide - 3, deep - 3.6, 3, 0.8);
        mould.within(moved(0, 0, high + 4), () => roofs[roof](mould, wide, deep, seed));
        for (let row = 0; row < rows; row++)
            for (let place = 0; place < across; place++) {
                const { x, up, wide: broad, high: tall } = paneOf(front, row, place);
                if (face === 1 && !place) mould.box(trim, 0, half, up - 4, wide + 1.6, 3, 2.6, 1);
                if (!face) mould.box(trim, x, half, up - 1.4, broad * 1.3, 1.8, tall + 2.8, 0.8);
                pane(mould, lamplit(true, seed + 3, row * across + place, 0.66), x, half + (face ? 0.4 : 1.1), up, broad, tall);
                if (face !== 2) continue;
                mould.box(trim, x, half + 3, up - 2.6, gap * 0.86, 7, 1.8, 0.7);
                mould.box({ ...trim, colour: "#d6d6e6" }, x, half + 6, up - 1, gap * 0.86, 1.2, 4.6, 0.5);
                if (luck(seed, place + row * 7) > 0.6) mould.blob({ kind: "foliage", colour: "#5da56a" }, x, half + 4.6, up + 4, 2.8, 2, 2.6, 0.4, place, 2, 8);
            }
        if (face === 3) for (let rib = 0; rib <= across; rib++) mould.box(trim, (rib - across / 2) * gap, half + 0.6, foot, 2.2, 3.4, flat - foot, 1);
        if (!tone) {
            mould.box(trim, 0, half, 0, 14, 2.6, 19, 1);
            return pane(mould, warm, 0, half + 1.6, 1, 9, 15);
        }
        mould.box(night, 0, half - 0.6, 0, wide - 5, 3, 24, 1);
        for (const side of [-1, 1]) pane(mould, warm, side * wide * 0.24, half + 1.1, 5, wide * 0.32, 15);
        pane(mould, tubed("#ffe9bd", 0.3), 0, half + 1.1, 1, wide * 0.12, 19);
        for (let ware = 0; ware < 6; ware++) mould.ball(gloss(of(Object.values(neon), ware + seed)), (ware < 3 ? -1 : 1) * wide * 0.24 + ((ware % 3) - 1) * wide * 0.09, half + 2, 7, 2.2);
        awning(mould, 0, half + 1, 29, wide + 2, 9, 7, Math.max(5, Math.round(wide / 8)), 2);
        const loop = rounded(wide + 5.4, deep + 5.4, 3);
        mould.tube(tubed(neon[tone]), [...loop, loop[0]].map(([x, y]): Vec => [x, y, high + 2.4]), 1.05, 6);
        if (seed % 2) for (const side of [-1, 1]) mould.tube(tubed(neon[tone]), [[side * (wide / 2 + 0.6), half + 0.8, foot], [side * (wide / 2 + 0.6), half + 0.8, high]], 1.05, 6);
    });

const covers = { street: ["#ddd6f4", "#8782c2", "#c3bdea"], garden: ["#f1e4cd", "#c6ad92", "#ecdcc2"], steel: ["#c2bee6", "#6c69a8", "#a5a1d4"], dock: ["#cdb17c", "#807cb6", "#b0abdc"] } as const;
export const cover = (look: keyof typeof covers, variant: number): Mould =>
    model(`neon cover ${look}${variant}`, (mould) => {
        const [rim, field, raised] = covers[look].map((colour, part) => (look === "garden" ? stone(colour) : part ? paint(colour) : metal(colour)));
        mould.lathe(rim, 0, 0, 0, eased([[29.6, -4], [29.6, 5.4], [26.4, 7], [24.6, 5.4]], [0, 2.4, 1.4, 0]), 52);
        mould.lathe(field, 0, 0, 0, eased([[25.4, 4.4], [0, 5.2]], 0), 48);
        mould.tube(raised, ringOf(21.4, 5.2, 40), 1.1, 6);
        const around = (count: number, each: (turn: number) => void) => { for (let part = 0; part < count; part++) mould.within(spun((part / count) * whole), () => each(part)); };
        if (variant === 0) around(5, () => { mould.blob(raised, 10.4, 0, 5, 7.4, 5.4, 1.9, 0, 0, 1, 16); mould.ball(field, 16.6, 0, 6.4, 1.8); });
        else if (variant === 1) for (const [x, y] of [[-10, -8], [10, -8], [0, 1], [-10, 10], [10, 10]]) for (const reach of [9, 5]) mould.tube(raised, Array.from({ length: 9 }, (_, step): Vec => [x + Math.cos(Math.PI + (step / 8) * Math.PI) * reach, y + 2 + Math.sin(Math.PI + (step / 8) * Math.PI) * reach, 5.4]), 1.2, 6);
        else if (variant === 2) for (let stud = 0; stud < 21; stud++) { const [x, y] = [((stud + 2) % 5) * 7.4 - 14.8, Math.floor((stud + 2) / 5) * 7.4 - 14.8]; if (Math.hypot(x, y) < 18) mould.box(raised, x, y, 4, 5.4, 5.4, 2.8, 1.2); }
        else if (variant === 3) around(8, () => mould.box(raised, 13, 0, 4, 11, 4.4, 2.8, 1.3));
        else around(12, (part) => mould.ball(raised, part % 2 ? 9 : 16, 0, 5, 2.8, 2.8, 1.8));
        if (variant !== 2) mould.ball(raised, 0, 0, 5, 3.8, 3.8, 2);
    });

export const lookoutTower = (): Mould =>
    model("neon lookout tower", (mould) => {
        const [signal, pale] = ["#f0603f", "#f6dcc4"].map(paint);
        const out = (up: number) => 3.6 + 27 * (1 - up / 232) ** 1.9;
        const levels = [0, 32, 62, 92, 120, 146, 170, 192, 213, 232];
        for (const [part, up] of levels.slice(1).entries()) {
            const [low, skin] = [levels[part], part % 4 < 2 ? signal : pale];
            for (const y of [-1, 1]) {
                for (const side of [-1, 1]) {
                    mould.tube(skin, [[side * out(low), y * out(low), low], [side * out(up), y * out(up), up]], 2.8 - up / 160, 7);
                    mould.tube(skin, [[side * out(low), y * out(low), low], [-side * out(up), y * out(up), up]], 1.2, 5);
                }
                mould.tube(skin, [[-out(up), y * out(up), up], [out(up), y * out(up), up]], 1.6, 5);
            }
        }
        for (const [up, wide] of [[88, 32], [166, 21]]) {
            mould.box(pale, 0, 0, up, wide, wide, 15, 2.6);
            for (const x of [-0.3, 0, 0.3]) pane(mould, warm, x * wide, wide / 2 + 0.4, up + 4, wide * 0.24, 8);
            mould.tube(tubed(neon.red, 0.4), [...rounded(wide + 3, wide + 3, 3), [wide / 2 + 1.5, 0]].map(([x, y]): Vec => [x, y, up + 1]), 1.2, 6);
        }
        mould.tube(steel, [[0, 0, 230], [0, 0, 258]], 1.4, 6);
        mould.ball(beacon, 0, 0, 260, 3);
    });

export const clockTower = (): Mould =>
    model("neon clock tower", (mould) => {
        const wall = clay("#d8805c");
        const edge = stone("#f6e6cc");
        const roof = paint("#2f8f94");
        mould.box(edge, 0, 0, -5, 58, 48, 12, 2);
        mould.box(edge, 0, 0, 5, 52, 43, 5, 1.6);
        mould.box(wall, 0, 0, 6, 42, 36, 94, 2);
        for (const side of [-1, 1]) for (let brick = 0; brick < 9; brick++) mould.box(edge, side * 18.6, 16.4, 10 + brick * 9.8, brick % 2 ? 8 : 5.4, 5, 6.4, 1.2);
        mould.box(edge, 0, 0, 97, 56, 49, 5, 1.8);
        mould.box(wall, 0, 0, 101, 48, 41, 38, 2);
        mould.box(edge, 0, 0, 138, 58, 51, 5, 1.8);
        for (const [x, y] of [[-20, 17], [20, 17], [-20, -17], [20, -17], [0, 17]]) mould.box(edge, x, y, 142, 6, 6, 17, 1.4);
        mould.box(tubed("#ffc56a", 0.36), 0, 0, 142, 30, 24, 15, 2);
        mould.lathe(brass, 0, 10, 143, eased([[0, 10], [2.4, 10], [4, 4], [6.4, 0], [0, 0]], [0, 1, 1.4, 0.6, 0]), 16);
        mould.box(edge, 0, 0, 158, 54, 47, 4, 1.4);
        mould.within(placed(moved(0, 0, 161), sized(0.76, 0.66, 1), spun(Math.PI / 4)), () => mould.lathe(roof, 0, 0, 0, eased([[0, 0], [54, 0], [50, 4], [24, 20], [6, 46], [0, 47]], [0, 1.4, 4, 10, 2, 0], 4), 4));
        mould.tube(brass, [[0, 0, 204], [0, 0, 220]], 1.2, 7);
        mould.ball(brass, 0, 0, 211, 3);
        for (const side of [-1, 1]) for (const [z, wide, tall] of [[22, 8, 15], [50, 8, 15], [76, 8, 13]]) { facade(mould, side * 9.4, 18, z, () => mould.slab(edge, [rounded(wide + 4, tall + 4, 4).map(([x, y]): Flat => [x, y - tall / 2])], -1, 2.2, 0.8)); pane(mould, side + z === 23 ? { kind: "glass", colour: "#4b5b8f" } : warm, side * 9.4, 19.4, z, wide, tall); }
        facade(mould, 0, 18.4, 0, () => { mould.slab(edge, [rounded(15, 40, 7)], -1, 2.4, 0.9); mould.slab({ kind: "wood", colour: "#a35a5c", along: 2 }, [rounded(10.6, 34, 5)], 0.6, 1.8, 0.7); });
        facade(mould, 0, 20.6, 120, () => {
            mould.lathe(brass, 0, 0, 0, eased([[0, 0], [18.4, 0], [18.4, 3], [15.6, 3.4], [15.4, 1.6]], [0, 1, 1, 0]), 40);
            mould.lathe({ kind: "glow", colour: "#fff0cf", glow: 0.26 }, 0, 0, 0, eased([[15.6, 1.6], [0, 2]], 0), 40);
            for (let hour = 0; hour < 12; hour++) mould.within(spun((hour / 12) * whole), () => mould.box(night, 12.6, 0, 1.6, hour % 3 ? 2 : 3.8, hour % 3 ? 1 : 1.6, 1, 0.4));
        });
        for (const side of [-1, 1]) mould.tube(tubed(neon.violet), [[side * 28, 25, 99], [side * 28, 25, 140]], 1.1, 6);
    });

const fur = gloss("#f2e6dc");
const blush = gloss("#f08fa6");
export const luckyCat = (mould: Mould, isGlad: boolean): void => {
    const red = gloss("#d63a4e");
    const inky = gloss("#3a2c40");
    mould.lathe(red, 0, 0, -4, eased([[0, 0], [48, 0], [48, 9], [44, 13], [0, 13]], [0, 2, 2, 2, 0]), 48);
    for (let knob = 0; knob < 15; knob++) mould.ball(tubed(neon.gold, 0.4), Math.cos((knob / 14) * Math.PI) * 47.6, Math.sin((knob / 14) * Math.PI) * 47.6, 2, 2.6);
    mould.blob(fur, 0, 0, 44, 33, 28, 36, 0.05, 3, 1.2, 40);
    for (const side of [-1, 1]) {
        mould.blob(fur, side * 19, 21, 16, 13, 14, 9, 0.06, side + 6, 1.2, 22);
        for (const toe of [-4, 0, 4]) mould.ball(blush, side * 19 + toe, 33.6, 17, 1.6, 1, 1.8);
        mould.within(placed(moved(side * 19, -2, 120), spun(side * 0.34, 1)), () => {
            mould.lathe(fur, 0, 0, -4, eased([[0, 0], [12, 0], [7, 14], [1, 24], [0, 24]], [0, 2, 8, 1.4, 0], 4), 22);
            mould.lathe(gloss("#ea7c96"), 0, 5.6, 0, eased([[0, 0], [6.6, 0], [3.6, 9], [0, 15]], [0, 1, 4, 0], 3), 16);
        });
    }
    mould.blob(fur, 0, 4, 102, 31, 27, 24, 0.04, 9, 1.2, 44);
    const face = (across: number, up: number, out = 0): Vec => [Math.sin(across) * Math.cos(up) * (31 + out), 4 + Math.cos(across) * Math.cos(up) * (27 + out), 102 + Math.sin(up) * (24 + out)];
    for (const side of [-1, 1]) {
        if (isGlad) { mould.ball(inky, ...face(side * 0.42, 0.5), 5, 3.4, 5.6); mould.ball({ kind: "glow", colour: "#ffffff", glow: 0.3 }, ...face(side * 0.42 + 0.06, 0.62, 3), 1.7); }
        else mould.tube(inky, Array.from({ length: 9 }, (_, step) => face(side * 0.42 + (step / 8 - 0.5) * 0.36, 0.44 + 0.16 * Math.sin((step / 8) * Math.PI), 0.4)), 1.5, 7);
        mould.ball(clay("#f3a7b6"), ...face(side * 0.68, 0.16, -1.4), 4.4, 3, 3);
        for (const whisker of [0, 1]) mould.tube(gloss("#8a7a86"), [face(side * 0.6, 0.28 - whisker * 0.18, 0.4), [side * 38, 20, 104 - whisker * 9]], 0.7, 5);
        mould.tube(inky, Array.from({ length: 7 }, (_, step) => face(side * (step / 6) * 0.26, 0.2 - 0.1 * Math.sin((step / 6) * Math.PI), 0.5)), 1.1, 6);
    }
    mould.ball(gloss("#ea6a86"), ...face(0, 0.32, 0.6), 2.8, 2, 2);
    if (isGlad) mould.ball(gloss("#d63a4e"), ...face(0, 0.02, -1), 4, 2, 3.4);
    mould.tube(red, ringOf(26.6, 78, 30).map(([x, y, z]): Vec => [x, y * 0.92 + 2, z - y * 0.1]), 3.6, 9);
    mould.ball(brass, 0, 29, 74, 7);
    mould.box(inky, 0, 35, 71.6, 7, 2, 1.6, 0.6);
    mould.within(placed(moved(-12, 38, 41), spun(-0.85, 0), sized(1, 0.86, 1), spun(0.16)), () => {
        mould.slab(metal("#ffc93f"), [bow(0, 0, 13, 17, 0, whole, 28).slice(1)], -2, 5, 1.6);
        mould.tube(metal("#e29a26"), bow(0, 0, 9.4, 13, 0, whole, 24).map(([x, y]): Vec => [x, y, 3]), 0.9, 6);
        for (const up of [-5, 0, 5]) mould.box(metal("#e29a26"), 0, up, 2.4, 7, 1.6, 1.2, 0.5);
    });
    mould.tube(fur, curve([-29, 6, 58], [-35, 18, 48], [-24, 29, 42], 8), 7.4, 12);
    mould.tube(fur, curve([-24, -20, 24], [-52, -16, 30], [-44, -10, 62], 10), (share) => 6 - 1.6 * share, 10);
};
export const catArm = (mould: Mould): void => {
    mould.tube(fur, [[0, 2, 0], [1, -16, 1], [2, -31, 2]], (share) => 8.6 + 1.6 * share, 14);
    mould.ball(fur, 2, -38, 3, 11.6, 10.6, 9);
    mould.ball(blush, 2, -36.4, 10.4, 4.6, 3.8, 2);
    for (const toe of [-5, 2, 9]) mould.ball(blush, toe, -44, 9.6, 2, 2, 1.4);
    mould.ball(metal("#ffc93f"), 1.7, -25, 12, 3);
    mould.tube(gloss("#d63a4e"), Array.from({ length: 15 }, (_, step): Vec => [1.7 + 10.4 * Math.cos((step / 14) * Math.PI), -26.4, 1.6 + 10.4 * Math.sin((step / 14) * Math.PI)]), 1.8, 7);
};

export const container = (): Mould =>
    model("neon container", (mould) => {
        const skin = (colour: string): Skin => ({ ...paint(colour), tint: 1 });
        mould.box(skin("#ffffff"), 0, 0, 0, 48, 20, 21, 1.2);
        for (let rib = 0; rib < 11; rib++) { mould.box(skin("#ececec"), rib * 4 - 20, 10, 2.4, 1.8, 1.6, 16.4, 0.6); mould.box(skin("#e6e6e6"), rib * 4 - 20, 0, 20.4, 2, 17, 1.2, 0.5); }
        for (const x of [-23, 23]) mould.box(skin("#d8d8d8"), x, 9.4, 0, 3, 2.4, 21, 0.7);
        for (const up of [0, 18.6]) mould.box(skin("#d8d8d8"), 0, 9.8, up, 48, 2, 2.6, 0.7);
        mould.box({ kind: "paper", colour: "#f4ecdf" }, 13, 10.9, 11, 9, 0.8, 5, 0.3);
    });

export const gantry = (): Mould =>
    model("neon gantry", (mould) => {
        const [signal, pale, base, gold] = ["#e0523f", "#f0e6dc", "#4a4a6e", "#f0b43c"].map(paint);
        for (const y of [-26, 26]) {
            for (const side of [-1, 1]) {
                mould.box(base, side * 34, y, -2, 24, 9, 9, 3);
                for (let part = 0; part < 5; part++) mould.box(part % 2 ? pale : signal, side * (34 - part * 1.6), y, 5 + part * 25, 8, 8, 25.4, 1);
            }
            mould.box(signal, 0, y, 62, 62, 6, 7, 1.2);
            mould.box(signal, 0, y, 126, 66, 8, 9, 1.6);
            mould.tube(pale, [[-31, y, 8], [28, y, 62]], 2, 7);
        }
        for (const y of [-9, 9]) {
            for (const up of [134, 152]) mould.tube(signal, [[-92, y, up], [74, y, up]], 2.6, 8);
            for (let part = 0; part < 11; part++) mould.tube(pale, [[-92 + part * 15, y, part % 2 ? 134 : 152], [-77 + part * 15, y, part % 2 ? 152 : 134]], 1.4, 6);
            mould.tube(steel, curve([-88, y, 153], [-30, y, 190], [20, y, 176], 8), 1.1, 5);
            for (const x of [-69, -55]) mould.tube(steel, [[x, y, 126], [x, y, 74]], 0.8, 5);
        }
        mould.box(gold, 52, 0, 126, 26, 26, 22, 2.6);
        pane(mould, warm, 52, 13.4, 133, 18, 10);
        mould.box(signal, 20, 0, 150, 7, 20, 28, 1.6);
        for (const [x, up] of [[20, 181], [-92, 156]]) mould.ball(beacon, x, 0, up, 3);
        mould.box(base, -62, 0, 125, 20, 24, 9, 2);
        mould.box(gold, -62, 0, 70, 40, 19, 4, 1.2);
    });

export const pagoda = (): Mould =>
    model("neon pagoda", (mould) => {
        mould.box(stone("#a09cb8"), 0, 0, -5, 62, 58, 12, 1.8);
        mould.box(stone("#b8b3cc"), 0, 0, 5, 54, 50, 4, 1.4);
        for (const [step, [z, wide]] of ([[8, 40], [50, 34], [88, 28]] as const).entries()) {
            mould.box(clay("#efe2d0"), 0, 0, z, wide, wide * 0.92, 27, 1.2);
            for (const x of [-0.5, -0.17, 0.17, 0.5]) mould.box(red, x * wide, wide * 0.46, z, 3.4, 3.4, 27, 0.8);
            for (const x of [-0.33, 0.33]) pane(mould, warm, x * wide, wide * 0.46 + 0.8, z + 6, wide * 0.18, 14);
            if (step) pane(mould, warm, 0, wide * 0.46 + 0.8, z + 6, wide * 0.18, 14);
            else mould.box(wood("#8c3f44"), 0, wide * 0.46, z, 9, 2, 19, 0.7);
            mould.box(red, 0, 0, z + 24, wide + 6, wide * 0.92 + 6, 4, 1);
            upturned(mould, tile, 0, 0, z + 28, wide * 1.72, wide * 1.64, 15, brow, 6);
        }
        mould.tube(brass, [[0, 0, 126], [0, 0, 158]], (share) => 1.9 - 1.2 * share, 7);
        for (let hoop = 0; hoop < 5; hoop++) mould.tube(brass, ringOf(5 - hoop * 0.6, 134 + hoop * 4, 14), 0.9, 6);
        mould.ball(tubed(neon.gold, 0.5), 0, 0, 160, 2.8);
    });

export const shrine = (): Mould =>
    model("neon shrine", (mould) => {
        mould.box(wood("#a3745c"), 0, 0, 0, 66, 40, 7, 1.4);
        mould.box(clay("#efe2d0"), 0, -4, 6, 50, 26, 26, 1.2);
        for (const x of [-27, -10, 10, 27]) mould.box(red, x, 14, 6, 4, 4, 27, 1);
        for (const x of [-18, 18]) pane(mould, warm, x, 9.6, 10, 11, 16);
        mould.box(wood("#7a3a40"), 0, 9, 7, 13, 2, 21, 0.8);
        mould.box(red, 0, 0, 31, 62, 36, 4, 1.2);
        upturned(mould, tile, 0, 0, 35, 92, 60, 24, brow, 8);
        mould.tube({ kind: "cloth", colour: "#e6cf9c" }, curve([-9, 17, 31], [0, 18, 25], [9, 17, 31], 8), 2, 8);
        for (let step = 0; step < 3; step++) mould.box(stone("#b8b3cc"), 0, 22 + step * 4, 0, 22, 5, 6 - step * 2, 1);
    });

export const railCar = (mould: Mould, kind: "head" | "car" | "open"): void => {
    const shell = gloss("#c9c8ea");
    mould.box(shell, 0, 0, 0, 57, 17, kind === "open" ? 11 : 21, 6);
    mould.box(gloss("#e0509a"), 0, 0.5, 2.4, 56, 17.4, 4, 1.8);
    if (kind === "open") return mould.box(wood("#a3745c"), 0, 0, 9.4, 46, 10, 2.4, 1);
    for (const x of [-20.5, -7, 6.5, 20]) mould.box(tubed("#ffd992", 0.36), x, 8, 9.4, 10.4, 1.8, 7.4, 0.8);
    mould.box(gloss("#a5a6d2"), 0, 0, 20, 34, 9, 2.4, 1);
    if (kind === "head") { mould.box({ kind: "glass", colour: "#3f5f92" }, 25, 0, 8, 9, 13, 9.4, 2.6); for (const y of [-4, 6]) mould.ball(tubed("#fff0c0", 0.6), 28.4, y, 5, 1.8, 2.2, 2.2); }
};
export const station = (): Mould =>
    model("neon station", (mould) => {
        const pale = paint("#8f8dc4");
        for (const side of [-1, 1]) for (const y of [-13, 13]) mould.box(pale, side * 42, y, -4, 6, 6, 84, 1.6);
        mould.box(pale, 0, 17, 24, 108, 10, 5, 1.6);
        mould.box(paint("#e9e4f6"), 0, 21.8, 28.6, 108, 1.8, 2, 0.6);
        mould.sheet(gloss("#d8448c"), 24, 10, (across, down) => [(across - 0.5) * 108, (down - 0.5) * 44, 78 + Math.sin(down * Math.PI) * 15], 1);
        for (let rib = 0; rib < 7; rib++) mould.tube(gloss("#ffa9d2"), Array.from({ length: 9 }, (_, step): Vec => [(rib / 6 - 0.5) * 104, (step / 8 - 0.5) * 45, 79 + Math.sin((step / 8) * Math.PI) * 15]), 1.3, 6);
        for (const y of [-22, 22]) mould.tube(tubed(neon.pink), [[-54, y, 78], [54, y, 78]], 1.6, 7);
        for (const x of [-26, 0, 26]) mould.ball(tubed("#ffe6b0", 0.5), x, 16, 74, 4, 4, 2.4);
        for (const side of [-1, 1]) mould.box(wood(), side * 22, 17, 29, 20, 5, 5, 1.4);
    });
export const pylon = (): Mould =>
    model("neon pylon", (mould) => {
        mould.box(stone("#8a88b4"), 0, 0, -46, 13, 13, 72, 3);
        mould.box(stone("#a5a2cc"), 0, 0, 22, 22, 18, 8, 2.4);
        mould.box(stone("#6f6d98"), 0, 0, -46, 22, 22, 16, 3);
    });

export const cabin = (mould: Mould, tone: string): void => {
    mould.tube(steel, [[0, -12, 0], [0, -6, 0]], 1.2, 6);
    mould.slab(gloss(tone), [rounded(18, 15, 5.6).map(([x, y]): Flat => [x, y + 2.6])], -4, 9, 3.2);
    mould.slab(tubed("#ffe6b0", 0.26), [rounded(11.6, 6, 2.2).map(([x, y]): Flat => [x, y + 0.6])], 4.6, 1.2, 0.5);
    mould.slab(gloss("#d9d2ea"), [rounded(19, 3.2, 1.5).map(([x, y]): Flat => [x, y - 5])], -4, 10.4, 1.2);
};
export const wheelRim = (mould: Mould, reach: number, count: number): void => {
    const ring = (out: number, z: number, thick: number, skin: Skin) => mould.tube(skin, ringOf(out, z, 72), thick, 7);
    const frame = metal("#8f8dc0");
    ring(reach, 3, 1.7, tubed(neon.violet, 0.3));
    ring(reach, -4, 1.9, frame);
    ring(reach - 13, 3, 1.4, tubed(neon.blue, 0.28));
    for (let spoke = 0; spoke < count; spoke++) mould.within(spun((spoke / count) * whole), () => {
        mould.tube(frame, [[6, 0, 0], [reach, 0, 0]], 1.2, 6);
        const [next, inner] = [(whole / count) * 0.5, reach - 13];
        for (const side of [-1, 1]) mould.tube(frame, [[Math.cos(next) * reach, side * Math.sin(next) * reach, 1], [inner, 0, 1]], 1, 5);
        mould.ball(tubed("#ffe6b0", 0.45), Math.cos(next) * reach, Math.sin(next) * reach, 5.4, 2);
    });
};

export const vending = (variant: number): Mould =>
    model(`neon vending ${variant % 3}`, (mould) => {
        mould.box({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 0, 23, 17, 46, 2.4);
        mould.box(tubed("#dff3ff", 0.24), -2, 8.4, 17, 14, 1.4, 24, 0.7);
        for (let can = 0; can < 9; can++) mould.lathe(gloss(of(["#e2504a", "#f0b43c", "#3f8fd0", "#3fae7a", "#b06ad0"], can * 2 + variant)), -6.4 + (can % 3) * 4.4, 9.4, 18.6 + Math.floor(can / 3) * 7.6, eased([[0, 0], [1.6, 0], [1.6, 5], [0, 5]], 0.5), 8);
        mould.box(night, -1, 8.6, 5, 15, 1.4, 6, 0.8);
        mould.box(tubed(neon.gold, 0.4), 8.4, 8.6, 27, 2.4, 1.2, 4, 0.5);
    });

export const launch = (mould: Mould, isGrand: boolean, tone: string): void => {
    const hull = (skin: Skin, grown: number, low: number, high: number) => {
        mould.wear(skin);
        mould.weave(44, 7, (side, ring) => {
            const [turn, share] = [(side / 44) * whole, ring / 6];
            const [across, along] = [Math.cos(turn), Math.sin(turn)];
            const flare = grown * (0.72 + 0.28 * Math.sin(share * 1.57));
            mould.corner(Math.sign(across) * Math.abs(across) ** 0.7 * 44 * flare, along * 17 * flare * (1 - 0.5 * Math.max(0, across) ** 3), mix(low, high, share) + 5 * Math.max(0, across) ** 3 * share, across * 0.5, along, 0.35);
        }, true);
    };
    const pale = paint("#d8d0e4");
    hull(paint(tone), 1, -6, 15);
    hull(pale, 1.04, 13, 17);
    mould.within(placed(moved(-1, 0, 14), sized(1, 1, 0.12)), () => mould.ball(wood("#a87c62"), 0, 0, 0, 41, 15, 6));
    const [from, long] = isGrand ? [-4, 60] : [-6, 36];
    mould.box(pale, from, 0, 14, long, 22, 21, 2);
    const panes = isGrand ? 5 : 3;
    for (let place = 0; place < panes; place++) pane(mould, warm, from + (place - (panes - 1) / 2) * (long / panes), 11.4, 20, long / panes - 4, 11);
    if (isGrand) {
        upturned(mould, tile, from, 0, 35, 84, 38, 15, brow, 6);
        for (let lantern = 0; lantern < 5; lantern++) mould.ball(tubed(lantern % 2 ? neon.gold : neon.red, 0.26), from - 32 + lantern * 16, 20, 29 + (lantern % 2) * 1.6, 4.2, 4.2, 4.8);
    } else { mould.box(paint(tone), from, 0, 34, long + 7, 26, 5, 2.2); mould.tube(steel, [[from - 8, 0, 38], [from - 8, 0, 54]], 1, 6); mould.ball(tubed("#fff0c0", 0.5), from - 8, 0, 55, 2.2); }
};

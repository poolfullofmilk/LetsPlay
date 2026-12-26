import { bone, clay, cut, egg, sculpt } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import type { Look } from "./Folk.ts";
import { guest } from "./Folk.ts";
import { harp, instrument } from "./Indoors.ts";
import { blend } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { of, ringOf, softly } from "./Outdoors.ts";
import { brass, ink, luck, whole } from "./Props.ts";

const own: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
const trim: Skin = { kind: "cloth", colour: "#ffffff", tint: 2 };
const linen: Skin = { kind: "cloth", colour: "#efe4d0" };
const gilt: Skin = { kind: "metal", colour: "#d8a53c" };
const walnut: Skin = { kind: "wood", colour: "#5a3a2a" };
const varnish: Skin = { kind: "wood", colour: "#b05c2c" };
export const ivory: Skin = { kind: "painted", colour: "#cdb990" };
const frost: Skin = { kind: "cotton", colour: "#8ba6d6" };

export const coupe = (isFull = true): Mould =>
    model(`ball coupe${isFull}`, (mould) => {
        mould.lathe({ kind: "glass", colour: "#d3dfe2" }, 0, 0, 0, eased([[0, 0], [3.3, 0], [2.9, 0.7], [0.6, 1.5], [0.6, 6.4], [2.8, 7.6], [5.5, 10.2], [5.9, 12.2], [5.3, 12.2], [5, 11]], [0, 0.3, 0.3, 0.6, 0.8, 1, 1.4, 0.2, 0.2, 0]), 20);
        mould.lathe({ kind: "glass", colour: isFull ? "#f0be55" : "#c3d2d6" }, 0, 0, 11, eased([[5.2, 0], [0, 0.1]], 0), 18);
    });

export const glassTower = (toys: Diorama, x: number, y: number, z: number, size: number): number => {
    const [far, high] = [11.5 * size, 12 * size * toys.squash];
    for (const [level, limit] of [2.01, 1.6, 1.01, 0.6, 0.1].entries()) {
        const shift = level % 2 ? 1 / 3 : 0;
        for (let row = -3; row < 4; row++) for (let place = -4; place < 5; place++) {
            const [across, down] = [place + row / 2 + shift * 1.5, (row + shift) * 0.866];
            if (Math.hypot(across, down) < limit) toys.put(coupe(), x + across * far, y + down * far * toys.squash, { size, z: z + level * high, turn: row });
        }
    }
    return z + 5 * high;
};

export const magnum = (): Mould =>
    model("ball magnum", (mould) => {
        mould.lathe({ kind: "glass", colour: "#3f6246" }, 0, 0, 0, eased([[0, 0], [4, 0], [4.2, 11], [1.6, 17], [1.5, 22], [0, 22]], [0, 0.8, 4, 2.4, 0.4, 0]), 20);
        mould.lathe({ kind: "metal", colour: "#e6bd55" }, 0, 0, 16.4, eased([[2, 0], [1.9, 7], [0, 8]], [0.2, 0.9, 0]), 16);
        mould.lathe({ kind: "paper", colour: "#eadbb8" }, 0, 0, 3.6, eased([[4.3, 0], [4.4, 5.4]], 0), 20);
    });

export const wineCooler = (): Mould =>
    model("ball cooler", (mould) => {
        mould.lathe({ kind: "metal", colour: "#c9ccd2" }, 0, 0, 0, eased([[0, 0], [6, 0], [5, 2], [8, 6], [9, 15], [9.8, 16], [8.6, 16], [8, 13]], [0, 0.8, 0.8, 3, 1, 0.4, 0.4, 0]), 26);
        for (const side of [-1, 1]) mould.tube(brass, ringOf(2.4, 0, 12).map(([x, z]): Vec => [side * 9.8 + x * 0.4, z, 11 + x]), 0.7, 5);
        for (let ice = 0; ice < 7; ice++) mould.box({ kind: "glass", colour: "#cfe3ea" }, Math.cos(ice * 2.4) * 5, Math.sin(ice * 2.4) * 5, 13, 3.6, 3.6, 3.4, 1);
        for (const [x, y, lean] of [[-2.6, -1, -0.3], [3, 0.6, 0.34]] as const) mould.within(placed(moved(x, y, 6), spun(lean, 1), sized(0.8)), () => {
            mould.lathe({ kind: "glass", colour: "#3f6246" }, 0, 0, 0, eased([[0, 0], [4, 0], [4.2, 11], [1.6, 17], [1.5, 20]], [0, 0.8, 4, 2.4, 0]), 18);
            mould.lathe({ kind: "metal", colour: "#e6bd55" }, 0, 0, 16.4, eased([[2, 0], [1.9, 7], [0, 8]], [0.2, 0.9, 0]), 14);
        });
    });

export const glassSlipper = (): Mould =>
    model("ball slipper", (mould) => {
        const glass: Skin = { kind: "glass", colour: "#b9e2f4" };
        sculpt(mould, glass, 0.7, [egg(6.6, 0, 1.9, 4.4, 2.6, 2, 0.4), bone([4.6, 0, 2.2], [-6, 0, 7.6], 2.3, 2.2, 1.6), egg(-6.8, 0, 9.2, 2.7, 2.4, 2.6, 1), bone([-7.6, 0, 7], [-8.4, 0, 0.6], 1.3, 0.65, 0.8), cut(egg(-1.8, 0, 9.6, 6, 1.6, 4.4, 0.4)), cut(egg(-6.4, 0, 12, 1.8, 1.5, 3.4, 0.3))]);
        mould.ball({ kind: "glow", colour: "#f2fbff", glow: 0.6 }, 6.6, 0.6, 4.1, 1.1, 1.1, 0.8);
        mould.blob({ kind: "metal", colour: "#e6bd55" }, 4.4, 0, 4.4, 1.5, 1.5, 0.8, 0.1, 2, 2, 9);
    });

const bell = (mould: Mould, skin: Skin, low: number, high: number, wide: number, folds: number, deep: number, seed: number, waist = 4.7): void => {
    const sides = Math.max(48, folds * 6);
    mould.weave(sides, 9, (side, row) => {
        if (!side && !row) mould.wear(skin);
        const [turn, share] = [(side / sides) * whole, 1 - row / 8];
        const reach = waist + (wide - waist) * share ** 0.66 + deep * share * Math.sin(turn * folds + seed);
        const lean = Math.cos(turn * folds + seed) * 0.6 * share;
        mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach, low + (high - low) * (1 - share ** 1.3), Math.cos(turn - lean), Math.sin(turn - lean), 0.45 + 0.7 * (1 - share));
    }, true);
};
const ribbon = (mould: Mould, x: number, y: number, z: number): void => {
    for (const side of [-1, 1]) {
        mould.blob(trim, x + side * 2.2, y, z, 2.4, 1.1, 1.5, 0.08, side + 3, 1.4, 10);
        mould.tube(trim, [[x + side * 0.6, y - 0.2, z], [x + side * 1.7, y - 1.8, z - 4], [x + side * 2.2, y - 3.4, z - 8]], (share) => 0.9 - 0.4 * share, 6);
    }
    mould.ball(trim, x, y - 0.3, z, 1.1);
};
export const gown = (kind: number): Mould =>
    model(`ball gown${kind % 3}`, (mould) => {
        if (kind % 3 === 2) for (const [low, high, wide] of [[0.3, 8, 14], [5.4, 12, 11.6], [10, 16, 8.6]] as const) bell(mould, low === 5.4 ? trim : own, low, high, wide, 13, 0.7, low, wide * 0.56);
        else {
            bell(mould, own, 0.3, 16, kind % 3 ? 13.4 : 14, 11, 0.8, kind, 4.7);
            if (kind % 3) bell(mould, trim, 6, 16.4, 11.4, 6, 1.3, 1, 4.9);
            else mould.tube(trim, Array.from({ length: 73 }, (_, step): Vec => { const turn = (step / 72) * whole; const reach = 14.1 + 0.8 * Math.sin(turn * 11); return [Math.cos(turn) * reach, Math.sin(turn) * reach, 1.5 + 0.5 * Math.cos(turn * 22)]; }), 1, 6);
        }
        mould.tube(trim, ringOf(4.9, 16, 20), 0.8, 6);
        ribbon(mould, 0, -5.6, 16);
    });
export const lapGown = (kind: number): Mould =>
    model(`ball lap${kind % 2}`, (mould) => {
        const [folds, sides] = [9, 60];
        const laid = (skin: Skin, low: number, wide: number, out: number) => mould.weave(sides, 10, (side, row) => {
            if (!side && !row) mould.wear(skin);
            const [turn, share] = [(side / sides) * whole, 1 - row / 9];
            const wave = Math.sin(turn * folds + kind);
            const [far, fall] = [Math.min(1, share * 1.7), Math.max(0, (share - 0.5) * 2)];
            const reach = 4.8 + (wide - 4.8) * far + 0.9 * share * wave;
            const lean = Math.cos(turn * folds + kind) * 0.55 * share;
            mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach * 0.86 + out * far, 7 - 1.2 * far + (low - 5.8) * fall ** 1.1, Math.cos(turn - lean) * (0.2 + fall), Math.sin(turn - lean) * (0.2 + fall), 1.3 - fall);
        }, true);
        laid(own, -7.6, 10.6, 6.4);
        if (kind % 2) laid(trim, -0.6, 9.4, 5.2);
        mould.tube(trim, ringOf(4.9, 7.2, 20), 0.8, 6);
    });

export const dressShirt = (): Mould =>
    model("ball shirt", (mould) => {
        mould.blob(linen, 0, 3.8, 20.6, 2.2, 1.5, 4.4, 0, 0, 1, 12);
        for (const side of [-1, 1]) {
            mould.blob(clay("#f4ead8"), side * 1.4, 5.1, 24.4, 1.5, 0.8, 1.1, 0, 0, 1, 9);
            mould.sheet(own, 5, 7, (across, down): Vec => [side * (0.4 + across * 4.2 * (1 - 0.4 * down)), -4.9 - 1.6 * Math.sin(down * 1.7), 13.8 - down * 11], side);
            mould.sheet(own, 5, 7, (across, down): Vec => [side * (0.4 + across * 4.2 * (1 - 0.4 * down)), -4.7 - 1.6 * Math.sin(down * 1.7), 13.8 - down * 11], -side);
        }
    });

export const foldingFan = (): Mould =>
    model("ball fan", (mould) => {
        for (const front of [1, -1]) mould.sheet(own, 41, 5, (across, down): Vec => {
            const [turn, reach] = [0.32 + across * (Math.PI - 0.64), 4 + down * 6];
            return [Math.cos(turn) * reach, 0.5 * Math.sin(across * 20 * Math.PI) * (0.4 + down) + front * 0.05, Math.sin(turn) * reach];
        }, front);
        for (let rib = 0; rib < 9; rib++) { const turn = 0.32 + (rib / 8) * (Math.PI - 0.64); mould.tube(trim, [[0, 0, 0], [Math.cos(turn) * 9.6, 0, Math.sin(turn) * 9.6]], rib % 8 ? 0.28 : 0.55, 5); }
        mould.ball(gilt, 0, 0, 0, 0.9);
    });
export const eveningGloves = (): Mould =>
    model("ball gloves", (mould) => {
        for (const [x, y, z, turn] of [[0, -1.6, 0.9, 0.1], [0.6, 1.4, 2, -0.5]] as const) mould.within(placed(moved(x, y, z), spun(turn)), () => sculpt(mould, own, 0.8, [bone([-8, 0, 0.3], [2.4, 0.2, 0.2], 1.9, 1.3, 0.5), egg(3.6, 0.2, 0.2, 1.9, 1.7, 0.9, 0.8), ...[-1.2, -0.3, 0.6, 1.4].map((side, finger) => bone([4.6, side, 0.2], [8.2 - Math.abs(finger - 1.4) * 0.7, side * 1.5, -0.1], 0.62, 0.45, 0.3)), bone([2.6, 1.4, 0.2], [5, 3, 0], 0.62, 0.45, 0.5)]));
    });

export const velvetBench = (long = 56): Mould =>
    model(`ball bench ${long}`, (mould) => {
        const velvet: Skin = { kind: "felt", colour: "#ffffff", tint: 1 };
        for (const side of [-1, 1]) for (const y of [-8, 8]) mould.lathe(gilt, side * (long / 2 - 5), y, 0, eased([[0, 0], [1.5, 0], [1.2, 2], [2.8, 6], [2, 9], [0, 9]], [0, 0.4, 1, 2, 1, 0]), 12);
        mould.box(gilt, 0, 0, 8, long, 23, 3.2, 1.3);
        mould.box(velvet, 0, 0, 10.6, long - 1, 22.4, 7, 3);
        for (let button = 0; button < Math.round(long / 9); button++) for (const y of [-4.6, 4.6]) mould.ball({ ...velvet, colour: "#c9c9c9" }, (button + (y > 0 ? 0.7 : 0.3)) * 9 - long / 2 + 0.6, y, 17.4, 1.1, 1.1, 0.7);
        for (const side of [-1, 1]) mould.within(placed(moved(side * (long / 2 - 3), 11, 20), spun(Math.PI / 2, 0)), () => {
            mould.lathe(velvet, 0, 0, 0, eased([[0, 0], [3.8, 0], [3.8, 22], [0, 22]], 1.4), 18);
            mould.lathe(gilt, 0, 0, -0.5, eased([[0, 0], [1.8, 0], [0, 0.8]], 0.4), 12);
        });
    });

export const musicStand = (): Mould =>
    model("ball stand", (mould) => {
        mould.tube(brass, [[0, 0, 4], [0, 0, 16.4]], 0.7, 6);
        for (let leg = 0; leg < 3; leg++) mould.tube(brass, [[0, 0, 6], [Math.cos(leg * 2.1 + 0.5) * 5.4, Math.sin(leg * 2.1 + 0.5) * 5.4, 0.6]], 0.6, 5);
        mould.within(placed(moved(0, 0, 16.4), spun(0.5, 0)), () => {
            mould.box(walnut, 0, 0, 0, 15, 10, 1, 0.5);
            mould.box(walnut, 0, -5, 0.6, 15, 1.2, 1.8, 0.4);
            for (const side of [-1, 1]) {
                mould.box({ kind: "paper", colour: "#ecdfc2" }, side * 3.4, 0.2, 0.9, 6.4, 8.4, 0.6, 0.2);
                for (let stave = 0; stave < 4; stave++) mould.box({ kind: "paper", colour: "#8d7a62" }, side * 3.4, stave * 1.9 - 2.6, 1.3, 5, 0.5, 0.3, 0.1);
            }
        });
    });

export const violin = (): Mould =>
    model("ball violin", (mould) => {
        mould.slab(varnish, [softly([[-2.5, 0], [2.5, 0], [3.6, 2.4], [2, 4.7], [3, 7.4], [1.6, 9.2], [-1.6, 9.2], [-3, 7.4], [-2, 4.7], [-3.6, 2.4]], 1.3)], -0.9, 1.9, 0.7);
        mould.box({ ...walnut, colour: "#3f2b27", along: 1 }, 0, 9.6, 0.8, 1.3, 9, 0.9, 0.4);
        mould.box(linen, 0, 4, 0.9, 2.2, 0.5, 1, 0.2);
        mould.box({ ...walnut, colour: "#3f2b27" }, 0, 2, 0.8, 1, 2.8, 0.7, 0.3);
        for (const side of [-1, 1]) mould.box(ink, side * 1.6, 4.4, 0.92, 0.45, 2.2, 0.2, 0.1);
        mould.tube(varnish, [[0, 13.4, 0.9], [0, 15.6, 0.8], [0, 16.8, 0], [0, 16.2, -0.6]], 0.8, 7);
    });

export const chairCushion = (): Mould =>
    model("ball cushion", (mould) => {
        mould.lathe({ kind: "felt", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0], [9.4, 0], [9.8, 1.6], [8.6, 3.4], [0, 3.9]], [0, 0.8, 1, 1.4, 0]), 30);
        mould.tube({ kind: "cloth", colour: "#ffffff", tint: 2 }, ringOf(9.6, 1.6, 30), 0.7, 6);
        mould.ball({ kind: "cloth", colour: "#ffffff", tint: 2 }, 0, 0, 3.8, 1.3, 1.3, 0.7);
    });

export const gramophoneBox = (): Mould =>
    model("ball gramophone box", (mould) => {
        mould.box(walnut, 0, 0, 0, 34, 31, 3, 1.2);
        mould.box({ ...walnut, colour: "#7a4c30" }, 0, 0, 2.6, 29, 26, 11, 1.4);
        mould.box(walnut, 0, 0, 13, 32, 29, 2.6, 1);
        for (const side of [-1, 1]) mould.within(placed(moved(side * 7, 13.2, 8), spun(-Math.PI / 2, 0)), () => mould.lathe(gilt, 0, 0, 0, eased([[0, 0], [2.4, 0], [1.4, 0.8], [0, 1.2]], 0.3), 12));
        for (const x of [-13.4, 13.4]) for (const y of [-12, 12]) mould.ball(gilt, x, y, 15.4, 1.1);
        mould.lathe({ kind: "enamel", colour: "#38333e" }, -1, 2, 15.4, eased([[0, 0], [11.8, 0], [11.8, 1], [0, 1]], 0.4), 34);
        for (const reach of [5.8, 7.6, 9.4, 11]) mould.tube({ kind: "enamel", colour: "#625a68" }, ringOf(reach, 16.5, 30).map(([x, y, z]): Vec => [x - 1, y + 2, z]), 0.22, 3);
        mould.lathe({ kind: "paper", colour: "#c9566a" }, -1, 2, 16.4, eased([[3.8, 0], [0, 0.3]], 0), 20);
        mould.tube(gilt, [[16, 1, 8], [20.6, 1, 8], [20.6, 1, 3.4]], 0.9, 6);
        mould.ball(ink, 20.6, 1, 2.4, 1.6);
        mould.tube(gilt, [[7, 5, 18], [10.6, -5, 18.6], [7, -12, 19.6]], 1.1, 8);
    });
export const gramophoneHorn = (): Mould =>
    model("ball gramophone horn", (mould) => {
        mould.tube(gilt, [[7, -12, 19.6], [6, -14.6, 25], [4, -12.4, 32]], (share) => 1.2 + 0.9 * share, 10);
        const petals = 9;
        for (const inner of [false, true]) mould.within(placed(moved(4, -12.4, 31), spun(-0.42, 1), spun(-0.62, 0)), () => mould.weave(petals * 8, 12, (side, row) => {
            const [turn, share] = [(side / (petals * 8)) * whole, row / 11];
            const ridge = Math.abs(Math.cos((turn * petals) / 2));
            const reach = (2 + 19 * share ** 2.3) * (1 + 0.07 * share * (ridge - 0.6)) - (inner ? 0.5 : 0);
            const slope = 0.35 + 1.7 * share ** 1.4;
            const seam = ridge < 0.16 && share > 0.2;
            mould.wear(inner ? { kind: "enamel", colour: seam ? "#d8a53c" : ["#23100f", "#2c1213", "#371517", "#43181b", "#50191f", "#5c1b22", "#691d25", "#741f27", "#7d2229", "#86262b", "#8f2c2d", "#a2492f"][row] } : gilt);
            const flip = inner ? -1 : 1;
            mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach, share * 31 - share ** 6 * 1.6, flip * Math.cos(turn), flip * Math.sin(turn), -flip * slope);
        }, true));
        mould.within(placed(moved(4, -12.4, 31), spun(-0.42, 1), spun(-0.62, 0)), () => mould.tube(gilt, Array.from({ length: petals * 8 + 1 }, (_, side): Vec => { const turn = (side / (petals * 8)) * whole; const reach = 21 * (1 + 0.07 * (Math.abs(Math.cos((turn * petals) / 2)) - 0.6)); return [Math.cos(turn) * reach, Math.sin(turn) * reach, 29.4]; }), 0.9, 7));
    });

export const coachSnow = (): Mould =>
    model("ball coach snow", (mould) => {
        const snow: Skin = { kind: "cotton", colour: "#ffffff", tint: 1 };
        mould.blob(snow, -2, 0, 67, 20, 14.6, 7, 0.12, 3, 1.6, 26);
        mould.blob(snow, -2, 0, 77, 7.4, 6, 3.4, 0.1, 5, 2, 16);
        mould.blob(snow, 38, 0, 33.4, 8, 11, 2.8, 0.16, 7, 2, 16);
        for (const [x, y, z, wide] of [[-31, 16, 34, 9], [30, 16, 25, 7], [-31, -15, 34, 9], [30, -15, 25, 7], [27, 13, 56, 4.4], [27, -13, 56, 4.4]] as const) mould.blob(snow, x, y, z, wide, 2.8, 2.4, 0.14, x + y, 2, 12);
        for (const [x, y, wide] of [[-30, 19, 21], [32, 19, 17], [2, 6, 40]] as const) mould.blob(snow, x, y, 0, wide, 7, 4.4, 0.2, x, 1.6, 20);
    });

type Part = "violin" | "cello" | "bass" | "harp" | "piano" | "baton";
export interface Player {
    part: Part;
    coat: string;
    skin: string;
    look?: Look;
    dress?: string;
    size: number;
    turn: number;
}
const hidden = [[3, 0, 19], [0, 0, 16]] as const;
const sunken = [[3, 0, 10], [0, 0, 8]] as const;
const poses: Record<Part, { sits?: boolean; left: readonly [Vec, Vec]; shoulder: Vec; bend: Vec; hand: Vec; stroke: Vec; tool?: readonly [way: Vec, back: number, long: number, thick: number, tone: string] }> = {
    violin: { left: [[8.6, 7.4, 18.6], [10.6, 13.8, 24.2]], shoulder: [-4, 0, 22.8], bend: [-0.8, 0.1, -0.6], hand: [-2.8, 13, 27.8], stroke: [-2.3, 1.3, -0.1], tool: [[0.86, -0.5, 0.06], 1.6, 20, 0.5, "#6b4028"] },
    cello: { sits: true, left: [[9.4, 5.4, 12.6], [4.6, 8.6, 17.4]], shoulder: [-4, 0, 14], bend: [-0.8, -0.2, 0.2], hand: [-9.6, 14.6, 5], stroke: [-2.6, -0.3, 0.3], tool: [[0.985, 0.12, -0.1], 1.6, 23, 0.6, "#6b4028"] },
    bass: { left: [[11, 5, 24], [6.2, 9.4, 30]], shoulder: [-5.4, 0, 21.8], bend: [-0.8, -0.2, -0.3], hand: [-8, 15.4, 13.4], stroke: [-2.6, -0.3, 0.3], tool: [[0.985, 0.12, -0.1], 1.6, 24, 0.7, "#6b4028"] },
    harp: { sits: true, left: [[8.4, 9, 12.4], [2.8, 19.4, 17.4]], shoulder: [-4, 0, 14], bend: [-0.9, -0.1, -0.2], hand: [-2.8, 15.6, 14.6], stroke: [0, 1.5, -1.3] },
    piano: { sits: true, left: [[7.4, 6, 8.4], [6.4, 13.6, 5.4]], shoulder: [-4, 0, 14], bend: [-0.7, -0.4, -0.4], hand: [-4.4, 13.8, 5.6], stroke: [-1.7, 0, 0.7] },
    baton: { left: [[8.6, 5.6, 21.6], [7.6, 11.4, 28.4]], shoulder: [-4, 0, 22.8], bend: [-0.9, -0.2, -0.3], hand: [-6.8, 10.6, 28], stroke: [-0.3, -1.3, 2.6], tool: [[0.12, 0.72, 0.68], 1, 12, 0.42, "#efe4d0"] },
};
export const strokeOf = ({ part, turn, size }: Player): Flat => {
    const [x, y, z] = poses[part].stroke;
    return [size * (x * Math.cos(turn) - y * Math.sin(turn)), size * 0.8 * (x * Math.sin(turn) + y * Math.cos(turn) - 0.75 * z)];
};
export const playingArm = (mould: Mould, { part, coat, skin }: Player, step: number): void => {
    const { shoulder, bend, hand, stroke, tool } = poses[part];
    const at = hand.map((side, axis) => side + stroke[axis] * step) as unknown as Vec;
    const way = at.map((side, axis) => side - shoulder[axis]);
    const out = Math.sqrt(Math.max(4, 81 - (way[0] ** 2 + way[1] ** 2 + way[2] ** 2) / 4));
    const elbow = shoulder.map((side, axis) => side + way[axis] / 2 + bend[axis] * out) as unknown as Vec;
    const cloth: Skin = { kind: "cloth", colour: coat };
    if (tool) {
        const [[x, y, z], back, long, thick, tone] = tool;
        const spot = (share: number, up = 0): Vec => [at[0] + x * (share * long - back), at[1] + y * (share * long - back) + 0.6, at[2] + z * (share * long - back) + up];
        mould.tube({ kind: "wood", colour: tone }, [spot(0, 1), spot(0.5, 1.5), spot(1, 0.9)], thick, 6);
        if (part !== "baton") mould.tube({ kind: "cloth", colour: "#efe4d0" }, [spot(0.05), spot(0.98)], thick * 0.7, 5);
    }
    mould.tube(cloth, curve(shoulder, [elbow[0] * 1.5 - (shoulder[0] + at[0]) / 4, elbow[1] * 1.5 - (shoulder[1] + at[1]) / 4, elbow[2] * 1.5 - (shoulder[2] + at[2]) / 4], blend(elbow, at, 0.84), 9), (share) => 2.5 - 0.5 * share, 10);
    mould.tube(linen, [blend(elbow, at, 0.8), blend(elbow, at, 0.9)], 2.1, 9);
    mould.ball(clay(skin), ...at, 2.5, 2.5, 2.3);
};
export const seatHigh = (size: number): number => 7.8 * size * 0.8;
export const musician = (toys: Diorama, player: Player, x: number, y: number, z: number): void => {
    const { part, coat, skin, look, dress, size, turn } = player;
    const { sits = false, left } = poses[part];
    const lift = sits ? seatHigh(size) : 0;
    const stand = { size, turn, z: z + lift };
    const build = part === "bass" ? 2 : 1;
    guest(toys, { build, legs: sits ? "sit" : "stand", shirt: coat, trousers: coat, skin, ...(dress ? { wears: "robe" as const } : {}), ...look, hands: [sits ? sunken : hidden, left] }, x, y, { ...stand, cell: 2.1 });
    if (dress) toys.put(sits ? lapGown(0) : gown(1), x, y, { ...stand, tint: coat, other: dress });
    else toys.put(dressShirt(), x, y, { ...stand, z: stand.z - (sits ? 8.8 * size * toys.squash : 0), tint: coat });
    const own = placed(moved(x, y, z), sized(size, size * toys.squash, size * toys.squash), spun(turn));
    if (part === "violin") toys.copy(violin(), placed(own, moved(2.2, 5, 26.2), spun(-0.72), spun(0.04, 0)));
    else if (part === "cello") toys.copy(instrument(2), placed(own, moved(1, 9, 0), spun(0.14, 1), sized(0.44)), "#b9652f", "#4a322a");
    else if (part === "bass") toys.copy(instrument(2), placed(own, moved(3, 8, 0), spun(0.09, 1), sized(0.58)), "#8f4a28", "#4a322a");
    else if (part === "harp") toys.copy(harp(), placed(own, moved(-0.6, 20, 0), spun(Math.PI / 2), sized(0.5)));
};

export const clipped = (loop: readonly Flat[], wayX: number, wayY: number, far: number): Flat[] =>
    loop.flatMap((spot, at) => {
        const next = loop[(at + 1) % loop.length];
        const [here, there] = [spot, next].map(([x, y]) => x * wayX + y * wayY - far);
        const cut: Flat[] = here > 0 === there > 0 ? [] : [[spot[0] + ((next[0] - spot[0]) * here) / (here - there), spot[1] + ((next[1] - spot[1]) * here) / (here - there)]];
        return here > 0 ? cut : [spot, ...cut];
    });
export const parquet = ({ loose }: Diorama, region: readonly Flat[], turn: number, wide: number, long: number, tones: readonly string[], seed: number, kind: "wood" | "painted" = "wood", z = 0): void => {
    const [alongX, alongY] = [Math.cos(turn), Math.sin(turn)];
    const [on, off] = [region.map(([x, y]) => x * alongX + y * alongY), region.map(([x, y]) => y * alongX - x * alongY)];
    for (let row = Math.floor(Math.min(...off) / wide); row * wide < Math.max(...off); row++) {
        for (let from = Math.min(...on) - long * luck(seed, row * 1.7), piece = 0; from < Math.max(...on); piece++) {
            const to = from + long * (0.75 + 0.5 * luck(seed + row, piece * 2.3));
            const edges = [[alongX, alongY, to - 0.5], [-alongX, -alongY, -from - 0.5], [-alongY, alongX, (row + 1) * wide - 0.5], [alongY, -alongX, -row * wide - 0.5]] as const;
            const loop = edges.reduce<readonly Flat[]>((rest, [wayX, wayY, far]) => clipped(rest, wayX, wayY, far), region);
            from = to;
            if (loop.length < 3) continue;
            loose.wear({ kind, colour: of(tones, Math.floor(luck(seed + row * 0.7, piece * 1.3) * tones.length)), turn });
            const corners = loop.map(([x, y]) => loose.corner(x, y, z, 0, 0, 1));
            for (let at = 2; at < corners.length; at++) loose.face(corners[0], corners[at - 1], corners[at]);
        }
    }
};
export const gildedPanelling = ({ loose }: Diorama, from: number, to: number, y: number, base: number, skin: Skin): void => {
    const [wide, x] = [to - from, (from + to) / 2];
    loose.box(skin, x, y - 6, base, wide, 12, 214, 1);
    loose.box(ivory, x, y - 4.6, base, wide, 12, 26, 1.2);
    loose.box(gilt, x, y - 4, base + 25, wide, 12, 2.6, 1);
    loose.box(ivory, x, y - 3.6, base, wide, 12, 6, 1.6);
    const count = Math.max(1, Math.round(wide / 78));
    for (let place = 0; place < count; place++) {
        const [mid, half] = [from + ((place + 0.5) * wide) / count, wide / count / 2 - 8];
        for (const [inset, low, high, thick] of [[0, 38, 260, 1.3], [4, 42, 260, 0.6]] as const) loose.tube(gilt, [[mid - half + inset, y + 0.4, high], [mid - half + inset, y + 0.4, low + base], [mid + half - inset, y + 0.4, low + base], [mid + half - inset, y + 0.4, high]], thick, 6);
        loose.box(gilt, mid, y + 0.6, base + 8, half * 1.7, 1.2, 1.2, 0.5);
        loose.box(gilt, mid, y + 0.6, base + 19, half * 1.7, 1.2, 1.2, 0.5);
    }
};
export const pilaster = ({ loose }: Diorama, x: number, y: number, base: number, wide: number): void => {
    loose.box(ivory, x, y - 5, base, wide, 16, 214, 2);
    loose.box(ivory, x, y - 4, base, wide + 8, 20, 14, 2.4);
    loose.box(gilt, x, y - 4, base + 14, wide + 3, 18, 3, 1.4);
    for (let flute = 0; flute < 3; flute++) loose.tube({ ...ivory, colour: "#dbc89f" }, [[x + (flute - 1) * wide * 0.29, y + 3, base + 21], [x + (flute - 1) * wide * 0.29, y + 3, 230]], wide * 0.1, 8);
};
export const curtained = ({ loose }: Diorama, from: number, to: number, y: number, base: number, bars: number, shelves: readonly number[]): void => {
    const frame: Skin = { ...ivory, colour: "#d6c49d" };
    loose.box(frame, (from + to) / 2, y - 4, base, to - from, 10, 6, 1.4);
    for (let bar = 0; bar <= bars; bar++) loose.box(frame, from + (bar * (to - from)) / bars, y - 4, base, bar % bars ? 4 : 8, 6, 214, 1.2);
    for (const up of shelves) {
        loose.box(frame, (from + to) / 2, y - 4, up - 2, to - from, 5, 4, 1);
        for (let bar = 0; bar < bars; bar++) loose.blob(frost, from + ((bar + 0.4 + 0.2 * luck(bar, up)) * (to - from)) / bars, y - 7, up + 2, (to - from) / bars / 2.6, 2.6, 3.4, 0.2, bar + up, 1.6, 12);
    }
    for (const side of [-1, 1]) {
        const [edge, count] = [side < 0 ? from : to, 3];
        loose.sheet({ kind: "felt", colour: "#7f2437" }, count * 8 + 1, 6, (across, down): Vec => [edge - side * 11 + (across - 0.5) * 28, y + 3.4 + 3.2 * Math.sin(across * count * whole + down), 226 - down * (226 - base - 1)]);
        loose.tube(gilt, Array.from({ length: 9 }, (_, at): Vec => [edge - side * (23 - at * 3.4), y + 8.6 + 1.6 * Math.sin((at / 8) * Math.PI), 72 - 2.4 * Math.sin((at / 8) * Math.PI)]), 1.7, 7);
    }
};

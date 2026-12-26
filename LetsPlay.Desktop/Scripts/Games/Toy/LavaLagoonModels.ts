import type { Coat } from "./Clay.ts";
import { above, block, bone, both, clay, cut, egg, gloss, sculpt, sides, where } from "./Clay.ts";
import { blend, colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { luck, whole } from "./Props.ts";

const wood = (colour: string, along: 0 | 1 | 2 = 2): Skin => ({ kind: "wood", colour, along });
const thatch: Skin = { kind: "wood", colour: "#ffffff", tint: 1, along: 1 };

export const hexagon = (variant: number): Mould =>
    model(`lava hexagon ${variant}`, (mould) => {
        const [reach, tilt] = [9.7, [0, 0.07, -0.06, 0.03][variant % 4]];
        const ring = (share: number, up: number) => Array.from({ length: 6 }, (_, side): Vec => {
            const turn = (side / 6) * whole;
            return [Math.cos(turn) * reach * share, Math.sin(turn) * reach * share, up + Math.cos(turn) * reach * share * tilt];
        });
        const rows = [ring(0.97, -30), ring(0.97, -2.1), ring(0.79, 0)];
        mould.wear({ kind: "stone", colour: "#ffffff", tint: 1 });
        const cap = rows[2].map((spot) => mould.corner(...spot, -tilt, 0, 1));
        for (let side = 1; side < 5; side++) mould.face(cap[0], cap[side], cap[side + 1]);
        for (let side = 0; side < 6; side++) {
            const [next, turn] = [(side + 1) % 6, ((side + 0.5) / 6) * whole];
            for (const row of [0, 1]) {
                const [one, other, third, fourth] = [rows[row][side], rows[row][next], rows[row + 1][side], rows[row + 1][next]].map((spot) => mould.corner(...spot, Math.cos(turn), Math.sin(turn), row * 1.1));
                mould.face(one, other, third);
                mould.face(other, fourth, third);
            }
        }
    });

const around = (mould: Mould, count: number, from: number, reach: number, each: (place: number) => void): void => {
    for (let place = 0; place < count; place++) {
        const turn = (place / count) * whole + from;
        mould.within(placed(moved(Math.cos(turn) * reach, Math.sin(turn) * reach, 0), spun(turn)), () => each(place));
    }
};
type StoneKind = "basalt" | "moss" | "sinter" | "rope" | "tiki";
const rims: Record<StoneKind, (mould: Mould, variant: number) => void> = {
    basalt: (mould, variant) => around(mould, 11, variant, 25.4, (post) => mould.lathe({ kind: "stone", colour: ["#75676c", "#63565e", "#85757a"][(post * 2 + variant) % 3] }, 0, 0, 0, eased([[8.4, -5], [8.2, 3.6 + 3.4 * luck(variant, post)], [0, 3.8 + 3.4 * luck(variant, post)]], [0, 1.6, 0], 2), 6)),
    moss: (mould, variant) => around(mould, 9, variant * 0.7, 24.4, (rock) => {
        mould.blob({ kind: "stone", colour: ["#a29f86", "#8d8f78", "#b4ad93"][rock % 3] }, 0, 0, 0.6, 9, 8, 5.4, 0.3, rock * 3 + variant, 1.4, 14);
        if (luck(variant, rock) > 0.42) mould.blob({ kind: "foliage", colour: ["#7fb04e", "#5f9a46"][rock % 2] }, 2, 2, 3.4, 6.4, 5.4, 3.4, 0.4, rock + variant, 2, 14);
    }),
    sinter: (mould, variant) => {
        const rows = [[1.06, -5, 1, 0.2], [1.02, 2, 1, 0.3], [0.97, 4.6, 0.6, 1], [0.9, 4.8, -0.2, 1], [0.86, 2.6, -1, 0.6]] as const;
        mould.wear({ kind: "stone", colour: "#ffffff" });
        mould.weave(60, rows.length, (side, ring) => {
            const [turn, [share, z, out, up]] = [(side / 60) * whole, rows[ring]];
            const reach = 28.6 * share * (0.95 + 0.09 * Math.abs(Math.sin(turn * 4 + variant)));
            mould.dye(colourOf(ring < 2 && Math.sin(turn * 7 + variant * 2) > 0.2 ? "#dc9a5e" : "#f6e7cc"));
            mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach, z, Math.cos(turn) * out, Math.sin(turn) * out, up);
        }, true);
        mould.lathe({ kind: "water", colour: "#5fd0d4" }, 0, 0, 0, [[25.6, 3.4, 0, 1], [18, 3.4, 0, 1]], 40);
    },
    rope: (mould) => {
        for (const [reach, up] of [[27.4, 1], [25.4, 5]]) for (const strand of [0, 1]) mould.tube({ kind: "cloth", colour: strand ? "#b98a52" : "#e3bf85" }, Array.from({ length: 97 }, (_, step): Vec => {
            const [turn, twist] = [(step / 96) * whole, (step / 96) * whole * 13 + strand * Math.PI];
            return [Math.cos(turn) * (reach + Math.cos(twist) * 1.3), Math.sin(turn) * (reach + Math.cos(twist) * 1.3), up + Math.sin(twist) * 1.3];
        }), 1.9, 6);
        mould.lathe(wood("#8a5f38"), 0, 0, -5, eased([[0, 0], [25.6, 0], [25.6, 9], [0, 9]], 1), 36);
    },
    tiki: (mould) => {
        mould.lathe({ kind: "painted", colour: "#7d5038" }, 0, 0, 0, eased([[29.6, -4], [29.4, 4.6], [27, 6], [20, 6]], [0, 2, 1, 0]), 44);
        around(mould, 16, 0, 26.2, (place) => mould.slab({ kind: "painted", colour: ["#ffcf5e", "#2fa79b"][place % 2] }, [[[-2.6, -3.4], [2.6, 0], [-2.6, 3.4]]], 5.4, 1.6, 0.6));
    },
};
export const lavaStone = (kind: StoneKind, variant: number): Mould =>
    model(`lava stone ${kind} ${variant}`, (mould) => {
        rims[kind](mould, variant);
        const reach = kind === "sinter" ? 21.6 : 23.4;
        mould.lathe({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[reach, 3], [reach, 7.4], [reach - 3.2, 7.4], [reach - 4.2, 6.6], [0, 6.9]], [0, 1.8, 0.6, 1, 0]), 44);
    });

export const fern = (variant: number): Mould =>
    model(`lava fern ${variant}`, (mould) => {
        const isBroad = variant % 2 === 1;
        const leaves = isBroad ? 7 : 11;
        for (let leaf = 0; leaf < leaves; leaf++) {
            const turn = (leaf / leaves) * whole + variant + 0.4 * (luck(variant, leaf) - 0.5);
            const [long, lift, light] = [(isBroad ? 25 : 27) + 7 * luck(variant + 3, leaf), (isBroad ? 25 : 15) + 7 * luck(variant + 6, leaf), leaf % 2 ? 214 : 250];
            const [aheadX, aheadY] = [Math.cos(turn), Math.sin(turn)];
            for (const side of [1, -1])
                mould.sheet({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light * 0.94})`, tint: 1 }, isBroad ? 10 : 17, 3, (along, out) => {
                    const arc = Math.sin(along * Math.PI * 0.68) * lift - along * along * lift * 0.5;
                    const wide = (isBroad ? 7.4 : 5 * (0.7 + 0.3 * Math.abs(Math.cos(along * 25)))) * Math.sin(Math.min(1, along * 1.06 + 0.05) * Math.PI) ** 0.6 * out * side;
                    return [aheadX * along * long - aheadY * wide, aheadY * along * long + aheadX * wide, 1 + arc - Math.abs(wide) * 0.42];
                }, side);
        }
        if (isBroad) for (let place = 0; place < 9; place++) mould.ball({ kind: "enamel", colour: place % 2 ? "#ffd23f" : "#f4b92e" }, Math.cos(place * 0.9) * 3.4, 5 + Math.sin(place * 0.9) * 2, 7 + (place % 3) * 3.2, 1.5, 1.5, 3);
    });

const faces = [
    { stone: true, tone: "#99a08f", wide: 62, high: 128 },
    { stone: false, tone: "#a56a3f", wide: 44, high: 92 },
    { stone: false, tone: "#a94f3b", wide: 42, high: 82 },
    { stone: true, tone: "#8d8a92", wide: 42, high: 84 },
];
export const tiki = (variant: number): Mould =>
    variant >= 4 ? tiki(variant % 4) : model(`lava tiki ${variant}`, (mould) => {
        const { stone, tone, wide, high } = faces[variant];
        const deep = wide * 0.74;
        const front = deep / 2;
        const skin: Skin = stone ? { kind: "stone", colour: tone } : wood(tone);
        const [eyeUp, mouthUp] = [high * 0.63, high * 0.27];
        const [dark, light] = [colourOf(tone), colourOf(stone ? "#c3c8b4" : "#d99a62")];
        const moss: Coat[] = stone ? [{ skin: { kind: "foliage", colour: variant ? "#7f9a5a" : "#6fa84c" }, grown: 0.9, lumps: [above(high * 0.93), where((x, y, z) => 1.4 - 9 * lumps(x / 17 + variant, y / 17, z / 24) - (high * 0.3 - z) * 0.05)] }] : [];
        sculpt(
            mould,
            skin,
            wide > 50 ? 3.2 : 2.7,
            [
                block(0, 0, high * 0.48, wide, deep, high * 1.04, wide * 0.24),
                block(0, front - 1, high * 0.75, wide * 0.94, wide * 0.22, high * 0.1, 4),
                bone([0, front + 1, high * 0.72], [0, front + wide * 0.13, high * 0.45], wide * 0.09, wide * 0.15, 3),
                ...both((side) => [cut(egg(side * wide * 0.25, front + 1, eyeUp, wide * 0.17, wide * 0.14, high * 0.075, 2)), block(side * wide * 0.53, -2, high * 0.55, wide * 0.13, deep * 0.4, high * 0.32, 3)]),
                block(0, front - 1, mouthUp, wide * 0.8, wide * 0.17, high * 0.19, 5),
                cut(block(0, front + wide * 0.09, mouthUp, wide * 0.58, wide * 0.2, high * 0.09, 2, 1)),
                block(0, front - 2, high * 0.07, wide * 0.6, wide * 0.18, high * 0.1, 5),
            ],
            moss,
            (x, y, z) => blend(dark, light, 0.35 + 0.9 * lumps(x / 13, y / 13, stone ? z / 11 : z / 30)),
        );
        for (const side of sides) {
            mould.ball(gloss("#fff4dc"), side * wide * 0.25, front - wide * 0.03, eyeUp, wide * 0.125, wide * 0.07, high * 0.056);
            mould.ball(gloss("#2b2328"), side * wide * 0.23, front + wide * 0.035, eyeUp - 0.6, wide * 0.055, wide * 0.03, high * 0.032);
        }
        for (let tooth = 0; tooth < 5; tooth++) mould.box(clay("#fff0d2"), (tooth - 2) * wide * 0.108, front + wide * 0.02, mouthUp - high * 0.03, wide * 0.092, 4, high * 0.062, 1.2);
        if (!stone) {
            const paints = variant === 1 ? ["#2fa79b", "#f4c13d"] : ["#f4c13d", "#3f8fc4"];
            for (const [place, up] of [high * 0.86, high * 0.93].entries()) mould.box({ kind: "painted", colour: paints[place] }, 0, 0, up, wide * 1.03, deep * 1.04, high * 0.04, 2);
            for (const side of sides) mould.within(placed(moved(side * wide * 0.32, front + 0.6, high * 0.46), spun(side * 0.5, 1)), () => mould.box({ kind: "painted", colour: paints[0] }, 0, 0, 0, wide * 0.07, 3, high * 0.1, 1));
        }
        const plumes = variant ? 7 : 0;
        for (let plume = 0; plume < plumes; plume++) {
            const lean = (plume / (plumes - 1) - 0.5) * 1.9;
            mould.within(placed(moved(Math.sin(lean) * wide * 0.3, -2, high * 0.96), spun(lean, 1)), () => mould.sheet({ kind: "foliage", colour: variant === 3 ? ["#6cae4a", "#8cc552"][plume % 2] : ["#ff7a3c", "#ffc23c", "#e8503a"][plume % 3] }, 5, 8, (across, down) => [(across - 0.5) * wide * 0.26 * Math.sin(Math.min(1, down * 1.1 + 0.08) * Math.PI) ** 0.7, -Math.abs(across - 0.5) * 5 - down * down * 6, down * (22 + 8 * Math.cos(lean * 1.6))]));
        }
    });

export const thatched = (mould: Mould, rows: number, spotOf: (across: number, down: number) => Vec, columns: number): void => {
    for (let row = 0; row < rows; row++) {
        const light = row % 2 ? 226 : 255;
        mould.sheet({ ...thatch, colour: `rgb(${light}, ${light}, ${light * 0.95})` }, columns, 4, (across, down) => {
            const [x, y, z] = spotOf(across, (row + down * 1.4) / rows);
            const fringe = down > 0.9 ? 2.2 * lumps(across * columns * 0.9, row * 3.1, 1.5) : 0;
            return [x, y, z + down * 1.6 + 1.4 * Math.sin(across * columns * 0.9 + row) * down * 0.5 + fringe - row * 0.2];
        });
    }
};
const bamboo = ["#e2bf7a", "#d2aa62", "#ecca8a"];
export const hut = (variant: number): Mould =>
    variant >= 3 ? hut(variant % 3) : model(`lava hut ${variant}`, (mould) => {
        const [wide, deep] = [[62, 50], [84, 48], [58, 46]][variant];
        const isRound = variant === 0;
        for (const x of [-0.42, 0, 0.42]) for (const y of [-0.4, 0.44]) mould.post(wood("#8f6238"), x * wide, y * deep, -6, 2.8, 14, 0.8);
        for (let plank = 0; plank * 7 < wide + 8; plank++) mould.box(wood(["#c99a62", "#b88850", "#d8ae76"][plank % 3], 1), plank * 7 - wide / 2, 3, 6, 6.4, deep + 12 + (plank % 3) * 2, 3, 0.9);
        const stakes = isRound ? 24 : Math.round(wide / 4.6);
        if (variant < 2)
            for (let stake = 0; stake < stakes; stake++) {
                const turn = (stake / stakes) * whole;
                const [x, y] = isRound ? [Math.cos(turn) * wide * 0.38, Math.sin(turn) * deep * 0.38 - 2] : [(stake / (stakes - 1) - 0.5) * wide * 0.86, deep * 0.32];
                if (Math.abs(x) < 8 && y > 0) continue;
                mould.post(wood(bamboo[stake % 3]), x, y, 8, 2.5, 24, 0.8);
            }
        if (!isRound && variant < 2) for (const side of sides) mould.box(wood("#d2aa62", 1), side * wide * 0.41, 0, 8, 4, deep * 0.66, 24, 1);
        if (variant < 2) {
            mould.box(clay("#3a2a2e"), 0, isRound ? 13 : 12, 8, 15, 4, 23, 0.8);
            mould.sheet({ kind: "cloth", colour: variant ? "#2fa79b" : "#ef5b4c" }, 8, 6, (across, down) => [-7.6 + across * 9, (isRound ? 17 : 16.4) + Math.sin(across * 12) * 1.1, 30 - down * 20]);
            for (const side of sides) mould.post(wood("#7d5230"), side * 9, isRound ? 16.6 : 16, 8, 1.8, 25, 0.6);
        } else {
            for (const side of sides) for (const y of [-16, 18]) mould.post(wood("#8f6238"), side * wide * 0.44, y, 8, 2.2, 34, 0.7);
            mould.box(wood("#c08a4e", 0), 0, 17, 8, wide * 0.9, 9, 13, 1.4);
            mould.box(wood("#e4bd82", 0), 0, 18, 20.6, wide * 0.98, 13, 2.8, 1.2);
            mould.box(wood("#a9763f", 0), 0, -14, 8, wide * 0.84, 6, 26, 1);
            for (let cup = 0; cup < 7; cup++) mould.ball(cup % 2 ? gloss(["#ff7a5c", "#5cc8c0", "#ffd23f"][cup % 3]) : clay("#7d5230"), -20 + cup * 6.7, 18, 25.4, 2.4, 2.4, 2.8);
        }
        if (variant === 1) thatched(mould, 5, (across, down) => {
            const swoop = (across * 2 - 1) ** 2;
            return [(across - 0.5) * wide * (1.12 + 0.12 * (1 - down)), -5 + down * 36, 68 + 17 * swoop - (43 + 13 * swoop) * down ** 0.86];
        }, 44);
        else if (variant === 2) thatched(mould, 4, (across, down) => [(across - 0.5) * wide * 1.24, -10 + down * 38, 62 - 24 * down ** 0.9 + 3 * Math.sin(across * Math.PI)], 34);
        else thatched(mould, 5, (across, down) => {
            const turn = across * whole;
            const reach = 3 + 37 * down;
            return [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.88 - 3, 80 - 47 * down ** 0.8];
        }, 72);
        if (variant) mould.sheet({ ...thatch, colour: "#c9c3b4" }, 24, 6, (across, down) => {
            const swoop = variant === 1 ? (across * 2 - 1) ** 2 : 0;
            return variant === 1 ? [(across - 0.5) * wide * 1.24, -5 - down * 34, 68 + 17 * swoop - (42 + 13 * swoop) * down] : [(across - 0.5) * wide * 1.24, -10 - down * 14, 62 - 22 * down];
        }, -1);
        if (variant === 1) {
            for (const side of sides) mould.tube(wood("#8f6238"), curve([side * wide * 0.56, 0, 80], [side * wide * 0.66, 1, 88], [side * wide * 0.67, 2, 99], 6), (share) => 2.6 - 1.6 * share, 8);
            mould.tube(wood("#a9763f", 0), Array.from({ length: 13 }, (_, step): Vec => [(step / 12 - 0.5) * wide * 1.2, -4, 69.6 + 17 * (step / 6 - 1) ** 2]), 2.6, 8);
        } else if (isRound) mould.lathe(wood("#a9763f"), 0, -3, 76, eased([[0, 0], [6, 0], [4, 6], [2, 13], [0, 14]], [0, 1.6, 2, 1, 0]), 14);
    });

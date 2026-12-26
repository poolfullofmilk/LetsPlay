import { added } from "./CaveLand.ts";
import { clay, gloss } from "./Clay.ts";
import { flowing } from "./FieldCamp.ts";
import { person } from "./Folk.ts";
import { blend } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun, still } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { brass, facade, luck, whole } from "./Props.ts";
import { caveHelmet } from "./StrongRoom.ts";

const tinted = (kind: Skin["kind"]): Skin => ({ kind, colour: "#ffffff", tint: 1 });
const tin: Skin = { kind: "metal", colour: "#cfd3dc" };
const copper: Skin = { kind: "metal", colour: "#d88a52" };
const pitch = clay("#2f3557");
const inked: Skin = { kind: "clay", colour: "#8794c6" };
const range = (count: number): number[] => Array.from({ length: count }, (_, place) => place);

const chips = [
    [122, 42, 8, 0],
    [186, 58, 13, 0],
    [72, 34, 5, 0],
    [104, 104, 7, 7],
    [148, 148, 11, 11],
    [90, 50, 6, 0],
] as const;
export const chipSize = (variant: number): Flat => [chips[variant % 6][0], chips[variant % 6][1]];
export const microchip = (variant: number): Mould =>
    model(`microchip ${variant % 6}`, (mould) => {
        const [wide, deep, along, aside] = chips[variant % 6];
        const high = 15 + (variant % 3) * 3;
        const row = (count: number, long: number, out: number, turn: number) => mould.within(spun(turn), () => {
            for (const place of range(count)) for (const side of [-1, 1]) {
                const x = ((place + 0.5) / count - 0.5) * (long - 8);
                mould.slab(tin, [[[x - 2.4, side * out], [x + 2.4, side * out], [x + 2.4, side * (out + 4)], [x - 2.4, side * (out + 4)]]], 6, 3, 1);
                mould.slab(tin, [[[x - 2.4, side * (out + 3)], [x + 2.4, side * (out + 3)], [x + 2.4, side * (out + 9)], [x - 2.4, side * (out + 9)]]], 0, 3, 1);
            }
        });
        row(along, wide, deep / 2, 0);
        if (aside) row(aside, deep, wide / 2, Math.PI / 2);
        mould.box(pitch, 0, 0, 3, wide, deep, high, 3.4);
        if (aside) mould.slab(clay("#3b4470"), [softly([[-wide * 0.3, -deep * 0.3], [wide * 0.3, -deep * 0.3], [wide * 0.3, deep * 0.3], [-wide * 0.3, deep * 0.3]], 8, true)], high + 2, 2.4, 1.2);
        else mould.lathe(clay("#232844"), -wide / 2 + 3, 0, high + 2.2, [[0, 1, 0, 1], [7, 1, 0, 1]], 18);
        mould.lathe(inked, -wide / 2 + 13, deep / 2 - 10, high + 2.4, [[0, 1, 0, 1], [2.6, 1, 0, 1]], 12);
        const top = high + (aside ? 4 : 2.6);
        for (const line of range(aside ? 3 : 2)) {
            let x = -wide * (aside ? 0.22 : 0.3);
            for (const word of range(3)) {
                const long = wide * (0.05 + 0.13 * luck(variant * 7 + line, word));
                mould.box(inked, x + long / 2, (line - (aside ? 1 : 0.5)) * 11, top, long, 4.4, 0.8, 0.3);
                x += long + 6;
            }
        }
    });

export const pinTower = (variant: number): Mould =>
    model(`pinTower ${variant % 3}`, (mould) => {
        const [across, down] = [[10, 9], [7, 7], [5, 8]][variant % 3];
        const [skin, foot]: readonly [Skin, Skin] = [tinted("enamel"), { kind: "enamel", colour: "#ffffff", tint: 2 }];
        mould.slab(foot, [softly([[-across * 12 - 8, -down * 12 - 8], [across * 12 + 8, -down * 12 - 8], [across * 12 + 8, down * 12 + 8], [-across * 12 - 8, down * 12 + 8]], 9, true)], 4, 9, 3);
        for (const row of range(down)) for (const column of range(across)) {
            const [x, y] = [(column - (across - 1) / 2) * 24, (row - (down - 1) / 2) * 24];
            const rim = Math.max(Math.abs(x) / (across * 12), Math.abs(y) / (down * 12));
            mould.box(skin, x, y, 11, 15, 15, 22 + 36 * (1 - rim * 0.72) * (0.5 + 0.62 * luck(row + variant * 9, column)), 2.6);
        }
    });

const drums = [[17, 42], [23, 54], [12, 32], [27, 46], [10, 26]] as const;
export const drumReach = (variant: number): number => drums[variant % 5][0];
export const drumTower = (variant: number): Mould =>
    model(`drumTower ${variant % 5}`, (mould) => {
        const [reach, high] = drums[variant % 5];
        const sleeve = tinted("enamel");
        mould.lathe(sleeve, 0, 0, 0, eased([[reach * 0.92, 0], [reach, 2], [reach, 5], [reach * 0.94, 7], [reach, 9], [reach, high], [reach * 0.82, high + 0.6]], [0, 1, 1, 1, 1, 2.6, 0]));
        mould.lathe({ kind: "metal", colour: "#8f9cc0" }, 0, 0, high - 1.6, eased([[reach * 0.84, 1.6], [reach * 0.8, 0], [0, 0]], [0, 0.8, 0]));
        for (const turn of [0, Math.PI / 2]) mould.within(spun(turn + 0.5), () => mould.box(clay("#4f5878"), 0, 0, high - 1.8, reach * 1.36, 1.6, 0.7, 0.3));
        const from = 0.55 + variant * 0.37;
        mould.sheet({ kind: "enamel", colour: "#ffffff", tint: 2 }, 7, 2, (across, down) => [Math.cos(from + across * 0.7) * (reach + 0.4), Math.sin(from + across * 0.7) * (reach + 0.4), high - 4 - down * (high - 15)]);
    });

export const coilTower = (variant: number): Mould =>
    model(`coilTower ${variant % 3}`, (mould) => {
        const [reach, turns] = [[17, 8], [12, 10], [22, 6]][variant % 3];
        mould.lathe(clay("#3a3f5e"), 0, 0, 0, eased([[0, 0], [reach + 5, 0], [reach + 5, 6], [reach - 2, 6]], [0, 1, 1.6, 0]));
        mould.lathe(copper, 0, 0, 6, range(turns * 6 + 1).map((step) => {
            const bend = (step / 6) * whole;
            return [reach - 1.4 - Math.cos(bend) * 1.6, step * 0.8, 0.9 - Math.cos(bend) * 0.3, Math.sin(bend) * -0.9] as const;
        }));
        const top = 6 + turns * 4.8;
        mould.lathe(clay("#454b70"), 0, 0, top, eased([[reach + 3, 0], [reach + 3, 5], [reach * 0.4, 5], [reach * 0.36, 1], [0, 1]], [0, 1.6, 0.8, 0.4, 0]));
    });

export const wireRing = (variant: number): Mould =>
    model(`wireRing ${variant % 2}`, (mould) => {
        const [reach, turns] = [[34, 25], [25, 19]][variant % 2];
        mould.lathe(tinted("clay"), 0, 0, 0, eased([[reach - 9, 3], [reach + 9, 3], [reach + 9, 19], [reach - 9, 19], [reach - 9, 3]], [0, 3, 3, 3, 0]));
        mould.tube(copper, range(turns * 9 + 1).map((step): Vec => {
            const [turn, bend] = [0.42 + (step / (turns * 9)) * 5.45, (step / 9) * whole];
            const out = reach + Math.cos(bend) * 11.4;
            return [Math.cos(turn) * out, Math.sin(turn) * out, 11.5 + Math.sin(bend) * 10.6];
        }), 1.9, 5);
        for (const turn of [0.42, 5.87]) mould.tube(copper, curve([Math.cos(turn) * (reach + 11), Math.sin(turn) * (reach + 11), 11], [Math.cos(turn) * (reach + 21), Math.sin(turn) * (reach + 21), 12], [Math.cos(turn) * (reach + 22), Math.sin(turn) * (reach + 22), 0], 5), 1.9, 5);
    });

const bands = [["#a8563f", "#2d2a3a", "#c98a3c"], ["#6d7f3f", "#a8563f", "#b89a4a"], ["#4a5a9c", "#8a4a3a", "#b89a4a"], ["#c98a3c", "#5c4a8c", "#2d2a3a"]] as const;
export const resistorToy = (variant: number): Mould =>
    model(`resistorToy ${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const long = 19 + (kind % 3) * 3;
        mould.tube(tin, [[-long - 13, 0, 0], [-long - 12, 0, 7], [-long - 9, 0, 9], [0, 0, 9], [long + 9, 0, 9], [long + 12, 0, 7], [long + 13, 0, 0]], 1.5, 6);
        const profile = (from: number, to: number, out: number) => range(9).map((step): readonly [Vec, number] => {
            const x = from + ((to - from) * step) / 8;
            return [[x, 0, 9], (6.4 + 1.8 * Math.min(1, Math.max(0, (Math.abs(x) / long - 0.62) * 6)) + out) * Math.min(1, Math.sqrt(Math.max(0.02, (long + 1 - Math.abs(x)) / 4)))];
        });
        const lay = (skin: Skin, from: number, to: number, out: number) => {
            const spots = profile(from, to, out);
            mould.tube(skin, spots.map(([spot]) => spot), (share) => spots[Math.round(share * 8)][1], 14);
        };
        lay(tinted("enamel"), -long, long, 0);
        for (const [place, colour] of bands[kind].entries()) lay(gloss(colour), -long * 0.5 + place * long * 0.34, -long * 0.5 + place * long * 0.34 + 3.4, 0.5);
    });

export const lentil = (variant: number): Mould =>
    model(`lentil ${variant % 3}`, (mould) => {
        const reach = [12, 9.6, 15][variant % 3];
        for (const side of [-1, 1]) mould.tube(tin, [[side * 5, 0, 0], [side * 5, 0, 8], [side * 3.4, 0, 14]], 1.3, 6);
        mould.ball(tinted("enamel"), 0, 0, 8 + reach, reach, 4.4, reach);
    });

export const tinCan = (): Mould =>
    model("tinCan", (mould) => {
        const oval = (wide: number, deep: number): Flat[] => range(28).map((step): Flat => { const turn = (step / 28) * whole; return [Math.sign(Math.cos(turn)) * (wide - deep) + Math.cos(turn) * deep, Math.sin(turn) * deep]; });
        mould.slab(tin, [oval(27, 11)], 0, 4, 1.4);
        mould.slab(tin, [oval(24, 9)], 3, 15, 2.6);
        mould.slab(clay("#8f97ad"), [oval(15, 1.4)], 17.7, 0.8, 0.3);
    });

export const mote = (variant: number): Mould =>
    model(`mote ${variant % 4}`, (mould) => {
        const [wide, deep, high] = [[17, 9, 5], [12, 7, 6], [22, 12, 7], [10, 15, 5]][variant % 4];
        mould.box(tin, 0, 0, 0, wide, deep, high, 1.4);
        mould.box(tinted("clay"), 0, 0, -0.5, wide * 0.56, deep + 0.8, high + 1.1, 1.4);
    });

export const lampBead = (): Mould =>
    model("lampBead", (mould) => {
        mould.lathe(tin, 0, 0, 0, eased([[0, 0], [9, 0], [9, 3], [7, 3]], [0, 0.8, 0.8, 0]));
        mould.lathe({ kind: "glow", colour: "#ffffff", tint: 1, glow: 0.24 }, 0, 0, 2, eased([[7, 0], [7, 2.6], [4.8, 5.6], [0, 6.6]], [0, 2, 2, 0]));
    });

export const pinStrip = (variant: number): Mould =>
    model(`pinStrip ${variant % 3}`, (mould) => {
        const count = [8, 14, 5][variant % 3];
        mould.box(pitch, 0, 0, 0, count * 11, 22, 9, 1.6);
        for (const place of range(count)) for (const side of [-1, 1]) mould.box(brass, (place - (count - 1) / 2) * 11, side * 5, 6, 3.6, 3.6, 15, 1.2);
    });

export const trimmer = (): Mould =>
    model("trimmer", (mould) => {
        mould.box(tinted("enamel"), 0, 0, 0, 28, 28, 14, 3);
        mould.lathe(brass, 0, 0, 14, eased([[10, -1], [10, 2.4], [0, 2.4]], [0, 1, 0]));
        for (const turn of [0.6, 0.6 + Math.PI / 2]) mould.within(spun(turn), () => mould.box(clay("#5f4a35"), 0, 0, 16, 15, 2.6, 0.8, 0.3));
    });

export const fuse = (): Mould =>
    model("fuse", (mould) => {
        for (const side of [-1, 1]) {
            mould.box(brass, side * 20, 0, 0, 7, 17, 7, 1.6);
            mould.tube(brass, [[side * 14, 0, 12], [side * 26, 0, 12]], 7, 16);
        }
        mould.tube({ kind: "glass", colour: "#7fa8b8" }, [[-14, 0, 12], [14, 0, 12]], 5.8, 16);
        mould.tube({ kind: "glow", colour: "#ffcf8a", glow: 0.2 }, curve([-13, 0, 16.6], [0, 0, 18.4], [13, 0, 16.6], 5), 0.9, 5);
    });

const [fanWide, fanHole] = [136, 122];
export const fanFrame = (): Mould =>
    model("fanFrame", (mould) => {
        const skin = clay("#39426c");
        const ring = (reach: number) => range(56).map((step): Flat => [Math.cos((step / 56) * whole) * reach, Math.sin((step / 56) * whole) * reach]);
        const square = softly([[-fanWide, -fanWide], [fanWide, -fanWide], [fanWide, fanWide], [-fanWide, fanWide]], 26, true);
        mould.lathe(clay("#1d2340"), 0, 0, 1, [[0, 0, 0, 1], [fanHole + 4, 0, 0, 1]], 48);
        mould.slab(skin, [square, ring(fanHole)], 0, 30, 4);
        for (const turn of range(4)) mould.within(spun(turn * (Math.PI / 2) + 0.5), () => mould.box(clay("#2d3459"), 80, 0, 2, 100, 12, 6, 2));
        for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            mould.lathe(brass, x * 115, y * 115, 29, eased([[0, 5], [6, 5], [10, 2.4], [10, 0]], [0, 1, 1.4, 0]).toReversed().map(([reach, up, out, high]) => [reach, up, -out, -high] as const), 18);
            mould.within(placed(moved(x * 115, y * 115, 34), spun(0.4 + x + y * 2)), () => mould.box(clay("#6f5530"), 0, 0, -0.4, 14, 2.4, 0.9, 0.3));
        }
    });
export const fanBlades = 7;
export const fanWheel = (): Mould =>
    model("fanWheel", (mould) => {
        for (const blade of range(fanBlades)) mould.within(spun((blade / fanBlades) * whole), () => {
            for (const [up, turned] of [[1.6, 1], [0, -1]] as const) mould.sheet(tinted("clay"), 9, 8, (across, down) => {
                const reach = 30 + down * (fanHole - 38);
                const turn = across * (0.72 + 0.1 * down) + down * 0.5 - 0.3 * down * Math.sin(across * Math.PI) * 0.2;
                return [Math.cos(turn) * reach, Math.sin(turn) * reach, 25 - across * 17 + up];
            }, turned);
        });
        mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 2 }, 0, 0, 4, eased([[36, 0], [36, 24], [0, 26]], [0, 6, 0]));
        mould.lathe(clay("#c9b98f"), 0, 0, 29.4, [[0, 0.6, 0, 1], [21, 0.2, 0, 1]], 28);
        mould.lathe(clay("#a8563f"), 0, 0, 30, [[13, 0.6, 0, 1], [16, 0.4, 0, 1]], 28);
        for (const word of range(3)) mould.box(clay("#4c4a66"), 0, -5 + word * 5, 29.8, 14 - word * 3, 2.2, 0.8, 0.3);
    });

export const ladybird = (): Mould =>
    model("ladybird", (mould) => {
        const jet = gloss("#2c2733");
        for (const side of [-1, 1]) for (const [x, out] of [[8, 0.5], [1, 0], [-7, -0.5]]) mould.tube(jet, [[x, side * 8, 4], [x + out * 5, side * 15, 6], [x + out * 9, side * 19, 0.6]], 1.4, 5);
        mould.ball(jet, 13, 0, 6.4, 6.4, 7.4, 5.4);
        for (const side of [-1, 1]) {
            mould.ball(gloss("#f4e6cf"), 15.6, side * 4.2, 8.8, 2, 2, 1.7);
            mould.tube(jet, curve([17, side * 2.6, 9], [22, side * 4, 13], [24, side * 8, 12], 4), 0.9, 5);
        }
        const shell = (x: number, y: number): number => 3 + 13.4 * Math.sqrt(Math.max(0, 1 - (x / 16.4) ** 2 - (y / 14) ** 2));
        mould.ball(gloss("#e8573c"), -2, 0, 3, 16.4, 14, 13.4);
        mould.tube(jet, range(9).map((step): Vec => { const x = -15.6 + step * 3.7; return [x - 2, 0, shell(x, 0) + 0.1]; }), 0.9, 5);
        for (const [x, y, reach] of [[8, 6.4, 2.7], [0.6, 8.4, 3.2], [-8, 6.6, 2.9], [-3.4, 3.4, 2.3]]) for (const side of [-1, 1]) mould.within(placed(moved(x - 2, side * y, shell(x, y)), spun(-side * y * 0.055, 0), spun(x * 0.045, 1)), () => mould.ball(jet, 0, 0, -0.5, reach, reach, 1));
    });

const irons = (mould: Mould, tip: Vec, head: Vec): void => {
    const at = (share: number): Vec => blend(tip, head, share);
    mould.tube({ kind: "glow", colour: "#ffb45e", glow: 0.26 }, [at(0), at(0.06)], (share) => 0.7 + share * 1.1, 8);
    mould.tube(copper, [at(0.06), at(0.16)], (share) => 1.8 + share * 0.5, 10);
    mould.tube(tin, [at(0.16), at(0.46)], 2.2, 10);
    mould.tube(brass, [at(0.46), at(0.5)], 4.6, 14);
    mould.tube(gloss("#d9713c"), range(9).map((step) => at(0.5 + step * 0.06)), (share) => 3.3 + 0.9 * Math.sin(share * 7), 12);
    mould.tube(clay("#4d4458"), [at(0.98), ...flowing([...curve(head, [head[0] + 16, head[1] - 4, head[2] + 14], [head[0] + 25, head[1] - 10, 1.4], 3), [head[0] + 40, head[1] - 12, 1.4], [head[0] + 58, head[1] - 4, 1.4], [head[0] + 82, head[1] - 10, 1.4]]).map(([x, y, z]): Vec => [x, y, Math.max(1.4, z)])], 1.5, 6);
};
export const solderer = (): Mould =>
    model("solderer", (mould) => {
        added(mould, person({ legs: "walk", shirt: "#5d86a8", trousers: "#c08a4a", shoes: "#6b4a36", head: "bald", beard: "moustache", hair: "#c98a4e", up: 0.1, hands: [[[-1.4, 11, 20.4], [-10.6, 12, 31]], [[9.6, 6.4, 18.6], [13, 14, 25.4]]] }), still);
        added(mould, caveHelmet(), placed(moved(0, 0.4, 34), spun(Math.PI / 2), spun(-0.12, 1), sized(0.5)), "#f0b840");
        irons(mould, [17, 22, 0.6], [9.6, 9, 47]);
    });

export const tubeClamp = (): Mould =>
    model("tubeClamp", (mould) => {
        const saddle = (x: number, wide: number, reach: number): void => mould.sheet(brass, 2, 13, (across, down) => [x + (across - 0.5) * wide, -Math.cos(down * Math.PI) * reach, 9 + Math.sin(down * Math.PI) * reach], -1);
        mould.box(brass, 0, -17, 0, 30, 16, 5, 1.6);
        saddle(0, 22, 11.4);
        for (const side of [-1, 1]) mould.tube(brass, range(13).map((step): Vec => [side * 11, -Math.cos((step / 12) * Math.PI) * 11.2, 9 + Math.sin((step / 12) * Math.PI) * 11.2]), 1.5, 7);
        mould.lathe(brass, 0, -19, 5, eased([[4.6, 0], [4.6, 2], [0, 3.4]], [0, 1, 0]), 16);
        mould.within(placed(moved(0, -19, 8), spun(0.5)), () => mould.box(clay("#6f5530"), 0, 0, -0.6, 6.4, 1.3, 0.7, 0.2));
    });

export const gameCartridge = (): Mould =>
    model("gameCartridge", (mould) => {
        const shell = clay("#c9a878");
        mould.box(shell, 0, 0, 0, 178, 30, 112, 7);
        mould.box(shell, 0, 2, 0, 160, 32, 96, 5);
        for (const side of [-1, 1]) for (const rib of range(5)) mould.box(clay("#a88758"), side * 81, 15, 14 + rib * 15, 9, 5, 8, 2);
        facade(mould, 0, 18.4, 12, () => {
            const label = (wide: number, high: number, skin: Skin, z: number) => mould.slab(skin, [softly([[-wide / 2, -78 + (76 - high) / 2], [wide / 2, -78 + (76 - high) / 2], [wide / 2, -2 - (76 - high) / 2], [-wide / 2, -2 - (76 - high) / 2]], 6, true)], z, 1, 0.4);
            label(136, 76, clay("#e9d5a6"), -0.6);
            label(128, 68, clay("#2f6d7c"), 0);
            mould.lathe(clay("#f0b04c"), 0, -16, 0.6, [[0, 0.8, 0, 1], [25, 0.8, 0, 1], [25, 0, 1, 0]], 40, whole);
            for (const ray of range(9)) mould.within(placed(moved(0, -16, 0.8), spun(-0.18 - ray * 0.348)), () => mould.slab(clay("#d8674a"), [[[29, -2.4], [ray % 2 ? 50 : 42, -1], [ray % 2 ? 50 : 42, 1], [29, 2.4]]], 0, 0.7, 0.3));
            mould.within(placed(moved(6, -34, 1.6), spun(0.6)), () => {
                mould.slab(clay("#f2e2bd"), [softly([[0, -30], [9, -13], [8, 12], [-8, 12], [-9, -13]], [2, 9, 3, 3, 9], true)], 0, 3.4, 1.6);
                for (const side of [-1, 1]) mould.slab(clay("#d8674a"), [softly([[side * 6, 0], [side * 17, 13], [side * 15, 18], [side * 6, 12]], 2, true)], 0, 2.4, 1);
                mould.lathe(gloss("#3f8f9a"), 0, -9, 3.2, eased([[5, 0], [4.4, 1.6], [0, 2]], [0, 0.8, 0]), 20);
                mould.slab({ kind: "glow", colour: "#ffc25a", glow: 0.1 }, [softly([[-5, 13], [5, 13], [0, 29]], 2, true)], 0, 2, 0.8);
            });
            for (const [x, y, reach] of [[-46, -62, 2.4], [-34, -44, 1.6], [48, -60, 2], [38, -26, 1.6], [-54, -28, 1.8], [22, -68, 1.5]]) mould.ball(clay("#f2e2bd"), x, y, 1, reach, reach, 0.8);
        });
    });

export const flatCable = (mould: Mould, spots: readonly Vec[], count: number, gap: number, tones: readonly string[]): void => {
    for (const wire of range(count)) mould.tube(clay(tones[wire ? 1 + (wire % (tones.length - 1)) : 0]), spots.map(([x, y, z]): Vec => [x + (wire - (count - 1) / 2) * gap, y, z]), gap * 0.56, 6);
};

export const caseScrew = (variant: number): Mould =>
    model(`caseScrew ${variant % 3}`, (mould) => {
        mould.lathe(brass, 0, 0, 0, eased([[11, 0], [11, 2.4], [0, 5]], [0, 1.6, 0]), 26);
        for (const turn of [0, Math.PI / 2]) mould.within(spun(turn + 0.3 + (variant % 3) * 0.5), () => mould.box(clay("#6a5030"), 0, 0, 3.7, 12, 2.4, 1.1, 0.3));
    });

export const tubeFrame = (mould: Mould, [left, top, right, low]: readonly [left: number, top: number, right: number, low: number], soft: number, z: number, reach: number): void => {
    const corner = (x: number, y: number, from: number): Vec[] => range(9).map((step): Vec => [x + Math.cos(from + (step / 8) * (Math.PI / 2)) * soft, y + Math.sin(from + (step / 8) * (Math.PI / 2)) * soft, z]);
    const start: Vec = [(left + right) / 2, top, z];
    const spots = [start, ...corner(right - soft, top + soft, -Math.PI / 2), ...corner(right - soft, low - soft, 0), ...corner(left + soft, low - soft, Math.PI / 2), ...corner(left + soft, top + soft, Math.PI), start];
    mould.tube({ kind: "glow", colour: "#e8413c", glow: 0.2 }, spots, reach, 18);
    mould.tube({ kind: "glow", colour: "#ff9a86", glow: 0.24 }, spots.map(([x, y, at]): Vec => [x, y, at + reach * 0.62]), reach * 0.5, 10);
};

export interface Lane {
    lines: number;
    gap: number;
    spots: readonly Flat[];
    copper?: boolean;
}
interface Wire {
    spots: Flat[];
    long: number;
    copper: boolean;
}
const wayOf = ([x, y]: Flat, [toX, toY]: Flat): Flat => {
    const long = Math.hypot(toX - x, toY - y) || 1;
    return [(toX - x) / long, (toY - y) / long];
};
const beside = (spots: readonly Flat[], off: number): Flat[] =>
    spots.map((spot, place) => {
        const [before, after] = [spots[place - 1], spots[place + 1]];
        const goes = after ? wayOf(spot, after) : wayOf(before, spot);
        const comes = before ? wayOf(before, spot) : goes;
        const [sumX, sumY] = [comes[0] + goes[0], comes[1] + goes[1]];
        const wide = (off * 2) / (sumX * sumX + sumY * sumY);
        return [spot[0] - sumY * wide, spot[1] + sumX * wide];
    });
export const wiresOf = (lanes: readonly Lane[]): Wire[] =>
    lanes.flatMap(({ lines, gap, spots, copper = false }) => range(lines).map((line) => {
        const own = beside(spots, (line - (lines - 1) / 2) * gap);
        return { copper, spots: own, long: own.reduce((sum, [x, y], place) => (place ? sum + Math.hypot(x - own[place - 1][0], y - own[place - 1][1]) : 0), 0) };
    }));
export const partOf = ({ spots }: Wire, from: number, to: number): Flat[] => {
    const found: Flat[] = [];
    let gone = 0;
    for (let place = 1; place < spots.length; place++) {
        const [[x, y], next] = [spots[place - 1], spots[place]];
        const [long, [wayX, wayY]] = [Math.hypot(next[0] - x, next[1] - y), wayOf(spots[place - 1], next)];
        const at = (far: number): Flat => [x + wayX * far, y + wayY * far];
        if (from < gone + long && to > gone) {
            if (!found.length) found.push(at(Math.max(0, from - gone)));
            found.push(at(Math.min(long, to - gone)));
        }
        gone += long;
    }
    return found;
};
export const printWires = (print: OffscreenCanvasRenderingContext2D, wires: readonly Wire[]): void => {
    print.lineCap = "round";
    print.lineJoin = "round";
    const dot = ([x, y]: Flat, reach: number, colour: string) => {
        print.fillStyle = colour;
        print.beginPath();
        print.arc(x, y, reach, 0, whole);
        print.fill();
    };
    for (const { spots, copper } of wires) {
        for (const [colour, wide] of copper ? [["#3a4c86", 21], ["#a9714c", 13]] as const : [["#17306f", 9], ["#4468ba", 4.6]] as const) {
            print.strokeStyle = colour;
            print.lineWidth = wide;
            print.beginPath();
            for (const [place, [x, y]] of spots.entries()) place ? print.lineTo(x, y) : print.moveTo(x, y);
            print.stroke();
        }
        for (const spot of [spots[0], spots[spots.length - 1]]) {
            dot(spot, copper ? 14 : 5.4, "#c68a58");
            dot(spot, copper ? 6 : 2.2, "#14285c");
        }
    }
};

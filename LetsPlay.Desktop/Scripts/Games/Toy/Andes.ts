import { bone, clay, egg, eye, gloss, limb, sculpt, sides } from "./Clay.ts";
import { standing } from "./Front.ts";
import { blend, colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, spun } from "./Mould.ts";
import { ringOf, shine } from "./Outdoors.ts";
import { archway, brass, facade, formed, ink, luck, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

const [steel, wood, tan]: Skin[] = [{ kind: "metal", colour: "#5b6472" }, { kind: "wood", colour: "#7a5638" }, { kind: "wood", colour: "#b39a78" }];
const [white, stone]: Skin[] = [{ kind: "painted", colour: "#c6cbd4" }, { kind: "stone", colour: "#77706c" }];
const woven = ["#b0383c", "#d3943a", "#2f8078", "#bb4b78", "#d9c698", "#434a8e"];

const coats = [
    { wool: "#cbb594", face: "#dccbb0", foot: "#a58a68" },
    { wool: "#7a5140", face: "#a87c62", foot: "#5a3b30" },
    { wool: "#c9c3ba", face: "#8d6a54", foot: "#8d6a54" },
];
export const llama = (variant: number, pose: "gaze" | "peer" = "gaze", flicks = false): Mould =>
    model(`andes llama ${variant % 3} ${pose} ${flicks}`, (mould) => {
        const { wool, face, foot } = coats[variant % 3];
        const [root, poll, nose]: readonly Vec[] = pose === "peer" ? [[12, 0, 35], [24, 0, 50.6], [32.4, 0, 47.6]] : [[12, 0, 35], [16.6, 0, 59], [24.6, 0, 61.4]];
        const legs = [[10, -4.6], [10.6, 4.6], [-11, -4.8], [-10.4, 4.8]] as const;
        sculpt(mould, { kind: "felt", colour: wool }, 1.7, [egg(0, 0, 32, 16.4, 9.2, 9.4), egg(-9, 0, 32.6, 8.8, 9, 9.6), egg(8.6, 0, 33, 8.6, 8.4, 9.6), bone(root, poll, 6.6, 4.4, 5), egg(-18, 0, 35, 4.6, 3.8, 5.2), ...legs.flatMap(([x, y]) => limb([[x, y, 27], [x + 0.8, y, 16]], 4.4, 3, 3)), ...Array.from({ length: 9 }, (_, puff) => egg(-13 + puff * 3.2, (puff % 3 - 1) * 5.6, 27 + 4 * luck(puff, variant), 4.6, 4.2, 4.4, 2))]);
        for (const [x, y] of legs) { mould.tube(clay(foot), [[x + 0.8, y, 18], [x + 0.6, y, 9], [x, y, 2.4]], (share) => 2.7 - share * 0.7, 9); mould.ball(clay("#4a3a34"), x + 0.6, y, 1.6, 2.8, 2.3, 1.9); }
        const [wayX, wayZ] = [(nose[0] - poll[0]) / 8.4, (nose[2] - poll[2]) / 8.4];
        const onHead = (along: number, aside: number, up: number): Vec => [poll[0] + wayX * along - wayZ * up, aside, poll[2] + wayZ * along + wayX * up];
        sculpt(mould, clay(face), 1.1, [egg(...onHead(1.4, 0, 1.6), 4.9, 4.1, 4.5), bone(onHead(3, 0, 0.4), onHead(8.6, 0, -0.8), 3.4, 2.5, 2.5)]);
        mould.blob({ kind: "felt", colour: wool }, ...onHead(-0.4, 0, 5.4), 3.6, 3.7, 2.7, 0.5, variant, 2, 14);
        for (const side of sides) {
            const isBack = flicks && side > 0;
            const tip = isBack ? onHead(-7.4, side * 5.6, 8.4) : onHead(-0.4, side * 3.2, 14.6);
            mould.tube({ kind: "felt", colour: face }, curve(onHead(-1.6, side * 2.6, 4.6), isBack ? onHead(-3.4, side * 4.8, 8.6) : onHead(-3, side * 4.6, 10.4), tip, 7), (share) => 1.9 * Math.sin(Math.PI * (0.3 + 0.64 * share)) ** 0.7, 8);
            mould.ball({ kind: "felt", colour: woven[side > 0 ? 3 : 2] }, ...onHead(-1.4, side * 5, 5.4), 1.5);
            eye(mould, ...onHead(3.2, side * 3.5, 2.4), 1.2, side * 1.25);
            mould.ball(clay("#5d463e"), ...onHead(10.6, side * 1, 0.2), 0.6);
        }
        mould.tube({ kind: "cloth", colour: woven[0] }, ringOf(3.6, 0, 16).map(([a, b]): Vec => onHead(5.4, a, b - 0.2)), 0.7, 5);
        for (let stripe = 0; stripe < 11; stripe++) {
            const x = -12.4 + stripe * 2.3;
            const skin: Skin = { kind: "cloth", colour: woven[(stripe * 5 + variant * 2) % 6] };
            mould.tube(skin, Array.from({ length: 15 }, (_, step): Vec => { const turn = -0.3 + (step / 14) * (Math.PI + 0.6); return [x, Math.cos(turn) * 11.4, 32.4 + Math.sin(turn) * 11.2]; }), 1.5, 7);
            for (const side of sides) mould.tube(skin, [[x, side * 11.2, 28.6], [x, side * 11.6, 25.6 - luck(stripe, side + 2)]], 0.7, 5);
        }
    });

const domeReach = 96;
export const observatory = (): Mould =>
    model("andes observatory", (mould) => {
        const wall: Skin = { kind: "clay", colour: "#bdb8b0" };
        mould.lathe(stone, 0, 0, -16, eased([[0, 0], [103, 0], [100, 18], [0, 18]], 2), 64);
        mould.lathe(wall, 0, 0, 0, eased([[0, 0], [90, 0], [90, 60], [0, 60]], 2), 72);
        mould.lathe(clay("#9a5440"), 0, 0, 2, eased([[88, 0], [92, 0], [92, 12], [88, 12]], 0.8), 72);
        mould.lathe(steel, 0, 0, 56, eased([[88, 0], [107, 0], [107, 4], [88, 4]], 0.8), 72);
        for (const [up, thick] of [[67, 0.9], [75, 1.3]]) mould.tube(steel, ringOf(105, up, 64), thick, 5);
        for (let post = 0; post < 40; post++) { const turn = (post / 40) * whole; mould.box(steel, Math.cos(turn) * 105, Math.sin(turn) * 105, 59, 1.6, 1.6, 16, 0.4); }
        const on = (turn: number, up: number, shape: () => void) => facade(mould, Math.sin(turn) * 90, Math.cos(turn) * 90, up, shape, -turn);
        on(0.3, 0, () => {
            mould.slab(wood, [archway(33, 45)], -4, 7, 1.4);
            mould.slab({ kind: "painted", colour: "#2f6b78" }, [archway(25, 40)], -2, 7, 1);
            for (const x of [-6.4, 0, 6.4]) mould.box({ ...ink, colour: "#234f5a" }, x, -19, 4.6, 0.8, 32, 0.7, 0.3);
            mould.ball(brass, 8, -18, 6, 1.6);
        });
        for (const [turn, reach] of [[-0.42, 9], [-1.04, 9], [0.98, 9]]) on(turn, 34, () => {
            mould.lathe(brass, 0, 0, -1, eased([[0, 0], [reach + 3, 0], [reach + 2.4, 3], [reach, 3], [reach, 2]], 0.6), 26);
            mould.lathe(shine(true, "#ffbe6a", 0.5), 0, 0, 0, eased([[0, 0], [reach, 0], [reach, 1.4], [0, 1.4]], 0.4), 24);
            for (const [wide, high] of [[1.3, reach * 2], [reach * 2, 1.3]]) mould.box(steel, 0, 0, 1.6, wide, high, 0.8, 0.3);
        });
        for (let step = 0; step < 3; step++) mould.box(stone, 27 + 2 * step, 99 + step * 7, -14, 42 - step * 2, 14, 13 - step * 4, 1.4);
        mould.tube(steel, [[27, 93, 50], [28, 101, 53], [28, 104, 49]], 1, 6);
        mould.lathe(steel, 28, 104, 45, eased([[0, 0], [5.4, 0], [2, 4.4], [0, 4.4]], 0.5), 16);
        mould.ball(shine(true, "#ffcf8a", 0.9), 28, 104, 44.4, 3);
    });

const [warm, dim] = ["#d98a42", "#4f2f33"].map(colourOf);
export const domeCap = (step: number): Wanted => ({
    key: `andes domeCap ${step}`,
    box: [206, 124, 48],
    floats: true,
    build: standing((toys) => toys.put(model(`andes cap ${step}`, (mould) => {
        const aim = 0.52 + step * 0.03;
        const [ahead, aside]: readonly Vec[] = [[Math.sin(aim), Math.cos(aim), 0], [Math.cos(aim), -Math.sin(aim), 0]];
        const over = (up: number, out: number, reach: number): Vec => {
            const flat = Math.sqrt(reach * reach - out * out);
            return [ahead[0] * Math.cos(up) * flat + aside[0] * out, ahead[1] * Math.cos(up) * flat + aside[1] * out, 6 + Math.sin(up) * flat];
        };
        const arc = (from: number, to: number, out: number, reach: number): Vec[] => Array.from({ length: 19 }, (_, at) => over(from + ((to - from) * at) / 18, out, reach));
        mould.lathe(steel, 0, 0, 0, eased([[0, 0], [99.4, 0], [99.4, 6], [0, 6]], 1.4), 72);
        mould.lathe(white, 0, 0, 6, Array.from({ length: 20 }, (_, ring) => { const up = (ring / 19) * (Math.PI / 2); return [Math.cos(up) * domeReach, Math.sin(up) * domeReach, Math.cos(up), Math.sin(up)] as const; }), 72);
        for (let seam = 1; seam < 12; seam++) { const turn = aim + (seam / 12) * whole; mould.tube({ kind: "painted", colour: "#98a0ae" }, Array.from({ length: 13 }, (_, at): Vec => { const up = (at / 13) * (Math.PI / 2); return [Math.sin(turn) * Math.cos(up) * domeReach, Math.cos(turn) * Math.cos(up) * domeReach, 6 + Math.sin(up) * domeReach]; }), 1, 5); }
        formed(mould, "glow", 7, 27, (across, down) => over(0.1 + down * 1.62, (across - 0.5) * 34, domeReach + 1), (_, down) => blend(warm, dim, down ** 0.8), false, 0.16);
        for (const side of sides) mould.tube(steel, arc(0.06, 1.76, side * 18, domeReach + 2), 2.6, 8);
        mould.sheet(white, 7, 13, (across, down) => over(1.36 + down * 0.9, (across - 0.5) * 46, domeReach + 5), 1);
        for (const up of [0.24, 1.36]) mould.tube(steel, Array.from({ length: 7 }, (_, at) => over(up, (at / 6 - 0.5) * 38, domeReach + 3)), 2, 7);
        mould.within(placed(moved(0, 0, 6), spun(-aim), spun(-(Math.PI / 2 - 0.86), 0)), () => {
            mould.lathe({ kind: "enamel", colour: "#3f5470" }, 0, 0, 40, eased([[0, 0], [12, 0], [12, 74], [10, 74], [10, 68], [0, 68]], 0.8), 28);
            mould.lathe(brass, 0, 0, 106, eased([[11, 0], [13.4, 0], [13.4, 5], [11, 5]], 0.7), 28);
            mould.lathe(ink, 0, 0, 108.4, eased([[0, 0], [10, 0], [10, 0.6], [0, 0.6]], 0.2), 24);
        });
    }), 0, 0), 0.1),
});

export const listener = (): Mould =>
    model("andes listener", (mould) => {
        const [dull, cage]: Skin[] = [{ kind: "clay", colour: "#8d8782" }, { kind: "metal", colour: "#7f8997" }];
        mould.lathe(dull, 0, 0, -8, eased([[0, 0], [27, 0], [17, 36], [0, 36]], 2), 36);
        mould.lathe(white, 0, 0, 26, eased([[0, 0], [13, 0], [11, 26], [0, 26]], 1.4), 30);
        for (const side of sides) mould.box(cage, side * 15, -4, 46, 6, 15, 34, 2);
        mould.within(placed(moved(0, 4, 80), spun(0.42), spun(-0.86, 0)), () => {
            const bowl = (out: number) => out * out * 0.0056;
            const outs = Array.from({ length: 13 }, (_, ring) => (ring / 12) * 60);
            mould.lathe(white, 0, 0, 0, [...outs.map((out) => [out, bowl(out) - 3, 0.0112 * out, -1] as const), [62, bowl(61) - 1, 1, 0], ...outs.toReversed().map((out) => [out, bowl(out), -0.0112 * out, 1] as const)], 64);
            for (const out of [20, 40, 58]) mould.tube(cage, ringOf(out, bowl(out) + 0.2, 56), out > 50 ? 1.3 : 0.6, 5);
            for (let rib = 0; rib < 16; rib++) { const turn = (rib / 16) * whole; mould.tube(cage, outs.slice(2).map((out): Vec => [Math.cos(turn) * out, Math.sin(turn) * out, bowl(out) + 0.2]), 0.5, 4); }
            for (let leg = 0; leg < 3; leg++) { const turn = (leg / 3) * whole + 0.5; mould.tube(cage, [[Math.cos(turn) * 46, Math.sin(turn) * 46, bowl(46)], [0, 0, 50]], 1, 6); }
            mould.lathe(steel, 0, 0, 42, eased([[0, 0], [5.6, 0], [4, 10], [0, 10]], 1), 18);
            mould.ball(shine(true, "#ff6a5a", 0.8), 0, 0, 54.6, 2.4);
        });
    });

export const refractor = (): Mould =>
    model("andes refractor", (mould) => {
        for (const [x, y] of [[-26, 14], [27, 12], [2, -26]]) { mould.tube(wood, [[x * 0.12, y * 0.12, 74], [x, y, 0]], (share) => 3.2 - share * 0.6, 8); mould.ball(brass, x, y, 1, 2.8); mould.tube(brass, [[x * 0.5, y * 0.5, 42], [0, 0, 40]], 0.9, 5); }
        mould.lathe(brass, 0, 0, 68, eased([[0, 0], [7, 0], [5, 9], [0, 9]], 1), 20);
        mould.within(placed(moved(0, 0, 82), spun(-0.98, 1)), () => {
            const tube = (skin: Skin, reach: number, from: number, long: number, sharp = 0.8) => mould.lathe(skin, 0, 0, from, eased([[0, 0], [reach, 0], [reach, long], [0, long]], sharp), 30);
            tube({ kind: "metal", colour: "#c08a3a" }, 8.6, -34, 92);
            tube({ kind: "enamel", colour: "#5b2f2a" }, 9.1, -18, 44);
            for (const at of [-20, 25, 44]) tube(brass, 10, at, 3.6);
            mould.lathe({ kind: "metal", colour: "#c08a3a" }, 0, 0, 56, eased([[0, 0], [11.4, 0], [12, 24], [10.4, 24], [10.4, 18], [0, 18]], 0.8), 32);
            mould.lathe({ kind: "glass", colour: "#7fa7c4" }, 0, 0, 74, eased([[0, 0], [10.4, 0], [0, 1.6]], 0.4), 24);
            tube(brass, 5.4, -44, 11);
            tube(ink, 4.2, -50, 7);
            for (const at of [2, 22]) mould.tube(brass, [[-9, 0, at], [-15, 0, at]], 1.2, 6);
            mould.within(moved(-16, 0, 0), () => tube({ kind: "metal", colour: "#d1a04c" }, 2.8, -12, 44, 0.6));
        });
        mould.ball(brass, 8.6, 6, 82, 4, 2.4, 4);
    });

export const starWall = (): Mould =>
    model("andes starWall", (mould) => {
        for (let plank = 0; plank < 8; plank++) {
            const [x, high] = [-50 + plank * 14.3, 80 + 11 * luck(plank, 3)];
            mould.box({ ...tan, colour: ["#a88e6c", "#b79e7c", "#9c8263"][(plank * 2) % 3], turn: plank * 0.4 }, x, 0, -4, 13.6, 5, high, 2);
            for (let pit = 0; pit < 9; pit++) mould.ball({ kind: "clay", colour: "#5e4938" }, x + 7 * (luck(plank, pit + 20) - 0.5), 1.9, 6 + pit * 8.6 + 5 * luck(plank, pit), 1.1 + 0.6 * luck(pit, plank), 1.1, 2.6);
        }
        for (const up of [10, 70]) for (const thick of [0, 1.8]) mould.tube({ kind: "cloth", colour: "#c9ab6d" }, [[-58, 3.4, up + thick], [0, 4.2, up + thick - 0.6], [58, 3.4, up + thick]], 1, 5);
        const paint = (colour: string): Skin => ({ kind: "glow", colour, glow: 0.06 });
        facade(mould, 0, 2.6, 42, () => {
            mould.lathe({ kind: "painted", colour: "#26365c" }, 0, 0, -0.6, eased([[0, 0], [29, 0], [29, 1], [0, 1]], 0.4), 44);
            mould.tube(paint("#d8b565"), ringOf(29.4, 0.6, 48), 1.1, 5);
            mould.tube(paint("#8f9fc4"), ringOf(19, 0.6, 40), 0.35, 4);
            const spots: readonly Flat[] = [[-19, 8], [-12, 1], [-3, 2], [6, 0], [10, -9], [15, -16], [21, -14], [7, 10], [5, 18], [-11, 11], [-13, 19]];
            for (const [from, to] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [3, 7], [7, 8], [1, 9], [9, 10]]) mould.tube(paint("#c9cfe0"), [[...spots[from], 0.8], [...spots[to], 0.8]], 0.42, 4);
            for (const [place, [x, y]] of spots.entries()) mould.ball(paint("#f2d58c"), x, y, 0.9, place % 3 ? 1.5 : 2.1, place % 3 ? 1.5 : 2.1, 0.9);
            for (const [x, y] of [[-16, -13], [-6, -20], [2, -13], [-22, -2], [17, 6], [19, 15], [-3, 24], [-9, -9]]) mould.ball(paint("#b9c4de"), x, y, 0.7, 0.7);
        });
        for (const side of sides) facade(mould, side * 45, 2.8, 58, () => { if (side < 0) mould.lathe(paint("#d8b565"), 0, 0, 0, eased([[0, 0], [6, 0], [6, 0.8], [0, 0.8]], 0.3), 20); else mould.slab(paint("#cfd6e6"), [[...Array.from({ length: 12 }, (_, at): Flat => [Math.sin(0.5 + (at / 11) * 5.2) * 6.4, -Math.cos(0.5 + (at / 11) * 5.2) * 6.4]), ...Array.from({ length: 10 }, (_, at): Flat => [2.6 + Math.sin(5.4 - (at / 9) * 4.6) * 4.8, -Math.cos(5.4 - (at / 9) * 4.6) * 4.8])]], 0, 0.8, 0.2); });
        for (const side of sides) mould.tube(wood, [[side * 60, -1, -6], [side * 60, -1, 99]], 3.4, 9);
        mould.sheet({ kind: "grass", colour: "#a98d4c" }, 41, 7, (across, down) => [(across - 0.5) * 142, -16 + down * 34, 106 - 11 * Math.abs(down - 0.36) + 1.4 * Math.sin(across * 70) * down], 1);
        mould.tube(steel, [[60, 4, 88], [66, 10, 90], [66, 10, 84]], 0.8, 5);
        mould.lathe(shine(true, "#ffca7e", 0.75), 66, 10, 72, eased([[0, 0], [3.4, 0], [4, 5], [3.4, 10], [0, 10]], 1.4), 14);
        for (const up of [70, 82]) mould.lathe(steel, 66, 10, up, eased([[0, 0], [4.8, 0], [3.4, 2.4], [0, 2.4]], 0.6), 14);
    });

export const cairn = (): Mould =>
    model("andes cairn", (mould) => {
        for (const [x, up, wide, high, tone] of [[0, 4, 15, 7, "#77706c"], [-9, 3, 9, 5, "#8a817a"], [10, 3, 8, 5, "#6a6563"], [1, 13, 12, 5.4, "#8f867d"], [-1, 21, 9.4, 4.8, "#726b69"], [1.4, 28.6, 7, 4, "#968c80"], [0, 34.6, 4.6, 3.4, "#7f7772"]] as const) mould.blob({ kind: "stone", colour: tone }, x, 0, up, wide, wide * 0.74, high, 0.34, up * 1.7, 1.5, 20);
        mould.tube(wood, [[2, -2, 26], [5, -2, 62]], 1.1, 6);
        for (const [ribbon, tone] of woven.slice(0, 5).entries()) mould.sheet({ kind: "cloth", colour: tone }, 13, 3, (across, down) => [4.6 + across * (19 + ribbon * 2.4), 1 + 3 * Math.sin(across * 5 + ribbon), 60 - ribbon * 2.2 - across * across * (7 + ribbon * 3) - down * 2.6]);
    });

export const camp = (): Mould =>
    model("andes camp", (mould) => {
        for (const up of [0, 8]) for (const y of [-9, 9]) mould.box(wood, 0, y, up, 32, 2.4, 6.6, 0.8);
        for (const side of sides) mould.box(wood, side * 14.6, 0, 0, 2.4, 18, 15, 0.8);
        for (const y of [-6.4, 0, 6.4]) mould.box(tan, 0, y, 14.6, 33, 5.8, 2, 0.8);
        mould.lathe(gloss("#2f7f74"), -8, 0, 16.6, eased([[0, 0], [4.6, 0], [4.6, 17], [3.4, 20], [0, 20]], 1), 20);
        for (const up of [21, 23]) mould.lathe({ kind: "metal", colour: "#b9bfc8" }, -8, 0, up, eased([[4, 0], [4.9, 0], [4.9, 1], [4, 1]], 0.3), 20);
        mould.lathe({ kind: "metal", colour: "#b9bfc8" }, -8, 0, 36, eased([[0, 0], [3.8, 0], [3.6, 6], [0, 6]], 1), 18);
        mould.lathe(clay("#b0483c"), 3, 4, 16.6, eased([[0, 0], [2.8, 0], [3.4, 6], [2.8, 6], [2.4, 2], [0, 2]], 0.5), 16);
        mould.tube(clay("#b0483c"), [[6, 4, 21.4], [8, 4, 20.6], [7.6, 4, 18.6], [5.8, 4, 18]], 0.7, 5);
        mould.lathe(steel, 12, -1, 16.6, eased([[0, 0], [4.6, 0], [4, 2.6], [0, 2.6]], 0.7), 14);
        mould.lathe(shine(true, "#ffcf86", 0.8), 12, -1, 19, eased([[0, 0], [3, 0], [3.6, 5], [3, 10], [0, 10]], 1.2), 14);
        mould.lathe(steel, 12, -1, 29, eased([[0, 0], [4.6, 0], [1.6, 3.4], [0, 3.4]], 0.7), 14);
        mould.tube(steel, curve([8.6, -1, 30], [12, -1, 41], [15.4, -1, 30], 8), 0.6, 5);
    });

export const cloudBank = (variant: number): Mould =>
    model(`andes cloudBank ${variant % 4}`, (mould) => {
        const long = [17, 13, 19, 9][variant % 4] * 27;
        const [cloud, count]: [Skin, number] = [{ kind: "cotton", colour: "#ffffff", tint: 1, glow: 0.16 }, Math.round(long / 44)];
        for (let puff = 0; puff < count; puff++) {
            const share = (puff + 0.3 + 0.4 * luck(puff, variant * 7 + 5)) / count;
            const high = Math.sin(share * Math.PI) ** 0.6;
            const lift = 0.3 + 0.7 * luck(puff, variant * 7 + 1);
            const [x, y, reach] = [(share - 0.5) * long, -26 * luck(puff, variant * 7 + 2), 34 + 28 * high * lift];
            mould.blob(cloud, x, y, 0, reach, 34, 12 + 40 * high * lift, 0.14, puff + variant * 23, 2.2, 32);
            for (const side of sides) mould.blob(cloud, x + side * reach * (0.55 + 0.4 * luck(puff, variant * 7 + 6 + side)), y + 12 + 10 * luck(puff, variant * 7 + 9 + side), -3, reach * 0.56, 24, 9 + 20 * high * luck(puff, variant * 7 + 12 + side), 0.14, puff + variant * 31 + side, 2.2, 26);
        }
    });

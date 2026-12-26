import { bone, both, clay, egg, eye, gloss, mixed, sculpt, sides, where } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { flowing } from "./FieldCamp.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { of, softly } from "./Outdoors.ts";
import { formed, luck, whole } from "./Props.ts";
import { oblong } from "./Saloon.ts";

const rope: Skin = { kind: "cloth", colour: "#c39d62" };
const tin: Skin = { kind: "metal", colour: "#a9b1b6" };
const gilt: Skin = { kind: "metal", colour: "#cf9a45" };
const paper = (colour: string): Skin => ({ kind: "paper", colour });
const ringOf = (reach: number, z: number, high = reach, steps = 28): Vec[] => Array.from({ length: steps + 1 }, (_, step): Vec => [Math.cos((step / steps) * whole) * reach, Math.sin((step / steps) * whole) * high, z]);

export type Eyes = "open" | "shut" | "wink";
export const treeOwl = (turn: number, eyes: Eyes): Mould =>
    model(`treehouse owl ${turn} ${eyes}`, (mould) => {
        const [coat, wing, face, belly, mark, gold] = [clay("#9a6c42"), clay("#77502f"), clay("#e3c795"), clay("#dcbf8c"), clay("#8a5f3a"), gloss("#e09a35")];
        sculpt(mould, coat, 1.3, [egg(0, 0, 13.4, 9.8, 8.2, 12.6), ...both((side) => [bone([side * 3.6, 3, 4], [side * 3.7, 6, 2.2], 2.6, 1.7, 2)]), bone([0, -5, 8], [0, -9, -1], 4, 2.4, 2)], [
            { skin: belly, lumps: [egg(0, 9, 13, 7, 6, 10.4, 0)] },
            { skin: mark, lumps: [[-3, 17.4], [3, 17.4], [-5.4, 13.6], [0, 13.6], [5.4, 13.6], [-3, 9.6], [3, 9.6]].map(([x, z]) => where((atX, _, atZ) => Math.hypot(atX - x, (atZ - z) * 0.7) - 1.1)) },
        ]);
        for (const side of sides) {
            mould.within(placed(moved(side * 9, -0.6, 14.4), spun(side * -0.12, 1), spun(0.14, 0)), () => { sculpt(mould, wing, 1.2, [egg(0, 0, 1.6, 2.6, 6, 9), bone([0, -1, -5], [side * -0.8, -3.4, -12], 2.4, 1, 3)]); for (let plume = 0; plume < 3; plume++) mould.blob(coat, side * 1.8, 1.6 - plume * 2, 1 - plume * 4, 1.2, 3, 3.4, 0, 0, 1, 10); });
            for (const toe of [-1.7, 0, 1.7]) mould.ball(gold, side * 3.7 + toe, 7.8 - Math.abs(toe) * 0.3, 0.8, 1, 2.4, 1.4);
        }
        mould.within(placed(moved(0, 0, 27), spun(-turn), spun(turn * 0.1, 1)), () => {
            sculpt(mould, coat, 1.2, [egg(0, 0.4, 0, 10, 8.6, 8.2, 3), ...both((side) => [bone([side * 5.6, 0.4, 5], [side * 8.4, 0.6, 11], 2.8, 0.8, 2)])], [{ skin: face, lumps: both((side) => [egg(side * 4.3, 9, 0.2, 5.1, 7, 5.6, 1)]) }, { skin: wing, lumps: both((side) => [egg(side * 7.6, 1, 9.4, 1.6, 3, 4, 0)]) }]);
            for (const side of sides) {
                if (eyes === "shut" || (eyes === "wink" && side > 0)) { mould.blob(face, side * 4.1, 7.4, 0.6, 3.4, 2, 3.4, 0, 0, 1, 14); mould.tube(wing, [[side * 4.1 - 2.7, 9, 0.8], [side * 4.1, 9.7, -0.8], [side * 4.1 + 2.7, 9, 0.8]], 0.5, 6); continue; }
                mould.blob(gloss("#f0b93c"), side * 4.1, 7.6, 0.8, 3.4, 2, 3.4, 0, 0, 1, 16);
                eye(mould, side * 3.95, 9.4, 0.9, 2.2, Math.PI / 2);
            }
            sculpt(mould, gold, 0.7, [bone([0, 8.6, -1], [0, 10.2, -4.4], 1.7, 0.6, 0)]);
        });
    });

export const pillowFlag = (): Mould =>
    model("treehouse flag", (mould) => mould.within(spun(-Math.PI / 2, 0), () => {
        const cloth = (x: number, y: number): Vec => [x, y + 5 * Math.sin(x / 31) + 0.0016 * (75 - Math.abs(x)) * (55 - y) * 0.5, 7 * Math.sin(x / 19 + y / 60) * (0.35 + (y + 55) / 160)];
        formed(mould, "cloth", 61, 23, (across, down) => cloth((across - 0.5) * 152, (down - 0.5) * 108), (across) => { const at = across * 152; return colourOf(at > 139 ? "#d5c19a" : at % 19 < 4 ? "#7c93a8" : "#d9c7a2"); }, false);
        for (let button = 0; button < 3; button++) { const [x, y, z] = cloth(70, -34 + button * 34); mould.lathe(gloss("#b0603f"), x, y, z + 1, eased([[0, 0], [4, 0], [4, 2], [0, 2]], 0.8), 14); }
        const patch = (loops: readonly (readonly Flat[])[], skin: Skin, up: number) => { for (const loop of loops) mould.slab(skin, [loop.map(([x, y]): Flat => { const spot = cloth(x, y); return [spot[0], spot[1]]; })], up, 2, 0.8); };
        const felt = (colour: string): Skin => ({ kind: "felt", colour });
        patch([softly([[-50, -40], [40, -42], [44, 38], [-46, 42]], 5)], felt("#2f3542"), 8);
        for (let stitch = 0; stitch < 22; stitch++) { const at = (stitch / 22) * 4; const [side, share] = [Math.floor(at), at % 1]; const corners: readonly Flat[] = [[-46, -36], [36, -38], [40, 34], [-42, 38]]; const [from, to] = [corners[side], corners[(side + 1) % 4]]; const [x, y] = cloth(from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share); mould.within(placed(moved(x, y, 10.4), spun(Math.atan2(to[1] - from[1], to[0] - from[0]))), () => mould.box(clay("#c9b58b"), 0, 0, 0, 6, 1.6, 1.2, 0.5)); }
        for (const side of sides) mould.within(placed(moved(-4, 22, 0), spun(side * 0.42)), () => { patch([softly([[-26, -3], [26, -3], [26, 3], [-26, 3]], 3)], felt("#e2d3ae"), 10); for (const end of sides) for (const up of sides) mould.ball(felt("#e2d3ae"), end * 27, up * 3.6, 12, 4.4, 4.4, 1.6); });
        patch([Array.from({ length: 26 }, (_, step): Flat => { const turn = (step / 26) * whole; const low = Math.max(0, Math.sin(turn)); return [-4 + Math.cos(turn) * (20 - 6 * low * low), -9 + Math.sin(turn) * (18 + 3 * low)]; })], felt("#e2d3ae"), 11);
        for (const side of sides) mould.ball(felt("#2f3542"), -4 + side * 8, -8, 13.4, 5, 5.6, 1.2);
        mould.ball(felt("#2f3542"), -4, 1, 13.4, 2, 2.6, 1);
        for (const tooth of [-5, 0, 5]) mould.box(felt("#2f3542"), -4 + tooth, 8, 12.4, 1.2, 6, 1.6, 0.4);
        for (const x of [-68, -2, 62]) { const spot = cloth(x, -54); mould.box({ kind: "wood", colour: "#c98f4a" }, x, spot[1] - 3, spot[2] - 2, 7, 22, 9, 2); }
    }));

export const tinPhone = (label = "#c4553a"): Mould =>
    model(`treehouse can ${label}`, (mould) => {
        mould.lathe(tin, 0, 0, 0, eased([[0, 0], [15, 0], [16, 3], [15, 6], [15, 34], [16, 37], [15, 40], [13, 40], [13, 6], [0, 6]], [0, 1, 1, 1, 1, 1, 1, 1, 0, 0]), 36);
        mould.lathe(paper(label), 0, 0, 8, eased([[15.2, 0], [15.6, 0.4], [15.6, 23.6], [15.2, 24]], 0.2), 36);
        mould.lathe(paper("#e8d7a8"), 0, 0, 15, eased([[15.6, 0], [16, 0.4], [16, 8], [15.6, 8.4]], 0.2), 36);
        mould.ball(rope, 0, 0, 5, 3, 3, 2);
    });

export const comic = (variant: number): Mould =>
    model(`treehouse comic ${variant}`, (mould) => {
        const [cover, mark, back] = ([["#3f7fc0", "#f0c044", "#c4453a"], ["#d9a02f", "#c4453a", "#2f5f8f"], ["#c4453a", "#f0c044", "#3f7fc0"]] as const)[variant];
        mould.sheet(paper(cover), 13, 5, (across, down) => [(across - 0.5) * 74, (down - 0.5) * 104, 3 + 5 * Math.max(0, across - 0.62) ** 2 * 12]);
        mould.box(paper("#d9cba6"), -1, 0, 0, 72, 101, 2.6, 1);
        mould.box(paper(back), 0, -41, 3.2, 62, 15, 1, 0.5);
        const star = Array.from({ length: 20 }, (_, step): Flat => { const [turn, out] = [(step / 20) * whole, step % 2 ? 16 : 28 + 3 * luck(step, variant)]; return [-4 + Math.cos(turn) * out, 12 + Math.sin(turn) * out]; });
        mould.slab(paper(mark), [star], 3.2, 1.2, 0.4);
        if (variant % 2) { mould.ball(clay("#e0a778"), -4, 6, 5, 7, 8, 2); mould.slab(clay(back), [[[-15, 18], [7, 18], [12, 34], [-20, 34]]], 4.2, 1.6, 0.6); mould.box(clay(back), -4, 4, 5.4, 14, 4, 2, 1); }
        else mould.slab(clay(back), [[[-1, -8], [-14, 14], [-5, 14], [-10, 32], [8, 8], [-1, 8], [6, -8]]], 4.2, 1.6, 0.6);
    });
export const openComic = (variant: number): Mould =>
    model(`treehouse open comic ${variant}`, (mould) => {
        const cover = ["#3f7fc0", "#d9a02f"][variant];
        for (const side of sides) {
            mould.box(paper(cover), side * 38, 0, 0, 76, 106, 2, 1);
            mould.sheet(paper("#dccda6"), 13, 5, (across, down) => [side * (1 + across * 73), (down - 0.5) * 101, 2.6 + 7 * Math.sin(Math.min(1, across * 1.3 + 0.05) * Math.PI) ** 0.8 * (1 - 0.5 * across)], side);
            for (const [place, [x, y, wide, high]] of ([[20, -30, 30, 34], [54, -30, 30, 34], [37, 20, 64, 52]] as const).entries()) {
                const tone = of(["#8fb8cf", "#dba05a", "#9dbb79", "#cf7f6a", "#b9a0c4"], place + variant + (side > 0 ? 2 : 0));
                mould.within(moved(side * x, y, place > 1 ? 7.4 : 8), () => { mould.box(paper("#3b3230"), 0, 0, 0, wide, high, 1, 0.3); mould.box(paper(tone), 0, 0, 0.6, wide - 4, high - 4, 1, 0.3); mould.ball(paper(of(["#e8d7a8", "#7a4a3a", "#3f5f7a"], place + variant)), (luck(place, variant) - 0.5) * wide * 0.4, 3, 1.8, 7, 8, 0.8); });
            }
        }
    });

export const glowJar = (): Mould =>
    model("treehouse jar", (mould) => {
        const pale = gloss("#a9cdc6");
        mould.lathe(gloss("#5f8a80"), 0, 0, 0, eased([[0, 0], [21, 0], [23, 4], [22, 6], [0, 5]], [0, 2, 2, 1, 0]), 30);
        for (const [z, reach, thick] of [[4, 22.6, 1.5], [44, 22, 1], [52, 17, 1.6]] as const) mould.tube(pale, ringOf(reach, z), thick, 7);
        for (const [turn, thick] of [[0.3, 1], [2.5, 1.7], [2.8, 0.8], [4, 0.7], [5.6, 0.7]] as const) mould.tube(pale, flowing([[Math.cos(turn) * 22.4, Math.sin(turn) * 22.4, 6], [Math.cos(turn) * 22.6, Math.sin(turn) * 22.6, 30], [Math.cos(turn) * 21, Math.sin(turn) * 21, 45], [Math.cos(turn) * 17, Math.sin(turn) * 17, 52]], 4), (share) => thick * Math.sin(Math.min(0.96, share + 0.04) * Math.PI) ** 0.5, 6);
        mould.lathe(gilt, 0, 0, 52, eased([[0, 0], [18.6, 0], [18.6, 10], [16, 12], [0, 12]], [0, 1.4, 2, 1, 0]), 32);
        for (let hole = 0; hole < 5; hole++) mould.ball(clay("#4a3626"), Math.cos(hole * 1.26) * 8, Math.sin(hole * 1.26) * 8, 64, 1.8, 1.8, 0.8);
        mould.tube(clay("#6f8f3f"), flowing([[-4, 0, 5], [-7, 3, 18], [-2, 2, 30]], 4), (share) => 1.4 - share, 6);
        for (const [x, z, turn] of [[-10, 20, 0.6], [2, 27, -0.5], [-1, 12, -0.8]] as const) mould.within(placed(moved(x, 3, z), spun(turn, 1)), () => mould.ball(clay("#7fa548"), 0, 0, 0, 6, 1.4, 3));
    });
export const marbleJar = (): Mould =>
    model("treehouse marbles", (mould) => {
        for (let marble = 0; marble < 60; marble++) { const [turn, out] = [marble * 2.4, 14 * Math.sqrt(luck(marble, 5))]; mould.ball(gloss(of(["#3f7fc0", "#d9a02f", "#c4453a", "#4f9a5a", "#e2cfa0"], marble)), Math.cos(turn) * out, Math.sin(turn) * out, 5 + (marble / 60) * 26, 5); }
        const pale = gloss("#b9d3ca");
        for (const [z, reach, thick] of [[2, 20, 1.8], [46, 20, 1.8]] as const) mould.tube(pale, ringOf(reach, z), thick, 7);
        for (const [turn, thick] of [[0.5, 1], [2.4, 1.6], [2.8, 0.8], [5.4, 0.7]] as const) mould.tube(pale, [[Math.cos(turn) * 20, Math.sin(turn) * 20, 4], [Math.cos(turn) * 20, Math.sin(turn) * 20, 24], [Math.cos(turn) * 20, Math.sin(turn) * 20, 45]], (share) => thick * Math.sin(Math.min(0.96, share + 0.04) * Math.PI) ** 0.5, 6);
    });

export const spyglass = (): Mould =>
    model("treehouse spyglass", (mould) => {
        for (const [x, y] of [[-40, 24], [44, 22], [2, -44]] as const) { mould.tube({ kind: "painted", colour: "#8a5a34" }, [[0, 0, 150], [x * 0.5, y * 0.5, 74], [x, y, 2]], (share) => 5 - 1.6 * share, 9); mould.ball(gilt, x, y, 3, 4.6, 4.6, 3.4); }
        mould.tube(rope, ringOf(15, 90, 9), 1.6, 6);
        mould.lathe(gilt, 0, 0, 142, eased([[0, 0], [11, 0], [11, 12], [7, 16], [7, 26], [0, 26]], 2), 22);
        mould.within(placed(moved(0, 0, 176), spun(-0.62, 1)), () => mould.within(spun(Math.PI / 2, 1), () => {
            mould.lathe({ kind: "painted", colour: "#a5472f" }, 0, 0, -34, eased([[0, 0], [19, 0], [19, 74], [0, 74]], 1), 32);
            mould.lathe(gilt, 0, 0, -100, eased([[0, 0], [12, 0], [12, 70], [0, 70]], 1), 28);
            mould.lathe(gilt, 0, 0, -118, eased([[0, 0], [9, 0], [10, 20], [0, 22]], 1), 26);
            for (const [at, reach, long] of [[-36, 20.4, 10], [32, 21, 14], [-52, 13, 6], [-104, 11.4, 6]] as const) mould.lathe(gilt, 0, 0, at, eased([[0, 0], [reach, 0], [reach, long], [0, long]], 2), 32);
            mould.lathe(gloss("#8fb9c4"), 0, 0, 45, eased([[0, 0], [16, 0], [0, 4]], [0, 1, 6]), 28);
        }));
    });

export const leafSpray = (variant: number, tones = ["#5f9a48", "#7cb256", "#4b8440"]): Mould =>
    model(`treehouse spray ${variant % 3} ${tones}`, (mould) => {
        const kind = variant % 3;
        const stem = flowing([[0, 0, 0], [6 - kind * 5, 26, 3], [-3 + kind * 7, 56, 5], [5 - kind * 4, 86, 2]], 6);
        mould.tube({ kind: "wood", colour: "#7a5534" }, stem, (share) => 2.6 - 1.8 * share, 7);
        for (let leaf = 0; leaf < 11; leaf++) {
            const [x, y, z] = stem[Math.min(stem.length - 1, 2 + Math.floor(leaf * 1.6))];
            const side = leaf % 2 ? 1 : -1;
            const long = 27 + 9 * luck(leaf, kind + 1);
            mould.within(placed(moved(x, y, z + leaf * 0.4), spun(leaf > 9 ? Math.PI / 2 : side > 0 ? 0.5 + 0.5 * luck(leaf, 3) : Math.PI - 0.5 - 0.5 * luck(leaf, 4)), spun(0.3 * (luck(leaf, 6) - 0.5), 0)), () =>
                mould.sheet(clay(of(tones, leaf + kind)), 12, 9, (across, down) => { const half = 9.4 * Math.sin(Math.min(1, across * 1.02 + 0.02) * Math.PI) ** 0.7 * (1 + 0.12 * Math.sin(across * 24)); const aside = 2 * down - 1; return [3 + across * long, aside * half, 5 * Math.abs(aside) - 7 * across * across + 2]; }));
        }
    });

const corkChip = (variant: number): Mould =>
    model(`treehouse chip ${variant % 4}`, (mould) => mould.slab({ kind: "clay", colour: "#ffffff", tint: 1 }, [Array.from({ length: 6 }, (_, step): Flat => { const [turn, out] = [(step / 6) * whole, 0.6 + 0.6 * luck(step, variant + 3)]; return [Math.cos(turn) * out * 1.5, Math.sin(turn) * out]; })], 0, 0.5, 0.2, 1, false));
export const layCork = (toys: Diorama, x: number, y: number, wide: number, high: number): void => {
    const base = "#8a5c36";
    const [plain, deep, pale] = [base, mixed(base, "#3a2212", 0.34), mixed(base, "#e0b070", 0.3)].map(colourOf);
    formed(toys.loose, "felt", 97, 53, (across, down) => [x + across * wide, y + down * high, 0], (across, down) => {
        const edge = Math.min(across * wide, (1 - across) * wide, down * high, (1 - down) * high);
        const cloud = lumps(across * 11, down * 6, 4) + 0.5 * lumps(across * 27, down * 15, 9);
        return blend(blend(plain, cloud > 0 ? pale : deep, 0.36 * Math.abs(cloud)), deep, 0.55 * (1 - smooth(0, 46, edge)));
    }, false);
    for (let chip = 0; chip < 1250; chip++) toys.copy(corkChip(chip), placed(moved(x + 8 + (wide - 16) * ((chip * 0.7549) % 1), y + 8 + (high - 16) * ((chip * 0.5698) % 1), 0.2), spun(chip * 2.4), sized(2 + 4 * luck(chip, 8) ** 2)), mixed(base, chip % 5 < 3 ? "#4a2c18" : "#e2b67a", (chip % 5 ? 0.2 : 0.42) + 0.24 * luck(chip, 9)));
};

export const lashing = (mould: Mould, x: number, y: number, thick: number): void => {
    for (const way of [0.78, -0.78]) for (let turn = 0; turn < 4; turn++) mould.within(placed(moved(x, y, 0), spun(way), moved((turn - 1.5) * 5, 0, 0), spun(Math.PI / 2, 1)), () => mould.tube(rope, ringOf(thick * 1.08, 0, thick * 1.5, 20), 2.8, 7));
    mould.tube(rope, flowing([[x + 4, y + thick, thick], [x + 9, y + thick + 16, thick * 0.8], [x + 5, y + thick + 27, thick * 0.4]], 5), 2.4, 6);
};
export const pole = (mould: Mould, from: Flat, to: Flat, thick: number, seed: number, tone: string, along: 0 | 2 = Math.abs(to[0] - from[0]) < Math.abs(to[1] - from[1]) ? 2 : 0): void => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const steps = Math.round(long / 24);
    mould.within(placed(moved(...from, 0), spun(Math.atan2(to[1] - from[1], to[0] - from[0]))), () => {
        const ringAt = (share: number) => thick * (1 + 0.1 * lumps(share * long * 0.02, seed, 1) + (share < 0.004 || share > 0.996 ? -0.2 : 0));
        formed(mould, "wood", 18, steps, (across, down) => { const reach = ringAt(down) * (1 + 0.05 * Math.sin(across * whole * 3 + down * 9)); return [down * long, Math.cos(across * whole) * reach, Math.sin(across * whole) * reach]; }, (across, down) => blend(colourOf(tone), colourOf(mixed(tone, "#4a2c18", 0.6)), 0.5 * Math.max(0, lumps(down * long * 0.016, across * 5, seed)) + 0.12), true, 0, along);
        for (const [at, side] of [[0, -1], [long, 1]] as const) mould.within(placed(moved(at, 0, 0), spun((side * Math.PI) / 2, 1)), () => { mould.lathe(clay("#d9ab6c"), 0, 0, -1.5, eased([[0, 0], [thick * 0.84, 0], [thick * 0.84, 2], [0, 2.4]], 0.6), 22); mould.tube(clay("#a97843"), ringOf(thick * 0.5, 1), 0.8, 5); });
        for (let knot = 0; knot < long / 300; knot++) mould.blob(clay(mixed(tone, "#4a2c18", 0.45)), long * luck(knot, seed + 2), thick * (0.5 * luck(knot, seed + 3) - 0.2), thick * 0.86, 9, 6, 4, 0.16, knot, 2, 16);
    });
};
export const bark = (mould: Mould, x: number, y: number, reach: number, high: number): void => {
    const [pale, dark, moss] = [colourOf(mixed("#7d5735", "#d8a96a", 0.22)), colourOf(mixed("#7d5735", "#2c1a10", 0.62)), colourOf("#6d8a42")];
    const ridge = (across: number, z: number) => { const turn = across * whole; const wave = Math.sin(turn * 13 + 2.4 * lumps(Math.cos(turn) * 2, z * 0.006, Math.sin(turn) * 2) * 3 + z * 0.004) + 0.5 * Math.sin(turn * 29 + z * 0.013 + 4 * lumps(z * 0.01, turn, 2)); return wave * (0.7 + 0.6 * lumps(turn * 3, z * 0.03, 6)); };
    formed(mould, "clay", 120, 56, (across, down) => {
        const [turn, z] = [across * whole, down * high - 30];
        const flare = 1 + 0.42 * Math.exp(-(z + 30) / 90) * (1 + 0.5 * Math.sin(turn * 5 + 1)) + 0.05 * Math.sin(z / 170);
        const out = reach * flare * (1 + 0.045 * ridge(across, z));
        return [x + Math.cos(turn) * out, y + Math.sin(turn) * out, z];
    }, (across, down) => { const z = down * high; const deep = smooth(0.4, -0.7, ridge(across, z - 30)); return blend(blend(pale, dark, deep), moss, 0.6 * smooth(0.1, 0.5, lumps(across * 9, z * 0.006, 12)) * smooth(520, 0, z)); });
};
export const ropeLadder = (mould: Mould, x: number, y: number, low: number, high: number, wide: number, rungs: number): void => {
    for (const side of sides) for (const strand of [0, 1]) mould.tube(rope, Array.from({ length: rungs * 8 + 1 }, (_, step): Vec => { const share = step / (rungs * 8); const twist = step * 1.1 + strand * Math.PI; return [x + side * (wide / 2 + 3 * Math.sin(share * 9)) + Math.cos(twist) * 1.9, y + Math.sin(twist) * 1.9, high + (low - high) * share]; }), 2.8, 7);
    for (let rung = 0; rung < rungs; rung++) {
        const z = high + (low - high) * ((rung + 0.5) / rungs);
        const tilt = 0.05 * (luck(rung, 4) - 0.5);
        mould.within(placed(moved(x, y + 2, z), spun(tilt, 1), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "painted", colour: of(["#b27a44", "#a66e3a", "#bd8650"], rung * 2) }, 0, 0, -wide * 0.68, eased([[0, 0], [6, 0], [7, wide * 0.68], [6, wide * 1.36], [0, wide * 1.36]], [0, 2, 40, 2, 0]), 16));
        for (const side of sides) for (const up of [-1, 0, 1]) mould.within(moved(x + side * (wide / 2 + 3 * Math.sin(((rung + 0.5) / rungs) * 9)), y + 2, z + up * 1.4 - side * tilt * wide * 0.5), () => mould.within(spun(Math.PI / 2, 1), () => mould.tube(rope, ringOf(8.4, up * 4.6, 8.4, 14), 2, 6)));
    }
};

export const treasureMap = (mould: Mould): void => {
    const edge: readonly Flat[] = [[-78, -52], [-40, -55], [-8, -51], [34, -55], [80, -50], [77, -18], [80, 14], [75, 54], [38, 51], [4, 55], [-36, 51], [-76, 53], [-79, 20], [-75, -14]];
    mould.slab(paper("#cda667"), [edge], 0, 2.4, 1);
    mould.slab(paper("#d9b97e"), [edge.map(([x, y]): Flat => [x * 0.93, y * 0.9])], 2, 1, 0.4);
    mould.slab(paper("#8fae62"), [softly([[-52, -24], [-10, -36], [40, -24], [54, 14], [20, 34], [-30, 32], [-56, 12]], 7)], 2.8, 1.8, 0.8);
    for (const [x, y, size] of [[-34, -8, 1], [-22, -14, 1.2], [-28, 2, 0.9], [30, 18, 1], [40, 10, 0.8]] as const) mould.within(placed(moved(x, y, 4.4), sized(size)), () => { mould.box(clay("#7a4f2c"), 0, 5, 0, 2, 8, 1.2, 0.4); mould.ball(clay("#4f8442"), 0, -2, 1, 6, 6, 1.6); });
    for (const [x, y] of [[4, -18], [14, -13], [-4, -12]] as const) mould.slab(clay("#a98052"), [[[x - 8, y + 5], [x, y - 8], [x + 8, y + 5]]], 4.4, 1.6, 0.5);
    const way = flowing([[-44, 16, 5], [-14, 20, 5], [2, 6, 5], [24, 2, 5], [36, -10, 5]], 4);
    for (let dash = 0; dash + 1 < way.length; dash += 2) mould.tube(clay("#b8402f"), [way[dash], way[dash + 1]], 1.3, 5);
    for (const side of sides) mould.tube(clay("#b8402f"), [[37 - 7, -13 - side * 7, 5.4], [37 + 7, -13 + side * 7, 5.4]], 2, 6);
};
export const instantPhoto = (mould: Mould): void => {
    mould.slab(paper("#dfd2b2"), [oblong(-70, -58, 70, 58, 5)], 0, 2.6, 1);
    formed(mould, "paper", 3, 7, (across, down) => [(across - 0.5) * 120, -48 + down * 80, 3], (_, down) => blend(colourOf("#4f94c4"), colourOf("#bcdcd6"), down), false);
    mould.slab(clay("#6f9f4a"), [[[-60, 32], [-60, 16], [-20, 8], [24, 14], [60, 8], [60, 32]]], 2.8, 2, 0.6);
    mould.tube(clay("#7a5232"), [[0, 24, 5], [0, -4, 5]], (share) => 8 - 2 * share, 9);
    for (const [x, y, reach, tone] of [[-22, -20, 17, "#5f9145"], [20, -22, 18, "#6ea04e"], [0, -34, 16, "#7cb05a"]] as const) mould.blob(clay(tone), x, y, 5, reach, reach * 0.8, 5, 0.14, reach, 2, 20);
    mould.box(clay("#b57a42"), 0, -10, 6, 36, 22, 5, 1.4);
    mould.slab(clay("#a8432f"), [[[-24, -20], [0, -34], [24, -20]]], 7, 5, 1);
    mould.box(clay("#3d2a1c"), 2, -7, 10, 9, 14, 1.6, 0.6);
    for (const [x, tone] of [[-34, "#c4553a"], [-24, "#3f7fc0"], [34, "#e0a63c"]] as const) { mould.ball(clay(tone), x, 22, 6, 4, 6, 3); mould.ball(clay("#e0a778"), x, 14, 6.4, 3.6, 3.8, 3); }
};
export const pushPin = (mould: Mould, x: number, y: number, z: number, tone: string): void => {
    mould.lathe(gloss(tone), x, y, z, eased([[0, 0], [7, 0], [4, 4], [4, 9], [8, 12], [7, 15], [0, 16]], [0, 1, 1, 1, 1, 2, 0]), 22);
};

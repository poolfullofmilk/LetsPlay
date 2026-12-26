import { clamp, mix } from "../Geometry.ts";
import { clay, gloss } from "./Clay.ts";
import { of } from "./GolfCourse.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Ridge, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { archway, facade, ink, luck, whole } from "./Props.ts";
import type { Build } from "./Toys.ts";

export const cloth = (colour: string): Skin => ({ kind: "cloth", colour });
export const shine = (colour: string, glow = 0.42): Skin => ({ kind: "glow", colour, glow });
export const white = gloss("#e4e1eb");
export const grey = gloss("#a5a2ba");
export const red = gloss("#d4423f");
export const orange = gloss("#ea8637");
const navy = gloss("#2c3a70");
export const steel: Skin = { kind: "metal", colour: "#aeb4c6" };
export const foil: Skin = { kind: "metal", colour: "#e9b44a" };
export const lit = shine("#ffd98a");
export const lime = gloss("#78c14f");
const suit: Skin = clay("#e6e2ea");
export const tones = ["#ea8637", "#3b98c6", "#dd5570", "#ecb93f", "#8468cc"] as const;
export const rocky = ["#a79dbf", "#988eb3", "#b5acca", "#8d85a9"] as const;
export const gems = ["#5fdcec", "#da8af0", "#ffc257", "#74e8ac"] as const;
export const looped = (reach: number, z: number, deep = reach, steps = 24): Vec[] => Array.from({ length: steps + 1 }, (_, step): Vec => [Math.cos((step / steps) * whole) * reach, Math.sin((step / steps) * whole) * deep, z]);
export const starry = (reach: number, inner = 0.46): Flat[] => Array.from({ length: 10 }, (_, point): Flat => {
    const [turn, far] = [(point / 10) * whole - Math.PI / 2, point % 2 ? reach * inner : reach];
    return [Math.cos(turn) * far, Math.sin(turn) * far];
});
export const porthole = (mould: Mould, reach: number, pane: Skin, rim = steel): void => {
    mould.post(pane, 0, 0, -3, reach, 4.2, 0.5);
    mould.lathe(rim, 0, 0, -3, eased([[reach - 1, 0], [reach * 1.24 + 1, 0], [reach * 1.24 + 1, 5], [reach + 0.4, 6.4], [reach - 1, 5]], [0, 0.4, 1.6, 1, 0]), 26);
};
type Four = readonly [Vec, Vec, Vec, Vec];
const poses: Record<"wave" | "plant" | "putt" | "hop" | "steer" | "look", { arms: Four; legs?: Four; sunk?: number }> = {
    wave: { arms: [[-13.6, 1, 28], [-14, 4, 19.6], [15, 2, 42], [18, 3, 53]] },
    plant: { arms: [[-11, 8, 33], [1, 15, 37], [13, 8, 29], [5, 16, 27]] },
    putt: { arms: [[-10, 9, 28], [-1.6, 15, 21], [10.6, 8, 28], [2.4, 15.6, 18.6]] },
    hop: { arms: [[-14.6, 1, 40], [-23, 3, 46], [14.6, 1, 40], [23, 3, 46]], legs: [[-7, 5, 12], [-9.4, -2, 5], [7.4, 6, 13], [10.4, 2, 6.4]] },
    steer: { arms: [[-11, 8, 23], [-6, 16, 22], [11, 8, 23], [6, 16, 22]], legs: [[-6, 10, 9.4], [-6.6, 14, 2], [6, 10, 9.4], [6.6, 14, 2]], sunk: 9 },
    look: { arms: [[-13, 7, 34], [-7, 14, 41], [13.4, 2, 28], [13, 5, 19.6]] },
};
export const astronaut = (pose: keyof typeof poses, tone: string): Mould =>
    model(`moonAstronaut ${pose} ${tone}`, (mould) => {
        const { arms, legs = [[-5.4, 0.8, 11], [-5.8, 0, 3.4], [5.4, 0.8, 11], [5.8, 0, 3.4]], sunk = 0 } = poses[pose];
        const hip = 19 - sunk;
        for (const side of [0, 1] as const) {
            const way = side ? 1 : -1;
            const [knee, foot, elbow, hand] = [legs[side ? 2 : 0], legs[side ? 3 : 1], arms[side ? 2 : 0], arms[side ? 3 : 1]];
            mould.tube(suit, [[way * 5, 0, hip + 2], knee, foot], 5.4, 11);
            mould.ball(grey, foot[0], foot[1] + 1.8, foot[2] - 0.2, 5.9, 8, 4);
            mould.tube(suit, [[way * 8.4, -0.6, hip + 17], elbow, hand], (share) => 4.9 - share * 0.5, 10);
            mould.ball(gloss(tone), mix(elbow[0], hand[0], 0.66), mix(elbow[1], hand[1], 0.66), mix(elbow[2], hand[2], 0.66), 5, 5, 4);
            mould.ball(grey, ...hand, 4.7);
        }
        mould.ball(suit, 0, 0, hip + 10, 11, 9.2, 12);
        mould.box(grey, 0, -10, hip + 1, 18, 9, 22, 3);
        mould.box(gloss(tone), 0, -14.4, hip + 7, 13, 1.8, 5, 0.8);
        mould.box(grey, 0, 8.6, hip + 7.4, 10.4, 3.4, 7, 1.3);
        for (const [x, colour] of [[-2.8, "#dd5570"], [0.2, "#ecb93f"], [3, "#5fdcec"]] as const) mould.ball(gloss(colour), x, 10.5, hip + 11.6, 1.2);
        mould.within(placed(moved(0, 0.4, hip + 28), spun(0.24, 0)), () => {
            mould.ball(white, 0, 0, 0, 12.8, 12.2, 12);
            mould.ball(foil, 0, 3.9, 0.4, 9.8, 9.6, 8);
            mould.tube(gloss(tone), looped(9.1, 0, 7.4).map(([x, z]): Vec => [x, 8.1, z + 0.5]), 1.3, 7);
            mould.ball(gloss("#fff6df"), -3.6, 12.4, 3.4, 2.5, 1.2, 1.5);
            for (const side of [-1, 1]) mould.ball(gloss(tone), side * 12.4, 0, 0, 2.4, 4, 4);
            mould.tube(steel, [[12, -2, 3], [14, -3, 13]], 0.7, 5);
            mould.ball(red, 14, -3, 14, 1.9);
        });
    });
export const headed = (mould: Mould, z: number, isShut = false): void => {
    mould.blob(lime, 0, 0, z, 14.6, 12.6, 12.6, 0.04, 3, 1.2, 28);
    for (const side of [-1, 1]) {
        if (isShut) mould.tube(gloss("#3c7a2c"), curve([side * 2.4, 12.4, z + 3], [side * 5.8, 13.6, z + 0.6], [side * 9, 10.4, z + 3], 6), 1, 6);
        else {
            mould.ball(gloss("#f4f1e6"), side * 5.7, 9, z + 3.4, 5.1, 4, 5.6);
            mould.ball(ink, side * 5.1, 12, z + 3.2, 2.7, 1.7, 3.2);
            mould.ball(gloss("#ffffff"), side * 5.1 - 1, 13.4, z + 4.8, 1.1, 0.7, 1.2);
        }
        mould.tube(lime, curve([side * 5, -1, z + 10], [side * 6, 0, z + 17], [side * 10.6, 0, z + 20.4], 6), 1.3, 7);
        mould.ball(shine("#ffd76a", 0.3), side * 11, 0, z + 21, 3);
        mould.ball(gloss("#ee9a86"), side * 10.2, 8, z - 2.4, 2.6, 1.6, 1.8);
    }
    mould.tube(gloss("#33651f"), curve([-4.6, 11.4, z - 4.4], [0, 14.6, z - 8], [4.6, 11.4, z - 4.4], 8), 0.9, 6);
};
export const alien = (variant: number): Mould =>
    model(`moonAlien${variant % 4}`, (mould) => {
        const pose = variant % 4;
        mould.ball(lime, 0, 0, 10, 9.4, 8.2, 10.4);
        mould.ball(gloss("#b5e08a"), 0, 2.6, 9.4, 6.4, 6.6, 7.6);
        for (const side of [-1, 1]) {
            mould.ball(lime, side * 5.4, pose === 2 ? 11 : 3, 2.6, 4.4, 6.4, 2.8);
            const hands: Vec = pose === 0 ? (side > 0 ? [17, 3, 34] : [-15, 5, 9]) : pose === 1 ? [side * 11, 6, 45] : pose === 2 ? [side * 8, 11, 12] : [side * 19, 2, 27];
            mould.tube(lime, curve([side * 7.4, 0, 15], [side * 15, 2, 14 + (hands[2] - 14) * 0.3], hands, 6), 2.7, 8);
            mould.ball(lime, ...hands, 3.7);
        }
        headed(mould, 27, pose === 2);
    });
const socks = [["#d4423f", "#f1ebe2"], ["#3b7fc6", "#ecb93f"], ["#4f9a68", "#f1ebe2"], ["#8468cc", "#f0a7bd"], ["#ea8637", "#2c3a70"], ["#f0a7bd", "#dd5570"]] as const;
export const socked = (mould: Mould, variant: number): void => {
    const [main, other] = of(socks, variant);
    const way = curve([0, 0, 0], [0.6, 0, -19], [12, 0, -17], 9);
    for (let part = 0; part < 9; part++) mould.tube(cloth(part === 0 || part === 8 || (variant % 2 ? part === 5 : part % 2 === 0) ? other : main), [way[part], way[part + 1]], part ? 4.2 : 4.2 * 1.16, 11);
};
const rocketAt = (up: number): number => {
    const share = clamp((up - 42) / 284, 0, 1);
    return share < 0.36 ? 55 - 22 * ((0.36 - share) / 0.36) ** 2 : 55 * (1 - ((share - 0.36) / 0.64) ** 2.1) ** 0.9;
};
const turned = (mould: Mould, skin: Skin, from: number, to: number, grown = 0): void => {
    const steps = Math.max(2, Math.round((to - from) / 8));
    const ridges = Array.from({ length: steps + 1 }, (_, step): Ridge => {
        const up = mix(from, to, step / steps);
        const slope = (rocketAt(Math.min(326, up + 2)) - rocketAt(up - 2)) / 4;
        return [rocketAt(up) + (rocketAt(up) > 1 ? grown : 0), up, 1 / Math.hypot(1, slope), -slope / Math.hypot(1, slope)];
    });
    mould.lathe(skin, 0, 0, 0, grown ? [[rocketAt(from) - 1, from, 0, -1], [rocketAt(from) + grown, from, 0, -1], ...ridges, [rocketAt(to) + grown, to, 0, 1], [Math.max(0, rocketAt(to) - 1), to, 0, 1]] : ridges, 60);
};
const onHull = (mould: Mould, turn: number, up: number, shape: () => void): void => mould.within(placed(spun(turn), moved(0, rocketAt(up) - 1, up), spun(Math.atan((rocketAt(up - 2) - rocketAt(up + 2)) / 4), 0), spun(-Math.PI / 2, 0)), shape);
export const rocket = (): Mould =>
    model("moonRocket", (mould) => {
        mould.lathe(steel, 0, 0, 0, eased([[0, 14], [26, 8], [30, 8], [21, 28], [26, 46]], [0, 1, 2, 12, 0], 4), 40);
        turned(mould, white, 42, 226);
        turned(mould, red, 226, 326, 0.4);
        turned(mould, red, 42, 56, 1.4);
        turned(mould, red, 138, 148, 1);
        turned(mould, foil, 222, 229, 1.8);
        for (let rivet = 0; rivet < 22; rivet++) mould.ball(steel, Math.cos((rivet / 22) * whole) * (rocketAt(212) + 0.4), Math.sin((rivet / 22) * whole) * (rocketAt(212) + 0.4), 212, 1.7);
        mould.tube(foil, [[0, 0, 318], [0, 0, 344]], 2.2, 9);
        mould.ball(foil, 0, 0, 346, 4.8);
        for (const turn of [0.42, Math.PI - 0.42, -Math.PI / 2]) mould.within(placed(spun(turn), spun(Math.PI / 2, 0)), () => {
            mould.slab(red, [[[30, 96], [48, 84], [66, 58], [80, 22], [84, 3], [70, 3], [62, 24], [48, 40], [30, 46]]], -4.4, 8.8, 3);
            mould.within(placed(moved(77, 3, 0), spun(-Math.PI / 2, 0)), () => mould.lathe(white, 0, 0, -3, eased([[0, 0], [13, 0], [11, 5], [0, 6]], [0, 1, 2, 0]), 24));
        });
        facade(mould, 0, 50, 60, () => {
            mould.slab(orange, [archway(38, 58), archway(26, 48).map(([x, y]): Flat => [x, y - 4])], -14, 24, 2.4);
            mould.slab(shine("#ffcf7c", 0.34), [archway(28, 50).map(([x, y]): Flat => [x, y - 2])], -14, 18.4, 0.3);
            mould.box(gloss("#b4632e"), -6, -13, 4.4, 9, 18, 1.4, 0.8);
            mould.box(red, 6, -34, 4.4, 8, 8, 1.4, 0.8);
        });
        mould.within(placed(moved(17, 59, 63), spun(0.8)), () => facade(mould, 14, 0, 0, () => {
            mould.slab(orange, [archway(26, 48)], -1.8, 3.6, 1.4);
            mould.within(moved(0, -31, 1.8), () => porthole(mould, 5, gloss("#7fc3de")));
        }));
        for (const side of [-9, 9]) mould.tube(steel, [[side, 60, 64], [side, 92, 0]], 1.9, 8);
        for (let rung = 1; rung < 7; rung++) mould.tube(steel, [[-9, 92 - rung * 4.8, rung * 9.6 - 1], [9, 92 - rung * 4.8, rung * 9.6 - 1]], 1.6, 7);
        onHull(mould, 0, 180, () => {
            porthole(mould, 16, shine("#ffe2a0", 0.3), foil);
            const ginger = gloss("#e08a3c");
            mould.ball(ginger, 0, 4, 2.6, 9.6, 8, 4);
            for (const side of [-1, 1]) {
                mould.tube(ginger, [[side * 5.4, -1, 2.4], [side * 7.6, -7.6, 2.6]], (share) => 3.4 - share * 2.6, 8);
                mould.ball(ink, side * 3.8, 2.6, 6.4, 1.5, 1.9, 0.8);
                mould.tube(ink, [[side * 5, 6, 6.2], [side * 11, 5, 5.4]], 0.4, 4);
            }
            mould.ball(gloss("#f6ead8"), 0, 6.8, 5.8, 3.4, 2.4, 1.5);
            mould.ball(gloss("#d9606c"), 0, 5.4, 7.2, 1.2, 0.9, 0.7);
        });
        for (const turn of [-1.02, 1.02]) onHull(mould, turn, 166, () => porthole(mould, 9, gloss("#6fb6d8"), foil));
    });
export const landing = (): Mould =>
    model("moonPad", (mould) => {
        mould.lathe(clay("#8c86a8"), 0, 0, -4, eased([[0, 7], [88, 7], [94, 5], [97, 0]], [0, 2, 2, 0]).toReversed(), 72);
        mould.lathe(clay("#ddd8e4"), 0, 0, 2.6, eased([[68, 0], [68, 1.6], [61, 1.6], [61, 0]], 0.5), 64);
        for (let mark = 0; mark < 16; mark++) mould.within(placed(spun(((mark + 0.5) / 16) * whole), moved(79, 0, 2.8)), () => mould.box(mark % 2 ? orange : white, 0, 0, 0, 10, 16, 1.5, 0.6));
        for (let lamp = 0; lamp < 8; lamp++) {
            const [x, y] = [Math.cos(((lamp + 0.5) / 8) * whole) * 91, Math.sin(((lamp + 0.5) / 8) * whole) * 91];
            mould.lathe(grey, x, y, 0, eased([[0, 0], [5, 0], [4.4, 5], [0, 5.4]], 1), 14);
            mould.ball(lit, x, y, 7, 3.8);
        }
    });
export const den = (): Mould =>
    model("moonDen", (mould) => {
        mould.lathe(clay("#3f3560"), 0, 0, 0, eased([[28, -14], [0, -14]], 0), 40);
        mould.lathe(clay("#75689a"), 0, 0, 0, eased([[32, 12], [28.6, 8], [27, -15]], 2), 40);
        mould.lathe(clay("#b9add0"), 0, 0, 0, eased([[60, -1], [47, 4], [38, 13], [32, 12.4], [30, 10]], [0, 8, 5, 2, 0], 4), 48);
        for (let stone = 0; stone < 9; stone++) mould.blob({ kind: "stone", colour: of(rocky, stone) }, Math.cos(stone * 2.4) * (42 + 10 * luck(stone, 1)), Math.sin(stone * 2.4) * (40 + 8 * luck(stone, 2)), 6, 3 + 4 * luck(stone, 3), 3 + 3 * luck(stone, 4), 3 + 2 * luck(stone, 5), 0.4, stone, 1.4, 11);
    });
export const hut = (): Mould =>
    model("moonDishHut", (mould) => {
        mould.lathe(white, 0, 0, -2, eased([[0, 0], [28, 0], [28, 22], [20, 30], [0, 32]], [0, 1, 7, 8, 0], 4), 44);
        mould.lathe(orange, 0, 0, 13, eased([[27, 0], [29, 0], [29, 5], [27, 5]], 0.6), 44);
        facade(mould, 0, 27, -1, () => {
            mould.slab(steel, [archway(19, 23)], -4, 6, 1.4);
            mould.slab(lit, [archway(13, 18)], -2, 5, 0.6);
        });
        for (const turn of [-0.95, 0.95]) mould.within(placed(spun(turn), moved(0, 27.4, 9), spun(-Math.PI / 2, 0)), () => porthole(mould, 3.6, gloss("#6fb6d8")));
        mould.post(steel, 0, 0, 28, 6, 13, 1.4, 4.4);
    });
const panel = (mould: Mould, wide: number, deep: number, columns: number, rows: number): void => {
    mould.box(white, 0, 0, -1.2, wide + 3.4, deep + 3.4, 2.8, 1);
    for (let place = 0; place < columns * rows; place++) mould.box(gloss(place % 3 ? "#34559f" : "#3d63b4"), ((place % columns) + 0.5 - columns / 2) * (wide / columns), (Math.floor(place / columns) + 0.5 - rows / 2) * (deep / rows), 0.8, wide / columns - 1.5, deep / rows - 1.5, 1.6, 0.5);
};
export const satellite: Build = (toys) =>
    toys.facing(0, 0, 0, () => {
        const { loose } = toys;
        loose.within(spun(-0.24), () => {
            for (const side of [-1, 1]) {
                loose.tube(steel, [[side * 9, 0, 6], [side * 22, 0, 6]], 1.5, 7);
                loose.within(moved(side * 41, 0, 6), () => panel(loose, 38, 21, 4, 2));
            }
            loose.box(foil, 0, 0, -4, 23, 27, 20, 2.4);
            loose.box(white, 0, -8, -5, 25, 6, 22, 1.6);
            loose.within(placed(moved(0, 12, 12), spun(-0.7, 0)), () => {
                loose.lathe(white, 0, 0, 0, eased([[0, 0], [8, 2], [12, 6.6], [10.6, 7], [0, 2.4]], [0, 3, 0.6, 2, 0]), 26);
                loose.ball(red, 0, 0, 10, 2.4);
            });
            loose.tube(steel, [[4, -12, 8], [9, -24, 8]], 0.9, 5);
            loose.ball(red, 9, -25, 8, 2.2);
        });
    });
export const rover = (): Mould =>
    model("moonRover", (mould) => {
        for (const x of [-34, 34]) for (const y of [-25, 25]) {
            mould.within(placed(moved(x, y, 13), spun(Math.PI / 2, 0)), () => {
                mould.lathe(clay("#565069"), 0, 0, -5.4, eased([[0, 0], [13, 0], [14.6, 3], [14.6, 8], [13, 10.8], [0, 10.8]], [0, 2, 2, 2, 2, 0]), 30);
                for (const side of [-6.2, 6.2]) mould.lathe(orange, 0, 0, side - 0.8, eased([[0, 0], [6.4, 0], [5, 1.6], [0, 1.6]], 0.5), 20);
            });
            for (let grip = 0; grip < 12; grip++) mould.within(placed(moved(x, y, 13), spun((grip / 12) * whole, 1), moved(14.2, 0, 0)), () => mould.box(clay("#78718c"), 0, 0, -1.2, 2.4, 10, 2.4, 0.6));
            mould.sheet(orange, 9, 4, (across, down): Vec => { const turn = mix(0.5, Math.PI - 0.5, across); return [x + Math.cos(turn) * 19, y + (down - 0.5) * 15, 13 + Math.sin(turn) * 18]; });
        }
        mould.box(white, 0, 0, 15, 92, 32, 7, 3);
        mould.box(foil, -31, 0, 21, 25, 30, 14, 2);
        for (const y of [-8.6, 8.6]) {
            mould.box(orange, -9, y, 21, 15, 13, 4, 1.8);
            mould.within(placed(moved(-16, y, 23), spun(-0.24, 1)), () => mould.box(orange, 0, 0, 0, 4, 13, 18, 1.8));
        }
        mould.box(navy, 18, 0, 21, 8, 26, 11, 2);
        mould.box(shine("#7be8ee", 0.3), 13.6, 6, 26, 1.4, 9, 5, 0.6);
        mould.tube(steel, [[36, -10, 20], [36, -10, 44]], 1.6, 8);
        mould.within(placed(moved(36, -10, 46), spun(0.5, 1)), () => {
            mould.lathe(white, 0, 0, 0, eased([[0, 0], [9, 2], [14, 7], [12.6, 7.6], [0, 2.6]], [0, 3, 0.6, 2, 0]), 28);
            mould.ball(red, 0, 0, 10, 2.4);
        });
        for (const y of [-11, 11]) mould.ball(shine("#fff0b4", 0.5), 46, y, 19, 3, 4, 3);
        mould.tube(steel, [[-38, 12, 34], [-40, 13, 66]], 0.9, 6);
        mould.sheet(red, 7, 4, (across, down): Vec => [-40 - across * 17, 13 + 2 * Math.sin(across * 6), 66 - down * 11]);
    });
export const flagged = (side: number): Mould =>
    model(`moonFlag${side}`, (mould) => {
        mould.tube(steel, [[0, 0, -4], [0, 0, 78]], 1.6, 9);
        mould.ball(foil, 0, 0, 80, 3.2);
        mould.tube(steel, [[0, 0, 75], [side * 44, 0, 75]], 1.1, 7);
        const wave = (across: number): number => 2.6 * Math.sin(across * 9);
        mould.sheet(cloth("#3b7fc6"), 22, 7, (across, down): Vec => [side * (1.6 + across * 41), wave(across), 74 - down * 28]);
        mould.sheet(cloth("#f1ebe2"), 22, 4, (across, down): Vec => [side * (1.6 + across * 41), wave(across) + 0.7, 52.6 - down * 6]);
        mould.within(placed(moved(side * 21, 1.6 + wave(0.47), 62), spun(-Math.PI / 2, 0)), () => mould.slab(gloss("#ffd25e"), [starry(8.4)], -1, 2.4, 0.8));
    });
export const cheese = (): Mould =>
    model("moonCheese", (mould) => {
        const wedge: Flat[] = [[-30, -20], [-22, -23], [32, -4], [35, 0], [32, 4], [-22, 23], [-30, 20]];
        mould.slab(clay("#efbf45"), [wedge], 0, 27, 3);
        mould.slab(clay("#d99a32"), [wedge.map(([x, y]): Flat => [x * 1.025, y * 1.03])], 24, 4.6, 2);
        for (const [x, y, z, reach] of [[-10, 18.6, 12, 6.4], [6, 13.4, 8, 4.4], [15, 10.4, 17, 3.4], [-22, 21, 19, 3.6]] as const) mould.within(placed(moved(x, y, z), spun(-0.33)), () => mould.ball(clay("#c4862a"), 0, 0, 0, reach, 2, reach * 0.94));
        for (const [x, y, reach] of [[-14, -5, 6.4], [4, 1, 4.6], [-20, 10, 3.6], [15, -1, 3]] as const) mould.ball(clay("#b97c26"), x, y, 28.4, reach, reach * 0.9, 0.9);
    });
export const saucer = (): Mould =>
    model("moonSaucer", (mould) => {
        for (let leg = 0; leg < 3; leg++) {
            const turn = leg * 2.09 + 0.52;
            mould.tube(steel, [[Math.cos(turn) * 24, Math.sin(turn) * 24, 20], [Math.cos(turn) * 38, Math.sin(turn) * 38, 3]], 2.2, 8);
            mould.lathe(steel, Math.cos(turn) * 38, Math.sin(turn) * 38, 0, eased([[0, 0], [8, 0], [6, 4], [0, 4.4]], 1), 16);
        }
        mould.lathe({ kind: "metal", colour: "#a6a3cf" }, 0, 0, 16, eased([[0, 0], [22, 0], [48, 11], [53, 15], [48, 19], [26, 26], [0, 27]], [0, 4, 6, 3, 6, 6, 0], 5), 64);
        for (let lamp = 0; lamp < 12; lamp++) mould.ball(shine(of(gems, lamp), 0.4), Math.cos((lamp / 12) * whole) * 46, Math.sin((lamp / 12) * whole) * 46, 35.6, 4, 4, 2.6);
        mould.lathe(navy, 0, 0, 41, eased([[23, 0], [24, 3], [20, 3.4], [18, 0]], 0.8), 40);
        mould.lathe(gloss("#39406f"), 0, 0, 42, eased([[20, 0.6], [0, 0.6]], 0), 32);
        mould.within(placed(moved(0, -17, 45), spun(1.1, 0)), () => {
            mould.lathe({ kind: "glass", colour: "#a6e2ea" }, 0, 17, 0, eased([[23, 0], [21, 12], [12, 19], [0, 21]], [0, 8, 8, 0], 5), 40);
            mould.tube(steel, looped(23, 0).map(([x, y, z]): Vec => [x, y + 17, z]), 1.5, 7);
        });
        mould.within(placed(moved(1, 1, 38), sized(0.95)), () => headed(mould, 20));
        for (const side of [-1, 1]) mould.tube(lime, curve([side * 9, 0, 44], [side * 17, 6, 44], [side * 20, 14, 47], 6), 2.6, 8);
    });
export const meter = (): Mould =>
    model("moonMeter", (mould) => {
        mould.post(steel, 0, 0, 0, 2.6, 36, 0.8);
        mould.lathe(steel, 0, 0, -1, eased([[0, 0], [8, 0], [6, 3], [0, 3.4]], 0.8), 18);
        mould.box(red, 0, 0, 33, 15, 10, 20, 4.6);
        facade(mould, 0, 5, 46, () => porthole(mould, 4.4, white));
        mould.box(ink, 0, 5.4, 36, 1.4, 1, 4, 0.4);
    });
export const solar = (variant: number): Mould =>
    model(`moonSolar${variant % 3}`, (mould) => {
        if (variant % 3 === 0) {
            mould.post(steel, 0, 0, -2, 3.4, 32, 1, 2.6);
            for (let leg = 0; leg < 3; leg++) mould.tube(steel, [[0, 0, 10], [Math.cos(leg * 2.1 + 0.4) * 17, Math.sin(leg * 2.1 + 0.4) * 17, 0]], 1.5, 7);
            mould.within(placed(moved(0, 0, 33), spun(-0.5, 0), spun(-0.08)), () => {
                mould.tube(steel, [[-44, 0, -2], [44, 0, -2]], 1.9, 8);
                for (const side of [-1, 1]) mould.within(moved(side * 26, 0, 0), () => panel(mould, 42, 36, 4, 3));
                mould.ball(orange, 0, 0, 0, 5);
            });
        } else if (variant % 3 === 1) {
            for (const [x, y, size] of [[-32, -7, 0.94], [2, 0, 1], [36, 8, 0.92]] as const) mould.within(placed(moved(x, y, 0), sized(size), spun(0.12)), () => {
                for (const side of [-10, 10]) mould.tube(steel, [[side, -14, -2], [side, -12, 21], [side, 14, 3]], 1.5, 7);
                mould.within(placed(moved(0, 0, 13), spun(-0.6, 0)), () => panel(mould, 27, 34, 2, 3));
            });
            mould.box(orange, -52, 14, 0, 15, 13, 13, 2.6);
            mould.ball(shine("#74e8ac", 0.4), -52, 21, 8, 2);
            mould.tube(ink, curve([-45, 14, 3], [-36, 26, -1], [-26, 8, 2], 9), 1.2, 6);
        } else {
            mould.tube(gloss("#4f9a68"), curve([0, 0, -2], [-5, 0, 18], [0, 3, 34], 8), 2.8, 9);
            for (const side of [-1, 1]) mould.within(placed(moved(side * 10, 2, 12), spun(side * 0.3)), () => mould.ball(gloss("#5fae74"), side * 4, 0, 0, 11, 5, 2));
            mould.within(placed(moved(0, 4, 37), spun(-0.72, 0)), () => {
                for (let leaf = 0; leaf < 9; leaf++) mould.within(placed(spun((leaf / 9) * whole), moved(21, 0, 0), spun(-0.16, 1)), () => {
                    mould.slab(white, [[[-10, -4], [4, -8], [12, -6], [14, 0], [12, 6], [4, 8], [-10, 4]]], -1.4, 2.6, 1);
                    mould.slab(gloss(leaf % 2 ? "#34559f" : "#3f67ba"), [[[-8, -2.8], [4, -6], [10.6, -4.4], [12, 0], [10.6, 4.4], [4, 6], [-8, 2.8]]], 0, 2.2, 0.6);
                });
                mould.lathe(foil, 0, 0, -2, eased([[0, 0], [12, 0], [11, 5], [0, 7]], [0, 1, 3, 0]), 30);
            });
        }
    });
const rounded = (reach: number): Flat[] => [[reach, 4], ...Array.from({ length: 17 }, (_, step): Flat => [Math.cos((step / 16) * Math.PI) * reach, -Math.sin((step / 16) * Math.PI) * reach]), [-reach, 4]];
export const habitat = (variant: number): Mould =>
    model(`moonHabitat${variant % 3}`, (mould) => {
        const kind = variant % 3;
        if (kind === 0) {
            facade(mould, 0, 30, 0, () => {
                mould.slab(white, [rounded(30)], -62, 62, 3);
                for (const deep of [-60, -34, -8]) mould.slab(orange, [rounded(31.6)], deep, 6, 1.6);
                mould.slab(gloss("#cfcbdc"), [rounded(24)], -4, 5.4, 1);
                mould.slab(steel, [archway(20, 23)], 0, 3.4, 1);
                mould.slab(gloss("#3b98c6"), [archway(15, 20)], 0, 4.4, 1);
                mould.within(moved(0, -12, 4.4), () => porthole(mould, 3.2, lit));
                for (const x of [-16.4, 16.4]) mould.within(moved(x, -9, 3), () => porthole(mould, 3.6, lit));
            });
            for (const [y, side] of [[14, 1], [-10, 1]] as const) mould.within(placed(moved(side * 24, y, 19), spun(0.92, 1)), () => porthole(mould, 5, lit));
            mould.tube(steel, [[-10, -20, 26], [-10, -20, 52]], 1.1, 6);
            mould.ball(shine("#ff7a62", 0.4), -10, -20, 53, 2.8);
        } else if (kind === 1) {
            mould.lathe(white, 0, -4, -2, eased([[0, 0], [33, 0], [33, 8], [27, 25], [14, 34], [0, 36]], [0, 1, 6, 12, 10, 0], 5), 48);
            for (let rib = 0; rib < 8; rib++) mould.tube(gloss("#c5c1d4"), curve([Math.cos(rib * 0.785 + 0.39) * 34, Math.sin(rib * 0.785 + 0.39) * 34 - 4, 0], [Math.cos(rib * 0.785 + 0.39) * 32, Math.sin(rib * 0.785 + 0.39) * 32 - 4, 30], [0, -4, 35], 9), 1.6, 7);
            mould.lathe(orange, 0, -4, 33, eased([[0, 0], [9, 0], [8, 4], [0, 5]], 1), 24);
            for (const turn of [-1.18, 1.18]) mould.within(placed(moved(0, -4, 0), spun(turn), moved(0, 31, 13), spun(0.3, 0), spun(-Math.PI / 2, 0)), () => porthole(mould, 5.4, lit));
            facade(mould, 0, 42, 0, () => {
                mould.slab(white, [rounded(17)], -24, 24, 2.4);
                mould.slab(orange, [rounded(18.4)], -5, 6, 1.4);
                mould.slab(gloss("#3b98c6"), [archway(17, 18)], 0, 2.4, 1);
                mould.within(moved(0, -10, 2.4), () => porthole(mould, 3, lit));
            });
        } else {
            for (let leg = 0; leg < 4; leg++) mould.tube(steel, [[Math.cos(leg * 1.57 + 0.78) * 19, Math.sin(leg * 1.57 + 0.78) * 19, 18], [Math.cos(leg * 1.57 + 0.78) * 27, Math.sin(leg * 1.57 + 0.78) * 27, 0]], 2.2, 8);
            mould.lathe(white, 0, 0, 12, eased([[0, 0], [23, 0], [24, 4], [24, 38], [17, 46], [0, 49]], [0, 2, 2, 5, 7, 0], 4), 44);
            for (const up of [18, 44]) mould.lathe(gloss("#3b98c6"), 0, 0, up, eased([[23, 0], [25.4, 0], [25.4, 4.6], [23, 4.6]], 0.8), 44);
            for (const turn of [-0.95, 0, 0.95]) mould.within(placed(spun(turn), moved(0, 23.4, 34), spun(-Math.PI / 2, 0)), () => porthole(mould, 5.2, turn ? lit : gloss("#6fb6d8")));
            for (const side of [-6, 6]) mould.tube(steel, [[side, 25, 21], [side, 37, 0]], 1.3, 7);
            for (let rung = 1; rung < 4; rung++) mould.tube(steel, [[-6, 37 - rung * 3, rung * 5.4], [6, 37 - rung * 3, rung * 5.4]], 1.1, 6);
            mould.within(placed(moved(6, -4, 60), spun(0.7, 1)), () => mould.lathe(white, 0, 0, 0, eased([[0, 0], [8, 2], [12, 6.4], [10.6, 7], [0, 2.4]], [0, 3, 0.6, 2, 0]), 26));
        }
    });
export const antenna = (variant: number): Mould =>
    model(`moonAntenna${variant % 3}`, (mould) => {
        const kind = variant % 3;
        if (kind === 0) {
            for (let leg = 0; leg < 3; leg++) mould.tube(steel, [[0, 0, 30], [Math.cos(leg * 2.09 + 0.5) * 20, Math.sin(leg * 2.09 + 0.5) * 20, -1]], 1.9, 8);
            mould.within(placed(moved(0, 0, 34), spun(0.5), spun(-0.76, 0)), () => {
                mould.lathe(white, 0, 0, 0, eased([[0, -2], [15, 1], [27, 9], [28, 11], [26, 11.4], [14, 4.4], [0, 2.6]], [0, 6, 1, 0.8, 1, 6, 0], 4), 40);
                for (let strut = 0; strut < 3; strut++) mould.tube(steel, [[Math.cos(strut * 2.1) * 20, Math.sin(strut * 2.1) * 20, 8], [0, 0, 24]], 0.8, 5);
                mould.ball(orange, 0, 0, 25, 3.6);
            });
        } else if (kind === 1) {
            const at = (corner: number, up: number): Vec => [Math.cos(corner * 2.094 + 0.5) * (12 - up * 0.1), Math.sin(corner * 2.094 + 0.5) * (12 - up * 0.1), up];
            for (let corner = 0; corner < 3; corner++) {
                mould.tube(red, [at(corner, -1), at(corner, 92)], 1.6, 7);
                for (let floor = 0; floor < 5; floor++) mould.tube(floor % 2 ? white : red, [at(corner, floor * 18 + 4), at(corner + 1, floor * 18 + 20)], 1.1, 6);
                mould.tube(steel, [at(corner, 70), [Math.cos(corner * 2.094 + 0.5) * 40, Math.sin(corner * 2.094 + 0.5) * 32, 0]], 0.5, 4);
            }
            for (const [up, long] of [[64, 24], [76, 18], [86, 12]] as const) mould.tube(steel, [[-long, 0, up], [long, 0, up]], 1, 6);
            mould.ball(shine("#ff7a62", 0.5), 0, 0, 95, 4);
        } else {
            mould.post(white, 0, 0, -2, 2.4, 62, 0.8);
            mould.within(moved(0, 0, 58), () => {
                for (let arm = 0; arm < 3; arm++) {
                    const turn = arm * 2.09 + 0.3;
                    mould.tube(steel, [[0, 0, 0], [Math.cos(turn) * 15, Math.sin(turn) * 15, 0]], 0.9, 6);
                    mould.ball(red, Math.cos(turn) * 16, Math.sin(turn) * 16, 0, 4.4, 4.4, 4);
                }
            });
            mould.tube(steel, [[0, 0, 44], [34, 0, 44]], 1.2, 6);
            for (let ring = 0; ring < 5; ring++) mould.within(placed(moved(5 + ring * 7, 0, 43), spun(Math.PI / 2, 1)), () => mould.lathe(cloth(ring % 2 ? "#f1ebe2" : "#ea8637"), 0, 0, 0, eased([[7.4 - ring * 0.8, 0], [6.6 - ring * 0.8, 7.4]], 0), 18));
            mould.box(white, 0, 5, 18, 15, 6, 18, 2);
            mould.tube(red, [[0, 8.4, 21], [0, 8.4, 30]], 1.3, 6);
            mould.ball(red, 0, 8.4, 21, 2.4);
        }
    });
const crated = (mould: Mould, x: number, y: number, z: number, size: number, turn: number, tone: string): void =>
    mould.within(placed(moved(x, y, z), spun(turn), sized(size)), () => {
        mould.box(gloss(tone), 0, 0, 0, 26, 22, 20, 3);
        for (const side of [-8, 8]) mould.box(grey, side, 0, -0.4, 3.4, 23, 20.9, 1.2);
        mould.within(moved(0, 0, 20.2), () => mould.slab(gloss("#f6ead8"), [starry(4.6)], -0.6, 1.4, 0.4));
        mould.within(placed(moved(0, 11.2, 10), spun(-Math.PI / 2, 0)), () => mould.slab(gloss("#f6ead8"), [starry(4.6)], -0.6, 1.4, 0.4));
    });
const bottled = (mould: Mould, x: number, y: number, tone: Skin): void => {
    mould.lathe(tone, x, y, 0, eased([[0, 0], [7, 0], [7.4, 3], [7.4, 25], [3, 32], [0, 32.4]], [0, 1, 1, 6, 3, 0], 4), 22);
    mould.lathe(white, x, y, 15, eased([[7, 0], [8, 0], [8, 4], [7, 4]], 0.4), 22);
    mould.box(steel, x, y, 31, 4, 4, 5, 1.2);
    mould.ball(red, x, y, 37, 2.8, 2.8, 1.8);
};
export const supplies = (variant: number): Mould =>
    model(`moonSupplies${variant % 3}`, (mould) => {
        if (variant % 3 === 0) {
            crated(mould, -13, -4, 0, 1.12, 0.12, "#ea8637");
            crated(mould, 17, 2, 0, 1, -0.2, "#3b98c6");
            crated(mould, -8, -5, 22, 0.9, -0.36, "#ecb93f");
            bottled(mould, 38, 8, gloss("#4f9a68"));
        } else if (variant % 3 === 1) {
            for (const [x, y, tone] of [[-15, -3, "#3b98c6"], [1, -6, "#d4423f"], [16, -2, "#3b98c6"]] as const) bottled(mould, x, y, gloss(tone));
            mould.box(grey, 0, 2.6, 7, 48, 3, 4, 1);
            crated(mould, -34, 10, 0, 0.72, 0.4, "#ea8637");
        } else {
            mould.lathe(gloss("#ecb93f"), 0, 0, 0, eased([[0, 0], [16, 0], [16, 32], [0, 32.4]], [0, 1.6, 2, 0]), 34);
            for (const up of [6, 15, 24]) mould.lathe(gloss("#c98f2b"), 0, 0, up, eased([[15.4, 0], [17, 0.6], [17, 2.4], [15.4, 3]], 0.6), 34);
            mould.lathe(shine("#5fe6dc", 0.12), 0, 0, 31, eased([[14, 0], [13, 2.4], [0, 3]], [0, 1, 0]), 30);
            mould.tube(shine("#5fe6dc", 0.12), curve([8, 12, 33], [9, 18, 31], [9, 17.4, 12], 8), (share) => 4 - share * 0.6, 9);
            mould.blob(shine("#5fe6dc", 0.12), 14, 22, 0, 14, 9, 3.4, 0.2, 4, 1.4, 24);
            crated(mould, -31, 5, 0, 0.9, 0.3, "#8468cc");
        }
    });
export const robot = (variant: number): Mould =>
    model(`moonRobot${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const body = gloss(["#ecb93f", "#3b98c6", "#a5a2ba"][kind]);
        const faced = (z: number, y: number): void => {
            for (const side of [-1, 1]) {
                mould.within(placed(moved(side * 5, y, z), spun(-Math.PI / 2, 0)), () => mould.lathe(steel, 0, 0, -1, eased([[0, 0], [5, 0], [4.4, 3], [0, 3]], 0.8), 18));
                mould.ball(shine("#8df0f4", 0.4), side * 5, y + 1.8, z, 3.4, 1.4, 3.4);
                mould.ball(ink, side * 5 + 0.6, y + 3, z, 1.3, 0.8, 1.6);
            }
        };
        if (kind === 2) {
            mould.box(body, 0, -4, 9, 17, 27, 14, 5);
            for (const [x, y] of [[-6, 6], [6, 6], [-6, -13], [6, -13]] as const) { mould.tube(steel, [[x, y, 11], [x * 1.1, y + 2, 3]], 2.2, 8); mould.ball(orange, x * 1.1, y + 3, 2.4, 3.4, 4.4, 2.6); }
            mould.box(body, 0, 10, 20, 21, 15, 15, 5);
            faced(29, 17.4);
            mould.box(ink, 0, 18.6, 21.6, 5, 3, 3, 1.2);
            for (const side of [-1, 1]) mould.within(placed(moved(side * 10.4, 8, 32), spun(side * 0.3, 1)), () => mould.box(orange, 0, 0, -8, 3, 7, 11, 1.4));
            mould.tube(steel, curve([0, -17, 20], [0, -24, 26], [2, -22, 36], 8), 1, 6);
            mould.ball(shine("#ff7a62", 0.4), 2, -22, 37, 2.8);
            for (const side of [-1, 1]) for (const lump of [-2, 2]) mould.ball(white, 24 + side * 6, 14 + lump, 3, 3, 3, 2.6);
            mould.tube(white, [[18, 14, 3], [30, 14, 3]], 2.2, 8);
            return;
        }
        for (const side of [-1, 1]) {
            mould.within(placed(moved(side * 12, 0, 7), spun(Math.PI / 2, 0), spun(Math.PI / 2, 1)), () => mould.slab(clay("#565069"), [Array.from({ length: 24 }, (_, step): Flat => { const turn = (step / 24) * whole; return [Math.sin(turn) * 7, Math.cos(turn) * 7 + Math.sign(Math.cos(turn)) * 8]; })], -3.6, 7.2, 1.6));
            for (const y of [-8, 0, 8]) mould.within(placed(moved(side * 15.6, y, 7), spun(Math.PI / 2, 1)), () => mould.lathe(steel, 0, 0, -1, eased([[0, 0], [3.4, 0], [3, 2], [0, 2]], 0.5), 12));
        }
        mould.box(body, 0, 0, 10, 24, 21, 21, 5);
        mould.box(white, 0, 10.4, 15, 14, 2, 9, 1.4);
        for (const [x, tone] of [[-3.6, "#dd5570"], [0, "#ecb93f"], [3.6, "#74e8ac"]] as const) mould.ball(shine(tone, 0.2), x, 11.8, 20, 1.4);
        mould.post(steel, 0, 0, 30, 3.4, 5, 0.6);
        mould.box(body, 0, 0, 34, 23, 17, 15, 5);
        faced(42, 8.4);
        mould.tube(steel, [[0, 0, 48], [0, 0, 57]], 0.9, 6);
        mould.ball(shine("#ff7a62", 0.4), 0, 0, 58, 2.8);
        if (kind) {
            for (const side of [-1, 1]) mould.tube(steel, curve([side * 12, 2, 25], [side * 20, 6, 22], [side * 11, 17, 17], 7), 2.2, 8);
            mould.lathe(orange, 0, 25, 9, eased([[0, 0], [12, 0], [15, 11], [13.4, 11], [11, 2], [0, 2]], [0, 1.4, 0.6, 0.6, 1, 0]), 28);
            for (let ball = 0; ball < 9; ball++) mould.ball(gloss("#f3efe6"), Math.cos(ball * 2.4) * (ball ? 8 : 0), 25 + Math.sin(ball * 2.4) * (ball ? 8 : 0), ball ? 18 : 22, 4.4);
        } else {
            mould.tube(steel, curve([-12, 2, 25], [-20, 5, 20], [-19, 14, 27], 7), 2.2, 8);
            mould.tube(steel, curve([12, 2, 25], [20, 8, 20], [8, 17, 20], 7), 2.2, 8);
            mould.tube({ kind: "wood", colour: "#a8743f" }, [[-20, 13, 40], [20, 21, 4]], 1.4, 7);
            mould.within(placed(moved(21, 21, 0), spun(0.9, 1)), () => mould.lathe({ kind: "cloth", colour: "#d9b45e" }, 0, 0, -9, eased([[0, 0], [9, 0], [4, 12], [0, 13]], [0, 0.6, 2, 0]), 16));
        }
    });
export const lander = (): Mould =>
    model("moonLander", (mould) => {
        for (let leg = 0; leg < 4; leg++) {
            const [cos, sin] = [Math.cos(leg * 1.571 + 0.785), Math.sin(leg * 1.571 + 0.785)];
            mould.tube(foil, [[cos * 18, sin * 18, 24], [cos * 38, sin * 38, 3]], 2.4, 8);
            mould.tube(steel, [[cos * 20, sin * 20, 12], [cos * 34, sin * 34, 8]], 1.3, 6);
            mould.lathe(foil, cos * 39, sin * 39, -1, eased([[0, 0], [9.6, 0], [8, 3.4], [0, 4]], 1), 20);
        }
        mould.lathe(foil, 0, 0, 12, eased([[0, 0], [21, 0], [27, 5], [27, 13], [21, 17], [0, 17]], [0, 2, 2, 2, 2, 0]), 8);
        mould.lathe(steel, 0, 0, 3, eased([[12, 0], [8, 10]], 0), 24);
        mould.blob(white, 0, -1, 40, 20, 17, 15, 0.05, 3, 1, 26);
        mould.box(grey, 0, -17, 31, 23, 13, 19, 4);
        for (const side of [-1, 1]) mould.within(placed(moved(side * 8, 12.4, 43), spun(side * -0.44), spun(-Math.PI / 2 + 0.3, 0)), () => mould.slab(gloss("#6fb6d8"), [[[-4, 3.6], [4, 3.6], [4, -4.4], [-4, -4.4]]], -1, 3, 1));
        facade(mould, 0, 15, 28, () => mould.slab(orange, [archway(11, 11)], -1, 3, 1));
        for (const side of [-5, 5]) mould.tube(steel, [[side, 26, 24], [side, 37, 0]], 1.2, 6);
        for (let rung = 1; rung < 5; rung++) mould.tube(steel, [[-5, 37 - rung * 2.4, rung * 5], [5, 37 - rung * 2.4, rung * 5]], 1, 6);
        mould.tube(steel, [[13, -8, 50], [17, -9, 62]], 1, 6);
        mould.within(placed(moved(17, -9, 63), spun(0.6, 1)), () => mould.lathe(white, 0, 0, 0, eased([[0, 0], [6, 1.6], [9, 5], [8, 5.4], [0, 2]], [0, 2, 0.6, 1, 0]), 22));
    });
export const telescope = (): Mould =>
    model("moonTelescope", (mould) => {
        for (let leg = 0; leg < 3; leg++) mould.tube({ kind: "wood", colour: "#a8743f" }, [[0, 0, 34], [Math.cos(leg * 2.09 + 0.5) * 21, Math.sin(leg * 2.09 + 0.5) * 21, -1]], 2.2, 8);
        mould.ball(foil, 0, 0, 36, 5.4);
        mould.within(placed(moved(0, 0, 41), spun(0.2), spun(-0.42, 1)), () => mould.within(spun(Math.PI / 2, 1), () => {
            mould.lathe(white, 0, 0, -26, eased([[0, 0], [7.4, 0], [7.4, 42], [0, 42]], 0.8), 26);
            mould.lathe(red, 0, 0, 14, eased([[0, 0], [11, 0], [11, 19], [9.4, 19], [9.4, 14], [0, 14]], 0.8), 28);
            mould.lathe(foil, 0, 0, -36, eased([[0, 0], [5.4, 0], [4, 4], [4, 11], [0, 11]], 0.8), 18);
            mould.lathe(gloss("#8fd0ea"), 0, 0, 28, eased([[9.4, 0], [0, 2]], 0), 24);
        }));
    });
export const jar = (variant: number): Mould =>
    model(`moonJar${variant % 3}`, (mould) => {
        const kind = variant % 3;
        mould.lathe(of([orange, gloss("#3b98c6"), white], kind), 0, 0, -1, eased([[0, 0], [23, 0], [24, 3], [22, 8], [0, 8]], [0, 1, 2, 1, 0]), 38);
        mould.lathe({ kind: "sand", colour: "#7a5a44" }, 0, 0, 5, eased([[19, 2], [0, 4]], 0), 28);
        const stem = gloss("#5a9a4c");
        if (kind === 0) {
            mould.tube(stem, curve([0, 0, 8], [-3, 0, 22], [1, 2, 36], 8), 1.6, 7);
            for (const side of [-1, 1]) mould.ball(stem, side * 6, 1, 20, 6.4, 3, 1.6);
            mould.within(placed(moved(1, 4, 38), spun(-0.8, 0)), () => {
                for (let petal = 0; petal < 10; petal++) mould.within(placed(spun((petal / 10) * whole), moved(8.4, 0, 0)), () => mould.ball(gloss("#f6c445"), 0, 0, 0, 5, 2.8, 1.3));
                mould.ball({ kind: "felt", colour: "#7b4a2b" }, 0, 0, 0.6, 5.6, 5.6, 2.6);
            });
        } else if (kind === 1) {
            mould.lathe(stem, 0, 0, 8, eased([[0, 0], [7, 0], [8, 12], [5, 24], [0, 27]], [0, 1, 6, 5, 0], 4), 18);
            for (const side of [-1, 1]) mould.tube(stem, [[side * 5, 0, 18], [side * 11.6, 0, 19], [side * 12, 0, 27]], 3, 9);
            for (let bud = 0; bud < 5; bud++) mould.ball(gloss("#ee7fa0"), Math.cos(bud * 1.26) * 3, Math.sin(bud * 1.26) * 3, 35, 2.8, 2.8, 2);
        } else {
            mould.tube({ kind: "wood", colour: "#8a5f3f" }, [[0, 0, 7], [1, 0, 22]], 2, 8);
            for (const [x, y, z, reach] of [[0, 0, 31, 9.6], [-6, 3, 25, 6.4], [7, 2, 26, 6]] as const) mould.blob({ kind: "foliage", colour: "#74b552" }, x, y, z, reach, reach, reach * 0.9, 0.4, z, 2, 16);
            for (const [x, y, z] of [[-4, 8, 29], [6, 8, 28], [2, 9, 34]] as const) mould.ball(red, x, y, z, 2);
        }
        for (let rib = 0; rib < 6; rib++) {
            const turn = rib * 1.047 + 0.52;
            mould.tube(gloss("#e9f4f8"), Array.from({ length: 9 }, (_, step): Vec => { const up = (step / 8) * (Math.PI / 2); return [Math.cos(turn) * Math.cos(up) ** 0.6 * 20, Math.sin(turn) * Math.cos(up) ** 0.6 * 20, 7 + Math.sin(up) * 41]; }), 0.7, 5);
        }
        mould.tube(gloss("#ffffff"), Array.from({ length: 8 }, (_, step): Vec => { const up = 0.3 + step * 0.11; return [Math.cos(2.5) * Math.cos(up) ** 0.6 * 20.6, Math.sin(2.5) * Math.cos(up) ** 0.6 * 20.6, 7 + Math.sin(up) * 41]; }), (share) => 0.4 + 2 * Math.sin(share * Math.PI), 7);
        mould.ball(foil, 0, 0, 50, 3.4);
    });
export const signpost = (variant: number): Mould =>
    model(`moonSigns${variant % 2}`, (mould) => {
        mould.post(steel, 0, 0, -2, 2.6, 66, 0.8);
        mould.blob({ kind: "stone", colour: rocky[1] }, 0, 1, 1, 12, 9, 6, 0.4, 3, 1.4, 16);
        for (const [place, [up, side, tone]] of ([[60, 1, "#3b98c6"], [46, -1, "#ea8637"], [32, 1, "#8468cc"]] as const).slice(variant % 2).entries()) {
            facade(mould, 0, 3, up, () => mould.slab(gloss(tone), [([[-10, -6.4], [27, -6.4], [36, 0], [27, 6.4], [-10, 6.4]] as Flat[]).map(([x, y]): Flat => [x * side, y])], -1.6, 3.6, 1.2), place % 2 ? 0.12 : -0.1);
            const [x, y] = [side * 15, 6];
            if (place === 0) {
                mould.ball(gloss("#4f9fd8"), x, y, up, 4.4, 2.4, 4.4);
                mould.ball(gloss("#7cc05c"), x - 1, y + 1.4, up + 1, 2.4, 1.6, 2);
            } else if (place === 1) {
                mould.ball(gloss("#f3cf6a"), x, y, up, 3.8, 2.4, 3.8);
                mould.tube(gloss("#f3efe6"), looped(6.6, 0, 2).map(([atX, z]): Vec => [x + atX, y + 2, up + z + atX * 0.2]), 0.7, 5);
            } else facade(mould, x, y - 1, up, () => mould.slab(gloss("#ffe08a"), [starry(5)], 0, 2, 0.6));
        }
        mould.ball(lit, 0, 0, 67, 4);
    });
export const pit = (variant: number): Mould =>
    model(`moonPit${variant % 4}`, (mould) => {
        const kind = variant % 4;
        mould.lathe(clay("#74689a"), 0, 0, 0, eased([[29, 8], [21, 2.4], [0, 1.4]], [0, 8, 0], 4), 36);
        mould.lathe(clay("#b9add0"), 0, 0, 0, eased([[50, -1], [40, 2.6], [33, 9.6], [28, 8]], [0, 7, 4, 0], 4), 40);
        if (kind === 0) mould.within(placed(moved(-6, 2, 5), spun(0.3), spun(Math.PI / 2, 0), sized(1.5)), () => socked(mould, 0));
        else if (kind === 1) for (const [x, y] of [[-7, 2], [7, -3], [4, 9]] as const) mould.ball(gloss("#f3efe6"), x, y, 6, 6.4);
        else if (kind === 2) {
            mould.within(placed(moved(0, 0, 8), spun(-0.5, 0), spun(0.24)), () => {
                mould.slab(shine("#ffd45c", 0.24), [starry(21, 0.54)], -4, 9, 4);
                for (const side of [-1, 1]) mould.ball(ink, side * 4, -1, 5.6, 1.7, 2.4, 1);
                mould.tube(ink, curve([-4, 4, 5.4], [0, 8, 5.6], [4, 4, 5.4], 6), 0.7, 5);
            });
        } else {
            mould.ball(cloth("#f1ebe2"), 0, -9, 4, 14, 8, 4);
            mould.within(placed(moved(0, -4, 9), sized(0.74), spun(0.95, 0)), () => headed(mould, 0, true));
            mould.blob(cloth("#ee8f78"), 0, 13, 4, 17, 13, 6, 0.12, 5, 1.2, 22);
        }
    });
export const swimmer = (variant: number): Mould =>
    model(`moonSwimmer${variant % 2}`, (mould) => {
        for (let part = 0; part < 8; part++) mould.tube(part % 2 ? (variant % 2 ? gloss("#f0b32f") : red) : white, Array.from({ length: 5 }, (_, step): Vec => [Math.cos(((part + step / 4) / 8) * whole) * 15, Math.sin(((part + step / 4) / 8) * whole) * 15, 5]), 6, 12);
        mould.within(moved(0, 0, -6), () => headed(mould, 21));
        for (const side of [-1, 1]) mould.tube(lime, curve([side * 7, 3, 9], [side * 15, 9, 12], [side * 13, 15, 10], 5), 2.6, 7);
    });
export const earth = (): Mould =>
    model("moonEarth", (mould) => {
        mould.ball(gloss("#3f8fd6"), 0, 0, 0, 50);
        const patch = (skin: Skin, east: number, north: number, wide: number, high: number, thick: number, seed: number) => mould.within(placed(spun(east), spun(-north, 1), moved(49, 0, 0)), () => mould.blob(skin, 0, 0, 0, thick, wide, high, 0.6, seed, 1.5, 22));
        const land = (east: number, north: number, wide: number, high: number, seed: number, tone = "#6cb455") => patch({ kind: "clay", colour: tone }, east, north, wide, high, 3, seed);
        land(1.1, 0.8, 16, 15, 2);
        land(1.36, 0.36, 13, 17, 5);
        land(1.7, 0.02, 11, 18, 7, "#b9c063");
        land(2.3, 0.75, 21, 13, 9);
        land(2.5, 0.2, 12, 16, 12, "#cdb667");
        land(0.5, 0.5, 13, 12, 14);
        land(3.1, 0.6, 15, 14, 17);
        patch({ kind: "cotton", colour: "#f3f7fb" }, 1.5, 1.42, 17, 17, 3, 4);
        for (const [east, north, wide, seed] of [[1.9, 0.52, 17, 1], [0.9, 0.2, 15, 3], [1.4, 0.98, 13, 6], [2.4, 0.46, 12, 8], [1.5, -0.14, 14, 11]] as const) patch({ kind: "cotton", colour: "#f1f5fa" }, east, north, wide, 3.6, 4.6, seed);
    });
export const burrow = (variant: number): Mould =>
    model(`moonBurrow${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const [reach, high] = [[29, 27], [24, 31], [27, 22]][kind];
        mould.lathe({ kind: "clay", colour: of(["#a797c8", "#93a4cf", "#c39ac0"], kind) }, 0, 0, -3, eased([[0, high + 3], [reach * 0.7, high], [reach, high * 0.4], [reach, 0]], [0, reach * 0.4, reach * 0.4, 0], 6).toReversed(), 44);
        for (let spot = 0; spot < 7; spot++) mould.within(placed(spun(spot * 2.4), spun(-0.7 - 0.5 * luck(spot, kind), 1), moved(reach * 0.93, 0, 0)), () => mould.ball(clay("#e1d8ea"), 0, 0, 0, 1.4, 2.6 + 2 * luck(spot, 9), 2.6 + 2 * luck(spot, 9)));
        facade(mould, 0, reach - 1, -1, () => {
            mould.slab(gloss("#e6dff0"), [archway(21, 22)], -12, 16, 2);
            mould.slab(of([orange, gloss("#4f9a68"), gloss("#3b98c6")], kind), [archway(15, 18)], -2, 7.4, 1);
            mould.within(moved(0, -11, 5), () => porthole(mould, 2.6, lit));
        });
        mould.within(placed(spun(kind === 1 ? 0.95 : -0.95), moved(0, reach * 0.93, high * 0.44), spun(0.36, 0), spun(-Math.PI / 2, 0)), () => porthole(mould, 4.2, lit));
        mould.tube(lime, curve([reach * 0.3, -4, high * 0.86], [reach * 0.34, -4, high + 9], [reach * 0.62, -4, high + 13], 6), 1.4, 7);
        mould.ball(shine("#ffd76a", 0.4), reach * 0.66, -4, high + 13.4, 3);
    });

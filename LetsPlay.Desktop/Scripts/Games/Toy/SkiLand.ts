import type { Diorama } from "./Diorama.ts";
import type { Look } from "./Folk.ts";
import { crowd, handOf, person } from "./Folk.ts";
import { both, bone, clay, egg, eyes, sculpt, sides } from "./Clay.ts";
import { chalet, conifer } from "./FrostPeakModels.ts";
import { bentSpruce } from "./LapLand.ts";
import { model, pine, roofed, walled } from "./Models.ts";
import type { Flat, Mould, Vec } from "./Mould.ts";
import { eased, moved, placed, spun } from "./Mould.ts";
import { fenced, of } from "./Outdoors.ts";
import { brass, skin, whole } from "./Props.ts";
import type { Build } from "./Toys.ts";
import { cabin } from "./WinterLand.ts";

const powder = skin("cotton", "#b6c8e4");
export const fresh = skin("cotton", "#e6edf7");
export const onSnow = (toys: Diorama, wide: number, deep: number, up: number): void => {
    toys.rises.length = 0;
    toys.mound(powder, wide * -0.04, 0, wide * 0.92, deep, up, 0.16);
};
export const heap = (mould: Mould, x: number, y: number, z: number, wide: number, tall: number, seed: number): void => mould.blob(fresh, x, y, z, wide, wide * 0.7, tall, 0.24, seed, 1.7, 20);

export const needles = ["#2f5f58", "#3b7063", "#2a5450", "#467a69", "#33665a"];
export const plant = (toys: Diorama, x: number, y: number, tall: number, look: number): void => {
    const z = toys.heightAt(x, y);
    const [tint, turn, own] = [of(needles, look), look * 2.4, Math.floor(look / 3) % 3];
    if (look % 3 === 0) toys.put(pine(look % 5, true), x, y, { z: z + tall * 0.03, size: tall / 84, turn, tint });
    else if (look % 3 === 1) toys.put(conifer(look % 2), x, y, { z: z + tall * 0.02, size: tall / [100, 80][look % 2], turn, tint });
    else toys.put(bentSpruce([3, 6, 1][own]), x, y, { z: z + tall * 0.05, size: tall / [72, 98, 80][own], tint: "#e6edf7", other: tint });
};

export const onionChurch = (): Mould => model("ski church", (mould) => {
    const wall = skin("clay", "#e9d8b4");
    mould.within(moved(-20, 0), () => {
        walled(mould, 58, 34, 26, 20, wall);
        roofed(mould, 58, 34, 26, 20, skin("painted", "#a5483b"), 5);
    });
    mould.box(wall, 22, 6, 0, 22, 22, 74, 1.4);
    mould.box(skin("clay", "#f5e9cf"), 22, 6, 72, 26, 26, 4, 1.2);
    mould.lathe(skin("enamel", "#4d8a76"), 22, 6, 76, eased([[0, 0], [11, 0], [9, 5], [15, 13], [13, 22], [5, 30], [2, 40], [0, 46]], [0, 1, 3, 5, 5, 4, 2, 0]), 24);
    mould.ball(brass, 22, 6, 123, 2.6);
    for (const z of [30, 54]) mould.box(skin("enamel", "#56657d"), 22, 17.4, z, 6, 1.6, 11, 0.7);
    mould.blob(skin("cotton", "#eaf0f8"), -20, 3, 44, 34, 12, 5, 0.2, 3, 1.6, 22);
});

export const malga: Build = (toys) => {
    onSnow(toys, 340, 170, 18);
    for (const [x, y, tall, look] of [[-250, -80, 330, 2], [-176, -110, 400, 1], [214, -100, 390, 0], [280, -60, 270, 4]]) plant(toys, x, y, tall, look);
    toys.put(cabin(false), 0, 0, { size: 1.5, turn: 0.1 });
    fenced(toys, "rails", [[-300, 74], [-200, 92], [-96, 98]], { size: 1.5 });
    toys.put(person({ build: 2, head: "flat", hat: "#5a4d40", beard: "full", hair: "#c5beb4", shirt: "#a8553f", arms: "wave", trousers: "#4d5668" }), 128, 104, { size: 2.2, turn: 0.2 });
};
export const sunTerrace: Build = (toys) => {
    onSnow(toys, 320, 150, 14);
    for (const [x, y, tall, look] of [[-262, -70, 300, 5], [246, -90, 360, 3], [186, -120, 330, 4]]) plant(toys, x, y, tall, look);
    toys.put(chalet(5), 0, -20, { size: 3.7, tint: "#b98253", other: "#7d4a3c" });
    for (const [at, x] of [-150, -20, 128].entries()) {
        toys.loose.tube(skin("wood", "#b98a5c"), [[x, 78, 10], [x, 78, 122]], 3, 8);
        toys.loose.lathe(skin("cloth", ["#d8a548", "#c9604e", "#5f93a8"][at]), x, 78, 112, eased([[70, 0], [70, 5], [3, 30], [0, 30]], [0, 2, 1, 0]), 8);
    }
    crowd(toys, [[-196, 88, 12], [-108, 92, 12], [-58, 92, 12], [22, 90, 12], [88, 92, 12], [170, 90, 12]], { seed: 6, size: 2.2, legs: ["sit"], arms: ["lap", "wave", "lap"], heads: ["beanie", "bob", "peaked", "long"], shirts: jackets });
    for (const x of [-152, -18, 130]) toys.loose.box(skin("wood", "#c69a66"), x, 96, 0, 190, 22, 34, 3);
};

const jackets = ["#c4574b", "#d9a640", "#4a86a6", "#5d8f62", "#8a6a9c", "#d98350", "#e2d3b4"];
const ringer: Look = { build: 2, arms: "cheer", head: "beanie", hat: "#b5473f", beard: "full", hair: "#77492d", shirt: "#3f7a8c", trousers: "#4d5668" };
export const skiFans = (variant: number): Build => (toys) => {
    toys.rises.length = 0;
    crowd(toys, [[-78, 6, 0], [-34, -8, 0], [variant ? 10 : 34, 8, 0], [82, -4, 0]], { seed: variant * 3 + 2, size: 2.3, fine: true, arms: ["cheer", "wave", "clap", "cheer"], heads: ["beanie", "bob", "beanie", "peaked", "pigtails"], shirts: jackets, hats: jackets.toReversed(), trousers: ["#3f5270", "#5a4a46", "#44505c"] });
    if (variant) {
        const [x, tone] = [variant * 26 - 40, of(["#e2d3b4", "#d9a640", "#5d8f62"], variant)];
        toys.loose.tube(skin("wood", "#c69a66"), [[x, 14, 60], [x + 5, 14, 184]], 2.2, 7);
        toys.loose.sheet(skin("cloth", tone), 12, 7, (across, down) => [x + 6 + across * 62, 16 + 6 * Math.sin(across * 6 + variant), 182 - down * 40 - across * 9]);
        toys.loose.sheet(skin("cloth", "#c4574b"), 12, 3, (across, down) => [x + 6 + across * 62, 17 + 6 * Math.sin(across * 6 + variant), 168 - down * 12 - across * 9]);
        return;
    }
    toys.put(person(ringer), -4, 22, { size: 2.5 });
    const [handX, handY, handZ] = handOf(ringer, 1).map((part) => part * 2.5);
    toys.loose.tube(skin("cloth", "#a03f36"), [[handX - 14, handY + 24, handZ + 4], [handX - 4, handY + 24, handZ + 9], [handX + 6, handY + 24, handZ + 4]], 3.4, 8);
    toys.loose.lathe(brass, handX - 4, handY + 24, handZ - 34, eased([[0, 0], [17, 0], [15, 8], [11, 26], [6, 34], [0, 34]], [0, 1, 4, 4, 2, 0]), 22);
};
export const snowPads: Build = (toys) => {
    toys.rises.length = 0;
    for (let pad = 0; pad < 4; pad++) {
        toys.loose.box(skin("cloth", pad % 2 ? "#e4dccb" : "#3f74a8"), pad * 100 - 150, 0, 0, 97, 22, 46, 9);
        heap(toys.loose, pad * 100 - 140, 0, 46, 38, 6, pad);
    }
    for (const x of [-206, 206]) heap(toys.loose, x, 4, 0, 26, 12, x);
};

const helmets = ["#d9a640", "#c4574b", "#5d8f62", "#4a86a6", "#d98350", "#8a6a9c"];
export const skiSchool: Build = (toys) => {
    toys.rises.length = 0;
    const line: Vec[] = [[-262, 18, 44], [-160, 34, 40], [-80, 24, 40], [0, 36, 40], [82, 22, 40], [160, 34, 40], [240, 22, 40]];
    for (const [at, [x, y]] of line.entries()) {
        const size = at ? 2.3 : 2.7;
        for (const side of sides) toys.loose.tube(skin("enamel", of(helmets, at + 2)), [[x - 30, y + side * 7 - 3, 2], [x + 24, y + side * 7 - 3, 2], [x + 36, y + side * 7 - 3, 9]], 3.4, 8);
        toys.put(person({ build: at ? 0 : 1, legs: at ? "walk" : "stand", arms: at ? (at % 3 ? "reach" : "wave") : "wave", head: at ? "hard" : "beanie", hat: of(helmets, at), shirt: at ? of(jackets, at * 2 + 1) : "#b5412f", trousers: of(["#3f5270", "#7a4a5e", "#3f6a5c"], at), glasses: at % 2 === 1 }), x, y, { size, turn: -1.1, z: 3 });
    }
    toys.loose.tube(skin("cloth", "#e0a23a"), line.map(([x, y, z], at): Vec => [x - 6, y + 12, z - (at % 2 ? 8 : 0)]), 2.6, 8);
};

export const snowGroomer = (): Mould => model("ski groomer", (mould) => {
    const [red, cream, rubber, glass] = [skin("enamel", "#b5412f"), skin("painted", "#e6d8bd"), skin("clay", "#3c3a42"), skin("enamel", "#8db4cf")];
    const loop = (reach: number, half: number): Flat[] => [...Array.from({ length: 11 }, (_, step): Flat => [half + Math.cos(Math.PI / 2 - (step / 10) * Math.PI) * reach, -Math.sin(Math.PI / 2 - (step / 10) * Math.PI) * reach]), ...Array.from({ length: 11 }, (_, step): Flat => [-half - Math.cos(Math.PI / 2 - (step / 10) * Math.PI) * reach, Math.sin(Math.PI / 2 - (step / 10) * Math.PI) * reach])];
    for (const side of sides) mould.within(placed(moved(0, side * 29, 15), spun(-Math.PI / 2, 0)), () => {
        mould.slab(rubber, [loop(15, 40)], -12, 24, 3);
        for (let cleat = 0; cleat < 30; cleat++) {
            const [x, y] = [cleat < 15 ? cleat * 5.8 - 40 : 40 - (cleat - 15) * 5.8, cleat < 15 ? -15.6 : 15.6];
            mould.box(skin("metal", "#a7adb5"), x, y, -12.4, 1.8, 2.4, 25, 0.6);
        }
        for (const x of [-40, -13, 14, 40]) mould.lathe(skin("metal", "#c3c8cf"), x, 0, side > 0 ? 11 : -14, eased([[0, 0], [9, 0], [9, 3], [0, 3]], 0.8), 18);
    });
    mould.box(red, -2, 0, 17, 98, 38, 22, 5);
    mould.box(cream, -28, 0, 38, 40, 44, 14, 4);
    mould.box(red, 18, 0, 37, 46, 46, 9, 3);
    mould.box(glass, 18, 0, 45, 44, 44, 27, 7);
    for (const [x, y] of [[-3, -21], [-3, 21], [39, -21], [39, 21]]) mould.box(red, x, y, 45, 3.4, 3.4, 26, 1);
    mould.box(red, 18, 0, 71, 50, 50, 6, 3);
    heap(mould, 12, 0, 77, 22, 5, 3);
    for (const y of [-18, -6, 6, 18]) {
        mould.box(skin("metal", "#6f757e"), 41, y, 74, 6, 9, 8, 2);
        mould.ball({ kind: "glow", colour: "#fff0b8", glow: 0.9 }, 44, y, 78, 2.4, 4, 3.6);
    }
    for (const y of [-14, 14]) mould.ball({ kind: "glow", colour: "#ffe9a8", glow: 0.85 }, 47, y, 30, 2.6, 5, 4.6);
    mould.lathe({ kind: "glow", colour: "#ff9a2e", glow: 0.6 }, -2, 14, 77, eased([[0, 0], [4, 0], [4, 5], [0, 8]], 1), 12);
    mould.within(moved(66, 0, 4), () => mould.sheet(skin("painted", "#e0a63a"), 12, 9, (across, down) => [12 * Math.sin(down * Math.PI) * -1 + 10 * Math.abs(across - 0.5), (across - 0.5) * 112, 34 - down * 36]));
    for (const side of sides) mould.tube(skin("metal", "#7d8289"), [[40, side * 16, 20], [62, side * 18, 14]], 3, 8);
    mould.box(rubber, -62, 0, 4, 18, 76, 14, 4);
});

export const saintBernard = (): Mould => model("ski bernard", (mould) => {
    const [white, rust, dark] = ["#e9dfce", "#a5643a", "#3d3030"].map(clay);
    sculpt(mould, white, 1.5, [
        egg(0, -6, 19, 15, 17, 18, 5), egg(0, 3, 30, 12.6, 11, 15, 5), bone([0, 2, 40], [0, 8, 52], 9.4, 9, 5), egg(0, 9, 60, 12.6, 11.4, 11, 4), egg(0, 19, 55, 8.4, 8.6, 6.4, 3), bone([0, -20, 8], [18, -24, 4], 5, 3.6, 3),
        ...both((side) => [egg(side * 5, 20.6, 52, 4.8, 5.6, 6.4, 2), bone([side * 8, 8, 28], [side * 8.6, 11, 4], 5, 4.4, 3), egg(side * 8.8, 15, 3.8, 5.6, 7, 3.8, 2), egg(side * 14, -4, 10, 8.4, 12, 10.4, 4), egg(side * 15.4, 10, 4, 5.6, 8, 4, 2)]),
    ], [{ skin: rust, lumps: [egg(-10, 7, 64, 8, 12, 11, 0), egg(10, 7, 64, 8, 12, 11, 0), egg(-13, -8, 25, 10, 13, 13, 0), egg(12, -12, 16, 11, 9, 10, 0)] }]);
    for (const side of sides) mould.within(placed(moved(side * 12, 8, 66), spun(side * -0.22, 1)), () => mould.ball(clay("#6b3f2a"), side * 1.4, 0, -8, 3.4, 5.4, 9.4));
    mould.ball(dark, 0, 27.4, 57.6, 3.6, 2.6, 2.8);
    eyes(mould, [0, 9, 60], [12.6, 11.4, 11], 0.42, 0.14, 1.8, Math.PI / 2);
    mould.tube(skin("clay", "#b5473f"), Array.from({ length: 25 }, (_, step): Vec => [Math.cos((step / 24) * whole) * 11.4, 5.4 + Math.sin((step / 24) * whole) * 10.6, 45 - Math.sin((step / 24) * whole) * 3]), 2.1, 8);
    mould.within(placed(moved(-9.4, 18.4, 35.4), spun(Math.PI / 2, 1)), () => {
        mould.lathe(skin("wood", "#b07a45"), 0, 0, 0, eased([[0, 0], [5.6, 0], [7.4, 9.4], [5.6, 18.8], [0, 18.8]], [0, 0.8, 5, 0.8, 0]), 20);
        for (const at of [3, 15]) mould.lathe(brass, 0, 0, at, eased([[0, 0], [7.2, 0], [7.2, 1.8], [0, 1.8]], 0.4), 20);
    });
});

const aimer: Look = { build: 1, legs: "sit", arms: "carry", head: "peaked", hat: "#4d5668", shirt: "#6f8f6a", trousers: "#5a4a46", glasses: true };
export const skiPhotographer: Build = (toys) => {
    onSnow(toys, 96, 44, 8);
    toys.loose.box(skin("metal", "#7d8289"), -20, -6, 4, 50, 34, 30, 3);
    toys.put(person(aimer), -20, 0, { size: 2.3, z: 34, turn: -0.6 });
    toys.loose.within(placed(moved(6, 26, 82), spun(-0.6), spun(Math.PI / 2 + 0.12, 1)), () => {
        toys.loose.box(skin("clay", "#33333b"), 0, 0, -22, 20, 18, 20, 3);
        toys.loose.lathe(skin("enamel", "#e6e2d8"), 0, 0, -2, eased([[0, 0], [7, 0], [7, 26], [11, 34], [11, 52], [0, 52]], [0, 1, 3, 3, 1, 0]), 22);
        toys.loose.lathe(skin("clay", "#33333b"), 0, 0, 42, eased([[0, 0], [12, 0], [12, 12], [0, 12]], 1), 22);
    });
    toys.loose.tube(skin("metal", "#565b64"), [[30, 38, 74], [32, 40, 4]], 2.4, 7);
};

export const liftTower: Build = ({ loose }) => {
    const steel = skin("painted", "#7f8ca3");
    loose.box(skin("stone", "#9aa0ab"), 0, 0, -8, 56, 46, 22, 4);
    heap(loose, 0, 12, 8, 46, 10, 3);
    loose.tube(steel, [[0, 0, 0], [0, 0, 470]], (share) => 14 - 5 * share, 16);
    for (let rung = 0; rung < 24; rung++) loose.box(skin("metal", "#9aa3b0"), 0, 13, 40 + rung * 17, 14, 3, 2.4, 0.8);
    loose.box(steel, 0, 0, 466, 176, 16, 14, 4);
    for (const side of sides) for (const wheel of [-15, -5, 5, 15]) loose.lathe(skin("clay", "#3c3a42"), side * 78 + wheel, 8, 452, eased([[0, 0], [5, 0], [5, 8], [0, 8]], 1), 14);
    heap(loose, -20, 0, 480, 58, 8, 2);
    loose.box(skin("enamel", "#d9a640"), 0, 14, 240, 34, 3, 34, 3);
};
const riders = [[0, 2], [1, 3], [2], [4, 5]] as const;
export const liftChair = (kind: number): Build => (toys) => {
    const { loose } = toys;
    const steel = skin("painted", "#7f8ca3");
    loose.tube(steel, [[0, -6, 0], [0, -10, -50], [0, -12, -74], [-40, -10, -80], [-46, -8, -128]], 3, 8);
    loose.tube(steel, [[0, -12, -74], [40, -10, -80], [46, -8, -128]], 3, 8);
    loose.box(skin("cloth", kind < 4 ? "#b5473f" : "#c9574a"), 0, -10, -122, 92, 6, 36, 4);
    loose.box(skin("wood", "#7b5036"), 0, 4, -134, 94, 30, 8, 3);
    if (kind > 3) return heap(loose, 0, 4, -126, 40, 7, 5);
    for (const [at, who] of riders[kind].entries()) {
        const x = riders[kind].length > 1 ? at * 44 - 22 : 8;
        toys.put(person({ build: who === 5 ? 0 : 1, legs: "sit", arms: "lap", head: "hard", hat: of(helmets, who), shirt: of(jackets, who + 2), trousers: of(["#3f5270", "#5a4a46"], who), glasses: true }), x, 6, { size: 2, z: -128 });
        for (const side of sides) loose.tube(skin("enamel", of(helmets, who + 3)), [[x + side * 6, 14, -156], [x + side * 6, 34, -152], [x + side * 6, 42, -146]], 2.6, 7);
    }
};

export const tubeArch: Build = ({ loose }) => {
    const path: Vec[] = [[-890, 0, 2], [-890, 0, 250], [-876, 0, 316], [-826, 0, 350], [-760, 0, 354], [0, 0, 354], [760, 0, 354], [826, 0, 350], [876, 0, 316], [890, 0, 250], [890, 0, 2]];
    loose.tube(skin("cloth", "#b5412f"), path, 50, 26);
    for (let check = 0; check < 60; check++) if (Math.abs(check - 29.5) > 7) for (const row of [0, 1]) loose.box(skin("cloth", (check + row) % 2 ? "#2d2a33" : "#ece6d8"), check * 24 - 708, 46, 330 + row * 24, 24, 7, 24, 1);
    for (const side of sides) for (const z of [60, 150, 240]) loose.within(moved(side * 890, 0, z), () => loose.lathe(skin("cloth", "#ece6d8"), 0, 0, 0, eased([[49, 0], [52, 3], [52, 25], [49, 28]], 1), 26));
    for (const side of sides) heap(loose, side * 890, 52, -8, 92, 26, side);
};

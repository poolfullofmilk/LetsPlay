import { type Spot, line } from "../../Scenery.ts";
import { alpha } from "../../Theme.ts";
import { pig } from "../Beasts.ts";
import type { Diorama } from "../Diorama.ts";
import { person } from "../Folk.ts";
import { flatToy, showToy } from "../Front.ts";
import { basket, china, present, vase } from "../Indoors.ts";
import { lollipop, model } from "../Models.ts";
import type { Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { flavours } from "../Jellies.ts";
import { blend, colourOf } from "../Isle.ts";
import { of, shine, wheeled } from "../Outdoors.ts";
import { brass, facade, iron, luck, whole } from "../Props.ts";
import { drawPlume, steam } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import { rise } from "../Stage.ts";
import { bar, bonbon, cookie, cupcake, doughnut, gumdrop, macaron, rosette, sugars } from "../Sweets.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy } from "../Toys.ts";

type Thing = readonly [mould: Mould, x: number, foot: number, size: number, tint?: string, other?: string, turn?: number];

const shopAt = { gauge: [1826, 772], gear: [1776, 556] } as const;
export const frosty: Partial<Mood> = { tint: [1.02, 1, 0.98], front: 2.4, exposure: 1.04, contrast: 1.1, richness: 1.1, pool: [900, 380, 1250, 0.24] };
const copper: Skin = { kind: "metal", colour: "#c47a50" };
const gilt: Skin = { kind: "metal", colour: "#d9a848" };
const walnut: Skin = { kind: "wood", colour: "#8a5a3c" };
const glass: Skin = { kind: "glass", colour: "#a9cfca" };

const bend = (x: number, y: number, from: number, reach: number): Vec[] => Array.from({ length: 13 }, (_, step): Vec => { const turn = from - (step / 24) * Math.PI; return [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach, 34]; });
const pipe: readonly Vec[] = [[1826, 312, 34], ...bend(1786, 190, 0, 40), ...bend(274, 184, -Math.PI / 2, 34), [240, 198, 34]];
const rings = [1700, 1390, 960, 540, 282] as const;
const flows = pipe.map(([x, y, z]): Spot => [x, y - rise * z]);
const reached = flows.reduce<number[]>((far, [x, y], place) => [...far, place ? far[place - 1] + Math.hypot(x - flows[place - 1][0], y - flows[place - 1][1]) : 0], []);
const inPipe = (share: number): Spot => {
    const far = share * reached[reached.length - 1];
    const next = Math.max(1, reached.findIndex((each) => each >= far));
    const [[fromX, fromY], [toX, toY]] = [flows[next - 1], flows[next]];
    const part = (far - reached[next - 1]) / (reached[next] - reached[next - 1]);
    return [fromX + (toX - fromX) * part, fromY + (toY - fromY) * part];
};
const gleams = flows.map(([x, y], place): Spot => {
    const [[fromX, fromY], [toX, toY]] = [flows[Math.max(0, place - 1)], flows[Math.min(flows.length - 1, place + 1)]];
    const long = Math.hypot(toX - fromX, toY - fromY);
    const [wayX, wayY] = [(toX - fromX) / long, (toY - fromY) / long];
    const along = -7 * (wayX + wayY);
    return [x - 7 - wayX * along, y - 7 - wayY * along];
});

const stood = (toys: Diorama, z: number, things: readonly Thing[]): void => {
    for (const [mould, x, foot, size, tint, other, turn = 0] of things) toys.copy(mould, placed(moved(x, foot, z), sized(size, size * 0.5, size * 1.2), spun(turn)), tint, other);
};
const piled = (toys: Diorama, rows: number, x: number, foot: number, wide: number, high: number, size: number, build: (variant: number) => Mould, tones: readonly string[]): void => {
    for (let row = 0; row < rows; row++) for (let place = 0; place < rows - row; place++) toys.copy(build(row + place), placed(moved(x + (place - (rows - 1 - row) / 2) * wide, foot + (place % 2) * 2, 9 + row * high), sized(size, size * 0.6, size * 1.3)), of(tones, row * 2 + place), "#f3dcc0");
};

const layAwning = ({ loose }: Diorama): void => {
    for (let strip = 0; strip < 31; strip++) {
        const [skin, x]: [Skin, number] = [{ kind: "cloth", colour: strip % 2 ? "#ecdabd" : "#cf4256" }, strip * 64];
        const fold = (across: number) => 5 * Math.sin(across * Math.PI);
        loose.sheet(skin, 7, 8, (across, down) => [x + (across - 0.5) * 64, down * 122 - 14, 78 - 34 * down ** 1.6 + fold(across)]);
        loose.sheet(skin, 9, 5, (across, down) => [x + (across - 0.5) * 64, 108 + down * 3, 44 + fold(across) - down * (14 + 18 * Math.sin(across * Math.PI) ** 0.6)]);
    }
    loose.tube(gilt, [[-10, 112, 47], [1930, 112, 47]], 2.6, 8);
};

const layMachine = (toys: Diorama): void => {
    const { loose } = toys;
    const x = 1826;
    loose.within(placed(moved(x, 905, 0), sized(1, 0.42, 1)), () => {
        for (const side of [-1, 1]) loose.lathe(iron, side * 50, 20, 0, eased([[0, 0], [12, 0], [8, 26], [0, 26]], 2), 18);
        const kettle = eased([[0, 0], [58, 0], [77, 22], [81, 70], [81, 200], [70, 240], [44, 266], [18, 276], [0, 276]], [0, 10, 16, 10, 24, 22, 12, 5, 0], 5);
        loose.wear({ kind: "enamel", colour: "#ffffff" });
        loose.weave(120, kettle.length, (side, ring) => {
            const turn = (side / 120) * whole;
            const [reach, up, outward, upward] = kettle[ring];
            const gleam = Math.exp(-(((turn - 2.2) / 0.2) ** 2)) + 0.4 * Math.exp(-(((turn - 0.7) / 0.12) ** 2));
            loose.dye(blend(blend(colourOf("#8a4226"), colourOf("#c06a40"), Math.max(0, Math.sin(turn))), colourOf("#f2b48a"), gleam * 0.8));
            loose.corner(Math.cos(turn) * reach, Math.sin(turn) * reach, 20 + up, Math.cos(turn) * outward, Math.sin(turn) * outward, upward);
        }, true);
        for (const z of [70, 232]) {
            loose.lathe(gilt, 0, 0, z, eased([[79, 0], [85, 2], [85, 14], [79, 16]], 2), 60);
            for (let rivet = 0; rivet < 13; rivet++) { const turn = (rivet / 12) * Math.PI; loose.ball(brass, Math.cos(turn) * 85, Math.sin(turn) * 85, z + 8, 3.4, 5, 3.4); }
        }
        loose.lathe(gilt, 0, 0, 290, eased([[0, 0], [26, 0], [26, 8], [16, 14], [0, 14]], 2.4), 30);
    });
    facade(loose, x, 939, 0, () => {
        loose.slab(iron, [[[-36, -36], [36, -36], [36, -62], [22, -80], [-22, -80], [-36, -62]]], 0, 5, 2);
        loose.slab(shine(true, "#ff9440", 0.26), [[[-28, -42], [28, -42], [28, -60], [17, -73], [-17, -73], [-28, -60]]], 1.4, 5, 0.6);
        for (const grate of [-15, 0, 15]) loose.box(iron, grate, -57, 5, 3.4, 32 - Math.abs(grate) * 0.5, 3, 1);
        loose.lathe(gilt, 0, -223, 0, eased([[0, 0], [42, 0], [42, 7], [34, 9], [33, 5], [0, 5]], [0, 2, 2, 1, 0.6, 0]), 44);
        loose.lathe({ kind: "enamel", colour: "#efe0c6" }, 0, -223, 4, eased([[0, 0], [34, 0], [34, 1.6], [0, 1.6]], 0.4), 40);
        for (let mark = 0; mark < 7; mark++) { const angle = Math.PI * (0.8 + mark * 0.233); loose.within(placed(moved(Math.cos(angle) * 27, -223 + Math.sin(angle) * 27, 6), spun(angle)), () => loose.box({ kind: "enamel", colour: mark > 4 ? "#d04a3e" : "#5b4636" }, 0, 0, 0, 7, 3, 1, 0.4)); }
    });
    loose.tube(copper, [[x, 905, 296], [x, 860, 250], [x, 740, 110], [x, 640, 44], [x, 520, 36]], 15, 18);
    for (const [y, z] of [[640, 44], [586, 41]] as const) loose.within(placed(moved(x, y, z), spun(Math.PI / 2, 0)), () => loose.lathe(gilt, 0, 0, -8, eased([[14, 0], [22, 1], [22, 15], [14, 16]], 2.4), 26));
    loose.tube(copper, [[1908, 905, 210], [1908, 780, 90], [1908, 640, 40], [1908, 262, 36]], 10, 16);
    for (const [pipe, thick, from, to] of [[x, 15, 540, 640], [1908, 10, 282, 640]] as const) loose.tube({ kind: "enamel", colour: "#f2b48a" }, [[pipe - thick * 0.42, from + thick * 0.5, 40 + thick * 0.76], [pipe - thick * 0.42, to + thick * 0.5, 42 + thick * 0.76]], thick * 0.13, 7);
    loose.within(placed(moved(1908, 262, 36), spun(Math.PI / 2, 0)), () => loose.lathe(gilt, 0, 0, -4, eased([[0, 0], [15, 0], [22, 20], [12, 22], [0, 21]], [0, 2, 3, 2, 0]), 26));
    for (const [side, y, tone, size] of [[1766, 672, "#cf4256", 1], [1860, 536, "#4f8fb0", 0.8]] as const) {
        loose.tube(gilt, [[side, y, 38], [x, y, 38]], 6, 10);
        loose.within(placed(moved(side, y, 46), sized(size, size, 1)), () => {
            loose.tube({ kind: "enamel", colour: tone }, Array.from({ length: 25 }, (_, step): Vec => [Math.cos((step / 24) * whole) * 22, Math.sin((step / 24) * whole) * 22, 8]), 4.4, 9);
            for (const spoke of [0, 1, 2]) loose.tube({ kind: "enamel", colour: tone }, [[-Math.cos(spoke * 1.05) * 20, -Math.sin(spoke * 1.05) * 20, 8], [Math.cos(spoke * 1.05) * 20, Math.sin(spoke * 1.05) * 20, 8]], 2.6, 7);
            loose.ball(brass, 0, 0, 10, 6, 6, 5);
        });
    }
    loose.within(placed(moved(x, 530, 30), spun(Math.PI / 2, 0)), () => loose.lathe(gilt, 0, 0, 0, eased([[0, 0], [22, 0], [24, 16], [58, 44], [58, 50], [0, 50]], [0, 2, 10, 4, 2, 0]), 36));
    loose.ball({ kind: "glass", colour: "#7fb0b8" }, x, 402, 20, 74, 74, 24);
    for (let sweet = 0; sweet < 96; sweet++) {
        const [far, turn] = [Math.sqrt((sweet + 0.5) / 96) * 62, sweet * 2.4];
        const down = Math.sin(turn) * far;
        if (down < -30 + 7 * luck(sweet, 9)) continue;
        const high = 22 + 26 * Math.sqrt(1 - (far / 74) ** 2);
        loose.ball({ kind: "enamel", colour: of(flavours, Math.floor(luck(sweet, 4) * 25)) }, x + Math.cos(turn) * far, 402 + down + rise * (high - 22), high, 8.6);
    }
    for (const [from, to, reach, thick] of [[3.3, 4.5, 58, 3.4], [0.2, 0.9, 62, 2]] as const) loose.tube({ kind: "glow", colour: "#e4f6f2", glow: 0.4 }, Array.from({ length: 13 }, (_, step): Vec => { const turn = from + ((to - from) * step) / 12; return [x + Math.cos(turn) * reach, 402 + Math.sin(turn) * reach + 24, 54]; }), (share) => 0.6 + thick * Math.sin(share * Math.PI), 8);
    loose.tube(gilt, Array.from({ length: 41 }, (_, step): Vec => [x + Math.cos((step / 40) * whole) * 75, 402 + Math.sin((step / 40) * whole) * 75, 22]), 4.6, 9);
    loose.within(moved(x, 322, 10), () => loose.box(gilt, 0, 0, 0, 52, 24, 40, 6));
    loose.tube(glass, pipe, 14, 18);
    loose.within(placed(moved(240, 186, 34), spun(Math.PI / 2, 0)), () => loose.lathe(gilt, 0, 0, -16, eased([[0, 0], [25, 0], [25, 5], [15, 22], [0, 22]], [0, 2, 3, 2, 0]), 28));
    for (const at of rings) loose.within(placed(moved(at, 150, 34), spun(Math.PI / 2, 1)), () => loose.lathe(gilt, 0, 0, -7, eased([[14, 0], [18.6, 1.4], [18.6, 12.6], [14, 14]], 2), 26));
};

const layShelves = (toys: Diorama): void => {
    const { loose } = toys;
    for (const front of [292, 452, 604, 748]) {
        loose.box(walnut, 82, front - 17, 0, 196, 38, 9, 3);
        loose.tube(gilt, [[-20, front + 3, 15], [180, front + 3, 15]], 1.8, 7);
        for (const x of [24, 90, 156]) loose.tube(gilt, [[x, front + 3, 8], [x, front + 3, 15]], 1.6, 6);
        for (const x of [34, 142]) {
            loose.tube(walnut, [[x, front + 4, 2], [x, front + 26, 1]], (share) => 5 - 2 * share, 10);
            loose.ball(gilt, x, front + 31, 2, 4);
        }
    }
    stood(toys, 9, [[sweetJar(0), 42, 276, 1.06], [sweetJar(1), 97, 281, 0.8], [sweetJar(2), 148, 275, 0.96]]);
    toys.copy(vase(1), placed(moved(58, 438, 9), sized(2.2, 1.2, 2.6)), "#cf4256");
    for (let stick = 0; stick < 8; stick++) {
        const lean = (stick - 3.5) / 3.5;
        toys.copy(lollipop(stick), placed(moved(58 + lean * 12, 436 - (stick % 2) * 6, 58), spun(lean * 0.75, 1), sized(0.86, 0.5, 0.9 + 0.16 * (stick % 3))), of([...sugars], stick * 5));
    }
    piled(toys, 3, 130, 438, 27, 15, 0.62, bonbon, flavours);
    loose.within(placed(moved(92, 584, 9), sized(1, 0.42, 1)), () => loose.lathe({ ...china, colour: "#e6cfb0" }, 0, 0, 0, eased([[0, 0], [30, 0], [9, 7], [7, 26], [52, 34], [54, 39], [0, 38]], [0, 2, 8, 8, 3, 1.4, 0]), 44));
    stood(toys, 9, [[macaron(1), 26, 594, 0.6, "#8fc3a4", "#f3dcc0", 0.3], [macaron(0), 160, 596, 0.56, "#e58aa0", "#f3dcc0", -0.2]]);
    piled(toys, 5, 60, 736, 21, 18.4, 0.6, () => macaron(0), ["#e58aa0", "#9cc98a", "#e8c069", "#b79ad8", "#c98a5e"]);
    stood(toys, 9, [[cupcake(1), 146, 736, 1.04, "#6f9fb8", "#f0b6c0"]]);
};

const sweetJar = (variant: number): Mould =>
    model(`sweet jar ${variant}`, (mould) => {
        mould.lathe({ kind: "glass", colour: "#b9d3cd" }, 0, 0, 0, eased([[0, 0], [24, 0], [26, 8], [26, 62], [19, 74], [19, 80], [0, 80]], [0, 5, 6, 12, 4, 1, 0], 5), 48);
        for (let row = 0; row < 7 - variant; row++) for (let place = 0; place < 9; place++) {
            const turn = (place + (row % 2) * 0.5) * 0.4 - 0.2;
            const colour = variant === 2 ? of(["#86c65c", "#a9d86a"], place + row) : variant ? of(["#e9627f", "#f6b7c0"], row) : of(flavours, Math.floor(luck(row * 9 + place, 3) * 25));
            mould.ball({ kind: "enamel", colour }, Math.cos(turn) * 22.4, Math.sin(turn) * 22.4, 7 + row * 8.2, 5.6, 5.6, 5);
        }
        mould.lathe([gilt, copper, walnut][variant], 0, 0, 78, eased([[0, 0], [22, 0], [22, 11], [0, 11]], [0, 2, 3, 0]), 40);
        mould.ball([gilt, copper, walnut][variant], 0, 0, 92, 5);
    });
const [teeth, poses] = [9, 5];
const gear = (mould: Mould): void => {
    for (let tooth = 0; tooth < teeth; tooth++) mould.within(placed(spun((tooth * whole) / teeth), moved(32, 0, -9)), () => mould.box(gilt, 0, 0, 0, 17, 13, 9, 3));
    mould.lathe(gilt, 0, 0, -10, eased([[13, 0], [32, 0], [32, 10], [25, 10], [23, 7], [16, 7], [14, 11], [9, 11], [9, 0]], [0, 1, 2, 1, 1, 1, 1, 1, 0]), 60);
    for (let rivet = 0; rivet < teeth; rivet++) mould.within(spun((rivet * whole) / teeth), () => mould.ball(iron, 19.5, 0, -3, 2.2, 2.2, 1.4));
};
const beat = whole / (teeth * poses);
const gears = Array.from({ length: poses }, (_, step): Wanted => ({ key: `jelly gear ${step}`, box: [98, 98], floats: true, build: ({ loose }) => loose.within(spun(step * beat), () => gear(loose)) }));
const needle = flatToy("jelly needle", [44, 84, 8], (mould) => {
    mould.slab({ kind: "enamel", colour: "#c23644" }, [[[-3, 6], [3, 6], [1.2, -27], [-1.2, -27]]], 5, 4, 1.4);
    mould.lathe(brass, 0, 0, 4, eased([[0, 0], [7, 0], [6, 5], [0, 7]], [0, 1, 2, 0]), 24);
});

const swan = (): Mould =>
    model("jelly swan", (mould) => {
        const [sugar, deep]: [Skin, Skin] = [{ kind: "glass", colour: "#f1a9bb" }, { kind: "glass", colour: "#e07f9a" }];
        mould.blob(sugar, -2, 0, 13, 27, 14, 13, 0.06, 2, 1.4, 34);
        mould.tube(sugar, [[17, 0, 14], [27, 0, 24], [25, 0, 38], [16, 0, 48], [17, 0, 60], [25, 0, 65], [32, 0, 61]], (share) => 7 - 4 * share + 1.4 * Math.max(0, share - 0.8) * 5, 16);
        mould.tube({ kind: "enamel", colour: "#e0a040" }, [[33, 0, 60], [42, 0, 55]], (share) => 2.6 - 1.8 * share, 9);
        for (const side of [-1, 1]) for (let plume = 0; plume < 6; plume++) mould.tube(plume % 2 ? deep : sugar, [[8 - plume * 2, side * 10, 14 + plume], [-6 - plume * 4, side * (15 - plume), 22 + plume * 4], [-24 - plume * 2.4, side * (13 - plume * 1.4), 24 + plume * 6]], (share) => 1.6 + 5.4 * Math.sin(Math.PI * Math.min(1, share * 1.06 + 0.02)), 11);
        for (const plume of [-1, 0, 1]) mould.tube(deep, [[-24, plume * 3, 14], [-34, plume * 6, 22 + (plume ? 0 : 5)]], (share) => 4 - 3 * share, 9);
    });
const swept = (toys: Diorama): void => toys.copy(person({ arms: "reach", shirt: "#e9d2ae", trousers: "#5b7fa0", apron: "#cf4256", head: "chef", hat: "#ecdcc0", beard: "moustache" }), placed(spun(-0.5), sized(1.62, 1, 1.94)));

export const layShop = (toys: Diorama): void => {
    const { loose } = toys;
    loose.box({ kind: "painted", colour: "#4f8f88" }, 960, 540, -20, 2000, 1100, 20, 1);
    for (const [x, wide] of [[84, 172], [1836, 172]] as const) for (let row = 0; row < 5; row++) {
        const y = 240 + row * 152;
        loose.box({ kind: "painted", colour: "#4c8a83" }, x, y, 0, wide - 14, 132, 1, 0.4);
        loose.box({ kind: "painted", colour: "#64a89d" }, x, y, 0.6, wide - 30, 116, 3, 1.4);
    }
    layAwning(toys);
    const lift = rise * 18;
    const board = (left: number, top: number, right: number, bottom: number, round: number): [number, number][] => [[left, top, 2], [right, top, 3], [right, bottom, 0], [left, bottom, 1]].flatMap(([x, y, quarter]) => Array.from({ length: 7 }, (_, step): [number, number] => { const turn = ((quarter + step / 6) * Math.PI) / 2; return [x + (x === left ? round : -round) + Math.cos(turn) * round, y + (y === top ? round : -round) + Math.sin(turn) * round + lift]; }));
    loose.slab(gilt, [board(180, 142, 1740, 946, 34), board(206, 168, 1714, 920, 16).reverse()], 0, 18, 6, 4, false);
    loose.box({ kind: "clay", colour: "#4c332a" }, 960, 544 + lift, 0, 1530, 772, 15, 2);
    const beads = board(190, 152, 1730, 936, 28);
    for (const [place, [x, y]] of beads.entries()) {
        const [nextX, nextY] = beads[(place + 1) % beads.length];
        const count = Math.max(1, Math.round(Math.hypot(nextX - x, nextY - y) / 17));
        for (let bead = 0; bead < count; bead++) loose.ball(brass, x + ((nextX - x) * bead) / count, y + ((nextY - y) * bead) / count, 18, 4.4, 4.4, 3.4);
    }
    loose.box({ kind: "wood", colour: "#b98656" }, 960, 1040, 0, 1980, 176, 22, 6);
    loose.box({ kind: "painted", colour: "#ead9bb" }, 960, 958, 21, 1980, 6, 4, 1.6);
    layShelves(toys);
    layMachine(toys);

    for (const side of [-1, 1]) {
        loose.tube(walnut, [[118 + side * 27, 930 + side * 4, 12], [118 + side * 19, 912 + side * 4, 196]], 3.6, 10);
        for (const y of [936, 916]) wheeled(loose, 118 + side * 29, y, 8, 6);
    }
    for (let rung = 0; rung < 6; rung++) loose.box(walnut, 118, 928 - rung * 2.6, 26 + rung * 29, 52 - rung * 2.6, 10, 5, 1.6);
    stood(toys, 0, [[present(2), 42, 918, 2.1, "#cf4256", "#e8c069"], [present(0), 22, 940, 1.5, "#6f9fb8", "#ecdabd", 0.3], [present(4), 64, 946, 1.2, "#e8c069", "#cf4256", -0.4]]);
    toys.copy(present(1), placed(moved(44, 916, 70), sized(1.5, 0.8, 1.7), spun(0.3)), "#8fc3a4", "#ecdabd");

    const row = 1004;
    stood(toys, 24, [
        [pig(0), 330, row, 1.9, "#ffffff"], [pig(0), 432, row + 3, 1.66], [pig(1), 518, row + 5, 1.2], [pig(0), 582, row + 2, 1.02], [pig(0), 636, row + 6, 0.86],
        [cookie(1), 726, row, 1, undefined, undefined, 0.3], [cookie(0), 776, row + 6, 0.86], [present(3), 846, row, 1.7, "#ab8bea", "#ecdabd"], [doughnut(2), 1000, row, 1.1], [doughnut(0), 1060, row + 7, 0.94],
        [gumdrop(0), 1124, row + 2, 1.3, "#86c65c"], [gumdrop(1), 1160, row + 6, 1.1, "#f3b04a"], [gumdrop(2), 1192, row, 1.24, "#e9627f"], [bar(0), 1322, row + 2, 1], [rosette(1), 1396, row, 1.2, "#e58aa0"], [rosette(0), 1438, row + 6, 0.96, "#e8c069"],
        [cupcake(4), 1560, row, 0.86, "#cf4256", "#f0dcc0"], [cupcake(2), 1604, row + 5, 0.72, "#57acdf", "#f3b04a"], [cupcake(3), 1644, row + 1, 0.8, "#86c65c", "#e58aa0"], [macaron(2), 186, row + 3, 0.7, "#9cc98a", "#f3dcc0"], [basket(3), 1764, row, 1.8],
    ]);
    for (const [x, y, colour] of [[92, 210, "#ffe3a8"], [92, 520, "#ffe3a8"], [1820, 210, "#ffe3a8"]] as const) toys.light([x, y, 150], 260, colour, 0.7);
    for (const [x, wide] of [[470, 250], [1156, 92], [1602, 100]] as const) loose.within(placed(moved(x, row, 21.6), sized(wide / 100, 0.24, 1)), () => {
        loose.lathe({ ...china, colour: "#e3cfae" }, 0, 0, 0, eased([[0, 0], [80, 0], [100, 9], [97, 10], [80, 3], [0, 3]], [0, 4, 1, 1, 4, 0]), 72);
        loose.tube(gilt, Array.from({ length: 73 }, (_, step): Vec => [Math.cos((step / 72) * whole) * 99, Math.sin((step / 72) * whole) * 99, 10]), 1.2, 6);
    });
    toys.light([1826, 985, 60], 120, "#ff9a4a", 1.1);
    toys.top = 300;
};

export const stirShop = (context: CanvasRenderingContext2D, now: number, angle: number): void => {
    drawPlume(context, steam, 1906, 214, now, 0.62);
    context.save();
    context.transform(1, 0, 0.05 * Math.sin(now / 1300), 1, 92, 552);
    drawToy(context, "jelly swan", 0, 0, [130, 110, 24], (toys) => toys.copy(swan(), sized(1.22, 0.62, 1.4)), { floats: true });
    context.restore();
    context.save();
    context.beginPath();
    for (const [place, ringAt] of [1880, ...rings].entries()) {
        const next = rings[place];
        if (next) context.rect(next + 7, 100, ringAt - next - 14, 176);
    }
    context.moveTo(210, 100);
    context.lineTo(275, 100);
    context.lineTo(275, 154.5);
    context.ellipse(240, 154.5, 15, 11.5, 0, 0, Math.PI, true);
    context.lineTo(210, 154.5);
    context.clip();
    context.globalAlpha = 0.84;
    for (let bean = 0; bean < 11; bean++) {
        const [x, y] = inPipe((now / 9000 + bean / 11) % 1);
        drawToy(context, `jelly bean ${(bean * 5) % flavours.length}`, x, y + 7, [28, 34, 8], ({ loose }) => loose.ball({ kind: "enamel", colour: of(flavours, bean * 5) }, 0, 0, 9, 11, 8.8, 8.8), { floats: true });
    }
    context.globalAlpha = 1;
    line(context, alpha("#f2fffb", 0.42), 3, gleams);
    context.restore();
    const near = Math.round(now / 900 / beat);
    showToy(context, gears[near % poses], ...shopAt.gear, { turn: now / 900 - near * beat, others: () => gears });
    showToy(context, needle, ...shopAt.gauge, { turn: angle + Math.PI / 2 });
    context.save();
    context.transform(1, 0, 0.05 * Math.sin(now / 420) * Math.max(0, Math.sin(now / 2600)), 1, 116, 834);
    drawToy(context, "jelly maker", 0, 0, [96, 104, 26], swept, { floats: true });
    context.restore();
};

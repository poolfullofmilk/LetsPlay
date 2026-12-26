import { clay, gloss, mixed } from "./Clay.ts";
import { aegean, bouzouki, lime, squeezeBox, tableCandle, tavernaChair, tavernaTable, tumbler, tumblers } from "./Cyclades.ts";
import type { Diorama } from "./Diorama.ts";
import type { Look } from "./Folk.ts";
import { guest, person } from "./Folk.ts";
import { dish } from "./Indoors.ts";
import { blend, colourOf, froth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Frame, Mould, Skin } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { leafy, of } from "./Outdoors.ts";
import { fieldstone, formed, lily, luck, reed, squat, whole } from "./Props.ts";
import { rise } from "./Stage.ts";
import { seeded } from "../Random.ts";

const tin = gloss("#a9b1b0");
const glassSpots: readonly Flat[] = [[0, 10], [-30, 1], [30, 1], [-17, -22], [17, -22]];
export const servingTray = (count: number, lean: number): Mould => model(`taverna tray ${count} ${lean}`, (mould) => {
    mould.lathe(tin, 0, 0, 0, eased([[0, 0], [45, 0], [53, 5], [51, 6.2], [44, 2.6], [0, 2.6]], [0, 3, 1, 1, 2, 0]), 60);
    mould.lathe(gloss("#8b9799"), 0, 0, 2.4, eased([[0, 0], [40, 0], [40, 0.6], [0, 0.6]], 0.3), 52);
    for (const [place, [x, y]] of glassSpots.slice(0, count).entries()) mould.within(moved(x, y, 2.8), () => tumbler(mould, place, lean));
});
export const spilled = ({ loose }: Diorama, kind: number): void => {
    const wet: Skin = { kind: "water", colour: mixed(tumblers[kind], "#8a5a3a", 0.12) };
    loose.slab(wet, [Array.from({ length: 48 }, (_, step): Flat => { const turn = (step / 48) * whole; const reach = 25 + 13 * lumps(Math.cos(turn) * 1.6 + kind * 3, Math.sin(turn) * 1.6, kind) + 3 * Math.sin(turn * 5 + kind); return [Math.cos(turn) * reach * 1.14, Math.sin(turn) * reach * 0.8]; })], 0, 1.5, 1.4);
    for (let drop = 0; drop < 8; drop++) { const [turn, far] = [drop * 0.9 + kind, 34 + 9 * luck(kind, drop)]; loose.ball(wet, Math.cos(turn) * far * 1.1, Math.sin(turn) * far * 0.78, 0, 3.4 - (drop % 3) * 0.7, 2.8 - (drop % 3) * 0.6, 1.2); }
    for (const [x, y, turn] of [[-9, 3, 0.4], [7, -7, 1.2]] as const) loose.within(placed(moved(x, y, 1), spun(turn)), () => loose.box({ kind: "glass", colour: "#cfe0e6" }, 0, 0, 0, 7.4, 7.4, 5, 1.2));
    for (let shard = 0; shard < 5; shard++) loose.within(placed(moved(-20 + shard * 9 + 5 * luck(kind, shard), 14 - 26 * luck(kind + 3, shard * 2.7), 1.4), spun(shard * 2.1 + kind)), () => loose.slab({ kind: "glass", colour: "#b9d0d6" }, [[[-2.6, -1.8], [3.4, -0.4], [-0.8, 2.8]]], 0, 1.2, 0.3));
    loose.tube(clay("#e8dcc0"), [[10, 6, 2.4], [27, 13, 2.4]], 1.3, 7);
};

const heads = ["short", "bob", "curls", "long", "straw", "bun", "short", "ponytail", "bald"] as const;
const tops = ["#c9785a", "#7f94a6", "#d3a85a", "#8f9f6a", "#b07a94", "#dccfb2", "#5f8a9a", "#a86a4c"];
const flesh = ["#f0c3a0", "#e0a97e", "#c98d62", "#9a6440"];
const folkOf = (seed: number): Look => ({ build: luck(seed, 7) < 0.24 ? 2 : 1, head: of(heads, seed * 5), hair: of(["#4a3229", "#77492d", "#c5beb4", "#33292b", "#c79a58"], seed * 3), hat: "#d9b968", shirt: of(tops, seed * 3 + 1), trousers: of(["#55698c", "#6b5a4a", "#4f6a5c"], seed), skin: of(flesh, seed * 7) });
export const laidTable = (toys: Diorama, which: number, pose: number): void => {
    const isLit = pose > 0;
    const [size, turn, ground] = [1.12, which * 0.7, 5];
    const [cloth, over] = isLit ? ["#f0ab2a", "#ffdd92"] : of([["#6a98be", "#ddd0b2"], ["#d8caa8", "#5f8fb6"], ["#7fa3ae", "#e0d2b0"]] as const, which);
    for (let chair = 0; chair < 4; chair++) {
        const way = turn + (chair * Math.PI) / 2;
        const [x, y] = [Math.cos(way) * 42, ground + Math.sin(way) * 34];
        const isEmpty = chair === [1, 2, 0, 1, 1, 0, 3, 2, 1][which] || (which % 4 === 2 && chair === 3);
        toys.put(tavernaChair(), x, y, { size, turn: way + Math.PI / 2 + (isEmpty ? 0.3 : 0), tint: "#2d6fa6" });
        if (isEmpty) continue;
        const raised = isLit && (chair + which) % 2 === 0;
        guest(toys, { ...folkOf(which * 4 + chair), legs: "sit", arms: raised ? (pose === 1 ? "wave" : "cheer") : "lap", up: raised ? 0.3 : 0.12 }, x, y, { size: size * 0.98, turn: way + Math.PI / 2, z: (raised ? 11.4 + pose * 1.4 : 10) * size * 0.8, cell: 2 });
    }
    toys.put(tavernaTable(cloth, over, isLit ? 0.2 : 0), 0, ground, { size, turn: which * 1.3 });
    const plate = 17.8 * size * 0.8;
    for (let meal = 0; meal < (isLit ? 2 : 3); meal++) { const way = which + meal * 2.2; toys.put(dish(of([3, 7, 1, 9, 5, 2, 11], which + meal * 2)), Math.cos(way) * 17, ground + Math.sin(way) * 13, { size: 0.62, z: plate }); }
    if (!isLit) return;
    toys.put(tableCandle(), 0, ground, { size: 1.15, z: plate });
    toys.light([0, ground + 14, 54], 120, "#ffc56a", 1.2);
};

const partners: readonly (readonly [Look, Look])[] = [
    [{ shirt: "#dccfb2", trousers: "#3f4a5c", skin: "#d59a6c", hair: "#33292b", beard: "moustache" }, { wears: "dress", shirt: "#c23f52", trousers: "#c23f52", skin: "#e6b48c", head: "bun", hair: "#4a3229" }],
    [{ build: 2, shirt: "#5f8a9a", trousers: "#6b5a4a", skin: "#e6b48c", head: "bald", hair: "#c5beb4" }, { wears: "dress", shirt: "#e0a23a", trousers: "#e0a23a", skin: "#c98d62", head: "curls", hair: "#33292b" }],
    [{ shirt: "#8f9f6a", trousers: "#55698c", skin: "#9a6440", hair: "#33292b" }, { wears: "dress", shirt: "#8a6bc4", trousers: "#8a6bc4", skin: "#f0c3a0", head: "ponytail", hair: "#a55f3d" }],
];
const holds: Look["hands"] = [[[8, 5, 21], [6.4, 13, 24]], [[9, 4, 24], [9.4, 11, 29]]];
export const dancers = (toys: Diorama, which: number, way: number): void => {
    for (const [side, look] of partners[which].entries()) { const aim = way + side * Math.PI; toys.put(person({ ...look, hands: holds, up: 0.16 }), Math.sin(aim) * 12, 15 - Math.cos(aim) * 10, { size: 1.66, turn: aim }); }
};

export const bandsman = (toys: Diorama, part: number, beat: number): void => {
    const [size, stir] = [1.86, [0, 1, 0, -1][beat]];
    const look: Look = of([
        { shirt: "#dccfb2", trousers: "#3f4a5c", skin: "#d59a6c", hair: "#33292b", head: "flat", hat: "#3f3a44", beard: "moustache", legs: "sit", hands: [[[8.6, 1, 10], [3 + stir * 2, 9.4, 8.4 + stir]], [[9.4, 3.4, 12], [15 - beat, 8.4, 16]]] },
        { build: 2, shirt: "#a8483a", trousers: "#4c4238", skin: "#e6b48c", head: "bald", hair: "#c5beb4", beard: "full", legs: "sit", hands: [[[10, 3, 11], [9 + beat * 1.2, 9, 9]], [[10, 3, 11], [9 + beat * 1.2, 9, 9]]] },
        { wears: "dress", shirt: "#2f7f88", trousers: "#2f7f88", skin: "#c98d62", head: "long", hair: "#33292b", hands: [[[8.6, 3, 22], [7 + stir, 7, 26 + stir * 3]], [[8, 4, 24], [3.4, 8.6, 29]]] },
    ] as const, part);
    const seat = part < 2 ? 9.6 * 1.76 * 0.8 : 0;
    toys.put(person({ ...look, up: 0.1 + 0.05 * stir }), 0, 0, { size, z: seat, turn: [0.5, 0.1, -0.5][part] + 0.05 * stir });
    const own = (...frames: Frame[]): Frame => placed(moved(0, 0, seat), sized(size, size * 0.8, size * 0.8), spun([0.5, 0.1, -0.5][part]), ...frames);
    if (part === 0) toys.copy(bouzouki(), own(moved(-3, 8.4, 8.6), spun(-Math.PI / 2, 0), spun(-0.44), sized(0.72)));
    if (part === 1) toys.loose.within(own(moved(0, 9.4, 9)), () => toys.loose.within(sized(1.2), () => squeezeBox(toys.loose, beat % 2 ? 1.1 : 0.5)));
    if (part === 2) { toys.loose.within(own(), () => { toys.loose.tube(clay("#4a4038"), [[3, 12, 0], [3, 11, 24]], 0.7, 6); toys.loose.ball(clay("#38333c"), 3, 10.4, 26, 2.2, 2.2, 2.8); }); }
};

export const taverner = (toys: Diorama, which: number, pose: number): void => {
    const look: Look = of([
        { shirt: "#dccfb2", apron: "#2d6fa6", skin: "#d59a6c", hair: "#33292b", beard: "moustache" },
        { build: 2, shirt: "#7f94a6", apron: "#dccfb2", skin: "#e6b48c", head: "scarf", hat: "#c23f52" },
        { shirt: "#c9785a", apron: "#dccfb2", skin: "#9a6440", hair: "#33292b", head: "bun" },
    ] as const, which);
    const hands: Look["hands"] = which === 0 ? [[[7, 4, 20], [3, 9, 24 + pose * 5]], [[7, 4, 20], [3, 9, 22 + pose * 5]]] : [[[7, 4, 17], [2 + pose * 4, 9.4, 17]], [[7, 4, 17], [3, 9.4, 15]]];
    toys.put(person({ ...look, hands, up: 0.1 }), 0, 0, { size: 1.32, turn: -0.62 });
    if (which === 0) toys.copy(model("taverna shaker", (mould) => mould.lathe({ kind: "metal", colour: "#d8d2c4" }, 0, 0, 0, eased([[0, 0], [3, 0], [3.8, 8], [2.4, 12], [0, 13]], [0, 0.6, 1, 1, 0]), 16)), placed(moved(7, 8, 0), sized(1.3, 1.04, 1.04), moved(0, 0, 21 + pose * 5)));
    else toys.copy(model(`taverna polished ${which}`, (mould) => tumbler(mould, which + 1)), placed(moved(7, 9, 16), sized(0.5, 0.4, 0.4)));
};

const circle = (reach: number, steps: number): Flat[] => Array.from({ length: steps }, (_, step): Flat => [Math.cos((step / steps) * whole) * reach, Math.sin((step / steps) * whole) * reach]);
const layPool = ({ loose }: Diorama, x: number, y: number, radius: number, high: number, isPond: boolean): void => {
    const edge = (inset: number): Flat[] => circle(1, 72).map(([atX, atY], step) => { const reach = radius - inset * (1 + (isPond ? 0.35 * lumps(step / 5, 1, 2) : 0)); return [x + atX * reach, y + atY * reach]; });
    loose.slab(isPond ? { kind: "stone", colour: "#b3a284" } : lime, [squat(edge(0), high), squat(edge(isPond ? 19 : 13), high)], 0, high, isPond ? 3 : 4);
    formed(loose, "water", 60, 7, (across, down) => { const turn = across * whole; const reach = radius * 0.9 * down; return [x + Math.cos(turn) * reach, y + high * 0.375 - 1 + Math.sin(turn) * reach * 0.95, high - 6]; }, (_, down) => blend(colourOf(isPond ? "#2c6f70" : "#2f86a6"), colourOf(isPond ? "#5f9d86" : "#6fbcc4"), down ** 2));
};
export const stoneFountain = (toys: Diorama, x: number, y: number, radius: number): void => {
    const { loose } = toys;
    layPool(toys, x, y, radius, 17, false);
    for (let petal = 0; petal < 20; petal++) loose.within(placed(moved(x, y + 6.4, 17), sized(1, 0.93, 1), spun((petal / 20) * whole)), () => loose.box(petal % 2 ? aegean : clay("#c9b98e"), radius - 6.6, 0, -0.4, 6, 17, 1, 0.4));
    loose.within(moved(x, y + 10, 0), () => {
        loose.lathe({ kind: "stone", colour: "#cbbd9f" }, 0, 0, 6, eased([[0, 0], [13, 0], [6, 6], [5, 26], [30, 34], [33, 40], [30, 40], [8, 36], [0, 36]], [0, 2, 3, 6, 5, 1.4, 1.4, 5, 0], 4), 40);
        loose.lathe({ kind: "water", colour: "#6fbcc4" }, 0, 0, 43, [[0, 0, 0, 1], [29, 0, 0, 1]], 34);
        froth(loose, circle(40, 40), 11, 1.4, (share) => 3 + 1.8 * lumps(share * 26, 1, 2), true, "#d9eeec");
        loose.lathe({ kind: "stone", colour: "#cbbd9f" }, 0, 0, 42, eased([[0, 0], [6, 0], [4, 8], [8, 16], [5, 22], [0, 23]], [0, 2, 3, 4, 3, 0], 3), 24);
    });
};
export const lilyPond = (toys: Diorama, x: number, y: number, radius: number): void => {
    layPool(toys, x, y, radius, 8, true);
    for (const [at, [aside, down, size]] of ([[-44, -30, 1.35], [40, -38, 1.1], [34, 34, 1.5], [-36, 38, 1.05], [-2, 58, 0.9], [-8, -56, 0.85]] as const).entries()) toys.put(lily(at), x + aside, y + down, { z: 3, size, turn: at * 1.7, tint: of(["#5f9a4c", "#74a856"], at), other: at % 3 ? "#e08fb0" : "#ecd9a2" });
    for (const [place, [aside, down, size]] of ([[-70, -46, 0.62], [-58, -58, 0.7], [66, -52, 0.66]] as const).entries()) toys.put(reed(place), x + aside, y + down, { z: 4, size });
    for (let stone = 0; stone < 9; stone++) { const turn = 0.5 + stone * 0.7; toys.put(fieldstone(stone), x + Math.cos(turn) * (radius - 13), y - 3 + Math.sin(turn) * (radius - 14), { z: 6, size: 0.7 + 0.4 * luck(5, stone), turn: stone * 2, tint: of(["#b7a586", "#a3937a"], stone) }); }
};
const layBed = ({ loose }: Diorama, x: number, y: number, width: number, height: number, high: number): void => {
    const lift = rise * high;
    loose.box(lime, x + width / 2, y + (height + lift) / 2, 0, width, height - lift, high, 4);
    loose.box({ kind: "sand", colour: "#77593f" }, x + width / 2, y + (height + lift) / 2, high - 1.4, width - 17, height - lift - 17, 2.4, 1);
};
export const lavenderBed = (toys: Diorama, x: number, y: number, width: number, height: number): void => {
    const [{ loose }, random, high] = [toys, seeded(9), 11];
    layBed(toys, x, y, width, height, high);
    for (let flower = 0; flower < 92; flower++) {
        const [row, column] = [flower % 4, Math.floor(flower / 4)];
        const [atX, atY] = [x + 19 + column * ((width - 38) / 22) + 7 * (random() - 0.5), y + 34 + row * 13 + 6 * (random() - 0.5)];
        const patch = Math.floor((column + row * 0.8) / 4.4) % 5;
        loose.blob({ kind: "foliage", colour: of(["#5f8a42", "#769a58", "#4f7a3a"], flower) }, atX, atY, high + 3, 8.4, 6, 6, 0.3, flower, 2, 12);
        if (patch === 1 || patch === 3) for (let stem = 0; stem < 3; stem++) loose.ball(clay(stem % 2 ? "#8a6bc4" : "#a184d2"), atX - 5 + stem * 5, atY - 1 + (stem % 2) * 4, high + 12 + (stem % 2) * 2, 1.7, 1.7, 5.4);
        else for (let head = 0; head < 3; head++) loose.ball(clay(of(["#cf3f35", "#e0882f", "#dd6aa0"], patch)), atX - 5 + head * 5, atY + (head % 2 ? -3 : 3), high + 9.4 + (head % 2), 3.4, 3, 2.4);
    }
};
export const bloomingHedge = (toys: Diorama, x: number, y: number, width: number, height: number): void => {
    const [{ loose }, random, high] = [toys, seeded(9), 12];
    const lift = rise * high;
    layBed(toys, x, y, width, height, high);
    for (const [at, [from, long, wide, up]] of ([[12, 104, width - 20, 24], [122, 70, width - 34, 36], [196, 84, width - 20, 22]] as const).entries()) {
        leafy(loose, { kind: "foliage", colour: of(["#6f8f4e", "#7f9d58", "#668648"], at) }, x + width / 2, y + lift + from + long / 2, high, wide, long, up, at * 3.3, at === 1 ? 0.8 : 0.4, 0.14);
        for (let bloom = 0; bloom < 34; bloom++) {
            const [across, along] = [random() - 0.5, random() - 0.5];
            const drop = at === 1 ? 1.5 * (across * across + along * along) : 0;
            if (Math.hypot(across, along) < 0.46) loose.ball(clay(of(["#e9dcc4", "#e39ab4", "#e9dcc4", "#d9739c"], bloom)), x + width / 2 + across * wide * 0.92, y + lift + from + long / 2 + along * long * 0.92, high + up * (1.02 - drop), 3.4, 3.2, 2.4);
        }
    }
};

export const pebbled = (dense: number): OffscreenCanvas => {
    const wide = 288;
    const canvas = new OffscreenCanvas(Math.round(wide * dense), Math.round(wide * dense));
    const [print, random] = [canvas.getContext("2d")!, seeded(31)];
    print.scale(canvas.width / wide, canvas.width / wide);
    print.fillStyle = "#a09276";
    print.fillRect(0, 0, wide, wide);
    const tones = ["#b9ab8f", "#c0b296", "#b2a58b", "#bbaf98", "#aea086", "#c1b49a", "#b5a992"];
    for (let row = 0; row < 34; row++) for (let column = 0; column < 30; column++) {
        const [x, y, turn] = [(column + (row % 2) / 2 + random() * 0.24) * 9.6, (row + random() * 0.24) * (wide / 34), random() * 3];
        const [far, near, tone] = [4.3 + random() * 0.9, 3.4 + random() * 0.6, of(tones, Math.floor(random() * 70))];
        for (const acrossX of x > wide - 8 ? [0, -wide] : x < 8 ? [0, wide] : [0]) for (const acrossY of y > wide - 8 ? [0, -wide] : y < 8 ? [0, wide] : [0]) {
            print.fillStyle = tone;
            print.beginPath();
            print.ellipse(x + acrossX, y + acrossY, far, near, turn, 0, whole);
            print.fill();
            print.fillStyle = "rgba(255, 244, 218, 0.17)";
            print.beginPath();
            print.ellipse(x + acrossX - 1, y + acrossY - 1, far * 0.52, near * 0.46, turn, 0, whole);
            print.fill();
        }
    }
    return canvas;
};

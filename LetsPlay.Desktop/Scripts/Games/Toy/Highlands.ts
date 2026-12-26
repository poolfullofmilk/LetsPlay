import { bone, both, clay, cut, egg, limb, sculpt, sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import type { Look } from "./Folk.ts";
import { person } from "./Folk.ts";
import { blend, colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, spun } from "./Mould.ts";
import { of, steel } from "./Outdoors.ts";
import { brass, fieldstone, formed, ink, luck, whole } from "./Props.ts";
import type { Build } from "./Toys.ts";

const [flowered, leafed]: readonly Skin[] = [{ kind: "foliage", colour: "#ffffff", tint: 1 }, { kind: "foliage", colour: "#ffffff", tint: 2 }];
const stalk: Skin = { kind: "grass", colour: "#6f8a4e" };

export const heather = (variant: number): Mould => model(`high heather${variant % 4}`, (mould) => {
    const [wide, high, count] = ([[17, 8, 58], [12, 11, 44], [22, 7, 74], [14, 9, 48]] as const)[variant % 4];
    mould.blob(leafed, 0, 0, 1, wide, wide * 0.7, high, 0.4, variant * 4.1, 1.8, 18);
    for (let sprig = 0; sprig < count; sprig++) {
        const [turn, out] = [sprig * 2.4 + variant, Math.sqrt((sprig + 0.5) / count)];
        const [x, y, up] = [Math.cos(turn) * out * wide, Math.sin(turn) * out * wide * 0.7, high * Math.sqrt(1 - out * out * 0.96)];
        const long = 6 + 7 * luck(variant, sprig);
        const shade = 196 + 59 * luck(variant + 3, sprig);
        mould.tube({ ...flowered, colour: `rgb(${shade}, ${shade}, ${shade})` }, [[x, y, up - 3], [x * 1.1, y * 1.1, up + long * 0.5], [x * 1.22, y * 1.22, up + long]], (share) => 0.9 + 1.5 * Math.sin(share * 2.6 + 0.4) * (1 - share * 0.5), 5);
    }
});

export const thistle = (variant: number): Mould => model(`high thistle${variant % 3}`, (mould) => {
    const heads: readonly Vec[] = ([[[0, 0, 40], [9, 3, 29]], [[-4, 0, 33], [6, -2, 45], [13, 2, 27]], [[2, 0, 36]]] as const)[variant % 3];
    for (const [at, [x, y, high]] of heads.entries()) {
        const spine = curve([x * 0.3, 0, -3], [x * 0.4, y, high * 0.6], [x, y, high], 6);
        mould.tube(stalk, spine, 1.2, 6);
        for (let leaf = 0; leaf < 5; leaf++) {
            const [turn, [atX, atY, up]] = [leaf * 2.2 + at + variant, spine[leaf < 3 ? 1 : 3]];
            const [wayX, wayY, long] = [Math.cos(turn), Math.sin(turn) * 0.7, (leaf < 3 ? 17 : 10) + 4 * luck(variant, leaf)];
            mould.tube({ ...stalk, colour: leaf % 2 ? "#6b8f62" : "#7fa06c" }, curve([atX, atY, up], [atX + wayX * long * 0.5, atY + wayY * long * 0.5, up + 6], [atX + wayX * long, atY + wayY * long, up + 1], 6), (share) => 2.1 * (1 - share) + 0.3, 5);
            for (const share of [0.35, 0.6, 0.8]) for (const side of sides) mould.tube(stalk, [[atX + wayX * long * share, atY + wayY * long * share, up + 4], [atX + wayX * long * (share + 0.12) - wayY * side * 5 * (1.1 - share), atY + wayY * long * (share + 0.12) + wayX * side * 5 * (1.1 - share), up + 5.4]], (part) => 0.9 * (1 - part) + 0.2, 4);
        }
        mould.ball({ kind: "clay", colour: "#6f9358" }, x, y, high + 2, 4.4, 4.4, 4.6);
        for (let spike = 0; spike < 14; spike++) {
            const [turn, up] = [spike * 2.4, -0.7 + (spike / 14) * 1.4];
            const out = Math.cos(up);
            mould.tube(stalk, [[x + Math.cos(turn) * out * 4, y + Math.sin(turn) * out * 4, high + 2 + Math.sin(up) * 4], [x + Math.cos(turn) * out * 6.4, y + Math.sin(turn) * out * 6.4, high + 3 + Math.sin(up) * 6.4]], (share) => 0.8 * (1 - share) + 0.15, 4);
        }
        for (let hair = 0; hair < 22; hair++) {
            const [turn, out] = [hair * 2.4, 5.6 * Math.sqrt((hair + 0.5) / 22)];
            mould.tube({ kind: "clay", colour: hair % 3 ? "#ffffff" : "#d8d8d8", tint: 1 }, [[x + Math.cos(turn) * out * 0.4, y + Math.sin(turn) * out * 0.4, high + 5], [x + Math.cos(turn) * out, y + Math.sin(turn) * out, high + 13 - out * 0.5]], (share) => 0.8 + 0.4 * share, 5);
        }
    }
});

export const gorse = (variant: number): Mould => model(`high gorse${variant % 3}`, (mould) => {
    const domes = ([[[0, 0, 11, 17], [-17, 2, 6, 12], [16, -1, 7, 13]], [[-7, 0, 14, 15], [10, 1, 8, 15], [23, 2, 5, 9]], [[0, 0, 9, 15], [13, 2, 5, 10]]] as const)[variant % 3];
    for (const [at, [x, y, up, reach]] of domes.entries()) {
        mould.blob({ kind: "foliage", colour: at % 2 ? "#4d6b39" : "#567540" }, x, y, up, reach, reach * 0.8, reach * 0.86, 0.3, variant * 3 + at, 2.2, 18);
        for (let bud = 0; bud < reach * 3.4; bud++) {
            const [turn, rise] = [bud * 2.4 + at, Math.asin(Math.min(0.98, (bud + 0.5) / (reach * 3.4)))];
            const out = Math.cos(rise);
            const [atX, atY, atZ] = [x + Math.cos(turn) * out * reach * 1.04, y + Math.sin(turn) * out * reach * 0.84, up + Math.sin(rise) * reach * 0.92];
            if (luck(variant + at, bud) < 0.74) mould.ball({ kind: "clay", colour: bud % 3 ? "#eebd38" : "#f6d566" }, atX, atY, atZ, 1.9, 1.9, 1.7);
            else mould.tube(stalk, [[atX, atY, atZ - 1], [x + (atX - x) * 1.24, y + (atY - y) * 1.24, up + (atZ - up) * 1.24 + 2]], (share) => 1 - share * 0.8, 4);
        }
    }
});

export const bracken = (variant: number): Mould => model(`high bracken${variant % 4}`, (mould) => {
    const kind = variant % 4;
    const count = [7, 5, 8, 6][kind];
    for (let frond = 0; frond < count; frond++) {
        const [turn, out, high] = [(frond / count) * whole + kind + 0.7 * luck(kind, frond), 17 + 11 * luck(kind + 1, frond), 26 + 16 * luck(kind + 2, frond)];
        const [wayX, wayY] = [Math.cos(turn), Math.sin(turn) * 0.7];
        const spine = curve([wayX, wayY, -2], [wayX * out * 0.34, wayY * out * 0.34, high * 1.12], [wayX * out, wayY * out, high * 0.6], 13);
        const shade = 190 + 65 * luck(kind + 5, frond);
        const skin: Skin = { kind: "grass", colour: `rgb(${shade}, ${shade}, ${shade})`, tint: 1 };
        mould.tube({ ...skin, tint: 2 }, spine, (share) => 1.1 - 0.8 * share, 5);
        for (let pair = 3; pair < 13; pair++) for (const side of sides) {
            const [[x, y, z], long] = [spine[pair], 1.6 + 10 * ((13 - pair) / 10) ** 0.8];
            mould.tube(skin, [[x, y, z], [x - wayY * side * long * 0.6 + wayX * 1.4, y + wayX * side * long * 0.6 + wayY * 1.4, z - 0.4], [x - wayY * side * long + wayX * 3.4, y + wayX * side * long + wayY * 3.4, z - 2 - long * 0.16]], (share) => 1.35 * (1 - share) + 0.3, 4);
        }
    }
});

const mortar = ["#ffffff", "#e6e6e6", "#cfcfcf", "#f1f1f1", "#bdbdbd"];
const stoned = (tone: string): Skin => ({ kind: "stone", colour: tone, tint: 1 });
const ruined = (mould: Mould, x: number, y: number, deep: number, columns: readonly number[], wide: number, seed: number): void => {
    for (const [column, tall] of columns.entries()) {
        const atX = x + (column + 0.5) * wide;
        mould.box(stoned("#dedede"), atX, y, 0, wide + 0.6, deep, tall, 1.4);
        for (let stone = 0; stone < tall / 9; stone++) for (const [side, spot] of ([[-1, 0.25], [1, 0.75]] as const).entries()) {
            const lift = stone * 9 + (side ? 4.5 : 0);
            if (lift + 6 < tall) mould.box(stoned(of(mortar, Math.floor(luck(seed + column, stone * 2 + side) * 4.99))), x + (column + spot[1]) * wide, y + deep / 2, lift + 0.8, wide * 0.46, 3.4, 7.4, 1.6);
        }
        mould.box(stoned(of(mortar, column + seed)), atX + wide * 0.2 * (luck(seed, column) - 0.5), y, tall - 2, wide * 0.6, deep * 0.9, 7 + 3 * luck(column, seed), 2);
    }
};
export const towerHouse = (): Mould => model("high towerHouse", (mould) => {
    ruined(mould, -24, 0, 38, [146, 140, 118, 84], 12, 1);
    for (const x of [-22, -8]) mould.box(stoned("#f1f1f1"), x, 13, 146, 8, 11, 9, 1.6);
    for (const [x, up, wide, high] of [[-7, 34, 7, 13], [8, 58, 7, 13], [-10, 82, 6, 12], [-9, 116, 6, 11]]) {
        mould.box(stoned("#c8c8c8"), x, 19.6, up - 2, wide + 5, 4, high + 6, 1.6);
        mould.box(stoned("#4c4458"), x, 21.2, up, wide, 2.4, high, 1);
    }
    mould.lathe(stoned("#efefef"), -25, 19, 92, eased([[0, 0], [4, 1], [10, 15], [10, 44], [12, 45], [12, 50], [0, 50]], 0.8), 18);
    mould.lathe(stoned("#7d7492"), -25, 19, 142, eased([[0, 0], [13, 0], [0, 27]], 0.6), 18);
    mould.box(stoned("#4c4458"), -25, 29, 116, 4, 1.6, 10, 1);
    ruined(mould, 24, 4, 26, [62, 54], 12, 5);
    ruined(mould, 66, 4, 26, [50, 36, 22], 11, 7);
    mould.within(moved(57, 4, 34), () => mould.tube(stoned("#e2e2e2"), Array.from({ length: 9 }, (_, step): Vec => [-Math.cos((step / 8) * Math.PI) * 11, 9, Math.sin((step / 8) * Math.PI) * 9]), 4.4, 8));
    mould.lathe(stoned("#e4e4e4"), 108, 8, 0, eased([[0, 0], [16, 0], [14, 34], [15.4, 37], [15.4, 43], [11, 43], [10, 24], [0, 24]], 0.8), 22);
    ruined(mould, -62, 6, 22, [18, 30, 42], 12.6, 9);
    for (let stone = 0; stone < 12; stone++) mould.blob(stoned(of(mortar, stone)), -66 + stone * 16 + 8 * luck(2, stone), 22 + 10 * luck(3, stone), 1, 5 + 3 * luck(4, stone), 5, 4, 0.3, stone, 1.2, 12);
    for (const [x, y, up, reach] of [[21, 20, 12, 10], [22, 20, 30, 8.4], [19, 20, 46, 6], [34, 18, 6, 10], [104, 23, 8, 11], [98, 22, 22, 7], [-62, 18, 6, 9]]) mould.blob(leafed, x, y, up, reach, 4, reach * 1.1, 0.44, x + up, 2.2, 16);
});

const [ginger, honey, dun, horn] = ["#a55f30", "#c68a4e", "#d8a78c", "#e8dabd"].map(clay);
const strand = (from: Vec, to: Vec, reach = 2.6) => bone(from, to, reach, reach * 0.36, 0.8);
export const highlandBody = (): Mould => model("high cowBody", (mould) => {
    const hung = (count: number, spotOf: (at: number) => Vec, drop: number, reach: number) => Array.from({ length: count }, (_, at) => { const [x, y, z] = spotOf(at); return strand([x, y, z], [x + 3 * (luck(count, at) - 0.6), y + 4 + 3 * luck(at, count), z - drop * (0.7 + 0.5 * luck(at, 3))], reach); });
    const locks = [...hung(9, (at) => [-34 + at * 8, 3 - Math.abs(at - 4), 25 - 0.4 * (at - 4) ** 2], 14, 3), ...hung(10, (at) => [-36 + at * 7.4, 5, 15 - 0.3 * Math.abs(at - 4.5)], 17, 3)];
    sculpt(mould, clay("#8f5029"), 1.7, [egg(-4, -8, 13, 34, 13, 17), egg(-20, -8, 16, 15, 12, 15), egg(16, -7, 14, 16, 12, 15), ...locks], [{ skin: ginger, lumps: locks.filter((_, at) => at % 3 !== 1) }]);
});
export const highlandHead = (flick = 0): Mould => model(`high cowHead${flick}`, (mould) => {
    const beard = both((side) => Array.from({ length: 4 }, (_, at) => strand([side * (6.4 + (at % 2)), -1 + at * 1.6, 1 - at * 3], [side * (9.6 + (at % 2) * 1.6), at * 1.4, -10 - at * 2.6], 2.2)));
    sculpt(mould, ginger, 1.1, [egg(0, 0, 0, 9.4, 9.6, 10.4), egg(0, 6, -8.4, 6.8, 6.4, 7, 3), ...beard], [{ skin: dun, lumps: [egg(0, 11.4, -11.6, 7.4, 5.4, 5.4, 0)] }]);
    for (const side of sides) {
        mould.blob(clay("#7a4238"), side * 2.9, 12, -10, 1.1, 0.7, 0.9, 0, 0, 1, 8);
        mould.ball({ kind: "enamel", colour: "#2b2328" }, side * 4.9, 8.2, -2.2, 1.8);
        mould.ball({ kind: "enamel", colour: "#fdf7ee" }, side * 4.9 - 0.6, 9.8, -1.5, 0.55);
        sculpt(mould, horn, 0.9, limb(curve([side * 6, -1, 7], [side * 27, 1, 5], [side * 30, 3, 22], 9), 2.9, 1.1, 1), [{ skin: clay("#7c6a5a"), lumps: [egg(side * 30, 3, 23, 5, 5, 6, 0)] }]);
        mould.within(placed(moved(side * 8, 1, 2.4), spun(side * (flick && side > 0 ? -0.34 : 0.3), 1)), () => sculpt(mould, honey, 0.9, [egg(side * 6.4, 0, 0, 7.4, 2, 2.9), ...Array.from({ length: 6 }, (_, at) => strand([side * (3 + at * 1.9), 0.6, -0.6], [side * (4.4 + at * 2.1), 1.4, -7 - (at % 2) * 2.4], 1.5))], [{ skin: dun, lumps: [egg(side * 7, 2.2, 0.8, 4.6, 1.6, 1.5, 0)] }]));
    }
    sculpt(mould, honey, 0.8, [egg(0, -1, 8.4, 8, 6.4, 4), ...Array.from({ length: 11 }, (_, at) => {
        const out = (at - 5) / 5;
        return strand([out * 6.6, 2.4, 9.6], [out * 10.4 + 0.7 * Math.sin(at * 2.6), 10.8 - Math.abs(out) * 4.6, (at % 2 ? 0.4 : 2) - Math.max(0, Math.abs(out) - 0.7) * 26], 2.2);
    })]);
});

const plaid = (ground: string, dark: string, line: string, thin: string) => {
    const [base, deep, one, two] = [ground, dark, line, thin].map(colourOf);
    const broad = (at: number): number => ((at % 1) + 1) % 1;
    return (across: number, down: number): Vec => {
        const [u, v] = [broad(across), broad(down)];
        const woven = blend(base, deep, (u < 0.5 ? 0.46 : 0) + (v < 0.5 ? 0.46 : 0));
        return Math.min(Math.abs(u - 0.25), Math.abs(v - 0.25)) < 0.05 ? blend(woven, one, 0.72) : Math.min(Math.abs(u - 0.75), Math.abs(v - 0.75)) < 0.05 ? blend(woven, two, 0.8) : woven;
    };
};
const tartan = plaid("#2f6a57", "#23344f", "#d9b354", "#b04a48");

const piperLook: Look = { shirt: "#2f3f58", wears: "shorts", trousers: "#2f6a57", shoes: "#3a2f33", head: "flat", hat: "#33425c", hair: "#a55f3d", beard: "full", hands: [[[7.4, 5, 15.4], [-1.4, 9.4, 15.4]], [[8.4, 4.4, 15.6], [2.6, 9.8, 12.4]]] };
const pipes = (): Mould => model("high pipes", (mould) => {
    formed(mould, "cloth", 56, 12, (across, down) => { const [turn, reach] = [across * whole, 5.6 + 3.2 * down + 0.5 * Math.sin(across * whole * 14) * down]; return [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.9, 13.8 - down * 7.8]; }, (across, down) => tartan(across * 7, down * 1.7));
    mould.box(clay("#e9e2d6"), 0, 7.6, 5.8, 3.6, 1.6, 4.6, 0.8);
    for (const side of sides) mould.post(clay("#e6dcc6"), side * 2.9, 0, 2.8, 2.9, 3.4, 0.8);
    mould.within(moved(6.4, 4, 18), () => {
        formed(mould, "cloth", 22, 14, (across, down) => { const [turn, reach] = [across * whole, 5.6 * Math.sin(Math.PI * (0.06 + 0.9 * down)) ** 0.7]; return [(down - 0.4) * 15, Math.cos(turn) * reach, Math.sin(turn) * reach * 0.9]; }, (across, down) => tartan(across * 3, down * 3));
        for (const [at, [x, y, long]] of ([[1.4, -3, 38], [5, -4, 25], [8.6, -4, 24]] as const).entries()) {
            const tip: Vec = [x + 6 + at * 4.4, y - 10, long];
            mould.tube(ink, [[x, y, 3], tip], 1.15, 7);
            for (const share of [0.42, 0.7, 1]) mould.ball({ kind: "enamel", colour: "#e9dfc9" }, x + (tip[0] - x) * share, y + (tip[1] - y) * share, 3 + (tip[2] - 3) * share, 1.9, 1.9, 1.5);
        }
        mould.tube(ink, [[-4, 4, 2], [-6, 5.6, -7]], 1, 7);
        mould.tube(ink, [[-3, 3, 4], [-6, 5, 10.4]], 0.8, 6);
    });
});
export const piper: Build = (toys) => [person(piperLook), pipes()].forEach((part) => toys.put(part, 0, 0));

const drystone = ["#a59ca6", "#8f8794", "#b6aab0", "#99908f", "#82798a"];
export const dryWall = (toys: Diorama, from: number, to: number, size: number, yAt: (x: number) => number, isIn: (x: number) => boolean = () => true): void => {
    for (let course = 0; course < 3; course++) for (let at = 0; from + at * 23 * size < to; at++) {
        const x = from + (at * 23 + course * 9 + 6 * (luck(at, course) - 0.5)) * size;
        if (isIn(x)) toys.put(fieldstone(at * 5 + course), x, yAt(x) - course * 3, { z: course * 14.4, size: size * (0.92 + 0.26 * luck(at, course + 4)), turn: 0.5 * (luck(at, course + 7) - 0.5), tint: of(drystone, Math.floor(luck(at, course + 9) * 4.99)), leaning: 0.24 * (luck(at, course + 12) - 0.5) });
    }
    for (let cap = 0; from + cap * 14 * size < to; cap++) {
        const x = from + (cap * 14 + 4 * luck(cap, 2)) * size;
        if (isIn(x)) toys.loose.within(placed(moved(x, yAt(x) - 6, 49), spun(0.2 + 0.5 * (luck(cap, 3) - 0.5), 1), spun(0.3 * (luck(cap, 4) - 0.5))), () => {
            const tall = 17 + 9 * luck(cap, 5);
            toys.loose.box({ kind: "stone", colour: of(drystone, Math.floor(luck(cap, 6) * 4.99)) }, 0, 0, -4, 15 + 6 * luck(cap, 7), 26, tall, 5);
            if (luck(cap, 8) > 0.62) toys.loose.blob({ kind: "foliage", colour: "#7f9a48" }, 0, 2, tall - 4, 8, 11, 3.4, 0.3, cap, 1.4, 12);
        });
    }
};

export const golfBag = (): Mould => model("high golfBag", (mould) => {
    const [hide, trim, thread] = ["#8b5a37", "#5f3b28", "#e4d3ab"].map(clay);
    mould.within(placed(moved(0, 0, 24), spun(Math.PI / 2, 1)), () => {
        formed(mould, "cloth", 60, 40, (across, down) => { const turn = across * whole; return [Math.cos(turn) * (23 + 1.2 * Math.sin(down * 9)), Math.sin(turn) * 23, -64 + down * 122]; }, (across, down) => tartan(across * 7, down * 5.6));
        mould.lathe(hide, 0, 0, -72, eased([[0, 0], [23, 0], [26, 4], [26, 17], [23, 18]], 2), 34);
        mould.lathe(hide, 0, 0, 52, eased([[23, 0], [26.4, 1], [26.4, 15], [23.6, 16], [21, 15], [20, 2]], 1.6), 34);
        mould.lathe(ink, 0, 0, 58, [[0, 0, 0, 1], [21.6, 0, 0, 1]], 24);
        for (const up of [-54, 54, 65]) mould.tube(thread, Array.from({ length: 33 }, (_, step): Vec => [Math.cos((step / 32) * whole) * 26.6, Math.sin((step / 32) * whole) * 26.6, up]), 0.7, 5);
    });
    mould.box(hide, -8, 20, 8, 62, 13, 25, 6);
    mould.box(trim, -8, 26.4, 23, 64, 2.4, 11, 1.2);
    mould.ball(brass, -8, 28, 24, 2.4);
    for (const x of [-44, 40]) mould.box(trim, x, 0, 44, 6, 16, 6, 2);
    mould.tube(trim, curve([-44, 18, 42], [2, 62, 2], [40, 18, 42], 16), (share) => 2 + 2 * Math.sin(share * Math.PI), 8);
    const clubs = [[-9, 8, 112, 0, "#c9553f"], [8, 10, 104, 1, ""], [12, -4, 118, 0, "#e0b64a"], [-2, -9, 108, 1, ""], [-14, -4, 98, 1, ""], [2, 2, 124, 0, "#4f7f9a"]] as const;
    for (const [at, [y, up, far, isIron, knit]] of clubs.entries()) {
        const tip: Vec = [far, y * 1.7, 24 + up * 1.5];
        mould.tube(steel, [[58, y, 24 + up], tip], 1.3, 7);
        if (isIron) mould.within(placed(moved(...tip), spun(0.5 + at, 0)), () => mould.box(steel, 2, 0, -6, 5, 3.4, 13, 1.6));
        else {
            const wool: Skin = { kind: "cotton", colour: knit };
            mould.tube(wool, curve([tip[0] - 15, tip[1] * 0.94, tip[2] - 1], [tip[0] - 6, tip[1], tip[2]], [tip[0] + 2, tip[1], tip[2]], 6), (share) => 3.2 + 3.4 * share, 14);
            mould.ball(wool, tip[0] + 2, tip[1], tip[2] + 1, 8.6, 7.2, 7);
            mould.ball({ kind: "cotton", colour: "#ece0c8" }, tip[0] - 5.4, tip[1], tip[2], 2.8, 6, 6);
            mould.blob({ kind: "cotton", colour: "#ece0c8" }, tip[0] + 11.4, tip[1], tip[2] + 2, 4, 4, 4, 0.3, at, 2, 12);
        }
    }
});

export const golfClub = (mould: Mould, [x, y, z]: Vec, head: Vec): void => {
    const [wayX, wayY, wayZ] = [head[0] - x, head[1] - y, head[2] - z];
    const long = Math.hypot(wayX, wayY, wayZ);
    mould.tube(steel, [[x, y, z], head], 0.5, 7);
    mould.tube(ink, [[x - (wayX / long) * 1.6, y - (wayY / long) * 1.6, z - (wayZ / long) * 1.6], [x + wayX * 0.26, y + wayY * 0.26, z + wayZ * 0.26]], 0.85, 7);
    sculpt(mould, { kind: "enamel", colour: "#7a4326" }, 0.7, [bone(head, [head[0] - Math.sign(wayX || 1) * 0.4, head[1] + 1, head[2]], 2.1, 2.5), egg(head[0] + 1, head[1] + 0.6, head[2] - 0.4, 2.6, 3, 1.9)], [{ skin: brass, lumps: [cut(egg(head[0] - 40, head[1], head[2], 41, 41, 41, 0))] }]);
};

export const scotsPine = (variant: number): Mould => model(`high scotsPine${variant % 3}`, (mould) => {
    const kind = variant % 3;
    const [lean, tall] = ([[8, 104], [-9, 88], [3, 72]] as const)[kind];
    const bark: Skin = { kind: "wood", colour: "#a5674a", along: 2 };
    const at = (share: number): Vec => [lean * share * share + 2.4 * Math.sin(share * 5 + kind), 0, tall * share];
    mould.tube(bark, [0, 0.2, 0.4, 0.6, 0.8, 1].map(at), (share) => 4.6 - 3 * share, 9);
    for (let crown = 0; crown < 9; crown++) {
        const [share, side] = [0.46 + 0.07 * crown, crown % 2 ? 1 : -1];
        const [x, , up] = at(Math.min(1, share));
        const out = side * (crown > 7 ? 0 : 27 - 19 * (share - 0.46)) * (0.7 + 0.4 * luck(crown, kind));
        const [atX, atZ] = [x + out, up + 5 + 7 * luck(crown, kind + 3)];
        if (crown < 8) mould.tube(bark, [[x, 0, up - 6], [x + out * 0.6, 0, up - 2], [atX, 0, atZ - 3]], 1.3, 6);
        for (const [aside, reach] of [[0, 14], [side * 9, 10], [-side * 8, 9]]) mould.blob({ kind: "foliage", colour: ["#4d7350", "#5b8257", "#436748"][(crown + (aside ? 1 : 0)) % 3] }, atX + aside, 4 * luck(crown, 8) - 2, atZ + (aside ? -2 : 2), reach, reach * 0.8, reach * 0.52, 0.36, crown * 5 + kind + aside, 2.2, 20);
    }
});

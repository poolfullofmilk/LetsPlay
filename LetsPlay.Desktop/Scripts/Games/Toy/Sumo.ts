import { mix } from "../Geometry.ts";
import { both, clay, cut, egg, eyes, gloss, limb, sculpt } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import type { Look } from "./Folk.ts";
import { handOf, headOf, person } from "./Folk.ts";
import { flatToy } from "./Front.ts";
import { woven } from "./Indoors.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { of, ringOf } from "./Outdoors.ts";
import { brass, facade, ink, iron, luck, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

const straw: Skin = { kind: "cloth", colour: "#d2ae6a" };
const twine: Skin = { kind: "cloth", colour: "#a87c3e" };
const cedar: Skin = { kind: "wood", colour: "#b27a45" };
const black = gloss("#33282c");
const wine = gloss("#7e2f2b");
const bamboo: Skin = { kind: "clay", colour: "#b89a58" };

const discOf = (x: number, y: number, reach: number, steps: number): Flat[] => Array.from({ length: steps }, (_, step): Flat => [x + Math.cos((step / steps) * whole) * reach, y + Math.sin((step / steps) * whole) * reach]);
const turnedBy = (loop: readonly Flat[], turn: number): Flat[] => loop.map(([x, y]): Flat => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)]);
const comma: Flat[] = [
    ...Array.from({ length: 9 }, (_, step): Flat => { const bend = (step / 8 - 1) * Math.PI; return [0.67 + 0.3 * Math.cos(bend), 0.3 * Math.sin(bend)]; }),
    ...Array.from({ length: 13 }, (_, step): Flat => [Math.cos((step / 12) * 1.95) * 0.97, Math.sin((step / 12) * 1.95) * 0.97]),
    ...Array.from({ length: 13 }, (_, step): Flat => { const share = 1 - step / 12; const reach = 0.97 - 0.6 * (1 - share) ** 1.25; return [Math.cos(share * 1.95) * reach, Math.sin(share * 1.95) * reach]; }),
];
const crests: readonly (readonly (readonly Flat[])[])[][] = [
    [0, 1, 2].map((place) => [turnedBy(comma, (place / 3) * whole - 0.5)]),
    [[discOf(0, 0, 1, 30), discOf(0, 0, 0.82, 30)], ...[-0.4, 0, 0.4].map((y) => [[[-0.56, y - 0.12], [0.56, y - 0.12], [0.56, y + 0.12], [-0.56, y + 0.12]] as Flat[]])],
    [[discOf(0, 0, 0.2, 12)], ...[0, 1, 2, 3, 4].map((petal) => [discOf(Math.sin((petal / 5) * whole) * 0.6, -Math.cos((petal / 5) * whole) * 0.6, 0.34, 16)])],
    [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]].map(([x, y]) => [[[x, y - 0.42], [x + 0.42, y], [x, y + 0.42], [x - 0.42, y]] as Flat[]]),
    [-2, -1, 0, 1, 2].map((rib) => [turnedBy([[-0.08, 0.6], [-0.21, -0.84], [0, -0.96], [0.21, -0.84], [0.08, 0.6]], rib * 0.36)]),
];
const crest = (mould: Mould, skin: Skin, kind: number, reach: number, z: number, high: number): void => {
    for (const loops of of(crests, kind)) mould.slab(skin, loops.map((loop) => loop.map(([x, y]): Flat => [x * reach, y * reach])), z, high, 0.25, 3, false);
};

const barrelRidge = eased([[0, 0], [8, 0], [9.2, 4], [9.2, 17], [7.4, 20.4], [0, 21.4]], [0, 1.6, 4, 3, 3, 0], 2);
export const strawBarrel = (variant: number): Mould =>
    model(`sumo barrel${variant % 5}`, (mould) => {
        mould.weave(52, 13, (side, row) => {
            if (!side && !row) mould.wear(straw);
            const [reach, up, outward, upward] = barrelRidge[row];
            const turn = (side / 52) * whole;
            const strand = 1 + 0.018 * Math.cos(side * Math.PI);
            mould.corner(Math.cos(turn) * reach * strand, Math.sin(turn) * reach * strand, up, Math.cos(turn) * outward, Math.sin(turn) * outward, upward);
        }, true);
        for (const [z, reach] of [[3, 9.4], [5.2, 9.5], [16.4, 9.5], [18.6, 9.3]]) mould.tube(twine, ringOf(reach, z, 30), 0.75, 5);
        for (let lace = 0; lace < 12; lace++) {
            const [from, to] = [(lace / 12) * whole + 0.2, ((lace + (lace % 2 ? 0.9 : -0.9)) / 12) * whole + 0.2];
            mould.tube(twine, [0, 0.5, 1].map((share): Vec => [Math.cos(mix(from, to, share)) * 9.5, Math.sin(mix(from, to, share)) * 9.5, mix(5, 16.4, share)]), 0.42, 4);
        }
        for (let spoke = 0; spoke < 6; spoke++) { const turn = (spoke / 6) * whole + 0.3; mould.tube(twine, [[Math.cos(turn) * 9.2, Math.sin(turn) * 9.2, 18.8], [Math.cos(turn) * 6, Math.sin(turn) * 6, 21.1], [Math.cos(turn) * 1.6, Math.sin(turn) * 1.6, 21.7]], 0.62, 5); }
        mould.tube(twine, ringOf(2.2, 21.8, 14), 0.8, 5);
        mould.within(spun(Math.PI / 2 - 0.86), () => mould.lathe({ kind: "paper", colour: "#ffffff", tint: 1 }, 0, 0, 0, [[9.72, 4.4, 1, 0], [9.86, 5, 1, 0], [9.86, 16.6, 1, 0], [9.72, 17.2, 1, 0]], 20, 1.72));
        facade(mould, -0.3, 8.7, 11.4, () => crest(mould, { kind: "painted", colour: "#ffffff", tint: 2 }, variant, 4.4, 0.3, 1.2));
        facade(mould, 5.9, 7.1, 10.8, () => mould.box({ kind: "painted", colour: "#ffffff", tint: 2 }, 0, 0, 0.2, 1.3, 9, 0.9, 0.3), -0.68);
    });
export const strawBale = (): Mould =>
    model("sumo bale", (mould) => {
        const rows = 15;
        mould.weave(26, rows, (side, row) => {
            if (!side && !row) mould.wear({ kind: "cloth", colour: "#ffffff", tint: 1 });
            const [turn, share] = [(side / 26) * whole, (row / (rows - 1)) * 2 - 1];
            const bound = [-0.62, 0, 0.62].reduce((least, at) => Math.min(least, Math.abs(share - at)), 1);
            const end = Math.abs(share) > 0.93 ? 0.62 : 1;
            const reach = (0.86 + 0.14 * Math.min(1, bound / 0.2)) * end * (1 + 0.035 * Math.cos(side * Math.PI) + 0.03 * luck(side, row));
            mould.corner(share * 28.6, Math.cos(turn) * 8.5 * reach, Math.sin(turn) * 5.6 * reach + 1.6, end < 1 ? share * 3 : 0, Math.cos(turn), Math.sin(turn) * 1.5);
        }, true);
        for (const at of [-0.62, 0, 0.62]) for (const shift of [-1, 1]) mould.within(placed(moved(at * 28.6 + shift * 0.95, 0, 1.6), spun(Math.PI / 2, 1), sized(0.68, 1, 1)), () => mould.tube({ ...twine, colour: "#ffffff", tint: 2 }, ringOf(7.9, 0, 20), 0.95, 5));
    });

export const paperUmbrella = (): Mould =>
    model("sumo umbrella", (mould) => {
        const ribs = 26;
        const reach = 27;
        const at = (share: number, side: number): Vec => { const turn = (side / (ribs * 2)) * whole; const out = share * reach * (side % 2 ? 0.985 : 1); return [Math.cos(turn) * out, Math.sin(turn) * out, 32 - 9.6 * share ** 1.12 - (side % 2 ? 0.7 * share : 0)]; };
        for (const [from, to, tint] of [[0.08, 0.5, 1], [0.5, 0.72, 2], [0.72, 1, 1]] as const) mould.sheet({ kind: "paper", colour: "#ffffff", tint }, ribs * 2 + 1, 4, (across, down) => at(mix(from, to, down), Math.round(across * ribs * 2)), -1);
        for (let rib = 0; rib < ribs; rib++) mould.tube({ kind: "wood", colour: "#6a4630" }, [at(0.06, rib * 2), at(1, rib * 2)], 0.3, 4);
        mould.lathe(black, 0, 0, 30.4, eased([[3.4, 0], [3, 2], [1.2, 3.4], [0, 4.4]], 0.8), 18);
        mould.tube(bamboo, [[0, 0, 31], [0, 0, -14]], 0.9, 7);
    });

export const greatDrum = (): Mould =>
    model("sumo drum", (mould) => {
        const hide = clay("#e2c896");
        facade(mould, 0, 0, 34, () => {
            mould.lathe({ kind: "enamel", colour: "#8f3a24" }, 0, 0, 0, eased([[0, -21], [20.6, -21], [25.4, 0], [20.6, 21], [0, 21]], [0, 0.6, 26, 0.6, 0], 9), 46);
            for (const side of [-1, 1]) {
                mould.lathe(hide, 0, 0, 0, eased(side > 0 ? [[21.6, 15.6], [21, 21.4], [0, 22]] : [[0, -22], [21, -21.4], [21.6, -15.6]], side > 0 ? [0, 1.2, 0] : [0, 1.2, 0]), 46);
                for (let stud = 0; stud < 30; stud++) mould.ball(brass, Math.cos((stud / 30) * whole) * 22.2, Math.sin((stud / 30) * whole) * 22.2, side * 17.8, 1.05);
                mould.tube(brass, ringOf(23.4, side * 12.6, 46), 0.8, 5);
            }
            crest(mould, clay("#3a2c30"), 0, 13.4, 21.8, 0.5);
            mould.lathe(clay("#3a2c30"), 0, 0, 21.4, eased([[17.2, 0], [18, 0.7], [17.2, 0.9], [16.4, 0.7]], 0.1), 40);
        });
        for (const side of [-1, 1]) {
            mould.lathe(brass, side * 24.4, 0, 36, eased([[0, 0], [3, 0], [1.6, 1.4], [0, 1.6]], 0.3), 12);
            mould.within(placed(moved(side * 26.4, 0, 33), spun(Math.PI / 2, 1)), () => mould.tube(iron, ringOf(4, 0, 18), 0.9, 6));
            for (const end of [-1, 1]) {
                mould.within(placed(moved(side * 15, end * 13, 0), spun(side * -0.42, 1)), () => { mould.box(black, 0, 0, 1, 5.6, 5.4, 19, 1.4); mould.box(brass, 0, 0, 0, 6.6, 6.4, 2.6, 0.8); });
            }
            mould.box(black, side * 18, 0, 3.4, 4.4, 32, 3.8, 1.2);
        }
        for (const end of [-1, 1]) mould.box(black, 0, end * 13, 5.4, 40, 4.6, 4.4, 1.4);
    });

const striker: Look = { build: 1, legs: "stand", shirt: "#33466a", trousers: "#d9c9a8", shoes: "#d9c9a8", skin: "#e6b083", hair: "#33292b", head: "short", up: 0.06 };
const sticks = (isStriking: boolean): Mould =>
    model(`sumo sticks${isStriking}`, (mould) => {
        const look: Look = { ...striker, arms: isStriking ? "reach" : "cheer" };
        for (const side of [-1, 1] as const) {
            const [x, y, z] = handOf(look, side);
            mould.tube({ kind: "wood", colour: "#e0c08a" }, isStriking ? [[x, y - 2.6, z - 1.4], [x - 1, y + 13, z + 2]] : [[x + side, y + 2, z - 3], [x - side * 4, y - 6, z + 11]], 1.2, 7);
        }
        const [, , head] = headOf(look);
        mould.tube({ kind: "cloth", colour: "#e9dcc2" }, ringOf(7.5, head + 3, 22), 1.05, 6);
        mould.tube({ kind: "cloth", colour: "#c9a34c" }, ringOf(6.2, 14.6, 22).map(([x, y, z]): Vec => [x, y * 0.86, z]), 1.5, 6);
    });
export const drummer = (toys: Diorama, x: number, y: number, z: number, turn: number, size: number, beat: 0 | 1 | 2): void => {
    const frame = placed(moved(x, y, z), sized(size, size * toys.squash, size * toys.squash), spun(turn), sized(beat === 2 ? -1 : 1, 1, 1));
    for (const mould of [person({ ...striker, arms: beat ? "reach" : "cheer" }), sticks(beat > 0)]) toys.copy(mould, frame);
};

export const tassel = (): Mould =>
    model("sumo tassel", (mould) => {
        const thread: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
        const sides = 66;
        const ridge = eased([[2.4, 45], [7, 42], [8.2, 34], [9.6, 18], [11.4, 1], [10, 0], [0, 3]], [0, 3, 6, 8, 0.6, 0.6, 0], 3);
        mould.wear(thread);
        mould.weave(sides, ridge.length, (side, row) => {
            const [reach, up, outward, upward] = ridge[row];
            const turn = (side / sides) * whole;
            const strand = side % 3 ? 1 : 0.88 + 0.1 * Math.max(0, (up - 36) / 9);
            const hem = up < 2 && row < ridge.length - 1 ? 1.4 * luck(3, side) : 0;
            const lean = side % 3 === 1 ? 0.5 : side % 3 ? -0.5 : 0;
            mould.corner(Math.cos(turn) * reach * strand, Math.sin(turn) * reach * strand, up + hem, Math.cos(turn - lean) * outward, Math.sin(turn - lean) * outward, upward);
        }, true);
        for (const [z, reach] of [[34.6, 8.5], [36.6, 8.3], [38.6, 8]]) mould.tube({ kind: "cloth", colour: "#d8b45e" }, ringOf(reach, z, 28), 1.15, 6);
        const gold: Skin = { kind: "cloth", colour: "#d8b45e" };
        mould.lathe(thread, 0, 0, 39, eased([[8, 0], [7, 4.4], [2.6, 8.6], [0, 9]], [0, 3, 2, 0]), 30);
        mould.ball(gold, 0, 0, 49.6, 4.3, 4.3, 3.6);
        mould.tube(gold, Array.from({ length: 21 }, (_, step): Vec => { const turn = (step / 20) * whole; return [3.5 * Math.sin(turn), 0, 56.4 - 4.6 * Math.cos(turn)]; }), 0.95, 7);
    });

export const saltBasket = (): Mould =>
    model("sumo salt", (mould) => {
        for (let leg = 0; leg < 3; leg++) { const turn = (leg / 3) * whole + 0.5; mould.tube(bamboo, [[Math.cos(turn) * 12, Math.sin(turn) * 12, 0], [Math.cos(turn) * 6, Math.sin(turn) * 6, 14]], 1.15, 7); }
        mould.tube(bamboo, ringOf(8.4, 8, 24), 0.9, 6);
        mould.within(moved(0, 0, 11), () => {
            woven(mould, 23, 23, 9, 1.24);
            mould.blob({ kind: "sand", colour: "#efe3cf" }, 0, 0, 8, 12.6, 12.6, 6.6, 0.13, 3, 1.5, 30);
            for (let grain = 0; grain < 16; grain++) mould.ball({ kind: "sand", colour: "#efe3cf" }, Math.cos(grain * 2.4) * (11 + 5 * luck(grain, 2)), Math.sin(grain * 2.4) * (11 + 5 * luck(grain, 3)), grain % 3 ? 9.6 : -10.8, 0.7);
            mould.within(placed(moved(3, 2, 14.6), spun(0.7), spun(-0.42, 1)), () => { mould.lathe(cedar, 0, 0, 0, eased([[0, 0.4], [4, 0], [4.6, 4], [3.8, 4], [3.2, 1.2], [0, 1.2]], [0, 0.8, 0.4, 0.4, 0.6, 0]), 18); mould.tube(cedar, [[4, 0, 3], [21, 0, 3.6]], 0.85, 6); });
        });
    });

export const waterTub = (): Mould =>
    model("sumo tub", (mould) => {
        for (const end of [-1, 1]) mould.box(cedar, 0, end * 7, 0, 25, 4.4, 5, 0.9);
        mould.weave(42, 2, (side, row) => {
            const turn = (side / 42) * whole;
            const reach = mix(12.4, 14.2, row) - (side % 3 === 0 ? 0.6 : 0);
            mould.wear({ kind: "wood", colour: of(["#b98a55", "#c79a62", "#ad8049"], Math.floor(side / 3)), along: 2 });
            mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach, mix(5, 20, row), Math.cos(turn), Math.sin(turn), -0.12);
        }, true);
        for (const [z, reach] of [[8.4, 13], [15.6, 13.9]]) mould.tube(bamboo, ringOf(reach, z, 32), 0.95, 6);
        mould.lathe({ kind: "wood", colour: "#a4773f" }, 0, 0, 20, eased([[14.3, 0], [14.2, 0.5], [12.6, 0.5], [12.4, -4]], [0, 0.3, 0.3, 0]), 42);
        mould.lathe({ kind: "water", colour: "#5f9aa6" }, 0, 0, 17.4, [[0, 0, 0, 1], [12.8, 0, 0, 1]], 34);
        mould.within(placed(moved(-4, 3, 21), spun(-0.5)), () => { mould.lathe({ ...cedar, colour: "#cfa264" }, 0, 0, -1.4, eased([[0, 0], [4.4, 0], [4.8, 5.6], [4, 5.6], [3.8, 1], [0, 1]], [0, 0.6, 0.3, 0.3, 0.5, 0]), 20); mould.lathe({ kind: "water", colour: "#6fa9b2" }, 0, 0, 2.6, [[0, 0, 0, 1], [4, 0, 0, 1]], 16); mould.tube(bamboo, [[4.4, 0, 2.6], [27, 0, 1]], 0.85, 7); });
    });

const cup = (mould: Mould, x: number, y: number, z: number, colour: string): void => {
    mould.lathe(gloss(colour), x, y, z, eased([[0, 0], [1.5, 0], [2.3, 3.6], [1.9, 3.6], [1.6, 2.4]], [0, 0.4, 0.2, 0.2, 0], 2), 14);
    mould.lathe(gloss("#8f9a4c"), x, y, z + 2.7, [[0, 0, 0, 1], [1.9, 0, 0, 1]], 12);
};
const flask = (mould: Mould, x: number, y: number, z: number, colour: string): void => mould.lathe(gloss(colour), x, y, z, eased([[0, 0], [2.6, 0], [3, 4], [1.3, 8], [1.9, 10.4], [1.2, 10.4]], [0, 0.6, 2, 1.4, 0.3, 0], 3), 16);
const bento = (mould: Mould, x: number, y: number, z: number, turn: number, kind: number): void =>
    mould.within(placed(moved(x, y, z), spun(turn)), () => {
        const box = kind % 2 ? wine : black;
        mould.box(box, 0, 0, 0, 15, 11, 1.4, 0.5);
        for (const side of [-1, 1]) { mould.box(box, side * 7.1, 0, 0, 1, 11, 3.6, 0.4); mould.box(box, 0, side * 5.1, 0, 15, 1, 3.6, 0.4); }
        mould.box(box, 0.6, 0, 0.6, 0.7, 10, 2.8, 0.3);
        mould.blob(clay("#efe4cf"), -3.4, 0, 1.8, 3.4, 4.2, 1.7, 0.1, kind + 1, 2, 16);
        mould.ball(gloss("#a8352f"), -3.4, 0, 3.4, 1.05);
        if (kind % 3) for (const row of [0, 1, 2]) mould.box(clay(row % 2 ? "#e0a83e" : "#edbd55"), 2.7, row * 2.6 - 2.6, 1.2, 2.8, 2.1, 1.9, 0.6);
        else for (const row of [0, 1]) mould.within(placed(moved(3, row * 3.8 - 2.2, 2.4), spun(0.5 - row * 0.3)), () => mould.tube(gloss("#cf7043"), curve([-1.6, 1, 0], [2.4, 1.6, 0.6], [1, -1.8, 0], 6), (share) => 1.2 - 0.6 * share, 7));
        for (let leaf = 0; leaf < 3; leaf++) mould.blob(clay(of(["#7d9a48", "#6b8a40", "#92a850"], leaf)), 5.7, leaf * 2.8 - 2.8, 2.2, 1.1, 1.4, 1.1, 0.3, leaf + kind, 3, 8);
    });
const skewer = (mould: Mould, x: number, y: number, z: number, turn: number): void => mould.within(placed(moved(x, y, z), spun(turn)), () => { mould.tube(bamboo, [[-5, 0, 0], [5.4, 0, 0]], 0.3, 4); for (const [ball, tone] of ["#d99aa0", "#ece0c8", "#8fa65a"].entries()) mould.ball(gloss(tone), ball * 2.5 - 3.4, 0, 0, 1.4); });

export const feast = (variant: number): Mould =>
    model(`sumo feast${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const isRound = kind === 3;
        const top: Skin = kind % 2 ? { kind: "wood", colour: "#8a5630" } : wine;
        if (isRound) { mould.lathe(top, 0, 0, 7.4, eased([[0, 0], [20, 0], [20.6, 1.4], [19.6, 2.4], [0, 2.4]], [0, 0.6, 0.6, 0.6, 0]), 44); for (let leg = 0; leg < 4; leg++) mould.within(spun(leg * (Math.PI / 2) + 0.6), () => mould.box(top, 13, 0, 0, 3, 6, 7.6, 0.9)); }
        else { mould.box(top, 0, 0, 7.4, 45, 25, 2.4, 0.9); mould.box(kind % 2 ? top : black, 0, 0, 6, 42, 22, 1.8, 0.4); for (const side of [-1, 1]) for (const end of [-1, 1]) mould.box(top, side * 18.6, end * 8.6, 0, 3.6, 3.6, 6.6, 1); }
        const z = 9.8;
        const pot = (x: number, y: number, tone: string) => {
            mould.lathe(gloss(tone), x, y, z, eased([[0, 0], [3.4, 0], [5, 3.4], [3.4, 6.6], [0, 7.2]], [0, 1, 2.4, 2, 0]), 24);
            mould.ball(gloss(tone), x, y, z + 7.8, 1);
            mould.tube(gloss(tone), [[x + 4.4, y, z + 3], [x + 7, y, z + 4], [x + 8, y, z + 6.4]], (share) => 1.1 - 0.4 * share, 7);
            mould.tube(bamboo, Array.from({ length: 9 }, (_, step): Vec => [x - Math.cos((step / 8) * Math.PI) * 3.6, y, z + 5.6 + Math.sin((step / 8) * Math.PI) * 5]), 0.5, 5);
        };
        if (kind === 0) { bento(mould, -11, -2, z, 0.12, 1); bento(mould, 10, 1.6, z, -0.16, 2); cup(mould, 0, -7.6, z, "#6f8a94"); cup(mould, 0.6, 7.2, z, "#c98f52"); cup(mould, -19, 7.6, z, "#6f8a94"); }
        else if (kind === 1) {
            pot(-8, -3, "#4e6660");
            mould.lathe(gloss("#5c7f8a"), 9, 1, z, eased([[0, 0], [5, 0], [7.4, 1.4], [0, 0.9]], [0, 0.4, 0.3, 0]), 26);
            for (const [place, turn] of [0.35, 0.5, 0.2].entries()) skewer(mould, 9 + place * 0.3, place * 2.8 - 1.8, z + 2.2, turn);
            for (const [x, y, tone] of [[-18, 6, "#d6b78a"], [-1, 8, "#5c7f8a"], [18, -8, "#d6b78a"]] as const) cup(mould, x, y, z, tone);
        } else if (kind === 2) {
            for (const [x, y, tone] of [[-15, -5, "#e2d2b2"], [-9, -7, "#6f8a94"]] as const) flask(mould, x, y, z, tone);
            mould.lathe(black, 8, 0, z, eased([[0, 0], [8, 0], [8.6, 1], [0, 1]], [0, 0.4, 0.3, 0]), 28);
            for (let roll = 0; roll < 7; roll++) { const [turn, far] = [roll * 1.05, roll ? 5.2 : 0]; const [x, y] = [8 + Math.cos(turn) * far, Math.sin(turn) * far]; mould.lathe(clay("#2f3a33"), x, y, z + 1, eased([[0, 0], [1.8, 0], [1.8, 2.4], [0, 2.4]], 0.3, 2), 12); mould.lathe(clay("#efe4cf"), x, y, z + 3.3, eased([[0, 0], [1.45, 0], [0, 0.4]], 0.2, 2), 10); mould.ball(clay(roll % 2 ? "#d9704a" : "#8aa552"), x, y, z + 3.6, 0.6, 0.6, 0.4); }
            for (const [x, y] of [[-17, 6], [-6, 7], [19, 7]]) mould.lathe(gloss("#e2d2b2"), x, y, z, eased([[0, 0], [1, 0], [2, 1.6], [1.6, 1.6], [0, 0.9]], [0, 0.3, 0.2, 0.2, 0], 2), 12);
        } else if (kind === 3) {
            mould.lathe(clay("#6d5b52"), 0, 0, z, eased([[0, 0], [6, 0], [6.6, 3], [0, 3]], [0, 0.6, 0.5, 0]), 26);
            mould.lathe(gloss("#5a4038"), 0, 0, z + 2.8, eased([[0, 0], [6, 0], [9.6, 4], [9.6, 5.4], [8.6, 5.4], [8, 3.6]], [0, 1.4, 1, 0.4, 0.4, 0]), 32);
            mould.lathe(gloss("#c98d4a"), 0, 0, z + 7.2, [[0, 0, 0, 1], [8.8, 0, 0, 1]], 26);
            for (let bit = 0; bit < 13; bit++) { const [turn, far] = [bit * 2.4, 2 + 5.2 * Math.sqrt(bit / 13)]; mould.blob(clay(of(["#7d9a48", "#e6d8bc", "#d9803f", "#8a5b3c", "#92a850"], bit)), Math.cos(turn) * far, Math.sin(turn) * far, z + 7.6, 1.7, 1.5, 1, 0.2, bit, 2, 9); }
            for (let bowl = 0; bowl < 4; bowl++) { const turn = bowl * 1.6 + 0.5; mould.lathe(bowl % 2 ? wine : black, Math.cos(turn) * 15, Math.sin(turn) * 14, z, eased([[0, 0], [1.6, 0], [3.3, 2.4], [2.8, 2.4], [0, 1]], [0, 0.4, 0.2, 0.3, 0], 2), 16); }
        } else {
            bento(mould, 11, -1, z, 0.2, 3);
            mould.within(moved(-10, -1, z), () => woven(mould, 13, 13, 4, 1.24));
            for (const [x, y, up] of [[-12.6, -3, 0], [-7.4, -2.6, 0], [-10, 2, 0], [-10, -1.4, 2.6]]) { mould.ball(gloss("#dd8430"), x, y, z + 3.4 + up, 2.6, 2.6, 2.2); mould.ball(clay("#64803f"), x, y, z + 5.6 + up, 0.5); }
            cup(mould, 1, 8, z, "#c98f52");
            cup(mould, -1, -9, z, "#6f8a94");
        }
    });

export const crestLantern = (variant: number): Mould =>
    model(`sumo lantern${variant % 6}`, (mould) => {
        const [reach, high, bend] = of([[12, 36, 0.16], [15.4, 27, 0.55], [8.6, 42, 0.1]] as const, variant);
        const paper: Skin = { kind: "glow", colour: "#ffffff", tint: 1, glow: 0.26 };
        const ribs = Math.round(high / 2.7);
        const at = (share: number) => reach * (1 - bend * Math.abs(share * 2 - 1) ** 2.4);
        mould.lathe(paper, 0, 0, 10, Array.from({ length: ribs * 2 + 1 }, (_, ring) => { const share = ring / (ribs * 2); return [at(share) - (ring % 2 ? 0 : 0.5), share * high, 1, ring % 2 ? 0 : (share - 0.5) * 1.6] as const; }), 34);
        for (const [z, over] of [[8, 0], [10 + high - 1.4, 1]]) { mould.lathe(black, 0, 0, z, eased([[0, 0], [at(over) * 0.8, 0], [at(over) * 0.86, 3.4], [0, 3.4]], [0, 0.8, 0.8, 0]), 26); mould.tube(brass, ringOf(at(over) * 0.84, z + 1.7, 26), 0.6, 5); }
        mould.within(placed(moved(0, reach * 0.8, 10 + high * 0.6), spun(-Math.PI / 2 + bend * 0.4, 0)), () => crest(mould, { kind: "painted", colour: "#ffffff", tint: 2 }, variant, reach * 0.56, reach * 0.07, reach * 0.15));
        mould.tube(twine, [[0, 0, 8], [0, 0, 5]], 0.8, 6);
        mould.lathe({ kind: "cloth", colour: "#ffffff", tint: 2 }, 0, 0, -3, eased([[0, 0.6], [2.3, 0], [1.4, 7], [0, 8]], [0, 0.4, 1, 0]), 12);
        mould.within(placed(moved(0, 0, high + 14.2), spun(Math.PI / 2, 0)), () => mould.tube(iron, ringOf(2.4, 0, 12), 0.6, 5));
    });
export const lanternHigh = (variant: number): number => of([36, 27, 42], variant) + 16;

export const floorLantern = (variant: number): Mould =>
    model(`sumo andon${variant % 2}`, (mould) => {
        const paper: Skin = { kind: "glow", colour: "#ffe3b0", glow: 0.34 };
        const dark: Skin = { kind: "wood", colour: "#5a3826", along: 2 };
        if (variant % 2) {
            mould.lathe(black, 0, 0, 0, eased([[0, 0], [9, 0], [9, 2], [0, 2]], [0, 0.8, 0.8, 0]), 26);
            mould.lathe(paper, 0, 0, 5, eased([[7.4, 0], [8, 12], [7.4, 24]], [0, 12, 0], 6), 26);
            for (const z of [4.6, 28.6]) mould.tube(dark, ringOf(7.8, z, 24), 0.9, 6);
            for (let rib = 0; rib < 6; rib++) mould.tube(dark, [[Math.cos(rib * 1.05) * 8, Math.sin(rib * 1.05) * 8, 1], [Math.cos(rib * 1.05) * 8.7, Math.sin(rib * 1.05) * 8.7, 16], [Math.cos(rib * 1.05) * 8, Math.sin(rib * 1.05) * 8, 29]], 0.62, 5);
        } else {
            mould.box(dark, 0, 0, 0, 17, 17, 2.4, 0.7);
            mould.box(paper, 0, 0, 5, 13, 13, 27, 0.8);
            for (const side of [-1, 1]) for (const end of [-1, 1]) mould.box(dark, side * 6.8, end * 6.8, 0, 1.8, 1.8, 35, 0.5);
            for (const z of [4, 18, 31]) for (const side of [-1, 1]) { mould.box(dark, 0, side * 6.8, z, 14, 1.3, 1.5, 0.4); mould.box(dark, side * 6.8, 0, z, 1.3, 14, 1.5, 0.4); }
        }
    });

export const roundFan = (variant: number): Wanted => {
    const [ground, mark, kind] = of([["#e4c48e", "#8e3b34", 4], ["#4d6178", "#e6d6b6", 2], ["#c98a3e", "#f0e2c4", 1]] as const, variant);
    return flatToy(`sumo fan${variant % 3}`, [60, 90, 0, 0], (mould) => {
        mould.tube(bamboo, [[0, 4, 0], [0, -13, 0.6]], 1.05, 7);
        mould.slab({ kind: "paper", colour: ground }, [Array.from({ length: 40 }, (_, step): Flat => { const turn = (step / 40) * whole; return [Math.sign(Math.cos(turn)) * Math.abs(Math.cos(turn)) ** 0.8 * 12.4, -22 + Math.sign(Math.sin(turn)) * Math.abs(Math.sin(turn)) ** 0.8 * 11.6]; })], 0, 1.5, 0.7);
        for (let rib = -3; rib <= 3; rib++) mould.tube(bamboo, [[rib * 0.5, -10.6, 1.4], [rib * 2.6, -20, 1.7]], 0.32, 4);
        mould.within(moved(0, -23.4, 0), () => crest(mould, clay(mark), kind, 6.8, 1.4, 0.4));
    });
};

export const kimono = (build: 0 | 1): Mould =>
    model(`sumo kimono${build}`, (mould) => {
        const [wide, deep, chest, hip] = build ? [5.3, 4.5, 11.6, 3.2] : [4.6, 4, 9, 3];
        const edge: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
        for (const side of [-1, 1]) mould.tube(edge, [[side * 1.6, -deep * 0.7, chest + 5], [side * wide * 0.56, 0, chest + 5], [side * wide * 0.42, deep * 0.78, chest + 2.6], [side * -0.8, deep * 1.05, chest - 1.6]], 0.95, 6);
        mould.lathe({ kind: "cloth", colour: "#ffffff", tint: 2 }, 0, 0.3, hip + 1.6, eased([[wide * 1.02, 0], [wide * 1.17, 0.4], [wide * 1.17, 3.8], [wide * 1, 4.2]], 0.5).map(([reach, up, outward, upward]) => [reach, up, outward, upward] as const), 26);
        for (const side of [-1, 1]) mould.ball({ kind: "cloth", colour: "#ffffff", tint: 2 }, side * 2.4, -deep * 1.24, hip + 4, 2.8, 1.8, 2.6);
        mould.ball({ kind: "cloth", colour: "#ffffff", tint: 2 }, 0, -deep * 1.36, hip + 4, 1.4, 1.4, 1.6);
    });

export const wrestler = (variant: number): Mould =>
    model(`sumo wrestler${variant % 2}`, (mould) => {
        const [skin, belt, hair] = [clay(variant % 2 ? "#d49b6c" : "#e8b48c"), variant % 2 ? "#4c5a48" : "#5b3f66", clay("#2f272b")];
        const thigh = both((side) => limb([[side * 6, 0, 6], [side * 17, 7, 5], [side * 6, 15, 3.6]], 6.2, 3.6, 2));
        const arm = both((side) => limb([[side * 11, -1, 24], [side * 16.6, 3, 15.6], [side * 14, 9.6, 9.6]], 4.3, 3, 1.6));
        sculpt(mould, skin, 1.5, [egg(0, 2, 11, 12.4, 11, 9.4), egg(0, -0.4, 20.6, 11.6, 8.6, 7.4, 4), ...both((side) => [egg(side * 5, 5.4, 19.6, 5, 3.6, 4, 2)]), egg(0, 0.4, 28, 5, 4.6, 4), ...thigh, ...arm]);
        mould.lathe({ kind: "cloth", colour: belt }, 0, 1.4, 5.2, eased([[10.6, 0], [13.2, 0.6], [13.4, 4.6], [11.4, 5.4]], 0.9), 34);
        mould.within(moved(0, 12.4, 1.2), () => { mould.box({ kind: "cloth", colour: belt }, 0, 0, 0, 7, 3, 9, 1.2); for (const at of [-1, 0, 1]) mould.tube({ kind: "cloth", colour: "#d8b45e" }, [[at * 2.6, 1.8, 1.6], [at * 3.4, 3.4, -0.4]], 0.4, 4); });
        const head = 35;
        sculpt(mould, skin, 1.3, [egg(0, 0.6, head, 7.4, 7, 7.2), egg(0, 7.4, head - 1.2, 1.4, 1.3, 1.2, 1), ...both((side) => [egg(side * 7.2, 0.2, head - 1, 1.4, 1.7, 2, 0.8), egg(side * 3.6, 3.6, head - 3.4, 3.6, 3.2, 3, 2)])], [{ skin: hair, grown: 0.6, lumps: [egg(0, -3.4, head + 4.4, 9.4, 7.6, 7, 1), cut(egg(0, 9, head - 2, 6.4, 5.4, 6, 1))] }]);
        sculpt(mould, hair, 1, [...limb([[0, -7.4, head + 3], [0, -6.4, head + 8.6], [0, 1.6, head + 8.4]], 2.4, 1.9, 1), egg(0, 2, head + 8.2, 3.4, 1.8, 1.2, 1)]);
        mould.within(moved(0, -6.8, head + 6), () => mould.tube({ kind: "cloth", colour: "#e9dcc2" }, ringOf(2.4, 0, 14), 0.7, 5));
        eyes(mould, [0, 0.6, head], [7.5, 7.1, 7.2], 0.4, 0.05, 0.95, Math.PI / 2);
        for (const side of [-1, 1]) mould.tube(ink, [[side * 1.7, 7.5, head + 2.4], [side * 3, 7.2, head + 3], [side * 4.4, 6.4, head + 2.7]], 0.42, 5);
        mould.tube(clay("#a4553f"), [-1, -0.5, 0, 0.5, 1].map((share): Vec => [share * 1.7, 6.9 - share * share * 0.5, head - 4 - share * share * 0.5]), 0.36, 5);
    });

export const paperScreen = ({ loose }: Diorama, from: number, to: number, y: number, z: number): void => {
    const [dark, middle, wide]: [Skin, number, number] = [{ kind: "wood", colour: "#47302a" }, (from + to) / 2, to - from];
    loose.box({ kind: "glow", colour: "#e2b173", glow: 0.12 }, middle, y - 1, z + 26, wide - 8, 2, 170, 0.4);
    loose.box({ ...cedar, colour: "#9a6238" }, middle, y, z, wide - 8, 5, 27, 1.2);
    for (const share of [0.25, 0.5, 0.75]) loose.box(dark, mix(from, to, share), y + 1, z + 26, 2.2, 2.6, 170, 0.5);
    for (let bar = 0; bar < 6; bar++) loose.box(dark, middle, y + 1, z + 48 + bar * 26, wide - 8, 2.6, 2.2, 0.5);
};

const straws = ["#a89a6c", "#a09266", "#b0a276", "#a4976e"];
const mat = (wide: number, deep: number, tone: string, trim: string): Mould =>
    model(`sumo mat ${Math.round(wide)} ${Math.round(deep)} ${trim} ${tone}`, (mould) => {
        mould.box({ kind: "cloth", colour: tone }, 0, 0, 0, wide - 1.4, deep - 1.4, 4, 1.1);
        for (const side of [-1, 1]) wide > deep ? mould.box({ kind: "cloth", colour: trim }, 0, side * (deep / 2 - 2.8), 0.4, wide - 1.8, 3.2, 4.1, 0.6) : mould.box({ kind: "cloth", colour: trim }, side * (wide / 2 - 2.8), 0, 0.4, 3.2, deep - 1.8, 4.1, 0.6);
    });
export const matDeck = (toys: Diorama, [from, first, to, last]: readonly [left: number, top: number, right: number, bottom: number], z: number, low: number, { trim, isAcross = false, seed = 1 }: { trim: string; isAcross?: boolean; seed?: number }): void => {
    const [wide, deep, middle, centre] = [to - from, last - first, (from + to) / 2, (first + last) / 2];
    toys.loose.box({ kind: "wood", colour: "#5d3a27" }, middle, centre, low, wide - 10, deep - 10, z - low - 5, 1);
    toys.loose.box({ ...cedar, colour: "#9a6238" }, middle, centre, z - 9, wide + 6, deep + 6, 6, 1.6);
    for (let post = 0; from + 24 + post * 74 < to; post++) toys.loose.box({ kind: "wood", colour: "#47302a" }, from + 24 + post * 74 + 16 * luck(seed, post), last - 3, low, 9, 8, z - low - 8, 1.2);
    const [columns, rows] = isAcross ? [Math.round(wide / 104), Math.round(deep / 41)] : [Math.round(wide / 53), Math.round(deep / 82)];
    const [across, down] = [wide / columns, deep / rows];
    for (let row = 0; row < rows; row++) for (let column = 0; column <= columns; column++) {
        const shift = isAcross && row % 2 ? -0.5 : 0;
        const [start, end] = [Math.max(0, column + shift), Math.min(columns, column + 1 + shift)];
        if (end - start > 0.1) toys.copy(mat((end - start) * across, down, of(straws, Math.floor(luck(seed + row, column * 1.7) * 4)), trim), moved(from + ((start + end) / 2) * across, first + (row + 0.5) * down, z - 4));
    }
};

export const sandals = (seed: number): Mould =>
    model(`sumo sandals${seed % 7}`, (mould) => {
        const kind = seed % 7;
        for (const side of [-1, 1]) mould.within(placed(moved(side * 6, 6 * luck(kind, 2 + side)), spun((luck(kind, 5) - 0.5) * 0.7 + side * 0.08)), () => {
            mould.box(clay(of(["#a8783f", "#5a3f38", "#8b6b4a", "#6d3f3a"], kind)), 0, 0, 0, 7.6, 15, 3.4, 1.4);
            mould.tube({ kind: "cloth", colour: of(["#8a3a30", "#d9c08a", "#4a5b74"], kind) }, [[-3, 3, 3], [0, -3.4, 5.4], [3, 3, 3]], 0.9, 5);
        });
    });

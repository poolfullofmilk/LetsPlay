import { both, clay, egg, eyes, limb, sculpt } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import type { Look } from "./Folk.ts";
import { crowd, handOf, hatted, person } from "./Folk.ts";
import { umbrella } from "./Indoors.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

export const gilt: Skin = { kind: "metal", colour: "#dba63f" };
export const crimson: Skin = { kind: "enamel", colour: "#96262f" };

const elephant = (flap: number): Mould =>
    model(`circus elephant ${flap}`, (mould) => {
        const hide = clay("#8b8a9b");
        sculpt(mould, hide, 2.2, [
            egg(0, -6, 36, 20, 17, 20),
            egg(0, 4, 48, 14, 11, 11, 4),
            ...both((side) => [egg(side * 9, 8, 33, 8.5, 8.5, 9, 4)]),
            ...limb([[0, 12, 36], [0, 23, 27], [1, 28, 15], [5, 31, 6], [12, 33, 4], [17, 33, 9]], 8.6, 3.8, 3),
        ]);
        for (const side of [-1, 1]) {
            mould.within(placed(moved(side * 14, -6, 42), spun(-side * (0.2 + 0.34 * flap))), () => {
                mould.ball(hide, side * 17, 0, -2, 18, 4, 21);
                mould.ball(clay("#b78c98"), side * 17, 2.4, -2, 13, 2.8, 15.6);
            });
            mould.tube(clay("#f1e4c6"), [[side * 8, 14, 27], [side * 10, 24, 22], [side * 10, 31, 25]], (share) => 2.4 - 1.5 * share, 8);
        }
        eyes(mould, [0, 1, 42], [15.6, 14.6, 14], 0.66, 0.12, 2, Math.PI / 2);
        mould.tube({ kind: "cloth", colour: "#a8322c" }, Array.from({ length: 13 }, (_, spot): Vec => { const turn = (spot / 12) * Math.PI; return [Math.cos(turn) * 17, 3 + Math.sin(turn) * 12, 52 + Math.sin(turn) * 3]; }), 2.2, 7);
        mould.ball(gilt, 0, 16, 55, 4, 2, 5);
        mould.within(placed(moved(-3, -1, 60), spun(-0.2, 1), sized(1.3)), () => hatted(mould, "top", { kind: "felt", colour: "#2c6f6a" }, 1));
    });

const wheel = (mould: Mould, reach: number): void => {
    mould.lathe(crimson, 0, 0, -2, eased([[reach * 0.8, 0], [reach, 0], [reach, 4], [reach * 0.8, 4], [reach * 0.8, 0]], 0.8), 32);
    for (let spoke = 0; spoke < 5; spoke++) mould.within(spun((spoke / 5) * Math.PI), () => mould.box(gilt, 0, 0, -1, reach * 1.7, 2.4, 2, 0.8));
    mould.lathe(gilt, 0, 0, -3, eased([[0, 0], [reach * 0.24, 0], [reach * 0.18, 6], [0, 7]], 0.8), 16);
};
const flyer: Look = { shirt: "#2f6f9a", trousers: "#2f6f9a", head: "hard", hat: "#e9dcc0", arms: "cheer", skin: "#e9b68c", up: -0.3 };
const cannon = (): Mould =>
    model("circus cannon", (mould) => {
        for (const side of [-1, 1]) mould.within(placed(moved(side * 21, -6, 19), spun((side * Math.PI) / 2, 1)), () => wheel(mould, 19));
        mould.box(crimson, 0, -10, 13, 34, 40, 7, 3);
        mould.within(placed(moved(0, -6, 30), spun(-0.86, 0)), () => {
            mould.lathe(gilt, 0, 0, -26, eased([[0, -6], [9, -4], [16, 4], [17, 24], [14, 56], [14, 70], [19, 76], [19, 83], [14.4, 83], [12.6, 74], [0, 66]], [0, 3, 6, 10, 4, 2, 2, 1.6, 1, 2, 0]), 34);
            for (const [up, reach] of [[-16, 17.4], [0, 17.2], [20, 15.6]]) mould.lathe(crimson, 0, 0, up, eased([[reach - 3, 0], [reach + 0.8, 0], [reach + 0.8, 5], [reach - 3, 5]], 1), 34);
        });
    });
export const cannonShow = (toys: Diorama, x: number, y: number, z: number, turn: number, size = 1): void => {
    const frame = placed(moved(x, y, z), sized(size, size * toys.squash, size * toys.squash), spun(turn));
    toys.copy(cannon(), frame);
    toys.copy(person(flyer), placed(frame, moved(0, -6, 30), spun(-0.86, 0), moved(0, 0, 42), spun(2.7)));
};

export const popcorn = (): Mould =>
    model("circus popcorn", (mould) => {
        mould.box({ kind: "paper", colour: "#efe2c4" }, 0, 0, 0, 7, 6, 9, 0.6);
        for (const side of [-1, 1]) for (const across of [-2, 2]) mould.box({ kind: "paper", colour: "#b8342e" }, across, side * 2.8, 0, 1.8, 1, 8.8, 0.3);
        mould.blob({ kind: "cotton", colour: "#f3dc94" }, 0, 0, 9.4, 4.4, 4, 2.8, 0.3, 3, 1.6, 12);
    });

export const snackSeller = (toys: Diorama, x: number, y: number, z: number, turn: number, size = 1.3): void => {
    crowd(toys, [[x, y, z, turn]], { size, seed: 3, up: 0.1, arms: ["carry"], wears: ["trousers"], builds: [1], heads: ["cap"], hats: ["#a02c33"], shirts: ["#d2bd94"] });
    toys.loose.within(placed(moved(x, y, z), sized(size, size * toys.squash, size * toys.squash), spun(turn)), () => {
        toys.loose.box(crimson, 0, 13, 15, 27, 13, 3, 1.2);
        for (const side of [-1, 1]) toys.loose.tube({ kind: "cloth", colour: "#d9c49a" }, [[side * 12, 13, 17], [side * 5, 3, 24.6]], 0.6, 6);
        for (let box = 0; box < 5; box++) toys.copy(popcorn(), placed(moved(-9 + (box % 3) * 9, 10 + Math.floor(box / 3) * 6, 17.6), spun(box * 0.4 - 0.7), sized(0.82)));
    });
};

export interface FromBehind {
    hair: string;
    shirt: string;
    skin?: string;
    wide?: number;
    style?: "short" | "bun" | "pigtails" | "ponytail" | "bowler";
    hat?: string;
    arms?: "lap" | "cheer" | "wave";
}
export const handBehind = (side: 1 | -1, wide = 1): Vec => [side * 9.6 * wide, 1.6, 26];
export const fromBehind = (look: FromBehind): Mould =>
    model(`circus from behind ${JSON.stringify(look)}`, (mould) => {
        const { hair, shirt, skin = "#ecb98f", wide = 1, style = "short", hat = "#74594a", arms = "lap" } = look;
        const [cloth, flesh, locks]: Skin[] = [{ kind: "cloth", colour: shirt }, clay(skin), clay(hair)];
        mould.within(sized(wide, 0.78 * wide, 1), () => mould.lathe(cloth, 0, 0, 0, eased([[0, 0], [7.4, 0], [7.2, 8], [6.2, 14], [2.6, 16.6], [0, 17]], [0, 1, 6, 4.6, 1, 0], 5), 40));
        for (const side of [-1, 1] as const) {
            const isUp = arms === "cheer" || (arms === "wave" && side > 0);
            const hand: Vec = isUp ? handBehind(side, wide) : [side * 5.4, 8, 4.6];
            mould.tube(cloth, isUp ? [[side * 5 * wide, 0, 12.6], [side * 8.4 * wide, 0.6, 16.4], [side * 9.4 * wide, 1.2, 21.6]] : [[side * 5 * wide, 0, 12.6], [side * 8.2 * wide, 1, 8], [side * 7 * wide, 5, 5]], 2.4, 16);
            mould.ball(flesh, ...hand, 2.3);
            mould.ball(flesh, side * 7, 0.6, 22.6, 1.4, 1.6, 2);
        }
        mould.lathe(flesh, 0, 0, 15.4, [[2.7, 0, 1, 0], [2.7, 5, 1, 0]], 20);
        mould.ball(flesh, 0, 0.6, 23.4, 7, 6.7, 6.8);
        mould.blob(locks, 0, -0.7, 24.4, 7.6, 7, 7.1, 0.05, hair.length + wide * 7, 3, 44);
        if (style === "bun") { mould.blob(locks, 0, -1.6, 32.6, 3.8, 3.6, 3.4, 0.08, 3, 3, 26); mould.ball(clay("#d9b04c"), 0, -1.2, 30.8, 2.9, 2.8, 1); }
        else if (style === "pigtails") for (const side of [-1, 1]) { mould.ball(clay("#d5534a"), side * 7.8, -1.4, 26.6, 1.7); mould.blob(locks, side * 9.8, -1.8, 22.6, 2.8, 2.7, 5, 0.1, side + 5, 2.4, 24); }
        else if (style === "ponytail") { mould.ball(clay("#5b8fb8"), 0, -7.4, 28.6, 2.2, 2, 2.2); mould.tube(locks, [[0, -7.6, 28.6], [0.4, -9.8, 28], [0.8, -11.2, 25.4], [0.7, -11.4, 21.6], [0.1, -10.6, 18]], (share) => 0.7 + 1.9 * Math.sin((0.16 + 0.78 * share) * Math.PI), 16); }
        else if (style === "bowler") mould.within(moved(0, -0.4, 24.6), () => hatted(mould, "bowler", { kind: "felt", colour: hat }, 1.5));
    });

export const podium = (high: number): Mould =>
    model(`circus podium ${high}`, (mould) => {
        mould.lathe({ kind: "enamel", colour: "#23486e" }, 0, 0, 0, eased([[62, 0], [58, high], [0, high]], [1, 2, 0]), 48);
        for (const [reach, up] of [[62, 0], [58.6, high - 3]]) mould.lathe(gilt, 0, 0, up, eased([[reach - 3, 0], [reach + 1, 0], [reach + 1, 4], [reach - 3, 4]], 1.4), 48);
        for (let star = 0; star < 16; star++) mould.within(placed(spun((star / 16) * whole), moved(60.4, 0, high / 2 + 1), spun(Math.PI / 2), spun(Math.PI / 2, 0)), () => mould.slab(gilt, [Array.from({ length: 10 }, (_, point): Flat => { const reach = point % 2 ? 4.2 : 9.4; return [Math.sin(point * 0.6283) * reach, Math.cos(point * 0.6283) * reach]; })], 0, 1.6, 0.5));
    });
export const fenceBlock = (): Mould =>
    model("circus fence", (mould) => {
        mould.box({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 0, 49, 15, 27, 5);
        mould.box({ kind: "felt", colour: "#ffffff", tint: 2 }, 0, 0, 24, 50, 18, 6, 2.8);
    });

const dancer: Look = { wears: "dress", shirt: "#2f8f88", short: true, head: "bun", hair: "#4a2f26", arms: "wave", skin: "#eab78f", shoes: "#e9dcc0", up: 0.1 };
export const tilted = (toys: Diorama, lay: () => void): void => {
    const kept = toys.squash;
    toys.squash = 1;
    toys.loose.within(placed(sized(1, kept, kept), spun(0.319, 0)), lay);
    toys.squash = kept;
};
export const ropeWalker: Wanted = {
    key: "circus walker", box: [65, 83, 35.5, 17.5], floats: true,
    build: (toys) => tilted(toys, () => {
        const [x, y, z] = handOf(dancer, 1);
        toys.copy(person(dancer), sized(1.15));
        toys.copy(umbrella(1), placed(sized(1.15), moved(x, y, z - 4), spun(0.24, 1), sized(0.95)), "#c8432f", "#f1e2c0");
    }),
};
const master: Look = { shirt: "#a3202c", trousers: "#d8c39a", shoes: "#2b2430", head: "top", hat: "#2c2735", hair: "#3a2a26", beard: "moustache", skin: "#edb992", up: 0.06 };
export const ringmaster = (arms: "reach" | "wave" | "cheer"): Wanted => ({
    key: `circus master ${arms}`, box: [46, 73, 30.5, 2], floats: true,
    build: (toys) => tilted(toys, () => {
        const look: Look = { ...master, arms };
        toys.copy(person(look), sized(1.5));
        const [x, y, z] = handOf(look, 1);
        toys.loose.within(sized(1.5), () => toys.loose.tube({ kind: "wood", colour: "#d6b25c" }, [[x - 1.4, y, z - 3], [x + 2, y + 2, z + 12]], 0.8, 7));
    }),
});
export const elephantToy = (flap: number): Wanted => ({ key: `circus elephant ${flap}`, box: [116, 108, 28], floats: true, build: (toys) => tilted(toys, () => toys.copy(elephant(flap), sized(1.12))) });

const drum = (): Mould =>
    model("circus drum", (mould) => mould.within(placed(moved(0, 0, 21), spun(-Math.PI / 2, 0)), () => {
        mould.lathe(crimson, 0, 0, -11, eased([[17, 0], [19, 0], [19, 22], [17, 22]], 0.6), 36);
        for (const up of [-12, 9]) mould.lathe(gilt, 0, 0, up, eased([[17, 0], [20.4, 0], [20.4, 3.4], [17, 3.4]], 0.8), 36);
        for (const face of [-10.4, 10.6]) mould.lathe({ kind: "paper", colour: "#f1e4c8" }, 0, 0, face, [[0, 0, 0, face > 0 ? 1 : -1], [18, 0, 0, face > 0 ? 1 : -1]], 36);
        mould.lathe(crimson, 0, 0, 10.8, eased([[6, 0], [9, 0], [9, 0.6], [6, 0.6]], 0.2), 28);
    }));
const horn = (): Mould =>
    model("circus horn", (mould) => {
        mould.tube(gilt, [[0, 9, 27], [0, 17, 28], [0, 25, 29.4], [0, 29, 30.2]], (share) => 1.3 + 4.6 * share ** 4, 14);
        mould.tube(gilt, Array.from({ length: 13 }, (_, spot): Vec => [0, 16 + Math.cos((spot / 12) * whole) * 4.4, 24.6 + Math.sin((spot / 12) * whole) * 3.4]), 1, 6);
    });
export const bandstand = (toys: Diorama, x: number, y: number, z: number, turn: number): void => {
    const at = (side: number, ahead: number): Flat => [x + Math.cos(turn) * side - Math.sin(turn) * ahead, y + Math.sin(turn) * side + Math.cos(turn) * ahead];
    toys.put(drum(), ...at(-26, 14), { z, turn: turn + 0.1, size: 1.05 });
    for (const [player, [side, ahead, way]] of [[-30, -14, 0], [2, -24, 0.5], [34, -14, -0.6], [18, 22, -0.9]].entries()) {
        crowd(toys, [[...at(side, ahead), z, turn + way]], { seed: player * 7 + 2, size: 1.14, up: 0.05, wears: ["trousers"], builds: [player === 1 ? 2 : 1], arms: ["reach"], heads: ["peaked"], hats: ["#a02c33"], shirts: ["#a02c33"], trousers: ["#e0cda4"] });
        if (player) toys.put(horn(), ...at(side, ahead), { z, turn: turn + way, size: player === 1 ? 1.4 : 1.14 });
    }
};

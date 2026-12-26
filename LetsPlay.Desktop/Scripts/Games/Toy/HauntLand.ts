import { curve, model, roofed, walled } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { of } from "./Outdoors.ts";
import { archway, brass, facade, luck, timber, whole } from "./Props.ts";

const slate: Skin = { kind: "painted", colour: "#56617f" };
const rock: Skin = { kind: "stone", colour: "#ffffff", tint: 1 };
const carved: Skin = { kind: "stone", colour: "#7d7788" };
const bone: Skin = { kind: "clay", colour: "#e6dcc2" };
const black: Skin = { kind: "enamel", colour: "#2f3140" };
const wine: Skin = { kind: "felt", colour: "#8a2f45" };
const socket: Skin = { kind: "clay", colour: "#2b2635" };

const earth = (mould: Mould, wide: number, deep: number, seed: number) => {
    mould.blob({ kind: "foliage", colour: "#5f8a5a" }, 0, 5, -1, wide, deep, 4.4, 0.24, seed, 1.4, 20);
    for (let blade = 0; blade < 9; blade++) {
        const [x, turn] = [(luck(seed, blade) - 0.5) * wide * 1.9, luck(seed + 1, blade) * whole];
        mould.tube({ kind: "grass", colour: blade % 2 ? "#6f9a5c" : "#4f7a4e" }, [[x, 9 + 5 * luck(seed + 2, blade), 0], [x + Math.cos(turn) * 3, 10 + 5 * luck(seed + 2, blade), 8 + 5 * luck(seed + 3, blade)]], (share) => 1.3 - share, 5);
    }
};
const headstones: readonly ((mould: Mould) => void)[] = [
    (mould) => {
        mould.slab(rock, [[[-13, 0], [-13, -24], ...Array.from({ length: 9 }, (_, step): Flat => [-Math.cos((step / 8) * Math.PI) * 13, -25 - Math.sin((step / 8) * Math.PI) * 12]), [13, -24], [13, 0]]], -4, 8, 2);
        for (const [y, wide] of [[-25, 12], [-19, 15], [-13, 10]] as const) mould.box(carved, 0, y, 3.4, wide, 2, 1.2, 0.5);
    },
    (mould) => {
        mould.box(rock, 0, -5, -6, 24, 10, 12, 2);
        mould.box(rock, 0, -26, -3.4, 8, 36, 7, 2);
        mould.box(rock, 0, -31, -3, 25, 7.6, 6.4, 2);
        mould.within(moved(0, -31, 2.6), () => mould.lathe(rock, 0, 0, 0, [[7, 0, 1, 0], [9, 0.8, 1, 1], [9.4, 0, 1, 0]], 20));
    },
    (mould) => {
        mould.slab(rock, [[[-14, 0], [-12, -30], [-5, -37], [0, -45], [5, -37], [12, -30], [14, 0]]], -4.4, 8.8, 2);
        mould.ball(bone, 0, -28, 4, 5, 5.4, 2.4);
        for (const side of [-1, 1]) mould.ball(socket, side * 1.9, -28.4, 6, 1.4, 1.6, 0.8);
        mould.box(carved, 0, -15, 3.8, 15, 2, 1.2, 0.5);
        mould.box(carved, 0, -10, 3.8, 11, 2, 1.2, 0.5);
    },
    (mould) => {
        mould.slab(rock, [[[-13, 0], [-13, -17], [-7, -23], [-2, -18], [4, -27], [13, -21], [13, 0]]], -4, 8, 1.6);
        mould.within(placed(moved(17, 0, 8), spun(0.5)), () => mould.box(rock, 0, -4, -3, 14, 8, 7, 2));
        mould.box(carved, -2, -10, 3.4, 14, 2, 1.2, 0.5);
    },
    (mould) => {
        mould.box(rock, 0, -6, -9, 26, 12, 18, 2);
        mould.within(placed(moved(0, -12, 0), spun(Math.PI / 2, 0)), () => {
            mould.lathe(rock, 0, 0, 0, eased([[0, 0], [7, 0], [3, 5], [11, 15], [9, 22], [11, 24], [0, 30]], [0, 1, 3, 4, 1, 1, 0]), 20);
            mould.ball(rock, 0, 0, 31, 3);
        });
        mould.tube({ kind: "foliage", colour: "#5f8a5a" }, [[-12, -2, 9], [-7, -9, 9.6], [-10, -15, 6], [-3, -21, 9], [3, -26, 9]], (share) => 2.6 - 1.4 * share, 7);
    },
];
export const grave = (variant: number): Mould => model(`haunt grave${variant % 5}`, (mould) => {
    earth(mould, 17, 12, variant % 5);
    mould.within(spun((luck(6, variant % 5) - 0.5) * 0.24, 1), () => facade(mould, 0, 0, 0, () => headstones[variant % 5](mould)));
});

export const brokenAngel = (): Mould => model("haunt angel", (mould) => {
    earth(mould, 21, 14, 9);
    mould.box(rock, 0, 0, -1, 34, 28, 7, 1.8);
    mould.box(rock, 0, 0, 6, 26, 21, 17, 1.6);
    mould.box(rock, 0, 0, 22, 31, 25, 4, 1.4);
    mould.within(moved(0, 0, 25), () => {
        mould.lathe(rock, 0, 0, 0, eased([[0, 0], [11, 0], [8.4, 12], [6, 26], [7.4, 34], [3, 40], [0, 40]], [0, 2, 9, 6, 3, 2, 0]), 22);
        for (let fold = 0; fold < 6; fold++) mould.tube(rock, [[Math.cos(fold * 0.6 + 0.1) * 10.4, Math.sin(fold * 0.6 + 0.1) * 10.4, 0], [Math.cos(fold * 0.6 + 0.1) * 6, Math.sin(fold * 0.6 + 0.1) * 6, 25]], (share) => 2 - share, 7);
        mould.within(placed(moved(0, 1, 40), spun(0.4, 0)), () => { mould.ball(rock, 0, 1, 4.6, 5.2, 5.4, 6); mould.ball(rock, 0, -2, 6, 6, 5, 5.6); });
        for (const side of [-1, 1]) mould.tube(rock, [[side * 7, 0, 33], [side * 8.6, 5, 24], [0, 9.4, 29]], 2.5, 9);
        facade(mould, 0, -6, 31, () => {
            const wing = (feathers: number, side: 1 | -1) => { for (let feather = 0; feather < feathers; feather++) mould.within(placed(moved(side * 5, 0, 0), spun(side * (0.5 + feather * 0.21))), () => mould.within(placed(moved(0, -15 + feather * 1.4, feather * 0.3), sized(4.2, 17 - feather * 1.5, 2)), () => mould.ball(rock, 0, 0, 0, 1))); };
            wing(8, -1);
            wing(2, 1);
        });
    });
    for (const [x, y, turn] of [[25, 12, 0.7], [30, 2, 2]] as const) mould.within(placed(moved(x, y, 2), spun(turn)), () => mould.ball(rock, 0, 0, 0, 10, 3.6, 2.4));
});

export const bareTree = (variant: number): Mould => model(`haunt tree${variant % 3}`, (mould) => {
    const kind = variant % 3;
    const bark: Skin = { kind: "wood", colour: of(["#7a6a72", "#6f6472", "#83716f"], kind), along: 2 };
    const seed = kind * 7 + 2;
    const grow = ([x, y, z]: Vec, turn: number, slope: number, long: number, thick: number, depth: number, id: number) => {
        const bend = (luck(seed, id) - 0.5) * 0.9;
        const out = (far: number, aside: number): Vec => [x + Math.cos(turn + aside) * Math.cos(slope) * long * far, y + Math.sin(turn + aside) * Math.cos(slope) * long * far * 0.7, z + Math.sin(slope) * long * far];
        const way = curve([x, y, z], out(0.55, bend), out(1, bend * 0.3), 7);
        mould.tube(bark, way, (share) => thick * (1 - share * 0.44), depth > 2 ? 10 : 6);
        if (!depth) return;
        for (let limb = 0; limb < (depth > 1 ? 3 : 2); limb++) grow(way[limb ? 7 - limb : 7], turn + (limb - 1) * 1.5 + (luck(seed + 1, id * 3 + limb) - 0.5) * 1.6, slope * 0.55 + (luck(seed + 2, id * 3 + limb) - 0.2) * 0.7, long * (0.62 + 0.16 * luck(seed + 3, id + limb)), thick * 0.54, depth - 1, id * 3 + limb + 1);
    };
    for (let root = 0; root < 6; root++) mould.tube(bark, curve([0, 0, 9], [Math.cos(root * 1.05) * 8, Math.sin(root * 1.05) * 6, 1], [Math.cos(root * 1.05) * 17, Math.sin(root * 1.05) * 11, -2], 6), (share) => 4.6 * (1 - share * 0.7), 7);
    grow([0, 0, 0], kind % 2 ? 0.2 : 2.9, 1.36, 50, 8.4, 3, 1);
    mould.ball({ kind: "clay", colour: "#3a3038" }, kind % 2 ? 1 : -1.4, 7, 21, 3.6, 2.4, 5.6);
});

export const raven = (): Mould => model("haunt raven", (mould) => {
    const feathers: Skin = { kind: "enamel", colour: "#343a52" };
    mould.within(placed(moved(0, 0, 13), spun(-0.42, 1)), () => { mould.ball(feathers, 0, 0, 0, 10.4, 6.6, 6.4); mould.ball(feathers, -13, 0, 0.4, 8.6, 3.6, 1.8); });
    for (const side of [-1, 1]) mould.within(placed(moved(-2, side * 5.4, 13), spun(-0.5, 1)), () => mould.ball({ ...feathers, colour: "#2a2f45" }, 0, 0, 0, 10, 1.8, 5));
    mould.ball(feathers, 7.4, 0, 22, 5.2, 4.8, 4.8);
    mould.tube({ kind: "clay", colour: "#565a68" }, [[11, 0, 22], [18.4, 0, 20.4]], (share) => 2 - 1.7 * share, 8);
    mould.ball({ kind: "glow", colour: "#ffc45e", glow: 0.7 }, 9.6, 4, 23.4, 1.1);
    for (const side of [-1, 1]) mould.tube({ kind: "clay", colour: "#565a68" }, [[0, side * 2, 8], [1, side * 2.4, 0]], 0.8, 5);
});

export const bones = (mould: Mould, hands: readonly [left: Vec, right: Vec], hat = false): void => {
    mould.ball(bone, 0, 0, 1, 5, 3.6, 2.6);
    mould.tube(bone, [[0, -0.6, 1], [0, -1.2, 9], [0, 0, 21]], 1.2, 6);
    for (let rib = 0; rib < 4; rib++) mould.within(moved(0, 0.6, 9 + rib * 2.7), () => mould.tube(bone, Array.from({ length: 13 }, (_, step): Vec => [Math.cos((step / 12) * whole) * (4.6 + rib * 0.35), Math.sin((step / 12) * whole) * 3.3, 0]), 0.75, 5));
    for (const [at, side] of [[0, -1], [1, 1]] as const) {
        const [x, y, z] = hands[at];
        mould.ball(bone, side * 6.4, 0, 18.6, 1.7);
        mould.tube(bone, [[side * 6.4, 0, 18.6], [side * 8.4, y * 0.3, (18.6 + z) / 2 - 3], [x, y, z]], 1, 6);
        mould.ball(bone, x, y, z, 1.9);
    }
    mould.within(placed(moved(0, 1, 26.4), spun(0.24, 0)), () => {
        mould.ball(bone, 0, 0, 0, 5.8, 5.6, 5.6);
        mould.box(bone, 0, 2.4, -7.4, 6.6, 5, 4, 1.4);
        for (const side of [-1, 1]) mould.ball(socket, side * 2.2, 4.4, -0.4, 1.7, 1.6, 1.9);
        mould.ball(socket, 0, 5.4, -3, 0.8, 0.8, 1);
        for (const tooth of [-1.6, 0, 1.6]) mould.box(socket, tooth, 4.7, -6, 0.5, 0.8, 2, 0.2);
        if (hat) {
            mould.lathe(black, 0, -1, 3.4, eased([[0, 0], [8.4, 0], [8.4, 1.2], [5.4, 1.4], [5.8, 12], [0, 12]], [0, 0.5, 0.5, 0.6, 1, 0]), 22);
            mould.lathe(wine, 0, -1, 4.8, eased([[5, 0], [5.9, 0], [5.9, 2.4], [5, 2.4]], 0.4), 22);
        }
    });
};
export const openGrave = (): Mould => model("haunt open grave", (mould) => {
    mould.blob({ kind: "clay", colour: "#6b5348" }, 0, 2, -1, 24, 27, 5, 0.2, 3, 1.6, 26);
    mould.box({ kind: "clay", colour: "#2f2733" }, 0, 3, 1, 27, 36, 3.6, 3);
    mould.box({ kind: "clay", colour: "#241e2b" }, 0, 4, 2, 22, 31, 3.2, 2);
    mould.within(moved(0, 0, 3), () => bones(mould, [[-6, 8.4, 11], [6, 8.4, 11]]));
    mould.within(placed(moved(0, 9.6, 5), spun(-0.3, 0)), () => { for (const side of [-1, 1]) mould.within(placed(moved(0, 0, 0), spun(side * 0.2)), () => { mould.box({ kind: "paper", colour: "#d9cfb4" }, side * 5.4, 0, 0, 10.6, 0.8, 13, 0.3); for (let row = 0; row < 4; row++) mould.box({ kind: "paper", colour: "#7d7566" }, side * 5.4, 0.5, 2 + row * 2.6, 7.6, 0.5, 0.9, 0.2); }); });
    for (const [x, y, turn] of [[-19, 20, 0.3], [21, -12, 1.2]] as const) mould.within(placed(moved(x, y, 3), spun(turn)), () => mould.blob({ kind: "clay", colour: "#7d6252" }, 0, 0, 0, 7, 5, 4.4, 0.4, x, 2, 12));
    mould.within(placed(moved(22, 16, 2), spun(-0.24, 1)), () => { mould.post(timber, 0, 0, 6, 1.4, 28, 0.6); mould.box({ kind: "metal", colour: "#8f98a8" }, 0, 0, -2, 8, 2, 11, 1); mould.box(timber, 0, 0, 33, 8, 2.4, 2.4, 1); });
});

export const hearse = (): Mould => model("haunt hearse", (mould) => {
    for (const y of [-14, 15]) for (const [x, reach] of [[-26, 14], [25, 11]] as const) facade(mould, x, y, reach, () => {
        mould.lathe(black, 0, 0, -1.4, eased([[reach - 2.6, 0], [reach, 0], [reach, 2.8], [reach - 2.6, 2.8]], 0.8), 26);
        for (let spoke = 0; spoke < 5; spoke++) mould.within(spun(spoke * 0.6283), () => mould.box({ kind: "enamel", colour: "#7d3148" }, 0, 0, -0.8, 1.6, reach * 2 - 3, 1.6, 0.6));
        mould.ball(brass, 0, 0, 1, 2.6, 2.6, 1.8);
    });
    mould.box(black, -4, 0, 15, 76, 26, 7, 2.4);
    mould.box({ kind: "enamel", colour: "#4b3350" }, -10, 0, 21, 58, 25, 4, 1.4);
    mould.within(moved(-10, 0, 25), () => {
        mould.slab({ kind: "wood", colour: "#8a5a3c" }, [[[-22, -5], [-10, -8], [21, -5], [21, 5], [-10, 8], [-22, 5]]], 0, 9, 2);
        mould.box(brass, 2, 0, 8.6, 18, 2, 1.2, 0.5);
        mould.box(brass, -6, 0, 8.6, 2, 8, 1.2, 0.5);
    });
    for (const x of [-37, -10, 17]) for (const y of [-11, 11]) mould.tube(brass, [[x, y, 24], [x, y, 47]], 1.2, 7);
    mould.box({ kind: "glass", colour: "#7f93b8" }, -10, -11, 26, 52, 0.8, 20, 0.3);
    mould.box(black, -10, 0, 46, 62, 29, 5, 2.4);
    mould.box({ kind: "enamel", colour: "#4b3350" }, -10, 0, 50, 48, 20, 4, 2);
    for (let drop = 0; drop < 6; drop++) mould.ball(wine, -33.4 + drop * 9.4, 14.4, 46, 4.6, 1.6, 3.4);
    for (const x of [-37, 17]) for (const y of [-11, 11]) {
        mould.tube({ kind: "cotton", colour: "#4a4f6e" }, [[x, y, 50], [x, y, 58], [x - 3, y, 64]], (share) => 1.6 + 3.4 * Math.sin(share * 2.8), 9);
        mould.ball(brass, x, y, 51, 2);
    }
    mould.box(black, 29, 0, 20, 14, 24, 8, 2.4);
    mould.box(wine, 28, 0, 28, 12, 21, 3, 1.4);
    mould.box(black, 21, 0, 28, 3, 22, 14, 1.4);
    mould.within(placed(moved(28, 0, 31), sized(1.02), spun(-0.9)), () => {
        bones(mould, [[-3, 11, 9], [6, 11, 10]], true);
        mould.lathe(wine, 0, -0.4, 4, eased([[0, 0], [7.4, 0], [7, 10], [4.6, 15.4], [0, 15.4]], [0, 1, 3, 2, 0]), 18, Math.PI * 1.3);
        for (const side of [-1, 1]) mould.tube(bone, [[side * 3, 1, 1], [side * 4, 9, 2], [side * 4, 10, -8]], 1.2, 6);
    });
    mould.box(black, 40, 0, 14, 10, 20, 2.4, 1);
    for (const y of [-13, 13]) {
        mould.box({ kind: "glow", colour: "#ffc45e", glow: 0.9 }, 21, y * 1.14, 34, 5, 4, 7, 1);
        mould.lathe(black, 21, y * 1.14, 41, [[4.4, 0, 1, 0.6], [0, 4, 1, 0.6]], 4);
    }
    mould.tube(timber, [[34, 7, 13], [66, 9, 21]], 1.4, 7);
    mould.tube(timber, [[34, -7, 13], [66, -9, 21]], 1.4, 7);
});

export const bat = (flap: number) => (mould: Mould): void => {
    const [fur, skin]: [Skin, Skin] = [{ kind: "felt", colour: "#5a4a78" }, { kind: "cloth", colour: "#7b659c" }];
    for (const side of [-1, 1]) mould.within(placed(sized(side, 1, 1), spun(-flap, 1)), () => {
        mould.slab(skin, [[[2, -4], [12, -11], [24, -9], [33, 1], [26, -1], [22, 5], [16, 1], [11, 7], [6, 3], [2, 6]]], -0.7, 1.4, 0.6);
        mould.tube(fur, [[2, -3, 0.6], [12, -10, 0.8], [24, -8.4, 0.8], [32, 0, 0.4]], (share) => 1.7 - share, 6);
    });
    mould.ball(fur, 0, 1, 0.6, 4.6, 7.6, 4.4);
    mould.ball(fur, 0, -6.4, 2, 4.2, 4, 4);
    for (const side of [-1, 1]) mould.within(placed(moved(side * 2.8, -9, 3.6), spun(side * 0.4)), () => mould.slab(fur, [[[-2, 2], [0, -5], [2, 2]]], -0.6, 1.2, 0.4));
};

export const crookedLamp = (variant: number): Mould => model(`haunt lamp${variant % 3}`, (mould) => {
    const [bend, high] = ([[9, 62], [-11, 54], [6, 70]] as const)[variant % 3];
    const way = curve([0, 0, 0], [bend * 1.7, 1, high * 0.52], [-bend * 0.5, 0, high], 10);
    mould.lathe(black, 0, 0, -2, eased([[0, 0], [8.4, 0], [7, 5], [4, 9], [2.4, 14], [0, 14]], [0, 1.4, 2, 2, 1, 0]), 18);
    mould.tube(black, way, (share) => 2.7 - 0.7 * share, 9);
    mould.tube(black, curve([-bend * 0.5, 0, high - 1], [-bend * 0.5, 0, high + 13], [-bend * 0.5 + (bend > 0 ? 15 : -15), 0, high + 8], 8), 1.5, 8);
    mould.within(placed(moved(-bend * 0.5 + (bend > 0 ? 15 : -15), 0, high - 15), spun(bend > 0 ? 0.12 : -0.12, 1)), () => {
        mould.tube(black, [[0, 0, 19], [0, 0, 23]], 0.9, 6);
        mould.lathe(black, 0, 0, 14, [[8.6, 0, 1, 0.8], [0, 7, 1, 0.8]], 6);
        mould.lathe({ kind: "glow", colour: "#ffc56a", glow: 0.95 }, 0, 0, 1, [[4.6, 0, 1, 0], [6.8, 13, 1, 0]], 6);
        mould.box(black, 0, 0, -1, 11, 11, 2.4, 1);
        for (let bar = 0; bar < 6; bar++) mould.tube(black, [[Math.cos((bar / 6) * whole) * 5, Math.sin((bar / 6) * whole) * 5, 0], [Math.cos((bar / 6) * whole) * 7.2, Math.sin((bar / 6) * whole) * 7.2, 14.4]], 0.7, 5);
    });
});

export const hedgePiece = (kind: number): Mould => model(`haunt chess${kind % 5}`, (mould) => {
    const box: Skin = { kind: "foliage", colour: "#ffffff", tint: 1 };
    const turned = (points: readonly Flat[], round: number) => mould.lathe(box, 0, 0, 0, eased([[0, 0], [17, 0], [17, 7], [11, 11], ...points], [0, 2, 3, 2, ...points.map(() => round)]), 26);
    if (kind % 5 === 0) {
        turned([[6.6, 24], [10, 28], [6, 30], [0, 30]], 1.4);
        mould.ball(box, 0, 0, 37, 10, 10, 9.6);
    } else if (kind % 5 === 1) {
        turned([[10, 34], [14.6, 38], [14.6, 47], [0, 47]], 1.6);
        for (let tooth = 0; tooth < 6; tooth++) mould.within(spun((tooth / 6) * whole), () => mould.box(box, 11.4, 0, 45, 6.4, 7, 8, 1.8));
    } else if (kind % 5 === 2) {
        turned([[6.6, 36], [11, 40], [6, 42.6], [0, 42.6]], 1.4);
        mould.lathe(box, 0, 0, 42, eased([[0, 0], [6, 0], [10, 7], [3, 19], [0, 20]], [0, 2, 4, 2, 0]), 24);
        mould.ball(box, 0, 0, 63, 3.6);
    } else if (kind % 5 === 3) {
        turned([[7, 44], [12, 48], [7, 50.6], [13, 63], [0, 60]], 1.6);
        for (let tip = 0; tip < 7; tip++) mould.ball(box, Math.cos((tip / 7) * whole) * 12, Math.sin((tip / 7) * whole) * 12, 65, 3.4);
        mould.ball(box, 0, 0, 65, 5);
    } else {
        turned([[9, 20], [0, 20]], 2);
        facade(mould, 0, 6, 18, () => mould.slab(box, [[[-11, 0], [-9, -13], [-13, -20], [-20, -19], [-22, -26], [-9, -36], [-6, -43], [-2, -38], [9, -32], [13, -16], [10, 0]]], -11, 13, 4.4, 4));
    }
});

const foot = 146;
const wall: Skin = { kind: "stone", colour: "#8d86a0" };
const pale: Skin = { kind: "stone", colour: "#bdb4c2" };
export const gloom: Skin = { kind: "painted", colour: "#2b2740" };
const iron: Skin = { kind: "enamel", colour: "#30323f" };
const warm: Skin = { kind: "glow", colour: "#ffa63c", glow: 0.62 };

export const manorPanes: readonly (readonly [x: number, up: number, wide: number, tall: number, kind: 0 | 1 | 2])[] = [
    ...[716, 757, 798, 839, 880, 1050, 1091, 1132, 1173, 1214].map((x) => [x, 54, 21, 30, 1] as const),
    ...([[716, 1], [757, 0], [798, 1], [839, 2], [880, 1], [1050, 1], [1091, 1], [1132, 0], [1173, 1], [1214, 2]] as const).map(([x, kind]) => [x, 9, 23, 34, kind] as const),
];
const layPane = (mould: Mould, x: number, up: number, wide: number, tall: number, kind: 0 | 1 | 2) => mould.within(moved(x, -up), () => {
    mould.slab(pale, [archway(wide + 7, tall + 5), archway(wide, tall)], -1, 4.4, 1.2);
    mould.slab(kind ? warm : { kind: "glass", colour: "#4a5a86" }, [archway(wide, tall)], -1, 2, 0.4);
    mould.box(iron, 0, -tall / 2, 0.8, 1.7, tall - 1, 1.6, 0.5);
    for (const share of [0.36, 0.68]) mould.box(iron, 0, -tall * share, 0.8, wide - 1, 1.6, 1.6, 0.5);
    mould.box(pale, 0, 2, -1, wide + 11, 4, 6.4, 1.4);
    if (kind === 2) for (const [down, turn] of [[-9, 0.16], [-20, -0.12]] as const) mould.within(placed(moved(0, down), spun(turn)), () => mould.box({ ...timber, colour: "#8a6a55" }, 0, 0, 2.4, wide + 9, 6, 2.2, 0.8));
});

const buildHouse = (mould: Mould) => {
    mould.within(placed(moved(965, foot - 27), spun(Math.PI / 2)), () => {
        walled(mould, 54, 540, 94, 46, wall);
        roofed(mould, 54, 540, 94, 46, slate, 5, 5);
    });
    mould.box({ kind: "stone", colour: "#6f6985" }, 965, foot - 26, -2, 548, 58, 8, 2);
    facade(mould, 0, foot, 0, () => {
        mould.box(pale, 965, -49, -1, 544, 4.4, 4, 1.4);
        mould.box(pale, 965, -92, -1, 548, 5, 6, 1.6);
        for (const pane of manorPanes) layPane(mould, ...pane);
        for (let block = 0; block < 150; block++) {
            const [x, up] = [700 + luck(3, block) * 530, 8 + luck(5, block) * 80];
            if (Math.abs(x - 965) > 66 && manorPanes.every(([at, sill, wide, tall]) => Math.abs(at - x) > wide / 2 + 12 || up < sill - 6 || up > sill + tall + 9)) mould.box({ ...wall, colour: of(["#7a7490", "#9b94ad", "#857d98"], block) }, x, -up, -1, 11 + luck(7, block) * 8, 6.4, 1.8 + (block % 11) * 0.09, 0.9);
        }
        for (const x of [697, 1233]) for (let stone = 0; stone < 9; stone++) mould.box(pale, x, -6 - stone * 10, -2, stone % 2 ? 9 : 14, 8.6, 4.4, 1.4);
    });
    for (const [x, size] of [[762, 1], [842, 0.86], [1096, 0.92], [1186, 1.06]] as const) mould.within(placed(moved(x, foot - 13, 92), sized(size)), () => {
        walled(mould, 23, 24, 15, 13, wall);
        roofed(mould, 23, 24, 15, 13, slate, 3, 3);
        facade(mould, 0, 12.4, 5, () => { mould.slab(pale, [archway(15, 17), archway(11, 14)], -1, 3, 0.8); mould.slab(warm, [archway(11, 14)], -1, 1.6, 0.4); mould.box(iron, 0, -7, 0.4, 1.4, 13, 1.4, 0.4); });
    });
    for (const [x, y, tall, lean] of [[728, 116, 62, 0.05], [906, 108, 74, -0.03], [1058, 110, 66, -0.09], [1222, 118, 58, 0.07]] as const) mould.within(placed(moved(x, y, 100), spun(lean, 1)), () => {
        mould.box({ kind: "stone", colour: "#80647c" }, 0, 0, 0, 17, 14, tall, 1.6);
        mould.box(pale, 0, 0, tall, 21, 18, 4, 1.4);
        for (const side of [-4.4, 4.4]) mould.post({ kind: "clay", colour: "#a85f4e" }, side, 0, tall + 3, 3, 9, 1);
    });
};

const buildDoor = (mould: Mould) => {
    const front = foot + 10;
    mould.within(moved(965, front - 32), () => {
        walled(mould, 116, 64, 96, 74, wall);
        roofed(mould, 116, 64, 96, 74, slate, 7, 5);
    });
    facade(mould, 965, front, 0, () => {
        for (const side of [-1, 1]) for (let stone = 0; stone < 10; stone++) mould.box(pale, side * 55, -5 - stone * 9.6, -2, stone % 2 ? 9 : 14, 8.4, 4.6, 1.4);
        mould.within(moved(0, -113), () => {
            const petal = (turn: number, reach: number, size: number, colour: string) => mould.ball({ kind: "glow", colour, glow: 0.72 }, Math.cos(turn) * reach, Math.sin(turn) * reach, 2, size, size, 1.2);
            mould.lathe(pale, 0, 0, -1, eased([[19, 0], [24.6, 0], [24.6, 5], [19, 5]], 1.4), 36);
            mould.slab(gloom, [Array.from({ length: 30 }, (_, side): Flat => [Math.cos((side / 30) * whole) * 20, Math.sin((side / 30) * whole) * 20])], -1, 2.4, 0.4);
            for (let leaf = 0; leaf < 8; leaf++) petal((leaf / 8) * whole, 12.4, 4.7, of(["#ffb950", "#e8563f", "#ffb950", "#5fb8c9"], leaf));
            petal(0, 0, 5, "#ffd98a");
        });
        mould.slab(pale, [archway(66, 77), archway(48, 66)], -1, 8, 2.4);
        mould.slab({ kind: "glow", colour: "#9c4a22", glow: 0.55 }, [archway(48, 66)], -1, 1.8, 0.3);
        [28, 36, 44, 52, 57, 52, 43, 35, 27].forEach((tall, pipe) => {
            const x = (pipe - 4) * 4.9;
            mould.tube({ kind: "metal", colour: "#f0c25a" }, [[x, -12, 3.4], [x, -tall - 3, 3.4]], 2.1, 10);
            mould.box(gloom, x, -18, 4.6, 2.2, 3, 1.4, 0.4);
        });
        mould.box({ kind: "wood", colour: "#7a4630" }, 0, -7, 1, 40, 14, 7, 1.4);
        mould.box({ kind: "enamel", colour: "#f1e6cc" }, 0, -11.4, 7, 27, 3, 2, 0.6);
        for (const side of [-1, 1]) mould.within(placed(moved(side * 25, 0, 7), spun(side * -1.05, 1)), () => {
            mould.slab({ kind: "wood", colour: "#7c4434" }, [[[0, 0], [side * 23, 0], [side * 23, -64], [side * 14, -60], [0, -44]]], -1.4, 3, 1);
            for (const up of [14, 38]) mould.box(iron, side * 11, -up, 1, 20, 3, 1.4, 0.5);
        });
    });
    for (const [down, wide, tall] of [[3, 84, 9], [9, 98, 6], [15, 112, 3]] as const) mould.box(pale, 965, front + down, -1, wide, 16, tall, 1.4);
};

const buildTowers = (mould: Mould) => {
    const cone = (x: number, y: number, z: number, reach: number, tall: number, bend: number) => mould.tube(slate, curve([x, y, z], [x, y, z + tall * 0.55], [x + bend, y - 3, z + tall], 40), (share) => Math.max(0.6, (1 - share) * reach + 2.2 * (1 - ((share * 8) % 1))), 26);
    mould.lathe(wall, 660, 124, 0, eased([[0, 0], [39, 0], [36, 9], [34, 116], [41, 124], [41, 132], [0, 132]], [0, 1.4, 2, 5, 1.4, 1.4, 0]), 40);
    for (let block = 0; block < 60; block++) {
        const turn = luck(21, block) * Math.PI;
        mould.within(placed(moved(660, 124, 12 + luck(23, block) * 98), spun(turn)), () => mould.box({ ...wall, colour: of(["#7a7490", "#9b94ad", "#857d98"], block) }, 33.8 + (block % 12) * 0.07, 0, 0, 3, 11, 6.4, 0.9));
    }
    for (const [turn, up] of [[0.36, 34], [1.5, 66], [2.6, 24], [0.6, 92], [2.3, 88]] as const) facade(mould, 660 + Math.cos(turn) * 34.4, 124 + Math.sin(turn) * 34.4, up, () => layPane(mould, 0, 0, 13, 22, turn === 2.3 ? 0 : 1), turn - Math.PI / 2);
    cone(660, 124, 130, 47, 104, 20);
    mould.tube(iron, [[679, 121, 230], [680, 121, 250]], 1, 6);

    mould.within(moved(1262, foot - 24), () => {
        walled(mould, 60, 44, 48, 34, wall);
        roofed(mould, 60, 44, 48, 34, slate, 4, 4);
        facade(mould, 0, 22, 0, () => layPane(mould, 0, 10, 26, 34, 1));
    });
    const [x, y, wide, deep] = [1336, 120, 64, 54];
    const torn = (half: number, seed: number): Flat[] => [[half, 0], [-half, 0], [-half, -150 - 14 * luck(seed, 1)], ...Array.from({ length: 5 }, (_, step): Flat => [-half + ((step + 0.7) * half * 2) / 5.4, -128 - 34 * luck(seed, step + 2)]), [half, -118 - 24 * luck(seed, 9)]];
    facade(mould, x, y - deep / 2, 0, () => mould.slab(wall, [torn(wide / 2, 4)], -3, 6, 1.6));
    for (const side of [-1, 1]) facade(mould, x + (side * wide) / 2, y, 0, () => mould.slab(wall, [torn(deep / 2, 6 + side)], -4, 8, 1.6), Math.PI / 2);
    facade(mould, x, y + deep / 2, 0, () => {
        mould.slab(wall, [torn(wide / 2 + 2, 11), archway(26, 31).map(([a, b]): Flat => [a - 2, b - 96])], -6, 7, 1.6);
        mould.slab(gloom, [archway(30, 34).map(([a, b]): Flat => [a - 2, b - 95])], -14, 3, 0.4);
        for (let block = 0; block < 24; block++) mould.box({ ...wall, colour: of(["#7a7490", "#9b94ad", "#857d98"], block) }, (luck(31, block) - 0.5) * 52, -6 - luck(33, block) * 34, -1, 12, 6.4, 2.2 + (block % 12) * 0.07, 0.9);
        for (const side of [-1, 1]) for (let stone = 0; stone < 11; stone++) mould.box(pale, side * 31, -6 - stone * 10, -2, stone % 2 ? 9 : 14, 8.6, 5, 1.4);
        mould.within(moved(0, -68, 1), () => {
            mould.lathe(pale, 0, 0, -1, eased([[0, 0], [24, 0], [24, 4], [20, 4], [19, 2], [0, 2]], [0, 1.4, 1.4, 1, 0.4, 0]), 40);
            mould.lathe({ kind: "glow", colour: "#ffe2a0", glow: 0.62 }, 0, 0, 1, [[0, 1, 0, 1], [18.6, 1, 0, 1]], 36);
            for (let hour = 0; hour < 12; hour++) mould.within(spun((hour / 12) * whole), () => mould.box(gloom, 15.4, 0, 1.8, hour % 3 ? 2.4 : 4.4, hour % 3 ? 1.4 : 2.2, 1, 0.4));
            for (const [turn, long, thick] of [[-1.9, 9, 2.6], [0.5, 13.4, 1.9]] as const) mould.within(spun(turn), () => mould.box(gloom, long / 2 - 1.4, 0, 2.6, long, thick, 1.2, 0.5));
        });
    });
    mould.lathe(brass, x - 2, y + deep / 2 - 5, 100, eased([[0, 0], [9, 0], [6, 6], [5, 13], [0, 16]], [0, 1, 3, 3, 0]), 20);
    for (const [from, to] of [[-24, 8], [0, 26], [22, -6]] as const) mould.tube({ ...timber, colour: "#6f5a55" }, [[x + from, y - 14, 136], [x + to, y + 18, 164 + from * 0.3]], 2.6, 6);
};
export const manorHouse = (): Mould => model("haunt manor", (mould) => mould.within(moved(-965, -foot), () => {
    buildHouse(mould);
    buildDoor(mould);
    buildTowers(mould);
}));

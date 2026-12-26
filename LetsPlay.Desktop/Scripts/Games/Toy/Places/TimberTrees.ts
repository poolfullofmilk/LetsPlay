import type { Wood } from "../../MiniGames/Timber.ts";
import { between, seeded } from "../../Random.ts";
import { clay, gloss } from "../Clay.ts";
import { flatToy, showToy, splined } from "../Front.ts";
import { smooth } from "../Isle.ts";
import { skirt } from "../Models.ts";
import type { Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { ringOf } from "../Outdoors.ts";
import { brass, ink, iron, luck, whole } from "../Props.ts";
import type { Wanted } from "../Toys.ts";
import type { Coat } from "../WoodLand.ts";
import { barked, cell, furrowed, ringed, ridge } from "../WoodLand.ts";

type Paint = CanvasRenderingContext2D;
type Spot = (along: number, up: number, out?: number) => Vec;
const [half, high] = [76, 104];
const white: Skin = { kind: "enamel", colour: "#f3ead8" };

const coats: { [mark in Wood["mark"] | "palm"]: Coat } = {
    grain: furrowed(17, 46, 7),
    plates: furrowed(21, 210, 11),
    knots: furrowed(19, 120, 9, 0.5),
    vines: furrowed(26, 74, 6, -0.12),
    dashes: (turn, y, seed) => [1 + 2.6 * lumps(turn * 2, y / 34, seed), 0.66 + 0.4 * lumps(turn * 1.4, y / 7, seed) + 0.5 * lumps(turn * 2.4, y / 30, seed + 4)],
    palm: (turn, y, seed) => {
        const share = cell(y / 26 + 0.22 * Math.sin(turn * 2 + seed) + 0.3 * lumps(turn * 5, y / 26, seed));
        const fibre = lumps(turn * 26, y / 22, seed);
        return [7 * share + 2.4 * fibre, 0.94 - 0.86 * share + 0.6 * fibre];
    },
    rings: (turn, y, seed) => {
        const down = y + high;
        return [down < 11 ? -5 * ridge(down / 11, 0.5) : 3 * smooth(26, 11, down), down < 12 ? 0.86 : 0.36 + 0.4 * smooth(46, 14, down) + 0.3 * lumps(turn * 11, y / 70, seed)];
    },
    stripes: () => [2, 0.8],
    faces: (turn, y, seed) => [1.4 * lumps(turn * 15, y / 34, seed) + 1, 0.5 + 0.5 * lumps(turn * 13, y / 44, seed)],
    ribs: (turn, y) => {
        const up = Math.abs(Math.sin(turn * 5));
        return [11 * (1 - up), 0.06 + 0.72 * up + 0.2 * lumps(turn * 4, y / 24, 3)];
    },
    dots: (turn, y, seed) => [1.6 * Math.sin(turn * 30) ** 2 + 2 * lumps(turn * 2, y / 40, seed), 0.72 + 0.12 * Math.sin(turn * 30) + 0.4 * lumps(turn * 3, y / 24, seed)],
};
const coatOf = ({ mark, limb }: Wood) => coats[mark === "rings" && limb === "frond" ? "palm" : mark];
const kindOf = ({ mark }: Wood): Skin["kind"] => ({ grain: "stone", plates: "stone", knots: "stone", vines: "stone", dashes: "paper", rings: "clay", stripes: "enamel", faces: "wood", ribs: "clay", dots: "paper" } as const)[mark];

const onBark = (mould: Mould, turn: number, y: number, shape: () => void): void => mould.within(placed(spun(Math.PI / 2 - turn, 1), moved(0, y, half)), shape);
const small = (mould: Mould, skin: Skin, x: number, y: number, z: number, wide: number, deep: number, thick: number, sides = 8): void => mould.blob(skin, x, y, z, wide, deep, thick, 0, 0, 1, sides);
const grains = (place: number): readonly [string, string] => ([["#e9c795", "#b98650"], ["#f3dfb4", "#cfa56a"], ["#d99a72", "#8f4c34"], ["#c5a5d6", "#6f5490"]] as const)[place];
const insideOf = ({ mark }: Wood): readonly [string, string] => (mark === "stripes" ? ["#f6ebe2", "#d0607a"] : mark === "dashes" || mark === "dots" ? grains(1) : mark === "plates" ? grains(2) : mark === "knots" ? grains(3) : mark === "ribs" ? ["#d7e8a4", "#8fb45e"] : grains(0));
const upwards = spun(Math.PI / 2, 0);
const cutFace = (mould: Mould, wood: Wood, seed: number): void => mould.within(placed(moved(0, -high + 0.6, 0), upwards), () => {
    if (wood.mark === "rings" && wood.limb === "slim") {
        mould.lathe(clay("#d5e59a"), 0, 0, 0, eased([[56, -20], [58, 1.4], [72, 1.4], [73, -2]], 2), 48);
        mould.lathe(clay("#7f8f48"), 0, 0, -20, [[0, 0, 0, 1], [58, 0, 0, 1]], 40);
    } else ringed(mould, half - 5, insideOf(wood), seed);
});

const totems = [[-0.24, 0], [0.3, 1], [-0.1, 2], [0.42, 3]] as const;
const marked: { [mark in Wood["mark"]]?: (mould: Mould, wood: Wood, seed: number) => void } = {
    grain: (mould, { place, limb }, seed) => {
        if (place === "winter") return;
        const random = seeded(seed * 31 + 7);
        const home = -14 - 60 * random();
        for (let moss = 0; moss < 9 - (seed % 3) * 3; moss++) onBark(mould, between(random, 2.1, 3), Math.min(-8, Math.max(-96, home + between(random, -26, 26))), () => mould.blob({ kind: "foliage", colour: moss % 2 ? "#6f9340" : "#86a94c" }, 0, 0, -2, between(random, 7, 16), between(random, 6, 13), 4.5, 0.5, moss + seed, 2, 14));
        if (seed % 4 === 1 && limb === "puffs") for (const [up, size] of [[-70, 1], [-54, 0.74], [-60, 0.5]] as const) onBark(mould, 0.86 + size * 0.24, up, () => mould.within(placed(spun(-1.2, 0), sized(size)), () => {
            mould.lathe(clay("#efe0c0"), 0, 0, 0, eased([[0, 0], [22, 3], [22, 5], [0, 5]], 1), 24);
            mould.lathe(gloss("#c8713a"), 0, 0, 4, eased([[0, 0], [23, 0], [17, 6], [0, 9]], [0, 2, 5, 0]), 24);
        }));
    },
    dashes: (mould, { name }, seed) => {
        const scar = name === "Birch" ? "#4a4038" : "#4f323c";
        const random = seeded(seed * 31 + 7);
        for (let dash = 0; dash < 17; dash++) onBark(mould, 0.25 + 2.65 * ((dash * 0.618 + 0.2 * random()) % 1), -8 - ((dash + random()) / 17) * (high - 16), () => small(mould, clay(scar), 0, 0, -0.6, between(random, 4, dash % 4 ? 10 : 19), between(random, 1.4, 3.2), 2.6, 10));
        if (seed % 2) onBark(mould, between(random, 0.8, 2.3), between(random, -76, -34), () => {
            small(mould, clay(scar), 0, 0, -1.6, 12, 8, 3.6, 16);
            small(mould, clay("#8a7a6c"), 0, 1, 0.4, 6, 3.6, 2.6, 12);
        });
        for (let curl = 0; curl < 2 + (seed % 2); curl++) onBark(mould, 0.5 + ((curl * 0.618 + random() * 0.3) % 1) * 2.1, between(random, -88, -20), () => mould.sheet({ kind: "paper", colour: name === "Birch" ? "#efd9b8" : "#8d5f70" }, 6, 7, (across, down) => [(across - 0.5) * 28, down * 9, 1 + 6 * Math.sin(down * 2.4)]));
    },
    stripes: (mould, { leaves: [deep, body] }) => {
        for (const [off, wide, tone] of [[0, 13, body], [-15, 2.6, deep], [15, 2.6, deep]] as const) for (let band = -4; band < 6; band++) mould.sheet(gloss(tone), 60, 4, (across, down) => {
            const turn = -0.14 + across * (Math.PI + 0.28);
            const y = Math.min(-3, Math.max(-high + 3, band * 52 + off - 40 * turn + (down * 2 - 1) * wide));
            const reach = half - 1.2 + Math.sin(down * Math.PI) * 0.8 - 5 * smooth(7, 0, Math.min(-y, y + high));
            return [Math.cos(turn) * reach, y, Math.sin(turn) * reach];
        });
    },
    faces: (mould, { leaves }, seed) => {
        const [tilt, kind] = totems[seed % 4];
        const [brow, beak, mouth] = [leaves[seed % 3], leaves[(seed + 1) % 3], leaves[(seed + 2) % 3]];
        const bright = (colour: string): Skin => ({ kind: "painted", colour });
        for (const side of [-1, 1]) {
            onBark(mould, Math.PI / 2 - side * 0.45, -68, () => {
                mould.lathe(bright(brow), 0, 0, -5, eased([[0, 0], [23, 0], [23, 6], [18, 9], [0, 9]], 2), 32);
                mould.ball(white, 0, 0, 3, 15.5, 15.5, 6);
                small(mould, gloss("#2b2328"), -side * 2.4, 1.4, 7.4, 7.6, 7.6, 4, 16);
                small(mould, white, -side * 2.4 - 2.6, -2, 11, 2.2, 2.2, 1, 8);
            });
            onBark(mould, Math.PI / 2 - side * 0.44, -93, () => mould.within(spun(side * tilt), () => mould.box(bright(brow), 0, 0, -3, 46, 11, 9, 4)));
            onBark(mould, Math.PI / 2 - side * 1.02, -34, () => [-9, 3, 15].forEach((y) => mould.box(bright(beak), 0, y, -3, 26 - (y + 9) * 0.5, 6.4, 5, 2)));
        }
        const front = (y: number, shape: () => void) => mould.within(moved(0, y, half - 3), shape);
        if (kind === 0) front(-56, () => mould.lathe(bright(beak), 0, 0, 0, eased([[0, 0], [20, 0], [13, 18], [5, 30], [0, 32]], [0, 3, 8, 3, 0]), 26));
        else if (kind === 1) front(-52, () => {
            mould.ball(bright(beak), 0, 2, 2, 23, 15, 17);
            small(mould, gloss("#2b2328"), 0, -6, 17, 9, 6, 5, 16);
        });
        else front(-56, () => mould.box(bright(beak), 0, 4, -3, 21, 27, 17, 7));
        front(-23, () => {
            mould.box(bright(mouth), 0, 0, -6, 82, 28, 12, 9);
            mould.box(clay("#40262a"), 0, 0, -2, 68, 15, 9.6, 6);
            if (kind === 3) for (const side of [-1, 1]) mould.box(white, side * 7.4, 1, 0, 13, 17, 11, 3);
            else for (let tooth = -2; tooth < 3; tooth++) mould.box(white, tooth * 13, kind === 2 && tooth % 2 ? 4 : -4, 0, 10.6, 8.4, 9.8, 2.4);
            if (kind === 2) mould.ball(bright("#d0624f"), 0, 8, 5, 13, 10, 8);
        });
    },
    ribs: (mould, _, seed) => {
        for (let rib = 0; rib < 5; rib++) for (let up = 0; up < 5; up++) {
            const turn = (rib + 0.5) * (Math.PI / 5);
            onBark(mould, turn, -10 - up * 20 - 7 * (rib % 2), () => {
                small(mould, white, 0, 0, -0.6, 3.4, 3.4, 2, 8);
                for (let spine = 0; spine < 4; spine++) mould.tube(white, [[0, 0, 0], [Math.cos(spine * 1.6 + seed) * 9, Math.sin(spine * 1.6 + seed) * 9, 7]], (share) => 1.1 - 0.8 * share, 4);
            });
        }
    },
    vines: (mould, { leaves }, seed) => {
        for (const [from, sway, thick] of [[seed % 2 ? 0.5 : 2.5, 1.5, 5], [1.3, -0.8, 3.4]] as const) {
            const spotOf = (share: number): Vec => {
                const turn = from + (seed % 2 ? sway : -sway) * share + 0.12 * Math.sin(share * 9);
                return [Math.cos(turn) * (half + 2), -high + 2 + share * (high - 4), Math.sin(turn) * (half + 2)];
            };
            mould.tube(clay(leaves[0]), Array.from({ length: 17 }, (_, step) => spotOf(step / 16)), thick, 8);
            for (let leaf = 0; leaf < 6; leaf++) {
                const [x, y, z] = spotOf((leaf + 0.5) / 6);
                mould.within(placed(moved(x, y, z + 4), spun(leaf % 2 ? 0.7 : 2.4)), () => mould.blob(clay(leaves[1 + (leaf % 2)]), 9, 0, 0, 13, 8, 2.6, 0, 0, 1, 12));
            }
        }
    },
    dots: (mould, { leaves: [, body] }, seed) => {
        const random = seeded(seed * 31 + 7);
        for (let dot = 0; dot < 10; dot++) onBark(mould, 0.3 + 2.5 * ((dot * 0.618 + 0.3 * random()) % 1), -10 - ((dot + random()) / 10) * 82, () => small(mould, clay("#b79b80"), 0, 0, -1, between(random, 4, 10), between(random, 3, 7), 2.4, 10));
        if (seed % 2) mould.within(placed(moved(0, -76, 0), upwards), () => mould.lathe(clay(body), 0, 0, 0, Array.from({ length: 5 }, (_, step) => [half - 2 + step * 3, 8 - step * step * 1.1, 0.5, 1] as const), 60));
    },
    knots: (mould, { leaves: [, , glow] }, seed) => onBark(mould, 1.25 + 0.7 * luck(seed, 3), -56, () => {
        for (const [reach, tone, out] of [[27, "#8c7fa6", -8], [20, "#544869", -4]] as const) mould.within(moved(0, 0, out), () => mould.lathe({ kind: "stone", colour: tone }, 0, 0, 0, eased([[reach * 0.62, 0], [reach * 0.7, 9], [reach, 8], [reach + 6, 0]], [0, 4, 4, 0]), 26));
        small(mould, clay("#221a30"), 0, 0, -5, 17, 21, 5, 22);
        if (seed % 2) for (const side of [-1, 1]) small(mould, { kind: "glow", colour: glow, glow: 0.5 }, side * 6.4, -2, 0, 3.8, 5, 2.4, 12);
    }),
};

const leafed = (mould: Mould, tones: readonly string[], at: Spot, seed: number, puffs: readonly (readonly [along: number, up: number, out: number, reach: number, tone: number])[]): void => puffs.forEach(([along, up, out, reach, tone], place) => {
    const [x, y, z] = at(along, up, out);
    mould.blob({ kind: "foliage", colour: tones[tone] }, x, y, z, reach, reach * 0.9, reach * 0.8, 0.46, seed * 7 + place * 3.1, 2.3, 22);
    for (let leaf = 0; leaf < 8; leaf++) {
        const turn = leaf * 0.785 + place + luck(seed, place * 9 + leaf) * 0.7;
        mould.within(placed(moved(x + Math.cos(turn) * reach * 0.94, y + Math.sin(turn) * reach * 0.84, z + reach * 0.34), spun(turn + 0.5 * Math.sin(leaf * 5)), spun(-0.4, 1)), () => small(mould, clay(tones[(tone + leaf) % 3]), 2, 0, 0, reach * 0.33, reach * 0.17, 2.2));
    }
});
const boughed = (mould: Mould, tone: string, spots: readonly Vec[], thick: number, end: number): void => mould.tube({ kind: "stone", colour: tone, along: 1 }, splined(spots, 5), (share) => thick + (end - thick) * share + (thick > 12 ? 9 * (1 - share) ** 9 : 0), 12);
const crownPuffs = [[180, -16, -12, 28, 0], [236, -2, -10, 33, 0], [258, 28, -4, 26, 1], [202, 8, 16, 29, 1], [196, 42, 2, 31, 1], [232, 38, 12, 25, 2], [176, 28, 16, 17, 2]] as const;
const frond = (mould: Mould, tones: readonly [string, string], [fromX, fromY, fromZ]: Vec, [toX, toY, toZ]: Vec, lift: number, wide: number): void => {
    const spine = (share: number): Vec => [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share ** 1.6 - lift * Math.sin(share * Math.PI * 0.86), fromZ + (toZ - fromZ) * share];
    mould.tube(clay(tones[1]), Array.from({ length: 13 }, (_, step) => spine(step / 12)), (share) => 5 - 3.6 * share, 8);
    for (let leaf = 1; leaf < 14; leaf++) for (const side of [-1, 1]) {
        const share = leaf / 13.4;
        const [[x, y, z], ahead] = [spine(share), spine(Math.min(1, share + 0.04))];
        const [wayX, wayY] = [ahead[0] - x, ahead[1] - y];
        const far = Math.hypot(wayX, wayY) || 1;
        const long = wide * Math.sin(Math.min(1, share * 0.92 + 0.16) * Math.PI) ** 0.7;
        const tipOf = (out: number, fall: number): Vec => [x + ((wayX / far) * 0.62 * out + (-wayY / far) * side * out) * long, y + ((wayY / far) * 0.62 * out + (wayX / far) * side * out) * long + fall, z + 7 * out * (1 - out) * 4];
        mould.tube({ kind: "foliage", colour: tones[(leaf + (side > 0 ? 1 : 0)) % 2] }, [[x, y, z], tipOf(0.5, 0), tipOf(1, long * 0.16)], (part) => 7.4 - 6 * part ** 1.6, 6);
    }
};
const beeAt = (mould: Mould, x: number, y: number, z: number, side: number): void => mould.within(placed(moved(x, y, z), sized(side * 1.5, 1.5, 1.5), spun(-0.3)), () => {
    small(mould, gloss("#f1b832"), 0, 0, 0, 5.6, 4, 4, 14);
    for (const band of [-1.7, 1.6]) small(mould, ink, band, 0, 0, 1, 4.1, 4.1, 12);
    for (const back of [-1, 1.4]) small(mould, { kind: "paper", colour: "#dfeaf0" }, back, -4.6, 0, 1.9, 3.8, 0.9);
});
const lampShade = (mould: Mould, x: number, y: number, z: number, glow: string): void => mould.within(moved(x, y, z), () => {
    mould.tube(iron, ringOf(7, 0, 14).map(([out, up]): Vec => [out, up - 7, 0]), 1.6, 6);
    mould.box({ kind: "glow", colour: glow, glow: 0.5 }, 0, 20, -9, 21, 28, 18, 5);
    for (const [up, wide] of [[3, 28], [36, 26]] as const) mould.box({ kind: "metal", colour: "#4d4a5c" }, 0, up, -13, wide, 6, 26, 2);
    for (const side of [-1, 1]) mould.box({ kind: "metal", colour: "#4d4a5c" }, side * 11, 20, 8, 3, 32, 3, 1);
});

const limbs: { [limb in Wood["limb"]]: (mould: Mould, wood: Wood, at: Spot, side: number, seed: number) => void } = {
    puffs: (mould, { bark: [, base, dark], leaves, name }, at, side, seed) => {
        boughed(mould, name === "Birch" ? base : dark, [at(60, -5), at(150, 4), at(214, 22)], 15, 6);
        boughed(mould, name === "Birch" ? base : dark, [at(124, 0, 2), at(154, -12, 8), at(188, -18, 8)], 7, 3);
        leafed(mould, leaves, at, seed + side, crownPuffs.map(([along, up, out, reach, tone], place) => [along + 7 * (luck(seed, place) - 0.5), up + 9 * (luck(seed, place + 9) - 0.5), out, reach, tone] as const));
        if (name === "Cherry Tree") for (let bloom = 0; bloom < 13; bloom++) mould.within(moved(...at(166 + 104 * luck(seed, bloom + 20), -30 + 92 * luck(seed, bloom + 40), 36)), () => {
            for (let petal = 0; petal < 5; petal++) small(mould, clay(bloom % 3 ? "#fbdbe7" : "#fff3f0"), Math.cos(petal * 1.257) * 5, Math.sin(petal * 1.257) * 5, 0, 4.6, 4.6, 2);
            small(mould, clay("#e8b04c"), 0, 0, 1.6, 2.6, 2.6, 1.8);
        });
        if (name === "Apple Tree") for (const [index, [along, up]] of [[236, -20], [184, 6], [264, 16], [208, 46]].entries()) mould.within(moved(...at(along, up, 38)), () => {
            mould.ball(gloss(index % 2 === seed % 2 ? "#c93f36" : "#dd6a3e"), 0, 0, 0, 13, 12, 12);
            mould.tube(clay("#5c4028"), [[0, -9, 2], [2, -18, 2]], 1.8, 6);
            mould.within(placed(moved(8, -15, 3), spun(-0.4)), () => small(mould, clay("#79b04c"), 0, 0, 0, 7, 3.6, 1.6));
        });
    },
    frond: (mould, { leaves: [deep, body, light], bark: [, , dark] }, at, side) => {
        frond(mould, [deep, "#2b7349"], at(60, -4, -14), at(236, -62, -10), 14, 40);
        frond(mould, [deep, body], at(60, 6, -4), at(222, 42, -4), 34, 40);
        frond(mould, [body, light], at(60, 2, 12), at(286, -14, 20), 46, 50);
        for (const [along, up, out] of [[88, -18, 18], [112, -10, 10], [98, -34, 8]] as const) mould.ball({ kind: "wood", colour: dark }, ...at(along + side, up, out), 15, 16, 15);
    },
    needles: (mould, { bark: [, , dark], leaves: [deep, body, light], dressed = [] }, at, side, seed) => {
        boughed(mould, dark, [at(60, 0), at(160, 5), at(270, -6)], 13, 3);
        const twig = (along: number, up: number, out: number, angle: number, long: number, thick: number, skin: Skin, place: number) => mould.within(placed(moved(...at(along, up, out)), spun(side > 0 ? -angle : Math.PI + angle)), () => mould.blob(skin, long * 0.62, 0, 0, long, thick, thick * 0.9, 0.4, seed + place * 2.7, 2.6, 16));
        for (let row = 0; row < 8; row++) {
            const [along, long] = [84 + row * 23, 40 - row * 2.6];
            twig(along, 0, -8, -0.72 - 0.16 * luck(seed, row), long * 1.06, 12, { kind: "foliage", colour: deep }, row);
            twig(along + 4, 6, 4, 0.6 + 0.16 * luck(seed, row + 9), long, 12, { kind: "foliage", colour: body }, row + 20);
            twig(along + 2, -4, 13, -0.34 + 0.2 * luck(seed, row + 30), long * 0.86, 10, { kind: "foliage", colour: body }, row + 40);
            twig(along + 8, 8, 18, 0.22 + 0.2 * luck(seed, row + 50), long * 0.7, 8, { kind: "foliage", colour: light }, row + 70);
            if (dressed.length === 1) twig(along + 4, 14, 9, 0.5 + 0.12 * luck(seed, row + 9), long * 0.84, 8, { kind: "cotton", colour: "#eaf2fa" }, row + 60);
        }
        if (dressed.length > 1) for (const [index, tone] of dressed.entries()) mould.within(moved(...at(120 + index * 54, -24 + (index % 2) * 8, 26)), () => {
            mould.ball(gloss(tone), 0, 0, 0, 14);
            mould.post(brass, 0, -16, -3, 4, 6, 1);
        });
    },
    candy: (mould, { leaves: [deep, body, pale] }, at, side) => {
        mould.tube(gloss("#f6efe8"), [at(60, 0), at(130, 3), at(200, 4)], 9, 12);
        for (let band = 0; band < 5; band++) mould.tube(gloss(deep), Array.from({ length: 9 }, (_, step) => at(84 + band * 22 + step * 1.8, 1 - 9.6 * Math.cos(step * 0.45), 9.6 * Math.sin(step * 0.45))), 2.6, 6);
        mould.within(moved(...at(226, 8)), () => {
            mould.lathe(gloss(body), 0, 0, -15, eased([[0, 0], [44, 0], [52, 15], [44, 30], [0, 31]], [0, 8, 14, 9, 0], 4), 64);
            mould.tube(gloss(pale), Array.from({ length: 72 }, (_, step): Vec => [Math.cos(step * 0.26 * side) * (3 + step * 0.6), Math.sin(step * 0.26 * side) * (3 + step * 0.6), 15.6 - (step / 72) ** 5 * 7]), 4.6, 8);
        });
    },
    slim: (mould, { leaves: [deep, body, light] }, at, side, seed) => {
        mould.tube(clay(deep), splined([at(60, -6), at(140, 10), at(214, 36)], 6), (share) => 6 - 3.4 * share + 1.6 * Math.max(0, Math.cos(share * 25)), 8);
        for (const [index, [tone, along, up, lean, out]] of ([[deep, 158, -18, 0.55, -8], [deep, 232, 8, 0.6, -8], [body, 176, 36, -0.4, 4], [body, 246, 38, -0.12, 6], [light, 130, 32, -0.75, 10], [body, 200, 2, 0.28, 14], [light, 214, 58, -0.5, 10], [deep, 112, -22, 0.9, -4]] as const).entries()) mould.within(placed(moved(...at(along, up, out)), spun(side * (lean + 0.16 * (luck(seed, index) - 0.5)))), () => {
            mould.sheet(clay(tone), 17, 5, (share, down) => {
                const wide = 12.5 * Math.sin(Math.min(1, share * 0.94 + 0.05) * Math.PI) ** 0.75;
                return [(share - 0.5) * 96, (down - 0.5) * 2 * wide, 5 * Math.sin(share * Math.PI) - Math.abs(down - 0.5) * 7 + 4];
            });
        });
    },
    wing: (mould, { leaves }, at, side) => leaves.forEach((tone, plank) => {
        const long = 214 - plank * 46;
        const [x, y] = at(62, 40 - plank * 31);
        mould.within(placed(moved(x, y + 14, 8 - plank * 3), sized(side, 1, 1)), () => {
            const tip = Array.from({ length: 9 }, (_, step): readonly [number, number] => [long - 15 + Math.sin((step / 8) * Math.PI) * 15 - (step % 2) * 4, -14 + (step / 8) * 28]);
            mould.slab({ kind: "painted", colour: tone }, [[[0, -14], ...tip, [0, 14]]], -9, 18, 4);
            mould.box({ kind: "painted", colour: leaves[(plank + 1) % 3] }, long * 0.46, 0, 7, long * 0.62, 7, 5, 2);
            for (let dot = 0; dot < 4 - plank; dot++) mould.lathe(white, long * 0.24 + dot * 34, 0, 8, eased([[0, 0], [6.6, 0], [6, 5], [0, 6]], 1.4), 18);
        });
    }),
    arm: (mould, { bark: [light, base], leaves: [, , flower] }, at, side) => {
        const way = splined([at(50, -14), at(150, -16), at(196, -8), at(216, 22), at(219, 50)], 6);
        mould.tube(clay(base), way, (share) => 24 + 3 * Math.sin(share * 3), 18);
        for (let rib = 0; rib < 5; rib++) {
            const turn = (rib / 4) * Math.PI;
            const line = way.map(([x, y, z], place): Vec => {
                const [from, to] = [way[Math.max(0, place - 1)], way[Math.min(way.length - 1, place + 1)]];
                const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
                const out = 24 * Math.cos(turn) * (place > way.length - 3 ? 0.7 : 1);
                return [x + ((to[1] - from[1]) / far) * out * side, y - ((to[0] - from[0]) / far) * out * side, z + 24 * Math.sin(turn)];
            });
            mould.tube(clay(rib % 2 ? base : light), line, 6.4, 8);
            for (let up = 1; up < line.length; up += 3) for (const lean of [-1, 1]) mould.tube(white, [line[up], [line[up][0] + lean * 7, line[up][1] - 6, line[up][2] + 11]], (share) => 1.2 - 0.9 * share, 4);
        }
        mould.within(placed(moved(...at(220, 78, 6)), spun(-0.7, 0)), () => {
            for (let petal = 0; petal < 9; petal++) mould.within(placed(spun(petal * 0.698), moved(13, 0, petal % 2 ? 2 : 5), spun(-0.5, 1)), () => small(mould, clay(petal % 2 ? flower : "#f3b3cd"), 0, 0, 0, 12, 6.6, 3, 12));
            mould.ball(clay("#f2bf45"), 0, 0, 7, 7);
        });
    },
    bare: (mould, { bark: [light, base, dark], leaves: [, , glow] }, at) => {
        boughed(mould, base, [at(60, -4), at(108, 6, 6), at(140, 15), at(184, 2, 8), at(222, 14), at(258, 32)], 16, 4.4);
        boughed(mould, light, [at(140, 12, 4), at(162, 38, 10), at(184, 44, 4), at(208, 56)], 9, 3);
        boughed(mould, base, [at(190, 4, 6), at(222, -10, 10), at(248, -6), at(272, -14)], 8, 3);
        boughed(mould, dark, [at(224, 14), at(242, 10, 6), at(262, 12)], 3.6, 1.4);
        boughed(mould, light, [at(100, 6), at(112, 30, 8), at(106, 44)], 5, 1.6);
        mould.within(placed(moved(...at(184, -14, 16)), sized(1.24)), () => lampShade(mould, 0, 0, 0, glow));
    },
    snake: (mould, { bark: [, , dark], leaves }, at, side, seed) => {
        boughed(mould, dark, [at(60, 0), at(160, 6), at(240, 18)], 14, 6);
        leafed(mould, leaves, at, seed + side, [[196, 36, -14, 27, 0], [236, 44, -8, 24, 1], [256, 12, -14, 23, 0], [160, 34, -12, 19, 1], [222, 64, -8, 16, 2]]);
        const way = Array.from({ length: 41 }, (_, step): Vec => {
            const [share, turn] = [step / 40, (step / 40) * 16 + 1];
            const neck = smooth(0.86, 1, share);
            return at(88 + share * 128 + neck * 18, 4 + share * 11 + 21 * Math.cos(turn) * (1 - neck) + neck * 4, 23 * Math.sin(turn) * (1 - neck) + neck * 34);
        });
        mould.tube(gloss("#d8b440"), way, (share) => 3 + 8.4 * Math.sin(Math.min(1, share * 1.5 + 0.06) * Math.PI * 0.5), 12);
        way.forEach(([x, y, z], place) => {
            if (place % 2 && place > 3 && place < 38) small(mould, gloss("#7d5a1c"), x, y - 3, z + 5, 5.4, 5.4, 6.6, 10);
        });
        mould.within(placed(moved(...at(246, 19, 38)), sized(side, 1, 1)), () => {
            mould.ball(gloss("#dfbd4c"), 0, 0, 0, 24, 15, 14);
            for (const eye of [-1, 1]) {
                small(mould, white, 6 + eye * 6, -10, 8, 6, 6, 5, 14);
                small(mould, gloss("#2b2328"), 8 + eye * 6, -10, 12, 2.6, 3.8, 2, 10);
            }
            mould.tube(gloss("#c8473a"), [[22, 4, 2], [34, 6, 5], [42, 2, 7]], 1.7, 6);
            mould.tube(gloss("#c8473a"), [[34, 6, 5], [42, 10, 6]], 1.5, 6);
        });
    },
    nest: (mould, { bark: [, base, dark], leaves }, at, side, seed) => {
        boughed(mould, dark, [at(60, 4), at(160, 14), at(244, 28)], 14, 5);
        leafed(mould, leaves, at, seed + side, [[232, 18, -10, 24, 0], [254, 42, -6, 24, 1], [216, 46, 4, 25, 1], [150, 40, -8, 19, 0], [244, 58, 8, 17, 2], [186, 48, -4, 21, 2]]);
        mould.within(placed(moved(...at(176, 14, 12)), upwards), () => {
            mould.tube({ kind: "wood", colour: base }, [[0, 0, 2], [0, 0, -14]], 6, 8);
            for (let coil = 0; coil < 7; coil++) {
                const reach = [20, 31, 39, 42, 39, 30, 17][coil];
                mould.lathe({ kind: "cloth", colour: coil % 2 ? "#cf9430" : "#e2ad45" }, 0, 0, -12 - coil * 11, eased([[0, -7], [reach - 4, -7], [reach + 2, 0], [reach - 4, 7], [0, 7]], [0, 4, 6, 4, 0]), 34);
            }
            mould.within(placed(moved(0, 40, -48), upwards), () => mould.lathe(clay("#4d3017"), 0, 0, -6, eased([[0, 0], [12, 0], [12, 5], [0, 5]], 1), 20));
            for (const [x, long] of [[-18, 17], [4, 26], [20, 13]] as const) mould.tube(gloss("#e89a1c"), [[x, 31, -66], [x, 26, -78 - long * 0.4], [x, 22, -76 - long]], (share) => 4 + 2.6 * share, 8);
        });
        for (const [along, up, out] of [[122, -30, 40], [232, -28, 34], [218, -62, 30]] as const) beeAt(mould, ...at(along, up, out), side);
    },
    shelf: (mould, { leaves: [deep, body, spot], bark: [light] }, at) => mould.within(placed(moved(...at(168, 0)), spun(0.2, 0), upwards, sized(1, 0.62, 1)), () => {
        mould.lathe(clay(light), 0, 0, 0, eased([[0, -34], [46, -26], [96, -3], [100, 2]], [0, 10, 6, 0]), 60);
        for (let gill = 0; gill < 26; gill++) mould.within(spun((gill / 26) * whole), () => mould.tube(clay("#c9ac94"), [[42, 0, -28], [72, 0, -16.6], [97, 0, -3.6]], 1.6, 5));
        mould.lathe(gloss(body), 0, 0, 0, eased([[88, -3], [106, -2], [106, 8], [84, 38], [44, 53], [0, 57]], [0, 5, 8, 20, 14, 0], 5), 64);
        mould.lathe(gloss(deep), 0, 0, -1, eased([[96, -3], [107.4, -2], [107.4, 5], [100, 8]], 3), 64);
        for (const [turn, out, reach] of [[1.2, 78, 12], [2.1, 70, 14], [0.4, 84, 9], [1.7, 40, 13], [2.8, 86, 10], [0.9, 30, 9], [4.4, 50, 12]] as const) {
            const up = 57 - 51 * (out / 106) ** 2.1;
            mould.within(placed(spun(turn), moved(out, 0, up), spun((out / 106) ** 1.6 * 0.95, 1)), () => small(mould, clay(spot), 0, 0, 0, reach, reach * 1.2, 3.4, 16));
        }
    }),
};

interface PieceLook {
    side: number;
    gold: boolean;
    ice: 0 | 1 | 2;
    kind: number;
    fallen: boolean;
}
const layPiece = (mould: Mould, wood: Wood, { side, gold, ice, kind, fallen }: PieceLook): void => mould.within(spun(fallen ? -0.52 : -0.11, 0), () => {
    const seed = kind + wood.name.length * 3;
    const coat = coatOf(wood);
    const worn = (y: number) => 5 * smooth(7, 0, Math.min(-y, y + high));
    if (side) limbs[wood.limb](mould, wood, (along, up, out = 0) => [side * along, -high / 2 - up, out], side, seed);
    barked(mould, gold ? "metal" : kindOf(wood), gold ? ["#b9780f", "#eeb42c", "#ffdf73"] : [wood.bark[2], wood.bark[1], wood.bark[0]], high, (turn, y) => {
        const [deep, light] = coat(turn, y, seed);
        return [half - deep * (gold ? 0.7 : 1) - worn(y), light + (gold ? 0.2 : 0)];
    });
    cutFace(mould, wood, seed);
    if (gold) mould.within(moved(30, -72, half - 4), () => [0, 1].forEach((turn) => mould.within(spun((turn * Math.PI) / 2), () => small(mould, { kind: "glow", colour: "#fff6cf", glow: 0.7 }, 0, 0, 0, 17, 2.6, 2, 14))));
    else marked[wood.mark]?.(mould, wood, seed);
    if (!ice) return;
    barked(mould, "enamel", ["#5fb0e0", "#a4d8f2", "#eefaff"], high, (turn, y) => {
        const lump = lumps(turn * 3.2 + seed, y / 26, 8) + 0.5 * lumps(turn * 8, y / 11, seed);
        return [half + (ice === 1 ? 7 + 15 * lump : -4 + 24 * lump) - 6 * smooth(12, 0, y + high), 0.62 + 0.7 * lump + 0.3 * smooth(-50, -100, y)];
    });
    for (let drip = 0; drip < (ice === 1 ? 9 : 3); drip++) {
        const turn = 0.36 + (drip / (ice === 1 ? 8 : 2)) * 2.4;
        const [x, z, long] = [Math.cos(turn) * (half + 6), Math.sin(turn) * (half + 6), 14 + 20 * luck(seed, drip + 7)];
        mould.tube(gloss("#cdebf8"), [[x, -9, z], [x, -9 + long * 0.5, z], [x, -9 + long, z]], (share) => 5.6 - 5 * share, 8);
    }
    if (ice === 2) for (const [turn, y] of [[1.2, -70], [2, -40], [1.6, -84]] as const) mould.tube(white, [0, 1, 2, 3].map((step): Vec => {
        const at = turn + step * 0.13;
        return [Math.cos(at) * (half + 5), y + (step % 2 ? 11 : 0) + step * 4, Math.sin(at) * (half + 5)];
    }), 1.8, 5);
});

const layCrown = (mould: Mould, wood: Wood): void => {
    const { limb, leaves, dressed = [] } = wood;
    const [deep, body, light] = leaves;
    const at: Spot = (along, up, out = 0) => [along, -up, out];
    if (limb === "frond") {
        for (const [index, turn] of [0.1, 0.7, 1.3, 1.9, 2.5, 3.1, -0.4, 3.6].entries()) frond(mould, index % 2 ? [body, light] : [deep, body], [0, 4, 0], [Math.cos(turn) * 190, -Math.sin(turn) * 90 + 46, index % 2 ? 40 : -10], 60, 58);
        for (const side of [-1, 1]) mould.ball({ kind: "wood", colour: wood.bark[2] }, side * 17, 22, 40, 19);
    } else if (limb === "needles") mould.within(placed(upwards, sized(4.1, 4.1, 3.5)), () => {
        for (const [low, reach, top] of [[-13, 30, 26], [6, 24, 44], [24, 17, 60]] as const) {
            skirt(mould, { kind: "foliage", colour: low < 0 ? deep : body }, low, top, reach, 2, 11, low);
            if (dressed.length === 1) skirt(mould, { kind: "cotton", colour: "#eaf2fa" }, low + 5, top + 3, reach * 0.88, 2, 11, low, 0.24);
        }
        if (dressed.length > 1) for (let bauble = 0; bauble < 9; bauble++) small(mould, gloss(dressed[bauble % 3]), Math.cos(0.4 + bauble * 0.36) * [27, 21, 15][bauble % 3], Math.sin(0.4 + bauble * 0.36) * [27, 21, 15][bauble % 3], [-11, 8, 27][bauble % 3], 3.6, 3.6, 3.6, 14);
    });
    else if (limb === "shelf") mould.within(placed(moved(0, 30, 0), spun(-0.14, 0), upwards), () => {
        mould.lathe(gloss(body), 0, 0, 0, eased([[0, -8], [128, -12], [140, 0], [128, 52], [70, 104], [0, 118]], [0, 6, 12, 40, 34, 0], 5), 80);
        for (const [turn, out, reach] of [[1.2, 118, 20], [1.95, 104, 25], [0.5, 122, 17], [1.6, 52, 24], [2.7, 118, 19]] as const) mould.within(placed(spun(turn), moved(out, 0, 112 - 92 * (out / 140) ** 2.4), spun((out / 140) ** 1.6 * 1.1, 1)), () => small(mould, clay(light), 0, 0, 0, reach, reach, 5, 18));
    });
    else if (limb === "slim") {
        for (const [x, y] of [[-46, -96], [8, -150], [58, -84]] as const) mould.tube(clay(body), [[x * 0.3, 20, 0], [x * 0.7, y * 0.5, 0], [x, y, 0]], (share) => 13 - 8 * share, 10);
        for (let leaf = 0; leaf < 24; leaf++) {
            const [x, y] = ([[-46, -96], [8, -150], [58, -84], [0, -56]] as const)[leaf % 4];
            mould.within(placed(moved(x, y, 10 * Math.sin(leaf * 2.4)), spun(0.5 - (leaf * 0.618 % 1) * 4.2)), () => small(mould, clay(leaves[leaf % 3]), 50, 0, 0, 56, 14, 5, 14));
        }
    }
    else leafed(mould, leaves, at, 3, [[-74, 0, -14, 62, 0], [78, 8, -14, 64, 0], [0, 74, -10, 74, 1], [-34, 26, 26, 58, 1], [46, 34, 24, 54, 1], [-10, 92, 20, 42, 2], [-62, 48, 18, 36, 2], [30, 0, 36, 40, 0]]);
};

const layStump = (mould: Mould, wood: Wood): void => mould.within(spun(-0.24, 0), () => {
    const { mark, place, bark: [light, base, dark], leaves } = wood;
    const [rock, earth] = [({ autumn: "#7f5f3f", winter: "#e6edf6", summer: "#7d5e3c", shore: "#dcbf86", night: "#4e4a48" } as const)[place], mark === "stripes" || mark === "ribs" || mark === "rings" || mark === "faces" || mark === "dots"];
    mould.within(placed(moved(0, 10, 0), upwards), () => {
        const heap: Skin = { kind: place === "winter" ? "cotton" : "sand", colour: rock };
        for (let clod = 0; clod < 18; clod++) {
            const turn = (clod / 18) * whole;
            mould.blob(heap, Math.cos(turn) * (earth ? 92 : 112), Math.sin(turn) * (earth ? 84 : 100), -8, 26 + 14 * luck(clod, 1), 24, 9 + 6 * luck(clod, 2), 0.3, clod, 2, 14);
        }
        mould.lathe({ kind: mark === "stripes" ? "enamel" : "stone", colour: base }, 0, 0, -8, eased([[earth ? 86 : 100, 0], [half + 3, 12], [half - 2, 20], [0, 20.6]], [0, 8, 2, 0], 4), 56);
        ringed(mould, half - 6, insideOf(wood), 5);
        mould.within(moved(0, 0, 12.4), () => ringed(mould, half - 5, insideOf(wood), 5));
        if (!earth) for (let root = 0; root < 9; root++) {
            const turn = 0.2 + root * 0.69 + 0.2 * luck(root, 7);
            const [x, y, long] = [Math.cos(turn), Math.sin(turn), 118 + 24 * luck(root, 3)];
            mould.tube({ kind: "stone", colour: [base, dark, light][root % 3] }, splined([[x * 66, y * 66, 8], [x * 92, y * 92, 1], [x * long + y * 9, y * long - x * 9, -10]], 4), (share) => 15 - 9 * share, 9);
        }
        if (mark === "dots") for (const [x, y, size] of [[-104, 40, 1], [112, 46, 0.8], [-84, 66, 0.62]] as const) mould.within(placed(moved(x, y, -4), sized(size)), () => {
            mould.lathe(clay(light), 0, 0, 0, eased([[0, 0], [9, 0], [7, 24], [0, 24]], 2), 18);
            mould.lathe(gloss(leaves[1]), 0, 0, 20, eased([[0, 0], [24, 0], [21, 10], [0, 20]], [0, 4, 9, 0]), 26);
        });
        if (mark === "rings" && wood.limb === "slim") for (const [x, y, tall] of [[-106, 36, 34], [104, 44, 26], [118, 20, 40]] as const) mould.lathe(clay("#b7a552"), x, y, -6, eased([[0, 0], [11, 0], [9, tall * 0.6], [0, tall]], [0, 3, 8, 0]), 18);
        if (mark === "ribs" || mark === "faces") for (let stone = 0; stone < 9; stone++) mould.blob({ kind: "stone", colour: ["#b7a58a", "#9d8d78", "#c6b79c"][stone % 3] }, Math.cos(0.1 + stone * 0.36) * 98, Math.sin(0.1 + stone * 0.36) * 88, 0, 15, 13, 11, 0.3, stone, 1.4, 14);
    });
});

const boxOf = (side: number, fallen: boolean) => (side ? ([430, fallen ? 340 : 290, high / 2 + 14, side * 114] as const) : ([190, fallen ? 210 : 150, high / 2 - 2] as const));
const pieceOf = (wood: Wood, look: PieceLook): Wanted => flatToy(`timber ${wood.name} ${look.kind} ${look.side} ${look.gold} ${look.ice} ${look.fallen}`, boxOf(look.side, look.fallen), (mould) => layPiece(mould, wood, look));
const shapes = 4;
const piecesOf = (wood: Wood): Wanted[] => [-1, 0, 1].flatMap((side) => [
    ...Array.from({ length: shapes }, (_, kind) => pieceOf(wood, { side, kind, gold: false, ice: 0, fallen: false })),
    pieceOf(wood, { side, kind: 0, gold: true, ice: 0, fallen: false }),
    ...(wood.iced ? ([1, 2] as const).flatMap((ice) => [0, 1].map((kind) => pieceOf(wood, { side, kind, gold: false, ice, fallen: false }))) : []),
    ...[false, true].map((gold) => pieceOf(wood, { side, kind: 0, gold, ice: 0, fallen: true })),
]);
export const pieceToy = (context: Paint, wood: Wood, place: number, side: number, gold: boolean, ice: 0 | 1 | 2, fallen = false): boolean => showToy(context, pieceOf(wood, { side, gold, ice: fallen ? 0 : ice, kind: gold || fallen ? 0 : place % (ice ? 2 : shapes), fallen }), 0, 0, { others: () => piecesOf(wood) });
export const stumpToy = (context: Paint, wood: Wood): boolean => showToy(context, flatToy(`timber stump ${wood.name}`, [360, 130, -8], (mould) => layStump(mould, wood)), 0, 0);
export const crownToy = (context: Paint, wood: Wood, y: number): boolean => showToy(context, flatToy(`timber crown ${wood.name}`, [460, 420, 40], (mould) => layCrown(mould, wood)), 0, y);

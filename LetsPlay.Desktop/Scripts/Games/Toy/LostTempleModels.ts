import { curve, model } from "./Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { pick } from "./Isle.ts";
import { block } from "./TrailToys.ts";

export const made = (kind: Kind, colour: string, glow = 0): Skin => ({ kind, colour, glow });
export const listed = <Item>(count: number, at: (step: number) => Item): Item[] => Array.from({ length: count }, (_, step) => at(step));
export const dice = (one: number, two: number, three: number): number => lumps(one, two, three) + 0.5;
const turned = (step: number, steps: number) => (step / steps) * Math.PI * 2;
const grey = (light: number) => `rgb(${light}, ${light}, ${light * 0.94})`;
const facing = (mould: Mould, x: number, y: number, z: number, shape: () => void): void => mould.within(placed(moved(x, y, z), spun(-Math.PI / 2, 0)), shape);
const oval = (wide: number, high: number, x = 0, y = 0, sides = 24): Flat[] => listed(sides, (side): Flat => [x + Math.cos(turned(side, sides)) * wide, y + Math.sin(turned(side, sides)) * high]);

export const sandstone = ["#ead09c", "#dfc188", "#d4b47c", "#efdbae", "#d9bd90"];
const stone = (colour: string): Skin => made("stone", colour);
const pale = stone("#f2e0b6");
const dark: Skin = made("clay", "#3a2a24");
const gold: Skin = made("metal", "#f2bf42");
const jade: Skin = made("enamel", "#2fa58b");
const coral: Skin = made("enamel", "#e2573f");
const ember: Skin = made("glow", "#ff9a2a", 0.42);
const timber: Skin = made("wood", "#a8713f");
const moss = ["#7db648", "#5f9d3e", "#96c753"];

const clump = (mould: Mould, x: number, y: number, z: number, reach: number, high: number, light: number, seed: number, sides = 15): void => mould.blob({ kind: "foliage", colour: grey(light), tint: 1 }, x, y, z, reach, reach, high, 0.38, seed, 2.1, sides);
const mossy = (mould: Mould, x: number, y: number, z: number, wide: number, deep: number, high: number, seed: number): void => mould.blob(made("foliage", pick(moss, dice(seed, 3, 1))), x, y, z, wide, deep, high, 0.5, seed, 2, 14);

const leaf = (mould: Mould, [x, y, z]: Vec, turn: number, long: number, wide: number, lift: number, fall: number, light: number, teeth: number, bend = 0.62): void => {
    const [aheadX, aheadY] = [Math.cos(turn), Math.sin(turn)];
    for (const side of [1, -1])
        mould.sheet({ kind: "foliage", colour: grey(light), tint: 1 }, teeth ? 12 : 8, 3, (along, out) => {
            const cut = teeth ? 0.72 + 0.28 * Math.abs(Math.cos(along * teeth)) : 1;
            const half = wide * Math.sin(Math.min(1, along * 1.1 + 0.05) * Math.PI) ** bend * cut * out * side;
            return [x + aheadX * along * long - aheadY * half, y + aheadY * along * long + aheadX * half, z + Math.sin(along * Math.PI * 0.6) * lift - along * along * fall - Math.abs(half) * 0.4];
        }, side);
};

export const roofTree = (variant: number): Mould =>
    variant >= 4 ? roofTree(variant % 4) : model(`temple roof tree ${variant}`, (mould) => {
        const bend = [6, -7, 3, -4][variant];
        mould.tube({ kind: "wood", colour: "#b0926c", along: 2 }, curve([0, 0, -2], [bend, 0, 26], [bend * 0.4, 0, 54]), (share) => 5.4 - 2.4 * share, 9);
        for (let fin = 0; fin < 5; fin++) {
            const [out, down] = [Math.cos(turned(fin, 5) + variant), Math.sin(turned(fin, 5) + variant)];
            mould.tube(made("wood", "#a08460"), curve([out * 13, down * 13, -2], [out * 5, down * 5, 3], [out * 2.4, down * 2.4, 21]), (share) => 2.8 - 1.4 * share, 6);
        }
        for (let place = 0; place < 8; place++) {
            const turn = turned(place, 8) + variant * 1.7 + dice(place, variant, 1) * 0.5;
            const reach = 11 + 5 * dice(place, variant, 2);
            clump(mould, Math.cos(turn) * 24, Math.sin(turn) * 23, 53 + 6 * dice(place, variant, 3), reach, reach * 0.76, 186 + 30 * dice(place, variant, 4), place + variant * 9);
        }
        for (let place = 0; place < 5; place++) {
            const turn = turned(place, 5) + variant;
            clump(mould, Math.cos(turn) * 12.5, Math.sin(turn) * 12, 63 + 4 * dice(place, variant, 5), 13.5, 10.4, 222 + 20 * dice(place, variant, 6), place + variant * 5 + 40);
        }
        clump(mould, bend * 0.4, 0, 70, 12.5, 9.6, 250, variant + 70);
    });

export const domeTree = (variant: number): Mould =>
    variant >= 4 ? domeTree(variant % 4) : model(`temple dome tree ${variant}`, (mould) => {
        mould.tube({ kind: "wood", colour: "#8f6a48", along: 2 }, curve([0, 0, -2], [variant % 2 ? 4 : -4, 0, 12], [0, 0, 30]), (share) => 6 - 2.2 * share, 8);
        const [wide, tall] = [[19, 20], [23, 15], [16, 25], [21, 18]][variant];
        for (let place = 0; place < 17; place++) {
            const up = 1 - (1.45 * (place + 0.4)) / 17;
            const turn = place * 2.4 + variant * 1.9;
            const out = Math.sqrt(1 - up * up) * wide;
            const reach = 8.6 + 4 * dice(place, variant, 7);
            clump(mould, Math.cos(turn) * out, Math.sin(turn) * out, 38 + up * tall, reach, reach * 0.8, 188 + 62 * (up * 0.5 + 0.5) + 8 * dice(place, variant, 8), place * 3 + variant, 14);
        }
        clump(mould, 0, 0, 37, wide * 0.86, tall * 0.8, 190, variant + 90, 20);
    });

export const treeFern = (variant: number): Mould =>
    variant >= 3 ? treeFern(variant % 3) : model(`temple tree fern ${variant}`, (mould) => {
        const [tall, bend] = [[34, 5], [24, -6], [44, -3]][variant];
        mould.tube({ kind: "wood", colour: "#7d5b3d", along: 2 }, curve([0, 0, -2], [bend, 0, tall * 0.5], [bend * 0.4, 0, tall]), (share) => 4.2 - 1.2 * share + 0.6 * Math.abs(Math.sin(share * 22)), 8);
        for (let frond = 0; frond < 13; frond++) {
            const inner = frond > 8;
            leaf(mould, [bend * 0.4, 0, tall], frond * 2.4 + variant, inner ? 19 : 29 + 5 * dice(frond, variant, 1), inner ? 5 : 6.6, inner ? 15 : 11, inner ? 4 : 19, inner ? 250 : 208 + (frond % 3) * 14, 30);
        }
        mould.ball({ kind: "foliage", colour: grey(196), tint: 1 }, bend * 0.4, 0, tall + 1, 4, 4, 3.4);
    });

export const banana = (variant: number): Mould =>
    variant >= 3 ? banana(variant % 3) : model(`temple banana ${variant}`, (mould) => {
        const count = [8, 7, 9][variant];
        mould.tube({ kind: "clay", colour: "#a9b660", along: 2 }, [[0, 0, -2], [0, 0, 9], [0, 0, 17]], (share) => 4 - 1.4 * share, 8);
        for (let paddle = 0; paddle < count; paddle++) {
            const turn = turned(paddle, count) + variant + dice(paddle, variant, 1) * 0.5;
            const long = 25 + 9 * dice(paddle, variant, 2);
            const high = 14 + (paddle % 3) * 5;
            leaf(mould, [Math.cos(turn) * 1.5, Math.sin(turn) * 1.5, high], turn, long, 7.4, 21, 13, 206 + (paddle % 3) * 22, 0, 0.5);
            mould.tube(made("clay", "#dce6a0"), listed(6, (step): Vec => [Math.cos(turn) * (1.5 + (step / 5) * long * 0.9), Math.sin(turn) * (1.5 + (step / 5) * long * 0.9), high + 0.4 + Math.sin((step / 5) * 0.9 * Math.PI * 0.6) * 21 - ((step / 5) * 0.9) ** 2 * 13]), 0.8, 5);
        }
        if (variant === 1) for (let hand = 0; hand < 6; hand++) mould.tube(made("enamel", "#ffd23f"), curve([7, 5, 22 - hand * 1.2], [10 + Math.cos(hand) * 3, 8 + Math.sin(hand) * 3, 17], [9 + Math.cos(hand) * 4, 8 + Math.sin(hand) * 4, 24], 5), 1.5, 6);
    });

export const fern = (variant: number): Mould =>
    variant >= 3 ? fern(variant % 3) : model(`temple fern ${variant}`, (mould) => {
        const count = [9, 7, 11][variant];
        for (let frond = 0; frond < count; frond++) leaf(mould, [0, 0, 1], turned(frond, count) + dice(frond, variant, 1) * 0.5, 13 + 6 * dice(frond, variant, 2), 3.6, 11, 7, 200 + (frond % 3) * 24, 24);
    });

export const bamboo = (variant: number): Mould =>
    model(`temple bamboo ${variant}`, (mould) => {
        for (let cane = 0; cane < 8; cane++) {
            const [turn, out] = [cane * 2.4 + variant, 3 + 8 * dice(cane, variant, 1)];
            const [x, y, tall] = [Math.cos(turn) * out, Math.sin(turn) * out, 46 + 34 * dice(cane, variant, 2)];
            const spine = curve([x, y, -2], [x * 1.1, y * 1.1, tall * 0.6], [x * 2.2, y * 2, tall], 9);
            mould.tube({ kind: "enamel", colour: cane % 3 ? "#b9cf5a" : "#9cc04c", along: 2 }, spine, (share) => 1.9 - 0.7 * share + 0.4 * Number(Math.abs((share * 9) % 1) < 0.1), 7);
            for (let twig = 0; twig < 7; twig++) {
                const [atX, atY, atZ] = spine[Math.min(9, 4 + Math.floor(twig * 0.86))];
                leaf(mould, [atX, atY, atZ], twig * 2.4 + cane, 11 + 5 * dice(twig, cane, 3), 2.5, 4, 8, 208 + (twig % 3) * 20, 0);
            }
        }
    });

export const giantBloom = (variant: number): Mould =>
    model(`temple giant bloom ${variant}`, (mould) => {
        for (let under = 0; under < 6; under++) leaf(mould, [0, 0, 1], turned(under, 6) + variant + 0.4, 27, 7, 5, 6, 200, 0);
        for (let petal = 0; petal < 5; petal++) {
            const turn = turned(petal, 5) + variant * 0.7;
            const [out, down] = [Math.cos(turn), Math.sin(turn)];
            mould.within(placed(moved(out * 12, down * 12, 5), spun(turn), spun(-0.24, 1)), () => {
                mould.ball({ kind: "clay", colour: "#ffffff", tint: 2 }, 0, 0, 0, 10.6, 9, 3.4);
                for (const [x, y, size] of [[3, 3, 1.5], [-2, -4, 1.3], [5, -3, 1.2], [-1, 1, 1]]) mould.ball(made("clay", "#ffe9d6"), x, y, 2.9, size, size, 0.8);
            });
        }
        mould.lathe(made("clay", "#f7a53c"), 0, 0, 4, eased([[0, 1], [5.6, 1], [7.4, 6.6], [6, 7.4], [3.6, 2.4], [0, 2]], [0, 1, 1, 0.8, 1, 0]), 20);
        for (let point = 0; point < 5; point++) mould.ball(made("clay", "#ffe07a"), Math.cos(point * 1.26) * 2.2, Math.sin(point * 1.26) * 2.2, 8, 1.1, 1.1, 2);
    });

export const pavingSlab = (variant: number): Mould =>
    variant >= 4 ? pavingSlab(variant % 4) : model(`temple paving ${variant}`, (mould) => {
        const [wide, deep] = [[17.4, 17], [16.4, 18.4], [18.4, 15.8], [17, 17.6]][variant];
        const loop = [[-1, -1], [0, -1.04], [1, -0.96], [1.05, 0], [0.97, 1], [0, 1.03], [-1, 0.96], [-1.04, 0]].map(([x, y], corner): Flat => [(x * wide) / 2 + (dice(corner, variant, 1) - 0.5) * 1.8, (y * deep) / 2 + (dice(corner, variant, 2) - 0.5) * 1.8]);
        mould.slab({ kind: "stone", colour: "#ffffff", tint: 1 }, [loop], -3, 6.4, 1.8);
        if (variant === 3) mould.tube({ kind: "stone", colour: "#dddddd", tint: 1 }, listed(15, (step): Vec => [Math.cos(step * 0.6) * (1 + step * 0.36), Math.sin(step * 0.6) * (1 + step * 0.36), 3.4]), 0.7, 5);
    });
export const kerb = (variant: number): Mould => variant >= 3 ? kerb(variant % 3) : model(`temple kerb ${variant}`, (mould) => mould.box({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, -3, [13, 10, 15][variant], 6.4 + variant * 0.4, 8.6 + variant, 2.2));

const glyphs: ((mould: Mould, skin: Skin) => void)[] = [
    (mould, skin) => {
        mould.lathe(skin, 0, 0, 0, eased([[3, 0], [3.4, 1.5], [6, 1.5], [6.6, 0]], 0.6), 24);
        for (let ray = 0; ray < 8; ray++) mould.within(spun(turned(ray, 8)), () => mould.slab(skin, [[[9, -2.6], [9, 2.6], [15.6, 0]]], 0, 1.6, 0.7));
    },
    (mould, skin) => mould.tube(skin, listed(26, (step): Vec => [Math.cos(step * 0.5) * (2 + step * 0.52), Math.sin(step * 0.5) * (2 + step * 0.52), 0.3]), 1.5, 6),
    (mould, skin) => {
        mould.tube(skin, ([[-15, 9], [-15, 4], [-9.6, 4], [-9.6, -1], [-4.4, -1], [-4.4, -6], [4.4, -6], [4.4, -1], [9.6, -1], [9.6, 4], [15, 4], [15, 9], [-15, 9]] as const).map(([x, y]): Vec => [x, y, 0.3]), 1.5, 6);
        mould.ball(skin, 0, -12, 0.4, 2.8, 2.8, 1.6);
    },
    (mould, skin) => {
        mould.lathe(skin, 0, 0, 0, eased([[4.4, 0], [4.8, 1.6], [7, 1.6], [7.4, 0]], 0.6), 24);
        mould.ball(skin, 0, 0, 0.4, 2.4, 2.4, 1.6);
        for (const side of [-1, 1]) mould.tube(skin, listed(11, (step): Vec => [Math.cos(0.5 + (step / 10) * 2.1) * 15, side * (Math.sin(0.5 + (step / 10) * 2.1) * 15 - 3.4), 0.3]), 1.5, 6);
    },
    (mould, skin) => {
        for (let petal = 0; petal < 4; petal++) mould.within(spun(turned(petal, 4) + 0.785), () => mould.slab(skin, [oval(5.4, 4, 9.4, 0, 14)], 0, 1.6, 0.8));
        mould.lathe(skin, 0, 0, 0, eased([[0, 1.7], [3, 1.7], [3.6, 0]], 0.6), 16);
    },
];
export const spaceStone = (variant: number): Mould =>
    variant >= 5 ? spaceStone(variant % 5) : model(`temple space ${variant}`, (mould) => {
        for (let part = 0; part < 12; part++) {
            const from = turned(part, 12) + variant * 0.1;
            const loop: Flat[] = [];
            for (let step = 0; step <= 5; step++) loop.push([Math.cos(from + 0.035 + step * 0.0907) * 30, Math.sin(from + 0.035 + step * 0.0907) * 30]);
            for (let step = 5; step >= 0; step--) loop.push([Math.cos(from + 0.035 + step * 0.0907) * 22, Math.sin(from + 0.035 + step * 0.0907) * 22]);
            mould.slab({ kind: "stone", colour: "#ffffff", tint: 2 }, [loop], -4, 8.6 + 0.8 * dice(part, variant, 2), 1.7);
        }
        mould.lathe({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[24, -3], [23.8, 7.4], [21, 7.4], [20, 6.6], [0, 6.8]], [0, 1.6, 0.6, 0.8, 0]), 48);
        mould.within(moved(0, 0, 6.7), () => glyphs[variant](mould, { kind: "stone", colour: "#f0e9da", tint: 1 }));
    });

const caps = [["#cfae78", "#c6a46d", "#d6b782"], ["#d9bc88", "#d0b27c", "#e0c593"], ["#e4cc9a", "#dcc28e", "#ead4a5"], ["#efdab0", "#e8d1a3", "#f3e1bb"], ["#f8e8c6", "#f2dfb8", "#fbeed0"]];
const risers = ["#b3905f", "#a88353", "#bd9a68", "#9f7a4c"];
const courses = (mould: Mould, wide: number, front: number, z: number, high: number, rows: number, seed: number, niches = false, tones = sandstone): void => {
    for (let row = 0; row < rows; row++) {
        const count = Math.max(2, Math.round(wide / 17) + (row % 2));
        for (let place = 0; place < count; place++) {
            if (niches && row === rows - 1 && place % 2) continue;
            const long = wide / count;
            mould.box(stone(pick(tones, dice(place, row + seed * 7, 1))), -wide / 2 + (place + 0.5) * long, front - 3, z + (row * high) / rows, long - 1.1, 6 + 1.4 * dice(place, row + seed * 7, 2), high / rows - 0.9, 1.3);
        }
    }
};
const terraces = (mould: Mould, sizes: readonly (readonly [wide: number, deep: number])[], high: number, seed: number): void =>
    sizes.forEach(([wide, deep], tier) => {
        const top = tier * high + high;
        mould.box(stone(tier % 2 ? "#c8714a" : "#c9a970"), 0, 0, tier * high - (tier ? 1 : 6), wide - 3, deep - 6, high - 2 + (tier ? 1 : 6), 1);
        if (tier) mould.box(stone("#7d5f3c"), 0, 0, tier * high, wide + 9, deep + 10, 1.4, 0.6);
        courses(mould, wide - 2, deep / 2, tier * high, high - 5, 2, seed + tier, tier % 2 === 1, risers);
        const tones = caps[Math.min(4, tier + (sizes.length < 5 ? 1 : 0))];
        const lids = Math.round(wide / 21);
        for (let lid = 0; lid < lids; lid++) mould.box(stone(pick(tones, dice(lid, tier, seed))), ((lid + 0.5) / lids - 0.5) * (wide + 5), deep / 2 - 7, top - 5, (wide + 5) / lids - 0.8, 19, 5.2 + 0.7 * dice(lid, tier, seed + 1), 1.6);
        for (const side of [-1, 1]) {
            const long = Math.round((deep - 16) / 21);
            for (let lid = 0; lid < long; lid++) mould.box(stone(pick(tones, dice(lid, tier + 9, seed + side))), side * (wide / 2 - 8.5), -deep / 2 + ((lid + 0.5) * (deep - 16)) / long, top - 5, 22, (deep - 16) / long - 0.8, 5.2 + 0.7 * dice(lid, tier + 9, seed), 1.6);
        }
    });
const stairs = (mould: Mould, wide: number, front: number, back: number, high: number, steps: number): void => {
    for (let step = 0; step < steps; step++) {
        const from = front + ((back - front) * step) / steps;
        mould.box(stone(step % 2 ? "#f0ddb0" : "#e4cb98"), 0, (from + back) / 2 - 2, -2, wide, from - back + 4, 2 + ((step + 1) * high) / steps, 0.9);
    }
};
export const sun = (mould: Mould, reach: number, tones?: readonly [string, string, string]): void => {
    const [bright, other, face]: Skin[] = tones ? tones.map(stone) : [made("enamel", "#ffc93c", 0.12), made("enamel", "#ff9f2e", 0.1), dark];
    for (let ray = 0; ray < 12; ray++) mould.within(spun(turned(ray, 12)), () => mould.slab(ray % 2 ? bright : other, [[[reach * 0.8, -reach * 0.2], [reach * 0.8, reach * 0.2], [reach * (ray % 2 ? 1.3 : 1.56), 0]]], 0.4, 2.2, 0.8));
    mould.lathe(bright, 0, 0, 0, eased([[0, 0], [reach, 0], [reach, 3.6], [reach * 0.74, 3.6], [reach * 0.7, 2.6], [0, 3.4]], [0, 0.6, 1.4, 0.6, 0.6, 0]), 28);
    for (const side of [-1, 1]) mould.ball(face, side * reach * 0.3, -reach * 0.14, 3, reach * 0.13, reach * 0.15, 0.9);
    mould.tube(face, listed(7, (step): Vec => [Math.cos(0.4 + (step / 6) * 2.3) * reach * 0.4, reach * 0.04 + Math.sin(0.4 + (step / 6) * 2.3) * reach * 0.36, 3.2]), reach * 0.06, 5);
};
const serpent = (mould: Mould, x: number, front: number, back: number, high: number): void => {
    const spots = listed(23, (step): Vec => {
        const share = step / 22;
        return [x + Math.sin(share * 19) * 1.5, back + (front - back) * share, high * (1 - share) + 7];
    });
    mould.tube(jade, spots, 5.6, 10);
    spots.forEach(([atX, atY, atZ], place) => place % 2 && mould.ball(place % 4 === 1 ? gold : coral, atX, atY + 1.6, atZ + 4.6, 2.9, 2.4, 2));
    mould.within(moved(x, front + 9, 9), () => {
        for (let plume = 0; plume < 9; plume++) {
            const turn = Math.PI + (plume / 8) * Math.PI;
            mould.within(placed(moved(0, -6, 3 + (plume % 2) * 0.4), spun(-0.5, 0)), () => mould.slab(plume % 2 ? gold : coral, [oval(9, 3, Math.cos(turn) * 10, Math.sin(turn) * 10, 12).map(([atX, atY]): Flat => {
                const [offX, offY] = [atX - Math.cos(turn) * 10, atY - Math.sin(turn) * 10];
                return [Math.cos(turn) * (10 + offX) - Math.sin(turn) * offY, Math.sin(turn) * (10 + offX) + Math.cos(turn) * offY];
            })], 0, 2, 0.8));
        }
        mould.blob(jade, 0, 1, 5, 11, 13, 7.6, 0.14, x, 1.4, 22);
        mould.blob(made("enamel", "#d8433c"), 0, 5, -2, 8.6, 9.6, 3.2, 0.1, x + 2, 1.4, 16);
        mould.blob(jade, 0, 4, -6, 9.6, 11, 3.4, 0.12, x + 4, 1.4, 18);
        for (const side of [-1, 1]) {
            mould.ball(made("enamel", "#fff4d8"), side * 6, 5, 10.4, 3.6, 3, 3.6);
            mould.ball(dark, side * 6.4, 7.6, 10.6, 1.7, 1.4, 2);
            mould.lathe(made("enamel", "#fff4d8"), side * 5.4, 12.6, -3.4, eased([[0, 5], [1.7, 5], [0.2, 0]], 0.4), 7);
        }
    });
};

export const greatPyramid = (): Mould =>
    model("temple great pyramid", (mould) => {
        const [high, tiers] = [34, 5];
        const sizes = listed(tiers, (tier) => [256 - tier * 42, 160 - tier * 26] as const);
        terraces(mould, sizes, high, 1);
        const [top, front, back] = [high * tiers, 98, 25];
        stairs(mould, 50, front, back, top, 30);
        for (const side of [-1, 1]) serpent(mould, side * 31, front + 2, back - 2, top + 1);
        mould.within(moved(0, -3, top), () => {
            mould.box(stone("#a98652"), 0, 0, -1, 70, 44, 30, 1.4);
            for (const side of [-1, 1]) mould.within(moved(side * 24, 0), () => courses(mould, 25, 23.4, 0, 29, 3, 20 + side));
            facing(mould, 0, 22, 0, () => {
                mould.slab(dark, [block(19, 25, 0, -12)], 0, 0.9, 0.2);
                mould.slab(ember, [block(13, 21, 0, -10)], 0.6, 0.8, 0.2);
                mould.slab(pale, [block(26, 5, 0, -26.4)], 0, 5, 1.2);
            });
            mould.box(jade, 0, 0, 29, 77, 50, 6, 1.6);
            for (let disc = 0; disc < 7; disc++) facing(mould, -30 + disc * 10, 25, 32, () => mould.lathe(disc % 2 ? coral : gold, 0, 0, 0, eased([[0, 1.6], [2.4, 1.6], [2.8, 0]], 0.6), 12));
            mould.box(pale, 0, 0, 35, 72, 46, 5, 1.6);
            mould.box(stone("#dcbf88"), 0, -2, 39, 48, 26, 9, 1.8);
            facing(mould, 0, 12, 55, () => sun(mould, 15));
        });
        for (const [x, y, z, wide, seed] of [[-104, 66, 34, 20, 1], [-124, 74, 14, 11, 2], [114, 60, 34, 13, 3], [-74, 52, 68, 14, 4], [96, 46, 68, 12, 5], [70, 36, 102, 11, 6], [-54, 24, 136, 9, 7], [88, 78, 4, 12, 8], [-36, 14, 170, 7, 9], [122, 74, 30, 9, 10]]) {
            mossy(mould, x, y, z, wide, 8, 5.6, seed);
            mossy(mould, x + wide * 0.5, y + 7, z - 5, wide * 0.44, 4, 8, seed + 20);
            if (seed % 2) mossy(mould, x - wide * 0.4, y + 8, z - 9, wide * 0.3, 3.4, 9, seed + 40);
        }
    });

export const lostPyramid = (): Mould =>
    model("temple lost pyramid", (mould) => {
        terraces(mould, [[250, 190], [204, 150], [156, 112]], 34, 30);
        stairs(mould, 48, 112, 40, 102, 20);
        mould.within(moved(0, 4, 102), () => {
            mould.box(stone("#a98652"), 0, -10, -1, 92, 50, 54, 1.8);
            for (const side of [-1, 1]) mould.within(moved(side * 32.5, 0), () => courses(mould, 27, 18, 0, 52, 4, 50 + side));
            facing(mould, 0, 15.4, 0, () => {
                mould.slab(dark, [block(38, 46, 0, -23)], 0, 1, 0.2);
                mould.slab(pale, [block(50, 8, 0, -48)], 0, 8, 1.8);
                for (const side of [-1, 1]) mould.slab(pale, [block(6, 45, side * 20, -22)], 0, 5, 1.6);
            });
            mould.box(pale, 0, -10, 52, 104, 60, 7, 2);
            facing(mould, 0, 20, 57, () => mould.lathe(jade, 0, 0, 0, eased([[0, 3], [6, 3], [7, 0]], 1), 18));
        });
        const bark: Skin = made("wood", "#d8c09a");
        for (const [x, y, z, seed] of [[-52, 34, 104, 1], [-36, 26, 118, 2], [40, 26, 122, 3], [57, 36, 100, 4], [-70, 50, 70, 5], [78, 46, 68, 6], [-12, 6, 160, 7]]) mould.tube(bark, [...curve([x * 0.16, -14, 186], [x * 0.7, 12, 172], [x * 0.92, 24, 140], 6), ...curve([x, 27, 130], [x * 1.06, y, z + 14], [x * 1.2, y + 8, z - 8 - seed], 6)], (share) => 6 - 3.2 * share, 8);
        mould.tube(bark, curve([0, -14, 158], [9, -14, 184], [-4, -14, 214]), (share) => 13 - 5 * share, 12);
        for (let place = 0; place < 9; place++) {
            const turn = turned(place, 9);
            clump(mould, Math.cos(turn) * 50, -14 + Math.sin(turn) * 40, 220 + 8 * dice(place, 1, 5), 23 + 7 * dice(place, 1, 2), 16, 196 + 22 * dice(place, 1, 3), place + 3, 22);
        }
        for (let place = 0; place < 5; place++) clump(mould, Math.cos(turned(place, 5) + 0.4) * 24, -14 + Math.sin(turned(place, 5) + 0.4) * 20, 238 + 6 * dice(place, 2, 5), 24, 15, 212 + 20 * dice(place, 2, 3), place + 33, 22);
        clump(mould, 0, -14, 252, 20, 12, 232, 77, 22);
        for (const [x, y, z, wide, seed] of [[-108, 88, 34, 22, 1], [92, 90, 34, 26, 2], [-88, 70, 68, 16, 3], [104, 66, 60, 14, 4], [56, 56, 102, 12, 5], [-118, 96, 10, 16, 6]]) {
            mossy(mould, x, y, z, wide, 9, 7, seed);
            mossy(mould, x + wide * 0.4, y + 8, z - 9, wide * 0.42, 4, 12, seed + 20);
        }
    });

export const idol = (variant: number): Mould =>
    variant >= 4 ? idol(variant % 4) : model(`temple idol ${variant}`, (mould) => {
        const dyed = [jade, coral, gold, made("enamel", "#3f7fc4")][variant];
        mould.box(stone("#c3a878"), 0, 0, -4, 60, 42, 13, 3);
        mould.box(stone("#dcc391"), 0, 0, 6, 47, 32, 58, 9);
        mould.box(stone("#e6cf9f"), 0, 1, 54, 52, 35, 48, 11);
        for (const side of [-1, 1]) {
            mould.box(stone("#d4b981"), side * 25, 2, 62, 9, 16, 26, 4);
            mould.lathe(gold, side * 26, 11, 62, eased([[0, 0], [5.4, 0], [5.4, 4], [0, 4]], 1.4), 16);
            facing(mould, side * 11, 17.4, 88, () => mould.lathe(stone("#8d7147"), 0, 0, 0, eased([[0, 0.4], [6.4, 0.6], [8.4, 2], [10, 0]], 0.8), 20));
            mould.tube(stone("#d4b981"), curve([side * 24, 6, 46], [side * 27, 17, 26], [side * 7, 18, 25]), 5, 9);
        }
        mould.blob(stone("#efdcb2"), 0, 19, 78, 5.6, 5, 9, 0.08, 1, 1.3, 14);
        facing(mould, 0, 18, 63, () => mould.slab(stone("#8d7147"), [block(26, 6)], -1, 2, 0.6));
        facing(mould, 0, 16.4, 25, () => mould.lathe(dyed, 0, 0, 0, eased([[0, 3], [5, 3], [6.4, 0]], 1), 18));
        for (let plume = -2; plume <= 2; plume++) mould.box((plume + variant) % 2 ? stone("#d4b981") : dyed, plume * 9.6, 0, 100, 8.4, 26, 14 - Math.abs(plume) * 3, 2.6);
        mould.box(pale, 0, 1, 97, 55, 37, 6, 2);
        mossy(mould, -16, 8, 104, 12, 8, 5, 3);
        mossy(mould, -23, 14, 97, 6, 5, 12, 4);
        mossy(mould, 22, 16, 9, 10, 6, 5, 5);
    });

const totemColours = ["#2fa58b", "#e2573f", "#f2b63c"] as const;
export const singingTotem = (): Mould =>
    model("temple totem", (mould) => {
        mould.box(stone("#cdb283"), 0, 0, -4, 44, 32, 12, 3);
        totemColours.forEach((colour, face) => {
            const z = 7 + face * 38;
            const skin: Skin = made("painted", colour);
            mould.box(skin, 0, 0, z, 34 - face * 2, 26, 37, 6);
            mould.box(made("painted", "#fff1d2"), 0, 1, z + 30, 37 - face * 2, 28, 6, 2);
            for (const side of [-1, 1]) {
                mould.ball(made("enamel", "#fff6e2"), side * 8, 12.6, z + 22, 5.6, 3, 5.6);
                mould.ball(dark, side * 8, 15.2, z + 22, 2.6, 1.6, 3);
                mould.ball(made("painted", face === 1 ? "#f2b63c" : "#e2573f"), side * 17, 3, z + 14, 4, 5, 6);
            }
            mould.ball(made("painted", "#fff1d2"), 0, 14, z + 15, 3, 3.4, 4);
        });
        for (const side of [-1, 1]) for (let plume = 0; plume < 4; plume++) mould.within(placed(moved(side * 13, 0, 98 - plume * 6), spun(side * (-0.62 + plume * 0.24), 1)), () => mould.box(made("painted", plume % 2 ? "#e2573f" : "#f2b63c"), side * (17 - plume * 2), 0, 0, 34 - plume * 5, 6, 8, 2.6));
        for (let plume = -2; plume <= 2; plume++) mould.within(placed(moved(plume * 5, 0, 118), spun(plume * 0.24, 1)), () => mould.box(made("painted", plume % 2 ? "#e2573f" : "#2fa58b"), 0, 0, 0, 6, 5, 22 - Math.abs(plume) * 3, 2.4));
    });

export const sunGate = (): Mould =>
    model("temple sun gate", (mould) => {
        mould.box(stone("#c3a878"), 0, 0, -4, 128, 44, 11, 2.6);
        mould.box(pale, 0, 26, -4, 60, 18, 7, 2);
        for (const side of [-1, 1]) {
            mould.box(stone("#a98652"), side * 39, 0, 6, 30, 26, 78, 2);
            mould.within(moved(side * 39, 0), () => courses(mould, 32, 14, 6, 78, 5, 60 + side));
            mould.box(pale, side * 39, 0, 82, 39, 33, 7, 2);
            mould.box(gold, side * 39, 0, 44, 35, 30, 4, 1.4);
            facing(mould, side * 39, 16.4, 64, () => mould.lathe(jade, 0, 0, 0, eased([[0, 3], [5, 3], [6.4, 0]], 1), 16));
        }
        mould.box(stone("#e6cf9f"), 0, 0, 89, 118, 26, 17, 3);
        mould.box(pale, 0, 0, 105, 126, 31, 6, 2);
        facing(mould, 0, 14, 108, () => sun(mould, 17));
        for (const [x, z, wide, seed] of [[-46, 111, 16, 1], [-56, 100, 7, 2], [50, 111, 10, 3], [32, 7, 12, 4], [-58, 8, 12, 5]]) mossy(mould, x, 6, z, wide, 12, 5, seed);
        for (const [x, long, seed] of [[-30, 30, 1], [-20, 20, 2], [26, 26, 3]]) mould.tube(made("foliage", "#5f9d3e"), listed(7, (step): Vec => [x + Math.sin(step + seed) * 1.6, 15.6, 92 - (step / 6) * long]), (share) => 2 - share + 0.8 * Math.abs(Math.sin(share * 12)), 6);
    });

export const stoneHead = (): Mould =>
    model("temple stone head", (mould) => mould.within(placed(moved(0, 12, -6), spun(0.46, 0)), () => {
        const [skin, soft] = [stone("#cdb588"), stone("#dac599")];
        mould.blob(skin, 0, 0, 40, 47, 40, 50, 0.07, 3, 1.4, 44);
        mould.blob(stone("#b99d6c"), 0, -3, 66, 50, 42, 27, 0.05, 5, 1.4, 44);
        for (let plate = -2; plate <= 2; plate++) mould.within(placed(moved(0, 0, 63), spun(plate * 0.42)), () => mould.box(plate % 2 ? stone("#cdb588") : jade, 0, 41, 0, 13, 6, 12, 2.4));
        for (const side of [-1, 1]) {
            mould.tube(soft, curve([side * 5, 37, 52], [side * 18, 42, 58], [side * 33, 25, 50]), 4.4, 10);
            mould.blob(soft, side * 18, 33.5, 41, 10.4, 6, 7, 0.05, side + 4, 1.3, 20);
            mould.tube(stone("#8d7147"), curve([side * 9, 40.4, 40], [side * 18, 42.6, 36], [side * 27, 35, 40]), 1.5, 7);
            mould.blob(skin, side * 46, 2, 36, 8, 12, 17, 0.1, side + 7, 1.3, 20);
            mould.lathe(gold, side * 48, 10, 15, eased([[0, 0], [6, 0], [6, 5], [0, 5]], 1.6), 16);
            mould.blob(soft, side * 24, 27, 24, 13, 9, 11, 0.06, side + 12, 1.3, 20);
        }
        mould.blob(soft, 0, 41, 34, 10.6, 8, 7.4, 0.05, 1, 1.3, 20);
        mould.blob(soft, 0, 38, 44, 5.6, 6, 12, 0.04, 2, 1.3, 16);
        for (const up of [19, 12]) mould.tube(stone("#d8b98a"), curve([-15, 32, up], [0, 46, up + 1], [15, 32, up]), 4.2, 10);
        mould.tube(stone("#8d7147"), curve([-15, 34.4, 15.4], [0, 47, 16], [15, 34.4, 15.4]), 1.2, 6);
        for (const [x, y, z, wide, seed] of [[-14, 6, 91, 25, 1], [16, -2, 92, 18, 2], [-34, 14, 80, 13, 3], [-41, 16, 66, 8, 4], [26, 14, 86, 9, 5], [38, 30, 3, 14, 6], [-36, 32, 3, 17, 7]]) mossy(mould, x, y, z, wide, wide * 0.8, 6, seed);
    }));

export const stoneBridge = (): Mould =>
    model("temple stone bridge", (mould) => {
        for (let part = -3; part <= 3; part++) mould.box(stone(pick(sandstone, dice(part + 9, 1, 3))), part * 9.6, 0, -16 + 3.2 * Math.cos(part * 0.42), 9.2, 50, 15.4, 1.8);
        for (const side of [-1, 1]) {
            for (let part = -3; part <= 3; part++) mould.box(stone(pick(sandstone, dice(part + 9, side + 4, 3))), part * 9.6, side * 27, -18 + 3.2 * Math.cos(part * 0.42), 9, 8, 26 + (part % 2 ? 0 : 1.6), 2);
            for (const end of [-1, 1]) {
                mould.box(pale, end * 35, side * 27, -16, 13, 13, 31, 2.4);
                mould.ball(end * side > 0 ? jade : gold, end * 35, side * 27, 18, 5, 5, 4.4);
            }
        }
    });

export const boulderBall = (mould: Mould): void => {
    mould.blob(stone("#e0cb9c"), 0, 0, 0, 13.6, 13.6, 13.6, 0.07, 3, 1.6, 26);
    for (const [turn, lean] of [[0, 0.3], [1.3, -0.5], [2.3, 0.9]]) mould.within(placed(spun(turn), spun(lean, 0)), () => mould.tube(stone("#a4895a"), listed(15, (step): Vec => [Math.cos(step * 0.2) * 13.3, 0, Math.sin(step * 0.2) * 13.3]), 1.1, 5));
};

export const campTent = (): Mould =>
    model("temple camp tent", (mould) => {
        const [wide, high, deep] = [33, 50, 62];
        for (const side of [-1, 1]) {
            for (let strip = 0; strip < 5; strip++) mould.sheet(made("cloth", strip % 2 ? "#f3e2b8" : "#d9793a"), 7, 8, (across, down) => [side * down ** 1.06 * wide, -deep / 2 + ((strip + across) * deep) / 5, high - down * high * 0.96 + Math.sin(down * Math.PI) * 2.6 - Math.sin(((strip + across) / 5) * Math.PI) * 3 * (1 - down)], side);
            mould.sheet(made("cloth", "#e8d3a0"), 6, 8, (across, down) => [side * (down * wide * (0.24 + 0.76 * across)), deep / 2 - 1 + (1 - across) * 9 * down, high - 2 - down * high * 0.95], -side);
            for (const end of [-1, 1]) {
                mould.tube(timber, [[side * -4, end * (deep / 2 + 1), high + 8], [side * (wide + 3), end * (deep / 2 + 3), -2]], 1.5, 7);
                mould.tube(made("cloth", "#fff1cf"), [[side * wide * 0.7, end * deep * 0.4, high * 0.34], [side * (wide + 17), end * deep * 0.46, 0]], 0.6, 5);
                mould.post(timber, side * (wide + 17), end * deep * 0.46, -2, 1.3, 7, 0.4);
            }
        }
        mould.tube(timber, [[0, -deep / 2 - 6, high + 2], [0, deep / 2 + 6, high + 2]], 1.7, 7);
        mould.box(made("cloth", "#5b3a32"), 0, 0, -1, wide * 1.7, deep - 6, 2.6, 0.8);
    });

export const plane = (): Mould =>
    model("temple stranded plane", (mould) => {
        const red: Skin = made("enamel", "#e4472f");
        const cream: Skin = made("enamel", "#fff0d0");
        mould.within(spun(Math.PI / 2, 1), () => {
            mould.lathe(red, 0, 0, -58, eased([[0, 0], [3, 0], [9, 34], [14, 70], [14.6, 92], [12, 104], [0, 105]], [0, 1, 10, 12, 8, 3, 0], 5), 26);
            mould.lathe(cream, 0, 0, 28, eased([[14.4, 0], [15.4, 1], [15.4, 7], [14.4, 8]], 0.8), 26);
            mould.lathe(made("metal", "#8b8f98"), 0, 0, 46, eased([[0, 0], [10, 0], [6, 7], [0, 9]], 2), 18);
        });
        for (const [z, wide, lean] of [[-9, 154, 0], [27, 146, 0.02]]) mould.within(placed(moved(20, 0, z), spun(lean, 0)), () => {
            mould.box(red, 0, 0, 0, 30, wide, 4.4, 2.1);
            for (const side of [-1, 1]) mould.box(cream, 0, side * wide * 0.34, 0.3, 30.4, 12, 4.4, 1.6);
        });
        for (const side of [-1, 1]) for (const x of [10, 31]) mould.tube(timber, [[x, side * 47, -7], [x, side * 47, 30]], 1.2, 6);
        mould.box(red, -54, 0, 4, 17, 50, 3.6, 1.7);
        mould.within(moved(-56, 0, 5), () => facing(mould, 0, 1.6, 0, () => mould.slab(cream, [[[-9, 0], [11, 0], [2, -25], [-8, -25]]], -1.6, 3.4, 1.4)));
        mould.lathe(dark, -8, 0, 11, eased([[0, 0], [9, 0], [8, 4], [0, 4.6]], 1), 18);
        const pilot: Skin = made("felt", "#8a5a34");
        mould.ball(pilot, -10, 0, 17, 6, 6, 7);
        mould.ball(pilot, -9, 0, 28, 6.6, 6.6, 6.2);
        for (const side of [-1, 1]) {
            mould.ball(made("felt", "#e8b98a"), -10, side * 7, 28, 2.4, 2.4, 3);
            mould.ball(made("glass", "#6fc3e8"), -3.4, side * 2.8, 29.4, 2, 2.6, 2.6);
        }
        mould.within(placed(moved(56, 0, 0), spun(0.7, 0)), () => mould.box(timber, 0, 0, -26, 3, 5.4, 52, 1.4));
        for (const side of [-1, 1]) mould.within(placed(moved(24, side * 14, -24), spun(Math.PI / 2, 0)), () => mould.lathe(dark, 0, 0, -2.4, eased([[0, 0], [8, 0], [8, 5], [0, 5]], 2), 18));
    });

export const parachute = (): Mould =>
    model("temple parachute", (mould) => {
        const panels = 10;
        for (let panel = 0; panel < panels; panel++) mould.sheet(made("cloth", panel % 2 ? "#fff1d2" : "#f08a2e"), 5, 8, (across, down) => {
            const turn = ((panel + across) / panels) * Math.PI * 2;
            const out = Math.sin(down * 1.6) * 33 * (1 - 0.06 * Math.sin(across * Math.PI) * down);
            return [Math.cos(turn) * out, Math.sin(turn) * out, 62 + Math.cos(down * 1.6) * 19 - Math.max(0, Math.sin(turn)) * 7 * down];
        });
        for (let rope = 0; rope < 8; rope++) mould.tube(made("cloth", "#fff1d2"), [[Math.cos(turned(rope, 8)) * 32, Math.sin(turned(rope, 8)) * 32, 61], [4, 6, 24]], 0.5, 4);
        mould.within(placed(moved(4, 6, 4), spun(0.4), spun(0.16, 1)), () => {
            mould.box(timber, 0, 0, 0, 23, 21, 19, 1.6);
            for (const up of [2, 14]) mould.box(made("wood", "#d9a566"), 0, 0, up, 24.6, 22.6, 3.4, 1);
            for (const side of [-1, 1]) mould.box(made("wood", "#d9a566"), side * 10.6, 10.6, 0, 3, 2, 19, 0.8);
        });
    });

export const toucan = (): Mould =>
    model("temple toucan", (mould) => {
        mould.blob(dark, 0, 0, 9, 6, 5.4, 8, 0.05, 1, 1.3, 16);
        mould.ball(made("enamel", "#fff6e2"), 1.8, 2, 13, 4.2, 4.2, 4.8);
        mould.ball(dark, 1, 0, 18, 5, 4.8, 4.8);
        mould.tube(made("enamel", "#ff9f2e"), curve([5, 1.6, 18], [13, 3, 21], [17, 4, 14]), (share) => 3.2 - 1.8 * share, 9);
        mould.ball(made("enamel", "#5cc3ff"), 3.4, 4, 19, 1.8, 1.4, 1.8);
        mould.ball(dark, 4, 5, 19, 0.9, 0.8, 0.9);
        mould.tube(dark, [[-4, -1, 6], [-12, -2, -1]], (share) => 3 - share, 7);
    });
export const torchPost = (): Mould =>
    model("temple torch", (mould) => {
        mould.box(stone("#d4b47c"), 0, 0, -3, 16, 16, 9, 2.2);
        mould.post(timber, 0, 0, 4, 3.2, 34, 1, 2.8);
        for (const up of [13, 29]) mould.lathe(gold, 0, 0, up, eased([[3, -1.4], [4.6, 0], [3, 1.4]], 0.8), 12);
        mould.lathe(made("metal", "#a8683a"), 0, 0, 35, eased([[0, 0], [4, 0], [9.4, 9], [8, 10], [0, 7]], [0, 1, 1.4, 0.6, 0]), 18);
        mould.ball(ember, 0, 0, 43, 6.4, 6.4, 2.4);
    });

import type { Point, Random } from "../Contract.ts";
import { apart, clamp, mix, nearestOn } from "../Geometry.ts";
import type { Course } from "../MiniGames/MiniGolf.ts";
import { between } from "../Random.ts";
import { type Paint, shade } from "../Scenery.ts";
import type { Lump } from "./Clay.ts";
import { bone, both, clay, egg, eyes, gloss, limb, sculpt, sides, where } from "./Clay.ts";
import type { Diorama, Stand } from "./Diorama.ts";
import type { Coat, Ground, Laid, Lake, Land, Thing } from "./GolfCourse.ts";
import { along, closed, curbDown, dashes, drop, layBorder, layGround, layRing, markSpot, of, sightsOf, soft } from "./GolfCourse.ts";
import { blend, colourOf, froth } from "./Isle.ts";
import { domeTree, treeFern } from "./LostTempleModels.ts";
import { curve, model, mushroom, rock, tuft } from "./Models.ts";
import type { Flat, Frame, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun, still } from "./Mould.ts";
import { facade, fieldstone, graded, layWater, lily, luck, whole } from "./Props.ts";
import { drawPlume } from "./Smoke.ts";
import type { Build, Wanted } from "./Toys.ts";
import { drawToy } from "./Toys.ts";

const ivory = clay("#e9dbb8");
const horn = clay("#f2e4c4");
const dark = clay("#3a2c2a");
const blush = clay("#ec8f86");
const wood: Skin = { kind: "wood", colour: "#8f6340", along: 2 };
const greens = ["#6a9c42", "#86ad48", "#4f8c4c", "#9db44e"] as const;
const stones = ["#a08d7a", "#8d7f78", "#b39c7c", "#96877f"] as const;
const grey = (light: number) => `rgb(${light}, ${light}, ${Math.round(light * 0.93)})`;
const leafy = (light: number): Skin => ({ kind: "foliage", colour: grey(light), tint: 1 });

const frond = (mould: Mould, spine: readonly Vec[], wide: number, pairs: number, light: number, droop = 0.4): void => {
    mould.tube({ kind: "clay", colour: grey(light - 40), tint: 1 }, spine, (share) => 1.5 - share, 5);
    mould.wear(leafy(light));
    for (let pair = 0; pair < pairs; pair++) {
        const share = (pair + 0.9) / (pairs + 0.5);
        const place = share * (spine.length - 1);
        const [from, to] = [spine[Math.floor(place)], spine[Math.min(spine.length - 1, Math.floor(place) + 1)]];
        const at = (axis: 0 | 1 | 2) => mix(from[axis], to[axis], place % 1);
        const way = [to[0] - from[0], to[1] - from[1], to[2] - from[2]] as const;
        const [flat, step] = [Math.hypot(way[0], way[1]) || 1, Math.hypot(...way) || 1];
        const [aheadX, aheadY, aheadZ] = [way[0] / step, way[1] / step, way[2] / step];
        const long = wide * Math.sin(Math.min(1, share * 0.86 + 0.16) * Math.PI) ** 0.75;
        const half = ((spine.length - 1) * step * 0.62) / pairs;
        for (const side of sides) {
            const [outX, outY] = [(-way[1] / flat) * side, (way[0] / flat) * side];
            const spot = (out: number, on: number): Vec => [at(0) + outX * long * out + aheadX * on, at(1) + outY * long * out + aheadY * on, at(2) + aheadZ * on - long * droop * out * out];
            const corner = (out: number, on: number, tilt: number) => mould.corner(...spot(out, on), outX * droop * out + aheadX * tilt, outY * droop * out + aheadY * tilt, 1);
            const [root, back, front, tip] = [corner(0, 0, 0), corner(0.42, long * 0.16 - half, -0.5), corner(0.42, long * 0.16 + half, 0.5), corner(1, long * 0.42, 0)];
            mould.face(root, back, tip);
            mould.face(root, tip, front);
        }
    }
};
const crowned = (mould: Mould, [x, y, z]: Vec, count: number, long: number, lift: number, fall: number, wide: number, pairs: number, seed: number, droop = 0.4): void => {
    for (let leaf = 0; leaf < count; leaf++) {
        const [turn, reach] = [(leaf / count) * whole + seed + 0.4 * (luck(seed, leaf) - 0.5), long * (0.84 + 0.32 * luck(seed + 3, leaf))];
        const at = (out: number, up: number): Vec => [x + Math.cos(turn) * reach * out, y + Math.sin(turn) * reach * out, z + up];
        frond(mould, curve(at(0.04, 0), at(0.5, lift * (1.5 + 0.5 * luck(seed + 5, leaf))), at(1, lift - fall), pairs > 5 ? 7 : 4), wide, pairs, leaf % 2 ? 214 : 248, droop);
    }
};
const curled = (mould: Mould, x: number, y: number, high: number, reach: number, side: 1 | -1): void =>
    mould.tube({ kind: "clay", colour: "#c3cf6a" }, [[x, y, 0], [x + side, y, high * 0.6], ...Array.from({ length: 15 }, (_, step): Vec => [x + side * (reach + 1 - Math.cos(step * 0.56) * reach * (1 - step / 17)), y + step * 0.12, high + Math.sin(step * 0.56) * reach * (1 - step / 17)])], (share) => 1.9 - share * 0.7, 7);

const giantFern = (variant: number, isSmall = false): Mould =>
    model(`dino fern ${variant % 3} ${isSmall}`, (mould) => {
        const [count, long, lift] = [[10, 33, 15], [8, 38, 20], [12, 29, 11]][variant % 3];
        if (isSmall) return crowned(mould, [0, 0, 1], count - 1, long, lift, lift * 0.9, 12, 5, variant + 1);
        crowned(mould, [0, 0, 1], count, long, lift, lift * 0.9, 10.5, 11, variant + 1);
        crowned(mould, [0, 0, 2], 4, long * 0.6, lift * 1.5, 4, 7.5, 8, variant + 4);
        for (const [place, [x, y, high, reach]] of ([[5, 5, 22, 4.6], [-6, 4, 17, 3.8], [1, 9, 13, 3.4]] as const).slice(0, 2 + (variant % 2)).entries()) curled(mould, x, y, high, reach, place % 2 ? -1 : 1);
    });

const cycad = (variant: number): Mould =>
    model(`dino cycad ${variant % 3}`, (mould) => {
        const [high, reach] = [[22, 11.5], [38, 10], [13, 13]][variant % 3];
        mould.lathe({ kind: "wood", colour: "#7c5a3c" }, 0, 0, -2, eased([[0, 0], [reach, 0], [reach * 1.08, high * 0.4], [reach * 0.78, high + 3], [0, high + 4]], [0, 3, 6, 3, 0]), 20);
        for (let row = 0; row * 5.4 < high; row++) for (let scale = 0; scale < 10; scale++) {
            const [turn, share] = [((scale + (row % 2) * 0.5) / 10) * whole, (row * 5.4 + 2) / high];
            mould.ball(clay(row % 2 ? "#a47c54" : "#92693f"), Math.cos(turn) * reach * (1.04 - 0.24 * share ** 2), Math.sin(turn) * reach * (1.04 - 0.24 * share ** 2), row * 5.4 + 1.4, 3, 3, 2.9);
        }
        crowned(mould, [0, 0, high + 1], [13, 11, 14][variant % 3], 33, 13, 17, 8.4, 11, variant + 2, 0.2);
        crowned(mould, [0, 0, high + 2], 6, 22, 21, 6, 6.6, 8, variant + 7, 0.2);
        for (let row = 0; row < 5; row++) for (let knob = 0; knob < 7; knob++) mould.ball(clay(row % 2 ? "#e98a3c" : "#d9702f"), Math.cos(((knob + row * 0.5) / 7) * whole) * (5.4 - row), Math.sin(((knob + row * 0.5) / 7) * whole) * (5.4 - row), high + 4 + row * 3.4, 2.5, 2.5, 2.4);
    });

const stalk = (mould: Mould, x: number, y: number, high: number, bend: number, seed: number): void => {
    const at = (up: number): Vec => [x + bend * (up / high) ** 2, y, up];
    const nodes = Math.round(high / 8.5);
    mould.tube({ kind: "clay", colour: "#7fa653" }, Array.from({ length: 9 }, (_, step) => at((step / 8) * high)), (share) => 3.1 - 1.7 * share, 8);
    for (let node = 1; node < nodes; node++) {
        const share = node / nodes;
        const spot = at(share * high);
        const thick = 3.5 - 1.7 * share;
        mould.lathe(clay("#4c4038"), ...spot, [[thick * 0.7, -1.7, 0, -1], [thick, -1, 1, 0], [thick, 0.4, 1, 0], [thick * 0.7, 1, 0, 1]], 9);
        mould.wear({ kind: "clay", colour: node % 2 ? "#97bd5c" : "#83ad52" });
        const long = 15.5 * (1 - share * 0.72);
        for (let blade = 0; blade < 11; blade++) {
            const turn = ((blade + luck(seed, node) + (node % 2) * 0.5) / 11) * whole;
            const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
            const corner = (out: number, aside: number, up: number) => mould.corner(spot[0] + cos * out - sin * aside, spot[1] + sin * out + cos * aside, spot[2] + up, cos * 0.4 - sin * aside, sin * 0.4 + cos * aside, 1);
            const [root, one, other, tip] = [corner(1, 0, 0), corner(long * 0.5, -1.15, 5.4), corner(long * 0.5, 1.15, 5.4), corner(long, 0, 6.4)];
            mould.face(root, one, tip);
            mould.face(root, tip, other);
        }
    }
    mould.ball(clay("#d9a650"), ...at(high + 2), 2.6, 2.6, 5);
};
const horsetail = (variant: number): Mould =>
    model(`dino horsetail ${variant % 3}`, (mould) => {
        const stand = [[[0, 0, 66, 3], [-12, 5, 47, -4], [12, 6, 38, 5]], [[-3, 0, 58, -6], [10, 4, 50, 4]], [[2, -3, 72, 2], [-13, 2, 56, -5], [15, 1, 44, 6], [1, 9, 30, 0]]][variant % 3];
        for (const [place, [x, y, high, bend]] of stand.entries()) stalk(mould, x, y, high, bend, variant + place * 3);
        for (let sprout = 0; sprout < 3; sprout++) mould.tube({ kind: "clay", colour: "#d8c07a" }, [[sprout * 8 - 9, 12 - sprout * 2, -1], [sprout * 8 - 9.6, 12 - sprout * 2, 8 + sprout * 2]], (share) => 1.8 - share * 0.8, 7);
    });

const coil = (mould: Mould, reach: number, tones: readonly [string, string], turns = 3.3, ribs = 19, fine = 4): void => {
    const [deep, pale] = tones.map(colourOf);
    const steps = Math.round(ribs * turns * fine);
    mould.wear(gloss("#ffffff"));
    mould.weave(
        10,
        steps,
        (side, step) => {
            const turn = (step / (steps - 1)) * turns * whole;
            const edge = reach * 0.65 ** (turn / whole);
            const half = edge * 0.176 * (0.95 + 0.05 * Math.cos(turn * ribs));
            const [out, up] = [Math.cos((side / 10) * whole), Math.sin((side / 10) * whole)];
            const far = edge * 0.824 + out * half;
            mould.dye(blend(deep, pale, clamp(0.45 + 0.5 * Math.cos(turn * ribs) + 0.1 * up, 0, 1)));
            mould.corner(Math.cos(turn) * far, Math.sin(turn) * far, half * (1.1 + up), Math.cos(turn) * out, Math.sin(turn) * out, up);
        },
        true,
    );
    mould.ball(clay(tones[1]), reach * 0.824, -1, reach * 0.19, reach * 0.18, 2.4, reach * 0.18);
    mould.ball(dark, reach * 0.824, -2.6, reach * 0.2, reach * 0.12, 1.8, reach * 0.115);
};
const ammonite = (variant: number, isSmall = false): Mould =>
    model(`dino ammonite ${variant % 3} ${isSmall}`, (mould) => coil(mould, 20, ([["#b0643a", "#f0cf96"], ["#7a6a8c", "#e6d9d2"], ["#c08a3a", "#f6e6bd"]] as const)[variant % 3], ...(isSmall ? [2.3, 14, 3] as const : [])));

const femur = (mould: Mould, [fromX, fromY, fromZ]: Vec, [toX, toY, toZ]: Vec, thick: number): void => {
    const turn = Math.atan2(toY - fromY, toX - fromX);
    mould.tube(ivory, Array.from({ length: 8 }, (_, step): Vec => [mix(fromX, toX, step / 7), mix(fromY, toY, step / 7), mix(fromZ, toZ, step / 7)]), (share) => thick * (0.72 + 0.4 * Math.abs(share * 2 - 1) ** 2.4), 10);
    for (const [x, y, z] of [[fromX, fromY, fromZ], [toX, toY, toZ]]) for (const side of sides) mould.ball(ivory, x - Math.sin(turn) * side * thick * 0.92, y + Math.cos(turn) * side * thick * 0.92, z, thick * 1.24, thick * 1.24, thick * 1.14);
};
const rib = (mould: Mould, x: number, reach: number, high: number, side: 1 | -1, thick: number): void =>
    mould.tube(ivory, Array.from({ length: 10 }, (_, step): Vec => { const bend = (step / 9) * 2.5; return [x + step * 0.5, side * Math.sin(bend) * reach, high * (0.36 + 0.64 * Math.cos(bend))]; }), (share) => thick * (1.1 - share * 0.5), 8);

const mossRock = (variant: number): Mould =>
    model(`dino rock ${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const stone = (light: number): Skin => ({ kind: "stone", colour: grey(light), tint: 1 });
        const moss = (x: number, y: number, z: number, wide: number, deep: number, high: number, seed: number) => mould.blob({ kind: "foliage", colour: of(["#86a83f", "#749a3a", "#98b34a"], seed) }, x, y, z, wide, deep, high, 0.42, seed, 2.2, 20);
        for (const [place, [x, y, wide, deep, high]] of ([[[0, 0, 25, 18, 24], [22, 6, 12, 10, 11]], [[0, 0, 17, 14, 38], [17, 4, 12, 11, 20], [-15, 7, 10, 9, 11]], [[-4, 0, 28, 17, 15], [18, -3, 15, 13, 21]], [[0, 0, 23, 19, 28], [-20, 6, 12, 10, 12]]] as const)[kind].entries()) {
            mould.blob(stone(255 - place * 14), x, y, high * 0.4, wide, deep, high * 0.72, 0.4, kind * 7.1 + place * 3.3, 1.25, 30);
            if (place < 2) moss(x - wide * 0.1, y - deep * 0.14, high * 1.02, wide * 0.7, deep * 0.72, high * 0.17 + 2.4, kind * 3 + place);
        }
        for (let clump = 0; clump < 6; clump++) moss(Math.cos(clump * 1.1 + kind) * 25, Math.sin(clump * 1.1 + kind) * 17 + 2, 1.4, 7.6, 6, 4, clump + kind * 2);
        if (kind === 0) facade(mould, 2, 17, 11, () => mould.within(sized(0.5), () => coil(mould, 20, ["#c9a06a", "#f3dfb4"])));
        else if (kind === 2) facade(mould, -7, 15.6, 8, () => { for (const side of sides) for (let leaf = 0; leaf < 6; leaf++) mould.within(placed(moved(leaf * 3.6 - 10, side * (4.4 - leaf * 0.46), 1), spun(side * 0.8)), () => mould.ball(clay("#6f5b4c"), 0, 0, 0, 3.6 - leaf * 0.3, 1.2, 0.9)); mould.tube(clay("#6f5b4c"), [[-13, 0, 0.6], [12, 0, 0.6]], 0.8, 6); });
        else if (kind === 3) mould.within(placed(moved(-6, 14, 16), sized(0.5)), () => crowned(mould, [0, 0, 0], 7, 30, 9, 14, 10, 8, 3));
    });

const plated = (mould: Mould, skin: Skin, [x, y, z]: Vec, wide: number, high: number, slope: number, aside: number): void =>
    mould.within(placed(moved(x, y, z), spun(slope, 1), spun(aside, 0), spun(Math.PI / 2, 0)), () => mould.slab(skin, [Array.from({ length: 18 }, (_, step): Flat => { const turn = (step / 18) * whole; return [Math.cos(turn) * wide * (1 - 0.46 * soft(Math.sin(turn))), high * (0.42 + 0.58 * Math.sin(turn))]; })], -1.5, 3, 1.4));
const nails = (mould: Mould, x: number, y: number, reach: number, size: number, turn = 0): void => {
    for (const toe of [-0.7, 0, 0.7]) mould.ball(horn, x + Math.cos(turn + toe) * reach, y + Math.sin(turn + toe) * reach * 0.86, size * 0.8, size, size, size * 1.1);
};
const grin = (mould: Mould, colour: string, thick: number, spots: readonly Vec[]): void => mould.tube(clay(colour), spots, (share) => thick * (0.5 + Math.sin(share * Math.PI) * 0.6), 6);
const spotted = (spots: readonly (readonly [x: number, y: number, z: number, reach: number])[]): Lump[] => [
    where((atX, atY, atZ) => {
        let far = 99;
        for (const [x, y, z, reach] of spots) if (Math.abs(atX - x) < reach + 12) far = Math.min(far, Math.sqrt((atX - x) ** 2 + (atY - y) ** 2 + (atZ - z) ** 2) - reach);
        return far;
    }),
];

const lilac = "#7f8fd0";
const giantNeck: readonly Vec[] = [[54, 0, 90], [80, -4, 132], [95, -9, 184], [101, -10, 240], [109, -3, 292]];
const giantBody = (): Mould =>
    model("dino giant", (mould) => {
        const throat = giantNeck.map(([x, y, z]): Vec => [x + 17, y + 6, z - 9]);
        sculpt(
            mould,
            clay(lilac),
            4.6,
            [egg(0, 0, 74, 62, 41, 41, 12), egg(36, 0, 81, 38, 36, 37, 12), egg(-36, 0, 76, 40, 38, 39, 12), ...both((side) => [bone([40, side * 23, 54], [43, side * 26, 9], 17, 14.5, 9), bone([-40, side * 23, 52], [-43, side * 26, 9], 19, 15.5, 9), egg(46, side * 26, 6.5, 17, 15, 8, 4), egg(-40, side * 26, 6.5, 18, 15.5, 8, 4)]), ...limb([[-60, 0, 80], [-90, -4, 60], [-116, -10, 43], [-137, -19, 33], [-153, -34, 31], [-164, -53, 36]], 26, 4.4, 8), ...limb(giantNeck, 29, 14, 10)],
            [
                { skin: clay("#efdfb8"), lumps: [egg(2, 0, 38, 78, 46, 29, 0), ...limb(throat, 24, 11, 0), egg(-106, -10, 34, 34, 20, 14, 0)] },
                { skin: clay("#5e6db4"), lumps: spotted([[-62, 24, 92, 8], [-34, 27, 104, 12], [-12, 37, 89, 7], [8, 22, 110, 11], [38, 30, 104, 8], [-46, 2, 116, 9], [-12, -2, 119, 8], [30, 2, 121, 9], [70, 18, 130, 8], [87, 6, 174, 7.4], [92, 6, 222, 6], [84, -16, 190, 6], [94, 4, 256, 4.6], [-92, 10, 78, 8], [-82, -12, 88, 6], [-122, -2, 57, 7]]) },
            ],
        );
        for (const [x, foot] of [[46, 15], [-40, 16]]) for (const side of sides) nails(mould, x, side * 26, foot, 3.8, 0.2);
        const back: readonly (readonly [x: number, y: number, z: number, size: number, slope: number])[] = [[-151, -31, 42, 4.4, 0.1], [-135, -18, 51, 5.4, 0.35], [-118, -10, 63, 6.4, 0.5], [-101, -6, 77, 7.2, 0.55], [-82, -3, 92, 8, 0.52], [-62, 0, 107, 9, 0.36], [-40, 0, 116, 10, 0.12], [-17, 0, 117, 10, 0], [7, 0, 118, 10, -0.06], [29, 0, 121, 9.6, -0.3], [48, -1, 128, 9, -0.8], [63, -5, 146, 8.4, -1.05], [73, -9, 169, 7.8, -1.2], [80, -12, 193, 7, -1.3], [84, -13, 217, 6.4, -1.34], [87, -12, 240, 5.8, -1.3], [91, -9, 262, 5.4, -1.2]];
        for (const [x, y, z, size, slope] of back) plated(mould, clay("#f0a45a"), [x, y, z - size * 0.3], size * 0.72, size * 1.25, slope, 0);
        const [x, y, z] = [102.6, -9, 253];
        for (let bloom = 0; bloom < 12; bloom++) {
            const turn = (bloom / 12) * whole;
            const at: Vec = [x + Math.cos(turn) * 19.5, y + Math.sin(turn) * 19, z - Math.cos(turn) * 5.4];
            mould.ball(clay("#5f9a45"), at[0], at[1], at[2] - 3, 6, 6, 3.4);
            for (let petal = 0; petal < 5; petal++) mould.ball(clay(of(["#f7d054", "#f3ead4", "#ef7f8d"], bloom)), at[0] + Math.cos(petal * 1.257 + bloom) * 3.4, at[1] + Math.sin(petal * 1.257 + bloom) * 3.4, at[2] + 1.6, 2.9, 2.9, 2);
            mould.ball(clay(bloom % 3 ? "#d9702f" : "#b5522c"), at[0], at[1], at[2] + 3, 2, 2, 1.7);
        }
    });
const giantSkull = (): Mould =>
    model("dino giant skull", (mould) => {
        sculpt(mould, clay(lilac), 1.9, [egg(0, 0, 4, 21, 19, 17, 6), egg(21, 0, -1, 18, 15, 10.6, 8), egg(9, 0, 15, 11, 10, 9, 7), ...both((side) => [egg(8, side * 9, -2, 11, 8, 9, 5)])], [{ skin: clay("#efdfb8"), lumps: [egg(25, 0, -10, 24, 20, 9.4, 0)] }, { skin: clay("#5e6db4"), lumps: spotted([[-9, 9, 17, 4.6], [-11, -6, 17, 4], [-3, 14, 12, 3.4]]) }]);
        for (const side of sides) {
            mould.ball(clay("#5a66a6"), 35.6, side * 5.4, 4, 1.7, 1.5, 1.3);
            mould.ball(blush, 14, side * 16.4, -1, 5, 1.8, 3.6);
        }
        eyes(mould, [0, 0, 4], [20.6, 18.6, 17], 0.72, 0.42, 4.7);
        grin(mould, "#4c558c", 1.4, curve([10, 16.4, -6], [38, 15.4, -8], [38.4, 0, -5.6], 8).concat(curve([38.4, 0, -5.6], [38, -15.4, -8], [10, -16.4, -6], 8)));
    });
const chews = 8;
const lifted = Array.from({ length: chews }, (_, phase) => 0.5 - 0.5 * Math.cos((phase / chews) * whole));
const giantHead = (toys: Diorama, phase: number, isStill = false): void =>
    toys.loose.within(placed(moved(119, 5, 302), spun(0.86), spun(0.24, 1)), () => {
        toys.copy(giantSkull(), still);
        const { loose } = toys;
        const [open, shift] = [lifted[phase] * 5, Math.sin((phase / chews) * whole) * 2.4];
        loose.ball(clay("#efdfb8"), 19, shift, -9.6 - open, 16, 12, 6.4);
        loose.ball(clay("#a8485a"), 20, shift * 0.5, -7.4 - open * 0.5, 14.6, 10.6, 4);
        if (!isStill) toys.copy(model(`dino mouthful ${phase}`, (mould) => frond(mould, curve([27, 8, -9 - open * 0.7], [36, 26, -6 + open * 1.5], [34 - open, 43, -24 + open * 2.4], 7), 8.4, 8, 250)), still, greens[1]);
    });

const tyrant = (): Mould =>
    model("dino tyrant", (mould) => {
        const [coat, pale, stripe] = ["#69ab49", "#efe2a6", "#3f7f3f"];
        sculpt(
            mould,
            clay(coat),
            2.1,
            [egg(-6, 0, 33, 17, 14.5, 15.5, 6), egg(5, 0, 46, 14, 12.6, 14, 7), bone([8, 0, 54], [13, 0, 64], 10.4, 9.6, 6), ...both((side) => [egg(-4, side * 11.4, 25, 10.5, 7.4, 13.5, 4), bone([-1, side * 12.4, 17], [-4, side * 12.6, 7], 6, 5, 3), egg(3, side * 12.8, 4, 10.5, 6.6, 4.6, 2.5), bone([13, side * 11, 48], [22, side * 13, 42], 3.4, 2.7, 2)]), ...limb([[-18, 0, 29], [-34, 1, 20], [-48, 6, 13], [-58, 14, 10]], 11.8, 2.8, 6), egg(14, 0, 74, 16, 14.4, 14, 5), egg(29, 0, 69, 14, 12, 9.6, 6), egg(25, 0, 61, 12.6, 10.4, 5.6, 3), ...both((side) => [egg(16, side * 8, 84, 5.4, 4.4, 4, 3)])],
            [{ skin: clay(pale), lumps: [egg(16, 0, 39, 13, 10.6, 21, 0), egg(29, 0, 56.6, 17, 13, 7.4, 0)] }, { skin: clay(stripe), lumps: [[-46, 24, 7, 2.6], [-36, 31, 8, 3], [-26, 41, 9, 3.2], [-15, 50, 10, 3.2], [-6, 59, 9, 3], [2, 68, 9, 2.8], [6, 86, 7, 2.8]].map(([x, z, reach, thick]) => egg(x, 0, z, thick, reach, reach, 0)) }],
        );
        for (const side of sides) {
            nails(mould, 5, side * 12.8, 9, 2.4);
            for (const claw of sides) mould.ball(horn, 24, side * 13.4 + claw * 1.7, 40.6, 1.5, 1.3, 1.9);
            mould.ball(clay("#3f7f3f"), 41.6, side * 4, 72.4, 1.1, 1.2, 1);
            mould.ball(blush, 22, side * 13.4, 68, 3.4, 1.4, 2.6);
            for (const [x, y] of [[24, 11.8], [31, 10.2], [37, 6.6]]) mould.ball(horn, x, side * y, 62.4, 1.3, 1.2, 2);
        }
        eyes(mould, [14, 0, 74], [16, 14.4, 14], 0.74, 0.36, 3.5);
        grin(mould, "#2f5f33", 1.1, curve([15, 13.6, 63.6], [44, 14, 62.6], [41.4, 0, 65], 7).concat(curve([41.4, 0, 65], [44, -14, 62.6], [15, -13.6, 63.6], 7)));
        for (const [x, z, size] of [[-42, 24, 3.4], [-31, 32, 4], [-20, 45, 4.6], [-11, 55, 5], [-3, 65, 5], [1, 78, 5], [6, 88, 4.6]]) plated(mould, clay("#f0b04a"), [x, 0, z], size * 0.8, size * 1.2, -0.7, 0);
        mould.tube({ kind: "metal", colour: "#c9ced4" }, [[24.4, 13.4, 40], [36, 21, 4]], 1.15, 7);
        mould.tube(clay("#d8433a"), [[21.4, 11.4, 50], [25, 13.8, 38]], 2.1, 9);
        mould.within(placed(moved(38, 22, 0.6), spun(1)), () => mould.box({ kind: "metal", colour: "#e0b650" }, 1, 0, 0, 15, 5.4, 5.6, 1.8));
        mould.within(placed(moved(9.6, 0, 86), spun(-0.12, 1)), () => {
            mould.lathe(clay("#d8433a"), 0, 0, -1, eased([[0, 0], [11.6, 0], [10.6, 4.6], [0, 7]], [0, 1, 4, 0], 4), 24);
            mould.ball(clay("#f6ead0"), 11, 0, 0.6, 9.4, 10, 1.7);
            mould.ball(clay("#f6ead0"), 0, 0, 6.4, 2, 2, 1.6);
        });
    });

const triceratops = (): Mould =>
    model("dino triceratops", (mould) => {
        const [coat, pale, spot] = ["#dc8746", "#f3dcae", "#ad5a30"];
        sculpt(
            mould,
            clay(coat),
            2.4,
            [egg(-8, 0, 33, 31, 22, 21, 6), egg(-25, 0, 34, 20, 20, 19.5, 6), egg(16, 0, 34, 20, 19, 19, 6), ...both((side) => [bone([-24, side * 12, 24], [-25, side * 13.5, 6], 10, 8.4, 4), bone([16, side * 12, 24], [18, side * 13.5, 6], 9.4, 8, 4), egg(-22.6, side * 13.5, 4, 10, 8.6, 5, 2), egg(20.4, side * 13.5, 4, 9.6, 8.2, 5, 2)]), ...limb([[-38, 0, 34], [-54, 2, 25], [-66, 7, 17], [-74, 14, 13]], 12, 3, 5), egg(41, 0, 34, 16.4, 15.4, 14, 5), bone([50, 0, 31], [59, 0, 27], 10.8, 7, 4)],
            [{ skin: clay(pale), lumps: [egg(-6, 0, 15, 38, 19, 14, 0), egg(53, 0, 20, 17, 14, 9, 0)] }, { skin: clay(spot), lumps: spotted([[-28, 11, 52, 6.4], [-13, 14, 51, 7.4], [3, 11, 53, 5.4], [-41, 7, 44, 5], [-19, -5, 55, 6], [-4, -8, 54, 6.4], [-52, 6, 32, 4]]) }],
        );
        mould.within(placed(moved(31, 0, 45), spun(-0.6, 1)), () => {
            sculpt(mould, clay(coat), 2.3, [egg(0, 0, 7, 5.6, 29, 26, 2)], [{ skin: clay("#f2c069"), lumps: [egg(5, 0, 8, 7, 22, 19, 0)] }]);
            for (const [y, z] of [[-13, 12], [13, 12], [0, 21]]) mould.ball(clay("#c9643a"), 5, y, z, 1.4, 4.6, 4.2);
            for (let knob = 0; knob < 11; knob++) { const turn = (knob / 10 - 0.5) * 3.7; mould.ball(horn, 0, Math.sin(turn) * 29.4, 7 + Math.cos(turn) * 26.4, 3.4, 4, 4); }
        });
        for (const side of sides) {
            mould.tube(horn, curve([45, side * 7, 44], [53, side * 10, 59], [68, side * 11, 63], 8), (share) => 4.6 - 3.6 * share, 10);
            mould.ball(blush, 47, side * 14.4, 30, 3.8, 1.6, 2.8);
            mould.ball(clay("#a2572f"), 60.4, side * 4.4, 32, 1.3, 1.2, 1.1);
            for (const [x, reach] of [[-22.6, 9], [20.4, 8.8]]) nails(mould, x, side * 13.5, reach, 2.7);
        }
        mould.tube(horn, curve([56, 0, 36], [61, 0, 42], [65, 0, 49], 6), (share) => 3.9 - 3 * share, 10);
        mould.ball(horn, 62.4, 0, 27.4, 5.4, 5.8, 6);
        eyes(mould, [41, 0, 34], [16.2, 15.2, 14], 0.86, 0.38, 3);
        for (const side of sides) grin(mould, "#8a4527", 1, curve([45, side * 14, 27], [53, side * 10.6, 21.6], [58.6, side * 6, 24.6], 7));
    });

const stegosaur = (): Mould =>
    model("dino stegosaur", (mould) => {
        const own = (light: number): Skin => ({ kind: "clay", colour: grey(light), tint: 1 });
        sculpt(
            mould,
            own(255),
            2.1,
            [egg(0, 0, 25, 27, 16, 17, 6), egg(-11, 0, 28, 19, 16.4, 17.4, 6), egg(15, 0, 22, 14, 13, 13, 6), ...both((side) => [bone([-13, side * 9, 20], [-13, side * 10.4, 5], 7.8, 6.4, 3), bone([15, side * 8.6, 16], [16, side * 10, 5], 6.4, 5.4, 3)]), bone([24, 0, 20], [34, 0, 19], 8.4, 6.8, 5), egg(40, 0, 19, 10, 8.6, 8.4, 4), egg(48, 0, 16, 7, 6.4, 5.2, 3), ...limb([[-26, 0, 26], [-42, -1, 21], [-56, -4, 19], [-66, -9, 21]], 10, 2.6, 5)],
            [{ skin: clay("#f6e6ba"), lumps: [egg(2, 0, 10, 30, 14, 9, 0), egg(48, 0, 11, 11, 9, 5, 0)] }, { skin: own(196), lumps: spotted([[-20, 13, 36, 4.4], [-8, 15, 36, 5], [5, 13, 34, 4.4], [16, 11, 29, 3.4], [-34, 8, 27, 3.4]]) }],
        );
        for (const [place, [x, z, size]] of [[-49, 23, 4.6], [-39, 28, 6.6], [-28, 36, 9], [-16, 42, 11.4], [-3, 42.6, 11.8], [9, 38, 10], [20, 31, 7.6], [29, 25, 5.4]].entries()) plated(mould, { kind: "clay", colour: place % 2 ? "#e4e4e4" : "#ffffff", tint: 2 }, [x, place % 2 ? 3.4 : -3.4, z], size * 0.86, size * 1.2, (-3 - x) * 0.012, place % 2 ? -0.2 : 0.16);
        for (const [x, y, z, outX, outY] of [[-56, -2, 21, -4, 10], [-57, -6, 21, -5, -10], [-64, -6, 22, -8, 7], [-64, -10, 22, -8, -8]]) mould.tube(horn, [[x, y, z], [x + outX * 0.5, y + outY * 0.6, z + 5], [x + outX, y + outY, z + 11]], (share) => 2.3 - 1.8 * share, 8);
        for (const side of sides) for (const [x, y, reach] of [[-12, 10.4, 6], [17, 10, 5]]) nails(mould, x, side * y, reach, 1.9);
        eyes(mould, [40, 0, 19], [10, 8.6, 8.4], 0.8, 0.36, 2.1);
        for (const side of sides) mould.ball(blush, 44, side * 7.8, 16.4, 2.4, 1.2, 1.8);
    });

const bather = (): Mould =>
    model("dino bather", (mould) => {
        sculpt(mould, clay("#e88f97"), 2.1, [egg(-2, 0, -3, 24, 19, 11, 6), ...limb([[13, 0, 4], [21, 0, 18], [23, 0, 31]], 10.6, 8.4, 6), egg(27, 0, 39, 13, 11.4, 10.4, 4), egg(39, 0, 35, 10, 9, 5.4, 4), ...limb([[20, 0, 46], [8, 0, 54], [-3, 0, 57]], 4.8, 3.2, 3), ...limb([[-29, 5, -2], [-36, 8, 4], [-39, 11, 9]], 4.6, 2.2, 2)], [{ skin: clay("#f8e0c0"), lumps: [egg(42, 0, 30, 13, 12, 5, 0), ...limb([[24, 0, 4], [31, 0, 18], [33, 0, 28]], 8, 6, 0)] }, { skin: clay("#c85f78"), lumps: [...limb([[6, 0, 60], [-6, 0, 62]], 7, 8, 0), ...spotted([[-10, 8, 7, 4], [-1, 11, 7, 3.4], [-16, 0, 8, 4]])] }]);
        for (const side of sides) {
            grin(mould, "#6a3040", 1.3, curve([27, side * 11, 39], [31.4, side * 13, 44.6], [35.4, side * 9.4, 40], 6));
            mould.ball(clay("#f0706f"), 33, side * 9.6, 35.4, 3, 1.6, 2.2);
            mould.ball(clay("#b04c62"), 47.4, side * 3, 37, 1, 1, 0.9);
        }
        grin(mould, "#8c3b4c", 1, curve([38, 8.4, 32.6], [51, 7, 31.6], [48.6, 0, 33.6], 6).concat(curve([48.6, 0, 33.6], [51, -7, 31.6], [38, -8.4, 32.6], 6)));
        mould.within(placed(moved(27, 0, 48.4), spun(0.3)), () => {
            mould.box(clay("#f6eedb"), 0, 0, 0, 15, 11, 4.4, 1.7);
            for (const x of [-4.4, 4.4]) mould.box(clay("#5aa7ae"), x, 0, 0.4, 2, 11.4, 4.3, 0.9);
        });
        froth(mould, Array.from({ length: 34 }, (_, step): Flat => [Math.cos((step / 34) * whole) * 28 - 1, Math.sin((step / 34) * whole) * 23]), 0, 1.2, (_share, x, y) => 0.9 + 2.6 * Math.max(0, lumps(x / 9, y / 9, 4) + 0.3), true);
    });

const swimmer = (variant: number): Mould =>
    model(`dino swimmer ${variant % 3}`, (mould) => {
        sculpt(mould, clay(of(["#8a99d8", "#e0885e", "#5fae9a"], variant)), 2, [egg(-4, 0, 0, 15, 11, 8, 5), ...limb([[8, 0, 2], [14, 0, 12], [15, 0, 22]], 6, 4.6, 4), egg(18, 0, 27, 8.4, 7.6, 7, 3), egg(25, 0, 24.6, 6.6, 6, 4.4, 3), ...limb([[-17, 0, 2], [-25, 0, 6]], 4, 1.8, 3)], [{ skin: clay("#efdfb8"), lumps: [egg(27, 0, 20.6, 9, 8, 4, 0)] }, { skin: clay("#5e6db4"), lumps: spotted([[-9, 5, 7, 3], [-2, 6, 7, 2.6], [-6, -3, 8, 2.8]]) }]);
        eyes(mould, [18, 0, 27], [8.4, 7.6, 7], 0.74, 0.3, 2);
        froth(mould, Array.from({ length: 28 }, (_, step): Flat => [Math.cos((step / 28) * whole) * 19 - 4, Math.sin((step / 28) * whole) * 14]), 1, 1, (_share, x, y) => 0.7 + 2.2 * Math.max(0, lumps(x / 7, y / 7, 2) + 0.3), true);
    });

const dragonfly = (mould: Mould, x: number, y: number, z: number, turn: number, tone: string): void =>
    mould.within(placed(moved(x, y, z), spun(turn), spun(-0.16, 1)), () => {
        for (let part = 0; part < 7; part++) mould.ball(gloss(part % 2 ? tone : "#2f4a50"), -part * 4.3, 0, 0.2 * part, 2.7, 2.2 - part * 0.16, 2.2 - part * 0.16);
        mould.ball(gloss(tone), 4, 0, 0.8, 4, 3.4, 3.4);
        for (const side of sides) {
            mould.ball(gloss("#8c2f3a"), 8, side * 2, 2, 2.2);
            for (const [at, long, bend] of [[4, 17, -0.24], [-0.6, 15.5, 0.24]]) mould.within(placed(moved(at, 0, 3), spun(bend * side), spun(side * 0.12, 0)), () => mould.ball({ kind: "glass", colour: "#d5ecec" }, 0, side * long * 0.94, 0, 3.7, long * 0.9, 0.6));
        }
    });
const perching = (variant: number): Mould => model(`dino dragonfly ${variant % 2}`, (mould) => dragonfly(mould, 0, 0, 0, variant % 2 ? 2.5 : 0.5, variant % 2 ? "#3aa0a8" : "#d9783a"));

const amber = (): Mould =>
    model("dino amber", (mould) => {
        mould.blob({ kind: "enamel", colour: "#f0a02e", glow: 0.1 }, 0, 0, 15, 22, 17, 17, 0.26, 4, 1.2, 32);
        mould.blob({ kind: "enamel", colour: "#ffc65a", glow: 0.14 }, 0, 6, 21, 14, 11, 11, 0.12, 2, 1.2, 26);
        mould.within(placed(moved(0, 13.4, 27), spun(-0.72, 0), spun(0.5), sized(1.15)), () => {
            for (const [x, reach] of [[-6, 1.8], [-3, 2.1], [0.4, 2.7], [4.6, 2.1]]) mould.ball(dark, x, 0, 0, reach, reach * 0.8, 1.6);
            mould.tube(dark, [[6, 0, 0], [11, 0, 0.3]], 0.5, 5);
            for (const side of sides) {
                mould.within(placed(moved(-1, side * 1.6, 1), spun(side * 2.5)), () => mould.ball(clay("#fbe3a6"), 5.4, 0, 0, 6, 2, 0.5));
                for (const [x, out] of [[3, 0.6], [1, 0], [-1, -0.7]]) mould.tube(dark, [[x, side * 1.6, 0], [x + out * 5, side * 6, 0.8], [x + out * 9, side * 9, -0.6]], 0.45, 5);
            }
        });
        for (let pebble = 0; pebble < 7; pebble++) mould.blob({ kind: "stone", colour: of(stones, pebble) }, Math.cos(pebble * 0.95) * 23, Math.sin(pebble * 0.95) * 17 + 1, 1, 6, 5, 4, 0.4, pebble, 1.4, 12);
    });

const relics = (variant: number): Mould =>
    model(`dino relics ${variant % 3}`, (mould) => {
        const kind = variant % 3;
        mould.lathe({ kind: "sand", colour: "#c9a56c" }, 0, 0, -1, eased([[0, 4], [20, 3.4], [31, 0]], 4), 34);
        if (kind === 0) {
            for (let bow = 0; bow < 5; bow++) for (const side of sides) rib(mould, bow * 9 - 20, 14 - Math.abs(bow - 1.6) * 1.6, 27 - Math.abs(bow - 1.6) * 3, side, 2.2);
            for (let part = 0; part < 7; part++) mould.ball(ivory, part * 7 - 25, 0, 26 - Math.abs(part - 2.4) * 2.4, 3.8, 4, 4);
        } else if (kind === 1) {
            femur(mould, [-21, -6, 5], [19, 5, 6], 4.6);
            femur(mould, [-9, 13, 4], [15, -11, 10], 3.6);
        } else {
            sculpt(mould, ivory, 1.4, [egg(0, 0, 14, 14, 12, 12, 4), egg(15, 0, 9, 12, 8, 7, 5), ...both((side) => [...limb(curve([3, side * 7, 24], [10, side * 11, 32], [21, side * 12, 34], 4), 3, 1, 1.5), egg(-9, side * 9, 21, 5, 7, 8, 3)])]);
            for (const side of sides) for (const [x, y, z, reach] of [[8, 9, 15, 4.2], [24, 4.4, 12, 1.7]]) mould.ball(dark, x, side * y, z, reach, reach * 0.6, reach);
            femur(mould, [-22, 15, 4], [4, 21, 4], 3);
        }
        for (let clump = 0; clump < 4; clump++) mould.blob({ kind: "foliage", colour: "#8aa744" }, Math.cos(clump * 1.7 + kind) * 27, Math.sin(clump * 1.7 + kind) * 22, 1, 6, 5, 3.4, 0.4, clump, 2, 12);
    });

const flyerBeats = 8;
const flyer = (beat: number, side: 1 | -1): Build => (toys) =>
    toys.loose.within(sized(side, toys.squash, toys.squash), () => {
        const { loose } = toys;
        const [coat, pale] = ["#9a5c9c", "#cf95c6"];
        const angle = 0.14 + 0.5 * Math.sin((beat / flyerBeats) * whole);
        loose.within(spun(0.1, 1), () => {
            sculpt(loose, clay(coat), 1.7, [egg(0, 0, 0, 17, 8, 7, 4), bone([12, 0, 1], [23, 0, 5], 5, 4.4, 3), egg(27, 0, 6, 8, 6.4, 6.2, 3)], [{ skin: clay("#f3dfb6"), lumps: [egg(30, 0, 1, 9, 6, 3.4, 0)] }]);
            sculpt(loose, clay("#e2623f"), 1.5, limb([[25, 0, 11], [13, 0, 16], [3, 0, 18]], 3.6, 1.6, 2));
            loose.tube(clay("#f2b04a"), [[32, 0, 5.4], [42, 0, 4], [53, 0, 2]], (share) => 4 - 3 * share, 10);
            eyes(loose, [27, 0, 6], [8, 6.4, 6.2], 0.8, 0.4, 1.9);
            for (const each of sides) loose.tube(clay("#f2b04a"), [[-13, each * 4, -1], [-26, each * 6, -2]], (share) => 2 - share * 0.8, 7);
            for (const each of sides) {
                const upAt = (out: number) => Math.sin(angle) * out * (0.75 + (0.25 * out) / 66) + 2;
                const front = [...curve([8, 6, 0], [20, 18, 0], [15, 34, 0], 5), ...curve([15, 34, 0], [8, 52, 0], [-12, 70, 0], 6).slice(1)].map(([x, y]): Vec => [x, each * y * Math.cos(angle * 0.8), upAt(y)]);
                loose.tube(clay(coat), front, (share) => 3.2 - 2.1 * share, 9);
                loose.sheet(clay(pale), 23, 8, (across, down) => {
                    const place = across * (front.length - 1.001);
                    const [from, to] = [front[Math.floor(place)], front[Math.floor(place) + 1]];
                    const [x, y, z] = [0, 1, 2].map((axis) => mix(from[axis], to[axis], place % 1));
                    const chord = 27 * (1 - across) ** 0.8 + 4.5 * Math.abs(Math.sin(across * Math.PI * 3)) * (1 - across);
                    return [x - down * chord, y - each * down * chord * 0.12, z - 3 * Math.sin(down * Math.PI) - down * 1.5];
                });
                for (const share of [0.36, 0.68]) { const spot = front[Math.round(share * (front.length - 1))]; loose.tube(clay(coat), [spot, [spot[0] - 21 * (1 - share), spot[1] - each * 2, spot[2] - 1]], (at) => 1.5 - at, 6); }
                loose.ball(horn, 19, each * 33 * Math.cos(angle * 0.8), upAt(33) + 1, 3, 1.6, 1.6);
            }
        });
    });

const laid = (mould: Mould, wide: number, high: number, [shell, dots]: readonly [string, string], seed: number, from = 0, to = 1, arc = 1): void => {
    const at = (share: number, turn: number): Vec => {
        const [cos, sin] = [Math.cos(share * Math.PI), Math.sin(share * Math.PI)];
        const out = wide * sin * (1 + 0.2 * cos);
        return [Math.cos(turn) * out, Math.sin(turn) * out, high * (1 - cos)];
    };
    const torn = (share: number, across: number) => (share > 0 && share < 1 ? share + 0.045 * (Math.abs(((across * arc * 9 + seed * 0.3) % 1) * 2 - 1) - 0.5) : share);
    mould.sheet(clay(shell), Math.round(44 * arc) + 2, 15, (across, down) => at(mix(torn(from, across), torn(to, across), down), across * arc * whole), -1);
    for (let dot = 0; dot < 20; dot++) {
        const [turn, share, size] = [(dot * 2.4 + seed) % whole, 0.24 + 0.62 * luck(seed, dot), wide * (0.13 + 0.12 * luck(seed + 2, dot))];
        if (share > to - (to < 1 ? 0.1 : 0) || share < from + 0.06 || turn > arc * whole) continue;
        const [x, y, z] = at(share, turn);
        const inner = 1 - (size - 0.7) / Math.hypot(x, y);
        mould.ball(clay(dots), x * inner, y * inner, z, size);
    }
};
const eggs: readonly (readonly [string, string])[] = [["#f1e2c0", "#b9764a"], ["#cfe0c8", "#5f9a7c"], ["#f3cfb4", "#c9634a"], ["#d9d3ea", "#7f74b0"]];
const nested = (mould: Mould, reach: number, seed: number): void => {
    mould.lathe({ kind: "felt", colour: "#8b6b45" }, 0, 0, -1, eased([[0, 0], [reach * 0.94, 0], [reach, 9], [reach * 0.8, 13], [reach * 0.6, 6], [0, 4]], [0, 1, 3, 3, 3, 0], 3), 34);
    for (let twig = 0; twig < reach * 2; twig++) {
        const [turn, up, out] = [twig * 2.4 + seed, 1 + 12 * luck(seed, twig), reach * (0.94 - 0.16 * luck(seed + 1, twig))];
        const [long, aside] = [reach * (0.24 + 0.16 * luck(seed + 2, twig)), 5 * (luck(seed + 3, twig) - 0.5)];
        const at = (on: number): Vec => [Math.cos(turn) * out - Math.sin(turn) * on * long, Math.sin(turn) * out + Math.cos(turn) * on * long, up + aside * on];
        mould.tube({ kind: "wood", colour: of(["#a5784c", "#8b6039", "#b98d5a", "#c9a76a"], twig), along: 2 }, [at(-1), [Math.cos(turn) * out * 1.06, Math.sin(turn) * out * 1.06, up], at(1)], (share) => 1.9 - share * 0.8, 6);
    }
    for (let leaf = 0; leaf < 5; leaf++) mould.within(placed(moved(Math.cos(leaf * 1.3 + seed) * reach * 0.86, Math.sin(leaf * 1.3 + seed) * reach * 0.86, 12), spun(leaf * 1.3 + seed + 1.9)), () => frond(mould, curve([-reach * 0.3, 0, 0], [0, 0, 5], [reach * 0.42, 3, -2], 6), 7, 7, 236, 0.3));
};
const nurseryAt = [[-19, -14, 15, 17, 0], [12, -19, 14, 16, 1], [25, 3, 13, 15.4, 2]] as const;
const nursery = (): Mould =>
    model("dino nursery", (mould) => {
        nested(mould, 46, 2);
        for (const [x, y, wide, high, tone] of nurseryAt) mould.within(placed(moved(x, y, 6), spun(x * 0.01, 1), spun(-0.2, 0)), () => laid(mould, wide, high, eggs[tone], x + 20));
        mould.within(moved(-6, 14, 5), () => {
            laid(mould, 20, 22, eggs[2], 5, 0, 0.5);
            mould.ball(clay("#c9a684"), 0, 0, 17, 18.6, 18.6, 3);
        });
    });
const clutch = (variant: number): Mould =>
    model(`dino clutch ${variant % 3}`, (mould) => {
        nested(mould, 27, variant);
        for (const [place, [x, y]] of [[-9, -3], [8, -6], [2, 8]].entries()) if (place < 2 + (variant % 2)) mould.within(placed(moved(x, y, 4), spun(x * 0.02, 1)), () => laid(mould, 9, 10.4, of(eggs, variant + place), variant + place));
    });
const hatchPhases = 6;
const hatchling = (phase: number, side: 1 | -1): Build => (toys) =>
    toys.loose.within(sized(side, toys.squash, toys.squash), () => {
        const { loose } = toys;
        const up = 17 + 20 * soft(phase / (hatchPhases - 1));
        loose.within(placed(moved(1, 1, up), spun(0.8), sized(1.2)), () => {
            sculpt(loose, clay("#a9b8ec"), 1.5, [egg(0, 0, 8, 12, 11, 11, 4), egg(10, 0, 5, 8, 7.6, 6, 4), bone([-2, 0, 0], [-3, 0, (8 - up) / 1.2], 8, 12, 4)], [{ skin: clay("#f3e4c2"), lumps: [egg(13, 0, 0, 10, 8, 4.4, 0)] }]);
            eyes(loose, [0, 0, 8], [12, 11, 11], 0.76, 0.24, 3.3);
            for (const each of sides) loose.ball(blush, 6, each * 9.4, 4, 2.6, 1.3, 2);
        });
        loose.within(placed(moved(-2, -2, up + 9), spun(-0.3, 1), spun(0.16, 0), moved(0, 0, -25)), () => laid(loose, 20, 22, eggs[2], 5, 0.6));
        laid(loose, 20.3, 22.2, eggs[2], 5, 0, 0.5, 0.5);
    });

const giantGrown = 1.08;
const giantFacing = ({ x }: Point): 1 | -1 => (x < 960 ? 1 : -1);
const giantFoot = (course: Course): number => {
    const { x, y, size } = course.mark;
    const { farAt } = sightsOf(course);
    const [nestX, low] = [x + giantFacing(course.mark) * 89 * size, y + 168 * size];
    let up = 27;
    while (up < 63 && [-40, 0, 40].some((aside) => farAt(nestX + aside * size, low + 27 - up) < 52)) up += 4;
    return 97 - up / size;
};
const giantFrame = (toys: Diorama, course: Course, side: 1 | -1): Frame => {
    const { x, y, size } = course.mark;
    return placed(moved(x - side * 8 * size, y + giantFoot(course) * size, -drop), sized(side * giantGrown * size, giantGrown * size * toys.squash, giantGrown * size * toys.squash));
};
const nurserySpot: Vec = [90, 36, 0];
const hatchSpot: Vec = [84, 50, 5];
const jawSpot: Vec = [119, 5, 302];

const skeleton = (): Mould =>
    model("dino skeleton", (mould) => {
        mould.lathe({ kind: "sand", colour: "#d3ad72" }, 0, 0, -2, eased([[0, 5], [52, 5], [74, 0], [84, -20]], [0, 14, 8, 0], 5), 48);
        for (let bow = 0; bow < 7; bow++) for (const side of sides) rib(mould, bow * 11 - 36, 23 - Math.abs(bow - 2.6) * 2.4, 44 - Math.abs(bow - 2.4) * 4.4, side, 3);
        for (let part = 0; part < 15; part++) {
            const [x, z, size] = [38 - part * 7.4, part < 9 ? 45 - Math.abs(part - 3) * 1.4 : 37 - (part - 8) * 5.2, part < 9 ? 5.6 : 5.6 - (part - 8) * 0.5];
            mould.ball(ivory, x, part > 8 ? (part - 8) * 2 : 0, z, size * 0.74, size, size);
            mould.ball(ivory, x, part > 8 ? (part - 8) * 2 : 0, z + size, size * 0.4, size * 0.5, size * 0.8);
        }
        for (const [x, z] of [[45, 40], [50, 34], [55, 28]]) mould.ball(ivory, x, 2, z, 4.4, 5, 5);
        mould.within(placed(moved(66, 10, 6), spun(0.5), spun(0.12, 1)), () => {
            sculpt(mould, ivory, 1.7, [egg(0, 0, 12, 17, 14.6, 13, 5), egg(20, 0, 9, 14, 10.4, 8.6, 6), ...both((side) => [egg(4, side * 12, 15, 9, 4, 7, 3)])]);
            for (const side of sides) {
                for (const [x, y, z, reach] of [[8, 12.6, 17, 5], [31, 4, 14, 1.9]]) mould.ball(dark, x, side * y, z, reach, reach * 0.62, reach);
                for (const [x, y] of [[14, 10.4], [20, 9.8], [26, 7.8], [31, 4.4]]) mould.ball(clay("#fbf2dc"), x, side * y, 2.4, 1.8, 1.7, 3);
            }
        });
        femur(mould, [-48, 26, 4], [-14, 36, 5], 4.4);
        for (const [x, y] of [[-66, -30], [-62, 34], [26, 46], [70, -24], [8, -52]]) { mould.tube(wood, [[x, y, -2], [x, y, 13]], 1.8, 8); mould.ball(clay("#d8433a"), x, y, 13.4, 2.4, 2.4, 2); }
        for (const [from, to] of [[[-66, -30], [-62, 34]], [[-62, 34], [26, 46]], [[70, -24], [8, -52]], [[8, -52], [-66, -30]]]) mould.tube({ kind: "cloth", colour: "#f0e2bd" }, curve([from[0], from[1], 10], [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 6], [to[0], to[1], 10], 7), 0.8, 6);
        mould.within(placed(moved(-24, 48, 4), spun(-0.5)), () => {
            mould.tube(wood, [[0, 0, 2], [20, 0, 3]], 2, 9);
            mould.box(clay("#c9ced4"), -4, 0, 0.6, 8, 8, 3, 1);
            mould.box(clay("#f0d79a"), -11, 0, 0.8, 9, 9.4, 2.6, 1);
        });
    });

const volcanoAt = (ring: number, turn: number, profile: readonly Flat[]): Vec => {
    const at = ring * (profile.length - 1);
    const [[fromOut, fromUp], [toOut, toUp]] = [profile[Math.floor(at)], profile[Math.min(profile.length - 1, Math.floor(at) + 1)]];
    const [out, up] = [mix(fromOut, toOut, at % 1), mix(fromUp, toUp, at % 1)];
    const low = clamp(1 - up / 150, 0, 1);
    const fold = Math.sin(turn * 7 + 1.4 * Math.sin(turn * 2)) * 0.05 + Math.sin(turn * 3 + 1) * 0.05 + 0.05 * Math.sin(turn * 13 + up * 0.03);
    const notch = [1.05, 2.3].reduce((deep, way) => Math.max(deep, soft(1 - Math.abs(Math.atan2(Math.sin(turn - way), Math.cos(turn - way))) / 0.3)), 0);
    const reach = out * (1 + fold * (0.3 + low)) - notch * (up > 60 ? 4 : 2);
    return [Math.cos(turn) * reach, Math.sin(turn) * reach, up - notch * soft((up - 90) / 50) * 15 + 3 * Math.sin(turn * 5 + 2) * soft((up - 100) / 40)];
};
const volcanoSide = eased([[122, -4], [92, 24], [70, 66], [54, 108], [46, 146], [38, 153], [31, 146], [27, 118]], [0, 40, 40, 40, 6, 5, 6, 0], 6).map(([out, up]): Flat => [out, up]);
const volcano = (): Mould =>
    model("dino volcano", (mould) => {
        const [around, rings] = [84, 40];
        const tones = ["#8f984a", "#9b8e4b", "#a57a50", "#8d6149", "#78504a", "#6b4648", "#8a5548"].map(colourOf);
        mould.wear({ kind: "stone", colour: "#ffffff" });
        const spots = Array.from({ length: around * rings }, (_, place) => volcanoAt(Math.floor(place / around) / (rings - 1), ((place % around) / around) * whole, volcanoSide));
        const spot = (aside: number, on: number) => spots[clamp(on, 0, rings - 1) * around + ((aside + around) % around)];
        mould.weave(around, rings, (side, ring) => {
            const [here, west, east, below, above] = [spot(side, ring), spot(side - 1, ring), spot(side + 1, ring), spot(side, ring - 1), spot(side, ring + 1)];
            const [a, b] = [[east[0] - west[0], east[1] - west[1], east[2] - west[2]], [above[0] - below[0], above[1] - below[1], above[2] - below[2]]];
            const tone = clamp((here[2] / 152) * 6 + 0.9 * lumps(here[0] / 22, here[1] / 22, 3 + here[2] / 30) + (ring > rings * 0.78 ? 1 : 0), 0, 5.99);
            mould.dye(blend(tones[Math.floor(tone)], tones[Math.floor(tone) + 1], tone % 1));
            mould.corner(...here, a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
        }, true);
        for (const [out, up, tone, glow] of [[34, 121, "#c93a1a", 0.12], [27, 122.4, "#f26a1c", 0.16], [16, 123.6, "#ffae24", 0.2]] as const) mould.lathe({ kind: "glow", colour: tone, glow }, 0, 0, up, eased([[0, 0.8], [out, 0]], 0), 40);
        for (const [x, y, size] of [[-9, 6, 5], [8, 10, 4], [3, -8, 6]]) mould.ball({ kind: "glow", colour: "#ffcf52", glow: 0.24 }, x, y, 123, size, size, size * 0.6);
        for (const [way, end, wide] of [[1.05, 0.1, 1.15], [2.3, 0.4, 0.95]] as const) {
            const bent = (down: number) => way + 0.1 * Math.sin(down * 7 + way);
            for (const [layer, [share, tone, glow]] of ([[1, "#a82a18", 0.05], [0.78, "#ee5a18", 0.08], [0.4, "#ffa91f", 0.1]] as const).entries())
                mould.sheet({ kind: "glow", colour: tone, glow }, 13, 46, (across, down) => {
                    const aside = across * 2 - 1;
                    const tip = Math.sqrt(1 - clamp((down - 0.84) / 0.16, 0, 1) ** 2);
                    const turn = bent(down) + aside * (0.15 + 0.04 * Math.sin(down * 11 + way) + 0.1 * down) * wide * share * tip;
                    const [x, y, z] = volcanoAt(mix(0.9, end + layer * 0.03, down), turn, volcanoSide);
                    const lift = layer * 1.5 + 5.4 * Math.cos(aside * 1.57) - 2.2;
                    return [x + Math.cos(turn) * lift, y + Math.sin(turn) * lift, z + lift * 0.7];
                }, -1);
            for (let stone = 0; stone < 11; stone++) {
                const down = 0.24 + stone * 0.072;
                const turn = bent(down) + (stone % 2 ? 1 : -1) * (0.15 + 0.03 * luck(7, stone) + 0.1 * down) * wide;
                const reach = 3.4 + 4 * luck(8, stone);
                mould.ball(clay(stone % 3 ? "#7b5248" : "#93685a"), ...volcanoAt(mix(0.9, end, down), turn, volcanoSide), reach, reach, reach * 1.1);
            }
        }
        for (let boulder = 0; boulder < 15; boulder++) {
            const turn = boulder * 0.43 + 0.2;
            const [x, y] = volcanoAt(0.03, turn, volcanoSide);
            mould.blob({ kind: "stone", colour: of(["#8c6e5c", "#7a5c52", "#9d8068"], boulder) }, x * 0.98, y * 0.98, 4, 8 + 6 * luck(3, boulder), 7 + 5 * luck(4, boulder), 6 + 6 * luck(5, boulder), 0.5, boulder, 1.2, 16);
        }
    });
const craterTop: Vec = [0, 0, 136];

const prints = (variant: number): Mould =>
    model(`dino print ${variant % 2}`, (mould) => {
        const pressed = clay("#84643f");
        mould.ball(pressed, -3, 0, -0.9, 7.6, 6.4, 1.8);
        for (const [turn, long] of [[-0.62, 12], [0, 14.6], [0.62, 12]]) mould.tube(pressed, [[0, Math.sin(turn) * 2, -1.5], [Math.cos(turn) * long, Math.sin(turn) * long, -1.9]], (share) => 3.1 - share * 1.6, 9);
        if (variant % 2) mould.ball(pressed, -13, 1.4, -0.9, 2.6, 2, 1.6);
    });

const vent = (variant: number): Mould =>
    model(`dino vent ${variant % 3}`, (mould) => {
        const tones = [["#e9d9b4", "#d8a85c", "#4fb7a9"], ["#e4cfa6", "#cf8b4e", "#7fc06a"], ["#efe0c2", "#d99a58", "#4aa3b8"]][variant % 3];
        for (const [step, [out, up]] of [[30, 6], [24, 11], [17, 16]].entries()) mould.lathe({ kind: "stone", colour: of([tones[1], tones[0], tones[0]], step) }, step * 1.6, -step * 1.4, 0, eased([[0, 0], [out, 0], [out * 0.94, up], [out * 0.8, up + 1.4], [out * 0.72, up - 2], [0, up - 2.4]], [0, 1, 2, 2, 2, 0], 3), 30);
        mould.lathe({ kind: "water", colour: tones[2] }, 3.2, -2.8, 14, eased([[0, 0.2], [12.4, 0]], 0), 26);
        for (const [x, y, size] of [[0, -4, 3], [6, 0, 2.4], [4, -7, 1.9]]) mould.ball({ kind: "enamel", colour: "#d6f2ea" }, x, y, 14.2, size, size, size * 0.7);
        for (let clump = 0; clump < 4; clump++) mould.blob({ kind: "foliage", colour: "#8aa744" }, Math.cos(clump * 1.7 + variant) * 30, Math.sin(clump * 1.7 + variant) * 27, 1, 7, 6, 3.6, 0.4, clump, 2, 12);
    });

const bones = ["#eedfb9", "#e5d2a5", "#f3e8cb"].map(clay);
const lengthOf = (line: readonly Flat[]): number => line.slice(1).reduce((sum, [x, y], place) => sum + Math.hypot(x - line[place][0], y - line[place][1]), 0);
const laidBone = ({ loose }: Diorama, piece: readonly Flat[], skin: Skin): void => {
    const step = lengthOf(piece) / 9 - 0.001;
    const spots: Flat[] = [];
    along(piece, (place) => (place ? step : 0), (x, y) => spots.push([x, y + curbDown]));
    loose.within(placed(moved(0, 0, 8.6), sized(1, 1, 0.74)), () => {
        loose.tube(skin, spots.map(([x, y]): Vec => [x, y, 0]), (share) => 6.9 + 2 * Math.abs(share * 2 - 1) ** 3, 12);
        for (const [end, next] of [[spots[0], spots[1]], [spots.at(-1)!, spots.at(-2)!]]) {
            const turn = Math.atan2(end[1] - next[1], end[0] - next[0]);
            for (const side of sides) loose.ball(skin, end[0] - Math.sin(turn) * side * 5.6, end[1] + Math.cos(turn) * side * 5.6, 0.8, 7.2, 7.2, 8);
        }
    });
};
const coat: Coat = {
    felt: ["#4f9f63", "#5aac6e"],
    curb: { kind: "clay", colour: "#7b5a42" },
    deco: (toys, line) => {
        const isBoard = line.length === 3;
        const path = isBoard ? line : line.slice(0, -1);
        const [long, ends] = [lengthOf(path), isBoard ? 15 : 0];
        const count = isBoard ? Math.max(1, Math.round(long / 100)) : 2 * Math.round(long / 212);
        const step = (long - ends) / count;
        for (const [place, piece] of dashes(path, (at) => [at ? 16 : isBoard ? 15 : 8, step - 16 + (isBoard ? 0 : at % 2 ? 15 : -15)]).entries()) if (lengthOf(piece) > 24) laidBone(toys, piece, of(bones, place));
    },
    pond: ["#c4e59a", "#58bfa0", "#258f88"],
    bank: { kind: "stone", colour: "#c2ac86" },
    pebbles: (toys, x, y, random, place) => {
        if (place % 7 === 3) toys.put(giantFern(place, true), x, y, { z: -2, size: between(random, 0.3, 0.38), turn: random() * 6, tint: of(greens, place) });
        else if (place % 7 === 6) toys.put(ammonite(place, true), x, y, { z: -1, size: 0.4, turn: random() * 6 });
        else toys.put(rock(place % 4), x, y, { z: -4, size: between(random, 0.42, 0.64), turn: random() * 6, tint: of(["#c9b48f", "#b19a7c", "#d8c6a2", "#a39080"], place) });
    },
    floats: (toys, one, other, place) => {
        toys.put(swimmer(place), other[0], other[1] + 6, { z: -8.6, size: 0.8, turn: place % 2 ? 0.4 : 2.7 });
        toys.put(lily(place), one[0], one[1], { z: -8.4, size: 0.86, turn: 0.6, tint: "#8fbf52", other: "#f4b9c8" });
        toys.put(lily(place + 1), one[0] + 17, one[1] + 9, { z: -8.5, size: 0.56, turn: 2.6, tint: "#74ad4c", other: "#f7e08a" });
    },
    sand: ["#a38a78", "#c0a68c"],
    ice: ["#93cbdb", "#c0e5ea"],
    chevron: { kind: "felt", colour: "#d3ecb6" },
    tee: ({ loose }, x, y) => {
        loose.lathe({ kind: "stone", colour: "#d6bd93" }, x, y, -1, eased([[0, 0], [38, 0], [36.6, 4.4], [0, 5]], [0, 1, 2.4, 0], 4), 44);
        for (let part = 0; part < 14; part++) loose.ball(clay(part % 2 ? "#f3e6c8" : "#b9764a"), x + Math.cos((part / 14) * whole) * 31, y + Math.sin((part / 14) * whole) * 31, 4.4, 3.4, 3.4, 1.4);
        const pressed = clay("#94714e");
        loose.ball(pressed, x, y + 9, 4.4, 8.4, 9, 1.2);
        for (const [turn, far] of [[-0.62, 21], [0, 24], [0.62, 21]]) loose.tube(pressed, [[x + Math.sin(turn) * 3, y + 7 - Math.cos(turn) * 3, 3.6], [x + Math.sin(turn) * far, y + 7 - Math.cos(turn) * far, 3.4]], (share) => 4 - share * 2, 9);
    },
    bumper: (mould, radius) => {
        mould.lathe({ kind: "stone", colour: "#8f7c68" }, 0, 0, -1, eased([[0, 0], [radius, 0], [radius, 7], [radius * 0.9, 11], [0, 11.6]], [0, 1, 4, 3, 0], 4), 44);
        mould.within(placed(moved(0, 0, 9.6), spun(0.6)), () => coil(mould, radius * 0.97, ["#b5623a", "#f6d8a0"]));
    },
    band: clay("#eedfb9"),
};

const valley = graded(["#b27c4b", "#bd9156", "#b69d52", "#a2a24d", "#8b9a47", "#768f43"], 26);
const terraces = ["#d9cdb0", "#e9c98f", "#dd9a52", "#b9683c"];
interface Seat extends Point {
    wide: number;
    deep: number;
}
const isBy = (seats: readonly Seat[], x: number, y: number, room: number): boolean => seats.some((seat) => Math.hypot((x - seat.x) / (seat.wide + room), (y - seat.y) / (seat.deep + room)) < 1);
const company = (toys: Diorama, { course }: Laid, { farAt, dipAt, heightAt, lake, corner }: Ground): Seat[] => {
    const { mark, pipes } = course;
    const { size } = mark;
    const [side, foot] = [giantFacing(mark), mark.y + giantFoot(course) * size];
    const nest = { x: mark.x + side * 89 * size, y: foot + 31 * size, wide: 50 * size, deep: 36 * size };
    const taken: Seat[] = [{ x: mark.x - side * 18 * size, y: foot - 26 * size, wide: 104 * size, deep: 62 * size }, { x: mark.x + side * 98 * size, y: foot - 118 * size, wide: 44 * size, deep: 96 * size }, { x: mark.x - side * 122 * size, y: foot - 50 * size, wide: 40 * size, deep: 34 * size }, nest, ...(corner ? [{ x: corner.x, y: corner.y - 30, wide: 118, deep: 150 }] : [])];
    const edge = Array.from({ length: 8 }, (_, step): Flat => [Math.cos((step / 8) * whole), Math.sin((step / 8) * whole)]);
    const seats: Seat[] = [];
    const settle = (wide: number, deep: number, high: number, strayOf: (x: number, y: number) => number, put: (x: number, y: number) => void): void => {
        const [middle, half] = [(deep - high) / 2, (deep + high) / 2];
        let [best, least]: [Seat | undefined, number] = [undefined, 400];
        for (let y = 168; y <= 942; y += 18)
            for (let x = 20; x <= 1900; x += 20) {
                let cost = strayOf(x, y) + 5 * Math.max(0, wide + 12 - Math.min(x, 1920 - x)) + (Math.abs(x - 960) < 140 + wide && y < 236 ? 2000 : 0);
                for (const seat of taken) cost += 1500 * Math.max(0, 1 - Math.hypot((x - seat.x) / (wide + seat.wide), (y + middle - seat.y) / (half + seat.deep)));
                if (cost >= least) continue;
                for (const [across, down] of edge) {
                    const [atX, atY] = [x + across * wide, y + down * deep];
                    cost += 30 * Math.max(0, 54 - Math.min(farAt(atX, atY), farAt(atX, atY + 27))) + (dipAt(atX, atY) > 0.1 ? 300 : 0);
                }
                for (const { from, to } of pipes) cost += 10 * Math.max(0, 40 + wide - apart(nearestOn(from, to, { x, y }), { x, y }));
                if (cost < least) [best, least] = [{ x, y, wide, deep }, cost];
            }
        if (!best) return;
        taken.push({ x: best.x, y: best.y + middle, wide, deep: half });
        seats.push(best);
        put(best.x, best.y);
    };
    const drawn = (out: number, turn: number) => (x: number, y: number) =>
        Math.min(340 - Math.min(farAt(x, y), 250), size > 0.7 ? Math.hypot(x - mark.x - side * out * size, y - mark.y - 100 * size) : 999, lake ? 60 + Math.hypot(x - lake.x - Math.cos(turn) * (lake.wide * 1.2 + 62), y - lake.y - Math.sin(turn) * (lake.high * 1.2 + 24)) : 999);
    const open = (x: number, y: number) => 300 - Math.min(farAt(x, y), 260) + 3 * Math.max(0, y - 886);
    const stood = (mould: Mould, tilt: number, stand: Stand, seen: readonly Point[] = [...(size > 0.7 ? [nest] : []), ...(lake ? [lake] : [])]) => (x: number, y: number) => {
        const near = seen.toSorted((one, other) => apart(one, { x, y }) - apart(other, { x, y }))[0];
        const isRight = (near && Math.abs(near.x - x) > 70 && apart(near, { x, y }) < 420 ? near.x : 960) > x;
        toys.put(mould, x, y, { z: heightAt(x, y), ...stand, turn: isRight ? tilt : Math.PI - tilt });
    };
    settle(92, 20, 80, drawn(-205, 0.6), stood(triceratops(), 0.24, { size: 1.24 }));
    settle(66, 16, 86, drawn(205, 1.5), stood(tyrant(), 0.2, { size: 1.24 }));
    settle(82, 62, 62, open, (x, y) => { toys.put(skeleton(), x - 18, y, { z: Math.max(...edge.map(([across, down]) => heightAt(x - 18 + across * 60, y + down * 48))) - 1, turn: x < 960 ? 0.1 : -0.1 }); });
    settle(66, 14, 54, open, (x, y) => {
        stood(stegosaur(), 0.2, { size: 1.06, tint: "#e9b548", other: "#3f9f94" })(x, y);
        settle(40, 10, 34, (atX, atY) => 300 + 2 * Math.abs(Math.abs(atX - x) - 112) + 2 * Math.abs(atY - y - 8), stood(stegosaur(), 0.2, { size: 0.6, tint: "#8fbfa6", other: "#e0884a" }, [{ x, y }]));
    });
    return seats;
};
const jungle = (toys: Diorama, { farAt, dipAt, heightAt, corner, lake }: Ground, { mark, spots }: Course, random: Random, seats: readonly Seat[]): void => {
    const isClear = (x: number, y: number, room: number) => farAt(x, y) > room && !isBy(seats, x, y, 50) && dipAt(x, y) <= 0 && Math.hypot(x - mark.x, y - mark.y - 40 * mark.size) > 205 * mark.size && (!corner || apart(corner, { x, y }) > 168) && (!lake || Math.hypot((x - lake.x) / lake.wide, (y - lake.y) / lake.high) > 1.5);
    const rim: Flat[] = [];
    for (let y = 150; y < 1000; y += between(random, 44, 128)) rim.push([between(random, -14, 34), y], [between(random, 1886, 1934), y + between(random, -30, 30)]);
    for (let x = 60; x < 1880; x += between(random, 60, 150)) rim.push([x, between(random, 1052, 1092)], [x + between(random, -40, 40), between(random, 118, 146)]);
    for (const [place, [x, y]] of rim.sort((one, other) => one[1] - other[1]).entries()) {
        const kind = (place * 5) % 8;
        const isTall = kind === 1 || kind === 5;
        const low = Math.min(y, 1080);
        if (!isClear(x, low, y > 1000 ? 84 : isTall ? 122 : 92) || (y < 300 && Math.abs(x - 960) < 230) || (isTall && spots.some((spot) => apart(spot, { x, y: low - 60 }) < 100))) continue;
        const stand = { z: heightAt(x, low) - 2, size: between(random, 0.95, 2), turn: random() * 6, tint: of(greens, place * 3 + (place >> 2)) };
        if (isTall) toys.put(y > 1000 ? cycad(place) : place % 3 ? domeTree(place % 4) : treeFern(place % 3), x, y, { ...stand, size: between(random, 1.3, 1.7) });
        else if (kind === 3) toys.put(horsetail(place), x, y, { ...stand, turn: between(random, -0.5, 0.5) });
        else if (kind === 6) toys.put(cycad(place), x, y, { ...stand, size: between(random, 1.1, 1.4) });
        else toys.put(giantFern(place), x, y, stand);
    }
};
const walked = (toys: Diorama, { farAt, dipAt, heightAt }: Ground, { mark }: Course, spots: readonly Vec[], size: number, stride: number, wide: number): void =>
    along(spots.map(([x, y]): Flat => [x, y]), () => stride, (x, y, turn, place) => {
        const side = place % 2 ? 1 : -1;
        const [atX, atY] = [x - Math.sin(turn) * side * wide, y + Math.cos(turn) * side * wide];
        if (farAt(atX, atY) > 66 && dipAt(atX, atY) <= 0 && Math.hypot(atX - mark.x, atY - mark.y - 60 * mark.size) > 120 * mark.size) toys.put(prints(place), atX, atY, { z: heightAt(atX, atY) + 1, size, turn: turn + side * 0.14 });
    });

const springs = (toys: Diorama, { reachAt, farAt, heightAt }: Ground, lake: Lake, random: Random, seats: readonly Seat[]): void => {
    const { x, y, wide, high } = lake;
    const { loose } = toys;
    const level = -drop - 9;
    const at = (turn: number, share: number): Flat => [x + Math.cos(turn) * share * reachAt(turn) * wide, y + Math.sin(turn) * share * reachAt(turn) * high];
    const size = clamp(wide / 150, 0.66, 1.1);
    layWater(toys, reachAt, lake, ["#1d7d92", "#27a3a4", "#62c79a", "#c4da78", "#f1c95e", "#e6934a", "#c4683c"], level, "water", 1.02);
    for (const [ring, tone] of terraces.entries()) {
        const share = 0.985 + ring * 0.055;
        loose.tube({ kind: "stone", colour: tone }, Array.from({ length: 73 }, (_, step): Vec => { const turn = (step / 72) * whole; const [spotX, spotY] = at(turn, share + 0.012 * Math.sin(turn * 9 + ring * 2)); return [spotX, spotY, Math.max(level + 1 + ring * 1.6, heightAt(spotX, spotY) - 1.4)]; }), (part) => 4.2 - ring * 0.5 + 0.9 * Math.sin(part * 60 + ring), 9);
    }
    for (let bubble = 0; bubble < 26; bubble++) {
        const [spotX, spotY] = at(random() * whole, 0.15 + 0.72 * Math.sqrt(random()));
        const reach = between(random, 1.8, 4.6) * size;
        loose.ball({ kind: "enamel", colour: "#dff4ea" }, spotX, spotY, level, reach, reach, reach * 0.7);
    }
    toys.put(bather(), ...at(x < 960 ? 0.3 : Math.PI - 0.3, 0.3), { z: level, size: 1.24 * size, turn: x < 960 ? 0.3 : Math.PI - 0.3 });
    for (let turn = 0, place = 0; turn < whole; turn += between(random, 0.12, 0.26), place++) {
        const [bankX, bankY] = at(turn, between(random, 1.2, 1.42));
        if (farAt(bankX, bankY) < 56 || isBy(seats, bankX, bankY, 26)) continue;
        const stand = { z: Math.max(level + 2, heightAt(bankX, bankY) - 1), turn: random() * 6 };
        if (place % 4 === 0) toys.put(mossRock(place), bankX, bankY, { ...stand, size: between(random, 0.5, 0.86) * size, turn: between(random, -0.4, 0.4), tint: of(stones, place) });
        else if (place % 4 === 2) toys.put(giantFern(place), bankX, bankY, { ...stand, size: between(random, 0.6, 1) * size, tint: of(greens, place) });
        else toys.put(tuft(), bankX, bankY, { ...stand, size: between(random, 1.1, 1.8), tint: of(["#8fb04a", "#a5b956", "#789f44"], place) });
    }
    if (farAt(...at(4.3, 1.3)) > 90 && !isBy(seats, ...at(4.3, 1.3), 40)) toys.put(horsetail(2), ...at(4.3, 1.28), { z: level + 5, size: 1.3 * size });
};
const fossils = (toys: Diorama, { outline, farAt }: Ground, random: Random): void => {
    const { loose } = toys;
    for (const loop of outline(46, 13, 3).flat())
        along(closed(loop), (place) => between(random, 70, place % 3 ? 130 : 210), (x, y, turn, place) => {
            const [outX, outY] = [Math.sin(turn), -Math.cos(turn)];
            const south = farAt(x + outX * 8, y + outY * 8) > farAt(x, y) ? outY : -outY;
            if (south < 0.55) return;
            const lay = (up: number, shape: () => void) => facade(loose, x, y + 0.6, -drop + up, shape, turn + (Math.cos(turn) < 0 ? Math.PI : 0));
            const kind = place % 5;
            if (kind === 0) lay(17, () => loose.within(sized(0.5), () => coil(loose, 20, ["#c08a4e", "#f6e3b6"], 2.3, 14, 3)));
            else if (kind === 1) lay(14, () => { femur(loose, [-13, 2, 1], [13, -2, 1], 3); });
            else if (kind === 2) lay(18, () => { for (let part = 0; part < 9; part++) loose.ball(ivory, part * 4 - 16, Math.sin(part * 0.6) * 2.4, 1, 2.3 - part * 0.12, 2.3 - part * 0.12, 1.8); for (let part = 0; part < 5; part++) for (const side of sides) loose.tube(ivory, [[part * 4 - 11, 0, 1], [part * 4 - 8, side * (7 - part * 0.7), 0.8]], 0.9, 6); loose.ball(ivory, -21, -1, 1, 5, 4, 2.4); loose.ball(dark, -22, 0, 3, 1.1, 1.1, 0.7); });
            else if (kind === 3) lay(16, () => { loose.ball(clay("#8a6444"), 0, -3, 0.6, 5, 4.4, 1); for (const bend of [-0.6, 0, 0.6]) loose.tube(clay("#8a6444"), [[0, -2, 0.4], [Math.sin(bend) * 11, Math.cos(bend) * 11 - 2, 0.2]], (share) => 2 - share, 7); });
            else for (const [aside, up, reach] of [[-6, 9, 4.6], [4, 13, 3.6], [11, 7, 3]]) lay(up, () => loose.lathe(clay("#e6cf9c"), aside, 0, 0, eased([[0, 0], [reach, 0], [reach * 0.6, 1.6], [0, 2]], [0, 0.4, 0.6, 0]), 14));
        });
};
const edges = (toys: Diorama, { course, random }: Laid, ground: Ground): void =>
    layBorder(course, ground, random, [2, 28, 50, 84], (x, y, _turn, place) => {
        const [kind, turn, tint] = [(place * 7 + Math.floor(place / 5)) % 12, random() * 6, of(greens, place * 3)];
        const { loose } = toys;
        if (kind < 4) toys.put(giantFern(place, true), x, y, { z: 0, size: between(random, 0.34, 0.5), turn, tint });
        else if (kind === 4 || kind === 9) toys.put(rock(place % 4), x, y, { z: 0, size: between(random, 0.5, 0.8), turn, tint: of(stones, place) });
        else if (kind === 5) for (const [aside, down, size] of [[-6, 0, 0.42], [4, -3, 0.54], [8, 4, 0.34]]) toys.put(mushroom(0), x + aside, y + down, { z: 1, size, tint: "#e8823c", other: "#f7e6c4" });
        else if (kind === 6) toys.put(horsetail(place), x, y + 2, { z: 0, size: between(random, 0.4, 0.54), turn: between(random, -0.6, 0.6) });
        else if (kind === 7) toys.put(ammonite(place, true), x, y, { z: 1, size: between(random, 0.42, 0.56), turn });
        else if (kind === 8) for (const [aside, down, size] of [[-5, 1, 1.2], [5, -2, 1.5], [1, 5, 1]]) toys.put(tuft(), x + aside, y + down, { z: 1, size, turn, tint: of(["#a3b64c", "#8fa948"], place) });
        else if (kind === 10) loose.within(placed(moved(x, y, 1), sized(0.9, 0.72, 0.72), spun(turn)), () => laid(loose, 8, 9, of(eggs, place), place));
        else toys.put(cycad(2), x, y, { z: 0, size: between(random, 0.34, 0.42), turn, tint });
    }, 27);

const grown = (random: Random, low: number, high: number) => ({ size: between(random, low, high), turn: random() * 6 });
const things: Thing[] = [
    ["fern", (toys, x, y, z, random, place) => { toys.put(giantFern(place), x, y - 4, { z, ...grown(random, 1.5, 1.9), tint: of(greens, place) }); toys.put(giantFern(place + 1), x + (place % 2 ? 40 : -42), y + 12, { z, ...grown(random, 0.8, 1), tint: of(greens, place + 1) }); }],
    ["horsetail", (toys, x, y, z, random, place) => { toys.put(horsetail(place), x, y, { z, size: between(random, 1.15, 1.35), turn: between(random, -0.5, 0.5) }); toys.put(perching(place), x + (place % 2 ? 26 : -24), y + 22, { z: z + 44, size: 1.1, turn: place }); }],
    ["cycad", (toys, x, y, z, random, place) => toys.put(cycad(place), x, y, { z, ...grown(random, 1.15, 1.4), tint: of(greens, place + 1) })],
    ["rock", (toys, x, y, z, random, place) => toys.put(mossRock(place), x, y, { z, size: between(random, 1.15, 1.5), turn: between(random, -0.3, 0.3), tint: of(stones, place) })],
    ["amber", (toys, x, y, z) => { toys.put(amber(), x, y, { z, size: 1.2 }); toys.light([x, y, z + 20], 60, "#ffb64a", 0.5); }],
    ["clutch", (toys, x, y, z, random, place) => toys.put(clutch(place), x, y, { z, size: between(random, 1.1, 1.3), turn: random() * 6, tint: of(greens, place) })],
    ["vent", (toys, x, y, z, random, place) => toys.put(vent(place), x, y, { z: z - 1, size: between(random, 1, 1.25), turn: random() * 6 })],
    ["tree", (toys, x, y, z, random, place) => { toys.put(treeFern(place % 3), x, y, { z, ...grown(random, 1.4, 1.7), tint: of(greens, place + 2) }); toys.put(giantFern(place), x + 30, y + 10, { z, ...grown(random, 0.6, 0.8), tint: of(greens, place) }); }],
    ["relics", (toys, x, y, z, random, place) => toys.put(relics(place), x, y, { z, size: between(random, 1.2, 1.4), turn: between(random, -0.4, 0.4) })],
    ["shells", (toys, x, y, z, random, place) => { toys.put(ammonite(place), x, y, { z, size: 1.5, turn: random() * 6 }); toys.put(ammonite(place + 1), x + 38, y + 9, { z, size: 0.9, turn: random() * 6 }); toys.put(giantFern(place), x - 30, y - 12, { z, size: 0.9, turn: random() * 6, tint: of(greens, place) }); }],
];

export const dinoLand: Land = {
    coat,
    sign: [{ kind: "wood", colour: "#94683f" }, "#2c3326"],
    basin: 22,
    relief: (x, y, seed) => 24 * lumps(x / 230, y / 140, seed) + 5 * lumps(x / 70, y / 52, seed + 4),
    lay: (toys, laidOut, ground) => {
        const { course, random } = laidOut;
        const { farAt, dipAt, heightAt, lake } = ground;
        toys.blades = 6;
        layGround(toys, (x, y) => {
            const dip = dipAt(x, y);
            if (lake && dip > 0) return { kind: "stone", colour: of(["#e9d7ae", "#e3b97c", "#d08a4e"], Math.round(clamp((1 - dip) * 2.4 + lumps(x / 20, y / 20, 3) * 0.4, 0, 2))) };
            const tone = clamp(0.55 + lumps(x / 250, y / 140, 4) * 1.25 + lumps(x / 58, y / 42, 9) * 0.34 - (farAt(x, y) < 64 ? 0.2 : 0), 0, 1);
            return { kind: tone + 0.24 * lumps(x / 44, y / 34, 5) < 0.3 ? "sand" : "grass", colour: valley[Math.round(tone * 25)] };
        }, heightAt, 10);
        for (const [grownBy, wave, seed, z, high, tone] of [[46, 13, 3, -drop - 8, 17, "#95634a"], [41, 12, 5, -28, 12, "#bb8a5a"], [43, 10, 7, -17, 9, "#dbb67c"], [37, 9, 9, -9, 9, "#a9744e"]] as const) layRing(toys, ground, course, [grownBy, wave, seed], { kind: "stone", colour: tone }, z, high, 4);
        layRing(toys, ground, course, [33, 6, 9], { kind: "grass", colour: "#8fa648" }, -4, 6.4, 3);
        fossils(toys, ground, random);
        edges(toys, laidOut, ground);
        const seats = company(toys, laidOut, ground);
        if (lake) springs(toys, ground, lake, random, seats);
        walked(toys, ground, course, [[-40, 1010, 0], [420, 985, 0], [900, 1030, 0], [1420, 990, 0], [1960, 1030, 0]], 1.7, 46, 13);
        walked(toys, ground, course, [[1400, 90, 0], [1330, 330, 0], [1500, 560, 0], [1380, 800, 0], [1450, 1090, 0]], 1, 30, 8);
        walked(toys, ground, course, [[420, 1090, 0], [560, 820, 0], [430, 560, 0], [600, 320, 0], [520, 90, 0]], 1.1, 32, 8);
        jungle(toys, ground, course, random, seats);
        for (let small = 0; small < 190; small++) {
            const [x, y] = [between(random, -10, 1930), between(random, 90, 1080)];
            if (farAt(x, y) < 60 || dipAt(x, y) > 0 || isBy(seats, x, y, 6) || Math.hypot(x - course.mark.x, y - course.mark.y - 50 * course.mark.size) < 130 * course.mark.size || lumps(x / 120, y / 90, 21) < between(random, -0.24, 0.12)) continue;
            const stand = { z: heightAt(x, y) - 1, turn: random() * 6 };
            if (small % 5 === 0) toys.put(giantFern(small, true), x, y, { ...stand, size: between(random, 0.36, 0.7), tint: of(greens, small) });
            else if (small % 5 === 1) toys.put(fieldstone(small), x, y, { ...stand, size: between(random, 0.35, 0.8), tint: of(stones, small) });
            else toys.put(tuft(), x, y, { ...stand, size: between(random, 1, 1.9), tint: of(["#8fa648", "#a7b552", "#7b9a40", "#b6b85e"], small) });
        }
        return (x, y) => isBy(seats, x, y + 24, 60);
    },
    landmark: (toys, mark, course) => {
        const side = giantFacing(mark);
        toys.loose.within(giantFrame(toys, course, side), () => {
            toys.copy(giantBody(), still);
            giantHead(toys, 0, true);
            toys.copy(nursery(), moved(...nurserySpot), greens[1]);
        });
        toys.top = Math.max(toys.top, 330 * mark.size);
    },
    corner: (toys, { x, y }) => {
        toys.put(volcano(), x, y + 34, { z: -drop - 2 });
        toys.top = Math.max(toys.top, 190);
        toys.light([x, y - 10, 112], 110, "#ff8c3a", 0.9);
        for (const [aside, down, size, kind] of [[-96, 52, 1, 0], [-62, 74, 0.72, 1], [58, 78, 0.9, 2], [104, 40, 0.8, 0], [-118, 8, 0.7, 2]] as const) toys.put(giantFern(kind), x + aside, y + 34 + down, { z: -drop, size, turn: aside, tint: of(greens, kind) });
    },
    singles: [],
    things,
};

const flights = new WeakMap<Course, readonly Flat[]>();
const flightOf = (course: Course): readonly Flat[] => {
    const known = flights.get(course);
    if (known) return known;
    const { farAt } = sightsOf(course);
    const heights = [250, 390, 530, 670, 810];
    const ways = heights.flatMap((from) => heights.flatMap((to) => [-260, 0, 260].map((bend): Flat[] => [[-190, from], [960, clamp((from + to) / 2 + bend, 200, 860)], [2110, to]])));
    const roomOf = (way: readonly Flat[]) => Array.from({ length: 24 }, (_, step) => Math.min(150, farAt(...flownTo(way, (step + 0.5) / 24)))).reduce((sum, far) => sum + far, 0);
    const best = ways.map((way) => ({ way, room: roomOf(way) })).reduce((one, other) => (other.room > one.room ? other : one)).way;
    flights.set(course, best);
    return best;
};
const flownTo = ([from, bend, to]: readonly Flat[], share: number): Flat => [mix(mix(from[0], bend[0], share), mix(bend[0], to[0], share), share), mix(mix(from[1], bend[1], share), mix(bend[1], to[1], share), share)];

export const dinoLife = (context: Paint, course: Course, now: number): void => {
    const { mark } = course;
    const { lake, corner, farAt } = sightsOf(course);
    if (lake) for (const [place, turn] of [0.5, 2.3, 4.4].entries()) drawPlume(context, "#f3eade", lake.x + Math.cos(turn) * lake.wide * 0.5, lake.y + 34 + Math.sin(turn) * lake.high * 0.5, now + place * 2100, 0.6, { strong: 0.5, wind: 0.5, count: 5 });
    if (corner) {
        const { x, y } = markSpot({ ...corner, size: 1 }, 34, 1, craterTop, -drop - 2);
        drawPlume(context, ["#f3eade", "#b9a59c"], x, y, now, 1.3, { strong: 0.95, count: 10, takes: 6800 });
    }

    const [side, foot] = [giantFacing(mark), giantFoot(course)];
    const spotOf = ([across, down, up]: Vec) => markSpot({ ...mark, x: mark.x - side * 8 * mark.size }, foot, giantGrown, [side * across, down, up]);
    const draw = (spot: Vec, wanted: (phase: number) => Wanted, phase: number, count: number) => {
        const { x, y } = spotOf(spot);
        const { key, box, build } = wanted(phase);
        context.save();
        context.translate(x, y);
        context.scale(giantGrown * mark.size, giantGrown * mark.size);
        drawToy(context, key, 0, 0, box, build, { floats: true, others: () => Array.from({ length: count }, (_, place) => wanted(place)) });
        context.restore();
    };
    const beat = now % 7400;
    draw(jawSpot, (phase) => ({ key: `dino chew ${side} ${phase}`, box: [130, 130, -4, side * 16], floats: true, build: (toys) => toys.loose.within(sized(side, toys.squash, toys.squash), () => toys.loose.within(moved(-jawSpot[0], -jawSpot[1], -jawSpot[2]), () => giantHead(toys, phase))) }), beat < 4800 ? Math.floor((beat / 800) * chews) % chews : 0, chews);
    const peek = (now / 6800) % 1;
    draw(hatchSpot, (phase) => ({ key: `dino hatch ${side} ${phase}`, box: [76, 104, 26], floats: true, build: hatchling(phase, side) }), Math.round(clamp(Math.min((peek - 0.12) / 0.06, (0.8 - peek) / 0.05), 0, 1) * (hatchPhases - 1)), hatchPhases);

    const crossing = now / 25000 + 0.7;
    const share = Math.min(1, (crossing % 1) * 1.7);
    const way = Math.floor(crossing) % 2 ? -1 : 1;
    const flight = flightOf(course);
    const gone = way > 0 ? share : 1 - share;
    const [[x, y], [nextX, nextY]] = [flownTo(flight, gone), flownTo(flight, gone + 0.01)];
    const clear = clamp((farAt(x, y) - 84) / 60, 0, 1);
    const tilt = Math.atan2(nextY - y, nextX - x);
    const glide = (now / 1500) % 4;
    const wing = (phase: number, way: 1 | -1): Wanted => ({ key: `dino flyer ${way} ${phase}`, box: [124, 176, 12, way * 12], build: flyer(phase, way), floats: true });
    const { key, box, build } = wing(glide < 2 ? Math.floor(glide * flyerBeats) % flyerBeats : 0, way);
    context.save();
    context.globalAlpha = clear;
    for (const [on, wide, high] of [[4, 40, 12], [-6, 17, 58]]) shade(context, x + 74 + on * way, y + 104, wide * 1.3, high * 1.3, tilt, 0.27);
    context.translate(x, y);
    context.rotate(tilt);
    context.scale(1.34, 1.34);
    drawToy(context, key, 0, 0, box, build, { floats: true, others: () => ([1, -1] as const).flatMap((way) => Array.from({ length: flyerBeats }, (_, phase) => wing(phase, way))) });
    context.restore();
};

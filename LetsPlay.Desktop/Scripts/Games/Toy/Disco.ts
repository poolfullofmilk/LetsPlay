import { alpha, drawStill } from "../Theme.ts";
import { cat } from "./Beasts.ts";
import { bone, both, clay, egg, gloss, sculpt } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { flowing } from "./FieldCamp.ts";
import type { Look } from "./Folk.ts";
import { guest } from "./Folk.ts";
import { flask, sofa, stool } from "./Indoors.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { of, ringOf, steel } from "./Outdoors.ts";
import { brass, facade, ink, luck, whole } from "./Props.ts";

const own: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
const other: Skin = { kind: "cloth", colour: "#ffffff", tint: 2 };
const veneer: Skin = { kind: "wood", colour: "#7a4c32" };
const chrome: Skin = { kind: "metal", colour: "#c3c8d2" };
const copper: Skin = { kind: "metal", colour: "#c08a4a" };
const plank: Skin = { kind: "wood", colour: "#6d442f" };

export const ballSteps = 4;
const mirrors = ["#3b3654", "#5d5a7c", "#8a8bb0", "#b9c0dc", "#e8eefb", "#d884b4", "#6fc3c6", "#e6b873"] as const;
export const mirrorBall = (step: number): Mould =>
    model(`disco ball${step}`, (mould) => {
        const [reach, columns, rows] = [36, 26, 13];
        mould.ball({ kind: "enamel", colour: "#26222f" }, 0, 0, 0, reach - 1);
        for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
            const [turn, up] = [((column + step / ballSteps) / columns) * whole, ((row + 0.5) / rows - 0.5) * Math.PI * 0.94];
            const [halfTurn, halfUp] = [(0.45 / columns) * whole, (0.45 / rows) * Math.PI * 0.94];
            const [outX, outY, outZ] = [Math.cos(turn) * Math.cos(up), Math.sin(turn) * Math.cos(up), Math.sin(up)];
            const seen = lumps(outX * 3.1 + 4, outY * 3.1 + 9, outZ * 3.7) + 0.5;
            const sun = Math.max(0, -0.5 * outX + 0.35 * outY + 0.79 * outZ) ** 9;
            const tone = sun > 0.42 ? 4 : Math.floor(Math.min(0.999, seen) * mirrors.length);
            mould.wear({ kind: "metal", colour: mirrors[tone], glow: tone === 4 ? 0.5 : 0.12 });
            const corners = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([aside, high]) => {
                const [at, rise] = [turn + aside * halfTurn, up + high * halfUp];
                return mould.corner(Math.cos(at) * Math.cos(rise) * reach, Math.sin(at) * Math.cos(rise) * reach, Math.sin(rise) * reach, outX, outY, outZ);
            });
            mould.face(corners[0], corners[1], corners[2]);
            mould.face(corners[0], corners[2], corners[3]);
        }
        mould.lathe(chrome, 0, 0, reach - 2.4, eased([[8, 0], [7, 3], [2, 4], [1.6, 8], [0, 8]], [0, 1, 1, 0.6, 0]), 20);
    });

const curls = (mould: Mould, skin: Skin, x: number, y: number, z: number, wide: number, deep: number, high: number, seed: number, count = 13): void => {
    mould.ball(skin, x, y, z, wide * 0.8, deep * 0.8, high * 0.8);
    for (let curl = 0; curl < count; curl++) {
        const up = 1 - (2 * (curl + 0.5)) / count;
        const [out, turn, size] = [Math.sqrt(1 - up * up), curl * 2.4 + seed, 0.36 + 0.06 * Math.sin(curl * 1.9 + seed)];
        mould.ball(skin, x + Math.cos(turn) * out * wide * 0.7, y + Math.sin(turn) * out * deep * 0.7, z + up * high * 0.7, wide * size, deep * size, high * size);
    }
};
const fur: Skin = { kind: "cotton", colour: "#dcb7a0" };
const shaved = clay("#e3c2ab");
export const poodle = (nod: number): Mould =>
    model(`disco poodle${nod}`, (mould) => {
        curls(mould, fur, 0, 0, 16, 9, 7, 9.4, 0.4, 15);
        mould.tube(brass, flowing([[-5.4, 4, 25], [-3.6, 7, 20], [0, 8.4, 16.6], [3.6, 7, 20], [5.4, 4, 25]]), 0.7, 6);
        facade(mould, 0, 8.6, 14.6, () => mould.slab(brass, [Array.from({ length: 10 }, (_, tip): Flat => [Math.sin((tip * Math.PI) / 5) * (tip % 2 ? 1.6 : 3.4), -Math.cos((tip * Math.PI) / 5) * (tip % 2 ? 1.6 : 3.4)])], 0, 1, 0.4));
        sculpt(mould, shaved, 1, [bone([7, 1, 21], [13.4, 3.4, 25], 2.2, 2), bone([13.4, 3.4, 25], [11.4, 3.6, 33], 2, 1.8), egg(11, 3.8, 34.4, 2.3, 2.3, 2.6)]);
        curls(mould, fur, 12.2, 3.6, 29.6, 3.3, 3.3, 3, 1.2, 8);
        mould.within(placed(moved(0, 1, 26), spun(nod * -0.11, 0), spun(nod * 0.06, 1), moved(0, -1, -26)), () => {
            sculpt(mould, shaved, 0.9, [bone([0, 0.4, 23], [0, 1.6, 32], 3.8, 3.4), egg(0, 1.8, 34, 5.4, 5.4, 5), bone([0, 4.6, 32.6], [0, 11, 31], 2.9, 2.2), ...both((side) => [egg(side * 1.5, 10.6, 30.4, 1.6, 1.5, 1.4)])], [{ skin: clay("#d98a86"), lumps: [egg(0, 11.4, 28.6, 1.2, 1.8, 1.1, 0)] }]);
            mould.ball(ink, 0, 13.2, 32, 1.7, 1.2, 1.2);
            curls(mould, fur, 0, 0, 43, 8, 7.4, 7, 2.1, 17);
            for (const side of [-1, 1]) {
                curls(mould, fur, side * 9.2, 0.8, 25.6, 4.2, 4, 6.8, side + 3, 11);
                facade(mould, side * 2.9, 7.2, 35.2, () => { mould.lathe(gloss("#3a2430"), 0, 0, 0, eased([[3, 0], [2.7, 0.8], [0, 1.1]], [0, 0.5, 0]), 20); mould.tube(brass, ringOf(2.9, 0.4, 18), 0.5, 5); }, side * -0.18);
                mould.within(placed(moved(side * 7, 1, 36), spun((side * Math.PI) / 2, 1)), () => {
                    mould.lathe(gloss("#2f2733"), 0, 0, -2, eased([[0, 0], [4.4, 0], [4.8, 2], [0, 2]], [0, 0.8, 0.8, 0]), 24);
                    mould.lathe(gloss("#d9793a"), 0, 0, 0, eased([[0, 0], [4.8, 0], [4.4, 3], [0, 3.6]], [0, 0.6, 1.4, 0]), 24);
                });
            }
            mould.tube(brass, [[-1.2, 7.6, 35.6], [0, 7.8, 36], [1.2, 7.6, 35.6]], 0.5, 5);
            mould.tube(gloss("#d9793a"), Array.from({ length: 19 }, (_, at): Vec => [-Math.cos((at / 18) * Math.PI) * 8.8, 1, 37 + Math.sin((at / 18) * Math.PI) * 13.6]), 1.3, 9);
        });
    });
export const poodlePaw = (): Mould =>
    model("disco paw", (mould) => {
        sculpt(mould, shaved, 0.9, [bone([-7, 1.6, 20.6], [-12, 6.6, 18], 2.3, 2), bone([-12, 6.6, 18], [-13, 13.6, 17.4], 2, 1.8), egg(-13, 15.4, 17, 2.4, 2.8, 1.9)]);
        curls(mould, fur, -12.8, 11, 18, 3.3, 3, 3.2, 0.6, 8);
    });

const neon = (colour: string, glow = 0.86): Skin => ({ kind: "glow", colour, glow });
const lit = (mould: Mould, skin: Skin, spots: readonly Flat[], thick = 1.15, steps = 6): void => {
    const line = flowing(spots.map(([x, z]): Vec => [x, 0, z]), steps);
    mould.tube(skin, line, thick, 7);
    for (const [x, , z] of [line[0], line[Math.floor(line.length / 2)], line[line.length - 1]]) mould.tube(ink, [[x, 0, z], [x, -3.4, z]], 0.8, 5);
};
export const neonPalm = (): Mould =>
    model("disco palm", (mould) => {
        for (const side of [-1, 1]) lit(mould, neon("#ffb15c"), [[side * 2.6, 4], [side * 2.2 + 2.4, 16], [side * 1.8 + 1.6, 28], [side * 1.4 - 2, 41]]);
        for (let ring = 0; ring < 4; ring++) lit(mould, neon("#ffb15c", 0.7), [[-0.6 + ring * 0.4, 10 + ring * 7.4], [2.2 + ring * 0.2 - ring * 0.6, 9 + ring * 7.4], [4 - ring * 0.8, 10.4 + ring * 7.4]], 0.7, 3);
        for (const line of [[[-2, 43], [-9, 50], [-18, 48], [-24, 39]], [[-2, 43], [-9, 45], [-15, 40], [-18, 31]], [[-2, 43], [-5, 53], [-12, 58], [-20, 57]], [[-2, 43], [4, 52], [13, 52], [20, 44]], [[-2, 43], [5, 45], [11, 40], [14, 31]], [[-2, 43], [1, 54], [8, 60], [16, 59]]] as const) lit(mould, neon("#4fe3a4"), line);
        for (const side of [-1, 1]) lit(mould, neon("#ffb15c"), Array.from({ length: 9 }, (_, at): Flat => [-2 + side * 2.6 + Math.cos((at / 8) * whole) * 1.9, 40 + Math.sin((at / 8) * whole) * 1.9]), 0.8, 2);
        for (const row of [0, 1]) lit(mould, neon("#58c9e8", 0.74), Array.from({ length: 11 }, (_, at): Flat => [at * 4.4 - 22 + row * 2, 1 - row * 4.4 + (at % 2 ? 1.6 : -0.8)]), 1);
    });
export const neonFlamingo = (): Mould =>
    model("disco flamingo", (mould) => {
        const pink = neon("#ff6fb0");
        lit(mould, pink, [[-8, 29], [-12, 34], [-10, 41], [-4.6, 46], [-4, 52], [-8, 56.6], [-13, 55.6], [-16.6, 51.6]], 1.25);
        lit(mould, pink, [[-8, 29], [-6, 23], [2, 20], [11, 21.6], [18, 26], [10, 31.4], [1, 33.6], [-5, 32], [-8, 29]], 1.25);
        lit(mould, neon("#ff9ccb", 0.8), [[-2, 28], [5, 24.6], [13, 26]], 1);
        lit(mould, neon("#ff9ccb", 0.8), [[-0.6, 31], [5, 28.4], [11, 29]], 0.9);
        lit(mould, pink, [[3, 20], [3.4, 11], [2.6, 2], [-2.4, 0.6]], 1.05);
        lit(mould, pink, [[7, 20.6], [11, 12.6], [4.4, 10.6]], 1.05, 4);
        lit(mould, neon("#ffcf7a"), [[-14.4, 53.4], [-18.4, 51.4], [-18.6, 47.6]], 1.2, 4);
        mould.ball(neon("#fff3df"), -9.6, 0.6, 53.6, 0.9);
    });

export const rollerSkate = (): Mould =>
    model("disco skate", (mould) => {
        const boot: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        const wheel: Skin = { kind: "enamel", colour: "#ffffff", tint: 2 };
        sculpt(mould, boot, 1, [egg(-4.6, 0, 9.6, 6, 3.3, 3), egg(3.4, 0, 9.8, 4.6, 3.2, 3.2), bone([2.8, 0, 10], [4, 0, 20], 3.6, 3.9, 2)]);
        mould.box(gloss("#3a2f38"), -0.8, 0, 5.4, 18.4, 7, 1.7, 0.8);
        mould.lathe(wheel, 4, 0, 20.6, eased([[4.2, 0], [4.7, 0.8], [4.2, 1.8], [3, 1.6]], 0.6), 18);
        for (let lace = 0; lace < 4; lace++) mould.tube(clay("#f0e2c6"), [[-3 + lace * 1.1, -2.6, 12 + lace * 1.9], [-3.6 + lace * 1.1, 0, 12.8 + lace * 1.9], [-3 + lace * 1.1, 2.6, 12 + lace * 1.9]], 0.5, 5);
        for (const x of [-6.6, 5]) {
            mould.box(steel, x, 0, 3, 3, 3.4, 3, 0.6);
            for (const side of [-1, 1]) mould.within(placed(moved(x, side * 3.4, 2.7), spun(Math.PI / 2, 0)), () => { mould.lathe(wheel, 0, 0, -1.2, eased([[0, 0], [2.8, 0], [2.8, 2.4], [0, 2.4]], [0, 0.7, 0.7, 0]), 16); mould.lathe(steel, 0, 0, -1.4, eased([[0, 0], [1.1, 0], [1.1, 2.8], [0, 2.8]], [0, 0.3, 0.3, 0]), 10); });
        }
        mould.lathe(gloss("#c9473e"), -10.4, 0, 2.6, eased([[0, 0], [1.9, 0], [1.5, 3], [0, 3]], 0.5), 12);
    });

const coat = (variant: number): Mould =>
    model(`disco coat${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const lie = (x: number, y: number): number => 5.4 * Math.max(0, 1 - (x / 21) ** 2 - (y / 14) ** 2) ** 0.5 + 1.3 * lumps(x * 0.24 + kind * 3, y * 0.24, kind);
        mould.sheet({ ...own, kind: kind === 1 ? "cotton" : "felt" }, 17, 13, (across, down): Vec => {
            const [x, y] = [(across - 0.5) * (34 + 8 * down), (down - 0.5) * 25];
            const edge = Math.max(Math.abs(across - 0.5), Math.abs(down - 0.5)) > 0.49 ? 0 : 1;
            return [x + 1.4 * Math.sin(down * 7 + kind), y + 1.2 * Math.sin(across * 9 + kind), edge ? 1.6 + lie(x, y) : 0];
        });
        for (const [side, way] of [[-1, 0.4], [1, -0.3]] as const) mould.tube({ ...own, kind: kind === 1 ? "cotton" : "felt" }, flowing([[side * 14, -7, 5], [side * 20, -2 + way * 6, 5.4], [side * (21 - way * 6), 6, 4], [side * (17 - way * 14), 12, 2.6]], 4), (share) => 4 - share * 0.7, 10);
        if (kind % 2) for (let tuft = 0; tuft < 11; tuft++) mould.ball({ ...other, kind: "cotton" }, Math.sin(tuft * 0.57 - 2.85) * 9.4, -9.4 - Math.cos(tuft * 0.57 - 2.85) * 3.2, 7.6, 2.6, 2.6, 2.4);
        else for (const side of [-1, 1]) mould.slab(other, [[[side * 1, -11], [side * 8, -10], [side * 6, -2], [side * 1.4, 1]].map(([x, y]): Flat => [x, y])], 7.4, 1.2, 0.6);
        for (let button = 0; button < 3; button++) mould.ball(brass, 1.2, 1 + button * 4, 8 - button * 0.9, 1, 1, 0.6);
        mould.tube(other, [[-1, -9, 7.6], [-0.4, 2, 8], [0.4, 12, 3]], 0.6, 5);
    });

type Cone = readonly [x: number, z: number, reach: number];
const boxes: readonly { high: number; cones: readonly Cone[] }[] = [{ high: 58, cones: [[0, 27, 22]] }, { high: 34, cones: [[-14, 17, 11.6], [14, 17, 11.6]] }, { high: 46, cones: [[0, 19, 15.6]] }, { high: 25, cones: [] }];
const stretched = (mould: Mould, reach: number): void => {
    mould.lathe(gloss("#2a232c"), 0, 0, 0, eased([[reach * 0.8, 0.4], [reach * 0.9, 1.7], [reach, 0.4]], 0.6), 30);
    mould.lathe(clay("#8b6a5a"), 0, 0, 0, eased([[reach * 0.24, -2.4], [reach * 0.82, 0.7]], 0), 30);
    for (const share of [0.44, 0.62]) mould.tube(clay("#745647"), ringOf(reach * share, -1.4 + share * 1.6, 26), 0.35, 4);
    mould.ball(chrome, 0, 0, -1.4, reach * 0.3, reach * 0.3, reach * 0.17);
};
const speakerBox = (variant: number): Mould =>
    model(`disco box${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const { high, cones } = boxes[kind];
        mould.box(veneer, 0, 0, 0, 62, 34, high, 2.4);
        mould.box({ kind: "cloth", colour: "#33272f" }, 0, 16.4, 3, 55, 2, high - 6, 0.9);
        for (const [x, z, reach] of cones) facade(mould, x, 17.4, z, () => { mould.lathe(chrome, 0, 0, 0, eased([[reach * 0.86, 0], [reach * 1.12, 0], [reach * 1.1, 1.2], [reach * 0.94, 1.4]], 0.4), 32); if (reach < 12) mould.within(moved(0, 0, 0.8), () => stretched(mould, reach)); else mould.lathe(ink, 0, 0, 0.2, eased([[reach, 0.6], [0, 0.2]], 0), 26); });
        if (kind === 0) for (const side of [-1, 1]) facade(mould, side * 21, 17.6, 50, () => mould.lathe(ink, 0, 0, 0, eased([[0, 0.3], [4.6, 0], [4.8, 0.8]], 0.2), 18));
        else if (kind === 2) for (let slot = 0; slot < 5; slot++) mould.box(ink, 0, 17.5, 37 + slot * 1.7, 40, 1, 0.8, 0.3);
        else if (kind === 3) {
            mould.within(moved(0, 16, 12.6), () => mould.sheet(gloss("#4a3a46"), 13, 7, (across, down): Vec => { const [turn, out] = [across * whole, 1 - down]; return [Math.cos(turn) * (4 + 19 * out), 1.4 + out * 1.6, Math.sin(turn) * (2 + 6.8 * out)]; }));
            for (const side of [-1, 1]) facade(mould, side * 11, 18, 12.6, () => mould.lathe({ kind: "glow", colour: "#ffb45c", glow: 0.7 }, 0, 0, 0, eased([[0, 0.5], [2.6, 0]], 0), 14));
        }
        for (const side of [-1, 1]) for (const up of [0, high - 5]) mould.box(chrome, side * 29.4, 15.4, up, 5, 5, 5, 1.4);
    });
export const speakerCone = (reach: number): Mould => model(`disco cone${reach}`, (mould) => facade(mould, 0, 0, 0, () => stretched(mould, reach)));
export const towered = (toys: Diorama, x: number, y: number, size: number, kinds: readonly number[]): void => {
    let z = 0;
    for (const kind of kinds) {
        toys.put(speakerBox(kind), x, y, { size, z });
        z += boxes[kind].high * size * toys.squash;
    }
};
export const conesOf = (x: number, y: number, size: number, kinds: readonly number[]): Vec[] =>
    kinds.flatMap((kind, level) => {
        const low = kinds.slice(0, level).reduce((sum, each) => sum + boxes[each].high, 0);
        return boxes[kind].cones.map(([aside, up, reach]): Vec => [x + aside * size, y + (18.4 - 0.75 * (low + up)) * size * 0.8, reach]);
    });

const flares = (): Mould =>
    model("disco flares", (mould) => {
        for (const side of [-1, 1]) {
            mould.lathe(own, side * 3.1, 0.2, 0.7, eased([[0, 0], [4.9, 0], [4.4, 2.4], [2.9, 9], [0, 9]], [0, 0.5, 1.4, 1, 0]), 18);
            mould.box(other, side * 3.1, 2.4, 0, 5, 8, 2.2, 0.9);
        }
    });
const boots = (): Mould =>
    model("disco boots", (mould) => {
        for (const side of [-1, 1]) {
            mould.lathe(own, side * 3.1, 0.2, 1.4, eased([[0, 0], [3.2, 0], [2.9, 3], [3.4, 8.6], [0, 8.6]], [0, 0.6, 1, 0.5, 0]), 16);
            mould.ball(own, side * 3.1, 3.2, 2.6, 2.9, 3.8, 2.1);
            mould.box(other, side * 3.1, 2.2, 0, 5.6, 8.6, 2, 0.8);
        }
    });
const shirtFront = (): Mould =>
    model("disco collar", (mould) => {
        for (const side of [-1, 1]) mould.within(placed(moved(side * 1.4, 3.6, 25.4), spun(0.5, 0), spun(side * -0.3)), () => mould.slab(own, [[[0, 0], [side * 5.4, 1], [side * 4.6, 5.6], [side * 0.6, 3.4]].map(([x, y]): Flat => [x, y])], 0, 0.8, 0.3));
        mould.tube(brass, flowing([[-3, 3, 26], [-1.8, 5, 23], [0, 5.9, 21], [1.8, 5, 23], [3, 3, 26]], 3), 0.4, 5);
        mould.ball(brass, 0, 6.1, 20.4, 1.3, 0.7, 1.3);
    });
type Hands = NonNullable<Look["hands"]>;
const moves: readonly Hands[] = [
    [[[8, 1, 30], [13.4, 2, 39]], [[10, 0.4, 17.6], [6, 3, 13.4]]],
    [[[10, 0.4, 17.6], [6, 3, 13.4]], [[8.6, 1, 29], [14, 2, 37]]],
    [[[8, 2, 29], [7, 4, 39]], [[8, 2, 29], [9.6, 4, 38]]],
    [[[8.4, 4.4, 18], [1.4, 9.6, 21]], [[8.4, 4.4, 18], [1.6, 9.4, 16.6]]],
    [[[9, 1, 20], [15.4, 3, 22]], [[8.6, 4, 19], [3, 9.4, 22]]],
    [[[8.6, 4, 19], [3, 9.4, 22]], [[9, 1, 20], [15.4, 3, 22]]],
];
export interface Dancer {
    look: Look;
    turn: number;
    size: number;
    poses: readonly [number, number];
    shoes: string;
    collar?: string;
    skates?: boolean;
}
export const danced = (toys: Diorama, { look, turn, size, poses, shoes, collar, skates = false }: Dancer, beat: 0 | 1): void => {
    const lift = skates ? 6 * size * toys.squash : 1.6 * size * toys.squash;
    const lean = (beat ? 1 : -1) * 0.09;
    const isClad = look.wears === "dress";
    guest(toys, { build: 1, ...look, hands: moves[poses[beat]] }, lean * 14, 0, { size, turn: turn + lean, z: lift, cell: 1.8 });
    const stand = { size, turn: turn + lean, z: lift - 1.4 * size * toys.squash };
    toys.put(isClad ? boots() : flares(), lean * 14, 0, { ...stand, tint: isClad ? shoes : look.trousers, other: shoes });
    if (collar) toys.put(shirtFront(), lean * 14, 0, { ...stand, z: lift, tint: collar });
    if (skates) for (const side of [-1, 1]) toys.copy(rollerSkate(), placed(moved(lean * 14, 0, 0), spun(turn + lean), moved(side * 3.4 * size, 1.4 * size * toys.squash, 0), sized(size * 0.62, size * 0.62 * toys.squash, size * 0.62 * toys.squash), spun(Math.PI / 2)), "#d8c6b4", "#d9793a");
};

export const beadString = (): Mould =>
    model("disco beads", (mould) => {
        for (let bead = 0; bead < 16; bead++) mould.ball({ kind: "enamel", colour: of(["#d9793a", "#8a3c4c", "#e2b25c"], bead), glow: 0.1 }, 0, 0, bead * 5 + 3, bead % 3 ? 1.7 : 2.4, undefined, bead % 3 ? 2 : 2.4);
    });
export const glowCube = (): Mould =>
    model("disco cube", (mould) => {
        mould.box({ kind: "glow", colour: "#ffffff", tint: 1, glow: 0.2 }, 0, 0, 1.4, 25, 25, 21, 3);
        mould.box(chrome, 0, 0, 0, 26, 26, 2, 0.8);
        for (const x of [-12.4, -4.2, 4.2, 12.4]) mould.box(chrome, x, 12.5, 1, 1.3, 1.6, 21, 0.4);
        mould.box({ kind: "enamel", colour: "#3a2f42" }, 0, 0, 21.6, 28, 28, 2, 0.9);
    });
export const cocktail = (): Mould =>
    model("disco cocktail", (mould) => {
        const glass: Skin = { kind: "glass", colour: "#cfdde2" };
        mould.lathe(glass, 0, 0, 0, eased([[0, 0], [3, 0], [0.6, 1], [0.6, 5], [5, 11], [4.6, 11]], [0, 0.4, 0.6, 0.6, 0.3, 0]), 18);
        mould.lathe({ kind: "glass", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0.8, 5.6], [4.4, 10.2], [0, 10.3]], 0), 18);
        mould.ball(gloss("#c23b4c"), -1.6, 1.4, 11, 1.2);
        mould.tube(clay("#e6cf9a"), [[1, 0, 7], [4.6, -1, 16]], 0.35, 4);
        mould.lathe({ kind: "paper", colour: "#e88a6a" }, 4.6, -1, 13.4, eased([[4.4, 0], [2.2, 1.6], [0, 2.6]], 0.2), 10);
    });
export const rimBulb = (): Mould =>
    model("disco bulb", (mould) => {
        mould.lathe(brass, 0, 0, 0, eased([[0, 0], [3.4, 0], [2.8, 1.6], [0, 1.6]], [0, 0.4, 0.4, 0]), 10);
        mould.ball({ kind: "glow", colour: "#ffd08a", glow: 0.82 }, 0, 0, 2.8, 2.7, 2.7, 2.6);
    });
export const recordLabel = (step: number): Mould =>
    model(`disco label${step}`, (mould) => {
        mould.lathe(clay("#e2b25c"), 0, 0, 0, eased([[4.6, 0], [0, 0.5]], 0), 18);
        mould.lathe(clay("#a8414e"), 0, 0, 0.3, eased([[4.6, 0], [0, 0.5]], 0), 10, Math.PI);
        mould.ball(steel, 0, 0, 0.8, 0.9, 0.9, 0.7);
    });

export const cocktailBar = (toys: Diorama, x: number, y: number): void => {
    const { loose } = toys;
    loose.box(plank, x, y, 0, 138, 12, 132, 2.4);
    for (let row = 0; row < 3; row++) {
        const z = 40 + row * 29;
        loose.box({ kind: "glow", colour: of(["#ff9a5c", "#ff7f8a", "#c983d6"], row), glow: 0.5 }, x, y + 6.4, z, 124, 1.6, 25, 0.6);
        loose.box(plank, x, y + 13, z - 4, 134, 16, 4, 1.2);
        for (let bottle = 0; bottle < 9; bottle++) toys.put(flask(Math.floor(luck(row + 3, bottle * 1.7) * 5)), x - 56 + bottle * 14, y + 14, { size: 0.96 + 0.16 * luck(bottle, row), z, turn: bottle, tint: of(["#3f8f6a", "#b5503c", "#d99a3c", "#3f7f9a", "#8a4f8f", "#c9b48a", "#a83a52"], bottle * 3 + row) });
    }
    loose.box(copper, x, y + 2, 130, 142, 16, 5, 2);
    for (let light = 0; light < 7; light++) toys.copy(rimBulb(), moved(x - 58 + light * 19.4, y + 6, 134));
    loose.box({ kind: "felt", colour: "#5a2c46" }, x, y + 76, 0, 138, 24, 39, 4);
    for (let row = 0; row < 2; row++) for (let stud = 0; stud < 7; stud++) loose.ball(copper, x - 56 + stud * 18.6 + row * 9, y + 88.4, 13 + row * 13, 1.5, 0.9, 1.5);
    loose.box(copper, x, y + 76, 38, 142, 28, 2, 0.9);
    loose.box({ kind: "enamel", colour: "#4a2f3c" }, x, y + 76, 39, 140, 26, 4, 1.4);
    loose.tube(copper, [[x - 68, y + 96, 8], [x + 68, y + 96, 8]], 1.6, 7);
    for (const [aside, tint] of [[-26, "#ff8f5c"], [18, "#7fd0a8"], [56, "#ffcf6a"]] as const) toys.put(cocktail(), x + aside, y + 76, { size: 1.15, z: 43, tint, turn: aside });
    for (const [aside, down] of [[-42, 115], [2, 117], [48, 115]] as const) toys.put(stool(1), x + aside, y + down, { size: 1.06, tint: "#a0453c" });
    loose.lathe(chrome, x + 51, y + 56, 46, eased([[0, 0], [4.4, 0], [5, 9], [3, 13], [2.4, 16], [0, 16.4]], [0, 1, 1, 1, 0.8, 0]), 18);
    toys.light([x, y + 32, 92], 180, "#ff9a5c", 1.05);
    toys.light([x, y + 114, 60], 130, "#ff7f8a", 0.5);
};
export const skateRack = (toys: Diorama, x: number, y: number): void => {
    const { loose } = toys;
    for (const side of [-1, 1]) loose.box(plank, x + side * 104, y - 4, 0, 5, 18, 44, 1.6);
    loose.box(plank, x, y - 4, 14, 206, 18, 3.4, 1.2);
    loose.box(plank, x, y - 12, 36, 206, 3, 8, 1.2);
    for (let place = 0; place < 6; place++) {
        const at = x - 87 + place * 35;
        loose.ball(copper, at, y - 9.6, 40, 1.8);
        if (place === 3) continue;
        for (const step of [0, 1]) toys.put(rollerSkate(), at + step * 5, y - 7 + step * 7, { size: 1.38, z: 17.6, turn: 0.1 * Math.sin(place * 2.3 + step), tint: of(["#d9c7ab", "#8a3f58", "#3f7078", "#c98a4a", "#6a4f80"], place), other: of(["#d9793a", "#e2b25c", "#d9c7ab"], place) });
    }
    for (const [place, tint] of ["#5a3524", "#2f2733", "#8a5a3c"].entries()) for (const step of [0, 1]) loose.blob({ kind: "clay", colour: tint }, x - 60 + place * 52 + step * 11, y - 2, 3.4, 4.6, 8, 3.6, 0.08, place + step, 1.4, 12);
    toys.light([x, y + 22, 62], 170, "#ffb978", 0.8);
};
export const coatPile = (toys: Diorama, x: number, y: number): void => {
    toys.put(sofa(1), x, y, { size: 1.34, tint: "#4a2f2a", other: "#7a3350" });
    for (const [aside, down, z, turn, kind, tint, other, size] of [[-38, 2, 24, 0.5, 0, "#a87a34", "#4a2f3a", 1.12], [34, 2, 24, -0.4, 1, "#6d4a35", "#9a7350", 1.16], [-2, 4, 30, 0.05, 2, "#3f6b70", "#d2bd97", 1.14], [-50, -10, 40, 1.2, 3, "#6b3557", "#c9ab86", 1], [48, -12, 42, -1.1, 0, "#4f5a7a", "#33273a", 1.02], [16, -6, 46, 0.35, 1, "#8a5a44", "#b98f68", 1.02], [-20, -10, 50, -0.3, 2, "#8a4a3a", "#e0c79c", 0.98]] as const) toys.put(coat(kind), x + aside, y + down, { size, z, turn, tint, other });
    toys.put(cat(0, "sleep"), x + 2, y, { size: 1.24, z: 62, turn: 2.6 });
};

const covers = ["#b5503c", "#3f7078", "#c9a24a", "#74395a", "#d8c6a4", "#4a5a8a"];
export const recordCrate = (seed: number): Mould =>
    model(`disco crate${seed}`, (mould) => {
        for (const side of [-1, 1]) mould.box(plank, 0, side * 18.4, 0, 58, 3.6, 30, 1);
        for (const side of [-1, 1]) mould.box(plank, side * 28, 0, 0, 3, 35, 30, 1);
        for (let sleeve = 0; sleeve < 9; sleeve++) mould.within(placed(moved(-21 + sleeve * 5, 0, 3), spun(0.1 + 0.16 * luck(sleeve, seed), 1)), () => mould.box({ kind: "paper", colour: of(covers, sleeve * 5 + seed) }, 0, 0, 0, 2.6, 30, 36 + 4 * luck(sleeve, seed + 2), 0.6));
    });
export const recordSleeve = (tone: number): Mould =>
    model(`disco sleeve${tone}`, (mould) => {
        mould.lathe({ kind: "enamel", colour: "#241d28" }, 17, 0, 0, eased([[15, 0], [15, 1], [0, 1.2]], 0), 26);
        mould.lathe({ kind: "paper", colour: of(covers, tone) }, 17, 0, 1, eased([[5, 0], [0, 0.6]], 0), 16);
        mould.box({ kind: "paper", colour: of(covers, tone + 2) }, 0, 0, 0, 33, 33, 2.4, 0.6);
        mould.lathe({ kind: "paper", colour: of(covers, tone + 4) }, 0, 0, 2.2, eased([[10, 0], [9, 0.6], [0, 0.6]], 0), 20);
    });
export const platformShoe = (): Mould =>
    model("disco platform", (mould) => {
        mould.box(clay("#d8a24a"), 0, 0, 0, 9, 19, 4, 1.6);
        mould.ball(gloss("#8a3c5c"), 0, 3, 6, 4.4, 7, 3.6);
        mould.lathe(gloss("#8a3c5c"), 0, -5, 4, eased([[4.2, 0], [4, 5], [4.8, 10], [3.6, 9]], 0.6), 16);
    });
export const featherBoa = (): Mould =>
    model("disco boa", (mould) => {
        for (const [at, [x, y]] of flowing([[-70, -4, 4], [-42, 6, 4], [-10, -6, 4], [24, 4, 4], [52, -4, 4], [72, 9, 4]], 7).entries()) mould.ball({ kind: "cotton", colour: at % 3 ? "#c25a86" : "#d9789c" }, x, y + 2.4 * Math.sin(at * 2.2), 6 + Math.sin(at * 1.7), 6 + 1.4 * luck(at, 2), 6.6, 6);
    });

const tints = ["#ff86c4", "#6cd6d2", "#ffbe74", "#b9a0ff", "#ffe2bc"] as const;
const run = 960;
const motes = Array.from({ length: 24 }, (_, mote) => ({ x: (mote + 0.5 * luck(mote, 5)) * 40 - run / 2 + 14, y: ((mote * 2 + luck(mote, 7)) % 5) * 20 - 46, size: 0.4 + 0.44 * luck(mote, 13), tint: of(tints, mote * 3 + 1) }));
export const drawBallSpots = (context: CanvasRenderingContext2D, now: number): void => {
    const gone = (now / 32) % run;
    context.globalCompositeOperation = "lighter";
    for (const [x, y, turn, strips] of [[0, 70, 0, 3], [1856, 0, 1, 2], [1920, 1050, 2, 3], [64, 1080, 3, 2]] as const) for (let strip = 0; strip < strips; strip++) {
        context.save();
        context.translate(x, y);
        context.rotate((turn * Math.PI) / 2);
        drawStill(context, "disco motes", [(strip - 0.5) * run + gone, 0, run, 120], (still) => {
            for (const { x: atX, y: atY, size, tint } of motes) {
                still.save();
                still.transform(size, 0, size * 0.18, size * 0.72, atX, atY);
                const glow = still.createRadialGradient(0, 0, 0, 0, 0, 20);
                for (const [share, power] of [[0, 0.34], [0.6, 0.27], [0.84, 0.08], [1, 0]] as const) glow.addColorStop(share, alpha(tint, power));
                still.fillStyle = glow;
                still.fillRect(-20, -20, 40, 40);
                still.restore();
            }
        }, 0.5);
        context.restore();
    }
    context.globalCompositeOperation = "source-over";
};

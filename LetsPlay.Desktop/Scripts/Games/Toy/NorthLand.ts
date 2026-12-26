import type { Lump } from "./Clay.ts";
import { below, bone, both, clay, egg, eyes, gloss, limb, sculpt, sides } from "./Clay.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { bodied, facade, lit, luck, whole } from "./Props.ts";

const metal = (colour: string): Skin => ({ kind: "metal", colour });
const wood = (colour: string): Skin => ({ kind: "wood", colour });

const firs = [[250, 7, 54, 0.26, 16], [206, 6, 44, 0.32, 14], [288, 8, 50, 0.21, 19], [226, 6.4, 58, 0.15, 14], [186, 5.4, 38, 0.36, 12], [264, 7.4, 45, 0.3, 17]] as const;
export const wildFir = (variant: number): Mould =>
    model(`north fir ${variant % firs.length}`, (mould) => {
        const kind = variant % firs.length;
        const [high, thick, broad, bare, whorls] = firs[kind];
        const lean = (luck(kind, 1) - 0.5) * 16;
        const at = (share: number): Vec => [lean * share * share, lean * 0.4 * Math.sin(share * 3), high * share - 6];
        mould.tube({ kind: "wood", colour: "#7a6152", along: 2 }, Array.from({ length: 12 }, (_, step) => at(step / 11)), (share) => thick * (1 - share) ** 0.8 + 0.7 + thick * 0.7 * Math.max(0, 1 - share * 14) ** 2, 12);
        for (let stub = 0; stub < 7; stub++) {
            const [turn, share, long] = [stub * 2.4 + kind, bare * (0.42 + stub * 0.1), 7 + 9 * luck(kind, stub + 30)];
            const [x, y, z] = at(share);
            mould.tube(wood("#7a6152"), [[x, y, z], [x + Math.cos(turn) * long, y + Math.sin(turn) * long, z - 1 - long * 0.12]], (far) => 1.3 - far * 0.8, 5);
        }
        for (let whorl = 0; whorl < whorls; whorl++) {
            const share = whorl / (whorls - 1);
            const up = bare + (0.985 - bare) * share ** 0.94;
            const boughs = share > 0.82 ? 5 : share > 0.5 ? 7 : 8;
            const light = Math.round(158 + 82 * share);
            for (let bough = 0; bough < boughs; bough++) {
                const chance = luck(kind * 7 + whorl, bough);
                const long = (broad * (1 - share) ** 0.82 * (whorl ? 1 : 0.7) + 5) * (0.72 + 0.5 * chance);
                const droop = 0.52 - 0.36 * share + 0.2 * luck(bough, whorl + kind);
                mould.wear({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light})`, tint: 1 });
                mould.within(placed(moved(...at(up + (chance - 0.5) * 0.03)), spun((bough / boughs) * whole + whorl * 2.4 + chance)), () =>
                    mould.weave(8, 3, (column, row) => {
                        const [along, side] = [column / 7, row - 1];
                        const wide = long * 0.36 * Math.sin(Math.PI * (0.12 + along * 0.86)) ** 0.7 * (1 - 0.34 * ((along * 3.7) % 1));
                        mould.corner(along * long, side * wide, long * (0.2 * along ** 4 - droop * along ** 1.2) - Math.abs(side) * wide * 0.55, 1.2 * droop * along ** 0.2 - 0.8 * along ** 3, side * 0.55, 1);
                    }),
                );
            }
        }
        const [x, y, z] = at(1);
        mould.tube({ kind: "foliage", colour: "#f2f2f2", tint: 1 }, [[x, y, z - 8], [x, y, z + 7]], (far) => 2.4 - 1.9 * far, 7);
    });

const [saddle, flank, sock, pale] = ["#34343f", "#77747c", "#8d8a90", "#cfc8bf"].map(colourOf);
const furred = (x: number, y: number, z: number, back: number, belly: number, light = 0): Vec => {
    const up = z + 4 * lumps(x / 2.4, y / 2, z / 6) + 3 * lumps(x / 7, y / 5, z / 5 + 9);
    const coat = blend(blend(blend(sock, flank, smooth(belly - 3, belly + 3, up)), saddle, smooth(back - 4, back + 3, up)), pale, light);
    const streak = 1 + 0.3 * lumps(x / 1.4, y / 1.5, z / 4.6);
    return [coat[0] * streak, coat[1] * streak, coat[2] * streak];
};
const lock = (from: Vec, onward: Vec, reach = 1.9): Lump => bone(from, [from[0] + onward[0], from[1] + onward[1], from[2] + onward[2]], reach, 0.3, 0.9);

export const wolfBody = (): Mould =>
    model("north wolf body", (mould) => {
        sculpt(mould, clay("#77747c"), 0.9, [
            egg(9, 0, 29, 9.6, 7.2, 9.4), egg(-4, 0, 30.4, 13, 6.4, 7), egg(-16, 0, 31, 8.4, 6.7, 7.8), egg(3, 0, 36.4, 11, 4.4, 3.2),
            ...both((side) => {
                const step = side * 2.1;
                return [
                    bone([-17, side * 4, 29], [-13.6 - step, side * 4.8, 18.4], 6.2, 3.7), bone([-13.6 - step, side * 4.8, 18.4], [-20.6 - step, side * 4.8, 10.4], 3.1, 2), bone([-20.6 - step, side * 4.8, 10.4], [-19.2 - step, side * 4.8, 2.6], 1.9, 1.7, 1.5), egg(-17.6 - step, side * 4.8, 1.9, 3.6, 2.5, 1.9, 1.5),
                    bone([10, side * 4.2, 26], [10.6 + step, side * 4.4, 13], 4.3, 2.5), bone([10.6 + step, side * 4.4, 13], [11 + step, side * 4.4, 2.6], 2.2, 1.8, 1.5), egg(12.7 + step, side * 4.4, 1.9, 3.6, 2.5, 1.9, 1.5),
                    ...[0, 1, 2, 3, 4].map((place) => lock([-9 + place * 4.2, side * 2.8, 25.4 + (place % 2) * 0.6], [-3, 0, -5.6 - (place % 3)], 2.2)),
                    ...[0, 1, 2, 3].map((place) => lock([-21 + place * 0.9, side * 5, 32 - place * 3.6], [-4.8, side * 0.4, -4.6], 2)),
                    ...[0, 1, 2].map((place) => lock([-8 - place * 5, side * 5, 34 - (place % 2) * 3], [-6, side * 1.4, -3.4], 2.2)),
                ];
            }),
            ...[0, 1, 2, 3, 4, 5, 6].map((place) => lock([10 - place * 4, (place % 2) * 1.6 - 0.8, 38.4 - place * 0.3], [-6, 0, 1.6], 2)),
        ], [], (x, y, z) => furred(x, y, z, 33.6, 22));
    });
export const wolfTail = (): Mould =>
    model("north wolf tail", (mould) => sculpt(mould, clay("#77747c"), 0.9, [
        bone([2, 0, 1], [-5, 0, -3], 2.8, 3.4), bone([-5, 0, -3], [-10, 0, -11], 3.6, 4.3), bone([-10, 0, -11], [-11.6, 0, -20], 4.2, 2.6), bone([-11.6, 0, -20], [-10.6, 0, -27], 2.5, 0.5),
        ...[0, 1, 2, 3, 4].flatMap((place) => [lock([-7 - place * 1.1, place % 2, -6 - place * 4], [-5, 0, -6]), lock([-7 - place * 1.1, 0, -8 - place * 3.6], [3, 0, -7])]),
    ], [{ skin: clay("#25252e"), lumps: [below(-22)] }], (x, y, z) => furred(x, y, z, -4 + x * 0.8, -40)));
export const wolfPoses = 13;
export const wolfHead = (pose: number): Mould =>
    model(`north wolf head ${pose}`, (mould) => {
        const howl = pose / (wolfPoses - 1);
        const turn = -0.12 + 1.12 * howl;
        const [ahead, up] = [Math.cos(turn), Math.sin(turn)];
        const [baseX, baseZ] = [8.6, 32.4];
        const [headX, headZ] = [25 - 4.4 * howl, 45 + 9.4 * howl];
        const at = (along: number, side: number, high: number): Vec => [headX + along * ahead - high * up, side, headZ + along * up + high * ahead];
        const [neckX, neckZ] = [headX - baseX, headZ - baseZ];
        const long = Math.hypot(neckX, neckZ);
        const [wayX, wayZ] = [neckX / long, neckZ / long];
        const collar = (share: number, around: number, reach: number): Vec => [baseX + neckX * share - wayZ * Math.cos(around) * reach, Math.sin(around) * reach * 0.86, baseZ + neckZ * share + wayX * Math.cos(around) * reach];
        const open = smooth(0.35, 0.85, howl);
        const jaw = turn - 0.1 - 0.46 * open;
        const from = at(2, 0, -3.1);
        sculpt(mould, clay("#77747c"), 0.85, [
            bone([baseX, 0, baseZ], at(-2, 0, -1), 7.6, 5.2), egg(baseX + 5, 0, baseZ - 3, 5.8, 5.6, 7, 3, spun(0.35, 1)), egg(headX, 0, headZ, 6.2, 5.5, 5.5, 2.5), egg(...at(1.4, 0, -1.8), 5.4, 5.7, 4, 2), bone(at(4, 0, -0.3), at(13, 0, -1.1), 3.7, 2.3, 2.4),
            bone(from, [from[0] + Math.cos(jaw) * 9.4, 0, from[2] + Math.sin(jaw) * 9.4], 2.4, 1.4, 1.2),
            ...[0.1, 0.36, 0.62, 0.84].flatMap((share, ring) => Array.from({ length: 9 }, (_, place) => {
                const around = ((place + (ring % 2) * 0.5) / 9) * whole;
                const reach = 7 - ring * 0.7;
                const flare = 3.6 + 1.6 * luck(place, ring);
                return lock(collar(share, around, reach), [-wayX * 8 - wayZ * Math.cos(around) * flare, Math.sin(around) * flare, -wayZ * 8 + wayX * Math.cos(around) * flare - 2], 2.7);
            })),
            ...both((side) => [
                lock(at(-1.2, side * 4.6, -1), [-6 * ahead, side * 2.4, -6 * up - 2.4], 2.1), lock(at(0.6, side * 4.4, -3.4), [-5 * ahead, side * 2, -5 * up - 4.6], 1.9),
                bone(at(-2.2, side * 3, 3.6), at(-3.2 - 3.4 * howl, side * 4.1, 11 - 1.6 * howl), 2.6, 0.5, 1),
            ]),
        ], [], (x, y, z) => {
            const [along, high] = [(x - headX) * ahead + (z - headZ) * up, (z - headZ) * ahead - (x - headX) * up];
            const isFace = smooth(-5, 0.5, along);
            const throat = smooth(3, 8, (x - baseX) * wayZ - (z - baseZ) * wayX + 2 * lumps(x / 2, y, z / 4)) * (1 - isFace);
            return furred(x, y, z, isFace > 0.5 ? headZ + 1.6 + along * up * 0.4 : headZ - 8 + (x - baseX) * 0.3, 0, Math.max(isFace * smooth(0.4, -2.4, high + 2 * lumps(x / 2, y / 2, z / 2) - 0.06 * along), 0.75 * throat));
        });
        if (open > 0) mould.within(placed(moved(...at(5.4, 0, -2.6 - open * 1.4)), spun(-(turn + jaw) / 2, 1)), () => mould.ball(clay("#7a3440"), 0, 0, 0, 5.4, 1.6, 0.8 + open * 0.8));
        mould.ball(gloss("#22242e"), ...at(14.9, 0, -0.4), 1.6, 1.8, 1.4);
        for (const side of sides) {
            mould.within(placed(moved(...at(-1.7, side * 4.9, 6.8)), spun(-turn, 1), spun(side * 0.2, 0)), () => mould.ball(clay("#8c7078"), 0, 0, 0, 0.9, 0.7, 2.6));
            const [x, y, z] = at(4.1, side * 4.2, 1.6);
            if (howl > 0.5) mould.tube(gloss("#22242e"), [-1, 0, 1].map((share) => at(4 + share * 1.5, side * (4.4 - Math.abs(share) * 0.2), 1.3 - Math.abs(share) * 0.6)), 0.42, 5);
            else {
                mould.within(placed(moved(x, y, z), spun(-turn - 0.3, 1), spun(side * 0.5)), () => mould.ball(gloss("#22242e"), 0, 0, 0, 1.8, 0.7, 1.2));
                mould.within(placed(moved(x, y, z), spun(-turn - 0.3, 1), spun(side * 0.5)), () => mould.ball(lit("#ffc64a", 0.8), 0.2, side * 0.35, 0.1, 1.1, 0.6, 0.85));
            }
        }
    });

const [hide, shaded, stocking] = ["#6f4f3c", "#4d362c", "#a4917f"].map(colourOf);
const mooseTone = (x: number, y: number, z: number): Vec => {
    const up = z + 4 * lumps(x / 5, y / 4, z / 5);
    const coat = blend(blend(stocking, shaded, smooth(27, 34, up)), hide, smooth(40, 54, up));
    const streak = 1 + 0.16 * lumps(x / 1.8, y / 1.8, z / 5);
    return [coat[0] * streak, coat[1] * streak, coat[2] * streak];
};
export const moosePoses = 13;
export const moose = (pose: number): Mould =>
    model(`north moose ${pose}`, (mould) => {
        const raised = pose / (moosePoses - 1);
        const turn = -1.12 + 1.02 * raised;
        const [ahead, up] = [Math.cos(turn), Math.sin(turn)];
        const [headX, headZ] = [34 + 1.6 * Math.sin(raised * Math.PI) - 2 * raised, 40 + 27 * raised];
        const at = (along: number, side: number, high: number): Vec => [headX + along * ahead - high * up, side, headZ + along * up + high * ahead];
        const turned = spun(-turn, 1);
        sculpt(mould, clay("#6f4f3c"), 1.3, [
            egg(0, 0, 47, 21, 10.4, 12), egg(13, 0, 53, 11.4, 8.6, 11), egg(-17, 0, 48, 10, 9.6, 11), egg(14, 0, 45, 9, 9, 10),
            ...both((side) => [
                bone([13, side * 5.6, 42], [13.4 + side, side * 6, 27], 4.8, 3), bone([13.4 + side, side * 6, 27], [13.4 + side, side * 6, 21], 2.7, 2.5, 1.5),
                bone([-18, side * 5.4, 45], [-15 - side, side * 6.4, 31], 6.6, 3.7), bone([-15 - side, side * 6.4, 31], [-19.4 - side, side * 6.4, 21], 3.2, 2.5, 1.5),
            ]),
            ...[0, 1, 2, 3, 4, 5].map((place) => lock([18 - place * 3.6, (place % 2) * 2 - 1, 62 - place * 1.5], [-6, 0, 1.6], 2.4)),
            bone([-26.6, 0, 52], [-29.4, 0, 46], 2, 1.2, 2),
            bone([15, 0, 53], [headX - 2, 0, headZ], 9.6, 6.2, 7), egg(...at(1, 0, 0), 7, 5.4, 6, 3, turned), bone(at(4, 0, -0.4), at(15, 0, -1), 5, 4.2, 3), egg(...at(18, 0, -1.6), 6.6, 5, 5.2, 3, turned), egg(...at(21.6, 0, -3.6), 3.8, 4.3, 3.7, 2, turned),
            bone([headX + ahead * 3, 0, headZ + up * 3 - 5], [headX + ahead * 3 - 1.4, 0, headZ + up * 3 - 15], 2.9, 1.2, 2.5),
            ...both((side) => [bone(at(-3, side * 4, 4.4), at(-8, side * 11, 6), 2.4, 1, 1.5)]),
            ...[0, 1, 2, 3].map((place) => lock([20 + place * (headX - 22) * 0.24, 0, 60 + place * (headZ - 55) * 0.25], [-5, 0, 3], 2.4)),
        ], [{ skin: clay("#917a68"), lumps: [egg(...at(20.4, 0, -4), 7, 6, 4.2, 0, turned)] }], mooseTone);
        for (const side of sides) {
            const palm = (along: number, far: number, high: number): Vec => at(along, side * far, high);
            sculpt(mould, clay("#c9ab80"), 1.2, [
                ...limb([palm(-1, 3, 5), palm(-2, 9, 7.4), palm(-3, 14, 9)], 2, 2.2, 1.6), egg(...palm(-5, 21, 13), 9.4, 9, 2.4, 2, placed(spun(-turn, 1), spun(side * 0.5, 0))),
                ...([[7, 17, 13], [6, 23, 17], [2, 29, 21], [-4, 32, 23], [-10, 32, 23], [-15, 27, 20], [6.6, 11, 12]] as const).map(([along, far, high], tine) => bone(palm(-5 + (along + 5) * 0.4, 19 + (far - 19) * 0.4, 12 + (high - 12) * 0.4), palm(along, far, high + (tine === 6 ? 2 : 0)), 1.9, 0.8, 1.4)),
            ]);
            mould.ball(gloss("#2b2328"), ...at(22.4, side * 3, -0.4), 1, 0.8, 1.3);
        }
        mould.within(placed(moved(...at(2.6, 0, 1.4)), spun(-turn, 1)), () => eyes(mould, [0, 0, 0], [5.6, 5.2, 5], 1.12, 0.2, 1.4));
    });

const [cream, rust] = ["#cfbf98", "#a9553a"].map(colourOf);
export const floatPlane = (): Mould =>
    model("north float plane", (mould) => {
        bodied(mould, "enamel", [26, 34], (share) => [54 - share * 128, 0, 34 + 9 * share ** 2.2], (share) => { const slim = share < 0.12 ? 0.82 + share * 1.5 : 1 - 0.86 * smooth(0.36, 1, share); return [10.4 * slim, 12.4 * slim]; }, (share, turn) => blend(cream, rust, Math.max(smooth(0.05, -0.05, Math.abs(Math.sin(turn) + 0.18) - 0.2), smooth(0.86, 0.9, share), smooth(0.1, 0.08, share))));
        mould.within(placed(moved(54, 0, 34), spun(Math.PI / 2, 1)), () => {
            mould.lathe(gloss("#a9553a"), 0, 0, -9, eased([[0, 0], [9.4, 0], [11, 4], [11, 11], [8.2, 17], [0, 17]], [0, 1, 2.4, 3, 2.4, 0]), 28);
            mould.lathe(metal("#4a4c55"), 0, 0, 7, eased([[0, 0], [6, 0], [6, 1.6], [0, 1.6]], 0.5), 20);
            mould.lathe(gloss("#cfbf98"), 0, 0, 8, eased([[0, 0], [3.2, 0], [2.4, 5], [0, 7]], [0, 0.4, 2, 0]), 16);
            for (const blade of [0, 1, 2]) mould.within(placed(moved(0, 0, 11), spun(blade * (whole / 3) + 0.5), spun(0.5, 0)), () => { mould.ball(metal("#3b3d46"), 0, 12, 0, 2.4, 12, 0.8); mould.ball(gloss("#d9a441"), 0, 22, 0, 1.7, 2.6, 0.9); });
        });
        for (const side of sides) {
            for (const [x, z, wide, high] of [[31, 40, 11, 8], [19, 39.4, 9.6, 8.6], [7, 39, 8.6, 7.6]] as const) facade(mould, x, side * 9.6, z, () => {
                mould.slab(metal("#7d7566"), [rounded(wide + 2, high + 2, 2.6)], -1, 2.2, 0.6);
                mould.slab({ kind: "glow", colour: "#ffd08a", glow: 0.36 }, [rounded(wide, high, 2)], 0, 1.8, 0.6);
            }, side > 0 ? 0 : Math.PI);
            const hull = side * 23;
            bodied(mould, "enamel", [18, 30], (share) => [55 - share * 104, hull, 5 + 5.6 * Math.max(0, 1 - share * 4) ** 2], (share) => { const slim = Math.min(1, (share * 6 + 0.02) ** 0.6, ((1 - share) * 4 + 0.05) ** 0.7); return [6.4 * slim, 6 * slim]; }, (_, turn) => blend(cream, rust, smooth(0.1, -0.2, Math.sin(turn))));
            for (const x of [30, -8]) { mould.tube(metal("#8d8f97"), [[x, hull, 9], [x - 2, side * 8, 26]], 1.3, 7); mould.tube(metal("#8d8f97"), [[x, hull, 9], [x + (x > 0 ? -16 : 16), side * 8, 26]], 0.9, 6); }
            mould.tube(gloss("#cfbf98"), [[16, side * 9, 27], [18, side * 52, 53]], 1.7, 8);
            mould.within(placed(moved(-68, 0, 42.6), spun(side * 0.04, 0)), () => mould.slab(gloss("#cfbf98"), [[[9, 0], [8, side * 24], [4, side * 27], [-4, side * 27], [-7, side * 24], [-7, 0]]], -1, 2, 0.9));
            mould.ball(lit(side > 0 ? "#ff6a50" : "#8df0a0", 0.5), 18, side * 92, 55, 2.2);
        }
        for (const x of [30, -8]) mould.tube(metal("#8d8f97"), [[x, -23, 9], [x, 23, 9]], 1.2, 7);
        mould.within(moved(18, 0, 53), () => mould.slab(gloss("#cfbf98"), [Array.from({ length: 44 }, (_, step): Flat => { const turn = (step / 44) * whole; return [Math.sign(Math.cos(turn)) * Math.abs(Math.cos(turn)) ** 0.3 * 14, Math.sign(Math.sin(turn)) * Math.abs(Math.sin(turn)) ** 0.18 * 92]; })], -1.6, 3.6, 1.7));
        for (const y of [-58, 58]) mould.box(gloss("#a9553a"), 18, y, 51.6, 28.6, 10, 4.2, 1.4);
        facade(mould, -66, 1.4, 42, () => mould.slab(gloss("#a9553a"), [[[14, 1], [6, -8], [-6, -30], [-14, -33], [-18, -30], [-16, 1]]], 0, 2.8, 1.2));
        mould.tube(metal("#4a4c55"), [[2, 0, 55], [-3, 0, 66]], 0.5, 5);
    });
const rounded = (wide: number, high: number, round: number): Flat[] => Array.from({ length: 24 }, (_, step): Flat => {
    const [quarter, share] = [Math.floor(step / 6), (step % 6) / 5];
    const turn = (quarter + share) * (Math.PI / 2);
    return [(quarter === 0 || quarter === 3 ? 1 : -1) * (wide / 2 - round) + Math.cos(turn) * round, (quarter < 2 ? 1 : -1) * (high / 2 - round) + Math.sin(turn) * round];
});

export const loon = (): Mould =>
    model("north loon", (mould) => {
        sculpt(mould, clay("#33343f"), 0.7, [egg(-2, 0, 2.4, 13, 6, 5), egg(8, 0, 2.6, 6, 4.8, 4.6), ...limb([[10, 0, 4], [13, 0, 9], [12.6, 0, 14]], 3, 2.4, 2), egg(13.6, 0, 15.4, 3.6, 2.8, 2.9, 1.5), bone([15, 0, 15], [21.6, 0, 14.4], 1.3, 0.3, 0.8), bone([-12, 0, 3], [-18, 0, 4.6], 2.6, 0.6, 2)], [
            { skin: clay("#d5d8df"), lumps: [egg(9, 0, -0.6, 8, 6, 4, 0), egg(12, 0, 8.6, 4, 4, 0.9, 0)] },
        ], (x, y, z) => (z > 4 && x < 5 && Math.sin(x * 2.1) * Math.sin(y * 2.3 + 0.8) > 0.35 ? colourOf("#d5d8df") : colourOf("#33343f")));
        for (const side of sides) mould.ball(gloss("#b8392f"), 14.6, side * 2.5, 16, 0.6);
    });
export const fireTower = (): Mould =>
    model("north fire tower", (mould) => {
        const beam = wood("#8a6a50");
        const foot = (side: number, back: number, up: number): Vec => [side * (19 - 8 * up), back * (19 - 8 * up), up * 74 - 4];
        for (const side of sides) for (const back of sides) mould.tube(beam, [foot(side, back, 0), foot(side, back, 1)], 1.7, 7);
        for (const [low, high] of [[0.03, 0.36], [0.36, 0.68], [0.68, 0.98]]) for (const side of sides) {
            mould.tube(beam, [foot(side, 1, low), foot(-side, 1, high)], 0.8, 5);
            mould.tube(beam, [foot(1, side, low), foot(1, -side, high)], 0.8, 5);
            mould.tube(beam, [foot(-1, 1, high), foot(1, 1, high)], 1, 5);
            mould.tube(beam, [foot(side, -1, high), foot(side, 1, high)], 1, 5);
        }
        mould.box(wood("#7b5d47"), 0, 0, 69, 42, 42, 2.6, 0.8);
        for (const [x, y] of [[-20, 20], [-7, 20], [7, 20], [20, 20], [20, 7], [20, -7], [-20, 7], [-20, -7]]) mould.post(beam, x, y, 71, 0.8, 8, 0.3);
        for (const [from, to] of [[[-20, 20, 79], [20, 20, 79]], [[20, 20, 79], [20, -20, 79]], [[-20, 20, 79], [-20, -20, 79]]] as const) mould.tube(beam, [from, to], 0.9, 5);
        mould.box(wood("#9a765a"), 0, 0, 71, 27, 27, 19, 1.2);
        for (const x of [-6.6, 6.6]) mould.box({ kind: "glow", colour: x > 0 ? "#ffca78" : "#39496b", glow: x > 0 ? 0.8 : 0.1 }, x, 13.4, 78.6, 9.6, 1.2, 8, 0.5);
        mould.box({ kind: "glow", colour: "#ffca78", glow: 0.6 }, 13.4, 3, 78.6, 1.2, 12, 8, 0.5);
        mould.within(spun(Math.PI / 4), () => mould.lathe(wood("#6b4b40"), 0, 0, 89, eased([[0, 0], [26, 0], [25, 1.8], [2, 15], [0, 15.4]], [0, 0.5, 0.5, 1.2, 0]), 4));
        mould.tube(metal("#8d8f97"), [[0, 0, 102], [0, 0, 122]], 0.6, 5);
    });

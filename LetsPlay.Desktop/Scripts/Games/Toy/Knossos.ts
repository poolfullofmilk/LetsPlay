import { alpha } from "../Theme.ts";
import { both, clay, cut, egg, limb, sculpt, sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Ridge, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { ringOf, softly } from "./Outdoors.ts";
import { archway, facade, formed, luck, whole } from "./Props.ts";

const stone: Skin = { kind: "stone", colour: "#ffffff", tint: 1 };
const gilded: Skin = { kind: "metal", colour: "#e6ae46" };
const bronze: Skin = { kind: "metal", colour: "#b07a3c" };
const oxblood: Skin = { kind: "painted", colour: "#b5382c" };
const soot: Skin = { kind: "painted", colour: "#33292b" };
const lime: Skin = { kind: "stone", colour: "#ecdcbc" };

const horned = softly([[20, 0], [-20, 0], [-21, -12], [-20.5, -25], [-15.5, -38], [-12.5, -26], [-7.5, -15.5], [0, -11.5], [7.5, -15.5], [12.5, -26], [15.5, -38], [20.5, -25], [21, -12]], [2, 2, 8, 10, 2.6, 8, 6, 6, 6, 8, 2.6, 10, 8]);
export const bullHorns = (): Mould => model("knossos horns", (mould) => facade(mould, 0, 4.5, 0, () => mould.slab(stone, [horned], 0, 9, 1.4)));

const reachOn = (ridges: readonly Ridge[], up: number): number => {
    const at = Math.max(1, ridges.findIndex(([, z]) => z >= up));
    const [[from, low], [to, high]] = [ridges[at - 1], ridges[at]];
    return from + ((to - from) * (up - low)) / (high - low || 1);
};
export const pithos = (variant: number): Mould => model(`knossos pithos${variant % 3}`, (mould) => {
    const [skin, dark]: Skin[] = [{ kind: "clay", colour: "#ffffff", tint: 1 }, { kind: "clay", colour: "#c4b6a4", tint: 1 }];
    const [belly, high, foot, mouth] = ([[21, 64, 11, 14], [24, 51, 13, 16], [18.5, 72, 9.5, 12]] as const)[variant % 3];
    const ridges = eased([[0, 0], [foot, 0], [belly, high * 0.55], [belly * 0.84, high * 0.82], [mouth, high * 0.92], [mouth + 3, high], [mouth - 0.6, high + 0.4], [mouth - 2, high - 7], [0, high - 7]], [0, 1.6, 16, 9, 2, 1.4, 1, 1, 0], 4);
    mould.lathe(skin, 0, 0, 0, ridges, 38);
    const loop = (up: number, thick: number, wave: number) => mould.tube(dark, Array.from({ length: 49 }, (_, step): Vec => { const turn = (step / 48) * whole; const z = up + wave * Math.sin(turn * 12); return [Math.cos(turn) * (reachOn(ridges, z) + 0.3), Math.sin(turn) * (reachOn(ridges, z) + 0.3), z]; }), thick, 6);
    for (const [share, wave] of [[0.17, 0], [0.3, 1.5], [0.43, 0], [0.61, 1.5], [0.76, 0]] as const) loop(high * share, wave ? 1.3 : 1.8, wave);
    for (const [share, count] of [[0.84, 4], [0.24, 4]] as const) for (let grip = 0; grip < count; grip++) {
        const [turn, up] = [(grip / count) * whole + 0.7 + share, high * share];
        const out = reachOn(ridges, up);
        mould.within(spun(turn), () => mould.tube(skin, curve([reachOn(ridges, up + 5) - 0.6, 0, up + 5], [out + 9, 0, up + 1], [reachOn(ridges, up - 6) - 0.6, 0, up - 6], 7), 1.9, 7));
    }
    for (let knob = 0; knob < 12; knob++) { const turn = (knob / 12) * whole; mould.ball(dark, Math.cos(turn) * reachOn(ridges, high * 0.52), Math.sin(turn) * reachOn(ridges, high * 0.52), high * 0.52, 2.2, 2.2, 2.2); }
    if (variant % 3 === 1) {
        mould.lathe({ kind: "wood", colour: "#a5774a" }, 0, 0, high - 1, eased([[0, 0], [mouth + 1.6, 0], [mouth + 1.6, 3.4], [0, 4.6]], [0, 1, 1.4, 0]), 30);
        mould.ball({ kind: "wood", colour: "#8a5f3a" }, 0, 0, high + 5, 3.4, 3.4, 2.6);
    } else mould.lathe({ kind: "glass", colour: variant % 3 ? "#8a7a2c" : "#4a2f22" }, 0, 0, high - 6, [[0, 0, 0, 1], [mouth - 1.6, 0, 0, 1]], 26);
});

export const oliveTree = (variant: number): Mould => model(`knossos olive${variant % 2}`, (mould) => {
    mould.within(sized(variant % 2 ? -1 : 1, 1, 1), () => {
        sculpt(mould, { kind: "stone", colour: "#a89880" }, 2.1, [
            ...limb([[-10, 3, -3], [-6, 5, 10], [4, 3, 24], [13, -2, 38], [27, -3, 54]], 8, 3.6, 4),
            ...limb([[10, 2, -3], [7, -2, 12], [-3, 2, 26], [-11, 3, 42], [-28, 0, 58]], 7.6, 3.4, 4),
            ...limb([[0, 9, -3], [2, 8, 14], [0, 3, 30], [3, -5, 62]], 6.4, 3, 4),
            ...limb([[-21, 7, -3], [-9, 5, 7]], 2.6, 5, 4), ...limb([[22, 6, -3], [9, 5, 7]], 2.6, 5, 4), ...limb([[3, 18, -3], [1, 9, 6]], 2.4, 5, 4),
            cut(egg(1, 11, 19, 3.2, 6, 7, 2)),
        ]);
        const clumps = [[-30, 0, 66, 19], [-14, 9, 73, 19], [6, 11, 70, 20], [27, 4, 63, 19], [40, -4, 56, 13], [-44, 3, 58, 13], [18, -8, 80, 18], [-6, -9, 86, 19], [-26, -10, 78, 16], [33, -13, 70, 14], [2, 3, 92, 14]] as const;
        for (const [at, [x, y, z, reach]] of clumps.entries()) mould.blob({ kind: "foliage", colour: at % 3 === 1 ? "#e6ebda" : at % 3 ? "#d3dbc4" : "#f4f7ea", tint: 1 }, x, y, z, reach, reach * 0.9, reach * 0.74, 0.42, at * 3.1 + variant, 2.2, 22);
        for (let leaf = 0; leaf < 230; leaf++) {
            const [x, y, z, reach] = clumps[leaf % clumps.length];
            const [turn, up] = [luck(3, leaf) * whole, luck(5, leaf) * 1.7 - 0.5];
            mould.within(placed(moved(x + Math.cos(turn) * Math.cos(up) * reach, y + Math.sin(turn) * Math.cos(up) * reach * 0.9, z + Math.sin(up) * reach * 0.74), spun(turn), spun(-up * 0.6, 1)), () => mould.ball({ kind: "clay", colour: leaf % 9 === 4 ? "#7c6a8a" : ["#dfe6d0", "#b9c4a2", "#fbfdf2"][leaf % 3], tint: leaf % 9 === 4 ? 0 : 1 }, 1, 0, 0, leaf % 9 === 4 ? 1.7 : 3.4, 1.5, leaf % 9 === 4 ? 1.8 : 0.6));
        }
    });
});

const beamAt = (far: number) => 27 * Math.sqrt(Math.max(0, 1 - Math.max(0, (far - 0.44) / 0.56) ** 2.1));
const railAt = (far: number) => 27 + 34 * Math.max(0, far - 0.4) ** 1.8;
const keelAt = (far: number) => -5 + 34 * Math.max(0, (far - 0.68) / 0.32) ** 2;
const shipAt = (far: number) => far * 260 - 200;
export const blackShip = (): Mould => model("knossos ship", (mould) => {
    const [black, brown, red, cream] = ["#3d3231", "#54423a", "#b13c2e", "#e6d3ab"].map(colourOf);
    formed(mould, "wood", 25, 40, (across, far) => {
        const turn = (across - 0.5) * Math.PI;
        const bulge = Math.sign(turn) * Math.abs(Math.sin(turn)) ** 0.62;
        return [shipAt(far) + (far > 0.9 ? Math.cos(turn) * (far - 0.9) * 30 : 0), bulge * beamAt(far), keelAt(far) + (railAt(far) - keelAt(far)) * (1 - Math.cos(turn) ** 0.9)];
    }, (across, far) => {
        const up = 1 - Math.cos((across - 0.5) * Math.PI) ** 0.9;
        return up > 0.82 ? cream : far > 0.7 && up > 0.3 ? red : Math.floor(up * 9) % 2 ? brown : black;
    }, false);
    for (const side of sides) {
        mould.tube({ kind: "wood", colour: "#8a5b3a" }, Array.from({ length: 27 }, (_, step): Vec => { const far = (step / 26) * 0.99; return [shipAt(far), side * (beamAt(far) + 0.4), railAt(far) + 0.6]; }), 2.3, 7);
        mould.within(placed(moved(shipAt(0.86) - 2, side * (beamAt(0.86) - 0.2), railAt(0.86) - 13), spun(side * -0.72)), () => {
            mould.ball(clay("#fff1d8"), 0, 0, 0, 7, 2.6, 5);
            mould.ball(clay("#2b2328"), 1, side * 1.6, 0, 3.1, 2, 3.4);
        });
        for (const [at, far] of [0.34, 0.46, 0.58].entries()) mould.within(placed(moved(shipAt(far), side * (beamAt(far) + 2.6), railAt(far) - 5), spun(side > 0 ? -Math.PI / 2 : Math.PI / 2, 0)), () => {
            mould.lathe(at % 2 ? oxblood : bronze, 0, 0, 0, eased([[0, 0], [10, 0], [10, 1.6], [4, 3.4], [0, 3.6]], [0, 0.6, 1, 2, 0]), 26);
            mould.lathe(at % 2 ? gilded : soot, 0, 0, 2.4, eased([[0, 0], [3.4, 0], [2.6, 2.2], [0, 2.8]], [0, 0.4, 1, 0]), 16);
        });
    }
    for (let plank = 0; plank < 26; plank++) { const far = plank * 0.035 + 0.01; if (beamAt(far) > 5) mould.box({ kind: "wood", colour: plank % 3 ? "#a97b4e" : "#96693f" }, shipAt(far), 0, railAt(far) - 13, 8.4, beamAt(far) * 2 - 3, 3, 0.8); }
    for (const far of [0.42, 0.54, 0.66]) mould.box({ kind: "wood", colour: "#c79660" }, shipAt(far), 0, railAt(far) - 6, 8, beamAt(far) * 2 - 1, 3, 1);
    mould.tube({ kind: "wood", colour: "#4b3a34" }, [[52, 0, 30], [61, 0, 46], [66, 0, 62], [66, 0, 77], [60, 0, 87], [51, 0, 88]], (share) => 5 - 2.2 * share, 9);
    mould.ball(gilded, 49, 0, 87, 4.4);
    mould.tube({ kind: "wood", colour: "#b98a55" }, [[-170, -4, 44], [22, -5, 44]], 2.8, 8);
    mould.tube({ kind: "cloth", colour: "#eddcb6" }, Array.from({ length: 21 }, (_, step): Vec => [-118 + step * 6, -4 + 1.2 * Math.sin(step), 49]), (share) => 7.6 + Math.sin(share * 40) * 0.8, 12);
    for (let tie = 0; tie < 5; tie++) mould.within(placed(moved(-108 + tie * 25, -4, 49), spun(Math.PI / 2, 1)), () => mould.tube(oxblood, ringOf(8.2, 0, 16), 1.2, 5));
});

const fur = clay("#96603e");
const sleeperBody = (): Mould => model("knossos sleeper", (mould) => {
    sculpt(mould, fur, 1.6, [
        egg(-2, -3, 12, 17, 13, 10.6), egg(16, -1, 10.6, 13, 13, 10.4), egg(-13, -4, 13, 11, 13, 9.8),
        egg(-24, 6, 17, 11.8, 10.8, 11.2), egg(-25, 14.4, 11, 8, 7.4, 6.6),
        ...both((side) => limb([[-24 + side * 10, 5, 22], [-24 + side * 16, 6, 20.6], [-24 + side * 20, 8, 17]], 3.4, 2, 1.6)),
        ...limb([[-14, -11, 14], [-31, -9, 9], [-38, 5, 6]], 5.6, 4.6),
        ...limb([[-8, 8, 15], [-3, 18, 10], [-12, 24, 5]], 5, 4),
        ...limb([[17, 6, 11], [31, 15, 12], [15, 23, 5]], 7, 4.4), ...limb([[20, -5, 10], [38, 2, 8], [30, 17, 4]], 6.6, 4.4),
    ], [
        { skin: clay("#edcfa2"), lumps: [egg(-25, 18, 10.2, 7.8, 6.6, 5.8, 0)] },
        { skin: clay("#4a2f28"), lumps: [egg(10, 24, 4, 6.4, 6, 5.8, 0), egg(27, 20, 3, 6, 6, 5.6, 0)] },
        { skin: { kind: "cloth", colour: "#c0412f" }, lumps: [egg(16, -2, 9, 8.6, 15, 16, 0)], grown: 1.2 },
    ]);
    for (const side of sides) {
        mould.tube(clay("#f3e6c6"), curve([-24 + side * 6, 4, 25], [-24 + side * 17, 2, 27], [-24 + side * 17, 3, 38], 9), (share) => 3.4 - 2.7 * share, 9);
        mould.tube(clay("#3a2520"), curve([-24 + side * 3.4, 15.6, 17.4], [-24 + side * 5.6, 16.4, 15.8], [-24 + side * 8.2, 14, 17.6], 6), 0.9, 5);
        mould.ball(clay("#5a3626"), -25 + side * 3, 21.2, 11.4, 1.2, 0.9, 1);
    }
    for (let lock = 0; lock < 7; lock++) mould.blob(clay("#4f3024"), -24 + (lock - 3) * 1.9, 6 + (lock % 2) * 2.4, 27.4 - Math.abs(lock - 3) * 0.9, 2.8, 3.4, 3.4, 0.3, lock, 1.6, 10);
    mould.tube(gilded, ringOf(3.6, 0, 18).map(([x, y]): Vec => [-25 + x, 23 + y * 0.35, 8.2 + y]), 1.1, 6);
    mould.tube(fur, curve([27, -10, 9], [44, -20, 9], [44, -2, 4], 10), 1.9, 7);
    mould.blob(clay("#4a2f28"), 43, 2, 4, 3.8, 5, 3.4, 0.3, 4, 1.6, 12);
    mould.box(gilded, 9, 12.4, 9.4, 3.4, 2.4, 6, 1);
});
const strawBed = (): Mould => model("knossos straw", (mould) => {
    mould.blob({ kind: "sand", colour: "#cfa650" }, 0, 4, -3, 47, 33, 8, 0.2, 3, 1.6, 34);
    for (let straw = 0; straw < 130; straw++) {
        const [turn, out] = [luck(11, straw) * whole, 0.35 + 0.72 * luck(13, straw)];
        const [x, y, way] = [Math.cos(turn) * out * 45, 4 + Math.sin(turn) * out * 33, luck(17, straw) * whole];
        const z = 5.4 * Math.sqrt(Math.max(0, 1 - out * out)) + 0.6;
        mould.tube({ kind: "clay", colour: ["#ecc868", "#d9ae4c", "#f6dc8c", "#c4943c"][straw % 4] }, [[x, y, z], [x + Math.cos(way) * 10, y + Math.sin(way) * 7, z + 1.4 - 2.4 * out]], 0.75, 4);
    }
});
export const minotaur = (breath: number) => (toys: Diorama): void => {
    toys.put(strawBed(), 0, 0);
    toys.put(sleeperBody(), 0, 0, { z: 3.4 });
    toys.upright(1, 7, 3.4, () => toys.loose.ball(clay("#a97048"), 0, -2, 13.2, 13 + breath * 0.8, 9 + breath * 1.4, 9.6 + breath * 3));
};

export const doubleAxe = (): Mould => model("knossos axe", (mould) => {
    for (const [wide, z] of [[27, -2], [20, 4], [13, 10]] as const) mould.box(lime, 0, 0, z, wide, wide, 7, 1.6);
    mould.post({ kind: "wood", colour: "#8a5236" }, 0, 0, 16, 2.4, 52, 1.2);
    facade(mould, 0, 2, 56, () => {
        for (const side of sides) mould.slab(gilded, [softly([[0, -4.4], [side * 9, -5], [side * 21, -15], [side * 24, 0], [side * 21, 15], [side * 9, 5], [0, 4.4]], [0.4, 6, 1, 10, 1, 6, 0.4])], 0, 4, 1.6);
        mould.box(bronze, 0, 0, -0.6, 7, 14, 5.4, 1.4);
    });
    mould.ball(gilded, 0, 0, 70, 3.6);
});

const cretan = (mould: Mould, x: number, y: number, z: number, high: number, reach: number): void => {
    mould.lathe(lime, x, y, z, eased([[0, 0], [reach * 1.35, 0], [reach * 1.35, 3], [0, 3]], [0, 0.8, 1, 0]), 26);
    mould.lathe(oxblood, x, y, z + 2, eased([[0, 0], [reach * 0.84, 0], [reach * 1.12, high - 12], [0, high - 12]], [0, 0.4, 0.4, 0]), 26);
    mould.lathe({ ...oxblood, colour: "#e8c25a" }, x, y, z + high - 11, eased([[0, 0], [reach * 1.22, 0], [reach * 1.22, 2], [0, 2]], 0.6), 26);
    mould.lathe(soot, x, y, z + high - 9, eased([[0, 0], [reach * 1.1, 0], [reach * 1.8, 4], [reach * 1.5, 7.4], [0, 7.4]], [0, 1, 3, 2, 0]), 28);
};
const frieze = (mould: Mould, wide: number, y: number, z: number): void => {
    mould.box({ ...oxblood, colour: "#c4503a" }, 0, y - 4, z, wide, 8, 9, 1);
    for (let disc = 0, count = Math.round(wide / 11); disc < count; disc++) facade(mould, (disc - (count - 1) / 2) * 11, y, z + 4.5, () => {
        mould.lathe(lime, 0, 0, -0.4, eased([[0, 0], [3.9, 0], [3.9, 1.2], [0, 1.4]], [0, 0.4, 0.5, 0]), 18);
        mould.lathe({ ...oxblood, colour: "#3f6fa4" }, 0, 0, 0.8, eased([[0, 0], [1.9, 0], [1.9, 0.9], [0, 1]], 0.4), 12);
    });
};
export const palaceGate = (): Mould => model("knossos gate", (mould) => {
    mould.box(lime, 0, -14, -2, 82, 50, 7, 1.6);
    mould.box(lime, 0, -16, 4, 76, 42, 4, 1.4);
    mould.box({ kind: "stone", colour: "#e2bd82" }, 0, -28, 6, 72, 14, 62, 1.4);
    facade(mould, 0, -21, 7, () => {
        mould.slab(oxblood, [[[17, 0], [-17, 0], [-15, -48], [15, -48]]], -1, 3.4, 1);
        mould.slab({ kind: "glow", colour: "#d06a18", glow: 0.12 }, [[[12.6, 0], [-12.6, 0], [-11, -43], [11, -43]]], 0, 3.2, 0.6);
    });
    for (const side of sides) cretan(mould, side * 28, -2, 7, 58, 6.8);
    mould.box(soot, 0, -15, 64, 80, 40, 4, 1.2);
    frieze(mould, 80, 5.4, 68);
    mould.box({ kind: "stone", colour: "#d9b27a" }, 0, -16, 68, 78, 36, 9, 1.2);
    mould.box(lime, 0, -15, 77, 86, 46, 4.4, 1.4);
    mould.box({ kind: "clay", colour: "#c98a5c" }, 0, -16, 81, 76, 36, 1.4, 0.6);
    mould.within(placed(moved(0, 0, 80), sized(1.1)), () => facade(mould, 0, 4.5, 0, () => mould.slab(lime, [horned], 0, 9, 1.4)));
});

const leaping: readonly Flat[] = [[-15, 1], [-9, -5], [1, -7.4], [9, -4.4], [16, -0.6], [10, 1.6], [3, 3.6], [-6, 4.4], [-13, 3.4], [-19, 7], [-18, 1.6], [-20, -3]];
export const frescoWing = (variant: number): Mould => model(`knossos wing${variant % 2}`, (mould) => {
    const high = variant % 2 ? 74 : 56;
    mould.box({ kind: "stone", colour: "#e6c48c" }, 0, -22, -2, 104, 44, high, 1.6);
    mould.box(lime, 0, -22, high - 3, 110, 50, 5, 1.6);
    mould.box({ kind: "clay", colour: "#c48457" }, 0, -23, high + 1.2, 98, 38, 1.6, 0.6);
    mould.box(oxblood, 0, 0.6, 0, 104, 2.4, 7, 0.8);
    if (variant % 2) {
        mould.box(soot, 0, -4, 30, 92, 12, 34, 1);
        for (const x of [-42, -14, 14, 42]) cretan(mould, x, -1, 29, 36, 4.6);
        mould.box(lime, 0, 0, 25, 104, 8, 4.4, 1.2);
        for (const x of [-30, 0, 30]) facade(mould, x, 0.4, 8, () => mould.slab({ kind: "glow", colour: "#d8801e", glow: 0.14 }, [archway(9, 13)], 0, 1.4, 0.4));
    } else facade(mould, 0, 0.2, 31, () => {
        mould.box({ kind: "painted", colour: "#dcd6b8" }, 0, 0, 0, 96, 34, 1.6, 0.8);
        for (const y of [-15.4, 15.4]) for (let tile = 0; tile < 16; tile++) mould.box({ kind: "painted", colour: tile % 2 ? "#3f78a8" : "#c4553c" }, -45 + tile * 6, y, 1.2, 5.4, 2.6, 1, 0.4);
        for (const [x, y, turn, size, way] of [[-27, -2, -0.24, 0.92, 1], [4, 3, 0.1, 1.04, -1], [32, -3, -0.12, 0.86, 1]] as const) mould.within(placed(moved(x, y, 1), spun(turn), sized(size * way, size, 1)), () => {
            mould.slab({ kind: "painted", colour: "#3b77ac" }, [softly(leaping, 3)], 0, 2.4, 1);
            mould.slab({ kind: "painted", colour: "#f1d9a4" }, [softly([[-11, 1.6], [2, 0.4], [13, -0.8], [3, 3], [-6, 3.6]], 1.6)], 1.6, 1.4, 0.5);
            mould.ball(soot, 9.4, -2.4, 2.6, 0.9, 0.9, 0.6);
        });
        for (const [x, y] of [[-44, 8], [-12, 10], [18, -9], [44, 7]] as const) mould.ball({ kind: "painted", colour: "#d0704a" }, x, y, 1.6, 3, 1.5, 0.8);
    });
    for (const [x, size] of variant % 2 ? [[-34, 0.6], [4, 0.66], [38, 0.56]] : [[-28, 0.62], [22, 0.7]]) mould.within(placed(moved(x, 0, high + 1.4), sized(size)), () => facade(mould, 0, 4.5, 0, () => mould.slab(lime, [horned], 0, 9, 1.4)));
});

export const fireStand = (): Mould => model("knossos fire", (mould) => {
    mould.box(lime, 0, 0, -2, 20, 20, 7, 1.6);
    cretan(mould, 0, 0, 4, 27, 5);
    mould.lathe(bronze, 0, 0, 29, eased([[0, 0], [6, 0], [14, 7], [15, 11], [12.6, 11], [0, 6]], [0, 2, 4, 1.4, 1.4, 0]), 28);
    for (let coal = 0; coal < 10; coal++) { const [turn, far] = [coal * 2.4, Math.sqrt((coal + 0.4) / 10) * 10]; mould.blob(coal % 3 ? soot : { kind: "glow", colour: "#dc4a08", glow: 0.18 }, Math.cos(turn) * far, Math.sin(turn) * far, 38, 3.8, 3.4, 2.8, 0.4, coal, 2, 9); }
});

export const cypress = (variant: number): Mould => model(`knossos cypress${variant % 3}`, (mould) => {
    const kind = variant % 3;
    const [wide, high] = ([[11, 82], [9, 66], [12.4, 74]] as const)[kind];
    mould.post({ kind: "wood", colour: "#7a5a44" }, 0, 0, -2, 3, 14, 1);
    mould.blob({ kind: "foliage", colour: "#ffffff", tint: 1 }, 0, 0, high * 0.5 + 4, wide, wide, high * 0.5, 0.2, kind * 2.7, 1.6, 26);
    for (let tuft = 0; tuft < 44; tuft++) {
        const [turn, up] = [tuft * 2.4 + kind, (tuft + 0.5) / 44];
        const out = wide * Math.sin(Math.PI * (0.06 + 0.9 * up)) ** 0.7;
        mould.within(placed(moved(Math.cos(turn) * out * 0.9, Math.sin(turn) * out * 0.9, 8 + up * (high - 12)), spun(turn), spun(-1.1, 1)), () => mould.ball({ kind: "foliage", colour: tuft % 2 ? "#e2ead2" : "#c9d6b8", tint: 1 }, 0, 0, 0, 5.6, 3, 2.2));
    }
});

export const lizardPhases = 4;
export const lizard = (phase: number) => ({ loose }: Diorama): void => {
    const beat = (phase / lizardPhases) * whole;
    const bend = (share: number) => Math.sin(share * 5 + beat) * 2.6 * (0.3 + share);
    const skin = clay("#6f9f4e");
    loose.tube(skin, Array.from({ length: 13 }, (_, step): Vec => [12 - step * 3.1, bend(step / 12), 2.4]), (share) => (share < 0.5 ? 2.2 + 1.5 * Math.sin(share * 2 * Math.PI) : 2.2 * (1 - (share - 0.5) * 1.8)), 8);
    loose.ball(skin, 14.6, bend(0) * 0.6, 3, 4, 3, 2.3);
    for (const side of sides) {
        loose.ball(clay("#2b2328"), 16, bend(0) * 0.6 + side * 1.8, 4.4, 0.9);
        for (const [x, lead] of [[6, 0], [-5, 1]] as const) { const step = Math.sin(beat + (side > 0 ? 0 : Math.PI) + lead * Math.PI) * 2.6; loose.tube(skin, [[x, side * 2, 2], [x + step * 0.6, side * 5.4, 2.6], [x + step + 1.6, side * 8, 0.8]], 0.9, 5); }
    }
    loose.tube(clay("#d8d07a"), Array.from({ length: 9 }, (_, step): Vec => [11 - step * 2.4, bend(step / 12), 5.3 - step * 0.12]), 0.7, 5);
};

export const firePhases = 8;
export const bowlFire = (phase: number) => ({ loose }: Diorama): void => {
    const beat = (phase / firePhases) * whole;
    for (const [layer, [reach, high, colour, glow]] of ([[10, 34, "#e2420a", 0.2], [6.6, 24, "#ff8a12", 0.26], [3.6, 13, "#ffd25a", 0.3]] as const).entries()) {
        loose.wear({ kind: "glow", colour, glow });
        loose.weave(18, 14, (side, ring) => {
            const [turn, up] = [(side / 18) * whole, ring / 13];
            const tongue = 1 + 0.34 * up * Math.sin(turn * 3 + beat + layer * 2);
            const out = reach * Math.sin(Math.min(1, up * 1.02 + 0.16) ** 0.6 * Math.PI) ** 0.86 * (1 + 0.08 * Math.sin(turn * 2 - beat));
            loose.corner(Math.cos(turn) * out + Math.sin(beat - up * 3.2 + layer) * 5.4 * up ** 1.3, Math.sin(turn) * out * 0.7 + layer * 4.4, up * high * tongue + layer * 1.6, Math.cos(turn), Math.sin(turn), up - 0.3);
        }, true);
    }
};

export const emberCrack = (variant: number): Mould => model(`knossos crack${variant}`, (mould) => {
    const bend = Array.from({ length: 12 }, (_, step): Vec => [step * 2.3 - 12.65, (1.3 + 1.2 * luck(variant, 1)) * Math.sin(step * (0.55 + 0.13 * (variant % 4)) + variant * 1.7), 0]);
    mould.within(sized(1, 1, 0.42), () => {
        mould.tube({ kind: "glow", colour: "#ff6a12", glow: 0.26 }, bend, (share) => 0.3 + 2 * Math.sin(Math.PI * share) ** 0.6, 7);
        mould.tube({ kind: "glow", colour: "#ffcf3e", glow: 0.36 }, bend.map(([x, y]) => [x * 0.84, y, 1.5]), (share) => 0.2 + 1.05 * Math.sin(Math.PI * share) ** 0.6, 6);
    });
});
export const roofTile = (): Mould => model("knossos tile", (mould) => mould.within(sized(1, 1, 0.6), () => mould.tube({ kind: "clay", colour: "#ffffff", tint: 1 }, [[-25, 0, 0], [24, 0, 1.4]], (share) => 11 + 2.2 * share, 14)));
export const hotRod = ({ loose }: Diorama): void => {
    loose.tube({ kind: "glow", colour: "#e0140c", glow: 0.2 }, [[-24.4, 0, 6], [24.4, 0, 6]], 6.6, 14);
    loose.tube({ kind: "glow", colour: "#ff6a3a", glow: 0.26 }, [[-21, 0, 9.4], [21, 0, 9.4]], 4, 10);
    loose.tube({ kind: "glow", colour: "#ffe2b0", glow: 0.42 }, [[-19, -0.4, 12.2], [19, -0.4, 12.2]], 2, 8);
};
export const coolRod = ({ loose }: Diorama): void => {
    loose.tube({ kind: "glow", colour: "#2f6fd0", glow: 0.2 }, [[0, -26, 3.6], [0, 26, 3.6]], 4, 12);
    loose.tube({ kind: "glow", colour: "#8fbfff", glow: 0.28 }, [[0, -24.4, 5.8], [0, 24.4, 5.8]], 2.6, 10);
    loose.tube({ kind: "glow", colour: "#e6f1ff", glow: 0.42 }, [[-0.3, -23, 7.6], [-0.3, 23, 7.6]], 1.3, 8);
};
export const fireball = ({ loose }: Diorama): void => {
    for (const [reach, up, colour, glow, rough] of [[14.2, 0, "#d62408", 0.2, 0.5], [10.6, 5, "#f4660c", 0.24, 0.42], [6.4, 10, "#ffb52e", 0.28, 0.24]] as const) loose.blob({ kind: "glow", colour, glow }, 0.12 * up, 0.1 * up, up, reach, reach, reach * 0.7, rough, 3 + up, 1.9, 30);
};

export const layLabyrinth = (toys: Diorama, x: number, y: number): void => {
    const unit = 4.75;
    toys.loose.lathe({ kind: "stone", colour: "#bfa57f" }, x, y, -1, eased([[0, 0], [44, 0], [44, 3], [0, 3]], [0, 0.6, 1.6, 0]), 56);
    const print = toys.print(1.6, 2.4);
    print.save();
    print.translate(x - unit * 0.5, y - 1.5 + unit * 2.5);
    print.scale(unit, -unit);
    Object.assign(print, { lineWidth: 0.4, lineCap: "round", strokeStyle: alpha("#6b4636", 0.72) });
    const bend = (atX: number, atY: number, reach: number, from: number, to: number) => { if (reach <= 0) return; print.beginPath(); print.arc(atX, atY, reach, from * Math.PI, to * Math.PI); print.stroke(); };
    for (let ring = 0; ring < 8; ring++) {
        bend(0.5, 2, ring + 0.5, 0, 1);
        bend(2, 2, ring - 1, -0.5, 0);
        bend(-2, 2, ring - 2, 1, 1.5);
    }
    for (const [atX, reach, from] of [[2, 1, 1], [2, 2, 1], [-2, 1, 1.5]] as const) bend(atX, -2, reach, from, from + 0.5);
    print.beginPath();
    for (const [fromX, fromY, toX, toY] of [[0, -2, 0, 2], [-2, 0, 2, 0], ...[-1, 1].flatMap((aside) => [-1, 1].flatMap((up) => [[aside, up, aside, up * 2], [aside, up, aside * 2, up]]))]) { print.moveTo(fromX, fromY); print.lineTo(toX, toY); }
    print.stroke();
    print.restore();
};

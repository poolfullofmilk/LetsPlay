import type { Pillar } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { seeded } from "../Random.ts";
import { alpha } from "../Theme.ts";
import { laceAt } from "./Beach.ts";
import { sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { flatToy } from "./Front.ts";
import { blend, colourOf, froth, ladder, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { Field } from "./Outlines.ts";
import { brass, luck, skin, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";
import { rounded } from "./Trains.ts";

const timber = skin("wood", "#7d5637");
const ink = skin("enamel", "#2b2f36");
const lampLight: Skin = { kind: "glow", colour: "#ffd27a", glow: 0.55 };

export const wader = (variant: number): Mould =>
    model(`sail wader ${variant % 3}`, (mould) => {
        const [body, deep] = [skin("clay", "#f28aa0"), skin("clay", "#d8597a")];
        const isFeeding = variant % 3 === 1;
        mould.tube(deep, [[1, 1.4, 20], [1, 1.4, 0], [4, 1.4, -0.4]], 1, 6);
        mould.tube(deep, variant % 3 === 2 ? [[1, -1.4, 20], [6, -1.6, 12], [0, -1.6, 11]] : [[1, -1.4, 20], [-1, -1.4, 0], [2, -1.4, -0.4]], 1, 6);
        mould.blob(body, 0, 0, 25, 10.5, 6.6, 6.8, 0.06, variant, 1.3, 22);
        mould.ball(deep, -9, 0, 25.6, 5, 3.6, 3);
        const neck: Vec[] = isFeeding ? [[8, 0, 27], [15, 0, 25], [17, 0, 14], [14, 0, 5]] : [[8, 0, 27], [15, 0, 30], [11, 0, 39], [13, 0, 47], [18, 0, 48]];
        const [x, , z] = neck[neck.length - 1];
        mould.tube(body, neck, 2.2, 8);
        mould.ball(body, x, 0, z, 3.6, 3, 3);
        mould.tube(ink, [[x + 2, 0, z - 0.4], [x + (isFeeding ? 2 : 6), 0, z - 4]], (share) => 1.7 - share * 0.8, 6);
    });

export const mangrove = (variant: number): Mould =>
    model(`sail mangrove ${variant % 3}`, (mould) => {
        const bark = skin("wood", "#86664b");
        for (let root = 0; root < 9; root++) {
            const [turn, reach] = [(root / 9) * whole + 0.3 * luck(variant, root), 15 + 8 * luck(variant + 3, root)];
            mould.tube(bark, [[0, 0, 24], [Math.cos(turn) * reach * 0.6, Math.sin(turn) * reach * 0.6, 17], [Math.cos(turn) * reach, Math.sin(turn) * reach, -4]], (share) => 2.6 - share, 6);
        }
        mould.tube(bark, [[0, 0, 20], [3, 0, 36]], 3.6, 8);
        for (let leaf = 0; leaf < 6; leaf++) mould.blob({ kind: "foliage", colour: "#ffffff", tint: 1 }, 15 * Math.cos(leaf * 1.05 + variant), 12 * Math.sin(leaf * 1.05 + variant), 40 + 7 * luck(leaf, variant), 14, 12, 9, 0.4, leaf + variant * 7, 1.6, 18);
    });

export const hullHouse = (cover: string): Mould =>
    model(`sail hullHouse ${cover}`, (mould) => {
        const half = (along: number): number => 25 * Math.max(0, 1 - Math.abs(along) ** 2.6) ** 0.6;
        const on = (along: number, turn: number, out = 0): Vec => [along * 52, -Math.cos(turn) * (half(along) + out), 15 + Math.sin(turn) ** 0.8 * (28 * Math.sqrt(half(along) / 25) + out) + 5 * Math.abs(along) ** 3];
        const keel = (turn: number, out: number): Vec[] => Array.from({ length: 23 }, (_, step) => on(-1 + step * 0.0909, turn, out));
        mould.slab(skin("stone", "#a99c8a"), [Array.from({ length: 36 }, (_, step): Flat => [Math.cos((step / 36) * whole) * 48, Math.sin((step / 36) * whole) * 24])], -2, 18, 3);
        mould.sheet({ kind: "wood", colour: "#a5714a", along: 1 }, 45, 19, (across, down) => on(across * 2 - 1, down * Math.PI));
        for (const turn of [0.1, 0.45, 0.8, 1.15, 1.98, 2.34, 2.7, 3.04]) mould.tube(skin("wood", "#7a4f33"), keel(turn, 0.3), 0.9, 5);
        mould.tube(skin("wood", "#5d3d29"), keel(Math.PI / 2, 1), 2.8, 7);
        if (cover) for (let patch = 0; patch < 9; patch++) mould.blob(skin(cover === "#ffffff" ? "cotton" : "foliage", cover), ...on(-0.75 + patch * 0.19, 1.1 + 0.9 * luck(patch, 4)), 11, 9, 4.5, 0.3, patch, 1.5, 16);
        mould.box(skin("wood", "#5a3a27"), -12, 24, 0, 18, 7, 25, 3);
        mould.box(skin("wood", "#c1773d"), -12, 27.4, 0, 12, 2, 20, 2);
        for (const x of [9, 26]) {
            mould.box(timber, x, 23.6 - x * 0.06, 6, 12, 5, 11, 2);
            mould.box(lampLight, x, 25.6 - x * 0.06, 7.6, 8.4, 2.6, 7.6, 1.4);
        }
        mould.tube(skin("metal", "#6c7178"), [[24, -6, 30], [24, -6, 58]], 3, 9);
        mould.lathe(skin("metal", "#565b63"), 24, -6, 57, eased([[0, 0], [5.4, 0], [0, 6]], 0.6), 14);
        mould.post(timber, -34, 32, 0, 1.6, 34, 0.8);
        mould.tube(timber, [[-34, 32, 32], [-19, 32, 32]], 1.2, 6);
        mould.box(skin("painted", "#3f7f9a"), -26, 32, 16, 13, 2, 13, 2);
        mould.box(skin("enamel", "#f4c95a"), -27, 33.4, 18.4, 6.4, 1.4, 7, 1.4);
        mould.lathe(lampLight, 2, 28, 21, eased([[0, 0], [2.6, 0], [3, 5], [0, 7]], 0.5), 10);
    });

export const limeTown = (): Mould =>
    model("sail limeTown", (mould) => {
        const [lime, roof, blue] = [skin("clay", "#eee3cf"), skin("sand", "#d6bf98"), skin("enamel", "#3f7590")];
        const homes = [[8, -26, 26, 20, 36], [34, -20, 24, 20, 19], [-18, -8, 26, 24, 31], [11, 0, 30, 24, 22], [-15, 20, 24, 20, 20], [33, 2, 14, 12, 11]] as const;
        for (const [home, [x, y, wide, deep, high]] of homes.entries()) {
            mould.box(lime, x, y, -6, wide, deep, high + 6, 2);
            mould.box(roof, x, y, high - 1.4, wide - 5, deep - 5, 2, 0.8);
            for (const side of home === 5 ? [0] : [-0.26, 0.24]) mould.box(blue, x + side * wide, y + deep / 2, side < 0 ? high * 0.52 : 0, 5, 1.6, side < 0 ? 6.4 : high * 0.44, 1.2);
        }
        mould.lathe(skin("enamel", "#3d9aa2"), 11, -1, 22, eased([[0, 0], [11.6, 0], [11.6, 3], [10, 9], [5, 14], [0, 16]], [0, 0.4, 1, 3, 3, 1]), 26);
        mould.ball(brass, 11, -1, 40, 1.8);
        mould.lathe(lime, -23, 46, -4, eased([[0, 0], [6.6, 0], [5.4, 46], [7.6, 48], [7.6, 52], [4.6, 53], [4.6, 60], [0, 68]], [0, 0.6, 0.6, 0.6, 0.6, 0.6, 1, 0]), 18);
        for (const z of [16, 32]) mould.box(blue, -23, 51.8, z, 2.6, 2, 6, 0.8);
        for (let stripe = 0; stripe < 4; stripe++) mould.sheet(skin("cloth", stripe % 2 ? "#f1e6d0" : "#d9694f"), 3, 4, (across, down) => [-6 + (stripe + across) * 5, 30 + down * 10, 13 - down * 5]);
    });

const star: readonly Flat[] = [[30, -36], [37, -48], [58, -50], [53, -30], [41, -25], [41, 19], [53, 24], [58, 44], [37, 42], [30, 30]];
const walls: Flat[] = [...star, ...star.map(([x, y]): Flat => [-x, y]).toReversed()];
const yard: Flat[] = [[27, -22], [27, 17], [-27, 17], [-27, -22]];
export const seaFort = (wall: string, floor: string, roof: string, tops: "snow" | "creepers" | "dome" | "cone"): Mould =>
    model(`sail seaFort ${wall} ${roof} ${tops}`, (mould) => {
        const stone = skin("stone", wall);
        mould.slab(stone, [walls, yard], -5, 27, 2.4);
        mould.slab(skin("sand", floor), [yard], -1, 4, 0.6);
        for (const [place, from] of walls.entries()) {
            const to = walls[(place + 1) % walls.length];
            const [long, turn] = [Math.hypot(to[0] - from[0], to[1] - from[1]), Math.atan2(to[1] - from[1], to[0] - from[0])];
            const count = Math.round(long / 10);
            for (let tooth = 0; tooth < count; tooth++) {
                const share = (tooth + 0.5) / count;
                mould.within(placed(moved(from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, 21), spun(turn), moved(0, 2.6, 0)), () => {
                    mould.box(stone, 0, 0, 0, 6, 4.6, 6.4 + luck(place, tooth), 1.2);
                    if (tops === "snow") mould.box(skin("cotton", "#f2f7fb"), 0, 0, 5.8, 6.6, 5, 2.6, 1.2);
                });
            }
        }
        mould.box(stone, 0, 31, -5, 22, 6, 32, 3);
        mould.box(skin("wood", "#6e472c"), 0, 34, -5, 13, 2.4, 22, 3);
        for (const side of sides) mould.ball(lampLight, side * 9, 35, 14, 2.2);
        mould.lathe(stone, -12, -8, 0, eased([[0, 0], [14, 0], [12.4, 35], [15, 38], [15, 46], [0, 46]], [0, 1, 1, 1, 1.4, 0]), 26);
        const cap = skin(tops === "creepers" ? "foliage" : tops === "snow" ? "cotton" : "painted", roof);
        if (tops === "dome") mould.ball(cap, -12, -8, 46, 13, 13, 13);
        else if (tops === "creepers") for (const [aside, down] of [[-6, 3], [5, -4], [3, 6]]) mould.blob(cap, -12 + aside, -8 + down, 45, 9, 8, 5, 0.4, aside, 1.6, 16);
        else mould.lathe(cap, -12, -8, 45, eased([[16.4, 0], [16.4, 1.6], [0, 21]], [0.4, 0.8, 1]), 26);
        if (tops === "creepers") for (let vine = 0; vine < 12; vine++) mould.blob(cap, -52 + vine * 9.4, 34 + 6 * Math.sin(vine * 2.1), 12 - 9 * luck(vine, 3), 7, 4, 8, 0.4, vine, 1.6, 14);
        for (const side of [-0.7, 0.5]) mould.box(ink, -12 + side * 12, 4, 20 + side * 6, 4, 2.4, 7, 1);
    });

export const hullLine: Flat[] = [[64, 0], [36, -18], [0, -23], [-34, -22], [-49, -14], [-49, 14], [-34, 22], [0, 23], [36, 18]];
const cream = "#f0e6d0";
const pole = skin("wood", "#8f6138");
const billowed = (mould: Mould, colour: string, mast: number, half: number, deep: number, torn = 0, battened = false): void => {
    const at = (share: number, out: number, up: number): Vec => [mast + 1 + deep * out ** 0.8 * (1 - 0.4 * share * share), share * half * (1 - 0.07 * out), 36 + up + 8 * Math.sin(out * 2.5) - 8 * out * out];
    mould.tube(pole, [[mast, -half - 4, 35], [mast, half + 4, 35]], 1.9, 7);
    for (let strip = 0; strip < 7; strip++) {
        if (torn && strip === 5) continue;
        const long = torn && strip % 3 === 1 ? 0.5 : 1;
        mould.sheet(skin("cloth", Math.abs(strip - 3) < 2 ? colour : cream), 5, 8, (across, down) => at(((strip + across) / 7) * 2 - 1, down * long, 1.6 * Math.sin(across * Math.PI)), -1);
    }
    if (battened) for (const out of [0.36, 0.7]) mould.tube(pole, Array.from({ length: 9 }, (_, step) => at(step / 4 - 1, out, 2)), 1.1, 5);
    mould.ball(timber, mast, 0, 42, 3.2);
};
const slung = (mould: Mould, colour: string, [fromX, fromY]: Flat, [toX, toY]: Flat, bulge: number, torn = 0): void => {
    mould.tube(pole, [[fromX, fromY, 24], [toX, toY, 24]], 1.7, 7);
    for (let strip = 0; strip < 5; strip++) {
        if (torn && strip === 3) continue;
        mould.sheet(skin("cloth", strip % 4 ? colour : cream), 5, 7, (across, down) => {
            const share = (strip + across) / 5;
            return [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share + bulge * Math.sin(share * Math.PI) ** 0.7 * down * (torn && strip === 1 ? 0.5 : 1), 25 + 9 * Math.sin(down * 2.4)];
        }, Math.sign((toX - fromX) * bulge));
    }
};
export const warship = (mould: Mould, kind: number, colour: string, harm: number, isBrown: boolean): void => {
    const edge = rounded(hullLine, 12);
    const [torn, isWhole] = [harm, harm < 2];
    mould.slab(skin(isBrown ? "painted" : "wood", isBrown ? "#2f4a55" : ["#80502f", "#6b4630", "#8b5a33", "#75503a", "#5f3f33"][kind % 5]), [edge, edge.map(([x, y]): Flat => [x * 0.86 - 1, y * 0.78])], -8, 24, 4);
    mould.slab({ kind: "wood", colour: isBrown ? "#e3cda6" : "#c79a63", along: 1 }, [edge.map(([x, y]): Flat => [x * 0.93, y * 0.9])], -6, 14, 1);
    mould.tube(skin("enamel", colour), [...edge, edge[0]].map(([x, y]): Vec => [x * 0.985, y * 0.97, 16]), 1.9, 6);
    mould.tube(timber, [[50, 0, 14], [79, 0, 20]], (share) => 2.8 - share, 7);
    mould.box({ kind: "wood", colour: "#a8743f", along: 1 }, -37, 0, 7, 21, 27, 8, 2.4);
    for (const side of sides) mould.ball(lampLight, -47, side * 9, 17, 2.4);
    if (kind % 5 === 1) {
        slung(mould, colour, [73, 0], [22, 2], 15);
        if (isWhole) slung(mould, colour, [-18, -2], [-68, 5], 21, torn);
    } else if (kind % 5 === 3) {
        for (const [x, half, deep] of [[27, 32, 16], [-41, 27, 14]]) if (isWhole || x > 0) mould.within(placed(moved(x, 0, 0), spun(0.42), moved(-x, 0, 0)), () => billowed(mould, colour, x, half, deep, x > 0 ? torn : 0));
    } else {
        const [fore, aft] = [[[21, 31, 17], [-42, 25, 14]], [], [[20, 31, 13], [-42, 25, 14]], [], [[23, 28, 20], [-45, 30, 20]]][kind % 5];
        if (kind % 5 === 2) billowed(mould, colour, 40, 21, 12);
        billowed(mould, colour, fore[0], fore[1], fore[2], torn, kind % 5 === 4);
        if (isWhole) billowed(mould, colour, aft[0], aft[1], aft[2], 0, kind % 5 === 4);
    }
    for (const [holeX, holeY, holeZ] of [[31, -9, 43], [-20, 12, 9]].slice(0, harm)) {
        mould.blob(ink, holeX, holeY, holeZ, 10.5, 8.4, 2, 0.6, holeX, 1.6, 18);
        for (let splinter = 0; splinter < 9; splinter++) mould.within(placed(moved(holeX, holeY, holeZ + 1), spun(splinter * 0.7)), () => mould.box(skin("wood", "#e0b981"), 9, 0, 0, 4 + 6 * luck(holeX, splinter), 2.4, 1.8, 0.7));
    }
    if (isWhole) return;
    mould.lathe(skin("wood", "#e0b981"), -37, -2, 14, eased([[0, 0], [3.4, 0], [3, 12], [0, 14]], 0.4), 8);
    mould.tube(pole, [[-34, -3, 24], [-14, 22, 20], [2, 44, 8]], 2.6, 7);
    mould.sheet(skin("cloth", colour), 7, 5, (across, down) => [-18 + across * 17 + down * 15 * (1 - across * 0.4), 14 + across * 26 - down * 4 * Math.sin(across * 9), 23 - across * 8], -1);
};

export const hammock = (): Mould =>
    model("sail hammock", (mould) => {
        for (let stripe = 0; stripe < 7; stripe++) mould.sheet(skin("cloth", stripe % 2 ? "#f3ead2" : "#d8574a"), 6, 7, (across, down) => {
            const share = (stripe + across) / 7;
            return [(share - 0.5) * 50, (down - 0.5) * 19, 24 - 13 * Math.sin(share * Math.PI) - 5 * Math.sin(down * Math.PI)];
        });
        for (const side of sides) mould.tube(timber, [[side * 25, 0, 23], [side * 32, 0, 29]], 0.9, 5);
    });
export const landingStage = (long: number, wide = 28): Mould =>
    model(`sail landingStage ${long} ${wide}`, (mould) => {
        for (let board = 0; board * 8.6 < long; board++) mould.box(skin("wood", ["#a97c50", "#94693f", "#b88b5c"][board % 3]), -board * 8.6, luck(board, 2) - 0.5, 9, 7.8, wide, 3, 1);
        const bays = Math.max(1, Math.round(long / 110));
        for (let bay = 0; bay <= bays; bay++) for (const side of sides) mould.post(timber, -(0.24 / bays + (bay / bays) * (0.94 - 0.24 / bays)) * long, side * (wide / 2), -10, 2.8, 28, 1);
    });

export const floe = (variant: number): Mould =>
    model(`sail floe ${variant % 5}`, (mould) => {
        const count = 5 + (variant % 3);
        const edge = Array.from({ length: count }, (_, corner): Flat => { const [turn, reach] = [((corner + 0.5 * luck(variant, corner)) / count) * whole, 15 + 9 * luck(corner, variant + 4)]; return [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.8]; });
        mould.slab(skin("enamel", "#7fc0d8"), [rounded(edge.map(([x, y]): Flat => [x * 1.13, y * 1.13]), 4)], -5, 4.4, 1.4);
        mould.slab(skin("cotton", "#dde9f1"), [rounded(edge, 4)], -2, 5, 1.8);
        if (variant % 2) mould.blob(skin("cotton", "#e6eff5"), 3, -2, 3, 8, 5, 3, 0.2, variant, 1.6, 14);
    });

export const armPoses = 8;
export const tentacle = (side: number, pose: number): Wanted => flatToy(`sail tentacle ${side} ${pose}`, [190, 200, 44], (mould) => {
    const [up, curl] = pose < 4 ? [0.22 + pose * 0.22, 0] : [1, 7 * Math.sin((pose - 4) * (Math.PI / 2))];
    const reach = (share: number): number => 24 - 18.5 * share;
    const at = (share: number): Vec => [side * (Math.sin(share * 3.3) * 42 + share * curl), 14 - (share - 1 + up) * 132, 24 + 9 * Math.sin(share * 4)];
    const from = 1 - up;
    const way = Array.from({ length: 25 }, (_, step) => at(from + (up * step) / 24));
    mould.tube(skin("clay", "#8a4fa8"), way, (share) => reach(from + up * share), 18);
    for (let cup = 1; cup < 9; cup++) {
        const share = cup / 9.4;
        if (share < from + 0.06) continue;
        const [[x, y, z], wide] = [at(share), reach(share)];
        for (const [aside, tone, size] of [[0, "#efbdd6", 0.34], [2, "#c98bb0", 0.17]] as const) mould.ball(skin("clay", tone), x + side * wide * 0.52, y, z + wide * 0.76 + aside, wide * size, wide * size, wide * 0.16);
    }
    for (const [out, wide] of [[1, 3.4], [1.42, 2]]) froth(mould, Array.from({ length: 40 }, (_, step): Flat => [way[0][0] + Math.cos(step * 0.1571) * (16 + reach(from)) * out, 18 + Math.sin(step * 0.1571) * 17 * out]), 40, 1, (share) => wide * (0.5 + 0.5 * Math.sin(share * 25) ** 2), true);
    for (let crumb = 0; crumb < 26; crumb++) { const [turn, out, size] = [crumb * 2.4, (18 + reach(from)) * (0.9 + 0.5 * luck(crumb, 3)), 1.6 + 3 * luck(crumb, 5) ** 2]; mould.blob(skin("cotton", "#eef6f8"), way[0][0] + Math.cos(turn) * out, 18 + Math.sin(turn) * out * 1.02, 40, size * 1.2, size, size * 0.6, 0.2, crumb, 1.4, 9); }
});

export const swimPhases = 4;
const shade = skin("felt", "#0f3344");
export const shoal = (phase: number): Wanted => flatToy(`sail shoal ${phase}`, [190, 110], (mould) => {
    for (let fish = 0; fish < 13; fish++) mould.within(placed(moved((luck(fish, 1) - 0.5) * 220, (luck(fish, 6) - 0.5) * 120), spun(0.3 * Math.sin(fish + (phase * whole) / swimPhases))), () => {
        mould.ball(shade, 0, 0, 0, 9, 3.2, 2);
        mould.slab(shade, [[[-7, 0], [-14, -4.4], [-12, 0], [-14, 4.4]]], -1, 2, 0.6);
    });
});
export const deepWhale = (phase: number): Wanted => flatToy(`sail deepWhale ${phase}`, [290, 130], (mould) => {
    const beat = 9 * Math.sin((phase * whole) / swimPhases);
    mould.tube(shade, [[104, 0, 0], [92, 0, 0], [50, 0, 0], [0, 0, 0], [-50, beat * 0.2, 0], [-92, beat * 0.7, 0], [-112, beat, 0]], (share) => 5 + 25 * Math.sin(Math.min(1, share * 1.25) * Math.PI) ** 0.7 * (1 - share * 0.3), 14);
    for (const side of sides) {
        mould.within(placed(moved(-114, beat, 0), spun(side * 0.5)), () => mould.ball(shade, -10, side * 15, 0, 9, 20, 3));
        mould.within(placed(moved(38, side * 26, 0), spun(side * 0.7 + 0.02 * beat)), () => mould.ball(shade, -8, side * 16, 0, 8, 22, 3));
    }
});

export const surfs = [0, 1, 2].map((variant) => flatToy(`sail surf ${variant}`, [230, 230], (mould) => {
    const ring = Array.from({ length: 81 }, (_, step): Flat => {
        const turn = (step / 80) * whole;
        const reach = 100 * (1 + 0.027 * Math.sin(turn * 2 + variant) + 0.016 * Math.sin(turn * 3 + variant * 2));
        return [Math.cos(turn) * reach, Math.sin(turn) * reach];
    });
    for (let part = 0; part < 5; part++) froth(mould, ring.slice(part * 16, part * 16 + 10 + Math.floor(5 * luck(variant, part))), 0, 0.8, (share) => 0.3 + 2.3 * Math.sin(share * Math.PI));
}));

const eddyReach = 215;
export const eddy = flatToy("sail eddy", [450, 450], (mould) => {
    for (let arm = 0; arm < 5; arm++) for (const [from, to, wide, late] of [[0.05, 0.5, 4.6, 0], [0.4, 0.93, 3.6, 0.1], [0.24, 0.78, 1.8, 0.62], [0.6, 0.98, 1.5, 0.94]]) froth(mould, Array.from({ length: 26 }, (_, step): Flat => {
        const share = from + ((to - from) * step) / 25;
        const turn = (arm * whole) / 5 + late + share * 4.4;
        return [Math.cos(turn) * eddyReach * (1 - share), Math.sin(turn) * eddyReach * (1 - share)];
    }), 0, 1, (share, x, y) => 0.3 + wide * Math.sin(share * Math.PI) ** 0.7 * (0.8 + 0.7 * lumps(x / 9, y / 9, 2)));
    for (let crumb = 0; crumb < 130; crumb++) {
        const share = 0.16 + 0.78 * luck(crumb, 1);
        const [turn, reach] = [((crumb % 5) * whole) / 5 + share * 4.4 + 0.05 * luck(crumb, 2), 1.4 + 4.4 * luck(crumb, 3) ** 2 * (0.5 + share * (1 - share) * 2)];
        mould.blob(skin("cotton", "#eef6f8"), Math.cos(turn) * eddyReach * (1 - share), Math.sin(turn) * eddyReach * (1 - share), 0.6, reach * 1.2, reach, reach * 0.5, 0.2, crumb, 1.4, 9);
    }
});

export const pennants = 6;
export const pennantOf = (colour: string, step: number): Wanted => flatToy(`sail pennant ${colour} ${step}`, [40, 24, 0, -17], (mould) => mould.sheet({ kind: "cloth", colour }, 11, 5, (across, down) => [-across * 32, (down - 0.5) * 11 * (1 - across * 0.45) + 4 * across * Math.sin((step / pennants) * whole - across * 4), 4 + 2 * Math.sin((step / pennants) * whole - across * 4)]));
export const wakes = Array.from({ length: 4 }, (_, step) => flatToy(`sail wake ${step}`, [190, 120, 0, -14], (mould) => {
    const beat = (step / 4) * whole;
    for (const side of [-1, 1]) for (const [from, long, wide] of [[0, 78, 34], [10, 46, 45]]) froth(mould, Array.from({ length: 17 }, (_, at): Flat => { const share = at / 16; return [54 - from - share * long, side * (9 + wide * share ** 0.8 + 1.6 * Math.sin(share * 9 - beat))]; }), 0, 1, (share) => 0.3 + 2.8 * Math.sin(share * Math.PI) ** 0.8);
    for (const [aside, long] of [[-9, 38], [0, 52], [9, 34]]) froth(mould, Array.from({ length: 13 }, (_, at): Flat => { const share = at / 12; return [-52 - share * long, aside + 2.6 * Math.sin(share * 8 - beat + aside)]; }), 0, 1, (share) => 0.3 + 3 * Math.sin(share * Math.PI));
}));

type Print = OffscreenCanvasRenderingContext2D;
type Trace = (print: Print) => void;
const drowned = (print: Print, tone: string, trace: Trace, strength = 0.7): void => {
    const traced = (aside: number): void => {
        print.save();
        print.translate(aside, aside * 1.3);
        print.beginPath();
        trace(print);
        print.restore();
    };
    traced(6);
    print.fillStyle = alpha("#06222e", 0.32);
    print.fill();
    traced(0);
    print.fillStyle = alpha(tone, strength);
    print.fill();
    print.save();
    print.clip();
    print.lineWidth = 5;
    for (const [aside, edge, seen] of [[-2.2, "#06222e", 0.5], [2.2, "#e6f3d8", 0.42]] as const) {
        traced(aside);
        print.strokeStyle = alpha(edge, seen);
        print.stroke();
    }
    print.restore();
};
const beam = ([x, y]: Flat, [toX, toY]: Flat, wide: number, end = wide): Trace => (print) => {
    const long = Math.hypot(toX - x, toY - y) * 2;
    const [asideX, asideY] = [(y - toY) / long, (toX - x) / long];
    for (const [atX, atY, half] of [[x, y, wide], [toX, toY, end], [toX, toY, -end], [x, y, -wide]]) print.lineTo(atX + asideX * half, atY + asideY * half);
    print.closePath();
};
const curbed = (reach: number, wide: number, flat: number, from: number, to: number): Trace => (print) => {
    for (const [out, start, end] of [[reach + wide, from, to], [reach - wide, to, from]]) for (let step = 0; step <= 12; step++) { const turn = start + ((end - start) * step) / 12; print.lineTo(Math.cos(turn) * out, Math.sin(turn) * out * flat); }
    print.closePath();
};
export const sunkenShip = (long: number, half: number): Trace => (print) => {
    const edge = (share: number): number => half * Math.min(1, 0.62 + share * 1.4) * Math.sqrt(Math.max(0, 1 - Math.max(0, (share - 0.5) / 0.5) ** 2));
    const shell = (from: number, to: number, grown: number): Trace => (each) => {
        for (const side of sides) for (let step = 0; step <= 12; step++) {
            const share = side < 0 ? from + ((to - from) * step) / 12 : to - ((to - from) * step) / 12;
            each.lineTo((share * 2 - 1) * long, side * edge(share) * grown);
            if (step === 12) for (let tooth = 1; tooth < 6; tooth++) each.lineTo((share * 2 - 1) * long + (tooth % 2 ? 9 : -7) * (share > 0 && share < 1 ? 1 : 0), side * edge(share) * grown * (1 - tooth / 3));
        }
        each.closePath();
    };
    for (const [from, to, turn] of [[0, 0.42, 0.07], [0.48, 1, -0.06]]) {
        print.save();
        print.rotate(turn);
        drowned(print, "#514f3c", shell(from, to, 1), 0.8);
        print.beginPath();
        shell(from + 0.03, to - 0.03, 0.7)(print);
        print.fillStyle = alpha("#07232f", 0.5);
        print.fill();
        for (const board of [-0.42, -0.14, 0.16, 0.44]) drowned(print, "#59674a", beam([(from * 2 - 1) * long + 8 + 20 * luck(board * 50, 1), board * half], [(to * 2 - 1) * long * 0.8 - 24 * luck(board * 50, 2), board * half * (to < 1 ? 1.04 : 0.6)], 8, 6), 0.42);
        for (let rib = from + 0.05, bone = 0; rib < to - 0.08; rib += 0.1, bone++) for (const side of sides) if (luck(bone, side + from * 9) > 0.24) drowned(print, "#6a775a", beam([(rib * 2 - 1) * long, side * edge(rib) * 0.96], [(rib * 2 - 1) * long + 7, side * edge(rib) * (0.12 + 0.44 * luck(bone, side + 3))], 7, 4), 0.72);
        print.restore();
    }
    drowned(print, "#77856a", beam([-long * 0.12, -half * 0.1], [long * 0.36, half * 2.3], 13, 6), 0.8);
    drowned(print, "#77856a", beam([long * 0.06, half * 1.76], [long * 0.4, half * 1.02], 8, 5), 0.8);
};
export const sunkenRing: Trace = (print) => {
    drowned(print, "#6f8a72", (each) => each.ellipse(0, 0, 21, 16, 0, 0, whole));
    for (const [reach, wide, count, gone] of [[92, 13, 11, 4], [50, 9, 7, 2]]) for (let stone = 0; stone < count; stone++) if (stone !== gone) {
        const from = (stone / count) * whole + 0.1 * luck(stone, reach);
        drowned(print, stone % 3 ? "#7b9478" : "#64806c", curbed(reach + 5 * luck(stone, 3), wide, 0.76, from, from + (whole / count) * (0.7 + 0.14 * luck(reach, stone))), 0.78);
    }
};
export const sunkenColumns: Trace = (print) => {
    for (const [column, [x, y, turn]] of ([[0, -34, 0.1], [54, 42, -0.42], [-128, 34, 0.8]] as const).entries()) for (const [from, drums, bent] of [[-104, 3, 0.05], [2, column === 2 ? 1 : 3, -0.07]]) {
        print.save();
        print.translate(x, y);
        print.rotate(turn + bent);
        const long = drums * 31;
        drowned(print, "#c0ab84", (each) => each.roundRect(from, -13, long, 26, 4));
        for (const [tone, seen, off] of [["#123f4c", 0.4, 0], ["#f3ecd2", 0.3, -1.6]] as const) {
            print.beginPath();
            for (const flute of [-7, -1, 5]) { print.moveTo(from + 4, flute + off); print.lineTo(from + long - 4, flute + off); }
            for (let drum = 1; drum < drums; drum++) { print.moveTo(from + drum * 31 + off, -11); print.lineTo(from + drum * 31 + off, 11); }
            Object.assign(print, { strokeStyle: alpha(tone, seen), lineWidth: 1.7 });
            print.stroke();
        }
        if (from < 0) drowned(print, "#cdb98f", (each) => { each.roundRect(from - 19, -20, 14, 40, 4); });
        print.restore();
    }
};

export const layBed = (toys: Diorama, [weed, ...corals]: readonly string[], sunken: Trace, shallowAt: (x: number, y: number) => number): void => {
    const print = toys.print(-3, -0.4);
    const deep = new OffscreenCanvas(print.canvas.width, print.canvas.height).getContext("2d")!;
    const random = seeded(71);
    deep.setTransform(print.getTransform());
    for (const each of [print, deep]) Object.assign(each, { lineCap: "round", lineJoin: "round" });
    const spotsOf = (count: number, least: number, most: number): Vec[] => Array.from({ length: count }, (): Vec => { const [x, y] = [random() * 1920, 80 + random() * 920]; return [x, y, shallowAt(x, y)]; }).filter(([, , far]) => far > least && far < most);
    const disc = (tone: string, strength: number, x: number, y: number, wide: number, high: number): void => {
        deep.fillStyle = alpha(tone, strength);
        deep.beginPath();
        deep.ellipse(x, y, wide, high, 0, 0, whole);
        deep.fill();
    };
    const bent = (on: Print, tone: string, strength: number, wide: number, x: number, y: number, toX: number, toY: number, bend: number): void => {
        Object.assign(on, { strokeStyle: alpha(tone, strength), lineWidth: wide });
        on.beginPath();
        on.moveTo(x, y);
        on.quadraticCurveTo((x + toX) / 2 + (toY - y) * bend, (y + toY) / 2 - (toX - x) * bend, toX, toY);
        on.stroke();
    };
    let deepest: Vec = [960, 540, 0];
    for (let x = 340; x < 1600; x += 60) for (let y = 270; y < 830; y += 40) {
        const far = Math.min(230, shallowAt(x, y)) + 20 * luck(x / 60, y / 40);
        if (far > deepest[2]) deepest = [x, y, far];
    }
    deep.save();
    deep.translate(deepest[0], deepest[1]);
    deep.rotate(-0.32);
    sunken(deep);
    Object.assign(deep, { globalCompositeOperation: "source-atop", fillStyle: "rgba(16, 74, 104, 0.42)" });
    deep.fillRect(-960, -960, 1920, 1920);
    deep.restore();
    for (const [place, [x, y, far]] of spotsOf(84, 26, 150).entries()) {
        const [seen, count] = [1 - far / 210, 5 + Math.floor(random() * 6)];
        const isWeed = place % 3 === 0;
        const spots = Array.from({ length: isWeed ? count * 2 : count }, (): Vec => { const [turn, out] = [random() * whole, Math.sqrt(random())]; return [x + Math.cos(turn) * out * (isWeed ? 44 : 34), y + Math.sin(turn) * out * (isWeed ? 20 : 17), 5 + random() * 8]; }).sort((one, other) => one[1] - other[1]);
        for (const [atX, atY, size] of spots) if (isWeed) for (const [aside, tone, strength, wide] of [[2.4, "#06222e", 0.24, 5], [0, weed, 0.8, 4.4], [-1.1, "#d9f0a8", 0.3, 1.8]] as const) bent(deep, tone, strength * seen, wide, atX + aside, atY + aside, atX + aside + 7 * Math.sin(atX), atY + aside - 8 - size * 1.5, 0.3); else disc("#0b2c3a", 0.34 * seen, atX + 3, atY + 4, size * 1.16, size * 0.94);
        if (!isWeed) for (const [each, [atX, atY, size]] of spots.entries()) {
            const tone = place % 3 === 1 ? corals[(place + (each >> 1)) % corals.length] : weed;
            disc(tone, 0.62 * seen, atX, atY, size, size * 0.8);
            for (let knob = 0; knob < 5; knob++) disc(knob % 2 ? "#0b2c3a" : "#fffbe4", 0.2 * seen, atX + Math.cos(knob * 2.4 + each) * size * 0.5 - 1, atY + Math.sin(knob * 2.4 + each) * size * 0.38 - 1, size * 0.24, size * 0.18);
        }
    }
    print.save();
    print.resetTransform();
    print.filter = `blur(${1.3 * toys.dense}px)`;
    print.drawImage(deep.canvas, 0, 0);
    print.restore();
    deep.canvas.width = 0;
    for (const [x, y, far] of spotsOf(560, 9, 96)) {
        const [long, seen] = [8 + random() * 16, 1 - far / 130];
        bent(print, "#174d58", 0.12 * seen, 2, x - long, y + 4, x + long, y + 5, 0.16);
        bent(print, "#fffbe4", 0.24 * seen, 2, x - long, y + 1, x + long, y + 2, 0.16);
    }
};

const coastAt = ({ x, y, radius }: Pillar, turn: number): number => radius * (1.04 + 0.022 * Math.sin(turn * 2 + x) + 0.012 * Math.sin(turn * 3 + y) + 0.05 * lumps(Math.cos(turn) * 2.6 + x, Math.sin(turn) * 2.6 + y, 1));
export const loopOf = (isle: Pillar, out: number, steps = 60): Flat[] => Array.from({ length: steps }, (_, step): Flat => {
    const [turn, reach] = [(step / steps) * whole, coastAt(isle, (step / steps) * whole) + out];
    return [isle.x + Math.cos(turn) * reach, isle.y + Math.sin(turn) * reach];
});
const seaCell = 18;
export const seaOf = (isles: readonly Pillar[], shore: readonly Flat[]): Field => {
    const field = new Field(-60, -60, 2044, 1204, seaCell);
    const coarse = shore.filter((_, place) => place % 4 === 0);
    coarse.forEach((from, place) => field.near(from, coarse[(place + 1) % coarse.length], 300));
    for (let at = 0; at < field.far.length; at++) {
        const [x, y] = [(at % field.columns) * seaCell - 60, Math.floor(at / field.columns) * seaCell - 60];
        field.far[at] = isles.reduce((least, isle) => {
            const turn = Math.atan2(y - isle.y, x - isle.x);
            const bank = isle.radius < 30 ? 2 : 1.12 - 0.42 * Math.max(0, Math.cos(turn - isle.x)) ** 2 + 0.9 * lumps(Math.cos(turn) * 1.6 + isle.x, Math.sin(turn) * 1.6 + isle.y, 2);
            return Math.min(least, (Math.hypot(x - isle.x, y - isle.y) - coastAt(isle, turn)) * bank);
        }, field.far[at]);
    }
    return field;
};

export const layDeep = ({ loose }: Diorama, deeps: readonly string[], { far, columns, rows }: Field): void => {
    const steps = deeps.map((tone, place) => [place / (deeps.length - 1), colourOf(tone)] as const);
    loose.wear({ kind: "sea", colour: "#ffffff" });
    loose.weave(columns, rows, (column, row) => {
        const [x, y] = [-60 + column * seaCell, -60 + row * seaCell];
        const bank = smooth(0.08, 0.4, lumps(x / 290, y / 150, 9));
        const deep = clamp((far[row * columns + column] + 40 * lumps(x / 74, y / 46, 3) + 18 * lumps(x / 34, y / 24, 8)) / 176, 0, 1) * (1 - 0.4 * bank);
        loose.dye(ladder(steps, deep));
        loose.corner(x, y, -1.5, 0.16 * lumps(x / 38, y / 22, 1), 0.2 * lumps(x / 44, y / 20, 7), 1);
    });
};

export type Rung = readonly [share: number, up: number, kind: Kind, tone: string];
interface Bank {
    rungs: readonly Rung[];
    foam: string;
    climbs?: number;
    surf?: number;
    farAt?: (x: number, y: number) => number;
}
export const layShore = ({ loose }: Diorama, { rungs, foam, climbs = 1, surf = 1, farAt = () => 300 }: Bank, shore: readonly Flat[]): void => {
    const count = shore.length;
    const steps = [[-13, 0], [0, 1], [7, 2], [18, 3], [34, 4], [44, 5], [58, 6], [82, 7], [300, 8]] as const;
    loose.weave(count, steps.length, (place, step) => {
        const [[x, y], before, after] = [shore[place], shore[(place + count - 1) % count], shore[(place + 1) % count]];
        const long = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
        const [outX, outY] = [(after[1] - before[1]) / long, (before[0] - after[0]) / long];
        const [far, rung] = steps[step];
        const out = Math.min(far, farAt(x, y));
        const [, up, kind, tone] = rungs[Math.min(rungs.length - 1, rung)];
        const [atX, atY] = [x + outX * out, y + outY * out];
        const grown = up * (up > 5 ? 1 + (climbs - 1) * smooth(260, 120, y) : 1);
        loose.wear({ kind, colour: "#ffffff" });
        loose.dye(blend(colourOf(tone), [0.42, 0.36, 0.3], 0.26 * Math.max(0, lumps(atX / 44, atY / 30, 5))));
        loose.corner(atX, atY, grown + (step > 3 ? 4 * lumps(atX / 40, atY / 30, 2) : 0), -outX * 0.34, -outY * 0.34, 1);
    }, true);
    froth(loose, shore, 0.2, 1.8 * surf, (_, x, y) => surf * (surf < 1 ? 10 * Math.max(0, lumps(x / 34, y / 30, 3) - 0.04) : 1.4 + 9 * Math.max(0, lumps(x / 34, y / 30, 3) + 0.2)), true, foam);
};

const crumbs = (variant: number): Mould =>
    model(`sail crumbs ${variant % 4}`, (mould) => {
        for (let crumb = 0; crumb < 8; crumb++) {
            const [turn, out, reach] = [crumb * 2.4 + variant, Math.sqrt((crumb + 0.3) / 8) * 11, 2.6 + 4 * luck(variant, crumb) ** 1.6];
            mould.blob({ kind: "cotton", colour: "#ffffff", tint: 1 }, Math.cos(turn) * out * 1.2, Math.sin(turn) * out * 0.8, 0.8, reach * 1.1, reach, reach * 0.46, 0.18, crumb + variant * 5, 1.6, 12);
        }
    });
const strewCrumbs = (toys: Diorama, loop: readonly Flat[], surf: number, foam: string): void => {
    for (const [place, [x, y]] of loop.entries()) {
        const thick = lumps(x / 31, y / 26, 6) + 0.12;
        if (surf >= 1 && thick > 0) toys.put(crumbs(place), x + 3 * (luck(place, 1) - 0.5), y + 3 * (luck(place, 2) - 0.5), { size: 0.26 + 0.9 * thick * (0.5 + luck(place, 3)), turn: place * 2.1, z: 0, tint: foam });
    }
};
export const layLace = (toys: Diorama, isles: readonly Pillar[], shore: readonly Flat[], strength: number): void => {
    const print = toys.print(-3, -0.4);
    const lace = laceAt(toys.dense);
    Object.assign(print, { fillStyle: lace, strokeStyle: lace, lineCap: "butt", lineJoin: "round" });
    for (const { x, y, radius } of isles) for (const [out, seen] of [[36, 0.16], [28, 0.22], [20, 0.3], [12, 0.4], [4, 0.5]]) {
        print.globalAlpha = seen * strength;
        print.beginPath();
        print.arc(x + 15 * Math.cos(x), y + 12 * Math.sin(x), radius + out, 0, whole);
        print.fill();
    }
    print.beginPath();
    let isOn = false;
    for (const [x, y] of shore) {
        const isFoamed = lumps(x / 130, y / 130, 5) > -0.06;
        if (isFoamed) isOn ? print.lineTo(x, y) : print.moveTo(x, y);
        isOn = isFoamed;
    }
    for (const [wide, seen] of [[64, 0.16], [44, 0.2], [26, 0.3]]) {
        Object.assign(print, { globalAlpha: seen * strength, lineWidth: wide });
        print.stroke();
    }
    print.globalAlpha = 1;
};

export const layIslet = (toys: Diorama, { rungs, foam, surf = 1 }: Bank, isle: Pillar): void => {
    const { loose } = toys;
    const { x, y } = isle;
    loose.weave(64, rungs.length, (side, rung) => {
        const turn = (side / 64) * whole;
        const [share, up, kind, tone] = rungs[rung];
        const [before, after] = [rungs[Math.max(0, rung - 1)], rungs[Math.min(rungs.length - 1, rung + 1)]];
        const uneven = rung > 3 ? 1 + 0.5 * lumps(Math.cos(turn) * 2.2 + x, Math.sin(turn) * 2.2 + y, 3) : rung > 1 ? 1 + 0.1 * lumps(Math.cos(turn) * 3.4 + x, Math.sin(turn) * 3.4 + y, 7) : 1;
        const reach = coastAt(isle, turn) * share * uneven * (share > 1 ? 1 : share / 1.03 + 0.03);
        const slope = clamp((after[1] - before[1]) / Math.max(4, (before[0] - after[0]) * isle.radius), 0, 1.4);
        loose.wear({ kind, colour: "#ffffff" });
        loose.dye(blend(colourOf(tone), [0.4, 0.34, 0.28], 0.3 * Math.max(0, lumps(Math.cos(turn) * 3 + x, Math.sin(turn) * 3 + y, rung))));
        loose.corner(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach, up, Math.cos(turn) * slope, Math.sin(turn) * slope, 1);
    }, true);
    froth(loose, loopOf(isle, 0, 90), 0.3, 1.2 * surf, (_, atX, atY) => surf * (surf < 1 ? 8 * Math.max(0, lumps(atX / 16, atY / 13, 4) - 0.04) : 0.5 + 3.4 * Math.max(0, lumps(atX / 16, atY / 13, 4) + 0.2)), true, foam);
    strewCrumbs(toys, loopOf(isle, 1, Math.round(isle.radius * 0.9)), surf, foam);
    const [from, ring] = [Math.floor(luck(x, y) * 50), [...loopOf(isle, 13), ...loopOf(isle, 13)]];
    for (const [start, long] of [[from, 9], [from + 21, 6]]) froth(loose, ring.slice(start, start + long), 0.2, 0.6, (share) => 0.2 + (0.4 + 1.1 * surf) * Math.sin(share * Math.PI), false, foam);
};
export const groundOf = ({ rungs }: Bank, isle: Pillar, x: number, y: number): number => {
    const share = (Math.hypot(x - isle.x, y - isle.y) / coastAt(isle, Math.atan2(y - isle.y, x - isle.x))) * 1.02;
    const next = Math.max(1, rungs.findIndex(([at]) => at < share));
    const [outer, inner] = [rungs[next - 1], rungs[next]];
    return share > 1.16 ? 0 : share <= 0 ? rungs[rungs.length - 1][1] : inner[1] + (outer[1] - inner[1]) * clamp((share - inner[0]) / (outer[0] - inner[0]), 0, 1);
};

export const bulged = (spots: readonly Flat[]): Flat[] => {
    const bent = spots.flatMap(([x, y], place): Flat[] => {
        const [toX, toY] = spots[(place + 1) % spots.length];
        const long = Math.hypot(toX - x, toY - y);
        if (long < 90) return [[x, y]];
        const [outX, outY] = [(toY - y) / long, (x - toX) / long];
        return [[x, y], ...[0.2, 0.4, 0.6, 0.8].map((share): Flat => { const out = 72 * share * (1 - share); return [x + (toX - x) * share + outX * out, y + (toY - y) * share + outY * out]; })];
    });
    return bent.flatMap(([x, y], place): Flat[] => {
        const [before, after] = [bent[(place + bent.length - 1) % bent.length], bent[(place + 1) % bent.length]];
        return [[(before[0] + 3 * x) / 4, (before[1] + 3 * y) / 4], [(3 * x + after[0]) / 4, (3 * y + after[1]) / 4]];
    });
};

export const sunkenBicycle: Trace = (print) => {
    for (const x of [-52, 52]) {
        drowned(print, "#6d5846", (each) => { each.arc(x, 14, 37, 0, whole); each.closePath(); each.moveTo(x + 31, 14); each.arc(x, 14, 31, whole, 0, true); }, 0.85);
        for (let spoke = 0; spoke < 4; spoke++) { const [across, down] = [Math.cos(spoke * 0.785 + x) * 31, Math.sin(spoke * 0.785 + x) * 31]; Object.assign(print, { strokeStyle: alpha("#0a2a2e", 0.4), lineWidth: 1.6 }); print.beginPath(); print.moveTo(x - across, 14 - down); print.lineTo(x + across, 14 + down); print.stroke(); }
    }
    for (const [from, to, wide] of [[[-52, 14], [-2, 16], 5], [[-52, 14], [-20, -32], 5], [[-2, 16], [-22, -40], 6], [[-19, -30], [34, -34], 6], [[-2, 16], [36, -28], 6], [[52, 14], [30, -52], 6], [[30, -52], [54, -60], 5], [[-38, -43], [-8, -43], 9]] as const) drowned(print, "#a4553c", beam(from, to, wide), 0.8);
    drowned(print, "#6d5846", (each) => each.arc(-2, 16, 9, 0, whole), 0.9);
};

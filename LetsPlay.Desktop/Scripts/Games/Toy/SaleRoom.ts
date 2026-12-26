import { clay, egg, eye, gloss, limb, pupil, sculpt, sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import * as indoors from "./Indoors.ts";
import { blend, colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { brass, facade, formed, luck, whole } from "./Props.ts";
import { oblong } from "./Saloon.ts";
import { swept } from "./Studio.ts";

const gilt: Skin = { kind: "metal", colour: "#c99a45" };
const wood = clay("#8a5a3a");
const oakish = clay("#7d5338");
const dark = clay("#5f3f2d");
const steel: Skin = { kind: "metal", colour: "#a3a9ab" };

export const stuffedOstrich = (): Mould =>
    model("sale ostrich", (mould) => {
        const [skin, dark, plume] = [clay("#c99a88"), "#36323b", "#dccdb4"];
        mould.slab(wood, [oblong(-62, -40, 62, 40, 16)], 0, 13, 5);
        mould.box(brass, 0, 40, 3, 44, 3, 8, 1);
        for (const [side, x] of [[-1, -10], [1, 14]] as const) {
            mould.tube(skin, [[x + 4, side * 13, 14], [x + 7, side * 13, 66], [x - 4, side * 14, 112]], (share) => 4.6 + 1.6 * Math.exp(-(((share - 0.5) / 0.12) ** 2)) + 3 * share ** 3, 11);
            for (const [toe, turn] of [[20, -0.16], [13, 0.5]] as const) mould.within(placed(moved(x + 4, side * 13, 16), spun(turn * side)), () => mould.ball(skin, toe * 0.5, 0, 0, toe * 0.7, 4.4, 4));
        }
        sculpt(mould, { kind: "cotton", colour: dark }, 4, [egg(2, 0, 150, 60, 40, 38, 8), egg(-34, 0, 160, 36, 32, 30, 8), ...limb([[36, 0, 160], [54, 0, 176]], 20, 11, 9), ...sides.flatMap((side) => limb([[0, side * 16, 128], [2, side * 14, 106]], 15, 8, 6))]);
        for (const side of sides) for (let row = 0; row < 3; row++) for (let place = 0; place < 7; place++) {
            const [x, z] = [30 - place * 13 - row * 6, 164 - row * 15 - place * 1.4];
            const out = 38 * Math.sqrt(Math.max(0.1, 1 - ((x + 4) / 70) ** 2)) * (1 - row * 0.03);
            mould.within(placed(moved(x, side * out, z), spun(side * 0.16), spun(0.5, 1), spun(side * 0.3, 0)), () => mould.ball({ kind: "cotton", colour: row === 2 ? plume : place % 2 ? "#403b46" : dark }, 0, 0, 0, 17, 3.6, 9));
        }
        for (let feather = 0; feather < 11; feather++) mould.tube({ kind: "cotton", colour: feather % 3 ? plume : "#c9b89e" }, curve([-58, (feather - 5) * 3.6, 168], [-84, (feather - 5) * 5.4, 196 + 6 * luck(feather, 2)], [-100 - 8 * luck(feather, 4), (feather - 5) * 7.6, 172 - 20 * luck(feather, 6)], 9), (share) => 4 + 5 * Math.sin(share * 2.6), 8);
        mould.tube(skin, curve([50, 0, 172], [84, 0, 196], [70, 0, 238], 10).concat(curve([70, 0, 238], [62, 0, 262], [72, 0, 284], 8).slice(1)), (share) => 11 - 5.4 * share, 14);
        mould.ball(skin, 76, 0, 290, 16, 11.6, 11);
        mould.ball(clay("#d8a24e"), 94, 0, 287, 14, 8, 4.6);
        mould.ball(clay("#a87734"), 95, 0, 284, 12, 7.4, 3);
        for (const side of sides) {
            eye(mould, 80, side * 9.4, 294, 4.8, side > 0 ? 0.5 : Math.PI - 0.5);
            for (let lash = 0; lash < 4; lash++) mould.tube(clay("#2c2830"), [[76 + lash * 3, side * 10.6, 298], [75 + lash * 3.8, side * 15, 302]], 0.8, 5);
        }
        for (let tuft = 0; tuft < 8; tuft++) mould.tube({ kind: "cotton", colour: dark }, [[72 - tuft * 0.8, (tuft - 3.5) * 1.6, 299], [68 - tuft * 1.6, (tuft - 3.5) * 3.4, 311 + 5 * luck(tuft, 1)]], 1.2, 5);
        mould.tube({ kind: "cloth", colour: "#d8c79c" }, [[21, 19, 32], [26, 25, 34], [32, 30, 28]], 1.1, 6);
        facade(mould, 36, 31, 26, () => mould.within(spun(0.24), () => { mould.slab({ kind: "paper", colour: "#e0cb9c" }, [softly([[0, -4], [11, 4], [11, 34], [-11, 34], [-11, 4]], [2, 2, 1, 1, 2])], 0, 2, 0.6); mould.ball(clay("#8c3a34"), 0, 4, 2, 2.4, 2.4, 0.8); for (const y of [15, 21, 27]) mould.box(clay("#6b4a38"), 0, y, 2, 14 - (y % 4) * 2, 1.8, 0.5, 0.2); }));
    });

export const stagHead = (): Mould =>
    model("sale stag", (mould) => facade(mould, 0, 0, 60, () => {
        mould.slab(wood, [softly([[-32, -36], [0, -44], [32, -36], [34, 14], [0, 46], [-34, 14]], [8, 10, 8, 14, 6, 14])], 0, 9, 4);
        mould.slab(clay("#6d432b"), [softly([[-25, -30], [0, -37], [25, -30], [27, 11], [0, 37], [-27, 11]], [6, 8, 6, 11, 5, 11])], 7, 4, 2);
        const coat = clay("#a06a42");
        mould.tube(coat, [[0, 16, 8], [0, 8, 26], [0, -6, 40]], (share) => 19 - 5 * share, 18);
        mould.ball(clay("#d3b48a"), 0, 22, 18, 13, 12, 12);
        mould.ball(coat, 0, -12, 42, 15, 17, 16);
        mould.ball(coat, 0, 2, 54, 10, 14, 12);
        mould.ball(clay("#d3b48a"), 0, 8, 60, 8.6, 8, 8);
        mould.ball(gloss("#3a2b28"), 0, 4, 68, 5, 4, 3);
        for (const side of sides) {
            mould.ball(gloss("#2b2328"), side * 10, -12, 52, 3, 3.6, 2.4);
            mould.within(placed(moved(side * 19, -20, 36), spun(side * 0.5)), () => { mould.ball(coat, 0, 0, 0, 12, 5.4, 4); mould.ball(clay("#d8a794"), 0, 0.6, 2.4, 8, 3, 2.4); });
            const horn = clay("#dcc49a");
            mould.tube(horn, [[side * 6, -26, 40], [side * 20, -44, 38], [side * 36, -58, 34], [side * 40, -80, 32], [side * 34, -98, 34]], (share) => 4 - 2.4 * share, 9);
            for (const [from, to] of [[[13, -36, 40], [10, -56, 46]], [[31, -54, 35], [50, -64, 38]], [[40, -74, 32], [54, -88, 34]]] as const) mould.tube(horn, [[side * from[0], from[1], from[2]], [side * (from[0] + to[0]) * 0.52, (from[1] + to[1]) * 0.5, from[2] + 1], [side * to[0], to[1], to[2]]], (share) => 3 - 1.8 * share, 8);
        }
    }));

export const salonChair = (variant: number): Mould =>
    model(`sale chair${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const [velvet, frame]: Skin[] = [{ kind: "felt", colour: "#ffffff", tint: 1 }, { kind: "clay", colour: "#ffffff", tint: 2 }];
        for (const side of sides) { mould.tube(frame, [[side * 34, -30, 44], [side * 35, -33, 0]], (share) => 4.6 - 1.8 * share, 9); mould.tube(frame, [[side * 35, 30, 60], [side * 37, 38, 0]], (share) => 5 - 2 * share, 9); }
        mould.box(frame, 0, 0, 38, 82, 72, 9, 3);
        mould.box(velvet, 0, -2, 44, 78, 68, 15, 7);
        const loop = (grown: number): Flat[] => kind === 0 ? oblong(-41 + grown, -142 + grown, 41 - grown, -54 - grown, 25 - grown * 0.7) : kind === 1 ? softly([[-36 + grown, -54 - grown], [-44 + grown, -120], [-24, -140 + grown], [0, -148 + grown * 1.2], [24, -140 + grown], [44 - grown, -120], [36 - grown, -54 - grown]], [12, 16, 12, 12, 12, 16, 12]) : softly([[-34 + grown, -56 - grown], [-42 + grown, -138 + grown], [42 - grown, -138 + grown], [34 - grown, -56 - grown]], [14, 22, 22, 14]);
        mould.within(placed(moved(0, 32, 0), spun(-0.1, 0)), () => facade(mould, 0, 0, 0, () => {
            mould.slab(frame, [loop(0)], -5, 11, 4);
            mould.slab(velvet, [loop(8)], 3, 8, 5);
            mould.slab(velvet, [loop(8)], -12, 10, 4);
            for (let stud = 0; stud < 7; stud++) mould.ball(gilt, (stud - 3) * 9.4, -66, 9, 2.2, 2.2, 2);
            if (kind === 1) { mould.ball(gilt, 0, -146, 4, 7, 6, 5); for (const side of sides) mould.tube(gilt, curve([side * 5, -145, 5], [side * 16, -152, 5], [side * 20, -140, 5], 7), (share) => 2.6 - 1.6 * share, 7); }
        }));
        if (kind === 2) for (const side of sides) { mould.tube(frame, [[side * 40, 30, 92], [side * 45, 2, 88], [side * 44, -20, 84]], 4.4, 9); mould.tube(frame, [[side * 44, -18, 84], [side * 41, -26, 46]], 3.4, 8); mould.box(velvet, side * 44, 6, 88, 9, 26, 6, 3); }
    });

export const chairCoat = (): Mould =>
    model("sale coat", (mould) => {
        const cloth: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
        mould.sheet(cloth, 57, 20, (across, down) => {
            const [out, wave] = [across - 0.5, Math.sin(across * 31 + down * 2)];
            return [out * (78 + 16 * down), (down < 0.14 ? 18 + 32 * (down / 0.14) : 50 + 4 * down) + (1.5 + 3 * down) * wave, down < 0.14 ? 143 + 4 * Math.sin((down / 0.14) * Math.PI) : 143 - (down - 0.14) * (124 + 12 * Math.sin(across * 9))];
        });
        for (const side of sides) mould.tube(cloth, [[side * 36, 48, 138], [side * 47, 53, 100], [side * 45, 55, 58]], (share) => 9 - 1.6 * share, 11);
        facade(mould, 0, 52, 139, () => { for (const side of sides) mould.slab({ kind: "felt", colour: "#ffffff", tint: 2 }, [softly([[0, 0], [side * 26, -1], [side * 20, 18], [side * 3, 34]], [1, 5, 5, 2])], 0, 5, 2); });
    });

export const railedRug = (): Mould =>
    model("sale rug", (mould) => {
        for (const side of sides) { mould.tube(wood, [[side * 62, 0, 6], [side * 62, 0, 170]], 4.4, 10); mould.box(wood, side * 62, 0, 0, 12, 58, 8, 3); mould.ball(gilt, side * 62, 0, 174, 6.4, 6.4, 6.4); }
        mould.tube(wood, [[-62, 0, 160], [62, 0, 160]], 4, 10);
        const drop = (down: number, across: number): Vec => [(across - 0.5) * 106, 6 + 5 * down + 1.2 * Math.sin(across * 9 + down * 3), 165 - 132 * down];
        mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 1 }, 33, 14, (across, down) => { const [x, y, z] = drop(down, across); return [x, down < 0.04 ? 0 : y, z]; });
        mould.sheet({ kind: "cloth", colour: "#7d5a44" }, 17, 6, (across, down) => [(0.5 - across) * 106, -6 - 4 * down, 165 - 70 * down]);
        facade(mould, 0, 10, 0, () => {
            const band = (from: number, to: number, tone: string) => mould.slab({ kind: "cloth", colour: tone }, [[[-50, -from], [50, -from], [50, -to], [-50, -to]]], 1, 2, 0.6);
            for (const [from, to, tone] of [[154, 149, "#e0c184"], [146, 144, "#2f4a63"], [52, 47, "#e0c184"], [44, 42, "#2f4a63"]] as const) band(from, to, tone);
            for (const side of sides) mould.slab({ kind: "cloth", colour: "#e0c184" }, [[[side * 46, -140], [side * 43, -140], [side * 43, -56], [side * 46, -56]]], 1, 2, 0.5);
            for (const [y, size] of [[-122, 0.8], [-98, 1.15], [-74, 0.8]] as const) for (const [grown, tone, up] of [[1, "#2f4a63", 1], [0.68, "#e0c184", 2], [0.36, "#8c3a34", 3]] as const) mould.slab({ kind: "cloth", colour: tone }, [[[0, y - 19 * grown * size], [27 * grown * size, y], [0, y + 19 * grown * size], [-27 * grown * size, y]]], up, 1.6, 0.4);
            for (let knot = 0; knot < 21; knot++) mould.tube({ kind: "cloth", colour: "#e6d3a8" }, [[(knot - 10) * 5, -34, 3], [(knot - 10) * 5 + 1, -24, 4]], 1.2, 5);
        });
    });

export const layOneManBand = (toys: Diorama, x: number, y: number, z: number, size: number): void => toys.loose.within(placed(moved(x, y, z), sized(size)), () => {
    const { loose } = toys;
    for (const [footX, footY] of [[-46, 18], [46, 18], [0, -44]]) loose.tube(steel, [[footX, footY, 1], [0, -8, 60], [0, -8, 178]], 2.6, 7);
    facade(loose, 0, 8, 58, () => {
        loose.lathe(clay("#a83a34"), 0, 0, -24, eased([[0, 0], [52, 0], [52, 44], [0, 44]], [0, 2, 2, 0]), 60);
        for (const deep of [-24, 13]) loose.lathe(gloss("#d9a441"), 0, 0, deep, eased([[51, 0], [56, 0], [56, 9], [51, 9]], 2.4), 60);
        loose.lathe({ kind: "paper", colour: "#e6d6b4" }, 0, 0, 19, eased([[50, 0], [50, 2], [0, 3]], [0, 1, 0]), 56);
        loose.slab(gloss("#2f6f8c"), [Array.from({ length: 10 }, (_, tip): Flat => { const turn = (tip / 10) * whole - Math.PI / 2; const far = tip % 2 ? 13 : 31; return [Math.cos(turn) * far, Math.sin(turn) * far]; })], 21, 3, 1.4);
        for (let rod = 0; rod < 10; rod++) { const turn = (rod / 10) * whole + 0.3; loose.tube(steel, [[Math.cos(turn) * 57, Math.sin(turn) * 57, -20], [Math.cos(turn) * 57, Math.sin(turn) * 57, 20]], 1.6, 6); }
    });
    for (const [up, tilt] of [[126, 0.16], [136, -0.12]] as const) loose.within(placed(moved(0, -8, up), spun(tilt, 1)), () => loose.lathe(brass, 0, 0, 0, eased([[0, 8], [9, 7], [13, 2], [44, 0], [44, 1.4], [0, 9]], [0, 3, 3, 0.4, 0.4, 0]), 44));
    toys.copy(indoors.instrument(6), placed(moved(-58, 24, 0), spun(0.4), sized(1.9)), "#2f7f78");
    toys.copy(indoors.instrument(4), placed(moved(50, 0, 96), spun(-0.7, 1), sized(1.5)));
    loose.within(placed(moved(-40, 0, 104), spun(0.6), spun(-1.1, 1)), () => { loose.lathe(brass, 0, 0, 0, eased([[3, 0], [4, 26], [16, 46], [14, 46], [2, 24]], [0, 8, 0.6, 0.6, 0]), 24); loose.ball(gloss("#b8332c"), 0, 0, -10, 12, 12, 14); });
    for (const side of sides) for (let bell = 0; bell < 3; bell++) loose.ball(brass, side * (16 + bell * 9), 4, 108 - bell * 7, 5, 5, 5);
    loose.lathe(clay("#2f3342"), 0, -8, 172, eased([[0, 0], [30, 0], [30, 3], [18, 4], [20, 36], [0, 36]], [0, 1, 1, 1.4, 3, 0]), 36);
    loose.lathe(clay("#c9503e"), 0, -8, 176, eased([[18.4, 0], [19.4, 0], [19.8, 8], [18.4, 8]], 0.4), 36);
    loose.tube(clay("#e0b050"), curve([16, -4, 184], [26, 0, 206], [40, 2, 214], 8), (share) => 4 - 2.4 * share, 7);
});

export const damask = (variant: number): Mould =>
    model(`sale damask${variant % 3}`, (mould) => {
        const skin: Skin = { kind: "paper", colour: "#ffffff", tint: 1 };
        for (const side of sides) for (let leaf = 0; leaf < 3; leaf++) mould.within(placed(moved(side * (3 + leaf * 4), 6 - leaf * 11 + (variant % 3) * 2, 0), spun(side * (0.7 + leaf * 0.34))), () => mould.ball(skin, 0, -9, 0, 4.4, 11 - leaf, 1.6));
        mould.ball(skin, 0, -26, 0, 5, 9 + (variant % 3) * 2, 2);
        for (const side of sides) mould.tube(skin, curve([0, 14, 0.6], [side * 16, 26, 0.6], [side * (18 + (variant % 3) * 3), 6, 0.6], 9), (share) => 2 - share, 6);
    });

const canvases = [[152, 110, 11], [94, 120, 7], [182, 84, 10], [76, 84, 8], [40, 110, 7]] as const;
export const oilPainting = (variant: number): Mould =>
    model(`sale oil${variant % 5}`, (mould) => facade(mould, 0, 0, 0, () => {
        const kind = variant % 5;
        const [wide, high, thick] = canvases[kind];
        const half = wide / 2;
        const land = (sky: readonly [string, string], hills: readonly (readonly [number, string])[]) => {
            formed(mould, "paper", 3, 9, (across, down) => [(across - 0.5) * wide, (down - 1) * high, 1], (_, down) => blend(colourOf(sky[0]), colourOf(sky[1]), down), false);
            for (const [level, [share, tone]] of hills.entries()) mould.slab({ kind: "paper", colour: tone }, [[[half, 0], [-half, 0], ...Array.from({ length: 13 }, (_, step): Flat => [(step / 12 - 0.5) * wide, (share + 0.05 * Math.sin(step * 1.1 + level * 2.4) - 1) * high])]], 1 + level, 1.6, 0.6);
        };
        if (kind === 1) {
            const round = (wider: number, taller: number, z: number, steps: number) => Array.from({ length: steps }, (_, step): Vec => [wider * Math.cos((step / (steps - 1)) * whole), -60 + taller * Math.sin((step / (steps - 1)) * whole), z]);
            mould.slab({ kind: "paper", colour: "#3a4a4c" }, [round(47, 60, 0, 41).slice(1).map(([x, y]): Flat => [x, y])], 0, 2, 0.5);
            mould.tube(gilt, round(51, 65, 5, 49), 7, 9);
            mould.ball(clay("#7c3b44"), 0, -13, 2, 34, 17, 6);
            for (let ruff = -4; ruff < 5; ruff++) mould.ball(clay("#dccdb0"), ruff * 6.6, -26 - 0.35 * ruff ** 2, 7, 5, 6, 3);
            mould.ball(clay("#8f6b54"), 0, -62, 4, 27, 25, 9);
            for (const side of sides) { mould.tube(clay("#dccfae"), [[side * 7, -48, 13], [side * 8, -29, 13]], (share) => 2.6 - share, 7); mould.ball(clay("#b99678"), side * 8, -51, 10, 11, 8, 6); mould.ball(pupil, side * 10, -67, 11.6, 2.4, 2.6, 1.6); }
            mould.ball(clay("#4f382e"), 0, -58, 14, 5, 3.4, 3);
            mould.slab(gilt, [[[-19, -82], [-22, -102], [-11, -93], [0, -106], [11, -93], [22, -102], [19, -82]]], 6, 5, 1.6);
            return;
        }
        const edge = (grown: number, soft: number) => oblong(-half - grown, -high - grown, half + grown, grown, soft);
        mould.slab(gilt, [edge(thick, 5), edge(thick * 0.4, 3)], 0, 11, 4);
        mould.slab({ kind: "metal", colour: "#9c7230" }, [edge(thick * 0.5, 3), edge(0, 2)], 0, 6, 2);
        for (const side of sides) for (const y of [-high - thick * 0.6, thick * 0.6]) mould.ball(gilt, side * (half + thick * 0.6), y, 9, thick * 0.55, thick * 0.55, 5);
        for (const y of [-high - thick * 0.8, thick * 0.8]) mould.ball(gilt, 0, y, 10, thick * 1.1, thick * 0.45, 4);
        if (kind === 0) {
            land(["#d98a6a", "#ecc58a"], [[0.62, "#2f6a86"], [0.8, "#275a75"]]);
            mould.ball({ kind: "paper", colour: "#f6d9a0" }, 36, -48, 1.6, 13, 13, 1.4);
            mould.slab(clay("#4f3426"), [[[-30, -32], [16, -32], [7, -21], [-20, -21]]], 4, 3, 1);
            for (const [x, y, out] of [[-10, -80, 20], [-14, -72, -16]] as const) mould.slab(clay("#dccfb0"), [[[x, y], [x + out, -36], [x, -36]]], 4, 2, 0.8);
        } else if (kind === 2) {
            land(["#7fa3a8", "#e3d3a2"], [[0.5, "#7d9a72"], [0.66, "#5f8354"], [0.84, "#486b42"]]);
            for (const [x, y, size] of [[-49, -22, 1], [33, -16, 1.2]] as const) mould.within(placed(moved(x, y, 0), sized(size, size, 1)), () => { mould.ball(clay("#e0d2b4"), 0, 0, 5, 13, 7, 3); mould.ball(clay("#5a4236"), 4, -1, 7, 5, 4, 2); mould.ball(clay("#e0d2b4"), -14, -4, 6, 5, 5, 3); for (const leg of [-8, 7]) mould.box(clay("#c9b999"), leg, 8, 4, 3, 7, 2, 0.8); });
        } else if (kind === 3) {
            mould.box(clay("#4b4436"), 0, -42, 0, 78, 86, 2, 0.4);
            for (const [x, y, size, tone] of [[-14, -28, 15, "#c9623c"], [12, -24, 13, "#d8a63e"], [0, -42, 12, "#7f9a48"], [22, -38, 8, "#7a3b56"], [31, -28, 8, "#7a3b56"], [27, -48, 7, "#7a3b56"]] as const) mould.ball(gloss(tone), x, y, 4, size, size, 5);
            mould.box(clay("#8a6a48"), 0, -7, 1, 76, 12, 3, 1);
        } else {
            land(["#e0b87a", "#e8d3a0"], [[0.86, "#8f9a56"]]);
            mould.tube(clay("#d39a4a"), [[2, 0, 4], [1, -42, 4], [-4, -76, 4]], (share) => 8 - 3 * share, 9);
            mould.ball(clay("#d39a4a"), -9, -84, 6, 10, 6, 4);
            for (const [x, y] of [[0, -20], [4, -36], [-2, -50], [0, -64]]) mould.ball(clay("#8a5630"), x, y, 9, 3.4, 4, 2);
            for (const x of [-5, 0]) mould.tube(clay("#8a5630"), [[x, -88, 5], [x + 1, -97, 5]], 1.3, 5);
        }
    }));

export const foggyWindow = (): Mould =>
    model("sale window", (mould) => facade(mould, 0, 0, 0, () => {
        const night = ["#33435f", "#56678a", "#8f97a3", "#f0c27c"].map(colourOf);
        formed(mould, "glow", 15, 21, (across, down) => [(across - 0.5) * 166, (down - 1) * 308, 0], (across, down) => blend(down < 0.5 ? blend(night[0], night[1], down * 2) : blend(night[1], night[2], down * 2 - 1), night[3], 0.9 * Math.exp(-(((across - 0.26) * 1.5) ** 2 + (down - 0.55) ** 2 * 6) * 5)), false, 0.12);
        const far: Skin = { kind: "glow", colour: "#4c5c78", glow: 0.1 };
        for (const [x, up, wide] of [[-61, 70, 44], [-17, 50, 40], [65, 62, 40]] as const) { mould.box(far, x, -up / 2, 0.6, wide, up, 1, 0.3); mould.slab(far, [[[x - wide / 2 - 3, -up], [x, -up - 16], [x + wide / 2 + 3, -up]]], 0.6, 1, 0.3); }
        mould.box(far, 30, -107, 1, 22, 214, 1, 0.3);
        mould.slab(far, [[[15, -212], [30, -254], [45, -212]]], 1, 1, 0.3);
        mould.ball({ kind: "glow", colour: "#e3bd7c", glow: 0.26 }, 30, -194, 2, 8, 8, 1);
        for (const turn of [0.4, 2.2]) mould.within(placed(moved(30, -194, 3), spun(turn)), () => mould.box(clay("#4a4650"), 0, -2.6, 0, 1.4, 5.4, 0.6, 0.2));
        mould.tube(clay("#232936"), [[-40, 0, 2], [-40, -120, 2]], 2.6, 7);
        mould.ball({ kind: "glow", colour: "#f0b860", glow: 0.42 }, -40, -132, 3, 8, 11, 3);
        const frame: Skin = { kind: "clay", colour: "#ffffff", tint: 2 };
        mould.slab(frame, [oblong(-98, -323, 98, 12, 5), oblong(-83, -308, 83, 0, 3)], 0, 15, 4);
        for (const side of sides) mould.box(frame, side * 28, -154, 3, 5, 308, 6, 1.6);
        for (const y of [-232, -154, -76]) mould.box(frame, 0, y, 3, 166, 5, 6, 1.6);
        mould.box(frame, 0, 12, 0, 218, 12, 28, 4);
        mould.tube(gilt, [[-130, -326, 34], [130, -326, 34]], 5, 9);
        for (const side of sides) {
            mould.within(moved(0, 0, 18), () => swept(mould, { kind: "cloth", colour: "#ffffff", tint: 1 }, [side * 126, -322, 84], ([[55, -322], [73, -180], [102, -70], [91, 0], [83, 70]] as const).map(([x, y]): Flat => [side * x, y]), 5, 6));
            mould.tube(gilt, curve([side * 126, -72, 34], [side * 114, -62, 50], [side * 99, -74, 36], 9), 4, 8);
        }
    }));

export const longcaseClock = (): Mould =>
    model("sale clock", (mould) => facade(mould, 0, 0, 0, () => {
        mould.box(oakish, 0, -163, -60, 132, 318, 54, 5);
        mould.slab(dark, [oblong(-50, -287, 50, -65, 12), oblong(-42, -279, 42, -73, 9)], -8, 9, 3);
        mould.box(clay("#2b2430"), 0, -176, -9, 90, 212, 4.2, 1);
        mould.box(oakish, 0, -29, -64, 156, 52, 64, 7);
        mould.box(clay("#8a5d40"), 0, -29, -2, 118, 26, 6, 4);
        mould.box(dark, 0, -7, -66, 168, 14, 70, 4);
        mould.box(oakish, 0, -369, -64, 152, 142, 60, 12);
        mould.box(dark, 0, -299, -66, 166, 12, 66, 5);
        mould.slab(oakish, [[[-86, -431], [-60, -453], [-26, -457], [0, -485], [26, -457], [60, -453], [86, -431]]], -62, 62, 5);
        mould.ball(gilt, 0, -459, 3, 10, 10, 5);
        for (const side of sides) { mould.tube(gilt, [[side * 68, -421, 0], [side * 68, -311, 0]], 5, 10); mould.ball(gilt, side * 72, -453, -20, 8, 8, 8); }
        mould.within(moved(0, -369, 0), () => {
            mould.lathe(gilt, 0, 0, -3, eased([[50, 0], [61, 0], [59, 9], [51, 9]], [0, 3, 3, 0]), 60);
            mould.lathe({ kind: "paper", colour: "#e5d8ba" }, 0, 0, -3, eased([[0, 0], [52, 0], [52, 4], [0, 4]], 0.4), 56);
            for (let hour = 0; hour < 12; hour++) mould.within(placed(moved(0, 0, 1), spun((hour / 12) * whole), moved(0, -42, 0)), () => mould.box(clay("#4a342a"), 0, 0, 0, hour % 3 ? 3 : 5, hour % 3 ? 8 : 12, 1, 0.4));
        });
    }));

export const trestleBoard = (): Mould =>
    model("sale board", (mould) => facade(mould, 0, 0, 0, () => {
        const [half, low] = [194, -128];
        for (const side of sides) mould.within(placed(moved(side * 112.52, -70, -6), spun(side * -0.2)), () => mould.box(oakish, 0, 0, -8, 13, 142, 12, 4));
        mould.box(dark, 0, -68, -26, 11, 126, 10, 3);
        const plate = (grown: number, soft: number) => oblong(-half - grown, -368 - grown, half + grown, low + grown, soft);
        mould.slab(oakish, [plate(18, 20)], -10, 14, 5);
        mould.slab(gilt, [plate(9, 14), plate(2, 9)], 2, 7, 2.4);
        mould.slab({ kind: "paper", colour: "#33454f" }, [plate(4, 10)], 3, 3, 0.5);
        mould.box(oakish, 0, low + 20, 0, 450, 11, 28, 4);
        for (const [x, tone, long] of [[-0.6, "#e2d8c2", 20], [-0.44, "#d9a03c", 16], [0.6, "#8c5a3c", 34]] as const) mould.box(clay(tone), x * half, low + 12, 12, long, long > 30 ? 12 : 6, 9, 3);
    }));

export const swaggedTable = (): Mould =>
    model("sale table", (mould) => {
        const velvet: Skin = { kind: "felt", colour: "#ffffff", tint: 1 };
        indoors.draped(mould, velvet, (turn) => [Math.cos(turn) * 119, Math.sin(turn) * 62], 127, 121, 19, 9);
        facade(mould, 0, 34, 128.5, () => {
            mould.tube(gilt, Array.from({ length: 73 }, (_, step): Vec => { const [cos, sin] = [Math.cos((step / 72) * whole), Math.sin((step / 72) * whole)]; return [120 * cos, 14 * sin, 40 * sin]; }), 4.6, 9);
            const low = (x: number) => 14 * Math.cos((x / 120) * 1.5) + 4;
            for (let swag = -3; swag < 3; swag++) { const [from, to] = [swag, swag + 1].map((side) => Math.sin(side * 0.5) * 120); mould.tube(gilt, curve([from, low(from), 40], [(from + to) / 2, low((from + to) / 2) + 24, 46], [to, low(to), 40], 9), 2.8, 7); mould.ball(gilt, to * (swag === 2 ? 0.98 : 1), low(to) + 8, 42, 5, 8, 5); }
        });
    });

export const auctionDesk = (): Mould =>
    model("sale desk", (mould) => facade(mould, 0, 0, 0, () => {
        mould.slab(oakish, [[[-122, -82], [122, -82], [106, 0], [-106, 0]]], -70, 70, 6);
        mould.slab(dark, [[[-102, -62], [102, -62], [90, -10], [-90, -10]], [[-92, -55], [92, -55], [82, -16], [-82, -16]]], -3, 7, 2);
        mould.box(clay("#96643f"), 0, -82, -92, 276, 23, 100, 7);
        mould.box(gilt, 0, -69, -6, 246, 4, 12, 1.6);
        mould.lathe(gilt, 0, -32, 0, eased([[13, 0], [25, 0], [24, 6], [14, 6]], 2.4), 40);
        mould.ball(gloss("#7c3b34"), 0, -32, 1, 13, 11, 4);
    }));

export const tuftedBack = (): Mould =>
    model("sale back", (mould) => facade(mould, 0, 0, 0, () => {
        const crest = (grown: number): Flat[] => softly([[-70 + grown, 228], [-70 + grown, 28 + grown * 0.4], [-50 + grown * 0.7, 8 + grown], [-22, 2 + grown], [0, grown], [22, 2 + grown], [50 - grown * 0.7, 8 + grown], [70 - grown, 28 + grown * 0.4], [70 - grown, 228]], [4, 18, 16, 14, 8, 14, 16, 18, 4]);
        mould.slab(clay("#8a5f3e"), [crest(0)], -30, 26, 9);
        mould.slab(gilt, [crest(9), crest(12)], -5, 4, 1.4);
        mould.slab({ kind: "felt", colour: "#ffffff", tint: 1 }, [crest(13)], -8, 13, 9);
        for (const [along, down] of [[-34, 94], [0, 94], [34, 94], [-17, 114], [17, 114], [-34, 134], [0, 134], [34, 134]] as const) mould.ball({ kind: "felt", colour: "#7d302b" }, along, down, 4, 4.6, 4.6, 2.4);
        for (const side of sides) mould.tube(gilt, curve([side * 6, 8, -2], [side * 22, 0, 0], [side * 30, 13, -2], 8), (share) => 3.6 - 2 * share, 7);
        mould.slab(gilt, [oblong(-51, 27, 51, 77, 16)], 1, 5.6, 2);
        mould.slab(clay("#241f26"), [oblong(-48, 30, 48, 74, 14)], 3, 4.4, 1);
        mould.ball(gilt, 0, 10, -1, 8, 7, 5);
    }));

const tailcoat = clay("#36425f");
const hide = clay("#a07a60");
const linen = clay("#e4dac4");
export const walrusSeller = (): Mould =>
    model("sale walrus", (mould) => facade(mould, 0, 0, 0, () => {
        mould.ball(tailcoat, 0, -68, -30, 128, 112, 66);
        for (const side of sides) mould.ball(tailcoat, side * 84, -100, -10, 48, 52, 44);
        mould.slab({ kind: "paper", colour: "#e4dac4" }, [[[-34, -144], [34, -144], [14, -54], [-14, -54]]], 26, 14, 6);
        for (const side of sides) { mould.slab(clay("#2d3750"), [[[side * 20, -160], [side * 56, -140], [side * 34, -100], [side * 12, -50]]], 34, 8, 3); mould.slab(gloss("#c25a42"), [[[0, -110], [side * 29, -122], [side * 29, -92], [0, -102]]], 41, 9, 4); }
        mould.ball(gloss("#c25a42"), 0, -106, 48, 7, 8, 5);
        for (const up of [-86, -72]) mould.ball(brass, 0, up, 40, 3, 3, 2);
        mould.tube(tailcoat, [[-96, -110, 14], [-118, -84, 50], [-92, -74, 78]], (share) => 25 - 5 * share, 14);
        mould.ball(linen, -88, -74, 80, 19, 15, 16);
        mould.ball(hide, -72, -76, 86, 24, 12, 17);
    }));

const headAt = (x: number, y: number, out: number): Vec => [x, y, 64 * Math.sqrt(1 - (x / 88) ** 2 - ((y + 14) / 75) ** 2) + out];
export const walrusFaces = ["open", "shut", "up"] as const;
export const layWalrusFace = (mould: Mould, look: (typeof walrusFaces)[number]): void => {
    mould.ball(hide, 0, -14, 0, 88, 75, 64);
    mould.ball(hide, 0, 30, -6, 74, 44, 52);
    for (const side of sides) {
        mould.tube(clay("#e6dabd"), [[side * 24, 30, 46], [side * 28, 66, 54], [side * 26, 96, 50]], (share) => 8.4 - 5 * share, 12);
        mould.ball(clay("#c2a084"), side * 25, 20, 44, 35, 27, 27);
        for (const droop of [-6, 6, 18]) mould.tube(clay("#e6dcc0"), curve([side * 38, 14 + droop * 0.6, 66], [side * 70, 12 + droop, 64], [side * 88, 34 + droop * 1.5, 48], 8), (share) => 2 - 1.1 * share, 6);
        for (const [along, down] of [[16, 14], [31, 11], [25, 27]]) mould.ball(clay("#7f5d48"), side * along, down, 69 - Math.abs(along - 25) * 0.4, 2.6, 2.6, 1.6);
        if (look === "shut") mould.tube(clay("#5f4436"), [24, 28, 32, 36, 40].map((x) => headAt(side * x, -20 - (x - 32) ** 2 / 14, 1)), 2.2, 6);
        else { mould.ball(pupil, ...headAt(side * 32, -24, -0.5), 7.6, 8.4, 5); mould.ball(clay("#efe6d2"), ...headAt(side * 32 - 2.6, -27, 4), 2.6, 2.6, 1.4); }
        mould.tube(clay("#74543f"), [18, 26, 34, 42, 49].map((x) => headAt(side * x, (look === "up" ? -58 : -50) + (x - 31) ** 2 / 26, 1)), 4.2, 8);
    }
    mould.ball(gloss("#5a4034"), 0, 1, 68, 16, 11, 9);
    mould.tube(brass, Array.from({ length: 33 }, (_, step): Vec => headAt(32 + 16.6 * Math.cos((step / 32) * whole), -24 + 16.6 * Math.sin((step / 32) * whole), 3)), 2.2, 7);
    mould.tube(brass, [headAt(48.6, -20, 3), headAt(62, -6, 3), headAt(66, 16, 5), [62, 40, 46], [50, 66, 44]], 1.1, 5);
    mould.within(placed(moved(-2, -76, 0), spun(-0.06), spun(Math.PI / 2 - 0.12, 0)), () => {
        mould.lathe(clay("#343b4e"), 0, 0, 0, eased([[0, 0], [72, 0], [76, 7], [48, 9], [44, 14], [47, 64], [0, 66]], [0, 3, 3, 4, 4, 5, 0]), 52);
        mould.lathe(clay("#c25a42"), 0, 0, 11, eased([[44, 0], [46.6, 0], [47.4, 16], [44, 16]], 0.8), 52);
    });
};
export const layGavelArm = (mould: Mould): void => {
    mould.tube(tailcoat, [[-10, -8, 0], [26, 8, 8], [50, 14, 14]], (share) => 25 - 5 * share, 14);
    mould.ball(linen, 56, 16, 15, 12, 19, 18);
    mould.tube(clay("#b07a4a"), [[58, 18, 22], [112, 26, 18]], 5.4, 10);
    mould.ball(hide, 70, 18, 20, 21, 17, 16);
    for (const finger of [-8, 0, 8]) mould.ball(hide, 80, 16 + finger, 30, 9, 5, 6);
    mould.within(placed(moved(120, 57, 16), spun(0.1), spun(Math.PI / 2, 0)), () => {
        mould.lathe(clay("#96643c"), 0, 0, 0, eased([[0, 0], [22, 0], [22, 14], [18, 18], [18, 42], [22, 46], [22, 60], [0, 60]], [0, 3, 2, 3, 3, 2, 3, 0]), 34);
        for (const up of [5, 48]) mould.lathe(brass, 0, 0, up, eased([[21, 0], [23.4, 0], [23.4, 7], [21, 7]], 1), 34);
    });
};

import { clamp } from "../Geometry.ts";
import { alpha } from "../Theme.ts";
import { above, bone, both, clay, egg, eye, gloss, limb, mixed, sculpt, sides, where } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { colourOf } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { of, ringOf, softly } from "./Outdoors.ts";
import { formed, whole } from "./Props.ts";
import { oblong } from "./Saloon.ts";
import { curved } from "./Sewing.ts";
import { lean } from "./Stage.ts";

type Print = OffscreenCanvasRenderingContext2D;
const gilt: Skin = { kind: "metal", colour: "#d29a42" };
const steel: Skin = { kind: "metal", colour: "#aab3bb" };
const dark = gloss("#23312f");
const tinted: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
const second: Skin = { kind: "clay", colour: "#ffffff", tint: 2 };
export const flowing = (spots: readonly Vec[], steps = 6): Vec[] => {
    const up = curved(spots.map(([, , z]): Flat => [z, 0]), steps);
    return curved(spots.map(([x, y]): Flat => [x, y]), steps).map(([x, y], place): Vec => [x, y, up[place][0]]);
};

export const stormLantern = (): Mould =>
    model("camp lantern", (mould) => {
        mould.lathe(gilt, 0, 0, 0, eased([[0, 0], [58, 0], [62, 10], [58, 34], [40, 46], [27, 50], [24, 62], [0, 62]], [0, 3, 7, 9, 6, 3, 2, 0]), 48);
        mould.tube(gilt, ringOf(61, 11, 32), 2.4, 8);
        mould.lathe(steel, 44, 12, 38, eased([[0, 0], [9, 0], [9, 12], [5, 15], [0, 15]], 1.4), 20);
        const globe = eased([[23, 62], [42, 72], [50, 112], [32, 150], [24, 164]], [0, 14, 22, 18, 0], 5);
        mould.within(spun(Math.PI), () => mould.lathe({ kind: "glow", colour: "#d68a12", glow: 0.3 }, 0, 0, 0, globe, 34, Math.PI));
        mould.blob({ kind: "glow", colour: "#ffb84e", glow: 0.75 }, 0, 6, 108, 19, 9, 38, 0.12, 3, 1.4, 20);
        mould.blob({ kind: "glow", colour: "#fff6d2", glow: 1 }, 0, 13, 97, 10, 5, 22, 0, 0, 1, 16);
        for (const [turn, thick] of [[0.12, 1.9], [0.95, 0.9], [2.35, 2.6], [3.02, 1.9]] as const) mould.tube({ kind: "glow", colour: "#ffd68a", glow: 0.3 }, globe.filter(([reach, up]) => up > 74 || reach > 41).map(([reach, up]): Vec => [Math.cos(turn) * reach, Math.sin(turn) * reach, up]), (share) => thick * Math.sin(Math.min(0.96, share + 0.04) * Math.PI) ** 0.4, 6);
        mould.lathe(gilt, 0, 0, 158, eased([[0, 0], [32, 0], [35, 8], [30, 20], [38, 24], [34, 40], [20, 48], [20, 66], [27, 70], [24, 80], [0, 86]], [0, 2, 4, 3, 4, 8, 4, 2, 2, 4, 0]), 40);
        for (let vent = 0; vent < 9; vent++) mould.ball(dark, Math.cos(vent * 0.7) * 20.4, Math.sin(vent * 0.7) * 20.4, 214, 3, 3, 5);
        for (const side of sides) {
            mould.tube(gilt, flowing([[side * 44, 0, 32], [side * 66, 0, 62], [side * 69, 0, 120], [side * 58, 0, 170], [side * 30, 0, 182]]), 5.6, 10);
            mould.tube(steel, flowing([[side * 24, 34, 74], [side * 34, 44, 112], [side * 20, 28, 156]]), 1.4, 6);
        }
        mould.tube(steel, Array.from({ length: 21 }, (_, step): Vec => { const turn = (step / 20) * Math.PI; return [Math.cos(turn) * 66, 4, 176 + Math.sin(turn) * 106]; }), 2.4, 7);
        mould.lathe({ kind: "wood", colour: "#7b4a2c" }, 0, 4, 276, eased([[0, 0], [7, 0], [7, 12], [0, 12]], 2), 16);
    });

export const microscope = (): Mould =>
    model("camp microscope", (mould) => {
        mould.slab(dark, [softly([[-62, -28], [44, -28], [58, -16], [58, 18], [44, 30], [-62, 30], [-70, 18], [-26, 10], [-26, -10], [-70, -16]], 8)], 0, 15, 5);
        mould.post(dark, 30, 0, 12, 14, 46, 3, 11);
        mould.tube(dark, flowing([[30, 0, 54], [50, 0, 80], [62, 0, 118], [54, 0, 160], [30, 0, 184], [12, 0, 190]]), (share) => 11 - 3 * share, 14);
        mould.box(dark, -14, 0, 86, 92, 66, 7, 3);
        mould.box(gilt, -14, 0, 92, 84, 58, 2, 1);
        mould.box({ kind: "enamel", colour: "#bfe0e2" }, -14, 6, 94, 66, 20, 2, 0.6);
        mould.ball(gloss("#cf5a73"), -14, 6, 96, 8, 5, 1);
        for (const side of sides) mould.tube(steel, [[18, side * 22, 95], [-6, side * 15, 98], [-24, side * 12, 96]], 1.6, 6);
        mould.within(placed(moved(-14, 4, 48), spun(-0.7, 0), spun(0.4, 1)), () => { mould.lathe(gilt, 0, 0, 0, eased([[0, 0], [19, 0], [19, 4], [16, 5], [0, 4]], 1), 30); mould.ball({ kind: "enamel", colour: "#cfe4ea" }, 0, 0, 4, 15, 15, 1); });
        mould.within(placed(moved(-14, 0, 101), spun(0.15, 1)), () => {
            mould.lathe(gilt, 0, 0, 0, eased([[0, 0], [6, 0], [8, 10], [13, 14], [13, 32], [18, 36], [18, 118], [14, 122], [14, 144], [19, 147], [19, 158], [0, 160]], [0, 1, 2, 2, 2, 2, 2, 2, 1.4, 2, 3, 0]), 30);
            mould.tube(dark, ringOf(18.4, 44, 32), 1.5, 6);
            mould.tube(dark, ringOf(18.4, 108, 32), 1.5, 6);
            mould.lathe(dark, 0, 0, 147, eased([[0, 0], [20, 0], [20, 8], [14, 13], [0, 13]], 2), 28);
        });
        for (const [x, z, reach] of [[58, 132, 17], [46, 96, 11]] as const) mould.within(placed(moved(x, 13, z), spun(-Math.PI / 2, 0)), () => {
            mould.lathe(gilt, 0, 0, 0, eased([[0, 0], [reach, 0], [reach, 9], [reach - 4, 11], [0, 10]], 1.4), 28);
            for (let rib = 0; rib < 16; rib++) mould.box(gilt, Math.cos((rib / 16) * whole) * reach, Math.sin((rib / 16) * whole) * reach, 0, 2.4, 2.4, 9, 0.8);
        });
    });

export const magnifier = (): Mould =>
    model("camp magnifier", (mould) => {
        mould.lathe(gilt, 0, 0, 0, eased([[56, 5], [56, 12], [66, 12], [66, 0], [56, 0], [56, 5]], [0, 2, 3, 2, 1, 0]), 60);
        mould.within(placed(moved(64, 0, 6), spun(Math.PI / 2, 1)), () => {
            mould.lathe(gilt, 0, 0, 0, eased([[0, 0], [5, 0], [6, 14], [10, 18], [10, 28], [0, 28]], 1.6), 20);
            mould.lathe({ kind: "painted", colour: "#6f2f26" }, 0, 0, 26, eased([[0, 0], [9, 0], [12, 20], [10, 70], [13, 104], [8, 114], [0, 116]], [0, 2, 12, 20, 8, 4, 0]), 24);
        });
    });

const plumes = [["#2f86c9", "#174c80", "#9fd4ee"], ["#d8493a", "#f0b23e", "#2f7fbf"], ["#a87a50", "#5f3f2a", "#e2c79c"]] as const;
export const feather = (variant: number): Mould =>
    model(`camp feather ${variant % 3}`, (mould) => {
        const [main, bar, tip] = plumes[variant % 3].map(colourOf);
        const spine = (along: number): Flat => [along * 210 - 105, 15 * Math.sin(along * 2.6 + 0.2)];
        for (const side of sides) for (const [part, [from, to]] of ([[0.2, 0.44], [0.45, 0.7], [0.71, 1]] as const).entries()) {
            const along = (share: number) => from + (to - from) * share;
            const half = (at: number) => side * (side > 0 ? 21 : 15) * Math.min(1, (at - 0.14) * 5) * Math.sqrt(Math.max(0, 1.02 - at ** 5));
            formed(mould, "cotton", 9, 13, (across, down) => {
                const at = along(down);
                const [x, y] = spine(at);
                return [x + across * 20 * (1 - 0.4 * at) + (part === 1 ? 3 : 0) * across, y + across * half(at), 2 + 7 * Math.sin(across * 2.2) + 9 * at * at];
            }, (across, down) => {
                const at = along(down);
                const band = variant % 3 === 1 ? (at > 0.74 ? 1 : 0) : Math.sin(at * 46 - across * 5) > 0.5 && across > 0.24 ? 1 : 0;
                const [one, other] = [band ? bar : main, tip];
                const share = Math.max(0, at - 0.82) * 4 + (variant % 3 === 1 && across > 0.8 ? 0.5 : 0);
                return [0, 1, 2].map((place) => one[place] + (other[place] - one[place]) * Math.min(1, share)) as unknown as Vec;
            }, false);
        }
        mould.tube(clay("#eadcc0"), Array.from({ length: 13 }, (_, step): Vec => { const at = step / 12; const [x, y] = spine(at); return [x, y, 3.4 + 9 * at * at]; }), (share) => 2.6 - 1.8 * share, 7);
    });

const pinnedWings = (variant: number): Mould =>
    model(`camp wings ${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const fore: readonly Flat[] = ([[[3, -6], [26, -34], [60, -48], [72, -40], [64, -16], [36, 2], [5, 4]], [[3, -6], [30, -40], [66, -44], [70, -30], [54, -8], [32, 4], [5, 4]], [[3, -5], [20, -30], [46, -44], [60, -34], [54, -10], [30, 3], [5, 4]]] as const)[kind % 3];
        const hind: readonly Flat[] = kind === 1 || kind === 3 ? [[4, 0], [34, 2], [48, 18], [40, 36], [34, 62], [27, 60], [26, 40], [12, 30]] : [[4, 0], [36, 0], [52, 16], [46, 38], [28, 48], [12, 32]];
        const drawn = (loop: readonly Flat[], share: number): Flat[] => {
            const [x, y] = [loop.reduce((sum, spot) => sum + spot[0], 0) / loop.length, loop.reduce((sum, spot) => sum + spot[1], 0) / loop.length];
            return softly(loop.map(([atX, atY]): Flat => [x + (atX - x) * share, y + (atY - y) * share]), 9);
        };
        for (const side of sides) mould.within(placed(sized(side, 1, 1), spun(-0.2, 1)), () => {
            for (const [loop, low] of [[hind, 3], [fore, 5]] as const) {
                mould.slab(second, [drawn(loop, 1)], low, 1.4, 0.7);
                mould.slab(tinted, [drawn(loop, 0.74)], low + 1.2, 1, 0.5);
            }
            for (const [x, y, reach] of [[56, -36, 3], [60, -27, 2.4], [40, 28, 3.4], [32, 35, 2.6]] as const) mould.ball(clay("#f3e6c4"), x * (kind === 2 ? 0.86 : 1), y, y < 0 ? 7 : 5, reach, reach * 0.8, 0.8);
            if (kind > 2) { mould.ball(second, 34, -20, 7.2, 5, 5, 0.8); mould.ball(clay("#f3e6c4"), 34, -20, 7.8, 2.2, 2.2, 0.8); }
            mould.tube(clay("#3a2a24"), [[1, -18, 7], [8, -34, 8], [15, -42, 7]], 0.8, 5);
        });
        mould.blob(clay("#4a3529"), 0, 6, 6, 4.4, 20, 4.6, 0.08, 2, 1, 14);
        mould.ball(clay("#3a2a24"), 0, -16, 6.4, 4.6, 4.6, 4.2);
        mould.tube(steel, [[0, -4, 8], [0, -4, 26]], 0.7, 5);
        mould.ball(gloss(of(["#d8493a", "#f0c24a", "#f3ead2"], kind)), 0, -4, 27, 2.8);
    });

export const pressed = (variant: number): Mould =>
    model(`camp pressed ${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const spine = (at: number): Flat => [18 * Math.sin(at * 2.1 + kind), 92 - at * 184];
        mould.tube(tinted, Array.from({ length: 9 }, (_, step): Vec => { const [x, y] = spine(step / 8); return [x, y, 1.4]; }), (share) => 1.7 - share, 5);
        const pairs = [15, 6, 4][kind];
        for (let leaf = 0; leaf < pairs; leaf++) for (const side of sides) {
            const at = 0.2 + (0.78 * leaf) / pairs;
            const [x, y] = spine(at + (kind ? side * 0.05 : 0));
            const long = kind === 0 ? 33 * Math.sin(Math.min(1, (1.08 - at) * 1.5) * 1.5) : 19 - 5 * at;
            mould.within(placed(moved(x, y, 1.2 + 0.1 * leaf), spun(side > 0 ? -0.5 + 0.2 * at : Math.PI + 0.5 - 0.2 * at)), () => mould.ball(leaf % 3 === 1 ? second : tinted, long, 0, 0, long, kind ? 11 : 4.4, 1));
        }
        if (kind === 2) for (let petal = 0; petal < 9; petal++) mould.within(placed(moved(...spine(1), 1.6), spun((petal / 9) * whole)), () => mould.ball(clay("#c98a9c"), 17, 0, 0, 13, 5.6, 1));
        if (kind === 2) mould.ball(clay("#d0a24a"), ...spine(1), 2.4, 7, 7, 1.6);
    });

export const seedPod = (variant: number): Mould =>
    model(`camp pod ${variant % 4}`, (mould) => {
        const kind = variant % 4;
        if (kind === 0) {
            mould.lathe(clay("#8a7448"), 0, 0, 0, eased([[0, 0], [10, 0], [22, 14], [37, 26], [36, 33], [0, 31]], [0, 3, 8, 3, 2, 0]), 34);
            for (let hole = 0; hole < 9; hole++) {
                const [turn, out] = [hole * 0.79, hole < 8 ? 25 : 0];
                mould.ball(clay("#4b3a24"), Math.cos(turn) * out, Math.sin(turn) * out, 32, 6.6, 6.6, 1.4);
                if (hole % 4 !== 1) mould.ball(gloss("#6f8a45"), Math.cos(turn) * out, Math.sin(turn) * out, 32.4, 4.4, 4.4, 3.4);
            }
            mould.tube(clay("#7b6a3f"), [[-6, 4, 10], [-30, 14, 8], [-62, 12, 5], [-86, 20, 4]], 4, 8);
        } else if (kind === 1) {
            mould.tube(clay("#7a4026"), Array.from({ length: 25 }, (_, step): Vec => { const at = step / 24; return [at * 150 - 75, 26 * Math.sin(at * 2.8), 8]; }), (share) => 4 + 7 * Math.sin(share * Math.PI) ** 0.5 + 2.4 * Math.cos(share * 44), 10);
        } else if (kind === 2) {
            mould.blob(clay("#9a6a35"), 0, 0, 17, 21, 21, 19, 0.06, 4, 1.4, 24);
            for (let thorn = 0; thorn < 46; thorn++) {
                const [turn, up] = [thorn * 2.4, 1 - (thorn / 46) * 1.5];
                const out = Math.sqrt(1 - up * up);
                mould.tube(clay("#7d5128"), [[Math.cos(turn) * out * 19, Math.sin(turn) * out * 19, 17 + up * 18], [Math.cos(turn) * out * 31, Math.sin(turn) * out * 31, 17 + up * 29]], (share) => 2.4 - 2 * share, 5);
            }
        } else {
            for (const side of sides) mould.within(placed(moved(side * 13, 0, 9), spun(side * 0.3)), () => {
                mould.blob(gloss("#8f3f2a"), 0, 0, 0, 12, 16, 9, 0.05, 2, 1.2, 20);
                mould.blob(clay("#c9a06a"), 0, -13, 0.6, 12.6, 9, 9.6, 0.1, 6, 2, 20);
                mould.tube(clay("#6d4a2c"), [[0, -20, 2], [2, -30, 5]], 1.6, 6);
            });
        }
    });

export const tinMug = (): Mould =>
    model("camp mug", (mould) => {
        const [coat, rim] = [{ kind: "enamel", colour: "#ffffff", tint: 1 } satisfies Skin, gloss("#26344a")];
        mould.lathe(coat, 0, 0, 0, eased([[0, 0], [45, 0], [48, 5], [48, 88], [44, 88], [43, 60]], [0, 4, 3, 2, 2, 0]), 48);
        mould.tube(rim, ringOf(46.4, 88.6, 48), 2.6, 8);
        mould.lathe(gloss("#5b3320"), 0, 0, 66, [[0, 6, 0, 1], [44, 6, 0, 1]], 40);
        mould.lathe(gloss("#8a5634"), 0, 0, 66.4, [[37, 6, 0, 1], [43.6, 6, 0, 1]], 40);
        mould.tube(coat, flowing([[44, 8, 74], [68, 12, 76], [81, 14, 56], [73, 13, 32], [46, 8, 22]]), 5.4, 10);
        mould.tube(rim, flowing([[62, 14, 80], [76, 17, 74], [84, 18, 58], [82, 18, 46]]), (share) => 2.2 * Math.sin(Math.min(0.97, share + 0.03) * Math.PI) ** 0.5, 6);
        for (const [turn, up, reach] of [[1.2, 14, 6], [2.1, 52, 4.4], [0.7, 40, 3]] as const) mould.within(placed(spun(turn), moved(47.6, 0, up)), () => mould.ball(rim, 0, 0, 0, 1.4, reach, reach * 0.8));
    });

export const paintTin = (tones: readonly string[]): Mould =>
    model(`camp paints ${tones.join()}`, (mould) => {
        const tin = gloss("#2b2f38");
        mould.box(tin, 0, 34, 0, 244, 96, 17, 6);
        mould.box(gloss("#e8dcc2"), 0, 34, 14, 230, 82, 4, 3);
        for (const [place, tone] of tones.entries()) {
            const [x, y] = [-94 + (place % 5) * 47, 14 + Math.floor(place / 5) * 40];
            mould.box(gloss("#d8ccb2"), x, y, 15, 42, 35, 5, 3);
            mould.box(clay(tone), x, y, 18, 35, 28, 4, 3);
            mould.ball(gloss(mixed(tone, "#000000", 0.14)), x + 3, y + 1, 21.6, 11, 8, 1.1);
        }
        mould.within(placed(moved(0, -16, 16), spun(0.5, 0)), () => {
            mould.box(tin, 0, -46, 0, 244, 92, 9, 4);
            mould.box(gloss("#e8dcc2"), 0, -46, 6, 230, 78, 4, 3);
            for (const [place, tone] of [tones[0], tones[3], tones[6]].entries()) {
                mould.ball(gloss("#cdc0a4"), -74 + place * 74, -46, 9.4, 31, 27, 1.4);
                mould.blob(gloss(mixed(tone, "#e8dcc2", 0.35)), -76 + place * 74, -44, 10.2, 21, 15, 1.4, 0.5, place * 3, 1.4, 22);
            }
        });
        for (const side of sides) mould.tube(steel, [[side * 78, -15, 17], [side * 100, -15, 17]], 4, 8);
    });

export const pencilOf = (long: number): Mould =>
    model(`camp pencil ${long}`, (mould) => mould.within(placed(moved(0, 0, 6), spun(Math.PI / 2, 1)), () => {
        mould.lathe({ kind: "painted", colour: "#ffffff", tint: 1 }, 0, 0, -long / 2, eased([[0, 0], [6.6, 0], [6.6, long - 24], [0, long - 24]], 0.4), 6);
        mould.lathe({ kind: "wood", colour: "#e2b77f" }, 0, 0, long / 2 - 24, eased([[6.6, 0], [2.2, 16], [0, 16]], 0), 12);
        mould.lathe(tinted, 0, 0, long / 2 - 8, eased([[2.3, 0], [0.4, 8], [0, 8]], 0), 10);
        mould.lathe(gilt, 0, 0, -long / 2 - 8, eased([[0, 0], [7, 0], [7, 10], [0, 10]], 1), 16);
        mould.lathe(clay("#d9808a"), 0, 0, -long / 2 - 18, eased([[0, 0], [6.4, 0], [6.4, 11], [0, 11]], [0, 3, 0, 0]), 16);
    }));
export const brushOf = (long: number): Mould =>
    model(`camp brush ${long}`, (mould) => mould.within(placed(moved(0, 0, 6), spun(Math.PI / 2, 1)), () => {
        mould.lathe({ kind: "painted", colour: "#ffffff", tint: 1 }, 0, 0, -long / 2, eased([[0, 0], [2, 0], [6.4, long * 0.55], [5, long * 0.7], [0, long * 0.7]], [0, 1, 30, 8, 0]), 14);
        mould.lathe(steel, 0, 0, long * 0.19, eased([[0, 0], [5.4, 0], [6.6, 22], [0, 22]], 0.8), 16);
        mould.lathe({ kind: "felt", colour: "#5a3b28" }, 0, 0, long * 0.19 + 20, eased([[6, 0], [8, 10], [5, 24], [0.6, 36], [0, 36]], [0, 5, 6, 1, 0]), 16);
        mould.lathe(second, 0, 0, long * 0.19 + 37, eased([[6.4, 0], [4, 9], [0.8, 20], [0, 20]], [0, 3, 1, 0]), 14);
    }));

export const jungleLeaf = (variant: number): Mould =>
    model(`camp leaf ${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const rib = (at: number): Vec => [at * 300, 0, 70 * Math.sin(at * 1.9) - 66 * at * at];
        const half = (at: number) => (kind === 1 ? 62 * Math.sin(Math.min(1, at * 1.08) * Math.PI) ** 0.6 : 150 * Math.sin(Math.min(1, at * 0.92 + 0.16) * Math.PI) ** 0.55);
        const lobes = kind === 0 ? 7 : kind === 1 ? 1 : 9;
        for (const side of sides) for (let lobe = 0; lobe < lobes; lobe++) {
            const [from, to] = [lobe / lobes, (lobe + (kind === 1 ? 1 : kind === 0 ? 0.86 : 0.97)) / lobes];
            mould.sheet({ kind: "clay", colour: "#ffffff", tint: lobe % 2 ? 2 : 1 }, 9, kind === 1 ? 26 : 7, (across, down) => {
                const narrow = kind === 0 ? 1 - 0.36 * Math.max(0, across - 0.3) ** 1.5 * 2 * Math.abs(down - 0.5) * 2 : 1;
                const at = (from + to) / 2 + (to - from) * (down - 0.5) * narrow;
                const [x, , z] = rib(at);
                const out = across * half(at) * (kind === 0 ? 1 - 0.24 * (2 * down - 1) ** 4 : 1);
                return [x + out * (kind === 1 ? 0.18 : 0.42), side * out, z + 16 * Math.sin(across * 2.4) - 40 * across * across + 3 * Math.sin(down * Math.PI)];
            }, side);
        }
        mould.tube({ kind: "clay", colour: "#d7e6a8", tint: 1 }, [[-130, 0, -60], [-60, 0, -20], ...Array.from({ length: 11 }, (_, step): Vec => { const [x, y, z] = rib(step / 10); return [x, y, z + 1.4]; })], (share) => 6 - 4.6 * share, 7);
        if (kind !== 1) return;
        for (const side of sides) for (let vein = 1; vein < 9; vein++) mould.tube({ kind: "clay", colour: "#d7e6a8", tint: 1 }, [0, 0.5, 0.94].map((across): Vec => { const at = vein / 9.4; const out = across * half(at); const [x, , z] = rib(at); return [x + out * 0.18, side * out, z + 16 * Math.sin(across * 2.4) - 40 * across * across + 1]; }), 1.1, 5);
    });

const stagBeetle = (variant: number): Mould =>
    model(`camp beetle ${variant % 2}`, (mould) => {
        const [coat, neck] = [["#2f7a55", "#1d4f58"], ["#7a3a6a", "#43284f"]][variant % 2].map(gloss);
        sculpt(mould, coat, 1.8, [egg(-10, 0, 9, 26, 18, 13)], [{ skin: gloss("#1c2a26"), lumps: [where((_, y) => Math.abs(y) - 0.9), above(14)] }]);
        sculpt(mould, neck, 1.6, [egg(19, 0, 9, 11, 14, 9), egg(31, 0, 8, 7, 9, 6, 2), ...both((side) => limb([[35, side * 5, 8], [46, side * 9, 9], [54, side * 4, 10]], 2.4, 1, 1))]);
        for (const side of sides) {
            for (const [x, out, on] of [[16, 25, 12], [0, 29, 0], [-16, 27, -12]] as const) mould.tube(gloss("#22302c"), [[x, side * 12, 7], [x + on * 0.5, side * out * 0.8, 12], [x + on, side * (out + 6), 0]], 1.7, 6);
            eye(mould, 33, side * 6, 11, 1.8, side * 0.9);
        }
    });

export const compass = (): Mould =>
    model("camp compass", (mould) => {
        mould.lathe(gilt, 0, 0, 0, eased([[0, 0], [33, 0], [35, 4], [33, 12], [27, 12], [26, 8], [0, 8]], [0, 2, 3, 2, 1, 1, 0]), 40);
        mould.lathe(gloss("#efe4ca"), 0, 0, 8.4, [[0, 0, 0, 1], [26, 0, 0, 1]], 36);
        for (const [turn, tone] of [[-1.2, "#c4453a"], [1.94, "#3b4a5e"]] as const) mould.within(spun(turn), () => mould.slab(clay(tone), [[[0, -4], [22, 0], [0, 4]]], 9.4, 2, 0.6));
        for (let mark = 0; mark < 8; mark++) mould.within(spun((mark / 8) * whole), () => mould.box(clay("#6d5a44"), 22, 0, 8.4, mark % 2 ? 3 : 6, 1.6, 0.8, 0.2));
        mould.tube(gilt, Array.from({ length: 13 }, (_, step): Vec => [Math.cos(step / 1.91) * 8 + 24, Math.sin(step / 1.91) * 8 - 34, 4]), 2, 6);
    });

const inks = "#4c3a2c";

export const lying = (toys: Diorama, mould: Mould, x: number, y: number, turn = 0, size = 1, tint = "#ffffff", other = tint, z = 0): void => toys.copy(mould, placed(moved(x, y, z), spun(turn), sized(size)), tint, other);
export const turned = (toys: Diorama, print: Print, x: number, y: number, turn: number, shape: () => void, drawing: (print: Print) => void): void => {
    toys.loose.within(placed(moved(x, y, 0), spun(turn)), shape);
    print.save();
    print.translate(x, y);
    print.rotate(turn);
    drawing(print);
    print.restore();
};
export const inked = (print: Print, colour: string, width: number, ...lines: readonly (readonly Flat[])[]): void => {
    Object.assign(print, { strokeStyle: colour, lineWidth: width, lineCap: "round", lineJoin: "round" });
    for (const line of lines) {
        print.beginPath();
        for (const [x, y] of line.length > 2 ? curved(line, 6) : line) print.lineTo(x, y);
        print.stroke();
    }
};
export const spotted = (print: Print, colour: string, ...spots: readonly (readonly [x: number, y: number, wide: number, high?: number, turn?: number])[]): void => {
    print.fillStyle = colour;
    for (const [x, y, wide, high = wide, turn = 0] of spots) {
        print.beginPath();
        print.ellipse(x, y, wide, high, turn, 0, whole);
        print.fill();
    }
};

export const wingTray = (toys: Diorama, [x, y]: Flat, turn: number): void => {
    const spot = (atX: number, atY: number): Flat => [x + atX * Math.cos(turn) - atY * Math.sin(turn), y + atX * Math.sin(turn) + atY * Math.cos(turn)];
    toys.loose.within(placed(moved(x, y, 0), spun(turn)), () => {
        toys.loose.slab({ kind: "painted", colour: "#6b3f28" }, [oblong(-184, -122, 184, 122, 10), oblong(-168, -106, 168, 106, 5)], 0, 34, 4);
        toys.loose.box({ kind: "felt", colour: "#d9c69c" }, 0, 0, 0, 344, 220, 7, 1);
        for (const [atX, atY, wide] of [[-108, -24, 54], [2, -20, 62], [110, -26, 50], [-108, 70, 60], [6, 71, 48], [112, 68, 56]] as const) {
            toys.loose.box({ kind: "paper", colour: "#efe3c6" }, atX, atY, 6, wide, 15, 1.6, 0.5);
            for (const [line, share] of [[-2.4, 0.66], [2.6, 0.42]] as const) toys.loose.box({ kind: "paper", colour: "#7d6a55" }, atX - 4, atY + line, 7.2, wide * share, 1.7, 0.8, 0.2);
        }
        for (const side of sides) toys.loose.box({ kind: "metal", colour: "#c9963f" }, side * 60, 124, 8, 26, 7, 14, 2);
    });
    for (const [kind, atX, atY, size, tint, other] of [[0, -108, -66, 0.68, "#3f8fd2", "#1b2c4c"], [1, 2, -70, 0.76, "#e9c04a", "#2e2622"], [2, 112, -64, 0.72, "#d96a35", "#4a261c"], [3, -106, 24, 0.68, "#8cbf7c", "#4f7a54"], [4, 6, 28, 0.78, "#c98fae", "#6b3a58"], [2, 112, 26, 0.7, "#ece2c8", "#8d7a5e"]] as const) lying(toys, pinnedWings(kind), ...spot(atX, atY), turn + 0.05 * (kind - 2), size, tint, other, 7);
};

export const fieldBook = (toys: Diorama, print: Print, x: number, y: number, turn: number): void => {
    const pageOf = (side: number) => (across: number, down: number): Vec => [side * across * 158, (down - 0.5) * 214, 7 + 17 * Math.sin(Math.min(1, across * 1.25 + 0.05) * Math.PI) ** 0.8 * (1 - across * 0.45)];
    turned(toys, print, x, y, turn, () => {
        for (const side of sides) toys.loose.box({ kind: "cloth", colour: "#5b2f2a" }, side * 85, 0, 0, 170, 232, 6, 3);
        for (const side of sides) for (const deep of [0, 3.2]) toys.loose.sheet({ kind: "paper", colour: deep ? "#eadcb9" : "#cbb88f" }, 16, 5, (across, down) => { const [x, y, z] = pageOf(side)(across, down); return [x * (deep ? 1 : 1.02), y * (deep ? 1 : 1.014), z + deep]; }, side);
        toys.loose.tube({ kind: "cloth", colour: "#c4453a" }, [[4, -108, 10], [10, 0, 12], [4, 108, 9], [12, 140, 2]], 2.6, 6);
    }, (page) => {
        const rib: Flat[] = [[-118, 66], [-96, 20], [-78, -26], [-66, -84]];
        inked(page, inks, 2.6, rib);
        for (let leaf = 0; leaf < 7; leaf++) {
            const [x, y] = curved(rib, 7)[3 + leaf * 2];
            for (const side of sides) if (leaf < 5 || side < 0) { const [atX, atY] = [x + side * (34 - leaf * 3.4), y - 15]; inked(page, inks, 1.7, [[x, y], [(x + atX) / 2, (y + atY) / 2 - 9], [atX, atY]], [[x, y], [(x + atX) / 2, (y + atY) / 2 + 6], [atX, atY]]); if (leaf < 3) spotted(page, "rgba(96, 138, 74, 0.5)", [(x + atX) / 2, (y + atY) / 2 - 1, 17 - leaf * 2, 7, -0.4 * side]); }
        }
        for (const [line, long] of [92, 74, 88, 80, 40].entries()) inked(page, alpha(inks, 0.55), 1.8, [[36, -84 + line * 13], [36 + long * 0.5, -86 + line * 13], [36 + long, -84 + line * 13]]);
        inked(page, inks, 2.2, [[62, 40], [56, 10], [84, -6], [110, 12], [104, 44], [84, 56], [62, 40]], [[84, -6], [84, 56]], [[60, 6], [44, -4]], [[108, 6], [124, -4]], [[58, 26], [40, 26]], [[110, 28], [128, 30]], [[64, 44], [50, 58]], [[104, 46], [118, 60]]);
        spotted(page, "rgba(63, 122, 92, 0.55)", [73, 24, 11, 24, 0.1]);
    });
};

const eaten: readonly Flat[] = [[-178, -116], [176, -112], [181, 108], [-52, 118], [-60, 100], [-78, 104], [-86, 84], [-104, 92], [-116, 66], [-134, 72], [-142, 50], [-160, 54], [-166, 28], [-182, 26]];
export const jungleMap = (toys: Diorama, print: Print, x: number, y: number, turn: number): void => {
    turned(toys, print, x, y, turn, () => {
        toys.loose.slab({ kind: "paper", colour: "#d5b981" }, [eaten], 0, 1.8, 0.8);
        for (const [x, y, wide, bend] of [[176, -108, 40, 1], [-176, -112, 30, -1]] as const) toys.loose.sheet({ kind: "paper", colour: "#b6965f" }, 9, 7, (across, down) => [x - bend * across * wide, y + down * 50 * (1 - across), 2 + 20 * Math.sin(across * 1.7)], bend);
    }, (map) => {
        map.beginPath();
        for (const [x, y] of eaten) map.lineTo(x * 0.98, y * 0.98);
        map.clip();
        map.fillStyle = "#6c9150";
        map.fillRect(-190, -10, 380, 140);
        spotted(map, "#6c9150", [-92, -18, 92, 44, -0.2], [70, -12, 130, 34, 0.16], [150, -40, 60, 40]);
        spotted(map, "#4f7a42", [-120, 24, 40, 20, 0.3], [-20, 62, 54, 22, -0.2], [60, 10, 44, 18, 0.2], [140, 74, 46, 24]);
        inked(map, "#6fa9c4", 9, [[186, -4], [120, 8], [92, 44], [26, 34], [-14, 6], [-60, 10], [-104, -28], [-150, -70], [-160, -120]]);
        for (const reach of [30, 21, 12]) { map.beginPath(); map.ellipse(128, -62, reach * 1.3, reach, -0.2, 0, whole); Object.assign(map, { strokeStyle: "#9c7a48", lineWidth: 2 }); map.stroke(); }
        map.setLineDash([9, 8]);
        inked(map, "#b8402f", 4, [[-24, 88], [10, 60], [64, 76], [104, 60], [118, 30], [82, -30]]);
        map.setLineDash([]);
        inked(map, "#b8402f", 6, [[70, -44], [92, -22]], [[92, -44], [70, -22]]);
        for (const [x, y] of [[-70, -76], [-30, -86], [-52, -60], [20, -70]] as const) inked(map, "#8a6d42", 2.4, [[x - 13, y + 8], [x, y - 9], [x + 13, y + 8]]);
    });
};

export const beetleGlass = (toys: Diorama, x: number, y: number): void => {
    toys.loose.lathe({ kind: "painted", colour: "#a07546" }, x, y, 0, eased([[0, 0], [66, 0], [66, 8], [0, 8]], [0, 2, 3, 0]), 44);
    lying(toys, stagBeetle(0), x - 4, y + 2, -0.5, 1, "#ffffff", "#ffffff", 8);
    toys.upright(x, y, 8, () => {
        const { loose } = toys;
        const bell = (reach: number, front: number, from: number, to: number) => Array.from({ length: 61 }, (_, step): Vec => {
            const at = from + ((to - from) * step) / 60;
            const turn = Math.PI * (1 - clamp(at, 0, 1));
            return [Math.cos(turn) * reach, front, 58 * (at < 0 ? 1 + at : at > 1 ? 2 - at : 1) + Math.sin(turn) * reach];
        });
        const tapered = (thick: number) => (share: number) => thick * Math.sin(Math.min(0.97, share + 0.03) * Math.PI) ** 0.5;
        loose.tube(gloss("#8fb2bb"), Array.from({ length: 49 }, (_, step): Vec => { const turn = (step / 48) * whole; return [Math.cos(turn) * 53, (Math.sin(turn) * 53) / lean, 2]; }), 2.2, 8);
        loose.tube(gloss("#c3dade"), bell(53, 0, -1, 2), 1.5, 8);
        loose.lathe(gloss("#cfe4e6"), 0, 0, 108, eased([[0, 0], [4, 0], [3.4, 5], [8.6, 10], [8, 17], [0, 20]], [0, 1, 1, 3, 4, 0]), 22);
        for (const [reach, from, to, thick] of [[43, -0.34, 0.36, 3], [36, 0.1, 0.27, 1.6], [45, 1.2, 1.74, 1.9]] as const) loose.tube(gloss("#e9f6f4"), bell(reach, 14, from, to), tapered(thick), 7);
    });
};

export const pencilJar = (toys: Diorama, x: number, y: number): void => {
    toys.upright(x, y, 0, () => {
        const { loose } = toys;
        for (const [atX, atY, side, high, tone, kind] of [[-26, -12, -20, 176, "#c4453a", 0], [-6, -22, -4, 204, "#d99b32", 0], [14, -20, 12, 190, "#3f6f9c", 1], [30, -8, 34, 168, "#5f8f52", 0], [-34, 6, -40, 150, "#8a5a3a", 1], [36, 4, 46, 142, "#a85a7c", 0]] as const) {
            const shaft = placed(moved(atX, atY, 40), spun(Math.atan2(side, high), 1), moved(0, 0, high / 2 - 30));
            toys.copy(kind ? brushOf(high) : pencilOf(high), placed(shaft, spun(-Math.PI / 2, 1), moved(0, 0, -6)), tone, kind ? "#7fb3cf" : tone);
        }
        loose.lathe(gloss("#d8c49a"), 0, 0, 0, eased([[0, 0], [48, 0], [53, 8], [51, 96], [55, 104], [55, 112], [49, 112], [47, 80]], [0, 5, 20, 8, 3, 3, 2, 0]), 48);
        for (const [z, high, tone] of [[26, 6, "#3f6a72"], [38, 26, "#c97b45"], [70, 6, "#3f6a72"]] as const) loose.lathe(gloss(tone), 0, 0, z, eased([[52, 0], [53.6, 0.5], [53.4, high - 0.5], [51, high]], 0.4), 48);
        for (let mark = 0; mark < 12; mark++) loose.within(spun((mark / 12) * whole + 0.1), () => loose.box(clay("#f0dfb4"), 53, 0, 44, 1.6, 8, 14, 0.8));
    });
};

export const chameleon = (isAwake: boolean): Mould =>
    model(`camp chameleon ${isAwake}`, (mould) => {
    const green = clay("#78b04a");
    const curl = Array.from({ length: 22 }, (_, step): Vec => { const [turn, reach] = [step * 0.42, 25 * 0.93 ** step]; return [76 + 14 * Math.min(1, step / 4) + Math.sin(turn) * reach, 2, -34 - Math.cos(turn) * reach * 1.05 + 24]; });
    sculpt(mould, green, 2.4, [
        egg(6, 0, 4, 47, 17, 24, 6), egg(-10, 0, 10, 30, 15, 20, 6), ...limb([[44, 0, 4], [60, 0, 2], [76, 2, -8 + 1]], 13, 8, 5), ...limb(curl, 8, 3, 1),
        egg(-54, 0, 10, 25, 15, 15, 5), bone([-50, 0, 18], [-28, 0, 40], 12, 4, 4), bone([-66, 0, 6], [-78, 0, 4], 9, 6, 4),
        ...sides.flatMap((side) => [...limb([[-24, side * 10, 0], [-34, side * 20, -10], [-30, side * 24, -30]], 6.4, 5, 3), egg(-32, side * 24, -34, 9, 5, 5, 2), ...limb([[34, side * 10, -2], [42, side * 21, -12], [34, side * 24, -30]], 7, 5, 3), egg(33, side * 24, -34, 10, 5, 5, 2)]),
    ], [
        { skin: clay("#e3b04a"), lumps: [-22, -2, 18, 38].map((x, place) => egg(x + 4, 0, 14, 5.4, 22, 17 - place, 0, spun(-0.3, 1))) },
        { skin: clay("#c9d98a"), lumps: [egg(2, 0, -20, 52, 20, 9, 0), egg(-66, 0, -4, 22, 16, 6.4, 0)] },
    ]);
    for (let spike = 0; spike < 10; spike++) mould.ball(clay("#e3b04a"), -22 + spike * 7.4, 0, 28.4 - ((spike - 3) ** 2) * 0.28, 3, 2, 5);
    mould.tube(clay("#4f7a34"), [[-84, 9, 1], [-72, 14.4, 0], [-56, 15.6, 2.6]], 1.1, 6);
    for (const side of sides) {
        mould.blob(clay("#a5cc66"), -57, side * 13, 15, 9.6, 6, 9.6, 0, 0, 1, 18);
        if (isAwake) continue;
        mould.tube(clay("#4f7a34"), [[-65, side * 18, 14.6], [-57, side * 20, 12], [-49, side * 18, 14.6]], 1.2, 6);
    }
    });

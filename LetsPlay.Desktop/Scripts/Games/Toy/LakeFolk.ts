import { clamp } from "../Geometry.ts";
import { bone, clay, egg, gloss, sculpt } from "./Clay.ts";
import { flatToy } from "./Front.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { ink, whole } from "./Props.ts";
import { drawJellyToy, jellyToys, puffer, roundSize } from "./SeaFolk.ts";
import type { Swimmer } from "./SeaLand.ts";
import { limb, skinAt, swim, swimToys } from "./SeaLand.ts";
import type { Wanted } from "./Toys.ts";
import { keepToys } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;
interface Looks {
    back: string;
    side: string;
    belly: string;
    fin: string;
    marks?: "bars" | "spots" | "scales" | "bands" | "stripe" | "waves" | "lights";
    extra?: "eel" | "horn" | "sword" | "crest";
}
interface Finned {
    name: string;
    long: number;
    high: number;
    look?: Looks;
}

const curve = Array.from({ length: 13 }, (_, step): Flat => {
    const [t, left] = [1 - step / 12, step / 12];
    const at = (from: number, one: number, other: number, to: number) => left ** 3 * from + 3 * left * left * t * one + 3 * left * t * t * other + t ** 3 * to;
    return [at(1, 0.76, 0.1, -0.7), at(0.06, 0.94, 1.04, 0.17)];
});
const [white, dark] = [colourOf("#ffffff"), colourOf("#25313a")];
const near = (value: number, spots: readonly number[]): number => Math.min(...spots.map((spot) => Math.abs(value - spot)));

const made = new Map<string, Swimmer>();
const lakeFish = ({ name, long, high, look }: Finned): Swimmer => {
    const had = made.get(name);
    if (had) return had;
    const { back, side, belly, fin, marks, extra } = look!;
    const [top, middle, low, edge] = [back, side, belly, fin].map(colourOf);
    const shape = curve.map(([along, tall]) => [along * long, -tall * high, tall * high * 1.02] as const);
    const thick = high * 0.56;
    const grown = (loop: readonly Flat[]): Flat[] => loop.map(([along, down]) => [along * long, down * high]);
    const at = (along: number, down: number, out = 0): Vec => [along * long, down * high, skinAt(shape, thick, along * long, down * high) + out];
    const reach = clamp(high * 0.27, 3.8, 7.6);
    const [armX, armY, arm] = [0.26 * long, 0.22 * high, grown([[0.08, -0.12], [-0.12, -0.04], [-0.3, 0.26], [-0.28, 0.46], [-0.1, 0.42], [0.06, 0.16]])];
    const isSmall = long < 32;
    const fish: Swimmer = {
        key: `lake ${name}`,
        shape,
        thick,
        tone: (x, y, up) => {
            const along = x / long;
            const plain = blend(blend(top, middle, smooth(-0.92, -0.22, up)), low, smooth(0.22, 0.62, up));
            if (marks === "bars") return blend(plain, dark, 0.62 * smooth(0.055, 0.03, near(along + up * 0.03, [0.32, 0.08, -0.16, -0.38])) * smooth(0.7, 0.3, up));
            if (marks === "bands") {
                const far = near(along + up * up * 0.05, [0.4, -0.08, -0.5]);
                return blend(blend(plain, dark, smooth(0.13, 0.115, far)), white, smooth(0.085, 0.07, far));
            }
            if (marks === "waves") return blend(plain, dark, 0.6 * smooth(0.036, 0.02, near(along + 0.02 * Math.sin(up * 9), [0.36, 0.24, 0.12, 0, -0.12, -0.24, -0.36, -0.48])) * smooth(0.12, -0.12, up));
            if (marks === "stripe") return blend(plain, white, 0.6 * smooth(0.26, 0.12, Math.abs(up + 0.05)) * smooth(0.62, 0.42, along));
            if (marks === "scales") return blend(plain, edge, 0.5 * smooth(0.35, 0.05, Math.abs(Math.sin(x / 5.2 + y / 6) * Math.sin(x / 5.2 - y / 6))) * smooth(0.5, 0.36, along) * smooth(0.95, 0.6, Math.abs(up)));
            return plain;
        },
        fins: [
            [fin, grown(extra === "sword" ? [[0.34, -0.5], [0.16, -1.1], [-0.02, -1.66], [-0.14, -1.6], [-0.2, -1.1], [-0.36, -0.42]] : [[0.24, -0.6], [0.06, -0.98], [-0.1, -1.1], [-0.36, -1], [-0.44, -0.78], [-0.42, -0.36]])],
            [fin, grown([[0.1, 0.6], [-0.06, 0.94], [-0.22, 1.08], [-0.34, 0.98], [-0.36, 0.5]])],
            ...(extra === "crest" ? [0.34, 0.14, -0.06, -0.26] : []).map((spike) => [fin, grown([[spike + 0.09, -0.56], [spike + 0.02, -0.94], [spike - 0.07, -1.3], [spike - 0.1, -1], [spike - 0.13, -0.5]])] as const),
        ],
        tail: [fin, -0.6 * long, 0, grown([[0.12, -0.14], [-0.08, -0.26], [-0.3, -0.78], [-0.4, -0.86], [-0.42, -0.66], [-0.27, 0], [-0.42, 0.66], [-0.4, 0.86], [-0.3, 0.78], [-0.08, 0.26], [0.12, 0.14]])],
        ...(isSmall ? {} : { arm: [fin, armX, armY, arm] as const }),
        eye: [0.66 * long, -0.2 * high, reach],
        more: (mould) => {
            if (isSmall) mould.slab(gloss(fin), [arm.map(([x, y]): Flat => [armX + x, armY + y])], thick * 0.8, 2.4, 1);
            mould.tube(clay("#3a2f3a"), [at(0.95, 0.1, 0.4), at(0.88, 0.2, 0.4), at(0.79, 0.18, 0.4)], 1, 5);
            mould.tube(clay(back), [at(0.44, -0.44, 0.2), at(0.38, -0.1, 0.4), at(0.42, 0.34, 0.2)], 0.9, 5);
            if (marks === "spots") for (const [along, down, wide] of [[0.4, -0.42, 2.6], [0.27, -0.1, 3], [0.2, -0.56, 2.2], [0.09, -0.28, 3.4], [0, 0.12, 2.4], [-0.1, -0.5, 2.8], [-0.17, -0.12, 2.6], [-0.3, -0.36, 2.6], [-0.34, 0.06, 2.1], [-0.47, -0.16, 2.2]]) mould.ball(clay(extra ? fin : "#fff3d8"), ...at(along, down), wide * clamp(long / 56, 1, 1.5), wide, 1.2);
            if (marks === "lights") for (const [along, down] of [[0.52, 0.2], [0.3, 0.36], [0.06, 0.42], [-0.18, 0.36], [-0.4, 0.22]]) mould.ball({ kind: "glow", colour: "#dff7ff", glow: 0.8 }, ...at(along, down, 0.4), 2.7, 2.7, 1.6);
            if (extra === "horn") for (let ring = 0; ring < 9; ring++) mould.within(placed(moved((0.9 + ring * 0.082) * long, (-0.08 - ring * 0.05) * high, 0), spun(-0.24), spun(Math.PI / 2, 1)), () => mould.lathe(gloss(ring % 2 ? "#fff6dc" : "#f3c86a"), 0, 0, 0, eased([[0, 0], [5.6 - ring * 0.5, 1], [4.9 - ring * 0.5, 7.4], [0, 8]], 0.8), 12));
            if (extra === "sword") mould.tube(gloss(side), [[0.86 * long, 0.03 * high, 2], [1.2 * long, 0, 1], [1.6 * long, -0.06 * high, 0]], (share) => 4.4 - share * 3.4, 10);
        },
    };
    made.set(name, fish);
    return fish;
};

const linkOf = ({ name, high, look }: Finned): Wanted => flatToy(`lake ${name} link`, [high * 3.6, high * 3.4], (mould) => {
    const { back, side, belly, fin } = look!;
    const [top, middle, low] = [back, side, belly].map(colourOf);
    mould.box(gloss(fin), 0, -high * 0.86, -1.6, high * 2.3, high * 1.3, 3.2, 1.4);
    mould.wear(gloss("#ffffff"));
    mould.weave(22, 15, (column, row) => {
        const [turn, rise] = [(column / 22) * whole, (row / 14 - 0.5) * Math.PI];
        const [x, round] = [Math.sin(rise), Math.max(0, 1 - Math.abs(Math.sin(rise)) ** 5) ** 0.4];
        const [y, z] = [round * Math.sin(turn), round * Math.cos(turn)];
        mould.dye(blend(blend(top, middle, smooth(-0.8, -0.1, Math.sin(turn))), low, smooth(0.35, 0.7, Math.sin(turn))));
        mould.corner(x * high * 1.2, y * high * 0.86, z * high * 0.7, x ** 9, y, z);
    }, true);
});
const headOf = (eel: Finned): Swimmer => {
    const { high, look, long } = eel;
    const { back, side, belly } = look!;
    const [top, middle, low] = [back, side, belly].map(colourOf);
    const shape: Swimmer["shape"] = [[-1.5, -0.8, 0.8], [-0.6, -0.98, 0.94], [0.5, -0.98, 0.98], [1.3, -0.62, 0.86], [1.9, -0.1, 0.42]].map(([x, from, to]) => [x * high, from * high, to * high] as const);
    return {
        key: `lake ${eel.name} head`,
        shape,
        thick: high * 0.76,
        tone: (_x, _y, up) => blend(blend(top, middle, smooth(-0.8, -0.1, up)), low, smooth(0.35, 0.7, up)),
        eye: [high * 0.9, -high * 0.3, 5],
        more: (mould) => {
            mould.tube(clay("#3a2f3a"), [[1.72, 0.2], [1.3, 0.42], [0.86, 0.4]].map(([x, y]): Vec => [x * high, y * high, skinAt(shape, high * 0.76, x * high, y * high) + 0.4]), 1, 5);
            if (long > 110) for (const lean of [-0.5, 0, 0.5]) mould.tube(gloss(look!.fin), [[high * 0.4, -high * 0.8, 0], [high * (0.2 + lean * 0.8), -high * 1.9, 1]], (share) => 2.6 - share * 1.6, 6);
        },
    };
};
const links = 13;
const drawEelToy = (context: Paint, eel: Finned, beat: number, side: number): boolean => {
    const { long, high } = eel;
    const at = (along: number): Flat => [along * long * side, Math.sin(along * 4.4 - beat) * high * 0.7 * (1.1 - along * 0.6)];
    let isDrawn = true;
    for (let link = 0; link <= links; link++) {
        const along = -0.94 + (link / links) * 1.76;
        const [[x, y], [fromX, fromY], [toX, toY]] = [at(along), at(along - 0.06), at(along + 0.06)];
        const turn = Math.atan2((toY - fromY) * side, (toX - fromX) * side);
        const slim = 0.42 + 0.58 * smooth(-0.95, -0.2, along);
        if (link < links) isDrawn = limb(context, linkOf(eel), x, y, { turn, wide: side, tall: slim }) && isDrawn;
        else {
            context.save();
            context.translate(x, y);
            isDrawn = swim(context, headOf(eel), 0, 0, { side, turn }) && isDrawn;
            context.restore();
        }
    }
    return isDrawn;
};

const leather = (mould: Mould, tone: string, shade: string, [neck, long, wide]: Vec): void => {
    const [light, deep] = [colourOf(tone), colourOf(shade)];
    sculpt(mould, clay("#ffffff"), 2, [bone([-10, neck, 0], [-9, 8, 0], 12.4, 12.6, 4), bone([-8, 12, 0], [long - 16, 14.6, 0], 10, 8.4, 6), egg(long - 12, 14, 0, 14, 9.6, wide, 5), { ...bone([-10, neck - 14, 0], [-10, neck + 1, 0], 8.6, 8, 2), cuts: true }], [], (x, y) => blend(light, deep, clamp(0.3 + 0.9 * lumps(x / 12, y / 12, 3) + 0.5 * smooth(6, 20, y), 0, 1)));
};
const cuff = (mould: Mould, skin: Skin, y: number, thick: number): void => mould.tube(skin, Array.from({ length: 21 }, (_, step): Vec => [-10 + Math.cos((step / 20) * whole) * 12.6, y + Math.sin((step / 20) * whole) * 2.4, Math.sin((step / 20) * whole) * 12.6]), thick, 9);
const lacing = (mould: Mould, colour: string, rows: readonly number[]): void => {
    for (const y of rows) mould.tube(clay(colour), [[-1, y, 10.6], [3.4, y + 1.6, 7.4], [6 + (y + 10) * 0.2, y + 4, 2]], 1.7, 6);
};
const boots: readonly ((mould: Mould) => void)[] = [
    (mould) => {
        leather(mould, "#a5693d", "#5d3a26", [-24, 34, 11]);
        mould.box(clay("#3e2d26"), 3, 23, -13, 61, 8, 26, 3.4);
        cuff(mould, clay("#c98d57"), -25, 4);
        lacing(mould, "#f3dfb0", [-15, -7, 1]);
        for (const [x, y, turn] of [[-19, 8, 0.4], [-22, 2, 1.4], [-16, 14, -0.6]]) mould.within(placed(moved(x, y, 10), spun(turn)), () => mould.ball({ kind: "foliage", colour: "#6f9a4a" }, 5, 0, 0, 7, 3.4, 2));
    },
    (mould) => {
        mould.within(spun(-0.06), () => {
            const sole = (reach: number): Flat[] => Array.from({ length: 36 }, (_, step): Flat => { const turn = (step / 36) * whole; return [Math.cos(turn) * reach, Math.sin(turn) * (reach / 3.3) * (1 + 0.26 * Math.cos(turn) - 0.12 * Math.cos(turn * 2))]; });
            mould.within(moved(0, 6, 0), () => mould.slab(gloss("#2f9a9c"), [sole(37)], -5, 5, 2));
            mould.within(moved(0, 3.4, 0), () => mould.slab(clay("#7fd8cc"), [sole(35)], 0, 5, 2));
            for (const to of [[-9, 2], [0, 9]] as const) mould.tube(gloss("#ff7a9c"), [[23, -1, 5], [10, -9 + to[1] * 0.4, 15], [...to, 5]], 3.6, 9);
            mould.ball(gloss("#fff2b8"), 21, -2, 9, 5.4, 5.4, 4);
        });
    },
    (mould) => {
        leather(mould, "#b9cf52", "#7f9634", [-30, 33, 12]);
        mould.box(clay("#4f5a26"), 3, 25, -13, 60, 9, 26, 3.4);
        cuff(mould, gloss("#fff0c4"), -31, 4.4);
        mould.box(gloss("#fff0c4"), -8, 6, 11, 14, 5, 4, 1.8);
        mould.tube({ kind: "metal", colour: "#d9dde0" }, [[-3, 1, 14], [2, 3.4, 13], [-3, 6, 14]], 1.3, 6);
    },
    (mould) => {
        leather(mould, "#fbf6ec", "#c9cfda", [-26, 33, 11]);
        cuff(mould, clay("#e5525e"), -27, 4.6);
        lacing(mould, "#5b7fb5", [-17, -9, -1]);
        mould.box(clay("#5d6b80"), 2, 18, -9, 56, 5, 18, 2);
        for (const x of [-15, 18]) mould.box({ kind: "metal", colour: "#aebccb" }, x, 23, -3, 7, 9, 6, 1.4);
        mould.tube({ kind: "metal", colour: "#dfe9f2" }, [[-32, 27, 0], [0, 28, 0], [28, 28, 0], [36, 24, 0], [38, 18, 0]], 2.6, 8);
    },
    (mould) => {
        const spine: Vec[] = [[-27, -12, 0], [-16, -9, 0], [-2, 2, 0], [12, 12, 0], [26, 15.4, 0], [33, 16.4, 0]];
        mould.tube(gloss("#d1477f"), spine, (share) => 9.4 - 1.6 * Math.sin(share * Math.PI) - share * 1.8, 16);
        mould.ball(gloss("#d1477f"), 26, 13.6, 0, 11, 7.4, 10);
        mould.tube(clay("#5a2440"), spine.map(([x, y, z]): Vec => [x, y + 7.6, z]), 2.4, 8);
        mould.tube(gloss("#b03a6b"), [[-28, -8, 0], [-27, 8, 0], [-25, 25, 0]], (share) => 5.6 - share * 2.8, 10);
        mould.tube(clay("#ffb3cf"), [[-24, -19, 4], [-14, -17, 9], [-2, -6, 9.4], [6, 3, 8.6]], 1.6, 7);
        for (const lobe of [-1, 1]) mould.within(placed(moved(18, 6, 9), spun(lobe * 0.5)), () => mould.ball(gloss("#ffd257"), lobe * 5, 0, 0, 5.6, 3.8, 2.4));
        mould.ball(gloss("#fff3c4"), 18, 6, 11.4, 2.7, 2.7, 1.8);
    },
    (mould) => {
        leather(mould, "#b98a45", "#6f4d26", [-23, 34, 12]);
        mould.box({ kind: "metal", colour: "#8f9aa5" }, 2, 19, -15, 65, 13, 30, 3.6);
        cuff(mould, { kind: "metal", colour: "#e0b060" }, -23, 4.4);
        for (const y of [-13, 3]) {
            mould.tube({ kind: "metal", colour: "#e0b060" }, Array.from({ length: 13 }, (_, step): Vec => [-9 + Math.cos((step / 12) * Math.PI) * 14, y, Math.sin((step / 12) * Math.PI) * 14]), 2.7, 8);
            mould.ball({ kind: "metal", colour: "#f6d489" }, -4, y, 14.6, 4, 4, 2.4);
        }
        mould.ball({ kind: "metal", colour: "#e0b060" }, 25, 13, 1, 11.6, 9.4, 12.4);
    },
];
const bootToy = (water: number): Wanted => flatToy(`lake boot ${water}`, [104, 104], boots[water]);

const crayfish = (snap: number): Wanted => flatToy(`lake crayfish ${snap}`, [170, 84], (mould) => {
    const [shell, deep, pale] = [gloss("#d9583a"), gloss("#a83a28"), gloss("#f0895e")];
    for (const side of [-1, 1]) {
        for (const [place, far] of [[-9, 0], [1, 3], [11, 6]]) mould.tube(deep, [[place, side * 8, 0], [place + far * 0.4, side * 19, 4], [place + far + 2, side * 26, -3]], 1.9, 7);
        mould.tube(shell, [[18, side * 7, 2], [27, side * 17, 5], [38, side * 16, 5]], (share) => 3.4 + share * 1.2, 9);
        mould.within(placed(moved(46, side * 16.4, 5), spun(side * 0.1)), () => {
            mould.blob(shell, 0, 0, 0, 11, 8.4, 6.6, 0.1, 3);
            for (const jaw of [-1, 1]) mould.within(placed(moved(5, jaw * 4, 0), spun(jaw * (0.1 + snap * 0.42))), () => mould.within(placed(moved(0, 0, 0), spun(Math.PI / 2, 1)), () => mould.lathe(jaw > 0 ? shell : pale, 0, 0, 0, eased([[0, -2], [4.4, 2], [3.4, 9], [0, 16]], 1.4), 10)));
        });
        mould.tube(deep, [[26, side * 3, 4], [44, side * 4, 7], [66, side * (8 + snap * 3), 5]], (share) => 1.5 - share * 0.8, 5);
        mould.within(placed(moved(-46, side * 7, 0), spun(side * -0.5)), () => mould.ball(deep, -6, 0, 0, 10, 5.4, 3));
    }
    mould.ball(shell, -52, 0, 1, 10, 6, 3.4);
    for (const [ring, x] of [-42, -33, -23, -12].entries()) mould.ball(ring % 2 ? shell : pale, x, 0, 1, 7.6, 9 + ring * 1.5, 7 + ring);
    mould.blob(shell, 8, 0, 2, 22, 14.4, 11, 0.06, 2);
    for (const [x, y] of [[2, -6], [10, 5], [-4, 4]]) mould.ball(pale, x, y, 11, 2.6, 2.2, 1.4);
    for (const side of [-1, 1]) { mould.ball(gloss("#ffffff"), 24, side * 6.6, 8, 4.6, 4.6, 4); mould.ball(ink, 26, side * 6.6, 10.6, 2.6, 2.6, 2); }
});

const ray: Wanted = flatToy("lake ray", [190, 90, 0, -18], (mould) => {
    const [top, rim, gold] = ["#6f8fb0", "#3f5c7c", "#ffd84a"].map(colourOf);
    mould.wear(gloss("#ffffff"));
    mould.weave(40, 16, (column, row) => {
        const [turn, up] = [(column / 40) * whole, (1 - row / 15) * Math.PI * 0.5];
        const out = Math.cos(up);
        const [across, down] = [Math.cos(turn), Math.sin(turn)];
        const wing = Math.abs(down) ** 1.7;
        const [x, y] = [out * (across * (across > 0 ? 40 : 34) * (1 - 0.34 * wing) - wing * 9), out * down * 27];
        const spot = smooth(0.17, 0.25, lumps(x / 9, y / 8, 6)) * smooth(0.95, 0.7, out);
        mould.dye(blend(blend(top, rim, smooth(0.6, 1, out)), gold, spot));
        mould.corner(x, y, Math.sin(up) * 13 * (1 - wing * 0.3), across * out, down * out, Math.sin(up) + 0.35);
    }, true);
    mould.tube(gloss("#4f6d8e"), [[-28, 0, 3], [-50, 3, 2], [-72, -3, 2], [-92, 1, 1]], (share) => 4.4 - share * 3.2, 8);
    for (const [x, y] of [[-46, -5], [-58, -8]]) mould.ball(gloss("#4f6d8e"), x, y + 3, 2, 5, 5.4, 1.6);
    for (const side of [-1, 1]) { mould.ball(gloss("#ffffff"), 22, side * 7.4, 11, 5, 5, 4); mould.ball(ink, 23.6, side * 7.4, 14, 2.9, 2.9, 2); }
    mould.tube(clay("#2c3e55"), [[33, -4, 7], [36, 0, 7], [33, 4, 7]], 1, 5);
});

export const poses = 12;
const squid = (pose: number, plays = false): Wanted => flatToy(`lake octopus ${pose} ${plays}`, plays ? [170, 250] : [130, 124], (mould) => {
    const [skin, sucker, rim] = (plays ? ["#e9804a", "#ffd0a0", "#8f3f28"] : ["#c9679f", "#ffb8d2", "#7a2f5c"]).map((tone) => gloss(tone));
    const beat = (pose / poses) * whole;
    for (const [arm, along] of [-27, -17, -7, 7, 17, 27].entries()) {
        const sway = Math.sin(beat + arm * 1.1) * 6;
        const long = plays ? [70, 92, 94, 94, 92, 70][arm] - 9 * Math.max(0, Math.sin(beat + arm * 2.1)) : [32, 42, 47, 46, 43, 31][arm];
        const spots: Vec[] = [[along * 0.7, 2, arm % 2 ? 3 : -3], [along, long * 0.4, 6], [along * 1.24 + sway * 0.7, long * 0.76, 4], [along * 1.3 + sway, long, 0], [along * 1.3 + sway + Math.sign(along) * 7, long + 2, 2]];
        mould.tube(skin, spots, (share) => 6.2 - share * 3.6, 10);
        for (const share of [1, 2]) mould.ball(sucker, spots[share][0], spots[share][1] - 3, spots[share][2] + 5.4, 2.5, 2.5, 1.4);
    }
    mould.blob(skin, 0, -15, 2, 31, 29, 25, 0.06, 4);
    for (const [x, y, reach] of [[-16, -32, 4.4], [-6, -38, 3], [18, -31, 3.6]]) mould.ball(sucker, x, y, 19, reach, reach * 0.8, 2);
    for (const side of [-11, 13]) { mould.ball(gloss("#ffffff"), side, -10, 23, 8.6, 9, 6); mould.ball(ink, side + 1.6, -9, 27.6, 5, 5.4, 3); mould.ball(gloss("#ffffff"), side - 0.4, -11.6, 30.4, 1.8, 1.8, 1); }
    mould.tube(rim, [[-4, 3, 25], [1, 6.4, 25.4], [6, 3, 25]], 1.5, 6);
    if (plays) {
        mould.within(placed(moved(-9, -43, 6), spun(-0.24)), () => { mould.box(clay("#3b3550"), 0, 0, -14, 42, 6, 28, 2.6); mould.box(clay("#3b3550"), 0, -14, -9, 27, 26, 18, 4); mould.box(gloss("#e9b53c"), 0, -5, -10, 28, 5, 20, 2); });
        for (const side of [-1, 1]) mould.within(placed(moved(side * 8 + 1, 15, 25), spun(side * 0.2)), () => mould.ball(gloss("#3f6fc0"), 0, 0, 0, 8, 6, 3));
        mould.ball(gloss("#8fb4f0"), 1, 15, 27, 3.4, 3.4, 3);
    }
});

const lampFish: Swimmer = {
    key: "lake anglerfish",
    shape: [[-40, -10, 10], [-30, -22, 20], [-10, -33, 31], [12, -34, 33], [30, -26, 30], [40, -10, 24], [44, 4, 12]],
    thick: 30,
    tone: (x, y, up) => blend(blend(colourOf("#6d5a96"), colourOf("#4a3c70"), smooth(-0.4, -0.95, up)), colourOf("#9c84b8"), 0.8 * smooth(0.3, 0.7, up) + 0.5 * smooth(0.2, 0.28, lumps(x / 9, y / 9, 2)) * smooth(0.2, -0.2, up)),
    fins: [["#8b6fc0", [[4, -30], [-8, -42], [-24, -40], [-30, -20]]]],
    tail: ["#8b6fc0", -38, 0, [[6, -6], [-6, -14], [-18, -20], [-22, -8], [-16, 0], [-22, 8], [-18, 20], [-6, 14], [6, 6]]],
    arm: ["#8b6fc0", -8, 12, [[8, -8], [-8, -4], [-20, 8], [-14, 18], [2, 14], [10, 4]]],
    eye: [15, -14, 8.4],
    more: (mould) => {
        mould.tube(clay("#5a4a80"), [[4, -32, 8], [16, -52, 10], [34, -58, 12], [45, -46, 14]], (share) => 2.8 - share, 7);
        mould.ball({ kind: "glow", colour: "#e9fffb", glow: 0.95 }, 45, -42, 15, 7.6, 7.6, 7.6);
        mould.within(placed(moved(24, 9, 20), spun(-0.1)), () => mould.ball(clay("#2a1f3c"), 0, 0, 0, 20, 10.6, 11));
        for (const [x, y, way] of [[10, 2, 1], [18, 0, 1], [26, -0.6, 1], [34, 0, 1], [14, 17, -1], [23, 18, -1], [32, 16, -1]]) mould.within(placed(moved(x, y, 28 - Math.abs(x - 22) * 0.3), spun(way > 0 ? -Math.PI / 2 : Math.PI / 2, 0)), () => mould.lathe(gloss("#fff8e4"), 0, 0, -7, eased([[0, 0], [2.7, 7], [0, 8]], 0.4), 8));
    },
};

const cyclic = (beat: number, count: number) => ((Math.floor(beat) % count) + count) % count;
const holders: readonly ((context: Paint, now: number, side: number) => boolean)[] = [
    (context, now) => drawJellyToy(context, 0, -4, Math.sin(now / 380), now),
    (context, now, side) => swim(context, puffer, 0, 0, { side, beat: now / 130, size: (32 + 2 * Math.sin(now / 420)) / roundSize }),
    (context, now, side) => limb(context, crayfish(cyclic(now / 520, 3) === 1 ? 1 : 0), 0, 0, { wide: side }),
    (context, now, side) => limb(context, ray, 0, 0, { wide: side, tall: 0.86 + 0.2 * Math.sin(now / 420) }),
    (context, now) => limb(context, squid(cyclic(now / 87, poses)), 0, 0),
    (context, now, side) => swim(context, lampFish, 0, 0, { side, beat: now / 150 }),
];
export const pianist = (pose: number): Wanted => squid(cyclic(pose, poses), true);
const holderToys = (water: number): Wanted[] => [jellyToys(), swimToys(puffer), [crayfish(0), crayfish(1)], [ray], Array.from({ length: poses }, (_, pose) => squid(pose)), swimToys(lampFish)][water];
const drawHolder = (context: Paint, water: number, now: number, side: number): boolean => holders[water](context, now, side);
const lakeToys = (fish: Finned): Wanted[] => (fish.look!.extra === "eel" ? [linkOf(fish), ...swimToys(headOf(fish))] : swimToys(lakeFish(fish)));
const drawLakeFish = (context: Paint, fish: Finned, beat: number, side: number): boolean => (fish.look!.extra === "eel" ? drawEelToy(context, fish, beat, side) : swim(context, lakeFish(fish), 0, 0, { side, beat }));
const drawBoot = (context: Paint, water: number): boolean => limb(context, bootToy(water), 0, 0);
export const fishAhead = (context: Paint, water: number, catches: readonly Finned[]): boolean => keepToys(context, [...catches.filter(({ look }) => look).flatMap(lakeToys), bootToy(water), ...holderToys(water)], 1, true);
export const catchToy = (context: Paint, water: number, kind: number, fish: Finned, now: number, beat: number, side: number): boolean => (kind === 4 ? drawBoot(context, water) : kind === 5 ? drawHolder(context, water, now, side) : drawLakeFish(context, fish, now / beat, side));

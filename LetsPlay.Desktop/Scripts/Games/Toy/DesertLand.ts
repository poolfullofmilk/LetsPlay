import type { Point, Random } from "../Contract.ts";
import { clamp, mix } from "../Geometry.ts";
import { between } from "../Random.ts";
import type { Diorama } from "./Diorama.ts";
import type { Coat, Ground, Lake, Land, Thing } from "./GolfCourse.ts";
import { along, curbDown, drop, hoop, layBorder, layGround, layRing, of } from "./GolfCourse.ts";
import { blend, colourOf } from "./Isle.ts";
import { curve, model, palm, tuft } from "./Models.ts";
import { starry } from "./MoonModels.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { archway, blade, bodied, brass, facade, fieldstone, formed, graded, ink, iron, layWater, lily, luck, petalled, plank, reed, timber, whole } from "./Props.ts";
import { duck } from "./Sweets.ts";
import type { Build } from "./Toys.ts";

const clays = ["#b9643f", "#cf7f4c", "#e2a76b", "#c56f45", "#dca06a", "#eec48c"] as const;
const rope: Skin = { kind: "cloth", colour: "#d9bd86" };
const bone: Skin = { kind: "clay", colour: "#efe4cc" };
const oiled: Skin = { kind: "clay", colour: "#6b4630" };
const brick: Skin = { kind: "painted", colour: "#c2503a" };
const teal: Skin = { kind: "painted", colour: "#3f9a92" };
const cream: Skin = { kind: "painted", colour: "#f1e4c8" };

const badge = (mould: Mould, reach: number): void => {
    mould.slab(brass, [starry(reach)], 0, reach * 0.24, reach * 0.12);
    for (let tip = 0; tip < 5; tip++) mould.ball(brass, Math.cos((tip / 5) * whole - Math.PI / 2) * reach, Math.sin((tip / 5) * whole - Math.PI / 2) * reach, reach * 0.14, reach * 0.15);
    mould.lathe({ kind: "enamel", colour: "#b9862c" }, 0, 0, reach * 0.24, eased([[reach * 0.3, 0], [reach * 0.4, 0], [reach * 0.4, reach * 0.07], [reach * 0.3, reach * 0.07]], 0.3), 24);
};

export const strata = (mould: Mould, x: number, y: number, z: number, wide: number, deep: number, layers: readonly (readonly [high: number, grown: number])[], seed: number, sides = 44): number => {
    let base = z;
    for (const [place, [high, grown]] of layers.entries()) {
        const loop = Array.from({ length: sides }, (_, side): Flat => {
            const turn = (side / sides) * whole;
            const [east, south] = [Math.cos(turn), Math.sin(turn)];
            const reach = grown * (1 + 0.34 * lumps(east * 1.5 + seed, south * 1.5, seed * 2.3) + 0.2 * lumps(east * 4.4 + seed, south * 4.4, seed) + 0.09 * lumps(east * 6, south * 6, place * 1.7 + seed));
            return [x + east * wide * reach, y + south * deep * reach];
        });
        mould.slab({ kind: "stone", colour: of(clays, place * 2 + Math.floor(seed)) }, [loop], base, high + 2, Math.min(high * 0.45, 5));
        base += high;
    }
    return base;
};

const greens = [["#7fae62", "#5a8d55"], ["#8fb66a", "#66955a"], ["#6fa577", "#4d8464"]] as const;
const ribbed = (pair: number, count: number) => {
    const [light, dark] = of(greens, pair).map(colourOf);
    return (turn: number): Vec => blend(dark, light, 0.5 + 0.5 * Math.cos(turn * count));
};
const bloomAt = (mould: Mould, x: number, y: number, z: number, size: number, tone: string): void => mould.within(placed(moved(x, y, z), sized(size)), () => {
    petalled(mould, { kind: "clay", colour: tone }, 7, 3.2, 1, 3, 1.7, 0.9, 0.5);
    mould.ball({ kind: "clay", colour: "#f8cf52" }, 0, 0, 1.6, 1.9);
});
const blooms = ["#f07f9f", "#f6f0e2", "#f0a63c", "#e2583f"] as const;

export const saguaro = (variant: number): Mould =>
    model(`desertSaguaro${variant % 6}`, (mould) => {
        const kind = variant % 6;
        const rib = ribbed(kind, 9);
        const high = [78, 68, 92, 46, 72, 84][kind];
        const reach = [10, 9.4, 11, 9, 10.4, 9.6][kind];
        const lean = [0, 3, -4, 5, -2, 3][kind];
        const cap = (share: number, from: number) => (share < from ? 1 : Math.sqrt(Math.max(0.0004, 1 - ((share - from) / (1 - from)) ** 2)));
        const swell = (turn: number) => 1 + 0.075 * Math.cos(turn * 9);
        formed(mould, "clay", 54, 22, (across, up) => {
            const [turn, far] = [across * whole, reach * cap(up, 0.88) * (0.9 + 0.14 * Math.sin(up * 2.6))];
            return [Math.cos(turn) * far * swell(turn) + lean * up * up, Math.sin(turn) * far * swell(turn), up * (high + 3) - 3];
        }, (across) => rib(across * whole));
        bloomAt(mould, lean, 0, high, 1.2, of(blooms, kind));
        const arms: readonly (readonly (readonly [side: number, from: number, out: number, up: number, thick: number])[])[] = [[[1, 26, 17, 30, 6.4], [-1, 36, 15, 22, 5.6]], [[-1, 24, 17, 28, 6]], [[1, 34, 18, 34, 6.6], [-1, 24, 19, 40, 6.4], [1, 60, 13, 12, 4.6]], [], [[1, 22, 16, 16, 5.8], [-1, 40, 15, 20, 5.6]], [[-1, 44, 16, 24, 6], [-1, 18, 26, 18, 5.2], [1, 30, 16, 32, 6]]];
        for (const [place, [side, from, out, up, thick]] of arms[kind].entries()) {
            const bend = 11;
            const at = (share: number): Vec => {
                const gone = share * (out - bend + (bend * Math.PI) / 2 + up);
                if (gone < out - bend) return [side * gone, 0, from];
                const turn = (gone - out + bend) / bend;
                return turn < Math.PI / 2 ? [side * (out - bend + Math.sin(turn) * bend), 0, from + bend - Math.cos(turn) * bend] : [side * out, 0, from + bend + (turn - Math.PI / 2) * bend];
            };
            bodied(mould, "clay", [36, 24], at, (share) => { const far = thick * cap(share, 0.86); return [far, far]; }, (_, turn) => rib(turn));
            const [tipX, , tipZ] = at(1);
            bloomAt(mould, tipX, 0, tipZ - 0.6, 0.8 + 0.2 * (place % 2), of(blooms, kind + place));
        }
        mould.blob({ kind: "sand", colour: "#e6c48c" }, 1, 3, -2, reach * 2, reach * 1.5, 5, 0.2, kind, 1.7, 22);
    });
export const urchin = (variant: number): Mould =>
    model(`desertUrchin${variant % 4}`, (mould) => {
        const kind = variant % 4;
        for (const [place, [x, y, reach]] of ([[[0, 0, 15]], [[-9, -2, 13], [12, 4, 9]], [[0, -4, 14], [17, 3, 9], [-14, 7, 7.4]], [[-6, 2, 11], [11, -4, 12.4]]] as const)[kind].entries()) {
            const rib = ribbed(kind + place, 13);
            formed(mould, "clay", 65, 14, (across, up) => {
                const [turn, tall] = [across * whole, up * 2.7 - 1.1];
                const far = reach * Math.cos(tall) * (1 + 0.09 * Math.cos(turn * 13));
                return [x + Math.cos(turn) * far, y + Math.sin(turn) * far, reach * (0.72 + 0.92 * Math.sin(tall))];
            }, (across) => rib(across * whole));
            for (let spine = 0; spine < 26; spine++) {
                const [turn, tall] = [((spine % 13) / 13) * whole, spine < 13 ? 0.35 : 0.95];
                mould.ball(bone, x + Math.cos(turn) * reach * Math.cos(tall) * 1.09, y + Math.sin(turn) * reach * Math.cos(tall) * 1.09, reach * (0.72 + 0.92 * Math.sin(tall)), 0.9);
            }
            bloomAt(mould, x, y, reach * 1.6, reach / 10, of(blooms, kind + place * 2));
        }
    });
export const prickly = (variant: number): Mould =>
    model(`desertPrickly${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const pad = (x: number, z: number, lean: number, reach: number, tone: number, depth: number) => mould.within(placed(moved(x, depth, z), spun(lean, 1), spun((tone % 3) * 0.3 - 0.3)), () => {
            mould.blob({ kind: "clay", colour: of(["#79a968", "#8ab873", "#6a9c68"], tone) }, 0, 0, reach * 0.9, reach * 0.8, reach * 0.3, reach, 0.05, tone, 1.2, 24);
            for (const [across, up] of [[-0.34, 1.2], [0.3, 1.32], [0, 0.86], [-0.4, 0.6], [0.4, 0.68]]) mould.ball(bone, across * reach, reach * 0.29, up * reach, 1);
            for (const turn of tone % 2 ? [-0.5, 0.2] : [0, 0.62]) mould.ball({ kind: "clay", colour: "#d8455c" }, Math.sin(turn) * reach * 0.74, 0, reach * (0.9 + Math.cos(turn) * 1.02), reach * 0.15, reach * 0.14, reach * 0.22);
        });
        const side = kind % 2 ? -1 : 1;
        pad(0, -2, 0.06 * side, 15, kind, 0);
        pad(8 * side, 22, 0.56 * side, 12, kind + 1, 1);
        pad(-7 * side, 21, -0.5 * side, 11, kind + 2, 2);
        if (kind !== 1) pad(16 * side, 38, 0.2 * side, 8.6, kind + 3, 1);
        if (kind > 1) pad(-22 * side, 0, -0.34 * side, 11, kind + 4, 5);
        if (kind === 2) pad(20 * side, 0, 0.44 * side, 9, kind + 5, 6);
    });
export const agave = (variant: number): Mould =>
    model(`desertAgave${variant % 3}`, (mould) => {
        for (let leaf = 0; leaf < 24; leaf++) {
            const [turn, ring] = [leaf * 2.4 + variant, leaf / 24];
            mould.tube({ kind: "clay", colour: of(["#8db7a2", "#7aa593", "#9cc2a8"], leaf) }, curve([Math.cos(turn) * 3, Math.sin(turn) * 3, 0], [Math.cos(turn) * mix(16, 6, ring), Math.sin(turn) * mix(16, 6, ring), 5 + ring * 9], [Math.cos(turn) * mix(25, 8, ring), Math.sin(turn) * mix(25, 8, ring), 9 + ring * 24], 6), (share) => 3.7 * (1 - share) ** 0.7 + 0.3, 7);
        }
        if (variant % 3 !== 1) return;
        mould.tube({ kind: "clay", colour: "#9aa85c" }, [[0, 0, 8], [1, 0, 44], [0, 0, 78]], (share) => 2.2 - share, 8);
        for (let tuftAt = 0; tuftAt < 10; tuftAt++) mould.ball({ kind: "clay", colour: tuftAt % 2 ? "#f2c24c" : "#e9ad35" }, Math.cos(tuftAt * 2.4) * (12 - tuftAt), Math.sin(tuftAt * 2.4) * (8 - tuftAt * 0.7), 46 + tuftAt * 3.6, 4.6 - tuftAt * 0.24, 4.4 - tuftAt * 0.24, 3);
    });

const wheel = (mould: Mould, reach: number, tone: Skin): void => {
    const thick = reach * 0.13;
    mould.lathe(timber, 0, 0, 0, eased([[reach - thick * 1.7, -thick], [reach - thick * 0.3, -thick], [reach - thick * 0.3, thick], [reach - thick * 1.7, thick]], thick * 0.4), 44);
    mould.lathe(iron, 0, 0, 0, eased([[reach - thick * 0.4, -thick * 0.9], [reach, -thick * 0.9], [reach, thick * 0.9], [reach - thick * 0.4, thick * 0.9]], thick * 0.2), 44);
    for (let spoke = 0; spoke < 10; spoke++) mould.within(spun((spoke / 10) * whole), () => mould.tube(tone, [[reach * 0.14, 0, 0], [reach * 0.86, 0, 0]], (share) => thick * (0.62 - 0.16 * share), 8));
    mould.lathe(tone, 0, 0, -thick * 1.4, eased([[0, 0], [reach * 0.2, 0], [reach * 0.2, thick * 2.4], [reach * 0.13, thick * 3.2], [0, thick * 3.4]], thick * 0.4), 24);
    mould.ball(iron, 0, 0, thick * 2, reach * 0.09, reach * 0.09, thick * 0.5);
};

export const longhorn = (mould: Mould): void => {
    mould.blob(bone, 0, 0, 16, 9.4, 6.4, 8.4, 0.07, 3, 1.3, 26);
    mould.tube(bone, [[0, 2, 14], [0, 4.4, 5], [0, 5.4, -3]], (share) => 6.6 - 2.4 * share, 14);
    mould.ball(bone, 0, 5.6, -4, 5.2, 4, 3.4);
    for (const side of [-1, 1]) {
        mould.ball(oiled, side * 5, 5.6, 14.6, 2.7, 2, 3.2);
        mould.ball(oiled, side * 1.7, 9, -3.4, 1, 0.9, 1.7);
        mould.tube(bone, curve([side * 7, 0, 19], [side * 22, 1, 21], [side * 32, 0, 31], 7), (share) => 3.6 - 1.4 * share, 11);
        mould.tube({ kind: "enamel", colour: "#5a4034" }, curve([side * 31, 0, 29.6], [side * 35, 0, 35], [side * 34, 0, 42], 5), (share) => 2.3 - 1.8 * share, 9);
    }
};
export const skullToy = (variant: number): Mould =>
    model(`desertSkull${variant % 2}`, (mould) => {
        if (variant % 2) {
            mould.tube(timber, [[0, 0, -3], [0.6, 0, 34], [0, 0, 60]], 3, 10);
            mould.tube(plank, [[-17, 2, 46], [17, 2, 43]], 2.6, 9);
            for (const side of [-1, 1]) hoopOf(mould, side * 3, 2, 44.6);
            mould.within(moved(0, 5, 42), () => longhorn(mould));
        } else mould.within(placed(moved(0, 0, 6), spun(0.22, 1), spun(-0.5, 0)), () => longhorn(mould));
        for (let blades = 0; blades < 9; blades++) blade(mould, { kind: "grass", colour: blades % 2 ? "#c9b35c" : "#b39d4c" }, (luck(variant, blades) - 0.5) * 26, 8 * luck(variant + 1, blades), -2, blades * 2.1, 6, 13 + 7 * luck(variant, blades + 9), 1.2);
        mould.blob({ kind: "sand", colour: "#e6c48c" }, 0, 5, -2, 24, 13, 6, 0.2, variant, 1.7, 22);
    });
const hoopOf = (mould: Mould, x: number, y: number, z: number): void => mould.tube(rope, Array.from({ length: 13 }, (_, step): Vec => [x, y + Math.cos((step / 12) * whole) * 3.6, z + Math.sin((step / 12) * whole) * 3.6]), 1, 6);

export const wagon = (variant: number): Mould =>
    model(`desertWagon${variant % 2}`, (mould) => {
        const isCovered = variant % 2 === 0;
        const paint = isCovered ? teal : brick;
        for (const [x, reach] of [[-31, 20], [31, 16]]) for (const y of [-21, 21]) facade(mould, x, y, reach, () => wheel(mould, reach, isCovered ? brick : plank));
        for (const [x, z] of [[-31, 20], [31, 16]]) mould.tube(iron, [[x, -21, z], [x, 21, z]], 2.2, 8);
        mould.box(timber, 0, 0, 21, 92, 30, 5, 1.4);
        for (const side of [-1, 1]) for (const [row, z] of [25, 32].entries()) mould.box(row ? paint : { ...paint, colour: isCovered ? "#357f79" : "#a84331" }, 0, side * 16, z, 94, 4, 7, 1.4);
        for (const side of [-1, 1]) mould.box(paint, side * 46, 0, 25, 4, 34, 14, 1.4);
        mould.tube(timber, [[46, 0, 22], [66, 0, 15], [84, 0, 6]], 2.4, 9);
        if (isCovered) {
            formed(mould, "cloth", 44, 27, (across, round) => {
                const [x, turn] = [(across - 0.5) * 92, (round - 0.02) * Math.PI * 1.04];
                const puff = 1 + 0.05 * Math.abs(Math.sin(across * Math.PI * 4)) - 0.05 * Math.abs(across * 2 - 1) ** 6;
                return [x + (across - 0.5) * 12 * Math.sin(turn), -Math.cos(turn) * 19 * puff, 37 + Math.sin(turn) * 31 * puff];
            }, (across) => { const seam = 0.93 - 0.12 * Math.max(0, 1 - 9 * Math.abs(Math.sin(across * Math.PI * 4))); return [seam, seam * 0.95, seam * 0.84]; }, false);
            for (const side of [-1, 1]) {
                mould.tube(rope, Array.from({ length: 17 }, (_, step): Vec => [side * (46 + 6 * Math.sin((step / 16) * Math.PI)), -Math.cos((step / 16) * Math.PI) * 18, 37 + Math.sin((step / 16) * Math.PI) * 29]), 1.5, 7);
                mould.within(placed(moved(side * 47, 0, 37), spun((side * Math.PI) / 2), spun(-Math.PI / 2, 0)), () => mould.slab({ kind: "clay", colour: "#5d4a3c" }, [archway(32, 26)], -3, 3, 0.6));
            }
            mould.within(placed(moved(-18, 19.6, 26), spun(-Math.PI / 2, 0)), () => badge(mould, 6));
        } else {
            for (const [x, y, reach] of [[-28, 0, 14], [-3, -3, 13]]) mould.lathe({ kind: "wood", colour: "#b07a48", along: 2 }, x, y, 26, eased([[0, 0], [reach * 0.84, 0], [reach, 14], [reach * 0.84, 29], [0, 29]], [0, 1.4, 12, 1.4, 0], 5), 26);
            for (const [x, y, reach] of [[-28, 0, 14], [-3, -3, 13]]) for (const z of [33, 47]) mould.lathe(iron, x, y, z, eased([[reach * 0.9, 0], [reach * 1.03, 0], [reach * 1.03, 3], [reach * 0.9, 3]], 0.6), 26);
            for (const [x, y, z, tone] of [[24, -4, 26, "#c9a05c"], [33, 6, 26, "#d8b36e"], [22, 8, 27, "#c08f4c"], [27, 1, 36, "#d8b36e"]] as const) mould.blob({ kind: "cloth", colour: tone }, x, y, z + 6, 11, 8.4, 9.4, 0.12, x, 1.3, 18);
            mould.within(placed(moved(-14, 19.6, 33), spun(-Math.PI / 2, 0)), () => mould.tube(rope, Array.from({ length: 30 }, (_, step): Vec => [Math.cos(step * 0.62) * (7.4 + step * 0.05), Math.sin(step * 0.62) * (7.4 + step * 0.05), step * 0.06]), 1.2, 6));
        }
    });

export const campfire = (): Mould =>
    model("desertFire", (mould) => {
        mould.blob({ kind: "clay", colour: "#5d4a40" }, 0, 0, -1, 20, 17, 3, 0.2, 2, 1.6, 26);
        for (let stone = 0; stone < 11; stone++) mould.blob({ kind: "stone", colour: of(["#a89a8c", "#b9a48c", "#95897f"], stone) }, Math.cos(stone * 0.571) * 21, Math.sin(stone * 0.571) * 17, 3, 6.4 + 1.6 * luck(stone, 1), 5.4, 5, 0.3, stone, 1.4, 14);
        for (let log = 0; log < 5; log++) mould.tube({ kind: "wood", colour: log % 2 ? "#7a5136" : "#8f6242" }, [[Math.cos(log * 1.26) * 15, Math.sin(log * 1.26) * 12, 2], [Math.cos(log * 1.26 + 3) * 3, 0, 15]], 3, 9);
        for (const [x, y, reach, high, tone, glow] of [[0, 1, 9, 31, "#f4631e", 0.34], [-6, 3, 6, 20, "#fb7d24", 0.34], [6, 3, 6.4, 23, "#fb7d24", 0.34], [0, 6, 5.4, 18, "#ffc23c", 0.5]] as const) mould.lathe({ kind: "glow", colour: tone, glow }, x, y, 3, eased([[0, 0], [reach * 0.8, 1], [reach, high * 0.3], [reach * 0.4, high * 0.7], [0, high]], [0, 2, 5, 6, 0], 4), 20);
        for (const [x, y] of [[-25, -6], [25, -6], [0, 21]]) mould.tube(iron, [[x, y, -1], [0, 0, 57]], 1.3, 7);
        mould.tube(iron, [[0, 0, 57], [0, 0, 46]], 0.7, 5);
        mould.lathe({ kind: "metal", colour: "#4d5561" }, 0, 0, 33, eased([[0, 0], [6, 0], [8.6, 5], [7, 10], [0, 11]], [0, 2, 3, 2, 0]), 24);
        mould.tube({ kind: "metal", colour: "#4d5561" }, [[7, 1, 38], [12, 2, 43]], (share) => 2 - share * 0.8, 8);
        mould.within(placed(moved(50, 8, 4), sized(1.35), spun(0.24)), () => {
            mould.box({ kind: "felt", colour: "#3f9a92" }, 0, 0, -1, 26, 40, 5, 2);
            for (const y of [-12, 0, 12]) mould.box({ kind: "felt", colour: "#f1e4c8" }, 0, y, -0.6, 26.6, 3.4, 5.2, 1);
            mould.within(placed(moved(0, -17, 7), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "felt", colour: "#c2503a" }, 0, 0, -14, eased([[0, 0], [6.4, 0], [6.4, 28], [0, 28]], 2), 20));
        });
        mould.within(placed(moved(-42, 14, 2), sized(1.35)), () => {
            mould.lathe({ kind: "enamel", colour: "#e8e3d6" }, 0, 0, 0, eased([[0, 0], [5, 0], [5.4, 8], [4.6, 8.4], [4.4, 2], [0, 2]], 0.6), 20);
            mould.tube({ kind: "enamel", colour: "#e8e3d6" }, [[5, 0, 7], [8.6, 0, 6], [8, 0, 2.6], [5, 0, 2]], 0.9, 6);
        });
    });

const crateOf = (mould: Mould, x: number, y: number, z: number, wide: number, high: number, turn: number, isMarked: boolean): void => mould.within(placed(moved(x, y, z), spun(turn)), () => {
    mould.box({ kind: "wood", colour: "#b98a52" }, 0, 0, 0, wide - 2, wide * 0.84 - 2, high - 1, 1);
    for (const side of [-1, 1]) {
        for (const up of [0.08, 0.8]) mould.box({ kind: "wood", colour: "#d3a467" }, 0, side * wide * 0.41, high * up, wide, 3, high * 0.18, 0.8);
        for (const across of [-1, 1]) mould.box({ kind: "wood", colour: "#c89758" }, across * wide * 0.44, side * wide * 0.42, 0, wide * 0.13, 3, high, 0.8);
        for (const across of [-1, 1]) mould.box({ kind: "wood", colour: "#d3a467" }, across * wide * 0.49, 0, high * 0.8, 3, wide * 0.84, high * 0.18, 0.8);
    }
    for (const across of [-0.3, 0, 0.3]) mould.box({ kind: "wood", colour: across ? "#c89758" : "#d3a467" }, across * wide, 0, high - 1.6, wide * 0.27, wide * 0.8, 2, 0.6);
    if (!isMarked) return;
    const red: Skin = { kind: "painted", colour: "#c23a2e" };
    const [front, low, size] = [wide * 0.42, high * 0.32, high * 0.4];
    for (const across of [-0.27, 0.27]) {
        mould.box(red, across * wide, front, low, 2, 2.4, size, 0.5);
        mould.box(red, across * wide, front, low + size - 2, wide * 0.2, 2.4, 2.2, 0.5);
    }
    for (const across of [-0.07, 0.07]) mould.box(red, across * wide, front, low, 2, 2.4, size, 0.5);
    mould.tube(red, [[-0.07 * wide, front + 0.6, low + size - 1], [0.07 * wide, front + 0.6, low + 1]], 1, 6);
});
const dynamite = (mould: Mould, x: number, y: number, z: number, turn: number): void => mould.within(placed(moved(x, y, z), spun(turn)), () => {
    for (const [across, up] of [[-4.4, 0], [0, 0], [4.4, 0], [-2.2, 3.8], [2.2, 3.8]]) mould.within(placed(moved(across, 0, 2.4 + up), spun(-Math.PI / 2, 0)), () => mould.lathe({ kind: "painted", colour: "#d0402f" }, 0, 0, -10, eased([[0, 0], [2.3, 0], [2.3, 20], [0, 20]], 0.7), 12));
    mould.box({ kind: "cloth", colour: "#2e2a30" }, 0, 0, 0, 14.4, 3, 9, 1.4);
    mould.tube(rope, curve([0, -10, 5], [2, -17, 11], [8, -20, 8], 7), 0.7, 5);
    mould.ball({ kind: "glow", colour: "#ffd25a", glow: 0.9 }, 8.6, -20.4, 8, 1.8);
});
const powder = (variant: number): Mould =>
    model(`desertPowder${variant % 2}`, (mould) => {
        crateOf(mould, -14, -2, 0, 36, 26, 0.12, true);
        if (variant % 2) {
            crateOf(mould, 20, 4, 0, 28, 20, -0.24, false);
            crateOf(mould, -8, -3, 26, 28, 20, -0.16, true);
            dynamite(mould, 20, 5, 20, 0.6);
        } else {
            dynamite(mould, -14, 0, 26, 0.9);
            mould.box(brick, 28, 9, 0, 20, 15, 17, 2);
            mould.box(oiled, 28, 9, 16, 22, 17, 3, 1.2);
            mould.tube(iron, [[28, 9, 17], [28, 9, 34]], 1.4, 7);
            mould.tube(timber, [[19, 9, 34], [37, 9, 34]], 2.1, 9);
            mould.tube({ kind: "clay", colour: "#3a3230" }, curve([20, 12, 2], [4, 26, 0.6], [-22, 18, 1], 9), 0.8, 5);
        }
    });

export const cart = (variant: number): Mould =>
    model(`desertCart${variant % 3}`, (mould) => {
        for (const y of [-11, 11]) mould.tube(iron, [[-40, y, 3.4], [40, y, 3.4]], 1.6, 8);
        for (let sleeper = 0; sleeper < 6; sleeper++) mould.box({ kind: "wood", colour: sleeper % 2 ? "#8f6242" : "#7a5136" }, sleeper * 15 - 37, 0, -1, 7, 38, 3.4, 1);
        for (const x of [-13, 13]) for (const y of [-12, 12]) facade(mould, x, y, 9, () => mould.lathe(iron, 0, 0, -1.6, eased([[0, 0], [6, 0], [6, 3.4], [2, 4], [0, 4]], 0.7), 22));
        const loop = (grown: number): Flat[] => [[-22 - grown, -13 - grown], [22 + grown, -13 - grown], [22 + grown, 13 + grown], [-22 - grown, 13 + grown]];
        mould.slab(oiled, [loop(-3)], 10, 5, 1.6);
        for (const [z, grown] of [[13, -1], [20, 1.6], [27, 4]]) mould.slab({ kind: "metal", colour: z === 20 ? "#7f7467" : "#8f8375" }, [loop(grown)], z, 8.4, 2);
        for (const x of [-18, 0, 18]) for (const z of [18, 30]) mould.ball(brass, x, 14 + (z - 13) * 0.3, z, 1.7);
        const loads: readonly (readonly [Skin, Skin])[] = [[{ kind: "metal", colour: "#f0c04a" }, { kind: "metal", colour: "#dba534" }], [{ kind: "glass", colour: "#a877d8", glow: 0.12 }, { kind: "glass", colour: "#6fc3dc", glow: 0.12 }], [{ kind: "stone", colour: "#4a4650" }, { kind: "stone", colour: "#5c5862" }]];
        for (let lump = 0; lump < 17; lump++) {
            const [x, y] = [((lump % 6) - 2.5) * 8 + 4 * luck(lump, 1), (Math.floor(lump / 6) - 1) * 9 + 3 * luck(lump, 2)];
            const skin = loads[variant % 3][lump % 2];
            if (variant % 3 === 1) mould.within(placed(moved(x, y, 33), spun(luck(lump, 4) * 1.2 - 0.6, 1), spun(luck(lump, 5) - 0.5, 0)), () => mould.lathe(skin, 0, 0, 0, eased([[0, 0], [4.6, 0], [5, 10], [0, 17]], [0, 0.4, 0.8, 0], 2), 6));
            else mould.blob(skin, x, y, 35 + 4 * luck(lump, 3), 6.6, 6, 5.4, 0.34, lump, 1.6, 12);
        }
    });

export const deadTree = (): Mould =>
    model("desertVulture", (mould) => {
        const bark: Skin = { kind: "wood", colour: "#9c8468", along: 2 };
        mould.tube(bark, curve([0, 0, -3], [5, 0, 26], [-2, 0, 56], 9), (share) => 7 - 3.4 * share + (share < 0.12 ? 3 : 0), 12);
        for (const [from, to, end, thick] of [[[2, 0, 30], [18, 2, 40], [34, 2, 58], 3.2], [[-1, 0, 50], [-14, 0, 62], [-20, 2, 78], 2.8], [[-1, 0, 54], [8, -2, 68], [10, -2, 86], 2.6], [[20, 2, 42], [30, 4, 42], [42, 6, 47], 1.9], [[-13, 0, 61], [-25, 3, 62], [-34, 4, 69], 1.7]] as const) mould.tube(bark, curve(from, to, end, 7), (share) => thick * (1 - share * 0.66), 9);
        mould.within(placed(moved(26, 3, 51), spun(-0.3)), () => {
            const [feather, ruff]: Skin[] = [{ kind: "clay", colour: "#4a3f46" }, { kind: "cotton", colour: "#efe6d4" }];
            mould.blob(feather, 0, 0, 13, 10.4, 9.4, 14, 0.06, 2, 1.3, 26);
            for (const side of [-1, 1]) mould.within(placed(moved(side * 9, 0, 14), spun(side * 0.2, 1)), () => mould.ball({ kind: "clay", colour: "#5a4d55" }, 0, 0, -3, 4, 8, 13));
            mould.blob(ruff, 0, 2, 25, 8, 7, 4, 0.3, 3, 2, 20);
            mould.tube({ kind: "clay", colour: "#e59a8c" }, curve([0, 2, 26], [0, 6, 33], [0, 11, 33], 6), (share) => 3.6 + share * 0.8, 10);
            mould.ball({ kind: "clay", colour: "#e59a8c" }, 0, 11, 33.6, 5.4, 5.4, 5.2);
            mould.tube({ kind: "enamel", colour: "#e3b04a" }, [[0, 15, 33], [0, 19.6, 32], [0, 20.4, 28.6]], (share) => 2.7 - share * 1.7, 9);
            for (const side of [-1, 1]) {
                mould.ball(cream, side * 3.2, 14.4, 36, 2.1);
                mould.ball(ink, side * 3.2, 16, 35.7, 1.1);
                mould.tube({ kind: "enamel", colour: "#e3b04a" }, [[side * 4, 3, 1], [side * 4, 6, -2]], 1.5, 6);
            }
        });
        mould.blob({ kind: "sand", colour: "#e6c48c" }, 0, 4, -2, 21, 14, 5, 0.2, 4, 1.7, 20);
    });

export const armadillo = (): Mould =>
    model("desertArmadillo", (mould) => {
        const [light, dark] = ["#c9a488", "#a07f69"].map(colourOf);
        formed(mould, "clay", 54, 24, (along, round) => {
            const [share, turn] = [along * 2 - 1, round * Math.PI * 1.1 - 0.16];
            const far = Math.sqrt(Math.max(0.0004, 1 - Math.abs(share) ** 2.4));
            return [share * 23, -Math.cos(turn) * 13 * far, 3 + Math.sin(turn) * 17 * far];
        }, (along) => blend(dark, light, clamp(0.5 + 1.6 * Math.cos(along * whole * 7), 0, 1)), false);
        const skin: Skin = { kind: "clay", colour: "#b8937a" };
        mould.tube(skin, [[19, 2, 9], [28, 4, 8], [36, 5, 5]], (share) => 6.6 - share * 4.4, 12);
        mould.ball({ kind: "clay", colour: "#7d5a4a" }, 36.6, 5.4, 5, 2);
        mould.tube(skin, curve([-21, 0, 8], [-31, 2, 4], [-40, 6, 2], 6), (share) => 3.6 - share * 2.8, 9);
        for (const side of [-1, 1]) {
            mould.ball(ink, 28, 4 + side * 4.6, 10.4, 1.3);
            mould.within(placed(moved(21, 2 + side * 4.6, 15), spun(side * 0.4, 0)), () => mould.ball(skin, 0, 0, 3, 2.4, 1.6, 5.4));
            for (const x of [-12, 11]) mould.tube(skin, [[x, side * 8, 6], [x + 2, side * 11, -1]], 3, 8);
        }
    });
export const rattler = (): Mould =>
    model("desertRattler", (mould) => {
        const turnAt = (share: number) => share * 14;
        const scale = (share: number): Skin => ({ kind: "enamel", colour: Math.floor(share * 26) % 2 ? "#c98a45" : "#e8c582" });
        const at = (share: number): Vec => { const [turn, far] = [turnAt(share), mix(24, 9, share)]; return [Math.cos(turn) * far, Math.sin(turn) * far * 0.8, 4 + share * 13]; };
        for (let part = 0; part < 52; part++) mould.tube(scale(part / 52), [at(part / 52), at((part + 0.5) / 52), at((part + 1) / 52)], 4.6, 10);
        const [endX, endY, endZ] = at(1);
        mould.tube({ kind: "enamel", colour: "#e8c582" }, curve([endX, endY, endZ], [endX * 0.2, endY + 6, 30], [2, 12, 36], 8), 4.4, 11);
        mould.ball({ kind: "enamel", colour: "#e0b46c" }, 2, 15, 37, 6.4, 8, 4.4);
        mould.tube({ kind: "enamel", colour: "#d8453a" }, [[2, 22, 36], [3, 28, 34]], 0.7, 5);
        for (const side of [-1, 1]) mould.ball(ink, 2 + side * 4, 18, 39.6, 1.3);
        const [tailX, tailY] = at(0);
        for (let ring = 0; ring < 5; ring++) mould.ball({ kind: "clay", colour: ring % 2 ? "#d9c08a" : "#a5824e" }, tailX + 3, tailY - ring * 1.4, 9 + ring * 3, 3.2 - ring * 0.4);
    });

export const boulders = (variant: number): Mould =>
    model(`desertRocks${variant % 4}`, (mould) => {
        const kind = variant % 4;
        if (kind === 0) {
            strata(mould, 0, 0, -3, 27, 19, [[10, 1], [8, 0.8], [7, 0.62], [8, 0.42], [7, 0.62], [9, 0.94], [7, 0.8]], 2);
            strata(mould, 30, 9, -3, 13, 10, [[8, 1], [6, 0.8]], 5, 26);
        } else if (kind === 1) {
            strata(mould, -8, 0, -3, 32, 21, [[9, 1], [8, 0.92], [8, 0.74], [6, 0.5]], 3);
            strata(mould, 27, 8, -3, 17, 13, [[8, 1], [7, 0.82]], 7, 28);
        } else if (kind === 2) {
            for (const [x, seed] of [[-23, 4], [23, 6]]) strata(mould, x, 0, -3, 14, 13, [[10, 1.1], [9, 0.92], [9, 0.8], [8, 0.78]], seed, 28);
            strata(mould, 0, 0, 33, 39, 15, [[8, 0.96], [7, 0.84], [5, 0.6]], 8, 36);
        } else {
            strata(mould, 0, 0, -3, 18, 15, [[12, 1.1], [10, 0.86], [11, 0.74], [9, 0.7], [10, 0.6], [8, 0.68], [6, 0.5]], 9, 32);
            strata(mould, -25, 7, -3, 14, 11, [[9, 1], [8, 0.8], [6, 0.6]], 4, 26);
        }
        mould.blob({ kind: "sand", colour: "#e6c48c" }, 2, 6, -3, 42, 24, 6, 0.2, kind, 1.7, 26);
    });

export const fence = (variant: number): Mould =>
    model(`desertFence${variant % 3}`, (mould) => {
        const kind = variant % 3;
        for (const [place, x] of [-42, 0, 43].entries()) mould.tube(timber, [[x, 0, -3], [x + 1.4 - place, 0, 21], [x + 1 - place, 0, 41 - place]], 4, 11);
        for (const [z, tip] of [[14, 2], [30, -2]]) mould.tube({ kind: "wood", colour: z > 20 ? "#c69a66" : "#b98652" }, [[-53, 3, z], [0, 3.6, z + 1], [54, 3, z + tip]], 2.9, 10);
        for (const x of [-42, 0, 43]) hoopOf(mould, x, 1, 31);
        if (kind === 0) {
            const hide: Skin = { kind: "clay", colour: "#9c5a34" };
            mould.within(moved(21, 2, 33), () => {
                mould.blob(hide, 0, 0, 2, 17, 10, 5, 0.1, 2, 1.2, 26);
                mould.ball(hide, -14, 0, 7, 4, 9, 6);
                mould.tube(oiled, [[14, 0, 4], [16, 0, 10]], 2.6, 9);
                mould.ball(oiled, 16, 0, 11.4, 3.7, 3.7, 2);
                mould.box({ kind: "felt", colour: "#c2503a" }, 0, 8.6, -17, 27, 2.6, 19, 1.2);
                for (const z of [-14, -8]) mould.box({ kind: "felt", colour: z < -10 ? "#f1e4c8" : "#3f9a92" }, 0, 9.4, z, 27.4, 2.2, 2.4, 0.6);
                mould.box(hide, 1, 10, -13, 13, 2.4, 16, 1.2);
                mould.tube(iron, [[-3, 11, -13], [-4, 11, -20], [5, 11, -20], [4, 11, -13]], 1, 6);
            });
        } else if (kind === 1) {
            for (let coil = 0; coil < 3; coil++) mould.tube(rope, Array.from({ length: 21 }, (_, step): Vec => { const turn = (step / 20) * whole; return [-21 + Math.cos(turn) * (10 + coil), 7 + coil * 0.8, 22 + Math.sin(turn) * (13 + coil * 1.4)]; }), 1.5, 7);
            mould.sheet({ kind: "felt", colour: "#3f9a92" }, 8, 9, (across, down) => [12 + across * 24, 6.4 + 1.4 * Math.sin(across * 9), 33 - down * 25]);
            for (const [z, tone] of [[27, "#f1e4c8"], [20, "#e3a63a"], [13, "#f1e4c8"]] as const) mould.sheet({ kind: "felt", colour: tone }, 8, 3, (across, down) => [11.8 + across * 24.4, 7.3 + 1.4 * Math.sin(across * 9), z - down * 3]);
        } else {
            mould.within(moved(-42, 0, 41), () => {
                mould.lathe({ kind: "felt", colour: "#8a5b38" }, 0, 0, -1, eased([[0, 0], [17, 1.6], [17, 3], [8.6, 3], [7.6, 13], [3, 12], [0, 11]], [0, 1, 1, 1, 3, 2, 0]), 30);
                mould.lathe({ kind: "felt", colour: "#c2503a" }, 0, 0, 2.6, eased([[7, 0], [9, 0], [9, 3], [7, 3]], 0.5), 30);
            });
            for (const [x, tone] of [[15, "#a8663c"], [26, "#a8663c"]] as const) {
                mould.lathe({ kind: "clay", colour: tone }, x, 9, 0, eased([[0, 0], [4.6, 0], [4.4, 9], [5.4, 20], [0, 20]], [0, 1, 2, 1, 0]), 18);
                mould.ball({ kind: "clay", colour: tone }, x + 1, 15, 3.4, 4.6, 8.4, 4);
                mould.box(oiled, x + 1, 14, -1, 9.4, 17, 2, 0.8);
                mould.lathe({ kind: "clay", colour: "#f1e4c8" }, x, 9, 17, eased([[5, 0], [5.8, 0], [5.8, 3], [5, 3]], 0.4), 18);
            }
        }
    });

export const arrow = (mould: Mould, z: number, side: number, tone: string, letters: string, turn: number): void => facade(mould, 0, 4.4, z, () => {
    const loop: Flat[] = [[-13, 6], [21, 6], [30, 0], [21, -6], [-13, -6]];
    mould.slab({ kind: "painted", colour: tone }, [loop.map(([x, y]): Flat => [x * side, y])], -1, 3.4, 1.2);
    for (const x of [-4, 5, 14]) mould.box({ kind: "painted", colour: letters }, x * side, 0, 2, 6, 2, 1, 0.4);
}, turn);
const pointer = (variant: number): Mould =>
    model(`desertSigns${variant % 2}`, (mould) => {
        mould.tube({ kind: "wood", colour: "#96683f", along: 2 }, [[0, 0, -4], [1, 0, 34], [0, 0, 72]], 3.4, 11);
        for (const [z, side, tone, turn] of ([[60, -1, "#c2503a", 0.12], [46, 1, "#f1e4c8", -0.12], [32, -1, "#3f9a92", -0.16]] as const).slice(variant % 2)) arrow(mould, z, side, tone, tone === "#f1e4c8" ? "#6b4630" : "#f1e4c8", turn);
        facade(mould, 0, 4, 75, () => mould.tube(iron, Array.from({ length: 13 }, (_, step): Vec => { const turn = 2.2 + (step / 12) * 5; return [Math.cos(turn) * 6, Math.sin(turn) * 7, 0]; }), 1.7, 8));
        for (const [x, y, reach] of [[-7, 4, 7], [6, 5, 8], [0, 8, 6]]) mould.blob({ kind: "stone", colour: "#d9a26b" }, x, y, 1, reach, reach * 0.8, 5, 0.3, x, 1.5, 14);
    });

export const restingWheel = (variant: number): Mould =>
    model(`desertWheel${variant % 2}`, (mould) => {
        strata(mould, 10, -7, -3, 20, 13, [[10, 1], [9, 0.84], [8, 0.62]], 3 + (variant % 2) * 4, 30);
        mould.within(placed(moved(-4, 7, 22), spun(0.1, 1), spun(-1.24, 0)), () => wheel(mould, 25, variant % 2 ? teal : plank));
        for (let blades = 0; blades < 13; blades++) blade(mould, { kind: "grass", colour: blades % 2 ? "#c9b35c" : "#a8a04c" }, (luck(variant, blades) - 0.5) * 46, 10 + 6 * luck(variant + 1, blades), -2, blades * 2.1, 6, 12 + 9 * luck(variant, blades + 9), 1.3);
    });

export const waterTower = (): Mould =>
    model("desertTower", (mould) => {
        for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mould.tube(timber, [[x * 27, y * 22, -3], [x * 21, y * 17, 54]], 3.4, 9);
        for (const y of [-1, 1]) for (const [low, high] of [[6, 46]]) for (const way of [-1, 1]) mould.tube(plank, [[way * 26, y * 21.4, low], [-way * 22, y * 18, high]], 1.7, 7);
        for (const x of [-1, 1]) mould.tube(plank, [[x * 24.6, -20, 26], [x * 24.6, 20, 26]], 2, 7);
        mould.lathe(plank, 0, 0, 52, eased([[0, 0], [32, 0], [32, 4], [0, 4]], 1), 36);
        const [light, dark] = ["#c08a52", "#9a683b"].map(colourOf);
        formed(mould, "wood", 66, 12, (across, up) => {
            const [turn, far] = [across * whole, 26 + 2.4 * Math.sin(up * Math.PI) + 0.5 * Math.cos(across * whole * 22)];
            return [Math.cos(turn) * far, Math.sin(turn) * far, 56 + up * 48];
        }, (across) => blend(dark, light, clamp(0.4 + 0.5 * luck(Math.floor(across * 22), 3) + 0.4 * Math.cos(across * whole * 22), 0, 1)));
        for (const z of [62, 79, 96]) mould.lathe(iron, 0, 0, z, eased([[27, 0], [29.2, 0], [29.2, 3], [27, 3]], 0.6), 44);
        mould.lathe(brick, 0, 0, 103, eased([[0, 0], [33, 0], [31, 3], [3, 25], [0, 26]], [0, 1, 1.4, 2, 0]), 40);
        for (let seam = 0; seam < 12; seam++) mould.tube({ kind: "painted", colour: "#a84331" }, [[Math.cos(seam * 0.5236) * 31, Math.sin(seam * 0.5236) * 31, 106.4], [Math.cos(seam * 0.5236) * 4, Math.sin(seam * 0.5236) * 4, 127.6]], 0.9, 5);
        mould.ball(brass, 0, 0, 131, 3.4);
        mould.within(placed(moved(0, 28.4, 80), spun(-Math.PI / 2, 0)), () => badge(mould, 11));
        mould.tube(iron, [[18, 22, 60], [30, 30, 52], [31, 31, 34]], 2.8, 9);
        for (const x of [-35, -26]) mould.tube(plank, [[x, 21, -2], [x + 5, 15, 58]], 1.2, 6);
        for (let rung = 0; rung < 8; rung++) mould.tube(plank, [[-35 + rung * 0.64, 20.6 - rung * 0.74, 4 + rung * 7], [-26 + rung * 0.64, 20.6 - rung * 0.74, 4 + rung * 7]], 0.9, 5);
        mould.lathe({ kind: "wood", colour: "#a8743f" }, 32, 34, -1, eased([[0, 0], [13, 0], [14, 9], [12, 9], [11, 4], [0, 4]], 0.8), 28);
        mould.lathe({ kind: "water", colour: "#58bdb4" }, 32, 34, 5.4, eased([[0, 0], [12, 0], [12, 0.6], [0, 0.8]], 0.2), 28);
    });
export const saloon = (): Mould =>
    model("desertSaloon", (mould) => {
        const front = 22;
        mould.box(plank, 0, front + 6, -1, 118, 36, 6, 1.6);
        for (let board = 0; board < 9; board++) mould.box({ kind: "wood", colour: board % 2 ? "#c69a66" : "#b98652" }, board * 13 - 52, front + 8, 3, 12.4, 33, 3, 0.8);
        mould.box({ kind: "painted", colour: "#b5533b" }, 0, -8, 4, 108, 56, 52, 2);
        for (let row = 0; row < 11; row++) mould.box({ kind: "painted", colour: row % 2 ? "#c9624a" : "#bf5942" }, 0, front - 1, 5 + row * 6.4, 110, 3.4, 6, 1.2);
        mould.within(placed(moved(0, front - 1, 74), spun(-Math.PI / 2, 0)), () => {
            mould.slab({ kind: "painted", colour: "#c9624a" }, [[[-55, 4], [55, 4], [55, -10], [38, -10], [34, -22], [14, -26], [0, -30], [-14, -26], [-34, -22], [-38, -10], [-55, -10]]], -3, 4, 1.4);
            mould.tube(cream, ([[-56, -11], [-39, -11], [-35, -23], [-15, -27], [0, -31], [15, -27], [35, -23], [39, -11], [56, -11]] as const).map(([x, y]): Vec => [x, y, 1]), 2.4, 8);
            mould.slab(teal, [[[-31, -2], [31, -2], [31, -17], [-31, -17]]], 0, 3, 1.4);
            for (const x of [-21, 21]) mould.within(moved(x, -9.5, 2.4), () => badge(mould, 5.4));
            mould.box({ kind: "enamel", colour: "#f0b94a" }, 0, -8.4, 3, 9, 9, 2, 1);
            mould.box({ kind: "cotton", colour: "#fbf4e4" }, 0, -13.6, 3, 11, 4, 3, 1.6);
            mould.tube({ kind: "enamel", colour: "#f0b94a" }, [[5, -11, 4], [8.6, -10.4, 4], [8.6, -6, 4], [5, -5.6, 4]], 1, 6);
        });
        mould.box({ kind: "clay", colour: "#4a342a" }, 0, front + 1, 6, 28, 2, 42, 1);
        for (const side of [-1, 1]) {
            mould.box(cream, side * 16, front + 2, 6, 4, 4, 44, 1);
            mould.within(placed(moved(side * 13.6, front + 3, 16), spun(-side * 0.34)), () => {
                mould.box(teal, -side * 6, 0, 0, 12, 2.4, 23, 0.8);
                for (const z of [3, 8, 13, 18]) mould.box({ kind: "painted", colour: "#357f79" }, -side * 6, 1.2, z, 9, 1.6, 2, 0.5);
            });
            mould.box(cream, side * 36, front + 1, 18, 25, 3.4, 27, 1.4);
            mould.box({ kind: "glow", colour: "#ffd486", glow: 0.42 }, side * 36, front + 2.4, 21, 19, 2.4, 21, 1);
            mould.box(cream, side * 36, front + 3.4, 21, 1.8, 2.4, 21, 0.6);
            mould.box(cream, side * 36, front + 3.4, 30, 19, 2.4, 1.8, 0.6);
            for (const x of [25, 55]) mould.tube(cream, [[side * x, front + 21, 5], [side * x, front + 21, 51]], 2.2, 9);
            mould.box(cream, side * 40, front + 21, 21, 30, 2.4, 2.4, 0.8);
            for (const x of [30, 35, 40, 45, 50]) mould.tube(cream, [[side * x, front + 21, 7], [side * x, front + 21, 21]], 0.9, 6);
        }
        mould.box(cream, 0, front + 3, 46, 36, 4, 4, 1);
        mould.within(placed(moved(0, front, 58), spun(0.3, 0)), () => { for (let board = 0; board < 8; board++) mould.box({ kind: "painted", colour: board % 2 ? "#f1e4c8" : "#3f9a92" }, board * 15 - 52.5, 11, -3, 15, 25, 3, 1); });
        for (const x of [-14, 0, 14]) mould.box(plank, x, front + 27, -1, 13, 9, 4, 1);
    });

export const camel = (): Mould =>
    model("desertCamel", (mould) => {
        const [coat, dark]: Skin[] = [{ kind: "clay", colour: "#d3a468" }, { kind: "clay", colour: "#a87a48" }];
        for (const [x, y] of [[-15, -6], [-13, 7], [14, -6], [16, 7]]) {
            mould.tube(coat, [[x, y, 30], [x + 1.4, y, 15], [x, y, 2]], (share) => 4.6 - share * 1.9, 10);
            mould.ball(coat, x + 1, y, 15, 3.5);
            mould.ball(dark, x + 1.4, y + 0.6, 1.4, 4, 3.8, 2.4);
        }
        mould.blob(coat, 0, 0, 37, 25, 12.6, 13, 0.06, 3, 1.3, 34);
        for (const x of [-10, 9]) {
            mould.lathe(coat, x, 0, 42, eased([[0, 0], [10, 0], [8.4, 9], [4.4, 16], [0, 18]], [0, 2, 6, 5, 0], 4), 22);
            mould.blob(dark, x, 0, 60, 4.6, 4.4, 3.4, 0.4, x, 2, 14);
        }
        mould.tube(coat, curve([21, 0, 38], [37, 2, 30], [44, 5, 12], 10), (share) => 7.4 - share * 2.6, 14);
        mould.ball(coat, 47, 7, 8, 9, 5.6, 5.2);
        mould.ball({ kind: "clay", colour: "#e6c48e" }, 54, 9, 5, 4.6, 4.4, 3.8);
        for (const side of [-1, 1]) {
            mould.ball(ink, 47, 7 + side * 5.2, 10.4, 1.4);
            mould.ball(coat, 41, 6 + side * 4.6, 13.4, 2.6, 2, 2);
        }
        mould.tube(coat, curve([-24, 0, 40], [-31, 1, 32], [-31, 2, 22], 6), (share) => 2 - share * 0.7, 7);
        mould.ball(dark, -31, 2, 20, 2.6, 2.4, 4);
        const blanket = (reach: number, tone: string, grown: number) => mould.tube({ kind: "felt", colour: tone }, Array.from({ length: 15 }, (_, step): Vec => { const turn = -0.42 + (step / 14) * (Math.PI + 0.84); return [reach, Math.cos(turn) * (13 + grown), 38 + Math.sin(turn) * (13.2 + grown)]; }), 3.6, 9);
        for (const [x, tone] of [[-6, "#c2503a"], [-2, "#e3a63a"], [2, "#3f9a92"], [6, "#c2503a"]] as const) blanket(x - 0.6, tone, 0.6);
        for (const side of [-1, 1]) for (const x of [-7, 0, 6]) mould.ball(brass, x, side * 13.4, 32, 1.8);
    });

export const buttes = (): Mould =>
    model("desertButtes", (mould) => {
        mould.blob({ kind: "sand", colour: "#e2bd84" }, 0, 16, -4, 142, 74, 13, 0.2, 5, 1.6, 74);
        strata(mould, -6, -6, 0, 88, 47, [[12, 1.06], [14, 0.98], [9, 1.01], [17, 0.86], [9, 0.9], [15, 0.76], [8, 0.8], [19, 0.6], [9, 0.65], [12, 0.52], [7, 0.56]], 2, 110);
        strata(mould, -97, 10, -2, 31, 24, [[13, 1.2], [15, 0.98], [8, 1.02], [18, 0.8], [8, 0.84], [17, 0.64], [7, 0.7], [15, 0.5], [6, 0.56]], 4, 64);
        strata(mould, 94, 14, -2, 37, 27, [[12, 1.16], [13, 0.98], [8, 1.02], [15, 0.8], [7, 0.84], [9, 0.62]], 7, 70);
        strata(mould, 50, 40, -3, 21, 14, [[9, 1], [9, 0.84], [7, 0.62]], 9, 34);
        strata(mould, -58, 42, -3, 23, 15, [[9, 1], [8, 0.8]], 3, 34);
        const face = 47;
        facade(mould, 0, face, 0, () => {
            mould.slab({ kind: "stone", colour: "#b9643f" }, [archway(62, 62)], -24, 25, 5);
            mould.slab({ kind: "clay", colour: "#33262a" }, [archway(38, 46)], -2, 4.4, 0.6);
        });
        for (const side of [-1, 1]) {
            mould.tube(timber, [[side * 21, face + 5, -3], [side * 19.4, face + 5, 44]], 4, 11);
            mould.tube(plank, [[side * 18, face + 6, 35], [side * 9, face + 6, 45]], 2.2, 8);
        }
        mould.box({ kind: "wood", colour: "#b98652" }, 0, face + 5, 43, 58, 9, 9, 2);
        for (const x of [-20, 20]) mould.ball(iron, x, face + 10, 47.6, 1.9);
        for (const side of [-1, 1]) mould.within(placed(moved(0, face + 10, 47), spun(-Math.PI / 2, 0), spun(side * 0.8)), () => {
            mould.tube(plank, [[0, -13, 1 + side], [0, 12, 1 + side]], 1.4, 7);
            if (side > 0) mould.tube(iron, curve([-9, -9, 2], [0, -14, 2], [9, -9, 2], 7), (share) => 0.6 + 1.7 * Math.sin(share * Math.PI), 7);
            else mould.box(iron, 0, -14, 0, 8, 10, 2, 0.8);
        });
        mould.box(ink, 26, face + 9, 36, 2, 7, 2, 0.6);
        mould.lathe({ kind: "glow", colour: "#ffd07a", glow: 0.8 }, 26, face + 13, 24, eased([[0, 0], [3.6, 0], [3.6, 8], [0, 8]], 1), 14);
        for (const z of [22, 32]) mould.lathe(iron, 26, face + 13, z, eased([[0, 0], [4.6, 0], [3.4, 3], [0, 3.4]], 0.6), 14);
        for (const y of [-8.8, 8.8]) mould.tube(iron, curve([y, face + 2, 2], [y + 3, face + 34, 1], [y + 16, face + 62, 0], 9), 1.5, 7);
        for (let sleeper = 0; sleeper < 7; sleeper++) mould.within(placed(moved(0.5 + sleeper * sleeper * 0.44, face + 6 + sleeper * 9.4, -1.6), spun(-sleeper * 0.075)), () => mould.box({ kind: "wood", colour: sleeper % 2 ? "#8f6242" : "#7a5136" }, 0, 0, 0, 30, 5.6, 3, 1));
        for (const [x, y, z, size] of [[-52, 8, 92, 0.42], [34, 12, 80, 0.5], [96, 14, 62, 0.46], [-96, 10, 104, 0.3]]) mould.within(placed(moved(x, y, z), sized(size)), () => {
            const rib = ribbed(1, 9);
            formed(mould, "clay", 36, 12, (across, up) => { const [turn, far] = [across * whole, 9 * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (up - 0.8) / 0.2) ** 2))]; return [Math.cos(turn) * far, Math.sin(turn) * far, up * 50 - 8]; }, (across) => rib(across * whole));
        });
    });
const buttesFoot = 66;
const stetson = (toys: Diorama, { x, y }: Point): void => {
    const { loose } = toys;
    const [side, z] = [x > 960 ? 1 : -1, -drop];
    const [felt, shade] = ["#b27a47", "#96622f"].map(colourOf);
    for (let coil = 0; coil < 4; coil++) loose.tube(rope, Array.from({ length: 46 }, (_, step): Vec => { const turn = (step / 45) * whole; return [x - side * 88 + Math.cos(turn) * (46 - coil * 4.6 + 2 * Math.sin(turn * 3 + coil)), y + 58 + Math.sin(turn) * (31 - coil * 3.4), z + 4 + coil * 3.4 + Math.sin(turn * 2 + coil)]; }), 3.6, 9);
    loose.tube(rope, curve([x - side * 60, y + 80, z + 6], [x - side * 96, y + 104, z + 4], [x - side * 140, y + 74, z + 4], 14), 3.6, 9);
    loose.within(placed(moved(x + side * 14, y - 4, z + 12), spun(side * 0.16, 1), spun(-side * 0.24)), () => {
        const rim = (turn: number, share: number, up: number): Vec => {
            const curl = Math.abs(Math.cos(turn)) ** 2.4;
            return [Math.cos(turn) * (126 - 15 * curl * share) * share, Math.sin(turn) * 96 * share, up + (50 * curl - 9 * Math.abs(Math.sin(turn)) ** 3) * Math.max(0, share - 0.42) ** 1.5 * 2.2];
        };
        for (const up of [0, 4]) formed(loose, "felt", 84, 12, (across, down) => rim(across * whole, 0.34 + 0.66 * down, up), (_, down) => blend(felt, shade, up ? 0.16 + 0.24 * (1 - down) : 1));
        loose.tube({ kind: "felt", colour: "#8a5730" }, Array.from({ length: 73 }, (_, step): Vec => rim((step / 72) * whole, 1, 2)), 3.4, 9);
        const crown = (across: number, up: number): Vec => {
            const turn = across * whole;
            const climb = Math.min(1, up / 0.62);
            const over = Math.max(0, (up - 0.62) / 0.38);
            const pinch = 1 - 0.17 * climb * Math.max(0, Math.sin(turn)) ** 2 * Math.abs(Math.cos(turn)) ** 0.6;
            const far = (1 - 0.13 * climb) * pinch * Math.cos((over * Math.PI) / 2) ** 0.6;
            const [px, py] = [Math.cos(turn) * 57 * far, Math.sin(turn) * 47 * far];
            return [px, py, 5 + 70 * Math.sin((climb * Math.PI) / 2) ** 0.92 + 11 * Math.sin((over * Math.PI) / 2) - 25 * Math.exp(-((px / 17) ** 2)) * over ** 0.6 - 10 * over * Math.max(0, py / 47)];
        };
        formed(loose, "felt", 84, 26, crown, (across, up) => blend(felt, shade, 0.1 + 0.3 * Math.max(0, 0.4 - up) + 0.28 * lumps(across * 9, up * 5, 2)));
        formed(loose, "clay", 84, 6, (across, down) => {
            const [px, py] = crown(across, 0.05 + down * 0.17);
            return [px * 1.045, py * 1.05, 7 + down * 17];
        }, () => colourOf("#5d3724"));
        for (let concho = 0; concho < 9; concho++) if (concho !== 2) {
            const turn = 0.36 + concho * 0.61;
            loose.ball(brass, Math.cos(turn) * 57.6, Math.sin(turn) * 47.6, 16, 4.6, 4.6, 4.6);
        }
        loose.within(placed(moved(0, 48, 34), spun(-1.24, 0)), () => badge(loose, 23));
        loose.within(placed(moved(-side * 50, 14, 22), spun(-side * 0.5, 1)), () => {
            loose.tube(bone, curve([0, 0, 0], [-side * 3, 2, 30], [-side * 1, 0, 62], 9), (share) => 1.5 - share, 6);
            for (const way of [-1, 1]) loose.sheet({ kind: "cloth", colour: way > 0 ? "#d9503c" : "#f1e4c8" }, 6, 12, (across, down) => [way * across * 9 * Math.sin(Math.min(1, down * 1.12) * Math.PI) ** 0.6 - side * 3 * Math.sin(down * 3), 1 + across, 12 + down * 52 - across * 5]);
        });
    });
    loose.within(placed(moved(x - side * 116, y - 62, z + 4), sized(1.1), spun(side > 0 ? 0.42 : -0.42)), () => {
        const cloth = (across: number, down: number): Vec => [(across - 0.5) * 92 * (1 - down * 0.94), (down - 0.3) * 62, 2 + 5 * Math.sin(across * 7 + down * 4) * (1 - down) + 5 * lumps(across * 4, down * 4, 3)];
        loose.sheet({ kind: "cloth", colour: "#cf4438" }, 26, 16, cloth);
        for (let dot = 0; dot < 24; dot++) {
            const [across, down] = [((dot * 0.618) % 1) * 0.84 + 0.08, (dot / 24) * 0.76 + 0.06];
            const [dotX, dotY, dotZ] = cloth(across, down);
            loose.ball({ kind: "cloth", colour: "#f6ecd8" }, dotX, dotY, dotZ + 0.6, 2.6, 2.6, 0.7);
        }
    });
};

const oasis = (toys: Diorama, { reachAt, farAt, heightAt }: Ground, lake: Lake, random: Random): void => {
    const { x, y, wide, high } = lake;
    const level = -drop - 9;
    layWater(toys, reachAt, lake, ["#2d9a97", "#3fb0a5", "#74cbb4", "#bfe3bf"], level, "water", 1.05);
    const at = (turn: number, share: number): Flat => [x + Math.cos(turn) * share * reachAt(turn) * wide, y + Math.sin(turn) * share * reachAt(turn) * high];
    const size = clamp(wide / 140, 0.72, 1.12);
    for (let turn = 0, place = 0; turn < whole; turn += between(random, 0.07, 0.15), place++) {
        const [bankX, bankY] = at(turn, between(random, 1.02, 1.3));
        if (farAt(bankX, bankY) < 54) continue;
        const z = Math.max(level + 1, heightAt(bankX, bankY) - 1);
        if (place % 5 === 0) toys.put(fieldstone(place), bankX, bankY, { z: z + 1, size: between(random, 0.7, 1.15), turn: random() * 6, tint: of(["#d9a26b", "#c98a58", "#e6bd86"], place) });
        else toys.put(tuft(), bankX, bankY, { z, size: between(random, 1.1, 1.9), turn: random() * 6, tint: of(["#8fbf5c", "#7bb05a", "#a5c765"], place) });
    }
    for (const [turn, share, tall, tone] of [[3.9, 1.16, 1.15, "#6fb354"], [4.5, 1.24, 1.5, "#7dbb57"], [5.3, 1.17, 1.05, "#62a553"], [0.2, 1.24, 0.9, "#7dbb57"]] as const) {
        const [palmX, palmY] = at(turn, share);
        if (farAt(palmX, palmY) > 60) toys.put(palm(Math.floor(turn * 3) % 3), palmX, palmY, { z: level + 5, size: tall * size * 1.1, turn: turn * 2, tint: tone });
    }
    for (const [turn, tall] of [[2.9, 0.9], [3.3, 1.05], [0.75, 0.86]]) {
        const [reedX, reedY] = at(turn, 0.97);
        if (farAt(reedX, reedY) > 50) toys.put(reed(Math.floor(tall * 9)), reedX, reedY, { z: level, size: tall * size, turn });
    }
    for (const [turn, share] of [[4.9, 0.62], [5.4, 0.5], [2.3, 0.72], [4.2, 0.74]]) toys.put(lily(Math.floor(turn * 2)), ...at(turn, share), { z: level + 0.6, size: 1.05 * size, turn: turn * 4, tint: "#7dbb57", other: "#f6c3d0" });
    const [camelX, camelY] = at(2.75, 1.12);
    if (farAt(camelX, camelY) > 60) toys.put(camel(), camelX - 14, camelY, { z: level + 4, size: 1.16 * size, turn: 0.1 });
    else toys.put(camel(), ...at(0.35, 1.12), { z: level + 4, size: 1.16 * size, turn: Math.PI - 0.1 });
};

const dunes = graded(["#d2a066", "#dfb57a", "#e9c791", "#f0d6a6", "#f4e0b8"], 20).map((colour): Skin => ({ kind: "sand", colour }));
const lush = graded(["#d3c07a", "#b4bf6a", "#97b95f"], 8).map((colour): Skin => ({ kind: "grass", colour }));

const things: readonly Thing[] = [
    ["cacti", (toys, x, y, z, random, place) => {
        toys.put(saguaro(place), x, y, { z, size: between(random, 1.15, 1.4), turn: between(random, -0.4, 0.4) });
        toys.put(place % 2 ? urchin(place) : prickly(place), x + (place % 2 ? 40 : -38), y + 11, { z, size: between(random, 0.8, 1), turn: between(random, -0.4, 0.4) });
    }],
    ["rocks", (toys, x, y, z, random, place) => toys.put(boulders(place), x, y, { z, size: between(random, 1.05, 1.3), turn: between(random, -0.3, 0.3) })],
    ["prickly", (toys, x, y, z, random, place) => {
        toys.put(prickly(place + 1), x, y, { z, size: between(random, 1.15, 1.35), turn: between(random, -0.3, 0.3) });
        toys.put(agave(place), x + (place % 2 ? -42 : 42), y + 10, { z, size: between(random, 0.75, 0.95), turn: random() * 6 });
    }],
    ["skull", (toys, x, y, z, random, place) => toys.put(skullToy(place), x, y, { z, size: between(random, 1.05, 1.2), turn: between(random, -0.35, 0.35) })],
    ["wagon", (toys, x, y, z, random, place) => toys.put(wagon(place), x, y, { z, size: between(random, 1.12, 1.25), turn: place % 3 === 1 ? Math.PI - 0.2 : between(random, -0.25, 0.25) })],
    ["fire", (toys, x, y, z, random) => {
        toys.put(campfire(), x, y, { z, size: between(random, 1.05, 1.15), turn: between(random, -0.2, 0.2) });
        toys.light([x, y + 6, z + 26], 120, "#ff9d4a", 0.5);
    }],
    ["powder", (toys, x, y, z, random, place) => toys.put(powder(place), x, y, { z, size: between(random, 1.05, 1.2), turn: between(random, -0.2, 0.2) })],
    ["cart", (toys, x, y, z, random, place) => toys.put(cart(place), x, y, { z, size: between(random, 1.05, 1.15), turn: between(random, -0.35, 0.35) })],
    ["fence", (toys, x, y, z, random, place) => toys.put(fence(place), x, y, { z, size: between(random, 1.05, 1.18), turn: between(random, -0.2, 0.2) })],
    ["vulture", (toys, x, y, z, random, place) => toys.put(deadTree(), x, y, { z, size: between(random, 1.1, 1.25), turn: place % 2 ? 0.3 : -0.2 })],
    ["wheel", (toys, x, y, z, random, place) => toys.put(restingWheel(place), x, y, { z, size: between(random, 1.05, 1.2), turn: between(random, -0.3, 0.3) })],
    ["armadillo", (toys, x, y, z, random, place) => {
        toys.put(armadillo(), x, y, { z, size: between(random, 1.1, 1.25), turn: place % 2 ? Math.PI - 0.4 : 0.3 });
        if (place % 2 === 0) toys.put(armadillo(), x + 38, y + 20, { z, size: 0.62, turn: 0.5 });
    }],
    ["signs", (toys, x, y, z, random, place) => toys.put(pointer(place), x, y, { z, size: between(random, 1.1, 1.22), turn: between(random, -0.24, 0.24) })],
    ["rattler", (toys, x, y, z, random) => toys.put(rattler(), x, y, { z, size: between(random, 1, 1.15), turn: between(random, -0.6, 0.6) })],
];

const serape = ["#c2503a", "#e3a63a", "#f1e4c8", "#3f9a92", "#c2503a", "#7a3f5c", "#e3a63a", "#f1e4c8", "#3f9a92", "#c2503a"] as const;
const coat: Coat = {
    felt: ["#6fa564", "#7db272"],
    curb: { kind: "wood", colour: "#b9834c" },
    deco: (toys, line, random) => {
        const lying: Vec[] = [];
        along(line, () => 12, (x, y, turn, place) => {
            const aside = 3.6 * Math.sin(place * 0.42) + 1.6 * Math.sin(place * 0.17);
            lying.push([x - Math.sin(turn) * aside, y + curbDown + Math.cos(turn) * aside, 11.6]);
        });
        toys.loose.tube(rope, lying, 2.2, 8);
        along(line, () => between(random, 88, 168), (x, y, turn, place) => {
            for (let wrap = 0; wrap < 3 + (place % 2); wrap++) hoop(toys, rope, x + Math.cos(turn) * (wrap * 4.6 - 6), y + Math.sin(turn) * (wrap * 4.6 - 6), turn, 2.3, 0);
            if (place % 3 === 1) toys.loose.ball(iron, x + Math.cos(turn) * 17, y + curbDown + Math.sin(turn) * 17, 9.6, 3.4, 3.4, 2);
        });
    },
    pond: ["#cbe9cf", "#5cbdb2", "#2b8c90"],
    bank: { kind: "stone", colour: "#d9a26b" },
    pebbles: (toys, x, y, random, place) => toys.put(fieldstone(place), x, y, { z: -2, size: between(random, 0.75, 1.1), turn: random() * 6, tint: of(["#d9a26b", "#c98a58", "#e6bd86"], place) }),
    floats: (toys, one, other, place) => {
        toys.put(lily(place), one[0], one[1], { z: -9, size: 0.95, turn: place * 2, tint: "#7dbb57", other: "#f6c3d0" });
        toys.put(duck(), other[0], other[1], { z: -10, size: 0.95, turn: place % 2 ? 0.4 : 2.7 });
        const lean = place % 2 ? 1 : -1;
        toys.loose.within(placed(moved(other[0] + lean * 9.4, other[1] + 3, 18), sized(0.95), spun(lean * 0.12, 1)), () => {
            toys.loose.lathe({ kind: "felt", colour: "#8a5b38" }, 0, 0, 0, eased([[0, 0], [14, 1.6], [14, 3], [6.6, 2.6], [5.8, 10], [2.4, 9], [0, 8.4]], [0, 1, 1, 1, 2.4, 1.6, 0]), 28);
            toys.loose.lathe({ kind: "felt", colour: "#c2503a" }, 0, 0, 2.4, eased([[5.6, 0], [7.2, 0], [7, 2.6], [5.6, 2.6]], 0.4), 28);
        });
    },
    sand: ["#ecd5a4", "#d5b67d"],
    ice: ["#8fd0cc", "#c4e8de"],
    chevron: { kind: "felt", colour: "#e6eec4" },
    tee: ({ loose }, x, y) => {
        for (const [stripe, tone] of serape.entries()) loose.box({ kind: "felt", colour: tone }, x, y + 1 + (stripe - 4.5) * 7.6, -0.7, 74, 7.8, 3.8, 0.9);
        for (let zig = 0; zig < 9; zig++) loose.within(placed(moved(x + (zig - 4) * 8, y - 2.6, 3), spun(Math.PI / 4)), () => loose.box({ kind: "felt", colour: "#c2503a" }, 0, 0, 0, 3.8, 3.8, 0.9, 0.4));
        for (const side of [-1, 1]) for (let tassel = 0; tassel < 14; tassel++) loose.tube({ kind: "cloth", colour: "#f1e4c8" }, [[x + side * 36, y - 34 + tassel * 5.4, 1.6], [x + side * (42 + 2 * luck(tassel, 3)), y - 34 + tassel * 5.4 + 2 * luck(tassel, 5) - 1, 0.6]], 0.9, 5);
    },
    bumper: (mould, radius) => {
        mould.lathe({ kind: "wood", colour: "#6b4630" }, 0, 0, -1, eased([[0, 0], [radius * 0.9, 0], [radius * 0.9, 9], [0, 9]], [0, 1, 1, 0]), 48);
        mould.lathe({ kind: "wood", colour: "#c08a50" }, 0, 0, -1, eased([[radius * 0.7, 0], [radius * 0.97, 0], [radius * 0.97, 17], [radius * 0.72, 17]], [1, 1, 3, 3]), 56);
        mould.lathe(iron, 0, 0, 1, eased([[radius * 0.94, 0], [radius, 0], [radius, 12], [radius * 0.94, 12]], 0.8), 56);
        for (let spoke = 0; spoke < 10; spoke++) mould.within(spun((spoke / 10) * whole + 0.2), () => mould.tube({ kind: "wood", colour: "#d3a467" }, [[radius * 0.14, 0, 11], [radius * 0.78, 0, 11]], (share) => radius * (0.082 - 0.02 * share), 9));
        mould.lathe(brick, 0, 0, 6, eased([[0, 0], [radius * 0.25, 0], [radius * 0.23, 10], [radius * 0.14, 14], [0, 15]], [0, 1, 2, 2, 0]), 28);
        mould.within(moved(0, 0, 20), () => badge(mould, radius * 0.17));
    },
    band: { kind: "metal", colour: "#d9b25a" },
};

export const desertLand: Land = {
    coat,
    sign: [{ kind: "wood", colour: "#a8743f" }, "#33262a"],
    basin: 22,
    relief: (x, y, seed) => 30 * lumps(x / 240, y / 130, seed) + 5 * lumps(x / 70, y / 50, seed + 4),
    lay: (toys, laid, ground) => {
        const { course, random } = laid;
        const { farAt, dipAt, heightAt, lake } = ground;
        const { loose } = toys;
        toys.blades = 4.6;
        layGround(toys, (x, y) => {
            const dip = dipAt(x, y);
            const wet = lake ? clamp(1.5 - Math.hypot((x - lake.x) / lake.wide, (y - lake.y) / lake.high) / 1.14, 0, 1) : 0;
            if (wet > 0.14 && dip < 0.9) return lush[Math.round(clamp(wet * 2.2 + lumps(x / 26, y / 22, 3) * 0.8, 0, 1) * 7)];
            const wind = Math.sin((y * 0.9 + x * 0.24 + 60 * lumps(x / 190, y / 120, 6)) / 5.4);
            return dunes[Math.round(clamp(0.56 + lumps(x / 240, y / 130, 4) * 1.1 + 0.075 * wind * soft2(lumps(x / 200, y / 160, 12)) - (farAt(x, y) < 66 ? 0.12 : 0), 0, 1) * 19)];
        }, heightAt, 9);
        for (const [grown, wave, seed, z, high, tone] of [[47, 13, 3, -drop - 8, 17, "#b9643f"], [42, 12, 5, -28, 12, "#d3854f"], [44, 10, 7, -17, 9, "#e6b277"], [37, 9, 9, -9, 9, "#c97547"]] as const) layRing(toys, ground, course, [grown, wave, seed], { kind: "stone", colour: tone }, z, high, 4);
        layRing(toys, ground, course, [33, 6, 9], { kind: "sand", colour: "#ecca93" }, -4, 6.4, 3);
        layBorder(course, ground, random, [1, 34, 58, 104], (x, y, turn, place) => {
            const kind = (place * 4 + Math.floor(place / 7)) % 9;
            if (kind === 0 || kind === 5) toys.put(urchin(place), x, y, { z: 1, size: between(random, 0.42, 0.56), turn: random() * 6 });
            else if (kind === 1) toys.put(fieldstone(place), x, y, { z: 0, size: between(random, 0.75, 1.15), turn: random() * 6, tint: of(clays, place) });
            else if (kind === 2) toys.put(prickly(place), x, y + 3, { z: 0, size: between(random, 0.4, 0.5), turn: between(random, -0.5, 0.5) });
            else if (kind === 3) loose.within(placed(moved(x, y, 3.4), spun(between(random, -0.7, 0.7) + (Math.cos(turn) < 0 ? 0 : 3))), () => {
                loose.tube(iron, Array.from({ length: 13 }, (_, step): Vec => { const bend = 2.2 + (step / 12) * 5; return [Math.cos(bend) * 8, Math.sin(bend) * 9, 0]; }), 2.4, 8);
                for (const step of [2, 4, 8, 10]) { const bend = 2.2 + (step / 12) * 5; loose.ball(ink, Math.cos(bend) * 8, Math.sin(bend) * 9, 2.2, 0.8); }
            });
            else if (kind === 4) for (let tufts = 0; tufts < 9; tufts++) blade(loose, { kind: "grass", colour: tufts % 2 ? "#c9b35c" : "#a8a04c" }, x + (luck(place, tufts) - 0.5) * 9, y + (luck(place + 1, tufts) - 0.5) * 6, 1, tufts * 2.1, 7, 11 + 7 * luck(place, tufts + 9), 1.3);
            else if (kind === 6) toys.put(agave(place), x, y, { z: 1, size: between(random, 0.44, 0.54), turn: random() * 6 });
            else if (kind === 7) loose.within(placed(moved(x, y, 3), spun(between(random, -0.5, 0.5))), () => badge(loose, 8));
            else toys.put(saguaro(place), x, y + 3, { z: 1, size: between(random, 0.36, 0.44), turn: between(random, -0.4, 0.4) });
        }, 26);
        if (lake) oasis(toys, ground, lake, random);
        for (let pebble = 0; pebble < 150; pebble++) {
            const [x, y] = [between(random, -10, 1930), between(random, 80, 1080)];
            const isClear = farAt(x, y) > 62 && dipAt(x, y) <= 0 && Math.hypot(x - course.mark.x, y - course.mark.y) > 150 * course.mark.size;
            if (!isClear || lumps(x / 130, y / 100, 21) < between(random, -0.2, 0.2)) continue;
            const z = heightAt(x, y);
            if (pebble % 3 === 0) for (let tufts = 0; tufts < 7; tufts++) blade(loose, { kind: "grass", colour: tufts % 2 ? "#cdb565" : "#b5a551" }, x + (luck(pebble, tufts) - 0.5) * 9, y + (luck(pebble + 1, tufts) - 0.5) * 6, z - 1, tufts * 2.1, 6, 9 + 8 * luck(pebble, tufts + 9), 1.1);
            else toys.put(fieldstone(pebble), x, y, { z: z - 1, size: between(random, 0.3, 0.72), turn: random() * 6, tint: of(clays, pebble) });
        }
    },
    landmark: (toys, { x, y, size }) => {
        toys.put(buttes(), x, y + buttesFoot * size, { z: -drop, size });
        toys.put(cart(0), x + 24 * size, y + (buttesFoot + 100) * size, { z: -drop - 1, size: 0.86 * size, turn: 0.95 });
        toys.top = Math.max(toys.top, 210 * size);
        toys.light([x, y + (buttesFoot + 60) * size, -4], 90 * size, "#ffb45c", 0.7);
    },
    corner: stetson,
    singles: [(toys, x, y, z) => toys.put(waterTower(), x, y, { z, size: 1.1 }), (toys, x, y, z) => toys.put(saloon(), x, y - 6, { z, size: 1.02 })],
    things,
};
const soft2 = (tone: number): number => clamp(0.5 + tone * 2.4, 0, 1);

export const tumbleweed: Build = (toys) =>
    toys.facing(0, 0, 0, () => {
        for (let ring = 0; ring < 15; ring++) toys.loose.within(placed(spun(ring * 1.3, 0), spun(ring * 2.1, 1)), () => {
            const reach = 23 - (ring % 4) * 2.6;
            toys.loose.tube({ kind: "wood", colour: of(["#c39a5e", "#a87d48", "#d3b072"], ring) }, Array.from({ length: 21 }, (_, step): Vec => { const turn = (step / 20) * whole; return [Math.cos(turn) * reach * (1 + 0.07 * Math.sin(turn * 3 + ring)), Math.sin(turn) * reach * (1 + 0.07 * Math.sin(turn * 5 + ring)), 5 * Math.sin(turn * 2 + ring)]; }), 1.15, 5);
        });
    });

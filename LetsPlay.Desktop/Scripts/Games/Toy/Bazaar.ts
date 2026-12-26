import { mixed } from "./Clay.ts";
import { blend, colourOf } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { of } from "./Outdoors.ts";
import { whole } from "./Props.ts";

export const gilt: Skin = { kind: "metal", colour: "#e8a660" };
const pane: Skin = { kind: "glow", colour: "#ffe2a4", glow: 0.4 };

const bodies: readonly { shape: readonly Flat[]; ring: number; sides: number; crown: number }[] = [
    { shape: [[3, 0], [15, 13], [14.5, 23], [8, 32]], ring: 1, sides: 28, crown: 10 },
    { shape: [[7, 0], [17, 14], [9, 27]], ring: 1, sides: 28, crown: 11 },
    { shape: [[6, 0], [13.4, 9], [13.4, 27], [8, 34]], ring: 2, sides: 6, crown: 10.5 },
    { shape: [[5, 0], [19, 10], [8, 23]], ring: 1, sides: 28, crown: 10 },
];
export const glassLantern = (variant: number, tone: string): Mould =>
    model(`bazaar lantern${variant % 4} ${tone}`, (mould) => {
        const { shape, ring, sides, crown } = bodies[variant % 4];
        const tall = shape[shape.length - 1][1] + 9;
        const body = eased([[0, 0], ...shape, [0, shape[shape.length - 1][1]]], sides === 6 ? 0.6 : [0, 1, ...shape.slice(2).map(() => 7), 1, 0]).flatMap((ridge, place, all) => {
            const next = all[place + 1] ?? ridge;
            return [0, 0.25, 0.5, 0.75].map((share) => ridge.map((part, at) => part + (next[at] - part) * share) as unknown as typeof ridge);
        });
        const [deep, bright] = [colourOf(mixed(tone, "#2a1430", 0.42)), colourOf(mixed(tone, "#fff0c0", 0.3))];
        mould.wear({ kind: "glow", colour: tone, glow: 0.24 });
        mould.weave(sides, body.length, (side, ring) => {
            const turn = (side / sides) * whole;
            const [reach, up, outward, upward] = body[ring];
            mould.dye(blend(deep, bright, Math.exp(-(((up - shape[1][1] - 2) / 9) ** 2))));
            mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach, 9 + up, Math.cos(turn) * outward, Math.sin(turn) * outward, upward);
        }, true);
        for (let rib = 0; rib < 6; rib++) {
            mould.within(spun((rib / 6) * whole), () => mould.tube(gilt, shape.map(([far, up]): Vec => [far + 0.4, 0, up + 9]), 0.75, 5));
            const [far, up] = [(shape[1][0] + shape[2][0]) / 2, (shape[1][1] + shape[2][1]) / 2];
            mould.within(placed(spun(((rib + 0.5) / 6) * whole), moved(sides === 6 ? far * 0.88 : far, 0, up + 9)), () => mould.ball(pane, 0, 0, 0, 1.2, 3.1, 5.4));
        }
        for (const [far, up] of shape.slice(1, ring + 1)) mould.lathe(gilt, 0, 0, up + 8.4, eased([[far - 1, 0], [far + 0.9, 0], [far + 0.9, 1.4], [far - 1, 1.4]], 0.4), sides);
        mould.lathe(gilt, 0, 0, 0, eased([[0, 0], [2, 1.6], [1, 4], [3, 6], [shape[0][0] + 1.4, 9], [shape[0][0] + 1.4, 10.4], [0, 10.4]], 0.6), 20);
        mould.lathe(gilt, 0, 0, tall - 1, eased([[0, 0], [crown + 1, 0], [crown + 1, 2], [crown - 1, 3], [crown * 0.72, 8], [2.6, 12], [2, 16], [0, 16]], [0, 0.6, 0.6, 1, 3, 2, 1, 0]), 24);
        mould.tube(gilt, [[0, 0, tall + 14], [0, 0, tall + 90]], 0.7, 5);
    });

export const longPot = (): Mould =>
    model("bazaar pot", (mould) => {
        mould.lathe(gilt, 0, 0, 0, eased([[0, 0], [8, 0], [8.6, 2], [6, 4], [12, 12], [10, 21], [4.4, 29], [5.4, 32], [0, 32]], [0, 1, 1, 1.6, 6, 6, 3, 1, 0]), 32);
        mould.lathe(gilt, 0, 0, 31, eased([[0, 0], [5.6, 0], [4.6, 4], [1.6, 9], [0, 10]], [0, 1, 2, 1, 0]), 24);
        mould.ball({ kind: "enamel", colour: "#b5483f" }, 0, 0, 42.4, 2.4, 2.4, 2.4);
        mould.tube(gilt, [[-9, 0, 9], [-17, 0, 11], [-19, 0, 19], [-21, 0, 28], [-28, 0, 32]], (share) => 2.8 - share * 1.5, 10);
        mould.tube(gilt, [[5, 0, 29], [13, 0, 31], [18, 0, 24], [16, 0, 15], [10.6, 0, 10]], 1.4, 8);
        mould.lathe({ kind: "enamel", colour: "#3f8f96" }, 0, 0, 13.4, eased([[10.6, 0], [12.4, 0.4], [12, 3], [10, 3]], 0.6), 32);
    });

export const spiceBowl = (): Mould =>
    model("bazaar spice", (mould) => {
        mould.lathe({ kind: "clay", colour: "#ffffff", tint: 2 }, 0, 0, 0, eased([[0, 0], [8, 0], [9.6, 5], [0, 5]], [0, 0.8, 0.6, 0]), 28);
        mould.lathe({ kind: "sand", colour: "#ffffff", tint: 1 }, 0, 0, 4, eased([[8.8, 0], [4.4, 10], [0, 19]], [0.3, 1, 0.9], 5), 32);
    });

export const fez = (): Mould =>
    model("bazaar fez", (mould) => {
        mould.lathe({ kind: "felt", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0], [11.5, 0], [9, 13.4], [0, 14]], [0, 0.8, 1.5, 0]), 36);
        mould.tube(gilt, [[0, 0, 14.4], [4, 3.6, 14.8], [8, 6.6, 13.4], [9.6, 8.4, 8.6]], 0.5, 6);
        mould.lathe({ kind: "cloth", colour: "#d9a24a" }, 9.6, 8.4, 2, eased([[0, 0], [1.8, 0], [1, 6], [0, 7]], 0.3), 12);
    });

export const hungRug = (mould: Mould, x: number, top: number, wide: number, tall: number, tones: readonly string[], seed: number): void => {
    const felt = (colour: string): Skin => ({ kind: "felt", colour });
    for (const [layer, inset] of [0, 11, 20].entries()) mould.box(felt(of(tones, layer % 2)), x, top + tall / 2, inset / 10, wide - inset * 2, tall - inset * 2, 6, 1.5);
    for (let gem = 0; gem < 9; gem++) mould.within(placed(moved(x + ((gem % 3) - 1) * wide * 0.235, top + tall * (0.24 + 0.26 * Math.floor(gem / 3)), 4), spun(Math.PI / 4)), () => {
        mould.box(felt(tones[1]), 0, 0, 0, wide / 6, wide / 6, 5, 1);
        mould.box(felt((gem + seed) % 2 ? tones[0] : tones[2]), 0, 0, 1, wide / 11, wide / 11, 5, 1);
    });
    for (let strand = 0; strand < 15; strand++) mould.tube({ kind: "cotton", colour: tones[1] }, [[x + ((strand - 7) * wide) / 15.4, top + tall - 1, 3], [x + ((strand - 7) * wide) / 15 + ((strand * 5) % 3) - 1, top + tall + 9, 3]], 1.7, 5);
};

export const conjurersCloth = (mould: Mould, loopAt: (off: number) => Flat[], tones: readonly [cloth: string, band: string, sign: string], tassels: readonly Vec[]): void => {
    const felt = (colour: string): Skin => ({ kind: "felt", colour });
    const braid = (off: number, thick: number, z: number) => { const loop = loopAt(off); mould.tube(gilt, [...loop, loop[0]].map(([x, y]): Vec => [x, y, z]), thick, 7); };
    mould.slab(felt(tones[1]), [loopAt(0)], -1, 4, 1.6);
    mould.slab(felt(tones[0]), [loopAt(26)], 0, 3.8, 0.6);
    braid(0, 2.6, 1.6);
    braid(26, 1.3, 3.4);
    const middle = loopAt(13);
    let [walked, next] = [0, 20];
    middle.forEach(([x, y], place) => {
        const [toX, toY] = middle[(place + 1) % middle.length];
        const far = Math.hypot(toX - x, toY - y) || 1;
        for (; next < walked + far; next += 58) mould.within(placed(moved(x + ((toX - x) * (next - walked)) / far, y + ((toY - y) * (next - walked)) / far, 2.4), spun(Math.atan2(toY - y, toX - x)), sized(1.5, 0.9, 1), spun(Math.PI / 4)), () => mould.box(gilt, 0, 0, 0, 8, 8, 1.2, 0.5));
        walked += far;
    });
    mould.within(placed(moved(960, 648, 3.4), sized(1, 0.56, 1)), () => {
        for (const [reach, colour, z] of [[210, tones[2], 0], [160, tones[0], 0.3], [112, tones[2], 0.6], [64, tones[0], 0.9]] as const) for (const turn of [0, Math.PI / 4]) mould.within(spun(turn), () => mould.box(felt(colour), 0, 0, z, reach, reach, 0.8, 0.3));
    });
    for (const [x, y, turn] of tassels) mould.within(placed(moved(x, y, 3), spun(turn)), () => {
        mould.ball(gilt, 5, 0, 1, 5.4, 5.4, 4);
        for (let strand = 0; strand < 7; strand++) mould.tube({ kind: "cotton", colour: "#d9a24a" }, [[9, 0, 1], [18, (strand - 3) * 2.2, 1.4], [32, (strand - 3) * 3.4, 0]], 1.5, 5);
    });
};

export const silkChain = (mould: Mould, tones: readonly string[], [x, y]: Flat, long: number): void => {
    for (const [index, colour] of tones.entries()) {
        const spot = (share: number): Flat => { const along = index + share; return [x - along * long, y + 13 * Math.sin(along * 2.3) + along * 6]; };
        mould.sheet({ kind: "cloth", colour }, 25, 25, (across, down) => {
            const [atX, atY] = spot(across);
            const full = Math.sin(Math.PI * across) ** 0.7;
            const side = down * 2 - 1;
            return [atX + side * 5 * full, atY + side * (4 + 24 * full), 3 + (1 - side * side) * 5 + full * 5 * (0.5 + 0.5 * Math.cos(side * 7.4 + index + across * 2))];
        }, -1);
        if (index) mould.ball({ kind: "cloth", colour }, ...spot(0), 8, 8, 7.4, 6.4);
    }
};

export const townGate = (mould: Mould): void => {
    const [wall, tile, dark]: readonly Skin[] = [{ kind: "clay", colour: "#b06a4a" }, { kind: "enamel", colour: "#3f8f96" }, { kind: "clay", colour: "#7a4258" }];
    const arch = (wide: number, round: number): Flat[] => [[wide, 72], ...Array.from({ length: 19 }, (_, step): Flat => { const turn = -0.42 + (step / 18) * (Math.PI + 0.84); return [Math.cos(turn) * round, 16 - Math.sin(turn) * round]; }), [-wide, 72]];
    for (const [y, colour] of [[-10, "#d9708a"], [14, "#f08a6a"], [50, "#ffb070"]] as const) mould.box({ kind: "glow", colour, glow: 0.2 }, 0, y, y - 100, 200, 66, 4, 1);
    mould.ball({ kind: "glow", colour: "#ffdf9a", glow: 0.4 }, 12, 26, -40, 19, 19, 3);
    mould.ball(dark, -30, 62, -36, 24, 30, 4);
    mould.ball(dark, 40, 62, -36, 40, 14, 4);
    mould.tube(dark, [[-30, 36, -36], [-30, 22, -36]], 1.6, 6);
    mould.tube(dark, [[36, 62, -36], [36, 4, -36]], (share) => (share > 0.9 ? 3 : 5), 10);
    mould.slab(wall, [[[-420, 72], [-420, -90], [420, -90], [420, 72]], arch(45, 50)], -20, 20, 2);
    mould.slab(tile, [arch(56, 62), arch(45, 50)], 0, 8, 1.4);
    for (const x of [-196, -140, 140, 196]) {
        mould.box(tile, x, 4, 0, 30, 48, 5, 14);
        mould.box({ kind: "glow", colour: "#ffc070", glow: 0.4 }, x, 5, 2, 20, 37, 5, 9);
    }
};

import type { Random, Rectangle } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { pick } from "../Random.ts";
import { drawJets } from "./Blaze.ts";
import type { Diorama, Rect } from "./Diorama.ts";
import type { Look } from "./Folk.ts";
import { person } from "./Folk.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { curve, model, tuft } from "./Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { coated } from "./Outback.ts";
import { of, ringOf } from "./Outdoors.ts";
import { archway, brass, doorway, facade, fieldstone, flagstone, layWater, lily, luck, mirrored, petalled, reed, ribbon, whole } from "./Props.ts";

type Paint = CanvasRenderingContext2D;
const skin = (kind: Kind, colour: string, tint?: 1 | 2): Skin => ({ kind, colour, tint });

const layers = ["#b97a5c", "#cf9873", "#dfb28b", "#edcda4", "#ddab88", "#cc9270"].map(colourOf);
const tuffAt = (up: number, fold: number): Vec => {
    const at = clamp(up + 0.42 * fold, 0, 0.999) * (layers.length - 1);
    return blend(blend(layers[Math.floor(at)], layers[Math.floor(at) + 1], smooth(0.2, 0.8, at % 1)), layers[0], clamp(-1.5 * fold - 0.12, 0, 0.55));
};

interface Spire { x?: number; y?: number; reach: number; high: number; neck: number; bow?: number; lean?: number; hat?: number; seed: number; flutes?: number }
const wideAt = ({ reach, neck, bow = 0.8 }: Spire, up: number): number => reach * (neck + (1 - neck) * (1 - up) ** bow) * (neck < 0.06 ? 1 : 1 + 0.16 * (1 - up) ** 7);
const foldAt = ({ seed }: Spire, turn: number, up: number): number => lumps(Math.cos(turn) * 2.7 + seed * 3.1, Math.sin(turn) * 2.7 + seed, up * 1.4 + seed) + 0.55 * lumps(Math.cos(turn) * 6.4 + seed, Math.sin(turn) * 6.4, up * 2 + seed * 2);
const farAt = (one: Spire, turn: number, up: number): number => Math.max(0.4, wideAt(one, up)) * (1 + (one.flutes ?? 0.17) * 2 * foldAt(one, turn, up) * (1 - up * 0.6));
const spire = (mould: Mould, one: Spire): void => {
    const { x = 0, y = 0, high, lean = 0, hat = 0, seed, neck } = one;
    const [columns, rows] = [44, 24];
    coated(mould, "stone", columns, rows, (column, row) => {
        const [turn, up] = [(column / columns) * whole, Math.min(1, row / (rows - 3))];
        const far = row > rows - 3 ? farAt(one, turn, 1) * (rows - 1 - row) * 0.36 : farAt(one, turn, up);
        return [x + Math.cos(turn) * far + lean * up * up, y + Math.sin(turn) * far, up * high - 3 + (row > rows - 3 ? (row - rows + 3) * 4 * neck : 0)];
    }, (_, column, row) => tuffAt(Math.min(1, row / (rows - 3)) * 0.9 + 0.05 * Math.sin(row * 1.9 + seed), foldAt(one, (column / columns) * whole, row / (rows - 1))));
    if (hat) {
        mould.blob(skin("stone", "#6d5347"), x + lean, y, high + hat * 0.3, hat, hat * 0.94, hat * 0.46, 0.3, seed * 2.3, 1.5, 26);
        mould.blob(skin("stone", "#836a5a"), x + lean - hat * 0.16, y - hat * 0.08, high + hat * 0.56, hat * 0.62, hat * 0.58, hat * 0.34, 0.34, seed * 1.7 + 4, 1.4, 20);
    }
};
const onSpire = (mould: Mould, one: Spire, turn: number, up: number, shape: () => void, leans = false): void => {
    const [far, slope] = [farAt(one, Math.PI / 2 - turn, up), Math.atan2(wideAt(one, up) - wideAt(one, Math.min(1, up + 0.08)), one.high * 0.08)];
    mould.within(placed(moved((one.x ?? 0) + (one.lean ?? 0) * up * up + Math.sin(turn) * far, (one.y ?? 0) + Math.cos(turn) * far, up * one.high - 3), spun(-turn), spun(leans ? slope : 0, 0)), shape);
};
const carved = (mould: Mould, wide: number, high: number, isLit: boolean): void => facade(mould, 0, 0, 0, () => {
    mould.slab(skin("stone", "#f0d3aa"), [archway(wide + 3.6, high + 2.6), archway(wide, high).toReversed()], -5, 6.6, 0.8);
    mould.slab({ ...skin("clay", isLit ? "#ffb457" : "#4c2f2c"), glow: isLit ? 0.42 : 0 }, [archway(wide + 1, high + 1)], -5, 5.4, 0.4);
    if (isLit || wide > 7) mould.box(skin("wood", "#7a4a35"), 0, -high / 2, 0.2, 1.2, high, 0.9, 0.3);
});
const kilims = [["#a8322f", "#e7b54b", "#24566b", "#f0dcb4"], ["#2b5f6e", "#e59a45", "#b43d34", "#f1dfbb"], ["#c25a34", "#2d4f64", "#efd08a", "#7d2733"], ["#7d2b3a", "#e4a93f", "#4c7a62", "#f0dcb4"]].map((tones) => tones.map(colourOf));
const kilimTone = (seed: number, across: number, along: number): Vec => {
    const tones = kilims[seed % kilims.length];
    const [x, y] = [Math.abs(across - 0.5) * 2, along * (seed % 2 ? 3 : 2.5)];
    if (x > 0.87) return tones[2];
    if (x > 0.76) return tones[Math.floor(along * 26) % 2 ? 3 : 0];
    if (along < 0.07 || along > 0.93) return tones[Math.floor(across * 14) % 2 ? 1 : 2];
    const gem = x / 0.76 + Math.abs((y % 1) - 0.5) * 2;
    return gem < 0.28 ? tones[1] : gem < 0.52 ? tones[2] : gem < 0.8 ? tones[3] : gem < 1 ? tones[1] : gem < 1.3 ? tones[0] : tones[seed % 3 === 1 ? 2 : 0];
};
const cloths = (mould: Mould, seed: number, columns: number, rows: number, spotOf: (across: number, along: number) => Vec): void =>
    coated(mould, "felt", columns, rows, (column, row) => spotOf(column / (columns - 1), row / (rows - 1)), (_, column, row) => kilimTone(seed, column / (columns - 1), row / (rows - 1)), false);
const kilim = (variant: number): Mould => model(`cappadocia kilim${variant % 4}`, (mould) => {
    mould.box(skin("cloth", "#efdcb6"), 0, 0, 0, 86, 46, 0.8, 0.3);
    for (const side of [-1, 1]) for (let strand = 0; strand < 15; strand++) mould.tube(skin("cloth", "#f0dfba"), [[side * 42, strand * 3 - 21, 0.7], [side * (46.4 + luck(strand, side + 2)), strand * 3 - 21 + 1.6 * (luck(strand, side + 5) - 0.5), 0.5]], 0.62, 4);
    cloths(mould, variant, 41, 61, (across, along) => [(along - 0.5) * 85, (0.5 - across) * 45, 1.6 + 0.35 * Math.sin(along * 9 + variant)]);
});
const hung = (mould: Mould, seed: number, wide: number, tall: number): void => cloths(mould, seed, 29, 37, (across, along) => [(across - 0.5) * wide, 2.6 + 1.5 * Math.sin(across * 9 + seed) * along - 5 * (1 - Math.min(1, along * 9)), 2 - along * tall]);

const steps = (mould: Mould, count: number, wide: number, out: number): void => { for (let step = 0; step < count; step++) mould.box(skin("stone", of(["#d9ab85", "#cb9a76", "#e2b892"], step)), 0, out + (count - step) * 5 - 3, -2, wide + (count - step) * 2.6, 7, 2 + (step + 1) * 3.2, 1); };
export const fairyChimney = (variant: number, isLit = false): Mould => model(`cappadocia chimney${variant % 6} ${isLit}`, (mould) => {
    const kind = variant % 6;
    const eyes = (one: Spire, spots: readonly (readonly [turn: number, up: number, wide?: number, high?: number, dark?: boolean])[]): void => { for (const [turn, up, wide = 7, high = 10, dark] of spots) onSpire(mould, one, turn, up, () => carved(mould, wide, high, isLit && !dark), true); };
    if (kind === 0) {
        const home: Spire = { reach: 43, high: 138, neck: 0.05, bow: 0.86, lean: 5, seed: 3 };
        spire(mould, home);
        spire(mould, { x: -33, y: 6, reach: 20, high: 62, neck: 0.06, bow: 0.8, seed: 8 });
        onSpire(mould, home, 0.12, 0.05, () => { doorway(mould, 0, 1, 0, 14, 25, skin("stone", "#efcda5"), skin("wood", "#3f7d86")); steps(mould, 3, 18, 3); });
        eyes(home, [[-0.72, 0.16, 8, 12], [0.98, 0.2, 8, 12], [0.06, 0.4, 10, 14], [-0.62, 0.5], [0.72, 0.52, 6, 9, true], [0.1, 0.68, 6, 9]]);
        onSpire(mould, home, 0.06, 0.4, () => { mould.box(skin("wood", "#9c6b43"), 0, 4, -3.4, 22, 9, 2.6, 0.8); mould.within(moved(0, 7.4, -1), () => hung(mould, 0, 15, 21)); });
    } else if (kind === 1) {
        const tall: Spire = { reach: 29, high: 150, neck: 0.34, bow: 1.25, lean: -4, hat: 21, seed: 5 };
        spire(mould, tall);
        eyes(tall, [[0.22, 0.34, 7, 11], [-0.5, 0.56, 6, 9, true], [0.4, 0.7, 6, 9]]);
        onSpire(mould, tall, 0.22, 0.02, () => { for (const side of [-1, 1]) mould.tube(skin("wood", "#8d6240"), [[side * 4.6, 9, 0], [side * 4, -1, 54]], 1.1, 6); for (let rung = 0; rung < 8; rung++) mould.tube(skin("wood", "#b0814f"), [[-5, 8 - rung * 1.15, 6 + rung * 6], [5, 8 - rung * 1.15, 6 + rung * 6]], 0.9, 5); });
    } else if (kind === 2) {
        const sisters: Spire[] = [{ x: -4, y: -8, reach: 27, high: 134, neck: 0.32, bow: 1.2, hat: 18, seed: 1 }, { x: -29, y: 5, reach: 21, high: 100, neck: 0.34, bow: 1.2, lean: -3, hat: 14.6, seed: 6 }, { x: 23, y: 6, reach: 22, high: 82, neck: 0.36, bow: 1.1, lean: 3, hat: 15.6, seed: 11 }];
        for (const one of sisters) spire(mould, one);
        eyes(sisters[2], [[0.1, 0.32, 7, 11]]);
        eyes(sisters[0], [[0.1, 0.52, 6, 10]]);
        eyes(sisters[1], [[-0.1, 0.44, 6, 9, true]]);
    } else if (kind === 3) {
        const cote: Spire = { reach: 40, high: 104, neck: 0.36, bow: 0.5, seed: 14, flutes: 0.12 };
        spire(mould, cote);
        spire(mould, { x: 34, y: 4, reach: 20, high: 58, neck: 0.05, bow: 0.8, seed: 17 });
        onSpire(mould, cote, -0.08, 0.3, () => facade(mould, 0, 1, 0, () => {
            mould.slab(skin("painted", "#e8cda2"), [[[-22, -40], [22, -40], [23, 1], [-23, 1]]], -14, 15.4, 1.4);
            for (let gem = 0; gem < 6; gem++) mould.within(placed(moved(gem * 7.4 - 18.5, -36.6, 0.8), spun(Math.PI / 4)), () => mould.box(skin("painted", gem % 2 ? "#2f6f7c" : "#b8433a"), 0, 0, 0, 3.6, 3.6, 1.2, 0.3));
            for (let row = 0; row < 3; row++) for (let column = 0; column < 5; column++) {
                const [x, y] = [column * 8.4 - 16.8, row * 11.6 - 25];
                mould.slab(skin("painted", of(["#b8433a", "#2f6f7c", "#d9973a"], row + column)), [archway(6.8, 9.4).map(([atX, atY]): Flat => [atX + x, atY + y])], 0.6, 1.3, 0.4);
                mould.slab(skin("clay", "#40292a"), [archway(4.4, 7.2).map(([atX, atY]): Flat => [atX + x, atY + y - 0.6])], 0.6, 1.7, 0.3);
            }
            mould.box(skin("wood", "#94683f"), 0, 2.4, -2, 46, 2.6, 7, 0.8);
        }), true);
        eyes(cote, [[0.9, 0.12, 8, 12]]);
    } else if (kind === 4) {
        const stout: Spire = { reach: 27, high: 66, neck: 0.44, bow: 1.1, hat: 29, seed: 21 };
        spire(mould, stout);
        onSpire(mould, stout, -0.1, 0.06, () => { doorway(mould, 0, 1, 0, 12, 21, skin("stone", "#efcda5"), skin("wood", "#b5533c")); steps(mould, 2, 15, 2); });
        eyes(stout, [[0.66, 0.36, 6, 9]]);
    } else {
        const thin: Spire = { reach: 24, high: 112, neck: 0.05, bow: 0.92, lean: 3, seed: 27 };
        spire(mould, thin);
        spire(mould, { x: 21, y: 6, reach: 16, high: 60, neck: 0.05, bow: 0.8, lean: 2, seed: 31 });
        spire(mould, { x: -17, y: 8, reach: 13, high: 38, neck: 0.06, bow: 0.7, seed: 33 });
        eyes(thin, [[-0.1, 0.3, 7, 10], [0.24, 0.52, 5.4, 8, true]]);
    }
});

type Pattern = (gore: number, band: number) => 0 | 1 | 2;
const gores = 16;
const patterns: readonly { bands: number; slant: 0 | 1 | 2; tone: Pattern }[] = [
    { bands: 7, slant: 0, tone: (gore, band) => (band === 3 ? (gore % 2 ? 2 : 1) : gore % 2 ? 1 : 0) },
    { bands: 8, slant: 2, tone: (_, band) => ([0, 1, 2, 0, 1, 2, 0, 1] as const)[band] },
    { bands: 8, slant: 1, tone: (gore, band) => ([0, 0, 1, 2] as const)[(gore + band) % 4] },
    { bands: 7, slant: 0, tone: (gore, band) => (band === 0 || band === 6 ? 1 : (gore + band) % 2 ? 0 : 2) },
    { bands: 6, slant: 2, tone: (gore, band) => (band === 2 ? 2 : band === 3 ? 1 : gore % 4 < 2 ? 0 : 1) },
];
const sewn = (mould: Mould, pattern: number, lit: number, puff: number, spotOf: (turn: number, along: number, full: number) => Vec): void => {
    const { bands, slant, tone } = patterns[pattern % patterns.length];
    const cream = "#f3e2c1";
    for (let gore = 0; gore < gores; gore++) for (let band = 0; band < bands; band++) {
        const slot = tone(gore, band);
        const edge = (across: number, at: number): number => clamp((at + (slant === 1 ? across : slant === 2 ? (gore % 2 ? across : 1 - across) : 0) * (at > 0 && at < bands ? 1 : 0)) / bands, 0, 1);
        const cloth: Skin = { kind: "cloth", colour: slot === 2 ? cream : "#ffffff", tint: slot === 2 ? 0 : slot === 0 ? 1 : 2, glow: lit * (0.2 + 0.8 * (band / (bands - 1))) };
        mould.sheet(cloth, 5, 6, (across, down) => spotOf(((gore + across) / gores) * whole, edge(across, band) + (edge(across, band + 1) - edge(across, band)) * down, 1 + puff * Math.sin(Math.PI * across)));
    }
};
const basketWide = 21;
const hamper = (mould: Mould, deep: number, high: number): void => {
    const rim = (turn: number, grown: number): Flat => {
        const [x, y] = [Math.cos(turn), Math.sin(turn)];
        const far = grown / (Math.abs(x) ** 5 + Math.abs(y) ** 5) ** 0.2;
        return [(x * far * basketWide) / 2, (y * far * deep) / 2];
    };
    const [dark, light] = ["#94602f", "#d3a05c"].map(colourOf);
    coated(mould, "wood", 56, 11, (column, row) => {
        const [x, y] = rim((column / 56) * whole, 0.9 + 0.012 * row + 0.035 * Math.cos(column * Math.PI + row * Math.PI));
        return [x, y, (row / 10) * high];
    }, (_, column, row) => blend(dark, light, (column + row) % 2 ? 0.95 : 0.35));
    mould.slab(skin("clay", "#5d3a28"), [Array.from({ length: 30 }, (_, at) => rim((at / 30) * whole, 0.86))], 1, 1.4, 0.4);
    const loop = Array.from({ length: 33 }, (_, at): Vec => [...rim((at / 32) * whole, 1.02), high + 0.6]);
    mould.tube(skin("clay", "#7a4230"), loop, 1.7, 7);
    for (const x of [-1, 1]) for (const y of [-1, 1]) mould.tube(skin("clay", "#7a4230"), [[x * basketWide * 0.43, y * deep * 0.43, 1], [x * basketWide * 0.45, y * deep * 0.45, high]], 1.3, 6);
};
const burner = (mould: Mould, deep: number, from: number, to: number): void => {
    for (const x of [-1, 1]) for (const y of [-1, 1]) mould.tube(skin("metal", "#a9a7a5"), [[x * basketWide * 0.45, y * deep * 0.45, from], [x * basketWide * 0.26, y * deep * 0.28, to]], 0.8, 6);
    mould.box(skin("metal", "#6f7176"), 0, 0, to - 1, basketWide * 0.6, deep * 0.62, 2, 0.8);
    for (const side of [-1, 1]) mould.post(skin("metal", "#c9ccd1"), side * 3.4, 0, to, 2.7, 6, 1);
};
const mouthHigh = 34;
const feastBalloon = (variant: number, lit = 0): Mould => model(`cappadocia balloon${variant % 5} ${lit}`, (mould) => {
    const reachAt = (along: number): number => 12 * along ** 3 + 50 * Math.sin(Math.PI * along ** 0.82);
    sewn(mould, variant, lit, 0.05, (turn, along, full) => [Math.cos(turn) * reachAt(along) * full, Math.sin(turn) * reachAt(along) * full, mouthHigh + 116 * (1 - along ** 1.6)]);
    for (let rope = 0; rope < 8; rope++) { const turn = (rope + 0.5) * (whole / 8); mould.tube(skin("cloth", "#c9ac84"), [[Math.cos(turn) * 12, Math.sin(turn) * 12, mouthHigh + 1], [Math.sign(Math.cos(turn)) * 8, Math.sign(Math.sin(turn)) * 6.6, 14]], 0.45, 4); }
    hamper(mould, 17, 13);
    burner(mould, 17, 13, 24);
});
const laidBalloon = (variant: number, fill: number, lit = 0): Mould => model(`cappadocia laid${variant % 5} ${fill} ${lit}`, (mould) => {
    const flat = 1 - fill;
    sewn(mould, variant, lit, 0.05 * fill + 0.02, (turn, along, full) => {
        const reach = (11 * along ** 3 + 50 * Math.sin(Math.PI * along ** 0.86)) * full;
        const blown = clamp(fill * (0.34 + 1.5 * along) * (1 + 0.24 * lumps(along * 5, Math.cos(turn) * 1.4 + variant, 3)), 0.03, 1);
        const crease = 2.6 * flat * lumps(along * 13 + variant, Math.cos(turn) * 5, 6);
        return [78 - 156 * along ** 1.24, Math.cos(turn) * reach * (1 + 0.2 * (1 - blown)), Math.max(0.4, (Math.sin(turn) + 0.94) * reach * blown * 0.62 + crease * (Math.sin(turn) > -0.2 ? 1 : 0)) + (Math.sin(turn) > 0 ? 1.2 : 0)];
    });
    for (let rope = 0; rope < 8; rope++) { const turn = (rope / 8) * whole; mould.tube(skin("cloth", "#c9ac84"), [[-77, Math.cos(turn) * 11, 8 + Math.sin(turn) * 7], [-92, Math.cos(turn) * 8, 10 + Math.sin(turn) * 7.6]], 0.5, 4); }
});
export const tippedBasket = (): Mould => model("cappadocia tipped", (mould) => mould.within(placed(moved(-24, 0, 11), spun(Math.PI / 2, 1)), () => {
    hamper(mould, 23, 16);
    burner(mould, 23, 16, 29);
}));

export const thornBush = (variant: number): Mould => model(`cappadocia thorns${variant % 4}`, (mould) => {
    const [seed, high] = [variant % 4, 30];
    mould.blob(skin("foliage", "#4e3a45"), 0, 0, high - 1, 38, 38, 32, 0.26, seed * 4 + 1, 1.8, 30);
    const at = (turn: number, up: number, far: number): Vec => [Math.cos(turn) * Math.cos(up) * far, Math.sin(turn) * Math.cos(up) * far, high + Math.sin(up) * far * 0.9];
    for (let cane = 0; cane < 30; cane++) {
        const [from, rises, bend] = [cane * 2.39996 + seed, 1.3 * (cane / 29) - 0.12, (luck(seed, cane) - 0.5) * 2.4];
        const spots = Array.from({ length: 11 }, (_, step): Vec => at(from + (bend * step) / 10, rises + 0.5 * Math.sin((step / 10) * Math.PI) - 0.12, 37 + 8 * Math.sin((step / 10) * Math.PI) + 2.4 * luck(cane, step)));
        mould.tube(skin("wood", of(["#7d5661", "#93656a", "#66475a"], cane)), spots, (share) => 2.5 - 1.3 * share, 6);
        for (const step of [1, 3, 5, 7, 9]) {
            const [x, y, z] = spots[step];
            const [outX, outY, outZ] = [x + 3 * (luck(cane, step + 20) - 0.5) * 9, y + 3 * (luck(cane, step + 40) - 0.5) * 9, z - high + 8];
            const far = Math.hypot(outX, outY, outZ) || 1;
            mould.tube(skin("clay", "#f0deb6"), [[x, y, z], [x + (outX / far) * 5, y + (outY / far) * 5, z + (outZ / far) * 5], [x + (outX / far) * 10.4, y + (outY / far) * 10.4, z + (outZ / far) * 10.4]], (share) => 1.25 * (1 - share) + 0.12, 5);
        }
    }
    for (let berry = 0; berry < 13; berry++) mould.ball(skin("enamel", berry % 3 ? "#cf3a32" : "#e2603a"), ...at(berry * 2.4 + seed * 2, 0.25 + 1.15 * luck(seed + 3, berry), 45), 3.1);
    for (let leaf = 0; leaf < 26; leaf++) { const spot = at(leaf * 1.7 + seed, 0.1 + 1.3 * luck(seed + 7, leaf), 43); mould.within(placed(moved(...spot), spun(leaf * 1.3), spun(0.5, 1)), () => mould.ball(skin("foliage", of(["#8a8a4e", "#75763f"], leaf)), 0, 0, 0, 4.2, 2.3, 0.8)); }
});

const straws = ["#f6da80", "#dfb858", "#ecca6e", "#c99e45"] as const;
export const baleHigh = 33.3;
export const roundBale = (variant: number): Mould => model(`cappadocia bale${variant % 4}`, (mould) => {
    const seed = variant % 4;
    mould.lathe(skin("cloth", of(["#b58d43", "#a9813f", "#bd9850", "#a27c41"], seed)), 0, 0, 0, eased([[0, 0], [48.6, 0], [49.4, 14], [48.4, baleHigh], [0, baleHigh]], [0, 3, 8, 9, 0]), 72);
    const winds = 7 + (seed % 2);
    const coil = Array.from({ length: winds * 26 }, (_, step): Vec => { const turn = (step / 26) * whole + seed; const far = 2 + (step / (winds * 26)) * 43; return [Math.cos(turn) * far + 1.6 * lumps(step * 0.3, seed, 2), Math.sin(turn) * far + 1.6 * lumps(step * 0.3, seed, 7), baleHigh - 0.6 + 1.6 * lumps(step * 0.5, seed, 4) + 3 * Math.exp(-far / 9)]; });
    mould.tube(skin("clay", of(["#efca68", "#e0b552", "#f3d47a", "#dbac50"], seed)), coil, (share) => 2.2 + 0.7 * Math.sin(share * 90), 6);
    for (let wisp = 0; wisp < 118; wisp++) {
        const [turn, up, long] = [wisp * 2.39996 + seed, baleHigh * (0.12 + 0.88 * luck(seed + 11, wisp) ** 0.6), 5 + 6 * luck(seed + 12, wisp)];
        const way = turn + 1.5 * (luck(seed + 13, wisp) - 0.5) * 1.8;
        mould.tube(skin("clay", of(straws, wisp)), [[Math.cos(turn) * 46.5, Math.sin(turn) * 46.5, up], [Math.cos(turn) * 47 + Math.cos(way) * long, Math.sin(turn) * 47 + Math.sin(way) * long, up - 1 - 4 * luck(seed + 14, wisp)]], (share) => 0.85 - 0.45 * share, 4);
    }
    for (let wisp = 0; wisp < 46; wisp++) {
        const [turn, far, way, long] = [wisp * 2.39996 + seed, 51 + 13 * luck(seed + 15, wisp) ** 1.6, wisp * 1.7 + seed, 4 + 5 * luck(seed + 16, wisp)];
        mould.tube(skin("clay", of(straws, wisp + 1)), [[Math.cos(turn) * far, Math.sin(turn) * far, 0.7], [Math.cos(turn) * far + Math.cos(way) * long, Math.sin(turn) * far + Math.sin(way) * long, 0.9]], 0.6, 4);
    }
    for (let straw = 0; straw < 130; straw++) {
        const [turn, far, long] = [straw * 2.39996 + seed, 45 * Math.sqrt((straw + 0.5) / 130), 5 + 7 * luck(seed + 4, straw)];
        const way = turn + 1.2 + 0.9 * luck(seed + 6, straw);
        const [x, y] = [Math.cos(turn) * far, Math.sin(turn) * far];
        mould.tube(skin("clay", of(straws, straw)), [[x, y, baleHigh + 0.8], [x + Math.cos(way) * long, y + Math.sin(way) * long, baleHigh + 1.2 + 2 * luck(seed + 8, straw)]], 0.55, 4);
    }
    for (let straw = 0; straw < 70; straw++) { const turn = (straw / 70) * whole; const up = 3 + 25 * luck(seed + 2, straw); mould.tube(skin("clay", of(straws, straw + 1)), [[Math.cos(turn) * 49.6, Math.sin(turn) * 49.6, up], [Math.cos(turn + 0.14) * 50.4, Math.sin(turn + 0.14) * 50.4, up + 5 * (luck(seed + 3, straw) - 0.5)]], 0.7, 4); }
    for (const up of [9, 21]) mould.tube(skin("cloth", of(["#b8503c", "#3f7480", "#a8703a", "#7d4a5a"], seed)), ringOf(50.1, up, 60), 0.8, 5);
});
export const strawBrick = (variant: number, wide: number, deep: number, high: number): Mould => model(`cappadocia brick${variant % 3} ${wide} ${deep} ${high}`, (mould) => {
    const seed = variant % 3;
    mould.box(skin("cloth", of(["#d6b56c", "#c9a75f", "#dcc07c"], seed)), 0, 0, 0, wide, deep, high, 4.4);
    const flat = wide >= deep;
    for (const side of [-0.24, 0.24]) { const at = side * (flat ? wide : deep); const loop: Vec[] = [[0, -0.5, 0], [0, -0.5, 1], [0, 0.5, 1], [0, 0.5, 0]].map(([, y, z]): Vec => { const off = y * ((flat ? deep : wide) + 0.6); return flat ? [at, off, z * (high + 0.3)] : [off, at, z * (high + 0.3)]; }); mould.tube(skin("cloth", "#a94c38"), loop, 1, 5); }
    for (let straw = 0; straw < 62; straw++) {
        const [x, y, way] = [(((straw * 0.618) % 1) - 0.5) * (wide - 14), (((straw * 0.755) % 1) - 0.5) * (deep - 12), (flat ? Math.PI / 2 : 0) + (luck(seed + 5, straw) - 0.5) * 1.5];
        const long = 4 + 5 * luck(seed + 9, straw);
        mould.tube(skin("clay", of(straws, straw)), [[x - Math.cos(way) * long, y - Math.sin(way) * long, high + 0.1], [x + Math.cos(way) * long, y + Math.sin(way) * long, high + 0.5 + luck(seed + 7, straw)]], 0.55, 4);
        if (straw % 2) mould.tube(skin("clay", of(straws, straw + 2)), [[x, deep / 2, 4 + (high - 8) * luck(seed + 6, straw)], [x + 7, deep / 2 + 0.6, 4 + (high - 8) * luck(seed + 6, straw) + 2 * (luck(seed + 8, straw) - 0.5)]], 0.6, 4);
    }
});

const samovar = (): Mould => model("cappadocia samovar", (mould) => {
    const copper = skin("metal", "#d98a4a");
    mould.lathe(brass, 0, 0, 0, eased([[0, 0], [8.6, 0], [8.6, 2.6], [4.4, 6], [4.4, 9], [10.8, 15], [12, 27], [8, 35], [8, 38], [0, 38]], [0, 1, 1.6, 2, 2, 4, 5, 3, 1, 0]), 34);
    mould.lathe(copper, 0, 0, 37, eased([[0, 0], [6.4, 0], [6.4, 12], [8, 13.6], [0, 14]], [0, 1, 1.4, 0.6, 0]), 24);
    mould.lathe(skin("enamel", "#f0e2c6"), 0, 0, 51, eased([[0, 0], [6, 0], [8.4, 5], [5, 11], [1.4, 12.6], [0, 13]], [0, 1.6, 3, 1.6, 0.6, 0]), 24);
    mould.ball(skin("enamel", "#b5423a"), 0, 0, 65.4, 1.9);
    mould.tube(skin("enamel", "#f0e2c6"), curve([7, 0, 54], [13, 0, 55], [14, 0, 62], 7), (share) => 1.9 - 0.7 * share, 8);
    mould.tube(skin("enamel", "#b5423a"), curve([-6.6, 0, 61], [-15, 0, 61], [-7, 0, 53], 8), 1.1, 6);
    for (const side of [-1, 1]) mould.tube(skin("wood", "#4c2e25"), curve([side * 11, 0, 30], [side * 20, 0, 31], [side * 11.6, 0, 21], 8), 1.2, 6);
    mould.tube(brass, curve([0, 11, 17], [0, 18, 17], [0, 18.6, 12], 6), 1.5, 7);
    mould.box(skin("wood", "#4c2e25"), 0, 16.4, 18, 6, 1.8, 1.8, 0.6);
    mould.tube(brass, ringOf(11.8, 23), 0.7, 5);
});
const tulipGlass = (mould: Mould, x: number, y: number, z: number): void => {
    mould.lathe(skin("enamel", "#f3e6cd"), x, y, z, eased([[0, 0], [3.4, 0.2], [4.6, 1.3], [0, 1.1]], 0.3), 16);
    mould.lathe(skin("glass", "#b4451f"), x, y, z + 1, eased([[0, 0], [2, 0], [1.5, 2.6], [2.5, 6], [0, 6]], [0, 0.6, 0.8, 0.3, 0]), 14);
};
const teaTray = (): Mould => model("cappadocia tray", (mould) => {
    mould.lathe(brass, 0, 0, 0, eased([[0, 0], [15, 0], [17, 2.2], [15.6, 1.8], [0, 1]], 0.5), 32);
    for (let glass = 0; glass < 5; glass++) tulipGlass(mould, Math.cos(glass * 1.257) * 9.6, Math.sin(glass * 1.257) * 9.6, 1);
    for (let lump = 0; lump < 5; lump++) mould.box(skin("clay", "#f6ead2"), lump * 2.2 - 4, (lump % 2) * 2.6 - 1, 1 + (lump > 3 ? 2 : 0), 2.4, 2.4, 2, 0.4);
});

export const poppy = (variant: number): Mould => model(`cappadocia poppy${variant % 3}`, (mould) => {
    const [seed, up] = [variant % 3, 6 + (variant % 3) * 1.4];
    mould.tube(skin("clay", "#6f8f45"), [[0, 0, -1], [0.6, 0, up * 0.5], [0, 0, up]], 0.6, 4);
    petalled(mould, skin("cloth", "#ffffff", 1), 4, 2.6, up + 1, 3.1, 3, 1, 0.5, seed);
    petalled(mould, skin("cloth", "#e6e6e6", 1), 2, 1.6, up + 2, 2.4, 2.4, 0.8, 0.7, seed + 0.8);
    mould.ball(skin("clay", "#33262b"), 0, 0, up + 1.8, 1.5, 1.5, 1.2);
});
export const apricots = (variant: number): Mould => model(`cappadocia apricots${variant % 3}`, (mould) => {
    for (let fruit = 0; fruit < 15; fruit++) {
        const [turn, up] = [fruit * 2.39996 + variant * 1.1, 0.16 + 0.78 * luck(variant % 3, fruit + 2)];
        const out = Math.sqrt(1 - up * up) * 47;
        const spot: Vec = [Math.cos(turn) * out, Math.sin(turn) * out, 52 + up * 47];
        mould.ball(skin("clay", of(["#f09a3e", "#f3ae4c", "#e8803a"], fruit)), ...spot, 4.3, 4.3, 4);
        mould.within(placed(moved(spot[0], spot[1] - 1, spot[2] + 3.6), spun(fruit * 1.9), spun(-0.3, 1)), () => mould.ball(skin("foliage", "#b4cc6a"), 4, 0, 0, 4.4, 2.3, 0.7));
    }
});

const plume = { back: "#6b4634", wing: "#7d5540", tip: "#3f2d2c", breast: "#f0d9b2", bill: "#f0b13a" };
export const falcon = (flap: number): Mould => model(`cappadocia falcon ${flap}`, (mould) => {
    mould.within(spun(0.04, 1), () => {
        mould.ball(skin("clay", plume.back), 0, 0, 0, 19, 8, 7);
        mould.ball(skin("clay", plume.breast), 3, 0, -2.4, 16, 6.6, 6);
        mould.within(placed(moved(19, 0, 3), sized(1.3)), () => {
            mould.ball(skin("clay", plume.back), 0, 0, 0, 7.4, 6.6, 6.2);
            mould.ball(skin("clay", plume.breast), 2.6, 0, -1.6, 5.8, 6, 4.4);
            mould.tube(skin("clay", plume.bill), curve([6, 0, 0], [11.6, 0, 0], [11.6, 0, -3.6], 5), (share) => 2.6 * (1 - share) + 0.5, 7);
            for (const side of [-1, 1]) { mould.ball(skin("enamel", "#f3c24a"), 3.8, side * 4.3, 2.6, 2.2, 1.6, 2.2); mould.ball(skin("enamel", "#2a1f22"), 4.9, side * 4.8, 3, 1.4, 1.1, 1.4); }
        });
        for (let feather = -2; feather <= 2; feather++) mould.within(placed(moved(-14, 0, 0), spun(Math.PI - feather * 0.21)), () => { mould.ball(skin("clay", Math.abs(feather) % 2 ? plume.wing : "#8b6148"), 13, 0, 0.2 * Math.abs(feather), 14, 3.7, 0.9); mould.ball(skin("clay", plume.tip), 22.4, 0, 0.3, 3.4, 3.2, 1); mould.ball(skin("clay", plume.breast), 26, 0, 0.3, 1.6, 2.6, 0.9); });
        for (const side of [-1, 1]) {
            const joint = (share: number): Vec => [9 - 3 * share + 9 * Math.sin(share * Math.PI) - 14 * share ** 3, side * (4 + 58 * share), 3 + flap * 26 * share ** 1.35];
            mould.tube(skin("clay", plume.back), Array.from({ length: 9 }, (_, at) => joint(at / 8)), (share) => 4.4 - 2.8 * share, 8);
            for (let feather = 0; feather < 13; feather++) {
                const share = (feather + 0.6) / 13;
                const [x, y, z] = joint(share);
                const long = 27 + 6 * share - 9 * share ** 5;
                const way = Math.PI - side * (0.02 + 1.12 * share ** 2.2);
                mould.within(placed(moved(x, y, z - 0.4 - 0.05 * feather), spun(way), spun(-flap * 0.1, 1)), () => {
                    mould.ball(skin("clay", feather % 2 ? plume.wing : "#8b6148"), long * 0.46, 0, 0, long * 0.56, 3.9, 0.9);
                    if (feather > 3) mould.ball(skin("clay", plume.tip), long * 0.86, 0, 0.1, long * 0.2, 2.6, 1);
                });
                if (feather < 11) mould.within(placed(moved(x, y, z + 1.3), spun(way)), () => { mould.ball(skin("clay", feather % 2 ? "#a87a5a" : "#93664f"), 8, 0, 0, 11, 3.3, 0.9); mould.ball(skin("clay", "#6b4634"), 3, 0, 1, 6, 3.1, 1); });
            }
        }
    });
});
export const satFalcon = (look: number): Mould => model(`cappadocia satFalcon ${look}`, (mould) => {
    mould.within(placed(moved(0, 0, 15), spun(-0.95, 1)), () => {
        mould.ball(skin("clay", plume.back), 0, 0, 0, 15, 8, 7.4);
        mould.ball(skin("clay", plume.breast), 1, 0, -2.6, 13.4, 7, 6.2);
        for (const side of [-1, 1]) mould.within(placed(moved(-3, side * 6.6, 2), spun(side * 0.1)), () => { mould.ball(skin("clay", plume.wing), -1, 0, 0, 15, 2.8, 6); mould.ball(skin("clay", plume.tip), -14, 0, 0.4, 8, 1.8, 3.4); });
        mould.box(skin("clay", plume.tip), -20, 0, -1, 14, 7, 1.8, 0.8);
    });
    for (let row = 0; row < 3; row++) for (let fleck = 0; fleck < 4 - (row % 2); fleck++) mould.ball(skin("clay", "#b98a62"), 7.6 - row * 0.6, (fleck - 1.5 + (row % 2) * 0.5) * 3, 11 + row * 4, 1, 0.7, 1.3);
    for (const side of [-1, 1]) mould.tube(skin("clay", plume.bill), [[2, side * 3.4, 6], [3, side * 3.6, 0], [7, side * 4, 0]], 1.2, 6);
    mould.within(placed(moved(4, 0, 30), spun(look)), () => {
        mould.ball(skin("clay", plume.back), 0, 0, 0, 7, 6.6, 6.4);
        mould.ball(skin("clay", plume.breast), 2.6, 0, -2, 5, 5.2, 4.2);
        mould.tube(skin("clay", plume.bill), curve([5.6, 0, 0.4], [10.6, 0, 0.6], [10.4, 0, -3], 5), (share) => 2.2 * (1 - share) + 0.5, 7);
        for (const side of [-1, 1]) { mould.ball(skin("enamel", "#f3c24a"), 4.4, side * 4.2, 1.8, 1.8, 1.4, 1.8); mould.ball(skin("enamel", "#2a1f22"), 5.3, side * 4.6, 2, 1.1, 0.9, 1.1); }
    });
});
const wagonTones = ["#b5533c", "#2f6f7c", "#d9973a", "#7d3f52", "#5f8a5a"] as const;
const jug = (kind: number, tone: string): Mould => model(`cappadocia jug${kind} ${tone}`, (mould) => {
    const body = skin("enamel", tone);
    const lines: readonly (readonly Flat[])[] = [[[0, 0], [7, 0], [12, 9], [9, 19], [4.6, 24], [6, 29], [0, 28]], [[0, 0], [9, 0], [15, 6], [14, 13], [11, 15], [0, 12]], [[0, 0], [6, 0], [9.6, 7], [6, 16], [3.4, 25], [4.8, 30], [0, 29]]];
    mould.lathe(body, 0, 0, 0, eased(lines[kind], [0, 1, 4, 4, 2, 0.8, 0]), 28);
    mould.lathe(skin("clay", "#4a2f2a"), 0, 0, 0, [[0, [28.4, 13.4, 29.4][kind], 0, 1], [[4.4, 11.6, 3.6][kind], [28.4, 13.4, 29.4][kind], 0, 1]], 18);
    for (let mark = 0; mark < 9; mark++) mould.ball(skin("enamel", "#f0dcb4"), Math.cos(mark * 0.698) * [11.4, 14.6, 9.2][kind], Math.sin(mark * 0.698) * [11.4, 14.6, 9.2][kind], [10, 7, 8][kind], 1.8, 1.8, 1.8);
    if (kind !== 1) mould.tube(body, curve([[7, 0, 5.4][kind], 0, [20, 0, 22][kind]], [17, 0, 24], [11, 0, 10], 8), 1.4, 6);
});
const wagon = (wide: number, deep: number): Mould => model(`cappadocia wagon ${wide} ${deep}`, (mould) => {
    const high = 32.5;
    for (const x of [-0.31, 0.31]) mould.within(placed(moved(wide * x, deep / 2 - 5, 13), spun(Math.PI / 2, 0)), () => {
        mould.lathe(skin("wood", "#6d452f"), 0, 0, -2, eased([[9.4, 0], [13, 0], [13, 4], [9.4, 4], [9.4, 0]], 0.8), 26);
        for (let spoke = 0; spoke < 4; spoke++) mould.within(spun(spoke * (Math.PI / 4)), () => mould.box(skin("wood", "#a8743f"), 0, 0, -1, 20, 2, 2, 0.6));
        mould.ball(brass, 0, 0, -2, 2.6, 2.6, 2);
    });
    const plank = (y: number, tone: string): void => mould.box(skin("wood", tone), 0, y, high - 9, wide - 1, deep / 5 - 0.4, 5, 1);
    for (let board = 0; board < 5; board++) plank(((board + 0.5) / 5 - 0.5) * deep, of(["#c08a52", "#b57f49", "#cb9760"], board * 2));
    for (const side of [-1, 1]) { mould.box(skin("painted", "#b5533c"), 0, side * (deep / 2 - 2.2), high - 9, wide, 4.4, 9, 1.4); mould.box(skin("painted", "#b5533c"), side * (wide / 2 - 2.2), 0, high - 9, 4.4, deep, 9, 1.4); }
    for (let gem = 0; gem < 9; gem++) mould.within(placed(moved((gem - 4) * (wide / 9.6), deep / 2 + 0.1, high - 4.6), spun(Math.PI / 4, 1)), () => mould.box(skin("painted", gem % 2 ? "#f0dcb4" : "#e2a544"), 0, 0, -2.2, 4.4, 1, 4.4, 0.4));
    for (let straw = 0; straw < 90; straw++) { const [x, y, way] = [(((straw * 0.618) % 1) - 0.5) * (wide - 16), (((straw * 0.755) % 1) - 0.5) * (deep - 14), straw * 1.9]; mould.tube(skin("clay", of(straws, straw)), [[x, y, high - 3], [x + Math.cos(way) * 9, y + Math.sin(way) * 9, high - 1.6]], 0.7, 4); }
});
export const potWagon = (toys: Diorama, { x, y, width, height }: Rectangle): void => {
    const [deep, columns] = [height - 19.5, 6];
    toys.put(wagon(Math.round(width), Math.round(deep / 0.8)), x + width / 2, y + height - deep / 2, { z: 0 });
    for (let pot = 0; pot < columns * 3; pot++) {
        const [column, row] = [pot % columns, Math.floor(pot / columns)];
        const across = (column - 2.5 + (row % 2 ? 0.2 : -0.2)) * ((width - 26) / 6.7);
        toys.put(jug((pot * 2 + row) % 3, of(wagonTones, pot * 3 + row)), x + width / 2 + across, y + 26 + deep / 2 + ((row - 1) * ((height - 26) / 3.5) + 3) * 0.8, { size: 0.86 + 0.2 * luck(9, pot), z: 19, turn: across });
    }
};

const ashlars = ["#d9ae8a", "#c99876", "#e4c29c", "#bd8a6b", "#d2a27e"] as const;
const ashlar = (variant: number): Mould => model(`cappadocia ashlar${variant % 5}`, (mould) => mould.box(skin("stone", "#ffffff", 1), 0, 0, 0, 26 + (variant % 5) * 1.6, 18, 11 + (variant % 3) * 0.9, 3.4 + (variant % 2)));
const wallHigh = 22;
export const tuffWall = (toys: Diorama, { x, y, width, height }: Rectangle, seed: number): void => {
    const [flat, up] = [width > height, wallHigh * 0.75];
    const [wide, deep] = [width, height - up];
    toys.loose.box(skin("stone", "#94664f"), x + wide / 2, y + up + deep / 2, -2, wide - 5, deep - 4, wallHigh - 1, 3);
    const lay = (atX: number, atY: number, z: number, long: number, thick: number, turn: number, at: number): void => {
        const kind = at % 5;
        toys.copy(ashlar(kind), placed(moved(atX, atY, z + 0.9 * luck(seed + 4, at)), spun(turn + 0.05 * (luck(seed + 2, at) - 0.5)), sized(long / (26 + kind * 1.6), thick / 18, 1)), of(ashlars, at * 7 + seed + (at >> 2)));
    };
    const course = (from: number, to: number, each: (at: number, long: number, place: number) => void, start: number): void => {
        const count = Math.max(1, Math.round((to - from) / 27));
        const parts = Array.from({ length: count }, (_, at) => 0.72 + 0.56 * ((at * 0.618 + start * 0.31 + seed * 0.17) % 1));
        const whole = parts.reduce((sum, part) => sum + part, 0);
        let gone = from;
        for (const [at, part] of parts.entries()) { const long = (part / whole) * (to - from); each(gone + long / 2, long, at + start * 17); gone += long; }
    };
    if (flat) {
        for (const row of [0, 1]) course(x, x + wide, (at, long, place) => lay(at, y + up + deep * (0.25 + row * 0.5), wallHigh - 11.5, long - 1.4, deep / 2 - 1, 0, place), row);
        course(x, x + wide, (at, long, place) => lay(at, y + up + deep - 5, 0, long - 1.6, 9.4, 0, place), 2);
    } else {
        for (const row of [0, 1]) course(y + up, y + height, (at, long, place) => lay(x + wide * (0.25 + row * 0.5), at, wallHigh - 11.5, long - 1.4, wide / 2 - 1, Math.PI / 2, place), row);
        for (const side of [0.25, 0.75]) lay(x + wide * side, y + height - 5, 0, wide / 2 - 1.4, 9.4, 0, seed + side * 4);
    }
};

export const vine = (variant: number): Mould => model(`cappadocia vine${variant % 3}`, (mould) => {
    const seed = variant % 3;
    mould.tube(skin("wood", "#6f4a36"), [[0, 0, -2], [2.4, 1, 5], [-1, 0, 11], [1.4, -1, 16]], (share) => 2.9 - 1.3 * share, 8);
    for (let leaf = 0; leaf < 24; leaf++) {
        const [turn, far] = [leaf * 2.39996 + seed, 4 + 13 * Math.sqrt((leaf + 0.5) / 24)];
        mould.within(placed(moved(Math.cos(turn) * far, Math.sin(turn) * far * 0.8, 19 - far * 0.5 + 3 * luck(seed, leaf)), spun(turn), spun(0.42, 1)), () => mould.lathe(skin("foliage", of(["#6f8f3e", "#87a54a", "#5f7f3a", "#a99a45"], leaf + seed)), 0, 0, 0, eased([[0, 1], [5.4, 0.3], [4.8, -0.3]], 0.3), 7));
    }
    for (const [x, y] of [[8, 6], [-9, 5], [1, 10]] as const) for (let grape = 0; grape < 8; grape++) mould.ball(skin("enamel", grape % 3 ? "#6d3a66" : "#87497a"), x + 2 * Math.cos(grape * 2.4) * (1 - grape * 0.09), y + 1.6 * Math.sin(grape * 2.4), 11 - grape * 1.1, 1.9);
});

const banks = [0, 2, 5, 9, 13, 18, 26, 40, 60, 90, 135, 215];
const bankAt = (x: number, y: number, far: number, isLow: boolean): number => (isLow ? 18 * (1 - Math.exp(-far / 20)) : 20 * smooth(-2, 17, far)) + 7 * smooth(38, 56, far + 16 * lumps(x / 60, y / 60, 8)) + Math.min(1, far / 30) * 5 * lumps(x / 44, y / 40, 2);
export const tuffRim = (toys: Diorama, [left, top, right, bottom]: Rect): void => {
    const sides: readonly (readonly [x: number, y: number, toX: number, toY: number])[] = [[left, top, right, top], [right, top, right, bottom], [right, bottom, left, bottom], [left, bottom, left, top]];
    const rim = sides.flatMap(([x, y, toX, toY], side) => {
        const count = side % 2 ? 72 : 140;
        const turn = (side - 1) * (Math.PI / 2);
        return Array.from({ length: count + 5 }, (_, at) => {
            const share = Math.min(1, at / count);
            const way = turn + (at > count ? ((at - count) / 5) * (Math.PI / 2) : 0);
            return [x + (toX - x) * share, y + (toY - y) * share, Math.cos(way), Math.sin(way)] as const;
        });
    });
    const foldAt = (x: number, y: number): number => lumps(x / 17, y / 17, 3) + 0.6 * lumps(x / 7, y / 7, 9);
    coated(toys.loose, "stone", rim.length, banks.length, (column, row) => {
        const [x, y, outX, outY] = rim[column];
        const far = Math.max(0, banks[row] + (row ? (row < 7 ? 15 : 18) * foldAt(x, y) * Math.min(1, banks[row] / 14) : 3.6 + 9 * foldAt(x, y)));
        const [atX, atY] = [x + outX * far, y + outY * far];
        return [atX, atY, row ? bankAt(atX, atY, far, outY > 0.5) : -1.5];
    }, ([x, y, z], _, row) => {
        const wave = 0.5 + 0.5 * Math.sin(banks[row] / 13 + 7 * lumps(x / 120, y / 120, 5));
        return blend(tuffAt(row < 6 ? 0.04 + (0.56 * Math.max(0, z)) / 20 : 0.3 + 0.34 * wave, row < 7 ? 1.1 * foldAt(x, y) : 0.7 * lumps(x / 22, y / 22, 7)), colourOf("#a9a565"), row > 6 ? 0.55 * smooth(0.04, 0.24, lumps(x / 58, y / 58, 12)) : 0);
    });
    toys.rises.push((x, y) => bankAt(x, y, Math.max(0, left - x, x - right, top - y, y - bottom), y > bottom));
};

export const tuffTrail = (toys: Diorama, [left, top, right, bottom]: Rect, line: readonly Flat[], random: Random, tones = ["#b58a5e", "#dcb987"]): void => {
    const [worn, pale] = tones.map(colourOf);
    toys.loose.wear(skin("sand", "#ffffff"));
    ribbon(toys, line, 13, (side, along) => (side % 12 ? 31 : 35) + 7 * lumps(along * 0.28, side > 6 ? 4 : 9, 2), (x, y, out) => {
        toys.loose.dye(blend(worn, pale, clamp(0.72 - 0.34 * Math.exp(-(((Math.abs(out) - 0.46) / 0.13) ** 2)) - 0.42 * smooth(0.72, 1, Math.abs(out)) + 1.1 * lumps(x / 30, y / 26, 5), 0, 1)));
        return 0.9 - 1.2 * smooth(0.9, 1, Math.abs(out));
    });
    for (const [at, [x, y]] of line.entries()) for (const side of at % 2 ? [] : [-1, 1]) {
        const [toX, toY] = line[Math.min(line.length - 1, at + 1)];
        const [fromX, fromY] = line[Math.max(0, at - 1)];
        const far = Math.hypot(toX - fromX, toY - fromY) || 1;
        const off = side * (33 + 5 * random());
        const spot: Flat = [x - ((toY - fromY) / far) * off + 6 * random(), y + ((toX - fromX) / far) * off + 6 * random()];
        if (spot[0] > left && spot[0] < right && spot[1] > top && spot[1] < bottom) toys.put(at % 12 ? tuft() : fieldstone(at + side), ...spot, { size: at % 12 ? 0.42 + 0.34 * random() : 0.26 + 0.2 * random(), turn: at * 2, z: 0, tint: at % 12 ? pick(random, ["#8fa24c", "#a3ab56"]) : "#d2a985" });
    }
    for (const [x, y] of [line[0], line.at(-1)!]) {
        const near = Math.min(x - left, right - x, y - top, bottom - y);
        const [outX, outY] = [near === x - left ? -1 : near === right - x ? 1 : 0, near === y - top ? -1 : near === bottom - y ? 1 : 0];
        for (let step = 0; step < 5; step++) {
            const far = 6 + step * 13.4;
            const [atX, atY, long] = [outX ? (outX < 0 ? left : right) + outX * far : x, outY ? (outY < 0 ? top : bottom) + outY * far : y, 70 - step * 3];
            toys.loose.box(skin("stone", step % 2 ? "#d6ad88" : "#dfb994"), atX, atY, bankAt(atX, atY, far, outY > 0) - 4, outX ? 13.8 : long, outX ? long : 13.8, 7 - (outY > 0 ? 3 : 0), 3);
        }
    }
};

export const villagers: readonly Look[] = [
    { arms: "carry", head: "flat", hat: "#5a4236", shirt: "#f0dfbb", apron: "#a8322f", beard: "moustache", hair: "#3b2a26" },
    { head: "scarf", hat: "#d9573f", wears: "dress", shirt: "#2f6f7c", arms: "lap" },
    { head: "cap", hat: "#2b5f6e", shirt: "#d9973a", trousers: "#4a4f58", arms: "wave" },
    { build: 0, head: "bob", hair: "#4a3229", shirt: "#c94f3c", arms: "cheer" },
    { head: "flat", hat: "#6d5a4c", shirt: "#7d8f6a", beard: "full", hair: "#d8cfc2", arms: "lap" },
    { head: "long", hair: "#77492d", wears: "dress", shirt: "#e2a544", arms: "clap" },
    { head: "straw", hat: "#e6c67a", shirt: "#6f93a8", trousers: "#8a6a4a", arms: "reach" },
    { build: 0, head: "pigtails", hair: "#a55f3d", wears: "dress", shirt: "#7d5a8a", arms: "clap" },
];
export const picnic = (toys: Diorama, x: number, y: number, turn: number, seed: number, size: number, guests: readonly Look[]): void => {
    toys.put(kilim(seed), x, y, { size: 1.2 * size, turn });
    const at = (along: number, aside: number): Flat => [x + (Math.cos(turn) * along - Math.sin(turn) * aside) * size, y + (Math.sin(turn) * along + Math.cos(turn) * aside) * size * 0.8];
    toys.put(teaTray(), ...at(4, 0), { size: 0.9 * size, z: toys.heightAt(...at(4, 0)) + 1.6 });
    for (const [place, [along, aside, way]] of ([[-31, -7, -1.2], [32, -10, 1.3], [2, -24, 0.1]] as const).entries()) if (guests[place]) toys.put(person({ ...guests[place], legs: "floor", arms: way < 0 ? "reach" : "lap" }), ...at(along, aside), { size: 1.26 * size, turn: way + turn });
};
export const hangRug = (toys: Diorama, x: number, from: number, to: number, wide: number): void => {
    const [blue, gold, wine, cream] = ["#24566b", "#e7b54b", "#6d2633", "#f0dcb4"].map(colourOf);
    const spotOf = (across: number, along: number, over: number): Vec => {
        const [atX, spot] = [x + (across - 0.5) * wide, from + (to - from) * along];
        let atY = to + 6;
        while (atY > from - 40 && atY - 0.75 * toys.heightAt(atX, atY) > spot) atY--;
        return [atX, atY, toys.heightAt(atX, atY) + over];
    };
    coated(toys.loose, "felt", 89, 15, (column, row) => spotOf(column / 88, row / 14, 2 + 0.5 * Math.sin(column * 0.31)), (_, column, row) => {
        const side = Math.min(column, 88 - column);
        if (row < 1 || row > 13 || side < 2) return blue;
        if (row < 2 || row > 12) return blend(wine, column % 4 < 2 ? gold : wine, 0.6);
        return side < 4 ? cream : side < 7 ? blend(gold, wine, (row % 4) / 5) : wine;
    }, false);
    for (const side of [0, 1]) for (let strand = 0; strand < 13; strand++) { const [atX, atY, z] = spotOf(side, 0.04 + strand * 0.077, 1.6); toys.loose.tube(skin("cloth", "#f0dfba"), [[atX, atY, z], [atX + (side ? 5.4 : -5.4), atY + luck(strand, side), z - 0.6]], 0.7, 4); }
    const [start, end] = [spotOf(0, 0, 4), spotOf(1, 0, 4)];
    toys.loose.tube(skin("wood", "#7b4f30"), [[start[0] - 11, start[1], start[2]], [end[0] + 11, end[1], end[2]]], 2.3, 8);
    for (const [atX, atY, z] of [[start[0] - 12, start[1], start[2]], [end[0] + 12, end[1], end[2]]]) toys.loose.ball(skin("wood", "#a9713f"), atX, atY, z, 3.4);
};
export const teaStand = (toys: Diorama, x: number, y: number): void => {
    toys.loose.box(skin("wood", "#8d5f3c"), x, y, toys.heightAt(x, y), 40, 24, 16, 2);
    toys.loose.box(skin("felt", "#a8322f"), x, y, toys.heightAt(x, y) + 15, 43, 27, 2, 1);
    toys.put(samovar(), x - 8, y, { size: 1.05, z: toys.heightAt(x, y) + 17 });
    toys.put(teaTray(), x + 12, y + 2, { size: 0.56, z: toys.heightAt(x, y) + 17 });
};

export const stonePond = (toys: Diorama, x: number, y: number, radius: number, seed: number, deep: readonly string[]): void => {
    layWater(toys, () => 1, { x, y, wide: radius - 12, high: radius - 12 }, deep, 1.6, "water", 1);
    const water = colourOf(deep[1]);
    mirrored(toys, feastBalloon(seed), placed(moved(x - radius * 0.16, y - radius * 0.62, 0), sized(radius / 112, radius / 140, radius / 140)), (atX, atY, z) => [atX, atY + 0.75 * z, 2 - z * 0.001], (_, __, tone) => blend(tone, water, 0.72), ["#d2453d", "#f0b33f"], "water");
    for (const [ring, reach] of [radius - 9.4, radius - 15].entries()) {
        const count = Math.round((reach * whole) / (ring ? 27 : 20));
        for (let at = 0; at < count; at++) {
            const turn = ((at + ring * 0.5 + 0.3 * luck(seed, at)) / count) * whole;
            toys.put(ring ? flagstone(at + seed) : fieldstone(at + seed), x + Math.cos(turn) * reach, y + Math.sin(turn) * reach + (ring ? 0 : 3), { size: ring ? 0.62 : 0.8 + 0.14 * luck(seed + 2, at), turn: turn + 1.57, z: ring ? 1 : 0, tint: of(["#dcb28e", "#c99876", "#e6c6a0", "#bd8a6b"], at * 3 + seed) });
        }
    }
    for (let at = 0; at < 4 + radius / 24; at++) {
        const [turn, far] = [at * 0.5 + seed + (at % 2) * 2.6, radius - 27 - radius * 0.15 * luck(seed + 5, at)];
        toys.put(lily(at), x + Math.cos(turn) * far, y + Math.sin(turn) * far, { size: 0.86 + 0.3 * luck(seed, at + 9), turn: at, z: 2, tint: of(["#7fa650", "#93b85c", "#6d9a52"], at), other: at % 2 ? "#f3b7c4" : "#f5dfae" });
    }
    if (radius > 90) for (let at = 0; at < 3; at++) toys.put(reed(at), x + radius * (0.5 + 0.12 * at), y - radius * (0.52 - 0.14 * at), { size: 0.62, turn: at, z: 1 });
};

const tones = [["#d2453d", "#f0b33f"], ["#2f7f9c", "#f0c14e"], ["#e08a33", "#7d3f6a"], ["#4f78b4", "#e9a23b"], ["#c8463f", "#efb544"], ["#4c8a6a", "#e8a53c"], ["#8a4a86", "#ef9f5a"]] as const;
export const standBalloon = (toys: Diorama, which: number, x: number, y: number, size: number, lit: number): void => {
    const [tint, other] = of(tones, which);
    toys.put(feastBalloon(which, lit), x, y, { size, tint, other, z: 0, turn: which * 0.7 });
    if (lit) toys.light([x + 30 * size, y + 40 * size, 34 * size], 190 * size, "#ff9d4a", 0.55);
};
export const layBalloon = (toys: Diorama, which: number, fill: number, x: number, y: number, size: number, turn: number, lit = 0): void => {
    const [tint, other] = of(tones, which);
    toys.put(laidBalloon(which, fill, lit), x, y, { size, turn, tint, other });
};

export const drawBalloonShadow = (context: Paint, x: number, y: number, strength: number): void => {
    context.save();
    context.translate(x, y);
    context.rotate(0.56);
    context.fillStyle = `rgba(30, 26, 44, ${strength})`;
    for (const grown of [6, 2, -2, -6]) {
        const reach = 122 + grown;
        context.beginPath();
        context.arc(0, 0, reach, -2.3, 2.3);
        context.quadraticCurveTo(-reach * 1.04, reach * 0.42, -reach * 1.38, reach * 0.15);
        for (const side of [0.15, 0.09, -0.09, -0.15]) context.lineTo(-reach * (Math.abs(side) > 0.1 ? 1.38 : 1.8), reach * side);
        context.quadraticCurveTo(-reach * 1.04, -reach * 0.42, reach * Math.cos(2.3), -reach * Math.sin(2.3));
        context.roundRect(-250 - grown, -25 - grown, 44 + grown * 2, 50 + grown * 2, 9);
        context.fill();
    }
    context.restore();
};
export const drawBurn = (context: Paint, x: number, y: number, way: number, now: number, size: number): void => {
    context.save();
    context.translate(x, y);
    context.rotate(way - Math.PI / 2);
    drawWarmth(context, 0, 12 * size, 30 * size, 0.5);
    drawJets(context, 0, 0, [[0, 4.4 * size, 1]], 34 * size * (1 + 0.1 * Math.sin(now / 31) + 0.06 * Math.sin(now / 17)), Infinity, 0.9 * Math.min(1, size));
    context.restore();
};
export const drawWarmth = (context: Paint, x: number, y: number, reach: number, power: number): void => {
    const glow = context.createRadialGradient(x, y, 0, x, y, reach);
    glow.addColorStop(0, `rgba(255, 150, 64, ${power})`);
    glow.addColorStop(0.5, `rgba(255, 130, 60, ${power * 0.42})`);
    glow.addColorStop(1, "rgba(255, 120, 60, 0)");
    context.save();
    context.globalCompositeOperation = "lighter";
    context.fillStyle = glow;
    context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    context.restore();
};

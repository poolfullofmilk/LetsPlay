import { clamp, mix } from "../Geometry.ts";
import { between, pick, seeded } from "../Random.ts";
import { bone, both, clay, egg, limb, sculpt } from "./Clay.ts";
import type { Place } from "./Front.ts";
import { toned } from "./Front.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, spun } from "./Mould.ts";
import { ringOf } from "./Outdoors.ts";
import { archway, every, facade, luck, skin } from "./Props.ts";

export const warm = (glow: number, colour: string): Skin => ({ kind: "glow", colour, glow });
export const [redLead, redDark] = [clay("#b5543a"), clay("#8d4132")];
export const [iron, steel, oak] = [skin("metal", "#565b69"), skin("metal", "#a3acbd"), skin("wood", "#a8734a")];

const tankOn = (mould: Mould, size: number, tone: string): void => {
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mould.tube(iron, [[x * 19 * size, y * 14 * size, -2], [x * 16 * size, y * 12 * size, 34 * size]], 1.7 * size, 6);
    for (const way of [-1, 1]) mould.tube(iron, [[way * 19 * size, 14 * size, 3 * size], [-way * 16 * size, 13 * size, 31 * size]], 1 * size, 5);
    mould.lathe({ kind: "wood", colour: tone, along: 2 }, 0, 0, 33 * size, eased([[0, 0], [23, 0], [23, 3], [21, 3.4], [20, 40], [0, 40]].map(([out, up]): Flat => [out * size, up * size]), [0, 1, 0.6, 0.4, 0.6, 0]), 26);
    for (const up of [43, 53, 64]) mould.tube(iron, ringOf(21.4 * size, up * size, 26), 0.7 * size, 5);
    mould.lathe(clay(toned(tone, "#3b3550", 0.5)), 0, 0, 72 * size, eased([[0, 0], [24 * size, 0], [2 * size, 17 * size], [0, 18 * size]], [0, 1.4 * size, 1.6 * size, 0]), 26);
    mould.ball(iron, 0, 0, 91 * size, 1.8 * size);
};
export interface DecoTower {
    px: number;
    foot: number;
    away: number;
    tone: string;
    seed: number;
    tiers: readonly Flat[];
    lit?: number;
    lamps?: number;
    roof?: "tank" | "point" | "mast";
}
const flank = 0.7;
export const quad = (mould: Mould, x: number, y: number, z: number, wide: number, high: number): void => {
    const at = mould.corners;
    for (const [outX, outY] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mould.corner(x + (outX * wide) / 2, y + (outY * high) / 2, z, 0, 0, 1);
    mould.face(at, at + 1, at + 2);
    mould.face(at, at + 2, at + 3);
};
const rib = (mould: Mould, skin: Skin, x: number, top: number, high: number, z: number, wide: number): void => {
    mould.wear(skin);
    mould.weave(4, 2, (side, end) => mould.corner(x + (side < 2 ? -wide : wide) / 2, top + end * high, z - (side % 3 ? 0 : 2.4), [-1, -0.5, 0.5, 1][side], 0, side % 3 ? 0.85 : 0.1));
};
export const raised = (mould: Mould, x: number, y: number, z: number, shape: () => void): void => mould.within(placed(moved(x, y, z), spun(Math.PI / 2, 0)), shape);
const columnsOf = (wide: number): number => Math.max(2, Math.round(wide / 10));
export const decoWindows = ({ foot, px, seed, tiers, lit = 0.4 }: DecoTower): (readonly [x: number, y: number, z: number, isLit: boolean, luck: number])[] =>
    tiers.flatMap(([top, wide], tier) => {
        const end = tiers[tier + 1]?.[0] ?? Math.min(foot, 940);
        const columns = columnsOf(wide);
        return every(Math.max(0, Math.floor((end - top - 8) / 9)), (row) => every(columns, (column) => {
            const chance = luck(seed + tier * 7 + column * 3, row + seed);
            return [px + ((column + 0.5) / columns - 0.5) * (wide - 2.4), top + 13 + row * 9, (wide * flank) / 2 + 0.7, chance < lit, chance] as const;
        })).flat();
    });
export const decoTower = (place: Place, tower: DecoTower): void => place.flat(() => {
    const { loose } = place.toys;
    const { px, foot, tone, tiers, seed, roof, lamps = 0.62 } = tower;
    const away = (tower.away - 1250) * 2;
    const [wall, pier, trim] = [toned(tone, "#1b1f40", 0.34), tone, toned(tone, "#ffd9b0", 0.16)].map((colour) => clay(place.tone(colour, away)));
    tiers.forEach(([top, wide], tier) => {
        const end = tiers[tier + 1]?.[0] ?? foot;
        const [deep, columns, middle] = [wide * flank, columnsOf(wide), (top + end) / 2];
        loose.box(wall, px, middle + 4, -deep / 2, wide, end - top + 8, deep, 0.8);
        for (let at = 0; at <= columns; at++) rib(loose, at % columns ? pier : trim, px + (at / columns - 0.5) * (wide - 2.4), top - (at % 2 ? 2 : 4), end - top + 4, deep / 2 + 1.6, at % columns ? 2.4 : 4);
        loose.box(trim, px, top + 5, deep / 2 - 0.6, wide, 3, 2, 0.7);
    });
    const [top, wide] = tiers[0];
    if (roof === "point") raised(loose, px, top + 1, 0, () => loose.within(spun(Math.PI / 4), () => loose.lathe(clay(place.tone("#5f8d86", away)), 0, 0, 0, eased([[0, 0], [wide * 0.66, 0], [wide * 0.2, wide * 0.56], [wide * 0.14, wide * 0.74], [0, wide]], [0, 1, 1, 1, 0]), 4)));
    if (roof === "mast") loose.box(pier, px, top - 16, -1, 1.8, 40, 1.8, 0.6);
    if (roof === "tank") raised(loose, px + (luck(seed, 3) - 0.5) * wide * 0.4, top + 1, 0, () => tankOn(loose, 0.34, place.tone("#8a5f4a", away)));
    for (const [x, y, z, isLit, chance] of decoWindows(tower)) if (isLit) {
        loose.wear(warm(0.22, place.tone(toned(tone, chance < 0.3 ? "#ffd488" : "#ffae5c", lamps), away * 0.8)));
        quad(loose, x, y, z, 3.6, 5.2);
    }
}, tower.away);
const walls = ["#515988", "#5d557c", "#48587f", "#675975", "#4e4f7a"];
export const decoRow = (seed: number, from: number, to: number, [least, most]: Flat, [high, low]: Flat, away: number, foot: number, clear: readonly number[] = []): DecoTower[] => {
    const random = seeded(seed);
    const towers: DecoTower[] = [];
    for (let x = from; x < to; ) {
        const [wide, own] = [between(random, least, most), between(random, high, low)];
        const top = clear.some((px) => Math.abs(px - x - wide / 2) < wide / 2 + 62) ? Math.max(own, 742) : own;
        const [stepped, tall] = [Math.floor(random() * 3), Math.min(300, foot - top)];
        towers.push({ px: x + wide / 2, foot, away: away + between(random, -90, 90), tone: pick(random, walls), seed: seed + towers.length * 5, roof: pick(random, stepped ? ["tank", undefined, "tank"] : ["point", "mast", "point"]), tiers: ([[top, wide * 0.46], [top + tall * 0.09, wide * 0.7], [top + tall * 0.24, wide]] as const).slice(stepped).map(([row, span], tier): Flat => [tier ? row : top, span]) });
        x += wide + between(random, -3, 16);
    }
    return towers;
};
const [towerTop, road] = [546, 650];
const cableAt = (x: number, [left, right]: Flat): number => {
    const reach = 150;
    const hang = road - 7;
    if (x < left) return hang - (hang - towerTop) * clamp(1 - (left - x) / reach, 0, 1) ** 1.6;
    if (x > right) return hang - (hang - towerTop) * clamp(1 - (x - right) / reach, 0, 1) ** 1.6;
    return hang - (hang - towerTop) * ((2 * (x - left)) / (right - left) - 1) ** 2;
};
export const stoneBridge = (place: Place, span: Flat): void => place.flat(() => {
    const { loose } = place.toys;
    const [left, right] = span;
    const [stone, light, line] = [clay("#96788c"), clay("#b48d90"), clay("#574f78")];
    const point = (x: number): Flat[] => [[x - 5, 700], [x - 5, 588], [x - 3.4, 578], [x, 570], [x + 3.4, 578], [x + 5, 588], [x + 5, 700]];
    const hole = (x: number): Flat[] => point(x).map(([px, row]): Flat => [px, row > 690 ? road - 4 : row]);
    for (const x of span) {
        loose.slab(stone, [[[x - 19, 722], [x + 19, 722], [x + 16, towerTop], [x - 16, towerTop]], hole(x - 7.4), hole(x + 7.4)], -9, 18, 1.4);
        for (const side of [-15.6, 0, 15.6]) loose.box(light, x + side * 1.02, 634, 8, 3.6, 176, 3, 1);
        loose.box(light, x, towerTop - 1, -11, 38, 6, 23, 1.4);
        loose.box(light, x, towerTop - 6, -9, 32, 5, 19, 1.2);
        loose.box(stone, x, 716, -13, 48, 16, 27, 2);
    }
    const [from, to] = [left - 150, right + 150];
    const [middle, long] = [(from + to) / 2 + 34, to - from + 160];
    const count = Math.round((to - from) / 12);
    const at = (step: number) => from + ((to - from) * step) / count;
    for (const z of [-7, 7]) loose.tube(line, every(count + 1, (step): Vec => [at(step), cableAt(at(step), span), z]), 1.5, 6);
    loose.box(light, middle, road + 1, -10, long, 5, 20, 1);
    loose.box(line, middle, road + 6, -8, long, 5, 16, 1);
    for (let step = 1; step < count; step++) loose.box(line, at(step), (cableAt(at(step), span) + road) / 2, 6.4, 0.9, road - cableAt(at(step), span), 0.9, 0.2);
    for (let step = 0; step <= count; step++) loose.ball(warm(0.3, "#ffdc93"), at(step), cableAt(at(step), span) - 1.6, 9, 2.1);
    for (let step = 0; step < 16; step++) {
        loose.wear(warm(0.28, step % 3 ? "#ffe6b0" : "#ff8d6a"));
        quad(loose, mix(from, to, luck(5, step)), road - 3, 10.4, 2.6, 1.9);
    }
}, 3300);

export const crownTop = (place: Place, { px, away, tiers: [[from]] }: DecoTower): void => place.flat(() => {
    const { loose } = place.toys;
    const plate = skin("enamel", place.tone("#c9c9de", away * 0.4));
    for (let ring = 0; ring < 5; ring++) {
        const [wide, row] = [80 - ring * 13.5, from + 6 - ring * 21];
        const high = wide / 2 + 14;
        loose.slab(plate, [archway(wide, high).map(([x, y]): Flat => [px + x, row + y])], -20 - ring * 5, 40, 1.6);
        loose.wear(warm(0.26, "#ffd68a"));
        const [rays, reach] = [7 - ring, wide / 2 - 6.5];
        for (let ray = 0; ray < rays; ray++) {
            const turn = Math.PI * (0.13 + (0.74 * ray) / Math.max(1, rays - 1)) + (ring === 4 ? 0.2 : 0);
            const [x, y, half] = [px - Math.cos(turn) * reach, row - high + wide / 2 - Math.sin(turn) * reach, 3.4 - ring * 0.3];
            const corner = loose.corners;
            for (const [out, aside] of [[4.6, 0], [-3.4, half], [-3.4, -half]]) loose.corner(x - Math.cos(turn) * out + Math.sin(turn) * aside, y - Math.sin(turn) * out - Math.cos(turn) * aside, 20.6 - ring * 5, 0, 0, 1);
            loose.face(corner, corner + 1, corner + 2);
        }
    }
    raised(loose, px, from - 101, 0, () => loose.lathe(plate, 0, 0, 0, eased([[0, 0], [7, 0], [3, 18], [0.9, 48], [0, 50]], [0, 1, 6, 0.4, 0]), 12));
    for (const side of [-1, 1]) for (const row of [from + 8, from + 200]) loose.box(plate, px + side * (row > 500 ? 55 : 45), row, 16, 16, 7, 14, 3);
}, away);
export const spireTop = (place: Place, { px, away, tiers: [[from]] }: DecoTower, tip: number): void => place.flat(() => {
    const { loose } = place.toys;
    const plate = clay(place.tone("#a6a4c4", away * 0.6));
    raised(loose, px, from + 2, 0, () => {
        loose.lathe(plate, 0, 0, 0, eased([[0, 0], [16, 0], [15, 6], [11, 8], [10, 52], [12.6, 54], [12.6, 58], [8, 60], [6, 72], [0, 76]], [0, 1, 1, 3, 1, 1, 1, 3, 4, 0]), 18);
        loose.tube(plate, [[0, 0, 70], [0, 0, from - tip]], (share) => 2 - share * 1.2, 6);
        for (let fin = 0; fin < 8; fin++) loose.within(spun(fin * 0.785 + 0.39), () => loose.box(plate, 11, 0, 4, 3, 2.4, 46, 0.8));
    });
    for (let row = 0; row < 5; row++) for (const x of [-4.6, 4.6]) {
        loose.wear(warm(0.26, "#ffd894"));
        quad(loose, px + x, from - 14 - row * 8, 11.4, 3.4, 5);
    }
}, away);
export type Roof = readonly [px: number, row: number, wide: number, away: number, tone: string];
const roofDeep = 150;
export const flatRoof = (place: Place, [px, row, wide, away, tone]: Roof, seed: number): void => place.flat(() => {
    const { loose } = place.toys;
    const [wall, cap, gravel] = [clay(place.tone(tone, away)), clay(place.tone(toned(tone, "#ffcfa0", 0.22), away)), clay(place.tone(toned(tone, "#2b2c4c", 0.36), away))];
    loose.box(gravel, px, row + 120, -roofDeep, wide, 236, roofDeep - 1, 1);
    loose.box(wall, px, row + 116, -6, wide, 240, 6, 1);
    for (const [x, z, long, deep] of [[0, -6, wide + 6, 9], [0, -roofDeep, wide + 6, 7]] as const) loose.box(cap, px + x, row - 6, z, long, 7, deep, 1.6);
    for (const side of [-1, 1]) loose.box(cap, px + (side * wide) / 2, row - 5, -roofDeep, 7, 6, roofDeep, 1.6);
    const count = Math.floor(wide / 25);
    for (let floor = 0; floor < 3; floor++) for (let pane = 0; pane < count; pane++) {
        const [x, y] = [px + (pane - (count - 1) / 2) * 25, row + 21 + floor * 30];
        const isLit = luck(seed * 9 + floor, pane + seed) < 0.44;
        loose.box(cap, x, y + 9.4, 0, 14, 2.6, 2.6, 0.7);
        loose.wear(isLit ? warm(0.24, luck(seed, pane + floor) < 0.5 ? "#ffca74" : "#f7b566") : skin("glass", "#3c4778"));
        quad(loose, x, y, 0.5, 11, 16);
        loose.wear(cap);
        quad(loose, x, y, 0.9, 1, 16);
        quad(loose, x, y - 1, 0.9, 11, 1);
    }
}, away);
export const [craneYellow, craneDark] = [clay("#e2a02f"), clay("#b87a26")];
export const jibCrane = (place: Place, x: number, foot: number, [top, end]: Flat, [from, to]: Flat): void => place.flat(() => {
    const { loose } = place.toys;
    const bar = (one: Vec, other: Vec, thick = 1.5) => loose.tube(craneDark, [one, other], thick, 5);
    const way = to - x > x - from ? -1 : 1;
    const outer = way > 0 ? to : from;
    for (const z of [-10, 8]) {
        for (const side of [-10, 10]) loose.box(craneYellow, x + side, (end + foot) / 2, z, 4, foot - end + 6, 4, 1.2);
        for (let y = end, step = 0; y < foot - 20; y += 26, step++) bar([x + (step % 2 ? 10 : -10), y, z + 2], [x + (step % 2 ? -10 : 10), y + 26, z + 2]);
        for (const y of [top + 2, end - 2]) loose.box(craneYellow, (from + to) / 2, y, z, to - from, 4, 4, 1.2);
        for (let along = from, step = 0; along < to - 8; along += 12, step++) bar([along, step % 2 ? top + 2 : end - 2, z + 2], [Math.min(to, along + 12), step % 2 ? end - 2 : top + 2, z + 2], 1.2);
    }
    for (let y = end + 26; y < foot; y += 26) bar([x - 10, y, 10], [x + 10, y, 10], 1.2);
    loose.box(iron, x, foot - 2, -17, 48, 12, 36, 2);
    if (Math.abs(outer - x) > 80) for (const [aside, tone] of [[18, "#8f90a4"], [42, "#7b7d95"]] as const) loose.box(clay(tone), outer - way * aside, (top + end) / 2 + 22, -14, 22, 58, 28, 2);
    loose.box(craneYellow, x, end + 26, -15, 40, 46, 32, 4);
    loose.box(clay("#3f4668"), x, end + 1, -17, 46, 6, 36, 2);
    loose.box(warm(0.25, "#ffd384"), x, end + 23, 15.6, 30, 22, 2, 1);
    loose.box(craneYellow, x, end + 23, 16.6, 2.4, 24, 2, 0.6);
    loose.ball(clay("#5a4660"), x + way * 7, end + 25, 17, 4.2, 4.6, 2);
    loose.box(clay("#5a4660"), x + way * 7, end + 32, 16.4, 12, 7, 2.4, 2);
});
export const roofTank = (variant: number): Mould => model(`sky tank${variant}`, (mould) => tankOn(mould, 1, ["#9a6a4c", "#7f5f58", "#a87a52"][variant % 3]));
export const roofVent = (variant: number): Mould =>
    model(`sky vent${variant}`, (mould) => {
        const zinc = skin("metal", "#8f97ad");
        if (variant === 0) for (const [x, high] of [[-6, 26], [6, 19]]) {
            mould.lathe(clay("#a4644c"), x, 0, -2, eased([[0, 0], [5, 0], [4.4, high], [5.6, high + 1], [5.6, high + 4], [0, high + 4]], [0, 0.6, 0.6, 0.6, 1, 0]), 16);
            mould.ball(clay("#33304a"), x, 0, high + 1.6, 3.6, 3.6, 1.4);
        } else if (variant === 1) {
            mould.tube(zinc, [[0, 0, -2], [0, 0, 18], [2, 3, 23], [6, 8, 25]], (share) => 4.6 + share * 3, 14);
            mould.box(zinc, -14, -2, -2, 13, 11, 12, 1.4);
        } else if (variant === 2) {
            mould.lathe(zinc, 0, 0, -2, eased([[0, 0], [5, 0], [5, 14], [9, 16], [9, 22], [3, 28], [0, 28]], [0, 0.6, 1, 1, 1, 2, 0]), 18);
            for (let fin = 0; fin < 9; fin++) mould.within(spun(fin * 0.698), () => mould.box(iron, 9, 0, 14, 1, 2, 5.4, 0.4));
        } else for (const [x, high] of [[-12, 20], [0, 30], [12, 16]]) mould.box(clay(x ? "#9a5f4c" : "#ab6b50"), x, 0, -2, 10, 9, high, 1.2);
    });
export const roofHut = (): Mould =>
    model("sky hut", (mould) => {
        mould.box(clay("#7a5d6c"), 0, 0, -2, 44, 30, 40, 1.4);
        mould.within(placed(moved(0, 0, 38), spun(-0.12, 0)), () => mould.box(clay("#4b4666"), 0, 0, 0, 50, 36, 4, 1.4));
        mould.box(warm(0.26, "#ffc36a"), -7, 14.6, -1, 14, 1.4, 27, 0.4);
        mould.within(placed(moved(-14.6, 15.6, -1), spun(0.9)), () => mould.box(clay("#4f6f7a"), 6.6, 0, 0, 13, 1.6, 27, 0.6));
        mould.box(iron, -7, 17, 30, 8, 6, 3, 1);
        for (let rung = 0; rung < 5; rung++) mould.box(iron, 13, 15.8, 4 + rung * 7, 9, 1.4, 1.2, 0.4);
    });
export const pigeonLoft = (): Mould =>
    model("sky pigeon loft", (mould) => {
        for (const x of [-22, 22]) for (const y of [-10, 10]) mould.box(oak, x, y, -2, 3, 3, 12, 0.6);
        mould.box(clay("#b98f62"), 0, 0, 9, 52, 26, 24, 1.2);
        mould.within(placed(moved(0, 2, 33), spun(-0.2, 0)), () => mould.box(clay("#8b4a42"), 0, 0, 0, 60, 36, 3, 1.2));
        for (let place = 0; place < 4; place++) facade(mould, -18 + place * 12, 13.2, 15, () => mould.slab(clay("#2e2944"), [archway(7.4, 11)], 0, 0.6, 0.2));
        mould.box(oak, 0, 17, 12, 54, 8, 1.8, 0.6);
        for (const [x, kind] of [[-13, 0], [9, 2], [19, 1]]) mould.within(placed(moved(x, 17, 13.6), spun(kind + 0.6)), () => {
            mould.ball(clay(["#aab0c4", "#e2d8cc", "#7f88a6"][kind]), 0, 0, 3.4, 4.6, 2.8, 2.9);
            mould.ball(clay("#6f7898"), 4, 0, 6.6, 2, 1.8, 1.9);
        });
    });
export const skylight = (): Mould =>
    model("sky skylight", (mould) => {
        mould.box(clay("#6a5f7a"), 0, 0, -2, 84, 40, 9, 1.4);
        for (const way of [-1, 1]) for (let place = 0; place < 6; place++) mould.within(placed(moved(-34 + place * 13.6, 0, 22), spun(way * -0.62, 0)), () => mould.box(warm(0.26, place % 3 === 1 ? "#ffdf9c" : "#ffcb7a"), 0, way * 11, -0.8, 11.6, 21, 1.4, 0.5));
        mould.tube(iron, [[-41, 0, 22.4], [41, 0, 22.4]], 1.4, 6);
        for (let bar = 0; bar <= 6; bar++) for (const way of [-1, 1]) mould.tube(iron, [[-40.8 + bar * 13.6, 0, 22.4], [-40.8 + bar * 13.6, way * 19, 7.4]], 0.9, 5);
    });

export const columnStub = (variant: number): Mould =>
    model(`sky stub${variant}`, (mould) => {
        const high = [62, 40, 84][variant];
        for (const y of [-7, 7]) mould.box(redLead, 0, y, -2, 17, 3, high, 0.8);
        mould.box(redDark, 0, 0, -2, 3.4, 13, high - 3, 0.8);
        for (const side of [-5, 5]) for (let up = 0; up < 3; up++) mould.ball(redDark, side, 8.6, high - 7 - up * 7, 1.5);
        mould.box(redDark, 0, 0, -2, 25, 23, 5, 1);
        if (variant) mould.box(redLead, variant === 1 ? 14 : -14, 4, high - 22, 24, 4, 14, 1);
    });
export const rivetForge = (): Mould =>
    model("sky forge", (mould) => {
        for (const [x, y] of [[-12, -8], [12, -8], [-12, 8], [12, 8]]) mould.tube(iron, [[x, y, -1], [x * 0.8, y * 0.8, 18]], 1.5, 6);
        mould.lathe(iron, 0, 0, 16, eased([[0, 0], [12, 0], [18, 6], [16, 7], [12, 4], [0, 4]], [0, 1, 1, 0.6, 1, 0]), 26);
        const random = seeded(4);
        for (let coal = 0; coal < 22; coal++) mould.blob(coal % 3 ? { kind: "glow", colour: coal % 2 ? "#f2702a" : "#ff9a3d", glow: 0.26 } : clay("#3a2c3a"), between(random, -11, 11), between(random, -9, 9), 21.6, 3.4, 3, 2.6, 0.3, coal, 1.4, 9);
        for (const [x, y, turn] of [[-4, 6, 0.5], [6, 7, -0.4]]) mould.within(placed(moved(x, y, 24), spun(turn), spun(0.24, 0)), () => mould.box(steel, 0, 12, 0, 2, 26, 2, 0.8));
        mould.box(oak, -24, 0, 6, 16, 16, 5, 1.4);
        mould.box(skin("cloth", "#8a4d3c"), -24, 0, 10, 13, 14, 7, 3);
        mould.box(oak, -24, 0, 16, 16, 16, 3, 1.2);
        mould.tube(iron, [[-17, 0, 12], [-9, 0, 15]], 1.8, 7);
    });
export const rivetKeg = (variant: number): Mould =>
    model(`sky keg${variant}`, (mould) => {
        const shape = () => {
            mould.lathe({ kind: "wood", colour: ["#b07a4e", "#9c6b48"][variant % 2], along: 2 }, 0, 0, -1, eased([[0, 0], [9, 0], [11, 12], [9, 24], [7.6, 24], [7.6, 21], [0, 21]], [0, 1, 6, 0.6, 0.4, 0.4, 0]), 22);
            for (const up of [3, 9, 17, 21]) mould.tube(iron, ringOf(up % 6 === 3 ? 10.6 - (up === 9 ? 0 : 0.8) : 10.2, up, 22), 0.7, 5);
            for (let rivet = 0; rivet < 12; rivet++) mould.ball(steel, Math.cos(rivet * 2.4) * rivet * 0.56, Math.sin(rivet * 2.4) * rivet * 0.56, 21.4, 1.7);
        };
        if (variant < 2) return shape();
        mould.within(placed(moved(0, 0, 10), spun(0.5), spun(Math.PI / 2, 0), moved(0, 0, -10)), shape);
        for (let rivet = 0; rivet < 9; rivet++) mould.ball(steel, 6 - luck(3, rivet) * 16, 15 + luck(4, rivet) * 12, 0.6, 1.7);
    });
export const steelBeams = (): Mould =>
    model("sky beams", (mould) => {
        for (const [x, y, z, turn] of [[0, -9, 0, 0.02], [4, 3, 0, -0.03], [-3, -3, 13, 0.06]]) mould.within(placed(moved(x, y, z), spun(turn)), () => {
            for (const up of [0, 9.6]) mould.box(redLead, 0, 0, up, 96, 10, 2.8, 0.8);
            mould.box(redDark, 0, 0, 1, 95, 2.6, 10, 0.4);
        });
        for (const x of [-34, 36]) mould.box(oak, x, -3, -3, 6, 30, 3.4, 0.8);
    });
export const brickPile = (): Mould =>
    model("sky bricks", (mould) => {
        for (let layer = 0; layer < 4; layer++) for (let place = 0; place < 12 - layer * 2; place++) mould.box(clay(["#b9674a", "#a85a42", "#c4775a"][(place * 5 + layer) % 3]), (place % 4) * 12 - 18 + (layer % 2) * 3, Math.floor(place / 4) * 8 - 8 + layer, layer * 6.2, 11, 7, 5.6, 0.9);
        mould.lathe(oak, 36, 4, -1, eased([[0, 0], [11, 0], [13, 9], [11.4, 9], [10, 4], [0, 4]], 0.8), 20);
        mould.lathe(clay("#c9bdae"), 36, 4, 4, eased([[0, 0], [10, 0], [4, 5], [0, 5]], [0, 0.6, 2, 0]), 18);
        mould.within(placed(moved(38, 3, 9), spun(0.6), spun(-0.7, 1)), () => { mould.box(steel, 0, 0, 0, 11, 7, 1, 0.4); mould.tube(oak, [[6, 0, 1], [13, 0, 3]], 1.3, 6); });
    });
export const redLantern = (): Mould =>
    model("sky lantern", (mould) => {
        mould.lathe(iron, 0, 0, -1, eased([[0, 0], [5.4, 0], [5, 3], [3.6, 4], [0, 4]], 0.7), 16);
        mould.ball({ kind: "glow", colour: "#f4512f", glow: 0.26 }, 0, 0, 8.4, 4, 4, 5);
        mould.lathe(iron, 0, 0, 12, eased([[0, 0], [4.6, 0], [2.4, 3.4], [2, 5], [0, 5]], 0.6), 14);
        for (let bar = 0; bar < 4; bar++) mould.within(spun(bar * 1.57 + 0.78), () => mould.tube(iron, [[4.4, 0, 3], [4.9, 0, 8], [4.2, 0, 12.6]], 0.5, 4));
        mould.tube(iron, every(9, (step): Vec => [Math.cos((step / 8) * Math.PI) * 4.6, 0, 15 + Math.sin((step / 8) * Math.PI) * 6]), 0.5, 5);
    });
export const lunchPail = (tone: string): Mould =>
    model(`sky lunch pail ${tone}`, (mould) => {
        mould.box(skin("enamel", tone), 0, 0, -1, 15, 9, 10, 2);
        mould.within(placed(moved(0, 0, 8.4), spun(Math.PI / 2, 1)), () => mould.lathe(skin("enamel", toned(tone, "#ffffff", 0.18)), 0, 0, -7.2, eased([[0, 0], [4.4, 0], [4.4, 14.4], [0, 14.4]], 0.8), 18));
        mould.tube(iron, every(7, (step): Vec => [Math.cos((step / 6) * Math.PI) * 4, 0, 12 + Math.sin((step / 6) * Math.PI) * 3.4]), 0.6, 5);
    });
export const steelEagle = (): Mould =>
    model("steel eagle", (mould) => {
        const [plate, bright] = [skin("metal", "#7f8aa8"), skin("metal", "#a9b2c6")];
        sculpt(mould, plate, 1.7, [bone([-50, 0, 4], [-4, 0, 48], 24, 19, 6), egg(12, 0, 57, 27, 16, 15, 5), ...both((side) => [bone([-4, side * 10, 67], [36, side * 6, 62], 4.4, 3.4, 1.6)])]);
        sculpt(mould, bright, 1.5, [...limb([[34, 0, 57], [51, 0, 56], [62, 0, 38]], 9.6, 1.8, 3), bone([30, 0, 46], [50, 0, 44], 5, 2.6, 1.6)]);
        for (let ring = 0; ring < 5; ring++) {
            const share = 1 - ring / 5;
            const [x, z, reach] = [-52 + 44 * share, 2 + 44 * share, 25 - 4 * share];
            for (let place = 0; place < 7; place++) {
                const turn = -0.5 + ((place + (ring % 2) * 0.5) / 6) * 4.1;
                mould.within(placed(moved(x - Math.cos(turn) * reach * 0.7, Math.sin(turn) * reach, z + Math.cos(turn) * reach * 0.7), spun(-0.76 + Math.cos(turn) * 0.34, 1)), () => mould.blob(ring % 2 ? plate : bright, -7, 0, 0, 15, 7.4, 4.2, 0, 0, 1, 14));
            }
        }
        for (const [z, long, lift] of [[66, 40, 8], [58, 46, 2]]) for (const side of [-6, 6]) mould.tube(bright, [[0, side, z], [-long * 0.5, side * 1.4, z + lift], [-long, side * 1.7, z + lift * 1.1]], (share) => 6 - share * 4.4, 10);
        for (const side of [-1, 1]) mould.ball(clay("#2c2c46"), 26, side * 13.4, 58.4, 4.4, 2.6, 2.4);
        mould.box(redLead, -52, 0, -16, 66, 46, 16, 1.6);
        for (let rivet = 0; rivet < 5; rivet++) mould.ball(redDark, -78 + rivet * 13, 23, -8, 2);
    });

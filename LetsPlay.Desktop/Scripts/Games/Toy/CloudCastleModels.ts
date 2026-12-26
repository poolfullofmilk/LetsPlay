import { both, clay, egg, gloss, pupil, sculpt, where } from "./Clay.ts";
import { curve, model, roofed, walled } from "./Models.ts";
import type { Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { archway, doorway, facade, luck, petalled, whole } from "./Props.ts";

type Shape = (mould: Mould) => void;
type Facing = readonly [x: number, y: number, turn: number];
const made = (key: string, shape: Shape): Mould => model(`castle isle ${key}`, shape);
export const wood = (colour: string, along?: 0 | 1 | 2): Skin => ({ kind: "wood", colour, along });
export const stone = (colour: string): Skin => ({ kind: "stone", colour });
export const cloth = (colour: string): Skin => ({ kind: "cloth", colour });
export const cotton = (colour: string): Skin => ({ kind: "cotton", colour, glow: 0.09 });
export const gilded: Skin = { kind: "metal", colour: "#f0c24a" };
const lit: Skin = { kind: "glow", colour: "#ffd98a", glow: 0.2 };
const [plaster, ashen, bricks] = [clay("#fdf3e2"), stone("#ddd0bd"), ["#d2c2ae", "#e2d3bb"].map(stone)];
const tiles = ["#3b70c6", "#4a86da"].map((colour): Skin => ({ kind: "painted", colour }));
const around = (mould: Mould, count: number, reach: number, up: number, shape: (place: number) => void, lead = 0, lean = 0): void => {
    for (let place = 0; place < count; place++) mould.within(placed(spun((place / count) * whole + lead), moved(reach, 0, up), spun(lean)), () => shape(place));
};

export const chunk = (variant: number): Mould =>
    made(`chunk ${variant}`, (mould) =>
        mould.sheet({ kind: "stone", colour: "#f1eff6", tint: 1 }, 12, 13, (across, down) => {
            const [turn, share] = [across * whole, down ** 1.3];
            const reach = Math.sqrt(1 - (1 - Math.min(1, share / 0.12)) ** 2) * (1 - share ** 2.2) ** 0.72 * (0.92 + 0.16 * ((share * 3.4 + variant * 0.3) % 1)) * (1 + 0.62 * lumps(Math.cos(turn) * 1.6 + variant * 7, Math.sin(turn) * 1.6, share * 2.6));
            return [Math.cos(turn) * reach + 0.22 * Math.sin(share * 3 + variant), Math.sin(turn) * reach, -share];
        }));

const piles = [
    [[0, 0, 0, 24], [27, 3, -4, 19], [-25, 4, -5, 17], [9, -9, 12, 18], [-42, 8, -9, 11], [47, 8, -8, 12], [-10, 10, -6, 15]],
    [[-13, 0, 0, 22], [14, -3, 5, 26], [38, 6, -7, 15], [-35, 7, -7, 13], [55, 9, -11, 8], [2, 12, -6, 16]],
    [[-48, 6, -8, 13], [-24, 0, 0, 22], [6, 3, -3, 19], [30, -2, 3, 22], [56, 7, -8, 13], [-3, -8, 13, 16], [18, 11, -7, 14]],
    [[0, 0, 0, 25], [19, 5, -3, 15], [-18, 6, -4, 16], [3, 12, -5, 16]],
    [[20, 0, 0, 27], [-4, 1, 0, 25], [-28, 0, 3, 18], [-48, -2, 9, 12], [-62, -9, 20, 11], [-66, 6, 18, 10], [26, -3, 34, 5], [19, -4, 44, 7], [34, -4, 45, 7]],
];
export const cloudToy = (variant: number): Mould => variant >= 5 ? cloudToy(variant % 5) : made(`cloud ${variant}`, (mould) => piles[variant].forEach(([x, y, z, reach], place) => mould.blob(cotton(place % 3 === 1 ? "#d2eafa" : "#e2f7ff"), x, y, z, reach, reach * 0.94, reach * 0.8, 0.24, place * 3.3 + variant, 1.7, 24)));

export const paver = (variant: number): Mould =>
    variant >= 4 ? paver(variant % 4) : made(`paver ${variant}`, (mould) => {
        const [wide, deep, high] = [[13.4, 7.4, 4], [19.4, 19.6, 4.2], [19.4, 19.6, 4.2], [13.8, 6, 6.4]][variant];
        mould.within(moved(0, variant * 37), () => mould.box({ kind: variant ? "stone" : "clay", colour: "#ffffff", tint: 1 }, 0, -variant * 37, 0, wide, deep, high, 1.5));
        if (variant === 2) mould.slab(gloss("#6f9fd8"), [[[-3.6, 0], [0, -3.6], [3.6, 0], [0, 3.6]]], 3, 1.6, 0.6);
    });

const facing = (x: number, y: number, reach: number, turn: number): Facing => [x + Math.sin(turn) * reach, y + Math.cos(turn) * reach, -turn];
const casement = (mould: Mould, [x, y, turn]: Facing, z: number, wide: number, tall: number): void =>
    facade(mould, x, y, z, () => {
        mould.slab(ashen, [archway(wide + 5, tall + 3)], -3, 5, 1.2);
        mould.slab(lit, [archway(wide, tall)], -2, 4.8, 0.5);
        mould.box(ashen, 0, -tall * 0.48, 2.6, 1.3, tall * 0.9, 0.9, 0.3);
        mould.box(ashen, 0, 2.4, 0, wide + 8, 3, 4, 1);
    }, turn);
const knob = (mould: Mould, z: number, size = 1): void => mould.lathe(gilded, 0, 0, z, eased([[0, 0], [3 * size, 0], [1.4, 4], [4 * size, 8], [1, 13], [0.8, 26], [0, 27]], [0, 1, 1, 2.6, 1, 0.4, 0]), 14);
const spire = (mould: Mould, z: number, reach: number, peak: number): void => {
    const rows = Math.max(3, Math.round(peak / 12));
    const [teeth, tall] = [12 + 2 * Math.round(reach / 8), peak / rows];
    const at = (row: number) => reach * (1 - row / rows) ** 1.12 + 0.9;
    for (let row = 0; row < rows; row++)
        mould.sheet(tiles[row % 2], teeth * 4 + 1, 6, (across, down) => {
            const way = (across + ((row % 2) / teeth) * 0.5) * whole;
            const [out, up] = down < 0.4 ? [at(row) - 2 + 4 * Math.sin(down * 3.9), down * 5 - 0.6] : [at(row) + 2 + ((down - 0.4) / 0.6) * (at(row + 1) - at(row) - 2), 1.4 + ((down - 0.4) / 0.6) * (tall + 1.2)];
            return [Math.cos(way) * out, Math.sin(way) * out, z + row * tall + up - 3.6 * (1 - down) * Math.abs(Math.sin(across * teeth * Math.PI)) ** 0.6];
        }, -1);
    knob(mould, z + peak);
};
const turret = (mould: Mould, x: number, y: number, reach: number, tall: number, peak: number): void =>
    mould.within(moved(x, y), () => {
        const crown = reach * 1.26;
        mould.lathe(plaster, 0, 0, -8, eased([[0, 0], [reach * 1.2, 0], [reach * 1.1, 18], [reach, 28], [reach * 0.94, tall - 4], [crown, tall + 12], [crown, tall + 24], [0, tall + 24]], [0, 3, 4, 6, 5, 4, 2, 0]), 36);
        for (const [up, out] of [[24, reach * 1.06], [tall - 10, reach * 0.985]]) mould.lathe(ashen, 0, 0, up, eased([[out - 2, -2.4], [out + 1.8, 0], [out - 2, 2.4]], 1.4), 36);
        around(mould, 14, reach * 1.12, tall - 5, () => mould.box(ashen, 0, 0, 0, 4.6, 3.6, 9, 1.2));
        for (let place = 0; place < 9; place++) around(mould, 1, reach * 0.97, 30 + (tall - 60) * luck(tall + 1, place), () => mould.box(bricks[place % 2], 0, 0, 0, 2.6, 9.4, 5.4, 1), 0.2 + 2.7 * luck(tall, place));
        spire(mould, tall + 13, crown + 5, peak);
    });
const rampart = (mould: Mould, from: number, to: number): void => {
    const [middle, wide, teeth] = [(from + to) / 2, to - from, Math.round((to - from) / 13)];
    mould.box(plaster, middle, 36, -8, wide, 15, 92, 1.6);
    mould.box(ashen, middle, 37, 76, wide, 17, 4, 1.4);
    for (let tooth = 0; tooth < teeth; tooth++) {
        mould.box(plaster, from + ((tooth + 0.5) * wide) / teeth, 40, 83, 7.6, 7, 11, 1.6);
        mould.box(bricks[tooth % 2], from + wide * luck(from, tooth), 43.6, 6 + 58 * luck(to, tooth), 10, 1.8, 6, 0.9);
    }
};
export const oriel = (): Mould =>
    made("oriel", (mould) => {
        turret(mould, 0, 0, 17, 46, 44);
        mould.lathe(ashen, 0, 0, -34, eased([[0, 0], [7, 4], [19, 28], [0, 28]], [0, 4, 3, 0]), 28);
        casement(mould, facing(0, 0, 17, 0.1), 12, 11, 24);
        mould.box(wood("#b98554", 0), 34, 6, -4, 46, 26, 4, 1.4);
        for (const x of [18, 36, 54]) mould.post(wood("#a06c3e"), x, 17, 0, 1.4, 15, 0.6);
        mould.box(wood("#cf9c60", 0), 36, 17, 14, 42, 3.4, 3, 1);
        ["#ff93ad", "#fff1d6", "#7fc6ee"].forEach((colour, place) => mould.sheet(cloth(colour), 5, 6, (across, down) => [20 + place * 10 + across * 8, 21 + Math.sin(down * 3), 14 - down * 13]));
    });
export const greatCastle = (): Mould =>
    made("castle", (mould) => {
        for (const [x, y, reach, tall, peak] of [[7, -56, 31, 456, 150], [-80, -46, 21, 319, 112], [78, -44, 19, 256, 100], [-122, 32, 24, 168, 86], [114, 32, 24, 178, 84], [-35, 52, 12.5, 122, 52], [35, 52, 12.5, 122, 52]]) turret(mould, x, y, reach, tall, peak);
        mould.within(moved(-40, -52, 250), () => {
            mould.box(plaster, 0, 0, 0, 40, 15, 24, 1.6);
            for (const x of [-10, 4]) casement(mould, [x, 7.4, 0], 5, 6, 13);
            for (const side of [1, -1]) mould.within(placed(moved(0, 0, 33), spun(side * 0.8, 0)), () => mould.box(tiles[0], 0, side * 8, -2, 44, 16, 3, 1));
        });
        mould.within(moved(0, -22), () => {
            walled(mould, 98, 62, 130, 88, plaster);
            roofed(mould, 98, 62, 130, 88, tiles[1], 8, 6);
            facade(mould, 0, 31, 148, () => {
                mould.lathe(ashen, 0, 0, -3, eased([[0, 0], [20, 0], [20, 6], [15, 6]], 1.4), 36);
                petalled(mould, { ...lit, colour: "#7fc4ff" }, 8, 9.6, 3.4, 4.6, 3.2, 1.2);
                petalled(mould, { ...lit, colour: "#ffb3cf" }, 8, 13, 3.2, 2.2, 2, 1, 0, 0.39);
                mould.lathe(lit, 0, 0, -1, eased([[0, 0], [15.4, 0], [15.4, 4]], 0.4), 30);
                mould.ball(gilded, 0, 0, 4, 3.6, 3.6, 1.8);
            });
            mould.within(moved(0, 34), () => knob(mould, 220));
        });
        for (const [x, y, reach, z, wide, turn] of [[7, -56, 30, 418, 11, 0.22], [7, -56, 30.6, 342, 11, 0.22], [-80, -46, 20, 284, 7.4, -0.2], [-80, -46, 20.4, 212, 7.4, -0.2], [78, -44, 18, 218, 6.6, 0.22], [78, -44, 18.4, 158, 6.6, 0.22], [-122, 32, 24, 118, 8.4, -0.3], [-122, 32, 24, 62, 8.4, -0.3], [114, 32, 24, 128, 8.4, 0.12], [114, 32, 24, 68, 8.4, 0.12]]) casement(mould, facing(x, y, reach, turn), z, wide, wide * 2.62);
        rampart(mould, -118, -26);
        rampart(mould, 26, 110);
        mould.box(plaster, 0, 42, -8, 58, 36, 128, 2);
        mould.box(ashen, 0, 43, 110, 62, 38, 5, 1.6);
        for (const x of [-20, -6.6, 6.8, 20.2]) mould.box(plaster, x, 56, 118, 8, 8, 12, 1.6);
        for (const side of [-1, 1]) mould.sheet(cloth("#3f7fd6"), 6, 10, (across, down) => [side * 21 + (across - 0.5) * 11, 62.4 + Math.sin(down * 5) * 0.8, 104 - down * 40 - (0.5 - Math.abs(across - 0.5)) * 12 * down]);
        facade(mould, 0, 60, 0, () => {
            mould.slab(ashen, [archway(42, 66)], -3, 6, 1.6);
            mould.slab(clay("#5a3a2c"), [archway(32, 59)], -2, 5.6, 0.8);
            for (const x of [-12, -4, 4, 12]) mould.box(wood("#a8703f", 1), x, -21, 2.4, 7.2, 40, 2.4, 0.8);
            for (const up of [10, 32]) mould.box({ kind: "metal", colour: "#7d8289" }, 0, -up, 4.4, 30, 3, 1.4, 0.6);
            mould.slab(gloss("#3f7fd6"), [[[-9, -94], [9, -94], [9, -83], [0, -73], [-9, -83]]], 1, 3.4, 1);
            mould.within(moved(0, -85, 4), () => petalled(mould, gilded, 5, 3.2, 0.6, 2.6, 1.6, 0.8));
        });
    });

const plate = (key: string, rim: Skin, face: Skin, inlay: Shape): Mould =>
    made(`plate ${key}`, (mould) => {
        mould.lathe(rim, 0, 0, 0, eased([[29.6, -4], [29.6, 4.6], [26.6, 7.6], [24, 6.4]], [0, 2.6, 1.8, 0]), 56);
        mould.lathe(face, 0, 0, 0, eased([[25.4, 3], [25.4, 6.4], [0, 6.9]], [0, 1, 0]), 56);
        inlay(mould);
    });
export const plates = {
    millstone: () => plate("millstone", stone("#b9a68e"), stone("#f0e3cd"), (mould) => {
        for (const [from, thick, lean] of [[9, 2.4, 0.5], [15, 1.8, 1.1]]) around(mould, 8, from, 6, () => mould.box(stone("#cdbb9f"), 11.8 - from / 2, 0, 0, 23.6 - from, thick, 1.3, 0.5), 0, lean);
        mould.lathe({ kind: "metal", colour: "#7a7068" }, 0, 0, 5, eased([[0, 0], [5.6, 0], [5.2, 2.8], [0, 3]], 0.8), 20);
    }),
    log: (variant: number) => plate(`log ${variant}`, wood("#8f5f3e", 2), wood("#ebc692"), (mould) => {
        for (let ring = 2; ring < 24; ring += 4.4) mould.lathe(wood("#cf9f66"), 0.8 * Math.sin(ring + variant), 0.8 * Math.cos(ring + variant), 6.4, eased([[ring, 0], [ring + 1, 1], [ring + 2, 0]], 0.4), 40);
        around(mould, 1, 3, 6.2, () => mould.box(wood("#a5743f"), 11, 0, 0, 22, 1.5, 1.3, 0.5), variant);
    }),
    apple: (variant: number) => plate(`apple ${variant % 3}`, gloss(["#cf4a3c", "#8fbe45", "#e8b13a"][variant % 3]), clay("#fdf3d9"), (mould) => {
        petalled(mould, clay("#f1dfae"), 5, 7.4, 6.4, 6.6, 3.6, 0.9);
        petalled(mould, gloss("#7d4a2c"), 5, 7.6, 7.2, 2.9, 1.6, 1);
    }),
    marble: () => plate("marble", ashen, stone("#fbf4e6"), (mould) => {
        mould.lathe(gloss("#6f9fd8"), 0, 0, 6.2, eased([[20.4, 0], [20.6, 1], [22.8, 1], [23, 0]], 0.4), 48);
        petalled(mould, gloss("#a9c8ea"), 8, 9.6, 6.5, 6.4, 2.6, 0.9);
        mould.ball(gilded, 0, 0, 6.8, 3, 3, 1.2);
    }),
    cherry: () => plate("cherry", stone("#c3b2ac"), stone("#fbeee6"), (mould) => {
        petalled(mould, clay("#ffb3cb"), 5, 10.4, 6.4, 8.6, 6.4, 1);
        petalled(mould, gilded, 5, 3.4, 7, 1.6, 1.2, 1);
    }),
    cloud: () => plate("cloud", cotton("#f3f8fe"), gloss("#bfe0f6"), (mould) => {
        around(mould, 11, 27, 1.6, (place) => mould.blob(cotton(place % 2 ? "#e4eefa" : "#f3f8fe"), 0, 0, 0, 9, 9, 7, 0.16, place * 3.7, 1.6, 16));
        for (const [x, y, reach] of [[-7, 2, 6], [1, -2, 8], [9, 2, 6]]) mould.ball(clay("#f7fbff"), x, y, 6.8, reach, reach * 0.8, 1.2);
    }),
};

const [hide, belly, fin, horn, shut] = ["#3fae86", "#f4dc9c", "#f59a45", "#fbeccb", "#28594a"].map(clay);
export const dragonCoil = (): Mould =>
    made("dragon", (mould) => {
        const thick = (share: number) => (share < 0.3 ? 9.5 + 5.5 * Math.sin(share * 5.2) : 15 * (1 - ((share - 0.3) / 0.7) ** 2.2) + 2.2);
        const spine = Array.from({ length: 74 }, (_, step): Vec => {
            const [share, end] = [step / 73, Math.max(0, step / 73 - 0.86)];
            const [turn, reach] = [2.75 - share * 8.5, 45 + 4 * share + end * 90];
            return [Math.cos(turn) * reach, Math.sin(turn) * reach, 44 - 30 * share - end * 120];
        });
        mould.tube(hide, spine, thick, 20);
        mould.tube(belly, spine.map(([x, y, z]): Vec => [x * 1.13, y * 1.13, z - 4.4]), (share) => thick(share) * 0.72, 14);
        spine.forEach(([x, y, z], step) => {
            const reach = thick(step / 73);
            if (step % 3 === 1) mould.within(moved(x * 1.02, y * 1.02, z + reach * 0.84), () => mould.lathe(fin, 0, 0, 0, eased([[0, 0], [reach * 0.4, 0], [reach * 0.2, reach * 0.5], [0, reach * 0.74]], 1.4), 9));
        });
        mould.within(placed(moved(...spine[73]), spun(0.4), spun(0.5, 1)), () => mould.lathe(fin, 0, 0, -3, eased([[0, 0], [9, 0], [5, 12], [0, 20]], 2.4), 12));
        for (const side of [-1, 1]) for (let rib = 0; rib < 3; rib++) {
            const tip = (place: number): Vec => [38 + side * 6 + place * 15, -20 + side * 9, 104 - place * 25 + side * 5];
            const root: Vec = [30, -12 + side * 8, 46];
            mould.tube(hide, curve(root, [30 + rib * 6, -16 + side * 9, 84 - rib * 10], tip(rib), 7), (share) => 2.8 - 1.7 * share, 8);
            if (rib < 2) mould.sheet(fin, 7, 8, (across, out) => root.map((from, axis) => from + (tip(rib + across)[axis] - from) * out * (1 - 0.18 * Math.sin(across * Math.PI))) as unknown as Vec);
        }
    });
export const dragonHead = (isAwake: boolean): Mould =>
    made(`dragon head ${isAwake}`, (mould) => {
        sculpt(mould, hide, 1.7, [egg(0, 0, 9, 14, 13, 11.4), egg(16, 0, 5, 12, 9.6, 7.4, 6), ...both((side) => [egg(3, side * 7.4, 17, 5.4, 4.6, 5, 2.4), egg(24, side * 4.2, 10, 3.4, 3, 2.8, 1.6)])], [{ skin: belly, lumps: [where((x, _, z) => z - 1.4 - (x > 20 ? 0 : (20 - x) * -0.06))] }]);
        for (const side of [-1, 1]) {
            mould.tube(horn, curve([-5, side * 6, 17], [-13, side * 10, 24], [-22, side * 9, 31], 7), (share) => 3 - 2.3 * share, 9);
            mould.within(placed(moved(-8, side * 12, 11), spun(side * -0.7), spun(0.3, 1)), () => mould.sheet(fin, 5, 6, (across, out) => [-out * 13, 0, (across - 0.5) * 15 * (0.35 + out * 0.65)]));
            mould.ball(shut, 27, side * 4.2, 11, 1.3);
            if (isAwake) {
                mould.ball(clay("#fff6df"), 6.4, side * 9, 18, 3.8, 3, 4.2);
                mould.ball(pupil, 8.4, side * 10.6, 18, 2, 1.6, 2.8);
            } else mould.tube(shut, curve([3, side * 11.6, 17.4], [7, side * 13, 14], [10.6, side * 10.4, 16.6], 6), 1, 6);
        }
        for (let spike = 0; spike < 3; spike++) mould.lathe(fin, -9 + spike * 7, 0, 17.6, eased([[0, 0], [3, 0], [1.4, 5], [0, 8.4 - spike]], 1), 9);
    });

export const toadstool = (): Mould =>
    made("toadstool", (mould) => {
        const frame = wood("#a8703f");
        mould.lathe(clay("#fbeed6"), 0, 0, -3, eased([[0, 0], [39, 0], [36, 14], [33, 48], [35, 92], [0, 92]], [0, 5, 14, 20, 3, 0], 5), 48);
        mould.lathe(gloss("#e4513f"), 0, 0, 85, eased([[60, 0], [66, 6], [61, 24], [40, 44], [0, 53]], [0, 5, 16, 22, 0], 7), 64);
        for (const [way, out, size] of [[1.6, 34, 9], [0.7, 46, 7.4], [2.4, 48, 8.4], [0.1, 32, 6], [3.1, 28, 6.4], [1.1, 14, 7], [2.1, 57, 5.4], [4.4, 40, 8], [5.4, 42, 7], [1.5, 58, 5]]) mould.within(placed(spun(way), moved(out, 0, 138 - 53 * (out / 71) ** 2.7), spun(Math.atan(1.98 * (out / 71) ** 1.7), 1)), () => mould.ball(clay("#fff6e4"), 0, 0, 0, size, size, 2.6));
        doorway(mould, -9, 36.4, 0, 25, 50, frame, { kind: "painted", colour: "#4c9ac0" });
        mould.box(ashen, -9, 44, -4, 34, 14, 7, 2);
        facade(mould, 20, 27, 40, () => {
            mould.lathe(frame, 0, 0, -3, eased([[0, 0], [9, 0], [9, 5], [6.4, 5]], 1), 24);
            mould.lathe(lit, 0, 0, -2, eased([[0, 0], [6.8, 0], [6.8, 5]], 0.4), 20);
            for (const way of [0, Math.PI / 2]) mould.within(spun(way), () => mould.box(frame, 0, 0, 2.6, 13, 1.4, 1.2, 0.3));
        }, -0.52);
        mould.within(placed(moved(20, 27, 17), spun(-0.52)), () => {
            mould.box(frame, 0, 5, 8, 22, 6, 5.4, 1.4);
            for (let bud = 0; bud < 6; bud++) mould.ball(clay(["#ff7d9c", "#ffd23f", "#fff6ea"][bud % 3]), -8.6 + bud * 3.5, 6, 14.6 + (bud % 2), 2.6);
        });
        mould.lathe(stone("#c9b5a0"), 31, -14, 104, eased([[0, 0], [9, 0], [7.6, 34], [10, 36], [10, 41], [6, 41], [5.4, 36]], [0, 1, 2, 1.4, 1.4, 1, 0]), 20);
    });

export const rotunda = (): Mould =>
    made("rotunda", (mould) => {
        mould.lathe(ashen, 0, 0, -4, eased([[0, 0], [45, 0], [44.6, 7], [40, 7], [39.4, 14], [0, 14.4]], [0, 1, 2, 1, 2, 0]), 48);
        around(mould, 8, 33, 10, () => mould.lathe(plaster, 0, 0, 0, eased([[0, 0], [5.8, 0], [3.7, 7], [3.2, 50], [5.8, 58], [0, 58]], 1.6), 16), 0.4);
        mould.lathe(plaster, 0, 0, 67, eased([[24, 0], [41, 0], [42, 9], [38, 11], [0, 11]], [0, 1.4, 2, 1, 0]), 48);
        const at = (row: number): Vec => [38 * Math.cos(row * 0.245), 30 * Math.sin(row * 0.245), 0];
        for (let row = 0; row < 6; row++) mould.lathe(tiles[row % 2], 0, 0, 77 + at(row)[1], eased([[0, 0], [at(row)[0] + 1.4, 0], [at(row)[0] + 0.6, 2.6], [at(row + 1)[0], at(row + 1)[1] - at(row)[1] + 1.4], [0, 6]], [0, 0.8, 1, 0.6, 0], 2), 44);
        knob(mould, 104, 1.4);
    });

const crowned = (mould: Mould, [wide, deep, high, z]: readonly number[], count: number, reach: number, lead: number, skinOf: (up: number, chance: number) => Skin, dots: number, dot: number, dotOf: (place: number) => Skin): void => {
    const each = (many: number, grown: number, shape: (x: number, y: number, up: number, place: number) => void) => {
        for (let place = 0; place < many; place++) {
            const up = 1 - (1.6 * (place + 0.5)) / many;
            const [way, out] = [place * 2.4 + lead, Math.sqrt(1 - up * up)];
            shape(Math.cos(way) * out * (wide + grown), Math.sin(way) * out * (deep + grown), z + up * (high + grown), place);
        }
    };
    each(count, 0, (x, y, up, place) => {
        const size = reach * (0.82 + 0.4 * luck(5 + lead, place));
        mould.blob(skinOf((up - z) / high, luck(7 + lead, place)), x, y, up, size, size, size * 0.84, 0.4, place * 3.1 + lead, 2.3, 22);
    });
    each(dots, reach * 0.74, (x, y, up, place) => mould.ball(dotOf(place), x, y, up, dot));
};
export const cherry = (): Mould =>
    made("cherry", (mould) => {
        const bark = wood("#8d5a4a", 2);
        mould.tube(bark, curve([0, 0, -4], [-20, 2, 54], [8, 0, 130], 12), (share) => 14.4 - 7 * share + 9 * Math.max(0, 1 - share / 0.2) ** 2, 18);
        around(mould, 6, 0, 0, () => mould.tube(bark, curve([9, 0, 12], [22, 0, 5], [37, 0, -4], 7), (share) => 7 - 5 * share, 9));
        mould.tube(bark, curve([-2, 0, 84], [-30, 14, 100], [-60, 30, 128], 7), (share) => 7 - 5 * share, 9);
        crowned(mould, [80, 62, 40, 152], 34, 25, 0.4, (up, chance) => ({ kind: "foliage", colour: up < -0.25 ? "#e283ab" : ["#f59cbf", "#fbb4d0", "#ffcadf"][Math.floor(chance * 2.99)] }), 70, 2.6, (place) => clay(place % 3 ? "#ffe3ee" : "#fff3d8"));
    });
export const appleTree = (variant: number): Mould =>
    made(`apple tree ${variant}`, (mould) => {
        const bark = wood("#8a5f3f", 2);
        mould.tube(bark, curve([0, 0, -3], [variant * 5 - 5, 0, 16], [0, 0, 46]), (share) => 6.4 - 2.4 * share + 3 * Math.max(0, 1 - share / 0.2) ** 2, 12);
        crowned(mould, [20, 20, 16, 53], 13, 12.6, variant * 1.3, (up, chance) => {
            const light = Math.round(212 + 26 * up + 12 * chance);
            return { kind: "foliage", colour: `rgb(${light}, ${light}, ${light - 12})`, tint: 1 };
        }, 15, 4, (place) => gloss(place % 4 ? "#e23b34" : "#f2a03c"));
    });

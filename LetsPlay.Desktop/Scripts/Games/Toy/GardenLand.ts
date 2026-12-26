import type { Point, Random } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { between, pick } from "../Random.ts";
import type { Diorama } from "./Diorama.ts";
import type { Coat, Land, Thing } from "./GolfCourse.ts";
import { along, closed, curbDown, drop, hoop, layBorder, layGround, layRing, markSpot, of } from "./GolfCourse.ts";
import { cabbage, pumpkin, scarecrow, sheep } from "./IsleModels.ts";
import { boat, bush, curve, flower, model, mushroom, oak, rock, roofed, tree, tuft, walled } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { ringOf } from "./Outdoors.ts";
import { archway, blade, brass, doorway, facade, fieldstone, flagstone, ink, iron, layWater, lily, luck, petalled, plank, reed, timber, whole } from "./Props.ts";
import type { Build } from "./Toys.ts";

const leaves = ["#7fb84e", "#5f9f49", "#9cc659", "#4f9150", "#8fb04a"] as const;
const petals = ["#e4574c", "#f2b340", "#efe3d2", "#d8709f", "#8a7ada", "#ee8440", "#5c9bd8"] as const;
const stones = ["#b8ac9a", "#a59b8d", "#c9bea9", "#99a08c", "#b7a58a"] as const;
const stem: Skin = { kind: "clay", colour: "#5c9440" };
const soil: Skin = { kind: "sand", colour: "#7d5c42" };
const petal: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
const leaf: Skin = { kind: "foliage", colour: "#7db052" };
const terracotta: Skin = { kind: "clay", colour: "#c0714a" };

export const bloom = (variant: number): Mould =>
    model(`bloom${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const high = [10, 13, 9, 9, 8][kind];
        mould.tube(stem, curve([0, 0, -2], [1.4, 0, high / 2], [0, 0, high]), 1, 5);
        for (let side = 0; side < 3; side++) mould.within(placed(spun(side * 2.1 + kind), moved(3, 0, 1.4), spun(-0.5, 1)), () => mould.ball(leaf, 0, 0, 0, 4.4, 1.9, 0.9));
        if (kind === 0) {
            petalled(mould, petal, 8, 4, high + 0.6, 3.1, 1.5, 0.9);
            mould.ball({ kind: "clay", colour: "#f1bd3e" }, 0, 0, high + 1.2, 2.3, 2.3, 1.7);
        } else if (kind === 1) {
            mould.ball(petal, 0, 0, high + 2.6, 3.3, 3.3, 4.2);
            petalled(mould, petal, 3, 2, high + 3.6, 1.6, 3, 4.8, 0.16);
        } else if (kind === 2)
            for (const [x, y, more] of [[0, 0, 5], [3.6, 1.4, 1], [-3, 2, 2]]) {
                mould.tube(stem, [[x * 0.4, y * 0.4, 0], [x, y, high + more]], 0.7, 4);
                mould.blob(petal, x, y, high + more + 3, 2, 2, 5.6, 0.7, x + 3, 3.4, 10);
            }
        else if (kind === 3) {
            mould.blob(petal, 0, 0, high + 2, 4.8, 4.8, 3.6, 0.6, 3, 3.2, 14);
            mould.ball(petal, 0, 0, high + 4.6, 2.2, 2.2, 1.5);
        } else {
            petalled(mould, petal, 5, 2.9, high + 0.8, 3.2, 2.9, 1.1, 0.2);
            mould.ball({ kind: "clay", colour: "#473023" }, 0, 0, high + 1.6, 1.8, 1.8, 1.3);
        }
    });

export const windmill = (): Mould =>
    model("windmill", (mould) => {
        mould.lathe({ kind: "stone", colour: "#a1968a" }, 0, 0, -8, eased([[0, 0], [70, 0], [65, 27], [60, 33], [0, 33]], [0, 2, 4, 3, 0]), 72);
        for (let stone = 0; stone < 34; stone++) {
            const turn = (stone / 34) * whole + (stone % 2) * 0.07;
            mould.within(placed(moved(Math.cos(turn) * 64, Math.sin(turn) * 64, 1 + (stone % 2) * 11.4), spun(turn)), () => mould.box({ kind: "stone", colour: of(["#bdb2a1", "#958b80", "#cabfaa"], stone) }, 0, 0, 0, 6, 11.4 + 4 * luck(1, stone), 9.8, 2.8));
        }
        const wall = eased([[0, 0], [57, 0], [48, 86], [37, 192], [0, 192]], [0, 3, 70, 2, 0], 6);
        mould.lathe({ kind: "clay", colour: "#eadabf" }, 0, 0, 24, wall, 72);
        const reachAt = (up: number) => 57 - 20.4 * ((up - 24) / 192);
        for (const [turn, up, count] of [[2.3, 44, 5], [0.72, 158, 4], [2.5, 170, 3], [0.86, 52, 3]])
            for (let brick = 0; brick < count; brick++) {
                const [row, side] = [Math.floor(brick / 2), brick % 2];
                const [way, high] = [turn + (side * 14 + (row % 2) * 7) / reachAt(up), up + row * 7.4];
                mould.within(placed(moved(Math.cos(way) * reachAt(high), Math.sin(way) * reachAt(high), high), spun(way)), () => mould.box({ kind: "clay", colour: brick % 3 ? "#bb6a48" : "#cc8058" }, 0, 0, 0, 3.4, 12.6, 6.2, 1.3));
            }
        for (const up of [92, 206]) mould.lathe(timber, 0, 0, up, eased([[reachAt(up) - 2, 0], [reachAt(up) + 3.4, 0], [reachAt(up) + 3, 7], [reachAt(up) - 2, 7]], 1.6), 72);
        mould.lathe(plank, 0, 0, 98, eased([[0, 0], [74, 0], [74, 5], [0, 5]], [0, 1.4, 1.4, 0]), 64);
        for (let post = 0; post < 22; post++) {
            const turn = (post / 22) * whole;
            mould.box(timber, Math.cos(turn) * 71, Math.sin(turn) * 71, 102, 3.4, 3.4, 17, 1);
            if (post % 2) mould.tube(timber, [[Math.cos(turn) * 50, Math.sin(turn) * 50, 76], [Math.cos(turn) * 69, Math.sin(turn) * 69, 98]], 2.2, 6);
        }
        mould.tube(plank, ringOf(71, 119, 48), 2.4, 8);
        doorway(mould, 0, 57, 0, 30, 52, { kind: "stone", colour: "#c9bca4" }, { kind: "painted", colour: "#3f82a8" });
        mould.box({ kind: "stone", colour: "#b7ac9a" }, 0, 70, -8, 46, 20, 10, 3);
        for (const [x, z, y] of [[0, 136, 43], [-33, 60, 43], [33, 60, 43]])
            facade(mould, x, y, z, () => {
                mould.slab({ kind: "painted", colour: "#f1e8d6" }, [archway(20, 27)], -3, 6, 1.6);
                mould.slab({ kind: "glow", colour: "#ffd98a", glow: 0.22 }, [archway(14, 22)], -1, 5, 0.6);
                mould.box({ kind: "painted", colour: "#f1e8d6" }, 0, -11, 3.4, 1.9, 22, 1.4, 0.5);
                for (const side of [-1, 1]) mould.box({ kind: "painted", colour: "#3f82a8" }, side * 14.6, -10, -0.4, 7.4, 20, 3.4, 1);
                for (let pot = 0; pot < 4; pot++) mould.ball({ kind: "clay", colour: petals[(pot * 3 + z) % petals.length] }, (pot - 1.5) * 5.4, 1.4, 5, 3.2);
            }, x / -90);
        for (let row = 0; row < 6; row++) {
            const [low, top] = [[47, 45, 40, 32, 22, 11], [44, 39, 31, 21, 10, 0]].map((all) => all[row]);
            mould.lathe({ kind: "painted", colour: row % 2 ? "#b9482f" : "#c95a3c" }, 0, 0, 210 + row * 8.4, eased([[0, 0], [low + 2, 0], [low + 1.4, 3], [top, 11], [0, 11]], [0, 1, 1.6, 1, 0]), 56);
        }
        mould.tube(iron, [[0, 0, 254], [0, 0, 286]], 1.4, 6);
        mould.tube(brass, [[-13, 0, 276], [13, 0, 276]], 1.5, 6);
        mould.slab(brass, [[[13, -5], [22, 0], [13, 5]]], 275, 2, 0.6);
        mould.ball(brass, 0, 0, 263, 4.4);
        mould.within(placed(moved(0, 30, 212), spun(Math.PI / 2, 0)), () => mould.post(timber, 0, 0, -36, 7.4, 40, 2));
        for (const [x, y, reach] of [[-60, 34, 11], [-74, 26, 13], [-66, 44, 9]]) mould.blob({ kind: "cloth", colour: reach > 12 ? "#cfb288" : "#dec69c" }, x, y, reach - 2, reach, reach * 0.9, reach * 1.2, 0.16, x, 1.4, 20);
        for (let vine = 0; vine < 16; vine++) {
            const [turn, up] = [2.72 + 0.34 * luck(4, vine), 12 + vine * 4.6];
            mould.blob(leaf, Math.cos(turn) * (reachAt(up + 14) + 3), Math.sin(turn) * (reachAt(up + 14) + 3), up, 9, 8, 8.4, 0.6, vine, 2.4, 14);
        }
    });
export const millHub = (mark: Parameters<typeof markSpot>[0]): Point => markSpot(mark, 78, 1.14, [0, 66, 212]);
export const sailPhases = 15;
export const millSails = (phase: number): Build => (toys) =>
    toys.facing(0, 0, 0, () =>
        toys.loose.within(spun((phase / sailPhases) * (Math.PI / 2)), () => {
            const { loose } = toys;
            for (let arm = 0; arm < 4; arm++)
                loose.within(spun((arm * Math.PI) / 2), () => {
                    loose.tube(timber, [[0, 0, 0], [0, -56, 0], [0, -110, 0]], (share) => 4 - 1.8 * share, 9);
                    for (const [from, to, colour] of [[26, 90, "#efe3cb"], [90, 108, "#d0553c"]] as const) loose.sheet({ kind: "cloth", colour }, 7, 9, (across, down) => [2 + across * 25, -from - down * (to - from), 1 + Math.sin(across * Math.PI) * 3.4], -1);
                    for (let bar = 0; bar < 6; bar++) loose.tube(timber, [[-5, -27 - bar * 16, 3], [27.4, -27 - bar * 16, 3]], 1.4, 6);
                    loose.tube(timber, [[27, -25, 2.4], [27, -109, 2.4]], 1.6, 6);
                });
            loose.lathe({ kind: "painted", colour: "#c4563b" }, 0, 0, -3, eased([[0, 0], [12, 0], [12, 7], [6, 13], [0, 14]], [0, 2, 3, 4, 0]), 28);
            loose.ball(brass, 0, 0, 12, 4.4);
        }),
    );

const greenhouseCan = (toys: Diorama, { x, y }: Point): void => {
    const { loose } = toys;
    const enamel: Skin = { kind: "enamel", colour: "#4f9fc4" };
    const trim: Skin = { kind: "enamel", colour: "#efe6d4" };
    const side = x > 960 ? -1 : 1;
    loose.within(placed(moved(x + side * 6, y + 6, -drop), sized(side, toys.squash, toys.squash)), () => {
        loose.lathe(enamel, 0, 0, 0, eased([[0, 0], [62, 0], [64, 6], [57, 58], [59, 96], [54, 100], [52, 94], [0, 92]], [0, 3, 4, 50, 3, 2, 2, 0], 6), 84);
        for (const up of [6, 78]) loose.lathe(trim, 0, 0, up, eased([[up > 9 ? 55 : 61, 0], [up > 9 ? 59.6 : 65, 1], [up > 9 ? 59.8 : 64.6, 8], [up > 9 ? 56 : 60, 9]], 2), 84);
        loose.lathe({ kind: "water", colour: "#5fb9cf" }, 0, 0, 88, eased([[0, 0], [54, 0]], 0.1), 48);
        for (let spot = 0; spot < 3; spot++)
            loose.within(placed(spun(0.7 + spot * 0.86), moved(58.6 - (spot % 2), 0, 38 + (spot % 2) * 12), spun(Math.PI / 2 - 0.1, 1)), () => {
                petalled(loose, trim, 8, 8.4, 0, 6, 3, 1.6);
                loose.ball({ kind: "enamel", colour: "#f0b63c" }, 0, 0, 1, 4.4, 4.4, 2.4);
            });
        const spout: Vec[] = curve([52, 14, 20], [92, 22, 28], [128, 30, 92], 12);
        loose.tube(enamel, spout, (share) => 15 - 7.4 * share, 18);
        loose.within(placed(moved(130, 30.6, 95), spun(0.24), spun(0.62, 1)), () => {
            loose.lathe(enamel, 0, 0, -9, eased([[0, 0], [8, 0], [23, 14], [23, 19], [0, 21]], [0, 2, 2, 1.6, 0]), 36);
            for (let hole = 0; hole < 13; hole++) loose.ball(ink, Math.cos(hole * 2.4) * Math.sqrt(hole) * 5.2, Math.sin(hole * 2.4) * Math.sqrt(hole) * 5.2, 11.6, 1.7, 1.7, 0.8);
        });
        loose.tube(trim, curve([-52, 0, 90], [-128, 0, 74], [-58, 0, 14], 16), 6.4, 14);
        loose.tube(trim, curve([-44, 0, 98], [2, 0, 168], [46, 0, 98], 16), 6, 14);
    });
    const pots: readonly (readonly [number, number, number, number])[] = [[82, 44, 1.1, 0], [-62, 62, 0.8, 1], [112, 22, 0.7, 2]];
    for (const [across, down, size, place] of pots) toys.put(potted(place), x + side * across, y + down, { z: -drop, size, tint: petals[place * 2] });
};
const pot = (mould: Mould, reach: number, high: number): void => {
    mould.lathe(terracotta, 0, 0, 0, eased([[0, 0], [reach * 0.68, 0], [reach * 0.9, high * 0.72], [reach * 1.06, high * 0.74], [reach * 1.1, high], [reach * 0.92, high], [reach * 0.9, high * 0.86], [0, high * 0.86]], [0, 2, 1, 1.4, 1.6, 1.4, 0.4, 0]), 34);
    mould.lathe(soil, 0, 0, high * 0.84, eased([[0, 3], [reach * 0.6, 2], [reach * 0.92, 0]], 2), 26);
};
export const potted = (variant: number): Mould =>
    model(`potted${variant % 3}`, (mould) => {
        pot(mould, 22, 32);
        if (variant % 3 === 1) for (let spike = 0; spike < 9; spike++) blade(mould, { kind: "foliage", colour: spike % 2 ? "#7fae58" : "#9cc06c" }, 0, 0, 26, spike * 0.7, 18, 26 + 8 * luck(2, spike), 4);
        else
            for (let clump = 0; clump < 9; clump++) {
                const [turn, out] = [clump * 2.4, Math.sqrt(clump / 9) * 20];
                mould.blob(leaf, Math.cos(turn) * out, Math.sin(turn) * out, 32, 8, 8, 7, 0.5, clump, 2.2, 14);
                mould.within(moved(Math.cos(turn) * out, Math.sin(turn) * out, 40 - out * 0.16), () => {
                    petalled(mould, petal, 6, 4, 0, 3.4, 2.2, 1.2, 0.3);
                    mould.ball({ kind: "clay", colour: "#f3c748" }, 0, 0, 1, 2);
                });
            }
    });

export const gnome = (): Mould =>
    model("gnome", (mould) => {
        const coat: Skin = { kind: "clay", colour: "#3f78a8" };
        const skin: Skin = { kind: "clay", colour: "#eab58e" };
        for (const side of [-1, 1]) mould.blob({ kind: "enamel", colour: "#5a3b2a" }, side * 7, 5, 3.4, 6.4, 9, 4.6, 0.06, side, 1.2, 18);
        mould.lathe(coat, 0, 0, 4, eased([[0, 0], [15, 0], [16, 8], [10, 27], [0, 29]], [0, 3, 6, 5, 0], 5), 32);
        mould.lathe({ kind: "enamel", colour: "#6a4228" }, 0, 0, 13, eased([[14, 0], [16.8, 1], [16, 6], [13, 6]], 1), 32);
        mould.box(brass, 0, 16, 13.4, 8, 3, 6, 1);
        for (const side of [-1, 1]) {
            mould.tube(coat, curve([side * 9, 1, 28], [side * 20, 4, 24], [side * 15, 13, 17], 7), 4.8, 10);
            mould.ball(skin, side * 14, 14.6, 16.4, 4.4);
        }
        mould.ball(skin, 0, 1, 37, 10.4, 9.6, 9.6);
        mould.blob({ kind: "cotton", colour: "#efe8dc" }, 0, 9, 27, 9.4, 5.4, 12, 0.3, 3, 2, 22);
        for (const side of [-1, 1]) mould.blob({ kind: "cotton", colour: "#efe8dc" }, side * 5, 11.6, 34.4, 5.4, 3, 2.8, 0.2, side, 2, 12);
        mould.ball({ kind: "clay", colour: "#e08d6c" }, 0, 11.4, 38, 3.2);
        for (const side of [-1, 1]) mould.ball(ink, side * 4.4, 9.6, 41, 1.4);
        mould.lathe({ kind: "felt", colour: "#d1473a" }, 0, 0, 42, eased([[0, 0], [12.6, 0], [11.4, 6], [4, 26], [0, 36]], [0, 2, 6, 10, 0], 5), 30);
        mould.tube(timber, [[21, 13, 0], [17, 15, 44]], 1.5, 7);
        mould.within(placed(moved(17, 15, 44), spun(0.1, 1)), () => mould.box(iron, 0, 0, 0, 12, 2.4, 15, 1.2));
    });

export const beehive = (): Mould =>
    model("beehive", (mould) => {
        mould.box(plank, 0, 0, 12, 52, 40, 4, 1.4);
        for (const side of [-1, 1]) for (const back of [-1, 1]) mould.box(timber, side * 20, back * 14, 0, 5, 5, 13, 1.2);
        const straw: Skin = { kind: "cloth", colour: "#dba84c" };
        for (let coil = 0; coil < 7; coil++) {
            const reach = 20 * Math.sqrt(1 - (coil / 7.4) ** 2.2);
            mould.lathe({ ...straw, colour: coil % 2 ? "#d49d40" : "#e2b25c" }, 0, 0, 16 + coil * 5.6, eased([[0, -3.4], [reach - 1, -3.4], [reach + 2, 0], [reach - 1, 3.4], [0, 3.4]], [0, 2, 3, 2, 0]), 36);
        }
        mould.ball(straw, 0, 0, 56, 4);
        facade(mould, 0, 19.6, 16, () => mould.slab(ink, [archway(10, 10)], -2, 4, 1));
        for (const [x, y, z, turn] of [[-26, 14, 52, 0.4], [28, 8, 38, 2.4], [14, 24, 60, 1.2]]) mould.within(placed(moved(x, y, z), spun(turn), sized(1.15)), () => {
            mould.ball({ kind: "enamel", colour: "#f1b832" }, 0, 0, 0, 5, 3.4, 3.4);
            for (const band of [-1.6, 1.4]) mould.within(moved(band, 0, 0), () => mould.ball(ink, 0, 0, 0, 0.9, 3.5, 3.5));
            for (const side of [-1, 1]) mould.within(placed(moved(0.6, side * 2.6, 3.4), spun(side * 0.6)), () => mould.ball({ kind: "paper", colour: "#e6eef2" }, 0, side * 2, 0, 2.6, 4, 0.7));
        });
    });

const patchOfGreens = (toys: Diorama, x: number, y: number, z: number, random: Random): void => {
    const { loose } = toys;
    loose.box(soil, x, y, z - 3, 128, 74, 8, 4);
    for (const [across, down, wide, deep] of [[0, 38, 138, 8], [0, -38, 138, 8], [66, 0, 8, 74], [-66, 0, 8, 74]]) loose.box({ ...plank, along: wide > deep ? 0 : 1 }, x + across, y + down, z - 4, wide, deep, 12, 2);
    for (let row = 0; row < 3; row++)
        for (let place = 0; place < 5; place++) {
            const [atX, atY] = [x - 50 + place * 25 + between(random, -2, 2), y - 20 + row * 21];
            if (row === 0 && place > 0 && place < 4) continue;
            if (row === 1) toys.put(cabbage(place), atX, atY, { z: z + 5, size: between(random, 1.5, 1.8), tint: place % 2 ? "#a9d08a" : "#c2a3cf" });
            else if (place % 2) toys.put(pumpkin(place % 3), atX, atY, { z: z + 4, size: between(random, 1.2, 1.5), turn: random() * 3 });
            else for (let green = 0; green < 5; green++) blade(loose, { kind: "foliage", colour: "#6fae4c" }, atX, atY, z + 4, green * 1.3, 8, 13, 2);
        }
    toys.put(scarecrow(), x + 2, y - 22, { z: z + 3, size: 1.75, turn: 0.1 });
};

export const topiary = (variant: number): Mould =>
    model(`topiary${variant % 3}`, (mould) => {
        const clipped = (x: number, z: number, reach: number, light: number) => mould.blob({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light})`, tint: 1 }, x, 0, z, reach, reach, reach, 0.16, z, 3, 26);
        pot(mould, 18, 24);
        mould.tube(timber, [[0, 0, 20], [0, 0, 44]], 2.6, 7);
        if (variant % 3 === 0) for (const [z, reach, light] of [[46, 20, 226], [74, 14, 240], [93, 9, 252]]) clipped(0, z, reach, light);
        else if (variant % 3 === 1) {
            for (let step = 0; step < 26; step++) clipped(Math.cos(step * 0.62) * (13 - step * 0.42), 30 + step * 2.9, 10.4 - step * 0.28, 216 + step);
            clipped(0, 108, 4.4, 252);
        } else {
            clipped(0, 50, 19, 230);
            clipped(13, 68, 9.4, 246);
            for (const side of [-1, 1]) mould.within(placed(moved(-15, side * 4, 58), spun(side * 0.3), spun(0.7, 1)), () => mould.ball({ kind: "foliage", colour: "#e6e6e6", tint: 1 }, -5, 0, 0, 15, 4, 5));
            mould.lathe({ kind: "clay", colour: "#e6a23c" }, 22, 0, 66, eased([[0, 0], [3, 0], [0.4, 3]], 0.5), 10);
            mould.ball(ink, 17, 7.4, 70, 1.7);
        }
    });

export const sunflower = (variant: number): Mould =>
    model(`sunflower${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const high = [74, 88, 62][kind];
        const bend = [4, -5, 3][kind];
        mould.tube(stem, curve([0, 0, -2], [bend, 0, high * 0.6], [0, 0, high]), 2.3, 8);
        for (let side = 0; side < 4; side++) mould.within(placed(moved(0, 0, 18 + side * 11), spun(side * 2.7 + kind), moved(10, 0, 0), spun(-0.3, 1)), () => mould.ball(leaf, 0, 0, 0, 11, 6, 1.4));
        mould.within(placed(moved(0, 4, high), spun(-0.86, 0), spun(bend * 0.05, 1)), () => {
            petalled(mould, { kind: "clay", colour: "#f2b233" }, 15, 14, 0, 7, 3.2, 1.4, 0.1);
            petalled(mould, { kind: "clay", colour: "#f7c851" }, 13, 11.4, 1.6, 6, 2.9, 1.3, 0.16, 0.2);
            mould.lathe({ kind: "sand", colour: "#6b4028" }, 0, 0, -2, eased([[0, 0], [10, 0], [10, 4], [5, 6.4], [0, 6]], [0, 1, 3, 2, 0]), 26);
        });
    });

export const stump = (variant: number): Mould =>
    model(`stump${variant % 2}`, (mould) => {
        mould.lathe({ kind: "wood", colour: "#8a5f3d", along: 2 }, 0, 0, -2, eased([[0, 0], [25, 0], [19, 9], [18, 25], [0, 26]], [0, 3, 8, 2.4, 0], 5), 30);
        for (let root = 0; root < 5; root++) mould.tube({ kind: "wood", colour: "#8a5f3d" }, curve([Math.cos(root * 1.3) * 15, Math.sin(root * 1.3) * 15, 8], [Math.cos(root * 1.3) * 25, Math.sin(root * 1.3) * 25, 3], [Math.cos(root * 1.3) * 33, Math.sin(root * 1.3) * 33, -3], 5), (share) => 6 - 4 * share, 8);
        for (const [reach, colour] of [[16.4, "#dcb27e"], [12, "#cfa06a"], [8, "#dcb27e"], [4, "#c4935c"]] as const) mould.lathe({ kind: "clay", colour }, 0, 0, 23.6 + (16.4 - reach) * 0.03, eased([[0, 1], [reach, 1], [reach, 0]], 0.4), 28);
        if (variant % 2) {
            for (const [x, y, z, size] of [[21, 9, 1, 0.62], [28, 3, 0, 0.46], [15, 15, 2, 0.5]]) mould.within(placed(moved(x, y, z), sized(size)), () => {
                mould.lathe({ kind: "clay", colour: "#efe1c6" }, 0, 0, 0, eased([[0, 0], [6, 0], [4.4, 14], [0, 15]], 1.4), 14);
                mould.lathe({ kind: "enamel", colour: "#d8823c" }, 0, 0, 12, eased([[0, 0], [15, 0], [14, 5], [7, 12], [0, 13]], [0, 2, 5, 6, 0], 5), 22);
            });
            return;
        }
        mould.within(placed(moved(3, 1, 24), spun(0.5), spun(0.42, 1)), () => {
            mould.tube({ kind: "wood", colour: "#c49258", along: 2 }, [[0, 0, 3], [0, 0, 48]], 2.2, 8);
            mould.within(moved(0, 0, 0), () => mould.slab({ kind: "metal", colour: "#aeb6bd" }, [[[-16, -4], [3, -4], [3, 4], [-16, 7], [-19, 0]]], -2, 5, 1.8));
        });
    });

export const bench = (variant: number): Mould =>
    model(`bench${variant % 2}`, (mould) => {
        const wood: Skin = { kind: "painted", colour: "#ffffff", tint: 1 };
        for (const side of [-1, 1]) {
            mould.box(iron, side * 34, 8, 0, 5, 5, 19, 1.4);
            mould.box(iron, side * 34, -11, 0, 5, 5, 45, 1.4);
            mould.box(iron, side * 34, 0, 26, 5, 26, 4, 1.4);
        }
        for (let slat = 0; slat < 4; slat++) mould.box(wood, 0, -8 + slat * 6.4, 18, 80, 5.4, 3.6, 1.4);
        for (let slat = 0; slat < 3; slat++) mould.box(wood, 0, -12.4, 26 + slat * 8, 80, 3.6, 6.6, 1.4);
        if (variant % 2) mould.within(placed(moved(-19, -4, 22), spun(-0.35, 0), spun(0.2)), () => mould.box({ kind: "cloth", colour: "#e0a03c" }, 0, 0, 0, 23, 21, 9, 4.4));
        else {
            mould.lathe({ kind: "cloth", colour: "#dfb866" }, 20, 1, 21.4, eased([[0, 0], [15, 0], [14.6, 1.6], [8, 2.2], [7, 9], [0, 10]], [0, 0.8, 0.8, 1, 3, 0]), 28);
            mould.lathe({ kind: "cloth", colour: "#cf5247" }, 20, 1, 23.4, eased([[7, 0], [8.4, 0.6], [8, 3.4], [6.6, 3.4]], 0.6), 28);
        }
    });

export const barrow = (variant: number): Mould =>
    model(`barrow${variant % 2}`, (mould) => {
        const tray: Skin = { kind: "painted", colour: "#ffffff", tint: 1 };
        mould.within(placed(moved(36, 0, 11), spun(Math.PI / 2, 0)), () => {
            mould.lathe({ kind: "clay", colour: "#3f3c40" }, 0, 0, -3, eased([[7, 0], [11, 0], [11, 6], [7, 6]], 2.4), 26);
            mould.lathe({ kind: "metal", colour: "#c9ccd0" }, 0, 0, -2, eased([[0, 0], [8, 0], [8, 4], [0, 4]], 1), 20);
        });
        for (const side of [-1, 1]) {
            mould.tube(timber, [[36, side * 5, 11], [-14, side * 14, 17], [-46, side * 17, 28]], 2.3, 8);
            mould.tube(iron, [[-14, side * 13, 16], [-19, side * 15, 0]], 1.9, 7);
        }
        const wall: Flat[][] = [[[-22, -17], [22, -17], [22, 17], [-22, 17]]];
        mould.slab(tray, wall, 15, 3, 1);
        for (const [x, y, wide, deep, turn, axis] of [[25, 0, 3, 36, 0.5, 1], [-24, 0, 3, 36, -0.3, 1], [0, 19, 50, 3, -0.36, 0], [0, -19, 50, 3, 0.36, 0]] as const) mould.within(placed(moved(x, y, 16), spun(turn, axis)), () => mould.box(tray, 0, 0, 0, wide, deep, 17, 1.2));
        mould.blob(soil, 0, 0, 23, 24, 18, 8, 0.2, 1, 1.6, 22);
        if (variant % 2) for (const [x, y, size] of [[-10, 2, 1.25], [10, -4, 1.4], [6, 8, 1]]) mould.within(placed(moved(x, y, 27), sized(size)), () => {
            for (let rib = 0; rib < 8; rib++) mould.within(spun((rib / 8) * whole), () => mould.ball({ kind: "clay", colour: rib % 2 ? "#e98428" : "#da7420" }, 3, 0, 4, 3.8, 2.8, 4.6));
            mould.tube(stem, [[0, 0, 7], [1.6, 0, 12]], 1.1, 6);
        });
        else
            for (let clump = 0; clump < 9; clump++) {
                const [x, y] = [Math.cos(clump * 2.4) * Math.sqrt(clump) * 7, Math.sin(clump * 2.4) * Math.sqrt(clump) * 4.6];
                mould.blob(leaf, x, y, 30, 7, 6, 5.4, 0.5, clump, 2.2, 12);
                mould.within(moved(x, y, 36), () => {
                    petalled(mould, { kind: "clay", colour: petals[(clump * 3) % petals.length] }, 5, 3.4, 0, 3, 2.3, 1.2, 0.2);
                    mould.ball({ kind: "clay", colour: "#f3cf57" }, 0, 0, 0.8, 1.8);
                });
            }
    });

export const birdhouse = (variant: number): Mould =>
    model(`birdhouse${variant % 3}`, (mould) => {
        const high = [58, 70, 48][variant % 3];
        mould.box(timber, 0, 0, -3, 6, 6, high + 4, 1.4);
        mould.within(moved(0, 0, high), () => {
            mould.box(plank, 0, 3, -3, 34, 34, 4, 1.4);
            walled(mould, 25, 22, 20, 13, { kind: "painted", colour: "#ffffff", tint: 1 });
            roofed(mould, 25, 22, 20, 13, { kind: "painted", colour: "#ffffff", tint: 2 }, 3, 5);
            facade(mould, 0, 11, 13, () => mould.lathe(ink, 0, 0, -1, eased([[0, 0], [5, 0], [5, 2.4], [0, 2.4]], 0.8), 20));
            mould.tube(timber, [[0, 11, 5], [0, 19, 5]], 1.2, 6);
            if (variant % 3 === 1) return;
            const [x, y, z] = variant % 3 ? [0, 0, 38] : [10, 15, 4];
            mould.blob({ kind: "clay", colour: "#d8573f" }, x, y, z, 6, 4.6, 5, 0.06, 1, 1.2, 14);
            mould.ball({ kind: "clay", colour: "#d8573f" }, x + 4, y + 0.6, z + 5, 3.6);
            mould.tube({ kind: "clay", colour: "#8f4634" }, [[x - 4, y, z], [x - 12, y, z + 2]], (share) => 2.6 - share, 6);
            mould.lathe({ kind: "clay", colour: "#f0ae3c" }, x + 7.4, y + 1, z + 4, eased([[0, 0], [1.6, 0], [0.3, 2.6]], 0.3), 8);
            mould.ball(ink, x + 5.4, y + 3.6, z + 6, 0.9);
        });
    });

export const roseBush = (variant: number): Mould =>
    model(`roseBush${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const clumps = 9;
        for (let clump = 0; clump < clumps; clump++) {
            const [turn, out] = [clump * 2.4 + kind, Math.sqrt((clump + 0.4) / clumps) * [23, 28, 19][kind]];
            const up = [18, 13, 24][kind] - out * 0.28;
            mould.blob({ kind: "foliage", colour: of(["#7dae4f", "#6a9c48", "#8fbc5a"], clump) }, Math.cos(turn) * out, Math.sin(turn) * out * 0.8, up, 13, 12, 11.4, 0.42, clump + kind * 3, 2.2, 20);
            for (let rose = 0; rose < 2; rose++) {
                const way = turn + rose * 1.7 + 0.4;
                mould.within(placed(moved(Math.cos(turn) * out + Math.cos(way) * 7, Math.sin(turn) * out * 0.8 + Math.sin(way) * 6 + 3, up + 9.4 - rose * 2)), () => {
                    mould.blob(petal, 0, 0, 0, 4.4, 4.4, 3.6, 0.4, rose + clump, 3, 12);
                    mould.ball({ ...petal, colour: "#d9d9d9" }, 0.6, 1, 2.6, 2);
                });
            }
        }
    });

export const mallard = (variant: number): Mould =>
    model(`mallard${variant % 2}`, (mould) => {
        const isHen = variant % 2 === 1;
        const body: Skin = { kind: "clay", colour: isHen ? "#a97a50" : "#c9c0b2" };
        mould.blob(body, 0, 0, 5, 19, 11, 8.4, 0.06, 2, 1.2, 28);
        for (const side of [-1, 1]) mould.ball({ kind: "clay", colour: isHen ? "#8a5f3e" : "#8f7f70" }, -3, side * 8.6, 7.4, 12, 3.4, 5);
        mould.tube(body, [[-15, 0, 7], [-24, 0, 13]], (share) => 4.6 - 3.4 * share, 9);
        mould.ball({ kind: "clay", colour: isHen ? "#8a5f3e" : "#6b4634" }, 12, 0, 7, 8, 8, 7);
        mould.lathe({ kind: "clay", colour: isHen ? "#a97a50" : "#f0e8da" }, 13, 0, 11.4, eased([[0, 0], [5.6, 0], [5, 3], [0, 3]], 1), 16);
        mould.ball({ kind: "enamel", colour: isHen ? "#8a5f3e" : "#2f7a55" }, 14.4, 0, 19, 7);
        mould.within(placed(moved(21.4, 0, 17.6), spun(0.1, 1)), () => mould.ball({ kind: "clay", colour: "#eba93a" }, 0, 0, 0, 5.4, 3, 1.4));
        for (const side of [-1, 1]) mould.ball(ink, 17, side * 5, 21, 1.3);
    });
export const duckling = (): Mould =>
    model("duckling", (mould) => {
        const down: Skin = { kind: "cotton", colour: "#f0cb58" };
        mould.blob(down, 0, 0, 3.4, 8, 5.4, 4.6, 0.1, 1, 2, 18);
        mould.ball(down, 5.4, 0, 10, 4.4);
        mould.ball({ kind: "clay", colour: "#e98f35" }, 10, 0, 9.4, 2.4, 1.6, 0.9);
        for (const side of [-1, 1]) mould.ball(ink, 7.4, side * 3.2, 11.2, 0.8);
    });

const wall = (toys: Diorama, { course, random }: { course: Parameters<Land["lay"]>[1]["course"]; random: Random }, ground: Parameters<Land["lay"]>[2]): void => {
    const lay = (x: number, y: number, z: number, size: number, turn: number, place: number) => toys.put(fieldstone(place), x, y, { z, size, turn: turn + between(random, -0.12, 0.12), tint: of(stones, place * 3 + Math.floor(random() * 2)) });
    layRing(toys, ground, course, [43, 7, 3], { ...soil, colour: "#6f5a49" }, -drop - 8, drop + 2, 2);
    layRing(toys, ground, course, [36, 5, 3], soil, -7, 6, 3);
    for (const [grown, z] of [[43, -33], [43.5, -21]]) for (const loop of ground.outline(grown, 7, 3).flat()) along(closed(loop), () => between(random, 19, 27), (x, y, turn, place) => {
        if (Math.cos(turn) < 0.94 || Math.abs(turn) < 1) lay(x, y, z, between(random, 1, 1.25), turn, place);
    });
    for (const loop of ground.outline(43, 7, 3).flat()) along(closed(loop), () => between(random, 20, 29), (x, y, turn, place) => {
        lay(x, y, -9, between(random, 0.95, 1.3), turn, place);
        if (place % 13 === 4) toys.put(tuft(), x, y + 8, { z: -5, size: 1, tint: "#86b552" });
    });
};

const pond = (toys: Diorama, { heightAt, farAt, reachAt }: Parameters<Land["lay"]>[2], lake: Point & { wide: number; high: number }, random: Random): void => {
    const { loose } = toys;
    const { x, y, wide, high } = lake;
    const level = -drop - 8;
    layWater(toys, reachAt, lake, ["#3a8fae", "#4fabc0", "#7ac8cb", "#b4e0cc"], level, "water", 1.02);
    const at = (turn: number, share: number): Flat => [x + Math.cos(turn) * share * reachAt(turn) * wide, y + Math.sin(turn) * share * reachAt(turn) * high];
    const jetty = x > 960 ? 2.7 : 0.45;
    const [endX, endY] = at(jetty, 1.12);
    loose.within(placed(moved(endX, endY, level + 9), spun(jetty + Math.PI)), () => {
        for (let board = 0; board < 8; board++) loose.box({ kind: "wood", colour: board % 2 ? "#bf935f" : "#cda673", along: 1 }, board * 9.6, 0, 0, 8.8, 32 + (board % 3) * 2, 3.6, 1.2);
        for (const [across, side] of [[4, -1], [4, 1], [40, -1], [40, 1], [68, -1], [68, 1]]) loose.post(timber, across, side * 15, -14, 3.4, 24, 1.2);
    });
    const [boatX, boatY] = at(jetty + 0.95, 0.62);
    toys.put(boat(false), boatX, boatY, { z: level + 2, size: 1.15, turn: jetty + 1.9, tint: "#cf5b46" });
    for (let pad = 0; pad < 13; pad++) {
        const [padX, padY] = at(jetty + 2.3 + pad * 0.34, between(random, 0.5, 0.9));
        toys.put(lily(pad), padX, padY, { z: level, size: between(random, 0.8, 1.35), turn: random() * 6, tint: of(["#7db45a", "#66a457", "#93c465"], pad), other: of(["#ee9fbb", "#f2e6d8", "#f3c65c"], pad) });
    }
    const [duckX, duckY] = at(jetty + 3.4, 0.3);
    toys.put(mallard(0), duckX, duckY, { z: level - 1, size: 1.15, turn: 0.5 });
    toys.put(mallard(1), duckX - 40, duckY - 14, { z: level - 1, size: 1.02, turn: 0.2 });
    for (let young = 0; young < 4; young++) toys.put(duckling(), duckX - 74 - young * 19, duckY - 16 + Math.sin(young * 1.6) * 6, { z: level, size: 1.05, turn: 0.2 - young * 0.12 });
    for (let turn = 0.1, place = 0; turn < whole; turn += random() < 0.3 ? between(random, 0.34, 0.6) : between(random, 0.08, 0.2), place++) {
        const [stoneX, stoneY] = at(turn, between(random, 1.02, 1.16));
        if (farAt(stoneX, stoneY) < 52 || Math.abs(turn - jetty) < 0.28) continue;
        if (place % 4 === 2) toys.put(reed(place), stoneX, stoneY, { z: level - 2, size: between(random, 0.95, 1.35), turn: random() * 6 });
        else toys.put(rock(place % 4), stoneX, stoneY, { z: heightAt(stoneX, stoneY) - 2, size: between(random, 0.34, 0.8), turn, tint: of(stones, place) });
    }
};

const grown = (toys: Diorama, x: number, y: number, z: number, size: number, tint: string, fruits: string | null, variant: number, random: Random): void => {
    toys.put(oak(variant), x, y, { z, size, turn: random() * 6, tint });
    if (fruits) for (let fruit = 0; fruit < 9; fruit++) {
        const [turn, up] = [0.3 + fruit * 0.31, 38 + 22 * luck(variant + 2, fruit)];
        const out = 27 * Math.sqrt(Math.max(0.2, 1 - ((up - 48) / 22) ** 2));
        toys.loose.ball({ kind: "enamel", colour: fruits }, x + Math.cos(turn) * out * size, y + Math.sin(turn) * out * 0.92 * size * toys.squash, z + up * size * toys.squash, 3.6 * size);
    }
};
const things: readonly Thing[] = [
    ["oak", (toys, x, y, z, random, place) => grown(toys, x, y, z, between(random, 1.35, 1.75), of(leaves, place * 2 + 1), of([null, "#d9473c", null, "#eeb03c"], place), place, random)],
    ["tree", (toys, x, y, z, random, place) => {
        toys.put(tree(place), x, y, { z, size: between(random, 1.4, 1.8), turn: random() * 6, tint: of(["#8fb455", "#c9a24a", "#6fa552", "#d98f4a"], place) });
        if (place % 2) toys.put(bush(place), x + pick(random, [-40, 42]), y + 10, { z, size: between(random, 0.8, 1.05), tint: of(leaves, place) });
    }],
    ["topiary", (toys, x, y, z, random, place) => toys.put(topiary(place), x, y, { z, size: between(random, 1.1, 1.3), turn: between(random, -0.3, 0.3), tint: of(["#6aa257", "#7bb057", "#5f9a58"], place) })],
    ["sunflowers", (toys, x, y, z, random, place) => {
        for (const [index, [across, down]] of [[-20, -4], [3, 5], [25, -1]].entries()) toys.put(sunflower(place + index), x + across, y + down, { z, size: between(random, 0.95, 1.2), turn: between(random, -0.35, 0.35) });
    }],
    ["roses", (toys, x, y, z, random, place) => toys.put(roseBush(place), x, y, { z, size: between(random, 1.05, 1.3), turn: random(), tint: of(["#dd5a6c", "#f0cf73", "#efe1d6", "#d880b4"], place) })],
    ["toadstools", (toys, x, y, z, random, place) => {
        const tint = of(["#d6493c", "#d98a38", "#a5633f"], place);
        toys.put(mushroom(place), x, y, { z, size: between(random, 1.6, 2), turn: random(), tint, leaning: between(random, -0.12, 0.12) });
        toys.put(mushroom(place + 1), x + pick(random, [-30, 32]), y + 9, { z, size: between(random, 0.9, 1.2), tint, leaning: between(random, -0.2, 0.2) });
        if (place % 2) toys.put(mushroom(place + 2), x + 6, y + 21, { z, size: 0.68, tint });
    }],
    ["stump", (toys, x, y, z, random, place) => toys.put(stump(place), x, y, { z, size: between(random, 1.1, 1.35), turn: between(random, -0.5, 0.5) })],
    ["bench", (toys, x, y, z, random, place) => toys.put(bench(place), x, y, { z, size: between(random, 0.98, 1.1), turn: between(random, -0.3, 0.3), tint: of(["#c08a55", "#5b8f9c", "#b9614a"], place) })],
    ["barrow", (toys, x, y, z, random, place) => toys.put(barrow(place), x, y, { z, size: between(random, 1.1, 1.25), turn: pick(random, [0.35, 2.7, -0.3]), tint: of(["#4f8f6a", "#c9563f"], place) })],
    ["birdhouse", (toys, x, y, z, random, place) => {
        toys.put(birdhouse(place), x, y, { z, size: between(random, 1.05, 1.25), turn: between(random, -0.35, 0.35), tint: of(["#efe2cb", "#7fb0c9", "#e9b85a"], place), other: of(["#c4573c", "#4f6f8f", "#7a5a48"], place) });
        for (let tufts = 0; tufts < 3; tufts++) toys.put(tuft(), x + (tufts - 1) * 9, y + 5, { z, size: 1.1, tint: "#86b552" });
    }],
    ["rocks", (toys, x, y, z, random, place) => {
        toys.put(rock(place), x, y, { z, size: between(random, 1.3, 1.8), turn: random() * 6, tint: of(stones, place) });
        for (let flowers = 0; flowers < 4; flowers++) toys.put(bloom(place), x - 26 + flowers * 15, y + 17 + (flowers % 2) * 6, { z, size: between(random, 1.1, 1.5), tint: of(petals, place) });
    }],
    ["sheep", (toys, x, y, z, random, place) => {
        toys.put(sheep(place), x, y, { z, size: between(random, 1.7, 2), turn: pick(random, [0.3, 2.7, -0.2]) });
        if (place % 2 === 0) toys.put(sheep(place + 2), x + 40, y + 16, { z, size: 1.15, turn: 2.9 });
    }],
    ["pots", (toys, x, y, z, random, place) => {
        toys.put(potted(place), x - 8, y, { z, size: between(random, 1.05, 1.25), tint: of(petals, place * 3) });
        toys.put(potted(place + 1), x + 34, y + 9, { z, size: between(random, 0.7, 0.85), tint: of(petals, place * 3 + 2) });
    }],
];

const coat: Coat = {
    felt: ["#59b06a", "#66ba74"],
    curb: { kind: "wood", colour: "#b98550" },
    deco: (toys, line, random) =>
        along(line, () => between(random, 84, 132), (x, y, turn) => {
            hoop(toys, { kind: "clay", colour: "#6e4a2f" }, x, y, turn, 1.3, -0.6);
            for (const side of [-7, 7]) for (const end of [-6, 6]) toys.loose.ball(iron, x + Math.cos(turn) * side - Math.sin(turn) * end, y + curbDown + Math.sin(turn) * side + Math.cos(turn) * end, 9.6, 1.5, 1.5, 1);
        }),
    pond: ["#a5dcd2", "#58b2c6", "#3687a8"],
    bank: { kind: "stone", colour: "#b3a793" },
    pebbles: (toys, x, y, random, place) => (place % 5 === 3 ? toys.put(reed(place), x, y, { z: -3, size: between(random, 0.5, 0.62) }) : toys.put(rock(place % 4), x, y, { z: -2, size: between(random, 0.36, 0.56), turn: random() * 6, tint: of(stones, place) })),
    floats: (toys, one, other, place) => {
        toys.put(lily(0), one[0], one[1], { z: -8.4, size: 0.95, turn: place, tint: "#7db45a", other: "#ee9fbb" });
        toys.put(lily(1), one[0] + 18, one[1] - 13, { z: -8.4, size: 0.7, turn: 2, tint: "#93c465" });
        if (place % 2) toys.put(mallard(0), other[0] - 4, other[1] + 2, { z: -10, size: 0.82, turn: 2.7 });
        else for (let young = 0; young < 3; young++) toys.put(duckling(), other[0] - 14 + young * 16, other[1] + 4 - young * 7, { z: -9, size: 0.94, turn: -0.4 });
    },
    sand: ["#dfbd84", "#c9a068"],
    ice: ["#8fc4d8", "#b8dde6"],
    chevron: { kind: "felt", colour: "#d6efcf" },
    tee: ({ loose }, x, y) => {
        for (let board = 0; board < 5; board++) loose.box({ kind: "wood", colour: board % 2 ? "#c1935c" : "#cfa470" }, x, y + 1 + (board - 2) * 15.3, -0.6, 76, 14.6, 3.4, 1.4);
        for (const side of [-1, 1]) for (let board = 0; board < 5; board++) loose.ball(iron, x + side * 32, y + 1 + (board - 2) * 15.3, 2.8, 1.7, 1.7, 0.9);
        loose.lathe({ kind: "painted", colour: "#f1e8d6" }, x, y + 1, 2.2, eased([[25, 0], [25, 1.2], [29, 1.2], [29, 0]], 0.6), 44);
    },
    bumper: (mould, radius) => {
        mould.lathe({ kind: "enamel", colour: "#d8432f" }, 0, 0, -1, eased([[0, 0], [radius * 0.96, 0], [radius, 5], [radius * 0.86, 14], [radius * 0.5, 21], [0, 23]], [0, 2, 5, 10, 14, 0], 6), 52);
        for (let spot = 0; spot < 10; spot++) {
            const [turn, out] = spot < 6 ? [(spot / 5) * 3.9 - 0.4, 0.74] : spot < 9 ? [((spot - 6) / 3) * whole + 0.5, 0.38] : [0, 0];
            const size = [4.6, 6, 5.2, 4][spot % 4] * (radius / 38);
            mould.ball({ kind: "clay", colour: "#f3e9d8" }, Math.cos(turn) * out * radius, Math.sin(turn) * out * radius, 22.4 - 19 * out ** 3.1, size, size, 2.2);
        }
    },
    band: { kind: "metal", colour: "#d9b25a" },
};

const meadows = Array.from({ length: 12 }, (_, step): Skin => ({ kind: "grass", colour: `rgb(${Math.round(128 + step * 3)}, ${Math.round(174 + step * 2)}, ${Math.round(78 + step * 1.4)})` }));
export const gardenLand: Land = {
    coat,
    sign: [{ kind: "wood", colour: "#a8743f" }, "#26302a"],
    basin: 26,
    relief: (x, y, seed) => 15 * lumps(x / 210, y / 160, seed) + 3 * lumps(x / 60, y / 50, seed + 4),
    lay: (toys, laid, ground) => {
        const { course, random } = laid;
        toys.blades = 5.4;
        layGround(toys, (x, y) => (ground.dipAt(x, y) > 0.12 ? { kind: "sand", colour: ground.dipAt(x, y) > 0.5 ? "#a58f63" : "#c4ab74" } : meadows[Math.round(clamp(0.5 + lumps(x / 210, y / 150, 4) * 1.4, 0, 1) * 11)]), ground.heightAt, 10);
        wall(toys, laid, ground);
        layBorder(course, ground, random, [7, 10, 15, 34], (x, y, _turn, place) => {
            const bed = Math.floor(place / 9);
            toys.put(bloom(of([0, 1, 3, 4, 2], bed * 3)), x, y, { z: -2, size: between(random, 1.05, 1.4), turn: random() * 6, tint: of(petals, bed * 5 + (place % 6 === 4 ? 2 : 0)) });
        }, 20);
        layBorder(course, ground, random, [2, 14, 24, 120], (x, y, _turn, place) => {
            if (place % 5 === 0) toys.put(bush(place), x, y, { z: -3, size: between(random, 0.5, 0.66), tint: of(leaves, place) });
            else if (place % 7 === 3) toys.put(mushroom(place), x, y, { z: -2, size: 0.5, tint: "#d6493c" });
            else toys.put(bloom(place + 1), x, y, { z: -2, size: between(random, 0.95, 1.25), tint: of(petals, place) });
        }, 31);
        if (ground.lake) pond(toys, ground, ground.lake, random);
        const { mark } = course;
        for (let step = 0; step < 7; step++) {
            const [x, y] = [mark.x + Math.sin(step * 0.8) * 16, mark.y + 146 * mark.size + step * 25];
            if (ground.farAt(x, y) < 58) break;
            toys.put(flagstone(step), x, y, { z: ground.heightAt(x, y), size: between(random, 0.95, 1.2), turn: random() * 3, tint: of(stones, step) });
        }
        for (let blossom = 0; blossom < 520; blossom++) {
            const [x, y] = [between(random, -20, 1940), between(random, 70, 1090)];
            const thick = lumps(x / 120, y / 96, 40);
            if (ground.farAt(x, y) < 56 || ground.dipAt(x, y) > 0 || thick < between(random, -0.06, 0.26)) continue;
            const z = ground.heightAt(x, y);
            if (blossom % 3) toys.put(flower(blossom), x, y, { z, size: between(random, 0.7, 1), tint: of(petals, Math.floor(lumps(x / 260, y / 220, 9) * 6 + 9)) });
            else toys.put(tuft(), x, y, { z, size: between(random, 0.8, 1.3), tint: "#8ab850" });
        }
    },
    landmark: (toys, { x, y, size }) => {
        toys.put(windmill(), x, y + 78 * size, { z: -drop, size: 1.14 * size });
        toys.top = Math.max(toys.top, 270 * size);
        for (let clump = 0; clump < 13; clump++) {
            const turn = 0.28 + clump * 0.215;
            if (Math.abs(turn - 1.57) < 0.42) continue;
            toys.put(bloom(clump), x + Math.cos(turn) * 91 * size, y + (78 + Math.sin(turn) * 71) * size, { z: -drop, size: 1.5 * size, tint: petals[(clump * 3) % petals.length] });
        }
    },
    corner: greenhouseCan,
    singles: [(toys, x, y, z) => toys.put(gnome(), x, y, { z, size: 1.45, turn: 0.2 }), (toys, x, y, z, random) => patchOfGreens(toys, x, y - 8, z, random), (toys, x, y, z) => toys.put(beehive(), x, y, { z, size: 1.3, turn: -0.2 })],
    things,
};

export const wingPhases = 6;
export const butterfly = (tone: string, phase: number): Build => (toys) =>
    toys.facing(0, 0, 0, () => {
        const { loose } = toys;
        const open = 0.15 + 1.05 * Math.sin(((phase + 0.5) / wingPhases) * (Math.PI / 2));
        for (const side of [-1, 1])
            loose.within(placed(spun(side * (Math.PI / 2 - open * 1.25), 1), sized(side, 1, 1)), () => {
                loose.within(spun(-0.5), () => loose.ball({ kind: "paper", colour: tone }, 8.4, -1, 0, 8, 5.6, 1));
                loose.within(spun(0.6), () => loose.ball({ kind: "paper", colour: tone }, 6.6, 1, 0, 6, 4.6, 1));
                loose.ball(ink, 10.4, -6, 0.8, 1.7, 1.5, 0.8);
            });
        loose.tube(ink, [[0, -7, 1], [0, 8, 1]], (share) => 1.8 - share * 0.8, 7);
    });

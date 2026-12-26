import type { Point, Random } from "../Contract.ts";
import { apart, mix } from "../Geometry.ts";
import { between, pick } from "../Random.ts";
import type { Diorama } from "./Diorama.ts";
import type { Coat, Ground, Lake, Land, Thing } from "./GolfCourse.ts";
import { along, closed, curbDown, drop, hoop, layBorder, layGround, layRing, of } from "./GolfCourse.ts";
import { barrel, crate, stall, well } from "./IsleModels.ts";
import { bush, curve, model, oak, rock, roofed, tuft, walled } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { archway, brass, facade, ink, iron, lily, luck, plank, timber, whole } from "./Props.ts";
import type { Build } from "./Toys.ts";

const stones = ["#c6b9a2", "#b9ad98", "#cfc3ad", "#ada18e", "#bfb2a0"] as const;
const royal = "#3d6da8";
const crimson = "#c8413f";
const ivory: Skin = { kind: "clay", colour: "#efe5d2" };
const leaf: Skin = { kind: "foliage", colour: "#6d9f4c" };
const steel: Skin = { kind: "metal", colour: "#b9c1c9" };
const straw: Skin = { kind: "cloth", colour: "#dcb159" };

const ashlar = (variant: number): Mould => model(`ashlar${variant % 4}`, (mould) => mould.box({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, 0, [24, 20, 28, 17][variant % 4], 15, 13, 2.6));

const slated = (mould: Mould, x: number, y: number, z: number, reach: number, high: number, tones: readonly [string, string]): void => {
    const rows = 6;
    for (let row = 0; row < rows; row++) {
        const at = (share: number) => reach * (1 - share) ** 1.12 * (1 + 0.16 * (1 - share) ** 4);
        const [low, top] = [at(row / rows), at((row + 1) / rows)];
        mould.lathe({ kind: "painted", colour: tones[row % 2] }, x, y, z + (row * high) / rows, eased([[0, 0], [low + 1.6, 0], [low + 1.2, 2.2], [top + 0.4, high / rows + 1.6], [0, high / rows + 1.6]], [0, 0.9, 1.4, 0.8, 0]), 32);
    }
    mould.ball(brass, x, y, z + high + 3, 3.6);
};
const merlons = (mould: Mould, x: number, y: number, z: number, reach: number, count: number, size: number): void => {
    for (let tooth = 0; tooth < count; tooth++) {
        const turn = ((tooth + 0.5) / count) * whole;
        mould.within(placed(moved(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach, z), spun(turn)), () => mould.box({ kind: "stone", colour: "#d3c6ad" }, 0, 0, 0, size * 0.72, ((whole * reach) / count) * 0.56, size, 1.6));
    }
};
const lancet = (mould: Mould, x: number, y: number, z: number, wide: number, high: number, turn = 0): void =>
    facade(mould, x, y, z, () => {
        mould.slab({ kind: "stone", colour: "#e4d9c3" }, [archway(wide + 5, high + 3)], -3, 5, 1.2);
        mould.slab({ kind: "glow", colour: "#ffd27c", glow: 0.34 }, [archway(wide, high)], -1, 4, 0.5);
        mould.box(ink, 0, -high * 0.5, 2.4, 1.2, high * 0.94, 1, 0.3);
    }, turn);
const turret = (mould: Mould, x: number, y: number, reach: number, high: number, cone: number, seed: number): void => {
    const wall: Skin = { kind: "stone", colour: "#d6c9b0" };
    mould.lathe(wall, x, y, -6, eased([[0, 0], [reach * 1.2, 0], [reach * 1.04, 16], [reach * 0.94, high - 10], [reach * 1.2, high], [reach * 1.2, high + 9], [0, high + 9]], [0, 2, 8, 4, 2, 1.4, 0], 4), 40);
    for (let block = 0; block < 11; block++) {
        const turn = 0.12 + luck(seed, block) * 2.9;
        const up = 10 + luck(seed + 3, block) * (high - 34);
        const out = mix(reach * 1.04, reach * 0.94, up / high);
        mould.within(placed(moved(x + Math.cos(turn) * out, y + Math.sin(turn) * out, up), spun(turn)), () => mould.box({ kind: "stone", colour: of(["#bcae95", "#e4d9c4", "#c9bba0"], block) }, 0, 0, 0, 3, 9.6 + 3 * luck(seed, block + 20), 6, 1.4));
    }
    if (cone) slated(mould, x, y, high + 2, reach * 1.32, cone, [royal, "#4a7db8"]);
    else merlons(mould, x, y, high + 2, reach * 1.06, 8, 9);
};
export const castle = (): Mould =>
    model("golfCastle", (mould) => {
        const wall: Skin = { kind: "stone", colour: "#cfc2a8" };
        const curtain = (fromX: number, fromY: number, toX: number, toY: number, high: number) => {
            const long = Math.hypot(toX - fromX, toY - fromY);
            mould.within(placed(moved((fromX + toX) / 2, (fromY + toY) / 2), spun(Math.atan2(toY - fromY, toX - fromX))), () => {
                mould.box(wall, 0, 0, -8, long, 15, high + 8, 1.6);
                for (let tooth = 0; tooth < Math.floor(long / 13); tooth++) mould.box(wall, -long / 2 + 9 + tooth * 13, 3.6, high - 1, 8, 7, 9.4, 1.4);
                for (let block = 0; block < long / 9; block++) mould.box({ kind: "stone", colour: of(["#bdaf96", "#e0d5bf"], block) }, (luck(long, block) - 0.5) * (long - 14), 7.4, 4 + luck(long + 1, block) * (high - 18), 10, 1.8, 6, 0.8);
            });
        };
        mould.box({ kind: "sand", colour: "#bfae8a" }, 0, 0, -8, 226, 104, 9, 3);
        curtain(-104, -44, 104, -44, 66);
        curtain(-104, -40, -104, 44, 58);
        curtain(104, -40, 104, 44, 58);
        turret(mould, -96, -46, 23, 118, 58, 1);
        turret(mould, 98, -46, 21, 138, 62, 2);
        mould.within(moved(-52, -6), () => {
            walled(mould, 46, 40, 40, 26, { kind: "clay", colour: "#e8d8ba" });
            roofed(mould, 46, 40, 40, 26, { kind: "painted", colour: "#c5603f" }, 5, 5);
        });
        mould.within(placed(moved(56, -10), spun(Math.PI / 2)), () => {
            walled(mould, 40, 48, 34, 24, { kind: "clay", colour: "#e4d2b2" });
            roofed(mould, 40, 48, 34, 24, { kind: "painted", colour: "#bb5638" }, 5, 5);
        });
        turret(mould, 2, -34, 36, 168, 84, 3);
        for (const [x, z] of [[-13, 118], [17, 118], [2, 84]]) lancet(mould, x, 1.6 - Math.abs(x - 2) * 0.26, z, 8, 20, (2 - x) * 0.028);
        curtain(-104, 44, -30, 44, 50);
        curtain(30, 44, 104, 44, 50);
        turret(mould, -108, 46, 24, 82, 52, 4);
        turret(mould, 108, 46, 24, 76, 50, 5);
        turret(mould, -31, 50, 19, 98, 46, 6);
        turret(mould, 31, 50, 19, 98, 46, 7);
        for (const [x, z] of [[-108, 44], [108, 40], [-31, 62], [31, 62]]) lancet(mould, x, x * x > 9000 ? 69 : 68, z, 6, 15);
        mould.box(wall, 0, 48, -8, 48, 26, 84, 1.8);
        for (let tooth = 0; tooth < 4; tooth++) mould.box(wall, -15 + tooth * 10, 58, 74, 6.4, 6, 9, 1.4);
        facade(mould, 0, 61, 0, () => {
            mould.slab({ kind: "stone", colour: "#e8ddc8" }, [archway(42, 56)], -3, 5, 1.4);
            mould.slab({ kind: "clay", colour: "#3a3032" }, [archway(32, 50)], -1, 4, 0.6);
            for (const x of [-10, -3.4, 3.4, 10]) mould.box(iron, x, -47 + Math.abs(x) * 0.7, 2.8, 2, 28, 1.8, 0.7);
            for (const up of [26, 36]) mould.box(iron, 0, -up, 3, 28, 2, 1.8, 0.7);
            mould.slab({ kind: "enamel", colour: crimson }, [[[-9, -76], [9, -76], [9, -66], [0, -57], [-9, -66]]], 1, 3, 1);
            mould.lathe(brass, 0, -69, 3, eased([[0, 0], [4, 0], [4, 1.8], [0, 1.8]], 0.7), 18);
        });
        for (let board = 0; board < 6; board++) mould.box({ kind: "wood", colour: board % 2 ? "#b1804c" : "#bf8e58" }, 0, 68 + board * 7.6, -5, 38, 6.8, 5, 1.2);
        for (const side of [-1, 1]) {
            for (let link = 0; link < 7; link++) mould.ball(iron, side * 18, 64 + link * 6.6, 42 - link * 6, 1.8);
            mould.box({ kind: "stone", colour: "#b4a68e" }, side * 58, 82, -8, 17, 17, 16, 2.4);
            mould.lathe(iron, side * 58, 82, 8, eased([[0, 0], [4, 0], [3, 12], [10, 19], [10.6, 23], [0, 20]], [0, 1, 3, 2, 1, 0]), 20);
        }
        for (let vine = 0; vine < 22; vine++) mould.blob({ ...leaf, colour: vine % 2 ? "#7aab54" : "#659647" }, -88 + (vine % 6) * 8 + 4 * luck(1, vine), 53 + luck(2, vine) * 2, 2 + vine * 2, 8, 5, 7.4, 0.6, vine, 2.4, 13);
        for (const [x, y, reach] of [[-74, 62, 12], [84, 63, 11], [70, 66, 8]]) mould.blob(leaf, x, y, reach * 0.6, reach, reach * 0.9, reach * 0.9, 0.4, x, 2.2, 18);
    });
export const pennantPhases = 14;
export const pennant = (phase: number): Build => ({ loose }) => {
    loose.tube(timber, [[0, 0, -6], [0, 0, 44]], 1.9, 8);
    loose.ball(brass, 0, 0, 46, 3.6);
    const beat = (phase / pennantPhases) * whole;
    loose.sheet({ kind: "cloth", colour: crimson }, 20, 7, (across, down) => {
        const wave = Math.sin(beat - across * 5) * 5 * Math.min(1, across * 1.6);
        return [1 + across * 46, -wave * 0.5, 43 - down * 23 * (1 - across * 0.72) - across * 9 + wave];
    });
    loose.sheet({ kind: "cloth", colour: "#f0c65a" }, 20, 3, (across, down) => {
        const wave = Math.sin(beat - across * 5) * 5 * Math.min(1, across * 1.6);
        return [1 + across * 46, 0.8 - wave * 0.5, 43 - (0.4 + down * 0.22) * 23 * (1 - across * 0.72) - across * 9 + wave];
    });
};
export const flamePhases = 10;
export const torchFlame = (phase: number): Build => ({ loose }) => {
    const beat = (phase / flamePhases) * whole;
    for (const [reach, high, colour, glow, seed] of [[8.4, 30, "#ee7a26", 0.5, 0], [5.4, 20, "#ffbe3f", 0.8, 1.4], [2.8, 11, "#fff0b4", 1, 2.6]] as const)
        loose.within(moved(0, seed * 0.9, 0), () => {
            loose.wear({ kind: "glow", colour, glow });
            loose.weave(16, 12, (side, ring) => {
                const [turn, up] = [(side / 16) * whole, ring / 11];
                const out = reach * Math.sin(Math.min(1, up * 1.06 + 0.12) ** 0.62 * Math.PI) ** 0.9 * (1 + 0.1 * Math.sin(turn * 2 + beat + up * 5));
                const sway = Math.sin(beat - up * 3.4 + seed) * 5 * up ** 1.4;
                loose.corner(Math.cos(turn) * out + sway, Math.sin(turn) * out * 0.8, up * high * (1 + 0.08 * Math.sin(beat * 2 + seed)), Math.cos(turn), Math.sin(turn), up - 0.4);
            }, true);
        });
};

const dragon = (toys: Diorama, { x, y }: Point): void => {
    const { loose } = toys;
    const side = x > 960 ? -1 : 1;
    const hide: Skin = { kind: "clay", colour: "#4a9c82" };
    const flame: Skin = { kind: "clay", colour: "#e8913f" };
    const thickAt = (share: number) => (share < 0.42 ? mix(12.5, 25, Math.sin((share / 0.42) * (Math.PI / 2))) : 25 * (1 - ((share - 0.42) / 0.58) ** 1.5) + 2);
    const spine = Array.from({ length: 60 }, (_, step): Vec => {
        const share = step / 59;
        const turn = 2.35 + share * 5.5;
        const out = mix(70, 84, Math.min(1, share * 3)) + (share > 0.86 ? (share - 0.86) * 60 : 0);
        return [Math.cos(turn) * out, Math.sin(turn) * out * 0.94, thickAt(share) * 0.72 + (share < 0.12 ? (0.12 - share) * 110 : 0)];
    });
    loose.within(placed(moved(x + side * 4, y + 4, -drop), sized(side, toys.squash, toys.squash)), () => {
        loose.lathe({ kind: "metal", colour: "#e3b03f" }, 0, 0, -2, eased([[0, 26], [22, 22], [46, 9], [62, 0]], 16, 6), 48);
        for (let coin = 0; coin < 150; coin++) {
            const [turn, out] = [coin * 2.4, Math.sqrt((coin + 0.5) / 150) * 61];
            loose.within(placed(moved(Math.cos(turn) * out, Math.sin(turn) * out, 25 - 0.0066 * out * out + 1.4), spun(luck(1, coin) * 6), spun((luck(2, coin) - 0.5) * 1.1, 1)), () => loose.lathe({ kind: "metal", colour: coin % 4 ? "#eec055" : "#d79c33" }, 0, 0, 0, eased([[0, 0], [5.4, 0], [5.4, 1.8], [0, 1.8]], 0.6), 14));
        }
        for (const [gemX, gemY, colour, size] of [[-22, 20, "#d4455a", 7], [26, 8, "#4a86d6", 8], [4, 34, "#58b57c", 6], [14, -22, "#a068d0", 7]] as const) loose.within(placed(moved(gemX, gemY, 27 - 0.0066 * (gemX ** 2 + gemY ** 2)), spun(gemX)), () => loose.lathe({ kind: "glass", colour, glow: 0.12 }, 0, 0, -2, eased([[0, 0], [size, size * 0.8], [size * 0.6, size * 1.5], [0, size * 1.5]], 0.4), 6));
        loose.within(placed(moved(-6, -2, 27), spun(0.26, 1)), () => {
            loose.lathe(brass, 0, 0, 0, eased([[13, 0], [14, 0], [16, 13], [14.6, 13], [12.4, 1]], 0.5), 30);
            for (let point = 0; point < 6; point++) {
                const turn = (point / 6) * whole;
                loose.tube(brass, [[Math.cos(turn) * 15.2, Math.sin(turn) * 15.2, 11], [Math.cos(turn) * 16.6, Math.sin(turn) * 16.6, 21]], (share) => 3.4 - 2.4 * share, 7);
                loose.ball({ kind: "enamel", colour: point % 2 ? "#d4455a" : "#4a86d6" }, Math.cos(turn) * 16.8, Math.sin(turn) * 16.8, 22, 2.4);
            }
        });
        loose.tube(hide, spine, thickAt, 22);
        for (let plate = 0; plate < 26; plate++) {
            const place = 3 + plate * 2;
            const [atX, atY, up] = spine[place];
            const [nextX, nextY] = spine[place + 1];
            const thick = thickAt(place / 59);
            const way = Math.atan2(nextY - atY, nextX - atX);
            loose.within(placed(moved(atX, atY, up + thick * 0.86), spun(way)), () => loose.sheet(flame, 5, 5, (across, high) => [(across - 0.72) * thick * 0.8 * (1 - high) - high * thick * 0.3, 0, high * thick * 0.92]));
            loose.within(placed(moved(atX, atY, up + thick * 0.82), spun(way)), () => loose.ball(flame, 0, 0, 0, thick * 0.46, thick * 0.16, thick * 0.3));
        }
        const [neckX, neckY, neckZ] = spine[0];
        loose.within(placed(moved(neckX + 9, neckY + 9, neckZ - 2), spun(0.34), spun(0.16, 1)), () => {
            loose.blob(hide, 2, 0, 4, 21, 17, 14.4, 0.05, 1, 1.2, 28);
            loose.blob(hide, 24, 0, -1, 17, 13, 9.4, 0.05, 2, 1.2, 24);
            loose.ball({ kind: "clay", colour: "#efd9a4" }, 20, 0, -6, 18, 11, 5.4);
            for (const wing of [-1, 1]) {
                loose.ball(hide, 35, wing * 6, 5.4, 4.6, 4, 3.6);
                loose.ball(ink, 38, wing * 6.4, 7, 1.7);
                loose.tube(ink, curve([8, wing * 14.4, 10], [13, wing * 17, 6.6], [18, wing * 13.4, 9], 6), 1.2, 6);
                loose.ball(hide, 9, wing * 12, 13, 8, 4, 4);
                loose.tube(ivory, curve([-6, wing * 9, 14], [-18, wing * 13, 28], [-34, wing * 12, 28], 8), (share) => 4.4 - 3.6 * share, 9);
                loose.within(placed(moved(-9, wing * 17, 6), spun(wing * -0.5), spun(0.3, 1)), () => loose.ball(flame, -5, wing * 2, 0, 10, 4.4, 2));
            }
        });
        for (const [shoulder, long, lift] of [[0.24, 84, 40], [0.3, 70, 52]] as const) {
            const [rootX, rootY, rootZ] = spine[Math.round(shoulder * 59)];
            const tip = (rib: number): Vec => [rootX + Math.cos(-0.62 + rib * 0.5) * long * (1 - rib * 0.1), rootY + 4 + Math.sin(-0.62 + rib * 0.5) * long * 0.7, rootZ + lift - rib * 9];
            const root: Vec = [rootX, rootY, rootZ + 18];
            for (let rib = 0; rib < 4; rib++) {
                loose.tube(hide, curve(root, [(root[0] + tip(rib)[0]) / 2, (root[1] + tip(rib)[1]) / 2, tip(rib)[2] + 12], tip(rib), 7), (share) => 3.8 - 2.4 * share, 8);
                if (rib < 3) loose.sheet(flame, 7, 9, (across, out) => {
                    const scallop = 1 - 0.2 * Math.sin(across * Math.PI) * out;
                    const [one, other] = [tip(rib), tip(rib + 1)];
                    const to = (axis: 0 | 1 | 2) => mix(one[axis], other[axis], across);
                    return [mix(root[0], to(0), out * scallop), mix(root[1], to(1), out * scallop), mix(root[2], to(2), out * scallop) + Math.sin(out * Math.PI) * 6];
                });
            }
        }
        for (const [atX, atY, reach, up] of [[-6, 66, 7, 40], [2, 62, 9, 56], [-2, 58, 11, 76]]) loose.blob({ kind: "cotton", colour: "#e4e2e0" }, atX, atY, up, reach, reach * 0.9, reach * 0.86, 0.3, up, 1.8, 18);
    });
};

export const knight = (): Mould =>
    model("knight", (mould) => {
        mould.box({ kind: "stone", colour: "#b1a48d" }, 0, 0, -2, 44, 38, 9, 2.6);
        mould.box({ kind: "stone", colour: "#cabda6" }, 0, 0, 7, 36, 30, 9, 2.4);
        mould.within(moved(0, 0, 16), () => {
            for (const side of [-1, 1]) {
                mould.blob(steel, side * 7, 4, 3, 5.4, 8.6, 4, 0.04, side, 1.2, 16);
                mould.tube(steel, [[side * 6, 0, 3], [side * 6.6, 0, 14], [side * 6, 0, 26]], (share) => 5 + share, 12);
                mould.ball(steel, side * 6.6, 3, 15, 5, 5, 4);
                mould.ball(steel, side * 14, 0, 44, 7.4, 7, 6.4);
                mould.ball(steel, side * 15, 8, 31, 4.6);
            }
            mould.lathe({ kind: "cloth", colour: royal }, 0, 0, 20, eased([[0, 0], [14, 0], [11, 14], [0, 15]], [0, 2, 4, 0]), 24);
            mould.lathe(steel, 0, 0, 30, eased([[0, 0], [10, 0], [13.4, 13], [8, 20], [0, 20]], [0, 2, 6, 3, 0], 5), 28);
            mould.box(brass, 0, 12.4, 36, 8, 2, 8, 1);
            mould.lathe(steel, 0, 0, 50, eased([[0, 0], [9.4, 0], [10, 10], [6, 18], [0, 20]], [0, 2, 5, 6, 0], 5), 28);
            for (const up of [57, 60.4]) mould.box(ink, 0, 9.2, up, 13, 2.4, 1.6, 0.5);
            mould.blob({ kind: "cotton", colour: crimson }, 0, -4, 76, 4, 10, 8, 0.3, 4, 2, 16);
            for (const side of [-1, 1]) mould.tube(steel, [[side * 14, 0, 42], [side * 17, 4, 34], [side * 14, 9, 30]], 4, 10);
            mould.tube(timber, [[17, 10, -14], [17, 10, 64]], 1.8, 8);
            mould.within(placed(moved(17, 10, 64)), () => mould.lathe(steel, 0, 0, 0, eased([[0, 0], [4.4, 3], [0, 16]], [0, 0.8, 0]), 8));
            facade(mould, -15, 11, 24, () => {
                const shield: Flat[] = [[-11, -22], [11, -22], [11, -8], [6, 4], [0, 9], [-6, 4], [-11, -8]];
                mould.slab(brass, [shield.map(([x, y]): Flat => [x * 1.12, (y + 7) * 1.1 - 7])], 0, 3, 1);
                mould.slab({ kind: "enamel", colour: crimson }, [shield], 1, 3.4, 1.2);
                mould.box({ kind: "enamel", colour: "#f0e6d2" }, 0, -7, 4, 3.6, 26, 1, 0.4);
                mould.box({ kind: "enamel", colour: "#f0e6d2" }, 0, -11, 4, 20, 3.6, 1, 0.4);
            });
        });
    });

const catapult = (): Mould =>
    model("catapult", (mould) => {
        for (const side of [-1, 1]) {
            mould.box(timber, 0, side * 17, 9, 88, 6, 7, 1.4);
            for (const x of [-30, 30]) mould.within(placed(moved(x, side * 24, 12), spun(Math.PI / 2, 0)), () => {
                mould.lathe({ kind: "wood", colour: "#96683c" }, 0, 0, -3, eased([[0, 0], [12, 0], [12, 6], [0, 6]], 1.4), 28);
                mould.lathe(iron, 0, 0, -3.6, eased([[0, 0], [4, 0], [4, 7.2], [0, 7.2]], 1), 16);
            });
            mould.tube(timber, [[6, side * 17, 14], [6, side * 17, 58]], 3.4, 9);
            mould.tube(timber, [[-26, side * 17, 14], [5, side * 17, 46]], 2.4, 8);
            mould.tube(timber, [[36, side * 17, 14], [8, side * 17, 46]], 2.4, 8);
        }
        for (const x of [-38, 0, 38]) mould.box(plank, x, 0, 10, 6, 34, 5, 1.2);
        mould.tube(timber, [[6, -22, 58], [6, 22, 58]], 4, 10);
        mould.tube({ kind: "cloth", colour: "#d9bb84" }, [[6, -9, 58], [6, 9, 58]], 5.8, 12);
        mould.within(placed(moved(6, 0, 57), spun(-0.5, 1)), () => {
            mould.tube(plank, [[26, 0, 0], [-20, 0, 0], [-58, 0, 0]], (share) => 4.6 - 1.4 * share, 10);
            mould.lathe({ kind: "wood", colour: "#96683c" }, -62, 0, -4, eased([[0, 0], [9, 0], [13, 9], [11, 9], [7, 3], [0, 3]], 0.8), 24);
            mould.ball({ kind: "stone", colour: "#9c948a" }, -62, 0, 9, 9.4);
        });
        mould.box({ kind: "stone", colour: "#8f867b" }, 29, 0, 29, 15, 20, 17, 2.4);
    });

const horse = (mould: Mould, coat: string, cloth: string): void => {
    const hide: Skin = { kind: "clay", colour: coat };
    for (const [x, y, bend] of [[-15, -5, -4], [-13, 5, 5], [13, -5, 9], [15, 5, -3]]) {
        mould.tube(hide, [[x, y, 22], [x + bend, y, 11], [x + bend * 0.7, y, 1]], (share) => 4 - share * 1.2, 9);
        mould.ball(ink, x + bend * 0.7 + 1, y, 1.4, 3.2, 3, 2.2);
    }
    mould.blob(hide, 0, 0, 27, 22, 10.4, 10.4, 0.05, 1, 1.2, 24);
    mould.tube(hide, [[15, 0, 30], [23, 0, 42], [27, 0, 50]], (share) => 8 - share * 2.4, 12);
    mould.within(placed(moved(29, 0, 50), spun(0.6, 1)), () => mould.blob(hide, 5, 0, 0, 10, 5, 5.4, 0.05, 2, 1.2, 16));
    for (const side of [-1, 1]) mould.within(placed(moved(25, side * 3, 56)), () => mould.lathe(hide, 0, 0, 0, eased([[0, 0], [2, 0], [0.3, 6]], 0.4), 7));
    for (let lock = 0; lock < 6; lock++) mould.ball(ink, 14 + lock * 2, 0, 41 + lock * 3, 3.4, 2, 4);
    mould.tube(ink, curve([-21, 0, 31], [-32, 0, 28], [-31, 0, 13], 6), (share) => 3.4 - share, 8);
    for (const side of [-1, 1]) mould.sheet({ kind: "cloth", colour: cloth }, 9, 6, (across, down) => [-18 + across * 33, side * (6 + 5.4 * Math.sin(Math.min(1, down * 1.6) * (Math.PI / 2)) + down * 1.4), 37 - down * 21 - Math.abs(Math.sin(across * 12)) * down * 2.4]);
    mould.ball({ kind: "enamel", colour: "#7a4a2c" }, -1, 0, 37, 8, 6, 3.4);
};
const rider = (variant: number): Mould =>
    model(`rider${variant}`, (mould) => {
        const [coat, cloth, plume] = [["#8a5c3c", royal, "#f0c65a"], ["#d9cfc0", crimson, "#efe5d2"]][variant % 2];
        horse(mould, coat, cloth);
        mould.lathe(steel, -1, 0, 37, eased([[0, 0], [7, 0], [8, 11], [5, 17], [0, 17]], [0, 2, 4, 2, 0]), 20);
        mould.lathe(steel, -1, 0, 53, eased([[0, 0], [5.4, 0], [5.8, 6], [3.4, 11], [0, 12]], [0, 1, 3, 3, 0]), 18);
        mould.box(ink, 4, 0, 57, 2.4, 7, 1.6, 0.5);
        mould.blob({ kind: "cotton", colour: plume }, -4, 0, 68, 6, 3, 5, 0.3, 1, 2, 12);
        mould.tube(steel, [[-1, 8, 50], [6, 10, 44], [11, 9, 45]], 3, 9);
        mould.tube(steel, [[-3, 7, 38], [2, 11, 30], [1, 11, 22]], 3.4, 9);
        mould.tube({ kind: "enamel", colour: cloth }, [[-14, 10, 42], [70, 7, 50]], (share) => 2.8 - share * 1.6, 9);
        mould.ball(brass, 70, 7, 50, 2.6);
    });

const arena = (toys: Diorama, { reachAt, farAt }: Ground, { x, y, wide, high }: Lake): void => {
    const { loose } = toys;
    const at = (turn: number, share: number): Flat => [x + Math.cos(turn) * share * reachAt(turn) * wide, y + Math.sin(turn) * share * reachAt(turn) * high];
    const floor = -drop + 1.6;
    loose.slab({ kind: "sand", colour: "#d9bd8c" }, [Array.from({ length: 72 }, (_, side) => at((side / 72) * whole, 1.04))], floor - 6, 8, 3);
    for (const share of [0.82, 0.6]) for (let track = 0; track < 5; track++) {
        const from = track * 1.27 + share * 4;
        loose.tube({ kind: "sand", colour: "#c4a673" }, Array.from({ length: 9 }, (_, step): Vec => [...at(from + step * 0.09, share + 0.02 * Math.sin(step)), floor + 1.2]), (along) => 3.4 * Math.sin(Math.max(0.08, along) * Math.PI), 6);
    }
    const posts = Math.round((whole * (wide + high)) / 2 / 34);
    for (let post = 0; post < posts; post++) {
        const [from, to] = [at((post / posts) * whole, 1.04), at(((post + 1) / posts) * whole, 1.04)];
        if (farAt(...from) < 58 || farAt(...to) < 58) continue;
        loose.post({ kind: "painted", colour: post % 2 ? crimson : "#efe5d2" }, ...from, floor - 4, 3.6, 26, 1.4);
        loose.ball(brass, ...from, floor + 23, 3);
        if (post % 9 !== 4) for (const up of [8, 16]) loose.tube(plank, [[...from, floor + up], [...to, floor + up]], 2, 7);
    }
    const half = wide * 0.56;
    loose.box(timber, x, y, floor, half * 2, 5, 4, 1.4);
    for (let strip = 0; strip < 10; strip++) loose.box({ kind: "painted", colour: strip % 2 ? crimson : "#efe5d2" }, x - half + ((strip + 0.5) * half) / 5, y, floor + 3, half / 5 - 1, 4.4, 15, 1.2);
    toys.put(rider(0), x - wide * 0.4, y - high * 0.3, { z: floor + 1, size: 1.02, turn: 0.12 });
    toys.put(rider(1), x + wide * 0.36, y + high * 0.5, { z: floor + 1, size: 1.02, turn: Math.PI - 0.12 });
};

export const crocodile = (): Mould =>
    model("crocodile", (mould) => {
        const hide: Skin = { kind: "clay", colour: "#6f9a4c" };
        mould.blob(hide, -8, 0, 0, 24, 10.4, 6.4, 0.12, 1, 1.6, 26);
        mould.blob(hide, 24, 0, 1, 13, 8.4, 6, 0.06, 2, 1.2, 20);
        mould.blob(hide, 40, 0, 0, 13, 6.4, 4, 0.06, 3, 1.2, 18);
        mould.tube(hide, curve([-26, 0, 1], [-44, 3, 1], [-56, -7, 0], 8), (share) => 7 - 5.6 * share, 10);
        for (let row = 0; row < 7; row++) for (const side of [-3.4, 3.4]) mould.lathe({ ...hide, colour: "#547a3a" }, 10 - row * 7, side, 4.6 - Math.abs(row - 2.4) * 0.5, eased([[0, 0], [3, 0], [0.4, 5]], 0.4), 7);
        for (const side of [-1, 1]) {
            mould.ball(hide, 24, side * 5, 6.6, 4);
            mould.ball({ kind: "enamel", colour: "#f1e39a" }, 26, side * 5.6, 7.6, 2.6);
            mould.ball(ink, 28, side * 5.8, 8, 1.2);
            mould.ball(hide, 50, side * 2.6, 3.4, 2.2);
            for (let tooth = 0; tooth < 4; tooth++) mould.lathe(ivory, 34 + tooth * 5, side * 5.8, -1.4, eased([[0, 0], [1.5, 0], [0.2, 3.4]], 0.3), 6);
        }
    });

const tent = (variant: number): Mould =>
    model(`tent${variant % 3}`, (mould) => {
        const [reach, high, peak] = [[34, 34, 42], [28, 40, 50], [40, 30, 34]][variant % 3];
        const strips = 12;
        for (let strip = 0; strip < strips; strip++) {
            const skin: Skin = strip % 2 ? { kind: "cloth", colour: "#efe5d2" } : { kind: "cloth", colour: "#ffffff", tint: 1 };
            const turnAt = (across: number) => ((strip + across) / strips) * whole + 0.13;
            if (Math.abs(((strip + 0.5) / strips) * whole + 0.13 - Math.PI / 2) > 0.3) mould.sheet(skin, 5, 4, (across, down) => [Math.cos(turnAt(across)) * reach * (0.94 + 0.05 * down), Math.sin(turnAt(across)) * reach * (0.94 + 0.05 * down), high * (1 - down)]);
            const rimAt = (across: number) => 1.07 * reach * (1 - 0.05 * Math.sin(across * Math.PI));
            mould.sheet(skin, 7, 9, (across, down) => {
                const out = (0.028 + 0.972 * down ** 1.24) * (down < 1 ? 1.07 * reach * (1 - 0.05 * Math.sin(across * Math.PI) * down) : rimAt(across));
                return [Math.cos(turnAt(across)) * out, Math.sin(turnAt(across)) * out, high + peak * (1 - down) - 2 * Math.sin(down * Math.PI)];
            });
            mould.sheet(skin, 7, 3, (across, down) => [Math.cos(turnAt(across)) * rimAt(across), Math.sin(turnAt(across)) * rimAt(across), high - down * (3 + 5 * Math.sin(across * Math.PI))]);
        }
        mould.within(moved(0, reach * 0.72, 0), () => mould.ball(ink, 0, 0, high * 0.4, reach * 0.34, 3, high * 0.52));
        for (const side of [-1, 1]) mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 1 }, 5, 6, (across, down) => [side * (3 + across * reach * 0.3 * (0.3 + down)), reach * 0.94 + 4 * Math.sin(across * Math.PI) + down * 4, high * (1 - down)]);
        mould.tube(timber, [[0, 0, high + peak - 4], [0, 0, high + peak + 18]], 1.4, 7);
        mould.sheet({ kind: "cloth", colour: "#f0c65a" }, 9, 3, (across, down) => [across * 20, Math.sin(across * 5) * 2, high + peak + 17 - down * 9 * (1 - across) - across * 4]);
        for (let rope = 0; rope < 6; rope++) {
            const turn = ((rope + 2) / 6) * whole;
            mould.tube({ kind: "cloth", colour: "#d5bd90" }, [[Math.cos(turn) * reach * 1.05, Math.sin(turn) * reach * 1.05, high - 1], [Math.cos(turn) * reach * 1.42, Math.sin(turn) * reach * 1.42, 0]], 0.8, 5);
            mould.post(timber, Math.cos(turn) * reach * 1.42, Math.sin(turn) * reach * 1.42, -3, 1.6, 8, 0.6);
        }
    });
export const cannon = (variant: number): Mould =>
    model(`cannon${variant % 2}`, (mould) => {
        const bronze: Skin = variant % 2 ? { kind: "metal", colour: "#cf9b4d" } : { kind: "metal", colour: "#6c7178" };
        for (const side of [-1, 1]) {
            mould.box(timber, -5, side * 9, 5, 46, 5, 13, 1.6);
            for (const x of [-18, 10]) mould.within(placed(moved(x, side * 14, 9), spun(Math.PI / 2, 0)), () => {
                mould.lathe({ kind: "wood", colour: "#8c5f36" }, 0, 0, -3, eased([[0, 0], [10, 0], [10, 6], [0, 6]], 1.6), 24);
                mould.lathe(iron, 0, 0, -4, eased([[0, 0], [3, 0], [3, 8], [0, 8]], 1), 12);
            });
        }
        mould.within(placed(moved(-4, 0, 23), spun(-0.16, 1), spun(Math.PI / 2, 1)), () => {
            mould.lathe(bronze, 0, 0, -26, eased([[0, -7], [4.4, -5], [4, 0], [12, 1], [12.4, 12], [8.6, 48], [11, 54], [11, 60], [6, 60], [6, 50]], [0, 2, 1, 2, 3, 2, 2, 1.4, 0.8, 0], 4), 30);
            for (const up of [-8, 12]) mould.lathe(brass, 0, 0, up, eased([[9, -2], [13.4 - up * 0.11, 0], [9, 2]], 1), 28);
        });
        for (const [x, y, z] of [[36, 22, 6], [49, 23, 6], [42, 12, 6], [42.4, 19, 16]]) mould.ball({ kind: "metal", colour: "#565b62" }, x, y, z, 6.4);
    });
const sword = (mould: Mould, x: number, y: number, z: number, tilt: number, long: number, hilt: Skin): void =>
    mould.within(placed(moved(x, y, z), spun(tilt, 1)), () => {
        mould.box(steel, 0, 0, 0, 4.4, 1.6, long, 0.7);
        mould.box(hilt, 0, 0, long, 14, 3, 3, 1.2);
        mould.tube(ink, [[0, 0, long + 2], [0, 0, long + 11]], 1.6, 7);
        mould.ball(hilt, 0, 0, long + 13, 2.4);
    });
export const rack = (variant: number): Mould =>
    model(`rack${variant % 2}`, (mould) => {
        for (const side of [-1, 1]) {
            mould.box(timber, side * 32, 0, 0, 5, 6, 44, 1.4);
            mould.box(timber, side * 32, 0, 0, 6, 24, 5, 1.4);
        }
        for (const up of [16, 37]) mould.box(plank, 0, 2, up, 70, 5, 4.4, 1.2);
        if (variant % 2) {
            for (const [x, colour] of [[-18, royal], [4, "#d9a63c"]] as const) facade(mould, x, 7, 16, () => {
                mould.lathe(iron, 0, -10, 0, eased([[0, 0], [12, 0], [12, 3], [0, 4]], 1), 28);
                mould.lathe({ kind: "enamel", colour }, 0, -10, 1.4, eased([[0, 0], [10, 0], [9, 3], [0, 4.4]], 1), 28);
                mould.ball(brass, 0, -10, 5.4, 3);
            });
            for (const x of [21, 27]) mould.tube(timber, [[x, 6, 0], [x - 2, 2, 62]], 1.4, 7);
            for (const x of [19, 25]) mould.lathe(steel, x, 2, 60, eased([[0, 0], [3.4, 3], [0, 13]], [0, 0.6, 0]), 8);
            return;
        }
        for (const [x, tilt] of [[-22, 0.06], [-9, -0.05], [5, 0.04]]) sword(mould, x, 6, 1, tilt, 34, brass);
        mould.tube(timber, [[21, 7, 0], [20, 3, 52]], 1.8, 8);
        mould.within(placed(moved(20, 3, 45), spun(Math.PI / 2, 0)), () => mould.slab(steel, [[[-2, -8], [9, -11], [13, 0], [9, 11], [-2, 8]]], -1.4, 3, 1));
    });
export const target = (variant: number): Mould =>
    model(`target${variant % 2}`, (mould) => {
        for (const side of [-1, 1]) mould.tube(timber, [[side * 21, 8, 0], [side * 5, -5, 66]], 2.4, 8);
        mould.tube(timber, [[0, -30, 0], [0, -5, 62]], 2.4, 8);
        mould.within(placed(moved(0, 3, 37), spun(-Math.PI / 2 + 0.2, 0)), () => {
            mould.lathe(straw, 0, 0, -6, eased([[0, 0], [28, 0], [28, 9], [0, 9]], 3.4), 40);
            for (const [reach, colour] of [[25, "#efe5d2"], [20, "#34363c"], [15, "#4c8fc4"], [10, crimson], [5, "#f0c04a"]] as const) mould.lathe({ kind: "paper", colour }, 0, 0, 3 + (25 - reach) * 0.03, eased([[0, 0], [reach, 0], [reach, 0.6], [0, 0.6]], 0.2), 36);
            const arrows = variant % 2 ? [[2, 3], [-9, -4], [13, 8]] : [[-4, 1], [6, -11]];
            for (const [x, y] of arrows) {
                mould.tube(plank, [[x, y, 2], [x + 5, y - 3, 30]], 0.9, 6);
                for (const side of [-1, 1]) mould.within(placed(moved(x + 4.4, y - 2.6, 26), spun(side * 0.8)), () => mould.box({ kind: "paper", colour: side > 0 ? crimson : "#efe5d2" }, 0, 0, -3, 5, 0.8, 8, 0.3));
            }
        });
    });
const planter = (variant: number): Mould =>
    model(`planter${variant % 3}`, (mould) => {
        mould.box({ kind: "stone", colour: "#cbbfa9" }, 0, 0, -2, 42, 40, 22, 3);
        mould.box({ kind: "stone", colour: "#ddd2bd" }, 0, 0, 18, 47, 45, 5, 2);
        for (const side of [-1, 0, 1]) mould.box({ kind: "enamel", colour: royal }, side * 12, 20.4, 6, 7, 1.6, 7, 0.6);
        mould.blob({ kind: "sand", colour: "#765640" }, 0, 0, 20, 19, 18, 5, 0.2, 1, 1.4, 18);
        const clipped = (z: number, reach: number, high: number, light: number) => mould.blob({ kind: "foliage", colour: `rgb(${light}, ${light}, ${light})`, tint: 1 }, 0, 0, z, reach, reach, high, 0.14, z, 3, 26);
        if (variant % 3 === 0) {
            mould.wear({ kind: "foliage", colour: "#f0f0f0", tint: 1 });
            mould.weave(30, 14, (side, ring) => {
                const [turn, up] = [(side / 30) * whole, ring / 13];
                const out = 21 * (1 - up) ** 0.8 * (1 + 0.14 * lumps(Math.cos(turn) * 5, Math.sin(turn) * 5, up * 14)) + 0.4;
                mould.corner(Math.cos(turn) * out, Math.sin(turn) * out, 22 + up * 74, Math.cos(turn), Math.sin(turn), 0.34);
            }, true);
        } else if (variant % 3 === 1) {
            mould.tube(timber, [[0, 0, 18], [0, 0, 48]], 3, 8);
            clipped(62, 23, 21, 240);
        } else {
            clipped(34, 21, 17, 226);
            for (let rose = 0; rose < 16; rose++) mould.blob({ kind: "clay", colour: rose % 3 ? "#d3465a" : "#efb9b4" }, Math.cos(rose * 2.4) * Math.sqrt(rose) * 5, Math.sin(rose * 2.4) * Math.sqrt(rose) * 4.8, 50 - rose * 0.66, 4.4, 4.4, 3.6, 0.4, rose, 3, 11);
        }
    });
const smithy = (): Mould =>
    model("smithy", (mould) => {
        mould.lathe({ kind: "wood", colour: "#8a5f3d", along: 2 }, 0, 0, -1, eased([[0, 0], [15, 0], [13, 20], [0, 20]], [0, 2, 2, 0]), 26);
        const block: Skin = { kind: "metal", colour: "#6a7078" };
        mould.box(block, 0, 0, 19, 19, 13, 8, 2);
        mould.box(block, 0, 0, 26, 13, 9, 7, 1.6);
        mould.box(block, -2, 0, 32, 34, 14, 8, 2);
        mould.within(placed(moved(14, 0, 36), spun(Math.PI / 2, 1)), () => mould.lathe(block, 0, 0, 0, eased([[0, 0], [5.4, 0], [0.8, 19]], [0, 1, 0.6]), 14));
        mould.within(placed(moved(-4, 0, 40.6), spun(0.5)), () => mould.box({ kind: "glow", colour: "#ff8f3a", glow: 0.6 }, 4, 0, 0, 30, 3.6, 2, 0.6));
        mould.within(placed(moved(-15, 2, 41), spun(-0.7), spun(0.1, 1)), () => {
            mould.tube(timber, [[-13, 0, 3], [9, 0, 3]], 1.7, 7);
            mould.box(steel, 10, 0, -1, 7, 13, 8, 1.4);
        });
        mould.within(moved(33, 11, 0), () => {
            mould.lathe({ kind: "wood", colour: "#a8743f", along: 2 }, 0, 0, 0, eased([[0, 0], [9, 0], [12, 18], [10.4, 18], [8, 14], [0, 14]], 1), 22);
            mould.lathe({ kind: "water", colour: "#5aa5bd" }, 0, 0, 13, eased([[0, 1.6], [10, 1.6]], 0.1), 20);
            mould.lathe(iron, 0, 0, 9, eased([[9, -1.4], [11.6, 0], [9, 1.4]], 0.7), 22);
        });
    });
export const gonfalon = (variant: number): Mould =>
    model(`gonfalon${variant % 3}`, (mould) => {
        mould.lathe({ kind: "stone", colour: "#b8ab95" }, 0, 0, -2, eased([[0, 0], [15, 0], [13, 9], [5, 12], [0, 12]], [0, 2, 3, 2, 0]), 24);
        mould.tube(timber, [[0, 0, 8], [0, 0, 104]], 2.4, 9);
        mould.tube(timber, [[-20, 2, 96], [20, 2, 96]], 1.8, 8);
        for (const side of [-1, 1]) mould.ball(brass, side * 21, 2, 96, 3);
        mould.lathe(brass, 0, 0, 103, eased([[0, 0], [3.4, 1], [1.6, 5], [4.4, 9], [0, 19]], [0, 1, 1, 2, 0]), 12);
        const at = (across: number, down: number, up = 0): Vec => [-17 + across * 34, 4 + Math.sin(across * 9 + variant) * 1.8 + up, 94 - down * (52 + 11 * (1 - Math.abs(across * 2 - 1)))];
        mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 1 }, 15, 9, (across, down) => at(across, down));
        mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 2 }, 6, 9, (across, down) => at(0.36 + across * 0.28, down, 0.8));
        for (const share of [0, 0.93]) mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 2 }, 15, 3, (across, down) => at(across, share + down * 0.07, 0.8));
        facade(mould, 0, 7, 66, () => {
            const count = [10, 8, 12][variant % 3];
            mould.slab(brass, [Array.from({ length: count }, (_, side): Flat => [Math.sin((side / count) * whole) * (side % 2 ? 4 : 9), Math.cos((side / count) * whole) * (side % 2 ? 4 : 9)])], 0, 2, 0.7);
        });
    });
const hay = (variant: number): Mould =>
    model(`hay${variant % 2}`, (mould) => {
        const bale = (x: number, y: number, z: number, turn: number) => mould.within(placed(moved(x, y, z), spun(turn)), () => {
            mould.box(straw, 0, 0, 0, 38, 23, 19, 4);
            for (const side of [-10, 10]) mould.box({ kind: "cloth", colour: "#a5713c" }, side, 0, -0.5, 2, 24, 20, 0.8);
        });
        if (variant % 2) {
            mould.within(placed(moved(6, 0, 20), spun(1.05), spun(Math.PI / 2, 1), moved(0, 0, -15)), () => {
                mould.lathe(straw, 0, 0, 0, eased([[0, 0], [20, 0], [20, 30], [0, 30]], 3.4), 34);
                for (const [reach, up] of [[15, -0.4], [10, -0.6], [5, -0.8]]) mould.lathe({ ...straw, colour: "#c4953e" }, 0, 0, up, eased([[reach - 1.6, 0], [reach, 0], [reach, 31.6 - up], [reach - 1.6, 31.6 - up]], 0.4), 28);
            });
        } else {
            bale(-14, 0, 0, 0.1);
            bale(24, 5, 0, -0.3);
            bale(3, 1, 19, 0.5);
        }
        mould.within(placed(moved(-31, 15, 0), spun(0.2, 1)), () => {
            mould.tube(timber, [[0, 0, 0], [0, 0, 50]], 1.5, 7);
            mould.tube(iron, [[-7, 0, 50], [7, 0, 50]], 1.3, 6);
            for (const x of [-7, 0, 7]) mould.tube(iron, [[x, 0, 50], [x, 0, 65]], (share) => 1.3 - share * 0.7, 6);
        });
    });

const things: readonly Thing[] = [
    ["tent", (toys, x, y, z, random, place) => toys.put(tent(place), x, y, { z, size: between(random, 1.12, 1.3), turn: between(random, -0.3, 0.3), tint: of([crimson, royal, "#4f9a68", "#d9973a"], place) })],
    ["tree", (toys, x, y, z, random, place) => {
        for (let stone = 0; stone < 9; stone++) toys.put(rock(stone % 4), x + Math.cos((stone / 9) * whole) * 26, y + Math.sin((stone / 9) * whole) * 20, { z: z - 1, size: 0.5, turn: stone, tint: of(stones, stone) });
        toys.put(oak(place), x, y, { z, size: between(random, 1.25, 1.55), turn: random() * 6, tint: of(["#7fae50", "#c9913f", "#5f9a55"], place) });
    }],
    ["barrels", (toys, x, y, z, random, place) => {
        toys.put(barrel(), x - 12, y, { z, size: 2.35, turn: random() });
        toys.put(barrel(), x + 24, y + 6, { z, size: 2, turn: random() });
        if (place % 2) toys.copy(barrel(), placed(moved(x + 2, y + 26, z + 12), sized(1.7, 1.7 * toys.squash, 1.7 * toys.squash), spun(0.3), spun(Math.PI / 2, 1), moved(0, 0, -8)));
        else toys.put(crate(), x + 4, y + 25, { z, size: 1.7, turn: 0.3 });
    }],
    ["cannon", (toys, x, y, z, random, place) => toys.put(cannon(place), x, y, { z, size: between(random, 1.1, 1.25), turn: pick(random, [0.3, 2.8, -0.3]) })],
    ["rack", (toys, x, y, z, random, place) => toys.put(rack(place), x, y, { z, size: between(random, 1.1, 1.25), turn: between(random, -0.25, 0.25) })],
    ["target", (toys, x, y, z, random, place) => toys.put(target(place), x, y, { z, size: between(random, 1.1, 1.3), turn: between(random, -0.35, 0.35) })],
    ["planter", (toys, x, y, z, random, place) => toys.put(planter(place), x, y, { z, size: between(random, 0.95, 1.1), turn: between(random, -0.2, 0.2), tint: of(["#6a9f58", "#7bae54", "#679a4c"], place) })],
    ["well", (toys, x, y, z, random) => toys.put(well(), x, y, { z, size: between(random, 1.7, 1.9), turn: between(random, -0.3, 0.3) })],
    ["smithy", (toys, x, y, z, random) => toys.put(smithy(), x, y, { z, size: between(random, 1.15, 1.3), turn: between(random, -0.3, 0.3) })],
    ["gonfalon", (toys, x, y, z, random, place) => toys.put(gonfalon(place), x, y, { z, size: between(random, 1, 1.15), turn: between(random, -0.2, 0.2), tint: of([royal, crimson, "#4d8f63"], place), other: "#efd9a0" })],
    ["hay", (toys, x, y, z, random, place) => toys.put(hay(place), x, y, { z, size: between(random, 1.05, 1.25), turn: between(random, -0.4, 0.4) })],
    ["stall", (toys, x, y, z, random, place) => toys.put(stall(place), x, y, { z, size: between(random, 1.6, 1.8), turn: between(random, -0.2, 0.2) })],
];

const coat: Coat = {
    felt: ["#519f6d", "#5dab78"],
    curb: { kind: "stone", colour: "#d5c9b2" },
    deco: (toys, line, random) => {
        toys.lane({ kind: "enamel", colour: royal }, line.map(([x, y]): Flat => [x, y + curbDown]), [[3.4, 10.2], [3, 11.5], [0, 11.9], [-3, 11.5], [-3.4, 10.2]]);
        along(line, () => between(random, 58, 74), (x, y, turn, place) => {
            hoop(toys, { kind: "clay", colour: "#94886f" }, x, y, turn, 1, -0.5);
            if (place % 2) toys.loose.ball(brass, x, y + curbDown, 11.6, 4, 4, 2.2);
        });
    },
    pond: ["#a3d6d4", "#5aaec0", "#3a87a3"],
    bank: { kind: "stone", colour: "#cbbfa9" },
    pebbles: (toys, x, y, random, place) => toys.put(ashlar(place), x, y, { z: -4, size: between(random, 0.6, 0.72), turn: random() * 0.4 - 0.2, tint: of(stones, place) }),
    floats: (toys, one, other, place) => {
        const { loose } = toys;
        toys.put(lily(place), one[0], one[1], { z: -8.4, size: 0.9, turn: place, tint: "#6fa85a", other: "#f2e6d8" });
        for (const [x, y, turn] of [[other[0], other[1], 0.4], [other[0] - 26, other[1] + 13, 2.6], [one[0] + 25, one[1] - 13, -0.6]])
            loose.within(placed(moved(x, y, -8.4), spun(turn)), () => {
                loose.ball({ kind: "enamel", colour: "#ea7a35" }, 0, 0, 0, 7, 3, 1.4);
                loose.sheet({ kind: "enamel", colour: "#f0a050" }, 3, 3, (along, side) => [-6 - along * 6, (side - 0.5) * (2 + along * 8), 0.6]);
            });
    },
    sand: ["#d8ba86", "#c4a16c"],
    ice: ["#8fc4d8", "#b8dde6"],
    chevron: { kind: "felt", colour: "#d3ecd9" },
    tee: ({ loose }, x, y) => {
        loose.box({ kind: "stone", colour: "#cabda6" }, x, y + 1, -0.8, 76, 76, 3.6, 1.6);
        for (let ray = 0; ray < 8; ray++) loose.within(placed(moved(x, y + 1), spun((ray / 8) * whole)), () => loose.slab({ kind: "enamel", colour: ray % 2 ? royal : crimson }, [[[24, -4], [35, 0], [24, 4]]], 2, 1.5, 0.4));
        loose.lathe(brass, x, y + 1, 2.4, eased([[25, 0], [25, 1.2], [29, 1.2], [29, 0]], 0.6), 44);
    },
    bumper: (mould, radius) => {
        mould.lathe(iron, 0, 0, -1, eased([[0, 0], [radius, 0], [radius, 9], [radius * 0.88, 13], [radius * 0.84, 10]], [0, 2, 3, 2, 0], 4), 52);
        for (let part = 0; part < 4; part++) mould.sheet({ kind: "enamel", colour: part % 2 ? "#e2b344" : royal }, 14, 8, (across, out) => {
            const [turn, far] = [((part + across) / 4) * whole, out * radius * 0.87];
            return [Math.cos(turn) * far, Math.sin(turn) * far, 18 - 8 * (far / radius) ** 2];
        });
        for (let stud = 0; stud < 12; stud++) mould.ball(steel, Math.cos((stud / 12) * whole) * radius * 0.93, Math.sin((stud / 12) * whole) * radius * 0.93, 11.4, 2.2, 2.2, 1.6);
        for (const turn of [0, Math.PI / 2]) mould.within(spun(turn), () => mould.tube(iron, Array.from({ length: 9 }, (_, step): Vec => [(step / 4 - 1) * radius * 0.86, 0, 18.4 - 8 * ((step / 4 - 1) * 0.86) ** 2]), 1.6, 7));
        mould.lathe(brass, 0, 0, 15, eased([[0, 0], [radius * 0.28, 0], [radius * 0.24, 5], [0, 9]], [0, 1, 4, 0], 5), 28);
    },
    band: iron,
};

const paved = (toys: Diorama, { farAt, dipAt }: Ground, random: Random): void => {
    const { loose } = toys;
    const lay = (x: number, y: number, wide: number, high: number, depth: number): void => {
        const corners: Flat[] = [[x, y], [x + wide, y], [x, y + high], [x + wide, y + high]];
        if (corners.some((corner) => farAt(...corner) < 100 || dipAt(...corner) > 0.3)) {
            if (depth && corners.some((corner) => farAt(...corner) > 96)) for (const [across, down] of [[0, 0], [wide / 2, 0], [0, high / 2], [wide / 2, high / 2]]) lay(x + across, y + down, wide / 2, high / 2, depth - 1);
            return;
        }
        loose.box({ kind: "stone", colour: of(stones, Math.floor(random() * 5)) }, x + wide / 2, y + high / 2, -drop - 6, wide - 4, high - 4, 8 + random() * 1.8, 3.4);
    };
    for (let y = -40, row = 0; y < 1130; row++) {
        const high = between(random, 48, 70);
        for (let x = -60 - random() * 60; x < 1980; ) {
            const wide = between(random, 56, 128);
            lay(x, y, wide, high, 2);
            x += wide;
        }
        y += high;
    }
};

const moats = Array.from({ length: 10 }, (_, step): Skin => ({ kind: "water", colour: `rgb(${Math.round(56 + step * 6)}, ${Math.round(132 + step * 6)}, ${Math.round(158 + step * 3.4)})` }));
export const courtLand: Land = {
    coat,
    sign: [{ kind: "wood", colour: "#8f6238" }, "#262c38"],
    basin: 0,
    relief: () => 0,
    lay: (toys, laid, ground) => {
        const { course, random } = laid;
        const { farAt } = ground;
        const { loose } = toys;
        layGround(toys, (x, y) => (farAt(x, y) < 99 ? moats[Math.round(Math.min(9, Math.abs(farAt(x, y) - 70) / 3.2))] : { kind: "grass", colour: lumps(x / 90, y / 80, 6) > 0.05 ? "#8f9d62" : "#a0936c" }), (x, y) => (farAt(x, y) < 99 ? -drop - 9 : -drop - 1.4), 10);
        paved(toys, ground, random);
        const block = (x: number, y: number, z: number, turn: number, size: number, place: number) => toys.put(ashlar(place), x, y, { z, size, turn, tint: of(stones, place * 2 + Math.floor(random() * 2)) });
        for (const loop of ground.outline(98, 6, 5).flat()) along(closed(loop), (place) => [25, 21, 29, 18][place % 4], (x, y, turn, place) => block(x, y, -drop - 12, turn, 1.05, place));
        layRing(toys, ground, course, [43, 2, 3], { kind: "stone", colour: "#a4977f" }, -drop - 16, drop + 13, 2);
        for (const [z, shift] of [[-42, 0], [-31, 1], [-20, 2]]) for (const loop of ground.outline(43.6, 2, 3).flat()) along(closed(loop), (place) => [25, 21, 29, 18][(place + shift) % 4], (x, y, turn, place) => {
            if (Math.cos(turn) < 0.94 || Math.abs(turn) < 1) block(x, y, z, turn, 1.04, place + shift);
        });
        for (const loop of ground.outline(39, 2, 3).flat()) {
            along(closed(loop), (place) => [25, 21, 29, 18][place % 4], (x, y, turn, place) => block(x, y, -11, turn, 1.06, place));
            along(closed(loop), () => 33, (x, y, turn, place) => {
                if (course.pipes.some(({ from, to }) => Math.abs((to.x - from.x) * (from.y - y) - (from.x - x) * (to.y - from.y)) / apart(from, to) < 44)) return;
                loose.within(placed(moved(x, y, -1), spun(turn)), () => loose.box({ kind: "stone", colour: of(stones, place) }, 0, 0, 0, 17, 12, 12, 2.6));
            });
        }
        layBorder(course, ground, random, [1, 60, 96, 190], (x, y, turn, place) => {
            const kind = (place * 5 + 2) % 7;
            if (kind === 0) for (const [across, z] of [[-6, 0], [6, 0], [0, 9]]) loose.ball({ kind: "metal", colour: "#565b62" }, x + across, y, z + 4, 5.6);
            else if (kind === 1) toys.put(barrel(), x, y, { z: -2, size: 1.15 });
            else if (kind === 2) toys.put(bush(place), x, y, { z: -2, size: 0.6, tint: "#6d9f4c" });
            else if (kind === 3) loose.within(placed(moved(x, y, -1), spun(turn)), () => {
                loose.lathe(steel, 0, 0, 0, eased([[0, 0], [7, 0], [7.6, 7], [4, 13], [0, 14]], [0, 1, 4, 4, 0], 4), 22);
                loose.box(ink, 0, 6.4, 5, 9, 2, 2, 0.6);
                loose.blob({ kind: "cotton", colour: crimson }, 0, -3, 15, 3, 6, 4, 0.3, 1, 2, 10);
            });
            else if (kind === 4) toys.put(crate(), x, y, { z: -2, size: 1.05, turn: 0.4 });
            else for (let clump = 0; clump < 3; clump++) toys.put(tuft(), x + clump * 7, y + (clump % 2) * 5, { z: -3, size: 0.8, tint: "#7fa654" });
        }, 22);
        for (const loop of ground.outline(45, 2, 3).flat()) along(closed(loop), () => between(random, 90, 260), (x, y, turn, place) => {
            if (Math.cos(turn) > -0.94) return;
            for (let vine = 0; vine < 9 + (place % 4) * 3; vine++) loose.blob({ ...leaf, colour: vine % 2 ? "#76a852" : "#5f9145" }, x + (luck(place, vine) - 0.5) * 54, y + 3 + luck(place + 1, vine) * 4, -3 - luck(place + 2, vine) * 34, 7, 5, 6.4, 0.6, vine + place, 2.4, 12);
        });
        const moat = ground.outline(70, 4, 5).flat().flatMap((loop) => closed(loop)).filter(([x, y]) => x > 60 && x < 1860 && y > 190 && y < 1010);
        if (moat.length > 8) {
            const spot = moat.reduce((best, one) => (one[1] > best[1] - 4 && Math.abs(one[0] - 960) < Math.abs(best[0] - 960) + 300 ? one : best));
            toys.put(crocodile(), spot[0], spot[1], { z: -drop - 9, size: 1.02, turn: 0.04 });
            for (let pad = 0; pad < 26; pad++) {
                const [x, y] = moat[Math.floor(random() * moat.length)];
                if (apart({ x, y }, { x: spot[0], y: spot[1] }) > 90 && farAt(x, y) > 60 && farAt(x, y) < 84) toys.put(lily(pad), x, y, { z: -drop - 9, size: between(random, 0.6, 0.95), turn: random() * 6, tint: of(["#7bae5c", "#669f55"], pad), other: of(["#f2e6d8", "#efa9bd"], pad) });
            }
        }
        if (ground.lake) arena(toys, ground, ground.lake);
        for (let weed = 0; weed < 130; weed++) {
            const [x, y] = [between(random, -10, 1930), between(random, 80, 1080)];
            if (farAt(x, y) > 112 && ground.dipAt(x, y) <= 0 && lumps(x / 110, y / 90, 21) > 0.08) toys.put(tuft(), x, y, { z: -drop, size: between(random, 0.6, 1), tint: "#86a85a" });
        }
    },
    landmark: (toys, { x, y, size }) => {
        toys.put(castle(), x, y + 62 * size, { z: -drop + 1, size: 1.12 * size });
        toys.top = Math.max(toys.top, 262 * size);
        for (const side of [-1, 1]) toys.light([x + side * 65 * size, y + 134 * size, 10], 150 * size, "#ffab50", 0.9);
    },
    corner: dragon,
    singles: [(toys, x, y, z) => toys.put(knight(), x, y, { z, size: 1.35, turn: 0.12 }), (toys, x, y, z) => toys.put(catapult(), x, y, { z, size: 1.25, turn: -0.3 })],
    things,
};

import { clamp } from "../../Geometry.ts";
import type { DuelKind } from "../../TreasureTrail/Duel.ts";
import { cow, hen, horse } from "../Beasts.ts";
import { agave, buttes, cart, deadTree, fence as rail, restingWheel, saguaro, saloon, skullToy, urchin, wagon, waterTower } from "../DesertLand.ts";
import { crowd } from "../Folk.ts";
import { focusOn } from "../Focus.ts";
import type { Place, Spot as Stood } from "../Front.ts";
import { Front, skies, splined } from "../Front.ts";
import { bloom, windmill } from "../GardenLand.ts";
import { flask, jar, picture, windowView, cup } from "../Indoors.ts";
import { barrel, crate, hut, lighthouse, galleon, pumpkin, sheep, wheat } from "../IsleModels.ts";
import { buoy, raft } from "../LagoonLand.ts";
import * as models from "../Models.ts";
import { model } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { cargo } from "../Obstacles.ts";
import { bale, balloonBunch, barn, bigTop, marketStall, sack, silo, streetCart, streetLamp, tractor } from "../Outdoors.ts";
import { archway, brass, doorway, facade, ink, iron, luck, timber, whole } from "../Props.ts";
import { chest } from "../Shores.ts";

type Paint = CanvasRenderingContext2D;
interface Stage {
    front: Front;
    clouds?: number;
    lay(place: Place): void;
}

const leaves = ["#6fb653", "#5da552", "#83c257", "#4f9a56", "#74ad48"];
const petals = ["#ffffff", "#ffd04a", "#ff8fb8", "#f4705c"];
const cream: Skin = { kind: "painted", colour: "#f6ecd9" };
const tile: Skin = { kind: "painted", colour: "#d9583f" };

const lie = (place: Place, skin: Skin, [columns, rows]: Flat, spotOf: (across: number, down: number) => Flat, up: number): void =>
    place.toys.loose.sheet(skin, columns, rows, (across, down) => {
        const { x, y, z } = place.at(...spotOf(across, down));
        return [x, y, z + up];
    });
const quad = (place: Place, skin: Skin, [left, top, right, bottom]: readonly [number, number, number, number], up: number, fine: Flat = [2, 2]): void => lie(place, skin, fine, (across, down) => [left + (right - left) * across, top + (bottom - top) * down], up);
const isle = (place: Place, skin: Skin, px: number, row: number, [wide, deep, high]: Vec): Stood => {
    const spot = place.at(px, row);
    place.toys.mound(skin, spot.x, spot.y, wide * spot.grown, deep * spot.grown, high * spot.grown);
    return spot;
};
const surf = (place: Place, { x, y, grown }: Stood, wide: number, deep: number): void => {
    for (const [out, thick] of [[1, 3.4], [1.16, 1.8]]) place.toys.loose.tube({ kind: "cotton", colour: "#fff3e4" }, Array.from({ length: 61 }, (_, step): Vec => {
        const turn = (step / 60) * whole;
        const wave = out * (1 + 0.05 * Math.sin(turn * 5 + x));
        return [x + Math.cos(turn) * wide * grown * wave, y + Math.sin(turn) * deep * grown * wave, 0];
    }), thick * grown, 6);
};

const laySea = (place: Place): void => {
    place.water(["#f2a77c", "#cf8f8d", "#7a8fae", "#3f88ae", "#2b7aa6", "#226a96"], 611, { mirror: [[1130, 58, 330, "#ffdc96", 0.85]] });
    const land = isle(place, { kind: "sand", colour: "#e8c78e" }, 436, 636, [172, 150, 24]);
    surf(place, land, 158, 138);
    isle(place, { kind: "grass", colour: "#7fae4c" }, 424, 630, [120, 92, 40]);
    for (const [variant, px, row, size, lean] of [[0, 372, 622, 1.9, -0.1], [2, 498, 626, 1.6, 0.12], [1, 420, 610, 1.35, 0.02]] as const) place.put(models.palm(variant), px, row, { size, leaning: lean, tint: leaves[variant] });
    place.put(hut(0), 446, 622, { size: 1.15, turn: 0.16 });
    place.put(chest(), 544, 640, { size: 0.95, turn: -0.2 });
    place.put(models.rock(2), 344, 644, { size: 0.7, tint: "#b8a79a" });
    const reef = isle(place, { kind: "stone", colour: "#a08f8b" }, 742, 617, [52, 40, 8]);
    surf(place, reef, 50, 38);
    place.put(lighthouse(), 742, 615, { size: 0.68 });
    place.put(model("duel ship", (mould) => galleon(mould, "#d8503f", "#33303a")), 1404, 630, { size: 1.55, turn: 0.1, z: 2 });
    surf(place, place.at(1404, 630), 128, 34);
    place.put(buoy(0), 1558, 736, { size: 1.15, leaning: 0.12 });
    place.put(raft(0), 366, 744, { size: 0.9, turn: 0.2, leaning: -0.05 });
};

const pit = { x: 960, y: 806, wide: 176, tall: 62 };
const layFarm = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    toys.blades = 6;
    place.hill("#9cc886", 520, 500, 1000, 4600);
    place.hill("#8bbd76", 1190, 482, 1100, 4300);
    place.hill("#7cb164", 1620, 520, 760, 3600);
    place.ground({ kind: "grass", colour: "#74a846" }, { rough: 0.5 });
    place.strew([models.oak, models.tree, models.pine], 13, [330, 588, 1600, 606], { size: [0.9, 1.7], tints: leaves, apart: 58, skip: (px) => Math.abs(px - 1500) < 90 });
    for (let row = 0; row < 3; row++) for (let stalk = 0; stalk < 26; stalk++) place.put(wheat(stalk % 4), 1080 + stalk * 11 + row * 4, 606 + row * 6, { size: 1.05, tint: stalk % 3 ? "#e9c254" : "#dcae45" });
    place.put(silo(), 606, 634, { size: 1.55 });
    place.put(barn(), 462, 646, { size: 2.25, turn: 0.1, tint: "#d3503f", other: "#6d6460" });
    place.put(windmill(), 1506, 640, { size: 0.86, turn: -0.05 });
    place.put(tractor(), 790, 622, { size: 0.92, tint: "#4f9a56", other: "#f0c445" });
    place.fence("pickets", [[590, 652], [1010, 650], [1470, 652]], { size: 0.95 });
    place.put(cow(0), 1170, 640, { size: 1.5, turn: 0.2 });
    place.put(cow(2, true), 860, 634, { size: 1.3, turn: 2.9 });
    for (const [variant, px, row, turn] of [[0, 700, 624, 0.3], [1, 1338, 622, 2.8]] as const) place.put(sheep(variant), px, row, { size: 1.6, turn });
    for (const [variant, px, row, size, turn] of [[1, 372, 704, 1.15, 0.1], [0, 442, 712, 0.95, -0.4], [1, 1572, 700, 1.15, -0.16]] as const) place.put(bale(variant), px, row, { size, turn });
    place.put(sack(2), 1536, 734, { size: 0.95, turn: 0.2 });
    for (const [variant, px, row, turn] of [[0, 640, 688, 0.5], [2, 1262, 684, 2.6], [1, 1310, 694, 0.2]] as const) place.put(hen(variant, variant === 1), px, row, { size: 0.95, turn });
    for (const [px, row] of [[352, 768], [1588, 790]] as const) place.put(pumpkin(0), px, row, { size: 2.2 });
    const rim = (share: number, grown: number): Flat => [pit.x + Math.cos(share * whole) * pit.wide * grown, pit.y + Math.sin(share * whole) * pit.tall * grown];
    lie(place, { kind: "clay", colour: "#5b3c25" }, [65, 5], (across, down) => rim(-across, 1.1 - down * 0.2), 1.2);
    lie(place, { kind: "clay", colour: "#84502b" }, [65, 14], (across, down) => rim(-across, 1 - down), 2);
    for (let blob = 0; blob < 13; blob++) {
        const [turn, out] = [luck(blob, 1), 0.18 + 0.66 * luck(blob, 2) ** 0.6];
        const { x, y, z, grown } = place.at(...rim(turn, out));
        loose.ball({ kind: "enamel", colour: blob % 3 ? "#7c5030" : "#64401f" }, x, y, z + 2, (9 + 17 * luck(blob, 3)) * grown, (13 + 22 * luck(blob, 4)) * grown, 3 + 3 * luck(blob, 5));
    }
    for (let stone = 0; stone < 34; stone++) {
        const share = (stone + 0.3 * luck(stone, 9)) / 34;
        const { x, y, z, grown } = place.at(...rim(share, 1.07));
        const reach = (11 + 5 * luck(stone, 6)) * grown;
        loose.blob({ kind: "stone", colour: ["#c4b6a2", "#ac9f90", "#d3c6b0"][stone % 3] }, x, y, z + 2, reach * 1.1, reach, reach * 0.72, 0.24, stone, 1.4, 16);
    }
    for (const side of [-1, 1]) {
        const spot = place.at(pit.x + side * 170, 768);
        const { x, y, z, grown } = spot;
        loose.post({ kind: "painted", colour: "#d9483f" }, x, y, z - 4, 4.6 * grown, 60 * grown, 2);
        loose.ball(brass, x, y, z + 59 * grown, 6 * grown);
        loose.sheet({ kind: "cloth", colour: "#ffd34d" }, 8, 6, (across, down) => [x + (3 + across * 34) * grown, y + 4 * Math.sin(across * 5), z + (56 - (down * (1 - across) + across * 0.5) * 26) * grown]);
    }
    place.strew([bloom], 46, [330, 700, 1590, 892], { size: [1.1, 1.6], tints: petals, apart: 24, skip: (px, row) => Math.hypot((px - pit.x) / 236, (row - pit.y) / 92) < 1 || (row < 790 && Math.abs(px - 960) < 440) });
};

const chapel = (): Mould =>
    model("duel chapel", (mould) => {
        const wall: Skin = { kind: "clay", colour: "#f2dcae" };
        for (const side of [-1, 1]) mould.within(moved(side * 100, -62, 0), () => {
            mould.box(wall, 0, 0, -2, 104, 110, 92, 4);
            mould.within(placed(moved(0, 0, 0), spun(Math.PI / 2)), () => models.roofed(mould, 112, 100, 88, 34, tile, 5, 5));
            facade(mould, side * 10, 56, 24, () => {
                mould.slab(cream, [archway(38, 52)], -2, 4, 1.4);
                mould.slab({ kind: "glass", colour: "#5fa7c9" }, [archway(28, 45)], 0, 3.4, 1);
            });
        });
        mould.box(wall, 0, -78, -2, 146, 156, 236, 5);
        facade(mould, 0, 0, 230, () => mould.slab(wall, [[[-73, 6], [73, 6], [73, -146], [-73, -146]], archway(92, 104).map(([x, y]): Flat => [x, y - 14])], -14, 14, 3));
        for (const side of [-1, 1]) mould.box(wall, side * 66, -78, 230, 14, 156, 146, 3);
        mould.box({ kind: "clay", colour: "#5b4138" }, 0, -60, 230, 120, 6, 142, 1);
        mould.box(timber, 0, -14, 346, 100, 9, 9, 2);
        mould.box(tile, 0, 4, 232, 116, 20, 13, 4);
        mould.box(cream, 0, -76, 372, 162, 172, 10, 4);
        for (let row = 0; row < 7; row++) {
            const [from, to] = [92 - row * 12, 92 - (row + 1) * 12];
            for (let side = 0; side < 4; side++) mould.within(placed(moved(0, -76, 380 + row * 9.4), spun((side * Math.PI) / 2)), () => mould.sheet({ ...tile, colour: row % 2 ? "#d9583f" : "#c94c36" }, 9, 4, (across, down) => {
                const reach = to + (from - to) * down;
                return [(across - 0.5) * 2 * reach, reach + 3 * down, 12 * (1 - down) + 1.6 * Math.abs(Math.sin(across * Math.PI * 7))];
            }));
        }
        mould.ball(brass, 0, -76, 450, 8);
        mould.tube(brass, [[0, -76, 450], [0, -76, 482]], 2.4, 8);
        mould.tube(brass, [[-10, -76, 472], [10, -76, 472]], 2.4, 8);
        doorway(mould, 0, 0, 0, 62, 88, { kind: "stone", colour: "#d8c39a" }, timber);
        for (const [x, z] of [[-60, 130], [58, 176], [-58, 206]] as const) mould.blob({ kind: "clay", colour: "#d9a878" }, x, 0, z, 12, 2, 7, 0.4, x, 1.4, 14);
        mould.box({ kind: "stone", colour: "#d6bd92" }, 0, 14, -4, 190, 36, 8, 3);
    });
const bank = (): Mould =>
    model("duel bank", (mould) => {
        const wall: Skin = { kind: "stone", colour: "#dccba6" };
        for (const step of [0, 1]) mould.box({ kind: "stone", colour: "#cdb88f" }, 0, 6 - step * 6, step * 4 - 1, 122 - step * 8, 78 - step * 10, 5, 1.4);
        mould.box(wall, 0, -12, 6, 108, 44, 66, 2);
        for (const x of [-48, -17, 17, 48]) {
            mould.lathe({ kind: "painted", colour: "#f6ecd9" }, x, 22, 8, eased([[0, 0], [7, 0], [7, 4], [4.8, 6], [4.2, 52], [7, 55], [7, 59], [0, 59]], [0, 1, 1, 1, 1, 1, 1, 0]), 18);
        }
        mould.box(cream, 0, 6, 66, 116, 46, 9, 2);
        facade(mould, 0, 27, 75, () => {
            mould.slab(wall, [[[-60, 0], [60, 0], [0, -30]]], -46, 46, 2);
            mould.tube(cream, [[-60, -1, 1], [0, -31, 1], [60, -1, 1]], 2.6, 8);
            mould.within(moved(0, -11, 0), () => mould.lathe({ kind: "metal", colour: "#ffcf55" }, 0, 0, 0, eased([[0, 0], [8.4, 0], [8.4, 4], [6.6, 4], [6, 3], [0, 3]], [0, 1, 1, 0.5, 0.5, 0]), 28));
            mould.box({ kind: "metal", colour: "#d99a2e" }, 0, -11, 2.4, 2.2, 9, 1.8, 0.8);
        });
        mould.box({ kind: "metal", colour: "#8c97a3" }, 0, 10, 8, 26, 3, 40, 2);
        facade(mould, 0, 12, 29, () => {
            mould.lathe({ kind: "metal", colour: "#aeb8c2" }, 0, 0, 0, eased([[0, 0], [11, 0], [11, 3], [8, 4], [0, 4]], [0, 1, 1, 1, 0]), 24);
            for (let spoke = 0; spoke < 3; spoke++) mould.within(spun((spoke * Math.PI) / 3), () => mould.tube(brass, [[-8, 0, 5], [8, 0, 5]], 1.1, 6));
        });
        for (const side of [-1, 1]) {
            mould.box(cream, side * 33, 11, 24, 19, 2, 28, 1);
            mould.box({ kind: "glow", colour: "#ffd486", glow: 0.3 }, side * 33, 12, 26, 14, 2, 24, 0.8);
            for (const x of [-4, 0, 4]) mould.tube(iron, [[side * 33 + x, 14, 26], [side * 33 + x, 14, 50]], 0.7, 5);
        }
    });

const layStreet = (place: Place): void => {
    place.range([[200, 640], [330, 590], [372, 520], [470, 516], [530, 600], [650, 610], [700, 560], [770, 556], [820, 622], [1020, 628], [1090, 580], [1130, 540], [1250, 536], [1300, 596], [1420, 604], [1480, 548], [1600, 540], [1700, 640]], 5200, { colour: "#d98a5c", soft: 3, rough: 0.16, kind: "stone" });
    place.ground({ kind: "sand", colour: "#e5b474" }, { rough: 0.35 });
    place.strip({ kind: "sand", colour: "#d6a062" }, [[960, 694, 92], [958, 720, 170], [962, 756, 290], [960, 810, 440], [960, 930, 760]], 1.4);
    for (const side of [-1, 1]) for (const [near, far] of [[34, 150], [66, 262]] as const) place.strip({ kind: "sand", colour: "#bf8a50" }, [[960 + side * near, 704, 6], [960 + side * (near + (far - near) * 0.3), 750, 9], [960 + side * far, 910, 20]], 0.8);
    place.put(buttes(), 700, 650, { size: 0.62, turn: 0.2 });
    place.put(buttes(), 1236, 654, { size: 0.8, turn: -0.5 });
    place.put(chapel(), 960, 692, { size: 1 });
    place.put(waterTower(), 1196, 682, { size: 1.2, turn: 0.3 });
    place.put(saloon(), 432, 716, { size: 2.35, turn: 0.2 });
    place.put(bank(), 1494, 716, { size: 2.15, turn: -0.2 });
    place.put(wagon(0), 700, 694, { size: 0.92, turn: 0.3 });
    place.put(rail(0), 1290, 716, { size: 0.95, turn: -0.1 });
    place.put(horse(1), 1262, 726, { size: 1.6, turn: 2.8 });
    place.put(saguaro(0), 640, 734, { size: 1.05 });
    place.put(saguaro(3), 1366, 742, { size: 0.95 });
    place.put(cargo(1), 590, 758, { size: 0.72 });
    place.put(deadTree(), 798, 676, { size: 0.9 });
    place.put(urchin(1), 342, 794, { size: 1.1 });
    place.put(agave(0), 1582, 792, { size: 1.15 });
    place.put(restingWheel(0), 1586, 896, { size: 1.5, turn: -0.3 });
    place.put(skullToy(0), 352, 896, { size: 1.05, turn: 0.2 });
    place.strew([(variant) => agave(variant), models.tuft, models.tuft, (variant) => models.rock(variant)], 30, [330, 730, 1600, 892], { size: [0.35, 0.7], tints: ["#d9b26a", "#c99a56", "#cf9468"], apart: 40, skip: (px, row) => Math.abs(px - 960) < 440 && row < 846 });
};

const dusk = { ...skies.evening, bands: ["#3a3a86", "#7652a0", "#d5749a", "#f8b183"], haze: "#d08aa2", cloud: "#b98ac0", sun: ["#f7edcf", "#c7a4dc", 0.42], stars: 70 } as const;
const wheelAt = { x: 1330, y: 440 };
const hose = splined([[336, 826, 0], [316, 844, 0], [290, 851, 0], [262, 846, 0], [236, 831, 0], [216, 807, 0]], 8);
export const hoseAt = (side: number, share: number): Flat => {
    const [out, row] = hose[Math.round(share * (hose.length - 1))];
    return [960 + side * out, row - 15];
};
const layFair = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    place.hill("#8a6a9c", 500, 566, 900, 5200);
    place.hill("#7d5f93", 1240, 572, 1200, 5400);
    place.ground({ kind: "grass", colour: "#7d8a4c" }, { rough: 0.3 });
    place.strew([models.tree, models.oak], 16, [300, 652, 1620, 658], { size: [0.8, 1.4], tints: ["#5f8a5a", "#4f7d58", "#6d9458"], apart: 60 });
    const legs = place.on(wheelAt.x, wheelAt.y, 1500);
    const steel: Skin = { kind: "enamel", colour: "#b99ad8" };
    for (const deep of [-60, 40]) for (const side of [-1, 1]) loose.tube(steel, [[legs.x, legs.y + deep * 0.5, legs.z], [legs.x + side * 98 * legs.grown, legs.y + deep, -6]], 7 * legs.grown, 10);
    loose.box({ kind: "painted", colour: "#8d5fae" }, legs.x, legs.y, -4, 250 * legs.grown, 180, 20, 5);
    for (let lamp = 0; lamp < 9; lamp++) loose.ball({ kind: "glow", colour: lamp % 2 ? "#ffd76b" : "#ff9fb0", glow: 0.7 }, legs.x + (lamp - 4) * 29 * legs.grown, legs.y + 92, 8, 5 * legs.grown);
    place.put(bigTop(0), 480, 688, { size: 1.72, tint: "#e04a50", other: "#ffd45c" });
    place.put(bigTop(1), 950, 676, { size: 0.68, tint: "#3f8fc4", other: "#ffd45c" });
    place.put(marketStall(0), 700, 690, { size: 0.86, turn: 0.1, tint: "#f0b43c" });
    place.put(marketStall(3), 1552, 692, { size: 1.15, turn: -0.16, tint: "#4fa46b" });
    place.put(streetCart(0), 1190, 694, { size: 0.86, turn: 0.1, tint: "#e2574c" });
    place.put(balloonBunch(2), 1448, 700, { size: 1.15 });
    place.put(balloonBunch(0), 640, 698, { size: 1 });
    for (const [px, size] of [[330, 1.5], [830, 1.3], [1090, 1.3], [1596, 1.5]] as const) place.put(streetLamp(1), px, 700, { size, tint: "#4a4a68" });
    for (const [px, row, power] of [[830, 640, 1.2], [1090, 640, 1.2], [480, 690, 1.4], [1552, 660, 1.2]] as const) {
        const { x, y, grown } = place.on(px, row, 900);
        toys.light([x, y, 130 * grown], 420 * grown, "#ffce8a", power);
    }
    const people = (left: number, right: number, seed: number) => {
        const count = Math.round((right - left) / 34);
        const { grown } = place.at((left + right) / 2, 712);
        crowd(toys, Array.from({ length: count }, (_, at): Vec => {
            const { x, y, z } = place.at(left + (at + 0.5 + 0.3 * Math.sin(at * 5.3 + seed)) * 34, 712 + 3 * Math.sin(at * 3.7 + seed));
            return [x, y, z];
        }), { seed, size: 1.5 * grown, up: 0.16 });
    };
    people(560, 860, 3);
    people(1040, 1320, 8);
    const front = place.at(960, 724);
    quad(place, { kind: "wood", colour: "#5e3527" }, [-150, 723, 1970, 940], 4, [40, 8]);
    for (const [line, tone] of ["#b9774e", "#a86a45", "#c4835a", "#b27049", "#a5663f", "#bd7c53", "#ad6d47", "#c08058", "#a96b46"].entries()) {
        const [top, bottom] = [724 + line * 21 + line * line * 0.4, 724 + (line + 1) * 21 + (line + 1) ** 2 * 0.4 - 1.4];
        for (let part = -1; part < 6; part++) {
            const shift = (line % 2) * 130 + 34 * Math.sin(line * 5);
            quad(place, { kind: "wood", colour: tone }, [170 + part * 280 + shift, top, 170 + (part + 1) * 280 + shift - 2.4, bottom], 9);
        }
    }
    loose.box({ kind: "wood", colour: "#7d4a35" }, front.x, front.y - 8, -6, 2100 * front.grown, 18, 26, 4);
    for (let lamp = 0; lamp < 27; lamp++) {
        const { x, y, z, grown } = place.at(308 + lamp * 50.4, 724);
        loose.ball({ kind: "glow", colour: "#ffe0a0", glow: 0.6 }, x, y, z + 22 * grown, 4.6 * grown);
    }
    for (const side of [-1, 1]) loose.tube({ kind: "clay", colour: "#4a4654" }, hose.map(([out, row]): Vec => {
        const { x, y, z } = place.at(960 + side * out, row);
        return [x, y, z + 14];
    }), 6, 10);
    place.flat(() => {
        for (const side of [-1, 1]) {
            loose.within(placed(moved(960 + side * 214, 0, 0), spun(Math.PI / 2, 0)), () => {
                for (let band = 0; band < 7; band++) loose.lathe({ kind: "enamel", colour: band % 2 ? "#ffd45c" : "#e2505c" }, 0, 0, -806 + band * 17.6, eased([[33, 0], [35, 1.5], [35, 16], [33, 17.6]], 1), 36);
                loose.lathe({ kind: "metal", colour: "#d8a53c" }, 0, 0, -684, eased([[0, 0], [38, 0], [38, 7], [16, 9], [11, 13], [11, 21], [0, 21]], [0, 2, 2, 2, 2, 2, 0]), 36);
            });
        }
    });
};

const noon = { ...skies.day, bands: ["#4b9fd8", "#8ccbe6", "#dcdfc4", "#f8d9a6"], haze: "#eec9a4", sun: ["#ffd968", "#fff1c8", 0.72] } as const;
const strata = ["#d98a5a", "#c26a45", "#e3a06c", "#b85f40", "#d57f52", "#c9714a", "#e0986a"];
const rimAt = (row: number): number => 1332 + 5 * Math.sin(row * 0.06) + (row > 648 && row < 712 ? 8 * Math.sin(((row - 648) / 64) * Math.PI) : 0);
const farRimAt = (row: number): number => 1318 + 304 * clamp((row - 546) / 288, 0, 1) ** 0.55 + 6 * Math.sin(row * 0.09);
const layCliff = (place: Place): void => {
    const { toys, front } = place;
    const { loose } = toys;
    const low = -430;
    place.range([[230, 540], [330, 470], [372, 412], [500, 408], [548, 476], [610, 500], [650, 452], [742, 448], [790, 506], [860, 480], [900, 424], [1010, 420], [1054, 490], [1130, 512], [1190, 470], [1240, 466], [1300, 520], [1420, 540]], 6200, { colour: "#d9875c", soft: 3, rough: 0.14, kind: "stone" });
    const down = (row: number): Stood => {
        const grown = (front.high - low) / (row - front.eye);
        return { x: 0, y: 2600 * (1 - grown), z: low, grown };
    };
    loose.sheet({ kind: "enamel", colour: "#2fa9d6" }, 24, 24, (across, share) => {
        const { y, z, grown } = down(548 + 400 * share ** 1.4);
        return [960 + (330 + across * 330) * grown, y, z];
    });
    for (const side of [0, 1]) for (let stone = 0; stone < 9; stone++) {
        const row = 640 + stone * 32;
        const { y, z, grown } = down(row);
        const x = 960 + (side ? farRimAt(front.eye + ((row - front.eye) * front.high) / (front.high - low)) - 966 : 384 - 6 * stone) * grown;
        loose.blob({ kind: "stone", colour: strata[(stone + side) % 7] }, x, y, z, 26 * grown, 30 * grown, 15 * grown, 0.3, stone + side * 20, 1.4, 16);
        loose.within(placed(moved(0, 0, z)), () => surf(place, { x, y, z, grown }, 26, 30));
    }
    const lip = 834;
    const cliff = (edgeAt: (row: number) => number, side: number, away: number, highs: readonly number[]): void => {
        let z = 0;
        const [far, near] = [place.at(away, 546), place.at(away, lip)];
        for (const [band, high] of highs.entries()) {
            const out = band ? 10 + 16 * (band % 2) : 0;
            const loop = Array.from({ length: 36 }, (_, step): Flat => {
                const row = lip - (lip - 546) * (step / 35) ** 0.8;
                const { x, y } = place.at(edgeAt(row), row);
                return [x + side * (out + 5 * Math.sin(step * 1.7 + out)), step ? y : y - out];
            });
            loose.slab({ kind: band ? "stone" : "sand", colour: band ? strata[band] : "#e2aa6b" }, [[...loop, [far.x, far.y], [near.x, near.y - out]]], (z -= high), high + (band && 4), Math.min(16, high * 0.45), 5);
        }
    };
    cliff(farRimAt, 1, 1900, [16, 48, 66, 56, 74, 88, 110]);
    cliff(rimAt, -1, 120, [14, 30, 34, 30, 40, 60]);
    for (const row of [594, 784]) {
        quad(place, { kind: "clay", colour: "#66646d" }, [230, row - 34, 1324, row + 34], 1.4);
        for (const side of [-1, 1]) quad(place, { kind: "painted", colour: "#efe3cc" }, [230, row + side * 30 - 1.6, 1296, row + side * 30 + 1.6], 2.2);
        for (let dash = 0; dash < 13; dash++) quad(place, { kind: "painted", colour: "#fff3d8" }, [336 + dash * 76, row - 3, 372 + dash * 76, row + 3], 2.4);
        for (let tooth = 0; tooth < 4; tooth++) for (const line of [0, 1]) quad(place, { kind: "painted", colour: (tooth + line) % 2 ? "#fff6e6" : "#2f2d35" }, [1296 + line * 14, row - 34 + tooth * 17, 1310 + line * 14, row - 17 + tooth * 17], 2.6);
    }
    place.put(buttes(), 470, 552, { size: 0.72, turn: 0.3 });
    place.put(buttes(), 1010, 548, { size: 0.56, turn: -0.4 });
    for (const [variant, px, row, size] of [[0, 690, 557, 0.72], [2, 846, 555, 0.6], [4, 352, 558, 0.85]] as const) place.put(saguaro(variant), px, row, { size });
    place.put(cart(1), 1236, 556, { size: 0.62, turn: 0.1 });
    place.put(saguaro(1), 1566, 606, { size: 0.86 });
    place.put(agave(1), 1500, 578, { size: 0.5 });
    const sign = place.at(1120, 557);
    place.flat(() => {
        loose.box(timber, 1120, 516, -6, 9, 100, 9, 2);
        loose.within(placed(moved(1120, 452, 0), spun(Math.PI / 4)), () => {
            loose.box(ink, 0, 0, 0, 72, 72, 6, 5);
            loose.box({ kind: "enamel", colour: "#ffc53a" }, 0, 0, 2, 64, 64, 6, 4);
        });
        loose.box(ink, 1120, 443, 6, 11, 30, 5, 2.4);
        loose.ball(ink, 1120, 470, 9, 6.4, 6.4, 4);
    }, -sign.y);
    for (const [variant, px, row, size] of [[1, 1306, 556, 0.5], [3, 1300, 682, 0.56], [0, 350, 682, 0.55]] as const) place.put(models.rock(variant), px, row, { size, tint: strata[variant] });
    for (const [px, row, size] of [[520, 684, 0.62], [900, 678, 0.55], [1130, 686, 0.5], [640, 716, 0.6]] as const) place.put(agave(px % 3), px, row, { size, turn: px });
    place.put(urchin(2), 780, 684, { size: 0.7 });
    place.put(skullToy(0), 1016, 712, { size: 0.6, turn: 0.2 });
};

const seatAt = 330;
const layTavern = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    const back = 2250;
    const hang = (mould: Mould, px: number, row: number, away: number, stand: Parameters<Place["put"]>[3]) => place.put(mould, px, row, stand, place.on(px, row, away));
    for (let plank = 0; plank < 26; plank++) loose.box({ kind: "wood", colour: ["#8a5a3a", "#7d5034", "#956341"][(plank * 7) % 3], along: 1 }, -900 + plank * 146, -1200, -190, 141, 2100, 30, 4);
    place.flat(() => {
        loose.box({ kind: "wood", colour: "#4a2f20" }, 960, 380, -40, 1700, 600, 20, 2);
        for (let plank = 0; plank < 23; plank++) loose.box({ kind: "wood", colour: ["#a06a45", "#94603d", "#ab744d"][(plank * 5) % 3], along: 2 }, 270 + plank * 62, 380, -20, 60, 560, 20, 4);
        loose.box({ kind: "wood", colour: "#6f4630" }, 960, 172, -6, 1500, 30, 26, 6);
        for (const px of [604, 1316]) loose.box({ kind: "wood", colour: "#6f4630", along: 2 }, px, 390, -6, 34, 560, 24, 6);
    }, back);
    hang(windowView(4), 960, 492, back - 20, { size: 3.1, tint: "#8a5a3a" });
    for (const [px, row, variant] of [[452, 294, 1], [452, 404, 2], [1468, 294, 2], [1468, 404, 0]] as const) {
        const spot = place.on(px, row, back - 60);
        loose.box({ kind: "wood", colour: "#7a4d33" }, spot.x, spot.y, spot.z - 10, 232 * spot.grown, 70, 12 * spot.grown, 4);
        for (let each = 0; each < 6; each++) hang(((each + variant) % 3 ? flask : jar)((each * 3 + variant) % 5), px - 92 + each * 37, row - 5, back - 66, { size: 1.55 + 0.5 * luck(each + variant * 7, 3), turn: each });
    }
    hang(picture(5), 700, 372, back - 20, { size: 1.5, tint: "#d9a94c" });
    hang(picture(1), 1220, 372, back - 20, { size: 1.5, tint: "#d9a94c" });
    for (const [px, row, size, away] of [[350, 650, 9, 2000], [428, 664, 8.4, 1900], [386, 592, 7.4, 2000], [1562, 652, 9.4, 2000]] as const) hang(barrel(), px, row, away, { size, turn: px });
    hang(crate(), 1474, 662, 1900, { size: 8, turn: 0.2 });
    for (const side of [-1, 1]) {
        const px = 960 + side * 236;
        place.flat(() => {
            loose.tube(iron, [[px, 130, 0], [px, 250, 0]], 3, 8);
            loose.within(placed(moved(px, 0, 0), spun(Math.PI / 2, 0)), () => {
                loose.lathe(iron, 0, 0, -266, eased([[0, 0], [32, 0], [32, 6], [14, 18], [5, 22], [0, 22]], [0, 2, 2, 3, 2, 0]), 24);
                loose.lathe(iron, 0, 0, -340, eased([[0, 0], [27, 0], [32, 6], [32, 12], [0, 12]], [0, 2, 2, 2, 0]), 24);
                loose.lathe({ kind: "glow", colour: "#ffcf80", glow: 0.42 }, 0, 0, -329, eased([[0, 0], [25, 0], [25, 64], [0, 64]], 3), 24);
                for (let bar = 0; bar < 6; bar++) loose.tube(iron, [[Math.cos(bar * 1.047) * 28, Math.sin(bar * 1.047) * 28, -330], [Math.cos(bar * 1.047) * 28, Math.sin(bar * 1.047) * 28, -264]], 1.8, 6);
            });
        }, 1300);
        const { x, y, z } = place.on(px, 300, 1200);
        toys.light([x, y, z], 1900, "#ffc47a", 1.5);
    }
    const loopOf = (grown: number): Flat[] => {
        const corners: Flat[] = [[960 - 536 * grown, 726 - 134 * grown], [960 + 536 * grown, 726 - 134 * grown], [960 + 612 * grown, 726 + 146 * grown], [960 - 612 * grown, 726 + 146 * grown]];
        const spots = corners.map(([px, row]) => place.on(px, row, place.front.reachOf(row) - 2600));
        return spots.flatMap(({ x, y }, corner) => {
            const [before, after] = [spots[(corner + 3) % 4], spots[(corner + 1) % 4]];
            const near = (to: { x: number; y: number }): Flat => { const far = Math.hypot(to.x - x, to.y - y); return [x + ((to.x - x) / far) * 90, y + ((to.y - y) / far) * 90]; };
            const [from, to] = [near(before), near(after)];
            return Array.from({ length: 8 }, (_, step): Flat => { const share = step / 7; return [from[0] * (1 - share) ** 2 + 2 * x * share * (1 - share) + to[0] * share ** 2, from[1] * (1 - share) ** 2 + 2 * y * share * (1 - share) + to[1] * share ** 2]; });
        });
    };
    loose.slab({ kind: "wood", colour: "#8a5535" }, [loopOf(1)], -60, 60, 14, 5);
    loose.slab({ kind: "felt", colour: "#3f8a5c" }, [loopOf(0.9)], -2, 5, 2);
    loose.tube(brass, [...loopOf(0.9), loopOf(0.9)[0]].map(([x, y]): Vec => [x, y, 3]), 3.4, 8);
    toys.rises.push(() => 3);
    for (const side of [-1, 1]) for (const [grown, skin] of [[1, { kind: "painted", colour: "#f0dfae" }], [0.93, { kind: "painted", colour: "#d9bf80" }]] as const) loose.tube(skin, Array.from({ length: 73 }, (_, step): Vec => {
        const { x, y } = place.at(960 + side * seatAt + Math.cos((step / 72) * whole) * 206 * grown, 722 + Math.sin((step / 72) * whole) * 92 * grown);
        return [x, y, 3.4];
    }), 2.6, 6);
    const bowl = place.at(960, 742);
    loose.within(placed(moved(bowl.x, bowl.y, 3), sized(bowl.grown)), () => {
        loose.lathe({ kind: "wood", colour: "#7a4a2f" }, 0, 0, 0, eased([[0, 0], [62, 0], [92, 26], [86, 28], [60, 8], [0, 8]], [0, 5, 3, 2, 6, 0]), 56);
        loose.lathe({ kind: "felt", colour: "#b4424a" }, 0, 0, 8, eased([[0, 0], [62, 0], [0, 3]], [0, 2, 0]), 40);
    });
    for (const [variant, px, row, size, turn] of [[5, 452, 636, 2.1, 0.2], [5, 1474, 640, 2.1, -2.6], [0, 1396, 622, 1.7, 0.4]] as const) place.put(cup(variant), px, row, { size, turn });
    for (const [px, row, count] of [[520, 630, 4], [552, 640, 2], [1420, 652, 3], [930, 634, 3], [968, 628, 5], [998, 640, 2]] as const) for (let coin = 0; coin < count; coin++) {
        const { x, y, grown } = place.at(px + 2 * Math.sin(coin * 9 + px), row);
        loose.lathe({ kind: "metal", colour: "#ffc83a" }, x, y, 3 + coin * 5.4 * grown, eased([[0, 0], [14, 0], [14, 5], [11, 5], [10, 4], [0, 4]].map(([reach, up]): Flat => [reach * grown, up * grown]), [0, 1, 1, 0.5, 0.5, 0]), 24);
    }
};

const stages: { [kind in DuelKind]: Stage } = {
    plank: { front: new Front({ foot: 800, horizon: 607, sky: "evening", sun: [1130, 578], deep: 4200, seed: 3 }), clouds: 4, lay: laySea },
    draw: { front: new Front({ foot: 806, horizon: 640, sky: noon, sun: [1250, 282], deep: 3600, seed: 5 }), clouds: 2, lay: layStreet },
    tug: { front: new Front({ foot: 742, horizon: 590, sky: "day", deep: 3400, seed: 9 }), clouds: 4, lay: layFarm },
    pump: { front: new Front({ foot: 806, horizon: 646, sky: dusk, sun: [700, 268], deep: 3600, seed: 12, mood: { lamp: [-0.55, 0.5, 0.67], tint: [1.06, 0.86, 0.92], front: 1.5, exposure: 1.14 } }), clouds: 3, lay: layFair },
    brake: { front: new Front({ foot: 786, horizon: 536, sky: noon, sun: [1190, 306], deep: 4400, seed: 16 }), clouds: 3, lay: layCliff },
    dice: { front: new Front({ foot: 850, horizon: 584, sky: "room", deep: 1800, seed: 6, mood: { tint: [1.02, 0.86, 0.7], exposure: 1.02, front: 1.9 } }), lay: layTavern },
};

let shown: Front | null = null;
export const castHere = (context: Paint, x: number, row: number, wide: number, tall: number, strength: number): boolean => {
    shown?.cast(context, x, row, wide, tall, { strength });
    return shown !== null;
};

export const drawStage = (context: Paint, kind: DuelKind, now: number): boolean => {
    const { front, clouds = 0, lay } = stages[kind];
    focusOn(`duel ${kind}`);
    shown = front.sky(context, "duel", now, clouds) && front.layer(context, "duel", kind, lay) ? front : null;
    return shown !== null;
};

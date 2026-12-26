import type { Wood } from "../../MiniGames/Timber.ts";
import { block, disc, shade } from "../../Scenery.ts";
import { alpha, drawGlow } from "../../Theme.ts";
import { cow, horse, owl } from "../Beasts.ts";
import { flamePhases, torchFlame } from "../CourtLand.ts";
import { campfire } from "../DesertLand.ts";
import { focus, without } from "../Focus.ts";
import type { Place } from "../Front.ts";
import { flatToy, Front, showToy, skies, standing, toned } from "../Front.ts";
import { barrow, beehive, bloom, mallard, stump, sunflower } from "../GardenLand.ts";
import { basket } from "../Indoors.ts";
import { blend, colourOf, froth, smooth } from "../Isle.ts";
import { covePalm, pumpkin } from "../IsleModels.ts";
import { hutOnStilts } from "../LagoonLand.ts";
import { fern } from "../LostTempleModels.ts";
import * as models from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { lumps, moved, placed, sized, spun } from "../Mould.ts";
import { longBoat } from "../Outdoors.ts";
import { person } from "../Folk.ts";
import { snowRock } from "../PoolLand.ts";
import { fieldstone, luck, reed, whole } from "../Props.ts";
import { crab, gull, gullPhases, sandCastle, starfish, tallShip } from "../Seaside.ts";
import { drift, marram } from "../Shores.ts";
import type { Smoke } from "../Smoke.ts";
import { drawPlume, drawPoof, steam } from "../Smoke.ts";
import { drop } from "../Splash.ts";
import type { Box, Wanted } from "../Toys.ts";
import { beaver, beaverLodge, bladeAt, blackFarm, breakfast, choppingBlock, honeyBear, litTent, logged, logHouse, logPile, logRaft, macaw, maple, millWheel, redwood, sawBlade, sawMill, staveChurch, tunnelTree } from "../WoodLand.ts";

type Paint = CanvasRenderingContext2D;
type Camp = Wood["place"];
const [foot, horizon, far] = [902, 566, 2600];
const snow: Skin = { kind: "cotton", colour: "#eef3fb" };
const farBank = (px: number): number => 619 + 4 * Math.sin(px * 0.011) + 2.6 * Math.sin(px * 0.037 + 1);
const nearBank = (px: number): number => 698 + 4.5 * Math.sin(px * 0.013 + 2) + 2.4 * Math.sin(px * 0.041);
const mottled = (one: string, other: string) => (x: number, away: number): string => toned(one, other, Math.min(1, Math.max(0, 0.5 + 1.5 * lumps(x / 150, away / 260, 7))));

const clearing = (place: Place, [low, high]: readonly [string, string], toneAt: (x: number, away: number) => string): void => {
    const { toys, front } = place;
    const [dark, light] = [low, high].map(colourOf);
    toys.loose.wear({ kind: "sand", colour: "#ffffff" });
    toys.loose.weave(161, 27, (side, ring) => {
        const [turn, share] = [(side / 160) * whole, 1.04 * (1 - ring / 26)];
        const [out, up] = [Math.cos(turn), Math.sin(turn)];
        const reach = share * (1 + 0.16 * lumps(out * 2.4, up * 2.4, 4) + 0.08 * lumps(out * 8, up * 8, 2));
        const row = foot + 4 + up * (up < 0 ? 98 : 122) * reach;
        const { x, y } = place.on(960 + out * 480 * reach, 0, front.reachOf(row) - far);
        const worn = lumps(x / 60, y / 110, 8);
        const edge = smooth(0.66, 0.9, share + 0.16 * worn + 0.09 * lumps(x / 15, y / 26, 5));
        toys.loose.dye(blend(blend(dark, light, Math.min(1, Math.max(0, 0.5 + 1.3 * worn))), colourOf(toneAt(x, -y)), 0.55 * edge));
        toys.loose.corner(x, y, toys.heightAt(x, y) + 1.8 - 9 * edge, 0.24 * lumps(x / 24, y / 40, 3), 0.24 * lumps(x / 24, y / 40, 9), 1);
    });
};
const chips = (place: Place, tones: readonly string[]): void => {
    const { loose } = place.toys;
    for (let chip = 0; chip < 54; chip++) {
        const [turn, out] = [chip * 2.399, Math.sqrt((chip + 3) / 57)];
        const { x, y, z } = place.at(960 + Math.cos(turn) * out * 350, foot + 12 + Math.sin(turn) * out * 74);
        const long = 6 + 9 * luck(chip, 3);
        loose.within(placed(moved(x, y, z + 1.4), spun(chip * 1.7), spun(0.16 * Math.sin(chip * 5), 1)), () => (chip % 3 ? loose.box({ kind: "wood", colour: tones[chip % tones.length] }, 0, 0, 0, long, 4 + 3 * luck(chip, 5), 2, 0.8) : loose.tube({ kind: "wood", colour: tones[chip % tones.length] }, [0, 1, 2, 3, 4, 5].map((step): Vec => [Math.cos(step * 0.9) * 4, step * 1.8, 3 + Math.sin(step * 0.9) * 3]), 1.3, 5)));
    }
};
const banks = (place: Place, tints: readonly string[]): void => {
    place.strew([fieldstone], 26, [-40, 616, 1960, 625], { size: [0.7, 1.5], tints, apart: 34, clumps: 1.6, z: -3 });
    place.strew([fieldstone], 26, [-40, 690, 1960, 702], { size: [0.9, 2], tints, apart: 40, clumps: 1.6, z: -3 });
};
const reeds = (place: Place, spots: readonly Flat[], tint: string): void => spots.forEach(([px, row], at) => {
    for (let blade = 0; blade < 5; blade++) place.put(reed(at + blade), px + (blade - 2) * 11 + 5 * Math.sin(at + blade * 3), row + 2.4 * Math.sin(blade * 2.7), { size: 1.3 + 0.5 * luck(at, blade), tint, turn: blade });
});
const leaf = (variant: number): Mould => models.model(`timber leaf${variant % 3}`, (mould) => {
    for (const [turn, long] of [[0, 6], [0.9, 4.6], [-0.9, 4.6], [1.9, 3.4], [-1.9, 3.4]] as const) mould.within(placed(moved(0, 0, 0.8 + 0.3 * variant), spun(turn), spun(-0.2 - 0.14 * (variant % 3), 1)), () => mould.blob({ kind: "clay", colour: "#ffffff", tint: 1 }, long * 0.7, 0, 0, long * 0.8, 2.3, 0.7, 0, 0, 1, 8));
});
const fiery = ["#d64a2c", "#e4702c", "#c93628", "#ec9438", "#b93a2c"];
const embers = ["#f0913a", "#f3b448", "#e2602c", "#f5c85a"];

const layAutumn = (place: Place): void => {
    const { toys } = place;
    const meadow = mottled("#8b8a42", "#a89747");
    toys.blades = 9;
    place.range([[-200, 380], [0, 300], [120, 356], [270, 214], [370, 316], [470, 268], [590, 372], [700, 330], [800, 402], [930, 356], [1060, 418], [1180, 340], [1270, 384], [1420, 252], [1540, 330], [1660, 236], [1770, 318], [1900, 272], [2120, 360]], 5200, { colour: "#5f789f", snow: "#fbf4ea", line: 0.84, soft: 9, rough: 0.8 });
    place.hill("#7f8a50", 250, 488, 1400, 6000, "grass");
    place.hill("#94894a", 1620, 476, 1500, 5200, "grass");
    place.water(["#a9b8a8", "#5f98ac", "#2f7596", "#2a6b8c", "#3f86a0"], 606, { end: 722 });
    place.ground({ kind: "grass", colour: "#a08f42" }, { edge: farBank, lip: 15, rough: 0.5, toneAt: meadow });
    place.ground({ kind: "grass", colour: "#a08f42" }, { back: nearBank, rough: 0.3, toneAt: meadow });
    place.strew([models.pine], 74, [-60, 500, 1980, 568], { size: [0.9, 1.6], tints: ["#3f6b5a", "#4b7655", "#5f7c4c", "#36604f"], apart: 24, turn: 3 });
    for (const [left, right] of [[-60, 600], [1320, 1980]] as const) place.strew([maple], 26, [left, 512, right, 590], { size: [1.3, 2.1], tints: fiery, others: embers, apart: 46 });
    place.strew([models.pine], 15, [600, 566, 1330, 588], { size: [1.7, 2.7], tints: ["#4b7a5c", "#5a835a", "#416e56"], apart: 52, turn: 3 });
    for (const [variant, px, row, size, tint, other] of [[2, 30, 604, 2.5, "#d1452b", "#ec8a36"], [0, 478, 600, 2.1, "#e27a30", "#f2b24a"], [1, 594, 607, 1.9, "#c93a2a", "#e8762e"], [3, 1392, 602, 2, "#e9a23c", "#f6cc62"], [0, 1840, 606, 2.7, "#d64a2c", "#f0913a"], [2, 1580, 598, 2.2, "#dd6a2c", "#f0a43c"]] as const) place.put(maple(variant), px, row, { size, tint, other, turn: px });
    place.put(logHouse(), 244, 613, { size: 1.5, turn: 0.07 });
    place.put(logPile(1), 452, 616, { size: 0.95, turn: -0.1 });
    place.put(choppingBlock(0), 528, 618, { size: 0.9, turn: 0.4 });
    place.put(longBoat(0), 664, 632, { size: 1.15, tint: "#c9473e", other: "#e0b64a", turn: 0.12, z: -2 });
    place.put(beaverLodge(), 1420, 640, { size: 1.45 });
    for (let stick = 0; stick < 22; stick++) place.put(models.model(`timber stick${stick % 4}`, (mould) => logged(mould, [0, 0, 0], 3.4 + (stick % 4) * 0.5, 40 + (stick % 4) * 9, 0, stick, "#8a6242")), 1300 + ((stick * 53) % 260), 641 + ((stick * 7) % 9), { size: 0.9, turn: stick * 1.3, leaning: 0.24 * Math.sin(stick * 3) });
    place.put(models.model("timber dock", (mould) => {
        for (let board = 0; board < 11; board++) mould.box({ kind: "wood", colour: ["#b88a58", "#a5774a", "#c99b66"][board % 3] }, 0, board * 8.4, 9, 46, 7.6, 3, 1);
        for (const x of [-20, 20]) for (const y of [16, 78]) mould.post({ kind: "wood", colour: "#8a6040" }, x, y, -14, 3, 32, 1);
    }), 1716, 614, { size: 1.3 });
    place.put(person({ legs: "sit", arms: "reach", wears: "trousers", shirt: "#c9473e", trousers: "#4f6484", head: "flat", hat: "#7a5a3c", beard: "full", hair: "#8a5a34" }), 1716, 628, { size: 1.6, z: 15 });
    banks(place, ["#a39a8c", "#8d8578", "#b8ad9c"]);
    reeds(place, [[86, 626], [1240, 624], [1900, 627]], "#b89b48");
    clearing(place, ["#8a603c", "#b08554"], meadow);
    chips(place, ["#e9c795", "#f0d5a6", "#d3a86c"]);
    place.strew([leaf], 130, [-40, 700, 1960, 1060], { size: [1.5, 2.7], tints: [...fiery, ...embers], apart: 26, clumps: 1.3, skip: (px, row) => Math.hypot((px - 960) / 330, (row - 906) / 60) < 1 });
    place.strew([models.tuft], 60, [-40, 712, 1960, 1070], { size: [0.9, 1.6], tints: ["#a89a44", "#c2a24a", "#8d8f42"], apart: 40, skip: (px, row) => Math.hypot((px - 960) / 430, (row - 906) / 96) < 1 });
    place.put(logPile(0), 92, 1008, { size: 1.05, turn: 0.12 });
    place.put(models.mushroom(1), 236, 1012, { size: 1.3, tint: "#c9473e" });
    place.put(models.mushroom(2), 268, 1020, { size: 0.9, tint: "#d88a3c" });
    for (const [px, row, size, tint] of [[1858, 1000, 2.6, "#e2822f"], [1790, 1014, 2, "#ec9a3c"], [1822, 1030, 1.5, "#d96a2a"]] as const) place.put(pumpkin(px % 3), px, row, { size, tint, turn: px });
    place.put(basket(0), 1706, 1012, { size: 2.1, tint: "#c99b62" });
};

const logSledge = (): Mould => models.model("timber logSledge", (mould) => {
    for (const side of [-1, 1]) {
        mould.tube({ kind: "wood", colour: "#a5472f" }, [[-56, side * 17, 3], [0, side * 17, 1], [48, side * 17, 3], [66, side * 17, 14], [68, side * 17, 22]], 3, 8);
        for (const x of [-38, 26]) mould.box({ kind: "wood", colour: "#8a5a3a" }, x, side * 17, 2, 6, 6, 15, 1);
    }
    for (const x of [-38, 26]) mould.box({ kind: "wood", colour: "#a8764a" }, x, 0, 16, 9, 50, 6, 1.4);
    for (const [y, z, seed] of [[-15, 34, 1], [15, 33, 2], [0, 55, 3]] as const) logged(mould, [-6, y, z], 13.5, 118, 0, seed, "#7c5a42");
    for (const x of [-40, 28]) mould.tube({ kind: "cloth", colour: "#d9b878" }, Array.from({ length: 13 }, (_, step): Vec => { const turn = (step / 12) * Math.PI; return [x, Math.cos(turn) * 31, 22 + Math.sin(turn) * 48]; }), 1.8, 6);
    mould.blob(snow, -6, 0, 68, 48, 9, 5, 0.2, 2, 1.7, 22);
    for (const side of [-1, 1]) mould.tube({ kind: "wood", colour: "#8a5a3a" }, [[62, side * 13, 14], [120, side * 12, 26], [168, side * 10, 34]], 2, 7);
});
const layWinter = (place: Place): void => {
    const { toys } = place;
    const field = mottled("#dfe7f4", "#eef2fa");
    const firs = ["#3f8570", "#4a917a", "#357565"];
    const snowy = (variant: number) => models.pine(variant, true);
    place.range([[-220, 420], [60, 340], [200, 404], [330, 366], [440, 470], [540, 540], [660, 548], [780, 462], [900, 420], [1040, 452], [1190, 372], [1330, 420], [1460, 330], [1600, 300], [1740, 372], [1880, 330], [2140, 400]], 4400, { colour: "#5c73a8", snow: "#fdf1ee", line: 0.78, soft: 9, rough: 0.85 });
    place.range([[-260, 300], [-90, 262], [30, 330], [110, 404], [190, 470], [300, 536], [410, 572]], 3500, { colour: "#475d92", snow: "#f7f3fa", line: 0.8, soft: 8, rough: 0.85 });
    place.range([[1430, 572], [1560, 520], [1660, 440], [1760, 372], [1880, 296], [2040, 262], [2220, 320]], 3500, { colour: "#475d92", snow: "#f7f3fa", line: 0.8, soft: 8, rough: 0.85 });
    place.hill("#c5d2ea", 1000, 536, 1700, 4200, "cotton");
    place.water(["#e8c6bd", "#86a8d0", "#4a7fb2", "#3f73a8", "#5f91c0"], 606, { end: 722, mirror: [[692, 90, 70, "#ffe4b0", 0.9]] });
    place.ground({ kind: "cotton", colour: "#e6edf8" }, { edge: farBank, lip: 19, rough: 0.6, toneAt: field });
    place.ground({ kind: "cotton", colour: "#e6edf8" }, { back: nearBank, rough: 0.34, toneAt: field });
    place.strew([snowy], 46, [-60, 520, 1980, 568], { size: [0.9, 1.7], tints: firs, apart: 34, turn: 3 });
    for (const [left, right] of [[-60, 210], [430, 600], [1290, 1530], [1830, 1980]] as const) place.strew([snowy], 7, [left, 568, right, 596], { size: [2, 3], tints: firs, apart: 48, turn: 3 });
    place.strew([snowy], 8, [760, 566, 1300, 584], { size: [1.5, 2.3], tints: ["#5a9584", "#4f8a78"], apart: 60, turn: 3 });
    place.put(staveChurch(), 316, 607, { size: 1.24, turn: 0.1 });
    place.put(sawMill(true), 1716, 612, { size: 1.1, turn: -0.06 });
    place.put(logSledge(), 470, 622, { size: 0.86, turn: 0.04 });
    place.put(horse(2), 620, 624, { size: 1.5, turn: 0.04 });
    place.put(person({ legs: "walk", arms: "reach", wears: "trousers", shirt: "#b8453f", trousers: "#3f4f63", head: "beanie", hat: "#e0ad4e", beard: "full", hair: "#c5beb4" }), 664, 632, { size: 1.45, turn: -0.4 });
    for (const [row, count] of [[624, 34], [694, 30]] as const) for (let floe = 0; floe < count; floe++) {
        const px = -40 + ((floe + 0.6 * luck(floe, row)) / count) * 2000;
        const { x, y, grown } = place.on(px, 0, place.front.reachOf(row + 5 * Math.sin(floe * 2.3)) - far);
        toys.loose.blob({ kind: "enamel", colour: floe % 3 ? "#dceaf6" : "#c5def0" }, x, y, 1, (22 + 26 * luck(floe, 4)) * grown, (15 + 10 * luck(floe, 6)) * grown, 5, 0.3, floe, 1.8, 18);
    }
    for (let heap = 0; heap < 74; heap++) {
        const px = -40 + heap * 27 + 9 * Math.sin(heap * 2.1);
        const { x, y } = place.on(px, 0, place.front.reachOf(nearBank(px) + 5) - far);
        toys.loose.blob(snow, x, y, -2, 34 + 16 * luck(heap, 2), 30, 12 + 7 * luck(heap, 5), 0.24, heap, 1.6, 18);
    }
    place.strew([snowRock], 13, [-40, 684, 1960, 700], { size: [0.8, 1.4], tints: ["#8e9ab4", "#7f8ba8", "#a3adc2"], apart: 90, clumps: 1.2, z: -4 });
    clearing(place, ["#94827a", "#b7a69c"], field);
    chips(place, ["#e9c795", "#f0d5a6", "#d3a86c"]);
    for (const aside of [0, 44]) place.strip({ kind: "cotton", colour: "#b9c9e6" }, [[-60, 978 + aside, 20], [150, 930 + aside * 0.8, 18], [380, 836 + aside * 0.5, 15], [560, 752 + aside * 0.3, 11], [650 + aside * 0.5, 706, 8]], 1);
    place.put(logPile(0), 104, 1010, { size: 1.05, turn: 0.1 });
    for (const [px, row, wide] of [[104, 918, 40], [98, 1012, 104], [1822, 1016, 90]] as const) {
        const { x, y } = place.at(px, 1010);
        if (row > 1000) toys.loose.blob(snow, x, y + 24, -2, wide, 26, 13, 0.24, px, 1.7, 26);
    }
    place.put(choppingBlock(1), 1800, 1006, { size: 1.15 });
    place.put(models.pine(1, true), 1888, 1004, { size: 1.1, tint: "#3f8570" });
};

const laySummer = (place: Place): void => {
    const { toys } = place;
    const meadow = mottled("#5c913b", "#73a144");
    const firs = ["#2f6a48", "#3a7650", "#275c42", "#44805a"];
    toys.blades = 9;
    place.range([[-220, 420], [120, 366], [420, 408], [760, 382], [1080, 424], [1420, 356], [1760, 398], [2140, 352]], 5600, { colour: "#4f8a86", soft: 60, rough: 0.34, kind: "felt" });
    place.range([[-220, 470], [200, 432], [560, 482], [900, 458], [1240, 492], [1600, 424], [2140, 462]], 3900, { colour: "#2f6e50", soft: 50, rough: 0.4, kind: "felt" });
    place.hill("#7fae50", 230, 520, 1300, 3900, "grass");
    place.hill("#76a64a", 1560, 512, 1500, 3700, "grass");
    place.water(["#a9d8d4", "#4fa6bd", "#2482a6", "#1f769c", "#3f93b2"], 606, { end: 722 });
    place.ground({ kind: "grass", colour: "#70a344" }, { edge: farBank, lip: 15, rough: 0.5, toneAt: meadow });
    place.ground({ kind: "grass", colour: "#70a344" }, { back: nearBank, rough: 0.3, toneAt: meadow });
    place.strew([models.pine], 120, [-60, 436, 1980, 540], { size: [0.55, 0.95], tints: firs, apart: 17, turn: 3 });
    place.strew([models.pine], 44, [-60, 540, 1980, 572], { size: [1.4, 2.3], tints: firs, apart: 32, turn: 3, skip: (px) => px > 700 && px < 860 });
    for (const [left, right] of [[-60, 150], [480, 640], [1850, 1980]] as const) place.strew([models.pine, models.oak], 6, [left, 574, right, 600], { size: [2.3, 3.3], tints: ["#3a7650", "#44805a", "#5f9a4a"], apart: 48, turn: 3 });
    place.put(models.church(), 780, 562, { size: 0.78, tint: "#fff5e2", other: "#a5543f", turn: 0.4 });
    place.put(blackFarm(), 292, 612, { size: 1.42, turn: 0.1 });
    place.put(sawMill(), 1716, 612, { size: 1.1, turn: -0.06 });
    for (const [at, px] of [474, 516, 560].entries()) place.put(beehive(), px, 617 - (at % 2) * 4, { size: 1.05, turn: 0.2 - at * 0.2 });
    place.put(cow(1), 128, 622, { size: 1.25, turn: 0.3 });
    place.put(cow(1, true), 40, 612, { size: 1.15, turn: 2.8 });
    place.fence("wattle", [[1330, 612], [1430, 616]], { size: 1.3 });
    place.put(mallard(0), 1240, 652, { size: 0.9, z: 0 });
    place.put(mallard(1), 1196, 660, { size: 0.9, z: 0, turn: 0.3 });
    const { loose } = toys;
    const at = place.at(1512, 612);
    loose.within(placed(moved(at.x, at.y, at.z), sized(1.1 * at.grown)), () => {
        loose.box({ kind: "wood", colour: "#a8764a" }, -40, -16, 104, 190, 30, 5, 1.4);
        for (const y of [-30, -2]) loose.box({ kind: "wood", colour: "#94653f" }, -40, y, 106, 190, 4, 12, 1.2);
        loose.box({ kind: "water", colour: "#7cc3d6" }, -40, -16, 109, 188, 24, 5, 1);
        for (const x of [-120, -70]) for (const y of [-28, -4]) loose.box({ kind: "wood", colour: "#8a5d3b", along: 2 }, x, y, -10, 8, 8, 114, 1.4);
    });
    banks(place, ["#a8a196", "#8f8a80", "#bdb4a6"]);
    reeds(place, [[90, 628], [1286, 626], [1916, 628]], "#6f9a45");
    clearing(place, ["#94683f", "#ba8c58"], meadow);
    chips(place, ["#e9c795", "#f0d5a6", "#d3a86c"]);
    for (const [left, top, right, bottom, count] of [[-40, 596, 700, 612, 40], [-40, 716, 500, 880, 46], [1420, 716, 1960, 880, 46], [-40, 960, 560, 1050, 34], [1360, 960, 1960, 1050, 34]] as const) place.strew([bloom], count, [left, top, right, bottom], { size: [0.8, 1.5], tints: ["#ffffff", "#ffd04a", "#e8607a", "#7f9be0"], apart: 24, clumps: 1.7 });
    place.strew([models.tuft], 60, [-40, 712, 1960, 1070], { size: [0.9, 1.6], tints: ["#74a945", "#8fba50", "#649c42"], apart: 40, skip: (px, row) => Math.hypot((px - 960) / 430, (row - 906) / 96) < 1 });
    place.put(logPile(2), 104, 1010, { size: 1, turn: 0.12 });
    place.put(barrow(0), 1716, 1016, { size: 1.5 });
    for (const [variant, px, size] of [[0, 1830, 1.1], [1, 1872, 0.96], [2, 1902, 1.14]] as const) place.put(sunflower(variant), px, 1008 + variant * 4, { size });
};

const layShore = (place: Place): void => {
    const { toys } = place;
    const sand = mottled("#ecd2a0", "#f4e0b6");
    const palms = ["#5fa552", "#72b254", "#4f9a5a"];
    place.water(["#cdeee0", "#63cbd0", "#2ea6c0", "#2f9fbd", "#58c4c4", "#a5e6cf"], 566, { kind: "sea", end: 730 });
    for (const [tone, px, row, wide, away] of [["#6fa588", 250, 500, 700, 3900], ["#7fae7c", 1500, 482, 860, 3700], ["#83b58c", 1120, 540, 380, 3500]] as const) place.hill(tone, px, row, wide, away, "felt", 0.16);
    const isle = (px: number, row: number, wide: number) => {
        const { x, y, grown } = place.on(px, 0, place.front.reachOf(row) - far);
        const [reach, back] = [wide * grown, 230 * grown];
        toys.rises.push((atX, atY) => 26 * Math.max(0, 1 - Math.hypot((atX - x) / reach, (atY - y) / back) ** 2));
        toys.swell(x, y, reach, back, Array.from({ length: 9 }, (_, ring) => [ring / 8, 26 * (1 - (ring / 8) ** 2) - 2, { kind: ring < 4 ? "grass" : "sand", colour: ring < 4 ? "#8fb455" : "#efd8a8" }] as const), 0.1);
        froth(toys.loose, Array.from({ length: 65 }, (_, step): Flat => [x + Math.cos((step / 64) * whole) * reach * 1.02, y + Math.sin((step / 64) * whole) * back * 1.04]), 1, 6, (share) => 8 + 7 * lumps(share * 30, 1, 2), true);
    };
    isle(196, 632, 250);
    isle(1760, 634, 270);
    for (const [variant, px, row, size, turn] of [[0, 96, 626, 3.9, 0.4], [1, 214, 632, 4.4, 2.6], [2, 330, 628, 3.4, 1.2], [0, 40, 634, 3, 4], [1, 1872, 626, 4.2, 0.7], [0, 1700, 624, 3.5, 3], [2, 1920, 632, 3.2, 2]] as const) place.put(covePalm(variant), px, row, { size, turn, tint: palms[variant] });
    place.strew([fern, models.bush], 16, [30, 622, 360, 640], { size: [1.1, 1.7], tints: palms, apart: 26 });
    place.strew([fern, models.bush], 12, [1660, 622, 1930, 640], { size: [1.1, 1.7], tints: palms, apart: 26 });
    place.put(hutOnStilts(), 1572, 650, { size: 2.1, turn: -0.1 });
    place.put(longBoat(4), 548, 676, { size: 1.1, tint: "#c9473e", other: "#f1e6d2", turn: 0.24, z: 0 });
    place.ground({ kind: "sand", colour: "#f0d9ab" }, { back: nearBank, rough: 0.3, toneAt: sand });
    const { x, y } = place.on(960, 0, 0);
    froth(toys.loose, Array.from({ length: 121 }, (_, step): Flat => {
        const px = -100 + step * 17.7;
        const spot = place.on(px, 0, place.front.reachOf(nearBank(px) + 3) - far);
        return [spot.x, spot.y];
    }), 4, 8, (share) => 17 + 11 * lumps(share * 50, x, y), false);
    place.strip({ kind: "sand", colour: "#d9bc88" }, Array.from({ length: 24 }, (_, step): readonly [number, number, number] => [-60 + step * 88, nearBank(-60 + step * 88) + 6, 34]), 4);
    place.strew([models.rock], 9, [-40, 708, 1960, 722], { size: [0.8, 1.4], tints: ["#b5a58c", "#a39a8f", "#c7b594"], apart: 110, clumps: 1.8, z: -2 });
    clearing(place, ["#c69f68", "#dcb980"], sand);
    chips(place, ["#c98f5a", "#a8703f", "#e9c795"]);
    place.strew([marram], 20, [-40, 730, 560, 1060], { size: [1, 1.7], tints: ["#a9b45c", "#8fa552"], apart: 60, clumps: 1.6 });
    place.strew([marram], 20, [1380, 730, 1960, 1060], { size: [1, 1.7], tints: ["#a9b45c", "#8fa552"], apart: 60, clumps: 1.6 });
    place.strew([starfish], 9, [-20, 724, 1940, 1050], { size: [0.6, 0.9], tints: ["#e8705a", "#f0a04a", "#d9607a"], apart: 180, skip: (px, row) => Math.hypot((px - 960) / 460, (row - 906) / 110) < 1 });
    place.put(drift(0), 150, 1010, { size: 1.9, turn: 0.2 });
    place.put(crab(), 330, 1006, { size: 1.5 });
    place.put(sandCastle(0), 1806, 1010, { size: 1.2, tint: "#e6c48c" });
    place.put(drift(1), 1650, 1022, { size: 1.3, turn: 2.8 });
};

const lantern = (place: Place, px: number, row: number, reach: number, power: number): void => {
    const { x, y, z, grown } = place.at(px, row);
    place.toys.light([x, y + 30, z + 40 * grown], reach * grown, "#ffb65c", power);
};
const layNight = (place: Place): void => {
    const { toys } = place;
    const floor = mottled("#4c6c4a", "#6a7a4c");
    toys.blades = 6;
    place.water(["#4f97dc", "#1f68b8", "#0f4c98", "#0c4288", "#2a70ba"], 606, { end: 722, mirror: [[420, 64, 150, "#fff3cf", 1], [292, 44, 90, "#ff9a3c", 1], [1676, 40, 90, "#ff9a3c", 0.9]] });
    place.ground({ kind: "grass", colour: "#64664a" }, { edge: farBank, lip: 15, rough: 0.5, toneAt: floor });
    place.ground({ kind: "grass", colour: "#64664a" }, { back: nearBank, rough: 0.3, toneAt: floor });
    place.strew([models.pine], 64, [-60, 567, 1980, 573], { size: [1.5, 3.7], tints: ["#3f6f6a", "#46787a", "#386460"], apart: 36, turn: 3 });
    for (const [at, [px, row, size]] of ([[140, 590, 0.86], [500, 588, 0.82], [660, 586, 0.78], [806, 583, 0.66], [1130, 584, 0.72], [1270, 588, 0.8], [1450, 590, 0.86], [1880, 590, 0.86]] as const).entries()) place.put(redwood(at), px, row, { size, turn: 0 });
    place.put(redwood(0), 20, 616, { size: 1.3 });
    place.put(redwood(1), 578, 606, { size: 0.94 });
    place.put(redwood(2), 1352, 604, { size: 0.96 });
    place.put(tunnelTree(), 1660, 616, { size: 1.04 });
    place.put(redwood(1), 1930, 618, { size: 1.24 });
    place.put(litTent(0), 176, 616, { size: 1.36, turn: 0.2, tint: "#e8a44a", other: "#b5533c" });
    place.put(litTent(1), 452, 612, { size: 1.24, turn: -0.24, tint: "#d8703a", other: "#8a4a3a" });
    place.put(campfire(), 316, 628, { size: 1.3 });
    const folk = { wears: "trousers", trousers: "#55698c" } as const;
    place.put(stump(1), 258, 632, { size: 1.1 });
    place.put(stump(1), 372, 632, { size: 1.1 });
    place.put(person({ ...folk, legs: "sit", arms: "reach", shirt: "#c9685a", head: "beanie", hat: "#e0ad4e" }), 258, 633, { size: 1.4, z: 15, turn: 0.8 });
    place.put(person({ ...folk, legs: "sit", arms: "lap", shirt: "#6f95b8", head: "bob" }), 372, 633, { size: 1.4, z: 15, turn: -0.8 });
    place.strung("lanterns", [[120, 436], [330, 452], [560, 420]], 2060, { sag: 26, size: 1.2, tones: ["#ffc566", "#f08a4b", "#ffe2a0"] });
    place.strew([fern], 44, [-40, 588, 1960, 612], { size: [1.2, 2], tints: ["#4f8a5a", "#5f9a5c", "#437a5a"], apart: 40, skip: (px) => (px > 120 && px < 500) || Math.abs(px - 1660) < 60 });
    lantern(place, 316, 622, 300, 1.3);
    lantern(place, 1660, 628, 230, 0.9);
    place.flat(() => {
        toys.loose.tube({ kind: "stone", colour: "#6b4636", along: 1 }, [[1322, 322, 0], [1262, 312, 10], [1216, 296, 14]], (share) => 8 - 5 * share, 9);
        toys.copy(owl(0), placed(moved(1250, 306, 14), sized(1.15), spun(Math.PI / 2, 0)));
    }, 2200);
    banks(place, ["#7f8a94", "#6d7884", "#96a0a6"]);
    clearing(place, ["#59483c", "#75604a"], floor);
    chips(place, ["#d9b98a", "#c9a676", "#b58c60"]);
    place.strew([models.tuft], 60, [-40, 712, 1960, 1070], { size: [0.9, 1.6], tints: ["#64724a", "#7a7a50", "#566a4c"], apart: 40, skip: (px, row) => Math.hypot((px - 960) / 430, (row - 906) / 96) < 1 });
    for (const [left, right] of [[-40, 460], [1460, 1960]] as const) place.strew([fern], 11, [left, 712, right, 900], { size: [1, 1.7], tints: ["#4f8a5a", "#5f9a5c", "#437a5a"], apart: 90 });
    place.put(logPile(0), 88, 1010, { size: 1, turn: 0.1 });
    place.put(choppingBlock(1), 250, 1010, { size: 1.05 });
    lantern(place, 256, 1030, 280, 0.8);
    for (const [variant, px, row, size] of [[0, 1800, 1010, 2.2], [1, 1850, 1020, 1.5], [2, 1750, 1024, 1.2]] as const) place.put(models.mushroom(variant), px, row, { size, tint: "#7f9be0" });
    place.strew([fern], 5, [1660, 990, 1940, 1040], { size: [1.3, 1.9], tints: ["#4f8a5a", "#437a5a"], apart: 60 });
};

const golden = { ...skies.day.mood, tint: [1.1, 1, 0.86] as Vec };
export const camps: { [camp in Camp]: { front: Front; lay: (place: Place) => void; clouds: number } } = {
    autumn: { lay: layAutumn, clouds: 4, front: new Front({ foot, horizon, seed: 31, sun: [430, 236, 50], sky: { ...skies.day, bands: ["#4b93d0", "#8cc1e0", "#dfddc4", "#ffdf9f"], haze: "#ddd2b4", reach: 10000, cloud: "#fff4e2", mood: golden } }) },
    winter: { lay: layWinter, clouds: 3, front: new Front({ foot, horizon, seed: 12, sun: [692, 436, 44], sky: { ...skies.day, bands: ["#6a8dcc", "#aeb6e2", "#f0c5bd", "#ffdfac"], haze: "#c9c3e0", reach: 9000, cloud: "#fbe3e2", sun: ["#fff0c4", "#ffd9a0", 0.85], mood: { ...skies.day.mood, lamp: [-0.66, 0.4, 0.62], tint: [1.06, 0.98, 0.96] } } }) },
    summer: { lay: laySummer, clouds: 5, front: new Front({ foot, horizon, seed: 5, sun: [430, 200, 50], sky: { ...skies.day, haze: "#c8e2dc" } }) },
    shore: { lay: layShore, clouds: 5, front: new Front({ foot, horizon, seed: 9, sun: [430, 210, 54], sky: { ...skies.day, bands: ["#3fa9e2", "#7dd0ec", "#c5ecec", "#fdf2d4"], haze: "#cfeceb", reach: 9000 } }) },
    night: { lay: layNight, clouds: 2, front: new Front({ foot, horizon, seed: 17, sky: { ...skies.night, haze: "#7fa5c4", reach: 7000 }, sun: [420, 230, 50] }) },
};

const seen = (camp: Camp, px: number, row: number, size: number, [x, y, z]: Vec): Flat => {
    const { eye, high } = camps[camp].front;
    const grown = high / (row - eye);
    const nearer = grown - (y * size * grown) / far;
    return [960 + ((px - 960 + x * size) * grown) / nearer, eye + (high - z * size * grown) / nearer];
};
const kept = (key: string, box: Box, mould: () => Mould, size: number, way = 1): Wanted => ({ key: `timber ${key}`, box, floats: true, build: standing((toys) => toys.copy(mould(), sized(way * size, size, size))) });
const lengths = [150, 112, 170, 130];
const wheelRow = 670;
const inWater = (context: Paint, row: number, draw: () => void): void => {
    context.save();
    context.beginPath();
    context.rect(0, 0, 1920, row);
    context.clip();
    draw();
    context.restore();
};
const logToy = (kind: number, camp: Camp): Wanted => {
    const look = camp === "winter" || camp === "night" ? camp : "day";
    return flatToy(`timber log${kind} ${look}`, [lengths[kind] + 40, 80], (mould) => mould.within(placed(spun(-0.24, 0), spun(kind % 2 ? 0.42 : -0.36, 1)), () => {
        const reach = [16, 13, 17, 14][kind];
        logged(mould, [0, 0, 0], reach, lengths[kind], 0, kind, look === "night" ? "#4a5168" : ["#94694a", "#85603f", "#a3775a", "#8a6242"][kind], look === "night" ? ["#9aa3bd", "#6b7694"] : undefined);
        if (look === "winter") for (let heap = 0; heap < 6; heap++) mould.blob(snow, (heap / 5 - 0.5) * lengths[kind] * 0.86, -reach * 0.84, 2, 17, 5.4, reach * 0.8, 0.24, heap + kind, 1.6, 16);
        else for (let moss = 0; moss < 4; moss++) mould.blob({ kind: "foliage", colour: look === "night" ? "#4a6a62" : "#7f9a48" }, (luck(moss, kind + 2) - 0.5) * lengths[kind], -reach * 0.86, 5, 11 + 7 * luck(moss, 5), 3.4, 8, 0.5, moss + kind, 1.8, 12);
        mould.within(moved((kind % 2 ? 0.2 : -0.24) * lengths[kind], -reach * 0.8, 4), () => mould.tube({ kind: "stone", colour: look === "night" ? "#4a5168" : "#85603f" }, [[0, 4, 0], [3, -9, 1], [8, -15, 2]], (share) => 4.6 - 2 * share, 8));
    }));
};
const wakeToy = (kind: number, camp: Camp): Wanted => flatToy(`timber wake${kind} ${camp === "night"}`, [lengths[kind] + 90, 40], (mould) => {
    const foam: Skin = { kind: "cotton", colour: camp === "night" ? "#6f93bf" : "#eafaf8" };
    mould.tube(foam, Array.from({ length: 25 }, (_, step): Vec => [(step / 24 - 0.5) * (lengths[kind] + 16), 5 * Math.sin((step / 24) * Math.PI) + 1.4 * Math.sin(step * 1.9 + kind), 0]), (share) => 0.6 + 2 * Math.sin(share * Math.PI) ** 0.6 + 0.9 * Math.sin(share * 31 + kind), 7);
    for (const [x, y, long] of [[-0.62, 5, 16], [0.6, 7, 20], [-0.1, 12, 30]] as const) mould.tube(foam, [0, 1, 2, 3, 4].map((step): Vec => [x * lengths[kind] + (step / 4 - 0.5) * long, y + Math.sin(step * 0.8) * 1.2, 0]), (share) => 1.5 * Math.sin(share * Math.PI) + 0.3, 6);
});
const wheelPhases = 4;
const wheelToy = (step: number, icy: boolean): Wanted => flatToy(`timber wheel${step} ${icy}`, [196, 196], (mould) => millWheel(mould, (step / wheelPhases) * (Math.PI / 4), icy));
const drawWheel = (context: Paint, camp: "summer" | "winter", now: number): void => {
    const [turn, icy] = [now / 1500, camp === "winter"];
    const step = Math.round(turn / (Math.PI / 4 / wheelPhases));
    inWater(context, wheelRow, () => showToy(context, wheelToy(icy ? 0 : wheelPhases - 1 - (step % wheelPhases), icy), 1512, 606, { turn: icy ? 0 : (step - 0.5) * (Math.PI / 4 / wheelPhases) - turn, others: () => (icy ? [] : [0, 1, 2, 3].map((at) => wheelToy(at, false))) }));
    showToy(context, wakeToy(1, camp), 1512, wheelRow - 2);
    if (icy) return;
    const base = context.globalAlpha;
    for (let each = 0; each < 10; each++) {
        const share = (now / 800 + each / 10) % 1;
        context.globalAlpha = base * Math.min(1, share * 8) * (1 - share ** 3);
        showToy(context, drop, 1446 - share * 16 - (each % 3) * 7, 566 + share * share * (wheelRow - 566), { size: 0.62 - 0.3 * share });
    }
    context.globalAlpha = base;
};
const nearReeds: { [camp in Camp]?: { tint: string; spots: readonly number[] } } = { autumn: { tint: "#b89b48", spots: [560, 1500] }, summer: { tint: "#6f9a45", spots: [470, 1610, 1240] } };
const reedsToy = (camp: Camp, tint: string, at: number): Wanted => ({ key: `timber reeds${at} ${camp}`, box: [130, 130, 52], floats: true, build: standing((toys) => {
    for (let blade = 0; blade < 5; blade++) toys.put(reed(at + blade), (blade - 2) * 11 + 5 * Math.sin(at + blade * 3), -2.4 * Math.sin(blade * 2.7), { size: 1.3 + 0.5 * luck(at, blade), tint, turn: blade, z: -7 * Math.sin(((blade + 0.5) / 5) * Math.PI) - 3 * luck(at, blade + 5) });
}) });
const bladeToy = (step: number): Wanted => flatToy(`timber blade${step}`, [100, 60, 20], (mould) => sawBlade(mould, step / 3));
const beaverToy = (pose: number): Wanted => kept(`beaver${pose}`, [130, 90, 34, 10], () => beaver(pose), 1.2);
const bearToy = (pose: number): Wanted => kept(`bear${pose}`, [150, 170, 62], () => honeyBear(pose), 0.98);
const parrotToy = (pose: number): Wanted => kept(`parrot${pose}`, [70, 110, 7], () => macaw(pose), 1.15);
const breakfastToy = kept("breakfast", [170, 130, 42], breakfast, 0.96);
const raftToy = kept("raft", [220, 210, 82], logRaft, 0.96);
const shipToy = (way: 1 | -1): Wanted => kept(`ship${way}`, [260, 230, 80], tallShip, 0.8, way);
const gullToy = (phase: number): Wanted => ({ key: `timber gull${phase}`, box: [70, 130, 15], floats: true, build: gull(phase) });
const flameToy = (phase: number): Wanted => ({ key: `timber flame${phase}`, box: [44, 64, 18], floats: true, build: standing((toys) => toys.loose.within(sized(1.24), () => torchFlame(phase)(toys))) });
const fallToy = (kind: number): Wanted => flatToy(`timber falling${kind}`, [34, 34], (mould) => mould.within(sized(1.5), () => {
    for (const [turn, long] of [[0, 6], [0.9, 4.6], [-0.9, 4.6], [1.9, 3.4], [-1.9, 3.4]] as const) mould.within(placed(spun(turn), spun(-0.2, 1)), () => mould.blob({ kind: "clay", colour: fiery[kind] }, long * 0.7, 0, 0, long * 0.86, 2.6, 1, 0, 0, 1, 10));
    mould.tube({ kind: "clay", colour: "#7a4a2c" }, [[0, 0, 0], [-7, 1, 0]], 0.6, 5);
}));
const three = [0, 1, 2];
const foam: { [camp in Camp]: string } = { autumn: "#fff3d6", winter: "#ffffff", summer: "#ffffff", shore: "#ffffff", night: "#a9c8f0" };

const drawLife: { [camp in Camp]?: (context: Paint, now: number) => void } = {
    autumn: (context, now) => {
        drawPlume(context, steam, 320, 378, now, 1);
        showToy(context, beaverToy([0, 1, 0, 1, 0, 0, 2, 0][Math.floor(now / 380) % 8]), 1412, 578, { others: () => three.map(beaverToy) });
    },
    summer: (context, now) => {
        drawPlume(context, steam, 360, 376, now, 1);
        showToy(context, bladeToy(Math.floor(now / 50) % 3), ...seen("summer", 1716, 612, 1.1, bladeAt), { size: 1.1, others: () => three.map(bladeToy) });
        for (let bee = 0; bee < 5; bee++) {
            const [x, y] = [516 + 74 * Math.sin(now / 900 + bee * 2.1), 556 + 24 * Math.sin(now / 520 + bee * 1.7)];
            disc(context, "#4a3420", x, y, 3.4, 2.6);
            disc(context, "#ffcf3f", x - 1.2, y, 2, 2.4);
            disc(context, alpha("#ffffff", 0.7), x, y - 3.4, 2.6, 1.7, Math.sin(now / 30 + bee));
        }
    },
    shore: (context, now) => {
        const share = (now / 130000 + 0.12) % 2;
        const way = share < 1 ? 1 : -1;
        showToy(context, shipToy(way), 480 + 860 * (share < 1 ? share : 2 - share), 586 + 1.6 * Math.sin(now / 900), { turn: 0.012 * Math.sin(now / 1100), others: () => [shipToy(1), shipToy(-1)] });
        for (const [bird, pace] of [17, 23].entries()) showToy(context, gullToy(Math.floor(now / 64 + bird * 4) % gullPhases), ((now / pace + bird * 900) % 2300) - 190, 250 + bird * 84 + 20 * Math.sin(now / 1300 + bird), { size: 0.9 - bird * 0.2, others: () => Array.from({ length: gullPhases }, (_, phase) => gullToy(phase)) });
    },
    night: (context, now) => {
        for (const [x, y, reach] of [[316, 604, 190], [1676, 590, 130], [250, 950, 110]] as const) drawGlow(context, x, y, reach + 7 * Math.sin(now / 190 + x) + 5 * Math.sin(now / 83 + x), "#ff9d45");
        showToy(context, flameToy(Math.floor(now / 90) % flamePhases), 316, 620, { others: () => Array.from({ length: flamePhases }, (_, phase) => flameToy(phase)) });
        const base = context.globalAlpha;
        for (let fly = 0; fly < 18; fly++) {
            const [x, y] = [60 + ((fly * 379) % 1800) + 34 * Math.sin(now / 1700 + fly), 470 + ((fly * 97) % 330) + 22 * Math.sin(now / 1100 + fly * 2)];
            context.globalAlpha = base * Math.max(0, Math.sin(now / 760 + fly * 1.3));
            drawGlow(context, x, y, 22, "#ffd94a");
            disc(context, "#fff6a8", x, y, 3);
        }
        context.globalAlpha = base;
    },
};
const drawNear: { [camp in Camp]?: (context: Paint, now: number) => void } = {
    autumn: (context, now) => {
        const base = context.globalAlpha;
        if (focus.weather !== "rain") for (let fall = 0; fall < 9; fall++) {
            const share = (now / (9000 + fall * 700) + fall * 0.37) % 1;
            const x = (fall % 2 ? 1330 : 40) + ((fall * 173) % 520) + 40 * Math.sin(share * 9 + fall);
            context.globalAlpha = base * Math.min(1, share * 8, (1 - share) * 8);
            showToy(context, fallToy(fall % 5), x, 380 + share * 340, { turn: share * 11 + fall, others: () => [0, 1, 2, 3, 4].map(fallToy) });
        }
        context.globalAlpha = base;
        shade(context, 1300, 748, 62, 13, 0, 0.34);
        showToy(context, breakfastToy, 1296, 744);
        drawPlume(context, steam, 1318, 660, now, 0.24);
    },
    winter: (context, now) => {
        for (let flake = 0; flake < 54; flake++) disc(context, alpha("#ffffff", 0.86), (flake * 317 + 26 * Math.sin(now / 1400 + flake)) % 1940, ((flake * 211 + (now * (30 + (flake % 5) * 9)) / 1000) % 800) + 60, 2 + (flake % 4) * 0.8);
    },
    summer: (context, now) => {
        const beat = now % 5200;
        shade(context, 624, 748, 56, 13, 0, 0.36);
        showToy(context, bearToy(beat < 1500 ? 0 : beat < 2100 ? 1 : beat < 4600 ? 2 + (Math.floor(beat / 420) % 2) : 1), 620, 744, { others: () => [0, 1, 2, 3].map(bearToy) });
    },
    shore: (context, now) => {
        shade(context, 1318, 752, 96, 15, 0, 0.3);
        showToy(context, raftToy, 1314, 748);
        showToy(context, parrotToy([0, 0, 1, 1, 0, 2, 1, 1][Math.floor(now / 900) % 8]), 1364, 616, { others: () => three.map(parrotToy) });
    },
};
export const drawValley = (context: Paint, camp: Camp, turn: number, now: number): boolean => {
    const { front, lay, clouds } = camps[camp];
    if (camp === "winter") without("rain");
    if (!front.sky(context, `timber ${turn}`, now, clouds) || !front.layer(context, `timber ${turn}`, camp, lay)) return false;
    const [lane, apart, first, deep] = camp === "shore" ? [674, 6, 668, 22] : [646, 16, 634, 50];
    front.hazed(context, 612, () => drawLife[camp]?.(context, now));
    for (let ripple = 0; ripple < 22; ripple++) block(context, alpha(foam[camp], 0.1 + 0.16 * (1 + Math.sin(now / 700 + ripple * 1.9))), ((ripple * 197 + now / 26) % 2040) - 100, first + ((ripple * 17) % deep), 26 + (ripple % 4) * 14, 2.6, 1.3);
    const others = () => [0, 1, 2, 3].flatMap((kind) => [logToy(kind, camp), wakeToy(kind, camp)]);
    for (const kind of [0, 2, 1, 3]) {
        const [x, y] = [((kind * 560 + now / 24) % 2320) - 200, lane + (kind % 2) * apart + 2 * Math.sin(now / 600 + kind)];
        front.hazed(context, y, () => inWater(context, y + 5, () => showToy(context, logToy(kind, camp), x, y, { turn: 0.02 * Math.sin(now / 800 + kind), others })));
        front.hazed(context, y, () => showToy(context, wakeToy(kind, camp), x, y + 3, { others }));
    }
    if (camp === "summer" || camp === "winter") front.hazed(context, wheelRow, () => drawWheel(context, camp, now));
    const near = nearReeds[camp];
    if (near) front.hazed(context, 698, () => near.spots.forEach((x, at) => {
        shade(context, x + 5, nearBank(x) + 3, 44, 7, 0, 0.32);
        showToy(context, reedsToy(camp, near.tint, at), x, nearBank(x) - 1, { others: () => near.spots.map((_, other) => reedsToy(camp, near.tint, other)) });
    }));
    front.hazed(context, 744, () => drawNear[camp]?.(context, now));
    return true;
};
const dusts: { [camp in Camp]: Smoke } = { autumn: ["#e6cb9c", "#a8804f"], winter: ["#ffffff", "#c3d0e8"], summer: ["#e2c594", "#a37a4a"], shore: ["#fdebc8", "#d6b27a"], night: ["#8f8379", "#4a403d"] };
export const drawDust = (context: Paint, camp: Camp, x: number, age: number): void => drawPoof(context, dusts[camp], x, 12, 100, age / 700, 0.8);

const axe = flatToy("timber axe", [150, 130, 18, 40], (mould) => {
    mould.tube({ kind: "wood", colour: "#d9a868" }, [[-12, 7, 0], [14, -4, 1], [36, -14, 0], [64, -35, 0]], (share) => 5.6 - 1.2 * share + 2.4 * (1 - share) ** 8, 12);
    mould.slab({ kind: "enamel", colour: "#c9473e" }, [[[44, -47], [59, -55], [80, -40], [76, -18], [63, -13], [55, -26]]], -6, 12, 3);
    mould.slab({ kind: "metal", colour: "#d3dbe0" }, [[[78, -42], [94, -33], [92, -18], [83, -5], [72, -18]]], -3.4, 7, 2.6);
    mould.box({ kind: "wood", colour: "#b98650" }, 64, -36, 4, 9, 7, 3, 1);
});
const legs = flatToy("timber legs", [96, 60, 14], (mould) => {
    for (const side of [-1, 1]) {
        mould.tube({ kind: "cloth", colour: "#4f6a94" }, [[side * 12, -36, 0], [side * 14, -20, 1], [side * 16, -6, 2]], 8.4, 12);
        mould.blob({ kind: "clay", colour: "#8a5a38" }, side * 17, 1, 4, 13.6, 8.4, 13, 0, 0, 1, 22);
        mould.box({ kind: "clay", colour: "#5a3a26" }, side * 17, 7.6, -9, 28, 5, 24, 2);
        mould.tube({ kind: "cotton", colour: "#e9ddc6" }, [[side * 16 - 9, -7.4, 5], [side * 16, -6, 11], [side * 16 + 9, -7.4, 5]], 3, 8);
    }
});
export const axeToy = (context: Paint, turn: number): boolean => showToy(context, axe, 34, -50, { turn });
export const legsToy = (context: Paint): boolean => showToy(context, legs, 0, 0);
const chipOf = (tone: string, kind: number): Wanted => flatToy(`timber chip${kind} ${tone}`, [30, 24], (mould) => mould.within(spun(0.5, 0), () => (kind ? mould.box({ kind: "stone", colour: tone, along: 0 }, 0, 0, -2, 17, 10, 5, 2) : mould.slab({ kind: "wood", colour: "#efcf9c" }, [[[-10, -4], [4, -7], [11, 0], [2, 6], [-9, 4]]], -2, 5, 1.4))));
export const chipToy = (context: Paint, tone: string, chip: number, x: number, y: number, turn: number): boolean => showToy(context, chipOf(tone, chip % 2), x, y, { turn, others: () => [chipOf(tone, 0), chipOf(tone, 1)] });

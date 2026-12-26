import { beam } from "../../Scenery.ts";
import { drawGlow, phaseOf } from "../../Theme.ts";
import { heron, snail } from "../Beasts.ts";
import { crocodile } from "../CourtLand.ts";
import type { Place, Sky } from "../Front.ts";
import { flatToy, Front, showToy, standing } from "../Front.ts";
import { conifer } from "../FrostPeakModels.ts";
import { tinHouse } from "../Harbour.ts";
import { piano } from "../Indoors.ts";
import { lighthouse } from "../IsleModels.ts";
import { buoy, hutOnStilts, sailer } from "../LagoonLand.ts";
import { pianist, poses } from "../LakeFolk.ts";
import { aurora, bareTree, beard, depths, drownedChurch, floated, floes, lane, lanterned, lanternSpots, legged, locomotive, mole, noteToy, paddleWheel, piled, planked, posts, railToys, stoneQuay, strata, trunkOf, whaleBones, workBoat } from "../LakeLand.ts";
import { domeTree, roofTree } from "../LostTempleModels.ts";
import { bush, church, crystal, house, palm, pine, rock, tree } from "../Models.ts";
import type { Flat, Vec } from "../Mould.ts";
import { eased, moved, placed, spun } from "../Mould.ts";
import { coil, pot } from "../Obstacles.ts";
import { longBoat, nest, signpost, streetLamp } from "../Outdoors.ts";
import { luck, reed } from "../Props.ts";
import type { Weed } from "../SeaFolk.ts";
import { drawBubble, drawJellyToy, drawTuft, drawWeed, tuftToys, weedToys } from "../SeaFolk.ts";
import { anemone, beside, clam, cliff, corals, crested, dressed, glints, limb, mixOf, mussels, pillar, plates, reefRock, reefTints, reefTips, seaFan, seaGrass, shine, tubeWorms } from "../SeaLand.ts";
import { bottle, starfish } from "../Seaside.ts";
import { anchor, crane, quayHouse } from "../Shores.ts";
import type { Wanted } from "../Toys.ts";
import { keepToys } from "../Toys.ts";
import { cabin } from "../WinterLand.ts";

type Paint = CanvasRenderingContext2D;
interface Sea {
    water: number;
    flow: number;
    spots: readonly (readonly [x: number, half: number, top: number])[];
}
interface Scene {
    sky: Sky;
    sun: readonly [px: number, row: number, reach: number];
    clouds: number;
    foot?: number;
    deep?: number;
    above: (place: Place) => void;
    sea: readonly string[];
    light: Vec;
    haze: string;
    reach: number;
    mood: Sky["mood"];
    below: (place: Place) => void;
    grass: string;
    weed: readonly [look: Weed, tint: string];
    rays?: readonly [colour: string, strength: number];
    deck: (place: Place, spots: Sea["spots"]) => void;
}

const [surface, bed, eye] = [300, 950, 150];
const frontOf = (foot: number, deep: number, rest: { sky: Sky; sun?: Scene["sun"]; seed: number }): Front => new Front({ foot, horizon: eye + ((foot - eye) * 2600) / (2600 + deep), deep, ...rest });
const banked = (place: Place, tones: readonly string[], seed: number, rough = 90): void => {
    cliff(place, [[-300, -60], [-90, 130], [50, 420], [150, 900], [260, 1700]], { top: 720, low: -60, tones, seed, rough, ledge: 46, band: 74 });
    cliff(place, [[2220, -60], [2010, 130], [1870, 420], [1770, 900], [1660, 1700]], { top: 720, low: -60, tones, seed: seed + 4, rough, ledge: 46, band: 74 });
};
const floor = (place: Place, colour: string, light: string, tones: readonly string[], stones: readonly string[], rough = 0.9): void => {
    place.ground({ kind: "sand", colour }, { edge: () => bed, lip: 6, rough, toneAt: glints(place, light, 3, 0.55)(colour) });
    strata(place, tones, 5, stones);
};

const cypresses = [[90, 260, 46, 1], [330, 1650, 34, 7], [500, 900, 42, 2], [1250, 1500, 40, 4], [1560, 620, 46, 5], [1720, 1750, 34, 9], [1860, 170, 50, 6]] as const;
const crownTones = [["#5f9f58", "#7ab460", "#4f8f52"], ["#8fae4a", "#a5bd55", "#769a45"], ["#74a552", "#8dba5c", "#5f924c"]];
const quayLamps = [136, 400, 612, 850, 1092, 1430, 1610];
const treeTones = ["#7a6550", "#a08a6c", "#5f4f42", "#8d7a5e"];
const scenes: readonly Scene[] = [
    {
        sky: { bands: ["#6f93d6", "#c3a6d6", "#ffb8a0", "#ffe3a8"], haze: "#dcb4c4", reach: 13000, cloud: "#ffd9cf", sun: ["#fff3cf", "#ffdca0", 0.95], mood: { lamp: [-0.56, 0.42, 0.71], tint: [1.14, 0.98, 0.84], dome: [0.42, 0.42, 0.54], front: 1.4, exposure: 1.12 } },
        sun: [1010, 172, 38],
        clouds: 3,
        deep: 5000,
        above: (place) => {
            place.range([[-200, 150], [40, 104], [140, 128], [292, 66], [372, 104], [450, 92], [600, 150], [742, 118], [860, 168], [1000, 192], [1130, 170], [1250, 124], [1322, 142], [1540, 60], [1640, 112], [1730, 84], [1900, 138], [2100, 96]], 9000, { colour: "#5d6aa6", snow: "#fff3f0", line: 0.5, soft: 2, rough: 1.3 });
            place.range([[-200, 170], [120, 176], [420, 168], [700, 190], [940, 201], [1120, 200], [1330, 184], [1620, 170], [1860, 176], [2100, 164]], 5600, { colour: "#3f7f86", kind: "foliage", rough: 1.6, soft: 5 });
            place.water(["#f7c9b0", "#c9a0b8", "#7f97bd", "#4f94a8", "#3f8f9c"], 203, { end: surface + 4, mirror: [[1010, 54, 90, "#fff0c0", 0.95]] });
            for (const [colour, px, row, wide, away] of [["#8fbf63", 130, 184, 900, 2700], ["#7fb35a", 1810, 180, 640, 2300], ["#9cc76a", 640, 210, 330, 3300]] as const) place.hill(colour, px, row, wide, away, "grass", 0.1);
            const dry = (px: number, row: number): boolean => place.at(px, row).z > 5;
            for (const [left, right, count] of [[-10, 560, 34], [540, 770, 7], [1480, 1930, 26]]) place.strew([pine, tree, pine], count, [left, 186, right, 224], { size: [0.36, 0.78], tints: ["#4f8f63", "#3f7a5c", "#7fa84f", "#a9bd58"], apart: 17, turn: 0.4, skip: (px, row) => !dry(px, row) });
            for (const [variant, px, row, size, tint, other] of [[1, 236, 210, 1, "#fff0d6", "#b4584a"], [4, 88, 217, 0.84, "#f2c98f", "#5f7f9a"], [2, 640, 217, 0.6, "#fff0d6", "#b4584a"], [3, 1776, 212, 0.96, "#f6e2c0", "#8a5a4a"]] as const) place.put(house(variant), px, row, { size, tint, other, turn: 0.2 });
            place.put(longBoat(0), 858, 231, { size: 0.3, turn: 0.35, tint: "#d9583f", other: "#fff0c8" });
            const { x, y } = place.on(1452, 0, 620);
            drownedChurch(place, x, y, -650, 0);
            place.toys.copy(nest(1), placed(moved(x, y, 188), spun(0.2)), "#ffffff");
            place.toys.copy(heron(0, true), placed(moved(x - 8, y + 6, 197), spun(-0.4)), "#ffffff");
            place.strew([reed], 9, [1250, 262, 1660, 276], { size: [0.4, 0.7], tints: ["#8fae4f", "#b9a852"], apart: 30 });
        },
        sea: ["#a9e2cf", "#5cb4ae", "#338a98", "#236a80", "#1b5169"],
        light: [980, 330, 0.62],
        haze: "#2c7688",
        reach: 1150,
        mood: { lamp: [-0.36, 0.4, 0.84], tint: [1, 1.03, 0.94], dome: [0.44, 0.52, 0.54], front: 1.4, exposure: 1.16 },
        below: (place) => {
            const rocks = ["#7f8f86", "#a9ac94", "#8f9d92", "#c0b89a"];
            banked(place, rocks, 2);
            place.range([[-200, 560], [300, 530], [520, 566], [760, 500], [900, 548], [1160, 580], [1420, 548], [1700, 500], [2100, 560]], 3400, { colour: "#4f8f8a", rough: 1.1, soft: 8, deep: 420 });
            place.range([[-200, 590], [340, 600], [620, 566], [880, 604], [1180, 590], [1500, 604], [1720, 560], [2100, 590]], 1900, { colour: "#7f9a78", rough: 1.2, soft: 10, deep: 420 });
            floor(place, "#b9b58c", "#f3f2c8", ["#cbbf90", "#a08a62", "#7d6a55", "#5f5449"], ["#c9c2ab", "#a39a86", "#8a9a92"]);
            for (const [variant, px, row, size] of [[1, 350, 772, 2.1], [0, 560, 716, 2.3], [3, 812, 696, 1.9], [2, 1130, 722, 2.4], [1, 1660, 760, 2]]) place.put(bareTree(variant), px, row, { size, tint: ["#a39478", "#8a7f6c", "#b5a588"][variant % 3], turn: px });
            lane(place, [[960, 922, 140], [1090, 882, 122], [1290, 838, 104], [1430, 800, 84]], ["#cfc6a8", "#b3ab92", "#a5a78f", "#c2b48e"]);
            place.put(signpost(3), 1034, 872, { size: 1.5, turn: 0.2, leaning: -0.09, tint: "#c98f5a" });
            const { x, y } = place.on(1452, 0, 620);
            drownedChurch(place, x, y, 0, 650);
            place.strew([rock, rock, seaGrass], 44, [90, 800, 1240, 936], { size: [0.6, 2], tints: ["#a9b39a", "#8fa089", "#c9c2a0"], apart: 46, clumps: 1.5 });
            place.strew([seaGrass], 34, [260, 850, 1840, 946], { size: [0.8, 1.7], tints: ["#8fb85a", "#6fa65e", "#a9b84f"], apart: 40, clumps: 1.6 });
            place.toys.loose.tube({ kind: "wood", colour: "#8a6a4c" }, [[430, -190, 14], [560, -150, 26], [700, -120, 22], [800, -90, 40]], (share) => 20 - share * 9, 14);
            for (const [at, up] of [[540, 70], [640, 58], [730, 66]]) place.toys.loose.tube({ kind: "wood", colour: "#7d6046" }, [[at, -150, 24], [at + 12, -140, up], [at + 40, -130, up + 26]], (share) => 7 - share * 5, 8);
        },
        grass: "#8fbf5a",
        weed: ["leaf", "#8fbf5a"],
        rays: ["#fff6d0", 0.24],
        deck: (place) => { planked(place, ["#c99b62", "#b98952", "#d9ab70", "#c08f58"], "#8a6440"); floated(place, [["#d9583f", "#fff3dc"], ["#fff3dc", "#d9583f"], ["#e9a93a", "#fff3dc"]]); },
    },
    {
        sky: { bands: ["#3fb2ee", "#7fd6f4", "#c9f2f0", "#fff3d2"], haze: "#cdeef0", reach: 7000, cloud: "#ffffff", sun: ["#fff6cf", "#ffffff", 0.7], mood: { lamp: [-0.46, 0.42, 0.78], tint: [1.04, 1, 0.94], front: 1.4, exposure: 1.18 } },
        sun: [560, 112, 34],
        clouds: 4,
        above: (place) => {
            place.water(["#bff3ec", "#5fdcd8", "#2cc0cf", "#25a9c4"], 219.6, { end: surface + 4 });
            for (const [colour, px, row, wide, away] of [["#f7e2ae", 330, 202, 900, 1500], ["#f7e2ae", 1540, 196, 1020, 1900], ["#8fc25e", 310, 190, 430, 1900], ["#7fb856", 1590, 180, 520, 2300], ["#f7e2ae", 880, 212, 380, 3000]] as const) place.hill(colour, px, row, wide, away, colour === "#f7e2ae" ? "sand" : "grass", 0.08);
            for (const [variant, px, row, size] of [[0, 178, 213, 1.05], [1, 216, 208, 1.5], [2, 268, 212, 1.1], [3, 412, 208, 1.65], [4, 446, 212, 1.2], [1, 1412, 210, 1.2], [2, 1446, 206, 1.6], [5, 1548, 199, 1.3], [0, 1598, 200, 1.75], [3, 1642, 203, 1.35], [4, 1738, 208, 1.5], [2, 850, 216, 0.8], [1, 884, 216, 1]]) place.put(palm(variant), px, row, { size, tint: ["#6fbf52", "#57a94c", "#8fca58"][variant % 3], turn: variant });
            place.strew([bush], 26, [80, 196, 1880, 216], { size: [0.4, 0.8], tints: ["#6fbf52", "#4fa24c", "#a3c94f"], apart: 26, skip: (px, row) => place.at(px, row).z < 24 });
            for (const [px, row, size, turn] of [[1130, 246, 1.05, 0.4], [1034, 240, 0.8, -0.3]]) place.put(hutOnStilts(), px, row, { size, turn });
            place.put(longBoat(4), 640, 252, { size: 0.42, turn: 0.3, tint: "#e2574c", other: "#fff0c8" });
        },
        sea: ["#a6f2e4", "#4fd0d4", "#28a4c0", "#1f7fa8", "#1b648c"],
        light: [700, 420, 0.7],
        haze: "#2f9cba",
        reach: 1300,
        mood: { lamp: [-0.34, 0.42, 0.84], tint: [0.98, 1.02, 0.96], dome: [0.46, 0.54, 0.58], front: 1.4, exposure: 1.22 },
        below: (place) => {
            banked(place, ["#c69a86", "#e0b89a", "#b58aa0", "#d9a58f"], 7, 70);
            crested(place, [[-200, 520], [280, 540], [470, 506], [690, 566], [900, 590], [1120, 560], [1330, 520], [1560, 548], [1800, 500], [2100, 520]], 2500, "#a894b8", [corals[0], plates, corals[2], seaFan, corals[1]], { count: 30, size: [1.2, 2.4], tints: reefTints, others: reefTips, rough: 1.1, soft: 12 });
            floor(place, "#f6e4b4", "#ffffee", ["#f3dca8", "#dcb884", "#b9906c", "#8f6f62"], ["#fff3dc", "#f0b9a0", "#c9a58c"], 1.3);
            for (const [px, row, wide, high, count, seed] of [[160, 860, 150, 190, 30, 2], [1770, 850, 160, 220, 32, 3], [560, 800, 100, 70, 16, 4], [980, 780, 120, 90, 18, 5], [1390, 806, 110, 80, 16, 6]]) reefRock(place, px, row, [wide, wide * 0.7, high], count, [0.9, 1.9], seed);
            place.strew([...corals, plates, starfish, anemone, rock], 40, [200, 810, 1740, 940], { size: [0.6, 1.4], tints: reefTints, others: reefTips, apart: 70, clumps: 1.6 });
            place.put(clam(), 330, 930, { size: 1.2, turn: 0.2, tint: "#9a5fd0", other: "#ffb0d8" });
            place.put(longBoat(4), 1130, 880, { size: 0.9, turn: 0.32, leaning: 0.34, tint: "#d9793f", other: "#e9d9b0", z: 6 });
        },
        grass: "#6fc27a",
        weed: ["whip", "#e0668f"],
        rays: ["#ffffff", 0.26],
        deck: (place) => { planked(place, ["#e6cf9f", "#d9bd88", "#efdcb2", "#cfae78"], "#b08a52"); legged(place, "bamboo"); },
    },
    {
        sky: { bands: ["#5cb2d6", "#a0dcd0", "#e0f0c2", "#fdf4cd"], haze: "#bfe2c6", reach: 2400, cloud: "#fff2cc", sun: ["#fff6d2", "#fff0b0", 0.8], mood: { lamp: [-0.5, 0.42, 0.76], tint: [1.04, 1.02, 0.9], dome: [0.42, 0.46, 0.46], front: 1.4, exposure: 1.1 } },
        sun: [980, 150, 44],
        clouds: 0,
        above: (place) => {
            for (const [count, top, size] of [[44, 206, 1.5], [26, 214, 1.05]]) place.strew([tree, roofTree, tree, domeTree], count, [-40, top, 1960, top + 9], { size: [size * 0.7, size], tints: ["#6fa75a", "#97b95c", "#569460"], apart: 24, turn: 6 });
            place.water(["#eaf2b8", "#9cca92", "#5fa07a", "#47856a"], 219, { end: surface + 4, mirror: [[980, 90, 80, "#fff6cc", 0.8]] });
            for (const [px, away, reach, seed] of cypresses) {
                const { x } = place.on(px, 0, away);
                trunkOf(place, x, -away, -20, 560, (z) => reach * (0.62 + 0.86 * Math.exp(-Math.max(0, z) / 46)), seed, treeTones);
                for (let branch = 0; branch < 5; branch++) {
                    const [side, up] = [branch % 2 ? 1 : -1, (150 + branch * 34 + 40 * luck(seed, branch)) * (0.86 + 0.34 * luck(seed, 9))];
                    const tip: Vec = [x + side * (120 + 90 * luck(seed + 1, branch)), -away + 30, up + 26];
                    place.toys.loose.tube({ kind: "wood", colour: place.tone("#7a6550", away) }, [[x, -away, up - 20], [x + side * 60, -away + 20, up + 18], tip], (share) => 9 - share * 6, 9);
                    for (const share of [0.42, 0.72, 1]) beard(place, x + (tip[0] - x) * share, -away + 24, up + 20 - 6 * share, 58 + 74 * luck(seed + 2, branch + share), seed + branch);
                    place.toys.loose.blob({ kind: "foliage", colour: place.tone(crownTones[seed % 3][branch % 3], away) }, tip[0] - side * 26, -away + 10, up + 46, 78, 46, 26, 0.3, seed + branch, 2.4, 26);
                }
            }
            for (const [px, row, variant, size] of [[1010, 240, 1, 0.95], [300, 228, 0, 0.7]]) place.put(tinHouse(variant), px, row, { size, tint: "#a88a68", other: "#c96f4a", z: 6 });
            place.strew([reed], 30, [40, 240, 1880, 288], { size: [0.5, 1], tints: ["#8fa04a", "#b9a852", "#75904a"], apart: 40, clumps: 2 });
        },
        sea: ["#e2f2a8", "#92d28a", "#52ac7c", "#35866f", "#28675a"],
        light: [980, 330, 0.55],
        haze: "#3f9676",
        reach: 900,
        mood: { lamp: [-0.4, 0.42, 0.81], tint: [1.03, 1.05, 0.92], dome: [0.44, 0.46, 0.42], front: 1.4, exposure: 1.14 },
        below: (place) => {
            banked(place, ["#8a7450", "#a98f62", "#75633f", "#b89f70"], 11, 110);
            place.range([[-200, 580], [240, 560], [560, 596], [860, 570], [1130, 600], [1500, 566], [1760, 590], [2100, 560]], 2600, { colour: "#8f9a5f", rough: 1.2, soft: 10, deep: 420 });
            floor(place, "#c2ab70", "#f6eab0", ["#b0955e", "#86683f", "#68503a", "#4d3f35"], ["#c9b48a", "#9a8a6a", "#7f7a5f"], 1.2);
            for (const [px, away, reach, seed] of cypresses) {
                const { x } = place.on(px, 0, away);
                trunkOf(place, x, -away, -30, 670, (z) => reach * (1 + 2.5 * Math.exp(-Math.max(0, z) / 150)), seed, treeTones);
                for (let knee = 0; knee < 4; knee++) place.toys.loose.lathe({ kind: "wood", colour: place.tone("#8f7858", away) }, x + (knee - 1.5) * 84 + 30 * luck(seed, knee), -away + 60 + 40 * luck(seed + 3, knee), -8, eased([[0, 0], [18, 0], [13, 26], [9, 52 + 40 * luck(seed + 1, knee)], [0, 62 + 40 * luck(seed + 1, knee)]], 5), 12);
            }
            beside(place, paddleWheel(), 640, 890, placed(moved(0, 0, -18), spun(-0.42), spun(-0.12, 1)), 1.6);
            beside(place, bareTree(2), 1110, 880, placed(moved(0, 0, 12), spun(1.5, 1), spun(0.5)), 2.6, "#9a7a58");
            place.strew([rock, seaGrass, rock, seaGrass], 60, [120, 800, 1840, 942], { size: [0.7, 1.9], tints: ["#a99a72", "#8fa04f", "#c0a878", "#7f9a4a"], apart: 46, clumps: 1.5 });
        },
        grass: "#9fb04a",
        weed: ["ribbon", "#9fc24f"],
        rays: ["#fff3b0", 0.2],
        deck: (place) => { planked(place, ["#9a7c58", "#87694a", "#ab8d66", "#7d6246"], "#5f4a36"); legged(place, "log"); },
    },
    {
        sky: { bands: ["#17245a", "#255086", "#3f86a0", "#8fc0c4"], haze: "#8fb8cc", reach: 6200, stars: 150, sun: ["#f3ecd4", "#8fb0e6", 0.45], mood: { lamp: [-0.5, 0.42, 0.76], tint: [0.62, 0.76, 1.02], dome: [0.44, 0.48, 0.6], front: 1.6, exposure: 1.14, richness: 1.1 } },
        sun: [420, 116, 26],
        clouds: 0,
        foot: 236,
        above: (place) => {
            place.range([[-200, 150], [100, 118], [330, 152], [590, 126], [820, 160], [1090, 132], [1340, 156], [1580, 116], [1800, 146], [2100, 122]], 5200, { colour: "#6f8fc0", snow: "#e9f4ff", line: 0.3, soft: 8, rough: 0.7 });
            place.range([[-200, 176], [160, 166], [460, 182], [780, 172], [1120, 184], [1440, 170], [1760, 180], [2100, 168]], 3300, { colour: "#a9c8e6", rough: 0.5, soft: 14 });
            place.ground({ kind: "cotton", colour: "#e6f2fb" }, { rough: 0.24 });
            place.strew([0, 1, 2].map((kind) => () => conifer(kind)), 46, [-10, 186, 1930, 193], { size: [0.3, 0.62], tints: ["#5f9a86", "#4a8478", "#77a88c"], apart: 20, turn: 0.4, skip: (px) => Math.abs(px - 1500) < 120 });
            place.put(cabin(), 1500, 199, { size: 0.27, turn: 0.2 });
            for (let sleeper = 0; sleeper < 90; sleeper++) place.toys.loose.box({ kind: "wood", colour: "#5f5a66" }, -900 + sleeper * 42, -1210, 3, 16, 44, 5, 1.4);
            for (const y of [-1200, -1222]) place.toys.loose.box({ kind: "metal", colour: "#a9bccb" }, 960, y, 8, 3900, 4, 5, 1);
            const { x, y, z } = place.at(1500, 199);
            shine(place, [x, y + 130, z + 50], 460, "#ffb45a", 1.8);
        },
        sea: ["#c6f1f6", "#6cc3dc", "#3a90bd", "#286a98", "#1f4f7c"],
        light: [960, 260, 0.35],
        haze: "#2f78a6",
        reach: 1100,
        mood: { lamp: [-0.36, 0.42, 0.83], tint: [0.94, 1.02, 1.06], dome: [0.46, 0.54, 0.64], front: 1.4, exposure: 1.16 },
        below: (place) => {
            banked(place, ["#8fb4c4", "#c4dde4", "#a6c6d2", "#dcecee"], 15, 80);
            place.range([[-200, 540], [260, 566], [430, 500], [560, 556], [800, 590], [1060, 560], [1240, 486], [1400, 560], [1700, 530], [2100, 560]], 2600, { colour: "#b4d0d6", rough: 1.5, soft: 26, deep: 420 });
            floor(place, "#c6d2cc", "#ffffff", ["#cfd8cc", "#a3aea8", "#7d8a90", "#5d6b78"], ["#eef5f4", "#b9c6c8", "#94a6ae"]);
            beside(place, locomotive(false), 660, 872, placed(moved(0, 0, -6), spun(0.3), spun(0.16, 1), spun(-0.12, 0)), 2.2, "#b8584a", "#8f6a52");
            place.strew([rock, rock, seaGrass, crystal], 52, [110, 800, 1850, 940], { size: [0.6, 1.9], tints: ["#a9bcc0", "#d3e0e0", "#6fae9c", "#9fdcf0"], apart: 54, clumps: 1.5 });
        },
        grass: "#6fb0a0",
        weed: ["leaf", "#5fa8a8"],
        rays: ["#ffffff", 0.3],
        deck: (place, spots) => floes(place, spots),
    },
    {
        sky: { bands: ["#4a4f9a", "#9a6aa6", "#ef9a86", "#ffcf8f"], haze: "#e3a896", reach: 6500, cloud: "#ffbfae", sun: ["#ffdc9a", "#ffc58a", 0.9], mood: { lamp: [-0.62, 0.42, 0.66], tint: [1.12, 0.92, 0.86], dome: [0.42, 0.4, 0.54], front: 1.5, exposure: 1.1 } },
        sun: [1240, 176, 36],
        clouds: 3,
        above: (place) => {
            place.range([[-200, 150], [200, 164], [900, 196], [1130, 206], [1330, 190], [1560, 158], [1800, 170], [2100, 140]], 5200, { colour: "#5f6b9c", rough: 0.9, soft: 8 });
            for (const [px, row, wide, away] of [[330, 164, 900, 2100], [1720, 178, 620, 2300]]) place.hill("#7f9a68", px, row, wide, away, "grass", 0.08);
            for (const [variant, px, row, size, tint, other] of [[2, 130, 184, 0.62, "#f0dcc0", "#b4584a"], [0, 214, 176, 0.7, "#e6b897", "#5f7f9a"], [3, 318, 172, 0.6, "#fff0d6", "#8a5a6a"], [1, 420, 178, 0.68, "#d9e3ea", "#b4584a"], [2, 560, 190, 0.56, "#f2c98f", "#5f7f9a"], [0, 640, 200, 0.6, "#f7d9c4", "#b4584a"], [1, 1640, 192, 0.6, "#fff0d6", "#5f7f9a"], [3, 1742, 188, 0.66, "#e9b48f", "#4f6a86"], [2, 1872, 194, 0.6, "#f0dcc0", "#b4584a"]] as const) place.put(quayHouse(variant), px, row, { size, tint, other, turn: (variant - 1.5) * 0.14 });
            place.strew([tree, pine], 22, [40, 176, 700, 208], { size: [0.3, 0.52], tints: ["#6f9a5f", "#5a8a62", "#8fae5a"], apart: 24, skip: (px, row) => place.at(px, row).z < 5 });
            place.water(["#ffc490", "#cf8f92", "#7a7f98", "#446f86", "#3a6a80"], 219, { end: surface + 4, mirror: [[1240, 60, 80, "#ffe2a4", 0.9], [360, 60, 60, "#ffca80", 0.5], [840, 50, 60, "#ffca80", 0.5], [1640, 60, 60, "#ffca80", 0.5]] });
            for (const [from, to] of [[-90, 1130], [1396, 2020]]) mole(place, from, to, [300, 620, 58], ["#b9a488", "#cbb79a", "#d8c6a8", "#bda88c"]);
            for (const [variant, px, size, tint, other] of [[0, 84, 1.16, "#f6e2c0", "#5f7f9a"], [1, 163, 1, "#e9b48f", "#4f6a86"], [2, 246, 1.24, "#cfe0dc", "#b4584a"], [1, 452, 1.2, "#f2c98f", "#6b5a7a"], [0, 534, 0.98, "#d9e3ea", "#4f6a86"], [3, 772, 1.22, "#e6c3a4", "#b4584a"], [0, 1024, 1.06, "#fff0d6", "#4f6a86"], [2, 1470, 1.16, "#f2c98f", "#5f7f9a"], [1, 1552, 1.02, "#d9e3ea", "#b4584a"]] as const) place.put(quayHouse(variant), px, 222, { size, tint, other, turn: (variant - 1.5) * 0.1 });
            place.put(church(true), 908, 219, { size: 1.24, tint: "#f0e2c8", other: "#5a6f8a" });
            place.put(lighthouse(), 1802, 224, { size: 1.02 });
            place.put(crane(), 1668, 224, { size: 0.8, turn: Math.PI });
            for (const px of quayLamps) { place.put(streetLamp(2, true), px, 230, { size: 0.5, tint: "#4a5468" }); const { x, y } = place.at(px, 230); shine(place, [x, y + 40, 140], 300, "#ffb45a", 1.1); }
            for (const [px, row, variant, tint] of [[1200, 262, 0, "#3f8f9a"], [1310, 250, 1, "#e0a63f"]] as const) place.put(sailer(), px, row, { size: 0.9 - variant * 0.2, tint, other: "#fff0d6", turn: variant ? 0.5 : -0.4 });
        },
        sea: ["#aadcc8", "#5cb0ae", "#3a8c9c", "#2c6e88", "#245874"],
        light: [1240, 300, 0.42],
        haze: "#3d788c",
        reach: 680,
        mood: { lamp: [-0.42, 0.42, 0.8], tint: [1.06, 1, 0.92], dome: [0.44, 0.48, 0.52], front: 1.4, exposure: 1.14 },
        below: (place) => {
            const { loose } = place.toys;
            stoneQuay(place, 640, [-10, 720], ["#b9a78c", "#a8977f", "#cbb99b", "#9a917f"], [[500, 120], [1700, 100]]);
            floor(place, "#b8a880", "#efe6b8", ["#ab9870", "#85704f", "#655646", "#4c443e"], ["#d9c9a8", "#8f8a7c", "#a08a72"], 0.5);
            for (const [px, from] of [[860, 660], [1470, 640]]) for (let link = 0; link < 26; link++) loose.within(placed(moved(px + 26 * Math.sin(link / 9), -560 + link * 6, from - link * 25), spun(link % 2 ? 1.2 : 0)), () => loose.ball({ kind: "metal", colour: place.tone("#8a8790", 500) }, 0, 0, 0, 7, 4, 13));
            for (const side of [0, 40]) loose.box({ kind: "metal", colour: place.tone("#7a7a80", 560) }, 1086 + side, -596, 0, 6, 6, 690, 2);
            for (let rung = 0; rung < 24; rung++) loose.box({ kind: "metal", colour: place.tone("#7a7a80", 560) }, 1106, -594, 14 + rung * 28, 42, 5, 5, 1.6);
            place.put(piano(0), 1392, 884, { size: 2.5, turn: 0.1, tint: "#8f4f3c", other: "#fff3dc", z: -5, leaning: -0.05 });
            place.put(anchor(), 420, 905, { size: 2.1, turn: 0.4, z: -10 });
            for (const [variant, px, row, size] of [[0, 210, 890, 2], [1, 760, 878, 1.9], [0, 1690, 900, 2]]) place.put(pot(variant), px, row, { size, turn: px });
            place.put(coil(1), 640, 915, { size: 1.3 });
            place.put(bottle(), 1010, 920, { size: 0.8, turn: 0.6, z: -3 });
            place.strew([rock, seaGrass, mussels, starfish], 52, [100, 810, 1850, 942], { size: [0.7, 1.6], tints: ["#b0a488", "#8fa85c", "#c98f6a", "#e0915f"], apart: 52, clumps: 1.5 });
        },
        grass: "#8fb05a",
        weed: ["ribbon", "#7f9a48"],
        rays: ["#ffe9b0", 0.16],
        deck: (place, spots) => {
            planked(place, ["#cdbb9c", "#bfae90", "#d8c8aa", "#b5a488"], "#94836a", true);
            piled(place, ["#8a6a4c", "#a07a54", "#76593f", "#94775a"]);
            for (const [index, [x, half]] of spots.entries()) workBoat(place, x, half, ["#d9503f", "#3f86c0", "#eda733"][index % 3], index + 2);
        },
    },
    {
        sky: { bands: ["#0f1a48", "#1c3270", "#35539a", "#6a8cc4"], haze: "#6f8cc0", reach: 9000, stars: 190, sun: ["#fff6dc", "#9fb8f0", 0.75], mood: { lamp: [-0.44, 0.42, 0.79], tint: [0.5, 0.62, 0.98], dome: [0.4, 0.42, 0.58], front: 1.6, exposure: 1.12, richness: 1.12 } },
        sun: [1420, 132, 38],
        clouds: 2,
        above: (place) => {
            place.water(["#a9c0ea", "#5a7cc0", "#2f519a", "#24428a", "#1f3a7c"], 219.4, { end: surface + 4, mirror: [[1420, 70, 90, "#fff3cf", 0.95]] });
            place.hill("#3f5a86", 250, 176, 330, 2700, "stone", 0.12);
            place.put(lighthouse(), 268, 180, { size: 0.62 });
            place.strew([pine], 8, [150, 186, 350, 204], { size: [0.26, 0.4], tints: ["#4f7f86"], apart: 18 });
            const { x, y, z } = place.at(268, 180);
            shine(place, [x + 20, y + 60, z + 160], 420, "#ffd98a", 1.6);
        },
        sea: ["#5c8fd0", "#3563ac", "#234a90", "#1c3a78", "#182f66"],
        light: [1420, 300, 0.4],
        haze: "#223f86",
        reach: 1100,
        mood: { lamp: [-0.42, 0.42, 0.8], tint: [0.74, 0.84, 1.1], dome: [0.42, 0.46, 0.6], front: 1.4, exposure: 1.14, richness: 1.1 },
        below: (place) => {
            banked(place, ["#54639c", "#7585b8", "#465490", "#8a93c4"], 19, 100);
            place.range([[-200, 560], [250, 540], [420, 470], [540, 548], [800, 594], [980, 560], [1200, 590], [1450, 520], [1580, 452], [1720, 540], [2100, 560]], 2300, { colour: "#8390cc", rough: 1.5, soft: 22, deep: 420 });
            floor(place, "#8f98c0", "#cfe0ff", ["#8089b4", "#626a98", "#4d5380", "#3d4169"], ["#aab4d8", "#7f88b0", "#6a6fa0"], 1.2);
            beside(place, whaleBones(), 1190, 868, placed(moved(0, 0, -5), spun(0.16), spun(0.08, 0)), 1.7, "#f0ecdc");
            for (const [px, row, tint, seed] of [[470, 880, "#5fe0d0", 1], [700, 830, "#7fb0ff", 2], [1560, 850, "#5fe0d0", 3], [1010, 800, "#c98aff", 4], [260, 900, "#c98aff", 5], [1760, 890, "#7fb0ff", 6]] as const) {
                for (let clump = 0; clump < 4; clump++) place.put([tubeWorms, anemone][clump % 2](clump), px + (luck(seed, clump) - 0.5) * 130, row + (luck(seed + 1, clump) - 0.5) * 26, { size: 0.9 + 0.7 * luck(seed + 2, clump), tint, other: "#f4ffff", turn: clump });
                const { x, y, z } = place.at(px, row);
                shine(place, [x, y + 40, z + 80], 300, tint, 1.7);
            }
            place.strew([rock, rock, seaFan, starfish], 46, [110, 800, 1850, 940], { size: [0.7, 1.9], tints: ["#8f9ac8", "#7580b4", "#8f6fc8", "#e08fb0"], others: ["#d9c8ff"], apart: 58, clumps: 1.5 });
        },
        grass: "#4fb6b0",
        weed: ["whip", "#4fd0c8"],
        deck: (place) => { planked(place, ["#9a7050", "#865f44", "#a97f5c", "#7a563e"], "#5a4030"); floated(place, [["#c9803f", "#5a4030"], ["#b87038", "#5a4030"]]); lanterned(place); },
    },
];

const fronts = scenes.map(({ sky, sun, foot = surface, deep = 3000, sea, haze, reach, mood }, seed) => ({
    above: frontOf(foot, deep, { sky, sun, seed: seed + 3 }),
    below: frontOf(bed, 1800, { sky: { bands: sea, haze, reach, mood }, seed: seed + 11 }),
    deck: frontOf(360, 1200, { sky: { ...sky, haze: "#ffffff", reach: 1e6 }, seed: seed + 5 }),
}));
const weeds = [[74, 300], [142, 190], [214, 120], [1716, 130], [1776, 210], [1846, 330]] as const;
const tufts = [[300, 948, 1.1], [392, 950, 0.9], [596, 948, 0.8], [842, 951, 1], [1108, 949, 0.8], [1294, 951, 1.1], [1512, 948, 0.9], [1640, 950, 1.2]] as const;
const snailOf = (variant: number, side: number): Wanted => ({ key: `lake snail ${variant} ${side}`, box: [70, 60, 16], floats: true, build: standing((toys) => toys.put(snail(variant), 0, 0, { turn: side > 0 ? 0.2 : Math.PI - 0.2, z: 0 })) });
const drifter = (key: string, box: Wanted["box"], build: Wanted["build"]): Wanted => ({ key: `lake ${key}`, box, floats: true, build: standing(build) });
const sail = drifter("sail", [110, 110, 40], (toys) => toys.put(sailer(), 0, 0, { tint: "#e2574c", other: "#fff6e0", turn: 0.3, z: 0 }));
const croc = drifter("crocodile", [140, 40, 8], (toys) => toys.put(crocodile(), 0, 0, { z: 0 }));
const lanternBoat = drifter("lantern boat", [330, 190, 70], (toys) => toys.put(longBoat(2), 0, 0, { size: 0.9, tint: "#a8563f", other: "#e6c68a", z: 0 }));
const floatOf = (variant: number): Wanted => drifter(`float ${variant}`, [60, 80, 26], (toys) => toys.put(buoy(variant), 0, 0, { z: 0 }));

const steel = { kind: "metal", colour: "#e3eaf1" } as const;
const hook = flatToy("lake hook", [44, 52], (mould) => {
    mould.tube(steel, [[0, -17, 0], [0, -6, 0], [0, 4, 0], [-2.2, 10.2, 0], [-6.6, 12.6, 0], [-11, 10, 0], [-12.6, 4.4, 0], [-12.2, -1.6, 0]], (share) => 2.7 - 2 * Math.max(0, share - 0.72), 10);
    mould.tube(steel, [[-12.3, 0.6, 0], [-8.6, 5.4, 0]], (share) => 1.9 - share * 1.2, 7);
});
const drop = flatToy("lake drop", [26, 26], (mould) => mould.ball({ kind: "glass", colour: "#c6eaf8" }, 0, 0, 0, 9, 9, 9));
export const hookToy = (context: Paint, x: number, y: number): boolean => showToy(context, hook, x, y);
export const dropToys = (context: Paint, x: number, age: number, size: number): boolean => {
    const time = age / 1000;
    for (let each = 0; each < 12; each++) {
        const [way, much] = [2 * luck(each, Math.round(x)) - 1, luck(each + 20, Math.round(x))];
        const high = (150 + 210 * much * (1 - 0.5 * Math.abs(way))) * time - 460 * time * time;
        if (high > -8 && !showToy(context, drop, x + way * (12 + 220 * time) * size, surface - high * size, { size: size * (0.28 + 0.6 * luck(each + 40, 8) ** 2) })) return false;
    }
    return true;
};

const drawAbove = (context: Paint, water: number, now: number): void => {
    const cross = (from: number, to: number, pace: number, late: number): number => from + (((now * pace) / 1000 + late) % Math.abs(to - from)) * Math.sign(to - from);
    if (water === 1) showToy(context, sail, cross(2050, -120, 9, 900), 236 + 1.5 * Math.sin(now / 900), { turn: 0.03 * Math.sin(now / 1100), size: 0.8 });
    if (water === 2) showToy(context, croc, cross(-160, 2080, 14, 700), 284 + 1.5 * Math.sin(now / 1300), { size: 1.1 });
    if (water === 3) {
        const [engine, red, blue] = railToys();
        const x = cross(-700, 2700, 70, 1500);
        for (let car = 5; car > 0; car--) showToy(context, car % 2 ? red : blue, x - 6 - car * 60, 200, { size: 0.62 });
        showToy(context, engine, x, 200, { size: 0.62 });
    }
    if (water === 5) {
        const [x, y] = [cross(-260, 2180, 7, 900), 262 + 2 * Math.sin(now / 1300)];
        showToy(context, lanternBoat, x, y, { turn: 0.02 * Math.sin(now / 1500), size: 0.62 });
    }
};

interface Pulled {
    goldAt: number;
}
export const drawLake = (context: Paint, { water, flow, spots }: Sea, { goldAt }: Pulled, now: number): boolean => {
    const { below, above, deck, grass, weed: [look, tint], sea, light, rays, clouds } = scenes[water];
    const front = fronts[water];
    keepToys(context, [hook, drop, ...tuftToys(grass), ...weedToys(tint, look), ...[0, 1].flatMap((variant) => [snailOf(variant, 1), snailOf(variant, -1)]), ...(water === 3 ? railToys() : []), ...(water === 1 ? [sail] : []), ...(water === 2 ? [croc] : []), ...(water === 5 ? [lanternBoat] : []), ...(water === 4 ? [noteToy, ...Array.from({ length: poses }, (_, pose) => pianist(pose))] : [])], 1, true);
    if (!front.above.sky(context, `goneFishing ${water}`, now, clouds)) return false;
    if (water === 3) aurora(context, now, [66, 190], ["#6fe8b0", "#7fb4ff"]);
    if (!front.above.layer(context, "goneFishing land", String(water), above, [0, 0, 1920, surface + 6])) return false;
    drawAbove(context, water, now);
    context.save();
    context.beginPath();
    context.rect(0, surface, 1920, 1080 - surface);
    context.clip();
    const isDrawn = front.below.layer(context, "goneFishing water", String(water), (place) => { depths(place, sea, [surface - 12, 960], light); below(place); posts(place); }, [0, surface, 1920, 1080]);
    if (rays) for (const [x, aside, wide, pace] of [[430, 120, 170, 2300], [1010, 80, 220, 3100], [1540, 130, 150, 2700]]) beam(context, rays[0], rays[1] * (0.7 + 0.5 * Math.sin(now / pace + x)), [x, surface - 6], [x + aside, 880], wide * 0.4, wide * 1.3);
    if (water === 4) {
        const age = now - goldAt;
        const isPlaying = age >= 0 && age < 2200;
        showToy(context, pianist(phaseOf("pianist", 1 / (isPlaying ? 40 : 300), now)), 1392, 764);
        if (isPlaying) for (const late of [0, 420, 840]) {
            const share = (age - late) / 1300;
            if (share > 0 && share < 1) { context.globalAlpha = 1 - share ** 2; showToy(context, noteToy, 1450 + late * 0.06 + 16 * Math.sin(share * 7), 760 - share * 150, { size: 0.6 + share * 0.3, turn: 0.2 * Math.sin(share * 9) }); context.globalAlpha = 1; }
        }
    }
    if (water === 5) for (const [px, row, size, late] of [[360, 560, 0.7, 0], [1640, 480, 0.55, 2], [900, 640, 0.5, 4]]) { context.save(); context.globalAlpha = 0.5; context.translate(px + 60 * Math.sin(now / 5200 + late), row + 40 * Math.sin(now / 3900 + late)); context.scale(size, size); drawJellyToy(context, 0, 0, Math.sin(now / 420 + late), now); context.restore(); }
    const lean = flow * 0.42 + (flow ? 0.05 * Math.sin(now / 420) : 0);
    context.save();
    context.transform(1, 0, -lean, 1, lean * bed, 0);
    for (const [at, [px, high]] of weeds.entries()) drawWeed(context, tint, px + 34 * (luck(water + 1, at) - 0.5), bed, high * (0.78 + 0.44 * luck(water + 4, at)), now, look);
    for (const [px, low, size] of tufts) drawTuft(context, grass, px, low, size, now);
    context.restore();
    if (water < 3) for (const [variant, from, way, pace] of [[0, 900, 420, 260], [1, 360, 300, 330]] as const) {
        const share = (now / pace / way + variant * 0.45) % 2;
        const side = share < 1 ? 1 : -1;
        const turned = Math.min(1, (Math.min(share % 1, 1 - (share % 1)) * way * pace) / 700);
        limb(context, snailOf(variant, side), from + way * (share < 1 ? share : 2 - share), bed - 1, { wide: 1.1 * Math.max(0.12, turned), tall: 1.1 });
    }
    for (let each = 0; each < 9; each++) {
        const share = (now / 7000 + each * 0.37) % 1;
        drawBubble(context, [1440, 1520, 330][each % 3] + Math.sin(share * 14 + each) * 9 + each * 5, bed - 30 - share * 560, 4 + share * 5, 0.8 * Math.sin(share * Math.PI));
    }
    context.restore();
    if (water !== 3) for (const [variant, x] of [[0, 1010], [1, 300]]) showToy(context, floatOf(variant), x, 296 + 2 * Math.sin(now / 800 + x), { turn: 0.1 * Math.sin(now / 900 + x), size: 0.5 });
    const isDecked = front.deck.layer(context, "goneFishing deck", `${water} ${spots.join()}`, (place) => { deck(place, spots); posts(place); });
    if (water > 3) for (const [x, y] of water === 4 ? quayLamps.map((px): Flat => [px + 12, 190]) : lanternSpots) drawGlow(context, x, y, water === 4 ? 40 : 74, "#ffb850");
    return isDecked && isDrawn;
};

export const coralToy = (context: Paint, spots: Sea["spots"]): boolean =>
    fronts[1].below.layer(context, "goneFishing coral toys", spots.join(), (place) => {
        for (const [index, [x, half, top]] of spots.entries()) {
            const block = { x: x - half, y: top, width: half * 2, height: bed + 6 - top };
            pillar(place, block, mixOf([["#8a5f86", "#b583a2", "#dcae9c"], ["#96604f", "#cf8d73", "#efc29a"], ["#6f6a9a", "#9a92c0", "#cbb0c4"], ["#7f6a5f", "#b5957c", "#e0c49f"]][index % 4]), { rough: 1.3, seed: x, layer: 92, round: 40, deep: 0.3, sunk: 0 });
            place.toys.loose.blob({ kind: "sand", colour: "#f6e4b4" }, x, 40, 10, half + 40, 42, 22, 0.2, index + 2, 2.2, 40);
            for (const [aside, size, tint] of [[-1.12, 1.3, "#e6cdb0"], [-0.84, 0.9, "#c9a58c"], [0.5, 1, "#d9c3b0"], [0.94, 1.5, "#c9b0a0"], [1.2, 0.8, "#fff3dc"]] as const) place.toys.put(rock(index * 3 + Math.round(size * 10)), x + aside * half, 74, { size, turn: aside * 7, tint, z: 8 });
            dressed(place, block, [corals[1], anemone, plates, corals[2], tubeWorms, corals[0], corals[3]], { count: 24, size: [0.8, 1.5], tints: reefTints, others: reefTips, seed: index + 3, tilt: 0.8 });
        }
    });


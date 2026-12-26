import { playerColours } from "../../Players.ts";
import { dog, duck, duckling, fish, frog } from "../Beasts.ts";
import { person, skins } from "../Folk.ts";
import type { Place, Sky } from "../Front.ts";
import { Front, showToy, skies, splined, standing } from "../Front.ts";
import { bloom, millSails, sailPhases, windmill } from "../GardenLand.ts";
import { sheep, volcano } from "../IsleModels.ts";
import * as models from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { dinghy } from "../Obstacles.ts";
import { flagpole, flowerBed, longBoat, ringOf, seat, streetLamp } from "../Outdoors.ts";
import { bathingStripes, divingTower, duckHouse, flume, globe, jetty, onGlobe, rod, snowMonkey, snowRock, tikiBar } from "../PoolLand.ts";
import { brass, lily, reed, whole } from "../Props.ts";
import * as seaside from "../Seaside.ts";
import { drift, guardTower, kiosk, surfboard } from "../Shores.ts";
import { drop } from "../Splash.ts";
import type { Box, Wanted } from "../Toys.ts";
import { drawToy, keepToys } from "../Toys.ts";
import * as winter from "../WinterLand.ts";

type Paint = CanvasRenderingContext2D;
const leaves = ["#6fb653", "#5da552", "#83c257", "#4f9a56", "#74ad48"];
const petals = ["#ffffff", "#ffd04a", "#ff8fb8", "#f4705c"];
const cream: Skin = { kind: "painted", colour: "#f6ecd9" };
const jungle = ["#4f9a56", "#6fb653", "#3f8d57", "#83c257"];
const shoreOf = (px: number) => 690 + 7 * Math.sin(px * 0.011) + 4 * Math.sin(px * 0.031 + 2);

const layPond = (place: Place): void => {
    const { toys } = place;
    toys.blades = 11;
    place.hill("#86b86c", 240, 446, 1300, 4700);
    place.hill("#93c276", 1130, 478, 1300, 5000);
    place.hill("#79ad5e", 1760, 416, 1100, 4000);
    place.hill("#71a043", 850, 536, 860, 2900, "grass");
    place.ground({ kind: "grass", colour: "#6e9f42" }, { edge: shoreOf });
    place.water(["#2a6a5a", "#3a8f98", "#3294b6", "#2179a8", "#195d8f"], 684);
    place.strip({ kind: "sand", colour: "#d9bd86" }, [[860, 552, 24], [838, 576, 32], [760, 610, 40], [640, 640, 46], [552, 684, 60]]);
    place.put(models.church(), 866, 545, { size: 1.55, tint: "#fff3dc", other: "#5b86a8", turn: -0.12 });
    for (const [variant, px, row, size, turn, roof] of [[0, 722, 572, 1.5, 0.35, "#d9583f"], [1, 626, 594, 1.8, 0.2, "#e0a04a"], [2, 792, 552, 1.15, -0.1, "#c9604f"], [3, 950, 556, 1.3, -0.3, "#e0a04a"], [0, 1016, 584, 1.75, -0.24, "#d9583f"], [2, 1104, 566, 1.35, 0.16, "#5b86a8"]] as const) place.put(models.house(variant), px, row, { size, turn, tint: ["#fff3dc", "#f8e2c0", "#f4e9dc"][variant % 3], other: roof });
    place.put(windmill(), 1548, 456, { size: 0.42, turn: -0.1 });
    place.strew([models.oak, models.tree], 7, [20, 566, 560, 600], { size: [1.3, 2.2], tints: leaves, apart: 66 });
    place.strew([models.oak, models.tree, models.pine], 9, [1180, 560, 1880, 596], { size: [1.3, 2.1], tints: leaves, apart: 60 });
    place.strew([models.tree, models.pine], 16, [40, 470, 1700, 540], { size: [0.8, 1.3], tints: leaves, apart: 40, skip: (px) => Math.abs(px - 1548) < 70 });
    for (const [variant, px, row, size] of [[0, 96, 640, 3.4], [2, 1852, 636, 3.7]] as const) place.put(models.oak(variant), px, row, { size, tint: leaves[variant] });
    place.fence("rails", [[1090, 634], [1290, 622], [1500, 626], [1640, 640]], { size: 0.9 });
    for (const [variant, px, row, turn] of [[0, 1240, 604, 0.4], [1, 1330, 610, 2.7], [2, 1420, 600, 0.1]] as const) place.put(sheep(variant), px, row, { size: 1.5, turn });
    place.put(seat(2), 1520, 664, { size: 1.05, turn: 0.12 });
    jetty(place, 520, 692, 756, 150);
    place.put(rod(), 500, 724, { size: 1, z: 22 });
    place.put(models.boat(false), 690, 738, { size: 1.5, turn: 0.35, tint: "#d8574a", z: 3 });
    place.put(duckHouse(), 1036, 742, { size: 0.95, turn: -0.2 });
    for (const [left, right, count] of [[0, 300, 15], [1200, 1400, 9], [1660, 1920, 13]] as const) place.strew([reed], count, [left, 688, right, 712], { size: [0.9, 1.9], apart: 12 });
    place.strew([bloom], 60, [330, 610, 1660, 682], { size: [0.8, 1.2], tints: petals, apart: 10, skip: (px, row) => Math.abs(px - 640 - (640 - row) * 2.2) < 60 });
};

const boardTurn = 0.62;
const layLido = (place: Place): void => {
    const { toys } = place;
    toys.blades = 9;
    place.hill("#8fc07a", 480, 470, 1500, 4800);
    place.hill("#7db268", 1500, 452, 1400, 4300);
    place.ground({ kind: "grass", colour: "#77a84a" }, { edge: () => 690, lip: 12, rough: 0.5 });
    place.water(["#8fdedb", "#4fc3d2", "#35a9cb", "#2a8fbe", "#1f74a8"], 684);
    place.strew([models.oak, models.tree, models.tree], 22, [0, 560, 1920, 588], { size: [1.2, 2.3], tints: leaves, apart: 46 });
    place.fence("hedge", [[-120, 606], [420, 602], [980, 604], [1500, 600], [2040, 606]], { size: 1.35, tint: "#58a04e" });
    place.tiles({ kind: "stone", colour: "#ffffff" }, ["#ead9bd", "#e3cfb0", "#efe1c9", "#dcc6a6"], [-110, 634, 2030, 684], [128, 104], { high: 13 });
    place.tiles({ kind: "stone", colour: "#ffffff" }, ["#f6eee0", "#efe5d4"], [-110, 684, 2030, 690], [170, 54], { high: 18, shift: 0 });
    for (const [variant, px, row, size, tone, roof] of [[0, 92, 626, 1.5, "#e2574c", "#f4ecdf"], [1, 232, 620, 1.3, "#3f86c4", "#e9dfcd"], [2, 364, 628, 1.5, "#f0b43c", "#f4ecdf"], [3, 494, 619, 1.28, "#4fa46b", "#e9dfcd"]] as const) place.put(seaside.hut(variant), px, row, { size, tint: tone, other: roof, turn: (variant - 1.5) * -0.05 });
    place.put(kiosk(0), 682, 632, { size: 1.42, turn: 0.06 });
    place.put(guardTower(), 1172, 650, { size: 1.35, turn: -0.2 });
    for (const [variant, px, row, tone] of [[0, 600, 658, "#e2574c"], [1, 846, 646, "#3f86c4"], [2, 1004, 660, "#f0b43c"], [1, 1308, 650, "#4fa46b"]] as const) {
        place.put(seaside.parasol(variant), px, row, { size: 1.55, tint: tone, turn: px, leaning: (variant - 1) * 0.07 });
        for (const side of [-1, 1]) if (side > 0 || variant !== 2) place.put(seaside.chair(), px + side * 46, row + 6, { size: 1.55, tint: side > 0 ? tone : "#f4ecdf", turn: side * 0.24 });
    }
    for (const [variant, px, row, size] of [[0, 772, 668, 0.9], [2, 1238, 668, 0.9], [0, 1512, 664, 0.95]] as const) place.put(flowerBed(variant), px, row, { size, tint: petals[variant + 1], other: "#ffffff" });
    const flags = [[560, 640], [930, 636], [1400, 640]] as const;
    for (const [at, [px, row]] of flags.entries()) place.put(flagpole(at), px, row, { size: 1.75, tint: ["#e2574c", "#3f86c4", "#f0b43c"][at], other: "#f4ecdf" });
    place.strung("pennants", [[560, 452], [930, 448], [1400, 452]], 1950, { sag: 34, size: 1.25 });
    divingTower(place, 1452, 668, 62, 70, [92, 196], (x, y, z) => {
        for (const [up, reach] of [[6, 250], [-161, 210]]) toys.loose.within(placed(moved(x, y, z + up), spun(boardTurn)), () => toys.loose.box({ kind: "painted", colour: "#4f9fc6" }, 0, reach * 0.48, 0, 42, reach, 7, 3));
    });
    divingTower(place, 1858, 655, 84, 90, [150, 318], (x, y, z) => {
        toys.loose.lathe({ kind: "cloth", colour: "#e5604c" }, x, y, z + 66, eased([[96, 0], [92, 8], [0, 74], [0, 72]], [2, 2, 3, 0]), 28);
        toys.loose.ball(brass, x, y, z + 144, 8);
    });
    const way = splined(([[1846, 330, 1640], [1740, 340, 1500], [1645, 360, 1390], [1602, 412, 1290], [1640, 470, 1190], [1748, 506, 1120], [1846, 560, 1060], [1852, 622, 990], [1768, 668, 900], [1666, 700, 800], [1628, 744, 700], [1630, 797, 606]] as const).map(([px, row, away]): Vec => {
        const { x, y, z } = place.on(px, row, away);
        return [x, y, z];
    }), 6);
    flume(toys.loose, { kind: "enamel", colour: "#f6b73c" }, way, 40);
    for (const at of [12, 20, 28, 37, 44, 52]) {
        const [[x, y, z], [fromX, fromY, fromZ], [toX, toY, toZ]] = [way[at], way[at - 1], way[at + 1]];
        toys.loose.post(cream, x, y, -40, 7, z + 40 - 47.5 * Math.hypot(1, (toZ - fromZ) / Math.hypot(toX - fromX, toY - fromY)), 2);
    }
};

const lava = (): Mould => models.model("bay lava", (mould) => {
    const hot: Skin = { kind: "enamel", colour: "#cf5b0a", glow: 0.05 };
    mould.blob(hot, 0, 0, 98, 34.6, 34.6, 13, 0.1, 4, 1.4, 48);
    for (const [turn, low, thick] of [[0.4, 82, 5], [0.86, 60, 6], [1.24, 78, 4.4], [1.66, 46, 6.6], [2.06, 71, 5], [2.5, 62, 5.6], [2.9, 80, 5]]) mould.tube(hot, [0, 0.2, 0.4, 0.6, 0.8, 1].map((share): Vec => {
        const up = 95 + (low - 95) * share;
        const [out, aside] = [25.4 + 72 * (1 - up / 108) ** 1.8 + 5 * (1 - share) ** 2, turn + 0.05 * Math.sin(share * 5 + turn * 9)];
        return [Math.cos(aside) * out, Math.sin(aside) * out, up];
    }), (share) => thick * (0.72 + 0.4 * (1 - share) ** 3 + 0.28 * share ** 4), 14);
});
const layBay = (place: Place): void => {
    place.water(["#bfe3e2", "#4fb3c4", "#48b3b4", "#2b95ab", "#1f7ba0", "#19638c"], 567);
    place.hill("#7fb98a", 640, 548, 210, 4200, "felt");
    place.ground({ kind: "sand", colour: "#e6cb97" }, { edge: shoreOf, back: (px) => (px < 700 ? 612 + 5 * Math.sin(px * 0.02) : 612 - 44 * Math.min(1, (px - 700) / 190)), foam: "#f6fffb", rough: 0.6 });
    place.hill("#6faa4c", 1330, 528, 1500, 2900, "grass");
    place.put(volcano(), 1010, 562, { size: 2.75, turn: Math.PI });
    place.put(lava(), 1010, 562, { size: 2.75 });
    place.strew([models.tree, models.palm, models.oak], 30, [1200, 548, 1920, 594], { size: [1.3, 2.4], tints: jungle, apart: 34 });
    place.strew([models.bush], 22, [736, 600, 1190, 608], { size: [0.9, 1.9], tints: jungle, apart: 20, clumps: 0 });
    for (const [variant, px, row, size] of [[1, 786, 602, 1.5], [3, 1118, 604, 1.7], [0, 1160, 608, 1.3]] as const) place.put(models.palm(variant), px, row, { size, tint: jungle[variant], turn: px });
    place.put(models.palm(1), 610, 556, { size: 0.7, tint: "#5da552" });
    place.put(models.palm(2), 660, 558, { size: 0.55, tint: "#4f9a56" });
    place.put(seaside.tallShip(), 402, 588, { size: 0.62, turn: 0.15 });
    place.put(models.boat(true), 246, 604, { size: 0.9, turn: -0.3, tint: "#e2574c" });
    for (const [variant, px, row, size, turn, tone] of [[1, 62, 676, 4.7, 0, "#5da552"], [0, 204, 650, 3.5, 1.4, "#6fb653"], [2, 1874, 676, 4.9, 0.6, "#4f9a56"], [3, 1722, 646, 3.7, 2.2, "#74ad48"]] as const) {
        place.put(models.palm(variant), px, row, { size, tint: tone, turn });
        place.strew([models.bush], 3, [px - 60, row - 8, px + 60, row + 4], { size: [1.1, 1.8], tints: leaves, apart: 30 });
    }
    place.put(seaside.parasol(1), 452, 654, { size: 1.6, tint: "#e2574c", leaning: -0.1 });
    place.put(seaside.chair(), 398, 660, { size: 1.6, tint: "#3f86c4", turn: 0.2 });
    place.put(seaside.towel(1), 524, 666, { size: 1.4, tint: "#f0b43c", turn: -0.2 });
    place.put(seaside.sandCastle(0), 742, 676, { size: 0.86, tint: "#e2bd7c", turn: 0.3 });
    place.put(seaside.bucket(1), 826, 678, { size: 1.5, tint: "#3f86c4" });
    place.put(dinghy(1), 1000, 668, { size: 0.86, turn: 0.42 });
    for (const [variant, px, row, size, leaning] of [[0, 1180, 642, 1.7, -0.1], [1, 1220, 638, 1.9, 0.05], [2, 1262, 641, 1.6, 0.12], [1, 1304, 636, 1.75, -0.04]] as const) place.put(surfboard(variant), px, row, { size, leaning, z: -8 });
    place.put(tikiBar(), 1504, 648, { size: 1.95, turn: -0.08 });
    place.put(seaside.crab(), 1230, 676, { size: 1.3, turn: 0.4 });
    place.strew([drift, seaside.starfish, seaside.pile], 9, [300, 660, 1700, 684], { size: [0.7, 1.1], tints: ["#f0a86a", "#f6d9b0", "#e98f7a"], apart: 60 });
};

const snowy = (variant: number) => models.pine(variant, true);
const laySpring = (place: Place): void => {
    const { toys } = place;
    place.range([[-160, 430], [60, 356], [190, 420], [330, 330], [470, 446], [640, 372], [800, 470], [950, 410], [1110, 318], [1260, 420], [1390, 372], [1540, 456], [1700, 340], [1850, 410], [2080, 360]], 6400, { colour: "#50699c", snow: "#cddcf2" });
    place.hill("#a9bfe0", 380, 500, 1300, 4300, "cotton");
    place.hill("#b4c8e6", 1500, 486, 1400, 3900, "cotton");
    place.ground({ kind: "cotton", colour: "#dbe6f5" }, { edge: shoreOf, lip: 22 });
    place.water(["#5cc4bd", "#45a9b3", "#2f8aa8", "#276f97", "#1f557f"], 684, { mirror: [[380, 150, 90, "#ffc777", 0.4], [830, 200, 70, "#ffb35c", 0.22], [1690, 60, 70, "#ffc777", 0.35], [1404, 46, 330, "#fff3cf", 0.34]] });
    place.strew([snowy], 26, [600, 548, 1920, 588], { size: [1.3, 2.6], tints: ["#3f8a6c", "#4a9a72", "#357a66"], apart: 44 });
    place.strew([snowy], 9, [0, 560, 230, 590], { size: [1.6, 2.6], tints: ["#3f8a6c", "#357a66"], apart: 40 });
    const { x, y, z, grown } = place.put(winter.cabin(false), 384, 656, { size: 1.42, turn: 0.04 });
    for (const side of [-40, 40]) toys.light([x + side * 1.42 * grown, y + 110 * grown, z + 60 * grown], 270 * grown, "#ffb45c", 1.2);
    for (const [variant, px, row, size] of [[1, 706, 652, 2.7], [3, 1880, 664, 3.6], [0, 1796, 640, 2.7], [2, 22, 668, 3.3]] as const) place.put(snowy(variant), px, row, { size, tint: "#3f8a6c" });
    place.put(winter.snowMan(0), 1180, 662, { size: 1.5 });
    place.put(winter.snowMan(1), 1276, 654, { size: 1.24, turn: -0.3 });
    place.put(winter.sledge(0), 1394, 666, { size: 1.05, turn: 0.4 });
    place.put(winter.woodpile(0), 640, 662, { size: 1, turn: 0.1 });
    place.put(winter.skis(1), 596, 652, { size: 1 });
    for (const [px, row, size] of [[806, 654, 1.35], [1072, 646, 1.35], [1690, 668, 1.5]] as const) {
        const lamp = place.put(streetLamp(2), px, row, { size });
        toys.light([lamp.x + 24 * lamp.grown, lamp.y + 40, lamp.z + 90 * lamp.grown], 230 * lamp.grown, "#ffbe6e", 1.8);
    }
    place.strung("lanterns", [[812, 512], [1078, 504]], 1700, { sag: 26, size: 0.8, tones: ["#ff9d6a", "#ffd58a", "#ff8a7a"] });
    toys.light([...lit(place, 945, 640, 1500, 40)], 460, "#ffb06a", 1.4);
    place.strew([snowRock], 30, [-20, 688, 1940, 706], { size: [0.8, 2], tints: ["#8e9ab4", "#7f8ba8", "#a3adc2"], apart: 50, clumps: 0.5 });
    for (const [variant, px, row, size, turn] of [[0, 566, 724, 1.62, 0.3], [1, 636, 716, 1.3, -0.35], [2, 1016, 720, 1.5, -0.2]] as const) {
        const { x, y, grown } = place.put(snowMonkey(variant), px, row, { size, turn, z: -9 });
        for (const reach of [24, 34]) toys.loose.tube({ kind: "enamel", colour: "#bfeeee" }, ringOf(reach * size * grown).map(([along, side]): Vec => [x + along, y + side, -0.4]), 1.5, 6);
    }
    place.put(winter.penguin(1), 1486, 664, { size: 1.5, turn: -0.3 });
    place.put(winter.penguin(3), 1590, 668, { size: 1.4, turn: 0.3 });
};
const lit = (place: Place, px: number, row: number, away: number, up: number): Vec => {
    const { x, y, z } = place.on(px, row, away);
    return [x, y, z + up];
};

const sun: Flat = [1404, 214];
const day: Sky = { ...skies.day, sun: ["#fff0b8", "#fff2c4", 0.96] };
export const pools = [
    { front: new Front({ foot: 924, horizon: 566, sky: day, sun, seed: 11 }), lay: layLido },
    { front: new Front({ foot: 924, horizon: 566, sky: day, sun, seed: 22, mood: { tint: [1.07, 1, 0.9] } }), lay: layBay },
    { front: new Front({ foot: 924, horizon: 566, sky: day, sun, seed: 33 }), lay: layPond },
    { front: new Front({ foot: 924, horizon: 566, sky: "night", sun, seed: 44 }), lay: laySpring },
];
const tip = 0.27;

export const lilyToy = (context: Paint, index: number, x: number, y: number, size: number): boolean =>
    drawToy(context, `pond lily ${index}`, x, y, [150, 110, 28], standing((toys) => {
        toys.put(lily((index + 1) % 2), 0, 0, { size: 4, tint: index % 2 ? "#5fae5c" : "#4f9d57", other: index % 4 === 1 ? "#ffd9e6" : "#f29ac0", turn: index * 1.7 });
        if (index === 4) toys.put(frog(), -4, 0, { size: 1.9, z: 5, turn: -0.5 });
    }, tip), { finer: 1.5, floats: true, size });
export const duckToy = (context: Paint, index: number, x: number, y: number): boolean =>
    drawToy(context, `pond duck ${index}`, x, y, [170, 150, 40], standing((toys) => (index ? toys.put(duckling(true), 0, 0, { size: 1.9 }) : toys.put(duck(0, true), 0, 0, { size: 3.3 })), tip), { floats: true });
export const sailsToy = (context: Paint, now: number): void => {
    const wanted = (phase: number) => ({ key: `mill sails ${phase}`, box: [236, 236] as const, build: millSails(phase), floats: true });
    const { key, box, build } = wanted(Math.floor(now / 90) % sailPhases);
    pools[2].front.hazed(context, 456, () => drawToy(context, key, 1548, 367, box, build, { floats: true, size: 0.4, others: () => Array.from({ length: sailPhases }, (_, phase) => wanted(phase)) }));
};
export const floatToy = (context: Paint, lane: number, isRed: boolean, x: number, y: number): boolean =>
    drawToy(context, `lane float ${lane} ${isRed}`, x, y, [60, 40], standing(({ loose }) => loose.within(spun(Math.PI / 2, 1), () => loose.lathe({ kind: "enamel", colour: isRed ? "#e5604c" : "#f7f0de" }, 0, 0, -(8.5 + lane * 4.1), eased([[0, 0], [4 + lane * 2.4, 0], [5 + lane * 2.4, 8.5 + lane * 4.1], [4 + lane * 2.4, 17 + lane * 8.2], [0, 17 + lane * 8.2]], 2), 20)), tip), { floats: true });
export const flamingoToy = (context: Paint, x: number, y: number): boolean => drawToy(context, "lido flamingo", x, y, [160, 170, 60], standing((toys) => toys.put(seaside.flamingo(), 0, 0, { size: 1.25, turn: 0.3 }), tip), { floats: true });
export const fishToy = (context: Paint, variant: number, back: number, x: number, y: number): boolean => drawToy(context, `bay fish ${variant} ${back}`, x, y, [130, 90], standing((toys) => toys.put(fish(variant), 0, 0, { size: 2, turn: back < 0 ? Math.PI : 0, z: -20 }), 0), { floats: true });


type Make = "beach" | "heavy" | "balloon" | "tennis" | "rugby" | "frisbee" | "moon" | "twin";
const makes: { [make in Make]: { turn: (turn: number) => number; round: number; steps: number; box: Box; mould: (mould: Mould, colour: string) => void } } = {
    beach: { turn: (turn) => turn, round: whole / 3, steps: 16, box: [130, 130], mould: (mould, colour) => globe(mould, { kind: "enamel", colour: "#ffffff" }, 58, 6, (wedge) => (wedge % 2 ? (colour === playerColours[9] ? "#8196ab" : "#fff4e2") : colour)) },
    heavy: {
        turn: (turn) => turn * 0.4, round: Math.PI, steps: 18, box: [130, 130],
        mould: (mould, colour) => {
            mould.ball({ kind: "metal", colour: "#5d6878" }, 0, 0, 0, 55);
            mould.within(spun(Math.PI / 2, 0), () => mould.lathe({ kind: "enamel", colour }, 0, 0, 0, Array.from({ length: 9 }, (_, step) => {
                const up = (step / 8 - 0.5) * 0.52;
                return [57.6 * Math.cos(up), 57.6 * Math.sin(up), Math.cos(up), Math.sin(up)] as const;
            }), 64));
            for (let rivet = 0; rivet < 8; rivet++) onGlobe(mould, 55, Math.cos(rivet * 0.785 + 0.39) * 0.76, Math.sin(rivet * 0.785 + 0.39) * 0.76, () => mould.ball({ kind: "metal", colour: "#b4bfcc" }, 0, 0, rivet % 4 === 0 || rivet % 4 === 3 ? 2 : 0, 6, 6, 4));
        },
    },
    balloon: {
        turn: () => 0, round: 1, steps: 1, box: [160, 290, -45],
        mould: (mould, colour) => {
            mould.tube({ kind: "clay", colour: "#f4ecdf" }, [[0, 78, 0], [7, 100, 0], [-5, 118, 0], [6, 138, 0]], 1.5, 6);
            mould.within(sized(1, 1.08, 1), () => mould.ball({ kind: "enamel", colour }, 0, 0, 0, 70));
            mould.within(placed(moved(0, 72, 0), spun(-Math.PI / 2, 0)), () => mould.lathe({ kind: "enamel", colour }, 0, 0, -14, eased([[0, 0], [13, 0], [9, 5], [4, 14], [0, 16]], 1.6), 18));
        },
    },
    tennis: {
        turn: (turn) => turn * 2, round: Math.PI, steps: 18, box: [84, 84],
        mould: (mould, colour) => {
            mould.ball({ kind: "felt", colour: "#cde043" }, 0, 0, 0, 36);
            mould.tube({ kind: "clay", colour: "#ffffff" }, Array.from({ length: 81 }, (_, step): Vec => {
                const turn = (step / 80) * whole;
                return [35 * (0.7 * Math.cos(turn) + 0.3 * Math.cos(3 * turn)), 35 * (0.7 * Math.sin(turn) - 0.3 * Math.sin(3 * turn)), 32.1 * Math.sin(2 * turn)];
            }), 2.6, 8);
            mould.tube({ kind: "enamel", colour }, Array.from({ length: 33 }, (_, step): Vec => [Math.cos((step / 32) * whole) * 22, Math.sin((step / 32) * whole) * 22, 28.6]), 3, 8);
        },
    },
    rugby: {
        turn: (turn) => turn * 1.6, round: whole, steps: 30, box: [150, 150],
        mould: (mould, colour) => {
            const [long, thick] = [68.3, 44.8];
            const spot = (x: number, from: number, out: number): Vec => {
                const reach = thick * out * Math.sqrt(Math.max(0, 1 - (x / long) ** 2));
                return [x, -Math.cos(from) * reach, Math.sin(from) * reach];
            };
            mould.ball({ kind: "clay", colour }, 0, 0, 0, long, thick, thick);
            for (const x of [-46, 46]) mould.tube({ kind: "clay", colour: "#fff4e2" }, Array.from({ length: 41 }, (_, step) => spot(x, (step / 40) * whole, 0.98)), 3.4, 8);
            mould.tube({ kind: "cloth", colour: "#fff4e2" }, Array.from({ length: 13 }, (_, step) => spot(-30 + step * 5, 0.62, 1.01)), 2, 8);
            for (let lace = -2; lace < 3; lace++) mould.tube({ kind: "cloth", colour: "#fff4e2" }, [0.42, 0.62, 0.82].map((from) => spot(lace * 12, from, 1.02)), 2.4, 8);
        },
    },
    frisbee: {
        turn: () => 0, round: 1, steps: 1, box: [160, 100],
        mould: (mould, colour) => mould.within(spun(-1.13, 0), () => {
            mould.lathe({ kind: "enamel", colour }, 0, 0, -8, eased([[0, 0], [66, 0], [72, 6], [66, 15], [50, 17], [0, 18]], [0, 3, 5, 4, 2, 0]), 72);
            for (const [reach, up] of [[54, 8.8], [40, 9.4]] as const) mould.tube({ kind: "enamel", colour: "#fff4e2" }, Array.from({ length: 65 }, (_, step): Vec => [Math.cos((step / 64) * whole) * reach, Math.sin((step / 64) * whole) * reach, up]), 2, 6);
        }),
    },
    moon: {
        turn: (turn) => turn * 0.6, round: whole, steps: 30, box: [120, 120],
        mould: (mould, colour) => {
            mould.blob({ kind: "clay", colour: "#f2e0a0" }, 0, 0, 0, 52, 52, 52, 0.03, 3, 2, 48);
            for (const [x, y, reach] of [[0.5, -0.46, 0.19], [-0.56, -0.2, 0.23], [0.16, 0.68, 0.17], [-0.4, 0.56, 0.13], [0.72, 0.2, 0.12], [-0.1, -0.78, 0.13]] as const) onGlobe(mould, 52, x, y, () => {
                mould.lathe({ kind: "clay", colour: "#d8c07a" }, 0, 0, -2, eased([[0, 0.6], [reach * 34, 1], [reach * 47, 4.4], [reach * 58, 0], [reach * 58, -2]], [0, 2, 1.6, 1, 0]), 22);
            });
            mould.tube({ kind: "enamel", colour }, Array.from({ length: 33 }, (_, step): Vec => [Math.cos((step / 32) * whole) * 23, Math.sin((step / 32) * whole) * 23, 47]), 3, 8);
        },
    },
    twin: {
        turn: (turn) => turn, round: whole / 6, steps: 8, box: [96, 96],
        mould: (mould, colour) => {
            mould.ball({ kind: "enamel", colour }, 0, 0, 0, 42);
            for (let dot = 0; dot < 6; dot++) onGlobe(mould, 42, Math.cos(dot * 1.047) * 0.74, Math.sin(dot * 1.047) * 0.74, () => mould.ball({ kind: "enamel", colour: "#fff4e2" }, 0, 0, -1.4, 7.4, 7.4, 3));
        },
    },
};
const ballOf = (make: Make, colour: string, step: number): Wanted => {
    const { round, steps, box, mould } = makes[make];
    return { key: `ball ${make} ${colour} ${step}`, box, build: (toys) => toys.facing(0, 0, 0, () => toys.loose.within(spun((step / steps) * round), () => mould(toys.loose, colour))), floats: true };
};
export const readyBalls = (context: Paint, coming: readonly Make[], colour: string): boolean => keepToys(context, [...new Set(coming)].flatMap((make) => Array.from({ length: makes[make].steps }, (_, step) => ballOf(make, colour, step))).concat(drop), 1, true);
export const ballToy = (context: Paint, make: Make, colour: string, turn: number): boolean => {
    const { turn: turnOf, round, steps } = makes[make];
    const share = (((turnOf(turn) / round) % 1) + 1) % 1;
    const step = Math.round(share * steps);
    const { key, box, build } = ballOf(make, colour, step % steps);
    context.save();
    if (steps > 1) context.rotate((share - step / steps) * round);
    const isDrawn = drawToy(context, key, 0, 0, box, build, { floats: true, steady: true });
    context.restore();
    return isDrawn;
};
export const outriggerToy = (context: Paint, x: number, y: number, now: number): boolean =>
    showToy(context, { key: "bay outrigger", box: [330, 224, 83], floats: true, build: standing((toys) => {
        toys.put(longBoat(4), 0, 0, { size: 1.35, turn: 0.24, tint: "#a8683a", other: "#f4e3bf" });
        toys.put(dog(0, "sit"), 70, 18, { size: 1.25, turn: 0.34, z: 9 });
    }, tip) }, x, y + Math.sin(now / 900) * 2.4, { turn: Math.sin(now / 1300) * 0.016 });
const bathers = [{ legs: "walk" }, { legs: "stand" }, { legs: "stand", arms: "reach" }, { legs: "stand", arms: "hips" }] as const;
const batherOf = (pose: number, turned: number): Wanted => ({ key: `lido bather ${pose} ${turned}`, box: [90, 120, 30], floats: true, build: standing((toys) => {
    const turn = boardTurn + (turned * Math.PI) / 4;
    toys.put(person({ build: 2, wears: "shorts", shirt: "#f6ecd9", trousers: "#f6ecd9", shoes: skins[1], skin: skins[1], short: true, head: "bald", beard: "moustache", hair: "#77492d", ...bathers[pose] }), 0, 0, { size: 1.6, turn });
    toys.put(bathingStripes(), 0, 0, { size: 1.6, turn });
}, tip) });
export const batherToy = (context: Paint, now: number): void => {
    const at = (now / 1000) % 15;
    const share = Math.min(1, at / 4) - Math.min(1, Math.max(0, at - 8.6) / 3.4);
    const isStill = at > 12 || (at > 4 && at < 8.6);
    const turned = at > 8.6 && at < 12 ? Math.min(4, Math.ceil((at - 8.6) / 0.08), Math.ceil((12 - at) / 0.08)) : 0;
    const pose = turned % 4 ? 1 : at > 12 ? 3 : isStill ? 2 : Math.floor(at * 5) % 2;
    pools[0].front.hazed(context, 668, () => showToy(context, batherOf(pose, turned), 1444 - 54 * share, 464.6 + 8.6 * share + (isStill ? 0.8 * Math.sin(now / 40) * Number(pose === 2) : -Math.abs(Math.sin(at * 5 * Math.PI * 0.5)) * 2.4), { size: 1 + 0.04 * share, others: () => [...[0, 1, 2, 3].map((each) => batherOf(each, 0)), batherOf(0, 4), ...[1, 2, 3, 4].map((each) => batherOf(1, each))] }));
};

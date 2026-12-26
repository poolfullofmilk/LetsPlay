import { cairn, camp, cloudBank, domeCap, listener, llama, observatory, refractor, starWall } from "../Andes.ts";
import type { Place, Sky } from "../Front.ts";
import { flatToy, Front, showToy, standing, toned } from "../Front.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { hookLamp } from "../IsleModels.ts";
import { church, house, rock, tuft } from "../Models.ts";
import type { Flat, Vec } from "../Mould.ts";
import { lumps } from "../Mould.ts";
import { snowRock } from "../PoolLand.ts";
import { Outlines, thinned } from "../Outlines.ts";
import { luck } from "../Props.ts";
import { chair } from "../Seaside.ts";
import type { Wanted } from "../Toys.ts";
import { inMood, keepToys } from "../Toys.ts";
import { trace } from "../../Players.ts";
import { between, seeded } from "../../Random.ts";
import { drawGlow } from "../../Theme.ts";

type Paint = CanvasRenderingContext2D;
interface Hour extends Sky {
    milk: string;
    cloud: string;
    deepest: string;
    lamps: number;
}
const hourOf = (bands: readonly string[], haze: string, milk: string, cloud: string, deepest: string, tint: Vec, dome: Vec, lamps: number): Hour => ({ bands, haze, milk, cloud, deepest, lamps, reach: 5200, mood: { lamp: [-0.5, 0.42, 0.75], tint, dome, front: 1.5, contrast: 1.1, richness: 1.12, exposure: 1.04 } });
const hours = [
    hourOf(["#1d1840", "#352655", "#643c60", "#a55f5c", "#dc9462"], "#8c566a", "#8b6d9c", "#a78ba4", "#4a3560", [0.86, 0.58, 0.62], [0.36, 0.29, 0.44], 0.8),
    hourOf(["#12143a", "#222656", "#3d3a6c", "#6a5480", "#95708c"], "#5c4f7e", "#6f73ae", "#8d809c", "#332b4c", [0.6, 0.54, 0.8], [0.29, 0.28, 0.45], 1),
    hourOf(["#0a1230", "#122048", "#1f3563", "#38517f", "#566f96"], "#3a5380", "#5b78ac", "#837f93", "#26283f", [0.46, 0.56, 0.86], [0.24, 0.28, 0.43], 1.2),
    hourOf(["#071028", "#0c1e3e", "#153653", "#27526a", "#3f6d7c"], "#285264", "#4f7f98", "#7a8488", "#1e3038", [0.4, 0.57, 0.78], [0.2, 0.28, 0.38], 1.25),
    hourOf(["#0c1636", "#18284f", "#2c426f", "#55618c", "#8d86a2"], "#4c5a86", "#6b7fb0", "#8a869c", "#2c3047", [0.54, 0.58, 0.82], [0.27, 0.3, 0.44], 1.05),
    hourOf(["#1b2750", "#33446f", "#6b5d82", "#b47780", "#eba887"], "#9a7086", "#8f8db4", "#ae96a6", "#4e4264", [0.94, 0.68, 0.64], [0.38, 0.35, 0.46], 0.7),
];
const nights = hours.map((sky) => new Front({ foot: 1000, horizon: 850, sky, tall: 760, seed: 71 }));

const layStars = (place: Place, { bands, milk, lamps }: Hour): void => {
    const { loose } = place.toys;
    const shades = bands.map(colourOf);
    const [columns, rows] = [97, 47];
    loose.wear({ kind: "sky", colour: "#ffffff", glow: 0.28 });
    loose.weave(columns, rows, (column, line) => {
        const px = (column / (columns - 1)) * 2080 - 80;
        const row = (line / (rows - 1)) * 960 - 60;
        const at = Math.min(shades.length - 1.001, Math.max(0, (row / 860) * (shades.length - 1)));
        const along = (px - 980) * 0.913 - (row - 480) * 0.408;
        const aside = (px - 980) * 0.408 + (row - 480) * 0.913;
        const veil = 0.3 * Math.exp(-(((aside + 40 * lumps(along / 260, 1, 1)) / (92 + 70 * lumps(along / 190, 4, 2))) ** 2)) * (0.75 + lumps(along / 80, aside / 60, 3));
        loose.dye(blend(blend(shades[Math.floor(at)], shades[Math.floor(at) + 1], at % 1), colourOf(milk), veil * (1 - smooth(520, 800, row))));
        const { x, y, z } = place.on(px, row, 3700);
        loose.corner(x, y, z, 0, 0.3, -0.954);
    });
    const random = seeded(61);
    for (let star = 0; star < 340; star++) {
        const inBand = star < 220;
        const [along, aside] = [between(random, -1240, 1240), ((random() + random() + random()) / 1.5 - 1) * 170];
        const [px, row] = inBand ? [980 + along * 0.913 + aside * 0.408, 480 - along * 0.408 + aside * 0.913] : [random() * 1920, 66 + 700 * random() ** 1.2];
        const { x, y, z, grown } = place.on(px, row, 3690);
        if (row > 60 && row < 380 + 320 * lamps && !(px > 830 && px < 1090 && row < 186)) loose.ball({ kind: "sky", colour: ["#e8e2d2", "#b9c9ee", "#f0d9b4"][star % 3], glow: inBand ? 0.3 : 0.6 }, x, y, z, grown * (inBand ? between(random, 0.6, 1.3) : between(random, 1, 2.6)));
    }
};

const crestAt = (crest: readonly Flat[], px: number): number => {
    const next = Math.max(1, crest.findIndex(([at]) => at >= px));
    const [[left, from], [right, to]] = [crest[next - 1], crest[next]];
    return from + ((to - from) * (px - left)) / (right - left);
};
const jagged = (crest: readonly Flat[], uneven: number, seed: number): Flat[] => {
    const [first, last] = [crest[0][0], crest[crest.length - 1][0]];
    const count = Math.ceil((last - first) / 19);
    return Array.from({ length: count }, (_, at): Flat => {
        const px = first + ((last - first) * at) / (count - 1);
        return [px, crestAt(crest, px) - uneven * (2.4 * Math.abs(lumps(px / 74, seed, 1)) + 1.1 * lumps(px / 23, seed, 5) - 0.5)];
    });
};

const village = [[2, 852, 922, 0.36], [1, 884, 910, 0.34], [3, 902, 926, 0.4], [0, 930, 899, 0.33], [2, 946, 918, 0.38], [1, 1002, 916, 0.4], [3, 1026, 902, 0.34], [0, 1044, 922, 0.38], [2, 1072, 912, 0.35], [1, 976, 931, 0.42]] as const;
const banks = [[0, 250, 862, 0.44], [2, 470, 856, 0.5], [1, 640, 866, 0.5], [3, 800, 858, 0.46], [0, 1000, 856, 0.42], [2, 1190, 862, 0.5], [1, 1400, 858, 0.48], [3, 1540, 868, 0.5], [2, 380, 890, 0.72], [1, 610, 898, 0.7], [3, 776, 884, 0.62], [0, 1176, 886, 0.68], [3, 1330, 900, 0.74], [1, 1480, 890, 0.7], [0, 640, 938, 0.9], [2, 1260, 940, 0.94], [3, 804, 930, 0.7], [2, 1140, 930, 0.6], [1, 764, 964, 1], [3, 910, 950, 0.62], [2, 1016, 962, 0.86], [3, 1390, 954, 0.8], [2, 560, 946, 0.66]] as const;
const layFar = (place: Place, { cloud, deepest, haze, reach, lamps }: Hour): void => {
    const { toys, front } = place;
    place.range(jagged([[-180, 770], [20, 778], [96, 742], [150, 712], [184, 676], [216, 706], [276, 744], [360, 792], [470, 776], [560, 806], [700, 828], [900, 840], [1080, 836], [1200, 812], [1290, 780], [1330, 764], [1356, 744], [1384, 762], [1420, 778], [1480, 798], [1570, 814], [1680, 776], [1738, 736], [1776, 704], [1806, 730], [1860, 760], [1960, 790], [2100, 770]], 20, 3), 4600, { colour: "#2b3152", snow: "#eef2fb", line: 0.52, soft: 5, rough: 0.8 });
    const [columns, rows] = [181, 74];
    const billow = (x: number, y: number, seed: number) => Math.sqrt(lumps(x, y, seed) ** 2 + 0.0012);
    const heightOf = (x: number, y: number) => 92 * billow(x / 200, y / 210, 1) + 44 * billow(x / 86 + 9, y / 90, 5) + 30 * billow(x / 38, y / 44 + 7, 9) - 28;
    const spots = Array.from({ length: rows }, (_, line) => Array.from({ length: columns }, (_, column): Vec => {
        const sinks = smooth(rows - 12, rows - 1, line);
        const row = 840 + 141 * (line / (rows - 1)) ** 1.1;
        const { x, y } = place.on(960 + (column / (columns - 1) - 0.5) * 2140, row, front.reachOf(row) - 2600);
        return [x, y, heightOf(x, y) * (1 - sinks) - 70 * sinks];
    }));
    const [low, high, far, amber] = [deepest, cloud, haze, "#e8a35a"].map(colourOf);
    const litAt = (x: number, y: number) => Math.exp(-(((x - 965) / 230) ** 2) - (((y + 800) / 380) ** 2));
    toys.loose.wear({ kind: "cotton", colour: "#ffffff" });
    toys.loose.weave(columns, rows, (column, line) => {
        const row = spots[line];
        const spot = row[column];
        const west = row[Math.max(0, column - 1)];
        const east = row[Math.min(columns - 1, column + 1)];
        const near = spots[Math.min(rows - 1, line + 1)][column];
        const away = spots[Math.max(0, line - 1)][column];
        const across = east[0] - west[0];
        const deep = near[1] - away[1];
        const up = Math.max(1, across * deep);
        const tone = blend(blend(low, high, smooth(-22, 26, spot[2])), amber, 0.3 * lamps * litAt(spot[0], spot[1]));
        toys.loose.dye(blend(tone, far, 1 - Math.exp(spot[1] / reach)));
        toys.loose.corner(spot[0], spot[1], spot[2], (west[2] - east[2]) * deep, Math.max(0.08 * up, (east[2] - west[2]) * (near[0] - away[0]) - across * (near[2] - away[2])), up);
    });
    for (const [variant, px, row, size] of banks) {
        const { x, y } = place.on(px, row, front.reachOf(row) - 2600);
        place.put(cloudBank(variant), px, row, { size, z: -8, tint: toned(cloud, "#ee9c58", 0.52 * lamps * litAt(x, y)), turn: 0.16 * Math.sin(px) });
    }
    place.hill("#5d5054", 962, 886, 470, 880, "sand", 0.16);
    const [walls, roofs] = [["#d9c2a4", "#c39c7a", "#e2d3bd", "#b98a6c"], ["#a5583f", "#8a4637", "#b8704a"]];
    for (const [spot, [variant, px, row, size]] of village.entries()) place.put(house(variant, true), px, row, { size, turn: 0.9 * (luck(spot, 3) - 0.5), tint: walls[(spot * 3) % 4], other: roofs[spot % 3] });
    place.put(church(true), 968, 892, { size: 0.4, turn: 0.2, tint: "#e9dcc6", other: "#9c4f3b" });
    place.strew([tuft], 30, [846, 890, 1086, 934], { size: [0.5, 1], tints: ["#a18548", "#8a7446", "#7d7a58"], apart: 9 });
    place.strew([rock], 10, [850, 892, 1080, 930], { size: [0.12, 0.3], tints: ["#8a7a72", "#756861", "#998a7e"], apart: 24 });
    for (let lamp = 0; lamp < 16; lamp++) {
        const { x, y, z } = place.at(846 + 15.4 * lamp + 6 * luck(lamp, 1), 914 + 11 * Math.sin(lamp * 1.9) + 6 * luck(lamp, 2));
        toys.loose.ball({ kind: "glow", colour: lamp % 3 ? "#ffca80" : "#ffb060", glow: 0.7 }, x, y, z + 7, 1.9 + 0.8 * luck(lamp, 4));
    }
    for (const [px, row, power] of [[872, 920, 1.1], [960, 912, 1.5], [1052, 916, 1.2]]) { const { x, y, z } = place.at(px, row); toys.light([x, y + 50, z + 46], 170, "#ffae5e", power * lamps); }
    place.range(jagged([[-200, 806], [-60, 800], [60, 812], [170, 832], [300, 850], [390, 880], [470, 918], [540, 950]], 9, 11), 560, { colour: "#3f3b4b", snow: "#9aa4bd", line: 0.86, soft: 5, rough: 0.8, deep: 420 });
    place.range(jagged([[1390, 952], [1460, 916], [1530, 888], [1600, 872], [1690, 852], [1800, 828], [1900, 808], [2060, 796]], 9, 17), 620, { colour: "#3f3b4b", snow: "#9aa4bd", line: 0.86, soft: 5, rough: 0.8, deep: 420 });
};

const dome = { px: 232, row: 912, size: 1.02 };
const brink: readonly Flat[] = [[-200, 890], [40, 890], [200, 888], [330, 897], [430, 930], [540, 960], [700, 978], [900, 988], [1100, 985], [1290, 972], [1420, 948], [1530, 914], [1640, 897], [1780, 890], [2120, 880]];
const layNear = (place: Place, { lamps }: Hour): void => {
    const { toys } = place;
    place.range(jagged(brink, 4, 23), 150, { colour: "#62524e", snow: "#a3adc2", line: 0.93, soft: 6, rough: 0.5, deep: 640 });
    place.strip({ kind: "sand", colour: "#8d7868" }, [[262, 930, 30], [286, 946, 32], [350, 968, 44], [420, 1000, 62], [440, 1040, 80]], 2);
    place.put(observatory(), dome.px, dome.row, { size: dome.size });
    place.put(listener(), 1568, 916, { size: 0.92 });
    place.put(refractor(), 1722, 976, { size: 1.18 });
    place.put(camp(), 1640, 994, { size: 1.2, turn: 0.2 });
    place.put(chair(), 1890, 1000, { size: 1.3, turn: -0.5, tint: "#a8434a" });
    place.put(starWall(), 82, 992, { size: 1.04, turn: 0.1 });
    place.put(cairn(), 1236, 1000, { size: 0.84 });
    const lanterns = [[324, 950, 1], [470, 992, -1], [1500, 962, 1]] as const;
    for (const [px, row, way] of lanterns) place.put(hookLamp(), px, row, { size: 0.86, turn: way > 0 ? 0 : Math.PI });
    const skip = (px: number, row: number) => row < crestAt(brink, px) + 8;
    for (const [variant, px, row, size] of [[0, 548, 984, 0.86], [2, 604, 996, 0.56], [1, 1408, 978, 0.8], [3, 1456, 990, 0.6], [2, 1100, 1004, 0.5], [1, 812, 1006, 0.56], [0, 372, 930, 0.42]] as const) place.put(snowRock(variant), px, row, { size, tint: ["#6f6464", "#7b6e6a"][variant % 2], turn: px });
    place.strew([rock], 34, [20, 925, 1900, 1012], { size: [0.35, 0.95], tints: ["#77696a", "#6a5d5c", "#85776f"], apart: 44, skip });
    place.strew([tuft], 150, [-20, 900, 1940, 1014], { size: [0.9, 2.3], tints: ["#a18548", "#87703f", "#b39757", "#75663e"], apart: 6, clumps: 2.6, skip });
    for (const [px, row, out, up, reach, colour, power] of [[dome.px + 40, dome.row, 150, 50, 210, "#ffb767", 1.3], [dome.px - 60, dome.row, 140, 40, 140, "#ffb767", 0.8], [146, 992, 34, 78, 170, "#ffbd70", 1.4], [1654, 994, 40, 40, 190, "#ffbd70", 1.5], ...lanterns.map(([px, row, way]) => [px + way * 9, row, 26, 26, 120, "#ffbd70", 1] as const)] as const) {
        const { x, y, z } = place.at(px, row);
        toys.light([x, y + out, z + up], reach, colour, power * lamps);
    }
};

const drift = (variant: number, tint: string): Wanted => ({ key: `andes drift ${variant} ${tint}`, box: [640, 120, 10], floats: true, build: standing((toys) => toys.put(cloudBank(variant), 0, 0, { tint }), 0.12) });
const drifts = [[1, 935, 0.4, 7, 90], [0, 944, 0.5, 10, 480], [2, 952, 0.62, 13, 250]] as const;

const lama = (variant: number, pose: "gaze" | "peer", flicks: boolean, turn: number): Wanted => ({ key: `andes llama ${variant} ${pose} ${flicks}`, box: [80, 94, 42, -6], floats: true, build: standing((toys) => toys.put(llama(variant, pose, flicks), 0, 0, { size: 1.18, turn }), 0.1) });
const herd = [{ px: 404, row: 990, variant: 2, pose: "gaze", turn: 0.3 }, { px: 1808, row: 982, variant: 0, pose: "peer", turn: Math.PI + 0.12 }] as const;

export const drawNight = (context: Paint, hour: number, now: number): boolean => {
    const [night, sky] = [nights[hour], hours[hour]];
    const isLaid = night.layer(context, `numberRush ${hour % 2}`, `${hour}`, (place) => {
        layStars(place, sky);
        layFar(place, sky);
        layNear(place, sky);
    });
    if (!isLaid) return false;
    const base = context.globalAlpha;
    inMood(night.mood, () => {
        for (const [variant, row, size, pace, start] of drifts) {
            const px = 1240 - ((start + (now * pace) / 1000) % 680);
            context.globalAlpha = base * Math.min(smooth(1240, 1120, px), smooth(680, 800, px));
            if (context.globalAlpha > 0.01) showToy(context, drift(variant, toned(sky.cloud, "#ee9c58", 0.13 * sky.lamps)), px, row, { size });
        }
        const turned = 6 + 5.99 * Math.sin(now / 7200);
        const step = Math.floor(turned);
        const [x, y] = night.seen(dome.px, dome.row, dome.size, [0, 0, 60], 0);
        for (const [cap, share] of [[step, 1], [step + 1, turned - step]]) {
            context.globalAlpha = base * share;
            showToy(context, domeCap(cap), x, y, { size: dome.size, others: () => Array.from({ length: 13 }, (_, at) => domeCap(at)) });
        }
        context.globalAlpha = base;
        for (const [place, { px, row, variant, pose, turn }] of herd.entries()) showToy(context, lama(variant, pose, (now + place * 1900) % 5200 < 260 || (now + place * 1900) % 5200 > 4900, turn), px, row, { others: () => [true, false].map((flicks) => lama(variant, pose, flicks, turn)) });
    });
    for (const [lamp, px, row, reach] of [[0, 862, 912, 44], [1, 942, 902, 56], [2, 1012, 914, 50], [3, 1066, 906, 42]]) {
        context.globalAlpha = base * sky.lamps * (0.34 + 0.12 * Math.sin(now / 700 + lamp * 2.3));
        drawGlow(context, px, row, reach, "#ffb45e");
    }
    context.globalAlpha = base;
    return true;
};

const [whole, starSteps, starReach, giantReach] = [Math.PI * 2, 6, 56, 80];
const fifth = whole / 5;
const starToyOf = (colour: string, reach: number, step: number): Wanted => flatToy(`number star ${colour} ${reach} ${step}`, [reach * 2.44, reach * 2.44], (mould) => {
    const outline = new Outlines();
    trace(outline, "star", 0, 0, reach * 1.1);
    const loop = thinned(outline.loops[0].spots, 0.2);
    const edgeAt = (turn: number): number => {
        const [wayX, wayY] = [Math.cos(turn), Math.sin(turn)];
        return loop.reduce((most, [fromX, fromY], at) => {
            const [toX, toY] = loop[(at + 1) % loop.length];
            const [from, to] = [wayX * fromY - wayY * fromX, wayX * toY - wayY * toX];
            const share = from / (from - to);
            return from > 0 === to > 0 ? most : Math.max(most, (fromX + (toX - fromX) * share) * wayX + (fromY + (toY - fromY) * share) * wayY);
        }, 1);
    };
    const [sides, rings, high, lean] = [180, 15, reach * 0.62, (step * fifth) / starSteps];
    const edges = Array.from({ length: sides }, (_, side) => edgeAt((side / sides) * whole - lean));
    const [base, light, deep] = [colourOf(colour), blend(colourOf(colour), [1, 1, 1], 0.3), blend(colourOf(colour), colourOf("#1b1a4a"), 0.34)];
    mould.wear({ kind: "enamel", colour });
    mould.weave(sides, rings, (side, ring) => {
        const [turn, rise, edge] = [(side / sides) * whole, (ring / (rings - 1)) * (Math.PI / 2), edges[side]];
        const [across, down, out, up] = [Math.cos(turn), Math.sin(turn), Math.sin(rise), Math.cos(rise)];
        const bend = ((edges[(side + 1) % sides] - edges[(side + sides - 1) % sides]) * sides) / (2 * whole);
        const [away, round] = [out / edge, (-out * bend) / edge ** 2];
        const lit = -(across + down) * out * 0.7;
        mould.dye(lit > 0 ? blend(base, light, smooth(0, 0.9, lit)) : blend(base, deep, smooth(0, 0.95, -lit)));
        mould.corner(across * out * edge, down * out * edge, up * high, across * away - down * round, down * away + across * round, up / high);
    }, true);
});
const starsOf = (colour: string, reach: number): Wanted[] => Array.from({ length: starSteps }, (_, step) => starToyOf(colour, reach, step));
const moonReach = 40;
const moonToyOf = (colour: string): Wanted => flatToy(`number moon ${colour}`, [moonReach * 2.3, moonReach * 2.3], (mould) => mould.ball({ kind: "enamel", colour }, 0, 0, 0, moonReach));
export const drawMoon = (context: Paint, colour: string, x: number, y: number, reach: number): boolean => showToy(context, moonToyOf(colour), x, y, { size: reach / moonReach });
export const keepStars = (context: Paint, colours: readonly string[], moon: string): void => {
    for (const reach of [starReach, giantReach]) keepToys(context, colours.flatMap((colour) => starsOf(colour, reach)), 1, true);
    keepToys(context, [moonToyOf(moon)], 1, true);
};
export const starToy = (context: Paint, colour: string, turn: number, size: number): boolean => {
    const reach = size > 60 ? giantReach : starReach;
    const steps = Math.round((turn / fifth) * starSteps);
    return showToy(context, starToyOf(colour, reach, ((steps % starSteps) + starSteps) % starSteps), -2 * Math.sin(turn), 2 * Math.cos(turn), { turn: turn - (steps * fifth) / starSteps, size: size / reach, others: () => starsOf(colour, reach) });
};

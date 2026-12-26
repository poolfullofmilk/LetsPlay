import type { Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { outlinesOf } from "../../Outline.ts";
import { cow, hen, heron, swan } from "../Beasts.ts";
import { clay, gloss, mixed } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { focus } from "../Focus.ts";
import { person } from "../Folk.ts";
import { splined } from "../Front.ts";
import { millSails, sailPhases, windmill } from "../GardenLand.ts";
import { layGround } from "../GolfCourse.ts";
import { blend, colourOf, smooth, walk } from "../Isle.ts";
import { boat, bush, tree, tuft } from "../Models.ts";
import type { Flat, Skin } from "../Mould.ts";
import { lumps, moved, placed, spun } from "../Mould.ts";
import { bollard } from "../Obstacles.ts";
import { churn, fenced, flowerPail, of, streetLamp, townHouse } from "../Outdoors.ts";
import { bargeToy, bargeTurn, boarded, bridgeSteps, bridgeToy, carrierSteps, carriersToy, cheeses, clog, coping, layBricks, pollard, tulips, turfSorts, turfToy, washToys, zaanHouse } from "../PolderLand.ts";
import { iron, lanterns, lily, luck, reed, whole } from "../Props.ts";
import { oblong } from "../Saloon.ts";
import { drawPlume, steam } from "../Smoke.ts";
import type { Build, Wanted } from "../Toys.ts";
import { drawToy, keepToys } from "../Toys.ts";
import { bicycle } from "../Wheels.ts";

type Paint = CanvasRenderingContext2D;

const low = -14;
const half = 34;
const tile = half * 2;
const mill = { x: 1830, y: 338, size: 0.92 };
const bridge = { x: 114, y: 646 };
const lane = 140;
const canal = splined([[60, 1290, 0], [60, 930, 0], [60, 580, 0], [46, 486, 0], [-4, 424, 0], [-86, 400, 0], [-250, 396, 0]], 14);

const awayFrom = (x: number, y: number): number => {
    if (y > 640 || y < 300) return y > 640 ? Math.abs(x - 60) : 99;
    let best = Infinity;
    for (let at = 26; at < canal.length; at++) {
        const [[ax, ay], [bx, by]] = [canal[at - 1], canal[at]];
        const [alongX, alongY] = [bx - ax, by - ay];
        const share = clamp(((x - ax) * alongX + (y - ay) * alongY) / (alongX ** 2 + alongY ** 2), 0, 1);
        best = Math.min(best, Math.hypot(ax + alongX * share - x, ay + alongY * share - y));
    }
    return best;
};
const lengths = canal.reduce<number[]>((all, [x, y], at) => [...all, at ? all[at - 1] + Math.hypot(x - canal[at - 1][0], y - canal[at - 1][1]) : 0], []);
const afloat = (far: number, aside: number): Point & { turn: number } => {
    const at = Math.max(1, lengths.findIndex((length) => length >= far));
    const [[ax, ay], [bx, by], [cx, cy]] = [canal[at - 1], canal[at], canal[Math.min(canal.length - 1, at + 1)]];
    const share = (far - lengths[at - 1]) / (lengths[at] - lengths[at - 1]);
    const [from, to] = [Math.atan2(by - ay, bx - ax), Math.atan2(cy - by, cx - bx)];
    const turn = from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * share;
    return { x: ax + (bx - ax) * share - Math.sin(turn) * aside, y: ay + (by - ay) * share + Math.cos(turn) * aside, turn };
};
const reach = lengths.at(-1)!;
const isQuay = (x: number, y: number): boolean => x < 186 && y > -40 && (x > 116 || (y > 318 && y < 520)) && (x > 60 || y < 424) && awayFrom(x, y) > 54;
const isPond = (x: number, y: number): boolean => x > 192 && x < 1727 && y > 146 && y < 927;
const isField = (x: number, y: number): boolean => (x > 189 && x < 1732 && (y < 138 || y > 942)) || (x > 1742 && y > 850);

const greens = Array.from({ length: 12 }, (_, step): Skin => ({ kind: "grass", colour: mixed("#5f8f3e", "#8db354", step / 11) }));
const soils = Array.from({ length: 6 }, (_, step): Skin => ({ kind: "sand", colour: mixed("#5b4230", "#7a5b41", step / 5) }));
const grout: Skin = { kind: "sand", colour: "#7d6654" };
const stones = ["#bdb09b", "#aa9d8a", "#c9bda8", "#b3a591"];

const layTulips = (toys: Diorama, left: number, right: number, y: number, tone: string, seed: number): void => {
    for (let place = 0, x = left + 12 * luck(seed, 0); x < right; place++, x += 59 + 8 * luck(seed, place)) toys.put(tulips(place * 2 + seed), x, y + 5 * Math.sin(x / 260 + 1) + 3 * (luck(seed + 4, place) - 0.5), { size: 1.4 + 0.16 * luck(seed + 8, place), tint: mixed(tone, "#fff1dc", 0.16 * luck(seed + 2, place * 1.7)), turn: 0.1 * (luck(seed, place + 40) - 0.5) });
};
const [rose, cream, violet, scarlet, gold] = ["#e2688a", "#eedcae", "#6a3c86", "#cf4636", "#eeb43c"];

export const layPolder: Build = (toys) => {
    const { loose } = toys;
    toys.blades = 8;
    toys.rises.push((x, y) => 20 * smooth(1, 0.25, Math.hypot((x - mill.x) / 122, (y - mill.y + 16) / 76)));
    layGround(
        toys,
        (x, y) => {
            const tone = clamp(lumps(x / 210, y / 150, 4) + 0.5 * lumps(x / 47, y / 38, 9) + 0.5, 0, 0.999);
            if (isField(x, y) || isPond(x, y)) return soils[Math.floor(tone * 6)];
            return x < 240 && isQuay(x, y) ? grout : greens[Math.floor(tone * 12)];
        },
        (x, y) => (isPond(x, y) ? -24 : toys.heightAt(x, y) - (x < 200 ? 24 * smooth(60, 45, awayFrom(x, y)) : 0) + (isField(x, y) ? 1.6 * Math.sin(y / 5.2) : 0)),
        13,
    );
    const [shore, deep, sky] = ["#5fa9b3", "#3a86a8", "#8cc3d6"].map(colourOf);
    const wet = (x: number, y: number, edge: number) => {
        loose.dye(blend(blend(shore, deep, smooth(0, 80, edge)), sky, 0.55 * smooth(0.12, 0.34, lumps(x / 190 + 3, y / 120, 6) + 0.4 * lumps(x / 60, y / 44, 2))));
        loose.corner(x, y, low, 0, 0, 1);
    };
    loose.wear({ kind: "water", colour: "#ffffff" });
    loose.weave(65, 35, (column, row) => {
        const [x, y] = [192 + column * 24, 146 + row * 23.2];
        wet(x, y, Math.min(x - 200, 1720 - x, y - 154, 926 - y));
    });
    loose.weave(9, 48, (column, row) => {
        const { x, y } = afloat((row / 47) * reach, column * 15 - 60);
        wet(x, y, 60 - Math.abs(column * 15 - 60));
    });
    boarded(toys, [[[200, 154], [1720, 154], [1720, 926], [200, 926]]], [0, 14], -17, 19.4);

    layBricks(toys, -24, -24, 186, 1110, isQuay, ["#a8604a", "#9a5641", "#b46c52", "#8f5243", "#a5684f"]);
    walk(Array.from({ length: 60 }, (_, step) => afloat((step / 59) * reach, 52)), 23.4, (x, y, turn, place) => toys.copy(coping(), placed(moved(x, y, 1 + luck(3, place)), spun(turn)), of(stones, luck(place, 2) * 3.99)));
    for (const [x, y] of [[121, 1010], [122, 826], [120, 716], [116, 520]]) toys.put(bollard(), x, y, { size: 0.8, tint: "#3f4c5c" });
    for (const [x, y, variant, size, tint, other] of [[16, 176, 1, 1.26, "#8f5a48", "#5c7487"], [82, 184, 4, 1.32, "#d9b68a", "#8a4d3b"], [24, 312, 0, 1.52, "#4f7a72", "#b5533c"], [93, 316, 5, 1.6, "#b5614c", "#4b5f72"]] as const) toys.put(townHouse(variant), x, y, { size, tint, other });
    for (const [x, y, variant, size, tint] of [[50, 190, 3, 0.62, "#5f9a4c"], [168, 92, 1, 0.74, "#74a84c"], [1894, 146, 5, 1, "#5c9448"]] as const) toys.put(tree(variant), x, y, { size, tint, turn: x });
    for (const [x, y, variant, size] of [[1758, 122, 0, 0.84], [1908, 474, 1, 0.8], [1750, 560, 2, 0.7]]) toys.put(pollard(variant), x, y, { size, tint: "#8fb557" });
    for (const [x, y] of [[176, 246], [176, 560], [176, 900]]) toys.put(streetLamp(2, false), x, y, { size: 0.74, tint: "#6b4a3a", turn: Math.PI });
    lanterns(toys, [[1746, 470], [1896, 606], [1750, 790], [1760, 186]]);
    for (const [x, y, variant, turn] of [[6, 352, 0, 0.2], [170, 742, 1, 1.3]] as const) toys.put(bicycle(variant), x, y, { size: 0.62, turn, tint: of(["#3f7d6a", "#b5533c"], variant), other: "#f4ecdf" });
    for (const [x, y, variant, size] of [[82, 404, 0, 0.86], [96, 446, 1, 0.8], [172, 402, 2, 0.62], [172, 1000, 0, 0.6]]) toys.put(cheeses(variant), x, y, { size, turn: 0.1 * variant });
    for (const [place, [x, y]] of [[56, 344], [70, 349], [176, 816], [173, 832], [128, 352]].entries()) toys.put(flowerPail(place), x, y, { size: 0.62 });
    toys.put(person({ wears: "dress", arms: "hips", shirt: "#4a6f96", apron: "#e8dfcc", head: "scarf", hat: "#d8574a" }), 46, 362, { size: 0.74, turn: 0.5 });
    toys.put(person({ build: 0, legs: "sit", arms: "carry", shirt: "#d8a23c", trousers: "#4f6f8a", head: "straw", hat: "#d9b36a" }), 119, 884, { size: 0.8, turn: 1.4 });
    loose.tube({ kind: "wood", colour: "#8a6240" }, [[112, 886, 14], [84, 890, 34], [66, 893, 38]], 0.9, 5);
    loose.box({ kind: "stone", colour: "#b3a591" }, -8, bridge.y, -20, 48, 56, 22, 2);
    for (const [x, y, variant, size] of [[-2, 742, 0, 0.72], [8, 812, 1, 0.62], [2, 548, 2, 0.7], [6, 962, 2, 0.8], [-4, 1000, 0, 0.7]]) toys.put(reed(variant), x, y, { size, z: -10 });

    toys.lane({ kind: "sand", colour: "#a98d66" }, splined([[1836, 372, 0], [1800, 412, 0], [1752, 452, 0], [1746, 560, 0], [1752, 660, 0], [1790, 700, 0]], 9).map(([x, y]): Flat => [x, y]), [[-9, -0.6], [-6, 1.4], [6, 1.4], [9, -0.6]]);
    toys.put(windmill(), mill.x, mill.y, { size: mill.size });
    for (const x of [1764, 1896]) for (const [across, up, wide] of [[0, 0, 4], [0, 42, 14]]) loose.box({ kind: "wood", colour: "#8a6240", along: across ? 0 : 2 }, x, 486, up - 2, wide, 4, up ? 4 : 46, 1.2);
    toys.put(person({ wears: "dress", arms: "reach", shirt: "#b5654a", apron: "#efe4cc", head: "bun", hair: "#d3ad6a" }), 1786, 516, { size: 0.78, turn: 2.6 });
    toys.put(zaanHouse(), 1826, 652, { size: 1.9, tint: "#3f7a5c", other: "#b8543c" });
    layBricks(toys, 1744, 676, 1950, 722, () => true, ["#a37a60", "#96705a", "#ae856a", "#8d6854", "#a07458"]);
    for (const [place, [x, y]] of [[1752, 702], [1775, 708], [1833, 704], [1854, 709], [1878, 703], [1903, 708]].entries()) toys.put(clog(place * 2), x, y, { size: 1.24, tint: of(["#e0a63e", "#d8574a", "#4f88b5", "#e0a63e", "#5f9a66", "#ef8a34"], place), turn: 1.5 + 0.7 * (luck(7, place) - 0.5) });
    for (const [x, y] of [[1910, 664], [1918, 676]]) toys.put(churn(), x, y, { size: 0.6 });
    for (const [x, y, variant, turn] of [[1770, 738, 0, 0.3], [1846, 744, 1, 2.8], [1888, 736, 2, 0.8]] as const) toys.put(hen(variant, variant === 1), x, y, { size: 0.42, turn });
    fenced(toys, "pickets", [[1746, 762], [1940, 762]], { size: 0.62, tint: "#efe2c8", seed: 3 });
    toys.put(cow(0, true), 1802, 812, { size: 1.16, turn: 0.2 });
    toys.put(cow(2), 1886, 804, { size: 0.84, turn: 2.8 });
    toys.put(heron(2, true), 1758, 836, { size: 0.76 });
    for (const [x, y, variant, size] of [[1908, 556, 2, 0.74], [1748, 246, 3, 0.7], [176, 168, 4, 0.6], [1752, 398, 0, 0.6], [1902, 404, 5, 0.64]]) toys.put(bush(variant), x, y, { size, tint: of(["#5c9146", "#79a64c", "#4f8a4a"], variant), turn: variant });
    for (let place = 0; place < 60; place++) {
        const [x, y] = [1738 + 184 * luck(21, place), 60 + 790 * luck(place, 22)];
        if (Math.hypot(x - mill.x, y - mill.y) > 74 && (y < 560 || y > 716)) toys.put(tuft(), x, y, { size: 0.7 + 0.5 * luck(place, 5), tint: of(["#7da04a", "#6b9444", "#93b052"], place) });
    }

    for (const [row, [tone, y]] of ([[violet, -6], [violet, 28], [cream, 62], [rose, 96], [rose, 130], [scarlet, 974], [scarlet, 1008], [gold, 1042], [violet, 1076], [violet, 1110]] as const).entries()) layTulips(toys, 218, y > 900 ? 1960 : 1716, y, tone, row * 3);
    for (const [row, tone] of [rose, rose, cream].entries()) layTulips(toys, 1772, 1960, 874 + row * 32, tone, row * 3 + 31);
};

export const layRaft = (toys: Diorama, spots: readonly Point[], free: readonly Point[], seed: number): void => {
    const { loose } = toys;
    loose.box({ kind: "shadow", colour: "#ffffff" }, 960, 541, low - 1, 1520, 774, 1.2, 0);
    for (const [place, { x, y }] of spots.entries()) {
        loose.box({ kind: "sand", colour: "#30241c" }, x, y, -16, tile + 17, tile + 17, 13, 2);
        loose.box({ kind: "sand", colour: of(["#392b21", "#372a20", "#3b2d23"], luck(place, seed) * 2.99) }, x, y, -6, tile - 6, tile - 6, 5.4, 2.8);
        for (let clod = 0; clod < 3; clod++) if (luck(place + clod * 9, seed + 3) > 0.52) loose.ball({ kind: "sand", colour: clod ? "#4b382a" : "#5a4534" }, x + 44 * (luck(place, clod) - 0.5), y + 44 * (luck(clod + 7, place) - 0.5), -0.6, 2 + 2 * luck(place, clod + 4), 2.2, 1.7);
    }
    boarded(toys, outlinesOf(spots.map(({ x, y }) => [[x - half, y - half], [x + half, y - half], [x + half, y + half], [x - half, y + half]])), [7, 18], -16, 18.4);
    const isFree = (x: number, y: number) => free.some((spot) => spot.x === x && spot.y === y);
    const berths = free.filter(({ x, y }) => isFree(x + tile, y) && isFree(x, y + tile) && isFree(x + tile, y + tile));
    const berth = berths[Math.floor(luck(seed, 5) * berths.length)];
    const perch = berth && free.reduce((best, spot) => (Math.hypot(spot.x - berth.x, spot.y - berth.y) > Math.hypot(best.x - berth.x, best.y - berth.y) ? spot : best));
    if (berth) {
        const [x, y] = [berth.x + half, berth.y + half];
        toys.put(boat(false), x, y, { size: 1.3, turn: 0.5 * (luck(seed, 9) - 0.5), tint: of(["#3f7a66", "#b5533c", "#3f6d94"], seed), z: low + 2 });
        for (let pail = 0; pail < 3; pail++) toys.put(flowerPail(seed + pail), x + pail * 15 - 20, y - 4 + 5 * (pail % 2), { size: 0.7, z: low + 8 });
        loose.post({ kind: "wood", colour: "#9a6e45", along: 2 }, perch.x, perch.y, low - 4, 6, 30, 2);
        toys.put(heron(seed % 3, true), perch.x, perch.y, { size: 0.9, z: 12, turn: seed % 2 ? 0.3 : 2.7 });
    }
    for (const [place, { x, y }] of free.entries()) {
        const grown = lumps(x / 150, y / 110, seed + 0.4);
        if ((berth && Math.hypot(x - berth.x - half, y - berth.y - half) < 60) || (x === perch?.x && y === perch.y)) continue;
        if (grown > 0.04) for (let pad = 0; pad < 2 + (place % 2) + Number(grown > 0.2); pad++) toys.put(lily(place + pad), x + 52 * (luck(place, pad + 3) - 0.5), y + 50 * (luck(pad + 5, place) - 0.5), { size: 0.7 + 0.6 * luck(place + pad, 8), z: low, turn: place + pad * 2, tint: of(["#5f9f50", "#4f9150", "#7aae58"], place + pad), other: place % 3 ? "#ef9cba" : "#f3e6c8" });
        else if (grown < -0.26 && place % 3 === 0) for (let stem = 0; stem < 4; stem++) toys.put(reed(place + stem), x + 24 * (luck(place, stem) - 0.5) + (stem % 2) * 9, y + 5 * stem - 8, { size: 0.55 + 0.3 * luck(place, stem + 2), z: low });
    }
};

export const turfKey = (crop: number, column: number, row: number): string => `polder turf ${crop} ${((column + row) % 2) + 2 * Math.floor(luck(column * 1.7, row * 2.3) * 2.99)}`;
export const plates = ["", "#4f7896", "#4b8a80", "#a98a3c", "#b8703a", "#b4513f", "#a03c4c", "#8a3560", "#6d2f6c"];
const plateToy = (count: number): Wanted => ({ key: `polder plate ${count}`, box: [84, 84], build: ({ loose }) => loose.slab({ kind: "painted", colour: plates[count] }, [oblong(-29, -29, 29, 29, 14)], -2, 6, 2.8) });
const mineToy = (sort: number): Wanted => ({
    key: `polder mine ${sort}`,
    box: [100, 100, 8],
    build: (toys) => {
        const { loose } = toys;
        for (let clod = 0; clod < 15; clod++) {
            const [turn, out] = [(clod / 15) * whole + 0.3 * luck(sort, clod), 23 + 5 * luck(clod, sort)];
            loose.blob({ kind: "sand", colour: of(["#8a6646", "#71523a", "#7d5c40"], clod) }, Math.cos(turn) * out, Math.sin(turn) * out, 2, 6.4 + 2 * luck(clod, 2), 5.4, 4.6, 0.3, clod + sort, 1.6, 12);
        }
        loose.ball(clay("#1f1a1a"), 0, 0, -8, 23, 23, 9);
        toys.upright(-1, 4, 11, () => {
            loose.ball(gloss("#414b5e"), 0, 0, 0, 20.5);
            loose.within(placed(spun(-0.4 - sort * 0.5), spun(0.5, 1)), () => {
                loose.post(iron, 0, 0, 17.6, 7.4, 5.4, 1.4);
                loose.tube({ kind: "cotton", colour: "#d9c49a" }, [[0, 0, 20], [0, 0, 26], [4, -2, 30], [10, -4, 29]], 1.8, 7);
                loose.ball({ kind: "glow", colour: "#ffb44a", glow: 0.7 }, 11, -4, 29, 4);
            });
        });
    },
});
export const soot = "#6f6257";
const fieldToys: readonly Wanted[] = [...Array.from({ length: 5 * turfSorts }, (_, place) => turfToy(Math.floor(place / turfSorts), place % turfSorts)), ...plates.slice(1).map((_, place) => plateToy(place + 1)), ...[0, 1, 2].map(mineToy)];
const known = new Map(fieldToys.map((wanted) => [wanted.key, wanted]));
export const keepField = (context: Paint): boolean => keepToys(context, fieldToys, 1, true);
export const showField = (context: Paint, key: string, x: number, y: number, up: number): boolean => {
    const { box, build } = known.get(key)!;
    return drawToy(context, key, x, y + up, box, build, { steady: true });
};

const show = (context: Paint, { key, box, build, floats }: Wanted, x: number, y: number, size: number, turn: number, others?: () => readonly Wanted[]): void => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    drawToy(context, key, 0, 0, box, build, { floats, size, steady: true, others });
    context.restore();
};
const swanToy: Wanted = { key: "polder swan", box: [70, 64, 8], build: (toys) => toys.put(swan(), 0, 0, { size: 0.9 }) };
const turns = [...Array(13).keys()].map((step) => step - 24);
const sails = Array.from({ length: sailPhases }, (_, phase): Wanted => ({ key: `mill sails ${phase}`, box: [236, 236], build: millSails(phase), floats: true }));
const beats = [...Array(Math.max(bridgeSteps, carrierSteps)).keys()];

export const drawClouds = (context: Paint, now: number): void => {
    if (focus.weather) return;
    for (const [seed, y, wide] of [[0, 210, 330], [760, 560, 420], [1500, 900, 300]]) {
        const x = ((now * 0.045 + seed * 1.6) % 3000) - 540;
        context.save();
        context.translate(x, y);
        context.scale(1, 0.42);
        const shade = context.createRadialGradient(0, 0, wide * 0.3, 0, 0, wide);
        shade.addColorStop(0, "rgba(24, 44, 60, 0.26)");
        shade.addColorStop(1, "rgba(24, 44, 60, 0)");
        context.fillStyle = shade;
        context.fillRect(-wide, -wide, wide * 2, wide * 2);
        context.restore();
    }
};
export const drawLife = (context: Paint, now: number): void => {
    for (const [home, pace] of [[792, 2600], [904, 3300]]) show(context, swanToy, 33 + 4 * Math.sin(now / pace), home + 34 * Math.sin(now / pace / 2.3), 1, 0.08 * Math.sin((now / pace) * 1.7 + home));
    const sailed = (now * 0.036) % (reach + 420);
    const barge = sailed < reach ? afloat(sailed, 11 - 16 * smooth(640, 820, sailed)) : null;
    if (barge) {
        const turn = barge.turn > 0 ? barge.turn - whole : barge.turn;
        const step = clamp(Math.round(turn / bargeTurn), -24, -12);
        show(context, bargeToy(step), barge.x, barge.y - 0.75 * low, 0.86, turn - step * bargeTurn, () => turns.map(bargeToy));
    }
    const trotted = ((now * 0.064 + 916) % 1720) - 120;
    show(context, carriersToy(Math.floor(now / 170) % carrierSteps), lane, 1080 - trotted, 1, 0, () => beats.slice(0, carrierSteps).map(carriersToy));
    const open = barge ? smooth(236, 132, Math.abs(barge.y - bridge.y)) : 0;
    show(context, bridgeToy(Math.round(open * (bridgeSteps - 1))), bridge.x, bridge.y, 1, 0, () => beats.slice(0, bridgeSteps).map(bridgeToy));
    show(context, washToys[Math.floor(now / 110) % washToys.length], 1830, 477, 1.06, 0, () => washToys);
    drawPlume(context, steam, 1794, 558, now, 0.5);
    const share = ((now / 3400) % (Math.PI / 2)) / (Math.PI / 2);
    const phase = Math.floor(share * sailPhases);
    show(context, sails[phase], mill.x, mill.y - 15 - 74.4 * mill.size, mill.size, ((share * sailPhases - phase) / sailPhases) * (Math.PI / 2), () => sails);
};

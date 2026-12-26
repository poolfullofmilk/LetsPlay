import { clamp } from "../Geometry.ts";
import type { Board } from "../TreasureTrail/Map.ts";
import { cat, chick, cow, hen } from "./Beasts.ts";
import { clay, gloss } from "./Clay.ts";
import { appleTree, cherry, chunk, cloth, cloudToy, cotton, dragonCoil, greatCastle, oriel, paver, plates, rotunda, stone, toadstool, wood } from "./CloudCastleModels.ts";
import type { Diorama } from "./Diorama.ts";
import { measureOf } from "./Diorama.ts";
import { focus, isNight } from "./Focus.ts";
import { person } from "./Folk.ts";
import { barrow, beehive, bloom, gnome, potted, roseBush, sunflower, topiary, windmill } from "./GardenLand.ts";
import { basket, cup, dish, fruit, ladder, suitcase } from "./Indoors.ts";
import { blend, cell, chance, cobble, colourOf, flat, high, left, mesa, pick, sampled, smooth, spreadOut, terrain, top, walk, wide } from "./Isle.ts";
import { barrel, cabbage, crate, pumpkin } from "./IsleModels.ts";
import { bush, curve, flower, house, lampPost, mushroom, oak, pine, rock, tree, tuft } from "./Models.ts";
import type { Flat, Kind, Mould, Vec } from "./Mould.ts";
import { areaOf, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { bale, fenced, letterBox, seat, signpost, statue, stoneLantern, streetLamp, washingLine } from "./Outdoors.ts";
import { Field } from "./Outlines.ts";
import { fieldstone, flagstone, graded, lily, reed } from "./Props.ts";
import { windsock } from "./Shores.ts";
import { layBridge } from "./TrailToys.ts";
import type { Weather } from "./Weather.ts";

const [shore, roadHalf, lip] = [75, 22, 10];

interface Laid {
    step: number;
    lanes: readonly number[];
    room: number;
    slab: (place: number) => Mould;
    shift?: number;
    stagger?: number;
    size?: number;
    turned?: number;
    skew?: number;
    tint?: string;
}
const region = (deep: number, plate: keyof typeof plates, grass: string, road: string, paving: string, blooms: string, laid: readonly Laid[]) => ({ deep, plate, laid, grass: grass.split(" ").map(colourOf), road: road.split(" ").map(colourOf), paving: paving.split(" "), blooms: blooms.split(" ") });
const flags: Laid = { step: 18, lanes: [-9.6, 9.6], room: 27, shift: 9, slab: (place) => flagstone(place % 5), size: 0.66, skew: 1 };
const [farm, home, orchard, court, blossom] = [
    region(172, "millstone", "#8bc94a #b9d856", "#c98a5c #a4663f", "#d9805a #c96a48 #e29a70 #bd5f42 #d48c68", "#ffffff #ffd23f #e8433f", [{ step: 8.4, lanes: [-14.4, 0, 14.4], room: 29, stagger: 7.2, slab: () => paver(0), turned: Math.PI / 2, skew: 0.07 }]),
    region(132, "log", "#7cc455 #a6d863", "#d9b98a #b08a5c", "#f0e4cc #e4d2b2 #dcc6a4 #efdcbc", "#ff7d9c #ffffff #6fc3ff #ffd23f", [flags]),
    region(142, "apple", "#a4c64c #cfd45e", "#cfa673 #a67c50", "#e0c49a #c9b79a #b9ab9a #d8b48a #c2a27c", "#ffffff #ffb23e", [{ step: 12.4, lanes: [-12.6, 0, 12.6], room: 27, shift: 6.2, slab: (place) => cobble(place % 4), size: 0.94, skew: 0.8 }]),
    region(208, "marble", "#58ab50 #7cc458", "#cdc2ae #a59a88", "#f0e9da #e6dccb #dcd4c8 #ece0cc", "#fff0dc #7fb4ff #b58cff", [{ step: 20.6, lanes: [-10.6, 10.6], room: 34, slab: (place) => paver(1 + (place % 2)), skew: 0.05 }, { step: 15, lanes: [-23.5, 23.5], room: 32, slab: () => paver(3), tint: "#c9beb4" }]),
    region(118, "cherry", "#86cc86 #a9dc8e", "#d8b4a0 #b08876", "#f2dcd4 #e6c8c0 #f0e4d8", "#ffc3d8 #ffffff #ff9ab8", [flags]),
];
const regionOf = (x: number, y: number) => (x > 1380 && y > 715 ? blossom : x > 1000 && y < 540 + 0.88 * (x - 1000) ? court : x > 690 ? orchard : y < 650 ? farm : home);
export const castleSpace = (variant: number, x: number, y: number): Mould => plates[regionOf(x, y).plate](variant);
export const castleStep = (variant: number, x: number, y: number): Mould => plates[y < 340 || (x < 700 && y > 750) ? "cloud" : "log"](variant);
const grassAt = (x: number, y: number): Vec => {
    const { grass } = regionOf(x, y);
    const mown = regionOf(x, y) === court ? 0.34 * smooth(-0.3, 0.3, Math.sin((x * 0.8 - y) / 11)) : 0;
    return blend(grass[0], grass[1], clamp(smooth(-0.3, 0.42, lumps(x / 120, y / 120, 4.5)) * 0.8 + mown, 0, 1));
};

export const lake: readonly Flat[] = [[1228, 432], [1262, 382], [1330, 392], [1396, 366], [1452, 420], [1428, 486], [1352, 512], [1262, 498]];
const stream: readonly Flat[] = [[1345, 490], [1357, 560], [1345, 606], [1314, 640], [1310, 700]];

const hung = (x: number, y: number, z: number): Vec => [x, y + 0.75 * z, z];
const heavens: { [weather in Weather]?: readonly string[] } = { night: ["#0b1a4a", "#1f3a80", "#5a7cc0"], rain: ["#8496a8", "#a9b8c4", "#cdd7de"], fog: ["#a3b6c4", "#c0d0d9", "#e2ebee"] };
const laySky = ({ loose }: Diorama): void => {
    const [zenith, low, haze] = ((focus.weather && heavens[focus.weather]) || ["#3f93e0", "#8fd3f4", "#d8f1f8"]).map(colourOf);
    if (isNight()) for (let star = 0; star < 260; star++) {
        const [x, y] = [chance(star, 1, 3) * 1960 - 20, chance(star, 7, 5) * 1100 - 20];
        const reach = star % 9 ? 1 + 0.8 * chance(star, 3, 8) : 2.6;
        loose.ball({ kind: "glow", colour: ["#fff2d0", "#d5e2ff", "#ffffff"][star % 3], glow: 0.6 }, ...hung(x, y, -262 - y / 9), reach, reach, reach);
    }
    loose.wear({ kind: "glow", colour: "#ffffff", glow: 1 });
    loose.weave(161, 93, (column, row) => {
        const [x, y] = [-40 + column * 12.5, -30 + row * 12.5];
        const veil = lumps((x + y * 1.4) / 640, (y - x * 0.5) / 300, 6.5) + 0.5 * lumps((x - y * 1.2) / 330, (y + x * 0.6) / 210, 2.5);
        const tone = blend(blend(zenith, low, clamp(y / 1080, 0, 1)), haze, 0.12 + 0.26 * smooth(-0.4, 0.5, veil));
        loose.dye(tone.map((part) => (part ** 2.2 * 0.235) ** (1 / 2.2)) as unknown as Vec);
        loose.corner(...hung(x, y, -275 - y / 9), 0, 0, 1);
    });
};

type Edge = ReturnType<typeof rimOf>[number];
const rimOf = (loop: readonly Flat[], step: number) => {
    const spots: Flat[] = [];
    walk([...loop, loop[0]].map(([x, y]) => ({ x, y })), step, (x, y) => spots.push([x, y]));
    const way = Math.sign(areaOf(loop));
    return spots.map(([x, y], at) => {
        const [before, after] = [spots[(at + spots.length - 2) % spots.length], spots[(at + 2) % spots.length]];
        const long = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
        return { x, y, outX: (way * (after[1] - before[1])) / long, outY: (way * (before[0] - after[0])) / long };
    });
};

const [humus, earth, loam] = ["#6d452c", "#a06a42", "#c8905a"].map(colourOf);
const strata = graded(["#e6b080", "#d8a488", "#c8a8a4", "#b9b4cc", "#b6c6e6"], 20);
const layUnder = (toys: Diorama, loop: readonly Flat[]): void => {
    const { loose } = toys;
    const [first, last] = [Math.min(...loop.map(([x]) => x)), Math.max(...loop.map(([x]) => x))];
    const rim = rimOf(loop, 7);
    const deepOf = ({ x, y, outY }: Edge) => regionOf(x, y).deep * Math.sin(Math.PI * clamp((x - first) / (last - first), 0.02, 0.98)) ** 0.7 * (0.86 + 0.6 * lumps(x / 58, y / 90, 6.5)) * smooth(-0.35, 0.5, outY);
    const belt = (kind: Kind, profile: readonly (readonly number[])[], toneOf: (edge: Edge, ring: number, at: number) => Vec, bend: (edge: Edge, out: number, up: number, at: number, ring: number) => Flat) => {
        loose.wear({ kind, colour: "#ffffff" });
        loose.weave(rim.length, profile.length, (at, ring) => {
            const { x, y, outX, outY } = rim[at];
            const [far, height, aside = 1, upward = -0.3] = profile[ring];
            const [out, up] = bend(rim[at], far, height, at, ring);
            loose.dye(toneOf(rim[at], ring, at));
            loose.corner(x + outX * out, y + outY * out, up, outX * aside, outY * aside, upward);
        }, true);
    };
    belt("grass", [[-15, 0.4, 0, 1], [-6, 0.2, 0.2, 1], [1, -1.4, 0.7, 0.8], [5.4, -5.4, 1, 0.1], [6, -10, 1, -0.2], [3, -14, 0.5, -1]], ({ x, y }, ring) => blend(grassAt(x, y), humus, ring > 3 ? 0.16 : 0), ({ x, y, outY }, out, up, at, ring) => {
        const falls = y > 600 && Math.abs(x - 1310) < 15 ? -8 : 0;
        return [(ring > 2 ? out * (1 + 0.9 * Math.min(0, outY)) : out) + falls, up * (ring > 3 ? 1 + 2.6 * Math.max(0, lumps(at * 0.41, first, 1.5)) + 0.9 * Math.max(0, lumps(at * 0.11, first, 5.5)) : 1) + falls];
    });
    const depths = [0, 0, 0, 0, 0.06, 0.26, 0.46, 0.64, 0.74];
    belt("sand", [[2, -9], [3, -18], [0, -30], [-6, -42], [-14, -46], [-26, -46], [-42, -46], [-62, -46], [-86, -46]], (_, ring, at) => blend(blend(humus, earth, ring / 4), loam, clamp(1.2 * lumps(at * 0.17, ring * 1.1, 7.5), 0, 0.6)), (edge, out, up, at, ring) => [out + 4 * lumps(at * 0.21, up * 0.05, 2.5), up - (deepOf(edge) * depths[ring]) / 0.75]);
    for (let level = 0; level < 9; level++)
        rimOf(loop, 19 + level).forEach((edge, at) => {
            const { x, y, outX, outY } = edge;
            const [deep, chanced] = [deepOf(edge), chance(x, y, level + 1)];
            const shown = (level + 0.55 + 0.7 * chanced) * 27;
            if (deep < 14 || shown > deep + 16 || chanced < 0.12) return;
            const reach = 14.5 + 9 * chance(x, y, level + 21) - level * 0.4;
            const [inset, from] = [reach * 0.72 + level * 8.4 + 5 * chance(x, y, level + 12), 32 + 5 * chance(x, y, level + 5) + level * 3];
            toys.copy(chunk(at % 4), placed(moved(x - outX * inset, y - outY * inset, -from), spun((chanced - 0.5) * 0.24, 1), spun(at * 2.4), sized(reach, reach, (shown + inset) / 0.75 - from)), pick(strata, clamp(shown / 190 + 0.24 * (chanced - 0.5), 0, 0.999)));
        });
    rimOf(loop, 31).forEach((edge, at) => {
        const { x, y, outX, outY } = edge;
        const [chanced, long] = [chance(x, y, 31), 34 + 90 * chance(x, y, 34) * smooth(0, 90, deepOf(edge))];
        if (outY < -0.1) return;
        if (chanced < 0.5) toys.copy(fieldstone(at % 6), placed(moved(x + outX * 1.5, y + outY * 1.5, -21 - 18 * chance(x, y, 32)), spun(at), sized(0.42 + 0.4 * chanced)), "#c0b0a2");
        if (chanced > 0.34) loose.tube(wood(pick(["#c49a68", "#a87c50", "#d4b080"], chance(x, y, 37))), Array.from({ length: 9 }, (_, step): Vec => {
            const [share, out] = [step / 8, 2 + 5 * Math.sin(step * 0.275)];
            return [x + outX * out + 9 * (chance(x, y, 35) - 0.5) * Math.sin(share * 5 + at) * (0.4 + share), y + outY * out, -10 - long * share];
        }), (share) => (1.5 + 1.5 * chance(x, y, 36)) * (1 - 0.72 * share), 6);
    });
};

type Grounds = ReturnType<typeof layGround>;
const layGround = (toys: Diorama, board: Board) => {
    const fresh = () => new Field(left, top, wide, high, cell);
    const [coast, road, wet] = [fresh(), fresh(), Field.of([[...lake]], left, top, wide, high, cell)];
    const rings = [...board.fills, ...board.scraps].map((ring) => ring.map(flat));
    for (const { points, bridge } of board.trails) {
        const sparse = bridge ? [] : points.filter((_, place) => place % 3 === 0 || place === points.length - 1);
        sparse.slice(1).forEach((to, index) => {
            coast.near(flat(sparse[index]), flat(to), shore + 12, shore);
            road.near(flat(sparse[index]), flat(to), 78, roadHalf);
        });
    }
    for (const space of board.islets) road.near(flat(board.spaces[space]), flat(board.spaces[space]), 78, roadHalf + 8);
    stream.slice(1).forEach((to, index) => wet.near(stream[index], to, 60, 13 - index));
    const inside = Field.of(rings, left, top, wide, high, cell);
    for (const ring of rings) ring.forEach((from, index) => coast.near(from, ring[(index + 1) % ring.length], shore + 12, shore));
    const { columns, rows, far } = coast;
    const spotOf = (at: number): Flat => [left + (at % columns) * cell, top + Math.floor(at / columns) * cell];
    const fresher = (value = 0) => new Float32Array(columns * rows).fill(value);
    const [wander, ground, turf, water, green] = [fresher(), fresher(-14), fresher(-14), fresher(-6.4), fresher(-30)];
    far.forEach((_, at) => {
        if (inside.far[at] < 0) far[at] = Math.min(far[at], -shore);
        if (far[at] > 1e3) return;
        const [x, y] = spotOf(at);
        wander[at] = lumps(x / 74, y / 74, 1.5);
        far[at] += wander[at] * 30 + lumps(x / 27, y / 27, 5.5) * 9;
    });
    spreadOut(coast);
    coast.soften(1, 420);
    wet.soften(1, 90);
    far.forEach((away, at) => {
        if (away > 8) return;
        const [x, y] = spotOf(at);
        const edge = (green[at] = Math.min(lip - away, road.far[at] + lumps(x / 16, y / 16, 8.5) * 6, wet.far[at] - 2));
        ground[at] = wet.far[at] < 4 && road.far[at] > 2 ? -9 : -3.4 + 1.4 * clamp(-road.far[at] / 14, 0, 1);
        turf[at] = edge <= 0 ? -14 : -8 + 8 * Math.sqrt(1 - (1 - clamp(edge / lip, 0, 1)) ** 2) + 11 * smooth(8, 70, Math.min(edge, -away)) * (0.55 + wander[at] * 1.3);
    });
    terrain(toys, "sand", coast, ground, (at, x, y) => blend(regionOf(x, y).road[0], regionOf(x, y).road[1], smooth(-15, 1, road.far[at])), (at) => green[at] < lip + 6 && far[at] < -6);
    terrain(toys, "grass", coast, turf, (_, x, y) => grassAt(x, y), (at) => green[at] > -4 && far[at] < -3);
    const [bank, light, deep] = ["#a5e6ea", "#58c4e4", "#2f94cf"].map(colourOf);
    terrain(toys, "water", coast, water, (at) => blend(blend(bank, light, smooth(0, -12, wet.far[at])), deep, smooth(-12, -56, wet.far[at])), (at) => wet.far[at] < 3 && far[at] < 2);
    for (const loop of coast.contours(0, 0.6)) if (loop.length > 20) layUnder(toys, loop);
    toys.rises.push((x, y) => {
        const at = clamp(Math.round((y - top) / cell), 0, rows - 1) * columns + clamp(Math.round((x - left) / cell), 0, columns - 1);
        return Math.max(ground[at], turf[at]);
    });
    const grounds = { inland: (x: number, y: number) => -sampled(coast, x, y), offRoad: (x: number, y: number) => sampled(road, x, y), offWater: (x: number, y: number) => sampled(wet, x, y) };
    for (const loop of wet.contours(5)) rimOf(loop, 12.6).forEach(({ x, y, outX, outY }, at) => {
        if (grounds.inland(x, y) > 3 && grounds.offRoad(x, y) > 5) toys.put(fieldstone(at % 6), x, y, { z: -4.6, size: 0.62 + 0.26 * chance(x, y, 3), turn: Math.atan2(outY, outX) + 1.57, tint: pick(["#e9e0d2", "#d6ccc0", "#f0e6d4", "#c9c0ba"], chance(x, y, 4)) });
    });
    return grounds;
};

const layRoads = (toys: Diorama, board: Board, { offRoad }: Grounds): void => {
    for (const { points, bridge } of board.trails) {
        const middle = points[points.length >> 1];
        const { laid, paving } = regionOf(middle.x, middle.y);
        if (!bridge) for (const { step, lanes, room, slab, shift = 0, stagger = 0, size = 1, turned = 0, skew = 0, tint } of laid)
            walk(points, step, (x, y, turn, place) => lanes.forEach((lane, index) => {
                const [on, off] = [shift * ((place + index) % 2), lane + (place % 2) * stagger];
                const [atX, atY] = [x + Math.cos(turn) * on - Math.sin(turn) * off, y + Math.sin(turn) * on + Math.cos(turn) * off];
                if (offRoad(atX, atY) < 1 && board.spaces.every((spot) => Math.hypot(spot.x - atX, spot.y - atY) > room)) toys.put(slab(place), atX, atY, { z: -3.1, size, turn: turn + turned + skew * (chance(atX, atY, 2) - 0.5), tint: tint ?? pick(paving, chance(atX, atY, 1)) });
            }));
    }
};

const planks = ["#c08a50", "#a96c37", "#cf9c60", "#9a6233"];
const clouds: readonly (readonly number[])[] = [
    [118, 128, 0, 0.86, -120], [998, 112, 1, 0.8, -120], [905, 424, 4, 1, -190], [560, 700, 0, 0.8, -190], [84, 640, 1, 1.24, -200],
    [1560, 720, 1, 0.9, -290], [1310, 972, 2, 1, -320], [240, 1040, 0, 1.5, -280], [610, 1040, 2, 1.6, -270], [930, 1062, 1, 1.5, -290], [1240, 1050, 0, 1.4, -280], [1560, 1060, 2, 1.5, -280], [1800, 1000, 1, 1.9, -270], [60, 1010, 2, 1.3, -260], [1880, 790, 0, 1, -230], [1010, 540, 0, 0.6, -240],
];
const layAir = (toys: Diorama, board: Board): void => {
    const { loose } = toys;
    for (const { points, bridge } of board.trails) {
        const [x, y] = [(points[0].x + points.at(-1)!.x) / 2, (points[0].y + points.at(-1)!.y) / 2];
        if (!bridge || y < 400) continue;
        if (x > 700 || y < 750) layBridge(toys, points, 44, 44, planks);
        else walk(points, 25, (atX, atY, _, place) => {
            if (place > 1) for (const side of [-1, 1]) toys.put(cloudToy(3), atX + 9 * side, atY - 12 + side * 17 + 8 * (chance(atX, side, 2) - 0.5), { z: -25, size: 0.86 + 0.3 * chance(atX, side, 3), turn: place * 1.9 + side });
        });
    }
    for (const [x, y, variant, size, z] of clouds) toys.put(cloudToy(variant), x, hung(x, y, z)[1], { z, size });
    for (const [x, y] of [[679, 253], [799, 223], [919, 232], [1034, 280]]) for (const [aside, down, size] of [[-17, 4, 0.92], [18, 5, 0.86], [0, -5, 0.96], [3, 13, 0.8]]) toys.put(cloudToy(3), x + aside, y + down - 13, { z: -25, size, turn: x + aside });
    for (let strand = 0; strand < 13; strand++) {
        const aside = (strand - 6) * 2.7;
        loose.tube({ ...clay(["#8ed2f2", "#e9f8ff", "#b9e4f8", "#6cc0ea"][(strand * 3) % 4]), glow: 0.05 }, Array.from({ length: 24 }, (_, step): Vec => {
            const [down, over] = [step / 23, Math.min(1, step / 4.6) * 1.57];
            return [1310 + aside * (1 + 0.3 * down) + 1.6 * Math.sin(down * 7 + strand), 660 + 30 * Math.sin(over) - Math.abs(aside / 5), 1 - 14 * (1 - Math.cos(over)) - 335 * Math.max(0, down - 0.12) + (strand % 3) * 1.4];
        }), (share) => 2.6 + 0.9 * Math.sin(share * 9 + strand), 8);
    }
    for (let ball = 0; ball < 15; ball++) loose.blob(cotton(ball % 3 ? "#e2f7ff" : "#d2eafa"), ...hung(1276 + (ball % 8) * 10 + (ball > 7 ? 4 : 0), (ball > 7 ? 948 : 926) + 6 * Math.sin(ball * 2.1), ball > 7 ? -290 : -300), 13 + 3 * chance(ball, 1, 1), 11, 9, 0.2, ball * 2.7, 1.6, 16);
    const stem = curve([146, 786, 0], [18, 636, 40], [112, 500, 6], 44).map(([x, y, z], step): Vec => [x + 6 * Math.sin(step * 0.5), y, z + 6 * Math.cos(step * 0.5)]);
    loose.tube(clay("#5f9f3c"), stem, (share) => 8.4 - 3 * share, 14);
    loose.tube(clay("#8cc84e"), stem.map(([x, y, z], step): Vec => [x + 9 * Math.sin(step * 0.8), y, z + 9 * Math.cos(step * 0.8)]), (share) => 3 - 1.4 * share, 9);
    for (let leaf = 2; leaf < 42; leaf += 3) loose.within(placed(moved(...stem[leaf]), spun((leaf % 2 ? 0 : Math.PI) - 0.5 + chance(leaf, 1, 1)), spun(-0.24, 1)), () => {
        loose.ball(clay(leaf % 2 ? "#78b944" : "#94cf55"), 19, 0, 4, 13 + 4 * chance(leaf, 1, 2), 8.6, 2.4);
        loose.tube(clay("#b6e07a"), [[4, 0, 5], [16, 0, 7.4], [29, 0, 5.4]], 1, 6);
    });
    toys.put(person({ build: 0, legs: "walk", arms: "cheer", shirt: "#e07a5c", trousers: "#6f8fb8", head: "peaked", hat: "#7fb25c" }), stem[21][0] + 5, stem[21][1] + 12, { z: stem[21][2] + 10, turn: Math.PI - 0.3 });
    for (const [x, y, reach, isHome] of [[934, 318, 25, 0], [1606, 158, 30, 1]]) {
        const [, atY, z] = hung(x, y, -150);
        for (let part = 0; part < 9; part++) toys.copy(chunk(part % 4), placed(moved(x + Math.cos(part * 2.4) * reach * 0.6 * (part ? 1 : 0), atY + Math.sin(part * 2.4) * reach * 0.44, z - 3), spun(part), sized(reach * 0.46, reach * 0.46, reach * (part ? 1 + chance(part, x, 1) : 2.4))), pick(strata, 0.2 + part * 0.07));
        loose.blob({ kind: "grass", colour: "#9ccf58" }, x, atY, z, reach, reach * 0.8, 6, 0.14, x, 1.4, 40);
        toys.put(isHome ? house(1, true) : pine(1), x - 4, atY - 4, { z: z + 4, size: 0.42, tint: isHome ? "#fbeed6" : "#4a9a48", other: "#e4614c" });
        toys.put(isHome ? tree(1) : rock(1), x + 15, atY + 4, { z: z + 4, size: 0.36, tint: isHome ? "#87c24c" : "#c9bfb2" });
    }
};

type Thing = readonly [mould: Mould, x: number, y: number, size?: number, turn?: number, tint?: string, other?: string];
const put = (toys: Diorama, things: readonly Thing[]): void => things.forEach(([mould, x, y, size, turn, tint, other]) => toys.put(mould, x, y, { size, turn, tint, other }));
const grow = (toys: Diorama, { inland }: Grounds, things: readonly Thing[]): void => things.forEach(([mould, x, y, size = 1, turn = x, tint]) => {
    const [reach, tall] = measureOf(mould).map((far) => far * size);
    if (inland(x + reach * 0.4 + tall * 0.6, y + tall * 0.24) < 2) put(toys, [[mould, x, y, size, turn, tint]]);
    else toys.grow(mould, x, y, { size, turn, tint, leaning: (chance(x, y, 6) - 0.5) * 0.12 });
});
const greens = ["#5aa640", "#6fb848", "#87c24c", "#4a9448", "#9acb52"];

const layFarm = (toys: Diorama, grounds: Grounds): void => {
    const { loose } = toys;
    mesa(toys, 200, 398, 92, 60, 26, "#c2a98c", "#a4d24e", 4);
    toys.put(windmill(), 200, 392, { size: 1.1, z: 26 });
    for (let step = 0; step < 4; step++) toys.upright(200 + step * 3, 458 + step * 5, 18 - step * 6, () => loose.box(stone("#d8cab4"), 0, 0, -6, 34 - step, 12, 7, 2));
    ["#e8433f", "#ffd23f", "#ff8ab4", "#fff0dc", "#b183e0"].forEach((tint, row) => {
        const y = 483 + row * 11.6;
        const spots = Array.from({ length: 22 }, (_, place): Flat => [128 + place * 10.6 + row * 1.4, y + 3 * Math.sin(place * 0.22 + 2.7)]).filter(([x]) => grounds.inland(x, y) > 21);
        loose.tube({ kind: "sand", colour: "#9a6a42" }, spots.map(([x, atY]): Vec => [x, atY + 2, toys.heightAt(x, atY) - 1]), 4.6, 8);
        spots.forEach(([x, atY], place) => toys.put(bloom(1), x, atY, { size: 0.76 + 0.2 * chance(x, atY, 2), turn: place, tint }));
    });
    grow(toys, grounds, [[oak(0), 290, 196, 0.98, 1, greens[0]], [tree(1), 326, 184, 0.76, 2, greens[2]], [pine(0), 398, 180, 0.96, 1, "#3f8a46"], [oak(2), 446, 190, 0.8, 3, greens[4]], [tree(3), 520, 206, 0.92, 2, greens[1]], [tree(0), 558, 216, 0.66, 2, "#f6a8c4"], [pine(2), 640, 366, 0.66, 0, "#4a9a48"], [tree(2), 452, 516, 0.62, 1, greens[2]]]);
    loose.within(placed(moved(452, 338, toys.heightAt(452, 338) - 0.4), spun(0.16)), () => {
        for (let tile = 0; tile < 20; tile++) loose.box(cloth((tile + Math.floor(tile / 5)) % 2 ? "#fff3e0" : "#e65a4c"), (tile % 5) * 12 - 24, Math.floor(tile / 5) * 11 - 16, 0, 12.2, 11.2, 2, 0.8);
    });
    put(toys, [[basket(1), 426, 332, 0.66, 0.3], [dish(10), 456, 336, 0.62], [dish(9), 474, 346, 0.56], [fruit(6), 448, 350, 0.7], [cup(8), 474, 328, 0.7], [person({ legs: "floor", arms: "clap", shirt: "#f2b84a", head: "ponytail", hair: "#77492d" }), 418, 352, 0.86, 0.9], [person({ legs: "floor", arms: "lap", shirt: "#6fae7c", head: "straw", hat: "#e8c878" }), 494, 332, 0.86, -1.1], [barrow(0), 318, 452, 0.62, -0.4, "#d8694c"], [cow(0, true), 560, 446, 0.84, 2.7], [bale(0), 612, 330, 0.44, 0.4], [bale(1), 296, 236, 0.5, 0.2], [signpost(3), 434, 404, 0.56, 0, "#a8703f", "#f0d9a8"]]);
};

export const berths: readonly Flat[] = [[244, 938], [288, 940], [156, 874], [332, 936], [282, 846], [376, 918], [116, 896], [324, 838], [416, 894], [464, 850]];
const layHome = (toys: Diorama, grounds: Grounds): void => {
    berths.forEach(([x, y], seat) => toys.put(plates.log(seat % 3), x, y + 11, { size: 0.5, turn: seat }));
    toys.put(toadstool(), 236, 826, { size: 1.12 });
    fenced(toys, "pickets", [[146, 936], [186, 960], [250, 973], [320, 969], [384, 946], [436, 908]], { size: 0.6, tint: "#fbf3e4" });
    for (const [x, y, tint, crop] of [[350, 770, "#8fcf4a", cabbage], [356, 792, "#ffffff", pumpkin], [342, 812, "#c86aa8", cabbage]] as const) {
        toys.loose.box({ kind: "sand", colour: "#8a5a38" }, x, y, -3, 62, 15, 7, 3);
        for (let place = 0; place < 5; place++) toys.put(crop(place), x - 24 + place * 12, y, { size: 0.8 + 0.2 * chance(place, y, 1), turn: place, tint, z: 4 });
    }
    grow(toys, grounds, [[oak(1), 306, 764, 0.76, 0, greens[2]], [tree(3), 158, 792, 0.72, 1, greens[0]], [tree(1), 456, 786, 0.5, 1, greens[4]]]);
    for (const [x, y] of [[312, 846], [382, 818]]) toys.loose.post(wood("#a87c50"), x, y, -2, 1.6, 40, 0.6);
    washingLine(toys, [312, 846, 36], [382, 818, 36], { size: 0.62 });
    layBridge(toys, [{ x: 146, y: 904 }, { x: 98, y: 901 }], 0, 0, planks, 0.62);
    put(toys, [[sunflower(0), 172, 806, 0.62], [sunflower(1), 160, 818, 0.66, 1], [gnome(), 292, 856, 0.34, 0.3], [letterBox(0), 188, 948, 0.5], [barrow(1), 384, 838, 0.5, 2.6, "#5f9fc8"], [cat(1, "sleep"), 194, 864, 0.8, 0.6], [lampPost(true, 46), 150, 862, 1], [potted(0), 184, 846, 0.36], [mushroom(1), 304, 850, 0.9, 0, "#ef7a4c"], [mushroom(0), 180, 862, 0.6, 1, "#f2b84a"], [barrel(), 160, 916, 0.72], [suitcase(0), 134, 905, 0.5, 0.4], [windsock(), 108, 884, 0.5]]);
};

const layOrchard = (toys: Diorama, grounds: Grounds): void => {
    grow(toys, grounds, [[appleTree(0), 958, 756, 0.9, 0, greens[0]], [appleTree(1), 909, 776, 0.82, 1, greens[1]], [appleTree(2), 1009, 806, 0.78, 2, greens[2]], [appleTree(1), 925, 827, 0.73, 1, greens[3]], [appleTree(0), 968, 834, 0.78, 0, greens[1]], [tree(2), 884, 640, 0.76, 0, greens[2]], [pine(3), 918, 610, 0.8, 0, "#4a9a48"], [oak(3), 806, 672, 0.7, 0, greens[4]], [tree(3), 1096, 694, 0.74, 0, "#e0a540"]]);
    fenced(toys, "rails", [[734, 862], [790, 910], [870, 938], [960, 946], [1050, 936], [1130, 902], [1176, 858]], { size: 0.62, tint: "#d8b080" });
    put(toys, [[beehive(), 772, 716, 0.62, 0.2], [beehive(), 748, 744, 0.54, -0.2], [beehive(), 802, 706, 0.5], [ladder(0, 7), 938, 768, 0.62, 0.3], [basket(0), 1040, 812, 0.62], [basket(0), 878, 806, 0.5, 1], [barrow(1), 1138, 764, 0.52, 2.2, "#c9643f"], [hen(0), 732, 806, 0.8, 0.5], [hen(0), 746, 826, 0.8, 2.6], [chick(), 724, 822, 0.8, 1], [chick(), 738, 838, 0.8, -0.6], [crate(), 888, 916, 0.72, 0.2], [crate(), 908, 922, 0.6, 0.7], [person({ arms: "carry", shirt: "#d8694c", head: "scarf", hat: "#f2d9a0", wears: "dress", apron: "#fff3e0" }), 1030, 912, 0.92, 0.3], [bale(3), 1150, 838, 0.4]]);
    for (let apple = 0; apple < 9; apple++) toys.loose.ball(gloss(apple % 4 ? "#e23b34" : "#f2a03c"), 879 + (apple % 3) * 8 + (apple > 5 ? 4 : 0), 912 + Math.floor(apple / 3) * 4, apple > 5 ? 20 : 16, 4);
};

const layCourt = (toys: Diorama, grounds: Grounds): void => {
    const { loose } = toys;
    mesa(toys, 1742, 574, 134, 50, 30, "#c0b4b2", "#84c95c", 3);
    toys.put(greatCastle(), 1742, 566, { size: 0.9, z: 30 });
    toys.put(dragonCoil(), 1748, 526, { size: 0.93, z: 193 });
    for (let step = 0; step < 5; step++) toys.upright(1742 - step * 1.5, 622 + step * 6, 22 - step * 6, () => loose.box(stone(step % 2 ? "#e2d6c6" : "#d6c8b8"), 0, 0, -6, 50 + step * 3, 13, 7, 2));
    walk([{ x: 1742, y: 650 }, { x: 1704, y: 664 }, { x: 1650, y: 652 }, { x: 1610, y: 626 }, { x: 1568, y: 598 }], 12.5, (x, y, turn, place) => {
        for (const lane of [-11, 0, 11]) toys.put(flagstone((place + lane + 11) % 5), x - Math.sin(turn) * lane + Math.cos(turn) * (lane ? 0 : 6), y + Math.cos(turn) * lane, { size: 0.5, turn: turn + place, tint: pick(["#f6ecdc", "#e8dac6", "#f0e2ce"], chance(x, lane, 1)), z: toys.heightAt(x, y) - 0.6 });
    });
    toys.put(rotunda(), 1290, 354, { size: 0.84 });
    toys.put(oriel(), 1720, 684, { size: 0.9, z: -62 });
    toys.put(person({ build: 0, legs: "sit", arms: "carry", shirt: "#7aa6d8", trousers: "#e8d6b0", head: "straw", hat: "#f0cf80" }), 1052, 474, { size: 0.9, turn: 1.3 });
    loose.tube(wood("#b98554"), [[1046, 474, 12], [1024, 466, 34], [1006, 462, 44]], (share) => 1.6 - 0.8 * share, 6);
    loose.tube(cloth("#fff6e2"), [[1006, 462, 44], [1003, 462, -20], [1004, 462, -84]], 0.8, 5);
    for (const [size, ...spots] of [[0.44, [1332, 564], [1384, 564]], [0.44, [1332, 612], [1384, 612]], [0.52, [1092, 604], [1128, 632], [1196, 654], [1286, 660]], [0.52, [1336, 660], [1410, 656], [1476, 648]], [0.52, [1560, 650], [1606, 670]], [0.52, [1806, 664], [1850, 630], [1868, 580]]] as readonly (readonly [number, ...Flat[]])[]) fenced(toys, "balustrade", spots, { size, tint: "#f4ebdd" });
    for (const [x, y, wide, tall] of [[1186, 412, 17, 13], [1200, 500, 17, 13], [1440, 548, 20, 11]]) {
        fenced(toys, "hedge", [[x - wide, y - tall], [x + wide, y - tall], [x + wide, y + tall], [x - wide, y + tall], [x - wide, y - tall]], { size: 0.32, tint: "#4a9a48" });
        for (let rose = 0; rose < 9; rose++) toys.put(bloom(0), x + ((rose % 3) - 1) * wide * 0.6, y + (Math.floor(rose / 3) - 0.8) * tall * 0.52, { size: 0.62, tint: pick(["#e8433f", "#ff8ab4", "#fff0dc"], chance(x, 0, 1)), turn: rose });
    }
    put(toys, [[topiary(1), 1256, 540, 0.62, 0, "#4f9c4a"], [topiary(0), 1398, 542, 0.62, 0, "#57a650"], [topiary(0), 1478, 412, 0.56, 0, "#4f9c4a"], [topiary(2), 1166, 372, 0.6, 0.4, "#57a650"], [topiary(1), 1458, 338, 0.6, 0, "#4f9c4a"], [statue(0), 1476, 474, 0.52], [roseBush(0), 1580, 470, 0.5], [roseBush(1), 1590, 500, 0.46, 1], [roseBush(2), 1576, 526, 0.44, 2], [streetLamp(1, true), 1176, 466, 0.5, 0, "#3f5a8a"], [streetLamp(1, true), 1240, 626, 0.5, 0, "#3f5a8a"], [seat(0), 1218, 556, 0.44, 0.1], [roseBush(1), 1410, 312, 0.5], [reed(0), 1268, 386, 0.6], [reed(1), 1424, 374, 0.62], [reed(2), 1440, 388, 0.54]]);
    for (const [x, y, size] of [[1282, 470, 0.72], [1296, 484, 0.62], [1412, 404, 0.66], [1398, 416, 0.5], [1310, 408, 0.52]]) toys.put(lily(x % 2), x, y, { size, turn: x, tint: pick(["#5cb84a", "#7cc658"], chance(x, y, 1)), other: pick(["#ff9ab8", "#fff0dc", "#ffb3cf"], chance(x, y, 2)) });
    grow(toys, grounds, [[pine(1), 1182, 226, 0.92, 0, "#3f8a46"], [oak(1), 1222, 206, 0.84, 0, greens[0]], [tree(0), 1354, 168, 0.8, 0, greens[2]], [pine(0), 1392, 172, 1.02, 0, "#357a44"], [oak(3), 1500, 180, 0.72, 0, greens[1]], [pine(2), 1556, 262, 0.98, 0, "#3f8a46"], [tree(2), 1552, 316, 0.72, 0, greens[4]], [pine(3), 1614, 392, 0.94, 0, "#357a44"], [oak(0), 1586, 398, 0.7, 0, greens[2]], [pine(1), 1846, 392, 0.9, 0, "#4a9a48"], [tree(1), 1868, 470, 0.7, 0, greens[1]], [pine(0), 1064, 420, 0.7, 0, "#4a9a48"], [tree(3), 1078, 512, 0.6, 0, "#f6a8c4"]]);
};

const layBlossom = (toys: Diorama, { inland }: Grounds): void => {
    toys.put(cherry(), 1614, 898, { size: 0.94 });
    for (let petal = 0; petal < 190; petal++) {
        const out = Math.sqrt(petal / 190) * (0.8 + 0.4 * chance(petal, 1, 3));
        const [x, y] = [1604 + Math.cos(petal * 2.4) * out * 104, 904 + Math.sin(petal * 2.4) * out * 54];
        if (inland(x, y) > 9) toys.loose.within(placed(moved(x, y, toys.heightAt(x, y) + 1.6), spun(petal)), () => toys.loose.ball(clay(["#ffb3cb", "#ffd0df", "#ff9dbc"][petal % 3]), 0, 0, 0, 4, 2.6, 1.2));
    }
    put(toys, [[stoneLantern(0), 1454, 896, 0.5], [lampPost(true, 46), 1494, 934, 0.9], [seat(1), 1634, 934, 0.42, 0.2], [rock(1), 1660, 862, 0.5, 1, "#c9b8c0"], [rock(2), 1440, 848, 0.42, 2, "#c9b8c0"]]);
};

const strew = (toys: Diorama, board: Board, { inland, offRoad, offWater }: Grounds): void => {
    const kept = [[200, 398, 116], [240, 520, 128], [452, 338, 58], [236, 830, 78], [350, 790, 46], [1742, 580, 156], [1290, 354, 46], [1186, 412, 34], [1200, 500, 34], [1440, 548, 38], [1676, 655, 62], [1600, 624, 30], [898, 914, 30], [1614, 898, 30], [1558, 906, 44], [772, 722, 44], [1052, 474, 22], ...board.spaces.map(({ x, y }) => [x, y, 40])];
    const lamps: Flat[] = [];
    for (let row = 0; row < 60; row++)
        for (let column = 0; column < 100; column++) {
            const [x, y] = [column * 19 + 19 * chance(column, row, 7) + (row % 2) * 9, 140 + row * 14 + 14 * chance(column, row, 8)];
            if (inland(x, y) < 13 || offRoad(x, y) < 8 || offWater(x, y) < 12 || kept.some(([atX, atY, reach]) => Math.hypot(atX - x, (atY - y) * 1.2) < reach)) continue;
            if (isNight() && lamps.length < 12 && offRoad(x, y) < 24 && offRoad(x, y - 26) > 6 && lamps.every(([atX, atY]) => Math.hypot(atX - x, atY - y) > 170)) {
                lamps.push([x, y]);
                toys.put(lampPost(true, 42), x, y, { size: 0.9 });
                continue;
            }
            const [chanced, share, patch] = [chance(column, row, 9), chance(column, row, 3), lumps(x / 46, y / 46, 3.5)];
            const size = 0.3 + 0.34 * share;
            if (chanced > (patch > 0.12 ? 0.5 : 0.93)) toys.put(patch > 0.3 ? bloom((row + column) % 5) : flower(row % 4), x, y, { size: size + 0.32, tint: pick(regionOf(x, y).blooms, clamp(lumps(x / 70, y / 70, 6.5) + 0.5 + 0.3 * (share - 0.5), 0, 0.99)), turn: share * 6 });
            else if (chanced > 0.44) toys.put(tuft(), x, y, { size: size * 2, turn: chanced * 40, tint: pick(greens, share) });
            else if (chanced < 0.05) toys.put(bush(column % 4), x, y, { size: size + 0.14, turn: chanced * 60, tint: pick(greens, share) });
            else if (chanced < 0.075) toys.put(rock(row % 4), x, y, { size, turn: chanced * 90, tint: pick(["#c9bfb2", "#b3aab0", "#d8c8b0"], share) });
        }
};

export const castleIsle = (toys: Diorama, board: Board): void => {
    [toys.blades, toys.floor, toys.top] = [5, -390, 300];
    laySky(toys);
    const grounds = layGround(toys, board);
    layRoads(toys, board, grounds);
    layAir(toys, board);
    layFarm(toys, grounds);
    layHome(toys, grounds);
    layOrchard(toys, grounds);
    layCourt(toys, grounds);
    layBlossom(toys, grounds);
    strew(toys, board, grounds);
};

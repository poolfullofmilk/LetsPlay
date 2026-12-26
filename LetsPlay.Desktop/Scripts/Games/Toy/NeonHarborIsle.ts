import type { Board } from "../TreasureTrail/Map.ts";
import { cat } from "./Beasts.ts";
import type { Diorama } from "./Diorama.ts";
import { crowd, person } from "./Folk.ts";
import { blend, cell, colourOf, flat, froth, high, ladder, left, mesa, sampled, smooth, spreadOut, terrain, top, walk, wide } from "./Isle.ts";
import { lighthouse } from "./IsleModels.ts";
import { bush, model, pine, rock, tree } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { beacon, clockTower, container, cover, gantry, house, lookoutTower, metal, neon, pagoda, paint, pylon, shrine, sign, station, stone, tubed, vending, warm, wood } from "./NeonHarborModels.ts";
import type { Front, Icon, Tone } from "./NeonHarborModels.ts";
import { drumKit, speaker } from "./Indoors.ts";
import { buoy } from "./LagoonLand.ts";
import { bollard, dinghy } from "./Obstacles.ts";
import { Field } from "./Outlines.ts";
import { balloonBunch, bigTop, car, gateway, letterBox, marketStall, phoneBox, ringOf, seat, stoneLantern, streetCart, streetLamp, strung, tower, washingLine } from "./Outdoors.ts";
import { luck, whole } from "./Props.ts";
import type { Mood } from "./Stage.ts";
import { duck } from "./Sweets.ts";
import { bus, cab } from "./Wheels.ts";

export const neonMood: Partial<Mood> = { tint: [0.4, 0.48, 0.88], dome: [0.33, 0.36, 0.6], front: 2.2, exposure: 1.12, contrast: 1.12, richness: 1.16, pool: [960, 560, 1400, 0.24] };
const [deepAt, street, kerb] = [-27, 32, 5];

const town: Flat[] = [[88, 300], [150, 274], [222, 238], [330, 200], [425, 162], [530, 145], [628, 129], [690, 112], [692, 84], [784, 84], [790, 118], [842, 150], [936, 190], [1012, 226], [1120, 194], [1232, 160], [1338, 126], [1446, 122], [1596, 116], [1602, 76], [1716, 76], [1718, -90], [2010, -90], [2010, 606], [1802, 606], [1776, 700], [1750, 770], [1728, 850], [1712, 930], [1692, 970], [1560, 976], [1330, 984], [1010, 984], [966, 978], [890, 916], [826, 870], [738, 910], [640, 958], [576, 1004], [540, 1042], [-90, 1042], [-90, 694], [62, 690], [58, 600], [70, 520], [80, 420]];
const basin: Flat[] = [[192, 374], [262, 344], [346, 314], [350, 334], [322, 408], [296, 498], [306, 552], [360, 562], [447, 536], [546, 510], [640, 486], [704, 514], [792, 552], [834, 576], [820, 624], [798, 700], [770, 754], [700, 796], [602, 846], [516, 884], [464, 858], [378, 816], [306, 776], [258, 716], [204, 646], [164, 592], [162, 556], [174, 510], [182, 430]];
const mole: Flat[] = [[20, 236], [58, 214], [96, 236], [150, 300], [96, 330], [58, 296], [24, 282]];
const farBank: Flat[] = [[950, -90], [952, 18], [1200, 26], [1500, 32], [1556, 26], [1560, -90]];
const eastBank: Flat[] = [[2010, 650], [1868, 654], [1852, 720], [1838, 830], [1822, 950], [1790, 1010], [1740, 1044], [1700, 1200], [2010, 1200]];

type Region = "alley" | "arcade" | "office" | "towers" | "square" | "park" | "market" | "hill" | "quay" | "dock" | "east";
const blocks: readonly Region[] = ["alley", "arcade", "office", "towers", "square", "park", "market", "hill"];
const grounds: Record<Region, readonly [one: string, other: string]> = {
    alley: ["#7d69b4", "#6a58a0"],
    arcade: ["#a8659c", "#8d5490"],
    office: ["#6c8cc4", "#5d7ab4"],
    towers: ["#7a7ab8", "#6a6aa8"],
    square: ["#a79cd0", "#9288c0"],
    park: ["#4fa06c", "#3f8a66"],
    market: ["#c07462", "#a96058"],
    hill: ["#5a9c62", "#478656"],
    quay: ["#8d90b8", "#7d80aa"],
    dock: ["#8595b0", "#76869f"],
    east: ["#3f8a68", "#357a62"],
};
const isGreen = (region: Region) => region === "park" || region === "hill" || region === "east";

const shines: readonly (readonly [x: number, y: number, z: number, tone: string, reach: number, power: number])[] = [
    [500, 392, 90, neon.blue, 150, 0.9], [598, 398, 120, neon.violet, 170, 1.2], [822, 424, 120, neon.pink, 180, 1.3],
    [1128, 416, 130, neon.gold, 170, 1], [1190, 430, 60, neon.mint, 130, 0.9], [1450, 388, 150, neon.pink, 180, 1.1],
    [1580, 376, 130, neon.gold, 180, 1.1], [1074, 700, 90, neon.blue, 140, 0.9], [1262, 890, 80, neon.red, 140, 1],
    [1112, 892, 46, neon.mint, 120, 0.8], [1180, 906, 90, neon.gold, 170, 1.1], [1590, 626, 110, neon.violet, 210, 1.2],
    [1522, 842, 60, "#ff9a5a", 150, 1], [1594, 876, 70, "#ffc46a", 120, 0.8], [1310, 640, 60, "#ffc46a", 160, 0.9],
    [996, 716, 100, "#ffd9a0", 170, 0.9], [735, 146, 60, neon.pink, 140, 1], [1650, 146, 60, neon.pink, 140, 1],
    [60, 262, 130, "#ffdf9a", 210, 1.1], [66, 846, 70, "#ffc46a", 190, 1.1], [452, 616, 60, "#ffc46a", 150, 0.8],
    [700, 726, 40, "#ffb45a", 160, 1], [330, 930, 70, "#ffd9a0", 170, 0.8], [1000, 830, 60, "#ffb45a", 150, 0.8],
];

interface Town {
    regionAt: (x: number, y: number) => Region;
    isFree: (x: number, y: number, room: number) => boolean;
}

const inside = (ring: readonly Flat[], mark: (at: number) => void, columns: number, rows: number): void => {
    for (let row = 0; row < rows; row++) {
        const y = top + row * cell;
        const cuts: number[] = [];
        ring.forEach(([fromX, fromY], index) => {
            const [toX, toY] = ring[(index + 1) % ring.length];
            if (fromY <= y !== toY <= y) cuts.push(fromX + ((toX - fromX) * (y - fromY)) / (toY - fromY));
        });
        cuts.sort((one, other) => one - other);
        for (let pair = 0; pair + 1 < cuts.length; pair += 2) for (let column = Math.max(0, Math.ceil((cuts[pair] - left) / cell)); column < columns && left + column * cell <= cuts[pair + 1]; column++) mark(row * columns + column);
    }
};

const along = (field: Field, loop: readonly Flat[], step: number): { x: number; y: number; turn: number; out: Flat }[] => {
    const spots: { x: number; y: number; turn: number; out: Flat }[] = [];
    walk([...loop, loop[0]].map(([x, y]) => ({ x, y })), step, (x, y, turn) => {
        const [slopeX, slopeY] = [sampled(field, x + 5, y) - sampled(field, x - 5, y), sampled(field, x, y + 5) - sampled(field, x, y - 5)];
        const far = Math.hypot(slopeX, slopeY) || 1;
        spots.push({ x, y, turn, out: [slopeX / far, slopeY / far] });
    });
    return spots;
};
const edged = (mould: Mould, spots: ReturnType<typeof along>, skin: Skin, profile: readonly (readonly [out: number, up: number, outward: number, upward: number])[], toneOf?: (place: number, row: number) => Vec): void => {
    mould.wear(skin);
    mould.weave(spots.length, profile.length, (place, row) => {
        const { x, y, out } = spots[place];
        const [away, up, outward, upward] = profile[row];
        if (toneOf) mould.dye(toneOf(place, row));
        mould.corner(x + out[0] * away, y + out[1] * away, up, out[0] * outward, out[1] * outward, upward);
    }, true);
};

const sett = (variant: number): Mould =>
    model(`neon sett ${variant}`, (mould) => {
        const ridges = eased([[1, -1], [1, 2.4], [0, 3]], [0, 0.3, 0], 2);
        for (let place = 0; place < 4; place++) {
            const [deep, across] = [6.9 + 0.7 * lumps(place * 1.7, variant * 2.3, 0.5), 7.5 + 0.6 * lumps(place * 2.3, variant * 1.9, 3.5)];
            const shade = 232 + Math.round(46 * lumps(place * 3.1 + variant, 1.5, 7.5));
            mould.wear({ kind: "painted", colour: `rgb(${shade}, ${shade}, ${shade})`, tint: 1 });
            mould.weave(12, ridges.length, (side, ring) => {
                const turn = ((side + 0.5) / 12) * whole;
                const [reach, up, outward, upward] = ridges[ring];
                const [c, s] = [Math.cos(turn), Math.sin(turn)];
                mould.corner(lumps(place, variant, 5.5) * 1.6 + Math.sign(c) * Math.abs(c) ** 0.45 * deep * reach, (place - 1.5) * 15.8 + Math.sign(s) * Math.abs(s) ** 0.45 * across * reach, up, c * outward, s * outward, upward);
            }, true);
        }
    });
const paver = (long: number, deep: number): Mould => model(`neon paver ${long} ${deep}`, (mould) => mould.box({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, -2, long - 1.2, deep - 1.2, 4.4, 1.2));
const coping = (variant: number): Mould => model(`neon coping ${variant}`, (mould) => mould.box({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, -3, 15.2 + variant * 0.8, 11.4, 6.2, 1.6));
const tyreRing = (): Mould => model("neon tyre", (mould) => mould.within(spun(Math.PI / 2, 0), () => mould.tube({ kind: "clay", colour: "#3a3650" }, ringOf(5.4, 0, 16), 2.4, 8)));

const pickOf = <Each>(all: readonly Each[], share: number): Each => all[Math.min(all.length - 1, Math.max(0, Math.floor(share * all.length)))];
const chance = (x: number, y: number, which: number): number => lumps(x * 0.913 + 0.31, y * 0.877 + 0.17, which + 0.5) + 0.5;

const layTown = (toys: Diorama, board: Board): Town => {
    const { loose } = toys;
    const road = new Field(left, top, wide, high, cell);
    const coast = Field.of([town, basin.toReversed(), mole, farBank, eastBank], left, top, wide, high, cell);
    for (const { points, bridge } of board.trails) {
        if (bridge) continue;
        const sparse = points.filter((_, place) => place % 3 === 0 || place === points.length - 1);
        sparse.slice(1).forEach((to, index) => {
            road.near(flat(sparse[index]), flat(to), 110, street);
            coast.near(flat(sparse[index]), flat(to), 64, 46);
        });
    }
    for (const space of board.islets) {
        const spot = flat(board.spaces[space]);
        road.near(spot, spot, 110, street + 4);
        coast.near(spot, spot, 74, 54);
    }
    spreadOut(coast);
    coast.soften(1, 400);
    road.soften(1, 400);
    const { columns, rows, far } = coast;
    const count = columns * rows;
    const regions = new Int8Array(count).fill(-1);
    board.fills.forEach((ring, index) => inside(ring.map(flat), (at) => { if (index < blocks.length) regions[at] = index; }, columns, rows));
    const regionAt = (x: number, y: number): Region => {
        const known = regions[Math.min(rows - 1, Math.max(0, Math.round((y - top) / cell))) * columns + Math.min(columns - 1, Math.max(0, Math.round((x - left) / cell)))];
        if (known >= 0) return blocks[known];
        return x > 1716 && y < 660 && y > 60 ? "east" : x > 1810 ? "east" : x < 640 && y > 600 ? "dock" : "quay";
    };
    const tones = Object.fromEntries(Object.entries(grounds).map(([region, pair]) => [region, pair.map(colourOf)])) as unknown as Record<Region, readonly [Vec, Vec]>;
    const [tar, wet, soil] = ["#34305a", "#2b2850", "#6d5f98"].map(colourOf);
    const [ground, turf, sea] = [new Float32Array(count), new Float32Array(count).fill(-9), new Float32Array(count).fill(deepAt)];
    for (let at = 0; at < count; at++) {
        const [x, y] = [left + (at % columns) * cell, top + Math.floor(at / columns) * cell];
        const off = road.far[at];
        ground[at] = far[at] > -4 ? deepAt - 18 : off < 0 ? -2.4 : 0.6;
        if (far[at] > -12 || !isGreen(regionAt(x, y))) continue;
        const edge = Math.min(off - 7, -far[at] - 14);
        if (edge > -6) turf[at] = edge <= 0 ? -9 : -6 + 8.4 * Math.sqrt(1 - (1 - Math.min(1, edge / 12)) ** 2) + 9 * smooth(16, 80, edge) * (0.5 + lumps(x / 70, y / 70, 2.5));
    }
    terrain(toys, "stone", coast, ground, (at, x, y) => {
        const off = road.far[at];
        const [one, other] = tones[regionAt(x, y)];
        const plain = blend(one, other, smooth(-0.2, 0.3, lumps(x / 46, y / 46, 4.5)));
        return off < 1 ? blend(tar, wet, lumps(x / 20, y / 20, 1.5) + 0.5) : isGreen(regionAt(x, y)) ? soil : blend(plain, soil, 0.42);
    }, (at) => far[at] < -1);
    terrain(toys, "grass", coast, turf, (_, x, y) => { const [one, other] = tones[regionAt(x, y)]; return blend(one, other, smooth(-0.3, 0.3, lumps(x / 60, y / 60, 6.5))); }, (at) => turf[at] > -8.5);
    const depths = ([[0, "#46a0c0"], [16, "#2c749f"], [48, "#21598a"], [110, "#1c4a7c"], [240, "#193f6e"]] as const).map(([away, colour]) => [away, colourOf(colour)] as const);
    const shores = coast.contours(0, 0.5).filter(({ length }) => length > 8);
    const posts = shores.flatMap((loop) => along(coast, loop, 58).flatMap(({ x, y, out }, place) => (out[1] < 0.5 || y < 20 ? [] : [{ x: x + out[0] * 17, y: y + out[1] * 17, tone: Object.values(neon)[place % 5] }])));
    for (const { x, y, tone } of posts) {
        loose.post(metal("#3b3a66"), x, y, deepAt - 4, 2.6, 42, 1);
        loose.tube(tubed(tone, 0.5), [[x, y + 2.8, deepAt + 6], [x, y + 2.8, deepAt + 34]], 2.4, 7);
    }
    const shine = posts.map(({ x, y, tone }) => [x, y + 16, colourOf(tone)] as const);
    terrain(toys, "sea", coast, sea, (at, x, y) => shine.reduce((own, [atX, atY, tone]) => blend(own, tone, 0.75 * Math.exp(-(((x - atX) / 36) ** 2) - ((y - atY) / 46) ** 2)), ladder(depths, Math.max(0, far[at] * (1 + lumps(x / 60, y / 60, 1.5) * 0.7)))), (at) => far[at] > -14, 3);
    toys.rises.push((x, y) => {
        const at = Math.min(rows - 1, Math.max(0, Math.round((y - top) / cell))) * columns + Math.min(columns - 1, Math.max(0, Math.round((x - left) / cell)));
        return Math.max(0, ground[at], turf[at]);
    });
    const [pale, mid, deep, weed] = ["#b9b2d6", "#8580ae", "#5b5a8c", "#3f6f78"].map(colourOf);
    for (const loop of shores) {
        const spots = along(coast, loop, 8);
        edged(loose, spots, stone("#ffffff"), [[-9, 1, -0.2, 1], [1.4, 1, 0.5, 1], [2, -1, 1, 0.3], [2, -9, 1, 0], [2.4, -10, 1, 0], [2.4, -19, 1, 0], [3, -20, 1, 0], [3.4, -32, 1, 0]], (place, row) => {
            const shade = 0.86 + 0.24 * luck(row >> 1, (place + (row >> 1)) >> 1);
            const [red, green, blue] = row < 2 ? pale : row < 5 ? mid : row < 6 ? deep : weed;
            return [red * shade, green * shade, blue * shade];
        });
        froth(loose, spots.map(({ x, y, out }): Flat => [x + out[0] * 4.4, y + out[1] * 4.4]), deepAt, 1, (_, x, y) => 1 + 3.4 * Math.max(0, lumps(x / 30, y / 30, 3.5) + 0.2), true, "#9fc9e6");
        along(coast, loop, 16.4).forEach(({ x, y, out }, place) => {
            const turn = Math.atan2(out[1], out[0]) + Math.PI / 2;
            toys.put(coping(place % 3), x - out[0] * 3.4, y - out[1] * 3.4, { z: 0.4, turn, tint: pickOf(["#cfc8e8", "#bdb6da", "#dad2ea", "#c6bcd8"], luck(3, place)) });
            if (place % 6 === 3 && out[1] > 0.7) toys.copy(tyreRing(), placed(moved(x + out[0] * 5, y + out[1] * 5, -13), spun(turn + Math.PI)));
            if (place % 9 === 5 && sampled(road, x - out[0] * 9, y - out[1] * 9) > 9) toys.put(bollard(), x - out[0] * 10, y - out[1] * 10, { size: 0.62, z: 2, tint: "#e0b04a" });
        });
    }
    const rim = stone("#d8d0ec");
    const kerbs = road.contours(0, 0.4).filter(({ length }) => length > 8);
    for (const loop of kerbs) edged(loose, along(road, loop, 9), rim, [[-1.8, -2.6, -1, 0.2], [-1.4, 2, -0.6, 1], [0.8, 2.6, 0, 1], [3, 2, 0.6, 1], [3.4, -1, 1, 0.2]], (place) => { const shade = 0.8 + 0.2 * luck(8, place >> 1); return [0.78 * shade, 0.74 * shade, 0.92 * shade]; });
    for (const { x, y, out } of kerbs.flatMap((loop) => along(road, loop, 38))) loose.ball(tubed("#ffd79a", 0.5), x + out[0] * 0.8, y + out[1] * 0.8, 3, 2.1);
    const nearest = (x: number, y: number) => board.spaces.reduce((least, spot) => Math.min(least, Math.hypot(spot.x - x, spot.y - y)), 1e4);
    const lights = [...shines.map(([x, y, , tone, reach, power]) => ({ x, y, tone, reach, power })), ...homes.flatMap(([x, foot, , , front]) => (front[6] ? [{ x: x + 12, y: foot + 6, reach: 170, power: 1, tone: neon[front[6]] }, { x: x - 14, y: foot + 6, reach: 120, power: 0.7, tone: "#ffd08a" }] : [])), ...lamps.map(([x, y]) => ({ x, y, reach: 90, power: 0.8, tone: "#ffd08a" }))].map(({ tone, ...rest }) => ({ ...rest, colour: colourOf(tone) }));
    const mirrored = (x: number, y: number, from: Vec): Vec => {
        let [red, green, blue] = from;
        for (const { x: atX, y: atY, reach, power, colour } of lights) {
            const [offX, offY] = [Math.abs(x - atX), y - atY];
            if (offX > 70 || offY < -20 || offY > reach) continue;
            const share = power * 0.7 * smooth(20 + offY * 0.2, 3, offX) * (1 - Math.max(0, offY) / reach);
            [red, green, blue] = [red + colour[0] * share, green + colour[1] * share, blue + colour[2] * share];
        }
        return [Math.min(1, red), Math.min(1, green), Math.min(1, blue)];
    };
    const hex = (colour: Vec) => `rgb(${colour.map((part) => Math.round(part * 255)).join()})`;
    const setts = ["#625c9e", "#6c66aa", "#5a5494", "#746db4"].map(colourOf);
    for (const { points, bridge } of board.trails)
        if (!bridge) walk(points, 14.4, (x, y, turn, place) => {
            if (nearest(x, y) < 23) return;
            toys.put(sett(place % 4), x, y, { z: -3, turn: turn + (place % 2 ? Math.PI : 0), tint: hex(mirrored(x, y, pickOf(setts, chance(x, y, 3)))) });
        });
    const footprints = [...homes.map(([x, foot, , , [wide]]) => [x, foot - 18, wide / 2 + 4, 24] as const), [996, 684, 34, 30] as const, [1310, 588, 56, 50] as const];
    const isFree = (x: number, y: number, room: number) => sampled(road, x, y) > kerb + room && sampled(coast, x, y) < -10 - room;
    const pave = (region: Region, long: number, deep: number, tints: readonly string[]): void => {
        const ring = board.fills[blocks.indexOf(region)] ?? [{ x: -30, y: 690 }, { x: 640, y: 1040 }];
        const [xs, ys] = [ring.map(({ x }) => x), ring.map(({ y }) => y)];
        const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        for (let row = 0; box[1] + row * deep < box[3]; row++)
            for (let column = 0; box[0] + column * long < box[2]; column++) {
                const [x, y] = [box[0] + (column + (row % 2) / 2) * long, box[1] + row * deep];
                if (regionAt(x, y) !== region || !isFree(x, y, Math.min(long, deep) * 0.3) || footprints.some(([atX, atY, halfX, halfY]) => Math.abs(atX - x) < halfX - 6 && Math.abs(atY - y) < halfY - 10)) continue;
                const share = chance(x, y, 2);
                toys.put(paver(long, deep), x, y, { z: 0.3 + share * 0.5, tint: hex(mirrored(x, y, colourOf(pickOf(tints, share)))) });
            }
    };
    pave("alley", 25, 17, ["#8f7cc4", "#7d6ab2", "#9a88cc", "#7462a8"]);
    pave("arcade", 21, 19, ["#c080b8", "#a86aa8", "#b276b4", "#9a60a0"]);
    pave("office", 36, 25, ["#86a4d8", "#7894ca", "#92b0e0"]);
    pave("towers", 29, 21, ["#908fcc", "#8080bc", "#9c9ad6"]);
    pave("dock", 58, 40, ["#a3a9cc", "#959cc0", "#aeb3d4", "#8b92b6"]);
    pave("market", 23, 11.4, ["#d68a72", "#c47862", "#e09a80", "#b56c5c"]);
    for (let ring = 0; ring < 7; ring++)
        for (let place = 0; place < 9 + ring * 7; place++) {
            const [turn, reach] = [((place + ring * 0.37) / (9 + ring * 7)) * whole, 18 + ring * 14];
            const [x, y] = [1000 + Math.cos(turn) * reach, 634 + Math.sin(turn) * reach];
            if (regionAt(x, y) === "square" && isFree(x, y, 3)) toys.copy(paver(12, 13), placed(moved(x, y, 0.5), spun(turn)), pickOf(ring % 3 === 2 ? ["#7a6cc0", "#6f62b4"] : ["#c9bfe6", "#b9aedc", "#d6cdee"], chance(x, y, 4)));
        }
    return { regionAt, isFree };
};

const lamps = [[470, 432, 1], [1484, 474, 1], [1696, 474, 1], [1220, 862, 1], [1606, 742, 0], [934, 730, 1], [1144, 590, 0], [560, 158, 0], [330, 214, 0], [1880, 330, 1]] as const;
export const homes: readonly (readonly [x: number, foot: number, wall: string, edge: string, front: Front])[] = [
    [622, 300, "#8f7ad0", "#d9cdf2", [46, 86, 32, 1, "flat", 4]],
    [474, 316, "#5fa0a8", "#e2f0ea", [48, 66, 34, 0, "garden", 6, "mint"]],
    [550, 336, "#d08a9a", "#f4dfd6", [48, 84, 34, 2, "flat", 3]],
    [505, 376, "#5a86c8", "#dfe6f6", [60, 154, 38, 0, "tank", 9, "blue"]],
    [590, 378, "#7a62c0", "#cfc2f2", [58, 168, 38, 3, "mast", 7, "violet"]],
    [750, 330, "#c87a86", "#f0dcd6", [36, 92, 32, 0, "tank", 12]],
    [774, 376, "#6f8fd0", "#e6e2f4", [46, 122, 38, 2, "garden", 8]],
    [828, 404, "#b85a96", "#f2cfe2", [64, 194, 38, 1, "flat", 5, "pink"]],
    [884, 348, "#e0b88a", "#5a5a9c", [44, 60, 34, 0, "slope", 2]],
    [926, 364, "#7fb09a", "#e8efe2", [38, 58, 30, 2, "flat", 14]],
    [1082, 358, "#8fa8d8", "#eef0fa", [46, 52, 30, 1, "dome", 11]],
    [1222, 332, "#7f7fc8", "#dcd8f4", [42, 74, 32, 3, "flat", 13]],
    [1058, 424, "#e0a878", "#f6e8d6", [50, 88, 34, 0, "garden", 10, "mint"]],
    [1128, 402, "#4f7fc0", "#d8e4f4", [64, 144, 38, 3, "flat", 15, "gold"]],
    [1186, 420, "#5aa892", "#e2f2e8", [50, 100, 34, 0, "tank", 17, "mint"]],
    [1072, 690, "#6a86d0", "#e2e4f6", [54, 150, 38, 2, "tank", 19, "blue"]],
    [918, 712, "#e09a9c", "#f8e6dc", [42, 58, 32, 0, "garden", 16, "pink"]],
    [1092, 880, "#e8c494", "#3f8a7c", [56, 48, 34, 0, "slope", 18, "mint"]],
    [1268, 874, "#f0cfa0", "#b04458", [68, 90, 38, 0, "slope", 21, "red"]],
    [1884, 250, "#7a72b8", "#d8d2ee", [64, 122, 38, 2, "tank", 22]],
    [1880, 470, "#b08aa8", "#58589c", [60, 90, 38, 0, "slope", 23]],
    [1890, 592, "#6f8fc0", "#dfe6f4", [62, 128, 38, 1, "mast", 24]],
    [1894, 822, "#c08a92", "#f0e0da", [60, 86, 38, 0, "garden", 25]],
    [1876, 1000, "#8a92c8", "#6a4a88", [66, 96, 38, 2, "slope", 26]],
];
const boards: readonly (readonly [icon: Icon, x: number, y: number, tone: Tone, size: number, foot: number])[] = [["fish", 500, 296, "blue", 1, 396], ["ghost", 598, 262, "violet", 1.1, 384], ["note", 822, 312, "pink", 1, 424], ["star", 1128, 300, "gold", 1.1, 420], ["cup", 1196, 372, "mint", 0.9, 438], ["heart", 1450, 250, "pink", 1, 380], ["cat", 1580, 262, "gold", 1.1, 358], ["note", 1074, 600, "blue", 0.9, 706], ["bowl", 1262, 806, "red", 1.1, 892], ["cup", 1120, 838, "mint", 0.9, 886]];

const skyline = (toys: Diorama): void => {
    ([[1455, 374, 0, 1.04, "#c4688c", "#f2d2de"], [1515, 358, 3, 0.9, "#a89ae0", "#efe6fa"], [1572, 352, 1, 0.98, "#5f9ad8", "#dfe6f8"], [1638, 348, 2, 0.94, "#b8a6e6", "#f0e6f6"], [1700, 342, 5, 0.84, "#6fc0d0", "#e6eef8"]] as const).forEach(([x, y, variant, size, tint, other]) => toys.put(tower(variant), x, y - 20 * size, { size, tint, other }));
    toys.put(lookoutTower(), 1393, 366);
    toys.put(house([40, 62, 30, 0, "garden", 31]), 1744, 318, { tint: "#d99a8a", other: "#f6e4da" });
};

const signsUp = (toys: Diorama): void => {
    for (const [icon, x, y, tone, size, foot] of boards) toys.copy(sign(icon), placed(moved(x, foot, (foot - y) / 0.75), sized(size, size * 0.8, size * 0.8), spun(-Math.atan(0.75), 0)), neon[tone]);
};

const lampAt = (toys: Diorama, x: number, y: number, variant: number): void => toys.put(streetLamp(variant), x, y, { size: 0.62, tint: "#5a5488", turn: x % 2 ? 0 : Math.PI });

const railway = (toys: Diorama): void => {
    const { loose } = toys;
    for (let x = 740; x < 1960; x += 148) if (x !== 1628) toys.put(pylon(), x, 132, { z: 0 });
    loose.box(stone("#a5a2cc"), 1320, 134, 25, 1240, 12, 7, 2);
    loose.box(metal("#d8d4ee"), 1320, 134, 31.4, 1240, 5, 2, 0.8);
    loose.tube(tubed(neon.pink, 0.24), [[700, 140.6, 28], [1940, 140.6, 28]], 1, 6);
    for (const x of [735, 1650]) toys.put(station(), x, 134, { z: 0 });
};

const crossings: readonly (readonly [x: number, y: number, turn: number])[] = [[592, 443, -0.25], [1171, 487, -0.2], [1260, 700, -0.18], [1366, 800, 1.3], [924, 496, 2.18], [774, 484, 0.4], [1071, 741, -0.24], [472, 209, -0.16]];
const zebra = (toys: Diorama): void => {
    for (const [x, y, turn] of crossings) toys.loose.within(placed(moved(x, y, -0.4), spun(turn)), () => { for (const stripe of [-1, 0, 1]) for (const side of [-1, 1]) toys.loose.box(paint("#e2dcf4"), stripe * 9.6, side * 14.6, 0, 5.8, 26, 1.2, 0.5); });
};

const bridges = (toys: Diorama, board: Board): void => {
    const { loose } = toys;
    for (const { points, bridge } of board.trails) {
        if (!bridge) continue;
        const spots: { x: number; y: number; turn: number }[] = [];
        walk(points, 6, (x, y, turn) => spots.push({ x, y, turn }));
        const used = spots.slice(5, -5);
        const beside = ({ x, y, turn }: (typeof spots)[number], out: number, z: number): Vec => [x - Math.sin(turn) * out, y + Math.cos(turn) * out, z];
        used.forEach((spot, place) => { if (place % 2 === 0) toys.copy(paver(12.4, 50), placed(moved(spot.x, spot.y, -3.4), spun(spot.turn)), pickOf(["#8f8dc4", "#8280b8", "#9d9bd0"], luck(71, place))); });
        for (const out of [-27, 27]) {
            loose.tube(metal("#6f6d98"), used.map((spot) => beside(spot, out, -5)), 3.4, 7);
            loose.tube(tubed(neon.pink, 0.3), used.map((spot) => beside(spot, out, 9)), 1.5, 7);
            used.forEach((spot, place) => { if (place % 5 === 0) { const [x, y] = beside(spot, out, 0); loose.box(metal("#b6b4dc"), x, y, -5, 4, 4, 15, 1.2); if (place % 10 === 0) loose.ball(tubed("#ffe6b0", 0.5), x, y, 13, 3); } });
        }
        for (const share of [0.3, 0.7]) { const { x, y } = used[Math.floor(used.length * share)]; loose.post(stone("#77759c"), x, y, deepAt - 6, 13, 26, 2); }
    }
};

export const berths: readonly Flat[] = [[58, 872], [20, 876], [94, 878], [40, 900], [78, 904], [20, 928], [60, 930], [40, 956], [78, 960], [20, 984]];
export const harborSpace = (variant: number, x: number, y: number): Mould => cover((x > 1190 && y > 420 && y < 890) || (x > 1430 && y > 640) ? "garden" : x < 520 && y > 660 ? "dock" : "street", variant);
export const harborStep = (variant: number): Mould => cover("steel", variant);

const docks = (toys: Diorama): void => {
    const { loose } = toys;
    for (const [x, y, turn, ...tones] of [[226, 916, 0, "#d8604e", "#4f9ad0", "#e8b04a"], [282, 918, 0.03, "#5aae8c", "#d8604e"], [214, 950, -0.02, "#e8b04a", "#9a78c8"], [270, 952, 0.05, "#4f9ad0"], [226, 988, 0, "#e07a9a", "#4f9ad0", "#5aae8c"], [340, 990, -0.05, "#e8b04a", "#d8604e"], [394, 1012, 0.04, "#9a78c8"], [446, 1012, -0.03, "#4f9ad0", "#e8b04a", "#e07a9a"], [496, 1004, 0.05, "#e07a9a", "#5aae8c"]] as const) tones.forEach((tint, place) => toys.put(container(), x + (place % 2) * 3, y, { z: 1 + place * 16.6, turn, tint }));
    toys.put(gantry(), 76, 812, { size: 0.84, z: 1 });
    for (const y of [788, 834]) loose.box(metal("#b6b4dc"), 10, y, 0, 220, 3, 2.4, 0.8);
    toys.put(car(3, true), 346, 940, { size: 0.42, turn: 0.5 });
    berths.forEach(([x, y], seat) => toys.put(cover("dock", seat % 5), x, y + 11, { size: 0.46, z: 1 }));
    lampAt(toys, 40, 700, 3);
};
const afloat = (toys: Diorama): void => {
    const { loose } = toys;
    const steel = metal("#b6b4dc");
    toys.upright(452, 606, deepAt, () => {
        loose.box(paint("#6a5f9c"), 0, 0, -4, 68, 34, 16, 3);
        loose.box(paint("#a5a0cc"), 0, 0, 11, 63, 29, 3, 1);
        loose.box(paint("#e8b04a"), 24, -4, 13, 15, 15, 20, 2);
        loose.box(warm, 24, 4, 21, 10, 1.4, 8, 0.6);
        loose.tube(steel, [[24, -4, 32], [24, -4, 172]], 2.8, 8);
        loose.tube(paint("#e8b04a"), [[38, -4, 162], [-50, -4, 170]], 2.8, 8);
        for (const x of [-44, 34]) loose.tube(steel, [[24, -4, 190], [x, -4, 167]], 0.8, 5);
        loose.tube(steel, [[24, -4, 172], [24, -4, 191]], 1.4, 6);
        loose.ball(beacon, 24, -4, 192, 2.4);
    });
    toys.copy(container(), placed(moved(434, 601, deepAt + 11), sized(0.56, 0.5, 0.5)), "#4f9ad0");
    for (const [shape, x, y, size, turn] of [[dinghy(0), 516, 836, 0.5, -0.5], [dinghy(1), 790, 640, 0.44, 1.8], [buoy(0), 304, 640, 0.42, 0], [buoy(1), 684, 806, 0.42, 0], [buoy(1), 246, 392, 0.4, 0]] as const) toys.put(shape, x, y, { size, turn, z: deepAt });
    toys.put(duck(), 706, 610, { size: 1.5, z: deepAt - 2, turn: -0.3 });
    for (const [x, y, wide, deep, square] of [[704, 611, 28, 19, 1], [452, 606, 35, 16.6, 0.36]]) froth(loose, ringOf(1, 0, 48).slice(1).map(([dx, dy]): Flat => [x + wide * Math.sign(dx) * Math.abs(dx) ** square, y + deep * Math.sign(dy) * Math.abs(dy) ** square]), deepAt, 1, (_, atX, atY) => 6 * Math.max(0.01, lumps(atX / 11, atY / 11, 2.5) + 0.06), true, "#8fbce0");
    for (const [x, y, size] of [[368, 636, 0.5], [388, 646, 0.34], [776, 1016, 0.6], [752, 1024, 0.4], [22, 330, 0.6]] as const) toys.put(rock(Math.round(x) % 4), x, y, { size, z: deepAt - 3, tint: "#8a86b0" });
};

const fun = (toys: Diorama, { isFree }: Town): void => {
    const { loose } = toys;
    toys.put(bigTop(0), 1310, 582, { size: 0.5, tint: "#e0487c", other: "#ffbe45" });
    toys.put(balloonBunch(2), 1378, 640, { size: 0.5 });
    toys.put(streetCart(0), 1256, 636, { size: 0.5 });
    for (const [x, y] of [[1556, 618], [1624, 618]]) loose.tube(metal("#9a98cc"), [[1590, 590, 66], [x, y - 2, 0]], 3, 9);
    for (const [x, y] of [[1566, 588], [1614, 588]]) loose.tube(metal("#7f7db4"), [[1590, 584, 62], [x, y, 0]], 2.6, 8);
    loose.box(paint("#d8448c"), 1590, 612, 0, 52, 14, 8, 2);
    toys.swell(1418, 566, 47, 25, ([[1.28, 6, "#b9b2d6"], [1.12, 9, "#d8d0ec"], [1.02, 6, "#8f8cba"], [0.96, 4, "#4fb0d0"], [0.5, 4, "#2f86b8"], [0, 4, "#2f86b8"]] as const).map(([share, up, colour], place) => [share, up, { kind: place > 2 ? "sea" : "stone", colour }] as const), 0.05);
    for (const [x, y, size] of [[1452, 616, 0.9], [1370, 548, 0.84], [1500, 624, 0.78], [1686, 574, 0.94], [1268, 520, 0.86], [1342, 516, 0.7], [1236, 580, 0.74], [1668, 474, 0.86], [1556, 470, 0.7], [1430, 800, 0.8], [1640, 760, 0.8], [1574, 730, 0.72], [1444, 730, 0.74]] as const) if (isFree(x, y, 2)) toys.grow(tree(Math.round(x) % 4), x, y, { size, turn: x, tint: pickOf(["#f7a3c6", "#ff8fb8", "#f9bcd6", "#e87aac"], chance(x, y, 1)) });
    strung(toys, [1254, 610, 62], [1366, 610, 62], "bulbs", { sag: 12, size: 0.7, tones: Object.values(neon) });
};

const market = (toys: Diorama): void => {
    for (const [x, y, variant, size] of [[968, 838, 0, 0.5], [1034, 868, 1, 0.5], [1030, 812, 2, 0.48], [1146, 800, 3, 0.46], [1214, 780, 0, 0.44], [1300, 766, 2, 0.42]] as const) toys.put(marketStall(variant), x, y, { size, tint: ["#e0484e", "#3f8fd8", "#f0a83c", "#3fae7a"][(variant + x) % 4] });
    toys.put(streetCart(1), 966, 872, { size: 0.44, turn: 0.2 });
    const lanterns = { sag: 16, size: 0.44, tones: [neon.red, neon.gold, "#ff8a5a"] };
    strung(toys, [1078, 812, 46], [1196, 816, 46], "lanterns", lanterns);
    strung(toys, [1196, 816, 46], [1300, 844, 46], "lanterns", { ...lanterns, seed: 4 });
    strung(toys, [1496, 846, 40], [1590, 850, 40], "lanterns", { ...lanterns, seed: 6 });
    strung(toys, [516, 394, 52], [622, 386, 52], "lanterns", { ...lanterns, seed: 8, tones: [neon.pink, neon.blue, neon.violet] });
};

const temple = (toys: Diorama): void => {
    mesa(toys, 1512, 762, 78, 40, 24, "#8a86b0", "#5aa468", 5);
    toys.put(shrine(), 1512, 752, { z: 24, size: 0.78 });
    for (let step = 0; step < 6; step++) toys.loose.box(stone("#c6bedc"), 1512, 789 + step * 4.4, 0, 30, 6, 24 - step * 4, 1);
    toys.put(gateway(0), 1512, 832, { size: 0.78, tint: "#e0463c", z: 1 });
    toys.put(pagoda(), 1594, 850, { size: 0.86 });
    for (const [x, y, variant] of [[1466, 838, 0], [1556, 838, 0], [1420, 846, 1], [1470, 712, 2]] as const) toys.put(stoneLantern(variant), x, y, { size: 0.44, tint: "#b8b3cc" });
};

const folks = (toys: Diorama): void => {
    const spread = (x: number, y: number, count: number, reach: number, seed: number) => Array.from({ length: count }, (_, place): readonly [number, number] => [x + (luck(seed, place) - 0.5) * 2 * reach, y + (luck(seed + 1, place) - 0.5) * reach]);
    crowd(toys, [[540, 398], [566, 404], [628, 394], [482, 402], [990, 856], [1006, 838], [1062, 836], [1150, 824], [1238, 800], [960, 690], [1030, 676], [968, 652], [1040, 704], [1310, 658], [1284, 650], [1500, 860], [1540, 856], [1400, 616], [1088, 440], [1150, 432], [1420, 396], [1606, 366], [1548, 372], ...spread(790, 452, 5, 34, 3), ...spread(860, 446, 3, 14, 7)], { size: 0.72, seed: 5, shirts: ["#e0708a", "#6fa8d8", "#f0c060", "#8fc89a", "#b08ad8", "#f0e2d0"] });
    toys.put(person({ legs: "sit", arms: "reach", shirt: "#e8b04a", head: "straw", hat: "#d9b36a" }), 300, 1026, { size: 0.8, z: 0 });
    toys.loose.tube(wood("#d9a566"), [[306, 1032, 14], [324, 1056, 34]], 0.9, 5);
    toys.put(cat(0), 318, 1022, { size: 0.7 });
    toys.put(vending(0), 664, 296, { size: 0.62, tint: "#d8506a" });
    toys.put(cat(3, "sleep"), 664, 294, { size: 0.62, z: 23 });
    for (const [x, y, tint, variant] of [[446, 404, "#4f9ad0", 1], [460, 406, "#d8506a", 2], [1244, 430, "#3fae8c", 0], [1356, 404, "#4f9ad0", 2], [958, 612, "#9a78d8", 1], [390, 930, "#3fae8c", 0]] as const) toys.put(vending(variant), x, y, { size: 0.62, tint });
    for (const [x, y, turn, variant] of [[1420, 606, 0, 2], [960, 640, 0.3, 1], [1650, 604, 0, 2]] as const) toys.put(seat(variant), x, y, { size: 0.5, turn });
    toys.put(person({ legs: "sit", shirt: "#e0708a", head: "long" }), 1414, 604, { size: 0.66, z: 8 });
    toys.put(person({ legs: "sit", shirt: "#6fa8d8", head: "short", arms: "reach" }), 1427, 604, { size: 0.66, z: 8 });
    washingLine(toys, [574, 366, 62], [560, 344, 62], { size: 0.5 });
    toys.loose.box(wood("#8a5a8c"), 822, 430, 0, 98, 30, 13, 2.4);
    for (const up of [3, 11]) toys.loose.tube(tubed(up > 9 ? neon.pink : neon.blue), [[774, 446, up], [870, 446, up]], 1.2, 6);
    for (const [shape, x, y, size, turn, z, tint, other] of [[speaker(1), 780, 424, 0.36, 0, 13, "#4a4652"], [speaker(1), 866, 422, 0.36, 0, 13, "#4a4652"], [drumKit(), 824, 418, 0.34, 0, 13, "#c9473e", "#e0ad4e"], [cab(1), 1172, 452, 0.42, 0, 0, "#f0b43c"], [bus(0, true), 1040, 462, 0.42, 0, 0, "#d8443c", "#f1e2bd"], [phoneBox(), 1010, 424, 0.5, 0, 0, "#c93a32"], [letterBox(0), 1106, 424, 0.56, 0, 0, "#cf3f36"], [letterBox(1), 908, 726, 0.56, 0, 0, "#3a6ea0"]] as const) toys.put(shape, x, y, { size, turn, z, tint, other });
};

export const neonHarborIsle = (toys: Diorama, board: Board): void => {
    toys.blades = 4;
    toys.top = 214;
    const plan = layTown(toys, board);
    bridges(toys, board);
    railway(toys);
    zebra(toys);
    for (const [x, foot, tint, other, front] of homes) toys.put(house(front), x, foot - front[2] * 0.4, { tint, other });
    skyline(toys);
    signsUp(toys);
    toys.put(clockTower(), 996, 680, {});
    toys.put(lighthouse(), 60, 240, { size: 1.3, z: 0 });
    docks(toys);
    afloat(toys);
    fun(toys, plan);
    market(toys);
    temple(toys);
    folks(toys);
    for (const [x, y, variant] of lamps) lampAt(toys, x, y, variant);
    for (let row = 0; row < 34; row++)
        for (let column = 0; column < 60; column++) {
            const [x, y] = [column * 32 + 26 * chance(column, row, 7), 60 + row * 31 + 24 * chance(column, row, 8)];
            const region = plan.regionAt(x, y);
            if (!isGreen(region) || !plan.isFree(x, y, 14) || homes.some(([atX, foot]) => Math.abs(atX - x) < 58 && y > foot - 116 && y < foot + 18)) continue;
            const share = chance(x, y, 9);
            if (region === "east" && share > 0.4) toys.grow(chance(x, y, 6) > 0.3 ? pine((row + column) % 4) : tree((row * 3 + column) % 4), x, y, { size: 0.55 + 0.6 * chance(x, y, 3), turn: x, tint: pickOf(["#3f8a6a", "#5ba86c", "#2f6f66", "#4a8f8a", "#6fae6a"], chance(x, y, 4)) });
            else if (Math.hypot(x - 1478, y - 552) > 84 && share > 0.5) toys.put(bush(column % 4), x, y, { size: 0.36 + 0.3 * chance(x, y, 3), turn: y, tint: pickOf(["#5aa870", "#6fb87a", "#e88aae", "#4a9468"], chance(x, y, 5)) });
        }
    for (const [x, y, z, tone, reach, power] of shines) toys.light([x, y, z * 0.7], reach * 1.1, tone, power * 2.6);
};

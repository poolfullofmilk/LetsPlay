import type { Point, Random, Wall } from "../Contract.ts";
import { clamp, mix } from "../Geometry.ts";
import { between, seeded } from "../Random.ts";
import type { Diorama } from "./Diorama.ts";
import { curve, rock } from "./Models.ts";
import type { Flat, Skin } from "./Mould.ts";
import { lumps, rgbaOf } from "./Mould.ts";
import { layObstacles, type Shoreline } from "./Obstacles.ts";
import { graded, lanterns } from "./Props.ts";
import { bottle, crab, pile, starfish, weed } from "./Seaside.ts";
import { drift, hillAt, layShore } from "./Shores.ts";
import { rounded } from "./Trains.ts";

type Tones = readonly [dry: string, damp: string, wet: string];
type Deeps = readonly [edge: string, shallow: string, middle: string, deep: string];
export interface Coast {
    beach: string;
    mirrored: boolean;
    sand: keyof typeof sands;
    sea: keyof typeof seas;
}

const dry = 380;
const wide = 1920;
const sands = {
    golden: ["#f8e6ba", "#e4ca98", "#b69e78"],
    pale: ["#f4ebd0", "#dbcfab", "#a99e84"],
    rosy: ["#f6e2c0", "#e6c8a0", "#b89a7c"],
    ashen: ["#cbc7c0", "#a9a59f", "#7f7e80"],
    silty: ["#e2d6b2", "#c2b594", "#959075"],
} as const satisfies { [name: string]: Tones };
export const seas = {
    blue: ["#a9e6e2", "#4fbdd0", "#2a8fb8", "#1c6a98"],
    green: ["#bdebd6", "#5cc7b0", "#2f9f94", "#1f7a80"],
    deep: ["#b3dff0", "#5aa9d6", "#3580b8", "#255c94"],
} as const satisfies { [name: string]: Deeps };

const soft = (share: number): number => clamp(share, 0, 1) ** 2 * (3 - 2 * clamp(share, 0, 1));
const blended = (one: string, other: string, share: number): string => {
    const [from, to] = [rgbaOf(one), rgbaOf(other)];
    return `rgb(${[0, 1, 2].map((part) => Math.round(mix(from[part], to[part], share) * 255)).join(", ")})`;
};

const relief = ({ loose }: Diorama, stepX: number, heightAt: (x: number, y: number) => number, skinAt: (x: number, y: number, z: number) => Skin): void => {
    const stepY = 14;
    const [columns, rows, left, top] = [Math.ceil(2080 / stepX), 1260 / stepY, -80, -90];
    const highs = new Float32Array(columns * rows);
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) highs[row * columns + column] = heightAt(left + column * stepX, top + row * stepY);
    const at = (column: number, row: number) => highs[clamp(row, 0, rows - 1) * columns + clamp(column, 0, columns - 1)];
    loose.weave(columns, rows, (column, row) => {
        const [x, y, z] = [left + column * stepX, top + row * stepY, at(column, row)];
        loose.wear(skinAt(x, y, z));
        loose.corner(x, y, z, (at(column - 1, row) - at(column + 1, row)) / (stepX * 2), (at(column, row - 1) - at(column, row + 1)) / (stepY * 2), 1);
    });
};

const layPiles = (toys: Diorama, across: (x: number) => number, y: number, random: Random): void => {
    let place = 0;
    for (let x = dry - 24; x < 1752; x += between(random, 27, 41)) toys.put(pile(place++), across(x), y + between(random, -4, 4), { z: 0, size: between(random, 0.9, 1.16), turn: random() * 6 });
    for (const [z, down] of [[13, 7], [31, 6]]) {
        for (let x = dry - 30; x < 1740; ) {
            const long = between(random, 130, 250);
            toys.loose.tube({ kind: "wood", colour: random() < 0.5 ? "#8a6a4c" : "#9a7a58", along: 1 }, [[across(x), y + down, z + between(random, -2, 2)], [across(Math.min(1750, x + long)), y + down, z + between(random, -2, 2)]], 3.4, 8);
            x += long + between(random, 2, 12);
        }
    }
};

const dented = ({ loose }: Diorama, skin: Skin, x: number, y: number, z: number, wide: number, deep: number, turn: number): void => {
    loose.wear(skin);
    loose.weave(
        16,
        5,
        (side, ring) => {
            const [reach, slope] = [[0, 0], [0.55, -0.42], [0.86, -0.7], [1.08, 0.5], [1.4, 0]][ring];
            const at = (side / 16) * Math.PI * 2;
            const [outX, outY] = [Math.cos(at) * wide, Math.sin(at) * deep];
            loose.corner(x + (outX * Math.cos(turn) - outY * Math.sin(turn)) * reach, y + (outX * Math.sin(turn) + outY * Math.cos(turn)) * reach, z - (ring === 4 ? 0.8 : 0), Math.cos(at + turn) * slope, Math.sin(at + turn) * slope, 1);
        },
        true,
    );
};

const loopOf = (x: number, y: number, wide: number, high: number, from = 0, to = 1, steps = 22): Flat[] => Array.from({ length: steps + 1 }, (_, step): Flat => { const turn = mix(from, to, step / steps) * Math.PI * 2; return [x + Math.cos(turn) * wide, y + Math.sin(turn) * high]; });
const arc = (...points: readonly [Flat, Flat, Flat]): Flat[] => curve([...points[0], 0], [...points[1], 0], [...points[2], 0], 12).map(([x, y]): Flat => [x, y]);
const spiral = (x: number, y: number, turns: number, reach: number): Flat[] => Array.from({ length: turns * 18 + 1 }, (_, step): Flat => { const [turn, far] = [(step / 18) * Math.PI * 2, 4 + (reach - 4) * (step / (turns * 18))]; return [x + Math.cos(turn) * far, y + Math.sin(turn) * far]; });
const drawings: { [beach: string]: { lines: readonly (readonly Flat[])[]; dots?: readonly Flat[] } } = {
    flats: { lines: [loopOf(0, 0, 29, 28, 0, 1.02, 34), arc([-14, 6], [0, 22], [14, 5]), ...Array.from({ length: 9 }, (_, ray): Flat[] => { const [turn, long] = [(ray / 9) * Math.PI * 2 + 0.2, 53 + 7 * Math.sin(ray * 2.4)]; return [[Math.cos(turn) * 39, Math.sin(turn) * 38], [Math.cos(turn + 0.04) * 46, Math.sin(turn + 0.04) * 45], [Math.cos(turn) * long, Math.sin(turn) * long]]; })], dots: [[-10, -7], [10, -7]] },
    boulders: { lines: [loopOf(4, 0, 38, 20, 0.02, 0.98, 30), [[-34, -2], [-47, -14], [-58, -21], [-53, -2], [-59, 18], [-46, 13], [-34, 2]], arc([10, -17], [2, 0], [10, 17]), arc([-12, -9], [-6, 0], [-12, 9]), loopOf(52, -20, 5, 5), loopOf(60, -36, 7, 7)], dots: [[25, -5]] },
    pier: { lines: [arc([0, 34], [-66, -6], [-30, -32]), arc([-30, -32], [-8, -44], [0, -14]), arc([0, -14], [12, -44], [32, -30]), arc([32, -30], [62, -2], [0, 34]), [[-62, 26], [-34, 8]], [[34, -14], [66, -34]], [[54, -36], [67, -35], [64, -23]]] },
    groynes: { lines: [[[-42, 12], [42, 10], [28, 32], [-28, 34], [-42, 12]], [[-2, 10], [0, -46]], [[2, -42], [32, 0], [2, 1]], [[-4, -34], [-26, 1], [-4, 1]], arc([-58, 46], [-44, 34], [-30, 46]), arc([-30, 46], [-16, 36], [-2, 47]), arc([-2, 47], [14, 35], [28, 46]), arc([28, 46], [42, 34], [58, 44])] },
    wreck: { lines: [[[-40, -34], [40, 34]], [[40, -36], [-38, 34]], ...Array.from({ length: 6 }, (_, dash): Flat[] => [[62 + dash * 19, 26 - 17 * Math.sin(dash * 0.9)], [72 + dash * 19, 26 - 17 * Math.sin(dash * 0.9 + 0.5)]])] },
    harbour: { lines: [[[0, -34], [0, 34]], loopOf(0, -42, 8, 8), [[-18, -20], [18, -21]], arc([-36, 8], [-20, 40], [0, 34]), arc([0, 34], [22, 38], [36, 8]), [[-46, 16], [-36, 6], [-26, 16]], [[26, 16], [36, 6], [46, 16]]] },
    castles: { lines: [Array.from({ length: 11 }, (_, tip): Flat => { const [turn, far] = [(tip / 10) * Math.PI * 2 - Math.PI / 2, tip % 2 ? 19 : 45]; return [Math.cos(turn) * far, Math.sin(turn) * far]; }), Array.from({ length: 11 }, (_, tip): Flat => { const [turn, far] = [(tip / 10) * Math.PI * 2 - 1.2, tip % 2 ? 7 : 16]; return [58 + Math.cos(turn) * far, -34 + Math.sin(turn) * far]; })] },
    boats: { lines: [[[-20, -60], [-22, 60]], [[21, -61], [20, 60]], [[-62, -20], [62, -22]], [[-61, 21], [62, 20]], loopOf(0, 0, 11, 10), loopOf(-42, -40, 11, 10), [[-10, -52], [11, -32]], [[11, -51], [-10, -31]], [[32, 30], [52, 50]], [[52, 31], [31, 51]]] },
    pools: { lines: [spiral(-4, -6, 3, 30), arc([26, -6], [38, 34], [-40, 28]), arc([-40, 28], [30, 38], [58, 24]), arc([58, 24], [62, -2], [46, -8]), [[46, -8], [44, -26]], [[53, -6], [59, -24]]] },
};
const layTraces = (toys: Diorama, { across, beach }: Shoreline, random: Random, isFree: (x: number, y: number, reach: number) => boolean, heightAt: (x: number, y: number) => number, skinAt: (x: number, y: number) => Skin): void => {
    const [wave, bend, start] = [between(random, 14, 34), between(random, 3.4, 5.4), pickFree(random, 60, (spot) => isFree(spot.x + 150, spot.y, 60) && isFree(spot.x + 330, spot.y, 50), [398, 398], [220, 900])];
    for (let step = 0; step < 17; step++) {
        const [x, y, side] = [across(start.x + step * 33), start.y + wave * Math.sin(step / bend), step % 2 ? 9 : -9];
        const turn = Math.atan2((wave / bend / 33) * Math.cos(step / bend), across(1) - across(0)) + (step % 2 ? 0.1 : -0.1);
        const ahead = Math.cos(turn) > 0 ? 1 : -1;
        const z = heightAt(across(x), y) + 1;
        if (!isFree(across(x), y, 24)) continue;
        dented(toys, skinAt(x, y), x, y + side, z, 9.4, 5.4, turn);
        dented(toys, skinAt(x, y), x - ahead * 13.6, y + side * 1.08, z, 3.9, 3.7, turn);
    }
    const spot = pickFree(random, 80, ({ x, y }) => [[0, 0], [-60, 0], [64, 0], [0, -44], [0, 44], [64, -40]].every(([aside, down]) => isFree(x + aside, y + down, 30)) && Math.abs(y - start.y) > 90, [460, 1240], [230, 900]);
    const { lines, dots = [] } = drawings[beach];
    const drawn = (spots: readonly Flat[]) => toys.lane(skinAt(across(spot.x), spot.y), spots.map(([x, y]): Flat => [across(spot.x) + x, spot.y + y]), [[-7, -0.8], [-3.7, 2.3], [-1.4, 0.2], [1.4, 0.2], [3.7, 2.3], [7, -0.8]], 1.4);
    for (const spots of lines) drawn(spots);
    for (const [x, y] of dots) dented(toys, skinAt(across(spot.x), spot.y), across(spot.x) + x, spot.y + y, 2, 3.4, 3.8, 0);
};
const pickFree = (random: Random, tries: number, isGood: (spot: Point) => boolean, [left, right]: Flat, [top, bottom]: Flat): Point => {
    let spot = { x: left, y: top };
    do spot = { x: between(random, left, right), y: between(random, top, bottom) };
    while (!isGood(spot) && tries-- > 0);
    return spot;
};

const finds: { [beach: string]: readonly [bottle: Flat, crab: Flat] } = { flats: [[330, 838], [306, 646]], boulders: [[318, 1000], [300, 520]], pier: [[330, 1012], [326, 420]], groynes: [[326, 900], [300, 330]], wreck: [[328, 470], [318, 640]], harbour: [[318, 852], [330, 446]], castles: [[326, 330], [306, 690]], boats: [[322, 922], [318, 700]], pools: [[330, 316], [306, 660]] };
const layWrack = (toys: Diorama, { across, beach, turned }: Shoreline, random: Random): void => {
    let place = Math.floor(random() * 7);
    const [bottleAt, crabAt] = finds[beach];
    toys.put(bottle(), across(bottleAt[0]), bottleAt[1], { z: 3, size: 1.12, turn: across(0) ? 2.5 : 0.6 });
    toys.put(crab(), across(crabAt[0]), crabAt[1], { z: 3, size: 1.1, turn: 0.24 });
    for (let y = 122; y < 1010; y += random() < 0.3 ? between(random, 84, 140) : between(random, 22, 46)) {
        const x = across(dry + 6 + Math.sin(y / 47) * 6 + between(random, -5, 5));
        place++;
        if (place % 7 === 3) toys.put(starfish(place), x, y, { z: 1, size: between(random, 0.75, 1), turn: random() * 6, tint: place % 2 ? "#e07b4a" : "#d8809f" });
        else if (place % 7 === 6) toys.put(rock(place), x, y, { z: 0, size: between(random, 0.5, 0.75), turn: random() * 6, tint: "#a7a096" });
        else toys.put(weed(place % 5), x, y, { z: 0, size: between(random, 0.6, 1.15), turn: between(random, -0.5, 0.5) });
    }
    toys.put(drift(beach.length), across(396), between(random, 240, 900), { z: 1, size: 1.3, turn: turned * between(random, 0.9, 1.9) });
};

export const layBeach = (toys: Diorama, coast: Coast, walls: readonly Wall[]): void => {
    const { beach, sand } = coast;
    const random = seeded([...beach].reduce((sum, letter) => sum * 3 + letter.charCodeAt(0), walls.reduce((sum, { x, y }) => sum + x * 7 + y, 0)));
    const line = lineOf(toys, coast);
    const { across } = line;
    const isClear = (x: number, y: number, reach: number, high = reach) =>
        walls.every((wall) => {
            const [halfWide, halfHigh, left, top] = wall.radius == null ? [wall.width / 2, wall.height / 2, wall.x, wall.y] : [wall.radius, wall.radius, wall.x - wall.radius, wall.y - wall.radius];
            return Math.abs(x - left - halfWide) > halfWide + reach || Math.abs(y - top - halfHigh) > halfHigh + high;
        });
    const pools: (readonly [x: number, y: number, wide: number, high: number])[] = [];
    for (let tries = 90; tries > 0 && pools.length < 5; tries--) {
        const [x, y, reach, high] = [between(random, 500, 1440), between(random, 220, 890), between(random, 78, 124), between(random, 22, 38)];
        if (isClear(x, y, reach * 1.35, high * 1.6) && pools.every((other) => Math.hypot((x - other[0]) / 1.4, y - other[1]) > 210)) pools.push([x, y, reach, high]);
    }
    toys.rises.push((x, y) => hillAt(beach, across(x), y));
    lanterns(toys, [[226, 128], [220, 420], [40, 366], [214, 700], [44, 730], [222, 968]].map(([x, y]): Flat => [across(x), y]));
    const tones = sands[sand];
    const [damps, dries] = [graded([tones[1], tones[2]], 24), graded([blended(tones[0], tones[1], 0.3), tones[0]], 8)];
    toys.floor = -20;
    toys.top = 150;
    const edgeAt = (y: number) => dry + Math.sin(y / 44) * 5 + 26 * lumps(y / 60, 3.5, 2);
    const poolAt = (x: number, y: number) => pools.reduce((most, [poolX, poolY, reach, high]) => Math.max(most, soft((1.7 - Math.hypot((x - poolX) / reach, (y - poolY) / high)) / 0.7)), 0);
    const heightAt = (atX: number, y: number): number => {
        const x = across(atX);
        const land = soft((edgeAt(y) - x + 14) / 24);
        const dune = land * (4 + 7 * lumps(x / 120, y / 90, 6) * soft((dry - 40 - x) / 90) + hillAt(beach, x, y));
        const phase = x / 7.4 + 2.6 * Math.sin(y / 104) + 7 * lumps(x / 190, y / 120, 9) + 1.4 * lumps(x / 40, y / 34, 3);
        const strength = (1 - land) * soft((lumps(x / 230, y / 150, 4) + 0.2) / 0.4) * soft((x - dry - 30) / 60);
        const dip = poolAt(x, y);
        return dune + (Math.sin(phase) + 0.34 * Math.sin(phase * 2 + 1.2)) * 1.05 * strength * (1 - dip) - dip * 2.8 + 3 * (1 - dip) * (1 - land) * lumps(x / 150, y / 110, 14);
    };
    const skinAt = (atX: number, y: number): Skin => {
        const x = across(atX);
        const uneven = lumps(x / 130, y / 90, 21);
        if (x < edgeAt(y) + 2) return { kind: "sand", colour: dries[Math.round(clamp(0.55 + uneven * 1.1, 0, 1) * 7)] };
        return { kind: "paper", colour: damps[Math.round(clamp(Math.max(0, (x - dry) / 1380) ** 0.8 + uneven * 0.24 + poolAt(x, y) * 0.24, 0, 1) * 23)] };
    };
    relief(toys, 7, heightAt, skinAt);
    layTraces(toys, line, random, (x, y, reach) => isClear(x, y, reach) && poolAt(x, y) === 0, (x, y) => heightAt(across(x), y), skinAt);
    const film = (share: number): Skin => ({ kind: "sea", colour: blended("#74aeb0", tones[1], share * 0.8) });
    const bank = (share: number): Skin => ({ kind: "paper", colour: blended(tones[2], tones[1], share) });
    for (const [x, y, reach, high] of pools) toys.swell(across(x), y, reach, high * 1.15, [[0, -1.2, film(0)], [0.45, -1.2, film(0.16)], [0.74, -1.2, film(0.42)], [0.92, -1.2, film(0.8)], [0.965, -1, film(1)], [0.97, -0.9, bank(0)], [1.03, 1.3, bank(0.1)], [1.12, 0.9, bank(0.4)], [1.32, -2.6, bank(0.8)]], 0.2);
    for (const [place, [x, y, reach, high]] of pools.entries())
        for (let stone = 0; stone < 2 + (place % 3); stone++) {
            const turn = place * 1.7 + stone * (0.5 + 0.3 * (place % 2));
            toys.put(rock(place + stone), across(x + Math.cos(turn) * reach * 1.04), y + Math.sin(turn) * high * 1.24, { z: -1, size: 0.26 + 0.16 * ((stone * 2 + place) % 3), turn: turn * 3, tint: ["#a39a8d", "#8f8a84", "#b3a795"][(place + stone) % 3] });
        }
    layPiles(toys, across, 100, random);
    layShore(line);
    layWrack(toys, line, random);
    layPiles(toys, across, 1040, random);
};

export const laySea = (toys: Diorama, { mirrored, sea }: Pick<Coast, "mirrored" | "sea">): void => {
    toys.floor = -20;
    const [edge, shallow, middle, deep] = seas[sea];
    const tones = graded([blended(edge, shallow, 0.6), shallow, middle, middle, deep], 40);
    relief(toys, 14, (x, y) => 6 * lumps(x / 120, y / 74, 2) + 2.6 * Math.sin(((mirrored ? wide - x : x) + y * 0.34) / 21 + 5 * lumps(x / 210, y / 150, 5)) * soft(lumps(x / 170, y / 90, 8) + 0.6) - 8, (atX, y) => {
        const x = mirrored ? wide - atX : atX;
        return { kind: "sea", colour: tones[Math.round(clamp((x - 400) / 1420 + lumps(x / 260, y / 170, 17) * 0.36, 0, 1) * 39)] };
    });
};

const clipped = (loop: readonly Flat[], [x, y]: Flat, [wayX, wayY]: Flat): Flat[] =>
    loop.flatMap((from, index): Flat[] => {
        const to = loop[(index + 1) % loop.length];
        const [one, other] = [from, to].map(([atX, atY]) => (atX - x) * wayX + (atY - y) * wayY);
        const cut: Flat = [mix(from[0], to[0], one / (one - other)), mix(from[1], to[1], one / (one - other))];
        return one <= 0 ? (other <= 0 ? [from] : [from, cut]) : other <= 0 ? [cut] : [];
    });
let lace: { dense: number; pattern: CanvasPattern } | null = null;
export const laceAt = (dense: number): CanvasPattern => {
    if (lace?.dense === dense) return lace.pattern;
    const [across, down, columns, rows] = [480, 360, 16, 14];
    const random = seeded(23);
    const seeds = Array.from({ length: columns * rows }, (_, place): Flat => [((place % columns) + random() * 0.95) * (across / columns), (Math.floor(place / columns) + random() * 0.95) * (down / rows)]);
    const cells = seeds.flatMap((seed, place) => {
        let cell: Flat[] = [[-50, -50], [50, -50], [50, 50], [-50, 50]].map(([x, y]): Flat => [seed[0] + x, seed[1] + y]);
        for (const [index, [atX, atY]] of seeds.entries()) {
            const [x, y] = [atX - seed[0] - Math.round((atX - seed[0]) / across) * across, atY - seed[1] - Math.round((atY - seed[1]) / down) * down];
            const far = Math.hypot(x, y);
            if (index === place || far > 90) continue;
            const web = 1.5 + 1.5 * lumps((seed[0] + x / 2) / 40, (seed[1] + y / 2) / 40, 5);
            cell = clipped(cell, [seed[0] + (x / far) * (far / 2 - web), seed[1] + (y / far) * (far / 2 - web)], [x / far, y / far]);
        }
        return cell.length > 2 ? [rounded(cell, 11)] : [];
    });
    const layer = new OffscreenCanvas(Math.ceil(across * dense), Math.ceil(down * dense)).getContext("2d")!;
    const { width, height } = layer.canvas;
    layer.scale(width / across, height / down);
    layer.fillStyle = "#f4fbfb";
    layer.fillRect(0, 0, across, down);
    layer.globalCompositeOperation = "destination-out";
    for (const x of [-across, 0, across])
        for (const y of [-down, 0, down]) {
            layer.beginPath();
            for (const cell of cells) for (const [at, spot] of cell.entries()) at ? layer.lineTo(spot[0] + x, spot[1] + y) : layer.moveTo(spot[0] + x, spot[1] + y);
            layer.fill();
        }
    lace = { dense, pattern: layer.createPattern(layer.canvas, "repeat")! };
    lace.pattern.setTransform(new DOMMatrix().scale(across / width, down / height));
    return lace.pattern;
};

const lineOf = (toys: Diorama, { beach, mirrored, sand }: Coast): Shoreline => ({ toys, beach, across: (x) => (mirrored ? wide - x : x), turned: mirrored ? -1 : 1, tone: blended(sands[sand][0], "#f3cf8e", 0.4) });
export const layThings = (toys: Diorama, coast: Coast, walls: readonly Wall[]): void => {
    toys.floor = -20;
    toys.top = 190;
    toys.loose.box({ kind: "shadow", colour: "#ffffff" }, 960, 540, -9, 2100, 1300, 8.9, 0);
    layObstacles({ ...lineOf(toys, coast), walls });
};

const shares = [0.5, 0.25, 0.75, 0.125, 0.625, 0.375, 0.875, 0.0625, 0.5625, 0.3125, 0.8125, 0.1875, 0.6875, 0.4375, 0.9375];
export const alongEdge = (front: readonly Point[], every: number, put: (x: number, y: number, size: number, place: number) => void): void => {
    for (let index = 1; index < front.length; index++) {
        const [from, to] = [front[index - 1], front[index]];
        const long = Math.hypot(to.x - from.x, to.y - from.y);
        for (const [place, share] of shares.entries()) {
            const size = clamp(long / every - place + 0.4, 0, 1);
            if (size > 0.05) put(mix(from.x, to.x, share), mix(from.y, to.y, share), size, index * 3 + place * 7);
        }
    }
};

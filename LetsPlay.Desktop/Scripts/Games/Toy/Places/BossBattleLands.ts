import { clamp } from "../../Geometry.ts";
import { owl } from "../Beasts.ts";
import { knight } from "../CourtLand.ts";
import type { Diorama } from "../Diorama.ts";
import { isNight } from "../Focus.ts";
import { bloom } from "../GardenLand.ts";
import { frozenBanner, gash, giantAnvil, giantSword, helmWithNest, hornito, iceSpire, icicle, lotusColumn, menhir, obsidian, sleepingGolem, stoneCat, stoneHand, templeGate, trilithon } from "../GolemLand.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { molten } from "../LavaLagoonIsle.ts";
import { fern } from "../LavaLagoonModels.ts";
import { crystal, curve, model, mushroom, oak, rock, tuft } from "../Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { brazier, of, softly } from "../Outdoors.ts";
import { blurred, fieldstone, flagstone, luck, ribbon, whole } from "../Props.ts";
import { splinedFlat } from "../RaceTrack.ts";
import { amphora } from "../Rome.ts";
import type { Mood } from "../Stage.ts";
import type { Build } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
type Lays = (toys: Diorama) => void;
export const [midX, midY] = [960, 548];
const [broad, base] = [1.32, -14];
export const rimAt = (x: number, y: number): number => Math.hypot((x - midX) / broad, y - midY) - 508;
const onRing = (turn: number, reach: number): Flat => [midX + Math.cos(turn) * reach * broad, midY + Math.sin(turn) * reach];
export const strewn = (place: number): Flat => [((place * 0.7548777) % 1) * 1960 - 20, 96 + ((place * 0.5698403) % 1) * 984];
const awayFrom = (line: readonly Flat[], x: number, y: number): number => Math.sqrt(line.reduce((near, [atX, atY]) => Math.min(near, (x - atX) ** 2 + (y - atY) ** 2), Infinity));

export const moods: readonly Partial<Mood>[] = [
    { lamp: [-0.64, -0.34, 0.69], tint: [1.12, 0.93, 0.74], dome: [0.3, 0.36, 0.48], front: 2.6, contrast: 1.1, richness: 1.05, pool: [960, 560, 1250, 0.34] },
    { lamp: [-0.58, -0.3, 0.76], tint: [1.14, 0.86, 0.72], dome: [0.35, 0.27, 0.29], front: 2.3, contrast: 1.1, richness: 1.04, pool: [960, 560, 1250, 0.34] },
    { lamp: [-0.5, -0.4, 0.77], tint: [0.84, 0.97, 1.14], dome: [0.29, 0.41, 0.56], front: 2, contrast: 1.14, richness: 1.1, pool: [960, 560, 1150, 0.42] },
    { lamp: [-0.66, -0.3, 0.69], tint: [1.18, 0.99, 0.76], dome: [0.4, 0.38, 0.38], front: 2.7, contrast: 1.08, richness: 1.04, pool: [960, 560, 1250, 0.3] },
];

const layLand = (toys: Diorama, kind: Kind, heightAt: (x: number, y: number) => number, toneAt: (x: number, y: number) => Vec): void => {
    const { loose } = toys;
    toys.lowest = -60;
    toys.rises.push(heightAt);
    const step = 12;
    const [columns, rows] = [Math.ceil(2140 / step), Math.ceil(1300 / step)];
    const highs = new Float32Array(columns * rows);
    const isUnder = (x: number, y: number) => rimAt(x, y) < -96;
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
        const [x, y] = [column * step - 110, row * step - 110];
        highs[row * columns + column] = isUnder(x, y) ? base : heightAt(x, y);
    }
    const at = (column: number, row: number) => highs[clamp(row, 0, rows - 1) * columns + clamp(column, 0, columns - 1)];
    loose.wear({ kind, colour: "#ffffff" });
    loose.weave(columns, rows, (column, row) => {
        const [x, y] = [column * step - 110, row * step - 110];
        if (!isUnder(x, y)) loose.dye(toneAt(x, y));
        loose.corner(x, y, at(column, row), at(column - 1, row) - at(column + 1, row), at(column, row - 1) - at(column, row + 1), step * 2);
    });
};

const drifts = [[2.9, 524, 128, 80], [2.24, 516, 150, 66], [-0.66, 526, 164, 78], [0.92, 518, 132, 64], [-2.44, 526, 112, 62]].map(([turn, reach, wide, deep]) => [...onRing(turn, reach), wide, deep]);
const driftAt = (x: number, y: number): number => Math.abs(rimAt(x, y)) < 110 ? 31 * smooth(0, 0.66, drifts.reduce((most, [atX, atY, wide, deep]) => {
    const turn = Math.atan2((y - atY) / deep, (x - atX) / wide);
    return Math.max(most, 1 - Math.hypot((x - atX) / wide, (y - atY) / deep) / (1 + 0.15 * Math.sin(turn * 3 + atX) + 0.08 * Math.sin(turn * 5 + atY)));
}, 0)) : 0;
const snowTones = ["#8fb2ca", "#adc9da", "#c9dbe7"] as const;
const sandTones = ["#a87b45", "#cda069", "#e2bf87", "#8d693f"] as const;
const stones = [
    { slabs: ["#827f72", "#757365", "#8c897b", "#7c796c"], grout: "#565a40", side: "#625e4e", kerb: ["#787464", "#878373", "#6c6959"], sign: "#3f4230", grown: "#5c7438", stuff: "stone" },
    { slabs: ["#8b7670", "#7d6965", "#96807a", "#856e6f"], grout: "#5a4240", side: "#574140", kerb: ["#6b5450", "#7a625c", "#5f4b4a"], sign: "#ff7a26", grown: "#3a2a2c", stuff: "stone" },
    { slabs: ["#6b808d", "#607582", "#758a96", "#667b88"], grout: "#4a6071", side: "#44596a", kerb: ["#5b7383", "#6a8292", "#516878"], sign: "#30475a", grown: "#93b3c6", stuff: "stone" },
    { slabs: ["#7d7163", "#726658", "#877b6c", "#786c5e"], grout: "#625340", side: "#5e5140", kerb: ["#6e6251", "#7c705f", "#625646"], sign: "#43372a", grown: "#b08a56", stuff: "stone" },
] as const satisfies readonly { stuff: Kind; [part: string]: string | readonly string[] }[];
const rows = [[126, 210, 14], [216, 300, 20], [306, 388, 27], [394, 464, 34]] as const;
const signs: readonly (readonly Flat[])[] = [[[-14, -10], [0, 12], [14, -10]], [[-14, 0], [14, 0]], [[0, -14], [12, 4], [-12, 4], [0, -14]], [[-12, -10], [12, -10], [-12, 10], [12, 10]]];
const arched = (from: number, to: number, inner: number, outer: number, steps = 5): Flat[] => {
    const at = (reach: number) => (_: unknown, step: number): Flat => { const turn = from + ((to - from) * step) / (steps - 1); return [Math.cos(turn) * reach, Math.sin(turn) * reach]; };
    return [...Array.from({ length: steps }, at(outer)), ...Array.from({ length: steps }, at(inner)).reverse()];
};
export const traceSigns = (context: Pick<Paint, "beginPath" | "moveTo" | "lineTo">): void => {
    context.beginPath();
    for (let sign = 0; sign < 12; sign++) {
        const turn = (sign * Math.PI) / 6 + 0.2;
        for (const [place, [x, y]] of signs[sign % 4].entries()) {
            const [out, side] = [348 + x, y];
            const spot = [(Math.cos(turn) * out - Math.sin(turn) * side) * broad + midX, Math.sin(turn) * out + Math.cos(turn) * side + midY] as const;
            if (place) context.lineTo(...spot);
            else context.moveTo(...spot);
        }
    }
};
const layRing = (toys: Diorama, kind: number): void => {
    const { loose } = toys;
    const { slabs, grout, side, kerb, stuff, sign, grown } = stones[kind];
    loose.within(placed(moved(midX, midY), sized(broad, 1, 1)), () => {
        loose.lathe({ kind: stuff, colour: side }, 0, 0, base - 8, eased([[0, 0], [510, 0], [506, 13], [496, 18], [480, 19], [0, 19]], [0, 3, 3, 3, 1, 0]), 132);
        loose.lathe({ kind: "sand", colour: grout }, 0, 0, base - 8, [[0, 19.4, 0, 1], [474, 19.4, 0, 1]], 96);
        loose.lathe({ kind: stuff, colour: slabs[1] }, 0, 0, -5, eased([[0, 0], [119, 0], [119, 5], [104, 5], [102, 3.4], [96, 3.4], [94, 5], [0, 5]], [0, 1, 1.6, 1, 0.6, 0.6, 1, 0]), 72);
        loose.tube({ kind: stuff, colour: side }, Array.from({ length: 70 }, (_, step): Vec => [Math.cos(step * 0.27) * (6 + step * 1.12), Math.sin(step * 0.27) * (6 + step * 1.12), -1]), 2.6, 6);
        for (const [ring, [inner, outer, count]] of rows.entries()) for (let slab = 0; slab < count; slab++) {
            const seed = ring * 40 + slab;
            const from = ((slab + ring * 0.4) * whole) / count;
            const tilt = luck(3, seed);
            loose.within(placed(moved(0, 0, -5 - tilt * 0.8), spun((luck(5, seed) - 0.5) * 0.008)), () => loose.slab({ kind: stuff, colour: slabs[(seed * 7 + Math.floor(luck(7, seed) * 3)) % 4] }, [softly(arched(from, from + whole / count - 0.012 * (4 - ring * 0.6), inner, outer), 4)], 0, 5.6, 2));
        }
        let turn = 0.03;
        for (let stone = 0; turn < whole - 0.05; stone++) {
            const wide = 0.066 + 0.044 * luck(11, stone);
            const next = Math.min(whole + 0.02, turn + wide);
            const isBuried = kind > 1 && [turn, next].some((at) => Math.max(driftAt(...onRing(at, 470)), driftAt(...onRing(at, 502))) > 16);
            if (stone % 13 !== 6 && !isBuried) loose.within(moved(0, 0, -6 + 2 * luck(13, stone)), () => loose.slab({ kind: stuff, colour: kerb[(stone * 5) % 3] }, [softly(arched(turn + 0.005, next - 0.005, 473 + 3 * luck(15, stone), 499 + 5 * luck(17, stone), 4), 5)], 0, 10, 3.4));
            turn = next;
        }
    });
    const print = toys.print(-9, 1.4);
    print.lineCap = print.lineJoin = "round";
    for (const [slide, width, colour, strength] of [[1.4, 6, "#ffffff", 0.2], [0, 5.4, sign, kind === 1 ? 0.75 : 0.8]] as const) {
        print.save();
        print.translate(slide, slide);
        traceSigns(print);
        Object.assign(print, { lineWidth: width, strokeStyle: colour, globalAlpha: strength });
        print.stroke();
        print.restore();
    }
    const dusted = (x: number, y: number, wide: number, deep: number, tone: string, strength: number, full = 0): void => {
        const soft = print.createRadialGradient(0, 0, full, 0, 0, 1);
        [tone, `${tone}00`].forEach((stop, at) => soft.addColorStop(at, stop));
        print.save();
        print.translate(x, y);
        print.scale(wide, deep);
        Object.assign(print, { fillStyle: soft, globalAlpha: strength });
        print.fillRect(-1, -1, 2, 2);
        print.restore();
    };
    for (let stain = 0; stain < 40; stain++) {
        const reach = 30 + 60 * luck(29, stain);
        dusted(...onRing(stain * 2.4, 130 + 340 * Math.sqrt(luck(27, stain))), reach * 1.5, reach * 0.8, grown, 0.3);
    }
    if (kind > 1) for (const [x, y, wide, deep] of drifts) dusted(x, y, wide * 1.35, deep * 1.4, kind === 2 ? "#c3d7e4" : "#d0ab72", 0.85, 0.5);
    if (kind < 2) for (let tuffet = 0; tuffet < 26; tuffet++) {
        const isRim = kind === 1 || tuffet % 4 > 0;
        loose.blob(kind ? { kind: "stone", colour: "#46343a" } : { kind: "foliage", colour: "#66873a" }, ...onRing(tuffet * 2.4 + 0.4, isRim ? 488 + 16 * luck(35, tuffet) : 250 + 160 * luck(35, tuffet)), 0, 9 + 15 * luck(37, tuffet), 6 + 8 * luck(39, tuffet), isRim ? 7 : 3, 0.4, tuffet, 1.8, 14);
    }
};

const trail = splinedFlat([[1990, 150], [1880, 190], [1770, 262], [1716, 340], [1640, 386], [1560, 420]], 8);
const [greens, earth] = [["#3f5a2c", "#5d7f3a", "#84994c"], ["#6d5a3c", "#8d7750"]].map((tones) => tones.map(colourOf));
export const fires: readonly (readonly Flat[])[] = [[[424, 214], [1508, 196], [404, 922], [1512, 934]], [], [[1668, 560]], [[1592, 300], [398, 900]]];
const layWood: Lays = (toys) => {
    const { loose } = toys;
    const [[dark, fresh, dry], [soil, dust]] = [greens, earth];
    const highAt = (x: number, y: number): number => base + 46 * smooth(190, -40, y) * smooth(120, 330, Math.abs(x - midX)) + 26 * smooth(210, 0, Math.min(x, 1920 - x)) + 9 * lumps(x / 130, y / 110, 7) * smooth(20, 120, rimAt(x, y)) - 5 * smooth(34, 10, awayFrom(trail, x, y));
    layLand(toys, "grass", highAt, (x, y) => {
        const patch = clamp(0.5 + 1.3 * lumps(x / 210, y / 160, 4) + 0.5 * lumps(x / 48, y / 40, 9), 0, 1);
        const worn = Math.max(smooth(40, 14, awayFrom(trail, x, y) + 16 * lumps(x / 22, y / 20, 3)), 0.75 * smooth(26, 2, rimAt(x, y) + 34 * lumps(x / 34, y / 30, 5)));
        return blend(blend(blend(dark, fresh, smooth(0, 0.7, patch)), dry, 0.6 * smooth(0.62, 1, patch)), blend(soil, dust, 0.5 + lumps(x / 15, y / 13, 2)), worn);
    });
    for (const [step, [x, y]] of trail.entries()) if (step % 2 && x < 1930) toys.put(flagstone(step), x + 10 * (luck(21, step) - 0.5), y + 8 * (luck(23, step) - 0.5), { size: 0.95 + 0.35 * luck(25, step), turn: step * 1.7, tint: of(["#938b76", "#a39a83", "#857e6b"], step) });
    for (const [x, y, size, tint] of [[46, 196, 3, 0], [214, 156, 2.5, 1], [-22, 300, 2.4, 2], [350, 128, 2.1, 2], [1586, 134, 2.3, 0], [1716, 160, 2.6, 2], [1888, 214, 3.1, 1], [-20, 1074, 2.8, 2], [1946, 1092, 3, 0], [1936, 640, 2.3, 1]] as const) toys.put(oak(Math.round(x + y + 60) % 5), x, y, { size, turn: x, tint: ["#6b8a3e", "#5a7d3c", "#87933f"][tint] });
    toys.put(sleepingGolem(0), 142, 398, { size: 0.8 });
    toys.put(trilithon(), 1770, 300, { size: 1.3, tint: "#a69f8b" });
    for (const [place, [turn, reach, size]] of [[0.42, 596, 1.3], [0.66, 604, 1.1], [-0.02, 590, 1.36], [2.5, 602, 1.36], [2.74, 596, 1.16], [3.02, 600, 1.28], [-0.78, 604, 1.16]].entries()) toys.put(menhir(place), ...onRing(turn, reach), { size, turn: (luck(31, place) - 0.5) * 0.7, leaning: (luck(33, place) - 0.5) * 0.22, tint: of(["#a39c88", "#8f8976", "#b0a993"], place) });
    helmWithNest(toys, 1748, 928, 0.82);
    const fallen = curve([-30, 978, 16], [110, 968, 24], [246, 906, 18], 14);
    loose.tube({ kind: "wood", colour: "#7a5a3c", along: 2 }, fallen, (share) => 27 - 5 * share, 20);
    for (const [reach, tone] of [[22.4, "#c69a66"], [15, "#b58a58"], [8, "#c69a66"]] as const) loose.within(placed(moved(246 + (22 - reach) * 0.1, 906 - (22 - reach) * 0.05, 18), spun(-0.43), spun(Math.PI / 2, 1)), () => loose.lathe({ kind: "clay", colour: tone }, 0, 0, 0, [[0, 0.6, 0, 1], [reach, 0.6, 0, 1]], 24));
    for (const [place, [x, y, z]] of fallen.entries()) if (place % 3 === 1) loose.blob({ kind: "foliage", colour: "#6d9440" }, x, y - 4, z + 19, 30, 17, 8, 0.4, place, 1.8, 18);
    for (const [place, [x, y, z, size]] of [[56, 990, 8, 0.8], [82, 988, 2, 0.56], [174, 950, 14, 0.7], [196, 942, 4, 0.5]].entries()) toys.put(mushroom(place), x, y, { z, size, tint: place % 2 ? "#d9a24a" : "#b8743c" });
    for (let cap = 0; cap < 11; cap++) toys.put(mushroom(cap % 3), 118 + Math.cos(cap * 0.571) * (54 + 6 * luck(41, cap)), 742 + Math.sin(cap * 0.571) * (34 + 5 * luck(43, cap)), { size: 0.42 + 0.24 * luck(45, cap), turn: cap, tint: cap % 4 ? "#c4513a" : "#d9a24a" });
    for (const [place, [x, y, size]] of [[60, 470, 1.1], [262, 462, 0.8], [318, 300, 0.9], [1560, 236, 0.8], [1866, 402, 1.2], [1642, 474, 0.8], [1880, 776, 1.2], [1624, 960, 0.8], [1890, 960, 1], [40, 884, 1.1], [344, 962, 0.9], [60, 640, 0.9]].entries()) toys.put(fern(place % 2 * 2), x, y, { size, turn: place * 1.9, tint: of(["#7f9f45", "#6b8f3f", "#90a548"], place) });
    for (let bell = 0; bell < 74; bell++) {
        const [atX, atY, wide, deep] = of([[118, 470, 120, 34], [1790, 700, 96, 60], [1660, 1010, 90, 24], [300, 210, 80, 34]], bell);
        const [turn, out] = [Math.floor(bell / 4) * 2.4, Math.sqrt((Math.floor(bell / 4) + luck(47, bell)) / 19)];
        const [x, y] = [atX + Math.cos(turn) * out * wide, atY + Math.sin(turn) * out * deep];
        if (rimAt(x, y) > 16) toys.put(bloom(bell % 7 === 3 ? 0 : 2), x, y, { size: 1 + 0.4 * luck(49, bell), turn: bell, tint: bell % 7 === 3 ? "#efe6d2" : of(["#7f7fd0", "#9587d8", "#6f86cc"], bell) });
    }
    for (let blade = 0; blade < 330; blade++) {
        const [x, y] = strewn(blade);
        const rim = rimAt(x, y);
        if (rim > 4 && awayFrom(trail, x, y) > 24) toys.put(tuft(), x, y, { size: 1 + 0.9 * luck(55, blade), turn: blade, tint: of(["#7d9f42", "#6b9140", "#96a64c"], blade) });
    }
    for (let stone = 0; stone < 26; stone++) {
        const [x, y] = onRing(stone * 0.81 + luck(57, stone), 520 + 90 * luck(59, stone));
        if (y > 120) toys.put(fieldstone(stone), x, y, { size: 0.6 + 0.9 * luck(61, stone) ** 2, turn: stone, tint: of(["#8f8976", "#a39c88", "#7d7866"], stone) });
    }
    toys.put(owl(2), ...onRing(2.74, 596), { z: 58, size: 1.2 });
};

export const flows = [splinedFlat([[1586, -60], [1650, 40], [1760, 104], [1850, 118], [1990, 176]], 9), splinedFlat([[1990, 556], [1866, 616], [1786, 726], [1808, 850], [1712, 960], [1690, 1130]], 9), splinedFlat([[-70, 610], [66, 690], [116, 804], [226, 896], [300, 980], [326, 1130]], 9)];
const lavaAt = (x: number, y: number): number => (rimAt(x, y) < 0 ? 400 : Math.min(...flows.map((line) => awayFrom(line, x, y))));
const layCrust = (toys: Diorama): void => {
    const print = toys.print(-60, 90);
    for (const [flow, line] of flows.entries()) for (let place = 3; place < line.length - 3; place += 2) for (const side of [-1, 1]) {
        const seed = flow * 90 + place * 2 + side;
        if (luck(seed, 5) < 0.56) continue;
        const [from, to] = [line[place - 1], line[place + 1]];
        let turn = Math.atan2(to[1] - from[1], to[0] - from[0]) + (side * Math.PI) / 2 + 1.1 * (luck(seed, 9) - 0.5);
        const walk = (start: Flat, steps: number, lean: number): Flat[] => {
            const way = [start];
            let [[x, y], heading] = [start, turn + lean];
            for (let step = 0; step < steps; step++) {
                heading += 1.5 * (luck(seed + 11, step + lean * 9) - 0.5);
                x += Math.cos(heading) * 15;
                y += Math.sin(heading) * 13;
                if (rimAt(x, y) < 16) break;
                way.push([x, y]);
            }
            return way;
        };
        const main = walk([line[place][0] + Math.cos(turn) * 44, line[place][1] + Math.sin(turn) * 44], 5 + Math.floor(8 * luck(seed, 13)), 0);
        const ways = main.length > 6 ? [main, walk(main[4], 3 + Math.floor(3 * luck(seed, 15)), side * 0.8)] : [main];
        for (const [wide, slide, tones] of [[3.8, 1.3, ["#a5847a", "#a5847a80"]], [3.8, 0, ["#241719", "#241719"]], [2, 0.3, ["#ff7a22", "#d8400c00"]]] as const) for (const way of ways) {
            if (way.length < 3) continue;
            const fade = print.createRadialGradient(...main[0], 10, ...main[0], 90);
            tones.forEach((tone, stop) => fade.addColorStop(stop, tone));
            print.fillStyle = fade;
            print.beginPath();
            for (const [x, y] of gash(way, wide, seed, way === main ? 0 : 2)) print.lineTo(x + slide, y + slide);
            print.fill();
        }
    }
};
const basalt = ["#3b2c2e", "#5a4543", "#7a625a", "#b8431c"].map(colourOf);
const layCrater: Lays = (toys) => {
    const { loose } = toys;
    const [dark, body, ash, hot] = basalt;
    layLand(toys, "stone", (x, y) => {
        const rock = 64 * smooth(170, -60, y) * smooth(140, 380, Math.abs(x - midX)) + 38 * smooth(190, -30, Math.min(x, 1920 - x)) + 20 * lumps(x / 74, y / 62, 3) * smooth(10, 90, rimAt(x, y));
        const bank = smooth(30, 74, lavaAt(x, y));
        return base + rock * bank - 22 * (1 - bank);
    }, (x, y) => {
        const grain = clamp(0.62 + 0.8 * lumps(x / 150, y / 120, 4) + 0.4 * lumps(x / 30, y / 26, 8), 0, 1);
        return blend(blend(blend(dark, body, grain), ash, 0.7 * smooth(0.66, 1, grain)), hot, 0.62 * smooth(74, 36, lavaAt(x, y)));
    });
    layCrust(toys);
    loose.wear({ kind: "clay", colour: "#ffffff", glow: 0.03 });
    for (const [way, line] of flows.entries()) {
        ribbon(toys, line, 17, () => 58, (x, y, out) => {
            loose.dye(molten(x + way * 90, y, 0.5 - 0.36 * Math.abs(out) ** 2));
            return base - 10 + 1.6 * lumps(x / 24, y / 20, 5);
        });
        for (let lamp = 3; lamp < line.length - 2; lamp += 9) toys.light([...line[lamp], 46], 210, "#ff6a22", 0.42);
    }
    for (const [x, y, size, kind] of [[116, 222, 1.75, 0], [288, 168, 1.2, 1], [1858, 928, 1.1, 1]] as const) {
        toys.put(hornito(kind), x, y, { size });
        toys.light([x, y + 10, 100 * size], 170, "#ff7a2a", 0.6);
    }
    toys.put(giantSword("#ff7a26"), 176, 548, { size: 1.12 });
    toys.put(giantAnvil(), 1786, 424, { size: 1.06 });
    for (const [x, y, size, kind] of [[330, 268, 1.2, 1], [58, 420, 1.3, 0], [270, 640, 1.1, 3], [60, 960, 1.7, 2], [390, 1010, 1.3, 1], [1536, 176, 1.1, 3], [1700, 232, 1.4, 2], [1890, 300, 1.3, 1], [1650, 620, 1.1, 0], [1886, 790, 1.4, 2], [1566, 1012, 1.3, 1], [1770, 1046, 1.5, 0]]) toys.put(obsidian(kind), x, y, { size, turn: (luck(63, x) - 0.5) * 1.4 });
    for (let block = 0; block < 9; block++) toys.put(rock(block % 4), 176 + Math.cos(block * 0.7) * (40 + 14 * luck(65, block)), 556 + Math.sin(block * 0.7) * (16 + 6 * luck(67, block)), { size: 0.62 + 0.5 * luck(68, block), turn: block, tint: of(["#6a514c", "#594442", "#7a5f58"], block) });
    for (const [x, y, size, turn] of [[404, 178, 1.5, 0.2], [1500, 976, 1.2, 2.6], [1610, 300, 1.2, 3.4], [180, 1040, 1.4, 1]] as const) toys.put(charred(), x, y, { size, turn });
    for (let stone = 0; stone < 90; stone++) {
        const [x, y] = strewn(stone);
        const [rim, lava] = [rimAt(x, y), lavaAt(x, y)];
        if (rim > 14 && lava > 44) toys.put(stone % 3 ? fieldstone(stone) : rock(stone % 4), x, y, { size: 0.5 + 1.1 * luck(69, stone) ** 2, turn: stone * 1.3, tint: of(["#4d3b3b", "#634d49", "#3f3032"], stone) });
    }
};
const charred = (): Mould => model("golem charred", (mould) => {
    const bark: Skin = { kind: "wood", colour: "#4a3734", along: 2 };
    mould.tube(bark, curve([0, 0, -4], [6, 0, 30], [-3, 0, 66], 9), (share) => 7.4 - 4 * share + (share < 0.14 ? 3 : 0), 11);
    for (const [from, turn, long, up] of [[22, 0.3, 30, 26], [34, 2.8, 32, 24], [46, 5.2, 22, 22], [54, 1.5, 18, 20], [60, 3.6, 20, 24]] as const) mould.tube(bark, curve([0, 0, from], [Math.cos(turn) * long * 0.7, Math.sin(turn) * long * 0.7, from + 4], [Math.cos(turn) * long, Math.sin(turn) * long, from + up], 7), (share) => 3.4 * (1 - share) + 0.5, 7);
    for (let ember = 0; ember < 5; ember++) mould.ball({ kind: "glow", colour: "#ff7a22", glow: 0.4 }, 4.4 - ember, 5 - ember * 0.3, 8 + ember * 9, 1.7, 1.5, 2.6);
});

const pool = { x: 168, y: 846, wide: 176, deep: 96 };
const poolAt = (x: number, y: number): number => Math.hypot((x - pool.x) / pool.wide, (y - pool.y) / pool.deep);
const snows = snowTones.map(colourOf);
const layCave: Lays = (toys) => {
    const { loose } = toys;
    const [ice, drift, crest] = snows;
    layLand(toys, "cotton", (x, y) => base + 60 * smooth(200, -40, y) * smooth(130, 340, Math.abs(x - midX)) + 44 * smooth(200, -20, Math.min(x, 1920 - x)) * smooth(0.9, 1.7, poolAt(x, y)) + 19 * lumps(x / 128, y / 92, 3) * smooth(8, 100, rimAt(x, y)) * smooth(0.95, 1.5, poolAt(x, y)) - 16 * smooth(1.06, 0.9, poolAt(x, y)) + driftAt(x, y), (x, y) => {
        const grain = clamp(0.56 + 0.9 * lumps(x / 128, y / 92, 3) + 0.5 * lumps(x / 40, y / 32, 7), 0, 1);
        return blend(blend(blend(ice, drift, smooth(0.05, 0.5, grain)), crest, smooth(0.5, 0.95, grain)), ice, 0.7 * smooth(25, 15, driftAt(x, y)) * smooth(6, -8, rimAt(x, y)));
    });
    toys.swell(pool.x, pool.y, pool.wide, pool.deep, [[0, -25, { kind: "enamel", colour: "#2a5f8c" }], [0.7, -25, { kind: "enamel", colour: "#2f6c98" }], [0.96, -24, { kind: "enamel", colour: "#5fa3c4" }], [1, -19, { kind: "cotton", colour: "#b9d3e2" }], [1.05, -9, { kind: "cotton", colour: "#c3d8e5" }], [1.1, -9, { kind: "cotton", colour: "#b4cede" }], [1.18, -22, { kind: "cotton", colour: "#a3c1d5" }]], 0.05);
    const print = toys.print(-28, -22);
    blurred(print, 4, pool.x - 170, pool.y - 70, 350, 200, () => { for (let band = 0; band < 3; band++) for (let ray = 0; ray < 60; ray++) {
        const [x, foot] = [pool.x - 152 + ray * 5.2, pool.y + 34 + band * 22 + 17 * Math.sin(ray * 0.13 + band * 1.7)];
        const high = 34 + 34 * luck(band * 9 + 5, ray * 0.4);
        const veil = print.createLinearGradient(0, foot, 0, foot - high);
        for (const [stop, strength] of [[0, 0], [0.16, 0.75], [1, 0]]) veil.addColorStop(stop, `rgba(${["109,240,184", "88,216,208", "154,134,242"][band]},${strength * (0.35 + 0.65 * Math.sin((ray / 59) * Math.PI))})`);
        print.fillStyle = veil;
        print.fillRect(x, foot - high, 5.4, high);
    } });
    print.fillStyle = "#f2f8ff";
    for (let star = 0; star < 26; star++) { print.globalAlpha = 0.4 + 0.5 * luck(71, star); print.fillRect(pool.x + (luck(73, star) - 0.5) * 300, pool.y - 60 + luck(75, star) * 130, 2, 2); }
    for (const [place, [x, y, size, turn]] of [[70, 470, 1.36, 0.1], [186, 392, 1.5, -0.08], [306, 296, 1.3, 0.06]].entries()) toys.put(frozenBanner(place), x, y, { size, turn, leaning: (place - 1) * 0.07 });
    for (const [place, [x, y, size]] of [[70, 262, 2.1], [170, 214, 1.5], [392, 196, 1.2], [1552, 190, 1.3], [1690, 236, 1.7], [1852, 268, 2.3], [1880, 700, 1.7], [1690, 960, 1.4], [1838, 1010, 2], [40, 668, 1.4], [366, 990, 1.3]].entries()) toys.put(iceSpire(place), x, y, { size, turn: (luck(77, place) - 0.5) * 1.6 });
    toys.put(knight(), 1764, 520, { size: 1.9, turn: 0.1 });
    for (const [x, y, z, wide] of [[1766, 524, 146, 12], [1736, 526, 104, 13], [1796, 524, 104, 13], [1764, 556, 6, 46]] as const) loose.blob({ kind: "cotton", colour: "#dfebf3" }, x, y, z, wide, wide * 0.8, 6, 0.4, x, 1.8, 14);
    for (const [place, [x, y, size, turn]] of [[1700, 556, 1.2, 0.4], [1828, 560, 1.4, 2], [1736, 590, 0.9, 4], [1806, 596, 0.8, 1]].entries()) toys.put(crystal(place), x, y, { size, turn, tint: of(["#9fdcf0", "#7fc4e4"], place) });
    for (let side = 0; side < 2; side++) for (let lump = 0; lump < 9; lump++) {
        const x = side ? 1944 - lump * 53 : -24 + lump * 53;
        const y = 186 - 26 * smooth(3, 9, lump) + 12 * luck(79, lump + side * 9);
        loose.blob({ kind: "cotton", colour: "#d3e3ee" }, x, y - 24, 128, 48, 44, 25, 0.3, lump + side * 20, 2, 20);
        for (let drop = 0; drop < 3; drop++) toys.put(icicle(lump + drop * 2), x - 18 + drop * 18, y + 8, { z: 114, size: 0.7 + 0.7 * luck(81, lump * 3 + drop + side * 30), tint: of(["#a7dcf0", "#86c8e6", "#bfe6f3"], lump + drop) });
    }
    for (let stone = 0; stone < 46; stone++) {
        const [x, y] = strewn(stone);
        if (rimAt(x, y) > 16 && poolAt(x, y) > 1.15) toys.put(stone % 2 ? crystal(stone % 5) : fieldstone(stone), x, y, { size: stone % 2 ? 0.4 + 0.3 * luck(87, stone) : 0.6 + 0.9 * luck(87, stone), turn: stone, tint: of(["#8fc8e2", "#a9d6ea", "#7ba6c0"], stone) });
    }
};

const road = splinedFlat([[1712, 330], [1660, 380], [1600, 410], [1540, 430]], 8);
const sands = sandTones.map(colourOf);
const columnTones = ["#cfa468", "#c2965c", "#d9b27a"];
const duneAt = (x: number, y: number): number => { const wave = (x * 0.34 + y + 70 * lumps(x / 220, y / 160, 3)) / 150; const share = wave - Math.floor(wave); return share < 0.72 ? smooth(0, 0.72, share) : smooth(1, 0.72, share); };
const layDunes: Lays = (toys) => {
    const { loose } = toys;
    const [dusk, sand, light, stone] = sands;
    const highAt = (x: number, y: number): number => base + driftAt(x, y) + (28 * duneAt(x, y) + 34 * smooth(200, -40, y) * smooth(130, 340, Math.abs(x - midX))) * smooth(14, 120, rimAt(x, y)) * smooth(20, 70, awayFrom(road, x, y));
    layLand(toys, "sand", highAt, (x, y) => {
        const ripple = 0.5 + 0.5 * Math.sin((x * 0.2 + y + 24 * lumps(x / 60, y / 50, 5)) / 4.6);
        const tone = clamp(0.2 + 0.62 * duneAt(x, y) * smooth(14, 120, rimAt(x, y)) + 0.16 * ripple + 0.5 * lumps(x / 160, y / 120, 8), 0, 1);
        return blend(blend(blend(dusk, sand, smooth(0, 0.5, tone)), light, smooth(0.45, 1, tone)), stone, Math.max(0.4 * smooth(26, 4, Math.abs(rimAt(x, y) + 20 * lumps(x / 40, y / 30, 2))), 0.55 * smooth(25, 15, driftAt(x, y)) * smooth(6, -8, rimAt(x, y))));
    });
    for (const [step, [x, y]] of road.entries()) for (const side of [-1, 0, 1]) if (step % 2 || side) toys.put(flagstone(step * 3 + side + 4), x + side * 9 + 8 * (luck(91, step + side * 40) - 0.5), y + side * 27 + 7 * (luck(93, step + side * 40) - 0.5), { z: base - 0.6 + 1.2 * luck(95, step + side * 9), size: 0.8 + 0.4 * luck(97, step + side * 50), turn: step * 1.3 + side, tint: of(["#b99763", "#c9a873", "#a88654"], step + side + 1) });
    toys.put(templeGate(), 1752, 312, { size: 1.12, z: base });
    toys.put(stoneCat(), 150, 540, { size: 1.2 });
    toys.put(stoneHand(), 1764, 900, { size: 1.14, turn: -0.12, leaning: 0.14, z: base - 4 });
    for (const [place, [x, y, size, sinks, leaning]] of [[72, 262, 1.4, 10, -0.05], [204, 232, 1.4, 30, 0.04], [330, 206, 1.2, 54, 0.09], [1560, 184, 1.2, 40, -0.07], [276, 706, 1.2, 16, 0.12]].entries()) toys.put(lotusColumn(place), x, y, { size, leaning, z: highAt(x, y) - sinks, turn: place, tint: of(columnTones, place) });
    loose.within(placed(moved(150, 936, base + 14), spun(-0.34), spun(Math.PI / 2, 1)), () => toys.copy(lotusColumn(0), sized(1.05), columnTones[1]));
    for (const [place, [x, y, size, tint]] of [[1640, 300, 1.1, 0], [1668, 324, 0.86, 1], [1880, 344, 1, 2], [262, 560, 1, 1], [60, 610, 0.9, 0]].entries()) toys.put(amphora(place % 3), x, y, { size, turn: place, tint: ["#b8653a", "#c9824a", "#a8573a"][tint] });
    for (let block = 0; block < 44; block++) {
        const [x, y] = strewn(block);
        if (rimAt(x, y) > 16 && awayFrom(road, x, y) > 60) toys.put(block % 3 ? fieldstone(block) : rock(block % 4), x, y, { size: 0.5 + 0.9 * luck(105, block) ** 2, turn: block, tint: of(["#b08a55", "#c4a06a", "#9a7546"], block) });
    }
};

const lands: readonly Lays[] = [layWood, layCrater, layCave, layDunes];
export const layArena = (kind: number): Build => (toys) => {
    toys.top = 220;
    toys.floor = -44;
    lands[kind](toys);
    layRing(toys, kind);
    for (const [place, [x, y]] of fires[kind].entries()) {
        toys.put(brazier(0, false), x, y, { size: 1.24, turn: place });
        toys.light([x, y, 62], 250, isNight() ? "#ffc68a" : "#ff9440", 0.9);
    }
};

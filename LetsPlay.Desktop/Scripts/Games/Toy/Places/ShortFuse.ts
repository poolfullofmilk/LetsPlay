import { drawGlow } from "../../Theme.ts";
import { cat } from "../Beasts.ts";
import { brickPier, cargoBarge, carpetRoll, forkLift, goods, ironColumn, platformScales, quayCrane, rat, roasted, sackBarrow, sackLaid, sandwich, slungLoad } from "../Cargo.ts";
import type { Diorama } from "../Diorama.ts";
import { measureOf } from "../Diorama.ts";
import { hat } from "../Folk.ts";
import { glint } from "../Harbour.ts";
import { coatStand, cup, gardenTool, lamp, panelling, paving, radio, rug, stool, table } from "../Indoors.ts";
import { blend, colourOf } from "../Isle.ts";
import { flatToy, showToy } from "../Front.ts";
import { model, tree } from "../Models.ts";
import type { Flat, Mould, Skin } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { bollard, coil } from "../Obstacles.ts";
import { cord, of, streetLamp, townHouse } from "../Outdoors.ts";
import { luck, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import { drawToy, drawToyLayer, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
interface Store {
    columns: number;
    pillars: ReadonlySet<number>;
    racks: ReadonlySet<number>;
    opened: readonly number[];
}

const [cell, top, rows, foot] = [82, 90, 11, 992];
const front = Math.PI / 2;
const leftOf = (columns: number): number => (1920 - columns * cell) / 2;
const spotOf = (place: number, columns: number): Flat => [leftOf(columns) + ((place % columns) + 0.5) * cell, top + (Math.floor(place / columns) + 0.5) * cell];

interface Quay {
    wall: number;
    edge: number;
    bank: number;
    shelf: readonly number[];
}
const gate = { from: 336, to: 748 };
const moonAt = 846;
const quays: Record<number, Quay> = {
    13: { wall: 1590, edge: 1654, bank: 1794, shelf: [0, 0, 1, 1, 2, 24, 3, 3, 4, 4, 5, 6, 7] },
    17: { wall: 1704, edge: 1758, bank: 1852, shelf: [8, 8, 9, 9, 2, 14, 14, 10, 11, 12, 13, 15] },
    21: { wall: 1834, edge: 1866, bank: 1980, shelf: [16, 17, 9, 24, 18, 19, 20, 21, 22, 23] },
};
const night: Partial<Mood> = { tint: [0.7, 0.73, 0.9], front: 2.1, exposure: 1.13, contrast: 1.1, richness: 1.16, pool: [940, 560, 1350, 0.32] };
const lamps: Record<number, readonly Flat[]> = { 13: [[700, 330], [1180, 470], [880, 830]], 17: [[560, 330], [1200, 400], [850, 820]], 21: [[420, 330], [1330, 340], [860, 820], [1500, 830]] };
const lit = (toys: Diorama, columns: number): void => {
    const { wall } = quays[columns];
    for (const [x, y] of lamps[columns]) toys.light([x, y, 170], 400, "#ffb969", 2.7);
    for (const [x, power] of [[wall - 10, 1.2], [wall - 200, 0.7]] as const) toys.light([x, 548, 150], 380, "#b9cdf6", power);
};

const kept = new Map<number, readonly number[]>();
const stockOf = (columns: number): readonly number[] => {
    if (!kept.has(columns)) {
        const [kinds, deck]: number[][] = [[], []];
        for (let place = 0; place < rows * columns; place++) {
            const near = [place - 1, place - columns, place - columns - 1, place - columns + 1].map((other) => kinds[other]);
            if (deck.length < 12) deck.push(...quays[columns].shelf.map((kind, card) => ({ kind, lot: luck(columns + place, card) })).toSorted((one, other) => one.lot - other.lot).map(({ kind }) => kind));
            kinds.push(...deck.splice(Math.max(0, deck.findIndex((kind) => !near.includes(kind))), 1));
        }
        kept.set(columns, kinds);
    }
    return kept.get(columns)!;
};
const layGoods = (toys: Diorama, { columns, pillars, racks }: Store, crates: string): void => {
    lit(toys, columns);
    toys.top = 64;
    toys.pieces.push({ mark: "ground", spot: [0, 0, 1920, 1080], high: 0, build: ({ loose }) => loose.box({ kind: "shadow", colour: "#ffffff" }, 960, (top + foot) / 2, -9, columns * cell, foot - top, 8.9, 0) });
    for (let place = 0; place < rows * columns; place++) {
        const kind = pillars.has(place) ? "pillar" : racks.has(place) ? "rack" : crates[place] === "#" ? "goods" : null;
        if (!kind) continue;
        const [x, y] = spotOf(place, columns);
        const mould = () => (kind === "pillar" ? ironColumn((place % columns) * 2 + Math.floor(place / columns)) : kind === "rack" ? brickPier([...racks].indexOf(place)) : goods(stockOf(columns)[place]));
        toys.pieces.push({ mark: `${place} ${kind}`, spot: [x - 41, y - 41, x + 41, y + 41], high: 18, build: (into) => into.copy(mould(), moved(x, y)) });
    }
};

const slate = (colour: string): Skin => ({ kind: "stone", colour });
const flags: readonly (readonly (readonly Flat[])[])[] = [
    [[[-40, -40], [40, -40], [40, 40], [-40, 40]]],
    [[[-40, -40], [-1, -40], [-1, 40], [-40, 40]], [[1, -40], [40, -40], [40, 40], [1, 40]]],
    [[[-40, -40], [40, -40], [40, 12], [-40, 12]], [[-40, 14], [40, 14], [40, 40], [-40, 40]]],
    [[[-40, -40], [14, -40], [-4, 2], [-40, 14]], [[17, -40], [40, -40], [40, 40], [6, 40], [-1.4, 4]], [[-40, 17], [-4, 5], [3, 40], [-40, 40]]],
    [[[-40, -40], [40, -40], [40, 8], [22, 40], [-40, 40]], [[40, 13], [40, 40], [25, 40]]],
];
const layField = (toys: Diorama, { columns, opened }: Store): void => {
    const { loose } = toys;
    const left = leftOf(columns);
    loose.box(slate("#3d4148"), 960, (top + foot) / 2, -14, 1920 - left * 2, foot - top, 10, 0);
    for (let place = 0; place < rows * columns; place++) {
        const [x, y] = spotOf(place, columns);
        const lot = luck(columns + 3, place);
        const tones = (Math.floor(place / columns) + (place % columns)) % 2 ? ["#787a7c", "#737678", "#7c7d7e"] : ["#66696d", "#626569", "#6a6c70"];
        const parts = flags[lot < 0.52 ? 0 : 1 + Math.floor(luck(columns + 4, place) * 4)];
        loose.within(placed(moved(x, y), spun(Math.floor(lot * 97) % 2 ? Math.PI : 0)), () => { for (const [part, points] of parts.entries()) loose.slab(slate(of(tones, place + part)), [points], -8, 8 - luck(place, part + 5) * 0.8, 2); });
    }
    for (const [index, place] of opened.entries()) {
        const [x, y] = spotOf(place, columns);
        const iron: Skin = { kind: "metal", colour: "#59646e" };
        if (index % 2) {
            loose.lathe(slate("#7d8791"), x, y, -1, eased([[0, 0], [37, 0], [36, 1.5], [0, 1.6]], [0, 0.6, 0.8, 0]), 44);
            for (let stub = 0; stub < 8; stub++) loose.ball(iron, x + Math.cos((stub / 8) * whole + 0.3) * 30, y + Math.sin((stub / 8) * whole + 0.3) * 30, 0.6, 2.6, 2.6, 1.3);
        } else {
            loose.lathe(iron, x, y, -1, eased([[0, 0], [31, 0], [30, 1.8], [27, 1.8], [26, 1], [0, 1]], [0, 0.6, 0.6, 0.4, 0.4, 0]), 44);
            for (let bar = -3; bar <= 3; bar++) for (const side of [-1, 1]) loose.box(iron, x + bar * 6.6, y + side * 9.4, 0, 3.6, Math.sqrt(1 - (bar / 4.4) ** 2) * 15, 1.6, 0.6);
        }
    }
};
const kerb = (toys: Diorama, columns: number): void => {
    const { loose } = toys;
    const [left, right] = [leftOf(columns), 1920 - leftOf(columns)];
    const [base, stripe]: Skin[] = [{ kind: "painted", colour: "#34333a" }, { kind: "painted", colour: "#b98c37" }];
    for (const y of [85.5, foot + 7.5]) {
        loose.box(base, 960, y, -6, right - left + 24, 9, 9.6, 1.6);
        for (let x = left - 2; x < right - 12; x += 41) loose.slab(stripe, [[[x + 8, y - 5], [x + 27, y - 5], [x + 19, y + 5], [x, y + 5]]], -6, 10.2, 1.4);
    }
    for (const x of [left - 6, right + 6]) {
        loose.box(base, x, (top + foot) / 2, -6, 12, foot - top + 24, 9.6, 1.6);
        for (let y = top + 8; y < foot - 16; y += 41) loose.slab(stripe, [[[x - 6.5, y + 9], [x + 6.5, y], [x + 6.5, y + 19], [x - 6.5, y + 28]]], -6, 10.2, 1.4);
    }
};

const planks = ["#664a37", "#5f4433", "#6d503c", "#59402f"];
const planked = (toys: Diorama, [left, up, right, down]: readonly [number, number, number, number], seed: number): void => {
    toys.loose.box({ kind: "wood", colour: "#33261e" }, (left + right) / 2, (up + down) / 2, -12, right - left, down - up, 9, 0);
    for (let y = up, row = 0; y < down; y += 27, row++) for (let x = left - luck(seed, row) * 170, board = 0; x < right; board++) {
        const long = 150 + luck(seed + 1, row * 7 + board) * 130;
        const [from, to] = [Math.max(left, x), Math.min(right, x + long)];
        if (to - from > 6) toys.loose.box({ kind: "wood", colour: of(planks, Math.floor(luck(seed + 2, row * 5 + board) * 4)) }, (from + to) / 2, y + 13.5, -8, to - from - 1.4, 25.7, 8 - luck(seed + 3, row * 3 + board), 1.3);
        x += long;
    }
};
const archWindow = (): Mould =>
    model("fuse window", (mould) => {
        mould.box({ kind: "clay", colour: "#1d232d" }, 0, 0, 34, 128, 4, 90, 1);
        for (let pane = 0; pane < 15; pane++) mould.box({ kind: "glow", colour: of(["#6d8fc4", "#7c9dcf", "#5f80b5"], pane * 2 + (pane % 4)), glow: 0.16 }, ((pane % 5) - 2) * 24.6, 1.6, 40 + Math.floor(pane / 5) * 27, 21.6, 2, 24, 0.6);
        mould.box(slate("#857a6b"), 0, 3, 27, 146, 13, 8, 1.8);
        for (const side of [-1, 1]) mould.box(slate("#93513f"), side * 69, 2, 35, 11, 7, 90, 1.4);
    });
const layWalls = (toys: Diorama, columns: number): void => {
    const { loose } = toys;
    const { wall, edge, bank } = quays[columns];
    const bricks = ["#7a4437", "#6e3c31", "#834b3c", "#74402f"];
    panelling(toys, "bricks", -8, wall + 24, 77, 0, 116, { size: 14, tones: bricks, grout: "#4c342d", seed: 4 });
    for (const x of [92, 318, 590, 1105, 1322, 1560]) if (x < wall - 60) toys.copy(archWindow(), moved(x, 77));
    paving(toys, "blocks", [wall + 20, -20, edge - 9, 1100], { size: 27, tones: ["#707782", "#666d78", "#7a818b"], grout: "#454b55", seed: 6, z: -0.6 });
    for (let y = -20, stone = 0; y < 1100; stone++) {
        const long = 58 + luck(stone, 8) * 40;
        loose.box(slate(of(["#838a94", "#78808b", "#8c929b"], stone)), edge - 4.5, y + long / 2, -26, 12, long - 1.6, 27, 2);
        y += long;
    }
    for (const [from, to] of [[77, gate.from], [gate.to, 1110]]) {
        loose.box(slate("#6b3b30"), wall + 11, (from + to) / 2, -4, 20, to - from, 60, 1);
        for (let y = to - 1, stone = 0; y > from; y -= 45, stone++) loose.box(slate(of(["#8d8374", "#827869", "#978c7c"], stone + (to > 800 ? 1 : 0))), wall + 11, Math.max(from + 4, y - 22), 55, 27, Math.min(43.6, y - from), 7, 2.2);
        for (let course = 0; course < 5; course++) for (const side of [-1, 1]) loose.box(slate(of(bricks, course * 2 + side + 1)), wall + 11 + side * (course % 2 ? 7 : 4) - (course % 2 ? side * 4 : 0), to - 1, course * 11, course % 2 ? 7 : 12, 4, 9.8, 1.2);
    }
    const iron: Skin = { kind: "painted", colour: "#50656f" };
    for (const y of [gate.from + 4, gate.to - 4]) loose.box(iron, wall + 11, y, 0, 30, 9, 66, 2);
    loose.box(slate("#6d7079"), wall + 11, (gate.from + gate.to) / 2, -8, 23, gate.to - gate.from - 8, 8, 1);
    const slides = wall + (columns < 21 ? -6 : 25);
    for (const [side, y] of [[-1, gate.from - 98], [1, gate.to + 98]] as const) {
        loose.box({ kind: "metal", colour: "#7e8991" }, slides, (gate.from + gate.to) / 2 + side * 156, 0, 3, 490, 1.4, 0.4);
        loose.box({ kind: "painted", colour: "#5c7a62" }, slides, y, 2, 9, 196, 74, 2);
        for (const strap of [-84, -28, 28, 84]) { loose.box(iron, slides, y + strap, 10, 10.4, 9, 67, 1.6); loose.ball({ kind: "metal", colour: "#99a3aa" }, slides, y + strap, 77.4, 3, 3, 1.6); }
    }

    loose.box({ kind: "water", colour: "#2b4a68" }, (edge + bank) / 2 + 4, 540, -30, bank - edge + 20, 1300, 8, 0);
    const middle = (edge + Math.min(bank, 1920)) / 2;
    const broad = Math.min(27, (Math.min(bank, 1920) - edge) * 0.36);
    const [moon, sea] = [colourOf("#c3d3ef"), colourOf("#3d5f83")];
    const ripple = (x: number, y: number, half: number, away: number) => glint(toys, [middle + x, y, -21.4], half, blend(moon, sea, away), 0.14 * (1 - away), 1 + luck(y, 3));
    for (let row = -6; row <= 6; row++) ripple((luck(row + 9, 21) - 0.5) * (4 + Math.abs(row) * 2.4), moonAt + row * broad * (row > 0 ? 0.19 : 0.15), Math.sqrt(1 - (row / 7) ** 2) * broad * (0.62 + 0.44 * luck(row + 9, 22)), 0.05 + 0.3 * luck(row + 9, 23));
    for (let dash = 0; dash < 96; dash++) {
        const [away, off] = [((dash * 0.618) % 1) ** 1.7, ((dash * 0.414) % 1) * 2 - 1];
        ripple(off * broad * (1.25 - 0.5 * away), moonAt + (dash % 2 ? 1 : -0.8) * (broad * 0.7 + away * 330), (2 + 8 * luck(dash, 23)) * (1.15 - away) * (1.25 - Math.abs(off)), 0.2 + 0.72 * away + 0.1 * luck(dash, 9));
    }
    if (bank > 1920) return;
    loose.box(slate("#565d69"), bank + 90, 540, -30, 180, 1300, 28, 1.4);
    loose.box(slate("#7b828c"), bank + 4, 540, -30, 9, 1300, 30, 2);
    const isBroad = columns === 13;
    const size = isBroad ? 1.5 : 1.16;
    const across = bank + (isBroad ? 32 : 10) + 27 * size;
    if (isBroad) {
        paving(toys, "cobbles", [bank + 9, -20, bank + 45, 1100], { size: 12, tones: ["#6b7280", "#606774", "#757c89"], grout: "#3f4550", seed: 8, z: -1.4 });
        for (const y of [190, 470, 760, 1010]) { toys.put(streetLamp(1), bank + 17, y, { size: 0.62, z: -1, tint: "#3c4a52" }); toys.light([bank + 14, y + 6, 58], 190, "#ffb765", 1.5); }
        for (const [place, y] of [330, 610, 890].entries()) toys.put(tree(place), bank + 17, y, { size: 0.86, z: -1, tint: of(["#4f7d58", "#5d8a55", "#456f58"], place) });
    }
    for (let y = 148 * size - 60, house = 0; y < 1180; house++) {
        toys.put(townHouse([0, 5, 2, 1, 4, 5, 0, 3][house % 8], true), across + luck(house, 3) * 5, y, { size, z: -2, tint: of(["#8f4c3b", "#7d4236", "#9a5a44", "#86604a"], house), other: of(["#5f8a78", "#4a5a5c", "#57806f"], house) });
        y += (80 + luck(house, 4) * 12) * size;
    }
};

const beans = (): Mould => model("fuse beans", (mould) => { for (let bean = 0; bean < 24; bean++) { const far = Math.sqrt((bean + 0.5) / 24) * 15; mould.within(placed(moved(Math.cos(bean * 2.4) * far, Math.sin(bean * 2.4) * far, 1.4 + luck(bean, 3) * 1.6), spun(bean * 1.9)), () => mould.blob({ kind: "enamel", colour: of(roasted, bean) }, 0, 0, 0, 3.9, 2.7, 2.1, 0, 0, 1, 9)); } });
const hill = (toys: Diorama, x: number, y: number, wide: number, deep: number, high: number): void => {
    toys.mound({ kind: "clay", colour: "#3f281b" }, x, y, wide, deep, high, 0.09);
    const count = Math.round((wide * deep) / 78);
    for (let heap = 0; heap < count; heap++) {
        const [turn, far] = [heap * 2.4, Math.sqrt((heap + 0.5) / count) * 1.04];
        const [atX, atY] = [x + Math.cos(turn) * far * wide, y + Math.sin(turn) * far * deep];
        const [here, right, below] = [[0, 0], [4, 0], [0, 4]].map(([across, down]) => toys.heightAt(atX + across, atY + down));
        if (atX > -14) toys.copy(beans(), placed(moved(atX, atY, here), spun(Math.atan((below - here) / 4), 0), spun(-Math.atan((right - here) / 4), 1), spun(heap)));
    }
    toys.copy(gardenTool(2), placed(moved(x + wide * 0.16, y + deep * 0.1, toys.heightAt(x + wide * 0.16, y + deep * 0.1) - 13), spun(-0.38, 1), spun(0.2, 0), sized(1.75)), "#8b97a1");
};
const carpets = (toys: Diorama, x: number, y: number, layers: readonly number[]): void => {
    let roll = 0;
    for (const [level, count] of layers.entries()) for (let place = 0; place < count; place++, roll++) toys.copy(carpetRoll(roll * 2 + level, 128), placed(moved(x + (place - (count - 1) / 2) * 31, y - 66 + (luck(roll, 2) - 0.5) * 13, level * 26.4), spun(front)));
};
const nook = (toys: Diorama, x: number, y: number, isSmall: boolean): void => {
    const size = isSmall ? 0.98 : 1.42;
    const board = table(isSmall ? 1 : 0);
    toys.put(rug(isSmall ? 1 : 0), x, y + 22, { size: isSmall ? 0.62 : 2, tint: "#6d3f3a", other: "#b99a62" });
    toys.put(board, x, y, { size, tint: "#8d5f3c" });
    const z = measureOf(board)[1] * size * 0.8;
    const on = (mould: Mould, [across, down]: Flat, own: number, tint: string, turn = 0) => toys.put(mould, x + across, y + down, { z, size: own, tint, turn, other: "#d9b36a" });
    if (isSmall) { on(radio(0), [-13, -8], 0.9, "#8a5a38", 0.1); on(lamp(0), [17, -6], 1.05, "#4c6b52", 0.2); on(sandwich(), [2, 12], 0.8, "#ffffff", 0.3); }
    else {
        on(radio(0), [-46, -8], 1.45, "#8a5a38", 0.08);
        on(lamp(0), [50, -10], 1.7, "#4c6b52", 0.25);
        toys.loose.box({ kind: "paper", colour: "#c4b189" }, x + 10, y + 8, z, 40, 27, 0.8, 0.3);
        on(sandwich(), [10, 8], 1.15, "#ffffff", 0.35);
        on(cup(0), [-17, 14], 1.5, "#a8573f");
    }
    toys.light([x + (isSmall ? 14 : 34), y + 14, z + 52], isSmall ? 170 : 250, "#ffb765", 1.7);
    toys.put(stool(0), x - (isSmall ? 6 : 34), y + (isSmall ? 50 : 74), { size: isSmall ? 1.2 : 1.8, tint: "#8d5f3c" });
    toys.put(hat("cap"), x - (isSmall ? 6 : 34), y + (isSmall ? 50 : 74), { size: isSmall ? 1.25 : 1.8, z: measureOf(stool(0))[1] * (isSmall ? 0.96 : 1.44), turn: front - 0.5, tint: "#3f5277" });
};
const chests = (toys: Diorama, x: number, y: number, size: number, kinds: readonly number[]): void => {
    for (const [place, kind] of kinds.entries()) toys.copy(goods(kind), placed(moved(x + (place - (kinds.length - 1) / 2) * 86 * size, y, 0), spun((luck(x, place) - 0.5) * 0.16), sized(size)));
};
const sacksLaid = (toys: Diorama, x: number, y: number, count: number): void => {
    for (let place = 0; place < count; place++) sackLaid(toys.loose, { at: [x + [-27, 28, 2, -4][place % 4], y + [2, 0, -3, 22][place % 4], place === 2 ? 15 : 0], size: [27, 15, 8], turn: (luck(x, place) - 0.5) * 0.6, tone: of(["#b8996a", "#c4a676", "#ad8d5f"], place), band: "#7d4a34" }, x + place);
};

const margins: Record<number, (toys: Diorama) => void> = {
    13: (toys) => {
        carpets(toys, 142, 316, [7, 6, 5]);
        chests(toys, 330, 170, 0.92, [16, 17]);
        chests(toys, 344, 262, 0.8, [17]);
        nook(toys, 168, 520, false);
        toys.put(coatStand(0), 330, 470, { size: 1.45, tint: "#6b4a30" });
        hill(toys, 122, 880, 138, 88, 72);
        toys.copy(forkLift(), placed(moved(302, 700), spun(-0.14), sized(1.06)), "#b58735");
        sacksLaid(toys, 340, 900, 4);
        toys.put(cat(1, "sleep"), 338, 896, { size: 1.5, z: 30 });
        toys.put(coil(0), 330, 820, { size: 1.3 });
        toys.copy(platformScales(), moved(1548, 246));
        chests(toys, 1540, 838, 0.8, [16]);
        toys.copy(sackBarrow(), placed(moved(1540, 960), spun(-0.2)));
    },
    17: (toys) => {
        carpets(toys, 118, 314, [6, 5, 4]);
        nook(toys, 122, 500, false);
        toys.put(coatStand(0), 200, 408, { size: 1.2, tint: "#6b4a30" });
        sacksLaid(toys, 112, 694, 3);
        toys.put(cat(1, "sleep"), 112, 690, { size: 1.5, z: 30 });
        hill(toys, 104, 880, 122, 84, 66);
        toys.put(coil(0), 210, 742, { size: 1.15 });
    },
    21: (toys) => {
        carpets(toys, 43, 306, [2, 1]);
        chests(toys, 42, 404, 0.8, [17]);
        nook(toys, 43, 540, true);
        chests(toys, 43, 712, 0.86, [4]);
        hill(toys, 14, 900, 58, 74, 46);
    },
};
const moonlight = (toys: Diorama, columns: number): void => {
    const { wall } = quays[columns];
    const print = toys.print(-14, 5);
    const beam = print.createLinearGradient(wall + 24, 0, wall - 760, 0);
    beam.addColorStop(0, "rgb(186 203 232 / 0.6)");
    beam.addColorStop(0.45, "rgb(178 196 228 / 0.28)");
    beam.addColorStop(1, "rgb(178 196 228 / 0)");
    print.filter = `blur(${11 * toys.dense}px)`;
    print.fillStyle = beam;
    print.beginPath();
    for (const [x, y] of [[wall + 60, gate.from + 12], [wall - 780, gate.from + 150], [wall - 780, gate.to + 210], [wall + 60, gate.to - 8]]) print.lineTo(x, y);
    print.fill();
    print.filter = "none";
};
const layHall = (toys: Diorama, store: Store): void => {
    const { columns } = store;
    const { wall, edge } = quays[columns];
    const left = leftOf(columns);
    lit(toys, columns);
    planked(toys, [-10, 70, left - 6, 1090], 2);
    planked(toys, [left - 6, foot + 6, wall + 2, 1090], 5);
    if (1926 - left < wall) planked(toys, [1926 - left, 70, wall + 2, foot + 6], 8);
    layField(toys, store);
    kerb(toys, columns);
    moonlight(toys, columns);
    layWalls(toys, columns);
    for (const y of [214, 800, 958]) toys.put(bollard(), edge - 17, y, { size: 0.9 });
    toys.copy(quayCrane(edge > 1800 ? 34 : 62), moved(edge - 20, craneAt));
    if (columns < 21) {
        toys.put(lamp(3), wall - 20, gate.from + 16, { size: 1.5, tint: "#8f3f2f" });
        toys.light([wall - 22, gate.from + 30, 26], 130, "#ffb765", 1.6);
    }
    const barge = bargeAt(columns);
    cord(toys.loose, [[edge - 17, 800, 9], [edge - 2, 790, 2], [edge + 10, 760, -14], [barge[0] - 14, barge[1] + 100, -8]], 1.5);
    margins[columns](toys);
};
const craneAt = 306;
const bargeAt = (columns: number): Flat => [quays[columns].edge + 31, 590];

const flicker = 210;
const drawLife = (context: Paint, columns: number, now: number): void => {
    const { edge } = quays[columns];
    const [bargeX, bargeY] = bargeAt(columns);
    context.save();
    context.translate(bargeX + Math.sin(now / 1900) * 1.6, bargeY + 15 + Math.sin(now / 2700) * 1.2);
    context.rotate(Math.sin(now / 2300) * 0.011);
    drawToy(context, "fuse barge", 0, 0, [96, 320, 14, 8], (toys) => toys.copy(cargoBarge(), spun(-front), "#4b6660"));
    context.restore();
    const reach = edge > 1800 ? 34 : 62;
    context.save();
    context.translate(edge - 20 + reach + 4, craneAt - 103);
    context.rotate(Math.sin(now / 1150) * 0.075 + Math.sin(now / 1870) * 0.03);
    drawToy(context, "fuse load", 0, 0, [64, 142, -58], (toys) => toys.copy(slungLoad(62), placed(moved(0, 0, -98), sized(0.62))), { floats: true });
    context.restore();
    const [ratX, ratY, size] = columns === 13 ? [142, 288, 1.5] : columns === 17 ? [118, 286, 1.4] : [43, 286, 1.02];
    const level = columns === 21 ? 26.4 + 14 : 52.8 + 14;
    const beat = Math.floor(now / flicker) % 26;
    const phase = beat < 15 ? beat % 3 : 0;
    const laid = (own: number) => (toys: Diorama) => { toys.copy(rat(own), placed(sized(size), spun(front - 0.16)), "#ffffff"); toys.copy(sandwich(), placed(sized(size), moved(4.4, 29, 11 + [0, -0.8, -0.3][own]), spun(-0.5, 0), spun(Math.PI + 0.1), sized(0.86))); };
    const kind = (own: number) => ({ key: `fuse rat ${own} ${size}`, box: [120 * size, 120 * size, 13 * size] as const, build: laid(own) });
    const shown = kind(phase);
    drawToy(context, shown.key, ratX, ratY - level * 0.75, shown.box, shown.build, { others: () => [0, 1, 2].map(kind) });
    for (const [index, [x, y]] of lamps[columns].entries()) {
        context.globalAlpha = 0.34;
        drawGlow(context, x + Math.sin(now / 1500 + index * 2.1) * 34, y + Math.cos(now / 2100 + index * 1.3) * 15, 280, "#ffc983");
    }
    context.globalAlpha = 1;
};

const splinters = ["#cf9355", "#9a6036"].map((colour, kind) => flatToy(`crate splinter ${kind}`, [36, 14], (mould) => mould.box({ kind: "wood", colour }, 0, 0, 0, 28, 7, 5, 2)));
export const drawSplinter = (context: Paint, kind: number, x: number, y: number, turn: number, size: number): boolean => showToy(context, splinters[kind], x, y, { turn, size });

export const drawStore = (context: Paint, store: Store, crates: string, now: number): boolean => {
    const { columns } = store;
    if (!drawToyLayer(context, "fuseHall", `${columns}`, (toys) => layHall(toys, store), night)) return false;
    inMood(night, () => drawLife(context, columns, now));
    drawToyLayer(context, "fuseGoods", crates, (toys) => layGoods(toys, store, crates), night);
    keepToys(context, splinters, 1, true);
    return true;
};

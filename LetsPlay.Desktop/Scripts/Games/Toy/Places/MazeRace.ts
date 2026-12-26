import type { Point, Rectangle } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import type { Corner } from "../../Outline.ts";
import { outlinesOf, traceSoft } from "../../Outline.ts";
import { alpha, colours, drawGlow, drawStill, strokeGlow } from "../../Theme.ts";
import type { Diorama, Rect, View } from "../Diorama.ts";
import { colourOf, blend, froth, smooth } from "../Isle.ts";
import { blackShip, bowlFire, bullHorns, coolRod, cypress, doubleAxe, emberCrack, fireball, firePhases, fireStand, frescoWing, hotRod, layLabyrinth, lizard, lizardPhases, minotaur, oliveTree, palaceGate, pithos, roofTile } from "../Knossos.ts";
import { paving } from "../Indoors.ts";
import { flicker, lightUp } from "../Light.ts";
import { torch } from "../IsleModels.ts";
import { bush, tuft } from "../Models.ts";
import type { Flat, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { cord, of } from "../Outdoors.ts";
import { evened, grownLoop, nested, Outlines } from "../Outlines.ts";
import { facade, fieldstone, flagstone, lanterns, luck, sunk, whole } from "../Props.ts";
import { amphora } from "../Rome.ts";
import { yarnBall } from "../Sewing.ts";
import { starfish } from "../Seaside.ts";
import type { Mood } from "../Stage.ts";
import { boardCamera } from "../Stage.ts";
import type { Build, Wanted } from "../Toys.ts";
import { drawToy, drawToyLayer, inMood } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
interface Labyrinth {
    key: string;
    walls: readonly Rectangle[];
    entry: number;
    exit: number;
}

const sundown: Partial<Mood> = { lamp: [-0.68, -0.36, 0.64], tint: [1.16, 0.95, 0.76], dome: [0.31, 0.33, 0.47], front: 2.4, contrast: 1.12, richness: 1.06, pool: [960, 560, 1300, 0.26] };
const [left, top, right, bottom, cell, half] = [141, 72, 1779, 1008, 78, 8];
const finish = right + half;
const high = 7.4;
const hall = [left + cell * 7 + half, top, right - cell * 7 - half, bottom + half] as const;

const cutAt = (from: number, to: number, first: number): number[] => [from, ...Array.from({ length: 44 }, (_, line) => first + (line >> 1) * cell + (line % 2 ? half : -half)).filter((line) => line > from + 1 && line < to - 1), to];
const outlineOf = (walls: readonly Rectangle[]): Corner[][] => {
    const cells = new Map<string, Corner[]>();
    for (const { x, y, width, height } of walls) {
        const isAcross = width > height;
        const lines = isAcross ? cutAt(x, x + width, left) : cutAt(y, y + height, top);
        lines.slice(1).forEach((to, place) => {
            const [x0, y0, x1, y1] = isAcross ? [lines[place], y, to, y + height] : [x, lines[place], x + width, to];
            cells.set(`${x0} ${y0} ${x1} ${y1}`, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
        });
    }
    return outlinesOf([...cells.values()]);
};
const softened = (loop: readonly Corner[], reach: number): Flat[] => {
    const path = new Outlines();
    traceSoft(path, loop, reach);
    return [...path.loops[0].spots];
};

const layWalls = (toys: Diorama, walls: readonly Rectangle[]): void => {
    for (const [outer, ...holes] of nested(evened(outlineOf(walls).map((loop) => softened(sunk(loop, high - 2.2), 7))))) {
        toys.loose.slab({ kind: "glow", colour: "#e23408", glow: 0.17 }, [outer, ...holes], -0.4, high, 1.4);
        toys.loose.slab({ kind: "stone", colour: "#4a211b" }, [grownLoop(outer, -2.6), ...holes.map((hole) => grownLoop(hole, 2.6).toReversed())], high - 2, 2.6, 1.1);
    }
    for (const [at, { x, y, width, height }] of walls.entries()) {
        const isAcross = width > height;
        for (let far = 18, long = Math.max(width, height) - 14; far < long; far += 27 + 13 * luck(at, far)) toys.copy(emberCrack(Math.floor(luck(at + 3, far) * 7.99)), placed(moved(x + (isAcross ? far : half), y + (isAcross ? half : far), high + 0.6), spun(isAcross ? 0 : Math.PI / 2)));
    }
};

const quay = 206;
const shoreAt = (y: number, entry: number): number => { const land = smooth(quay + 44, quay + 4, Math.abs(y - entry)); return (31 + 9 * Math.sin(y / 63 + 1.4) + 5 * Math.sin(y / 24)) * (1 - land) + 20 * land; };
const laySea = (toys: Diorama, entry: number): void => {
    const { loose } = toys;
    const tones = ["#27607f", "#2f7892", "#58a5a4", "#a9c3a0"].map(colourOf);
    loose.wear({ kind: "sea", colour: "#ffffff" });
    loose.weave(13, 150, (column, row) => {
        const y = -40 + row * 8;
        const [share, shore] = [column / 12, shoreAt(y, entry) + 3];
        const at = Math.min(2.999, clamp((share * (shore + 70) - 34) / 26, 0, 2.999));
        loose.dye(blend(tones[Math.floor(at)], tones[Math.floor(at) + 1], at % 1));
        loose.corner(-70 + share * (shore + 70), y, 0.7, 0, 0, 1);
    });
    const line = (out: number) => Array.from({ length: 190 }, (_, step): Flat => { const y = -30 + step * 6; return [shoreAt(y, entry) + out + 1.6 * Math.sin(y / 9), y]; });
    froth(loose, line(2), 0.6, 2.2, (_, __, y) => 2.4 + 1.2 * Math.sin(y / 31));
    froth(loose, line(-11), 0.7, 1, (_, __, y) => Math.max(0.2, 1.5 * Math.sin(y / 41 + 2)));
};

interface Group { high: number; lay: (y: number) => void }
const dealt = (groups: readonly Group[], ranges: readonly (readonly [from: number, to: number])[]): void => {
    const homes = ranges.map(([from, to]) => ({ from, room: to - from, held: [] as Group[] }));
    for (const group of groups) {
        const home = homes.filter(({ room }) => room >= group.high).sort((one, other) => other.room - one.room)[0];
        if (!home) continue;
        home.held.push(group);
        home.room -= group.high;
    }
    for (const { from, room, held } of homes) {
        const gap = room / (held.length + 1);
        held.reduce((y, { high: tall, lay }) => { lay(y + tall / 2); return y + tall + gap; }, from + gap);
    }
};

const sunny = 66;
const isLow = (entry: number): boolean => entry > 540;
const sunnyAt = (entry: number): number => entry + (isLow(entry) ? -1 : 1) * (quay + 46);
const baskAt: readonly Flat[] = [[112, 10], [74, 18], [94, -16], [62, -18]];
const reds = ["#c98a5c", "#b87a50", "#d6a070", "#c07c58"];
const layLanding = (toys: Diorama, entry: number): void => {
    const { loose } = toys;
    paving(toys, "flags", [32, Math.max(-20, entry - quay), left - half, Math.min(1100, entry + quay)], { size: 25, seed: 21, tones: ["#b89c74", "#ab8f69", "#c4a981", "#b2966f"], grout: "#7d6244", z: -2.4 });
    for (let kerb = 0; kerb < 11; kerb++) loose.box({ kind: "stone", colour: of(["#cbb189", "#bda27a", "#d4bc96"], kerb * 2) }, 26 + luck(23, kerb), entry - quay + 19 + kerb * 37.4, -4, 13, 36, 8.6 + luck(25, kerb), 1.8);
    for (const up of [-1, 1]) {
        loose.post({ kind: "wood", colour: "#7a5a40" }, 27, entry + up * (quay - 24), -2, 4.2, 19, 1.6);
        cord(loose, [0, 1, 2, 3, 4, 5, 6].map((step) => [27 + 5.4 * Math.sin(step * 1.6), entry + up * (quay - 24) + 5.4 * Math.cos(step * 1.6), 9 + step * 0.8]), 1.5);
        for (let slab = 0; slab < 6; slab++) toys.copy(flagstone(slab + up), placed(moved(44 + slab * 16 + 6 * luck(3, slab), entry + up * (quay + 8 + 16 * luck(5, slab + up)), -1.4), spun(slab), sized(0.7 + 0.3 * luck(7, slab))), "#b0966f");
    }
    layLabyrinth(toys, 78, entry);
    toys.put(yarnBall(1), 113, entry - 56, { size: 0.74, tint: "#8a2f3c" });
    cord(loose, [[113, entry - 46, 1.4], [121, entry - 38, 1.4], [117, entry - 30, 1.4], [125, entry - 25, 1.4], [134, entry - 31, 7]], 1.3, { kind: "cloth", colour: "#94333f" });
    const stones = (y: number, from: number, count: number, wide = 44) => { for (let stone = 0; stone < count; stone++) toys.put(fieldstone(stone + from), 66 + (luck(from, stone) - 0.3) * wide * 1.4, y + (luck(from + 1, stone) - 0.5) * 34, { size: 0.45 + 0.7 * luck(from + 2, stone), tint: of(["#a8987e", "#8f8270", "#bcae92"], stone), turn: stone }); };
    const herbs = (y: number, from: number, count: number) => { for (let herb = 0; herb < count; herb++) toys.put(tuft(), 52 + 76 * luck(from, herb), y + (luck(from + 1, herb) - 0.5) * 74, { size: 0.8 + 0.6 * luck(from + 2, herb), tint: of(["#9a9a58", "#83904f", "#b0a566"], herb), turn: herb }); };
    dealt([
        { high: 150, lay: (y) => {
            toys.put(blackShip(), 44, y + 26, { size: 1.02, turn: -0.09, z: 0 });
            cord(loose, [[104, y + 16, 34], [118, y + 34, 12], [122, y + 58, 5]], 1.5);
            loose.post({ kind: "wood", colour: "#8a6040" }, 122, y + 60, -2, 3, 15, 1.4);
            herbs(y - 58, 31, 8);
        } },
        { high: 158, lay: (y) => {
            toys.put(oliveTree(0), 74, y + 46, { size: 0.98, tint: "#a3ad8c" });
            toys.put(pithos(0), 108, y + 72, { size: 0.72, tint: reds[0] });
            toys.put(amphora(1), 48, y + 74, { size: 0.86, tint: reds[2], turn: 0.4 });
            herbs(y + 50, 41, 9);
        } },
        { high: 104, lay: (y) => {
            toys.put(pithos(2), 110, y + 6, { size: 0.94, tint: reds[1] });
            toys.put(pithos(1), 72, y + 18, { size: 0.9, tint: reds[2] });
            toys.put(pithos(0), 106, y + 46, { size: 0.76, tint: reds[3] });
            stones(y + 30, 51, 5, 30);
        } },
        { high: 132, lay: (y) => {
            toys.put(oliveTree(1), 80, y + 44, { size: 0.8, tint: "#93a07c", turn: 0.2 });
            stones(y + 50, 61, 6);
            herbs(y + 34, 63, 8);
        } },
        { high: 74, lay: (y) => {
            for (const [at, x, down] of [[0, 62, 6], [2, 84, -6], [1, 106, 12]] as const) toys.put(amphora(at), x, y + down, { size: 1.05, tint: reds[at], turn: at });
            herbs(y, 71, 9);
        } },
        { high: 66, lay: (y) => { toys.put(bush(1), 96, y + 10, { size: 1, tint: "#8d9a5e" }); stones(y + 4, 81, 7); } },
        { high: 60, lay: (y) => { stones(y, 91, 6); herbs(y, 93, 10); } },
        { high: 50, lay: (y) => herbs(y, 101, 12) },
            ], [[78, entry - quay - 14 - (isLow(entry) ? sunny : 0)], [entry + quay + 14 + (isLow(entry) ? 0 : sunny), 1014]]);
    const home = sunnyAt(entry);
    for (const [at, [x, y]] of baskAt.entries()) toys.copy(fieldstone(at + 1), placed(moved(x, home + y, -1.5), spun(at * 1.3), sized(1.5 - 0.2 * at, 1.2 + 0.1 * at, 0.55)), of(["#c2ab86", "#ad9873", "#cbb692"], at));
    herbs(home, 141, 6);
    for (let shell = 0; shell < 9; shell++) {
        const y = 90 + shell * 108 + 60 * luck(143, shell);
        if (Math.abs(y - entry) > quay + 30) toys.put(starfish(shell), shoreAt(y, entry) + 10 + 9 * luck(145, shell), y, { size: 0.24 + 0.12 * luck(147, shell), tint: of(["#d9764e", "#e3b58a", "#c9596a"], shell), turn: shell });
    }
};

const [courtX, sleeperX] = [1879, 1877];
const layPalace = (toys: Diorama, exit: number): void => {
    toys.put(palaceGate(), courtX, exit + 34, { size: 0.98 });
    toys.light([courtX, exit + 34, 34], 90, "#ffb066", 0.5);
    for (const stand of standsOf(exit)) {
        toys.put(fireStand(), stand.x, stand.y, { size: 0.92 });
        toys.light([stand.x, stand.y + 8, 50], 170, "#ff9a4a", 1);
    }
    const jars = (y: number, all: readonly (readonly [kind: number, x: number, down: number, size: number])[]) => { for (const [kind, x, down, size] of all) toys.put(pithos(kind), x, y + down, { size, tint: of(reds, kind + Math.round(x)) }); };
    const trees = (y: number, all: readonly (readonly [kind: number, x: number, down: number, size: number])[]) => { for (const [kind, x, down, size] of all) toys.put(cypress(kind), x, y + down, { size, tint: of(["#58804c", "#4b7348", "#678c50"], kind + Math.round(x)) }); };
    const [above, below] = [exit - 92, exit + 78 + sleeperHigh];
    dealt([
        { high: 128, lay: (y) => { toys.put(frescoWing(0), 1892, y + 56, { size: 0.98 }); trees(y + 62, [[1, 1852, 6, 0.62]]); jars(y + 62, [[0, 1904, 4, 0.6]]); } },
        { high: 146, lay: (y) => { toys.put(frescoWing(1), 1892, y + 58, { size: 0.98 }); trees(y + 66, [[2, 1910, 6, 0.58]]); } },
        { high: 96, lay: (y) => { toys.put(doubleAxe(), 1864, y + 40, { size: 1 }); trees(y + 36, [[0, 1902, 0, 0.94]]); } },
        { high: 84, lay: (y) => jars(y + 24, [[2, 1862, 0, 0.92], [1, 1900, 10, 0.9]]) },
        { high: 92, lay: (y) => trees(y + 36, [[1, 1856, 0, 1.02], [2, 1884, 10, 1.1], [0, 1910, -4, 0.86]]) },
        { high: 128, lay: (y) => { toys.put(frescoWing(0), 1896, y + 56, { size: 0.98 }); jars(y + 60, [[1, 1856, 8, 0.56], [2, 1886, 12, 0.5]]); } },
        { high: 96, lay: (y) => { toys.put(doubleAxe(), 1896, y + 40, { size: 0.94 }); trees(y + 36, [[2, 1858, 4, 0.88]]); } },
        { high: 74, lay: (y) => { toys.put(bullHorns(), 1880, y + 24, { size: 1.5, tint: "#e6d3ae" }); } },
        { high: 60, lay: (y) => { for (const [at, x] of [1856, 1880, 1904].entries()) toys.put(amphora(at), x, y + 14 + (at % 2) * 8, { size: 1, tint: of(reds, at), turn: at }); } },
    ], isBelow(exit) ? [[76, above], [below, 1024]] : [[76, above - sleeperHigh], [exit + 78, 1024]]);
};
const sleeperHigh = 76;
const isBelow = (exit: number): boolean => exit < 860;
const standsOf = (exit: number): readonly Point[] => [{ x: 1849, y: exit + 62 }, { x: 1909, y: exit + 62 }];
const sleeperAt = (exit: number): number => (isBelow(exit) ? exit + 114 : exit - 126);

const layBorders = (toys: Diorama): void => {
    for (let herb = 0; herb < 11; herb++) toys.put(tuft(), 143 + 9 * (luck(131, herb) - 0.5), herb < 5 ? 8 + herb * 12 : 962 + herb * 12, { size: 1.2 + 0.5 * luck(133, herb), tint: of(["#9a9a58", "#83904f", "#b0a566"], herb), turn: herb });
    for (let place = 0; place < 46; place++) {
        const [x, isUp] = [150 + place * 36 + 22 * luck(111, place), luck(113, place) < 0.42];
        if (isUp) toys.put(cypress(place), x, 50 + 12 * luck(115, place), { size: 0.62 + 0.3 * luck(117, place), tint: of(["#5d8049", "#50744a", "#6d8c50"], place) });
        else toys.put(bush(place % 4), x, 54 + 8 * luck(115, place), { size: 0.56 + 0.4 * luck(117, place), tint: of(["#8d9558", "#77874f", "#a0a062"], place), turn: place });
    }
    for (let place = 0; place < 60; place++) {
        const [x, y] = [150 + place * 28 + 20 * luck(121, place), 1046 + 26 * luck(123, place)];
        if (place % 5 === 0) toys.put(bush(place % 4), x, y + 8, { size: 0.6 + 0.4 * luck(125, place), tint: of(["#8d9558", "#77874f", "#a0a062"], place), turn: place });
        else if (place % 5 === 3) toys.put(fieldstone(place), x, y, { size: 0.7 + 0.7 * luck(125, place), tint: of(["#a8987e", "#8f8270", "#bcae92"], place), turn: place });
        else toys.put(tuft(), x, y, { size: 0.9 + 0.7 * luck(125, place), tint: of(["#9a9a58", "#83904f", "#b0a566"], place), turn: place });
    }
};

const layCrete = ({ walls, entry, exit }: Labyrinth): Build => (toys) => {
    const { loose } = toys;
    toys.top = 110;
    toys.blades = 6;
    loose.box({ kind: "sand", colour: "#a08a60" }, 960, 540, -20, 2240, 1400, 12, 2);
    for (const y of [-60, 1138]) loose.box({ kind: "grass", colour: "#8f8a52" }, 1050, y, -14, 1826, 244, 12, 2);
    loose.box({ kind: "sand", colour: "#c2a47a" }, 30, 540, -13, 226, 1400, 12.4, 0);
    laySea(toys, entry);
    for (const [from, to, seed, tones, grout] of [
        [left - half, hall[0] - 2 * half, 3, ["#a48b69", "#9b8262", "#ab9270", "#a08766"], "#8f7758"],
        [hall[0] - 2 * half, hall[2] + 2 * half, 8, ["#9d8767", "#947e5f", "#a48e6d", "#998361"], "#887254"],
        [hall[2] + 2 * half, finish, 14, ["#a58a69", "#9c8160", "#ac9170", "#a18665"], "#8f7657"],
    ] as const) paving(toys, "flags", [from, top - half, to, bottom + half], { size: 39, seed, tones, grout, z: -3.4 });
    paving(toys, "flags", [finish + 48, -20, 1960, 1100], { size: 28, seed: 5, tones: ["#c9ad82", "#bda077", "#d3b88e"], grout: "#85694a", z: -3.4 });
    for (let row = 0; row < 45; row++) for (const odd of [0, 1]) loose.box({ kind: "stone", colour: odd ? "#443639" : "#eadbbd" }, finish + ((row + odd) % 2) * 24 + 12, row * 24 + 12, -5, 23.4, 23.4, 5.6, 1.2);
    layWalls(toys, walls);
    layLanding(toys, entry);
    layPalace(toys, exit);
    layBorders(toys);
    lanterns(toys, [[74, 178], [40, 452], [112, 640], [36, 846], [1888, 118], [1896, 470], [1886, 800]], { lights: [torch] });
};

const pitch = 0.16;
const [eave, middle] = [20, (hall[0] + hall[2]) / 2];
const ember = ["#7c4838", "#553031", "#3b2630", "#2f212d", "#291d2a"].map(colourOf);
const layHall: Build = (toys) => {
    const { loose } = toys;
    const [x0, y0, x1, y1] = hall;
    const [wide, deep] = [x1 - x0, y1 - y0];
    const ridge = eave + (wide / 2) * pitch;
    toys.top = ridge + 40;
    loose.box({ kind: "shadow", colour: "#ffffff" }, 960, 540, -9, 2000, 1200, 8.9, 0);
    loose.box({ kind: "stone", colour: "#b08a5e" }, middle, (y0 + y1) / 2, 0, wide, deep, eave - 1, 1.6);
    const rows = 37;
    for (const side of [-1, 1]) {
        loose.within(placed(moved(middle, 0, ridge - 3), spun(side * pitch, 1)), () => loose.box({ kind: "clay", colour: "#1d1620" }, (side * wide) / 4, (y0 + y1) / 2, -3, wide / 2 + 3, deep - 3, 2.4, 0.4));
        for (let row = 0; row < rows; row++) for (let place = 0; place < 6; place++) {
            const far = 37 + place * 43;
            const share = clamp(place * 0.78 + 0.1 + 0.6 * luck(161 + row, place + side * 9) + 0.5 * Math.sin(row * 0.37 + side * 2), 0, 4);
            const tone = blend(ember[Math.floor(share)], ember[Math.min(4, Math.floor(share) + 1)], share % 1).map((part) => Math.round(255 * part * (0.88 + 0.24 * luck(163 + row, place + side))));
            toys.copy(roofTile(), placed(moved(middle + side * (wide / 2 - far), y0 + ((row + 0.5) * deep) / rows, eave + far * pitch + 1 + 0.8 * luck(165 + row, place)), spun(side > 0 ? 0 : Math.PI), spun(pitch + 0.02, 1), sized(1, deep / rows / 25, 1)), `rgb(${tone.join(", ")})`);
        }
    }
    for (let cap = 0; cap < 22; cap++) toys.copy(roofTile(), placed(moved(middle, y0 + 21 + cap * 43, ridge + 3), spun(Math.PI / 2), sized(1, 1.5, 1.5)), of(["#4a2e36", "#402833", "#543339"], cap));
    const gable = (inset: number, foot: number, under: number): Flat[] => [[wide / 2 - inset, -foot], [inset - wide / 2, -foot], [inset - wide / 2, under - eave], [0, under - ridge], [wide / 2 - inset, under - eave]];
    facade(loose, middle, y1 - 1.6, 0, () => {
        loose.slab({ kind: "stone", colour: "#c49a68" }, [gable(0, 0, 2)], -3, 5, 1);
        loose.slab({ kind: "painted", colour: "#9c3a2c" }, [gable(6, 3, 6)], 1, 2, 0.6);
        for (let disc = -11; disc <= 11; disc++) if (Math.abs(disc) > 1) {
            loose.lathe({ kind: "stone", colour: "#dcc39a" }, disc * 22, -11, 2.4, eased([[0, 0], [6.4, 0], [6.4, 1.2], [0, 1.4]], [0, 0.4, 0.5, 0]), 22);
            loose.lathe({ kind: "painted", colour: disc % 2 ? "#33607f" : "#7c2e26" }, disc * 22, -11, 3.6, eased([[0, 0], [3.4, 0], [3.4, 0.9], [0, 1]], 0.4), 14);
        }
        for (const side of [-1, 1]) loose.slab({ kind: "metal", colour: "#dca544" }, [[[0, -26], [side * 12, -28], [side * 26, -40], [side * 31, -24], [side * 26, -8], [side * 12, -20], [0, -22]]], 2.4, 3, 1.2);
        loose.box({ kind: "metal", colour: "#a06a34" }, 0, -23, 2.4, 5, 42, 4.4, 1.4);
    });
    for (const [x, size, z] of [[x0 + 24, 0.78, eave], [x1 - 24, 0.78, eave], [middle, 1.24, ridge + 4]] as const) toys.put(bullHorns(), x, y1 - 3, { size, z, tint: "#dcc69c" });
};

const [roofPart, roofLow, roofHigh]: [Rect, Vec, Vec] = [[690, 12, 1290, 1059], [600, -60, -20], [1380, 1150, 120]];
const roofView: View = { part: roofPart, low: roofLow, high: roofHigh, view: boardCamera(roofPart[0], roofPart[1], roofPart[2] - roofPart[0], roofPart[3] - roofPart[1], roofLow, roofHigh) };
const nightTone = "#15101a";
export const drawHall = (context: Paint, holes: readonly (Point & { reach: number })[], strength: number): void => {
    const [x0, y0, x1, y1] = hall;
    const show = (share: number, cuts: readonly ((roof: Path2D) => void)[]) => {
        context.save();
        for (const cut of cuts) {
            const roof = new Path2D();
            roof.rect(x0 - 3, y0 - 60, x1 - x0 + 3, y1 - y0 + 61);
            cut(roof);
            context.clip(roof, "evenodd");
        }
        context.globalAlpha = share * strength;
        drawToyLayer(context, "mazeRaceHall", "hall", layHall, { ...sundown, pool: [0, 0, 1, 0] }, roofView);
        context.restore();
    };
    const near = holes.filter(({ x, reach }) => reach > 1 && x + reach * 1.38 > x0 && x - reach * 1.38 < x1);
    show(1, [() => {}, ...near.map(({ x, y, reach }) => (roof: Path2D) => roof.arc(x, y, reach * 0.96, 0, whole))]);
    context.globalAlpha = strength;
    for (const { x, y, reach } of near) for (const [colour, inner, stops] of [[colours.warning, 0, [[0, 0.12], [0.72, 0]]], [nightTone, reach * 0.55, [[0, 0], [0.5, 0.92], [0.56, 0.96], [0.72, 0.4], [1, 0]]]] as const) {
        const far = reach * 1.38;
        const [from, up] = [Math.max(x0, x - far), Math.max(y0 - 60, y - far)];
        const light = context.createRadialGradient(x, y, inner, x, y, far);
        for (const [at, share] of stops) light.addColorStop(at, alpha(colour, share));
        context.fillStyle = light;
        context.fillRect(from, up, Math.min(x1, x + far) - from, Math.min(y1, y + far) - up);
    }
    context.globalAlpha = 1;
    show(0.4, [(roof) => roof.rect(x0 - 3, y0 - 60, x1 - x0 + 63, y1 - y0 + 100)]);
};

const traceWalls = (context: Paint, walls: readonly Rectangle[]): void => {
    context.beginPath();
    for (const { x, y, width, height } of walls) context.roundRect(x, y, width, height, 8);
};
export const drawCrete = (context: Paint, plan: Labyrinth, now: number): boolean => {
    if (!drawToyLayer(context, "mazeRaceCrete", plan.key, layCrete(plan), sundown)) return false;
    context.globalAlpha = 0.72 + 0.28 * Math.sin(now / 900);
    drawStill(context, `halo maze ${plan.key}`, [960, 540, 1920, 1080], (still) => {
        still.translate(-960, -540);
        still.filter = "blur(7px)";
        traceWalls(still, plan.walls);
        strokeGlow(still, "#ff5a1e", [[28, 0.3]]);
    }, 0.5);
    context.globalAlpha = 1;
    return true;
};

interface Rod extends Point { length: number; vertical: boolean }
export const drawRod = (context: Paint, bar: Rod, offset: number): boolean => {
    const out = Math.abs(offset) - bar.length / 2;
    if (out > 44) return true;
    context.save();
    context.translate(bar.x, bar.y);
    if (bar.vertical) context.rotate(Math.PI / 2);
    if (out > -44) {
        const lane = new Path2D();
        lane.rect(0, -22, bar.length, 44);
        context.clip(lane);
    }
    context.translate(offset + bar.length / 2, 0);
    drawStill(context, "halo maze rod", [0, 0, 88, 44], (still) => drawGlow(still, 0, 0, 44, colours.danger));
    const isHere = drawToy(context, "maze rod", 0, 4, [80, 30], hotRod, { floats: true });
    context.restore();
    return isHere;
};

export const drawThreshold = (context: Paint, x: number, y: number): boolean => {
    drawStill(context, "halo maze threshold", [x, y, 64, 112], (still) => {
        still.filter = "blur(8px)";
        still.beginPath();
        still.moveTo(0, -24);
        still.lineTo(0, 24);
        strokeGlow(still, colours.accent, [[18, 0.5]]);
    });
    return drawToy(context, "maze threshold", x, y + 2, [40, 84], coolRod, { floats: true });
};

export const drawFireball = (context: Paint, x: number, y: number, now: number): boolean => {
    context.save();
    context.translate(x, y);
    context.rotate(now / 240);
    let isHere = false;
    inMood(blaze, () => (isHere = drawToy(context, "maze fireball", 0, 0, [44, 44], fireball, { floats: true })));
    context.restore();
    lightUp(context, [x, y, 26], 230, "#ff7a3a", 2 * flicker(x));
    return isHere;
};

const blaze: Partial<Mood> = { ...sundown, front: 0.5, dome: [0.1, 0.07, 0.06], pool: [0, 0, 1, 0] };
const flameToy = (phase: number): Wanted => ({ key: `maze flame${phase}`, box: [44, 56, 14], floats: true, build: bowlFire(phase) });
const breaths = 6;
const sleeper = (breath: number): Wanted => ({ key: `maze sleeper${breath}`, box: [104, 92, 8], build: minotaur(breath / (breaths - 1)) });
const lizardToy = (phase: number): Wanted => ({ key: `maze lizard${phase}`, box: [56, 30, 0, -2], build: lizard(phase) });
const all = (count: number, one: (place: number) => Wanted) => () => Array.from({ length: count }, (_, place) => one(place));
const show = (context: Paint, { key, box, build, floats }: Wanted, x: number, y: number, size: number, others: () => Wanted[]) => drawToy(context, key, x, y, box, build, { floats, size, others });
export const drawCreteLife = (context: Paint, { entry, exit }: Labyrinth, now: number): void => inMood(sundown, () => {
    context.fillStyle = "rgba(255, 243, 208, 0.4)";
    context.beginPath();
    for (let glint = 0; glint < 9; glint++) {
        const beat = now / 900 + glint * 1.7;
        const y = 96 + ((glint * 157 + Math.floor(beat / Math.PI) * 61) % 900);
        const [x, wide] = [shoreAt(y, entry) * (0.2 + 0.4 * luck(171, glint)), 7 * Math.max(0, Math.abs(Math.sin(beat)) - 0.3)];
        context.moveTo(x + wide, y);
        context.ellipse(x, y, wide, wide * 0.2, 0, 0, whole);
    }
    context.fill();
    const asleep = sleeperAt(exit);
    const breath = Math.round((Math.sin(now / 1100) * 0.5 + 0.5) * (breaths - 1));
    show(context, sleeper(breath), sleeperX, asleep, 0.88, all(breaths, sleeper));
    for (let straw = 0; straw < 3; straw++) {
        const stir = Math.max(0, Math.sin(now / 1100 + 1.9 - straw * 0.3));
        context.save();
        context.translate(1850 + straw * 5 - stir * 4, asleep + 27 + (straw % 2) * 3 + stir * 3);
        context.rotate(0.4 + straw * 0.5 + stir * 0.5);
        context.fillStyle = "#e3bd5c";
        context.fillRect(-4, -0.8, 8, 1.6);
        context.restore();
    }
    for (const [at, { x, y }] of standsOf(exit).entries()) {
        const phase = Math.floor(now / 80 + at * 3) % firePhases;
        drawGlow(context, x, y - 38, 62 + 5 * Math.sin(now / 130 + at * 2) + 3 * Math.sin(now / 57), colours.warning);
        inMood(blaze, () => show(context, flameToy(phase), x, y - 26, 0.8, all(firePhases, flameToy)));
    }
    const turn = now / 5200;
    const [[fromX, fromY], [toX, toY]] = [baskAt[Math.floor(turn) % 4], baskAt[(Math.floor(turn) + 1) % 4]];
    const gone = clamp((turn % 1) * 5 - 3.6, 0, 1);
    const shore = sunnyAt(entry) - 5;
    context.save();
    context.translate(fromX + (toX - fromX) * gone, shore + fromY + (toY - fromY) * gone);
    context.rotate(Math.atan2(toY - fromY, toX - fromX));
    show(context, lizardToy(gone > 0 && gone < 1 ? Math.floor(now / 55) % lizardPhases : 0), 0, 0, 0.62, all(lizardPhases, lizardToy));
    context.restore();
});

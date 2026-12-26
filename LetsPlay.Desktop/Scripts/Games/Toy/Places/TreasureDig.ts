import type { Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { boardHeight, boardWidth } from "../../Theme.ts";
import { digFind, digFlag, digHeap, digHole, digLantern, digNest, digPeg, digScrape, dinoSkull, explorer, explorerSteps, flagSteps, fossilCrate, heapSorts, holeSorts, sieve, spottedEgg, tailBone } from "../DigLand.ts";
import type { Diorama } from "../Diorama.ts";
import { splined } from "../Front.ts";
import { pail, tool } from "../Indoors.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { rock, tuft } from "../Models.ts";
import type { Flat, Vec } from "../Mould.ts";
import { lumps } from "../Mould.ts";
import { of } from "../Outdoors.ts";
import { luck } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import type { Build, Wanted } from "../Toys.ts";
import { drawToy, drawToyLayer, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;

const [left, top, cell, columns, rows] = [48, 84, 114, 16, 8];
const [right, bottom] = [left + cell * columns, top + cell * rows];
const morning: Partial<Mood> = { lamp: [-0.64, -0.32, 0.7], tint: [1.12, 0.98, 0.82], dome: [0.38, 0.4, 0.46], front: 2.7, contrast: 1.08, richness: 1.03, pool: [960, 540, 1300, 0.24] };

type Field = (x: number, y: number) => number;
const sampled = (step: number, valueOf: Field): Field => {
    const across = Math.ceil(boardWidth / step) + 2;
    const held = Float32Array.from({ length: across * (Math.ceil(boardHeight / step) + 2) }, (_, place) => valueOf((place % across) * step, Math.floor(place / across) * step));
    return (x, y) => {
        const [column, row] = [Math.floor(x / step), Math.floor(y / step)];
        const [near, low, at] = [x / step - column, y / step - row, row * across + column];
        return (held[at] * (1 - near) + held[at + 1] * near) * (1 - low) + (held[at + across] * (1 - near) + held[at + across + 1] * near) * low;
    };
};
const [pale, rose, gold, rust] = ["#eed8ae", "#dcb686", "#e5c792", "#b97c50"].map(colourOf);
const goldAt: Field = (x, y) => smooth(-0.22, 0.22, lumps(x / 420, y / 260, 3));
const paleAt: Field = (x, y) => 0.38 + 1.1 * lumps(x / 170, y / 120, 9);
const toned = (golden: number, faded: number): Vec => blend(blend(rose, gold, golden), pale, clamp(faded, 0, 1));

const fine = [-57, -55, -52.4, -49, ...Array.from({ length: 17 }, (_, step) => step * 5.5 - 44), 49, 52.4, 55, 57];
const coarse = fine.filter((_, place) => place < 4 || place > 20 || place % 2 === 0);
const layTiles = ({ loose }: Diorama): void => {
    const [goldOf, paleOf, bentOf, swellOf] = [sampled(38, goldAt), sampled(24, paleAt), sampled(19, (x, y) => (y + 0.28 * x + 26 * lumps(x / 120, y / 90, 2)) / 4.4), sampled(12, (x, y) => 3.4 * lumps(x / 70, y / 60, 5))];
    loose.wear({ kind: "sand", colour: "#ffffff" });
    for (let tile = 0; tile < columns * rows; tile++) {
        const [middleX, middleY] = [left + cell * ((tile % columns) + 0.5), top + cell * (Math.floor(tile / columns) + 0.5)];
        const shift = 0.24 * (luck(tile, 3) - 0.5) + ((tile + Math.floor(tile / columns)) % 2 ? 0.07 : -0.07);
        const isSwept = luck(tile, 11) < 0.45;
        const [marks, blown] = isSwept ? [coarse, 0] : [fine, 2.3];
        const count = marks.length;
        const highs = marks.flatMap((down) =>
            marks.map((across) => {
                const edge = cell / 2 - Math.max(Math.abs(across), Math.abs(down));
                return (blown * Math.sin(bentOf(middleX + across, middleY + down)) + swellOf(middleX + across, middleY + down)) * smooth(0, 14, edge) - 1.2 * (1 - smooth(0, 9, edge));
            }),
        );
        loose.weave(count, count, (column, row) => {
            const [west, east, north, south] = [Math.max(0, column - 1), Math.min(count - 1, column + 1), Math.max(0, row - 1), Math.min(count - 1, row + 1)];
            const [x, y] = [middleX + marks[column], middleY + marks[row]];
            if (column % 2 === 0) loose.dye(toned(goldOf(x, y), paleOf(x, y) + shift));
            loose.corner(x, y, highs[row * count + column], (highs[row * count + west] - highs[row * count + east]) / (marks[east] - marks[west]), (highs[north * count + column] - highs[south * count + column]) / (marks[south] - marks[north]), 1);
        });
    }
};

const steps = [[64, 12], [36, 12], [8, 14], [-1028, -11], [-1058, -12]];
const frameAt: Field = (x, y) => {
    const beside = Math.max(left - x, x - right, top - y, y - bottom);
    const flat = -1.2 + 1.2 * smooth(0, 9, beside) + 5 * lumps(x / 60, y / 50, 4) * smooth(4, 20, beside);
    if (y > top && y < bottom) return flat;
    const brink = 9 * lumps(x / 90, 3, 8) + 5 * lumps(x / 26, 5, 2);
    return steps.reduce((high, [at, up]) => high + up * (at > 0 ? smooth(at + 3 + brink, at - 3 + brink, y) : smooth(-at - 3 + brink, -at + 3 + brink, y)), flat);
};
const layFrame = (toys: Diorama): void => {
    const { loose } = toys;
    toys.lowest = -60;
    toys.rises.push(frameAt);
    loose.wear({ kind: "sand", colour: "#ffffff" });
    for (const [fromX, fromY, toX, toY] of [[-12, -12, 1932, top], [-12, bottom, 1932, 1098], [-12, top, left, bottom], [right, top, 1932, bottom]]) {
        const [across, down] = [Math.round((toX - fromX) / 10) + 1, Math.round((toY - fromY) / 6) + 1];
        const [wide, deep] = [(toX - fromX) / (across - 1), (toY - fromY) / (down - 1)];
        const highs = Float32Array.from({ length: across * down }, (_, place) => frameAt(fromX + (place % across) * wide, fromY + Math.floor(place / across) * deep));
        const at = (column: number, row: number) => highs[clamp(row, 0, down - 1) * across + clamp(column, 0, across - 1)];
        loose.weave(across, down, (column, row) => {
            const [x, y, z, steep] = [fromX + column * wide, fromY + row * deep, at(column, row), (at(column, row - 1) - at(column, row + 1)) / (2 * deep)];
            loose.dye(blend(toned(goldAt(x, y), paleAt(x, y) - 0.1), rust, smooth(0.3, 1, steep) * (0.6 + 0.8 * lumps(x / 300, z / 2.2, 1))));
            loose.corner(x, y, z, (at(column - 1, row) - at(column + 1, row)) / (2 * wide), steep, 1);
        });
    }
};

const layStrings = (toys: Diorama): void => {
    const rope = { kind: "cotton", colour: "#f0dfbf" } as const;
    const run = (from: Flat, to: Flat, seed: number) => {
        const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const count = Math.round(long / 57);
        toys.loose.tube(rope, Array.from({ length: count + 1 }, (_, step): Vec => {
            const [at, sway] = [step / count, 1.1 * lumps(step * 0.7, seed, 3)];
            return [from[0] + (to[0] - from[0]) * at + (from[0] === to[0] ? sway : 0), from[1] + (to[1] - from[1]) * at + (from[0] === to[0] ? 0 : sway), step % count ? 1.4 + 0.8 * lumps(step, seed, 8) : 5];
        }), 1.25, 6);
        for (const [x, y] of [from, to]) toys.put(digPeg(), x, y, { z: -2, turn: seed, leaning: 0.2 * (luck(seed, x) - 0.5) });
    };
    for (let row = 0; row <= rows; row++) run([left - 7 + 3 * luck(row, 2), top + row * cell], [right + 5 + 3 * luck(row, 4), top + row * cell], row);
    for (let column = 0; column <= columns; column++) run([left + column * cell, top - 8 + 3 * luck(column, 6)], [left + column * cell, bottom + 6 + 3 * luck(column, 8)], column + 20);
};

const spine = splined([[44, 122, 0], [170, 236, 0], [350, 356, 0], [540, 424, 0], [720, 418, 0], [900, 396, 0], [1080, 424, 0], [1230, 414, 0], [1360, 352, 0], [1466, 276, 0], [1566, 232, 0]], 12).map(([x, y]): Flat => [x, y]);
const trails = [splined([[1886, 700, 0], [1690, 760, 0], [1440, 690, 0], [1190, 800, 0], [900, 770, 0], [640, 884, 0], [330, 820, 0], [40, 900, 0]], 9), splined([[1880, 300, 0], [1700, 330, 0], [1590, 470, 0], [1480, 700, 0], [1500, 1010, 0]], 7)];
const skull: readonly (readonly Flat[])[] = [
    [[-6, -16], [22, -50], [70, -68], [112, -56], [150, -50], [206, -40], [238, -20], [240, 8], [226, 16], [150, 10], [84, 20], [44, 26], [4, 20]],
    [[8, 30], [46, 34], [90, 38], [160, 32], [226, 32], [230, 42], [206, 56], [120, 66], [50, 66], [16, 52]],
    ...[72, 96, 118, 140, 162, 184, 206, 222].map((x, at): Flat[] => [[x - 7, 12], [x + 7, 10], [x + 2, 26 + (at % 3) * 4]]),
    ...[104, 130, 154, 178, 202].map((x, at): Flat[] => [[x + 6, 38], [x - 6, 40], [x + 1, 25 - (at % 2) * 4]]),
];
const legs: readonly (readonly [from: Flat, to: Flat, thick: number])[] = [
    [[560, 446], [690, 410], 15], [[640, 452], [706, 610], 13], [[706, 618], [640, 762], 10], [[640, 768], [676, 836], 7], [[676, 838], [736, 850], 5], [[676, 838], [724, 868], 5],
    [[618, 456], [560, 606], 12], [[560, 614], [498, 744], 9], [[498, 750], [520, 822], 7], [[520, 824], [580, 842], 5], [[520, 824], [566, 858], 5],
    [[1110, 398], [1066, 520], 12], [[1068, 526], [1138, 640], 10], [[1138, 646], [1096, 760], 8], [[1096, 764], [1150, 800], 5], [[1096, 764], [1134, 818], 5],
];
const layGiant = (toys: Diorama): void => {
    const print = toys.print(-7, 9);
    const bar = ([ax, ay]: Flat, [bx, by]: Flat, thick: number, thin = thick) => {
        const turn = Math.atan2(by - ay, bx - ax);
        print.moveTo(ax - Math.sin(turn) * thick, ay + Math.cos(turn) * thick);
        print.arc(ax, ay, thick, turn + Math.PI / 2, turn + Math.PI * 1.5);
        print.arc(bx, by, thin, turn - Math.PI / 2, turn + Math.PI / 2);
        print.closePath();
    };
    const disc = (x: number, y: number, reach: number, isHole = false) => {
        print.moveTo(x + reach, y);
        print.arc(x, y, reach, 0, Math.PI * 2, isHole);
    };
    const trace = () => {
        print.beginPath();
        for (let [at, far, next] = [1, 0, 0]; at < spine.length; at++) {
            const [[ax, ay], [bx, by]] = [spine[at - 1], spine[at]];
            far += Math.hypot(bx - ax, by - ay);
            if (far < next) continue;
            const share = at / spine.length;
            const girth = share < 0.42 ? 3 + 17 * (share / 0.42) ** 1.2 : 20 - 9 * smooth(0.6, 1, share);
            const turn = Math.atan2(by - ay, bx - ax);
            next = far + girth * 1.62;
            bar([bx - Math.cos(turn) * girth * 0.14, by - Math.sin(turn) * girth * 0.14], [bx + Math.cos(turn) * girth * 0.16, by + Math.sin(turn) * girth * 0.16], girth * 0.58, girth * 0.5);
            const crest = girth * (1.3 + 0.9 * Math.exp(-(((share - 0.52) / 0.13) ** 2)));
            bar([bx + Math.sin(turn) * girth * 0.7, by - Math.cos(turn) * girth * 0.7], [bx + Math.sin(turn) * crest - 5, by - Math.cos(turn) * crest], girth * 0.24, girth * 0.17);
            if (share < 0.4) bar([bx - Math.sin(turn) * girth * 0.7, by + Math.cos(turn) * girth * 0.7], [bx - Math.sin(turn) * girth * 1.5 - 5, by + Math.cos(turn) * girth * 1.5], girth * 0.2, girth * 0.12);
        }
        for (let rib = 0; rib < 9; rib++) {
            const [x, y] = spine[Math.round(spine.length * (0.47 + rib * 0.026))];
            const long = 96 + 122 * Math.sin(((rib + 1.4) / 10.4) * Math.PI);
            const curved = splined([[x, y + 12, 0], [x - 26, y + long * 0.45, 0], [x - 8, y + long * 0.82, 0], [x + 34, y + long, 0]], 7);
            for (let part = 1; part < curved.length; part++) bar([curved[part - 1][0], curved[part - 1][1]], [curved[part][0], curved[part][1]], 6.4 - part * 0.16, 6.3 - part * 0.16);
        }
        for (const [from, to, thick] of legs) {
            bar(from, to, thick * 0.72);
            for (const [[x, y], [awayX, awayY]] of [[from, to], [to, from]]) {
                const turn = Math.atan2(awayY - y, awayX - x) + Math.PI / 2;
                for (const side of [-0.55, 0.55]) disc(x + Math.cos(turn) * thick * side, y + Math.sin(turn) * thick * side, thick * 0.8);
            }
        }
        for (const loop of skull) {
            for (const [at, [x, y]] of loop.entries()) {
                if (at) print.lineTo(1572 + x * 1.16 + y * 0.1, 232 + y * 1.16 - x * 0.1);
                else print.moveTo(1572 + x * 1.16 + y * 0.1, 232 + y * 1.16 - x * 0.1);
            }
            print.closePath();
        }
        for (const [x, y, reach] of [[100, -34, 15], [46, -20, 14], [208, -22, 7], [156, -20, 11]]) disc(1572 + x * 1.16, 232 + y * 1.16 - x * 0.1, reach, true);
        print.fill();
    };
    print.lineJoin = "round";
    for (const [slide, tone, soft] of [[-2.4, "rgba(255, 243, 220, 0.42)", 1.4], [0.6, "rgba(112, 62, 44, 0.28)", 1.6]] as const) {
        print.save();
        print.translate(slide, slide);
        Object.assign(print, { filter: `blur(${soft}px)`, fillStyle: tone });
        trace();
        print.restore();
    }
    print.filter = "blur(1px)";
    print.fillStyle = "rgba(112, 66, 44, 0.17)";
    print.beginPath();
    for (const [place, trail] of trails.entries())
        for (let step = 1; step < trail.length; step++) {
            const [[ax, ay], [bx, by]] = [trail[step - 1], trail[step]];
            const turn = Math.atan2(by - ay, bx - ax);
            const aside = step % 2 ? 7 : -7;
            const [x, y] = [bx - Math.sin(turn) * aside, by + Math.cos(turn) * aside];
            for (const [far, long, wide] of [[3.4, 5.6, 3.9], [-6.4, 3, 3.3]]) {
                print.moveTo(x + Math.cos(turn) * (far + long), y + Math.sin(turn) * (far + long));
                print.ellipse(x + Math.cos(turn) * far, y + Math.sin(turn) * far, long, wide - place * 0.3, turn, 0, Math.PI * 2);
            }
        }
    print.fill();
    Object.assign(print, { filter: "blur(5px)", strokeStyle: "rgba(96, 52, 34, 0.4)", lineWidth: 28, lineCap: "round", lineJoin: "round" }).beginPath();
    for (const [x, y] of tail) print.lineTo(x, y);
    print.stroke();
    print.filter = "none";
};

const tail = splined([[25, 106, 0], [17, 260, 0], [26, 440, 0], [18, 620, 0], [22, 760, 0], [8, 862, 0], [3, 930, 0], [12, 972, 0], [36, 978, 0]], 40);
const layTail = (toys: Diorama): void => {
    let [far, next, place] = [0, 0, 0];
    for (let at = 1; at < tail.length; at++) {
        const [[ax, ay], [bx, by]] = [tail[at - 1], tail[at]];
        far += Math.hypot(bx - ax, by - ay);
        if (far < next) continue;
        const size = 1.06 - 0.72 * (at / tail.length) ** 1.1;
        next = far + 21 * size;
        toys.put(tailBone(place * 2 + Math.floor(place / 3)), bx, by, { size, turn: Math.atan2(by - ay, bx - ax) + 0.24 * (luck(place, 5) - 0.5), z: toys.heightAt(bx, by) - 2 - 5 * luck(place, 9), tint: "#ffffff", leaning: 0.12 * (luck(place, 2) - 0.5) });
        place++;
    }
};

const nest = { x: 26, y: 934, size: 0.8 };
const layDig: Build = (toys) => {
    const { loose } = toys;
    layFrame(toys);
    layTiles(toys);
    layStrings(toys);
    layGiant(toys);
    layTail(toys);
    toys.put(digNest(), nest.x, nest.y, { size: nest.size });
    for (const [x, y, turn] of [[-7, -3, 0.4], [6.4, -4.6, 2]]) toys.put(spottedEgg(false), nest.x + x, nest.y + y, { size: 0.74, z: 1, turn, leaning: x * 0.03 });

    toys.put(dinoSkull(), 1899, 94, { size: 1.14, turn: Math.PI / 2 + 0.06, z: 4 });
    for (const [x, y, variant, turn] of [[1908, 346, 5, 0.34], [1889, 364, 11, -0.4]] as const) toys.put(tool(variant), x, y, { size: 1.04, turn, tint: "#b5503a" });
    toys.put(sieve(), 1898, 436, { size: 0.98 });
    toys.put(pail(0), 1900, 602, { size: 1.06, tint: "#c9543c", turn: 0.4 });
    toys.put(fossilCrate(), 1897, 716, { size: 0.9, turn: 0.05 });
    toys.put(digLantern(), 1901, 776, { size: 1.24 });
    loose.within([1, 0, 0, 1897, 0, 1, 0, 866, 0, 0, 1, toys.heightAt(1897, 866)], () => loose.sheet({ kind: "cotton", colour: "#7d8f86" }, 9, 12, (across, down) => [across * 40 - 20 + 1.6 * Math.sin(down * 9), down * 74 - 37 + 1.4 * Math.sin(across * 8), 3.4 + 0.8 * Math.sin(across * 11 + down * 6)]));
    for (const [place, [x, y, variant, turn]] of [[1890, 842, 0, 0.7], [1904, 852, 1, 0], [1891, 868, 3, 1.9], [1905, 880, 0, -0.9], [1892, 890, 2, 0.4]].entries()) toys.put(digFind(variant), x, y, { size: 0.9 + 0.1 * (place % 2), turn, z: toys.heightAt(x, y) + 3.4 });

    for (const [place, [x, y, size]] of [[1886, 962, 0.42], [1908, 976, 0.6], [1902, 226, 0.3], [40, 88, 0.3], [90, 1016, 0.5], [420, 1022, 0.7], [742, 1014, 0.44], [1130, 1024, 0.8], [1390, 1012, 0.4], [1722, 1022, 0.7], [560, 52, 0.7], [1010, 58, 0.5], [1420, 50, 0.9], [1700, 60, 0.6], [240, 56, 0.6]].entries()) toys.put(rock(place), x, y, { size, turn: place * 1.7, tint: of(["#b9805c", "#a56a4a", "#c99a72"], place) });
    for (let pebble = 0; pebble < 46; pebble++) {
        const [column, row, corner] = [Math.floor(((pebble * 0.7548) % 1) * columns), Math.floor(((pebble * 0.5698) % 1) * rows), Math.floor(luck(pebble, 4) * 97) % 4];
        toys.put(rock(pebble), left + (column + 0.5) * cell + (corner % 2 ? 42 : -42) + 8 * (luck(pebble, 6) - 0.5), top + (row + 0.5) * cell + (corner > 1 ? 42 : -42) + 8 * (luck(6, pebble) - 0.5), { size: 0.05 + 0.13 * luck(pebble, 9) ** 2, z: -1, turn: pebble, tint: of(["#c08a62", "#a87250", "#d9b088"], pebble) });
    }
    for (let blade = 0; blade < 34; blade++) {
        const x = ((blade * 0.7548) % 1) * 1920;
        const y = blade % 3 ? 1012 + 60 * luck(blade, 3) : 20 + 44 * luck(blade, 5);
        toys.put(tuft(), x, y, { size: 0.6 + 0.6 * luck(blade, 8), turn: blade, tint: of(["#a89c55", "#8f8f4e", "#bfa966"], blade) });
    }
};

const holeToy = (variant: number): Wanted => ({ key: `dig hole${variant}`, box: [130, 134, -4], floats: true, build: digHole(variant) });
const heapToy = (variant: number): Wanted => ({ key: `dig heap${variant}`, box: [130, 50, -46], floats: true, build: digHeap(variant) });
const scrapeToy: Wanted = { key: "dig scrape", box: [112, 112], floats: true, build: digScrape };
const flagToy = (step: number): Wanted => ({ key: `dig flag${step}`, box: [70, 76, 20, 10], build: digFlag(step) });
const explorerToy = (step: number): Wanted => ({ key: `dig explorer${step}`, box: [84, 92, 14], build: explorer(step) });
const eggToy: Wanted = { key: "dig cracked egg", box: [40, 44, 6], build: (toys) => toys.put(spottedEgg(true), 0, 0, { size: 0.74 }) };
const each = (count: number, toyOf: (place: number) => Wanted): Wanted[] => Array.from({ length: count }, (_, place) => toyOf(place));
const [holes, heaps] = [each(holeSorts, holeToy), each(heapSorts, heapToy)];
const clods = each(3, (kind) => ({ key: `dig clod${kind}`, box: [26, 26], floats: true, build: ({ loose }) => loose.blob({ kind: "sand", colour: of(["#a86f48", "#cd9c6e", "#8a5536"], kind) }, 0, 0, 0, 8, 6.6, 6, 0.3, kind, 1.5, 12) }));
const lively = [...each(flagSteps, flagToy), ...each(explorerSteps, explorerToy), eggToy];
const show = (context: Paint, { key, box, build, floats }: Wanted, x: number, y: number, size = 1): boolean => drawToy(context, key, x, y, box, build, { floats, size, steady: true });

const litUp = (draw: () => boolean): boolean => {
    let isShown = false;
    inMood(morning, () => void (isShown = draw()));
    return isShown;
};
export const drawDig = (context: Paint): boolean =>
    drawToyLayer(context, "treasureDig", "dig", layDig, morning) && litUp(() => {
        keepToys(context, [...holes, ...heaps, ...clods, scrapeToy, ...lively], 1, true);
        return true;
    });
const pickOf = (tile: number): number => Math.floor(luck(tile, 17) * 997) % 26;
export const drawHole = (context: Paint, { x, y }: Point, tile: number): boolean => litUp(() => show(context, holes[pickOf(tile) % holeSorts], x, y));
export const drawHeap = (context: Paint, { x, y }: Point, tile: number, isEmpty: boolean): boolean => litUp(() => show(context, heaps[isEmpty && pickOf(tile) > 23 ? pickOf(tile) - 20 : (pickOf(tile) >> 1) % 4], x, y));
export const drawClods = (context: Paint, spots: readonly (readonly [x: number, y: number, size: number])[]): boolean => litUp(() => spots.map(([x, y, size], at) => show(context, clods[at % 3], x, y, size)).every(Boolean));
export const drawScrape = (context: Paint, { x, y }: Point, size: number): boolean => litUp(() => show(context, scrapeToy, x, y, size));

export const drawLife = (context: Paint, now: number): void =>
    inMood(morning, () => {
        for (const [x, y, late] of [[1882, 540, 0], [36, 540, 3]]) show(context, flagToy(Math.floor(now / 110 + late) % flagSteps), x, y, 0.92);
        const isDusting = now % 5200 < 3600;
        show(context, explorerToy(isDusting ? Math.floor(now / 190) % explorerSteps : 1), 1898, 268, 0.94);
        const wobble = Math.max(0, 1 - (now % 6400) / 900);
        context.save();
        context.translate(nest.x + 0.6, nest.y + 4);
        context.rotate(0.16 * wobble * Math.sin(now / 46));
        show(context, eggToy, 0, 0);
        context.restore();

        for (let veil = 0; veil < 7; veil++) {
            const pace = (now / (5200 + 1700 * luck(veil, 3)) + veil * 0.37) % 1;
            const [x, y] = [pace * 2500 - 460, 130 + ((veil * 0.618) % 1) * 820 + 26 * Math.sin(now / 2600 + veil)];
            const blown = context.createLinearGradient(x, 0, x + 430, 0);
            for (const [stop, strength] of [[0, 0], [0.7, 0.2 * Math.sin(pace * Math.PI)], [1, 0]]) blown.addColorStop(stop, `rgba(255, 238, 208, ${strength})`);
            context.fillStyle = blown;
            context.beginPath();
            for (const [shift, thick] of [[0, 15], [26, 9]]) {
                context.moveTo(x + shift, y + shift);
                context.bezierCurveTo(x + 130, y - 18 + shift, x + 270, y + 24 + shift, x + 430, y - 4 + shift);
                context.bezierCurveTo(x + 270, y + 24 + shift + thick, x + 130, y - 18 + shift + thick * 0.6, x + shift, y + shift);
            }
            context.fill();
        }
    });

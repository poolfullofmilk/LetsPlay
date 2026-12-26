import { between, seeded } from "../../Random.ts";
import { drawGlow, drawStill } from "../../Theme.ts";
import { clay, gloss, sides } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { flatToy, showToy } from "../Front.ts";
import { lotusColumn, stoneCat } from "../GolemLand.ts";
import { bowlFire, firePhases } from "../Knossos.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { softly } from "../Outdoors.ts";
import { blurred, facade, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import { starred } from "../PalaceLand.ts";
import { canopicJar, casket, chariotBody, chariotWheel, cobras, gilded, hideShield, jackal, kingsCoffin, lapis, laySealedDoor, leopardStool, mummyHands, oldGold, papyrusLamp, plumeFan, sandReach, snakeJar, strewSand, sunBoat, ushabti, wallFigure, wallSigns } from "../Tomb.ts";
import { drawToyLayer, inMood, keepToys } from "../Toys.ts";
import type { Wanted } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
type Print = OffscreenCanvasRenderingContext2D;

const torchlit: Partial<Mood> = { tint: [0.82, 0.64, 0.48], dome: [0.34, 0.3, 0.37], front: 2, exposure: 1.04, contrast: 1.12, richness: 1.08, pool: [960, 540, 1300, 0.34] };
const blaze: Partial<Mood> = { ...torchlit, front: 0.5, dome: [0.1, 0.07, 0.06], pool: [0, 0, 1, 0] };
const wallAt = 92;
const posts = [[334, 110], [742, 112], [1180, 112], [1668, 110]] as const;
const bowls = [[34, 338], [32, 752], [1888, 384], [1886, 764]] as const;
const coffin = [39, 556] as const;
const snake = [1766, 134] as const;

const heaps = [[-10, 1010, 250, 130, 20], [1930, 1010, 270, 120, 22], [-8, 150, 170, 70, 13], [1930, 156, 200, 78, 14], [668, 112, 110, 36, 9], [-6, 640, 74, 120, 8], [1928, 540, 84, 150, 9], [980, 1062, 330, 44, 9], [1236, 104, 130, 24, 6]] as const;
const [cell, across, down] = [47.5, 42, 22];
const layPavement = ({ loose }: Diorama): void => {
    loose.box(clay("#352a22"), 960, 560, -8, 1980, 1080, 5, 0.6);
    const random = seeded(61);
    const nudge = () => (random() - 0.5) * 2.6;
    const tones = ["#645f62", "#585459", "#6a6466", "#534f55", "#605a5b", "#5a575e"];
    const bent = ([x, y]: Flat): Flat => [x + 17 * lumps(x * 0.005, y * 0.008, 1.3), y + 15 * lumps(x * 0.008, y * 0.005, 7.7)];
    const slabs = new Map<number, number>();
    for (let at = 0; at < across * down; at++) {
        if (slabs.has(at)) continue;
        const [column, row, first] = [at % across, Math.floor(at / across), Math.floor(random() * 3)];
        let free = 1;
        while (free < 6 && column + free < across && !slabs.has(at + free)) free++;
        const fitting = [0, 1, 2].map((step) => 2 + ((first + step) % 3)).filter((wide) => wide <= free && free - wide !== 1);
        const wide = fitting.find((wide) => slabs.get(at + wide - across - 1) === slabs.get(at + wide - across)) ?? fitting[0] ?? free;
        const high = Math.min(down - row, random() < 0.42 ? 3 : 2);
        for (let part = 0; part < wide * high; part++) slabs.set(at + (part % wide) + Math.floor(part / wide) * across, at);
        const [west, north] = [column * cell - 34, 70 + row * cell + 2];
        const [east, south] = [west + wide * cell - 4, north + high * cell - 4];
        const skin: Skin = { kind: "stone", colour: tones[Math.floor(random() * tones.length)] };
        const [low, chip] = [-5 + random() * 0.9, random() < 0.34 ? Math.floor(random() * 4) : -1];
        if (chip < 0 && wide > 2 && random() < 0.2) {
            const line = [0, 0.28, 0.6, 1].map((share): Flat => [west + wide * cell * 0.5 + between(random, -16, 16), north + (south - north) * share]);
            for (const [side, edge] of [[-1, west], [1, east]] as const) loose.slab(skin, [softly([[edge, north] as const, ...line.map(([x, y]): Flat => [x + side * 1.4, y]), [edge, south] as const].map(bent), [6, 2, 2, 2, 2, 6], true)], low + side * 0.2, 4.6, 2, 3, false);
            continue;
        }
        const loop = ([[west, north], [east, north], [east, south], [west, south]] as const).flatMap(([x, y], corner): Flat[] => {
            if (corner !== chip) return [[x + nudge(), y + nudge()]];
            const [wayX, wayY] = [(x === west ? 1 : -1) * between(random, 12, 26), (y === north ? 1 : -1) * between(random, 9, 20)];
            const bite: Flat[] = [[x, y + wayY], [x + wayX * 0.34, y + wayY * 0.5], [x + wayX, y]];
            return corner % 2 ? bite.reverse() : bite;
        });
        loose.slab(skin, [softly(loop.map(bent), 6, true)], low, 4.6, 2, 3, false);
    }
};

const gold: Skin = { kind: "stone", colour: "#8b7049" };
const laySun = ({ loose }: Diorama): void => {
    loose.lathe({ kind: "stone", colour: "#575358" }, 960, 540, -4, eased([[0, 5.4], [262, 5.4], [266, 2.6], [266, 0]], [0, 1, 1, 0]), 120);
    loose.lathe(gold, 960, 540, 0, eased([[0, 4.4], [56, 4], [66, 2.6], [68, 0]], [0, 8, 4, 0]), 60);
    for (let ray = 0; ray < 16; ray++) loose.within(placed(moved(960, 540, 1.4), spun((ray / 16) * whole + 0.196)), () => {
        const far = ray % 2 ? 180 : 160;
        loose.slab(gold, [[[90, -3.6], [90, 3.6], [far, 8], [far, -8]]], -1, 2.6, 1, 3, false);
        loose.ball(gold, far + 10, 0, 0, 12, 10, 2);
        for (let finger = 0; finger < 4; finger++) loose.tube(gold, [[far + 14, -6 + finger * 4, 0.2], [far + 28 - Math.abs(finger - 1.5) * 3, -8.4 + finger * 5.6, 0.2]], 2.4, 7);
        loose.tube(gold, [[far + 6, 7, 0.2], [far + 15, 15, 0.2]], 2.4, 7);
    });
};

const dyes = { lapis: "#2f69b4", coral: "#a24129", nile: "#2b967b", gold: "#d79a2c", linen: "#dcc79c", dark: "#241a16" } as const;
type Dye = keyof typeof dyes;
const cycle: readonly Dye[] = ["lapis", "nile", "lapis", "coral"];
const paintFloor = (print: Print): void => {
    const random = seeded(23);
    Object.assign(print, { lineCap: "round", lineJoin: "round" });
    const stroke = (path: Path2D, thick: number, tone: string, strength: number): void => {
        Object.assign(print, { globalAlpha: strength, strokeStyle: tone, lineWidth: thick });
        print.stroke(path);
    };
    const fill = (path: Path2D, dye: Dye, strength: number): void => {
        Object.assign(print, { globalAlpha: strength, fillStyle: dyes[dye] });
        print.fill(path);
    };
    const carve = (path: Path2D, thick = 2.6): void => {
        print.save();
        print.translate(1.3, 1.3);
        stroke(path, thick, "#e8cfa0", 0.3);
        print.restore();
        stroke(path, thick, dyes.dark, 0.62);
    };
    const drawn = (shape: (path: Path2D) => void): Path2D => {
        const path = new Path2D();
        shape(path);
        return path;
    };
    const round = (x: number, y: number, wide: number, high = wide, turn = 0): Path2D => drawn((path) => path.ellipse(x, y, wide, high, turn, 0, whole));
    const curved = (from: Flat, ...bends: readonly (readonly [number, number, number, number])[]): Path2D => drawn((path) => {
        path.moveTo(...from);
        for (const bend of bends) path.quadraticCurveTo(...bend);
    });

    const [west, north, east, south] = [116, 186, 1804, 966];
    const banded = (from: Flat, along: Flat, count: number, long: number): void => {
        for (let part = 0; part < count; part++) {
            const [x, y] = [from[0] + along[0] * long * part, from[1] + along[1] * long * part];
            if (random() > 0.1) fill(drawn((path) => path.roundRect(along[0] ? x + 3 : x - 8, along[0] ? y - 8 : y + 3, along[0] ? long - 6 : 16, along[0] ? 16 : long - 6, 3)), cycle[part % 4], between(random, 0.26, 0.5));
        }
    };
    const [wide, high] = [(east - west - 24) / 48, (south - north - 24) / 22];
    for (const y of [north, south]) banded([west + 12, y], [1, 0], 48, wide);
    for (const x of [west, east]) banded([x, north + 12], [0, 1], 22, high);
    for (const out of [-13, 13]) carve(drawn((path) => path.roundRect(west - out, north - out, east - west + out * 2, south - north + out * 2, 6)), 2.2);

    for (let part = 0; part < 48; part++) {
        const [from, to] = [(part / 48) * whole + 0.016, ((part + 1) / 48) * whole - 0.016];
        fill(drawn((path) => { path.arc(960, 540, 250, from, to); path.arc(960, 540, 226, to, from, true); path.closePath(); }), cycle[part % 4], between(random, 0.34, 0.6));
    }
    for (const reach of [254, 222, 84]) carve(round(960, 540, reach), 2.6);
    fill(drawn((path) => { path.arc(960, 540, 82, 0, whole); path.arc(960, 540, 69, whole, 0, true); }), "coral", 0.42);

    print.save();
    print.translate(330, 322);
    for (const side of sides) {
        for (let feather = 8; feather >= 0; feather--) stroke(curved([side * 18, -20 + feather * 3.6], [side * (64 - feather * 3), -36 + feather * 8, side * (126 - feather * 9.6), -70 + feather * 11.6]), 8.6, dyes[cycle[feather % 4]], 0.5);
        const lead = curved([side * 16, -25], [side * 70, -48, side * 132, -80]);
        stroke(lead, 7, dyes.gold, 0.6);
        for (const legs of [[[17, -30], [30, -44], [15, -60]], [[24, 26], [42, 34], [41, 52]], [[16, 42], [28, 56], [22, 70]]] as const) stroke(drawn((path) => legs.forEach(([x, y], at) => (at ? path.lineTo(side * x, y) : path.moveTo(side * x, y)))), 5, dyes.lapis, 0.7);
    }
    for (const [path, dye] of [[round(0, 16, 27, 34), "lapis"], [round(0, -18, 24, 13), "nile"], [round(0, -35, 12, 8), "gold"]] as const) { fill(path, dye, 0.66); carve(path, 2.2); }
    carve(round(0, -70, 15), 2.2);
    carve(curved([0, -6], [0, 20, 0, 48]), 2);
    print.restore();

    const spine = softly([...Array.from({ length: 15 }, (_, step): Flat => [1396 + step * 18, 330 + Math.sin(step * 0.72) * 24 * (1 - step / 34)]), [1666, 334], [1690, 316], [1684, 286], [1702, 272]], 9);
    const body = drawn((path) => spine.forEach(([x, y], at) => { const reach = 2.4 + 6.4 * Math.min(1, (at / spine.length) * 1.7); path.moveTo(x + reach, y); path.arc(x, y, reach, 0, whole); }));
    const back = drawn((path) => spine.forEach(([x, y], at) => (at ? path.lineTo(x, y) : path.moveTo(x, y))));
    stroke(back, 19, dyes.dark, 0.4);
    stroke(back, 14, dyes.nile, 0.6);
    print.setLineDash([5, 15]);
    stroke(back, 10, dyes.gold, 0.6);
    print.setLineDash([]);
    fill(body, "nile", 0.2);
    const skull = round(1712, 272, 17, 10.5, 0.16);
    fill(skull, "nile", 0.7);
    carve(skull, 2.2);
    fill(round(1718, 269, 2.8), "dark", 0.8);
    for (const bend of [[1706, 262, 1698, 254, 1700, 246], [1716, 262, 1712, 252, 1716, 245]] as const) carve(curved([bend[0], bend[1]], [bend[2], bend[3], bend[4], bend[5]]), 2.6);

    const hull = curved([226, 728], [236, 824, 346, 826], [462, 824, 472, 720], [450, 794, 346, 796], [252, 794, 242, 732]);
    fill(hull, "gold", 0.56);
    stroke(curved([238, 762], [260, 812, 346, 813], [440, 812, 460, 756]), 5, dyes.nile, 0.6);
    carve(hull);
    for (const [x, y, side] of [[234, 730, -1], [464, 724, 1]] as const) for (const lean of [-0.5, 0, 0.5]) stroke(drawn((path) => { path.moveTo(x, y); path.lineTo(x + side * 6 + lean * 22, y - 20); }), 6, dyes.nile, 0.6);
    const hut = drawn((path) => path.roundRect(314, 750, 62, 44, 3));
    fill(hut, "coral", 0.5);
    carve(hut, 2.2);
    stroke(curved([308, 748], [345, 740, 382, 748]), 6, dyes.gold, 0.66);
    for (const x of [262, 276]) stroke(drawn((path) => { path.moveTo(x + 14, 768); path.lineTo(x - 22, 842); }), 4, dyes.linen, 0.46);
    for (const y of [842, 856]) stroke(drawn((path) => { for (let turn = 0; turn < 19; turn++) turn ? path.lineTo(258 + turn * 10, y + (turn % 2 ? -5 : 4)) : path.moveTo(258, y); }), 3.4, dyes.lapis, 0.6);

    const white = curved([1414, 806], [1466, 764, 1534, 766], [1590, 774, 1638, 806], [1572, 838, 1516, 840], [1458, 838, 1414, 806]);
    fill(white, "linen", 0.34);
    for (const lid of [curved([1400, 780], [1470, 724, 1552, 728], [1612, 738, 1646, 778], [1600, 754, 1548, 746], [1474, 746, 1400, 780]), curved([1406, 810], [1464, 750, 1536, 754], [1596, 764, 1652, 806], [1590, 780, 1536, 770], [1470, 770, 1406, 810]), curved([1492, 838], [1504, 842, 1518, 839], [1514, 874, 1500, 896], [1490, 886, 1492, 838])]) { fill(lid, "lapis", 0.64); carve(lid, 2.2); }
    carve(curved([1406, 808], [1458, 840, 1516, 842], [1572, 840, 1652, 806]), 3.4);
    const curl = drawn((path) => { path.moveTo(1548, 836); path.quadraticCurveTo(1556, 872, 1592, 886); for (let step = 0; step < 30; step++) { const [turn, far] = [1.9 - step * 0.3, 26 - step * 0.8]; path.lineTo(1596 + Math.cos(turn) * far * 0.86, 862 + Math.sin(turn) * far * 0.86); } });
    stroke(curl, 9, dyes.dark, 0.4);
    stroke(curl, 6, dyes.lapis, 0.66);
    fill(round(1522, 799, 28), "dark", 0.5);
    stroke(round(1522, 799, 27), 5, dyes.gold, 0.6);
    fill(round(1522, 799, 13), "dark", 0.7);

    print.globalCompositeOperation = "destination-out";
    for (const strength of [0.3, 0.55, 0.9]) {
        print.globalAlpha = strength;
        print.beginPath();
        for (let fleck = 0; fleck < 520; fleck++) {
            const [x, y, reach] = [between(random, 90, 1830), between(random, 170, 990), 1 + 7 * random() ** 4 / strength];
            print.moveTo(x + reach, y);
            print.ellipse(x, y, reach, reach * between(random, 0.5, 1), random() * 3, 0, whole);
        }
        print.fill();
    }
    Object.assign(print, { globalCompositeOperation: "source-over", globalAlpha: 1 });
    for (const [x, y, wide, deep, high] of heaps) {
        const edge = (turn: number, out: number): Flat => { const far = out * sandReach(turn, 1, x * 0.01 + y); return [x + Math.cos(turn) * far * wide, y + Math.sin(turn) * far * deep]; };
        for (const [out, soft, strength] of [[1.03, 3, 0.62], [1.12, 9, 0.4], [1.3, 22, 0.3]] as const) blurred(print, soft * print.getTransform().a, x - 1.75 * wide - 70, y - 1.75 * deep - 70, 3.5 * wide + 140, 3.5 * deep + 140, () => {
            print.fillStyle = `rgba(168, 136, 90, ${strength})`;
            print.beginPath();
            for (let step = 0; step < 72; step++) print.lineTo(...edge((step / 72) * whole, out));
            print.fill();
        });
        print.fillStyle = "rgba(186, 151, 100, 0.7)";
        print.beginPath();
        for (let grain = 0; grain < 30 * high; grain++) {
            const [atX, atY] = edge(random() * whole, 1 + random() ** 2);
            const reach = 0.5 + random() ** 3 * 1.3;
            print.moveTo(atX + reach, atY);
            print.arc(atX, atY, reach, 0, whole);
        }
        print.fill();
    }
};

const laySand = ({ loose }: Diorama): void => {
    for (const [x, y, wide, deep, high] of heaps) strewSand(loose, x, y, wide, deep, high, x * 0.01 + y);
};

const pillars = [[452, 0], [690, 2], [1232, 0], [1636, 2]] as const;
const layWall = (toys: Diorama): void => {
    const { loose } = toys;
    facade(loose, 0, wallAt, 0, () => {
        loose.box(clay("#a37a49"), 960, -88, -24, 2000, 200, 20, 1);
        for (const [skin, y, high, deep] of [[clay("#6f3526"), -5, 11, 7], [gilded, -12, 2.6, 6.4], [lapis, -16, 4.4, 5.4], [gilded, -19.6, 2.2, 6], [lapis, -126, 20, 5], [gilded, -115, 3, 7]] as const) loose.box(skin, 960, y, -5, 2000, high, deep, 1);
    });
    const random = seeded(8);
    let kind = 0;
    for (const [from, to, side] of [[130, 420, 1], [486, 660, 1], [724, 860, 1], [1064, 1200, -1], [1266, 1604, -1], [1670, 1920, -1]] as const) for (let x = from; x < to - 10; ) {
        if (random() < 0.24) { toys.copy(wallSigns(kind), moved(x, wallAt - 4, 21)); x += 26 + random() * 8; kind += 2; continue; }
        toys.copy(wallFigure(kind++), placed(moved(x + 14, wallAt - 4, 20), sized(side, 1, 0.96)));
        x += 56 + random() * 16;
    }
    facade(loose, 960, wallAt + 2, 0, () => laySealedDoor(loose));
    for (const [x, variant] of pillars) toys.put(lotusColumn(variant), x, 106, { size: variant ? 1 : 1.12, tint: "#b98d59", turn: x });
};

const layThings = (toys: Diorama): void => {
    const lay = (mould: Mould, x: number, y: number, size: number, turn = 0, z = 0) => toys.put(mould, x, y, { size, turn, z });
    lay(oldGold(0), 50, 132, 1.12);
    lay(canopicJar(0), 158, 112, 1.06, 0.1);
    lay(canopicJar(1), 199, 122, 1.14, -0.08);
    lay(hideShield(0), 250, 104, 1.1, 0.06);
    lay(hideShield(1), 292, 108, 1, -0.12);
    lay(plumeFan(), 384, 102, 1.05, 0.05);
    lay(casket(0), 404, 126, 1.06, 0.08);
    lay(chariotWheel(), 508, 104, 1.2);
    lay(chariotWheel(), 628, 106, 1.12, 0.1);
    lay(chariotBody(), 548, 132, 1.08, 0.05);
    lay(ushabti(1), 776, 116, 1);
    toys.put(jackal(), 838, 134, { size: 1.12 });
    toys.copy(jackal(), placed(moved(1090, 134), sized(-1.12, 0.9, 0.9)));
    for (const [x, variant] of [[1150, 0], [1212, 2]] as const) lay(ushabti(variant), x, 118 + variant, 1);
    lay(sunBoat(), 1444, 130, 0.93, 0, 0);
    lay(canopicJar(2), 1704, 112, 1.1, 0.08);
    lay(snakeJar(), snake[0], snake[1] - 4, 1);
    lay(oldGold(1), 1876, 134, 1.16);
    lay(canopicJar(3), 1808, 142, 0.98, -0.2);

    lay(leopardStool(), 38, 250, 1.16, 0.12);
    toys.copy(kingsCoffin(), moved(...coffin));
    lay(ushabti(0), 72, 690, 0.9, -0.3);
    lay(casket(1), 28, 866, 1.14, 0.1);
    lay(canopicJar(1), 66, 900, 0.86, 0.3);
    lay(oldGold(2), 18, 1010, 1.24, 0.6);
    lay(stoneCat(), 1884, 282, 0.56, -0.2);
    lay(casket(2), 1890, 500, 1.1, -0.06);
    lay(casket(0), 1896, 494, 0.8, 0.1, 36);
    lay(hideShield(2), 1888, 582, 1.06, -0.1);
    lay(canopicJar(0), 1862, 596, 0.9, -0.24);
    lay(plumeFan(), 1894, 866, 1, -0.06);
    lay(casket(1), 1886, 896, 1.06, -0.16);
    lay(oldGold(0), 1888, 1018, 1.1, -0.5);
    for (const [x, variant, size] of [[676, 1, 1.1], [1262, 2, 1.3]] as const) lay(oldGold(variant), x, 1098, size, x);
    lay(casket(0), 470, 1086, 1.2, -0.06);
    lay(casket(2), 1420, 1088, 1.16, 0.08);
    for (const [x, y] of posts) lay(papyrusLamp(), x, y, 0.98);
    for (const [x, y] of bowls) lay(papyrusLamp(), x, y, 1.24);
};

const tomb = (toys: Diorama): void => {
    toys.top = 170;
    layPavement(toys);
    laySun(toys);
    paintFloor(toys.print(-1.2, 1.5));
    laySand(toys);
    layWall(toys);
    layThings(toys);
    for (const [x, y] of posts) toys.light([x, y + 26, 96], 330, "#ff9a48", 0.95);
    for (const [x, y] of bowls) toys.light([x, y + 22, 100], 370, "#ff9a48", 1);
    toys.light([960, 540, 300], 700, "#ffe6bd", 0.95);
};
export const drawTomb = (context: Paint): boolean => drawToyLayer(context, "coinRush", "tomb", tomb, torchlit);

const minted = (kind: "silver" | "gold"): Wanted => flatToy(`tomb coin ${kind}`, [50, 50], (mould) => {
    const isGold = kind === "gold";
    const [reach, rim, field, sign] = isGold ? [22, "#ffbf2e", "#f0a51c", "#9a5a12"] : [18, "#cdd4dd", "#a9b4c2", "#5d6878"];
    const arc = (from: number, to: number, up: number): Vec[] => Array.from({ length: 41 }, (_, step) => { const turn = from + ((to - from) * step) / 40; return [Math.cos(turn) * (reach - 2.7), Math.sin(turn) * (reach - 2.7), up]; });
    mould.lathe(gloss(field), 0, 0, 0, eased([[0, 0], [reach - 1, 0], [reach - 1.4, 2], [0, 3]], [0, 1, 1, 0]), 48);
    mould.tube(gloss(rim), arc(0, whole, 2.4), 2.7, 12);
    mould.tube({ kind: "glow", colour: "#ffffff", glow: 0.5 }, arc(Math.PI * 1.06, Math.PI * 1.48, 4.7), (share) => 0.4 + 0.8 * Math.sin(share * Math.PI), 8);
    if (isGold) mould.within(spun(-Math.PI / 2), () => mould.slab(clay(sign), [starred(5, 12.4, 6)], 2, 2, 0.6));
    else mould.slab(clay(sign), [softly([[0, -6.6], [6.6, 0], [0, 6.6], [-6.6, 0]], 1.8, true)], 2, 2, 0.6);
});
const coins = { silver: minted("silver"), gold: minted("gold") };
export const showCoin = (context: Paint, kind: keyof typeof coins, x: number, y: number): boolean => showToy(context, coins[kind], x, y);

const fireOf = (phase: number): Wanted => ({ key: `tomb fire ${phase}`, box: [48, 62, 16], floats: true, build: bowlFire(phase) });
const fires = Array.from({ length: firePhases }, (_, phase) => fireOf(phase));
export const stirTomb = (context: Paint, now: number, runners: readonly { x: number; y: number }[], hasGold: boolean): void => {
    keepToys(context, [coins.silver, coins.gold], 1, true);
    inMood(blaze, () => keepToys(context, fires, 1, true));
    for (const [place, [x, y, size]] of [...posts.map(([x, y]) => [x, y - 29, 0.8] as const), ...bowls.map(([x, y]) => [x, y - 36, 1] as const)].entries()) {
        drawStill(context, "halo tomb torch", [x, y - 14, 260, 260], (still) => drawGlow(still, 0, 0, 126, "#ff9a3c"));
        inMood(blaze, () => showToy(context, fires[Math.floor(now / 85 + place * 3.1) % firePhases], x, y, { size }));
    }
    inMood(torchlit, () => {
        keepToys(context, [...mummyHands, ...cobras], 1, true);
        const beat = Math.floor(now / 95) % (hasGold ? 6 : 34);
        showToy(context, mummyHands[beat < 4 ? 4 - beat : 0], coffin[0] + 37, coffin[1] - 38);
        const [x, y] = snake;
        const near = Math.min(...runners.map((spot) => Math.hypot(spot.x - x, spot.y - y)), 400);
        const up = Math.min(1, Math.max(0, (near - 90) / 90)) * (0.86 + 0.14 * Math.sin(now / 900));
        context.save();
        context.beginPath();
        context.rect(x - 40, y - 140, 80, 113);
        context.moveTo(x + 11, y - 27);
        context.ellipse(x, y - 27, 11, 6, 0, 0, Math.PI);
        context.clip();
        showToy(context, cobras[Math.floor(now / 85) % cobras.length], x, y - 34 + 52 * (1 - up));
        context.restore();
    });
    context.save();
    context.strokeStyle = "rgba(226, 190, 128, 0.55)";
    context.lineWidth = 2.4;
    context.lineCap = "round";
    context.setLineDash([5, 9]);
    context.lineDashOffset = -now / 3.4;
    context.beginPath();
    context.moveTo(664, 0);
    context.lineTo(664, 106);
    context.stroke();
    context.restore();
};

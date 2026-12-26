import { alpha, boardWidth, drawGlow, glideOf } from "../../Theme.ts";
import type { Diorama } from "../Diorama.ts";
import { flatToy, showToy } from "../Front.ts";
import { armchair, books, clock, dish, houseplant, suitcase } from "../Indoors.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { of } from "../Outdoors.ts";
import { luck, whole } from "../Props.ts";
import { brassy, conductorCap, dachshundHead, hiltStation, lemonSlice, linePole, nightFir, oblong, railTicket, shadeFringe, shadeLamp, teaGlass, ticketPunch, travelBag } from "../Saloon.ts";
import type { Mood } from "../Stage.ts";
import { lean } from "../Stage.ts";
import type { Build, Wanted } from "../Toys.ts";
import { drawToy } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
export const saloon: Partial<Mood> = { tint: [0.82, 0.73, 0.72], front: 2, contrast: 1.1, richness: 1.14, pool: [960, 540, 1300, 0.3] };
const mahogany: Skin = { kind: "wood", colour: "#6a3626" };
const plush = "#93364a";
const panes = [[64, 610], [664, 1256], [1310, 1856]] as const;
const curtain = 46;
const sill = 112;
const [top, bottom] = [126, 976];
export const tableOf = (deck: number) => ({ x: deck - 84, y: top, width: boardWidth - 2 * deck + 168, height: bottom - top });

const throughPanes = (context: Paint | OffscreenCanvasRenderingContext2D): void => {
    context.save();
    context.beginPath();
    for (const [left, right] of panes) context.roundRect(left + curtain, 8, right - left - curtain * 2, sill - 8, 4);
    context.clip();
};
const layWindow = (toys: Diorama, print: OffscreenCanvasRenderingContext2D): void => {
    const { loose } = toys;
    loose.box({ kind: "paper", colour: "#5d74a8" }, 960, 54, -14, 2000, 130, 10, 1);
    throughPanes(print);
    const night = print.createLinearGradient(0, 0, 0, sill);
    for (const [share, tone] of [[0, "#18244f"], [0.6, "#34508c"], [0.86, "#6c86bd"], [1, "#a9bbdf"]] as const) night.addColorStop(share, tone);
    print.fillStyle = night;
    print.fillRect(0, 0, boardWidth, sill + 6);
    print.fillStyle = "#dfe8fb";
    for (let star = 0; star < 46; star++) { print.globalAlpha = 0.3 + 0.5 * luck(star, 1); print.beginPath(); print.arc(star * 42 + 30 * luck(star, 2), 6 + 44 * luck(star, 3), 0.8 + luck(star, 4), 0, whole); print.fill(); }
    print.globalAlpha = 1;
    print.fillStyle = "#f4e7c4";
    print.beginPath();
    print.arc(1404, 34, 15, 0, whole);
    print.fill();
    for (const [tone, base, up, seed] of [["#4d679f", 84, 34, 0], ["#8ba4d3", 98, 15, 5]] as const) {
        print.fillStyle = tone;
        print.beginPath();
        print.moveTo(0, sill + 6);
        for (let x = 0; x <= boardWidth; x += 24) print.lineTo(x, base - up * (0.5 + 0.32 * Math.sin(x / 130 + seed) + 0.18 * Math.sin(x / 47 + seed * 2)));
        print.lineTo(boardWidth, sill + 6);
        print.fill();
    }
    print.restore();
    loose.slab(mahogany, [oblong(-60, -60, 1980, top, 4), ...panes.map(([left, right]) => oblong(left, 8, right, sill, 12))], -6, 16, 3);
    for (const [left, right] of panes) {
        loose.tube(brassy, oblong(left - 5, 3, right + 5, sill + 5, 14).map(([x, y]): Vec => [x, y, 10]), 1.6, 6);
        for (const [edge, side] of [[left, 1], [right, -1]] as const) {
            loose.sheet({ kind: "cloth", colour: plush }, 19, 3, (across, down) => [edge + side * (across * (curtain + 6) - 6), -6 + down * (sill + 2), 14 + 5 * Math.cos(across * whole * 2.5)], side);
            loose.box(brassy, edge + side * 20, 84, 18, curtain + 10, 6, 5, 2);
            for (let strand = 0; strand < 8; strand++) loose.tube({ kind: "cotton", colour: "#dba659" }, [[edge + side * (strand * 6.4), sill - 5, 17], [edge + side * (strand * 6.4), sill + 4, 15]], 1.9, 5);
        }
    }
    loose.box({ kind: "wood", colour: "#7d4430" }, 960, sill + 11, 6, 2040, 16, 8, 3);
};

const layCarpet = (print: OffscreenCanvasRenderingContext2D, left: number, right: number): void => {
    const petal = (x: number, y: number, reach: number, tone: string, count: number) => {
        print.fillStyle = tone;
        for (let each = 0; each < count; each++) { print.beginPath(); print.ellipse(x + Math.cos((each / count) * whole) * reach, y + Math.sin((each / count) * whole) * reach, reach * 0.62, reach * 0.3, (each / count) * whole, 0, whole); print.fill(); }
    };
    print.save();
    print.beginPath();
    print.rect(0, sill + 20, boardWidth, 1000);
    print.clip();
    print.globalAlpha = 0.55;
    for (let row = 0; row < 14; row++) for (let column = 0; column < 28; column++) {
        const [x, y] = [column * 74 + (row % 2) * 37 - 20, 152 + row * 74];
        if (x > left + 50 && x < right - 50 && y < bottom - 40) continue;
        print.strokeStyle = "#c99a55";
        print.lineWidth = 2;
        print.beginPath();
        print.moveTo(x - 37, y);
        print.quadraticCurveTo(x - 8, y - 8, x, y - 37);
        print.quadraticCurveTo(x + 8, y - 8, x + 37, y);
        print.quadraticCurveTo(x + 8, y + 8, x, y + 37);
        print.quadraticCurveTo(x - 8, y + 8, x - 37, y);
        print.stroke();
        petal(x, y, 9, "#b8504a", 8);
        petal(x + 37, y + 37, 6, "#d9b070", 6);
    }
    print.restore();
};

const lampsOf = (left: number, right: number): readonly (readonly [x: number, y: number, shade: string])[] => [[left + 32, 192, "#e08a4c"], [right - 32, 190, "#cf5f52"], [left + 32, 962, "#cf5f52"], [right - 32, 960, "#e08a4c"]];
const teaOf = (left: number, right: number): readonly Flat[] => [[left + 27, 336], [right - 30, 640]];

export const layCar = (toys: Diorama, left: number): void => {
    const { loose } = toys;
    const right = boardWidth - left;
    loose.box({ kind: "felt", colour: "#2b3c68" }, 960, 600, -40, 2080, 1100, 28, 4);
    const print = toys.print();
    layWindow(toys, print);
    layCarpet(print, left, right);

    const cloth = [left + 58, top + 20, right - 58, bottom - 36] as const;
    loose.slab({ kind: "felt", colour: "#2f7350" }, [oblong(cloth[0] - 12, cloth[1] - 12, cloth[2] + 12, cloth[3] + 12, 40)], -12, 12, 1);
    loose.slab(mahogany, [oblong(left, top, right, bottom + 10, 58), oblong(cloth[0], cloth[1], cloth[2], cloth[3] + 11, 40)], -12, 27, 5);
    loose.slab({ kind: "wood", colour: "#a8703c" }, [oblong(left + 46, top + 12, right - 46, bottom - 14, 50), oblong(left + 49, top + 15, right - 49, bottom - 17, 47)], 14, 1.6, 0.4);
    const rail = oblong(left + 7, top + 6, right - 7, bottom + 2, 52);
    loose.tube(brassy, [...rail, rail[0]].map(([x, y]): Vec => [x, y, 25]), 3.6, 8);
    for (const [index, [x, y]] of rail.entries()) if (index % 3 === 0) loose.lathe(brassy, x, y, 14, eased([[0, 0], [4, 0], [1.8, 4], [1.8, 11], [0, 11]], 0.6), 12);
    for (let x = left + 150; x < right - 80; x += 164) for (const y of [top + 6, bottom + 2]) loose.lathe(brassy, x, y, 14, eased([[0, 0], [4, 0], [1.8, 4], [1.8, 11], [0, 11]], 0.6), 12);
    print.clearRect(left, top - 12, right - left, bottom - top + 32);
    print.strokeStyle = alpha("#e6c078", 0.5);
    print.lineWidth = 2;
    print.beginPath();
    print.roundRect(cloth[0] + 9, cloth[1] + 7, cloth[2] - cloth[0] - 18, cloth[3] - cloth[1] - 14, 32);
    print.stroke();

    const thing = (mould: Mould, x: number, y: number, z: number, size: number, turn: number, tint = "#ffffff", other = tint) => toys.copy(mould, placed(moved(x, y, z), sized(size, size * lean, size * lean), spun(turn)), tint, other);
    for (const [x, y, shade] of lampsOf(left, right)) { thing(shadeLamp(), x, y, 15, 2.35, x, shade, "#f0c878"); toys.light([x + (x < 960 ? 20 : -20), y, 185], 640, "#ffb468", 2.1); }
    for (const [x, y] of teaOf(left, right)) thing(teaGlass(), x, y, 15, 2.5, x < 960 ? 2.4 : 0.5);
    for (const [x, y, turn, tint, other] of [[left + 28, 520, 1.2, "#e3c98f", "#b5483f"], [left + 31, 548, 1.72, "#cfd6c0", "#3f6f8c"], [right - 28, 846, 1.4, "#e3c98f", "#3f6f8c"]] as const) thing(railTicket(), x, y, 15 + (y === 548 ? 1.4 : 0), 1.9, turn, tint, other);
    thing(ticketPunch(), right - 29, 780, 15, 1.7, 1.7);
    thing(clock(5, 1312), left + 27, 752, 15, 1.7, -1.75, "#e2ab62", "#e2ab62");
    thing(dish(0), right - 31, 384, 15, 1.7, 0, "#4f6f96", "#4f6f96");
    for (let biscuit = 0; biscuit < 6; biscuit++) loose.lathe({ kind: "clay", colour: of(["#c98d4c", "#a8652f", "#d9a86a"], biscuit) }, right - 31 + Math.cos(biscuit * 2.4) * (biscuit ? 11 : 0), 382 + Math.sin(biscuit * 2.4) * (biscuit ? 9 : 0), 18 + (biscuit < 3 ? 4 : 0), eased([[0, 0], [8, 0], [8, 3], [0, 4]], [0, 1, 1.4, 0]), 18);

    for (const [x, y, turn, variant] of [[left - 92, 352, -1.42, 1], [right + 92, 380, 1.72, 1], [right + 96, 812, 1.44, 0], [516, 1092, Math.PI + 0.06, 1], [946, 1096, Math.PI - 0.05, 0], [1424, 1092, Math.PI + 0.03, 1]] as const) thing(armchair(variant), x, y, -12, 4.1, turn, "#5f3426", plush);
    thing(travelBag(), left - 104, 822, -12, 4.2, 0.14, "#b9803f");
    toys.copy(conductorCap(), placed(moved(right + 74, 376, 58), sized(2.7, 2.7 * lean, 2.7 * lean), spun(-0.3), spun(0.75, 0)));
    thing(books(2), left - 82, 366, 55, 1.7, 0.5);
    if (left > 300) for (const [mould, x, y, size, turn, tint] of [[suitcase(2), 96, 330, 3.4, 0.5, "#8a5a3a"], [suitcase(0), 150, 470, 2.8, 0.2, "#3f6f72"], [houseplant(1), 92, 860, 3.4, 0, "#c98a4a"], [suitcase(1), 1822, 420, 3.2, -0.4, "#a8653a"], [houseplant(2), 1830, 850, 3.4, 0, "#c98a4a"]] as const) thing(mould, x, y, -12, size, turn, tint);
};

const ink: Skin = { kind: "clay", colour: "#27304e" };
const ringed = (reachX: number, reachY: number, x = 0, y = 0): Vec[] => Array.from({ length: 49 }, (_, step): Vec => [x + Math.cos((step / 48) * whole) * reachX, y + Math.sin((step / 48) * whole) * reachY, 6.8]);
const layBack: Build = ({ loose }) => {
    const [wide, high] = [57, 72];
    loose.slab({ kind: "paper", colour: "#efe4cb" }, [oblong(-75, -90, 75, 90, 14)], 0, 5, 1.6);
    loose.slab({ kind: "clay", colour: "#a83a38" }, [oblong(-68, -83, 68, 83, 7)], 4, 2, 0.7);
    for (let from = -high * 2; from < wide * 2; from += 19) for (const flip of [-1, 1]) {
        const [start, end] = [Math.max(0, from), Math.min(wide * 2, from + high * 2)];
        loose.tube({ kind: "clay", colour: "#cc6a58" }, [[flip * (start - wide), start - from - high, 6], [flip * (end - wide), end - from - high, 6]], 0.55, 4);
    }
    loose.tube(brassy, [[-wide, -high, 6.2], [wide, -high, 6.2], [wide, high, 6.2], [-wide, high, 6.2], [-wide, -high, 6.2]], 0.9, 6);
    loose.slab({ kind: "clay", colour: "#7f2b33" }, [ringed(37, 43).slice(0, -1).map(([x, y]): Flat => [x, y])], 5.6, 1, 0.3);
    loose.tube(brassy, ringed(35, 41), 1.3, 6);
    loose.tube(brassy, ringed(12, 12), 2, 8);
    for (let spoke = 0; spoke < 3; spoke++) loose.within(spun((spoke / 3) * Math.PI), () => loose.box(brassy, 0, 0, 6.4, 23, 1.8, 1.2, 0.5));
    loose.ball(brassy, 0, 0, 7.4, 3.4, 3.4, 2);
    for (const side of [-1, 1]) for (let feather = 0; feather < 4; feather++) loose.tube(brassy, [[side * 13, 4 - feather * 3.4, 7], [side * (20 - feather), 1 - feather * 4.6, 7.4], [side * (30 - feather * 2.6), -2 - feather * 6, 7]], (share) => 1.7 - share * 0.8, 6);
};
const layFront = (rim: string, sheet: string): Build => ({ loose }) => {
    loose.slab({ kind: "paper", colour: rim }, [oblong(-75, -90, 75, 90, 14)], 0, 5, 1.6);
    loose.slab({ kind: "paper", colour: sheet }, [oblong(-69, -84, 69, 84, 9)], 4, 1.6, 0.6);
    loose.lathe(ink, -51, -61, 5, eased([[0, 0], [18, 0], [18, 2], [0, 2]], 0.8), 40);
    loose.tube(brassy, ringed(18, 18, -51, -61), 0.9, 6);
};
const builds: readonly (readonly [kind: string, build: Build])[] = [["back", layBack], ["front", layFront("#efe4cb", "#f3ecdc")], ["pair", layFront("#2fae84", "#b4e2cb")]];
const cards = new Map(builds.map(([kind, build]): [string, Wanted] => [kind, { key: `pairUp ${kind}`, box: [186, 222], build }]));
export const drawCard = (context: Paint, kind: string, x: number, y: number): boolean => {
    const { key, box, build } = cards.get(kind)!;
    return drawToy(context, key, x, y, box, build, { steady: true, others: () => [...cards.values()] });
};

const firs = [0, 1, 2].map((variant) => flatToy(`pairUp fir ${variant}`, [46, 104, 40], (mould) => nightFir(mould, variant)));
const pole = flatToy("pairUp pole", [40, 110, 36], linePole);
const station = flatToy("pairUp station", [440, 116, 36], hiltStation);
const lemon = flatToy("pairUp lemon", [18, 18], lemonSlice);
const dachshunds = [0.9, 0.74, 0.57, 0.41, 0.25].map((turn, look): Wanted => ({ key: `pairUp dachshund ${look}`, box: [170, 170, 20], floats: true, build: (toys) => toys.copy(dachshundHead(), placed(moved(0, 0, 60), sized(4.3, 4.3 * lean, 4.3 * lean), spun(turn))) }));
const stationAt = (now: number): number => 2300 - ((now + 18600) % 26000) * 0.3;

const drawLandscape = (context: Paint, now: number): void => {
    throughPanes(context);
    for (const [count, speed, size, row, seed] of [[15, 0.022, 0.56, 98, 1], [9, 0.09, 0.98, 118, 7]] as const) for (let tree = 0; tree < count; tree++) {
        const span = 2100 / count;
        const x = 2010 - ((tree * span + span * 0.7 * luck(tree, seed) + now * speed) % 2100);
        showToy(context, firs[(tree * 2 + (tree % 5)) % 3], x, row + 3 * luck(tree, seed + 1), { size: size * (0.8 + 0.4 * luck(tree, seed + 2)) });
    }
    showToy(context, station, stationAt(now), 112);
    for (let post = 0; post < 3; post++) showToy(context, pole, 2010 - ((post * 700 + now * 0.15) % 2100), 118);
    context.fillStyle = alpha("#e8effc", 0.75);
    context.beginPath();
    for (let flake = 0; flake < 34; flake++) {
        const [x, y, reach] = [2000 - ((flake * 61 + now * (0.1 + 0.07 * luck(flake, 1))) % 2060), (110 * luck(flake, 2) + now * 0.012) % 110, 1 + 1.2 * luck(flake, 3)];
        context.moveTo(x + reach, y);
        context.arc(x, y, reach, 0, whole);
    }
    context.fill();
    context.restore();
};

export const stirCar = (context: Paint, now: number, left: number): void => {
    const right = boardWidth - left;
    drawLandscape(context, now);
    const passing = stationAt(now);
    if (passing > -300 && passing < 2200) {
        context.save();
        context.globalCompositeOperation = "lighter";
        context.globalAlpha = 0.3;
        for (const aside of [-104, 0, 104]) { context.save(); context.transform(1, 0, 0, 0.5, passing + aside * 1.3, 150); drawGlow(context, 0, 0, 120, "#c98a3c"); context.restore(); }
        context.restore();
    }
    for (const [index, [x, y]] of lampsOf(left, right).entries()) {
        context.save();
        context.translate(x, y - 12);
        context.rotate(0.05 * Math.sin(now / 420 + index * 1.9));
        drawToy(context, "pairUp fringe", 0, 0, [100, 100, 30], ({ loose }) => loose.within(sized(2.35, 2.35 * lean, 2.35 * lean), () => shadeFringe(loose, "#dba659")), { floats: true });
        context.restore();
    }
    for (const [index, [x, y]] of teaOf(left, right).entries()) showToy(context, lemon, x + 1.4 * Math.sin(now / 300 + index), y - 33 + 0.8 * Math.sin(now / 210), { turn: 0.3 * Math.sin(now / 900 + index * 2) });
    if (left > 160) {
        showToy(context, dachshunds[Math.round(4 * glideOf("pairUp dachshund", Math.sin(now / 1700) > 0.2, now, 320))], left - 108, 802 + 2 * Math.sin(now / 260), { others: () => dachshunds });
    }
};

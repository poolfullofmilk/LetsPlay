import type { Point } from "../../Contract.ts";
import type { DontSpillView } from "../../MiniGames/DontSpill.ts";
import { drawGlow } from "../../Theme.ts";
import { cat, dog } from "../Beasts.ts";
import { clay, gloss } from "../Clay.ts";
import { aegean, agave, blueChapel, bougainvillea, cubeHouse, figTree, glowing, islandFerry, lime, litPane, melonMoped, oilTin, pricklyPear, reedRoof, tavernaChair, threeFriends, tumbler, tumblers, wallLantern } from "../Cyclades.ts";
import type { Diorama } from "../Diorama.ts";
import { flatToy, showToy, standing } from "../Front.ts";
import { flask, fruit } from "../Indoors.ts";
import { blend, colourOf, froth } from "../Isle.ts";
import { cypress, pithos } from "../Knossos.ts";
import { boat, bush, model } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { lumps, moved } from "../Mould.ts";
import { of, ringOf } from "../Outdoors.ts";
import { facade, fieldstone, formed, luck, squat, whole } from "../Props.ts";
import { splinedFlat } from "../RaceTrack.ts";
import type { Mood } from "../Stage.ts";
import { rise } from "../Stage.ts";
import { bandsman, bloomingHedge, dancers, lavenderBed, laidTable, lilyPond, pebbled, servingTray, spilled, stoneFountain, taverner } from "../Taverna.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, drawToyLayer, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
type Centre = DontSpillView["centre"];
const lights: readonly Partial<Mood>[] = [
    { lamp: [-0.6, -0.36, 0.71], spread: 0.16, tint: [1.18, 0.95, 0.79], dome: [0.42, 0.39, 0.5], pool: [900, 500, 1450, 0.2] },
    { tint: [0.38, 0.5, 0.86], dome: [0.27, 0.31, 0.48], front: 2, contrast: 1.1, richness: 1.14, pool: [960, 560, 1400, 0.16] },
    { lamp: [-0.5, -0.36, 0.78], tint: [1.08, 1, 0.92], dome: [0.4, 0.42, 0.48], pool: [960, 540, 1500, 0.12] },
    { tint: [0.78, 0.62, 0.86], dome: [0.33, 0.29, 0.46], front: 2.2, contrast: 1.1, richness: 1.14, pool: [960, 560, 1400, 0.16] },
];
const [left, top, right, bottom] = [170, 200, 1846, 956];
const stage = { x: 1900, y: 838, radius: 196 };
const isEvening = (look: number): boolean => look % 2 > 0;
const oak: Skin = { kind: "wood", colour: "#a9794a" };
const tile = clay("#b0694a");

const layFloor = (toys: Diorama): void => {
    toys.loose.box({ kind: "floor", colour: "#b4a68a" }, (left + right) / 2 + 50, 584, -14, right - left + 160, 772, 14, 1);
    const print = toys.print(-0.6, 0.6);
    const stones = print.createPattern(pebbled(toys.dense), "repeat")!;
    stones.setTransform(new DOMMatrix().scale(1 / toys.dense));
    print.fillStyle = stones;
    print.fillRect(left - 30, 190, right - left + 90, 770);
    for (let patch = 0; patch < 16; patch++) {
        const [x, y, reach] = [left + luck(1, patch) * 1700, top + luck(2, patch) * 760, 150 + 190 * luck(3, patch)];
        const soft = print.createRadialGradient(x, y, 0, x, y, reach);
        const tone = patch % 2 ? "255, 240, 206" : "92, 78, 66";
        soft.addColorStop(0, `rgba(${tone}, 0.13)`);
        soft.addColorStop(1, `rgba(${tone}, 0)`);
        print.fillStyle = soft;
        print.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    Object.assign(print, { strokeStyle: "rgba(62, 74, 98, 0.36)", lineCap: "round", lineJoin: "round" });
    const run = (x: number, y: number, turn: number, long: number): void => {
        const wave = long / Math.round(long / 52);
        print.save();
        print.translate(x, y);
        print.rotate(turn);
        print.lineWidth = 3.4;
        print.beginPath();
        for (const aside of [-15, 15]) { print.moveTo(0, aside); print.lineTo(long, aside); }
        print.stroke();
        print.lineWidth = 5.4;
        print.beginPath();
        for (let from = 0; from < long - 1; from += wave) {
            print.moveTo(from, 8);
            print.bezierCurveTo(from + wave * 0.3, 8, from + wave * 0.26, -8, from + wave * 0.58, -8);
            print.bezierCurveTo(from + wave * 0.86, -8, from + wave * 0.88, 3, from + wave * 0.7, 3);
        }
        print.stroke();
        print.restore();
    };
    run(left + 52, top + 30, 0, right - left - 104);
    run(right - 30, top + 52, Math.PI / 2, 380);
    run(right - 190, bottom - 30, Math.PI, right - left - 242);
    run(left + 30, bottom - 52, -Math.PI / 2, bottom - top - 104);
    print.save();
    print.beginPath();
    print.arc(stage.x, stage.y, stage.radius - 4, 0, whole);
    print.clip();
    print.clearRect(1690, 632, 260, 420);
    Object.assign(print, { strokeStyle: "rgba(84, 52, 30, 0.42)", lineWidth: 1.6 });
    print.beginPath();
    for (let x = 1724; x < 1930; x += 19) { print.moveTo(x, 640); print.lineTo(x, 1040); for (let end = 660 + 90 * luck(x, 3); end < 1040; end += 130) { print.moveTo(x, end); print.lineTo(x + 19, end); } }
    print.stroke();
    print.restore();
};

const deep = -118;
const shoreAt = (x: number): number => 40 + 26 * lumps(x / 330, 2.2, 5) - 34 * Math.exp(-(((x - 1196) / 120) ** 2)) + 14 * Math.exp(-(((x - 830) / 160) ** 2));
const hillAt = (x: number, share: number): Vec => {
    const [y, step] = [196 + (shoreAt(x) - 196) * share, share * 5 + 0.4 * lumps(x / 190, share * 2, 1)];
    return [x, y, -7 + (deep + 5) * Math.min(1, share * 0.94 + 0.03 * Math.sin(step * whole)) + 5 * lumps(x / 60, share * 4, 8) * share];
};
const cubes = [[236, 0.72, 0, 0.8], [272, 0.44, 1, 0.86], [310, 0.76, 3, 0.8], [330, 0.4, 2, 0.84], [372, 0.66, 4, 0.82], [408, 0.36, 0, 0.88], [420, 0.8, 3, 0.78], [462, 0.56, 2, 0.8], [498, 0.3, 4, 0.84], [900, 0.5, 3, 0.8], [1064, 0.6, 0, 0.8], [1098, 0.34, 4, 0.9], [1122, 0.72, 1, 0.8], [1290, 0.4, 2, 0.86], [1330, 0.64, 3, 0.8], [1364, 0.32, 0, 0.88], [1440, 0.5, 1, 0.8], [1822, 0.5, 4, 0.8]] as const;
const layBay = (toys: Diorama, look: number): void => {
    const { loose } = toys;
    const [shallow, clear, blue] = of([["#8fb3a2", "#5b86a0", "#4e5c92"], ["#3f8a98", "#22597f", "#1b3c68"], ["#58b3b4", "#2f88ab", "#24608f"], ["#5a8f9c", "#3a6690", "#30467e"]], look).map(colourOf);
    formed(loose, "sea", 90, 9, (across, down) => [-90 + across * 2100, 86 - down * 190, deep], (across, down) => {
        const away = shoreAt(-90 + across * 2100) - (86 - down * 190);
        return away < 26 ? blend(shallow, clear, Math.max(0, away / 26)) : blend(clear, blue, Math.min(1, (away - 26) / 46));
    }, false);
    const [dry, olive, rock, sand] = ["#ab9c62", "#8c9054", "#b3976f", "#cfbb90"].map(colourOf);
    formed(loose, "sand", 130, 17, (across, down) => hillAt(-90 + across * 2100, down * 1.04), (across, down) => (down > 0.94 ? sand : blend(blend(dry, olive, 0.5 + 0.9 * lumps(across * 34, down * 5, 3)), rock, Math.max(0, down * 1.5 - 0.7))), false);
    for (const [at, share] of [0.3, 0.5, 0.7].entries()) for (let stone = 0; stone < 58; stone++) {
        const [x, y, z] = hillAt(60 + stone * 31 + at * 13 + 12 * luck(at, stone), share + 0.03 * lumps(stone / 5, at, 2));
        if (luck(at + 5, stone) > 0.34) toys.put(fieldstone(stone + at), x, y, { z: z - 1, size: 0.56 + 0.3 * luck(9, stone), turn: stone, tint: of(["#c0ad88", "#ab977a", "#cbb998"], stone + at) });
    }
    froth(loose, Array.from({ length: 90 }, (_, step): Flat => [-60 + step * 23, shoreAt(-60 + step * 23) - 1]), deep + 0.8, 1.2, (share) => 2.4 + 1.6 * lumps(share * 40, 1, 2));
    for (let plant = 0; plant < 74; plant++) {
        const [x, share] = [30 + plant * 25.4 + 14 * luck(4, plant), 0.12 + 0.72 * luck(6, plant)];
        if (cubes.some(([atX, at]) => Math.abs(atX - x) < 24 && Math.abs(at - share) < 0.3) || Math.abs(x - 1196) < 50) continue;
        const [, y, z] = hillAt(x, share);
        const isTall = plant % 7 === 3;
        toys.put(isTall ? cypress(plant) : bush(plant), x, y, { z: z - 2, size: isTall ? 0.5 : 0.5 + 0.28 * luck(8, plant), turn: plant, tint: of(["#7f9360", "#8fa06c", "#6d8452"], plant) });
    }
    for (const [x, share, variant, size] of cubes) { const [, y, z] = hillAt(x, share); toys.put(cubeHouse(variant, look !== 2 && luck(x, 1) < (isEvening(look) ? 0.9 : 0.4)), x, y, { z, size, turn: (luck(x, 2) - 0.5) * 0.3 }); }
    for (const [x, row, size, turn, hasSail] of [[412, 106, 0.5, 0.2, 0], [470, 98, 0.44, 2.7, 0], [1034, 100, 0.56, 0.4, 1], [1500, 103, 0.5, -0.3, 0], [1846, 98, 0.6, 2.9, 1]] as const) toys.put(boat(hasSail > 0), x, row + rise * deep, { z: deep, size, turn, tint: of(["#c9553f", "#2d6fa6", "#d8a02f"], x) });
    toys.put(blueChapel(isEvening(look)), 1196, shoreAt(1196) + 26, { z: deep + 20, size: 0.98, turn: -0.08 });
    for (let stone = 0; stone < 16; stone++) toys.put(fieldstone(stone), 1130 + stone * 8.6, shoreAt(1130 + stone * 8.6) + 3 - 5 * luck(3, stone), { z: deep, size: 0.9 + luck(5, stone), turn: stone, tint: "#a08a6c" });
};

const wallOf = (spots: readonly Flat[], half: number, high: number) => (toys: Diorama): void => toys.lane(lime, splinedFlat(spots, 5), [[half, 0], [half, high - 5], [half * 0.72, high - 0.6], [0, high], [-half * 0.72, high - 0.6], [-half, high - 5], [-half, -20]]);
const layWalls = (toys: Diorama, look: number): void => {
    const isLit = look !== 2;
    wallOf([[60, 192], [520, 192], [548, 190], [562, 168], [580, 156], [784, 155], [800, 168], [812, 190], [840, 192], [1200, 193], [1502, 192], [1528, 188], [1538, 164], [1558, 154], [1752, 152], [1768, 166], [1778, 188], [1800, 192], [1840, 192], [1857, 206], [1857, 300], [1857, 612]], 8, 17)(toys);
    toys.loose.box(tile, 680, 180, -4, 216, 40, 9, 1.4);
    toys.loose.box({ kind: "stone", colour: "#b0a184" }, 1654, 180, -4, 212, 40, 8, 1.4);
    for (let slab = 0; slab < 8; slab++) toys.loose.box(clay(of(["#bc7452", "#a9623f", "#b56c4b"], slab)), 586 + slab * 27, 180, 4, 25.4, 38, 1.8, 0.8);
    threeFriends(toys, 674, 186, 1.36);
    melonMoped(toys, 1668, 184, 1.04, 0.12, "#c65a3c");
    for (const [x, variant, size] of [[214, 1, 1.1], [246, 0, 0.94], [470, 3, 1], [866, 2, 1.1], [1010, 0, 0.9], [1036, 1, 1.06], [1390, 3, 1.08], [1470, 2, 0.94], [1812, 1, 1]] as const) toys.put(oilTin(variant), x, 191, { z: 16, size: size * 0.86, turn: (luck(x, 1) - 0.5) * 0.7 });
    for (const x of [356, 944, 1250, 1512]) { toys.put(wallLantern(isLit), x, 192, { z: 16.4, size: 1.12 }); if (isLit) toys.light([x, 206, 34], isEvening(look) ? 240 : 150, "#ffbe68", isEvening(look) ? 1.5 : 0.5); }
    toys.put(pithos(2), 832, 178, { z: 0, size: 0.6, tint: "#b9694a" });
};

const layBar = (toys: Diorama, look: number): void => {
    const { loose } = toys;
    const isLit = look !== 2;
    loose.box({ kind: "floor", colour: "#86644a" }, 40, 575, -14, 170, 764, 12, 1);
    loose.box(lime, 34, 206, -10, 138, 80, 124, 5);
    loose.box(clay("#b9aa8a"), 34, 206, 112, 124, 66, 3, 1.4);
    facade(loose, 62, 246, 0, () => {
        loose.box(aegean, 0, -31, 0, 34, 62, 2.4, 0.8);
        for (const x of [-8, 8]) loose.box({ ...aegean, colour: "#3b82b8" }, x, -31, 1.6, 14, 56, 2, 0.8);
        loose.ball(gloss("#d8a548"), 2, -30, 5, 1.7);
        loose.box(aegean, -44, -52, 0, 26, 32, 2.4, 0.8);
        loose.box(litPane(isLit), -44, -52, 1.8, 18, 24, 1.4, 0.4);
        for (const [at, tone] of ["#c43c2e", "#d8542e", "#b02c28", "#cf4a30", "#c43c2e", "#d8542e"].entries()) loose.ball(gloss(tone), -22 + (at % 2) * 4, -84 + at * 5.4, 3, 2.4, 4, 2.2);
    });
    toys.put(wallLantern(isLit), 90, 250, { z: 74, size: 1.1 });
    loose.box({ ...oak, colour: "#7d5a3c" }, -2, 640, 0, 56, 600, 58, 3);
    for (const [z, y] of [[2, 932], [31, 932]] as const) { loose.box(clay("#4b3b30"), -2, 938.8, z, 48, 4, 24, 1); for (let at = 0; at < 4; at++) toys.put(flask(at + (z > 9 ? 2 : 0)), -19 + at * 12, y + 11, { z: z + 1, size: 0.86, tint: of(["#5f8f56", "#c79a3a", "#3f7fae"], at) }); }
    const counter = 27;
    loose.box({ kind: "painted", colour: "#3a7aa8", along: 1 }, 141, 578, 0, 52, 750, counter - 4, 2);
    loose.box(clay("#4682aa"), 140, 578, counter - 5, 60, 756, 5, 2);
    for (const x of [120, 140, 160]) loose.box(clay("#2f6890"), x, 578, counter - 0.5, 1.4, 750, 0.8, 0.3);
    facade(loose, 141, 953.4, 0, () => { for (const x of [-18, -6, 6, 18]) loose.box({ ...aegean, colour: "#4a8cba" }, x, -11, 0, 10.4, 19, 2, 0.8); });
    for (const [y, turn, count] of [[258, 0.3, 5], [352, 1.1, 5], [468, -0.4, 4], [566, 0.8, 5], [684, 0.1, 5], [774, 1.7, 3], [886, -0.7, 5]] as const) toys.put(servingTray(count, 0), 141, y + 8, { z: counter + 1, size: 0.5, turn });
    for (const [x, y, variant, size] of [[126, 410, 5, 0.8], [140, 416, 5, 0.74], [132, 420, 5, 0.8], [154, 630, 0, 0.8], [142, 634, 5, 0.8]] as const) toys.put(fruit(variant), x, y, { z: counter, size });
    for (const [x, y, variant] of [[126, 522, 0], [152, 516, 4], [128, 728, 1], [138, 732, 3], [126, 838, 2]] as const) toys.put(flask(variant), x, y, { z: counter, size: 0.92 });
    loose.within(moved(13, 652, 101), () => reedRoof(loose, 118, 580, 4));
    for (const y of [370, 650, 932]) loose.post(aegean, 66, y, -4, 3.4, 98, 1);
    toys.put(cat(0, "sleep"), 34, 862, { z: 98, size: 0.9, turn: 0.5 });
    toys.put(figTree(), 34, 640, { size: 1.3, turn: 0.7 });
    if (isLit) for (const [y, power] of [[330, 1.1], [520, 1.3], [730, 1.3], [930, 1.1]]) toys.light([116, y, 74], isEvening(look) ? 260 : 170, "#ffb65c", power * (isEvening(look) ? 1.5 : 0.5));
};

const layStage = (toys: Diorama, look: number): void => {
    const { loose } = toys;
    const round = (inset: number): Flat[] => squat(ringOf(stage.radius - inset, 0, 90).slice(1).map(([x, y]): Flat => [stage.x + x, stage.y + y]), 13);
    loose.slab(lime, [round(0)], 0, 13, 3);
    loose.slab({ kind: "painted", colour: "#3a7aa8" }, [round(11)], 12, 2, 0.6);
    loose.slab({ kind: "floor", colour: "#b58452" }, [round(17)], 13, 1.6, 0.6);
    toys.print(14, 15.4);
    for (let bulb = 0; bulb < 15; bulb++) {
        const turn = Math.PI * (0.56 + bulb * 0.062);
        loose.ball(glowing(look !== 2), stage.x + Math.cos(turn) * 190, stage.y - 4 + Math.sin(turn) * 180, 15, 3.6);
    }
    for (const [x, y, turn] of [[1766, 812, 0.5], [1846, 758, 0.1]] as const) toys.put(tavernaChair(), x, y, { z: 14, size: 1.76, turn, tint: "#2d6fa6" });
    toys.put(pithos(1), 1886, 694, { z: 13, size: 0.66, tint: "#b9694a" });
    if (look !== 2) toys.light([1800, 880, 120], isEvening(look) ? 330 : 220, "#ffbd6c", isEvening(look) ? 1.7 : 0.5);
};

const layGarden = (toys: Diorama, look: number): void => {
    const { loose } = toys;
    for (const [x, y, variant, size, z, turn] of [[1896, 262, 2, 1.25, -8, 0.4], [1888, 350, 0, 1.3, -6, 0], [1898, 452, 1, 1.5, -4, 1.1], [1886, 548, 2, 1.2, -8, 2.2]] as const) toys.put(bougainvillea(variant), x, y, { size, z, turn });
    for (const [x, y, variant, size, tint] of [[1874, 636, 0, 0.82, "#c07650"], [1908, 622, 2, 0.8, "#b8653f"], [1884, 236, 2, 0.66, "#b5674a"]] as const) toys.put(pithos(variant), x, y, { z: 0, size, tint, turn: x });
    loose.box(lime, 930, 963, -70, 1960, 13, 73, 2.6);
    loose.box({ kind: "sand", colour: "#8d8458" }, 960, 1060, -76, 2160, 180, 12, 2);
    for (const [x, wide] of [[330, 26], [784, 30], [1266, 26]] as const) { loose.box(aegean, x, 969.6, -34, wide, 2, 20, 0.8); loose.box(litPane(look !== 2), x, 970.6, -31, wide - 8, 1.6, 14, 0.5); }
    const kinds: readonly (readonly [build: () => Mould, x: number, size: number, tint?: string])[] = [[() => pricklyPear(0), 92, 1], [agave, 176, 0.9], [() => bush(1), 240, 1.2, "#7f9360"], [() => bougainvillea(0), 420, 0.9], [() => bush(2), 480, 1, "#8fa06c"], [() => pricklyPear(1), 590, 1.05], [agave, 662, 0.76], [() => bush(0), 716, 1.1, "#75904f"], [() => bush(3), 880, 1.3, "#8fa06c"], [() => bougainvillea(2), 960, 0.94], [() => pithos(0), 1040, 0.62, "#b8653f"], [() => pricklyPear(0), 1130, 0.94], [() => bush(1), 1200, 1.1, "#7f9360"], [agave, 1336, 0.96], [() => bougainvillea(1), 1420, 0.94], [() => bush(2), 1494, 1.1, "#75904f"], [() => pricklyPear(1), 1590, 1], [() => pithos(2), 1652, 0.6, "#c07650"], [() => bush(0), 1712, 1.2, "#8fa06c"]];
    for (const [build, x, size, tint] of kinds) toys.put(build(), x, 996 + 9 * luck(x, 2), { z: -56, size: size * 1.12, turn: luck(x, 1) * 0.8, tint });
};

const layCentre = (toys: Diorama, { kind, wall }: Centre): void => {
    if (!wall) return;
    if (wall.radius !== undefined) (kind === "pond" ? lilyPond : stoneFountain)(toys, wall.x, wall.y, wall.radius);
    else (kind === "flowers" ? lavenderBed : bloomingHedge)(toys, wall.x, wall.y, wall.width, wall.height);
};

const layTerrace = (look: number, centre: Centre) => (toys: Diorama): void => {
    toys.floor = -124;
    layFloor(toys);
    layBay(toys, look);
    layWalls(toys, look);
    layBar(toys, look);
    layStage(toys, look);
    layGarden(toys, look);
    layCentre(toys, centre);
    toys.top = 200;
};

const lifted = (key: string, box: Wanted["box"], build: () => Mould, z = 0): Wanted => ({ key: `dontSpill ${key}`, box, floats: true, build: standing((toys) => toys.put(build(), 0, 0, { z }), 0.32) });
const leans = [-3, -2, -1, 0, 1, 2, 3];
const handTray = (count: number, lean: number): Wanted => lifted(`tray ${count} ${lean}`, [124, 96, 18, 0], () => servingTray(count, lean * 0.24), -5);
const glass = (kind: number): Wanted => lifted(`glass ${kind}`, [44, 62, 20, 0], () => model(`taverna glass ${kind}`, (mould) => tumbler(mould, kind)));
const trays = [0, 1, 2, 3, 4, 5].flatMap((count) => (count ? leans : [0]).map((lean) => handTray(count, lean)));
const glasses = tumblers.map((_, kind) => glass(kind));

const spills = tumblers.map((_, kind): Wanted => ({ key: `dontSpill spill ${kind}`, box: [122, 90, 4, 6], build: (toys) => spilled(toys, kind) }));

const tables = Array.from({ length: 9 }, (_, which) => [0, 1, 2].map((pose): Wanted => ({ key: `dontSpill table ${which} ${pose}`, box: [168, 160, 8, 10], build: (toys) => laidTable(toys, which, pose) })));

const turns = 44;
const couples = [0, 1, 2].map((which) => Array.from({ length: turns }, (_, turn): Wanted => ({ key: `dontSpill couple ${which} ${turn}`, box: [136, 130, 20, 8], build: (toys) => dancers(toys, which, (turn / turns) * whole) })));
const ways = 16;
const hounds = (["run", "stand"] as const).map((pose) => Array.from({ length: ways }, (_, way): Wanted => ({ key: `dontSpill dog ${pose} ${way}`, box: [120, 110, 12, 6], build: (toys) => toys.put(dog(0, pose), 0, 0, { size: 1.24, turn: (way / ways) * whole }) })));
const ball: Wanted = { key: "dontSpill ball", box: [40, 40, 6, 4], build: ({ loose }) => { loose.ball({ kind: "felt", colour: "#b6cf3e" }, 0, 0, 9, 9); loose.tube(clay("#e8e4cc"), Array.from({ length: 13 }, (_, step): Vec => { const turn = (step / 12) * whole; return [Math.cos(turn) * 8.8, Math.sin(turn) * 7, 9 + Math.sin(turn * 2) * 4.6]; }), 0.8, 5); } };

const bands = [0, 1, 2].map((part) => [0, 1, 2, 3].map((beat): Wanted => ({ key: `dontSpill band ${part} ${beat}`, box: [140, 140, 28, 4], floats: true, build: (toys) => bandsman(toys, part, beat) })));
const players = [[1766, 816], [1846, 762], [1800, 920]] as const;
const pouring = [0, 1, 2].map((which) => [0, 1].map((pose): Wanted => ({ key: `dontSpill keeper ${which} ${pose}`, box: [84, 96, 22, 2], floats: true, build: (toys) => taverner(toys, which, pose) })));
const keepers = [[94, 446], [92, 752], [94, 886]] as const;
const ferry = (isLit: boolean): Wanted => ({ key: `dontSpill ferry ${isLit}`, box: [130, 70, 10, 2], floats: true, build: (toys) => { toys.put(islandFerry(isLit), 0, 0, { size: 0.96 }); froth(toys.loose, [[-54, 7], [-30, 10.6], [0, 11.4], [26, 9.6], [46, 4], [54, 0]], 0, 0.8, (share) => 1.5 + 1.1 * share, false, "#cfe4e6"); } });
const petal = (kind: number): Wanted => ({ key: `dontSpill petal ${kind}`, box: [40, 34], floats: true, build: (toys) => toys.facing(0, 0, 0, () => formed(toys.loose, "felt", 18, 3, (across, down) => { const [turn, far] = [across * whole, down * (kind ? 9 : 12)]; const wide = kind ? 0.5 + 0.5 * Math.abs(Math.cos(turn * 1.5)) : 1; return [Math.cos(turn) * far * wide, Math.sin(turn) * far * wide * (kind ? 1 : 0.5), down * down * 4]; }, () => colourOf(of(["#6f9a4c", "#d44c96", "#b8327c"], kind)))) });
const petals = [0, 1, 2].map(petal);
const koi = [0, 1].map((bend): Wanted => flatToy(`dontSpill koi ${bend}`, [44, 30], (mould) => {
    const side = bend * 2 - 1;
    mould.tube(clay("#e0702a"), [[11, 0, 0], [4, side * 1.4, 0], [-6, side * -0.6, 0]], (share) => 4.6 - 2.6 * share, 10);
    mould.slab(clay("#eda04c"), [[[-5, side * -0.6], [-15, -5 + side * 3], [-12, side * 2], [-15, 5 + side * 3]]], -1, 1.4, 0.6);
    mould.ball(clay("#f0dcc0"), 5, side, 3, 3.4, 2, 1.6);
}));

const stand = (context: Paint, { key, box, build, floats }: Wanted, x: number, y: number, others?: () => readonly Wanted[]): boolean => drawToy(context, key, x, y, box, build, { floats, others });
const near = (look: number): Partial<Mood> => (isEvening(look) ? { ...lights[look], tint: [0.96, 0.84, 0.9], dome: [0.36, 0.34, 0.44] } : lights[look]);

export const drawTaverna = (context: Paint, { look, centre, tables: spots, lit, walkers, endsAt }: DontSpillView, now: number): boolean => {
    let isHere = keepToys(context, [...trays, ...glasses, ...spills, ...petals], 1, true);
    inMood(near(look), () => { isHere = keepToys(context, [...tables.flat(), ...(walkers.some((walker) => walker.dog) ? [...hounds.flat(), ball] : []), ...(walkers.some((walker) => !walker.dog) ? couples.flat() : [])]) && isHere; });
    if (!drawToyLayer(context, "dontSpill", `${look} ${JSON.stringify(centre)}`, layTerrace(look, centre), lights[look]) || !isHere) return false;
    inMood(lights[look], () => {
        const isLit = look !== 2;
        stand(context, ferry(isLit), 970 - 0.005 * Math.max(0, Math.min(76000, endsAt - now)), 112 + 0.8 * Math.sin(now / 900));
        for (let shine = 0; shine < 26; shine++) {
            const bright = Math.sin(now / 520 + shine * 2.4);
            if (bright < 0) continue;
            context.fillStyle = `rgba(${of(["255, 196, 120", "214, 226, 255", "255, 246, 224", "255, 208, 190"], look)}, ${bright * (look ? 0.42 : 0.7)})`;
            context.beginPath();
            context.roundRect(((shine * 397) % 1780) + 80 + Math.sin(now / 1700 + shine) * 10, 92 + ((shine * 13) % 26), 5 + 13 * bright, 2, 1);
            context.fill();
        }
        for (const [which, [x, y]] of keepers.entries()) stand(context, pouring[which][Math.floor(now / [170, 620, 900][which]) % 2], x, y, () => pouring[which]);
        for (const [part, [x, y]] of players.entries()) stand(context, bands[part][Math.floor(now / [195, 260, 390][part]) % 4], x, y, () => bands[part]);
    });
    if (centre.kind === "pond" && centre.wall) for (let fish = 0; fish < 3; fish++) {
        const swum = now / (2600 + fish * 500) + fish * 2.2;
        const [reach, way] = [15 + fish * 6 + 5 * Math.sin(swum * 1.7), fish % 2 ? 1 : -1];
        showToy(context, koi[Math.floor(now / 260 + fish) % 2], centre.wall.x + 4 + Math.cos(swum * way) * reach * 1.3, centre.wall.y + 2 + Math.sin(swum * way) * reach, { turn: swum * way + (way * Math.PI) / 2, size: 0.86, others: () => koi });
    }
    for (const [which, { x, y }] of spots.entries()) if (!(lit[which] <= now - 300)) inMood(near(look), () => stand(context, tables[which][0], x, y));
    return true;
};
export const drawWaiting = (context: Paint, look: number, which: number, { x, y }: Point, now: number): void => inMood(near(look), () => {
    drawGlow(context, x, y, 150, "#ffc861");
    stand(context, tables[which][1 + (Math.floor(now / 260 + which) % 2)], x, y);
});
export const drawHandTray = (context: Paint, count: number, lean: number): boolean => showToy(context, handTray(count, count ? Math.max(-3, Math.min(3, Math.round(lean * 2.4))) : 0), 0, 0);
export const drawTumbler = (context: Paint, kind: number, x: number, y: number, size = 1): boolean => showToy(context, glasses[kind], x, y, { size });
export const drawSpill = (context: Paint, kind: number, x: number, y: number, size: number): boolean => showToy(context, spills[kind], x, y, { size });
export const drawPair = (context: Paint, look: number, { x, y }: Point, which: number, turn: number): void => inMood(near(look), () => {
    stand(context, couples[which % 3][((Math.round((turn / whole) * turns) % turns) + turns) % turns], x, y, () => couples[which % 3]);
});
const poolAt = 1.75;
export const drawJets = (context: Paint, { x, y }: Point, look: number, now: number): void => {
    const tone = of(["255, 232, 212", "198, 216, 246", "240, 250, 250", "238, 220, 238"], look);
    context.lineWidth = 1.8;
    for (const wave of [0, 0.5]) {
        const grown = (now / 2100 + wave) % 1;
        const reach = 45 + grown * 25;
        const hidden = (683 - reach * reach) / (43.5 * reach);
        const from = hidden < -1 ? -Math.PI / 2 : Math.asin(hidden);
        context.strokeStyle = `rgba(${tone}, ${0.5 * Math.sin(grown * Math.PI)})`;
        context.beginPath();
        context.arc(x, y + poolAt, reach, from, Math.PI - from);
        context.stroke();
    }
    for (let drop = 0; drop < 30; drop++) {
        const [fall, isJet] = [(now / (drop % 2 ? 620 : 780) + drop * 0.37) % 1, drop % 2 > 0];
        const turn = isJet ? drop * 0.7 : -0.24 + (drop / 28) * 3.6;
        const reach = isJet ? 3 + 21 * fall : 32 + 8 * fall * fall;
        const high = isJet ? 65 - 20 * fall + 60 * fall * (1 - fall) : 41 - 30 * fall * fall;
        context.fillStyle = `rgba(${tone}, ${isJet ? 0.9 : 0.75 * Math.min(1, 4 * (1 - fall))})`;
        context.beginPath();
        context.ellipse(x + Math.cos(turn) * reach, y + 10 + Math.sin(turn) * reach - rise * high, isJet ? 2 : 1.4, isJet ? 2 : 2.4 + 3 * fall, 0, 0, whole);
        context.fill();
    }
};
export const drawHound = (context: Paint, look: number, spot: Point | null, chased: Point | null, turn: number, now: number, shown: number, ballShown: number): void => inMood(near(look), () => {
    context.globalAlpha = ballShown;
    if (chased) stand(context, ball, chased.x, chased.y - Math.abs(Math.sin(now / 130)) * 16);
    context.globalAlpha = shown;
    if (spot) stand(context, hounds[Math.floor(now / 110) % 2][((Math.round((turn / whole) * ways) % ways) + ways) % ways], spot.x, spot.y - 5 * Math.abs(Math.sin((now / 110) * Math.PI)), () => hounds.flat());
    context.globalAlpha = 1;
});
export const drawPetal = (context: Paint, kind: number, x: number, y: number, turn: number): boolean => showToy(context, petals[kind % 3], x, y, { turn });

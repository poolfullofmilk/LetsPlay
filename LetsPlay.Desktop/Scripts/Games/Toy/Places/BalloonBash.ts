import type { Point, Random, Rectangle, Wall } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import type { Ground, Light, Solid } from "../../MiniGames/BalloonBash.ts";
import { between, pick, seeded } from "../../Random.ts";
import { touchesAny } from "../../Runner.ts";
import { shade, smoke } from "../../Scenery.ts";
import { pigeon } from "../Beasts.ts";
import { apricots, baleHigh, drawBalloonShadow, drawBurn, drawWarmth, fairyChimney, falcon, hangRug, layBalloon, picnic, poppy, potWagon, roundBale, satFalcon, standBalloon, stonePond, strawBrick, teaStand, thornBush, tippedBasket, tuffRim, tuffTrail, tuffWall, villagers, vine } from "../Cappadocia.ts";
import { crownHigh, crownReach, roundCrown } from "../CityPark.ts";
import { mixed } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { person } from "../Folk.ts";
import { bloom } from "../GardenLand.ts";
import { layGround } from "../GolfCourse.ts";
import { smooth } from "../Isle.ts";
import { bush, tuft } from "../Models.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { clippedHedge } from "../ParkLand.ts";
import { fieldstone, luck, skin, sunk, whole } from "../Props.ts";
import { of, splinedFlat } from "../RaceTrack.ts";
import type { Mood } from "../Stage.ts";
import type { Box, Build, Wanted } from "../Toys.ts";
import { drawToy, inMood, keepToys } from "../Toys.ts";
import { rounded } from "../Trains.ts";

type Paint = CanvasRenderingContext2D;

export const lights: Record<Light, Partial<Mood>> = {
    day: { lamp: [-0.52, -0.38, 0.77], tint: [1.08, 1, 0.9], dome: [0.4, 0.42, 0.47], pool: [960, 540, 1500, 0.12] },
    evening: { lamp: [-0.7, -0.36, 0.6], spread: 0.15, tint: [1.27, 0.99, 0.8], dome: [0.43, 0.4, 0.52], pool: [900, 500, 1450, 0.2] },
    dusk: { lamp: [-0.6, -0.3, 0.74], tint: [0.2, 0.31, 0.8], dome: [0.17, 0.23, 0.49], front: 1.7, contrast: 1.08, richness: 1.24, pool: [960, 540, 1500, 0.1] },
};

const [left, top, right, bottom] = [110, 132, 1810, 1002];
const field = [left, top, right, bottom] as const;
const middle: Point = { x: 960, y: 567 };
const lawn = Array.from({ length: 12 }, (_, step) => skin("grass", mixed("#7f9646", "#a6b35d", step / 11)));
const lawnAt = (x: number, y: number): Skin => lawn[clamp(Math.round((lumps(x / 300, y / 220, 6) * 0.8 + lumps(x / 70, y / 54, 3) * 0.28 + 0.5) * 11), 0, 11)];

const soul = (toys: Diorama, which: number, x: number, y: number, turn: number, more: Look = {}): void => toys.put(person({ ...villagers[which], ...more }), x, y, { size: 1.3, turn });
const greens = [["#83a14a", "#b2c763"], ["#8fa94f", "#c0cc6c"], ["#74984b", "#a5bd5e"]] as const;
const tree = (toys: Diorama, which: number, x: number, y: number, stand: { size: number; turn: number; z: number }, [tint, other]: readonly string[]): void => {
    toys.put(roundCrown(which % 6), x, y, { ...stand, tint, other });
    toys.put(apricots(which), x, y, stand);
};

const crossings = [308, 722, 1198, 1612];
export const layLand = (toys: Diorama, light: Light): void => {
    const [isLit, random] = [light === "dusk", seeded(23)];
    toys.blades = 4;
    layGround(toys, lawnAt, () => 0, 14);
    tuffRim(toys, field);
    for (const [kind, x, y, size, turn] of [[5, 58, 112, 0.92, 0], [4, 150, 120, 0.86, 0.3], [1, 437, 116, 1.02, 0], [5, 530, 110, 0.82, -0.3], [4, 806, 114, 0.84, -0.2], [5, 1118, 112, 0.84, 0.4], [4, 1282, 116, 0.94, 0.2], [5, 1404, 108, 0.84, 0], [0, 1524, 118, 1.14, 0], [4, 1700, 114, 0.8, -0.3], [2, 1852, 120, 0.82, 0], [3, 50, 226, 1.12, 0.1], [1, 46, 392, 1.3, 0.2], [2, 1868, 262, 1.14, -0.1], [4, 1862, 384, 1.12, 0], [5, 28, 604, 1.1, 0.2], [0, 1880, 984, 0.96, 0.1], [5, 1896, 700, 1.1, 0]] as const) toys.put(fairyChimney(kind, isLit), x, y, { size, turn });
    for (const [at, [x, y, size]] of ([[232, 112, 0.5], [664, 110, 0.54], [1348, 114, 0.46], [1768, 114, 0.5], [22, 488, 0.42], [1886, 500, 0.5], [1846, 596, 0.42]] as const).entries()) tree(toys, at * 2, x, y, { size, turn: at * 1.7, z: toys.heightAt(x, y) }, of(greens, at));
    for (const [x, y, count] of [[572, 116, 4], [1454, 116, 2], [22, 832, 4], [1836, 832, 4]] as const) for (let at = 0; at < count; at++) toys.put(vine(at), x + at * 25, y + (x < 100 || x > 1800 ? (at % 2) * 9 : 0), { size: 0.84 + 0.14 * luck(x, at), turn: at * 1.4 });
    for (let at = 0, tries = 0; at < 330 && tries < 4000; tries++) {
        const isSide = random() < 0.4;
        const [x, y] = isSide ? [random() < 0.5 ? between(random, 2, left - 4) : between(random, right + 4, 1918), between(random, 150, 1000)] : [between(random, 0, 1920), random() < 0.66 ? between(random, 66, top - 4) : between(random, bottom + 6, 1074)];
        if (crossings.some((spot) => Math.abs(x - spot) < 34) || (y > 500 && y < 760 && isSide) || (Math.abs(x - 960) < 132 && y < top) || (x < left && y > 930)) continue;
        const kind = at++ % 11;
        if (kind < 6) toys.put(tuft(), x, y, { size: 0.5 + 0.55 * random(), turn: at, tint: pick(random, ["#a3a457", "#8f9a4c", "#c2ab62", "#b7a45c"]) });
        else if (kind < 9) toys.put(fieldstone(at), x, y, { size: 0.3 + 0.5 * random(), turn: at, tint: pick(random, ["#d9ae8a", "#c79675", "#e4c29c"]) });
        else if (kind < 10) toys.put(bush(at % 4), x, y, { size: 0.5 + 0.3 * random(), turn: at, tint: pick(random, ["#8d9a4e", "#a3a45a", "#7f9150"]) });
        else toys.put(poppy(at), x, y, { size: 1 + 0.3 * random(), turn: at, tint: "#dc4433" });
    }
    for (let at = 0; at < 420; at++) {
        const along = random() * 5140;
        const [x, y] = along < 1700 ? [left + along, top + 3] : along < 2570 ? [right - 3, top + along - 1700] : along < 4270 ? [right - along + 2570, bottom - 2] : [left + 3, bottom - along + 4270];
        toys.put(tuft(), x, y, { size: 0.42 + 0.44 * random(), turn: at, z: 0, tint: pick(random, ["#8fa24c", "#a3ab56", "#7d9546"]) });
    }
    hangRug(toys, 960, 92, 130, 222);
    teaStand(toys, 32, 966);
    soul(toys, 0, 78, 972, -0.4);
    if (isLit) for (const [x, y] of [[1524, 140], [70, 250], [1868, 290], [76, 420], [56, 930], [437, 130]] as const) toys.light([x, y, 40], 130, "#ffa552", 0.62);
};

export interface Feast { ground: Ground; light: Light; solids: readonly Solid[]; trail: number; turn: number; isSmall: boolean; isBare: boolean }
export const trails: readonly (readonly Flat[])[] = [
    [[-30, 880], [230, 860], [420, 700], [700, 660], [960, 567], [1230, 470], [1380, 300], [1560, 240], [1640, 60]],
    [[-30, 420], [260, 470], [520, 640], [820, 520], [1120, 600], [1420, 820], [1700, 760], [1960, 820]],
    [[700, 60], [760, 280], [1000, 400], [980, 640], [760, 800], [820, 1100]],
];
const isIn = ([x, y]: Flat): boolean => x > left - 4 && x < right + 4 && y > top - 4 && y < bottom + 4;
const layRound = (toys: Diorama, { kind, x, y, radius = 44 }: Solid & { radius?: number }, at: number, light: Light): void => {
    const size = radius / 50;
    if (kind === "pond") stonePond(toys, x, y, radius, at + 1, light === "dusk" ? ["#1f4f66", "#2c6676", "#4f8b8a"] : ["#2f7f8c", "#48a09c", "#8cc4a8"]);
    else if (kind === "bale") toys.put(roundBale(at), x, y + 0.3 * baleHigh * size, { size, turn: at * 2.1, z: 0 });
    else if (kind === "thorns") toys.put(thornBush(at), x, y + 18 * size, { size, turn: at * 1.9, z: 0 });
    else tree(toys, at * 5, x, y + (0.6 * crownHigh * radius) / crownReach, { size: radius / crownReach, turn: at * 1.3 + x, z: 0 }, of(greens, at));
};
const layLong = (toys: Diorama, { kind, x, y, width, height }: Rectangle & { kind: Solid["kind"] }, at: number): void => {
    const isFlat = width > height;
    if (kind === "stack") {
        const [count, up] = [Math.round(Math.max(width, height) / 92), 28];
        for (let part = 0; part < count; part++) {
            const [wide, high] = isFlat ? [width / count, height] : [width, height / count];
            toys.copy(strawBrick(part * 2 + at, Math.round(wide - 1.5), Math.round(high - up * 0.75), up), moved(x + (isFlat ? part + 0.5 : 0.5) * wide, y + (isFlat ? 0 : part * high) + up * 0.75 + (high - up * 0.75) / 2, 0));
        }
    } else if (kind === "hedge") {
        const high = 25;
        const outline = rounded([[x, y], [x + width, y], [x + width, y + height], [x, y + height]], 9);
        clippedHedge(toys, [sunk(outline, high)], { high, side: "#5f8240", crown: "#7fa24c", leaves: ["#93b557", "#7a9c49", "#a6c263", "#88ab50"], step: 9, seed: at + 3 });
        for (let flower = 0; flower < Math.max(width, height) / 9; flower++) toys.put(bloom(0), x + 9 + (width - 18) * luck(at + 5, flower * 2), y + 24 + (height - 32) * luck(at + 8, flower * 2 + 1), { size: 0.62, turn: flower, z: high - 6, tint: of(["#f6d9dd", "#f3b9c6", "#f8ead0"], flower) });
    } else if (kind === "stone") {
        tuffWall(toys, { x, y, width, height }, at * 3 + 2);
        for (let tufted = 0; tufted < Math.max(width, height) / 90; tufted++) toys.put(bloom(1), x + 8 + (width - 16) * luck(at, tufted), y + 14 + (height - 28) * luck(at + 2, tufted), { size: 0.6, turn: tufted, z: 21, tint: of(["#d9708a", "#e8b04a", "#b86fa0"], tufted + at) });
    } else potWagon(toys, { x, y, width, height });
};

const layFlowers = (toys: Diorama, ground: Ground, solids: readonly Wall[], trail: readonly Flat[], random: Random): void => {
    const isOff = ([x, y]: Flat, off: number): boolean => !touchesAny({ x, y }, off, solids) && trail.every(([atX, atY]) => Math.abs(x - atX) + Math.abs(y - atY) > 50);
    const edgeAt = (x: number, y: number): number => Math.min(x - left, right - x, y - top, bottom - y);
    const spot = (): Flat => [between(random, left + 6, right - 6), between(random, top + 8, bottom - 6)];
    if (ground === "poppies") for (let clump = 0; clump < 54; clump++) {
        const [x, y] = spot();
        if (random() < smooth(60, 300, edgeAt(x, y)) * 0.66) continue;
        for (let head = 0; head < 13; head++) {
            const at: Flat = [x + between(random, -80, 80) * random(), y + between(random, -44, 44) * random()];
            if (edgeAt(...at) > 4 && isOff(at, 6)) toys.put(poppy(head), ...at, { size: 0.86 + 0.3 * random(), turn: head, z: 0, tint: head % 6 ? of(["#dc4433", "#e2573a", "#cf3a30"], head) : "#f2d9a4" });
        }
    } else if (ground === "tulips") for (let clump = 0; clump < 76; clump++) {
        const [x, y] = spot();
        if (random() < smooth(50, 260, edgeAt(x, y)) * 0.7) continue;
        const kind = Math.floor(((x - middle.x) * Math.cos(1.36) + (y - middle.y) * Math.sin(1.36) + 1300) / 156);
        for (let head = 0; head < 15; head++) {
            const at: Flat = [x + between(random, -74, 74) * random(), y + between(random, -30, 30) * random()];
            if (edgeAt(...at) > 6 && isOff(at, 7)) toys.put(bloom(1), ...at, { size: 0.58 + 0.22 * random(), turn: head * 2, z: 0, tint: of(["#e87a98", "#f0b84a", "#dd5445"], kind + (head % 7 ? 0 : 1)) });
        }
    } else for (let at = 0; at < (ground === "stubble" ? 640 : 170); at++) {
        const [x, y] = spot();
        if (!isOff([x, y], 7)) continue;
        if (ground === "stubble") toys.put(tuft(), x, y, { size: 0.4 + 0.3 * random(), turn: at, z: 0, tint: pick(random, ["#dcb762", "#c99d4c", "#e6c67a"]) });
        else toys.put(bloom(at % 2 ? 0 : 3), x, y, { size: 0.36 + 0.2 * random(), turn: at, z: 0, tint: pick(random, ["#f4e6c4", "#f0c95c", "#f1d3da"]) });
    }
};
const layTarget = (toys: Diorama): void => {
    for (const reach of [150, 100]) toys.loose.within(placed(moved(middle.x, middle.y), sized(1, 0.72, 1)), () => toys.loose.lathe(skin("sand", "#d9d3a0"), 0, 0, 0, eased([[reach - 4, -1], [reach - 4, 1.1], [reach + 4, 1.1], [reach + 4, -1]], 0.6), 90));
    for (const side of [-1, 1]) toys.loose.within(placed(moved(middle.x, middle.y, 1 + side * 0.4), spun(side * 0.62)), () => toys.loose.box(skin("cloth", "#ecdcb4"), 0, 0, 0, 138, 15, 1, 0.4));
};

const campOf = ({ solids, turn, light, trail }: Feast) => {
    const edge = Math.min(...solids.map((solid) => (solid.radius == null ? solid.x : solid.x - solid.radius)));
    const [wide, way, seed] = [edge - left - 20, turn % 2 ? -1 : 1, trail + turn];
    const across = (x: number): number => (way < 0 ? 1920 - x : x);
    const [near, far, size, laidSize] = [across(left + 8 + wide / 2), across(right - 8 - wide / 2), Math.min(2.6, wide / 112), Math.min(2.1, wide / 200)];
    const lean = way > 0 ? 0.34 : Math.PI - 0.34;
    return { wide, seed, across, near, far, size, laidSize, lean, lit: light === "dusk" ? 0.4 : 0, burner: [far - Math.cos(lean) * 66 * laidSize, 560 - (Math.sin(lean) * 53 + 8) * laidSize] as const };
};
const clearOf = (line: readonly Flat[], x: number, y: number, room: number): Flat => [x, y + ([0, -70, 70, -130, 130].find((off) => line.every(([atX, atY]) => Math.hypot(x - atX, (y + off - atY) * 1.3) > room)) ?? 0)];
const tablesOf = (feast: Feast, line: readonly Flat[]): Flat[] => {
    const { across, near, far } = campOf(feast);
    return ([[near, 900], [far, 890], [across(left + 90), 236]] as const).map(([x, y]) => clearOf(line, x, Math.min(y, bottom - 60), 110));
};
const layCamp = (toys: Diorama, feast: Feast, trail: readonly Flat[], tables: readonly Flat[]): void => {
    const { wide, seed, across, near, far, size, laidSize, lean, lit } = campOf(feast);
    standBalloon(toys, seed, near, 660, size, lit);
    const line = (from: Vec, to: Vec): void => toys.loose.tube(skin("cloth", "#e2cda2"), [from, to], 0.9, 5);
    for (const [at, turn] of [0.5, 2.5, 3.9].entries()) line([near + Math.cos(turn) * 11 * size, 660 + Math.sin(turn) * 8 * size, 12 * size], [near + Math.cos(turn) * (54 + at * 4) * size * 0.8, 660 + Math.sin(turn) * 42 * size, 0]);
    soul(toys, 2, near + 25 * size, 676, 0.5);
    soul(toys, 6, near - 26 * size, 682, -0.6, { arms: "reach" });
    const [sideX, sideY] = [Math.cos(lean), Math.sin(lean) * 0.8];
    const spot = (along: number, aside: number): Flat => [far + (sideX * along - sideY * aside) * laidSize, 560 + (sideY * along + sideX * aside) * laidSize];
    layBalloon(toys, seed + 2, 0.95, ...spot(16, 0), laidSize, lean, lit);
    toys.put(tippedBasket(), ...spot(-78, 0), { size: laidSize, turn: lean });
    const crew = [spot(100, 26), spot(104, -20)] as const;
    for (const [at, [x, y]] of crew.entries()) {
        soul(toys, at ? 2 : 6, x, y, lean + 1.5 + (sideX < 0 ? 3.2 : 0), { arms: "reach", legs: "walk" });
        line([...spot(94, 0), 6], [x - sideX * 9, y, 17]);
    }
    soul(toys, 4, ...spot(-70, 44 * Math.sign(sideX)), 2.2 * Math.sign(-sideX), { arms: "reach" });
    if (wide > 300) standBalloon(toys, seed + 4, far + Math.sign(960 - near) * wide * 0.2, 330, 1.5, lit);
    for (const [at, spot] of tables.entries()) picnic(toys, ...spot, [0.05, -0.08, 0.1][at], seed + at, 1.12, [[4, 5, 3], [1, 6, 7], [5, 1, 3]][(seed + at) % 3].map((which) => villagers[which]));
    for (const [at, [x, y]] of ([[across(right - 44), 790], [across(right - wide + 30), 236], [across(left + 34), 470], [across(left + wide - 26), 800]] as const).slice(0, wide > 300 ? 4 : 2).map(([x, y]) => clearOf(trail, x, y, 80)).entries()) tree(toys, at + 1, x, y, { size: 0.84, turn: at * 1.7, z: 0 }, greens[at % 3]);
};

const printMown = (context: OffscreenCanvasRenderingContext2D, ground: Ground, light: Light): void => {
    const strong = light === "dusk" ? 0.7 : 1;
    const [pale, deep] = [`rgba(255, 246, 176, ${0.13 * strong})`, `rgba(36, 66, 30, ${0.13 * strong})`];
    const bands = (tones: readonly string[], wide: number, tilt: number): void => {
        context.save();
        context.translate(middle.x, middle.y);
        context.rotate(tilt);
        for (let band = 0; band < 2600 / wide; band++) {
            context.fillStyle = tones[band % tones.length];
            context.fillRect(-1300 + band * wide, -1300, wide, 2600);
        }
        context.restore();
    };
    context.beginPath();
    context.rect(left, top, right - left, bottom - top);
    context.clip();
    if (ground === "rings") for (let ring = 15; ring > 0; ring--) {
        context.fillStyle = ring % 2 ? pale : deep;
        context.beginPath();
        context.ellipse(middle.x, middle.y, ring * 84, ring * 56, 0, 0, whole);
        if (ring > 1) context.ellipse(middle.x, middle.y, (ring - 1) * 84, (ring - 1) * 56, 0, 0, whole, true);
        context.fill();
    }
    if (ground === "stripes") bands([pale, deep], 118, 0.2);
    if (ground === "checks") for (const tilt of [0.12, 0.12 + Math.PI / 2]) bands([pale, deep], 126, tilt);
    if (ground === "stubble") {
        context.fillStyle = "rgba(196, 144, 80, 0.56)";
        context.fillRect(left, top, right - left, bottom - top);
        bands(["rgba(255, 226, 158, 0.12)", "rgba(112, 70, 34, 0.09)"], 46, 1.4);
    }
    if (ground === "tulips") bands(["rgba(229, 104, 138, 0.15)", deep, "rgba(240, 179, 63, 0.18)", deep, "rgba(216, 72, 60, 0.14)", deep], 78, 1.36);
};

export const layFeast = (toys: Diorama, feast: Feast): void => {
    const { ground, light, solids, trail, turn, isSmall, isBare } = feast;
    const random = seeded(41 + trail * 7 + turn);
    const line = splinedFlat(trails[trail % 3].map(([x, y]): Flat => [turn % 2 ? 1920 - x : x, y]), 36).filter(isIn);
    toys.loose.box(skin("shadow", "#ffffff"), 960, 540, -9, 2000, 1200, 8.9, 0);
    toys.top = 90;
    printMown(toys.openPrint(), ground, light);
    tuffTrail(toys, field, line, random, light === "dusk" ? ["#bb7e42", "#e8b062"] : undefined);
    if (isBare) layTarget(toys);
    for (const [at, solid] of solids.entries()) solid.radius == null ? layLong(toys, solid, at + trail) : layRound(toys, solid, at + trail, light);
    const tables = isSmall ? tablesOf(feast, line) : [];
    layFlowers(toys, ground, [...solids, ...tables.map(([x, y]) => ({ x, y, radius: 72 }))], line, random);
    if (isSmall) layCamp(toys, feast, line, tables);
};

const kept = (key: string, box: Box, build: Build, floats = false): Wanted => ({ key: `balloonBash ${key}`, box, build, floats });
const show = (context: Paint, { key, box, build, floats }: Wanted, x: number, y: number, size = 1, others?: () => readonly Wanted[]): boolean => drawToy(context, key, x, y, box, build, { floats, size, others });
const headings = 8;
const hunters = Array.from({ length: headings * 3 }, (_, at) => kept(`falcon ${at}`, [196, 196], (toys) => toys.copy(falcon([-0.42, 0.06, 0.6][at % 3]), placed(sized(0.98), spun((Math.floor(at / 3) / headings) * whole))), true));
const watcher = (look: number): Wanted => kept(`watcher ${look}`, [68, 88, 24, 4], (toys) => toys.put(satFalcon(look), 0, 0, { size: 1.5, turn: 0.7 }), true);
const perch: Flat = [41, 274];

export const falconFrom = ({ x, y }: Point, share: number): Point => ({ x: perch[0] + (x - perch[0]) * share, y: perch[1] + (y - perch[1]) * share });
export const drawFalcon = (context: Paint, x: number, y: number, angle: number, beat: number, size: number, up: number, light: Light): boolean => {
    const turn = ((angle % whole) + whole) % whole;
    const way = Math.round((turn / whole) * headings);
    const span = 0.9 - 0.1 * beat;
    const [lampX, lampY, lampZ] = lights[light].lamp!;
    const [atX, atY] = [x - (lampX / lampZ) * up, y - (lampY / lampZ) * up];
    for (const [along, aside, strength] of [[44, 15, 0.3], [18, 88 * span, 0.24]]) shade(context, atX, atY, along * size, aside * size, turn, strength);
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.scale(1, span);
    context.rotate((-way / headings) * whole);
    const isShown = show(context, hunters[(way % headings) * 3 + (beat < -0.33 ? 0 : beat < 0.33 ? 1 : 2)], 0, 0, size, () => hunters);
    context.restore();
    return isShown;
};
const dove = (pose: number): Wanted => kept(`dove ${pose}`, [48, 44, 6], (toys) => toys.put(pigeon(1, pose / 3), 0, 0, { size: 0.62, turn: 0.4 }), true);
const swaying = (which: number, lit: number): Wanted => kept(`swaying ${which} ${lit}`, [280, 260, 8, 72], (toys) => {
    toys.top = 200;
    standBalloon(toys, which, 0, 0, 1.02, lit);
});
const breathing = (which: number): Wanted => kept(`breathing ${which}`, [210, 250, 2, 34], (toys) => {
    toys.top = 90;
    layBalloon(toys, which, 0.95, 0, 12, 1, Math.PI / 2);
    toys.put(tippedBasket(), 0, -63, { size: 1, turn: Math.PI / 2 });
});
const puller = (which: number): Wanted => kept(`puller ${which}`, [110, 92, 6, 24], (toys) => toys.put(person({ ...villagers[[6, 2][which]], arms: "reach", legs: "walk" }), 0, 0, { size: 1.3, turn: which ? 2.9 : -2.9 }));
const fan = (which: number, mood: number, isSat: boolean): Wanted => kept(`fan ${which} ${mood} ${isSat}`, isSat ? [62, 104, 24, 4] : [110, 98, 10, 24], (toys) => toys.put(person({ ...villagers[which], build: which === 3 || which === 7 ? 0 : 1, arms: (["lap", "clap", "cheer"] as const)[mood], legs: isSat ? "sit" : "stand" }), 0, 0, { size: 1.3, turn: [0.3, -0.2, 0.1, -0.35][which % 4] }), isSat);
const watching: readonly Vec[] = ([[262, 124], [352, 127], [612, 126], [1090, 125], [1346, 128], [1448, 126], [1662, 127], [96, 494], [1834, 486], [1830, 762], [1836, 900]] as const).map(([x, y]) => [x, y, 15]);
const seatsOf = (solids: readonly Solid[]): Vec[] => solids.flatMap((solid): Vec[] => (solid.radius == null ? (solid.width > 900 && solid.y < 400 ? [0.1, 0.17, 0.42, 0.66, 0.73, 0.9].map((share): Vec => [solid.x + solid.width * share, solid.y + solid.height - 6, solid.kind === "stack" ? 28 : 22]) : []) : solid.kind === "bale" && solid.y < 300 && Math.abs(solid.x - middle.x) > 90 ? [[solid.x, solid.y + 14, 22]] : []));

const drawLife = (context: Paint, feast: Feast, now: number, hasFalcon: boolean, pops: readonly { at: number }[]): void => {
    const { light, solids, isSmall } = feast;
    const isDusk = light === "dusk";
    const flare = Math.max(0, Math.sin(now / 900)) ** 0.5;
    const drift = ((now / 30 + 900) % 2700) - 360;
    if (!isDusk) {
        drawBalloonShadow(context, drift, 292 + 50 * Math.sin(drift / 420), 0.062);
        const breath = 1 + 0.018 * Math.sin(now / 760);
        context.save();
        context.translate(56, 630);
        context.scale(breath, 2 - breath);
        show(context, breathing(light === "day" ? 2 : 0), 0, 0);
        context.restore();
        if (flare > 0) drawBurn(context, 56, 577, Math.PI / 2, now, 1.2 * flare);
        for (const side of [0, 1]) {
            const tug = 3 * Math.max(0, Math.sin(now / 420 + side * 2.6));
            context.strokeStyle = "rgba(236, 216, 172, 0.9)";
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(56, 698);
            context.lineTo(34 + side * 44, 712 + tug);
            context.stroke();
            show(context, puller(side), 30 + side * 52, 736 + tug, 1, () => [0, 1].map(puller));
        }
    }
    for (const [at, [x, y, which]] of (isDusk ? [[56, 700, 0], [1860, 716, 1]] : [[1860, 716, light === "day" ? 3 : 1]]).entries()) {
        if (isDusk) drawWarmth(context, x, y + 10, 230, 0.24 + 0.2 * flare);
        context.save();
        context.translate(x, y);
        context.rotate(0.014 * Math.sin(now / 1500 + at * 2));
        show(context, swaying(which, 0), 0, 0);
        if (isDusk) {
            context.globalAlpha = 0.5 + 0.5 * flare;
            show(context, swaying(which, 0.4), 0, 0);
        }
        context.restore();
    }
    if (isSmall) {
        const { near, far, size, laidSize, lean, burner } = campOf(feast);
        if (isDusk) for (const [x, y, reach] of [[near, 700, 190 * size], [far, 600, 230 * laidSize]]) drawWarmth(context, x, y, reach, 0.26 + 0.2 * flare);
        if (flare > 0) drawBurn(context, ...burner, lean, now, 1.2 * flare * laidSize);
    }
    for (let at = 0; at < 5; at++) {
        const turn = now / 2100 + at * 0.62 + 0.3 * Math.sin(now / 1700 + at);
        context.save();
        context.translate(58 + Math.cos(turn) * 42, 118 + Math.sin(turn) * 34);
        context.scale(Math.sin(turn) > 0 ? -1 : 1, 1);
        show(context, dove(Math.floor(now / 80 + at * 1.7) % 4), 0, 0, 1, () => [0, 1, 2, 3].map(dove));
        context.restore();
    }
    smoke(context, 40, 892, now, 0.7);
    const joy = now - (pops.at(-1)?.at ?? -Infinity);
    const spots: readonly Vec[] = isSmall ? seatsOf(solids) : [];
    for (const [at, [x, y, z = 0]] of [...watching, ...spots].entries()) {
        const isSat = at >= watching.length;
        const which = [2, 7, 1, 5, 3, 4, 6, 2, 1, 7, 3, 5, 2, 7, 4, 3, 6][at];
        const hop = joy < 1500 ? Math.abs(Math.sin(now / 130 + at)) * (isSat ? 2 : 6) * (1 - joy / 1500) : 0;
        const own = joy - (at % 5) * 40;
        const mood = own >= 0 && own < 1300 ? (own < 80 || own > 1200 ? 1 : 2) : (now / 1700 + at * 0.37) % 4 < 1 ? 1 : 0;
        show(context, fan(which, mood, isSat), x, y - z * 0.75 - hop, 1, () => [1, 2, 3, 4, 5, 6, 7].flatMap((who) => [0, 1, 2].map((each) => fan(who, each, isSat))));
    }
    if (hasFalcon) show(context, watcher([0, 0.7, -0.7][Math.floor(now / 1300) % 3]), ...perch, 1, () => [0, 0.7, -0.7].map(watcher));
};
export const drawFeast = (context: Paint, feast: Feast, now: number, hasFalcon: boolean, pops: readonly { at: number }[]): void => {
    if (hasFalcon) keepToys(context, hunters);
    inMood(lights[feast.light], () => drawLife(context, feast, now, hasFalcon, pops));
};

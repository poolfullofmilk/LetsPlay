import { alpha, drawGlow, drawStill } from "../../Theme.ts";
import { velvetBench } from "../Ballroom.ts";
import type { Diorama } from "../Diorama.ts";
import type { Dancer } from "../Disco.ts";
import { ballSteps, beadString, coatPile, cocktail, cocktailBar, conesOf, danced, drawBallSpots, featherBoa, glowCube, mirrorBall, neonFlamingo, neonPalm, platformShoe, poodle, poodlePaw, recordCrate, recordLabel, recordSleeve, rimBulb, skateRack, speakerCone, towered } from "../Disco.ts";
import type { Look } from "../Folk.ts";
import { guest } from "../Folk.ts";
import { showToy } from "../Front.ts";
import { coatStand, decks, houseplant, lamp, panelling } from "../Indoors.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { moved, placed, sized, spun } from "../Mould.ts";
import { of, softly } from "../Outdoors.ts";
import { luck, whole } from "../Props.ts";
import { recorded } from "../Record.ts";
import type { Mood } from "../Stage.ts";
import { inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
export const cellar: Partial<Mood> = { lamp: [-0.5, -0.24, 0.83], spread: 0.24, tint: [0.72, 0.62, 0.86], dome: [0.4, 0.33, 0.5], front: 2.6, contrast: 1.1, richness: 1.12 };

const [left, top, right, bottom] = [150, 150, 1770, 978];
const foot = 92;
const booth = { x: 1400, row: 139 };
const orb = { x: 1556, row: 92 };
const veneer: Skin = { kind: "wood", colour: "#6d442f" };
const brassy: Skin = { kind: "metal", colour: "#c08a4a" };
const yOf = (row: number, z: number): number => row + 0.75 * z;

const deep = 330;
const shrunk = (share: number): number => 1 / (1 + 4.6 * share);
const vanish = (share: number): number => 612 - 48 * shrunk(share);
const inShaft = (share: number, turn: number, out: number): Vec => {
    const [cos, sin, round] = [Math.cos(turn), Math.sin(turn), 2 + 34 * Math.max(0, 1 - share * 3) ** 3];
    const reach = (Math.abs(cos) ** round + Math.abs(sin) ** round) ** (-1 / round) * shrunk(share) * out * (1 + 0.05 * Math.max(0, 1 - share * 14));
    const z = -48 - deep * share;
    return [960 + cos * reach * 810, yOf(vanish(share) + sin * reach * 414, z), z];
};
const along = (from: number, to: number, steps: number, spot: (share: number) => Vec): Vec[] => Array.from({ length: steps + 1 }, (_, step) => spot(from + ((to - from) * step) / steps));
const courses = 12;
const lanterns = [[-2.2, 1], [-0.72, 1], [0.28, 1], [2.72, 1], [-1.5, 3], [1.75, 3], [0, 3], [3.12, 3], [-2.6, 5], [-0.6, 5], [0.8, 5], [2.3, 5], [-1.2, 8], [1.3, 8]] as const;
const blocks = 30;
const beam: Skin = { kind: "metal", colour: "#4a4054" };
const layShaft = (toys: Diorama): void => {
    const { loose } = toys;
    const toned = (share: number, tone: number): Vec => { const level = (0.03 + 0.25 * shrunk(share) ** 0.9) * tone; return [level * 1.02, level * 0.84, level * 1.04]; };
    loose.wear({ kind: "stone", colour: "#ffffff" });
    loose.weave(96, courses + 2, (column, row) => {
        const [share, turn] = [Math.min(1, row / courses), (column / 96) * whole];
        loose.dye(toned(share, 0.3));
        const [x, y, z] = inShaft(share, turn, row > courses ? 0 : 1);
        loose.corner(x, y, z - 2, -Math.cos(turn) * 0.7, -Math.sin(turn) * 0.7, 0.7);
    }, true);
    for (let course = 0; course < courses; course++) for (let block = 0; block < blocks; block++) {
        const [from, tone] = [block + (course % 2) / 2, 0.86 + 0.34 * luck(course + 2, block * 1.3)];
        const [upper, lower] = [(course + 0.012) / courses, (course + 0.986) / courses];
        const corners = [0, 1, 2, 3, 4, 5, 6].map((step) => {
            const turn = ((from + 0.008 + (step / 6) * 0.984) / blocks) * whole;
            return [upper, lower].map((share) => {
                loose.dye(toned(share, tone));
                const [x, y, z] = inShaft(share, turn, 0.998);
                return loose.corner(x, y, z, -Math.cos(turn) * 0.7, -Math.sin(turn) * 0.7, 0.7);
            });
        });
        for (let step = 0; step < 6; step++) {
            const [[a, b], [c, d]] = [corners[step], corners[step + 1]];
            loose.face(a, c, d);
            loose.face(a, d, b);
        }
    }
    for (const course of [1, 3, 5, 8]) loose.tube({ kind: "metal", colour: course < 4 ? "#5a4a60" : "#3d3148" }, along(0, whole, 96, (turn) => inShaft(course / courses, turn, 0.985)), 8 * shrunk(course / courses), 6);
    const pipe = (turn: number, thick: number, skin: Skin): void => {
        loose.tube(skin, [inShaft(0, turn, 1.1), ...along(0, 1, 18, (share) => inShaft(share, turn, 0.955))], (share) => thick * shrunk(share), 10);
        for (const course of [1, 2.5, 4, 6]) loose.tube({ ...skin, colour: "#4a3b4a" }, along(course / courses - 0.008, course / courses + 0.008, 1, (at) => inShaft(at, turn, 0.955)), thick * 1.36 * shrunk(course / courses), 10);
    };
    const [copper, tin]: Skin[] = [{ kind: "metal", colour: "#7d4a34" }, { kind: "metal", colour: "#55526a" }];
    for (const [turn, thick, skin] of [[-2.66, 12, copper], [-2.6, 7, copper], [-2.54, 7, tin], [-1.16, 8, tin], [-1.1, 8, tin], [-0.3, 21, tin], [0.62, 9, copper], [0.68, 6, tin], [2.2, 14, tin], [2.29, 7, copper], [3.05, 7, tin]] as const) pipe(turn, thick, skin);
    for (let cable = 0; cable < 6; cable++) loose.tube({ kind: "clay", colour: of(["#241c2b", "#5d3036", "#2c4a50"], cable) }, along(-0.02, 1, 30, (share) => inShaft(share, 1.24 + cable * 0.02 + 0.016 * Math.sin(share * 17 + cable * 2.1) * (1 - share), 0.965)), (share) => 2.8 * shrunk(share), 6);
    for (const turn of [-1.93, -1.85]) loose.tube(tin, along(-0.02, 1, 14, (share) => inShaft(share, turn, 0.95)), (share) => 3 * shrunk(share), 7);
    for (let rung = 1; rung < 34; rung++) { const share = (rung / 34) ** 1.4; loose.tube(tin, [inShaft(share, -1.93, 0.95), inShaft(share, -1.85, 0.95)], 2.2 * shrunk(share), 5); }
    for (const [turn, course] of lanterns) {
        const size = shrunk(course / courses);
        const [x, y, z] = inShaft(course / courses, turn, 0.965);
        loose.box({ kind: "metal", colour: "#4a3b4a" }, x, y, z, 13 * size, 11 * size, 9 * size, 2 * size);
        loose.ball({ kind: "glow", colour: "#ffb76a", glow: 0.9 }, x, y, z + 11 * size, 7 * size);
        if (course < 5) toys.light([x, y, z + 20], 260 * size, "#ff9a52", 1.1);
    }
    const [x, y, z] = inShaft(1, 0, 0);
    loose.wear({ kind: "glow", colour: "#ffffff", glow: 0.2 });
    loose.weave(40, 4, (column, row) => {
        const [share, turn] = [1 - row / 3, (column / 40) * whole];
        const level = 0.42 * (1 - share) ** 1.2 + 0.03;
        loose.dye([level * 0.62, level * 0.36, level * 1.3]);
        loose.corner(x + Math.cos(turn) * share * 150, y + Math.sin(turn) * share * 78, z + 1, 0, 0, 1);
    }, true);
    toys.light([x, y, z + 80], 330, "#8658f5", 1.5);
    for (let column = 0; column <= 8; column++) loose.box(beam, 160 + column * 200, yOf(564, -16), -20, 7, 820, 4, 1.6);
    for (let row = 0; row <= 4; row++) loose.box(beam, 960, yOf(164 + row * 200, -16), -20, 1613, 7, 4, 1.6);
};
const beams = ([["long", 204, 7], ["tall", 7, 204]] as const).map(([name, wide, tall]) => ({ key: `disco beam ${name}`, box: [wide + 6, tall + 14] as const, floats: true, build: ({ loose }: Diorama): void => loose.box(beam, 0, 0, 0, wide, tall, 4, 1.6) }));
const drawBeams = (context: Paint): void => {
    const [long, tall] = beams;
    for (let column = 1; column < 8; column++) for (let row = 0; row < 4; row++) showToy(context, tall, 160 + column * 200, 267 + row * 200);
    for (let row = 1; row < 4; row++) for (let column = 0; column < 8; column++) showToy(context, long, 260 + column * 200, 167 + row * 200);
};

const layRoom = (toys: Diorama): void => {
    const { loose } = toys;
    const opening = softly([[960, top], [right, top], [right, bottom], [left, bottom], [left, top], [959, top]], 18);
    const rim = softly([[left - 11, top - 11], [right + 11, top - 11], [right + 11, bottom + 11], [left - 11, bottom + 11]], 26);
    loose.slab({ kind: "felt", colour: "#ffffff" }, [[[-90, 60], [2010, 60], [2010, 1240], [-90, 1240]], softly([[left - 5, top - 5], [right + 5, top - 5], [right + 5, bottom + 5], [left - 5, bottom + 5]], 22)], -6, 6, 1);
    loose.slab({ kind: "stone", colour: "#4a3d50" }, [[[left - 40, top - 40], [right + 40, top - 40], [right + 40, bottom + 40], [left - 40, bottom + 40]], opening], -48, 42, 1);
    loose.slab({ kind: "metal", colour: "#5a4556" }, [rim, opening], -6, 12, 2);
    loose.tube(brassy, [...opening, opening[0]].map(([x, y]): Vec => [x, y, 5.6]), 1.6, 6);
    const print = toys.print(-6, 1);
    print.fillStyle = "#42283f";
    print.fillRect(-90, 0, 2100, 1240);
    const [wide, high] = [58, 46];
    for (let row = 1; row < 26; row++) for (let column = -1; column < 35; column++) {
        const [x, y] = [(column + (row % 2) / 2) * wide, row * high];
        if (x > left + 40 && x < right - 40 && y > top + 30 && y < bottom - 30) continue;
        for (const [reach, tone] of [[27, "#4b2d46"], [20, "#59354c"], [13, "#42283f"], [7, "#36454f"]] as const) {
            print.fillStyle = tone;
            print.beginPath();
            print.ellipse(x, y, reach, reach * 0.8, 0, 0, whole);
            print.fill();
        }
    }
    for (const [x, y, wide, tall, tone, share] of [[72, 672, 105, 78, "#a8508c", 0.5], [74, 842, 110, 96, "#8a5ac0", 0.42], [84, 948, 96, 50, "#b0607c", 0.34], [1852, 676, 105, 78, "#3f86a8", 0.5], [1850, 822, 110, 92, "#a8508c", 0.42], [1864, 930, 100, 56, "#4b78b8", 0.4], [653, 140, 90, 30, "#a8508c", 0.36], [72, 392, 90, 34, "#a85e6c", 0.34]] as const) {
        print.save();
        print.translate(x, y);
        print.scale(wide / 100, tall / 100);
        const lit = print.createRadialGradient(0, 0, 0, 0, 0, 100);
        lit.addColorStop(0, alpha(tone, share));
        lit.addColorStop(0.6, alpha(tone, share * 0.8));
        lit.addColorStop(1, alpha(tone, 0));
        print.fillStyle = lit;
        print.fillRect(-100, -100, 200, 200);
        print.restore();
    }
    print.filter = "blur(3px)";
    print.fillStyle = "rgba(24, 12, 30, 0.6)";
    print.beginPath();
    for (const { x, row, size } of dancers) {
        print.moveTo(x + 7, row + 2);
        print.ellipse(x + 7, row + 2, 13 * size, 6.4 * size, 0.2, 0, whole);
    }
    print.fill();
    print.filter = "none";
    for (let place = 0; place < 118; place++) {
        const [long, tall] = [right - left, bottom - top];
        const way = ((place + 0.5) / 118) * 2 * (long + tall);
        const [x, y] = way < long ? [left + way, top - 5.5] : way < long + tall ? [right + 5.5, top + way - long] : way < 2 * long + tall ? [right - (way - long - tall), bottom + 5.5] : [left - 5.5, bottom - (way - 2 * long - tall)];
        toys.copy(rimBulb(), moved(x, y, 5));
    }
};

const layWall = (toys: Diorama): void => {
    const { loose } = toys;
    panelling(toys, "bricks", 128, 1960, foot, 0, 134, { tones: ["#5d3743", "#53313d", "#683f48", "#5a3a4c"], grout: "#2e2130", size: 13, seed: 4 });
    loose.box({ kind: "painted", colour: "#4a2c3c" }, 960, foot + 2, 0, 1840, 4, 9, 1.4);
    loose.box({ kind: "glow", colour: "#c9703f", glow: 0.34 }, 66, foot - 8, 0, 124, 4, 134, 1);
    for (const x of [6, 126]) loose.box(veneer, x, foot, 0, 12, 14, 134, 2);
    for (let string = 0; string < 15; string++) toys.put(beadString(), 17 + string * 7.1, foot + 3 + 2 * Math.sin(string * 1.7), { size: 1.5, z: 6 - 5 * luck(string, 3), turn: string });
    toys.put(neonPalm(), 436, foot + 7, { size: 1.56, z: 17 });
    toys.put(neonFlamingo(), 552, foot + 7, { size: 1.62, z: 14 });
    for (const [x, colour, power] of [[430, "#46d79a", 1.1], [548, "#ff5fa6", 1.5]] as const) toys.light([x, foot + 34, 44], 190, colour, power);
    for (const [x, colour] of [[760, "#ff6f9a"], [960, "#8d6bff"], [1160, "#45b9b0"]] as const) toys.light([x, foot + 24, 10], 190, colour, 0.8);
};

const strangers: readonly { x: number; row: number; turn: number; look: Look; z?: number }[] = [
    { x: 212, row: 124, turn: 0.35, z: 21, look: { legs: "sit", shirt: "#3b5a66", trousers: "#5a3a2c", head: "curls", hair: "#33292b", skin: "#734a33", arms: "wave" } },
    { x: 256, row: 124, turn: -0.4, z: 21, look: { legs: "sit", wears: "dress", shirt: "#8a4a62", head: "bob", hair: "#d3ad6a", skin: "#f7d0ae" } },
    { x: 326, row: 124, turn: 0.1, z: 21, look: { legs: "sit", shirt: "#8a6a3c", trousers: "#3a3448", head: "bald", hair: "#4a3229", beard: "full", glasses: true, skin: "#ecb98f", arms: "clap" } },
    { x: 632, row: 134, turn: -0.9, look: { shirt: "#5f4470", trousers: "#5f4470", head: "long", hair: "#77492d", beard: "moustache", skin: "#f7d0ae", arms: "reach" } },
    { x: 674, row: 135, turn: 0.95, look: { wears: "dress", shirt: "#2f6468", head: "bun", hair: "#33292b", skin: "#cf9364", arms: "hips" } },
    { x: 101, row: 286, turn: 0.1, look: { shirt: "#e0cfae", trousers: "#2f2733", head: "short", hair: "#33292b", beard: "moustache", skin: "#cf9364", hands: [[[10, 2, 24], [13, 4, 32]], [[5, 6, 22], [-6, 8, 30]]] } },
    { x: 28, row: 351, turn: 2.75, z: 25, look: { legs: "sit", shirt: "#6d3f64", trousers: "#2f4a52", head: "curls", hair: "#33292b", skin: "#a0673f", arms: "reach" } },
    { x: 72, row: 353, turn: -2.6, z: 25, look: { legs: "sit", wears: "dress", shirt: "#357076", head: "long", hair: "#a55f3d", skin: "#f7d0ae", arms: "wave" } },
];
const towers = [[42, 496, 1.02, [0, 1, 2, 3]], [110, 506, 0.92, [0, 2]], [1878, 486, 1.04, [0, 0, 1, 3]], [1810, 498, 0.94, [2, 1]]] as const;
const layTowers = (toys: Diorama): void => {
    for (const [x, y, size, kinds] of towers) towered(toys, x, y, size, kinds);
    toys.put(coatStand(0), 1884, 332, { size: 1.3, tint: "#6d442f", other: "#4a5a7a" });
    toys.put(lamp(2), 1902, 170, { size: 1.2, tint: "#8a5a3c", other: "#e6cfa4" });
    toys.light([1896, 196, 92], 170, "#ffb978", 0.8);
    toys.put(lamp(6), 1800, 494, { size: 1.5, z: 60, tint: "#b56fa0" });
    toys.light([1806, 512, 84], 100, "#ff7fc0", 0.7);
    toys.put(houseplant(6), 112, 502, { size: 1.15, z: 78, tint: "#c98a4a" });
    for (const [x, y, tint] of [[118, 590, "#2f8d92"], [1806, 584, "#c4605c"]] as const) {
        toys.put(glowCube(), x, y, { size: 1.5, tint });
        toys.light([x, y + 26, 16], 120, tint, 0.9);
        for (const [aside, down, drink] of [[-9, -4, "#ffb05c"], [8, 4, "#ff7f8a"]] as const) toys.put(cocktail(), x + aside, y + down, { size: 1.1, z: 28.4, tint: drink, turn: aside });
    }
    toys.light([76, 760, 96], 260, "#e0609f", 0.95);
    toys.light([1846, 780, 96], 260, "#4fb0c0", 1);
    toys.light([960, 1070, 90], 420, "#8a5cc8", 0.6);
};

export const layDisco = (toys: Diorama): void => {
    Object.assign(toys, { lowest: 0, floor: -400, top: 230 });
    layRoom(toys);
    layShaft(toys);
    layWall(toys);
    layTowers(toys);
    cocktailBar(toys, 70, 236);
    skateRack(toys, 1716, 134);
    coatPile(toys, 1850, 236);
    for (const [model, x, row, turn, size] of [[recordCrate(1), 38, 1003, 0, 1], [recordCrate(4), 1886, 1000, 0, 1], [recordSleeve(0), 104, 1006, 0.5, 1], [recordSleeve(1), 404, 1001, -0.3, 1], [recordSleeve(2), 1130, 1003, 0.24, 1], [recordSleeve(3), 1746, 1006, -0.5, 1], [featherBoa(), 710, 1003, 0, 1], [platformShoe(), 1420, 1000, 0.7, 1.5], [platformShoe(), 1444, 1008, 1.1, 1.5]] as const) toys.put(model, x, row, { turn, size });
    toys.put(velvetBench(112), 268, yOf(126, 0), { size: 1.42, tint: "#74395a" });
    for (const { x, row, turn, look, z = 0 } of strangers) guest(toys, look, x, yOf(row, 0), { size: 1.95, turn, z, cell: 2.1 });
    toys.copy(decks(), placed(moved(booth.x, booth.row, 0), sized(1.5, 0.72, 0.8)), "#4a3352", "#e2b25c");
    toys.light([booth.x, 132, 88], 170, "#ffd6a0", 0.9);
    toys.loose.tube({ kind: "metal", colour: "#8d93a0" }, [[orb.x, yOf(orb.row - 38, 130), 130], [orb.x, yOf(orb.row - 38, 130) - 30, 210]], 0.8, 6);
};

const dancers: readonly (Dancer & { x: number; row: number; late: number })[] = [
    { x: 34, row: 648, late: 0, turn: -0.5, size: 2.05, poses: [0, 1], shoes: "#2f2733", collar: "#cfa878", look: { shirt: "#5a3658", trousers: "#5a3658", skin: "#a0673f", head: "curls", hair: "#33292b", beard: "moustache" } },
    { x: 102, row: 672, late: 0.9, turn: 0.6, size: 1.95, poses: [2, 3], shoes: "#cdb89c", look: { wears: "dress", shirt: "#2f6468", skin: "#f7d0ae", head: "long", hair: "#a55f3d" } },
    { x: 54, row: 736, late: 1.7, turn: -0.1, size: 2, poses: [4, 5], shoes: "#5a3b2c", collar: "#c2985c", look: { shirt: "#3b5a66", trousers: "#7a5038", skin: "#ecb98f", head: "bob", hair: "#4a3229", glasses: true } },
    { x: 112, row: 822, late: 0.4, turn: 0.7, size: 2.05, poses: [1, 2], shoes: "#2f2733", look: { wears: "dress", shirt: "#74395a", skin: "#734a33", head: "curls", hair: "#33292b" } },
    { x: 40, row: 836, late: 2.2, turn: -0.7, size: 2.1, poses: [3, 0], shoes: "#3a2a30", collar: "#a99ab0", look: { build: 2, shirt: "#3f4a6a", trousers: "#3a3448", skin: "#f7d0ae", head: "bald", hair: "#4a3229", beard: "full" } },
    { x: 78, row: 930, late: 1.2, turn: 0.1, size: 2, poses: [5, 2], shoes: "#7a4a34", collar: "#d2b48a", look: { shirt: "#8a5a3c", trousers: "#2f4a52", skin: "#cf9364", head: "long", hair: "#33292b", beard: "moustache" } },
    { x: 1884, row: 650, late: 1.5, turn: 0.6, size: 1.95, poses: [3, 2], shoes: "#d8c6a4", look: { wears: "dress", shirt: "#6d3f64", skin: "#ecb98f", head: "ponytail", hair: "#d3ad6a" } },
    { x: 1826, row: 690, late: 0.2, turn: -0.3, size: 2.05, poses: [4, 1], shoes: "#2f2733", skates: true, look: { shirt: "#2f6a68", trousers: "#5a3658", skin: "#734a33", head: "curls", hair: "#33292b", glasses: true } },
    { x: 1888, row: 786, late: 2.4, turn: 0.8, size: 2.05, poses: [0, 3], shoes: "#4a2f2a", collar: "#c2985c", look: { shirt: "#7a3f4a", trousers: "#7a3f4a", skin: "#f7d0ae", head: "short", hair: "#a55f3d", beard: "moustache" } },
    { x: 1818, row: 826, late: 0.8, turn: -0.7, size: 1.95, poses: [2, 5], shoes: "#cdb89c", look: { wears: "dress", shirt: "#8a6a3c", skin: "#a0673f", head: "bun", hair: "#33292b" } },
    { x: 1868, row: 918, late: 1.9, turn: 0.2, size: 2.05, poses: [1, 4], shoes: "#2f2733", collar: "#a9b4b0", look: { shirt: "#3b5a66", trousers: "#3b5a66", skin: "#ecb98f", head: "curls", hair: "#77492d" } },
];
const troupe = dancers.map((dancer, place) => ({
    ...dancer,
    steps: ([0, 1] as const).map((beat) => ({ key: `disco dancer ${place} ${beat}`, box: [92, 108, 20] as const, floats: true, build: (toys: Diorama): void => danced(toys, dancer, beat) })),
}));
const cones = towers.flatMap(([x, y, size, kinds]) => conesOf(x, y, size, kinds).filter(([, , reach]) => reach > 12).map(([atX, atY, reach]) => ({ x: atX, y: atY, size, key: `disco cone ${reach} ${size}`, box: [reach * 2 * size + 10, reach * 1.7 * size + 10] as const, build: (toys: Diorama): void => toys.put(speakerCone(reach), 0, 0, { size, z: 0 }) })));
const nods = ([-1, 0, 1] as const).map((nod) => ({ key: `disco poodle ${nod}`, box: [72, 74, 43] as const, floats: true, build: (toys: Diorama): void => toys.put(poodle(nod), 0, 0, { size: 1.9, z: 0 }) }));
const paw = { key: "disco paw", box: [58, 56, 12, -19] as const, build: (toys: Diorama): void => toys.put(poodlePaw(), 0, 0, { size: 1.9, z: 0 }) };
const labels = Array.from({ length: 8 }, (_, step) => ({ key: `disco label ${step}`, box: [22, 18] as const, floats: true, build: (toys: Diorama): void => toys.copy(recordLabel(step), placed(sized(1.5, 0.8, 0.8), spun((step / 8) * whole))) }));
const balls = Array.from({ length: ballSteps }, (_, step) => ({ key: `disco ball ${step}`, box: [84, 88] as const, floats: true, build: (toys: Diorama): void => toys.put(mirrorBall(step), 0, 0, { size: 1.04, z: 0 }) }));

const spotlit: Partial<Mood> = { ...cellar, tint: [0.92, 0.8, 1] };
const beatFor = 330;
const drawNeon = (context: Paint, now: number): void => {
    context.globalCompositeOperation = "lighter";
    context.globalAlpha = Math.sin(now / 1700) > 0.985 ? 0.4 : 0.92 + 0.08 * Math.sin(now / 90);
    drawStill(context, "disco neon", [500, 58, 340, 130], (still) => {
        for (const [x, y, reach, tone, power] of [[-68, -22, 52, "#2fd08a", 0.34], [-64, 12, 46, "#ff9c3f", 0.24], [-66, 32, 40, "#2fb4e0", 0.26], [48, -4, 62, "#ff4f9e", 0.42]] as const) {
            const glow = still.createRadialGradient(x, y, 0, x, y, reach);
            for (const [at, part] of [[0, 1], [0.4, 0.46], [1, 0]] as const) glow.addColorStop(at, alpha(tone, power * part));
            still.fillStyle = glow;
            still.fillRect(x - reach, y - reach, reach * 2, reach * 2);
        }
    }, 0.5);
    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
};
export const liveDisco = (context: Paint, now: number): void => {
    const phase = (now / beatFor / Math.PI) % 1;
    const thump = (1 - ((phase * 2) % 1)) ** 3;
    inMood(cellar, () => {
        for (const cone of cones) showToy(context, cone, cone.x, cone.y, { size: 1 + 0.09 * thump });
    });
    drawBallSpots(context, now);
    drawNeon(context, now);
    inMood(spotlit, () => {
        for (const { x, row, late, steps } of troupe) {
            const swing = now / beatFor + late;
            showToy(context, steps[Math.floor(swing / Math.PI) % 2], x + 2 * Math.sin(swing * 2), row - 7 * Math.abs(Math.sin(swing)), { others: () => steps });
        }
    });
    inMood(cellar, () => {
        const nod = Math.round(Math.sin(phase * 2 * whole));
        showToy(context, nods[nod + 1], booth.x, booth.row - 25 + nod, { others: () => nods });
        for (const side of [-1, 1]) showToy(context, labels[Math.floor(now / 90) % labels.length], booth.x + side * 51, booth.row - 22.4, { others: () => labels });
        const scratch = Math.sin(now / 1500) > 0.2 ? 5 * Math.sin(now / 85) : 0;
        showToy(context, paw, booth.x + scratch - 4, booth.row - 25 + nod * 0.5);
        showToy(context, balls[Math.floor(now / 80) % ballSteps], orb.x, orb.row, { others: () => balls });
    });
    for (const [aside, down, late] of [[-15, -14, 0], [12, -20, 2.1], [4, 8, 4], [-22, 10, 5.2], [22, 4, 1.1]] as const) {
        const long = Math.round(3 * Math.max(0, Math.sin(now / 460 + late)) ** 6) * 5;
        if (long) drawStill(context, `disco star ${long}`, [orb.x + aside, orb.row + down, 34, 34], (still) => {
            still.fillStyle = alpha("#ffffff", 0.95);
            still.beginPath();
            for (let tip = 0; tip < 8; tip++) still.lineTo(Math.cos((tip * Math.PI) / 4) * (tip % 2 ? 1.4 : long), Math.sin((tip * Math.PI) / 4) * (tip % 2 ? 1.4 : long));
            still.fill();
        });
    }
};

const wisps = Array.from({ length: 8 }, (_, wisp) => ({ turn: wisp * 2.4, out: 0.3 + 0.6 * luck(wisp, 2), late: wisp * 1.7 }));
const drawSteam = (context: Paint, now: number): void => {
    context.globalCompositeOperation = "lighter";
    for (const [turn, course] of lanterns) {
        const [size, [x, y, z]] = [shrunk(course / courses), inShaft(course / courses, turn, 0.965)];
        drawStill(context, `disco halo ${course}`, [x, y - 0.75 * z - 8 * size, 156 * size, 156 * size], (still) => drawGlow(still, 0, 0, 78 * size, "#a8602a"), 1);
    }
    for (const { turn, out, late } of wisps) {
        const swing = turn + now / 11000;
        context.save();
        context.translate(960 + Math.cos(swing) * 260 * out, 604 + Math.sin(swing) * 120 * out - 14 * Math.sin(now / 2600 + late));
        context.rotate(Math.sin(now / 4300 + late) * 0.24);
        context.globalAlpha = 0.62 + 0.3 * Math.sin(now / 1900 + late);
        const wisp = Math.floor(late) % 3;
        drawStill(context, `disco steam ${wisp}`, [0, 0, 420, 190], (still) => {
            for (let puff = 0; puff < 12; puff++) {
                const share = puff / 11;
                const [x, y, reach] = [(share - 0.5) * 270, 26 * Math.sin(share * 5 + wisp * 2) + 14 * Math.sin(puff * 2.3 + wisp), 26 + 42 * Math.sin(share * Math.PI) * (0.7 + 0.3 * Math.sin(puff * 1.9))];
                const glow = still.createRadialGradient(x, y, 0, x, y, reach);
                for (const [at, power] of [[0, 0.13], [0.5, 0.06], [1, 0]] as const) glow.addColorStop(at, alpha("#8a62e0", power));
                still.fillStyle = glow;
                still.fillRect(x - reach, y - reach, reach * 2, reach * 2);
            }
        }, 0.5);
        context.restore();
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
};

const crack = (still: Paint, seed: number): void => {
    const [hubX, hubY] = [(luck(seed, 1) - 0.5) * 60, (luck(seed, 2) - 0.5) * 60];
    const rays = Array.from({ length: 9 }, (_, ray) => {
        const turn = seed + (ray / 9) * whole + luck(seed, ray + 4) * 0.5;
        const far = Math.min((92 - Math.sign(Math.cos(turn)) * hubX) / Math.abs(Math.cos(turn)), (92 - Math.sign(Math.sin(turn)) * hubY) / Math.abs(Math.sin(turn)));
        return [0, 0.34, 0.66, 1].map((share): Flat => { const at = turn + (share % 1 ? (luck(seed + ray, share * 9) - 0.5) * 0.3 : 0); return [hubX + Math.cos(at) * far * share, hubY + Math.sin(at) * far * share]; });
    });
    still.strokeStyle = "#dfe8f4";
    for (const [ray, spots] of rays.entries()) for (let step = 1; step < 4; step++) {
        still.lineWidth = 4.4 - step;
        still.beginPath();
        still.moveTo(...spots[step - 1]);
        still.lineTo(...spots[step]);
        if (step < 3 && luck(seed + ray, step + 20) < 0.5) still.lineTo(...rays[(ray + 1) % 9][step]);
        still.stroke();
    }
};
interface Fall {
    x: number;
    y: number;
    kind: number;
    tile: number;
}
const fallen = (kind: number, seed: number, paint: (still: Paint, kind: number) => void) => ({ key: `disco fall ${kind} ${seed}`, box: [204, 240] as const, floats: true, build: recorded((still) => { still.translate(0, -5); paint(still, kind); crack(still, seed); }, 1, false) });
let sinking: ReturnType<typeof fallen>[] = [];
export const drawShaft = (context: Paint, now: number, isOpen: boolean, falls: readonly Fall[], share: number, paint: (still: Paint, kind: number) => void): void => {
    if (!sinking.length) sinking = [9, 13, 17, 21, 31, 35, 39, 43].map((seed, index) => fallen(index % 4, seed, paint));
    inMood(cellar, () => keepToys(context, beams, 1, true));
    keepToys(context, sinking, 1, true);
    if (isOpen) drawSteam(context, now);
    for (const { x, y, kind, tile } of falls) {
        const depth = (share * (0.86 + 0.14 * luck(tile, 3))) ** 2.2;
        const size = shrunk(depth);
        context.save();
        context.translate(960 + (x - 960) * size, vanish(depth) + (y - 564) * size);
        context.rotate((luck(tile, 6) - 0.5) * 1.5 * depth);
        context.globalAlpha = 1 - share ** 8;
        showToy(context, sinking[kind + (luck(tile, 5) < 0.5 ? 4 : 0)], 0, 5 * size, { size });
        context.restore();
    }
    if (falls.length) inMood(cellar, () => drawBeams(context));
};

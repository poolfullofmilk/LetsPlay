import { clamp } from "../../Geometry.ts";
import { shade } from "../../Scenery.ts";
import { agave, armadillo, boulders, buttes, campfire, deadTree, prickly, rattler, saguaro, skullToy, strata, wagon, waterTower } from "../DesertLand.ts";
import { crowd, person } from "../Folk.ts";
import { showToy } from "../Front.ts";
import { chalet, conifer } from "../FrostPeakModels.ts";
import { blend, froth, sampled, smooth } from "../Isle.ts";
import { cane, lollipop, model, rock as stoneToy, tuft } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { lumps } from "../Mould.ts";
import { bale, brazier, strung } from "../Outdoors.ts";
import { Field } from "../Outlines.ts";
import { formed, layWater, luck, timber } from "../Props.ts";
import { crew, drum, leanTo, litStand, pitRow, racer, strollers, toolChest, tyreStack } from "../RaceLand.ts";
import { belfry, bellToy, bootStation, fondue, frozenFall, guardStone, mintWheel, monastery, redArch, steamer, strataAt, viaduct, vulture } from "../RaceSights.ts";
import type { Flag, Look } from "../RaceTrack.ts";
import { away, banner, circled, flagAt, flat, headings, inAny, ledge, of, outside, splinedFlat, vecs, wood } from "../RaceTrack.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import { bonbon, cone, cupcake, doughnut, floss, gingerHouse, gingerMan, gumdrop, gummyBear, macaron, marshmallow } from "../Sweets.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy } from "../Toys.ts";
import { skis, sledge, snowMan } from "../WinterLand.ts";

const canyonFlags: readonly Flag[] = [[506, 700, 108, "#c4423a"], [650, 700, 108, "#3fa49c"], [794, 700, 108, "#e0a030"], [1346, 472, 96, "#c4423a"]];
const river: Flat[] = splinedFlat([[1450, 1190], [1522, 1085], [1612, 1002], [1716, 934], [1832, 880], [1990, 780]]);
const noon: Partial<Mood> = { lamp: [-0.52, -0.42, 0.74], spread: 0.1, tint: [1.14, 1.05, 0.93], dome: [0.42, 0.47, 0.56], pool: [820, 440, 1500, 0.2] };
export const canyon = (): Look => {
    const [sand, rust, pale] = vecs("#dba36c", "#c98350", "#e9bf8c");
    const stream = new Field(-130, -150, 2180, 1380, 10, 190);
    river.slice(1).forEach((spot, at) => stream.near(river[at], spot, 180));
    const bankAt = (x: number, y: number) => sampled(stream, x, y);
    return {
        mood: noon,
        road: ["#625d5e", "#545053"],
        edge: { kind: "stone", colour: "#e4c49c" },
        kerbs: ["#c4423a", "#ece3d0"],
        bed: "#e2b67e",
        beds: [1, 4, 6],
        level: [[490, 660, 810, 748], [1330, 380, 1650, 540]],
        highAt: (x, y, far) => flat + smooth(20, 120, far) * smooth(104, 170, bankAt(x, y)) * Math.max(0, 6 + 24 * lumps(x / 120, y / 90, 2)) - 76 * smooth(98, 88, bankAt(x, y)),
        coatAt: (x, y, far) => {
            const drift = clamp(0.5 + 1.6 * lumps(x / 90, y / 60, 5) + 0.7 * lumps(x / 20, y / 16, 3), 0, 1);
            return ["sand", blend(blend(sand, rust, drift), pale, 0.3 * smooth(40, 0, far))];
        },
        dress: (ground) => {
            const { toys, lane } = ground;
            const { loose } = toys;
            toys.floor = -90;
            const water = vecs("#2f7f86", "#4fa5a2", "#9fd0c2");
            loose.wear({ kind: "sea", colour: "#ffffff" });
            loose.weave(river.length, 9, (along, across) => {
                const [x, y] = river[along];
                const [fromX, fromY] = river[Math.max(0, along - 1)];
                const [toX, toY] = river[Math.min(river.length - 1, along + 1)];
                const long = Math.hypot(toX - fromX, toY - fromY);
                const out = across / 4 - 1;
                loose.dye(blend(blend(water[0], water[1], clamp(0.5 + 1.6 * lumps(along / 2, out * 2, 4), 0, 1)), water[2], Math.abs(out) ** 4 * 0.8));
                loose.corner(x - ((toY - fromY) / long) * out * 50, y + ((toX - fromX) / long) * out * 50, flat - 59, 0, 0, 1);
            });
            const flowing = (along: number): readonly [x: number, y: number, eastward: number, southward: number] => {
                const place = Math.min(river.length - 1.001, Math.max(0, along * (river.length - 1)));
                const [[x, y], [toX, toY]] = [river[Math.floor(place)], river[Math.floor(place) + 1]];
                const long = Math.hypot(toX - x, toY - y);
                return [x + (toX - x) * (place % 1), y + (toY - y) * (place % 1), (toX - x) / long, (toY - y) / long];
            };
            for (let streak = 0; streak < 54; streak++) {
                const [from, out, long] = [luck(streak, 1), 74 * (luck(streak, 2) - 0.5), 0.05 + 0.08 * luck(streak, 3)];
                loose.tube({ kind: "sea", colour: streak % 3 ? "#5fb0ac" : "#a5d8cc" }, Array.from({ length: 10 }, (_, step): Vec => { const [x, y, east, south] = flowing(from + (step / 9) * long); const aside = out + 1.6 * Math.sin(step * 1.1 + streak); return [x - south * aside, y + east * aside, flat - 59.6 + 0.9 * Math.sin((step / 9) * Math.PI)]; }), 1, 5);
            }
            for (const side of [-1, 1]) formed(loose, "stone", 84, 34, (along, share) => {
                const [x, y, east, south] = flowing(along);
                const down = clamp((share - 0.09) / 0.91, 0, 1);
                const flute = (0.4 + down) * (11 * lumps(along * 13, side, 3) + 6 * lumps(along * 37, side * 2, down * 2));
                const out = side * (share < 0.09 ? 108 - 190 * share : 91 - 45 * down + flute);
                return [x - south * out, y + east * out, share < 0.03 ? flat - 2 : flat + 0.7 - 62 * ledge(Math.min(0.999, down), 4)];
            }, (along, share) => (share < 0.1 ? sand : strataAt(-46 * ledge(clamp((share - 0.09) / 0.91, 0, 0.999), 4), 2.4 * lumps(along * 9, 2, side))), false);
            const layers = (...steps: number[]) => steps.map((high, at): readonly [number, number] => [high, (at % 2 ? 0.95 : 1.02) - 0.052 * at]);
            strata(loose, 452, 408, -3, 166, 74, layers(9, 13, 8, 15, 7, 12, 8, 12, 6), 2, 96);
            strata(loose, 292, 448, -3, 34, 25, layers(8, 12, 7, 14, 7, 12, 6), 5, 60);
            strata(loose, 622, 452, -3, 42, 26, layers(9, 11, 7, 10), 7, 64);
            strata(loose, 944, 208, -3, 36, 26, [[10, 1.3], [12, 1], [7, 1.04], [16, 0.72], [7, 0.78], [15, 0.52], [6, 0.56], [13, 0.36], [9, 0.72], [7, 0.6]], 3, 54);
            strata(loose, 1004, 242, -3, 25, 18, [[9, 1.3], [11, 0.92], [6, 0.98], [13, 0.66], [6, 0.7], [10, 0.44], [8, 0.82]], 8, 46);
            strata(loose, 1286, 372, -3, 24, 17, [[8, 1.2], [9, 0.9], [6, 0.96], [9, 0.6]], 4, 44);
            toys.put(redArch(), 1010, 672, { size: 1.14, z: 0 });
            toys.put(bootStation(), 1490, 448, { size: 1.2 });
            for (const [variant, x, y, turn, tint, other] of [[1, 1560, 500, 0.12, "#e0a030", "#2f6f7c"], [0, 1452, 516, -0.08, "#3fa49c", "#efe6d2"], [2, 1346, 512, 0.2, "#c4423a", "#efe6d2"]] as const) toys.put(racer(variant), x, y, { size: 0.6, turn, tint, other, z: 1 });
            for (const [pose, x, y, turn, tone] of [[0, 1402, 520, 0.6, "#3fa49c"], [1, 1508, 512, 0.9, "#e0a030"], [2, 1500, 540, -0.3, "#3fa49c"], [3, 1392, 494, 0.3, "#c4423a"], [1, 1612, 520, -1, "#e0a030"]] as const) crew(toys, x, y, turn, pose, tone);
            toys.put(toolChest(), 1420, 482, { size: 0.8, tint: "#c4423a" });
            const plank: Skin = { kind: "wood", colour: "#b98a58" };
            litStand(toys, 650, 742, 284, { step: plank, seed: 6 });
            for (const [at, x] of [506, 602, 698, 794].entries()) { for (const [y, high] of [[694, at % 2 ? 84 : 112], [752, at % 2 ? 92 : 70]] as const) loose.post(timber, x, y, -2, 2.4, high, 0.8); }
            for (let sail = 0; sail < 3; sail++) {
                const [from, isHigh] = [506 + sail * 96, sail % 2 === 0];
                const cloth: Skin = { kind: "cloth", colour: ["#d9603f", "#efe0bf", "#3fa49c"][sail] };
                loose.sheet(cloth, 11, 9, (across, down) => {
                    const [back, front] = isHigh ? [112 - 28 * across, 70 + 22 * across] : [84 + 28 * across, 92 - 22 * across];
                    const pull = 9 * Math.sin(Math.PI * across) * (1 - 2 * down);
                    return [from + 1 + across * 94 + 5 * Math.sin(Math.PI * down) * (1 - 2 * across), 694 + 58 * down + pull, back + (front - back) * down - 5 * Math.sin(Math.PI * across) * Math.sin(Math.PI * down)];
                });
            }
            toys.put(waterTower(), 372, 664, { size: 0.92 });
            toys.put(buttes(), 1214, 640, { size: 0.5, z: 0 });
            toys.put(wagon(0), 862, 640, { size: 0.62, turn: 0.2 });
            toys.put(campfire(), 912, 708, { size: 0.52 });
            crowd(toys, [[868, 706], [890, 692], [944, 700], [1110, 726], [1130, 722]], { ...strollers, seed: 3 });
            strung(toys, [508, 752, 66], [792, 752, 88], "pennants", { sag: 12, size: 0.6, tones: ["#c4423a", "#e0a030", "#efe6d2", "#3fa49c"] });
            for (const place of lane.bends.keys()) {
                if (place % 3 === 2) outside(ground, place, 31, (x, y, turn, at) => toys.put(drum(at % 4 === 3 ? 2 : 0), x, y, { size: 0.86, turn: turn + at, z: flat, tint: of(["#c4423a", "#3fa49c", "#e0a030"], at + Math.floor(at / 4)), other: "#efe6d2" }), { breaks: 0.3 });
                else if (place % 3 === 1) outside(ground, place, 24.6, (x, y, _turn, at) => toys.put(tyreStack(Math.floor(luck(place + 9, at) * 4.99)), x, y, { turn: at, z: flat, tint: of(["#ece3d0", "#c4423a"], at) }), { breaks: 0.36 });
                else outside(ground, place, 25.4, (x, y, turn, at) => { if (at % 6 === 5) toys.put(bale(1), x, y, { size: 0.42, turn, z: flat }); else toys.put(tyreStack([3, 0, 2][at % 3]), x, y, { turn: at, z: flat - 3.6, tint: of(["#ece3d0", "#c4423a"], at) }); }, { breaks: 0.4 });
            }
            const built = [[250, 290, 690, 500], [890, 100, 1050, 290], [1250, 320, 1320, 400], [486, 560, 820, 760], [320, 560, 424, 690], [826, 560, 1300, 740], [1320, 330, 1660, 560]] as const;
            const isDry = (x: number, y: number) => !inAny(x, y, built) && bankAt(x, y) > 132;
            wood(ground, 4, [92, 16, 70], (x, y) => isDry(x, y) && lumps(x / 60, y / 60, 6) > 0, (x, y, at, share) => toys.put(saguaro(at % 4), x, y, { size: 0.5 + 0.3 * share, turn: at }));
            wood(ground, 12, [56, 14, 26], (x, y) => isDry(x, y) && lumps(x / 70, y / 50, 14) > 0.02, (x, y, at, share) => {
                if (at % 5 === 0) toys.put(prickly(at % 4), x, y, { size: 0.42 + 0.2 * share, turn: at });
                else if (at % 5 === 2) toys.put(agave(at % 3), x, y, { size: 0.36 + 0.2 * share, turn: at });
                else if (at % 5 === 4) toys.put(boulders(at % 4), x, y, { size: 0.26 + 0.3 * share, turn: share - 0.5 });
                else toys.put(tuft(), x, y, { size: 0.4 + 0.3 * share, turn: at, tint: of(["#a89a4e", "#8f9a5a", "#c2a052"], at) });
            });
            for (const [at, [x, y, size]] of ([[602, 516, 0.62], [300, 498, 0.5], [664, 470, 0.44], [1040, 330, 0.4], [886, 318, 0.36], [1300, 300, 0.4], [1690, 760, 0.5], [1880, 1010, 0.6], [1120, 700, 0.34], [900, 660, 0.3]] as const).entries()) toys.put(boulders(at % 4), x, y, { size, turn: 0.3 * (luck(3, at) - 0.5) });
            toys.put(deadTree(), 1262, 716, { size: 0.86 });
            toys.put(skullToy(0), 446, 742, { size: 0.4, turn: 0.4 });
            toys.put(armadillo(), 818, 738, { size: 0.42, turn: 0.2 });
            toys.put(rattler(), 1284, 420, { size: 0.42 });
            for (const flag of canyonFlags) flagAt(toys, flag);
        },
        life: (context, now) => {
            for (let bird = 0; bird < 3; bird++) {
                const [aside, down, heading] = circled(now + bird * 11960, 5200, 128 + bird * 20, 50 + bird * 9);
                const [x, y] = [474 + aside, 366 + down];
                const beat = Math.sin(now / 1700 + bird * 2) > 0.5 ? Math.floor(now / 110 + bird) % 4 : 2;
                shade(context, x + 46, y + 74, 24, 7, heading + Math.PI / 2, 0.3);
                showToy(context, vulture(beat), x, y, { turn: heading, size: 0.66, others: () => Array.from({ length: 4 }, (_, step) => vulture(step)) });
            }
            banner(context, now, canyonFlags);
        },
    };
};

const passFlags: readonly Flag[] = [[1046, 762, 112, "#c4423a"], [1190, 762, 112, "#e0a030"], [1334, 762, 112, "#3f6f9c"], [1650, 742, 78, "#c4423a"], [1868, 742, 78, "#3f6f9c"]];
const gullies = [[196, 484, 792, 590], [196, 726, 962, 838], [372, 240, 906, 350]] as const;
const tarn = [1172, 566, 116, 40] as const;
const shore = (turn: number): number => 1 + 0.08 * Math.sin(turn * 3 + 0.6) + 0.05 * Math.sin(turn * 5 + 2);
const minster = [1420, 470] as const;
const roofSnow = (mould: Mould, wide: number, [back, front]: Flat, heightAt: (y: number) => number, seed: number): void => {
    const [white, shade] = vecs("#e6edf5", "#b4c7de");
    formed(mould, "cotton", 90, 16, (across, down) => {
        const x = (across - 0.5) * (wide + 6 * lumps(down * 3, seed, 7));
        const y = back + (front + 9 * lumps(x / 34, seed, 1) + 4 * lumps(x / 12, seed, 4) - back) * down;
        const round = Math.sqrt(Math.max(0, 1 - (2 * down - 1) ** 4)) * Math.min(1, 16 * Math.min(across, 1 - across)) ** 0.5;
        return [x, y, heightAt(y) - 2 + (8 + 5 * lumps(x / 40, down * 1.6, seed)) * round];
    }, (_, down) => blend(white, shade, smooth(0.86, 1, down)), false);
};
const alp = (variant: number): Mould => model(`lapDash alp ${variant}`, (mould) => {
    const [sides, rings, high] = [104, 28, 132];
    const [white, blue, dark, grey] = vecs("#dbe4ee", "#a9bfd9", "#59616f", "#8a919e");
    const fold = (value: number) => 1 - Math.abs(2 * (value - Math.floor(value)) - 1);
    const ridgeAt = (side: number, out: number) => {
        const turn = (side / sides) * Math.PI * 2;
        const [x, y] = [Math.cos(turn), Math.sin(turn)];
        const bend = 0.7 * lumps(x * 1.6 + variant * 5, y * 1.6, out * 2.6) + 0.2 * lumps(x * 5, y * 5 + variant, out * 9);
        return 0.72 * fold(side / (sides / 5) + bend + variant * 0.37) + 0.28 * fold(side / (sides / 12) + bend * 3);
    };
    const spots = Array.from({ length: rings }, (_, ring) => Array.from({ length: sides }, (_, side): readonly [Vec, number] => {
        const [out, turn] = [(ring / (rings - 1)) ** 1.1, (side / sides) * Math.PI * 2];
        const ridge = ridgeAt(side, out);
        const reach = 100 * out * (0.84 + 0.3 * ridge * out);
        const [x, y] = [Math.cos(turn) * reach, Math.sin(turn) * reach];
        const up = high * ((1 - out) ** 0.94 * (1 - 0.44 * (1 - ridge) * smooth(0, 0.6, out)) + smooth(0.04, 0.3, out) * (1 - out) * (0.42 * lumps(x / 24, y / 24, variant) + 0.16 * lumps(x / 8, y / 8, variant))) - 7 * out ** 6;
        return [[x + (variant % 2 ? 13 : -13) * (1 - out) ** 2, y - 6 * (1 - out) ** 2, up], ridge];
    }));
    mould.weave(sides, rings, (side, ring) => {
        const [[x, y, z], ridge] = spots[ring][side];
        const [[eastX, eastY, eastZ], [westX, westY, westZ]] = [spots[ring][(side + 1) % sides][0], spots[ring][(side + sides - 1) % sides][0]];
        const [[innerX, innerY, innerZ], [outerX, outerY, outerZ]] = [spots[Math.max(0, ring - 1)][side][0], spots[Math.min(rings - 1, ring + 1)][side][0]];
        const [ax, ay, az, bx, by, bz] = [eastX - westX, eastY - westY, eastZ - westZ, outerX - innerX, outerY - innerY, outerZ - innerZ];
        const share = z / high + 0.42 * (0.42 - ridge) + 0.34 * lumps(x / 19, y / 19, z / 15) + 0.12 * lumps(x / 6, y / 6, z / 6) + 0.9 * smooth(0.8, 1, ring / rings);
        const isSnow = share > 0.42;
        mould.wear({ kind: isSnow ? "cotton" : "stone", colour: "#ffffff" });
        mould.dye(isSnow ? blend(blue, white, smooth(0.42, 0.62, share)) : blend(dark, grey, clamp(0.45 + 1.6 * lumps(x / 9, y / 9, z / 5), 0, 1)));
        if (ring) mould.corner(x, y, z, by * az - ay * bz, ax * bz - bx * az, ay * bx - ax * by);
        else mould.corner(x, y, z, 0, 0, 1);
    }, true);
});
export const summit = (): Look => {
    const [snowy, shade] = vecs("#d3dde8", "#9fb7d3");
    const minsterAt = (x: number, y: number) => away(x, y, [minster[0], minster[1], 116, 52]);
    return {
        mood: { lamp: [-0.6, -0.3, 0.72], tint: [1.04, 1.02, 1], dome: [0.42, 0.5, 0.62], pool: [760, 420, 1400, 0.2] },
        road: ["#5d6068", "#50535c"],
        edge: { kind: "stone", colour: "#b9bcc4" },
        kerbs: ["#c4423a", "#efe8dc"],
        fine: [[1030, 512, 290, 116]],
        level: [[1036, 700, 1344, 816], [1640, 690, 1884, 850]],
        highAt: (x, y, far) => {
            const roll = flat + smooth(16, 110, far) * Math.max(0, 6 + 22 * lumps(x / 110, y / 84, 3));
            const terrace = smooth(2.1, 1, minsterAt(x, y));
            const raised = flat + (roll + (34 - roll) * terrace - flat) * smooth(10, 56, far);
            const inGully = gullies.reduce((most, [left, top, right, bottom]) => (y > top && y < bottom ? Math.max(most, smooth(0, 46, Math.min(x - left, right - x)) * (2 * y < top + bottom ? smooth(-13, -3, far) : smooth(2, 13, far))) : most), 0);
            const banked = Math.min(raised, flat - 5 + (raised - flat + 5) * smooth(0.98, 1.12, away(x, y, tarn) / shore(Math.atan2((y - tarn[1]) / tarn[3], (x - tarn[0]) / tarn[2]))));
            return banked + (-66 + 5 * lumps(x / 40, y / 20, 2) - banked) * inGully;
        },
        coatAt: (x, y) => ["cotton", blend(snowy, shade, clamp(0.34 + 1.5 * lumps(x / 80, y / 56, 4) + 0.8 * lumps(x / 22, y / 17, 7), 0, 1))],
        dress: (ground) => {
            const { toys, lane, farAt, isInside } = ground;
            const { loose } = toys;
            toys.floor = -90;
            for (let along = 0, place = 0; along < lane.lap; along += 6) for (const side of [-1, 1]) {
                const { x, y, heading } = lane.at(along, side * 90);
                const out = side * Math.cos(heading);
                if (out < 0.985 || along % 78 >= 6 || toys.heightAt(x - Math.sin(heading) * side * 14, y + out * 14) > -52) continue;
                toys.put(viaduct(place++), x, y, { size: 1.31, turn: heading + (side < 0 ? Math.PI : 0), z: -62 });
            }
            for (const [left, top, right, bottom] of gullies) for (let x = left + 70; x < right - 40; x += 150) toys.light([x, (top + bottom) / 2 + 26, -24], 190, "#c3e0ff", 0.75);
            layWater(toys, shore, { x: tarn[0], y: tarn[1], wide: tarn[2], high: tarn[3] }, ["#8fc3da", "#a4d2e4", "#bfe3ee", "#dcf1f6"], flat - 1.4, "enamel");
            froth(loose, Array.from({ length: 110 }, (_, step): Flat => { const turn = (step / 110) * Math.PI * 2; return [tarn[0] + Math.cos(turn) * shore(turn) * (tarn[2] + 3), tarn[1] + Math.sin(turn) * shore(turn) * (tarn[3] + 2)]; }), flat - 1.6, 4.6, (_, x, y) => 6.4 + 6 * lumps(x / 24, y / 15, 3), true, "#d3dde8");
            for (const [variant, x, y, size, turn] of [[0, 1204, 402, 1.3, 0.2], [1, 1078, 428, 1.1, 1.1], [2, 1350, 402, 1.14, 2], [0, 1470, 396, 0.98, 3.7], [2, 46, 372, 1.24, 3.4], [1, 126, 392, 0.8, 5]] as const) toys.put(alp(variant), x, y, { size, turn, z: flat - 1 });
            toys.put(frozenFall(), 1172, 506, { size: 1.04, z: flat });
            for (const [at, [x, y, size]] of ([[1082, 512, 1.1], [1062, 496, 0.8], [1262, 510, 1.2], [1284, 494, 0.8], [1106, 528, 0.6], [1244, 528, 0.6]] as const).entries()) toys.put(stoneToy(at), x, y, { size, turn: at * 2, tint: of(["#8f97a5", "#7f8896"], at) });
            for (let mark = 0; mark < 9; mark++) { const [atX, atY, wide, from] = [tarn[0] - 66 + 132 * luck(1, mark), tarn[1] - 6 + 22 * luck(2, mark), 26 + 40 * luck(3, mark), 6 * luck(4, mark)]; loose.tube({ kind: "cotton", colour: "#f1f8fb" }, Array.from({ length: 14 }, (_, step) => [atX + Math.cos(from + step * 0.2) * wide, atY + Math.sin(from + step * 0.2) * wide * 0.3, flat - 1.6] as const), 0.8, 4); }
            toys.put(monastery(), minster[0], minster[1], { size: 0.94, z: 32 });
            for (const [at, [x, y, size]] of ([[1428, 560, 0.62], [1462, 548, 0.8], [1494, 530, 0.7], [1522, 506, 0.86], [1546, 474, 0.66], [1340, 556, 0.7], [1318, 536, 0.54]] as const).entries()) toys.put(conifer(at % 3, at % 3 === 1), x, y, { size, turn: at * 2, tint: of(["#3f6a5a", "#4c7a62", "#355c54"], at) });
            litStand(toys, 1190, 806, 284, { step: { kind: "wood", colour: "#8f6748" }, heads: ["beanie", "beanie", "long", "cap", "beanie", "scarf"], seed: 9 });
            toys.upright(1190, 782, 0, () => {
                leanTo(loose, "wood", ["#7d5239", "#8d5f42", "#6f4a34"], 292, 34, 92, 13, { rows: 3, broad: 22 });
                for (const x of [-144, 0, 144]) loose.post(timber, x, -34, 0, 3, 100);
                roofSnow(loose, 306, [-43, -10], (y) => 96 + (6 - y) * 0.382, 3);
            });
            pitRow(toys, 1758, 776, { count: 4, wall: { kind: "wood", colour: "#9a6f4e", along: 0 }, floor: { kind: "stone", colour: "#a3a7af" }, colours: ["#c4423a", "#e0a030", "#3c8a5a", "#3f6f9c"], glow: 0.9, roof: (mould, wide, deep, high) => {
                leanTo(mould, "wood", ["#6f4a34", "#7d5239"], wide, deep - 6, high + 9, 14, { rows: 3, broad: 18 });
                roofSnow(mould, wide + 14, [-49, -13], (y) => high + 13 + (6 - y) * 0.35, 5);
            } });
            for (const [variant, x, y, turn, tint, other] of [[2, 1684, 810, 0.16, "#3f6f9c", "#efe6d2"], [0, 1800, 812, 0.1, "#c4423a", "#efe6d2"]] as const) toys.put(racer(variant), x, y, { size: 0.6, turn, tint, other, z: 0.6 });
            for (const [pose, x, y, turn, tone] of [[0, 1744, 816, 0.7, "#c4423a"], [1, 1850, 820, 1, "#c4423a"], [2, 1636, 824, 0.3, "#3f6f9c"], [3, 1868, 800, -0.4, "#e0a030"]] as const) crew(toys, x, y, turn, pose, tone);
            for (const [at, [x, y]] of ([[1742, 842], [1626, 792]] as const).entries()) { toys.put(brazier(at), x, y, { size: 0.62, tint: "#4a4650" }); toys.light([x, y, 40], 120, "#ffa64a", 1.1); }
            for (const [at, [x, y, size, tint]] of ([[1816, 606, 1, "#8a5a3c"], [1850, 470, 0.84, "#a0683f"], [88, 494, 0.72, "#8a5a3c"], [1790, 994, 0.86, "#a0683f"]] as const).entries()) toys.put(chalet(at), x, y, { size, tint, other: "#c4423a", z: toys.heightAt(x, y) - 1 });
            toys.put(snowMan(0), 1034, 700, { size: 0.62 });
            toys.put(snowMan(2), 1900, 700, { size: 0.62 });
            toys.put(sledge(1), 1000, 716, { size: 0.5, turn: 0.4 });
            for (const [at, [x, y]] of ([[1364, 706], [1378, 712]] as const).entries()) toys.put(skis(at), x, y, { size: 0.5 });
            crowd(toys, [[1056, 620], [1072, 626], [1300, 602], [1316, 612], [1284, 618]], { ...strollers, heads: ["beanie"], seed: 2 });
            for (const place of lane.bends.keys()) {
                if (place % 3 === 2) outside(ground, place, 28, (x, y, turn, at) => toys.put(guardStone(at), x, y, { size: 1.02, turn, z: flat }), { breaks: 0.18, out: 15 });
                else outside(ground, place, 24.6, (x, y, _turn, at) => toys.put(tyreStack(Math.floor(luck(place + 9, at) * 4.99)), x, y, { turn: at, z: flat, tint: of(["#efe8dc", "#c4423a"], at) }), { breaks: 0.36 });
            }
            const built = [[970, 300, 1570, 480], [-60, 270, 200, 440], [1030, 660, 1350, 830], [1620, 660, 1900, 860], [1740, 520, 1890, 640], [1780, 400, 1910, 500], [30, 420, 150, 510], [1720, 920, 1860, 1010], [1040, 500, 1310, 640], [1290, 380, 1550, 536], [1080, 330, 1290, 520]] as const;
            const isLand = (x: number, y: number) => !inAny(x, y, built) && !gullies.some(([left, top, right, bottom]) => x > left && x < right && y > top && y < bottom);
            wood(ground, 7, [36, 19, 64], (x, y) => isLand(x, y) && lumps(x / 130, y / 108, 8) > (isInside(x, y) ? 0.02 : -0.03) && Math.abs(toys.heightAt(x, y) - toys.heightAt(x, y + 8)) < 7, (x, y, at, share) => toys.put(conifer(at % 3, at % 4 === 1), x, y, { size: 0.5 + 0.42 * share, turn: at * 2, tint: of(["#3f6a5a", "#4c7a62", "#355c54"], at) }));
            wood(ground, 15, [104, 14, 14], isLand, (x, y, at, share) => { if (farAt(x, y) > 24) toys.put(stoneToy(at % 6), x, y, { size: 0.4 + 0.4 * share, turn: at, tint: of(["#8f97a5", "#a3a9b4"], at) }); });
            for (const flag of passFlags) flagAt(toys, flag);
        },
        life: (context, now) => {
            const [bellX, bellY] = [minster[0] + belfry[0] * 0.94, minster[1] + belfry[1] * 0.94 * 0.8 + 13];
            const swing = Math.round(3 + 2.6 * Math.sin(now / 420) * (Math.sin(now / 5200) > -0.2 ? 1 : 0.2));
            showToy(context, bellToy(swing), bellX, bellY - 0.75 * (32 + (belfry[2] + 1) * 0.94), { size: 0.78, others: () => Array.from({ length: 7 }, (_, step) => bellToy(step)) });
            const [aside, down, , step] = circled(now, 2600, 66, 15);
            const skater = (heads: number): Wanted => ({ key: `lapDash skater${heads}`, box: [64, 92, 26], build: (toys) => toys.put(person({ shirt: "#c4423a", trousers: "#3f4a66", hat: "#e0a030", head: "beanie", legs: "walk", arms: "cheer", skin: "#f0c29c", hair: "#5a3a2a", up: 0.2 }), 0, 0, { size: 0.86, turn: ((heads - 4) * Math.PI) / 8 }) });
            showToy(context, skater(step), tarn[0] + 12 + aside, tarn[1] + 9 + down, { others: () => headings.map(skater) });
            banner(context, now, passFlags);
            context.fillStyle = "#ffffff";
            for (let flake = 0; flake < 46; flake++) {
                const fall = now * (0.022 + 0.018 * luck(1, flake)) + 1080 * luck(2, flake);
                const x = (1920 * luck(3, flake) + 16 * Math.sin(now / 1900 + flake) + now * 0.008) % 1920;
                context.globalAlpha = 0.34 + 0.3 * luck(4, flake);
                context.beginPath();
                context.arc(x, fall % 1080, 1.3 + 1.5 * luck(5, flake), 0, Math.PI * 2);
                context.fill();
            }
            context.globalAlpha = 1;
        },
    };
};

const sweetFlags: readonly Flag[] = [[402, 744, 108, "#e8829c"], [530, 744, 108, "#8fd0c4"], [658, 744, 108, "#f0b95a"], [1288, 722, 74, "#8fd0c4"], [1492, 722, 74, "#e8829c"]];
const lake = [1452, 520, 196, 104] as const;
const syrup = (turn: number): number => 1 + 0.06 * Math.sin(turn * 3 + 2) + 0.05 * Math.sin(turn * 4 + 0.6);
const lakeAt = (x: number, y: number): number => away(x, y, lake) / syrup(Math.atan2((y - lake[1]) / lake[3], (x - lake[0]) / lake[2]));
const pastels = ["#e8829c", "#8fd0c4", "#f0c069", "#b79ad6", "#f2a679", "#9cc7e8"] as const;
export const candy = (): Look => {
    const [icing, rose, cream, mint, brown] = vecs("#ecafbd", "#e19bae", "#f8e4d2", "#b3dccb", "#7a4630");
    return {
        mood: { lamp: [-0.6, -0.3, 0.72], tint: [1.07, 1.01, 0.95], dome: [0.44, 0.45, 0.52], pool: [820, 440, 1500, 0.2] },
        road: ["#5f5053", "#524548"],
        edge: { kind: "enamel", colour: "#f3e2d2" },
        kerbs: ["#d8455a", "#f3e8da"],
        level: [[388, 700, 676, 816], [1268, 700, 1512, 816]],
        highAt: (x, y, far) => {
            const land = flat + smooth(18, 110, far) * Math.max(0, 12 + 40 * lumps(x / 92, y / 74, 6));
            return Math.min(land, flat - 8 + (land - flat + 8) * smooth(0.98, 1.16, lakeAt(x, y)));
        },
        coatAt: (x, y, far) => {
            const swirl = Math.sin(x / 34 + 3.4 * lumps(x / 120, y / 90, 3) * 4 + y / 60);
            if (lakeAt(x, y) < 1.06) return ["clay", brown];
            return ["clay", blend(blend(blend(icing, rose, clamp(0.5 + 1.7 * lumps(x / 80, y / 62, 5), 0, 1)), cream, smooth(0.55, 0.92, swirl) * 0.8 * smooth(12, 60, far)), mint, smooth(0.2, 0.34, lumps(x / 130, y / 110, 12)) * 0.75)];
        },
        dress: (ground) => {
            const { toys, lane, farAt, isInside } = ground;
            const { loose } = toys;
            layWater(toys, syrup, { x: lake[0], y: lake[1], wide: lake[2], high: lake[3] }, ["#5a3020", "#6a3a26", "#7c4830", "#96603f"], flat - 4, "enamel");
            for (let drip = 0; drip < 56; drip++) { const turn = (drip / 56) * Math.PI * 2; const reach = syrup(turn) * 1.075; loose.ball({ kind: "clay", colour: "#f6e8d8" }, lake[0] + Math.cos(turn) * lake[2] * reach, lake[1] + Math.sin(turn) * lake[3] * reach, flat, 13 + 4 * luck(2, drip), 9 + 3 * luck(3, drip), 5 + 2 * luck(4, drip)); }
            toys.put(fondue(), 1612, 460, { size: 0.86, z: flat - 4 });
            toys.put(gingerHouse(), 468, 548, { size: 0.86, z: toys.heightAt(468, 548) });
            for (const [at, [x, y, size, tint]] of ([[322, 520, 1.5, "#8fd0c4"], [604, 500, 1.7, "#e8829c"], [566, 604, 1.1, "#f0c069"], [366, 632, 1.2, "#b79ad6"], [960, 262, 3, "#e8829c"], [890, 226, 1.8, "#8fd0c4"], [1034, 234, 1.9, "#f0c069"], [1238, 578, 1.2, "#8fd0c4"]] as const).entries()) toys.put(cupcake(at % 8), x, y, { size, tint: of(["#f0b95a", "#c98a52", "#8fd0c4"], at), other: tint, z: toys.heightAt(x, y) });
            litStand(toys, 530, 796, 252, { step: { kind: "clay", colour: "#dba768" }, shirts: pastels, seed: 12 });
            toys.upright(530, 772, 0, () => {
                leanTo(loose, "enamel", ["#6a3f2a", "#74482f", "#5f3725"], 260, 34, 92, 13, { rows: 3, broad: 25 });
                for (const x of [-126, -42, 42, 126]) { loose.post({ kind: "enamel", colour: "#f6ede2" }, x, 1, 0, 4, 92, 1); for (let band = 0; band < 6; band++) loose.lathe({ kind: "enamel", colour: "#d8455a" }, x, 1, 4 + band * 15, [[4.5, 0, 1, 0], [4.5, 6, 1, 0]], 14); }
                for (let drop = 0; drop < 25; drop++) loose.ball({ kind: "clay", colour: "#f4b6c6" }, drop * 11 - 132, 7, 92 - 4 * luck(6, drop), 7, 5, 6 + 6 * luck(6, drop));
            });
            pitRow(toys, 1390, 758, { count: 4, bay: 52, wall: { kind: "clay", colour: "#b8743f" }, floor: { kind: "clay", colour: "#d9a868" }, beam: { kind: "enamel", colour: "#f3e8da" }, colours: pastels, glow: 0.7, roof: (mould, wide, deep, high) => {
                leanTo(mould, "enamel", ["#f3dbe0", "#e8829c"], wide, deep - 6, high + 9, 15, { rows: 1, broad: 17.5, even: true });
                for (let drop = 0; drop < 20; drop++) mould.ball({ kind: "clay", colour: "#f6e8d8" }, drop * 11.4 - 108, 7, high + 8 - 3 * luck(8, drop), 7.4, 5, 5 + 5 * luck(8, drop));
                for (let drop = 0; drop < 11; drop++) mould.ball({ kind: "enamel", colour: pastels[drop % 6] }, drop * 20.6 - 103, -deep + 4, high + 25, 5.4);
            } });
            for (const [variant, x, y, turn, tint, other] of [[1, 1322, 792, 0.18, "#8fd0c4", "#f3e8da"], [2, 1434, 790, 0.1, "#d8455a", "#f3e8da"]] as const) toys.put(racer(variant), x, y, { size: 0.58, turn, tint, other, z: 0.6 });
            for (const [pose, x, y, turn, tone] of [[0, 1376, 800, 0.7, "#8fd0c4"], [1, 1482, 800, 1, "#e8829c"], [3, 1500, 780, -0.4, "#e8829c"], [2, 1280, 796, 0.4, "#f0b95a"]] as const) crew(toys, x, y, turn, pose, tone);
            for (const place of lane.bends.keys()) {
                const { from, to, side } = lane.bends[place];
                const { x, y } = lane.at((from + to) / 2, -side * 134);
                if (y > 90 && y < 990 && x > 24 && x < 1896 && lakeAt(x, y) > 1.3) { toys.put(gingerMan(), x, y, { size: 0.74 }); toys.put(lollipop(place % 4), x + 22, y + 3, { size: 0.62, tint: of(pastels, place) }); }
                if (place % 3 === 1) outside(ground, place, 27, (atX, atY, _turn, at) => toys.put(at % 3 === 2 ? gumdrop(at % 3) : doughnut((at % 4) * 2), atX, atY, { size: at % 3 === 2 ? 0.76 : 0.52, turn: at, z: flat, tint: of(pastels, at) }), { breaks: 0.24 });
                else outside(ground, place, 24.6, (atX, atY, _turn, at) => toys.put(tyreStack(Math.floor(luck(place + 9, at) * 4.99)), atX, atY, { turn: at, z: flat, tint: of(["#f3e8da", "#d8455a", "#f3e8da", "#8fd0c4"], at) }), { breaks: 0.34 });
            }
            const built = [[360, 440, 590, 610], [370, 640, 700, 830], [1250, 640, 1530, 830], [820, 150, 1100, 330], [1540, 330, 1690, 480], [280, 470, 360, 540], [560, 430, 650, 620]] as const;
            const isLand = (x: number, y: number) => !inAny(x, y, built) && lakeAt(x, y) > 1.24;
            wood(ground, 21, [40, 19, 62], (x, y) => isLand(x, y) && lumps(x / 120, y / 96, 9) > 0.02, (x, y, at, share) => {
                const grove = Math.floor((lumps(x / 210, y / 180, 31) + 0.5) * 11) % 3;
                if (grove === 0) toys.put(floss(at % 5), x, y, { size: 0.76 + 0.36 * share, turn: at, tint: of(["#f2b3c4", "#e58aa6", "#f2b3c4", "#a9dfe0"], at) });
                else if (grove === 1) toys.put(at % 6 === 5 ? cone(at % 3) : lollipop(at % 4), x, y, { size: at % 6 === 5 ? 1 : 0.8 + 0.5 * share, tint: of(["#8fd0c4", "#e8829c", "#f0c069"], at) });
                else toys.put(at % 4 ? cane(0) : floss(at % 5), x, y, { size: at % 4 ? 1 + 0.5 * share : 0.8, turn: 0.5 * (share - 0.5), tint: at % 4 ? "#d8455a" : "#a9dfe0" });
            });
            wood(ground, 33, [74, 12, 12], (x, y) => isLand(x, y) && lumps(x / 60, y / 50, 14) > -0.02, (x, y, at, share) => {
                if (farAt(x, y) < 26) return;
                const kind = at % 6;
                if (kind < 3) for (let drop = 0; drop < 2 + (at % 2); drop++) toys.put(gumdrop((at + drop) % 3), x + drop * 15 - 12, y + 7 * (drop % 2), { size: 0.5 + 0.26 * luck(at, drop), tint: of(pastels, at + drop) });
                else if (kind === 3) toys.put(macaron(at % 3), x, y, { size: 0.56, turn: at, tint: of(pastels, at + 1), other: "#f6e8d8" });
                else if (kind === 4) toys.put(bonbon(at % 2), x, y, { size: 0.66, turn: share, tint: of(pastels, at + 2) });
                else if (isInside(x, y)) toys.put(marshmallow(at % 2), x, y, { size: 0.5 });
            });
            toys.put(gummyBear(), 1300, 420, { size: 0.86 });
            crowd(toys, [[1330, 436], [1318, 404], [1290, 640], [560, 640], [420, 640], [590, 560]], { ...strollers, seed: 7, shirts: pastels });
            for (const flag of sweetFlags) flagAt(toys, flag);
        },
        life: (context, now) => {
            const [x, y] = [lake[0] - 22 + 48 * Math.sin(now / 9000), lake[1] + 26 + 1.5 * Math.sin(now / 900)];
            for (const [at, [atX, atY]] of ([[-120, -34], [-60, 74], [72, 70], [74, -62]] as const).entries()) drawToy(context, `lapDash mallow${at % 2}`, lake[0] + atX + 5 * Math.sin(now / 1700 + at), lake[1] + atY + 3 * Math.sin(now / 1100 + at * 2), [66, 56, 8], (toys) => toys.put(marshmallow(at % 2), 0, 0, { size: 0.58 }));
            context.strokeStyle = "rgba(178, 120, 84, 0.5)";
            context.lineWidth = 2;
            for (let ring = 0; ring < 3; ring++) { const share = (now / 2600 + ring / 3) % 1; context.globalAlpha = 1 - share; context.beginPath(); context.ellipse(x - 6, y + 6, 84 + 34 * share, 24 + 16 * share, 0, 0, Math.PI * 2); context.stroke(); }
            context.globalAlpha = 1;
            drawToy(context, "lapDash steamer", x, y, [212, 160, 40], (toys) => toys.put(steamer(), 0, 0, { size: 0.94 }));
            const wheel = Math.floor(now / 120) % 6;
            showToy(context, mintWheel(wheel), x - 13, y + 14, { size: 0.7, others: () => Array.from({ length: 6 }, (_, step) => mintWheel(step)) });
            drawPlume(context, "#fbf3f3", 497, 452, now, 0.56, { strong: 0.9 });
            for (const [aside, late] of [[-32, 0], [-6, 700]]) drawPlume(context, "#f3d9d3", x + aside, y - 60, now + late, 0.5, { takes: 4400, count: 6, strong: 0.9 });
            banner(context, now, sweetFlags);
        },
    };
};

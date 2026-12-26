import { clamp } from "../../Geometry.ts";
import { drawGlow } from "../../Theme.ts";
import { deer, swan } from "../Beasts.ts";
import { without } from "../Focus.ts";
import { crowd } from "../Folk.ts";
import { flatToy, showToy } from "../Front.ts";
import { paving } from "../Indoors.ts";
import { blend, colourOf, sampled, smooth } from "../Isle.ts";
import { covePalm } from "../IsleModels.ts";
import { bush, model, mushroom, oak, palm, pine, rock as stoneToy } from "../Models.ts";
import type { Flat, Mould } from "../Mould.ts";
import { lumps, moved, placed, sized, spun } from "../Mould.ts";
import { bollard } from "../Obstacles.ts";
import { bale, car, flowerBed, fountain, marketStall, seat, streetLamp, strung, townHouse } from "../Outdoors.ts";
import { Field } from "../Outlines.ts";
import { fieldstone, layWater, luck, reed, ribbon, timber } from "../Props.ts";
import { crew, leanTo, litStand, masonry, pitRow, racer, strollers, toolChest, tyreStack } from "../RaceLand.ts";
import { casino, castleRuin, friesHut, pagoda, tunnelMouth, yacht } from "../RaceSights.ts";
import type { Flag, Lane, Look, Paint } from "../RaceTrack.ts";
import { alongside, away, banner, circled, drawLook, flagAt, flat, half, headings, inAny, ledge, of, outside, splinedFlat, vecs, walk, wood } from "../RaceTrack.ts";
import type { Mood } from "../Stage.ts";
import { hatOf } from "../Tokens.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, inMood, keepToys } from "../Toys.ts";
import { cab } from "../Wheels.ts";
import { logPile, maple, millWheel, sawMill } from "../WoodLand.ts";
import { candy, canyon, summit } from "./LapDashWilds.ts";

const brook: Flat[] = splinedFlat([[600, -30], [596, 40], [590, 100], [578, 262], [566, 330], [552, 400], [520, 452]]);
const outlet: Flat[] = splinedFlat([[528, 508], [566, 540], [612, 590], [650, 660], [684, 742], [700, 815], [716, 985], [730, 1050], [760, 1120]]);
const pond = [440, 486, 112, 47] as const;
const wavy = (turn: number): number => 1 + 0.07 * Math.sin(turn * 3 + 1) + 0.05 * Math.sin(turn * 5);
const pondAt = (x: number, y: number): number => away(x, y, pond) / wavy(Math.atan2((y - pond[1]) / pond[3], (x - pond[0]) / pond[2]));
const rock = [1405, 480, 235, 150] as const;
const forestFlags: readonly Flag[] = [[338, 744, 106, "#c4423a"], [470, 744, 106, "#e0a83a"], [602, 744, 106, "#3f6b8c"], [1262, 716, 74, "#3f6b8c"], [1538, 716, 74, "#c4423a"]];
const leaves = ["#8a3a2b", "#a4472d", "#b85a30", "#c97434", "#d1903c", "#c6a24a", "#8f9447", "#6c8747"] as const;
const forest = (): Look => {
    const streams = new Field(-130, -150, 2180, 1380, 10, 70);
    for (const line of [brook, outlet]) line.slice(1).forEach((spot, at) => streams.near(line[at], spot, 60));
    const wetAt = (x: number, y: number) => Math.min(sampled(streams, x, y) - 11, (pondAt(x, y) - 1) * 60);
    const [moss, olive, leaf, gold, crag, pale, mud] = vecs("#64813f", "#8a9a4c", "#a8653a", "#bd9145", "#8f8778", "#bdb29c", "#6f5a3e");
    return {
        mood: { lamp: [-0.62, -0.34, 0.7], tint: [1.1, 1.01, 0.89], dome: [0.4, 0.44, 0.52], pool: [760, 440, 1300, 0.24] },
        road: ["#5e5d63", "#515056"],
        edge: { kind: "stone", colour: "#d6cbb2" },
        kerbs: ["#c4423a", "#ece3d0"],
        bed: "#c4a878",
        beds: [0, 2, 6, 7, 9],
        blades: 4,
        fine: [[1140, 300, 530, 330]],
        level: [[318, 730, 622, 816], [1250, 690, 1552, 816], [300, 340, 520, 420]],
        highAt: (x, y, far) => {
            const roll = flat + smooth(24, 130, far) * Math.max(0, 8 + 24 * (lumps(x / 150, y / 120, 1.5) + 0.3));
            const mount = away(x, y, rock) + 0.24 * lumps(x / 46, y / 40, 9) + 0.12 * lumps(x / 20, y / 18, 4);
            const land = Math.max(roll, flat + 92 * ledge(clamp((1.04 - mount) / 0.52, 0, 0.999), 3));
            return Math.min(land, flat - 9 + (land - flat + 9) * smooth(-6, 14, wetAt(x, y)));
        },
        coatAt: (x, y, far, high, steep) => {
            const litter = clamp(0.24 + 1.1 * lumps(x / 74, y / 60, 7) + 0.9 * lumps(x / 17, y / 15, 3) + smooth(16, 90, far) * 0.3 - 0.16, 0, 0.8);
            const grass = blend(moss, olive, clamp(0.5 + 1.8 * lumps(x / 95, y / 80, 2), 0, 1));
            if (steep > 0.7 && high > 6) return ["stone", blend(crag, pale, clamp(0.5 + 1.1 * Math.sin(high / 3.4 + 3 * lumps(x / 40, y / 40, 2)) + 1.2 * lumps(x / 12, high / 6, 2), 0, 1))];
            if (wetAt(x, y) < 5) return ["sand", mud];
            return ["grass", blend(grass, blend(leaf, gold, clamp(0.5 + 2 * lumps(x / 26, y / 22, 11), 0, 1)), litter)];
        },
        dress: (ground) => {
            const { toys, farAt, isFree } = ground;
            const { loose } = toys;
            for (const line of [brook, outlet]) {
                loose.wear({ kind: "water", colour: "#ffffff" });
                ribbon(toys, line, 7, (_side, along) => 15 + 2 * Math.sin(along * 0.9), (x, y, out) => { loose.dye(blend(colourOf("#3d7480"), colourOf("#6fa3a0"), Math.abs(out) ** 3 * 0.8 + 0.2 * (lumps(x / 9, y / 16, 2) + 0.4))); return flat - 4; });
            }
            layWater(toys, wavy, { x: pond[0], y: pond[1], wide: pond[2], high: pond[3] }, ["#2c5a68", "#35697a", "#4d8488", "#7fa594"], flat - 3.8, "sea");
            for (const [y, x] of [[95, 590], [268, 578], [811, 700], [989, 716]] as const) loose.within(moved(x, y, -5), () => masonry(loose, (along) => [along - 32, 0, 0], 64, () => 17, { tones: ["#c3b8a2", "#b3a88f", "#a4997f"], block: 12.8, course: 6, thick: 8, seed: x }));
            toys.put(sawMill(), 404, 384, { size: 0.62 });
            for (const [at, [x, y, turn]] of ([[300, 452, 0.3], [276, 470, -0.2]] as const).entries()) toys.put(logPile(at), x, y, { size: 0.5, turn });
            toys.put(castleRuin(), 1398, 470, { size: 1.32, z: toys.heightAt(1398, 490) - 3 });
            toys.put(townHouse(4), 312, 640, { size: 1.42, tint: "#efe6d2", other: "#5f6b7c" });
            toys.put(townHouse(3), 398, 634, { size: 1.24, tint: "#e6d3b0", other: "#6d5a5c" });
            toys.put(townHouse(4), 1172, 610, { size: 1.24, tint: "#e8d9bd", other: "#8a4a3c" });
            toys.put(townHouse(4), 1868, 560, { size: 1.3, tint: "#efe6d2", other: "#5f6b7c" });
            litStand(toys, 470, 796, 292, { step: { kind: "wood", colour: "#a87848" } });
            toys.upright(470, 772, 0, () => { leanTo(loose, "wood", ["#8d5f42", "#9c6c4a", "#7d5239", "#a97a52"], 300, 34, 88, 13, { rows: 3, broad: 21 }); for (const x of [-148, 0, 148]) loose.post(timber, x, -34, 0, 3, 98); });
            strung(toys, [322, 780, 66], [618, 780, 66], "pennants", { sag: 7, size: 0.62, tones: ["#c4423a", "#e0a83a", "#efe6d2"] });
            pitRow(toys, 1400, 750, { count: 5, wall: { kind: "painted", colour: "#efe3cc" }, floor: { kind: "stone", colour: "#a39c8f" }, colours: ["#c4423a", "#e0a030", "#3c8a5a", "#3f6f9c", "#8a5a9c"], roof: (mould, wide, deep, high) => leanTo(mould, "painted", ["#6c7686", "#7b8695", "#5f697a", "#73808c"], wide, deep - 6, high + 9, 16, { rows: 5, broad: 15 }) });
            for (const [variant, x, y, turn, tint, other] of [[0, 1294, 782, 0.2, "#c4423a", "#efe6d2"], [2, 1398, 780, 0.12, "#3c8a5a", "#efe6d2"], [1, 1504, 782, 0.3, "#3f6f9c", "#e2b03f"]] as const) toys.put(racer(variant), x, y, { size: 0.6, turn, tint, other, z: 0.6 });
            for (const [pose, x, y, turn, tone] of [[0, 1340, 792, 0.7, "#c4423a"], [1, 1262, 796, -1, "#c4423a"], [2, 1452, 788, 0.4, "#3c8a5a"], [3, 1550, 794, -0.4, "#3f6f9c"], [0, 1360, 764, -0.7, "#e0a030"]] as const) crew(toys, x, y, turn, pose, tone);
            toys.put(friesHut(), 806, 782, { size: 0.86, turn: 0.04, tint: "#c23b34" });
            crowd(toys, Array.from({ length: 34 }, (_, at): Flat => [872 + (at % 17) * 15.6 + 7 * luck(2, at), 774 + 17 * Math.floor(at / 17) + 8 * luck(3, at)]), { ...strollers, seed: 5 });
            for (const [at, [x, y]] of ([[884, 118], [902, 176], [880, 236], [906, 296], [884, 356], [900, 414], [888, 470]] as const).entries()) toys.put(pine(at % 5), x, y, { size: 0.62 + 0.16 * luck(5, at), turn: at * 2, tint: of(["#4f7a55", "#5d8a58", "#43705a"], at) });
            for (const place of ground.lane.bends.keys()) {
                if (place % 3 === 1) outside(ground, place, 38, (x, y, turn, at) => toys.put(bale(at % 4 ? 1 : 0), x, y, { size: 0.42 + 0.05 * luck(3, at), turn: turn + 0.2 * (luck(4, at) - 0.5), z: flat }), { breaks: 0.3 });
                else outside(ground, place, 24.6, (x, y, _turn, at) => toys.put(tyreStack(Math.floor(luck(place + 9, at) * 4.99)), x, y, { turn: at, z: flat, tint: of(["#ece3d0", "#c4423a", "#ece3d0"], at + Math.floor(at / 3)) }), { breaks: 0.46 });
            }
            for (let at = 0; at < 26; at++) {
                const turn = 0.62 + (at / 26) * 2.3;
                const out = (at % 2 ? 0.92 : 0.7) + 0.1 * luck(4, at);
                const [x, y] = [rock[0] + Math.cos(turn) * rock[2] * out, rock[1] + Math.sin(turn) * rock[3] * out];
                toys.put(stoneToy(at % 6), x, y, { size: 0.7 + 0.8 * luck(6, at), turn: at * 2, tint: of(["#b9ae99", "#a1967f", "#c9bfa9"], at) });
            }
            for (const [at, [x, y, size]] of ([[1486, 548, 1.5], [1524, 540, 1.2], [1508, 566, 1]] as const).entries()) toys.put(stoneToy(at + 1), x, y, { size, turn: at * 2, tint: "#b0a58f" });
            for (const [at, [x, y]] of ([[1504, 534], [1544, 552]] as const).entries()) toys.put(maple(at), x, y, { size: 0.74, turn: at, tint: "#8a3a2b", other: "#a4472d" });
            for (const [at, [x, y, size]] of ([[1330, 588, 0.8], [1500, 590, 0.7]] as const).entries()) toys.put(deer(0, false), x, y, { size, turn: at ? 2.8 : 0.3 });
            for (let at = 0; at < 46; at++) {
                const turn = at * 0.51 + 0.3 * luck(9, at);
                const [x, y] = at < 24 ? [pond[0] + Math.cos(turn) * wavy(turn) * pond[2] * 1.05, pond[1] + Math.sin(turn) * wavy(turn) * pond[3] * 1.1] : [of(outlet, at * 7)[0] + (at % 2 ? 17 : -17), of(outlet, at * 7)[1]];
                if (farAt(x, y) < 6 || (y < 456 && x < 430)) continue;
                toys.put(at % 4 ? fieldstone(at) : reed(at), x, y, { size: at % 4 ? 0.5 + 0.36 * luck(2, at) : 0.62, turn: at, z: flat - 3, tint: of(["#b7ad9a", "#9f9a8c", "#c7baa0"], at) });
            }
            for (const flag of forestFlags) flagAt(toys, flag);
            const built = [[292, 296, 530, 540], [286, 560, 446, 700], [300, 640, 640, 830], [1236, 640, 1574, 830], [1180, 330, 1620, 612], [1136, 500, 1212, 640], [740, 690, 1160, 830], [1824, 470, 1910, 590], [540, 262, 610, 460]] as const;
            wood(ground, 11, [37, 24, 66], (x, y) => !inAny(x, y, built) && wetAt(x, y) > 16 && lumps(x / 130, y / 110, 4) > -0.24, (x, y, at, share) => {
                const size = 0.62 + 0.34 * share;
                const tone = clamp(3.4 + 15 * lumps(x / 150, y / 130, 21) + 2.6 * (share - 0.5), 0, 7);
                if (tone > 6 || at % 7 === 4) toys.put(pine(at % 5), x, y, { size: 0.7 + 0.3 * share, turn: at, tint: of(["#3f6a4a", "#4c7a50", "#38604d"], at) });
                else if (at % 5 === 2) toys.put(oak(at % 4), x, y, { size, turn: at, tint: of(leaves, tone) });
                else toys.put(maple(at % 4), x, y, { size: size * 0.96, turn: at, tint: of(leaves, tone), other: of(leaves, Math.min(7, tone + 1)) });
            });
            wood(ground, 5, [46, 10, 12], (x, y) => !inAny(x, y, built) && wetAt(x, y) > 8, (x, y, at, share) => { if (at % 3) toys.put(bush(at % 4), x, y, { size: 0.36 + 0.3 * share, turn: at, tint: of(["#8f9a48", "#a8653a", "#6f8a42", "#bd9145"], at) }); else if (at % 12 === 0 && isFree(x, y, 6, 6)) toys.put(mushroom(at % 2), x, y, { size: 0.34 + 0.2 * share, tint: "#c4423a" }); });
        },
        life: (context, now) => {
            const wheel = (step: number): Wanted => flatToy(`lapDash wheel${step}`, [92, 92], (mould) => mould.within(sized(0.52), () => millWheel(mould, (step / 10) * (Math.PI / 4))));
            showToy(context, wheel(Math.floor(now / 70) % 10), 346, 428, { others: () => Array.from({ length: 10 }, (_, step) => wheel(step)) });
            const [x, y, , step] = circled(now, 9000, 62, 15);
            const swimmer = (heads: number): Wanted => ({ key: `lapDash swan${heads}`, box: [60, 60, 14], build: (toys) => toys.put(swan(), 0, 0, { size: 0.86, turn: (heads * Math.PI) / 8 }) });
            showToy(context, swimmer(step), 452 + x, 494 + y, { others: () => headings.map(swimmer) });
            banner(context, now, forestFlags);
            for (let bank = 0; bank < 5; bank++) {
                const share = (now / 46000 + bank * 0.2) % 1;
                context.globalAlpha = 0.4 * Math.sin(share * Math.PI);
                context.save();
                context.translate(1190 + share * 400, 470 + 54 * Math.sin(bank * 2.1) - 10 * share);
                context.scale(1, 0.26);
                for (const [x, reach] of [[-40, 150], [46, 120], [0, 70]]) drawGlow(context, x, x / 3, reach, "#f4f1e6");
                context.restore();
            }
            context.globalAlpha = 1;
        },
    };
};

const harbourFlags: readonly Flag[] = [[246, 744, 112, "#c4423a"], [392, 744, 112, "#efe6d2"], [538, 744, 112, "#c4423a"], [1452, 640, 100, "#efe6d2"], [1678, 640, 100, "#c4423a"]];
const moored = [[190, 232, 1.42, 0, 0, "#f3efe4"], [262, 366, 0.82, 1, 0.06, "#28456a"], [60, 366, 0.8, 2, -0.1, "#f3efe4"], [1044, 706, 0.6, 1, 0.12, "#f3efe4"], [1176, 742, 0.62, 2, Math.PI - 0.1, "#7a2f36"], [1046, 800, 0.62, 2, 0.06, "#28456a"], [1172, 846, 0.64, 1, Math.PI + 0.05, "#3c7a74"], [1050, 904, 0.66, 1, -0.05, "#f3efe4"], [1170, 958, 0.62, 1, Math.PI + 0.1, "#f3efe4"]] as const;
const glitter = [[moored.flatMap(([x, y, size, kind], boat) => Array.from({ length: kind ? 7 : 16 }, (_, at): readonly number[] => [x + size * [62, 48, 46][kind] * (1.5 * luck(boat, at) - 0.94), y + size * ([24, 19, 15][kind] + 5 + 26 * luck(at, boat + 3) ** 1.4), 3 + 5 * luck(at, boat + 7)])), "#ffc884"], [Array.from({ length: 120 }, (_, at): readonly number[] => { const y = 84 + 330 * luck(at, 1) ** 1.3; return [118 + (luck(at, 2) - 0.5) * (70 + 0.4 * (y - 84)), y, 3 + 11 * luck(at, 3)]; }).filter(([x, y]) => moored.every(([atX, atY, size]) => Math.abs(x - atX) > 100 * size || y > atY + 34 * size || y < atY - 60 * size)), "#b9d6f6"]] as const;
const night: Partial<Mood> = { tint: [0.42, 0.54, 0.92], dome: [0.32, 0.38, 0.54], front: 2, contrast: 1.12, richness: 1.16, pool: [960, 520, 1500, 0.14] };
const harbour = (): Look => {
    const [flag, dust, lawn, basin, shore, mole, cliff, moss, moonlit] = vecs("#a59b8c", "#8f8779", "#55794a", "#143f5c", "#1f6478", "#0f3048", "#9a8e7a", "#5d7f4e", "#3f6896");
    const isSea = (x: number, y: number) => x < 1340 && !(y < 96 && x > 470);
    const gardens = [[1384, 276, 1704, 470], [560, 700, 800, 812], [214, 590, 566, 690], [1290, 276, 1384, 380]] as const;
    return {
        mood: night,
        road: ["#6d6b72", "#5e5d64"],
        edge: { kind: "stone", colour: "#d9d2c4" },
        kerbs: ["#c4423a", "#ece3d0"],
        blades: 3.4,
        level: [[1430, 560, 1704, 816]],
        highAt: (x, y, far, inside) => {
            if (!inside && isSea(x, y)) return far < 27 ? flat : flat - 30;
            const hill = away(x, y, [1545, 404, 168, 92]) + 0.2 * lumps(x / 40, y / 34, 9);
            return inside ? Math.max(flat, flat + 46 * ledge(clamp((1.02 - hill) / 0.56, 0, 0.999), 2) * smooth(12, 52, far)) : flat;
        },
        coatAt: (x, y, far, high, steep, inside) => {
            if (steep > 0.7 && inside && high > 4) return ["stone", blend(cliff, flag, clamp(0.5 + 1.2 * lumps(x / 13, high / 7, 2), 0, 1))];
            const isGreen = far > 26 && (inside ? inAny(x, y, gardens) : !isSea(x, y));
            if (isGreen) return ["grass", blend(lawn, moss, clamp(0.5 + 1.8 * lumps(x / 40, y / 34, 5), 0, 1))];
            return ["stone", blend(dust, flag, clamp(0.5 + 1.4 * lumps(x / 60, y / 50, 3), 0, 1))];
        },
        dress: (ground) => {
            const { toys, lane, farAt, isInside } = ground;
            const { loose } = toys;
            loose.wear({ kind: "sea", colour: "#ffffff" });
            loose.weave(54, 46, (column, row) => {
                const [x, y] = [-60 + column * 27, -60 + row * 27];
                const far = farAt(x, y);
                loose.dye(blend(blend(blend(shore, basin, smooth(16, 110, far)), mole, clamp(0.4 + 1.6 * lumps(x / 90, y / 40, 6), 0, 1) * 0.6), moonlit, 0.62 * Math.exp(-(((x - 118) / 58) ** 2)) * smooth(470, 90, y)));
                loose.corner(x, y, flat - 13, 0, 0, 1);
            });
            for (let wave = 0; wave < 1000; wave++) {
                const [x, y, wide] = [(wave % 25) * 52 + 44 * luck(wave, 1), 64 + Math.floor(wave / 25) * 26 + 20 * luck(wave, 2), 8 + 13 * luck(wave, 3)];
                if (luck(wave, 4) > 0.4 && farAt(x, y) > 34 && isSea(x, y) && !isInside(x, y)) loose.tube({ kind: "sea", colour: wave % 3 ? "#1d4c70" : "#326a90" }, Array.from({ length: 9 }, (_, step): [number, number, number] => [x + (step / 4 - 1) * wide, y + (1 + 1.4 * luck(wave, 5)) * Math.sin(step * 1.2 + wave), flat - 13.4 + 0.8 * Math.sin((step / 8) * Math.PI)]), 1, 5);
            }
            const quay = Array.from({ length: lane.steps }, (_, at) => lane.at((at / lane.steps) * lane.lap, half + 27)).filter(({ x, y }) => isSea(x - 6, y) && isSea(x + 6, y));
            const runs: Flat[][] = [];
            for (const { x, y } of quay) { const last = runs.at(-1)?.at(-1); if (last && Math.hypot(x - last[0], y - last[1]) < 40) runs.at(-1)!.push([x, y]); else runs.push([[x, y]]); }
            for (const run of runs) {
                toys.lane({ kind: "stone", colour: "#cbbfa8" }, run, [[-5, -3], [-4.6, 1.4], [-3, 2.4], [3, 2.4], [5, 1.2], [5, -22]].map(([out, up]): Flat => [out, up]));
                walk(run, 74, (x, y, turn) => { toys.put(bollard(), x, y, { size: 0.42, turn, z: 0.6 }); });
            }
            for (const [x, y, way, first] of [[1000, 755, 1, -1], [1000, 856, 1, -3], [1226, 796, -1, -1], [1226, 906, -1, -5]]) {
                for (let plank = first; plank < 9; plank++) loose.box({ kind: "wood", colour: of(["#8a6a4a", "#7c5e42", "#97764f"], plank * 2 + y) }, x + way * (4 + plank * 7), y, flat - 9, 6.4, 11, 3, 0.8);
                for (const [out, side] of [[34, -1], [34, 1], [62, -1], [62, 1]]) loose.post(timber, x + way * out, y + side * 6, flat - 16, 1.7, 13);
                loose.ball({ kind: "glow", colour: "#ffd890", glow: 0.8 }, x + way * 62, y + 6, flat + 0.4, 2.6);
            }
            walk(alongside(lane, 90, lane.lap - 60, -(half + 24), 10), 352, (x, y, _turn, at) => {
                if (y > 806 && x < 560) return;
                toys.put(streetLamp(1), x, y, { size: 0.62, tint: "#33544c" });
                if (at < 16) toys.light([x, y + 20, 74], 300, "#ffc47a", 2.5);
            });
            for (const [at, [x, y, kind, size]] of ([[606, 398, 0, 1.34], [662, 388, 5, 1.22], [722, 402, 2, 1.36], [786, 390, 1, 1.26], [848, 404, 3, 1.34], [606, 566, 4, 1.36], [676, 574, 1, 1.24], [738, 566, 0, 1.24]] as const).entries()) toys.put(townHouse(kind, true), x, y, { size, tint: of(["#e3b06a", "#d98f78", "#ecd9ac", "#a9bccb", "#dba05e", "#e6c89a", "#cf8a70"], at), other: of(["#a34a3c", "#7c4a44", "#5b6d84"], at) });
            for (const [x, tone] of [[926, "#c4423a"], [986, "#3f6f9c"], [1046, "#e0a030"], [1166, "#3c8a5a"], [1226, "#8a5a9c"]] as const) { toys.put(pagoda(), x, 330, { size: 1.08, tint: "#f0ebe0", other: tone }); toys.put(toolChest(), x + 14, 336, { size: 0.8, tint: tone }); }
            for (const [variant, x, y, turn, tint, other] of [[1, 954, 362, 0.16, "#c4423a", "#efe6d2"], [0, 1062, 364, 0.05, "#e0a030", "#2f4766"], [2, 1190, 360, -0.1, "#3c8a5a", "#efe6d2"]] as const) toys.put(racer(variant), x, y, { size: 0.58, turn, tint, other });
            for (const [pose, x, y, turn, tone] of [[0, 1004, 366, 0.5, "#c4423a"], [1, 1116, 372, 1, "#e0a030"], [2, 1108, 340, 0.2, "#3f6f9c"], [3, 1246, 358, -0.4, "#3c8a5a"], [0, 906, 368, -0.6, "#c4423a"], [1, 1150, 380, -1, "#3c8a5a"]] as const) crew(toys, x, y, turn, pose, tone);
            toys.light([1080, 372, 60], 260, "#ffdca0", 2.1);
            toys.put(tunnelMouth(), 1510, 474, { size: 1.12, z: flat });
            toys.light([1510, 500, 26], 130, "#ff9c3c", 2.2);
            toys.lane({ kind: "stone", colour: "#6b6a74" }, splinedFlat([[1510, 470], [1510, 506], [1494, 532], [1466, 548], [1420, 556]]), [[-27, -3], [-26, 0.4], [26, 0.4], [27, -3]], flat + 1.2);
            toys.put(cab(1), 1492, 524, { size: 0.5, turn: 1.9, tint: "#24314a", z: 0 });
            toys.put(casino(), 1566, 640, { size: 1.06, z: 0.4 });
            toys.light([1566, 776, 96], 230, "#ffd08a", 1.05);
            paving(toys, "flags", [1442, 672, 1692, 806], { size: 21, tones: ["#c9bda6", "#bdb098", "#d2c7b1"], grout: "#8f8570", z: 0.4 });
            toys.put(fountain(), 1566, 752, { size: 0.74, tint: "#e0d6c0" });
            for (const [at, [x, y, turn]] of ([[1480, 776, 0.16], [1658, 782, Math.PI - 0.2]] as const).entries()) toys.put(at ? car(4, true) : cab(0), x, y, { size: 0.52, turn, tint: at ? "#7a2f36" : "#1f2836", other: "#efe6d2" });
            for (const [at, [x, y]] of ([[1500, 712], [1634, 714], [1462, 730], [1674, 732]] as const).entries()) toys.put(at < 2 ? palm(at) : flowerBed(at), x, y, { size: at < 2 ? 1 : 0.56, turn: at, z: at < 2 ? 0 : 2.6, tint: at < 2 ? "#4f9a58" : "#e2607a" });
            litStand(toys, 392, 797, 296, { step: { kind: "painted", colour: "#d8d2c4" }, seed: 3 });
            toys.upright(392, 772, 0, () => { leanTo(loose, "cloth", ["#efe8d8", "#3f6f9c"], 304, 32, 90, 15, { rows: 1, broad: 24.3, even: true }); for (const x of [-150, -50, 50, 150]) loose.tube({ kind: "metal", colour: "#d5dade" }, [[x, -40, 0], [x, -34, 96], [x, 6, 92]], 2, 7); });
            strung(toys, [244, 780, 67], [540, 780, 67], "bulbs", { sag: 5, size: 0.7 });
            for (const x of [316, 470]) toys.light([x, 822, 78], 210, "#ffe0ac", 1.25);
            for (let at = 0; at < 5; at++) { toys.put(marketStall(at), 606 + (at % 3) * 78, 646 + Math.floor(at / 3) * 62, { size: 0.62, tint: of(["#c4423a", "#3f8a7c", "#e0a030"], at), other: "#efe6d2" }); }
            toys.light([690, 676, 62], 210, "#ffc878", 1.6);
            crowd(toys, Array.from({ length: 22 }, (_, at): Flat => [596 + 190 * luck(2, at), 664 + 60 * luck(3, at)]), { ...strollers, seed: 8, turn: 1 });
            for (const [at, [x, y]] of ([[696, 456], [604, 452], [808, 452]] as const).entries()) { toys.put(flowerBed(at), x, y, { size: 0.5, tint: of(["#e2607a", "#f0c14a"], at) }); toys.put(seat(1), x + 4, y + 26, { size: 0.62, tint: "#8d5f42" }); }
            crowd(toys, Array.from({ length: 16 }, (_, at): Flat => [600 + 190 * luck(8, at), 424 + 70 * luck(9, at)]), { ...strollers, seed: 6, turn: 0.6 });
            crowd(toys, Array.from({ length: 12 }, (_, at): Flat => [1566 + Math.cos(at * 0.55 + 0.2) * (70 + 34 * luck(5, at)), 756 + Math.sin(at * 0.55 + 0.2) * 42]).filter(([x, y]) => y < 758 || Math.abs(x - 1566) < 52), { ...strollers, seed: 4, turn: -1 });
            for (const place of lane.bends.keys()) outside(ground, place, 24.6, (x, y, turn, at) => { if (Math.floor(at / 5) % 2) toys.put(blockToy(), x, y, { turn, z: 0, tint: at % 2 ? "#c4423a" : "#ece3d0" }); else toys.put(tyreStack(Math.floor(luck(place + 9, at) * 4.99)), x, y, { turn: at, z: 0, tint: of(["#ece3d0", "#c4423a"], at) }); }, { breaks: 0.2, out: 15 });
            for (const [at, [x, y, size]] of ([[640, 474, 1.05], [752, 470, 1.15], [884, 398, 0.95], [576, 770, 1.2], [640, 786, 1.05], [706, 768, 1.25], [780, 782, 1.1], [232, 650, 1.15], [300, 636, 1.3], [372, 648, 1.1], [446, 636, 1.25], [520, 646, 1.15], [1310, 344, 1.15], [1356, 372, 1], [1424, 470, 1.1], [1604, 476, 1.2], [1668, 470, 1.05]] as const).entries()) toys.put(at % 3 ? palm(at % 5) : covePalm(at % 3), x, y, { size: size * (at % 3 ? 1 : 0.9), turn: at * 1.3, tint: of(["#4f9a58", "#5fa85f", "#3f8a58"], at) });
            wood(ground, 9, [34, 17, 48], (x, y) => (isInside(x, y) ? inAny(x, y, gardens) && !(y > 690) && !(x > 1440 && x < 1580 && y > 440) : !isSea(x, y)), (x, y, at, share) => toys.put(at % 3 ? oak(at % 4) : pine(at % 5), x, y, { size: 0.46 + 0.24 * share, turn: at, tint: of(["#4d7f4a", "#5c8f4e", "#3f7150"], at) }));
            for (const [at, [x, y]] of ([[1452, 372], [1534, 366], [1622, 372]] as const).entries()) toys.put(townHouse(of([3, 5, 4], at), true), x, y + 26, { size: 1.02, tint: of(["#ecd9ac", "#d98f78", "#e3b06a"], at), other: "#a34a3c", z: toys.heightAt(x, y + 26) });
            for (let at = 0; at < 26; at++) toys.put(stoneToy(at % 6), (at < 12 ? 468 : 1342) + 22 * (luck(7, at) - 0.6), at < 12 ? at * 9 - 24 : 990 + (at - 12) * 10, { size: 0.8 + 0.8 * luck(8, at), turn: at * 2, z: flat - 13, tint: of(["#8d877c", "#a49b8b", "#7c7a76"], at) });
            for (const flag of harbourFlags) flagAt(toys, flag);
        },
        life: (context, now) => {
            context.globalAlpha = 0.6;
            for (const [glints, colour] of glitter) {
                context.fillStyle = colour;
                context.beginPath();
                for (const [at, [x, y, long]] of glints.entries()) {
                    const wide = long * (0.4 + 0.6 * Math.sin(now / 420 + at * 2.4));
                    if (wide < 0.8) continue;
                    context.moveTo(x + wide, y);
                    context.ellipse(x, y, wide, 0.9, 0, 0, Math.PI * 2);
                }
                context.fill();
            }
            context.globalAlpha = 1;
            for (const [at, [x, y, size, kind, turn, tint]] of moored.entries()) {
                const [bob, name] = [Math.sin(now / 1300 + at * 1.9), `lapDash yacht ${at}`];
                context.save();
                context.translate(x, y + bob * 1.4);
                context.rotate(0.012 * Math.sin(now / 1700 + at));
                inMood(night, () => drawToy(context, name, 0, 0, [220 * size, 250 * size, 60 * size], (toys) => toys.put(yacht(kind), 0, 0, { size, turn, tint })));
                context.restore();
            }
            for (let flash = 0; flash < 5; flash++) {
                const [beat, share] = [Math.floor(now / 420 + flash * 0.37), (now / 420 + flash * 0.37) % 1];
                if (luck(beat, flash) < 0.45 || share > 0.4) continue;
                context.globalAlpha = 1 - share * 2.5;
                drawGlow(context, 252 + 284 * luck(beat, flash + 7), 722 + 62 * luck(beat, flash + 13), 13, "#ffffff");
            }
            context.globalAlpha = 1;
            inMood(night, () => banner(context, now, harbourFlags));
        },
    };
};

const blockToy = (): Mould => model("lapDash block", (mould) => mould.box({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 0, 23.4, 10, 11, 2.6));
const boxToy = flatToy("lapDash box", [56, 56], (mould) => {
    mould.box({ kind: "enamel", colour: "#c9841f" }, 0, 0, -7, 34, 34, 11, 4.6);
    mould.box({ kind: "enamel", colour: "#f0ad35" }, 0, 0, 1, 28, 28, 4.6, 3);
});
export const drawItemBox = (context: Paint): boolean => showToy(context, boxToy, 0, 0);

const crownToy: Wanted = { key: "lapDash crown", box: [48, 44], floats: true, build: (toys) => toys.copy(hatOf(3), placed(moved(0, 8), spun(Math.PI / 2 - 0.34, 0), sized(0.8))) };
export const drawCrown = (context: Paint): boolean => showToy(context, crownToy, 0, 0);

export const slickDiscs = [[0, 0, 22], [13, 7, 13], [-14, 5, 12], [4, -13, 12]] as const;
const slicks = Array.from({ length: 4 }, (_, kind): Wanted => flatToy(`lapDash slick ${kind}`, [84, 84], (mould) => {
    const [sides, rings, lean, whole] = [120, 22, kind * 1.3, Math.PI * 2];
    const [oil, ...film] = vecs("#131219", "#7a4fd0", "#2f7f9c", "#3f9a6a", "#c08a34", "#b8407e", "#7a4fd0");
    const exits = Array.from({ length: sides }, (_, side) => {
        const [wayX, wayY] = [Math.cos((side / sides) * whole - lean), Math.sin((side / sides) * whole - lean)];
        return slickDiscs.reduce((most, [x, y, reach]) => Math.max(most, x * wayX + y * wayY + Math.sqrt(Math.max(0, reach ** 2 - (x * wayY - y * wayX) ** 2))), 0);
    });
    const edges = exits.map((_, side) => Array.from({ length: 9 }, (_, step) => exits[(side + step - 4 + sides) % sides]).reduce((sum, each) => sum + each / 9, 0));
    mould.wear({ kind: "enamel", colour: "#ffffff" });
    mould.weave(sides, rings, (side, ring) => {
        const [turn, out] = [(side / sides) * whole, ring / (rings - 1)];
        const [across, down, rim] = [Math.cos(turn), Math.sin(turn), clamp((out - 0.72) / 0.28, 0, 1)];
        const [x, y] = [across * out * edges[side], down * out * edges[side]];
        const wave = clamp(0.24 + 0.42 * out + 1.1 * lumps(x / 17 + kind * 5, y / 17, 2), 0, 0.999) * (film.length - 1);
        const hue = blend(film[Math.floor(wave)], film[Math.floor(wave) + 1], smooth(0, 1, wave % 1));
        mould.dye(blend(oil, hue, 0.9 * smooth(1, 0.86, out) * smooth(-0.34, 0.1, lumps(x / 10, y / 10, kind + 3))));
        mould.corner(x, y, 3.4 * Math.sqrt(1 - rim * rim), across * rim, down * rim, Math.sqrt(1.02 - rim * rim));
    }, true);
    for (const [turn, out, reach] of [[0.9, 29, 3.6], [1.35, 31, 2.1], [3.6, 29, 3], [5.2, 30, 2.3]]) mould.ball({ kind: "enamel", colour: "#2b2433" }, Math.cos(turn + lean) * out, Math.sin(turn + lean) * out, 0, reach, reach, 1.8);
}));
export const keepSlicks = (context: Paint): boolean => keepToys(context, [...slicks, crownToy], 1, true);
export const drawSlick = (context: Paint, x: number, y: number, kind: number, size: number): boolean => showToy(context, slicks[kind], x, y, { size, others: () => slicks });

const looks: { [id: string]: () => Look } = { forest, harbour, canyon, summit, candy };
const made = new Map<string, Look>();
export const drawTrack = (context: Paint, lane: () => Lane, id: string, now: number): boolean => {
    if (id === "summit") without("rain");
    if (id === "candy") without("evening");
    if (!made.has(id) && id in looks) made.set(id, looks[id]());
    const look = made.get(id);
    return Boolean(look && drawLook(context, "lapDash", id, look, lane, now));
};

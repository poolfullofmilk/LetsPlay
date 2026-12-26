import { clay, gloss, mixed, sides } from "../Clay.ts";
import type { Air } from "../CloudPeaks.ts";
import { carvedRock, gliding, incenseBurner, lockStall, padlock, peakCloud, peakGate, rockPillar, seenAt, windingStair, wishRibbon } from "../CloudPeaks.ts";
import type { Diorama } from "../Diorama.ts";
import { focus } from "../Focus.ts";
import { guest } from "../Folk.ts";
import { flatToy, showToy } from "../Front.ts";
import { blend, colourOf } from "../Isle.ts";
import { bush } from "../Models.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { lumps, moved, placed, sized, spun } from "../Mould.ts";
import { cloudPine, flight, of, stoneLantern } from "../Outdoors.ts";
import { fieldstone, formed, luck } from "../Props.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToyLayer, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const sunrise: Partial<Mood> = { lamp: [-0.58, -0.36, 0.73], spread: 0.16, tint: [1.2, 0.98, 0.8], dome: [0.42, 0.42, 0.54], pool: [900, 480, 1500, 0.12] };
const [left, right, top, bottom, pitch, beam] = [263, 1657, 250, 850, 180, 46];
const near: Air = { haze: "#e2aaa6", from: -110, to: -430 };
const middle: Air = { haze: "#c39ab6", from: -190, to: -470 };
const far: Air = { haze: "#979ac8", from: -210, to: -620 };
const abyss: { low: Vec; high: Vec } = { low: [120, -640, -690], high: [1800, 1160, 60] };
const pineTones = ["#6f9150", "#7f9d58", "#628449"];

const layCloud = (toys: Diorama, seed: number, spot: Vec, reach: number, isRosy: boolean): void => toys.copy(peakCloud(seed, isRosy), placed(moved(...spot), sized(reach / 90), spun((seed % 2) * Math.PI + 0.7 * (luck(seed, 1) - 0.5))));
const layAbyss = (toys: Diorama): void => {
    toys.floor = -690;
    const { loose } = toys;
    const [gold, rose, violet, blue] = ["#e6b695", "#c796a6", "#8a84b2", "#6277ab"].map(colourOf);
    formed(loose, "cotton", 130, 92, (across, down) => { const [x, row] = [180 + across * 1560, -80 + down * 1260]; return seenAt(x, row, -670 + 120 * Math.abs(lumps(x / 210, row / 130, 3)) + 44 * Math.abs(lumps(x / 78, row / 52, 7))); }, (across, down) => {
        const sun = 0.5 + 0.55 * lumps(across * 4, down * 3, 5) - 0.5 * (across - 0.4) - 0.3 * (down - 0.4);
        return sun > 0.6 ? blend(rose, gold, Math.min(1, (sun - 0.6) * 2.4)) : blend(blend(blue, violet, Math.max(0, Math.min(1, sun * 2))), rose, Math.max(0, (sun - 0.42) * 5.5));
    }, false, 0.06);
    for (const [seed, [x, row, high, reach]] of ([[470, 640, 120, 20], [512, 668, 84, 15], [820, 700, 150, 22], [862, 744, 96, 15], [788, 760, 70, 13], [1010, 420, 128, 19], [1052, 452, 90, 14], [1390, 640, 150, 23], [1440, 690, 104, 17], [1350, 716, 76, 13], [1130, 180, 110, 18], [700, 990, 130, 20], [660, 1030, 84, 14], [1560, 960, 128, 20]] as const).entries()) rockPillar(loose, seenAt(x, row, -650 + high), reach, -660, seed + 20, far);
    for (const [seed, [x, row, reach, z]] of ([[372, 560, 92, -520], [1010, 640, 118, -540], [620, 860, 104, -510], [1500, 780, 96, -530], [1290, 330, 100, -520], [820, 250, 84, -520], [1180, 1040, 110, -520], [884, 142, 90, -500], [1340, 128, 74, -510], [402, 170, 70, -500]] as const).entries()) layCloud(toys, seed, seenAt(x, row, z), reach, true);
    for (const [seed, [x, row, z, reach]] of ([[356, 372, -230, 44], [900, 520, -250, 50], [1408, 452, -240, 46], [966, 930, -220, 48], [1120, 318, -280, 34]] as const).entries()) {
        const spot = seenAt(x, row, z);
        rockPillar(loose, spot, reach, -520, seed + 40, middle);
        for (let tree = 0; tree < 3; tree++) toys.put(tree ? bush(seed + tree) : cloudPine(seed), spot[0] + (tree - 1) * reach * 0.5, spot[1] + (luck(seed, tree) - 0.5) * reach * 0.6, { z: z + 2, size: tree ? 0.7 : 0.72, turn: seed + tree, tint: mixed(of(pineTones, seed + tree), middle.haze, 0.34) });
    }
    const stairway = seenAt(646, 176, -64);
    const edge = rockPillar(loose, stairway, 92, -470, 3, near, 0.62);
    windingStair(loose, stairway, edge, 1.9, 2.6, 330, near);
    for (const [seed, [x, row, z, reach]] of ([[1236, 716, -58, 98], [424, 936, -70, 66], [1532, 150, -80, 58]] as const).entries()) rockPillar(loose, seenAt(x, row, z), reach, -470, seed + 7, near);
    for (const [x, row, z, variant, size, turn] of [[610, 168, -64, 0, 1.3, 0.3], [696, 178, -64, 2, 0.9, 0.3], [650, 142, -64, 1, 0.8, 1], [1200, 700, -58, 1, 1.4, 0.6], [1276, 726, -58, 3, 1.05, 3], [1240, 676, -58, 2, 0.8, 5], [410, 926, -70, 2, 1.15, 0.9], [446, 948, -70, 0, 0.8, 4], [1520, 142, -80, 3, 1.1, 1.4], [1552, 160, -80, 1, 0.76, 0], [318, 316, -150, 2, 0.8, 0.5], [306, 700, -120, 0, 0.9, 2.8], [1604, 420, -140, 1, 0.9, 0.4], [1622, 830, -110, 3, 0.8, 2.6]] as const) toys.put(cloudPine(variant), ...(seenAt(x, row, z).slice(0, 2) as [number, number]), { z, size, turn, tint: of(pineTones, x) });
    for (const [at, [x, row, z]] of ([[640, 206, -64], [596, 190, -64], [1222, 750, -58], [1288, 700, -58], [1180, 726, -58], [430, 966, -70], [1506, 164, -80]] as const).entries()) toys.put(bush(at), ...(seenAt(x, row, z).slice(0, 2) as [number, number]), { z, size: 0.8 + 0.3 * luck(at, 1), turn: at, tint: of(["#8a9f52", "#7a9450", "#a3a45e"], at) });
    for (const [seed, [x, row, reach, z]] of ([[560, 486, 74, -420], [760, 540, 58, -430], [1120, 1010, 80, -410], [1370, 960, 62, -420], [1470, 470, 60, -430], [330, 800, 64, -430]] as const).entries()) layCloud(toys, seed, seenAt(x, row, z), reach, false);
    const [turf, bare, dark, haze] = ["#87935a", "#c08c6a", "#7a5852", near.haze].map(colourOf);
    for (const side of sides) formed(loose, "stone", 120, 20, (across, down) => {
        const row = -60 + (side > 0 ? 1 - across : across) * 1500;
        const out = 6 - 42 * Math.max(0, 1 - down * 7) + 118 * down ** 1.5 + 44 * down * lumps(row / 84, down * 2.4, side * 5) + 9 * Math.sin(down * 26 + 2 * lumps(row / 130, 1, side)) * down;
        return [(side < 0 ? left : right) - side * out, row - 340 * down * 0.2, -8 - down * 460];
    }, (across, down) => {
        const row = across * 1500;
        const rock = blend(bare, dark, Math.max(0, Math.min(1, (side > 0 ? 0.62 : 0.4) + 1.9 * lumps(row / 24, down * 1.8, side * 3))));
        return blend(blend(rock, turf, Math.max(0, 1 - down * 7) * 0.9), haze, 0.95 * Math.max(0, (down - 0.1) / 0.9) ** 0.9);
    }, false);
};

const steel: Skin = { kind: "painted", colour: "#5d7084" };
const layRail = (toys: Diorama, y: number, z: number, high: number, count: number, seed: number): void => {
    const { loose } = toys;
    for (let wire = 0; wire < 3; wire++) loose.tube(clay(wire ? "#8d8577" : "#a8382e"), [[left - 8, y, z + high * (1 - wire * 0.32)], [right + 8, y, z + high * (1 - wire * 0.32)]], wire ? 1.1 : 2.6, 7);
    for (let lock = 0; lock < count; lock++) {
        const x = left + 6 + ((lock + 0.7 * luck(seed, lock)) / count) * (right - left - 12);
        if (Math.abs(((x - left + beam / 2) % pitch) - 0) < 13) continue;
        const wire = 1 + Math.floor(luck(seed + 1, lock) * 1.9);
        const stand = { z: z + high * (1 - wire * 0.32), size: 1 + 0.5 * luck(seed + 2, lock), turn: (luck(seed + 3, lock) - 0.5) * 0.7 };
        if (lock % 9 === 4) toys.put(wishRibbon(lock), x, y + 2, { ...stand, size: 1.1 });
        else toys.put(padlock(Math.floor(luck(seed + 5, lock) * 4)), x, y + 2, { ...stand, tint: of(["#cf9f45", "#b9b3a8", "#b7714c", "#dcbc78", "#8a9a98", "#a5813c", "#c98f7a"], Math.floor(luck(seed + 4, lock) * 70)) });
    }
};
const laySteel = (toys: Diorama, rows: number): void => {
    const { loose } = toys;
    const [height, long] = [bottom - top, right - left];
    for (let row = 1; row < rows; row++) loose.box({ kind: "painted", colour: "#6d8092", along: 1 }, left + long / 2, top + (row * height) / rows, -0.6, long, 6, 0.8, 0.3);
    for (let step = 1; step < 8; step++) {
        const x = left + step * pitch - beam / 2;
        loose.box({ ...steel, along: 2 }, x, top + height / 2, -22, beam, height, 22, 2);
        loose.box({ kind: "painted", colour: "#4c5d70", along: 2 }, x, top + height / 2, -1.4, beam - 24, height - 8, 2, 0.8);
        for (let y = top + 22; y < bottom - 8; y += 37) { loose.box(clay("#5a6c80"), x, y - 9, 0.2, beam - 30, 3.4, 1, 0.5); for (const side of sides) loose.ball(gloss("#93a3b2"), x + side * (beam / 2 - 6), y, 0, 2.8, 2.8, 1.8); }
    }
    loose.box({ ...steel, along: 1 }, left + long / 2, top - 6, -0.6, long + 24, 12, 1.6, 0.8);
    loose.box({ ...steel, along: 1 }, left + long / 2, bottom + 6, -44, long + 24, 12, 45, 2.4);
    for (const z of [-41, -5]) loose.box(clay("#73879a"), left + long / 2, bottom + 12.4, z, long + 22, 2, 4, 0.9);
    for (let step = 0; step <= 8; step++) {
        const x = Math.max(left - 2, Math.min(right + 2, left + step * pitch - beam / 2));
        loose.box(clay("#6d8092"), x, bottom + 12.6, -42, 20, 3, 40, 1.2);
        loose.box({ kind: "wood", colour: "#8d3a30", along: 2 }, x, top - 8, 0, 13, 13, 52, 2.4);
        loose.lathe(gloss("#cf9f45"), x, top - 8, 51, [[0, 0, 0, -1], [8.4, 0, 1, -0.4], [8, 4, 1, 0.4], [4.6, 7.6, 0.6, 0.8], [0, 9, 0, 1]], 22);
        for (const side of sides) loose.ball(gloss("#93a3b2"), x + side * 6, bottom + 14, -34, 1.9);
    }
    layRail(toys, top - 8, 0, 46, 128, 1);
    layRail(toys, bottom + 15, -42, 32, 84, 11);
};

const paving = (toys: Diorama, side: -1 | 1): void => {
    const { loose } = toys;
    const rim = side < 0 ? left : right;
    const back = side < 0 ? -30 : 1950;
    const edge: Flat[] = [];
    for (let y = -40; y <= 1160; y += 20) {
        const isHeld = y > top - 34 && y < bottom + 34;
        edge.push([rim + side * (isHeld ? 0 : 8 + 15 * lumps(y / 58, side, 2)), y]);
    }
    const outline: Flat[] = side < 0 ? [[back, -40], ...edge, [back, 1160]] : [[back, 1160], ...edge.reverse(), [back, -40]];
    loose.slab({ kind: "stone", colour: "#7c8450" }, [outline], -40, 39, 5);
    for (const [step, [from, to, z]] of (side < 0 ? [[-20, 52, 26], [52, 146, 13], [146, 242, 0]] as const : [[1678, 1788, 0], [1788, 1880, 4], [1880, 1945, 8]] as const).entries()) {
        let row = top - 4;
        for (let slab = 0; row < bottom + 2; slab++) {
            const deep = Math.min(bottom + 4 - row, 44 + 34 * luck(step + side * 3 + 5, slab));
            const cut = from + (to - from) * (0.36 + 0.3 * luck(step + 8, slab + side));
            const worn = 0.7 * Math.max(0, 1 - Math.abs(row + deep / 2 - 550) / 190);
            for (const [start, end] of slab % 3 === 2 ? [[from, to]] : [[from, cut], [cut, to]]) loose.box({ kind: "stone", colour: mixed(of(["#9b9389", "#a59c90", "#918a80", "#a0978c"], Math.floor(luck(slab + step * 9, start) * 40)), "#bdb2a2", worn) }, (start + end) / 2, row + deep / 2, -10, end - start - 2.6, deep - 2.6, 10 + z + 0.7 * luck(slab, end), 2.6);
            row += deep;
        }
    }
    for (let y = top; y < bottom - 5; y += 50) loose.box({ kind: "stone", colour: of(["#c2b49e", "#b6a893", "#cabda6"], y / 50) }, rim + side * 10, y + 25, -30, 20, 48.6, 31.4, 2.4);
};
const layLeft = (toys: Diorama): void => {
    const { loose } = toys;
    paving(toys, -1);
    for (const [y, z, high] of [[top - 8, 0, 34], [bottom + 24, 0, 16]] as const) {
        for (const [x, up] of [[16, 26], [74, 13], [132, 13], [190, 0], [240, 0]]) { const foot = y < top ? up : 0; loose.box({ kind: "stone", colour: "#c6b9a3" }, x, y, z - 4, 13, 12, high + foot + 8, 2); loose.ball({ kind: "stone", colour: "#d2c6b0" }, x, y, z + high + foot + 7, 6.4); }
        for (const [x, up] of [[45, 13], [103, 13], [161, 0], [215, 0]]) loose.box({ kind: "stone", colour: "#b4a690" }, x, y, z + (y < top ? up : 0), x === 215 ? 40 : 48, 7, high * 0.76, 2);
    }
    toys.put(carvedRock(), 98, 178, { size: 1.66, z: -1 });
    toys.put(cloudPine(1), 212, 186, { size: 1.7, turn: 0.4, tint: pineTones[0] });
    toys.put(cloudPine(2), 18, 150, { size: 1.5, turn: 2, tint: pineTones[1] });
    toys.put(lockStall(), 104, 984, { size: 1.42 });
    guest(toys, { shirt: "#4f7a78", trousers: "#4a4238", skin: "#e0ab7c", head: "straw", hair: "#c5beb4", hat: "#d9b968", arms: "lap", up: 0.1 }, 84, 976, { size: 1.6, turn: 0.1, z: 0, cell: 2 });
    toys.put(stoneLantern(2), 218, 968, { size: 1.1, tint: "#b9ab96" });
};
const layRight = (toys: Diorama): void => {
    const { loose } = toys;
    paving(toys, 1);
    flight(loose, { kind: "stone", colour: "#b8aa94" }, 1796, 236, 0, 118, 90, 54, 8, 5);
    toys.put(peakGate(), 1796, 252, { size: 1.02 });
    for (const [x, y, variant, size] of [[1690, 176, 3, 1.3], [1902, 190, 0, 1.6]] as const) toys.put(cloudPine(variant), x, y, { size, turn: x, tint: of(pineTones, x) });
    toys.put(incenseBurner(), 1786, 966, { size: 1.34 });
    toys.put(stoneLantern(0), 1700, 950, { size: 1.05, tint: "#b9ab96" });
    toys.put(cloudPine(0), 1882, 968, { size: 1.9, turn: 1, tint: pineTones[2] });
};
const layMedal = ({ loose }: Diorama, x: number, y: number, tone: string): void => loose.within(moved(x, y + 6, 0), () => {
    loose.lathe({ kind: "stone", colour: "#cdbfa8" }, 0, 0, 0, [[0, 0, 0, -1], [36, 0, 1, -0.3], [36, 5, 1, 0.3], [33, 8, 0.5, 0.9], [0, 8, 0, 1]], 48);
    loose.lathe(gloss(tone), 0, 0, 7, [[24, 0, -1, 0], [24.6, 2, -0.6, 0.8], [28.4, 2, 0.6, 0.8], [29, 0, 1, 0]], 48);
});
const layBridge = (rows: number) => (toys: Diorama): void => {
    toys.floor = -60;
    laySteel(toys, rows);
    layLeft(toys);
    layRight(toys);
    for (const side of sides) for (let stone = 0; stone < 14; stone++) {
        const [x, y] = [(side < 0 ? 0 : 1680) + 230 * luck(side + 2, stone), stone % 2 ? 100 + 120 * luck(stone, 5) : 900 + 130 * luck(stone, 6)];
        toys.put(stone % 3 ? bush(stone) : fieldstone(stone), x, y, { size: 0.7 + 0.5 * luck(stone, 7), turn: stone, z: -1, tint: stone % 3 ? of(["#7f9350", "#93a05a", "#6c8547"], stone) : "#a8967e" });
    }
    for (const [x, y, tone] of [[1742, 550, "#d9a441"], [1742, 432, "#bfc0be"], [1742, 668, "#b8754a"]] as const) layMedal(toys, x, y, tone);
};
const cranes = [0, 1, 2].map((pose) => flatToy(`bridge crane ${pose}`, [88, 104], (mould) => gliding(mould, pose)));
const wisps = [0, 1, 2].map((kind): Wanted => ({ key: `bridge wisp ${kind}`, box: [340, 210], floats: true, build: (toys) => toys.copy(peakCloud(kind, kind % 2 > 0), sized(0.87)) }));
const flock = [[0, 0], [40, -32], [46, 30], [84, -60], [94, 56]] as const;

export const drawAbyss = (context: Paint, now: number): boolean => {
    let isHere = true;
    inMood(sunrise, () => { isHere = keepToys(context, [...cranes, ...wisps], 1, true); });
    const { isAired } = focus;
    focus.isAired ||= focus.weather === "rain";
    const isLaid = drawToyLayer(context, "glassBridgeDepth", "sunrise", layAbyss, sunrise, abyss);
    focus.isAired = isAired;
    if (!isLaid || !isHere) return false;
    inMood(sunrise, () => {
        context.save();
        for (const [wisp, [row, pace, shown]] of ([[330, 58, 0.66], [604, 92, 0.5], [972, 70, 0.72]] as const).entries()) {
            context.globalAlpha = shown;
            showToy(context, wisps[wisp], ((now / pace + 1160 + wisp * 700) % 1960) - 20, row + 12 * Math.sin(now / 5200 + wisp * 2), { size: 0.9 + 0.12 * wisp });
        }
        context.restore();
        for (const [behind, aside] of flock) {
            const x = ((now / 19 + 700) % 2700) - 380 - behind;
            showToy(context, cranes[of([0, 1, 2, 1], Math.floor(now / 190 + behind))], x, 640 + aside - x * 0.13 + Math.sin(now / 2100 + behind) * 8, { turn: -0.13, size: 1.2, others: () => cranes });
        }
    });
    return true;
};
export const drawBridge = (context: Paint, rows: number, now: number): boolean => {
    if (!drawToyLayer(context, "glassBridge", `sunrise ${rows}`, layBridge(rows), sunrise)) return false;
    inMood(sunrise, () => {
        drawPlume(context, "#ddd5d0", 1784, 908, now, 0.62, { strong: 0.5, wind: 0.3 });
    });
    return true;
};

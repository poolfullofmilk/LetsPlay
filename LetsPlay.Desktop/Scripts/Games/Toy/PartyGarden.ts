import type { Random } from "../Contract.ts";
import { mix } from "../Geometry.ts";
import { between, pick } from "../Random.ts";
import type { Diorama, View } from "./Diorama.ts";
import * as models from "./Models.ts";
import type { Flat, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import type { Mood } from "./Stage.ts";
import { frontCamera, rise } from "./Stage.ts";
import type { Box, Build } from "./Toys.ts";

const far = 2600;
const lift = 0.281;
const ground = -40;
const eye: Vec = [0, far * Math.cos(lift), far * Math.sin(lift)];
const pitch = lift - Math.atan(420 / far);
const ahead: Vec = [0, -Math.cos(pitch), -Math.sin(pitch)];
const above: Vec = [0, -Math.sin(pitch), Math.cos(pitch)];
export const gardenView: View = { view: { ...frontCamera(eye, [0, eye[1] + ahead[1] * 1000, eye[2] + ahead[2] * 1000], 1920, 1080, far, 900, 9000), focus: 3600 }, sharp: [0, 0, 1920, 1080], low: [-2500, -4700, ground - 30], high: [2500, 1100, 1000] };
export const gardenMood: Partial<Mood> = { lamp: [-0.5, 0.34, 0.8], pool: [160, -900, 2700, 0.42], front: 1.2, exposure: 1.14 };

const at = (x: number, y: number): { x: number; y: number; grown: number } => {
    const [across, up] = [x - 960, 540 - y];
    const ray = [across, far * ahead[1] + up * above[1], far * ahead[2] + up * above[2]];
    const share = (ground - eye[2]) / ray[2];
    return { x: ray[0] * share, y: eye[1] + ray[1] * share, grown: share };
};

const cloths = ["#f0476b", "#f5a524", "#2fbf71", "#2f9bea", "#9b5de5"];

const present = (toys: Diorama, x: number, y: number, size: number, colour: string, z: number, turn: number): void =>
    toys.loose.within(placed(moved(x, y, z), spun(turn)), () => {
        const { loose } = toys;
        const ribbon: Skin = { kind: "cloth", colour: "#fff6e6" };
        loose.box({ kind: "paper", colour }, 0, 0, 0, size, size * 0.9, size * 0.8, size * 0.035);
        loose.box({ kind: "paper", colour }, 0, 0, size * 0.78, size * 1.08, size * 0.98, size * 0.2, size * 0.04);
        loose.box(ribbon, 0, 0, -0.2, size * 0.17, size * 1.01, size * 0.995, size * 0.02);
        loose.box(ribbon, 0, 0, -0.2, size * 1.1, size * 0.17, size * 0.995, size * 0.02);
        for (const side of [-1, 1]) loose.tube(ribbon, Array.from({ length: 13 }, (_, step): Vec => { const bend = (step / 12) * Math.PI * 2; return [side * size * 0.19 * (1 - Math.cos(bend)), Math.sin(bend) * size * 0.06, size + size * 0.13 * Math.sin(bend * 0.5) + size * 0.09 * Math.sin(bend)]; }), size * 0.052, 8);
        loose.ball(ribbon, 0, 0, size * 1.03, size * 0.09, size * 0.09, size * 0.07);
    });

const table = (toys: Diorama, x: number, y: number, wide: number, deep: number, high: number, trim: string): void =>
    toys.loose.within(moved(x, y, ground), () => {
        const { loose } = toys;
        const cloth: Skin = { kind: "cloth", colour: "#fffaf0" };
        for (const [legX, legY] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) loose.post({ kind: "wood", colour: "#a8713f" }, legX * (wide / 2 - 26), legY * (deep / 2 - 26), 0, 10, high - 10, 2);
        loose.box(cloth, 0, 0, high - 9, wide, deep, 9, 6);
        const around = 220;
        const rim = (turn: number): readonly [number, number, number, number] => {
            const [across, up] = [Math.cos(turn), Math.sin(turn)];
            const power = 0.16;
            return [Math.sign(across) * Math.abs(across) ** power * (wide / 2), Math.sign(up) * Math.abs(up) ** power * (deep / 2), across, up];
        };
        const drop = 72;
        const fall = (skin: Skin, from: number, to: number, out: number) => {
            loose.wear(skin);
            loose.weave(around, 9, (side, row) => {
                const share = mix(from, to, row / 8);
                const fold = (place: number) => Math.sin((place / around) * Math.PI * 2 * 26 + Math.sin(place * 0.13) * 1.4) * (1.2 + 7 * share);
                const [edgeX, edgeY, wayX, wayY] = rim((side / around) * Math.PI * 2);
                const slope = (fold(side + 1) - fold(side - 1)) * 0.09;
                const reach = fold(side) + share * 9 + out;
                loose.corner(edgeX + wayX * reach, edgeY + wayY * reach, high - 4 - share * drop - (share > 0.9 ? 2 * Math.sin((side / around) * Math.PI * 104) : 0), wayX + wayY * slope, wayY - wayX * slope, 0.12);
            }, true);
        };
        fall(cloth, 0, 0.8, 0);
        fall({ kind: "cloth", colour: trim }, 0.78, 1, 0.6);
    });

const cake = (toys: Diorama, x: number, y: number, z: number): void =>
    toys.loose.within(moved(x, y, z), () => {
        const { loose } = toys;
        loose.lathe({ kind: "enamel", colour: "#fdfcf8" }, 0, 0, 0, eased([[0, 0], [34, 0], [16, 8], [14, 18], [86, 26], [86, 31], [0, 31]], [0, 2, 5, 5, 2, 2, 0]));
        const tiers = [[72, 31, 44, "#ff9fbd"], [52, 75, 38, "#fff3d6"], [33, 113, 32, "#8fd8ea"]] as const;
        for (const [index, [reach, low, high, colour]] of tiers.entries()) {
            loose.lathe({ kind: "clay", colour }, 0, 0, low, eased([[0, 0], [reach, 0], [reach, high], [0, high]], [0, 3, 8, 0], 5));
            const drips = 12 + (2 - index) * 4;
            for (let drip = 0; drip < drips; drip++) {
                const turn = (drip / drips) * Math.PI * 2;
                const long = 8 + ((drip * 7 + index * 5) % 5) * 3.4;
                loose.tube({ kind: "enamel", colour: index === 1 ? "#ff8fb0" : "#fffaf0" }, [[Math.cos(turn) * (reach - 5), Math.sin(turn) * (reach - 5), low + high - 1], [Math.cos(turn) * (reach + 0.5), Math.sin(turn) * (reach + 0.5), low + high - 4], [Math.cos(turn) * (reach + 1.4), Math.sin(turn) * (reach + 1.4), low + high - 4 - long]], 5.4, 8);
            }
            loose.lathe({ kind: "enamel", colour: index === 1 ? "#ff8fb0" : "#fffaf0" }, 0, 0, low + high - 3, eased([[0, 0], [reach, 0], [reach + 1, 3], [reach - 5, 5.6], [0, 5.6]], [0, 1, 2.4, 2, 0]));
            if (index < 2) for (let berry = 0; berry < 9 - index * 2; berry++) {
                const turn = (berry / (9 - index * 2)) * Math.PI * 2 + 0.3;
                const out = (reach + tiers[index + 1][0]) / 2;
                loose.ball({ kind: "enamel", colour: "#e2263f" }, Math.cos(turn) * out, Math.sin(turn) * out, low + high + 7, 7.4);
            }
        }
        for (let candle = 0; candle < 6; candle++) {
            const turn = (candle / 6) * Math.PI * 2 + 0.2;
            const [spotX, spotY] = [Math.cos(turn) * 21, Math.sin(turn) * 21];
            loose.post({ kind: "clay", colour: cloths[candle % 5] }, spotX, spotY, 146, 3.6, 28, 1);
            loose.lathe({ kind: "glow", colour: "#ffc93c", glow: 0.9 }, spotX, spotY, 176, eased([[0, 0], [3.6, 4], [0, 15]], [0, 3, 0]), 10);
        }
    });

const planks = (toys: Diorama): void => {
    const { loose } = toys;
    const [reach, count] = [890, 15];
    const wide = (reach * 2) / count;
    const rand = (place: number) => (Math.sin(place * 91.7) * 43758.5) % 1;
    loose.lathe({ kind: "wood", colour: "#7a4f30" }, 0, 0, -44, eased([[0, 0], [reach - 8, 0], [reach - 8, 36], [0, 36]], 1), 140);
    for (let plank = 0; plank < count; plank++) {
        const [near, away] = [-reach + plank * wide + 1, -reach + (plank + 1) * wide - 1];
        const half = (y: number) => Math.sqrt(Math.max(0, (reach - 3) ** 2 - y * y));
        const cuts = [-1, Math.abs(rand(plank)) * 0.7 - 0.35, 1];
        for (let part = 0; part < 2; part++) {
            const side = (y: number, share: number, gap: number): Flat => [share <= -1 ? -half(y) : share >= 1 ? half(y) : share * half((near + away) / 2) + gap, y];
            const rows = 9;
            const outline = [...Array.from({ length: rows }, (_, row) => side(mix(near, away, row / (rows - 1)), cuts[part], 0.5)), ...Array.from({ length: rows }, (_, row) => side(mix(away, near, row / (rows - 1)), cuts[part + 1], -0.5))];
            const light = 0.92 + 0.16 * Math.abs(rand(plank * 2 + part));
            loose.within(moved(0, 0, rand(plank + part * 3) * 0.6), () => loose.slab({ kind: "wood", colour: `rgb(${222 * light}, ${166 * light}, ${106 * light})` }, [outline], -12, 11.4, 1.7));
        }
    }
    const rim = eased([[reach - 6, 0], [reach + 20, 0], [reach + 20, 44], [reach - 6, 44]], 7, 5);
    loose.lathe({ kind: "painted", colour: "#fff3e0" }, 0, 0, -40, rim, 180);
    for (let dot = 0; dot < 60; dot++) {
        const turn = (dot / 60) * Math.PI * 2;
        loose.ball({ kind: "enamel", colour: cloths[dot % 5] }, Math.cos(turn) * (reach + 7), Math.sin(turn) * (reach + 7), 4, 11, 11, 8);
    }
};

const buntingSpots = (from: Flat, to: Flat, sag: number, steps: number): Flat[] => Array.from({ length: steps + 1 }, (_, step): Flat => { const share = step / steps; return [mix(from[0], to[0], share), mix(from[1], to[1], share) + 4 * sag * share * (1 - share)]; });

const flags = (toys: Diorama): void => {
    const { loose } = toys;
    const [left, right] = [at(70, 640), at(1850, 640)];
    const depth = left.y;
    const grown = left.grown;
    const highOf = (y: number) => ground + (640 - y) * grown;
    for (const { x } of [left, right]) {
        const wood: Skin = { kind: "painted", colour: "#fff6e6", along: 2 };
        loose.lathe(wood, x, depth, ground, eased([[0, 0], [30, 0], [30, 10], [13, 16], [11, highOf(252) - ground], [0, highOf(252) - ground]], [0, 2, 3, 4, 2, 0]));
        for (let stripe = 0; stripe < 9; stripe++) loose.tube({ kind: "painted", colour: cloths[0] }, Array.from({ length: 13 }, (_, step): Vec => { const turn = (step / 12) * Math.PI * 1.2 - 0.3; const up = ground + 60 + stripe * 74 + step * 4; const reach = 12.6; return [x + Math.cos(turn) * reach, depth + Math.sin(turn) * reach, up]; }), 5, 6);
        loose.ball({ kind: "metal", colour: "#f0c24e" }, x, depth, highOf(244), 24);
        loose.ball({ kind: "metal", colour: "#f0c24e" }, x, depth, highOf(228), 9);
    }
    const string = (from: number, sag: number) => buntingSpots([left.x, highOf(from)], [right.x, highOf(from)], -sag * grown, 88);
    const flagLine = string(290, 190);
    loose.tube({ kind: "cloth", colour: "#fff6e6" }, flagLine.map(([x, z]): Vec => [x, depth + 8, z]), 4, 7);
    for (let flag = 0; flag < 44; flag++) {
        const [[fromX, fromZ], [toX, toZ]] = [flagLine[flag * 2], flagLine[flag * 2 + 2]];
        const wide = (toX - fromX) * 0.44;
        const swing = Math.sin(flag * 2.7) * 0.22;
        loose.within(placed(moved((fromX + toX) / 2, depth + 8, (fromZ + toZ) / 2), spun(-Math.atan2(toZ - fromZ, toX - fromX), 1), spun(swing * 0.8, 0), spun(swing, 2), spun(-Math.PI / 2, 0)), () => {
            const long = wide * 2.1;
            loose.slab({ kind: "felt", colour: cloths[flag % 5] }, [[[-wide, -3], [wide, -3], [wide * 0.9, 5], [4, long], [-4, long], [-wide * 0.9, 5]]], -2.4, 4.8, 1.6);
            loose.tube({ kind: "cloth", colour: "#fffdf8" }, [[-wide * 0.76, 7, 2.6], [0, long * 0.84, 2.6], [wide * 0.76, 7, 2.6]], 0.9, 5);
        });
    }
    const wire = string(250, 190);
    loose.tube({ kind: "cloth", colour: "#4b4038" }, wire.map(([x, z]): Vec => [x, depth - 14, z]), 3, 6);
    for (let bulb = 0; bulb < 32; bulb++) {
        const [x, z] = wire[Math.round(((bulb + 0.5) / 32) * 88)];
        loose.lathe({ kind: "metal", colour: "#d9b04c" }, x, depth - 14, z - 12, eased([[0, 0], [5, 0], [5, 12], [0, 12]], 1.4), 12);
        loose.ball({ kind: "glow", colour: "#ffe9b0", glow: 0.4 }, x, depth - 14, z - 21, 11.5, 11.5, 14);
    }
};

export const bulbSpots = (): Flat[] => {
    const wire = buntingSpots([70, 250], [1850, 250], 190, 88);
    return Array.from({ length: 32 }, (_, bulb): Flat => { const [x, y] = wire[Math.round(((bulb + 0.5) / 32) * 88)]; return [x, y + 12]; });
};

export const layGarden = (toys: Diorama, random: Random, bunches: readonly { x: number; y: number; tones: readonly number[] }[]): void => {
    const { loose } = toys;
    toys.squash = 1;
    toys.blades = 13;
    const back = -2950;
    loose.box({ kind: "grass", colour: "#7fae58" }, 0, (back + 1300) / 2, ground - 60, 5200, 1300 - back, 60, 30);
    const hills = [["#a9cfae", -1500, -4300, 1500, 300, 330], ["#b3d6b0", 1300, -4350, 1700, 300, 290], ["#9ccb86", -2100, -3900, 1200, 420, 210], ["#a6d18a", 150, -3950, 1500, 420, 165], ["#97c77f", 2050, -3900, 1300, 420, 250]] as const;
    for (const [colour, x, y, wide, deep, high] of hills) toys.loose.within(moved(0, 0, ground - 20), () => toys.mound({ kind: "felt", colour }, x, y, wide, deep, high, 0.05));
    const up = (x: number, y: number) => toys.heightAt(x, y) + ground - 24;
    const roofs = ["#d9543f", "#4d8fc4", "#e0913a", "#c95f7a"];
    for (const [index, [x, y, size]] of ([[-2060, -3760, 2.5], [-1830, -3730, 2.1], [1760, -3740, 2.4], [2010, -3730, 2.1], [330, -3760, 1.9]] as const).entries()) toys.put(models.house(index), x, y, { size, z: up(x, y), tint: "#fff3dc", other: roofs[index % 4], turn: [0.3, -0.2, 0.2, -0.35, 0.15][index] });
    const leaves = ["#6fb653", "#5da552", "#83c257", "#4f9a56"];
    for (let tree = 0; tree < 26; tree++) {
        const [x, y] = [between(random, -2500, 2500), between(random, -3900, -3500)];
        toys.put(random() < 0.4 ? models.pine(tree % 4) : models.tree(tree % 4), x, y, { size: between(random, 1.6, 2.6), z: up(x, y), tint: pick(random, leaves), turn: random() * 6 });
    }
    for (let place = 0; place < 58; place++) {
        const x = -2500 + place * 88 + between(random, -14, 14);
        const reach = between(random, 62, 84);
        toys.loose.blob({ kind: "foliage", colour: pick(random, ["#5f9f4c", "#6dad52", "#549447"]) }, x, back + 20, ground + reach * 0.55, reach, reach * 0.8, reach, 0.34, place, 2.2, 26);
    }
    const white: Skin = { kind: "painted", colour: "#fffaf0", along: 2 };
    const fence = back + 118;
    for (let picket = 0; picket < 92; picket++) {
        const x = -2480 + picket * 54.5;
        const tall = 92;
        loose.within(placed(moved(x, fence, ground), spun(between(random, -0.025, 0.025), 1), spun(-Math.PI / 2, 0)), () => loose.slab(white, [[[-14, 0], [14, 0], [14, -tall + 14], [0, -tall], [-14, -tall + 14]]], 0, 9, 3));
    }
    for (const high of [26, 62]) loose.box({ kind: "painted", colour: "#fff3e4" }, 0, fence - 5, ground + high, 5000, 7, 11, 2);

    const oaks = [[-6, 648, 7.4], [1934, 640, 7.8], [214, 596, 5.6], [1716, 598, 6], [1370, 580, 4.4], [548, 582, 4.4]] as const;
    for (const [index, [x, y, size]] of oaks.entries()) {
        const spot = at(x, y);
        toys.put(models.oak(index), spot.x, spot.y, { size, z: ground, tint: leaves[index % 4], turn: index * 1.7 });
    }
    for (const [index, [x, y, size]] of ([[-1390, 240, 10], [-1560, -560, 9.4], [-1900, -1500, 9]] as const).entries()) toys.put(models.oak(index), x, y, { size, z: ground, tint: leaves[index], turn: index });
    loose.within(placed(moved(0, -330), sized(1.033, 1.088, 1)), () => planks(toys));
    for (const { x, y, tones } of bunches) {
        const spot = at(x, y);
        loose.lathe({ kind: "cloth", colour: cloths[tones[0]] }, spot.x, spot.y, ground, eased([[0, 0], [17, 0], [15, 16], [5, 24], [7, 30], [0, 30]], [0, 6, 7, 2, 1, 0]), 24);
    }
    flags(toys);

    const [left, right] = [at(261, 742), at(1665, 742)];
    const high = 116;
    for (const [spot, trim] of [[left, cloths[3]], [right, cloths[0]]] as const) table(toys, spot.x, spot.y, 470, 200, high, trim);
    const top = ground + high;
    cake(toys, left.x - 66, left.y - 6, top);
    present(toys, left.x + 82, left.y - 16, 78, cloths[3], top, 0.24);
    present(toys, left.x + 172, left.y + 26, 54, cloths[0], top, -0.3);
    for (const [index, tone] of ["#ff9a3c", "#f0476b", "#7fcf5a"].entries()) {
        const x = right.x - 164 + index * 62;
        const y = right.y + (index % 2) * 34 - 6;
        loose.lathe({ kind: "glass", colour: "#f2fafd" }, x, y, top, eased([[0, 0], [17, 0], [17.4, 5], [0, 5]], [0, 2, 1, 0]));
        loose.lathe({ kind: "glass", colour: tone, glow: 0.05 }, x, y, top + 5, eased([[0, 0], [17.4, 0], [21, 46], [0, 46]], [0, 1, 1, 0]));
        loose.lathe({ kind: "glass", colour: "#f2fafd" }, x, y, top + 51, eased([[20, 0], [21.2, 0], [22.4, 13], [20.8, 13]], 0.6));
        loose.tube({ kind: "paper", colour: cloths[(index + 3) % 5] }, [[x - 4, y, top + 8], [x + 13, y - 4, top + 74], [x + 27, y - 4, top + 88]], 3.2, 8);
        loose.ball({ kind: "enamel", colour: "#ffd34d" }, x - 17, y + 6, top + 62, 9, 5, 9);
    }
    loose.lathe({ kind: "enamel", colour: "#fdfcf8" }, right.x + 98, right.y + 2, top, eased([[0, 0], [44, 0], [82, 12], [80, 15], [44, 5], [0, 5]], [0, 3, 1, 1, 6, 0], 4));
    for (const [index, [x, y, z]] of ([[-42, 6, 8], [-14, 22, 8], [18, 20, 8], [44, 4, 8], [-20, -22, 8], [16, -24, 8], [-14, 4, 32], [18, 0, 32], [2, -2, 56]] as const).entries()) loose.within(placed(moved(right.x + 98 + x, right.y + y, top + z), spun(Math.sin(index * 5) * 0.12, 1)), () => {
        const shell: Skin = { kind: "clay", colour: [cloths[0], "#ffd36a", "#8fd86f", "#7cc4f2", "#c79af0"][index % 5] };
        loose.lathe(shell, 0, 0, 0, eased([[0, 0], [17, 0], [18, 8], [0, 9]], [0, 2, 5, 0], 4));
        loose.post({ kind: "clay", colour: "#fffaf0" }, 0, 0, 8, 16, 5, 2);
        loose.lathe(shell, 0, 0, 13, eased([[0, 0], [18, 0], [16, 9], [0, 11]], [0, 2, 6, 0], 4));
    });
    for (const [x, y, size, tone, turn] of [[70, 830, 84, 4, 0.3], [146, 812, 58, 1, -0.24], [1846, 826, 80, 0, -0.3], [1900, 868, 56, 2, 0.3], [24, 880, 58, 2, 0.1]] as const) {
        const spot = at(x, y);
        present(toys, spot.x, spot.y, size * spot.grown * 0.86, cloths[tone], ground, turn);
    }
    for (let bloom = 0; bloom < 74; bloom++) {
        const [x, y] = [between(random, -2300, 2300), between(random, back + 220, 300)];
        if (Math.hypot(x / 1010, (y + 330) / 1070) < 1 || Math.abs(y - left.y) < 150 && Math.abs(Math.abs(x) - 1040) < 340) continue;
        toys.put(models.flower(bloom % 2), x, y, { size: between(random, 2.2, 3.2), z: ground, tint: pick(random, ["#ffffff", "#ffd04a", "#ff8fb8", "#ffffff"]), turn: random() * 6 });
    }
};

export const balloonToy = (tone: string): Build => (toys) => toys.facing(0, 0, 30, () => toys.loose.within(spun(Math.PI / 2, 0), () => {
    toys.loose.lathe({ kind: "enamel", colour: tone }, 0, 0, 0, eased([[0, -36], [3, -35], [9, -30], [23, -11], [29, 7], [26, 22], [15, 31], [0, 33]], [0, 3, 6, 10, 9, 8, 9, 0], 5), 40);
    toys.loose.lathe({ kind: "enamel", colour: tone }, 0, 0, -41, eased([[0, 0], [6.4, 0], [4.6, 2.4], [1.8, 6], [0, 6]], [0, 1, 1, 1, 0]), 16);
}));
export const sunDisc: Build = (toys) => toys.facing(0, 0, 0, () => {
    toys.loose.lathe({ kind: "enamel", colour: "#ffb52e" }, 0, 0, -10, eased([[0, 0], [74, 0], [74, 13], [61, 13], [0, 13]], [0, 3, 6, 1, 0], 6), 72);
    toys.loose.lathe({ kind: "enamel", colour: "#ffd95e" }, 0, 0, 0, Array.from({ length: 9 }, (_, step) => { const bend = (step / 8) * 0.62; return [Math.sin(bend) * 106, 3 + (Math.cos(bend) - Math.cos(0.62)) * 106, Math.sin(bend), Math.cos(bend)] as const; }).toReversed(), 72);
});
export const sunRays: Build = (toys) => toys.facing(0, 0, 0, () => {
    for (let ray = 0; ray < 12; ray++) toys.loose.within(spun((ray / 12) * Math.PI * 2), () => {
        const long = ray % 2 ? 150 : 124;
        const wide = ray % 2 ? 19 : 14;
        const tip = Array.from({ length: 7 }, (_, step): Flat => [long - 7 + Math.cos((step / 6 - 0.5) * Math.PI) * 7, Math.sin((step / 6 - 0.5) * Math.PI) * 7]);
        toys.loose.slab({ kind: "painted", colour: ray % 2 ? "#ffa92f" : "#ffce4a", along: 1 }, [[[60, -wide], [84, -wide], ...tip, [84, wide], [60, wide]]], -6, 14, 6);
    });
});
export const cloudToy = (variant: number): Build => (toys) => {
    toys.facing(0, 0, 46, () => {
        const puffs = [[-84, 14, 32, 0], [-52, -4, 42, 2], [-12, -22, 50, 4], [34, -16, 48, 2], [72, 2, 40, 3], [104, 18, 26, 0], [6, 16, 46, 12], [48, 22, 38, 12], [-40, 22, 36, 12], [80, 24, 28, 8], [-70, 26, 24, 8], [-28, -40, 26, 8], [16, -48, 22, 6]] as const;
        for (const [index, [x, y, reach, near]] of puffs.entries()) toys.loose.blob({ kind: "cotton", colour: "#ffffff" }, x * (variant % 2 ? -1 : 1), y, near, reach, reach * 0.9, reach * 0.72, 0.13, index + variant * 11, 2.6, 44);
    });
};
export const carded = (build: Build, [wide, tall, up = 0, aside = 0]: Box): Build => (toys) => {
    build(toys);
    toys.facing(0, 0, 0, () => toys.loose.box({ kind: "shadow", colour: "#ffffff" }, aside, -up, -20, wide, tall, 2, 0));
};
export const laySky: Build = ({ loose }) => {
    const bands = [[-60, "#7fc4ec"], [240, "#a6d8f0"], [430, "#d8ecee"], [560, "#fbeed6"], [1140, "#fbeed6"]] as const;
    loose.wear({ kind: "paper", colour: bands[0][1] });
    loose.weave(2, bands.length, (side, band) => {
        loose.wear({ kind: "paper", colour: bands[band][1] });
        loose.corner(side ? 2000 : -80, bands[band][0], 0, 0, 0, 1);
    });
};

const medals = ["#ffce4a", "#d3dce6", "#cf8a55"];
export const podiumStep = (wide: number, high: number, place: number): Build => (toys) => {
    const medal = medals[place];
    const { loose } = toys;
    const [tall, deep] = [high / rise, 84];
    toys.top = Math.max(toys.top, tall + 40);
    loose.box({ kind: "painted", colour: "#6656c4" }, 0, -deep / 2, 0, wide, deep, tall, 12);
    loose.box({ kind: "painted", colour: "#54459f" }, 0, -deep / 2 + 5, 0, wide + 14, deep + 10, 22, 6);
    loose.within(placed(moved(0, 0, 0), spun(-Math.PI / 2, 0)), () => {
        const [foot, head] = [24, tall - 26];
        loose.box({ kind: "metal", colour: medal }, 0, -(foot + head) / 2, 0, wide - 34, head - foot, 5, 2.4);
        loose.box({ kind: "felt", colour: "#4a3b94" }, 0, -(foot + head) / 2, 1, wide - 46, head - foot - 12, 6, 2);
    });
    loose.box({ kind: "metal", colour: medal }, 0, -deep / 2, tall - 6, wide + 18, deep + 14, 22, 9);
    loose.box({ kind: "felt", colour: "#d8475c" }, 0, -deep / 2, tall + 14, wide - 22, deep - 18, 5, 2.4);
};

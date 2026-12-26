import type { Point } from "../../Contract.ts";
import type { Kind } from "../../MiniGames/FruitSlice.ts";
import { clamp } from "../../Geometry.ts";
import { between } from "../../Random.ts";
import { blowUp } from "../Blaze.ts";
import { bone, both, clay, egg, eyes, gloss, limb, sculpt, sides, where } from "../Clay.ts";
import { focus } from "../Focus.ts";
import type { Place, Sky } from "../Front.ts";
import { flatToy, Front, showToy, standing } from "../Front.ts";
import { fruits, halved } from "../Fruit.ts";
import { cup, gardenTool } from "../Indoors.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { fern } from "../LostTempleModels.ts";
import { bush, curve, model, rock } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { pagoda } from "../NeonHarborModels.ts";
import { bambooCane, cloudPine, cord, paperLantern, ringOf, seat, stoneLantern } from "../Outdoors.ts";
import { brass, fieldstone, flagstone, formed, topAt, whole } from "../Props.ts";
import type { Wanted } from "../Toys.ts";
import { hasToys, inMood, keepToys } from "../Toys.ts";
import type { Weather } from "../Weather.ts";
import { drawGlow } from "../../Theme.ts";

type Paint = CanvasRenderingContext2D;
const dusk: Sky = { bands: ["#1b2450", "#343a78", "#5f4f8c", "#94618a", "#c2787a"], haze: "#8d7099", reach: 7200, cloud: "#b58aa8", sun: ["#fbb06a", "#ffa877", 0.85], mood: { lamp: [-0.55, 0.42, 0.72], tint: [0.94, 0.76, 0.84], dome: [0.34, 0.35, 0.54], front: 1.5, contrast: 1.1, richness: 1.1, exposure: 1 } };
export const bay = new Front({ foot: 1000, horizon: 566, sky: dusk, sun: [960, 470, 118], seed: 23 });
const gateRow = 716;
const shoreOf = (px: number): number => (px < 960 ? 700 : 712) + 420 * clamp(px < 960 ? (px - 230) / 360 : (1700 - px) / 370, 0, 1.5) ** 3.1 + 5 * Math.sin(px * 0.034);

const red: Skin = { kind: "painted", colour: "#a93b2c" };
const slate: Skin = { kind: "painted", colour: "#2f2c3c" };
const greatGate = (): Mould => model("fruit gate", (mould) => {
    const beam = (skin: Skin, z: number, wide: number, deep: number, thick: number, bend: number) => mould.sheet(skin, 29, 17, (across, down) => {
        const [side, c, s] = [across * 2 - 1, Math.cos(down * whole), Math.sin(down * whole)];
        return [(side * wide) / 2, Math.sign(c) * Math.abs(c) ** 0.35 * (deep / 2), z + bend * side * side + Math.sign(s) * Math.abs(s) ** 0.35 * (thick / 2)];
    });
    for (const side of sides) {
        mould.within(placed(moved(side * 100, 0, 0), spun(side * -0.055, 1)), () => {
            mould.lathe(red, 0, 0, -30, eased([[13.6, 0], [12, 60], [10.4, 230]], 6), 26);
            mould.lathe(slate, 0, 0, -30, eased([[15, 0], [15, 44], [12.6, 48]], [0, 2, 0]), 26);
            mould.lathe(brass, 0, 0, 176, eased([[10.6, 0], [12.4, 0.6], [12.4, 6], [10.6, 6.6]], 0.8), 26);
        });
        for (const y of [-36, 36]) {
            mould.lathe(red, side * 98, y, -30, eased([[7, 0], [5.8, 132], [0, 133]], 1), 18);
            mould.lathe(slate, side * 98, y, -30, eased([[8.4, 0], [8.4, 40], [6.6, 43]], [0, 1.6, 0]), 18);
            mould.within(moved(side * 98, y, 103), () => mould.lathe(slate, 0, 0, 0, eased([[0, 0], [12, 0], [12, 2.4], [3, 9], [0, 9]], [0, 1, 1, 2, 0]), 4));
        }
        for (const z of [38, 82]) mould.box(red, side * 98, 0, z, 6, 88, 9, 1.6);
        for (const x of [82, 110]) mould.box(slate, side * x, 0, 146, 4, 13, 9, 1);
        for (const [z, wide, deep, high] of [[138, 124, 13, 14], [189, 137, 20, 14], [201, 150, 26, 10]]) mould.box(z > 200 ? slate : brass, side * (wide - 1), 0, z + (z > 188 ? 11 : 0), 3, deep, high, 1.2);
    }
    beam(red, 145, 246, 10, 15, 0);
    beam(red, 195, 274, 17, 14, 12);
    beam(red, 206, 290, 23, 9, 14);
    beam(slate, 213, 304, 31, 8, 16);
    mould.box(red, 0, 0, 150, 17, 8, 42, 1.6);
    mould.box(brass, 0, 7, 150, 28, 4, 42, 1.4);
    mould.box({ kind: "painted", colour: "#27404a" }, 0, 8.6, 153, 22, 4, 36, 1);
    for (const [y, wide] of [[160, 10], [167, 14], [174, 8], [181, 12]]) mould.box(brass, 0, 11, y, wide, 1.4, 2.6, 0.5);
    cord(mould, Array.from({ length: 23 }, (_, step): Vec => [-90 + (step / 22) * 180, 13, 133 - 17 * Math.sin((step / 22) * Math.PI)]), 8.4, { kind: "cloth", colour: "#c39a5b" });
    for (const x of [-46, 0, 46]) mould.lathe({ kind: "cloth", colour: "#b98f52" }, x, 14, 82 + Math.abs(x) * 0.12, eased([[0, 0], [9.4, 1], [3.6, 24], [0, 25]], [0, 1, 3, 0]), 16);
    for (const x of [-68, -23, 23, 68]) for (let fold = 0; fold < 4; fold++) mould.within(placed(moved(x + (fold % 2 ? 4 : 0), 15, 118 - fold * 9 - (1 - Math.abs(x) / 90) * 10), spun(0.16, 1)), () => mould.box({ kind: "glow", colour: "#f3e2d2", glow: 0.16 }, 0, 0, -5, 9, 1, 10, 0.4));
});

const fox = (): Mould => model("fruit fox", (mould) => {
    const old: Skin = { kind: "stone", colour: "#9a97a0" };
    sculpt(mould, old, 0.9, [egg(-2, 0, 13, 8.6, 6.4, 12, 3, spun(-0.25, 1)), egg(4, 0, 17, 5, 4.6, 7), bone([3, 0, 22], [5.4, 0, 29], 4, 3.6), egg(6.6, 0, 32.4, 5.6, 5.2, 4.8), bone([9, 0, 31.4], [15, 0, 30], 2.5, 1, 2), ...limb([[-8, 0, 4], [-15, 0, 9], [-17, 0, 19]], 3, 4.6), ...limb([[-17, 0, 19], [-15, 0, 28], [-10, 0, 36]], 4.6, 1),
        ...both((side) => [egg(-4, side * 5, 6.4, 6.6, 3.4, 6.4), bone([5.6, side * 2.7, 15], [7, side * 2.7, 1.8], 2.2, 1.9), egg(8.6, side * 2.7, 1.6, 2.9, 1.9, 1.6, 1.6), bone([5, side * 3.2, 35.4], [4, side * 4.6, 44], 2.5, 0.4, 1.6)])]);
    for (const side of sides) mould.tube(clay("#4d4a55"), curve([9.6, side * 4.2, 33.4], [11, side * 3.6, 32], [11.8, side * 2.8, 33.2], 4), 0.5, 5);
    mould.ball(clay("#4d4a55"), 15.6, 0, 30.4, 1.1);
    const cloth: Skin = { kind: "cloth", colour: "#c8342f" };
    mould.within(placed(moved(4.6, 0, 25.4), spun(0.3, 1)), () => mould.tube(cloth, ringOf(5.4, 0, 22), 2.3, 9));
    mould.within(placed(moved(8.8, 0, 19), spun(0.24, 1)), () => mould.blob(cloth, 0, 0, 0, 1.5, 5, 6.4, 0.12, 3, 1.6, 18));
    mould.box(old, 0, 0, -10, 34, 24, 10, 2);
    mould.box(old, 0, 0, -20, 42, 31, 11, 2.4);
});

const basin = (place: Place): void => {
    const { toys } = place;
    const { x, y, z, grown } = place.at(1668, 984);
    toys.loose.within(placed(moved(x, y, z - 4), sized(2 * grown)), () => {
        toys.loose.lathe({ kind: "stone", colour: "#8f8b98" }, 0, 0, 0, eased([[0, 0], [23, 0], [28, 14], [27, 25], [20, 26], [18, 19], [0, 18]], [0, 4, 6, 3, 2, 2, 0]), 30);
        toys.loose.lathe({ kind: "water", colour: "#4d6c8f" }, 0, 0, 21, eased([[0, 1], [21, 1]], 0), 30);
        const pipe: Skin = { kind: "clay", colour: "#8f9a52" };
        toys.loose.tube(pipe, [[44, -10, -4], [44, -10, 52]], 4.6, 12);
        toys.loose.tube(pipe, [[52, -12, 47], [14, -3, 38]], 3, 10);
        toys.loose.tube({ kind: "glass", colour: "#a9c6e0" }, [[12, -3, 37], [9, -2, 32], [8, -2, 22]], 0.9, 6);
        toys.loose.tube({ kind: "wood", colour: "#a67c4d" }, [[-34, 8, 27], [18, 4, 27.6]], 1.3, 7);
        toys.loose.lathe({ kind: "wood", colour: "#a67c4d" }, -34, 8, 24, eased([[0, 0], [6, 0], [6.4, 9], [5, 9], [0, 2]], [0, 1, 0.6, 0.6, 0]), 16);
    });
};

const sunset: { tones: readonly string[]; glints: readonly string[] } = { tones: ["#c78484", "#94698f", "#575b92", "#344b80", "#213c69", "#182f55"], glints: ["#f9b783", "#ea9a78", "#ffcf9c"] };
const seas: { [weather in Weather]?: typeof sunset } = {
    night: { tones: ["#7f97c4", "#5c74ab", "#435a94", "#31477f", "#223a69", "#182f55"], glints: ["#f3ecd4", "#cfd8ea", "#e6e2d6"] },
    rain: { tones: ["#a9b5bd", "#8b9cab", "#6c8096", "#4e667f", "#38526c", "#2b445d"], glints: [] },
    fog: { tones: ["#c3cdd2", "#a3b2bb", "#8295a3", "#61798b", "#476074", "#375065"], glints: [] },
};
export const layBay = (place: Place): void => {
    const { toys, random } = place;
    const { tones, glints } = (focus.weather && seas[focus.weather]) || sunset;
    toys.blades = 6;
    const cone = place.on(590, 392, 3440);
    const [slope, snow] = [colourOf("#6a6299"), colourOf("#c9a9c4")];
    const coneAt = (turn: number, share: number): Vec => [cone.x + Math.cos(turn) * share * 800, cone.y + Math.sin(turn) * share * 700, -60 + (cone.z + 60) * (share < 0.08 ? 1 : (1 - (share - 0.08) / 0.92) ** 1.7)];
    formed(toys.loose, "felt", 90, 30, (around, down) => coneAt(around * whole, down), (around, down) => blend(snow, slope, smooth(0.2, 0.26, down + 0.09 * Math.abs(((around * 17) % 1) - 0.5) + 0.05 * lumps(around * 31, 1, 1))));
    place.water(tones, 567, { mirror: glints.length ? [[960, 112, 330, focus.weather ? "#dfe0dc" : "#f7a37a", focus.weather ? 0.4 : 0.6]] : [] });
    for (const [px, row, wide, away, tone] of [[1360, 520, 520, 5400, "#6d6298"], [420, 536, 460, 4800, "#5f5890"], [1190, 546, 240, 4300, "#675a8e"], [770, 552, 190, 4500, "#675a8e"]] as const) place.hill(tone, px, row, wide, away);
    for (const [px, row, size, seed, stands] of [[1392, 587, 3.3, 0, [2]], [1262, 588, 2, 1, [-8, 7]], [1328, 596, 2.7, 2, [-10, 1, 10]], [1444, 591, 2.1, 3, [-6, 7]], [690, 592, 1.5, 0, [-6, 6]], [640, 604, 2.4, 1, [-9, 2, 10]], [538, 612, 3, 2, [-10, 0, 9]], [1138, 580, 0.9, 3, [-5, 6]], [812, 579, 0.8, 2, [-5, 6]]] as const) {
        const [mould, turn] = [rock(seed), seed * 1.7];
        place.put(mould, px, row, { size, tint: "#6c6384", turn, z: -4 * size });
        for (const [pine, along] of stands.entries()) {
            const [at, z] = [px + along * size, size * (topAt(mould, along * Math.cos(turn), -along * Math.sin(turn)) - 4)];
            if (stands.length > 1) place.put(cloudPine(seed + pine), at, row, { size: size * (0.5 - pine * 0.08), z, tint: ["#3f6d5f", "#4c7a62", "#365f5b"][pine], turn: pine * 2 + seed });
            else place.put(pagoda(), at, row, { size: 0.86, z: z - 4, tint: "#5b5486", other: "#a0584f" });
        }
    }

    place.put(greatGate(), 960, gateRow, { size: 1.32 });
    const eyeY = bay.view.view.eye[1];
    const dash = (px: number, row: number, wide: number, high: number, colour: string, up: number) => {
        const { x, y, grown } = place.on(px, row, bay.reachOf(row) - eyeY);
        toys.loose.ball({ kind: "glow", colour, glow: 0.05 }, x, y, up, wide * grown, (high * bay.reachOf(row) ** 2) / (eyeY * bay.high), 0.5);
    };
    for (let glint = 0; glint < 74 && glints.length; glint++) {
        const share = random() ** 0.8;
        const row = 574 + 300 * share;
        dash(960 + (random() - 0.5) * (random() < 0.7 ? 150 : 260) * (1 - share * 0.3), row, between(random, 7, 26) * (0.5 + share), 0.7 + 1.5 * share, glints[glint % 3], 2 + glint * 0.01);
    }

    place.ground({ kind: "grass", colour: "#4b6b3a" }, { edge: () => 1139, back: shoreOf, lip: 26, rough: 0.35, toneAt: (x, away) => `rgb(${blend(colourOf("#41633a"), colourOf("#64813f"), clamp(0.5 + 1.3 * lumps(x / 170, away / 210, 4), 0, 1)).map((part) => Math.round(part * 255)).join(", ")})` });
    for (let step = 0; step < 74; step++) {
        const isLeft = step % 2 === 0;
        const row = 706 + 350 * random() ** 0.7;
        let px = isLeft ? 250 : 1700;
        while (shoreOf(px) < row) px += isLeft ? 4 : -4;
        place.put(fieldstone(step), px + (isLeft ? 3 : -3) * between(random, -1, 4), row, { size: between(random, 0.8, 2.1) * (0.7 + (row - 690) / 340), tint: ["#6d6a7e", "#7d7788", "#5c5a70"][step % 3], turn: step, z: 2 });
    }

    const stones = [[628, 962, 4.1], [716, 922, 3.6], [782, 884, 3.1], [838, 850, 2.6], [882, 820, 2.2], [916, 793, 1.9], [940, 768, 1.6]] as const;
    for (const [variant, [px, row, size]] of stones.entries()) {
        place.put(flagstone(variant), px, row, { size, tint: ["#6a677c", "#767187", "#5f5d74"][variant % 3], turn: variant * 1.9, z: size * 1.4 });
        if (variant % 3 === 0) place.put(bush(variant), px - size * 7, row - 2, { size: size * 0.16, tint: "#64813f", z: size * 4 });
    }
    place.put(flagstone(3), 1262, 916, { size: 3.4, tint: "#6a677c", z: 5 });

    const gravel = place.at(352, 926);
    formed(toys.loose, "sand", 80, 56, (around, down) => {
        const [x, y] = [gravel.x + Math.cos(around * whole) * down * 172, gravel.y + Math.sin(around * whole) * down * 330];
        return [x, y, toys.heightAt(x, y) + 7 * (1 - down ** 10) + 2.2 * Math.sin(down * 9 * whole)];
    }, () => colourOf("#a99d9b"));
    place.put(fox(), 352, 920, { size: 2.5, turn: 0.72, z: 30 });
    for (const [variant, px, row, size] of [[1, 246, 946, 1.7], [4, 470, 908, 1.3]] as const) place.put(fieldstone(variant), px, row, { size: size * 1.5, tint: "#6d6a7e", turn: variant });
    place.put(gardenTool(3), 202, 986, { size: 2.9, leaning: 0.2, turn: 0.3 });
    const bench = place.put(seat(2), 1640, 860, { size: 1.8, turn: -0.12, tint: "#9b6b46" });
    for (const [variant, along, size, tint] of [[6, -34, 1.7, "#4f7480"], [4, 4, 1.4, "#c9b9ac"], [4, 40, 1.4, "#c9b9ac"]] as const) toys.put(cup(variant), bench.x + along * bench.grown, bench.y + 4, { size: size * bench.grown, z: bench.z + 42 * bench.grown, tint, turn: along });
    basin(place);
    for (const [variant, px, row, size, flame] of [[0, 236, 806, 1.75, 57], [1, 1450, 884, 2, 29], [2, 1752, 770, 1.35, 12]] as const) {
        const { x, y, z, grown } = place.put(stoneLantern(variant), px, row, { size, tint: "#8d8998", turn: 0.3 });
        toys.light([x, y + 30 * grown, z + flame * size * grown], 230 * grown, "#ffb765", 1.5);
    }
    for (const [px, row] of [[70, 238], [166, 178], [1758, 180], [1862, 246]]) {
        const { x, y, z, grown } = place.on(px, row + 90, 30);
        toys.light([x, y, z], 260 * grown, "#ffb060", 0.9);
    }

    const stems = ["#5f8f52", "#79a35a", "#4f7f55"];
    const haze = ["#476f69", "#557d6d", "#3d6468"];
    for (const [variant, px, row, size] of [[0, 34, 1096, 3.4], [2, 128, 1120, 3.5], [1, -26, 1090, 3.6], [1, 1888, 1110, 3.6], [0, 1806, 1086, 3.3], [2, 1950, 1090, 3.5]] as const) place.put(bambooCane(variant), px, row, { size, tint: stems[(variant + px) % 3] ?? stems[0], other: stems[(variant + 1) % 3], turn: variant * 1.3 + px });
    for (let stem = 0; stem < 44; stem++) {
        const [isLeft, aside] = [stem % 2 === 0, random() ** 1.5];
        const px = isLeft ? 8 + aside * 470 : 1912 - aside * 460;
        const row = between(random, shoreOf(px) + 8, shoreOf(px) + 60);
        if (Math.abs(px - 1450) < 50) continue;
        place.put(bambooCane(3 + (stem % 3)), px, row, { size: (row + 40) / 330, tint: haze[stem % 3], other: haze[(stem + 1) % 3], turn: stem * 2.1 });
    }
    place.strew([(look) => fern(look % 3), bush, (look) => fern((look + 1) % 3)], 52, [0, 740, 1920, 1080], { size: [0.8, 1.7], tints: ["#4f7f46", "#5f8a42", "#3f6f4a"], apart: 50, skip: (px, row) => row < shoreOf(px) + 26 || Math.hypot((px - 352) / 210, (row - 926) / 110) < 1 || Math.hypot((px - 1640) / 150, (row - 900) / 110) < 1 });
};

const [cranePoses, craneStep] = [11, 0.26];
const crane = (pose: number): Mould => model(`fruit crane ${pose}`, (mould) => {
    const turn = -0.35 + pose * craneStep;
    const [ahead, up] = [Math.cos(turn), Math.sin(turn)];
    const head: Vec = [10 + ahead * 9, 0, 49 + up * 5];
    const [white, black] = ["#c3bccb", "#34303f"];
    const throat = [...curve([7, 0, 31], [15, 0, 35], [12 + ahead * 3, 0, 42], 5), ...curve([12 + ahead * 3, 0, 42], [9 + ahead * 4, 0, 48], head, 5).slice(1)];
    sculpt(mould, clay(white), 1.1, [egg(-1, 0, 28, 11, 6, 6.4, 3, spun(-0.3, 1)), ...limb(throat, 3.2, 1.9, 2), egg(...head, 3.4, 2.7, 2.7, 1.4)], [{ skin: clay(black), lumps: [where((x, _, z) => Math.max(36 - z, Math.hypot(x - head[0], z - head[2]) < 3.4 ? 1 : -1))] }, { skin: clay("#c33b34"), lumps: [where((x, _, z) => Math.hypot(x - head[0] + up * 2.2, z - head[2] - ahead * 2.2) - 2.2)] }]);
    for (const side of sides) for (let quill = 0; quill < 3; quill++) mould.within(placed(moved(-9 - quill, side * (2 + quill), 24.4 - quill * 0.6), spun(0.62 + quill * 0.16, 1), spun(side * 0.1)), () => mould.ball(clay(black), -5, 0, 0, 7.4, 1.8, 2.4));
    mould.tube(clay("#4a4654"), [[0, 1.6, 23], [0.4, 1.6, 12], [0, 1.6, 0]], 0.85, 7);
    mould.ball(clay("#4a4654"), 0.4, 1.6, 12, 1.3);
    mould.tube(clay("#4a4654"), [[0, -1.6, 23], [6, -1.6, 15], [-3, -1.6, 13]], 0.8, 7);
    for (const toe of [-0.6, 0, 0.6]) mould.tube(clay("#4a4654"), [[0, 1.6, 0.8], [Math.cos(toe) * 4.6, 1.6 + Math.sin(toe) * 4.6, 0.5]], 0.6, 5);
    mould.tube(gloss("#8d8a62"), [[head[0] + ahead * 2.6, 0, head[2] + up * 2.6], [head[0] + ahead * 12, 0, head[2] + up * 12]], (share) => 1.2 - 0.85 * share, 7);
    mould.within(placed(moved(...head), spun(-turn, 1)), () => eyes(mould, [0, 0, 0.4], [3.4, 2.8, 2.8], 0.9, 0.1, 0.62));
});
const craneAt: Flat = [1262, 903];
const craneOf = (pose: number): Wanted => ({ key: `fruit crane ${pose}`, box: [210, 210, 80], floats: true, build: standing((toys) => toys.put(crane(pose), 0, 0, { size: 2.7, turn: Math.PI - 0.24 }), 0.14) });
let craned = { pose: 1, at: 0 };
const craneToy = (context: Paint, flights: readonly Point[], now: number): boolean => {
    const far = ({ x, y }: Point) => Math.hypot(x - craneAt[0], y - craneAt[1] + 140);
    const look = flights.filter(({ y }) => y < 1000).sort((one, other) => far(one) - far(other))[0];
    const seen = look ? Math.atan2(craneAt[1] - 140 - look.y, craneAt[0] - look.x) : 0.3 + 0.35 * Math.round(Math.sin(now / 2600));
    const pose = clamp((seen < -1.6 ? Math.PI : seen + 0.35) / craneStep, 0, cranePoses - 1);
    if (Math.abs(pose - craned.pose) > 0.7 && Math.abs(now - craned.at) > 45) craned = { pose: craned.pose + Math.sign(pose - craned.pose), at: now };
    return showToy(context, craneOf(craned.pose), ...craneAt, { others: () => Array.from({ length: cranePoses }, (_, pose) => craneOf(pose)) });
};

const lanterns = [[70, 238, 1.5, 0], [166, 178, 1.15, 1], [1758, 180, 1.2, 2], [1862, 246, 1.55, 0]] as const;
const lanternToys = (context: Paint, now: number): void => {
    for (const [x, y, size] of lanterns) drawGlow(context, x, y, 105 * size, "#ff9a4c");
    for (const [place, [x, y, size, variant]] of lanterns.entries()) showToy(context, { key: `fruit lantern ${place}`, box: [120, y + 90, (y + 70) / -2], floats: true, build: standing((toys) => {
        toys.put(paperLantern(variant), 0, 0, { size: size * 1.5, z: -y - 40, tint: ["#dba070", "#c9604a"][place % 2], other: "#4a2f35" });
        toys.loose.tube({ kind: "cloth", colour: "#3a3346" }, [[0, 0, 60 * size - y - 40], [0, 0, 10]], 1.2, 5);
    }, 0.04) }, x, 0, { turn: Math.sin(now / 1300 + x) * 0.04 });
};
const koi: Wanted = { key: "fruit koi", box: [120, 90], floats: true, build: (toys) => toys.facing(0, 0, 0, () => sculpt(toys.loose, gloss("#d9cfd6"), 1.3, [...limb([[-26, 6, 0], [-12, -3, 0], [6, -6, 0], [22, 0, 0]], 3, 8.4, 4), egg(24, 1, 0, 9, 7.4, 7.4), bone([-26, 6, 0], [-38, 1, 0], 2.6, 1, 2), bone([-26, 6, 0], [-37, 15, 0], 2.6, 1, 2), bone([2, -10, 0], [-10, -18, 0], 2.6, 1, 3), bone([12, 4, 6], [2, 13, 9], 2.4, 1, 2)], [{ skin: gloss("#d9612f"), lumps: [where((x, y) => 0.1 - lumps(x / 13 + 3, y / 13 + 1, 2))] }])) };
const koiToy = (context: Paint, now: number): void => {
    const share = ((now / 1000) % 13) / 1.15;
    context.lineWidth = 2;
    for (const [x, late] of [[1084, 0], [1084, 0.3], [1204, 1], [1204, 1.3]]) {
        const grown = (share - late) / 1.7;
        if (grown <= 0 || grown >= 1) continue;
        context.strokeStyle = `rgba(214, 205, 232, ${0.5 * (1 - grown)})`;
        context.beginPath();
        context.ellipse(x, 1000, 8 + 74 * grown, 2 + 15 * grown, 0, 0, whole);
        context.stroke();
    }
    if (share < 1) showToy(context, koi, 1084 + 120 * share, 1000 - 420 * share * (1 - share), { turn: -1 + 2 * share, size: 0.9 });
};
const leafToy = (tone: number): Wanted => flatToy(`fruit leaf ${tone}`, [60, 40], (mould) => mould.sheet({ kind: "clay", colour: ["#6d9a4e", "#8a9f4c", "#55835a"][tone] }, 9, 3, (along, across) => [(along - 0.5) * 44, (across - 0.5) * 11 * Math.sin(Math.PI * along ** 0.7) + 5 * Math.sin(along * Math.PI), Math.abs(across - 0.5) * 6]));
const shards = [22, 15].map((wide) => flatToy(`fruit shard ${wide}`, [44, 36], (mould) => {
    mould.box({ kind: "enamel", colour: "#2f2b36" }, 0, 0, 0, wide, wide * 0.7, 6, 5);
    mould.box(brass, 0, wide * 0.42, 0, wide * 0.9, 4, 7, 2);
}));
const leafToys = (context: Paint, now: number): void => {
    for (let fallen = 0; fallen < 7; fallen++) {
        const share = (now / (11000 + fallen * 900) + fallen * 0.37) % 1;
        context.globalAlpha = Math.min(1, 6 * share, 6 * (1 - share));
        showToy(context, leafToy(fallen % 3), (fallen % 2 ? 1830 - fallen * 46 : 90 + fallen * 46) + Math.sin(now / 900 + fallen) * 46, 110 + share * 860, { turn: Math.sin(now / 620 + fallen * 2) * 1.1, size: 0.7 + 0.1 * (fallen % 4), others: () => [koi] });
    }
    context.globalAlpha = 1;
};
export const drawBang = (context: Paint, x: number, y: number, share: number): boolean => {
    if (!hasToys()) return false;
    blowUp(context, x, y, share, shards, bay.mood, 0.5);
    return true;
};
export const drawBayLife = (context: Paint, flights: readonly Point[], now: number): void => inMood(bay.mood, () => {
    koiToy(context, now);
    bay.hazed(context, craneAt[1], () => craneToy(context, flights, now));
    lanternToys(context, now);
    if (focus.weather !== "rain") leafToys(context, now);
});

const steps = 12;
const radii: { [kind in Kind]: number } = { melon: 80, orange: 58, apple: 56, peach: 54, lime: 46, gold: 38, bomb: 50 };
const drawn = (kind: Kind, isHalf: boolean, step: number): Wanted => {
    const wide = radii[kind] * (isHalf ? 2.4 : kind === "bomb" ? 3.5 : 3);
    return flatToy(`fruit ${kind} ${isHalf} ${step}`, [wide, wide], (mould) => mould.within(placed(spun((step / steps) * whole), sized(radii[kind] / 100)), () => (isHalf && kind !== "bomb" ? halved(kind) : fruits[kind])(mould)));
};
const each = (kind: Kind, isHalf: boolean) => Array.from({ length: steps }, (_, step) => drawn(kind, isHalf, step));
const basket = (Object.keys(radii) as Kind[]).flatMap((kind) => (kind === "bomb" ? each(kind, false) : [...each(kind, false), ...each(kind, true)]));
export const readyFruit = (context: Paint): boolean => keepToys(context, [...basket, ...shards], 1, true);
export const fruitToy = (context: Paint, kind: Kind, isHalf: boolean, x: number, y: number, turn: number): boolean => {
    const share = ((((turn / whole) % 1) + 1) % 1) * steps;
    return showToy(context, drawn(kind, isHalf, Math.round(share) % steps), x, y, { turn: ((share - Math.round(share)) / steps) * whole });
};

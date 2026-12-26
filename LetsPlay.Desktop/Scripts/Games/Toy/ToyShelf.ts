import { mix } from "../Geometry.ts";
import { clay, gloss, pupil, sides } from "./Clay.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { archway, brass, facade, ink, iron, luck, petalled, plank, timber, whole } from "./Props.ts";
import { cream, cutOut, glass, gored, hoop, own, reel, rubber } from "./ToyChest.ts";
import { lettered } from "./WestLand.ts";

const pale = clay(cream);
const gold = gloss("#e5ae3f");
const toyBlue = "#4a86c4";

export const plane = (): Mould =>
    model("shelf plane", (mould) => {
        mould.within(placed(moved(0, 0, 30), spun(Math.PI / 2, 1)), () => mould.lathe(pale, 0, 0, -72, eased([[0, 0], [5, 0], [17, 44], [18, 100], [13, 132], [0, 146]], [0, 4, 40, 24, 16, 0], 6), 40));
        cutOut(mould, own(), softly([[-70, 34], [-46, 40], [-62, 74], [-78, 74]], [3, 10, 5, 5]), 0, 6);
        for (const side of sides) {
            mould.within(placed(moved(0, 0, 26), spun(side * 0.06, 0)), () => mould.slab(own(), [softly([[18, side * 12], [-10, side * 80], [-30, side * 80], [-22, side * 12]], [2, 8, 8, 2])], 0, 5, 2.4));
            mould.within(moved(0, 0, 38), () => mould.slab(own(), [softly([[-52, side * 6], [-66, side * 34], [-78, side * 34], [-72, side * 6]], [2, 5, 5, 2])], 0, 4, 1.8));
            mould.within(placed(moved(6, side * 40, 17), spun(Math.PI / 2, 1)), () => mould.lathe(clay("#8d97a3"), 0, 0, -13, eased([[0, 0], [6, 0], [8, 9], [7.4, 24], [0, 26]], [0, 2, 4, 2, 0]), 22));
            for (let window = 0; window < 6; window++) mould.ball({ kind: "glass", colour: "#2f6283" }, 34 - window * 13, side * 15.6, 36, 3.8, 2.6, 4.2);
        }
        mould.ball({ kind: "glass", colour: "#2f6283" }, 57, 0, 37, 9, 11, 6);
        mould.within(placed(moved(0, 0, 30), spun(Math.PI / 2, 1)), () => mould.lathe(own(), 0, 0, 40, eased([[17, 0], [18.8, 0], [15.8, 9], [13, 9]], 0.6), 40));
    });
export const helicopter = (): Mould =>
    model("shelf copter", (mould) => {
        mould.ball(own(), 16, 0, 40, 32, 21, 23);
        mould.ball({ kind: "glass", colour: "#7fb6cf" }, 27, 0, 44, 24, 18.6, 18);
        mould.tube(own(), [[-8, 0, 46], [-40, 0, 50], [-78, 0, 54]], (share) => 9 - share * 5, 14);
        cutOut(mould, own(), softly([[-84, 50], [-68, 50], [-76, 76], [-90, 76]], 4), 0, 5);
        mould.post(iron, 12, 0, 60, 3.4, 18, 1);
        mould.lathe(brass, 12, 0, 76, eased([[0, 0], [7, 0], [5, 5], [0, 6]], 1), 20);
        for (const turn of [0.16, 0.16 + Math.PI / 2]) mould.within(placed(moved(12, 0, 78), spun(turn)), () => mould.box(clay("#6b7480"), 0, 0, 0, 140, 9, 2.6, 1.2));
        for (const turn of [0.5, 2.07]) mould.within(placed(moved(-82, 5, 62), spun(turn, 1)), () => mould.box(clay("#6b7480"), 0, 0, -1.4, 34, 2.6, 4, 1));
        for (const side of sides) {
            mould.tube(iron, [[-22, side * 19, 8], [38, side * 19, 6], [50, side * 19, 13]], 2.6, 9);
            for (const x of [-4, 28]) mould.tube(iron, [[x, side * 13, 24], [x, side * 19, 8]], 2, 8);
        }
        mould.ball(pale, 6, 20.4, 32, 6, 2, 6);
    });
export const parachute = (): Mould =>
    model("shelf parachute", (mould) => {
        gored(mould, 10, eased([[50, 0], [52, 1], [46, 24], [26, 42], [0, 48]], [0, 2, 18, 18, 0], 5), 0, 0, 66, own({ kind: "cloth" }), { kind: "cloth", colour: cream });
        for (let cord = 0; cord < 10; cord++) { const turn = (cord / 10) * whole; mould.tube(pale, [[Math.cos(turn) * 50, Math.sin(turn) * 50, 67], [Math.cos(turn) * 9, Math.sin(turn) * 9, 27]], 0.8, 5); }
        mould.box(plank, 0, 0, 0, 29, 27, 26, 2);
        for (const z of [0, 21]) mould.box(timber, 0, 0, z, 31, 29, 5, 1.2);
        mould.within(placed(moved(0, 14, 13), spun(0.72, 1)), () => mould.box(timber, 0, 0, -2.4, 32, 2, 4.8, 0.8));
    });
export const airBalloon = (): Mould =>
    model("shelf balloon", (mould) => {
        gored(mould, 12, eased([[12, 0], [22, 12], [44, 50], [44, 74], [24, 100], [0, 106]], [0, 4, 30, 24, 20, 0], 6), 0, 0, 42, own(), pale);
        mould.lathe(brass, 0, 0, 39, eased([[10, 0], [13.6, 0], [13.6, 5], [10, 5]], 1), 30);
        for (let cord = 0; cord < 6; cord++) { const turn = (cord / 6) * whole + 0.3; mould.tube(timber, [[Math.cos(turn) * 12, Math.sin(turn) * 12, 42], [Math.cos(turn) * 11, Math.sin(turn) * 11, 19]], 0.8, 5); }
        mould.lathe({ kind: "wood", colour: "#b07b45" }, 0, 0, 0, eased([[0, 0], [11, 0], [13.6, 18], [11, 18], [10, 4], [0, 4]], [0, 3, 1.4, 1, 2, 0]), 26);
        for (const z of [6, 11.6, 17]) mould.lathe({ kind: "wood", colour: "#8a5a30" }, 0, 0, z, eased([[11, 0], [13.6 + z * 0.06, 1], [11, 2.4]], 0.6), 26);
        mould.ball({ kind: "glow", colour: "#ffb84a", glow: 0.6 }, 0, 0, 30, 3, 3, 6);
    });
export const satelliteToy = (): Mould =>
    model("shelf satellite", (mould) => {
        mould.box({ kind: "metal", colour: "#e0b045" }, 0, 0, 14, 40, 28, 34, 5);
        mould.box(iron, 0, 0, 27, 150, 5, 5, 2);
        for (const side of sides) {
            mould.within(placed(moved(side * 52, 0, 30), spun(-0.4, 0)), () => { mould.box(pale, 0, 0, -18, 54, 5, 36, 2); for (let cell = 0; cell < 6; cell++) mould.box(gloss(cell % 2 ? "#356bb0" : "#4480c8"), ((cell % 3) - 1) * 16.6, 2.4, cell < 3 ? -16 : 1, 15, 2.6, 15.6, 1); });
        }
        mould.within(placed(moved(0, 6, 48), spun(-0.7, 0), spun(0.2, 1)), () => { mould.lathe(pale, 0, 0, 4, eased([[0, 0], [12, 4], [21, 13], [19, 14], [0, 4]], [0, 4, 1, 1, 0], 4), 34); mould.tube(iron, [[0, 0, 4], [0, 0, 20]], 1.4, 7); mould.ball(gloss("#d2483e"), 0, 0, 21, 3.4); });
        mould.tube(iron, [[-10, 0, 14], [-10, 0, -2]], 1.6, 7);
    });
export const robotToy = (): Mould =>
    model("shelf robot", (mould) => {
        const steel = gloss("#8f99a6");
        for (const side of sides) {
            mould.box(own(), side * 13, 4, 0, 19, 26, 9, 4);
            mould.post(steel, side * 13, 0, 8, 6, 16, 1);
            mould.tube(steel, curve([side * 27, 0, 58], [side * 42, 0, 56], [side * 41, 5, 36], 7), 4.4, 12);
            mould.ball(own(), side * 41, 6, 29, 8, 8, 8);
            mould.ball(own(), side * 27, 0, 58, 7.4);
            reel(mould, pale, side * 9.4, 17, 88, 7.4, 4);
            mould.ball(pupil, side * 9.4, 20, 88, 3.6, 2.4, 3.8);
            mould.within(placed(moved(side * 22, 0, 87), spun((side * Math.PI) / 2, 1)), () => mould.lathe(brass, 0, 0, 0, eased([[0, 0], [6.4, 0], [5, 6], [0, 7]], 1.2), 18));
        }
        mould.box(own(), 0, 0, 22, 52, 34, 46, 8);
        mould.box(own(), 0, 0, 72, 42, 32, 32, 8);
        mould.box(pale, 0, 16, 33, 34, 4, 24, 3);
        for (const [place, tone] of ["#6dae55", "#e5ae3f", "#d2483e"].entries()) mould.ball(gloss(tone), (place - 1) * 10, 18.4, 49, 3.6, 2.4, 3.6);
        for (let bar = 0; bar < 4; bar++) mould.box(ink, 0, 18, 36 + bar * 2.6, 22, 1.2, 1.2, 0.4);
        mould.box(ink, 0, 16.4, 76, 17, 1.6, 3.4, 1);
        mould.tube(iron, [[0, 0, 102], [0, 0, 114]], 1.8, 8);
        mould.ball(gold, 0, 0, 117, 5.4);
    });

export const campFire = (): Mould =>
    model("shelf fire", (mould) => {
        for (let stone = 0; stone < 11; stone++) mould.blob({ kind: "stone", colour: stone % 3 ? "#8d8a8c" : "#a59d95" }, Math.cos((stone / 11) * whole) * 36, Math.sin((stone / 11) * whole) * 29, 5, 9.4, 8, 7.6, 0.24, stone * 3, 1.3, 16);
        for (let log = 0; log < 5; log++) { const turn = log * 1.257 + 0.5; mould.tube(log % 2 ? timber : { kind: "wood", colour: "#8a5a34" }, [[Math.cos(turn) * 27, Math.sin(turn) * 22, 5], [Math.cos(turn) * -4, Math.sin(turn) * -4, 25]], 5, 12); }
        for (const [x, y, high, reach, tone, glow] of [[0, 0, 56, 17, "#e2521a", 0.16], [-13, 4, 36, 10, "#e2521a", 0.16], [13, 3, 40, 11, "#ea6a1e", 0.16], [1, 11, 38, 11, "#f7a427", 0.24], [-5, 14, 22, 6, "#ffd65c", 0.34]] as const) mould.lathe({ kind: "glow", colour: tone, glow }, x, y, 12, eased([[0, 0], [reach, high * 0.24], [reach * 0.44, high * 0.68], [0, high]], [0, reach * 0.8, reach, 0], 5), 20);
    });
export const pyramid = (): Mould =>
    model("shelf pyramid", (mould) => {
        const [courses, wide, high] = [12, 150, 92];
        for (let course = 0; course < courses; course++) {
            const [far, tall] = [wide * (1 - course / courses), high / courses];
            for (const [turn, tone] of [[0, "#d3a558"], [Math.PI / 2, "#c4954a"]] as const) mould.within(spun(turn), () => { for (let block = 0, count = Math.max(1, Math.round(far / 21)); block < count; block++) mould.box({ kind: "stone", colour: luck(course * 9 + block, 4) > 0.5 ? tone : turn ? "#b98a42" : "#ddb36a" }, ((block + 0.5) / count - 0.5) * far, 0, course * tall, far / count - 0.7, far, tall + (turn ? -0.3 : 0.4), 1.1); });
        }
        facade(mould, 0, wide / 2 - 4, 0, () => { mould.slab({ kind: "stone", colour: "#e4bd78" }, [archway(30, 32)], 0, 9, 2); mould.slab(clay("#4a3526"), [archway(17, 24)], 6, 4, 1); });
    });
export const castleTower = (): Mould =>
    model("shelf tower", (mould) => {
        const stone: Skin = { kind: "stone", colour: "#b3a996" };
        mould.lathe(stone, 0, 0, 0, eased([[0, 0], [36, 0], [33, 10], [31, 104], [40, 116], [40, 132], [0, 132]], [0, 2, 6, 6, 4, 1, 0]), 40);
        for (let merlon = 0; merlon < 10; merlon++) mould.within(placed(spun((merlon / 10) * whole + 0.16), moved(37, 0, 131)), () => mould.box(stone, 0, 0, 0, 8, 13, 12, 2));
        for (let brick = 0; brick < 26; brick++) { const [turn, z] = [brick * 2.4, 10 + ((brick * 37) % 90)]; mould.within(placed(spun(turn), moved(32.4 - z * 0.012, 0, z)), () => mould.box({ kind: "stone", colour: brick % 2 ? "#9b907e" : "#c6bda9" }, 0, 0, 0, 3, 14, 7, 1.4)); }
        mould.lathe(own({ kind: "painted" }), 0, 0, 141, eased([[0, 0], [39, 0], [20, 36], [0, 74]], [0, 2, 40, 0], 6), 40);
        for (let row = 1; row < 5; row++) mould.lathe(own({ kind: "painted", colour: "#dcdcdc" }), 0, 0, 141, eased([[mix(38, 6, row / 5) - 2, row * 11.4 - 3], [mix(39.6, 7, row / 5), row * 11.4 - 4], [mix(38, 6, row / 5) - 3, row * 11.4 + 1.6]], 0.8), 40);
        mould.tube(brass, [[0, 0, 212], [0, 0, 226]], 1.6, 7);
        mould.ball(brass, 0, 0, 227, 4.4);
        facade(mould, 0, 31, 0, () => { mould.slab({ kind: "stone", colour: "#8d8271" }, [archway(31, 44)], -3, 7, 2); mould.slab(timber, [archway(22, 38)], 0, 6, 1.4); mould.ball(brass, 6, -17, 6.6, 2); });
        facade(mould, 0, 30, 72, () => { mould.slab({ kind: "stone", colour: "#8d8271" }, [archway(21, 30)], -3, 7, 1.6); mould.slab({ kind: "glow", colour: "#ffd27a", glow: 0.3 }, [archway(13, 24)], 1, 5, 1); });
    });
export const cloth = (emblem: boolean): Mould =>
    model(`shelf banner${emblem}`, (mould) => {
        mould.tube(brass, [[-38, 3, 116], [38, 3, 116]], 3, 10);
        for (const side of sides) mould.ball(brass, side * 40, 3, 116, 5);
        mould.sheet(own({ kind: "cloth" }), 33, 30, (across, down) => [(across - 0.5) * 64, 5 + Math.sin(across * 11 + down * 2) * (0.6 + down * 2.4), 116 - down * (112 - 26 * (1 - Math.abs(across * 2 - 1)))], -1);
        mould.sheet(gold, 33, 3, (across, down) => [(across - 0.5) * 64, 6 + Math.sin(across * 11 + 0.2) * 0.9, 108 - down * 5], -1);
        if (emblem) facade(mould, 0, 8, 62, () => { mould.slab(gold, [[[-17, 9], [-20, -13], [-9, -3], [0, -17], [9, -3], [20, -13], [17, 9]]], 0, 4, 1.6); for (const x of [-20, 0, 20]) mould.ball(gold, x, x ? -14 : -18, 2.4, 3.2); });
    });
export const cauldron = (): Mould =>
    model("shelf cauldron", (mould) => {
        const pot = gloss("#3d3b45");
        for (let foot = 0; foot < 3; foot++) { const turn = foot * 2.094 + 0.5; mould.tube(pot, [[Math.cos(turn) * 24, Math.sin(turn) * 24, 16], [Math.cos(turn) * 33, Math.sin(turn) * 33, 0]], 4.4, 10); }
        mould.lathe(pot, 0, 0, 6, eased([[0, 0], [22, 2], [43, 26], [34, 52], [40, 56], [40, 62], [31, 62], [30, 54], [0, 54]], [0, 14, 22, 5, 2, 2, 2, 2, 0], 5), 48);
        mould.lathe(own({ glow: 0.05 }), 0, 0, 63, eased([[0, 0], [31, 0]], 0), 40);
        for (const [x, y, z, reach] of [[-14, 6, 66, 10], [6, -8, 68, 13], [16, 11, 65, 8], [-2, 15, 65, 6], [-20, -8, 64, 7], [9, 4, 81, 5], [-8, 0, 84, 3.6]]) mould.ball(own({ glow: 0.08 }), x, y, z, reach);
        for (const side of sides) hoop(mould, pot, side * 41, 0, 44, 8, 2.2, 20);
        mould.tube(pot, [[-42, 0, 44], [-37, 0, 50]], 3, 8);
    });
export const witchHat = (): Mould =>
    model("shelf witch", (mould) => {
        const felt: Skin = { kind: "felt", colour: "#443f55" };
        mould.sheet(felt, 49, 7, (across, down) => { const turn = across * whole; return [Math.cos(turn) * (20 + down * 34), Math.sin(turn) * (18 + down * 26), 4 + Math.sin(turn * 2 + 0.7) * 4 * down * down]; });
        mould.sheet(felt, 49, 3, (across, down) => { const turn = across * whole; return [Math.cos(turn) * (20 + down * 34), Math.sin(turn) * (18 + down * 26), 1.6 + Math.sin(turn * 2 + 0.7) * 4 * down * down]; }, -1);
        const way = curve([0, 0, 4], [-3, 0, 58], [20, 0, 84], 14);
        mould.tube(felt, way, (share) => 27 * (1 - share) ** 0.8 + 1.6, 34);
        mould.tube(own({ kind: "cloth" }), way.slice(2, 5), (share) => 25.8 - share * 4, 34);
        mould.box(gold, 0, 24.6, 13, 17, 4, 16, 2);
        mould.box(own({ kind: "cloth", colour: "#d8d8d8" }), 0, 26, 17, 9, 3, 8, 1);
    });
export const partyHat = (): Mould =>
    model("shelf party", (mould) => {
        mould.lathe(own({ kind: "paper" }), 0, 0, 0, eased([[0, 0], [30, 0], [0, 80]], [0, 1, 0]), 44);
        mould.lathe(gold, 0, 0, 0, eased([[28, 0], [32, 0], [30, 7], [26, 7]], 1.6), 44);
        for (let dot = 0; dot < 16; dot++) { const [turn, up] = [dot * 2.4, 14 + ((dot * 23) % 50)]; const reach = 30 * (1 - up / 80); mould.ball(pale, Math.cos(turn) * reach, Math.sin(turn) * reach, up, 3.6, 3.6, 3.6); }
        for (let tuft = 0; tuft < 12; tuft++) mould.ball({ kind: "cotton", colour: "#f0c04c" }, Math.cos(tuft * 2.4) * 5, Math.sin(tuft * 2.4) * 5, 80 + (tuft % 4) * 2.4, 5);
    });

const wheels = (mould: Mould, spots: readonly Flat[], reach: number, wide: number, hub: Skin): void => { for (const [x, y] of spots) reel(mould, rubber, x, y, reach, reach, wide, hub); };
export const scooter = (): Mould =>
    model("shelf scooter", (mould) => {
        wheels(mould, [[-40, 0], [46, 0]], 14, 9, gloss("#cfd4d8"));
        for (const side of sides) mould.within(sized(1, side, 1), () => cutOut(mould, own(), softly([[-62, 22], [-54, 48], [-16, 48], [-6, 24], [-24, 16]], 9), 6, 8, 3));
        mould.box(own(), 6, 0, 12, 52, 22, 7, 3);
        mould.within(placed(moved(33, 0, 14), spun(-0.24, 1)), () => mould.box(own(), 0, 0, 0, 8, 25, 60, 4));
        mould.box(clay("#4a3a38"), -34, 0, 47, 50, 20, 9, 4);
        mould.tube(iron, [[46, 0, 16], [30, 0, 76]], 2.6, 9);
        mould.tube(rubber, [[24, -19, 82], [30, 0, 80], [24, 19, 82]], 2.8, 9);
        mould.within(placed(moved(34, 0, 71), spun(Math.PI / 2, 1)), () => { mould.lathe(own(), 0, 0, 0, eased([[0, -5], [8, -3], [9, 6], [0, 7]], [0, 3, 1, 0]), 24); mould.lathe({ kind: "glow", colour: "#ffe7a6", glow: 0.35 }, 0, 0, 6, eased([[0, 0], [7, 0], [5, 2], [0, 2.4]], 0.6), 22); });
        cutOut(mould, own(), softly([[34, 22], [44, 36], [62, 26], [60, 20]], 6), 0, 15, 3);
        mould.box(gloss("#d2483e"), -63, 0, 34, 4, 8, 7, 1.4);
    });
export const toaster = (): Mould =>
    model("shelf toaster", (mould) => {
        mould.box(iron, 0, 0, 0, 80, 40, 6, 2);
        mould.box(own(), 0, 0, 4, 86, 46, 52, 13);
        mould.box(iron, 0, 0, 55, 60, 28, 2.4, 1);
        for (const y of [-7, 7]) cutOut(mould, { kind: "clay", colour: y > 0 ? "#c98a48" : "#b87a3c" }, softly([[-23, 46], [-23, 72], [-28, 80], [-20, 88], [20, 88], [28, 80], [23, 72], [23, 46]], 5), y, 8, 2.4);
        cutOut(mould, clay("#efd096"), softly([[-18, 50], [-18, 72], [-22, 79], [-17, 83.6], [17, 83.6], [22, 79], [18, 72], [18, 50]], 4), 9.6, 4, 1);
        mould.box(clay(cream), 0, 23, 20, 52, 2.4, 4, 1.2);
        mould.box(ink, 44, 0, 14, 3, 6, 34, 1);
        mould.box(ink, 48, 0, 36, 9, 15, 6, 2.4);
        mould.ball(gold, 30, 22.6, 36, 4.4, 3, 4.4);
    });
export const wheelBig = (): Mould =>
    model("shelf ferris", (mould) => {
        const white = gloss("#f0e6d2");
        for (const y of [-9, 9]) {
            hoop(mould, white, 0, y, 128, 88, 2.8, 64);
            hoop(mould, white, 0, y, 128, 62, 1.6, 48);
            for (let spoke = 0; spoke < 8; spoke++) mould.tube(white, [[0, y, 128], [Math.cos((spoke / 8) * whole) * 88, y, 128 + Math.sin((spoke / 8) * whole) * 88]], 1.7, 7);
            for (const side of sides) mould.tube(clay("#5e6d8c"), [[side * 52, y * 2.2, 0], [side * 3, y * 1.5, 128]], 4.4, 10);
        }
        mould.within(placed(moved(0, 0, 128), spun(-Math.PI / 2, 0)), () => mould.lathe(gold, 0, 0, -17, eased([[0, 0], [11, 0], [13, 6], [13, 28], [11, 34], [0, 34]], 2), 26));
        for (let cabin = 0; cabin < 8; cabin++) {
            const [x, z] = [Math.cos((cabin / 8) * whole) * 88, 128 + Math.sin((cabin / 8) * whole) * 88];
            const tone = gloss(["#d2503f", "#4a86c4", "#e5ae3f", "#64a854", "#9166b4"][cabin % 5]);
            mould.box(tone, x, 0, z - 24, 27, 22, 15, 5);
            mould.box(pale, x, 0, z - 11, 23, 18, 8, 2);
            mould.lathe(tone, x, 0, z - 5, eased([[0, 0], [17, 0], [8, 8], [0, 10]], [0, 1, 4, 0]), 24);
        }
        for (let bulb = 0; bulb < 24; bulb++) mould.ball({ kind: "glow", colour: "#ffe08a", glow: 0.5 }, Math.cos((bulb / 24) * whole) * 88, 13, 128 + Math.sin((bulb / 24) * whole) * 88, 2.6);
        mould.box(plank, 0, 0, -2, 128, 52, 7, 3);
    });
export const pinwheel = (): Mould =>
    model("shelf pinwheel", (mould) => {
        mould.tube({ kind: "wood", colour: "#c69a5e" }, [[0, -2, 0], [0, -2, 92]], 2.6, 9);
        facade(mould, 0, 3, 92, () => { for (let blade = 0; blade < 4; blade++) mould.within(spun((blade / 4) * whole + 0.3), () => { mould.sheet(blade % 2 ? { kind: "paper", colour: cream } : own({ kind: "paper" }), 12, 12, (across, down) => { const [out, side] = [down, across * down]; return [out * 40 - side * 4, side * 38, 2 + Math.sin(across * Math.PI * 0.9) * 13 * down]; }); mould.sheet(blade % 2 ? own({ kind: "paper", colour: "#d9d9d9" }) : { kind: "paper", colour: "#d9c7a4" }, 8, 8, (across, down) => [down * 40 * (1 - across * 0.72), 4 + across * down * 12, 12 * down * (1 - across) + 4]); }); mould.ball(gold, 0, 0, 10, 5.6, 5.6, 4); });
    });
export const teddy = (): Mould =>
    model("shelf teddy", (mould) => {
        const [fur, light] = [own({ kind: "felt" }), { kind: "felt", colour: "#f1dcb8" } as const];
        mould.blob(fur, 0, 0, 31, 24, 19, 27, 0.04, 2, 2, 40);
        mould.blob(light, 0, 9.4, 30, 16, 12, 18.6, 0.03, 3, 2, 30);
        mould.blob(fur, 0, 0, 74, 25, 21, 21.6, 0.04, 4, 2, 40);
        mould.ball(light, 0, 17, 68, 11, 9, 8.6);
        mould.ball(pupil, 0, 25.4, 72, 4, 2.6, 3);
        mould.tube(pupil, curve([-4.6, 25, 65], [0, 27, 61.6], [4.6, 25, 65], 7), 0.9, 6);
        for (const side of sides) {
            mould.blob(fur, side * 20, -2, 92, 9.4, 6, 9.4, 0.04, 5, 2, 24);
            mould.ball(light, side * 20, 2.6, 91.6, 5.6, 3, 5.6);
            mould.blob(fur, side * 27, 7, 42, 8.6, 9, 15, 0.04, 6, 2, 26);
            mould.blob(fur, side * 20, 20, 10.4, 11.4, 13, 10.4, 0.04, 7, 2, 28);
            mould.ball(light, side * 20, 31, 10.4, 7, 3, 6.6);
            mould.ball(pupil, side * 9, 19, 78.4, 2.7, 1.8, 3);
        }
        cutOut(mould, gloss("#c9473c"), softly([[0, 52], [-13, 59], [-13, 45]], 2.4), 18, 5, 2);
        cutOut(mould, gloss("#c9473c"), softly([[0, 52], [13, 59], [13, 45]], 2.4), 18, 5, 2);
        mould.ball(gloss("#a93a32"), 0, 21, 52, 4, 3, 4);
    });
export const letterBlocks = (): Mould =>
    model("shelf blocks", (mould) => {
        for (const [word, x, y, z, turn, tone] of [["A", -23, 0, 0, 0.1, "#d2503f"], ["O", 24, 2, 0, -0.14, toyBlue], ["H", 2, 0, 41, 0.2, "#64a854"]] as const)
            mould.within(placed(moved(x, y, z), spun(turn)), () => {
                mould.box(gloss(tone), 0, 0, 0, 41, 41, 41, 4);
                mould.box({ kind: "wood", colour: "#efd9ac" }, 0, 19, 5, 31, 4, 31, 3);
                facade(mould, 0, 21.6, 20.6, () => lettered(mould, gloss(tone), word, 0, 0, 20, 2.6));
                for (const side of sides) mould.box({ kind: "wood", colour: "#efd9ac" }, side * 19, 0, 5, 4, 31, 31, 3);
            });
    });
export const toyDrum = (): Mould =>
    model("shelf drum", (mould) => {
        mould.lathe(own(), 0, 0, 0, eased([[0, 0], [38, 0], [38, 50], [0, 50]], 1), 48);
        for (const z of [0, 44]) mould.lathe(gold, 0, 0, z, eased([[36, 0], [41, 0], [41, 9], [36, 9]], 1.8), 48);
        mould.lathe({ kind: "paper", colour: "#f7ecd3" }, 0, 0, 50, eased([[0, 1], [37, 1], [38, 0]], 0.6), 44);
        for (let cord = 0; cord < 14; cord++) { const at = (place: number, z: number): Vec => [Math.cos((place / 14) * whole) * 39, Math.sin((place / 14) * whole) * 39, z]; mould.tube(pale, [at(cord, 9), at(cord + 0.5, 44)], 1.3, 6); mould.tube(pale, [at(cord + 0.5, 44), at(cord + 1, 9)], 1.3, 6); }
        for (const [from, to] of [[[-38, 8, 70], [18, 6, 55]], [[38, 14, 72], [-14, 16, 55]]] as readonly (readonly [Vec, Vec])[]) { mould.tube(plank, [from, to], 2, 9); mould.ball(plank, ...to, 4); }
    });
export const spiderToy = (): Mould =>
    model("shelf spider", (mould) => {
        const fur: Skin = { kind: "felt", colour: "#4a4358" };
        mould.tube(pale, [[0, 0, 60], [0, 0, 132]], 0.9, 6);
        mould.blob(fur, 0, -4, 40, 25, 21, 23, 0.06, 3, 2.4, 36);
        mould.blob(fur, 0, 13, 24, 15, 13, 13, 0.05, 5, 2.4, 28);
        cutOut(mould, gloss("#9b72bd"), softly([[0, 56], [-8, 47], [0, 38], [8, 47]], 2), 17, 4, 1.6);
        for (const side of sides) {
            mould.ball(pale, side * 6, 24, 27, 4.6, 3, 5.4);
            mould.ball(pupil, side * 5.6, 26.4, 26, 2.4, 1.6, 2.8);
            for (let leg = 0; leg < 4; leg++) mould.tube(fur, curve([side * 12, 8 - leg * 4, 28 + leg * 3], [side * (38 + leg * 3), 10 - leg * 6, 62 - leg * 11 + 10], [side * (43 + leg * 4), 12 - leg * 5, 6 + leg * 7], 9), (share) => 3.4 - share * 1.8, 8);
        }
    });
export const noteToy = (): Mould =>
    model("shelf note", (mould) => {
        for (const x of [-22, 22]) {
            mould.within(placed(moved(x - 8, 0, 13 + (x > 0 ? 6 : 0)), spun(-0.4, 1)), () => mould.ball(own(), 0, 0, 0, 13, 7, 10));
            mould.box(own(), x + 3, 0, 14 + (x > 0 ? 6 : 0), 6, 8, 60, 2);
        }
        cutOut(mould, own(), softly([[-22, 72], [28, 80], [28, 64], [-22, 56]], 2), 0, 9, 2.4);
    });
export const backpack = (): Mould =>
    model("shelf pack", (mould) => {
        mould.box(own({ kind: "cloth" }), 0, 0, 0, 62, 34, 78, 15);
        mould.within(placed(moved(0, 3, 58), spun(0.12, 0)), () => mould.box(own({ kind: "cloth", colour: "#e4e4e4" }), 0, 0, 0, 66, 38, 25, 11));
        mould.box(own({ kind: "cloth", colour: "#d6d6d6" }), 0, 17, 6, 40, 14, 32, 6);
        for (const side of sides) { mould.box(own({ kind: "cloth", colour: "#d6d6d6" }), side * 34, 2, 6, 15, 24, 31, 6); mould.box(clay("#6b4a32"), side * 16, 20.6, 44, 5, 5, 26, 1.6); mould.box(brass, side * 16, 23, 48, 8, 3, 7, 1.4); }
        mould.box(clay("#6b4a32"), 0, 24, 28, 9, 3, 11, 1.4);
        mould.box(brass, 0, 25.4, 30, 5, 2.4, 5, 1);
        mould.tube(clay("#6b4a32"), curve([-10, 0, 80], [0, 0, 100], [10, 0, 80], 9), 2.8, 9);
        mould.within(placed(moved(0, -2, 86), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "felt", colour: "#d9b26c" }, 0, 0, -32, eased([[0, 0], [9, 0], [9, 64], [0, 64]], 2), 24));
        for (const side of sides) mould.within(placed(moved(side * 20, -2, 86), spun(Math.PI / 2, 1)), () => mould.lathe(clay("#6b4a32"), 0, 0, -2, eased([[8, 0], [10, 0], [10, 4], [8, 4]], 0.8), 24));
    });
export const toyTrain = (): Mould =>
    model("shelf train", (mould) => {
        wheels(mould, [[26, 14], [48, 14], [72, 14], [-74, 14], [-30, 14]], 11, 6, pale);
        mould.box(timber, 48, 0, 10, 68, 26, 7, 2);
        mould.within(placed(moved(42, 0, 30), spun(Math.PI / 2, 1)), () => { mould.lathe(own(), 0, 0, 0, eased([[0, 0], [14, 0], [14, 40], [0, 40]], [0, 2, 3, 0]), 32); mould.lathe(gold, 0, 0, 38, eased([[0, 0], [15.4, 0], [15.4, 4], [0, 4]], 1), 32); });
        mould.box(own(), 27, 0, 16, 26, 29, 42, 4);
        mould.box(glass, 27, 14, 38, 14, 2, 13, 3);
        mould.box(ink, 27, 0, 57, 34, 34, 5, 2.4);
        mould.lathe(ink, 68, 0, 42, eased([[0, 0], [5, 0], [5.6, 12], [9, 19], [0, 20]], [0, 1, 2, 1, 0]), 22);
        mould.ball(gold, 52, 0, 45, 5, 5, 6);
        cutOut(mould, gold, [[82, 6], [94, 6], [82, 22]], 0, 24, 2);
        mould.tube(iron, [[14, 0, 13], [-16, 0, 13]], 2, 8);
        mould.box(gloss("#e5ae3f"), -52, 0, 12, 66, 29, 8, 3);
        for (const side of sides) { mould.box(gloss("#e5ae3f"), -52, side * 13, 16, 66, 4, 18, 2); mould.box(gloss("#e5ae3f"), -52 + side * 31, 0, 16, 4, 29, 18, 2); }
        for (const [x, y, z, tone] of [[-70, 2, 36, "#d2503f"], [-52, -3, 39, toyBlue], [-34, 2, 36, "#64a854"], [-60, 9, 34, "#9166b4"], [-43, 9, 35, "#ee8f3a"]] as const) mould.ball(gloss(tone), x, y, z, 10);
    });
export const kiteToy = (): Mould =>
    model("shelf kite", (mould) => {
        const [top, low, left, right]: Flat[] = [[0, 150], [0, 56], [-36, 112], [36, 112]];
        for (const [one, other, third, tint] of [[top, left, [0, 112], 0], [top, right, [0, 112], 1], [low, left, [0, 112], 1], [low, right, [0, 112], 0]] as const) cutOut(mould, own({ kind: "cloth", colour: tint ? "#ffffff" : "#c4c4c4" }), [one, other, third], 0, 4, 1);
        for (const [from, to] of [[top, low], [left, right]]) mould.tube(plank, [[from[0], 3.4, from[1]], [to[0], 3.4, to[1]]], 1.7, 7);
        const tail = Array.from({ length: 16 }, (_, step): Vec => [Math.sin(step * 0.72) * 8, 0, 56 - step * 3.6]);
        mould.tube(pale, tail, 1.2, 6);
        for (const [place, tone] of [[4, "#e5ae3f"], [9, toyBlue], [14, "#d2503f"]] as const) { const [x, , z] = tail[place]; for (const side of sides) cutOut(mould, clay(tone), [[x, z], [x + side * 13, z + 7], [x + side * 13, z - 7]], 2, 4, 1.4); }
    });
export const popcornTub = (): Mould =>
    model("shelf popcorn", (mould) => {
        gored(mould, 16, eased([[0, 0], [26, 0], [37, 78], [33, 78], [32, 70], [0, 70]], [0, 2, 1, 1, 1, 0]), 0, 0, 0, own({ kind: "paper" }), { kind: "paper", colour: cream });
        for (let kernel = 0; kernel < 46; kernel++) { const [turn, far] = [kernel * 2.4, Math.sqrt((kernel + 0.4) / 46)]; mould.blob({ kind: "cotton", colour: kernel % 4 ? "#fbefcf" : "#f1cd7c" }, Math.cos(turn) * far * 36, Math.sin(turn) * far * 34, 78 + 24 * (1 - far * far) + (kernel % 3), 8, 7.6, 7, 0.5, kernel * 2.3, 1.9, 12); }
    });
export const surfBoard = (): Mould =>
    model("shelf surf", (mould) => {
        const outline = (grown: number) => Array.from({ length: 40 }, (_, step): Flat => { const turn = (step / 40) * whole; const up = Math.sin(turn); return [Math.cos(turn) * (25 + grown) * (1 - 0.12 * up), 94 + up * (92 + grown)]; });
        mould.within(spun(0.1, 0), () => {
            cutOut(mould, own(), outline(0), 0, 9, 4);
            cutOut(mould, pale, softly([[-3.4, 6], [-3.4, 182], [3.4, 182], [3.4, 6]], 2), 4, 4, 1);
            for (const [z, tone] of [[118, cream], [104, "#e5ae3f"]] as const) mould.box(clay(tone), 0, 4.4, z, 48, 2.6, 6, 1);
        });
        mould.blob({ kind: "sand", colour: "#e2c68c" }, 0, 2, 0, 34, 22, 9, 0.16, 3, 1.4, 26);
    });
export const cactusBloom = (): Mould =>
    model("shelf cactus", (mould) => {
        const flesh: Skin = clay("#5f9d58");
        const arms: Vec[][] = [[[0, 0, 0], [0, 0, 60], [0, 0, 116]], [[0, 0, 44], ...curve([-10, 0, 44], [-36, 0, 42], [-35, 0, 82], 7)], [[0, 0, 56], ...curve([10, 0, 56], [35, 0, 54], [34, 0, 92], 7)]];
        for (const [place, way] of arms.entries()) {
            const reach = place ? 10 : 15;
            mould.tube(flesh, way, reach, 26);
            for (let rib = 0; rib < 7; rib++) { const turn = (rib / 7) * whole; mould.tube(clay("#78b56a"), way.slice(place ? 4 : 0).map(([x, y, z]): Vec => [x + Math.cos(turn) * reach * 0.94, y + Math.sin(turn) * reach * 0.94, z]), 1.6, 6); }
            const [x, y, z] = way[way.length - 1];
            mould.within(moved(x, y, z + reach * 0.8), () => { petalled(mould, own({ kind: "clay" }), 7, 7, 3, 7, 5, 2.6, 0.5); mould.ball(gold, 0, 0, 5, 4.4, 4.4, 3.4); });
        }
        mould.within(moved(11, 11, 84), () => { petalled(mould, own({ kind: "clay" }), 6, 5, 2, 5, 3.6, 2, 0.5); mould.ball(gold, 0, 0, 3.4, 3); });
    });
export const seaBuoy = (): Mould =>
    model("shelf buoy", (mould) => {
        mould.lathe(own(), 0, 0, -6, eased([[0, 0], [30, 0], [34, 12], [30, 22], [0, 22]], [0, 5, 6, 5, 0]), 44);
        gored(mould, 1, eased([[22, 0], [12.6, 40]], 0), 0, 0, 14, own(), own());
        for (const [low, high] of [[24, 34], [44, 52]]) mould.lathe(pale, 0, 0, 0, [[22.6 - (low - 14) * 0.235, low, 1, 0.2], [22.6 - (high - 14) * 0.235, high, 1, 0.2]], 40);
        mould.lathe(iron, 0, 0, 52, eased([[0, 0], [13, 0], [11, 5], [0, 5]], 1), 28);
        mould.ball(gold, 0, 0, 65, 10);
        mould.ball({ kind: "glow", colour: "#ffe08a", glow: 0.5 }, 0, 3, 67, 6);
    });
export const beachBall = (): Mould => model("shelf ball", (mould) => mould.within(placed(moved(0, 0, 35), spun(0.5, 1), spun(-0.4, 0)), () => { gored(mould, 6, Array.from({ length: 17 }, (_, step) => { const rise = (step / 16 - 0.5) * Math.PI; return [Math.cos(rise) * 35, Math.sin(rise) * 35, Math.cos(rise), Math.sin(rise)] as const; }), 0, 0, 0, own(), pale); mould.ball(gold, 0, 0, 34, 6, 6, 2); }));
export const flowerVase = (): Mould =>
    model("shelf vase", (mould) => {
        mould.lathe(own(), 0, 0, 0, eased([[0, 0], [13, 0], [23, 22], [9, 44], [12, 51], [9, 51], [7, 44], [0, 44]], [0, 2, 16, 8, 1, 1, 2, 0], 5), 40);
        mould.lathe(pale, 0, 0, 0, eased([[21, 17], [23.4, 22], [21.4, 27]], 3), 40);
        for (const [x, y, z, tone] of [[-19, 2, 78, "#ee9ab4"], [2, 6, 92, "#eab33e"], [21, 1, 80, "#f3ead8"], [8, 12, 70, "#d9604c"]] as const) {
            mould.tube(clay("#5f9450"), curve([0, 0, 44], [x * 0.3, y, 62], [x, y, z - 2], 7), 1.5, 7);
            mould.within(placed(moved(x, y, z), spun(-0.9, 0), spun(x * 0.02, 1)), () => { petalled(mould, clay(tone), 7, 8, 0, 6.4, 4.4, 1.8, 0.12); mould.ball(gold, 0, 0, 1.4, 5, 5, 3); });
        }
        for (const [x, z, turn] of [[-13, 58, -0.8], [15, 60, 0.7]]) mould.within(placed(moved(x, 2, z), spun(turn, 1)), () => mould.ball({ kind: "foliage", colour: "#6aa352" }, 0, 0, 6, 4, 2, 12));
    });
export const threeBalloons = (): Mould =>
    model("shelf balloons", (mould) => {
        for (const [x, y, z, reach, tone] of [[-25, -4, 134, 21, toyBlue], [25, -8, 138, 21, "#e5ae3f"], [0, 8, 160, 24, "#d2503f"]] as const) {
            mould.lathe(gloss(tone), x, y, z, eased([[0, -reach * 1.16], [reach * 0.5, -reach * 0.9], [reach, 0], [reach * 0.7, reach * 0.86], [0, reach * 1.06]], [0, reach * 0.3, reach * 0.8, reach * 0.4, 0], 6), 34);
            mould.lathe(gloss(tone), x, y, z - reach * 1.16 - 5, eased([[0, 5], [1.6, 4], [4, 0], [0, 0]], 0.6), 12);
            mould.tube(pale, curve([x, y, z - reach * 1.2], [x * 0.7, y, 60], [0, 2, 10], 10), 0.9, 6);
        }
        mould.box(gloss("#9166b4"), 0, 2, 0, 17, 15, 12, 2.4);
        mould.box(gold, 0, 2, 0, 4, 15.8, 12.6, 1);
    });
export const layLog = (): Mould =>
    model("shelf log", (mould) => {
        const bark: Skin = { kind: "wood", colour: "#8a6040", along: 0 };
        mould.tube(bark, [[-60, 0, 20], [-20, 0, 21], [20, 0, 20], [58, 0, 21]], (share) => 20 - 1.6 * Math.sin(share * 9), 26);
        mould.within(placed(moved(62, 0, 21), spun(Math.PI / 2, 1)), () => { for (const [reach, up, tone] of [[17.6, 16.4, "#e2bd84"], [12.6, 17, "#c99a5e"], [9.8, 17.5, "#e2bd84"], [4.6, 18, "#c99a5e"], [2, 18.4, "#e2bd84"]] as const) mould.lathe(clay(tone), 0, 0, 0, eased([[0, up], [reach, up], [reach + 0.6, up - 2]], 0.6), 30); });
        mould.tube(bark, [[-18, 6, 34], [-24, 9, 50]], 5, 12);
        mould.within(placed(moved(-24, 9, 50), spun(0.2, 1)), () => mould.lathe(clay("#e2bd84"), 0, 0, 0, eased([[0, 5.6], [4.2, 5.4]], 0), 14));
        for (const [x, y, z, reach] of [[-34, 6, 38, 12], [-46, 3, 37, 8], [8, 4, 39, 9]]) mould.blob({ kind: "foliage", colour: "#79a552" }, x, y, z, reach, reach * 0.8, 3.4, 0.24, x, 2, 18);
    });
export const branchCoral = (): Mould =>
    model("shelf coral", (mould) => {
        const skin = own({ kind: "clay" });
        const grow = (from: Vec, turn: number, long: number, thick: number, seed: number): void => {
            const to: Vec = [from[0] + Math.sin(turn) * long, from[1] + (luck(seed, 1) - 0.5) * long * 0.7, from[2] + Math.cos(turn) * long];
            mould.tube(skin, curve(from, [from[0] + Math.sin(turn) * long * 0.7, from[1], from[2] + Math.cos(turn) * long * 0.3], to, 6), (share) => thick * (1 - share * 0.24), 12);
            for (let bud = 0; bud < 2; bud++) mould.ball(own({ kind: "clay", colour: "#f6f6f6" }), mix(from[0], to[0], 0.4 + bud * 0.4), mix(from[1], to[1], 0.4) + thick * 0.8, mix(from[2], to[2], 0.4 + bud * 0.4), thick * 0.34);
            if (thick > 4.2) for (const [side, share] of [[-1, 0.44], [1, 0.4]]) grow(to, turn * 0.5 + side * (share + 0.16 * luck(seed, 3)), long * 0.76, thick * 0.74, seed * 2 + side + 3);
        };
        for (const [place, turn] of [-0.72, 0.02, 0.76].entries()) grow([turn * 8, place === 1 ? 5 : -2, 0], turn, place === 1 ? 46 : 38, 9.4, place + 1);
        mould.blob({ kind: "stone", colour: "#a99a8c" }, 0, 0, 0, 30, 20, 9, 0.2, 4, 1.4, 22);
    });
export const scallop = (): Mould =>
    model("shelf scallop", (mould) => mould.within(placed(moved(0, 8, 0), spun(0.24, 0)), () => {
        mould.sheet(own({ kind: "clay" }), 49, 12, (across, down) => { const turn = (across - 0.5) * 2.7; const far = 8 + down * (50 + 3 * Math.cos(across * whole * 9)); return [Math.sin(turn) * far, 14 * Math.sin(Math.min(1, down * 1.1) * Math.PI * 0.62) * Math.cos(turn * 0.8) + 2.2 * down * Math.cos(across * whole * 9), 6 + Math.cos(turn) * far]; }, -1);
        mould.sheet(own({ kind: "clay", colour: "#cfcfcf" }), 25, 5, (across, down) => { const turn = (across - 0.5) * 2.7; const far = 8 + down * 49; return [Math.sin(turn) * far, -3, 6 + Math.cos(turn) * far]; });
        for (const side of sides) mould.ball(own({ kind: "clay", colour: "#e2e2e2" }), side * 13, 2, 5, 11, 5, 5);
        for (const reach of [30, 44]) mould.tube(own({ kind: "clay", colour: "#d2d2d2" }), Array.from({ length: 15 }, (_, step): Vec => { const turn = (step / 14 - 0.5) * 2.5; return [Math.sin(turn) * reach, 14.6 * Math.cos(turn * 0.8) - (reach > 40 ? 2 : 0), 6 + Math.cos(turn) * reach]; }), 0.9, 6);
    }));
export const woodSled = (): Mould =>
    model("shelf sled", (mould) => {
        for (const side of sides) {
            mould.tube(iron, [[-56, side * 17, 3], [36, side * 17, 3], ...curve([44, side * 17, 3], [62, side * 17, 5], [56, side * 17, 30], 7)], 2.8, 9);
            for (const x of [-38, 14]) mould.box(timber, x, side * 17, 3, 7, 6, 23, 2);
        }
        for (const y of [-14, 0, 14]) mould.box(own({ kind: "painted" }), -8, y, 25, 100, 12, 6, 2.4);
        for (const x of [-38, 14]) mould.box(timber, x, 0, 20, 8, 42, 6, 2);
        mould.tube(pale, curve([54, 14, 28], [66, 6, 50], [58, -14, 28], 10), 1.4, 7);
        mould.tube(pale, curve([57, 0, 40], [66, 6, 54], [50, 12, 44], 8), 1.4, 7);
    });
export const crookedManor = (): Mould =>
    model("shelf manor", (mould) => {
        const [wall, slate]: Skin[] = [{ kind: "painted", colour: "#69709a" }, { kind: "painted", colour: "#454660" }];
        const lit: Skin = { kind: "glow", colour: "#ffc650", glow: 0.42 };
        const pane = (x: number, y: number, z: number, wide: number, high: number) => facade(mould, x, y, z, () => { mould.slab({ kind: "painted", colour: "#42415a" }, [archway(wide + 6, high + 5)], -2, 5, 1.4); mould.slab(lit, [archway(wide, high)], 1, 3.4, 1); mould.box({ kind: "painted", colour: "#42415a" }, 0, -high / 2, 4, 1.8, high, 1.4, 0.4); mould.box({ kind: "painted", colour: "#42415a" }, 0, -high * 0.45, 4, wide, 1.8, 1.4, 0.4); });
        mould.box({ kind: "stone", colour: "#7f7a86" }, 14, 0, -2, 172, 84, 10, 3);
        mould.box(wall, 18, 0, 6, 150, 72, 88, 3);
        for (let board = 0; board < 9; board++) mould.box({ ...wall, colour: board % 2 ? "#747bab" : "#6b72a0" }, 18, 0, 8 + board * 9.6, 152, 74.6, 7.6, 1.4);
        mould.within(moved(18, 0, 0), () => { const roof = (reach: number, z: number, high: number, over: number) => mould.weave(4, 2, (corner, ring) => { mould.wear(slate); const [x, y] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][corner]; mould.corner(x * (ring ? reach - 34 : reach + over), y * (ring ? 8 : 38 + over), z + ring * high, x * 0.6, y * 0.9, 0.7); }, true); roof(76, 92, 40, 10); mould.box(slate, 0, 0, 90, 174, 96, 5, 2); mould.box(slate, 0, 0, 130, 90, 20, 5, 2); });
        for (let row = 1; row < 5; row++) mould.box({ ...slate, colour: "#56577a" }, 18, 48 - row * 7.2, 92 + row * 8, 168 - row * 15, 3, 3, 1);
        mould.within(placed(moved(-48, 8, 0), spun(-0.045, 1)), () => {
            mould.box(wall, 0, 0, 4, 52, 60, 144, 3);
            for (let board = 0; board < 14; board++) mould.box({ ...wall, colour: board % 2 ? "#7a81b2" : "#6f76a6" }, 0, 0, 8 + board * 10, 54, 62.6, 8, 1.4);
            mould.box(slate, 0, 0, 146, 66, 74, 5, 2);
            mould.lathe(slate, 0, 0, 149, eased([[0, 0], [46, 0], [20, 34], [0, 84]], [0, 2, 40, 0], 6), 4);
            mould.tube(iron, [[0, 0, 230], [0, 0, 250]], 1.8, 7);
            mould.ball(gold, 0, 0, 251, 4);
            pane(0, 31, 104, 19, 28);
            pane(0, 31, 52, 17, 25);
        });
        for (const x of [4, 72]) pane(x, 37, 50, 18, 27);
        pane(72, 37, 14, 17, 22);
        facade(mould, 34, 37, 6, () => { mould.slab(timber, [archway(33, 48)], -2, 6, 2); mould.slab(clay("#4b3340"), [archway(24, 42)], 1, 5, 1); mould.ball(brass, 7, -18, 7, 2); });
        for (const step of [0, 1]) mould.box({ kind: "stone", colour: "#8f8a94" }, 34, 48 + step * 7, 0, 48 + step * 8, 16, 7 - step * 3, 2);
        mould.box({ kind: "stone", colour: "#8a6a68" }, 62, -14, 112, 18, 18, 38, 2);
        mould.box({ kind: "stone", colour: "#7a5c5c" }, 62, -14, 148, 23, 23, 6, 2);
    });
export const stageMic = (): Mould =>
    model("shelf mic", (mould) => {
        mould.lathe(own(), 0, 0, 0, eased([[0, 0], [27, 0], [25, 6], [5, 9], [0, 9]], [0, 3, 4, 2, 0]), 36);
        mould.tube({ kind: "metal", colour: "#aab0b8" }, [[0, 0, 6], [0, 0, 104]], 2.6, 12);
        mould.lathe(own(), 0, 0, 58, eased([[0, 0], [5, 0], [5, 10], [0, 10]], 1.4), 18);
        mould.within(placed(moved(0, 0, 103), spun(0.62, 1)), () => {
            mould.lathe(own(), 0, 0, -8, eased([[0, 0], [5, 0], [10, 34], [0, 34]], [0, 2, 1, 0]), 24);
            mould.lathe(brass, 0, 0, 25, eased([[9, 0], [12, 0], [12, 4], [9, 4]], 1), 26);
            mould.ball({ kind: "metal", colour: "#b9bec6" }, 0, 0, 39, 13, 13, 13);
            for (let ring = 0; ring < 4; ring++) mould.lathe({ kind: "metal", colour: "#7f858e" }, 0, 0, 39, [[Math.cos(ring * 0.34 - 0.4) * 13.2, Math.sin(ring * 0.34 - 0.4) * 13.2 - 0.5, 1, 0], [Math.cos(ring * 0.34 - 0.4) * 13.6, Math.sin(ring * 0.34 - 0.4) * 13.2, 1, 0], [Math.cos(ring * 0.34 - 0.4) * 13.2, Math.sin(ring * 0.34 - 0.4) * 13.2 + 0.5, 1, 0]], 26);
        });
    });

import { blend, colourOf } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Frame, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { cord, ringOf, shine } from "./Outdoors.ts";
import { brass, formed, luck, whole } from "./Props.ts";

export const iron: Skin = { kind: "enamel", colour: "#33403f" };
export const copper: Skin = { kind: "metal", colour: "#b8714a" };
export const dullSteel: Skin = { kind: "metal", colour: "#9aa7a6" };
export const signalRed: Skin = { kind: "enamel", colour: "#b8402f" };

const hung = (name: string, shape: (mould: Mould) => void): Mould => model(`engine ${name}`, (mould) => mould.within(spun(-Math.PI / 2, 0), () => shape(mould)));
const elbows = (corners: readonly Flat[], round: number): Vec[] => eased(corners, round, 7).map(([x, y]): Vec => [x, y, 0]);
export const framed = (left: number, top: number, right: number, bottom: number, round: number): Flat[] =>
    elbows([[(left + right) / 2, top], [right, top], [right, bottom], [left, bottom], [left, top], [(left + right) / 2, top]], round).map(([x, y]): Flat => [x, y]).slice(0, -1);
const flanged = (mould: Mould, skin: Skin, x: number, y: number, z: number, turn: number, reach: number): void =>
    mould.within(placed(moved(x, y, z), spun(turn), spun(Math.PI / 2, 1)), () => {
        for (const side of [-1, 1]) mould.lathe(skin, 0, 0, side * 4.4 - 3.6, eased([[reach * 0.6, 0], [reach, 0], [reach, 7.2], [reach * 0.6, 7.2]], [0, 1.6, 1.6, 0]), 26);
    });
export const pipeline = (mould: Mould, skin: Skin, corners: readonly Flat[], reach: number, joints: readonly number[] = []): void => {
    mould.tube(skin, elbows(corners, reach * 2.6), reach, 16);
    for (const x of joints) flanged(mould, brass, x, corners[0][1], 0, 0, reach * 1.5);
};
const arch = (mould: Mould, high: number, frame: Frame): void =>
    mould.within(placed(frame, spun(Math.PI / 2, 0)), () => mould.tube(brass, Array.from({ length: 15 }, (_, step): Vec => [Math.cos((step / 14) * Math.PI) * 28, Math.sin((step / 14) * Math.PI) * high, 0]), 2.1, 7));

export const treadPlate = (): Mould =>
    model("engine treadPlate", (mould) => {
        mould.box({ kind: "metal", colour: "#66736f" }, 0, 0, -7, 158, 158, 7, 2);
        for (let place = 0; place < 25; place++) mould.within(placed(moved(((place % 5) - 2) * 30, (Math.floor(place / 5) - 2) * 30, 0), spun(place % 2 ? 0.785 : -0.785), sized(13, 3.8, 2.6)), () => mould.lathe({ kind: "metal", colour: "#8b9894" }, 0, 0, 0, [[1, 0, 1, 0.4], [0.7, 0.7, 0.6, 1], [0, 1, 0, 1]], 9));
    });
export const handWheel = (variant: number): Mould =>
    hung(`handWheel${variant % 2}`, (mould) => {
        const spokes = variant % 2 ? 4 : 5;
        mould.tube(signalRed, ringOf(27, 0, 36), 4, 9);
        for (let spoke = 0; spoke < spokes; spoke++) mould.tube(signalRed, [[0, 0, -2], [Math.cos((spoke / spokes) * whole + 0.3) * 27, Math.sin((spoke / spokes) * whole + 0.3) * 27, 0]], 2.4, 6);
        mould.lathe(brass, 0, 0, -16, eased([[0, 0], [7, 0], [7, 18], [0, 22]], [0, 1, 3, 0]), 18);
    });
export const gauge = (): Mould =>
    hung("gauge", (mould) => {
        mould.lathe(brass, 0, 0, -14, eased([[0, 0], [31, 0], [31, 14], [27, 18], [24, 15], [24, 11]], [0, 2, 4, 2, 1, 0]), 44);
        mould.lathe({ kind: "paper", colour: "#d9c9a4" }, 0, 0, -3, [[25, 0, 0, 1], [0, 0, 0, 1]], 36);
        for (let mark = 0; mark < 9; mark++) mould.within(spun(2.36 + mark * 0.589), () => mould.box(mark > 6 ? signalRed : iron, 19.5, 0, -3, 5.4, mark % 2 ? 1.4 : 2.4, 0.8, 0.3));
    });
export const seaWindow = (): Mould =>
    hung("seaWindow", (mould) => {
        const pane = 74;
        mould.lathe({ kind: "painted", colour: "#2b6350" }, 0, 0, -190, eased([[104, 0], [104, 176], [92, 184]], [0, 6, 0]), 56);
        formed(mould, "paper", 48, 9, (around, share) => [Math.cos(around * whole) * share * (pane + 4), Math.sin(around * whole) * share * (pane + 4), -22], (around, share) => blend(colourOf("#0c2c3c"), colourOf("#2b7486"), Math.max(0, 0.4 - 0.6 * Math.sin(around * whole) * share)));
        for (let speck = 0; speck < 15; speck++) mould.ball(shine(true, "#9fd4cf", 0.3), (luck(speck, 6) - 0.5) * 116, (luck(speck, 7) - 0.5) * 116, -20, 0.7 + luck(speck, 8), 0.7 + luck(speck, 8), 0.6);
        for (const [out, wide, high, seed] of [[-34, 42, 26, 3], [22, 36, 18, 5], [48, 26, 32, 7]]) mould.blob({ kind: "stone", colour: "#0a2029" }, out, 62, -21, wide, high, 1.2, 0.35, seed, 2, 20);
        mould.lathe(brass, 0, 0, -30, eased([[pane, 0], [98, 0], [98, 26], [90, 34], [pane + 6, 34], [pane, 28], [pane, 0]], [0, 3, 6, 5, 4, 3, 0]), 72);
        for (let bolt = 0; bolt < 10; bolt++) mould.lathe({ kind: "metal", colour: "#a97f35" }, Math.cos((bolt + 0.5) * 0.6283) * 87, Math.sin((bolt + 0.5) * 0.6283) * 87, 2, eased([[0, 0], [5.4, 0], [5.4, 5], [0, 6.4]], [0, 0.6, 1.6, 0]), 6);
    });
export const cagedLamp = (): Mould =>
    hung("cagedLamp", (mould) => {
        mould.lathe(iron, 0, 0, -30, eased([[0, 0], [38, 0], [38, 26], [31, 34], [0, 34]], [0, 2, 5, 3, 0]), 40);
        mould.lathe(brass, 0, 0, 2, eased([[26, 0], [34, 0], [34, 5], [26, 5]], [0, 2, 2, 0]), 40);
        mould.ball(shine(true, "#ffcf80", 0.8), 0, 0, 2, 26, 26, 17);
        for (const aside of [-12, 12]) arch(mould, 22, placed(moved(aside, 0, 4), spun(Math.PI / 2)));
        for (const down of [-12, 12]) arch(mould, 23, moved(0, down, 5));
    });
export const droplight = (mould: Mould): void => {
    mould.tube({ kind: "clay", colour: "#2c2f33" }, [[0, -160, 0], [0, 70, 0]], 2.4, 7);
    mould.within(placed(moved(0, 70, 0), spun(Math.PI / 2, 0)), () => {
        mould.lathe(brass, 0, 0, -12, eased([[0, 26], [7, 26], [9, 12], [9, 4]], [0, 3, 2, 0]), 22);
        mould.lathe(signalRed, 0, 0, -36, eased([[37, 0], [38, 3], [30, 16], [11, 28], [0, 30]], [0, 1, 9, 4, 0]), 44);
        mould.lathe(shine(true, "#ffe0a0", 0.7), 0, 0, -36, [[36, 1, 0, -1], [0, 4, 0, -1]], 36);
        mould.ball(shine(true, "#ffcf80", 0.9), 0, 0, -44, 15, 15, 19);
    });
    for (const aside of [-20, -7, 7, 20]) mould.tube(brass, [[aside, 104, 14], [aside * 1.02, 124, 13], [aside * 0.62, 141, 8], [0, 147, 0]], 1.8, 6);
    mould.tube(brass, ringOf(21, 0, 24, 0, Math.PI).map(([x, z]): Vec => [x, 122, z * 0.8]), 1.8, 6);
};
export const periscope = (): Mould =>
    hung("periscope", (mould) => {
        mould.tube(dullSteel, [[0, -188, 0], [0, -24, 0]], 17, 20);
        for (const y of [-44, -31]) flanged(mould, brass, 0, y, 0, Math.PI / 2, 24);
        mould.box(iron, 0, 2, -22, 62, 50, 46, 9);
        mould.lathe(brass, 0, 0, 22, eased([[0, 0], [22, 0], [22, 7], [15, 9]], [0, 2, 3, 0]), 30);
        mould.lathe({ kind: "clay", colour: "#2c2f33" }, 0, 0, 28, eased([[13, 0], [19, 0], [19, 9], [16, 13], [12, 9], [12, 0]], [0, 1, 3, 2, 1, 0]), 28);
        mould.ball({ kind: "enamel", colour: "#4f93a6" }, 0, 0, 28, 12.4, 12.4, 5);
        for (const side of [-1, 1]) {
            mould.lathe(brass, side * 33, 6, 0, eased([[0, -8], [9, -8], [9, 8], [0, 8]], 2), 18);
            mould.tube(dullSteel, [[side * 32, 6, 0], [side * 58, 12, 4]], 4.4, 9);
            mould.tube(signalRed, [[side * 56, 11.6, 4], [side * 90, 19, 8]], 8, 12);
        }
    });
export const speakingTube = (): Mould =>
    hung("speakingTube", (mould) => {
        mould.tube(copper, [[-2, -166, -38], [-2, -86, -34], [-2, -42, -26], [-2, -20, -16], [0, -4, 0]], 8, 14);
        flanged(mould, brass, -2, -44, -26, Math.PI / 2, 12);
        mould.within(placed(spun(-0.5, 0), spun(0.24, 1)), () => mould.lathe(brass, 0, 0, 0, eased([[9, 0], [10, 10], [17, 24], [31, 32], [33, 34], [30, 35.4], [15, 25], [6, 10], [0, 6]], [0, 5, 8, 2, 1, 1, 6, 4, 0]), 36));
        cord(mould, [[-24, -14, 12], [-32, 6, 14], [-34, 30, 16]], 1.3, brass);
        mould.within(placed(moved(-34, 40, 16), spun(Math.PI / 2, 0)), () => mould.lathe({ kind: "wood", colour: "#8a5a34" }, 0, 0, -8, eased([[0, 0], [7, 0], [5.4, 12], [3, 17], [0, 17]], [0, 2, 2, 1, 0]), 18));
    });
export const diesel = (): Mould =>
    model("engine diesel", (mould) => {
        const body: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        mould.box(iron, 0, 0, 0, 330, 104, 20, 5);
        mould.box(body, 0, 0, 18, 306, 84, 58, 9);
        mould.box({ kind: "enamel", colour: "#1f463c" }, 0, 0, 72, 314, 90, 9, 3.6);
        for (let part = 0; part < 4; part++) {
            const x = part * 76 - 114;
            mould.lathe(body, x, 0, 78, eased([[0, 0], [31, 0], [31, 12], [28, 14], [31, 17], [31, 26], [28, 28], [31, 31], [31, 40], [28, 42], [31, 45], [31, 54], [0, 54]], [0, 1, 2, 1, 2, 2, 1, 2, 2, 1, 2, 3, 0]), 36);
            mould.box(iron, x, 0, 130, 62, 66, 14, 5);
            for (const [aside, y] of [[-23, 24], [23, 24]]) mould.lathe(brass, x + aside, y, 142, eased([[0, 0], [5, 0], [5, 5], [0, 7]], [0, 0.6, 2, 0]), 6);
            for (const aside of [-14, 14]) mould.tube(dullSteel, [[x + aside, 44, 62], [x + aside, 40, 158]], 2.6, 7);
            mould.tube(copper, [[x, -12, 142], [x, -26, 162], [x + 5, -34, 172]], 9, 10);
            mould.within(placed(moved(x, 42, 47), spun(-Math.PI / 2, 0)), () => {
                mould.lathe(iron, 0, 0, 0, eased([[0, 0], [24, 0], [24, 4], [20, 6], [0, 6]], [0, 1, 2, 1, 0]), 32);
                for (let bolt = 0; bolt < 6; bolt++) mould.ball(brass, Math.cos(bolt * 1.047) * 18, Math.sin(bolt * 1.047) * 18, 6, 2.6, 2.6, 1.6);
                mould.tube(brass, [[-8, 0, 6], [-7, 0, 11], [7, 0, 11], [8, 0, 6]], 2, 7);
            });
        }
        mould.tube(copper, [[-190, -34, 176], [138, -34, 176]], 15, 16);
        flanged(mould, brass, 118, -34, 176, 0, 21);
    });

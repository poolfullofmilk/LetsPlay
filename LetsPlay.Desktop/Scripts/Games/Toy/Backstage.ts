import { sides } from "./Clay.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { of } from "./Outdoors.ts";
import { archway, facade, luck, whole } from "./Props.ts";

const wood: Skin = { kind: "wood", colour: "#8a6040" };
const iron: Skin = { kind: "metal", colour: "#4a4a50" };
const tin: Skin = { kind: "metal", colour: "#a9adb0" };
const painted = (colour: string): Skin => ({ kind: "painted", colour });
const enamel = (colour: string): Skin => ({ kind: "enamel", colour });
const cloth = (colour: string): Skin => ({ kind: "cloth", colour });

export const giantHead = (): Mould =>
    model("giant head", (mould) => {
        const [face, dark] = [{ kind: "paper", colour: "#dda07c" } as const, { kind: "felt", colour: "#6a3a2a" } as const];
        mould.box(wood, 0, 0, 8, 112, 56, 8, 2);
        for (const side of sides) for (const y of [-18, 25.6]) mould.within(placed(moved(side * 42, y, 7), spun(Math.PI / 2, 0)), () => mould.lathe(iron, 0, 0, -4, eased([[0, 0], [7, 0], [7, 7], [0, 7]], 1), 18));
        mould.ball(face, 0, 0, 62, 46, 32, 47);
        mould.sheet({ kind: "paper", colour: "#d9cdb4" }, 14, 14, (across, down) => {
            const [turn, up] = [Math.PI * (0.02 + 0.33 * across + 0.05 * lumps(down * 6, 2, 1) * (across > 0.9 ? 1 : 0)), Math.PI * (0.08 + 0.8 * down)];
            return [Math.cos(turn) * Math.sin(up) * 46.8, Math.sin(turn) * Math.sin(up) * 32.8, 62 + Math.cos(up) * 47.8];
        }, -1);
        mould.ball({ kind: "paper", colour: "#c07a5c" }, 0, 34, 60, 11, 13, 10);
        mould.ball(enamel("#4a2a28"), 0, 27, 36, 15, 5, 6);
        for (const side of sides) {
            mould.ball(face, side * 46, 0, 60, 7, 9, 13);
            mould.ball(enamel("#efe8d8"), side * 18, 25, 74, 10, 6, 9);
            mould.ball(enamel("#2e2a30"), side * 16.6, 30.4, 73, 4.4, 2, 4.6);
            mould.ball({ kind: "paper", colour: "#c98a68" }, side * 18, 25.4, 79, 11, 6.4, 6);
            mould.ball({ kind: "paper", colour: "#c4695c" }, side * 27, 21, 54, 8, 6, 7);
            mould.tube(dark, [[side * 6, 30, 87], [side * 17, 29, 92], [side * 30, 21, 86]], (share) => 4.6 - 2 * share, 8);
            mould.tube(dark, [[side * 2, 36, 48], [side * 14, 35, 44], [side * 27, 27, 47], [side * 36, 20, 55]], (share) => 7 - 5.4 * share, 9);
        }
        for (let lock = 0; lock < 11; lock++) mould.ball(dark, 38 * Math.cos(0.3 + lock * 0.254), 4 + 8 * luck(lock, 1), 86 + 22 * Math.sin(0.3 + lock * 0.254), 12, 13, 10);
    });

export const paperMoon = (): Mould =>
    model("paper moon", (mould) => mould.within(spun(-0.16, 0), () => facade(mould, 0, 0, 0, () => {
        const turned = (from: number, to: number, x: number, reach: (turn: number) => number): Flat[] => Array.from({ length: 27 }, (_, step): Flat => {
            const turn = from + ((to - from) * step) / 26;
            return [x + Math.cos(turn) * reach(turn), -50 + Math.sin(turn) * reach(turn)];
        });
        const bumps = (turn: number): number => 35 - 12 * Math.exp(-(((turn - 3.2) / 0.16) ** 2)) - 5 * Math.exp(-(((turn - 2.72) / 0.12) ** 2)) - 4 * Math.exp(-(((turn - 2.42) / 0.13) ** 2));
        mould.slab(painted("#cfa64e"), [[...turned(1.05, 5.23, 0, () => 48), ...turned(4.95, 1.33, 17, bumps)]], 0, 6, 2);
        mould.tube(enamel("#4a3526"), [[-29, -58, 7], [-24, -54.6, 7], [-18, -58, 7]], 1.5, 7);
        mould.tube(enamel("#4a3526"), [[-31, -67, 7], [-24, -70, 7], [-17, -67, 7]], 1.2, 7);
        mould.tube(enamel("#8a4a3c"), [[-22, -31, 7], [-16, -28, 7], [-10, -31, 7]], 1.4, 7);
        mould.ball(painted("#c97a5a"), -29, -42, 6, 6, 6, 1.6);
    })));

export const castleFlat = (): Mould =>
    model("castle flat", (mould) => mould.within(spun(-0.12, 0), () => {
        const crest = (from: number, to: number, up: number): Flat[] => Array.from({ length: 5 }, (_, tooth): Flat[] => { const [x, wide] = [from + ((to - from) * tooth) / 5, (to - from) / 5]; return [[x, -up - (tooth % 2 ? 0 : 7)], [x + wide, -up - (tooth % 2 ? 0 : 7)]]; }).flat();
        for (const x of [-44, 44]) mould.tube(wood, [[x, -2, 60], [x, -34, 0]], 2.6, 6);
        facade(mould, 0, 0, 0, () => {
            mould.slab(painted("#868ea2"), [[[-80, 0], ...crest(-80, -44, 72), ...crest(-44, -18, 48), ...crest(-18, 22, 96), ...crest(22, 46, 48), ...crest(46, 80, 82), [80, 0]]], 0, 4, 0.8);
            mould.slab(painted("#4a3b3c"), [archway(28, 36)], 4, 1.2, 0.3);
            for (const [x, y] of [[-62, -46], [2, -66], [64, -54], [-31, -28]]) mould.slab(painted("#d7a94e"), [archway(9, 15).map(([along, up]): Flat => [x + along, y + up])], 4, 1.2, 0.3);
            for (let stone = 0; stone < 22; stone++) mould.box(painted(of(["#737b90", "#9aa2b4"], stone)), -74 + 148 * luck(stone, 1), -8 - 58 * luck(stone, 2), 3.1 + stone * 0.04, 11, 5.4, 1, 0.5);
            for (const [x, up, tone] of [[-62, 78, "#a2574a"], [63, 88, "#a2574a"]] as const) { mould.tube(wood, [[x, -up, 2], [x, -up - 24, 2]], 1.2, 6); mould.slab(painted(tone), [[[x + 1, -up - 24], [x + 20, -up - 18], [x + 1, -up - 12]]], 1, 2, 0.4); }
        });
    }));

export const clothRolls = (tones: readonly string[]): Mould =>
    model(`cloth rolls ${tones.join(" ")}`, (mould) => {
        for (const [place, [x, z, tone]] of ([[-40, 11, 3], [-18, 11, 0], [4, 11, 5], [26, 11, 2], [-29, 30, 1], [-7, 30, 4], [15, 30, 3], [-18, 49, 5]] as const).entries()) {
            mould.tube(cloth(of(tones, tone)), [[x, -30, z], [x, 13 + (place % 3) * 3, z]], 10.6, 16);
            mould.within(placed(moved(x, 13.4 + (place % 3) * 3, z), spun(-Math.PI / 2, 0)), () => {
                mould.lathe(cloth("#cbbfa6"), 0, 0, -1, eased([[10.4, 0], [9.6, 1], [0, 1.2]], 0.4), 20);
                mould.tube(cloth("#7d7362"), Array.from({ length: 34 }, (_, step): Vec => [Math.cos(step * 0.5) * (1 + step * 0.25), Math.sin(step * 0.5) * (1 + step * 0.25), 0.6]), 0.8, 5);
            });
        }
    });

export const pipeStove = (): Mould =>
    model("pipe stove", (mould) => {
        mould.lathe(iron, 0, 0, 12, eased([[0, 0], [17, 0], [20, 5], [17, 22], [20, 40], [15, 46], [0, 47]], [0, 2, 3, 6, 4, 2, 0]), 30);
        mould.box({ kind: "glow", colour: "#ff9a3c", glow: 0.7 }, 0, 17.6, 22, 16, 5, 12, 1.6);
        for (const bar of [-5, 0, 5]) mould.box(iron, bar, 20, 21, 2, 2, 14, 0.6);
        mould.tube(iron, [[-9, -10, 50], [-9, -12, 150]], 6, 14);
        for (const side of sides) mould.tube(iron, [[side * 14, 10, 14], [side * 18, 13, 0]], 2.6, 7);
    });

export const paintPot = (shape: number, colour: string): Mould =>
    model(`paint pot ${shape} ${colour}`, (mould) => {
        const [low, wide, high] = ([[10, 10.4, 17], [9, 13, 13], [7.4, 9, 24]] as const)[shape];
        mould.lathe(shape === 1 ? { kind: "clay", colour: "#a8775a" } : tin, 0, 0, 0, eased([[0, 0], [low, 0], [wide, high], [wide - 1.4, high + 0.8], [wide - 2, high - 3]], [0, 1, 0.8, 0.4, 0]), 24);
        mould.lathe(enamel(colour), 0, 0, high - 3.4, eased([[0, 0.8], [wide - 2, 0]], 0), 20);
        mould.tube(enamel(colour), [[wide * 0.5, wide * 0.84, high], [wide * 0.52, low * 0.9, high * 0.42]], 1.8, 6);
    });

export const longBrush = (mould: Mould, [fromX, fromY, fromZ]: Vec, [toX, toY, toZ]: Vec, colour: string): void => {
    mould.tube(wood, [[fromX, fromY, fromZ], [toX, toY, toZ]], 2, 7);
    const [outX, outY, outZ] = [toX - fromX, toY - fromY, toZ - fromZ].map((part) => part / Math.hypot(toX - fromX, toY - fromY, toZ - fromZ));
    mould.tube(tin, [[toX, toY, toZ], [toX + outX * 8, toY + outY * 8, toZ + outZ * 8]], 4.4, 9);
    mould.tube({ kind: "cotton", colour }, [[toX + outX * 7, toY + outY * 7, toZ + outZ * 7], [toX + outX * 24, toY + outY * 24, toZ + outZ * 24]], (share) => 5.6 - 2.6 * share, 9);
};

export const paintPail = (colour: string, swirl: string): Mould =>
    model(`paint pail ${colour} ${swirl}`, (mould) => {
        const zinc = (tone: string): Skin => ({ kind: "metal", colour: tone });
        mould.lathe(zinc("#d5d9dc"), 0, 0, 0, eased([[0, 0], [16, 0], [17, 2], [21.4, 29], [23, 30], [23, 32.4], [20.4, 32.4], [19.4, 26]], [0, 1, 1, 0.8, 0.8, 0.8, 0.6, 0]), 44);
        for (const [reach, z] of [[18.4, 9], [20.4, 21]]) mould.lathe(zinc("#b4babf"), 0, 0, z, eased([[reach, 0], [reach + 1, 1], [reach, 2]], 0.4), 40);
        mould.lathe(enamel(colour), 0, 0, 27, eased([[0, 1.4], [14, 0.8], [20, 0]], 2), 36);
        mould.tube(enamel(swirl), Array.from({ length: 22 }, (_, step): Vec => [Math.cos(step * 0.52) * (1.4 + step * 0.52), Math.sin(step * 0.52) * (1.4 + step * 0.52), 28.6 - step * 0.05]), (share) => 0.6 + 1.7 * Math.sin(share * Math.PI), 7);
        for (const [turn, low] of [[1.2, 13], [1.62, 5], [1.95, 17]]) mould.tube(enamel(colour), [[Math.cos(turn) * 22.4, Math.sin(turn) * 22.4, 32], [Math.cos(turn) * 23, Math.sin(turn) * 23, 28], [Math.cos(turn) * (18 + low * 0.14), Math.sin(turn) * (18 + low * 0.14), low]], (share) => 2.6 + 0.8 * share, 8);
        mould.tube(iron, Array.from({ length: 15 }, (_, step): Vec => [Math.cos((step / 14) * Math.PI) * 23.4, -4 - Math.sin((step / 14) * Math.PI) * 15, 29 + Math.sin((step / 14) * Math.PI) * 9]), 1.3, 7);
    });

export const pawTrail = (print: OffscreenCanvasRenderingContext2D, way: readonly Flat[], tone: string): void => {
    let [walked, next, pace] = [0, 24, 0];
    for (let at = 1; at < way.length; at++) {
        const [from, to] = [way[at - 1], way[at]];
        const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
        for (; next < walked + far; next += 31, pace++) {
            const share = (next - walked) / far;
            print.save();
            print.translate(from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share);
            print.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]));
            print.translate(4 * luck(pace, 2), pace % 2 ? 7 : -7);
            print.fillStyle = `rgba(${tone},${0.66 - (0.5 * at) / way.length})`;
            print.beginPath();
            print.ellipse(-2, 0, 4.6, 5, 0, 0, whole);
            for (const [x, y] of [[3.4, -5.4], [6.6, -1.9], [6.6, 1.9], [3.4, 5.4]]) { print.moveTo(x + 2, y); print.arc(x, y, 2, 0, whole); }
            print.fill();
            print.restore();
        }
        walked += far;
    }
};

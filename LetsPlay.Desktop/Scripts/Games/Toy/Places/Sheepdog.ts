import type { Point } from "../../Contract.ts";
import { between, pick, seeded } from "../../Random.ts";
import { shade } from "../../Scenery.ts";
import { cock, dog, duck, duckling, hen } from "../Beasts.ts";
import { clay, eye, gloss, mixed, pupil } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { bloom } from "../GardenLand.ts";
import { layGround } from "../GolfCourse.ts";
import { smooth } from "../Isle.ts";
import { cabbage } from "../IsleModels.ts";
import { bush, model, oak, tree, tuft } from "../Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { bale, barn, churn, farmhouse, fenced, laundry, of, sack, tractor } from "../Outdoors.ts";
import { brass, fieldstone, flagstone, ink, lanterns, layWater, lily, luck, reed, timber, whole } from "../Props.ts";
import { drawBank, drawPlume, steam } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import type { Box, Build, Wanted } from "../Toys.ts";
import { drawToy, inWeather } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;

export const dawn: Partial<Mood> = { lamp: [-0.76, -0.3, 0.577], spread: 0.15, tint: [1.24, 1.02, 0.76], dome: [0.33, 0.41, 0.55], pool: [700, 380, 1350, 0.3] };

const ramp = (kind: Kind, from: string, to: string): Skin[] => Array.from({ length: 12 }, (_, step) => ({ kind, colour: mixed(from, to, step / 11) }));
const wool = (colour: string): Skin => ({ kind: "cotton", colour });

const outBy = (x: number, y: number): number => Math.hypot(Math.max(384 - x, 0, x - 1536), Math.max(440 - y, 0, (y - 640) * 0.926)) - 326;
const pond = { x: 94, y: 928, wide: 84, high: 43 };
const shoreAt = (turn: number): number => 1 + 0.06 * Math.sin(turn * 2 + 1) + 0.05 * Math.sin(turn * 3);
const pondAt = (x: number, y: number): number => {
    const [across, down] = [(x - pond.x) / pond.wide, (y - pond.y) / pond.high];
    return Math.hypot(across, down) / shoreAt(Math.atan2(down, across));
};
const mudAt = (x: number, y: number): number => {
    const lane = Math.abs(x - 30 - 7 * Math.sin(y / 85)) / 19 + Math.max(0, 230 - y, y - 880) / 30;
    const yard = Math.min(Math.hypot((x - 1806) / 118, (y - 962) / 44), Math.hypot((x - 1690) / 80, (y - 984) / 24), Math.hypot((x - 108) / 92, (y - 222) / 30), Math.hypot((x - 1884) / 40, (y - 230) / 30));
    return 1.25 - Math.min(lane, yard * 1.12) + 0.5 * lumps(x / 21, y / 17, 3);
};

const lawn = Array.from({ length: 7 }, (_, worn) => ramp("grass", mixed("#648f4e", "#8b8a50", worn / 7), mixed("#92b668", "#a2a462", worn / 7)));
const rough = ramp("grass", "#577f3c", "#8cab4e");
const mud = ramp("sand", "#6d5138", "#a07c54");

const layLand = (toys: Diorama): void => {
    toys.rises.push((x, y) => 30 * smooth(98, -60, y) * (0.8 + 0.5 * lumps(x / 160, 3, 2)));
    layGround(toys, (x, y) => {
        const [out, tone] = [outBy(x, y), lumps(x / 230, y / 150, 4) * 1.1 + lumps(x / 60, y / 48, 9) * 0.35 + 0.5];
        const step = Math.max(0, Math.min(11, Math.round(tone * 11)));
        if (out < 4) return lawn[Math.max(0, Math.min(6, Math.round(6 * smooth(-62, -14, out) * smooth(6, -10, out) * (0.55 + 2 * lumps(x / 34, y / 30, 12)))))][step];
        if (mudAt(x, y) > 0.5 || (pondAt(x, y) < 1.12 && pondAt(x, y) > 0)) return mud[step];
        return rough[step];
    }, (x, y) => toys.heightAt(x, y) - 17 * smooth(1.08, 0.84, pondAt(x, y)) - 2.4 * smooth(0.5, 0.9, mudAt(x, y)) * Number(outBy(x, y) > 8), 11);
    layWater(toys, shoreAt, pond, ["#2f6f80", "#43858e", "#6fa18f", "#98a67c"], -6, "water", 1.04);
};

const shearingShed = (): Mould => model("sheepdog shed", (mould) => {
    const boards = ["#8a735a", "#9c866a", "#7b664f"];
    for (let at = 0; at < 10; at++) mould.box({ kind: "wood", colour: of(boards, at * 7), along: 2 }, -45 + at * 10, -21, 0, 9.6, 3, 44, 0.8);
    for (const side of [-1, 1]) for (let at = 0; at < 4; at++) mould.box({ kind: "wood", colour: of(boards, at + side + 4), along: 2 }, side * 49, -15 + at * 9.6, 0, 3, 9.2, 46 + at * 1.6, 0.8);
    mould.box({ kind: "wood", colour: "#b98f5e", along: 1 }, 0, 0, -1, 98, 42, 2.6, 0.8);
    for (const x of [-48, 0, 48]) mould.box(timber, x, 20, -2, 5, 5, 53, 1);
    mould.box({ ...timber, along: 1 }, 0, 21, 48, 106, 5, 6, 1);
    mould.within(placed(moved(0, 0, 52), spun(0.16, 0)), () => {
        for (let at = 0; at < 12; at++) mould.box({ kind: "painted", colour: of(["#a5543c", "#b7664a", "#8f4a38", "#ad5b40"], at * 5) }, -52.4 + at * 9.6, 0, 0, 9.4, 56 + 2 * luck(2, at), 2.6, 1.1);
    });
    mould.box({ kind: "wood", colour: "#a8743f", along: 1 }, 24, 6, 12, 34, 18, 3, 1);
    for (const x of [10, 38]) mould.box(timber, x, 6, 0, 3, 14, 12, 0.8);
    for (const [x, y] of [[16, 3], [25, 8], [33, 4]] as const) mould.blob(wool("#e4d9c5"), x, y, 19, 7.4, 6, 5, 0.3, x, 1.8, 14);
    mould.tube(ink, [[-22, 12, 48], [-22, 12, 37]], 0.8, 5);
    mould.ball({ kind: "glow", colour: "#ffdb96", glow: 0.9 }, -22, 12, 35, 3);
});

const woolHill = (): Mould => model("sheepdog wool", (mould) => {
    for (let fleece = 0; fleece < 76; fleece++) {
        const share = (fleece + 0.5) / 76;
        const [turn, reach] = [fleece * 2.4, 38 * share ** 0.62 * (0.92 + 0.16 * luck(4, fleece))];
        const [x, y, z] = [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.8, 3 + 50 * (1 - share) ** 1.15];
        const thick = 6 + 3.6 * luck(6, fleece);
        mould.blob(wool(of(["#e2d5bd", "#d2c3a7", "#eadfca", "#c9b999", "#ddcfb6"], fleece * 3)), x, y, z, thick * 1.25, thick, thick * 0.86, 0.42, fleece * 1.7, 2.2, 14);
        if (fleece % 3 === 0) mould.tube(wool("#efe6d6"), Array.from({ length: 12 }, (_, step): Vec => [x + Math.cos(step * 0.9) * (0.6 + step * 0.42), y + thick * 0.8, z + Math.sin(step * 0.9) * (0.6 + step * 0.42)]), 1.3, 5);
    }
    mould.tube(timber, [[6, 4, 40], [22, 4, 78]], 1.5, 7);
    mould.tube(timber, [[17, 4, 80], [27, 4, 76]], 1.7, 7);
});

const jumper = (mould: Mould, z: number, [thick, deep, high]: Vec, [one, other]: readonly [string, string]): void => {
    for (let row = 0; row < 9; row++) {
        const reach = 1 - 0.018 * Math.abs(row - 4) ** 1.6;
        mould.ball({ kind: "cloth", colour: of([one, one, other], row) }, -13.4 + row * 3.35, 0, z, thick, deep * reach, high * reach);
    }
};
const knits = [["#c9473f", "#f0dcb4"], ["#3f7fa8", "#efc25a"], ["#5a9b62", "#f0dcb4"]] as const;
const hungJumper = (variant: number): Mould => model(`sheepdog hung ${variant}`, (mould) => {
    const tones = knits[variant];
    mould.within(moved(0, 0, -11), () => {
        jumper(mould, 0, [2.7, 3.4, 10], tones);
        for (const [x, tilt] of [[-10, 0.24], [-5, -0.05], [6, 0.05], [11, -0.24]] as const) mould.within(placed(moved(x, 0, -8), spun(tilt, 1)), () => {
            mould.tube({ kind: "cloth", colour: tones[0] }, [[0, 0, 0], [0, 0, -9]], 2.7, 9);
            mould.tube({ kind: "cloth", colour: tones[1] }, [[0, 0, -8.6], [0, 0, -11]], 3.1, 9);
        });
        mould.tube({ kind: "cloth", colour: tones[1] }, [[13.6, 0, 1], [18, 0, 4.4]], 5.4, 12);
    });
});

const face = (mould: Mould, x: number, z: number, tilt: number, tone: string, aside = 0): void =>
    mould.within(placed(moved(x, 0, z), spun(aside), spun(tilt, 1)), () => {
        const skin = clay(tone);
        mould.ball(skin, 0, 0, 0, 8.2, 5.4, 5.9);
        mould.ball(skin, 5, 0, -0.8, 4.6, 4, 3.9);
        for (const side of [-1, 1]) {
            mould.within(placed(moved(-3.4, side * 4.4, 1.6), spun(side * 0.42), spun(side * -0.2, 0)), () => mould.ball(skin, 0, side * 4, 0, 2.3, 5, 1.4));
            const turn = side * 0.72;
            eye(mould, 1.4 + Math.cos(turn) * 4.9, Math.sin(turn) * 6, 3.4, 1.75, turn, gloss("#f3ead8"));
            eye(mould, 2.6 + Math.cos(turn) * 4.9, Math.sin(turn) * 6.2, 3.5, 0.95, turn, pupil);
        }
    });

const strides = [[0, 0, 0, 0], [6, -6, -5, 7], [-6, 6, 7, -5], [0, 0, 1, -1], [9, 8, -10, -9]] as const;
const ewe = (isBlack: boolean, pose: number): Mould => model(`sheepdog ewe ${isBlack} ${pose}`, (mould) => {
    const [jumps, dark] = [pose === 4, isBlack ? "#2f2932" : "#4b3f42"];
    const up = jumps ? 5 : 0;
    const coat = wool(isBlack ? "#544c5b" : "#ebe1cd");
    for (const [leg, step] of strides[pose].entries()) {
        const [hipX, side] = [leg < 2 ? 9.5 : -10.5, leg % 2 ? 1 : -1];
        const foot: Vec = [hipX + step, side * 6.4, jumps ? 6 : step > 0 ? 3.2 : 1.2];
        mould.tube(clay(dark), [[hipX, side * 6, 16 + up], [hipX + step * 0.4 + (jumps ? 0 : 1), side * 6.4, 8 + up], foot], 2.3, 8);
        mould.ball(ink, foot[0] + 0.7, foot[1], foot[2], 2.9, 2.5, 1.9);
    }
    mould.ball(coat, 0, 0, 21 + up, 17, 12.4, 12);
    for (let curl = 0; curl < 30; curl++) {
        const [turn, high] = [curl * 2.4, 1 - 1.5 * ((curl + 0.5) / 30)];
        const out = Math.sqrt(1 - high * high);
        mould.ball(curl % 3 ? coat : wool(isBlack ? "#463f4c" : "#ddd1ba"), Math.cos(turn) * out * 15.6, Math.sin(turn) * out * 11, 21 + up + high * 10.6, 5.6 + 1.2 * luck(3, curl));
    }
    mould.ball(coat, -18.6, 0, 21 + up, 3.6, 3.2, 4.6);
    const [x, z] = pose === 3 ? [21, 8.6] : [22, 27 + up];
    face(mould, x, z, pose === 3 ? 0.95 : 0.3, dark);
    mould.ball(coat, x - 4.4, 0, z + 5.4, 5.6, 5.2, 4.4);
    if (!isBlack) return;
    mould.tube(gloss("#c9473f"), Array.from({ length: 17 }, (_, step): Vec => [x - 6.6 + Math.cos((step / 16) * whole) * 1.4, Math.sin((step / 16) * whole) * 6.6, z - 4 + Math.cos((step / 16) * whole) * 5]), 1.2, 6);
    mould.lathe(brass, x - 3, 0, z - 16, eased([[0, 0], [6.4, 0], [5, 3.2], [3.8, 7], [0, 8.4]], [0, 0.8, 1, 1.4, 0]), 16);
});

const knitted = (looks: boolean): Mould => model(`sheepdog knitted ${looks}`, (mould) => {
    const [tone, tones] = ["#dcb497", knits[0]];
    for (const x of [-10, 9.5]) for (const side of [-1, 1]) {
        mould.tube(clay(tone), [[x, side * 5.4, 14], [x + 0.8, side * 5.8, 1.6]], 2, 8);
        mould.tube({ kind: "cloth", colour: tones[0] }, [[x, side * 5.2, 15], [x + 0.4, side * 5.7, 8]], 3.4, 9);
        mould.tube({ kind: "cloth", colour: tones[1] }, [[x + 0.4, side * 5.7, 8.6], [x + 0.5, side * 5.8, 6]], 3.9, 9);
        mould.ball(ink, x + 1.4, side * 5.8, 1.5, 2.8, 2.4, 1.8);
    }
    jumper(mould, 19, [3, 10, 9.6], tones);
    mould.ball(clay(tone), -15.4, 0, 20, 3, 6, 6);
    mould.tube(clay(tone), [[-17, 0, 22], [-20.4, 0, 19]], 1.5, 7);
    mould.tube(clay(tone), [[11, 0, 22], [19.4, 0, 29]], 4.4, 10);
    mould.tube({ kind: "cloth", colour: tones[1] }, [[13, 0, 22.6], [16.6, 0, 26]], 5.8, 12);
    face(mould, 21.6, 32.6, 0.25, tone, looks ? 1.2 : 0.2);
    mould.blob(wool("#ebe1cd"), 19, 0, 38.6, 3.6, 3.2, 2.8, 0.4, 3);
});

const penSpot = (turn: number, reach: number, z: number): Vec => [Math.cos(turn) * reach, Math.sin(turn) * reach, z];
const layHurdles = ({ loose }: Diorama, from: number, colour: string): void => {
    for (let stake = 0; stake <= 10; stake++) loose.tube({ kind: "wood", colour: "#8a6642", along: 2 }, [penSpot(from + (stake / 10) * Math.PI, 88, -3), penSpot(from + (stake / 10) * Math.PI, 88.6, 26 + 4 * luck(from, stake))], 2.5, 8);
    for (let rod = 0; rod < 6; rod++) if (rod !== 3) loose.tube({ kind: "wood", colour: of(["#b78f63", "#a27a50", "#c8a678"], rod) }, Array.from({ length: 81 }, (_, step) => penSpot(from + (step / 80) * Math.PI, 88 + 2.8 * Math.sin((step / 8) * Math.PI + (rod % 2) * Math.PI), 3 + rod * 4 + 0.7 * Math.sin(step * 0.5 + rod))), 2.1, 6);
    loose.tube({ kind: "painted", colour }, Array.from({ length: 49 }, (_, step) => penSpot(from + (step / 48) * Math.PI, from ? 85.4 : 91.4, 15)), 3.5, 10);
};
const layPen = (toys: Diorama, colour: string): void => {
    const straw = (tone: string): Skin => ({ kind: "sand", colour: tone });
    toys.swell(0, 0, 88, 88, [[0, 0.8, straw("#bb9a5e")], [0.5, 0.8, straw("#ae8c54")], [0.8, 0.7, straw("#97774b")], [0.97, 0.4, straw("#7f6040")], [1.05, -0.4, straw("#7f6040")]], 0.015);
    for (let stalk = 0; stalk < 120; stalk++) {
        const [turn, reach, lies] = [stalk * 2.4, 80 * Math.sqrt((stalk + 0.5) / 120), luck(6, stalk) * whole];
        const [x, y] = [Math.cos(turn) * reach, Math.sin(turn) * reach];
        toys.loose.tube(clay(of(["#e3c06a", "#cfa450", "#efd28a"], stalk)), [[x - Math.cos(lies) * 6, y - Math.sin(lies) * 5, 1.2], [x + Math.cos(lies) * 6, y + Math.sin(lies) * 5, 1.8]], 0.75, 4);
    }
    layHurdles(toys, Math.PI, colour);
};
const layGate = (toys: Diorama, colour: string): void => {
    layHurdles(toys, 0, colour);
    for (const side of [-1, 1]) toys.loose.box(timber, side * 14, 91, -3, 5, 5, 26, 1);
    toys.facing(0, 95, 21, () => {
        toys.loose.box({ kind: "wood", colour: "#7c5938", along: 1 }, 0, 0, -3, 44, 33, 5, 3);
        toys.loose.box({ kind: "wood", colour: "#a37a4c", along: 1 }, 0, 0, 0, 37, 26, 3.4, 2);
    });
};
export const penToy = (context: Paint, { x, y }: Point, colour: string, isFront: boolean): boolean => {
    let isLaid = false;
    inWeather(dawn, () => (isLaid = drawToy(context, `sheepdog pen ${colour} ${isFront}`, x, y, [250, 240, 6], (toys) => (isFront ? layGate : layPen)(toys, colour))));
    return isLaid;
};

const ways = 16;
const wayOf = (angle: number): number => ((Math.round((angle / whole) * 8) % 8) + 8) % 8;
const faced = (mould: () => Mould, way: number, size: number): Build => (toys) => toys.put(mould(), 0, 0, { size, turn: (way / ways) * whole });
const eweBox: Box = [92, 84, 8, 3];
const eweOf = (isBlack: boolean, pose: number, way: number): Wanted => ({ key: `sheepdog ewe ${isBlack} ${pose} ${way}`, box: eweBox, build: faced(() => ewe(isBlack, pose), way, 1.05), floats: pose === 4 });
const poses = ["run", "stand", "sit"] as const;
const collieOf = (pose: number, way: number): Wanted => ({ key: `sheepdog collie ${pose} ${way}`, box: [150, 136, 14, 4], build: faced(() => dog(1, poses[pose]), way, 1.8) });
const eachWay = Array.from({ length: ways }, (_, way) => way);
const herd = (): Wanted[] => [...[false, true].flatMap((isBlack) => [0, 1, 2, 3, 4].flatMap((pose) => eachWay.map((way) => eweOf(isBlack, pose, way)))), ...[0, 1, 2].flatMap((pose) => eachWay.map((way) => collieOf(pose, way)))];
const show = (context: Paint, { key, box, build, floats }: Wanted, x: number, y: number, others: () => readonly Wanted[]): boolean => drawToy(context, key, x, y, box, build, { floats, others });

interface Gait extends Point {
    angle: number;
    gone: number;
    low: number;
    turn?: number;
    rests?: boolean;
}
const steadyWay = (gait: Gait): number => {
    const turn = (gait.angle / whole) * ways;
    if (gait.turn === undefined || Math.abs(turn - gait.turn) > 0.65) gait.turn = Math.round(turn);
    return ((gait.turn % ways) + ways) % ways;
};
export const eweToy = (context: Paint, gait: Gait, isBlack: boolean, lift: number, now: number): boolean => {
    const { x, y, gone, low } = gait;
    gait.rests = low > (gait.rests ? 0.4 : 0.7);
    const pose = lift > 5 ? 4 : gait.rests ? (Math.sin(now / 1500 + Math.round((x + y) / 60)) > -0.5 ? 3 : 0) : [0, 1, 0, 2][Math.floor(gone / 12) % 4];
    if (pose === 4) shade(context, x + 6 + lift * 0.3, y + 16, 27, 10, 0, 0.5);
    return show(context, eweOf(isBlack, pose, steadyWay(gait)), x, y + 12 - lift - Number(pose === 1 || pose === 2) * 1.6, herd);
};
export const homeToy = (context: Paint, x: number, y: number, isBlack: boolean, seed: number, now: number): boolean => show(context, eweOf(isBlack, Math.sin(now / 1100 + seed * 2.3) > 0.2 ? 3 : 0, [0, 8, 1, 7, 15, 9][seed % 6]), x, y + 11, herd);
export const collieToy = (context: Paint, gait: Gait): boolean => {
    const { x, y, angle, gone, low } = gait;
    const pose = low > 0.97 ? 2 : low > 0.5 ? 1 : Math.floor(gone / 34) % 2;
    return show(context, collieOf(pose, steadyWay(gait)), x + Math.cos(angle) * 9, y + 21 + Math.sin(angle) * 9 - Number(pose === 0) * 3, herd);
};

const walk: readonly Flat[] = [[42, 930], [64, 948], [84, 936], [94, 914], [128, 904], [112, 896], [66, 900], [34, 880], [22, 820], [26, 720], [14, 640], [24, 560], [40, 548], [48, 600], [40, 700], [46, 790], [30, 860], [34, 904]];
const walkFrom = walk.reduce((far, [x, y], at) => [...far, far[at] + Math.hypot(walk[(at + 1) % walk.length][0] - x, walk[(at + 1) % walk.length][1] - y)], [0]);
const onWalk = (far: number): readonly [x: number, y: number, angle: number] => {
    const along = ((far % walkFrom[walk.length]) + walkFrom[walk.length]) % walkFrom[walk.length];
    const at = walkFrom.findIndex((from) => from > along) - 1;
    const [[fromX, fromY], [toX, toY]] = [walk[at], walk[(at + 1) % walk.length]];
    const share = (along - walkFrom[at]) / (walkFrom[at + 1] - walkFrom[at]);
    return [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share, Math.atan2(toY - fromY, toX - fromX)];
};
const paddler = (isMother: boolean, pose: number, way: number): Wanted => ({
    key: `sheepdog duck ${isMother} ${pose} ${way}`,
    box: [62, 56, 6, 2],
    build: (toys) => toys.put(isMother ? duck(0, pose === 2) : duckling(pose === 2), 0, 0, { size: isMother ? 0.86 : 0.62, turn: (way / 8) * whole, leaning: [-0.09, 0.09, 0][pose] }),
});
const paddlers = (): Wanted[] => [true, false].flatMap((isMother) => [0, 1, 2].flatMap((pose) => Array.from({ length: 8 }, (_, way) => paddler(isMother, pose, way))));

const mists = [[80, 860, 300, 90, 5200], [1500, 985, 460, 60, 6900], [520, 96, 460, 60, 6100], [1880, 420, 170, 190, 7300], [20, 420, 160, 180, 8100]] as const;
export const drawFarmLife = (context: Paint, now: number, gone: number): void => {
    drawPlume(context, steam, 1757, 88, now, 0.46);
    const crows = (now / 1000) % 9;
    const pose = crows < 0.5 ? 2 : crows < 2 ? 1 : crows < 2.6 ? 2 : 0;
    const cockOf = (at: number): Wanted => ({ key: `sheepdog cock ${at}`, box: [66, 74, 14], build: (toys) => toys.put(cock(at), 0, 0, { size: 0.92, turn: Math.PI - 0.35 }) });
    show(context, cockOf(pose === 2 && Math.floor(now / 90) % 2 ? 0 : pose), 1838, 104, () => [0, 1, 2].map(cockOf));
    const looks = Math.sin(now / 1700) > 0.1;
    const shorn = (isLooking: boolean): Wanted => ({ key: `sheepdog knitted ${isLooking}`, box: [104, 96, 12], build: (toys) => toys.put(knitted(isLooking), 0, 0, { size: 1.3, turn: 2.75 }) });
    show(context, shorn(looks), 1880, 966, () => [true, false].map(shorn));
    for (let place = 4; place >= 0; place--) {
        const [x, y, angle] = onWalk(now * 0.021 - place * 25 + (place ? 0 : 8));
        const isAfloat = pondAt(x, y) < 0.92;
        show(context, paddler(!place, isAfloat ? 2 : Math.floor(now / 190 + place) % 2, wayOf(angle)), x, y + (isAfloat ? 3 : 0), paddlers);
    }
    context.globalAlpha = 0.62 * Math.max(0.16, 1 - gone / 34000);
    for (const [kind, [x, y, wide, high, pace]] of mists.entries()) drawBank(context, "#ecf0ec", kind, x + Math.sin(now / pace + x) * 70, y + Math.cos(now / pace / 1.3) * 8, wide * 2, high * 2);
    context.globalAlpha = 1;
};

const leafTones = ["#6f9c48", "#5d8f45", "#87a84f", "#4f8146"];
const trees = [[300, 74, 1.25], [374, 98, 0.9], [256, 40, 1.1], [588, 66, 1.2], [757, 92, 0.85], [902, 56, 1.25], [1020, 90, 0.9], [958, 50, 1.1], [1298, 88, 0.95], [1246, 52, 1.25], [1900, 356, 1.2], [1882, 424, 0.85], [1912, 480, 1.1], [1902, 706, 1.25], [1884, 772, 0.85], [4, 372, 1.1], [-2, 470, 0.9], [-4, 742, 1.15], [-45, 300, 1.8], [-42, 590, 1.7], [440, -44, 1.7], [800, -46, 1.8], [1140, -40, 1.7]] as const;
export const layFarm = (toys: Diorama, posts: readonly Flat[]): void => {
    const random = seeded(47);
    toys.blades = 4.6;
    layLand(toys);
    fenced(toys, "rails", [...posts, posts[0]], { seed: 4 });
    for (const [at, line] of ([[[470, 98], [520, 40], [556, -40]], [[556, 30], [700, 22], [850, 34], [1080, 20]], [[1080, 20], [1124, 60], [1150, 100]]] as const).entries()) fenced(toys, "wall", line, { size: 0.72, tint: "#c9c0ae", seed: at + 2 });
    for (const [at, [x, y, size]] of trees.entries()) toys.put((at % 3 ? oak : tree)(at % 4), x, y, { size, turn: at * 1.9, tint: of(leafTones, at * 3) });
    toys.put(barn(true), 90, 150, { size: 1.5, turn: 0.06, tint: "#b0463a", other: "#75616a" });
    toys.light([90, 226, 30], 80, "#ffd08a", 0.32);
    for (const [variant, x, y, size, turn] of [[0, 206, 150, 0.74, 0.3], [0, 236, 126, 0.7, -0.5], [2, 190, 104, 0.84, 1], [1, 38, 236, 0.66, 0.2], [1, 40, 236, 0.6, 1.2]] as const) toys.put(bale(variant), x, y, { size, turn, z: x === 40 ? 14 : 0 });
    for (const [at, [x, y, turn]] of ([[88, 238, 2.6], [120, 226, 0.5], [70, 268, 5.6], [142, 222, 3.6]] as const).entries()) toys.put(hen(at, at % 2 === 0), x, y, { size: 0.6, turn });
    toys.put(farmhouse(true), 1826, 152, { size: 1.6, tint: "#cdbd9f", other: "#667089" });
    lanterns(toys, [[96, 262], [560, 90], [1884, 590], [960, 88], [30, 660], [1364, 92], [1872, 320], [300, 1014]]);
    toys.light([1776, 208, 16], 60, "#ffc46a", 0.55);
    for (let step = 0; step < 6; step++) toys.put(flagstone(step), 1817 + step * 5 + 4 * Math.sin(step * 2), 192 + step * 15, { size: 0.6 + 0.12 * luck(2, step), turn: step, tint: "#cbbfa9" });
    for (let head = 0; head < 9; head++) toys.put(cabbage(head), 1862 + (head % 3) * 20, 212 + Math.floor(head / 3) * 17, { size: 0.62 + 0.1 * luck(3, head), turn: head, tint: "#a9d07a" });
    fenced(toys, "wattle", [[1846, 268], [1912, 262]], { size: 0.62, seed: 7 });
    for (let head = 0; head < 26; head++) toys.put(bloom(of([0, 3, 0], head)), 1768 + 38 * luck(5, head), 186 + 20 * luck(6, head), { size: 0.62 + 0.2 * luck(7, head), turn: head, tint: of(["#f2c53d", "#f6d668", "#e9a93c"], head) });
    for (const [x, y] of [[1558, 92], [1722, 118]] as const) toys.loose.post(timber, x, y, -3, 2.6, 66, 1);
    toys.loose.tube(clay("#d9ccb0"), Array.from({ length: 17 }, (_, step): Vec => [1558 + 10.25 * step, 92 + 1.625 * step, 60 - 44 * (step / 16) * (1 - step / 16)]), 0.8, 5);
    for (const [share, hung, size] of [[0.2, hungJumper(1), 1.55], [0.55, hungJumper(2), 1.55], [0.84, laundry(4), 0.9]] as const) toys.put(hung, 1558 + 164 * share, 92 + 26 * share, { size, turn: 0.15, z: 60 - 44 * share * (1 - share), tint: "#d98a5a" });
    toys.put(shearingShed(), 1850, 866, { size: 1.14 });
    toys.light([1824, 884, 34], 80, "#ffc878", 1);
    toys.put(woolHill(), 1806, 944, { size: 0.96 });
    for (const [variant, x, y, size] of [[0, 1852, 922, 0.6], [3, 1908, 916, 0.62]] as const) toys.put(sack(variant), x, y, { size, turn: x, tint: "#e2cfa6" });
    toys.put(tractor(), 36, 506, { size: 0.76, turn: 1.5, tint: "#4f8a4a", other: "#e0b23f" });
    for (const [x, y, size] of [[1768, 992, 0.8], [1752, 984, 0.74], [1782, 982, 0.74]] as const) toys.put(churn(), x, y, { size });
    toys.loose.within(placed(moved(150, 958, 5), spun(-2.75), sized(1, 0.8, 0.8)), () => {
        toys.loose.box({ kind: "wood", colour: "#b28a5a", along: 1 }, 24, 0, 0, 66, 15, 3, 1);
        for (const x of [2, 50]) for (const side of [-1, 1]) toys.loose.post(timber, x, side * 7, -18, 2, 25, 0.8);
    });
    for (let at = 0; at < 34; at++) {
        const turn = at * 0.63 + 0.5 * luck(9, at);
        const [x, y] = [pond.x + Math.cos(turn) * shoreAt(turn) * pond.wide * 1.06, pond.y + Math.sin(turn) * shoreAt(turn) * pond.high * 1.08];
        if (x < -10 || Math.hypot(x - 40, y - 886) < 26 || Math.hypot(x - 148, y - 956) < 20) continue;
        if (at % 3) toys.put(fieldstone(at), x, y, { size: 0.5 + 0.4 * luck(2, at), turn: at, z: -4, tint: of(["#b7ad9a", "#9f9a8c", "#c7baa0"], at) });
        else if (y < 940) toys.put(reed(at), x, y, { size: 0.66 + 0.24 * luck(4, at), turn: at, z: -4 });
    }
    for (const [at, [x, y]] of ([[60, 912], [150, 916], [48, 930]] as const).entries()) toys.put(lily(at), x, y, { size: 0.62, turn: at * 2, z: -5.4, tint: "#6fa24a", other: "#f0a9c0" });
    const strewn = (count: number, isRight: (x: number, y: number, out: number) => boolean, put: (x: number, y: number, at: number) => void) => {
        for (let at = 0, tries = 0; at < count && tries < count * 40; tries++) {
            const [x, y] = [between(random, -10, 1930), between(random, 8, 1030)];
            if (!isRight(x, y, outBy(x, y)) || mudAt(x, y) > 0.35 || pondAt(x, y) < 1.15 || (x > 1740 && y > 100 && y < 206) || (x < 176 && y > 60 && y < 220)) continue;
            put(x, y, at++);
        }
    };
    strewn(34, (x, y, out) => out > 16 && lumps(x / 70, y / 60, 5) > 0.08 && !(x > 1700 && y < 300), (x, y, at) => toys.put(bush(at % 4), x, y, { size: 0.55 + 0.5 * random(), turn: at, tint: pick(random, leafTones) }));
    strewn(420, (_x, _y, out) => out > 3 && (out < 14 || random() < 0.5), (x, y, at) => toys.put(tuft(), x, y, { size: 0.7 + 0.8 * random(), turn: at, tint: pick(random, ["#7da650", "#93b45a", "#6a9648"]) }));
    strewn(150, (_x, _y, out) => out > -24 && out < -3, (x, y, at) => toys.put(tuft(), x, y, { size: 0.45 + 0.4 * random(), turn: at, tint: pick(random, ["#93b45c", "#a3bd66"]) }));
    strewn(130, (x, y, out) => out > 8 && lumps(x / 55, y / 45, 8) > 0.1, (x, y, at) => toys.put(bloom(at % 2 ? 1 : 4), x, y, { size: 0.42 + 0.24 * random(), turn: at, tint: pick(random, ["#f0e2c4", "#efc64f", "#dd8fb2"]) }));
};

import type { Point } from "../../Contract.ts";
import { shade } from "../../Scenery.ts";
import { drawStill, ease } from "../../Theme.ts";
import { clay, egg, gloss, limb, pupil, sculpt, sides, where } from "../Clay.ts";
import type { Place } from "../Front.ts";
import { Front, flatToy, showToy, standing } from "../Front.ts";
import { guest, handOf, type Look, person } from "../Folk.ts";
import * as indoors from "../Indoors.ts";
import { curve } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { statue } from "../Outdoors.ts";
import { facade, ink, pendant, petalled, plank, timber, whole } from "../Props.ts";
import type { Wanted } from "../Toys.ts";
import { hasToys, keepToys, layAhead } from "../Toys.ts";
import { drawStage } from "./SpotScenes.ts";
import type { Thing } from "./SpotThings.ts";

type Paint = CanvasRenderingContext2D;
export interface Shows {
    scene: number;
    mirrored: boolean;
    sides: readonly [left: readonly Thing[], right: readonly Thing[]];
    keys: readonly [left: string, right: string];
}

const openings: readonly Point[] = [{ x: 60, y: 166 }, { x: 1008, y: 166 }];
const [wide, high, back, rim] = [852, 610, 700, 30];
const hall = new Front({ foot: 1062, horizon: 890, deep: back, tall: 1150, sky: "room", seed: 7, mood: { lamp: [-0.5, 0.62, 0.62], tint: [1.04, 1, 0.94], front: 1.5, exposure: 1.1, pool: [960, -200, 1500, 0.2] } });

const gold: Skin = { kind: "metal", colour: "#dba645" };
const deepGold: Skin = { kind: "metal", colour: "#b98238" };
const damask = "#5b7f6c";
const panelled: Skin = { kind: "painted", colour: "#3b5b4d" };

const ringOf = (x: number, y: number, reach: number): readonly (readonly [spot: Flat, out: Flat])[] =>
    [[x + wide - reach, y + reach, -0.25], [x + wide - reach, y + high - reach, 0], [x + reach, y + high - reach, 0.25], [x + reach, y + reach, 0.5]].flatMap(([atX, atY, from], corner) => {
        const next = [[x + wide, y + high / 2], [x + wide / 2, y + high], [x, y + high / 2], [x + wide / 2, y]][corner] as [number, number];
        return [...Array.from({ length: 7 }, (_, step): readonly [Flat, Flat] => { const turn = (from + step / 24) * whole; const out: Flat = [Math.cos(turn), Math.sin(turn)]; return [[atX + out[0] * reach, atY + out[1] * reach], out]; }), [next, [Math.round(Math.cos((from + 0.25) * whole)), Math.round(Math.sin((from + 0.25) * whole))]] as readonly [Flat, Flat]];
    });

const layFrame = (loose: Mould, { x, y }: Point): void => {
    const loop = ringOf(x, y, 10);
    const profile: readonly (readonly [Skin, readonly Flat[]])[] = [
        [gold, [[-0.4, -3], [0, 9], [2.4, 13], [5, 9]]],
        [deepGold, [[5, 9], [8, 6], [12, 9]]],
        [gold, [[12, 9], [13, 16], [19, 26], [25, 25], [28.6, 17], [rim, 3], [rim, -6]]],
    ];
    for (const [skin, steps] of profile) {
        loose.wear(skin);
        loose.weave(loop.length, steps.length, (at, ring) => {
            const [[atX, atY], [outX, outY]] = loop[at];
            const [out, up] = steps[ring];
            const [before, after] = [steps[Math.max(0, ring - 1)], steps[Math.min(steps.length - 1, ring + 1)]];
            const [far, rise] = [after[0] - before[0], after[1] - before[1]];
            const long = Math.hypot(far, rise);
            loose.corner(atX + outX * out, atY + outY * out, up, (-rise / long) * outX, (-rise / long) * outY, far / long);
        }, true);
    }
    for (let bead = 0; bead < 66; bead++) for (const atY of [y - 8, y + high + 8]) loose.ball(gold, x + 6 + (bead * (wide - 12)) / 65, atY, 8, 3, 3, 3);
    for (let bead = 1; bead < 47; bead++) for (const atX of [x - 8, x + wide + 8]) loose.ball(gold, atX, y + 6 + (bead * (high - 12)) / 47, 8, 3, 3, 3);
    const shell = (atX: number, atY: number, turn: number, size: number) => loose.within(placed(moved(atX, atY, 22), spun(turn), sized(size)), () => {
        for (let lobe = 0; lobe < 7; lobe++) loose.within(spun((lobe - 3) * 0.42), () => loose.ball(gold, 0, -15, 3, 4.6, 11 - Math.abs(lobe - 3) * 0.8, 5));
        for (const side of sides) { loose.ball(deepGold, side * 9, 5, 3, 6, 6, 4.6); loose.ball(gold, side * 9, 5, 5.6, 3, 3, 3.6); loose.tube(gold, curve([side * 14, 4, 2], [side * 30, 9, 3], [side * 38, -1, 1], 9), (share) => 4 - 3 * share, 9); }
        loose.ball(gold, 0, 3, 5, 6, 6, 5);
    });
    for (const [side, up] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) shell(x + wide / 2 + side * (wide / 2 + 13), y + high / 2 + up * (high / 2 + 13), Math.atan2(side, -up), 0.94);
    shell(x + wide / 2, y - 18, 0, 1.24);
    for (const side of sides) loose.within(placed(moved(x + wide / 2 + side * (wide / 2 + 17), y + high / 2, 24), sized(0.9)), () => { petalled(loose, gold, 8, 8, 1, 6, 3.6, 3); loose.ball(gold, 0, 0, 3, 5, 5, 3.4); });
    loose.box(gold, x + wide / 2, y + high + 18, 20, 168, 21, 7, 4);
    for (let line = 0; line < 2; line++) loose.box({ kind: "clay", colour: "#6d4c22" }, x + wide / 2, y + high + 14.5 + line * 7, 27, 118 - line * 44, 1.8, 0.6, 0.3);
};

const portrait = (mould: Mould): void => {
    const flesh = clay("#efc6a0");
    mould.box({ kind: "metal", colour: "#d29d40" }, 0, 0, 0, 104, 124, 8, 4);
    mould.box({ kind: "cloth", colour: "#54685c" }, 0, 0, 7, 84, 104, 2, 1);
    mould.ball(clay("#7b3f4c"), 0, 48, 8, 36, 25, 6);
    mould.ball(clay("#f0e2c8"), 0, 31, 11, 17, 9, 4);
    mould.ball(clay("#6b4128"), 0, -15, 7, 25, 27, 6);
    mould.ball(clay("#6b4128"), 0, -38, 9, 13, 11, 6);
    mould.box(flesh, 0, 17, 9, 11, 20, 5, 4);
    mould.ball(flesh, 0, -7, 11, 17.4, 21, 7);
    for (const side of sides) {
        mould.ball(pupil, side * 6.6, -10, 17.4, 2, 2.6, 1.4);
        mould.tube(clay("#5b3722"), [[side * 3.6, -16, 17], [side * 7, -17.6, 16.6], [side * 10.4, -15.4, 15]], 0.9, 5);
        mould.ball(clay("#e79a86"), side * 10, -1, 15.6, 3.8, 2.8, 1.4);
        mould.tube(ink, curve([0, 1.4, 19.6], [side * 13, 8, 18.4], [side * 17, -5, 17], 11), (share) => 2.9 - 2 * share, 8);
        mould.ball(gold, side * 16.6, 3, 11, 2, 2, 2);
    }
    mould.ball(flesh, 0, -3.4, 19, 2.6, 3.4, 2.4);
    mould.tube(clay("#b8443c"), curve([-4, 7, 18], [0, 9, 18.6], [4, 7, 18], 7), 1.2, 6);
};

const smock: Look = { legs: "stand", arms: "reach", head: "flat", hat: "#b8503f", shirt: "#e9dcc0", trousers: "#5f7a94", apron: "#7f9bb0", beard: "full", hair: "#c5beb4", glasses: true };
const layRestorer = ({ toys, on }: { toys: Place["toys"]; on: (x: number, row: number, away?: number) => Vec }): void => {
    const { loose } = toys;
    const [x, y] = on(322, 985);
    for (const [foot, footY] of [[-46, 10], [46, 10], [0, -70]]) loose.tube(timber, [[x + foot, y + footY, 0], [x + foot * 0.16, y - 8, 178]], 4, 10);
    loose.box(plank, x, y + 9, 40, 112, 16, 7, 2);
    facade(loose, x, y + 2, 108, () => loose.within(spun(-0.1, 0), () => portrait(loose)));
    const stand: Vec = [x - 124, y + 4, 39];
    toys.put(indoors.ladder(1, 3), stand[0], stand[1], { size: 1.16, turn: 1.57, tint: "#c98f56" });
    const [size, turn] = [2.7, -1.15];
    toys.put(person(smock), stand[0], stand[1], { size, turn, z: stand[2] });
    const [handX, handY, handZ] = handOf(smock, 1).map((part) => part * size);
    const hand: Vec = [stand[0] + Math.cos(turn) * handX - Math.sin(turn) * handY, stand[1] + Math.sin(turn) * handX + Math.cos(turn) * handY, stand[2] + handZ];
    loose.tube(plank, [[hand[0] - 9, hand[1], hand[2] - 5], [hand[0] + 19, hand[1] - 1, hand[2] + 8]], 1.8, 7);
    loose.ball(ink, hand[0] + 21, hand[1] - 1, hand[2] + 9, 3.4, 2.8, 2.8);
    for (const [at, [dx, dy, tone]] of ([[-186, 22, "#b8503f"], [-166, 40, "#4a78a0"], [-198, 46, "#dba645"]] as const).entries()) toys.put(indoors.pail(0), x + dx, y + dy, { size: 0.95 + at * 0.06, tint: tone });
};

const bench: Point = { x: 960, y: 978 };
const child = 950;
const childSize = 1.46;
const layBench = ({ toys, on }: Parameters<typeof layRestorer>[0]): void => {
    const { loose } = toys;
    const [x, y] = on(bench.x, bench.y);
    const leather = gloss("#a8463e");
    loose.box(leather, x, y - 34, 32, 336, 74, 19, 9);
    for (const side of [-1, 0, 1]) for (const deep of [-8, -60]) loose.lathe(gold, x + side * 142, y + deep, 0, eased([[0, 0], [9, 0], [7, 4], [4.4, 8], [4.4, 26], [8, 33], [0, 33]], 1.4), 18);
    loose.box(gold, x, y - 34, 28, 330, 68, 5, 2);
    for (let button = 0; button < 9; button++) for (const deep of [-14, -34, -54]) loose.ball(gloss("#8c3730"), x + (button - 4) * 36, y + deep, 51, 3.4, 3.4, 1.6);
    loose.within(placed(moved(x + child - bench.x, y - 34, 50), sized(childSize)), () => lyingChild(loose));
};
const jersey = "#e9b84a";
const jeans = "#4f7396";
const lyingChild = (mould: Mould): void => {
    const flesh = clay("#f3c9a4");
    sculpt(mould, { kind: "cloth", colour: jersey }, 1.5, [
        egg(-6, 0, 9.4, 17, 8.6, 8.4), egg(12, 0, 9, 11, 9, 9),
        ...sides.flatMap((side) => [...limb([[-15, side * 7, 12], [-27, side * 9.4, 3.6], [-33, side * 5.4, 13]], 3.3, 2.7, 1), ...limb([[16, side * 4.6, 8], [44, side * 5.4, 5]], 5, 4, 2)]),
    ], [
        { skin: { kind: "cloth", colour: jeans }, lumps: [where((x) => 7 - x)] },
        { skin: flesh, lumps: sides.map((side) => egg(-32, side * 5.4, 12, 5, 4.2, 6)) },
    ]);
    for (let stripe = 0; stripe < 3; stripe++) mould.within(placed(moved(-15 + stripe * 7.4, 0, 9.2), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "cloth", colour: "#f6ead0" }, 0, 0, 0, [[8.7 + stripe * 0.1, -1.3, 1, 0], [8.9 + stripe * 0.1, 0, 1, 0], [8.7 + stripe * 0.1, 1.3, 1, 0]], 30));
    mould.within(placed(moved(-32, 0, 24), spun(0.92), spun(0.12, 0)), () => {
        mould.ball(flesh, 0, 0, 0, 11.4, 11, 11.4);
        sculpt(mould, clay("#8a4f2c"), 1.3, [egg(0, -1.6, 2.2, 12.6, 12, 11.8), ...sides.map((side) => egg(side * 13.4, -4, 1, 5, 4.6, 8.4, 1))].concat([]), []);
        mould.ball(flesh, 0, 3.4, -2.4, 10.4, 9.6, 9.6);
        for (const side of sides) { mould.ball(pupil, side * 4, 12, -0.4, 1.6, 1, 2); mould.ball(clay("#ee9f8a"), side * 6.8, 10.6, -4.4, 2.4, 1, 1.7); mould.ball(gloss("#c8473c"), side * 11.6, -3, 6.4, 3, 3, 3); }
        mould.ball(flesh, 0, 13.4, -2.8, 1.8, 1.6, 1.6);
        mould.tube(clay("#b8554a"), curve([-3, 11.8, -6], [0, 12.6, -7.6], [3, 11.8, -6], 7), 0.7, 5);
    });
};
const shins = [0, 1, 2, 3, 4].map((pose): Wanted => ({
    key: `spot shins ${pose}`, box: [104, 92, 30, 6], floats: true,
    build: standing((toys) => toys.loose.within(sized(childSize), () => {
        for (const side of sides) {
            const tilt = -0.1 + side * 0.32 * Math.cos((pose / 4) * Math.PI);
            const foot: Vec = [Math.sin(tilt) * 25, side * 5.4, Math.cos(tilt) * 25];
            sculpt(toys.loose, { kind: "cloth", colour: jeans }, 1.5, limb([[0, side * 5.4, 0], foot], 4.2, 3.4, 1), []);
            toys.loose.within(placed(moved(...foot), spun(tilt + 0.3, 1)), () => { toys.loose.ball(gloss("#c8473c"), 3, 0, 3, 7.4, 4.4, 4.4); toys.loose.ball(clay("#f4ead8"), 3, 0, 5.8, 7.2, 4.2, 2.4); });
        }
    }), 0.16),
}));

const keeper: Look = { legs: "sit", arms: "lap", head: "peaked", hat: "#3c4d72", shirt: "#3f5279", trousers: "#35415f", beard: "moustache", hair: "#b9b2a8", asleep: true, build: 2 };
const seat: Point = { x: 1764, y: 978 };
const dozing = [0.02, -0.14, -0.3, -0.46].map((up, pose): Wanted => ({ key: `spot guard ${pose}`, box: [150, 226, 74], floats: true, build: standing((toys) => guest(toys, { ...keeper, up }, 0, 0, { size: 2.95, turn: 0.42, z: 0, cell: 1.4 }), 0.16) }));

const velvet = flatToy("spot curtain", [484, 644], (mould) => {
    mould.sheet({ kind: "cloth", colour: "#96313f" }, 73, 6, (across, down) => [(across - 0.5) * 452, 312 - down * 624, 10 + 11 * Math.sin(across * 7 * whole) + 3 * Math.sin(across * 17 * whole + 1)]);
    for (const [y, tone, reach] of [[286, "#e3b04a", 6], [272, "#c98f38", 3]] as const) mould.tube({ kind: "metal", colour: tone }, Array.from({ length: 73 }, (_, step): Vec => [(step / 72 - 0.5) * 452, y, 14 + 11 * Math.sin((step / 72) * 7 * whole)]), reach, 7);
    for (let tassel = 0; tassel < 44; tassel++) mould.tube({ kind: "cloth", colour: "#e3b04a" }, [[(tassel / 43 - 0.5) * 448, 290, 14 + 11 * Math.sin((tassel / 43) * 7 * whole)], [(tassel / 43 - 0.5) * 448, 306, 12 + 11 * Math.sin((tassel / 43) * 7 * whole)]], 2.6, 6);
});
const socket = flatToy("spot socket", [40, 40], (mould) => {
    mould.lathe(gold, 0, 0, 0, eased([[11.6, 4], [13, 9], [17, 6], [18, 0]], [0, 1.4, 2, 0]), 34);
    mould.lathe(clay("#1c2422"), 0, 0, 0, eased([[0, 2], [11, 3], [13, 5]], 1), 28);
});

const layHall = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    const on = (x: number, row: number): Vec => { const spot = place.on(x, row, hall.reachOf(row) - 2600); return [spot.x, spot.y, spot.z]; };
    place.flat(() => {
        const paper: Skin = { kind: "paper", colour: damask };
        for (const [from, to, crown, foot] of [[-120, 2040, -60, 162], [-120, 2040, 780, 816], [-120, 46, 150, 790], [926, 994, 150, 790], [1874, 2040, 150, 790]]) loose.box(paper, (from + to) / 2, (crown + foot) / 2, -14, to - from, foot - crown, 14, 0.6);
        const pale: Skin = { kind: "paper", colour: "#668a76" };
        for (let at = 0; at < 34; at++) if (Math.abs(at - 16.5) > 2) loose.within(placed(moved(at * 58 + 3, 113, 0), sized(0.5)), () => {
            for (let leaf = -2; leaf < 3; leaf++) loose.within(spun(leaf * 0.52), () => loose.ball(pale, 0, -15, 0, 5.6, 13 - Math.abs(leaf) * 1.6, 1.4));
            for (const side of sides) loose.tube(pale, curve([side * 5, 14, 0], [side * 38, 22, 0], [side * 40, -14, 0], 11), (share) => 3.4 - share * 2, 6);
        });
        for (const [y, tall, up, tone] of [[67, 13, 24, "#4d7463"], [77, 6, 14, "#d09a3c"], [83, 4, 7, "#4d7463"]] as const) loose.box({ kind: "painted", colour: tone }, 960, y, 0, 2160, tall, up, Math.min(4, tall / 2.4));
        for (const { x, y } of openings) {
            layFrame(loose, { x, y });
            for (const side of sides) loose.tube(deepGold, [[x + wide / 2 + side * 250, y - 26, 8], [x + wide / 2 + side * 250, 80, 6]], 1.7, 6);
            loose.within(moved(x + wide / 2, 0, 0), () => {
                for (const side of sides) loose.tube(gold, curve([side * 60, 104, 0], [side * 60, 92, 60], [side * 60, 112, 78], 9), 3.6, 9);
                loose.within(placed(moved(-122, 114, 80), spun(Math.PI / 2, 1)), () => loose.lathe(gold, 0, 0, 0, eased([[0, 0], [11, 0], [11, 244], [0, 244]], [0, 5, 5, 0], 5), 26));
                loose.box({ kind: "glow", colour: "#ffe9b4", glow: 0.5 }, 0, 124, 74, 226, 5, 12, 2);
            });
        }
        loose.box(panelled, 960, 850, -14, 2160, 84, 14, 1);
        for (let panel = 0; panel < 13; panel++) {
            const x = 960 + (panel - 6) * 160;
            loose.box({ ...panelled, colour: "#456a59" }, x, 846, 0, 136, 46, 6, 4);
            loose.box({ ...panelled, colour: "#355245" }, x, 846, 5, 116, 28, 2.4, 1.6);
        }
        loose.box({ ...panelled, colour: "#4d7463" }, 960, 811, 0, 2160, 13, 15, 5);
        loose.box(gold, 960, 819, 0, 2160, 3, 8, 1.4);
        loose.box({ ...panelled, colour: "#324e42" }, 960, 884, 0, 2160, 18, 12, 4);
    }, back);
    loose.box(clay("#a87343"), 960, -back / 2, -30, 2700, back + 260, 30, 1);
    place.tiles({ kind: "floor", colour: "#ffffff" }, ["#b5835a", "#bd8c63", "#ae7c53", "#c0926a"], [-60, 890, 1980, 1100], [124, 38], { high: 1 });
    for (const { x } of openings) for (const aside of [-90, 90]) { const lamp = place.on(x + wide / 2 + aside, 138, back - 90); toys.light([lamp.x, lamp.y, lamp.z], 300, "#ffd58a", 0.8); }
    const world = { toys, on };
    layRestorer(world);
    layBench(world);
    for (const [from, to] of [[520, 716], [1204, 1400], [1400, 1596]]) {
        const [one, other] = [on(from, 958), on(to, 958)];
        for (const [x, y] of [one, other]) loose.lathe(gold, x, y, 0, eased([[0, 0], [19, 0], [17, 5], [4.4, 9], [4, 76], [8, 80], [8, 85], [4, 87], [0, 100]], [0, 2, 4, 3, 2, 2, 2, 3, 0]), 24);
        pendant(loose, { kind: "cloth", colour: "#a8463e" }, [one[0] + 6, one[1], 80], [other[0] - 6, other[1], 80], 30, 6.4, 18);
    }
    const [chairX, chairY] = on(seat.x, seat.y);
    toys.put(indoors.chair(1), chairX, chairY - 30, { size: 2.7, turn: 0.42, tint: "#8a5a34", other: "#a8463e" });
    for (const [mould, x, row, size, tint] of [[indoors.houseplant(2), 60, 972, 2.35, "#4f7f92"], [indoors.houseplant(0), 1876, 962, 2, "#b98238"], [statue(2), 1652, 942, 1.4, "#e6dcc8"]] as const) { const [atX, atY] = on(x, row); toys.put(mould, atX, atY, { size, tint }); }
};

const inBoxes = (context: Paint, { scene, mirrored, sides: things, keys }: Shows, turn: number): boolean =>
    openings.map(({ x, y }, side) => {
        context.save();
        context.translate(x - 534, y - 400);
        const isDrawn = drawStage(context, `spot box ${turn} ${side}`, keys[side], scene, mirrored, things[side]);
        context.restore();
        return isDrawn;
    }).every(Boolean);

const drawCurtains = (context: Paint, open: number): boolean => {
    const closed = 1 - open;
    let isDrawn = true;
    for (const { x, y } of openings) for (const side of sides) {
        context.save();
        context.translate(x + wide / 2 - side * (wide / 2 + 14), y + high / 2);
        context.scale(side * Math.max(0.02, closed), 1);
        isDrawn = showToy(context, velvet, 218, 0) && isDrawn;
        context.restore();
    }
    return isDrawn;
};

const shades = [[0, 34, 0.4], [30, 0, 0.32], [0, -14, 0.16], [-14, 0, 0.16]] as const;
const shadeInside = (context: Paint): void => {
    for (const { x, y } of openings) for (const [toX, toY, strength] of shades) {
        const [fromX, fromY] = [toX < 0 ? x + wide : x, toY < 0 ? y + high : y];
        const soft = context.createLinearGradient(fromX, fromY, fromX + toX, fromY + toY);
        soft.addColorStop(0, `rgba(20, 16, 24, ${strength})`);
        soft.addColorStop(1, "rgba(20, 16, 24, 0)");
        context.fillStyle = soft;
        context.fillRect(fromX, fromY, toX || wide, toY || high);
    }
};

const drawSunlight = (context: Paint): void => {
    for (const x of [604, 1262, 1504]) drawStill(context, "halo spot sunlight", [x, 948, 460, 150], (still) => {
        still.filter = "blur(5px)";
        still.fillStyle = "rgba(255, 224, 158, 0.27)";
        still.transform(1, 0, 1.15, 1, 0, 0);
        for (const [from, to] of [[-46, -18], [-10, 26], [35, 60]]) for (let pane = 0; pane < 3; pane++) still.fillRect(-94 + pane * 64, from, 56, to - from);
    });
};

const drawPigeon = (context: Paint, now: number): void => {
    const walk = (now / 26) % 3400;
    const far = Math.floor(walk / 850) * 680 + Math.min(walk % 850, 680);
    if (far > 2100) return;
    const [beat, rests] = [walk % 170, walk % 850 >= 680];
    const step = rests ? 0 : Math.floor(beat / 17) % 2;
    const wall = new Path2D();
    wall.rect(0, 76, 1920, 61);
    for (const x of [344, 1323]) wall.roundRect(x, 99, 254, 25, 8);
    context.save();
    context.clip(wall, "evenodd");
    drawStill(context, `shadow spot pigeon ${step}`, [-90 + far - (rests ? 0 : beat % 17 < 8 ? 3 : -3), 110 + (rests ? 3 * Math.sin(beat / 9) : 0), 130, 96], (still) => {
        still.filter = "blur(1.8px)";
        still.globalAlpha = 0.34;
        still.fillStyle = "#0b1a14";
        still.beginPath();
        still.ellipse(-4, 3, 26, 14, 0.14, 0, whole);
        still.moveTo(31, -15);
        still.arc(21, -15, 9.4, 0, whole);
        for (const [index, [across, down]] of [[12, -17], [30, -18], [40, -12], [28, -9], [22, 3], [-2, 16], [-50, 14], [-50, 6], [-22, -8]].entries()) if (index) still.lineTo(across, down); else still.moveTo(across, down);
        for (const side of sides) { const foot = side * 3 + step * side * 8; still.moveTo(side * 3 - 1.6, 12); still.lineTo(side * 3 + 1.6, 12); still.lineTo(foot + 1.6, 34); still.lineTo(foot - 1.6, 34); }
        still.fill();
    });
    context.restore();
};

const napFor = 7200;
const drawLife = (context: Paint, now: number): void => {
    drawSunlight(context);
    drawPigeon(context, now);
    const nap = (now % napFor) / napFor;
    const sunk = nap < 0.86 ? ease(nap / 0.8) : 1 - ease((nap - 0.86) / 0.035);
    const jerk = nap > 0.86 && nap < 0.93 ? Math.sin(((nap - 0.86) / 0.07) * Math.PI) * 4 : 0;
    drawStill(context, "shadow spot guard", [seat.x - 8, seat.y + 2, 150, 44], (still) => shade(still, 0, 0, 52, 13, 0, 0.42));
    showToy(context, dozing[Math.round(sunk * 3)], seat.x + 2, seat.y - 12 - jerk);
    const knee = hall.seen(bench.x, bench.y, 1, [child - bench.x + 44 * childSize, -34, 58]);
    showToy(context, shins[Math.round(2 - 2 * Math.cos(now / 620))], knee[0], knee[1]);
};

export const drawSocket = (context: Paint, x: number, y: number): boolean => showToy(context, socket, x, y);

const moving = [...dozing, ...shins, velvet, socket];
export const drawHall = (context: Paint, now: number, shown: Shows | null, next: Shows | null, turn: number, open: number): boolean => {
    if (!hasToys()) return false;
    keepToys(context, moving, 1, true);
    if (next) layAhead(`spot ${next.keys[0]}`, () => inBoxes(context, next, 1 - turn));
    const areBoxes = !shown || inBoxes(context, shown, turn);
    shadeInside(context);
    const isVelvet = open >= 1 || drawCurtains(context, open);
    const isHall = hall.layer(context, "spot hall", "hall", layHall);
    if (!areBoxes || !isVelvet || !isHall) return false;
    drawLife(context, now);
    return true;
};

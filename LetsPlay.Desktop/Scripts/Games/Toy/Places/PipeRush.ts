import { cagedLamp, copper, diesel, droplight, dullSteel, framed, gauge, handWheel, iron, periscope, pipeline, seaWindow, signalRed, speakingTube, treadPlate } from "../EngineRoom.ts";
import { Front, flatToy, Place, showToy, splined } from "../Front.ts";
import { boots, pail, toolbox } from "../Indoors.ts";
import { colourOf } from "../Isle.ts";
import { model } from "../Models.ts";
import type { Flat, Frame, Mould, Ridge, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, spun } from "../Mould.ts";
import { cord, ringOf, shine, softly } from "../Outdoors.ts";
import { brass, formed, luck, whole } from "../Props.ts";
import type { Wanted } from "../Toys.ts";
import { drawToyLayer, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const green: Skin = { kind: "enamel", colour: "#2f6a55" };

const front = new Front({ foot: 985, horizon: 886, sky: "room", deep: 620, seed: 5, mood: { lamp: [-0.32, 0.72, 0.62], tint: [1.04, 0.98, 0.86], dome: [0.34, 0.38, 0.38], front: 1.7, exposure: 1.02, pool: [960, -500, 2600, 0.3] } });
const layer = (context: Paint, role: string, key: string, lay: (place: Place) => void): boolean =>
    drawToyLayer(context, role, key, (toys) => lay(new Place(toys, front)), front.mood, { ...front.view, high: [front.view.high[0], front.view.high[1], 1180] });

const curve = 760;
const hullTurn = (up: number): number => Math.asin((up - 400) / curve);
const onHull = (x: number, turn: number): Frame => placed(moved(x, 240, 400), spun(-turn, 0), moved(0, 4 - curve, 0));
const outward = ([along, inward, up]: Vec, turn: number): Vec => [along, inward * Math.cos(turn) + up * Math.sin(turn), up * Math.cos(turn) - inward * Math.sin(turn)];
const corner = (mould: Mould, x: number, turn: number, out: number, way: Vec): void => {
    mould.corner(x, 240 - (curve - out) * Math.cos(turn), 400 + (curve - out) * Math.sin(turn), ...outward(way, turn));
};
const lips = [[0, 0, -1], [2, 0.75, -0.7], [6, 1, 0]] as const;
const lipped = (place: number, count: number, from: number, to: number, unit: number): Vec => {
    const last = count - 1 - place;
    const [inset, lift, tilt] = lips[Math.min(place, last, 2)];
    if (place < 3) return [from + inset / unit, lift, tilt];
    if (last < 3) return [to - inset / unit, lift, -tilt];
    return [from + ((to - from) * (place - 2)) / (count - 5), 1, 0];
};
const plate = (mould: Mould, colour: string, [left, right]: Flat, [low, high]: Flat, seed: number): void => {
    const [columns, rows] = [15, 13];
    const base = colourOf(colour);
    mould.wear({ kind: "clay", colour });
    mould.weave(columns, rows, (column, row) => {
        const [x, liftX, tiltX] = lipped(column, columns, left, right, 1);
        const [turn, liftUp, tiltUp] = lipped(row, rows, low, high, curve);
        const light = 0.9 + 0.12 * luck(seed, 3) + 0.2 * lumps(x / 70, turn * 9, seed) - 0.1 * (Math.min(column, columns - 1 - column) < 3 || Math.min(row, rows - 1 - row) < 3 ? 1 : 0);
        mould.dye([base[0] * light, base[1] * light, base[2] * light]);
        corner(mould, x, turn, 5 * Math.min(liftX, liftUp), [tiltX, 1, tiltUp]);
    });
};
const swept = (mould: Mould, skin: Skin, ridges: readonly Ridge[], x: number, low: number, high: number): void => {
    mould.wear(skin);
    mould.weave(ridges.length, 31, (place, step) => {
        const [aside, out, tiltX, tiltOut] = ridges[place];
        corner(mould, x + aside, low + ((high - low) * step) / 30, out, [tiltX, tiltOut, 0]);
    });
};
const beam = eased([[5, 0], [5, 20], [15, 20], [15, 30], [-15, 30], [-15, 20], [-5, 20], [-5, 0]], [0, 2, 2, 4, 4, 2, 2, 0]);
const rivet = (): Mould => model("pipe rivet", (mould) => mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, -1, eased([[5, 0], [4.4, 3], [2.4, 4.6], [0, 5]], [0, 1, 1, 0], 1), 8));

const strakes = [-5, 168, 392, 610, 826, 1010, 1130];
const ribs = [72, 312, 552, 792, 1033, 1273];
const hull = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    const [foot, top] = [hullTurn(strakes[0]), hullTurn(strakes[6])];
    for (const side of [-1, 1]) for (const [bay, near] of [0, ...ribs].entries()) {
        const far = ribs[bay];
        if (!far) continue;
        if (bay) swept(loose, { kind: "clay", colour: "#285c4b" }, beam, 960 + side * near, foot, top);
        for (let strake = 0; strake < 6; strake++) {
            const [low, high] = [hullTurn(strakes[strake]), hullTurn(strakes[strake + 1])];
            const [left, right] = [960 + side * near, 960 + side * far].sort((one, other) => one - other);
            const seed = bay * 7 + strake * 3 + side + 40;
            plate(loose, strake ? ["#2f6d57", "#2b6551", "#34745d"][seed % 3] : "#7f4b34", [left + (bay ? 8 : side < 0 ? 0 : 1), right - 8], [low + 0.004, high - 0.004], seed);
            if (bay < 3 && strake < 4) continue;
            const tone = strake ? "#3d7f69" : "#9a6145";
            const [wide, tall] = [right - left, (high - low) * curve];
            const [across, up] = [Math.round((wide - 44) / 34), Math.round((tall - 30) / 34)];
            for (let step = 0; step <= across; step++) for (const at of [low + 17 / curve, high - 17 / curve]) toys.copy(rivet(), placed(onHull(left + 26 + ((wide - 52) * step) / across, at), spun(-Math.PI / 2, 0)), tone);
            for (let step = 1; step < up; step++) for (const x of [left + 26, right - 26]) toys.copy(rivet(), placed(onHull(x, low + 17 / curve + ((high - low - 34 / curve) * step) / up), spun(-Math.PI / 2, 0)), tone);
        }
    }
};
const backdrop = ({ toys: { loose } }: Place, skin: Skin): void => {
    loose.wear(skin);
    loose.weave(2, 25, (column, row) => corner(loose, column ? 2300 : -380, -0.62 + row * 0.082, 0, [0, 1, 0]));
    loose.box(skin, 960, -120, -8, 2700, 760, 6, 1);
};

const windows = [[172, 232], [1748, 232]] as const;
const pane = 74;
const dials = [[687, 126, 31], [760, 110, 22], [806, 141, 17]] as const;
const posts = [306, 1614] as const;
const rails = [432, 702] as const;
const rack = (mould: Mould): void => {
    for (const [side, x] of posts.entries()) {
        const wall = side ? 1990 : -70;
        mould.tube({ kind: "enamel", colour: "#1f463c" }, [[x, -60, -10], [x, 990, -10]], 9, 12);
        for (const y of rails) {
            mould.tube(brass, [[x, y, 4], [wall, y, 4]], 5.6, 10);
            mould.box(iron, x, y - 13, -10, 26, 26, 22, 5);
            mould.ball(brass, x, y, 13, 6, 6, 4);
        }
    }
};

const rockers = 10;
const rocker = (step: number): Wanted => flatToy(`pipe rocker ${step}`, [90, 66], (mould) => {
    const tip = 0.24 * Math.sin((step / rockers) * whole);
    const spring = 11 + 22 * tip;
    for (let turn = 0; turn < 4; turn++) mould.tube(dullSteel, ringOf(8, 0, 14).map(([x, z]): Vec => [x + 19, 14 - turn * spring * 0.36, z + 9]), 1.7, 6);
    mould.box(iron, 0, 4, 0, 13, 22, 16, 3);
    mould.within(placed(moved(0, -5, 18), spun(tip)), () => {
        mould.slab(brass, [softly([[-28, -3], [-9, -8], [9, -8], [28, -3], [28, 4], [8, 7], [-8, 7], [-28, 4]], [3, 6, 6, 3, 3, 6, 6, 3])], -6, 12, 3);
        mould.ball(iron, 0, 0, 7, 5.4, 5.4, 3);
        for (const side of [-1, 1]) mould.ball(brass, side * 26, 1, 0, 5.4, 6, 8);
    });
});
const heads = [0, 1, 2, 3].map((part) => 128 + (part * 76 - 114) * 0.9);
export const motorToys = (context: Paint, now: number): void => heads.forEach((x, part) => showToy(context, rocker(Math.floor(now / 70 + [0, 5, 7.5, 2.5][part]) % rockers), x, 838, { size: 0.86, others: () => Array.from({ length: rockers }, (_, step) => rocker(step)) }));

const breaths = 12;
const sleeper = (step: number): Wanted => flatToy(`pipe sleeper ${step}`, [350, 230, 0, -8], (mould) => {
    const breath = 0.5 - 0.5 * Math.cos((step / breaths) * whole);
    const canvas = [colourOf("#dccaa4"), colourOf("#3f6f8f")];
    const rim = (share: number) => -36 + 50 * Math.sin(share * Math.PI) ** 0.8;
    const skin: Skin = { kind: "clay", colour: "#dba07c" };
    for (const [side, aside] of [[-1, -112], [1, -84]] as const) mould.within(placed(moved(aside, -32 - breath * 2, 14 + side * 4), spun(side * (0.2 + 0.05 * breath))), () => {
        mould.ball(skin, 0, 14, 0, 12, 14, 10);
        mould.ball(skin, 0, -4, 1, 14.6, 15, 10);
        for (let toe = 0; toe < 5; toe++) mould.ball(skin, side * (toe * 6.2 - 12.6), -19 + toe * toe * 0.55, 3, 5.6 - toe * 0.6, 6.4 - toe * 0.7, 5);
    });
    formed(mould, "cloth", 40, 64, (around, share) => {
        const turn = around * whole;
        const high = 26 + (44 + 9 * breath) * Math.exp(-(((share - 0.58) / 0.2) ** 2)) + 14 * Math.exp(-(((share - 0.05) / 0.1) ** 2));
        const round = Math.sin(Math.min(1, share * 6 + 0.1) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - share) * 4 + 0.05) * Math.PI * 0.5);
        return [share * 226 - 100, rim(share * 0.79 + 0.14) + 16 - high * (Math.sin(turn) * 0.62 + 0.34) * round, Math.cos(turn) * 40 * round];
    }, (_, share) => colourOf(Math.floor(share * 15) % 5 === 2 ? "#d3a04a" : "#9c4034"));
    formed(mould, "cloth", 57, 13, (across, down) => [(across - 0.5) * 286, rim(across) + 76 * Math.sin(across * Math.PI) ** 0.55 * Math.sin(down * Math.PI * 0.5), 50 * Math.cos(down * Math.PI * 0.56)], (across) => canvas[Math.floor(across * 16) % 2], false);
    mould.tube({ kind: "cloth", colour: "#cdb98f" }, Array.from({ length: 25 }, (_, step): Vec => [(step / 24 - 0.5) * 286, rim(step / 24), 51]), 3.4, 8);
    for (const side of [-1, 1]) for (let strand = 0; strand < 5; strand++) cord(mould, [[side * 142, -34 + strand * 2, 40 - strand * 18], [side < 0 ? -155 : 176, side < 0 ? -46 : -56, 10]], 1.8);
    mould.tube(brass, ringOf(8, 0, 18).map(([x, y]): Vec => [x - 157, y - 48, 10]), 2.4, 7);
});
export const sleeperToy = (context: Paint, now: number): boolean => showToy(context, sleeper(Math.floor(now / 330) % breaths), 1766, 916, { others: () => Array.from({ length: breaths }, (_, step) => sleeper(step)) });

const swims = 6;
const lantern = (step: number): Wanted => flatToy(`pipe lantern fish ${step}`, [130, 104], (mould) => {
    const beat = Math.sin((step / swims) * whole);
    const [body, fin]: Skin[] = [{ kind: "clay", colour: "#5c4888" }, { kind: "clay", colour: "#8a6cb4" }];
    const cream: Skin = { kind: "clay", colour: "#e9dfc6" };
    mould.within(placed(moved(-20, 1), spun(0.75 * beat, 1)), () => {
        mould.slab(fin, [softly([[4, -4], [-12, -10], [-25, -21], [-31, -17], [-25, 0], [-31, 19], [-25, 22], [-12, 12], [4, 6]], [0, 5, 6, 4, 6, 4, 6, 5, 0])], -2.4, 5, 2.4);
        for (const up of [-10, 0, 10]) mould.tube(body, [[-4, up * 0.3, 2.4], [-23, up * 1.2, 2.4]], 1, 5);
    });
    mould.slab(fin, [softly([[-16, -14], [-13, -31], [-3, -34], [4, -29], [11, -14]], [0, 6, 5, 6, 0])], -3, 6, 3);
    mould.ball(body, 0, 0, 0, 27, 21, 15);
    mould.ball({ kind: "clay", colour: "#7a62a6" }, 4, 10, 1, 21, 11, 13.4);
    mould.slab({ kind: "clay", colour: "#241d33" }, [softly([[2, 5], [14, 3], [27, 0], [27, 8], [15, 13], [4, 11]], [2, 3, 3, 3, 3, 2])], 10, 5, 2);
    for (const [x, y, long] of [[8, 12, -6], [14, 12, -8], [20, 10, -6], [11, 4, 5], [17.6, 3, 6], [23.6, 1.6, 5]]) mould.within(moved(x, y, 14), () => mould.slab(cream, [softly([[-2.3, 0], [0, long], [2.3, 0], [-2.3, 0]], [0, 1, 0, 0])], 0, 2.4, 1));
    mould.ball(cream, 11, -7, 11, 7.4, 7.4, 5);
    mould.ball({ kind: "enamel", colour: "#1f1a2a" }, 13, -6.6, 15, 3.6, 3.6, 2.4);
    mould.within(placed(moved(-5, 5, 14), spun(0.3 + 0.35 * beat)), () => mould.slab(fin, [softly([[4, -4], [-14, -7], [-18, 0], [-13, 7], [4, 4]], [2, 5, 5, 5, 2])], 0, 4, 2));
    for (let spot = 0; spot < 4; spot++) mould.ball(shine(true, "#8fe6d8", 0.7), -17 + spot * 5.4, -6 + Math.abs(spot - 1.5) * 1.6, 12.6 - Math.abs(spot - 3) * 1.7, 1.7, 1.7, 1.2);
    mould.tube(body, splined([[2, -17, 6], [10, -37, 7], [30, -38, 7], [37, -25, 7]], 6), 1.8, 7);
    mould.ball(shine(true, "#d8fff0", 0.9), 37, -20, 7, 6);
});
export const fishToys = (context: Paint, now: number, glow: (x: number, y: number, strength: number) => void): void => {
    const time = (now / 1000) % 34;
    for (const [side, [x, y]] of windows.entries()) {
        const share = (time - side * 10.5) / 7;
        if (share <= 0 || share >= 1) continue;
        context.save();
        context.beginPath();
        context.arc(x, y, pane - 0.5, 0, whole);
        context.clip();
        const [atX, atY] = [x + (share - 0.5) * 290, y + 4 + 9 * Math.sin(share * 9 + side)];
        showToy(context, lantern(Math.floor(now / 130) % swims), atX, atY, { turn: 0.1 * Math.cos(share * 9 + side), size: 1.3, others: () => Array.from({ length: swims }, (_, step) => lantern(step)) });
        glow(atX + 48, atY - 26, 0.72 + 0.28 * Math.sin(now / 410));
        context.restore();
    }
};

const leak = [1534, 128, 948] as const;
const swinging = flatToy("pipe swinging lamp", [100, 330], droplight);
export const lampToys = (context: Paint, now: number, glow: (x: number, y: number, reach: number) => void): void => {
    const turn = 0.075 * Math.sin(now / 1150);
    showToy(context, swinging, 1568, 62, { turn });
    glow(352, 172, 92 + 3 * Math.sin(now / 300));
    glow(1568 - Math.sin(turn) * 112, 62 + Math.cos(turn) * 112, 118);
};
export const leakToy = (context: Paint, now: number): void => {
    const [x, from, to] = leak;
    const age = now % 2700;
    const fallen = Math.min(1, Math.max(0, age - 1000) / 780) ** 2;
    const drop = (atX: number, atY: number, wide: number, high: number) => {
        context.beginPath();
        context.ellipse(atX, atY, wide, high, 0, 0, whole);
        context.fill();
    };
    context.fillStyle = "#9ed6f2";
    if (fallen < 1) drop(x, from + (to - from) * fallen, 1 + 3 * Math.min(1, age / 1000), 1 + (3.4 + 3 * Math.sqrt(fallen)) * Math.min(1, age / 1000));
    const splash = (age - 1780) / 460;
    if (splash <= 0 || splash >= 1) return;
    for (const way of [-1, -0.4, 0.5, 1]) drop(x + way * 17 * splash, to - 26 * splash * (1.5 - splash * 1.5) * (1.3 - Math.abs(way) * 0.5), 2.4 * (1 - splash) + 0.4, 2.4 * (1 - splash) + 0.4);
};

const layRoom = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    backdrop(place, { kind: "painted", colour: "#1d443a" });
    hull(place);
    for (let row = 0; row < 5; row++) for (let column = 0; column < 17; column++) toys.copy(treadPlate(), moved(column * 160 - 320, 140 - row * 160, 0));
    const hang = (thing: Mould, px: number, row: number, away: number, size = 1) => place.put(thing, px, row, { size }, place.on(px, row, away));
    for (const [x, y] of windows) hang(seaWindow(), x, y, 330);
    place.flat(() => {
        pipeline(loose, copper, [[-60, 90], [634, 90], [634, -60]], 12, [112, 380, 520]);
        pipeline(loose, green, [[-60, 117], [424, 117], [424, -60]], 8, [190, 372]);
        pipeline(loose, copper, [[1990, 92], [1296, 92], [1296, -60]], 12, [1810, 1476, 1340]);
        pipeline(loose, green, [[1990, 119], [1448, 119], [1448, -60]], 8, [1700, leak[0]]);
    }, 170);
    hang(handWheel(0), 1404, 94, 144);
    hang(handWheel(1), 588, 92, 144, 0.74);
    hang(cagedLamp(), 352, 172, 250);
    hang(periscope(), 1206, 128, 60);
    hang(speakingTube(), 476, 126, 56);
    place.flat(() => {
        loose.box(iron, 741, 126, -26, 186, 84, 14, 10);
        for (const x of [884, 1036]) loose.tube(brass, [[x, -40, -6], [x, 90, -6]], 3.4, 8);
        const sign = framed(846, 86, 1074, 138, 14);
        loose.slab(iron, [sign], -8, 10, 4);
        loose.tube(brass, [...sign, sign[0]].map(([x, y]): Vec => [x, y, 2]), 3, 8);
    }, 60);
    for (const [x, y, reach] of dials) hang(gauge(), x, y, 60, reach / 30);
    place.flat(() => rack(loose), 20);
    for (const [x, y] of [[352, 172], [1568, 190]]) {
        const spot = place.on(x, y, 130);
        toys.light([spot.x, spot.y, spot.z], 760, "#ffc67a", 1.5);
    }
    place.put(diesel(), 128, 985, { size: 0.9, tint: "#b9812b" });
    place.put(toolbox(), 366, 994, { size: 2.3, tint: "#b8452f", turn: 0.24 });
    place.put(boots(1), 1626, 1000, { size: 2.5, turn: 1.1, tint: "#47805c" });
    place.put(pail(0), leak[0], 992, { size: 2.8, tint: "#7899a8" });
};
export const roomLayer = (context: Paint): boolean => layer(context, "pipeRush", "room", layRoom);

export interface Tray {
    round: number;
    columns: number;
    rows: number;
    size: number;
    left: number;
    top: number;
}
const layTray = ({ columns, rows, size, left, top }: Tray) => (place: Place): void => {
    const { loose } = place.toys;
    backdrop(place, { kind: "shadow", colour: "#ffffff" });
    const [right, bottom] = [left + size * columns, top + size * rows];
    place.flat(() => {
        const outline = framed(left - 16, top - 16, right + 16, bottom + 16, 28);
        const spots = Array.from({ length: columns * rows }, (_, tile): Flat => [left + ((tile % columns) + 0.5) * size, top + (Math.floor(tile / columns) + 0.5) * size]);
        loose.slab({ kind: "clay", colour: "#2f6652" }, [outline, ...spots.map(([atX, atY]) => ringOf(size * 0.474, 0, 40).slice(1).map(([x, y]): Flat => [atX + x, atY + y]))], -14, 14, 5);
        loose.slab({ kind: "painted", colour: "#14312b" }, [outline], -30, 14, 3);
        for (const [x, y] of spots) loose.lathe({ kind: "clay", colour: "#21483e" }, x, y, -17, eased([[size * 0.36, 0], [size * 0.37, 3], [size * 0.4, 3], [size * 0.41, 0]], [0, 1, 1, 0]), 44);
        loose.tube(brass, [...outline, outline[0], outline[1]].map(([x, y]): Vec => [x, y, -6]), 7, 10);
        for (let row = 0; row <= rows; row++) for (let column = 0; column <= columns; column++) loose.lathe(brass, left + column * size, top + row * size, -1, eased([[0, 0], [size * 0.034, 0], [size * 0.034, 3], [0, 5]], [0, 0.4, 2, 0]), 14);
        for (const x of [560, 1360]) for (const aside of [-13, 13]) loose.tube(dullSteel, [[x + aside, -60, -12], [x + aside, top - 8, -12]], 5, 10);
    });
};
export const trayLayer = (context: Paint, tray: Tray): boolean => layer(context, `pipeRush tray ${tray.round % 2}`, `${tray.columns} ${tray.rows}`, layTray(tray));

const unit = 176;
const thick = unit * 0.18;
const ways = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const dull: Skin = { kind: "metal", colour: "#8f5f45" };
const wet: Skin = { kind: "enamel", colour: "#2b8be0" };
const ringTone = (isWet: boolean): string => (isWet ? "#cc9c42" : "#86714a");
const joint = (mould: Mould, x: number, y: number, turn: number, tone: string): void => mould.within(placed(moved(x, y, 8), spun(turn), spun(Math.PI / 2, 1)), () => {
    mould.lathe({ kind: "enamel", colour: tone }, 0, 0, 0, eased([[thick - 3, 0], [thick + 2, 0], [thick + 3, 8], [unit * 0.23, 11], [unit * 0.23, 27], [thick - 4, 27]], [0, 2, 3, 3, 3, 0]), 44);
    for (const bolt of [-0.9, 0, 0.9]) mould.ball({ kind: "enamel", colour: "#6e552c" }, -Math.cos(bolt) * 36.4, Math.sin(bolt) * 36.4, 10, 3.6, 3.6, 3.4);
});
const band = (mould: Mould, x: number, y: number, turn: number): void => mould.within(placed(moved(x, y, 8), spun(turn), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "enamel", colour: "#7c8780" }, 0, 0, -6, eased([[thick - 2, 0], [thick + 3, 0], [thick + 3, 12], [thick - 2, 12]], [0, 2, 2, 0]), 40));
const pipe = (mask: number, isWet: boolean): Wanted => flatToy(`pipe ${mask} ${isWet}`, [196, 196], (mould) => {
    const ends = [0, 1, 2, 3].filter((side) => (mask >> side) % 2);
    const skin = isWet ? wet : dull;
    const stop = unit / 2 - thick - 2;
    const isBend = ends.length === 2 && ends[1] - ends[0] !== 2;
    mould.lathe({ kind: "shadow", colour: "#ffffff" }, 0, 0, -11, [[84, 0, 0, 1], [0, 0, 0, 1]], 40);
    if (isBend) {
        const [[ax, ay], [bx, by]] = [ways[ends[0]], ways[ends[1]]];
        const half = unit / 2;
        const spots = Array.from({ length: 21 }, (_, step): Vec => {
            const turn = 0.36 + (step / 20) * (Math.PI / 2 - 0.72);
            return [half * (ax + bx - bx * Math.cos(turn) - ax * Math.sin(turn)), half * (ay + by - by * Math.cos(turn) - ay * Math.sin(turn)), 8];
        });
        mould.tube(skin, spots, thick, 34);
        band(mould, spots[10][0], spots[10][1], Math.atan2(spots[11][1] - spots[9][1], spots[11][0] - spots[9][0]));
    } else {
        for (const side of ends) mould.tube(skin, [[0, 0, 8], [ways[side][0] * stop, ways[side][1] * stop, 8]], thick, 34);
        if (ends.length === 2) band(mould, 0, 0, Math.atan2(ways[ends[0]][1], ways[ends[0]][0]));
        else {
            mould.ball(skin, 0, 0, 8, thick + 4);
            mould.lathe({ kind: "enamel", colour: "#7c8780" }, 0, 0, 8 + thick, eased([[0, 0], [15, 0], [15, 5], [0, 7]], [0, 1, 2, 0]), 24);
        }
    }
    for (const side of ends) joint(mould, ways[side][0] * 61, ways[side][1] * 61, Math.atan2(ways[side][1], ways[side][0]), ringTone(isWet));
});
const masks = [3, 6, 12, 9, 5, 10, 7, 14, 13, 11];
const pipes = (): Wanted[] => masks.flatMap((mask) => [pipe(mask, false), pipe(mask, true)]);
export const pipeToy = (context: Paint, mask: number, size: number, water: number): boolean => {
    const options = { size: size / unit, others: pipes };
    if (water < 1 && !showToy(context, pipe(mask, false), 0, 0, options)) return false;
    if (water <= 0) return true;
    const base = context.globalAlpha;
    context.globalAlpha = base * water;
    const isDrawn = showToy(context, pipe(mask, true), 0, 0, options);
    context.globalAlpha = base;
    return isDrawn;
};

const stub = (side: number, isWet: boolean): Wanted => flatToy(`pipe stub ${side} ${isWet}`, [128, 100], (mould) => {
    mould.tube(isWet ? wet : dull, [[-14, 0, 2], [14, 0, 2]], thick, 34);
    mould.within(moved(0, 0, -6), () => joint(mould, -side * 17, 0, side < 0 ? 0 : Math.PI, ringTone(isWet)));
});
const wells = ["source", "drain", "done"] as const;
const well = (kind: (typeof wells)[number]): Wanted => flatToy(`pipe well ${kind}`, [112, 112], (mould) => {
    mould.lathe(iron, 0, 0, -26, eased([[0, 0], [42, 0], [42, 26], [36, 34], [0, 34]], [0, 3, 7, 4, 0]), 52);
    mould.lathe(brass, 0, 0, 6, eased([[29, 0], [38, 0], [38, 6], [29, 6]], [0, 3, 3, 0]), 52);
    for (let bolt = 0; bolt < 8; bolt++) mould.ball({ kind: "enamel", colour: "#6e552c" }, Math.cos((bolt + 0.5) * 0.7854) * 33.6, Math.sin((bolt + 0.5) * 0.7854) * 33.6, 12, 2.6, 2.6, 2);
    mould.ball({ kind: "enamel", colour: { source: "#2b8be0", drain: "#1b2c2c", done: "#35a35a" }[kind] }, 0, 0, 7, 29, 29, 8);
    const mark: Skin = { kind: "clay", colour: "#e3ecea" };
    if (kind === "source") mould.slab(mark, [softly([[0, -20], [4, -12], [12, 0], [12, 8], [6, 15], [-6, 15], [-12, 8], [-12, 0], [-4, -12], [0, -20]], 4).slice(1)], 9, 8, 3);
    else if (kind === "done") mould.tube(mark, eased([[-14, 1], [-4, 11], [14, -9]], 2).map(([x, y]): Vec => [x, y, 15]), 3.6, 10);
    else for (const down of [-12, 0, 12]) mould.tube(dullSteel, [[-Math.sqrt(784 - down * down), down, 9], [0, down, 15], [Math.sqrt(784 - down * down), down, 9]], 2.6, 8);
});
const wellParts = (): Wanted[] => [...[-1, 1].flatMap((side) => [stub(side, false), stub(side, true)]), ...wells.map(well)];
export const wellToy = (context: Paint, side: -1 | 1, edge: number, x: number, y: number, size: number, filled: number): boolean => {
    const base = context.globalAlpha;
    const others = wellParts;
    const both = (first: Wanted, second: Wanted, atX: number, options: { size?: number }): boolean => {
        if (filled < 1 && !showToy(context, first, atX, y, { ...options, others })) return false;
        context.globalAlpha = base * filled;
        const isDrawn = filled <= 0 || showToy(context, second, atX, y, { ...options, others });
        context.globalAlpha = base;
        return isDrawn;
    };
    return both(stub(side, false), stub(side, true), edge + (side * 46 * size) / unit, { size: size / unit }) && both(well(side < 0 ? "source" : "drain"), well(side < 0 ? "source" : "done"), x, {});
};

const tankBack = flatToy("pipe tank", [70, 400], (mould) => {
    mould.box({ kind: "clay", colour: "#12302c" }, 0, 0, -14, 33, 364, 10, 14);
    for (const side of [-1, 1]) mould.tube(brass, [[side * 19, -182, -4], [side * 19, 182, -4]], 2.2, 8);
});
const tankFront = flatToy("pipe tank caps", [70, 420], (mould) => {
    for (const side of [-1, 1]) {
        mould.box(brass, 0, side * 184, -12, 46, 14, 26, 6);
        const [x, y] = [0, side * 135];
        mould.box(iron, x, y, 4, 44, 11, 9, 4);
        mould.ball(brass, x, y, 13, 3.6, 3.6, 2.4);
    }
});
export const tankToy = (context: Paint, isFront: boolean, x: number, y: number): boolean => showToy(context, isFront ? tankFront : tankBack, x, y, { others: () => [tankBack, tankFront] });
export const layBench = (context: Paint, tray: Tray): void => {
    trayLayer(context, tray);
    keepToys(context, [...pipes(), ...wellParts(), tankBack, tankFront], 1, true);
};
const pointer = flatToy("pipe pointer", [64, 20], (mould) => {
    mould.slab(signalRed, [softly([[-8, -2.6], [22, -1], [22, 1], [-8, 2.6]], 0.8)], 0, 2, 0.8);
    mould.ball(brass, 0, 0, 2, 4.4, 4.4, 3);
});
export const pointerToys = (context: Paint, now: number): void => dials.forEach(([x, y, reach], at) => showToy(context, pointer, x, y, { size: reach / 30, turn: Math.PI * (1.2 + 0.28 * Math.sin(now / 2700 + at * 2) + 0.03 * Math.sin(now / 70 + at)) }));

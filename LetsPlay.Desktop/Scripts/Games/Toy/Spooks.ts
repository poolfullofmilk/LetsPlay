import { colours, drawGlow } from "../Theme.ts";
import { mixed, sides } from "./Clay.ts";
import { flatToy, showToy, splined } from "./Front.ts";
import type { Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, rgbaOf, sized, spun } from "./Mould.ts";
import { model } from "./Models.ts";
import { whole } from "./Props.ts";
import { lean } from "./Stage.ts";
import type { Still, Wanted } from "./Toys.ts";
import { isKept, keepToys, stillOf } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;
type Mien = "awake" | "asleep" | "scared";
const ink: Skin = { kind: "enamel", colour: "#1d1a2a" };
const white: Skin = { kind: "enamel", colour: "#ffffff", glow: 0.35 };
const linen: { [temper: string]: string } = { hunter: "#dfe5f0", sly: "#ea93b6", giddy: "#74c46c", dozer: "#dcb14c", keeper: "#a9b8ce", fader: "#eef1fb", scared: "#8fbfff" };
const stages = 10;
const turns = 8;

const bell = (mould: Mould, temper: string, stage: number): void => {
    const [columns, rows, phase] = [48, 18, (stage / stages) * whole];
    const [pale, deep] = [mixed(linen[temper], "#ffffff", 0.2), mixed(linen[temper], "#4a4f9a", 0.3)].map(rgbaOf);
    const spot = (column: number, row: number): Vec => {
        const [turn, share] = [(column / columns) * whole, row / (rows - 1)];
        const hem = Math.max(0, 1 - share / 0.5) ** 2;
        const wave = Math.sin(turn * 5 + phase) + 0.4 * Math.sin(turn * 3 - phase + 1);
        const reach = share < 0.55 ? 24 + 3.6 * hem * (1 + 0.4 * wave) - 1.5 * share : 23.2 * Math.sqrt(Math.max(0, 1 - ((share - 0.55) / 0.45) ** 2.1));
        return [Math.cos(turn) * reach, 27 - share * 58.5 - hem * 3.2 * wave, Math.sin(turn) * reach * 0.86];
    };
    const skin: Skin = { kind: "cloth", colour: "#ffffff", glow: 0.1 };
    mould.wear(skin);
    mould.weave(columns, rows, (column, row) => {
        const [east, west, over, under] = [spot(column + 0.5, row), spot(column - 0.5, row), spot(column, Math.min(rows - 1.02, row + 0.5)), spot(column, Math.max(0, row - 0.5))];
        const [ax, ay, az, bx, by, bz] = [east[0] - west[0], east[1] - west[1], east[2] - west[2], over[0] - under[0], over[1] - under[1], over[2] - under[2]];
        const isTop = row === rows - 1;
        const share = Math.min(1, (row / (rows - 1)) * 1.5);
        mould.dye([0, 1, 2].map((part) => deep[part] + (pale[part] - deep[part]) * share) as unknown as Vec);
        mould.corner(...spot(column, row), isTop ? 0 : az * by - ay * bz, isTop ? -1 : ax * bz - az * bx, isTop ? 0 : ay * bx - ax * by);
    }, true);
    for (const side of sides) mould.within(placed(moved(side * 24, temper === "scared" ? -13 : 3, 8), spun(side * (temper === "scared" ? -0.9 : 0.6))), () => mould.ball({ ...skin, colour: linen[temper] }, 0, 0, 0, 8.6, 5.8, 5.8));
};

const face = (mien: Mien) => (mould: Mould): void => {
    const isScared = mien === "scared";
    for (const side of sides) {
        if (mien === "asleep") mould.tube(ink, Array.from({ length: 9 }, (_, step): Vec => [side * 9.2 + (step - 4) * 1.25, -7.6 - ((step - 4) / 4) ** 2 * 3, 2]), 1.3, 8);
        else {
            mould.ball(ink, side * 9.2, -9.7, 0, 4.8, isScared ? 5.4 : 7, 3);
            mould.ball(white, side * 9.2 - 1.6, isScared ? -11.8 : -12.8, 3, 1.7, 1.8, 0.8);
        }
        mould.ball({ kind: "clay", colour: "#ff9ab4" }, side * 16, 0.8, -1, 4, 2.5, 1.2);
    }
    if (isScared) return mould.tube(ink, splined([[-8.6, 5.4, 1], [-4.3, 2.6, 2], [0, 5.4, 2], [4.3, 2.6, 2], [8.6, 5.4, 1]], 5), 1.4, 8);
    mould.ball({ kind: "enamel", colour: "#3a2436" }, 0, 3.4, 0, mien === "asleep" ? 2.2 : 3.8, mien === "asleep" ? 2 : 4.8, 1.8);
    if (mien === "awake") mould.ball({ kind: "enamel", colour: "#ff7d9c" }, 0, 5.8, 1, 2.3, 2, 1.1);
};

const upright = (mould: Mould, y: number, tip: number, shape: () => void): void => mould.within(placed(moved(0, y, 3), spun(Math.PI / 2 - tip, 0)), shape);
const hats: { [temper: string]: (mould: Mould) => void } = {
    hunter: (mould) => { for (const side of sides) mould.tube(ink, splined([[side * 16.6, -21.6, 0], [side * 10, -20, 1.6], [side * 4.2, -15.6, 1]], 4), (share) => 1.6 + 1.2 * Math.sin(share * Math.PI), 9); },
    sly: (mould) => upright(mould, -25, 0.36, () => {
        mould.lathe({ kind: "felt", colour: "#33304a" }, 0, 0, 0, eased([[0, 0], [17, 0], [18.6, 2.4], [16.6, 3], [11.2, 3], [10.6, 14], [12.4, 25], [0, 25]], [0, 1, 1, 0.6, 2, 6, 2, 0]), 40);
        mould.lathe({ kind: "cloth", colour: "#c4504a" }, 0, 0, 3, eased([[0, 0], [11.9, 0], [11.4, 6], [0, 6]], 0.6), 40);
    }),
    giddy: (mould) => upright(mould, -22.6, 0.4, () => {
        const crown = eased([[17.8, 0], [17, 6], [10.6, 13.4], [0, 16]], [0, 5, 7, 0], 5);
        mould.lathe({ kind: "felt", colour: "#e8823f" }, 0, 0, 0, [[0, 0, 0, -1], ...crown], 40);
        for (let seam = 0; seam < 6; seam++) mould.within(spun((seam / 6) * whole + 0.26), () => mould.tube({ kind: "cotton", colour: "#ffd873" }, crown.map(([reach, up]): Vec => [reach + 0.2, 0, up + 0.2]), 0.9, 6));
        mould.lathe({ kind: "felt", colour: "#cf5f52" }, 0, 0, -1, eased([[0, 0], [18.8, 0], [18.8, 3.6], [0, 3.6]], 1.2), 40);
        mould.post(ink, 0, 0, 15, 1.3, 8, 0.5);
    }),
    dozer: (mould) => {
        const felt: Skin = { kind: "felt", colour: "#5b83e0" };
        mould.tube(felt, Array.from({ length: 17 }, (_, step): Vec => { const share = step / 16; return [29 * share ** 1.5, -31 - 30 * share + 36 * share ** 2.4, 1 + 9 * share]; }), (share) => 15 * (1 - share) ** 0.8 + 1.8, 28);
        mould.tube({ kind: "cotton", colour: "#ffffff" }, Array.from({ length: 25 }, (_, step): Vec => [Math.cos((step / 24) * whole) * 18.4, -22.6 + Math.sin((step / 24) * whole) * 5, 1 + Math.sin((step / 24) * whole) * 17]), 4.2, 12);
        mould.ball({ kind: "cotton", colour: "#ffffff" }, 28.4, -23, 11, 5.4);
    },
    keeper: (mould) => {
        upright(mould, -18.4, 0.3, () => {
            mould.lathe({ kind: "metal", colour: "#8d9bb4" }, 0, 0, 0, eased([[0, 0], [24.4, 0], [23.4, 9], [13, 20.6], [0, 23]], [0, 0, 9, 10, 0], 5), 40);
            mould.lathe({ kind: "metal", colour: "#d8b25e" }, 0, 0, -1, eased([[0, 0], [25.8, 0], [25.8, 4.6], [0, 4.6]], 1.4), 40);
            mould.tube({ kind: "metal", colour: "#d8b25e" }, [[0, 24, 5], [0, 19, 15], [0, 9, 22], [0, 0, 24]], 1.5, 8);
        });
        mould.tube({ kind: "felt", colour: "#d2504c" }, splined([[0, -40, 2], [4, -50, 3], [14, -53, 4], [23, -45, 4]], 6), (share) => 2 + 4.4 * Math.sin((0.16 + share * 0.84) * Math.PI) ** 0.7, 12);
    },
};

const bodies = (temper: string): Wanted[] => Array.from({ length: stages }, (_, stage) => flatToy(`spook ${temper} ${stage}`, [72, 74, 1], (mould) => bell(mould, temper, stage)));
const known = new Map(Object.keys(linen).map((temper) => [temper, bodies(temper)]));
const faces = Object.fromEntries((["awake", "asleep", "scared"] as const).map((mien) => [mien, flatToy(`spook face ${mien}`, [44, 34, 6], face(mien))]));
const worn = new Map(Object.entries(hats).map(([temper, hat]) => [temper, flatToy(`spook hat ${temper}`, [76, 60, 32], hat)]));
const blades = Array.from({ length: turns }, (_, turn) => flatToy(`spook blade ${turn}`, [42, 24], (mould) => mould.within(placed(spun(Math.PI / 2 - 0.4, 0), spun((turn / turns) * Math.PI)), () => {
    for (const side of sides) mould.within(placed(moved(side * 9, 0, 0), spun(side * 0.5, 0)), () => mould.ball({ kind: "enamel", colour: "#ffc94d" }, 0, 0, 0, 9.4, 3.8, 1.3));
    mould.ball({ kind: "enamel", colour: "#cf5f52" }, 0, 0, 0.6, 2.8);
})));
const snore = flatToy("spook snore", [22, 22], (mould) => mould.tube({ kind: "cotton", colour: "#ffffff", glow: 0.3 }, [[-5, -5.4, 0], [5, -5.4, 0], [-5, 5.4, 0], [5, 5.4, 0]], 2.1, 8));
const eyes = flatToy("spook eyes", [40, 26], (mould) => { for (const side of sides) { mould.ball(white, side * 9, 0, 0, 7.4, 9.4, 3); mould.ball(ink, side * 9, 1, 2, 3.7, 5.2, 1.6); mould.ball(white, side * 9 - 1.4, -1.4, 3.4, 1.2, 1.3, 0.5); } });

const lantern = (isLit: boolean): Mould => model(`spook lantern ${isLit}`, (mould) => {
    const brass: Skin = { kind: "metal", colour: isLit ? "#d9a444" : "#7f7a76" };
    mould.lathe(brass, 0, 0, 0, eased([[0, 0], [17, 0], [18, 3.4], [16.4, 7], [12, 9.4], [0, 9.4]], [0, 1.2, 1.6, 1.6, 1, 0]), 30);
    const globe = eased([[12, 8], [17, 20], [16.4, 36], [11, 46]], [0, 9, 9, 0], 5);
    mould.within(spun(Math.PI), () => mould.lathe(isLit ? { kind: "glow", colour: "#f09a2c", glow: 0.55 } : { kind: "enamel", colour: "#3c4766" }, 0, 0, 0, globe, 26, Math.PI));
    if (isLit) {
        mould.ball({ kind: "glow", colour: "#ffc044", glow: 0.9 }, 0, 4, 24, 10.6, 5, 14);
        mould.ball({ kind: "glow", colour: "#fff3c4", glow: 1 }, 0, 9, 20, 6, 3, 9);
    } else mould.post({ kind: "clay", colour: "#cfc4ae" }, 0, 2, 9, 3.4, 9, 1);
    for (const turn of [0.12, 0.86, 2.28, 3.02]) mould.tube(brass, globe.map(([reach, up]): Vec => [Math.cos(turn) * (reach + 0.7), Math.sin(turn) * (reach + 0.7), up]), 1.1, 6);
    mould.lathe(brass, 0, 0, 45, eased([[0, 0], [13.4, 0], [14, 2.6], [8, 8.4], [5.4, 10], [5.4, 14], [0, 15]], [0, 1.2, 1.4, 2.6, 1.2, 1.4, 0]), 30);
    mould.tube(brass, Array.from({ length: 15 }, (_, step): Vec => [Math.cos((step / 14) * Math.PI) * 13, 0, 47 + Math.sin((step / 14) * Math.PI) * 27]), 1.5, 7);
});
const lanterns = [false, true].map((isLit): Wanted => ({ key: `spook lantern ${isLit}`, box: [52, 74, 19], floats: true, build: (toys) => toys.copy(lantern(isLit), placed(moved(0, 0), sized(1.1, 1.1 * lean, 1.1 * lean))) }));
const pearl: Wanted = { key: "spook pearl", box: [32, 32], build: ({ loose }) => { loose.ball({ kind: "enamel", colour: "#ffd060", glow: 0.22 }, 0, 4.2, 5.8, 7.6, 7.6 * lean, 7.6 * lean); loose.ball(white, -2.4, 1.4, 9.2, 1.9, 1.5, 1.1); } };

export const keepSpooks = (context: Paint, tempers: readonly string[]): boolean => keepToys(context, [pearl, ...lanterns, eyes, snore, ...Object.values(faces), ...blades, ...[...new Set([...tempers, "scared"])].flatMap((temper) => [...known.get(temper)!, ...(worn.has(temper) ? [worn.get(temper)!] : [])])], 1, true);

export const showSpook = (context: Paint, temper: string, mien: Mien, [lookX, lookY]: readonly [x: number, y: number], size: number, now: number): void => {
    showToy(context, known.get(mien === "scared" ? mien : temper)![Math.floor(now / 82) % stages], 0, 0, { size });
    showToy(context, faces[mien], lookX, lookY, { size });
    const hat = worn.get(temper);
    if (hat) showToy(context, hat, 0, 0, { size, turn: temper === "dozer" ? 0.06 * Math.sin(now / 500) : 0 });
    if (temper === "giddy") showToy(context, blades[Math.floor(now / 24) % turns], 0, -45.6 * size, { size });
};
export const showEyes = (context: Paint, x: number, y: number): boolean => showToy(context, eyes, x, y);
export const showSnore = (context: Paint, x: number, y: number, size: number, turn: number): boolean => showToy(context, snore, x, y, { size, turn });
export const showLantern = (context: Paint, isLit: boolean): boolean => showToy(context, lanterns[Number(isLit)], 0, 40);

let lit: { still: Still; picture: OffscreenCanvas } | null = null;
const reach = 19;
export const showPearls = (context: Paint, spots: readonly { x: number; y: number; size: number }[]): boolean => {
    const still = stillOf(context, pearl.key);
    if (!still || !isKept(still)) return false;
    if (lit?.still !== still) {
        const scale = still.wide / pearl.box[0];
        const picture = new OffscreenCanvas(Math.ceil(reach * 2 * scale), Math.ceil(reach * 2 * scale));
        const own = picture.getContext("2d")!;
        own.setTransform(scale, 0, 0, scale, picture.width / 2, picture.height / 2);
        drawGlow(own as unknown as Paint, 0, 0, reach, colours.warning);
        own.drawImage(still.sheet, still.left, still.top, still.wide, still.tall, -pearl.box[0] / 2, -pearl.box[1] / 2, pearl.box[0], pearl.box[1]);
        lit = { still, picture };
    }
    for (const { x, y, size } of spots) context.drawImage(lit.picture, x - reach * size, y - reach * size, reach * 2 * size, reach * 2 * size);
    return true;
};

import type { Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { between, pick, seeded } from "../../Random.ts";
import { cow } from "../Beasts.ts";
import { bone, both, clay, egg, eyes, gloss, mixed, sculpt } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { person } from "../Folk.ts";
import { flagToy, splined } from "../Front.ts";
import { bloom, butterfly } from "../GardenLand.ts";
import { layGround } from "../GolfCourse.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { bush, curve, model, pine, rock, roofed, tuft, walled, windowed } from "../Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, spun } from "../Mould.ts";
import { cheeseFire, churn, footbridge, of, sheaves, trough } from "../Outdoors.ts";
import { brass, fieldstone, lanterns, luck, ribbon, timber, whole } from "../Props.ts";
import { drawPlume, steam } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import type { Box, Build, Wanted } from "../Toys.ts";
import { drawToy } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const skin = (kind: Kind, colour: string, along?: 1 | 2): Skin => ({ kind, colour, along });
const ramp = (kind: Kind, from: string, to: string): Skin[] => Array.from({ length: 12 }, (_, step) => skin(kind, mixed(from, to, step / 11)));

export const noon: Partial<Mood> = { lamp: [-0.6, -0.46, 0.655], spread: 0.1, tint: [1.12, 1.06, 0.93], dome: [0.42, 0.48, 0.57], pool: [800, 420, 1500, 0.2] };

const wound = (steps: number, ...spots: Flat[]): Flat[] => splined(spots.map(([x, y]): Vec => [x, y, 0]), steps).map(([x, y]): Flat => [x, y]);
const brook = wound(9, [-70, 872], [30, 884], [112, 934], [176, 998], [292, 1034], [390, 1082], [450, 1160]);
const trails = [wound(16, [140, 884], [330, 770], [420, 560], [456, 350], [518, 172]), wound(16, [418, 560], [690, 440], [1040, 470], [1330, 380], [1440, 182]), wound(16, [1040, 470], [1240, 630], [1560, 690], [1836, 662], [1950, 636]), wound(6, [72, 984], [30, 1022], [-50, 1060])];
const wetAt = (x: number, y: number): number => (x > 520 || y < 780 ? 200 : Math.min(...brook.map(([atX, atY]) => Math.hypot(x - atX, y - atY))) + 9 * lumps(x / 26, y / 26, 5));
const outAt = (x: number, y: number): number => Math.max(92 - x, x - 1828, 160 - y) + 56 * lumps(x / 74, y / 74, 6);

const toneAt = (x: number, y: number): number => clamp(Math.round((lumps(x / 290, y / 190, 4) * 0.85 + lumps(x / 60, y / 46, 9) * 0.3 + 0.5) * 11), 0, 11);
const [turf, wild, gravel] = [ramp("grass", "#6a9a48", "#93b957"), ramp("grass", "#5c8c40", "#8bb451"), ramp("sand", "#8b8069", "#bdb096")];
const skinAt = (x: number, y: number): Skin => {
    const wet = wetAt(x, y);
    return (wet < 40 ? gravel : outAt(x, y) + 22 * lumps(x / 17, y / 15, 2) > 4 || wet < 62 ? wild : turf)[toneAt(x, y)];
};
const layLand = (toys: Diorama): void => {
    const { loose } = toys;
    toys.rises.push((x, y) => [2, 32, 62].reduce((high, edge) => high + 6.4 * smooth(edge - 9, edge + 9, outAt(x, y)), 0) * smooth(46, 130, wetAt(x, y)));
    layGround(toys, skinAt, (x, y) => toys.heightAt(x, y) - 11 * smooth(38, 20, wetAt(x, y)), 11);
    const [shore, deep, foam, soil, pale] = ["#8fcac0", "#2f8299", "#eaf6f2", "#94804f", "#b9a26c"].map(colourOf);
    loose.wear(skin("water", "#ffffff"));
    ribbon(toys, brook, 15, () => 33, (_x, _y, out, along) => {
        const rush = smooth(0.1, 0.34, lumps(along / 5, out * 4.3, 7) + 0.1 * Math.abs(out));
        loose.dye(blend(blend(deep, shore, Math.abs(out) ** 1.6), foam, rush * 0.62));
        return -6 + rush * 0.8;
    });
    loose.wear(skin("grass", "#ffffff"));
    for (const [way, line] of trails.entries()) ribbon(toys, line, 11, (side, along) => 16 + 6 * lumps(along / 2.3, side > 5 ? 9 : 2, way) + 4 * lumps(along / 7, 4, way), (x, y, out) => {
        const bare = smooth(1, 0.6, Math.abs(out)) * clamp(0.82 + 0.6 * lumps(x / 34, y / 26, 14), 0.5, 0.94);
        loose.dye(blend(colourOf(skinAt(x, y).colour), blend(soil, pale, 0.5 + lumps(x / 9, y / 9, 3)), bare));
        return 0.8 - way * 0.2 + toys.heightAt(x, y);
    });
};

const larch = ["#7b5034", "#8d5f3d", "#6d462e", "#96683f"];
const alpHouse = (isBarn: boolean): Mould => model(`kingOfTheHill house ${isBarn}`, (mould) => {
    const [wide, deep, high, peak, lift] = isBarn ? [76, 60, 29, 18, 15] : [118, 74, 41, 25, 0];
    const front = deep / 2;
    if (isBarn) for (const x of [-30, 30]) for (const y of [-23, 23]) {
        mould.lathe(skin("stone", "#a49c8c"), x, y, -2, eased([[0, 0], [6, 0], [4, 11], [0, 11]], [0, 1, 1, 0]), 14);
        mould.lathe(skin("stone", "#bdb5a3"), x, y, 10, eased([[0, 0], [10, 0], [9.4, 4.4], [0, 4.8]], [0, 1.4, 1.6, 0]), 18);
    }
    mould.within(moved(0, 0, lift), () => {
        walled(mould, wide, deep, high, peak, skin("wood", "#7b5034", 1));
        for (let row = 0; row < 13; row++) {
            const z = row * 4.8 + 2;
            const half = z < high ? wide / 2 + 3 : (wide / 2) * (1 - (z - high) / peak) - 1;
            if (half > 6) mould.tube(skin("wood", of(larch, row * 3), 1), [[-half, front, z], [half, front, z]], 2.7, 8);
        }
        roofed(mould, wide, deep, high, peak, skin("wood", "#8c8378"), 8, 11);
        const slope = Math.atan2(peak, wide / 2);
        for (const side of [-1, 1]) for (const [row, share] of [0.3, 0.62, 0.93].entries()) {
            const far = share * (Math.hypot(wide / 2, peak) + 8);
            const [x, z] = [side * far * Math.cos(slope), high + peak + 4.6 - far * Math.sin(slope)];
            mould.tube(skin("wood", "#a0927c"), [[x, -front - 9, z], [x, front + 9, z]], 1.6, 7);
            for (let stone = 0; stone < 5; stone++) {
                const [big, slip] = [luck(stone * 3 + side, row + wide), luck(row * 5 + side, stone + deep)];
                if (slip > 0.16) mould.blob(skin("stone", of(["#c3bcab", "#98917f", "#b4ac9b", "#a9a08a"], stone * 3 + row + side)), x + side * (1 + 3 * slip), ((stone + slip) / 5 - 0.5) * (deep + 14), z + 1.4, 3.6 + big * 4.4, 3.4 + slip * 3, 3 + big * 1.6, 0.34, stone + row * 7, 1.4, 12);
            }
        }
        if (isBarn) {
            mould.box(skin("wood", "#5c3c28", 2), 0, front + 2, 0, 20, 3, 25, 0.8);
            mould.box(skin("wood", "#a87a4b"), 0, front + 3.6, 11, 20, 1.6, 2.4, 0.6);
            for (const x of [-7, 7]) mould.tube(timber, [[x, front + 6, 1], [x, front + 20, -lift]], 1.4, 7);
            for (let rung = 0; rung < 4; rung++) mould.tube(timber, [[-7, front + 8 + rung * 3.4, -rung * 3.7], [7, front + 8 + rung * 3.4, -rung * 3.7]], 1.1, 6);
            return;
        }
        mould.box(skin("stone", "#e6d9bf"), 0, 1, -2, wide + 3, deep + 4, 17, 1.6);
        for (const x of [-34, 0, 34]) {
            windowed(mould, x, front + 2, 27, 12, 10, false);
            for (const side of [-1, 1]) mould.box(skin("painted", "#b9463a"), x + side * 10.4, front + 2.6, 26, 5.4, 1.6, 12, 0.6);
        }
        mould.box(skin("wood", "#a87a4b", 1), 0, front + 9, 19, 108, 14, 2.4, 0.8);
        for (let slat = 0; slat < 19; slat++) mould.box(skin("wood", of(["#b98a58", "#a4774a"], slat), 2), -51 + slat * 5.7, front + 15, 20, 4.6, 1.4, 8.6, 0.6);
        mould.box(skin("wood", "#8d5f3d", 1), 0, front + 16.4, 26, 110, 5, 3.4, 0.8);
        for (let head = 0; head < 62; head++) mould.blob(skin("foliage", head % 3 ? of(["#e2433c", "#ef6a5a", "#d8344a"], head) : "#5f9a45"), -53 + head * 1.74, front + 16.6 + 3 * (luck(3, head) - 0.5), 30 + 3 * luck(5, head) - (head % 4 ? 0 : 3), 2.6, 2.4, 2.3, 0.3, head, 2, 8);
        mould.box(skin("stone", "#dbd0ba"), 32, 22, high + 4, 13, 12, 25, 1.4);
        mould.box(skin("stone", "#a89f8f"), 32, 22, high + 29, 17, 16, 3, 1);
    });
});

const cheeses = (): Mould => model("kingOfTheHill cheese", (mould) => {
    const wheel = (tone: number, x: number, y: number, z: number): void => mould.lathe(clay(of(["#e8b750", "#d99a3a", "#efc96a", "#cf8a36"], tone)), x, y, z, eased([[0, 0], [8, 0], [8, 6.6], [0, 6.6]], [0, 1.8, 1.8, 0]), 24);
    for (const x of [-37, 37]) for (const y of [-9, 9]) mould.box(timber, x, y, -2, 3.4, 3.4, 56, 0.8);
    for (let shelf = 0; shelf < 3; shelf++) {
        mould.box(skin("wood", "#b98a58", 1), 0, shelf * -3, 6 + shelf * 17, 78, 21, 2.2, 0.7);
        for (let at = 0; at < 4; at++) if (shelf * 4 + at !== 10) wheel(shelf * 3 + at, -27 + at * 18, shelf * -3 + 1, 8.2 + shelf * 17);
    }
    mould.within(placed(moved(50, 10, 8), spun(1.2, 1), spun(0.4)), () => wheel(2, 0, 0, 0));
});

const herder: Look = { arms: "carry", shirt: "#3f5f94", trousers: "#4f463f", head: "flat", hat: "#38333a", beard: "full", hair: "#8a6a4a" };
const alphorn = (): Mould => model("kingOfTheHill alphorn", (mould) => {
    const way = [...curve([6, 0, 29], [60, 0, 15], [112, 0, 4.6], 14), ...curve([116, 0, 4], [128, 0, 4], [135, 0, 15], 8)];
    mould.tube(skin("wood", "#dfb878", 1), way, (share) => 1.4 + 2.8 * share + 5 * smooth(0.86, 1, share), 14);
    for (const at of [1, 7, 13]) mould.tube(skin("cloth", "#9c6a3c"), [way[at], way[at + 1]], 2.4 + at * 0.16, 12);
    mould.tube(clay("#5f3d24"), [[135.4, 0, 15.6], [136, 0, 17.4]], 7.2, 16);
    mould.box(timber, 104, 0, -1, 5, 10, 3, 1);
});

const marmot = (): Mould => model("kingOfTheHill marmot", (mould) => {
    sculpt(mould, clay("#b08a5e"), 1.2, [egg(-0.6, 0, 11, 7.6, 7.2, 10.8), egg(1.4, 0, 25, 6, 5.6, 5.4, 3), egg(5.6, 0, 23.4, 3.4, 3.7, 3.1, 2), ...both((side) => [egg(3, side * 4.6, 1.8, 4.4, 2.4, 1.8, 1.5), bone([3, side * 5.2, 15], [7.6, side * 2.4, 13], 1.9, 1.5, 1.5), egg(-0.6, side * 5, 28, 1.6, 1.8, 2, 1)])], [
        { skin: clay("#7c5c40"), lumps: [egg(-3, 0, 29, 7, 6, 4, 0)] },
        { skin: clay("#ecdabb"), lumps: [egg(7.4, 0, 22.4, 3, 4, 3, 0), egg(6.4, 0, 9, 4, 5, 8, 0)] },
    ]);
    eyes(mould, [1.4, 0, 25], [6, 5.7, 5.5], 0.72, 0.24, 1.2);
    mould.blob(clay("#4a3a34"), 9, 0, 24.4, 1, 1.3, 0.9, 0, 0, 1, 8);
    mould.box(clay("#fbf3df"), 8.4, 0, 19.6, 1, 1.8, 2, 0.4);
});

const dressed = (looks: number, isQueen: boolean): Mould => model(`kingOfTheHill bell ${looks} ${isQueen}`, (mould) => {
    mould.lathe(gloss("#e3a934"), 17, 0, 4, eased([[0, 0], [7.4, 0], [5, 3.4], [4.4, 7.4], [0, 10.6]], [0, 0.6, 2, 2.6, 0]), 18);
    mould.tube(gloss(isQueen ? "#c93f3a" : "#3f6db0"), Array.from({ length: 17 }, (_, step): Vec => [15.6 - Math.sin((step / 16) * whole) * 4.6, Math.cos((step / 16) * whole) * 7.4, 21 + Math.sin((step / 16) * whole) * 7]), 1.8, 7);
    if (isQueen) mould.within(placed(moved(12, 0), spun(looks), moved(8.4, 0, 38)), () => {
        for (let at = 0; at < 17; at++) {
            const [turn, isTop] = [(at / 12) * whole, at > 11];
            const [x, y, z] = isTop ? [Math.cos(at * 1.3) * 2.6, Math.sin(at * 1.3) * 3.4, 5 + (at % 3) * 2.2] : [Math.cos(turn) * 4.4, Math.sin(turn) * 6.4, 0];
            mould.blob(skin("cotton", of(["#e2574c", "#f6cf4a", "#f3a3bc", "#fbeed2", "#6f8fe0"], at * 2)), x, y, z, 2, 2, 1.8, 0.3, at, 2, 9);
            if (at % 2) mould.ball(skin("foliage", "#5f9a45"), x * 1.1, y * 1.15, z - 1.6, 2.6, 2.6, 1.4);
        }
    });
});

const knollBox: Box = [430, 430, 22];
const knollAt = (share: number, turn: number): number => {
    const wave = 0.03 * Math.sin(turn * 2 + 1) + 0.022 * Math.sin(turn * 3 + 4) + 0.014 * Math.sin(turn * 7);
    return [[0.84, 15], [0.6, 17], [0.37, 15]].reduce((high, [edge, step], at) => high + step * smooth(edge + 0.05 + wave * (at + 1) * 0.6, edge - 0.045 - 0.03 * Math.sin(turn * 2 + at * 2) + wave * (at + 1) * 0.6, share), 0) + 9 * (1 - share * share);
};
const knoll = (lean: number): Build => (toys) => {
    const { loose } = toys;
    const upAt = (share: number, turn: number): number => knollAt(share, turn + lean);
    const seat = (share: number, turn: number, up = 0): Vec => [Math.cos(turn) * share * 180, Math.sin(turn) * share * 180, upAt(share, turn) + up];
    const besidePath = (share: number, turn: number): number => {
        const start = (turn + lean + 4.4) % whole;
        return Math.min(...[start, start + whole].map((round) => Math.abs(share - 1 + 0.83 * Math.min(1, round / 8.2))));
    };
    const [low, high, bank, soil] = ["#7fa950", "#b4d468", "#527a38", "#bd9c66"].map(colourOf);
    loose.wear(skin("grass", "#ffffff"));
    loose.weave(132, 58, (side, ring) => {
        const [turn, share] = [(side / 132) * whole, Math.max(0.004, 1 - ring / 57)];
        const [x, y, z] = seat(share, turn);
        const [out, along] = [(upAt(share + 0.012, turn) - upAt(Math.max(0, share - 0.012), turn)) / 4.32, (upAt(share, turn + 0.02) - upAt(share, turn - 0.02)) / (7.2 * Math.max(0.1, share))];
        const steep = smooth(0.12, 0.7, -out);
        const worn = Math.max(smooth(12, 5, besidePath(share, turn) * 180 + 5 * lumps(x / 13, y / 13, 3)), smooth(0.2, 0.14, share + 0.05 * lumps(x / 12, y / 12, 8))) * smooth(1.01, 0.95, share);
        const tone = blend(blend(low, high, clamp(z / 52 + 0.5 * lumps(x / 30, y / 26, 6), 0, 1)), bank, steep * (0.8 - 0.4 * lumps(x / 9, y / 9, 2)));
        loose.dye(blend(tone, soil, worn * 0.92));
        loose.corner(x, y, z - worn * 1.6, -out * Math.cos(turn) + along * Math.sin(turn), -out * Math.sin(turn) - along * Math.cos(turn), 1);
    }, true);
    const random = seeded(12 + lean);
    const strewn = (count: number, put: (at: number, x: number, y: number, z: number) => void): void => {
        for (let at = 0; at < count; at++) {
            const [share, turn] = [0.22 + 0.74 * Math.sqrt(random()), random() * whole];
            if (besidePath(share, turn) > 0.07) put(at, ...seat(share, turn, -1));
        }
    };
    strewn(190, (at, x, y, z) => toys.put(tuft(), x, y, { z, size: 0.5 + 0.5 * random(), turn: at, tint: of(["#7fae48", "#9cc858", "#6a9a40"], at) }));
    strewn(70, (at, x, y, z) => toys.put(bloom(of([0, 4, 0], at)), x, y, { z, size: 0.42 + 0.22 * random(), turn: at, tint: of(["#f6e6bd", "#f4c843", "#ea93b4"], at) }));
    strewn(24, (at, x, y, z) => toys.put(fieldstone(at), x, y, { z: z - 1, size: 0.45 + 0.5 * random(), turn: at, tint: of(["#cbc4b4", "#b1aa9b"], at) }));
    for (let stone = 0; stone < 9; stone++) toys.put(fieldstone(stone), Math.cos(stone * 0.7) * 13, Math.sin(stone * 0.7) * 11, { z: 54, size: 0.5 + 0.2 * luck(3, stone), turn: stone, tint: of(["#d2cbbb", "#b7b0a1", "#c4bcab"], stone) });
};

const show = (context: Paint, { key, box, build, floats }: Wanted, x: number, y: number, size = 1, others?: () => readonly Wanted[]): boolean => drawToy(context, key, x, y, box, build, { floats, size, others });
const kept = (key: string, box: Box, build: Build, floats = false): Wanted => ({ key: `kingOfTheHill ${key}`, box, build, floats });
export const knollToy = (context: Paint, { x, y }: Point, radius: number, at: number): boolean => show(context, kept(`knoll ${at}`, knollBox, knoll(at * 2)), x, y, radius / 180);
const flag = { wide: 56, high: 32, drop: 4 };
export const readyBanners = (context: Paint, colours: readonly string[], now: number): void => { for (const colour of colours) flagToy(context, colour, -400, -400, now, flag); };
export const bannerToy = (context: Paint, { x, y }: Point, radius: number, colour: string, now: number): boolean => {
    const foot = y - radius * 0.226;
    const stands = show(context, kept("pole", [130, 130, 30], ({ loose }) => {
        loose.tube(skin("wood", "#d9b483", 2), [[0, 0, -4], [0, 0, 98]], (share) => 2.6 - 0.8 * share, 9);
        loose.ball(brass, 0, 0, 100, 3.6);
    }), x, foot);
    return flagToy(context, colour, x + 2, foot - 58, now, flag) && stands;
};

const herd = [[1850, 300, 2.66, 1.62, 3], [1868, 476, 0.5, 1.5, 0], [1846, 618, 2.95, 1.56, 2], [1858, 748, 2.2, 1.08, 0], [60, 520, 0.25, 1.5, 0], [48, 690, -0.3, 1.54, 1]] as const;
const cowOf = (at: number, step: number): Wanted => {
    const [, , turn, size, rank] = herd[at];
    const looks = (rank ? [-0.66, -0.22, 0.22, 0.66] : [-0.28, 0, 0.28, 0.28])[step];
    return kept(`cow ${at} ${step}`, [180, 130, 16, 22], (toys) => {
        for (const mould of [cow(rank === 2 ? 2 : 1, !rank, looks), ...(rank > 1 ? [dressed(looks, rank > 2)] : [])]) toys.put(mould, 0, 0, { size, turn });
    });
};
const cows = (): Wanted[] => herd.flatMap((_, at) => [0, 1, 2, 3].map((step) => cowOf(at, step)));
const gold = gloss("#ffcb42");
const noteOf = (kind: number): Wanted => kept(`note ${kind}`, [34, 40, 8], (toys) => toys.facing(0, 0, 0, () => {
    for (const x of kind ? [-6, 7] : [0]) {
        toys.loose.within(placed(moved(x, 4), spun(-0.35)), () => toys.loose.ball(gold, 0, 0, 0, 5.2, 3.9, 3));
        toys.loose.tube(gold, [[x + 4.4, 3, 0], [x + 4.4, -15, 0]], 1.2, 7);
    }
    toys.loose.tube(gold, kind ? [[-1.6, -14.6, 0], [11.4, -14.6, 0]] : [[4.4, -15, 0], [10, -10, 0], [9, -5, 0]], 2, 7);
}), true);

const streams: Path2D[] = [];
export const drawAlpLife = (context: Paint, now: number): void => {
    drawPlume(context, steam, 568, 80, now, 0.6);
    drawPlume(context, steam, 258, 122, now, 0.5);
    context.save();
    context.lineCap = "round";
    context.lineWidth = 2;
    context.setLineDash([11, 58, 6, 77]);
    for (const [at, [aside, pace, share]] of [[-16, 15, 0.4], [-3, 10, 0.55], [9, 12, 0.5], [20, 18, 0.34]].entries()) {
        context.strokeStyle = `rgba(238, 250, 248, ${share})`;
        context.lineDashOffset = -now / pace - aside * 9;
        context.stroke((streams[at] ??= new Path2D(brook.map(([x, y], place) => `${place && Math.hypot(x - 108, y - 936) >= 34 ? "L" : "M"}${x + aside * 0.55} ${y - aside * 0.8}`).join(" "))));
    }
    context.restore();
    for (const at of herd.keys()) {
        const beat = Math.sin(now / (1500 + at * 310) + at * 1.9) * 14;
        show(context, cowOf(at, Math.round(clamp(beat + 1.5, 0, 3))), herd[at][0], herd[at][1], 1, cows);
    }
    const guard = (step: number): Wanted => kept(`marmot ${step}`, [70, 90, 20], (toys) => toys.put(marmot(), 0, 0, { size: 1.45, turn: 2.6 - step * 0.45 }));
    show(context, guard(Math.round(clamp(2 + Math.sin(now / 1300) * 20, 0, 4))), 1866, 884, 1, () => [0, 1, 2, 3, 4].map(guard));
    for (let note = 0; note < 3; note++) {
        const share = (now / 4200 + note / 3) % 1;
        if (now % 16800 > 12600 && share < 0.4) continue;
        context.globalAlpha = Math.min(1, share * 6, 3 - share * 3);
        show(context, noteOf(note % 2), 1196 + share * 74 + 9 * Math.sin(share * 9 + note), 140 - share * 34, 0.85 + 0.4 * share);
        context.globalAlpha = 1;
    }
    for (const [at, tone] of ["#f0903c", "#6f9fe0"].entries()) {
        const beat = now / 2900 + at * 3;
        const wing = (phase: number): Wanted => kept(`butterfly ${tone} ${phase}`, [40, 40], butterfly(tone, phase), true);
        show(context, wing(Math.floor(Math.abs(Math.sin(now / 95 + at)) * 3.99)), [1850, 70][at] + 40 * Math.sin(beat), [770, 330][at] + 50 * Math.sin(beat * 0.63), 0.8, () => [0, 1, 2, 3].map(wing));
    }
};

export const drawCableCar = (context: Paint, now: number): void => {
    const share = (now % 26000) / 17000;
    if (share > 1) return;
    context.save();
    context.translate(-500 + 2920 * share, 1130 - 990 * share);
    context.rotate(-0.327);
    const cable = context.createLinearGradient(-430, 0, 430, 0);
    for (const [at, dark] of [[0, 0], [0.5, 0.24], [1, 0]]) cable.addColorStop(at, `rgba(22, 46, 30, ${dark})`);
    context.fillStyle = cable;
    context.fillRect(-430, -76, 860, 4);
    context.fillStyle = "rgba(22, 46, 30, 0.08)";
    for (const out of [-4, 0, 4, 8]) {
        context.beginPath();
        context.roundRect(-30 - out, -71 - out / 2, 60 + out * 2, 10 + out, 5 + out);
        context.rect(-4 - out / 3, -61, 8 + out * 0.6, 34);
        context.roundRect(-56 - out, -31 - out, 112 + out * 2, 62 + out * 2, 20 + out);
        context.fill();
    }
    context.restore();
};

const drifts = [
    [1868, 210, 60, 44, 0], [1884, 392, 40, 40, 1], [1876, 560, 44, 34, 2], [1880, 812, 42, 36, 1], [1800, 1000, 120, 34, 0], [1470, 1016, 170, 26, 2], [1080, 1020, 190, 24, 1], [720, 1016, 150, 26, 0], [520, 1000, 90, 26, 2],
    [46, 230, 50, 50, 1], [54, 400, 44, 60, 0], [40, 600, 40, 40, 2], [66, 800, 60, 34, 1], [830, 130, 90, 30, 2], [1300, 126, 60, 28, 0],
] as const;
const petals = [["#e989ae", "#f3b1c8", "#d96a98"], ["#f5c93e", "#f8da6e", "#f3e6bf"], ["#5d79dc", "#8b7fe0", "#4b67cf"]] as const;
export const layAlp = (toys: Diorama): void => {
    const random = seeded(31);
    toys.blades = 4.4;
    layLand(toys);
    for (const [at, [x, y, size]] of ([[28, 96, 1.3], [92, 78, 1.15], [150, 112, 1.35], [196, 72, 1], [250, 82, 1.2], [418, 76, 1.1], [872, 74, 1.25], [930, 96, 1], [984, 70, 1.35], [1284, 78, 1.2], [1338, 98, 0.95], [1580, 76, 1.2], [1692, 100, 1.4], [1750, 74, 1.15], [1812, 112, 1.3], [1880, 84, 1.4], [1926, 130, 1.1], [-6, 168, 1.2]] as const).entries()) toys.put(pine(at % 5), x, y, { size, turn: at * 1.7, tint: of(["#4d8f58", "#5f9f58", "#437f52", "#6ba75c"], at * 3) });
    toys.put(alpHouse(false), 524, 126, { size: 1.42, turn: 0.05 });
    toys.put(alpHouse(true), 1450, 132, { size: 1.32, turn: -0.08 });
    toys.put(cheeses(), 358, 148, { size: 1.02, turn: -0.04 });
    for (const [x, y, size] of [[624, 172, 0.9], [646, 180, 0.8]] as const) toys.put(churn(), x, y, { size });
    toys.put(cheeseFire(), 260, 162, { size: 1.05 });
    toys.light([260, 176, 18], 90, "#ff9c48", 0.6);
    toys.put(trough(), 738, 148, { size: 1.12, turn: 0.06 });
    lanterns(toys, [[84, 318], [1836, 236], [690, 158], [78, 610], [1838, 412], [1345, 148], [1836, 690], [92, 828], [1716, 150], [1846, 930]]);
    toys.put(person(herder), 1040, 150, { size: 1.34, turn: -1.25 });
    toys.put(alphorn(), 1040, 150, { size: 1.34, turn: 0.32 });
    for (const [x, y, turn] of [[1562, 150, 0.12], [1634, 166, -0.1]] as const) toys.put(sheaves(), x, y, { size: 1.05, turn, tint: "#cfc25e" });
    for (const line of [wound(9, [1104, 104], [1190, 98], [1268, 107]), wound(12, [1908, 214], [1899, 330], [1914, 442]), wound(12, [16, 230], [26, 330], [12, 446]), wound(7, [1906, 706], [1897, 784])]) for (const [at, [x, y]] of line.entries()) for (let row = 0; row < 7; row++) {
        const [side, up] = [luck(at * 7 + row, x), row < 4 ? 0 : row < 6 ? 6.4 : 12];
        toys.put(fieldstone(at + row * 3), x + (row % 2 ? -1 : 1) * (9 - up * 0.6) * (row === 6 ? 0.2 : 0.7) + 4 * (side - 0.5), y + (row % 4 < 2 ? -4 : 4) + 3 * side, { z: toys.heightAt(x, y) + up, size: 0.86 + 0.5 * side, turn: at * 2.4 + row, tint: of(["#cbc3b1", "#aaa291", "#bdb4a0", "#99927f"], at * 3 + row * 5) });
    }
    toys.put(footbridge(4, 124), 108, 936, { size: 1.02, turn: -0.92, z: 2 });
    for (let at = 0; at < 38; at++) {
        const [x, y] = of(brook, 1 + luck(4, at) * (brook.length - 4));
        const aside = at % 5 ? (at % 2 ? 1 : -1) * (30 + 12 * luck(6, at)) : 26 * (luck(8, at) - 0.5);
        if (Math.hypot(x - 108, y - 936) < 40) continue;
        toys.put(at % 3 ? fieldstone(at) : rock(at % 6), x + aside * 0.55, y - aside * 0.8, { size: (at % 3 ? 0.7 : 0.5) + 0.5 * luck(5, at), turn: at, z: -8, tint: of(["#c4bdad", "#a8a294", "#d3ccbc"], at) });
        if (at % 5 === 0) for (let drop = 0; drop < 5; drop++) toys.loose.ball(skin("cotton", "#edf5ef"), x + aside * 0.55 + 9 + drop * 3 * luck(at, drop), y - aside * 0.8 + 8 + 4 * luck(drop, at), -5, 3.4 - drop * 0.4, 2.4, 1.2);
    }
    for (const [at, [x, y, size]] of ([[1896, 180, 1], [1790, 1034, 1.2], [1848, 1010, 0.8], [1902, 952, 1.3], [16, 760, 1.1], [60, 1050, 1.3], [1902, 896, 0.9], [84, 176, 0.8]] as const).entries()) toys.put(rock(at), x, y, { size, turn: at * 2, tint: of(["#cfc8b8", "#b9b2a2"], at) });
    for (const [x, y, wide, high, kind] of drifts) for (let head = 0; head < wide * 0.5; head++) {
        const [turn, reach] = [random() * whole, Math.sqrt(random())];
        const [atX, atY] = [x + Math.cos(turn) * reach * wide, y + Math.sin(turn) * reach * high];
        toys.put(bloom([4, 0, 2][kind]), atX, atY, { size: 0.5 + 0.3 * random(), turn: head, tint: pick(random, petals[kind]) });
        if (head % 2) toys.put(tuft(), atX + between(random, -14, 14), atY + between(random, -8, 8), { size: 0.7 + 0.6 * random(), turn: head, tint: pick(random, ["#6fa345", "#8bbb4e"]) });
    }
    for (let at = 0, tries = 0; at < 380 && tries < 9000; tries++) {
        const [x, y] = [between(random, -10, 1930), between(random, 80, 1060)];
        const out = outAt(x, y);
        if (out < -6 || wetAt(x, y) < 40 || herd.some(([atX, atY]) => Math.hypot(atX - x, atY - 26 - y) < 44) || (y < 190 && x > 200 && x < 1700 && random() < 0.6)) continue;
        const isBush = at % 9 === 0 && out > 30;
        toys.put(isBush ? bush(at % 4) : tuft(), x, y, { size: isBush ? 0.4 + 0.3 * random() : 0.7 + 0.7 * random(), turn: at, tint: pick(random, isBush ? ["#5f9a4a", "#d9688e", "#6fa850"] : ["#6fa345", "#8bbb4e", "#5d9240"]) });
        at++;
    }
};

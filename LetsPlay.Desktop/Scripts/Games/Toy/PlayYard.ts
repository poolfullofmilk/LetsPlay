import type { Rectangle } from "../Contract.ts";
import type { Diorama } from "./Diorama.ts";
import type { Look } from "./Folk.ts";
import { person } from "./Folk.ts";
import { bloom, duckling } from "./GardenLand.ts";
import { football } from "./Harbour.ts";
import { cabbage } from "./IsleModels.ts";
import { bush, curve, model } from "./Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { of, ringOf } from "./Outdoors.ts";
import { brass, iron, luck, whole } from "./Props.ts";
import { bucket, sandCastle } from "./Seaside.ts";
import { rise } from "./Stage.ts";
import { lettered } from "./WestLand.ts";

const skin = (kind: Kind, colour: string, tint?: 1 | 2): Skin => ({ kind, colour, tint });
const [first, second] = [skin("painted", "#ffffff", 1), skin("painted", "#ffffff", 2)];
const [cream, soil, rubber, bark] = [skin("painted", "#e4dac6"), skin("clay", "#5e4534"), skin("clay", "#46424a"), skin("sand", "#94704a")];
const chalky = ["#b3604b", "#c99a45", "#4d8488", "#7d9a63", "#94708a"] as const;

export const roundLoop = (left: number, top: number, right: number, bottom: number, corner: number): Flat[] => ([[right - corner, top + corner], [right - corner, bottom - corner], [left + corner, bottom - corner], [left + corner, top + corner]] as const).flatMap(([x, y], side) => Array.from({ length: 13 }, (_, step): Flat => {
    const turn = ((side - 1 + step / 12) * Math.PI) / 2;
    return [x + Math.cos(turn) * corner, y + Math.sin(turn) * corner];
}));
const raised = (mould: Mould, wear: Skin, { x, y, width, height }: Rectangle, low: number, high: number, round: number): void => {
    const back = y + rise * high;
    mould.box(wear, x + width / 2, (back + y + height) / 2, low, width, y + height - back, high - low, round);
};

export const satchel = (variant: number): Mould => model(`yard satchel${variant % 3}`, (mould) => {
    if (variant % 3 === 0) {
        mould.box(first, 0, 0, 0, 24, 9, 17, 2.4);
        mould.box(second, 0, 0.8, 7.6, 24.6, 10, 10.4, 2.4);
        for (const x of [-7, 7]) mould.box(brass, x, 6, 5.4, 3, 1.4, 4, 0.5);
    } else if (variant % 3 === 1) {
        mould.blob(first, 0, 0, 10, 10, 6.4, 11.4, 0.05, 3, 1, 22);
        mould.box(second, 0, 5, 2, 13, 5, 9, 2.4);
        mould.tube(second, [[-5, 1, 20], [0, 1, 24], [5, 1, 20]], 1, 6);
    } else {
        mould.within(placed(moved(0, 0, 7), spun(Math.PI / 2, 1)), () => mould.lathe(first, 0, 0, 0, eased([[0, -15], [7, -15], [7, 15], [0, 15]], [0, 2.4, 2.4, 0]), 22));
        for (const x of [-7, 7]) mould.within(placed(moved(x, 0, 7), spun(Math.PI / 2, 1)), () => mould.lathe(second, 0, 0, 0, eased([[7, -1.2], [7.5, -1.2], [7.5, 1.2], [7, 1.2]], 0.3), 22));
        mould.tube(second, [[-7, 0, 14], [-4, 1, 18], [4, 1, 18], [7, 0, 14]], 0.9, 6);
    }
    if (variant % 3 === 0) mould.tube(second, [[-5, -1, 17], [-4, -1, 21], [4, -1, 21], [5, -1, 17]], 1, 6);
});

export const yardBall = (variant: number): Mould => model(`yard ball${variant % 5}`, (mould) => {
    if (variant % 5 === 0) return mould.within(placed(moved(0, 0, 7.4), spun(0.6, 0), sized(0.49)), () => football(mould, "#e6dfd0"));
    const [reach, tone, seam] = ([[0, "", ""], [8, "#c8703a", "#4a3431"], [3.6, "#c3cf5a", "#efe9d6"], [6.4, "#b84f42", "#efe4cf"], [6, "#4c7f96", "#e6d79a"]] as const)[variant % 5];
    mould.ball(skin("clay", tone), 0, 0, reach, reach);
    for (const turn of [0.4, 0.4 + Math.PI / 2]) mould.within(placed(moved(0, 0, reach), spun(turn), spun(1.2, 0)), () => mould.tube(skin("clay", seam), ringOf(reach * 0.985, 0, 22), reach * 0.075, 4));
});

export const plainBench = (toys: Diorama, cell: Rectangle, variant: number): void => {
    const { loose } = toys;
    const [isFlat, high, back] = [cell.width > cell.height, 17, cell.y + rise * 17];
    const [midX, front] = [cell.x + cell.width / 2, cell.y + cell.height];
    const deep = front - back;
    const wood: Skin = { kind: "wood", colour: of(["#b5834f", "#a57344", "#bf935f"], variant), along: isFlat ? 0 : 1 };
    for (let slat = 0; slat < 3; slat++) isFlat
        ? loose.box(wood, midX, back + ((slat + 0.5) * deep) / 3, high - 4.4, cell.width, deep / 3 - 1.5, 4.4, 1.6)
        : loose.box(wood, cell.x + ((slat + 0.5) * cell.width) / 3, back + deep / 2, high - 4.4, cell.width / 3 - 1.5, deep, 4.4, 1.6);
    for (const share of isFlat ? [0.13, 0.87] : [0.1, 0.95]) isFlat
        ? loose.box(iron, cell.x + share * cell.width, back + deep / 2, 0, 9, deep - 3, high - 4, 1.6)
        : loose.box(iron, midX, back + share * deep, 0, cell.width - 5, 9, high - 4, 1.6);
    const at = (share: number): Flat => (isFlat ? [cell.x + share * cell.width, back + deep / 2] : [midX, back + share * deep]);
    const [x, y] = at(variant % 2 ? 0.27 : 0.72);
    if (variant % 4 < 3) toys.put(satchel(variant), x, y, { z: high, size: 0.92, turn: (variant % 2 ? 0.3 : -0.4) + (isFlat ? 0 : 0.5), tint: of(["#8a5138", "#4d7484", "#8c8440"], variant), other: of(["#a86c46", "#c9a24e", "#5f5a3a"], variant) });
    if (variant % 4 > 1) {
        const [atX, atY] = at(variant % 2 ? 0.62 : 0.34);
        loose.within(placed(moved(atX, atY, high), spun(0.4 + variant)), () => {
            for (const [up, tone, wide] of [[0, "#8f4f45", 17], [3, "#5b7d6a", 14.6]] as const) { loose.box(skin("paper", "#dcd2bc"), 0.7, 0, up + 0.5, wide - 1, 11, 2, 0.5); loose.box(skin("painted", tone), 0, 0, up + 2.4, wide, 12, 0.9, 0.4); }
            loose.ball(skin("clay", "#b8483c"), 1, 0, 9, 3.6);
        });
    }
};

export const brickWall = (toys: Diorama, cell: Rectangle, seed: number): void => {
    const { loose } = toys;
    const [isFlat, high, back] = [cell.width > cell.height, 27, cell.y + rise * 27];
    const [midX, front] = [cell.x + cell.width / 2, cell.y + cell.height];
    loose.box(skin("clay", "#a08c78"), midX, (back + front) / 2, 0, cell.width - 3, front - back - 3, high - 5, 1);
    for (let course = 0; course < 3; course++) for (let [x, place] = [cell.x - (course % 2 ? 11 : 0), 0]; x < cell.x + cell.width - 3; x += 22, place++) {
        const [from, to] = [Math.max(x, cell.x), Math.min(x + 22, cell.x + cell.width)];
        if (to - from > 4) loose.box(skin("stone", of(["#a4604a", "#96543f", "#b06d53", "#9c5a47"], luck(seed + course, place) * 4)), (from + to) / 2, front - 3.6, course * 7.2 + 0.5, to - from - 1.5, 7.2, 6.2, 1.1);
    }
    const [from, long] = isFlat ? [cell.x, cell.width] : [back, front - back];
    const count = Math.round(long / 33);
    const cuts = Array.from({ length: count + 1 }, (_, place) => from + ((place + (place && place < count ? 0.44 * (luck(seed + 7, place) - 0.5) : 0)) * long) / count);
    for (let place = 0; place < count; place++) {
        const [mid, span] = [(cuts[place] + cuts[place + 1]) / 2, cuts[place + 1] - cuts[place] - 1.4];
        const stone = skin("stone", of(["#b7a68c", "#a89880", "#c0b098"], luck(seed + 9, place) * 3));
        if (isFlat) loose.box(stone, mid, (back + front) / 2, high - 5, span, front - back, 5, 2);
        else loose.box(stone, midX, mid, high - 5, cell.width, span, 5, 2);
    }
};

export const climbingDome = (toys: Diorama, x: number, y: number, reach: number): void => {
    const { loose } = toys;
    loose.lathe(bark, x, y, -0.4, eased([[0, 0], [reach, 0], [reach - 1.6, 2], [0, 2]], [0, 0.6, 1, 0]), 72);
    const levels = [0, 0.32, 0.62, 0.88].map((share): Flat => [Math.cos(share * Math.PI * 0.5) * (reach - 4), 3 + Math.sin(share * Math.PI * 0.5) * reach * 0.5]);
    const node = (level: number, at: number): Vec => {
        const [out, up] = levels[level];
        const turn = ((at + level / 2) / 10) * whole;
        return [x + Math.cos(turn) * out, y + Math.sin(turn) * out + rise * up * 0.62, up];
    };
    const bar = (tone: string, from: Vec, to: Vec): void => loose.tube(skin("enamel", tone), [from, to], 2.5, 7);
    for (let at = 0; at < 10; at++) for (let level = 0; level < 4; level++) {
        bar(of(["#8f4a3c", "#b98a3c", "#3f7378", "#a3563f"], level), node(level, at), node(level, at + 1));
        if (level < 3) for (const side of [0, 1]) bar(of(["#a3563f", "#3f7378", "#b98a3c"], level), node(level, at + side), node(level + 1, at));
        loose.ball(skin("metal", "#c3bdb0"), ...node(level, at), 4);
    }
};

export const flowerTub = (toys: Diorama, x: number, y: number, reach: number, variant: number): void => {
    const { loose } = toys;
    const high = 18;
    const foot = y + rise * high;
    loose.lathe(skin("stone", of(["#a8987f", "#a47a5d", "#8f8d84"], variant)), x, foot, 0, eased([[0, 0], [reach - rise * high, 0], [reach - 4.6, 12.4], [reach, 13.6], [reach, high], [reach - 6, high], [reach - 8, 13], [0, 13]], [0, 2.4, 1, 1.2, 1.8, 1.4, 1, 0]), 60);
    loose.ball(soil, x, foot, 12, reach - 7.4, reach - 7.4, 4.6);
    const room = reach - 15;
    const each = (count: number, shape: (atX: number, atY: number, place: number) => void, from = 0): void => {
        for (let place = 0; place < count; place++) {
            const [turn, out] = [place * 2.4 + variant, room * Math.sqrt(from + ((1 - from) * (place + 0.5)) / count)];
            shape(x + Math.cos(turn) * out, foot + Math.sin(turn) * out, place);
        }
    };
    const leaves = (count: number, tones: readonly string[], size = 0.42, from = 0): void => each(count, (atX, atY, place) => toys.put(bush(place + variant), atX, atY, { z: 11, size: size * (reach / 52), turn: place, tint: of(tones, place) }), from);
    const kind = variant % 4;
    if (kind === 0) { leaves(13, ["#5b8a45", "#6d9a4c", "#4f7d42"]); each(24, (atX, atY, place) => toys.put(bloom(place), atX, atY, { z: 19, size: 0.72, turn: place, tint: of(["#b95468", "#cf9a48", "#d9ccb2", "#b95468"], place) })); }
    else if (kind === 1) { loose.blob(skin("foliage", "#4f7a3f"), x, foot, 20, reach * 0.5, reach * 0.5, 15, 0.12, variant, 1.5, 34); leaves(9, ["#6d9a4c", "#5b8a45"], 0.24, 0.72); each(15, (atX, atY, place) => toys.put(bloom(place * 2), atX, atY, { z: 14, size: 0.66, tint: of(["#ddd2b8", "#cfa24c"], place) }), 0.66); }
    else if (kind === 2) { each(13, (atX, atY, place) => toys.put(cabbage(place), atX, atY, { z: 14, size: (1.15 + 0.3 * luck(variant, place)) * (reach / 56), turn: place, tint: of(["#7fa35a", "#8a6c86", "#6f9a50"], place) })); loose.box(skin("wood", "#c9a778"), x + room * 0.5, foot + room * 0.62, 16, 15, 1.6, 11, 0.8); }
    else { leaves(12, ["#6b8a58", "#7a9660"], 0.36); each(34, (atX, atY, place) => { for (const lean of [-3, 0, 3]) loose.ball(skin("cotton", of(["#7d6ba3", "#907cb3", "#716097"], place + lean + 3)), atX + lean, atY + lean * 0.6, 24 + 3 * luck(place, lean), 1.9, 1.9, 4.6); }); }
};

const bat = (): Mould => model("yard bat", (mould) => {
    mould.lathe(first, 0, 0, 0.6, eased([[0, 0], [8.6, 0], [8.6, 1.6], [0, 1.6]], [0, 0.6, 0.6, 0]), 26);
    mould.box({ kind: "wood", colour: "#c2965f", along: 0 }, 11.6, 0, 0.4, 10, 3.6, 2.2, 1);
});
export const pingPong = (toys: Diorama, cell: Rectangle, variant: number): void => {
    const { loose } = toys;
    const [high, midX, back, front] = [30, cell.x + cell.width / 2, cell.y + rise * 30, cell.y + cell.height];
    const [mid, deep] = [(back + front) / 2, front - back];
    for (const x of [-1, 1]) for (const y of [back + 9, front - 5]) loose.box(iron, midX + x * cell.width * 0.36, y, 0, 6, 6, high - 4, 1.4);
    raised(loose, skin("painted", of(["#437380", "#55795a", "#3f6a80"], variant)), cell, high - 4.6, high, 1.8);
    for (const [x, y, wide, tall] of [[midX, back + 4.6, cell.width - 12, 2.2], [midX, front - 4.6, cell.width - 12, 2.2], [cell.x + 6, mid, 2.2, deep - 9], [cell.x + cell.width - 6, mid, 2.2, deep - 9], [midX, mid, cell.width - 12, 1.4]]) loose.box(cream, x, y, high - 0.4, wide, tall, 0.8, 0.3);
    loose.box(skin("cloth", "#77766f"), midX, mid, high, 1.6, deep - 1, 6.6, 0.5);
    loose.box(cream, midX, mid, high + 6, 2.4, deep - 1, 1.8, 0.7);
    if (variant % 4 === 3) {
        toys.put(satchel(1), midX - 52, mid - 8, { z: high, tint: "#7d5f86", other: "#c9a24e", turn: 0.3 });
        for (const [place, x] of [30, 52].entries()) { loose.box(skin("painted", of(["#c9a24e", "#5b8a86"], place)), midX + x, mid + 12 - place * 20, high, 17, 12, 5, 1.8); loose.ball(skin("clay", of(["#b8483c", "#8fa04a"], place)), midX + x + 16, mid + 6 - place * 16, high + 3.4, 3.6); }
    } else {
        for (const [place, side] of [-1, 1].entries()) toys.put(bat(), midX + side * (44 + 14 * luck(variant, place)), mid + (luck(variant + 3, place) - 0.5) * 34, { z: high, turn: luck(variant + 5, place) * 6, tint: of(["#a8483c", "#4a4650"], place + variant) });
        loose.ball(skin("clay", "#eee3cb"), midX + (variant % 2 ? 26 : -22), mid + 12, high + 2.8, 2.9);
    }
};

export const yardTyre = (toys: Diorama, x: number, y: number, reach: number, variant: number): void => {
    const { loose } = toys;
    const high = reach * 0.46;
    const [own, foot] = [reach - 0.375 * high, y + 0.375 * high];
    loose.within(placed(moved(x, foot, 0), sized(reach / own, 1, 1)), () => {
        loose.lathe(rubber, 0, 0, 0, eased([[own * 0.48, 2.4], [own * 0.58, 0], [own * 0.9, 0], [own, high * 0.24], [own, high * 0.76], [own * 0.9, high], [own * 0.58, high], [own * 0.48, high - 3]], [0, 1.4, 2.4, 3, 3, 2.4, 1.6, 0]), 44);
        for (let tread = 0; tread < 20; tread++) loose.within(placed(spun((tread / 20) * whole), moved(own * 0.985, 0, high * 0.26)), () => loose.box(rubber, 0, 0, 0, 2.6, own * 0.17, high * 0.48, 0.8));
        loose.lathe(skin("clay", of(chalky, variant)), 0, 0, high - 0.6, eased([[own * 0.64, 0], [own * 0.64, 1.2], [own * 0.84, 1.2], [own * 0.84, 0]], [0, 0.5, 0.5, 0]), 44);
    });
    loose.ball(soil, x, foot, 0, own * 0.56, own * 0.56, high * 0.42);
    if (variant % 3 === 0) toys.put(yardBall(variant), x, foot, { z: high * 0.3, size: own * 0.06 });
    else for (let place = 0; place < 7; place++) toys.put(bloom(place + variant), x + Math.cos(place * 2.4) * own * 0.3, foot + Math.sin(place * 2.4) * own * 0.3, { z: high * 0.4, size: 0.62, tint: of(["#d9b05a", "#c4697a", "#e2d8c2"], place + variant) });
};

export const paddlingPool = (toys: Diorama, x: number, y: number, reach: number, variant: number): void => {
    const { loose } = toys;
    const [thick, high] = [8.6, 28];
    const [own, foot] = [reach - thick - 0.375 * high, y + 0.375 * high];
    const [low, top] = of([["#a85a4c", "#d9cfb8"], ["#4b7f86", "#cfa552"], ["#cbbf9f", "#6f93a8"], ["#7f9a60", "#d8c8a4"]] as const, variant);
    loose.within(placed(moved(x, foot, 0), sized(reach / (own + thick), 1, 1)), () => {
        loose.tube(skin("enamel", low), ringOf(own, thick - 0.4, 60), thick, 14);
        loose.tube(skin("enamel", top), ringOf(own, high - thick, 60), thick, 14);
        for (let dot = 0; dot < 12; dot++) loose.within(placed(spun(((dot + 0.5) / 12) * whole), moved(own, 0, high - 0.6)), () => loose.ball(skin("enamel", low), 0, 0, 0, 3.6, 4.2, 0.9));
        loose.lathe(skin("water", "#69b4c0"), 0, 0, 13, eased([[0, 0], [own, 0], [own, 1], [0, 1]], 0), 60);
    });
    const put = (turn: number, out: number): Flat => [x + Math.cos(turn) * own * out, foot + Math.sin(turn) * own * out];
    if (variant % 4 === 0) for (const [place, turn] of [0.2, 0.9, 1.7, 3.6].entries()) toys.put(duckling(), ...put(turn, place < 3 ? 0.5 : 0.35), { z: 14, size: place < 3 ? 0.9 : 1.5, turn: turn + 1.9 });
    else if (variant % 4 === 1) toys.put(person({ build: 0, legs: "floor", arms: "cheer", head: "straw", hat: "#d7b76a", shirt: "#c9785a", trousers: "#4d8488", up: 0.3 }), ...put(1.2, 0.12), { z: 9, size: 1.16, turn: 0.2 });
    else if (variant % 4 === 2) {
        const [atX, atY] = put(2.4, 0.3);
        loose.within(placed(moved(atX, atY, 14), spun(-0.4)), () => { loose.slab(skin("painted", "#b3604b"), [[[-16, -7], [12, -7], [22, 0], [12, 7], [-16, 7]]], -2, 8, 2); loose.box(cream, -4, 0, 6, 13, 9, 6, 1.6); loose.post(skin("painted", "#c99a45"), -4, 0, 11, 2.6, 7, 1); });
    } else for (const [place, turn] of [0.7, 3.4].entries()) { const [atX, atY] = put(turn, 0.42); if (place) toys.put(yardBall(3), atX, atY, { z: 12, size: 1.5 }); else loose.tube(skin("enamel", "#d08a55"), ringOf(13, 16, 28).map(([alongX, alongY, z]): Vec => [atX + alongX, atY + alongY, z]), 5, 10); }
};

export const spinnerReach = 80;
export const spinnerSteps = 12;
export const spinner = (toys: Diorama, step: number): void => {
    const [high, { loose }] = [15, toys];
    const own = spinnerReach - 0.375 * high;
    loose.within(placed(moved(0, 0.375 * high, 0), sized(spinnerReach / own, 1, 1), spun((step / spinnerSteps) * (Math.PI / 2))), () => {
        for (let wedge = 0; wedge < 8; wedge++) loose.within(spun((wedge / 8) * whole), () => loose.lathe(wedge % 2 ? skin("painted", "#d6c9ae") : skin("painted", "#a9584a"), 0, 0, 6, eased([[0, 0], [own - 4, 0], [own - 1, 2], [own - 1, 7], [own - 5, high - 6], [0, high - 6]], [0, 1, 1, 1.4, 1.4, 0]), 12, whole / 8));
        loose.tube(skin("metal", "#b3b5b0"), ringOf(own - 2, high - 2, 64), 2.6, 9);
        for (let hoop = 0; hoop < 4; hoop++) loose.within(spun(((hoop + 0.5) / 4) * whole), () => loose.tube(skin("metal", "#c4bda9"), eased([[24, 8], [24, 27], [56, 27], [56, 8]], [0, 7, 7, 0], 5).map(([out, up]): Vec => [out, 0, up]), 2.3, 8));
        loose.post(skin("metal", "#8d918f"), 0, 0, 8, 6, 14, 2);
        loose.ball(skin("enamel", "#c99a45"), 0, 0, 23, 7.6);
    });
};

export const sandPit = (toys: Diorama, cell: Rectangle, variant: number): void => {
    const { loose } = toys;
    const [high, front] = [13, cell.y + cell.height];
    const back = cell.y + rise * high;
    const [midX, midY] = [cell.x + cell.width / 2, (back + front) / 2];
    const heap = (across: number, down: number): number => 5 + 4 * lumps(across * 5 + variant, down * 4, 3) + 2 * lumps(across * 17, down * 13, variant);
    loose.sheet(skin("sand", "#cdb07c"), 26, 18, (across, down) => [cell.x + 5 + across * (cell.width - 10), back + 5 + down * (front - back - 10), heap(across, down)]);
    const wood = (along: 0 | 1, shade: number): Skin => ({ kind: "wood", colour: of(["#a97a48", "#b88954", "#9c6e40"], shade + variant), along });
    for (const y of [back + 6.5, front - 6.5]) loose.box(wood(0, 1), midX, y, 0, cell.width, 13, high, 2.4);
    for (const x of [cell.x + 6.5, cell.x + cell.width - 6.5]) loose.box(wood(1, 0), x, midY, 0, 13, front - back - 24, high - 1.4, 2.4);
    const at = (across: number, down: number): readonly [number, number, { z: number }] => [cell.x + across * cell.width, back + down * (front - back), { z: heap(across, down) - 1 }];
    const [isTall, side] = [cell.height > cell.width, variant % 2 ? 0.3 : 0.7];
    const [castleX, castleY, castle] = isTall ? at(0.5, 0.25) : at(side, 0.42);
    toys.put(sandCastle(variant + 1), castleX, castleY, { ...castle, size: 0.5, tint: "#d6b985", turn: variant * 0.6 });
    const [pailX, pailY, pail] = isTall ? at(0.3, 0.84) : at(1 - side, 0.68);
    toys.put(bucket(variant), pailX, pailY, { ...pail, tint: of(chalky, variant + 2) });
    for (let cake = 0; cake < 4; cake++) {
        const [x, y, { z }] = isTall ? at(0.32 + (cake % 2) * 0.32, 0.5 + 0.09 * cake) : at(0.5 + (0.5 - side) * (0.35 + 0.42 * cake), 0.28 + 0.2 * luck(variant, cake));
        loose.lathe(skin("sand", "#c4a46e"), x, y, z, eased([[0, 0], [9.6, 0], [7.4, 9], [0, 9]], [0, 1, 1.6, 0]), 20);
    }
    loose.within(placed(moved(pailX + 20, pailY - 6, pail.z + 3), spun(0.9)), () => { loose.tube(skin("wood", "#c2965f"), [[0, 0, 0], [22, 0, 5]], 1.6, 7); loose.ball(skin("enamel", of(chalky, variant)), -6, 0, 0, 7.4, 5.4, 1.4); });
};

export const crawlTube = (toys: Diorama, cell: Rectangle, variant: number): void => {
    const { loose } = toys;
    const isFlat = cell.width > cell.height;
    const reach = isFlat ? cell.height / 2.5 : cell.width / 2;
    const [front, half] = [cell.y + cell.height, isFlat ? cell.width / 2 : (cell.height - rise * 2 * reach) / 2];
    const frame = isFlat ? placed(moved(cell.x + half, front - reach * 1.25 + rise * reach, reach), spun(Math.PI / 2, 1)) : placed(moved(cell.x + reach, front - half, reach), spun(Math.PI / 2, 0));
    const tone = of(["#a39b8c", "#98948a", "#ada28f"], variant);
    loose.within(frame, () => {
        loose.lathe(skin("stone", tone), 0, 0, 0, eased([[reach - 7, 26 - half], [reach - 7, -half], [reach - 1.4, -half], [reach - 1.4, half], [reach - 7, half], [reach - 7, half - 26]], [0, 2, 1.6, 1.6, 2, 0]), 40);
        for (const end of [-1, 1]) {
            loose.lathe(skin("stone", tone), 0, 0, 0, eased([[reach - 2, end * (half - 5) - 5], [reach, end * (half - 5) - 5], [reach, end * (half - 5) + 5], [reach - 2, end * (half - 5) + 5]], [0, 1.4, 1.4, 0]), 40);
            loose.lathe(skin("clay", "#3b3530"), 0, 0, end * (half - 24), [[0, 0, 0, end], [reach - 6.4, 0, 0, end]], 30);
        }
        if (variant % 3 === 0) for (const [place, mid] of [-0.4, 0, 0.4].entries()) loose.lathe(skin("painted", of(chalky, variant + place)), 0, 0, 0, eased([[reach - 1.6, mid * half * 1.3 - 6], [reach - 0.9, mid * half * 1.3 - 6], [reach - 0.9, mid * half * 1.3 + 6], [reach - 1.6, mid * half * 1.3 + 6]], [0, 0.4, 0.4, 0]), 40);
    });
    if (variant % 3) for (let mark = 0; mark < 9; mark++) {
        const [along, turn] = [((mark + 0.5) / 9 - 0.5) * half * 1.62, 0.5 + 1.2 * luck(variant, mark)];
        const spot: Vec = isFlat ? [cell.x + half + along, front - 0.5 * reach + Math.cos(turn) * (reach - 1.4), reach + Math.sin(turn) * (reach - 1.4)] : [cell.x + reach + Math.cos(0.5 + turn) * (reach - 1.4), front - half + along, reach + Math.sin(0.5 + turn) * (reach - 1.4)];
        const tilt = isFlat ? spun(turn - Math.PI / 2, 0) : spun(Math.PI / 2 - (0.5 + turn), 1);
        loose.within(placed(moved(...spot), tilt), () => { if (variant % 3 === 1) loose.ball(skin("painted", of(chalky, mark)), 0, 0, 0, 5.4, 5.4, 0.9); else for (let petal = 0; petal < 5; petal++) loose.ball(skin("painted", of(chalky, mark * 2 + variant)), Math.cos((petal / 5) * whole) * 4.4, Math.sin((petal / 5) * whole) * 4.4, 0, 3.2, 3.2, 0.9); });
    }
    if (!isFlat && variant % 2) toys.put(person({ build: 0, legs: "floor", arms: "lap", head: "bob", hair: "#77492d", shirt: "#b08a4a", up: 0.24 }), cell.x + reach, front - 12, { z: 7, size: 1.02 });
};

const letters = "ABCSXYZLOTHE";
export const letterBlock = (toys: Diorama, cell: Rectangle, variant: number): void => {
    const { loose } = toys;
    const [high, front] = [33, cell.y + cell.height];
    const back = cell.y + rise * high;
    const [midX, midY, deep] = [cell.x + cell.width / 2, (back + front) / 2, front - back];
    const [wood, tone] = [skin("clay", of(["#a98458", "#9f7a50", "#b28e62"], variant)), skin("painted", of(["#8a5242", "#99793f", "#466a6d", "#667c54", "#75607a"], variant * 2 + (variant >> 2)))];
    raised(loose, wood, cell, 0, high, 4);
    loose.box(tone, midX, midY, high - 2, cell.width - 13, deep - 12, 2.8, 1);
    loose.box(tone, midX, front - 0.6, 6, cell.width - 13, 1.8, high - 12, 0.8);
    loose.within(moved(midX, midY, high + 0.8), () => lettered(loose, skin("painted", "#cfc4ab"), of([...letters], variant * 5 + 2), 0, 0, 26, 2.1));
};

const beam = 92;
export const swingFrame = (): Mould => model("yard swingFrame", (mould) => {
    for (const side of [-1, 1]) {
        for (const out of [-1, 1]) mould.tube(first, [[side * 47, 0, beam], [side * 55, out * 26, -2]], 2.8, 9);
        mould.tube(first, [[side * 51, -13, 46], [side * 51, 13, 46]], 1.9, 7);
        for (const x of [side * 14, side * 34]) mould.ball(iron, x, 0, beam - 3, 2.4);
        mould.ball(second, side * 54, 0, beam, 4.4);
    }
    mould.tube(second, [[-54, 0, beam], [54, 0, beam]], 3.3, 10);
});
export const swingSteps = 17;
export const swingStep = 4;
export const swingSeat = (toys: Diorama, step: number, rider?: Look): void => {
    const turn = ((step - (swingSteps - 1) / 2) * swingStep) / 68;
    const [y, z] = [Math.sin(turn) * 68, beam - 2 - Math.cos(turn) * 68];
    toys.upright(0, 0, 0, () => {
        for (const x of [-10, 10]) toys.loose.tube(skin("metal", "#a9a79f"), [[x, 0, beam - 3], [x, y, z]], 0.9, 5);
        toys.loose.within(placed(moved(0, y, z), spun(turn, 0)), () => toys.loose.box(skin("clay", "#8f4a3c"), 0, 0, -1.4, 25, 10, 2.8, 1.2));
    });
    if (rider) toys.put(person({ build: 0, legs: "sit", arms: "cheer", up: 0.2, ...rider }), 0, (y - 1) * toys.squash, { z: (z - 12) * toys.squash });
};

export const slide = (): Mould => model("yard slide", (mould) => {
    const line = eased([[-34, 73], [-16, 72], [40, 13], [66, 9]], [0, 16, 18, 0], 7);
    const at = (share: number): Flat => {
        const place = share * (line.length - 1);
        const [from, to] = [line[Math.floor(place)], line[Math.min(line.length - 1, Math.floor(place) + 1)]];
        return [from[0] + (to[0] - from[0]) * (place % 1), from[1] + (to[1] - from[1]) * (place % 1)];
    };
    mould.sheet(skin("metal", "#b9bcb8"), 9, 26, (across, down) => { const [y, z] = at(down); return [(across - 0.5) * 32, y, z + 8 * Math.abs(across * 2 - 1) ** 5]; });
    for (const side of [-1, 1]) {
        mould.tube(first, Array.from({ length: 27 }, (_, step): Vec => { const [y, z] = at(step / 26); return [side * 16.6, y, z + 8.6]; }), 2.6, 8);
        mould.tube(second, curve([side * 16, -30, 78], [side * 16, -44, 118], [side * 16, -58, 78], 10), 2.2, 8);
        mould.tube(second, [[side * 15, -58, 78], [side * 15, -80, -2]], 2.4, 8);
        for (const y of [-34, -54]) mould.tube(iron, [[side * 15, y, -2], [side * 15, y, 70]], 2.4, 8);
    }
    for (let rung = 0; rung < 6; rung++) mould.box(skin("wood", "#b5834f"), 0, -78 + rung * 3.5, 8 + rung * 11.4, 28, 5, 2.4, 0.9);
    mould.box(skin("wood", "#a97a48"), 0, -44, 68, 34, 28, 4, 1.4);
    mould.tube(iron, [[0, 44, -2], [0, 44, 7]], 3, 8);
});

export const ropePyramid = (): Mould => model("yard ropePyramid", (mould) => {
    const [tall, reach, corners] = [124, 60, 6];
    const at = (corner: number, share: number): Vec => [Math.cos(((corner + 0.5) / corners) * whole) * reach * (1 - share), Math.sin(((corner + 0.5) / corners) * whole) * reach * (1 - share), 2 + share * (tall - 8)];
    mould.tube(skin("metal", "#a4a7a3"), [[0, 0, -2], [0, 0, tall]], 3.4, 10);
    mould.ball(second, 0, 0, tall + 3, 6);
    for (let corner = 0; corner < corners; corner++) {
        const [x, y] = at(corner, 0);
        mould.post(skin("stone", "#9c9488"), x, y, -2, 6, 7, 2);
        mould.tube(first, [at(corner, 0), at(corner, 1)], 1.7, 6);
        for (const [level, share] of [0.16, 0.34, 0.52, 0.7, 0.85].entries()) {
            mould.tube(first, [at(corner, share), at(corner + 1, share)], 1.2, 5);
            mould.ball(second, ...at(corner, share), 2.6);
            if (level < 4) mould.tube(first, [at(corner, share), [0, 0, 2 + share * (tall - 8)]], 0.9, 5);
        }
    }
});

export const pencilPost = (variant: number): Mould => model(`yard pencil${variant % 3}`, (mould) => {
    const high = [44, 40, 47][variant % 3];
    mould.lathe(first, 0, 0, -4, eased([[7.6, 0], [7.6, high]], 0), 6);
    mould.lathe(skin("wood", "#d8b888"), 0, 0, high - 4, eased([[7.6, 0], [2.6, 12]], 0), 6);
    mould.lathe(first, 0, 0, high + 8, eased([[2.6, 0], [0, 5.4]], [0, 0.6]), 6);
});

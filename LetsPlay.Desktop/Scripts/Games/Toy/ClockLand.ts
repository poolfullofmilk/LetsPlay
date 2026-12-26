import type { Point, Random } from "../Contract.ts";
import { apart, clamp, mix } from "../Geometry.ts";
import type { Course } from "../MiniGames/MiniGolf.ts";
import { between } from "../Random.ts";
import { disc, type Paint } from "../Scenery.ts";
import { alpha } from "../Theme.ts";
import { cat, mouse, owl } from "./Beasts.ts";
import type { Diorama } from "./Diorama.ts";
import type { Coat, Ground, Laid, Land, Thing } from "./GolfCourse.ts";
import { along, curbDown, curbHigh, drop, hoursOn, layBorder, layGround, layRing, markSpot, of, oval, sightsOf, whole } from "./GolfCourse.ts";
import { clock } from "./Indoors.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { bell } from "./Outdoors.ts";
import { graded } from "./Props.ts";
import type { Build, Wanted } from "./Toys.ts";
import { drawToy } from "./Toys.ts";

const metal = (colour: string): Skin => ({ kind: "metal", colour });
const gloss = (colour: string, glow = 0): Skin => ({ kind: "enamel", colour, glow });
const [brass, steel, copper, silver, blued] = ["#dcae52", "#8fa3bd", "#c98253", "#c9d2dc", "#3f66b8"].map(metal);
const ruby = gloss("#c9284a", 0.12);
const mahogany: Skin = { kind: "wood", colour: "#8a4a2c" };
const star = (reach: number, inner = 0.42, points = 5): Flat[] => Array.from({ length: points * 2 }, (_, tip): Flat => [Math.sin((tip / points) * Math.PI) * reach * (tip % 2 ? inner : 1), -Math.cos((tip / points) * Math.PI) * reach * (tip % 2 ? inner : 1)]);

const pitch = 2.8;
const gear = (mould: Mould, teeth: number, skin: Skin, spokes: number, high = 9): void => {
    const reach = teeth * pitch;
    const step = whole / teeth;
    const rim = Array.from({ length: teeth }, (_, tooth) => [[-0.29, -5.4], [-0.15, 4.4], [0.15, 4.4], [0.29, -5.4]].map(([off, out]): Flat => [Math.cos((tooth + off) * step) * (reach + out), Math.sin((tooth + off) * step) * (reach + out)])).flat();
    const [near, far] = [Math.max(15, reach * 0.24), reach - 17];
    const windows = far - near < 13 ? [] : Array.from({ length: spokes }, (_, spoke) => {
        const arc = (out: number, gap: number) => Array.from({ length: 8 }, (_, part): Flat => {
            const turn = mix((spoke / spokes) * whole + gap / out, ((spoke + 1) / spokes) * whole - gap / out, part / 7);
            return [Math.cos(turn) * out, Math.sin(turn) * out];
        });
        return [...arc(far, reach * 0.06), ...arc(near, reach * 0.055).toReversed()];
    });
    mould.slab(skin, [rim, ...windows], 0, high, 1.8);
    mould.lathe(skin, 0, 0, high - 0.6, eased([[far + 5, 0], [far + 5, 2], [far + 9, 2], [far + 9, 0]], 0.8), 72);
    mould.lathe(silver, 0, 0, high - 1, eased([[0, 0], [near * 0.8, 0], [near * 0.74, 3.4], [0, 3.4]], 1), 36);
    mould.lathe(ruby, 0, 0, high + 2, eased([[0, 0], [near * 0.42, 0], [near * 0.38, 2.6], [0, 4]], [0, 0.6, 1.6, 0]), 28);
};
const screw = (mould: Mould, reach: number): void => {
    mould.lathe(blued, 0, 0, 0, eased([[0, 0], [reach, 0], [reach, 4], [reach * 0.8, 6], [0, 6.4]], [0, 1, 2, 2, 0]), 26);
    mould.box({ kind: "painted", colour: "#16203c" }, 0, 0, 5.8, reach * 1.7, reach * 0.26, 1.1, 0.2);
};
const wheels = [
    { teeth: 38, skin: brass, spokes: 6 },
    { teeth: 26, skin: steel, spokes: 5 },
    { teeth: 17, skin: copper, spokes: 4 },
    { teeth: 30, skin: silver, spokes: 7 },
] as const;
interface Turning extends Point {
    kind: number;
    turn: number;
    quick: number;
}
const trains = new WeakMap<Course, Turning[]>();
const trainOf = (course: Course): Turning[] => {
    const known = trains.get(course);
    if (known) return known;
    const { farAt, lake, corner } = sightsOf(course);
    const { mark } = course;
    const train: Turning[] = [];
    const roomAt = (x: number, y: number, but?: Turning): number =>
        Math.min(farAt(x, y) - 66, y < 250 ? Math.abs(x - 960) - 150 : 999, Math.max(Math.abs(x - mark.x) - 172 * mark.size, y - mark.y - 150 * mark.size, mark.y - 250 * mark.size - y), y - 104, 1040 - y, x + 60, 1980 - x, lake ? apart({ x, y }, lake) - lake.wide * 1.12 : 999, corner ? apart({ x, y }, corner) - 150 : 999, ...train.map((other) => (other === but ? 999 : apart(other, { x, y }) - wheels[other.kind].teeth * pitch - 12)));
    const reachOf = (kind: number) => wheels[kind].teeth * pitch + 6;
    for (let tries = 0; tries < 3; tries++) {
        let [best, room] = [{ x: 0, y: 0 }, 0];
        for (let x = 30; x <= 1890; x += 28) for (let y = 130; y <= 1010; y += 28) {
            const found = Math.min(roomAt(x, y), reachOf(0) + 6);
            if (found > room) [best, room] = [{ x, y }, found];
        }
        const kind = [0, 3, 1, 2].find((kind) => reachOf(kind) <= room);
        if (kind === undefined) break;
        train.push({ ...best, kind, turn: tries, quick: tries % 2 ? -1 : 1 });
        for (let mesh = 0; mesh < 3; mesh++) {
            const last = train.at(-1)!;
            const next = [1, 2, 3].map((off) => (last.kind + off) % 4).flatMap((kind) => Array.from({ length: 16 }, (_, way) => ({ kind, turn: (way / 16) * whole + 0.2 }))).find(({ kind, turn }) => {
                const far = (wheels[last.kind].teeth + wheels[kind].teeth) * pitch;
                return roomAt(last.x + Math.cos(turn) * far, last.y + Math.sin(turn) * far, last) > reachOf(kind);
            });
            if (!next) break;
            const [one, other] = [wheels[last.kind].teeth, wheels[next.kind].teeth];
            const far = (one + other) * pitch;
            train.push({ x: last.x + Math.cos(next.turn) * far, y: last.y + Math.sin(next.turn) * far, kind: next.kind, turn: next.turn + Math.PI + Math.PI / other - ((last.turn - next.turn) * one) / other, quick: (-last.quick * one) / other });
        }
    }
    trains.set(course, train);
    return train;
};

const wheelToy = (kind: number): Wanted => {
    const { teeth, skin, spokes } = wheels[kind];
    const reach = teeth * pitch * 2 + 26;
    return { key: `clock gear ${kind}`, box: [reach, reach], build: ({ loose }) => gear(loose, teeth, skin, spokes), floats: true };
};
const balance: Build = ({ loose }) => {
    loose.lathe(brass, 0, 0, 0, eased([[82, 0], [97, 0], [97, 9], [82, 9]], 2.4), 90);
    for (let arm = 0; arm < 3; arm++) loose.within(spun((arm / 3) * whole), () => loose.box(brass, 43, 0, 1, 84, 9, 7, 2.4));
    for (let pin = 0; pin < 18; pin++) loose.within(moved(Math.cos((pin / 18) * whole) * 98, Math.sin((pin / 18) * whole) * 98, 4.5), () => loose.ball(pin % 3 ? brass : blued, 0, 0, 0, 4.6, 4.6, 4));
    loose.tube(blued, Array.from({ length: 150 }, (_, step): Vec => [Math.cos(step * 0.21) * (12 + step * 0.33), Math.sin(step * 0.21) * (12 + step * 0.33), 11]), 1.3, 6);
    loose.lathe(silver, 0, 0, 0, eased([[0, 0], [14, 0], [13, 14], [0, 14]], 1.4), 30);
};
const bridge: Build = ({ loose }) => {
    loose.slab(silver, [[[-13, -13], [0, -18], [13, -13], [20, 10], [34, 62], [30, 104], [0, 118], [-30, 104], [-34, 62], [-20, 10]]], 16, 9, 3.4);
    loose.lathe(brass, 0, 0, 24, eased([[0, 0], [12, 0], [11, 3], [0, 3]], 0.8), 30);
    loose.lathe(ruby, 0, 0, 26, eased([[0, 0], [7, 0], [6, 3], [0, 4.4]], [0, 0.6, 1.6, 0]), 24);
    for (const side of [-15, 15]) loose.within(moved(side, 92, 24), () => screw(loose, 8));
};
const pendulum: Build = (toys) =>
    toys.facing(0, 0, 0, () => {
        toys.loose.tube(brass, [[0, 0, 0], [0, 40, 0], [0, 78, 0]], 1.8, 10);
        toys.loose.lathe(brass, 0, 80, -4, eased([[0, 0], [16, 0], [17.4, 4], [15, 7], [0, 8.6]], [0, 2, 3, 4, 0]), 44);
        toys.loose.lathe(gloss("#28437e"), 0, 80, 3.8, eased([[0, 0], [9.6, 0], [9, 1.6], [0, 1.8]], 0.5), 32);
        toys.loose.within(moved(0, 80, 5), () => toys.loose.slab(gloss("#ffd76a", 0.1), [star(7)], 0, 1.4, 0.5));
    });
const caseFoot = 78;
export const clockLife = (context: Paint, course: Course, now: number): void => {
    const { mark } = course;
    const show = (wanted: Wanted, { x, y }: Point, turn: number, size = 1) => {
        context.save();
        context.translate(x, y);
        context.rotate(turn);
        drawToy(context, wanted.key, 0, 0, wanted.box, wanted.build, { floats: true, steady: true, size });
        context.restore();
    };
    for (const { x, y, kind, turn, quick } of trainOf(course)) {
        const down = y + drop * 0.75 - 6;
        disc(context, alpha("#070c1e", 0.42), x + 5, down + 8, wheels[kind].teeth * pitch + 3);
        show(wheelToy(kind), { x, y: down }, turn + (now / 9000) * quick);
    }
    const { lake } = sightsOf(course);
    if (lake) {
        const [size, at] = [(lake.high / 100) * 0.9, { x: lake.x, y: lake.y + drop * 0.75 + 6 }];
        disc(context, alpha("#070c1e", 0.45), at.x + 6, at.y + 10, 98 * size);
        show({ key: "clock balance", box: [216, 216], build: balance }, at, 2.1 * Math.sin(now / 420), size);
        show({ key: "clock bridge", box: [90, 160, 0, 0], build: (toys) => toys.loose.within(moved(0, -50), () => bridge(toys)) }, { x: at.x, y: at.y + 50 * size }, 0, size);
    }
    const { x, y } = markSpot(mark, caseFoot - 152, 1, [0, 0, 0]);
    show({ key: "clock pendulum", box: [60, 230], build: pendulum }, { x, y }, 0.17 * Math.sin(now / 640), mark.size);
};

const greatClock = (): Mould =>
    model("clock great", (mould) => {
        const face = (x: number, y: number, z: number, shape: () => void) => mould.within(placed(moved(x, y, z), spun(-Math.PI / 2, 0)), shape);
        const dark: Skin = { kind: "wood", colour: "#6b3520" };
        mould.box(dark, 0, 0, 0, 212, 112, 20, 5);
        mould.box(mahogany, 0, 0, 19, 190, 98, 38, 4);
        mould.box(brass, 0, 0, 55.5, 198, 104, 5, 2);
        mould.box({ kind: "painted", colour: "#1c1420" }, 0, -20, 58, 94, 44, 122, 2);
        mould.box(mahogany, 0, 0, 178, 152, 88, 14, 4);
        for (const side of [-1, 1]) {
            face(side * 47, 50, 38, () => mould.slab(dark, [[[-37, -11], [37, -11], [37, 11], [-37, 11]]], 0, 3, 1.4));
            mould.box(mahogany, side * 61, 0, 58, 30, 88, 122, 4);
            face(side * 61, 45, 119, () => mould.slab(brass, [[[-5, -50], [5, -50], [5, 50], [-5, 50]]], 0, 2.4, 1));
            mould.tube(brass, [[side * 31, 12, 178], [side * 31, 12, side > 0 ? 122 : 142]], 1.1, 6);
            mould.lathe(side > 0 ? brass : copper, side * 31, 12, side > 0 ? 92 : 112, eased([[0, 0], [7, 3], [9, 17], [8, 28], [0, 31]], [0, 3, 6, 3, 0]), 24);
            mould.lathe(brass, side * 80, 43, 197, eased([[0, 0], [8, 0], [8, 5], [5, 10], [6.4, 54], [5, 100], [8, 106], [8, 114], [0, 114]], [0, 1, 1, 2, 6, 2, 1, 1, 0]), 24);
        }
        mould.box(brass, 0, 0, 192, 180, 104, 5, 2);
        mould.box(mahogany, 0, 0, 196, 166, 92, 118, 4);
        face(0, 47, 254, () => {
            mould.lathe(brass, 0, 0, 0, eased([[0, 0], [57, 0], [57, 5], [52, 8], [49, 5], [0, 5]], [0, 1, 2, 3, 1, 0]), 84);
            mould.lathe(gloss("#f6ecd2", 0.16), 0, 0, 4, eased([[0, 0], [49, 0], [48, 2.4], [0, 2.4]], 0.6), 72);
            hoursOn(mould, 38, 6, 1.3, 6.8, () => ({ kind: "painted", colour: "#2a1d20" }));
            for (const [turn, long, wide] of [[-0.06, 25, 4], [-0.21, 39, 2.8]]) mould.within(placed(moved(0, 0, 8), spun(turn)), () => mould.slab(blued, [[[-wide * 0.5, 8], [-wide, -long * 0.62], [0, -long], [wide, -long * 0.62], [wide * 0.5, 8]]], 0, 2, 0.6));
            mould.lathe(brass, 0, 0, 8, eased([[0, 0], [5, 0], [4, 3.4], [0, 4.4]], 0.8), 24);
        });
        mould.box(brass, 0, 0, 313, 184, 106, 6, 2);
        const arch = Array.from({ length: 25 }, (_, step): Flat => [Math.cos(Math.PI + (step / 24) * Math.PI) * 66, Math.sin(Math.PI + (step / 24) * Math.PI) * 48]);
        face(0, 38, 318, () => {
            mould.slab(mahogany, [[...arch.map(([x, y]): Flat => [x * 1.16, y * 1.18]), [77, 0], [-77, 0]]], -66, 68, 4);
            mould.slab(gloss("#20386f"), [arch], 1, 3, 1);
            mould.tube(brass, arch.map(([x, y]): Vec => [x, y, 4]), 3, 10);
            mould.ball(gloss("#ffd56b", 0.32), -12, -21, 4, 17, 17, 7);
            for (const x of [-18, -7]) mould.ball({ kind: "painted", colour: "#7a4a1c" }, x, -25, 11, 1.9, 2.6, 1);
            mould.tube({ kind: "painted", colour: "#a6502c" }, [[-18, -15, 10.4], [-12, -12, 11.2], [-6, -15, 10.4]], 1.1, 6);
            for (const [x, y, reach] of [[26, -30, 5.4], [44, -14, 4.6], [18, -11, 3.6], [-44, -14, 4.4], [-34, -33, 3.6]]) mould.within(moved(x, y, 4), () => mould.slab(gloss("#ffe7a6", 0.3), [star(reach)], 0, 1.6, 0.5));
        });
        for (const [x, z, reach] of [[0, 374, 9], [-80, 320, 8], [80, 320, 8]]) {
            mould.lathe(brass, x, 0, z - 3, eased([[0, 0], [reach, 0], [reach * 0.5, 6], [0, 7]], 1), 24);
            mould.ball(brass, x, 0, z + 10, reach * 0.9);
            mould.lathe(brass, x, 0, z + 15, eased([[reach * 0.4, 0], [0.4, 14]], 0.4), 18);
        }
    });

const cogPile = (variant: number): Mould =>
    model(`clock pile ${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const lay = (x: number, y: number, z: number, teeth: number, skin: Skin, turn: number, tilt = 0) => mould.within(placed(moved(x, y, z), spun(turn), spun(tilt, 1), sized(1, 1, 1.3)), () => gear(mould, teeth, skin, 4, 7));
        if (kind === 0) { lay(0, 0, 0, 14, brass, 0.2); lay(3, -2, 11, 10, steel, 0.6); lay(-1, 1, 22, 7, copper, 0.1); }
        else if (kind === 1) { lay(-6, 0, 0, 12, copper, 0.3); lay(24, 8, 4, 10, brass, 0.4, 0.5); }
        else if (kind === 2) { lay(0, 0, 0, 13, steel, 0); lay(-10, -4, 12, 9, brass, 0.3, -0.24); lay(20, 14, 0, 7, copper, 0.5); }
        else { lay(0, 0, 0, 11, brass, 0.4); lay(2, 0, 11, 11, silver, 0.1); lay(-2, 1, 22, 9, brass, 0.7); lay(0, 0, 33, 6, copper, 0.2); }
    });
const windingKey = (): Mould =>
    model("clock key", (mould) => {
        mould.lathe(brass, 0, 0, 0, eased([[0, 0], [13, 0], [13, 5], [6, 8], [5.4, 40], [9, 43], [9, 48], [0, 50]], [0, 1, 2, 2, 2, 1, 2, 0]), 26);
        const bow = (side: number): Vec[] => Array.from({ length: 20 }, (_, step): Vec => [side * (12 + Math.sin((step / 19) * whole) * -4 + (1 - Math.cos((step / 19) * whole)) * 9), 0, 60 + Math.sin((step / 19) * whole) * 17]);
        for (const side of [-1, 1]) mould.tube(brass, bow(side), 4.6, 12);
        mould.ball(ruby, 0, 0, 58, 7, 6, 7);
    });
const hourglass = (): Mould =>
    model("clock sand", (mould) => {
        const [glass, sand]: Skin[] = [gloss("#a9cbe2"), { kind: "sand", colour: "#efc25f" }];
        mould.lathe(mahogany, 0, 0, 0, eased([[0, 0], [22, 0], [22, 6], [0, 7]], [0, 2, 2, 0]), 36);
        mould.lathe(mahogany, 0, 0, 82, eased([[0, 0], [15, 0], [15, 5], [0, 6]], [0, 2, 2, 0]), 32);
        for (const side of [-1, 1]) mould.tube(brass, [[side * 19, -2, 5], [side * 19, -2, 40], [side * 14, -2, 83]], 1.7, 8);
        mould.lathe(sand, 0, 0, 6, eased([[0, 0], [15, 0], [16.4, 9], [15, 17]], [0, 3, 6, 0]), 32);
        mould.lathe(glass, 0, 0, 23, eased([[15, 0], [11, 11], [3.4, 20]], [0, 5, 0]), 32);
        mould.lathe(sand, 0, 0, 43, eased([[3.4, 0], [9, 8], [15.4, 18]], [0, 5, 0]), 32);
        mould.lathe(glass, 0, 0, 61, eased([[15.4, 0], [16.4, 9], [13, 21]], [0, 6, 0]), 32);
    });
const coil = (variant: number): Mould =>
    model(`clock coil ${variant % 2}`, (mould) => {
        const [turns, high, reach] = variant % 2 ? [4, 34, 15] : [6, 62, 12];
        mould.tube(variant % 2 ? copper : blued, Array.from({ length: turns * 14 }, (_, step): Vec => [Math.cos((step / 14) * whole) * reach, Math.sin((step / 14) * whole) * reach, 2.4 + (step / (turns * 14)) * high]), 2.5, 8);
        mould.lathe(brass, 0, 0, 0, eased([[0, 0], [reach + 5, 0], [reach + 4, 3], [0, 3]], 0.8), 28);
    });
const oilCan = (): Mould =>
    model("clock oil", (mould) => {
        mould.lathe(gloss("#c8453a"), 0, 0, 0, eased([[0, 0], [19, 0], [20, 5], [17, 18], [7, 28], [5, 32], [0, 33]], [0, 2, 4, 8, 4, 1, 0]), 34);
        mould.lathe(brass, 0, 0, 2, eased([[19.4, 0], [21, 1.4], [19.6, 3]], 0.6), 34);
        mould.tube(brass, [[0, 0, 31], [8, 0, 40], [26, 0, 50], [40, 0, 56]], (share) => 3.4 - share * 2, 9);
        mould.tube(gloss("#c8453a"), [[-15, 0, 20], [-27, 0, 25], [-28, 0, 12], [-19, 0, 6]], 2.4, 8);
        mould.ball(gloss("#f0b23a", 0.1), 43, 0, 53, 2.6, 2.6, 3.6);
    });
const loosened = (variant: number): Mould =>
    model(`clock screw ${variant % 3}`, (mould) => {
        if (variant % 3 === 0) return screw(mould, 9);
        if (variant % 3 === 1) {
            mould.lathe(brass, 0, 0, 0, eased([[0, 0], [10, 0], [9, 4], [6, 4.4], [0, 3]], 0.8), 26);
            return mould.lathe(ruby, 0, 0, 2, eased([[0, 0], [6, 0], [5.4, 3], [0, 5]], [0, 0.6, 2, 0]), 22);
        }
        mould.within(placed(moved(0, 0, 5), spun(Math.PI / 2, 1)), () => {
            mould.lathe(blued, 0, 0, -12, eased([[0, 0], [3, 0], [3.4, 18], [0, 18]], 0.6), 14);
            screw(mould, 7);
        });
    });

const things: readonly Thing[] = [
    ["pile", (toys, x, y, z, random, place) => toys.put(cogPile(place), x, y, { z, size: between(random, 1.05, 1.35), turn: random() * 0.6 })],
    ["key", (toys, x, y, z, random, place) => {
        toys.put(windingKey(), x, y, { z, size: between(random, 1.05, 1.3), turn: between(random, -0.6, 0.6) });
        toys.put(loosened(place), x + (place % 2 ? 30 : -30), y + 10, { z, size: 1.2, turn: random() * 6 });
    }],
    ["alarm", (toys, x, y, z, random, place) => toys.put(clock(3, 713), x, y, { z, size: between(random, 1.9, 2.3), turn: between(random, -0.24, 0.24), tint: of(["#d9503f", "#3f9fae", "#e2a53a"], place), other: "#f4ead2" })],
    ["sand", (toys, x, y, z, random) => toys.put(hourglass(), x, y, { z, size: between(random, 1.1, 1.35), turn: random() })],
    ["coil", (toys, x, y, z, random, place) => {
        toys.put(coil(place), x, y, { z, size: between(random, 1.1, 1.4), turn: random() * 6 });
        toys.put(coil(place + 1), x + (place % 2 ? -34 : 32), y + 12, { z, size: 0.9, turn: random() * 6 });
    }],
    ["watch", (toys, x, y, z, random) => toys.put(clock(5, 658), x, y, { z, size: between(random, 2.2, 2.7), turn: between(random, -0.5, 0.5), tint: "#e0b456" })],
    ["oil", (toys, x, y, z, random, place) => toys.put(oilCan(), x, y, { z, size: between(random, 1.05, 1.3), turn: place % 2 ? Math.PI - 0.3 : 0.3 })],
    ["mantel", (toys, x, y, z, random, place) => toys.put(clock(4, 1003), x, y, { z, size: between(random, 1.9, 2.3), turn: between(random, -0.2, 0.2), tint: of(["#7f4a2c", "#3b5f55"], place) })],
    ["bell", (toys, x, y, z, random, place) => toys.put(bell(3 + (place % 2)), x, y, { z, size: between(random, 1.2, 1.5), turn: between(random, -0.4, 0.4), tint: "#8a4a2c" })],
    ["screws", (toys, x, y, z, random, place) => {
        for (let one = 0; one < 4; one++) toys.put(loosened(place + one), x + (one - 1.5) * 22 + between(random, -5, 5), y + (one % 2 ? 10 : -5), { z, size: between(random, 1.05, 1.6), turn: random() * 6 });
    }],
];

const clockCoat: Coat = {
    felt: ["#3f9f83", "#4aac8f"],
    curb: mahogany,
    deco: (toys, line, random) => along(line, () => between(random, 44, 52), (x, y) => toys.loose.ball(brass, x, y + curbDown, curbHigh + 0.2, 3.6, 3.6, 2.4)),
    pond: ["#f0cf74", "#dba23c", "#a9691f"],
    bank: brass,
    pebbles: (toys, x, y, random, place) => toys.put(loosened(place % 5 ? 0 : 1), x, y, { z: 0, size: between(random, 0.62, 0.9), turn: random() * 6 }),
    floats: (toys, one, other, place) => {
        toys.loose.within(placed(moved(one[0], one[1], -9), spun(0.3 + place), spun(0.12, 1), sized(0.62)), () => gear(toys.loose, 12, place % 2 ? copper : steel, 4, 7));
        toys.loose.within(placed(moved(other[0], other[1], -9), spun(place), sized(0.54)), () => gear(toys.loose, 8, silver, 4, 7));
    },
    sand: ["#c99d55", "#aa7f3f"],
    ice: ["#93bbdf", "#bfd9ee"],
    chevron: { kind: "felt", colour: "#d5efe0" },
    band: brass,
    tee: ({ loose }, x, y) => {
        loose.lathe(brass, x, y + 1, -0.5, eased([[0, 0], [37, 0], [37, 3], [33, 4], [32, 2.6], [0, 2.6]], [0, 1, 1, 1, 0.4, 0]), 52);
        loose.lathe(gloss("#f3e8cd"), x, y + 1, 2, eased([[0, 0], [31, 0], [31, 0.8], [0, 0.8]], 0.2), 48);
        loose.within(moved(x, y + 1), () => hoursOn(loose, 25, 3.6, 0.8, 3, () => ({ kind: "painted", colour: "#2a1d20" })));
    },
    bumper: (mould, radius) => {
        mould.lathe(brass, 0, 0, -1, eased([[0, 0], [radius, 0], [radius, 13], [radius * 0.84, 16], [0, 16]], [0, 3, 4, 2, 0], 4), 52);
        mould.lathe(ruby, 0, 0, 14, eased([[0, 0], [radius * 0.78, 0], [radius * 0.72, 5], [radius * 0.4, 9], [0, 10]], [0, 1, 4, 6, 0], 5), 44);
        for (let claw = 0; claw < 6; claw++) mould.ball(brass, Math.cos((claw / 6) * whole) * radius * 0.82, Math.sin((claw / 6) * whole) * radius * 0.82, 17, 3.6, 3.6, 3);
    },
};

const moonDisc = (toys: Diorama, { x, y }: Point): void => {
    const { loose } = toys;
    loose.within(moved(x, y, -drop), () => {
        loose.lathe(brass, 0, 0, 0, eased([[0, 0], [136, 0], [136, 9], [124, 13], [120, 8], [0, 8]], [0, 2, 3, 3, 1, 0], 4), 110);
        loose.lathe(gloss("#1d3368"), 0, 0, 7, eased([[0, 0], [120, 0], [120, 2], [0, 2]], 0.4), 96);
        for (let tick = 0; tick < 30; tick++) loose.within(spun((tick / 30) * whole), () => loose.box(tick % 5 ? steel : ruby, 129, 0, 11, 8, 3, 2.4, 0.8));
        for (const [turn, far] of [[2.4, 62], [5.5, 62]]) loose.within(moved(Math.cos(turn) * far, Math.sin(turn) * far, 8), () => {
            loose.ball(gloss("#ffd263", 0.3), 0, 0, 0, 38, 38, 13);
            for (const [aside, down] of [[-12, -8], [12, -8]]) loose.ball({ kind: "painted", colour: "#7a4a1c" }, aside, down, 11.4, 3.6, 5, 1.6);
            loose.tube({ kind: "painted", colour: "#a6502c" }, [[-13, 9, 11], [0, 16, 11.4], [13, 9, 11]], 2, 8);
        });
        for (let light = 0; light < 16; light++) {
            const [turn, far] = [light * 2.4, 30 + ((light * 37) % 80)];
            if ([2.4, 5.5].some((moon) => apart({ x: Math.cos(moon) * 62, y: Math.sin(moon) * 62 }, { x: Math.cos(turn) * far, y: Math.sin(turn) * far }) < 48)) continue;
            loose.within(placed(moved(Math.cos(turn) * far, Math.sin(turn) * far, 9), spun(light)), () => loose.slab(gloss("#ffe7a6", 0.35), [star(5 + (light % 3) * 2)], 0, 1.6, 0.5));
        }
    });
    toys.light([x, y, 30], 170, "#ffd98a", 0.3);
};

const plate = graded(["#1f2f5c", "#2c4279", "#3a5594"], 12);
const nightPlate = (toys: Diorama, { farAt, heightAt, lake }: Ground, random: Random): void => {
    layGround(toys, (x, y) => {
        const wave = 0.5 + 0.5 * Math.sin((x * 0.82 + y * 0.57) / 17);
        const deep = lake ? clamp(1.25 - Math.hypot((x - lake.x) / lake.wide, (y - lake.y) / lake.high), 0, 1) : 0;
        return { kind: "enamel", colour: plate[Math.round(clamp(wave * 0.6 + lumps(x / 300, y / 240, 6) * 0.4 + 0.2 - deep * 0.9, 0, 1) * 11)] };
    }, heightAt);
    for (let light = 0; light < 190; light++) {
        const [x, y, reach] = [between(random, -10, 1930), between(random, 80, 1080), between(random, 3, 9)];
        if (farAt(x, y) < 66) continue;
        toys.loose.within(placed(moved(x, y, heightAt(x, y) + 0.2), spun(random() * 6)), () => (light % 3 ? toys.loose.ball(brass, 0, 0, 0, reach * 0.3, reach * 0.3, 0.9) : toys.loose.slab(brass, [star(reach + 3, 0.36, light % 2 ? 4 : 5)], 0, 1.2, 0.4)));
    }
};
const frameWork = (toys: Diorama, ground: Ground, { course, random }: Laid): void => {
    layRing(toys, ground, course, [49, 0, 3], { kind: "wood", colour: "#6b3520" }, -drop - 8, 26, 2.4);
    layRing(toys, ground, course, [51, 0, 3], brass, -20, 5, 2);
    layRing(toys, ground, course, [47, 0, 3], { kind: "wood", colour: "#7d432a" }, -16, 14.6, 3);
    layBorder(course, ground, random, [2, 27, 42, 84], (x, y, turn, place) => {
        const kind = Math.floor(random() * 6);
        if (kind === 0) return toys.loose.within(placed(moved(x, y, -1.6), spun(random() * 6), sized(0.5)), () => gear(toys.loose, 12, of([steel, copper, silver], place), 4, 8));
        toys.put(loosened(kind < 4 ? 0 : 1), x, y, { z: -1.6, size: between(random, 0.8, 1.15), turn });
    });
};

export const clockLand: Land = {
    coat: clockCoat,
    sign: [mahogany, "#1b1a2a"],
    basin: 22,
    relief: () => 0,
    berth: 90,
    lay: (toys, laid, ground) => {
        nightPlate(toys, ground, laid.random);
        frameWork(toys, ground, laid);
        if (ground.lake) {
            const { x, y, wide, high } = ground.lake;
            toys.loose.tube(brass, [...oval(x, y, wide * 1.2, high * 1.2, 80), [x + wide * 1.2, y] as Flat].map(([atX, atY]): Vec => [atX, atY, 1 - drop]), 5, 10);
        }
        const train = trainOf(laid.course);
        return (x, y) => train.some((wheel) => apart(wheel, { x, y: y - 8 }) < wheels[wheel.kind].teeth * pitch + 54);
    },
    landmark: (toys, mark) => {
        const { x, y, size } = mark;
        toys.copy(greatClock(), placed(moved(x, y + caseFoot * size, -drop), sized(size, size * 0.62, size * 1.2)));
        toys.top = Math.max(toys.top, 460 * size);
        toys.light([x, y + caseFoot * size + 40, 200 * size], 260 * size, "#ffcf8a", 0.5);
    },
    corner: moonDisc,
    singles: [
        (toys, x, y, z) => {
            toys.put(cogPile(3), x, y, { z, size: 1.35 });
            toys.put(owl(0), x, y + 2, { z: z + 46, size: 1.75, turn: 0.1 });
        },
        (toys, x, y, z) => {
            toys.put(clock(5, 700), x, y, { z, size: 3, turn: 0.2, tint: "#e0b456" });
            toys.put(mouse(0, true), x + 34, y + 14, { z, size: 1.5, turn: 0.4 });
        },
        (toys, x, y, z) => toys.put(cat(1, "sleep"), x, y, { z, size: 1.7, turn: 0.2 }),
    ],
    things,
};

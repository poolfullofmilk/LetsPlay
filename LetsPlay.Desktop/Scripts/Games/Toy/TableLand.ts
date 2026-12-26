import type { Point, Random } from "../Contract.ts";
import { apart, clamp, mix, nearestOn } from "../Geometry.ts";
import type { Course } from "../MiniGames/MiniGolf.ts";
import { between, pick } from "../Random.ts";
import { type Paint, block, disc, shade } from "../Scenery.ts";
import { mouse } from "./Beasts.ts";
import { clay, gloss } from "./Clay.ts";
import type { Diorama, Stand } from "./Diorama.ts";
import type { Coat, Ground, Laid, Lake, Land, Thing } from "./GolfCourse.ts";
import { along, boxed, closed, curbDown, curbShape, drop, fanHigh, hoop, layBorder, of, oval, soft, whole } from "./GolfCourse.ts";
import { china } from "./Indoors.ts";
import { blend, colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { areaOf, eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { ringOf, softly, steel } from "./Outdoors.ts";
import { isInside } from "./Outlines.ts";
import { brass, facade, formed, ink, luck, petalled } from "./Props.ts";
import { drawPuff } from "./Smoke.ts";
import { berry, rosette } from "./Sweets.ts";
import type { Build } from "./Toys.ts";
import { drawToy, hasToys } from "./Toys.ts";

const paper = (colour: string): Skin => ({ kind: "paper", colour });
const dyed: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
const trimmed: Skin = { kind: "enamel", colour: "#ffffff", tint: 2 };
const sugar: Skin = { kind: "sand", colour: "#e2d8ca" };
const crumb: Skin = { kind: "sand", colour: "#dfb677" };
const [golden, crust, butter, syrup, jam, milk, cream] = ["#cc8a3d", "#a5622b", "#eac556", "#a24c12", "#96182f", "#d9d3c8", "#ece3d3"];
const blues = ["#c9c2b2", "#a8b6bc", "#88a2b4"].map(colourOf);

const moulded = (mould: Mould, skin: Skin, [wide, deep, round]: Vec, points: readonly Flat[], softness: number | readonly number[], fine = 7): void => {
    const [ridges, first] = [eased(points, softness, 5), mould.corners];
    mould.wear(skin);
    mould.weave(
        fine * 4,
        ridges.length,
        (side, ring) => {
            const quarter = Math.floor(side / fine);
            const turn = (quarter + (side % fine) / (fine - 1)) * (Math.PI / 2);
            const [grown, up, outward, upward] = ridges[ring];
            mould.corner((quarter % 3 ? -1 : 1) * (wide - round) + Math.cos(turn) * (round + grown), (quarter < 2 ? 1 : -1) * (deep - round) + Math.sin(turn) * (round + grown), up, Math.cos(turn) * outward, Math.sin(turn) * outward, upward);
        },
        true,
    );
    if (points.at(-1)![0] > -round) return;
    const at = (quarter: number) => first + ((ridges.length - 1) * 4 + quarter) * fine;
    mould.face(at(0), at(1), at(2));
    mould.face(at(0), at(2), at(3));
};
const turned = (mould: Mould, points: readonly Flat[], round: number | readonly number[], columns: number, grown: (turn: number, up: number, reach: number) => number, toneOf: (turn: number, up: number, reach: number) => Vec): void => {
    const ridges = eased(points, round, 5);
    const at = (down: number): Flat => {
        const place = Math.min(ridges.length - 1.001, down * (ridges.length - 1));
        const [one, other] = [ridges[Math.floor(place)], ridges[Math.floor(place) + 1]];
        return [mix(one[0], other[0], place % 1), mix(one[1], other[1], place % 1)];
    };
    formed(mould, "enamel", columns, ridges.length, (across, down) => {
        const [[reach, up], turn] = [at(down), across * whole];
        const out = reach * grown(turn, up, reach);
        return [Math.cos(turn) * out, Math.sin(turn) * out, up];
    }, (across, down) => toneOf(across * whole, at(down)[1], at(down)[0]));
};
const spooned = (mould: Mould, skin: Skin, long: number): void => {
    mould.within(sized(1.4, 1, 1), () => mould.lathe(skin, 0, 0, 0, eased([[0, 0], [5, 0.4], [9.6, 4.4], [10, 5.4], [9, 5], [5, 1.8], [0, 1.4]], [0, 3, 1, 0.4, 0.8, 3, 0], 3), 30));
    mould.tube(skin, curve([12.6, 0, 4.4], [long * 0.4, 0, 5], [long, 0, 2.6], 9), (share) => 1.7 + 1.7 * share ** 2, 8);
};

const slotsAt = [-14, 14] as const;
const toaster = (): Mould =>
    model("table toaster", (mould) => {
        const red = gloss("#bb3329");
        for (const across of [-1, 1]) for (const down of [-1, 1]) mould.post(ink, across * 72, down * 40, 0, 10, 10, 3);
        moulded(mould, steel, [101, 59, 44], [[-10, 6], [0, 6], [2, 9], [2, 17], [-5, 19]], [0, 2, 2, 2, 0], 12);
        moulded(mould, red, [100, 58, 43], [[-5, 17], [1, 20], [3, 54], [0, 86], [-15, 107], [-31, 109]], [0, 3, 24, 16, 10, 0], 12);
        mould.slab(steel, [boxed(0, 0, 74, 32, 15), ...slotsAt.map((y) => boxed(0, y, 59, 8.6, 4))], 105, 7, 3);
        for (const y of slotsAt) {
            mould.box(ink, 0, y, 72, 124, 19, 3);
            mould.box(clay("#55291c"), 0, y - 10.4, 72, 124, 2, 34);
            for (const side of [-1, 1]) mould.box(clay("#3a2622"), side * 60.4, y, 72, 2, 20, 34);
            for (let wire = 0; wire < 4; wire++) mould.tube({ kind: "glow", colour: "#ff9440", glow: 0.7 }, [[-57, y - 8, 84 + wire * 6.4], [57, y - 8, 84 + wire * 6.4]], 1.3, 6);
        }
        for (const [row, long] of [58, 44, 30].entries()) mould.tube(steel, [[-68, 61.6 - row * 0.2, 40 + row * 10], [-68 + long, 61.6 - row * 0.2, 40 + row * 10]], 2, 8);
        facade(mould, 38, 60, 52, () => {
            mould.lathe(steel, 0, 0, 0, eased([[0, 0], [19, 0], [19, 3], [15.6, 5], [0, 5]], [0, 1, 2, 1, 0]), 40);
            for (let mark = 0; mark < 9; mark++) mould.ball(mark < 7 ? clay(cream) : gloss("#f0b53f"), Math.cos(2.5 + mark * 0.53) * 24.4, Math.sin(2.5 + mark * 0.53) * 24.4, 1, 1.7, 1.7, 1.4);
            mould.lathe(ink, 0, 0, 4, eased([[0, 0], [12, 0], [10.6, 9], [0, 9]], [0, 2, 2, 0]), 30);
            mould.within(spun(0.7), () => mould.box(clay(cream), 0, -6.4, 12.4, 2.6, 8, 1.4, 0.6));
        });
        mould.box(ink, 102, 2, 30, 4, 10, 56, 1.6);
        moulded(mould, ink, [13, 11, 6], [[-6, 0], [0, 0], [0, 8], [-6, 9]], [0, 3, 3, 0]);
        mould.within(moved(112, 2, 64), () => moulded(mould, gloss("#efe4d0"), [12, 11, 6], [[-6, 0], [0, 0], [0, 9], [-6, 9]], [0, 3, 3, 0]));
        for (let bit = 0; bit < 22; bit++) mould.blob(bit % 3 ? crumb : clay(crust), (luck(3, bit) - 0.5) * 134, (luck(4, bit) - 0.5) * 6 + (bit % 3 ? 0 : 27 * (bit % 2 ? 1 : -1)), 112.4, 1.6 + luck(5, bit) * 1.8, 1.5, 1.2, 0.4, bit, 1.4, 7);
    });
const sliced = (reach: number, high: number): Flat[] => softly([[-reach * 0.88, 0], [reach * 0.88, 0], [reach * 0.88, -high * 0.66], [reach, -high * 0.76], [reach * 0.96, -high * 0.96], [reach * 0.4, -high], [-reach * 0.4, -high], [-reach * 0.96, -high * 0.96], [-reach, -high * 0.76], [-reach * 0.88, -high * 0.66]], [7, 7, 6, 14, 16, 20, 20, 16, 14, 6]);
const toastHigh = 138;
const toastSlice: Build = (toys) =>
    toys.upright(0, 0, 0, () =>
        facade(toys.loose, 0, 6, 0, () => {
            toys.loose.slab(clay("#9a5a28"), [sliced(51, toastHigh)], -12, 12, 4, 5);
            toys.loose.slab(crumb, [sliced(45.6, toastHigh - 6).map(([x, y]): Flat => [x, y - 3])], -1.4, 2.2, 1.2);
            for (let bar = 0; bar < 5; bar++) toys.loose.slab(clay("#c58743"), [boxed(0, -24 - bar * 22, 38 - (bar % 2) * 3, 3.2, 3)], 0.5, 0.7, 0.4);
        }),
    );

const antPhases = 4;
const ant = (phase: number, load: number): Build => (toys) =>
    toys.facing(0, 0, 0, () => {
        const { loose } = toys;
        const coat = gloss("#4b2a20");
        loose.ball(coat, -7.4, 0, 3.4, 5.4, 4.1, 3.6);
        loose.ball(coat, -0.4, 0, 3.2, 3.2, 2.3, 2.4);
        loose.ball(coat, 5, 0, 3.6, 3.4, 3.1, 2.8);
        for (const side of [-1, 1]) {
            loose.tube(coat, [[7, side * 1.2, 4.6], [10.4, side * 3, 5.4], [12.6, side * 5.2, 5]], 0.65, 5);
            for (let leg = 0; leg < 3; leg++) {
                const swing = 2.2 * Math.sin((phase / antPhases + (leg + (side > 0 ? 1 : 0)) / 2) * whole);
                loose.tube(coat, [[1.4 - leg * 2, side * 1.6, 3], [2.6 - leg * 3 + swing * 0.5, side * 5.4, 4], [4.6 - leg * 4.8 + swing, side * 8.4, 0.6]], 0.85, 5);
            }
        }
        if (load === 1) loose.blob(crumb, 6, 0, 11, 12, 9.4, 6.4, 0.5, 4, 1.7, 22);
        if (load === 1) loose.blob(clay(crust), 2, -5.6, 12, 8.4, 3.6, 4.6, 0.4, 9, 1.7, 14);
        if (load === 2) loose.blob(crumb, 7, 0, 8.4, 4.6, 4, 3.4, 0.5, 7, 1.7, 12);
        if (load === 3) loose.ball(gloss("#46589f"), 7, 0, 8.6, 4.4);
    });

const poured = (toys: Diorama, skin: Skin, [x, y]: Flat, [wide, high]: Flat, z: number, thick: number, reachAt: (turn: number) => number, sides = 120): void => {
    toys.loose.wear(skin);
    toys.loose.weave(
        sides,
        9,
        (side, ring) => {
            const [turn, bend] = [(side / sides) * whole, (Math.max(0, ring - 2) / 6) * (Math.PI / 2)];
            const share = (ring < 2 ? ring * 0.47 : 0.94 + 0.06 * Math.sin(bend)) * reachAt(turn);
            toys.loose.corner(x + Math.cos(turn) * share * wide, y + Math.sin(turn) * share * high, z + Math.cos(bend) * thick, Math.cos(turn) * Math.sin(bend), Math.sin(turn) * Math.sin(bend), Math.cos(bend) + 0.04);
        },
        true,
    );
};
const cereal = (): Mould => model("table cereal", (mould) => mould.lathe({ kind: "sand", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[4, 4], [4.6, 0.6], [9, 0], [12, 2.6], [11.4, 6.4], [7.4, 7.6], [4, 4.4]], [0, 1.6, 2.4, 2.6, 2.4, 1.8, 0], 3), 22));
const hoops = ["#d98a35", "#c9513f", "#7f9a4a", "#d9b04a", "#a86a9a"];
const jug = (): Mould =>
    model("table jug", (mould) => {
        const [coat, inside] = ["#d9a02f", milk].map(colourOf);
        const lip = (turn: number, up: number) => 1 + 0.36 * clamp((up - 70) / 34, 0, 1) ** 2 * Math.max(0, Math.cos(turn)) ** 7;
        turned(mould, [[0, 0], [30, 0], [41, 16], [42, 40], [30, 72], [26, 84], [32, 104], [29.4, 104], [23.4, 84], [26, 70], [30, 50], [0, 44]], [0, 6, 16, 18, 12, 10, 1.4, 1.4, 8, 6, 6, 0], 72, lip, (_turn, up, reach) => (up > 42 && reach < (up > 84 ? 30.6 : up > 71 ? 25.6 : 30.4) - (up > 84 ? 0 : 0.4) && up < 103 && reach < 27 + (up - 84) * 0.2 ? inside : coat));
        for (let dot = 0; dot < 18; dot++) mould.ball(clay(cream), Math.cos(dot * 0.7 + (dot % 2) * 0.35) * 41.4, Math.sin(dot * 0.7 + (dot % 2) * 0.35) * 41.4, 20 + (dot % 2) * 19, 3.6, 3.6, 3.8);
        facade(mould, 0, 0, 0, () => mould.tube(gloss("#d9a02f"), curve([-27, -86, 0], [-76, -84, 0], [-41, -26, 0], 18), (share) => 5.4 + 1.6 * Math.cos(share * whole), 12));
    });
const spill = (toys: Diorama, { farAt, reachAt }: Ground, { x, y, wide, high }: Lake, random: Random): void => {
    const side = x < 960 ? 1 : -1;
    const seed = random() * 9;
    const edge = (turn: number) => reachAt(turn) * (1.02 + 0.13 * Math.sin(turn * 5 + seed) ** 3 + 0.05 * Math.sin(turn * 9 + seed * 2));
    poured(toys, { kind: "water", colour: milk }, [x, y], [wide, high], -drop - 0.6, 6.4, edge);
    for (let splash = 0; splash < 12; splash++) {
        const [turn, out, reach] = [splash * 0.52 + random() * 0.4, between(random, 1.24, 1.5), between(random, 4, 13)];
        const [atX, atY] = [x + Math.cos(turn) * wide * out * reachAt(turn), y + Math.sin(turn) * high * out * reachAt(turn)];
        if (farAt(atX, atY) > 62) poured(toys, gloss(milk), [atX, atY], [reach, reach * 0.8], -drop - 0.4, 3.2, () => 1, 20);
    }
    for (let ring = 0; ring < 15; ring++) {
        const [turn, out] = [ring * 2.4 + seed, ring < 11 ? 0.24 + 0.6 * luck(7, ring) : between(random, 1.2, 1.4)];
        const [atX, atY] = [x + Math.cos(turn) * wide * out, y + Math.sin(turn) * high * out];
        if (farAt(atX, atY) > 62) toys.put(cereal(), atX, atY, { z: ring < 11 ? -drop + 1.6 : -drop, size: between(random, 0.94, 1.14), turn, tint: of(hoops, ring), leaning: ring % 4 ? 0 : 0.2 });
    }
    toys.loose.within(placed(moved(x + side * (wide * 0.48 - 62), y - high * 0.34 + 34, -drop + 3), spun(side * -0.5)), () => toys.loose.ball({ kind: "water", colour: milk }, 0, 0, 0, 40, 17, 4.4));
    toys.upright(x + side * wide * 0.48, y - high * 0.34, -drop + 2, () => toys.loose.within(placed(spun(side > 0 ? 2.62 : 0.52), moved(-44, 0, 34), spun(Math.PI / 2 + 0.06, 1), spun(side * -0.9)), () => toys.copy(jug(), moved(0, 0))));
};

const panned = (toys: Diorama, { x, y }: Point): void => {
    const { loose } = toys;
    const [iron, inside, rim] = [clay("#33343a"), gloss("#3d3e45"), clay("#4b4c54")];
    toys.upright(x, y, -drop, () => {
        loose.lathe({ kind: "wood", colour: "#a8743f" }, 0, 0, 0, eased([[0, 0], [120, 0], [122, 3], [120, 9], [0, 9]], [0, 2, 3, 3, 0]), 90);
        loose.lathe(clay("#8a5a30"), 0, 0, 0.3, eased([[111, 9], [113, 9.3], [115, 9]], 0.3), 90);
        loose.lathe(iron, 0, 0, 9, eased([[0, 0], [84, 0], [96, 8], [106, 25], [102, 26], [92, 10], [82, 5]], [0, 4, 8, 1.6, 1.6, 7, 0], 5), 96);
        loose.lathe(rim, 0, 0, 9, eased([[102.4, 25.4], [104.4, 27], [106.6, 25]], 1), 96);
        loose.lathe(inside, 0, 0, 9, eased([[0, 4.6], [84, 4.6], [90, 8]], [0, 3, 0]), 90);
        for (const [atX, atY, reach, seed] of [[-30, 26, 43, 2], [32, -20, 46, 5]]) {
            const loop = Array.from({ length: 64 }, (_, step): Flat => {
                const turn = (step / 64) * whole;
                const far = reach * (1 + 0.1 * Math.sin(turn * 3 + seed) + 0.07 * Math.sin(turn * 5 + seed * 2) + 0.03 * Math.sin(turn * 11));
                return [atX + Math.cos(turn) * far, atY + Math.sin(turn) * far * 0.96];
            });
            loose.slab(clay("#b9823e"), [loop], 13, 2.6, 1.4);
            loose.slab(gloss("#e6dfd2"), [loop.map(([spotX, spotY], step): Flat => [mix(atX, spotX, 0.955 - 0.02 * Math.sin(step)), mix(atY, spotY, 0.955 - 0.02 * Math.sin(step))])], 13, 6, 5, 6);
            loose.ball(gloss("#ee9c22"), atX + 3, atY - 2, 18.4, 16.4, 16.4, 10.4);
            for (let speck = 0; speck < 16; speck++) loose.ball(ink, atX + (luck(seed, speck) - 0.5) * 56, atY + (luck(seed + 1, speck) - 0.5) * 50, 18.7, 0.9, 0.9, 0.6);
        }
        for (const [strip, [atX, atY, turn]] of [[-38, -44, 0.5], [44, 42, -0.52]].entries())
            loose.within(placed(moved(atX, atY, 15), spun(turn)), () => {
                for (const [skin, from, to, up] of [["#9c2f28", -10, 10, 0], ["#e3b59c", -4.6, -0.6, 0.9], ["#e3b59c", 4, 7, 0.9]] as const) loose.sheet(clay(skin), 26, 4, (across, down) => [(across - 0.5) * 70, mix(from, to, down) + 2.4 * Math.sin(across * 9 + strip), 5 + 4 * Math.sin(across * 17 + strip) + up]);
            });
        for (let leaf = 0; leaf < 7; leaf++) loose.within(placed(moved(-4 + (leaf % 3) * 5, 62 - leaf * 2.4, 17), spun(leaf * 1.3), spun(-0.4, 1)), () => loose.ball({ kind: "foliage", colour: leaf % 2 ? "#5f9a4a" : "#78b052" }, 6, 0, 0, 6.6, 4, 1.4));
        const away = x < 960 ? Math.PI - 0.62 : 0.62;
        loose.within(spun(away), () => {
            loose.box(steel, 112, 0, 26, 24, 22, 7, 3);
            loose.tube({ kind: "wood", colour: "#8a5a30" }, [[122, 0, 31], [160, 0, 36], [230, 0, 40]], (share) => 9 + 3 * Math.sin(share * 3), 16);
        });
    }, 0);
};

const pancakes = (): Mould =>
    model("table pancakes", (mould) => {
        mould.lathe(china, 0, 0, 0, eased([[0, 0], [44, 0], [70, 7], [77, 9], [75, 11.6], [66, 8], [46, 4], [0, 4]], [0, 4, 6, 1.4, 1.4, 6, 6, 0], 4), 72);
        mould.lathe(gloss("#4f86ad"), 0, 0, 0.5, eased([[67.6, 8.4], [70.6, 9.8], [73, 10.8]], 0.4), 72);
        for (let cake = 0; cake < 5; cake++) {
            const [reach, atX, atY, up] = [50 - cake * 0.9 + luck(2, cake) * 3, (luck(3, cake) - 0.5) * 7, (luck(4, cake) - 0.5) * 6, 5 + cake * 9.4];
            mould.lathe(crumb, atX, atY, up, eased([[0, 0], [reach - 3, 0], [reach, 4.8], [reach - 3, 9.4]], [0, 4, 4, 0], 5), 56);
            mould.lathe(clay("#b5712f"), atX, atY, up, eased([[reach - 1.7, 7.4], [reach - 3.4, 9.5], [reach - 9, 9.9], [0, 9.7]], [0, 1.4, 3, 0], 4), 56);
        }
        const flow = (turn: number) => 0.86 + 0.1 * Math.sin(turn * 3 + 1) + 0.07 * Math.sin(turn * 5);
        const top = Array.from({ length: 48 }, (_, step): Flat => [Math.cos((step / 48) * whole) * 44 * flow((step / 48) * whole), Math.sin((step / 48) * whole) * 44 * flow((step / 48) * whole)]);
        mould.slab(gloss(syrup), [top], 50.6, 3.6, 3, 5);
        for (const [turn, long] of [[0.62, 26], [1.24, 42], [1.42, 30], [2.36, 36]]) {
            const [outX, outY] = [Math.cos(turn), Math.sin(turn)];
            mould.tube(gloss(syrup), [[outX * 30, outY * 30, 52.4], [outX * 46, outY * 46, 52], [outX * 51.6, outY * 51.6, 47], [outX * 52.4, outY * 52.4, 52 - long]], (share) => 4.6 + 1.6 * share, 10);
        }
        mould.within(moved(50, 24, 7.6), () => mould.slab(gloss(syrup), [oval(0, 0, 13, 9, 26)], -1, 2.4, 1.6));
        mould.within(placed(moved(3, 1, 53.4), spun(0.5)), () => {
            mould.slab(gloss("#e3b63f"), [oval(2, 2, 21, 17, 30)], 0, 1.6, 1.2);
            moulded(mould, gloss(butter), [14, 12.6, 3], [[-3, 0], [0, 0.6], [0, 9.6], [-3, 11]], [0, 1.6, 2.6, 0]);
        });
        for (const [atX, atY] of [[-60, 28], [-50, 41], [-64, 14]]) mould.ball(clay("#4a5a9e"), atX, atY, 14, 6.4);
        for (const [atX, atY, turn] of [[-46, 50, 0.6], [57, -26, 4]]) mould.within(placed(moved(atX, atY, 9), spun(turn)), () => mould.ball({ kind: "foliage", colour: "#6aa84f" }, 0, 0, 0, 9, 5, 1.5));
    });

const jamJar = (): Mould =>
    model("table jam", (mould) => {
        const [glass, skin]: Skin[] = [{ kind: "glass", colour: "#c3d2cf" }, { kind: "glass", colour: jam }];
        mould.lathe(skin, 0, 0, 0, eased([[0, 0], [33, 0], [36, 5], [36, 58], [30, 68]], [0, 4, 3, 9, 0], 5), 60);
        mould.lathe(glass, 0, 0, 66, eased([[29.6, 0], [30, 4], [32, 6], [32, 10], [30, 13], [30, 18], [27.6, 18], [27.4, 2]], [0, 1, 1, 1, 1, 1, 1, 0], 3), 56);
        mould.lathe(gloss(jam), 0, 0, 74, eased([[0, 1.6], [14, 2], [27.6, 0]], 4), 40);
        for (const [atX, atY, reach] of [[-10, 8, 7], [6, 13, 6], [-4, -10, 6], [14, -4, 5]]) mould.blob(gloss("#7f1428"), atX, atY, 75.4, reach, reach * 0.9, 3.4, 0.4, atX, 1.6, 16);
        const label = (reach: number, half: number, low: number, high: number, skin: Skin) => mould.sheet(skin, 20, 2, (across, down) => [Math.cos(Math.PI / 2 + (across - 0.5) * half) * reach, Math.sin(Math.PI / 2 + (across - 0.5) * half) * reach, mix(high, low, down)]);
        label(36.8, 1.94, 11, 53, paper("#c9474a"));
        label(37.2, 1.8, 14, 50, paper("#e7dcc6"));
        facade(mould, 0, 37.6, 31, () => {
            mould.ball(gloss("#cb2f3c"), 0, 2.4, 0, 9.6, 10.6, 3);
            petalled(mould, { kind: "foliage", colour: "#5f9a4a" }, 5, 5, 3, 5.6, 2.4, 1, 0, 0.3);
            for (let seed = 0; seed < 7; seed++) mould.ball(gloss("#f0cf74"), ((seed * 5) % 13) - 6, 3 + ((seed * 3) % 8), 2.4, 0.8);
        });
        mould.tube(gloss(jam), [[20, 24, 84], [24, 28.6, 80], [25.4, 30.4, 68], [27.4, 31.4, 56]], (share) => 3.4 + 1.6 * share, 9);
        mould.within(placed(moved(2, -2, 72), spun(-0.42), spun(-1.06, 1)), () => mould.tube(steel, [[0, 0, 0], [30, 0, 0], [72, 0, 0]], (share) => 2.2 + 2.4 * share ** 2, 10));
        mould.within(placed(moved(-44, 26, 12), spun(2.6), spun(0.86, 1)), () => {
            mould.lathe(gloss("#cc4a42"), 0, 0, 0, eased([[0, 0], [31, 0], [33, 3], [33, 10], [29, 12], [0, 12]], [0, 2, 2, 3, 2, 0]), 48);
            for (let row = -2; row <= 2; row++) for (let column = -2; column <= 2; column++) if (Math.hypot(row, column) < 2.7 && (row + column) % 2) mould.box(clay(cream), row * 9.6, column * 9.6, 11.6, 9, 9, 1, 0.4);
        });
    });

const newspaper = (): Mould =>
    model("table newspaper", (mould) => {
        const [page, print, grey] = [paper("#d9d0bf"), clay("#57534f"), paper("#9d968a")];
        for (const [layer, turn] of [0.03, -0.02, 0].entries()) mould.within(placed(moved(layer - 1, 1 - layer, layer * 2.6), spun(turn)), () => mould.slab(page, [boxed(0, 0, 80, 60, 2.4)], 0, 2.4, 0.9));
        mould.tube(page, [[-80, -59, 4], [-80, 0, 4], [-80, 59, 4]], 4, 12);
        const z = 7.4;
        mould.box(print, 0, -49, z, 112, 9, 0.9, 0.4);
        for (const side of [-1, 1]) mould.lathe(print, side * 66, -49, z, eased([[0, 0], [5.4, 0], [5.4, 0.9], [0, 0.9]], 0.2), 20);
        for (const up of [-41, -38.6]) mould.box(grey, 0, up, z, 146, 1, 0.7, 0.2);
        const [left, top, wide, high] = [-72, -32, 80, 56];
        mould.box(print, left + wide / 2, top + high / 2, z, wide + 3, high + 3, 0.6, 0.2);
        mould.box(paper("#b4c9cd"), left + wide / 2, top + high / 2, z + 0.4, wide, high, 0.6, 0.2);
        mould.slab(paper("#8fae78"), [[[left + 1, top + high - 1], [left + 1, top + 34], ...Array.from({ length: 13 }, (_, step): Flat => [left + 1 + step * 6.5, top + 34 - Math.sin((step / 12) * Math.PI) * 11]), [left + wide - 1, top + high - 1]]], z + 0.8, 0.7, 0.2);
        mould.lathe(paper("#e6b552"), left + 16, top + 14, z + 0.9, eased([[0, 0], [7, 0], [7, 0.7], [0, 0.7]], 0.2), 24);
        mould.box(print, left + 50, top + 22, z + 1.4, 1.8, 30, 0.7, 0.2);
        mould.slab(paper("#c8493c"), [[[left + 51, top + 7], [left + 66, top + 12], [left + 51, top + 17]]], z + 1.5, 0.7, 0.2);
        mould.lathe(paper("#ece6d8"), left + 34, top + 40, z + 1.5, eased([[0, 0], [5, 0], [5, 0.8], [0, 0.8]], 0.2), 20);
        const lines = (x: number, from: number, count: number, long: number, seed: number) => {
            for (let line = 0; line < count; line++) mould.box(line ? grey : print, x + (long * (line ? 0.94 + 0.06 * luck(seed, line) : 0.7)) / 2, from + line * 5.4 + (line ? 2 : 0), z, long * (line === count - 1 ? 0.55 : line ? 0.94 + 0.06 * luck(seed, line) : 0.7), line ? 1.9 : 3.6, 0.7, 0.2);
        };
        lines(16, -30, 12, 28, 1);
        lines(48, -30, 12, 27, 2);
        for (let column = 0; column < 2; column++) lines(-72 + column * 42, 32, 5, 38, 3 + column);
        lines(16, 38, 4, 59, 6);
        const frame = gloss("#6b3a22");
        mould.within(placed(moved(24, 16, z + 1), spun(-0.3)), () => {
            for (const side of [-1, 1]) {
                mould.lathe({ kind: "glass", colour: "#c4d3d2" }, side * 20, 0, 3, eased([[0, 0], [15.4, 0], [15.4, 1], [0, 1.6]], 0.4), 32);
                mould.tube(frame, ringOf(16, 4, 30).map(([x, y, up]): Vec => [side * 20 + x, y * 0.94, up]), 2.3, 8);
                mould.tube(frame, curve([side * 36, -3, 5], [side * 40, -18, 6], [side * 30, -46, 3], 10), (share) => 2.1 + share * 0.9, 8);
            }
            mould.tube(frame, curve([-5, -3, 5], [0, -8, 6], [5, -3, 5], 6), 2, 8);
        });
    });

const rolled = (mould: Mould): void => {
    for (let fold = -4; fold <= 4; fold++) {
        const [turn, plump] = [fold * 0.31, Math.cos(fold * 0.3) ** 0.7];
        mould.within(placed(moved(Math.sin(turn) * 34, (1 - Math.cos(turn)) * 36 - 8, 2 + plump * 10), spun(turn)), () => {
            mould.ball(clay(fold % 2 ? "#b87029" : "#cf8d41"), 0, 0, 0, 6.6 + plump * 3, 4.6 + plump * 11.4, 3 + plump * 9.6);
            mould.ball(clay(fold % 2 ? "#a5601f" : "#bd7a31"), 0, -1, 1.4 + plump, 4.2 + plump * 2.4, 3.4 + plump * 8.4, 2.6 + plump * 8.8);
        });
    }
};
const croissant = (): Mould => model("table croissant", rolled);
const breadBasket = (): Mould =>
    model("table basket", (mould) => {
        const [willow, dark] = [clay("#b98548"), clay("#9a6a35")];
        const ringAt = (up: number, wave: number, out = 0): Vec[] => Array.from({ length: 97 }, (_, step): Vec => {
            const turn = (step / 96) * whole;
            const far = 1 + up * 0.006 + 0.022 * Math.sin(turn * 16 + wave);
            return [Math.cos(turn) * (70 * far + out), Math.sin(turn) * (48 * far + out), up];
        });
        mould.slab(dark, [oval(0, 0, 68, 46)], 0, 5, 2);
        for (let row = 0; row < 8; row++) mould.tube(row % 2 ? willow : dark, ringAt(3 + row * 5, row * Math.PI), 3.5, 7);
        for (const wave of [0, Math.PI]) mould.tube(willow, ringAt(43, 0, 1).map(([x, y, up], step): Vec => [x, y, up + 2.6 * Math.sin(step * 0.9 + wave)]), 3.4, 7);
        const [plain, stripe] = [cream, "#c65a4a"].map(colourOf);
        formed(mould, "cloth", 144, 14, (across, down) => {
            const [turn, out] = [across * whole, 0.62 + down * 0.56];
            const fold = Math.sin(turn * 9) * 0.045 * down + Math.sin(turn * 4 + 1) * 0.03;
            const up = down < 0.66 ? 26 + 22 * soft(down / 0.66) : 48 - 26 * ((down - 0.66) / 0.34) ** 1.4;
            return [Math.cos(turn) * 72 * (out + fold), Math.sin(turn) * 51 * (out + fold), up + 2.4 * Math.sin(turn * 9) * down];
        }, (_across, down) => (down > 0.84 && down < 0.93 ? stripe : plain));
        for (const [x, y, z, turn, tilt] of [[-30, -13, 30, 0.4, 0.1], [28, -16, 31, -0.5, -0.12], [-24, 15, 34, 2.9, 0.14], [30, 13, 34, 3.5, -0.1], [2, -2, 47, 0.2, 0.06]]) mould.within(placed(moved(x, y, z), spun(tilt, 1), spun(turn)), () => rolled(mould));
        for (const side of [-1, 1]) mould.within(placed(moved(side * 82, 0, 36), spun(Math.PI / 2)), () => facade(mould, 0, 0, 0, () => mould.tube(willow, curve([-17, 0, 0], [0, -34, 0], [17, 0, 0], 12), 3.8, 9)));
    });

const teapot = (): Mould =>
    model("table teapot", (mould) => {
        const [coat, flower] = [gloss("#dfd8c9"), "#3f78a6"];
        mould.lathe(coat, 0, 0, 0, eased([[0, 0], [26, 0], [28, 4], [46, 16], [50, 36], [40, 60], [22, 70]], [0, 1.4, 3, 14, 18, 14, 0], 6), 72);
        mould.lathe(gloss(flower), 0, 0, 0, eased([[21, 69], [25, 70], [25, 73], [20, 73]], 1), 56);
        mould.lathe(coat, 0, 0, 72, eased([[23, 0], [22, 5], [10, 12], [0, 13]], [0, 3, 8, 0], 5), 56);
        mould.lathe(gloss(flower), 0, 0, 84, eased([[0, 0], [4, 0], [3.4, 4], [7.4, 9], [5, 14], [0, 15]], [0, 1, 2, 4, 4, 0]), 30);
        facade(mould, 0, 0, 0, () => {
            mould.tube(coat, curve([40, -24, 0], [72, -30, 0], [79, -70, 0], 16), (share) => 13 - 7 * share, 16);
            mould.tube(gloss(flower), curve([-42, -56, 0], [-96, -62, 0], [-46, -18, 0], 20), (share) => 5.2 + 1.2 * Math.cos(share * whole), 12);
        });
        for (const [turn, up, size] of [[1.57, 36, 1.2], [0.72, 32, 0.9], [2.42, 34, 0.94]]) mould.within(placed(spun(turn), moved(up < 33 ? 49.4 : 50, 0, up), spun(Math.PI / 2, 1)), () => {
            petalled(mould, gloss(flower), 6, 6 * size, 0.4, 5 * size, 3.4 * size, 1.6);
            mould.ball(gloss("#e7b23e"), 0, 0, 1, 3 * size, 3 * size, 2);
            for (const side of [-1, 1]) mould.within(spun(side * 0.7), () => mould.ball(gloss("#6b9a58"), side * 1, side * 15 * size, 0, 2.6 * size, 6 * size, 1.2));
        });
    });

const bitten = (bites: readonly (readonly [x: number, y: number, z: number, reach: number])[]) => (turn: number, up: number, reach: number): number =>
    bites.reduce((least, [x, y, z, size]) => {
        const [ahead, rest] = [x * Math.cos(turn) + y * Math.sin(turn), x * x + y * y + (up - z) ** 2 - size * size];
        const inside = ahead * ahead - rest;
        return rest <= 0 ? 0.16 : ahead <= 0 || inside <= 0 ? least : Math.min(least, Math.max(0.16, (ahead - Math.sqrt(inside)) / Math.max(1, reach)));
    }, 1);
const apple = (variant: number): Mould =>
    model(`table apple ${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const eaten = bitten(kind === 0 ? [[30, 15, 33, 14], [31, 6, 19, 13], [20, 26, 25, 13], [-30, 14, 32, 14], [-27, 18, 17, 13], [-34, -2, 24, 13]] : kind === 1 ? [[17, 26, 33, 12], [26, 15, 27, 12], [12, 29, 20, 11]] : []);
        const [one, other, flesh] = [["#b3222b", "#d8a03e"], ["#7f9f3a", "#b7b551"], ["#c23a2c", "#d99a3f"]][kind].concat("#e9d6a2").map(colourOf);
        turned(mould, [[0, 5], [6, 3], [12, 0], [20, 5], [27.6, 22], [27, 36], [16, 47], [8, 45], [0, 38]], [0, 2, 4, 6, 10, 10, 6, 4, 0], 96, eaten, (turn, up, reach) => (eaten(turn, up, reach) < 0.97 ? flesh : blend(one, other, clamp(0.35 + lumps(turn * 2.4, up / 16, 3) * 1.6 + (up > 40 ? 0.4 : 0), 0, 1))));
        if (kind === 0) for (const [x, y, z] of [[5.4, 6, 25], [-5.4, 6, 24], [0.4, 9, 27]]) mould.ball(gloss("#4a2a1c"), x, y, z, 2, 1.6, 3.2);
        mould.tube(clay("#6b4629"), curve([0, 0, 38], [0, 0, 48], [5, -2, 56], 6), (share) => 1.3 + share * 0.8, 7);
        mould.within(placed(moved(2, -1, 51), spun(0.5), spun(-0.4, 1)), () => mould.ball({ kind: "foliage", colour: "#6aa14a" }, 9, 0, 0, 9.4, 4.8, 1.3));
    });
const halved = (mould: Mould, reach: number): void => {
    const top = reach * 0.8;
    mould.lathe(clay("#df8420"), 0, 0, 0, eased([[0, 0], [reach * 0.55, reach * 0.06], [reach * 0.94, reach * 0.42], [reach, reach * 0.72], [reach * 0.96, top], [0, top]], [0, 6, 7, 5, 0.8, 0], 5), 48);
    mould.lathe(clay("#ecd49c"), 0, 0, top - 0.4, eased([[0, 0], [reach * 0.93, 0], [reach * 0.93, 0.9], [0, 0.9]], 0.3), 48);
    for (let part = 0; part < 9; part++) mould.within(spun((part / 9) * whole), () => mould.slab(gloss("#e58c1c"), [softly([[reach * 0.1, 0], [reach * 0.74, -reach * 0.25], [reach * 0.86, 0], [reach * 0.74, reach * 0.25]], [1, 3, 4, 3])], top, 1.8, 1.1));
};
const orange = (variant: number): Mould =>
    model(`table orange ${variant % 3}`, (mould) => {
        const kind = variant % 3;
        if (kind !== 1) mould.within(placed(moved(kind ? 20 : -14, kind ? 8 : 0), spun(0.3)), () => halved(mould, 28));
        if (kind === 2) mould.within(placed(moved(-31, -6, 6), spun(-0.6, 1), spun(1)), () => halved(mould, 26));
        if (kind === 1) {
            mould.blob(clay("#df8420"), 0, 0, 26, 28, 28, 26, 0.03, 3, 1, 48);
            mould.lathe(clay("#7f9a3f"), 0, 0, 50.6, eased([[0, 0], [4, 0], [3, 2], [0, 2.4]], 0.6), 10);
            mould.within(placed(moved(3, 0, 53), spun(-0.5), spun(-0.3, 1)), () => mould.ball({ kind: "foliage", colour: "#5f9a4a" }, 11, 0, 0, 11.4, 5.4, 1.4));
        }
        if (kind !== 2) mould.within(placed(moved(kind ? 40 : 24, kind ? 14 : 12, 15), spun(kind ? 0.4 : -0.3), spun(-0.72, 1)), () => {
            mould.lathe(clay("#df8420"), 0, 0, -3, eased([[0, 0], [25, 0], [25, 6], [0, 6]], [0, 1.4, 1.4, 0]), 44);
            mould.within(moved(0, 0, 3 - 17.6), () => halved(mould, 22));
        });
    });
const eggCup = (variant: number): Mould =>
    model(`table egg cup ${variant % 3}`, (mould) => {
        const [kind, shell] = [variant % 3, clay("#dcae82")];
        mould.lathe(dyed, 0, 0, 0, eased([[0, 0], [15, 0], [16, 2.4], [6, 8], [6, 13], [16, 21], [18.4, 35], [16, 35], [13, 24], [0, 22]], [0, 1.4, 2, 4, 4, 8, 1, 1, 4, 0], 4), 44);
        mould.lathe(trimmed, 0, 0, 0, eased([[17, 25], [18.2, 27.4], [18.7, 30], [18.4, 31.6]], 0.8), 44);
        if (kind === 1) {
            mould.lathe(shell, 0, 0, 22, eased([[0, 0], [10, 2], [15, 14], [14, 25], [12.4, 24.6], [12, 20]], [0, 5, 8, 0.6, 0.6, 0]), 40);
            mould.lathe(gloss("#ebe4d6"), 0, 0, 43, eased([[0, 0], [12.8, 0], [12.8, 2], [0, 3]], [0, 0.6, 1, 0]), 36);
            mould.ball(gloss("#ec9a22"), -1.4, 1, 45, 7.8, 7.8, 3.6);
            mould.within(placed(moved(5, -4, 44), spun(0.5), spun(0.42, 1)), () => {
                mould.box(clay(crust), 0, 0, 0, 10, 11, 40, 1.6);
                mould.box(crumb, 0, 2.2, 2, 7, 9, 35, 1);
            });
            return;
        }
        mould.ball(shell, 0, 0, 40, 15, 15, 20);
        if (kind) {
            mould.lathe({ kind: "felt", colour: "#ffffff", tint: 2 }, 0, 0, 44, eased([[16, 0], [16.4, 6], [10, 22], [4, 32], [0, 34]], [0, 3, 8, 4, 0], 5), 40);
            mould.lathe({ kind: "cotton", colour: "#e6dccb" }, 0, 0, 42, eased([[14, 0], [18, 1], [18, 7], [14.6, 8]], [0, 3, 3, 0]), 40);
            mould.ball({ kind: "cotton", colour: "#e6dccb" }, 0, 0, 80, 5.6);
        } else {
            for (let freckle = 0; freckle < 22; freckle++) {
                const [turn, up] = [freckle * 2.4, 0.05 + 0.9 * luck(4, freckle)];
                const out = Math.sqrt(1 - up * up);
                mould.ball(clay("#a8744a"), Math.cos(turn) * out * 14.7, Math.sin(turn) * out * 14.7, 40 + up * 19.6, 0.9, 0.9, 0.9);
            }
            mould.within(placed(moved(10, 24, 0), spun(0.1)), () => spooned(mould, steel, 46));
        }
    });
const sugarCubes = (variant: number): Mould =>
    model(`table sugar ${variant % 4}`, (mould) => {
        const spots: readonly (readonly [x: number, y: number, z: number, turn: number, tilt?: number])[] = [
            [[-12, -5, 0, 0.1], [11, -8, 0, -0.2], [1, 13, 0, 0.5], [0, -1, 18, 0.3]],
            [[-20, 4, 0, 0.3], [2, -2, 0, -0.1], [24, 6, 0, 0.7]],
            [[-14, 2, 0, -0.2], [7, -7, 0, 0.2], [24, 9, 3, 0.4, 0.7], [-3, -2, 18, 0.6], [2, 20, 0, 1]],
            [[-9, 0, 0, 0.2], [13, 6, 0, -0.4]],
        ][variant % 4] as never;
        for (const [x, y, z, turn, tilt = 0] of spots) mould.within(placed(moved(x, y, z), spun(turn), spun(tilt, 1)), () => mould.box(sugar, 0, 0, 0, 18.4, 17.6, 17.4, 2.8));
        for (let grain = 0; grain < 16; grain++) mould.ball(sugar, (luck(variant, grain) - 0.5) * 74, 6 + (luck(variant + 2, grain) - 0.3) * 40, 0.6, 1.2 + luck(1, grain));
    });
const butterDish = (): Mould =>
    model("table butter", (mould) => {
        moulded(mould, dyed, [50, 31, 14], [[-14, 0], [-6, 0], [0, 6], [-2, 7.4], [-7, 3.4], [-14, 3]], [0, 2, 1.4, 1, 3, 0], 9);
        mould.within(placed(moved(-7, -2, 3), spun(0.05)), () => {
            moulded(mould, gloss(butter), [28, 17, 3.6], [[-3.6, 0], [0, 0.4], [0, 20], [-3.6, 22]], [0, 1, 4, 0]);
            for (const [step, tilt] of [0.5, 1.02].entries()) mould.within(placed(moved(33 + step * 7, 1 + step, 0), spun(tilt, 1)), () => moulded(mould, gloss(butter), [2.4, 16, 1.4], [[-1.4, 0], [0, 0.4], [0, 20], [-1.4, 21]], [0, 0.6, 1, 0], 4));
        });
        mould.within(placed(moved(-4, 27, 8), spun(-0.12)), () => {
            mould.slab(steel, [softly([[-44, -5], [12, -5.6], [12, 5.6], [-30, 7], [-46, 3]], [3, 1, 1, 9, 3])], 0, 2, 0.8);
            mould.tube({ kind: "wood", colour: "#7a4a2a" }, [[13, 0, 1.4], [34, 0, 2.4], [58, 0, 1]], (share) => 4 + 1.4 * Math.sin(share * 3), 12);
        });
    });
const honeyPot = (): Mould =>
    model("table honey", (mould) => {
        const [pot, honey] = [gloss("#d49a2c"), gloss("#b9650f")];
        mould.lathe(pot, 0, 0, 0, eased([[0, 0], [22, 0], [27, 5], [24.6, 10.4], [32, 16], [29, 22], [33, 28], [29, 34], [30.4, 40], [25, 45], [24, 51], [20.4, 51], [20, 44], [0, 43]], [0, 2, 4, 1, 5, 1, 5, 1, 4, 1.4, 1, 1, 2, 0], 4), 52);
        mould.lathe(honey, 0, 0, 46, eased([[0, 0.6], [20.4, 0]], 0), 40);
        mould.tube(honey, [[13, 18, 49], [15.6, 21.4, 51.6], [18.4, 25, 47], [19.6, 27, 34], [20, 27.6, 26]], (share) => 4.4 + 1.8 * share, 10);
        mould.within(placed(moved(3, -2, 46), spun(-0.5), spun(0.5, 1)), () => {
            mould.tube({ kind: "wood", colour: "#a06a38" }, [[0, 0, 0], [0.1, 0, 26], [0, 0, 58]], 2.4, 9);
            mould.ball({ kind: "wood", colour: "#a06a38" }, 0, 0, 59, 4);
        });
        for (const [turn, up, tilt] of [[1.9, 28, 0.3], [0.5, 40, -0.5]]) mould.within(placed(spun(turn), moved(up > 30 ? 31 : 33.4, 0, up), spun(Math.PI / 2, 1), spun(tilt)), () => {
            mould.ball(gloss("#e8b53a"), 0, 0, 3.4, 4.6, 7, 4.2);
            for (const stripe of [-1.6, 2.4]) mould.ball(ink, 0, stripe, 3.5, 4.75, 1.3, 4.3);
            mould.ball(ink, 0, -7, 3.6, 3, 2.6, 2.8);
            for (const side of [-1, 1]) mould.within(placed(moved(side * 3, 0, 7), spun(side * 0.5)), () => mould.ball({ kind: "glass", colour: "#dfe8ea" }, side * 4, 2, 0, 5.4, 3, 0.7));
        });
    });
const juiceGlass = (variant: number): Mould =>
    model(`table juice ${variant % 2}`, (mould) => {
        const [glass, juice]: Skin[] = [{ kind: "glass", colour: "#c6d5d3" }, { kind: "glass", colour: variant % 2 ? "#c23a44" : "#e8921f" }];
        mould.lathe(glass, 0, 0, 0, eased([[0, 0], [16, 0], [17, 5]], [0, 2, 0]), 40);
        mould.lathe(juice, 0, 0, 0, eased([[17, 5], [21, 50]], 0), 44);
        mould.lathe(glass, 0, 0, 0, eased([[21, 50], [22.4, 66], [20.6, 66.4], [19.4, 50]], [0, 1, 1, 0]), 44);
        mould.lathe(gloss(variant % 2 ? "#b32f3a" : "#df8518"), 0, 0, 50, eased([[0, 0.8], [19.8, 0]], 0), 36);
        mould.within(placed(moved(6, -5, 48), spun(-0.4), spun(0.3, 1)), () => {
            mould.tube(clay(cream), [[0, 0, -4], [0.1, 0, 20], [0, 0, 50]], 3, 10);
            for (let band = 0; band < 5; band++) mould.lathe(gloss(variant % 2 ? "#4f93b5" : "#d2463c"), 0, 0, 6 + band * 9, eased([[3.1, 0], [3.4, 0.5], [3.4, 4], [3.1, 4.4]], 0.3), 12);
        });
        mould.within(placed(moved(-17, 11, 62), spun(2.5), spun(Math.PI / 2, 0)), () => mould.within(moved(0, 0, -10), () => halved(mould, 13)));
        for (const [x, y, turn] of [[-6, 7, 0.4], [-4, -9, 1.1]]) mould.within(placed(moved(x, y, 47), spun(turn), spun(0.2, 1)), () => mould.box({ kind: "glass", colour: "#d6e3e2" }, 0, 0, 0, 11, 11, 7, 2));
    });
const coffee = (variant: number): Mould =>
    model(`table coffee ${variant % 3}`, (mould) => {
        mould.lathe(dyed, 0, 0, 0, eased([[0, 0], [22, 0], [40, 6], [39, 8], [22, 3], [0, 3]], [0, 3, 1, 1, 5, 0], 4), 56);
        mould.lathe(trimmed, 0, 0, 0.3, eased([[34, 6.4], [36, 7.2], [37.4, 7.6]], 0.3), 56);
        mould.lathe(dyed, 0, 0, 3, eased([[0, 0], [13, 0], [14, 3], [23, 13], [27, 31], [25, 31], [21, 14], [0, 10]], [0, 1, 2, 7, 1, 1, 6, 0], 5), 52);
        mould.lathe(gloss("#5b3420"), 0, 0, 29, eased([[0, 0.4], [24.6, 0]], 0), 44);
        mould.lathe(gloss("#a9754a"), 0, 0, 29, eased([[20, 0.4], [23, 0.9], [24.8, 0.2]], 0.4), 44);
        const milky = gloss("#dcc6a4");
        if (variant % 3 === 0) mould.slab(milky, [softly([[0, 13], [-13, 0], [-9, -10], [0, -5], [9, -10], [13, 0]], [1, 5, 5, 1, 5, 5])], 28.6, 1.4, 0.7);
        else if (variant % 3 === 1) for (let leaf = 0; leaf < 5; leaf++) mould.tube(milky, curve([-13 + leaf * 2.2, -8 + leaf * 4.6, 29.6], [0, 1 + leaf * 4, 29.6], [13 - leaf * 2.2, -8 + leaf * 4.6, 29.6], 7), 1.3, 7);
        else mould.tube(milky, Array.from({ length: 30 }, (_, step): Vec => [Math.cos(step * 0.5) * step * 0.55, Math.sin(step * 0.5) * step * 0.55, 29.5]), (share) => 1.8 - share, 7);
        facade(mould, 0, 0, 0, () => mould.tube(dyed, curve([24, -30, 0], [50, -30, 0], [21, -13, 0], 14), 3.2, 11));
        mould.within(placed(moved(-25, 23, 7), spun(0.42)), () => spooned(mould, steel, 44));
    });
const cheese = (): Mould =>
    model("table cheese", (mould) => {
        const [body, dark, rind] = [clay("#e3ac3a"), clay("#c08524"), clay("#c9702c")];
        const loop = softly([[-44, 10], [30, -28], [42, -16], [44, 8], [36, 24]], [3, 3, 9, 9, 3]);
        mould.slab(body, [loop, oval(12, 2, 7, 6, 20), oval(-10, 5, 4.6, 4, 16), oval(28, -10, 4.4, 4, 16), oval(26, 13, 3.6, 3.2, 14)], 0, 32, 2.4);
        mould.slab(dark, [loop.map(([x, y]): Flat => [x * 0.95, y * 0.95])], 0, 22, 1);
        mould.sheet(rind, 14, 2, (across, down) => { const at = curve([31, -28.6, 0], [52, -8, 0], [37, 24.6, 0], 13)[Math.round(across * 13)]; return [at[0], at[1], down * 32]; });
        for (const [x, z, reach] of [[-16, 18, 5], [6, 11, 6], [22, 22, 4.4], [-30, 10, 3.4]]) mould.ball(dark, x, 10 + (x + 44) * 0.175, z, reach, 1.6, reach);
    });
const shakers = (): Mould =>
    model("table shakers", (mould) => {
        for (const [x, y, colour, top] of [[-16, -3, "#e2d9c8", "#7f8890"], [16, 5, "#7d4a33", "#b9bec2"]] as const) {
            mould.lathe(gloss(colour), x, y, 0, eased([[0, 0], [13, 0], [14.4, 3], [10, 22], [12, 38]], [0, 2, 4, 12, 0], 5), 40);
            mould.lathe({ kind: "metal", colour: top }, x, y, 37, eased([[12.6, 0], [13, 3], [11, 11], [0, 15]], [0, 1.4, 6, 0], 5), 40);
            for (let hole = 0; hole < 6; hole++) mould.ball(ink, x + Math.cos(hole) * (hole ? 5 : 0), y + Math.sin(hole * 1.26) * (hole ? 5 : 0), 50.6 - (hole ? 1 : 0), 1.1);
        }
        for (let grain = 0; grain < 26; grain++) mould.ball(grain % 3 ? sugar : ink, (luck(8, grain) - 0.5) * 60 - 6, 18 + (luck(9, grain) - 0.5) * 22, 0.5, 0.9 + luck(2, grain) * 0.6);
    });
const strawberries = (variant: number): Mould =>
    model(`table strawberry ${variant % 3}`, (mould) => {
        const fruit = (x: number, y: number, turn: number, size: number) => mould.within(placed(moved(x, y, 13 * size), spun(turn), sized(size), spun(1.36, 1), moved(0, 0, -15)), () => {
            mould.lathe(gloss("#c5262f"), 0, 0, 0, eased([[0, 0], [6, 1], [14, 16], [14.6, 24], [9, 31], [0, 32]], [0, 3, 9, 8, 6, 0], 6), 40);
            for (let seed = 0; seed < 42; seed++) {
                const up = 4 + (seed % 7) * 3.7;
                const out = up < 16 ? 6.4 + (up - 1) * 0.5 : 14.3 - Math.max(0, up - 23) * 0.6;
                mould.ball(gloss("#eec56a"), Math.cos(seed * 2.4) * out, Math.sin(seed * 2.4) * out, up, 0.8, 0.8, 1.1);
            }
            petalled(mould, { kind: "foliage", colour: "#5c9a45" }, 7, 6, 32, 7.4, 3, 1.1, 0.25);
            mould.tube(clay("#7f9f4a"), [[0, 0, 32], [1, 0, 38], [4, 0, 42]], 1.3, 6);
        });
        fruit(-15, -3, 2.6, 1.06);
        fruit(15, 4, 0.5, 0.94);
        if (variant % 3) fruit(-2, 21, 1.5, 0.84);
        if (variant % 3 === 2) fruit(30, -14, -0.4, 0.8);
    });
const cerealBowl = (variant: number): Mould =>
    model(`table bowl ${variant % 2}`, (mould) => {
        mould.lathe(dyed, 0, 0, 0, eased([[0, 0], [18, 0], [20, 4], [38, 18], [44, 32], [41, 32], [35, 19], [0, 14]], [0, 1, 3, 12, 1.4, 1.4, 6, 0], 5), 60);
        mould.lathe(trimmed, 0, 0, 0, eased([[41.6, 24.4], [43.4, 28.4], [44, 30.4]], 0.4), 60);
        mould.lathe(gloss(milk), 0, 0, 27, eased([[0, 0.6], [39.4, 0]], 0), 50);
        for (let ring = 0; ring < 24; ring++) {
            const [turn, out] = [ring * 2.4, 34 * Math.sqrt((ring + 0.5) / 24)];
            mould.within(placed(moved(Math.cos(turn) * out, Math.sin(turn) * out, 25.6 + (ring % 3) * 1.6), spun((luck(3, ring) - 0.5) * 0.7, 1), sized(0.66)), () => mould.lathe({ kind: "sand", colour: of(hoops, ring * 3 + variant) }, 0, 0, 0, eased([[4, 4], [4.6, 0.6], [9, 0], [12, 2.6], [11.4, 6.4], [7.4, 7.6], [4, 4.4]], [0, 1.6, 2.4, 2.6, 2.4, 1.8, 0], 2), 16));
        }
        mould.within(placed(moved(24, -12, 33), spun(-0.6), spun(-0.34, 1)), () => mould.tube(steel, [[-6, 0, 0], [20, 0, 1], [48, 0, 0]], (share) => 2 + 1.8 * share ** 2, 9));
    });
const cutlery = (variant: number): Mould =>
    model(`table cutlery ${variant % 2}`, (mould) => {
        for (const [layer, turn] of [0.04, 0].entries()) mould.within(spun(turn), () => moulded(mould, { kind: "cloth", colour: "#ffffff", tint: 1 }, [27, 47, 3], [[-3, layer * 3], [0, layer * 3 + 0.4], [0, layer * 3 + 2.6], [-3, layer * 3 + 3.4]], [0, 1, 1.4, 0], 4));
        for (const side of [-1, 1]) for (const [far, wide] of [[22, 2], [18, 1]]) mould.box({ kind: "cloth", colour: "#ffffff", tint: 2 }, side * far, 0, 6, wide, 91, 0.8, 0.3);
        mould.within(placed(moved(-8, 0, 8), spun(Math.PI / 2)), () => {
            for (let tine = 0; tine < 4; tine++) mould.tube(steel, curve([-22, -4.8 + tine * 3.2, 2], [-32, -5.4 + tine * 3.6, 4], [-44, -5.4 + tine * 3.6, 1], 6), (share) => 1.4 - share * 0.5, 6);
            mould.slab(steel, [softly([[-25, -6.4], [-14, -5], [-8, -1.8], [-8, 1.8], [-14, 5], [-25, 6.4]], [1, 4, 1, 1, 4, 1])], 1, 2, 0.9);
            mould.tube(steel, [[-9, 0, 2], [10, 0, 3.4], [42, 0, 1.6]], (share) => 1.7 + 2 * share ** 2, 9);
        });
        mould.within(placed(moved(9, 0, 8), spun(Math.PI / 2)), () => {
            if (variant % 2) return mould.within(placed(moved(-32, 0, -1)), () => spooned(mould, steel, 74));
            mould.slab(steel, [softly([[-44, -1], [-36, -5], [2, -4.4], [2, 3.6], [-40, 4]], [2, 6, 1, 1, 3])], 1, 1.8, 0.8);
            mould.tube(steel, [[1, 0, 2], [20, 0, 3], [43, 0, 1.6]], (share) => 2.4 + 1.6 * share, 9);
        });
    });
const jamToast = (variant: number): Mould =>
    model(`table toast ${variant % 4}`, (mould) => {
        const eaten = variant % 2;
        const loop = sliced(31, 58).map(([x, y]): Flat => [x, y + 29]);
        const bite = (x: number, y: number): Flat => {
            for (const [atX, atY, reach] of [[40, -36, 19], [40, -14, 13], [21, -41, 15]]) {
                const far = Math.hypot(x - atX, y - atY);
                if (eaten && far < reach) return [atX + ((x - atX) / (far || 1)) * reach, atY + ((y - atY) / (far || 1)) * reach];
            }
            return [x, y];
        };
        const fine = (shrunk: number) => loop.flatMap(([x, y], place): Flat[] => { const [nextX, nextY] = loop[(place + 1) % loop.length]; const count = Math.max(1, Math.round(Math.hypot(nextX - x, nextY - y) / 3)); return Array.from({ length: count }, (_, step): Flat => bite(mix(x, nextX, step / count) * shrunk, mix(y, nextY, step / count) * shrunk)); });
        mould.slab(clay(crust), [fine(1)], 0, 9, 3);
        mould.slab(crumb, [fine(0.89)], 8, 1.8, 0.8);
        const spread = fine(0.74).map(([x, y]): Flat => { const swell = 0.94 + 0.07 * Math.sin(Math.atan2(y, x) * 5 + 1); return [x * swell - 1, y * swell + 1]; });
        mould.slab(gloss(variant % 4 > 1 ? "#c9760f" : jam), [spread], 9, 3, 1.9, 4);
        for (let lump = 0; lump < 6; lump++) mould.blob(gloss(variant % 4 > 1 ? "#b9650f" : "#7f1428"), (luck(5, lump) - 0.6) * 34, (luck(6, lump) - 0.35) * 34, 11.4, 4.4, 3.8, 1.8, 0.4, lump, 1.6, 12);
    });

const lie = (toys: Diorama, mould: Mould, x: number, y: number, { heightAt }: Ground, [wide, high]: Flat, { size = 1, turn = 0, tint = "#ffffff", other = tint }: Stand): void => {
    const [tiltX, tiltY] = [(heightAt(x + wide, y) - heightAt(x - wide, y)) / wide / 2, (heightAt(x, y + high) - heightAt(x, y - high)) / high / 2];
    const shares = [-1, -0.5, 0, 0.5, 1];
    const z = Math.max(...shares.flatMap((across) => shares.map((down) => heightAt(x + across * wide, y + down * high) - across * wide * tiltX - down * high * tiltY)));
    toys.copy(mould, placed(moved(x, y, z - 2), [1, 0, 0, 0, 0, 1, 0, 0, tiltX, tiltY, 1, 0], sized(size, size * toys.squash, size * toys.squash), spun(turn)), tint, other);
};

const tableThings: readonly Thing[] = [
    ["croissant", (toys, x, y, z, random, place, { farAt }) => {
        toys.put(croissant(), x, y, { z, size: between(random, 0.98, 1.16), turn: pick(random, [0.2, 3.3, -0.5]) + between(random, -0.2, 0.2) });
        const aside = [46, -46].find((side) => farAt(x + side, y + 22) > 92);
        if (place % 2 && aside) toys.put(croissant(), x + aside, y + 22, { z, size: 0.86, turn: between(random, 1.4, 2.2) });
    }],
    ["egg", (toys, x, y, z, random, place) => toys.put(eggCup(place), x, y, { z, size: between(random, 0.98, 1.1), turn: between(random, -0.3, 0.3), tint: of(["#5f93b4", "#dcd2bf", "#cf7a5c"], place), other: of(["#dcd2bf", "#c8503f", "#e6b64a"], place) })],
    ["apple", (toys, x, y, z, random, place) => toys.put(apple(place), x, y, { z, size: between(random, 1, 1.12), turn: between(random, -0.3, 0.3) })],
    ["orange", (toys, x, y, z, random, place) => toys.put(orange(place), x, y, { z, size: between(random, 0.96, 1.08), turn: between(random, -0.4, 0.4) })],
    ["sugar", (toys, x, y, z, random, place) => toys.put(sugarCubes(place), x, y, { z, size: between(random, 0.96, 1.12), turn: between(random, -0.6, 0.6) })],
    ["butter", (toys, x, y, z, random, place) => toys.put(butterDish(), x, y, { z, size: 1, turn: pick(random, [0.14, -0.2]), tint: of(["#d9d0c0", "#6f9fbb"], place) })],
    ["honey", (toys, x, y, z, random) => toys.put(honeyPot(), x, y, { z, size: between(random, 0.98, 1.1), turn: between(random, -0.3, 0.3) })],
    ["juice", (toys, x, y, z, random, place) => toys.put(juiceGlass(place), x, y, { z, size: between(random, 0.98, 1.1), turn: between(random, -0.3, 0.3) })],
    ["coffee", (toys, x, y, z, random, place) => toys.put(coffee(place), x, y, { z, size: between(random, 0.92, 0.98), turn: between(random, -0.4, 0.5), tint: of(["#ddd3c1", "#c9604c", "#e0b14c"], place), other: of(["#4f86ad", "#e6dccb", "#e6dccb"], place) })],
    ["cheese", (toys, x, y, z, random, place) => {
        toys.put(cheese(), x, y, { z, size: 1, turn: between(random, -0.2, 0.2) });
        toys.put(mouse(place, true), x - 34, y + 18, { z, size: 1.24, turn: -0.2 });
    }],
    ["shakers", (toys, x, y, z, random) => toys.put(shakers(), x, y, { z, size: 1.06, turn: between(random, -0.3, 0.3) })],
    ["strawberry", (toys, x, y, z, random, place) => toys.put(strawberries(place), x, y, { z, size: between(random, 0.98, 1.1), turn: between(random, -0.5, 0.5) })],
    ["bowl", (toys, x, y, z, random, place) => toys.put(cerealBowl(place), x, y, { z, size: 0.9, turn: between(random, -0.3, 0.3), tint: of(["#6b9dba", "#dfd5c4"], place), other: of(["#e6dccb", "#c9604c"], place) })],
    ["cutlery", (toys, x, y, _z, random, place, ground) => lie(toys, cutlery(place), x, y - 8, ground, [30, 44], { turn: pick(random, [0.24, -0.3]), tint: of(["#d9cfbc", "#c56a55"], place), other: of(["#c5574a", "#e2d8c6"], place) })],
    ["toast", (toys, x, y, z, random, place) => toys.put(jamToast(place), x, y, { z, size: between(random, 0.96, 1.06), turn: between(random, -0.6, 0.6) })],
];

const banana = (): Mould =>
    model("table banana", (mould) => {
        mould.lathe(clay("#e6cf86"), 0, 0, 0, eased([[0, 0], [11, 0], [12, 1.4], [12, 4.6], [10.6, 6], [0, 6.4]], [0, 0.6, 1, 1.4, 2, 0]), 30);
        mould.lathe(clay("#d9bb62"), 0, 0, 0.3, eased([[0, 6.2], [3.6, 6.3], [5.6, 6]], 0.2), 18);
        for (let seed = 0; seed < 6; seed++) mould.ball(clay("#7a5230"), Math.cos(seed * 1.05) * 3.4, Math.sin(seed * 1.05) * 3.4, 6.5, 0.8, 0.8, 0.4);
    });
const raspberry = (): Mould =>
    model("table raspberry", (mould) => {
        for (let row = 0; row < 5; row++) for (let drupe = 0; drupe < 9 - row * 2 + (row > 3 ? 2 : 0); drupe++) mould.ball(gloss(drupe % 2 ? "#c32c50" : "#b52345"), Math.cos((drupe / (9 - row * 2 + (row > 3 ? 2 : 0))) * whole + row * 0.4) * (8 - row * 1.7), Math.sin((drupe / (9 - row * 2 + (row > 3 ? 2 : 0))) * whole + row * 0.4) * (8 - row * 1.7), 3 + row * 2.9, 3.3);
    });
const mint = (): Mould =>
    model("table mint", (mould) => {
        for (const [turn, long, up] of [[0.2, 1, 0], [2.3, 0.92, 0], [4.2, 0.8, 1.6]]) mould.within(placed(spun(turn), moved(9 * long, 0, 2.4 + up), spun(-0.24, 1)), () => {
            mould.ball({ kind: "foliage", colour: up ? "#7fb858" : "#5f9f48" }, 0, 0, 0, 10 * long, 5.6 * long, 1.5);
            mould.tube(clay("#a9cf7f"), [[-8 * long, 0, 1.2], [0, 0, 1.9], [8 * long, 0, 1]], 0.5, 5);
        });
    });
const pat = (): Mould =>
    model("table pat", (mould) => {
        mould.slab(gloss("#e0b23a"), [oval(1, 1, 19, 16, 28)], -0.4, 1.7, 1.2);
        mould.within(spun(0.3), () => moulded(mould, gloss(butter), [11.4, 10.4, 2.6], [[-2.6, 0], [0, 0.4], [0, 8], [-2.6, 9.4]], [0, 1, 2.4, 0], 6));
    });

const tableCoat: Coat = {
    felt: ["#58a673", "#64b17f"],
    curb: { kind: "cloth", colour: "#dcd2bf" },
    deco: (toys, line) => {
        const { loose } = toys;
        const wound = (x: number, y: number, turn: number, thick: number) => loose.within(placed(moved(x, y + curbDown), spun(turn)), () => loose.tube({ kind: "cloth", colour: "#4f7fa3" }, curbShape.map(([out, high]): Vec => [out * 0.62, out * 1.01, high - thick * 0.5]), thick, 6));
        along(line, (place) => (place % 2 ? 8 : 25), (x, y, turn, place) => wound(x, y, turn, place % 2 ? 2.2 : 1.1));
        along(line, (place) => (place ? 372 : 150), (x, y, turn) => {
            for (const [far, thick] of [[-5.6, 1.8], [0, 4.4], [5.6, 1.8]]) hoop(toys, brass, x + Math.cos(turn) * far, y + Math.sin(turn) * far, turn, thick, 0.4);
        });
    },
    pond: ["#ecb832", "#e9a318", "#dd8a0e"],
    bank: { kind: "enamel", colour: "#ddd3c2" },
    pebbles: ({ loose }, x, y, random, place) => {
        if (place % 7 === 5) return loose.within(placed(moved(x, y, 3), spun(random() * 6), spun(-0.3, 1)), () => loose.ball({ kind: "foliage", colour: "#6aa84f" }, 0, 0, 0, 9, 4.8, 1.5));
        const size = between(random, 9.6, 13.4);
        loose.within(placed(moved(x, y, -1), spun(random() * 3), spun(between(random, -0.14, 0.14), 1)), () => loose.box(sugar, 0, 0, 0, size, size * 0.94, size * 0.8, 2.2));
    },
    floats: (toys, one, other, place) => {
        const slice = (x: number, y: number, size: number, turn: number) => toys.loose.within(placed(moved(x, y, -7.6 - 15 * size), sized(size), spun(turn)), () => halved(toys.loose, 21));
        slice(...one, 0.94, 0.3);
        if (place % 2) {
            toys.put(cereal(), ...other, { z: -10, size: 1.5, turn: 0, tint: "#d98a35" });
            return toys.loose.within(placed(moved(other[0], other[1], -1), spun(0.5)), () => ant(0, 0)(toys));
        }
        for (const [across, down, turn] of [[0, 0, 0.5], [17, 9, 1.2]]) toys.loose.within(placed(moved(other[0] + across, other[1] + down, -12), spun(turn), spun(0.16, 1)), () => toys.loose.box({ kind: "glass", colour: "#ecd9b4" }, 0, 0, 0, 15, 14, 9, 3));
    },
    sand: ["#d2a870", "#b98a52"],
    ice: ["#8fc4d8", "#b8dde6"],
    chevron: { kind: "felt", colour: "#d8efe2" },
    tee: ({ loose }, x, y) => {
        const loop = (size: number): Flat[] => sliced(38 * size, 76 * size).map(([across, down]): Flat => [x + across, y + 38 * size + down + 1]);
        loose.slab(clay(crust), [loop(1)], -0.6, 3.4, 1.6);
        loose.slab(crumb, [loop(0.88)], 2, 1.4, 0.7);
        loose.lathe(gloss(butter), x, y + 3, 3, eased([[21, 0], [21, 1.2], [26.6, 1.4], [26.6, 0]], 0.7), 44);
    },
    bumper: (mould, radius) => {
        const [flan, brown] = ["#dfa842", "#d1943a"].map(colourOf);
        const flute = (turn: number) => Math.abs(Math.sin(turn * 7)) ** 0.7;
        turned(mould, [[radius, -1], [radius, 2.4], [radius * 0.96, 5], [radius * 0.85, 13], [radius * 0.74, 20], [radius * 0.6, 21.4]], [0, 1.6, 3, 5, 4, 0], 84, (turn, up) => 1 - 0.085 * (1 - flute(turn)) * clamp(up / 5, 0, 1), (turn) => blend(brown, flan, flute(turn)));
        const caramel = gloss("#6f2f10");
        mould.lathe(caramel, 0, 0, 0, eased([[radius * 0.77, 17.4], [radius * 0.745, 20.6], [radius * 0.62, 23], [0, 23]], [0, 2, 5, 0], 5), 56);
        for (const [turn, long] of [[0.3, 11], [1.1, 6], [1.62, 13], [2.5, 8], [3.2, 12], [4.1, 7], [4.8, 11], [5.6, 8]]) {
            const at = (share: number, up: number): Vec => [Math.cos(turn) * radius * share, Math.sin(turn) * radius * share, up];
            mould.tube(caramel, [at(0.66, 21), at(0.752, 19.4), at(0.752 + (long - 2) * 0.0125, 20 - long)], (share) => 2.6 + 1 * share, 8);
        }
        mould.lathe(clay(cream), 0, 0, 22, eased([[0, 0], [radius * 0.3, 0], [radius * 0.32, 2.4], [radius * 0.2, 5], [0, 5.4]], [0, 1, 2, 2, 0]), 30);
        mould.ball(gloss("#c01f33"), 0, 0, 30, 6.2);
    },
};

const layCloth = ({ loose }: Diorama, { heightAt, dipAt }: Ground): void => {
    const [check, parts] = [58, 3];
    const cell = check / parts;
    const [columns, rows] = [Math.ceil(2120 / check), Math.ceil(1320 / check)];
    const wide = columns * parts + 1;
    const highs = Float32Array.from({ length: wide * (rows * parts + 1) }, (_, at) => {
        const [x, y] = [(at % wide) * cell - 100, Math.floor(at / wide) * cell - 120];
        const dip = dipAt(x, y);
        return heightAt(x, y) - (dip > 0 && dip < 1 ? Math.sin(dip * Math.PI) * 9 : 0);
    });
    const at = (column: number, row: number) => highs[clamp(row, 0, rows * parts) * wide + clamp(column, 0, wide - 1)];
    loose.wear({ kind: "cloth", colour: "#ffffff" });
    loose.weave(columns * (parts + 1), rows * (parts + 1), (column, row) => {
        const [eachX, eachY] = [Math.floor(column / (parts + 1)), Math.floor(row / (parts + 1))];
        const [onX, onY] = [column - eachX, row - eachY];
        loose.dye(blues[(eachX % 2) + (eachY % 2)]);
        loose.corner(onX * cell - 100, onY * cell - 120, at(onX, onY), at(onX - 1, onY) - at(onX + 1, onY), at(onX, onY - 1) - at(onX, onY + 1), cell * 2);
    });
};

const layWaffle = (toys: Diorama, ground: Ground, { course, random }: Laid): void => {
    const { loose } = toys;
    const edges = ground.outline(50, 0, 3);
    const rims = course.rims.map((rim) => [...rim] as Flat[]);
    const pits: Point[] = [];
    const holes: Flat[][] = [];
    for (const far of [20.4, 37.6])
        for (const loop of ground.outline(far, 0, 3).flat())
            along(closed(loop), () => 17.2, (x, y, turn) => {
                if (pits.some((pit) => Math.abs(pit.x - x) < 16 && apart(pit, { x, y }) < 15.4) || course.rims.some((rim) => rim.some(([atX, atY]) => Math.hypot(atX - x, atY - y) < 17))) return;
                pits.push({ x, y });
                const [across, down] = [Math.cos(turn), Math.sin(turn)];
                holes.push([[5.8, 3], [3, 5.8], [-3, 5.8], [-5.8, 3], [-5.8, -3], [-3, -5.8], [3, -5.8], [5.8, -3]].map(([aside, on]): Flat => [x + aside * across - on * down, y + aside * down + on * across]));
            });
    for (const group of edges) {
        const isOurs = (x: number, y: number) => edges.length < 2 || isInside(group[0], x, y);
        const inside = rims.filter(([[x, y]]) => isOurs(x, y));
        loose.slab(clay("#b06f2b"), [...group, ...inside], -drop - 6, 29, 4, 3, false);
        loose.slab(clay(golden), [...group, ...inside, ...holes.filter((_, pit) => isOurs(pits[pit].x, pits[pit].y))], -14, 10, 2.6, 3, false);
    }
    for (const { x, y } of pits) if (lumps(x / 120, y / 90, 17) > 0.12) loose.ball(gloss(syrup), x, y, -13, 7.4, 7.4, 5.4);
    for (const loop of edges.flat())
        along(closed(loop), () => 17.2, (x, y, turn) => {
            const [outX, outY] = [Math.sin(turn), -Math.cos(turn)];
            if (outY < 0.2) return;
            loose.tube(clay(golden), [[x - outX * 2, y - outY * 2, -8], [x, y, -14], [x + outX * 0.8, y + outY * 0.8, -26], [x, y, -drop - 4]], 2.7, 7);
            if (lumps(x / 120, y / 90, 17) < 0.1 || random() < 0.4) return;
            const [long, thick] = [between(random, 6, 25), between(random, 3.4, 6)];
            loose.tube(gloss(syrup), [[x - outX * 9, y - outY * 9, -4], [x - outX * 1, y - outY * 1, -4.4], [x + outX * 3.4, y + outY * 3.4, -9], [x + outX * 4, y + outY * 4, -9 - long]], (share) => thick * (0.86 + 0.2 * share), 9);
        });
};

const strewn = (toys: Diorama, { farAt, heightAt, lake }: Ground, random: Random): void => {
    const { loose } = toys;
    const isWet = (x: number, y: number) => !!lake && Math.hypot((x - lake.x) / lake.wide, (y - lake.y) / lake.high) < 1.34;
    for (let bit = 0; bit < 520; bit++) {
        const [x, y] = [between(random, -20, 1940), between(random, 70, 1090)];
        if (farAt(x, y) < 58 || isWet(x, y) || lumps(x / 88, y / 74, 40) < between(random, 0, 0.3)) continue;
        const reach = 1.4 + 3.6 * random() ** 3;
        loose.blob(of([crumb, clay(crust), clay(golden), crumb], bit), x, y, heightAt(x, y) + reach * 0.4, reach * 1.2, reach, reach * 0.8, 0.5, bit, 1.5, 7);
    }
    for (let ring = 0, tries = 0; ring < 3 && tries < 40; tries++) {
        const [x, y] = [between(random, 60, 1860), between(random, 160, 980)];
        if (farAt(x, y) < 104 || isWet(x, y)) continue;
        const from = random() * 6;
        loose.sheet({ kind: "cloth", colour: "#a08c76" }, 60, 2, (share, side) => {
            const [turn, out] = [from + share * 5.4, 26 + (side - 0.5) * 4.6 * Math.sin(share * Math.PI) ** 0.5];
            const [atX, atY] = [x + Math.cos(turn) * out, y + Math.sin(turn) * out];
            return [atX, atY, heightAt(atX, atY) + 0.7];
        });
        ring++;
    }
};

const toasterFoot = 40;
export const toasterSpot = ({ x, y, size }: Course["mark"], across: number, down: number, up: number): Point => ({ x: x + across * size, y: y + toasterFoot * size + drop * 0.75 + (0.8 * down - 0.6 * up) * size });
type Step = readonly [x: number, y: number, seen: number];
const trails = new WeakMap<Course, readonly Step[]>();
const trailOf = (course: Course): readonly Step[] => {
    const known = trails.get(course);
    if (known) return known;
    const { rims, pipes, fans, mark } = course;
    const rim = [...rims].sort((one, other) => Math.abs(areaOf(other)) - Math.abs(areaOf(one)))[0];
    const raw: Flat[] = [];
    along([...rim, rim[0]], () => 6, (x, y) => raw.push([x, y - 5]));
    const trail = raw.map((_, at): Step => {
        const near = Array.from({ length: 5 }, (_, step) => raw[(at + step - 2 + raw.length) % raw.length]);
        const [x, y] = ([0, 1] as const).map((axis) => near.reduce((sum, spot) => sum + spot[axis], 0) / near.length);
        const outside = (left: number, top: number, wide: number, high: number) => Math.hypot(Math.max(0, Math.abs(x - left) - wide), Math.max(0, Math.abs(y - top) - high));
        return [x, y, clamp(Math.min(outside(960, 60, 140, 60), outside(mark.x, mark.y + 20 * mark.size, 118 * mark.size, 112 * mark.size), ...pipes.map(({ from, to }) => apart(nearestOn(from, to, { x, y }), { x, y }) - 46), ...fans.map(({ stand }) => Math.hypot(stand.x - x, stand.y - fanHigh * 0.75 - y) - 48)) / 14, 0, 1)];
    });
    trails.set(course, trail);
    return trail;
};
const loads = [1, 0, 0, 2, 0, 3, 0, 0, 2];
const jumpOf = (now: number, side: number): number => {
    const at = ((now / 1000 + 90 - side * 0.09) % 8.4) - 3.2;
    const [high, rest] = [side ? 104 : 124, 46 * (1 - soft((at - 3.7) / 0.9))];
    const flight = high * (1 - ((at - 0.36) / 0.36) ** 2);
    return at < 0 ? 0 : at < 0.36 ? flight : Math.max(flight, rest + 12 * (1 - ((at - 0.78) / 0.12) ** 2), rest);
};
export const tableLife = (context: Paint, course: Course, now: number): void => {
    const { x: middle, size } = course.mark;
    const trail = trailOf(course);
    const walker = (phase: number, load: number) => ({ key: `table ant ${phase} ${load}`, box: [46, 34] as const, build: ant(phase, load), floats: true });
    for (const [place, load] of loads.entries()) {
        const at = (now / 230 + trail.length * 0.34 - place * 5.6 - (place ? 1.4 : 0) + trail.length) % trail.length;
        const [[x, y, seen], [nextX, nextY]] = [trail[Math.floor(at)], trail[(Math.floor(at) + 1) % trail.length]];
        if (!seen) continue;
        const turn = Math.atan2(nextY - y, nextX - x) + 0.12 * Math.sin(now / 330 + place * 2);
        const { key, box, build } = walker(Math.floor(now / 75 + place) % antPhases, load);
        context.save();
        context.globalAlpha = seen;
        context.translate(mix(x, nextX, at % 1), mix(y, nextY, at % 1));
        shade(context, 3, 4, load === 1 ? 15 : 11, load === 1 ? 9 : 6, turn, 0.24);
        context.rotate(turn);
        if (hasToys()) drawToy(context, key, 0, 0, box, build, { floats: true, steady: true, others: () => [0, 1, 2, 3].flatMap((other) => Array.from({ length: antPhases }, (_, phase) => walker(phase, other))) });
        else for (const [far, reach, colour] of [[-7, 5, "#4b2a20"], [0, 3, "#4b2a20"], [5, 3.6, "#4b2a20"], [9, [0, 9, 4, 4][load], "#dfb677"]] as const) if (reach) disc(context, colour, far, 0, reach, reach * 0.8);
        context.restore();
    }
    const up = [0, 1].map((side) => jumpOf(now, side));
    for (const [side, slot] of slotsAt.entries()) {
        const [edge, foot] = [toasterSpot(course.mark, 0, slot + 8.6, 112), toasterSpot(course.mark, 0, slot, 126 - toastHigh + up[side])];
        context.save();
        context.beginPath();
        context.rect(middle - 70 * size, edge.y - 260 * size, 140 * size, 260 * size);
        context.clip();
        context.translate(foot.x, foot.y);
        context.scale(size, size);
        if (hasToys()) drawToy(context, "table slice", 0, 0, [118, 112, 42], toastSlice, { floats: true });
        else for (const [half, colour] of [[51, "#9a5a28"], [44, "#dfb677"]] as const) block(context, colour, -half, 51 - half - 86, half * 2, 130, half * 0.42);
        context.restore();
    }
    for (let wisp = 0; wisp < 4; wisp++) {
        const rising = (now / 2600 + wisp / 4) % 1;
        const thick = 0.3 * Math.sin(rising ** 0.7 * Math.PI) * clamp((up[0] + up[1]) / 70, 0, 1);
        if (thick < 0.02) continue;
        const { x, y } = toasterSpot(course.mark, (wisp - 1.5) * 24 + 12 * Math.sin(rising * 5 + wisp * 2), 0, 170 + rising * 120);
        const reach = (16 + 30 * rising) * size;
        if (hasToys()) {
            context.save();
            context.globalAlpha *= thick * 1.7;
            drawPuff(context, "#fffaf0", wisp, x, y, reach * 1.3, 0.5 * Math.sin(wisp * 2 + rising));
            context.restore();
            continue;
        }
        const steam = context.createRadialGradient(x, y, 0, x, y, reach);
        for (const [share, left] of [[0, 1], [0.4, 0.6], [1, 0]]) steam.addColorStop(share, `rgba(255, 250, 240, ${thick * left})`);
        context.fillStyle = steam;
        context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
};
export const tableLand: Land = {
    coat: tableCoat,
    sign: [{ kind: "wood", colour: "#b98a5a" }, "#2b2622"],
    basin: 0,
    relief: (x, y, seed) => {
        const crease = (at: number, apartBy: number) => 5 * Math.max(0, 1 - Math.abs(((((at % apartBy) + apartBy * 1.5) % apartBy) - apartBy / 2) / 22)) ** 1.5;
        const pull = Math.sin((x * 0.8 + y) / 46 + lumps(x / 210, y / 210, seed + 4) * 7);
        return 17 * lumps(x / 190, y / 160, seed) + crease(x - 100, 520) + crease(y - 180, 430) + 11 * Math.max(0, pull) ** 2 * soft(lumps(x / 260, y / 220, seed + 8) * 5 - 0.4);
    },
    lay: (toys, laid, ground) => {
        const { course, random } = laid;
        layCloth(toys, ground);
        layWaffle(toys, ground, laid);
        layBorder(course, ground, random, [3, 17, 28, 210], (x, y, _turn, place) => {
            const [size, turn, kind] = [between(random, 0.92, 1.22), random() * 6, Math.floor(random() * 11)];
            if (kind < 3) return toys.put(berry(place % 3 === 1 ? 0 : place), x, y, { z: -4, size: size * 1.3, turn });
            if (kind < 5) return toys.put(banana(), x, y, { z: -4, size, turn, leaning: between(random, -0.2, 0.2) });
            if (kind < 7) return toys.put(raspberry(), x, y, { z: -5, size: size * 0.94, turn });
            if (kind === 7) return toys.put(pat(), x, y, { z: -4, size: size * 0.9, turn: between(random, -0.6, 0.6) });
            if (kind === 8) return toys.put(mint(), x, y, { z: -4, size, turn });
            toys.put(rosette(1), x, y, { z: -5, size: size * 1.1, turn, tint: cream });
            toys.put(kind === 9 ? raspberry() : mint(), x, y, { z: 5 * size, size: 0.7, turn });
        }, 35);
        if (ground.lake) spill(toys, ground, ground.lake, random);
        strewn(toys, ground, random);
    },
    landmark: (toys, { x, y, size }) => {
        toys.put(toaster(), x, y + toasterFoot * size, { z: -drop, size });
        toys.light([x, y + toasterFoot * size, -drop + 130 * size], 150 * size, "#ff9a50", 0.6);
    },
    corner: panned,
    singles: [(toys, x, y, z) => toys.put(pancakes(), x, y, { z, size: 0.86 }), (toys, x, y, z) => toys.put(breadBasket(), x, y, { z, size: 0.8, turn: 0.1 }), (toys, x, y, _z, _random, _place, ground) => lie(toys, newspaper(), x, y, ground, [68, 48], { size: 0.8, turn: -0.16 }), (toys, x, y, z) => toys.put(jamJar(), x + 8, y, { z, size: 0.86 }), (toys, x, y, z) => toys.put(teapot(), x, y, { z, size: 0.86, turn: 0.2 })],
    berth: 124,
    things: tableThings,
};

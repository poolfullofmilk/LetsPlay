import { clay, gloss, mixed, sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { type Look, person } from "./Folk.ts";
import { cabbage } from "./IsleModels.ts";
import { model, roofed, tuft, walled, windowed } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { gunwale, shelled } from "./Outdoors.ts";
import { brass, iron, luck, whole } from "./Props.ts";
import { oblong } from "./Saloon.ts";
import type { Wanted } from "./Toys.ts";

const painted = (colour: string): Skin => ({ kind: "painted", colour });
const milky = painted("#eadfc8");
const barn = painted("#c4483a");
const petal: Skin = { ...clay("#ffffff"), tint: 1 };
const throat: Skin = { ...clay("#a98a72"), tint: 1 };

const cup = (mould: Mould, x: number, y: number, z: number, reach: number, high: number, turn: number, tilt: number, skin = petal, inner = throat): void =>
    mould.within(placed(moved(x, y, z), spun(tilt, 0), spun(turn)), () =>
        mould.weave(9, 5, (side, row) => {
            const isTip = side % 3 === 0;
            const [out, up, lift] = ([[0.3, 0, -0.9], [0.94, 0.26, -0.2], [1, 0.56, 0.2], [isTip ? 0.84 : 0.66, isTip ? 1.16 : 0.84, 0.8], [0.46, 0.5, 1]] as const)[row];
            const around = (side / 9) * whole;
            mould.wear(row > 3 ? inner : skin);
            mould.corner(Math.cos(around) * out * reach, Math.sin(around) * out * reach, up * high, Math.cos(around), Math.sin(around), lift);
        }, true),
    );
const leaf = (mould: Mould, x: number, y: number, turn: number, long: number, colour: string): void =>
    mould.sheet({ kind: "clay", colour }, 3, 4, (across, along) => {
        const [out, aside] = [along * long * 0.52, (across - 0.5) * 3.4 * Math.sin((0.2 + along * 0.8) * Math.PI) ** 0.7];
        return [x + Math.cos(turn) * out - Math.sin(turn) * aside, y + Math.sin(turn) * out + Math.cos(turn) * aside, long * (along - 0.42 * along * along) + Math.abs(across - 0.5) * 1.6];
    }, -1);

export const tulips = (variant: number): Mould =>
    model(`polder tulips ${variant % 5}`, (mould) => {
        const kind = variant % 5;
        for (let flower = 0; flower < 14; flower++) {
            const isFront = flower % 2 === 1;
            const [x, y] = [(flower - 6.5) * 3.36 + 1.6 * (luck(kind, flower) - 0.5), (isFront ? 5 : -5) + 2 * (luck(kind + 9, flower) - 0.5)];
            const high = 11.4 + 4 * luck(kind + 3, flower);
            mould.sheet(clay("#7da04e"), 2, 3, (across, up) => [x + (across - 0.5) * 1.5, y - up * 0.8, up * high], -1);
            for (const side of sides) leaf(mould, x, y, (isFront ? 1.2 : 1.7) + side * (0.7 + 0.5 * luck(flower, kind + side)), 11 + 3 * luck(flower, kind), (flower + kind) % 3 ? "#7ba355" : "#648f4a");
            cup(mould, x, y - 0.8, high, 3.5 + 0.5 * luck(flower, kind + 4), 7.4 + 1.4 * luck(flower, kind + 7), luck(kind, flower + 20) * 2, 0.4 + 0.3 * luck(flower, 30));
        }
    });

export const pollard = (variant: number): Mould =>
    model(`polder willow ${variant % 4}`, (mould) => {
        const bark: Skin = { kind: "stone", colour: "#93795a" };
        const [high, lean] = [24 + 9 * luck(variant, 1), 6 * (luck(variant, 2) - 0.5)];
        mould.tube(bark, [[0, 0, -3], [lean * 0.3, 0, high * 0.5], [lean, 0, high]], (share) => 6.8 - 1.4 * share + 2.4 * (1 - share) ** 5, 10);
        mould.blob(bark, lean, 0, high + 1, 9.6, 9, 6.6, 0.4, variant * 3, 2.2, 16);
        for (let shoot = 0; shoot < 42; shoot++) {
            const [turn, out] = [shoot * 2.4 + variant, Math.sqrt((shoot + 0.5) / 42)];
            const long = 27 + 9 * luck(shoot, variant) - 7 * out;
            const [wayX, wayY, wayZ] = [Math.cos(turn) * out * 0.94, Math.sin(turn) * out * 0.94, Math.sqrt(1 - 0.84 * out * out)];
            const at = (share: number): Vec => [lean + wayX * (7 + long * share), wayY * (7 + long * share), high + 3 + wayZ * long * share];
            mould.tube(clay(["#b98f4e", "#a98a48", "#c39d5a"][shoot % 3]), [at(0), at(0.4)], 0.8, 4);
            mould.tube({ kind: "foliage", colour: shoot % 3 ? "#ffffff" : "#e2e9c4", tint: 1 }, [at(0.24), at(0.5), at(0.8), at(1.08)], (share) => 0.4 + 4.4 * Math.sin((0.12 + 0.84 * share) * Math.PI), 6);
        }
    });

export const clog = (variant: number): Mould =>
    model(`polder clog ${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const wood: Skin = { ...gloss("#ffffff"), tint: 1 };
        mould.tube(wood, [[-8, 0, 4.2], [-3, 0, 4.2], [3, 0, 4.4], [8, 0, 5], [11.6, 0, 8]], (share) => 4.4 + 0.9 * Math.sin(share * Math.PI) - 3 * share ** 4, 12);
        mould.lathe(clay("#4a3428"), -4, 0, 8.2, eased([[0, 0.6], [3.4, 0.6]], 0), 14);
        mould.within(sized(1.24, 0.86, 1), () => mould.tube(wood, Array.from({ length: 17 }, (_, step): Vec => [-3.3 + Math.cos((step / 16) * whole) * 4.4, Math.sin((step / 16) * whole) * 4.4, 8.6]), 1, 6));
        for (const side of sides) mould.tube(gloss("#f3ead6"), [[2.4, side * 4.7, 6], [6, side * 3, 8.4], [9.4, 0, 9]], 0.6, 5);
        const flowers = 2 + (kind % 2);
        for (let flower = 0; flower < flowers; flower++) {
            const [x, y, high] = [-6.6 + flower * 3.1, 1.6 * (luck(kind, flower) - 0.5), 18 + 5 * luck(flower, kind)];
            mould.tube(clay("#6f9a48"), [[x, y, 8], [x, y - 1, high]], 0.7, 5);
            for (const side of sides) leaf(mould, x, y, 1.5 + side * 1.2, 10, "#6f9a48");
            const tone = clay(["#d8453c", "#f2bd3f", "#e8839c", "#8a5cae", "#ef8f45"][(kind * 2 + flower) % 5]);
            cup(mould, x, y - 1, high, 3.6, 7.4, flower, 0.4, tone, { ...tone, colour: mixed(tone.colour, "#5a3a30", 0.4) });
        }
    });

export const zaanHouse = (): Mould =>
    model("polder house", (mould) => {
        const [wide, deep, high, peak] = [62, 40, 26, 32];
        const [front, wall] = [deep / 2, { ...painted("#ffffff"), tint: 1 } satisfies Skin];
        mould.box({ kind: "stone", colour: "#a9705c" }, 0, 0, -3, wide + 3, deep + 3, 7, 1);
        walled(mould, wide, deep, high, peak, wall);
        roofed(mould, wide, deep, high, peak, { ...clay("#ffffff"), tint: 2 }, 7, 4);
        for (let board = 0; 5 + board * 4 < high + peak - 5; board++) {
            const up = 4 + board * 4;
            const half = (wide / 2 - 0.6) * Math.min(1, 1 - (up + 3.4 - high) / peak);
            mould.box({ ...wall, colour: ["#ffffff", "#e9eee6", "#f6f4ea"][board % 3] }, 0, front + 0.4, up, half * 2, 1.8, 3.7, 0.8);
        }
        for (const side of sides) {
            mould.tube(milky, [[side * (wide / 2 + 3.6), front + 4.4, high - 4], [side * wide * 0.24, front + 4.4, high + peak * 0.5], [0, front + 4.4, high + peak + 2.6]], 2.1, 7);
            mould.box(milky, side * (wide / 2 - 0.6), front + 0.8, 2, 3, 2.4, high - 3, 0.8);
        }
        mould.box(milky, 0, front + 4.6, high + peak - 6, 3.6, 2.6, 17, 1);
        mould.ball(milky, 0, front + 4.6, high + peak + 12.6, 2.6);
        const door = -wide * 0.17;
        mould.box(milky, door, front + 1.4, 0, 16, 2.4, 25, 1);
        for (const half of [0, 1]) mould.box(barn, door, front + 2.6, 1.6 + half * 10.4, 12, 2, 9.6, 0.8);
        mould.box(iron, door, front + 3.8, 11.8, 12.6, 0.8, 0.8, 0.3);
        mould.ball(brass, door + 4, front + 4, 9, 1);
        mould.box({ kind: "stone", colour: "#b8aa98" }, door, front + 6, -1, 19, 9, 3, 1);
        for (const at of [wide * 0.12, wide * 0.34]) {
            windowed(mould, at, front + 1.4, 9, 9.4, 12, false, "#eadfc8");
            for (let bud = 0; bud < 5; bud++) mould.ball(clay(["#e8839c", "#f2bd3f", "#d8453c"][bud % 3]), at - 4.6 + bud * 2.3, front + 5, 7.6 + (bud % 2), 1.7);
            mould.box({ kind: "wood", colour: "#8a5f42" }, at, front + 4.6, 4, 12, 3.6, 3.4, 0.8);
        }
        windowed(mould, 0, front + 1.4, high + peak * 0.16, 8, 9, false, "#eadfc8");
        const stack = -wide * 0.27;
        mould.box(clay("#b3614a"), stack, -deep * 0.12, high + 4, 9, 9, peak + 5, 1);
        mould.box({ kind: "stone", colour: "#d3c8b4" }, stack, -deep * 0.12, high + peak + 8, 11.4, 11.4, 3, 1);
        mould.post(clay("#7f4334"), stack, -deep * 0.12, high + peak + 10, 2.8, 5, 0.8);
    });

const cheese = gloss("#efb034");
export const cheeses = (variant: number): Mould =>
    model(`polder cheeses ${variant % 3}`, (mould) => {
        const [columns, rows] = ([[4, 3], [3, 4], [5, 2]] as const)[variant % 3];
        mould.box({ kind: "wood", colour: "#8f6845", along: 1 }, 0, 0, -1, columns * 11 + 4, rows * 11 + 4, 3.4, 1);
        for (let layer = 0; layer < 2; layer++) for (let place = 0; place < (columns - layer) * (rows - layer); place++) {
            if (layer && luck(variant + 3, place) < 0.24) continue;
            const [column, row] = [place % (columns - layer), Math.floor(place / (columns - layer))];
            mould.ball({ ...cheese, colour: ["#efb034", "#e6a128", "#f4bf4c"][(place + layer + variant) % 3] }, (column - (columns - layer - 1) / 2) * 11, (row - (rows - layer - 1) / 2) * 11, 7 + layer * 7.6, 5.7, 5.7, 4.7);
        }
    });

export const carrierSteps = 4;
export const carriersToy = (step: number): Wanted => ({
    key: `polder carriers ${step}`,
    box: [84, 200, 16],
    build: (toys) => {
        const { loose } = toys;
        const guild = "#c4483a";
        const look: Look = { legs: step % 2 ? "stand" : "walk", arms: "rest", head: "straw", hat: guild, shirt: "#e6dcc6", trousers: "#e6dcc6", shoes: "#d9a84a" };
        for (const [place, y] of [-45, 45].entries()) toys.copy(person({ ...look, skin: place ? "#ecb98f" : "#f7d0ae", hair: place ? "#d3ad6a" : "#77492d" }), placed(moved(0, y, step % 2 ? 1.6 : 0), sized(step + place * 2 === 0 || step + place * 2 === 4 ? 1 : -1, 0.8, 0.8), spun(Math.PI)));
        toys.upright(0, 0, step % 2 ? 1 : 0, () => {
            for (const side of sides) loose.tube(painted(guild), [[side * 11, -64, 13], [side * 11, -46, 10], [side * 11, 46, 10], [side * 11, 64, 13]], 1.7, 7);
            for (let slat = 0; slat < 7; slat++) loose.box({ kind: "wood", colour: slat % 2 ? "#c69a66" : "#b5875a" }, 0, (slat - 3) * 8, 10, 23, 6.6, 2.2, 0.8);
            for (let ball = 0; ball < 13; ball++) {
                const isUpper = ball > 7;
                loose.ball({ ...cheese, colour: ["#efb034", "#e6a128", "#f4bf4c"][ball % 3] }, isUpper ? 0 : (ball % 2 ? 1 : -1) * 5.8, isUpper ? (ball - 10) * 9.6 : (Math.floor(ball / 2) - 1.5) * 12, isUpper ? 23 : 16, 5.7, 6.6, 4.6);
            }
        });
    },
});

export const bridgeSteps = 17;
const drawBridge = { long: 100, turn: 1.24 } as const;
export const bridgeToy = (step: number): Wanted => ({
    key: `polder bridge ${step}`,
    box: [266, 236, 62, -5],
    build: (toys) => {
        const { loose } = toys;
        const turn = (step / (bridgeSteps - 1)) * drawBridge.turn;
        const [arm, high] = [88, 76];
        toys.upright(0, 0, 0, () => {
            for (const side of sides) {
                loose.box(milky, 10, side * 24, -4, 7.4, 7.4, high + 4, 1.4);
                loose.box(barn, 10, side * 24, -3, 10, 10, 8, 1.6);
                loose.tube(milky, [[12, side * 24, high * 0.66], [34, side * 24, 1]], 2.3, 7);
                loose.tube(milky, [[10, side * 22, high * 0.66], [10, side * 10, high - 5]], 2, 7);
            }
            loose.box(milky, 10, 0, high - 7, 6.4, 58, 7, 1.4);
            loose.within(placed(moved(0, 0, 4), spun(turn, 1)), () => {
                for (const side of sides) {
                    loose.box(milky, -drawBridge.long / 2, side * 18.4, -3, drawBridge.long, 4, 7, 1.4);
                    loose.tube(milky, [[-3, side * 18.4, 17], [-drawBridge.long + 3, side * 18.4, 17]], 1.3, 6);
                    for (let post = 0; post < 5; post++) loose.box(milky, -4 - post * 23, side * 18.4, 2, 2.6, 2.6, 15, 0.8);
                }
                for (let board = 0; board < 15; board++) loose.box({ kind: "wood", colour: ["#a5784f", "#94693f", "#b38658"][(board * 2) % 3], along: 1 }, -3.6 - board * 6.6, 0, 0, 6, 34, 3, 0.8);
            });
            loose.within(placed(moved(10, 0, high + 3), spun(turn, 1)), () => {
                for (const side of sides) loose.box(milky, -18, side * 24, -3, 144, 6, 7, 1.8);
                loose.box(milky, -arm, 0, -2, 5, 50, 5, 1.4);
                loose.box(barn, 45, 0, -7, 17, 58, 15, 2.6);
                for (const x of [39, 51]) loose.box(iron, x, 0, -8, 2, 60, 17, 0.6);
            });
            for (const side of sides) loose.tube(iron, [[10 - Math.cos(turn) * arm, side * 22, high + 2 + Math.sin(turn) * arm], [-Math.cos(turn) * arm, side * 18.4, 8 + Math.sin(turn) * arm]], 0.8, 5);
        });
    },
});

const tulipBarge = (): Mould =>
    model("polder barge", (mould) => {
        const at = shelled(mould, painted("#3f7a66"), 156, 46, 13, { rise: 6, draft: 1, bow: 4, stern: 7, inner: "#8a6a48" });
        gunwale(mould, painted("#e8bf5c"), at, 1.8);
        mould.tube({ kind: "cotton", colour: "#dcebea" }, Array.from({ length: 21 }, (_, step): Vec => { const side = step / 10 - 1; const [x, y] = at(1 - Math.abs(side) * 0.5, Math.sign(side)); return [x + 2.4, y * 0.96, 0.4]; }), 1.3, 6);
        for (let bed = 0; bed < 4; bed++) {
            const x = 50 - bed * 25;
            mould.box({ kind: "wood", colour: bed % 2 ? "#b5875a" : "#c69a66" }, x, 0, 4, 23, bed ? 34 : 29, 9, 1);
            for (let tuft = 0; tuft < 8; tuft++) leaf(mould, x + (tuft % 2 ? 9 : -9), (tuft - 3.5) * 3.8, tuft * 2.1, 11, tuft % 3 ? "#7ba355" : "#648f4a");
        }
        mould.box(milky, -50, 0, 4, 21, 27, 24, 2);
        mould.box(barn, -50, 0, 27, 27, 33, 4, 1.8);
        for (const side of sides) mould.box({ kind: "glass", colour: "#5b7f96" }, -50, side * 13.4, 14, 13, 1.6, 8, 0.8);
        mould.box({ kind: "glass", colour: "#5b7f96" }, -39.4, 0, 14, 1.6, 18, 8, 0.8);
        mould.lathe(iron, -56, 7, 30, eased([[0, 0], [2.6, 0], [2.6, 10], [3.6, 11], [0, 12]], 0.6), 12);
        mould.tube({ kind: "wood", colour: "#a5723f" }, [[-74, 0, 12], [-78, 0, 42]], 1, 6);
        mould.sheet({ kind: "cloth", colour: "#ef8a34" }, 7, 5, (across, down) => [-78 - across * 17, 2.4 * Math.sin(across * 5), 41 - down * 11 - across * 2], 1);
    });
export const bargeTurn = Math.PI / 24;
export const bargeToy = (step: number): Wanted => ({
    key: `polder barge ${step}`,
    box: [214, 214, 8],
    build: (toys: Diorama) => {
        const turn = step * bargeTurn;
        toys.put(tulipBarge(), 0, 0, { turn, z: 0 });
        for (let flower = 0; flower < 56; flower++) {
            const [bed, across] = [Math.floor(flower / 14), ((flower % 14) + 0.5) / 7 - 1];
            const [along, aside] = [50 - bed * 25 + (flower % 2 ? 5 : -5) + 2 * luck(flower, 3), across * (bed ? 14.6 : 12.4)];
            const tone = ["#d8453c", "#f2bd3f", "#e8839c", "#8a5cae"][bed];
            toys.upright(Math.cos(turn) * along - Math.sin(turn) * aside, (Math.sin(turn) * along + Math.cos(turn) * aside) * toys.squash, 11.4 + 3 * luck(flower, 9), () => cup(toys.loose, 0, 0, 0, 4.2, 8, flower, 0.5, clay(tone), clay(mixed(tone, "#4a2f2a", 0.4))));
        }
        toys.put(person({ arms: "steer", head: "cap", hat: "#2f4a6b", shirt: "#4f7fa8", beard: "full", hair: "#c5beb4" }), Math.cos(turn) * -66, Math.sin(turn) * -66 * toys.squash, { size: 0.84, turn: turn - Math.PI / 2, z: 5 });
    },
});

const clothes = 8;
const washToy = (step: number): Wanted => ({
    key: `polder washing ${step}`,
    box: [150, 90],
    floats: true,
    build: (toys) => toys.facing(0, 0, 0, () => {
        const { loose } = toys;
        const hung = (x: number): Flat => [x, 7 * (1 - (x / 60) ** 2) - 24];
        loose.tube({ kind: "cotton", colour: "#d9cbb0" }, Array.from({ length: 17 }, (_, spot): Vec => [...hung(-60 + spot * 7.5), 0]), 0.7, 5);
        for (const [at, wide, long, colour] of [[-55, 27, 34, "#e8e0cf"], [-25, 13, 22, "#d8574a"], [-9, 19, 26, "#5f93bd"], [13, 11, 17, "#ef8a34"], [27, 28, 32, "#ece2cc"]] as const)
            loose.sheet({ kind: "cloth", colour }, 8, 8, (across, down) => {
                const [x, y] = hung(at + across * wide);
                const wave = Math.sin((step / clothes) * whole - down * 2.6 + across * 1.3 + at * 0.09);
                return [x + down * down * (6 + 3 * wave), y + down * long * (0.93 - 0.05 * wave), down * (5 + 6 * wave)];
            }, -1);
        for (const x of [-52, -31, -23, -14, -7, 8, 15, 22, 30, 52]) loose.box({ kind: "wood", colour: "#a5723f" }, hung(x)[0], hung(x)[1] + 1, -0.6, 1.8, 6, 3, 0.6);
    }),
});
export const washToys: readonly Wanted[] = Array.from({ length: clothes }, (_, step) => washToy(step));

export const boarded = ({ loose }: Diorama, loops: readonly (readonly Flat[])[], [near, far]: Flat, z: number, high: number): void => {
    const tones = ["#a97c50", "#9a6e45", "#b58a5c", "#a27348"];
    const bend = ([ax, ay]: Flat, [bx, by]: Flat, [cx, cy]: Flat) => (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    const isOuter = (before: Flat, at: Flat, after: Flat) => bend(before, at, after) > 0;
    for (const [ring, loop] of loops.entries()) {
        for (let place = 0; place < loop.length; place++) {
            const [before, from, to, after] = [-1, 0, 1, 2].map((step) => loop[(place + step + loop.length) % loop.length]);
            const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
            const [alongX, alongY] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
            const [start, end] = [isOuter(before, from, to) ? -far : near, long + (isOuter(from, to, after) ? far : -near)];
            const count = Math.max(1, Math.round((end - start) / 96));
            const cut = (board: number) => start + ((end - start) * (board + (board % count ? 0.6 * (luck(place + ring * 7, board) - 0.5) : 0))) / count;
            loose.within(placed(moved(...from, z), spun(Math.atan2(alongY, alongX))), () => {
                for (let board = 0; board < count; board++) {
                    const [left, right, tone] = [cut(board) + 0.7, cut(board + 1) - 0.7, luck(place * 3 + ring, board + 5) * 3.99];
                    const lift = Math.abs(alongY) * 0.7 + luck(board, place) * 0.8;
                    for (const [up, thick, inset] of [[high * 0.52, high * 0.48, 0], [0, high * 0.49, 1.4]]) loose.box({ kind: "wood", colour: tones[Math.floor(tone + up) % tones.length], along: Math.abs(alongX) > 0.5 ? 0 : 1 }, (left + right) / 2, -(near + far) / 2, up + lift, right - left, far - near - inset, thick, 2.2);
                    if (board || isOuter(before, from, to)) loose.post({ kind: "wood", colour: tones[Math.floor(tone + 1) % tones.length], along: 2 }, board ? left : 4 - far, 2.6 - far, -6, 4.6, high + 9.4 + 2 * luck(board, place + 9), 1.8);
                }
            });
        }
    }
};

const clinker = (): Mould => model("polder clinker", (mould) => mould.box({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, -2.6, 15.6, 7.6, 3.2, 1));
export const coping = (): Mould => model("polder coping", (mould) => {
    mould.box({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, -4, 22.6, 13, 6.6, 1.8);
    for (let row = 0; row < 3; row++) for (const x of row % 2 ? [-5.7, 5.7] : [0]) mould.box({ kind: "stone", colour: "#a2604b" }, x, 0.6, -21 + row * 5.7, row % 2 ? 10.8 : 22.2, 11, 5.2, 0.9);
});
export const layBricks = (toys: Diorama, left: number, high: number, right: number, down: number, isIn: (x: number, y: number) => boolean, tones: readonly string[]): void => {
    for (let row = 0; high + row * 8.4 < down; row++)
        for (let x = left + (row % 2) * 8.2; x < right; x += 16.4) {
            const y = high + row * 8.4;
            if (isIn(x - 6, y) && isIn(x + 7, y)) toys.copy(clinker(), moved(x, y, 0.5 * luck(x, row)), tones[Math.floor(luck(row * 1.7, x * 0.31) * tones.length * 0.999)]);
        }
};

const turfs = [["#5b8f4c", "#4f8344"], ["#8f7232", "#86692c"], ["#6f8a4e", "#657f46"], ["#5b8a5c", "#517f54"], ["#64904c", "#5a8545"]];
const cropped: readonly ((mould: Mould, toys: Diorama, seed: number) => void)[] = [
    (_, toys, seed) => {
        for (let blade = 0; blade < 6; blade++) toys.put(tuft(), 46 * (luck(seed, blade) - 0.5), 6 + 40 * (luck(blade, seed + 2) - 0.5), { size: 0.7 + 0.5 * luck(blade, seed), z: 9, turn: blade, tint: blade % 2 ? "#6da24c" : "#5a9446" });
        if (seed !== 1 && seed !== 4) return;
        for (const [x, y, size] of seed === 1 ? [[-8, 2, 1], [7, 14, 0.8]] : [[12, 0, 0.9]]) {
            for (let petal = 0; petal < 6; petal++) toys.loose.ball(clay("#efe6d2"), x + Math.cos((petal / 6) * whole) * 4 * size, y + Math.sin((petal / 6) * whole) * 4 * size, 13, 2.4 * size, 2.2 * size, 1.2);
            toys.loose.ball(clay("#eeb43c"), x, y, 13.8, 2.3 * size, 2.3 * size, 1.6);
        }
    },
    (mould, _, seed) => {
        for (let stalk = 0; stalk < 25; stalk++) {
            const [x, y, high] = [(stalk % 5) * 10.6 - 25 + 5 * luck(seed, stalk), Math.floor(stalk / 5) * 8.4 - 5 + 5 * luck(stalk, seed), 9 + 6 * luck(stalk, seed + 6)];
            mould.tube(clay("#b78f3c"), [[x, y, 8], [x + 1, y, 9 + high]], 0.8, 4);
            mould.tube(clay(["#f0cd74", "#e4bb58", "#eac566"][stalk % 3]), [[x + 1, y, 7 + high], [x + 2, y, 13 + high], [x + 4, y, 19 + high]], (share) => 0.6 + 2.6 * Math.sin((0.1 + 0.85 * share) * Math.PI), 6);
        }
    },
    (mould, _, seed) => {
        const back = seed % 2 ? 2 : 3;
        for (let bunch = 0; bunch < 5; bunch++) {
            const isBack = bunch < back;
            const [x, y] = [((isBack ? bunch : bunch - back) - ((isBack ? back : 5 - back) - 1) / 2) * 19 - 2 + 5 * luck(seed, bunch), (isBack ? 1 : 18) + 5 * luck(bunch, seed)];
            for (let stem = 0; stem < 9; stem++) {
                const [turn, out, high] = [stem * 2.4 + seed, 2 + 6 * Math.sqrt(stem / 9), 14 + 5 * luck(stem, bunch + seed) - stem * 0.3];
                const [atX, atY] = [x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.7];
                mould.tube(clay("#7f9a5c"), [[x + Math.cos(turn) * 2, y, 8], [atX, atY, 9 + high * 0.5]], 0.6, 4);
                mould.tube(clay(stem % 3 ? "#8d72c4" : "#a48bd6"), [[atX, atY, 8 + high * 0.45], [atX + Math.cos(turn), atY, 10 + high]], (share) => 2.3 - 1.5 * share, 5);
            }
        }
    },
    (_, toys, seed) => toys.put(cabbage(seed + 1), 0, 5, { size: 3.1 + 0.3 * luck(seed, 1), z: 8, turn: seed, tint: ["#7fb46a", "#8fbf78", "#73a968"][seed % 3] }),
    (mould, _, seed) => {
        const back = seed % 2 ? 3 : 4;
        for (let flower = 0; flower < 7; flower++) {
            const isBack = flower < back;
            const [x, y, high] = [((isBack ? flower : flower - back) - ((isBack ? back : 7 - back) - 1) / 2) * 14.6 + 3 * (luck(seed, flower) - 0.5), (isBack ? 4 : 22) + 4 * (luck(flower, seed) - 0.5), 9 + 3 * luck(seed + 2, flower)];
            mould.tube(clay("#8db556"), [[x, y, 8], [x, y, 9 + high]], 1, 5);
            for (const side of [-1, 1]) leaf(mould, x, y, 1.5 + side * (0.9 + 0.4 * luck(flower, seed)), 14, flower % 2 ? "#8fbb5e" : "#7fae52");
            cup(mould, x, y - 0.6, 8 + high, 5.6, 10, flower + seed, 0.45, clay(["#e0829a", "#d9718c", "#e896aa"][(flower + seed) % 3]), clay("#a4566a"));
        }
    },
];
export const turfSorts = 6;
export const turfToy = (crop: number, sort: number): Wanted => ({
    key: `polder turf ${crop} ${sort}`,
    box: [104, 104, 8],
    build: (toys) => {
        const { loose } = toys;
        const tone = turfs[crop][sort % 2];
        toys.blades = 5;
        loose.slab({ kind: "sand", colour: "#5d4431" }, [oblong(-30, -30, 30, 30, 13)], -2, 9, 2);
        loose.slab({ kind: crop ? "felt" : "grass", colour: tone }, [oblong(-31, -31, 31, 31, 14)], 4, 6, 3);
        cropped[crop](loose, toys, sort);
    },
});

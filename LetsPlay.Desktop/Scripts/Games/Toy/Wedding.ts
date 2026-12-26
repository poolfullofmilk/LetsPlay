import { clamp } from "../Geometry.ts";
import { spokedWheel } from "./CityPark.ts";
import { bone, egg, limb, mixed, sculpt } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { candled, cup, dish } from "./Indoors.ts";
import { blend, colourOf } from "./Isle.ts";
import { barrel } from "./IsleModels.ts";
import { cake } from "./Kitchen.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { blossom, car, heaped, softly } from "./Outdoors.ts";
import { brass, every, luck, skin, whole } from "./Props.ts";
import { rise } from "./Stage.ts";
import { strawBale } from "./Sumo.ts";
import { lettered } from "./WestLand.ts";

const petals = ["#c9747c", "#e3c9a2", "#b9566a", "#d9a08e", "#8f7fae"];
const icing = skin("clay", "#e9dcc2");
const leaf = skin("foliage", "#5d8148");

export const posy = (variant: number): Mould =>
    model(`wedding posy${variant % 3}`, (mould) => {
        mould.lathe(skin("glass", "#a9bfc0"), 0, 0, 0, eased([[0, 0], [6, 0], [7, 5], [5.4, 11], [0, 11]], [0, 1.4, 3, 1, 0]), 22);
        for (let place = 0; place < 7; place++) mould.ball(leaf, Math.cos(place * 0.9) * 9, Math.sin(place * 0.9) * 8, 11 + (place % 3), 5.4, 3.6, 2.4);
        for (let place = 0; place < 8; place++) {
            const far = place ? 6.6 : 0;
            blossom(mould, skin("clay", petals[(place + variant * 2) % petals.length]), Math.cos(place * 0.9 + variant) * far, Math.sin(place * 0.9 + variant) * far * 0.9, 15 + (place ? 0 : 3.4), 4.4 + (place % 2));
        }
    });

export const clothed = (mould: Mould, x: number, y: number, wide: number, deep: number, high: number, tone: string, hem: string, seed: number, lift: (along: number) => number = () => 0): void => {
    const [halfX, halfY] = [wide / 2 - 4.6, deep / 2 - 4.6];
    const edge = softly([[-halfX, -halfY], [halfX, -halfY], [halfX, halfY], [-halfX, halfY]], 8, true);
    mould.slab(skin("cloth", tone), [edge.map(([atX, atY]): Flat => [x + atX, y + atY])], high - 5, 5, 3, 3);
    const round = [...edge, edge[0]];
    const fars = round.reduce<number[]>((sums, spot, place) => [...sums, place ? sums[place - 1] + Math.hypot(spot[0] - round[place - 1][0], spot[1] - round[place - 1][1]) : 0], []);
    const long = fars.at(-1)!;
    const folds = Math.round(long / 19);
    const spotOf = (across: number, fall: number): Vec => {
        const far = across * long;
        const place = Math.max(1, fars.findIndex((sum) => sum >= far - 0.001));
        const [from, to] = [round[place - 1], round[place]];
        const [span, share] = [fars[place] - fars[place - 1] || 1, (far - fars[place - 1]) / (fars[place] - fars[place - 1] || 1)];
        const [wayX, wayY] = [(to[0] - from[0]) / span, (to[1] - from[1]) / span];
        const out = 0.6 + fall * (2 + 2 * Math.sin(across * whole * folds + 1.4 * Math.sin(across * whole * 5 + seed)));
        const [atX, atY] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
        const raised = atY > halfY - 1 ? lift(atX) : 0;
        return [x + atX + wayY * out, y + atY - wayX * out, (high - 2) * (1 - fall * (1 - raised))];
    };
    const columns = Math.round(long / 3);
    mould.sheet(skin("cloth", tone), columns + 1, 6, (across, down) => spotOf(across, down), -1);
    mould.tube(skin("cloth", hem), every(columns + 1, (step) => { const [atX, atY, up] = spotOf(step / columns, 1); return [atX, atY, up + 1.4]; }), 1.3, 5);
};

export const tableHigh = 26;
export const candlesOf = (left: number, top: number, wide: number, tall: number, seed: number): Vec[] => [-1, 1].map((side): Vec => {
    const along = side * Math.max(wide, tall) * (0.18 + 0.1 * luck(seed, 51 + side));
    const [x, y] = [left + wide / 2, top + (tall + rise * tableHigh) / 2];
    return [wide > tall ? x + along : x, wide > tall ? y : y + along, 12 + 5 * luck(seed, 53 + side)];
});
export const feastTable = (toys: Diorama, left: number, top: number, wide: number, tall: number, tone: string, other: string, seed: number): void => {
    const { loose } = toys;
    const [x, y, deep] = [left + wide / 2, top + (tall + rise * tableHigh) / 2, tall - rise * tableHigh];
    const isLong = wide > tall;
    const at = (along: number, aside: number): Flat => (isLong ? [x + along, y + aside] : [x + aside, y + along]);
    const [long, half] = isLong ? [wide, deep / 2] : [deep, wide / 2];
    clothed(loose, x, y - 2.3, wide, deep + 4.6, tableHigh, tone, "#d8c7a4", seed);
    loose.box(skin("cloth", "#d6c5a2"), x, y, tableHigh - 0.4, isLong ? long - 14 : 21, isLong ? 19 : long - 14, 1, 0.4);
    for (let place = 0; place < 6; place++) {
        const [along, side] = [(Math.floor(place / 2) - 1) * (long * 0.3) + 8 * (luck(seed, place) - 0.5), place % 2 ? 1 : -1];
        const turn = (isLong ? 0 : Math.PI / 2) + (side < 0 ? Math.PI : 0) + 0.3 * (luck(seed, place + 9) - 0.5);
        const [plateX, plateY] = at(along, side * (half - 15.4));
        const meal = [13, 9, 0, 7, 8, 13, 6, 0, 10][Math.floor(luck(seed + 3, place) * 9)];
        toys.put(dish(meal), plateX, plateY, { z: tableHigh, size: 0.86, turn, tint: "#ded2ba" });
        const [glassX, glassY] = at(along + 17 * side, side * (half - 23));
        if (luck(seed, place + 20) < 0.8) toys.put(cup(3), glassX, glassY, { z: tableHigh + 0.6, size: 0.86, tint: luck(seed, place) < 0.5 ? "#8f3040" : "#d9b661" });
        const [knifeX, knifeY] = at(along + 13.6, side * (half - 13));
        const [forkX, forkY] = at(along - 13.6, side * (half - 13));
        for (const [atX, atY] of [[knifeX, knifeY], [forkX, forkY]]) loose.within(placed(moved(atX, atY, tableHigh), spun(turn)), () => loose.box(skin("metal", "#c9c2b4"), 0, 0, 0, 1.6, 13, 0.9, 0.4));
        if (luck(seed, place + 30) < 0.6) loose.within(placed(moved(...at(along - 20, side * (half - 13)), tableHigh), spun(turn + 0.5)), () => loose.slab(skin("cloth", other), [[[-4.6, 5], [4.6, 5], [0, -5]]], 0, 1.8, 0.8));
    }
    toys.put(posy(seed), ...at((luck(seed, 50) - 0.5) * 20, 0), { z: tableHigh, size: 0.95 });
    for (const [candleX, candleY, high] of candlesOf(left, top, wide, tall, seed)) candled(loose, candleX, candleY, tableHigh + 0.4, high, true, 1.7);
    toys.light([x, y, tableHigh + 46], 190, "#ffb865", 0.5);
};

export const tieredCake = (): Mould =>
    model("wedding cake", (mould) => {
        mould.lathe(brass, 0, 0, 0, eased([[0, 0], [18, 0], [12, 3], [12, 7], [41, 9], [42, 11], [0, 11]], [0, 1, 2, 2, 1, 0.6, 0]), 48);
        const tiers = [[37, 15], [30, 14], [23, 13], [16, 12], [9.6, 11]] as const;
        tiers.reduce((low, [reach, high], tier) => {
            mould.lathe(icing, 0, 0, low, eased([[0, 0], [reach, 0], [reach, high], [0, high]], [0, 0.8, 3, 0]), 48);
            const count = Math.round(reach * 0.8);
            for (let pearl = 0; pearl < count; pearl++) {
                const turn = (pearl / count) * whole;
                mould.ball(skin("clay", tier % 2 ? "#b9707a" : "#cfa562"), Math.cos(turn) * (reach + 0.6), Math.sin(turn) * (reach + 0.6), low + 1.6, 1.8, 1.8, 1.8);
                mould.ball(icing, Math.cos(turn) * (reach - 0.4), Math.sin(turn) * (reach - 0.4), low + high - 3.4 - 2 * Math.abs(Math.sin(turn * 4)), 1.9, 1.9, 2.4);
            }
            for (let bud = 0; bud < 4; bud++) {
                const turn = 0.5 + tier * 0.9 + bud * 0.34;
                mould.ball(leaf, Math.cos(turn + 0.1) * (reach - 1), Math.sin(turn + 0.1) * (reach - 1), low + high + 0.6, 4, 3, 1.6);
                blossom(mould, skin("clay", petals[(bud + tier) % 3]), Math.cos(turn) * (reach - 2.4), Math.sin(turn) * (reach - 2.4), low + high + 2, 3.8);
            }
            return low + high;
        }, 11);
        for (const [x, tone, high] of [[-3.4, "#2f2b30", 10], [3.4, "#efe4cf", 9]] as const) { mould.lathe(skin("clay", tone), x, 0, 76, eased([[0, 0], [x > 0 ? 4 : 2.4, 0], [1.6, high * 0.7], [0, high * 0.7]], [0, 0.6, 1, 0]), 14); mould.ball(skin("clay", "#e0b08c"), x, 0, 76 + high, 2.1); }
    });

export const hayCart = (long: number): Mould =>
    model(`wedding cart${long}`, (mould) => {
        const board = (tone: string): Skin => ({ kind: "wood", colour: tone });
        for (const x of [-long * 0.32, long * 0.32]) for (const y of [-19, 21]) spokedWheel(mould, x, y, 19, board(y > 0 ? "#a5513c" : "#7d3f31"), 10);
        for (const x of [-long * 0.32, long * 0.32]) mould.box(board("#6b4a31"), x, 0, 17, 6, 44, 5, 1.4);
        for (let plank = 0; plank < 5; plank++) mould.box(board(["#a97e50", "#96704a", "#b08656"][plank % 3]), 0, (plank - 2) * 8.4, 24, long, 8, 4, 0.9);
        for (const up of [31, 41]) mould.box(board("#4f7a72"), 0, -20, up, long, 2.8, 6, 1);
        for (let post = 0; post < 7; post++) mould.box(board("#40655f"), (post / 6 - 0.5) * (long - 6), -21.6, 24, 4, 3, 26, 1);
        mould.box(board("#4f7a72"), 0, 20.6, 22.6, long + 4, 3, 6, 1.2);
        for (let wisp = 0; wisp < 100; wisp++) {
            const [x, y, turn] = [(luck(wisp, 1) - 0.5) * (long - 8), 22 * luck(wisp, 2) ** 0.4, luck(wisp, 3) * whole];
            const hang = y > 19 ? 7 * luck(wisp, 5) : 0;
            mould.tube(skin("cloth", ["#c79f48", "#b78e3c", "#d3b062"][wisp % 3]), [[x, y, 28.6 + 2 * luck(wisp, 4)], [x + Math.cos(turn) * 7, y + Math.abs(Math.sin(turn)) * 4, 29.4 + 2 * luck(wisp, 6) - hang]], 0.7, 4);
        }
    });

export const barrelBar = (long: number): Mould =>
    model(`wedding bar${long}`, (mould) => {
        for (let step = 0; step < 3; step++) mould.within(placed(moved((step - 1) * long * 0.36, 1 + (step % 2) * 3, 0), spun(step * 1.9)), () => mould.lathe({ kind: "wood", colour: ["#8f5f3a", "#a06d43", "#87573a"][step], along: 2 }, 0, 0, 0, eased([[0, 0], [15, 0], [19, 20], [15, 40], [0, 40]], [0, 1.4, 16, 1.4, 0]), 30));
        for (let step = 0; step < 3; step++) for (const [up, reach] of [[7, 17.4], [33, 17.4]]) mould.lathe(skin("metal", "#5f564e"), (step - 1) * long * 0.36, 1 + (step % 2) * 3, up, eased([[reach - 1, -2], [reach + 0.7, 0], [reach - 1, 2]], 0.6), 30);
        for (const [y, tone] of [[-11, "#8a6040"], [2, "#9d6f49"], [15, "#8f6543"]] as const) mould.box(skin("wood", tone), 0, y, 40, long, 12.4, 5, 1.4);
    });

export const cannedCar = (toys: Diorama, x: number, y: number, size: number, paint: string): void => {
    const { loose } = toys;
    toys.put(car(4), x, y, { size, tint: paint, other: "#3a3338" });
    const on = (along: number, out: number, up: number): Vec => [x + along * size, y + out * size, up * size * toys.squash];
    for (const side of [-1, 1]) loose.tube(skin("cloth", "#e0d2b4"), [on(52, side * 3, 37), on(30, side * 13, 37.4), on(12, side * 16, 38)], 1.6, 6);
    loose.within(moved(...on(-54, 4, 24)), () => heaped(loose, petals, 0, 0, 0, 9, 8, 5, 11, 2));
    for (const [place, [along, out, turn]] of ([[-76, 12, 0.6], [-92, 22, 2.1], [-84, 30, -0.4], [-104, 13, 1.3], [-70, 27, 2.8]] as const).entries()) {
        const [canX, canY] = on(along, out, 0);
        loose.tube(skin("cloth", "#a08a68"), [on(-53, 10 + place * 2, 12), [(canX + on(-53, 0, 0)[0]) / 2, (canY + on(0, 14, 0)[1]) / 2, 2], [canX, canY, 3]], 0.7, 4);
        loose.within(placed(moved(canX, canY, 5.4), spun(turn), spun(Math.PI / 2, 1)), () => {
            loose.lathe(skin("metal", "#c3bcae"), 0, 0, -8, eased([[0, 0], [5.4, 0], [5.4, 16], [4.6, 16], [4.4, 5], [0, 5]], [0, 0.6, 0.6, 0.4, 0.4, 0]), 20);
            loose.lathe(skin("paper", ["#b5523f", "#4f7390", "#c99b3f", "#5d8148"][place % 4]), 0, 0, -5, eased([[5.5, 0], [5.8, 0], [5.8, 10], [5.5, 10]], 0.2), 20);
        });
    }
    toys.facing(x - 14 * size, y + 22 * size, 21 * size * toys.squash, () => {
        loose.box(skin("wood", "#e0d2b4"), 0, 0, 0, 74, 19, 3, 2);
        loose.within(moved(0, 0, 3), () => lettered(loose, skin("clay", "#9c3f4c"), "JUST WED", 0, 0, 8.6, 1.1));
    });
};

const cream = skin("clay", "#e8dabd");
export const creamPie = (mould: Mould, colour: string): void => {
    mould.lathe(skin("clay", colour), 0, 0, 0, eased([[0, 0], [14, 0], [18, 5], [19.6, 6], [18, 7.4], [14, 4]], [0, 1.4, 1, 0.9, 0.9, 0]), 44);
    for (let crimp = 0; crimp < 22; crimp++) mould.ball(skin("clay", "#c98f4a"), Math.cos((crimp / 22) * whole) * 15.4, Math.sin((crimp / 22) * whole) * 15.4, 6.6, 2.9, 2.9, 2.6);
    mould.tube(cream, every(64, (step): Vec => { const share = step / 63; const reach = 10.6 * (1 - share) ** 0.8; return [Math.cos(share * 18) * reach, Math.sin(share * 18) * reach, 8 + 7 * share]; }), (share) => 4.4 - 2 * share, 9);
    mould.ball(skin("clay", colour), 0, 0, 17, 3.6, 3.6, 3.4);
};

const custard = "#e5d3a9";
const crusts = ["#c98f4a", "#b97f3e"].map((colour) => skin("clay", colour));
const splashed = (mould: Mould, colour: string, seed: number, reach: number, count: number, cell: number, stout = 1): void => {
    const part = reach / 36;
    const wayOf = (place: number, more: number): [x: number, y: number] => { const turn = ((place + 0.8 * luck(seed, place + more)) / count) * whole; return [Math.cos(turn), Math.sin(turn)]; };
    const jam = skin("clay", mixed(colour, "#7a4636", 0.24));
    const fingers = every(count, (finger) => {
        const [[x, y], long, drop] = [wayOf(finger, 0), reach * (0.62 + 0.34 * luck(seed, finger + 20) ** 1.3), part * stout * (1.7 + 2 * luck(seed, finger + 40))];
        const far = long + (5 + 3 * luck(seed, finger)) * part;
        if (finger % 3) mould.ball(jam, x * far, y * far, 0, drop * 0.6, drop * 0.6, drop * 0.45);
        return [bone([x * reach * 0.44, y * reach * 0.44, 0], [x * long, y * long, 0], 3.4 * part * stout, drop * 0.6, 2.4 * part), egg(x * long, y * long, 0, drop * 1.2, drop * 1.2, drop * 0.8, 1.6 * part)];
    });
    sculpt(mould, jam, cell, [egg(0, 0, 0, reach * 0.56, reach * 0.52, 2.4 * part, 3 * part), ...fingers.flat()]);
    const lobes = every(count, (lobe) => {
        const [[x, y], far, wide] = [wayOf(lobe, 60), reach * (0.34 + 0.18 * luck(seed, lobe + 70)), reach * (0.085 + 0.07 * luck(seed, lobe + 80)) * Math.sqrt(stout)];
        return [bone([x * reach * 0.2, y * reach * 0.2, 2 * part], [x * far, y * far, 1.6 * part], wide * 0.9, wide, 2.6 * part), ...(lobe % 4 ? [] : [egg(x * reach * 0.68, y * reach * 0.68, 0.6 * part, wide * 0.5, wide * 0.5, 1.8 * part, 3 * part)])];
    });
    const curl = every(16, (step): Vec => { const [share, far] = [step / 15, 8.4 * part * (1 - step / 15) ** 0.8]; return [Math.cos(share * 11 + seed) * far - part, Math.sin(share * 11 + seed) * far - part, part * (4 + 5.4 * share)]; });
    const [cream, ripple] = [colourOf(custard), colourOf(mixed(colour, custard, 0.2))];
    sculpt(mould, skin("clay", custard), cell, [egg(-part, -part, 1.6 * part, reach * 0.36, reach * 0.33, 4.4 * part, 3 * part), egg(-part, -part, 4.6 * part, 6 * part, 6 * part, 3 * part, 2 * part), ...lobes.flat(), ...limb(curl, 2.7 * part, 1.4 * part, 1.2 * part)], [], (x, y) => {
        const far = Math.hypot(x, y) / part;
        return blend(cream, ripple, clamp((Math.sin(Math.atan2(y, x) * 2 - far * 0.34 + seed * 2) - 0.7) * 5, 0, 1) * clamp((far - 5) / 4, 0, 1));
    });
};
const crumbled = (mould: Mould, seed: number, count: number, reach: number, size: number): void => {
    for (let crumb = 0; crumb < count; crumb++) {
        const [turn, far] = [luck(seed, crumb + 100) * whole, reach * (0.25 + 0.7 * luck(seed, crumb + 110) ** 0.8)];
        mould.within(placed(moved(Math.cos(turn) * far, Math.sin(turn) * far, size * (far < reach * 0.5 ? 1.7 : 0.3)), spun(luck(seed, crumb) * 6), spun(0.5, 1)), () => mould.box(crusts[crumb % 2], 0, 0, 0, size * 1.6, size, size * 0.8, size * 0.26));
    }
};
export const pieSplat = (mould: Mould, colour: string, seed: number): void => {
    splashed(mould, colour, seed, 36, 9 + (seed % 3), 2);
    crumbled(mould, seed, 6, 30, 2.7);
    const turn = luck(seed, 7) * whole;
    for (let crimp = 0; crimp < 5; crimp++) mould.ball(crusts[0], Math.cos(turn + crimp * 0.26) * 15 + 3 * Math.cos(turn), Math.sin(turn + crimp * 0.26) * 15 + 3 * Math.sin(turn), 4.6, 3, 3, 2.4);
};
export const cakeSplat = (mould: Mould, colour: string): void => {
    splashed(mould, colour, 4, 130, 17, 4.4, 0.72);
    crumbled(mould, 4, 34, 118, 5);
    for (const [x, y, turn, tipped, wide] of [[-34, -26, 0.5, 0.3, 34], [30, -38, 2.2, -0.4, 28], [46, 18, -0.7, 0.5, 32], [-10, 40, 1.2, -0.3, 30], [-56, 22, 2.7, 0.34, 24], [72, -20, 1.7, 0.6, 18], [-20, -68, 0.9, 0.5, 20]] as const)
        mould.within(placed(moved(x, y, 13), spun(turn), spun(tipped, 1), spun(tipped * 0.6, 0)), () => {
            for (const [up, high, tone, more] of [[-8, 7, "#c98a4e", 0], [-1.4, 3, "#efe0bf", 1], [1.4, 6, "#c98a4e", 0], [7, 4, "#d98a92", 1.6]] as const) mould.box(skin("clay", tone), 0, 0, up, wide + more, wide * 0.74 + more, high, high * 0.44);
        });
    for (const [x, y, z] of [[-12, -30, 27], [20, 14, 25], [-44, 48, 6], [62, 44, 5], [84, 4, 4], [-78, -14, 5], [22, -76, 5], [-6, 78, 5]] as const) {
        mould.ball(skin("enamel", "#c43340"), x, y, z, 6.2);
        mould.tube(leaf, [[x, y, z + 5], [x + 3, y - 1, z + 11]], 0.9, 5);
    }
    for (const [x, y, turn] of [[-62, -48, 0.6], [56, 66, 2.5], [30, -58, -0.5]] as const)
        mould.within(placed(moved(x, y, 7), spun(turn), spun(Math.PI / 2, 1)), () => { for (let band = 0; band < 5; band++) mould.lathe(skin("clay", band % 2 ? "#e8dabd" : "#7fa7c4"), 0, 0, band * 5 - 12, eased([[0, 0], [2.6, 0], [2.6, 5], [0, 5]], 0.2), 12); });
};

export const cakeTrolley = (toys: Diorama): void => {
    const { loose } = toys;
    for (const x of [-27, 27]) for (const y of [-12, 12]) {
        loose.tube(brass, [[x, y, 5], [x, y, 40]], 1.5, 8);
        loose.within(placed(moved(x, y + 1.4, 5), spun(-Math.PI / 2, 0)), () => loose.lathe(skin("clay", "#3a3338"), 0, 0, -1.4, eased([[0, 0], [5, 0], [5, 2.8], [0, 2.8]], 0.8), 18));
    }
    for (const up of [13, 34]) { loose.box(skin("wood", "#9b6a44"), 0, 0, up, 62, 32, 3, 1.4); loose.tube(brass, softly([[-31, -16], [31, -16], [31, 16], [-31, 16]], 4, true).map(([x, y]): Vec => [x, y, up + 5]), 1, 6); }
    for (const x of [-15, 0, 15]) toys.put(dish(8), x, 1, { z: 16, size: 0.6 });
    toys.put(cake(), 0, 0, { z: 37, size: 0.82 });
};

export const strawSeat = (toys: Diorama, x: number, y: number, z: number, size: number, turn: number): void => toys.put(strawBale(), x, y, { z, size, turn, tint: mixed("#c79f48", "#b98f42", luck(x, y)) });
export const keg = (toys: Diorama, x: number, y: number, z: number, size: number): void => {
    const { loose } = toys;
    toys.copy(barrel(), placed(moved(x, y, z + 6.8 * size), spun(-Math.PI / 2, 0), sized(size), moved(0, 0, -8)));
    loose.tube(brass, [[x, y + 7 * size, z + 5], [x, y + 11 * size, z + 5], [x, y + 11 * size, z + 1]], 1.4, 6);
};

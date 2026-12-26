import { seeded } from "../Random.ts";
import { clay, egg, gloss, limb, pupil, sculpt, sides } from "./Clay.ts";
import { flatToy } from "./Front.ts";
import { blend, colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { facade, formed, luck, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

const paints = { gold: "#d59a33", lapis: "#2c5590", coral: "#a5432e", nile: "#2f8875", linen: "#dcc596", night: "#352f3d", cedar: "#7c4430" } as const;
export const gilded = gloss(paints.gold);
export const lapis = gloss(paints.lapis);
const coral = gloss(paints.coral);
const nile = gloss(paints.nile);
const linen = clay(paints.linen);
const [night, cedar] = [gloss(paints.night), clay(paints.cedar)];
const tones = { gold: colourOf(paints.gold), lapis: colourOf(paints.lapis), coral: colourOf(paints.coral), nile: colourOf(paints.nile), linen: colourOf(paints.linen) };

const read = (points: readonly Flat[], at: number): number => {
    const next = Math.max(1, points.findIndex(([x]) => x >= at));
    const [[fromX, from], [toX, to]] = [points[next - 1], points[next]];
    const share = Math.min(1, Math.max(0, (at - fromX) / (toX - fromX)));
    return from + (to - from) * share * share * (3 - 2 * share);
};
const ring = (mould: Mould, skin: Skin, x: number, y: number, z: number, reach: number, thick: number, tilt = 0, count = 24): void =>
    mould.within(placed(moved(x, y, z), spun(tilt, 1)), () => mould.tube(skin, Array.from({ length: count + 1 }, (_, step): Vec => [Math.cos((step / count) * whole) * reach, Math.sin((step / count) * whole) * reach, 0]), thick, 8));

const coffinLong = 214;
const tabled = (points: readonly Flat[]): ((share: number) => number) => {
    const table = Float64Array.from({ length: 402 }, (_, at) => read(points, Math.min(1, at / 400)));
    return (share) => { const at = Math.max(0, share) * 400; const place = Math.floor(at); return table[place] + (table[place + 1] - table[place]) * (at - place); };
};
const [broadOf, topOf] = [tabled([[0, 22], [0.13, 25], [0.22, 22.5], [0.34, 38], [0.46, 37], [0.72, 27], [0.87, 22], [1, 24]]), tabled([[0, 13], [0.12, 22], [0.24, 17], [0.38, 24], [0.55, 21], [0.78, 13], [0.88, 15], [0.95, 26], [1, 21]])];
const halfOf = (share: number): number => {
    const far = 1 - Math.min(1, share / 0.1, (1 - share) / 0.04);
    return broadOf(share) * Math.sqrt(Math.max(0, 1 - far * far));
};
const coffinLoop = (grown: number): Flat[] => {
    const side = (way: number): Flat[] => Array.from({ length: 40 }, (_, step) => {
        const share = (1 - Math.cos((Math.PI * (step + 0.5)) / 40)) / 2;
        return [way * halfOf(share) * (1 + grown / 38), (share - 0.5) * (coffinLong + grown * 2)];
    });
    return [...side(1), ...side(-1).reverse()];
};
const onLid = (across: number, y: number): Vec => {
    const share = Math.min(0.995, Math.max(0.005, y / coffinLong + 0.5));
    return [across * halfOf(share), y, 4.6 + topOf(share) * Math.max(0, 1 - Math.abs(across) ** 2.5) ** 0.6];
};
export const kingsCoffin = (): Mould => model("tomb coffin", (mould) => {
    mould.slab(lapis, [coffinLoop(2.5), coffinLoop(-5)], -2, 28, 1.6);
    mould.slab(gilded, [coffinLoop(3.4), coffinLoop(-2)], 21, 7, 2);
    mould.slab(clay("#2c1f1d"), [coffinLoop(-3)], 0, 4, 1);
    mould.within(placed(moved(-10, 1, 27), spun(0.08), spun(-0.05, 1)), () => {
        mould.slab(gilded, [coffinLoop(1.6)], 0, 5, 2);
        formed(mould, "enamel", 32, 70, (across, share) => { const [x, y, z] = onLid(1 - across * 2, (share - 0.5) * coffinLong); return [x, y, z - 0.6]; }, () => tones.gold, false);
        const line = (skin: Skin, y: number, bend: number, thick: number) => mould.tube(skin, Array.from({ length: 19 }, (_, step): Vec => { const across = (step / 9 - 1) * 0.985; return onLid(across, y + bend * across * across); }), thick, 7);
        for (let fold = 0; fold < 8; fold++) line(lapis, -100 + fold * 7.6, 6, 1.9);
        for (let band = 0; band < 5; band++) mould.tube([lapis, coral, lapis, nile, coral][band], Array.from({ length: 21 }, (_, step): Vec => { const turn = (step / 20) * Math.PI; const y = -54 + Math.sin(turn) * (12 + band * 6.6); return onLid(Math.max(-0.985, Math.min(0.985, (Math.cos(turn) * (17 + band * 6.6)) / halfOf(y / coffinLong + 0.5))), y); }), 2.3, 7);
        for (let feather = 0; feather < 8; feather++) line([lapis, coral, nile][feather % 3], 6 + feather * 6.4, 13 - feather, 2.1);
        for (const y of [64, 75, 86, 98]) line(lapis, y, 2, 2.2);
        for (let sign = 0; sign < 5; sign++) { const [x, y, z] = onLid(0, 62 + sign * 7.4); mould.box(linen, x, y, z - 1, 9, 6.6, 1.8, 0.7); mould.box(pupil, x + (sign % 2) - 0.5, y, z + 0.6, 5 - (sign % 3), 2.2, 0.8, 0.4); }
        const gold = gloss("#e2a945");
        mould.ball(gold, 0, -78, 25, 15.4, 18, 11.5);
        mould.ball(gold, 0, -74, 35, 2.2, 4.8, 3.2);
        for (const side of sides) {
            mould.ball(gold, side * 15.4, -77, 26, 2.6, 4.6, 3.6);
            mould.ball(gloss("#efe0bd"), side * 6, -80.4, 34.6, 3.7, 2.2, 1.4);
            mould.ball(pupil, side * 5.6, -80.2, 35.4, 1.8, 2.1, 1.2);
            mould.tube(pupil, [[side * 1.9, -81.4, 35.8], [side * 5.8, -83.4, 35.6], [side * 9.8, -81, 33.6], [side * 13, -78.6, 30.6]], 0.85, 7);
            mould.tube(lapis, [[side * 2.2, -88.4, 34.6], [side * 7, -89.6, 33.4], [side * 12.2, -85.6, 30.6]], 1.1, 7);
            mould.tube(gold, curve([side * 31, -26, 20], [side * 22, -4, 34], [side * -5, -14, 33], 10), (share) => 6.4 - 1.6 * share, 12);
            mould.ball(gold, side * -7, -15.6, 33.6, 5.4, 4.6, 4);
        }
        mould.tube(coral, [[-4.4, -67.4, 34], [0, -65.8, 34.8], [4.4, -67.4, 34]], 1, 7);
        mould.tube(lapis, [[0, -60, 33], [0, -50, 36], [0, -40, 36.4], [0, -36, 38]], (share) => 2.8 + 1.2 * share, 10);
        mould.tube(gilded, [[0, -93, 31], [0, -98, 34], [0, -98, 39], [0, -93.6, 41]], (share) => 3 - 1.2 * share, 10);
        mould.ball(coral, 0, -94.6, 43, 1.4);
        const banded = (spots: readonly Vec[], thick: number) => spots.slice(1).forEach((spot, place) => mould.tube(place % 2 ? gilded : lapis, [spots[place], spot], thick, 8));
        banded([...curve([-3, -4, 36], [-9, -24, 37], [-14, -42, 33], 8), ...curve([-17, -47, 32], [-24, -50, 30], [-25, -41, 28], 4)], 1.9);
        banded(curve([3, -4, 36], [9, -24, 37], [15, -44, 32], 8), 1.9);
        for (const strand of [0, 1, 2]) banded(curve([15, -44, 33], [20 + strand * 3, -46, 33], [21 + strand * 3.6, -28, 27], 5), 1.5);
    });
});

const drums = 5;
const wraps = clay("#c9b283");
const mummyHand = (step: number): Wanted => flatToy(`tomb hand ${step}`, [72, 60], (mould) => mould.within(spun(Math.atan(0.75), 0), () => {
    const wrapped = (spots: readonly Vec[], from: number, to: number) => {
        mould.tube(linen, spots, (share) => from + (to - from) * share, 10);
        spots.slice(1, -1).forEach(([x, y, z], place) => { const [aheadX, , aheadZ] = spots[place + 2]; ring(mould, wraps, x, y, z, from * 0.86, 0.8, Math.atan2(aheadX - x, aheadZ - z) , 12); });
    };
    mould.tube(linen, [[-24, 2, -20], [-16, 0, -7], [-9, 0, 2]], (share) => 6.2 - 0.6 * share, 12);
    for (const share of [0.2, 0.5, 0.8]) ring(mould, wraps, -24 + 15 * share, 2 - 2 * share, -20 + 22 * share, 6.1, 1, 0.55, 16);
    mould.ball(linen, -5, 0, 4.4, 9, 11, 5);
    for (let finger = 0; finger < 4; finger++) {
        const [y, lift] = [-8.6 + finger * 5.6, step === finger + 1 ? 7 : 0];
        wrapped([[-2, y * 0.8, 6], [4, y, 7.4 + lift * 0.6], [9, y * 1.04, 4.4 + lift], [10.6 + lift * 0.3, y * 1.06, -3 + lift]], 2.8, 2.2);
    }
    wrapped([[-6, 9, 4], [-1, 14, 5.6], [5, 16, 4]], 2.9, 2.3);
    mould.tube(wraps, [[-12, 6, 4], [-13, 11, 2], [-10, 17, 0], [-12, 22, 0]], 1.5, 7);
}));
export const mummyHands = Array.from({ length: drums }, (_, step) => mummyHand(step));

export const jackal = (): Mould => model("tomb jackal", (mould) => {
    mould.box(gilded, -2, 0, -2, 106, 46, 6, 1.8);
    mould.box(gloss("#4a2f2a"), -2, 0, 3, 94, 36, 26, 1.6);
    mould.box(gilded, -2, 0, 28, 104, 46, 7, 2.6);
    for (let bay = 0; bay < 9; bay++) {
        mould.box(gilded, -43 + bay * 10.2, 18, 6, 2.6, 2.6, 21, 0.9);
        if (bay < 8) mould.box([lapis, nile, coral][bay % 3], -37.9 + bay * 10.2, 17.8, 9, 5, 2, 15, 0.9);
    }
    mould.within(moved(0, 0, 35), () => {
        sculpt(mould, night, 3.1, [
            ...limb([[-30, 0, 12], [-6, 0, 13], [16, 0, 16]], 11, 11, 5),
            egg(-33, 0, 11.6, 14, 13, 11.6, 5),
            ...sides.map((side) => egg(-27, side * 8.5, 9, 14, 6.4, 10, 4)),
            ...sides.flatMap((side) => limb([[-26, side * 12, 3.6], [-6, side * 12.6, 3.2]], 3.8, 3.5, 3)),
            ...sides.flatMap((side) => limb([[13, side * 6.4, 10], [24, side * 7, 4.4], [51, side * 7, 3.8]], 5.6, 3.9, 4)),
            ...limb([[14, 0, 18], [21, 0, 34], [26, 0, 47]], 10, 6.6, 6),
            egg(30, 0, 51, 10, 7.6, 8, 4),
            ...limb([[34, 0, 51], [47, 0, 48], [56, 0, 46]], 5.8, 3, 4),
        ]);
        for (const side of sides) {
            mould.within(placed(moved(25, side * 5, 56), spun(-0.12, 1), spun(side * -0.14, 0)), () => {
                mould.ball(night, 0, 0, 13, 5, 2.6, 16);
                mould.ball(gilded, 0.4, side * 1.6, 11.6, 3, 1.7, 11);
            });
            mould.ball(gilded, 35.4, side * 6.7, 53.4, 3.6, 1.3, 1.9);
            mould.ball(pupil, 36, side * 7.6, 53.4, 1.6, 0.9, 1.4);
            for (let toe = -1; toe < 2; toe++) mould.ball(gilded, 54.4, side * 7 + toe * 2.4, 2.4, 1.7, 1, 1.2);
        }
        mould.ball(pupil, 58.4, 0, 47, 2.4, 2.6, 2.2);
        ring(mould, gilded, 19.6, 0, 31, 9.4, 2.4, 0.42);
        ring(mould, coral, 18, 0, 26.6, 10.6, 2, 0.42);
        mould.tube(night, [[-44, 0, 13], [-53, 1, 7], [-57, 3, -10], [-55, 4, -27]], (share) => 4.6 - 1.4 * share, 12);
    });
});

export const ushabti = (variant: number): Mould => model(`tomb ushabti${variant % 3}`, (mould) => {
    const tone = ["#3a9c94", "#2f7fa0", "#c9a35a"][variant % 3];
    const skin = gloss(tone);
    mould.lathe(skin, 0, 0, 0, eased([[0, 0], [5.4, 0], [5.8, 4], [5, 7], [6.8, 20], [7.8, 27], [5, 31], [0, 32]], [0, 1.4, 1.4, 2, 5, 3, 2, 0], 4), 20);
    mould.ball(skin, 0, 0.4, 34.6, 4.8, 4.8, 5.2);
    mould.lathe(gloss("#28405e"), 0, -0.6, 30, eased([[0, 0], [6.4, 0], [6.2, 7], [4.6, 11.4], [0, 12]], [0, 1, 3, 3, 0]), 18);
    mould.ball(skin, 0, 4.4, 35, 3.6, 2.2, 4);
    for (const side of sides) { mould.ball(pupil, side * 1.6, 6.3, 35.6, 0.8, 0.5, 0.6); mould.tube(skin, [[side * 7, 1.4, 25], [side * 4, 6.6, 21], [side * -2.4, 7.2, 23]], 1.7, 8); }
    for (const up of [9, 12.4, 15.8]) mould.box(gloss("#28405e"), 0, 5.4 + up * 0.08, up, 6.4, 1.2, 1.2, 0.4);
});

export const sunBoat = (): Mould => model("tomb boat", (mould) => {
    const [sheer, broad] = [(out: number) => 26 + 46 * Math.abs(out) ** 3, (out: number) => 5 + 21 * Math.sqrt(Math.max(0, 1 - Math.abs(out) ** 2.4))];
    const [oak, dark, seam] = ["#b98448", "#a06d3a", "#7d5230"].map(colourOf);
    formed(mould, "wood", 150, 20, (along, down) => { const [out, turn] = [along * 2 - 1, down * Math.PI]; return [out * 184, Math.cos(turn) * broad(out), sheer(out) - Math.sin(turn) * (22 - 13 * out * out)]; }, (along, down) => {
        if (down < 0.17) return [tones.nile, tones.linen, tones.coral, tones.linen][Math.floor(along * 44) % 4];
        if (down < 0.2) return seam;
        return Math.floor(down * 14) % 2 ? oak : dark;
    }, false);
    mould.sheet({ kind: "wood", colour: "#a97a45" }, 40, 3, (along, across) => { const out = along * 2 - 1; return [out * 178, (across * 2 - 1) * broad(out) * 0.94, sheer(out) - 4]; }, -1);
    for (const side of sides) mould.tube(gilded, Array.from({ length: 41 }, (_, step): Vec => { const out = step / 20 - 1; return [out * 184, side * broad(out), sheer(out) + 0.6]; }), 2.1, 8);
    const umbel = () => {
        mould.lathe(nile, 0, 0, 0, eased([[0, 0], [5, 0], [6, 5], [14, 18], [0, 19]], [0, 1, 4, 1, 0]), 24);
        mould.lathe(gilded, 0, 0, 18, eased([[0, 0], [12.4, 0], [11, 2.4], [0, 3.4]], [0, 0.6, 1.6, 0]), 24);
        for (let petal = 0; petal < 10; petal++) mould.within(placed(spun((petal / 10) * whole), moved(9.4, 0, 12), spun(0.66, 1)), () => mould.ball(petal % 2 ? linen : coral, 0, 0, 0, 1.5, 2.6, 8.6));
    };
    mould.tube(gilded, curve([-180, 0, 66], [-199, 0, 82], [-200, 0, 106], 10), (share) => 6.4 - 2 * share, 12);
    mould.within(placed(moved(-200, 0, 102), spun(-0.5, 1)), umbel);
    mould.tube(gilded, [...curve([180, 0, 66], [203, 0, 84], [200, 0, 104], 8), [195, 0, 113], [186, 0, 116]], (share) => 6.4 - 2 * share, 12);
    mould.within(placed(moved(188, 0, 116), spun(-Math.PI / 2 - 0.2, 1)), umbel);
    mould.box(clay("#9d4a33"), 62, 0, 24, 68, 30, 30, 2);
    for (let row = 0; row < 3; row++) for (let stud = 0; stud < 8; stud++) mould.ball(row % 2 ? linen : gilded, 33.4 + stud * 8.2, 15.6, 31 + row * 8.4, 2, 1, 2);
    for (const x of [28, 96]) for (const y of [-16, 17]) mould.tube(gilded, [[x, y, 22], [x, y, 58]], 2.2, 10);
    for (const [skin, grown, up] of [[lapis, 0, 55], [gilded, 3.4, 52.6]] as const) mould.sheet(skin, 15, 7, (across, down) => { const out = across * 2 - 1; const side = down * 2 - 1; return [62 + out * (41 + grown), side * (22 + grown), up + 11 * (1 - out * out) - 3 * side ** 4]; }, -1);
    facade(mould, -56, 4, 27, () => {
        mould.box(coral, 0, -2, -8, 20, 9, 16, 2);
        mould.tube(gilded, curve([-8, -6, 0], [-34, -22, 0], [-20, -52, 0], 12), (share) => 3.2 - 1.8 * share, 9);
        mould.tube(gilded, curve([8, -6, 0], [34, -22, 0], [20, -52, 0], 12), (share) => 3.2 - 1.8 * share, 9);
        mould.lathe(gloss("#e8ae44"), 0, -29, -3, eased([[0, 0], [19, 0], [19, 6], [14.6, 6], [13.6, 4.6], [0, 6.4]], [0, 1.6, 1.8, 0.6, 1, 0]), 40);
        mould.lathe(coral, 0, -29, 2, eased([[0, 0], [8, 0], [7, 2.6], [0, 4]], [0, 0.6, 1.4, 0]), 28);
    });
    for (const [x, variant] of [[-104, 0], [-16, 1], [124, 0]] as const) mould.within(placed(moved(x, 3, sheer(x / 184) - 4), sized(0.92)), () => mould.box(clay("#8a5a34"), 0, 0, 0, 12, 10, 4 + variant, 1.4));
    for (const y of [-14, 25]) {
        mould.tube({ kind: "wood", colour: "#8a5a34" }, [[122, y, 66], [172, y + 6, 8]], 2.2, 9);
        mould.within(placed(moved(170, y + 6, 10), spun(0.72, 1)), () => { mould.ball(nile, 0, 0, -6, 5.6, 1.6, 17); mould.ball(gilded, 0, 1.2, -6, 2.4, 1, 9); });
    }
    for (const x of [-92, 100]) {
        for (const side of sides) mould.tube({ kind: "wood", colour: "#7d5230" }, [[x + side * 13, 20, -3], [x + side * 5, 14, 14]], 3, 9);
        mould.box({ kind: "wood", colour: "#8a5a34" }, x, 12, 6, 34, 24, 6, 2);
    }
});

export const papyrusLamp = (): Mould => model("tomb lamp", (mould) => {
    mould.lathe(clay("#a07c50"), 0, 0, -2, eased([[0, 0], [15, 0], [15, 5], [9, 9], [0, 9]], [0, 1.6, 2.4, 2, 0]), 28);
    mould.lathe(nile, 0, 0, 5, eased([[0, 0], [5.4, 0], [4, 12], [3.4, 30], [0, 31]], [0, 1, 5, 2, 0]), 18);
    for (const [up, skin] of [[16, gilded], [19.4, coral], [22.8, gilded]] as const) ring(mould, skin, 0, 0, up, 4.2, 1.7, 0, 16);
    mould.lathe(nile, 0, 0, 33, eased([[0, 0], [4, 0], [9, 8], [17, 14], [14, 15], [0, 10]], [0, 1, 5, 1, 1.4, 0]), 30);
    for (let petal = 0; petal < 12; petal++) mould.within(placed(spun((petal / 12) * whole), moved(11, 0, 41.4), spun(0.86, 1)), () => mould.ball(petal % 2 ? gilded : linen, 0, 0, 0, 1.6, 2.2, 7));
    ring(mould, gilded, 0, 0, 47, 16.4, 1.8, 0, 30);
    for (let coal = 0; coal < 9; coal++) { const [turn, far] = [coal * 2.4, Math.sqrt((coal + 0.4) / 9) * 11.6]; mould.blob(coal % 3 ? clay("#3a2a28") : { kind: "glow", colour: "#dc4a08", glow: 0.18 }, Math.cos(turn) * far, Math.sin(turn) * far, 46, 4.2, 3.8, 3.4, 0.3, coal, 1.2, 10); }
});

export const canopicJar = (variant: number): Mould => model(`tomb jar${variant % 4}`, (mould) => {
    const kind = variant % 4;
    mould.lathe(gloss(["#d8bf90", "#cdb07e", "#dcc79e", "#c9ad80"][kind]), 0, 0, -1, eased([[0, 0], [11, 0], [12, 4], [17, 27], [15, 39], [10.6, 44], [0, 44]], [0, 1.4, 4, 10, 6, 2, 0], 5), 34);
    ring(mould, lapis, 0, 0, 40.6, 13.4, 1.4);
    mould.within(placed(moved(0, 15.4, 23), spun(-0.12, 0)), () => { mould.box(linen, 0, 0, -10, 11, 2, 19, 0.8); for (let line = 0; line < 4; line++) mould.box(clay("#4b3a33"), (line % 2) - 0.5, 1.1, -8 + line * 4.4, 6.4, 0.8, 1.6, 0.3); });
    mould.within(moved(0, 0, 44), () => {
        if (kind === 1) {
            mould.ball(night, 0, -1, 9, 9, 9, 9.4);
            mould.tube(night, [[0, 4, 9], [0, 13, 7], [0, 17, 6]], (share) => 5.4 - 2.4 * share, 12);
            for (const side of sides) { mould.within(placed(moved(side * 5.4, -1, 14), spun(side * 0.16, 1)), () => { mould.ball(night, 0, 0, 8, 3.8, 2.2, 11); mould.ball(gilded, 0, 1.6, 7, 2.2, 1.1, 7.4); }); mould.ball(gilded, side * 5, 6.6, 11.4, 2, 1.2, 1.3); }
        } else if (kind === 2) {
            mould.ball(clay("#8a6a4a"), 0, -1, 9, 10, 9.6, 10);
            mould.ball(linen, 0, 4, 7.4, 7.6, 6.4, 7);
            mould.tube(gloss("#d9952c"), [[0, 9, 9.6], [0, 13, 8.6], [0, 13.6, 5]], (share) => 2.9 - 2 * share, 9);
            for (const side of sides) { mould.ball(gilded, side * 4.8, 8, 11.6, 2.4, 1.4, 2.4); mould.ball(pupil, side * 5, 9, 11.6, 1.4, 0.9, 1.5); mould.tube(clay("#4b3527"), [[side * 5.4, 8.6, 9], [side * 6, 8.4, 5], [side * 7.4, 6.4, 2]], 1, 7); }
        } else if (kind === 3) {
            for (let tuft = 0; tuft < 14; tuft++) mould.ball(clay(tuft % 2 ? "#7f7a62" : "#8d8870"), Math.cos((tuft / 14) * whole) * 7, -2 + Math.sin((tuft / 14) * whole) * 4, 7.6 + 2 * (tuft % 3), 5.4, 5, 6.4);
            mould.ball(clay("#b98a6a"), 0, 6.4, 10, 5.4, 5, 5.4);
            mould.ball(clay("#a87558"), 0, 11.4, 7, 3.7, 4.4, 3.4);
            for (const side of sides) { mould.ball(pupil, side * 2.6, 10.8, 12, 1.1, 0.8, 1.2); mould.ball(pupil, side * 1.1, 15.4, 7.8, 0.6, 0.5, 0.6); }
        } else {
            mould.lathe(lapis, 0, -1, -1, eased([[0, 0], [11.6, 0], [11, 9], [7.6, 17], [0, 19]], [0, 1.4, 4, 5, 0], 4), 26);
            for (const side of sides) for (let fold = 0; fold < 3; fold++) mould.tube(gilded, [[side * (6.4 + fold * 1.6), 7.4 - fold * 2.6, 0], [side * (6 + fold * 1.5), 6.6 - fold * 2.4, 9]], 0.8, 6);
            mould.ball(clay("#c08256"), 0, 6.2, 9, 7.6, 7, 8.4);
            mould.ball(clay("#c08256"), 0, 13, 8.4, 1.5, 1.5, 2.2);
            for (const side of sides) { mould.ball(linen, side * 3.1, 12, 11, 2, 1.2, 1.2); mould.ball(pupil, side * 3, 12.8, 11, 1.1, 0.8, 1.1); }
            mould.tube(pupil, [[0, 11.6, 2.4], [0, 12.4, -4]], 1.6, 8);
        }
    });
});

const hides = [["#c9a883", "#5c3728"], ["#4a322a", "#c9b08c"], ["#a8653c", "#dcc6a0"]] as const;
export const hideShield = (variant: number): Mould => model(`tomb shield${variant % 3}`, (mould) => mould.within(spun(0.2, 0), () => facade(mould, 0, 0, 0, () => {
    const loop = softly([[-19, 0], [-22, -40], [-17, -62], [0, -70], [17, -62], [22, -40], [19, 0]], [4, 14, 12, 12, 12, 14, 4]);
    const [ground, patch] = hides[variant % 3];
    mould.slab(clay(ground), [loop], 0, 5, 2);
    for (let spot = 0; spot < 5; spot++) {
        const [x, y, wide] = [-11 + 22 * luck(variant + 3, spot), -10 - spot * 12, 6 + 4 * luck(variant + 7, spot)];
        mould.slab(clay(patch), [Array.from({ length: 18 }, (_, step): Flat => { const turn = (step / 18) * whole; const far = 1 + 0.26 * Math.sin(turn * 2 + spot * 2 + variant) + 0.12 * Math.sin(turn * 5 + spot); return [Math.max(-17, Math.min(17, x + Math.cos(turn) * wide * far)), y + Math.sin(turn) * wide * 0.8 * far]; })], 3, 2.8, 0.8);
    }
    mould.tube(variant % 3 === 1 ? gilded : { kind: "wood", colour: "#7d5230" }, [...loop, loop[0]].map(([x, y]): Vec => [x, y, 3.4]), 2.1, 8);
    mould.ball(gilded, 0, -36, 5, 4.4, 4.4, 3);
})));

export const leopardStool = (): Mould => model("tomb stool", (mould) => {
    const wood = gloss("#5a3326");
    for (const y of [-15, 15]) for (const way of sides) {
        mould.tube(wood, [[way * -22, y, 5], [0, y + way * 1.6, 23], [way * 21, y, 41]], (share) => 2.5 + 0.5 * share, 10);
        mould.tube(linen, [[way * -21, y, 7], [way * -24.4, y, 2.6], [way * -30, y, 1.6]], (share) => 2.8 - 1.2 * share, 9);
    }
    for (const side of sides) mould.tube(wood, [[side * -23, -17, 4], [side * -23, 17, 4]], 2.2, 9);
    const sag = (out: number) => 43 - 8 * (1 - out * out);
    mould.sheet({ kind: "felt", colour: "#c98d42" }, 21, 9, (across, down) => { const [out, over] = [across * 2 - 1, down * 2 - 1]; return [out * 26, over * 21, sag(out) - 1.6 * over ** 4]; }, -1);
    const random = seeded(5);
    for (let spot = 0; spot < 30; spot++) { const [out, over] = [((spot % 6) + 0.2 + 0.6 * random()) / 3 - 1, (Math.floor(spot / 6) + 0.2 + 0.6 * random()) / 2.6 - 0.96]; mould.ball(clay("#4a2f22"), out * 26, over * 21, sag(out) - 1.6 * over ** 4 + 0.3, 1.9 + (spot % 3) * 0.4, 1.7, 0.7); }
    mould.tube({ kind: "felt", colour: "#c98d42" }, curve([12, 20, 39], [17, 30, 28], [9, 27, 6], 10), (share) => 2.7 - 0.9 * share, 9);
    for (const share of [0.36, 0.58, 0.8, 1]) { const [x, y, z] = curve([12, 20, 39], [17, 30, 28], [9, 27, 6], 10)[Math.round(share * 10)]; mould.ball(clay("#4a2f22"), x, y, z, 2.7, 2.7, 1.6); }
});

export const chariotBody = (): Mould => model("tomb chariot", (mould) => {
    const wood: Skin = { kind: "wood", colour: "#8c5832" };
    const path = [...curve([-30, 22, 0], [22, 24, 0], [33, 10, 0], 10), ...curve([34, 0, 0], [33, -22, 0], [-30, -22, 0], 11)];
    const highOf = (share: number) => 13 + 37 * Math.sin(Math.PI * Math.min(1, Math.max(0, share))) ** 0.8;
    const at = (share: number): Vec => { const place = Math.min(path.length - 1.001, Math.max(0, share) * (path.length - 1)); const [from, to] = [path[Math.floor(place)], path[Math.floor(place) + 1]]; return [from[0] + (to[0] - from[0]) * (place % 1), from[1] + (to[1] - from[1]) * (place % 1), 0]; };
    mould.slab(wood, [path.map(([x, y]): Flat => [x, y])], 14, 5, 1.6);
    for (const [turned, off] of [[1, 0], [-1, -1.6]] as const) formed(mould, "enamel", 60, 16, (across, down) => { const [x, y] = at(turned > 0 ? across : 1 - across); return [x * (1 + off / 34), y * (1 + off / 24), 18 + highOf(turned > 0 ? across : 1 - across) * (1 - down)]; }, (across, down) => {
        const share = turned > 0 ? across : 1 - across;
        if (down < 0.12 || down > 0.88) return tones.coral;
        if (down < 0.24 || down > 0.76) return tones.lapis;
        return Math.floor(share * 30) % 5 === 0 ? tones.nile : tones.gold;
    }, false);
    mould.tube(coral, Array.from({ length: 41 }, (_, step): Vec => { const [x, y] = at(step / 40); return [x, y, 18.6 + highOf(step / 40)]; }), 2.4, 9);
    mould.tube(wood, [...curve([24, 0, 13], [72, 0, 8], [104, 0, 26], 9), [118, 0, 33]], 2.8, 10);
    mould.tube(wood, curve([115, -30, 28], [120, 0, 42], [115, 30, 28], 10), 2.6, 10);
    for (const side of sides) mould.ball(gilded, 115, side * 31, 28, 3.8);
    mould.tube(iron, [[-16, -33, 14], [-16, 33, 14]], 2.8, 10);
    for (const x of [-20, 18]) mould.box(clay("#9c7448"), x, 0, -2, 15, 40, 17, 3);
});
const iron: Skin = { kind: "metal", colour: "#8d7452" };
export const chariotWheel = (): Mould => model("tomb wheel", (mould) => mould.within(spun(0.2, 0), () => facade(mould, 0, 0, 0, () => mould.within(moved(0, -29, 0), () => {
    ring(mould, { kind: "wood", colour: "#8c5832" }, 0, 0, 2, 26, 3.2, 0, 40);
    ring(mould, coral, 0, 0, 4.4, 26, 1.3, 0, 40);
    for (let spoke = 0; spoke < 6; spoke++) mould.within(spun((spoke / 6) * whole + 0.2), () => { mould.tube(gilded, [[4, 0, 2], [24, 0, 2]], (share) => 2.6 - 0.8 * share, 9); });
    mould.lathe(gilded, 0, 0, -3, eased([[0, 0], [6.4, 0], [6.4, 8], [4, 12], [0, 12]], [0, 1, 1.6, 1.4, 0]), 22);
}))));

export const casket = (variant: number): Mould => model(`tomb casket${variant % 3}`, (mould) => {
    const [wide, high, body, trim] = ([[58, 27, cedar, gilded], [46, 34, clay("#c9a968"), lapis], [64, 23, gloss("#4a2f2a"), gilded]] as const)[variant % 3];
    for (const x of [-1, 1]) for (const y of [-1, 1]) mould.box(trim, x * (wide / 2 - 4), y * 13, -1, 7, 7, 8, 1.4);
    mould.box(body, 0, 0, 5, wide, 34, high, 2);
    for (const up of [7, high]) mould.box(trim, 0, 0, up, wide + 2.4, 36.4, 4.4, 1.4);
    const bays = [4, 3, 5][variant % 3];
    for (let bay = 0; bay < bays; bay++) { const x = ((bay + 0.5) / bays - 0.5) * (wide - 4); mould.box([lapis, coral, nile][(bay + variant) % 3], x, 16.8, 13, (wide - 12) / bays - 2, 1.8, high - 15, 0.8); mould.ball(gilded, x, 18, 13 + (high - 15) / 2, 2.4, 0.9, 2.4); }
    const top = high + 4.4;
    if (variant % 3 === 0) mould.sheet(cedar, 13, 12, (across, down) => [(across * 2 - 1) * (wide / 2 + 1), (down * 2 - 1) * 18, top + 12 * Math.sqrt(Math.max(0, 1 - Math.abs(down * 2 - 1) ** 2.4))], -1);
    else if (variant % 3 === 1) mould.within(placed(moved(0, 0, top), spun(-0.16, 0)), () => mould.box(clay("#d3b475"), 0, -1, 1, wide + 3, 39, 5, 2));
    else mould.box(gloss("#5a3a30"), 0, 0, top - 1, wide + 4, 38, 6, 2.4);
    if (variant % 3 === 0) for (const x of [-0.36, 0, 0.36]) mould.sheet(x ? gilded : lapis, 3, 12, (across, down) => [x * wide + (across * 2 - 1) * 3.4, (down * 2 - 1) * 18.6, top + 0.8 + 12 * Math.sqrt(Math.max(0, 1 - Math.abs(down * 2 - 1) ** 2.4))], -1);
    else {
        const [lid, tilt] = [top + (variant % 3 === 1 ? 5.4 : 4.4), variant % 3 === 1 ? -0.16 : 0];
        mould.within(placed(moved(0, 0, lid), spun(tilt, 0)), () => {
            mould.slab(trim, [[[-wide / 2 + 4, -14], [wide / 2 - 4, -14], [wide / 2 - 4, 13], [-wide / 2 + 4, 13]], [[-wide / 2 + 8, -10], [wide / 2 - 8, -10], [wide / 2 - 8, 9], [-wide / 2 + 8, 9]]], 0, 2, 0.8);
            for (const x of [-1, 0, 1]) mould.ball(x ? coral : nile, x * wide * 0.22, -0.6, 0.4, 5 - Math.abs(x), 5 - Math.abs(x), 1.6);
        });
    }
    mould.ball(gilded, 0, 17.6, top + (variant % 3 ? 3 : 4), 3.4, 2.6, 3.4);
    mould.ball(gilded, 0, 18.4, high - 2, 3, 2.4, 3);
    mould.tube(linen, [[-2, 20, top + 3], [2.4, 21, high + 4], [-2, 21, high]], 0.9, 6);
});

export const plumeFan = (): Mould => model("tomb fan", (mould) => mould.within(spun(0.16, 0), () => facade(mould, 0, 0, 0, () => {
    mould.tube(gilded, [[0, 0, 2], [0, -74, 2]], 2.3, 10);
    for (let feather = 0; feather < 11; feather++) mould.within(placed(moved(0, -80, 1), spun(((feather - 5) / 10) * 2.7)), () => {
        mould.slab(clay(feather % 2 ? "#dccaa2" : "#cbb589"), [softly([[-2, -8], [-5.4, -28], [-6, -38], [0, -43], [6, -38], [5.4, -28], [2, -8]], [1, 6, 5, 6, 5, 6, 1])], feather % 2, 3, 1.2);
        mould.ball(clay("#6a4630"), 0, -36, 3 + (feather % 2), 3.4, 4.4, 0.9);
        mould.tube(clay("#a98a58"), [[0, -8, 3.4 + (feather % 2)], [0, -32, 3.4 + (feather % 2)]], 0.6, 6);
    });
    mould.slab(gilded, [Array.from({ length: 21 }, (_, step): Flat => [Math.cos(Math.PI + (step / 20) * Math.PI) * 15, -76 + Math.sin(Math.PI + (step / 20) * Math.PI) * 15])], 3, 4, 1.6);
    mould.ball(lapis, 0, -82, 7, 4, 4, 2);
    ring(mould, coral, 0, -40, 2, 2.4, 1.4);
})));

const dull = ["#b98431", "#a87328", "#c79440", "#9a6a28"].map((tone) => gloss(tone));
const bits: readonly ((mould: Mould, skin: Skin, size: number) => void)[] = [
    (mould, skin, size) => mould.lathe(skin, 0, 0, -1, eased([[0, 0], [5, 0], [11 * size, 4], [10 * size, 5.4], [0, 2]], [0, 1, 1, 1, 0]), 15),
    (mould, skin, size) => mould.lathe(skin, 0, 0, -1, eased([[0, 0], [5 * size, 0], [7 * size, 12], [6 * size, 12], [0, 3]], [0, 1, 0.8, 0.8, 0]), 13),
    (mould, skin, size) => { mould.lathe(skin, 0, 0, 0, eased([[0, 0], [9 * size, 0], [9 * size, 3], [6 * size, 3.6], [0, 2.4]], [0, 1, 1.2, 1, 0]), 15); mould.ball([lapis, coral, nile][Math.floor(size * 40) % 3], 0, 0, 2.6, 3 * size, 3 * size, 1.8); },
    (mould, skin, size) => ring(mould, skin, 0, 0, 2, 7 * size, 2.2, 0, 13),
    (mould, skin, size) => mould.box(skin, 0, 0, 0, 20 * size, 9 * size, 6, 1.8),
];
const heaps = [[74, 40, 34, 58], [66, 36, 40, 54], [52, 32, 22, 38]] as const;
export const oldGold = (variant: number): Mould => model(`tomb gold${variant % 3}`, (mould) => {
    const [wide, deep, high, count] = heaps[variant % 3];
    const random = seeded(variant * 7 + 3);
    mould.blob(gloss("#8d6227"), 0, 0, -3, wide, deep, high, 0.14, variant * 3.1, 1.6, 40);
    for (let bit = 0; bit < count; bit++) {
        const [turn, far] = [bit * 2.39996 + variant, Math.sqrt((bit + 0.4) / count) * 0.96];
        const up = Math.sqrt(1 - far * far);
        const lay = bits[Math.floor(random() * bits.length)];
        mould.within(placed(moved(Math.cos(turn) * far * wide, Math.sin(turn) * far * deep, up * high - 4), spun(turn), spun(far * 1.1 + (random() - 0.5) * 0.5, 1), spun(random() * 6)), () => lay(mould, dull[bit % 4], 0.8 + 0.5 * random()));
    }
    if (variant % 3 === 0) {
        mould.within(placed(moved(-8, 10, high - 8), spun(0.44, 0), spun(0.14, 1)), () => {
            const face = gloss("#dda23c");
            mould.lathe(lapis, 0, -4, -1, eased([[0, 0], [20, 0], [19, 16], [13, 31], [0, 35]], [0, 2, 6, 8, 0], 5), 28);
            for (let fold = 0; fold < 5; fold++) for (const side of sides) mould.tube(gilded, [[side * 19.6, 1.4, 2 + fold * 5.4], [side * 15.4, 9.6, 3 + fold * 5.6], [side * 11.6, 13, 4 + fold * 5.6]], 1.1, 6);
            mould.ball(face, 0, 6, 15, 12.6, 14, 15);
            mould.ball(face, 0, 19.6, 13.4, 2, 2.4, 3.6);
            for (const side of sides) { mould.ball(gloss("#efe0bd"), side * 5, 18, 17.4, 3.3, 1.5, 2); mould.ball(pupil, side * 4.8, 19.2, 17.4, 1.7, 0.8, 1.8); mould.tube(pupil, [[side * 2, 19.4, 20], [side * 6, 18.2, 20.8], [side * 11, 13.4, 18.6]], 0.9, 6); }
            mould.tube(coral, [[-3.8, 18, 8.2], [0, 18.8, 7.4], [3.8, 18, 8.2]], 1, 6);
            mould.ball(gilded, 0, 15, 30, 2.6, 2.6, 4);
        });
    } else if (variant % 3 === 1) mould.within(placed(moved(10, 10, high - 5), spun(0.2, 1), spun(-0.2, 0)), () => facade(mould, 0, 0, 0, () => {
        mould.tube(gilded, [[0, 0, 0], [0, -22, 0]], 3.2, 10);
        mould.tube(gilded, [[-13, -22, 0], [13, -22, 0]], 3.2, 10);
        mould.tube(gilded, [[0, -22, 0], [-8, -33, 0], [-6, -43, 0], [0, -46, 0], [6, -43, 0], [8, -33, 0], [0, -22, 0]], 3, 10);
        mould.ball(lapis, 0, -22, 3, 2.6, 2.6, 1.4);
    }));
    for (let string = 0; string < 2; string++) for (let bead = 0; bead < 15; bead++) {
        const turn = 0.5 + string * 1.3 + bead * 0.075;
        const far = 0.5 + string * 0.22 + 0.05 * Math.sin(bead * 0.7);
        mould.ball([nile, coral, lapis][(bead + string) % 3], Math.cos(turn) * far * wide, Math.sin(turn) * far * deep, Math.sqrt(1 - far * far) * high + 2, 2.6);
    }
});

const paint = (tone: string): Skin => ({ kind: "paper", colour: tone });
const shapes = {
    back: [[-13, -1], [-2, -1], [-3, -4], [-7, -5.4], [-3, -34], [-11, -34]],
    front: [[3, -1], [16, -1], [15, -4], [10, -5.4], [7, -34], [-3, -34], [4, -14]],
    kilt: [[-10, -46], [7, -46], [13, -23], [2, -21], [-11, -26]],
    chest: [[-9, -44], [7, -44], [14, -61], [10, -64], [-11, -64], [-15, -61]],
    reach: [[10, -63], [15, -60], [17, -50], [28, -50], [28, -46], [14, -45.4]],
    hang: [[-15, -61], [-10, -62], [-12, -44], [-17, -32], [-20, -34], [-16, -46]],
    collar: [[-11, -64], [10, -64], [5, -56], [-5, -56]],
    head: [[-4, -62], [4, -62], [5, -67], [9.6, -69], [8, -72], [7.6, -77], [0, -80], [-6, -77], [-6.4, -68]],
    hair: [[-9, -60], [-4, -60], [-2, -70], [3, -75], [7.8, -76], [5, -82], [-4, -82], [-10, -74]],
    crown: [[-8, -76], [7, -75], [8, -82], [4, -98], [0, -101], [-4, -96], [-10, -88]],
    dress: [[-9, -62], [8, -62], [6, -46], [10, -4], [-9, -4], [-10, -44]],
    falcon: [[-7, -62], [5, -62], [6, -68], [11, -70], [11, -67], [13, -72], [8, -78], [0, -80], [-8, -76], [-11, -64]],
    hound: [[-7, -62], [4, -62], [5, -67], [16, -67], [17, -70], [8, -75], [4, -79], [3, -92], [-1, -80], [-5, -91], [-7, -78], [-10, -64]],
} as const satisfies Record<string, readonly Flat[]>;
export const wallFigure = (kind: number): Mould => model(`tomb figure${kind % 4}`, (mould) => facade(mould, 0, 0, 0, () => {
    const [body, cloth, robe, dark, sky] = [["#9c5638", "#a8623f", "#b98a52", "#8f4e36"][kind % 4], "#cdb27e", "#b4553c", "#40313a", "#336a86"].map(paint);
    const lay = (part: keyof typeof shapes, skin: Skin, z: number) => mould.slab(skin, [softly(shapes[part], 1.6, true)], z, 1.8, 0.7);
    lay("back", body, 0);
    lay("front", body, 0.4);
    lay("hang", body, 0.2);
    lay("chest", body, 0.8);
    if (kind % 4 === 2) { lay("dress", cloth, 1.4); mould.box(robe, 0, -44, 2.6, 19, 3.4, 1.2, 0.5); mould.box(robe, 0, -9, 2.6, 18, 3, 1.2, 0.5); }
    else { lay("kilt", cloth, 1.4); mould.box(sky, -1.6, -45, 2.4, 18, 3.4, 1.4, 0.5); }
    lay("reach", body, 1.6);
    lay("collar", sky, 2.4);
    if (kind % 4 === 1) { lay("falcon", paint("#8a6a48"), 1.4); mould.slab(robe, [Array.from({ length: 20 }, (_, step): Flat => [Math.cos((step / 20) * whole) * 8.4 - 1, -88 + Math.sin((step / 20) * whole) * 8.4])], 1.4, 2, 0.8); }
    else if (kind % 4 === 3) lay("hound", dark, 1.4);
    else {
        lay("head", body, 1.4);
        lay("hair", kind % 4 ? dark : sky, 2.2);
        if (!(kind % 4)) lay("crown", cloth, 2.4);
        else for (const lean of [-0.5, 0, 0.5]) mould.within(placed(moved(4, -82, 2), spun(lean)), () => mould.ball(paint("#3f8a76"), 0, -5, 0.6, 2, 5.4, 1));
    }
    mould.box(paint("#8a6a35"), 28, -36, 1, 2, 72, 1.6, 0.7);
    if (kind % 2) mould.box(paint("#8a6a35"), 31, -71, 1, 8, 2.4, 1.6, 0.8);
}));

export const wallSigns = (variant: number): Mould => model(`tomb signs${variant % 3}`, (mould) => facade(mould, 0, 0, 0, () => {
    mould.box(paint("#c9ab74"), 0, -42, -1, 17, 82, 2, 0.8);
    for (let sign = 0; sign < 6; sign++) mould.within(moved(0, -9 - sign * 13.2, 1), () => {
        const skin = paint(["#8f3f2e", "#2f5f86", "#4b3a33"][(sign + variant) % 3]);
        const kind = (sign * 2 + variant * 3) % 7;
        if (kind === 0) mould.tube(skin, [-6, -3, 0, 3, 6].map((x, at): Vec => [x, at % 2 ? 2 : -2, 0.4]), 1, 6);
        else if (kind === 1) { mould.ball(skin, 0, 0, 0, 5.6, 2.8, 0.9); mould.ball(paint("#dcc596"), 0, 0, 0.6, 1.8, 1.8, 0.8); }
        else if (kind === 2) mould.slab(skin, [[[-5, 3], [5, 3], [4, -1], [0, -3.4], [-4, -1]]], 0, 1, 0.4);
        else if (kind === 3) { mould.ball(skin, -1, -1, 0, 4.4, 2.6, 0.9); mould.ball(skin, 3.4, -4, 0, 1.9, 1.9, 0.9); mould.box(skin, -1, 3, 0, 1.4, 4.4, 1, 0.4); }
        else if (kind === 4) ring(mould, skin, 0, 0, 0.4, 3.4, 1.1, 0, 14);
        else if (kind === 5) mould.tube(skin, [[-5, 2, 0.4], [-2, -2, 0.4], [1, 2, 0.4], [4, -1, 0.4], [6, -3.4, 0.4]], 1.1, 6);
        else mould.box(skin, 0, 0, 0, 9, 4.4, 1, 0.8);
    });
}));

export const laySealedDoor = (mould: Mould): void => {
    const sand = clay("#b98f5c");
    for (const side of sides) {
        mould.box(sand, side * 66, -58, -4, 26, 118, 16, 2.6);
        for (let stripe = 0; stripe < 10; stripe++) mould.box([coral, linen, lapis, linen][stripe % 4], side * 66, -8 - stripe * 10.6, 11, 17, 6.4, 1.8, 0.8);
        mould.box(clay("#7a3b2a"), side * 26, -51, -4, 49, 102, 7, 1.6);
        for (const y of [-13, -46, -88]) { mould.box(gilded, side * 26, y, 2, 50, 7, 3, 1.2); for (let stud = 0; stud < 4; stud++) mould.ball(gloss("#e8b958"), side * (8 + stud * 12), y, 5, 2.1, 2.1, 1.4); }
        mould.ball(gilded, side * 8, -34, 7, 4.6, 4.6, 5);
    }
    mould.box(clay("#2c1f1d"), 0, -51, 1, 1.8, 102, 2.6, 0.6);
    for (let turn = 0; turn < 4; turn++) mould.tube(linen, [[-8, -31.6 - turn * 1.6, 8 + (turn % 2)], [0, -33 - turn * 1.2, 11], [8, -31.6 - turn * 1.6, 8 + (turn % 2)]], 1.2, 7);
    mould.tube(linen, [[0, -31, 11], [-3, -24, 10], [1, -18, 9]], 1.2, 7);
    mould.lathe(clay("#8f5a3a"), 0, -21, 6, eased([[0, 0], [8, 0], [8, 3], [5.4, 3.6], [0, 3]], [0, 1, 1.2, 0.8, 0]), 26);
    mould.ball(clay("#6f4029"), 0, -21, 9, 3.4, 2.2, 0.8);
    mould.box(sand, 0, -116, -4, 162, 16, 20, 3);
};

const sways = 16;
const cobra = (step: number): Wanted => flatToy(`tomb cobra ${step}`, [60, 74, 28], (mould) => {
    const sway = Math.sin((step / sways) * whole) * 7;
    const [scale, belly] = [gloss("#4d7a4a"), gloss("#d3b566")];
    mould.tube(scale, [[0, 18, -6], [0, 4, -4], [-3, -10, -2], [2 + sway * 0.4, -24, 0], [sway * 0.8, -36, 2]], (share) => 5.6 - 1 * share, 12);
    mould.within(placed(moved(sway, -42, 3), spun(sway * 0.02)), () => {
        mould.ball(scale, 0, 0, 0, 12, 13, 3.6);
        mould.ball(belly, 0, 2, 2.2, 6.4, 10, 2.4);
        for (let band = 0; band < 4; band++) mould.box(gloss("#a98536"), 0, -4 + band * 4, 4, 8 - band, 1, 1, 0.4);
        mould.ball(scale, 0, -10, 4, 6.4, 7, 5);
        for (const side of sides) { mould.ball(gloss("#f0d9a0"), side * 3.6, -11, 7.6, 1.9, 2.1, 1.6); mould.ball(pupil, side * 3.6, -10.6, 9, 0.9, 1.5, 0.7); }
        if (step % 8 === 2 || step % 8 === 3) mould.tube(coral, [[0, -4, 8], [0, 1, 9.4], [sway > 0 ? 2 : -2, 4, 9]], 0.7, 6);
    });
});
export const cobras = Array.from({ length: sways }, (_, step) => cobra(step));
export const snakeJar = (): Mould => model("tomb snake jar", (mould) => {
    mould.lathe(clay("#a65f3a"), 0, 0, -1, eased([[0, 0], [12, 0], [22, 18], [21, 30], [14, 39], [16, 43], [12, 43], [10, 36], [0, 34]], [0, 2, 10, 8, 3, 1.4, 1.4, 1, 0], 5), 34);
    mould.ball(clay("#2c1f1d"), 0, 0, 37, 11, 11, 1.4);
    for (const [up, reach, skin] of [[13, 19.6, lapis], [17, 21.6, linen], [21, 22.6, coral]] as const) ring(mould, skin, 0, 0, up, reach, 1.3, 0, 32);
});

export const sandReach = (turn: number, down: number, seed: number): number => 1 + 0.16 * Math.sin(turn * 2 + seed) + 0.1 * Math.sin(turn * 5 + seed * 2) + 0.05 * Math.sin(turn * 11 + seed * 3) * down;
export const strewSand = (mould: Mould, x: number, y: number, wide: number, deep: number, high: number, seed: number): void => {
    const [pale, dark] = ["#c6a777", "#9d7f55"].map(colourOf);
    const upAt = (atX: number, atY: number, down: number): number => {
        const drift = lumps(atX * 0.012 + seed, atY * 0.016, 3.1);
        const wave = Math.sin((atY + atX * 0.34) * 0.36 + 9 * drift);
        return high * (1 - down * down) ** 1.6 * (1 + drift) + wave * Math.min(1.1, high * 0.07) * (1 - down) ** 0.5 - 1.6 * down ** 5;
    };
    formed(mould, "sand", 88, 30, (across, down) => {
        const turn = across * whole;
        const far = down * sandReach(turn, down, seed);
        const [atX, atY] = [x + Math.cos(turn) * far * wide, y + Math.sin(turn) * far * deep];
        return [atX, atY, upAt(atX, atY, down)];
    }, (across, down) => blend(pale, dark, 0.5 * down * down + 0.2 * Math.sin(across * whole * 3 + down * 5) * down));
};

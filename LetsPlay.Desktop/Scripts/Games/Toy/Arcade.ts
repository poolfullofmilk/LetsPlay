import { seeded } from "../Random.ts";
import { clay, gloss, sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import type { Look } from "./Folk.ts";
import { headOf, person } from "./Folk.ts";
import { plush } from "./Funfair.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { brass, facade, luck, whole } from "./Props.ts";
import { oblong } from "./Saloon.ts";
import { lettered } from "./WestLand.ts";

const gilt: Skin = { kind: "metal", colour: "#cc9c44" };
const steel: Skin = { kind: "metal", colour: "#98a2a8" };
const copper: Skin = { kind: "metal", colour: "#b46a38" };
const silver: Skin = { kind: "metal", colour: "#aeb4b4" };
const cream = clay("#dcc598");
const dark = clay("#3a2a32");
const shine = (colour: string, glow = 0.34): Skin => ({ kind: "glow", colour, glow });
const starOf = (x: number, y: number, reach: number, inner = 0.5): Flat[] => Array.from({ length: 10 }, (_, tip): Flat => {
    const [turn, far] = [(tip / 10) * whole - Math.PI / 2, tip % 2 ? reach * inner : reach];
    return [x + Math.cos(turn) * far, y + Math.sin(turn) * far];
});
const moonOf = (x: number, y: number, reach: number): Flat[] => [[0, 1, 0.83, 5.454], [0.42, 0.78, 5.047, 1.236]].flatMap(([aside, far, from, to]) =>
    Array.from({ length: 17 }, (_, step): Flat => { const turn = from + ((to - from) * step) / 16; return [x + (aside + Math.cos(turn) * far) * reach, y + Math.sin(turn) * far * reach]; }));
const lay = (mould: Mould, skin: Skin, x: number, y: number, z: number, ridges: readonly Flat[], round: number | readonly number[] = 1, count = 28): void => mould.lathe(skin, x, y, z, eased(ridges, round), count);
const penny = (mould: Mould, x: number, y: number, z: number, at: number, tilt: number): void => mould.within(placed(moved(x, y, z), spun(tilt * (luck(at, 3) - 0.5), 0), spun(tilt * (luck(at, 7) - 0.5), 1)), () =>
    lay(mould, at % 3 ? copper : silver, 0, 0, 0, [[0, 0], [9, 0], [9, 2.6], [7.2, 2.6], [6.4, 1.8], [0, 1.8]], [0, 0.8, 0.8, 0.5, 0.4, 0], 18));

const fortuneTeller = (): Mould =>
    model("arcade teller", (mould) => {
        const [wine, plum, night]: Skin[] = [clay("#5b2a43"), clay("#7a3a55"), clay("#2c2448")];
        mould.box(dark, 0, -80, 0, 214, 164, 16, 5);
        mould.box(wine, 0, -80, 14, 198, 150, 180, 5);
        mould.box(gilt, 0, -79, 192, 210, 160, 5, 2.4);
        mould.box(plum, 0, -79, 196, 206, 156, 9, 4);
        mould.box(night, 0, -152, 204, 198, 10, 234, 2);
        mould.sheet({ kind: "felt", colour: "#69377a" }, 77, 7, (across, down) => [(across - 0.5) * 188, -138 + 5 * Math.sin(across * 58 + Math.sin(down * 4)), 436 - 230 * down]);
        for (const [x, z, size] of [[-66, 392, 8], [62, 404, 6], [74, 344, 9], [-78, 330, 6], [-40, 420, 5]] as const) facade(mould, x, -130, z, () => mould.slab(gilt, [starOf(0, 0, size)], 0, 2.4, 0.8));
        for (const side of sides) {
            mould.box(night, side * 97, -112, 204, 6, 76, 234, 2);
            for (const y of [-6, -146]) mould.tube(gilt, [[side * 99, y, 204], [side * 99, y, 436]], 4.4, 10);
            for (const z of [212, 426]) lay(mould, gilt, side * 99, -6, z - 5, [[0, 0], [8, 0], [8, 10], [0, 10]], 4, 18);
        }
        mould.box(gilt, 0, -78, 430, 208, 158, 5, 2.2);
        mould.box(plum, 0, -79, 434, 214, 164, 14, 5);
        facade(mould, 0, -4, 446, () => {
            const crest = (grown: number): Flat[] => softly([[-99 + grown, 0], [-99 + grown, -20 + grown], [-58 + grown * 0.4, -30 + grown], [-36 + grown * 0.7, -56 + grown * 0.8], [0, -66 + grown], [36 - grown * 0.7, -56 + grown * 0.8], [58 - grown * 0.4, -30 + grown], [99 - grown, -20 + grown], [99 - grown, 0]], [2, 8, 12, 14, 20, 14, 12, 8, 2]);
            mould.slab(gilt, [crest(0)], -10, 12, 3);
            mould.slab(night, [crest(7)], 0, 5, 2);
            mould.slab(gloss("#e8bd5c"), [moonOf(-3, -32, 21)], 3, 6, 2.4);
            mould.slab(gloss("#e8bd5c"), [starOf(14, -34, 9)], 3, 5, 1.6);
            for (const side of sides) for (let bulb = 0; bulb < 3; bulb++) mould.ball(shine("#ffc566", 0.4), side * (50 + bulb * 18), -12 - (bulb ? 0 : 2), 5, 5, 5, 5);
        });
        facade(mould, 0, -5, 0, () => {
            mould.slab(night, [oblong(-84, -180, 84, -34, 14)], -2, 4, 1);
            mould.slab(gilt, [oblong(-88, -184, 88, -30, 17), oblong(-82, -178, 82, -36, 12)], -2, 7, 2);
            for (let ray = 0; ray < 16; ray++) mould.within(placed(moved(0, -107, 1), spun((ray * whole) / 16)), () => mould.slab(gilt, [softly([[0, ray % 2 ? -48 : -62], [5.4, -30], [-5.4, -30]], [1, 1, 1])], 0, 4, 1.4));
            lay(mould, gloss("#dfa648"), 0, -107, 1, [[0, 0], [29, 0], [29, 6], [0, 11]], [0, 3, 6, 0], 44);
            for (const side of sides) { mould.tube(dark, curve([side * 6, -111, 9.6], [side * 11, -107, 9.8], [side * 16, -111, 8.6], 7), 1.3, 6); mould.ball(clay("#c9694a"), side * 15, -101, 8, 5, 3.6, 2); mould.slab(gilt, [starOf(side * 66, -52, 9)], 1, 4, 1.2); mould.slab(gilt, [starOf(side * 66, -162, 9)], 1, 4, 1.2); }
            mould.tube(dark, curve([-8, -99, 9.4], [0, -92, 10], [8, -99, 9.4], 9), 1.3, 6);
            mould.slab(brass, [oblong(-20, -30, 20, -12, 5)], 0, 5, 1.6);
            mould.box(dark, 0, -21, 4, 20, 3.4, 2, 1);
        });
        mould.within(placed(moved(24, -20, 216), spun(-0.86, 0)), () => {
            mould.box(clay("#8a5a34"), 0, 0, 0, 118, 40, 5, 2);
            mould.box({ kind: "felt", colour: "#2f6f62" }, 0, 0, 4, 110, 33, 2, 0.8);
            for (const [x, turn, sign] of [[-38, -0.08, 0], [-10, 0.05, 1], [18, -0.03, 2]] as const) mould.within(placed(moved(x, 0, 6), spun(turn)), () => { mould.box({ kind: "paper", colour: "#e8d6ae" }, 0, 0, 0, 22, 30, 1.6, 0.5); mould.slab(clay(["#a8433c", "#3d5f8f", "#c98a2c"][sign]), [sign === 1 ? moonOf(-1, 0, 7) : starOf(0, 0, 8, sign ? 0.4 : 0.6)], 1.4, 1, 0.3); });
        });
        lay(mould, gilt, -58, -30, 205, [[0, 0], [17, 0], [15, 5], [9, 9], [12, 14], [0, 14]], [0, 2, 3, 2, 1, 0]);
        mould.ball(shine("#8fb6e8", 0.24), -58, -30, 236, 21, 21, 21);
        mould.ball(shine("#dfeefc", 0.3), -65, -14, 245, 5.4, 3, 4);
    });
const tellerLook: Look = { build: 1, legs: "stand", wears: "robe", shirt: "#a2476a", skin: "#e4b594", head: "turban", hat: "#2f8a80", hair: "#2f2732", hands: [[[12.6, 4.6, 14.6], [8.2, 10.4, 17.4]], [[12, 4.4, 15.4], [11.4, 6.2, 15.6]]] };
const jewels = (): Mould =>
    model("arcade jewels", (mould) => {
        for (const side of sides) { mould.tube(brass, Array.from({ length: 13 }, (_, step): Vec => [side * 8.8 + Math.cos((step / 12) * whole) * 0.4, 1.6 + Math.sin((step / 12) * whole) * 2, -5 + Math.cos((step / 12) * whole) * 2.4]), 0.5, 6); }
        for (const side of sides) {
            mould.tube(clay("#3b2a38"), [[side * 7.4, 2, 4], [side * 9.4, 2.6, -1], [side * 8.6, 3, -6], [side * 10, 3.6, -11], [side * 8.8, 4.4, -15]], (share) => 2.6 - 1.2 * share ** 3, 10);
            mould.ball(clay("#8c5fa6"), side * 3.4, 7.4, 1.5, 2, 1.1, 1.2);
        }
        mould.tube(clay("#e6c77e"), curve([0.6, 7.4, 8], [2.6, 7, 14], [7.6, 5, 15.4], 9), (share) => 0.8 + 1.1 * Math.sin(share * Math.PI), 8);
        mould.ball(gloss("#c23c4a"), 0, 8.6, 7, 1.9, 1.2, 2.2);
        lay(mould, brass, 0, 8, 5.2, [[0, 0], [2.6, 0], [2.6, 0.8], [0, 0.8]], 0.3, 16);
        for (let bead = 0; bead < 11; bead++) { const turn = (bead / 10) * Math.PI; mould.ball(bead % 2 ? brass : gloss("#e0a83c"), Math.cos(turn) * 5.6, 3.2 + Math.sin(turn) * 3.2, -9 - Math.sin(turn) * 2.6, 0.9); }
    });
export const layTeller = (toys: Diorama, x: number, y: number, z: number, size: number): void => {
    toys.put(fortuneTeller(), x, y, { z, size });
    const stands = placed(moved(x, y - 88 * size, z + 116 * size), sized(6 * size));
    toys.copy(person(tellerLook), stands);
    toys.copy(jewels(), placed(stands, moved(...headOf(tellerLook))));
};
export const layTellerArm = (mould: Mould): void => {
    const sleeve = clay(tellerLook.shirt!);
    mould.tube(sleeve, [[3, 1, 0], [-18, -2, 6], [-40, -4, 8]], (share) => 11 + 5 * share ** 2, 16);
    mould.tube(brass, [[-39, -15, 8], [-41, -4, 24], [-39, 8, 8]], 1.6, 6);
    mould.ball(clay(tellerLook.skin!), -51, -5, 9, 11, 10, 9);
    mould.ball(clay(tellerLook.skin!), -58, 2, 12, 5, 4, 4);
    mould.within(placed(moved(-66, -12, 9), spun(-0.34)), () => { mould.box({ kind: "paper", colour: "#e8d6ae" }, 0, 0, 0, 22, 31, 2, 0.6); mould.slab(clay("#a8433c"), [starOf(0, 0, 8)], 1.6, 1.4, 0.4); });
    mould.ball(clay(tellerLook.skin!), -59, -7, 13, 5, 4, 3.6);
};

const slope = -0.56;
export const pusherAt = { y: -66, z: 194 } as const;
const layShelf = (mould: Mould, long: number, coins: number): void => {
    mould.box(steel, 0, -long / 2, -7, 196, long, 17, 2.4);
    mould.box(brass, 0, 0.4, -5, 196, 2, 4, 0.8);
    const random = seeded(coins);
    for (let coin = 0; coin < coins; coin++) penny(mould, (random() - 0.5) * 176, -8 - random() * (long - 20), 10 + 4 * random(), coin, 0.44);
};
export const coinPusher = (): Mould =>
    model("arcade pusher", (mould) => {
        const [mint, deep]: Skin[] = [clay("#3f8f84"), clay("#295c5a")];
        mould.box(dark, 0, -76, 0, 228, 150, 14, 4);
        mould.box(mint, 0, -76, 12, 220, 146, 130, 9);
        facade(mould, 0, -3, 0, () => {
            mould.slab(deep, [oblong(-98, -132, 98, -26, 18)], -2, 4, 1);
            mould.slab(gilt, [oblong(-102, -136, 102, -22, 21), oblong(-97, -131, 97, -27, 16)], -2, 7, 2);
            for (let ray = 0; ray < 18; ray++) { const [from, to] = [(ray / 18) * whole, ((ray + 0.5) * whole) / 18]; const far = (turn: number): Flat => { const reach = Math.min(92 / Math.abs(Math.cos(turn) || 0.01), 47 / Math.abs(Math.sin(turn) || 0.01)); return [Math.cos(turn) * reach, Math.sin(turn) * reach - 79]; }; mould.slab(clay(ray % 2 ? "#d9a04a" : "#c9694a"), [[[Math.cos(from) * 20, Math.sin(from) * 20 - 79], far(from), far(to), [Math.cos(to) * 20, Math.sin(to) * 20 - 79]]], 1, 2, 0.5); }
            lay(mould, copper, 0, -79, 2, [[0, 0], [33, 0], [33, 7], [27, 7], [24, 4.4], [0, 4.4]], [0, 2, 2, 1.4, 1, 0], 48);
            mould.slab(gilt, [starOf(0, -79, 17)], 5, 4, 1.4);
            mould.slab(steel, [oblong(-34, -22, 34, -2, 7)], 0, 12, 3);
            mould.box(dark, 0, -13, 10, 50, 9, 3, 2);
        });
        mould.box(steel, 0, -76, 140, 230, 154, 7, 3);
        mould.box(clay("#d08b3e"), 0, -146, 146, 214, 8, 146, 2);
        facade(mould, 0, -141, 214, () => { for (let ray = 0; ray < 9; ray++) { const [from, to] = [Math.PI * (1 + ray / 9), Math.PI * (1 + (ray + 0.5) / 9)]; mould.slab(clay("#e8b75c"), [[[Math.cos(from) * 26, Math.sin(from) * 12], [Math.cos(from) * 104, Math.sin(from) * 76], [Math.cos(to) * 104, Math.sin(to) * 76], [Math.cos(to) * 26, Math.sin(to) * 12]]], 0, 2, 0.6); } });
        mould.within(placed(moved(0, -10, 159), spun(slope, 0)), () => {
            mould.box(clay("#54606a"), 0, -64, -12, 208, 128, 10, 2);
            mould.box(steel, 0, 1, -14, 208, 6, 15, 2.4);
            const random = seeded(12);
            for (let coin = 0; coin < 96; coin++) { const back = random(); penny(mould, (random() - 0.5) * 188, 5 - back * 56, -1 + 7 * random() * (0.5 + back), coin, 0.6); }
        });
        mould.within(placed(moved(0, pusherAt.y, pusherAt.z), spun(slope, 0)), () => layShelf(mould, 84, 0));
        for (const side of sides) { mould.box(deep, side * 108, -112, 146, 5, 70, 146, 2); for (const y of [-6, -146]) mould.tube(steel, [[side * 110, y, 144], [side * 110, y, 292]], 3.6, 9); }
        mould.box(mint, 0, -76, 290, 228, 150, 16, 6);
        facade(mould, 0, -4, 302, () => {
            const crest = (grown: number): Flat[] => softly([[-104 + grown, 2], [-104 + grown, -18 + grown], [-52, -26 + grown], [0, -48 + grown], [52, -26 + grown], [104 - grown, -18 + grown], [104 - grown, 2]], [2, 10, 26, 34, 26, 10, 2]);
            mould.slab(gilt, [crest(0)], -8, 10, 3);
            mould.slab(deep, [crest(6)], 0, 4, 1.4);
            for (const [x, y, at] of [[0, -21, 1], [-32, -13, 3], [32, -13, 5], [-62, -9, 4], [62, -9, 6]] as const) lay(mould, at % 3 ? copper : silver, x, y, 3, [[0, 0], [12, 0], [12, 4], [9.6, 4], [8.6, 2.8], [0, 2.8]], [0, 1, 1, 0.8, 0.5, 0], 28);
        });
    });
export const layPusher = (mould: Mould): void => mould.within(placed(spun(Math.PI / 2, 0), spun(slope, 0)), () => layShelf(mould, 62, 26));

const cashierLook: Look = { build: 1, legs: "stand", wears: "dress", shirt: "#c98a94", skin: "#ecbd98", head: "bun", hair: "#b9aca0", glasses: true, asleep: true, hands: [[[13, 8, 18.4], [2.6, 13.4, 18.2]], [[12.4, 9.4, 18.4], [7.4, 6.8, 26.4]]] };
const awned = (mould: Mould, wide: number, z: number, tones: readonly [string, string]): void => {
    const count = 9;
    for (let stripe = 0; stripe < count; stripe++) {
        const skin: Skin = { kind: "cloth", colour: tones[stripe % 2] };
        const [x, each] = [((stripe + 0.5) / count - 0.5) * wide, wide / count];
        mould.within(placed(moved(x, 16, z), spun(-0.72, 0)), () => mould.box(skin, 0, -32, 0, each - 0.6, 66, 4, 1.6));
        facade(mould, x, 15, z + 3, () => mould.slab(skin, [softly([[-each / 2 + 0.4, 0], [each / 2 - 0.4, 0], [each / 2 - 0.4, 14], [0, 22], [-each / 2 + 0.4, 14]], [0.6, 0.6, 8, 10, 8])], 0, 4, 1.4));
    }
};
const changeBooth = (): Mould =>
    model("arcade booth", (mould) => {
        const [mustard, brown]: Skin[] = [clay("#c08a3f"), clay("#6a4030")];
        mould.box(brown, 0, -96, 0, 246, 196, 22, 5);
        for (let board = 0; board < 8; board++) mould.box(clay(["#b9823a", "#c48d42", "#bd873d"][Math.floor(luck(board, 2) * 3)]), (board - 3.5) * 29.4, -96, 20, 28.4, 186, 272, 4);
        mould.box(brown, 0, -90, 291, 252, 216, 14, 5);
        mould.box(clay("#7d4a4c"), 0, -186, 304, 232, 8, 236, 1);
        for (let stripe = 0; stripe < 8; stripe++) mould.box({ kind: "paper", colour: "#9a5f58" }, (stripe - 3.5) * 28, -181, 304, 12, 2, 236, 0.6);
        for (const side of sides) { mould.box(mustard, side * 113, -96, 304, 20, 188, 236, 5); mould.box(brown, side * 100, -6, 304, 7, 12, 222, 2); }
        mould.box(brown, 0, -6, 518, 207, 12, 8, 2);
        mould.box(mustard, 0, -96, 526, 246, 192, 82, 5);
        facade(mould, 0, 0, 567, () => {
            mould.slab(gilt, [oblong(-108, -32, 108, 32, 15)], -2, 7, 2.4);
            mould.slab(clay("#7c2f36"), [oblong(-102, -26, 102, 26, 11)], 3, 4, 1.2);
            mould.within(moved(0, 0, 9), () => lettered(mould, clay("#ecd9ae"), "CHANGE", 0, 0, 33, 3.4));
        });
        awned(mould, 262, 612, ["#8f3a40", "#e2cfa4"]);
        mould.box(brown, 0, -118, 606, 240, 150, 40, 6);
        for (const [x, tall, tone] of [[-82, 9, 0], [-66, 14, 1], [-50, 7, 0], [-74, 5, 1]] as const) for (let coin = 0; coin < tall; coin++) lay(mould, tone ? silver : copper, x + luck(coin, x) * 1.6, tone && tall < 6 ? 12 : -12, 305 + coin * 3, [[0, 0], [7.4, 0], [7.4, 2.8], [0, 2.8]], 0.7, 18);
        lay(mould, gloss("#d9cdb4"), 78, -14, 305, [[0, 0], [9, 0], [10, 4], [10, 19], [8.6, 19], [8, 5], [0, 4]], [0, 1.4, 3, 0.8, 0.8, 2, 0]);
        mould.tube(gloss("#d9cdb4"), curve([87, -14, 320], [99, -14, 316], [87, -14, 309], 9), 1.8, 7);
        for (const [x, z, long] of [[-70, 470, 30], [-52, 474, 22], [-34, 470, 34]] as const) { mould.ball(brass, x, -178, z, 3); mould.tube(steel, [[x, -176, z], [x, -176, z - long]], 1.8, 6); lay(mould, brass, x, -177, z - long - 7, [[0, 0], [5, 0], [5, 4], [0, 4]], 1, 14); }
        facade(mould, 46, -178, 462, () => { mould.slab({ kind: "paper", colour: "#e2d0a8" }, [oblong(-22, -28, 22, 28, 2)], 0, 2, 0.6); mould.slab({ kind: "paper", colour: "#5f8fa0" }, [oblong(-18, -24, 18, 2, 2)], 1, 2, 0.4); for (let day = 0; day < 15; day++) mould.box(brown, (day % 5) * 7 - 14, 9 + Math.floor(day / 5) * 6.4, 1.4, 3, 2.4, 1, 0.5); });
    });
export const layBooth = (toys: Diorama, x: number, y: number, z: number, size: number): void => {
    toys.put(changeBooth(), x, y, { z, size });
    toys.copy(person(cashierLook), placed(moved(x + 4 * size, y - 66 * size, z + 206 * size), sized(5.4 * size), spun(0.2, 1), spun(0.1, 0)));
};

const furs = ["#bd6a80", "#6f9c5c", "#8a6a4c", "#5f87a6", "#cf9a48", "#9d9488"];
export const clawMachine = (): Mould =>
    model("arcade claw", (mould) => {
        const [sun, deep]: Skin[] = [clay("#cf9436"), clay("#a56b2a")];
        mould.box(dark, 0, -72, 0, 162, 144, 14, 4);
        mould.box(sun, 0, -72, 12, 154, 138, 142, 8);
        mould.box(deep, 0, -66, 152, 162, 152, 12, 5);
        facade(mould, 0, -3, 0, () => {
            mould.slab(deep, [oblong(-64, -136, 64, -34, 14)], -2, 4, 1.4);
            mould.slab(dark, [oblong(4, -122, 52, -66, 9)], 1, 3, 1);
            mould.slab(steel, [oblong(8, -118, 48, -88, 6)], 3, 4, 1.4);
            for (const [y, reach] of [[-108, 12], [-72, 9]] as const) mould.slab(cream, [starOf(-32, y, reach)], 1, 4, 1.4);
            for (let light = 0; light < 7; light++) mould.ball(shine(light % 2 ? "#ffb65c" : "#ffe0a0", 0.36), light * 20 - 60, -22, 0, 4.6, 4.6, 4);
        });
        lay(mould, dark, -44, -6, 163, [[0, 0], [12, 0], [9, 5], [0, 6]], 2, 20);
        mould.tube(steel, [[-44, -6, 166], [-39, -4, 188]], 2.4, 7);
        mould.ball(gloss("#bf3f38"), -38, -4, 193, 8, 8, 8);
        for (const [x, tone] of [[24, "#6fa35c"], [48, "#d98f3c"]] as const) lay(mould, gloss(tone), x, -4, 163, [[0, 0], [8, 0], [8, 3], [0, 6]], [0, 1, 2, 0], 20);
        mould.box(clay("#2f7580"), 0, -136, 164, 148, 8, 176, 2);
        for (const [x, z, reach] of [[-52, 318, 6], [-20, 292, 4], [14, 322, 5], [46, 300, 7], [58, 326, 4], [-58, 270, 5], [30, 268, 4]] as const) facade(mould, x, -131, z, () => mould.slab(cream, [starOf(0, 0, reach)], 0, 1.6, 0.5));
        for (const side of sides) { mould.box(clay("#28626d"), side * 74, -106, 164, 5, 64, 176, 2); for (const y of [-6, -134]) mould.tube(steel, [[side * 75, y, 162], [side * 75, y, 338]], 3.4, 9); }
        for (const [row, count] of [[0, 5], [1, 4], [2, 5]] as const) for (let toy = 0; toy < count; toy++) mould.within(placed(moved((toy - (count - 1) / 2) * 29 + 8 * (luck(toy, row) - 0.5), -104 + row * 36, 160 + (2 - row) * 17), spun(0.8 * (luck(toy, row + 4) - 0.5)), spun(0.3 * (luck(toy, row + 7) - 0.5), 1)), () => plush(mould, 0, 0, 0, 1.62 + 0.3 * luck(row, toy), furs[(toy * 2 + row * 3) % furs.length]));
        mould.box(sun, 0, -70, 336, 162, 146, 52, 8);
        mould.tube(steel, [[-72, -60, 330], [72, -60, 330]], 3, 8);
        facade(mould, 0, 3, 362, () => {
            mould.slab(cream, [oblong(-68, -17, 68, 17, 13)], -2, 5, 1.6);
            for (const side of sides) mould.slab(clay("#a8433c"), [starOf(side * 50, 0, 12)], 2, 4, 1.4);
            for (const [x, tone] of [[-22, 0], [0, 3], [22, 4]] as const) { mould.ball(clay(furs[tone]), x, 2, 3, 8.4, 7.6, 5); for (const side of sides) { mould.ball(clay(furs[tone]), x + side * 6.4, -5, 2, 3.4, 3.4, 3); mould.ball(dark, x + side * 3, 0, 8, 1, 1.2, 0.8); } }
        });
    });
export const layClaw = (mould: Mould): void => {
    mould.within(spun(Math.PI / 2, 0), () => lay(mould, steel, 0, 0, -7, [[0, 0], [9, 0], [10, 5], [6, 11], [0, 12]], [0, 2, 3, 2, 0], 22));
    for (const [side, z] of [[-1, 2], [1, 2], [0, 7]] as const) mould.tube(steel, [[side * 6, 5, z], [side * 15, 15, z * 1.6], [side * 13, 26, z * 1.4], [side * 4, 32, z]], (share) => 2.6 - 0.8 * share, 8);
};

export const videoGame = (): Mould =>
    model("arcade video", (mould) => {
        const [plum, deep]: Skin[] = [clay("#7d4a72"), clay("#5a3355")];
        const side = softly([[-128, 0], [-2, 0], [-2, -168], [10, -178], [10, -196], [-16, -206], [-34, -304], [-4, -326], [-4, -372], [-128, -378]], [6, 6, 8, 6, 6, 4, 6, 6, 8, 10]);
        for (const x of [-56, 64]) facade(mould, x, 0, 0, () => mould.slab(plum, [side], 0, 8, 2.6), Math.PI / 2);
        mould.box(deep, 0, -66, 4, 112, 122, 164, 3);
        mould.box(deep, 0, -88, 166, 112, 78, 206, 3);
        mould.within(placed(moved(0, -8, 170), spun(-0.24, 0)), () => { mould.box(clay("#c98a4a"), 0, -4, 0, 112, 34, 12, 4); mould.tube(steel, [[-30, -4, 10], [-28, -2, 26]], 2.2, 7); mould.ball(gloss("#bf3f38"), -28, -2, 30, 6.4, 6.4, 6.4); for (const [button, tone] of ["#e0b04a", "#6fa35c", "#d9744a"].entries()) lay(mould, gloss(tone), 8 + button * 16, -4, 11, [[0, 0], [5.4, 0], [5.4, 2], [0, 4]], [0, 1, 1.4, 0], 16); });
        mould.within(placed(moved(0, -28, 254), spun(-Math.PI / 2 - 0.18, 0)), () => {
            mould.slab(dark, [oblong(-56, -52, 56, 50, 6), oblong(-45, -40, 45, 34, 12)], -4, 10, 3);
            mould.slab(gloss("#1c2740"), [oblong(-47, -42, 47, 36, 13)], -4, 3, 1);
        });
        mould.box(shine("#f0a04c", 0.3), 0, -12, 326, 110, 14, 42, 4);
        facade(mould, 0, -3, 347, () => { for (const x of [-34, 0, 34]) mould.slab(clay("#7a2f4c"), [starOf(x, 0, x ? 9 : 15)], -2, 4, 1.2); });
        facade(mould, 0, -4, 0, () => { mould.slab(clay("#c98a4a"), [starOf(0, -106, 34)], -2, 4, 1.4); mould.slab(dark, [oblong(-18, -58, 18, -22, 5)], -2, 4, 1.2); for (const x of [-7, 7]) mould.box(brass, x, -42, 1, 4, 14, 2, 0.8); });
    });

import type { Paint } from "../Scenery.ts";
import { clamp } from "../Geometry.ts";
import type { BoardSpec, Stir } from "../TreasureTrail/Boards/Board.ts";
import { eager, gustAt, placing, shy, splash } from "../TreasureTrail/Boards/Pieces.ts";
import { drawGlow, ease } from "../Theme.ts";
import { deer, duck, duckling, rabbit } from "./Beasts.ts";
import type { Arms, Look } from "./Folk.ts";
import { person } from "./Folk.ts";
import { arm, barrel, coveBoot, flame, galleon, gull, hump, sails, serpentHead, sheep, wake } from "./IsleModels.ts";
import { froth } from "./Isle.ts";
import { spout, turtle, whale } from "./LagoonLand.ts";
import { boat } from "./Models.ts";
import type { Flat, Mould, Skin } from "./Mould.ts";
import { lumps, placed, sized, spun } from "./Mould.ts";
import { strung } from "./Outdoors.ts";
import { crab } from "./Seaside.ts";
import { drawPlume, drawPuff, steam } from "./Smoke.ts";
import type { Box, Build } from "./Toys.ts";
import { hasToys, isFinding } from "./Toys.ts";

const standing = (shape: (toys: Parameters<Build>[0]) => void, size = 1, way = 1): Build => (toys) => toys.upright(0, 0, 0, () => toys.loose.within(sized(size * way, size, size), () => shape(toys)));
const swirl: Build = ({ loose }) => {
    for (const [start, far, long, thick, colour] of [[0, 43, 3.6, 3.4, "#f4fffc"], [2.2, 40, 3.2, 2.7, "#dff9fa"], [4.1, 44, 3.4, 3, "#f4fffc"], [1.1, 27, 2.4, 1.9, "#bdeef6"], [3.4, 29, 2.2, 1.7, "#bdeef6"], [5.4, 26, 2.5, 1.8, "#bdeef6"]] as const)
        froth(loose, Array.from({ length: 40 }, (_, step): Flat => {
            const share = step / 39;
            const [turn, reach] = [start + share * long, 5 + (far - 5) * share ** 1.35];
            return [Math.cos(turn) * reach, Math.sin(turn) * reach];
        }), 0.6, 1, (share) => 0.1 + thick * Math.sin(Math.PI * share ** 1.3) ** 0.9 * (0.5 + 0.6 * share), false, colour);
};
const cloud = (variant: number): Build => (toys) => toys.facing(0, 0, 26, () => {
    const spots = [
        [[0, 0, 24], [27, 5, 19], [-24, 7, 16], [10, -12, 18], [-41, 12, 10], [47, 11, 11]],
        [[-13, 1, 21], [13, -5, 25], [35, 8, 13], [-33, 10, 11]],
        [[-46, 9, 13], [-22, 0, 21], [6, 4, 18], [30, -3, 20], [54, 9, 12], [-2, -9, 14]],
    ][variant];
    spots.forEach(([x, y, reach], place) => toys.loose.blob({ kind: "cotton", colour: "#e9f1fc" }, x, y, 0, reach, reach * 0.78, reach * 0.7, 0.22, place * 3.3 + variant, 1.7, 26));
});
const coat: Skin = { kind: "clay", colour: "#38333f" };
const crow = (peck: number): Build => standing(({ loose }) => {
    loose.blob(coat, 0, 0, 6, 6.6, 4, 4.4, 0.08, 1, 1.2, 16);
    loose.tube(coat, [[-4, 0, 6.4], [-12, 0, 4]], (share) => 2.9 - 1.2 * share, 8);
    loose.ball(coat, 5.4, 0.6, 11 - peck * 6, 3.7);
    loose.tube({ kind: "enamel", colour: "#f5a524" }, [[8.2, 0.8, 11 - peck * 6], [13, 1, 9.8 - peck * 7]], (share) => 1.6 - 1.1 * share, 7);
    loose.ball({ kind: "enamel", colour: "#fffbe8" }, 6.8, 3.6, 12 - peck * 6, 1);
}, 1.05);
const winged = (lift: number): Build => (toys) => toys.loose.within(placed(sized(0.95), spun(-0.5)), () => gull(toys.loose, lift, "#38333f", "#24202b"));
const folk = (look: Look, arms: Arms, turn = 0): Build => (toys) => toys.put(person({ ...look, arms }), 0, 0, { size: 0.68, turn });
const posed = <Name extends string>(name: Name, look: Look, from: Arms, to: Arms, turn: number, ends = turn) => Object.fromEntries([0, 1, 2, 3].map((step): [string, { box: Box; build: Build }] => [`${name}${step}`, { box: [56, 54, 14, 4], build: folk({ ...look, to: [to, step / 3] }, from, turn + ((ends - turn) * step) / 3) }])) as Record<`${Name}${0 | 1 | 2 | 3}`, { box: Box; build: Build }>;
const maid: Look = { wears: "dress", shirt: "#4f8fd8", head: "long", hair: "#d3ad6a" };
const lad: Look = { build: 2, shirt: "#e8805c", trousers: "#6a5145", head: "straw", hat: "#e8c66a", beard: "moustache", hair: "#77492d" };
const pirate: Look = { build: 2, shirt: "#f3ead8", trousers: "#46537a", head: "turban", hat: "#dd4048", beard: "full", hair: "#77492d" };
const banner = (phase: number): Build => standing(({ loose }) => loose.sheet({ kind: "cloth", colour: "#e0364a" }, 16, 5, (across, down) => {
    const wave = Math.sin(across * 6.4 - (phase / 4) * Math.PI * 2);
    return [across * 22, wave * 2.4 * across, -down * 12.4 * (1 - across * 0.22) - across * 1.6 + wave * across * 1.4];
}));
const surf = (variant: number): Build => ({ loose }) => {
    for (const [off, thick, colour] of [[0, 2.7, "#f7fffb"], [9, 1.3, "#f7fffb"]] as const)
        froth(loose, Array.from({ length: 30 }, (_, step): Flat => [(step / 29 - 0.5) * (88 - off * 2), off + Math.sin((step / 29) * Math.PI) * -8 + 6 * lumps((step / 29) * 2.6, variant * 3, off)]), 0.4, 1.1, (share) => 0.1 + thick * Math.sin(Math.PI * share) ** 0.8 * (0.75 + 0.7 * lumps(share * 6, variant, 4.5)), false, colour);
};
const fin = (mould: Mould): void => {
    mould.sheet({ kind: "enamel", colour: "#5d6f86" }, 8, 9, (across, down) => [-11 + 22 * across * down + 8 * (1 - down) ** 1.5, (across - 0.5) * 3 * down, 21 - 22 * down]);
    wake(mould, 14, 5);
};
const ferryBoat: Build = (toys) => {
    toys.put(boat(false), 0, 0, { size: 1.62, tint: "#d8452f", z: 0 });
    toys.upright(-6, 0, 16, () => {
        for (const [x, y] of [[-24, -13], [24, -13], [-24, 13], [24, 13]]) toys.loose.post({ kind: "wood", colour: "#c08a50" }, x, y, 0, 1.6, y < 0 ? 34 : 29, 0.6);
        for (let strip = 0; strip < 8; strip++) toys.loose.sheet({ kind: "cloth", colour: strip % 2 ? "#fff3dc" : "#f2a21e" }, 4, 10, (across, down) => [-30 + (strip + across) * 7.5, -17 + down * 36, 35 - down * 6 - Math.max(0, down - 0.86) * 34 + Math.sin(down * Math.PI) * 2]);
    });
};

const things = {
    galleon: { box: [350, 190, 38, 58], build: standing(({ loose }) => galleon(loose, "#e2383a", "#29242c"), 1.18) },
    trader: { box: [230, 124, 24, 18], build: standing(({ loose }) => galleon(loose, "#2f86d0", "#f2b32a"), 0.74, -1) },
    skiff: { box: [96, 60, 4, 4], build: (toys) => toys.put(boat(false), 0, 0, { size: 0.92, turn: 0.2, tint: "#f2a21e" }) },
    dinghy: { box: [130, 84, 12, 18], build: (toys) => toys.put(boat(true), 0, 0, { size: 0.72, turn: -0.4, tint: "#2f9a8c", other: "#fff3dc" }) },
    arm0: { box: [140, 100, 20, 14], build: standing(({ loose }) => arm(0)(loose)) },
    arm1: { box: [170, 116, 28, 28], build: standing(({ loose }) => arm(1)(loose)) },
    arm2: { box: [130, 90, 16, 24], build: standing(({ loose }) => arm(2)(loose)) },
    headleft: { box: [140, 96, 22, 6], build: standing(({ loose }) => serpentHead(loose), 1.05, -1) },
    headright: { box: [140, 96, 22, 26], build: standing(({ loose }) => serpentHead(loose), 1.05) },
    hump0: { box: [96, 64, 6, 6], build: standing(({ loose }) => hump(loose, 19)) },
    hump1: { box: [84, 56, 5, 6], build: standing(({ loose }) => hump(loose, 14)) },
    hump2: { box: [70, 46, 4, 5], build: standing(({ loose }) => hump(loose, 9.5)) },
    finleft: { box: [64, 44, 6, 8], build: standing(({ loose }) => fin(loose), 1, -1) },
    finright: { box: [64, 44, 6, 8], build: standing(({ loose }) => fin(loose)) },
    whirl: { box: [96, 96], build: swirl },
    sails: { box: [104, 104], floats: true, build: (toys) => toys.facing(0, 0, 0, () => sails(toys.loose)) },
    gull0: { box: [44, 40], floats: true, build: (toys) => toys.loose.within(sized(1.05), () => gull(toys.loose, -0.5)) },
    gull1: { box: [44, 40], floats: true, build: (toys) => toys.loose.within(sized(1.05), () => gull(toys.loose, 0.3)) },
    gull2: { box: [44, 40], floats: true, build: (toys) => toys.loose.within(sized(1.05), () => gull(toys.loose, 1)) },
    cloud0: { box: [150, 90], floats: true, build: cloud(0) },
    cloud1: { box: [150, 90], floats: true, build: cloud(1) },
    cloud2: { box: [160, 90], floats: true, build: cloud(2) },
    flame0: { box: [40, 48, 10], floats: true, build: flame(0) },
    flame1: { box: [40, 48, 10], floats: true, build: flame(1) },
    flame2: { box: [40, 48, 10], floats: true, build: flame(2) },
    ferry: { box: [210, 110, 14, 14], build: ferryBoat },
    sheepright0: { box: [56, 44, 6, 6], build: (toys) => toys.put(sheep(0, 0), 0, 0, {}) },
    sheepright1: { box: [56, 44, 6, 6], build: (toys) => toys.put(sheep(0, 0.5), 0, 0, {}) },
    sheepright2: { box: [56, 44, 6, 6], build: (toys) => toys.put(sheep(0, 1), 0, 0, {}) },
    sheepleft0: { box: [56, 44, 6, 6], build: (toys) => toys.put(sheep(0, 0), 0, 0, { turn: Math.PI }) },
    sheepleft1: { box: [56, 44, 6, 6], build: (toys) => toys.put(sheep(0, 0.5), 0, 0, { turn: Math.PI }) },
    sheepleft2: { box: [56, 44, 6, 6], build: (toys) => toys.put(sheep(0, 1), 0, 0, { turn: Math.PI }) },
    crow0: { box: [44, 34, 6, 2], build: crow(0) },
    crow1: { box: [44, 34, 6, 2], build: crow(1) },
    crowup: { box: [44, 40], floats: true, build: winged(0.9) },
    crowdown: { box: [44, 40], floats: true, build: winged(-0.4) },
    ...posed("maid", maid, "rest", "wave", 0.3),
    ...posed("lad", lad, "hips", "cheer", -0.4),
    ...posed("digs", pirate, "carry", "reach", 0.9),
    ...posed("finds", pirate, "carry", "cheer", 0.9, 0.2),
    spade: { box: [40, 60, 14], floats: true, build: (toys) => toys.facing(0, 0, 0, () => {
        toys.loose.tube({ kind: "wood", colour: "#c08a50" }, [[0, -6, 0], [0, -34, 0]], 1.5, 8);
        toys.loose.tube({ kind: "wood", colour: "#8a5a34" }, [[-4, -34, 0], [4, -34, 0]], 1.6, 8);
        toys.loose.slab({ kind: "metal", colour: "#c3cad2" }, [[[-5, -9], [5, -9], [5, 1], [0, 6], [-5, 1]]], -1, 2, 0.8);
    }) },
    grain: { box: [14, 14], floats: true, build: ({ loose }) => loose.ball({ kind: "sand", colour: "#dcb67c" }, 0, 0, 0, 2.7) },
    boot: { box: [36, 36], floats: true, build: (toys) => toys.put(coveBoot(), 0, 6, { tint: "#8a5a3c", z: 0 }) },
    barrel: { box: [40, 40], floats: true, build: (toys) => toys.put(barrel(), 0, 6, { size: 1.05, z: 0 }) },
    bunting: { box: [100, 56, -6], floats: true, build: (toys) => strung(toys, [-32, 6, 0], [32, -6, 0], "pennants", { sag: 7, size: 0.42 }) },
    banner0: { box: [56, 32, 4, 10], floats: true, build: banner(0) },
    banner1: { box: [56, 32, 4, 10], floats: true, build: banner(1) },
    banner2: { box: [56, 32, 4, 10], floats: true, build: banner(2) },
    banner3: { box: [56, 32, 4, 10], floats: true, build: banner(3) },
    surf0: { box: [104, 44], build: surf(0) },
    surf1: { box: [104, 44], build: surf(1) },
    surf2: { box: [104, 44], build: surf(2) },
    whale: { box: [170, 96, 14, 4], build: (toys) => toys.put(whale(), 0, 0, { size: 0.5, z: 0 }) },
    spout0: { box: [56, 60, 20], floats: true, build: (toys) => toys.loose.within(sized(0.55), () => spout(0)(toys)) },
    spout1: { box: [56, 60, 20], floats: true, build: (toys) => toys.loose.within(sized(0.55), () => spout(1)(toys)) },
    turtle: { box: [60, 60], build: (toys) => toys.put(turtle(), 0, 0, { size: 0.5, z: 0 }) },
    rabbit: { box: [40, 36, 6, 2], build: (toys) => toys.put(rabbit(0), 0, 0, { size: 0.42 }) },
    rabbitleaps: { box: [44, 36, 6, 2], build: (toys) => toys.put(rabbit(0, true), 0, 0, { size: 0.42 }) },
    deer0: { box: [64, 66, 14, 4], build: (toys) => toys.put(deer(0, 0), 0, 0, { size: 0.56 }) },
    deer1: { box: [64, 66, 14, 4], build: (toys) => toys.put(deer(0, 1 / 3), 0, 0, { size: 0.56 }) },
    deer2: { box: [64, 66, 14, 4], build: (toys) => toys.put(deer(0, 2 / 3), 0, 0, { size: 0.56 }) },
    deer3: { box: [64, 66, 14, 4], build: (toys) => toys.put(deer(0, 1), 0, 0, { size: 0.56 }) },
    duck: { box: [36, 34, 4, 2], build: (toys) => toys.put(duck(0, true), 0, 0, { size: 0.42, z: 0 }) },
    duckling: { box: [24, 22, 2], build: (toys) => toys.put(duckling(true), 0, 0, { size: 0.42, z: 0 }) },
    drop: { box: [16, 26], floats: true, build: (toys) => toys.facing(0, 0, 0, () => toys.loose.ball({ kind: "cotton", colour: "#ffffff" }, 0, 0, 0, 1.8, 6.4, 1.4)) },
    ...posed("sits", { ...lad, shirt: "#f0b440", hat: "#c9824a", legs: "sit", build: 1, beard: undefined }, "lap", "cheer", 0.9),
    crab: { box: [36, 30, 2], build: (toys) => toys.put(crab(), 0, 0, { size: 0.5 }) },
} satisfies Record<string, { box: Box; build: Build; floats?: boolean }>;
type Thing = keyof typeof things;
const place = placing("cove", things);

export const drawFerry = (context: Paint, x: number, y: number, now: number): boolean => {
    if (!hasToys()) return false;
    place(context, "ferry", x, y + 14 + Math.sin(now / 700) * 1.6, { turn: Math.sin(now / 900) * 0.02 });
    return true;
};

export const coveLamps: BoardSpec["lamps"] = [[468, 466, 48], [567, 442, 48], [617, 528, 48], [588, 616, 48], [470, 600, 48], [488, 318, 48], [252, 340, 70], [58, 326, 44], [40, 518, 44], [508, 453, 56], [450, 549, 44], [452, 312, 34], [744, 557, 46], [868, 591, 46], [706, 269, 40], [1612, 291, 46], [1534, 675, 44], [74, 790, 40], [226, 819, 50], [700, 875, 44], [1190, 871, 44], [1626, 755, 44], [1760, 813, 44], [1548, 825, 44], [1562, 730, 44], [1604, 842, 44], [1694, 703, 110], [1846, 406, 92, "#ff7a2a"], [1124, 372, 60], [1186, 708, 40], [1252, 700, 60], [1656, 680, 70], [82, 246, 36]];

const flock = (context: Paint, now: number, stir: Stir): void => {
    for (let each = 0; each < 3; each++) {
        const trip = now / 8000;
        const lap = (trip % 1) * 8 - each * 0.8;
        const crossed = clamp(lap - 0.6, 0, 1);
        const way = Math.floor(trip) % 2 ? -1 : 1;
        const [x, y] = [212 - each * 6 + way * (crossed - 0.5) * [48, 82, 54][each], 550 + each * 17];
        const [joy, turned] = [stir.joy(x, y), Math.cos(clamp((lap - 0.05) / 0.4, 0, 1) * Math.PI) * -way];
        const hop = Math.sin(crossed * Math.PI) * 21 + Math.abs(Math.sin(now / 160 + each)) * eager(joy) * 12;
        const low = Math.min(0.5 + Math.sin(now / 1100 + each * 2) * 7, lap - 2, (1 - (trip % 1)) * 24, 1 - Math.min(joy, 1 - joy) * 12);
        place(context, `sheep${turned > 0 ? "right" : "left"}${Math.round(clamp(low, 0, 1) * 2)}` as Thing, x, y - hop, { wide: Math.max(0.35, Math.abs(turned)) });
    }
};

const village = (context: Paint, now: number, stir: Stir): void => {
    const scared = shy(stir.since(454, 686));
    if (scared) place(context, Math.sin(now / 45) > 0 ? "crowup" : "crowdown", 454 + scared * 84, 654 - scared * 74, { strength: 1 - scared });
    else place(context, Math.sin(now / 640) > 0.86 ? "crow1" : "crow0", 454, 661);
    for (const [who, x, y, own] of [["lad", 551, 493, 5], ["maid", 573, 501, 3]] as const) {
        const [joy, age] = [eager(stir.joy(x, y)), (now + own * 1300) % 8000];
        place(context, `${who}${Math.round(Math.max(Math.min(1, joy * 4), clamp(Math.min(age, 1500 - age) / 170, 0, 1)) * 3)}` as Thing, x, y - Math.abs(Math.sin(now / 150 + own)) * joy * 14);
    }
    place(context, "bunting", 514, 414, { high: 1 + 0.05 * Math.sin(now / 700) + gustAt(now, 514) * 0.24 * Math.sin(now / 90) });
    place(context, `banner${Math.floor(now / 150) % 4}` as Thing, 261, 267);
    for (let each = 0; each < 6; each++) {
        const share = (now / 900 + each / 6) % 1;
        place(context, "drop", 37 + ((each * 7) % 15) + share * 2, 389 + 34 * share ** 1.7, { size: 0.6 + 0.4 * share, strength: Math.min(1, share * 5, (1 - share) * 6) * 0.9 });
        if (each < 3) drawPuff(context, ["#ffffff", "#bfe2ee"], each, 34 + each * 9 + Math.sin(now / 500 + each * 2) * 2, 427, 13 + 2 * Math.sin(now / 260 + each * 2.2));
    }
    const hidden = shy(stir.since(536, 744));
    place(context, hidden && hidden < 1 ? "rabbitleaps" : "rabbit", 532 + hidden * 26, 752 - Math.sin(hidden * Math.PI) * 9, { strength: 1 - hidden });
    place(context, `deer${Math.round(clamp(Math.min((0.3 - Math.sin(now / 2900)) * 9, 1 - shy(stir.since(92, 366)) * 4), 0, 1) * 3)}` as Thing, 92, 366);
};

const digger = (context: Paint, now: number, stir: Stir): void => {
    const [x, y, age] = [1364, 356, now % 11000];
    const beat = (age / 1000) % 1;
    const digs = age < 7000;
    const lift = digs ? Math.sin(beat * Math.PI) ** 2 : 0;
    const hop = Math.abs(Math.sin(now / 150)) * eager(stir.joy(x, y)) * 13;
    place(context, (digs ? `digs${Math.round(lift * 3)}` : `finds${Math.round(clamp(Math.min(age - 7000, 8900 - age) / 200, 0, 1) * 3)}`) as Thing, x, y - hop);
    place(context, "spade", x - 25 + lift * 7, y + 1 - lift * 12 - (digs ? hop : 0), { turn: 0.9 - lift * 0.4, size: 0.8 });
    if (digs) {
        for (const reach of [0, 1, 2]) if (beat > 0.4) place(context, "grain", x - 18 + (beat - 0.4) * (28 + reach * 16), y - 12 - Math.sin((beat - 0.4) * 5.2) * (22 + reach * 6), { strength: Math.min(1, (1 - beat) * 5) });
        return;
    }
    const thrown = clamp((age - 8700) / 900, 0, 1);
    const held = ease(clamp((age - 7000) / 280, 0, 1));
    if (thrown < 1) return place(context, "boot", x + thrown * 40 - (1 - held) * 20, y - 4 - held * 27 - Math.sin(thrown * Math.PI) * 34 + thrown * thrown * 71, { turn: thrown * 7 - (1 - held), size: 0.6 + 0.4 * held });
    const rippled = clamp((age - 9600) / 1200, 0, 1);
    if (rippled < 1) place(context, "surf0", x + 40, y + 42, { size: 0.16 + rippled * 0.4, strength: 0.9 * (1 - rippled) });
};

const juggled = (context: Paint, now: number): void => {
    for (const lead of [0, 900]) {
        const toss = ((now % 19000) - 400 - lead) / 1800;
        if (!isFinding() && (toss < -0.2 || toss >= 4.6)) continue;
        const [held, sunk] = [clamp(toss, 0, 3.999), Math.max(-toss, toss - 4) / 0.2];
        const [from, to] = Math.floor(held) % 2 ? [1165, 1058] : [1058, 1165];
        const share = held % 1;
        context.save();
        context.beginPath();
        context.rect(1000, 440, 230, 198);
        if (sunk > 0) context.clip();
        if (sunk < 1) place(context, "barrel", from + (to - from) * share, 600 + (from === 1165 ? 10 - 20 * share : 20 * share - 10) - Math.sin(share * Math.PI) * 58 + Math.max(0, sunk) * 66, { turn: toss * 5 });
        context.restore();
        splash(context, "#eafaff", 1058, 638, (toss + 0.2) / 0.4);
        splash(context, "#eafaff", 1058, 638, (toss - 4.1) / 0.4);
    }
};

const waves = [[744, 720, -1.28], [765, 516, -1.37], [939, 642, -0.44], [1125, 522, 0.31], [1332, 378, -0.13], [1368, 750, 2.04], [1380, 234, -2.26], [1482, 501, 2.69], [1494, 975, 0.41], [1713, 351, -1.16], [1746, 972, -0.36], [1770, 456, 1.53], [1842, 360, 3.04], [1893, 825, -0.83]] as const;
const shore = (context: Paint, now: number): void =>
    waves.forEach(([x, y, turn], each) => {
        const share = (now / 5200 + each * 0.37) % 1;
        const away = 17 * (1 - share) ** 1.6;
        place(context, `surf${each % 3}` as Thing, x - Math.sin(turn) * away, y + Math.cos(turn) * away, { turn, strength: Math.min(1, share * 5) * (1 - share) ** 0.7 * 0.9, size: 0.86 + 0.14 * (each % 2) });
    });

const turnedBy = (ahead: number, least: number): number => (ahead < 0 ? -1 : 1) * clamp(Math.abs(ahead) * 3, least, 1);

const swimmers = (context: Paint, now: number, stir: Stir): void => {
    const blown = ((((now / 70000 + 0.35) % 1) - 0.78) * 70000) / 7400;
    if (blown > 0 && blown < 1) {
        const out = Math.min(1, blown * 7, (1 - blown) * 7);
        place(context, "whale", 1512, 176 + (1 - out) * 12 + Math.sin(now / 900) * 2, { strength: out, high: 0.7 + 0.3 * out });
        if (blown > 0.3 && blown < 0.62) place(context, now % 260 < 130 ? "spout0" : "spout1", 1497, 160, { strength: Math.min(1, (blown - 0.3) * 20, (0.62 - blown) * 12), high: Math.min(1, (blown - 0.3) * 12) });
    }
    const round = now / 11000;
    place(context, "turtle", 1258 + Math.cos(round) * 58, 776 + Math.sin(round) * 16, { turn: Math.atan2(Math.cos(round) * 16, -Math.sin(round) * 58), strength: 0.94 });
    for (const [each, thing] of (["duck", "duckling", "duckling"] as const).entries()) {
        const turn = now / 3600 - each * 0.86 + Math.sin(now / 5200) * 0.4;
        place(context, thing, 1582 + Math.cos(turn) * 16, 783 + Math.sin(turn) * 8 - Math.abs(Math.sin(now / 150 + each)) * eager(stir.joy(1582, 786)) * 8, { wide: turnedBy(-Math.sin(turn), 0.5) });
    }
    const cheered = eager(stir.joy(1628, 700));
    place(context, `sits${Math.round(Math.min(1, cheered * 4) * 3)}` as Thing, 1626, 700 - Math.abs(Math.sin(now / 150)) * cheered * 10);
    const buried = shy(stir.since(985, 900));
    if (buried < 1) place(context, "crab", 985 + Math.sin(now / 1700) * 16, 886 - Math.abs(Math.sin(now / 90)) * 1.4 * Math.abs(Math.cos(now / 1700)), { strength: 1 - buried, high: 1 - buried * 0.5 });
};

const salute = (context: Paint, x: number, y: number, joy: number): void => {
    for (let gun = 0; joy && gun < 5; gun++) {
        const shot = (1 - joy) * 2.4 - gun * 0.22;
        if (shot <= 0 || shot >= 1) continue;
        context.globalAlpha = Math.min(1, shot * 10) * (1 - shot);
        for (const [far, size] of [[10, 0.5], [26, 0.8], [44, 0.6]]) drawPuff(context, steam, gun + far, x + (gun - 2) * (22 + 9 * shot), y + 19 + far * (1 - (1 - shot) ** 3), 36 * size * (0.6 + shot));
    }
    context.globalAlpha = 1;
};

export const coveLife = (context: Paint, now: number, stir: Stir): void => {
    shore(context, now);
    const share = (now / 70000 + 0.35) % 1;
    place(context, "trader", 1960 - share * 1220, 148 + Math.sin(now / 1100) * 2, { strength: Math.min(1, share * 12, (1 - share) * 8), turn: Math.sin(now / 1500) * 0.018 });
    for (const reach of [50, 24]) drawGlow(context, 1020, 716, reach, "#0a3f9c");
    place(context, "whirl", 1020, 716, { turn: now / 1500 });
    [0, 1, 2].forEach((each) => {
        const [x, y] = [[1072, 640], [1112, 628], [1152, 650]][each];
        const joy = eager(stir.joy(x, y));
        place(context, `arm${each}` as Thing, x, y, { turn: Math.sin(now / 1300 + each * 1.7) * 0.09 + Math.sin(now / 170 + each) * joy * 0.16, high: 1 + Math.sin(now / 1700 + each * 2.3) * 0.05 + joy * 0.16 });
    });
    juggled(context, now);
    swimmers(context, now, stir);
    const swum = 962 + Math.sin(now / 9000) * 50;
    const turned = Math.cos(now / 9000);
    const [way, up] = [turned > 0 ? 1 : -1, Math.min(1, Math.abs(turned) * 13)];
    if (up > 0.05) {
        for (let each = 2; each >= 0; each--) place(context, `hump${each}` as Thing, swum - way * (44 + each * 40 - each * each * 4), 262 + Math.sin(now / 800 - each * 1.1) * 3, { high: up, strength: up });
        place(context, way > 0 ? "headright" : "headleft", swum + way * 20, 264 + Math.sin(now / 800 + 1) * 3, { turn: Math.sin(now / 1200) * 0.04, high: up, strength: up });
    }
    place(context, "skiff", 1122, 772 + Math.sin(now / 1100) * 2, { turn: Math.sin(now / 1400) * 0.03 });
    place(context, "dinghy", 748, 786 + Math.sin(now / 1000) * 2, { turn: Math.sin(now / 1300 + 1) * 0.03 });
    place(context, "galleon", 1252, 716 + Math.sin(now / 900) * 3, { turn: Math.sin(now / 1700) * 0.016 });
    salute(context, 1252, 716, stir.joy(1250, 690));
    const glare = Math.sin(Math.PI * Math.min(1, (now % 13000) / 1700));
    if (glare > 0.02) for (const eye of [1106, 1142]) drawGlow(context, eye, 366, 30 * glare, "#ff3b3b");
    flock(context, now, stir);
    village(context, now, stir);
    digger(context, now, stir);
    const angle = now / 2600;
    place(context, Math.sin(angle) > 0 ? "finleft" : "finright", 1480 + Math.cos(angle) * 46, 440 + Math.sin(angle) * 18, { wide: Math.abs(turnedBy(Math.sin(angle), 0.3)) });
    place(context, "sails", 288, 548, { turn: now / 2400 });
    const pulse = 0.5 + 0.5 * Math.sin(now / 700);
    drawGlow(context, 1694, 703, 40 + pulse * 16, "#ffd76a");
    drawGlow(context, 1846, 402, 40 + Math.sin(now / 500) * 5, "#ff7a2a");
    drawPlume(context, ["#eef1f5", "#a9b3c1"], 1846, 398, now, 0.8);
    drawPlume(context, steam, 552, 390, now, 0.4);
    const [from, blend] = [Math.floor(now / 170), (now / 170) % 1];
    place(context, `flame${from % 3}` as Thing, 1656, 688, { strength: 1, high: 1 + 0.1 * Math.sin(now / 130) });
    place(context, `flame${(from + 1) % 3}` as Thing, 1656, 688, { strength: blend, high: 1 + 0.1 * Math.sin(now / 130) });
    drawGlow(context, 1656, 680, 30 + Math.sin(now / 210) * 4, "#ffb347");
    [0, 1, 2].forEach((each) => {
        const drift = (now / 160000 + each * 0.37 + 0.2) % 1;
        const strength = Math.min(1, drift * 9, (1 - drift) * 9);
        place(context, `cloud${each}` as Thing, 720 + drift * 1300, 74 + ((each * 34) % 50), { strength });
    });
    for (let each = 0; each < 4; each++) {
        const glide = now / 5200 + each * 1.4;
        const [x, y] = [800 + Math.cos(glide) * (70 + each * 14), 440 + Math.sin(glide) * 26 - each * 66];
        const beat = Math.sin(now / 180 + each) + 0.35 * Math.sin(now / 900 + each * 2);
        const wide = Math.sin(glide) > 0 ? -1 : 1;
        place(context, beat > 0.55 ? "gull2" : beat > -0.4 ? "gull1" : "gull0", x, y, { turn: Math.atan2(Math.cos(glide) * 26 * wide, Math.abs(Math.sin(glide)) * (70 + each * 14)), wide, size: 0.86 });
    }
};

import type { Paint, Spot } from "../Scenery.ts";
import { glint, ring } from "../Scenery.ts";
import { clamp, mix } from "../Geometry.ts";
import type { BoardSpec, Stir } from "../TreasureTrail/Boards/Board.ts";
import { eager, notes, onCurve, placing, shy, snore, splash } from "../TreasureTrail/Boards/Pieces.ts";
import { alpha, drawGlow, phaseOf } from "../Theme.ts";
import { both, egg, sculpt, sides } from "./Clay.ts";
import { fish } from "./Beasts.ts";
import type { Look } from "./Folk.ts";
import { person } from "./Folk.ts";
import { covePalm } from "./IsleModels.ts";
import { froth } from "./Isle.ts";
import { hutOnStilts, spout, whale } from "./LagoonLand.ts";
import { bubbles, fires, molten, vents } from "./LavaLagoonIsle.ts";
import { flicker, lightUp } from "./Light.ts";
import type { Flat, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { longBoat } from "./Outdoors.ts";
import { whole } from "./Props.ts";
import { crab } from "./Seaside.ts";
import { drawPlume, drawPuff } from "./Smoke.ts";
import type { Build, Wanted } from "./Toys.ts";
import { hasToys, isFinding } from "./Toys.ts";

type Toys = Parameters<Build>[0];
const standing = (shape: (toys: Toys) => void, size = 1): Build => (toys) => toys.upright(0, 0, 0, () => toys.loose.within(sized(size), () => shape(toys)));
const facing = (shape: (toys: Toys) => void): Build => (toys) => toys.facing(0, 0, 0, () => shape(toys));
const enamel = (colour: string, glow = 0): Skin => ({ kind: "enamel", colour, glow });
const loop = (wide: number, deep: number, steps = 30): Flat[] => Array.from({ length: steps }, (_, step): Flat => [Math.cos((step / steps) * whole) * wide, Math.sin((step / steps) * whole) * deep]);

const flame = (variant: number): Build => facing(({ loose }) => {
    for (const [colour, wide, high, up] of [["#ff5a0c", 6.8, 14, 1], ["#ffa51e", 4.6, 9.4, 3], ["#ffe88a", 2.4, 5, 5]] as const) loose.blob({ kind: "clay", colour, glow: 0.12 }, (variant - 1) * 1.1, -high * 0.8, up, wide, high, 3, 0.24, variant * 4 + up, 1.6, 16);
});
const capybaras = [[582, 738, 1, 1, "#a9744c", "#c08a5c"], [632, 750, -1, 0.84, "#c08e60", "#d9ac7e"], [520, 688, 1, 0.92, "#8f5f42", "#a87754"]] as const;
const capybara = (way: 1 | -1, coat: string, face: string, isShut: boolean): Build => standing(({ loose }) => loose.within(sized(way, 1, 1), () => {
    sculpt(loose, { kind: "felt", colour: coat }, 1.5, [egg(-3, 0, 5, 18, 12.4, 12), egg(12, 0, 14, 9, 7.8, 9, 5), egg(20, 0, 11.6, 6.6, 6.2, 6.2, 4), ...both((side) => [egg(6, side * 5.6, 23, 2.4, 1.8, 3, 1)])], [{ skin: { kind: "felt", colour: face }, lumps: [egg(21, 0, 11, 9, 8, 8.4, 0)] }]);
    loose.ball({ kind: "clay", colour: "#4d3329" }, 25.6, 0, 14.4, 1.8, 3.4, 1.9);
    for (const side of sides)
        if (isShut) loose.tube({ kind: "clay", colour: "#3a2620" }, [[12, side * 7.6, 17], [14, side * 7.9, 16.2], [16, side * 7.4, 17]], 0.6, 5);
        else loose.ball(enamel("#2b1d19"), 14, side * 7, 17, 1.7, 1.4, 2);
    froth(loose, loop(21, 15), 0.4, 1, (_, x, y) => 0.7 + 1.6 * Math.max(0, lumps(x / 7, y / 7, 2.5) + 0.3), true);
}));
const sleeper = (wakes: boolean): Build => facing(({ loose }) => {
    const cloth = (up: number, colour: string, wide: number) => loose.sheet({ kind: "cloth", colour }, 22, 6, (across, down) => [(across - 0.5) * 54, -22 + 18 * Math.sin(across * Math.PI) ** 0.8 - up + down * wide, 7 * Math.sin(down * Math.PI)]);
    for (const side of sides) for (const end of [-24, -17]) loose.tube({ kind: "cloth", colour: "#f4e2bd" }, [[side * 34, -28, 0], [side * 27, end, 3]], 0.8, 5);
    cloth(6, "#ffc078", 9);
    loose.ball({ kind: "cloth", colour: "#fff1cf" }, 0, -13, 6, 11, 5.4, 5);
    for (const foot of [0, 5]) loose.tube({ kind: "clay", colour: "#ecb98f" }, [[9, -13, 6], [20, -19 - foot * 0.4, 7 + foot * 0.3]], 2.2, 8);
    cloth(-1, "#ff7a5c", 9);
    loose.ball({ kind: "clay", colour: "#ecb98f" }, -15, -21, 8, 5.8, 5.8, 5);
    if (wakes) for (const eye of [-17.4, -13]) loose.ball(enamel("#2b1d19"), eye, -21.6, 13, 1.1);
    loose.within(placed(moved(wakes ? -20 : -15.4, wakes ? -29 : -23, 11), spun(wakes ? -0.5 : -0.1)), () => {
        loose.ball({ kind: "felt", colour: "#ffd978" }, 0, 0, 0, 9, 4, 3);
        loose.ball({ kind: "felt", colour: "#ffe7a4" }, 0, -1, 2, 5, 3, 3);
    });
});
const gaze: Build = facing(({ loose }) => { for (const side of sides) loose.ball(enamel("#ffe35a", 0.22), side * 15.4, -7, 3, 7.4, 6, 4); });
const maw: Build = facing(({ loose }) => {
    loose.box({ kind: "clay", colour: "#2a1512" }, 0, 0, 0, 40, 19, 6, 5);
    loose.ball({ kind: "clay", colour: "#ff8a24", glow: 0.14 }, 0, 3, 5, 13, 5, 2.4);
    for (const [from, up] of [[-2, -8.4], [-1.5, 8]]) for (let tooth = from; tooth <= -from; tooth++) loose.box({ kind: "clay", colour: "#fff0d2" }, tooth * 7, up, 3, 6, 5.4, 5, 1.4);
});
const isle: Build = (toys) => {
    const { loose } = toys;
    toys.upright(0, 0, -4, () => {
        const on = (x: number, y: number, out = 1): Vec => [x, y, 56 * out * Math.sqrt(Math.max(0.02, 1 - (x / 96) ** 2 - (y / 66) ** 2))];
        loose.ball(enamel("#9c7a45"), 0, 0, 0, 96, 66, 56);
        loose.within(sized(1, 0.7, 1), () => loose.lathe(enamel("#caa765"), 0, 0, -4, eased([[88, 0], [102, 2], [100, 12], [88, 15]], 3), 60));
        for (const [x, y, reach] of [[-60, 18, 21], [-24, 34, 21], [16, 37, 21], [54, 23, 20], [-74, -10, 17], [78, -6, 17], [-2, 4, 25], [-40, -24, 20], [40, -22, 20]]) {
            const [atX, atY, atZ] = on(x, y);
            loose.within(placed(moved(atX, atY, atZ - 2), spun(-y / 62, 0), spun(x / 92, 1), spun(0.5)), () => loose.lathe(enamel("#b38b4b"), 0, 0, 0, eased([[0, 0], [reach, 0], [reach * 0.84, 4.6], [0, 5.6]], [0, 1, 2.4, 0]), 6));
        }
        loose.blob({ kind: "foliage", colour: "#6fb84a" }, 4, -14, 51, 46, 26, 11, 0.24, 3, 2, 34);
    });
    for (const [variant, x, y, size, tint] of [[1, -16, -10, 0.9, "#5cb84a"], [0, 36, -14, 0.72, "#74c24c"], [3, 30, 2, 0.5, "#93c94e"]] as const) toys.put(covePalm(variant), x, y, { size, tint, z: 46 });
    toys.put(hutOnStilts(), 6, -2, { size: 0.34, z: 50 });
    froth(loose, loop(97, 60, 90), 0.6, 1.4, (_, x, y) => 0.01 + (2.4 + 8 * Math.max(0, lumps(x / 17, y / 17, 2.5) + 0.1)) * clamp((70 - Math.abs(x)) / 26, 0, 1), true);
};
const flipper: Build = standing(({ loose }) => {
    loose.ball(enamel("#6fae5c"), 0, 0, 0, 36, 17, 7);
    for (const [x, y, reach] of [[-16, 6, 6], [0, 9, 5], [14, 5, 6], [4, -2, 5], [-8, -4, 4]]) loose.ball(enamel("#93c66f"), x, y, 5, reach, reach * 0.7, 2.4);
});
const head = (isShut: boolean): Build => standing(({ loose }) => {
    loose.tube(enamel("#6fae5c"), [[34, 0, 4], [16, 0, 10], [0, 0, 14]], (share) => 13 + share * 2, 18);
    loose.ball(enamel("#7fbd68"), -6, 0, 16, 24, 20, 18);
    for (const [x, y, reach] of [[6, 10, 5], [12, 16, 3.6], [-2, 4, 4]]) loose.ball(enamel("#a3d07c"), x, y, 28 - y * 0.4, reach, reach * 0.8, 3);
    if (isShut) loose.tube({ kind: "clay", colour: "#2c4a2c" }, [[-19, 14.4, 17], [-14, 17.8, 14.6], [-8, 18.8, 17]], 1.2, 6);
    else {
        loose.ball(enamel("#fffbe8"), -13, 16.4, 19, 5.4, 3.6, 6.4);
        loose.ball(enamel("#23301f"), -14, 19, 18.4, 2.8, 2, 3.8);
    }
    loose.tube({ kind: "clay", colour: "#3f6a3a" }, [[-28, 7, 10], [-20, 15, 7], [-10, 18.6, 8.6]], 0.9, 5);
}, 0.96);
const dolphin: Build = facing(({ loose }) => {
    const arc = (from: number, to: number, drop: number) => Array.from({ length: 11 }, (_, step): Vec => [from + ((to - from) * step) / 10, drop - 7 * Math.sin((step / 10) * Math.PI), 0]);
    loose.tube(enamel("#5f93b8"), arc(-22, 25, 4), (share) => 1.6 + 7 * Math.sin(Math.min(1, share * 0.86 + 0.02) * Math.PI) ** 0.8, 14);
    loose.tube(enamel("#e6eef2"), arc(-10, 21, 7), (share) => 0.6 + 4.8 * Math.sin(share * Math.PI) ** 0.8, 12);
    for (const fin of [[[-3, -9], [-10, -19], [5, -10]], [[-20, 3], [-31, -7], [-28, 3], [-32, 12]], [[7, 5], [2, 15], [13, 7]]] as Flat[][]) loose.slab(enamel("#5f93b8"), [fin], -2, 4, 1.4);
    loose.ball(enamel("#22364a"), 18, -1, 7, 1.5);
});
const rider: Build = (toys) => {
    toys.loose.within(placed(moved(0, 4, 1), sized(1, 0.8, 0.8), spun(-0.34, 1)), () => {
        toys.loose.ball(enamel("#ff5f6d"), 0, 0, 0, 29, 8, 2.6);
        toys.loose.ball(enamel("#ffe08a"), 0, 0, 1, 25, 2, 2);
    });
    toys.put(person({ legs: "walk", arms: "cheer", wears: "shorts", shirt: "#4fa3ff", trousers: "#ffd23f", hair: "#f2cf6a", head: "spiky", skin: "#cf9364" }), 0, 3, { size: 0.72, turn: -0.9, z: 3 });
};
const swimmer: Build = standing(({ loose }) => {
    loose.ball({ kind: "clay", colour: "#cf9364" }, 0, 0, 6, 6, 6, 6.6);
    loose.blob({ kind: "clay", colour: "#f2cf6a" }, 0, -1.6, 10, 6.4, 6.2, 5, 0.4, 2, 2.4, 14);
    loose.tube({ kind: "clay", colour: "#cf9364" }, [[7, 0, -2], [11, 0, 12], [9, 1, 24]], 2.2, 8);
    froth(loose, loop(13, 9), 0, 1, () => 1.4, true);
});
const dancers: readonly Look[] = [
    { wears: "dress", shirt: "#ff8f6b", head: "wreath", hair: "#4a3229", skin: "#a0673f" },
    { wears: "shorts", shirt: "#4fd1a5", trousers: "#d9b45e", head: "wreath", hair: "#33292b", skin: "#cf9364", short: true },
    { wears: "dress", shirt: "#ffd257", head: "wreath", hair: "#77492d", skin: "#ecb98f" },
    { wears: "shorts", shirt: "#a98bff", trousers: "#d9b45e", head: "wreath", hair: "#4a3229", skin: "#734a33", short: true, build: 2 },
];
const castaway: Look = { wears: "shorts", shirt: "#fff1cf", trousers: "#8a7a5c", head: "short", hair: "#a55f3d", beard: "full" };
const folk = (look: Look, turn = 0): Build => (toys) => toys.put(person(look), 0, 0, { size: 0.7, turn });
const canoe: Build = (toys) => {
    toys.put(longBoat(4), 0, 0, { size: 0.58, turn: Math.PI, tint: "#d8583c", other: "#ffd76a", z: 0 });
    for (const [x, shirt] of [[-20, "#e0b35a"], [19, "#63b270"]] as const) toys.put(person({ legs: "floor", arms: "steer", shirt, head: "straw", hat: "#ecd08a" }), x, 0, { size: 0.7, turn: 1.2, z: 6 });
};
const tide = (ends: readonly [from: Flat, to: Flat]): Build => ({ loose }) => {
    const [[fromX, fromY], [toX, toY]] = ends;
    const [midX, midY, long] = [(fromX + toX) / 2, (fromY + toY) / 2, Math.hypot(toX - fromX, toY - fromY)];
    const at = (side: number, share: number): Flat => {
        const reach = side * (1 - (2 * share - 1) ** 4) ** 0.5 * (45 + 24 * lumps(share * 4.2, Math.sign(side) * 3, long));
        return [mix(fromX, toX, share) - ((toY - fromY) / long) * reach, mix(fromY, toY, share) + ((toX - fromX) / long) * reach];
    };
    loose.wear({ kind: "clay", colour: "#ffffff", glow: 0.05 });
    loose.weave(17, 40, (across, down) => {
        const [x, y] = at(across / 8 - 1, down / 39);
        const edge = Math.max(Math.abs(across / 8 - 1), Math.abs(down / 19.5 - 1)) ** 7;
        loose.dye(molten(x, y, 0.56 - 0.3 * edge));
        loose.corner(x - midX, y - midY, 4 + 2 * lumps(x / 20, y / 18, 5.5) - 2.6 * edge, 2.4 * lumps(x / 15, y / 13, 2.5), 2.4 * lumps(x / 15, y / 13, 9.5), 1);
    });
    for (let raft = 0; raft < long / 17; raft++) {
        const [x, y] = at((raft % 2 ? 1 : -1) * (0.72 + 0.16 * Math.sin(raft * 2.4)), (raft + 1) / (long / 17 + 1.4));
        const turned = raft * 1.9;
        loose.slab({ kind: "stone", colour: ["#54424a", "#614d50", "#4a3a42"][raft % 3] }, [Array.from({ length: 7 }, (_, side): Flat => [x - midX + Math.cos(turned + side * 0.9) * (6 + 3 * Math.sin(raft * 1.7) + 6 * lumps(side * 2.3, raft, 1.5)), y - midY + Math.sin(turned + side * 0.9) * (5 + 2.4 * Math.sin(raft * 1.7) + 5 * lumps(side * 2.3, raft, 7.5))])], 3, 4, 1.6, 2, false);
    }
};

type Made = Omit<Wanted, "key">;
const several = <Key extends string>(keys: readonly Key[], make: (place: number) => Made) => Object.fromEntries(keys.map((key, place) => [key, make(place)])) as Record<Key, Made>;
const poses = [0, 1, 2, 3] as const;
const things = {
    ...several(["flame0", "flame1", "flame2"], (variant) => ({ box: [40, 48, 10], floats: true, build: flame(variant) })),
    bubble: { box: [44, 40, 4], build: standing(({ loose }) => loose.ball({ kind: "enamel", colour: "#ff7a1a", glow: 0.07 }, 0, 0, 0, 15, 15, 15)) },
    drop: { box: [12, 12], floats: true, build: facing(({ loose }) => loose.ball({ kind: "clay", colour: "#ffb52e", glow: 0.18 }, 0, 0, 0, 3)) },
    ringlet: { box: [82, 46], floats: true, build: ({ loose }) => { for (const [x, y] of loop(28, 13, 44)) loose.blob({ kind: "cotton", colour: "#cdbfc3" }, x, y, 0, 5.4 + 3 * lumps(x / 15, y / 11, 3.5), 5 + 3 * lumps(x / 15, y / 11, 3.5), 4.6, 0.16, x, 1.6, 12); } },
    lavaFish: { box: [72, 60], floats: true, build: (toys) => toys.put(fish(3), 0, 0, { size: 0.8, z: -8 }) },
    ...several(["capy0", "capy1", "capy2", "capy0shut", "capy1shut", "capy2shut"], (place) => {
        const [, , way, , coat, face] = capybaras[place % 3];
        return { box: [76, 60, 8, way * 4], build: capybara(way, coat, face, place > 2) };
    }),
    orange: { box: [22, 22], floats: true, build: facing(({ loose }) => { loose.ball({ kind: "enamel", colour: "#ff9a2e" }, 0, 0, 0, 5.6); loose.ball({ kind: "foliage", colour: "#5da84a" }, 2, -5.4, 2, 3, 1.4, 1); }) },
    towel: { box: [36, 24], floats: true, build: standing(({ loose }) => { loose.box({ kind: "cloth", colour: "#fff8ec" }, 0, 0, 0, 19, 13, 6, 2.4); loose.box({ kind: "cloth", colour: "#6cc4e4" }, 0, 0, 1.6, 19.6, 13.6, 2.4, 1); }) },
    asleep: { box: [92, 64, 14], build: sleeper(false) },
    awake: { box: [92, 64, 14], build: sleeper(true) },
    gaze: { box: [64, 36, 6], floats: true, build: gaze },
    maw: { box: [60, 40], floats: true, build: maw },
    whale: { box: [280, 170, 14, 10], build: (toys) => toys.put(whale(), 0, 0, { size: 0.66, turn: 0.1, z: 0 }) },
    ...several(["spout0", "spout1", "spout2", "spout3"], (phase) => ({ box: [80, 80, 28], floats: true, build: (toys) => toys.loose.within(sized(0.62), () => spout(phase * 3)(toys)) })),
    isle: { box: [250, 220, 40], build: isle },
    flipper: { box: [96, 56], build: flipper },
    head: { box: [90, 70, 10, 4], build: head(false) },
    headshut: { box: [90, 70, 10, 4], build: head(true) },
    dolphin: { box: [80, 56], floats: true, build: dolphin },
    rider: { box: [84, 72, 14], build: rider },
    board: { box: [40, 60], floats: true, build: facing(({ loose }) => { loose.ball(enamel("#ff5f6d"), 0, 0, 0, 7, 25, 3); loose.ball(enamel("#ffe08a"), 0, 0, 2, 1.6, 21, 2); }) },
    swimmer: { box: [48, 52, 8], build: swimmer },
    ...several(poses.flatMap((step) => poses.map((each) => `dancer${each}${step}` as const)), (place) => ({ box: [48, 60, 12], build: folk({ ...dancers[place % 4], arms: "hips", to: ["cheer", Math.floor(place / 4) / 3] }, 0.5 - (place % 4) * 0.3) })),
    ...several(poses.map((step) => `lost${step}` as const), (place) => ({ box: [48, 60, 12], build: folk({ ...castaway, arms: "rest", to: ["cheer", place / 3] }) })),
    canoe: { box: [220, 110, 14], build: canoe },
    paddle: { box: [20, 44], floats: true, build: facing(({ loose }) => { loose.tube({ kind: "wood", colour: "#e6c98f" }, [[0, -14, 0], [0, 10, 0]], 1.1, 6); loose.ball({ kind: "wood", colour: "#d8a860" }, 0, 13, 0, 3, 5.4, 1.4); }) },
    crab: { box: [70, 56, 2, 6], build: (toys) => toys.put(crab(), 0, 0, { size: 0.62 }) },
    tide0: { box: [230, 160], build: tide([[752, 582], [884, 588]]) },
    tide1: { box: [180, 290], build: tide([[924, 566], [902, 366]]) },
} satisfies Record<string, Made>;
type Thing = keyof typeof things;
const place = placing("lava", things);

export const drawTide = (context: Paint, trail: number, shut: number): boolean => {
    if (!hasToys()) return false;
    if (shut > 0) place(context, trail ? "tide1" : "tide0", ...((trail ? [913, 466] : [818, 585]) as Spot), { strength: Math.min(1, shut * 1.5) });
    return true;
};

const breaching = (context: Paint, line: number, paint: () => void): void => {
    context.save();
    context.beginPath();
    context.rect(0, 0, 1920, line);
    context.clip();
    paint();
    context.restore();
};

const burn = (context: Paint, x: number, y: number, now: number, size: number): void => {
    drawGlow(context, x, y - 8 * size, 40 * size, "#ff9a3c");
    place(context, `flame${Math.floor(now / 110 + x) % 3}` as Thing, x, y, { size: size * (1 + 0.08 * Math.sin(now / 90 + x)), high: 1 + 0.12 * Math.sin(now / 70 + x), skew: 0.1 * Math.sin(now / 210 + x) });
};

const masks = [[1118, 306, 0.71], [1184, 312, 1], [1252, 330, 0.68], [820, 311, 0.68]] as const;
const pools = [[600, 742, 66], [520, 690, 40], [668, 692, 34], [425, 470, 30], ...vents.map(([x, y]) => [x, y - 4, 26] as const)] as const;
export const ride: Spot[] = [[1738, 596], [1655, 690], [1545, 775], [1420, 838], [1318, 896]];

export const lavaLamps: BoardSpec["lamps"] = [[665, 292, 110], ...([[880, 490, 150], [1030, 510, 150], [860, 640, 150], [1040, 650, 160], [950, 740, 140], [716, 470, 70], [786, 516, 60]] as const).map((lamp) => [...lamp, "#ff5a1c"] as const), ...fires.map(([x, y]) => [x, y - 28, 60] as const), [1395, 472, 80], [1352, 432, 38], [1510, 444, 46], [1478, 568, 38], [1288, 708, 44], [250, 826, 40], [1706, 843, 34], [524, 356, 26]];

const volcano = (context: Paint, now: number, joy: number): void => {
    const breath = 0.5 + 0.5 * Math.sin(now / 1500);
    drawGlow(context, 673, 286, 54 + breath * 16 + joy * 40, "#ff7a2f");
    lightUp(context, [905, 590, 90], 460, "#ff6a24", 1.8 * flicker(4));
    lightUp(context, [673, 262, 40], 420 + joy * 200, "#ff7a2f", (1.5 + breath * 0.4 + joy * 3) * flicker(1));
    const risen = phaseOf("volcano", 1 / (2600 - joy * 1300), now);
    for (let spark = 0; spark < 9 + joy * 16; spark++) {
        const rise = (risen + spark * 0.137) % 1;
        const lean = (((spark * 37) % 60) - 30) * (1 + joy * 1.4);
        place(context, "drop", 673 + lean * rise, 288 - Math.sin(rise * Math.PI * 0.6) * (54 + (spark % 4) * 12) * (1 + joy * 0.6), { size: 1.1 - rise * 0.5, strength: (1 - rise) * 1.4 });
    }
    drawPlume(context, ["#d8c8c6", "#6f5c66"], 671, 286, now, 0.95 + joy * 0.7, { wind: -0.8, count: 10, strong: 0.95 });
    const puffed = (now % 9000) / 3000;
    if (puffed < 1) place(context, "ringlet", 671 - 19 * Math.min(1, puffed * 4), 270 - puffed * 130, { size: (0.3 + puffed * 0.8) * Math.min(1, puffed * 6, (1 - puffed) * 5) });
};

const boiling = (context: Paint, now: number, stir: Stir): void => {
    drawGlow(context, 945, 605, 190 + 24 * Math.sin(now / 1500), "#ff7a2f");
    for (let flow = 0; flow < 5; flow++) {
        context.save();
        context.globalAlpha *= 0.5 + 0.3 * Math.sin(now / 800 + flow);
        context.transform(1, 0.12, 0, 0.3, 850 + ((flow * 67) % 220) + Math.sin(now / 1900 + flow * 1.7) * 14, 454 + flow * 68);
        drawGlow(context, 0, 0, 58, "#ffd257");
        context.restore();
    }
    for (const [x, y, size, beat] of bubbles) {
        const age = ((now + beat) % 3600) / 1300;
        if (age < 1) place(context, "bubble", x, y, { size: (size * age) / 13, high: 0.8 + 0.2 * age });
        else if (age < 1.3) for (let drop = 0; drop < 5; drop++) place(context, "drop", x + Math.cos(drop * 1.26) * size * (1 + (age - 1) * 4.6), y - Math.abs(Math.sin(drop * 1.26)) * size * 1.5 * Math.sin(((age - 1) / 0.3) * Math.PI) - 2, { strength: (1.3 - age) / 0.3 });
    }
    const [age, joy] = [now % 7600, stir.joy(994, 704)];
    if (isFinding()) splash(context, "#ffffff", 994, 704, 0);
    const share = age / 1300;
    splash(context, "#ffd98a", 952, 704, age / 620);
    splash(context, "#ffd98a", 1036, 704, (age - 1220) / 620);
    if (share < 1) breaching(context, 706, () => place(context, "lavaFish", 952 + share * 84, 722 - Math.sin(share * Math.PI) * (80 + joy * 20), { turn: (share - 0.5) * 2.4 }));
};

const bathing = (context: Paint, now: number, stir: Stir): void => {
    for (const [each, [x, y, , size]] of capybaras.entries()) {
        const [bob, up] = [Math.sin(now / 930 + x) * 1.5, Math.abs(Math.sin(now / 170)) * eager(stir.joy(x, y)) * 26];
        place(context, `capy${each}${(now + x * 9) % 3700 < 900 ? "shut" : ""}` as Thing, x, y + bob, { size: size * 0.96, turn: Math.sin(now / 1500 + x) * 0.03 });
        if (each !== 1) place(context, each ? "towel" : "orange", x + 11 * size, y - (each ? 17 : 20) + bob - up, { size, turn: up * 0.02 });
    }
    for (const [x, y, wide] of pools) drawPlume(context, "#e2d9dd", x, y - 6, now + wide * 90, 0.3 + wide / 220, { strong: 0.6, wind: 0.3, count: 5 });
    const wakes = stir.since(455, 640) < 2600 || stir.joy(455, 640) > 0;
    place(context, wakes ? "awake" : "asleep", 455, 624, { skew: (Math.sin(now / 900) * 4) / 26 });
    if (!wakes) snore(context, 452, 594, now);
};

const village = (context: Paint, now: number, stir: Stir): void => {
    for (const [index, [x, y, size]] of masks.entries()) {
        const [joy, sung] = [stir.joy(x, y), (now + index * 170) % 12000];
        const lit = clamp(Math.max(Math.min(sung, 3800 - sung) / 220, Math.min(joy, 1 - joy) * 12), 0, 1);
        if (!lit) continue;
        context.save();
        context.globalAlpha *= lit;
        for (const side of sides) drawGlow(context, x + side * 15 * size, y + 3 * size, 22 * size, "#ffd257");
        place(context, "gaze", x, y + 9.6 * size, { size });
        place(context, "maw", x, y + 28 * size, { size: size * 0.94, high: 0.45 + 0.75 * Math.max(0, Math.sin(now / 140 + index * 1.6)) });
        if (index === 2) notes(context, x, y - 50, now, "#fff3a8");
        context.restore();
    }
    for (const [x, y] of fires) burn(context, x, y - 26, now, 0.72 + eager(stir.joy(x, y)) * 0.5);
    const joy = eager(stir.joy(1395, 474));
    const party = [0, 1, 2, 3].map((each) => ({ each, turn: now / 2300 + (each * Math.PI) / 2 })).sort((one, other) => Math.sin(one.turn) - Math.sin(other.turn));
    for (const back of [true, false]) {
        for (const { each, turn } of party) if (Math.sin(turn) <= 0 === back) place(context, `dancer${each}${Math.round(clamp(0.5 - 1.5 * Math.sin(now / 260 + each * 1.6), 0, 1) * 3)}` as Thing, 1395 + Math.cos(turn) * 45, 480 + Math.sin(turn) * 17 - Math.abs(Math.sin(now / 170 + each)) * (3 + joy * 12), { turn: Math.sin(now / 260 + each) * 0.09 });
        if (back) burn(context, 1395, 474, now, 1.1 + joy * 0.4);
    }
};

const sea = (context: Paint, now: number, stir: Stir): void => {
    const bob = Math.sin(now / 1100) * 3;
    const blows = (now / 5200) % 1;
    place(context, "whale", 188, 205 + bob, { turn: Math.sin(now / 1700) * 0.02 + eager(stir.joy(178, 205)) * Math.sin(now / 160) * 0.06 });
    if (blows < 0.45) place(context, `spout${Math.floor(now / 110) % 4}` as Thing, 168, 178 + bob, { high: Math.max(0.05, Math.sin((blows / 0.45) * Math.PI)), strength: 0.9 });
    const [paddle, drift, isAwake] = [Math.sin(now / 1300) * 0.22, Math.sin(now / 2600) * 5, now % 10400 > 5200];
    for (const [x, y, tilt] of [[-80, -22, -0.6 - paddle], [82, -24, 0.6 + paddle], [-88, 30, 0.5 + paddle], [90, 30, -0.5 - paddle]]) place(context, "flipper", 1700 + x, 866 + y, { turn: tilt });
    place(context, isAwake ? "head" : "headshut", 1582 + drift, 872, { turn: paddle * 0.2 });
    place(context, "isle", 1700, 866 + Math.sin(now / 1300) * 1.4);
    if (!isAwake) snore(context, 1552, 842, now);
    const age = (now + 6000) % 28000;
    if (age < 12600) {
        const share = Math.min(1, age / 9000);
        const [x, y] = onCurve(ride, share);
        const strength = Math.min(1, age / 700, (12600 - age) / 700);
        if (share < 1) {
            for (let wash = 7; wash > 0; wash--) {
                const [washX, washY] = onCurve(ride, Math.max(0, share - wash * 0.022));
                context.globalAlpha = strength * (1 - wash / 9);
                drawPuff(context, ["#ffffff", "#c8dfe8"], wash, washX, washY + 8 + Math.sin(now / 120 + wash) * 2, 17 - wash * 1.4);
            }
            context.globalAlpha = 1;
            place(context, "rider", x, y + Math.sin(now / 300) * 2.4, { turn: -0.2 + Math.sin(now / 460) * 0.16, strength });
        } else {
            const since = age - 9000;
            const [dives, board, wave] = [clamp(since / 340, 0, 1), clamp(since / 1600, 0, 1), (since / 1100) % 1];
            ring(context, alpha("#ffffff", 0.6 * strength * Math.min(1, wave * 5) * (1 - wave)), 2, x, y + 4, 14 + wave * 20, 6 + wave * 8);
            place(context, "rider", x - dives * 12, y + dives * 8, { turn: -0.2 + Math.sin(now / 460) * 0.16 - dives * 0.9, size: 1 - dives * 0.25, strength: strength * (1 - dives) });
            place(context, "board", x + board * 36, y + 4 - Math.sin(Math.min(1, board * 1.6) * Math.PI) * 46, { turn: 1.05 + board * 6.75, strength: strength * Math.min(1, dives * 3) });
            splash(context, "#ffffff", x, y, since / 800);
            if (since > 900) place(context, "swimmer", x, y, { turn: Math.sin(now / 110) * 0.1, high: Math.min(1, (since - 900) / 280), strength });
        }
    }
    const [waves, glad] = [clamp(Math.min(now % 9400, 4200 - (now % 9400)) / 170, 0, 1), eager(stir.joy(1738, 232))];
    place(context, `lost${Math.round(Math.max(waves, Math.min(1, glad * 4)) * clamp(0.74 + 1.2 * Math.sin((now % 9400) / 200 - 0.66), 0, 1) * 3)}` as Thing, 1738, 236 - Math.abs(Math.sin(now / 170)) * Math.max(waves * 4, glad * 12), {});
    const trip = (now / 52000) % 1;
    const [boatX, boatY, strength] = [1900 - trip * 900, 1000 + Math.sin(now / 900) * 2 - trip * 18, Math.min(1, trip * 10, (1 - trip) * 10)];
    place(context, "canoe", boatX, boatY, { strength });
    for (const seat of [-28, 10]) place(context, "paddle", boatX + seat, boatY + 2, { turn: 0.3 + Math.sin(now / 330) * 0.5, strength });
    for (const each of [0, 1]) {
        const swum = (now % 6400) - each * 480;
        const along = swum / 1650;
        splash(context, "#eafaff", 1507, 140, swum / 620);
        splash(context, "#eafaff", 1641, 140, (swum - 1440) / 620);
        if (along > 0 && along < 1) breaching(context, 141, () => place(context, "dolphin", 1496 + along * 156, 166 - Math.sin(along * Math.PI) * (82 - each * 14), { turn: (along - 0.5) * 1.9, size: each ? 0.8 : 1 }));
    }
    const scared = shy(stir.since(1238, 858));
    place(context, "crab", 1238 + Math.sin(now / 2400) * 34, 858 + Math.abs(Math.sin(now / 90)) * 1.5 + scared * 14, { strength: 1 - scared * 0.7 });
    if (now % 2600 < 500) glint(context, "#fff6cf", 1800, 196, 9 * Math.sin(((now % 2600) / 500) * Math.PI));
};

export const lavaLife = (context: Paint, now: number, stir: Stir): void => {
    boiling(context, now, stir);
    volcano(context, now, eager(stir.joy(665, 285)));
    bathing(context, now, stir);
    village(context, now, stir);
    sea(context, now, stir);
};

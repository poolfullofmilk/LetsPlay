import type { Diorama } from "./Diorama.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { of } from "./Outdoors.ts";
import { grownLoop } from "./Outlines.ts";
import { archway, facade, luck, whole } from "./Props.ts";

export const gilt: Skin = { kind: "metal", colour: "#eab64a" };
export const frozen: Skin = { kind: "clay", colour: "#cfd3dc" };
const stone: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
const box: Skin = { kind: "foliage", colour: "#ffffff", tint: 1 };

interface Step {
    lean: readonly [hip: number, chest: number, head: number];
    arms: readonly (readonly [elbow: Vec, hand: Vec])[];
    legs: readonly (readonly [knee: Vec, foot: Vec])[];
}
const steps: readonly Step[] = [
    { lean: [3, -1, -2], arms: [[[-16, 0, 35], [-6, 4, 28]], [[12, 2, 53], [18, 2, 68]]], legs: [[[-3, 1, 13], [-6, 1, 0]], [[10, 4, 14], [12, 2, 0]]] },
    { lean: [0, 0, 1], arms: [[[-14, 1, 54], [-3, 3, 67]], [[14, 1, 54], [3, 3, 67]]], legs: [[[0, 1, 13], [0, 0, 0]], [[14, 4, 20], [2, 4, 12]]] },
    { lean: [0, 0, 1], arms: [[[-16, 1, 42], [-16, 1, 28]], [[16, 1, 42], [17, 1, 56]]], legs: [[[-7, 2, 14], [-13, 0, 0]], [[6, 2, 14], [11, 0, 0]]] },
    { lean: [0, 0, 0], arms: [[[-18, 0, 43], [-6, 5, 40]], [[18, 0, 43], [6, 5, 40]]], legs: [[[-12, 5, 11], [-7, 0, 0]], [[12, 5, 11], [7, 0, 0]]] },
    { lean: [-2, -4, -6], arms: [[[-17, 3, 45], [-28, 4, 51]], [[-1, 9, 41], [-14, 10, 47]]], legs: [[[-3, 1, 13], [-4, 0, 0]], [[12, 4, 23], [25, 5, 29]]] },
    { lean: [0, 1, 6], arms: [[[-16, 1, 53], [-28, 1, 62]], [[15, 7, 50], [1, 9, 57]]], legs: [[[-7, 3, 13], [-10, 0, 0]], [[6, 3, 13], [9, 0, 0]]] },
];
export const dancer = (pose: number, part?: "figure" | "plinth"): Mould => model(`park dancer${pose % 6}${part}`, (mould) => {
    const { lean: [hip, chest, head], arms, legs } = steps[pose % 6];
    if (part !== "figure") mould.box(stone, 0, 0, -1, 34, 28, 5, 1.6);
    if (part === "figure") mould.ball(stone, 0, 0, 20, 9, 8, 1.6);
    else if (pose % 2) mould.lathe(stone, 0, 0, 3, eased([[0, 0], [12.4, 0], [11, 3], [11, 15], [13.4, 18], [0, 19]], [0, 1, 1.4, 1.4, 1, 0]), 26);
    else {
        mould.box(stone, 0, 0, 3, 25, 21, 16, 1.4);
        mould.box(stone, 0, 0, 18, 29, 25, 4, 1.4);
    }
    if (part === "plinth") return;
    mould.within(moved(0, 0, 21.4), () => {
        const crouch = pose % 6 === 3 ? 4 : 0;
        const [low, high] = [25 - crouch, 45 - crouch];
        legs.forEach(([knee, foot], side) => {
            const from: Vec = [hip + (side ? 3.4 : -3.4), 0, low];
            mould.tube(stone, curve(from, knee, foot, 8), (share) => 4.2 - 1.5 * share, 9);
            mould.ball(stone, foot[0] + (side ? 1.4 : -1.4), foot[1] + 1.6, foot[2] + 1.2, 3.8, 3, 1.9);
        });
        mould.tube(stone, [[hip, 0, low - 1], [(hip + chest) / 2, 0.4, (low + high) / 2], [chest, 0, high]], (share) => 6 + 1.4 * share, 14);
        mould.within(placed(moved(hip, 0, low - 9), sized(1, 0.8, 1)), () => {
            mould.lathe(stone, 0, 0, 0, eased([[9.4, 0], [11.6, 0], [7.4, 13], [6, 14]], [0, 0.8, 2, 0]), 24);
            for (let fold = 0; fold < 11; fold++) mould.tube(stone, [[Math.cos((fold / 11) * whole) * 11.2, Math.sin((fold / 11) * whole) * 11.2, 0.6], [Math.cos((fold / 11) * whole) * 7.4, Math.sin((fold / 11) * whole) * 7.4, 12.6]], (share) => 1.5 - 0.6 * share, 6);
        });
        mould.tube(stone, curve([hip + 6, 4, low + 2], [chest, 9, (low + high) / 2 + 2], [chest - 6.4, 3, high + 1], 8), 2, 7);
        arms.forEach(([elbow, hand], side) => {
            mould.ball(stone, chest + (side ? 6.6 : -6.6), 0, high, 3.6);
            mould.tube(stone, curve([chest + (side ? 6.6 : -6.6), 0, high], elbow, hand, 9), (share) => 3 - 0.8 * share, 9);
            mould.ball(stone, ...hand, 3, 2.7, 3);
        });
        mould.tube(stone, [[chest, 0, high], [head * 0.8, 1, high + 7]], 3, 9);
        mould.within(placed(moved(head, 1.4, high + 13), spun((head - chest) * 0.05, 1), spun(0.5, 0)), () => {
            mould.ball(stone, 0, 0, 0, 7.4, 7, 7.8);
            mould.ball(stone, 0, 7, -0.6, 1.4, 1.7, 1.9);
            for (const side of [-1, 1]) mould.ball({ kind: "clay", colour: "#b9b5bd", tint: 1 }, side * 2.8, 6.3, 1.4, 1.2, 0.8, 1.4);
            mould.ball({ kind: "clay", colour: "#b9b5bd", tint: 1 }, 0, 6.2, -3.8, 1.8, 0.8, pose % 2 ? 1.6 : 0.7);
            for (let curl = 0; curl < 13; curl++) mould.ball(stone, Math.cos((curl / 13) * whole) * 6.8, Math.sin((curl / 13) * whole) * 6 - 0.8, 3.4 + (curl % 2) * 1.2 + 2.6 * Math.max(0, Math.sin((curl / 13) * whole)), 2.4);
            mould.ball(stone, 0, -1, 6, 5.4, 5, 3.4);
        });
    });
});

export const hedgeGiraffe = (): Mould => model("park giraffe", (mould) => {
    const patch: Skin = { ...box, tint: 2 };
    for (const [x, y, out] of [[-16, 7, -1], [-13, -7, 0], [15, 7, 1], [18, -7, 2]] as const) {
        mould.tube(box, [[x, y, 62], [x + out, y, 30], [x + out * 1.6, y, -2]], (share) => 6.4 - 1.6 * Math.sin(share * Math.PI) - share, 12);
        mould.lathe(patch, x + out * 1.6, y, 0, eased([[0, 0], [5.8, 0], [5, 6], [0, 6]], [0, 1, 1, 0]), 14);
    }
    mould.within(placed(moved(0, 0, 66), spun(0.2, 1)), () => mould.blob(box, 0, 0, 0, 25, 13, 15, 0.07, 3, 1.4, 30));
    const neck = curve([-15, 0, 70], [-27, 0, 104], [-27, 0, 142], 12);
    mould.tube(box, neck, (share) => 10.4 - 4.4 * share, 16);
    mould.within(placed(moved(-32, 0, 148), spun(-0.3, 1)), () => {
        mould.blob(box, 0, 0, 0, 10, 7.4, 7.4, 0.05, 5, 1.3, 20);
        mould.blob(box, -10, 0, -1.6, 6.4, 5.6, 4.6, 0.05, 6, 1.2, 16);
        for (const side of [-1, 1]) {
            mould.tube(box, [[3, side * 3, 6], [4, side * 3.6, 14]], 1.6, 8);
            mould.ball(patch, 4, side * 3.6, 15.4, 2.7);
            mould.within(placed(moved(6, side * 8, 5), spun(side * 0.7)), () => mould.ball(box, 2, 0, 0, 5.4, 1.8, 3));
        }
        mould.ball({ kind: "clay", colour: "#2c3428" }, -4, 7, 1.6, 1.4, 0.9, 1.8);
        mould.tube({ kind: "clay", colour: "#2c3428" }, [[-15, 4.4, -2.4], [-11, 5.6, -4], [-7, 5.6, -3.4]], 0.7, 5);
    });
    mould.tube(box, curve([23, 0, 70], [33, 2, 66], [32, 3, 46], 8), (share) => 2.6 - share, 8);
    mould.blob(patch, 32, 3, 41, 3.6, 3.6, 6, 0.2, 7, 1.2, 12);
    for (const [x, y, z, wide, high] of [[-14, 12, 72, 6, 5], [-2, 12.6, 72, 5.4, 4.6], [9, 12.4, 67, 6, 5], [-7, 12.8, 61, 5.4, 4.4], [5, 12, 57, 4.6, 3.6], [18, 10.4, 64, 4.6, 5]] as const) mould.blob(patch, x, y - 1.6, z, wide, 2.6, high, 0.2, x + 40, 1.3, 12);
    for (const [at, size] of [[2, 4.6], [4, 4.4], [6, 4], [8, 3.6], [10, 3]] as const) mould.blob(patch, neck[at][0] + (at % 4 ? 2.4 : -2.4), 8.6 - at * 0.34, neck[at][2], size, 2.2, size * 0.9, 0.2, at, 1.3, 12);
});

export const stateCoach = (isStone: boolean): Mould => model(`park coach${isStone}`, (mould) => {
    const made = (skin: Skin): Skin => (isStone ? frozen : skin);
    const [gold, cream, red]: Skin[] = [made(gilt), made({ kind: "enamel", colour: "#f0e2c4" }), made({ kind: "enamel", colour: "#a8344a" })];
    for (const y of [-15, 16]) for (const [x, reach] of [[-31, 17], [30, 12.4]] as const) facade(mould, x, y, reach, () => {
        mould.lathe(red, 0, 0, -1.5, eased([[reach - 2.8, 0], [reach, 0], [reach, 3], [reach - 2.8, 3]], 0.8), 28);
        for (let spoke = 0; spoke < 6; spoke++) mould.within(spun((spoke / 6) * Math.PI), () => mould.box(gold, 0, 0, -0.8, 1.7, reach * 2 - 3, 1.7, 0.6));
        mould.ball(gold, 0, 0, 1.2, 3, 3, 2);
    });
    mould.tube(gold, curve([-46, 0, 30], [0, 0, 2], [44, 0, 26], 14), (share) => 2.4 + 1.6 * Math.sin(share * Math.PI), 10);
    for (const y of [-11, 12]) mould.tube(gold, curve([-40, y, 22], [0, y, 10], [40, y, 22], 12), 1.8, 8);
    mould.within(placed(moved(-2, 0, 43), sized(1, 0.72, 1)), () => {
        mould.lathe(cream, 0, 0, -22, eased([[0, 0], [12, 0], [25, 10], [29, 24], [27, 34], [22, 42], [0, 42]], [0, 3, 6, 8, 5, 3, 0]), 34);
        for (let rib = 0; rib < 10; rib++) {
            const turn = ((rib + 0.5) / 10) * whole;
            mould.tube(gold, eased([[12, -22], [25, -12], [29, 2], [27, 12], [22, 20]], 5).map(([out, up]): Vec => [Math.cos(turn) * out, Math.sin(turn) * out, up]), 1.2, 7);
        }
        mould.lathe(gold, 0, 0, 18, eased([[0, 0], [24.4, 0], [24.4, 3], [16, 6], [9, 12], [0, 13]], [0, 1, 1, 3, 3, 0]), 34);
        for (let tip = 0; tip < 10; tip++) mould.ball(gold, Math.cos((tip / 10) * whole) * 23, Math.sin((tip / 10) * whole) * 23, 23, 2.4);
        mould.lathe(red, 0, 0, 29, eased([[0, 0], [6, 0], [7, 4], [0, 6]], [0, 1, 2, 0]), 18);
        mould.ball(gold, 0, 0, 37, 2.6);
    });
    facade(mould, -2, 21, 32, () => {
        mould.slab(gold, [archway(19, 26), archway(15, 23)], -2, 3.6, 1);
        mould.slab(isStone ? { kind: "glass", colour: "#6f86b8" } : { kind: "glow", colour: "#ffc873", glow: 0.7 }, [archway(15, 23)], -2, 2, 0.4);
        mould.box(gold, 0, 7, -3, 12, 9, 3, 1.4);
    });
    mould.box(red, 38, 0, 28, 14, 22, 5, 2);
    mould.tube(gold, curve([31, 0, 26], [42, 0, 18], [52, 0, 27], 8), 1.8, 8);
    for (const y of [-13, 13]) {
        mould.lathe(isStone ? frozen : { kind: "glow", colour: "#ffc873", glow: 0.9 }, 27, y, 44, eased([[0, 0], [2.4, 0], [4, 8], [0, 8]], [0, 0.6, 0.6, 0]), 8);
        mould.lathe(gold, 27, y, 52, [[4.6, 0, 1, 0.8], [0, 5, 1, 0.8]], 8);
    }
    mould.tube(gold, [[40, 0, 14], [84, 0, 24]], 1.6, 8);
});

export const bandStage = (isStone: boolean): Mould => model(`park stage${isStone}`, (mould) => {
    const made = (skin: Skin): Skin => (isStone ? frozen : skin);
    const [gold, pale, blush]: Skin[] = [made(gilt), made({ kind: "enamel", colour: "#f2dfbd" }), isStone ? { kind: "clay", colour: "#b9c1d2" } : { kind: "enamel", colour: "#e3a78a" }];
    const step: Skin = { kind: "stone", colour: "#d9cdb8" };
    mould.lathe(step, 0, 0, -2, eased([[0, 0], [50, 0], [50, 7], [46, 7], [46, 13], [0, 13]], [0, 1.4, 1.4, 0.8, 1.4, 0]), 52);
    mould.lathe({ kind: "wood", colour: "#a9764e" }, 0, 0, 10.6, eased([[0, 0], [42, 0], [42, 1.6], [0, 1.6]], [0, 0.4, 0.6, 0]), 48);
    mould.lathe(gold, 0, 0, 10.6, eased([[41, 0], [43, 0], [43, 2.2], [41, 2.2]], 0.6), 52);
    const lobes = 9;
    facade(mould, 0, -25, 11, () => {
        for (let lobe = 0; lobe <= lobes; lobe++) {
            const [edge, turn] = [(lobe / lobes) * Math.PI, ((lobe + 0.5) / lobes) * Math.PI];
            mould.tube(gold, curve([Math.cos(edge) * 5, -8 - Math.sin(edge) * 4, 1], [Math.cos(edge) * 30, -8 - Math.sin(edge) * 46, -8], [Math.cos(edge) * 47, -8 - Math.sin(edge) * 86, 9], 12), 1.5, 7);
            if (lobe === lobes) continue;
            mould.tube(lobe % 2 ? blush : pale, curve([Math.cos(turn) * 5, -8 - Math.sin(turn) * 4, -2], [Math.cos(turn) * 28, -8 - Math.sin(turn) * 44, -14], [Math.cos(turn) * 44, -8 - Math.sin(turn) * 80, 2], 12), (share) => 2.4 + 8.4 * share, 14);
            mould.ball(isStone ? { kind: "glass", colour: "#8fa3cf" } : { kind: "glow", colour: "#ffcf7a", glow: 0.8 }, Math.cos(turn) * 50, -8 - Math.sin(turn) * 93, 9, 3.4);
        }
        mould.ball(gold, 0, -7, 3, 9, 7, 4);
    });
});

export const gildedLeaf = (isFrozen: boolean): Mould => model(`park gate leaf${isFrozen}`, (mould) => facade(mould, 0, 0, 0, () => {
    const gold = isFrozen ? frozen : gilt;
    const top = (x: number) => 78 + 20 * ((x + 24) / 48) ** 2;
    mould.box(gold, -24, -44, -1.6, 3.4, 88, 3.4, 1.2);
    mould.box(gold, 24, -50, -1.6, 3.4, 100, 3.4, 1.2);
    for (const up of [5, 34, 66]) mould.box(gold, 0, -up, -1.4, 47, 2.8, 2.8, 1);
    mould.tube(gold, Array.from({ length: 9 }, (_, step): Vec => [-24 + step * 6, -top(-24 + step * 6), 0]), 1.8, 8);
    for (let bar = 0; bar < 7; bar++) {
        const x = -18 + bar * 6;
        mould.tube({ kind: "enamel", colour: "#33405c" }, [[x, -4, 0], [x, -top(x) - 5, 0]], 1.1, 6);
        mould.ball(gold, x, -top(x) - 7, 0, 1.7, 3.6, 1.7);
    }
    for (const side of [-1, 1]) {
        mould.tube(gold, Array.from({ length: 20 }, (_, step): Vec => { const turn = step * 0.5; return [side * (11 - Math.cos(turn) * (9.4 - step * 0.42)), -50 + Math.sin(turn) * (9.4 - step * 0.42), 1.8]; }), 1.2, 6);
        mould.ball(gold, side * 11, -50, 2.4, 2.4, 2.4, 1.6);
    }
    for (let ray = 0; ray < 10; ray++) mould.within(placed(moved(0, -19, 1.6), spun((ray / 10) * whole)), () => mould.slab(gold, [[[4, -2], [11, 0], [4, 2]]], -0.6, 1.4, 0.4));
    mould.ball(gold, 0, -19, 2, 5.4, 5.4, 2.4);
}));

export const sunKing = (mould: Mould, skin: Skin, face: Skin): void => {
    for (let ray = 0; ray < 16; ray++) mould.within(spun((ray / 16) * whole), () => {
        const long = ray % 2 ? 40 : 50;
        const flame: Flat[] = ray % 2 ? [[21, -3.6], [long, 0], [21, 3.6]] : [[21, -4.4], [32, -5.4], [38, 0.4], [long, -1.4], [40, 5], [31, 2.6], [21, 4.4]];
        mould.slab(skin, [flame], 0, 1.5, 0.6);
    });
    mould.lathe(skin, 0, 0, 0, eased([[0, 0], [21, 0], [20, 2.4], [0, 4.4]], [0, 0.6, 2, 0]), 40);
    for (const side of [-1, 1]) {
        mould.ball(face, side * 7, -3.4, 3.4, 2.7, 1.9, 1);
        mould.tube(face, curve([side * 3.4, -8, 3.6], [side * 7, -11, 3.6], [side * 11, -7.6, 3], 6), 0.8, 5);
    }
    mould.tube(face, curve([-7.4, 7, 3.2], [0, 13, 3.6], [7.4, 7, 3.2], 8), 1, 6);
    mould.ball(skin, 0, 1.6, 4.4, 2.4, 3.6, 1.6);
};

export const along = (loop: readonly Flat[], step: number, seed: number, lay: (x: number, y: number, inX: number, inY: number, place: number) => void): void => {
    let [gone, place] = [0, 0];
    let next = step * luck(seed, 0);
    loop.forEach(([x, y], at) => {
        const [toX, toY] = loop[(at + 1) % loop.length];
        const far = Math.hypot(toX - x, toY - y);
        for (; next < gone + far; next += step * (0.7 + 0.6 * luck(seed, ++place))) lay(x + ((toX - x) * (next - gone)) / far, y + ((toY - y) * (next - gone)) / far, (y - toY) / far, (toX - x) / far, place);
        gone += far;
    });
};
export const leaflet = (mould: Mould, x: number, y: number, z: number, turn: number, size: number, up: number): void => mould.within(placed(moved(x, y, z), spun(turn), spun(up, 1), sized(size)), () => mould.ball(stone, 3, 0, 0, 3.6, 2, 0.7));
export const sprig = (variant: number, count = 6, reach = 10): Mould => model(`park sprig${variant} ${count}`, (mould) => {
    for (let leaf = 0; leaf < count; leaf++) leaflet(mould, (luck(variant, leaf) - 0.5) * reach, (luck(variant + 5, leaf) - 0.5) * reach, 0.6 + luck(variant + 9, leaf), leaf * 2.4 + variant, 0.9 + 0.5 * luck(variant + 7, leaf), -0.16 - 0.3 * luck(variant + 3, leaf));
});
interface Clipped { high: number; side: string; crown: string; leaves: readonly string[]; z?: number; step?: number; seed?: number }
export const clippedHedge = (toys: Diorama, [outer, ...holes]: readonly Flat[][], { high, side, crown, leaves, z = -1, step = 15, seed = 1 }: Clipped): void => {
    toys.loose.slab({ kind: "foliage", colour: side }, [outer, ...holes], z, high - z - 2, 3);
    toys.loose.slab({ kind: "foliage", colour: crown }, [grownLoop(outer, -4), ...holes.map((hole) => grownLoop(hole, 4))], high - 4, 4.6, 2.4);
    [outer, ...holes].forEach((loop, index) => along(loop, step, seed + index, (x, y, inX, inY, place) => toys.copy(sprig(place % 4), placed(moved(x + inX * 3.4, y + inY * 3.4, high - 1.4), spun(place * 1.9 + seed), sized(0.85 + 0.45 * luck(seed + 71, place + index * 40))), of(leaves, Math.floor(luck(seed + 73, place + index * 40) * 11.99)))));
};

const marble: Skin = { kind: "stone", colour: "#ffffff", tint: 1 };
const baluster = (): Mould => model("park baluster", (mould) => mould.lathe(marble, 0, 0, 0, eased([[0, 0], [3.4, 0], [3.4, 3], [2, 5], [4.2, 12], [1.8, 20], [3.4, 23], [0, 23]], [0, 0.4, 1, 2, 3, 2, 0.4, 0]), 14));
const newel = (): Mould => model("park newel", (mould) => {
    mould.box(marble, 0, 0, -2, 19, 19, 8, 1.4);
    mould.box(marble, 0, 0, 5, 15, 15, 24, 1);
    mould.box(marble, 0, 0, 28, 20, 20, 5, 1.6);
});
const urn = (): Mould => model("park urn", (mould) => {
    mould.lathe(marble, 0, 0, 0, eased([[0, 0], [5, 0], [2.4, 4], [4, 7], [8.6, 14], [7, 18], [9.4, 20], [7.6, 20], [6, 17], [0, 17]], [0, 1, 1.4, 1, 3, 1, 0.6, 0.6, 1, 0]), 22);
    mould.blob({ kind: "foliage", colour: "#6f9a4c" }, 0, 0, 20, 9, 9, 7, 0.16, 5, 1.6, 22);
    for (let flower = 0; flower < 9; flower++) mould.ball({ kind: "clay", colour: flower % 3 ? "#d94f63" : "#f5dcc4" }, Math.cos(flower * 2.4) * 7, Math.sin(flower * 2.4) * 7, 23 + (flower % 3) * 1.6, 2.4);
});
export const newelHigh = 33;
export const balustrade = (toys: Diorama, x: number, posts: readonly (readonly [y: number, isLit: boolean])[], z: number, tint: string): void => {
    for (const [at, [y, isLit]] of posts.entries()) {
        toys.copy(newel(), moved(x, y, z), tint);
        if (!isLit) toys.copy(urn(), moved(x, y, z + newelHigh), tint);
        if (!at) continue;
        const [from, far] = [posts[at - 1][0] + 8, y - posts[at - 1][0] - 16];
        for (const [up, wide, high] of [[-1, 11, 4], [25, 12, 4.6]] as const) toys.loose.box({ kind: "stone", colour: tint }, x, from + far / 2, z + up, wide, far, high, 1.3);
        const count = Math.round(far / 12);
        for (let place = 0; place < count; place++) toys.copy(baluster(), moved(x, from + ((place + 0.5) / count) * far, z + 2.4), tint);
    }
};

export const orangeTree = (variant: number, isFrozen = false): Mould => model(`park orange${variant % 3}${isFrozen}`, (mould) => {
    const gold = isFrozen ? frozen : gilt;
    const [high, wide] = ([[46, 18], [52, 16], [42, 19.4]] as const)[variant % 3];
    const tub: Skin = { kind: "painted", colour: "#ffffff", tint: 2 };
    mould.box(tub, 0, 0, 2, 25, 25, 20, 1.4);
    mould.box({ kind: "clay", colour: "#5b4236" }, 0, 0, 18, 21, 21, 5, 1.4);
    for (const x of [-12, 12]) for (const y of [-12, 12]) { mould.box(tub, x, y, -1, 5, 5, 25, 1); mould.ball(gold, x, y, 26, 2.7); }
    mould.box(gold, 0, 13, 11, 22, 1.6, 2, 0.6);
    mould.tube({ kind: "wood", colour: "#7d5a44", along: 2 }, [[0, 0, 20], [1, 0, (20 + high) / 2], [0, 0, high]], (share) => 2.8 - 0.6 * share, 9);
    mould.blob(box, 0, 0, high + wide * 0.7, wide, wide, wide * 0.94, 0.12, variant * 3 + 2, 1.4, 34);
    for (let fruit = 0; fruit < 19; fruit++) {
        const [turn, up] = [fruit * 2.4 + variant, 0.9 - fruit * 0.075];
        const out = Math.sqrt(1 - up * up) * wide * 1.02;
        mould.ball({ kind: "clay", colour: fruit % 5 && !isFrozen ? "#f2902e" : "#fff4dc" }, Math.cos(turn) * out, Math.sin(turn) * out, high + wide * 0.7 + up * wide * 0.96, fruit % 5 ? 2.9 : 1.8);
    }
});

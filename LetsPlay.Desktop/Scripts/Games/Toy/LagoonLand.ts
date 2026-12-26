import type { Point, Random } from "../Contract.ts";
import { apart, clamp, mix } from "../Geometry.ts";
import type { Course } from "../MiniGames/MiniGolf.ts";
import { between } from "../Random.ts";
import type { Diorama } from "./Diorama.ts";
import type { Coat, Ground, Lake, Land, Thing } from "./GolfCourse.ts";
import { along, closed, curbDown, curbShape, dashes, drop, hoop, layBorder, layGround, layRing, markSpot, of, soft } from "./GolfCourse.ts";
import { blend, colourOf, froth } from "./Isle.ts";
import { barrel, chestToy, crate } from "./IsleModels.ts";
import { curve, model, palm, rock, tuft } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { Field } from "./Outlines.ts";
import { blade, bodied, brass, formed, graded, ink, luck, petalled, plank, timber, whole } from "./Props.ts";
import { beachBall, chair, crab, crest, cutter, flamingo, parasol, seaShell, starfish, towel, weed } from "./Seaside.ts";
import type { Build } from "./Toys.ts";

const sea = -drop - 2;
const chalk: Skin = { kind: "enamel", colour: "#f4ecdd" };
const coral: Skin = { kind: "enamel", colour: "#e2584a" };
const cane: Skin = { kind: "wood", colour: "#d9b06a", along: 2 };
const palmTones = ["#6aa84a", "#7fb94f", "#5b9a56", "#8fb84c"] as const;
const stones = ["#a9a49b", "#97948f", "#b8ab99", "#8f979b"] as const;
const petals = ["#e4495c", "#f5a13b", "#f3e3cf", "#e977a5", "#f2c744"] as const;
const [skyBlue, deepBlue, bellyWhite, bellyGrey] = ["#5b9fd8", "#356fae", "#eef0ea", "#b7c6cd"].map(colourOf);

const bamboo = (variant: number): Mould =>
    model(`bamboo${variant % 4}`, (mould) => {
        const kind = variant % 4;
        const high = [43, 47, 40, 45][kind];
        const ridges: Flat[] = [[0, 0], [5.3, 0]];
        for (let node = 9 + kind * 3; node < high - 5; node += 13 + (kind % 3)) ridges.push([5.2, node - 1.5], [6.2, node], [5.2, node + 1.5]);
        ridges.push([5.3, high], [3.8, high], [3.6, high - 2.4], [0, high - 2.4]);
        mould.lathe({ kind: "clay", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased(ridges, 0.6, 2), 12);
    });

export const hibiscus = (variant: number): Mould =>
    model(`hibiscus${variant % 3}`, (mould) => {
        const kind = variant % 3;
        for (let leaf = 0; leaf < 6; leaf++) mould.within(placed(spun(leaf * 1.1 + kind), moved(9, 0, 3), spun(-0.3, 1)), () => mould.ball({ kind: "foliage", colour: leaf % 2 ? "#5f9d4c" : "#79b256" }, 0, 0, 0, 7.4, 3.8, 1.4));
        const heads = [[[0, 0, 8, 1]], [[-4, 2, 8, 0.86], [7, -3, 10, 0.72]], [[1, 1, 9, 0.9], [-8, -4, 7, 0.6], [8, 5, 6, 0.6]]][kind];
        for (const [x, y, z, size] of heads) mould.within(placed(moved(x, y, z), sized(size), spun(0.5, 0), spun(x)), () => {
            petalled(mould, { kind: "clay", colour: "#ffffff", tint: 1 }, 5, 5.4, 0, 6, 4.4, 1.2, 0.34);
            petalled(mould, { kind: "clay", colour: "#9c2342" }, 5, 1.6, 0.9, 2.6, 1.5, 0.8, 0.34);
            mould.tube({ kind: "clay", colour: "#f8d254" }, [[0, 0, 0], [0.6, 1.4, 5], [1, 3, 8.4]], (share) => 0.8 + share * 0.9, 7);
        });
    });

const shoreOf = (x: number, y: number, wide: number, deep: number, grown: number): Flat[] =>
    Array.from({ length: 40 }, (_, step): Flat => {
        const turn = (step / 40) * whole;
        const wobble = 1 + 0.12 * (Math.sin(turn * 2 + x) + 0.6 * Math.sin(turn * 3 + y));
        return [x + Math.cos(turn) * wobble * (wide + grown), y + Math.sin(turn) * wobble * (deep + grown * 0.85)];
    });
const foamed = ({ loose }: Diorama, loop: readonly Flat[], seed: number): void => {
    froth(loose, loop, sea + 0.2, 1.8, (_share, x, y) => 2.4 + 4.6 * Math.max(0, lumps(x / 17, y / 15, seed) + 0.4), true);
};
const sandy = (share: number): Skin => ({ kind: "sand", colour: ["#f1dfb2", "#ead2a0", "#d3b883", "#b79c70"][share] });
const islet = (toys: Diorama, x: number, y: number, wide: number, deep: number, high = 9): number => {
    toys.swell(x, y, wide, deep, [[0, sea + high, sandy(0)], [0.36, sea + high * 0.93, sandy(0)], [0.66, sea + high * 0.6, sandy(1)], [0.88, sea + 2, sandy(2)], [1, sea - 0.6, sandy(3)], [1.14, sea - 7, sandy(3)]]);
    foamed(toys, shoreOf(x, y, wide, deep, 1.5), x);
    const from = Math.floor(luck(x, 1) * 40);
    froth(toys.loose, [...shoreOf(x, y, wide, deep, 11), ...shoreOf(x, y, wide, deep, 11)].slice(from, from + 15), sea + 0.1, 0.8, (share) => 0.4 + 2.2 * Math.sin(share * Math.PI));
    return sea + high;
};

const whaleTurn = 0.16;
const spine = (share: number): Vec => [mix(-112, 94, share), 0, 18 + 50 * soft((share - 0.6) / 0.5) ** 1.3];
const girth = (share: number): Flat => {
    const round = share < 0.36 ? Math.sqrt(Math.max(0, 1 - ((0.36 - clamp(share, 0, 1)) / 0.36) ** 2.3)) : mix(1, 0.15, soft((share - 0.36) / 0.62));
    return [50 * round, 45 * round];
};
const lip = (share: number): number => 0.16 - 0.5 * soft((share - 0.36) / 0.4) + 0.14 * Math.sin(share * 7);
const onWhale = (share: number, turn: number, out = 1): Vec => {
    const [[x, , z], [wide, high]] = [spine(share), girth(share)];
    return [x, Math.cos(turn) * wide * out, z + Math.sin(turn) * high * out];
};
export const whale = (): Mould =>
    model("lagoonWhale", (mould) => {
        bodied(mould, "enamel", [34, 40], spine, girth, (share, turn) => blend(skyBlue, deepBlue, clamp(0.5 + 0.7 * lumps(share * 7, turn * 1.6, 3) + 0.4 * (Math.sin(turn) - 0.4), 0, 1)), [lip, (share) => Math.PI - lip(share)], false);
        bodied(mould, "enamel", [61, 40], spine, (share) => girth(share).map((reach) => reach * 0.985) as unknown as Flat, (share, turn) => blend(bellyWhite, bellyGrey, share < 0.62 && Math.cos(turn * 27) > 0.55 ? 0.85 : 0), [(share) => Math.PI - lip(share), (share) => whole + lip(share)], false);
        mould.tube({ kind: "enamel", colour: "#28527f" }, Array.from({ length: 17 }, (_, step): Vec => onWhale(0.015 + step * 0.027, lip(0.015 + step * 0.027) + 0.02 + 0.2 * Math.max(0, step / 16 - 0.7), 1.005)), (share) => 1.5 + share, 7);
        mould.within(moved(...onWhale(0.47, 0.42, 0.99)), () => mould.ball({ kind: "clay", colour: "#ef9fa9" }, 0, 0, 0, 8, 2.8, 5));
        const [x, y, z] = onWhale(0.335, 0.56, 0.975);
        mould.ball({ kind: "enamel", colour: "#f7f4ec" }, x, y, z, 9, 4.4, 10);
        mould.ball({ kind: "enamel", colour: "#1f2b3a" }, x - 1, y + 2.6, z + 0.6, 6.2, 3, 7.2);
        mould.ball({ kind: "enamel", colour: "#ffffff" }, x - 3, y + 5, z + 4.2, 2.2, 1.1, 2.4);
        mould.within(placed(moved(-12, 44, 5), spun(0.62), spun(0.3, 0)), () => mould.ball({ kind: "enamel", colour: "#3f7fc0" }, 5, 11, 0, 13, 23, 4.8));
        mould.within(placed(moved(100, 0, 70), spun(0.86), spun(0.34, 0)), () => {
            const lobe: Flat[] = [[0, 9], [9, 12], [22, 8], [36, -2], [46, -17], [30, -19], [15, -15], [5, -9], [0, -4]];
            mould.slab({ kind: "enamel", colour: "#3f7fc0" }, [[...lobe, ...lobe.slice(1, -1).toReversed().map(([x, y]): Flat => [-x, y])]], -3.4, 6.8, 3.2);
        });
        for (const [share, turn, reach] of [[0.13, 1.1, 2.6], [0.17, 1.34, 1.8], [0.11, 1.5, 1.6], [0.6, 1.2, 2.2], [0.64, 1.5, 1.6]]) mould.within(moved(...onWhale(share, turn)), () => mould.ball({ kind: "clay", colour: "#dfe5e2" }, 0, 0, 0, reach, reach, reach * 0.7));
        mould.lathe({ kind: "clay", colour: "#27507d" }, onWhale(0.4, Math.PI / 2)[0], 0, onWhale(0.4, Math.PI / 2)[2] - 1, eased([[0, 0], [3.4, 0], [6, 2], [4.8, 3], [0, 0.4]], 0.8), 20);
        const edge = Array.from({ length: 27 }, (_, step) => step / 26).map((share): Flat => {
            const [[x, , z], [wide, high]] = [spine(share * 0.82), girth(share * 0.82)];
            return [x, wide * Math.sqrt(Math.max(0, 1 - (z / Math.max(high, z)) ** 2)) + 1];
        });
        const loop = [...edge, ...edge.slice(1, -1).toReversed().map(([x, y]): Flat => [x, -y])];
        froth(mould, loop, 0.4, 2.4, (_share, x, y) => 3 + 5.4 * Math.max(0, lumps(x / 15, y / 13, 4) + 0.4), true);
        froth(mould, edge.map(([x, y]): Flat => [x * 1.12 - 4, y * 1.22 + 10]), 0.1, 1, (share) => 0.3 + 2.6 * Math.sin(share * Math.PI) * Math.max(0, Math.sin(share * 11)));
    });
const whaleFoot = 34;
const whaleScale = 1.16;
export const spoutPhases = 12;
export const whaleSpout = (mark: Course["mark"]): Point => {
    const [x, , z] = onWhale(0.4, Math.PI / 2);
    return markSpot(mark, whaleFoot, whaleScale, [Math.cos(whaleTurn) * x, Math.sin(whaleTurn) * x, z + 2], sea);
};
export const spout = (phase: number): Build => (toys) =>
    toys.upright(0, 0, 0, () => {
        const { loose } = toys;
        for (let jet = 0; jet < 9; jet++) {
            const [turn, far, high] = [jet * 2.4 + 0.5, 15 + 18 * luck(jet, 3), 76 + 30 * luck(jet, 8)];
            for (let drip = 0; drip < 6; drip++) {
                const share = (drip + phase / spoutPhases) / 6;
                const reach = (2.8 + 2.6 * luck(jet, drip + 11)) * Math.sin(Math.min(1, share * 3 + 0.35) * (Math.PI / 2)) * (1 - 0.6 * share);
                loose.ball({ kind: "enamel", colour: (jet + drip) % 3 ? "#e4f4f6" : "#bfe6ee" }, Math.cos(turn) * far * share ** 1.3 * 1.5, Math.sin(turn) * far * share ** 1.3, high * 4 * share * (1 - share) * (1 - share * 0.2), reach, reach, reach * 1.3);
            }
        }
        for (let puff = 0; puff < 13; puff++) loose.ball({ kind: "cotton", colour: "#f0f8f8" }, Math.cos(puff * 0.9 + phase) * 2.6, Math.sin(puff * 0.9 + phase) * 2.6, 1 + puff * 3.2, 3.6 - puff * 0.12, 3.6 - puff * 0.12, 3.4);
    });

const flops = (toys: Diorama, { x, y }: Point): void => {
    const { loose } = toys;
    const sole = (grown: number): Flat[] => Array.from({ length: 52 }, (_, step): Flat => {
        const turn = (step / 52) * whole;
        const [along, aside] = [Math.cos(turn), Math.sin(turn)];
        return [along * (96 + grown), (Math.sign(aside) * Math.abs(aside) ** 0.82 * (34 + 8 * along + 5 * along * along) + 7 * along * Math.max(0, along)) * (1 + grown / 40)];
    });
    const flop = (side: 1 | -1) => loose.within(sized(1, side, 1), () => {
        loose.slab(chalk, [sole(0)], -7, 13, 5);
        loose.slab({ kind: "enamel", colour: "#f2b53f" }, [sole(0.9)], -2, 4, 1.6);
        loose.slab({ kind: "cloth", colour: "#2d7f9f" }, [sole(-3)], 4, 4.4, 2);
        for (const [middle, long, wide] of [[-52, 25, 21], [38, 33, 27]]) loose.slab({ kind: "cloth", colour: "#256c89" }, [Array.from({ length: 30 }, (_, step): Flat => [middle + Math.cos((step / 30) * whole) * long, 4 + Math.sin((step / 30) * whole) * wide])], 7.4, 1.4, 1);
        for (let leaf = 0; leaf < 5; leaf++) loose.within(placed(moved(-14, 2, 8.4), spun(leaf * 0.62 + 0.3)), () => loose.ball({ kind: "cloth", colour: "#8fd0c4" }, 11, 0, 0, 10, 2.8, 0.9));
        const straps = (aside: number): Vec[] => curve([60, 8, 8], [36, 8 + aside * 0.9, 34], [-10, aside, 6], 14);
        for (const aside of [-37, 41]) loose.tube(coral, straps(aside), (share) => 6 + 2.4 * share, 14);
        loose.lathe(coral, 60, 8, 4, eased([[0, 0], [6, 0], [7, 10], [4, 15], [0, 15.6]], [0, 1, 4, 3, 0], 4), 22);
        loose.within(placed(moved(56, 8, 22), sized(1.5), spun(0.4, 1)), () => {
            petalled(loose, { kind: "enamel", colour: "#f7efe0" }, 5, 6, 0, 6, 4.6, 1.8, 0.3);
            loose.ball({ kind: "enamel", colour: "#f2b53f" }, 0, 0, 2.4, 3.2, 3.2, 2.6);
        });
    });
    const ripple = (atX: number, atY: number, turn: number) => {
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        const loop = (grown: number) => sole(grown).map(([along, aside]): Flat => [atX + along * cos - aside * sin * 0.9, atY + along * sin + aside * cos * 0.9 + 3]);
        froth(loose, loop(3), sea + 0.3, 2.2, (_share, spotX, spotY) => 3 + 5.6 * Math.max(0, lumps(spotX / 17, spotY / 15, 3) + 0.36), true);
        froth(loose, loop(17).slice(4, 23), sea + 0.1, 1, (share) => 0.3 + 2.8 * Math.sin(share * Math.PI));
    };
    const away = x > 960 ? 1 : -1;
    for (const [side, atX, atY, turn, tilt] of [[1, x - away * 38, y - 40, -1.16, 0.05], [-1, x + away * 46, y + 26, -1.62, -0.05]] as const) {
        ripple(atX, atY, turn);
        loose.within(placed(moved(atX, atY, sea + 5), sized(1, 0.92, 0.9), spun(turn), spun(tilt, 1)), () => flop(side));
    }
    toys.put(crab(), x + away * 42, y + 74, { z: sea + 15, size: 1, turn: 0.2 });
};

export const hutOnStilts = (): Mould =>
    model("lagoonHut", (mould) => {
        for (const x of [-30, 0, 30]) for (const y of [-24, 26]) mould.post(timber, x, y, -10, 3.4, 26, 0.8);
        for (let board = 0; board < 9; board++) mould.box({ kind: "wood", colour: ["#c99d66", "#b98a54", "#d3aa74"][board % 3], along: 1 }, board * 9 - 36, 2, 13, 8.4, 68 + (board % 3) * 3, 3.4, 1);
        for (let stake = 0; stake < 26; stake++) {
            const turn = (stake / 26) * whole;
            if (Math.abs(turn - Math.PI / 2) < 0.34) continue;
            mould.post({ kind: "wood", colour: stake % 2 ? "#dfba78" : "#cfa562" }, Math.cos(turn) * 24, Math.sin(turn) * 21 - 4, 15, 3, 25, 1);
        }
        for (const side of [-1, 1]) mould.post(timber, side * 9, 17, 15, 2, 25, 0.8);
        mould.box({ kind: "cloth", colour: "#33414f" }, 0, 12, 15, 15, 3, 24, 0.6);
        mould.sheet({ kind: "cloth", colour: "#e2584a" }, 9, 6, (across, down) => [-7 + across * 8, 18.6 + Math.sin(across * 14) * 1.2, 38 - down * 21]);
        for (let row = 0; row < 5; row++) mould.sheet({ kind: "wood", colour: row % 2 ? "#cda252" : "#ddb765" }, 73, 5, (across, down) => {
            const [turn, share] = [across * whole, (row + down * 1.36) / 5];
            const reach = 5 + 35 * share + (down > 0.9 ? 2.6 * Math.sin(across * 160 + row) : 0) + down * 2;
            return [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.92 - 4, 76 - 41 * share ** 0.9 + down * 1.2];
        });
        mould.ball(timber, 0, -4, 77, 4.6, 4.6, 5);
        for (const [x, y, turn] of [[25, 30, 0.4], [-28, 31, -0.2]]) mould.within(placed(moved(x, y, 17), spun(turn)), () => mould.lathe({ kind: "clay", colour: "#c8683f" }, 0, 0, 0, eased([[0, 0], [4, 0], [5.6, 6], [4, 10], [4.8, 11], [3, 11], [0, 9]], 1), 18));
    });

const atoll = (toys: Diorama, { farAt, reachAt }: Ground, { x, y, wide, high }: Lake, random: Random): void => {
    const { loose } = toys;
    const at = (turn: number, share: number): Flat => [x + Math.cos(turn) * share * reachAt(turn) * wide, y + Math.sin(turn) * share * reachAt(turn) * high];
    const ringed = (share: number): Flat[] => Array.from({ length: 56 }, (_, step) => at((step / 56) * whole, share));
    for (const [share, seed] of [[1.03, 2], [0.62, 5]]) foamed(toys, ringed(share), seed);
    const outer = ringed(1.15);
    for (const [from, count] of [[3, 14], [24, 9], [40, 12]]) froth(loose, outer.slice(from, from + count), sea + 0.1, 0.8, (share) => 0.3 + 2.4 * Math.sin(share * Math.PI));
    const size = clamp(wide / 150, 0.62, 1.12);
    const [hutX, hutY] = at(4.4, 0.24);
    toys.put(hutOnStilts(), hutX, hutY + 16, { z: sea, size: 1.22 * size, turn: 0.1 });
    const jetty = 2.2;
    const [landX, landY] = at(jetty, 0.72);
    const [fromX, fromY] = [hutX - 6 * size, hutY + 46 * size];
    const [long, turn] = [Math.hypot(landX - fromX, landY - fromY), Math.atan2(landY - fromY, landX - fromX)];
    loose.within(placed(moved(fromX, fromY, sea + 11), spun(turn)), () => {
        for (let board = 0; board * 7 < long; board++) loose.box({ kind: "wood", colour: board % 2 ? "#bf935f" : "#cda673", along: 1 }, board * 7 + 3, (board % 3) - 1, -board * 0.25, 6.4, 17 + (board % 3), 2.8, 0.9);
    });
    const spots = [3.3, 3.75, 5.0, 5.5, 5.9, 0.35, 1.0].map((spot, place) => ({ spot: spot + between(random, -0.1, 0.1), place }));
    for (const { spot, place } of spots.toSorted((one, other) => Math.sin(one.spot) - Math.sin(other.spot))) {
        const [palmX, palmY] = at(spot, 0.82);
        if (farAt(palmX, palmY - 40) < 40 || place % 7 === 6) continue;
        toys.put(palm(place), palmX, palmY, { z: sea + 5, size: between(random, 1.5, 2.1) * (0.6 + 0.4 * size), turn: random() * 6, tint: of(palmTones, place), leaning: Math.cos(spot) * 0.16 });
        toys.put(tuft(), palmX + 13, palmY + 6, { z: sea + 6, size: 1.1, tint: "#8fb458" });
    }
    const [chestX, chestY] = at(1.12, 0.84);
    toys.put(model("lagoonChest", (mould) => chestToy(mould, 0.9)), chestX, chestY, { z: sea + 5, size: 1.05, turn: -0.3 });
    const word = [[[4, -7], [-3, -8], [-5, -3], [0, 0], [5, 3], [3, 8], [-4, 7]], [[0, -8], [5, -4], [6, 2], [2, 8], [-3, 7], [-6, 2], [-5, -5]], [[4, -7], [-3, -8], [-5, -3], [0, 0], [5, 3], [3, 8], [-4, 7]]];
    const [wordX, wordY] = at(1.72, 0.84);
    for (const [letter, dots] of word.entries()) for (const [dot, [across, down]] of dots.entries()) loose.blob({ kind: "stone", colour: of(stones, dot) }, wordX + (letter - 1) * 19 * size + across * 0.95, wordY + down * 0.95, sea + 9, 3, 2.6, 2.2, 0.4, dot + letter * 9, 1.4, 9);
};

const bones = (share: number): Vec => {
    const turn = Math.PI * (0.93 - 0.86 * share);
    return [Math.cos(turn) * 34, 0, Math.sin(turn) * 34 - 8];
};
const dolphin = (): Mould =>
    model("dolphin", (mould) => {
        const thick = (share: number): Flat => {
            const at = clamp(share, 0, 1);
            const reach = at < 0.12 ? mix(1.6, 3.4, at / 0.12) : at < 0.44 ? mix(4.4, 11, soft((at - 0.12) / 0.32)) : mix(11, 2, soft((at - 0.44) / 0.56));
            return [reach * 0.92, reach];
        };
        const [back, pale] = [colourOf("#6d8fae"), colourOf("#e3e9ea")];
        const line = () => -0.1;
        bodied(mould, "enamel", [20, 34], bones, thick, () => back, [line, () => Math.PI + 0.1], false);
        bodied(mould, "enamel", [18, 34], bones, thick, () => pale, [() => Math.PI + 0.1, () => whole - 0.1], false);
        for (const side of [-1, 1]) {
            const [x, , z] = bones(0.2);
            mould.ball(ink, x + 1, side * 6.4, z + 2.4, 1.5, 1, 1.6);
            mould.within(placed(moved(bones(0.36)[0], side * 9, bones(0.36)[2] - 5), spun(side * 0.5), spun(-side * 0.6, 0)), () => mould.ball({ kind: "enamel", colour: "#587996" }, 6, side * 5, 0, 5, 9, 1.8));
        }
        const [finX, , finZ] = bones(0.5);
        mould.within(placed(moved(finX, 0, finZ + 8), spun(Math.PI / 2, 0)), () => mould.slab({ kind: "enamel", colour: "#587996" }, [[[-8, 0], [8, 0], [13, 13], [4, 9]]], -1.6, 3.2, 1.4));
        const [tailX, , tailZ] = bones(0.985);
        mould.within(placed(moved(tailX, 0, tailZ), spun(-0.9, 1), spun(0.6)), () => mould.slab({ kind: "enamel", colour: "#587996" }, [[[-2, 0], [6, -7], [13, -17], [15, -6], [11, 0], [15, 6], [13, 17], [6, 7]]], -1.5, 3, 1.4));
        for (const x of [-33, 34]) for (let puff = 0; puff < 7; puff++) mould.blob({ kind: "cotton", colour: "#f1f8f7" }, x + Math.cos(puff * 0.9) * 9, Math.sin(puff * 0.9) * 7, 1, 5.4, 4.6, 3.6, 0.4, puff, 1.6, 12);
    });

export const turtle = (): Mould =>
    model("lagoonTurtle", (mould) => {
        const skin: Skin = { kind: "clay", colour: "#7fae6a" };
        mould.ball({ kind: "enamel", colour: "#5d7d43" }, 0, 0, 2, 22, 18, 12);
        for (const [x, y] of [[0, 0], [12, 0], [-12, 0], [6, 10.4], [-6, 10.4], [6, -10.4], [-6, -10.4]]) mould.within(placed(moved(x * 0.92, y * 0.9, 2 + 12.4 * Math.sqrt(Math.max(0, 1 - (x / 23) ** 2 - (y / 19) ** 2))), spun(y * 0.04, 0), spun(x * 0.03, 1), spun(0.5)), () => mould.lathe({ kind: "enamel", colour: "#93a957" }, 0, 0, -1.4, eased([[0, 0], [5.8, 0], [5, 2], [0, 2.6]], [0, 0.8, 1.2, 0]), 6));
        mould.lathe({ kind: "enamel", colour: "#c4b36c" }, 0, 0, -1, eased([[17, -1], [23.4, 0], [22, 3], [18, 4]], 1.2), 34);
        mould.tube(skin, [[19, 0, 2], [28, 0, 5], [34, 0, 5]], (share) => 5 + share * 2, 12);
        for (const side of [-1, 1]) {
            mould.ball(ink, 36, side * 5.6, 8, 1.5);
            mould.within(placed(moved(13, side * 15, 0), spun(side * 0.5)), () => mould.ball(skin, 2, side * 12, 0, 6.4, 15, 2.4));
            mould.within(placed(moved(-16, side * 11, -0.4), spun(-side * 0.7)), () => mould.ball(skin, -4, side * 5, 0, 5.4, 9, 2));
        }
        froth(mould, Array.from({ length: 30 }, (_, step): Flat => [Math.cos((step / 30) * whole) * 25, Math.sin((step / 30) * whole) * 21]), -1, 1.2, (_share, x, y) => 0.8 + 2.4 * Math.max(0, lumps(x / 9, y / 9, 2) + 0.3), true);
    });

const octopus = (): Mould =>
    model("lagoonOctopus", (mould) => {
        const skin: Skin = { kind: "enamel", colour: "#e0674a" };
        mould.blob(skin, 0, -2, 34, 29, 26, 30, 0.07, 3, 1.3, 40);
        mould.blob(skin, 0, 2, 10, 27, 23, 15, 0.08, 6, 1.4, 34);
        for (const [x, z, reach] of [[-15, 54, 4.4], [-6, 61, 3.2], [13, 57, 3.8], [19, 47, 2.8], [2, 52, 2.4]]) mould.ball({ kind: "enamel", colour: "#f0a07a" }, x, 8, z, reach, reach * 0.8, reach);
        for (const side of [-1, 1]) {
            mould.ball(chalk, side * 9.6, 21, 31, 8, 5, 9);
            mould.ball(ink, side * 8.8, 25, 30.4, 4, 2.6, 5);
            mould.ball({ kind: "enamel", colour: "#ffffff" }, side * 8.8 - 1.4, 27.2, 33, 1.5, 1, 1.7);
        }
        mould.tube({ kind: "enamel", colour: "#8f3428" }, curve([-7, 24, 18], [0, 27, 13], [8, 24, 19]), 1.4, 7);
        for (let arm = 0; arm < 7; arm++) {
            const turn = 0.2 + arm * 0.86 + 0.2 * luck(arm, 2);
            const [cos, sin, far, high] = [Math.cos(turn), Math.sin(turn), 47 + 13 * luck(arm, 5), 22 + 15 * luck(arm, 9)];
            const swirl = arm % 2 ? 1 : -1;
            const tip = Array.from({ length: 12 }, (_, step): Vec => {
                const [bend, reach] = [Math.PI + step * 0.46, 11 - step * 0.78];
                const [out, up] = [far + 11 + Math.cos(bend) * reach * 1.05, high - 9 + Math.sin(bend) * reach * -1.2];
                return [cos * out - sin * swirl * step * 0.6, sin * out + cos * swirl * step * 0.6, up];
            });
            const spots: Vec[] = [[cos * 17, sin * 14, 8], [cos * far * 0.62, sin * far * 0.6, -6], [cos * far * 0.94, sin * far * 0.92, 1], ...tip];
            mould.tube(skin, curve(spots[0], spots[1], spots[2], 7).concat(tip), (share) => 8 - 5.4 * share, 11);
            for (const [step, [x, y, z]] of tip.entries()) if (step % 2 === 0) mould.ball({ kind: "enamel", colour: "#f6c6ac" }, x + cos * -1.6, y + 3.4 - step * 0.16, z + 1, 2 - step * 0.1);
            froth(mould, Array.from({ length: 14 }, (_, step): Flat => [cos * far * 0.93 + Math.cos((step / 14) * whole) * 11, sin * far * 0.92 + Math.sin((step / 14) * whole) * 9]), 0, 1, (_share, x, y) => 0.9 + 2.4 * Math.max(0, lumps(x / 7, y / 7, 2) + 0.3), true);
        }
        mould.within(placed(moved(3, -3, 60), spun(0.16, 1), spun(0.1, 0)), () => {
            mould.lathe({ kind: "cloth", colour: "#f3ead8" }, 0, 0, -1, eased([[0, 0], [16, 0], [17, 8], [21, 13], [16, 17], [0, 18]], [0, 1, 2, 4, 4, 0], 4), 34);
            mould.lathe({ kind: "cloth", colour: "#2f5b8d" }, 0, 0, -1.4, eased([[15.6, 0], [17.2, 0], [17.4, 6.4], [15.6, 6.4]], 0.6), 34);
            mould.sheet({ kind: "cloth", colour: "#2f5b8d" }, 5, 6, (across, down) => [-15 - down * 13 + across * 5, 2 + across * 3, 3 - down * 5 + Math.sin(down * 5) * 2]);
        });
    });

export const wreck = (foam = true): Mould =>
    model(`lagoonWreck${foam ? "" : " under"}`, (mould) => {
        mould.within(placed(moved(0, 0, -6), spun(0.12, 0), spun(-0.42, 1)), () => {
            const hull = (skin: Skin, grown: number, low: number, high: number) => formed(mould, skin.kind, 40, 7, (around, up) => {
                const [cos, sin] = [Math.cos(around * whole), Math.sin(around * whole)];
                const flare = grown * (0.58 + 0.42 * Math.sin(up * Math.PI * 0.5));
                return [cos * 58 * flare * (cos > 0 ? 1.18 : 0.72), sin * 26 * flare * (cos > 0 ? 1 - 0.5 * cos ** 2 : 1), mix(low, high, up) + 9 * Math.max(0, cos) ** 3 * up];
            }, () => colourOf(skin.colour));
            hull({ kind: "wood", colour: "#8a5c3a" }, 1, -26, 14);
            hull({ kind: "wood", colour: "#6d452a" }, 1.05, 12, 17.4);
            hull({ kind: "painted", colour: "#c9503f" }, 1.03, -4, 1);
            mould.within(placed(moved(6, 0, 12), sized(1, 1, 0.08)), () => mould.ball(plank, 0, 0, 0, 52, 21, 12));
            for (const [x, y, reach] of [[-12, 27, 8], [22, 24, 6]]) mould.blob({ kind: "painted", colour: "#2c211b" }, x, y - 3, -6, reach, 4, reach * 0.9, 0.5, x, 2, 14);
            mould.tube(timber, [[66, 0, 24], [88, 0, 36], [102, 0, 44]], 2.8, 9);
            mould.post(timber, 8, 0, 8, 3.8, 104, 1, 2.6);
            mould.lathe(plank, 8, 0, 82, eased([[0, 0], [9, 0], [11, 10], [9.6, 10], [8, 2], [0, 2]], 0.8), 22);
            mould.tube(timber, [[8, -34, 74], [8, 0, 76], [8, 34, 73]], 2, 8);
            mould.sheet({ kind: "cloth", colour: "#efe4cc" }, 15, 12, (across, down) => {
                const torn = down > 0.55 ? Math.max(0, lumps(across * 6, 2, 4) + 0.2) * 34 * (down - 0.55) * 2 : 0;
                return [10 + 13 * Math.sin(down * Math.PI * 0.8), (across - 0.5) * 62, 72 - down * 46 + torn];
            });
            mould.sheet({ kind: "cloth", colour: "#33303a" }, 11, 7, (across, down) => [9 + across * 25, 2 * Math.sin(across * 5), 112 - down * 16 - across * 3]);
            mould.ball(chalk, 21, 1.6, 104, 3.2, 1.6, 3);
            for (const lean of [0.7, -0.7]) mould.within(placed(moved(21, 1.6, 99), spun(lean, 1)), () => mould.tube(chalk, [[-5, 0, 0], [5, 0, 0]], 0.9, 5));
        });
        if (!foam) return;
        const edge = (grown: number) => Array.from({ length: 44 }, (_, step): Flat => [Math.cos((step / 44) * whole) * (43 + grown) - 6, Math.sin((step / 44) * whole) * (25 + grown) + 2]);
        froth(mould, edge(0), 0.3, 2, (_share, x, y) => 2 + 6 * Math.max(0, lumps(x / 12, y / 10, 6) + 0.36), true);
        froth(mould, edge(11).slice(3, 24), 0.1, 0.9, (share) => 0.3 + 2.4 * Math.sin(share * Math.PI));
    });

export const reef = (variant: number, foam = true): Mould =>
    model(`reef${variant % 4}${foam ? "" : " under"}`, (mould) => {
        const kind = variant % 4;
        const skin: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        const other: Skin = { kind: "clay", colour: "#ffffff", tint: 2 };
        const branches = (x: number, y: number, tone: Skin, count: number, high: number) => {
            for (let branch = 0; branch < count; branch++) {
                const turn = (branch / count) * whole + kind;
                const [out, up] = [9 + 8 * luck(kind, branch), high * (0.7 + 0.5 * luck(kind + 3, branch))];
                const tip: Vec = [x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.8, up];
                mould.tube(tone, curve([x, y, -4], [x + Math.cos(turn) * out * 0.9, y + Math.sin(turn) * out * 0.7, up * 0.3], tip, 6), (share) => 3.6 - 1.2 * share, 8);
                for (const side of [-1, 1]) mould.tube(tone, [[mix(x, tip[0], 0.72), mix(y, tip[1], 0.72), up * 0.56], [tip[0] + Math.cos(turn + side * 1.4) * 6, tip[1] + Math.sin(turn + side * 1.4) * 5, up * 0.92]], (share) => 2.6 - share * 0.8, 7);
            }
        };
        if (kind === 0) branches(0, 0, skin, 7, 27);
        else if (kind === 1) {
            mould.blob(skin, -6, 0, 5, 17, 14, 13, 0.34, 5, 3.4, 40);
            branches(17, 5, other, 5, 18);
        } else if (kind === 2) for (const [x, y, reach, high] of [[-11, -3, 6, 27], [0, 4, 7.4, 20], [12, -2, 5.4, 31], [5, -9, 5, 24], [-18, 6, 4.6, 14]]) {
            mould.lathe(skin, x, y, -4, eased([[0, 0], [reach * 0.7, 0], [reach, high], [reach * 1.14, high + 2], [reach * 0.72, high + 2], [reach * 0.6, high - 7], [0, high - 8]], [0, 1, 3, 1, 1, 2, 0]), 18);
        } else {
            for (const [x, turn, reach] of [[-9, -0.3, 22], [12, 0.4, 17]]) mould.within(placed(moved(x, 0, -5), spun(turn)), () => {
                for (let rib = 0; rib < 11; rib++) {
                    const lean = (rib / 10 - 0.5) * 2.5;
                    mould.tube(x < 0 ? skin : other, curve([0, 0, 0], [Math.sin(lean) * reach * 0.5, 0, Math.cos(lean) * reach * 0.8], [Math.sin(lean) * reach, 0, Math.cos(lean * 0.8) * reach * 1.4], 6), (share) => 1.8 - share * 0.6, 6);
                }
                for (const ring of [0.5, 0.74, 0.95]) mould.tube(x < 0 ? skin : other, Array.from({ length: 11 }, (_, step): Vec => { const lean = (step / 10 - 0.5) * 2.5; return [Math.sin(lean) * reach * ring, 0, Math.cos(lean * 0.8) * reach * 1.4 * ring]; }), 1, 5);
            });
        }
        for (let pebble = 0; pebble < 6; pebble++) mould.blob({ kind: "stone", colour: "#8f9c96" }, Math.cos(pebble * 1.1 + kind) * 19, Math.sin(pebble * 1.1 + kind) * 13, -2, 7, 5.4, 4, 0.5, pebble, 1.4, 12);
        if (foam) froth(mould, Array.from({ length: 30 }, (_, step): Flat => [Math.cos((step / 30) * whole) * 27, Math.sin((step / 30) * whole) * 20]), 0, 1, (_share, x, y) => 0.5 + 3.2 * Math.max(0, lumps(x / 10, y / 9, kind) + 0.24), true);
    });

export const buoy = (variant: number): Mould =>
    model(`lagoonBuoy${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const [body, band] = [[coral, chalk], [{ kind: "enamel", colour: "#3f8f63" } as Skin, chalk], [{ kind: "enamel", colour: "#f2b53f" } as Skin, ink]][kind];
        mould.within(spun([0.1, -0.13, 0.08][kind], 1), () => {
            mould.lathe(body, 0, 0, -5, eased([[0, 0], [17, 0], [20, 7], [17, 13], [0, 14]], [0, 3, 5, 3, 0], 4), 34);
            mould.lathe(band, 0, 0, 8, eased([[0, 0], [11, 0], [9.4, 12], [0, 12]], 0.8), 28);
            mould.lathe(body, 0, 0, 20, eased([[0, 0], [9.2, 0], [7.4, 13], [0, 13]], 0.8), 28);
            for (let leg = 0; leg < 4; leg++) mould.tube(ink, [[Math.cos(leg * 1.57) * 6, Math.sin(leg * 1.57) * 6, 32], [Math.cos(leg * 1.57) * 3.4, Math.sin(leg * 1.57) * 3.4, 48]], 1, 6);
            mould.lathe(brass, 0, 0, 36, eased([[0, 9], [2.4, 8.6], [3.4, 3], [5, 0], [0, 0]], 1), 18);
            mould.ball({ kind: "glow", colour: "#ffe28a", glow: 0.32 }, 0, 0, 50, 3.8);
        });
        froth(mould, Array.from({ length: 28 }, (_, step): Flat => [Math.cos((step / 28) * whole) * 21, Math.sin((step / 28) * whole) * 20]), 0, 1.4, (_share, x, y) => 1.4 + 3 * Math.max(0, lumps(x / 9, y / 9, kind) + 0.3), true);
    });

export const raft = (variant: number): Mould =>
    model(`lagoonRaft${variant % 2}`, (mould) => {
        for (let log = 0; log < 6; log++) mould.tube({ kind: "wood", colour: ["#b98a58", "#a87848", "#c69a66"][log % 3], along: 1 }, [[-36 - (log % 3) * 3, log * 9 - 22.5, 1], [0, log * 9 - 22.5, 1.4], [35 + ((log * 2) % 3) * 3, log * 9 - 22.5, 1]], 4.8, 12);
        for (const x of [-24, 22]) for (const lash of [-1.8, 1.8]) mould.tube({ kind: "cloth", colour: "#e6cf9c" }, Array.from({ length: 13 }, (_, step): Vec => [x + lash, step * 4.5 - 27, 6 + 1.2 * Math.abs(Math.sin((step * Math.PI) / 2))]), 1.3, 6);
        mould.post(timber, -4, 0, 4, 2.6, 66, 1, 2);
        mould.tube(timber, [[-4, -27, 60], [-4, 0, 62], [-4, 27, 60]], 1.6, 7);
        const stripes = variant % 2 ? ["#e2584a", "#f3ead8"] : ["#3c86a8", "#f0c35c"];
        for (let strip = 0; strip < 5; strip++) mould.sheet({ kind: "cloth", colour: stripes[strip % 2] }, 4, 10, (side, down) => [-2 + 14 * Math.sin(down * Math.PI * 0.85), -25 + (strip + side) * 10, 59 - down * 40]);
        mould.within(placed(moved(19, -11, 5), sized(1.05)), () => {
            mould.lathe({ kind: "wood", colour: "#a8703f", along: 2 }, 0, 0, 0, eased([[0, 0], [7, 0], [8.8, 9], [7, 18], [0, 17]], [0, 0.8, 7, 0.8, 0], 4), 20);
            for (const up of [4, 14]) mould.lathe({ kind: "metal", colour: "#6a6058" }, 0, 0, up, eased([[8, -1.4], [9, 0], [8, 1.4]], 0.4), 20);
        });
        froth(mould, [[-44, -26], [-20, -31], [10, -31], [40, -27], [45, 0], [41, 27], [12, 32], [-18, 32], [-45, 27], [-48, 0]].flatMap(([x, y], place, all): Flat[] => { const [toX, toY] = all[(place + 1) % all.length]; return [0, 0.25, 0.5, 0.75].map((share): Flat => [mix(x, toX, share), mix(y, toY, share)]); }), -1, 1.4, (_share, x, y) => 1.2 + 4 * Math.max(0, lumps(x / 11, y / 10, 3) + 0.24), true);
    });

export const pelican = (variant: number): Mould =>
    model(`pelican${variant % 2}`, (mould) => {
        for (const [x, y, high, lean] of variant % 2 ? [[0, 0, 27, 0.05], [17, -5, 18, -0.08], [-15, 6, 13, 0.06]] : [[0, 0, 30, -0.05], [-16, 3, 20, 0.07]]) mould.within(placed(moved(x, y, -6), spun(lean, 1)), () => {
            mould.lathe({ kind: "wood", colour: "#8f6b4a", along: 2 }, 0, 0, 0, eased([[0, 0], [7, 0], [6.4, high + 6], [0, high + 7]], [0, 0, 2, 0]), 14);
            mould.lathe({ kind: "cloth", colour: "#e6cf9c" }, 0, 0, high - 3, eased([[6, 0], [7.8, 0.6], [7.8, 5], [6, 5.6]], 0.8), 16);
            mould.blob({ kind: "foliage", colour: "#5d8a5a" }, 0, 0, 6, 8, 8, 5, 0.3, x, 2.4, 14);
        });
        const top = variant % 2 ? 28 : 31;
        const white: Skin = { kind: "clay", colour: "#f1ece2" };
        mould.within(moved(-1, 0, top), () => {
            for (const side of [-3, 3]) mould.tube({ kind: "enamel", colour: "#e8993a" }, [[0, side, -1], [0, side, 7]], 1.1, 6);
            mould.blob(white, 0, 0, 14, 15, 9, 9.4, 0.05, 2, 1.2, 26);
            for (const side of [-1, 1]) mould.within(placed(moved(-3, side * 7.6, 15), spun(0.24, 1)), () => mould.ball({ kind: "clay", colour: "#d3d3ce" }, 0, 0, 0, 13, 2.6, 6.4));
            mould.tube(white, curve([10, 0, 17], [19, 0, 24], [13, 0, 33], 9), (share) => 4.6 - share * 1.2, 11);
            mould.ball(white, 13, 0, 35, 5.6, 5, 5);
            mould.within(placed(moved(17, 0, 34), spun(0.5, 1)), () => {
                mould.ball({ kind: "enamel", colour: "#f0a63c" }, 11, 0, 1.4, 13, 3, 1.8);
                mould.ball({ kind: "enamel", colour: "#e57f3b" }, 9, 0, -2.6, 11, 3.4, 4.4);
            });
            for (const side of [-1, 1]) mould.ball(ink, 15.6, side * 4.2, 36.6, 1.2);
        });
        froth(mould, Array.from({ length: 24 }, (_, step): Flat => [Math.cos((step / 24) * whole) * 11, Math.sin((step / 24) * whole) * 10]), 0, 1, (_share, x, y) => 1 + 2.4 * Math.max(0, lumps(x / 6, y / 6, 1) + 0.3), true);
    });

const fin = (): Mould =>
    model("lagoonFin", (mould) => {
        mould.within(spun(Math.PI / 2, 0), () => mould.slab({ kind: "enamel", colour: "#66788a" }, [[[-17, -3], [15, -3], [13, 6], [17, 25], [4, 17], [-9, 6]]], -2.6, 5.2, 2.4));
        for (const side of [-1, 1]) froth(mould, Array.from({ length: 16 }, (_, step): Flat => [-22 + step * 5.4, side * (3 + step * 1.5)]), 0, 1.6, (share) => 0.4 + 4 * Math.sin(share * Math.PI) ** 0.8);
    });

export const ringToy = (variant: number): Mould =>
    model(`lagoonRing${variant % 2}`, (mould) => {
        for (let part = 0; part < 8; part++) mould.tube({ kind: "enamel", colour: part % 2 ? "#ffffff" : "#ffffff", tint: part % 2 ? 1 : 2 }, Array.from({ length: 6 }, (_, step): Vec => [Math.cos(((part + step / 5) / 8) * whole) * 20, Math.sin(((part + step / 5) / 8) * whole) * 20, 5]), 7.6, 14);
        if (variant % 2) mould.within(placed(moved(-2, 0, 11), spun(0.2)), () => {
            mould.ball({ kind: "clay", colour: "#c98f56" }, 0, 0, 0, 8, 7, 6);
            mould.ball({ kind: "clay", colour: "#c98f56" }, 7, 3, 8, 6, 5.6, 5.4);
            mould.ball({ kind: "clay", colour: "#ecd8bb" }, 11, 5, 6.6, 3.4, 3, 2.6);
            mould.ball(ink, 13.4, 6, 7.4, 1.2);
            for (const side of [-1, 1]) mould.ball({ kind: "clay", colour: "#96602f" }, 5 + side, 3 + side * 5, 9, 3, 2, 4);
        });
    });

const things: readonly Thing[] = [
    ["palms", (toys, x, y, _z, random, place) => {
        const high = islet(toys, x, y, between(random, 46, 60), between(random, 27, 36), 10);
        const trees = [[[-8, -2, 1.9], [17, 5, 1.35]], [[2, 0, 2.1]], [[-15, -4, 1.7], [12, -7, 2.05], [22, 8, 1.2]], [[8, -2, 1.95]]][place % 4];
        for (const [tree, [across, down, size]] of trees.entries()) toys.put(palm(place + tree), x + across, y + down, { z: high - 1, size: size * between(random, 0.94, 1.08), turn: random() * 6, tint: of(palmTones, place + tree), leaning: between(random, -0.14, 0.14) });
        for (let clump = 0; clump < 3; clump++) toys.put(tuft(), x - 22 + clump * 19, y + 10 - (clump % 2) * 5, { z: high - 3, size: between(random, 0.9, 1.5), tint: of(["#8fb458", "#a6bb62"], clump) });
        if (place % 4 === 1) toys.put(model("lagoonChestShut", (mould) => chestToy(mould, 0)), x + 25, y + 9, { z: high - 4, size: 0.9, turn: -0.35 });
        else if (place % 4 === 3) for (const side of [-24, -13]) toys.loose.ball({ kind: "clay", colour: "#6f4a30" }, x + side, y + 9 + side * 0.1, high + 1, 4.6);
        else toys.put(rock(place), x - 27, y + 7, { z: high - 6, size: 0.7, turn: place, tint: of(stones, place) });
    }],
    ["rocks", (toys, x, y, _z, random, place) => {
        for (const [part, [across, down, size]] of [[0, 0, 1.9], [27, 7, 1.15], [-23, 9, 0.95]].slice(0, 2 + (place % 2)).entries()) toys.put(rock(place + part), x + across, y + down, { z: sea - 3, size: size * between(random, 0.9, 1.1), turn: random() * 6, tint: of(stones, place + part) });
        foamed(toys, shoreOf(x + 2, y + 5, 38 + (place % 2) * 5, 21, 0), place);
        for (let clump = 0; clump < 3; clump++) toys.loose.blob({ kind: "foliage", colour: "#5f8f62" }, x - 14 + clump * 15, y + 12, sea + 3, 8, 5, 4, 0.4, clump + place, 2, 12);
        if (place % 3 === 1) toys.put(crab(), x - 1, y - 2, { z: sea + 24, size: 0.62 });
    }],
    ["lounge", (toys, x, y, _z, random, place) => {
        const high = islet(toys, x, y, 53, 32, 9);
        const tints = [["#e2584a", "#f4ecdd"], ["#3c86a8", "#f4ecdd"], ["#f2b53f", "#e2584a"]][place % 3];
        toys.put(parasol(place), x - 11, y - 1, { z: high - 1, size: between(random, 0.94, 1.06), turn: 0.3, tint: tints[0], leaning: place % 2 ? 0.2 : -0.18 });
        if (place % 2) toys.put(chair(), x + 21, y + 8, { z: high - 2, size: 0.86, turn: -0.5, tint: tints[0] });
        else toys.put(towel(place), x + 14, y + 11, { z: high - 1, size: 0.72, turn: 0.24, tint: tints[0], other: tints[1] });
        toys.put(beachBall(), x - 30, y + 9, { z: high - 4, size: 0.8, turn: place });
    }],
    ["coral", (toys, x, y, _z, random, place) => {
        const tones = ["#ea6f66", "#f0a24e", "#d977b4", "#8d7cd0", "#f2c860"];
        toys.put(reef(place), x, y, { z: sea - 1, size: between(random, 1.05, 1.35), turn: between(random, -0.3, 0.3), tint: of(tones, place * 2), other: of(tones, place * 2 + 3) });
        if (place % 2) toys.put(reef(place + 1), x + 36, y + 13, { z: sea - 1, size: 0.7, tint: of(tones, place + 1), other: of(tones, place + 3) });
        toys.put(starfish(place), x - 30, y + 14, { z: sea - 1, size: 0.75, turn: random() * 6, tint: of(["#e07b4a", "#d8597c"], place) });
    }],
    ["dolphin", (toys, x, y, _z, random, place) => {
        toys.put(dolphin(), x, y, { z: sea, size: between(random, 1.25, 1.4), turn: place % 2 ? 0.24 : Math.PI - 0.24 });
        if (place % 2 === 0) toys.put(dolphin(), x + 38, y + 23, { z: sea - 2, size: 0.94, turn: Math.PI - 0.3 });
    }],
    ["boat", (toys, x, y, _z, random, place) => {
        const tints = ["#d9523f", "#3f7fa6", "#4c9a68"];
        if (place % 2) toys.loose.within(placed(moved(x, y - 6, sea + 1), sized(1.08), spun(between(random, -0.24, 0.24))), () => cutter(toys));
        else toys.put(sailer(), x, y, { z: sea + 1, size: between(random, 1.2, 1.36), turn: between(random, -0.3, 0.3), tint: of(tints, place), other: of(["#f2c24e", "#e2584a", "#f4ecdd"], place) });
        froth(toys.loose, shoreOf(x, y + 3, 45, 14, 2), sea + 0.2, 1.4, (_share, spotX, spotY) => 1 + 4 * Math.max(0, lumps(spotX / 14, spotY / 12, place) + 0.2), true);
    }],
    ["raft", (toys, x, y, _z, random, place) => toys.put(raft(place), x, y, { z: sea + 1, size: between(random, 1.05, 1.2), turn: between(random, -0.4, 0.4) })],
    ["buoy", (toys, x, y, _z, random, place) => toys.put(buoy(place), x, y, { z: sea, size: between(random, 1.05, 1.3), turn: random() * 6 })],
    ["turtle", (toys, x, y, _z, random, place) => {
        const turn = between(random, -0.6, 0.6) + (place % 2 ? Math.PI : 0);
        toys.put(turtle(), x, y, { z: sea, size: between(random, 1.15, 1.35), turn });
        toys.put(turtle(), x - Math.cos(turn) * 46, y + 22, { z: sea - 1, size: 0.6, turn: turn + 0.3 });
    }],
    ["toy", (toys, x, y, _z, random, place) => {
        foamed(toys, shoreOf(x, y + 4, 27, 20, 2), place);
        if (place % 3 === 0) toys.put(flamingo(), x, y, { z: sea, size: 1.2, turn: between(random, -0.2, 0.5) });
        else if (place % 3 === 1) toys.put(ringToy(1), x, y, { z: sea, size: 1.25, turn: 0.2, tint: "#f4ecdd", other: "#e2584a" });
        else {
            toys.put(ringToy(0), x - 9, y, { z: sea, size: 1.05, turn: 0.2, tint: "#f2c24e", other: "#3c86a8" });
            toys.put(beachBall(), x + 27, y + 11, { z: sea - 2, size: 1.2, turn: 1 });
        }
    }],
    ["fin", (toys, x, y, _z, random, place) => toys.put(fin(), x, y, { z: sea, size: between(random, 1.2, 1.4), turn: place % 2 ? 0.2 : Math.PI + 0.24 })],
    ["pelican", (toys, x, y, _z, random, place) => toys.put(pelican(place), x, y, { z: sea, size: between(random, 1.15, 1.3), turn: place % 2 ? 0.4 : 2.7 })],
    ["cargo", (toys, x, y, _z, random, place) => {
        toys.put(crate(), x - 13, y, { z: sea - 9, size: 2.3, turn: 0.4, leaning: 0.2 });
        toys.copy(barrel(), placed(moved(x + 24, y + 7, sea + 3), sized(1.9, 1.9 * toys.squash, 1.9 * toys.squash), spun(between(random, -0.5, 0.5)), spun(Math.PI / 2, 1), moved(0, 0, -8)));
        foamed(toys, shoreOf(x + 4, y + 7, 40, 17, 2), place);
    }],
];

export const sailer = (): Mould =>
    model("lagoonSailer", (mould) => {
        const hull = (tone: string, grown: number, low: number, high: number, tint: 0 | 1) => {
            mould.wear({ kind: "painted", colour: tone, tint });
            mould.weave(34, 6, (side, ring) => {
                const [turn, share] = [(side / 34) * whole, ring / 5];
                const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
                const flare = grown * (0.68 + 0.32 * Math.sin(share * Math.PI * 0.5));
                mould.corner(cos * 36 * flare * (cos > 0 ? 1.2 : 0.94), sin * 14 * flare * (cos > 0 ? 1 - 0.6 * cos ** 2 : 1), mix(low, high, share) + 4 * Math.abs(cos) ** 3 * share, cos * 0.4, sin, 0.3);
            }, true);
        };
        hull("#ffffff", 1, -4, 11, 1);
        hull("#f4ecdd", 1.07, 9.6, 13, 0);
        mould.within(placed(moved(0, 0, 9.4), sized(1, 1, 0.08)), () => mould.ball(plank, 0, 0, 0, 35, 12, 10));
        mould.post(timber, 4, 0, 8, 1.8, 72, 0.8, 1.2);
        mould.tube(timber, [[4, 0, 19], [-32, 0, 17]], 1.4, 7);
        for (let strip = 0; strip < 4; strip++) mould.sheet({ kind: "cloth", colour: strip % 2 ? "#f4ecdd" : "#ffffff", tint: strip % 2 ? 0 : 2 }, 9, 4, (across, down) => {
            const up = (strip + down) / 4;
            return [3 - across * 35 * (1 - up ** 1.2), 5 * Math.sin(across * Math.PI * 0.8) * (1 - up * 0.6), 21 + up * 56];
        });
        mould.sheet({ kind: "cloth", colour: "#f4ecdd" }, 7, 8, (across, down) => [6 + across * 33 * down, 3.4 * Math.sin(across * Math.PI) * down, mix(72, 16 + across * 2, down)]);
        mould.sheet({ kind: "cloth", colour: "#e2584a" }, 7, 3, (across, down) => [5 + across * 13, Math.sin(across * 5) * 1.6, 80 - down * 7 * (1 - across * 0.7)]);
    });

const coat: Coat = {
    felt: ["#4fa56c", "#5bb279"],
    curb: { kind: "painted", colour: "#efe4cf" },
    deco: (toys, line, random) => {
        for (const [place, piece] of dashes(line, (at) => [between(random, 34, 52), [33, 24, 40, 28][at % 4]]).entries()) {
            toys.lane(coral, piece.map(([x, y]): Flat => [x, y + curbDown]), curbShape.map(([out, up]): Flat => [out * 1.05, up + (up > 0 ? 0.7 : 0)]));
            if (place % 3 !== 1) for (const [end, next] of [[piece[0], piece[1]], [piece.at(-1)!, piece.at(-2)!]]) hoop(toys, { kind: "cloth", colour: "#c9a869" }, ...end, Math.atan2(next[1] - end[1], next[0] - end[0]), 1.3, -0.6);
        }
    },
    pond: ["#a9ecdd", "#4fc3cd", "#2a90b3"],
    bank: { kind: "sand", colour: "#ead3a2" },
    pebbles: (toys, x, y, random, place) => {
        if (place % 5 === 2) toys.loose.within(placed(moved(x, y - 2, 0), sized(0.42)), () => seaShell(place % 10 === 2 ? 1 : 3)(toys));
        else toys.put(rock(place % 4), x, y, { z: -4, size: between(random, 0.42, 0.62), turn: random() * 6, tint: of(["#e9ddc6", "#d7c9b4", "#efe3d0", "#cbbca6"], place) });
    },
    floats: (toys, one, other, place) => {
        toys.put(place % 2 ? sailer() : flamingo(), other[0], other[1] + 5, { z: -8.6, size: place % 2 ? 0.5 : 0.58, turn: place % 2 ? 0.3 : 2.4, tint: "#d9523f", other: "#f2c24e" });
        toys.put(starfish(place), one[0], one[1], { z: -9, size: 0.66, turn: 0.4, tint: "#ea8a4a" });
        toys.put(weed(place), one[0] + 24, one[1] + 9, { z: -10, size: 0.42 });
    },
    sand: ["#ecd5a2", "#d6b67e"],
    ice: ["#8fcbd8", "#bfe6e8"],
    chevron: { kind: "felt", colour: "#d5efd6" },
    tee: ({ loose }, x, y) => {
        for (let stake = 0; stake < 8; stake++) loose.tube({ ...cane, colour: stake % 2 ? "#dcb46c" : "#cba057", along: 2 }, [[x + stake * 9.4 - 33, y - 36 + (stake % 3) * 1.6, 0.2], [x + stake * 9.4 - 33, y, 0.4], [x + stake * 9.4 - 33, y + 37 - (stake % 2) * 1.8, 0.2]], 4.4, 10);
        for (const down of [-24, 26]) for (const lash of [-1.7, 1.7]) loose.tube({ kind: "cloth", colour: "#f0e0b8" }, Array.from({ length: 17 }, (_, step): Vec => [x - 38 + step * 4.7, y + down + lash, 4.2 + 1.1 * Math.abs(Math.sin((step * Math.PI) / 2))]), 1.1, 6);
        for (let part = 0; part < 8; part++) loose.tube({ kind: "enamel", colour: part % 2 ? "#f4ecdd" : "#e2584a" }, Array.from({ length: 5 }, (_, step): Vec => [x + Math.cos(((part + step / 4) / 8) * whole) * 27, y + 1 + Math.sin(((part + step / 4) / 8) * whole) * 27, 5]), 3, 9);
    },
    bumper: (mould, radius) => {
        const [reach, thick] = [radius * 0.71, radius * 0.29];
        mould.lathe({ kind: "enamel", colour: "#2f93b4" }, 0, 0, -1, eased([[0, 0], [reach, 0], [reach, 4], [0, 9]], [0, 1, 6, 0], 5), 40);
        for (let part = 0; part < 8; part++) mould.tube(part % 2 ? coral : chalk, Array.from({ length: 7 }, (_, step): Vec => [Math.cos(((part + step / 6 + 0.5) / 8) * whole) * reach, Math.sin(((part + step / 6 + 0.5) / 8) * whole) * reach, thick * 0.8]), thick, 16);
        for (let part = 0; part < 4; part++) mould.tube({ kind: "cloth", colour: "#ecd9ab" }, Array.from({ length: 13 }, (_, step): Vec => {
            const turn = ((part + step / 12) / 4 + 0.125) * whole;
            return [Math.cos(turn) * (reach + thick * 0.94), Math.sin(turn) * (reach + thick * 0.94), thick * 1.05 - Math.sin((step / 12) * Math.PI) * thick * 0.5];
        }), 1.5, 6);
        for (let part = 0; part < 4; part++) mould.within(placed(spun((part / 4 + 0.125) * whole), moved(reach, 0, thick * 0.8), spun(Math.PI / 2, 0)), () => mould.lathe({ kind: "cloth", colour: "#ecd9ab" }, 0, 0, -3, eased([[thick - 1, 0], [thick + 1.2, 0], [thick + 1.2, 6], [thick - 1, 6]], 0.6), 20));
        for (let arm = 0; arm < 5; arm++) mould.tube({ kind: "clay", colour: "#f2b53f" }, [[0, 0, 9], [Math.cos(arm * 1.257 - 0.3) * reach * 0.36, Math.sin(arm * 1.257 - 0.3) * reach * 0.36, 8.4], [Math.cos(arm * 1.257 - 0.3) * reach * 0.62, Math.sin(arm * 1.257 - 0.3) * reach * 0.62, 6.4]], (share) => reach * (0.15 - 0.08 * share), 9);
    },
    band: { kind: "cloth", colour: "#e6cf9c" },
};

const tides = graded(["#a9e6d6", "#74d3cb", "#45bcc8", "#2c9fc0", "#2384b0"], 40).map((colour): Skin => ({ kind: "sea", colour }));
const sands = graded(["#b99f74", "#dcc18c", "#eed8a8", "#f3e2b8"], 12).map((colour): Skin => ({ kind: "sand", colour }));
export const lagoonLand: Land = {
    coat,
    sign: [{ kind: "wood", colour: "#c79a5c" }, "#1f3440"],
    basin: 0,
    relief: () => 0,
    lay: (toys, { course, random }, ground) => {
        const { farAt, lake, reachAt } = ground;
        const { loose } = toys;
        const ringAt = (x: number, y: number): number => {
            if (!lake) return 400;
            const turn = Math.atan2((y - lake.y) / lake.high, (x - lake.x) / lake.wide);
            return (Math.abs(Math.hypot((x - lake.x) / lake.wide, (y - lake.y) / lake.high) / reachAt(turn) - 0.82) - 0.2) * lake.wide;
        };
        const shoreAt = (x: number, y: number) => Math.min(farAt(x, y) - 74 - 38 * lumps(x / 104, y / 88, 7) - 14 * lumps(x / 37, y / 33, 3), ringAt(x, y));
        layGround(toys, (x, y) => sands[Math.round(clamp(0.62 - shoreAt(x, y) / 60 + lumps(x / 50, y / 40, 9) * 0.5, 0, 1) * 11)], (x, y) => {
            const shore = shoreAt(x, y);
            if (farAt(x, y) < 14) return sea - 6;
            return sea - clamp(shore, 0, 40) * 0.4 + (shore < 0 ? 12 * soft(-shore / 34) + 3 * lumps(x / 42, y / 30, 5) * soft(-shore / 20) : 0);
        }, 11);
        const shallow = course.spots.map(({ x, y }) => ({ x, y: y + 20 }));
        layGround(toys, (x, y) => {
            const near = shallow.reduce((least, spot) => Math.min(least, Math.hypot(spot.x - x, (spot.y - y) * 1.3)), 400);
            return tides[Math.round(clamp(Math.min((shoreAt(x, y) + 4) / 210, 0.1 + near / 260) + 0.42 * lumps(x / 190, y / 120, 3) + 0.2 * lumps(x / 66, y / 44, 6), 0, 1) * 39)];
        }, () => sea, 15);
        const field = new Field(-140, -140, 2200, 1360, 12);
        for (let at = 0; at < field.far.length; at++) field.far[at] = shoreAt((at % field.columns) * 12 - 140, Math.floor(at / field.columns) * 12 - 140);
        field.soften(1, 90);
        for (const loop of field.contours(1)) if (!lake || apart({ x: loop[0][0], y: loop[0][1] }, lake) > lake.wide * 1.4) froth(loose, loop, sea + 0.3, 2.2, (_share, x, y) => 3.4 + 8.6 * Math.max(0, lumps(x / 31, y / 27, 2) + 0.3), true);
        for (const [level, most, seed] of [[17, 3.4, 4], [35, 2.4, 9]]) for (const loop of field.contours(level)) {
            let run: Flat[] = [];
            for (const spot of [...loop, loop[0]]) {
                if (lumps(spot[0] / 90, spot[1] / 80, seed) > -0.06) run.push(spot);
                else {
                    if (run.length > 4) froth(loose, run, sea + 0.1, 0.9, (share) => 0.3 + most * Math.sin(share * Math.PI));
                    run = [];
                }
            }
            if (run.length > 4) froth(loose, run, sea + 0.1, 0.9, (share) => 0.3 + most * Math.sin(share * Math.PI));
        }
        layRing(toys, ground, course, [38, 0, 1], { kind: "sand", colour: "#ead3a2" }, -drop, drop - 3, 3);
        for (const loop of ground.outline(43, 0, 1).flat()) {
            along(closed(loop), (place) => [11.4, 10.6, 12, 10.9][place % 4], (x, y, _turn, place) => toys.copy(bamboo(place * 3), placed(moved(x, y + 2, -drop - 8), sized(1, 0.9, 1), spun(0.05 * Math.sin(place * 2.3), 1), spun(place)), of(["#dcb566", "#c9a457", "#e4c67d", "#b9a257", "#d2ad5e"], place * 7 + Math.floor(place / 5))));
            const rope = closed(loop).map(([x, y]): Vec => [x, y + 9, -14]);
            loose.tube({ kind: "cloth", colour: "#efdcae" }, rope, 2.6, 7);
            along(closed(loop), () => between(random, 110, 210), (x, y, turn) => {
                if (Math.cos(turn) > -0.94) return;
                for (const side of [-3.4, 3.4]) loose.tube({ kind: "cloth", colour: "#efdcae" }, curve([x + side * 0.4, y + 11, -14], [x + side, y + 13, -20], [x + side * 1.7, y + 12, -29 - side]), 1.9, 7);
                loose.ball({ kind: "cloth", colour: "#e4cc97" }, x, y + 11, -14, 4.2, 3.4, 4.2);
            });
        }
        layBorder(course, ground, random, [5, 15, 25, 60], (x, y, turn, place) => {
            const kind = (place * 5 + Math.floor(place / 6)) % 9;
            if (kind === 0) loose.within(placed(moved(x, y, -2), sized(0.5), spun(turn * 0.2)), () => seaShell(of([1, 3, 2, 3], place))(toys));
            else if (kind === 1) toys.put(starfish(place), x, y, { z: -3, size: between(random, 0.7, 0.86), turn: random() * 6, tint: of(["#e8713f", "#d8597c", "#f0b04a"], place) });
            else if (kind === 2 || kind === 5) for (let clump = 0; clump < 3; clump++) toys.put(tuft(), x + clump * 6 - 6, y + (clump % 2) * 4, { z: -3, size: between(random, 0.75, 1.05), tint: of(["#8fbb58", "#a5c266"], clump) });
            else if (kind === 3) toys.put(rock(place), x, y, { z: -4, size: 0.44, turn: place, tint: "#cfc3ae" });
            else toys.put(hibiscus(place), x, y, { z: -3, size: between(random, 0.85, 1.1), turn: random() * 6, tint: of(petals, Math.floor(place / 4)) });
        }, 27);
        layBorder(course, ground, random, [1, 60, 100, 170], (x, y, _turn, place) => {
            const z = sea + 7;
            const kind = (place * 3 + 1) % 7;
            if (kind === 0) toys.put(crab(), x, y, { z, size: 0.66, turn: between(random, -0.5, 0.5) });
            else if (kind === 1) toys.put(weed(place), x, y, { z: z - 1, size: 0.7, turn: random() * 6 });
            else if (kind === 2) for (let leaf = 0; leaf < 9; leaf++) blade(loose, { kind: "grass", colour: leaf % 2 ? "#9dbb62" : "#83aa50" }, x + (luck(place, leaf) - 0.5) * 14, y + (luck(place, leaf + 9) - 0.5) * 8, z - 2, leaf * 2.1, 9, 15 + 9 * luck(place, leaf + 20), 1.3);
            else if (kind === 3) loose.within(placed(moved(x, y, z), sized(0.6)), () => seaShell(of([3, 2, 1], place))(toys));
            else if (kind === 4) loose.tube({ kind: "wood", colour: "#b9a68c", along: 1 }, [[x - 19, y + 3, z], [x - 2, y - 2, z + 3], [x + 17, y + 2, z + 1]], (share) => 4 - share * 2, 9);
            else if (kind === 5) toys.put(starfish(place), x, y, { z: z - 1, size: 0.8, turn: random() * 6, tint: "#e8713f" });
            else toys.put(rock(place), x, y, { z: z - 4, size: 0.66, turn: random() * 6, tint: of(stones, place) });
        }, 62);
        for (let wave = 0; wave < 46; wave++) {
            const [x, y] = [between(random, 0, 1920), between(random, 70, 1070)];
            if (shoreAt(x, y) > 46 && shallow.every((spot) => apart(spot, { x, y }) > 62)) toys.put(crest(wave), x, y, { z: sea, size: between(random, 0.42, 0.78), turn: between(random, -0.16, 0.16) });
        }
        if (lake) atoll(toys, ground, lake, random);
        return (x, y) => !!lake && Math.abs(x - lake.x) < lake.wide + 70 && y < lake.y && y > lake.y - lake.high * 0.8 - 140;
    },
    landmark: (toys, { x, y, size }) => {
        toys.put(whale(), x, y + whaleFoot * size, { z: sea, size: whaleScale * size, turn: whaleTurn });
        toys.top = Math.max(toys.top, 150 * size);
    },
    corner: flops,
    singles: [
        (toys, x, y) => toys.put(octopus(), x, y, { z: sea, size: 1.12, turn: 0.05 }),
        (toys, x, y) => toys.put(wreck(), x, y, { z: sea, size: 1.12, turn: x > 960 ? Math.PI - 0.5 : 0.4 }),
        (toys, x, y) => {
            const high = islet(toys, x, y, 42, 27, 7);
            toys.loose.within(placed(moved(x, y - 6, high), sized(1.7)), () => seaShell(5)(toys));
        },
    ],
    things,
};

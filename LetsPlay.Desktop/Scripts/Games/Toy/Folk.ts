import type { Coat, Lump } from "./Clay.ts";
import { above, below, block, bone, both, clay, cut, egg, eyes, limb, mixed, pupil, sculpt, sides, where } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { colourOf } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun, still } from "./Mould.ts";
import { ringOf } from "./Outdoors.ts";
import { brass, whole } from "./Props.ts";

export type Legs = "stand" | "walk" | "step" | "sit" | "floor" | "ride";
export type Arms = "rest" | "lap" | "hips" | "wave" | "cheer" | "clap" | "carry" | "reach" | "steer";
type Wear = "trousers" | "shorts" | "dress" | "robe";
type Hair = "short" | "bob" | "long" | "ponytail" | "bun" | "pigtails" | "curls" | "spiky" | "bald";
type Hat = "cap" | "straw" | "beanie" | "cowboy" | "bowler" | "top" | "chef" | "hard" | "crown" | "flat" | "scarf" | "turban" | "cone" | "wreath" | "peaked";
export interface Look {
    build?: 0 | 1 | 2;
    legs?: Legs;
    arms?: Arms;
    to?: readonly [arms: Arms, share: number];
    wears?: Wear;
    shirt?: string;
    trousers?: string;
    shoes?: string;
    short?: boolean;
    apron?: string;
    skin?: string;
    head?: Hair | Hat;
    hair?: string;
    hat?: string;
    beard?: "full" | "moustache";
    glasses?: boolean;
    asleep?: boolean;
    up?: number;
    hands?: readonly [right: readonly [elbow: Vec, hand: Vec], left: readonly [elbow: Vec, hand: Vec]];
}

export const skins = ["#f7d0ae", "#ecb98f", "#cf9364", "#a0673f", "#734a33"] as const;
export const hairs = ["#4a3229", "#77492d", "#d3ad6a", "#a55f3d", "#c5beb4", "#33292b", "#e3d2ab"] as const;
export const shirts = ["#bd7e6d", "#7a95ab", "#cfb284", "#8a9e80", "#a68aa0", "#e2d6c0", "#7f7f98", "#c4977c"] as const;

const builds = [
    { hip: 8.4, chest: 14.4, head: 24.4, reach: 6.6, wide: 4.6, deep: 4, leg: 2.4, arm: 2 },
    { hip: 12, chest: 20.4, head: 31.8, reach: 7, wide: 5.3, deep: 4.5, leg: 2.6, arm: 2.1 },
    { hip: 11, chest: 19.4, head: 31.4, reach: 7.2, wide: 7.2, deep: 6.8, leg: 3, arm: 2.4 },
] as const;
const strideOf = (legs?: Legs): number => (legs === "walk" ? 1 : legs === "step" ? -1 : 0);
const frameOf = ({ build = 1, legs = "stand" }: Look) => {
    const { hip, chest, head, ...rest } = builds[build];
    const drop = legs === "stand" || strideOf(legs) ? 0 : hip - rest.leg - 0.6;
    return { hip: hip - drop, chest: chest - drop, head: head - drop, ...rest };
};
const armOf = (look: Look, side: 1 | -1): readonly [shoulder: Vec, elbow: Vec, hand: Vec] => {
    const { hip, chest, wide, deep } = frameOf(look);
    const { arms = look.legs === "sit" || look.legs === "floor" || look.legs === "ride" ? "lap" : "rest", legs } = look;
    const [from, to] = [arms, look.to?.[0] ?? arms].map((pose) => ((pose === "wave" || pose === "reach") && side < 0 ? (legs === "sit" || legs === "floor" ? "lap" : "rest") : pose));
    const share = look.to?.[1] ?? 0;
    const swing = strideOf(legs) * side * 3.4;
    const spots: Record<Arms, readonly [Vec, Vec]> = {
        rest: [[wide + 2.9, 0.3 + swing * 0.4, chest - 2], [wide + 3.1, 1.8 + swing, chest - 6.6]],
        lap: [[wide + 2.4, 2.6, chest - 3.2], [3.6, deep + 3.4, hip + 3.4]],
        hips: [[wide + 6, -0.8, chest - 1.8], [wide + 1.4, 2, chest - 6.4]],
        wave: [[wide + 4.4, 0.6, chest + 4.4], [wide + 6.4, 1.6, chest + 11]],
        cheer: [[wide + 3.6, 0.6, chest + 5.2], [wide + 4.4, 1.4, chest + 12]],
        clap: [[wide + 2.4, 4, chest - 0.6], [1.6, deep + 4.4, chest + 2.4]],
        carry: [[wide + 2.2, 3, chest - 2.6], [4.2, deep + 4.4, chest - 1.6]],
        reach: [[wide + 1.6, 5, chest + 1.6], [wide + 0.8, 11.6, chest + 3]],
        steer: [[wide + 2.2, 5, chest - 2.4], [wide + 1.4, 12.6, chest - 4.6]],
    };
    const [elbow, hand] = look.hands?.[side > 0 ? 1 : 0] ?? spots[from].map(([x, y, z], joint): Vec => {
        const [toX, toY, toZ] = spots[to][joint];
        return [x + (toX - x) * share + 0.32 * Math.abs(toZ - z) * Math.sin(share * Math.PI), y + (toY - y) * share, z + (toZ - z) * share];
    });
    return [[side * wide * 0.76, 0, chest + 2.4], [side * elbow[0], elbow[1], elbow[2]], [side * hand[0], hand[1], hand[2]]];
};
export const handOf = (look: Look, side: 1 | -1): Vec => armOf(look, side)[2];
export const headOf = (look: Look): Vec => [0, 0.4, frameOf(look).head];

interface Cloth {
    shirt: Skin;
    flesh: Skin;
    trousers: Skin;
    shoes: Skin;
}
const bodied = (mould: Mould, look: Look, { shirt, flesh, trousers, shoes }: Cloth, cell: number): void => {
    const { build = 1, legs = "stand", wears = "trousers", short = false, apron } = look;
    const { hip, chest, wide, deep, ...own } = frameOf(look);
    const [leg, arm] = [Math.max(own.leg, cell * 1.1), Math.max(own.arm, cell * 1.02)];
    const gap = wide * 0.52;
    const stride = strideOf(legs);
    const legSpots = (side: 1 | -1): readonly Vec[] =>
        legs === "stand"
            ? [[side * gap, 0, hip], [side * (gap + 0.3), 0, 2.8]]
            : stride
              ? [[side * gap, 0, hip], [side * gap, side * stride * -3, hip * 0.5], [side * gap, side * stride * -4.6, side * stride > 0 ? 4 : 2.8]]
              : legs === "sit"
                ? [[side * gap, 0.4, hip], [side * (gap + 0.5), deep + 4.6, hip + 0.2], [side * (gap + 0.6), deep + 5, hip - builds[build].hip + 1]]
                : legs === "ride"
                  ? [[side * gap, 0, hip], [side * (gap + 5), deep + 1.6, hip - 1], [side * (gap + 5), deep + 1.4, hip - builds[build].hip + 1.4]]
                  : [[side * gap, 0, hip], [side * (wide + 4), deep + 1.4, leg + 0.2], [side * 2, deep + 4.6, leg]];
    const feet = both((side) => {
        const spots = legSpots(side);
        const [x, y, z] = spots[spots.length - 1];
        return [legs === "floor" ? egg(-x * 0.6, y + 0.6, 2, 3.4, 2.4, 1.9, 1) : egg(x, y + 1.2, z - 1.1, leg * 1.04, leg * 1.5, 1.9, 1, spun(side * stride > 0 ? -0.5 : 0, 0))];
    });
    const hem = wears === "robe" ? 0.6 : hip * 0.5;
    const isSkirted = wears === "dress" || wears === "robe";
    const isUp = legs === "stand" || stride !== 0;
    const flare = wears === "robe" ? 1.4 : 2.7;
    const skirt = isSkirted && isUp ? [bone([0, 0, hip + 3], [0, 0, hem + wide], wide * 0.8, wide * 0.9), egg(0, 0, hem + 2.8, wide + flare, deep + flare, 2.8, 4)] : [];
    const thighs = isSkirted && !isUp ? both((side) => legSpots(side).slice(0, 2).map((spot) => egg(...spot, leg + 1.2))) : [];
    const middle = (hip + chest) / 2;
    const hands = sides.map((side) => handOf(look, side));
    const lap = isSkirted ? [] : both((side) => limb(legSpots(side), leg + 1.4, leg + 1.4, 0));
    const waist: Lump = isUp ? below(hip + 1.6) : where((x, y, z) => Math.min(z - hip - 1.2, ...lap.map(({ far }) => Math.max(far(x, y, z), 1.6 - y))));
    const shins = both((side) => limb(legSpots(side), leg + 1.6, leg + 1.6, 0));
    const coats: Coat[] = [
        ...(isSkirted ? [{ skin: wears === "robe" ? shoes : flesh, lumps: isUp ? [below(hem + 0.7)] : [where((x, y, z) => Math.max(z - hip + 2.4, Math.min(...shins.map(({ far }) => far(x, y, z)))))] }] : [{ skin: trousers, lumps: [waist] }]),
        ...(wears === "shorts" ? [{ skin: flesh, lumps: isUp ? [below(hip * 0.68)] : [below(hip - leg - 0.8)] }] : []),
        ...(apron ? [{ skin: clay(apron), grown: 0.35, lumps: [where((x, y, z) => Math.max(Math.abs(x) - wide * 0.86, 1.4 - y, z - chest - 0.6, hem - z))] }] : []),
        ...(short ? [{ skin: flesh, lumps: both((side) => {
            const [, elbow, hand] = armOf(look, side);
            const at = (axis: 0 | 1 | 2) => elbow[axis] + (hand[axis] - elbow[axis]) * 0.4;
            return [bone([at(0), at(1), at(2)], hand, arm + 1, arm + 1, 0)];
        }) }] : []),
        { skin: flesh, lumps: hands.map(([x, y, z]) => egg(x, y, z, arm + 0.9, arm + 0.9, arm + 0.9, 0)) },
        { skin: flesh, lumps: [above(chest + 4.2)] },
        { skin: shoes, lumps: feet.map((foot) => ({ ...foot, far: (x, y, z) => foot.far(x, y, z) - 0.7 })) },
    ];
    sculpt(
        mould,
        shirt,
        cell,
        [
            egg(0, build === 2 ? 0.8 : 0, middle, wide * 1.04, deep * 1.04, chest - middle + 4.6),
            egg(0, 0, chest, wide * 0.92, deep * 0.94, 4.5),
            ...skirt,
            ...thighs,
            bone([0, 0, chest + 3], [0, 0, chest + 6], 2.6),
            ...both((side) => limb(legSpots(side), leg, leg * 0.9, 1)),
            ...feet,
            ...both((side) => limb(armOf(look, side), arm, arm * 0.92, 0.7)),
            ...hands.map(([x, y, z]) => egg(x, y, z, arm * 1.12, arm * 1.12, arm * 1.12, 0.6)),
        ],
        coats,
    );
};

const bare: readonly (Hair | Hat)[] = ["short", "bob", "long", "ponytail", "bun", "pigtails", "curls", "spiky", "bald", "wreath"];
const isHat = (head: Hair | Hat): boolean => !bare.includes(head);
interface Crest {
    flesh: Skin;
    hair: Skin;
    hat: Skin;
    cheek: string;
}
const trim = clay("#fbf0dc");
const dome = (mould: Mould, skin: Skin, z: number, wide: number, high: number, brim = 0): void => mould.lathe(skin, 0, 0, z, eased(brim ? [[0, 0], [wide + brim, 0], [wide + brim, 0.9], [wide, 1.2], [wide * 0.92, high * 0.72], [0, high]] : [[0, 0], [wide, 0], [wide * 0.94, high * 0.68], [0, high]], brim ? [0, 0.4, 0.4, 0.8, high * 0.5, 0] : [0, 0.6, high * 0.55, 0], 4), mould.sidesFor(wide + brim, 14));
const ringed = (mould: Mould, skin: Skin, reach: number, z: number, thick: number): void => mould.tube(skin, ringOf(reach, z, 18), thick, 6);
const crested = (mould: Mould, look: Look, { flesh, hair, hat, cheek }: Crest, cell: number, isPlain: boolean): void => {
    const { head = "short", beard, glasses, asleep, arms } = look;
    const parted = [egg(0, -3.4, 3, 8.6, 7.4, 7.4, 1), egg(-3, 3, 6.6, 6, 6, 4, 1)];
    const swept = [egg(0, -2.8, 3.8, 8.8, 8.4, 7.2, 0)];
    const nape = [egg(0, -5.6, -0.4, 8.6, 5.6, 5.6, 0)];
    const isHatted = isHat(head) || head === "wreath";
    const scalps: Partial<Record<Hair | Hat, readonly Lump[]>> = { short: parted, spiky: parted, ponytail: swept, bun: swept, pigtails: swept, curls: swept, wreath: swept, crown: swept, bald: [egg(0, -5.4, -1.4, 8.6, 6.2, 3.6, 0)], bob: [], long: [], scarf: [], turban: [] };
    sculpt(mould, flesh, cell, [egg(0, 0, 0, 7, 6.7, 7), egg(0, 6.6, -1, 1.25, 1.2, 1.1, 1), ...both((side) => [egg(side * 6.9, -0.2, -0.8, 1.3, 1.6, 1.9, 0.8)])], [{ skin: hair, grown: isHat(head) && head !== "crown" ? 0.4 : 0.8, lumps: scalps[head] ?? nape }].filter(({ lumps }) => lumps.length));
    if (asleep) for (const side of sides) mould.tube(pupil, [-1, -0.5, 0, 0.5, 1].map((share): Vec => [side * 2.7 + share * 1.1, 6.35 - Math.abs(share) * 0.3, 0.2 + Math.abs(share) * 0.5]), 0.32, 5);
    else if (isPlain) for (const side of sides) mould.blob(pupil, side * 2.7, 6.1, 0.4, 0.95, 0.6, 1.2, 0, 0, 1, 7);
    else eyes(mould, [0, 0, 0], [7.1, 6.8, 7], 0.4, 0.06, 1.05, Math.PI / 2);
    if (!isPlain) for (const side of sides) mould.within(placed(moved(side * 4.6, 4.8, -1.9), spun(side * -0.75)), () => mould.blob(clay(cheek), 0, 0, 0, 1.4, 0.55, 1.05, 0, 0, 1, 9));
    if (beard === "full") sculpt(mould, hair, 1.1, [egg(0, 2.6, -4.6, 6.5, 5, 4.6, 1), ...both((side) => [bone([side * 6.6, 0.4, -1], [side * 5.6, 2.6, -4.6], 1.4, 1.8, 1.5)]), cut(egg(0, 7.6, 0.8, 5, 4.4, 2.8, 0.8))]);
    if (beard === "moustache") sculpt(mould, hair, 0.8, both((side) => [egg(side * 1.7, 6.6, -2.4, 2, 1.1, 0.95, 0.6, spun(side * 0.3, 1))]));
    else if (beard !== "full" && !isPlain) {
        if (arms === "cheer") mould.blob(clay("#8f3a36"), 0, 5.95, -3.2, 1.7, 0.7, 1.4, 0, 0, 1, 10);
        else mould.tube(clay("#a4553f"), [-1, -0.5, 0, 0.5, 1].map((share): Vec => [share * 1.9, 6.2 - share * share * 0.5, -3.3 + share * share * 0.8]), 0.32, 5);
    }
    if (glasses) for (const side of sides) mould.tube(brass, Array.from({ length: 13 }, (_, step): Vec => [side * 2.8 + Math.cos((step / 12) * whole) * 2.1, 7.1 - Math.abs(Math.cos((step / 12) * whole) * side + 1) * 0.35, 0.4 + Math.sin((step / 12) * whole) * 2.1]), 0.34, 5);
    const shell = (low: number, opening: Lump) => [egg(0, -0.6, 0.8, 8.5, 8.2, 8.3), opening, cut(block(0, 0, low - 20, 60, 60, 40, 0, 1))];
    const face = cut(egg(0, 8.4, -3.4, 6.1, 7.2, 5.8, 1));
    if (head === "bob") sculpt(mould, hair, cell, shell(-5.8, face));
    else if (head === "long") sculpt(mould, hair, cell, [...shell(-5, face), egg(0, -4.2, -5.4, 7.6, 4, 7.6)]);
    else if (head === "ponytail") {
        sculpt(mould, hair, cell * 0.9, limb([[0, -6.4, 3], [0, -10.4, 3], [0, -12.4, -2], [0, -11.6, -7.4]], 3, 1.5, 1.5));
        mould.ball(trim, 0, -8.4, 3, 3, 1.3, 3);
    } else if (head === "bun") mould.blob(hair, 0, -3.4, 9.2, 4, 4, 3.6, 0, 0, 1, 12);
    else if (head === "pigtails")
        for (const side of sides) {
            sculpt(mould, hair, cell * 0.9, limb([[side * 7, -1.4, 2], [side * 10.4, -1.4, 1.4], [side * 11, -1, -4.4]], 2.8, 1.4, 1.5));
            mould.ball(trim, side * 8, -1.4, 2, 1.2, 2.3, 2.3);
        }
    else if (head === "curls")
        sculpt(mould, hair, cell, Array.from({ length: 24 }, (_, place): Lump => {
            const [turn, up] = [place * 2.4 + 0.6, 1 - (place / 23) * 1.3];
            const out = Math.sqrt(Math.max(0, 1 - up * up));
            return egg(Math.cos(turn) * out * 6.9, Math.sin(turn) * out * 6.7 - 1.2, up * 7 + 1, 3.3, 3.3, 3.3, 0.9);
        }).filter(({ low, high }) => low[1] + high[1] < 8 || low[2] + high[2] > 9.6));
    else if (head === "spiky") sculpt(mould, hair, cell * 0.9, [[-4, 3.4, 5.4], [0.6, 4.6, 6], [4.4, 2.4, 5.4], [-5, -1.6, 5.6], [0, 0, 7.4], [5, -2.4, 5.4], [-2.4, -5, 5.4], [2.6, -5.4, 5]].map(([x, y, z]) => bone([x * 0.8, y * 0.8, z * 0.8], [x * 1.45, y * 1.3 + 1, z * 1.5], 2.7, 0.8, 1)));
    if (isHatted) mould.within(head === "scarf" ? still : placed(moved(0, -0.5, 0.5), spun(0.15, 0)), () => hatted(mould, head, hat, cell));
};

export const hatted = (mould: Mould, head: Hair | Hat, hat: Skin, cell: number): void => {
    if (head === "cap") {
        dome(mould, hat, 1.4, 7.9, 7.4);
        sculpt(mould, hat, 1, [egg(0, 7, 2.2, 5.4, 6.4, 1.1), cut(block(0, -4, 2, 30, 20, 20, 0, 0))]);
        mould.ball(hat, 0, 0, 8.7, 1.1, 1.1, 0.8);
    } else if (head === "straw") {
        mould.lathe({ ...hat, kind: "felt" }, 0, 0, 2.2, eased([[0, 0], [13.6, -1], [14, -0.4], [7.9, 0.9], [7.3, 5.6], [0, 6.6]], [0, 0.4, 0.4, 0.8, 2.4, 0], 4), 20);
        ringed(mould, clay("#c4604c"), 7.75, 3.7, 0.8);
    } else if (head === "beanie") {
        dome(mould, { ...hat, kind: "cloth" }, 1.8, 7.8, 7.6);
        ringed(mould, { ...hat, kind: "cloth" }, 7.6, 2.6, 1.5);
        mould.blob({ kind: "cotton", colour: "#fbf0dc" }, 0, 0, 10.4, 2.7, 2.7, 2.6, 0.12, 2, 2.4, 12);
    } else if (head === "cowboy") {
        const brim = { ...hat, kind: "felt" } as const;
        mould.sheet(brim, 25, 9, (across, down): Vec => {
            const [turn, out] = [across * whole, 1 - Math.abs(down * 2 - 1)];
            const reach = 0.5 + 0.5 * Math.sin((out * Math.PI) / 2);
            const [x, y] = [Math.cos(turn) * 13.4 * reach, Math.sin(turn) * 11 * reach];
            return [x * (1 - 0.12 * reach ** 4 * Math.abs(Math.cos(turn))), y, 2.6 + (down < 0.5 ? 0.45 : -0.45) * Math.min(1, (1 - out) * 6) + 4.4 * reach ** 3 * Math.cos(turn) ** 4];
        });
        sculpt(mould, brim, 1.2, [egg(0, 0, 5.4, 7.5, 7.2, 5.8), cut(egg(0, 0.6, 12.6, 1.8, 6.6, 3.2, 1.6))]);
        ringed(mould, clay("#5d3f2f"), 7.4, 4.8, 0.7);
    } else if (head === "bowler") dome(mould, { ...hat, kind: "felt" }, 2.4, 7.5, 7.2, 2.8);
    else if (head === "top") {
        mould.lathe({ ...hat, kind: "felt" }, 0, 0, 2.6, eased([[0, 0], [10.4, 0], [10.4, 1], [6.8, 1.4], [7.3, 12], [0, 12]], [0, 0.4, 0.4, 0.6, 0.8, 0], 3), 16);
        ringed(mould, clay("#c4604c"), 7, 5, 0.8);
    } else if (head === "chef") {
        mould.post({ ...hat, along: 0 }, 0, 0, 2.6, 7, 5.6, 0.8);
        sculpt(mould, hat, 1.6, [egg(0, 0, 10, 8.2, 8.2, 3.8), ...Array.from({ length: 6 }, (_, place) => egg(Math.cos(place * 1.05) * 5.4, Math.sin(place * 1.05) * 5.4, 10.8, 4, 4, 3.4, 1))]);
    } else if (head === "hard") {
        dome(mould, { ...hat, kind: "enamel" }, 2, 7.9, 7.4, 1.6);
        sculpt(mould, { ...hat, kind: "enamel" }, 1, [egg(0, 8, 2.6, 5, 3.6, 0.9), bone([0, -6, 7], [0, 6, 7], 1.7, 1.7, 0), egg(0, 0, 8, 1.6, 5, 1.8)]);
    } else if (head === "crown") {
        const gold: Skin = { kind: "metal", colour: "#f0bf4a" };
        mould.lathe(gold, 0, 0, 3.4, eased([[6.2, 0], [7.2, 0], [7.8, 3.4], [6.8, 3.4]], [0.3, 0.4, 0.4, 0.3], 2), 18);
        for (let place = 0; place < 7; place++) {
            const turn = (place / 7) * whole + 0.2;
            mould.post(gold, Math.cos(turn) * 7.2, Math.sin(turn) * 7.2, 6, 1.7, 4.2, 0.3, 0.4);
            mould.ball(clay(place % 2 ? "#c5503f" : "#4f86ab"), Math.cos(turn) * 7.4, Math.sin(turn) * 7.4, 10.6, 0.95);
        }
    } else if (head === "flat") sculpt(mould, { ...hat, kind: "felt" }, 1.2, [egg(0, -0.4, 4.6, 7.9, 7.6, 3.4), egg(0, 7, 3.4, 5.4, 3.6, 1.1, 1.2)]);
    else if (head === "scarf") sculpt(mould, hat, cell, [egg(0, -0.5, 0.7, 8.5, 8.2, 8.5), cut(egg(0, 9, -0.8, 5.3, 6.6, 6.2, 1)), egg(0, -0.6, -8, 5.6, 5.2, 3.4, 2)]);
    else if (head === "turban") {
        sculpt(mould, { ...hat, kind: "cloth" }, 1.3, [egg(0, -0.6, 6.4, 7.6, 7.4, 4.6), ...limb(Array.from({ length: 13 }, (_, step): Vec => [Math.cos((step / 12) * whole) * 6.6, Math.sin((step / 12) * whole) * 6.4, 4.4 + Math.sin((step / 12) * whole) * 0.8]), 2.7, 2.7, 0.6)]);
        mould.ball(clay("#e9b94a"), 0, 9, 6.4, 1.4, 0.9, 1.6);
    } else if (head === "cone") mould.lathe({ ...hat, kind: "felt" }, 0, 0, 1.6, eased([[0, 1.6], [13.4, -0.8], [13.8, 0], [0, 9.6]], [0, 0.3, 0.6, 0], 3), 20);
    else if (head === "wreath") {
        ringed(mould, clay("#5f8f4d"), 7.4, 4.6, 1);
        for (let place = 0; place < 11; place++) mould.blob(clay(["#f3c94f", "#fbf0dc", "#e58a94", "#8fb0dc"][place % 4]), Math.cos((place / 11) * whole) * 7.8, Math.sin((place / 11) * whole) * 7.8, 5.2, 1.6, 1.6, 1.3, 0.16, place, 3, 8);
    } else if (head === "peaked") {
        mould.lathe(hat, 0, 0, 2.2, eased([[0, 0], [7.5, 0], [7.5, 2.6], [9.4, 5], [0, 6.4]], [0, 0.4, 0.4, 1.2, 0], 3), 18);
        sculpt(mould, clay("#37323a"), 1, [egg(0, 7.2, 2.6, 5, 5, 0.9), cut(block(0, -4, 2, 30, 19, 20, 0, 0))]);
        mould.ball({ kind: "metal", colour: "#f0bf4a" }, 0, 8.4, 5.4, 1.3, 0.7, 1.4);
    }
};

export const hat = (what: Hat): Mould => model(`folk hat ${what}`, (mould) => mould.within(moved(0, 0, -1.8), () => hatted(mould, what, { kind: "clay", colour: "#ffffff", tint: 1 }, 1)));

export const person = (look: Look = {}): Mould =>
    model(`folk ${JSON.stringify(look)}`, (mould) => {
        const { shirt = shirts[1], trousers = "#55698c", shoes = "#5c4236", skin = skins[0], hair = hairs[0], hat = shirts[0], build = 1, up = 0 } = look;
        const cell = 1.5;
        bodied(mould, look, { shirt: { kind: "cloth", colour: shirt }, flesh: clay(skin), trousers: { kind: "cloth", colour: trousers }, shoes: clay(shoes) }, cell);
        mould.within(placed(moved(...headOf(look)), sized(builds[build].reach / 7), spun(up, 0)), () => crested(mould, look, { flesh: clay(skin), hair: clay(hair), hat: clay(hat), cheek: mixed(skin, "#e4614c", 0.08 + 0.32 * colourOf(skin)[1]) }, cell, false));
    });

const dice = (one: number, other: number): number => {
    const wave = Math.sin(one * 127.1 + other * 311.7 + 7.3) * 43758.5453;
    return wave - Math.floor(wave);
};
const oneOf = <Kind>(list: readonly Kind[], share: number): Kind => list[Math.min(list.length - 1, Math.floor(share * list.length))];
export type Spot = readonly [x: number, y: number, z?: number, turn?: number];
export interface Crowd {
    seed?: number;
    size?: number;
    turn?: number;
    up?: number;
    fine?: boolean;
    legs?: readonly Legs[];
    arms?: readonly Arms[];
    wears?: readonly Wear[];
    builds?: readonly (0 | 1 | 2)[];
    heads?: readonly (Hair | Hat)[];
    shirts?: readonly string[];
    hats?: readonly string[];
    trousers?: readonly string[];
    skins?: readonly string[];
}
const everyHead = ["short", "bob", "long", "ponytail", "bun", "curls", "spiky", "bald", "cap", "straw", "short", "bob"] as const;
const crowdBody = (look: Look, cell: number): Mould => model(`folk body ${cell} ${JSON.stringify(look)}`, (mould) => bodied(mould, look, { shirt: { kind: "cloth", colour: "#ffffff", tint: 1 }, flesh: { kind: "clay", colour: "#ffffff", tint: 2 }, trousers: { kind: "cloth", colour: look.trousers ?? "#55698c" }, shoes: clay("#5c4236") }, cell));
const crowdHead = (head: Hair | Hat, arms: Arms, cell: number): Mould => model(`folk head ${cell} ${head} ${cell < 2 && arms === "cheer"}`, (mould) => {
    const tinted: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
    crested(mould, { head, arms }, { flesh: { kind: "clay", colour: "#ffffff", tint: 2 }, hair: isHat(head) ? clay(hairs[0]) : tinted, hat: tinted, cheek: "#d98468" }, cell, cell > 2);
});
export const guest = (toys: Diorama, look: Look, x: number, y: number, { size = 1, turn = 0, z = toys.heightAt(x, y), cell = 1.8 }: { size?: number; turn?: number; z?: number; cell?: number } = {}): void => {
    const { build = 1, legs, arms = legs === "floor" || legs === "sit" ? "lap" : "rest", wears, short, hands, trousers = "#55698c", shirt = shirts[1], skin = skins[0], hair = hairs[0], hat = shirts[0], head = "short", beard, glasses, asleep, up = 0 } = look;
    const [own, bare]: Skin[] = [{ kind: "cloth", colour: "#ffffff", tint: 1 }, { kind: "clay", colour: "#ffffff", tint: 2 }];
    const form: Look = { build, legs, arms, wears, short, hands, trousers: wears === "robe" ? shirts[0] : trousers };
    toys.put(model(`folk guest ${cell} ${JSON.stringify(form)}`, (mould) => bodied(mould, form, { shirt: own, flesh: bare, trousers: { kind: "cloth", colour: trousers }, shoes: wears === "robe" ? own : clay("#5c4236") }, cell)), x, y, { z, size, turn, tint: shirt, other: skin });
    const face: Look = { head, beard, glasses, asleep, arms: arms === "cheer" ? arms : "rest", hair: isHat(head) ? hair : undefined };
    const crown: Skin = { ...own, kind: "clay" };
    const part = size * (builds[build].reach / 7);
    toys.copy(model(`folk face ${cell} ${JSON.stringify(face)}`, (mould) => crested(mould, face, { flesh: bare, hair: isHat(head) ? clay(hair) : crown, hat: crown, cheek: mixed(skins[1], "#e4614c", 0.3) }, cell, false)), placed(moved(x, y, z + frameOf(look).head * size * toys.squash), sized(part, part * toys.squash, part * toys.squash), spun(turn), spun(up, 0)), isHat(head) ? hat : hair, skin);
};
export const crowd = (toys: Diorama, spots: readonly Spot[], { seed = 1, size = 1, turn = 0, up = 0.25, fine = false, legs = ["stand"], arms = ["rest", "rest", "clap", "cheer", "wave"], wears = ["trousers", "trousers", "dress"], builds: kinds = [1, 1, 2, 1, 0], heads = everyHead, shirts: worn = shirts, hats = worn, trousers = ["#55698c", "#6a5145", "#8b7a62"], skins: tones = skins }: Crowd = {}): void => {
    const cell = fine ? 1.5 : 2.3;
    spots.forEach(([x, y, z = toys.heightAt(x, y), way = 0], place) => {
        const pick = (what: number) => dice(place + seed * 13, what);
        const build = oneOf(kinds, pick(1));
        const wear = build === 2 ? "trousers" : oneOf(wears, pick(2));
        const look: Look = { build, legs: oneOf(legs, pick(12)), arms: oneOf(arms, pick(3)), wears: wear, trousers: trousers[(build + (wear === "dress" ? 1 : 0)) % trousers.length] };
        const head = build === 0 && !heads.includes("beanie") && pick(4) < 0.3 ? "pigtails" : oneOf(heads, pick(4));
        const flesh = oneOf(tones, pick(5));
        const tall = size * (0.94 + pick(6) * 0.12);
        const facing = turn + way + (pick(7) - 0.5) * 0.3;
        toys.put(crowdBody(look, cell), x, y, { z, size: tall, turn: facing, tint: oneOf(worn, pick(8)), other: flesh });
        const part = tall * (builds[build].reach / 7);
        toys.copy(crowdHead(head, look.arms ?? "rest", cell), placed(moved(x, y, z + frameOf(look).head * tall * toys.squash), sized(part, part * toys.squash, part * toys.squash), spun((pick(9) - 0.5) * 0.24, 1), spun(facing + (pick(10) - 0.5) * 0.7), spun(up, 0)), isHat(head) ? oneOf(hats, pick(11)) : head === "bald" ? hairs[4] : oneOf(hairs, pick(11)), flesh);
    });
};
const seats = (x: number, y: number, wide: number, rows: number, { gap = 18, deep = 17, rise = 9, full = 0.9, seed = 1, z = 0 } = {}): Spot[] =>
    Array.from({ length: rows }, (_, row) => {
        const count = Math.floor(wide / gap);
        return Array.from({ length: count }, (__, seat): Spot => [x - wide / 2 + (seat + 0.5) * (wide / count) + (dice(seat, row + seed) - 0.5) * gap * 0.16, y - row * deep, z + (row + 1) * rise]).filter((___, seat) => dice(seat + 60, row + seed * 3) < full);
    }).flat();
export const tribune = (toys: Diorama, x: number, y: number, wide: number, rows: number, { step = { kind: "wood", colour: "#c69a66" }, gap = 18, deep = 17, rise = 9, full = 0.9, ...style }: Crowd & { step?: Skin; gap?: number; deep?: number; rise?: number; full?: number } = {}): void => {
    for (let row = 0; row < rows; row++) toys.loose.box(step, x, y - row * deep + 6 * (style.size ?? 1) * toys.squash - deep / 2, 0, wide + 6, deep + 1.6, (row + 1) * rise, 1.6);
    crowd(toys, seats(x, y, wide, rows, { gap, deep, rise, full, seed: style.seed }), { legs: ["sit"], arms: ["lap", "lap", "clap", "cheer", "wave"], ...style });
};

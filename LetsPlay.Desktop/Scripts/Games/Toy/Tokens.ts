import { mix } from "../Geometry.ts";
import type { Look, Shape } from "../Players.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { edgeFrom, isInside, Outlines, thinned } from "./Outlines.ts";
import { rise } from "./Stage.ts";
import type { Box, Build } from "./Toys.ts";

const gold: Skin = { kind: "metal", colour: "#ffce4a" };

const puffed = (mould: Mould, skin: Skin, loop: readonly Flat[], grown: number, high: number, soft: number): void => {
    const [sides, rings] = [96, 12];
    const signed = (x: number, y: number) => edgeFrom(loop, x, y) * (isInside(loop, x, y) ? -1 : 1) - grown;
    const reaches = Array.from({ length: sides }, (_, side) => {
        const [wayX, wayY] = [Math.cos((side / sides) * Math.PI * 2), Math.sin((side / sides) * Math.PI * 2)];
        let [low, far] = [0, 400];
        for (let step = 0; step < 22; step++) {
            const half = (low + far) / 2;
            if (signed(wayX * half, wayY * half) < 0) low = half;
            else far = half;
        }
        return low;
    });
    const heightAt = (x: number, y: number) => {
        const share = Math.min(1, Math.max(0, -signed(x, y)) / soft);
        return high * Math.sqrt(Math.max(0, 1 - (1 - share) ** 2));
    };
    mould.wear(skin);
    mould.weave(sides, rings + 2, (side, ring) => {
        const turn = (side / sides) * Math.PI * 2;
        if (ring < 2) return void mould.corner(Math.cos(turn) * reaches[side] * 0.99, Math.sin(turn) * reaches[side] * 0.99, ring ? 0 : -high * 0.4, Math.cos(turn), Math.sin(turn), ring ? 0.1 : -0.3);
        const share = 1 - ((ring - 2) / (rings - 1)) ** 1.7;
        const [x, y] = [Math.cos(turn) * reaches[side] * share * 0.995, Math.sin(turn) * reaches[side] * share * 0.995];
        const small = 0.35;
        mould.corner(x, y, heightAt(x, y), heightAt(x - small, y) - heightAt(x + small, y), heightAt(x, y - small) - heightAt(x, y + small), small * 2);
    }, true);
};

const crownModel = (mould: Mould, grown: number): void => mould.within(sized(grown), () => {
    mould.lathe(gold, 0, 0, 0, eased([[0.7, 0], [0.84, 0], [0.9, 0.5], [0.8, 0.5]], 0.05), 40);
    for (let spike = 0; spike < 7; spike++) {
        const turn = (spike / 7) * Math.PI * 2 + 0.224;
        mould.within(placed(moved(Math.cos(turn) * 0.86, Math.sin(turn) * 0.86, 0.42), spun(turn - Math.PI / 2), spun(-0.14, 0)), () => {
            mould.within(spun(Math.PI / 2, 0), () => mould.slab(gold, [[[-0.38, -0.06], [0.38, -0.06], [0.06, 0.58], [-0.06, 0.58]]], -0.05, 0.1, 0.04));
            mould.ball(gold, 0, 0, 0.62, 0.13);
        });
        mould.ball({ kind: "enamel", colour: ["#ef4444", "#38bdf8", "#22c55e"][spike % 3] }, Math.cos(turn) * 0.88, Math.sin(turn) * 0.88, 0.24, 0.11);
    }
    mould.lathe({ kind: "felt", colour: "#b3262e" }, 0, 0, 0.1, eased([[0, 0], [0.72, 0], [0.7, 0.34], [0, 0.44]], [0, 0, 0.3, 0]), 30);
});

export const hatModels: ((mould: Mould) => void)[] = [
    () => {},
    (mould) => {
        mould.lathe({ kind: "cloth", colour: "#ef4444" }, 0, 0, 0, eased([[0, 0], [0.8, 0], [0.8, 0.5], [0.4, 0.8], [0, 0.82]], [0, 0, 0.4, 0.3, 0], 6), 40);
        mould.within(placed(moved(0.55, 0.42, 0.04), spun(0.62), sized(1, 0.78, 0.13)), () => mould.ball({ kind: "cloth", colour: "#c52222" }, 0, 0, 0, 0.92));
        mould.ball({ kind: "cloth", colour: "#c52222" }, 0, 0, 0.82, 0.12, 0.12, 0.08);
    },
    (mould) => {
        mould.lathe({ kind: "felt", colour: "#3a4658" }, 0, 0, 0, eased([[0, 0], [1.05, 0], [1.05, 0.12], [0.62, 0.14], [0.64, 1.3], [0, 1.32]], [0, 0.05, 0.05, 0.06, 0.1, 0]), 44);
        mould.lathe({ kind: "cloth", colour: "#ef4444" }, 0, 0, 0.14, eased([[0.6, 0], [0.67, 0], [0.67, 0.26], [0.6, 0.26]], 0.03), 44);
    },
    (mould) => crownModel(mould, 1),
    (mould) => {
        mould.lathe({ kind: "paper", colour: "#ec4899" }, 0, 0, 0, eased([[0, 0], [0.76, 0], [0.05, 1.5], [0, 1.5]], [0, 0.05, 0.04, 0]), 40);
        for (const up of [0.36, 0.82]) mould.lathe({ kind: "paper", colour: "#fde047" }, 0, 0, up, eased([[0.76 * (1 - up / 1.5) - 0.05, 0], [0.76 * (1 - up / 1.5) + 0.025, 0], [0.76 * (1 - (up + 0.2) / 1.5) + 0.025, 0.2], [0.76 * (1 - (up + 0.2) / 1.5) - 0.05, 0.2]], 0.02), 40);
        for (let tuft = 0; tuft < 7; tuft++) mould.ball({ kind: "cotton", colour: "#fde047" }, Math.cos(tuft * 0.9) * 0.12 * Number(tuft > 0), Math.sin(tuft * 0.9) * 0.12 * Number(tuft > 0), 1.52 + 0.05 * (tuft % 2), 0.16);
    },
    (mould) => {
        const felt: Skin = { kind: "felt", colour: "#b8621f" };
        mould.wear({ kind: "felt", colour: "#a04a10" });
        for (const under of [0, 0.09]) mould.weave(48, 4, (side, ring) => {
            const turn = (side / 48) * Math.PI * 2;
            const reach = mix(0.5, 1.4, ring / 3);
            mould.corner(Math.cos(turn) * reach, Math.sin(turn) * reach * 0.8, 0.02 + under + 0.42 * Math.cos(turn) ** 4 * (ring / 3) ** 2, -Math.cos(turn) * 0.5 * (ring / 3), 0, under ? 1 : -1);
        }, true);
        mould.lathe(felt, 0, 0, 0, eased([[0, 0], [0.66, 0], [0.56, 0.8], [0.3, 0.98], [0, 0.84]], [0, 0, 0.2, 0.14, 0], 5), 40);
        mould.lathe({ kind: "cloth", colour: "#fde68a" }, 0, 0, 0.1, eased([[0.6, 0], [0.69, 0], [0.67, 0.2], [0.6, 0.2]], 0.03), 40);
    },
    (mould) => {
        const felt: Skin = { kind: "felt", colour: "#5b5ef0" };
        mould.lathe(felt, 0, 0, 0, eased([[0, 0], [1.12, 0], [1.12, 0.1], [0.74, 0.14], [0, 0.14]], [0, 0.04, 0.04, 0.05, 0]), 44);
        mould.tube(felt, curve([0, 0, 0.06], [0, 0, 1.1], [0.36, 0, 1.7], 10), (share) => (share ? 0.76 * (1 - share) ** 0.9 : 0) + 0.05, 30);
        mould.lathe({ kind: "cloth", colour: "#fde047" }, 0, 0, 0.12, eased([[0.6, 0], [0.77, 0], [0.72, 0.2], [0.6, 0.2]], 0.03), 40);
        for (const [turn, up, reach] of [[1.4, 0.62, 0.16], [0.5, 1, 0.1], [2.3, 0.98, 0.11]] as const) mould.ball({ kind: "enamel", colour: "#fde047" }, Math.cos(turn) * 0.76 * (1 - up / 1.75) ** 0.9, Math.sin(turn) * 0.76 * (1 - up / 1.75) ** 0.9, up, reach, reach, reach);
    },
    (mould) => mould.tube({ kind: "glow", colour: "#ffe04a", glow: 0.5 }, Array.from({ length: 41 }, (_, step) => [Math.cos((step / 40) * Math.PI * 2) * 0.72, Math.sin((step / 40) * Math.PI * 2) * 0.72, 0.66] as const), 0.11, 12),
    (mould) => {
        const white: Skin = { kind: "cloth", colour: "#ffffff" };
        mould.lathe({ kind: "cloth", colour: "#e6ebf3" }, 0, 0, 0, eased([[0, 0], [0.62, 0], [0.64, 0.62], [0, 0.62]], [0, 0.04, 0.04, 0]), 40);
        for (let puff = 0; puff < 6; puff++) mould.ball(white, Math.cos(puff * 1.047) * 0.42, Math.sin(puff * 1.047) * 0.42, 0.86, 0.42, 0.42, 0.36);
        mould.ball(white, 0, 0, 1.04, 0.5, 0.5, 0.34);
    },
    (mould) => {
        mould.post({ kind: "wood", colour: "#d29a5c" }, 0, 0, 0.5, 0.12, 1.3, 0.06);
        mould.lathe({ kind: "enamel", colour: "#e23b3b" }, 0, 0, 0, eased([[0, 0], [0.76, 0], [0.76, 0.14], [0.6, 0.3], [0.2, 0.62], [0.16, 0.74], [0, 0.74]], [0, 0.04, 0.06, 0.16, 0.12, 0.04, 0], 4), 40);
    },
    (mould) => crownModel(mould, 1.3),
];

const hatShare = 0.82;
export const tokenBox = (size: number): Box => [size * 4.36, size * 4, size * 0.9, size * 0.72];
export const tokenUp = (size: number): number => size * 0.62 * rise;
const cast = 20;
type Trace = (path: CanvasPath, shape: Shape, x: number, y: number, size: number) => void;
const bodyOf = (shape: Shape, trace: Trace): Mould => model(`token ${shape}`, (mould) => {
    const skin: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
    if (shape === "circle") return mould.ball(skin, 0, 0, 0, cast, cast, cast * 0.66);
    const outlines = new Outlines();
    trace(outlines, shape, 0, 0, cast);
    const [loop, hole] = outlines.loops.map(({ spots }) => thinned(spots, cast * 0.01));
    if (shape === "ring" && hole) {
        const [outer, inner] = [Math.hypot(...loop[0]), Math.hypot(...hole[0])];
        const [middle, thick] = [(outer + inner) / 2, Math.abs(outer - inner) / 2];
        mould.lathe(skin, 0, 0, 0, Array.from({ length: 17 }, (_, step) => { const turn = (step / 16) * Math.PI * 2; return [middle + Math.cos(turn) * thick, Math.sin(turn) * thick * 1.15, Math.cos(turn), Math.sin(turn)] as const; }), 64);
    } else if (shape === "moon") {
        const reachAt = (share: number) => 0.989 / (1.0465 - 0.3255 * Math.cos(0.961 + share * 4.361));
        mould.tube(skin, Array.from({ length: 41 }, (_, step): Vec => {
            const [turn, reach] = [0.403 + (step / 40) * 4.361, reachAt(step / 40) * cast];
            return [Math.cos(turn) * reach, Math.sin(turn) * reach, 0];
        }), (share) => (1.3 - reachAt(share)) * cast, 28);
    }
    else puffed(mould, skin, loop, cast * 0.15, cast * 0.5, cast * 0.78);
});
export const hatOf = (hat: number): Mould => model(`hat ${hat}`, (mould) => mould.within(sized(cast), () => hatModels[hat](mould)));

export const playerToy = ({ shape, colour }: Look, hat: number, size: number, trace: Trace): Build => (toys) => toys.facing(0, 0, size * 0.62, () => {
    toys.copy(bodyOf(shape, trace), sized(size / cast), colour);
    if (hat && hatModels[hat]) toys.copy(hatOf(hat), placed(moved(shape === "moon" ? -0.28 * size : 0, -hatShare * size, size * 0.4), spun(Math.PI / 2 - 0.34, 0), sized((hatShare * size) / cast)));
});

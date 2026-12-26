import { clamp } from "../Geometry.ts";
import { both, clay, cut, egg, gloss, limb, sculpt, sides } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { cactus, crystal, curve, flower, model, mushroom, oak, tuft } from "./Models.ts";
import type { Flat, Frame, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps as noise, moved, placed, sized, spun } from "./Mould.ts";
import { nest, ringOf, softly } from "./Outdoors.ts";
import { facade, formed, luck, whole } from "./Props.ts";
import { lean, rise } from "./Stage.ts";

export const golemFaces = ["calm", "raging", "sore", "fell"] as const;
export type GolemFace = (typeof golemFaces)[number];
export const golemStuffs = [
    { dark: "#4a493e", body: "#7a7765", pale: "#a19c84", dabs: "#8d8b4c", eye: "#f1e8cf", ember: "#ff7a26", coat: { kind: "foliage", colour: "#5c7f3a" } },
    { dark: "#261a1e", body: "#4b3334", pale: "#6e4b46", dabs: "#8a3a22", eye: "#ffc65a", ember: "#ff9a1c", coat: { kind: "stone", colour: "#2c2226" } },
    { dark: "#355877", body: "#5c8aab", pale: "#a9cfe2", dabs: "#7db2cf", eye: "#eff6fa", ember: "#3fc8ff", coat: { kind: "clay", colour: "#dfebf4" } },
    { dark: "#76552f", body: "#a8814d", pale: "#cda66c", dabs: "#8a5f35", eye: "#fdeecb", ember: "#ff6a26", coat: { kind: "sand", colour: "#d3b074" } },
] as const satisfies readonly { [part: string]: string | Skin }[];
const tones = golemStuffs.map(({ dark, body, pale, dabs }) => [dark, body, pale, dabs].map(colourOf));
const toneOf = (kind: number, low = 0) => (x: number, y: number, z: number): Vec => {
    const [dark, body, pale, dabs] = tones[kind];
    const grain = noise(x * 0.04, y * 0.04, z * 0.04 + kind * 7) + 0.6 * noise(x * 0.11, y * 0.11, z * 0.11);
    const up = kind === 3 ? 0.5 + 0.5 * Math.sin((z + 14 * noise(x * 0.02, y * 0.02, 3)) * 0.34) : clamp((z - low) / 120, 0, 1);
    const base = blend(blend(dark, body, clamp((z - low) / 50 + 0.3, 0, 1)), pale, clamp(up * 0.7 + grain * 0.8 - 0.14, 0, 1));
    return blend(base, dabs, clamp((grain - 0.22) * 5, 0, 0.7));
};

const [axisX, axisY, axisZ, midY, midZ] = [137, 116, 100, 22, 44];
const onGolem = (x: number, y: number, out = 0): Vec => {
    const below = y - midY;
    const [a, b, c] = [rise ** 2 / axisY ** 2 + 1 / axisZ ** 2, (2 * rise * below) / axisY ** 2 - (2 * midZ) / axisZ ** 2, below ** 2 / axisY ** 2 + midZ ** 2 / axisZ ** 2 + x ** 2 / axisX ** 2 - 1];
    const z = (Math.sqrt(Math.max(0, b * b - 4 * a * c)) - b) / (2 * a);
    return [x, y + rise * z + 0.6 * out, z + 0.8 * out];
};
const facingOn = (x: number, y: number, out: number): Frame => placed(moved(...onGolem(x, y, out)), sized(1, lean, lean), spun(-Math.atan(rise), 0));
const crownOf = (x: number, y: number, up = 0): Vec => [x, y, midZ + axisZ * Math.sqrt(Math.max(0, 1 - (x / axisX) ** 2 - ((y - midY) / axisY) ** 2)) + up];

const golemCracks: readonly (readonly Flat[])[] = [[[-122, -58], [-104, -64], [-86, -80], [-72, -108]], [[126, 24], [108, 30], [94, 42], [82, 74], [58, 96]], [[-126, 42], [-108, 44], [-94, 56], [-84, 88]], [[58, -122], [66, -104], [74, -88], [102, -74]], [[119, -44], [106, -34], [100, -16], [111, -4]], [[-42, -124], [-32, -108], [-18, -98], [8, -94]]];
const golemBody = (kind: number, face: GolemFace): Mould => model(`golem${kind} ${face}`, (mould) => {
    const { dark, eye, coat } = golemStuffs[kind];
    const [isOpen, isRaging] = [face !== "sore", face === "raging"];
    const night: Skin = kind === 1 ? { kind: "glow", colour: "#c8380a", glow: 0.12 } : clay("#2a2126");
    const lift = isRaging ? 0 : face === "calm" ? 0 : -12;
    const browOf = (side: number, out: number) => limb([onGolem(side * 96, (isRaging ? -64 : -46) + lift, out - 4), onGolem(side * 60, (isRaging ? -54 : -53) + lift, out + 3), onGolem(side * 20, (isRaging ? -27 : -38) + lift, out + 2)], 14, 16, 6);
    const mouths: { [mood in GolemFace]: Vec[] } = {
        calm: [onGolem(-46, 75, 2), onGolem(-23, 62, 3), onGolem(0, 59, 4), onGolem(23, 62, 3), onGolem(46, 75, 2)],
        raging: [onGolem(-30, 69, 4), onGolem(30, 69, 4)],
        sore: [onGolem(0, 66, 6), onGolem(0, 72, 6)],
        fell: [onGolem(-36, 58, 3), onGolem(-14, 71, 3), onGolem(14, 71, 3), onGolem(36, 58, 3)],
    };
    const hills = [
        [egg(0, -34, 124, 116, 84, 34, 9), ...both((side) => [egg(side * 98, 0, 108, 42, 40, 20, 6), ...browOf(side, 9)]), egg(-40, 20, 138, 40, 28, 14, 6), egg(52, 14, 136, 34, 26, 14, 6)],
        [egg(0, -34, 124, 116, 84, 34, 9), egg(-46, 18, 134, 30, 26, 14, 6), egg(26, 20, 138, 24, 24, 12, 6)],
        [egg(6, -44, 126, 108, 76, 26, 9), ...both((side) => [egg(side * 104, -4, 106, 34, 32, 14, 6), ...browOf(side, 9)]), egg(-48, 6, 138, 30, 22, 12, 6), egg(70, 4, 128, 26, 24, 12, 6)],
        [egg(0, -40, 126, 112, 78, 30, 9), ...both((side) => browOf(side, 9))],
    ][kind];
    sculpt(mould, { kind: "stone", colour: "#ffffff" }, 4, [
        egg(0, midY, midZ, axisX, axisY, axisZ, 4),
        egg(-54, -6, 98, 50, 42, 37, 8), egg(52, -10, 97, 52, 42, 36, 8), egg(0, -22, 102, 58, 42, 35, 8),
        ...both((side) => [
            egg(side * 103, 6, 66, 45, 47, 43, 5), egg(side * 112, 62, 38, 36, 40, 36, 3), egg(side * 62, 116, 24, 40, 34, 31, 2.5),
            ...[36, 57, 78].map((x) => egg(side * x, 146 - Math.abs(x - 56) * 0.4, 15, 12.6, 12, 17, 2)),
            egg(...onGolem(side * 76, 36, 1), 32, 25, 23, 8),
            ...browOf(side, 8),
            isOpen ? cut(egg(...onGolem(side * 50, -10, 14), 38, 30, 30, 5)) : egg(...onGolem(side * 54, -10, 0), 36, 27, 27, 8),
        ]),
        egg(...onGolem(0, 24, 5), 22, 18, 22, 7), egg(...onGolem(0, 92, 0), 62, 30, 26, 8),
        ...limb(mouths[face], isRaging ? 27 : face === "sore" ? 19 : 6, undefined, 3).map(cut),
    ], [
        { skin: coat, lumps: hills, grown: 2.6 },
    ], toneOf(kind));
    for (const crack of golemCracks) mould.tube(clay(dark), crack.map(([x, y]) => onGolem(x, y, -0.4)), 2.8, 6);
    if (isRaging) {
        mould.within(facingOn(0, 69, -12), () => mould.ball(night, 0, 0, 0, 54, 26, 12));
        for (const [teeth, y, high] of [[[-39, -14, 13, 38], 51, 15], [[-25, 1, 26], 88, 13]] as const) for (const tooth of teeth) mould.within(facingOn(tooth, y, 0), () => mould.box(clay(eye), 0, 0, -3, 19, high, 9, 4));
    } else if (face === "sore") mould.within(facingOn(0, 69, -10), () => mould.ball(night, 0, 0, 0, 19, 24, 10));
    else mould.tube(night, mouths[face].map(([x, y, z]): Vec => [x, y - 2, z - 3]), 4.2, 8);
    if (face === "calm") for (const side of sides) mould.tube(clay(eye), [onGolem(side * 32, 78, 3), onGolem(side * 33, 66, 9), onGolem(side * 34, 55, 11)], (share) => 6.4 * (1 - share * 0.82), 9);
    for (const side of sides) {
        if (isOpen) mould.ball(kind === 1 ? { kind: "glow", colour: "#e89a26", glow: 0.12 } : isRaging ? gloss("#f2b468") : gloss(eye), ...onGolem(side * 50, -10, -13), 31, 25, 25);
        else mould.tube(clay("#2a2126"), ([[74, -27], [60, -21], [48, -16], [36, -10], [48, -4], [60, 1], [74, 7]] as const).map(([x, y]) => onGolem(side * x, y, 5 + 27 * Math.sqrt(Math.max(0, 1 - ((x - 54) / 36) ** 2 - ((y + 10) / 27) ** 2)))), 5, 8);
        mould.ball(clay(dark), ...onGolem(side * 9, 33, 17), 4.6, 3.6, 3.6);
    }
    if (kind === 1) {
        const black: Skin = { kind: "enamel", colour: "#1f1a22" };
        for (const side of sides) mould.tube(black, curve(crownOf(side * 66, -6, -10), [side * 104, -12, 142], [side * 88, -16, 164], 10), (share) => 15 * (1 - share) ** 0.8 + 0.8, 7);
        for (const [x, y, up, tilt] of [[-30, -34, 40, -12], [2, -44, 54, 3], [32, -36, 38, 13], [-110, 10, 22, -12], [112, 6, 24, 12]] as const) mould.tube(black, [crownOf(x, y, -12), [x + tilt, y - 6, crownOf(x, y)[2] + up]], (share) => 12 * (1 - share) + 0.6, 6);
        for (const line of [[[-104, -2], [-98, 12], [-104, 26], [-98, 40]], [[104, -6], [98, 8], [106, 20], [102, 36]], [[-8, -58], [2, -68], [-4, -78]], [[-40, 100], [-22, 108], [-4, 102], [16, 110]]] as const) mould.tube({ kind: "glow", colour: "#d8480e", glow: 0.1 }, line.map(([x, y]) => onGolem(x, y, y > 90 ? 26 : 1.6)), 2.3, 6);
    }
    if (kind === 2) for (let drop = 0; drop < 13; drop++) {
        const from = onGolem((drop - 6) * 13 + 5 * (luck(3, drop) - 0.5), 106 - Math.abs(drop - 6) * 5, 6);
        mould.tube({ kind: "enamel", colour: drop % 2 ? "#a9dcf0" : "#8accea" }, [from, [from[0], from[1] + 2, from[2] - 22 - 18 * luck(5, drop)]], (share) => 5.4 * (1 - share) + 0.6, 7);
    }
    if (kind === 3) {
        const [gold, blue]: Skin[] = [{ kind: "metal", colour: "#dba53c" }, { kind: "enamel", colour: "#2c6f8e" }];
        const band = Array.from({ length: 15 }, (_, step) => (step / 14) * 2 - 1);
        mould.tube(gold, band.map((x) => onGolem(x * 122, -66 - 26 * (1 - x * x), 5)), 7, 9);
        mould.tube(blue, band.map((x) => onGolem(x * 118, -78 - 27 * (1 - x * x), 6)), 4.6, 8);
        for (const side of sides) for (let stripe = 0; stripe < 5; stripe++) mould.within(facingOn(side * (123 - stripe * 0.6), -48 + stripe * 15, 5), () => mould.box(stripe % 2 ? blue : gold, 0, 0, -4, 25, 13, 9, 3));
        mould.within(facingOn(0, -92, 13), () => {
            mould.lathe(gold, 0, 0, -3, eased([[0, 0], [18, 0], [18, 5], [12, 7], [0, 6]], [0, 1, 2, 2, 0]), 30);
            mould.ball({ kind: "enamel", colour: "#b8402c" }, 0, 0, 4, 9, 9, 5);
            for (const side of sides) mould.slab(blue, [softly([[side * 15, -7], [side * 48, -14], [side * 44, 0], [side * 30, 8], [side * 14, 7]], 5)], -2, 5, 1.4);
        });
    }
});
export const golem = (kind: number, face: GolemFace) => (toys: Diorama): void => {
    toys.copy(golemBody(kind, face), moved(0, 0, 0));
    if (kind === 0) {
        toys.put(oak(1), -62, 0, { z: crownOf(-62, 0)[2] - 2, size: 0.7, tint: "#7d9440" });
        for (const [x, y, size, tint] of [[62, 0, 0.8, "#c4513a"], [82, 6, 0.56, "#d9a24a"], [46, 10, 0.5, "#c4513a"]] as const) toys.put(mushroom(1), x, y, { z: crownOf(x, y)[2] + 3, size, tint });
        for (const [x, y] of [[-22, 0], [14, -18], [96, 4], [-104, 6]] as const) toys.put(flower(1), x, y, { z: crownOf(x, y)[2] + 3, size: 1, tint: "#f1e8d6" });
        for (let blade = 0; blade < 14; blade++) { const [x, y] = [(blade - 6.5) * 14, -40 + 46 * luck(7, blade)]; toys.put(tuft(), x, y, { z: crownOf(x, y)[2] + 2, size: 0.8, tint: "#86a94e", turn: blade }); }
    }
    if (kind === 2) for (const [x, y, size, turn] of [[-76, -6, 0.8, 0.6], [-40, -16, 1.04, 2], [2, -20, 1.3, 1], [44, -16, 1.08, 3.1], [80, -6, 0.76, 4]] as const) toys.put(crystal(Math.round(turn)), x, y, { z: crownOf(x, y)[2] - 2, size, turn, tint: "#8fd4ee" });
    if (kind === 3) toys.put(cactus(1), 78, -8, { z: crownOf(78, -8)[2] - 1, size: 0.8, tint: "#6d9a56" });
};
export const golemPupil = (isRaging: boolean) => ({ loose }: Diorama): void => {
    loose.ball(gloss(isRaging ? "#a8241c" : "#2b2328"), 0, 0, 0, 14, 14, 9);
    loose.ball(gloss("#fff8ea"), -4.4, -5, 7, 3.8, 3.8, 2.4);
};
export const golemLids = (kind: number) => ({ loose }: Diorama): void => {
    const { body, dark } = golemStuffs[kind];
    for (const side of sides) loose.within(moved(side * 50, 0, 0), () => {
        loose.ball({ kind: "stone", colour: body }, 0, 0, 0, 33, 33, 18);
        loose.tube(clay(dark), curve([-28, 6, 11], [0, 22, 17], [28, 6, 11], 9), 2.6, 6);
    });
};
export const gash = (way: readonly Flat[], wide: number, seed: number, opens = 0): Flat[] => {
    const edge = (side: number) => way.map(([x, y], at): Flat => {
        const [from, to] = [way[Math.max(0, at - 1)], way[Math.min(way.length - 1, at + 1)]];
        const out = (side * wide * Math.sin(((at + opens) / (way.length - 1 + opens)) * Math.PI) ** 0.7 * (0.45 + 1.1 * luck(seed * 2 + side, at))) / Math.hypot(to[0] - from[0], to[1] - from[1]);
        return [x - (to[1] - from[1]) * out, y + (to[0] - from[0]) * out];
    });
    return [...edge(1), ...edge(-1).reverse()];
};
const golemGashes = golemCracks.map((crack, place) => {
    const line = crack.flatMap(([x, y], at): Flat[] => {
        const next = crack[at + 1];
        return [[x, y], ...(next ? [[(x + next[0]) / 2 + 7 * (luck(place + 3, at) - 0.5), (y + next[1]) / 2 + 7 * (luck(place + 5, at) - 0.5)] as const] : [])];
    });
    const [at, way] = [place % 2 ? 4 : 3, place % 3 ? 0.7 : -0.6];
    const [outX, outY] = [line[at + 1][0] - line[at - 1][0], line[at + 1][1] - line[at - 1][1]].map((far, _, both) => (far * 13) / Math.hypot(...both));
    const twig = [0, 0.5, 1].map((share): Flat => [line[at][0] + share * (outX * Math.cos(way) - outY * Math.sin(way)), line[at][1] + share * (outX * Math.sin(way) + outY * Math.cos(way))]);
    return [5.2, 2.9, 0.9].map((wide) => [gash(line, wide, place), gash(twig, wide * 0.6, place, 1)]);
});
export const drawCrack = (context: CanvasRenderingContext2D, kind: number, place: number): void => {
    const [slit, fire, core] = golemGashes[place];
    const { ember } = golemStuffs[kind];
    for (const [loops, tone] of [[slit, kind === 2 ? "#1f4a72" : "#2a1713"], [fire, ember], [core, kind === 2 ? "#d8f6ff" : "#ffd070"]] as const) {
        context.fillStyle = tone;
        context.beginPath();
        for (const loop of loops) for (const [at, [x, y]] of loop.entries()) {
            if (at) context.lineTo(x, y);
            else context.moveTo(x, y);
        }
        context.fill();
    }
};
export const crackMiddle = (place: number): Flat => { const crack = golemCracks[place]; return [(crack[0][0] + crack[crack.length - 1][0]) / 2, (crack[0][1] + crack[crack.length - 1][1]) / 2]; };
export const dizzy = ({ loose }: Diorama): void => loose.tube(clay("#2b2328"), Array.from({ length: 34 }, (_, step): Vec => { const turn = step * 0.42; return [Math.cos(turn) * (1.5 + step * 0.78), Math.sin(turn) * (1.5 + step * 0.78), 0]; }), 2.7, 6);

export const golemBoulder = (kind: number): Mould => model(`golem boulder${kind}`, (loose) => {
    const { body, dabs, pale, coat, ember } = golemStuffs[kind];
    loose.blob({ kind: "stone", colour: body }, 0, 0, 0, 48, 47, 40, 0.3, 3 + kind, 1.9, 34);
    for (let chip = 0; chip < 9; chip++) { const turn = chip * 2.4; const out = 12 + chip * 3.6; loose.blob({ kind: "stone", colour: chip % 2 ? pale : dabs }, Math.cos(turn) * out, Math.sin(turn) * out, 38 - out * 0.55, 13, 10, 6, 0.4, chip, 1.8, 12); }
    if (kind === 1) for (const line of [[[-30, -20, 30], [-8, -6, 41], [6, 14, 40], [28, 22, 28]], [[-8, -6, 41], [12, -24, 34], [16, -38, 20]]] as const) loose.tube({ kind: "glow", colour: ember, glow: 0.24 }, line.map(([x, y, z]): Vec => [x, y, z]), 3, 6);
    else for (const [x, y] of [[14, -18], [-22, 14]]) loose.blob(coat, x, y, 30, 19, 13, 9, 0.4, x, 2, 16);
});
export const golemShard = (kind: number, isRooted = false) => ({ loose }: Diorama): void => {
    const { body, pale, dark } = golemStuffs[kind];
    const skin = (colour: string): Skin => ({ kind: kind === 2 ? "enamel" : "stone", colour });
    for (const [x, y, reach, high, tilt, colour] of [[0, 0, 12, 62, 2, pale], [-11, 4, 8, 38, -8, body], [11, 5, 8, 34, 9, body], [2, 8, 6, 22, 3, dark]] as const) loose.tube(skin(colour), [[x, y, -4], [x + tilt, y - 2, high]], (share) => reach * (1 - share) ** 0.9 + 0.6, 6);
    if (isRooted) for (let clod = 0; clod < 11; clod++) {
        const [turn, far, size] = [clod * 0.5712 + 0.3 * luck(clod, 1), 1 + 0.24 * luck(clod, 2), 4 + 3.4 * luck(clod, 3)];
        loose.blob(skin(clod % 3 ? dark : body), Math.cos(turn) * 21 * far, 5 + Math.sin(turn) * 11 * far, 0, size * 1.2, size, size * 0.9, 0.4, clod, 2, 9);
    }
};
export const golemHeart = ({ loose }: Diorama): void => {
    loose.lathe({ kind: "stone", colour: "#3c3436" }, 0, 0, -4, eased([[0, 0], [33, 0], [34, 5], [30, 9], [24, 6], [0, 3]], [0, 2, 3, 2, 2, 0]), 40);
    for (const [x, tilt, reach, long, colour] of [[-13, -0.42, 8, 28, "#e0861a"], [13, 0.42, 8, 28, "#e0861a"], [0, 0, 10.6, 40, "#f5a524"], [-6, -0.16, 6, 20, "#ffc648"], [7, 0.2, 5.4, 18, "#ffc648"]] as const) loose.within(placed(moved(x, 14, 5), spun(tilt), spun(0.24, 0)), () => loose.tube({ kind: "glow", colour, glow: 0.14 }, [[0, 2, 0], [0, 6 - long * 0.7, 3], [0, -long, 4]], (share) => (share < 0.72 ? reach : (reach * (1 - share)) / 0.28 + 0.5), 6));
};

export const menhir = (variant: number): Mould => model(`golem menhir${variant % 4}`, (mould) => {
    const kind = variant % 4;
    const [wide, high, tilt] = ([[21, 96, 0.05], [17, 78, -0.09], [24, 66, 0.12], [15, 104, -0.03]] as const)[kind];
    mould.within(spun(tilt, 1), () => {
        mould.sheet({ kind: "stone", colour: "#ffffff", tint: 1 }, 25, 12, (across, down) => {
            const [turn, up] = [across * whole, 1 - down];
            const out = Math.min(1, ((1 - up) * 7) ** 0.5) * (1.1 - 0.3 * up + 0.16 * noise(Math.cos(turn) * 1.4 + kind * 9, Math.sin(turn) * 1.4, up * 4));
            return [Math.cos(turn) * out * wide, Math.sin(turn) * out * wide * 0.62, up * high - 4];
        });
        const spiral = (x: number, z: number, size: number, way: number) => facade(mould, x, wide * 0.6, z, () => mould.tube(clay("#5d5b52"), Array.from({ length: 26 }, (_, step): Vec => [Math.cos(step * 0.55 * way) * step * size, Math.sin(step * 0.55 * way) * step * size, 0]), 1.1, 5));
        spiral(-2, high * 0.56, 0.36, 1);
        if (kind % 2) spiral(3, high * 0.3, 0.26, -1);
    });
    for (let tussock = 0; tussock < 6; tussock++) mould.blob({ kind: "foliage", colour: "#6d8f42" }, Math.cos(tussock * 1.05) * wide * 0.95, Math.sin(tussock * 1.05) * wide * 0.6 + 3, 1, 9, 7, 5, 0.4, tussock, 2, 10);
});
export const trilithon = (): Mould => model("golem trilithon", (mould) => {
    const skin: Skin = { kind: "stone", colour: "#ffffff", tint: 1 };
    const slab = (x: number, y: number, z: number, wide: number, deep: number, high: number, seed: number) => mould.within(moved(x, y, z), () => mould.sheet(skin, 29, 12, (across, down) => {
        const [turn, up] = [across * whole, 1 - down];
        const square = 1 / (Math.abs(Math.cos(turn)) ** 5 + Math.abs(Math.sin(turn)) ** 5) ** 0.2;
        const out = square * Math.min(1, (Math.min(1 - up, up + 0.02) * 9) ** 0.5) * (1 + 0.14 * noise(Math.cos(turn) * 2 + seed, Math.sin(turn) * 2, up * 3));
        return [(Math.cos(turn) * out * wide) / 2, (Math.sin(turn) * out * deep) / 2, up * high];
    }));
    slab(-46, 0, -4, 38, 32, 108, 2);
    slab(44, 3, -4, 34, 30, 106, 7);
    slab(0, 1, 97, 156, 40, 32, 12);
    for (const [x, reach] of [[-52, 24], [6, 30], [50, 20]] as const) mould.blob({ kind: "foliage", colour: "#6d8f42" }, x, -3, 126, reach, 14, 6, 0.4, x, 2, 16);
    for (let vine = 0; vine < 5; vine++) for (let leaf = 0; leaf < 6; leaf++) mould.ball({ kind: "foliage", colour: leaf % 2 ? "#547a38" : "#6d9444" }, -66 + vine * 6 + (vine > 2 ? 96 : 0) + 3 * Math.sin(leaf), 20, 118 - leaf * (6 + vine), 4.6, 2.4, 4);
});

export const sleepingGolem = (kind: number): Mould => model(`golem asleep${kind}`, (mould) => {
    const { dark, coat } = golemStuffs[kind];
    sculpt(mould, { kind: "stone", colour: "#ffffff" }, 4.4, [
        egg(44, -16, 18, 124, 78, 74, 5), egg(-92, 24, 24, 66, 54, 52, 6), egg(-30, 34, 26, 54, 44, 48, 7),
        ...limb([[-26, 54, 26], [-74, 88, 14], [-122, 80, 8]], 24, 20, 6), ...[-138, -126, -112].map((x) => egg(x, 90, 6, 10, 13, 9, 4)),
        egg(128, 30, 14, 56, 42, 40, 7), egg(166, 62, 8, 33, 27, 25, 6),
        egg(-98, 74, 36, 17, 18, 17, 6), ...limb([[-146, 58, 46], [-120, 68, 55], [-104, 69, 52]], 9, 10, 5), ...limb([[-92, 69, 52], [-76, 68, 55], [-50, 58, 47]], 10, 9, 5),
    ], [{ skin: coat, lumps: [egg(46, -34, 62, 122, 74, 40, 10), egg(-96, 4, 74, 52, 36, 20, 8), egg(130, 12, 50, 40, 28, 16, 6), egg(-24, 20, 74, 34, 26, 12, 6)], grown: 5 }], toneOf(kind, -10));
    for (const x of [-126, -72]) mould.tube(clay("#2a2126"), curve([x - 13, 75, 41], [x, 81, 33], [x + 13, 75, 41], 7), 2.4, 6);
    mould.tube(clay(dark), curve([-120, 80, 21], [-98, 86, 17], [-74, 80, 22], 8), 2.6, 6);
});

const giantHelm = (): Mould => model("golem helm", (mould) => {
    const [iron, trim]: Skin[] = [{ kind: "metal", colour: "#6d7f74" }, { kind: "metal", colour: "#a9803f" }];
    mould.lathe(iron, 0, 0, -6, eased([[84, 0], [86, 20], [82, 50], [62, 86], [40, 98]], [0, 8, 20, 22, 0], 5), 48);
    mould.lathe({ kind: "painted", colour: "#2d2a2a" }, 0, 0, 60, [[0, 0, 0, 1], [58, 0, 0, 1]], 30);
    mould.lathe(trim, 0, 0, -4, eased([[84, 0], [91, 1], [91, 19], [84, 20]], [0, 3, 3, 0]), 48);
    for (let rivet = 0; rivet < 22; rivet++) { const turn = (rivet / 22) * whole; mould.ball(iron, Math.cos(turn) * 91, Math.sin(turn) * 91, 6, 3.6, 3.6, 3.6); }
    for (const turn of [0.18, 0.5, 0.82]) mould.within(spun(turn * Math.PI), () => mould.tube(trim, Array.from({ length: 9 }, (_, step): Vec => { const up = step / 8; return [88 - 46 * up ** 2.1, 0, 14 + 78 * up]; }), 5, 8));
    facade(mould, 0, 90, -6, () => mould.slab(trim, [softly([[-11, 0], [-15, -26], [-8, -40], [8, -40], [15, -26], [11, 0]], 6)], 0, 7, 2.4));
    for (const side of sides) mould.tube({ kind: "clay", colour: "#dcc79a" }, side < 0 ? curve([-76, 6, 38], [-126, 8, 40], [-122, 0, 104], 12) : curve([76, 6, 38], [104, 8, 40], [116, 6, 62], 8), (share) => (side < 0 ? 17 * (1 - share) ** 0.75 + 1 : 17 - 5 * share), 12);
    mould.ball({ kind: "clay", colour: "#b79a68" }, 117, 6, 64, 11, 11, 4);
    for (let moss = 0; moss < 13; moss++) { const turn = moss * 2.4; mould.blob({ kind: "foliage", colour: moss % 2 ? "#5f8a3e" : "#7b9f4a" }, Math.cos(turn) * 88, Math.sin(turn) * 88, 1 + (moss % 4) * 5, 17, 13, 8, 0.4, moss, 2, 12); }
});
export const helmWithNest = (toys: Diorama, x: number, y: number, size: number): void => {
    toys.put(giantHelm(), x, y, { size });
    toys.put(nest(1), x, y - 2, { z: 68 * size, size: size * 1.5 });
};

export const giantSword = (heat: string): Mould => model(`golem sword ${heat}`, (mould) => {
    const [steel, dark, gold]: Skin[] = [{ kind: "metal", colour: "#7d8290" }, { kind: "metal", colour: "#565b69" }, { kind: "metal", colour: "#b98a3e" }];
    facade(mould, 0, 5, 0, () => {
        mould.slab(steel, [[[27, 10], [-27, 10], [-28, -96], [-21, -112], [-28, -126], [-29, -196], [29, -196], [28, -58], [22, -46], [27, -34]]], -5, 10, 4);
        mould.slab(dark, [softly([[7, 6], [-7, 6], [-8, -186], [8, -186]], 4)], 4, 2.4, 1);
        for (const [place, mark] of [[[-5, -8], [5, 0], [-5, 8]], [[-5, 8], [0, -8], [5, 8]], [[0, -9], [0, 9]], [[-5, -8], [5, -8], [-5, 8], [5, 8]]].entries()) mould.within(moved(0, -52 - place * 34, 7), () => mould.tube({ kind: "glow", colour: heat, glow: 0.22 }, mark.map(([x, y]): Vec => [x, y, 0]), 1.8, 6));
        mould.slab(gold, [softly([[-66, -194], [-74, -206], [-66, -218], [66, -218], [74, -206], [66, -194], [0, -186]], [5, 8, 5, 5, 8, 5, 20])], -9, 19, 5);
        mould.ball({ kind: "enamel", colour: heat }, 0, -205, 11, 9, 9, 6);
    });
    for (let wrap = 0; wrap < 11; wrap++) mould.lathe({ kind: "cloth", colour: wrap % 2 ? "#6b3a30" : "#7d4638" }, 0, 0, 218 + wrap * 6, eased([[0, 0], [9, 0], [10, 3.4], [9, 6.6], [0, 6.6]], [0, 1, 2, 1, 0]), 18);
    mould.lathe(gold, 0, 0, 284, eased([[0, 0], [8, 0], [17, 13], [8, 27], [0, 28]], [0, 2, 9, 4, 0]), 24);
});

export const obsidian = (variant: number): Mould => model(`golem obsidian${variant % 4}`, (mould) => {
    const [tall, count, spread, tilt] = ([[74, 7, 1, 0.03], [40, 9, 1.5, -0.3], [94, 4, 0.8, 0.26], [56, 6, 1.2, -0.12]] as const)[variant % 4];
    for (let spike = 0; spike < count; spike++) {
        const [turn, out] = [spike * 2.4 + variant * 1.7, spike ? spread * (10 + 15 * luck(variant, spike)) : 0];
        const [x, y, high, reach] = [Math.cos(turn) * out, Math.sin(turn) * out * 0.7, spike ? tall * (0.3 + 0.46 * luck(variant + 3, spike)) : tall, spike ? 6 + 5 * luck(variant + 5, spike) : 13];
        mould.tube({ kind: "enamel", colour: ["#4d4257", "#372f3f", "#413848"][spike % 3] }, [[x, y, -4], [x + x * 0.24 + tilt * high * 0.7, y + y * 0.2, high * 0.72], [x + x * 0.5 + tilt * high, y + y * 0.3, high]], (share) => (share < 0.6 ? reach * (1 - share * 0.3) : reach * 2.05 * (1 - share) + 0.4), 6);
    }
    for (let chip = 0; chip < 5; chip++) mould.blob({ kind: "stone", colour: "#4a3a3c" }, Math.cos(chip * 2.4 + variant) * 27 * spread, Math.sin(chip * 2.4 + variant) * 17 * spread, 0, 9 - chip, 7 - chip * 0.7, 5, 0.3, chip + variant, 1.8, 12);
});

export const stoneCat = (): Mould => model("golem cat", (mould) => {
    const gold: Skin = { kind: "metal", colour: "#d9a23a" };
    mould.box({ kind: "stone", colour: "#a8824e" }, 0, 4, -6, 116, 130, 22, 3);
    sculpt(mould, { kind: "stone", colour: "#ffffff" }, 3.2, [
        egg(0, -26, 52, 42, 44, 46, 6), egg(0, 2, 84, 31, 30, 48, 10), egg(0, 12, 142, 29, 28, 26, 7), egg(0, 36, 134, 15, 11, 11, 7),
        ...both((side) => [egg(side * 32, -8, 36, 22, 40, 24, 7), ...limb([[side * 14, 18, 84], [side * 15, 28, 44], [side * 15, 32, 22]], 13, 11, 5), egg(side * 15, 42, 21, 12, 18, 8, 5), ...limb([[side * 17, 6, 158], [side * 21, 2, 188]], 12, 2.5, 4)]),
        ...limb([[-34, -40, 22], [-58, -4, 22], [-52, 40, 21]], 9, 7, 5),
    ], [], toneOf(3));
    mould.tube(gold, ringOf(28, 0, 30).map(([x, y]): Vec => [x, y + 8, 116 - y * 0.24]), 5, 8);
    mould.tube({ kind: "enamel", colour: "#2c6f8e" }, ringOf(31, 0, 30).map(([x, y]): Vec => [x, y + 8, 108 - y * 0.26]), 3.4, 7);
    for (const side of sides) {
        mould.within(placed(moved(side * 12, 36, 148), sized(1, lean, lean), spun(-Math.atan(rise), 0)), () => {
            mould.ball(gloss("#e9b84a"), 0, 0, 0, 7.4, 5, 3);
            mould.ball(clay("#1f1a22"), 0, 0, 2.2, 2, 4.4, 2);
            mould.tube(clay("#1f1a22"), [[side * -8, 2, 0], [0, -6, 1], [side * 9, -1, 0], [side * 17, 4, -3]], 1.5, 5);
        });
        mould.tube(gold, ringOf(5, 0, 14).map(([x, y]): Vec => [side * 27 + x * 0.3, 6 + x * 0.5, 170 + y]), 1.3, 5);
    }
    mould.ball(clay("#5c4026"), 0, 47, 138, 4.4, 3, 3);
});

const petals = ["#2c6f8e", "#c0452f", "#dba53c"];
export const lotusColumn = (variant: number): Mould => model(`golem lotus${variant % 3}`, (mould) => {
    const high = [118, 74, 146][variant % 3];
    const skin: Skin = { kind: "stone", colour: "#ffffff", tint: 1 };
    mould.sheet(skin, 41, 12, (across, down) => {
        const [turn, up] = [across * whole, 1 - down];
        const torn = variant % 3 === 1 ? 12 * noise(Math.cos(turn) * 1.6, Math.sin(turn) * 1.6, 4) : 0;
        const reach = 21 - 3 * up + 1.3 * Math.abs(Math.sin(turn * 6));
        return [Math.cos(turn) * reach, Math.sin(turn) * reach, up * (high + torn) - 4];
    });
    if (variant % 3 === 1) mould.blob({ kind: "stone", colour: "#b08a55" }, 0, 0, high - 8, 18, 18, 9, 0.5, 4, 2, 20);
    const ringed = (z: number, colour: string, tall: number) => mould.lathe({ kind: "painted", colour }, 0, 0, z, eased([[0, 0], [21.4 - (3 * z) / high, 0], [21.4 - (3 * z) / high, tall], [0, tall]], [0, 0.8, 0.8, 0]), 40);
    for (const [share, place] of [[0.3, 0], [0.36, 2], [0.42, 1]] as const) ringed(high * share, petals[place], 5);
    if (variant % 3 === 1) return;
    mould.lathe(skin, 0, 0, high - 6, eased([[0, 0], [18, 0], [32, 26], [35, 31], [30, 34], [0, 34]], [0, 2, 16, 2, 2, 0]), 40);
    for (let petal = 0; petal < 16; petal++) mould.within(placed(spun((petal / 16) * whole), moved(24, 0, high + 10), spun(-0.72, 1)), () => mould.ball({ kind: "painted", colour: petals[petal % 2 ? 0 : 1] }, 0, 0, 0, 13, 4, 2.4));
    mould.box(skin, 0, 0, high + 27, 46, 46, 13, 1.8);
});

export const iceSpire = (variant: number): Mould => model(`golem spire${variant % 4}`, (mould) => {
    const kind = variant % 4;
    const [tall, count, spread, tilt] = ([[112, 7, 1, 0], [66, 9, 1.3, 0.22], [138, 5, 0.8, -0.1], [84, 6, 1.15, -0.26]] as const)[kind];
    for (let spike = 0; spike < count; spike++) {
        const [turn, out] = [spike * 2.4 + kind * 2, spike ? spread * (14 + 13 * luck(kind, spike)) : 0];
        const [x, y, high, reach] = [Math.cos(turn) * out, Math.sin(turn) * out * 0.7, spike ? tall * (0.26 + 0.4 * luck(kind + 3, spike)) : tall, spike ? 8 + 6 * luck(kind + 5, spike) : 19 - 3 * (count % 3)];
        mould.tube({ kind: "enamel", colour: spike % 3 === 1 ? "#6fb6dc" : spike % 3 ? "#8fcdea" : "#a5dcf0" }, [[x, y, -4], [x * 1.12 + tilt * high * 0.7, y * 1.1, high * 0.76], [x * 1.18 + tilt * high, y * 1.14, high]], (share) => (share < 0.66 ? reach * (1 - share * 0.24) : reach * 2.5 * (1 - share) + 0.5), 6);
    }
    for (const [x, y, wide] of [[0, 4, 38], [-22 * spread, 9, 22], [20 * spread, 11, 26]] as const) mould.blob({ kind: "cotton", colour: "#d3e2ec" }, x, y, -1, wide, wide * 0.6, 9, 0.1, kind + x, 1.4, 26);
});

export const giantAnvil = (): Mould => model("golem anvil", (mould) => {
    const [steel, dark]: Skin[] = [{ kind: "metal", colour: "#666877" }, { kind: "metal", colour: "#4a4b58" }];
    mould.blob({ kind: "stone", colour: "#4b3638" }, 2, 6, 0, 82, 52, 20, 0.26, 5, 1.7, 40);
    mould.box(dark, 0, 0, 12, 88, 54, 13, 4);
    mould.box(dark, 0, 0, 22, 50, 34, 30, 7);
    mould.box(steel, -4, 0, 49, 112, 48, 25, 4);
    mould.tube(steel, curve([46, 0, 62], [82, 0, 63], [112, 0, 70], 9), (share) => 12.4 * (1 - share) ** 0.7 + 0.8, 16);
    mould.within(placed(moved(-14, 2, 74), spun(-0.24)), () => {
        mould.slab({ kind: "glow", colour: "#d8400c", glow: 0.1 }, [softly([[-52, -8], [30, -9], [48, 0], [30, 9], [-52, 8], [-44, 0]], 3)], 0, 4, 1.4);
        mould.slab({ kind: "glow", colour: "#ff9a24", glow: 0.16 }, [softly([[-40, -2.6], [28, -3], [38, 0], [28, 3], [-40, 2.6]], 2)], 3.4, 1.6, 0.6);
    });
    mould.tube({ kind: "wood", colour: "#8a5a38" }, [[-108, 58, 14], [-62, 28, 70]], 5.4, 10);
    mould.within(placed(moved(-108, 60, 12), spun(-0.58), spun(-0.72, 1)), () => {
        mould.box(steel, 0, 0, -20, 30, 58, 30, 5);
        for (const y of [-25, 25]) mould.box(dark, 0, y, -22, 34, 9, 34, 4);
    });
});
export const hornito = (variant: number): Mould => model(`golem hornito${variant % 2}`, (mould) => {
    const [dark, body, hot, flow] = ["#46343a", "#7a5f59", "#a8391a", "#e8481a"].map(colourOf);
    const high = variant % 2 ? 46 : 68;
    const sideAt = (turn: number, down: number): Vec => {
        const reach = (15 + 44 * down ** 1.8) * (1 + 0.34 * noise(Math.cos(turn) * 1.8 + variant * 5, Math.sin(turn) * 1.8, (1 - down) * 2.4));
        return [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.9, (1 - down) * (high + 9 * noise(Math.cos(turn) * 2.6, Math.sin(turn) * 2.6, variant + 3)) - 5];
    };
    const streams = [[1.5, 0.3, 1.04, 11], [2.7, -0.24, 0.66, 7], [0.3, 0.2, 0.44, 6]] as const;
    const wayOf = (from: number, sway: number, down: number): number => from + sway * Math.sin(down * 6.4) * (0.4 + down);
    const lavaOn = (turn: number, down: number): number => Math.max(...streams.map(([from, sway, long, wide]) => smooth(wide * (0.5 + 0.7 * down), wide * 0.2, Math.abs(Math.sin((turn - wayOf(from, sway, down)) / 2)) * 2 * (15 + 44 * down ** 1.8)) * (Math.cos(turn - from) > 0 ? smooth(long, long - 0.12, down) : 0)));
    formed(mould, "stone", 72, 19, (across, down) => sideAt(across * whole, down), (across, down) => blend(blend(blend(body, dark, clamp(0.5 + 1.4 * noise(across * 9, down * 5, variant), 0, 1)), hot, smooth(0.14, 0, down)), flow, lavaOn(across * whole, down)));
    mould.lathe({ kind: "glow", colour: "#e0480c", glow: 0.12 }, 0, 0, high - 13, [[0, 2, 0, 1], [17, 0, 0, 1]], 24);
    mould.ball({ kind: "glow", colour: "#ffb02e", glow: 0.2 }, 1, 1, high - 12, 8, 7, 3);
    for (const [from, sway, long, wide] of streams) mould.tube({ kind: "glow", colour: "#ff8a1e", glow: 0.14 }, Array.from({ length: 12 }, (_, step) => sideAt(wayOf(from, sway, (step / 11) * long * 0.94), (step / 11) * long * 0.94)), (share) => wide * (0.17 + 0.07 * Math.sin(share * 11)) * (1 - 0.7 * share), 7);
});

const standards = [["#8a3040", "#dcae4c", 124], ["#3f5296", "#cfd9e6", 108], ["#6a3a80", "#dcae4c", 138]] as const;
export const frozenBanner = (variant: number): Mould => model(`golem banner${variant % 3}`, (mould) => {
    const [tone, trim, high] = standards[variant % 3];
    const [cloth, frost]: Vec[] = [colourOf(tone), colourOf("#cfe2ee")];
    const pole: Skin = { kind: "wood", colour: "#6a5a5e" };
    mould.tube(pole, [[0, 0, -6], [1, 0, high * 0.5], [3 - variant, 0, high + 10]], 3, 9);
    mould.tube(pole, [[-29, 4, high - variant], [29, 4, high + variant - 1]], 2.3, 8);
    mould.ball({ kind: "metal", colour: "#dba53c" }, 3 - variant, 0, high + 13, 5, 5, 6);
    const longAt = (across: number) => 66 + 9 * Math.sin(across * 6 + variant * 2) - 26 * smooth(0.12, 0, Math.abs(across - [0.2, 0.7, 0.46][variant % 3]));
    formed(mould, "cloth", 23, 15, (across, down) => [(across - 0.5) * 48, 7 + 3.4 * Math.sin(across * 11 + variant + down * 1.4) * (0.3 + down), high - 1 - down * longAt(across)], (across, down) => blend(cloth, frost, clamp(0.95 * down ** 2.6 + 0.8 * noise(across * 7, down * 6, variant + 2) * down + 0.12, 0, 0.86)), false);
    facade(mould, 0, 11.6, high - 27, () => mould.slab({ kind: "metal", colour: trim }, [Array.from({ length: 10 }, (_, tip): Flat => { const [turn, reach] = [(tip / 10) * whole - Math.PI / 2, tip % 2 ? 5.4 : 13]; return [Math.cos(turn) * reach, Math.sin(turn) * reach]; })], 0, 2.6, 0.8));
    for (let drop = 0; drop < 11; drop++) {
        const across = (drop + 0.5) / 11;
        const z = high - 1 - longAt(across);
        mould.tube({ kind: "enamel", colour: drop % 2 ? "#b4dff0" : "#93cde8" }, [[(across - 0.5) * 48, 8, z + 4], [(across - 0.5) * 48, 8, z - 6 - 15 * luck(variant + 41, drop)]], (share) => 2.7 * (1 - share) + 0.4, 6);
    }
    for (const x of [-20, -7, 8, 21]) mould.blob({ kind: "cotton", colour: "#dbe7f1" }, x, 4, high + 2, 9, 4.6, 3.4, 0.4, x, 2, 12);
    mould.blob({ kind: "cotton", colour: "#dbe7f1" }, 0, 3, -2, 27, 18, 11, 0.3, variant, 2, 22);
});
export const icicle = (variant: number): Mould => model(`golem icicle${variant % 4}`, (mould) => mould.tube({ kind: "enamel", colour: "#ffffff", tint: 1 }, [[0, 0, 4], [0, 0.6, -12], [0.8, 0, -28 - 9 * (variant % 4)]], (share) => (5.4 + (variant % 2)) * (1 - share) ** 0.8 + 0.5, 8));

export const stoneHand = (): Mould => model("golem hand", (mould) => {
    sculpt(mould, { kind: "stone", colour: "#ffffff" }, 3, [
        egg(0, 0, 4, 27, 20, 44, 8), egg(2, 0, 56, 38, 18, 36, 9), egg(20, 5, 38, 20, 15, 24, 9),
        ...([[-27, 88, -36, 118, 140], [-9, 94, -12, 132, 158], [10, 92, 13, 128, 152], [28, 84, 37, 110, 128]] as const).flatMap(([x, z, tipX, knuckle, tip]) => limb([[x, 0, z - 14], [(x + tipX) / 2, 2, knuckle], [tipX, 13, tip - 4]], 11, 8.4, 4)),
        ...limb([[26, 4, 40], [54, 10, 58], [62, 18, 82]], 13, 9, 6),
    ], [], toneOf(3));
    for (const [x, z] of [[-31.6, 112], [-10.6, 124], [11.6, 121], [32, 104]]) mould.tube(clay("#7a5934"), [[x - 8, 9.4, z], [x, 13, z - 1], [x + 8, 9.4, z]], 1, 5);
    mould.within(placed(moved(-9.6, 0, 101), spun(0.05, 1)), () => mould.lathe({ kind: "metal", colour: "#dba53c" }, 0, 0, -5, eased([[10, 0], [13.4, 1], [13.4, 9], [10, 10]], [0, 2, 2, 0]), 26));
    mould.ball(gloss("#2f86a0"), -9.6, 13.4, 101, 5, 3, 5);
});

const painted = ["#a8432e", "#2c6f8e", "#dba53c"];
export const templeGate = (): Mould => model("golem gate", (mould) => {
    const [stone, dark]: Skin[] = [{ kind: "stone", colour: "#c39a62" }, clay("#33241d")];
    const halfAt = (up: number) => 45 - 9 * (up / 130);
    for (const side of sides) {
        facade(mould, side * 66, 24, -8, () => {
            mould.slab(stone, [[[45, 0], [-45, 0], [-36, -130], [36, -130]]], -50, 50, 3);
            for (const [up, tall, tone] of [[30, 4, 1], [37, 3, 2], [104, 3, 0], [110, 5, 1]] as const) mould.slab({ kind: "painted", colour: painted[tone] }, [[[halfAt(up), -up], [-halfAt(up), -up], [-halfAt(up + tall), -up - tall], [halfAt(up + tall), -up - tall]]], -1, 2.2, 0.6);
            const [skin, kilt]: Skin[] = [{ kind: "painted", colour: "#a8603a" }, { kind: "painted", colour: "#ead9b4" }];
            mould.within(sized(side, 1, 1), () => {
                for (const x of [-7, 4]) mould.tube(skin, [[x, -60, 0], [x - 3, -48, 0], [x - 2, -43, 0]], 2.6, 6);
                mould.slab(kilt, [[[-10, -56], [9, -56], [4, -70], [-5, -70]]], -1, 3, 1);
                mould.slab(skin, [softly([[-4, -68], [4, -68], [9, -84], [-9, -84]], 2)], -1, 3, 1);
                for (const [x, y] of [[-20, -88], [-18, -74]]) mould.tube(skin, [[-7, -82, 1], [-13, y + 6, 1], [x, y, 1]], 1.8, 6);
                mould.ball(skin, 0, -90, 0, 4.6, 5.4, 2.6);
                mould.slab({ kind: "painted", colour: painted[1] }, [softly([[-3, -90], [7, -84], [7, -94], [0, -99], [-5, -95]], 2)], 0.4, 2.6, 0.8);
                mould.tube({ kind: "metal", colour: painted[2] }, [[-22, -46, 1], [-22, -98, 1]], 1.2, 5);
            });
        });
        mould.box(stone, side * 66, -1, 121, 82, 60, 9, 3);
        mould.box({ ...stone, colour: "#d6b27a" }, side * 66, -1, 129, 74, 52, 7, 2.4);
    }
    mould.box(dark, 0, -10, -8, 60, 40, 84, 1);
    mould.box(stone, 0, -2, 74, 68, 50, 22, 3);
    mould.box({ ...stone, colour: "#d6b27a" }, 0, 0, 95, 76, 56, 8, 3);
    facade(mould, 0, 24, 85, () => {
        mould.ball({ kind: "metal", colour: "#d8622e" }, 0, 0, 0, 7.4, 7.4, 3.6);
        for (const side of sides) for (const [row, tone] of [[0, 1], [1, 2]] as const) mould.slab({ kind: "painted", colour: painted[tone] }, [softly([[side * 7, -4 + row * 4], [side * 31, -7 + row * 5], [side * (28 - row * 6), 0 + row * 4], [side * 8, 2 + row * 3]], 2)], -0.5, 2.6 - row, 0.7);
    });
    for (let step = 0; step < 3; step++) mould.box({ ...stone, colour: "#b38a55" }, 0, 31 + step * 9, -12, 70 + step * 8, 12, 12 - step * 3, 1.6);
});

export const scarabPhases = 4;
export const scarab = (phase: number) => ({ loose }: Diorama): void => {
    const shell = gloss("#1f6f73");
    for (const side of sides) for (let leg = 0; leg < 3; leg++) {
        const swing = Math.sin((phase / scarabPhases) * whole + leg * 2 + (side > 0 ? 0 : Math.PI)) * 2.4;
        loose.tube(clay("#1f2a30"), [[4 - leg * 4.6, side * 4, 3.4], [5 - leg * 5 + swing, side * 9, 4.6], [6 - leg * 5.4 + swing * 1.5, side * 12, 0.4]], 0.9, 5);
    }
    loose.ball(shell, -1.6, 0, 4.6, 9, 7, 5);
    loose.ball({ ...shell, colour: "#2a8a86" }, 7, 0, 4, 3.8, 5, 3.2);
    loose.tube(clay("#123f45"), [[-10, 0, 5.4], [-3, 0, 10], [4.4, 0, 8]], 0.55, 5);
    loose.blob({ kind: "sand", colour: "#a5793f" }, 19, 0, 8.4, 9.4, 9.4, 9, 0.14, 4, 2, 22);
};
export const lavaRaft = (variant: number) => ({ loose }: Diorama): void => {
    loose.blob({ kind: "glow", colour: "#ff9a2a", glow: 0.14 }, 0, 0, 0, 17 - variant * 2, 12, 1.6, 0.4, variant * 3, 1.6, 20);
    loose.blob({ kind: "stone", colour: "#33262a" }, 0, 0, 2, 14.6 - variant * 2, 9.8, 2.8, 0.4, variant * 3, 1.6, 20);
};
export const golemPebble = (kind: number, variant: number) => ({ loose }: Diorama): void => loose.blob({ kind: kind === 2 ? "enamel" : "stone", colour: golemStuffs[kind][(["body", "pale", "dark"] as const)[variant]] }, 0, 0, 3, 8 - variant, 6.6, 5, 0.4, variant * 4 + kind, 1.6, 14);
export const golemGlare = (kind: number) => ({ loose }: Diorama): void => loose.ball(gloss(golemStuffs[kind].eye), 0, 0, 0, 12, 12, 9);

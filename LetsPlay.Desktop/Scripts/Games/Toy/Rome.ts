import { mix } from "../Geometry.ts";
import { horse } from "./Beasts.ts";
import { bone, both, clay, egg, eyes, limb, pupil, sculpt } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import type { Look } from "./Folk.ts";
import { crowd, handOf, headOf } from "./Folk.ts";
import { flatToy, showToy } from "./Front.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { brass, iron, luck, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;

export const gold: Skin = { kind: "metal", colour: "#e8b94e" };

export const sash = (): Mould =>
    model("rome sash", (mould) => {
        const skin: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
        mould.tube(skin, Array.from({ length: 15 }, (_, spot): Vec => { const turn = (spot / 14) * whole; return [5.7 * Math.cos(turn), 5 * Math.sin(turn) + 0.2, 9.6 - 5 * Math.cos(turn)]; }), 1.9, 7);
        mould.tube(skin, [[-4.4, 4, 13.4], [-3.6, 6.6, 9], [-2.6, 9, 5.6], [-2.4, 12.4, 2]], (share) => 1.5 + share * 0.8, 7);
    });

export const soldier: Look = { wears: "dress", shirt: "#b03a2c", trousers: "#b03a2c", head: "bald", hair: "#6b4a30", arms: "reach", skin: "#dca678", up: 0.1 };
const helmet = (mould: Mould, look: Look, plume?: string, steel = gold): void => mould.within(placed(moved(...headOf(look)), sized(1.06), spun(0.1, 0)), () => {
    mould.lathe(steel, 0, -0.4, 0.4, eased([[0, 0], [9.6, -0.6], [9.8, 0.4], [7.9, 1.8], [7.7, 5.4], [0, 9]], [0, 0.4, 0.4, 0.8, 4, 0], 4), 22);
    for (const side of [-1, 1]) mould.ball(steel, side * 6.6, 3, -3, 1.6, 3, 4);
    if (plume) mould.sheet({ kind: "felt", colour: plume }, 15, 9, (across, down) => { const [turn, ring] = [across * 3 + 0.05, down * whole]; const far = 11.6 + 3.2 * Math.cos(ring); return [1.7 * Math.sin(ring), Math.cos(turn) * far * 0.92 - 0.6, Math.sin(turn) * far - 0.6]; });
    else { mould.tube(steel, Array.from({ length: 9 }, (_, spot): Vec => { const turn = 0.5 + (spot / 8) * 2.4; return [0, Math.cos(turn) * 9 - 0.4, Math.sin(turn) * 9.6 - 0.2]; }), 1.3, 7); mould.lathe(steel, 0, 7.4, -4.6, eased([[0, 0], [3.6, 0], [3.6, 5], [0, 5]], 1), 10); }
});
export const soldierGear = (): Mould =>
    model("rome soldier", (mould) => {
        helmet(mould, soldier, "#c8362c");
        const [handX, handY, handZ] = handOf(soldier, 1);
        mould.sheet({ kind: "enamel", colour: "#b5342b" }, 9, 7, (across, down) => [handX - 4 + (across - 0.5) * 21, handY + 4 + 3.6 * Math.sin(across * Math.PI), handZ + 12 - down * 27]);
        mould.ball(gold, handX - 4, handY + 8, handZ - 1.5, 3.4, 2, 3.4);
        for (const way of [0, 1]) mould.tube(gold, Array.from({ length: 5 }, (_, spot): Vec => { const share = spot / 4; const across = way ? share : 0.5; return [handX - 4 + (across - 0.5) * 21, handY + 4.4 + 3.6 * Math.sin(across * Math.PI), way ? handZ - 1.5 : handZ + 12 - share * 27]; }), 0.8, 5);
        const [spearX, spearY] = handOf(soldier, -1);
        mould.tube({ kind: "wood", colour: "#9a6c40" }, [[spearX - 1, spearY + 1, 0], [spearX - 1, spearY + 1, 58]], 1, 6);
        mould.lathe({ kind: "metal", colour: "#c4ccd2" }, spearX - 1, spearY + 1, 57, eased([[0, 0], [2.4, 2], [0, 11]], 0.4), 10);
    });
export const tuba = (): Mould =>
    model("rome tuba", (mould) => {
        mould.tube(brass, [[0, 9, 30], [0, 26, 36], [0, 50, 44], [0, 58, 46.6]], (share) => 1.5 + 5.4 * share ** 5, 14);
        mould.sheet({ kind: "cloth", colour: "#7a3f94" }, 5, 7, (across, down) => [0.6 * Math.sin(down * 5), 22 + across * 15, 33 + across * 5 - down * (18 + 3 * Math.sin(across * Math.PI))]);
    });

export const gladiator: Look = { wears: "shorts", shirt: "#d19a6c", skin: "#d19a6c", trousers: "#a8432f", short: true, head: "bald", arms: "wave", up: 0.2 };
export const fighter = (look: Look, steel: Skin): Mould =>
    model(`rome fighter ${JSON.stringify(look)}`, (mould) => {
        helmet(mould, look, undefined, steel);
        const [handX, handY, handZ] = handOf(look, 1);
        mould.tube({ kind: "metal", colour: "#cfd6da" }, [[handX, handY, handZ], [handX + 1, handY + 3, handZ + 17]], (share) => 1.5 - share, 6);
        mould.tube(brass, [[handX - 3, handY, handZ + 1.6], [handX + 3.4, handY + 1, handZ + 1.6]], 0.9, 6);
        const [offX, offY, offZ] = handOf(look, -1);
        mould.within(placed(moved(offX - 2.4, offY + 3, offZ + 3), spun(-1.1, 0), spun(-0.5, 1)), () => { mould.lathe({ kind: "enamel", colour: "#4c7a72" }, 0, 0, 0, eased([[0, 0], [9.6, 0], [8.6, 1.6], [0, 3.8]], [0, 0.8, 2.4, 0]), 26); mould.lathe(brass, 0, 0, 3.2, eased([[0, 0], [3, 0], [0, 2.4]], [0, 0.8, 0]), 14); });
    });

const chariot = (team: number): Mould =>
    model(`rome chariot ${team}`, (mould) => {
        for (const side of [-1, 1]) mould.within(placed(moved(0, side * 15, 13), spun(side * -Math.PI / 2, 0)), () => {
            mould.lathe({ kind: "wood", colour: "#7a4a2c" }, 0, 0, -1.6, eased([[10.4, 0], [13, 0], [13, 3.2], [10.4, 3.2], [10.4, 0]], 0.6), 30);
            for (let spoke = 0; spoke < 4; spoke++) mould.within(spun(spoke * 0.785), () => mould.box(gold, 0, 0, -0.9, 22, 1.8, 1.8, 0.6));
            mould.lathe(gold, 0, 0, -2, eased([[0, 0], [3, 0], [2, 5], [0, 5.4]], 0.6), 14);
        });
        mould.box({ kind: "wood", colour: "#8a5a34" }, -1, 0, 12, 24, 24, 3, 1);
        mould.sheet({ kind: "enamel", colour: ["#b0362c", "#2f6f68"][team] }, 25, 7, (across, down) => { const turn = (across - 0.5) * 3.9; return [Math.cos(turn) * 13 - 1, Math.sin(turn) * 12, 38 - down * 25 - 7 * Math.sin(Math.abs(across - 0.5) * 3) ** 2]; });
        mould.tube(gold, Array.from({ length: 21 }, (_, spot): Vec => { const turn = (spot / 20 - 0.5) * 3.9; return [Math.cos(turn) * 13 - 1, Math.sin(turn) * 12, 38.6 - 7 * Math.sin(Math.abs(spot / 20 - 0.5) * 3) ** 2]; }), 1.4, 7);
        mould.tube({ kind: "wood", colour: "#7a4a2c" }, [[10, 0, 14], [62, 0, 25]], 1.6, 7);
    });

export const racing = (toys: Diorama, x: number, y: number, turn: number, team: number): void => {
    const [aheadX, aheadY] = [Math.cos(turn), Math.sin(turn)];
    toys.put(chariot(team), x - aheadX * 44, y - aheadY * 44, { z: 0, size: 1.15, turn });
    crowd(toys, [[x - aheadX * 46, y - aheadY * 46, 16, turn - Math.PI / 2]], { seed: 3 + team, size: 1.05, up: 0.3, wears: ["dress"], builds: [1], arms: ["steer"], heads: ["curls"], shirts: [team ? "#e6d3ae" : "#c9654e"] });
    for (const side of [-1, 1]) toys.put(horse((side + 1) / 2 + team * 2), x + aheadX * 32 - aheadY * side * 15, y + aheadY * 32 + aheadX * side * 15, { z: 0, size: 1.16, turn });
};
export const spina = (): Mould =>
    model("rome spina", (mould) => {
        const marble: Skin = { kind: "stone", colour: "#e4d3b2" };
        mould.box(marble, 0, 0, 0, 190, 46, 13, 5);
        mould.box({ kind: "grass", colour: "#7f9a4c" }, 0, 0, 12, 176, 33, 2, 3);
        mould.box({ kind: "stone", colour: "#c98f6a" }, 0, 0, 13, 26, 26, 14, 2);
        mould.sheet({ kind: "stone", colour: "#d8a27c" }, 5, 6, (across, up) => { const [turn, reach] = [(across + 0.125) * whole, up > 0.9 ? 0 : 13 - 5 * up]; return [Math.cos(turn) * reach, Math.sin(turn) * reach, up > 0.9 ? 127 : 27 + up * 108]; });
        mould.ball(gold, 0, 0, 128, 4.4);
        for (const side of [-1, 1]) {
            mould.lathe(marble, side * 48, 0, 13, eased([[0, 0], [11, 0], [8, 5], [7, 34], [10, 38], [0, 38]], [0, 1, 2, 2, 1, 0]), 20);
            mould.ball(gold, side * 48, 0, 58, 7.6);
            mould.lathe(gold, side * 80, 0, 13, eased([[0, 0], [7, 0], [5, 20], [0, 34]], [0, 1, 6, 0]), 18);
        }
    });

const purple: Skin = { kind: "cloth", colour: "#7a3f94" };
const trimmed: Skin = { kind: "cloth", colour: "#e2b14c" };
const canopy = (across: number, down: number): Vec => [(across - 0.5) * 184, -122 + down * 62, 50 - 5 * Math.sin(down * Math.PI) - 3 * Math.sin(across * Math.PI * 4) ** 2];
export const baldachin = (mould: Mould): void => {
    for (const side of [-1, 1]) for (const back of [-116, -64]) { mould.tube(gold, [[side * 86, back, 0], [side * 86, back, 50]], 2.6, 10); mould.ball(gold, side * 86, back, 53, 4.4); }
    mould.sheet(purple, 21, 13, (across, down) => canopy(across, down));
    for (const [from, to] of [[0, 0.09], [0.91, 1]]) { mould.sheet(trimmed, 21, 3, (across, down) => { const [atX, atY, up] = canopy(across, mix(from, to, down)); return [atX, atY, up + 0.8]; }); mould.sheet(trimmed, 3, 13, (across, down) => { const [atX, atY, up] = canopy(mix(from * 0.4 + (from ? 0.546 : 0), to * 0.4 + (from ? 0.6 : 0), across), down); return [atX, atY, up + 0.8]; }); }
    for (let leaf = 0; leaf < 22; leaf++) { const turn = 0.5 + (leaf / 21) * (whole - 1); const [atX, atY, up] = canopy(0.68 + (Math.sin(turn) * 16) / 184, 0.5 - (Math.cos(turn) * 16) / 62); mould.within(placed(moved(atX, atY, up + 1.4), spun(turn + (leaf % 2 ? 0.7 : -0.7))), () => mould.ball(gold, 0, 0, 0, 5, 1.9, 1.2)); }
    for (const down of [0, 1]) mould.sheet(trimmed, 47, 3, (across, drop) => [(across - 0.5) * 184, -122 + down * 62 + (down ? 0.6 : -0.6), 50 - drop * (6 + 3 * Math.abs(Math.sin(across * 36)))], down ? 1 : -1);
};

export const amphora = (variant: number): Mould =>
    variant >= 3 ? amphora(variant % 3) : model(`rome amphora ${variant}`, (mould) => {
        const skin: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        const [belly, high] = [[10, 36], [12, 30], [7.6, 38]][variant];
        mould.lathe(skin, 0, 0, 0, eased([[0, 0], [4, 0], [belly, high * 0.38], [belly * 0.9, high * 0.64], [3.6, high * 0.82], [3.6, high], [5.4, high + 2], [0, high + 1]], [0, 1, 4, 4, 2, 1, 0.6, 0]), 24);
        mould.lathe({ kind: "clay", colour: "#6b3a26" }, 0, 0, high * 0.44, eased([[belly - 1, 0], [belly * 1.01, 0], [belly * 1.01, 3], [belly - 1, 3]], 0.4), 24);
        for (const side of [-1, 1]) mould.tube(skin, curve([side * 3.6, 0, high - 1], [side * (belly + 2), 0, high - 1], [side * belly * 0.9, 0, high * 0.66], 8), 1.4, 7);
    });

const lion = (isManed: boolean, yawns: boolean): Mould =>
    model(`rome lion ${isManed} ${yawns}`, (mould) => {
        const [x, z] = [25, yawns ? 30 : 25];
        const locks = isManed ? Array.from({ length: 11 }, (_, lock) => egg(x - 5 - (lock % 2) * 3, Math.cos(lock * 0.571) * 10.6, z - 2 + Math.sin(lock * 0.571) * 10.6, 5.6, 5.4, 5.4, 2)) : [];
        sculpt(mould, clay(isManed ? "#d2924a" : "#dba865"), 1.9, [
            egg(-4, 0, 11, 21, 9, 9.5), egg(11, 0, 14, 10, 9.6, 11), egg(-19, 1, 10.6, 10.5, 10.5, 10),
            ...both((side) => [egg(-17, side * 9.6, 6.4, 10.5, 4.4, 6.4), ...limb([[12, side * 7, 9], [20, side * 8, 4], [35, side * 8, 3.4]], 4.4, 3.9), egg(x - 1, side * 7.4, z + 7, 2, 2.8, 3)]),
            egg(x, 0, z, 8.6, 8, 7.8), egg(x + 7, 0, z - (yawns ? 0.4 : 1.6), 5.4, 5.4, 3.6), yawns ? bone([x + 1, 0, z - 6], [x + 8, 0, z - 11.4], 3.6, 2.6) : egg(x + 6, 0, z - 5, 4.6, 4.2, 2.2), ...locks,
        ], [
            { skin: clay("#8f4a26"), lumps: isManed ? [egg(x - 9, 0, z - 2, 10, 17, 17, 0)] : [] },
            { skin: clay("#f1ddb6"), lumps: [egg(x + 9, 0, z - (yawns ? 2 : 3.4), 4.6, 5, 4, 0)] },
            { skin: clay("#573227"), lumps: [egg(x + 12, 0, z + (yawns ? 1.6 : 0.2), 2.2, 2.8, 1.7, 0)] },
        ]);
        if (yawns) {
            mould.ball(clay("#8d2f35"), x + 6, 0, z - 5, 4.4, 3.8, 3.4);
            mould.ball(clay("#dc7f7d"), x + 8, 0, z - 8, 3.6, 2.4, 1.2);
            for (const side of [-1, 1]) for (const [ahead, up] of [[10, -3], [9, -8]]) mould.ball(gold, x + ahead, side * 3, z + up, 0.8, 0.8, 1.7);
            for (const side of [-1, 1]) mould.tube(pupil, [[x + 6, side * 5.4, z + 3.4], [x + 7, side * 4, z + 2.8], [x + 7.4, side * 2.6, z + 3.4]], 0.7, 6);
        } else eyes(mould, [x, 0, z + 1], [8.4, 7.9, 7.6], 0.5, 0.28, 1.5);
    });
const tail = flatToy("rome tail", [110, 50], (mould) => {
    mould.tube(clay("#d2924a"), curve([0, 0, 3], [-20, 7, 4], [-38, -2, 3], 10), 1.7, 8);
    mould.blob(clay("#8f4a26"), -41, -3, 3, 5, 3.4, 3, 0.3, 2, 2, 12);
});
export const drawLion = (context: Paint, x: number, y: number, { turn, isManed, pause, seed }: { turn: number; isManed: boolean; pause: number; seed: number }, now: number): void => {
    showToy(context, tail, x - Math.cos(turn) * 31, y - Math.sin(turn) * 31 - 4, { turn: turn + 0.3 * Math.sin(now / 700 + seed * 2) + 0.35 * Math.max(0, Math.sin(now / 1900 + seed)) ** 8 * Math.sin(now / 90) });
    const pose = (yawns: boolean): Wanted => ({ key: `rome lion ${turn.toFixed(2)} ${isManed} ${yawns}`, box: [140, 130, 12], floats: true, build: (toys) => toys.put(lion(isManed, yawns), 0, 0, { z: 0, size: 1.12, turn }) });
    showToy(context, pose((now + seed * 4100) % pause < 1500), x, y, { others: () => [pose(true), pose(false)] });
};
export const grating = (turn: number, long: number): Wanted => ({
    key: `rome grating ${turn.toFixed(2)} ${long}`, box: [long + 70, long + 70, 14], floats: true,
    build: ({ loose }) => loose.within(spun(turn), () => {
        for (let bar = -long / 2; bar <= long / 2; bar += 9.5) {
            loose.tube(iron, [[bar, 1, 0], [bar, 1, 34]], 1.2, 7);
            loose.lathe(gold, bar, 1, 33, eased([[0, 0], [2.2, 1.6], [0, 7]], 0.3), 9);
        }
        for (const up of [7, 29]) loose.tube(iron, [[-long / 2 - 2, 1, up], [long / 2 + 2, 1, up]], 1.6, 7);
    }),
});

const cloth = (tone: number): Wanted => flatToy(`rome cloth ${tone}`, [34, 34], (mould) => mould.sheet({ kind: "cloth", colour: ["#efe3c8", "#cf5a45", "#e3b04f"][tone] }, 9, 7, (across, down) => [(across - 0.5) * 17, (down - 0.5) * 12 + 2.2 * Math.sin(across * 6), 3 + 2 * Math.sin(across * 6 + 1)]));
export const drawCloth = (context: Paint, x: number, y: number, stir: number, seed: number, now: number): boolean => showToy(context, cloth(seed % 5 ? 0 : 1 + (seed % 2)), x + 4 * Math.sin(now / 110 + seed), y - 24 - 13 * stir, { turn: 0.5 * Math.sin(now / 110 + seed + 1), size: 0.7 + 0.8 * stir, others: () => [0, 1, 2].map(cloth) });
export const peacockFan = flatToy("rome fan", [70, 150, 45], (mould) => {
    mould.tube(gold, [[0, 0, 0], [0, -48, 0]], 1.5, 7);
    for (let feather = 0; feather < 9; feather++) mould.within(placed(moved(0, -46, 1 + (feather % 2)), spun((feather - 4) * 0.36)), () => { mould.ball({ kind: "felt", colour: feather % 2 ? "#e8dcc0" : "#3f8f8a" }, 0, -15, 0, 5, 14, 1.4); mould.ball(purple, 0, -23, 1.2, 2.4, 3.4, 0.8); });
    mould.ball(gold, 0, -47, 2.4, 5, 5, 2);
});

const swimmer = softly([[1, 0.12], [0.86, 0.02], [0.74, -0.08], [0.5, -0.24], [0.2, -0.33], [0.08, -0.36], [-0.1, -0.6], [-0.14, -0.32], [-0.42, -0.2], [-0.68, -0.02], [-0.82, 0.12], [-1.1, 0.08], [-0.97, 0.26], [-0.99, 0.48], [-0.76, 0.28], [-0.52, 0.16], [-0.25, 0.04], [0.06, 0.02], [0.1, 0.28], [0.36, 0.07], [0.6, 0.12], [0.8, 0.18], [1, 0.12]], 0.05);
const shine = softly([[0.84, 0.13], [0.5, 0.06], [0.1, 0], [-0.3, 0.02], [-0.56, 0.14], [-0.3, -0.05], [0.1, -0.1], [0.5, -0.02], [0.84, 0.13]], 0.05);
export const dolphin = (print: OffscreenCanvasRenderingContext2D, body: string, back: string, eye: string): void => {
    for (const [loop, tone] of [[swimmer, body], [shine, back], [Array.from({ length: 14 }, (_, at): Flat => [0.66 + 0.035 * Math.cos((at / 14) * whole), 0.035 * Math.sin((at / 14) * whole)]), eye]] as const) {
        print.fillStyle = tone;
        print.beginPath();
        for (const [x, y] of loop) print.lineTo(x, y);
        print.fill();
    }
};
export const tessera = (mould: Mould, corners: readonly Flat[], tone: Vec, seed: number, z = 0): void => {
    const [tiltX, tiltY] = [0.09 * (luck(seed, 1) - 0.5), 0.09 * (luck(seed, 2) - 0.5)];
    mould.dye(tone);
    mould.weave(2, 2, (column, line) => mould.corner(...corners[column + line * 2], z, tiltX, tiltY, 1));
};

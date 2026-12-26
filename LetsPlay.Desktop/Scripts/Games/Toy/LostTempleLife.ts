import { clamp } from "../Geometry.ts";
import type { Paint } from "../Scenery.ts";
import { drawGlow, ease } from "../Theme.ts";
import type { Stir } from "../TreasureTrail/Boards/Board.ts";
import { flowing, notes, placing, snore } from "../TreasureTrail/Boards/Pieces.ts";
import type { Diorama } from "./Diorama.ts";
import { butterfly, duckling } from "./GardenLand.ts";
import { flame } from "./IsleModels.ts";
import { idols, torches } from "./LostTempleIsle.ts";
import { boulderBall, listed, made } from "./LostTempleModels.ts";
import { curve } from "./Models.ts";
import type { Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, spun } from "./Mould.ts";
import { lily } from "./Props.ts";
import { drawPuff } from "./Smoke.ts";
import type { Box, Build } from "./Toys.ts";
import { hasToys } from "./Toys.ts";

const ink: Skin = made("enamel", "#2f2622");
const ivory: Skin = made("enamel", "#fff4dc");
const flat = (shape: (mould: Mould) => void): Build => (toys) => toys.facing(0, 0, 0, () => shape(toys.loose));
const stood = (shape: (mould: Mould, toys: Diorama) => void): Build => (toys) => toys.upright(0, 0, 0, () => shape(toys.loose, toys));

const [hide, back]: Skin[] = [made("clay", "#62b05c"), made("clay", "#3c8a4c")];
const crocBody = (gapes: boolean): Build => stood((mould) => {
    mould.blob(hide, 2, 0, 1, 33, 13, 9, 0.08, 1, 1.5, 28);
    mould.tube(hide, curve([26, 0, 2], [44, 4, 2], [58, -8, 3], 8), (share) => 8 - 6 * share, 10);
    mould.blob(back, -39, 0, -1, 23, 9, 3.4, 0.06, 2, 1.2, 20);
    if (gapes) mould.blob(made("clay", "#ef7f9a"), -37, 0, 1.4, 19, 6.6, 2, 0.05, 3, 1.2, 18);
    for (let row = 0; row < 8; row++) for (const side of [-4.6, 4.6]) mould.lathe(back, -14 + row * 7, side * (1 - row * 0.07), 7 - Math.abs(row - 2.6) * 0.7, eased([[0, 0], [3.6, 0], [0.4, 6]], 0.5), 8);
    for (const side of [-1, 1]) {
        for (let tooth = 0; tooth < 4; tooth++) mould.lathe(ivory, -30 - tooth * 7, side * 6.6, 1.4, eased([[0, 0], [1.6, 0], [0.2, 4]], 0.3), 6);
        mould.blob(back, 16, side * 14, -1, 7, 4, 3, 0.1, side + 4, 1.2, 12);
    }
});
const crocJaw = (isAwake: boolean): Build => stood((mould) => {
    mould.blob(hide, -20, 0, 3, 23, 8.6, 4.4, 0.06, 5, 1.2, 22);
    for (const side of [-1, 1]) {
        mould.ball(hide, -3, side * 6, 8, 5.4, 4.6, 5.4);
        mould.ball(isAwake ? made("enamel", "#ffd84f") : back, -4.4, side * 6.6, 9.8, 4, 3.6, 3.8);
        if (isAwake) mould.ball(ink, -7, side * 7, 11.4, 1.4, 1.5, 2);
        mould.ball(back, -38, side * 3, 6.4, 2.2, 1.8, 1.6);
        for (let tooth = 0; tooth < 4; tooth++) mould.lathe(ivory, -14 - tooth * 7, side * 7.4, 0, eased([[0, -4], [0.2, -4], [1.7, 1], [0, 1]], 0.3), 6);
    }
});

const coats = [["#ff8fbf", "#ffb8d8"], ["#ff9f8c", "#ffc9b4"], ["#cfc3c9", "#efe6e4"], ["#ff72aa", "#ffa9cf"]] as const;
const [raised, dipped]: (readonly (readonly [number, number])[])[] = [[[8, -26], [19, -32], [8, -42], [15, -49], [23, -45]], [[8, -26], [22, -33], [27, -20], [24, -7], [22, 1]]];
const flamingo = (bird: number, dip: number, isGlad = false): Build => flat((mould) => {
    const [coat, wing]: Skin[] = coats[bird].map((colour) => made("clay", colour));
    const neck = raised.map(([x, y], place): Vec => [x + (dipped[place][0] - x) * dip, y + (dipped[place][1] - y) * dip, 0]);
    const leg: Skin = made("clay", "#f0608f");
    mould.tube(leg, [[0, 0, -2], [0, -20, -2]], 1.3, 6);
    mould.tube(leg, [[3, -18, 2], [9, -12, 2], [1, -8, 2]], 1.3, 6);
    const spine = [...curve([5, -25, 0], neck[1], [(neck[1][0] + neck[2][0]) / 2, (neck[1][1] + neck[2][1]) / 2, 0], 6), ...curve([(neck[1][0] + neck[2][0]) / 2, (neck[1][1] + neck[2][1]) / 2, 0], neck[2], neck[3], 6).slice(1)];
    mould.tube(coat, spine, (share) => 3 - 0.9 * share, 9);
    mould.ball(coat, 0, -24, 0, 12, 8, 7);
    mould.ball(coat, -11, -25, 0, 5, 3.6, 3.4);
    if (isGlad) for (const side of [-1, 1]) mould.within(placed(moved(-2, -28, side * 3), spun(-1.1 - side * 0.3)), () => mould.ball(wing, 8, 0, 0, 12, 4.6, 2.2));
    else mould.ball(wing, -3, -25, 5, 8.4, 5, 3.4);
    mould.ball(coat, ...neck[3], 4.7, 4.5, 4.5);
    const [[headX, headY], [tipX, tipY]] = [neck[3], neck[4]];
    mould.tube(made("enamel", "#fff1dc"), [[headX + (tipX - headX) * 0.4, headY + (tipY - headY) * 0.4, 1], [headX + (tipX - headX) * 0.75, headY + (tipY - headY) * 0.75, 1]], 2, 7);
    mould.tube(ink, [[headX + (tipX - headX) * 0.75, headY + (tipY - headY) * 0.75, 1], [tipX, tipY + 2, 1]], 1.7, 7);
    mould.ball(ink, headX + 1, headY - 0.6, 4, 1, 1.2, 0.8);
});

const [plum, lilac, rose]: Skin[] = ["#9d86cf", "#c3b0ec", "#f0789a"].map((colour) => made("clay", colour));
const hippoHead = (isAwake: boolean): Build => flat((mould) => {
    mould.blob(plum, 0, -9, -4, 20, 17, 13, 0.04, 1, 1.2, 28);
    mould.blob(lilac, 0, -2, 5, 18.4, 10.4, 11, 0.04, 2, 1.2, 28);
    for (const side of [-1, 1]) {
        mould.ball(plum, side * 14.6, -23, -4, 4.6, 5.4, 3);
        mould.ball(rose, side * 14.6, -22.6, -2, 2.6, 3.4, 2);
        mould.ball(isAwake ? ivory : plum, side * 7.6, -16, 6, 4.2, 4.2, 3.4);
        if (isAwake) mould.ball(ink, side * 7.4, -15.6, 8.8, 2.1, 2.4, 1.2);
        else mould.tube(ink, curve([side * 4.6, -16, 9.4], [side * 7.6, -13, 9.8], [side * 10.6, -16, 9.4], 5), 0.7, 5);
        mould.ball(made("clay", "#6f5a9f"), side * 6, -6, 14.6, 2.2, 1.7, 1);
    }
});
const hippoJaw = flat((mould) => {
    mould.ball(rose, 0, -9, -5, 15, 13, 4);
    mould.blob(lilac, 0, 1, 2, 18, 6, 9, 0.04, 3, 1.2, 24);
    for (const side of [-1, 1]) mould.lathe(ivory, side * 9, -5, 5, eased([[0, 0], [2.7, 0], [2.4, 6], [0, 7]], 1), 9);
});

const mummy = flat((mould) => {
    const wrap = (colour: string): Skin => made("cloth", colour);
    mould.box(wrap("#fbf0d4"), 0, 4, -6, 18, 28, 12, 5.6);
    for (const [up, lean] of [[-6, 0.12], [3, -0.16], [8, 0.1], [13, -0.08]]) mould.within(placed(moved(0, up, 5), spun(lean)), () => mould.box(wrap("#dcc9a0"), 0, 0, -10, 19, 2.6, 12.4, 1.2));
    mould.box(ink, 0, -2, 1, 16.4, 6, 6, 1.6);
    for (const side of [-1, 1]) mould.ball(made("glow", "#ffc83a", 0.5), side * 3.4, -2, 7.4, 2.1, 2, 1);
    mould.ball(wrap("#fbf0d4"), -10, 6, 4, 3.6, 4.4, 3.4);
});

const runner = (phase: number): Build => flat((mould) => {
    const beat = (phase / 6) * Math.PI * 2;
    const [skin, shirt, cloth]: Skin[] = [made("clay", "#f2c294"), made("cloth", "#fff1cf"), made("cloth", "#7d6040")];
    for (const side of [0, Math.PI]) {
        const [stride, lift] = [Math.sin(beat + side) * 8, Math.max(0, Math.cos(beat + side)) * 6];
        mould.tube(cloth, curve([0, -10, side ? -2 : 2], [stride * 0.5 + 3, -6 - lift * 0.5, side ? -2 : 2], [stride, -2 - lift, side ? -2 : 2], 5), 2.1, 7);
        mould.ball(ink, stride + 1, -1.4 - lift, side ? -2 : 2, 2.9, 1.9, 2);
        mould.tube(shirt, [[1, -18, side ? -4 : 4], [stride * -0.7 + 3, -14, side ? -4 : 5]], 1.8, 6);
    }
    mould.within(placed(moved(0, -9, 0), spun(0.2)), () => {
        mould.box(shirt, 0, -5.6, -4, 9, 12, 8, 3.4);
        mould.box(made("wood", "#a8713f"), -5.6, -6.4, -3.4, 5, 9, 7, 2);
    });
    mould.box(made("enamel", "#ffc93c", 0.12), 6.4, -14, 3.4, 5, 8, 4, 1.6);
    mould.ball(skin, 3.4, -24, 0, 5, 5, 4.8);
    mould.ball(ink, 6, -24, 4, 0.9, 1.1, 0.7);
    mould.within(placed(moved(2.8, -27, 0), spun(0.1), spun(Math.PI / 2, 0)), () => mould.lathe(made("felt", "#b3763d"), 0, 0, 0, eased([[0, 0], [9, 0], [8.6, 1.4], [5, 2], [4.4, 7], [0, 7.4]], [0, 0.6, 0.6, 1, 2, 0]), 20));
});

const [fur, face]: Skin[] = [made("felt", "#a86a3c"), made("felt", "#f3d0a0")];
const monkey = flat((mould) => {
    mould.tube(fur, curve([5, 26, -2], [16, 40, -2], [20, 28, -2], 8), (share) => 2 - 0.6 * share, 7);
    mould.ball(fur, 0, 17, 0, 9.4, 12, 8);
    mould.ball(face, 0.6, 18, 5, 6, 8.4, 4.6);
    for (const side of [-1, 1]) {
        mould.tube(fur, side < 0 ? curve([-5, 9, 2], [-13, 0, 3], [0, -12, 4], 7) : curve([6, 10, 2], [16, 14, 3], [13, 22, 4], 7), 2.5, 7);
        mould.tube(fur, curve([side * 5, 26, 2], [side * 10, 33, 3], [side * 3, 37, 3], 6), 2.6, 7);
        mould.ball(face, side * 8.8, 0, 0, 3.6, 3.8, 2);
        mould.ball(ink, 0.6 + side * 2.6, -0.4, 8.4, 1.3, 1.6, 0.9);
    }
    mould.ball(fur, 0, 0, 0, 9, 8.6, 7.6);
    mould.ball(face, 0.6, 2, 4, 6.4, 5.4, 4.6);
    mould.tube(ink, curve([-1.6, 3.6, 8.6], [0.8, 5.6, 8.8], [3, 3.4, 8.6], 5), 0.6, 5);
});
const vine = flat((mould) => {
    mould.tube(made("foliage", "#5f9d3e"), listed(13, (step): Vec => [Math.sin(step * 1.1) * 1.4, step * 10.6, 0]), 2, 7);
    for (let twig = 0; twig < 9; twig++) mould.ball(made("foliage", twig % 2 ? "#8cc84a" : "#6db945"), (twig % 2 ? 1 : -1) * 4.4, 10 + twig * 12, 1, 4.4, 2.4, 1.4);
});

const parrot = (coat: string, flap: number): Build => flat((mould) => {
    const skin: Skin = made("clay", coat);
    const blue: Skin = made("clay", "#3f9fe8");
    mould.tube(blue, [[-10, 1, 0], [-25, 4, 0]], (share) => 3 - 1.8 * share, 8);
    mould.tube(skin, curve([-12, 1, 0], [0, 0, 0], [9, -2, 0], 7), (share) => 3 + 2.4 * Math.sin(share * Math.PI) + 0.8 * share, 10);
    mould.ball(skin, 11, -3, 0, 5, 4.6, 4.4);
    mould.ball(ivory, 12, -3, 3.4, 2.4, 2.4, 1.4);
    mould.ball(ink, 12.6, -3, 4.6, 1, 1, 0.6);
    mould.tube(made("enamel", "#3a3230"), curve([14.4, -4, 0], [19, -4, 0], [17.6, 0.6, 0], 5), (share) => 2 - 1.3 * share, 7);
    for (const side of [-1, 1]) mould.within(placed(moved(1, -2, side * 2), spun(-0.6 - flap * 0.9 * (side > 0 ? 1 : 0.8))), () => {
        mould.ball(skin, -5, 0, 0, 7, 4, 1.8);
        mould.ball(blue, -12, 0.6, 0, 9, 3.6, 1.4);
    });
});

const doorSlab = stood((mould) => {
    const stone = (colour: string): Skin => made("stone", colour);
    mould.box(stone("#d8bd88"), 0, 0, -3, 52, 13, 87, 5);
    mould.box(made("enamel", "#2fa58b"), 0, 0, 73, 54, 15, 7, 2.4);
    for (const side of [-1, 1]) {
        mould.within(placed(moved(side * 11, 6.4, 50), spun(-Math.PI / 2, 0)), () => mould.lathe(stone("#efdcb2"), 0, 0, 0, eased([[0, 1], [5, 1], [6, 3], [9, 3], [10, 0]], 0.8), 20));
        mould.ball(ink, side * 11, 7.6, 50, 3.6, 1.6, 4);
        mould.box(stone("#c3a36c"), side * 22, 5.4, 6, 4, 5, 60, 1.4);
    }
    mould.box(stone("#efdcb2"), 0, 7, 30, 7, 6, 17, 2.4);
    mould.box(ink, 0, 5.4, 16, 26, 3, 7, 1.4);
    for (let tooth = -2; tooth <= 2; tooth++) mould.box(ivory, tooth * 5, 6.4, 18.6, 3.6, 2.6, 4.4, 0.8);
});
const doorSill = stood((mould) => {
    for (const [y, tone] of [[-8, "#c9ad76"], [9, "#dfc48e"]] as const) mould.box(made("stone", tone), 0, y, -3, 66, 9, 10, 2.4);
    for (const side of [-1, 1]) mould.box(made("stone", "#eed9a8"), side * 33, 0, -3, 10, 27, 15, 3);
    mould.box(made("clay", "#4b3a2c"), 0, 0, -3, 58, 10, 4, 0.6);
});

const things = {
    streak: { box: [18, 44], floats: true, build: flat((mould) => mould.blob(made("cotton", "#ffffff"), 0, 0, 0, 3, 14, 2.4, 0.2, 1, 1.4, 14)) },
    padplain: { box: [40, 34], build: (toys) => toys.put(lily(1), 0, 0, { tint: "#58ad48" }) },
    padbloom: { box: [40, 40], build: (toys) => toys.put(lily(0), 0, 0, { tint: "#6fbd4c", other: "#ff8fbf", turn: 1.6 }) },
    croc: { box: [150, 76, 6], build: crocBody(true) },
    crocshut: { box: [150, 76, 6], build: crocBody(false) },
    jaw: { box: [70, 44, 6, -18], floats: true, build: crocJaw(true) },
    jawshut: { box: [70, 44, 6, -18], floats: true, build: crocJaw(false) },
    duckling: { box: [44, 40, 6], build: (toys) => toys.put(duckling(), 0, 0, { size: 1.15, turn: Math.PI }) },
    ...Object.fromEntries(coats.flatMap((_, bird) => [[0, 0], [1, 1 / 3], [2, 2 / 3], [3, 1]].map(([step, dip]) => [`wader${bird}${step}`, { box: [84, 84, 24, 6], build: flamingo(bird, dip) }]))),
    ...Object.fromEntries(coats.map((_, bird) => [`glad${bird}`, { box: [84, 92, 28, 6], build: flamingo(bird, 0, true) }])),
    ...Object.fromEntries([0, 1, 2].map((variant) => [`flame${variant}`, { box: [40, 48, 10], floats: true, build: flame(variant) }])),
    eye: { box: [22, 22], floats: true, build: flat((mould) => mould.ball(ivory, 0, 0, 0, 5.8, 6.2, 3)) },
    pupil: { box: [14, 14], floats: true, build: flat((mould) => mould.ball(ink, 0, 0, 0, 3, 3.4, 2)) },
    mouth: { box: [36, 24], floats: true, build: flat((mould) => { mould.ball(ink, 0, 0, 0, 12, 6, 1.6); mould.ball(made("clay", "#ff6f61"), 0, 2.6, 1.2, 7, 2.8, 1.2); }) },
    boulder: { box: [40, 40], floats: true, build: flat(boulderBall) },
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((phase) => [`run${phase}`, { box: [52, 56, 14], floats: true, build: runner(phase) }])),
    hippo: { box: [64, 60, 8], floats: true, build: hippoHead(true) },
    hipposhut: { box: [64, 60, 8], floats: true, build: hippoHead(false) },
    hippojaw: { box: [60, 50, 6], floats: true, build: hippoJaw },
    boot: { box: [18, 24], build: flat((mould) => { mould.ball(made("felt", "#8a5a3c"), 0, 0, 0, 4.4, 6.6, 3); mould.ball(made("felt", "#5f3c28"), 0, 3.4, 1.4, 3.2, 2.4, 2.2); }) },
    mummy: { box: [40, 50, -4], floats: true, build: mummy },
    watcher: { box: [40, 22], floats: true, build: flat((mould) => [-1, 1].forEach((side) => { mould.ball(made("glow", "#ffd23f", 0.5), side * 7, 0, 0, 4.4, 3.4, 1.6); mould.ball(ink, side * 7, 0, 1.4, 1.3, 2.4, 0.8); })) },
    vine: { box: [24, 148, -64], floats: true, build: vine },
    monkey: { box: [66, 76, -14, 4], floats: true, build: monkey },
    ...Object.fromEntries(["#5cc3ff", "#ffc83a", "#ff8fbf"].flatMap((tone, each) => [0, 1, 2].map((phase) => [`wing${each}${phase}`, { box: [44, 36], floats: true, build: butterfly(tone, phase) }]))),
    ...Object.fromEntries(["#f2503f", "#ffc22e"].flatMap((tone, each) => [-1, 0, 1].map((flap) => [`parrot${each}${flap + 1}`, { box: [74, 62], floats: true, build: parrot(tone, flap) }]))),
    door: { box: [84, 84, 24], floats: true, build: doorSlab },
    sill: { box: [104, 50, 4], build: doorSill },
} as Record<string, { box: Box; build: Build; floats?: boolean }>;
const place = placing("temple", things);
const clipped = (context: Paint, corners: readonly (readonly [x: number, y: number, wide: number, high: number])[], paint: () => void): void => {
    context.save();
    context.beginPath();
    for (const corner of corners) context.rect(...corner);
    context.clip("evenodd");
    paint();
    context.restore();
};
const shaded = (context: Paint, x: number, y: number, wide: number, strength = 0.5): void => {
    context.save();
    context.globalAlpha *= strength;
    context.translate(x, y);
    context.scale(1, 0.42);
    drawGlow(context, 0, 0, wide, "#3c2c12");
    context.restore();
};

export const drawTempleDoor = (context: Paint, x: number, y: number, shut: number): boolean => {
    if (!hasToys()) return false;
    place(context, "sill", x, y + 9, { size: 0.82 });
    if (shut > 0.04) clipped(context, [[x - 40, y - 60, 80, 71]], () => place(context, "door", x, y + 10 + (1 - shut) * 44, { size: 0.82 }));
    return true;
};

export const templeLamps: readonly (readonly [x: number, y: number, radius: number])[] = [[1042, 382, 74], [1798, 838, 62], [350, 552, 50], [1142, 652, 66], [1618, 284, 56], [692, 232, 50], ...torches.map(([x, y, z]) => [x, y - 34 - z * 0.75, 62] as const)];

const pads = [[440, 470, 14, 1], [290, 470, 10, 0], [470, 505, 9, 0], [330, 790, 15, 0], [380, 755, 11, 1], [270, 760, 10, 0], [590, 590, 13, 1], [560, 640, 9, 0], [610, 740, 12, 0]] as const;
const waders = [[606, 556, 1, 1], [664, 588, -1, 0.9], [632, 640, 1, 0.62], [698, 664, -1, 1.1]] as const;

const water = (context: Paint, now: number): void => {
    flowing(context, now, [[560, 278], [508, 282], [476, 298]]);
    flowing(context, now, [[440, 356], [438, 376], [440, 400]]);
    flowing(context, now, [[356, 912], [342, 946], [318, 990]]);
    for (const [x, half, streaks, foot] of [[566, 27, 7, 252], [628, 11, 3, 249]] as const) {
        clipped(context, [[x - half - 6, 66, half * 2 + 12, foot - 62]], () => {
            for (let streak = 0; streak < streaks; streak++) {
                const down = (now / 900 + streak * 0.37) % 1;
                place(context, "streak", x + ((streak + 0.5) / streaks - 0.5) * half * 1.8, 54 + down ** 1.3 * (foot - 40), { strength: 0.8, high: 0.8 + down * 0.7 });
            }
        });
        for (let puff = 0; puff < 5; puff++) drawPuff(context, ["#ffffff", "#b8dcd6"], puff, x + (puff - 2) * half * 0.46, foot + 1 + Math.sin(now / 400 + puff) * 2.4, (half / 27) ** 0.5 * (19 + 4 * Math.sin(now / 330 + puff * 2)), 0.3 * Math.sin(now / 900 + puff));
    }
    for (const [x, y, size, blooms] of pads) place(context, blooms ? "padbloom" : "padplain", x + Math.sin(now / 1700 + x) * 3, y, { size: size / 13 });
};

const crocodile = (context: Paint, now: number): void => {
    const [x, y, age] = [309 + Math.sin(now / 5000) * 4, 692, now % 8000];
    const gapes = age < 6500 ? ease(clamp((age - 4700) / 1100, 0, 1)) : 0;
    const start = Math.sin(Math.PI * clamp((age - 6500) / 520, 0, 1)) * 24;
    place(context, gapes ? "croc" : "crocshut", x, y + Math.sin(now / 1100));
    place(context, now % 4200 > 160 ? "jaw" : "jawshut", x - 21, y - 2 + Math.sin(now / 1100), { turn: gapes * 0.6 });
    place(context, "duckling", x + 12, y - 11 - start + Math.sin(now / 1100), { turn: start ? Math.sin(now / 40) * 0.14 : 0 });
};

const birds = (context: Paint, now: number, stir: Stir): void => {
    waders.forEach(([x, y, faces, size], bird) => {
        const joy = stir.joy(x, y);
        const dips = joy || stir.since(x, y) < 3000 ? 0 : ease(clamp(Math.sin(now / 2100 + x * 2) * 3 - 1.4, 0, 1)) * 3;
        const [step, blend] = [Math.min(2, Math.floor(dips)), dips - Math.min(2, Math.floor(dips))];
        const look = { wide: faces, size };
        if (joy) return place(context, Math.sin(now / 70 + bird) > 0 ? `glad${bird}` : `wader${bird}0`, x, y - Math.abs(Math.sin(now / 170 + x)) * joy * 12, look);
        if (blend < 0.99) place(context, `wader${bird}${step}`, x, y, look);
        if (blend > 0.01) place(context, `wader${bird}${step + 1}`, x, y, { ...look, strength: blend });
    });
    for (const [each, x, y] of [[0, 925, 645], [1, 1600, 380], [2, 345, 386]] as const) place(context, `wing${each}${Math.floor(Math.abs(Math.sin(now / 130 + each)) * 2.99)}`, x + Math.sin(now / 1700 + each * 2) * 44, y + Math.sin(now / 1100 + each) * 20, { turn: Math.sin(now / 900 + each) * 0.4, size: 0.86 });
    for (const bird of [0, 1]) {
        const share = (now / 24000 + bird * 0.12) % 1;
        place(context, `parrot${bird}${Math.round(Math.sin(now / 110 + bird)) + 1}`, -60 + share * 2040, 110 + bird * 26 + Math.sin(share * 9) * 18, { turn: Math.cos(share * 9) * 0.1 });
    }
};

const flames = (context: Paint, now: number, stir: Stir): void => {
    for (const [x, y, z] of torches) {
        const beat = now / 90 + x;
        const [from, blend, foot] = [Math.floor(beat), beat % 1, y - 26 - z * 0.75];
        const size = 0.8 + stir.joy(x, y) * 0.5;
        drawGlow(context, x, foot - 8, 30 + Math.sin(now / 210 + x) * 3, "#ffa53a");
        place(context, `flame${from % 3}`, x, foot, { size });
        place(context, `flame${(from + 1) % 3}`, x, foot, { size, strength: blend });
    }
    drawGlow(context, 1142, 652, 28 + Math.sin(now / 190) * 3, "#ffa53a");
};

const watching = (context: Paint, now: number, stir: Stir): void => {
    for (const { at: [x, y], eyes, size, tilt, mouth } of idols) {
        const joy = stir.joy(x, y);
        const turn = stir.look ? Math.atan2(stir.look.y - eyes[1], stir.look.x - eyes[0]) : now / 2600 + x;
        const isShut = (now + x * 7) % 4700 < 150;
        context.save();
        context.translate(eyes[0], eyes[1]);
        context.rotate(tilt);
        for (const side of [-1, 1]) {
            if (joy) drawGlow(context, side * 11 * size, 0, 20 + 22 * joy, "#ffb52e");
            place(context, "eye", side * 11 * size, 0, { size, high: isShut ? 0.16 : 1 });
            if (joy) drawGlow(context, side * 11 * size, 0, 11 * size, "#ffe14d");
            if (!isShut) place(context, "pupil", side * 11 * size + Math.cos(turn - tilt) * 2.4 * size, Math.sin(turn - tilt) * 2.8 * size, { size });
        }
        if (joy) place(context, "mouth", 0, mouth * size, { size, high: 0.4 + Math.abs(Math.sin(now / 150)) * joy });
        context.restore();
    }
};

const lapFor = 6800;
const lapAt = (now: number) => 1 - Math.abs(1 - (2 * ((now + lapFor) % lapFor)) / lapFor);
export const chaseAt = (now: number) => {
    const spotAt = (share: number) => [1336 + share * 176, 704 - Math.sin((share * Math.PI) / 2) * 64] as const;
    const [run, roll] = [lapAt(now), lapAt(now - 640)];
    const [[x, y], [stoneX, stoneY]] = [spotAt(run), spotAt(roll)];
    return { x, y, way: now % lapFor < lapFor / 2 ? 1 : -1, up: Math.sin((Math.max(0, 1 - Math.abs(run - roll) / 0.13) * Math.PI) / 2) * 34, stoneX, stoneY, rolled: (roll * 190) / 13.5 };
};
const chase = (context: Paint, now: number): void => {
    const { x, y, way, up, stoneX, stoneY, rolled } = chaseAt(now);
    clipped(context, [[1290, 540, 280, 200], [1483, 612, 18.4, 15.4], [1486.5, 627.4, 12.6, 39]], () => {
        shaded(context, stoneX + 7, stoneY + 2, 22, 0.8);
        place(context, "boulder", stoneX, stoneY - 12, { turn: rolled });
        shaded(context, x + 4, y + 1, 13, 0.7 - up * 0.01);
        place(context, `run${Math.floor(((now / 364) % 1) * 6)}`, x, y - up, { wide: way });
    });
};

const bathing = (context: Paint, now: number): void => {
    const age = now % 12500;
    const up = ease(clamp((age - 900) / 700, 0, 1)) - ease(clamp((age - 9800) / 700, 0, 1));
    const lift = Math.sin(Math.PI * clamp((age - 5000) / 2200, 0, 1)) * 18;
    const [x, y, spread] = [1075 + Math.sin(now / 3300) * 24, 727, (now / 70) % 14];
    context.save();
    context.globalAlpha *= 0.5 * (1 - spread / 14);
    Object.assign(context, { strokeStyle: "#f4fff4", lineWidth: 2 });
    context.beginPath();
    context.ellipse(x, y, 19 + spread, 4 + spread * 0.3, 0, 0, Math.PI * 2);
    context.stroke();
    context.restore();
    if (up < 0.04) return [0, 0.5].forEach((bubble) => place(context, "pupil", x + bubble * 14 - 4, y - ((now / 700 + bubble) % 1) * 9, { size: 0.7, strength: 0.4 }));
    clipped(context, [[x - 50, y - 80, 100, 82]], () => {
        const sunk = y + (1 - up) * 34;
        if (lift > 1) place(context, "hippojaw", x, sunk);
        place(context, lift > 6 ? "hipposhut" : "hippo", x, sunk - lift);
    });
};

const sleepers = (context: Paint, now: number, stir: Stir): void => {
    for (const side of [-1, 1]) place(context, "boot", 1062 + side * 5.4, 671, { turn: side * (0.3 + Math.sin(now / 640 + side) * 0.16) });
    snore(context, 1074, 634, now);
    if (stir.joy(1448, 392) || now % 13000 < 4600) {
        for (const face of [0, 1, 2]) place(context, "mouth", 1448, 391 - face * 22.8, { size: 0.76, high: 0.4 + Math.max(0, Math.sin(now / 150 + face * 2)) * 0.8 });
        notes(context, 1448, 306, now, "#fff1cf");
    }
    drawGlow(context, 1042, 382, 24 + Math.sin(now / 600) * 5, "#ffa53a");
    drawGlow(context, 1798, 838, 30 + Math.sin(now / 700) * 5, "#ffb84a");
    const age = (now + 4000) % 11500;
    const out = ease(clamp(age / 800, 0, 1)) - ease(clamp((age - 4600) / 220, 0, 1));
    if (out) clipped(context, [[1782, 824, 31, 29]], () => place(context, "mummy", 1826 - out * 21, 842, { turn: -0.12 * out }));
    for (const [x, y, beat] of [[1640, 60, 0], [860, 1010, 2200], [1880, 640, 4100], [40, 560, 5600]] as const) if ((now + beat) % 7400 <= 3600 && (now + beat) % 1900 >= 130) place(context, "watcher", x, y);
};

export const templeLife = (context: Paint, now: number, stir: Stir): void => {
    water(context, now);
    crocodile(context, now);
    chase(context, now);
    bathing(context, now);
    sleepers(context, now, stir);
    watching(context, now, stir);
    flames(context, now, stir);
    birds(context, now, stir);
    const swing = Math.sin(now / 900) * (0.5 + stir.joy(1250, 140) * 0.3);
    place(context, "vine", 1250, 0, { turn: -swing });
    place(context, "monkey", 1250 + Math.sin(swing) * 120, 20 + Math.cos(swing) * 120, { turn: -swing * 0.3 });
    for (let fly = 0; fly < 22; fly++) {
        const [x, y] = [((fly * 331) % 1800) + 60 + Math.sin(now / 1900 + fly) * 30, (fly % 2 ? 110 : 890) + ((fly * 67) % 90) + Math.cos(now / 1500 + fly * 2) * 16];
        context.save();
        context.globalAlpha *= 0.4 + 0.4 * Math.sin(now / 420 + fly * 1.7);
        drawGlow(context, x, y, 7, "#ffec94");
        context.restore();
    }
};

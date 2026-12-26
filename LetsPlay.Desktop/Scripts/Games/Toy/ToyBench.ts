import { clamp } from "../Geometry.ts";
import { clay, gloss, mixed, sides } from "./Clay.ts";
import { colourOf } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { of, softly } from "./Outdoors.ts";
import { formed, luck, whole } from "./Props.ts";

const gilt: Skin = { kind: "metal", colour: "#c9943f" };
const steel: Skin = { kind: "metal", colour: "#a9b1ba" };
const beech = "#d3a873";
const bare: Skin = { kind: "wood", colour: beech, along: 2 };
const wool: Skin = { kind: "cotton", colour: "#e9e0cf" };

const halved = (mould: Mould, kind: Kind, ridges: readonly Flat[], round: number, paint: string): void => {
    const line = eased(ridges, round);
    const at = (down: number): Flat => {
        const place = clamp(down, 0, 1) * (line.length - 1);
        const from = Math.min(line.length - 2, Math.floor(place));
        return [line[from][0] + (line[from + 1][0] - line[from][0]) * (place - from), line[from][1] + (line[from + 1][1] - line[from][1]) * (place - from)];
    };
    const [painted, wood] = [paint, beech].map(colourOf);
    formed(mould, kind, 88, line.length, (across, down) => {
        const [reach, z] = at(down);
        return [Math.cos(across * whole) * reach, Math.sin(across * whole) * reach, z];
    }, (across, down) => {
        const [reach, z] = at(down);
        return Math.cos(across * whole) * reach > 7 * lumps(z / 14, 2, 5) ? painted : wood;
    });
};

export const nutcracker = (): Mould => model("bench nutcracker", (mould) => {
    const [ink, red, blue, skin, pencil] = ["#2c2830", "#b23a30", "#3a5a8c", "#e3a57c", "#7d6a5a"];
    mould.lathe({ kind: "wood", colour: beech }, 0, 0, 0, eased([[0, 0], [52, 0], [52, 13], [47, 20], [0, 20]], [0, 3, 3, 4, 0]), 48);
    mould.lathe(gloss("#3f6f5c"), 0, 0, 4, eased([[51, 0], [53, 0.6], [53, 6], [51, 7]], 0.8), 48);
    for (const side of sides) {
        const isPainted = side > 0;
        const boot: Skin = isPainted ? gloss(ink) : bare;
        mould.lathe(boot, side * 21, 0, 18, eased([[0, 0], [15, 0], [16, 34], [18, 40], [0, 40]], [0, 2, 2, 2, 0]), 28);
        mould.ball(boot, side * 21, 15, 26, 14, 20, 9);
        mould.lathe(isPainted ? clay(blue) : bare, side * 21, 0, 58, eased([[0, 0], [15, 0], [17, 34], [17, 74], [0, 74]], [0, 1, 6, 1, 0]), 28);
        if (isPainted) mould.tube(gilt, [[side * 36, 5, 62], [side * 38, 6, 128]], 2.2, 7);
        const sleeve: Skin = isPainted ? clay(red) : bare;
        mould.tube(sleeve, [[side * 50, 0, 214], [side * 60, 2, 188], [side * 60, 6, 150], [side * 56, 10, 132]], (share) => 14 - 2.5 * share, 16);
        mould.ball(isPainted ? gilt : bare, side * 51, 0, 214, 17, 16, 11);
        mould.lathe(isPainted ? gilt : bare, side * 56.6, 9, 128, eased([[0, 0], [13, 0], [13, 7], [0, 7]], 2), 22);
        mould.ball(isPainted ? clay(skin) : bare, side * 56, 11, 118, 11.5, 11, 12);
    }
    halved(mould, "clay", [[0, 126], [45, 126], [42, 150], [40, 158], [46, 200], [44, 218], [30, 228], [0, 228]], 6, red);
    halved(mould, "enamel", [[42, 152], [45.6, 153], [45.6, 164], [42, 165]], 1.5, ink);
    mould.within(moved(0, 44, 158), () => mould.box(gilt, 0, 0, -8, 18, 5, 16, 2));
    for (const z of [178, 193, 208]) {
        mould.ball(gilt, 12, 43, z, 4.4, 3, 4.4);
        mould.tube(gilt, [[14, 43.6, z], [27, 38, z + 1], [33, 32.5, z + 2]], 1.6, 6);
        mould.tube(clay(pencil), Array.from({ length: 13 }, (_, step): Vec => [-13 + Math.cos((step / 12) * whole) * 4, 43.4, z + Math.sin((step / 12) * whole) * 4]), 0.8, 5);
    }
    halved(mould, "clay", [[0, 224], [30, 226], [35, 242], [35, 286], [32, 296], [0, 296]], 5, skin);
    mould.box(gloss("#7e2c26"), 0, 28, 236, 34, 16, 26, 3);
    mould.box(gloss("#efe6d2"), 0, 34, 250, 30, 8, 9, 2);
    mould.box(gloss("#efe6d2"), 0, 35, 238, 30, 8, 9, 2);
    for (const x of [-9, -3, 3, 9]) mould.box(clay("#8f7f6c"), x, 38.6, 238, 0.9, 1.2, 21, 0.2);
    mould.blob(wool, 3, 32, 226, 19, 9, 15, 0.3, 4, 1.8, 20);
    for (const side of sides) {
        mould.tube(side > 0 ? wool : bare, [[side * 1, 38, 264], [side * 9, 39.6, 267], [side * 17, 35, 264], [side * 21, 30, 270]], (share) => 4.6 * (1 - share) + 1, 10);
        if (side > 0) for (const [z, reach] of [[250, 12], [266, 11], [238, 11]]) mould.blob(wool, side * 33, 6, z, 8, 14, reach, 0.3, z, 1.8, 16);
    }
    mould.ball(gloss("#efe6d2"), 13, 33, 280, 6.4, 3.4, 5.6);
    mould.ball(gloss(ink), 13, 35.4, 279.6, 3, 1.8, 3.4);
    mould.tube(clay(ink), [[6, 34.6, 288], [13, 34, 291.5], [20, 30, 289]], 1.7, 7);
    mould.tube(clay(pencil), Array.from({ length: 15 }, (_, step): Vec => [-13 + Math.cos((step / 14) * whole) * 6, 33.6 - Math.abs(Math.cos((step / 14) * whole)), 280 + Math.sin((step / 14) * whole) * 5.4]), 0.9, 5);
    mould.lathe(clay("#d98a6c"), 0, 33, 270, eased([[0, 0], [5.6, 0], [4, 10], [0, 12]], 2), 16);
    halved(mould, "enamel", [[0, 292], [40, 292], [40, 299], [36, 301], [39, 352], [35, 358], [0, 360]], 2.6, ink);
    halved(mould, "enamel", [[37, 299], [40.6, 300], [40.6, 308], [37, 309]], 1.4, "#d5a03c");
    mould.within(moved(12, 38, 330), () => mould.ball(gilt, 0, 0, 0, 8, 3.4, 9));
    mould.tube(gloss("#c9483c"), [[26, 30, 352], [30, 32, 366], [27, 28, 384]], (share) => 6.5 * (1 - share) ** 0.6 + 1, 12);
});

export const pinned = Array.from({ length: 74 }, (_, pin) => ({ along: Math.floor(luck(pin, 1.7) * 19) * 9 - 81, turn: (pin * 2.39996) % whole }));
export const boxDrum = (): Mould => model("bench drum", (mould) => mould.within(placed(moved(0, 0, 44), spun(Math.PI / 2, 1)), () => {
    mould.lathe(gilt, 0, 0, -92, eased([[0, 0], [33, 0], [33, 184], [0, 184]], 2), 48);
    for (const [z, reach, high] of [[-99, 39, 9], [90, 39, 5], [97, 43, 7]] as const) mould.lathe(gilt, 0, 0, z, eased([[0, 0], [reach, 0], [reach, high], [0, high]], 1.6), 48);
    for (const z of [-111, 104]) mould.lathe(steel, 0, 0, z, eased([[0, 0], [6, 0], [6, 12], [0, 12]], 1), 16);
}));
export const drumBed = (): Mould => model("bench drum bed", (mould) => {
    mould.slab(gilt, [softly([[-132, -56], [132, -56], [132, 78], [-132, 78]], 14)], 0, 9, 3);
    for (const [x, y] of [[-118, -43], [118, -43], [-118, 64], [118, 64]]) {
        mould.lathe(steel, x, y, 8, eased([[0, 0], [8, 0], [6, 4.6], [0, 5]], 1.6), 20);
        mould.within(placed(moved(x, y, 12.6), spun(x + y)), () => mould.box(clay("#4e545e"), 0, 0, 0, 12, 2.2, 0.8, 0.3));
    }
    for (const side of sides) mould.box(gilt, side * 110, -8, 8, 10, 26, 44, 3);
    mould.box(steel, 0, 60, 8, 196, 26, 15, 2);
    for (const x of [-70, 0, 70]) mould.lathe(gilt, x, 64, 22, eased([[0, 0], [8, 0], [6, 5], [0, 5.6]], 1.6), 20);
    for (let tooth = 0; tooth < 19; tooth++) mould.box(steel, tooth * 9 - 81, 41 - tooth * 0.24, 20, 6.2, 22 + tooth * 0.5, 3, 0.8);
});

export const benchLamp = (): Mould => model("bench lamp", (mould) => {
    const inside: Skin = { kind: "glow", colour: "#ffe2a6", glow: 0.62 };
    mould.tube(gilt, [[-44, -30, 64], [-90, -58, 92], [-170, -110, 104], [-280, -180, 70]], 8, 14);
    mould.ball(gilt, -66, -44, 78, 16);
    mould.within(placed(spun(0.66), spun(-1.56, 1)), () => {
        mould.lathe(inside, 0, 0, -44, eased([[104, 0], [88, 16], [52, 62], [22, 84]], [0, 14, 14, 0]), 56);
        mould.lathe(gilt, 0, 0, -46, eased([[104, 0], [109, 1], [108, 8], [92, 22], [58, 70], [30, 92], [26, 112], [14, 118], [0, 120]], [0, 1.6, 3, 16, 16, 8, 4, 3, 0]), 56);
        mould.ball({ kind: "glow", colour: "#fff4d6", glow: 1 }, 0, 0, -26, 27);
        mould.lathe(gilt, 0, 0, 72, eased([[0, 0], [9, 0], [9, 10], [0, 13]], 3), 18);
        mould.tube({ kind: "metal", colour: "#e8c27a" }, Array.from({ length: 49 }, (_, step): Vec => [Math.cos((step / 48) * whole) * 107, Math.sin((step / 48) * whole) * 107, -42]), 3.4, 8);
    });
});

export const brushTin = (): Mould => model("bench brushes", (mould) => {
    for (const [at, [x, y, side, front, high, handle, wet]] of ([[-24, -16, -44, -20, 170, "#b5473a", "#e0a63a"], [-4, -26, -10, -34, 196, "#d3a873", "#3f7fae"], [20, -20, 26, -26, 180, "#3f6f8c", "#c9503f"], [30, 2, 58, 4, 160, "#d9a640", "#5f9a58"], [-30, 10, -60, 14, 150, "#6f8f5a", "#efe2c6"], [4, 16, 12, 34, 166, "#7d4a34", "#8a5a96"]] as const).entries()) {
        const spot = (share: number): Vec => [x + side * share, y + front * share, 40 + high * share];
        mould.tube(gloss(handle), [spot(0), spot(0.3), spot(0.62)], (share) => 5.4 - 1.4 * Math.abs(share - 0.5), 12);
        mould.tube(steel, [spot(0.62), spot(0.75)], 6.6, 12);
        mould.tube({ kind: "felt", colour: "#5d4230" }, [spot(0.74), spot(0.84)], 7.4 + (at % 2), 12);
        mould.tube(gloss(wet), [spot(0.82), spot(0.9), spot(1)], (share) => (8 + (at % 2)) * (1 - share ** 2) + 0.4, 12);
    }
    mould.lathe({ kind: "metal", colour: "#b9bfc6" }, 0, 0, 0, eased([[0, 0], [46, 0], [48, 4], [46, 9], [46, 34], [48, 37], [46, 40], [48, 44], [46, 48], [46, 90], [49, 94], [46, 97], [43, 96], [43, 60], [0, 60]], [0, 2, 2, 1, 1, 1.4, 1, 1.4, 1, 1, 1.6, 1, 1, 0, 0]), 48);
    mould.lathe(gloss("#4f8a93"), 0, 0, 78, [[0, 0, 0, 1], [43.4, 0, 0, 1]], 40);
    mould.lathe(clay("#c4684a"), 0, 0, 50, eased([[46.4, 0], [47.4, 1], [47.4, 38], [46.4, 39]], 0.6), 48);
    mould.within(moved(0, 47.6, 69), () => mould.ball(clay("#efe2c6"), 0, 0, 0, 17, 1.6, 13));
});

const curls = [[30, 2.4, 15, 0.52, 0], [26, 1.5, 21, 0.4, 0.5], [22, 3.2, 12, 0.6, 1.1], [34, 1.05, 27, 0.3, -0.4], [24, 0.6, 38, 0.2, 0.3]] as const;
export const shaving = (variant: number): Mould => model(`bench shaving ${variant % curls.length}`, (mould) => {
    const [wide, turns, reach, narrow, slip] = curls[variant % curls.length];
    mould.sheet({ kind: "wood", colour: "#ffffff", tint: 1 }, 46, 5, (along, side) => {
        const turn = along * turns * whole + 1.2;
        const away = reach * (1 - (1 - narrow) * along);
        return [Math.cos(turn) * away + along * reach * 0.6, (side - 0.5) * wide * (1 - 0.35 * Math.abs(along - 0.4)) + slip * along * wide, reach + Math.sin(turn) * away];
    });
});

export const blockPlane = (): Mould => model("bench plane", (mould) => {
    const [body, dark]: Skin[] = [{ kind: "wood", colour: "#b9783f" }, { kind: "wood", colour: "#7a4428" }];
    mould.slab(dark, [softly([[-104, -30], [96, -30], [108, 0], [96, 30], [-104, 30]], 12)], 0, 9, 2);
    mould.slab(body, [softly([[-102, -28], [94, -28], [106, 0], [94, 28], [-102, 28]], 12)], 9, 38, 6);
    mould.box(clay("#4a2f20"), 6, 0, 44, 46, 36, 5, 2);
    mould.within(placed(moved(-4, 0, 40), spun(-0.72, 1)), () => {
        mould.box(steel, 0, 0, -8, 6, 34, 78, 1.6);
        mould.box(dark, 8, 0, -4, 9, 32, 56, 4);
    });
    mould.tube(dark, [[70, 0, 44], [76, 0, 62], [66, 0, 82], [52, 0, 86]], (share) => 13 - 5 * share, 16);
    mould.tube(dark, [[-66, 0, 42], [-78, 0, 66], [-70, 0, 90], [-86, 0, 100]], (share) => 12 - 4 * share, 16);
    mould.within(placed(moved(24, -2, 60), sized(0.95)), () => mould.sheet({ kind: "wood", colour: "#ecd0a0" }, 50, 5, (along, side) => [Math.cos(along * 9 - 1.4) * (26 - 15 * along) + 6, (side - 0.5) * 30 + 26 * along, 12 + Math.sin(along * 9 - 1.4) * (26 - 15 * along)]));
});

export const windKey = (): Mould => model("bench key", (mould) => {
    mould.tube(gilt, [[0, 0, 0], [40, 0, 0]], 6.4, 14);
    mould.lathe(gilt, 40, 0, -7, eased([[0, 0], [10, 0], [10, 14], [0, 14]], 3), 20);
    for (const side of sides) mould.tube(gilt, Array.from({ length: 25 }, (_, step): Vec => [50 + 11 * Math.cos((step / 24) * whole), side * (21 + 15 * Math.sin((step / 24) * whole)), 0]), 5, 10);
});

export const woodenPart = (variant: number): Mould => model(`bench part ${variant % 5}`, (mould) => {
    const kind = variant % 5;
    if (kind === 0) {
        mould.lathe({ ...bare, along: 0 }, 0, 0, 0, eased([[7, 0], [24, 0], [24, 12], [7, 12], [7, 0]], [1, 3, 3, 1, 1]), 32);
        return mould.lathe({ kind: "wood", colour: mixed(beech, "#7a4428", 0.4) }, 0, 0, 11, eased([[14, 0], [18, 0], [18, 2], [14, 2]], 0.6), 32);
    }
    if (kind === 1) return mould.within(placed(moved(0, 0, 8), spun(Math.PI / 2, 1)), () => mould.lathe(bare, 0, 0, -40, eased([[0, 0], [8, 0], [8, 80], [0, 80]], 2), 18));
    if (kind === 2) return mould.ball(bare, 0, 0, 15, 15);
    if (kind === 3) {
        mould.lathe(bare, 0, 0, 0, eased([[0, 0], [17, 0], [20, 26], [12, 40], [0, 40]], [0, 2, 9, 5, 0]), 28);
        return mould.ball(bare, 0, 0, 50, 14);
    }
    mould.box({ ...bare, along: 0 }, 0, 0, 0, 34, 34, 30, 4);
});

export const brushFir = (shape: number, tone: string): Mould => model(`bench fir ${shape % 3} ${tone}`, (mould) => {
    const kind = shape % 3;
    const [tall, wide] = ([[44, 14], [36, 13], [54, 15]] as const)[kind];
    mould.lathe({ kind: "wood", colour: "#a9713f" }, 0, 0, 0, eased([[0, 0], [7, 0], [6, 4], [0, 5]], 1.2), 16);
    const [needle, frost] = [colourOf(tone), colourOf("#dbe6f6")];
    formed(mould, "foliage", 26, 16, (across, down) => {
        const reach = down > 0.97 ? 1 : wide * down ** 0.86 * (1 + 0.13 * Math.sin(across * whole * 8 + down * 19) + 0.2 * lumps(across * 5, down * 4, kind + 3));
        return [Math.cos(across * whole) * reach, Math.sin(across * whole) * reach, 6 + tall * (1 - down)];
    }, (across, down) => (down < 0.12 || lumps(Math.cos(across * whole) * 1.6 + 4, Math.sin(across * whole) * 1.6, down * 5 + kind) > 0.13 ? frost : needle));
});

const benchTones = { bare: beech, chips: ["#e3c28e", "#d8b179", "#ecd2a4", "#cfa468"] };
export const chipOf = (place: number): string => of(benchTones.chips, place);

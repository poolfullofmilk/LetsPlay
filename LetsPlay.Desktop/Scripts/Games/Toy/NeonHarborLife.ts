import { clamp, mix } from "../Geometry.ts";
import { beam, line, ring, shade } from "../Scenery.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { drawGlow, ease, phaseOf } from "../Theme.ts";
import type { BoardSpec, Stir } from "../TreasureTrail/Boards/Board.ts";
import { folk, fromHole, notes, placing, shy, splash } from "../TreasureTrail/Boards/Pieces.ts";
import type { Rider } from "../TreasureTrail/Boards/Tricks.ts";
import { cat } from "./Beasts.ts";
import { both, clay, cut, egg, eye, gloss, sculpt } from "./Clay.ts";
import type { Lump } from "./Clay.ts";
import { lightUp } from "./Light.ts";
import type { Mould, Skin, Vec } from "./Mould.ts";
import { moved, placed, sized, spun } from "./Mould.ts";
import { homes } from "./NeonHarborIsle.ts";
import { cabin, catArm, container, launch, luckyCat, metal, neon, paneOf, railCar, rounded, sign, tubed, wheelRim } from "./NeonHarborModels.ts";
import { ringOf, steel } from "./Outdoors.ts";
import { luck } from "./Props.ts";
import { drawPlume } from "./Smoke.ts";
import { duck } from "./Sweets.ts";
import type { Box, Build, Wanted } from "./Toys.ts";
import { hasToys } from "./Toys.ts";

const standing = (shape: (mould: Mould) => void, size = 1, way = 1): Build => (toys) => toys.upright(0, 0, 0, () => toys.loose.within(sized(size * way, size, size), () => shape(toys.loose)));
const tones = Object.values(neon);

const kaiju = (roars: boolean) => (mould: Mould): void => {
    const [skin, pale] = ["#3fae8a", "#b9ead0"];
    const jaw: Lump[] = roars ? [egg(25, 3, 87, 14, 11, 7, 3), egg(22, 5, 70, 12, 9, 5, 3), cut(egg(29, 8, 79, 13, 12, 5.4, 1))] : [egg(24, 3, 82, 15, 11, 10, 4)];
    sculpt(mould, clay(skin), 2.2, [egg(0, 0, 18, 27, 20, 40, 5), egg(2, 1, 58, 22, 17, 22, 6), egg(5, 2, 86, 21, 17, 17, 5), ...jaw, ...both((side) => [egg(side * 15, 12, 4, 12, 13, 12, 4)])], [{ skin: clay(pale), lumps: [egg(6, 20, 26, 15, 14, 34, 0)] }]);
    for (const rib of [6, 18, 30, 42]) mould.tube(clay("#8fd3b2"), Array.from({ length: 7 }, (_, step): Vec => [-4 + step * 3.6, 19.4 - Math.abs(step - 3.6) * 0.8 - rib * 0.06, rib - Math.sin((step / 6) * Math.PI) * 1.6]), 0.9, 5);
    eye(mould, 14, 17.6, 93, 5.2, 0.3, gloss("#fff6e2"));
    eye(mould, 16, 21, 93.4, 2.8, 0.3);
    mould.tube(clay("#2b7f64"), [[7, 17, 101], [20, 19, 97]], 1.9, 7);
    if (roars) mould.ball(tubed("#ffb0dc", 0.4), 26, 9, 78, 8, 6, 3.4);
    else mould.tube(clay("#2b7f64"), [[14, 14, 76], [26, 13, 77], [36, 9, 80]], 1.1, 6);
    for (const [x, z, reach] of [[-27, 24, 11], [-26, 43, 14], [-23, 63, 15], [-18, 83, 13], [-9, 100, 10]]) mould.within(placed(moved(x, -3, z), spun(0.78, 1)), () => mould.box(gloss("#8fe6e0"), 0, 0, -reach / 2, reach, 5, reach, 2));
};
const octopus = (mould: Mould): void => {
    const pink = gloss("#e8729c");
    for (let arm = 0; arm < 6; arm++) { const turn = (arm / 5) * Math.PI; mould.tube(pink, [[Math.cos(turn) * 4, 2 + Math.sin(turn) * 3, 6], [Math.cos(turn) * 9, 3 + Math.sin(turn) * 6, 1], [Math.cos(turn) * 13, 2 + Math.sin(turn) * 7, 3]], (share) => 2.6 - 1.4 * share, 8); }
    mould.blob(pink, 0, 0, 14, 9.4, 8.6, 10, 0.05, 2, 1.2, 24);
    for (const side of [-1, 1]) { mould.ball(gloss("#fff6f2"), side * 3.6, 6.4, 15, 3, 2.4, 3.2); mould.ball(gloss("#2b2040"), side * 3.4, 8.4, 15.2, 1.6, 1.2, 1.8); }
};
const drone = (arm: number, tint: string) => (mould: Mould): void => {
    mould.box(gloss(tint), 0, 0, -3, arm * 0.9, 9, 6.4, 2.6);
    for (const side of [-1, 1]) for (const y of [-6, 6]) { mould.tube(steel, [[0, 0, 1], [side * arm, y, 2]], 1.3, 6); mould.tube(metal("#5d5890"), ringOf(6.6, 4, 22).map(([x, along, z]): Vec => [side * arm + x, y + along, z]), 0.8, 6); mould.within(placed(moved(side * arm, y, 4), spun(side + y)), () => mould.box(metal("#a9a4d4"), 0, 0, 0, 12, 1.8, 1, 0.4)); }
    mould.ball(gloss("#2b2547"), 0, 4.6, 0, 2.4, 1.6, 2);
};
const bat = (flap: number) => (mould: Mould): void => {
    const coat: Skin = { kind: "felt", colour: "#4b3f78" };
    mould.ball(coat, 0, 0, 0, 4.4, 5.4, 4);
    for (const side of [-1, 1]) {
        mould.ball(coat, side * 2, -5, 1, 1.6, 2.4, 1.4);
        mould.sheet(coat, 9, 4, (across, down) => [side * across * 15, -3 - Math.sin(across * 3.1) * 3 + flap * across * across * 7 + down * (7 - across * 3 + Math.abs(Math.sin(across * 9.4)) * 2), Math.sin(across * 3) * 2], side);
        mould.ball(tubed("#ffe27a", 0.4), side * 1.6, -1.6, 4, 0.9);
    }
};
const koi = (mould: Mould): void => {
    mould.blob(gloss("#e8743a"), 0, 0, 0, 13, 6, 5, 0.05, 2, 1.2, 22);
    for (const [x, y, reach] of [[3, -1.6, 4], [-6, 1, 3]]) mould.ball(gloss("#f6e8dc"), x, y, 3, reach, reach * 0.8, 2.4);
    for (const side of [-1, 1]) { mould.within(spun(side * 0.6 + Math.PI), () => mould.ball(gloss("#f0a070"), 14, 0, 0, 7, 2.8, 1.4)); mould.ball(gloss("#f0a070"), 2, side * 6, 1, 4, 2.6, 1.2); }
    mould.ball(gloss("#2b2040"), 9, -1.6, 4, 1.4);
};
const wisp = (mould: Mould): void => {
    for (const [colour, size, up] of [["#3f9fe0", 1, 0], ["#a8e4ff", 0.6, 4]] as const) {
        mould.ball(tubed(colour, 0.16), 0, 0, up, 9 * size, 9 * size, 6 * size);
        mould.tube(tubed(colour, 0.16), [[0, -3, up], [-1.6, -10 * size, up], [2.4, -18 * size, up]], (share) => (7 - 6 * share) * size, 10);
    }
    for (const side of [-1, 1]) mould.ball(gloss("#232045"), side * 2.8, 0, 9, 1.4, 2.2, 1);
};

type Shape = (mould: Mould) => void;
const airy = (wide: number, high: number, shape: Shape): Omit<Wanted, "key"> => ({ box: [wide, high], floats: true, build: (toys) => toys.facing(0, 0, 0, () => shape(toys.loose)) });
const stood = (box: Box, shape: Shape, size = 1, floats = false, way = 1): Omit<Wanted, "key"> => ({ box, floats, build: standing(shape, size, way) });
const things: Record<string, Omit<Wanted, "key">> = {
    ...Object.fromEntries((["head", "car", "open"] as const).map((kind) => [kind, stood([80, 44, 14], (mould) => railCar(mould, kind))])),
    headback: stood([80, 44, 14], (mould) => railCar(mould, "head"), 1, false, -1),
    ...Object.fromEntries(tones.map((tone, index) => [`cabin${index}`, airy(34, 40, (mould) => cabin(mould, tone))])),
    ...Object.fromEntries([-1, 0.2, 1.3].map((flap, index) => [`bat${index}`, airy(44, 36, bat(flap))])),
    ...Object.fromEntries(([[12, "#aeb2d8"], [16, "#e0b060"], [10, "#84c8bc"]] as const).map(([arm, tint], index) => [`drone${index}`, stood([68, 40], drone(arm, tint), 1, true)])),
    ...Object.fromEntries(Array.from({ length: 24 }, (_, step) => [`duck${step}`, { box: [66, 46, 8, 4], build: (toys) => toys.put(duck(), 0, 0, { size: 0.86, turn: (step * Math.PI) / 12 }) } satisfies Omit<Wanted, "key">])),
    rim: airy(172, 172, (mould) => wheelRim(mould, 70, 10)),
    hub: airy(30, 30, (mould) => { mould.ball(gloss("#d8448c"), 0, 0, 0, 9, 9, 5); mould.ball(tubed("#fff0cf", 0.4), 0, 0, 4, 4.4, 4.4, 2.4); }),
    cat: stood([136, 168, 26, 0], (mould) => luckyCat(mould, false), 1, true),
    gladcat: stood([136, 168, 26, 0], (mould) => luckyCat(mould, true), 1, true),
    paw: airy(44, 116, catArm),
    coin: airy(18, 18, (mould) => { mould.slab(metal("#f0b43c"), [rounded(10, 13, 4.9)], -1, 2.4, 0.9); mould.box(metal("#c98a24"), 0, 0, 1, 2, 6, 1, 0.4); }),
    redboat: stood([172, 112, 4, 16], (mould) => launch(mould, false, "#b8444c"), 0.86),
    violetboat: stood([200, 126, 4, 18], (mould) => launch(mould, false, "#7a62c0"), 1.05),
    grandboat: stood([236, 160, 6, 22], (mould) => launch(mould, true, "#c04450"), 1.2),
    koi: airy(56, 34, koi),
    load: { box: [44, 34, 6], floats: true, build: (toys) => toys.put(container(), 0, 0, { size: 0.55, tint: "#e8b04a" }) },
    octopus: stood([44, 42, 8], octopus, 0.94, true),
    kaiju: stood([110, 124, 30, 4], kaiju(false), 1, true),
    roar: stood([110, 124, 30, 4], kaiju(true), 1, true),
    claw: airy(40, 40, (mould) => { mould.tube(clay("#38a07e"), [[0, 0, 0], [8, 1, 2], [14, 6, 3]], 4, 10); for (const claw of [-1, 0, 1]) mould.ball(clay("#f4ecdf"), 16 + (claw ? 0 : 1.4), 8 + claw * 2.8, 4, 1.8); }),
    hand: airy(12, 30, (mould) => mould.tube(gloss("#2a2048"), [[0, 1.6, 0], [0, -9, 0]], (share) => 1.6 - 0.6 * share, 7)),
    wisp: airy(36, 48, wisp),
    roofcat: { box: [52, 64, 6], floats: true, build: (toys) => toys.put(cat(2), 0, 0, { size: 0.94, turn: 1.15 }) },
    parcel: stood([32, 32], (mould) => { mould.box({ kind: "paper", colour: "#d09a5c" }, 0, 0, -6, 15, 12, 12, 1.4); mould.box({ kind: "cloth", colour: "#f4e4c4" }, 0, 0, -6.3, 3, 12.6, 12.7, 0.5); }, 1, true),
    lit: airy(16, 18, (mould) => mould.slab(tubed("#e6b878", 0.3), [rounded(6.6, 7.4, 1.4)], 0, 1, 0.4)),
    unlit: airy(16, 18, (mould) => mould.slab({ kind: "glass", colour: "#3a3a72" }, [rounded(7, 7.8, 1.4)], 0, 1, 0.4)),
    deadsign: { box: [70, 70], floats: true, build: (toys) => toys.facing(0, 0, 0, () => toys.copy(sign("ghost", false), sized(1.1), "#6b5f8d")) },
};
const place = placing("neon", things);

const rail = 109;
const open = [[696, 774, 106], [780, 791, 106], [791, 1594, 60], [1594, 1605, 106], [1611, 1689, 106], [1695, 1706, 106], [1706, 1920, 60]] as const;
const lapFor = 22500;
let missed = -1;
export const drawMonorail = (context: Paint, rider: Rider | null, quiet: number, now: number): boolean => {
    if (!hasToys()) return false;
    for (const x of [735, 1650]) drawGlow(context, x, 72, 64, neon.pink);
    const front = 480 + ((now % lapFor) / 15000) * 1740;
    const lap = Math.floor(now / lapFor);
    if (quiet === 1) missed = lap;
    const seen = missed === lap ? 0 : 1 - quiet;
    const [way, by] = [rider?.back ? -1 : 1, rider?.by ?? 0];
    const at = rider ? rider.x + way * rider.past * 420 : 0;
    context.save();
    context.beginPath();
    for (const [from, to, top] of open) context.rect(from, top, to - from, 132 - top);
    context.clip();
    if (seen && front < 2220) for (let car = 3; car >= 0; car--) if (front - car * 62 > 696) place(context, car ? "car" : "head", front - 27 - car * 62, rail, { strength: seen, mirrors: front - car * 62 > 760 });
    if (by) for (const car of [-1, 0, 1]) place(context, car === 1 ? (way < 0 ? "headback" : "head") : car ? "car" : "open", at + way * car * 66, rail + 1, { size: 1.14, strength: by });
    context.restore();
    if (by) for (let spark = 0; spark < 6; spark++) drawGlow(context, at - way * (108 + spark * 14), rail + 1 + Math.sin(now / 40 + spark) * 4, (9 - spark) * by, neon.gold);
    const shines = clamp((front - 740) / 60, 0, 1) * seen;
    if (!shines || front >= 2220) return true;
    context.save();
    context.globalAlpha *= shines;
    drawGlow(context, front + 6, rail - 11, 50, neon.gold);
    context.restore();
    lightUp(context, [front + 16, rail - 11, 12], 460, neon.gold, 3 * shines, [0.08, 0.4]);
    return true;
};

const dim = { blue: "#14507c", violet: "#3d2f80", pink: "#7c2456", gold: "#80511a", mint: "#186650", red: "#7c2a2a", warm: "#7a4a18" };
export const harborLamps: BoardSpec["lamps"] = ([[505, 340, 60, "blue"], [590, 330, 70, "violet"], [474, 300, 36, "mint"], [772, 340, 48, "warm"], [826, 360, 74, "pink"], [884, 332, 38, "warm"], [1058, 396, 50, "warm"], [1128, 356, 74, "gold"], [1184, 396, 50, "mint"], [1222, 306, 38, "warm"], [1393, 352, 60, "red"], [1455, 350, 54, "pink"], [1515, 338, 54, "violet"], [1578, 334, 54, "gold"], [1638, 332, 54, "warm"], [1702, 326, 50, "warm"], [1070, 646, 62, "blue"], [918, 694, 40, "warm"], [996, 628, 70, "warm"], [1092, 864, 48, "warm"], [1262, 850, 64, "red"], [1180, 850, 110, "gold"], [1310, 590, 70, "pink"], [1590, 538, 120, "violet"], [1512, 790, 80, "red"], [1594, 800, 66, "warm"], [60, 164, 120, "gold"], [735, 90, 60, "pink"], [1650, 90, 60, "pink"], [1000, 834, 70, "warm"], [1884, 210, 56, "warm"], [1880, 440, 50, "warm"], [1890, 540, 60, "warm"], [1894, 800, 46, "warm"], [1876, 970, 56, "warm"], [470, 380, 40, "warm"], [76, 760, 60, "warm"]] as const).map(([x, y, radius, tone]) => [x, y, radius, dim[tone]] as const);

const signs: readonly (readonly [x: number, y: number, tone: keyof typeof neon, size: number])[] = [[500, 296, "blue", 1], [598, 262, "violet", 1.2], [822, 312, "pink", 1], [1128, 300, "gold", 1.15], [1196, 372, "mint", 1], [1450, 250, "pink", 1], [1580, 262, "gold", 1.2], [1074, 600, "blue", 1], [1262, 806, "red", 1.25], [1120, 838, "mint", 1]];
const switched = homes.flatMap(([x, foot, , , front], home) => [0, 1, 2].map((pick) => {
    const { rows, across } = paneOf(front, 0, 0);
    const pane = paneOf(front, Math.floor(luck(home, pick) * Math.max(1, rows - 1)), Math.floor(((pick + luck(pick, home)) / 3) * across));
    return [x + pane.x, foot - (pane.up + pane.high / 2) * 0.6, pane.wide / 6.6, (pane.high * 0.6) / 7.4, foot] as const;
})).filter(([x, y, , , foot]) => !signs.some(([atX, atY]) => Math.hypot(atX - x, atY - y) < 32) && !homes.some(([atX, front, , , [wide, high, deep]]) => front > foot && Math.abs(atX - x) < wide / 2 + 8 && y > front - high * 0.6 - deep * 0.8 - 14 && y < front + 4));
const strings: readonly (readonly [from: Spot, to: Spot, tones: readonly string[]])[] = [[[1078, 786], [1196, 790], [neon.red, neon.gold]], [[1196, 790], [1300, 818], [neon.gold, neon.red]], [[1490, 832], [1600, 836], [neon.red, neon.gold]], [[516, 360], [622, 352], [neon.pink, neon.blue]]];

export const craneAt = (now: number) => {
    const [x, y, age] = [452, 600, now % 16500];
    const eased = (from: number, takes: number) => ease(clamp((age - from) / takes, 0, 1));
    const [raised, out, dunk] = [eased(300, 1300) - eased(13600, 1400), eased(1600, 2000) - eased(11200, 2300), eased(4000, 1300) - eased(7000, 1500)];
    return { x, y, age, dunk, boom: x - 1 - out * 43, left: x - 1 - out * 43 + Math.sin(now / 480) * 2.6 * raised, top: y - 40 - raised * 18 + dunk * 50, leaps: clamp((age - 10200) / 800, 0, 1) };
};
const hauling = (context: Paint, now: number): void => {
    const { x, y, age, dunk, boom, left, top, leaps } = craneAt(now);
    line(context, "#8d8ab8", 1.6, [[boom, y - 80], [left, top]]);
    if (dunk > 0.75) ring(context, "rgba(190, 222, 255, 0.6)", 2, left, y + 8, 17 + ((now / 90) % 12), 5 + ((now / 90) % 12) * 0.35);
    place(context, "load", left, top + 13);
    if (age >= 6000 && leaps < 1) place(context, "octopus", left + (x - 76 - left) * leaps, top + 3 + (y + 10 - top) * leaps - Math.sin(leaps * Math.PI) * 30, { turn: Math.sin(now / 620) * 0.09 + leaps * 0.5, high: ease(clamp((age - 5900) / 420, 0, 1)) });
    else splash(context, "#bfd4ff", x - 76, y + 10, (age - 11000) / 700);
};

export const kaijuAt = (now: number, stir: Stir) => {
    const [x, y, age] = [462, 104, (now + 14000) % 27000];
    const reach = ease(clamp((age - 3900) / 350, 0, 1)) * ease(clamp((6400 - age) / 300, 0, 1));
    const far: Spot = [x + 36 + (92 + Math.sin(now / 500) * 16) * reach, y - 46 - 76 * reach];
    return { x, y, up: ease(clamp(age / 1500, 0, 1)) - ease(clamp((age - 10500) / 1500, 0, 1)), spread: (now / 75) % 18, charge: age < 6400 ? clamp((age - 2600) / 1300, 0, 1) : 0, roars: age > 3900 && age < 6400, reach, far, waves: stir.joy(x, y) > 0 || (age > 7300 && age < 9600) };
};
const beast = (context: Paint, now: number, stir: Stir): void => {
    const { x, y, up, spread, charge, roars, reach, far, waves } = kaijuAt(now, stir);
    if (up < 0.02) return;
    ring(context, `rgba(190, 222, 255, ${0.6 * (1 - spread / 18)})`, 2.4, x + 2, y + 4, 34 + spread, 10 + spread * 0.35);
    if (roars) for (const [tone, narrow, wide] of [[neon.pink, 5, 34], [neon.blue, 2, 14]] as const) beam(context, tone, 1.5, [x + 32, y - 46], far, narrow, wide * reach);
    fromHole(context, x, y, 38, () => {
        const foot = y + 10 + (1 - up) * 92;
        place(context, roars ? "roar" : "kaiju", x, foot, { turn: Math.sin(now / 1300) * 0.02 });
        for (const [index, [alongX, high]] of [[-28, 15], [-27, 26], [-24, 38], [-18, 50]].entries()) if (charge > index / 4) drawGlow(context, x + alongX, foot - high, 22, neon.blue);
        for (const [alongX, beat] of [[-11, 0], [13, 1.6]]) place(context, "claw", x + alongX, foot - 30, { turn: waves ? -1.1 + Math.sin(now / 110 + beat) * 0.35 : 0.3 });
    });
};

const fortune = (context: Paint, now: number, joy: number): void => {
    const [x, y] = [1180, 886];
    drawGlow(context, x, y - 36, 96 + 8 * Math.sin(now / 800), neon.gold);
    shade(context, x + 9, y - 2, 62, 25, 0, 0.42);
    place(context, joy ? "gladcat" : "cat", x, y - 26);
    place(context, "paw", x + 27, y - 40, { turn: 0.12 + Math.sin(phaseOf("harbor paw", 1 / (joy ? 85 : 420), now)) * 0.3 });
    if (joy) for (let coin = 0; coin < 6; coin++) {
        const flown = (now / 900 + coin / 6) % 1;
        const side = coin % 2 ? 1 : -1;
        place(context, "coin", x + side * (18 + coin * 5 * flown), y - 74 - Math.sin(flown * 2.6) * 44, { strength: (1 - flown) * Math.min(1, joy * 3), wide: Math.abs(Math.cos(now / 120 + coin)) * 0.9 + 0.1 });
    }
};

const napper = (context: Paint, x: number, roof: number, now: number, gone: number): void => {
    const naps = now % 9000;
    const hides = Math.max(gone, ease(clamp((naps - 6600) / 260, 0, 1)) - ease(clamp((naps - 8500) / 400, 0, 1)));
    if (hides > 0.98) return;
    place(context, "roofcat", x, roof + 5, { turn: Math.sin(now / 900) * 0.04, high: 1 - hides, wide: 1 - 0.3 * hides });
    if (now % 1900 > 130 && !hides) for (const [eyeX, eyeY] of [[0.5, -1], [7, -3]]) drawGlow(context, x + eyeX, roof + eyeY, 4, neon.mint);
};

export const routes: readonly (readonly [from: Spot, to: Spot])[] = [[[1088, 323], [1732, 334]], [[660, 962], [1376, 990]], [[1612, 826], [1412, 238]]];

export const harborLife = (context: Paint, now: number, stir: Stir): void => {
    for (const [index, [x, y, wide, high]] of switched.entries()) place(context, Math.floor(now / 6100 + index * 0.618) % 3 > 0 ? "lit" : "unlit", x, y, { wide, high });
    const out = now % 5200 < 420;
    if (out) place(context, "deadsign", 598, 262);
    for (const [x, y, tone, size] of signs) if (!out || x !== 598) drawGlow(context, x, y, (44 + Math.sin(now / 700 + x) * 6) * size, neon[tone]);
    beast(context, now, stir);
    const { x: hubX, y: hubY } = { x: 1590, y: 538 };
    drawGlow(context, hubX, hubY, 104, neon.violet);
    place(context, "rim", hubX, hubY, { turn: now / 9000 });
    for (let car = 0; car < 10; car++) place(context, `cabin${car % 6}`, hubX + Math.cos(now / 9000 + (car * Math.PI) / 5) * 70, hubY + 7 + Math.sin(now / 9000 + (car * Math.PI) / 5) * 70, { turn: Math.sin(now / 700 + car * 1.7) * 0.05 });
    place(context, "hub", hubX, hubY);
    for (const [[fromX, fromY], [toX, toY], colours] of strings) for (let bulb = 1; bulb < 7; bulb++) drawGlow(context, mix(fromX, toX, bulb / 7), mix(fromY, toY, bulb / 7) + Math.sin((bulb / 7) * Math.PI) * 12 + 5, 15 + 7 * Math.sin(now / 600 + bulb * 2.1), colours[bulb % 2]);
    fortune(context, now, stir.joy(1180, 850));
    context.save();
    context.globalAlpha *= 0.5;
    for (const angle of [now / 1700, now / 1700 + Math.PI]) {
        const reach = 150 + Math.abs(Math.cos(angle)) * 90;
        beam(context, neon.gold, 1.2, [60, 164], [60 + Math.cos(angle) * reach, 164 + Math.sin(angle) * 34], 6, 44);
        lightUp(context, [60 + Math.cos(angle) * 40, 164 + Math.sin(angle) * 6, 50], 660, neon.gold, 4 * Math.abs(Math.cos(angle)), [Math.atan2(Math.sin(angle) * 34, Math.cos(angle) * reach), 0.24]);
    }
    context.restore();
    drawGlow(context, 60, 164, 60, neon.gold);
    place(context, "redboat", 250, 434 + Math.sin(now / 1000) * 2, { turn: Math.sin(now / 1300) * 0.02 });
    const bob = Math.sin(now / 900) * 2.4;
    drawGlow(context, 700, 692, 84, neon.gold);
    place(context, "grandboat", 700, 716 + bob, { turn: Math.sin(now / 1500) * 0.016 });
    drawPlume(context, "#c9c2ec", 744, 662 + bob, now, 0.4, { strong: 0.9 });
    drawPlume(context, "#c9c2ec", 1286, 782, now + 900, 0.35, { strong: 0.9 });
    drawPlume(context, "#c9c2ec", 1098, 822, now + 2100, 0.25, { strong: 0.9 });
    const sail = (now / 64000) % 1;
    place(context, "violetboat", sail * 900 - 120, 1074 + Math.sin(now / 1100) * 1.5, { strength: Math.min(1, (1 - sail) * 8) });
    for (let each = 2; each >= 0; each--) {
        const swum = now / 5200 - each * 0.34;
        const [along, aside, size] = [Math.cos(swum) * 62, Math.sin(swum) * 9, each ? 0.44 : 0.7];
        const [x, y] = [620 + along * 0.89 + aside * 0.45, 794 - along * 0.45 + aside * 0.89];
        ring(context, "rgba(190, 222, 255, 0.35)", 1.6, x, y + 4 * size, 20 * size, 6 * size);
        place(context, `duck${(Math.round(Math.atan2(Math.sin(swum) * 28 + Math.cos(swum) * 8, Math.cos(swum) * 4 - Math.sin(swum) * 55) / (Math.PI / 12)) + 24) % 24}`, x, y + 4 * size + Math.sin(now / 420 + each) * 0.8, { size });
    }
    const leapt = (now % 5800) / 1220;
    splash(context, "#bfd4ff", 330, 690, (now % 5800) / 620);
    splash(context, "#bfd4ff", 406, 690, ((now % 5800) - 1130) / 620);
    if (leapt < 1) place(context, "koi", 330 + leapt * 76, 690 - Math.sin(leapt * Math.PI) * 44, { turn: (leapt - 0.5) * 1.9 });
    hauling(context, now);
    const spunFor = phaseOf("harbor clock", stir.joy(996, 628) > 0 ? 41 : 1, now);
    for (const [pace, size] of [[60000, 1], [720000, 0.7]]) place(context, "hand", 996, 628, { turn: (spunFor / pace) * Math.PI * 2, size });
    const joy = stir.joy(1530, 780);
    for (let each = 0; each < 3; each++) {
        const turn = now / 1900 + (each * Math.PI * 2) / 3;
        const [x, y] = [1530 + Math.cos(turn) * 46, 780 + Math.sin(turn) * 12 - Math.sin(now / 700 + each * 2) * 4 - joy * 16];
        drawGlow(context, x, y, 38, neon.blue);
        place(context, "wisp", x, y, { size: 0.7 + each * 0.14, turn: Math.sin(turn) * 0.3 + Math.sin(now / 210 + each * 2) * 0.09, high: 1 + 0.08 * Math.sin(now / 160 + each) });
    }
    const sings = now % 9000 < 4200;
    for (const [x, y, coat, hat] of [[800, 422, neon.gold, neon.violet], [850, 420, neon.mint, neon.red]] as const) folk(context, x, y, coat, hat, now, Math.max(stir.joy(824, 404), sings ? 0.35 : 0));
    if (sings) notes(context, 825, 284, now, neon.pink);
    const walked = Math.abs(((now / 7000) % 2) - 1);
    folk(context, 871 + walked * 26, 386 + walked * 74 - Math.abs(Math.sin(now / 140)) * 2, neon.blue, "#fff1cf", now, stir.joy(884, 420));
    for (const [each, [pace, size]] of ([[2100, 0.8], [2600, 0.6], [1800, 1]] as const).entries()) {
        const angle = now / pace + each * 2;
        const beat = Math.sin(now / 90 + each);
        place(context, beat > 0.4 ? "bat2" : beat > -0.4 ? "bat1" : "bat0", 996 + Math.cos(angle) * (40 + each * 12), 566 + Math.sin(angle * 1.4) * 14 + each * 5, { size, turn: Math.cos(angle * 1.4) * 0.2 });
    }
    for (const [x, y] of [[568, 252], [1520, 234]]) napper(context, x, y, now + x * 3, shy(stir.since(x, y)));
    for (const [each, [from, to]] of routes.entries()) {
        const flight = (now / 34000 + each * 0.31) % 1;
        const share = ease(clamp(((flight * 2) % 1) * 1.15 - 0.075, 0, 1));
        const gone = flight > 0.5 ? 1 - share : share;
        const [x, y] = [mix(from[0], to[0], gone), mix(from[1], to[1], gone) + Math.sin(now / 800 + each) * 4];
        if (flight <= 0.5) place(context, "parcel", x, y + 13, { size: [0.9, 1.2, 0.72][each], strength: Math.min(1, flight * 80, (0.5 - flight) * 80) });
        place(context, `drone${each}`, x, y, { turn: Math.sin(now / 640 + each) * 0.05 });
        drawGlow(context, x, y + 5, 9, now % 900 < 450 ? neon.red : neon.mint);
    }
    for (const [x, y] of [[590, 237], [1393, 210], [93, 721], [476, 509], [1700, 225], [1890, 475]]) if ((now + x * 7) % 2400 < 900) drawGlow(context, x, y, 16, neon.red);
};

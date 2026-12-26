import type { TargetKind } from "../../MiniGames/TargetRush.ts";
import { shade } from "../../Scenery.ts";
import { glintAt } from "../../Toon.ts";
import { blowUp } from "../Blaze.ts";
import { bone, clay, cut, egg, limb, sculpt, sides } from "../Clay.ts";
import type { Legs, Look } from "../Folk.ts";
import { person } from "../Folk.ts";
import type { Place, Sky } from "../Front.ts";
import { flagToy, flatToy, Front, showToy, splined, standing } from "../Front.ts";
import { bulb, duckStall, ghostCart, gondola, helterSkelter, litTent, railRide, rideTones, rollerCar, stallDuck, stallWave, swingCrown, swingPodium, swingSeat, swingTurns, tentLine, ticketBooth, wheelLegs, wheelRim, woodenCoaster } from "../Funfair.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { church, house, model, oak } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { gasLamp, ringOf, shine, streetCart } from "../Outdoors.ts";
import { archway, facade, formed, ink, iron, luck, whole } from "../Props.ts";
import { kiosk } from "../Shores.ts";
import { drawPoof } from "../Smoke.ts";
import { duck } from "../Sweets.ts";
import type { Wanted } from "../Toys.ts";
import { inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const night: Sky = { bands: ["#0e1536", "#161f4c", "#2c326c", "#51457d", "#86567c"], haze: "#443f78", reach: 3900, sun: ["#e8c48f", "#a45d78", 0.55], stars: 64, mood: { lamp: [-0.5, 0.42, 0.75], tint: [0.55, 0.58, 0.92], dome: [0.28, 0.3, 0.52], front: 1.5, contrast: 1.1, richness: 1.12, exposure: 1.05 } };
export const fair = new Front({ foot: 1000, horizon: 690, sky: night, sun: [986, 470, 92], seed: 41 });

const seen = (px: number, row: number, size: number, spot: Vec): Flat => fair.seen(px, row, size, spot);
const said = (tone: Vec): string => `rgb(${tone.map((part) => Math.round(Math.min(1, part) * 255)).join(", ")})`;

const shines = ([[165, 905, 120, 130, "#86b56c", 0.6], [440, 822, 120, 200, "#e59a52", 0.75], [692, 962, 60, 110, "#ffb45c", 0.8], [1085, 884, 140, 170, "#f3a651", 0.85], [1392, 902, 90, 150, "#ee7f95", 0.75], [1735, 1002, 180, 90, "#ffb04f", 0.9], [1490, 842, 60, 220, "#8f7fc4", 0.4], [986, 730, 50, 300, "#dc9a78", 0.5], [1838, 862, 60, 120, "#e8873f", 0.7], [858, 846, 24, 170, "#ffc36e", 0.8], [1218, 816, 20, 190, "#ffc36e", 0.8], [1568, 908, 26, 120, "#ffc36e", 0.8]] as const).map(([px, row, half, long, colour, strength]) => ({ px, row, half, long, tone: colourOf(colour), strength }));
const [nearStone, farStone] = ["#232849", "#39355f"].map(colourOf);
const wetAt = (x: number, away: number, power = 1): Vec => {
    const grown = (2600 + away) / 2600;
    const [px, row] = [960 + (x - 960) / grown, fair.eye + fair.high / grown];
    return shines.reduce((tone, { px: middle, row: from, half, long, tone: lit, strength }) => (row < from ? tone : blend(tone, lit, Math.min(1, power * strength * Math.exp(-(((px - middle) / (half * (1 + (row - from) / 300))) ** 2) - (row - from) / long)))), blend(nearStone, farStone, smooth(0, 2600, away)));
};
const sett = (variant: number): Mould => model(`target sett ${variant}`, (mould) => mould.box({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, -21, [40, 36, 42][variant], [51, 54, 47][variant], 27, 8));

const wheel = { x: 1490, y: 492, radius: 250, foot: 838, turnFor: 70000 };
const tent = { x: 440, row: 814 };
const stall = { x: 1735, row: 1002 };
const face = { x: 165, row: 905, size: 2 };
const swing = { x: 1085, row: 882, high: 282, reach: 124, out: 208, seats: 9 };

const hill = { row: 752 };
const rails = splined(([[540, 676], [620, 642], [700, 566], [780, 474], [836, 426], [882, 412], [928, 442], [982, 544], [1032, 616], [1078, 606], [1122, 550], [1166, 524], [1212, 552], [1258, 624], [1304, 672], [1360, 680]] as const).map(([px, row]): Vec => [px - 960, 0, hill.row - row]), 10);
const ride = railRide(rails, 90);

const gable = ([[-84, 150, -44, 200, 5], [-44, 200, -12, 176, 3], [-12, 176, 34, 214, 5], [34, 214, 98, 148, 7]] as const).flatMap(([fromX, fromZ, toX, toZ, count]) => Array.from({ length: count }, (_, light): Vec => [fromX + ((toX - fromX) * (light + 0.5)) / count, -11, fromZ + ((toZ - fromZ) * (light + 0.5)) / count - 5]));
const grin = (): Mould => model("target grin", (mould) => {
    const violet: Skin = { kind: "painted", colour: "#43305f" };
    facade(mould, 0, -30, 0, () => mould.slab(violet, [[[-92, 4], [-84, -150], [-104, -146], [-44, -200], [-12, -176], [34, -214], [98, -148], [82, -150], [92, 4]]], -14, 16, 2));
    for (const [x, z, wide, turn] of [[-62, 144, 15, 0.12], [36, 172, 17, -0.1]] as const) facade(mould, x, -27, z, () => mould.within(spun(turn), () => { mould.slab(violet, [archway(wide + 7, wide * 1.7 + 6)], 0, 4, 1); mould.slab(shine(true, "#e8ac48", 0.2), [archway(wide, wide * 1.7)], 3, 2, 0.4); }));
    mould.within(moved(0, -6, 0), () => facade(mould, 0, 0, 0, () => mould.slab({ kind: "glow", colour: "#5a1c30", glow: 0.12 }, [archway(86, 82)], 0, 3, 1)));
    mould.within(moved(0, 0, 14), () => {
        sculpt(mould, clay("#6b9a75"), 2.8, [egg(0, -12, 92, 66, 34, 50), egg(0, -6, 44, 77, 36, 62), ...sides.flatMap((side) => [egg(side * 55, 18, 76, 20, 17, 16), bone([side * 13, 27, 119], [side * 54, 20, 133], 9, 6), ...limb([[side * 62, -8, 98], [side * 88, -12, 116], [side * 102, -14, 140]], 15, 2)]), egg(0, 36, 88, 14, 15, 12), ...limb([[-60, 22, 66], [-30, 31, 57], [0, 33, 54], [30, 31, 57], [60, 22, 66]], 7.5), cut(egg(0, 24, 6, 53, 46, 48, 4))]);
        for (const side of sides) {
            mould.ball(clay("#33254a"), side * 30, 20, 105, 19, 9, 16);
            mould.ball(shine(true, "#ffce58", 0.2), side * 30, 24, 104, 14.5, 9, 12.5);
            mould.ball(ink, side * 27, 32, 101, 4, 3, 8);
            mould.tube(clay("#3a2a55"), [[side * 11, 34, 119], [side * 30, 33, 129], [side * 54, 25, 140]], (share) => 6 - 2 * share, 8);
            mould.within(placed(moved(side * 34, -8, 134), spun(side * 0.3, 1)), () => mould.lathe({ kind: "enamel", colour: "#c9b78f" }, 0, 0, 0, eased([[0, 0], [9, 0], [6, 16], [0, 30]], [0, 2, 6, 0]), 14));
        }
        for (let tooth = 0; tooth < 8; tooth++) { const along = (tooth - 3.5) / 3.5; mould.within(placed(moved(along * 45, 28 - along * along * 6, 54 - along * along * 9), spun(along * 0.16, 1)), () => mould.box({ kind: "enamel", colour: "#ddd0ac" }, 0, 0, tooth % 3 === 1 ? -15 : -11, 11.4, 7, tooth % 3 === 1 ? 19 : 15, 3)); }
    });
    for (const [light, spot] of gable.entries()) mould.ball(bulb(light), ...spot, 2.7);
});

const guests: readonly Look[] = [
    { legs: "walk", arms: "rest", wears: "trousers", shirt: "#8a5a50", trousers: "#3f4a6d", head: "beanie", hat: "#b98a4a" },
    { build: 0, legs: "walk", arms: "wave", wears: "dress", shirt: "#a8763f", head: "pigtails", hair: "#6b4630" },
    { build: 2, legs: "walk", arms: "rest", wears: "trousers", shirt: "#4f7672", trousers: "#4a3d55", head: "flat", hat: "#6d5a4a" },
    { legs: "walk", arms: "carry", wears: "dress", shirt: "#7d5d8c", head: "bun", hair: "#4a3229" },
];
const carWay: Flat[] = splined([[640, 966, 0], [520, 972, 0], [400, 966, 0], [290, 950, 0], [214, 924, 0], [178, 898, 0], [167, 872, 0]], 6).map(([px, row]) => [px, row]);

export const layFair = (place: Place): void => {
    const { toys } = place;
    for (const [tone, px, row, wide, away] of [["#2b2c57", 330, 604, 1300, 5600], ["#302e5c", 1290, 596, 1150, 5200], ["#35325f", 1800, 612, 900, 4300], ["#38345f", 700, 650, 900, 4100]] as const) place.hill(tone, px, row, wide, away);
    place.ground({ kind: "stone", colour: "#30355e" }, { rough: 0, toneAt: (x, away) => said(blend(wetAt(x, away), [0.07, 0.08, 0.17], 0.36 * (1 - smooth(1300, 1900, away)))) });
    for (let line = 0; line < 38; line++) {
        const away = -330 + line * 58;
        const reach = Math.ceil((1000 * (2600 + away)) / 2600 / 44);
        for (let stone = -reach; stone <= reach; stone++) {
            const seed = line * 71 + stone + 40;
            const x = 960 + (stone + (line % 2) * 0.5) * 44;
            const share = 0.88 + 0.24 * luck(seed, 2);
            toys.copy(sett(seed % 3), placed(moved(x + 5 * luck(seed, 1), -away + 6 * luck(seed, 3), 2.4 * luck(seed, 4)), spun(0.12 * (luck(seed, 5) - 0.5))), said(wetAt(x, away, 0.5 + luck(seed, 6)).map((part) => part * share) as [number, number, number]));
        }
    }
    for (const [lamp_, { px, row, half, long, tone }] of shines.entries()) for (let glint = 0; glint < 15; glint++) {
        const at = row + 8 + long * 1.1 * luck(lamp_, glint) ** 1.3;
        const { x, y, grown } = place.at(px + (luck(lamp_ + 20, glint) - 0.5) * half * 1.3, at);
        toys.loose.ball({ kind: "glow", colour: said(blend(tone, [1, 0.93, 0.8], 0.2)), glow: 0.12 }, x, y, 8, (6 + 12 * luck(lamp_ + 40, glint)) * grown, 5 * grown, 1);
    }
    for (const [px, row, size] of [[1064, 512, 1], [716, 566, 0.8], [1420, 588, 1.2]] as const) for (const [along, up, wide, high] of [[-74, 3, 84, 8], [0, -3, 66, 13], [70, 4, 96, 8], [26, -8, 34, 11]] as const) place.flat(() => toys.loose.blob({ kind: "cotton", colour: "#70507c" }, px + along * size, row + up * size, 0, wide * size, high * size, 8, 0.14, px + along, 2.2, 36), 3550);
    for (const [px, row, size, seed] of [[352, 712, 0.9, 1], [706, 716, 1.05, 2], [842, 718, 1.1, 7], [1052, 712, 0.9, 4], [1258, 712, 0.94, 11], [1322, 706, 1.04, 6], [1392, 712, 0.86, 8], [1455, 698, 1, 13], [1532, 706, 0.9, 10], [1588, 684, 0.92, 9], [1640, 700, 1.06, 12], [1692, 676, 0.8, 3], [1716, 704, 0.9, 14], [1752, 682, 0.92, 15], [1802, 664, 0.76, 5], [1893, 676, 0.9, 16], [1928, 700, 1, 19], [18, 714, 1, 17], [300, 716, 1, 18]] as const) place.put(house(seed, true), px, row, { size, tint: ["#6d6592", "#7d6f92", "#5f6a94", "#8a7488"][seed % 4], other: ["#4a3a66", "#3a4370", "#5a4468"][seed % 3], turn: 0.3 * (luck(seed, 1) - 0.5) });
    place.put(church(true), 1196, 714, { size: 1.35, tint: "#77709a", other: "#3f4274", turn: 0.5 });
    for (const [px, row, size, seed] of [[628, 738, 1.5, 1], [1424, 742, 1.3, 2], [1664, 746, 1.5, 3], [1886, 742, 1.6, 0], [1284, 734, 1, 1], [20, 760, 2, 3]] as const) place.put(oak(seed), px, row, { size, tint: "#3b5f5c", turn: seed });

    place.put(woodenCoaster(rails), 960, hill.row);
    const shed = place.at(1362, 756);
    toys.loose.within(placed(moved(shed.x, shed.y, shed.z), sized(shed.grown)), () => {
        toys.loose.box({ kind: "wood", colour: "#5f5277" }, 0, 0, 0, 116, 60, 84, 2);
        for (const [y, turn] of [[-17, -0.42], [17, 0.42]]) toys.loose.within(placed(moved(0, y, 88), spun(-turn, 0)), () => toys.loose.box({ kind: "painted", colour: "#8a4a55" }, 0, 0, -3, 130, 44, 6, 2));
        for (const x of [-34, 0, 34]) toys.loose.box(shine(true, "#ffbe70", 0.4), x, 30, 34, 17, 3, 22, 1);
        for (let light = 0; light < 9; light++) toys.loose.ball(bulb(light, 0.5), -58 + light * 14.5, 37, 78, 2.4);
    });
    place.put(litTent(), tent.x, tent.row);
    place.put(helterSkelter(), 1838, 862, { size: 1.12 });

    place.put(wheelLegs(wheel.foot - wheel.y), wheel.x, wheel.foot);
    place.put(swingPodium(), swing.x, swing.row);
    place.put(grin(), face.x, face.row, { size: face.size });
    const path = carWay.map(([px, row]) => place.at(px, row));
    for (const side of sides) toys.loose.tube(iron, path.map(({ x, y }, at): Vec => { const [from, to] = [path[Math.max(0, at - 1)], path[Math.min(path.length - 1, at + 1)]]; const long = Math.hypot(to.x - from.x, to.y - from.y); return [x + (side * 15 * (to.y - from.y)) / long, y - (side * 15 * (to.x - from.x)) / long, 13]; }), 3, 7);
    for (let tie = 1; tie < path.length - 1; tie += 2) toys.loose.within(placed(moved(path[tie].x, path[tie].y, 3), spun(Math.atan2(path[tie + 1].y - path[tie - 1].y, path[tie + 1].x - path[tie - 1].x))), () => toys.loose.box({ kind: "wood", colour: "#6a4a3f" }, 0, 0, 0, 13, 58, 7, 2));

    place.put(ticketBooth(), 692, 958, { size: 1.06 });
    place.put(kiosk(0), 1392, 902, { size: 1.42, tint: "#a5647c", other: "#b7727f" });
    place.put(streetCart(0), 1258, 962, { size: 1.5, tint: "#8f3f3c", other: "#b98a3e", turn: -0.25 });
    place.put(duckStall(), stall.x, stall.row, { tint: "#a4453a" });
    place.put(duck(), stall.x, stall.row, { size: 1.9, z: 306, turn: -0.35 });
    for (const [px, row, size] of [[858, 846, 2.1], [1568, 908, 2.5], [1218, 816, 1.9]] as const) place.put(gasLamp(), px, row, { size });
    for (const [spots, away, sag] of [[[[640, 700], [858, 716], [1218, 696]], 900, 30], [[[1218, 696], [1568, 748]], 800, 36]] as const) place.strung("bulbs", spots, away, { sag, size: 0.8, tones: ["#ffd58e", "#ffbe6c"] });
    for (const [look, px, row, turn, rest] of [[0, 672, 988, 2.9, { arms: "reach" }], [1, 722, 996, 3.5, { arms: "hips" }], [2, 1552, 986, 3.4, { arms: "reach" }], [3, 1478, 962, 2.8, { arms: "clap" }], [2, 1334, 968, -2, { arms: "rest" }]] as const) place.put(person({ ...guests[look], legs: "stand", ...rest }), px, row, { size: 1.6 * (0.9 + 0.1 * look), turn });

    for (const [px, row, up, out, reach, colour, power] of [
        [face.x, face.row, 40, 120, 300, "#b8ff8c", 1.9], [face.x, face.row, 60, 20, 150, "#ff6a4c", 2.4], [tent.x, tent.row, 70, 330, 360, "#ffb35e", 2.4], [tent.x + 170, tent.row, 180, 300, 280, "#ffb35e", 1.2],
        [stall.x, stall.row, 226, 20, 260, "#ffc277", 2.6], [stall.x, stall.row, 150, 190, 320, "#ffb866", 1.9], [1392, 902, 90, 110, 240, "#ff9fb0", 2], [692, 958, 90, 100, 200, "#ffbe70", 1.8],
        [1258, 962, 100, 70, 190, "#ffc277", 1.8], [swing.x, swing.row, 60, 140, 360, "#ffbd70", 2], [1838, 862, 140, 130, 280, "#ffa65c", 1.9], [wheel.x, wheel.foot, 40, 110, 280, "#e0a8ff", 1.4],
        [858, 846, 120, 14, 220, "#ffc983", 1.9], [1568, 908, 140, 14, 220, "#ffc983", 1.9], [1218, 816, 110, 14, 220, "#ffc983", 1.9],
    ] as const) { const { x, y, grown } = place.at(px, row); toys.light([x, y + out * grown, up * grown], reach * grown, colour, power); }
};

const rim = wheelRim(wheel.radius);
const before: readonly (readonly Flat[])[] = [
    [[1546, 860], [1546, 758], [1553, 752], [1537, 694], [1702, 690], [1702, 676], [1696, 658], [1702, 659], [1718, 669], [1735, 665], [1733, 653], [1739, 643], [1750, 638], [1790, 638], [1790, 860]],
    [[1384, 815], [1372, 784], [1364, 777], [1361, 767], [1366, 757], [1373, 751], [1373, 741], [1386, 728], [1386, 725], [1396, 725], [1396, 728], [1408, 740], [1409, 752], [1418, 759], [1421, 769], [1417, 779], [1410, 784], [1400, 815]],
];
const wheelToy = (context: Paint, now: number): void => {
    context.save();
    context.beginPath();
    context.rect(1190, 180, 600, 680);
    for (const loop of before) {
        for (const [at, spot] of loop.entries()) at ? context.lineTo(...spot) : context.moveTo(...spot);
        context.closePath();
    }
    context.clip("evenodd");
    const turned = ((now % wheel.turnFor) / wheel.turnFor) * 12;
    const ahead = turned - 2 * Math.round(turned / 2);
    showToy(context, rim, wheel.x, wheel.y, { turn: (ahead / 12) * whole });
    if (ahead > 0.8) {
        context.globalAlpha = smooth(0.8, 1, ahead);
        showToy(context, rim, wheel.x, wheel.y, { turn: ((ahead - 2) / 12) * whole });
        context.globalAlpha = 1;
    }
    for (let cabin = 0; cabin < 12; cabin++) {
        const turn = ((turned + cabin) / 12) * whole;
        showToy(context, gondola(cabin % 4), wheel.x + Math.cos(turn) * wheel.radius, wheel.y + Math.sin(turn) * wheel.radius, { turn: 0.05 * Math.sin(now / 900 + cabin * 1.7), others: () => rideTones.map((_, tone) => gondola(tone)) });
    }
    context.restore();
};

const crown = swingCrown(swing.high, swing.reach);
const swingToys = (context: Paint, now: number): void => {
    const { x, row, high, reach, out, seats } = swing;
    const [hubX, hubY] = seen(x, row, 1, [0, 0, high + 20]);
    const flight = 0.92 + 0.08 * Math.sin(now / 4200);
    const others = () => Array.from({ length: swingTurns * 2 }, (_, place) => swingSeat(place % swingTurns, Math.floor(place / swingTurns)));
    const show = (isNear: boolean) => {
        for (let each = 0; each < seats; each++) {
            const turn = now / 1500 + (each / seats) * whole;
            const [across, near] = [Math.cos(turn), Math.sin(turn)];
            if (near > 0 !== isNear) continue;
            const step = Math.round((turn / whole) * swingTurns) % swingTurns;
            showToy(context, swingSeat(step, each % 2), hubX + across * (reach - 6), hubY + near * 8, { turn: -Math.atan2((out - reach) * flight * across, 92), size: 0.93 + 0.07 * near, others });
        }
    };
    show(false);
    showToy(context, crown, ...seen(x, row, 1, [0, 0, 18]));
    show(true);
};

const cars = [0, 1, 2, 3, 4].map(rollerCar);
const roof = Array.from({ length: 11 }, (_, step): Flat => { const [out, up] = tentLine(step / 10); return seen(tent.x, tent.row, 1, [out, 0, up]); });
const trainToy = (context: Paint, now: number): void => {
    const time = (now / 1000) % ride.whole;
    context.save();
    context.beginPath();
    for (const [x, y] of [[tent.x, 300], ...roof, [roof[10][0], 800], [1304, 800], [1304, 300]] as const) context.lineTo(x, y);
    context.clip();
    for (let each = cars.length - 1; each >= 0; each--) {
        const [back, front] = [-9, 9].map((axle) => ride.at(time, (2 - each) * 36 + axle));
        if (back && front) showToy(context, cars[each], 960 + (back[0] + front[0]) / 2, hill.row - (back[1] + front[1]) / 2, { turn: Math.atan2(back[1] - front[1], front[0] - back[0]), others: () => cars });
    }
    context.restore();
};

const cartToy = (context: Paint, now: number): void => {
    const share = ((now / 1000) % 12) / 5.4 - 0.13;
    if (share >= 1) return;
    const along = share * (carWay.length - 1.001);
    const at = Math.max(0, Math.floor(along));
    const [from, to] = [carWay[at], carWay[at + 1]];
    const [px, row] = [from[0] + (to[0] - from[0]) * (along - at), from[1] + (to[1] - from[1]) * (along - at)];
    const grownAt = (at: number) => fair.high / (at - fair.eye);
    const way = Math.atan2(2600 * (grownAt(from[1]) - grownAt(to[1])), (to[0] - 960) * grownAt(to[1]) - (from[0] - 960) * grownAt(from[1]));
    const step = Math.max(0, Math.min(8, Math.round(((way < 0 ? way + whole : way) - Math.PI) / (Math.PI / 16))));
    const inside = Math.max(0, (902 - row) / 30);
    context.save();
    context.beginPath();
    if (inside > 0) {
        const [x, y] = seen(face.x, face.row, face.size, [0, 22, 20]);
        context.ellipse(x, y, 106, 92, 0, 0, whole);
    } else context.rect(0, 700, 640, 380);
    context.clip();
    context.globalAlpha = Math.max(0, 1 - inside);
    shade(context, px, row, (62 - 3.5 * step) / grownAt(row), 13 / grownAt(row), 0, Math.max(0, Math.min(0.5, (640 - px) / 160)));
    showToy(context, ghostCart(step), px, row - 4, { size: 1.1 / grownAt(row), others: () => Array.from({ length: 9 }, (_, turn) => ghostCart(turn)) });
    context.restore();
};

const ducksToy = (context: Paint, now: number): void => {
    context.save();
    context.beginPath();
    context.rect(stall.x - 166, 760, 332, 160);
    context.clip();
    for (const line of [0, 1]) {
        const way = line ? 1 : -1;
        const [, y] = seen(stall.x, stall.row, 1, [0, line ? 10 : -20, line ? 104 : 138]);
        for (let each = 0; each < 6; each++) {
            const along = ((((now / 1000) * way * (line ? 34 : 26) + each * 66) % 396) + 396) % 396 - 198;
            const beat = (now / 1000 + each * 2.7 + line * 5) % 11;
            const down = beat < 1.4 ? Math.min(1, beat * 7, (1.4 - beat) * 3) : 0;
            showToy(context, stallDuck(way), stall.x + along, y - 12 + down * 26 + 2.4 * Math.sin(now / 260 + each * 2), { turn: way * down * 1.2, others: () => [stallDuck(-1), stallDuck(1)] });
        }
        showToy(context, stallWave(line), stall.x, y + 4, { others: () => [stallWave(0), stallWave(1)] });
    }
    context.restore();
};

const stroller = (look: number, way: number, legs: Legs): Wanted => ({ key: `target stroller ${look} ${way} ${legs}`, box: [44, 76, 33], floats: true, build: standing((toys) => toys.put(person({ ...guests[look], legs }), 0, 0, { size: 1.5, z: 0, turn: way * -1.15 }), 0.12) });
const walkers = guests.flatMap((_, look) => [-1, 1].flatMap((way) => (["walk", "step"] as const).map((legs) => stroller(look, way, legs))));
const strollers = (context: Paint, now: number, walks: readonly (readonly [look: number, row: number, left: number, right: number])[]): void => {
    for (const [look, row, left, right] of walks) {
        const share = (((now / 1000) * (19 + look * 3)) / (right - left) + look * 0.37) % 2;
        const [way, size, step] = [share < 1 ? 1 : -1, (row - fair.eye) / fair.high, Math.sin(now / 150 + look * 2)];
        const x = left + (right - left) * (share < 1 ? share : 2 - share);
        shade(context, x, row, 20 * size, 6 * size, 0, 0.5);
        showToy(context, stroller(look, way, step > 0 ? "walk" : "step"), x, row - Math.abs(step) * 3 * size, { size, turn: step * 0.035, others: () => walkers });
    }
};

const chase = [
    ...Array.from({ length: 17 }, (_, light): Flat => seen(stall.x, stall.row, 1, [-184 + light * 23, 92, 254])),
    ...gable.map((spot) => seen(face.x, face.row, face.size, spot)),
    ...Array.from({ length: 11 }, (_, light): Flat => seen(tent.x, tent.row, 1, [Math.cos((light / 26) * Math.PI) * 246, Math.sin((light / 26) * Math.PI) * 197, 140])),
];
const chaseToy = (context: Paint, now: number): void => {
    for (const [place, [x, y]] of chase.entries()) {
        const lit = (place + now / 260) % 3;
        if (lit >= 2) continue;
        context.globalAlpha = Math.sin((lit / 2) * Math.PI);
        glintAt(context, "#fff0c4", 0, x, y, 0.55);
    }
    context.globalAlpha = 1;
};
export const drawFairLife = (context: Paint, now: number): void => {
    keepToys(context, targets, 1, true);
    inMood(fair.mood, () => {
        keepToys(context, shells, 1, true);
        flagToy(context, "#a4453a", tent.x + 2, tent.row - 408, now, { wide: 62, high: 30, drop: 8 });
        trainToy(context, now);
        wheelToy(context, now);
        strollers(context, now, [[0, 806, 880, 1190]]);
        swingToys(context, now);
        strollers(context, now, [[3, 868, 480, 610], [2, 914, 780, 1160], [1, 998, 800, 1180]]);
        cartToy(context, now);
        ducksToy(context, now);
        chaseToy(context, now);
    });
};

const reaches: { [kind in TargetKind]: number } = { big: 84, medium: 64, small: 46, gold: 54, bomb: 50 };
const blues = { big: "#a5c9ff", medium: "#74a8fa", small: "#4386f0", gold: "#f3a21b" };
const tail = (mould: Mould, skin: Skin, reach: number): void => {
    mould.tube({ kind: "clay", colour: "#cfd6e8" }, splined([[0, reach * 1.08, 0], [reach * 0.13, reach * 1.36, 0], [-reach * 0.1, reach * 1.66, 0], [reach * 0.06, reach * 1.96, 0]], 6), 1.4, 6);
    mould.within(placed(moved(0, reach * 0.97, 0), spun(-Math.PI / 2, 0)), () => mould.lathe(skin, 0, 0, -reach * 0.14, eased([[0, 0], [reach * 0.15, 0], [reach * 0.07, reach * 0.09], [0, reach * 0.2]], 1.2), 16));
};
const targetToyOf = (kind: TargetKind): Wanted => {
    const reach = reaches[kind];
    if (kind === "bomb") return flatToy("target bomb", [reach * 2.6, reach * 2.6], (mould) => {
        const [body, red]: Skin[] = [{ kind: "enamel", colour: "#34303c" }, { kind: "enamel", colour: "#f0465a", glow: 0.3 }];
        mould.tube(red, ringOf(reach * 0.925, 0, 72), reach * 0.075, 9);
        mould.ball(body, 0, 0, 0, reach * 0.88, reach * 0.88, reach * 0.6);
        mould.within(placed(moved(reach * 0.6, -reach * 0.66, 0), spun(0.74)), () => mould.box({ kind: "metal", colour: "#7d8289" }, 0, 0, -reach * 0.16, reach * 0.46, reach * 0.3, reach * 0.32, 3));
        mould.ball(red, 0, -reach * 0.1, reach * 0.46, reach * 0.41, reach * 0.36, reach * 0.2);
        mould.box(red, 0, reach * 0.26, reach * 0.36, reach * 0.44, reach * 0.32, reach * 0.24, 4);
        for (const side of sides) {
            mould.ball(ink, side * reach * 0.16, -reach * 0.07, reach * 0.64, reach * 0.115, reach * 0.135, reach * 0.05);
            mould.box(ink, side * reach * 0.075, reach * 0.32, reach * 0.5, reach * 0.045, reach * 0.2, reach * 0.12, 0.6);
        }
    });
    const skin: Skin = { kind: "enamel", colour: blues[kind] };
    const [base, light, deep] = [colourOf(blues[kind]), blend(colourOf(blues[kind]), [1, 1, 1], 0.3), blend(colourOf(blues[kind]), colourOf(kind === "gold" ? "#a8501c" : "#1f3f9c"), 0.5)];
    return flatToy(`target ${kind}`, [reach * 2.3, reach * 3.3, -reach * 0.5], (mould) => {
        tail(mould, skin, reach);
        formed(mould, "enamel", 72, 37, (around, down) => { const [turn, rise] = [around * whole, (0.5 - down) * Math.PI]; return [Math.cos(turn) * Math.cos(rise) * reach, -Math.sin(rise) * reach, Math.sin(turn) * Math.cos(rise) * reach * 0.9]; }, (around, down) => { const share = 0.55 * Math.cos(around * whole) * Math.sin(down * Math.PI) - 0.75 * Math.cos(down * Math.PI); return share < 0 ? blend(base, light, smooth(0, -0.9, share)) : blend(base, deep, smooth(0.1, 0.95, share)); });
        for (const [x, y, wide, high] of [[-0.42, -0.46, 0.19, 0.1], [-0.64, -0.14, 0.055, 0.055]]) mould.within(placed(moved(x * reach, y * reach, 0.9 * reach * Math.sqrt(1 - x * x - y * y)), spun(-0.75)), () => mould.ball({ kind: "glow", colour: "#ffffff", glow: 0.2 }, 0, 0, 0, wide * reach, high * reach, 2));
    });
};
const [rubber, goldRubber] = [blues.medium, blues.gold].map((colour) => [
    flatToy(`target tail ${colour}`, [40, 90], (mould) => mould.within(moved(0, -80, 0), () => tail(mould, { kind: "enamel", colour }, 54))),
    ...[0, 1, 2].map((variant) => flatToy(`target rubber ${colour} ${variant}`, [70, 52], (mould) => mould.sheet({ kind: "enamel", colour }, 21, 7, (across, down) => {
        const along = across * 2 - 1;
        const wide = [21, 15, 11][variant] * Math.max(0.02, 1 - Math.abs(along) ** 1.5) * (1 + 0.3 * Math.sin(along * 7 + variant * 2));
        return [(27 - 3 * variant) * along, [13, -10, 8][variant] * along * along + (down - 0.5) * wide - 4, 9 * Math.cos(along * 2.4 + variant) + 0.36 * wide * Math.cos(down * Math.PI * 2)];
    }))),
]);
const shells = [22, 15].map((wide) => flatToy(`target shell ${wide}`, [44, 36], (mould) => {
    mould.box({ kind: "enamel", colour: "#34303c" }, 0, 0, 0, wide, wide * 0.7, 6, 5);
    mould.box({ kind: "enamel", colour: "#f0465a", glow: 0.3 }, 0, wide * 0.42, 0, wide * 0.9, 4, 7, 2);
}));
export const fuseAt = (share: number): Flat => [0.62 + share * 0.7, -0.72 - 0.62 * Math.sin(share * 2.2)];
const [[footX, footY], fuseSteps] = [fuseAt(0), 12];
const fuses = Array.from({ length: fuseSteps }, (_, part) => flatToy(`target fuse ${part}`, [90, 80], (mould) => mould.tube({ kind: "cloth", colour: "#c7a06a" }, Array.from({ length: 9 }, (_, step): Vec => {
    const [x, y] = fuseAt((step / 8) * ((part + 1) / fuseSteps));
    return [(x - footX) * reaches.bomb, (y - footY) * reaches.bomb, 0];
}), 2.8, 8)));
const targets = [...(Object.keys(reaches) as TargetKind[]).map(targetToyOf), ...rubber, ...goldRubber, ...fuses];
export const popToy = (context: Paint, x: number, y: number, share: number, kind?: TargetKind): boolean => {
    if (!keepToys(context, targets, 1, true)) return false;
    const out = 1 - (1 - share) ** 4;
    context.globalAlpha = 1;
    if (!kind) {
        drawPoof(context, "#8a7d94", x, y, 34, Math.max(0.001, share));
        return true;
    }
    if (kind === "bomb") {
        blowUp(context, x, y, share, shells, fair.mood, 0.44);
        return true;
    }
    const [end, ...shreds] = kind === "gold" ? goldRubber : rubber;
    context.globalAlpha = Math.min(1, (1 - share) * 2.2);
    showToy(context, end, x, y + 60 + 130 * share * share, { turn: 0.25 * Math.sin(share * 6) });
    for (let shred = 0; shred < 10; shred++) {
        const [turn, far] = [(shred + 0.7 * luck(shred, x)) * 0.63, 22 + (40 + 70 * luck(shred, y)) * out];
        showToy(context, shreds[shred % 3], x + Math.cos(turn) * far, y + Math.sin(turn) * far + 80 * share * share, { turn: turn + 1.57 + share * (shred % 2 ? 4 : -3), size: 0.65 + 0.65 * luck(x, shred) });
    }
    return true;
};
export const targetToy = (context: Paint, kind: TargetKind, x: number, y: number, radius: number, turn: number, fuse = 0): boolean => {
    const size = radius / reaches[kind];
    if (fuse > 0) showToy(context, fuses[Math.ceil(fuse * fuseSteps) - 1], x + footX * radius, y + footY * radius, { size, others: () => targets });
    return showToy(context, targetToyOf(kind), x, y, { size, turn, others: () => targets });
};

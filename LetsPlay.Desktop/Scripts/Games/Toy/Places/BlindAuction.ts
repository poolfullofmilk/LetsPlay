import { clamp } from "../../Geometry.ts";
import { beam } from "../../Scenery.ts";
import { drawGlow, drawStill, terrain } from "../../Theme.ts";
import { dog } from "../Beasts.ts";
import { clay, gloss, sides } from "../Clay.ts";
import { hat } from "../Folk.ts";
import type { Place } from "../Front.ts";
import { Front, flatToy, showToy, toned } from "../Front.ts";
import * as indoors from "../Indoors.ts";
import { curve, model } from "../Models.ts";
import type { Skin } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { porcelain, rolledRugs } from "../PalaceLand.ts";
import { brass, luck, whole } from "../Props.ts";
import { auctionDesk, chairCoat, damask, foggyWindow, layGavelArm, layOneManBand, layWalrusFace, longcaseClock, oilPainting, railedRug, salonChair, stagHead, stuffedOstrich, swaggedTable, trestleBoard, tuftedBack, walrusFaces, walrusSeller } from "../SaleRoom.ts";
import { oblong, shadeLamp } from "../Saloon.ts";
import { inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;

const [edge, deck, back] = [2532, 79, 3420];
const hall = new Front({ foot: 1050, horizon: 539, deep: back, tall: 1290, sky: "room", seed: 5, mood: { lamp: [-0.46, 0.58, 0.67], tint: [1.06, 0.94, 0.8], dome: [0.32, 0.32, 0.4], front: 1.4, exposure: 1.06, contrast: 1.1, richness: 1.08, pool: [960, -2500, 2500, 0.44] } });

const rooms = [
    { wall: "#2c5f69", print: "#438089", cloth: "#9c4338", carpet: "#713a33" },
    { wall: "#55407a", print: "#7a63a6", cloth: "#3b7a5c", carpet: "#315c4a" },
    { wall: "#4b6d43", print: "#6f955c", cloth: "#a97c34", carpet: "#6e5229" },
    { wall: "#84474a", print: "#ab6a66", cloth: "#3d638e", carpet: "#314c6b" },
] as const;
type Room = (typeof rooms)[number];

const gilt: Skin = { kind: "metal", colour: "#cc9c44" };
const oakish = clay("#7d5338");
const dark = clay("#5f3f2d");

const layWall = (place: Place, { wall, print, cloth }: Room): void => {
    const { toys } = place;
    const { loose } = toys;
    place.flat(() => {
        loose.box(clay(wall), 960, 220, -30, 2300, 640, 24, 0);
        for (let stripe = 0; stripe < 12; stripe++) loose.box({ kind: "paper", colour: toned(wall, print, 0.26) }, 44 + stripe * 168, 230, -8, 74, 500, 5, 0.6);
        for (let column = 0; column < 23; column++) for (let row = 0; row < 4; row++) toys.copy(damask(column + row), placed(moved(44 + column * 84, 128 + row * 88 + (column % 2) * 44, column % 2 ? -5 : -3), sized(0.86 + 0.1 * luck(column, row))), toned(wall, print, column % 2 ? 0.6 : 0.85));
        loose.box(oakish, 960, 456, -8, 2300, 110, 12, 1);
        for (const [y, high, out, skin] of [[404, 13, 22, oakish], [412, 4, 18, gilt], [500, 14, 18, dark]] as const) loose.box(skin, 960, y, -4, 2300, high, out, Math.min(5, high / 2.3));
        for (let panel = 0; panel < 15; panel++) { const x = 20 + panel * 138; loose.slab(dark, [oblong(x - 58, 420, x + 58, 490, 7), oblong(x - 50, 428, x + 50, 482, 4)], 2, 6, 2); loose.box(clay("#8a5d40"), x, 455, 2, 92, 46, 6, 4); }
    }, back - 20);
    place.put(foggyWindow(), 113, 400, { tint: cloth, other: "#c2ad8c" }, place.on(113, 400, back - 40));
    for (const [at, [px, row]] of ([[348, 214], [500, 226], [701, 188], [314, 346], [416, 372]] as const).entries()) place.put(oilPainting(at), px, row, {}, place.on(px, row, back - 40));
    for (const [at, px, row, size] of [[1, 1574, 236, 1.9], [5, 1578, 330, 1.3]] as const) place.put(indoors.picture(at), px, row, { size, tint: "#b8863e" }, place.on(px, row, back - 30));
    place.put(stagHead(), 1846, 288, { size: 1.04 }, place.on(1846, 288, back - 30));
    const horn = place.on(1876, 146, back - 76);
    toys.copy(hat("bowler"), placed(moved(horn.x, horn.y + 24, horn.z), spun(0.36, 1), sized(6)), "#3d3a44");
};

const layStage = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    for (let plank = 0; plank < 9; plank++) loose.box({ kind: "painted", colour: ["#a9774c", "#9c6c43", "#b27f52"][Math.floor(luck(plank, 4) * 3)] }, 960, -edge - 50 - plank * 101, deck - 20, 5400, 98, 20, 3);
    place.flat(() => {
        loose.box(dark, 960, 590, -50, 2100, 52, 44, 2);
        loose.box(oakish, 960, 570, -20, 2100, 15, 32, 6);
        for (let panel = 0; panel < 17; panel++) { loose.box(clay("#754c33"), -4 + panel * 120, 592, -10, 104, 20, 7, 4); loose.ball(gilt, 56 + panel * 120, 592, -4, 4.4, 4.4, 4); }
        loose.box(gilt, 960, 577, -8, 2100, 3.4, 8, 1.4);
        for (const side of sides) loose.tube(brass, [[960 + side * 132, 142, 0], [960 + side * 132, -40, 0]], 3.6, 8);
        loose.tube(brass, [[816, 142, 0], [1104, 142, 0]], 5.4, 10);
        for (const side of sides) loose.ball(brass, 960 + side * 144, 142, 0, 8);
    }, edge);
    for (let step = 0; step < 2; step++) loose.box(clay(step ? "#8a5d40" : "#7d5338"), 960, -edge + 34 + (1 - step) * 66, 0, 520 + (1 - step) * 50, 68, 27 + step * 27, 5);
    place.put(swaggedTable(), 960, 549, { tint: "#a5443b" });
    place.put(trestleBoard(), 1322, 558, {}, place.on(1322, 558, 2900));
    place.put(longcaseClock(), 1700, 561, {}, place.on(1700, 561, 3180));
    place.put(walrusSeller(), 610, 546, {}, place.on(610, 546, 2680));
    place.put(auctionDesk(), 584, 570, {}, place.on(584, 570, 2560));
    place.put(shadeLamp(), 474, 478, { size: 1.22 }, place.on(474, 478, 2620));
    for (const [at, tone] of ["#e0d3b4", "#d3c3a0", "#e6dabd"].entries()) { const spot = place.on(610 + at * 5, 474 - at * 2, 2610); loose.within(placed(moved(spot.x, spot.y, spot.z), sized(spot.grown), spun(0.12 - at * 0.1)), () => loose.box({ kind: "paper", colour: tone }, 0, 0, 0, 58, 44, 2, 0.6)); }
    const post = place.at(784, 554);
    loose.within(placed(moved(post.x, post.y, post.z), sized(post.grown)), () => { loose.lathe(dark, 0, 0, 0, eased([[0, 0], [21, 0], [18, 6], [7, 10], [6, 30], [22, 35], [22, 40], [0, 40]], [0, 2, 3, 4, 4, 2, 2, 0]), 32); loose.lathe(clay("#96643f"), 0, 0, 40, eased([[0, 0], [17, 0], [17, 7], [0, 7]], 2.4), 30); });
};

const layWares = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    place.put(stuffedOstrich(), 136, 553, { size: 0.98, turn: 0.42 });
    const band = place.at(345, 551);
    layOneManBand(toys, band.x, band.y, band.z, 0.92 * band.grown);
    place.put(railedRug(), 1856, 552, { size: 0.92, turn: -0.16, tint: "#9c4138" });
    place.put(porcelain(0), 1574, 548, { size: 1.9 });
    place.put(porcelain(1), 1784, 556, { size: 1.5 });
    place.put(rolledRugs(), 236, 542, { size: 1.24, turn: 0.2 });
    for (const [at, px, wide, high, tone] of [[0, 1046, 74, 92, "#6b5140"], [1, 1080, 62, 76, "#8a6a4c"], [2, 1548, 40, 108, "#7a5a40"]] as const) {
        const spot = place.on(px, 512, back - 90 + at * 14);
        loose.within(placed(moved(spot.x, spot.y, deck), sized(spot.grown), spun(0.16, 0), spun(-Math.PI / 2, 0)), () => { loose.box(clay(tone), 0, -high / 2, 0, wide, high, 5, 1.4); loose.box({ kind: "cloth", colour: "#c4ad84" }, 0, -high / 2, 4, wide - 12, high - 12, 2, 0.6); loose.box(clay(tone), 0, -high / 2, 5, 5, high - 8, 2, 0.8); });
    }
};

const rows = [[1650, 108, 44], [1100, 116, 20]] as const;
const worn: { [seat: number]: "bowler" | "top" | "straw" } = { 5: "bowler", [-8]: "top", [-7]: "straw" };
const layFloor = (place: Place, { carpet, cloth }: Room): void => {
    const { toys } = place;
    const { loose } = toys;
    loose.box({ kind: "felt", colour: carpet }, 960, -1000, -20, 5200, 3400, 20, 0);
    const rose = model("auction rose", (mould) => { for (let petal = 0; petal < 8; petal++) mould.within(spun((petal * whole) / 8), () => mould.ball({ kind: "felt", colour: "#ffffff", tint: 1 }, petal % 2 ? 17 : 24, 0, 0, petal % 2 ? 10 : 15, 6, 2.6)); mould.ball({ kind: "felt", colour: "#ffffff", tint: 2 }, 0, 0, 1, 9, 9, 3); });
    for (const side of sides) for (let line = -14; line < 15; line++) loose.within(placed(moved(960 + line * 190, -1168, 0), spun(side * Math.atan2(95, 214))), () => loose.box({ kind: "felt", colour: toned(carpet, "#d8a850", 0.13) }, 0, 0, -1, 9, 3300, 2.4, 0.8));
    for (let row = 0; row < 14; row++) for (let column = 0; column < 26; column++) toys.put(rose, 960 + (column - 12.5) * 190 + (row % 2) * 95, 330 - row * 214, { size: 1.1, z: 0, tint: toned(carpet, "#d8a850", 0.36), other: toned(cloth, "#e8c890", 0.25) });
    loose.box({ kind: "felt", colour: toned(cloth, "#2a1e24", 0.2) }, 960, -1050, 0, 420, 2960, 5, 1);
    for (const side of sides) loose.box({ kind: "felt", colour: "#b58a42" }, 960 + side * 186, -1050, 2, 14, 2960, 4.4, 1);
    for (const [line, [away, gap, shift]] of rows.entries()) for (const side of sides) for (let seat = 0; seat < 9; seat++) {
        const px = 960 + side * (150 + (seat + 0.5) * gap * 0.94) + shift * 0.3 + 9 * (luck(seat + line * 9, side) - 0.5);
        if (px < -60 || px > 1980 || (line === 0 && seat === 5 && side < 0)) continue;
        const { x, y } = place.on(px, 0, away);
        const turn = 0.24 * (luck(seat * 3 + line, side + 4) - 0.5);
        toys.put(salonChair(Math.floor(luck(seat, side * 3 + line) * 3)), x, y, { z: 0, size: 1.5, turn, tint: "#8f3f38", other: "#8a6340" });
        const at = line * 10 + seat * side;
        if (at === 17 || at === 7) toys.put(chairCoat(), x, y, { z: 0, size: 1.5, turn, tint: at === 17 ? "#5c6a58" : "#75563f", other: "#4a3c36" });
        if (worn[at]) toys.copy(hat(worn[at]), placed(moved(x + 44, y + 64, at === -7 ? 202 : 194), spun(0.34, 1), sized(5.6)), at === -7 ? "#c9a561" : "#3a3742");
        if (at === 16 || at === -7) toys.put(indoors.umbrella(2), x + 78 * side, y + 66, { z: 0, size: 4.1, leaning: 0.12 * side, tint: at > 0 ? "#3f6a70" : "#7a3f56", other: "#a9743f" });
    }
    const seat = place.on(1786, 0, 1100);
    toys.put(dog(1, "sit"), seat.x, seat.y - 10, { z: 96, size: 5.4, turn: 0.2 });
};

const layAuction = (place: Place, room: Room): void => {
    const { toys } = place;
    toys.floor = -40;
    toys.rises.push((_, y) => (y < -edge ? deck : 0));
    layFloor(place, room);
    layWall(place, room);
    layStage(place);
    layWares(place);
    for (const [px, row, away, reach, power] of [[960, 236, 2500, 1250, 0.95], [330, 260, 2850, 1100, 0.5], [1700, 260, 2700, 1000, 0.5], [610, 250, 2300, 800, 0.4]] as const) { const { x, y, z } = place.on(px, row, away); toys.light([x, y, z], reach, "#ffd696", power); }
};
export const drawAuction = (context: Paint, room: number): boolean => hall.layer(context, "blindAuction", `room ${room}`, (place) => layAuction(place, rooms[room]));

export const drawSeats = (context: Paint, spots: readonly number[]): boolean => hall.layer(context, "blindAuctionSeats", spots.map(Math.round).join(" "), (place) => {
    place.toys.loose.box({ kind: "shadow", colour: "#ffffff" }, 960, -200, -12, 4000, 1200, 12, 0);
    for (const x of spots) place.put(tuftedBack(), x, 872, { tint: "#a8453b" }, place.on(x, 872, -60));
}, [0, 800, 1920, 1080]);

const faces = Object.fromEntries(walrusFaces.map((look) => [look, flatToy(`auction walrus ${look}`, [230, 292, 34], (mould) => layWalrusFace(mould, look))]));
const arm = flatToy("auction gavel", [220, 130, 0, 60], layGavelArm);
const shade = flatToy("auction shade", [170, 90, -34], (mould) => {
    mould.tube(brass, [[0, 0, 0], [0, 18, 0]], 4, 8);
    mould.within(placed(moved(0, 58, 0), spun(Math.PI / 2 - 0.16, 0)), () => {
        mould.lathe(gloss("#2f7a56"), 0, 0, 0, eased([[66, 0], [67, 3], [52, 20], [22, 38], [10, 42], [0, 42]], [0, 1, 8, 8, 3, 0]), 56);
        mould.lathe(brass, 0, 0, -2, eased([[64, 0], [68, 0], [68, 4], [64, 4]], 1.4), 56);
        mould.lathe({ kind: "glow", colour: "#f3c878", glow: 0.4 }, 0, 0, -3, eased([[0, 0], [60, 0], [62, 3], [0, 5]], 1), 44);
    });
});
const lidAt = hall.seen(136, 553, 0.98, [80 * Math.cos(0.42) - 10.6 * Math.sin(0.42), 80 * Math.sin(0.42) + 10.6 * Math.cos(0.42), 294], deck);
const lid = flatToy("auction lid", [24, 24], (mould) => { mould.ball(clay("#c99a88"), 0, 0, 0, 6, 6.4, 3); mould.tube(clay("#5f4436"), curve([-5, 1.6, 2.4], [0, 4.4, 3], [5, 1.6, 2.4], 6), 0.9, 5); });

const ready = 0.52;
export const stirAuction = (context: Paint, now: number, gone: number, gavelAfter: number): void => {
    const easedFrom = (from: number, long: number): number => Math.sin(clamp((gone - from) / long, 0, 1) * (Math.PI / 2));
    const lift = gone < 0 ? ready : gone < gavelAfter ? ready + (1 - ready) * easedFrom(gavelAfter - 560, 420) : gone < gavelAfter + 900 ? Math.max(0, 1 - (gone - gavelAfter) / 70) : ready * easedFrom(gavelAfter + 900, 500);
    const strike = (gone - gavelAfter) / 420;
    inMood(hall.mood, () => {
        keepToys(context, [...Object.values(faces), arm, shade, lid], 1, true);
        const shake = strike > 0 && strike < 0.6 ? Math.sin(strike * 30) * 3 * (0.6 - strike) : 0;
        showToy(context, faces[lift > 0.7 ? "up" : now % 3700 < 130 ? "shut" : "open"], 610, 364 + 2 * Math.sin(now / 900) + shake, { turn: 0.03 * Math.sin(now / 1400) + lift * 0.06 });
        showToy(context, arm, 664, 454, { turn: -1.02 * lift + (strike > 0.16 && strike < 0.5 ? -0.12 * Math.sin((strike - 0.16) * 9.2) : 0.02 * Math.sin(now / 1100)) });
        showToy(context, shade, 960, 142, { turn: 0.02 * Math.sin(now / 1700) });
        if ((now + 2600) % 11000 < 170) showToy(context, lid, lidAt[0], lidAt[1]);
    });
    drawStill(context, "halo auction lamp", [960, 200, 320, 320], (still) => drawGlow(still, 0, 0, 150, "#ffd98f"));
    drawStill(context, "halo auction beam", [960, 384, 460, 400], (still) => { still.translate(0, -184); beam(still, terrain.cap, 0.34, [0, 0], [0, 362], 84, 400); });
    if (strike > 0 && strike < 1) for (const reach of [40, 66]) {
        context.strokeStyle = `rgba(255, 209, 128, ${1 - strike})`;
        context.lineWidth = 6 * (1 - strike);
        context.beginPath();
        context.ellipse(784, 508, reach * (0.5 + strike), reach * 0.45 * (0.5 + strike), 0, 0, whole);
        context.stroke();
    }
};

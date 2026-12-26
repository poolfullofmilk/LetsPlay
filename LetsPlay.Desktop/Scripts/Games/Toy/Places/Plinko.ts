import type { Board, BoardLook } from "../../MiniGames/Plinko.ts";
import { field, slotCount, slotX } from "../../MiniGames/Plinko.ts";
import { seeded } from "../../Random.ts";
import { drawGlow, drawStill } from "../../Theme.ts";
import { clawMachine, coinPusher, layBooth, layClaw, layPusher, layTeller, layTellerArm, pusherAt, videoGame } from "../Arcade.ts";
import { clay, gloss, sides } from "../Clay.ts";
import type { Place } from "../Front.ts";
import { Front, flatToy, showToy, toned } from "../Front.ts";
import { gondola, wheelRim } from "../Funfair.ts";
import * as indoors from "../Indoors.ts";
import { blend, colourOf } from "../Isle.ts";
import { model } from "../Models.ts";
import type { Flat } from "../Mould.ts";
import { eased, moved, placed, sized } from "../Mould.ts";
import { barleyColumn, cream, deep, drawAliens, drawSpinner, gilt, giltScroll, layBars, layDusk, layRays, laySill, laySlot, pegBumper, pegPin, spinners, velvetHalf } from "../Pier.ts";
import { archway, brass, luck, whole } from "../Props.ts";
import { oblong } from "../Saloon.ts";
import { bucket } from "../Seaside.ts";
import { inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;

const back = 1700;
const setting = { foot: 1000, horizon: 723, deep: back, tall: 1240, sky: "room", seed: 9 } as const;
const mood = { lamp: [-0.44, 0.6, 0.67], tint: [1.06, 0.94, 0.8], dome: [0.34, 0.32, 0.42], front: 1.4, exposure: 1.06, contrast: 1.1, richness: 1.08, pool: [960, -300, 2500, 0.36] } as const;
const pier = new Front({ ...setting, mood });
const table = new Front({ ...setting, mood: { ...mood, tint: [0.98, 0.97, 0.98], pool: [960, 0, 3000, 0.1] } });

const red = clay("#a23a34");
const windows = [[176, 208], [1662, 160]] as const;
const [head, sill] = [108, 572];

const layWall = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    place.flat(() => {
        for (let plank = 0; plank < 24; plank++) loose.box(clay(["#47778c", "#406d82", "#4e8196"][plank % 5 % 3]), plank < 23 ? 443 + plank * 46 : 1496.5, 20, -16, plank < 23 ? 45 : 36, 170, 16, 3);
        for (const [from, first, last] of [[-40, 2, 6], [1514, 1, 4]] as const) for (let plank = 0; plank < 10; plank++) {
            const skin = clay(["#47778c", "#406d82", "#4e8196"][Math.floor(luck(plank * 3 + from, 6) * 3)]);
            for (const [high, low] of plank >= first && plank <= last ? [[-60, head - 6], [sill + 4, 740]] : [[-60, 740]]) loose.box(skin, from + plank * 46 + 23, (high + low) / 2, -16, 45, low - high, 16, 3);
        }
        for (const [middle, wide] of windows) {
            const hole = archway(wide, sill - head).map(([x, y]): Flat => [middle + x, sill + y]);
            loose.slab(cream, [oblong(middle - wide / 2 - 21, head - 24, middle + wide / 2 + 21, sill + 14, 12), hole], -10, 20, 5);
            loose.box(cream, middle, sill + 14, -4, wide + 66, 20, 34, 6);
            loose.within(moved(middle, 0, -8), () => layBars(loose, wide, head, sill, head + wide / 2));
        }
        loose.box(cream, 960, 64, -4, 2100, 14, 26, 5);
        for (const [from, to] of [[-40, 420], [1500, 1960]]) {
            loose.box(cream, (from + to) / 2, 706, -4, to - from, 36, 16, 5);
            loose.box(cream, (from + to) / 2, 622, -4, to - from, 10, 16, 4);
        }
    }, back);
    for (const row of [0, 1]) place.strung(row ? "pennants" : "bulbs", row ? [[1560, 78], [1760, 92], [1960, 74]] : [[-30, 82], [140, 76], [390, 92]], 1250, { sag: 20, size: 1.1, tones: ["#c4553f", "#dcc083", "#4f93a0"] });
    for (const [px, row, size] of [[322, 150, 2.5], [1800, 214, 2.6]] as const) place.put(indoors.hangingLamp(0), px, row, { size, tint: "#2f7a72" }, place.on(px, row, 700));
};

const layFloor = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    for (let plank = 0; plank < 36; plank++) loose.box({ kind: "painted", colour: ["#a5744a", "#97683f", "#b07d50", "#9d6d46"][Math.floor(luck(plank, 5) * 4)] }, 960 + (plank - 17.5) * 94, -650, -20, 92, 2220, 20, 3);
    for (const [px, row, wide, deep, high] of [[244, 1020, 120, 60, 13], [20, 1064, 170, 70, 16], [1592, 1010, 130, 66, 12], [1900, 1056, 150, 70, 17], [350, 1062, 90, 34, 6], [1640, 1070, 110, 32, 6]] as const) {
        const { x, y } = place.at(px, row);
        loose.blob({ kind: "sand", colour: "#d9b57c" }, x, y, -1, wide, deep, high, 0.24, px, 3, 40);
    }
    place.put(bucket(0), 1590, 1016, { size: 1.5, turn: -0.4, tint: "#c4553f", other: "#dcae4c" });
};

const layFront = (place: Place, bulbs: readonly Flat[]): void => {
    const { toys } = place;
    const { loose } = toys;
    const { left, right, top, floor } = field;
    place.flat(() => {
        const hole = oblong(left, top - 6, right, floor, 18);
        loose.slab(red, [oblong(386, 62, 1534, 1000, 46), hole], -130, 130, 9);
        loose.slab(gilt, [oblong(391, 67, 1529, 995, 42), oblong(397, 73, 1523, 989, 37)], -3, 8, 3);
        loose.slab(gilt, [oblong(left - 11, top - 17, right + 11, floor + 11, 27), hole], -3, 11, 4);
        loose.slab(clay("#54263f"), [oblong(434, 94, 1486, 168, 20)], -3, 5, 1.4);
        loose.slab(gilt, [oblong(428, 88, 1492, 174, 25), oblong(434, 94, 1486, 168, 20)], -3, 9, 2.6);
        for (const side of sides) toys.copy(giltScroll(), placed(moved(960 - side * 372, 131, 2), sized(side * 0.94, 0.94, 0.94)));
        const cup = model("plinko cup", (mould) => { mould.lathe(brass, 0, 0, 0, eased([[0, 0], [10.6, 0], [10.6, 3], [8, 5], [0, 5]], [0, 1, 1.4, 1, 0]), 22); mould.ball(gloss("#b98a50"), 0, 0, 5, 7.6, 7.6, 7); });
        for (const [x, y] of bulbs) toys.copy(cup, moved(x, y, 0));
    });
    for (const px of [366, 1554]) {
        place.put(barleyColumn(), px, 1004, {});
        const { x, y } = place.at(px, 1004);
        loose.lathe(gilt, x, y, 898, eased([[0, 0], [15, 0], [11, 8], [0, 8]], [0, 2, 3, 0]), 28);
        loose.ball({ kind: "glow", colour: "#ffd898", glow: 0.34 }, x, y, 922, 19, 19, 19);
    }
};

const booth = 0.8;
const at = { teller: [122, 1014], claw: [294, 904], video: [1624, 851], pusher: [1770, 1014], booth: [1820, 859] } as const;
const layArcade = (place: Place, bulbs: readonly Flat[]): void => {
    const { toys } = place;
    toys.floor = -40;
    layDusk(place, windows);
    layWall(place);
    layFloor(place);
    layFront(place, bulbs);
    for (const [lay, [px, row]] of [[layTeller, at.teller], [layBooth, at.booth]] as const) { const { x, y, z, grown } = place.at(px, row); lay(toys, x, y, z, grown * (px > 960 ? booth : 1)); }
    for (const [mould, [px, row], turn, size] of [[clawMachine(), at.claw, 0.1, 0.86], [videoGame(), at.video, -0.12, 0.8], [coinPusher(), at.pusher, 0, 1]] as const) place.put(mould, px, row, { turn, size });
    for (const [px, row, away, reach, colour, power] of [[120, 640, -60, 330, "#ffb8d0", 0.9], [296, 640, 330, 300, "#ffe2b0", 0.7], [1622, 640, 560, 240, "#7fd0f0", 0.7], [1770, 730, -70, 330, "#ffe6bc", 0.9], [1816, 470, 620, 360, "#ffc983", 1], [322, 190, 600, 900, "#ffd390", 0.7], [1800, 280, 560, 700, "#ffd390", 0.6], [176, 420, 1500, 700, "#ff9a62", 0.6], [1650, 420, 1500, 700, "#ff9a62", 0.6]] as const) { const { x, y, z } = place.on(px, row, away); toys.light([x, y, z], reach, colour, power); }
};
export const drawArcade = (context: Paint, bulbs: readonly Flat[]): boolean => pier.layer(context, "plinko", "arcade", (place) => layArcade(place, bulbs));

const slotTones = { best: "#d18a1c", tones: ["#2f5a9c", "#5a4596", "#2a7480"] } as const;
const toneOf = (value: number, index: number, best: number): string => (value === best ? slotTones.best : slotTones.tones[index % 3]);
const slotRow = (): number => (field.sills + field.floor) / 2 + 3;

export const drawPegs = (context: Paint, turn: number, key: string, board: Board, { back: shades, rail, rays }: BoardLook): boolean => table.layer(context, `plinkoBoard ${turn}`, key, (place) => {
    const { toys } = place;
    const { loose } = toys;
    const { left, right, top, sills, floor } = field;
    const best = Math.max(...board.values);
    const tones = [...shades, rays].map(colourOf);
    place.flat(() => {
        layRays(loose, [left - 12, top - 16, right + 12, floor + 12], [slotX(board.values.indexOf(best)), sills + 40], (y, isRay) => {
            const at = Math.min(1.999, Math.max(0, ((y - top) / (floor - top)) * 2));
            const tone = blend(tones[Math.floor(at)], tones[Math.floor(at) + 1], at % 1);
            return blend(tone, tones[3], isRay ? 0.18 : 0.09);
        }, !board.hops);
        loose.slab(gilt, [oblong(left - 40, top - 46, right + 40, floor + 40, 40), oblong(left, top - 6, right, floor, 18)], deep, 32, 4);
        const random = seeded(board.look + 40);
        for (let star = 0; star < 46; star++) { const size = 1 + 1.1 * random(); loose.ball({ kind: "glow", colour: star % 4 ? "#d9d3da" : "#f3c465", glow: 0.26 }, left + 14 + random() * (right - left - 28), top + 20 + random() * (sills - top - 40), deep, size, size, 1); }
        for (const y of board.sliders) { loose.box(clay(toned(shades[1], "#0c0c18", 0.5)), 960, y, deep - 2, right - left - 40, 11, 3, 1.2); loose.box(clay(toned(shades[1], rays, 0.5)), 960, y + 7, deep - 2, right - left - 40, 3, 4, 1.2); }
        for (const { x, y, reach } of board.wheels) loose.lathe(clay(toned(shades[1], "#0c0c18", 0.4)), x, y, deep, eased([[reach + 7, 0], [reach + 7, 1.6], [0, 1.6]], [0, 0.6, 0]), 64);
        for (const { from, to } of board.rails) { loose.tube(gloss(toned(rail, rays, 0.62)), [[from.x, from.y, -9], [to.x, to.y, -9]], 7, 14); for (const { x, y } of [from, to]) { loose.ball(gloss(toned(rail, rays, 0.62)), x, y, -9, 7, 7, 7); loose.ball(brass, x, y, -3, 3, 3, 2.4); } }
        for (const { x, y, radius } of board.pegs) toys.copy(radius > 12 ? pegBumper(radius, x === left || x === right ? "#4f63b8" : "#c04a78") : pegPin(), moved(x, y, 0));
        for (const [index, value] of board.hops ? [] : board.values.entries()) loose.within(moved(slotX(index), slotRow(), deep), () => laySlot(loose, toneOf(value, index, best)));
        for (let sill = 1; sill < slotCount && !board.hops; sill++) loose.within(moved((slotX(sill - 1) + slotX(sill)) / 2, slotRow(), deep), () => laySill(loose));
        loose.tube(brass, [[left - 6, top, -4], [right + 6, top, -4]], 6, 12);
    });
}, [field.left - 2, field.top - 8, field.right + 2, field.floor + 2]);

const slotToy = (tone: string) => flatToy(`plinko slot ${tone}`, [124, 134], (mould) => laySlot(mould, tone));
const sillToy = flatToy("plinko sill", [22, 146], laySill);
export const drawHopping = (context: Paint, cells: readonly { x: number; index: number; value: number }[]): void => inMood(table.mood, () => {
    const best = Math.max(...cells.map(({ value }) => value));
    keepToys(context, [sillToy, ...[slotTones.best, ...slotTones.tones].map(slotToy)], 1, true);
    context.save();
    context.beginPath();
    context.roundRect(field.left, field.sills - 14, field.right - field.left, field.floor - field.sills + 14, [0, 0, 18, 18]);
    context.clip();
    for (const { x, index, value } of cells) showToy(context, slotToy(toneOf(value, index, best)), x + 58, slotRow());
    for (const { x } of cells) if (x > field.left + 6) showToy(context, sillToy, x, slotRow());
    context.restore();
});

const wheel = { x: 172, y: 318, reach: 78, cabins: 8 };
const rim = wheelRim(150);
const gondolas = Array.from({ length: 4 }, (_, tone) => gondola(tone));
const bars = flatToy("plinko bars", [windows[0][1] + 8, 210], (mould) => mould.within(moved(0, -wheel.y, 0), () => layBars(mould, windows[0][1], 214, 420, 212)));
const arm = flatToy("plinko arm", [112, 96, 6, -34], layTellerArm);
const claw = flatToy("plinko claw", [44, 58, -12], layClaw);
const shelf = flatToy("plinko shelf", [212, 76, 24], layPusher);
const lit = flatToy("plinko lit", [20, 20], (mould) => mould.ball({ kind: "glow", colour: "#ffdf9c", glow: 0.42 }, 0, 0, 0, 8, 8, 7));
const nap = flatToy("plinko nap", [26, 26], (mould) => mould.tube(clay("#f0e2c0"), [[-7, -7, 0], [7, -7, 0], [-7, 7, 0], [7, 7, 0]], 2.2, 8));
const armAt = pier.seen(...at.teller, 1, [76, -50, 224]);
const [napX, napY] = pier.seen(...at.booth, booth, [52, -20, 388]);
const screenAt = pier.seen(...at.video, 0.8, [0, -27, 258]);
const shelfAt = pier.seen(...at.pusher, 1, [0, pusherAt.y, pusherAt.z]);

export const drawLit = (context: Paint, x: number, y: number, strength: number): void => {
    const before = context.globalAlpha;
    context.globalAlpha = before * strength;
    drawStill(context, "halo plinko bulb", [x, y, 60, 60], (still) => drawGlow(still, 0, 0, 29, "#ffce73"));
    showToy(context, lit, x, y);
    context.globalAlpha = before;
};

export const drawSpinners = (context: Paint, spots: readonly (readonly [spot: Flat, turn: number])[]): void => inMood(table.mood, () => {
    if (spots.length) keepToys(context, spinners, 1, true);
    for (const [spot, turn] of spots) drawSpinner(context, spot, turn);
});

export const drawVelvet = (context: Paint, shut: number): void => {
    const wide = (field.right - field.left) / 2;
    inMood(pier.mood, () => { for (const side of sides) showToy(context, velvetHalf, 960 + side * wide * (1.5 - shut), (field.top + field.floor) / 2); });
};

export const stirArcade = (context: Paint, now: number): void => inMood(pier.mood, () => {
    keepToys(context, [rim, ...gondolas, bars, arm, claw, shelf, lit, nap, velvetHalf], 1, true);
    showToy(context, rim, wheel.x, wheel.y, { turn: now / 7000, size: wheel.reach / 150 });
    for (let cabin = 0; cabin < wheel.cabins; cabin++) {
        const turn = now / 7000 + (cabin / wheel.cabins) * whole;
        showToy(context, gondolas[cabin % 4], wheel.x + Math.cos(turn) * wheel.reach, wheel.y + Math.sin(turn) * wheel.reach, { size: 0.4 });
    }
    showToy(context, bars, windows[0][0], wheel.y);
    const told = (now % 5600) / 5600;
    const lift = told < 0.14 ? told / 0.14 : told < 0.5 ? 1 : told < 0.64 ? (0.64 - told) / 0.14 : 0;
    showToy(context, arm, ...armAt, { turn: 0.72 * lift * lift * (3 - 2 * lift) + 0.04 * Math.sin(now / 420) * lift });
    const reach = at.claw[0] + 14 + Math.sin(now / 2300) * 22;
    const down = 690 + 16 * Math.sin(now / 1500);
    context.strokeStyle = "#b9c2c6";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(reach, 630);
    context.lineTo(reach, down - 8);
    context.stroke();
    showToy(context, claw, reach, down);
    showToy(context, shelf, shelfAt[0], shelfAt[1] + 5 - 5 * Math.cos(now / 900));
    drawAliens(context, now, screenAt);
    for (let rise = 0; rise < 3; rise++) {
        const share = (now / 3600 + rise / 3) % 1;
        context.save();
        context.globalAlpha *= Math.sin(share * Math.PI) ** 0.7;
        showToy(context, nap, napX + 5 * Math.sin(share * 5 + rise) + share * 20, napY - share * 60, { size: 0.5 + 0.5 * share, turn: 0.16 * Math.sin(share * 6) - 0.1 });
        context.restore();
    }
});

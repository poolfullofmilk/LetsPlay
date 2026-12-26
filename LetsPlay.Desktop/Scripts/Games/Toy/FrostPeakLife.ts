import { clamp, mix, smooth } from "../Geometry.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { disc, line } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, ease, glideOf } from "../Theme.ts";
import type { BoardSpec, Stir } from "../TreasureTrail/Boards/Board.ts";
import { fromHole, onCurve, placing } from "../TreasureTrail/Boards/Pieces.ts";
import { deer } from "./Beasts.ts";
import type { Look } from "./Folk.ts";
import { hat, person } from "./Folk.ts";
import { railway, slope, stream, swing } from "./FrostPeakIsle.ts";
import { caught, gloss, narwhal as narwhalToy, snow, wood, yeti as yetiToy, yetiArm } from "./FrostPeakModels.ts";
import { flame } from "./IsleModels.ts";
import type { Flat, Mould } from "./Mould.ts";
import { lumps, moved, placed, sized, spun } from "./Mould.ts";
import { iron } from "./Props.ts";
import { drawPlume, drawPuff, steam } from "./Smoke.ts";
import type { Box, Build, Wanted } from "./Toys.ts";
import { hasToys } from "./Toys.ts";
import { engine, wagon } from "./Trains.ts";
import { penguin } from "./WinterLand.ts";

type Thing = Omit<Wanted, "key">;
const boxOf = (broad: number, high: number): Box => [broad * 2 + high * 0.75 + 8, high * 1.1 + broad * 0.7 + 10, high * 0.2 - broad * 0.35, high * 0.38];
const on = (box: Box, build: Build): Thing => ({ box, build });
const off = (wide: number, tall: number, up: number, build: Build): Thing => ({ box: [wide, tall, up], build, floats: true });
const set = (mould: () => Mould, size = 1, turn = 0): Build => (toys) => toys.put(mould(), 0, 0, { size, turn, z: 0 });
const folkOf = (look: Look) => () => person({ head: "beanie", hat: "#f1e6d2", ...look });
const chair = (rider: string): Build => (toys) => {
    toys.upright(0, 0, 0, () => {
        toys.loose.tube(iron, [[0, 0, 0], [0, -4, -17]], 1.1, 6);
        toys.loose.box(gloss("#b8483d"), 0, 0, -25, 20, 9, 3, 1.2);
        toys.loose.box(gloss("#a5403a"), 0, -5, -23, 20, 2.4, 9, 1);
    });
    if (rider) toys.put(folkOf({ legs: "sit", shirt: rider })(), 0, 1, { size: 0.82, z: -18 });
};
const skier = (turn: number): Build => (toys) => {
    toys.loose.within(placed(sized(1, 0.8, 0.8), spun(turn)), () => {
        for (const side of [-4, 4]) toys.loose.tube(gloss("#e3a63a"), [[side, -17, 1.4], [side, 14, 1.4], [side, 21, 4.4]], 1.3, 6);
    });
    toys.put(folkOf({ legs: "walk", arms: "steer", shirt: "#3a8fd8", trousers: "#39424f", hat: "#d9553f" })(), 0, 0, { size: 0.84, turn, z: 2 });
};

const [lakeX, lakeY] = [625, 532];
const brokenAt = (share: number, reach: number): Flat => {
    const side = share < 0.5 ? 1 : -1;
    const along = side > 0 ? share * 2 : 2 - share * 2;
    const [x, y] = onCurve([[512, 616], [537, 597], [625, 532], [712, 465], [736, 448]], along);
    const far = side * Math.min(1, along * 9, (1 - along) * 9) ** 0.6 * (reach + 13 * lumps(x / 13, y / 13, side * 4.5));
    return [x - lakeX + far * 0.6, y - lakeY + far * 0.8];
};
const broken = (count: number, reach: number): Flat[] => Array.from({ length: count }, (_, place) => brokenAt((place + 0.5) / count, reach));
const plate = (loose: Mould, x: number, y: number, size: number, seed: number, z: number, tilt = 0): void => loose.within(placed(moved(x, y, z), spun(seed * 1.7), spun(tilt, 0)), () => {
    const shape = (far: number) => Array.from({ length: 6 }, (_, side): Flat => [Math.cos(side * 1.05) * size * far * (1.25 + 0.5 * lumps(side * 1.9, seed * 3.3, 2.5)), Math.sin(side * 1.05) * size * far * (0.86 + 0.5 * lumps(side * 2.3, seed * 2.1, 7.5))]);
    loose.slab(gloss("#8fcbe4"), [shape(1)], -2, 5, 1.6);
    loose.slab(snow, [shape(0.8)], 2, 2.2, 1.6);
});
const channel: Build = ({ loose }) => {
    loose.slab(gloss("#a9d8ea"), [broken(38, 33), broken(38, 25)], -3, 6, 1.4);
    loose.slab({ kind: "water", colour: "#0e3f66" }, [broken(38, 28)], -5, 5.4, 0.4);
    for (let chunk = 0; chunk < 13; chunk++) {
        const [x, y] = brokenAt((chunk + 0.5) / 13, 32);
        plate(loose, x, y, 6.5 + 4 * lumps(chunk * 2.7, 3, 1.5), chunk, 2.6, 0.5 * Math.sin(chunk * 2.3));
    }
};
const cracks = (count: number): Build => ({ loose }) => {
    for (let place = 0; place < count * 3; place++) {
        if (place % 6 === 3) continue;
        const [homeX, homeY] = ([[537, 597], [625, 532], [712, 465]] as const)[place % 3];
        const angle = (place % 2 ? 2.5 : -0.64) + 0.55 * Math.sin(place * 2.7);
        const way = [24, 36, 47, 59].map((far, step): Flat => [homeX - lakeX + Math.cos(angle + (step % 2 ? 0.17 : -0.1)) * far, homeY - lakeY + Math.sin(angle + (step % 2 ? 0.17 : -0.1)) * far * 0.8]);
        for (const [colour, wide, high] of [["#eefaff", 4.6, 0.6], ["#0f3a5c", 2.9, 1.1]] as const) loose.slab({ kind: "clay", colour }, [[...way.map(([x, y], step): Flat => [x, y - wide * (1 - step / 3.2)]), ...way.map(([x, y], step): Flat => [x, y + wide * (1 - step / 3.2)]).toReversed()]], 0, high, 0.3);
    }
};
const lakeHomes: readonly Spot[] = [[545, 596], [583, 561], [628, 536], [668, 498], [708, 474]];

const headings = [0, -0.2, -0.4, -0.6, -0.8];
const skates: Look = { legs: "walk", arms: "wave", shirt: "#d9653f" };
const things: Record<string, Thing> = {
    narwhal: off(60, 90, 26, set(narwhalToy)),
    angler: on(boxOf(22, 44), (toys) => {
        toys.loose.box(wood("#a5744c"), 0, -2, 0, 20, 14, 10, 1.4);
        toys.put(folkOf({ legs: "sit", arms: "steer", shirt: "#d9653f", trousers: "#4a5b78", hat: "#4f7fc0", beard: "full", hair: "#c5beb4", build: 2 })(), 0, 0, { size: 1.12, turn: 1.05, z: 10 });
    }),
    catch0: off(30, 44, -12, (toys) => toys.facing(0, 0, 0, () => caught(toys, false))),
    catch1: off(34, 40, -10, (toys) => toys.facing(0, 0, 0, () => caught(toys, true))),
    yeti: on(boxOf(28, 62), set(yetiToy, 1.12)),
    arm: off(34, 66, 0, (toys) => toys.facing(0, 0, 0, () => yetiArm(toys))),
    ball: off(36, 36, 0, ({ loose }) => loose.blob(snow, 0, 0, 0, 12, 12, 11, 0.12, 3, 1.8, 22)),
    floe: on(boxOf(23, 26), (toys) => {
        toys.loose.blob(gloss("#8fd0e6"), 0, 0, -4, 21, 13, 5, 0.2, 2, 1.4, 26);
        toys.loose.blob(snow, 0, 0, 0, 20, 12, 3.6, 0.2, 2, 1.4, 26);
        toys.put(penguin(1), 0, 0, { size: 0.72, z: 2, turn: 0.2 });
    }),
    channel: off(330, 290, 0, channel),
    ...Object.fromEntries([1, 2, 3].map((count) => [`cracks${count}`, off(330, 290, 0, cracks(count * 2 - 1))])),
    ...Object.fromEntries([0, 1, 2].map((kind) => [`plate${kind}`, off(48, 42, 0, ({ loose }) => plate(loose, 0, 0, 13 - kind * 2, kind * 1.3 + 2, 0))])),
    hat: off(38, 38, 8, (toys) => toys.put(hat("top"), 0, 0, { size: 1.45, z: 0, tint: "#39424f" })),
    fallen: on(boxOf(17, 26), set(folkOf({ ...skates, legs: "floor", arms: "cheer" }), 0.94, 0.3)),
    guest0: on(boxOf(15, 36), set(folkOf({ arms: "wave", shirt: "#3f78bd", trousers: "#39424f", hat: "#d9553f", beard: "full", hair: "#c5beb4", build: 2 }), 0.9, 0.5)),
    guest1: on(boxOf(15, 36), set(folkOf({ arms: "cheer", wears: "dress", shirt: "#3c8a66", hat: "#f2c84b", hair: "#77492d" }), 0.9, -0.5)),
};
const views = 16;
const viewOf = (heading: number): number => ((Math.round((heading / Math.PI / 2) * views) % views) + views) % views;
for (let view = 0; view < views; view++) {
    things[`spinner${view}`] = on(boxOf(17, 36), set(folkOf({ arms: "cheer", wears: "dress", shirt: "#8a68b8", head: "bun" }), 0.94, (view / views) * Math.PI * 2));
    things[`skate${view}`] = on(boxOf(15, 36), set(folkOf(skates), 0.94, (view / views) * Math.PI * 2));
}
for (let step = -2; step <= 2; step++) things[`skier${step}`] = off(48, 48, 12, skier(step * 0.55));
const grazing = 3;
for (let kind = 0; kind < 3; kind++) {
    things[`bird${kind}`] = off(48, 52, 14, set(() => penguin(kind), 0.86));
    things[`flame${kind}`] = off(40, 50, 10, flame(kind));
}
["#d9a441", "", "#8a68b8", "#4b9467"].forEach((rider, seat) => { things[`chair${seat}`] = off(36, 46, -6, chair(rider)); });
for (const [name, kind, size] of [["stag", 1, 1.24], ["fawn", 0, 0.94]] as const) for (const turn of kind ? [0, Math.PI] : [Math.PI]) for (let low = 0; low <= grazing; low++) things[`${name}${Math.sign(turn)}${low}`] = on(boxOf(kind ? 36 : 25, kind ? 58 : 38), set(() => deer(kind, low / grazing), size, turn));
headings.forEach((heading, step) => [engine("#c0473c", heading + Math.PI), ...[[2, "#3f78bd"], [3, "#3c8a66"], [0, "#e3a63a"]].map(([sign, tone]) => wagon(Number(sign), String(tone), heading + Math.PI))].forEach((car, place) => { things[`car${place} ${step}`] = on(boxOf(30, 42), (toys) => toys.loose.within(sized(0.74), () => car(toys))); }));
const place = placing("frost", things);
const hopOf = (now: number, joy: number, high: number, phase = 0): number => Math.abs(Math.sin(now / 150 + phase)) * joy * Math.min(1, (1 - joy) * 12) * high;

export const strikeAt = (now: number, stir: Stir) => {
    const age = now % 15000;
    const pins = ([[838, 730, 0.85, 1], [818, 742, 1, 2], [846, 750, 0.95, 1], [826, 762, 0.8, 2]] as const).map(([x, y, size, bird], index) => {
        const since = age - 2700 - index * 80;
        const down = clamp(since / 380, 0, 1) - ease(clamp((since - 2700 - index * 260) / 420, 0, 1));
        const side = index % 2 ? -1 : 1;
        return { x: x + side * 9 * down, y, size, bird, turn: side * 1.5 * down + Math.sin(now / 420 + index * 2) * 0.05, jump: since < 380 ? Math.sin(down * Math.PI) * 16 : 0 };
    });
    const back = clamp((age - 8000) / 5200, 0, 1);
    const [ran, slid] = [clamp((age - 700) / 800, 0, 1), clamp((age - 1500) / 1200, 0, 1)];
    const lies = ease(clamp((age - 1400) / 220, 0, 1)) - ease(clamp((age - 5900) / 420, 0, 1));
    const walks = (ran > 0 && ran < 1) || (back > 0 && back < 1);
    return { cheer: Math.max(stir.joy(830, 745), age > 6600 && age < 8000 ? 0.7 : 0), pins, x: 636 + ran * 40 + slid * 120 - back * 160, slides: slid > 0 && slid < 1, lies, turn: lies * 1.5 + (walks ? Math.sin(now / 85) * 0.2 : 0) };
};
const strike = (context: Paint, now: number, stir: Stir): void => {
    const { cheer, pins, x, slides, lies, turn } = strikeAt(now, stir);
    pins.forEach((pin, index) => place(context, `bird${pin.bird}`, pin.x, pin.y - hopOf(now, cheer, 13, index) - pin.jump, { size: pin.size, turn: pin.turn, under: 11 * pin.size }));
    if (slides) for (let flake = 0; flake < 4; flake++) place(context, "ball", x - 8 - flake * 10, 749 - ((flake * 7 + now / 30) % 9), { size: 0.28 - flake * 0.04, strength: 0.9 - flake * 0.2 });
    place(context, "bird0", x, 754 - hopOf(now, cheer, 13, 5) - lies * 4, { turn, under: 11 });
};

const narwhal = (context: Paint, now: number): void => {
    const [x, y, age] = [812, 632, now % 10000];
    const up = ease(clamp((age - 2000) / 900, 0, 1)) - ease(clamp((age - 6200) / 700, 0, 1));
    const wave = (now / 2600) % 1;
    context.strokeStyle = alpha("#d9f3fb", 0.6 * (1 - wave));
    context.lineWidth = 1.6;
    context.beginPath();
    context.ellipse(x, y, 5 + wave * 11, 2 + wave * 7, 0, 0, Math.PI * 2);
    context.stroke();
    if (up) fromHole(context, x, y + 4, 17, () => place(context, "narwhal", x + Math.sin(now / 900) * 2, y + 48 - up * 44 + Math.sin(now / 420) * 1.5, { turn: Math.sin(now / 900) * 0.07 }));
};

const angler = (context: Paint, now: number, stir: Stir): void => {
    const [x, y, age] = [590, 712, now % 9000];
    const tug = age > 5200 && age < 6100 ? Math.sin(now / 45) * 3 : 0;
    const pulled = ease(clamp((age - 6100) / 350, 0, 1)) * (1 - ease(clamp((age - 8500) / 400, 0, 1)));
    const hop = hopOf(now, stir.joy(x, y), 10);
    place(context, "angler", x, y - hop);
    const tip: Spot = [x - 29 + pulled * 4, y - 36 + tug - pulled * 18 - hop];
    const hook: Spot = [x - 30 + pulled * Math.sin(now / 160) * 4, y + 1 - pulled * 30];
    line(context, "#7b5238", 2.4, [[x - 11, y - 21 - hop], tip]);
    line(context, "#eef6fa", 1.2, [tip, hook]);
    if (pulled) place(context, `catch${Math.floor(now / 9000) % 2}`, ...hook, { turn: Math.sin(now / 160) * 0.3 });
    else disc(context, "#e5503f", hook[0], hook[1] + tug * 0.5, 2.8, 2.2);
};

const reindeer = (context: Paint, now: number, stir: Stir): void => {
    for (const [x, y, faces, size, kind] of [[690, 228, 1, 1.06, "stag"], [764, 238, 1, 1, "fawn"], [614, 256, 0, 1, "stag"]] as const) {
        const graze = clamp(Math.sin(now / 1900 + x) * 9 - 2.7, 0, 1) * clamp((stir.since(x, y) - 2500) / 500, 0, 1);
        const up = hopOf(now, stir.joy(x, y), 14, x);
        place(context, `${kind}${faces}${Math.round(graze * grazing)}`, x, y - up + (graze === 1 ? Math.sin(now / 110) * 0.4 : 0), { size });
        if (size > 1) drawGlow(context, x - 32 - 3 * graze - 9 * Math.sin(graze * Math.PI), y - up - 27 + 23 * graze, 12 + Math.sin(now / 420) * 4, "#ff4d4d");
    }
};

const yeti = (context: Paint, now: number, stir: Stir): void => {
    const [x, y, age] = [1056, 502, now % 9500];
    const joy = stir.joy(x, y);
    const up = hopOf(now, joy, 16);
    const held = ease(clamp((age - 2600) / 500, 0, 1));
    const flown = clamp((age - 3500) / 1500, 0, 1);
    const hit = age - 5000;
    const raised = Math.max(held * (1 - ease(clamp(hit / 260, 0, 1))), Math.min(1, joy * 6, (1 - joy) * 12));
    const arms = () => [-1, 1].forEach((side) => place(context, "arm", x + side * 15, y - 28 - up, { turn: -side * (0.42 + raised * 2.2 + (joy > 0 ? Math.sin(now / 90 + side) * 0.2 : 0)), wide: side }));
    if (raised < 0.5) arms();
    place(context, "yeti", x, y - up, { turn: hit > 900 && hit < 1700 ? Math.sin(now / 34) * 0.06 : 0 });
    if (raised >= 0.5) arms();
    if (hit < 0) {
        const grown = clamp((age - 300) / 2000, 0, 1);
        if (grown) place(context, "ball", x + (34 - grown * 4) * (1 - held), y - 7 - held * 58 - Math.sin(flown * Math.PI) * 62 + flown * 14, { size: 0.96 * Math.sqrt(grown), turn: grown * 7 });
        return;
    }
    if (hit < 1600) place(context, "ball", x, y - 50, { size: 1.1, wide: 1.2, high: 0.5, strength: clamp((1600 - hit) / 600, 0, 1) });
    if (hit < 700) for (let flake = 0; flake < 7; flake++) place(context, "ball", x + (flake - 3) * (4 + hit / 45), y - 54 - Math.sin((hit / 700) * 2.6) * (14 + (flake % 3) * 6), { size: 0.26, strength: 1 - hit / 700 });
};

const current = stream.map(([x, y]): Spot => [x, y + 22]);
const crossings: readonly (readonly Spot[])[] = [[[1240, 768], [1267, 762], [1303, 746], [1345, 726], [1376, 756], [1345, 796], [1325, 800], [1289, 816], [1240, 812]], [[1236, 838], [1257, 836], [1295, 850], [1335, 866], [1356, 890], [1330, 912], [1236, 912]]];
const river = (context: Paint, now: number): void => {
    context.save();
    context.beginPath();
    context.rect(1130, 0, 260, boardHeight);
    for (const [from, ...corners] of crossings) {
        context.moveTo(...from);
        for (const corner of corners) context.lineTo(...corner);
        context.closePath();
    }
    context.clip("evenodd");
    for (const [each, room] of [0, 9, -8, 7, -6].entries()) {
        const gone = (now / 46000 + each / 5) % 1;
        const [x, y] = onCurve(current, 0.03 + gone * 0.93);
        const strength = clamp((y - 520) / 18, 0, 1);
        if (room) place(context, "ball", x + room, y, { size: 0.36 + (each % 3) * 0.1, wide: 1.6, high: 0.7, strength });
        else place(context, "floe", x, y, { size: 0.9, strength, turn: Math.sin(now / 480) * 0.08 });
    }
    context.restore();
};
const descent = (share: number): Spot => {
    const [[x, y], [fromX, fromY], [toX, toY]] = [share, share - 0.01, share + 0.01].map((at) => onCurve(slope, clamp(at, 0, 1)));
    const far = (swing(share) + 2) / Math.hypot(toX - fromX, toY - fromY);
    return [x - (toY - fromY) * far, y + (toX - fromX) * far];
};
const downhill = (context: Paint, now: number): void => {
    const run = (now / 11000) % 1;
    const gone = clamp((run - 0.05) / 0.86, 0, 1);
    const share = 0.05 + 0.92 * mix(gone, smooth(gone), 0.6);
    const [[x, y], [fromX, fromY], [toX, toY]] = [descent(share), descent(share - 0.012), descent(share + 0.012)];
    const heading = Math.atan2(fromX - toX, toY - fromY);
    const step = clamp(Math.round(heading / 0.55), -2, 2);
    place(context, `skier${step}`, x, y, { turn: heading - step * 0.55, strength: Math.min(1, run * 24, (1 - run) * 24), under: 9 });
};

const lift = (context: Paint, now: number): void => {
    for (const side of [-12, 12]) for (let seat = 0; seat < 5; seat++) {
        const gone = (now / 30000 + seat / 5) % 1;
        const share = side > 0 ? gone : 1 - gone;
        const rider = side > 0 && seat % 2 === 0 ? [0, 2, 3][seat / 2] : 1;
        place(context, `chair${rider}`, 1570 + side + 280 * share, 301.5 - 204 * share, { turn: Math.sin(now / 700 + seat) * 0.05, size: 0.84, strength: clamp(Math.min(gone, 1 - gone) * 40, 0, 1) });
    }
};

const skaters = (context: Paint, now: number, stir: Stir): void => {
    const lap = now / 9000;
    const turn = (Math.floor(lap) + ease(Math.min(1, (lap % 1) * 1.25))) * Math.PI * 2;
    const [x, y] = [1656 + Math.cos(turn) * 30, 722 + Math.sin(turn) * 11];
    const joy = stir.joy(1656, 720);
    const [fell, rose] = [((lap % 1) - 0.8) * 9000, (0.97 - (lap % 1)) * 9000];
    const [isDown, bent] = [fell > 0 && rose > 0, clamp(1 - Math.min(Math.abs(fell), Math.abs(rose)) / 130, 0, 1)];
    const pair = [
        () => place(context, `spinner${viewOf(now / 210)}`, 1656, 723 - hopOf(now, joy, 9, 4)),
        () => place(context, isDown ? "fallen" : `skate${viewOf(Math.atan2(Math.sin(turn) * 30, Math.cos(turn) * 11))}`, x, y - hopOf(now, joy, 9, 1), { high: isDown ? 1 + 0.35 * bent : 1 - 0.3 * bent }),
    ];
    for (const draw of y > 722 ? pair : pair.reverse()) draw();
};

const track: Spot[] = [];
for (let share = 0; share <= 1; share += 0.0005) {
    const [[x, y], [lastX, lastY]] = [onCurve(railway, share), track.at(-1) ?? [0, 0]];
    if (Math.hypot(x - lastX, y - lastY) >= 4) track.push([x, y]);
}
const station = track.findIndex(([x]) => x > 1742);
export const trainAt = (now: number, behind = 0) => {
    const age = (now % 27000) / 1000;
    const far = station + (age < 5 ? (track.length - station) * (1 - age / 5) ** 2 : -3.4 * Math.max(0, age - 8) ** 2) + behind / 4;
    const [from, to] = [track[Math.floor(far)], track[Math.floor(far) + 1]];
    return from && to ? { x: from[0] + (to[0] - from[0]) * (far % 1), y: from[1] + (to[1] - from[1]) * (far % 1), turn: Math.atan2(to[1] - from[1], to[0] - from[0]) } : null;
};
const train = (context: Paint, now: number): void => {
    context.save();
    context.beginPath();
    for (const [x, y] of [[0, 0], [1876, 0], [1876, 962], [1884, 966], [1891, 975], [1897, 987], [1901, 1000], [1904, 1014], [1904, boardHeight], [0, boardHeight]]) context.lineTo(x, y);
    context.clip();
    let isInside = false;
    for (const car of [3, 2, 1, 0]) {
        const spot = trainAt(now, car * 45);
        if (!spot) continue;
        isInside ||= spot.x > 1856 && spot.x < 1926;
        const step = clamp(Math.round(spot.turn / -0.2), 0, headings.length - 1);
        place(context, `car${car} ${step}`, spot.x, spot.y - 2, { turn: spot.turn - headings[step] });
    }
    const gloom = context.createLinearGradient(1870, 0, 1896, 0);
    gloom.addColorStop(0, "rgba(16, 18, 30, 0)");
    gloom.addColorStop(1, "rgba(16, 18, 30, 0.92)");
    context.fillStyle = gloom;
    context.beginPath();
    for (const [x, y] of [[1873, 1012], [1873, 965], [1880, 963], [1892, 974], [1902, 1000], [1904, 1012]]) context.lineTo(x, y);
    if (isInside) context.fill();
    context.restore();
    for (let each = 0; each < 6; each++) {
        const age = (now % 340) + each * 340;
        const spot = trainAt(now - age);
        if (!spot || spot.x <= 1722 || spot.x > 1872) continue;
        context.globalAlpha = 0.95 * Math.min(1, age / 120) * (1 - age / 2040);
        drawPuff(context, steam, Math.floor((now - age) / 340) & 3, spot.x - 15 + age / 110, spot.y - 38 - age / 62, 10 + age / 90);
    }
    context.globalAlpha = 1;
};

export const drawBrokenIce = (context: Paint, wear: number, shut: number, now: number): boolean => {
    if (!hasToys()) return false;
    for (const count of [1, 2, 3]) {
        const strength = glideOf(`cracks ${count}`, Math.min(3, wear) === count, now, 300);
        if (strength > 0) place(context, `cracks${count}`, lakeX, lakeY, { strength });
    }
    if (shut <= 0) return true;
    place(context, "channel", lakeX, lakeY, { strength: Math.min(1, shut * 2) });
    for (const [each, [x, y]] of lakeHomes.entries()) place(context, `plate${each % 3}`, x + Math.sin(now / 1900 + each * 2) * 2, y + Math.sin(now / 1300 + each * 1.4) * 1.6, { strength: Math.min(1, shut * 2), turn: each * 1.9 + Math.sin(now / 2300 + each) * 0.12, size: 0.7 + 0.3 * shut });
    return true;
};

export const frostPeakLife: BoardSpec["moving"] = (context, now, stir) => {
    context.lineCap = "round";
    for (const band of [0, 1, 2]) {
        const y = 40 + band * 38 + Math.sin(now / 2400 + band * 2) * 12;
        const sky = context.createLinearGradient(960, y - 56, 960 + 4 * Math.sin(now / 3100 + band * 2), y + 56);
        for (const [stop, strength] of [[0, 0], [0.5, 0.1], [1, 0]] as const) sky.addColorStop(stop, alpha(band % 2 ? colours.accent : colours.good, strength));
        context.fillStyle = sky;
        context.fillRect(0, 0, boardWidth, 260);
    }
    const swims = now / 5200;
    context.save();
    context.translate(872 + Math.cos(swims) * 34, 676 + Math.sin(swims) * 20);
    context.rotate(Math.atan2(Math.cos(swims) * 20, -Math.sin(swims) * 34));
    for (const [along, wide, high] of [[4, 22, 7], [-16, 10, 3.4], [-26, 4, 8]]) disc(context, "rgba(14, 58, 104, 0.16)", along, 0, wide, high);
    context.restore();
    for (const reach of [64, 36]) drawGlow(context, 1190, 512, reach + Math.sin(now / 900) * 4, "#39cfff");
    river(context, now);
    [[1584, 718], [1600, 728], [1572, 744], [1590, 752], [1612, 758]].forEach(([x, y], light) => drawGlow(context, x, y, 11 + 5 * Math.sin(now / 500 + light * 2), ["#ff5a50", "#ffd35a", "#63b5f2"][light % 3]));
    downhill(context, now);
    lift(context, now);
    reindeer(context, now, stir);
    yeti(context, now, stir);
    narwhal(context, now);
    angler(context, now, stir);
    strike(context, now, stir);
    const since = Math.min(stir.since(1010, 790), now % 17000);
    const raised = ease(clamp(since / 260, 0, 1)) * (1 - ease(clamp((since - 1100) / 320, 0, 1)));
    place(context, "hat", 1010 + raised * 10, 773 - raised * 17, { turn: raised * 0.5 });
    skaters(context, now, stir);
    for (const [who, x] of [1562, 1622].entries()) place(context, `guest${who}`, x, 806 - hopOf(now, stir.joy(1594, 752), 14, who), { under: 9 });
    for (const [x, y, size] of [[1542, 803, 0.7], [1642, 820, 0.8], [1696, 749, 0.7], [511, 304, 0.7], [66, 684, 0.8]]) drawPlume(context, steam, x, y, now + x * 94, 0.44 * size, { strong: 0.9 });
    const [beat, blend, high] = [Math.floor(now / 170), (now / 170) % 1, 1 + 0.1 * Math.sin(now / 130)];
    place(context, `flame${beat % 3}`, 303, 790, { size: 1.08, high });
    place(context, `flame${(beat + 1) % 3}`, 303, 790, { size: 1.08, strength: blend, high });
    drawGlow(context, 303, 782, 34 + Math.sin(now / 210) * 4, "#ffb347");
    train(context, now);
    context.fillStyle = "rgba(255, 255, 255, 0.85)";
    context.beginPath();
    for (let flake = 0; flake < 70; flake++) {
        const [x, y, reach] = [(flake * 197.3 + Math.sin(now / 2000 + flake) * 24) % boardWidth, ((now / (9000 + (flake % 7) * 900) + flake * 0.37) % 1) * boardHeight, 1.3 + (flake % 3) * 0.5];
        context.moveTo(x + reach, y);
        context.arc(x, y, reach, 0, Math.PI * 2);
    }
    context.fill();
};

export const frostPeakLamps: BoardSpec["lamps"] = [[500, 350, 48], [1550, 332, 44], [1580, 580, 78], [1524, 763, 48], [1686, 799, 48], [1530, 849, 48], [1626, 865, 52], [1776, 958, 60], [270, 726, 46], [336, 752, 46], [740, 812, 34], [303, 788, 72], [50, 738, 50], [634, 700, 34], [1590, 740, 86], [1476, 748, 34], [1736, 738, 34], [1572, 856, 34], [1696, 936, 34]];

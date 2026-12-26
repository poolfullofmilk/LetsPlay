import { clamp } from "../../Geometry.ts";
import { playerColours } from "../../Players.ts";
import { colours, drawGlow } from "../../Theme.ts";
import { chick, hen, horse } from "../Beasts.ts";
import { sides } from "../Clay.ts";
import { agave, longhorn, prickly, saguaro, tumbleweed, waterTower } from "../DesertLand.ts";
import type { Stand } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { person } from "../Folk.ts";
import type { Sky, Spot } from "../Front.ts";
import { flatToy, Front, Place, showToy, standing, toned } from "../Front.ts";
import { armchair } from "../Indoors.ts";
import { barrel, crate } from "../IsleModels.ts";
import { colourOf } from "../Isle.ts";
import { locomotive } from "../LakeLand.ts";
import { noteThing } from "../Light.ts";
import { church, tuft } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { trough } from "../Outdoors.ts";
import { brass, fieldstone, whole } from "../Props.ts";
import { drawPlume, drawPuff } from "../Smoke.ts";
import type { Wanted } from "../Toys.ts";
import { drawToyLayer, inMood, keepToys } from "../Toys.ts";
import { openBarrel, outhouse, westBank, westBarber, westSaloon, westSheriff, westStable } from "../WestLand.ts";

type Paint = CanvasRenderingContext2D;
const sundown: Sky = { bands: ["#3f3c74", "#7c5590", "#d07277", "#f59a5c", "#ffcf82"], haze: "#dc9a78", reach: 7600, cloud: "#c48a7e", sun: ["#ffd07a", "#ffdf9e", 0.75], mood: { lamp: [-0.5, 0.66, 0.56], tint: [1.14, 0.9, 0.74], dome: [0.42, 0.38, 0.52], front: 1.4, exposure: 1.08 } };
export const town = new Front({ foot: 742, horizon: 575, sky: sundown, sun: [488, 470, 48], seed: 45 });

const scale = 2;
const set = (place: Place, mould: Mould, px: number, row: number, { size = 1, z = 0, ...rest }: Stand): Spot => {
    const spot = place.at(px, row);
    return place.put(mould, px, row, { size: (scale * size) / spot.grown, z: (scale * z) / spot.grown, ...rest }, spot);
};
const within = ({ x, y, z }: Spot, turn: number, [atX, atY, up]: Vec): Vec => [x + scale * (atX * Math.cos(turn) - atY * Math.sin(turn)), y + scale * (atX * Math.sin(turn) + atY * Math.cos(turn)), z + scale * up];
const add = ({ toys }: Place, home: Spot, turn: number, mould: Mould, at: Vec, { size = 1, turn: own = 0, ...rest }: Stand): void => {
    const [x, y, z] = within(home, turn, at);
    toys.put(mould, x, y, { z, size: scale * size, turn: turn + own, ...rest });
};
const depthOf = (place: Place, row: number): number => -place.at(960, row).y;

const dirt = (x: number, away: number): string => toned("#93603f", "#bd8a58", clamp(0.2 + 0.5 * clamp(1 - Math.abs(x - 960) / 520, 0, 1) + 0.9 * lumps(x / 190, away / 240, 4), 0, 1));
const land = (place: Place, skin: Skin): void => place.ground(skin, { rough: 0.3, toneAt: dirt });
const rut = (place: Place, home: number, seed: number): void => {
    const { toys } = place;
    const [steps, across] = [96, [[-1, 0.2, 0.5, -0.12], [-0.6, 1.4, 1, 0], [-0.3, 0, 0, 0.26], [0.3, 0, 0, -0.26], [0.6, 1.4, 1, 0], [1, 0.2, 0.5, 0.12]] as const];
    const tones = ["#7d5036", "#c8965f"] as const;
    toys.loose.wear({ kind: "sand", colour: "#ffffff" });
    toys.loose.weave(across.length, steps, (side, step) => {
        const away = -1050 + (step / (steps - 1)) * 3100;
        const [out, up, tone, lean] = across[side];
        const x = 960 + home + 15 * Math.sin(away / 330 + seed) + 6 * Math.sin(away / 90 + seed * 2) + out * 15;
        const worn = 0.55 + lumps(away / 150, seed, 2);
        toys.loose.dye(colourOf(place.tone(toned(dirt(x, away), tones[tone > 0.5 ? 1 : 0], 0.42 * worn), away)));
        toys.loose.corner(x, -away, toys.heightAt(x, -away) + 0.4 + up * worn, lean, 0, 1);
    });
};

const butte = (place: Place, px: number, wide: number, high: number, seed: number): void => {
    const away = 4400 + seed * 160;
    const { x, grown } = place.on(px, 584, away);
    place.toys.loose.within(placed(moved(x, -away, -30), sized(grown)), () => {
        for (let [base, layer] = [0, 0]; base < high; layer++) {
            const [thick, step] = [high * (0.09 + 0.08 * ((layer * 5 + seed) % 3)), 1.06 - 0.5 * (base / high) ** 1.6 - (layer % 2) * 0.05];
            const loop = Array.from({ length: 34 }, (_, side): Flat => {
                const [east, south] = [Math.cos((side / 34) * whole), Math.sin((side / 34) * whole)];
                const reach = step * (1 + 0.4 * lumps(east * 1.5 + seed, south * 1.5, seed) + 0.16 * lumps(east * 5, south * 5, seed + layer));
                return [east * wide * reach, south * wide * 0.6 * reach];
            });
            place.toys.loose.slab({ kind: "stone", colour: place.tone(["#c2704a", "#9c4a3a", "#cf8a5c", "#8c4038"][(layer + seed) % 4], away) }, [loop], base, thick + 2, 3);
            base += thick;
        }
    });
};
const railway = (place: Place): Spot => {
    const { toys } = place;
    const spot = place.at(1306, 655);
    toys.loose.within(placed(moved(spot.x, spot.y), spun(-0.46)), () => {
        toys.loose.box({ kind: "sand", colour: place.tone("#6f5546", 1100) }, 420, 0, -4, 1180, 118, 9, 4);
        for (let tie = 0; tie < 46; tie++) toys.loose.box({ kind: "wood", colour: place.tone(["#6b4a38", "#5a3d30", "#7b5641"][tie % 3], 1100), along: 1 }, tie * 25 - 150, 0, 3, 11, 92, 6, 1);
        for (const side of sides) toys.loose.box({ kind: "metal", colour: "#b9a08c" }, 420, side * 31, 8, 1180, 5, 7, 1.4);
    });
    return spot;
};

const hiding: readonly (readonly [Look, number, number])[] = [
    [{ head: "bob", hair: "#77492d", shirt: "#b86a78" }, -58, 0.5],
    [{ head: "cowboy", hat: "#6a4a35", shirt: "#7a95ab", beard: "moustache" }, 12, 0.3],
    [{ head: "bowler", hat: "#3a3540", shirt: "#d8c49a", beard: "full" }, 58, 0.1],
];
export const layTown = (place: Place): void => {
    const { toys } = place;
    toys.blades = 7;
    place.range([[-200, 548], [30, 540], [86, 470], [300, 462], [348, 532], [470, 540], [500, 500], [640, 494], [672, 546], [800, 552], [1010, 548], [1060, 470], [1236, 462], [1284, 536], [1420, 545], [1450, 505], [1600, 498], [1640, 548], [2120, 540]], 9000, { colour: "#94506a", snow: "#b0626a", line: 0.62, soft: 4, rough: 0.2, kind: "clay" });
    land(place, { kind: "sand", colour: "#a87a4c" });
    for (const [home, seed] of [[-176, 1], [-62, 1.2], [58, 4], [170, 4.3]]) rut(place, home, seed);
    const engine = railway(place);
    set(place, locomotive(true), 1306, 655, { size: 1, turn: Math.PI - 0.46, tint: "#39505c", other: "#b8432f", z: 4 });
    toys.light(within(engine, Math.PI - 0.46, [94, 0, 20]), 460, "#ffc56a", 1.3);
    for (const [px, wide, high, seed] of [[1262, 92, 118, 1], [1106, 46, 52, 4], [1636, 118, 146, 2], [1530, 50, 84, 7], [566, 70, 66, 5]]) butte(place, px, wide, high, seed);
    set(place, waterTower(), 1356, 634, { size: 1.05, turn: 0.2 });

    const spots = {
        saloon: set(place, westSaloon(), 240, 826, { turn: -0.74 }),
        sheriff: set(place, westSheriff(), 508, 738, { turn: -0.66 }),
        barber: set(place, westBarber(), 590, 688, { turn: -0.6, other: "#b5443a" }),
        stable: set(place, westStable(), 1748, 826, { turn: 0.72 }),
        bank: set(place, westBank(), 1430, 734, { turn: 0.66 }),
    };
    set(place, church(true), 678, 640, { size: 1.34, turn: -0.4, tint: "#d9c5ac", other: "#6a4c60" });
    set(place, outhouse(), 1532, 804, { turn: 0.3 });

    for (const [look, x, turn] of hiding) add(place, spots.saloon, -0.74, person({ ...look, legs: "floor", arms: "lap" }), [x, 25, 61], { turn });
    toys.light(within(spots.saloon, -0.74, [0, 34, 30]), 330, "#ffb45c", 0.7);
    toys.light(within(spots.sheriff, -0.66, [-30, 34, 30]), 230, "#ffb45c", 0.5);
    toys.light(within(spots.barber, -0.6, [0, 40, 30]), 230, "#ffb45c", 0.5);
    toys.light(within(spots.stable, 0.72, [10, 30, 30]), 330, "#ffb45c", 0.7);
    toys.light(within(spots.bank, 0.66, [0, 40, 34]), 260, "#ffb45c", 0.5);
    add(place, spots.sheriff, -0.66, armchair(2), [30, 17, 7], { size: 0.72, tint: "#8d3b32" });
    add(place, spots.sheriff, -0.66, person({ legs: "sit", arms: "lap", head: "cowboy", hat: "#a07a4c", shirt: "#8f4a3c", trousers: "#43506a", beard: "moustache", asleep: true }), [30, 20, 12], { leaning: 0.05 });
    add(place, spots.bank, 0.66, person({ build: 2, head: "top", hat: "#37323c", shirt: "#4a3f4d", trousers: "#37323c", beard: "moustache", glasses: true }), [-30, 9, 0], { turn: -0.2 });

    for (const [variant, px, row, size] of [[1, 1150, 668, 0.72], [5, 1612, 700, 1.1]] as const) set(place, saguaro(variant), px, row, { size, turn: px });
    set(place, hen(1, true), 1322, 812, { size: 0.5, turn: 0.5 });
    for (const [px, row, turn] of [[1290, 826, 0.9], [1356, 822, 2.6], [1372, 806, -0.4], [1338, 832, 1.8]]) set(place, chick(), px, row, { size: 0.32, turn });
    place.strew([tuft, (look) => fieldstone(look), tuft], 34, [420, 640, 1500, 700], { size: [0.5, 0.9], tints: ["#9a8a4e", "#a87a56", "#8d8248"], apart: 30, clumps: 1.6 });
    for (const [left, right] of [[380, 700], [1230, 1560]]) place.strew([tuft, (look) => fieldstone(look), tuft], 10, [left, 780, right, 870], { size: [0.7, 1.2], tints: ["#a08c50", "#9c7355", "#8d8248"], apart: 46, clumps: 1.6 });
};

const hewn: Skin = { kind: "wood", colour: "#855a3b" };
const black: Skin = { kind: "enamel", colour: "#38434c" };
const rope: Skin = { kind: "cloth", colour: "#c9a76c" };
const arch = (mould: Mould): void => {
    for (const side of sides) {
        const x = 960 + side * 226;
        mould.box({ ...hewn, along: 2 }, x, 520, -14, 28, 446, 28, 5);
        mould.box({ kind: "metal", colour: "#6a625e" }, x, 729, -17, 34, 26, 34, 3);
        mould.within(placed(moved(x - side * 39, 354, -8), spun(side * 0.785)), () => mould.box({ kind: "painted", colour: "#744b33" }, 0, 0, 0, 114, 15, 16, 4));
        for (let turn = 0; turn < 4; turn++) mould.tube(rope, ([[-17, 17], [17, 17], [17, -17], [-17, -17], [-17, 17]] as const).map(([out, z], at): Vec => [x + out, 331 + turn * 5.4 - (at % 4 ? 2 : 0), z]), 2.9, 7);
        for (const y of [406, 640]) mould.ball({ kind: "metal", colour: "#6a625e" }, x, y, 14, 4.4, 4.4, 2.6);
        for (let link = 0; link < 3; link++) mould.tube({ kind: "metal", colour: "#8b8580" }, Array.from({ length: 13 }, (_, step): Vec => {
            const [out, down] = [Math.cos((step / 12) * whole) * 4.8, Math.sin((step / 12) * whole) * 7.6];
            return [960 + side * 60 + (link % 2 ? 0 : out), 329 + link * 10 + down, link % 2 ? out : 0];
        }), 1.9, 6);
    }
    mould.box(hewn, 960, 308, -18, 540, 31, 36, 6);
    for (const side of sides) for (const x of [226, 60]) mould.box({ kind: "metal", colour: "#6a625e" }, 960 + side * x, 308, -20, x > 100 ? 11 : 15, 34, 40, 2);
    mould.within(placed(moved(960, 310, 18), sized(1.62), spun(Math.PI / 2, 0)), () => longhorn(mould));
};
const housing = (mould: Mould): void => {
    mould.box(black, 960, 704, -58, 168, 44, 56, 9);
    mould.box(brass, 960, 706, -3, 88, 17, 2.4, 2);
    for (const side of sides) mould.ball(brass, 960 + side * 64, 706, -2, 4.4, 4.4, 3);
    mould.slab(black, [[[842, 414], [888, 352], [1032, 352], [1078, 414]]], -54, 50, 7);
    for (let slot = 0; slot < 3; slot++) mould.box({ kind: "enamel", colour: "#232b31" }, 960, 364 + slot * 12, -5, 104 + slot * 22, 5, 2.4, 1);
    mould.box(black, 960, 350, -48, 158, 9, 44, 3);
    mould.within(moved(960, 540, -22), () => {
        mould.lathe(black, 0, 0, -44, eased([[0, 0], [160, 0], [173, 14], [173, 46], [164, 58], [0, 58]], [0, 6, 8, 8, 3, 0]), 100);
        mould.lathe(brass, 0, 0, 8, eased([[147, 0], [147, 8], [151, 14], [159, 14], [163, 8], [163, 0]], 2.4), 110);
        for (let bolt = 0; bolt < 12; bolt++) mould.ball({ kind: "metal", colour: "#a07a34" }, Math.cos(bolt * 0.5236 + 0.26) * 155.4, Math.sin(bolt * 0.5236 + 0.26) * 155.4, 21.4, 3.4, 3.4, 2.2);
    });
};
const bench = (mould: Mould, count: number): void => {
    const [left, long] = [960 - ((count - 1) * 104) / 2, (count - 1) * 104];
    for (const [at, x] of [left - 70, 960, left + long + 70].entries()) {
        mould.box({ kind: "wood", colour: ["#7c5237", "#8a5f40", "#744b33"][at], along: 2 }, x, 1000, -17, 16, 66, 15, 3);
        mould.box({ kind: "metal", colour: "#6a625e" }, x, 965, -19, 9, 19, 21, 1.6);
    }
    mould.box({ kind: "wood", colour: "#94653f" }, 960, 965, -19, long + 192, 15, 20, 4);
};
const corners = (place: Place): void => {
    const hidden = set(place, openBarrel(), 246, 986, { size: 1.3 });
    set(place, person({ head: "bowler", hat: "#3f3a44", hair: "#77492d", shirt: "#c4977c", beard: "moustache", arms: "lap" }), 246, 986, { size: 0.86, z: -1.6, turn: 0.28 });
    for (const side of sides) {
        const [x, y, z] = within(hidden, 0.28, [side * 5.6, 5.6, 23.4]);
        place.toys.loose.ball({ kind: "clay", colour: "#ecb98f" }, x, y, z, 5, 4.4, 3.6);
    }
    set(place, barrel(), 148, 962, { size: 1.5, turn: 1 });
    set(place, crate(), 332, 1002, { size: 1.32, turn: -0.3 });
    set(place, prickly(2), 46, 996, { size: 0.9, turn: 0.4 });
    set(place, horse(2, "drink"), 1650, 958, { size: 1, turn: 0.2 });
    set(place, trough(), 1766, 992, { size: 0.78, turn: Math.PI - 0.05 });
    set(place, person({ build: 0, head: "straw", hat: "#cfa352", hair: "#a55f3d", shirt: "#7a95ab" }), 1797, 964, { size: 0.98, turn: -0.3 });
    set(place, agave(0), 1612, 1008, { size: 0.5 });
    place.strew([tuft, (look) => fieldstone(look), tuft], 12, [0, 930, 390, 1020], { size: [1, 1.7], tints: ["#a08c50", "#9c7355", "#8d8248"], apart: 40 });
    place.strew([tuft, (look) => fieldstone(look), tuft], 12, [1540, 930, 1920, 1020], { size: [1, 1.7], tints: ["#a08c50", "#9c7355", "#8d8248"], apart: 40 });
};
export const layGate = (place: Place): void => {
    land(place, { kind: "shadow", colour: "#ffffff" });
    place.flat(() => { arch(place.toys.loose); housing(place.toys.loose); });
    corners(place);
};
const benchFoot = 1020;
export const drawBench = (context: Paint, count: number): boolean => drawToyLayer(context, "quickBench", `bench ${count}`, (toys) => {
    const place = new Place(toys, town);
    land(place, { kind: "shadow", colour: "#ffffff" });
    place.flat(() => bench(toys.loose, count), depthOf(place, benchFoot));
}, town.mood, { ...town.view, view: { ...town.view.view, focus: town.reachOf(benchFoot) } });

const doorsOf = (step: number): Wanted => ({ key: `quick doors ${step}`, box: [150, 130, 40], floats: true, build: standing((toys) => toys.loose.within(placed(sized(2.5), spun(-0.48)), () => {
    for (const side of sides) toys.loose.within(placed(moved(side * 15, 0, 9), spun((side * step * Math.PI) / 18)), () => {
        const teal: Skin = { kind: "painted", colour: "#2c5f5d" };
        toys.loose.box(teal, side * -7.3, 0, 0, 14, 2, 26, 0.8);
        for (let slat = 0; slat < 5; slat++) toys.loose.box({ ...teal, colour: "#43827e" }, side * -7.3, 1.2, 3 + slat * 4.4, 10, 1.4, 2.8, 0.6);
    });
}), 0.12) });
const doorSteps = Array.from({ length: 11 }, (_, step) => doorsOf(step - 5));
const vultures = Array.from({ length: 7 }, (_, step): Wanted => flatToy(`quick buzzard ${step}`, [70, 44], (mould) => {
    const [dark, lift] = [{ kind: "clay", colour: "#3f2a36" } as const, -4 + step * 3.4];
    for (const side of sides) mould.sheet(dark, 9, 4, (out, down) => [side * out * 27, -Math.sin(out * 2.2) * 5 - lift * out * out + (down - 0.3) * (9 - 5 * out) * (1 - 0.3 * Math.sin(out * 26) * down), 2 - out], side);
    mould.ball(dark, 0, 0, 2, 3.4, 6, 3);
    mould.ball({ kind: "clay", colour: "#b5524a" }, 0, 6, 3, 2, 2.4, 2);
}));
const weed: Wanted = { key: "quick weed", box: [64, 64], floats: true, build: tumbleweed };
const drawWeed = (context: Paint, x: number, foot: number, size: number): void => {
    const reach = 23 * size;
    const hop = Math.abs(Math.sin(x / (130 * size))) * reach * 0.42;
    town.cast(context, x, foot, reach * 2, reach * 2, { up: hop, strength: 0.5 });
    for (let puff = 1; puff < 4; puff++) {
        context.globalAlpha = 0.62 - puff * 0.14;
        drawPuff(context, "#d3aa7c", puff, x - puff * reach * 0.8, foot - puff * 5, reach * (0.3 + 0.24 * puff), 0.4 * Math.sin(x / reach / 2));
    }
    context.globalAlpha = 1;
    showToy(context, weed, x, foot - reach - hop, { turn: x / reach, size });
};
export const drawStreetLife = (context: Paint, now: number): void => inMood(town.mood, () => {
    town.hazed(context, 600, () => {
        for (const [x, y, reach, late] of [[1130, 216, 150, 0], [1262, 250, 110, 2.4], [470, 262, 120, 4.1]]) {
            const turn = now / 4200 + late;
            const beat = ((now / 160 + late * 9) % 26) - 14;
            showToy(context, vultures[beat > 0 ? Math.round(3 + 3 * Math.sin((beat / 12) * whole)) : 4], x + Math.cos(turn) * reach, y + Math.sin(turn) * reach * 0.26, { turn: -Math.cos(turn) * 0.24, others: () => vultures });
        }
        drawPlume(context, ["#f2d3bb", "#b98689"], 1240, 543, now, 1.3, { count: 10, takes: 7200, wind: 1.3 });
        drawGlow(context, 1214, 592, 50 + 5 * Math.sin(now / 210), "#ffd27a");
    });
    const swing = (now % 9000) / 1000;
    const angle = swing < 4 ? 5 * Math.exp(-swing * 0.9) * Math.sin(swing * 5.2) : 0;
    showToy(context, doorSteps[Math.round(angle) + 5], 249, 812, { others: () => doorSteps });
    drawWeed(context, ((now * 0.11 + 700) % 2700) - 60, 862, 1.1);
    drawWeed(context, ((now * 0.15 + 1500) % 2420) - 250, 916, 1.45);
});

const lensOf = (tone: string, glow: number): Wanted => flatToy(`quick lens ${tone}`, [312, 312], (mould) => mould.lathe(glow ? { kind: "glow", colour: tone, glow } : { kind: "enamel", colour: tone }, 0, 0, -8, eased([[151, 0], [150, 3], [138, 9], [134, 5], [116, 11], [112, 7], [77, 13], [73, 9], [0, 15]], [0, 1, 2, 1, 2, 1, 2, 1, 0]), 120));
const cross = flatToy("quick cross", [200, 200], (mould) => sides.forEach((side) => mould.within(spun(side * 0.785), () => mould.box({ kind: "enamel", colour: "#241d22" }, 0, 0, 7 + side, 206, 30, 9, 4))));
export const lampToy = (context: Paint, tone: string, isLit: boolean): boolean => {
    const isShown = showToy(context, lensOf(tone, isLit ? 0.14 : 0), 960, 540);
    noteThing(context, 960, 540, 150, 150, -9);
    return isShown;
};
export const crossToy = (context: Paint): boolean => showToy(context, cross, 960, 540);

const flask = (mould: Mould, colour: string): void => {
    mould.lathe({ kind: "glass", colour }, 0, 0, 0, eased([[0, 0], [15.4, 0], [17, 3], [17, 34], [13, 44], [6.6, 50], [6, 64], [7.6, 65], [7.6, 69], [0, 69]], [0, 2, 2, 8, 5, 4, 1, 0.8, 0.8, 0]), 30);
    mould.lathe({ kind: "wood", colour: "#a97e52" }, 0, 0, 67, eased([[0, 0], [5.4, 0], [6, 8], [0, 8.6]], [0, 0.6, 1.4, 0]), 14);
    mould.lathe({ kind: "paper", colour: "#dccba8" }, 0, 0, 6.4, eased([[17, 0], [17.7, 0.4], [17.7, 28.4], [17, 28.8]], 0.3), 30);
};
const bottleOf = (colour: string, lies: boolean): Wanted => lies
    ? flatToy(`quick bottle ${colour} lies`, [100, 60], (mould) => mould.within(placed(spun(-Math.PI / 2), moved(0, 37), spun(Math.PI / 2, 0)), () => flask(mould, colour)))
    : flatToy(`quick bottle ${colour}`, [60, 100], (mould) => mould.within(placed(moved(0, 37), spun(Math.PI / 2, 0)), () => flask(mould, colour)));
export const bottleToy = (context: Paint, colour: string, lies: boolean): boolean => showToy(context, bottleOf(colour, lies), lies ? -9 : 0, lies ? -14 : -37);
const shards: readonly (readonly Flat[])[] = [[[-8, 5], [7, 6], [1, -8]], [[-9, 3], [2, 6], [9, -2], [-2, -6]], [[-6, 7], [6, 3], [4, -9]], [[-7, 5], [7, 4], [6, -5], [-6, -4]]];
const shardOf = (colour: string, shape: number): Wanted => flatToy(`quick shard ${shape === 3 ? "paper" : colour} ${shape}`, [46, 56], (mould) => {
    if (shape === 4) return mould.within(placed(moved(0, 16), spun(Math.PI / 2, 0)), () => {
        mould.lathe({ kind: "glass", colour }, 0, 0, 0, eased([[9, -2], [11.4, 0], [6.6, 8], [6, 20], [7.6, 21], [7.6, 25], [0, 25]], [0, 2, 5, 1, 0.8, 0.8, 0]), 24);
        mould.lathe({ kind: "wood", colour: "#a97e52" }, 0, 0, 23, eased([[0, 0], [5.4, 0], [6, 8], [0, 8.6]], [0, 0.6, 1.4, 0]), 14);
    });
    mould.within(spun([0.55, -0.5, 0.6, 0][shape], shape === 1 ? 1 : 0), () => mould.slab(shape === 3 ? { kind: "paper", colour: "#dccba8" } : { kind: "glass", colour }, [shards[shape]], -1.4, 4, 1.4));
});
export const shardToy = (context: Paint, colour: string, shape: number, x: number, y: number, turn: number, size: number): boolean => showToy(context, shardOf(colour, shape), x, y, { turn, size });
const kept = [cross, ...[colours.good, colours.warning, colours.accent].map((tone) => lensOf(tone, 0.14)), shardOf("", 3), ...playerColours.flatMap((colour) => [bottleOf(colour, false), bottleOf(colour, true), ...[0, 1, 2, 4].map((shape) => shardOf(colour, shape))])];
export const readyBottles = (context: Paint): boolean => keepToys(context, kept, 1, true);

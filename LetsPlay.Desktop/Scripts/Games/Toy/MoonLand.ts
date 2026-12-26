import type { Point, Random } from "../Contract.ts";
import { clamp, mix } from "../Geometry.ts";
import type { Course } from "../MiniGames/MiniGolf.ts";
import { between } from "../Random.ts";
import { type Paint, shade } from "../Scenery.ts";
import { mouse } from "./Beasts.ts";
import { clay, gloss } from "./Clay.ts";
import type { Diorama } from "./Diorama.ts";
import type { Coat, Ground, Laid, Lake, Land, Thing } from "./GolfCourse.ts";
import { along, closed, curbDown, curbHigh, drop, hoop, layBorder, layGround, layRing, markSpot, of, soft } from "./GolfCourse.ts";
import { blend, colourOf } from "./Isle.ts";
import { crystal, curve, flower, model, rock, tree } from "./Models.ts";
import { alien, antenna, astronaut, burrow, cheese, cloth, den, earth, flagged, foil, gems, grey, habitat, headed, hut, jar, lander, landing, lime, lit, looped, meter, orange, pit, porthole, red, robot, rocket, rocky, rover, satellite, saucer, shine, signpost, socked, solar, starry, steel, supplies, swimmer, telescope, tones, white } from "./MoonModels.ts";
import type { Flat, Mould, Ridge, Skin, Vec } from "./Mould.ts";
import { areaOf, eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { Field } from "./Outlines.ts";
import { graded, ink, luck, pendant, whole } from "./Props.ts";
import { duck } from "./Sweets.ts";
import type { Build } from "./Toys.ts";
import { drawToy, isFinding } from "./Toys.ts";

const dishPhases = 25;
const dish = (phase: number): Build => (toys) =>
    toys.upright(0, 0, 0, () => {
        const { loose } = toys;
        loose.within(placed(spun(mix(-1.05, 1.05, phase / (dishPhases - 1))), spun(-0.8, 0)), () => {
            loose.lathe(grey, 0, 0, -9, eased([[0, 0], [8, 0], [9, 8], [0, 10]], [0, 1.4, 2, 0]), 20);
            loose.lathe(white, 0, 0, 0, eased([[0, -2], [15, 1], [28, 9], [29.4, 11], [27, 11.4], [14, 4.4], [0, 2.6]], [0, 6, 1, 0.8, 1, 6, 0], 4), 44);
            loose.tube(orange, looped(28.6, 11, 28.6, 40), 2.2, 9);
            loose.lathe(gloss("#8fc6e4"), 0, 0, 0.5, eased([[15, 4.8], [0, 2.8]], [0, 0]), 36);
            for (let strut = 0; strut < 3; strut++) loose.tube(steel, [[Math.cos(strut * 2.1 + 0.5) * 21, Math.sin(strut * 2.1 + 0.5) * 21, 8], [0, 0, 25]], 0.9, 6);
            loose.ball(red, 0, 0, 26, 4);
        });
    });
const hopper: Build = (toys) => toys.put(astronaut("hop", tones[1]), 0, 0, { z: 0, size: 1.3 });
const peeker = (isShut: boolean): Build => (toys) =>
    toys.upright(0, 0, 0, () => {
        const { loose } = toys;
        loose.ball(lime, 0, 0, 4, 11, 9, 12);
        for (const side of [-1, 1]) {
            loose.tube(lime, curve([side * 9, 0, 9], [side * 18, 3, 12], [side * 20, 7, 6], 6), 3, 8);
            loose.ball(lime, side * 20, 8, 6, 4);
        }
        loose.within(moved(0, 0, 22), () => headed(loose, 0, isShut));
    });
const footOf = (size: number): number => 62 - 22 / size;
const denAt: Flat = [114, -8];
const hutAt: Flat = [-118, -40];
const hopAt: Flat = [-76, 36];
export const moonLife = (context: Paint, { mark }: Course, now: number, clearAt: (x: number, y: number) => number): void => {
    const { size } = mark;
    const at = ([across, down]: Flat, up = 0): Point => markSpot(mark, footOf(size) + down, 1, [across, 0, up]);
    const show = ({ x, y }: Point, turn: number, draw: () => void): void => {
        context.save();
        context.translate(x, y);
        context.rotate(turn);
        context.scale(size, size);
        draw();
        context.restore();
    };
    const pan = (phase: number) => ({ key: `moon dish ${phase}`, box: [84, 92, 10] as const, build: dish(phase), floats: true });
    const { key, box, build } = pan(Math.round((0.5 - 0.5 * Math.cos(now / 2900)) * (dishPhases - 1)));
    show(at(hutAt, 48), 0, () => void drawToy(context, key, 0, 0, box, build, { floats: true, others: () => Array.from({ length: dishPhases }, (_, phase) => pan(phase)) }));

    const cycle = (now / 9000) % 1;
    const out = Math.max(soft(cycle / 0.05) * soft((0.4 - cycle) / 0.05), 0.42 * soft((cycle - 0.56) / 0.04) * soft((0.74 - cycle) / 0.04));
    if (out > 0.02 || isFinding()) {
        const { x, y } = at(denAt, 12);
        context.save();
        context.beginPath();
        context.ellipse(x, y, 31 * size, 24.8 * size, 0, 0, Math.PI);
        context.lineTo(x - 70 * size, y - 120 * size);
        context.lineTo(x + 70 * size, y - 120 * size);
        context.closePath();
        context.clip();
        const isShut = now % 3100 < 170;
        show({ x, y: y + (52 - 50 * out) * size }, 0.09 * Math.sin(now / 700), () => void drawToy(context, `moon alien ${isShut}`, 0, 0, [80, 90, 18], peeker(isShut), { floats: true, others: () => [true, false].map((shut) => ({ key: `moon alien ${shut}`, box: [80, 90, 18], build: peeker(shut), floats: true })) }));
        context.restore();
    }

    const air = clamp(((now / 4300) % 1) / 0.72, 0, 1);
    const high = 4 * air * (1 - air) * 54 * size;
    const { x, y } = at(hopAt);
    shade(context, x + high * 0.5, y + high * 0.24 - 2 * size, (20 + high * 0.08) * size, (9 + high * 0.04) * size, 0, 0.3 - high * 0.002);
    show({ x, y: y - high }, 0.12 * Math.sin(air * whole), () => void drawToy(context, "moon hopper", 0, 0, [96, 104, 24], hopper, { floats: true, steady: true }));

    const share = (now / 26000 + 0.3) % 1;
    const [flyX, flyY] = [mix(-120, 2040, share), 236 - 128 * Math.sin(share * Math.PI) ** 0.7];
    const clear = clearAt(flyX, flyY + 24);
    context.save();
    context.globalAlpha = clear;
    shade(context, flyX + 58, flyY + 92, 46, 13, -0.2, 0.2);
    context.translate(flyX, flyY);
    context.rotate(0.16 * Math.sin(now / 2300));
    drawToy(context, "moon satellite", 0, 0, [150, 96], satellite, { floats: true, steady: true });
    context.restore();
};
const drive = (toys: Diorama, x: number, y: number, z: number, size: number, turn: number): void => {
    toys.put(rover(), x, y, { z, size, turn });
    toys.copy(astronaut("steer", tones[3]), placed(moved(x, y, z), sized(size, size * toys.squash, size * toys.squash), spun(turn), moved(-9, 8.6, 17), spun(-Math.PI / 2)));
};
const things: readonly Thing[] = [
    ["crystals", (toys, x, y, z, random, place) => {
        const tint = of(gems, place);
        toys.put(crystal(place), x, y, { z: z - 1, size: between(random, 1.15, 1.45), turn: random() * 6, tint });
        toys.put(crystal(place + 2), x + (place % 2 ? -30 : 28), y + 10, { z: z - 1, size: between(random, 0.6, 0.8), turn: random() * 6, tint: of(gems, place + (place % 3 ? 0 : 1)) });
        toys.put(rock(place), x + (place % 2 ? 24 : -26), y + 8, { z: z - 2, size: 0.72, turn: place, tint: of(rocky, place) });
        toys.light([x, y + 8, z + 26], 96, tint, 0.2);
    }],
    ["rocks", (toys, x, y, z, random, place) => {
        for (const [part, [across, down, size]] of ([[0, 0, 1.9], [34, 9, 1.05], [-29, 11, 0.8]] as const).slice(0, 2 + (place % 2)).entries()) toys.put(rock(place + part), x + across, y + down, { z: z - 3, size: size * between(random, 0.88, 1.1), turn: random() * 6, tint: of(rocky, place + part) });
    }],
    ["solar", (toys, x, y, z, random, place) => toys.put(solar(place), x, y, { z, size: between(random, 1.02, 1.14), turn: between(random, -0.16, 0.16) })],
    ["habitat", (toys, x, y, z, random, place) => toys.put(habitat(place), x, y, { z, size: between(random, 1.16, 1.28), turn: between(random, -0.22, 0.22) })],
    ["antenna", (toys, x, y, z, random, place) => toys.put(antenna(place), x, y, { z, size: between(random, 1.1, 1.25), turn: between(random, -0.3, 0.3) })],
    ["supplies", (toys, x, y, z, random, place) => toys.put(supplies(place), x, y, { z, size: between(random, 1.08, 1.2), turn: between(random, -0.24, 0.24) })],
    ["robot", (toys, x, y, z, random, place) => toys.put(robot(place), x, y, { z, size: between(random, 1.12, 1.24), turn: between(random, -0.4, 0.4) })],
    ["pit", (toys, x, y, z, random, place) => toys.put(pit(place), x, y, { z, size: between(random, 1.05, 1.2), turn: between(random, -0.2, 0.2) })],
    ["jar", (toys, x, y, z, random, place) => toys.put(jar(place), x, y, { z, size: between(random, 1.1, 1.24), turn: between(random, -0.2, 0.2) })],
    ["lander", (toys, x, y, z, random) => toys.put(lander(), x, y, { z, size: between(random, 1.08, 1.18), turn: between(random, -0.24, 0.24) })],
    ["telescope", (toys, x, y, z, random, place) => {
        toys.put(telescope(), x + 6, y - 4, { z, size: 1.16, turn: place % 2 ? Math.PI : 0 });
        if (place % 2) toys.put(alien(0), x - 38, y + 5, { z, size: 1.05, turn: 0.4 });
        else toys.put(astronaut("look", tones[4]), x - 36, y + 6, { z, size: 1.16, turn: -0.9 });
    }],
    ["signs", (toys, x, y, z, random, place) => toys.put(signpost(place), x, y, { z, size: between(random, 1.05, 1.16), turn: between(random, -0.16, 0.16) })],
];
const slime = ["#a9f6e2", "#4fdcd6", "#22a7c4"] as const;
const domed = (share: number): number => 7 + 14 * Math.max(0, 1 - share * share) ** 0.62;
const coat: Coat = {
    felt: ["#4f9f86", "#5bab92"],
    curb: { kind: "enamel", colour: "#dedae8" },
    deco: (toys, line, random) =>
        along(line, () => between(random, 33, 41), (x, y, turn, place) => {
            if (place % 3 === 1) {
                for (const aside of [-6.4, 6.4]) hoop(toys, { kind: "metal", colour: "#8d93ab" }, x + Math.cos(turn) * aside, y + Math.sin(turn) * aside, turn, 1.9, 0.2);
                return hoop(toys, orange, x, y, turn, 5, -2.6);
            }
            toys.loose.lathe(grey, x, y + curbDown, curbHigh - 0.6, eased([[0, 0], [6, 0], [5.4, 2.6], [0, 3]], 0.8), 14);
            toys.loose.ball(shine("#ffe09a", 0.5), x, y + curbDown, curbHigh + 2.4, 4.3, 4.3, 3.2);
        }),
    pond: slime,
    bank: clay("#cfc6dc"),
    pebbles: (toys, x, y, random, place) => {
        if (place % 6 === 2) toys.put(crystal(place), x, y, { z: -2, size: between(random, 0.34, 0.44), turn: random() * 6, tint: gems[0] });
        else toys.put(rock(place % 4), x, y, { z: -4, size: between(random, 0.42, 0.62), turn: random() * 6, tint: of(["#c7bed6", "#b0a7c6", "#d3cbde"], place) });
    },
    floats: (toys, one, other, place) => {
        if (place % 2) toys.put(duck(), other[0] - 4, other[1] + 4, { z: -12, size: 0.98, turn: 2.8 });
        else toys.put(swimmer(place / 2), other[0] - 2, other[1] + 5, { z: -10, size: 0.74 });
        for (const [across, down, reach] of [[0, 0, 7], [13, 6, 4.6], [-11, 7, 3.6], [24, -5, 3]] as const) toys.loose.ball({ kind: "glass", colour: "#8ff0e4", glow: 0.05 }, one[0] + across, one[1] + down, -9, reach, reach, reach * 0.9);
        toys.light([(one[0] + other[0]) / 2, (one[1] + other[1]) / 2, 20], Math.max(80, Math.abs(other[0] - one[0]) + 60), "#63f0e4", 0.22);
    },
    sand: ["#cdc3d4", "#a99fbb"],
    ice: ["#a4cfe8", "#cfe8f3"],
    chevron: { kind: "felt", colour: "#d8efe6" },
    band: { kind: "enamel", colour: "#e4e1eb" },
    tee: ({ loose }, x, y) => {
        const flat = (skin: Skin, z: number, ridges: readonly Flat[]) => loose.lathe(skin, x, y + 1, z, eased(ridges, 0.6), 48);
        flat(clay("#8b88ae"), -0.6, [[39, 0], [38, 3.2], [0, 3.2]]);
        flat(clay("#e2deea"), 1.6, [[29, 0], [29, 1.8], [24.6, 1.8], [24.6, 0]]);
        for (let dash = 0; dash < 12; dash++) loose.within(placed(moved(x, y + 1, 2.2), spun((dash / 12) * whole), moved(34, 0, 0)), () => loose.box(dash % 3 ? white : shine("#ffc05c", 0.3), 0, 0, 0, 3.6, 8, 1.2, 0.5));
    },
    bumper: (mould, radius) => {
        const at = (turn: number, share: number, up = 0): Vec => [Math.cos(turn) * share * radius, Math.sin(turn) * share * radius, domed(share) + up];
        mould.lathe(white, 0, 0, -1, [[radius, 0, 1, 0], [radius, 6, 1, 0], ...Array.from({ length: 11 }, (_, step): Ridge => { const share = Math.cos((step / 10) * (Math.PI / 2)); return [share * radius, domed(share) + 1, share, 0.25 + 0.75 * (1 - share)]; })], 56);
        mould.lathe(radius > 40 ? gloss("#3b98c6") : orange, 0, 0, 1, eased([[radius - 1, 0], [radius + 0.5, 0.6], [radius + 0.5, 4.4], [radius - 1, 5]], 0.6), 56);
        const visor = (across: number, down: number, grown: number): readonly [turn: number, share: number] => {
            const bend = Math.sqrt(Math.max(0, 1 - Math.abs(across * 2 - 1) ** 3.4));
            return [Math.PI / 2 + (across - 0.5) * (2.1 + grown), 0.6 + (down - 0.5) * (0.56 + grown) * bend];
        };
        mould.sheet(foil, 26, 9, (across, down) => at(...visor(across, down, 0), 1));
        const rim = Array.from({ length: 41 }, (_, step): Vec => at(...(step < 21 ? visor(step / 20, 1, 0.05) : visor((40 - step) / 20, 0, 0.05)), 1));
        mould.tube(radius > 40 ? gloss("#3b98c6") : orange, [...rim, rim[1]], radius * 0.045, 7);
        for (const [turn, share, reach] of [[2.2, 0.62, 0.085], [2, 0.54, 0.045]] as const) mould.ball(gloss("#fff8e2"), ...at(turn, share, 1.6), radius * reach * 1.5, radius * reach, 1.2);
        for (const side of [0, Math.PI]) mould.ball(grey, ...at(side, 0.8, 0.4), radius * 0.13, radius * 0.17, 3);
        mould.tube(radius > 40 ? gloss("#3b98c6") : orange, [-0.86, -0.7, -0.5, -0.3, -0.1].map((share): Vec => [0, share * radius, domed(share) + 0.6]), radius * 0.09, 9);
    },
};
type Edge = (x: number, y: number) => number;
const skyOf = ({ course: { mark } }: Laid, { farAt, lake, corner }: Ground): Edge => {
    const hole = lake && lake.y < 340 && Math.abs(lake.x - 960) > 520 ? lake : null;
    const isWide = (x: number) => (hole ? hole.x < 960 === x < 960 : mark.x > 960 === x < 960);
    const edge: Edge = (x, y) => {
        const lakeFar = lake ? Math.hypot((x - lake.x) / lake.wide, (y - lake.y) / lake.high) : 9;
        const round = (isWide(x) ? 380 : 250) - Math.hypot(x < 960 ? x + 20 : 1940 - x, (y + 40) * 1.1);
        const wide = Math.max(round, hole ? (1.16 - lakeFar) * hole.high : -999);
        if (wide < -124) return wide;
        const own = wide + 40 * lumps(x / 84, y / 74, 5.3) + 12 * lumps(x / 25, y / 23, 8.1);
        const free = Math.min(farAt(x, y) - 112, Math.hypot(x - mark.x, y - mark.y + 40 * mark.size) - 226 * mark.size - 12, corner ? Math.hypot(x - corner.x, y - corner.y) - 200 : 999);
        return Math.min(own, free, lake && !hole ? (lakeFar - 1.5) * lake.high : 999);
    };
    const isOpen = [0, 1440].map((left) => Array.from({ length: 400 }, (_, at) => edge(left + (at % 20) * 25, 92 + Math.floor(at / 20) * 16)).some((room) => room > 46));
    return (x, y) => (isOpen[x < 960 ? 0 : 1] ? edge(x, y) : -999);
};
const laySky = (toys: Diorama, { random }: Laid, edge: Edge, heightAt: Edge): void => {
    const { loose } = toys;
    const field = new Field(-140, -140, 2200, 760, 10);
    for (let at = 0; at < field.far.length; at++) field.far[at] = -edge((at % field.columns) * 10 - 140, Math.floor(at / field.columns) * 10 - 140);
    field.soften(1, 90);
    const deep = [colourOf("#141d4b"), colourOf("#20307a"), colourOf("#3a3f98"), colourOf("#5a4aa4")];
    const floor = -70;
    toys.floor = floor - 4;
    for (const found of field.contours()) {
        if (Math.abs(areaOf(found)) < 9000) continue;
        const loop = areaOf(found) > 0 ? found : found.toReversed();
        const [xs, ys] = [loop.map(([x]) => x), loop.map(([, y]) => y)];
        const [left, top] = [Math.min(...xs) - 40, Math.min(...ys) - 60];
        const [columns, rows] = [Math.ceil((Math.max(...xs) - left + 40) / 16) + 1, Math.ceil((Math.max(...ys) - top + 40) / 16) + 1];
        loose.wear({ kind: "paper", colour: "#ffffff", glow: 0.07 });
        loose.weave(columns, rows, (column, row) => {
            const [x, y] = [left + column * 16, top + row * 16];
            const milky = soft(1 - Math.abs(y - 0.5 * (left < 500 ? x : 1920 - x) - 30 + 60 * lumps(x / 130, y / 110, 3)) / 120) * (0.7 + lumps(x / 40, y / 34, 9));
            loose.dye(blend(blend(deep[0], deep[1], clamp(0.3 + 1.2 * lumps(x / 120, y / 100, 6) + 0.5, 0, 1)), blend(deep[2], deep[3], clamp(0.5 + lumps(x / 60, y / 50, 2), 0, 1)), clamp(milky, 0, 0.85)));
            loose.corner(x, y, floor, 0, 0, 1);
        });
        const rim = closed(loop);
        toys.lane(clay("#ac9dca"), rim, [[-34, -9], [-24, -3], [-13, 3], [-3, 7], [5, 7.4], [11, 3], [14, -6], [16, -34]], -drop + 8);
        along(rim, () => between(random, 12, 36), (x, y, _turn, place) => {
            if (x < -30 || x > 1950 || y < -30) return;
            const size = between(random, 0.3, 1) ** 2 * 1.15 + 0.24;
            toys.put(rock(place), x + between(random, -13, 7), y + between(random, -6, 8), { z: heightAt(x, y) - 3, size, turn: random() * 6, tint: of(rocky, place * 3) });
        });
        const spots = Array.from({ length: 900 }, (): Point => ({ x: between(random, left, Math.max(...xs)), y: between(random, -20, Math.max(...ys)) })).filter(({ x, y }) => edge(x, y) > 18);
        const best = spots.filter(({ x, y }) => x > 40 && x < 1880 && y > 84).reduce<Point | null>((most, spot) => (most && edge(most.x, most.y) - Math.abs(most.y - 200) * 0.2 > edge(spot.x, spot.y) - Math.abs(spot.y - 200) * 0.2 ? most : spot), null);
        for (const [star, { x, y }] of spots.slice(0, Math.round(spots.length / 8)).entries()) {
            if (star % 11 === 3) loose.within(placed(moved(x, y, floor + 3), spun(random() * 6)), () => loose.slab(shine(star % 2 ? "#ffe39a" : "#fff4d6", 0.3), [starry(between(random, 5, 9), 0.5)], 0, 3, 1.4));
            else loose.ball(shine(of(["#ffffff", "#cfe0ff", "#ffe8b8"], star), 0.6), x, y, floor + 1, ...((reach: number): [number, number, number] => [reach, reach, 0.8])(between(random, 0.7, 2)));
        }
        if (!best) continue;
        const room = edge(best.x, best.y);
        if ((left < 960) === (edge(70, 130) > edge(1850, 130))) {
            const size = clamp(room * 0.56, 24, 60) / 50;
            toys.put(earth(), best.x, best.y - 20, { z: floor + 14, size, turn: 0.2, leaning: 0.3 });
            toys.light([best.x, best.y - 16, floor + 60], size * 150, "#6fa8ff", 0.5);
        } else if (room > 34) loose.within(placed(moved(best.x, best.y - 16, floor + 14), sized(clamp(room * 0.3, 11, 20) / 16), sized(1, 0.8, 0.8), spun(0.4, 1)), () => {
            loose.ball(gloss("#f0b25a"), 0, 0, 0, 16);
            for (const [out, thick] of [[23, 2.6], [28, 1.4]] as const) loose.lathe(gloss("#f4dfb4"), 0, 0, 0, eased([[out - thick, 0], [out, 0.8], [out + thick, 0], [out, -0.8], [out - thick, 0]], 0.4), 48);
        });
    }
};
const inView = (x: number): number => clamp(x, 136, 1784);
const colony = (toys: Diorama, { farAt, heightAt, reachAt }: Ground, { x, y, wide, high }: Lake, random: Random): void => {
    const size = clamp(wide / 150, 0.52, 1.14);
    const inward = inView(x) - x;
    const at = (turn: number, share: number): Flat => [x + (share < 1 ? inward : 0) + Math.cos(turn) * share * reachAt(turn) * wide, y + Math.sin(turn) * share * reachAt(turn) * high];
    const stand = (mould: Mould, [atX, atY]: Flat, grown: number, turn = 0, tint?: string): void => toys.put(mould, atX, atY, { z: heightAt(atX, atY), size: grown * size, turn, tint });
    for (const [place, [turn, share]] of ([[4.12, 0.64], [4.76, 0.6], [5.42, 0.64]] as const).entries()) stand(burrow(place), at(turn, share), 1.12, [0.14, 0, -0.14][place]);
    const [[fromX, fromY], [toX, toY]] = [at(3.02, 0.7), at(0.16, 0.62)];
    const [foot, up] = [heightAt(x, y), 45 * size];
    for (const [atX, atY] of [[fromX, fromY], [toX, toY]]) {
        toys.loose.post({ kind: "wood", colour: "#a8743f" }, atX, atY, foot - 2, 2.4 * size, up + 6, 0.8);
        toys.loose.ball(shine("#ffd76a", 0.4), atX, atY, foot + up + 7 * size, 4 * size);
    }
    const sag = (share: number) => foot + up - Math.sin(share * Math.PI) * 9 * size;
    pendant(toys.loose, cloth("#f1ebe2"), [fromX, fromY, foot + up], [toX, toY, foot + up], 9 * size, 0.9);
    const count = Math.max(3, Math.floor((toX - fromX) / (24 * size)));
    for (let sock = 0; sock < count; sock++) {
        const share = (sock + 0.7) / (count + 0.4);
        toys.put(model(`moonSock${sock % 6}`, (mould) => { socked(mould, sock); mould.box({ kind: "wood", colour: "#d8b27a" }, 0, 0, -2, 1.8, 6.4, 5, 0.6); }), mix(fromX, toX, share), mix(fromY, toY, share), { z: sag(share), size: 1.16 * size, turn: sock % 2 ? 0.12 : -0.1 });
    }
    stand(alien(1), [mix(fromX, toX, 0.86), mix(fromY, toY, 0.86) + 13 * size], 1.12, -0.2);
    stand(alien(2), at(1.9, 0.56), 1.05, -0.5);
    stand(alien(3), at(1.05, 0.6), 0.86, 0.3);
    for (const [turn, share, grown, tint] of [[1.5, 0.52, 0.86, 1], [2.75, 0.84, 0.66, 0], [0.5, 0.86, 0.7, 3]] as const) {
        const spot = at(turn, share);
        stand(crystal(tint + 1), spot, grown, turn, gems[tint]);
        toys.light([spot[0], spot[1] + 6, foot + 24 * size], 90 * size, gems[tint], 0.24);
    }
    for (let turn = 0.1, place = 0; turn < whole; turn += random() < 0.3 ? between(random, 0.34, 0.56) : between(random, 0.1, 0.24), place++) {
        const [atX, atY] = at(turn, between(random, 1.02, 1.16));
        if (farAt(atX, atY) > 62) toys.put(rock(place), atX, atY, { z: heightAt(atX, atY) - 3, size: between(random, 0.36, 0.9), turn: random() * 6, tint: of(rocky, place) });
    }
};
const biome = (toys: Diorama, { x, y }: Point): void => {
    const { loose } = toys;
    const reach = 116;
    const away = x > 960 ? -1 : 1;
    toys.upright(x, y, -drop, () => {
        loose.lathe(white, 0, 0, -4, eased([[0, 0], [reach + 12, 0], [reach + 12, 12], [reach + 6, 17], [reach - 3, 17], [reach - 3, 8]], [0, 2, 4, 2, 2, 0], 4), 96);
        loose.lathe(orange, 0, 0, 2, eased([[reach + 11, 0], [reach + 13, 0], [reach + 13, 5], [reach + 11, 5]], 0.7), 96);
        loose.lathe({ kind: "grass", colour: "#7fbe55" }, 0, 0, 0, Array.from({ length: 12 }, (_, step): Ridge => [reach * (1 - step / 11), 8 + 12 * soft(step / 11), 0, 1]), 72);
        for (let lamp = 0; lamp < 20; lamp++) loose.ball(shine("#ffe09a", 0.5), Math.cos((lamp / 20) * whole) * (reach + 7), Math.sin((lamp / 20) * whole) * (reach + 7), 14, 3.6, 3.6, 2.6);
        loose.lathe({ kind: "water", colour: "#4fb6d8" }, away * -30, 44, 11.6, eased([[25, 0], [23, 1.4], [0, 1.4]], 0.4), 32);
        for (let stone = 0; stone < 13; stone++) loose.blob({ kind: "stone", colour: of(["#d8cfbf", "#c4baa9", "#e2dacb"], stone) }, away * -30 + Math.cos(stone * 0.483) * 26, 44 + Math.sin(stone * 0.483) * 25, 12, 5, 4.4, 3.4, 0.3, stone, 1.4, 11);
        for (let step = 0; step < 6; step++) loose.lathe({ kind: "stone", colour: "#dcd3c4" }, away * (96 - step * 19), 26 - 16 * Math.sin(step * 0.8), 9 + step * 1.4, eased([[8.4, 0], [7.4, 2.4], [0, 2.4]], 0.8), 14);
        for (let row = 0; row < 3; row++) {
            loose.box({ kind: "sand", colour: "#7a5a44" }, away * 34, 52 + row * 17, 9, 56 - row * 12, 10, 5, 2);
            for (let plant = 0; plant < 6 - row; plant++) loose.blob({ kind: "foliage", colour: of(["#a6d05e", "#5fa050", "#d2604a"], row) }, away * 34 + (plant - (5 - row) / 2) * 9.4, 52 + row * 17, 16, 4.4, 4.4, 4, 0.36, plant + row * 7, 2, 11);
        }
        loose.within(placed(moved(away * -54, -30, 12), sized(1.7)), () => {
            loose.tube({ kind: "wood", colour: "#8a5f3f" }, curve([0, 0, 0], [2, 0, 12], [0, 0, 24]), 3.2, 9);
            for (const [atX, atY, z, size] of [[0, 0, 36, 16], [-12, 5, 30, 11], [12, 4, 31, 11], [2, 10, 28, 10], [-3, -3, 48, 10]] as const) loose.blob({ kind: "foliage", colour: z > 40 ? "#93c760" : "#79b850" }, atX, atY, z, size, size, size * 0.86, 0.42, z, 2, 22);
            for (let apple = 0; apple < 9; apple++) loose.ball(red, Math.cos(apple * 0.8 + 0.2) * 15, 6 + Math.sin(apple * 0.8 + 0.2) * 9, 30 + 9 * luck(apple, 3), 2.3);
        });
    }, 0);
    const at = (across: number, down: number): Flat => [x + away * across, y + down * toys.squash];
    for (const [across, down, size, place] of [[14, -58, 1.5, 0], [44, -44, 1.2, 1], [-6, -84, 1.1, 2]] as const) toys.put(tree(place), ...at(across, down), { z: -drop + 10, size, turn: place, tint: of(["#6fae4e", "#8cc05a", "#5da04c"], place) });
    for (let bloom = 0; bloom < 15; bloom++) toys.put(flower(bloom), ...at(-92 + 186 * luck(bloom, 2), 4 + 26 * luck(bloom, 5) - 34 * luck(bloom, 8)), { z: -drop + 14, size: 1 + 0.4 * luck(bloom, 1), tint: of(["#e8708a", "#f3c445", "#f1ebe2", "#8f7ce0"], bloom) });
    toys.put(astronaut("wave", tones[2]), ...at(66, 14), { z: -drop + 10, size: 1.1, turn: away * -0.3 });
    toys.upright(x, y, -drop + 9, () => {
        const node = (ring: number, place: number): Vec => {
            const [turn, up] = [((place + ring / 2) / 13) * whole, ring * 0.4];
            return [Math.cos(turn) * Math.cos(up) * reach, Math.sin(turn) * Math.cos(up) * reach, 3 + Math.sin(up) * reach * 0.92];
        };
        const strut = (from: Vec, to: Vec) => loose.tube(white, [from, to], 1.8, 6);
        for (let ring = 0; ring < 4; ring++) for (let place = 0; place < 13; place++) {
            const here = node(ring, place);
            if (ring) strut(here, node(ring, place + 1));
            if (ring < 3) for (const next of [place, place - 1]) strut(here, node(ring + 1, next));
            else if (place % 2) strut(here, [0, 0, 3 + reach * 0.92]);
            loose.ball(steel, ...here, 2.9);
        }
        loose.lathe(orange, 0, 0, reach * 0.92, eased([[0, 0], [9, 0], [7, 5], [0, 6]], [0, 1, 2, 0]), 24);
        for (const [ring, place, isDown] of [[0, 7, 0], [1, 7, 1], [1, 7, 0], [1, 8, 1], [2, 7, 1], [2, 8, 0], [0, 1, 0], [1, 1, 1], [2, 12, 0]] as const) {
            const corners = isDown ? [node(ring, place), node(ring + 1, place), node(ring + 1, place - 1)] : [node(ring, place), node(ring, place + 1), node(ring + 1, place)];
            const middle = [0, 1, 2].map((axis) => (corners[0][axis] + corners[1][axis] + corners[2][axis]) / 3);
            loose.wear({ kind: "glass", colour: "#a9dcef", glow: 0.06 });
            const [first, second, third] = corners.map(([atX, atY, atZ]) => loose.corner(mix(middle[0], atX, 0.99), mix(middle[1], atY, 0.99), mix(middle[2], atZ, 0.99), middle[0], middle[1], middle[2]));
            loose.face(first, second, third);
        }
    }, 0);
    toys.light([x, y, -drop + 60], 170, "#e8ffd0", 0.24);
};
interface Crater extends Point {
    reach: number;
    turn: number;
}
const cratersOf = ({ course: { mark, spots }, random }: Laid, { farAt, lake, corner }: Ground, sky: Edge, parked?: Point): Crater[] => {
    const craters: Crater[] = [];
    const add = (count: number, least: number, most: number) => {
        for (let tries = 0, added = 0; tries < 260 && added < count; tries++) {
            const spot = { x: between(random, 0, 1920), y: between(random, 110, 1010) };
            const away = (other: Point) => Math.hypot(spot.x - other.x, spot.y - other.y);
            const room = Math.min(farAt(spot.x, spot.y) - 60, away({ x: mark.x, y: mark.y + 10 * mark.size }) - 190 * mark.size, corner ? away(corner) - 150 : 999, lake ? away(lake) - lake.wide * 1.2 : 999, parked ? away(parked) - 84 : 999, -sky(spot.x, spot.y) - 30, ...craters.map((other) => away(other) - other.reach * 1.45)) / 1.35;
            if (room < least) continue;
            craters.push({ ...spot, reach: between(random, least, Math.min(room, most)), turn: random() * 6 });
            added++;
        }
    };
    add(Math.min(3, Math.floor(spots.length / 7)), 52, 104);
    add(Math.min(5, Math.floor(spots.length / 4)), 24, 42);
    return craters;
};
const sunk = (craters: readonly Crater[], x: number, y: number): readonly [high: number, dark: number] => {
    let [high, dark] = [0, 0];
    for (const crater of craters) {
        const awayX = x - crater.x;
        const awayY = (y - crater.y) * 1.06;
        const near = Math.sqrt(awayX * awayX + awayY * awayY) / crater.reach;
        if (near > 2.6) continue;
        const turn = Math.atan2(awayY, awayX) + crater.turn;
        const far = near / (1 + 0.045 * Math.sin(turn * 3) + 0.025 * Math.sin(turn * 7 + 1));
        const [bowl, rim] = [Math.min(24, crater.reach * 0.36), 3 + crater.reach * 0.11];
        high += far < 1 ? mix(-bowl, rim, soft((far - 0.44) / 0.56) ** 1.3) + (crater.reach > 74 ? 15 * soft(1 - far / 0.26) : 0) : rim * (1 - soft((far - 1) / 0.6)) ** 1.4;
        dark += far < 1 ? 0.3 * soft((0.97 - far) / 0.24) - 0.2 * soft((far - 0.82) / 0.14) : -0.2 * (1 - soft((far - 1) / 0.3)) - (crater.reach > 50 ? 0.62 * Math.max(0, Math.sin(turn * 11) * Math.sin(turn * 6 + 2)) * soft((far - 1.05) / 0.3) * soft((2.5 - far) / 1.3) : 0);
    }
    return [high, dark];
};
const platform = (toys: Diorama, ground: Ground, { course, random }: Laid): void => {
    const { loose } = toys;
    layRing(toys, ground, course, [62, 18, 6], clay("#a99cc6"), -drop - 8, 10.4, 5);
    layRing(toys, ground, course, [45, 0, 1], gloss("#d6d2e2"), -drop - 6, 26, 2);
    layRing(toys, ground, course, [46.4, 0, 1], orange, -17, 4.4, 1.4);
    layRing(toys, ground, course, [47, 0, 1], clay("#6a7ac0"), -13, 11.4, 3);
    for (const loop of ground.outline(45, 0, 1).flat())
        along(closed(loop), () => between(random, 46, 62), (x, y, turn) => {
            const [outX, outY] = [Math.sin(turn), -Math.cos(turn)];
            if (outY < 0.42) return;
            loose.within(placed(moved(x + outX, y + outY, -25), spun(Math.atan2(outY, outX) - Math.PI / 2), spun(-Math.PI / 2, 0)), () => porthole(loose, 5, lit));
        });
    for (const loop of ground.outline(29, 0, 1).flat())
        along(closed(loop), () => between(random, 58, 92), (x, y, turn) => {
            const [outX, outY] = [Math.sin(turn), -Math.cos(turn)];
            loose.tube(clay("#4e5c9e"), [[x - outX * 16, y - outY * 16, -2], [x + outX * 15.6, y + outY * 15.6, -2]], 1.1, 5);
            for (const side of [-4.6, 4.6]) for (const far of [-11, 11]) loose.ball({ kind: "metal", colour: "#a9aed0" }, x + outX * far + Math.cos(turn) * side, y + outY * far + Math.sin(turn) * side, -1.4, 1.5, 1.5, 0.9);
        });
    layBorder(course, ground, random, [1, 38, 62, 120], (x, y, turn, place) => {
        const kind = (place * 4 + Math.floor(place / 5)) % 9;
        const small = (mould: Mould, size: number, tint?: string, way = between(random, -0.4, 0.4)) => toys.put(mould, x, y + 3, { z: -2, size, turn: way, tint });
        if (kind === 0 || kind === 5) small(crystal(place), between(random, 0.42, 0.56), of(gems, place), random() * 6);
        else if (kind === 1) small(jar(place), 0.5);
        else if (kind === 2) small(rock(place), between(random, 0.5, 0.7), of(rocky, place), random() * 6);
        else if (kind === 3) {
            loose.lathe(grey, x, y, -2, eased([[11, 0], [10, 4], [8, 4], [7, 1.6], [0, 1.6]], 0.8), 26);
            loose.lathe(ink, x, y, -1.4, eased([[7.4, 1.4], [0, 1.4]], 0), 20);
            loose.within(placed(moved(x, y + 1, 3), sized(0.5, 0.4, 0.4)), () => {
                if (place % 3 < 2) return headed(loose, 7, place % 3 === 1);
                loose.ball(white, 0, 0, 7, 13, 12.4, 12.4);
                loose.ball(foil, 0, 4, 7.6, 10, 9.6, 8.4);
                loose.tube(orange, looped(9.4, 0, 7.8).map(([atX, atZ]): Vec => [atX, 8.2, atZ + 8]), 1.6, 7);
            });
        } else if (kind === 4) small(antenna(place), 0.34);
        else if (kind === 6) loose.within(placed(moved(x, y, -1), spun(turn)), () => {
            loose.box(gloss("#ecb93f"), 0, 0, 0, 21, 13, 4, 2);
            for (const [aside, tone] of [[-5.6, "#dd5570"], [0, "#74e8ac"], [5.6, "#5fdcec"]] as const) loose.ball(shine(tone, 0.3), aside, 0, 4.4, 2.3, 2.3, 1.6);
        });
        else if (kind === 7) loose.within(placed(moved(x, y, -1.6), spun(between(random, -0.6, 0.6))), () => loose.slab(shine(of(["#ffd45c", "#ff9a7d", "#8fe3f0"], place), 0.16), [starry(9.6, 0.52)], 0, 4, 1.8));
        else {
            loose.lathe(steel, x, y, -2, eased([[9.4, 0], [9, 3.4], [6.4, 3.4], [6.4, 1.8], [0, 1.8]], 0.6), 24);
            for (const across of [-3.6, 0, 3.6]) loose.box(ink, x + across, y, -0.4, 1.8, 9 - Math.abs(across), 1.2, 0.4);
        }
    }, 30);
};
const dust = Array.from({ length: 9 }, (_, hue) =>
    graded(["#6f5f98", "#8b7bb2", "#a797c6", "#beafd8", "#d0c3e3"].map((tone, step) => `rgb(${blend(colourOf(tone), colourOf((hue < 4 ? ["#62649c", "#7a80b6", "#979fcc", "#b2b9dd", "#c8cdea"] : ["#7d6391", "#9a80ac", "#b69cc3", "#cdb6d5", "#dfcbe1"])[step]), Math.abs(hue - 4) / 4).map((part) => Math.round(part * 255)).join(", ")})`), 24).map(clay),
);
export const moonLand: Land = {
    coat,
    sign: [{ kind: "enamel", colour: "#d6d2e2" }, "#232c55"],
    basin: 24,
    relief: (x, y, seed) => 14 * lumps(x / 230, y / 170, seed),
    lay: (toys, laid, ground) => {
        const { course, random } = laid;
        const { farAt, dipAt, heightAt, lake } = ground;
        const { mark, spots } = course;
        const { loose } = toys;
        const sky = skyOf(laid, ground);
        const isLost = !!lake && sky(lake.x, lake.y) > 0;
        const isYard = (x: number, y: number, room: number) => !!lake && !isLost && Math.hypot((x - inView(lake.x)) / (lake.wide + room), (y - lake.y) / (lake.high + room)) < 1;
        const parked = spots.filter(({ x, y }) => x > 90 && x < 1830 && y < 890 && farAt(x, y) > 108 && dipAt(x, y) <= 0 && sky(x, y) < -96 && !isYard(x, y, 90) && (!ground.corner || Math.hypot(x - ground.corner.x, y - ground.corner.y) > 220)).toSorted((one, other) => Math.hypot(one.x - mark.x, one.y - mark.y) - Math.hypot(other.x - mark.x, other.y - mark.y))[0];
        const craters = cratersOf(laid, ground, sky, parked);
        const base = { x: mark.x, y: mark.y + footOf(mark.size) * mark.size };
        const [denX, denY] = [base.x + denAt[0] * mark.size, base.y + denAt[1] * mark.size];
        const moonAt = (x: number, y: number): number => {
            const [dip, near] = [dipAt(x, y), sky(x, y)];
            const rough = heightAt(x, y) + (isLost && dip > 0 ? dip * 24 - (dip < 1 ? Math.sin(dip * Math.PI) * 9 : 0) : 0) + (near > -80 ? 9 * soft(1 + near / 80) : 0) + sunk(craters, x, y)[0];
            const flat = soft(4.6 - Math.hypot(x - base.x, y - base.y + 14 * mark.size) / (46 * mark.size));
            return mix(rough, -drop, flat) - 18 * soft((44 * mark.size - Math.hypot(x - denX, y - denY)) / 9);
        };
        layGround(toys, (x, y) => {
            if (farAt(x, y) < 20) return dust[4][8];
            const tone = 0.54 + 0.8 * lumps(x / 230, y / 170, 4) + 0.26 * lumps(x / 60, y / 48, 8) - (isLost ? 0 : 0.36 * dipAt(x, y)) - 0.2 * soft(1.5 - farAt(x, y) / 66) - sunk(craters, x, y)[1];
            return dust[Math.round(4 + 4 * clamp(4 * lumps(x / 330, y / 250, 12), -1, 1))][Math.round(clamp(tone, 0, 1) * 23)];
        }, (x, y) => (farAt(x, y) < 20 ? -drop - 9 : sky(x, y) > 2 ? -400 : moonAt(x, y)), 10);
        laySky(toys, laid, sky, moonAt);
        platform(toys, ground, laid);
        if (lake && !isLost) colony(toys, ground, lake, random);
        const isPitted = (x: number, y: number, room: number) => craters.some((crater) => Math.hypot(x - crater.x, y - crater.y) < crater.reach * 1.2 + room);
        const isOpen = (x: number, y: number, room = 62) => farAt(x, y) > room && dipAt(x, y) <= 0 && sky(x, y) < -26 && !isPitted(x, y, 0);
        const isBase = (x: number, y: number) => Math.hypot(x - base.x, y - base.y + 6 * mark.size) < 150 * mark.size;
        const trodden = clay("#7f70a6");
        const trail = (from: Point, to: Point, bend: number, step: number, put: (x: number, y: number, turn: number, place: number) => void): number => {
            const long = Math.hypot(to.x - from.x, to.y - from.y);
            const at = (far: number): Flat => {
                const [share, aside] = [far / long, bend * Math.sin((far / long) * Math.PI * 1.5) * Math.min(1, long / 300)];
                return [mix(from.x, to.x, share) - ((to.y - from.y) / long) * aside, mix(from.y, to.y, share) + ((to.x - from.x) / long) * aside];
            };
            for (let [far, place] = [0, 0]; far < long; far += step, place++) {
                const [[x, y], [aheadX, aheadY]] = [at(far), at(far + 1)];
                if (!isOpen(x, y) || isBase(x, y)) break;
                put(x, y, Math.atan2(aheadY - y, aheadX - x), place);
            }
            const [[x, y], [aheadX, aheadY]] = [at(0), at(4)];
            return Math.atan2(aheadY - y, aheadX - x);
        };
        if (parked) {
            const spot = { x: parked.x, y: parked.y + 16 };
            const back = trail(spot, base, 60, 7, (x, y, turn, place) => {
                if (place < 6) return;
                for (const side of [-27, 27]) loose.within(placed(moved(x - Math.sin(turn) * side, y + Math.cos(turn) * side * 0.8, moonAt(x - Math.sin(turn) * side, y + Math.cos(turn) * side * 0.8) + 0.4), spun(turn)), () => loose.box(trodden, 0, 0, -0.8, 3.6, 11, 1.4, 0.6));
            });
            drive(toys, spot.x, spot.y, moonAt(spot.x, spot.y) - 1, 1.12, back + Math.PI);
        }
        for (const [from, bend] of [[{ x: base.x + 158 * mark.size, y: base.y + 54 * mark.size }, 50], [{ x: base.x - 160 * mark.size, y: base.y + 26 * mark.size }, -60]] as const) {
            const goal = spots.filter(({ x, y }) => isOpen(x, y)).toSorted((one, other) => Math.hypot(other.x - from.x, other.y - from.y) - Math.hypot(one.x - from.x, one.y - from.y))[Math.floor(random() * 3)];
            if (goal) trail(from, goal, bend, 13, (x, y, turn, place) => {
                const aside = place % 2 ? 6 : -6;
                loose.within(placed(moved(x - Math.sin(turn) * aside, y + Math.cos(turn) * aside, moonAt(x, y) + 0.3), spun(turn)), () => {
                    loose.ball(trodden, 0, 0, 0, 6.2, 3.4, 0.9);
                    for (const grip of [-3, 0, 3]) loose.box(clay("#b4a6d0"), grip, 0, 0.3, 1, 5, 0.9, 0.3);
                });
            });
        }
        for (const { x, y, reach, turn } of craters)
            for (let stone = 0; stone < reach / 6; stone++) {
                if (random() < 0.4) continue;
                const angle = turn + (stone / reach) * 6 * whole + between(random, -0.2, 0.2);
                const far = reach * between(random, 0.94, 1.16);
                const [atX, atY] = [x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.94];
                toys.put(rock(stone), atX, atY, { z: moonAt(atX, atY) - 1.4, size: between(random, 0.16, 0.44), turn: random() * 6, tint: of(rocky, stone) });
            }
        for (let stone = 0; stone < 190; stone++) {
            const [x, y] = [between(random, -10, 1930), between(random, 70, 1080)];
            if (!isOpen(x, y) || lumps(x / 120, y / 90, 21) < between(random, -0.24, 0.12)) continue;
            const z = moonAt(x, y);
            if (stone % 5 === 0) toys.put(model("moonPock", (mould) => {
                mould.lathe(clay("#9284b6"), 0, 0, 0, eased([[18, 4], [12, 1], [0, 0.6]], [0, 6, 0], 4), 26);
                mould.lathe(clay("#bcaed6"), 0, 0, 0, eased([[29, -1], [23, 2], [20, 5], [17, 4]], [0, 4, 2, 0], 3), 28);
            }), x, y, { z, size: between(random, 0.3, 0.7) });
            else toys.put(rock(stone), x, y, { z: z - 1, size: between(random, 0.16, 0.42), turn: random() * 6, tint: of(rocky, stone) });
        }
        const isNear = ({ x: atX, y: atY }: Point, x: number, y: number, room: number) => Math.hypot(x - atX, y - atY) < room;
        return (x, y) =>
            sky(x, y) > -48 ||
            isPitted(x, y, 48) ||
            (farAt(x, y) < 104 && isNear(base, x, y, 240 * mark.size)) ||
            (!!ground.corner && isNear(ground.corner, x, y, 196)) ||
            isYard(x, y, 40) ||
            (!!parked && isNear(parked, x, y, 156)) ||
            course.fans.some(({ stand }) => isNear({ x: stand.x, y: stand.y - 60 }, x, y, 92));
    },
    landmark: (toys, mark) => {
        const { x, y, size } = mark;
        const at = ([across, down]: Flat): Flat => [x + across * size, y + (footOf(size) + down) * size];
        toys.put(landing(), ...at([0, 0]), { z: -drop, size });
        toys.put(rocket(), ...at([0, -8]), { z: -drop + 3 * size, size });
        toys.put(den(), ...at(denAt), { z: -drop, size });
        toys.put(hut(), ...at(hutAt), { z: -drop, size });
        toys.top = Math.max(toys.top, 290 * size);
        toys.light([x, y + (footOf(size) + 66) * size, -drop + 46 * size], 104 * size, "#ffb45c", 0.6);
    },
    corner: biome,
    singles: [
        (toys, x, y, z) => {
            const side = x > 1790 ? -1 : 1;
            toys.put(flagged(side), x - 2 * side, y - 2, { z, size: 1.22 });
            toys.put(astronaut("plant", tones[0]), x - 12 * side, y - 14, { z, size: 1.26, turn: side * 0.1 });
            toys.put(astronaut("wave", tones[4]), x + 30 * side, y + 32, { z, size: 1.2, turn: side * -0.2 });
        },
        (toys, x, y, z) => {
            toys.loose.lathe({ kind: "felt", colour: "#5bab92" }, x + 8, y + 5, z - 6, eased([[34, 0], [32, 10], [0, 10.4]], 1), 40);
            toys.put(astronaut("putt", tones[2]), x - 10, y - 6, { z: z + 4, size: 1.26, turn: -0.5 });
            toys.loose.tube(steel, [[x + 4, y + 7, z + 27], [x + 16, y + 15, z + 5]], 1.4, 7);
            toys.loose.box(ink, x + 19, y + 16, z + 4, 9, 5, 4, 1.4);
            toys.loose.ball(gloss("#f3efe6"), x + 29, y + 16, z + 8, 4.6);
            for (const [across, down] of [[46, -20], [44, 25], [-37, 25]]) toys.loose.ball(gloss("#f3efe6"), x + across, y + down, z + 3, 4.2);
        },
        (toys, x, y, z) => {
            toys.put(saucer(), x, y, { z, size: 1.12 });
            toys.put(meter(), x + 66, y + 14, { z, size: 1.05 });
        },
        (toys, x, y, z) => {
            toys.put(cheese(), x, y, { z, size: 1.24, turn: 0.2 });
            toys.put(mouse(2, true), x - 14, y + 4, { z: z + 34, size: 1.15, turn: 2 });
        },
    ],
    berth: 108,
    things,
};

import { alpha, boardHeight, boardWidth, colours, radii } from "../../Theme.ts";
import { clay, gloss, sides } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { beetleGlass, brushOf, chameleon, compass, feather, fieldBook, flowing, inked, jungleLeaf, jungleMap, lying, magnifier, microscope, paintTin, pencilJar, pencilOf, pressed, seedPod, stormLantern, tinMug, turned, wingTray } from "../FieldCamp.ts";
import { showToy, standing } from "../Front.ts";
import type { Flat, Mould, Vec } from "../Mould.ts";
import { moved, placed, sized, spun } from "../Mould.ts";
import { of } from "../Outdoors.ts";
import { luck, whole } from "../Props.ts";
import { oblong } from "../Saloon.ts";
import { curved } from "../Sewing.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import { rise } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
interface Sheet {
    x: number;
    y: number;
    width: number;
    height: number;
}

export const camp: Partial<Mood> = { tint: [0.44, 0.56, 0.84], dome: [0.26, 0.3, 0.42], front: 2.2, contrast: 1.12, richness: 1.14, pool: [820, 520, 1400, 0.34] };
export const lamplit: Partial<Mood> = { tint: [0.72, 0.74, 0.8], front: 2.2, contrast: 1.06, richness: 1.06, pool: [820, 520, 1500, 0.24] };
const lantern = { x: 168, y: 392 };
const jar = { x: 1688, y: 690 };
const mug = { x: 1826, y: 832 };
const inks = "#4c3a2c";
const glade = ["#8a6a48", "#7d5e40", "#947250", "#84654a", "#8f7053"];
export const layCamp = (toys: Diorama): void => {
    const { loose } = toys;
    const print = toys.print();
    Object.assign(toys, { top: 260, floor: -210 });
    loose.box({ kind: "cloth", colour: "#46503a" }, 960, 540, -200, 2400, 1700, 10, 1);
    for (let scrap = 0; scrap < 26; scrap++) toys.put(jungleLeaf(1), scrap % 2 ? 1900 - 40 * luck(scrap, 1) : 20 * luck(scrap, 1), 1240 * luck(scrap, 2), { size: 0.16 + 0.1 * luck(scrap, 3), turn: scrap * 2.3, z: -180, tint: of(["#7a6236", "#5f6b38", "#86512f"], scrap) });
    let y = 58;
    for (let slat = 0; y < 1030; slat++) {
        const deep = 86 + 20 * luck(slat, 2);
        loose.box({ kind: "painted", colour: of(glade, slat * 2) }, 960, y + deep / 2, -20, 1846 - 14 * luck(slat, 5), deep, 20, 7);
        for (const x of [250, 1690]) loose.ball({ kind: "metal", colour: "#a5793a" }, x + 6 * luck(slat, 6), y + deep / 2, 0, 6.4, 6.4, 1.6);
        y += deep + 6;
    }
    for (const x of [250, 1690]) loose.box({ kind: "painted", colour: "#5d432e" }, x, 548, -50, 80, 1010, 28, 4);
    toys.light([lantern.x + 26, lantern.y + 60, 230], 1050, "#ffc27c", 2.3);
    toys.light([lantern.x, lantern.y + 40, 90], 330, "#ffcf90", 0.9);
    toys.light([1560, 640, 520], 900, "#ffc48c", 0.95);
    toys.put(stormLantern(), lantern.x, lantern.y, { turn: 0, z: 0 });
    wingTray(toys, [206, 604], -0.055);
    fieldBook(toys, print, 214, 874, 0.075);
    lying(toys, pencilOf(170), 322, 806, 1.06, 1, "#d99b32", "#d99b32", 12);
    turned(toys, print, 618, 158, -0.05, () => {
        loose.slab({ kind: "paper", colour: "#d9cba6" }, [[[-196, -72], [180, -66], [184, 80], [-190, 74]]], 0, 1.4, 0.5);
        for (const [x, bend] of [[-170, 0.6], [166, -0.7]] as const) loose.within(placed(moved(x, -58, 1.4), spun(bend)), () => loose.box({ kind: "paper", colour: "#c9a25e" }, 0, 0, 0, 46, 15, 1, 0.4));
    }, (sheet) => inked(sheet, alpha(inks, 0.6), 2, [[96, -34], [122, -36], [150, -34]], [[96, -22], [132, -23]]));
    lying(toys, pressed(0), 560, 146, 1.46, 0.98, "#6f8f4a", "#8a9c50", 1.4);
    lying(toys, pressed(2), 706, 142, 1.8, 0.62, "#7c8f4a", "#97a05a", 1.4);
    lying(toys, magnifier(), 330, 268, 1.36, 0.92, "#ffffff", "#ffffff", 2);
    for (const [from, to, reach, thick] of [[3.5, 4.7, 44, 3], [0.7, 1.2, 46, 2]] as const) loose.tube(gloss("#f4e4c4"), Array.from({ length: 13 }, (_, step): Vec => { const turn = from + ((to - from) * step) / 12; return [330 + Math.cos(turn) * reach, 268 + Math.sin(turn) * reach, 8]; }), (share) => thick * Math.sin(Math.min(0.97, share + 0.03) * Math.PI) ** 0.6, 6);
    lying(toys, feather(2), 190, 128, 0.16, 0.92, "#ffffff", "#ffffff", 2);
    loose.sheet({ kind: "cloth", colour: "#7d7650" }, 26, 16, (across, down) => {
        const fold = 24 * Math.sin(across * 10 - down * 3) * (0.3 + 0.7 * down);
        return [-70 + across * 330 - 40 * down * across, 60 + down * (330 - 285 * across ** 0.8) + fold * 0.4, 190 + fold - 40 * down];
    });
    loose.tube({ kind: "cloth", colour: "#c8b27c" }, flowing([[14, 330, 172], [52, 370, 90], [30, 400, 20], [-30, 420, 6]]), 3.4, 8);
    lying(toys, feather(0), 1296, 136, 0.12, 1.02, "#ffffff", "#ffffff", 2);
    lying(toys, feather(1), 1392, 168, -0.42, 0.7, "#ffffff", "#ffffff", 8);
    jungleMap(toys, print, 1716, 222, 0.07);
    lying(toys, compass(), 1852, 256, 0.3, 1, "#ffffff", "#ffffff", 3);
    toys.put(microscope(), 1822, 566, { size: 1.12, turn: 0.22, z: 0 });
    beetleGlass(toys, 1650, 452);
    pencilJar(toys, jar.x, jar.y);
    toys.put(tinMug(), mug.x, mug.y, { size: 0.98, z: 0, turn: 0.1, tint: "#7fa893" });
    lying(toys, paintTin(["#c4453a", "#dd7f35", "#e0b53f", "#5f9450", "#3f8f8a", "#3f74b8", "#6c558f", "#c77592", "#7b5236", "#33363c"]), 1684, 946, -0.1, 0.96);
    lying(toys, brushOf(190), 1768, 1000, -0.38, 1, "#a8402f", "#3f74b8", 20);
    for (const [kind, x, atY, turn, size] of [[2, 62, 474, 0, 0.9], [0, 268, 424, 2.6, 0.7], [3, 400, 486, 0.6, 0.8], [2, 1614, 822, 1, 0.62], [3, 1892, 668, 0.2, 0.66]] as const) toys.put(seedPod(kind), x, atY, { turn, size, z: 0 });
    for (const [kind, x, atY, z, turn, size, tint, other] of [[0, -150, 1140, 60, -0.62, 1, "#3f7440", "#37693c"], [1, 40, 1290, 40, -1.36, 1, "#4c8046", "#4c8046"], [2, 2030, -90, 150, 2.5, 1.1, "#3f7040", "#36653c"], [1, 2140, 1120, 90, 3.52, 1.1, "#477a44", "#477a44"], [0, 2030, 1250, 70, 4.0, 1, "#3f7040", "#36653c"]] as const) toys.copy(jungleLeaf(kind), placed(moved(x, atY, z), spun(turn), sized(size)), tint, other);
};

export const layPaper = (toys: Diorama, { x, y, width, height }: Sheet, dots: readonly Flat[]): void => {
    const { loose } = toys;
    const print = toys.print();
    loose.box({ kind: "shadow", colour: "#ffffff" }, boardWidth / 2, boardHeight / 2, -9, 2100, 1260, 9, 0);
    toys.light([420, 330, 420], 1500, "#ffb468", 0.75);
    loose.within(placed(moved(x + width / 2, y + height / 2 + 4, 0), spun(-0.012)), () => loose.slab({ kind: "paper", colour: "#c2a673" }, [oblong(-width / 2 - 7, -height / 2 - 7, width / 2 + 7, height / 2 + 7, 4)], 0, 2, 0.8));
    const wave = (across: number, down: number) => {
        const [near, low] = [Math.min(across, 1 - across) * width, Math.min(down, 1 - down) * height];
        return 3 + 5 * Math.exp(-low / 26) * Math.sin(across * Math.PI) * (0.6 + 0.4 * Math.sin(across * 9 + down * 4)) + 5 * Math.exp(-near / 26) * Math.sin(down * Math.PI) * (0.6 + 0.4 * Math.sin(down * 8 + across * 3));
    };
    loose.sheet({ kind: "paper", colour: "#34363a" }, 105, 79, (across, down) => { const z = wave(across, down); return [x + across * width, y + down * height + z * rise, z]; });
    print.fillStyle = colours.lineStrong;
    for (const [atX, atY] of dots) { print.beginPath(); print.arc(atX, atY, 3, 0, whole); print.fill(); }
    for (let fibre = 0; fibre < 300; fibre++) {
        const [atX, atY, turn, long] = [x + 14 + (width - 28) * ((fibre * 0.7549) % 1), y + 14 + (height - 28) * ((fibre * 0.5698) % 1), fibre * 2.4, 4 + ((fibre * 5) % 9)];
        inked(print, fibre % 3 ? "rgba(255, 244, 224, 0.045)" : "rgba(0, 0, 0, 0.12)", 1.3, [[atX, atY], [atX + Math.cos(turn) * long * 0.5 + 2, atY + Math.sin(turn) * long * 0.5], [atX + Math.cos(turn + 0.4) * long, atY + Math.sin(turn + 0.4) * long]]);
    }
    for (const [corner, [atX, atY, turn]] of ([[x, y, -0.78], [x + width, y, 0.74], [x, y + height, 0.8], [x + width, y + height, -0.76]] as const).entries()) loose.within(placed(moved(atX, atY + 6, 7), spun(turn)), () => {
        const torn = (side: number): Flat[] => Array.from({ length: 7 }, (_, step): Flat => [side * (50 + 5 * luck(corner + step, side + 3)), side * (step * 5 - 15)]);
        loose.slab({ kind: "paper", colour: "#dcbd80" }, [[...torn(1), ...torn(-1)]], 0, 1.6, 0.6);
        for (const across of [-24, 4, 21]) loose.box({ kind: "paper", colour: "#e8cd97" }, across + 3 * luck(corner, across), 0, 1, 1.6, 28, 1.2, 0.5);
    });
};

const cardOf = ({ width, height }: Sheet, isBest: boolean): Wanted => ({ key: `sketchIt card ${width} ${height} ${isBest}`, box: [width + 40, height + 44], build: ({ loose }) => {
    const [wide, high] = [width / 2, height / 2];
    loose.slab({ kind: "paper", colour: "#c2a673" }, [oblong(-wide - 4, -high - 4, wide + 4, high + 4, radii.panel + 4)], 0, 2, 0.8);
    loose.slab({ kind: "paper", colour: isBest ? "#294e40" : "#34363a" }, [oblong(-wide, -high, wide, high, radii.panel)], 2, 2.4, 1);
    loose.within(placed(moved(0, 5 - high, 4.4), spun(-0.05)), () => loose.slab({ kind: "paper", colour: "#dcbd80" }, [[...[-9, -3, 4, 10].map((y, step): Flat => [44 + 4 * luck(step, 5), y]), ...[10, 4, -3, -9].map((y, step): Flat => [-44 - 4 * luck(step, 7), y])]], 0, 1.4, 0.5));
} });
export const readyCards = (context: Paint, card: Sheet): void => inMood(lamplit, () => void keepToys(context, [false, true].map((isBest) => cardOf(card, isBest)), 1, true));
export const drawCard = (context: Paint, card: Sheet, isBest: boolean): boolean => {
    const { key, box, build } = cardOf(card, isBest);
    let isDrawn = false;
    inMood(lamplit, () => { isDrawn = drawToy(context, key, card.x + card.width / 2, card.y + card.height / 2, box, build, { steady: true }); });
    return isDrawn;
};

const torn: readonly Flat[] = [[-7, -8], [-1, -7], [5, -10], [10, -4], [7, 1], [9, 7], [1, 6], [-3, 9], [-9, 4], [-6, -1]];
const ant = (mould: Mould, phase: number, isLaden: boolean): void => {
    const skin = gloss("#5a2a1c");
    mould.blob(skin, -7.4, 0, 4.4, 5.2, 3.7, 3.5, 0, 0, 1, 14);
    mould.blob(skin, 0, 0, 4.2, 3.4, 2.2, 2.4, 0, 0, 1, 12);
    mould.blob(skin, 6.2, 0, 4.6, 3.6, 3.2, 2.8, 0, 0, 1, 12);
    for (const side of sides) {
        for (const [leg, x] of [2, 0, -2].entries()) { const swing = (((leg + (side > 0 ? 1 : 0)) % 2 ? 1 : -1) * (phase - 1)) * 2.4; mould.tube(skin, [[x, side * 2, 4], [x * 2 + swing * 0.5, side * 6, 6], [x * 3.2 + swing, side * 9.4, 0]], 0.75, 5); }
        mould.tube(skin, [[8.4, side * 1.6, 5.4], [12, side * 3.6, 7.6], [15, side * 4.4, 5.6]], 0.55, 5);
    }
    if (isLaden) mould.within(placed(moved(5, 0, 17), spun(1.05, 1), spun(0.3, 0)), () => { mould.slab(clay("#d5b981"), [torn], 0, 1.2, 0.4); mould.slab(clay("#5f8c48"), [torn.map(([x, y]): Flat => [x * 0.9 + 0.6, y * 0.86])], 0.8, 1, 0.4); });
};
const antSteps = 16;
const antOf = (turn: number, phase: number, isLaden: boolean): Wanted => ({ key: `sketchIt ant ${turn} ${phase} ${isLaden}`, box: [64, 68, 8], build: (toys) => toys.loose.within(placed(sized(1.3), spun((turn / antSteps) * whole)), () => ant(toys.loose, phase, isLaden)) });
const ants = Array.from({ length: antSteps * 6 }, (_, place) => antOf(place % antSteps, Math.floor(place / antSteps) % 3, place >= antSteps * 3));
const trail = curved([[1610, 300], [1580, 344], [1556, 400], [1566, 470], [1550, 560], [1566, 640], [1580, 720], [1560, 790], [1546, 866], [1560, 940], [1546, 1010], [1560, 1090]], 9);
const reached = trail.reduce<number[]>((far, [x, y], place) => [...far, place ? far[place - 1] + Math.hypot(x - trail[place - 1][0], y - trail[place - 1][1]) : 0], []);
const long = reached[reached.length - 1];
const onTrail = (far: number, aside: number): readonly [x: number, y: number, turn: number] => {
    const next = Math.max(1, reached.findIndex((each) => each >= far));
    const [[fromX, fromY], [toX, toY]] = [trail[next - 1], trail[next]];
    const [share, step] = [(far - reached[next - 1]) / (reached[next] - reached[next - 1]), Math.hypot(toX - fromX, toY - fromY)];
    return [fromX + (toX - fromX) * share - ((toY - fromY) / step) * aside, fromY + (toY - fromY) * share + ((toX - fromX) / step) * aside, Math.atan2(toY - fromY, toX - fromX)];
};
const drawAnts = (context: Paint, now: number): void => {
    for (const [isLaden, count, speed] of [[true, 11, 0.034], [false, 7, 0.046]] as const)
        for (let place = 0; place < count; place++) {
            const run = (now * speed + ((place + 0.55 * luck(place, isLaden ? 21 : 22)) / count) * long) % long;
            const [x, y, turn] = onTrail(isLaden ? run : long - run, isLaden ? -10 : 11);
            const way = Math.round(((turn + (isLaden ? 0 : Math.PI) + 0.16 * Math.sin(now / 300 + place * 2)) / whole) * antSteps + antSteps * 2) % antSteps;
            const { key, box, build } = antOf(way, Math.floor(now / 90 + place) % 3, isLaden);
            drawToy(context, key, x, y, box, build, { steady: true, others: () => ants });
        }
};

const chameleonOf = (isAwake: boolean): Wanted => ({ key: `sketchIt chameleon ${isAwake}`, box: [240, 170, 0, 6], floats: true, build: standing((toys) => toys.copy(chameleon(isAwake), moved(0, 0, 0)), 0.34) });
const eyeOf: Wanted = { key: "sketchIt eye", box: [26, 26], floats: true, build: (toys) => toys.facing(0, 0, 0, () => { toys.loose.blob(clay("#8fbd55"), 0, 0, 0, 9.6, 9.6, 6, 0, 0, 1, 20); toys.loose.ball(gloss("#f3e3ac"), 2.6, 0, 3.4, 5, 5, 3.6); toys.loose.ball(gloss("#241c1a"), 4, 0, 5.4, 2.7, 2.7, 2.6); }) };

const wings = [0, 1, 2, 3].map((phase): Wanted => ({ key: `sketchIt moth ${phase}`, box: [64, 56], floats: true, build: standing((toys) => {
    const { loose } = toys;
    const flap = [1.15, 0.5, -0.15, 0.5][phase];
    loose.blob({ kind: "felt", colour: "#8a6f52" }, 0, 0, 0, 3.4, 9, 3.6, 0.1, 1, 1, 12);
    for (const side of sides) loose.within(placed(spun(side * -flap, 1), sized(side, 1, 1)), () => {
        for (const [spots, tone] of [[[[1, -7], [15, -12], [22, -8], [17, 2], [2, 2]], "#d8bf94"], [[[1, 0], [15, 1], [17, 8], [9, 13], [1, 7]], "#c2a273"]] as const) loose.slab({ kind: "felt", colour: tone }, [spots], 0, 1.4, 0.6);
        loose.ball({ kind: "felt", colour: "#7a5638" }, 14, -5, 1.6, 2.4, 2.4, 0.6);
    });
}, 0.7) }));

export const stirCamp = (context: Paint, now: number, pen: { x: number; y: number } | null): void => {
    inMood(lamplit, () => {
        keepToys(context, [eyeOf], 1, true);
        drawAnts(context, now);
        const breath = 1 + 0.012 * Math.sin(now / 700);
        const { key, box, build } = chameleonOf(pen !== null);
        const [x, y] = [jar.x + 6, jar.y - 92];
        context.save();
        context.translate(x, y + 26);
        context.scale(1, breath);
        const isDrawn = drawToy(context, key, 0, -26, box, build, { floats: true, steady: true, others: () => [false, true].map(chameleonOf) });
        if (isDrawn && pen) showToy(context, eyeOf, -57, -46, { turn: Math.atan2(pen.y - y, pen.x - x) });
        context.restore();
        const [orbit, dip] = [now / 610, now / 270];
        const { key: moth, box: wide, build: beat } = wings[Math.floor(now / 55) % 4];
        drawToy(context, moth, lantern.x + 20 + Math.cos(orbit) * 96 + Math.sin(dip) * 14, lantern.y - 96 + Math.sin(orbit * 1.27) * 52, wide, beat, { floats: true, steady: true, others: () => wings });
    });
    drawPlume(context, "#ffe9cc", mug.x - 6, mug.y - 64, now, 0.6, { strong: 0.5, wind: 0.4 });
};

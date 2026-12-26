import type { Rectangle } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { between, seeded } from "../../Random.ts";
import { beam } from "../../Scenery.ts";
import { alpha, drawGlow, drawLayer } from "../../Theme.ts";
import type { Lane } from "../Circuit.ts";
import { caseScrew, chipSize, coilTower, drumReach, drumTower, fanBlades, fanFrame, fanWheel, flatCable, fuse, gameCartridge, ladybird, lampBead, lentil, microchip, mote, partOf, pinStrip, pinTower, printWires, resistorToy, solderer, tinCan, trimmer, tubeClamp, tubeFrame, wireRing, wiresOf } from "../Circuit.ts";
import { clay } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { flatToy, showToy } from "../Front.ts";
import type { Flat, Mould } from "../Mould.ts";
import { moved, placed, sized, spun } from "../Mould.ts";
import { brass, whole } from "../Props.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToyLayer, hasLayer, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const [top, low] = [80, 1000];
const [pane, raised] = [90, 67.5];
const [rimAt, tubeWide] = [6, 9];

const dusk: Partial<Mood> = { lamp: [-0.5, -0.3, 0.81], tint: [0.5, 0.6, 0.94], dome: [0.24, 0.31, 0.5], front: 1.8, exposure: 1, contrast: 1.1, richness: 1.12, pool: [960, 560, 1300, 0.3] };

const lanes: readonly Lane[] = [
    { lines: 6, gap: 11, spots: [[562, 402], [648, 402], [716, 470], [716, 616], [752, 652]] },
    { lines: 5, gap: 11, spots: [[866, 658], [866, 600], [798, 532], [798, 286]] },
    { lines: 8, gap: 11, spots: [[1482, 176], [1482, 300], [1376, 406], [1308, 406]] },
    { lines: 6, gap: 11, spots: [[932, 742], [1046, 742], [1190, 598], [1240, 598], [1240, 536]] },
    { lines: 5, gap: 12, spots: [[412, 586], [412, 642], [324, 730]] },
    { lines: 7, gap: 10, spots: [[150, 826], [664, 826], [738, 752]] },
    { lines: 4, gap: 11, spots: [[1310, 482], [1410, 482], [1478, 414], [1588, 414]] },
    { lines: 1, gap: 0, copper: true, spots: [[1690, 380], [1690, 520], [1772, 602], [1772, 772]] },
    { lines: 1, gap: 0, copper: true, spots: [[1846, 240], [1888, 282], [1888, 916], [1822, 960], [1420, 960]] },
    { lines: 4, gap: 11, spots: [[842, 834], [842, 890], [912, 960], [1330, 960], [1412, 878]] },
    { lines: 8, gap: 11, spots: [[426, 230], [426, 286], [412, 300]] },
    { lines: 3, gap: 12, spots: [[48, 166], [48, 704], [128, 784]] },
    { lines: 3, gap: 12, spots: [[540, 186], [1152, 186], [1252, 286], [1252, 398]] },
    { lines: 3, gap: 12, spots: [[562, 538], [606, 538], [636, 568], [636, 622]] },
    { lines: 2, gap: 13, spots: [[960, 262], [960, 420], [1086, 546], [1180, 546]] },
    { lines: 1, gap: 0, copper: true, spots: [[176, 262], [176, 420], [250, 494], [282, 494]] },
    { lines: 3, gap: 12, spots: [[100, 960], [646, 960], [774, 832]] },
];
const wires = wiresOf(lanes);

const [downtown, brain, fanAt, worker] = [[420, 450], [842, 742], [1520, 722], [1142, 396]] as const;
const chipsAt: readonly (readonly [variant: number, x: number, y: number, turn?: number])[] = [
    [4, ...brain], [3, 1240, 466], [1, 726, 250], [0, 900, 232], [5, 1084, 268], [1, 262, 770], [0, 462, 764], [1, 222, 884], [5, 420, 888], [0, 592, 884], [2, 612, 654], [2, 1140, 876], [0, 1010, 884], [2, 1040, 640, Math.PI / 2], [5, 1610, 916], [2, 300, 250], [2, 1330, 640, Math.PI / 2],
];
const drumsAt: readonly (readonly [variant: number, x: number, y: number, tone: number])[] = [
    [3, 1738, 250, 0], [1, 1668, 288, 1], [0, 1806, 306, 0], [2, 1730, 318, 2], [4, 1694, 346, 3], [1, 1838, 384, 0], [3, 1770, 398, 1], [2, 1722, 436, 0], [0, 1756, 700, 2], [1, 1814, 742, 0], [2, 1736, 764, 1], [4, 1776, 806, 3], [0, 94, 452, 1], [2, 134, 484, 0], [4, 92, 510, 3], [2, 580, 300, 2], [0, 616, 346, 0], [4, 1004, 330, 3], [2, 1010, 560, 0], [0, 136, 206, 0], [2, 90, 228, 1], [4, 672, 716, 3], [2, 1230, 726, 2], [0, 1290, 760, 0],
];
const drumTones = [["#3c509c", "#9fb0e6"], ["#624a86", "#cdb4e0"], ["#2f7280", "#a8d8dc"], ["#96603f", "#e8cba6"]] as const;
const lampsAt: readonly (readonly [x: number, y: number, tone: 0 | 1, reach?: number])[] = [[668, 330, 0], [560, 610, 1], [1096, 462, 1], [1384, 556, 0], [204, 640, 0], [1580, 330, 0], [1850, 636, 1], [980, 930, 0], [330, 930, 1], [1180, 208, 0], [1700, 908, 0], [72, 604, 1]];
const lampTones = ["#ffb45e", "#5fd6d0"] as const;

const printBoard = (toys: Diorama): void => {
    const print = toys.print(-3, 1.4);
    for (const [x, y, wide, high, colour] of [[250, 330, 340, 270, "#1c3a86"], [1590, 190, 300, 300, "#24407e"], [110, 700, 590, 270, "#1c3a86"], [1350, 552, 340, 340, "#1b3478"], [740, 640, 210, 206, "#24478f"]] as const) {
        print.fillStyle = colour;
        print.beginPath();
        print.roundRect(x, y, wide, high, 34);
        print.fill();
    }
    printWires(print, wires);
    print.strokeStyle = "#7f9ae0";
    print.lineWidth = 2;
    for (const [variant, x, y, turn = 0] of chipsAt) {
        const [wide, deep] = chipSize(variant);
        const [across, down] = turn ? [deep, wide] : [wide, deep];
        print.beginPath();
        print.roundRect(x - across / 2 - 15, y - down / 2 - 15, across + 30, down + 30, 9);
        print.stroke();
    }
    for (const [variant, x, y] of drumsAt) {
        print.beginPath();
        print.arc(x, y, drumReach(variant) + 5, 0, whole);
        print.stroke();
    }
};

const taken: readonly (readonly [left: number, top: number, right: number, low: number])[] = [
    ...chipsAt.map(([variant, x, y, turn = 0]) => {
        const [wide, deep] = turn ? chipSize(variant).toReversed() : chipSize(variant);
        return [x - wide / 2 - 22, y - deep / 2 - 26, x + wide / 2 + 22, y + deep / 2 + 24] as const;
    }),
    ...drumsAt.map(([variant, x, y]) => [x - drumReach(variant) - 14, y - drumReach(variant) - 46, x + drumReach(variant) + 14, y + drumReach(variant) + 14] as const),
    [downtown[0] - 142, downtown[1] - 170, downtown[0] + 142, downtown[1] + 132], [fanAt[0] - 150, fanAt[1] - 160, fanAt[0] + 150, fanAt[1] + 150], [worker[0] - 60, worker[1] - 70, worker[0] + 130, worker[1] + 40], [0, 0, 1920, 176], [1380, 0, 1584, 230], [330, 0, 520, 250], [850, 430, 1070, 650],
];
const layParts = (toys: Diorama): void => {
    const random = seeded(12);
    const at = (mould: Mould, x: number, y: number, turn = 0, tint?: string, other?: string, size = 1) => toys.copy(mould, placed(moved(x, y), spun(turn), sized(size)), tint, other);
    at(pinTower(0), ...downtown, 0, "#5b7fcf", "#3b539c");
    for (const [variant, x, y, turn] of chipsAt) at(microchip(variant), x, y, turn);
    for (const [variant, x, y, tone] of drumsAt) at(drumTower(variant), x, y, variant * 1.3 - 1 + (x % 5) * 0.2, ...drumTones[tone]);
    for (const [variant, x, y] of [[2, 1580, 268], [0, 1622, 330], [1, 1566, 344], [1, 204, 226], [0, 1040, 474]]) at(coilTower(variant), x, y);
    for (const [variant, x, y, turn, tint] of [[0, 1836, 556, 2.4, "#3f7a74"], [1, 1380, 262, -0.6, "#6a5a94"], [1, 112, 338, 1.1, "#3f7a74"]] as const) at(wireRing(variant), x, y, turn, tint);
    for (const [x, y, turn] of [[166, 556, 0.5], [1140, 660, 0], [1660, 480, Math.PI / 2]]) at(tinCan(), x, y, turn);
    for (const [x, y, tint] of [[86, 656, "#4a78c8"], [130, 688, "#4f8f94"], [1726, 846, "#4a78c8"], [1764, 878, "#7a62a8"], [1348, 206, "#4f8f94"]] as const) at(trimmer(), x, y, 0, tint);
    at(fuse(), 1812, 884, 0.1, undefined, undefined, 1.2);
    at(fuse(), 676, 946, -0.06);
    for (const [variant, x, y] of [[1, 426, 214], [2, 1322, 330], [0, 1010, 806], [2, 1470, 532]]) at(pinStrip(variant), x, y);
    for (const [x, y, count, turn] of [[614, 442, 4, 0], [1078, 746, 3, 0], [214, 520, 3, 0], [1540, 470, 4, 0], [906, 330, 3, Math.PI / 2], [1290, 850, 3, 0], [520, 708, 2, 0]]) {
        for (let place = 0; place < count; place++) {
            const along = place * 23 + between(random, -2, 2);
            at(resistorToy(place + (x % 4)), turn ? x + along : x + between(random, -5, 5), turn ? y : y + along, turn + (place % 2 ? Math.PI : 0), ["#c2ad86", "#8fa3c4", "#b98f74"][(x + place) % 3]);
        }
    }
    const spots: Flat[] = [];
    for (let place = 0; place < 900 && spots.length < 112; place++) {
        const [x, y] = [between(random, 24, 1896), between(random, 180, 984)];
        if (taken.some(([left, upper, right, lower]) => x > left && x < right && y > upper && y < lower) || spots.some((spot) => Math.hypot(spot[0] - x, spot[1] - y) < 34)) continue;
        spots.push([x, y]);
        const turn = random() < 0.6 ? 0 : Math.PI / 2;
        if (place % 11 === 0) at(lentil(place), x, y, between(random, -0.5, 0.5), ["#b8794a", "#5f86b8", "#8a6aa0"][place % 3]);
        else at(mote(place), x, y, turn, ["#3d4370", "#6d5848", "#33607c"][place % 3]);
    }
    for (const [x, y, tone, reach = 170] of lampsAt) {
        at(lampBead(), x, y, 0, lampTones[tone]);
        toys.light([x, y, 26], reach, lampTones[tone], 0.75);
    }
    toys.put(solderer(), ...worker, { size: 2 });
    toys.light([worker[0] + 10, worker[1] + 46, 60], 150, "#ffd9a0", 1.6);
};

const layCase = (toys: Diorama): void => {
    const { loose } = toys;
    const [back, front] = [top + raised, low + raised];
    const plastic = clay("#5b3f4a");
    loose.box(plastic, 960, back - 60, -4, 2000, 120, pane + 4, 6);
    for (const [place, y] of [22, 40, 58, 76, 94].entries()) for (const [from, to] of [[540, 1388], [1580, 1940]]) loose.box(clay(place % 2 ? "#6c4c56" : "#66464f"), (from + to) / 2, back - y - 4, pane - 3, to - from, 11, 8, 4);
    for (let place = 0; place < 15; place++) {
        const x = 560 + place * 52 + (place % 3) * 7;
        loose.box(clay("#33223a"), x, back - 1, 26, 26 + (place % 2) * 8, 3, 34, 1.4);
    }
    for (const x of [70, 330, 540, 1376, 1600, 1860]) loose.box(clay("#6c4c56"), x, back, 0, 16, 12, pane - 4, 4);
    loose.box({ kind: "wood", colour: "#a4683f" }, 960, front + 60, -4, 2000, 120, pane + 4, 7);
    loose.box(brass, 960, front + 62, pane - 2, 1990, 3.4, 4, 1);
    for (const [variant, x, y] of [[1, 26, back - 40], [2, 520, back - 36], [0, 1404, back - 100], [1, 1896, back - 44]]) toys.copy(caseScrew(variant), placed(moved(x, y, pane), sized(0.8)));

    const slotAt = 1482;
    loose.box(clay("#3b2a3c"), slotAt, back - 34, pane - 2, 172, 46, 7, 4);
    toys.copy(gameCartridge(), placed(moved(slotAt, back - 34, pane - 26), sized(0.8)), "#ffffff");
    loose.box(clay("#39406a"), slotAt, back + 13, 0, 176, 26, 46, 4);
    for (let pin = 0; pin < 15; pin++) loose.box(brass, slotAt - 77 + pin * 11, back + 26, 5, 5, 3.4, 32, 1.2);
    flatCable(loose, [[426, back + 66, 20], [426, back + 60, 38], [426, back + 42, 64], [426, back + 18, 82], [426, back - 6, pane + 2], [426, back - 24, pane + 4], [426, back - 70, pane + 4], [426, back - 130, pane + 6]], 13, 9.6, ["#b8483c", "#a27d55", "#8f6c49"]);
    loose.box(clay("#39406a"), 426, back + 66, 14, 146, 18, 12, 3);

    const [left, right, upper, lower, soft] = [rimAt - tubeWide, 1920 - rimAt + tubeWide, back + rimAt + 0.75 * tubeWide - tubeWide, front - rimAt + 0.75 * tubeWide + tubeWide, 20];
    tubeFrame(loose, [left, upper, right, lower], soft, pane + tubeWide, tubeWide);
    const clamp = (x: number, y: number, turn: number) => toys.copy(tubeClamp(), placed(moved(x, y, pane), spun(turn)));
    for (const x of [58, 296, 566, 760, 1010, 1236, 1382, 1604, 1850]) clamp(x, upper, 0);
    for (const x of [84, 330, 522, 806, 1088, 1290, 1540, 1700, 1874]) clamp(x, lower, Math.PI);
    for (const y of [300, 520, 700, 900]) {
        clamp(left, y + raised - 20, -Math.PI / 2);
        clamp(right, y + raised + 30, Math.PI / 2);
    }
    for (const x of [240, 960, 1680]) {
        toys.light([x, upper - 6, pane + 60], 300, "#ff8a6a", 0.8);
        toys.light([x, lower + 6, pane + 60], 300, "#ffa070", 0.8);
    }
    toys.light([slotAt, back + 30, pane + 90], 210, "#ffd9a8", 1);
};

const layConsole = (toys: Diorama): void => {
    toys.top = 190;
    toys.loose.box(clay("#21428f"), 960, 600, -14, 2100, 1100, 14, 1);
    printBoard(toys);
    layParts(toys);
    toys.copy(fanFrame(), moved(...fanAt));
    layCase(toys);
};

const onPane = (layer: Paint): void => {
    layer.beginPath();
    layer.roundRect(rimAt, top + rimAt, 1920 - rimAt * 2, low - top - rimAt * 2, 11);
};
const smoke = (layer: Paint): void => {
    const blur = (wide: number) => { layer.filter = `blur(${Math.round((wide * layer.canvas.width) / 1920)}px)`; };
    layer.save();
    onPane(layer);
    layer.clip();
    layer.fillStyle = "rgba(9,14,42,.37)";
    layer.fillRect(0, top, 1920, low - top);
    layer.globalCompositeOperation = "screen";
    beam(layer, "#ffe0a8", 0.5, [worker[0] + 2, worker[1] - 38], [worker[0] + 26, worker[1] + 44], 8, 70);
    blur(14);
    for (const [x, wide, strength] of [[230, 150, 0.12], [440, 46, 0.1], [1180, 210, 0.11], [1460, 60, 0.09]]) {
        const sheen = layer.createLinearGradient(0, top, 0, low);
        for (const [at, share] of [[0, 1], [0.55, 0.5], [1, 0.1]]) sheen.addColorStop(at, alpha("#9fc0ff", strength * share));
        layer.fillStyle = sheen;
        layer.beginPath();
        layer.moveTo(x, top - 20);
        layer.lineTo(x + wide, top - 20);
        layer.lineTo(x + wide - 420, low + 20);
        layer.lineTo(x - 420, low + 20);
        layer.fill();
    }
    for (const [reach, wide, strength] of [[26, 40, 0.5], [9, 14, 0.7]]) {
        blur(reach);
        layer.strokeStyle = alpha("#ff3d3a", strength);
        layer.lineWidth = wide;
        onPane(layer);
        layer.stroke();
    }
    layer.filter = "none";
    layer.restore();
};
const drawConsole = (context: Paint): boolean => {
    const [role, key] = ["lightTrails console", ""];
    const lay = (own: Paint) => drawToyLayer(own, role, key, layConsole, dusk);
    if (!hasLayer(context, role, key)) return lay(context);
    drawLayer(context, "lightTrails pane", key, (own) => {
        lay(own);
        smoke(own);
    }, null);
    return true;
};

const underGlass: Partial<Mood> = { ...dusk, exposure: 0.78 };
const phases = 5;
const wheels = Array.from({ length: phases }, (_, phase): Wanted => ({ key: `trails fan ${phase}`, box: [250, 254, 18], floats: true, build: (toys) => { toys.top = 60; toys.copy(fanWheel(), placed(moved(0, 0, 8), spun((phase / phases) * (whole / fanBlades))), "#5466a2", "#3b4470"); } }));
const beetle: Wanted = { key: "trails ladybird", box: [64, 60, 6], build: (toys) => toys.put(ladybird(), 0, 0, { size: 1 }) };

const runs = [2, 7, 13, 20, 27, 33, 40, 45, 53, 62, 65, 68].map((wire, place) => ({ wire: wires[wire], pace: 0.09 + (place % 5) * 0.022, starts: place * 377, back: place % 2 > 0, tone: place % 3 ? 0 : 1 }));

const drawLife = (context: Paint, now: number): void => {
    inMood(underGlass, () => {
        if (!keepToys(context, [...wheels, beetle], 1, true)) return;
        const turned = ((now / 5200) * whole) % (whole / fanBlades);
        const phase = Math.floor((turned / (whole / fanBlades)) * phases);
        showToy(context, wheels[phase], fanAt[0], fanAt[1] - 12, { turn: turned - (phase / phases) * (whole / fanBlades) });
        const [walked, side] = [(now / 5200) % 4, 44];
        const [edge, share] = [Math.floor(walked), clamp((walked % 1) * 1.5 - 0.25, 0, 1)];
        const spots: readonly Flat[] = [[-side, -side], [side, -side], [side, side], [-side, side]];
        const [from, to] = [spots[edge], spots[(edge + 1) % 4]];
        const bend = clamp((walked % 1) * 1.5 - 1.25, 0, 0.25) * 4 * (Math.PI / 2);
        const wiggle = share > 0 && share < 1 ? Math.sin(now / 90) * 0.06 : Math.sin(now / 260) * 0.1;
        showToy(context, beetle, brain[0] + from[0] + (to[0] - from[0]) * share, brain[1] - 14 + from[1] + (to[1] - from[1]) * share, { turn: edge * (Math.PI / 2) + bend + wiggle });
    });
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const [wide, strength, ahead] of [[7, 0.16, 46], [3, 0.6, 26]]) for (const tone of [0, 1]) {
        context.strokeStyle = alpha(lampTones[tone], strength);
        context.lineWidth = wide;
        context.beginPath();
        for (const { wire, pace, starts, back, tone: own } of runs) {
            if (own !== tone) continue;
            const gone = ((now * pace + starts) % (wire.long + 260)) - 40;
            const head = back ? wire.long - gone : gone;
            partOf(wire, head - ahead / 2, head + ahead / 2).forEach(([x, y], place) => (place ? context.lineTo(x, y) : context.moveTo(x, y)));
        }
        context.stroke();
    }
    const [tipX, tipY] = [worker[0] + 34, worker[1] + 34];
    const spark = Math.max(0, Math.sin(now / 700)) * (0.7 + 0.3 * Math.sin(now / 37));
    context.globalAlpha = 0.25 + spark * 0.75;
    drawGlow(context, tipX, tipY, 22 + spark * 12, "#ffd890");
    context.globalAlpha = 1;
    drawPlume(context, "#b9c8ee", tipX, tipY - 6, now, 0.4, { strong: 0.4, wind: 0.3, count: 5 });
    for (const [place, [x, y, tone]] of lampsAt.entries()) {
        const lit = Math.sin(now / (520 + place * 60) + place * 2);
        if (lit > 0) {
            context.globalAlpha = lit * 0.7;
            drawGlow(context, x, y - 7, 26, lampTones[tone]);
        }
    }
    context.globalAlpha = 1;
};
const drawRim = (context: Paint, now: number): void => {
    const strength = 0.12 + 0.09 * Math.sin(now / 900);
    for (const [x, y, wayX, wayY] of [[rimAt, 0, 1, 0], [1920 - rimAt, 0, -1, 0], [0, top + rimAt, 0, 1], [0, low - rimAt, 0, -1]]) {
        const [reachX, reachY] = [wayX * 54, wayY * 54];
        const light = context.createLinearGradient(x, y, x + reachX, y + reachY);
        for (const [at, share] of [[0, 1], [0.4, 0.4], [1, 0]]) light.addColorStop(at, alpha("#ff5a4c", strength * share));
        context.fillStyle = light;
        if (wayX) context.fillRect(Math.min(x, x + reachX), top + rimAt, 54, low - top - rimAt * 2);
        else context.fillRect(rimAt, Math.min(y, y + reachY), 1920 - rimAt * 2, 54);
    }
};
export const barrierToy = ({ width, height }: Rectangle): Wanted =>
    flatToy(`lightTrails barrier ${width} ${height}`, [width + 12, height + 12], (mould) => {
        mould.box(clay("#46222f"), 0, 0, 0, width - 8, height - 8, 12, 4);
        for (let line = -width / 2 + 30; line < width / 2 - 20; line += 24) mould.box(clay("#5c2c39"), line, 0, 11, 9, height - 40, 4, 2);
        tubeFrame(mould, [tubeWide - width / 2, tubeWide - height / 2, width / 2 - tubeWide, height / 2 - tubeWide], 14, 12, tubeWide);
    });
export const drawBarrier = (context: Paint, barrier: Rectangle): boolean => showToy(context, barrierToy(barrier), barrier.x + barrier.width / 2, barrier.y + barrier.height / 2);
export const drawTrailPlace = (context: Paint, now: number): boolean => {
    const isLaid = drawConsole(context);
    if (isLaid) {
        drawLife(context, now);
        drawRim(context, now);
    } else inMood(underGlass, () => keepToys(context, [...wheels, beetle], 1, true));
    return isLaid;
};

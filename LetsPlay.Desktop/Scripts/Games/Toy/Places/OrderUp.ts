import { colours, drawGlow } from "../../Theme.ts";
import { baconRasher, burgerParts, coinToy, crown, foot, friedEgg, jarToy, lidToy, patty, stubToy, trayToys } from "../Burger.ts";
import { banquette, chrome, dinerTable, fryer, griddle, ink, ivory, jukeBox, lorry, milkShake, motelSign, napkinBox, oblong, petrolPump, pieBell, plateStack, squeezeBottle, steel, sugarCube, tubesOf } from "../Diner.ts";
import type { Stand } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { guest } from "../Folk.ts";
import type { Place } from "../Front.ts";
import { flatToy, Front, showToy, standing } from "../Front.ts";
import { cup, hangingLamp, stool, utensil } from "../Indoors.ts";
import { blend, colourOf } from "../Isle.ts";
import type { Flat, Mould, Vec } from "../Mould.ts";
import { moved, placed, sized, spun } from "../Mould.ts";
import { softly } from "../Outdoors.ts";
import { every, lit, luck, skin } from "../Props.ts";
import { drawPlume } from "../Smoke.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, inMood, keepToys } from "../Toys.ts";
import { lettered } from "../WestLand.ts";

type Paint = CanvasRenderingContext2D;

const room = new Front({ foot: 1082, horizon: 663, tall: 900, seed: 12, sky: { bands: ["#101c46", "#1c3066", "#46508c", "#a0708c", "#a0708c"], haze: "#3a4a80", reach: 9000, mood: { lamp: [-0.44, 0.56, 0.7], tint: [0.96, 0.82, 0.66], dome: [0.34, 0.33, 0.43], front: 1.4, exposure: 1.06, contrast: 1.1, richness: 1.08 } } });
const [barHigh, counterHigh] = [478, 402];
const pane = { left: 1292, top: 118, right: 1920, bottom: 372 };
const lamps = [1384, 1604, 1826];
const bars = [1554, 1862];

const stand = (place: Place, mould: Mould, px: number, row: number, away: number, { size = 1, ...style }: Stand = {}): void => {
    const { x, y, z, grown } = place.on(px, row, away);
    place.toys.put(mould, x, y, { size: size * grown, z, ...style });
};
const seat = (place: Place, look: Look, px: number, row: number, away: number, size: number, turn: number): void => {
    const { x, y, z, grown } = place.on(px, row, away);
    guest(place.toys, { legs: "sit", ...look }, x, y, { size: size * grown, z, turn });
};
const lightAt = (place: Place, px: number, row: number, away: number, reach: number, colour: string, power: number): void => {
    const { x, y, z } = place.on(px, row, away);
    place.toys.light([x, y, z], reach, colour, power);
};
const levelAt = (z: number) => (px: number, row: number): Flat => {
    const grown = (room.high - z) / (row - room.eye);
    return [960 + (px - 960) * grown, 2600 * (1 - grown)];
};

const streaks = ([[1352, 19, "#ffc45c", 0.9], [1474, 44, "#e8543a", 0.7], [1666, 14, "#ffd98c", 0.9], [1764, 14, "#ffd98c", 0.9], [1714, 50, "#a03a2c", 0.5], [1896, 22, "#5a86d8", 0.6], [1236, 40, "#5a86d8", 0.4]] as const).map(([px, half, tone, strength]) => [px, half, colourOf(tone), strength] as const);
const layLot = (place: Place): void => {
    const { loose } = place.toys;
    for (const [px, row, wide, tone] of [[1400, 262, 640, "#33407a"], [1850, 250, 600, "#2b386e"], [1120, 256, 520, "#2b386e"]] as const) place.hill(tone, px, row, wide, 2700);
    for (let house = 0; house < 26; house++) { const { x, y, z, grown } = place.on(1296 + house * 25 + 12 * luck(house, 1), 284 - 9 * luck(house, 2), 2640); loose.ball(lit(luck(house, 3) > 0.7 ? "#ff9a5c" : "#ffd98c", 0.7), x, y, z, 2.2 * grown); }
    const [far, near] = [colourOf("#4a5a92"), colourOf("#1a2850")];
    loose.wear(skin("enamel", "#ffffff"));
    loose.weave(109, 22, (column, line) => {
        const [px, share] = [1120 + column * 8, line / 21];
        const { x, y, z } = place.on(px, 290 + 98 * share, 3300 - 1500 * share);
        const ripple = 0.7 + 0.3 * Math.sin(line * 1.7 + 2 * Math.sin(px * 0.05));
        loose.dye(streaks.reduce((tone, [middle, half, colour, strength]) => blend(tone, colour, strength * ripple * Math.exp(-(((px - middle) / half) ** 2)) * (1 - 0.45 * share)), blend(far, near, share)));
        loose.corner(x, y, z, 0, 0.3, 1);
    });
    stand(place, motelSign(), 1474, 332, 2600, { size: 0.96 });
    stand(place, petrolPump(), 1352, 366, 2150, { size: 1.08 });
    stand(place, lorry(), 1714, 372, 2300, { size: 1.14 });
    lightAt(place, 1352, 226, 2050, 420, "#ffd98c", 1.6);
    lightAt(place, 1718, 250, 1950, 460, "#ffc88a", 1.1);
};

const juke = [732, 600] as const;
const jukeSize = 1.34;
const layWall = (place: Place): void => {
    const { loose } = place.toys;
    place.flat(() => {
        loose.box(skin("clay", "#b98f5e"), 1300, 28, -30, 1500, 172, 30, 2);
        loose.box(skin("clay", "#b98f5e"), 712, 217, -30, 152, 314, 30, 2);
        loose.box(skin("clay", "#22626a"), 1300, 480, -30, 1500, 214, 30, 2);
        for (const y of [398, 408]) loose.box(chrome, 1300, y, 0, 1500, 4, 4, 1.6);
        for (const y of [pane.top - 5, pane.bottom + 5]) loose.box(chrome, 1300, y, -4, 1040, 12, 16, 4);
        loose.box(chrome, 788, 245, -4, 12, 266, 16, 4);
        for (const x of [1286, ...bars]) loose.box(chrome, x, 245, -4, 9, 258, 12, 3.6);
        for (const [y, tone] of [[92, "#e8322a"], [101, "#2ab5a0"]] as const) loose.tube(lit(tone, 0.34), [[640, y, 6], [2000, y, 6]], 2.6, 7);
    }, 1700);
    stand(place, jukeBox(), ...juke, 1480, { size: jukeSize });
    lightAt(place, juke[0], 410, 1330, 460, "#ff8a4a", 0.8);
    stand(place, banquette(11), 1664, 584, 1560, { size: 1.96 });
    for (const px of [1392, 1700]) stand(place, dinerTable(), px, 580, 1330, { size: 1.7 });
    stand(place, milkShake(), 1700, 474, 1330, { size: 1.05, tint: "#d98a94" });
    stand(place, squeezeBottle(), 1348, 474, 1330, { size: 0.62, tint: "#b5291f" });
    stand(place, squeezeBottle(), 1366, 472, 1340, { size: 0.62, tint: "#d9a02a" });
    stand(place, napkinBox(), 1412, 474, 1330, { size: 0.62 });
    seat(place, { shirt: "#7f9a6a", head: "flat", hat: "#6a6048", hair: "#c5beb4", beard: "moustache", glasses: true, arms: "lap", skin: "#ecb98f" }, 1660, 492, 1430, 3.5, 0.32);
    seat(place, { shirt: "#c98a94", wears: "dress", head: "curls", hair: "#ddd0b8", arms: "lap", skin: "#f0c5a0" }, 1742, 492, 1430, 3.4, -0.36);
};

const layBar = (place: Place): void => {
    const { loose } = place.toys;
    for (const px of [1392, 1526, 1690]) stand(place, stool(1), px, 626, 640, { size: 3.5, tint: "#b8362c" });
    seat(place, { build: 0, shirt: "#e0b04a", head: "pigtails", hair: "#a55f3d", arms: "lap", skin: "#f0c5a0", up: 0.12 }, 1862, 640, 610, 5.2, -0.3);
    const [left, right] = [540, 2300];
    const plan = softly([[left, 0], [right, 0], [right, -487], [left, -487]], 40, true);
    loose.slab(skin("enamel", "#1f6c6c"), [plan], barHigh - 22, 22, 4);
    for (const z of [6, 12, 18]) loose.tube(chrome, [...plan, plan[0]].map(([x, y]): Vec => [x, y, barHigh - z]), 2.4, 6);
    loose.box(skin("clay", "#1d4a50"), (left + right) / 2 + 14, -250, 0, right - left, 430, barHigh - 20, 20);
    for (let panel = 0; panel < 12; panel++) loose.box(skin("clay", "#255c61"), left + 100 + panel * 150, -34, barHigh - 118, 132, 6, 78, 5);
    loose.tube(chrome, [[left + 30, -24, barHigh - 128], [right, -24, barHigh - 128]], 3.4, 8);
    stand(place, cup(0), 1450, 586, 230, { size: 1.9, tint: "#e2d8c4", other: "#b5443a", turn: 0.6 });
    stand(place, milkShake(), 1806, 582, 260, { size: 1.5, tint: "#8a5a40" });
    for (const [px, tint] of [[1196, "#b5291f"], [1222, "#d9a02a"]] as const) stand(place, squeezeBottle(), px, 578, 330, { size: 1.05, tint });
};

const layKitchen = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    loose.box(skin("clay", "#b98f5e"), 960 - 511 - 14, -1080, 0, 28, 1240, 1290, 2);
    place.flat(() => {
        loose.box(skin("clay", "#8a7050"), 230, 300, -40, 580, 740, 34, 2);
        for (let row = 0; row < 7; row++) for (let tile = 0; tile < 10; tile++) { const [from, to] = [-76 + tile * 61 + (row % 2) * 30, Math.min(496, -18 + tile * 61 + (row % 2) * 30)]; if (to - from > 8) loose.box(skin("enamel", row === 5 ? "#2f7d78" : ["#d6c6a4", "#cdbb96", "#dccfae"][Math.floor(luck(tile, row + 2) * 3)]), (from + to) / 2, 178 + row * 30, -8, to - from, 27, 8, 3); }
    }, 470);
    place.flat(() => {
        loose.slab(skin("enamel", "#a09a90"), [softly([[92, 60], [408, 60], [470, 172], [30, 172]], 8, true)], -330, 330, 5);
        loose.box(skin("metal", "#b3764a"), 250, 180, -340, 452, 20, 350, 5);
        for (let check = 0; check < 40; check++) loose.box(skin("enamel", (check + Math.floor(check / 20)) % 2 ? "#a83226" : "#d9c8a2"), 60 + (check % 20) * 20, 142 + Math.floor(check / 20) * 18, -3, 19, 17, 4.4, 1.6);
        for (let rivet = 0; rivet < 11; rivet++) loose.ball(skin("metal", "#d39a62"), 40 + rivet * 42, 180, 10, 3, 3, 2);
        loose.box(lit("#ffdca0", 0.6), 250, 190, -300, 380, 5, 200, 2);
    }, 90);
    place.flat(() => {
        loose.box(steel, 214, 392, -10, 356, 190, 8, 3);
        for (let row = 0; row < 9; row++) for (let quilt = 0; quilt < 14 - (row % 2); quilt++) loose.within(placed(moved(45 + quilt * 26 + (row % 2) * 13, 312 + row * 20, -3), spun(Math.PI / 4)), () => loose.box(skin("enamel", "#9a958c"), 0, 0, 0, 16.6, 16.6, 4, 3));
        loose.tube(chrome, [[60, 214, 14], [470, 214, 14]], 3.2, 8);
        for (const x of [66, 464]) loose.tube(chrome, [[x, 214, 14], [x, 206, -8]], 3, 7);
        for (const x of [92, 148, 196, 260, 316, 372, 428]) loose.tube(chrome, [[x, 210, 18], [x, 230, 20], [x + 4, 236, 20]], 1.5, 5);
        for (const [at, kind] of [0, 3, 5, 1, 6, 4, 2].entries()) loose.within(placed(moved(92 + at * 56, 262, 18), spun(-Math.PI / 2 + 0.05 * Math.sin(at * 2.3))), () => toys.copy(utensil(kind), sized(2.9)));
    }, 430);
    const cooker = place.on(212, 0, 110);
    toys.put(griddle(392), cooker.x, cooker.y, { size: 1, z: 480 });
    const fat = place.on(464, 0, 110);
    toys.put(fryer(), fat.x + 8, fat.y, { size: 1, z: 480 });
    const onTop = levelAt(578);
    for (const [kind, px, row, turn] of [[0, 124, 480, 0.6], [0, 74, 485, 0.3], [1, 206, 481, 0], [1, 200, 487, 0.1], [2, 282, 484, 0.4], [0, 356, 484, 1.2]] as const) {
        const [x, y] = onTop(px, row);
        toys.put(kind === 1 ? baconRasher(px % 5) : kind === 2 ? friedEgg() : patty(), x, y, { z: 578, size: 0.32, turn });
    }
    loose.slab(skin("enamel", "#a39d93"), [[[-500, 0], [530, 0], [530, -110], [-500, -110]]], barHigh - 14, 14, 4);
    loose.box(skin("enamel", "#6a6862"), 14, -60, 0, 1030, 100, barHigh - 14, 4);
    for (let rib = 0; rib < 9; rib++) loose.tube(chrome, [[-500, -8, barHigh - 24 - rib * 12], [526, -8, barHigh - 24 - rib * 12]], 5.4, 8);
    lightAt(place, 240, 250, 240, 520, "#ffcf8e", 2.1);
};

const sign = [664, 191] as const;
const laySign = (place: Place): void => {
    const { loose } = place.toys;
    place.flat(() => {
        for (const x of [558, 770]) loose.tube(chrome, [[x, 160, 0], [x, -20, 0]], 2, 6);
        loose.slab(skin("enamel", "#251c2c"), [oblong(532, 144, 796, 238, 22)], -14, 14, 5);
        loose.tube(lit("#1fb39c", 0.34), [...oblong(542, 154, 786, 228, 15), [542, 169] as Flat].map(([x, y]): Vec => [x, y, 5]), 2.8, 7);
        loose.within(moved(0, 0, 6), () => lettered(loose, lit("#e8201c", 0.34), "DINER", ...sign, 45, 3.6));
    }, 420);
};

const layCounter = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    const at = levelAt(counterHigh);
    const edged = (left: number, top: number, right: number, bottom: number, reach: number): Flat[] => oblong(left, top, right, bottom, reach).map(([px, row]) => at(px, row));
    const well = edged(106, 780, 1814, 964, 26);
    const [near, back] = [at(960, 1130)[1], at(960, 704)[1]];
    loose.slab(skin("enamel", "#1f6c6c"), [[[-900, back], [2800, back], [2800, near], [-900, near]], well], counterHigh - 40, 40, 4);
    loose.slab(chrome, [edged(100, 774, 1820, 970, 30), well], counterHigh - 2, 6, 2.4);
    loose.slab(skin("clay", "#2a3138"), [well, edged(110, 784, 1810, 960, 23)], counterHigh - 40, 38, 0.6);
    loose.box(skin("clay", "#1e262e"), 960, at(960, 872)[1], counterHigh - 44, 2000, 640, 8, 0);
    for (const z of [8, 16, 24]) loose.tube(chrome, [[-900, back - 2, counterHigh - z], [2800, back - 2, counterHigh - z]], 2.6, 6);
    const put = (mould: Mould, px: number, row: number, style: Stand = {}): void => { const [x, y] = at(px, row); const grown = (room.high - counterHigh) / (row - room.eye); toys.put(mould, x, y, { z: counterHigh, ...style, size: (style.size ?? 1) * grown }); };
    put(plateStack(1), 960, 730, { size: 2.9 });
    put(plateStack(9, 1), 132, 752, { size: 1.12 });
    put(plateStack(6, 3), 262, 746, { size: 0.86 });
    put(napkinBox(), 566, 744);
    for (const [px, tint] of [[410, "#b5291f"], [452, "#d9a02a"]] as const) put(squeezeBottle(), px, 750, { size: 0.98, tint });
    put(pieBell(), 1250, 756, { size: 0.98 });
    for (const [px, size] of [[1452, 1], [1520, 0.92]] as const) put(milkShake(), px, 752, { size: 1.3 * size, tint: px > 1500 ? "#d98a94" : "#d6bf8c" });
    for (const [px, tint] of [[1748, "#d9a02a"], [1790, "#b5291f"]] as const) put(squeezeBottle(), px, 750, { size: 0.98, tint });
    for (const [px, tone] of [[1640, ivory], [1668, ink]] as const) { const [x, y] = at(px, 748); loose.lathe(skin("glass", "#cfd8d8"), x, y, counterHigh, [[0, 0, 0, -1], [10, 0, 0.7, -0.7], [9, 34, 1, 0], [8, 36, 0.7, 0.7]], 18); loose.lathe(tone, x, y, counterHigh + 2, [[8, 0, 1, 0], [7.4, 22, 0.7, 0.7], [0, 23, 0, 1]], 16); loose.lathe(chrome, x, y, counterHigh + 35, [[9, 0, 1, 0], [8.6, 8, 0.7, 0.7], [0, 11, 0, 1]], 18); }
    place.flat(() => loose.box(chrome, 960, 98, -6, 2200, 13, 10, 4), -150);
};

const layLamps = (place: Place): void => {
    for (const px of lamps) {
        stand(place, hangingLamp(0), px, 166, 230, { size: 3.5, tint: "#a83226" });
        lightAt(place, px, 214, 230, 560, "#ffc67e", 1.25);
    }
};

const layDiner = (place: Place): void => { for (const lay of [layLot, layWall, layBar, layKitchen, laySign, layCounter, layLamps]) lay(place); };

const driverLook: Look = { build: 2, legs: "sit", shirt: "#b0503c", trousers: "#46587a", head: "cap", hat: "#3f6a86", hair: "#7a4a2c", beard: "full", skin: "#ecb98f" };
const reaches = [[6, 11, 5], [13, 8, 8], [14, 8, 14], [14.6, 8, 20], [14, 3, 27]] as const;
const drivers = reaches.map((hand, pose): Wanted => ({ key: `diner driver ${pose}`, box: [210, 230, 66], floats: true, build: standing((toys) => guest(toys, { ...driverLook, up: pose === 4 ? 0.3 : -0.06, hands: [pose === 4 ? [[9, 2, 16], [14, 3, 27]] : [[9, 5, 6], [6, 11, 4]], [[10.4, 4, Math.min(16, 5 + hand[2] * 0.4)], hand]] }, 0, 0, { size: 5, turn: 0.1 })) }));
const cubeToy: Wanted = { key: "diner cube", box: [26, 26, 7], floats: true, build: standing((toys) => toys.put(sugarCube(), 0, 0, { turn: 0.3, size: 1.36 })) };
const beat = 2400;
const most = 11;
const drawDriver = (context: Paint, now: number): void => {
    const [step, share] = [Math.floor(now / beat) % (most + 3), (now % beat) / beat];
    const isDown = step >= most;
    const count = isDown ? most : step;
    const at = (cube: number): Flat => [1606 + 2 * Math.sin(cube * 2.1), 580 - cube * 12.8];
    const pose = isDown ? (step === most ? 4 : 0) : share < 0.55 ? 0 : 1 + Math.min(2, Math.floor(count / 3.7));
    context.save();
    context.beginPath();
    context.rect(1380, 340, 300, 217);
    context.clip();
    showToy(context, drivers[pose], 1526, 580);
    context.restore();
    const fall = isDown ? (step - most) * beat + share * beat : 0;
    for (let cube = 0; cube < count; cube++) {
        const [x, y] = at(cube);
        const [way, time] = [luck(cube, 3) - 0.4, Math.min(1, Math.max(0, fall - cube * 14) / (260 + cube * 26))];
        if (time < 1 || !isDown) showToy(context, cubeToy, x + way * time * (30 + cube * 9), y + time * time * (cube * 12.8 + 4 * luck(cube, 6)), { turn: way * time * 5 });
        else if (fall < beat * 2.4) showToy(context, cubeToy, x + way * (30 + cube * 9), 580 + 4 * luck(cube, 6), { turn: way * 5 });
    }
    if (!isDown && share > 0.55) showToy(context, cubeToy, at(count)[0], at(count)[1] - 26 * (1 - Math.min(1, (share - 0.55) / 0.35)));
};

const glowing = (context: Paint, spots: readonly (readonly [x: number, y: number, reach: number, colour: string, share: number])[]): void => {
    const base = context.globalAlpha;
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const [x, y, reach, colour, share] of spots) {
        context.globalAlpha = base * share;
        drawGlow(context, x, y, reach, colour);
    }
    context.restore();
};

const drawRain = (context: Paint, now: number): void => {
    const { left, top, right, bottom } = pane;
    const outside = (isPast: boolean): void => {
        context.beginPath();
        context.rect(left, top, right - left, bottom - top);
        for (const x of bars) context.rect(x - 5, top, 10, bottom - top);
        if (isPast) context.rect(1613, 176, 178, 182);
        else for (const x of lamps) { context.moveTo(x + 58, 170); context.ellipse(x, 170, 58, 60, 0, 0, Math.PI, true); context.closePath(); }
        context.clip("evenodd");
    };
    context.save();
    outside(true);
    const passing = every(4, (car) => {
        const [way, along] = [car % 2 ? -1 : 1, ((now / (5200 + car * 900) + car * 0.31) % 1.5) * 760 - 40];
        return [way > 0 ? left - 60 + along : right + 60 - along, car % 2 ? 296 : 290, way > 0 ? "#ffe2a4" : "#ff4a3a"] as const;
    });
    glowing(context, passing.flatMap(([x, y, tone]) => [[x, y, 30, tone, 1], [x + 15, y, 24, tone, 0.9], [x + 7, y + 30, 26, tone, 0.4], [x + 7, y + 52, 20, tone, 0.24]] as const));
    context.restore();
    context.save();
    outside(false);
    context.beginPath();
    for (let drop = 0; drop < 64; drop++) {
        const fall = (luck(drop, 1) + now / (520 + 380 * luck(drop, 2))) % 1;
        const [x, long] = [left + luck(drop, 3) * (right - left + 60), 16 + 20 * luck(drop, 4)];
        const y = top - long + fall * (bottom - top + long);
        context.moveTo(x - fall * 34, y);
        context.lineTo(x - fall * 34 - long * 0.12, y + long);
    }
    context.strokeStyle = "rgba(190, 212, 250, 0.2)";
    context.lineWidth = 1.6;
    context.stroke();
    context.restore();
};

const drawJuke = (context: Paint, now: number): void => {
    const spots = tubesOf(57);
    const [x, y] = juke;
    glowing(context, every(14, (bubble) => {
        const share = (now / 5200 + bubble * 0.137) % 1;
        const along = (bubble % 2 ? share : 1 - share) * 0.5 + (bubble % 2 ? 0 : 0.5);
        const [atX, atY] = spots[Math.min(spots.length - 1, Math.floor(along * (spots.length - 1)))];
        return [x + atX * jukeSize, y + atY * jukeSize, 9 + (bubble % 3) * 2, "#fff0c0", atY < -44 ? 0.8 * Math.sin(share * Math.PI) : 0] as const;
    }));
    glowing(context, [[x, y - 220, 180, "#ff7a4a", 0.26 + 0.06 * Math.sin(now / 700)]]);
};

export { crown, foot };
export const showPart = (context: Paint, part: number, y: number): boolean => {
    const { key, box, build } = burgerParts[part];
    const { a, b } = context.getTransform();
    return drawToy(context, key, 0, y, box, build, { floats: true, steady: Math.hypot(a, b) > context.canvas.width / 3840 });
};

export const showTray = (context: Paint, filling: number, size: number, open: number): boolean => {
    if (!showToy(context, trayToys[filling], 0, 0, { size })) return false;
    if (open >= 1) return true;
    const base = context.globalAlpha;
    context.globalAlpha = base * (1 - open);
    showToy(context, lidToy, 0, -60 * open, { size });
    context.globalAlpha = base;
    return true;
};

const paperToys = [3, 4, 5, 6, 7].map((rungs) => {
    const tall = 174 + rungs * 36;
    return flatToy(`burger paper ${rungs}`, [360, tall + 60, -tall / 2], (mould) => {
        mould.box({ kind: "shadow", colour: "#ffffff" }, 0, tall / 2, -26, 360, tall + 60, 2, 0);
        mould.sheet(skin("paper", "#ece3cc"), 57, 24, (across, down) => {
            const corner = 14 - Math.min(14, (0.5 - Math.abs(across - 0.5)) * 292);
            const top = 14 - Math.sqrt(196 - corner * corner);
            return [(across - 0.5) * 292, top + down * (tall - top) + 7 * down ** 12 * Math.sin(across * Math.PI * 14) ** 2, 12 * down ** 3 + 3 * Math.sin(across * Math.PI)];
        });
        mould.box(skin("metal", "#a3a7b0"), 0, -1, 2, 50, 20, 8, 3);
    });
});
export const showPaper = (context: Paint, rungs: number, x: number, y: number, size: number): boolean => showToy(context, paperToys[rungs - 3], x, y, { size });
export const showCoin = (context: Paint, x: number, y: number, size: number): boolean => showToy(context, coinToy, x, y + 2, { size });
export const showJar = (context: Paint, x: number, y: number): boolean => showToy(context, jarToy, x, y);
export const showStub = (context: Paint, x: number, y: number): boolean => showToy(context, stubToy, x, y);

export const drawRoadside = (context: Paint, now: number): boolean => {
    keepToys(context, [...burgerParts, ...trayToys, ...paperToys, lidToy, coinToy, jarToy, stubToy], 1, true);
    context.save();
    context.scale(0.5, 0.5);
    keepToys(context, burgerParts);
    context.restore();
    inMood(room.mood, () => keepToys(context, [...drivers, cubeToy], 1, true));
    if (!room.layer(context, "orderUp", "diner", layDiner, undefined, true)) return false;
    drawRain(context, now);
    inMood(room.mood, () => drawDriver(context, now));
    drawJuke(context, now);
    const hum = 0.85 + 0.15 * Math.sin(now / 900);
    glowing(context, [[...sign, 200, colours.danger, 0.3 * hum], ...lamps.map((x) => [x, 172, 120, "#ffd9a0", 0.34] as const)]);
    for (const [x, late] of [[96, 0], [226, 2100], [356, 900]]) drawPlume(context, "#f2ecdf", x, 474, now + late, 1.5, { strong: 0.42, wind: 0.4, count: 6 });
    return true;
};

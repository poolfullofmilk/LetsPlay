import type { Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { block, church, disc, flame, glint, house, line, mountain, pine, pool, ring, road, rocks, shadow, shape, smoke, tent, flood } from "../../Scenery.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, drawStill, ease, strokes, terrain } from "../../Theme.ts";
import { berths, frostPeakIsle, railway } from "../../Toy/FrostPeakIsle.ts";
import { frostPeakLamps, frostPeakLife, strikeAt, trainAt } from "../../Toy/FrostPeakLife.ts";
import { frostSpace, frostStep } from "../../Toy/FrostPeakModels.ts";
import { landWidth, shoreWidth } from "./Board.ts";
import type { BoardSpec, Stir } from "./Board.ts";
import { day, flowing, folk, fromHole, onCurve, ship, spotsAlong, skyLanterns } from "./Pieces.ts";
import { crackingIce } from "./Tricks.ts";

const iceRoad = (context: Paint, from: Point, to: Point) => {
    const { length, at } = spotsAlong(from, to);
    line(context, terrain.foam, 54, [at(0, 0), at(length, 0)]);
    line(context, terrain.pack, 46, [at(0, 0), at(length, 0)]);
    for (let walked = 46; walked < length - 30; walked += 96) {
        const [x, y] = at(walked, -34);
        block(context, terrain.trunk, x - 2, y - 24, 4, 26, 1);
        shape(context, colours.danger, [[x + 2, y - 24], [x + 16, y - 19], [x + 2, y - 14]]);
    }
};

const cabin = (context: Paint, x: number, y: number, size: number) => {
    house(context, x, y, size, terrain.timber, terrain.cap, true);
    block(context, terrain.trunk, x + 8 * size, y - 56 * size, 8 * size, 16 * size, 1);
};

const soot = "#2c3142";

const penguin = (context: Paint, x: number, y: number, size = 1, tilt = 0, up = 0) => {
    disc(context, "rgba(0, 0, 0, 0.18)", x, y, 9 * size, 3 * size);
    context.save();
    context.translate(x, y - up);
    context.rotate(tilt);
    context.scale(size, size);
    disc(context, soot, 0, -10, 7, 10);
    disc(context, "#ffffff", 0, -8, 4.5, 7.5);
    disc(context, soot, 0, -20, 5);
    shape(context, "#ffb52e", [[-2.6, -20], [2.6, -20], [0, -15.4]], 2);
    context.restore();
};

const strike = (context: Paint, now: number, stir: Stir) => {
    const { cheer, pins, x, slides, lies, turn } = strikeAt(now, stir);
    const hop = (index: number) => Math.abs(Math.sin(now / 150 + index)) * cheer * 13;
    pins.forEach((pin, index) => penguin(context, pin.x, pin.y, pin.size, pin.turn, hop(index) + pin.jump));
    penguin(context, x, 752, 1, turn, hop(5) + lies * 4);
    if (slides) for (let flake = 0; flake < 4; flake++) disc(context, alpha("#ffffff", 0.9 - flake * 0.2), x - 8 - flake * 9, 749 - ((flake * 7 + now / 30) % 9), 3 - flake * 0.4);
};

const narwhal = (context: Paint, now: number) => {
    const [x, y] = [812, 632];
    const age = now % 10000;
    const up = ease(clamp((age - 2000) / 900, 0, 1)) - ease(clamp((age - 6200) / 700, 0, 1));
    disc(context, "#ffffff", x, y, 27, 11);
    disc(context, "#2c6f9e", x, y, 22, 8.5);
    ring(context, alpha("#ffffff", 0.5), 1.6, x, y + 1, 12 + ((now / 90) % 9), 4 + ((now / 90) % 9) * 0.4);
    if (up) fromHole(context, x, y, 22, () => {
        const top = y + 26 - up * 36 + Math.sin(now / 420) * 1.5;
        const looks = Math.sin(now / 900) * 5;
        line(context, "#fff1c9", 3.4, [[x + looks * 0.5, top], [x + looks, top - 26]]);
        disc(context, "#7f9fd0", x, top + 12, 14, 17);
        disc(context, "#dbe7f8", x + looks, top + 18, 9, 9);
        for (const side of [-1, 1]) disc(context, soot, x + looks + side * 6, top + 8, 2);
    });
};

const angler = (context: Paint, now: number, stir: Stir) => {
    const [x, y] = [590, 712];
    const age = now % 9000;
    const tug = age > 5200 && age < 6100 ? Math.sin(now / 45) * 3 : 0;
    const pulled = ease(clamp((age - 6100) / 350, 0, 1)) * (1 - ease(clamp((age - 8500) / 400, 0, 1)));
    const hop = Math.abs(Math.sin(now / 150)) * stir.joy(x, y) * 10;
    disc(context, "#ffffff", x - 30, y + 2, 17, 8);
    disc(context, "#2c6f9e", x - 30, y + 2, 12, 5);
    block(context, day.timber, x - 9, y - 12, 18, 12, 2);
    block(context, "#ff7f5e", x - 7, y - 32 - hop, 14, 21, 5);
    disc(context, "#f6cfa4", x, y - 37 - hop, 5.5);
    block(context, "#5f7fd0", x - 6.5, y - 45 - hop, 13, 7, 3);
    const tip: Spot = [x - 28 + pulled * 4, y - 34 + tug - pulled * 18 - hop];
    line(context, day.trunk, 2.4, [[x - 6, y - 22 - hop], tip]);
    const hook: Spot = [x - 30 + pulled * Math.sin(now / 160) * 4, y + 1 - pulled * 26];
    line(context, "#ffffff", 1.2, [tip, hook]);
    if (!pulled) return disc(context, "#ff4d4d", hook[0], hook[1] + tug * 0.5, 2.6, 2);
    context.save();
    context.translate(...hook);
    context.rotate(Math.sin(now / 160) * 0.3);
    if (Math.floor(now / 9000) % 2) {
        block(context, "#8a5a3c", -4, 0, 7, 13, 2);
        block(context, "#8a5a3c", -10, 8, 13, 6, 3);
    } else {
        disc(context, "#ffa53b", 0, 9, 5, 9);
        shape(context, "#ffa53b", [[-6, 23], [0, 15], [6, 23]], 2);
        disc(context, soot, 2, 4, 1.3);
    }
    context.restore();
};

const herd = [[614, 256, 1, 1, "#d2935a"], [690, 228, -1, 1.06, "#c07f4b"], [764, 238, -1, 0.72, "#e3b078"]] as const;

const reindeer = (context: Paint, [x, y, faces, size, coat]: (typeof herd)[number], now: number, stir: Stir) => {
    const [fawn, red, horn] = [size < 1, size > 1, "#8a5a3c"];
    const graze = stir.since(x, y) < 2500 ? 0 : ease(clamp(Math.sin(now / 1900 + x) * 2 - 0.6, 0, 1));
    const up = Math.abs(Math.sin(now / 160 + x)) * stir.joy(x, y) * 14;
    const [headX, headY] = [20 + graze * 5, graze * 27 - 34 + (graze > 0.9 ? Math.sin(now / 110) : 0)];
    context.save();
    context.translate(x, y);
    context.scale(faces * size, size);
    disc(context, "rgba(0, 0, 0, 0.18)", 0, 0, 17, 4);
    context.translate(0, -up);
    for (const leg of [-11, -6, 6, 11]) block(context, horn, leg - 1.5, -14, 3, 14, 0);
    disc(context, coat, 0, -18, 15, 8);
    if (fawn) for (const [spotX, spotY] of [[-7, -20], [-1, -22], [5, -19]]) disc(context, "#fff4e2", spotX, spotY, 1.7);
    disc(context, "#ffffff", -14, -21, 3.6);
    line(context, coat, 6, [[11, -20], [headX - 3, headY + 3]]);
    if (fawn) disc(context, coat, headX - 6, headY - 5, 2.4, 5, -0.7);
    else for (const lean of [-4, 4]) line(context, horn, 2, [[headX - 3, headY - 3], [headX - 6 + lean, headY - 12], [headX - 2 + lean * 2, headY - 19]]);
    disc(context, coat, headX, headY, 6.5, 4.4, graze * 0.7);
    disc(context, soot, headX + 1, headY - 1.4, 1.2);
    if (red) drawGlow(context, headX + 6.5, headY, 13 + Math.sin(now / 420) * 5, "#ff4d4d");
    disc(context, red ? "#ff4d4d" : soot, headX + 6.5, headY, red ? 3 : 1.8);
    context.restore();
};

const yeti = (context: Paint, now: number, stir: Stir) => {
    const [x, y] = [1056, 502];
    const age = now % 9500;
    const joy = stir.joy(x, y);
    const up = Math.abs(Math.sin(now / 170)) * joy * 16;
    const held = ease(clamp((age - 2600) / 500, 0, 1));
    const flown = clamp((age - 3500) / 1500, 0, 1);
    const hit = age - 5000;
    const shakes = hit > 900 && hit < 1700 ? Math.sin(now / 34) * 3 : 0;
    const [fur, dim] = ["#f3f8ff", "#c5d8f0"];
    const raised = joy > 0 ? 1 : flown < 1 ? held : 0;
    disc(context, "rgba(0, 0, 0, 0.22)", x, y, 24, 7);
    for (const side of [-1, 1]) {
        disc(context, dim, x + side * 9, y - 2 - up, 8, 5);
        line(context, dim, 10, [[x + side * 13, y - 30 - up], [x + side * (23 - raised * 3), y - 25 - raised * 18 - up], [x + side * (20 - raised * 9), y - 13 - raised * 45 - up + (joy > 0 ? Math.sin(now / 90 + side) * 4 : 0)]]);
    }
    block(context, fur, x - 17, y - 48 - up, 34, 46, [17, 17, 12, 12]);
    disc(context, dim, x, y - 14 - up, 10, 8);
    block(context, "#6fa5dd", x - 10 + shakes, y - 43 - up, 20, 15, 7);
    const looks = flown > 0 && flown < 1 ? -2.5 : 0;
    for (const side of [-1, 1]) disc(context, "#ffffff", x + side * 4.5 + shakes, y - 38 - up, 3.4), disc(context, soot, x + side * 4.5 + shakes, y - 37.5 - up + looks, 1.6);
    disc(context, soot, x + shakes, y - 31 - up, joy > 0 || looks ? 3 : 4, joy > 0 || looks ? 2.6 : 1);
    if (hit < 0) {
        const grown = clamp((age - 300) / 2000, 0, 1);
        const [ballX, ballY] = [x + (34 - grown * 4) * (1 - held), y - 7 - held * 58 - Math.sin(flown * Math.PI) * 62 + flown * 14];
        if (grown) disc(context, "#ffffff", ballX, ballY, 4 + grown * 7);
        return;
    }
    if (hit < 1000) block(context, "#ffffff", x - 14, y - 55, 28, 11, 6);
    for (let flake = 0; flake < 7; flake++) if (hit < 700) disc(context, alpha("#ffffff", 1 - hit / 700), x + (flake - 3) * (4 + hit / 45), y - 54 - Math.sin((hit / 700) * 2.6) * (14 + (flake % 3) * 6), 3);
};

const river: Spot[] = [[1180, 440], [1230, 520], [1180, 610], [1290, 690], [1320, 790], [1270, 900], [1320, 980], [1300, 1100]];

const floe = (context: Paint, now: number) => {
    flowing(context, now, river.slice(0, 4));
    flowing(context, now, [[1295, 942], [1320, 980], [1300, 1100]]);
    const gone = (now / 13000) % 1;
    const [x, y] = onCurve(river, 0.03 + gone * 0.385);
    context.save();
    context.globalAlpha *= Math.min(1, gone * 9, (1 - gone) * 7);
    disc(context, "#a9d8f2", x, y + 3, 17, 8);
    disc(context, "#ffffff", x, y, 17, 8);
    penguin(context, x, y + 1, 0.85, Math.sin(now / 480) * 0.14);
    context.restore();
};

const greeting = (context: Paint, now: number, stir: Stir) => {
    const since = Math.min(stir.since(1010, 790), now % 17000);
    const raised = ease(clamp(since / 260, 0, 1)) * (1 - ease(clamp((since - 1100) / 320, 0, 1)));
    context.save();
    context.translate(1010 + raised * 9, 750 - raised * 15);
    context.rotate(raised * 0.5);
    block(context, soot, -9, -2, 18, 3, 1);
    block(context, soot, -6, -12, 12, 11, 2);
    block(context, "#ff5f6d", -6, -5, 12, 3, 0);
    context.restore();
};

const skaters = (context: Paint, now: number, stir: Stir) => {
    const lap = now / 9000;
    const turn = (Math.floor(lap) + ease(Math.min(1, (lap % 1) * 1.25))) * Math.PI * 2;
    const sits = clamp(((lap % 1) - 0.8) * 26, 0, 1) - clamp(((lap % 1) - 0.96) * 26, 0, 1);
    const [x, y] = [1656 + Math.cos(turn) * 30, 720 + Math.sin(turn) * 11];
    const spin = Math.cos(now / 130);
    for (const [skaterX, skaterY, coat, sat, wide] of [[x, y, "#ff7f5e", sits, 1], [1656, 721, "#8c6bff", 0, 0.35 + Math.abs(spin) * 0.65]] as const) {
        const up = Math.abs(Math.sin(now / 150 + skaterX)) * stir.joy(1656, 720) * 9;
        disc(context, "rgba(0, 0, 0, 0.18)", skaterX, skaterY + 1, 7, 2.4);
        for (const side of [-1, 1]) line(context, soot, 2.4, [[skaterX + side * 2 * wide, skaterY - 6 - up], [skaterX + side * 2.4 * wide + sat * 8, skaterY - up - sat * (2 + side)]]);
        block(context, coat, skaterX - 4.5 * wide, skaterY - 16 - up + sat * 7, 9 * wide, 12, 3);
        disc(context, "#f6cfa4", skaterX - sat * 2, skaterY - 19 - up + sat * 7, 4);
        block(context, "#ffffff", skaterX - 4 - sat * 2, skaterY - 24 - up + sat * 7, 8, 4, 2);
    }
};

const wheels = (context: Paint, ...spots: number[]) => {
    for (const x of spots) disc(context, soot, x, -5, 5.4), disc(context, "#c5d8f0", x, -5, 2);
};
const cars: ((context: Paint) => void)[] = [
    (context) => {
        shape(context, "#ffd166", [[-27, -3], [-19, -14], [-19, -3]], 2);
        block(context, soot, -21, -14, 42, 7, 2);
        block(context, "#e2574c", -22, -28, 28, 17, [9, 2, 2, 9]);
        for (const x of [-13, -3]) block(context, "#ffd166", x, -28, 3, 17, 0);
        shape(context, soot, [[-20, -38], [-9, -38], [-12, -27], [-17, -27]], 2);
        block(context, "#c23f4a", 3, -36, 18, 27, 2);
        block(context, "#ffe9a8", 7, -31, 10, 9, 2);
        block(context, "#ffffff", 0, -41, 24, 7, 4);
        wheels(context, -14, 0, 14);
    },
    (context) => {
        for (const [x, y, wide, tone, bow] of [[-15, -29, 14, "#4fa3ff", "#ffffff"], [1, -26, 15, "#ffd166", "#e2574c"], [-7, -39, 13, "#ff7fb0", "#ffffff"]] as const) {
            block(context, tone, x, y, wide, 14, 2);
            block(context, bow, x + wide / 2 - 1.5, y, 3, 14, 0);
        }
        block(context, "#38a07a", -19, -18, 38, 11, 3);
        wheels(context, -11, 11);
    },
    (context) => {
        for (const [x, y] of [[-10, -17], [0, -17], [10, -17], [-5, -25], [5, -25]]) disc(context, "#8a5a3c", x, y, 5.6), disc(context, "#f0c48a", x, y, 3.4);
        block(context, "#5b6a8a", -19, -12, 38, 5, 2);
        for (const x of [-18, 15]) block(context, "#5b6a8a", x, -26, 3, 16, 1);
        wheels(context, -11, 11);
    },
    (context) => {
        block(context, "#4f86d9", -20, -32, 40, 25, 4);
        for (const x of [-15, -4, 7]) block(context, "#ffe9a8", x, -26, 8, 9, 2);
        block(context, "#ffffff", -22, -37, 44, 7, 4);
        wheels(context, -11, 11);
    },
];
const train = (context: Paint, now: number) => {
    cars.forEach((paint, car) => {
        const spot = trainAt(now, car * 45);
        if (!spot) return;
        context.save();
        context.translate(spot.x, spot.y + 8);
        context.rotate(spot.turn);
        drawStill(context, `frostPeak car ${car}`, [0, 0, 60, 60, 20], paint);
        context.restore();
    });
    for (let puff = 0; puff < 6; puff++) {
        const age = (now % 340) + puff * 340;
        const spot = trainAt(now - age);
        if (spot && spot.x > 1722) disc(context, alpha("#ffffff", 0.75 * (1 - age / 2040)), spot.x - 14 + age / 110, spot.y - 36 - age / 75, 4 + age / 230);
    }
};

const crystals = (context: Paint, x: number, y: number) => {
    drawGlow(context, x, y - 20, 62, colours.accent);
    for (const [along, high, lean, colour] of [[-17, 32, -9, terrain.glaze], [15, 38, 8, terrain.glaze], [0, 56, 2, terrain.cascade], [-28, 18, -8, terrain.cascade], [27, 20, 9, terrain.cascade]] as const) {
        shape(context, colour, [[x + along - 7, y], [x + along + lean - 5, y - high * 0.8], [x + along + lean, y - high], [x + along + lean + 5, y - high * 0.8], [x + along + 7, y]]);
        shape(context, alpha(terrain.cap, 0.55), [[x + along - 7, y], [x + along + lean - 5, y - high * 0.8], [x + along + lean, y - high], [x + along - 1, y]]);
    }
};

const treeLights: Spot[] = [[1597, 716], [1583, 722], [1604, 730], [1578, 738], [1592, 741], [1610, 746]];

const lift = { from: [1570, 300], to: [1850, 96] } as const;

const aurora = (context: Paint, now: number, age: number) => {
    context.save();
    context.globalAlpha *= ease(age / 2600);
    flood(context, "rgba(16, 22, 84, 0.5)");
    context.globalCompositeOperation = "screen";
    for (const [foot, middle, head, base, tall, pace] of [
        ["88, 255, 170", "38, 214, 160", "96, 92, 246", 250, 300, 2600],
        ["120, 255, 214", "56, 178, 248", "168, 85, 247", 560, 270, 3400],
        ["110, 255, 178", "45, 212, 160", "236, 72, 153", 850, 240, 3000],
    ] as const) {
        const edgeAt = (x: number) => base + Math.sin(x / 260 + now / pace) * 70 + Math.sin(x / 97 - now / (pace * 0.7)) * 24;
        const curtain = context.createLinearGradient(0, 26, 0, -tall);
        for (const [share, colour, strength] of [[0, foot, 0], [0.09, foot, 0.62], [0.3, middle, 0.34], [0.65, head, 0.2], [1, head, 0]] as const) curtain.addColorStop(share, `rgba(${colour}, ${strength})`);
        context.fillStyle = curtain;
        for (let x = 0; x < boardWidth; x += 12) {
            const [from, to] = [edgeAt(x), edgeAt(x + 12)];
            context.save();
            context.globalAlpha *= 0.55 + 0.25 * Math.sin(x / 190 - now / 1900 + base) + 0.11 * Math.sin(x / 31 + Math.sin(x / 83) * 3 + now / 1300) + 0.09 * Math.sin(x / 17.3 - now / 2300);
            context.transform(1, (to - from) / 12, 0, 1, x, from);
            context.fillRect(0, -tall, 12, tall + 26);
            context.restore();
        }
    }
    context.restore();
};

export default {
    id: "frostPeak",
    title: "Frost Peak",
    song: "frost",
    trick: crackingIce,
    events: [
        { kind: "lights", name: "Northern Lights", soon: "Every roll counts double next round", log: "The Northern Lights Came", paint: aurora },
        { kind: "sale", name: "Winter Market", soon: "Everything in the shop is half price next round", log: "The Winter Market Opened", paint: skyLanterns },
    ],
    junctions: {
        camp: [340, 925],
        lodge: [135, 760],
        sawmill: [450, 670],
        ford: [640, 870],
        bend: [862, 942],
        cliff: [190, 480],
        lake: [500, 250],
        pass: [800, 400],
        summit: [1090, 180],
        saddle: [1010, 620],
        chalet: [1190, 835],
        square: [1430, 720],
        church: [1400, 930],
        station: [1680, 915],
        terrace: [1830, 740],
        rink: [1640, 620],
        quarry: [1400, 440],
        hut: [1690, 440],
        trailhead: [92, 872],
    },
    trails: [
        { from: "camp", to: "lodge" },
        { from: "camp", to: "sawmill" },
        { from: "camp", to: "ford" },
        { from: "lodge", to: "cliff" },
        { from: "cliff", to: "sawmill" },
        { from: "cliff", to: "lake", bends: [[250, 300]] },
        { from: "lake", to: "pass", bends: [[640, 340]] },
        { from: "lake", to: "summit", bends: [[630, 125], [850, 125]] },
        { from: "sawmill", to: "pass", bridge: true },
        { from: "pass", to: "saddle" },
        { from: "pass", to: "summit" },
        { from: "ford", to: "bend" },
        { from: "bend", to: "saddle" },
        { from: "bend", to: "chalet" },
        { from: "saddle", to: "chalet" },
        { from: "chalet", to: "square" },
        { from: "chalet", to: "church" },
        { from: "square", to: "church" },
        { from: "church", to: "station" },
        { from: "station", to: "terrace" },
        { from: "square", to: "rink" },
        { from: "rink", to: "terrace" },
        { from: "square", to: "quarry" },
        { from: "quarry", to: "summit" },
        { from: "quarry", to: "hut" },
        { from: "hut", to: "terrace", bends: [[1800, 560]] },
    ],
    fills: [
        ["camp", "lodge", "cliff", "sawmill"],
        ["chalet", "square", "church"],
        ["square", "rink", "terrace", "station", "church"],
        ["square", "quarry", "hut", [1800, 560], "terrace", "rink"],
        ["bend", "saddle", "chalet"],
        ["summit", "pass", "lake", [630, 125], [850, 125]],
    ],
    start: "trailhead",
    lane: { from: "trailhead", to: "camp", bends: [[120, 985], [250, 985]] },
    lair: "summit",
    portals: [[[140, 620], [1800, 560]]],
    die: [690, 655],
    homes: {
        gift: [[1420, 800], [1500, 920], [1415, 580], [1310, 740], [1740, 500], [400, 800], [750, 900], [420, 280], [700, 370], [1740, 680], [240, 600], [950, 780], [500, 900]],
        lucky: [[640, 125], [860, 130], [320, 400], [1080, 720], [1240, 310], [1540, 440], [240, 840], [550, 640], [1760, 830]],
        again: [[220, 370], [900, 520], [620, 570], [1000, 300], [1540, 670], [1300, 880], [870, 950], [580, 310], [430, 740]],
        heal: [[400, 920], [1590, 920], [1550, 430], [330, 560], [1100, 890]],
    },
    birds: ["#ff8d76", "#ffffff", "#ffd27a"],
    sheds: "#ffffff",
    ground: {
        open: terrain.snow,
        bands: [
            { colour: terrain.shade, width: shoreWidth + 16, drop: 34 },
            { colour: terrain.cliff, width: shoreWidth, drop: 24 },
            { colour: terrain.drift, width: shoreWidth },
            { colour: terrain.pack, width: landWidth },
        ],
        patch: terrain.powder,
        tuft: terrain.wave,
        speck: terrain.wave,
        trail: terrain.drift,
    },
    grow: {
        most: 190,
        tree: (context, x, y, size) => pine(context, x, y, size * 0.82, true),
        stone: (context, x, y, size) => rocks(context, x, y, size, terrain.crag, terrain.cap),
        woods: ({ x, y }) => Math.sin(x / 150) + Math.cos(y / 110) > -0.3,
    },
    bridge: iceRoad,
    lamps: [[498, 330, 44], [1554, 304, 44], [1580, 556, 60], [1524, 748, 44], [1680, 778, 44], [1530, 826, 44], [1624, 840, 44], [1774, 952, 44], [270, 716, 40], [336, 742, 40], [740, 790, 34]],
    under: (context) => {
        for (const [x, y, size] of [
            [380, 170, 0.8],
            [210, 190, 1.2],
            [60, 250, 1],
            [1290, 190, 0.9],
            [1430, 215, 1.1],
            [1600, 230, 1.5],
            [1740, 240, 1.1],
            [1850, 300, 1.4],
        ]) mountain(context, x, y, size);
        line(context, terrain.cap, 24, [[1742, 112], [1712, 150], [1768, 190], [1722, 236], [1660, 268]]);
        for (const side of [-5, 5]) line(context, terrain.drift, 2, [[1742 + side, 112], [1712 + side, 150], [1768 + side, 190], [1722 + side, 236], [1660 + side, 268]]);
        pool(context, terrain.ice, [[390, 500], [560, 370], [760, 440], [960, 600], [880, 860], [680, 830], [520, 760]]);
        pool(context, terrain.glaze, [[450, 510], [580, 430], [740, 490], [880, 620], [820, 790], [690, 770], [560, 690]]);
        context.strokeStyle = terrain.foam;
        context.lineWidth = strokes.hair;
        context.lineCap = "round";
        context.beginPath();
        for (const [x, y, alongX, alongY] of [
            [500, 500, 50, -26],
            [560, 470, 22, 30],
            [780, 560, 60, 34],
            [830, 590, -14, 44],
            [740, 770, 58, 16],
            [790, 785, 30, -32],
            [600, 560, 40, 10],
        ]) {
            context.moveTo(x, y);
            context.lineTo(x + alongX, y + alongY);
        }
        context.stroke();
        for (const [x, y, size] of [
            [1080, 400, 0.6],
            [1260, 420, 0.9],
            [1160, 450, 1.15],
            [50, 1040, 0.8],
            [1880, 1030, 0.9],
        ]) mountain(context, x, y, size);
    },
    detail: (context) => {
        line(context, terrain.bank, 58, river);
        line(context, terrain.ice, 44, river);
        line(context, terrain.glaze, 22, river);
        for (const [x, y, tilt] of [
            [1313, 776, -0.45],
            [1288, 880, 0.42],
        ]) {
            context.save();
            context.translate(x, y);
            context.rotate(tilt);
            block(context, terrain.trunk, -42, -28, 84, 56, 4);
            for (let plank = -38; plank < 36; plank += 11) block(context, terrain.plank, plank, -25, 8, 50, 1);
            context.restore();
        }
        line(context, terrain.trunk, 30, railway, "butt");
        context.setLineDash([6, 10]);
        line(context, terrain.timber, 26, railway, "butt");
        context.setLineDash([]);
        for (const side of [-8, 8]) line(context, terrain.rock, 3, railway.map(([x, y]) => [x, y + side] as const), "butt");
        const lane = (corners: readonly Spot[]) => road(context, terrain.bank, 13, corners);
        lane([[1490, 800], [1580, 785], [1640, 800], [1700, 820]]);
        lane([[1570, 700], [1585, 785], [1580, 870]]);
        lane([[1870, 640], [1900, 610], [1960, 600]]);
        lane([[-20, 900], [60, 880], [120, 930], [190, 960], [200, 1090]]);
        disc(context, terrain.foam, 1656, 722, 48, 25);
        disc(context, terrain.glaze, 1656, 721, 43, 21);
        for (const side of [-5, 5]) line(context, terrain.foam, 2, [[620 + side, 190], [720 + side, 260], [820 + side, 215], [930 + side, 250]]);
    },
    landmarks: [
        { x: 1528, y: 850, room: 44, paint: (context, x, y) => cabin(context, x, y, 0.9) },
        { x: 1626, y: 865, room: 46, paint: (context, x, y) => cabin(context, x, y, 1) },
        { x: 1682, y: 800, room: 40, paint: (context, x, y) => cabin(context, x, y, 0.85) },
        { x: 1525, y: 765, room: 42, paint: (context, x, y) => cabin(context, x, y, 0.8) },
        { x: 1555, y: 322, room: 40, paint: (context, x, y) => cabin(context, x, y, 0.75) },
        { x: 1580, y: 578, room: 58, paint: (context, x, y) => church(context, x, y, 0.95, terrain.slab, terrain.cap, true) },
        { x: 500, y: 350, room: 10, paint: (context, x, y) => cabin(context, x, y, 0.8) },
        { x: 270, y: 730, room: 34, paint: (context, x, y) => tent(context, x, y, colours.danger) },
        { x: 335, y: 755, room: 34, paint: (context, x, y) => tent(context, x, y, terrain.gold) },
        {
            x: 740,
            y: 800,
            room: 30,
            paint: (context, x, y) => {
                shadow(context, x, y, 30);
                block(context, terrain.cap, x - 27, y - 27, 54, 30, [27, 27, 6, 6]);
                context.strokeStyle = terrain.capShade;
                context.lineWidth = strokes.hair;
                context.beginPath();
                context.arc(x, y, 18, Math.PI, 0);
                context.moveTo(x - 24, y - 12);
                context.lineTo(x + 24, y - 12);
                context.stroke();
                block(context, colours.chrome, x - 9, y - 9, 18, 12, [9, 9, 3, 3]);
            },
        },
        {
            x: 1010,
            y: 800,
            room: 34,
            paint: (context, x, y) => {
                shadow(context, x, y, 18);
                for (const [down, size] of [
                    [-12, 14],
                    [-31, 10],
                    [-45, 7],
                ]) disc(context, terrain.cap, x, y + down, size);
                block(context, colours.danger, x - 8, y - 40, 16, 4);
                block(context, colours.danger, x + 4, y - 40, 4, 14);
                for (const [side, down] of [[-2, -48], [3.5, -48], [0, -31], [0, -24]]) disc(context, soot, x + side, y + down, 1.5);
                shape(context, "#f0762a", [[x, y - 47], [x + 11, y - 45], [x, y - 43]], 2);
            },
        },
        {
            x: 690,
            y: 690,
            room: 10,
            paint: (context, x, y) => {
                context.save();
                context.translate(x, y);
                context.rotate(0.13);
                ship(context, 0, 0, 0.72, -1, terrain.slate);
                context.restore();
                for (const [along, wide] of [[-50, 26], [-8, 34], [38, 28]]) disc(context, terrain.cap, x + along, y + 13 + along * 0.1, wide, 8);
            },
        },
        { x: 1135, y: 560, room: 30, paint: crystals },
        { x: 1300, y: 632, room: 10, paint: (context, x, y) => crystals(context, x, y) },
        {
            x: 1594,
            y: 752,
            room: 26,
            paint: (context, x, y) => {
                shadow(context, x, y, 22);
                for (const [top, half, foot] of [[-34, 24, -4], [-46, 18, -20], [-56, 12, -34]]) shape(context, terrain.pine, [[x, y + top], [x + half, y + foot], [x - half, y + foot]]);
                glint(context, colours.warning, x, y - 58, 9);
                for (const [along, colour] of [[-20, colours.danger], [-10, terrain.macaw], [18, terrain.gold]] as const) block(context, colour, x + along, y - 7, 9, 8, 1);
            },
        },
        { x: 1775, y: 972, room: 30, paint: (context, x, y) => house(context, x, y, 0.8, terrain.plaster, colours.danger, true) },
    ],
    bare: [
        [1290, 780, 60],
        [1290, 900, 60],
        [1210, 560, 60],
        [1250, 640, 50],
        [1190, 618, 26],
        [1656, 722, 66],
        [1600, 795, 40],
        [600, 560, 190],
        [780, 640, 190],
        [1170, 380, 170],
        [303, 800, 34],
        [60, 250, 110],
        [210, 190, 120],
        [380, 170, 90],
        [1300, 190, 100],
        [1430, 215, 120],
        [1600, 230, 150],
        [1780, 230, 150],
        [1870, 320, 100],
        [1720, 1000, 180],
        [1530, 1040, 80],
        [50, 1000, 90],
        [1880, 1000, 80],
        [614, 251, 24],
        [662, 221, 24],
        [704, 263, 24],
    ],
    moving: (context, now, stir) => {
        for (const [band, colour] of [
            [0, colours.good],
            [1, colours.accent],
            [2, colours.good],
        ] as const) {
            context.strokeStyle = alpha(colour, 0.07);
            context.lineWidth = 34 - band * 7;
            context.lineCap = "round";
            context.beginPath();
            for (let x = 40; x <= 1880; x += 80) {
                const y = 60 + band * 24 + Math.sin(x / 210 + now / 2400 + band) * 14;
                if (x === 40) context.moveTo(x, y);
                else context.lineTo(x, y);
            }
            context.stroke();
        }
        treeLights.forEach(([x, y], light) => disc(context, alpha([colours.danger, colours.warning, colours.accent][light % 3], 0.55 + 0.45 * Math.sin(now / 500 + light * 2)), x, y, 2.8));
        const run = (now / 9000) % 1;
        const slope: Spot[] = [[1742, 112], [1727, 150], [1740, 172], [1745, 210], [1708, 246], [1660, 268]];
        const leg = Math.min(slope.length - 2, Math.floor(run * (slope.length - 1)));
        const part = run * (slope.length - 1) - leg;
        const [skierX, skierY] = [0, 1].map((axis) => slope[leg][axis] + (slope[leg + 1][axis] - slope[leg][axis]) * part);
        line(context, soot, 2.4, [[skierX - 8, skierY + 2], [skierX + 8, skierY + 4]]);
        block(context, "#3aa0ff", skierX - 3.5, skierY - 11, 7, 13, 2);
        disc(context, "#ff5f6d", skierX, skierY - 14, 4);
        strike(context, now, stir);
        narwhal(context, now);
        angler(context, now, stir);
        for (const one of herd) reindeer(context, one, now, stir);
        yeti(context, now, stir);
        floe(context, now);
        greeting(context, now, stir);
        for (const [x, y, coat, hat] of [[1564, 780, "#ff7f5e", "#4fa3ff"], [1624, 778, "#38c793", "#ffd167"]] as const) folk(context, x, y, coat, hat, now, stir.joy(1594, 752));
        const [from, to] = [lift.from, lift.to];
        for (const side of [-12, 12]) {
            line(context, terrain.crag, 2, [[from[0] + side, from[1]], [to[0] + side, to[1]]]);
            for (let chair = 0; chair < 5; chair++) {
                const gone = (now / 30000 + chair / 5) % 1;
                const share = side > 0 ? gone : 1 - gone;
                const [x, y] = [from[0] + side + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
                line(context, terrain.crag, 2, [[x, y], [x, y + 11]]);
                if (side > 0 && chair % 2 === 0) {
                    disc(context, "#f6cfa4", x, y + 3, 3.6);
                    block(context, ["#ffd166", "#8c6bff", "#38c793"][chair / 2], x - 4, y + 6, 8, 8, 2);
                }
                block(context, colours.danger, x - 6, y + 11, 12, 7, 2);
            }
        }
        skaters(context, now, stir);
        for (const [x, y, size] of [
            [1539, 795, 0.7],
            [1638, 805, 0.8],
            [1692, 748, 0.7],
            [1535, 716, 0.6],
            [510, 302, 0.7],
        ]) smoke(context, x, y, now, size);
        flame(context, 303, 790, now, 0.9);
        train(context, now);
        context.fillStyle = terrain.foam;
        context.beginPath();
        for (let flake = 0; flake < 70; flake++) {
            const fall = (now / (9000 + (flake % 7) * 900) + flake * 0.37) % 1;
            const x = (flake * 197.3 + Math.sin(now / 2000 + flake) * 24) % boardWidth;
            context.roundRect(x, fall * boardHeight, 3, 3, 1.5);
        }
        context.fill();
    },
    toy: { land: frostPeakIsle, life: frostPeakLife, lamps: frostPeakLamps, space: frostSpace, step: frostStep, berths },
} satisfies BoardSpec;

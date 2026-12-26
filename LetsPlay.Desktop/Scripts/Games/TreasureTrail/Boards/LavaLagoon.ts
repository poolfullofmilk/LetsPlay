import { block, coveTree, disc, flame, glint, jungleTree, line, palm, pool, ring, rocks, shadow, shape, smoke, shade } from "../../Scenery.ts";
import { clamp } from "../../Geometry.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { alpha, colours, drawGlow, ease, terrain } from "../../Theme.ts";
import { berths, bubbles, fires, lavaIsle, lavaSpace, lavaStep } from "../../Toy/LavaLagoonIsle.ts";
import { lavaLamps, lavaLife, ride } from "../../Toy/LavaLagoonLife.ts";
import { bandWidth, landWidth, shoreWidth } from "./Board.ts";
import type { BoardSpec, Stir } from "./Board.ts";
import { campfire, cloudShadows, folk, notes, onCurve, spotsAlong, petals, snore, splash } from "./Pieces.ts";
import { sinkingStones } from "./Tricks.ts";

const basalt = "#37323c";
const ash = "#4a434f";
const ember = "#ffb45a";
const molten = "#ff7a2f";
const steam = "#ffffff";

const lagoon: Spot[] = [[800, 470], [885, 385], [1000, 415], [1112, 500], [1118, 625], [1062, 748], [965, 822], [868, 800], [795, 700], [770, 580]];
const shrunk = (share: number): Spot[] => lagoon.map(([x, y]) => [945 + (x - 945) * share, 605 + (y - 605) * share]);
const hotPools: [x: number, y: number, wide: number][] = [[600, 742, 66], [520, 690, 40], [668, 692, 34]];
const masks = [[1118, 330, 30, 1, "#7a5638"], [1182, 312, 34, 1.25, "#5d6b66"], [1252, 345, 28, 0.9, "#8a4b38"], [820, 330, 24, 0.75, "#5d6b66"]] as const;

const steppingStones: BoardSpec["bridge"] = (context, from, to) => {
    const { length, at } = spotsAlong(from, to);
    const count = Math.floor((length - 60) / 30);
    for (let stone = 0; stone <= count; stone++) {
        const [x, y] = at(30 + ((length - 60) * stone) / count, stone % 2 ? 7 : -7);
        disc(context, alpha("#e0611f", 0.55), x, y + 5, 27, 18);
        disc(context, basalt, x, y + 3, 23, 15);
        disc(context, ash, x, y - 2, 22, 14);
        disc(context, "#5d5664", x - 4, y - 5, 12, 6);
    }
};

const volcano = (context: Paint, x: number, y: number) => {
    const at = (alongX: number, up: number): Spot => [x + alongX, y - up];
    shade(context, x + 26, y + 8, 150, 30);
    shape(context, "#4d3f46", [at(-128, 0), at(-74, 62), at(-34, 152), at(28, 152), at(62, 84), at(124, 0)], 30);
    shape(context, "#5f4d52", [at(-128, 0), at(-74, 62), at(-34, 152), at(-8, 150), at(-22, 78), at(-46, 0)], 26);
    shape(context, terrain.shadow, [at(20, 0), at(34, 70), at(28, 152), at(62, 84), at(124, 0)], 26);
    for (const [alongX, up, wide] of [[-88, 12, 30], [-50, 6, 26], [66, 10, 32], [98, 5, 22], [14, 4, 24]]) disc(context, "#3f6b37", x + alongX, y - up, wide, wide * 0.5);
    disc(context, "#2c2024", ...at(-3, 151), 33, 10);
    disc(context, "#c4501a", ...at(-3, 150), 27, 7);
    line(context, "#c4501a", 9, [at(6, 148), at(16, 112), at(4, 84), at(22, 50), at(38, 30)]);
    line(context, "#c4501a", 7, [at(-16, 148), at(-26, 116), at(-18, 92)]);
    line(context, "#e8913a", 3, [at(7, 146), at(16, 112), at(4, 84), at(21, 54)]);
};

const tikiHut = (context: Paint, x: number, y: number, size: number, stilts = false) => {
    const at = (alongX: number, up: number): Spot => [x + alongX * size, y - up * size];
    shadow(context, x, y, 34 * size);
    const floor = stilts ? 14 : 0;
    if (stilts) for (const leg of [-24, -8, 8, 24]) block(context, terrain.trunk, ...at(leg - 2, 16), 4 * size, 20 * size);
    block(context, "#6d5033", ...at(-27, 30 + floor), 54 * size, 30 * size, 4);
    for (const post of [-27, -10, 6, 23]) block(context, "#8a6a42", ...at(post, 30 + floor), 4 * size, 30 * size, 1);
    block(context, "#2d2119", ...at(-7, 22 + floor), 14 * size, 22 * size, 6);
    shape(context, "#7d6532", [at(-42, 26 + floor), at(-14, 66 + floor), at(14, 66 + floor), at(42, 26 + floor)], 10 * size);
    shape(context, "#978045", [at(-36, 34 + floor), at(-12, 66 + floor), at(8, 66 + floor), at(-4, 34 + floor)], 8 * size);
    for (const fringe of [-34, -22, -10, 2, 14, 26]) disc(context, "#7d6532", ...at(fringe + 4, 25 + floor), 7 * size, 5 * size);
    disc(context, "#b0553d", ...at(0, 68 + floor), 5 * size);
};

const tikiMask = (context: Paint, x: number, y: number, size: number, tone: string) => {
    const at = (alongX: number, up: number): Spot => [x + alongX * size, y - up * size];
    shadow(context, x, y, 16 * size);
    for (const [feather, lean, colour] of [[-11, -0.5, "#3f7d4b"], [11, 0.5, "#3f7d4b"], [0, 0, "#a8443a"]] as const) disc(context, colour, ...at(feather, 64), 5 * size, 13 * size, lean);
    block(context, tone, ...at(-16, 56), 32 * size, 56 * size, 10 * size);
    block(context, terrain.shadow, ...at(5, 56), 11 * size, 56 * size, 8 * size);
    for (const side of [-1, 1]) {
        disc(context, "#d8cfae", ...at(side * 7.5, 39), 5.4 * size, 4.4 * size);
        disc(context, "#241b16", ...at(side * 7.5, 38.4), 2.4 * size);
        line(context, "#241b16", 3 * size, [at(side * 13, 47), at(side * 4, 45)]);
    }
    disc(context, "#241b16", ...at(0, 30), 4 * size, 2.6 * size);
    block(context, "#241b16", ...at(-10, 22), 20 * size, 9 * size, 4 * size);
    for (const tooth of [-7.4, -2.2, 3]) block(context, "#d8cfae", ...at(tooth, 21), 4 * size, 4 * size, 1);
};

const capybaras = [[582, 738, 1, 1, "#a87148", "#c08a5c"], [632, 750, -1, 0.84, "#bd8a5e", "#d6a678"], [520, 688, 1, 0.92, "#8d5b3e", "#a87350"]] as const;

const capybara = (context: Paint, [x, y, faces, size, coat, face]: (typeof capybaras)[number], now: number, stir: Stir) => {
    context.save();
    context.translate(x, y + Math.sin(now / 930 + x) * 1.5);
    context.scale(faces * size, size);
    disc(context, coat, 0, 0, 17, 10);
    disc(context, face, 13, -8, 11, 8.5);
    disc(context, "#8a5a3c", 22, -6, 4.5, 5);
    disc(context, "#2b1d15", 14, -11, 1.8, (now + x * 9) % 3700 < 900 ? 0.6 : 1.8);
    for (const ear of [5, 10]) disc(context, "#8a5a3c", ear, -16 + (ear > 5 ? Math.max(0, Math.sin(now / 90)) * Math.max(0, Math.sin(now / 1300 + x)) ** 8 * 2 : 0), 2.6);
    const up = Math.abs(Math.sin(now / 170)) * stir.joy(x, y) * 26;
    if (size === 1) disc(context, "#ff9f3b", 11, -21 - up, 5);
    if (size === 0.92) {
        block(context, "#ffffff", 1, -22 - up, 18, 6, 2);
        block(context, "#8fd3f4", 1, -20 - up, 18, 2, 0);
    }
    context.restore();
};

const surfboard = (context: Paint, x: number, y: number, lean: number, tone: string) => {
    disc(context, tone, x, y - 26, 7, 28, lean);
    disc(context, alpha("#ffffff", 0.55), x, y - 26, 2, 25, lean);
};

const whale = (context: Paint, x: number, y: number, now: number) => {
    const bob = Math.sin(now / 1100) * 3;
    const blows = (now / 5200) % 1;
    disc(context, terrain.foam, x, y + 8, 82, 13);
    context.fillStyle = "#4a93d6";
    context.beginPath();
    context.moveTo(x - 66, y + 8);
    context.bezierCurveTo(x - 66, y - 52 + bob, x + 34, y - 56 + bob, x + 58, y + 8);
    context.fill();
    const tail = Math.sin(now / 900) * 5;
    line(context, "#4a93d6", 13, [[x + 48, y + 4], [x + 70, y - 8], [x + 82, y - 26 + tail]]);
    for (const side of [-1, 1]) disc(context, "#4a93d6", x + 82 + side * 12, y - 32 + tail, 13, 6, side * 0.5);
    disc(context, "#dff1ff", x - 34, y + 3, 26, 7);
    disc(context, "#10202c", x - 42, y - 12 + bob, 3);
    if (blows > 0.45) return;
    const high = Math.sin((blows / 0.45) * Math.PI) * 40;
    for (const side of [-1, 0, 1]) line(context, alpha(steam, 0.5), 4, [[x - 12, y - 38 + bob], [x - 12 + side * 8, y - 40 - high], [x - 12 + side * 20, y - 30 - high * 0.7]]);
};

const turtle = { x: 1700, y: 862 };

const shell = (context: Paint, x: number, y: number) => {
    disc(context, terrain.foam, x, y + 26, 138, 34);
    disc(context, "#6b5331", x, y + 6, 94, 48);
    disc(context, "#87693d", x, y - 2, 90, 44);
    for (const [alongX, alongY, wide] of [[0, -8, 27], [-46, -4, 20], [46, -4, 20], [-24, 20, 18], [24, 20, 18]]) disc(context, "#9d7e4a", x + alongX, y + alongY, wide, wide * 0.6);
    disc(context, "#5fa95a", x + 6, y - 20, 42, 15);
    palm(context, x - 8, y - 18, 1, 40);
    palm(context, x + 26, y - 14, 0.75, 28);
};

const swimming = (context: Paint, now: number) => {
    const { x, y } = turtle;
    const paddle = Math.sin(now / 1300) * 0.22;
    const drift = Math.sin(now / 2600) * 5;
    context.save();
    context.beginPath();
    context.rect(x - 180, y - 100, 360, 200);
    context.ellipse(x, y + 6, 94, 48, 0, 0, Math.PI * 2);
    context.ellipse(x, y - 2, 90, 44, 0, 0, Math.PI * 2);
    context.clip("evenodd");
    for (const [alongX, alongY, tilt] of [[-84, 26, 0.5 + paddle], [84, 26, -0.5 - paddle], [-70, -26, -0.6 - paddle], [72, -28, 0.6 + paddle]]) disc(context, "#6ccf7c", x + alongX, y + alongY, 36, 14, tilt);
    context.restore();
    disc(context, "#6ccf7c", x - 122 + drift, y + 6, 27, 21);
    disc(context, "#8fe59a", x - 126 + drift, y, 20, 14);
    if (now % 10400 > 5200) return disc(context, "#1c3524", x - 133 + drift, y + 1, 3.2);
    line(context, "#1c3524", 2.5, [[x - 138 + drift, y + 1], [x - 133 + drift, y + 4], [x - 128 + drift, y + 1]]);
    snore(context, x - 148, y - 20, now);
};

const hammock = (context: Paint, now: number, stir: Stir) => {
    const [x, y] = [455 + Math.sin(now / 900) * 4, 640];
    const wakes = stir.since(455, 640) < 2600 || stir.joy(455, 640) > 0;
    disc(context, "#f6cfa4", x - 15, y - 21, 5.6);
    if (wakes) for (const eye of [-17.5, -13]) disc(context, "#2b1d15", x + eye, y - 21.5, 1.3);
    line(context, "#fff1cf", 9, [[x - 9, y - 17], [x + 2, y - 13], [x + 10, y - 14]]);
    for (const foot of [17, 21]) line(context, "#f6cfa4", 3.4, [[x + 9, y - 14], [x + foot, y - 22 - Math.sin(now / 420 + foot) * 1.2]]);
    line(context, "#ff7a5c", 10, [[426, y - 22], [x, y - 1], [484, y - 22]]);
    line(context, "#ffc078", 3, [[426, y - 25], [x, y - 5], [484, y - 25]]);
    line(context, "#f6cfa4", 3, [[x - 3, y - 12], [x - 1 + Math.sin(now / 900 - 0.5) * 6, y + 3]]);
    disc(context, "#ffe08a", x - 15 - (wakes ? 5 : 0), y - (wakes ? 31 : 23), 8, 3.4, wakes ? -0.5 : -0.1);
    if (!wakes) snore(context, 452, y - 38, now);
};

const surfer = (context: Paint, now: number) => {
    const age = (now + 6000) % 28000;
    if (age > 12600) return;
    const share = Math.min(1, age / 9000);
    const [x, y] = onCurve(ride, share);
    context.save();
    context.globalAlpha *= Math.min(1, age / 700, (12600 - age) / 700);
    if (share < 1) {
        for (let wash = 6; wash > 0; wash--) {
            const [washX, washY] = onCurve(ride, Math.max(0, share - wash * 0.024));
            disc(context, alpha("#ffffff", 0.7 - wash * 0.1), washX, washY + 7 + Math.sin(now / 120 + wash) * 2, 13 + wash * 1.6, 5 + wash * 0.7, -0.55);
        }
        context.translate(x, y + Math.sin(now / 300) * 2.4);
        context.rotate(-0.42 + Math.sin(now / 460) * 0.2);
        disc(context, "#ffffff", 1, 4, 27, 6.4);
        disc(context, "#ff5f6d", 0, 0, 25, 5.4);
        disc(context, "#ffe08a", 0, -1, 20, 1.6);
        context.rotate(0.24);
        const balance = Math.sin(now / 230) * 4;
        for (const side of [-6, 7]) line(context, "#d99c6c", 4, [[side, -1], [side * 0.8, -8], [0, -12]]);
        block(context, "#4fa3ff", -5, -17, 10, 7, 3);
        line(context, "#d99c6c", 9, [[0, -17], [-2, -25]]);
        for (const side of [-1, 1]) line(context, "#d99c6c", 3.4, [[-1, -24], [side * 9, -24 + side * balance * 0.4], [side * 16, -26 + side * balance]]);
        disc(context, "#d99c6c", -3, -32, 5.4);
        shape(context, "#ffd93b", [[-9, -33], [-6, -39], [2, -39], [6, -31], [1, -34]], 3);
    } else {
        const since = age - 9000;
        const splash = clamp(since / 800, 0, 1);
        for (let drop = 0; drop < 8; drop++) if (splash < 1) disc(context, alpha("#ffffff", 1 - splash), x + (drop - 3.5) * (4 + splash * 9), y - Math.sin(splash * Math.PI) * (20 + (drop % 3) * 12), 3.4);
        ring(context, alpha("#ffffff", 0.6), 2, x, y + 2, 14 + ((since / 60) % 12), 5 + ((since / 60) % 12) * 0.4);
        const board = clamp(since / 1600, 0, 1);
        disc(context, "#ff5f6d", x + 26 + board * 10, y - Math.sin(Math.min(1, board * 1.6) * Math.PI) * 46, 5.4, 20, 0.5 + board * 6);
        if (since > 900) {
            const up = ease(clamp((since - 900) / 300, 0, 1));
            line(context, "#d99c6c", 3.6, [[x + 4, y], [x + 9, y - 10 * up], [x + 9 + Math.sin(now / 110) * 6, y - 20 * up]]);
            disc(context, "#d99c6c", x, y - 6 * up, 5.6, 5.6 * up);
            disc(context, "#ffd93b", x, y - 10 * up, 6, 3 * up);
        }
    }
    context.restore();
};

const chanting = (context: Paint, now: number, stir: Stir) => {
    for (const [index, [x, y, , size]] of masks.entries()) {
        const joy = stir.joy(x, y);
        if (!joy && (now + index * 170) % 12000 > 3800) continue;
        for (const side of [-1, 1]) {
            drawGlow(context, x + side * 7.5 * size, y - 39 * size, 15 * size, "#ffd257");
            disc(context, "#fff3a8", x + side * 7.5 * size, y - 39 * size, 5.4 * size, 4.4 * size);
        }
        const open = Math.max(0, Math.sin(now / 140 + index * 1.6));
        if (index) block(context, "#241b16", x - 9 * size, y - 21 * size, 18 * size, (7 + open * 9) * size, 4 * size);
        if (index === 2) notes(context, x, y - 72, now, "#fff3a8");
    }
};

const dancers = (context: Paint, now: number, stir: Stir, front: boolean) => {
    for (const [each, [coat, hat]] of [["#ff8f6b", "#ffe27a"], ["#4fd1a5", "#ff9fd0"], ["#ffd257", "#ff6b8a"], ["#a98bff", "#fff1cf"]].entries()) {
        const turn = now / 2300 + (each * Math.PI) / 2;
        const down = Math.sin(turn);
        if (down > 0 === front) folk(context, 1395 + Math.cos(turn) * 45, 478 + down * 17, coat, hat, now, Math.max(0.5, stir.joy(1395, 474)), 0.9);
    }
};

const dolphins = (context: Paint, now: number) => {
    for (const [each, size] of [1, 0.76].entries()) {
        const age = (now % 6400) - each * 480;
        const along = age / 1650;
        splash(context, "#dff6ff", 1496, 138, age / 620);
        splash(context, "#dff6ff", 1652, 138, (age - 1560) / 620);
        if (along <= 0 || along >= 1) continue;
        context.save();
        context.translate(1496 + along * 156, 138 - Math.sin(along * Math.PI) * (54 - each * 14));
        context.rotate((along - 0.5) * 1.9);
        context.scale(size, size);
        disc(context, ["#6fa3c4", "#8db9d3"][each], 0, 0, 21, 8);
        for (const fin of [[[-2, -6], [-9, -17], [-11, -5]], [[-18, 0], [-31, -9], [-28, 9]], [[17, -2], [28, 1], [17, 4]]] as Spot[][]) shape(context, ["#6fa3c4", "#8db9d3"][each], fin, 3);
        disc(context, "#d9e8f0", 3, 4, 13, 3.4);
        disc(context, "#22364a", 14, -2, 1.5);
        context.restore();
    }
};

const leaping = (context: Paint, now: number) => {
    const age = now % 7600;
    const share = age / 1300;
    const [from, to, y] = [952, 1036, 704];
    splash(context, "#fff3a8", from, y, age / 620);
    splash(context, "#fff3a8", to, y, (age - 1220) / 620);
    if (share > 1) return;
    context.save();
    context.translate(from + (to - from) * share, y - Math.sin(share * Math.PI) * 62);
    context.rotate((share - 0.5) * 2.4);
    shape(context, "#ffe14d", [[-10, 0], [-22, -9], [-19, 0], [-22, 9]], 3);
    shape(context, "#ffe14d", [[-4, -5], [2, -14], [7, -5]], 3);
    disc(context, "#a3231c", 0, 0, 14, 7.6);
    for (const stripe of [-5, 1]) line(context, "#ffe14d", 2.4, [[stripe, -5.4], [stripe + 1.6, 0], [stripe, 5.4]]);
    disc(context, "#ffffff", 8, -2, 2.8);
    disc(context, "#2b1d15", 8.8, -2, 1.4);
    context.restore();
};

export default {
    id: "lavaLagoon",
    title: "Lava Lagoon",
    song: "ember",
    trick: sinkingStones,
    events: [
        { kind: "coins", name: "Eruption", soon: "The volcano throws gold onto the marked spaces next round", log: "The Volcano Threw Gold", from: [665, 285] },
        { kind: "gifts", name: "Luau", soon: "The village throws a party and hands everyone an item next round", log: "The Village Threw a Luau", paint: petals },
    ],
    junctions: {
        jetty: [170, 900],
        camp: [425, 800],
        falls: [440, 350],
        totem: [700, 575],
        vent: [890, 300],
        forge: [1190, 455],
        bluff: [1130, 785],
        springs: [800, 880],
        cinder: [925, 590],
        palms: [1405, 250],
        cape: [1510, 645],
    },
    trails: [
        { from: "camp", to: "falls", bends: [[300, 690], [320, 480]] },
        { from: "falls", to: "vent", bends: [[650, 205]] },
        { from: "falls", to: "totem" },
        { from: "vent", to: "forge" },
        { from: "vent", to: "palms", bends: [[1165, 205]] },
        { from: "forge", to: "palms" },
        { from: "palms", to: "cape", bends: [[1640, 420]] },
        { from: "forge", to: "cape" },
        { from: "cape", to: "bluff", bends: [[1345, 760]] },
        { from: "forge", to: "bluff" },
        { from: "bluff", to: "springs", bends: [[980, 940]] },
        { from: "springs", to: "totem" },
        { from: "camp", to: "springs", bends: [[610, 925]] },
        { from: "totem", to: "cinder", bridge: true },
        { from: "cinder", to: "vent", bridge: true },
    ],
    fills: [
        ["falls", [650, 215], "vent", [800, 450], "totem"],
        ["camp", [310, 690], [330, 480], "falls", "totem", "springs", [610, 915]],
        ["totem", "vent", "forge", "bluff", [980, 925], "springs"],
        ["vent", [1165, 215], "palms", "forge"],
        ["palms", [1630, 420], "cape", "forge"],
        ["forge", "cape", [1345, 755], "bluff"],
    ],
    scraps: [[[1745, 168], [1800, 176], [1812, 214], [1758, 222]]],
    start: "jetty",
    lane: { from: "jetty", to: "camp", bends: [[260, 935]] },
    lair: "cinder",
    portals: [[[320, 560], [1600, 430]]],
    die: [546, 602],
    homes: {
        gift: [[1400, 440], [1590, 560], [1350, 750], [1160, 205], [600, 900], [330, 480], [1290, 350]],
        lucky: [[650, 215], [1640, 420], [985, 925], [310, 690], [1250, 215]],
        again: [[540, 440], [1150, 620], [1350, 550], [760, 730], [1040, 380]],
        heal: [[600, 900], [1440, 700]],
    },
    sea: "rgba(255, 255, 255, 0.55)",
    birds: ["#ffe066", "#8ff0a4", "#ff9a7a"],
    sheds: "#c9f58c",
    ground: {
        open: "#17485a",
        bands: [
            { colour: "#1b5666", width: 300 },
            { colour: "#236a75", width: bandWidth },
            { colour: "#5d8f92", width: shoreWidth + 12 },
            { colour: "#463d49", width: shoreWidth },
            { colour: "#3f6a38", width: landWidth },
        ],
        patch: "#4a7a40",
        tuft: "#5c9350",
        speck: "rgba(255, 255, 255, 0.2)",
        trail: "#8a7768",
    },
    grow: {
        most: 120,
        tree: (context, x, y, size) => (Math.round(x + y) % 3 ? jungleTree : coveTree)(context, x, y, size),
        stone: (context, x, y, size) => rocks(context, x, y, size, basalt, ash),
    },
    bridge: steppingStones,
    toy: { land: lavaIsle, life: lavaLife, lamps: lavaLamps, space: lavaSpace, step: lavaStep, berths },
    weather: cloudShadows,
    lamps: [[665, 300, 110], [665, 300, 60], [945, 605, 340], [945, 600, 240], ...fires.map(([x, y]) => [x, y - 34, 60] as const), [1395, 480, 70], [1300, 655, 50], [242, 818, 40], [490, 806, 44]],
    under: (context) => {
        for (const [x, y, radiusX, radiusY, tilt] of [[190, 330, 160, 70, 0.5], [1700, 620, 130, 60, -0.4], [960, 1050, 420, 46, 0], [1500, 110, 260, 44, 0.1]]) disc(context, terrain.deep, x, y, radiusX, radiusY, tilt);
        for (const [x, y, colour] of [[1795, 560, "#b0566e"], [1818, 590, "#c9803e"], [1770, 600, "#8f66b0"], [120, 640, "#b0566e"], [92, 672, "#c9803e"], [1330, 930, "#8f66b0"], [1362, 950, "#b0566e"], [260, 130, "#c9803e"]] as const) {
            for (const [alongX, alongY, size] of [[-9, 2, 8], [0, -4, 10], [9, 3, 7]]) disc(context, alpha(colour, 0.5), x + alongX, y + alongY, size, size * 0.7);
        }
        for (const [x, y] of [[88, 300], [116, 318], [1852, 330], [1830, 742], [1480, 960]]) {
            disc(context, terrain.foam, x, y, 20, 9);
            disc(context, basalt, x, y - 3, 12, 8);
            disc(context, ash, x - 3, y - 6, 7, 4);
        }
    },
    detail: (context) => {
        pool(context, "#2b262f", shrunk(1.1));
        pool(context, "#3c2a2b", shrunk(1.03));
        pool(context, "#9c3a14", shrunk(0.97));
        pool(context, "#c2531a", shrunk(0.86));
        for (const [x, y, wide, tilt] of [[880, 470, 46, -0.5], [1052, 540, 34, 0.9], [1010, 760, 50, -0.3], [850, 740, 32, 0.6], [1075, 665, 24, 1.2], [800, 620, 22, 1.5]]) {
            disc(context, "#4a2a22", x, y, wide, wide * 0.42, tilt);
            disc(context, "#5d382b", x - 3, y - 3, wide * 0.7, wide * 0.24, tilt);
        }
        disc(context, basalt, 925, 600, 66, 44);
        disc(context, ash, 925, 593, 58, 36);
        line(context, "#9c3a14", 11, [[690, 432], [708, 470], [742, 492], [792, 506]]);
        line(context, "#c2531a", 5, [[690, 432], [708, 470], [742, 492], [800, 508]]);
        for (const [x, y, wide] of hotPools) {
            disc(context, "#6f675c", x, y + 4, wide + 11, wide * 0.5 + 9);
            disc(context, "#8d8474", x, y, wide + 8, wide * 0.5 + 6);
            disc(context, "#2c7f88", x, y + 1, wide, wide * 0.5);
            disc(context, "#48a3a5", x - wide * 0.16, y - 2, wide * 0.66, wide * 0.28);
        }
        line(context, "#2c7f88", 7, [[556, 704], [568, 716], [578, 724]]);
        line(context, "#2c7f88", 7, [[646, 706], [638, 716], [632, 722]]);
        disc(context, "#6d5c44", 1395, 468, 62, 32);
        for (let plank = 0; plank < 5; plank++) block(context, terrain.plank, 214 + plank * 2, 800 + plank * 14.3, 40, 11, 3);
    },
    landmarks: [
        { x: 668, y: 440, room: 118, paint: volcano },
        { x: 1352, y: 412, room: 44, paint: (context, x, y) => tikiHut(context, x, y, 0.95) },
        { x: 1510, y: 424, room: 46, paint: (context, x, y) => tikiHut(context, x, y, 1.05) },
        { x: 1478, y: 548, room: 44, paint: (context, x, y) => tikiHut(context, x, y, 0.85) },
        { x: 1395, y: 478, room: 60, paint: campfire },
        { x: 252, y: 842, room: 30, paint: (context, x, y) => tikiHut(context, x, y, 0.7, true) },
        ...masks.map(([x, y, room, size, tone]) => ({ x, y, room, paint: (context: Paint) => tikiMask(context, x, y, size, tone) })),
        { ...turtle, room: 10, paint: shell },
        {
            x: 1300,
            y: 690,
            room: 58,
            paint: (context, x, y) => {
                tikiHut(context, x - 12, y, 0.95);
                for (const [alongX, lean, tone] of [[34, 0.12, "#b0553d"], [49, 0.16, "#3d7f95"], [64, 0.2, "#b98b2f"]] as const) surfboard(context, x + alongX, y + 2, lean, tone);
                line(context, terrain.trunk, 4, [[x + 24, y - 24], [x + 76, y - 24]]);
            },
        },
        {
            x: 455,
            y: 640,
            room: 46,
            paint: (context, x, y) => {
                for (const side of [-34, 34]) palm(context, x + side, y, 1, 42);
            },
        },
        { x: 1778, y: 196, room: 20, paint: (context, x, y) => palm(context, x, y, 1.15, 44) },
        {
            x: 1798,
            y: 206,
            room: 16,
            paint: (context, x, y) => {
                shadow(context, x, y, 12);
                block(context, terrain.timber, x - 12, y - 14, 24, 15, 3);
                block(context, terrain.gold, x - 12, y - 18, 24, 8, 4);
            },
        },
    ],
    bare: [[945, 590, 200], [965, 730, 130], [560, 590, 62], [1395, 470, 66], [760, 480, 60], [602, 755, 86], [512, 690, 52]],
    moving: (context, now, stir) => {
        const breath = 0.5 + 0.5 * Math.sin(now / 1500);
        drawGlow(context, 945, 605, 210 + breath * 24, molten);
        for (let flow = 0; flow < 5; flow++) {
            const [x, y] = [850 + ((flow * 67) % 220), 450 + flow * 68];
            const sway = Math.sin(now / 1900 + flow * 1.7) * 14;
            line(context, alpha(ember, 0.5 + 0.3 * Math.sin(now / 800 + flow)), 4, [[x - 34 + sway, y], [x + sway, y + 8], [x + 34 + sway, y - 2]]);
        }
        for (const [x, y, size, beat] of bubbles) {
            const age = ((now + beat) % 3600) / 1300;
            if (age > 1.3) continue;
            if (age < 1) {
                disc(context, molten, x, y, size * age, size * age * 0.8);
                disc(context, ember, x - size * 0.25 * age, y - size * 0.3 * age, size * 0.4 * age);
                continue;
            }
            const burst = (age - 1) / 0.3;
            for (let drop = 0; drop < 5; drop++) disc(context, alpha(ember, 1 - burst), x + Math.cos(drop * 1.26) * size * (1 + burst * 1.4), y - Math.abs(Math.sin(drop * 1.26)) * size * 1.5 * Math.sin(burst * Math.PI) - 2, 2.6);
        }
        drawGlow(context, 665, 288, 56 + breath * 16, molten);
        smoke(context, 665, 280, now, 2.4);
        for (let spark = 0; spark < 9; spark++) {
            const rise = (now / 2600 + spark * 0.137) % 1;
            const lean = ((spark * 37) % 60) - 30;
            disc(context, alpha(ember, 1 - rise), 665 + lean * rise, 286 - Math.sin(rise * Math.PI * 0.6) * (54 + (spark % 4) * 12), 2.4);
        }
        const puffed = (now % 9000) / 3000;
        if (puffed < 1) ring(context, alpha(steam, 0.75 * Math.sin(puffed * Math.PI)), 7 - puffed * 4, 660 + Math.sin(puffed * 3) * 5, 270 - puffed * 160, 9 + puffed * 21, 4 + puffed * 8);
        leaping(context, now);
        for (const [x, y, wide] of hotPools) smoke(context, x, y - 8, now + wide * 90, wide / 46);
        for (const one of capybaras) capybara(context, one, now, stir);
        hammock(context, now, stir);
        chanting(context, now, stir);
        for (const [x, y] of fires) {
            block(context, "#8a5a3c", x - 2.5, y - 30, 5, 30);
            flame(context, x, y - 30, now, 0.8 + stir.joy(x, y) * 0.5);
        }
        dancers(context, now, stir, false);
        flame(context, 1395, 474, now, 1 + stir.joy(1395, 474) * 0.4);
        dancers(context, now, stir, true);
        whale(context, 178, 205, now);
        swimming(context, now);
        surfer(context, now);
        folk(context, 1738, 232, "#fff1cf", "#c98a4a", now, now % 9400 < 4200 ? 0.6 : stir.joy(1738, 232));
        const trip = (now / 52000) % 1;
        const [boatX, boatY] = [1900 - trip * 900, 1000 + Math.sin(now / 900) * 2 - trip * 18];
        context.globalAlpha = Math.min(1, trip * 10, (1 - trip) * 10);
        disc(context, terrain.foam, boatX, boatY + 6, 48, 7);
        shape(context, "#d98a4e", [[boatX - 44, boatY - 8], [boatX + 44, boatY - 8], [boatX + 28, boatY + 8], [boatX - 28, boatY + 8]]);
        for (const [seat, tone] of [[-16, "#e0b35a"], [12, "#63b270"]] as const) {
            disc(context, tone, boatX + seat, boatY - 18, 7);
            const stroke = Math.sin(now / 330) * 9;
            line(context, "#e6d3a8", 3, [[boatX + seat + 4, boatY - 14], [boatX + seat + stroke, boatY + 12]]);
        }
        context.globalAlpha = 1;
        dolphins(context, now);
        const scuttle = Math.sin(now / 2400);
        const [crabX, crabY] = [1238 + scuttle * 34, 858 + Math.abs(Math.sin(now / 90)) * 1.5];
        for (const side of [-1, 1]) {
            line(context, colours.danger, 2.5, [[crabX + side * 6, crabY], [crabX + side * 13, crabY + 6]]);
            disc(context, colours.danger, crabX + side * 13, crabY - 6, 4, 3.4);
            disc(context, "#ffffff", crabX + side * 3, crabY - 8, 2.2);
        }
        disc(context, colours.danger, crabX, crabY, 9, 6);
        if (now % 2600 < 500) glint(context, terrain.cap, 1798, 190, 9 * Math.sin(((now % 2600) / 500) * Math.PI));
    },
} satisfies BoardSpec;

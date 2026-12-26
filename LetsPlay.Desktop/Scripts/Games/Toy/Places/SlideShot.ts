import { dots } from "../../Scenery.ts";
import { drawStill, roundTop } from "../../Theme.ts";
import { paintPot } from "../Backstage.ts";
import { mouse } from "../Beasts.ts";
import { gloss } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { brushOf, lying, pencilOf, spotted, tinMug } from "../FieldCamp.ts";
import { chalet } from "../FrostPeakModels.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, spun } from "../Mould.ts";
import { of, softly } from "../Outdoors.ts";
import { formed, luck, whole } from "../Props.ts";
import { oblong } from "../Saloon.ts";
import { onionChurch } from "../SkiLand.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import { lean, rise } from "../Stage.ts";
import { benchLamp, blockPlane, boxDrum, brushFir, brushTin, chipOf, drumBed, nutcracker, pinned, shaving, windKey, woodenPart } from "../ToyBench.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, drawToyLayer, inMood, keepToys } from "../Toys.ts";
import { toyTrain } from "../ToyShelf.ts";
import { snowMan } from "../WinterLand.ts";

type Paint = CanvasRenderingContext2D;
type Print = OffscreenCanvasRenderingContext2D;

const rink = { x: 960, y: 545, radius: 440 };
const low = -70;
const lamplight: Partial<Mood> = { tint: [1.08, 0.96, 0.82], dome: [0.34, 0.36, 0.46], front: 2.2, contrast: 1.1, richness: 1.04, pool: [760, 420, 1360, 0.42] };
const gilt: Skin = { kind: "metal", colour: "#cf9a43" };
const onBench = (y: number): number => y + low * rise;
const around = (reach: number, turn: number): Flat => [rink.x + Math.cos((turn / 180) * Math.PI) * reach, rink.y + Math.sin((turn / 180) * Math.PI) * reach];

const layIce = ({ loose }: Diorama, print: Print): void => {
    loose.lathe({ kind: "ice", colour: "#9ccbff" }, rink.x, rink.y, 0, [[0, 0, 0, 1], [rink.radius + 6, 0, 0, 1]], 96);
    print.save();
    print.beginPath();
    print.arc(rink.x, rink.y, rink.radius + 6, 0, whole);
    print.clip();
    for (const [x, y, wide] of [[700, 360, 250], [1210, 470, 290], [820, 760, 270]] as const) for (const size of [1, 0.75, 0.5]) spotted(print, "rgba(255, 255, 255, 0.05)", [x, y, wide * size, wide * 0.3 * size, -0.35]);
    for (let pebble = 0; pebble < 2600; pebble++) {
        const [turn, away] = [pebble * 2.39996, rink.radius * Math.sqrt((pebble + 0.5) / 2600)];
        spotted(print, pebble % 5 < 3 ? `rgba(255, 255, 255, ${0.14 + 0.22 * luck(pebble, 1)})` : `rgba(74, 120, 184, ${0.12 + 0.2 * luck(pebble, 1)})`, [rink.x + Math.cos(turn) * away + 9 * luck(pebble, 2), rink.y + Math.sin(turn) * away + 9 * luck(pebble, 3), 1 + 1.2 * luck(pebble, 4)]);
    }
    Object.assign(print, { strokeStyle: "rgba(255, 255, 255, 0.2)", lineWidth: 3, lineCap: "round" });
    for (let track = 0; track < 16; track++) {
        const [x, y, reach, from] = [rink.x + 840 * (luck(track, 5) - 0.5), rink.y + 840 * (luck(track, 6) - 0.5), 380 + 520 * luck(track, 7), luck(track, 8) * whole];
        print.beginPath();
        print.arc(x, y, reach, from, from + 0.2 + 0.4 * luck(track, 9));
        print.stroke();
    }
    const brim = print.createRadialGradient(rink.x, rink.y, rink.radius - 54, rink.x, rink.y, rink.radius);
    for (const [at, part] of [[0, 0], [0.5, 0.07], [0.84, 0.22], [1, 0.46]]) brim.addColorStop(at, `rgba(28, 58, 118, ${part})`);
    print.fillStyle = brim;
    print.fillRect(rink.x - 450, rink.y - 450, 900, 900);
    print.restore();
};

const bank = (reach: number, turn: number): number => 5 + 9 * Math.sin(((reach - 456) / 66) * Math.PI) ** 0.7 + 7 * lumps(reach / 26, Math.cos(turn) * 9, Math.sin(turn) * 9);
const layGlobe = (toys: Diorama, print: Print): void => {
    const { loose } = toys;
    loose.tube(gilt, Array.from({ length: 121 }, (_, step): Vec => [...around(450, step * 3), 0]), 8, 14);
    const [lit, shade] = ["#d5e1f5", "#9fb9e2"].map(colourOf);
    formed(loose, "cotton", 220, 9, (across, down) => {
        const [turn, reach] = [across * whole, 523 - 68 * down];
        return [rink.x + Math.cos(turn) * reach, rink.y + Math.sin(turn) * reach, down > 0.97 || down < 0.03 ? -2 : bank(reach, turn)];
    }, (across, down) => blend(shade, lit, smooth(-0.24, 0.26, lumps(across * 60, down * 3, 4) + 0.06)));
    loose.lathe(gilt, rink.x, rink.y, 0, eased([[521, -4], [521, 7], [533, 7], [533, -4]], [0, 2.4, 2.4, 0]), 128);
    const wall = eased([[531, 0], [545, 7], [559, 0], [592, 0], [607, -18], [603, -50], [611, -55], [616, -70]], [0, 13, 1, 13, 14, 8, 4, 0]);
    for (let stave = 0; stave < 36; stave++) {
        const at = (stave / 36) * whole;
        loose.within(placed(moved(rink.x, rink.y, 0), spun(at)), () => loose.lathe({ kind: "wood", colour: of(["#7a4730", "#6d3d29", "#744229"], stave * 5 + (stave % 4)), turn: (at + 0.087 + Math.PI / 2) % Math.PI }, 0, 0, 0, wall, 4, whole / 36));
    }
    loose.lathe(gilt, rink.x, rink.y, 0, eased([[555, 0], [556.4, 3], [560, 3], [561.4, 0]], [0, 1.2, 1.2, 0]), 128);
    const [from, to] = [0.6, 0.9];
    const bend = (reach: number, step: number): Flat => { const turn = from + (to - from) * step; return [rink.x + Math.cos(turn) * reach, rink.y + Math.sin(turn) * reach]; };
    const steps = Array.from({ length: 21 }, (_, step) => step / 20);
    loose.slab({ kind: "metal", colour: "#dcae56" }, [softly([...steps.map((step) => bend(563, step)), ...steps.map((step) => bend(592, 1 - step))], 5)], -0.6, 3.2, 1);
    for (const step of [0.05, 0.95]) loose.lathe({ kind: "metal", colour: "#a8761f" }, ...bend(577.5, step), 2.4, eased([[0, 0], [4.4, 0], [3, 2.2], [0, 2.6]], 0.9), 14);
    Object.assign(print, { strokeStyle: "rgba(74, 42, 12, 0.8)", fillStyle: "rgba(74, 42, 12, 0.8)", lineWidth: 1.6, lineCap: "round" });
    for (const [reach, start, end] of [[574, 0.64, 0.715], [581, 0.64, 0.7], [574, 0.785, 0.86], [581, 0.785, 0.845]] as const) {
        print.beginPath();
        print.arc(rink.x, rink.y - 2, reach, start, end);
        print.stroke();
    }
    for (let ray = 0; ray < 6; ray++) {
        const [x, y] = [rink.x + Math.cos(0.75) * 577.5, rink.y - 2 + Math.sin(0.75) * 577.5];
        print.beginPath();
        print.moveTo(x, y);
        print.lineTo(x + Math.cos((ray / 6) * whole) * 7.4, y + Math.sin((ray / 6) * whole) * 7.4);
        print.stroke();
    }
};

const layVillage = (toys: Diorama): void => {
    const set = (mould: Mould, turn: number, size: number, look: number, reach: number, tint = "#ffffff", other = tint): void => {
        const [x, y] = around(reach, turn);
        toys.put(mould, x, y, { z: 7, size, turn: look, tint, other });
    };
    const roofs = ["#a5483b", "#54667c", "#94593f", "#6f4a3c"];
    const walls = ["#e6cfa4", "#c08a55", "#d9b98a", "#b9714a", "#e3d5b8"];
    for (const [at, [turn, kind, size, look]] of ([[213, 0, 0.84, 0.2], [203.5, 2, 0.9, -0.12], [195, 1, 0.8, 0.22], [174, 3, 0.9, 0.1], [165, 1, 0.78, -0.22], [147, 1, 0.74, 0.3], [-54, 1, 0.64, 0.16], [-33, 1, 0.86, -0.2], [-23.5, 1, 0.84, 0.12], [-14.5, 0, 0.84, -0.12], [-3, 2, 0.92, 0.18], [7, 3, 0.82, -0.18], [30, 0, 0.74, -0.28]] as const).entries()) {
        set(chalet(kind), turn, size, look, turn > 20 && turn < 160 ? 500 : 492, of(walls, at * 2), of(roofs, at));
        if (at % 2 === 0) toys.light([...around(474, turn + 1), 22], 70, "#ffb85e", 0.55);
    }
    set(onionChurch(), 184.5, 0.76, 0.1, 491);
    for (const [turn, reach] of [[188.5, 466], [208.5, 468], [169.5, 466], [-28.5, 467], [-8.5, 466]] as const) {
        const [x, y] = around(reach, turn);
        toys.loose.post({ kind: "painted", colour: "#4a5c74" }, x, y, 5, 3.4, 3, 1);
        toys.loose.post({ kind: "painted", colour: "#4a5c74" }, x, y, 6, 1.9, 21, 0.6, 1.5);
        toys.loose.ball({ kind: "glow", colour: "#ffc45c", glow: 1 }, x, y, 30, 5, 5, 5.2);
        toys.light([x, y, 26], 60, "#ffb85e", 0.9);
    }
    const greens = ["#3d7a63", "#5b8f6a", "#2f6660", "#4d8a7a"];
    const fir = (turn: number, reach: number, look: number, size: number): void => set(brushFir(look, of(greens, look * 3 + 1)), turn, size, look * 1.7, reach);
    for (let tree = 0; tree < 27; tree++) fir(231 + tree * 2.7 + 1.9 * luck(tree, 1), 472 + 38 * luck(tree, 2), tree, 0.72 + 0.34 * luck(tree, 3));
    for (const [at, [turn, reach, size]] of ([[225, 484, 0.9], [220, 503, 1.05], [208, 505, 1.1], [199, 509, 1], [190, 510, 0.9], [179.5, 510, 1.05], [178, 474, 0.66], [169.5, 509, 1], [160, 502, 1.05], [157, 482, 0.8], [153, 507, 0.92], [141, 503, 1], [137, 499, 0.74], [132.5, 507, 0.86], [-49, 504, 1.06], [-45, 484, 0.86], [-41, 506, 0.94], [-28, 508, 1.05], [-19, 509, 0.98], [-9, 510, 1.05], [2, 508, 0.94], [12.5, 504, 1.06], [16, 484, 0.8], [20, 507, 0.96], [36, 502, 1], [40, 506, 0.8], [46, 504, 0.9]] as const).entries()) fir(turn, reach, at, size);
    set(snowMan(0), 157, 0.36, -0.3, 468);
    set(snowMan(2), 13, 0.34, 0.3, 466);
    for (let drift = 0; drift < 26; drift++) {
        const [x, y] = around(486 + 26 * luck(drift, 4), 50 + drift * 3.3);
        toys.loose.blob({ kind: "cotton", colour: "#c6d6f0" }, x, y, 3, 12 + 12 * luck(drift, 5), 8 + 5 * luck(drift, 6), 6 + 6 * luck(drift, 7), 0.24, drift, 1.7, 16);
    }
};

const layBoards = ({ loose }: Diorama, print: Print): void => {
    let x = -60;
    for (let board = 0; x < 1990; board++) {
        const wide = 128 + 44 * luck(board, 2);
        loose.box({ kind: "wood", colour: of(["#9c7349", "#a87d52", "#926a42", "#a3774b"], board * 3), along: 1 }, x + wide / 2, 520, low - 20, wide - 2, 1500, 20, 3);
        x += wide;
    }
    for (const [x, y] of [[384, 236], [1668, 396], [1622, 1002], [352, 700]] as const) {
        spotted(print, "rgba(255, 226, 170, 0.35)", [x + 1, y + 2, 13, 12]);
        spotted(print, "rgba(48, 26, 12, 0.92)", [x, y, 11.6, 10.6]);
        spotted(print, "rgba(20, 10, 6, 0.6)", [x - 1.4, y - 2, 9, 7]);
    }
    Object.assign(print, { strokeStyle: "rgba(74, 42, 20, 0.34)", lineWidth: 5 });
    for (const [x, y, from, to] of [[1700, 508, 0.4, 5.6], [292, 452, 3.4, 8.2]] as const) {
        print.beginPath();
        print.ellipse(x, y, 45, 43, 0, from, to);
        print.stroke();
    }
    print.save();
    print.translate(270, 310);
    print.rotate(0.6);
    print.scale(1, 0.74);
    const shine = print.createRadialGradient(0, 0, 0, 0, 0, 400);
    for (const [at, part] of [[0, 0.42], [0.3, 0.32], [0.62, 0.13], [1, 0]]) shine.addColorStop(at, `rgba(255, 212, 138, ${part})`);
    print.fillStyle = shine;
    print.fillRect(-400, -400, 800, 800);
    print.restore();
    for (let fleck = 0; fleck < 900; fleck++) {
        const [turn, out] = [luck(fleck, 1) * whole, 30 + 300 * luck(fleck, 2) ** 1.6];
        const [homeX, homeY] = of([[1740, 860], [1740, 860], [250, 820], [1640, 180], [340, 330]] as const, fleck);
        spotted(print, `rgba(244, 214, 160, ${0.3 + 0.4 * luck(fleck, 3)})`, [homeX + Math.cos(turn) * out, homeY + Math.sin(turn) * out * 0.8, 1.2 + 2 * luck(fleck, 4), 0.8 + luck(fleck, 5), turn * 3]);
    }
    for (let drop = 0; drop < 54; drop++) {
        const [turn, out] = [luck(drop, 11) * whole, 60 + 230 * luck(drop, 12)];
        const [homeX, homeY] = of([[330, 120], [250, 300], [1830, 270]] as const, drop);
        spotted(print, `${of(["#b5473a", "#3f76a8", "#d9a640", "#5f8f52", "#e6dcc4"], drop)}b0`, [homeX + Math.cos(turn) * out, homeY + Math.sin(turn) * out, 2 + 5 * luck(drop, 13) ** 2, 2 + 4 * luck(drop, 14) ** 2, turn]);
    }
};

const laid = (toys: Diorama, print: Print, x: number, y: number, z: number, turn: number, shape: () => void, drawing: () => void): void => {
    toys.loose.within(placed(moved(x, onBench(y), z), spun(turn)), shape);
    print.save();
    print.translate(x, y);
    print.rotate(turn);
    drawing();
    print.restore();
};
const layRule = (toys: Diorama, print: Print): void => {
    const spots: readonly Flat[] = [[22, 836], [186, 872], [66, 942], [226, 990], [332, 914]];
    for (const [part, [toX, toY]] of spots.slice(1).entries()) {
        const [fromX, fromY] = spots[part];
        const [long, z] = [Math.hypot(toX - fromX, toY - fromY), low + 1 + (part % 2) * 5];
        laid(toys, print, (fromX + toX) / 2, (fromY + toY) / 2, z, Math.atan2(toY - fromY, toX - fromX), () => toys.loose.box({ kind: "painted", colour: "#dba83c" }, 0, 0, 0, long + 18, 19, 5, 1.6), () => {
            for (let mark = 0; mark * 7 < long - 24; mark++) {
                print.fillStyle = mark % 5 ? "rgba(58, 36, 18, 0.75)" : "rgba(150, 40, 28, 0.95)";
                print.fillRect(mark * 7 - long / 2 + 12, -12 - (part % 2) * 4, 1.6, mark % 5 ? 6 : 10);
            }
        });
        toys.loose.lathe(gilt, toX, onBench(toY), z + 4, eased([[0, 0], [7.4, 0], [6, 4], [0, 4.6]], 1.6), 20);
    }
};

const mug = { x: 1806, y: 440 };
const box = { x: 1744, y: 664, turn: 0.1 };
const key = { x: 1549, y: 453, turn: -0.2 };
const layBench = (toys: Diorama): void => {
    const { loose } = toys;
    const print = toys.print(low - 4, 3);
    Object.assign(toys, { top: 190, floor: low - 24 });
    layBoards(toys, print);
    layIce(toys, print);
    layGlobe(toys, print);
    layVillage(toys);
    toys.light([250, 230, 130], 760, "#ffbe72", 1.5);
    laid(toys, print, 172, 620, low, -0.05, () => loose.slab({ kind: "paper", colour: "#c4a572" }, [oblong(-128, -214, 126, 196, 3)], 0, 2, 0.8), () => {
        for (const [tone, x, y, wide, tall, turn] of [["#b5473a", 100, -136, 24, 7, 1.2], ["#b5473a", 106, -92, 16, 5, 1], ["#3a5a8c", 100, 62, 22, 6, 1.4], ["#d9a640", -102, 128, 14, 11, 0.3], ["#2c2830", 92, -190, 14, 6, 0.2]] as const) spotted(print, `${tone}d0`, [x, y, wide, tall, turn]);
    });
    toys.copy(nutcracker(), placed(moved(166, onBench(806), low + 44), spun(-0.07), spun(Math.PI / 2, 0)));
    for (const [shape, x, y, size, tone] of [[0, 352, 118, 3, "#b5473a"], [2, 446, 84, 2.6, "#3f76a8"], [1, 300, 268, 2.9, "#d9a640"]] as const) toys.put(paintPot(shape, tone), x, onBench(y), { z: low, size, turn: x });
    for (const [x, y, tone] of [[412, 178, "#b5473a"], [252, 344, "#d9a640"]] as const) {
        loose.lathe({ kind: "metal", colour: "#b4bac2" }, x, onBench(y), low, eased([[0, 0], [31, 0], [33, 5], [30, 7], [29, 4], [0, 4]], [0, 1.4, 1.4, 1, 1, 0]), 32);
        loose.blob(gloss(tone), x - 3, onBench(y) + 2, low + 4, 23, 20, 2, 0.4, x, 1.5, 22);
    }
    lying(toys, brushOf(170), 330, onBench(436), 1.2, 1, "#4f7f8c", "#b5473a", low + 2);
    lying(toys, pencilOf(150), 322, onBench(610), 1.86, 1, "#c4553f", "#c4553f", low);
    layRule(toys, print);
    toys.put(toyTrain(), 1610, onBench(148), { z: low, size: 1.12, turn: -0.16, tint: "#4f8a5a" });
    toys.put(brushTin(), 1838, onBench(268), { z: low, size: 1 });
    toys.put(tinMug(), mug.x, onBench(mug.y), { z: low, size: 1, turn: 0.2, tint: "#b5563f" });
    toys.put(drumBed(), box.x, onBench(box.y), { z: low, turn: box.turn });
    toys.put(boxDrum(), box.x, onBench(box.y), { z: low, turn: box.turn });
    loose.within(placed(moved(...around(601, (key.turn / Math.PI) * 180), -36), spun(key.turn), spun(Math.PI / 2, 1)), () => loose.lathe(gilt, 0, 0, -4, eased([[0, 0], [15, 0], [15, 7], [10, 11], [0, 11]], [0, 2, 2, 2, 0]), 28));
    spotted(print, "rgba(44, 22, 8, 0.24)", [key.x + 58, key.y + 12, 40, 26, key.turn], [key.x + 60, key.y + 12, 31, 18, key.turn]);
    toys.put(mouse(0, true), 1578, onBench(916), { z: low, size: 2.2, turn: -0.5 });
    lying(toys, blockPlane(), 1728, onBench(868), -0.3, 1.06, "#ffffff", "#ffffff", low);
    for (const [part, [kind, x, y]] of ([[0, 1498, 196], [0, 1552, 246], [2, 1624, 262], [1, 1700, 1012], [4, 1886, 770], [3, 370, 944], [0, 424, 1000], [2, 1534, 938], [0, 1642, 560]] as const).entries()) toys.put(woodenPart(kind), x, onBench(y), { z: low, turn: part * 1.7, size: 1.1 });
    for (let curl = 0; curl < 26; curl++) {
        const [homeX, homeY, wide] = of([[1700, 930, 190], [1840, 900, 80], [1600, 860, 70], [300, 850, 110], [1560, 720, 60]] as const, curl);
        const [x, y] = [homeX + (luck(curl, 21) - 0.5) * 2 * wide, homeY + (luck(curl, 22) - 0.5) * 130];
        if (Math.hypot(x - rink.x, y - rink.y - 52) > 650) toys.put(shaving(curl), x, onBench(y), { z: low, size: 0.8 + 0.6 * luck(curl, 23), turn: curl * 2.1, tint: chipOf(curl) });
    }
};

const lamp: Wanted = { key: "slideShot lamp", box: [420, 460], floats: true, build: (toys) => {
    toys.light([90, 60, 40], 260, "#ffcf86", 1.4);
    toys.put(benchLamp(), 0, 0, { z: 0, size: 1.1 });
} };
const crank: Wanted = { key: "slideShot key", box: [110, 100], floats: true, build: (toys) => toys.put(windKey(), -40, 0, { z: 0, size: 1.1 }) };
const plate: Wanted = { key: "slideShot plate", box: [286, 92], build: ({ loose }) => {
    loose.slab(gilt, [oblong(-128, -31, 128, 31, 12)], 0, 6, 2.4);
    loose.slab(gloss("#2a2c38"), [oblong(-119, -23, 119, 23, 8)], 4, 3, 1.2);
    for (const side of [-1, 1]) loose.lathe({ kind: "metal", colour: "#e6c077" }, side * 109, 0, 6, eased([[0, 0], [5, 0], [4, 3], [0, 3.4]], 1.2), 16);
} };

const flakes = Array.from({ length: 64 }, (_, flake) => ({ out: 508 * Math.sqrt(luck(flake, 31)), turn: luck(flake, 32) * whole, late: luck(flake, 33), pace: 0.6 + 0.8 * luck(flake, 34), size: 2.2 + 3.4 * luck(flake, 35) }));
const drawMusic = (context: Paint, now: number): void => {
    const [cos, sin] = [Math.cos(box.turn), Math.sin(box.turn)];
    const spots = pinned.flatMap(({ along, turn }) => {
        const at = turn - now / 1900;
        const y = 33 * Math.cos(at);
        return 0.6 * Math.cos(at) + 0.8 * Math.sin(at) > 0.2 ? [[box.x + along * cos - y * sin, box.y + lean * (along * sin + y * cos - rise * (44 + 33 * Math.sin(at)))] as const] : [];
    });
    dots(context, "rgba(70, 38, 8, 0.55)", spots.map(([x, y]) => [x + 1.2, y + 1.6, 2.3]));
    dots(context, "#d3dae2", spots.map(([x, y]) => [x, y, 1.9]));
    const flat = 1.2 * Math.cos(now / 1500);
    context.save();
    context.translate(key.x, key.y);
    context.rotate(key.turn);
    context.translate(42, 0);
    context.scale(1, Math.sign(flat || 1) * Math.max(0.2, Math.abs(flat)));
    drawToy(context, crank.key, 0, 0, crank.box, crank.build, { floats: true, steady: true });
    context.restore();
};
const drawGlass = (context: Paint): void => {
    for (const [name, x, y, wide, bends] of [["near", -330, -350, 400, [[487, 3.56, 4.16, 44, 0.12], [488, 3.58, 4.14, 34, 0.12], [489, 3.61, 4.11, 22, 0.14], [488, 4.2, 4.34, 26, 0.13], [488, 4.21, 4.33, 17, 0.17], [516, 3.5, 4.46, 5, 0.6]]], ["far", 372, 322, 320, [[490, 0.42, 0.72, 28, 0.12], [490, 0.44, 0.7, 18, 0.14], [516, 0.36, 0.98, 4, 0.5]]]] as const) drawStill(context, `splash slideShot glass ${name}`, [rink.x + x, rink.y + y, wide, wide], (still) => {
        for (const [reach, from, to, thick, part] of bends) {
            still.fillStyle = `rgba(255, 246, 226, ${part})`;
            still.beginPath();
            for (let step = 0; step <= 80; step++) {
                const share = step <= 40 ? step / 40 : 2 - step / 40;
                const away = reach + (step <= 40 ? 0.5 : -0.5) * thick * Math.sin(share * Math.PI) ** 0.45;
                still.lineTo(Math.cos(from + (to - from) * share) * away - x, Math.sin(from + (to - from) * share) * away - y);
            }
            still.fill();
        }
    }, 1);
};
const drawFlakes = (context: Paint, now: number, whirl: number): void => {
    const falling = flakes.map(({ out, turn, late, pace, size }) => {
        const sunk = ((now * pace) / 7000 + late) % 1;
        const way = turn + now / 21000 + whirl * (0.6 + pace) + 0.3 * Math.sin(now / 2400 + turn * 3);
        return { level: Math.ceil(4 * Math.sin(sunk * Math.PI) ** 0.6), spot: [rink.x + Math.cos(way) * out, rink.y + Math.sin(way) * out, size * (1 - 0.55 * sunk)] as const };
    });
    for (let level = 1; level < 5; level++) dots(context, `rgba(255, 255, 255, ${level * 0.21})`, falling.filter((flake) => flake.level === level).map(({ spot }) => spot));
};
export const drawBench = (context: Paint, now: number, whirl: number): boolean => {
    if (!drawToyLayer(context, "slideShot", "bench", layBench, lamplight)) return false;
    inMood(lamplight, () => {
        keepToys(context, [lamp, crank, plate], 1, true);
        drawMusic(context, now);
        drawToy(context, lamp.key, 96, 168, lamp.box, lamp.build, { floats: true, steady: true });
    });
    drawPlume(context, "#fff0d8", mug.x, mug.y - 62, now, 0.7, { strong: 0.5, wind: 0.3 });
    drawFlakes(context, now, whirl);
    drawGlass(context);
    return true;
};
export const drawSign = (context: Paint): void => inMood(lamplight, () => void drawToy(context, plate.key, rink.x, roundTop - 1, plate.box, plate.build, { steady: true, mirrors: false }));
export const drawRings = (context: Paint, x: number, y: number, [near, middle, far]: readonly number[]): void => drawStill(context, "splash slideShot house", [x, y, far * 2 + 4, far * 2 + 4], (still) => {
    for (const [tone, reach] of [["#2d6cab", far], ["#6fb0e4", far - 5], ["#4482bd", far - 8], ["#b9cfe8", middle], ["#eaf2fb", middle - 4], ["#c9483f", near], ["#dc6353", near - 4], ["#eaf2fb", 15]] as const) dots(still, tone, [[0, 0, reach]]);
    dots(still, "rgba(255, 255, 255, 0.34)", Array.from({ length: 460 }, (_, pebble) => { const [turn, out] = [pebble * 2.39996, (far - 6) * Math.sqrt((pebble + 0.5) / 460)]; return [Math.cos(turn) * out + 7 * luck(pebble, 51), Math.sin(turn) * out + 7 * luck(pebble, 52), 0.8 + luck(pebble, 53)] as const; }));
}, 1);

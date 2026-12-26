import { clamp } from "../../Geometry.ts";
import { fireball } from "../../Scenery.ts";
import { alpha, drawStill, ease } from "../../Theme.ts";
import { dog } from "../Beasts.ts";
import { gloss } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { showToy } from "../Front.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { lightUp } from "../Light.ts";
import { fallen, glassGarden, glassRibs, hangar, mailBox, moonPod, moonTunnel, strayRock, wreck } from "../MoonHome.ts";
import { antenna, solar, starry, supplies } from "../MoonModels.ts";
import type { Vec } from "../Mould.ts";
import { lumps, moved } from "../Mould.ts";
import { of, softly, washingLine } from "../Outdoors.ts";
import { formed, luck, whole } from "../Props.ts";
import { walk } from "../RaceTrack.ts";
import { curved } from "../Sewing.ts";
import { drawPlume, drawPuff, type Smoke, steam } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, drawToyLayer, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
type Print = OffscreenCanvasRenderingContext2D;

const lowSun: Partial<Mood> = { lamp: [-0.7, -0.34, 0.56], spread: 0.07, tint: [1.08, 1.05, 1], dome: [0.22, 0.25, 0.34], front: 2, exposure: 1.04, contrast: 1.12, richness: 1.04, pool: [960, 540, 1500, 0.3] };

const old: readonly (readonly [x: number, y: number, reach: number])[] = [[430, 590, 118], [1330, 270, 84], [1590, 700, 100], [840, 930, 74], [960, 220, 46], [1120, 620, 58], [700, 430, 38], [1400, 960, 58], [330, 270, 54], [620, 760, 34], [1500, 470, 34], [1020, 800, 28], [560, 170, 32], [250, 860, 62], [1250, 440, 26], [780, 240, 28], [1210, 850, 36], [930, 480, 30]];
const edgeAt = (x: number): number => 58 + 34 * ((x - 960) / 960) ** 2;
const sunk = (x: number, y: number): readonly [high: number, dark: number] => {
    let [high, dark] = [9 * lumps(x / 250, y / 170, 3.5) + 3 * lumps(x / 80, y / 60, 8), 0];
    for (const [atX, atY, reach] of old) {
        const [awayX, awayY] = [(x - atX) / reach, ((y - atY) * 1.12) / reach];
        const far = Math.hypot(awayX, awayY);
        if (far > 1.9) continue;
        const near = far / (1 + 0.05 * Math.sin(Math.atan2(awayY, awayX) * 3 + atX) + 0.03 * Math.sin(Math.atan2(awayY, awayX) * 7 + atY));
        const rim = 2.6 + reach * 0.06;
        high += near < 1 ? rim - (rim + reach * 0.16) * (1 - smooth(0.34, 1, near)) : rim * (1 - smooth(1, 1.7, near));
        dark += near < 1 ? 0.3 * (1 - smooth(0.5, 0.98, near)) : -0.35 * (1 - smooth(1, 1.5, near));
    }
    return [high, dark];
};

const columns = 198;
const rows = 112;
const layGround = ({ loose }: Diorama): void => {
    const spots = Array.from({ length: columns * rows }, (_, place) => {
        const [column, row] = [place % columns, Math.floor(place / columns)];
        const x = (column / (columns - 1)) * 2080 - 80;
        const top = edgeAt(x);
        const y = top + (1170 - top) * (row / (rows - 1)) ** 1.04;
        const [high, dark] = sunk(x, y);
        return { x, y, z: high - 52 * (1 - clamp((y - top) / 74, 0, 1)) ** 2.4, dark };
    });
    const at = (column: number, row: number) => spots[clamp(row, 0, rows - 1) * columns + clamp(column, 0, columns - 1)];
    const [light, base, deep] = ["#85817c", "#5d606d", "#3e4252"].map(colourOf);
    loose.wear({ kind: "sand", colour: "#ffffff" });
    loose.weave(columns, rows, (column, row) => {
        const { x, y, z, dark } = at(column, row);
        const [west, east, north, south] = [at(column - 1, row), at(column + 1, row), at(column, row - 1), at(column, row + 1)];
        const patch = 0.5 * lumps(x / 210 + 7, y / 120, 2) + 0.18 * lumps(x / 34, y / 26, 5) - dark;
        loose.dye(patch > 0 ? blend(base, light, clamp(patch * 1.5, 0, 1)) : blend(base, deep, clamp(-patch * 1.5, 0, 1)));
        loose.corner(x, y, z, -(east.z - west.z) / (east.x - west.x), -(south.z - north.z) / (south.y - north.y), 1);
    });
};

const giant = { x: 1530, y: 168, reach: 214 };
const laySky = (toys: Diorama): void => {
    const { loose } = toys;
    const deep = -260;
    const up = (y: number, z: number): number => y + 0.75 * z;
    loose.box({ kind: "glow", colour: "#0c1122", glow: 0.55 }, 960, up(60, deep), deep, 2400, 420, 4, 1);
    for (let star = 0; star < 90; star++) {
        const size = 0.9 + 1.6 * luck(star, 3) ** 3;
        loose.ball({ kind: "glow", colour: of(["#ffffff", "#cfe0ff", "#ffe6c2"], star), glow: 0.9 }, 1980 * luck(star, 1) - 20, up(112 * luck(star, 2), deep + 8), deep + 8, size, size, size);
    }
    toys.facing(giant.x, up(giant.y, deep + 70), deep + 70, () => {
        const bands = ["#d9b98c", "#c99f73", "#e4cba2", "#b98660", "#d3ab7c", "#eed9b4", "#c4946a"].map(colourOf);
        const tilt = -0.34;
        const ring = (from: number, to: number): void => formed(loose, "clay", 60, 14, (across, down) => {
            const [turn, reach] = [from + (to - from) * across, giant.reach * (1.24 + 0.86 * down)];
            const [x, y] = [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.2];
            return [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), Math.sin(turn) > 0 ? 64 : -30];
        }, (_, down) => { const tone = 0.62 + 0.38 * Math.sin(down * 21); return blend(colourOf("#7d6a58"), colourOf("#ecd8b0"), down > 0.56 && down < 0.63 ? 0 : tone); }, false);
        ring(Math.PI, whole);
        formed(loose, "clay", 80, 30, (across, down) => {
            const [turn, tip] = [across * whole, down * Math.PI * 0.5];
            return [Math.cos(turn) * Math.sin(tip) * giant.reach, Math.sin(turn) * Math.sin(tip) * giant.reach, Math.cos(tip) * 56];
        }, (across, down) => {
            const tip = down * Math.PI * 0.5;
            const [x, y] = [Math.cos(across * whole) * Math.sin(tip), Math.sin(across * whole) * Math.sin(tip)];
            const along = (y * Math.cos(tilt) - x * Math.sin(tilt)) * 9 + 0.5 * lumps(x * 3, y * 9, 4) + 20;
            const band = Math.floor(along);
            return blend(of(bands, band), of(bands, band + 1), smooth(0.6, 1, along - band));
        });
        ring(0, Math.PI);
    });
};

const pressed = (print: Print, tone: string, x: number, y: number, wide: number, high: number, turn = 0): void => {
    print.fillStyle = tone;
    print.beginPath();
    print.ellipse(x, y, wide, high, turn, 0, whole);
    print.fill();
};
const layTraces = (print: Print): void => {
    for (const [x, y, wide, high, part] of [[62, 590, 300, 230, 0.5], [1772, 300, 250, 170, 0.6], [1776, 742, 170, 120, 0.42], [64, 220, 210, 150, 0.26], [300, 176, 150, 110, 0.22], [48, 900, 170, 120, 0.26]] as const) {
        print.save();
        print.translate(x, y);
        print.scale(1, high / wide);
        const warm = print.createRadialGradient(0, 0, 0, 0, 0, wide);
        for (const [at, share] of [[0, 1], [0.4, 0.55], [0.72, 0.16], [1, 0]]) warm.addColorStop(at, `rgba(236, 168, 96, ${part * share})`);
        print.fillStyle = warm;
        print.fillRect(-wide, -wide, wide * 2, wide * 2);
        print.restore();
    }
    const [dent, crest] = ["rgba(18, 20, 28, 0.42)", "rgba(196, 202, 218, 0.2)"];
    for (const aside of [-15, 15]) walk(curved([[1806, 262], [1700, 340], [1520, 372], [1290, 540], [1000, 700], [700, 660], [420, 760], [150, 812]]), 9, (x, y, turn) => {
        const [atX, atY] = [x - Math.sin(turn) * aside, y + Math.cos(turn) * aside];
        pressed(print, crest, atX + 1, atY + 1.6, 3, 6, turn);
        pressed(print, dent, atX, atY, 2.6, 5.6, turn);
    });
    walk(curved([[1744, 760], [1580, 830], [1330, 780], [1120, 900], [820, 850], [560, 900], [300, 720], [180, 610]]), 24, (x, y, turn, place) => {
        const side = place % 2 ? 7 : -7;
        pressed(print, crest, x - Math.sin(turn) * side + 1, y + Math.cos(turn) * side + 1.4, 6.4, 3.4, turn);
        pressed(print, dent, x - Math.sin(turn) * side, y + Math.cos(turn) * side, 6, 3, turn);
    });
    walk(curved([[1730, 820], [1640, 900], [1500, 850], [1330, 830], [1160, 960], [900, 900], [700, 960], [500, 850], [330, 790]]), 15, (x, y, turn, place) => pressed(print, dent, x - Math.sin(turn) * (place % 2 ? 4 : -4), y + Math.cos(turn) * (place % 2 ? 4 : -4), 2.3, 1.9, turn));
    for (let pit = 0; pit < 120; pit++) {
        const [x, y, size] = [1920 * luck(pit, 11), 120 + 930 * luck(pit, 12), 1.8 + 5 * luck(pit, 13) ** 2];
        pressed(print, crest, x + size * 0.3, y + size * 0.4, size * 1.1, size * 0.8);
        pressed(print, dent, x, y, size, size * 0.7);
    }
};

const grounded = (toys: Diorama, x: number, high: number): void => {
    Object.assign(toys, { top: 150, floor: -30 });
    toys.loose.box({ kind: "shadow", colour: "#ffffff" }, x, 40 + high, -9, 560, high * 2 + 60, 8.9, 0);
};
const layWest = (toys: Diorama): void => {
    grounded(toys, 230, 520);
    moonTunnel(toys.loose, [[52, 236], [40, 320], [62, 404], [58, 474]], 7, 25);
    moonTunnel(toys.loose, [[140, 158], [212, 136], [272, 152]], 5, 21);
    moonTunnel(toys.loose, [[58, 660], [36, 740], [54, 806]], 7, 25);
    toys.put(moonPod(0), 64, 186, { z: 0 });
    toys.put(moonPod(1), 300, 150, { z: 0, size: 0.92 });
    toys.put(moonPod(1), 48, 872, { z: 0, size: 1.06, turn: 0.3 });
    toys.put(glassGarden(), 62, 574, { z: 0 });
    toys.light([62, 560, 64], 330, "#ffc879", 2.6);
    toys.put(antenna(0), 168, 128, { z: 0, size: 1.5, turn: 2.2 });
    toys.put(antenna(1), 408, 120, { z: 0, size: 0.8, turn: 0.4 });
    toys.put(solar(1), 60, 986, { z: 0, size: 1.1, turn: 0.2 });
    toys.put(supplies(0), 136, 790, { z: 0, size: 0.9, turn: 0.5 });
};
const layEast = (toys: Diorama): void => {
    grounded(toys, 1770, 500);
    toys.put(hangar(), 1784, 232, { z: 0, size: 1.06, turn: 0.16 });
    toys.light([1776, 262, 50], 280, "#ffc06a", 2.4);
    toys.put(wreck(), 1868, 620, { z: 2, turn: -Math.PI / 2 - 0.06 });
    toys.light([1784, 716, 52], 190, "#ffbe6e", 1.2);
    toys.put(mailBox(), 1744, 676, { z: 0, size: 1.2, turn: 0.2 });
    const [from, to]: [Vec, Vec] = [[1776, 962, 78], [1916, 906, 78]];
    for (const [x, y] of [from, to]) toys.loose.tube({ kind: "wood", colour: "#8f6238", along: 2 }, [[x, y, -4], [x, y, 82]], 3, 9);
    washingLine(toys, from, to, { size: 1.15, sag: 4, seed: 8 });
};
const layStrays = (toys: Diorama): void => {
    for (let stray = 0; stray < 54; stray++) {
        const isEdge = stray < 20;
        const [x, y] = isEdge ? [20 + 96 * stray + 60 * luck(stray, 31), edgeAt(96 * stray) + 26 + 26 * luck(stray, 32)] : [1880 * luck(stray, 33) + 20, 150 + 900 * luck(stray, 34)];
        toys.put(strayRock(stray % 4), x, y, { z: sunk(x, y)[0] - (isEdge ? 14 : 2), size: isEdge ? 0.7 + 1.5 * luck(stray, 35) ** 2 : 0.3 + 0.55 * luck(stray, 35), turn: stray * 2.3, tint: of(["#7b7e88", "#6b6e79", "#888a92"], stray) });
    }
};

const layMoon = (toys: Diorama): void => {
    Object.assign(toys, { top: 200, floor: -300 });
    const print = toys.print(-60, 40);
    laySky(toys);
    layGround(toys);
    layTraces(print);
    layStrays(toys);
};

const holed = (shape: number): Wanted => ({ key: `meteorShower hole ${shape}`, box: [240, 210], floats: true, build: ({ loose }) => {
    const [burnt, char, ash, plain] = ["#17161b", "#302f36", "#74767f", "#5d606d"].map(colourOf);
    formed(loose, "stone", 64, 20, (across, down) => {
        const [turn, reach] = [across * whole, down * 1.42];
        const rough = 1 + 0.08 * Math.sin(turn * 3 + shape * 2) + 0.05 * Math.sin(turn * 7 + shape);
        const high = reach < 1 ? 11 - 34 * (1 - smooth(0.26, 1, reach)) : 11 * (1 - smooth(1, 1.4, reach)) - 1;
        const bumpy = 3 * lumps(Math.cos(turn) * reach * 4 + shape * 7, Math.sin(turn) * reach * 4, 2);
        return [Math.cos(turn) * reach * 72 * rough, Math.sin(turn) * reach * 62 * rough, high + bumpy * smooth(0, 0.3, 1.42 - reach)];
    }, (across, down) => {
        const reach = down * 1.42;
        return reach < 0.86 ? blend(burnt, char, smooth(0.3, 0.86, reach)) : blend(blend(char, ash, smooth(0.86, 1.16, reach + 0.12 * lumps(across * 14, reach * 3, shape))), plain, smooth(1.08, 1.4, reach));
    });
} });
const holes = [0, 1, 2].map(holed);
const stones: readonly Wanted[] = [0, 1, 2].map((shape) => ({ key: `meteorShower stone ${shape}`, box: [96, 96], floats: true, build: (toys) => toys.facing(0, 0, 0, () => toys.copy(fallen(shape), moved(0, 0))) }));
const prize: Wanted = { key: "meteorShower prize", box: [100, 100], floats: true, build: (toys) => toys.facing(0, 0, 0, () => {
    toys.loose.slab(gloss("#f2a51e"), [softly(starry(36, 0.56), 7)], -9, 12, 5);
    toys.loose.slab(gloss("#ffd34a"), [softly(starry(28, 0.56), 6)], -1, 9, 5);
}) };
const dust: Smoke = ["#aaa49f", "#4c4a56"];
const [flare, blaze]: readonly Smoke[] = [["#ffd17a", "#ec4b18"], ["#fff3bd", "#ffa238"]];
const guard = (isUp: boolean): Wanted => ({ key: `meteorShower dog ${isUp}`, box: [110, 120], build: (toys) => toys.put(dog(2, isUp ? "stand" : "sit"), 4, 26, { z: 0, size: 1.7, turn: 2.5 }) });
const ribs: Wanted = { key: "meteorShower ribs", box: [240, 260], floats: true, build: (toys) => toys.put(glassRibs(), 0, 0, { z: 0 }) };
const kept = [...holes, ...stones, prize, ribs, guard(true), guard(false)];
const home = { x: 1800, y: 838 };

export const drawMoon = (context: Paint): boolean => drawToyLayer(context, "meteorShower", "moon", layMoon, lowSun);

const drawGlass = (context: Paint, name: string, [x, y, wide, high, low]: readonly [x: number, y: number, wide: number, high: number, low: number], finer: number): void =>
    drawStill(context, `splash meteorShower ${name}`, [x, y, wide * 2.2, high * 2.2], (still) => {
        const round = new Path2D();
        round.ellipse(0, 0, wide, high, 0, Math.PI, whole);
        round.ellipse(0, 0, wide, low, 0, 0, Math.PI);
        const film = still.createRadialGradient(-wide * 0.3, -wide * 0.3, wide * 0.2, 0, 0, wide * 1.04);
        for (const [at, part] of [[0, 0.03], [0.72, 0.12], [1, 0.46]]) film.addColorStop(at, `rgba(178, 216, 255, ${part})`);
        still.fillStyle = film;
        still.fill(round);
        Object.assign(still, { lineCap: "round", strokeStyle: "rgba(226, 240, 255, 0.8)", lineWidth: 1.2 + wide / 60 });
        still.stroke(round);
        for (const [reach, from, to, thick, part] of [[0.78, 3.5, 4.4, 0.12, 0.8], [0.78, 4.66, 4.84, 0.12, 0.8], [0.84, 0.5, 1.1, 0.06, 0.5]]) {
            Object.assign(still, { strokeStyle: `rgba(255, 255, 255, ${part})`, lineWidth: thick * wide });
            still.beginPath();
            still.ellipse(0, 0, wide * reach, (from > 3 ? high : low) * reach, 0, from, to);
            still.stroke();
        }
    }, finer);

const alertFor = 2600;
export const drawStation = (context: Paint, now: number, scars: Iterable<{ x: number; lands: number }>): void => {
    const since = now - [...scars].reduce((latest, { x, lands }) => (x > 1340 && lands <= now ? Math.max(latest, lands) : latest), -Infinity);
    const isUp = since < alertFor;
    const hop = 7 * Math.max(0, Math.sin(Math.PI * clamp((isUp ? since : since - alertFor + 1) / 210, 0, 1)));
    drawToyLayer(context, "meteorShower west", "station", layWest, lowSun, { part: [0, 56, 470, 1080] });
    drawToyLayer(context, "meteorShower east", "home", layEast, lowSun, { part: [1600, 56, 1920, 1030] });
    inMood(lowSun, () => {
        keepToys(context, kept, 1, true);
        drawToy(context, ribs.key, 62, 574, ribs.box, ribs.build, { floats: true, steady: true });
        const { key, box, build } = guard(isUp);
        drawToy(context, key, home.x, home.y - hop, box, build, { steady: true });
        drawPlume(context, steam, 1855, 481, now, 0.52, { wind: -2.6, strong: 0.6 });
    });
    drawGlass(context, "dome", [62, 560, 97, 106, 80], 1);
    const [x, y] = [home.x - (isUp ? 17 : 10), home.y - hop + (isUp ? 10 : 5)];
    drawGlass(context, "helmet", [x, y, 22, 22, 22], 2);
    drawStill(context, "splash meteorShower aerial", [x, y, 40, 80], (still) => {
        Object.assign(still, { strokeStyle: "#b9bec6", lineWidth: 1.8, lineCap: "round", fillStyle: "#f0b43c" });
        still.beginPath();
        still.moveTo(8, -21);
        still.lineTo(11, -29);
        still.stroke();
        still.beginPath();
        still.arc(11.4, -31, 3, 0, whole);
        still.fill();
    }, 2);
};

export const drawHole = (context: Paint, x: number, y: number, size: number, age: number, left: number): void => {
    const shape = holes[Math.abs(Math.round(x * 7 + y)) % holes.length];
    const heat = Math.max(0, 1 - age / 2600);
    context.save();
    context.translate(x, y);
    const wide = (size / 72) * ease(age / 160);
    context.scale(wide, wide);
    context.globalAlpha = left;
    inMood(lowSun, () => void drawToy(context, shape.key, 0, 0, shape.box, shape.build, { floats: true, steady: true }));
    drawStill(context, "splash meteorShower burn", [0, 0, 380, 330], (still) => {
        still.scale(1, 0.86);
        for (const [rays, part] of [[0, 0.3], [17, 0.12], [11, 0.1]]) {
            const soft = still.createRadialGradient(0, 0, 70, 0, 0, 176);
            for (const [at, share] of [[0, 0], [0.24, 1], [0.5, 0.62], [1, 0]]) soft.addColorStop(at, `rgba(12, 12, 18, ${part * share})`);
            still.fillStyle = soft;
            if (!rays) still.fillRect(-190, -190, 380, 380);
            for (let ray = 0; ray < rays; ray++) {
                still.rotate((0.5 + luck(ray, rays)) * (whole / rays));
                still.beginPath();
                still.ellipse(116, 0, 38 + 22 * luck(ray, rays + 1), 5 + 7 * luck(ray, rays + 2), 0, 0, whole);
                still.fill();
            }
        }
    }, 1);
    if (heat > 0) {
        context.globalAlpha = left * heat ** 1.4;
        drawStill(context, "splash meteorShower ember", [0, 0, 150, 130], (still) => {
            const glow = still.createRadialGradient(0, 6, 0, 0, 6, 66);
            for (const [at, tone] of [[0, "rgba(255, 238, 178, 1)"], [0.24, "rgba(255, 176, 66, 0.96)"], [0.55, "rgba(240, 92, 30, 0.72)"], [1, "rgba(200, 40, 16, 0)"]] as const) glow.addColorStop(at, tone);
            still.scale(1, 0.82);
            still.fillStyle = glow;
            still.fillRect(-75, -70, 150, 150);
            still.fillStyle = "#ffc06a";
            for (let speck = 0; speck < 9; speck++) {
                still.beginPath();
                still.arc(Math.cos(speck * 2.4) * (44 + 24 * luck(speck, 51)), Math.sin(speck * 2.4) * (44 + 24 * luck(speck, 51)), 1.2 + 1.6 * luck(speck, 52), 0, whole);
                still.fill();
            }
        }, 1);
    }
    context.restore();
};

const tails = { fire: ["#c62c12", "#f06a1a", "#ffb144", "#fff2c4"], gold: ["#b97a18", "#f0b43c", "#ffe08a", "#fffbe6"] };
const drawTail = (context: Paint, tone: keyof typeof tails): void => drawStill(context, `splash meteorShower ${tone}`, [140, 0, 440, 170], (still) => {
    const glow = still.createRadialGradient(-140, 0, 20, -140, 0, 80);
    glow.addColorStop(0, alpha(tails[tone][1], 0.5));
    glow.addColorStop(1, alpha(tails[tone][1], 0));
    still.fillStyle = glow;
    still.fillRect(-220, -85, 170, 170);
    for (let ply = 0; ply < 16; ply++) {
        const [reach, long, colour] = [58 - 2.9 * ply, 330 - 15 * ply, tails[tone][Math.floor(ply / 4)]];
        const fire = still.createLinearGradient(-140, 0, long - 140, 0);
        fire.addColorStop(0.06, alpha(colour, 0.34));
        fire.addColorStop(1, alpha(colour, 0));
        still.fillStyle = fire;
        still.beginPath();
        still.arc(-140, 0, reach, Math.PI / 2, Math.PI * 1.5);
        still.bezierCurveTo(-60, -reach, 20, -reach * 0.3, long - 140, 0);
        still.bezierCurveTo(20, reach * 0.3, -60, reach, -140, reach);
        still.fill();
    }
}, 1);

const way = Math.atan2(-360, 240);
export const drawFall = (context: Paint, x: number, y: number, size: number, now: number, shape: number, strength: number): void => {
    context.save();
    context.translate(x, y);
    context.scale(size / 32, size / 32);
    context.globalAlpha = strength;
    lightUp(context, [0, 0, 100], 460, "#ff9a4a", 4);
    context.save();
    context.rotate(way);
    context.scale(1 + 0.1 * Math.sin(now / 21 + shape), 1 + 0.08 * Math.sin(now / 17 + shape * 2));
    drawTail(context, "fire");
    context.restore();
    context.rotate(now / 130 + shape);
    const { key, box, build } = stones[shape % stones.length];
    inMood(lowSun, () => void drawToy(context, key, 0, 0, box, build, { floats: true, steady: true }));
    context.restore();
};

export const drawPrize = (context: Paint, x: number, y: number, now: number, left: number): void => {
    context.save();
    context.translate(x, y);
    if (left > 0) {
        context.save();
        context.globalAlpha *= Math.min(1, left * 3);
        context.rotate(Math.atan2(-620, -300));
        context.scale(0.62, 0.62);
        drawTail(context, "gold");
        context.restore();
    }
    inMood(lowSun, () => void showToy(context, prize, 0, 0, { turn: 0.24 * Math.sin(now / 330), size: 1 + 0.08 * Math.sin(now / 160) }));
    context.restore();
};

const bangFor = 760;
export const drawBang = (context: Paint, x: number, y: number, radius: number, age: number): void => {
    if (age < 0 || age >= bangFor) return;
    const share = age / bangFor;
    const [grown, first] = [1 - (1 - share) ** 4, Math.round(x)];
    const cloud = (count: number, tones: Smoke, far: number, size: number, shown: number): void => {
        context.globalAlpha = clamp(shown, 0, 1);
        if (shown > 0) for (let puff = 0; puff < count; puff++) {
            const [turn, out] = [puff * 2.4 + first, far * radius * Math.sqrt((puff + 0.3) / count)];
            drawPuff(context, tones, puff + first, x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.92, size * radius * (0.78 + 0.44 * luck(puff, first % 9)), turn + 0.7 * share);
        }
    };
    const fire = 1.5 - share * 3.3;
    cloud(15, dust, 0.36 + 0.58 * grown, 0.2 + 0.24 * grown, 1.15 * (1 - share) ** 1.3);
    context.globalAlpha = 1;
    inMood(lowSun, () => {
        for (let chip = 0; chip < 6; chip++) {
            const [turn, far] = [chip * 1.05 + x * 0.7, radius * (0.4 + 0.75 * luck(chip, 61 + (first % 5))) * grown];
            showToy(context, stones[chip % stones.length], x + Math.cos(turn) * far, y + Math.sin(turn) * far * 0.92 - 0.55 * radius * Math.sin(Math.PI * Math.min(1, share * 1.5)) * luck(chip, 63), { turn: turn + share * 9, size: (radius / 100) * (0.1 + 0.12 * luck(chip, 62)) * clamp((1 - share) * 4, 0, 1) });
        }
    });
    cloud(9, flare, 0.1 + 0.42 * grown, (0.16 + 0.24 * grown) * (0.5 + 0.5 * clamp(fire, 0, 1)), fire * 1.6);
    cloud(5, blaze, 0.06 + 0.26 * grown, (0.16 + 0.2 * grown) * (0.4 + 0.6 * clamp(fire, 0, 1)), fire * 1.3);
    context.globalAlpha = 1;
    if (share < 0.5) fireball(context, x, y, radius * (0.42 + 0.5 * share), 0.9 * (1 - share / 0.5) ** 1.6);
    context.save();
    Object.assign(context, { lineCap: "round", lineWidth: 1 + radius * 0.022 * (1 - share), strokeStyle: `rgba(255, ${Math.round(214 - 120 * share)}, ${Math.round(120 - 90 * share)}, ${clamp(share * 9, 0, 1) * (1 - share)})` });
    context.beginPath();
    for (let spark = 0; spark < 17; spark++) {
        const [turn, far] = [spark * 2.4 + 0.5 * luck(spark, 72) + x, radius * (0.62 + 0.75 * luck(spark, 71))];
        const [near, out] = [far * (0.42 + 0.58 * ease(share * 1.1)), far * (0.42 + 0.58 * ease(share * 1.1) + 0.12 * (1 - share))];
        context.moveTo(x + Math.cos(turn) * near, y + Math.sin(turn) * near * 0.9);
        context.lineTo(x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.9);
    }
    context.stroke();
    context.restore();
};

export const drawBeacon = (context: Paint, now: number): void => {
    const blink = Math.max(0, Math.sin(now / 480)) ** 6;
    if (blink < 0.02) return;
    context.globalAlpha = blink;
    drawStill(context, "splash meteorShower beacon", [408, 58, 60, 60], (still) => {
        const glow = still.createRadialGradient(0, 0, 0, 0, 0, 30);
        for (const [at, tone] of [[0, "rgba(255, 226, 210, 1)"], [0.2, "rgba(255, 98, 72, 0.9)"], [1, "rgba(255, 60, 40, 0)"]] as const) glow.addColorStop(at, tone);
        still.fillStyle = glow;
        still.fillRect(-30, -30, 60, 60);
    }, 1);
    context.globalAlpha = 1;
};

import type { Box } from "../../Theme.ts";
import { drawGlow, drawStill, radii } from "../../Theme.ts";
import { clay, gloss, mixed } from "../Clay.ts";
import { stormLantern } from "../FieldCamp.ts";
import type { Place } from "../Front.ts";
import { Front, showToy, standing } from "../Front.ts";
import { cushion } from "../Indoors.ts";
import { blend, colourOf } from "../Isle.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { of } from "../Outdoors.ts";
import { facade, formed, luck, whole } from "../Props.ts";
import { oblong } from "../Saloon.ts";
import type { Mood } from "../Stage.ts";
import { rise } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, inMood, keepToys } from "../Toys.ts";
import type { Eyes } from "../TreeHouse.ts";
import { bark, comic, glowJar, instantPhoto, lashing, layCork, leafSpray, marbleJar, openComic, pillowFlag, pole, pushPin, ropeLadder, spyglass, tinPhone, treasureMap, treeOwl } from "../TreeHouse.ts";

type Paint = CanvasRenderingContext2D;

interface Hour {
    sky: readonly [high: string, middle: string, low: string];
    hills: readonly [string, string];
    lamp: number;
    mood: Partial<Mood>;
}
const hours: readonly Hour[] = [
    { sky: ["#4d9ccf", "#8fc6dc", "#e3dcb2"], hills: ["#7fa565", "#5c8f49"], lamp: 0.42, mood: { lamp: [-0.55, 0.52, 0.65], tint: [1.08, 0.98, 0.84], dome: [0.36, 0.37, 0.42], front: 1.5, exposure: 1.04, contrast: 1.1, richness: 1.08 } },
    { sky: ["#5d5596", "#d97f74", "#f4b45e"], hills: ["#8a6a72", "#5f5d5c"], lamp: 0.9, mood: { lamp: [-0.7, 0.46, 0.54], tint: [1.06, 0.74, 0.56], dome: [0.36, 0.31, 0.44], front: 1.5, exposure: 1.04, contrast: 1.1, richness: 1.1 } },
    { sky: ["#141f47", "#23417a", "#3f6a9c"], hills: ["#27466a", "#1d3552"], lamp: 1.5, mood: { lamp: [-0.5, 0.5, 0.7], tint: [0.4, 0.5, 0.78], dome: [0.28, 0.29, 0.42], front: 1.7, exposure: 1.06, contrast: 1.1, richness: 1.12 } },
];
const rooms = hours.map(({ mood }) => new Front({ foot: 985, horizon: 914, deep: 300, tall: 1010, seed: 3, sky: "room", mood: { pool: [960, -400, 2300, 0.36], ...mood } }));
const back = 236;
const porthole = { x: 126, y: 322, reach: 76 };
const perch = { x: 134, y: 377 };
const trunkX = 1806;
const hook = { x: trunkX, y: 70, long: 116 };
const jarAt = { x: 152, y: 668 };
const timber = ["#7a5130", "#865a36", "#6f4a2c", "#90623c", "#7f5533"];
const board = "#a87642";

const layShell = (place: Place, { sky }: Hour, hour: number): void => {
    const { toys } = place;
    const { loose } = toys;
    const [left, right] = [place.on(38, 500, back).x, place.on(1882, 500, back).x];
    const shine: Skin = { kind: "glow", colour: mixed(mixed(sky[1], sky[2], 0.5), "#6b5138", hour ? 0.16 : 0.66), glow: hour ? 0.26 : 0.16 };
    loose.box(shine, 960, -back - 40, -40, 2600, 6, 1100, 0);
    for (let row = 0, z = -8; z < 1010; row++) {
        const high = 46 + 16 * luck(row, 2);
        for (let x = left - 20 - 300 * luck(row, 3), piece = 0; x < right; piece++) {
            const wide = 700 + 500 * luck(row * 7 + piece, 4);
            const tilt = 0.0036 * (luck(row * 5 + piece, 5) - 0.5);
            loose.within(placed(moved(x + wide / 2, -back - 9 - 5 * luck(row + piece, 6), z), spun(tilt, 1)), () => loose.box({ kind: "wood", colour: of(timber, row * 3 + piece) }, 0, 0, 0, wide - 5, 16, high, 4));
            x += wide;
        }
        for (const px of [58, 196, 1724, 1866]) if (luck(row, px) > 0.35) loose.ball({ kind: "metal", colour: "#6d6257" }, place.on(px, 500, back).x, -back - 0.6, z + high * (0.4 + 0.2 * luck(row, px + 1)), 3.4, 2, 3.4);
        z += high + (hour ? [1, 5, 2, 6, 1.5, 3] : [0.4, 4, 1.4, 5.4, 0.4, 2.4])[row % 6];
    }
    for (const [x, side] of [[left, -1], [right, 1]] as const) {
        loose.box(shine, x + side * 44, 50, -40, 6, 640, 1100, 0);
        for (let row = 0, z = -4; z < 1010; row++) { const high = 50 + 14 * luck(row, 12); loose.box({ kind: "wood", colour: of(timber, row * 2 + 1), along: 1 }, x + side * 10, 50, z, 18, 620, high, 4); z += high + 6; }
        pole2(loose, [x - side * 9, -back + 8], 15, 1010);
    }
    for (let slat = 0, x = -330; x < 2260; slat++) { const wide = 84 + 26 * luck(slat, 9); loose.box({ kind: "wood", colour: of(["#8f6238", "#83582f", "#996a3f"], slat * 2), along: 1 }, x + wide / 2, 40, -22 - 2 * luck(slat, 10), wide - 4, 580, 22, 4); x += wide; }
};
const pole2 = (mould: Mould, [x, y]: Flat, thick: number, high: number): void => mould.within(placed(moved(x, y, -10), spun(-Math.PI / 2, 1)), () => pole(mould, [0, 0], [high, 0], thick, x, "#7d5432", 2));

const layWindow = (place: Place, { sky, hills }: Hour, hour: number): void => {
    const { loose } = place.toys;
    const { x, z, grown } = place.on(porthole.x, porthole.y, back);
    const { reach } = porthole;
    facade(loose, x, -back + 4, z, () => loose.within(sized(grown), () => {
        const [high, middle, low] = sky.map(colourOf);
        formed(loose, "glow", 48, 14, (across, down) => [Math.cos(across * whole) * down * (reach + 6), Math.sin(across * whole) * down * (reach + 6), 0], (across, down) => { const at = 0.5 + 0.5 * Math.sin(across * whole) * down; return at < 0.5 ? blend(high, middle, at * 2) : blend(middle, low, at * 2 - 1); }, true, 0.22);
        if (hour === 2) { for (const [atX, atY, wide] of [[-50, -22, 1.8], [-34, 6, 1.3], [-12, -46, 1.6], [-58, 14, 1.2], [18, -60, 1.3]] as const) loose.ball({ kind: "glow", colour: "#fff1c4", glow: 0.7 }, atX, atY, 1.4, wide, wide, 1); loose.ball({ kind: "glow", colour: "#f3e6bb", glow: 0.4 }, 52, 13, 1, 13, 13, 2); }
        for (const tone of [0, 1] as const) {
            const crest = (atX: number) => 44 + tone * 16 + (9 - tone * 3) * Math.sin(atX / (22 + tone * 9) + tone * 2) + 1.6 * Math.sin(atX / 3.4);
            const from = 0.7;
            const wide = Math.cos(from) * (reach + 5);
            loose.slab(clay(hills[tone]), [[...Array.from({ length: 40 }, (_, step): Flat => { const atX = (step / 39 - 0.5) * 2 * wide; return [atX, crest(atX)]; }), ...Array.from({ length: 20 }, (_, step): Flat => { const turn = from + (step / 19) * (Math.PI - 2 * from); return [Math.cos(turn) * (reach + 5), Math.sin(turn) * (reach + 5)]; })]], 2 + tone * 3, 4, 1.6);
        }
        loose.lathe({ kind: "wood", colour: "#93612f" }, 0, 0, 0, eased([[reach, 0], [reach, 24], [reach + 7, 32], [reach + 18, 28], [reach + 21, 8], [reach + 21, 0]], [0, 3, 5, 5, 3, 0]), 72);
        for (let bolt = 0; bolt < 10; bolt++) { const turn = (bolt / 10) * whole + 0.3; loose.ball({ kind: "metal", colour: "#cf9a45" }, Math.cos(turn) * (reach + 12), Math.sin(turn) * (reach + 12), 30.6, 4, 4, 2.4); }
        loose.tube({ kind: "wood", colour: "#7a5534" }, [[-78, 63, 18], [-40, 57, 21], [10, 59, 22], [44, 54, 20], [80, 58, 16]], (share) => 6 - 1.4 * share, 12);
    }));
};

const wallOf = (place: Place) => (px: number, row: number, out = 0): Vec => { const { x, z } = place.on(px, row, back - out); return [x, out - back, z]; };
const layCorner = (place: Place, hour: number): void => {
    const { toys } = place;
    const { loose } = toys;
    const wall = wallOf(place);
    const [flagX, flagY, flagZ] = wall(124, 148, 14);
    loose.tube({ kind: "cloth", colour: "#c39d62" }, [wall(34, 92, 12), wall(124, 97, 14), wall(222, 88, 12)], 2, 6);
    toys.copy(pillowFlag(), placed(moved(flagX, flagY, flagZ), sized(1.12)));
    const [shelfX, , shelfZ] = wall(126, 668);
    loose.box({ kind: "wood", colour: "#a06c3a" }, shelfX, -back + 38, shelfZ - 13, 186, 78, 13, 4);
    for (const side of [-1, 1]) loose.tube({ kind: "wood", colour: "#7d5432" }, [[shelfX + side * 66, -back + 4, shelfZ - 62], [shelfX + side * 66, -back + 24, shelfZ - 36], [shelfX + side * 66, -back + 62, shelfZ - 14]], 6, 10);
    for (const [variant, px, out, tilt] of [[1, 74, 14, -0.05], [0, 98, 27, 0.07]] as const) { const [x, y] = wall(px, 668, out); toys.copy(comic(variant), placed(moved(x, y, shelfZ + 43), spun(tilt, 1), spun(-Math.PI / 2 + 0.16, 0), sized(0.8))); }
    for (const [jar, px, size] of [[glowJar(), jarAt.x, 1.12], [marbleJar(), 196, 0.86]] as const) toys.put(jar, wall(px, 668)[0], -back + 44, { z: shelfZ, size });
    if (hour) toys.light([wall(jarAt.x, 640)[0], -back + 60, shelfZ + 40], 190, "#d6f07a", 0.24 * hour);
    const [canX, canY, canZ] = wall(192, 742, 62);
    toys.copy(tinPhone(), placed(moved(canX, canY, canZ + 42), spun(0.08, 1), spun(Math.PI, 0)));
    const cord = (...spots: Vec[]) => loose.tube({ kind: "cloth", colour: "#d8c79c" }, spots, 1.3, 6);
    cord([canX, canY, canZ + 38], wall(203, 668, 80), wall(204, 640, 8), wall(207, 420, 4), wall(208, 180, 4), wall(214, 84, 8));
    cord(wall(214, 84, 8), wall(700, 90, 30), wall(1200, 90, 30), wall(1716, 84, 60));
    place.put(spyglass(), 114, 981, { size: 1.04, turn: 0.1 });
};

const layTrunk = (place: Place, { lamp }: Hour): void => {
    const { toys } = place;
    const { loose } = toys;
    const { x } = place.on(trunkX, 500, 90);
    bark(loose, x, -90, 62, 1080);
    const front = (row: number, out: number): Vec => { const at = place.on(trunkX, row, 90 - out); return [at.x, out - 90, at.z]; };
    const [heartX, heartY, heartZ] = front(238, 63);
    facade(loose, heartX, heartY, heartZ, () => {
        loose.slab(clay("#c99a5c"), [Array.from({ length: 28 }, (_, step): Flat => { const turn = (step / 28) * whole; return [25 * Math.sin(turn) ** 3, -1.5 * (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn))]; })], -4, 6, 1);
        loose.tube(clay("#5f3a20"), [[-9, 5, 2.4], [-9, -8, 2.4], [-1, -2, 2.4], [7, -8, 2.4], [7, 5, 2.4]], 1.4, 6);
    });
    const top = front(292, 84);
    loose.within(placed(moved(top[0] - 58, top[1], top[2])), () => loose.within(spun(Math.PI / 2, 1), () => loose.lathe({ kind: "wood", colour: "#8a5c34" }, 0, 0, 0, eased([[0, 0], [8, 0], [8, 116], [0, 116]], 2), 18)));
    ropeLadder(loose, top[0], top[1] + 8, -30, top[2], 66, 10);
    const [holeX, holeY] = [x + 2, 36];
    loose.box(clay("#1b1a1c"), holeX, holeY, -1, 168, 120, 2.4, 0.4);
    for (const [atX, atY, wide, deep] of [[0, 64, 190, 12], [0, -64, 190, 12], [-89, 0, 12, 128], [89, 0, 12, 128]]) loose.box({ kind: "wood", colour: "#a8743f" }, holeX + atX, holeY + atY, -2, wide, deep, 9, 3);
    for (const [spot, turn] of [[[-52, 34], 0.5], [[44, 40], -0.6]] as const) toys.copy(leafSpray(1, ["#3d6a38", "#4a7a40", "#335a32"]), placed(moved(holeX + spot[0], holeY + spot[1], 0), spun(turn + 2.6), sized(0.6)));
    const [canX, canY, canZ] = front(352, 40);
    toys.copy(tinPhone("#3f7fc0"), placed(moved(canX - 86, canY + 26, canZ + 20), spun(-0.1, 1), spun(Math.PI, 0)));
    loose.tube({ kind: "cloth", colour: "#d8c79c" }, [[canX - 86, canY + 26, canZ + 14], [canX - 84, canY + 14, canZ + 120], wallOf(place)(1716, 84, 60)], 1.3, 6);
    const at = place.on(hook.x, 170, 0);
    toys.light([at.x, at.y + 26, at.z], 640, "#ffb45e", lamp);
};

const layBoard = (place: Place, { x, y, width, height }: Box, signY: number, hour: number): void => {
    const { toys } = place;
    const { loose } = toys;
    place.flat(() => {
        layCork(toys, x, y, width, height);
        const [left, top, right, low] = [x - 11, y - 11, x + width + 11, y + height + 11];
        for (const px of [330, 1590]) pole(loose, [px, low], [px + 4, low + 62], 13, px, "#8a5c34");
        for (const [from, to, seed] of [[[left - 34, top], [right + 30, top], 1], [[left - 30, low], [right + 34, low], 2], [[left, top - 26], [left, low + 28], 3], [[right, top - 28], [right, low + 26], 4]] as const) pole(loose, from, to, 14, seed, board);
        for (const atX of [left, right]) for (const atY of [top, low]) lashing(loose, atX, atY, 14);
        const wide = 1010;
        for (const side of [-1, 1]) loose.tube({ kind: "cloth", colour: "#c39d62" }, [[960 + side * 384, top - 4, 15], [960 + side * 390, top + 20, 16], [960 + side * 400, signY - 40, 20]], 2.6, 7);
        loose.slab({ kind: "painted", colour: "#8d5c33" }, [oblong(960 - wide / 2, signY - 50, 960 + wide / 2, signY + 50, 18), oblong(960 - wide / 2 + 9, signY - 41, 960 + wide / 2 - 9, signY + 41, 13)], 3, 15, 4);
        loose.slab({ kind: "paper", colour: "#2f3b47" }, [oblong(960 - wide / 2 + 5, signY - 45, 960 + wide / 2 - 5, signY + 45, 15)], 3, 7, 0.5);
        for (const side of [-1, 1]) loose.ball({ kind: "metal", colour: "#cf9a45" }, 960 + side * 400, signY - 45, 18, 5, 5, 3);
        loose.slab({ kind: "painted", colour: "#8d5c33" }, [oblong(838, 88, 1082, 138, 14), oblong(845, 95, 1075, 131, 9)], 15, 12, 3);
        loose.slab({ kind: "paper", colour: "#2f3b47" }, [oblong(842, 92, 1078, 134, 11)], 15, 7, 0.5);
        loose.within(placed(moved(350, 226, 2), spun(-0.09)), () => treasureMap(loose));
        loose.within(placed(moved(1574, 228, 2), spun(0.08)), () => instantPhoto(loose));
        for (const [atX, atY, tone] of [[346, 180, "#c4453a"], [1577, 176, "#c4453a"], [414, 262, "#d9a02f"], [292, 292, "#3f7fc0"]] as const) pushPin(loose, atX, atY, 4, tone);
        const thread = (...spots: Vec[]) => loose.tube({ kind: "cloth", colour: "#c4382f" }, spots, 1.5, 6);
        thread([346, 180, 12], [430, 160, 13], [700, 157, 18], [960, 159, 20], [1220, 157, 18], [1500, 158, 13], [1577, 176, 12]);
        thread([346, 180, 12], [414, 262, 12], [292, 292, 12], [346, 180, 12]);
    });
    for (let part = 0; part < 3; part++) place.strung("bulbs", [[232 + part * 485, 120], [717 + part * 485, 120]], -24, { sag: 26, size: 1.15, seed: part, lit: hour > 0 });
    if (hour) toys.light([960, 420, 760], 1200, "#ffc27a", 0.34 * hour);
};

const layHouse = (place: Place, cork: Box, signY: number, hour: number): void => {
    const { toys } = place;
    const { loose } = toys;
    toys.floor = -60;
    layShell(place, hours[hour], hour);
    layWindow(place, hours[hour], hour);
    layCorner(place, hour);
    layTrunk(place, hours[hour]);
    layBoard(place, cork, signY, hour);
    const rug = [960, 210];
    for (let ring = 0; ring < 13; ring++) loose.tube({ kind: "felt", colour: of(["#a8483a", "#d2b98a", "#3f6480", "#d2b98a", "#c78a3a"], ring) }, Array.from({ length: 65 }, (_, step): Vec => [rug[0] + Math.cos((step / 64) * whole) * (430 - ring * 24), rug[1] + Math.sin((step / 64) * whole) * (320 - ring * 19), 4]), 13, 8);
    for (const [variant, px, row, turn, size] of [[0, 338, 1000, -0.2, 1], [1, 1540, 1004, 0.24, 0.94]] as const) place.put(openComic(variant), px, row, { turn, size });
    place.put(comic(2), 486, 1012, { turn: 0.5, size: 0.9 });
    for (const [variant, px, row, turn, tint, other] of [[0, 664, 1006, 0.3, "#3f6480", "#d2b98a"], [2, 1262, 1000, 0, "#b8573a", "#d2b98a"], [1, 1650, 966, -0.2, "#c78a3a", "#7a4a30"]] as const) place.put(cushion(variant), px, row, { turn, tint, other, size: 3.1, z: variant < 2 && px > 1500 ? 0 : 14 });
    for (const [px, row, tone] of [[620, 962, "#3f7fc0"], [648, 972, "#c4453a"], [1372, 966, "#d9a02f"]] as const) { const { x, y } = place.at(px, row); loose.ball(gloss(tone), x, y, 7, 7); }
};

export const drawHouse = (context: Paint, cork: Box, signY: number, hour: number): boolean => rooms[hour].layer(context, `greatMinds ${hour % 2}`, `house ${hour}`, (place) => layHouse(place, cork, signY, hour));

const owlOf = (turn: number, eyes: Eyes): Wanted => ({ key: `greatMinds owl ${turn} ${eyes}`, box: [70, 116, 48], floats: true, build: standing((toys) => toys.put(treeOwl(turn, eyes), 0, 0, { size: 2.3, z: 0 }), 0.08) });
const owls = [0, 0.45, 0.85, 1.2].flatMap((turn) => (["open", "shut", "wink"] as const).map((eyes) => owlOf(turn, eyes)));
const lampToy: Wanted = { key: "greatMinds lantern", box: [84, 150, 62], floats: true, build: standing((toys) => toys.put(stormLantern(), 0, 0, { size: 0.42, z: 0 }), 0.12) };
const sprayOf = (variant: number): Wanted => ({ key: `greatMinds spray ${variant}`, box: [130, 160, -60], floats: true, build: (toys) => toys.facing(0, 0, 0, () => toys.copy(leafSpray(variant), sized(0.95))) });
const outside = [[104, 228, 0.1, 1], [178, 222, 0.24, 2], [62, 246, -0.16, 0]] as const;
const inside = [[1752, 76, 0.5, 1], [1868, 82, -0.42, 0]] as const;

export const stirHouse = (context: Paint, now: number, hour: number, glance: { x: number; since: number } | null): void => {
    inMood(rooms[hour].mood, () => {
        const looks = glance && glance.since < 2300 ? Math.min(3, 1 + Math.floor(glance.x / 640)) : [0, 0, 1, 0, 0, 2, 0][Math.floor(now / 1700) % 7];
        const eyes = glance && glance.since > 700 && glance.since < 1500 ? 2 : now % 4300 < 140 ? 1 : 0;
        const blow = (sprays: readonly (readonly [number, number, number, number])[]) => { for (const [place, [x, y, turn, variant]] of sprays.entries()) showToy(context, sprayOf(variant), x, y, { turn: turn + 0.07 * Math.sin(now / 900 + place * 1.7) }); };
        context.save();
        context.beginPath();
        context.arc(porthole.x, porthole.y, porthole.reach, 0, whole);
        context.clip();
        blow(outside.slice(0, 2));
        showToy(context, owls[looks * 3 + eyes], perch.x, perch.y + 0.8 * Math.sin(now / 800), { others: () => owls });
        blow(outside.slice(2));
        context.restore();
        blow(inside);
        const swing = 0.05 * Math.sin(now / 1200);
        context.save();
        context.translate(hook.x, hook.y);
        context.rotate(swing);
        context.strokeStyle = "#8a6c42";
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(0, -20);
        context.lineTo(0, 6);
        context.stroke();
        showToy(context, lampToy, 0, hook.long);
        context.globalAlpha *= (0.3 + 0.16 * hour) * (1 + 0.08 * Math.sin(now / 130));
        drawStill(context, "greatMinds glow", [0, 0, 300, 300], (still) => drawGlow(still, 0, 0, 150, "#ffb45e"));
        context.restore();
    });
    if (!hour) return;
    for (let fly = 0; fly < 5; fly++) {
        context.save();
        context.globalAlpha *= Math.max(0, Math.sin(now / (520 + 90 * fly) + fly * 2)) * 0.9;
        context.translate(jarAt.x + 13 * Math.sin(now / (900 + 130 * fly) + fly), jarAt.y - 34 + 17 * Math.sin(now / (760 + 170 * fly) + fly * 3));
        drawStill(context, "greatMinds firefly", [0, 0, 30, 30], (still) => { drawGlow(still, 0, 0, 14, "#dcf27a"); still.fillStyle = "#f6ffb8"; still.beginPath(); still.arc(0, 0, 2, 0, whole); still.fill(); });
        context.restore();
    }
};

const lamplit: Partial<Mood> = { ...rooms[2].mood, tint: [1.02, 0.86, 0.66], dome: [0.38, 0.35, 0.37] };
const sheetOf = ({ width, height }: Box, tone: string): Wanted => ({ key: `greatMinds sheet ${width} ${height} ${tone}`, box: [width + 40, height + 40], build: ({ loose }) => loose.within(moved(0, 13 * rise, 0), () => {
    loose.slab({ kind: "paper", colour: mixed(tone, "#7a5c38", 0.2) }, [oblong(-width / 2, -height / 2, width / 2, height / 2, radii.pill)], 10, 3, 1.2);
    loose.slab({ kind: "painted", colour: "#2f3b47" }, [oblong(-width / 2 + 12, height / 2 - 84, width / 2 - 12, height / 2 - 12, 14)], 12, 4, 1.6);
}) });
const pinOf = (tone: string): Wanted => ({ key: `greatMinds pin ${tone}`, box: [44, 64, 8], build: ({ loose }) => pushPin(loose, 0, 0, 5, tone) });
const lightOf = (hour: number): Partial<Mood> => (hour ? lamplit : rooms[0].mood);
export const readySheet = (context: Paint, hour: number, box: Box, tone: string, pins: readonly string[]): void => inMood(lightOf(hour), () => void keepToys(context, [sheetOf(box, tone), ...pins.map(pinOf)], 1, true));
export const drawSheet = (context: Paint, hour: number, box: Box, tone: string, pin: string): boolean => {
    const lay = ({ key, box: reach, build }: Wanted, y: number, size = 1) => drawToy(context, key, 0, y, reach, build, { steady: true, size });
    let isDrawn = false;
    inMood(lightOf(hour), () => { isDrawn = lay(sheetOf(box, tone), box.height / 2 - 20) && lay(pinOf(pin), -6, 1.2); });
    return isDrawn;
};

import { playerColours } from "../../Players.ts";
import { drawGlow } from "../../Theme.ts";
import { castleFlat, clothRolls, giantHead, longBrush, paintPail, paintPot, paperMoon, pawTrail, pipeStove } from "../Backstage.ts";
import { dog } from "../Beasts.ts";
import { sides } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { person } from "../Folk.ts";
import { flatToy, showToy } from "../Front.ts";
import { coatStand, ladder, pail, pan, panelling, paving, stool } from "../Indoors.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { of, ringOf, softly } from "../Outdoors.ts";
import { blurred, facade, luck, whole } from "../Props.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, drawToyLayer, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
type Print = OffscreenCanvasRenderingContext2D;
const morning: Partial<Mood> = { lamp: [-0.5, -0.42, 0.76], tint: [1.12, 1.05, 0.93], dome: [0.4, 0.43, 0.5], pool: [960, 420, 1500, 0.22], richness: 1.08 };

const [left, top, right, bottom] = [38, 128, 1882, 1066];
const [wall, stand] = [66, 85];
const windows = [250, 672, 1104, 1500, 1812];
const pigments = ["#9a5a3a", "#b98f45", "#5f6f55", "#566a80", "#875562", "#cdbd9c", "#6a4a3c"] as const;
const wood: Skin = { kind: "wood", colour: "#8a6040" };
const tin: Skin = { kind: "metal", colour: "#a9adb0" };
const painted = (colour: string): Skin => ({ kind: "painted", colour });
const daub = (colour: string): Skin => ({ kind: "clay", colour });
const cloth = (colour: string): Skin => ({ kind: "cloth", colour });

const layRoom = (toys: Diorama): void => {
    const { loose } = toys;
    loose.box(painted("#6d5a4a"), 960, 540, -14, 2220, 1380, 12, 2);
    const tones = ["#8d6848", "#94704f", "#876345", "#997553"];
    for (const area of [[-40, wall, 1960, 138], [-40, 138, 56, 1130], [1864, 138, 1960, 1130]] as const) paving(toys, "boards", area, { tones, grout: "#5d4432", size: 30, seed: area[0] + 3 });
    loose.box(painted("#b7a78c"), 960, wall - 12, 0, 2100, 20, 150, 1);
    panelling(toys, "bricks", -40, 1960, wall, 22, 124, { tones: ["#c3b498", "#b8a88c", "#cdbfa5"], grout: "#a3947b", size: 22, seed: 5 });
    loose.box(painted("#5f6f66"), 960, wall - 0.5, 0, 2100, 5, 20, 1);
    loose.box(painted("#77877c"), 960, wall, 20, 2100, 7, 4, 1.4);
    for (let drop = 0; drop < 60; drop++) {
        const [along, far] = [luck(drop, 1), 1.6 + 5 * luck(drop, 2) ** 3];
        const [x, y] = drop < 34 ? [along * 1920, 108 + 18 * luck(drop, 3)] : [drop % 2 ? 4 + 30 * luck(drop, 3) : 1886 + 30 * luck(drop, 3), 140 + along * 880];
        loose.ball(daub(of(pigments, drop)), x, y, 4, far, far * 0.9, 0.7);
    }
    for (const x of windows) {
        loose.box(painted("#e0d6c0"), x, wall - 0.4, 30, 112, 6, 110, 2);
        loose.box({ kind: "glow", colour: "#cfe4ea", glow: 1.3 }, x, wall + 1, 36, 98, 6, 100, 1);
        for (const bar of [-25, 0, 25]) loose.box(painted("#e0d6c0"), x + bar, wall + 3, 36, bar ? 3 : 5, 5, 100, 1);
        for (const z of [58, 84]) loose.box(painted("#e0d6c0"), x, wall + 3, z, 98, 5, 3, 1);
        loose.box(painted("#d3c7ae"), x, wall + 4, 28, 122, 14, 5, 1.6);
        toys.light([x + 20, 128, 70], 260, "#ffe9c4", 1.1);
    }
};

const layCanvas = (toys: Diorama, print: Print): void => {
    const { loose } = toys;
    const wavy = (along: number, seed: number, share: number): number => (share < 0.03 ? 0 : share * (5 * lumps(along / 90, seed, 2) + 2 * lumps(along / 24, seed, 4)));
    loose.sheet({ kind: "cloth", colour: "#5c7186" }, 109, 57, (across, down) => {
        const [x, y] = [left + (right - left) * across, top + (bottom - top) * down];
        const inside = Math.min(x - left, right - x, y - top, bottom - y);
        return [x + wavy(y, 1, (1 - 2 * across) ** 6) * Math.sign(across - 0.5), y + wavy(x, 7, (1 - 2 * down) ** 6), inside < 1 ? 2 : 6.4 + (inside > 90 ? 0 : 2.6 * Math.exp(-inside / 26) * (0.5 + lumps(x / 30, y / 30, 3))) + 0.9 * lumps(x / 160, y / 110, 8)];
    });
    print.lineCap = "round";
    for (let stroke = 0; stroke < 90; stroke++) {
        const [x, y] = [left + luck(stroke, 1) * (right - left), top + luck(stroke, 2) * (bottom - top)];
        Object.assign(print, { strokeStyle: `rgba(${y < 640 ? "168,190,214" : "196,190,170"},${0.03 + 0.04 * luck(stroke, 3)})`, lineWidth: 34 + 50 * luck(stroke, 4) }).beginPath();
        print.moveTo(x - 130, y + 14);
        print.quadraticCurveTo(x, y - 20, x + 150, y + 10 * luck(stroke, 5));
        print.stroke();
    }
    Object.assign(print, { strokeStyle: "rgba(208,226,244,.17)", lineWidth: 1.5 }).beginPath();
    for (let x = 40; x < 1900; x += 40) { print.moveTo(x, top); print.lineTo(x, bottom); }
    for (let y = 160; y < bottom; y += 40) { print.moveTo(left, y); print.lineTo(right, y); }
    print.stroke();
};

const laySketch = (print: Print): void => {
    const drawn = (points: readonly Flat[], isClosed = false): void => {
        print.beginPath();
        for (const [x, y] of points) print.lineTo(x, y);
        if (isClosed) print.closePath();
        print.stroke();
    };
    const tower = (x: number, foot: number, wide: number, high: number): void => {
        drawn([[x - wide / 2, foot], [x - wide / 2, foot - high], [x + wide / 2, foot - high], [x + wide / 2, foot]]);
        drawn([[x - wide * 0.66, foot - high], [x, foot - high - wide * 1.25], [x + wide * 0.66, foot - high]], true);
        drawn([[x - 7, foot - high * 0.62], [x - 7, foot - high * 0.62 - 24], [x, foot - high * 0.62 - 33], [x + 7, foot - high * 0.62 - 24], [x + 7, foot - high * 0.62]], true);
    };
    for (const [shift, strength] of [[0, 0.22], [2.6, 0.1]]) {
        print.save();
        print.translate(shift, -shift);
        Object.assign(print, { strokeStyle: `rgba(226,234,240,${strength})`, lineWidth: 3, lineJoin: "round" });
        print.globalAlpha = 0.55;
        for (const [home, swing, seed] of [[700, 46, 1], [806, 60, 4], [930, 40, 9]]) drawn(Array.from({ length: 48 }, (_, step): Flat => [left + 14 + step * 38.6, home + swing * Math.sin(step / 7.4 + seed) + 14 * lumps(step / 5, seed, 1)]));
        print.globalAlpha = 1;
        for (const [x, foot, wide, high] of [[1330, 664, 74, 190], [1452, 646, 104, 280], [1580, 652, 82, 214]]) tower(x, foot, wide, high);
        drawn([[1367, 560], [1400, 560], [1400, 548]]);
        drawn([[1504, 566], [1539, 566]]);
        drawn([[1424, 650], [1424, 606], [1452, 584], [1480, 606], [1480, 650]]);
        print.beginPath();
        print.arc(430, 400, 104, 0.9, 5.4);
        print.arc(486, 384, 84, 4.75, 1.45, true);
        print.stroke();
        for (const [x, y, far] of [[640, 300, 20], [770, 440, 14], [930, 270, 17], [1130, 380, 13], [250, 560, 15], [1760, 320, 18]]) drawn(Array.from({ length: 8 }, (_, tip): Flat => [x + Math.cos(tip * 0.7854) * far * (tip % 2 ? 0.34 : 1), y + Math.sin(tip * 0.7854) * far * (tip % 2 ? 0.34 : 1)]), true);
        print.restore();
    }
};

const layLight = (print: Print): void => {
    for (const [place, x] of windows.entries()) blurred(print, 7, x - 62, top - 6, 366, 450, () => { for (const from of [0, 0.35, 0.7]) for (const pane of [-46, 3]) {
        print.beginPath();
        for (const [along, share] of [[pane, from], [pane + 43, from], [pane + 43, from + 0.3], [pane, from + 0.3]]) print.lineTo(x + 26 + along * (1 + share * 0.45) + share * 190, top + 18 + share * (360 + 40 * luck(place, 3)));
        print.fillStyle = `rgba(255,240,206,${0.3 - from * 0.24})`;
        print.fill();
    } });
};

const layStains = (print: Print): void => {
    pawTrail(print, softly([[88, 150], [68, 300], [74, 700], [66, 960], [150, 1044], [900, 1036], [1780, 1046], [1852, 950], [1846, 560], [1856, 250], [1790, 152], [1590, 144]], 60), "104,52,78");
    print.fillStyle = "rgba(104,52,78,.7)";
    print.beginPath();
    for (const [x, y, wide, high] of [[96, 146, 22, 9], [112, 151, 13, 7], [78, 150, 10, 5], [130, 143, 4, 3]]) { print.moveTo(x + wide, y); print.ellipse(x, y, wide, high, 0, 0, whole); }
    print.fill();
    for (let drip = 0; drip < 110; drip++) {
        const [x, y] = [left + 20 + luck(drip, 6) * (right - left - 40), top + 20 + luck(drip, 7) * (bottom - top - 40)];
        print.globalAlpha = 0.16 + 0.22 * luck(drip, 9);
        print.fillStyle = of(pigments, drip);
        print.beginPath();
        print.ellipse(x, y, 2 + 5 * luck(drip, 8) ** 2, 2 + 4 * luck(drip, 8) ** 2, 0, 0, whole);
        print.fill();
    }
    print.globalAlpha = 1;
};

const layHem = ({ loose }: Diorama, print: Print): void => {
    Object.assign(print, { strokeStyle: "rgba(30,34,44,.3)", lineWidth: 2.4 });
    print.strokeRect(left + 13, top + 13, right - left - 26, bottom - top - 26);
    Object.assign(print, { strokeStyle: "rgba(226,232,236,.34)", lineWidth: 2 });
    print.setLineDash([9, 7]);
    print.strokeRect(left + 9, top + 9, right - left - 18, bottom - top - 18);
    print.setLineDash([]);
    const nail = (x: number, y: number): void => loose.ball(tin, x, y, 8, 3.4, 3.4, 2.4);
    for (let x = left + 22; x < right; x += 90 + 12 * luck(x, 1)) { nail(x, top + 5); nail(x + 20, bottom - 5); }
    for (let y = top + 70; y < bottom; y += 84 + 14 * luck(y, 2)) { nail(left + 5, y); nail(right - 5, y + 16); }
};

const layStrip = (toys: Diorama): void => {
    const { loose } = toys;
    toys.put(pipeStove(), 46, stand - 6);
    toys.put(pan(3), 46, stand - 8, { z: 46, size: 1.4, tint: "#5f7f78" });
    toys.light([52, 104, 22], 190, "#ff9a4a", 1.1);
    toys.upright(208, stand, 0, () => {
        for (const side of sides) for (const y of [-9, 9]) loose.tube(wood, [[side * 70, y, 30], [side * 82, y * 1.5, 0]], 2.6, 7);
        loose.box(wood, 0, 0, 30, 212, 34, 5, 1.6);
        for (const [place, [x, y, shape]] of ([[-92, -4, 0], [-68, 4, 1], [-44, -5, 2], [-20, 4, 0], [10, -4, 1], [38, 5, 0], [64, -4, 2], [90, 4, 1]] as const).entries()) toys.copy(paintPot(shape, of(pigments, place * 2 + 1)), moved(x, y, 35));
        facade(loose, -6, 24, 20, () => { loose.lathe(wood, 0, 0, 0, eased([[17, 0], [20, 0], [20, 9], [17, 9]], 1), 34); loose.lathe(cloth("#b9ab8d"), 0, 0, 3, eased([[0, 0.6], [17, 0]], 0), 28); }, 0.1);
    });
    toys.put(person({ head: "scarf", hat: "#8a5a68", shirt: "#c9b99a", apron: "#5f6f55", trousers: "#566a80", arms: "hips" }), 374, stand, { size: 1.24, turn: 0.2 });
    toys.put(giantHead(), 478, stand - 8, { turn: -0.08 });
    toys.put(ladder(1), 566, stand - 2, { size: 1.15, tint: "#6f8378", turn: 0.3 });
    toys.put(paperMoon(), 676, stand - 4);
    toys.put(clothRolls(pigments), 806, stand - 6);
    toys.put(stool(0), 900, stand, { size: 1.3 });
    toys.put(paintPot(0, pigments[4]), 900, stand, { z: 37 });
    for (const [place, x] of [960, 990, 1018].entries()) toys.put(paintPot((place + 1) % 3, of(pigments, place * 3 + 2)), x, stand - (place % 2) * 8);
    toys.put(coatStand(0), 1072, stand - 4, { size: 1.05, tint: "#7a5438", other: "#875562" });
    toys.put(person({ head: "flat", hat: "#6a4a3c", hair: "#c5beb4", shirt: "#7f8f86", trousers: "#6a4a3c", beard: "full", arms: "carry" }), 1238, stand, { size: 1.24, turn: -0.2 });
    longBrush(loose, [1262, stand + 6, 1], [1252, stand - 4, 82], pigments[3]);
    toys.put(castleFlat(), 1372, stand - 2);
    for (const [x, y, tone, size, turn] of [[1536, 80, 3, 1.1, 0], [1562, 86, 1, 0.9, 1], [1586, 80, 4, 0.8, 2]]) loose.blob(cloth(pigments[tone]), x, y, -1, 40 * size, 14 * size, 9, 0.3, turn, 2, 36);
    toys.put(dog(2, "sleep"), 1558, 83, { z: 5, size: 1.3 });
    toys.put(pail(2), 1660, stand - 2, { size: 1.4 });
    for (const [x, lean, tone] of [[1652, -12, 0], [1658, -2, 1], [1664, 8, 3], [1669, 18, 2]]) longBrush(loose, [x, stand - 6, 10], [x + lean, stand - 12, 78 + (tone % 3) * 9], pigments[tone]);
    toys.put(ladder(1, 6), 1722, stand - 4, { size: 1.1, tint: "#a5764e", turn: -0.2 });
    for (const [place, x] of [1768, 1800, 1836, 1868, 1896].entries()) toys.put(paintPot(of([1, 0, 2], place), of(pigments, place * 2)), x, stand - (place % 2) * 9);
};

const laySides = ({ loose }: Diorama): void => {
    for (const x of [8, 32]) loose.box(painted("#8c9c94"), x, 352, 5, 5, 300, 6, 1.6);
    for (let rung = 0; rung < 11; rung++) loose.tube(painted("#7d8d85"), [[8, 214 + rung * 27.6, 8], [32, 214 + rung * 27.6, 8]], 2.4, 7);
    longBrush(loose, [15, 900, 7], [22, 640, 7], pigments[1]);
    loose.tube(cloth("#33456a"), [[1902, 208, 14], [1903, 400, 14], [1901, 596, 14]], 14, 18);
    for (let star = 0; star < 26; star++) { const turn = 0.5 + 2 * luck(star, 1); loose.ball({ kind: "metal", colour: "#d6b050" }, 1902 + Math.cos(turn) * 13.6, 218 + star * 14.4, 14 + Math.sin(turn) * 13.6, 2.2, 2.2, 1.4); }
    for (const y of [262, 420, 548]) loose.tube(cloth("#c9b48a"), ringOf(14.8, 0, 18).map(([x, z]): Vec => [1902 + x, y, 14 + z]), 1.8, 7);
    longBrush(loose, [1906, 700, 7], [1896, 930, 7], pigments[2]);
};

const layLoft = (toys: Diorama): void => {
    layRoom(toys);
    const print = toys.print(1, 12);
    layCanvas(toys, print);
    laySketch(print);
    layStains(print);
    layHem(toys, print);
    layLight(print);
    layStrip(toys);
    laySides(toys);
};

const drip = flatToy("loft drip", [16, 24], (mould) => mould.ball(daub(pigments[3]), 0, 0, 0, 3, 4.6, 3));
const prize: Wanted = { key: "loft bucket", box: [110, 110, 8], build: (toys) => toys.copy(paintPail("#3d8bfd", "#b1d1fe"), placed(moved(0, 6, 0), sized(1.12))) };
const dropOf = (colour: string): Wanted => flatToy(`loft drop ${colour}`, [26, 26], (mould) => mould.ball(daub(colour), 0, 0, 0, 9, 9, 7));
const roller = flatToy("loft roller", [92, 100], (mould) => {
    mould.within(placed(moved(0, -18, 12), spun(Math.PI / 2, 1)), () => {
        mould.lathe({ kind: "cotton", colour: "#3d8bfd" }, 0, 0, -28, eased([[0, 0], [12, 0], [12, 56], [0, 56]], 2.4), 28);
        for (const end of [-31, 28]) mould.lathe(tin, 0, 0, end, eased([[0, 0], [8.6, 0], [8.6, 3], [0, 3]], 1), 20);
    });
    mould.tube(tin, [[30, -18, 12], [36, -18, 12], [38, -15, 12], [38, -1, 11], [35, 2, 11], [4, 2, 10], [0, 5, 9], [0, 16, 8]], 2.2, 8);
    mould.tube(painted("#c9463a"), [[0, 14, 8], [0, 22, 8], [0, 32, 8], [0, 43, 8]], (share) => 5.4 + 1.8 * Math.sin(share * Math.PI), 14);
});
const kept = [drip, prize, roller, ...playerColours.map(dropOf)];
export const bucketToy = (context: Paint, x: number, y: number): boolean => drawToy(context, prize.key, x, y, prize.box, prize.build, { steady: true });
export const rollerToy = (context: Paint, x: number, y: number, size: number): boolean => showToy(context, roller, x, y, { size, turn: 0.4 });
export const dropToy = (context: Paint, colour: string, x: number, y: number, size: number): boolean => showToy(context, dropOf(colour), x, y, { size });

export const showLoft = (context: Paint): boolean => {
    keepToys(context, kept, 1, true);
    return drawToyLayer(context, "loft", "loft", layLoft, morning);
};

export const drawLoftLife = (context: Paint, now: number): void => {
    for (const [seed, y, far] of [[0, 330, 90], [700, 610, 120], [1500, 460, 70], [2300, 800, 100]]) {
        const x = ((now * 0.012 + seed) % 2900) - 400;
        context.globalAlpha = 0.5 + 0.14 * Math.sin(now / 1900 + seed);
        drawGlow(context, x, y + 40 * Math.sin(now / 5200 + seed), far, "#fff0ce");
    }
    context.globalAlpha = 1;
    drawPlume(context, "#f2f4f2", 70, 50, now, 0.36, { wind: 0.7, count: 6 });
    const fall = (now % 2600) / 420;
    if (fall < 1) showToy(context, drip, 305, 56 + 30 * fall * fall);
};

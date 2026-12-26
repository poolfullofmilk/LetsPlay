import { clamp } from "../../Geometry.ts";
import { beam } from "../../Scenery.ts";
import { drawLayer, drawStill } from "../../Theme.ts";
import { fish, snail } from "../Beasts.ts";
import { both, bone, clay, egg, gloss, sculpt } from "../Clay.ts";
import type { Place, Sky } from "../Front.ts";
import { flatToy, Front, showToy, skies, standing, toned } from "../Front.ts";
import { armchair, bookcase, houseplant, lamp, panelling, picture } from "../Indoors.ts";
import { colourOf, smooth } from "../Isle.ts";
import { chestToy } from "../IsleModels.ts";
import { model } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { archRock } from "../Obstacles.ts";
import { gunwale, shelled } from "../Outdoors.ts";
import { brass, luck, whole } from "../Props.ts";
import { bushOf, drawBubble, drawWeed, weedToys } from "../SeaFolk.ts";
import { limb, netted, seaGrass, woven } from "../SeaLand.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, hasLayer, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;

const deep = 560;
const surface = 976;
const water: Sky = { ...skies.sea, haze: "#2c79a8", reach: 2200, mood: { lamp: [-0.34, 0.3, 0.89], tint: [0.92, 1.02, 1.06], dome: [0.42, 0.48, 0.56], front: 1.3, exposure: 1.06, contrast: 1.06, richness: 1.08 } };
const front = new Front({ foot: 1046, horizon: 904, deep, tall: 1010, sky: water, seed: 21 });
const evening: Partial<Mood> = { tint: [1.04, 0.86, 0.66], dome: [0.34, 0.31, 0.36], front: 2.2, exposure: 0.86 };
const enamel = (colour: string): Skin => ({ kind: "enamel", colour });

const room: Wanted = {
    key: "odd room",
    box: [2060, 1200],
    floats: true,
    build: standing((toys) => {
        const floor = -420;
        panelling(toys, "stripes", -1040, 1040, -60, floor, 640, { size: 74, tones: ["#54807c", "#4d7672"] });
        toys.loose.box({ kind: "wood", colour: "#8a5c3e" }, 0, 100, floor - 200, 2080, 320, 200, 2);
        toys.put(picture(1), -120, -54, { z: 40, size: 5.6, tint: "#c99a4e" });
        toys.put(lamp(2, true), -640, 40, { z: floor, size: 8.4, tint: "#6d4a34", other: "#f2cf94" });
        toys.put(armchair(0), -360, 80, { z: floor, size: 8.2, turn: -0.3, tint: "#7a5238", other: "#b5564c" });
        for (const [shelf, x] of [[0, 640], [3, 1060]]) toys.put(bookcase(shelf), x, 0, { z: floor, size: 5.9, tint: "#a8743f" });
        toys.put(houseplant(0), -940, 60, { z: floor, size: 7.4, tint: "#c9803f" });
    }, 0.05),
};

const catAt = { x: 1322, y: 540 };
const eyeAt = 92;
const [ginger, rust, cream, rose] = ["#e58c3a", "#bf5f24", "#f8e6cc", "#ee9c98"].map(clay);
const cat: Wanted = flatToy("odd cat", [830, 760, -70, -40], (mould) => {
    sculpt(
        mould,
        ginger,
        9,
        [
            egg(0, -14, 0, 208, 168, 118, 30),
            ...both((side) => [egg(side * 118, 66, 12, 112, 92, 92, 30), bone([side * 112, -118, -14], [side * 186, -246, -22], 66, 13, 20), egg(side * 40, 92, 92, 58, 44, 42, 14)]),
            egg(0, 136, 70, 52, 34, 40, 16),
            egg(-10, 380, -70, 250, 230, 90, 40),
            bone([-262, 420, -20], [-330, 176, 52], 74, 62, 20),
            egg(-336, 128, 60, 82, 78, 40, 14),
        ],
        [
            { skin: rust, lumps: [egg(0, -132, 100, 13, 70, 60, 0), ...both((side) => [egg(side * 50, -138, 90, 12, 56, 60, 0, spun(side * 0.2)), egg(side * 206, 34, 40, 52, 11, 90, 0, spun(side * 0.2)), egg(side * 200, 76, 40, 58, 11, 90, 0, spun(side * 0.06))]), ...[236, 300, 364].map((y) => egg(-296, y, 40, 90, 13, 90, 0, spun(0.2)))] },
            { skin: cream, lumps: [egg(0, 116, 110, 104, 62, 60, 0), egg(0, 330, 40, 110, 150, 90, 0), egg(-336, 116, 100, 92, 84, 60, 0)] },
            { skin: rose, lumps: both((side) => [egg(side * 154, -178, 34, 34, 66, 34, 0, spun(side * 0.5))]) },
        ],
    );
    for (const side of [-1, 1]) {
        mould.ball(enamel("#6b3d22"), side * eyeAt, -14, 92, 57, 53, 28);
        mould.ball(enamel("#cfd95c"), side * eyeAt, -14, 101, 50, 46, 24);
        mould.tube(clay("#8a4a2a"), [[side * 2, 78, 141], [side * 6, 100, 140], [side * 28, 112, 136], [side * 56, 104, 126]], 3.4, 8);
        for (const [row, [out, drop]] of [[262, 58], [282, 92], [256, 128]].entries()) mould.tube(clay("#fbeed8"), [[side * 62, 84 + row * 12, 126], [side * 160, 70 + row * 20, 128], [side * out, drop + row * 4, 104]], (share) => 2.6 * (1 - share * 0.7), 6);
    }
    mould.blob(rose, 0, 56, 132, 30, 20, 16, 0.08, 2, 1.4, 22);
    mould.blob(rose, -336, 146, 98, 40, 31, 12, 0.1, 4, 1.4, 26);
    for (const [x, y, turn] of [[-388, 104, -0.6], [-354, 76, -0.2], [-316, 78, 0.2], [-284, 108, 0.6]]) mould.within(placed(moved(x, y, 98), spun(turn)), () => mould.blob(rose, 0, 0, 0, 14, 19, 10, 0.06, x, 1.4, 18));
});

const show = (context: Paint, { key, box, build }: Wanted, x: number, y: number, finer: number): boolean => drawToy(context, key, x, y, box, build, { finer, floats: true, steady: true });
const paintRoom = (layer: Paint): void => {
    const dense = layer.canvas.width / 1920;
    const veil = (stops: readonly string[], alike: GlobalCompositeOperation, spread = layer.createLinearGradient(0, 60, 0, 1000)): void => {
        stops.forEach((stop, place) => spread.addColorStop(place / (stops.length - 1), stop));
        layer.globalCompositeOperation = alike;
        layer.fillStyle = spread;
        layer.fillRect(0, 0, 1920, 1080);
    };
    layer.fillStyle = "#4d7672";
    layer.fillRect(0, 0, 1920, 1080);
    inMood(evening, () => {
        layer.filter = `blur(${9 * dense}px)`;
        show(layer, room, 960, 540, 0.5);
        layer.filter = "none";
        veil(["#ffe6bd", "#f4cfa0", "#b9bfbd", "#94b6d2", "#7ea6cd", "#7ea6cd"], "multiply", layer.createRadialGradient(326, 380, 60, 400, 460, 1300));
        layer.globalCompositeOperation = "source-over";
        layer.filter = `blur(${2 * dense}px)`;
        show(layer, cat, catAt.x, catAt.y, 0.7);
        layer.filter = "none";
    });
    veil(["rgba(72, 178, 226, 0.46)", "rgba(34, 124, 184, 0.42)", "rgba(22, 92, 150, 0.45)", "rgba(16, 64, 110, 0.56)"], "source-over");
    veil(["rgba(255, 178, 92, 0.62)", "rgba(255, 160, 80, 0.2)", "rgba(255, 150, 70, 0)"], "screen", layer.createRadialGradient(318, 372, 40, 330, 400, 430));
    layer.globalCompositeOperation = "source-over";
    for (const [x, low, wide] of [[250, 60, 270], [690, 560, 210], [1120, 1090, 290], [1530, 1590, 230]]) beam(layer, "#dff6fb", 0.13, [x, -40], [low, 980], 60, wide);
    for (const side of [0, 1]) {
        const at = (px: number) => (side ? 1920 - px : px);
        const shade = layer.createLinearGradient(at(0), 0, at(172), 0);
        shade.addColorStop(0, "rgba(10, 40, 66, 0.5)");
        shade.addColorStop(1, "rgba(22, 74, 110, 0.12)");
        layer.fillStyle = shade;
        layer.beginPath();
        for (const [px, row] of [[-10, 88], [170, 122], [170, 904], [-10, 1054]]) layer.lineTo(at(px), row);
        layer.fill();
    }
    veil(["rgba(200, 242, 252, 0.6)", "rgba(150, 220, 240, 0.1)", "rgba(120, 200, 230, 0)"], "source-over", layer.createLinearGradient(0, 66, 0, 190));
};

const bank = (x: number, y: number): number => 18 * smooth(60, 540, -y) + smooth(0, 420, -y) * (52 * Math.exp(-(((x - 60) / 280) ** 2)) + 64 * Math.exp(-(((x - 1880) / 330) ** 2))) + 5 * Math.sin(x * 0.011 + y * 0.007);
const bead = (variant: number): Mould => model(`odd bead ${variant % 5}`, (mould) => mould.blob({ kind: "glass", colour: "#ffffff", tint: 1 }, 0, 0, 0, 13, 11.4, 8.8, 0.36, (variant % 5) * 3.3, 1.3, 11));
const beads = ["#285f9c", "#2f74ae", "#388bb8", "#4aa2bd", "#6ab8c0"];
const layGravel = ({ toys }: Place): void => {
    toys.rises.push(bank);
    woven(toys.loose, { kind: "sand", colour: "#ffffff" }, Array.from({ length: 24 }, (_, row) => Array.from({ length: 90 }, (_, column): Vec => {
        const [x, y] = [960 + (column / 89 - 0.5) * 2500, 80 - row * 28];
        return [x, y, bank(x, y) - 6];
    })), () => colourOf("#1f4c7c"));
    for (let row = 0; row < 21; row++) {
        const away = -64 + row * 30;
        const across = 2010 * ((2600 + away) / 2600);
        const count = Math.ceil(across / 25);
        for (let place = 0; place < count; place++) {
            const [one, two, three] = [luck(row + 1, place), luck(place, row + 40), luck(row + 90, place + 7)];
            const [x, y] = [960 + ((place + one) / count - 0.5) * across, -away - 24 * (two - 0.5)];
            const at = clamp(lumps(x / 190, y / 150, 4) + 0.5 + 0.9 * (three - 0.5), 0, 0.999);
            const tone = three > 0.965 ? "#d86a94" : three < 0.03 ? "#c9a7e2" : beads[Math.floor(at * beads.length)];
            const shade = x < 0 || x > 1920 ? 0.55 : 0.62 * Math.max(smooth(1.2, 0.6, Math.hypot((x - 1572) / 50, (y + 235) / 130)), smooth(1.3, 0.8, Math.hypot((x - 912) / 74, (y + 225) / 44)));
            toys.copy(bead(Math.floor(one * 40)), placed(moved(x, y, bank(x, y) + 4 * two), spun(one * whole), spun((two - 0.5) * 0.9, 0), sized(0.88 + 0.52 * three)), toned(toned(tone, "#2c79a8", 0.2 * smooth(200, deep, away)), "#143a5e", shade));
        }
    }
};
const layGlass = ({ toys: { loose } }: Place): void => {
    for (const x of [0, 1920]) {
        loose.tube({ kind: "glass", colour: "#3f86a6" }, Array.from({ length: 15 }, (_, step): Vec => [x, 20 - step * 41, bank(x, 20 - step * 41) + 9]), 4, 7);
        loose.tube({ kind: "glass", colour: "#2d6c92" }, [[x, -deep, 0], [x, -deep, surface]], 3.2, 7);
    }
    woven(loose, { kind: "glow", colour: "#ffffff", glow: 0.3 }, Array.from({ length: 16 }, (_, row) => Array.from({ length: 160 }, (_, column): Vec => {
        const [x, y] = [960 + (column / 159 - 0.5) * 2500, -56 - row * 34];
        return [x, y, surface + 7 * lumps(x / 74, y / 130, 3) + 3 * lumps(x / 26, y / 60, 8)];
    })), ([x, y]) => { const share = netted(x / 120, y / 190, 2); return [0.44 + 0.4 * share, 0.72 + 0.24 * share, 0.84 + 0.14 * share]; });
};

const tinShip = (): Mould =>
    model("odd tin ship", (mould) => {
        const at = shelled(mould, enamel("#c8463c"), 206, 62, 34, { rise: 13, draft: 16, inner: "#d9bd8c" });
        gunwale(mould, enamel("#f1e0c0"), at, 3.4);
        for (const side of [-1, 1]) mould.tube(enamel("#f1e0c0"), Array.from({ length: 23 }, (_, step): Vec => { const [x, y, z] = at(-0.86 + step * 0.078, side, -15); return [x, y * 1.01, z]; }), 1.7, 6);
        mould.box(enamel("#f3e6cb"), -8, 0, 30, 82, 34, 24, 5);
        mould.box(enamel("#3f7fa8"), -2, 0, 54, 46, 28, 19, 5);
        mould.box(enamel("#f3e6cb"), -2, 0, 72, 54, 34, 4, 1.8);
        for (const x of [-38, -18, 2, 22]) for (const [reach, skin, out] of [[6, brass, 16.4], [4.2, gloss("#24435c"), 17.4]] as const) mould.within(placed(moved(x, out, 43), spun(-Math.PI / 2, 0)), () => mould.lathe(skin, 0, 0, 0, eased([[0, 0], [reach, 0], [reach, 2], [0, 2]], 0.6), 18));
        for (const x of [-14, 0, 12]) mould.box(gloss("#24435c"), x, 14, 58, 9, 2, 10, 1);
        for (const [x, high] of [[-18, 40], [10, 33]]) {
            mould.lathe(enamel("#eab13c"), x, 0, 74, eased([[0, 0], [8.4, 0], [8.8, high], [6.4, high], [6, high - 6], [0, high - 6]], [0, 1, 1, 0.8, 0.8, 0]), 22);
            mould.lathe(enamel("#33383f"), x, 0, 74 + high * 0.72, eased([[8.8, 0], [9.6, 0], [9.6, high * 0.3], [6, high * 0.3]], 0.7), 22);
        }
        mould.tube(brass, [[72, 0, 30], [70, 0, 92]], 1.6, 7);
        mould.sheet({ kind: "cloth", colour: "#3f7fa8" }, 9, 5, (across, down) => [70 - across * 28, 3 * Math.sin(across * 6), 91 - down * 15 * (1 - across * 0.4) - across * 3]);
        mould.within(moved(-62, 31, 20), () => {
            mould.tube(brass, [[0, -8, 0], [0, 17, 0]], 3.4, 10);
            for (const side of [-1, 1]) mould.tube(brass, Array.from({ length: 21 }, (_, step): Vec => { const turn = (step / 20) * whole; return [side * 11.6 + Math.cos(turn) * 9, 17, Math.sin(turn) * 9]; }), 3.2, 9);
        });
    });
const heaterAt = 1874;
const layHeater = (place: Place): void => place.flat(() => {
    const { loose } = place.toys;
    const black = enamel("#2f353d");
    loose.tube({ kind: "glass", colour: "#a9cdd2" }, [[heaterAt, 300, 0], [heaterAt, 636, 0]], 14, 16);
    loose.tube({ kind: "metal", colour: "#d08a52" }, Array.from({ length: 177 }, (_, step): Vec => { const turn = (step / 11) * whole; return [heaterAt + Math.cos(turn) * 13.4, 372 + step * 1.36, Math.sin(turn) * 13.4]; }), 2.6, 6);
    for (const [from, to, thick] of [[252, 318, 19], [622, 640, 18]]) loose.tube(black, [[heaterAt, from, 0], [heaterAt, to, 0]], thick, 18);
    loose.ball({ kind: "glow", colour: "#ff5a48", glow: 0.7 }, heaterAt, 286, 17, 6.4, 6.4, 4);
    for (const row of [350, 604]) {
        loose.tube(black, [[heaterAt - 12, row, 9], [heaterAt, row, 16.4], [heaterAt + 14, row, 8], [heaterAt + 27, row, -4]], 5, 8);
        loose.ball(enamel("#46525c"), heaterAt + 32, row, -8, 9, 22, 21);
    }
    loose.tube(black, [[heaterAt, 256, 0], [heaterAt + 3, 190, -3], [heaterAt + 15, 120, -8], [heaterAt + 19, 40, -10]], 4.4, 9);
    loose.tube({ kind: "glass", colour: "#7fc0c4" }, [[58, 998, -30], [34, 976, -20], [17, 900, -8], [11, 500, 0], [15, 40, 0]], 3.8, 9);
    loose.tube(enamel("#5b8fd0"), [[48, 994, -30], [84, 994, -30]], 11, 14);
}, 40);

const chestAt = { x: 906, y: 982 };
const lids = 13;
const lidToy = (step: number): Wanted => ({ key: `odd chest ${step}`, box: [150, 170, 40], floats: true, build: standing((toys) => {
    toys.loose.within(sized(3.4), () => {
        chestToy(toys.loose, (step / (lids - 1)) * 1.1);
        toys.loose.blob({ kind: "metal", colour: "#f2bd42" }, 0, 0, 12, 10.4, 7.4, 5, 0.5, 3, 2.6, 34);
    });
    for (let stone = 0; stone < 11; stone++) toys.copy(bead(stone), placed(moved(stone * 11.4 - 57, 38 + 8 * luck(stone, 2), 8 * luck(stone, 4) - 5), spun(stone), sized(0.8 + 0.5 * luck(stone, 6))), beads[Math.floor(luck(stone, 8) * 5)]);
}, 0.2) });

const layTank = (place: Place): void => {
    layGravel(place);
    layGlass(place);
    place.strew([seaGrass], 26, [186, 893, 1734, 914], { size: [0.55, 1.05], tints: ["#5d9f54", "#7bb352", "#4b8a62"], apart: 34, turn: 0.6 });
    place.put(tinShip(), 388, 978, { size: 1.04, turn: -0.16, leaning: 0.2, z: -9 });
    place.put(archRock(), 1566, 976, { size: 0.86, z: -8 });
    layHeater(place);
    for (const [px, row, tone, reach] of [[676, 1010, "#e8b23f", 15], [708, 1018, "#d9545e", 11], [1212, 1006, "#6fc08a", 13]] as const) {
        const spot = place.at(px, row);
        place.toys.loose.ball({ kind: "glass", colour: tone }, spot.x, spot.y, spot.z + reach * 0.7, reach);
    }
    place.toys.light([heaterAt, 30, 760], 130, "#ff6a50", 0.7);
};

const beats = 4;
const neon = (beat: number, side: number): Wanted => flatToy(`odd neon ${beat} ${side}`, [56, 30], (mould) => mould.within(sized(side, 1, 1), () => {
    const swing = Math.sin((beat / beats) * whole);
    mould.ball(enamel("#4f8fb8"), 2, 0, 0, 16, 6.6, 5);
    mould.ball(enamel("#cf5560"), -5, 2.6, 0.6, 9, 3.6, 4.8);
    mould.tube({ kind: "enamel", colour: "#7be6ee", glow: 0.12 }, [[-9, -1.6, 4], [3, -2, 5], [14, -0.6, 3.4]], 1.5, 6);
    mould.slab(enamel("#8fc3d8"), [[[-12, 0], [-22 + 2 * swing, -7], [-19 + swing, 0], [-22 + 2 * swing, 7]]], -1, 2, 0.8);
    mould.ball(gloss("#16232c"), 12, -1.2, 3.6, 2, 2, 1.4);
}));
const goldFish = (side: number): Wanted => ({ key: `odd gold ${side}`, box: [92, 62, 12], floats: true, build: standing((toys) => toys.put(fish(4), 0, 0, { size: 1.5, turn: side > 0 ? 0 : Math.PI }), 0.2) });
const snailToy = (side: number): Wanted => ({ key: `odd snail ${side}`, box: [58, 90, 0, -22], floats: true, build: (toys) => toys.facing(0, 0, 0, () => toys.copy(snail(0), placed(spun(-Math.PI / 2), spun(Math.PI / 2 - 0.16, 0), spun(side > 0 ? 0 : Math.PI), sized(1.8)))) });

const weeds = [[34, 1006, 560, "#58a04e", "ribbon"], [98, 996, 300, "#c65a8c", "leaf"], [1812, 1000, 380, "#7bb04a", "leaf"], [1900, 1010, 520, "#3f8a5c", "ribbon"]] as const;
const bushes = weeds.filter(([, , , , look]) => look === "ribbon").flatMap(([px, row, high, tint]) => [0, 1].map((half) => ({ px, row, half, toy: bushOf(px, half, tint, high) })));
const everyLid = Array.from({ length: lids }, (_, step) => lidToy(step));
const everyNeon = [1, -1].flatMap((side) => Array.from({ length: beats }, (_, beat) => neon(beat, side)));
const everyToy = [...everyLid, ...everyNeon, goldFish(1), goldFish(-1), snailToy(1), snailToy(-1), ...bushes.map(({ toy }) => toy), ...weeds.flatMap(([, , , tint, look]) => (look === "leaf" ? weedToys(tint) : []))].sort((one, other) => other.box[1] - one.box[1]);

const schoolAt = (now: number, which: number): Flat => {
    const ahead = which < 7 ? 1 : -1;
    const along = (now / (34 + (which % 2) * 2) + which * 46 + (which < 7 ? 0 : 1100)) % 2620;
    return [ahead > 0 ? along - 350 : 2270 - along, (which < 7 ? 330 : 760) + Math.sin(which * 2.3) * 46 + Math.sin(now / 900 + which) * 8];
};
const oval = (context: Paint, x: number, y: number, wide: number, high: number, tone: string | CanvasGradient): void => {
    context.fillStyle = tone;
    context.beginPath();
    context.ellipse(x, y, wide, high, 0, 0, whole);
    context.fill();
};
const softly = (context: Paint, key: string, x: number, y: number, wide: number, high: number, tone: string): void => {
    context.save();
    context.translate(x, y);
    drawStill(context, `halo cat ${key}`, [0, 0, wide * 2 + 12, high * 2 + 12], (still) => {
        still.filter = "blur(2px)";
        oval(still, 0, 0, wide, high, tone);
    });
    context.restore();
};
const drawGaze = (context: Paint, now: number, since: number): void => {
    const [one, other] = [schoolAt(now, 3), schoolAt(now, 10)];
    const share = smooth(-420, 420, Math.abs(one[0] - catAt.x) - Math.abs(other[0] - catAt.x));
    const [toX, toY] = [one[0] + (other[0] - one[0]) * share, one[1] + (other[1] - one[1]) * share];
    const far = Math.hypot(toX - catAt.x, toY - catAt.y, 420);
    const [awayX, awayY] = [((toX - catAt.x) / far) * 21, ((toY - catAt.y) / far) * 13];
    const shut = Math.max(0, 1 - Math.abs(since - 2700) / 190);
    const breath = context.createRadialGradient(catAt.x, catAt.y + 74, 8, catAt.x, catAt.y + 74, 118);
    breath.addColorStop(0, `rgba(224, 244, 250, ${0.22 + 0.14 * Math.sin(now / 900)})`);
    breath.addColorStop(1, "rgba(224, 244, 250, 0)");
    context.fillStyle = breath;
    context.fillRect(catAt.x - 120, catAt.y - 46, 240, 240);
    for (const side of [-1, 1]) {
        const [x, y] = [catAt.x + side * eyeAt, catAt.y - 14];
        softly(context, "pupil", x + awayX, y + awayY, 24, 31, "#102a40");
        softly(context, "glint", x + awayX * 0.6 - 13, y + awayY * 0.6 - 15, 9, 8, "rgba(214, 240, 250, 0.75)");
        const step = Math.round(Math.min(1, shut * 1.4) * 12);
        if (!step) continue;
        context.save();
        context.translate(x, y);
        drawStill(context, `halo cat lid ${step}`, [0, 0, 116, 108], (still) => {
            const skin = still.createRadialGradient(-10, -14, 6, 0, 0, 62);
            for (const [stop, tone] of [[0, "#a1836b"], [0.7, "#8d7560"], [1, "#6f5b4d"]] as const) skin.addColorStop(stop, tone);
            still.save();
            still.beginPath();
            still.ellipse(0, 0, 51, 47, 0, 0, whole);
            still.clip();
            still.filter = "blur(2px)";
            oval(still, 0, (step / 12) * 94 - 104, 62, 56, skin);
            still.strokeStyle = "#5d493f";
            still.lineWidth = 5;
            still.stroke();
            still.restore();
        });
        context.restore();
    }
};

const turned = (ahead: number, within: number): number => (ahead > 0 ? 1 : -1) * Math.max(0.24, Math.sin(Math.min(1, Math.abs(ahead) / within) * Math.PI / 2));
export const drawTank = (context: Paint, now: number, since: number): boolean => {
    let isKept = true;
    inMood(evening, () => { for (const [toy, finer] of [[room, 0.5], [cat, 0.7]] as const) isKept = keepToys(context, [toy], finer, true) && isKept; });
    isKept = keepToys(context, everyToy, 1, true) && isKept;
    if (!isKept) return false;
    const isLaid = hasLayer(context, "odd tank", "tank");
    const lay = (onto: Paint): boolean => front.layer(onto, "odd tank", "tank", layTank);
    drawLayer(context, "odd room", isLaid ? "tank" : "evening", (layer) => {
        paintRoom(layer);
        if (isLaid) lay(layer);
        layer.filter = "blur(13px)";
        layer.fillStyle = "rgba(6, 38, 56, 0.55)";
        layer.beginPath();
        layer.ellipse(960, 114, 122, 17, 0, 0, whole);
        layer.fill();
        layer.filter = "none";
    }, null);
    if (!isLaid && !lay(context)) return false;
    drawGaze(context, now, since);
    for (const side of [1, -1]) {
        const swum = (now / 8600 + side * 0.21 + 1) % 1;
        const out = smooth(0, 0.3, swum) * smooth(0.86, 0.6, swum);
        const [size, facing, beat] = [0.42 + 0.46 * out, side * turned(0.5 - swum, 0.03), Math.sin(now / 130 + side)];
        context.globalAlpha = smooth(0.02, 0.14, out);
        limb(context, goldFish(facing > 0 ? 1 : -1), 1566 + side * (3 + 103 * out), 955 + (side * 9 - 7) * out + Math.sin(now / 500 + side) * 2, { wide: size * Math.abs(facing) * (1 + 0.05 * beat), tall: size, lean: 0.04 * beat });
    }
    context.globalAlpha = 1;
    const opened = (now % 7600) / 7600;
    showToy(context, everyLid[Math.round((lids - 1) * smooth(0, 0.05, opened) * smooth(0.2, 0.13, opened))], chestAt.x, chestAt.y);
    const risen = (opened - 0.05) / 0.62;
    if (risen > 0 && risen < 1) drawBubble(context, chestAt.x + Math.sin(risen * 16) * 12, chestAt.y - 60 - risen * 750, 15 + 7 * risen);
    for (const { px, row, half, toy } of bushes) limb(context, toy, px, row, { sway: 0.08 * Math.sin(now / 1700 + px + half * 1.4) });
    for (const [px, row, high, tint, look] of weeds) if (look === "leaf") drawWeed(context, tint, px, row, high, now);
    for (let bubble = 0; bubble < 11; bubble++) {
        const rise = (now / (9000 + (bubble % 4) * 1700) + bubble * 0.37) % 1;
        const isPump = bubble % 3 > 0;
        drawBubble(context, (isPump ? 66 : [700, 1330, 1846][bubble % 9 / 3]) + Math.sin(rise * 14 + bubble) * 12, (isPump ? 984 : 1010) - rise * 880, 3 + (bubble % 4) * 1.5, 0.7);
    }
    for (let each = 0; each < 11; each++) {
        const [x, y] = schoolAt(now, each);
        if (x > -30 && x < 1950) showToy(context, everyNeon[(Math.floor(now / 90 + each * 1.7) % beats) + (each < 7 ? 0 : beats)], x, y);
    }
    const crept = now / 21000;
    const upward = turned(Math.cos(crept), 0.016);
    limb(context, snailToy(upward > 0 ? 1 : -1), 1749, 330 - 180 * Math.sin(crept), { tall: Math.abs(upward) });
    return true;
};

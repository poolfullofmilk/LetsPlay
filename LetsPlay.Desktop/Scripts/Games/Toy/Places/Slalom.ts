import { clamp } from "../../Geometry.ts";
import type { Course } from "../../MiniGames/Slalom.ts";
import { between, seeded } from "../../Random.ts";
import { drawText, sizes } from "../../Theme.ts";
import { deer } from "../Beasts.ts";
import { sides } from "../Clay.ts";
import { focus, landDeep } from "../Focus.ts";
import { chalet, conifer, sawmill } from "../FrostPeakModels.ts";
import type { Place, Spot } from "../Front.ts";
import { flatToy, Front, showToy, standing } from "../Front.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { pine } from "../Models.ts";
import type { Flat, Mould, Vec } from "../Mould.ts";
import { eased, lumps, spun } from "../Mould.ts";
import { bale, of } from "../Outdoors.ts";
import { snowRock } from "../PoolLand.ts";
import { formed, luck, skin, whole } from "../Props.ts";
import { fresh, heap, liftChair, liftTower, malga, needles, onionChurch, onSnow, plant, saintBernard, skiFans, skiPhotographer, skiSchool, snowGroomer, snowPads, sunTerrace, tubeArch } from "../SkiLand.ts";
import { drawPlume, steam } from "../Smoke.ts";
import type { Build, Wanted } from "../Toys.ts";
import { drawToy, inMood, keepToys } from "../Toys.ts";
import { clearAt } from "../Weather.ts";
import { cabin, skis, sledge, snowMan } from "../WinterLand.ts";

type Paint = CanvasRenderingContext2D;

const [eye, foot, far, deep] = [190, 900, 2600, 11000];
const high = foot - eye;
const morning = new Front({
    foot,
    horizon: eye + (high * far) / (far + deep),
    deep,
    tall: 1700,
    sky: {
        bands: ["#3f78bf", "#79aad9", "#f0c3b4", "#ffdcae", "#ffdcae"],
        haze: "#a9c2e6",
        reach: 38000,
        sun: ["#fff1c9", "#ffd08c", 0.92],
        mood: { lamp: [-0.58, 0.72, 0.38], tint: [1.12, 1, 0.9], dome: [0.4, 0.5, 0.66], front: 1.4, exposure: 1.03 },
    },
    sun: [404, 124, 26],
    seed: 4,
});
const [sunlit, shaded, groomed, gilded] = ["#b6c8e4", "#8aa7d6", "#97b3e0", "#b3c4e0"];

const lefts: readonly Flat[] = [[0, 0], [34, 0], [60, 26], [92, 30], [138, 4], [430, 22], [620, 60], [960, 262], [1500, 270], [2300, 470], [3200, 690], [4600, 800], [7700, 1500], [9000, 1700]];
const rights: readonly Flat[] = [[0, 0], [34, 0], [60, 24], [96, 27], [142, 2], [430, -16], [800, -170], [1150, -236], [1800, -224], [2500, -50], [3400, 190], [5000, 430], [7700, 860], [9000, 1000]];
const along = (line: readonly Flat[], out: number): number => {
    const next = Math.max(1, line.findIndex(([at]) => at >= Math.min(out, 9000)));
    const [[from, low], [to, up]] = [line[next - 1], line[next]];
    return low + (up - low) * clamp((out - from) / (to - from), 0, 1);
};
const landAt = (x: number): number => {
    const out = Math.max(-x, x - 1920);
    if (out <= 0) return 0;
    const reach = out < 170 ? 5 : 6 + out * 0.055;
    return [-2, -1, 0, 1, 2].reduce((sum, side) => sum + along(x < 0 ? lefts : rights, Math.max(0, out + side * reach)) / 5, 0);
};

const ends = 0.124;
const shrunk = (away: number): number => (away < 5000 ? away : 5000 + 4200 * (1 - Math.exp((5000 - away) / 4200)));
const awayAt = (scale: number): number => far * (1 / scale - 1);
const clearOf = (scale: number, most = 0.82): number => clearAt(Math.max(0, awayAt(scale)) / landDeep, most);
const misty = (context: Paint, tone: string, strong: number, most = 1): CanvasGradient | string => {
    if (!focus.weather) return `rgba(${tone}, ${strong})`;
    const shade = context.createLinearGradient(0, eye, 0, foot);
    for (let step = 1; step <= 8; step++) shade.addColorStop(step / 8, `rgba(${tone}, ${strong * clearOf(step / 8, most)})`);
    return shade;
};
const spotAt = (place: Place, x: number, scale: number, height = landAt(x)): Spot => place.on(960 + (x - 960) * scale, eye + (high - height) * scale, shrunk(awayAt(scale)));

const laySnow = (place: Place): void => {
    const { loose } = place.toys;
    const outs = Array.from({ length: 64 }, (_, step) => 10 + 8900 * (step / 63) ** 2.4);
    const across = [...outs.toReversed().map((out) => -out), ...Array.from({ length: 97 }, (_, step) => step * 20), ...outs.map((out) => 1920 + out)];
    const rows = 46;
    const [light, dark, level, warm, haze] = [sunlit, shaded, groomed, gilded, morning.air.haze].map(colourOf);
    const heights = across.map((x) => landAt(x) + (x < -170 || x > 2090 ? 30 * lumps(x / 230, 3.5, 1) + 11 * lumps(x / 66, 7.5, 2) : 0));
    const columns = across.map((x, column) => {
        const [before, after] = [Math.max(0, column - 1), Math.min(across.length - 1, column + 1)];
        const slope = (heights[after] - heights[before]) / (across[after] - across[before]);
        const isPiste = x >= -20 && x <= 1940;
        const grain = isPiste ? 1 + 0.05 * Math.cos((x / 40) * Math.PI) + 0.07 * lumps(x / 170, 1.5, 3) : 1 + 0.14 * lumps(x / 120, 4.5, 2);
        const tone = isPiste ? blend(level, warm, smooth(150, 1750, x + 260 * lumps(x / 240, 5.5, 4))) : blend(light, dark, smooth(0.05, -0.35, slope));
        return { x, slope, height: heights[column], last: ends + 0.012 * (lumps(x / 900, 2.5, 6) + 0.2) * smooth(0, 900, Math.abs(x - 960) - 960), tone: tone.map((part) => clamp(part * grain, 0, 1)) as unknown as Vec };
    });
    loose.wear({ kind: "cotton", colour: "#ffffff" });
    loose.weave(across.length, rows, (column, row) => {
        const { x, slope, height, last, tone } = columns[column];
        const near = (1130 - eye) / high;
        const scale = near + (last - near) * (1 - (1 - Math.min(1, row / (rows - 4))) ** 1.7);
        const over = Math.max(0, row - rows + 4);
        const spot = spotAt(place, x, scale, height - [0, 6, 26, 90][over]);
        loose.dye(blend(tone, haze, 1 - Math.exp(-awayAt(scale) / morning.air.reach)));
        loose.corner(spot.x, spot.y - over * 40 * spot.grown, spot.z, -slope, over * -0.35, 1);
    });
};

const towers = [[250, 150, 34, 2], [330, 136, 30, 1], [466, 92, 26, 1], [512, 118, 14, 1], [560, 126, 20, 3], [632, 88, 22, 1], [684, 58, 22, 1], [726, 72, 20, 4], [764, 108, 12, 1], [808, 132, 24, 2], [1040, 112, 16, 1], [1086, 74, 24, 1], [1132, 90, 16, 3], [1166, 124, 10, 1], [1224, 104, 18, 1], [1276, 62, 26, 2], [1322, 80, 18, 1], [1360, 104, 12, 1], [1404, 132, 24, 3], [1552, 122, 24, 1], [1618, 88, 26, 1], [1664, 102, 16, 4], [1700, 128, 14, 1], [1840, 124, 40, 2]] as const;
const layTowers = (place: Place): void => {
    const { toys, front } = place;
    const [rose, mauve, snow, haze] = ["#eb9b7c", "#a5768a", "#d3def0", front.air.haze].map(colourOf);
    const crestAt = (px: number): number => towers.reduce((row, [middle, top, half, blunt]) => {
        const out = Math.abs(px - middle) / half;
        return Math.min(row, top + 22 * out ** blunt + 58 * smooth(0.9, 2.4, out) + 60 * smooth(2.2, 4, out));
    }, 188) + 17 * lumps(px / 12, 1.5, 3) + 12 * lumps(px / 4.6, 4.5, 3);
    formed(toys.loose, "clay", 400, 12, (across, down) => {
        const px = -120 + across * 2160;
        const row = crestAt(px) + (226 - crestAt(px)) * down;
        const { x, y, z } = place.on(px, row, 11360 - 200 * down ** 1.6 - 420 * lumps(px / 17, down * 1.4, 5) - 200 * lumps(px / 6, down * 2.4, 9) * (1 - down));
        return [x, y, z];
    }, (across, down) => {
        const px = -120 + across * 2160;
        const rock = blend(rose, mauve, clamp(0.45 + 1.3 * lumps(px / 11, down * 3, 7), 0, 1));
        const isSnow = smooth(0.46, 0.66, down + 0.6 * lumps(px / 16, down * 5, 2)) + 0.9 * smooth(0.16, 0.3, lumps(px / 24, down * 9, 4)) + 0.5 * smooth(0.12, 0, down) * smooth(-0.1, 0.2, lumps(px / 30, 2, 8));
        return blend(blend(rock, snow, Math.min(1, isSnow)), haze, 0.16 + 0.5 * down);
    }, false);
};
const layVillage = (place: Place): void => {
    const { toys, random } = place;
    const set = (mould: Mould, px: number, row: number, size: number, away: number, tint = "#ffffff", other = tint, turn = 0): void => {
        const spot = place.on(px, row, 10420 - (row - 236) * 9);
        toys.put(mould, spot.x, spot.y, { z: spot.z, size: size * spot.grown, tint: place.tone(tint, away), other: place.tone(other, away), turn });
    };
    place.range([[-160, 236], [400, 222], [620, 196], [800, 212], [960, 202], [1120, 212], [1330, 188], [1480, 204], [1700, 186], [2080, 212]], 10900, { colour: place.tone("#5f88a8", 16000), snow: place.tone("#c2d2ea", 16000), line: 0.72, soft: 16, rough: 0.9, kind: "clay" });
    place.range([[-160, 258], [700, 250], [900, 236], [1040, 242], [1180, 236], [1360, 230], [1560, 218], [2080, 234]], 10500, { colour: "#b9cbe6", rough: 0.4, soft: 20, kind: "cotton" });
    set(onionChurch(), 1232, 276, 0.6, 14000);
    for (const [at, [px, row, size]] of ([[1128, 268, 0.46], [1172, 280, 0.52], [1292, 285, 0.52], [1346, 272, 0.44], [1402, 266, 0.42], [1190, 258, 0.38], [1300, 257, 0.36], [1444, 253, 0.36], [1262, 297, 0.54], [1382, 290, 0.5]] as const).entries()) set(chalet(at % 5), px, row, size, 14000, of(["#a8663f", "#e6cfa4", "#c08a55", "#d8b98c"], at * 3), of(["#7d4a3c", "#93503f", "#6a4a40"], at), random() - 0.5);
    for (let tree = 0; tree < 90; tree++) {
        const [px, row] = [1070 + random() * 480, 240 + random() * 46];
        if (Math.abs(px - 1236) > 36 || row < 250) set(conifer(tree % 2), px, row, 0.15 + 0.1 * random(), 20000, of(needles, tree), undefined, random() * 6);
    }
};

const layWoods = (place: Place): void => {
    const { toys, random } = place;
    for (let tree = 0; tree < 260; tree++) {
        const isLeft = random() < 0.56;
        const scale = ends + 0.002 + 0.012 * random();
        const out = (isLeft ? 2300 : 2700) + random() * 5300;
        const x = isLeft ? -out : 1920 + out;
        const px = 960 + (x - 960) * scale;
        if (px < -30 || px > 1950 || lumps(out / 700, scale * 30, isLeft ? 4 : 9) < -0.12) continue;
        const spot = spotAt(place, x, scale);
        const look = tree % 3 === 2 ? tree * 3 : tree;
        toys.put(look % 3 ? conifer(look % 2) : pine(tree % 5, true), spot.x, spot.y, { z: spot.z - 6, size: (look % 3 ? 2.1 : 2.7) * (0.8 + 0.6 * random()) * scale * spot.grown, turn: random() * 6, tint: place.tone(of(needles, tree), awayAt(scale)) });
    }
};

const laySlope = (place: Place): void => {
    layTowers(place);
    layVillage(place);
    laySnow(place);
    layWoods(place);
};

interface Stood extends Wanted {
    casts?: readonly (readonly [aside: number, tall: number])[];
}
const stood = (key: string, wide: number, tall: number, build: Build, under = 34, casts?: Stood["casts"]): Stood => ({ key: `slalom ${key}`, box: [wide, tall, tall / 2 - under], floats: true, build: standing(build, 0.16), casts });
const grove = (variant: number, count: number, wide: number, least: number, most: number): Stood => {
    const random = seeded(variant * 37 + 5);
    const trees = Array.from({ length: count }, (_, tree): Vec => {
        const share = (tree + 0.5) / count;
        return [(share - 0.5) * 2 * wide + between(random, -14, 14), between(random, -78, 10), between(random, least, most) * (0.7 + 0.3 * Math.sin(share * Math.PI))];
    });
    const [aside, size] = [(random() - 0.5) * wide, 0.9 + 0.7 * random()];
    return stood(`grove ${variant}`, wide * 2 + 270, most + 110, (toys) => {
        onSnow(toys, wide + 100, 165, 24);
        for (const [tree, [x, y, tall]] of trees.entries()) plant(toys, x, y, tall, variant * 5 + tree * (variant % 2 ? 2 : 1));
        toys.put(snowRock(variant), aside, 62, { size, tint: "#8d93a3", turn: variant });
    }, 34, trees.map(([x, , tall]) => [x, tall]));
};
const fir = (variant: number): Stood => stood(`fir ${variant}`, 280, [350, 260, 420, 310][variant] + 60, (toys) => {
    onSnow(toys, 124, 104, 15);
    plant(toys, 0, 0, [320, 240, 370, 280][variant], [0, 1, 2, 5][variant]);
    if (variant % 2) plant(toys, 56, 14, 110, variant);
    else heap(toys.loose, -50, 66, 6, 28, 13, variant);
}, 34, [[0, [320, 240, 370, 280][variant]]]);
const rock = (variant: number): Wanted => stood(`rock ${variant}`, 240, 140, (toys) => {
    onSnow(toys, 98, 66, 8);
    toys.put(snowRock(variant * 2), -14, 0, { z: 18, size: 1.5, tint: "#8d93a3", turn: variant });
    toys.put(snowRock(variant + 1), 56, 12, { z: 13, size: 0.8, tint: "#7f8798" });
}, 34, [[-14, 90]]);

const hut = stood("malga", 760, 470, malga, 34, [[-250, 330], [-176, 400], [0, 250], [214, 390], [280, 270]]);
const lodge = stood("lodge", 700, 420, sunTerrace, 34, [[-262, 300], [-60, 260], [60, 260], [246, 360]]);
const barn = stood("barn", 640, 410, (toys) => {
    onSnow(toys, 250, 120, 14);
    for (const [x, y, tall, look] of [[-190, -60, 260, 1], [196, -70, 300, 2], [150, -96, 250, 0]]) plant(toys, x, y, tall, look);
    toys.put(sawmill(), 0, 0, { size: 2.9, turn: -0.12 });
}, 34, [[-190, 260], [0, 230], [196, 300]]);
const herd = stood("herd", 430, 300, (toys) => {
    onSnow(toys, 190, 90, 12);
    toys.put(deer(0), -66, 0, { size: 2.3, turn: 0.4 });
    toys.put(deer(0, true), 62, 26, { size: 2.1, turn: 2.7 });
    toys.put(deer(0, true), -10, -40, { size: 1.6, turn: -0.5 });
    plant(toys, 132, -50, 210, 2);
});

const fans = (variant: number): Wanted => stood(`fans ${variant}`, 270, 240, skiFans(variant), 26);
const barrier = stood("barrier", 480, 110, snowPads);
const school = stood("school", 700, 190, skiSchool);
const plough = stood("groomer", 390, 320, (toys) => {
    onSnow(toys, 160, 80, 10);
    toys.put(snowGroomer(), 0, 0, { size: 2, turn: 1.02 });
    for (const [x, y, wide] of [[40, 116, 44], [-34, 112, 34], [92, 88, 30]]) heap(toys.loose, x, y, 6, wide, 20, x);
}, 48);

const dog = stood("bernard", 190, 210, (toys) => {
    onSnow(toys, 80, 40, 8);
    toys.put(saintBernard(), 0, 0, { size: 1.9, turn: -0.2 });
});

const camera = stood("camera", 230, 190, skiPhotographer, 34, [[0, 130]]);
const straw = stood("bales", 260, 210, (toys) => {
    onSnow(toys, 110, 50, 8);
    for (const [x, y, z, look] of [[-50, 0, 2, 0], [44, 8, 2, 1], [-6, 0, 36, 2]]) toys.put(bale(look), x, y, { z, size: 1.6, turn: 0.1 * look - 0.1 });
    heap(toys.loose, -8, 0, 74, 34, 8, 2);
    heap(toys.loose, 74, 10, 40, 22, 6, 4);
}, 34, [[-20, 120]]);
const snowmen = (variant: number): Wanted => stood(`snowman ${variant}`, 200, 220, (toys) => {
    onSnow(toys, 84, 44, 8);
    toys.put(snowMan(variant), 0, 0, { size: 1.8, turn: 0.1 });
}, 34, [[0, 150]]);
const rest = stood("rest", 210, 230, (toys) => {
    onSnow(toys, 90, 44, 8);
    toys.put(skis(0), -24, 0, { size: 1.7 });
    toys.put(skis(1), 40, 14, { size: 1.6 });
}, 34, [[-24, 110], [40, 110]]);
const sled = stood("sled", 250, 160, (toys) => {
    onSnow(toys, 104, 48, 8);
    toys.put(sledge(0), 0, 0, { size: 1.8, turn: -0.3 });
});

const tower = stood("tower", 230, 560, liftTower, 24);
const chair = (kind: number): Wanted => stood(`chair ${kind}`, 140, 210, liftChair(kind), 184);

const tones = { next: "#2563cf", good: "#1f9a55", miss: "#cf4038" };
type Tone = keyof typeof tones;
const waves = 6;
const panel = (tone: Tone, swings: boolean, side: 1 | -1, wave: number): Wanted => ({
    key: `slalom panel ${tone} ${swings} ${side} ${wave}`,
    box: [100, 186, 66, side * 31],
    floats: true,
    build: standing(({ loose }) => {
        const cloth = (from: number, to: number, top: number, low: number, out: number, colour: string, reachOf = (_: number): number => 1): void => loose.sheet(skin("cloth", colour), 15, 8, (across, down) => {
            const x = from + (to - from) * (side > 0 ? across : 1 - across);
            const beat = Math.sin((wave / waves) * whole - x * 0.07) * Math.sin((x / 62) * Math.PI);
            const middle = (top + low) / 2;
            return [side * x, out + 6 * Math.sin((x / 62) * Math.PI) + 4 * beat, middle + (0.5 - down) * (top - low) * reachOf(x) + 2.4 * beat];
        });
        for (const x of [0, 62]) {
            loose.tube(skin("enamel", tones[tone]), [[side * x, 0, -4], [side * x, 0, 137]], 4.2, 12);
            loose.lathe(skin("clay", "#33333b"), side * x, 0, 5, eased([[0, 0], [5.6, 0], [5.6, 8], [0, 8]], 1), 12);
            loose.blob(fresh, side * x, 3, 0, 14, 10, 5, 0.24, x, 1.7, 16);
        }
        cloth(1, 61, 134, 68, 1, tones[tone]);
        if (swings) cloth(14, 50, 121, 81, 2.4, "#f1ece0", (x) => (50 - x) / 36);
        else cloth(9, 53, 109, 93, 2.4, "#f1ece0");
    }, 0.16),
});
const marked = (variant: number): Wanted => ({
    key: `slalom marked ${variant}`,
    box: [150, 226, 70],
    floats: true,
    build: standing((toys) => {
        const { loose } = toys;
        loose.within(spun(-0.17, 0), () => loose.lathe(skin("enamel", "#f0a02a"), 0, 0, -1, eased([[39, 0], [44, 0], [44, 3.4], [39, 3.4], [39, 0]], 1.2), 40));
        loose.lathe(skin("enamel", "#ef9a26"), 0, 0, 0, eased([[0, 0], [13, 0], [13, 34], [0, 34]], [0, 2, 4, 0]), 22);
        for (const z of [6, 20]) loose.lathe(skin("clay", "#2d2a33"), 0, 0, z, eased([[0, 0], [13.6, 0], [13.6, 7], [0, 7]], 0.8), 22);
        toys.put(pine([1, 2, 4][variant], false), 0, 0, { size: 1.86, z: 10, turn: variant * 2, tint: ["#9ad04a", "#86c645", "#a6d757"][variant] });
    }, 0.16),
});
const ski = flatToy("slalom ski", [24, 104], (mould) => {
    mould.slab(skin("enamel", "#2f3850"), [[[-5.4, 40], [-4.4, 10], [-5.2, -20], [-4.4, -32], [0, -42], [4.4, -32], [5.2, -20], [4.4, 10], [5.4, 40], [0, 42]]], 0, 3.6, 1.4);
    mould.slab(skin("enamel", "#d9a640"), [[[-1.4, 36], [-1.4, -31], [1.4, -31], [1.4, 36]]], 3.2, 1, 0.5);
});
const finish: Wanted = { key: "slalom finish", box: [2010, 550, 205], floats: true, build: standing(tubeArch, 0.16) };
const start = stood("start", 580, 420, (toys) => {
    onSnow(toys, 230, 120, 14);
    plant(toys, 176, -80, 330, 1);
    plant(toys, -168, -90, 290, 0);
    toys.put(cabin(false), 0, 0, { size: 1.2 });
    toys.loose.box(skin("painted", "#2f5f58"), 0, 104, 92, 190, 8, 60, 6);
    for (const x of [-84, 84]) toys.loose.box(skin("wood", "#7b5036"), x, 100, 0, 10, 8, 100, 2);
    heap(toys.loose, 0, 104, 152, 84, 7, 4);
});
const post: Wanted = stood("post", 40, 130, ({ loose }) => {
    for (const [at, colour] of ["#d8763a", "#ece6d8", "#d8763a", "#ece6d8", "#d8763a"].entries()) loose.tube(skin("enamel", colour), [[0, 0, at * 17 - 2], [0, 0, at * 17 + 15]], 3.4, 9);
    loose.blob(fresh, 0, 3, 0, 14, 10, 6, 0.24, 2, 1.7, 14);
}, 24);

const nears = [fir(0), rock(0), fir(2), snowmen(0), fir(1), straw, fir(3), rest, fir(0), rock(1), fir(2), camera, fir(1), sled, fir(3), snowmen(2), rock(2)];
const [pines, spruces, tall, few, wood] = [grove(0, 5, 150, 230, 360), grove(1, 4, 120, 200, 330), grove(2, 6, 190, 260, 420), grove(3, 3, 90, 180, 300), grove(4, 7, 230, 240, 380)];
const middles = [tall, pines, hut, spruces, wood, few, barn, pines, tall, herd, spruces, lodge, wood, few];
const fars = [wood, tall, pines, hut, wood, spruces, tall, barn, wood, pines, tall];
const guests = [{ every: 11000, first: 3300, x: -250, toy: dog }, { every: 14000, first: 8200, x: 2300, toy: school }, { every: 15500, first: 5600, x: -330, toy: plough }];
const crews = Array.from({ length: 5 }, (_, variant) => fans(variant));
const chairs = Array.from({ length: 5 }, (_, kind) => chair(kind));
const trunks = [0, 1, 2].map(marked);
const panels = Object.keys(tones).flatMap((tone) => [true, false].flatMap((swings) => sides.flatMap((side) => Array.from({ length: waves }, (_, wave) => panel(tone as Tone, swings, side, wave)))));
const panelAt = (tone: Tone, swings: boolean, side: 1 | -1, wave: number): Wanted => panels[(Object.keys(tones).indexOf(tone) * 4 + (swings ? 0 : 2) + (side < 0 ? 0 : 1)) * waves + wave];

const fine = { near: 1, side: 0.6, gate: 1.3 };
const readied = (context: Paint): void => {
    keepToys(context, [...new Set(nears), ...crews, barrier, dog, start, post], fine.near, true);
    keepToys(context, [...new Set([...middles, ...fars]), plough, school, tower, finish, ...chairs], fine.side, true);
    keepToys(context, [...panels, ...trunks], fine.gate, true);
    keepToys(context, [ski], 1, true);
};

const [seen, passed] = [4000, 250];
const lift = { x: -760, apart: 78, high: 454, towerEvery: 2300, chairEvery: 760, pace: 0.18 };
const fraction = (value: number): number => value - Math.floor(value);
const scaleAt = (at: number, time: number): number => 1 / (1 + (1.7 * (at - time)) / 1000);
const each = (from: number, every: number, time: number, place: (index: number, at: number) => void): void => {
    for (let index = Math.ceil((time - passed - from) / every); from + index * every - time <= seen; index++) place(index, from + index * every);
};
interface Relief {
    picture: OffscreenCanvas;
    wide: number;
    deep: number;
}
const relief = (wide: number, deep: number, heightAt: (x: number, y: number) => number): Relief => {
    const [columns, rows] = [wide / 2, deep / 2];
    const line = columns + 2;
    const heights = Float32Array.from({ length: line * (rows + 2) }, (_, at) => heightAt((at % line) * 2 - columns - 1, Math.floor(at / line) * 2 - rows - 1));
    const print = new OffscreenCanvas(columns, rows).getContext("2d")!;
    const image = print.createImageData(columns, rows);
    for (let at = 0; at < columns * rows; at++) {
        const spot = line + 1 + (at % columns) + Math.floor(at / columns) * line;
        const lit = 0.62 * (heights[spot + 1] - heights[spot - 1]) + 0.78 * (heights[spot + line] - heights[spot - line]);
        image.data.set([...(lit > 0 ? [255, 250, 241] : [84, 118, 192]), 255 * Math.min(lit > 0 ? 0.8 : 0.55, Math.abs(lit) * 0.3)], at * 4);
    }
    print.putImageData(image, 0, 0);
    return { picture: print.canvas, wide, deep };
};
const dome = (x: number, y: number, wide: number, deep: number): number => Math.max(0, 1 - (x / wide) ** 2 - (y / deep) ** 2) ** 1.6;
const reliefs = (): { [kind: string]: Relief[] } => ({
    bump: [0, 1, 2, 3].map((look) => relief(280, 100, (x, y) => 17 * dome(x + 18 * lumps(y / 20, look, 1), y + 14 * lumps(x / 40, look, 2), 118, 36) + (look % 2 ? 11 * dome(x - 78, y - 16, 54, 22) : 0) + 2.4 * lumps(x / 13, y / 6, look) * dome(x, y, 138, 48))),
    roll: [0, 1, 2].map((look) => relief(720, 60, (x, y) => 9 * Math.exp(-(((y + 26 * lumps(x / 150, look * 3, 1)) / 9) ** 2)) * (1 - (x / 360) ** 2) * (0.75 + lumps(x / 44, look, 5)))),
    clod: [0, 1, 2].map((look) => relief(200, 60, (x, y) => Array.from({ length: 9 }, (_, piece) => 6 * dome(x - 170 * (luck(piece, look) - 0.5), y - 44 * (luck(piece, look + 9) - 0.5), 5 + 9 * luck(piece, look + 4), 3 + 4 * luck(piece, look + 4))).reduce((most, high) => Math.max(most, high), 0))),
});
let kept: ReturnType<typeof reliefs> | undefined;
export const drawGround = (context: Paint, from: number, time: number, isFlat = false): void => {
    if (typeof OffscreenCanvas === "undefined") return;
    kept ??= reliefs();
    const strength = context.globalAlpha;
    for (const [kind, every, first, span, near, size, strong] of [["roll", 170, 700, 520, 0.15, 2.7, 0.6], ["roll", 330, 260, 1400, 0.2, 1, 1], ["bump", 58, -760, 3440, 0.14, 1, 1], ["clod", 62, -420, 2760, 0.26, 1, 1]] as const)
        each(from, every, time, (index, at) => {
            const scale = scaleAt(at, time);
            if (scale < near) return;
            const x = first + span * fraction(index * 0.618 + 0.2 * luck(index, every));
            const { picture, wide, deep } = of(kept![kind], index);
            const [atX, half, tall] = [960 + (x - 960) * scale, (wide / 2) * scale * size, deep * scale * scale * size];
            if (atX + half < 0 || atX - half > 1920) return;
            context.globalAlpha = strength * strong * smooth(near, near + 0.16, scale) * (!isFlat ? clearOf(scale, 1) : x < 0 || x > 1920 ? 0.3 : 1);
            context.drawImage(picture, atX - half, eye + (high - (isFlat ? 0 : landAt(x))) * scale - tall / 2, half * 2, tall);
        });
    context.globalAlpha = strength;
};
const drawGlitter = (context: Paint, from: number, time: number, now: number): void => {
    context.fillStyle = "#fff6e2";
    context.beginPath();
    each(from, 46, time, (index, at) => {
        const [scale, shine] = [scaleAt(at, time), Math.sin(now / 260 + index * 2.4)];
        if (shine < 0.2 || scale < 0.2) return;
        const home = -900 + 3720 * fraction(index * 0.618 + 0.2 * luck(index, 4));
        const [x, y, reach] = [960 + (home - 960) * scale, eye + (high - landAt(home)) * scale, (1.4 + 5 * scale) * shine];
        for (let point = 0; point < 8; point++) {
            const [turn, out] = [(point / 8) * whole, point % 2 ? reach * 0.28 : reach];
            if (point) context.lineTo(x + Math.cos(turn) * out, y + Math.sin(turn) * out);
            else context.moveTo(x + out, y);
        }
    });
    context.fill();
};
const groove = "92, 124, 188";
const softFrom = 1200;
const cast = (context: Paint, x: number, ahead: number, tall: number, wide: number, pass: number): void => {
    const steps = 11;
    const rim = pass && (pass - 2.5) * Math.min(6, wide / 5) * smooth(softFrom, 500, ahead);
    const spot = (step: number, side: number): Flat => {
        const share = step / steps;
        const [along, half] = [(tall * 2.4 + rim * 2) * share, side * Math.max(0, wide * (step ? (1.06 - share) * (step % 2 ? 1 : 0.68) : 0.16) + rim * (0.4 + share))];
        const atX = x + along * 0.62 + half * 0.78;
        const scale = 1 / (1 + (1.7 * Math.max(-420, ahead - (along * 0.78 - half * 0.62) / 4.42)) / 1000);
        return [960 + (atX - 960) * scale, eye + (high - landAt(atX)) * scale];
    };
    const line = Array.from({ length: steps * 2 + 2 }, (_, at) => (at <= steps ? spot(at, -1) : spot(steps * 2 + 1 - at, 1)));
    const middle = (at: number): Flat => [(line[at][0] + line.at(at - 1)![0]) / 2, (line[at][1] + line.at(at - 1)![1]) / 2];
    context.moveTo(...middle(0));
    for (const at of line.keys()) context.quadraticCurveTo(...line[at], ...middle((at + 1) % line.length));
};
const drawTracks = (context: Paint, time: number): void => {
    for (const [track, [home, sway, pace]] of ([[420, 150, 900], [860, 250, 1150], [1290, 190, 780], [1580, 110, 1000]] as const).entries()) for (const rim of [1, 0]) {
        context.fillStyle = rim ? misty(context, "255, 250, 242", 0.42) : misty(context, groove, 0.36);
        for (const ski of sides) {
            const [left, right]: Flat[][] = [[], []];
            for (let step = 0; step <= 30; step++) {
                const ahead = -0.25 + 3.4 * (step / 30) ** 1.8;
                const at = time + ahead * 1000;
                const scale = 1 / (1 + 1.7 * ahead);
                const x = home + sway * Math.sin(at / pace + track) + sway * 0.4 * Math.sin(at / (pace * 0.37) + track * 2) + ski * 13;
                const wide = (4.6 + 2.6 * Math.abs(Math.cos(at / pace + track))) * (1 - 0.7 * step / 30);
                left.push([960 + (x - wide - 960 + rim * 3) * scale, eye + high * scale + rim * 2 * scale]);
                right.push([960 + (x + wide - 960 + rim * 3) * scale, eye + high * scale + rim * 2 * scale]);
            }
            context.beginPath();
            for (const [x, y] of [...left, ...right.toReversed()]) context.lineTo(x, y);
            context.fill();
        }
    }
};

const drawNet = (context: Paint, side: number, from: number, time: number): void => {
    const x = side < 0 ? -48 : 1968;
    const posts = [0, 1, 2, 3, 4, 5].map((at) => {
        const scale = 1 / (1 + 1.7 * Math.max(-passed / 1000, (from + at * 180 - time) / 1000));
        return { x: 960 + (x - 960) * scale, y: eye + (high - 20) * scale, scale };
    });
    const line = (up: number): void => {
        context.beginPath();
        for (const post of posts) context.lineTo(post.x, post.y - up * post.scale);
        context.stroke();
    };
    context.fillStyle = misty(context, "214, 104, 52", 0.38, 0.82);
    context.beginPath();
    for (const post of posts) context.lineTo(post.x, post.y - 6 * post.scale);
    for (const post of posts.toReversed()) context.lineTo(post.x, post.y - 76 * post.scale);
    context.fill();
    context.strokeStyle = misty(context, "196, 84, 40", 0.75, 0.82);
    context.lineWidth = Math.max(1, 3 * posts[2].scale);
    for (const up of [6, 23, 41, 58, 76]) line(up);
    const strength = context.globalAlpha;
    for (const { x: atX, y, scale } of posts) {
        context.globalAlpha = strength * clearOf(scale);
        drawToy(context, post.key, atX, y, post.box, post.build, { finer: fine.near, steady: true, floats: true, size: scale });
    }
};

interface Slope {
    course: Course;
    gateAt: (gate: Course["gates"][number], now: number) => number;
    goAt: number;
    time: number;
    now: number;
    runs: string | undefined;
}
const drawAll = (context: Paint, { course: { gates, trees }, gateAt, goAt, time, now, runs }: Slope): void => {
    const things: { at: number; draw: () => void }[] = [];
    const strength = context.globalAlpha;
    const add = (at: number, x: number, draw: (atX: number, y: number, scale: number) => void, most = 0.82, stays = passed): void => {
        if (at - time > seen || time - at >= stays) return;
        const scale = scaleAt(at, time);
        things.push({ at, draw: () => {
            context.globalAlpha = strength * smooth(seen, seen - 450, at - time) * clearOf(scale, most);
            draw(960 + (x - 960) * scale, eye + (high - landAt(x)) * scale, scale);
        } });
    };
    const shades: [x: number, ahead: number, tall: number, wide: number][] = [];
    const shade = (at: number, x: number, tall: number, wide: number): void => {
        const scale = scaleAt(at, time);
        if (at - time < 2600 && time - at < passed && (x + tall * 1.5 + wide - 960) * scale > -960 && (x - wide - 960) * scale < 960) shades.push([x, at - time, tall, wide]);
    };
    const darken = ({ casts }: Stood, at: number, x: number, size: number, isTurned: boolean): void => {
        for (const [aside, tall] of casts ?? []) shade(at, x + (isTurned ? -aside : aside) * size, tall * size, tall * size * 0.34);
    };
    const show = ({ key, box, build }: Wanted, x: number, y: number, size: number, finer: number, isTurned = false): void => {
        if (x + box[0] * size * 0.6 < 0 || x - box[0] * size * 0.6 > 1920) return;
        if (!isTurned) return void drawToy(context, key, x, y, box, build, { finer, steady: true, floats: true, size });
        context.save();
        context.translate(x, y);
        context.scale(-1, 1);
        drawToy(context, key, 0, 0, box, build, { finer, steady: true, floats: true, size });
        context.restore();
    };
    const word = (text: string, x: number, y: number, size: number): void => {
        context.save();
        context.translate(x, y);
        context.scale(size, size);
        drawText(context, text, 0, 0, { size: sizes.display, weight: 700, align: "center" });
        context.restore();
    };

    readied(context);
    drawGround(context, goAt, time);
    drawTracks(context, time);
    if (!focus.weather) drawGlitter(context, goAt, time, now);

    const fanned = gates.flatMap((gate, index) => (index % 5 === 1 ? [{ at: gate.at, side: gate.x < 960 ? -1 : 1, index }] : []));
    const isBusy = (side: number, at: number, room: number): boolean => fanned.some((crowd) => crowd.side === side && Math.abs(crowd.at - at) < room) || (side > 0 && Math.abs(at - goAt - 450) < 500) || guests.some(({ every, first, x }) => Math.sign(x) === side && Math.abs(((((at - goAt - first) % every) + every * 1.5) % every) - every / 2) < room);
    for (const side of sides) {
        const edge = side < 0 ? 0 : 1920;
        each(goAt + side * 70, 300, time, (index, at) => {
            if (isBusy(side, at, 330)) return;
            const [toy, home, size, isTurned] = [of(nears, index * 2 + (side < 0 ? 0 : 9)), edge + side * (175 + 240 * luck(index * 2 + side, 1)), 0.85 + 0.3 * luck(index, side + 4), luck(index, side + 7) < 0.5];
            darken(toy, at, home, size, isTurned);
            add(at, home, (x, y, scale) => show(toy, x, y, scale * size, fine.near, isTurned));
        });
        each(goAt + side * 90, 330, time, (index, at) => {
            const [toy, home, own, isTurned] = [of(middles, index + (side < 0 ? 0 : 6)), edge + side * (690 + 900 * luck(index * 2 + side, 2)), 0.85 + 0.35 * luck(index, side + 5), luck(index, side + 8) < 0.5];
            darken(toy, at, home, own, isTurned);
            add(at, home, (x, y, scale) => {
                const size = scale * own;
                show(toy, x, y, size, fine.side, isTurned);
                if (toy === hut) drawPlume(context, steam, x + (isTurned ? -45 : 45) * size, y - 246 * size, now + index * 700, 1.3 * size, { strong: 0.9 });
            });
        });
        each(goAt + side * 40, 110, time, (index, at) => {
            const [toy, home, size, isTurned] = [of(fars, index * 3 + (side < 0 ? 0 : 5)), edge + side * (1700 + 4600 * fraction(index * 0.618 + luck(index, side + 3) * 0.2)), 0.8 + 0.4 * luck(index, side + 6), index % 2 === 0];
            darken(toy, at, home, size, isTurned);
            add(at, home, (x, y, scale) => show(toy, x, y, scale * size, fine.side, isTurned));
        });
        each(goAt + side * 500 + 400, 1900, time, (index, at) => {
            if (luck(index, side + 9) < 0.5 || isBusy(side, at + 450, 900)) return;
            things.push({ at: at + 450, draw: () => {
                context.globalAlpha = strength * smooth(seen, seen - 600, at + 900 - time);
                drawNet(context, side, at, time);
            } });
        });
    }
    for (const { at, x } of trees) shade(at, x, 190, 46);
    for (const gate of gates) for (const side of sides) for (const out of [0, 62]) shade(gate.at, gateAt(gate, time) + side * (gate.gap / 2 + out), 137, 7);
    const strong = focus.weather ? 0.09 : 0.3;
    for (const pass of [0, 1, 2, 3, 4]) {
        context.fillStyle = misty(context, "74, 108, 188", pass ? 1 - (1 - strong) ** 0.25 : strong);
        context.beginPath();
        for (const [x, ahead, tall, wide] of shades) if (ahead < softFrom === pass > 0) cast(context, x, ahead, tall, wide, pass);
        context.fill();
    }
    for (const { at, side, index } of fanned) add(at + 30, side < 0 ? -262 : 2182, (x, y, scale) => {
        for (const [place, [aside, back]] of ([[-118, 14], [112, 16], [-12, 6], [170, 0], [-172, 0]] as const).entries()) show(crews[(index + place) % crews.length], x + aside * scale, y - (back + 14 * Math.abs(Math.sin(now / 190 + place * 1.7 + index))) * scale, scale * 0.94, fine.near, place % 2 === 1);
        show(barrier, x, y + 8 * scale, scale, fine.near);
    });
    for (const { every, first, x: home, toy } of guests) each(goAt + first, every, time, (_, at) => add(at, home, (x, y, scale) => show(toy, x, y, scale, toy === dog ? fine.near : fine.side)));
    each(goAt + lift.towerEvery / 2, lift.towerEvery, time, (_, at) => add(at, lift.x, (x, y, scale) => show(tower, x, y, scale, fine.side)));
    const cableAt = (side: number, scale: number): Flat => [960 + (lift.x + side * lift.apart - 960) * scale, eye + (high - landAt(lift.x) - lift.high) * scale];
    context.lineWidth = 2;
    for (const side of sides) {
        const [from, to] = [cableAt(side, ends), cableAt(side, 0.6)];
        const cable = context.createLinearGradient(...from, ...to);
        for (const at of [0, 0.12, 0.4, 0.6, 0.8, 1]) cable.addColorStop(at, `rgba(70, 82, 108, ${at && 0.8 * clearOf(ends + (0.6 - ends) * at)})`);
        context.strokeStyle = cable;
        context.beginPath();
        context.moveTo(...from);
        context.lineTo(...to);
        context.stroke();
        each(goAt + side * now * lift.pace, lift.chairEvery, time, (index, at) => {
            if (time - at >= passed) return;
            const scale = scaleAt(at, time);
            things.push({ at: at - 1, draw: () => {
                context.globalAlpha = strength * smooth(seen, seen - 450, at - time) * clearOf(scale);
                context.save();
                context.translate(...cableAt(side, scale));
                context.rotate(Math.sin(now / 700 + index) * 0.05);
                show(side > 0 ? chairs[4] : of(chairs, (luck(index, 11) * 40) % 5), 0, 0, scale, fine.side);
                context.restore();
            } });
        });
    }
    add(goAt + 450, 2140, (x, y, scale) => {
        show(start, x, y, scale, fine.near);
        word("Start", x, y - 105 * scale, scale * 0.86);
    });
    add(gates[gates.length - 1].at + 1, 960, (x, y, scale) => {
        show(finish, x, y, scale, fine.side);
        word("Finish", x, y - 356 * scale, scale * 1.1);
    }, 0.4, 400);
    for (const [index, gate] of gates.entries()) add(gate.at, gateAt(gate, time), (x, y, scale) => {
        const [tone, half]: [Tone, number] = [runs?.[index] === "1" ? "good" : runs?.[index] === "0" ? "miss" : "next", (gate.gap / 2) * scale];
        context.fillStyle = `${tones[tone]}90`;
        context.beginPath();
        context.roundRect(x - half, y - 5 * scale, half * 2, 10 * scale, 5 * scale);
        context.fill();
        for (const side of sides) show(panelAt(tone, gate.swing !== 0, side, Math.floor(now / 110 + index * 2 + side) % waves), x + side * half, y, scale, fine.gate);
    }, 0.4);
    for (const [index, tree] of trees.entries()) add(tree.at, tree.x, (x, y, scale) => show(trunks[index % 3], x, y, scale, fine.gate), 0.4);
    for (const thing of things.sort((one, other) => other.at - one.at)) thing.draw();
    context.globalAlpha = strength;
};

export const drawSlope = (context: Paint, slope: Slope): boolean => {
    if (!morning.layer(context, "slalom", "slope", laySlope, undefined, true)) return false;
    inMood(morning.mood, () => drawAll(context, slope));
    return true;
};

export const drawRunner = (context: Paint, x: number, y: number, lean: number, ruts: readonly (readonly Flat[])[]): boolean => {
    for (const [tone, aside] of [["rgba(255, 250, 242, 0.6)", 3], [`rgba(${groove}, 0.36)`, 0]] as const) {
        context.strokeStyle = tone;
        context.lineWidth = 7;
        context.beginPath();
        for (const rut of ruts) for (const [mark, [atX, atY]] of rut.entries()) {
            if (mark) context.lineTo(atX + aside, atY);
            else context.moveTo(atX + aside, atY);
        }
        context.stroke();
    }
    let isDrawn = true;
    inMood(morning.mood, () => {
        for (const side of sides) isDrawn = showToy(context, ski, x + side * 9.5 + lean * 5, y - 10, { turn: lean * 0.57 }) && isDrawn;
    });
    return isDrawn;
};

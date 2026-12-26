import { clamp, mix } from "../../Geometry.ts";
import type { Cave } from "../../MiniGames/CaveFlight.ts";
import { quality } from "../../Quality.ts";
import { beam } from "../../Scenery.ts";
import { alpha, drawGlow } from "../../Theme.ts";
import type { CaveRock, GemLook } from "../CaveLand.ts";
import { added, airBubbles, amethyst, ammonite, badger, buriedStones, caveLoop, clipped, dice, earthSpike, earthworm, facetRod, farBurrow, frozenFind, frozenFish, fused, gemCluster, gemSpike, geode, grainAt, iceAt, iceBlock, iceCrack, iceGlaze, iceSpike, laidIn, lanternBeam, lavaChamber, lowered, minerDoor, moleHole, nuggets, nutStore, oldBone, oldLantern, pebbled, pickaxe, potatoes, rabbitHole, rockFace, rootlet, roseQuartz, roundWindow, slateAt, sleepingBats, soilAt, stoneTones, timbered, tones, turf, waved } from "../CaveLand.ts";
import { clay } from "../Clay.ts";
import { cart } from "../DesertLand.ts";
import type { Diorama } from "../Diorama.ts";
import { flatToy, showToy } from "../Front.ts";
import { armchair, cup, lamp } from "../Indoors.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { mushroom } from "../Models.ts";
import type { Flat, Frame, Kind, Skin, Vec } from "../Mould.ts";
import { lumps, Mould, moved, placed, sized, spun } from "../Mould.ts";
import { iron, whole } from "../Props.ts";
import { drawPoof } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { hasToys, inMood, isKept, keepToys, layAhead, stillOf } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
type Edges = (cave: Cave, x: number, spikes?: Cave["spikes"]) => [top: number, bottom: number];
interface Flight {
    round: number;
    cave: Cave;
    next?: Cave | null;
    left: number;
    now: number;
    exit: number;
    edges: Edges;
}
type Side = -1 | 1;
type Put = (model: Mould, frame: Frame, tint?: string, other?: string) => void;
interface Find {
    reach: number;
    high: number;
    build: (mould: Mould, put: Put) => void;
    pit?: readonly [reach: number, depth: number, soft?: number, squeeze?: number];
    glow?: readonly [tone: string, reach: number, power: number];
}
interface Thing extends Find {
    x: number;
    y: number;
    grown: number;
}
type Maker = (seed: number, side: Side, room: number) => Find;
type Part = readonly [make: Maker, across: number, deep: number, grown?: number];
interface Rock {
    kind: Kind;
    lip: Flat;
    eases?: number;
    at: CaveRock;
}
interface Look {
    mood: Partial<Mood>;
    rim: string;
    air: string;
    rock: Rock;
    wall: readonly [near: string, far: string];
    spike: (mould: Mould, side: Side, x: number, tip: number, long: number) => void;
}

const [step, over, more] = [352, 64, 2];
const [first, last] = [-2, 28];
const back = 46;

const [blue, abyss, molten] = tones("#3f93cc", "#1d5796", "#ff7a26");
const ember: GemLook = { deep: "#9a2c0e", mid: "#ef6a22", light: "#ffd08a", glow: 0.3 };
const garnet: GemLook = { deep: "#6d1024", mid: "#c9283c", light: "#ff9a86", glow: 0.2 };
const basaltAt: CaveRock = (x, y, deep, isLoop) => {
    const [up, tone] = slateAt(x + 720, y, deep, isLoop);
    const grey = (tone[0] + tone[1] + tone[2]) / 3;
    const vein = isLoop ? 0 : (1 - smooth(0.01, 0.045, Math.abs(lumps(x / 120, y / 96, 21)))) * smooth(34, 90, deep);
    return [up - 6 * vein, blend([grey * 1.02, grey * 0.72, grey * 0.7], molten, vein)];
};
const looks: readonly Look[] = [
    { mood: { tint: [0.96, 0.88, 1.08], dome: [0.34, 0.33, 0.46], front: 2.4, exposure: 1.02, contrast: 1.1, richness: 1.08 }, rim: "#d9c2ff", air: "#2b2358", rock: { kind: "stone", lip: [15, 13], at: slateAt }, wall: ["#2f2758", "#241d49"], spike: gemSpike(["#6a2fb0", "#a55cf0", "#e2b4ff"], 0.16) },
    { mood: { tint: [1.08, 0.95, 0.82], dome: [0.4, 0.38, 0.38], front: 2.4, exposure: 1.04, contrast: 1.08, richness: 1.06 }, rim: "#ffd89a", air: "#1d2f30", rock: { kind: "clay", lip: [17, 14], at: soilAt }, wall: ["#3a261c", "#20292a"], spike: earthSpike },
    { mood: { tint: [0.86, 0.98, 1.1], dome: [0.42, 0.48, 0.58], front: 2, exposure: 1.02, contrast: 1.08, richness: 1.08 }, rim: "#d9f7fc", air: "#123560", rock: { kind: "enamel", lip: [20, 16], eases: 3, at: iceAt }, wall: ["#174778", "#123560"], spike: iceSpike },
    { mood: { tint: [1.1, 0.9, 0.78], dome: [0.44, 0.32, 0.3], front: 2.4, exposure: 1.02, contrast: 1.1, richness: 1.1 }, rim: "#ffc08a", air: "#3a1512", rock: { kind: "stone", lip: [15, 13], at: basaltAt }, wall: ["#4a211c", "#331412"], spike: gemSpike(["#8c2a10", "#e2561e", "#ffc27a"], 0.3) },
];
const lookOf = (round: number): Look => looks[(round - 1) % looks.length];

const found = (reach: number, high: number, model: (mould: Mould, seed: number) => void, more: Partial<Find> = {}): Maker => (seed) => ({ reach, high, ...more, build: (mould) => model(mould, seed) });
const [candle, lit] = ["#ffb866", "#ffb45c"];
const violet = (isRose: boolean): string => (isRose ? "#e070d0" : "#a868f4");
const fiery = (isRed: boolean): string => (isRed ? "#ff5a48" : "#ff9a3c");
const gemsOf = (look: GemLook, other: GemLook, glowOf: (isOther: boolean) => string): Maker => (seed, side) => {
    const isOther = dice(seed, 5, 1) > 0.62;
    return { reach: 66, high: 64, glow: [glowOf(isOther), 122, 0.6], build: (mould) => gemCluster(mould, isOther ? other : look, 0, 0, 26, 64, (side < 0 ? Math.PI : 0) + (dice(seed, 7, 1) - 0.5) * 1.2, seed, 7 + (seed % 3)) };
};
const hollowOf = (look: GemLook, other: GemLook, glowOf: (isOther: boolean) => string): Maker => (seed) => {
    const isOther = dice(seed, 9, 1) > 0.5;
    return { reach: 46, high: 44, pit: [47, 8], glow: [glowOf(isOther), 92, 0.36], build: (mould) => mould.within(moved(0, 0, 20), () => geode(mould, isOther ? other : look, 0, 0, 46, seed)) };
};
const [gems, hollow] = [gemsOf(amethyst, roseQuartz, violet), hollowOf(amethyst, roseQuartz, violet)];
const [embers, oven] = [gemsOf(ember, garnet, fiery), hollowOf(ember, garnet, fiery)];
const chamber = found(74, 46, lavaChamber, { pit: [58, 30, 6, 1.5], glow: ["#ff8a2e", 190, 0.7] });
const lantern: Maker = (seed, side) => ({ reach: 84, high: 66, glow: [lit, 170, 0.66], build: (mould) => lanternBeam(mould, 132 + 40 * dice(seed, 2, 2), side, seed) });
const seam = found(122, 52, (mould, seed) => nuggets(mould, 0.7 * (dice(seed, 4, 4) - 0.5), seed));
const pick = found(58, 58, (mould, seed) => pickaxe(mould, dice(seed, 3, 3) * 1.4 - 0.7));
const door = found(96, 66, minerDoor, { pit: [55, 12, 6, 0.8], glow: [lit, 160, 0.56] });
const bats = found(74, 54, sleepingBats, { pit: [63, 42, 5, 1.32] });

const stones = found(62, 44, buriedStones);
const root: Maker = (seed, side, room) => ({ reach: 112, high: 56, build: (mould) => {
    const long = side < 0 ? Math.min(196, room + 44) : 150;
    rootlet(mould, side < 0 ? [0, long * -0.72, 22] : [-70, 0, 22], side < 0 ? Math.PI / 2 + (dice(seed, 1, 1) - 0.5) : (dice(seed, 1, 1) - 0.5) * 0.6, long, 8 + 4 * dice(seed, 2, 1), seed, seed % 2 ? "#7a5437" : "#8f6a48", 4);
} });
const shell = found(46, 44, (mould, seed) => mould.within(moved(0, 0, 9), () => ammonite(mould, 0, 0, 46, dice(seed, 3, 1) * whole, seed % 2 ? ["#d9c4a0", "#a98d68"] : ["#b9a4a0", "#8a7274"])), { pit: [44, -2] });
const worm = found(72, 34, earthworm);
const pantry = found(64, 54, nutStore, { pit: [53, 38], glow: [candle, 104, 0.34] });
const potato = found(64, 54, potatoes);
const bone = found(44, 38, (mould, seed) => oldBone(mould, dice(seed, 1, 6) * whole));
const teaset: Maker = () => ({ reach: 74, high: 46, build: (_, put) => {
    put(cup(6), laidIn(-16, 28, 20, 2.7, 0.12, 0.3, -0.26), "#6f9db0", "#e2c98f");
    put(cup(1), laidIn(46, 30, 18, 2.5, 0.2, -0.3, 0.4), "#d9c8a4", "#6f9db0");
} });
const burrow = found(90, 62, rabbitHole, { pit: [80, 38, 5, 1.4], glow: [candle, 130, 0.36] });
const molehole = found(78, 64, moleHole, { pit: [68, 38, 5, 1.16], glow: [candle, 116, 0.32] });
const parlourAt: Flat = [330, 112];
const parlour: Find = { reach: 112, high: 0, pit: [82, 34], glow: [candle, 210, 0.62], build: (mould, put) => {
    roundWindow(mould, 0, 0, 78);
    put(armchair(0), laidIn(10, 46, -14, 1.62, 0.12, Math.PI), "#6d4a30", "#5f7f52");
    put(lamp(2), laidIn(56, 44, -14, 1.24, 0.1), "#b98a4a", "#f2c777");
} };

const shoal = found(84, 58, frozenFish, { pit: [66, 17, 6, 1.36] });
const lost = (kind: number): Maker => found(70, 58, (mould, seed) => frozenFind(mould, seed, kind), { pit: [53, 17, 6, 1.05] });
const crack = found(74, 50, (mould, seed) => iceCrack(mould, [-50, -16, 25], dice(seed, 2, 7) * 0.7, 104, seed));
const star = found(76, 56, (mould, seed) => { for (let ray = 0; ray < 5; ray++) iceCrack(mould, [0, 0, 26], ray * 1.257 + 0.5 * dice(ray, seed, 8), 50 + 26 * dice(ray, seed, 9), seed + ray, 1); });
const bubbles = found(60, 54, (mould, seed) => { for (const lane of [-26, 2, 27]) airBubbles(mould, lane, 40 + 14 * dice(lane, seed, 3), 5 + ((seed + lane + 30) % 4), seed + lane); });

const scenes: readonly (readonly (readonly Part[])[])[] = [
    [
        [[lantern, 84, 96], [pick, 214, 118], [gems, 306, 80, 0.7]],
        [[hollow, 96, 128, 1.6], [gems, 222, 84, 0.76], [gems, -16, 220, 0.6]],
        [[seam, 120, 120], [gems, 26, 74, 0.8], [hollow, 262, 104, 0.8]],
        [[bats, 76, 112], [gems, 204, 86, 1.05], [gems, 278, 74, 0.66]],
        [[door, 90, 112], [gems, 230, 78, 0.72], [hollow, 258, 190, 0.74]],
        [[gems, 0, 70, 0.72], [gems, 84, 104, 1.34], [gems, 180, 70, 0.94], [seam, 90, 232]],
        [[lantern, 90, 100, 0.9], [seam, 206, 206], [gems, 250, 84, 0.86]],
        [[hollow, 0, 84, 0.78], [hollow, 96, 120, 1.12], [hollow, 28, 188, 0.6], [gems, 224, 96, 1.2]],
    ],
    [
        [[potato, 0, 92], [potato, 116, 124, 0.8], [worm, 62, 206], [stones, 226, 88, 0.7]],
        [[shell, 50, 122, 1.6], [shell, 158, 82, 0.72], [bone, 178, 172]],
        [[pantry, 74, 112], [root, 214, 100], [stones, 300, 196, 0.9]],
        [[stones, 30, 96, 1.25], [stones, 150, 172, 0.8], [worm, 202, 70]],
        [[burrow, 90, 124], [bone, 226, 84, 0.86], [stones, 262, 176, 0.7]],
        [[root, 60, 100], [shell, 184, 116], [worm, 274, 186, 0.9]],
        [[molehole, 82, 124], [stones, 208, 86, 0.8], [potato, 300, 150, 0.9]],
        [[teaset, 70, 112], [root, 230, 96], [stones, 184, 206, 0.76]],
    ],
    [
        [[lost(0), 70, 112, 1.06], [bubbles, 176, 120], [crack, 268, 84]],
        [[shoal, 92, 118, 1.3], [star, 246, 100]],
        [[crack, 60, 84, 1.2], [bubbles, 170, 140], [lost(1), 268, 116, 0.94]],
        [[star, 60, 108, 1.3], [lost(5), 214, 128, 1.02]],
        [[lost(3), 78, 120, 1.2], [crack, 218, 92, 0.8], [bubbles, 256, 178]],
        [[shoal, 80, 108, 0.86], [shoal, 206, 154, 0.7], [bubbles, 134, 214]],
        [[crack, 60, 90], [lost(2), 192, 118, 1.06], [star, 312, 96, 0.8]],
        [[lost(4), 66, 108, 0.94], [bubbles, 170, 96], [crack, 236, 160, 1.1]],
    ],
    [
        [[chamber, 82, 112], [embers, 214, 82, 0.76], [stones, 286, 150, 0.7]],
        [[embers, 0, 72, 0.74], [embers, 86, 104, 1.3], [oven, 196, 96, 0.9]],
        [[bats, 76, 112], [embers, 204, 86, 1.05], [oven, 268, 176, 0.7]],
        [[shell, 60, 120, 1.3], [embers, 190, 82, 0.8], [bone, 250, 164]],
        [[oven, 96, 128, 1.5], [embers, 226, 84, 0.8], [embers, -10, 214, 0.6]],
        [[chamber, 84, 116, 1.1], [oven, 232, 100, 0.76]],
        [[lantern, 90, 100, 0.9], [pick, 214, 118], [embers, 300, 82, 0.7]],
        [[stones, 40, 96, 1.1], [embers, 170, 90, 1.1], [chamber, 290, 150, 0.7]],
    ],
];
const thingsOf = (round: number, cave: Cave, edges: Edges): Thing[] => {
    const own = scenes[(round - 1) % scenes.length];
    const isEarth = own === scenes[1];
    const things: Thing[] = [];
    if (isEarth) things.push({ ...parlour, x: parlourAt[0], y: edges(cave, parlourAt[0], [])[1] + parlourAt[1], grown: 1 });
    for (const side of [-1, 1] as const)
        for (let from = side < 0 ? -660 : -540, place = 0; from < (last + 1) * step; place++) {
            const parts = own[(place + (side > 0 ? 4 : 0)) % own.length];
            const wide = Math.max(...parts.map(([, across]) => across));
            for (const [index, [make, across, deep, grown = 1]] of parts.entries()) {
                const x = from + (place % 2 ? wide - across : across);
                const line = edges(cave, x, [])[side < 0 ? 0 : 1];
                const room = side < 0 ? line - 80 : 1074 - line;
                const find = make(place * 9 + index + (side > 0 ? 5 : 0), side, room);
                const [high, reach] = [find.high * grown, find.reach * grown];
                const most = room - high - 6;
                if (most < high + 12 || deep > most + 60 || (isEarth && side > 0 && Math.abs(x - parlourAt[0]) < 104 + reach)) continue;
                things.push({ ...find, x, y: line + side * clamp(deep, high + 12, most), reach, grown });
            }
            from += wide + 170 + 180 * dice(place, side, round);
        }
    return things;
};

const pieceOf = (key: string, shade: NonNullable<Wanted["shade"]>, from: number, long: number, top: number, low: number, shape: (mould: Mould, put: Put, left: number, right: number) => void): Wanted => ({
    key, box: [long + over * 2, low - top], floats: true, shade,
    build: (toys: Diorama) => {
        const mould = new Mould();
        const home = moved(-from - long / 2, -(top + low) / 2);
        const [left, right] = [from - over - 26, from + long + over + 26];
        shape(mould, (model, frame, tint, other) => added(mould, model, frame, tint, other), left, right);
        clipped(mould, [left, top - 26, right, low + 4]);
        lowered(mould);
        toys.copy(mould, home);
    },
});

const layFront = (round: number, cave: Cave, edges: Edges, things: readonly Thing[], side: Side, top: number, low: number) => (mould: Mould, put: Put, left: number, right: number): void => {
    const look = lookOf(round);
    const near = things.filter(({ x, y, reach }) => x + reach * 2.6 > left && x - reach * 2.6 < right && y > top - 80 && y < low + 80);
    const row = side < 0 ? 0 : 1;
    const edge = (x: number): number => edges(cave, x, [])[row];
    const spikes = cave.spikes.filter(([x, own]) => own === side && x > left - 100 && x < right + 100);
    const glows = near.map(({ glow }) => (glow ? colourOf(glow[0]) : abyss));
    const deepest = 40 + Math.max(...[0, 0.2, 0.4, 0.6, 0.8, 1].map((share) => (side < 0 ? edge(mix(left, right, share)) : 1080 - edge(mix(left, right, share)))));
    const holes = near.flatMap(({ x, y, grown, pit }) => (pit && pit[1] > 9 ? [{ x, y, reach: (pit[0] + 8) * grown, squeeze: pit[3] ?? 1 }] : []));
    rockFace(mould, { ...look.rock, from: left, to: right, pitch: 5.2, side, deep: deepest, edge, at: (x, y, deep) => {
        let [up, tone] = look.rock.at(x, y, deep);
        for (const [place, { x: atX, y: atY, grown, pit, glow }] of near.entries()) {
            if (!pit && !glow) continue;
            const away = Math.hypot(x - atX, y - atY) / grown;
            if (pit) up = mix(up, -pit[1] * grown, 1 - smooth(pit[0] - (pit[2] ?? 4), pit[0] + (pit[2] ?? 6), pit[3] ? Math.hypot(x - atX, (y - atY) * pit[3]) / grown : away));
            if (glow && away < glow[1]) tone = blend(tone, glows[place], glow[2] * (1 - away / glow[1]) ** 1.6);
        }
        return [side < 0 ? up : mix(up, -50, smooth(1024, 1084, y)), tone];
    } });
    const [close, far] = look.wall.map(colourOf);
    mould.wear({ kind: look.rock.kind, colour: "#ffffff" });
    mould.weave(Math.ceil((right - left) / 9) + 2, 7, (column, deep) => {
        const [x, share] = [(Math.floor(left / 9) + column) * 9, deep / 6];
        const reach = back * (0.72 + 0.5 * (lumps(x / 38, round * 3 + side, 2) + 0.5) * (0.4 + 0.6 * share));
        mould.dye(fused(blend(close, far, share), 1 + 0.5 * grainAt(x, share * 60, 3)));
        mould.corner(x, edge(x) - side * reach * share, -2 - 42 * share + 9 * lumps(x / 21, share * 3, 6), 0.4 * lumps(x / 21 + 9, share * 3, 6), -side * 0.8, 0.8);
    });
    for (const [x, , tip] of spikes) look.spike(mould, side, x, tip, Math.abs(tip - edge(x)));
    const line = [...Array.from({ length: Math.ceil((right - left) / 6) + 1 }, (_, spot) => left + spot * 6).filter((x) => spikes.every(([own]) => Math.abs(x - own) > 9.5)), ...spikes.flatMap(([x]) => [-9, -7.5, -5.2, 0, 5.2, 7.5, 9].map((aside) => x + aside))].sort((one, other) => one - other);
    mould.tube({ kind: "enamel", colour: look.rim, glow: 0.22 }, line.map((x): Vec => [x, edges(cave, x, spikes)[row], 5]), 2.6, 10);
    for (const { x, y, grown, build } of near) mould.within(placed(moved(x, y, 22 - 22 * grown), sized(grown)), () => build(mould, put));
    if (look.rim !== "#ffd89a") return;
    pebbled(mould, left, right, Math.max(84, top), Math.min(low, 1020), (x, y) => { const deep = (y - edge(x)) * side; return deep < 24 || holes.some((hole) => Math.hypot(x - hole.x, (y - hole.y) * hole.squeeze) < hole.reach) ? 0 : 13 + 6 * smooth(10, 40, deep); });
    if (side < 0) turf(mould, left, right, 80);
};

interface Slice {
    key: string;
    x: number;
    top: number;
    wanted: Wanted;
}
interface Plan {
    slices: readonly Slice[];
    things: readonly Thing[];
}
const memo = new Map<string, Plan>();
const markOf = ({ air, spikes }: Cave): string => {
    let hash = 7;
    for (const list of [air, spikes]) for (const spot of list) for (const part of spot) hash = Math.imul(hash ^ (part + 5000), 16777619) >>> 0;
    return hash.toString(36);
};
const planOf = (round: number, cave: Cave, edges: Edges): Plan => {
    const mark = `${round} ${markOf(cave)}`;
    const known = memo.get(mark);
    if (known) return known;
    const things = thingsOf(round, cave, edges);
    const slices: Slice[] = [];
    for (let index = first; index <= last; index++) {
        const from = index * step;
        const spots = Array.from({ length: 38 }, (_, spot) => edges(cave, from - 6 + spot * 10));
        const spikes = cave.spikes.filter(([x]) => x > from - 20 && x < from + step + 20);
        for (const side of [-1, 1] as const) {
            const line = [...spots.map((spot) => spot[side < 0 ? 0 : 1]), ...spikes.filter(([, own]) => own === side).map(([, , tip]) => tip)];
            const [top, low] = side < 0 ? [0, Math.ceil(Math.max(...line)) + back + 14] : [Math.floor(Math.min(...line)) - back - 14, 1080];
            const key = `cave ${mark} ${index} ${side}`;
            slices.push({ key, x: from, top, wanted: pieceOf(key, { mark: `cave ${mark} ${Math.floor((index - first) / 6)}`, style: lookOf(round).mood }, from, step, top, low, layFront(round, cave, edges, things, side, top, low)) });
        }
    }
    const plan = { slices, things };
    if (memo.size > 5) memo.clear();
    memo.set(mark, plan);
    return plan;
};

const [bandTop, bandLow] = [110, 970];
const ridgeAt = (round: number, x: number, side: Side): number => {
    const start = round * 2 + side;
    const high = 112 + 46 * waved(x, 2, start) + 27 * waved(x, 5, start * 1.7) + 12 * waved(x, 13, start * 2.3) + 5 * waved(x, 31, start);
    return side < 0 ? bandTop + high : bandLow - high;
};
const misty = (tone: Vec, air: Vec, share: number, dim: number): Vec => fused(blend(tone, air, share), dim);
type Spread = (x: number, reach: number, build: (x: number) => void) => void;
const ring = (left: number, right: number, long: number): Spread => (x, reach, build) => {
    for (const turn of [-1, 0, 1]) if (x + turn * long + reach > left && x + turn * long - reach < right) build(x + turn * long);
};
const dimGem: GemLook = { deep: "#2d205f", mid: "#443280", light: "#6450a2", glow: 0.04 };
const dimRose: GemLook = { deep: "#381f54", mid: "#552e6c", light: "#774c8a", glow: 0.03 };
const dimEmber: GemLook = { deep: "#4c1c12", mid: "#8a3a1c", light: "#c8692c", glow: 0.12 };
const dimGarnet: GemLook = { deep: "#3c1218", mid: "#6c1f2a", light: "#a04038", glow: 0.08 };
const gemsMid = [[150, 1, 150, 0], [760, -1, 190, 1], [960, 1, 210, 0], [1640, 1, 130, 1], [1790, -1, 150, 0], [2480, 1, 200, 0], [2650, -1, 130, 1]] as const;
const threads = Array.from({ length: 22 }, (_, thread) => ({ x: 60 + thread * 131 + 60 * dice(thread, 1, 41), long: 70 + 190 * dice(thread, 2, 41), beads: 4 + Math.floor(8 * dice(thread, 3, 41)) }));
const beadAt = ({ x, long, beads }: (typeof threads)[number], bead: number): Flat => [x + 3 * Math.sin(bead * 1.3 + x), ridgeAt(2, x, -1) - 6 + (long * (bead + 1)) / beads];
const layMid = (round: number) => (mould: Mould, _: Put, left: number, right: number): void => {
    const { rock, air } = lookOf(round);
    const haze = colourOf(air);
    const spread = ring(left, right, caveLoop);
    for (const side of [-1, 1] as const) rockFace(mould, { ...rock, from: left, to: right, pitch: 9, side, deep: 300, edge: (x) => ridgeAt(round, x, side), z: -40, at: (x, y, deep) => {
        const [up, tone] = rock.at(((x % caveLoop) + caveLoop) % caveLoop, y, deep * 0.4, true);
        return [up, misty(tone, haze, 0.42, 0.74 + 0.2 * (1 - smooth(0, 50, deep)))];
    } });
    if (round === 1) {
        for (const [x, foot, across, high] of [[440, 880, 250, 520], [1320, 900, 224, 560], [2180, 880, 268, 500]] as const) spread(x, 220, (at) => timbered(mould, at, foot, across, high, ["#5a4060", "#6b4b62"], -24));
        for (const [x, side, size, isRose] of gemsMid) spread(x, size, (at) => gemCluster(mould, isRose ? dimRose : dimGem, at, ridgeAt(1, x, side) + side * 16, -26, size, side < 0 ? Math.PI + 0.1 : 0.12 * (isRose ? -1 : 1), x, 9));
    } else if (round === 2) {
        for (const [x, long, thick] of [[210, 440, 30], [700, 280, 17], [1180, 500, 36], [1730, 320, 20], [2200, 420, 27], [2620, 250, 15]] as const) spread(x, 330, (at) => rootlet(mould, [at, ridgeAt(2, x, -1) - 60, -14], Math.PI / 2 + 0.24 * Math.sin(x), long, thick, x, "#4c5f55", 4));
        for (const thread of threads) spread(thread.x, 12, (at) => {
            const spots = Array.from({ length: thread.beads }, (__, bead) => beadAt(thread, bead));
            mould.tube(clay("#3d6f68"), [[thread.x, spots[0][1] - 40, -30] as Vec, ...spots.map(([x, y]): Vec => [x, y, -8])].map(([x, y, z]): Vec => [x + at - thread.x, y, z]), 0.9, 5);
            for (const [x, y] of spots) mould.ball({ kind: "glow", colour: "#8ff5dc", glow: 0.26 }, x + at - thread.x, y, -6, 2.9, 3.8, 2.9);
        });
    } else if (round === 4) {
        for (const [x, side, size, isRed] of gemsMid) spread(x, size, (at) => gemCluster(mould, isRed ? dimGarnet : dimEmber, at, ridgeAt(4, x, side) + side * 16, -26, size, side < 0 ? Math.PI + 0.1 : 0.12 * (isRed ? -1 : 1), x, 9));
    } else {
        for (const [x, reach] of [[330, 46], [980, 30], [2060, 54], [2560, 28]] as const) spread(x, 130, (at) => mould.tube({ kind: "glass", colour: "#3f8cc4" }, Array.from({ length: 16 }, (__, spot): Vec => [at + 12 * Math.sin(spot * 0.5 + x), 130 + spot * 55, -30]), (share) => reach * (0.62 + 1.5 * Math.abs(share - 0.52) ** 2 * 2 + 0.1 * Math.sin(share * 21 + x)), 18));
        for (let spike = 0; spike < 46; spike++) {
            const x = spike * 62.6 + 30 * dice(spike, 1, 51);
            const long = 34 + 120 * dice(spike, 2, 51) ** 2;
            spread(x, 20, (at) => mould.tube({ kind: "glass", colour: spike % 3 ? "#5fa9da" : "#8accec" }, [[at, ridgeAt(3, x, -1) - 12, -20], [at + 1, ridgeAt(3, x, -1) + long * 0.4, -18], [at, ridgeAt(3, x, -1) + long, -20]], (share) => (6 + long * 0.07) * (1 - share) + 0.5, 9));
        }
    }
};

const farLoop = 1920;
const deck = 628;
const layFar = (round: number) => (mould: Mould, put: Put, left: number, right: number): void => {
    const { rock, air } = lookOf(round);
    const haze = colourOf(air);
    const spread = ring(left, right, farLoop);
    const glowing = colourOf(["#5a47a8", "#2f5a52", "#6fc4e8", "#8a3a22"][round - 1]);
    rockFace(mould, { ...rock, kind: round === 3 ? "clay" : rock.kind, lip: [10, 0], from: left, to: right, pitch: 15, side: 1, deep: 920, edge: () => 80, z: -60, at: (x, y) => {
        const own = ((x % farLoop) + farLoop) % farLoop;
        if (round === 3) {
            const flute = Math.abs(Math.sin((own / farLoop) * Math.PI * 23 + 0.7 * Math.sin(y / 130 + own * 0.0229) + 0.4 * Math.sin((own / farLoop) * whole * 5)));
            const ripple = 0.5 + 0.5 * Math.sin(y * 0.052 + 3 * Math.sin((own / farLoop) * whole * 9));
            return [34 * flute ** 0.6 + 5 * ripple, blend(blend(abyss, blue, 0.16 + 0.42 * flute * (1 - smooth(140, 800, y))), haze, 0.3 + 0.36 * smooth(300, 900, y))];
        }
        const [up, tone] = rock.at(own * 1.5, y * 1.5, 0, true);
        const light = 1 - smooth(60, 400, Math.abs(y - 560));
        return [up * 1.6 + 26 * Math.sin((own / farLoop) * whole * 3 + y / 120), misty(blend(tone, glowing, 0.2 + 0.5 * light), haze, 0.62, 0.86 + 0.24 * light)];
    } });
    if (round === 1) {
        const timber: Skin = { kind: "wood", colour: "#6a4c70", along: 0 };
        mould.box(timber, (left + right) / 2, deck + 5, -30, right - left, 7, 12, 1.6);
        for (let post = 0; post < 30; post++) spread(post * 64, 60, (x) => {
            mould.box({ ...timber, colour: "#594064", along: 1 }, x, deck + 150, -34, 7, 290, 7, 1.6);
            mould.tube({ ...timber, colour: "#4f3a5c" }, [[x, deck + 12, -30], [x + 64, deck + 92, -30]], 2.4, 6);
            mould.tube({ ...timber, colour: "#4f3a5c" }, [[x + 64, deck + 12, -32], [x, deck + 92, -32]], 2.4, 6);
            mould.box({ ...timber, colour: "#7a5878" }, x + 32, deck, -28, 13, 4, 12, 1);
        });
        mould.tube({ kind: "metal", colour: "#9a8fb8" }, [[left, deck - 3, -18], [right, deck - 3, -18]], 1.7, 6);
        for (const x of [200, 840, 1480]) spread(x, 30, (at) => { mould.box({ ...timber, along: 1 }, at, deck - 30, -26, 4, 60, 4, 1); oldLantern(mould, at + 6, deck - 48, 0.5, -20); });
        for (const [x, y, size, turn] of [[420, 330, 150, Math.PI], [620, 770, 120, 0.1], [1130, 300, 190, Math.PI - 0.2], [1700, 790, 150, -0.1], [1790, 320, 110, Math.PI + 0.2]] as const) spread(x, size, (at) => gemCluster(mould, { deep: "#34276e", mid: "#483892", light: "#6250b0", glow: 0.05 }, at, y, -46, size, turn, x, 8));
    } else if (round === 2) {
        for (const [x, long, thick, turn] of [[120, 700, 30, 1.4], [560, 420, 18, 1.8], [1050, 760, 38, 1.7], [1600, 520, 22, 1.3]] as const) spread(x, 420, (at) => rootlet(mould, [at, 100, -30], turn, long, thick, x, "#3b4c45", 4));
        for (const [x, y, reach, isHome] of [[350, 500, 66, true], [842, 640, 34, false], [1340, 446, 50, false], [1424, 540, 27, false]] as const) spread(x, reach * 1.3, (at) => farBurrow(mould, at, y, reach, isHome));
        for (const [x, y, size] of [[640, 800, 2.4], [690, 812, 1.6], [1180, 830, 2], [1760, 800, 2.6]] as const) spread(x, 60, (at) => put(mushroom(x % 4), laidIn(at, y, -34, size, 0.1), "#3f8f84"));
    } else if (round === 3) for (const [x, reach, high] of [[90, 70, 520], [560, 46, 380], [900, 88, 600], [1330, 54, 420], [1660, 40, 300]] as const) spread(x, 160, (at) => mould.tube({ kind: "glass", colour: "#5aa8d8" }, [[at, 100, -46], [at + 6, 100 + high * 0.5, -40], [at + 2, 100 + high, -46]], (share) => reach * (1 - share) ** 0.8 + 1, 14));
};

const backing = (round: number): Wanted[] => {
    const [mood, own] = [lookOf(round).mood, (round - 1) % looks.length + 1];
    return [
        ...[0, 1].map((place) => pieceOf(`cave far ${own} ${place}`, { mark: `cave far ${own}`, style: mood }, place * 960, 960, bandTop, bandLow, layFar(own))),
        ...[0, 1, 2, 3, 4, 5].map((place) => pieceOf(`cave mid ${own} ${place}`, { mark: `cave mid ${own}`, style: mood }, place * 480, 480, bandTop, bandLow, layMid(own))),
    ];
};
const backings = [1, 2, 3, 4].map(backing);
const depths = [{ from: 0, count: 2, long: 960, finer: 0.5, pace: 0.2 }, { from: 2, count: 6, long: 480, finer: 0.8, pace: 0.5 }] as const;

const carter: Wanted = { key: "cave cart", box: [76, 70, 14], floats: true, build: (toys) => toys.facing(0, 0, 0, () => {
    toys.copy(cart(1), laidIn(0, 16, 0, 0.72, 0.08), "#ffffff");
    toys.loose.tube(iron, [[-22, 8, 6], [-23, -24, 6]], 1.1, 6);
    oldLantern(toys.loose, -23, -18, 0.62, 6);
}) };
const drinkers = [false, true].map((isSipping): Wanted => ({ key: `cave badger ${isSipping}`, box: [96, 116, 4], floats: true, build: (toys) => toys.facing(0, 0, 0, () => toys.copy(badger(isSipping), laidIn(0, 52, 0, 1.72, 0.1))) }));
const [frozen, glaze] = ([["knight", iceBlock], ["glaze", iceGlaze]] as const).map(([name, build]): Wanted => ({ key: `cave ${name}`, box: [404, 356], floats: true, build: (toys) => toys.facing(0, 0, 0, () => build(toys.loose)) }));
const extras: readonly (readonly Wanted[])[] = [[carter], drinkers, [frozen, glaze], []];

const wings = ([-1, 1] as const).map((side) => flatToy(`cave wing ${side}`, [66, 50], (mould) => {
    for (const [place, [turn, long]] of ([[0.62, 15], [0.4, 20], [0.2, 25], [0, 28]] as const).entries()) mould.within(spun(side * turn), () => mould.ball(clay(place % 2 ? "#d3d0d4" : "#c2bfc6"), side * long * 0.5, 0, place * 1.6, long * 0.54, 4.6, 2.6));
    mould.ball(clay("#e0dce0"), side * 9, -1, 6, 10, 4.4, 3);
}));
const chips = looks.map((_, own) => [0, 1, 2].map((kind) => flatToy(`cave chip ${own} ${kind}`, [30, 28], (mould) => (own === 1 ? mould.blob({ kind: "stone", colour: stoneTones[kind * 2 + 1] }, 0, 0, 0, 9 - kind, 7, 7, 0.24, kind, 1.7, 16) : facetRod(mould, own === 3 ? ember : own ? { deep: "#4aa0d0", mid: "#8ad2ee", light: "#d2f4fb", glow: 0.1 } : kind ? amethyst : { deep: "#4a3d7c", mid: "#6b5b9a", light: "#8f80bc", glow: 0 }, [-9 + kind, 3, 0], [9 - kind, -3, 4], 6 - kind, { shoulder: 0.6, foot: 0.5 })))));
const turning = (round: number, draw: () => boolean): boolean => {
    let isDrawn = false;
    inMood(lookOf(round).mood, () => (isDrawn = draw()));
    return isDrawn;
};
export const drawWings = (context: Paint, round: number, x: number, y: number, apart: number, angle: number): boolean => turning(round, () => ([-1, 1] as const).every((side, place) => showToy(context, wings[place], x + side * apart, y, { turn: side * angle })));
const dust = "#c9c0c4";
export const drawCrumbs = (context: Paint, round: number, x: number, y: number, seconds: number, strength: number): boolean => turning(round, () => {
    context.globalAlpha = strength;
    if (hasToys()) drawPoof(context, dust, x, y, 96, seconds * 1.7);
    let isDrawn = hasToys();
    for (let chip = 0; chip < 11; chip++) {
        const [turn, reach] = [chip * 0.571 + round, (90 + 130 * dice(chip, round, 95)) * (1 - 2 ** (-6 * seconds))];
        isDrawn = showToy(context, chips[(round - 1) % looks.length][chip % 3], x + Math.cos(turn) * reach, y + Math.sin(turn) * reach + 560 * seconds * seconds, { turn: chip + seconds * (chip % 2 ? 9 : -7), size: 0.6 + 0.5 * dice(chip, 2, 95) }) && isDrawn;
    }
    return isDrawn;
});

const keptAt = (context: Paint, key: string, finer: number) => {
    const still = stillOf(context, key, finer);
    return still && isKept(still) ? still : undefined;
};
const early = 24;
const askFor = (context: Paint, round: number, plan: Plan, finer: number, isAll: boolean): boolean => {
    const own = (round - 1) % looks.length;
    let isHere = true;
    for (const { from, count, finer: soft } of depths) isHere = keepToys(context, backings[own].slice(from, from + count), soft * finer, true) && isHere;
    inMood(looks[own].mood, () => (isHere = keepToys(context, [...extras[own], ...chips[own], ...wings], 1, true) && isHere));
    return keepToys(context, (isAll ? plan.slices : plan.slices.slice(0, early)).map(({ wanted }) => wanted), finer, true) && isHere;
};

export const drawCaves = (context: Paint, { round, cave, next, left, now, exit, edges }: Flight): boolean => {
    if (!hasToys()) return false;
    const board = context.canvas.width / 1920 || 1;
    const finer = Math.min(1, quality().widest / (context.canvas.width || 1920));
    const [plan, camera, own] = [planOf(round, cave, edges), left + 640, (round - 1) % looks.length];
    if (camera <= 0) drawPoof(context, dust, -300, -300, 60, 0.5);
    const isHere = askFor(context, round, plan, finer, camera > 0);
    if (next && isHere && camera > 400) {
        const ahead = planOf(round + 1, next, edges);
        layAhead(ahead.slices[0].key, () => void askFor(context, round + 1, ahead, finer, false));
    }
    const show = (key: string, share: number, long: number, x: number, top: number, isSharp: boolean): boolean => {
        if (x > 1920 || x + long + more < 0) return true;
        const still = keptAt(context, key, share);
        if (!still) return isHere;
        const scale = still.dense;
        context.drawImage(still.sheet, still.left + over * scale, still.top, (long + more) * scale, still.tall, isSharp ? Math.round(x * board) / board : x, top, long + more, still.tall / scale);
        return true;
    };
    const { air } = lookOf(round);
    context.fillStyle = air;
    context.fillRect(0, 0, 1920, 1080);
    let isWhole = true;
    const [farLeft, midLeft] = depths.map(({ pace }) => camera * pace);
    for (const { from, count, long, finer: soft, pace } of depths) {
        const start = camera * pace;
        for (let place = Math.floor((start - more) / long); place * long < start + 1920; place++) isWhole = show(backings[own][from + (((place % count) + count) % count)].key, soft * finer, long, place * long - start, bandTop, false) && isWhole;
        if (pace === 0.2) liveFar(context, own, farLeft, now);
        else liveMid(context, own, midLeft, now);
    }
    const out = exit - left;
    if (out < 2420) {
        const tone = ["#ffd9a0", "#d9f0a8", "#e2f7ff", "#ffe0a8"][own];
        for (const [way, strength] of [["overlay", 0.9], ["screen", 0.24]] as const) {
            const light = context.createLinearGradient(out - 600, 0, out + 300, 0);
            light.addColorStop(0, alpha(tone, 0));
            light.addColorStop(1, alpha(tone, strength));
            context.globalCompositeOperation = way;
            context.fillStyle = light;
            context.fillRect(0, 0, 1920, 1080);
        }
        context.globalCompositeOperation = "source-over";
    }
    drawMotes(context, own, camera, now);
    for (const { key, x, top } of plan.slices) isWhole = show(key, finer, step, x - left, top, true) && isWhole;
    for (const { x, y, grown, glow } of plan.things) if (glow && x - left > -240 && x - left < 2160) {
        context.globalAlpha = 0.42 + 0.14 * Math.sin(now / 900 + x) + (glow[0] === lit ? 0.05 * Math.sin(now / 90 + x) : 0);
        drawGlow(context, x - left, y, glow[1] * grown * 0.8, glow[0]);
    }
    context.globalAlpha = 1;
    if (own === 1) {
        const x = parlourAt[0] - left;
        if (x > -120) inMood(looks[own].mood, () => void showToy(context, drinkers[now % 6400 > 4700 ? 1 : 0], x + 8, edges(cave, parlourAt[0], [])[1] + parlourAt[1] - 8));
    }
    return isWhole;
};

const liveFar = (context: Paint, own: number, farLeft: number, now: number): void => {
    if (own === 0) {
        const x = ((((now * 0.05 - farLeft + 900) % 2300) + 2300) % 2300) - 190;
        drawGlow(context, x - 14, deck - 34, 70, "#ffb45c");
        inMood(looks[own].mood, () => void showToy(context, carter, x, deck - 24 + 0.6 * Math.sin(now / 60)));
    }
    if (own === 2) for (const [x, sway, wide] of [[260, 0.2, 130], [700, 1.7, 90], [1240, 3.1, 160], [1700, 4.4, 100]] as const) {
        const at = ((((x - farLeft) % 2300) + 2300) % 2300) - 190;
        beam(context, "#dff6ff", 0.15 + 0.05 * Math.sin(now / 1700 + sway), [at + 120, 60], [at - 150 + 14 * Math.sin(now / 2600 + sway), 1000], wide * 0.5, wide * 1.7);
    }
};
const liveMid = (context: Paint, own: number, midLeft: number, now: number): void => {
    const home = (x: number): number => ((((x - midLeft + 240) % caveLoop) + caveLoop) % caveLoop) - 240;
    if (own === 0 || own === 3) for (const [x, side, size, isRose] of gemsMid) {
        const at = home(x);
        if (at > 2160) continue;
        context.globalAlpha = 0.36 + 0.14 * Math.sin(now / 1100 + x);
        drawGlow(context, at, ridgeAt(own + 1, x, side) - side * size * 0.4, size * 1.1, own ? fiery(isRose > 0) : isRose ? "#d868c8" : "#9a5cf0");
    }
    if (own === 1) for (const [place, thread] of threads.entries()) {
        const at = home(thread.x);
        if (at > 1960) continue;
        for (let bead = 0; bead < thread.beads; bead++) {
            const light = Math.sin(now / 760 + bead * 1.9 + place * 2.7);
            if (light < 0.1) continue;
            context.globalAlpha = light;
            const [x, y] = beadAt(thread, bead);
            drawGlow(context, x + at - thread.x, y, 15, "#8ff5dc");
        }
    }
    if (own === 2 && home(1400) < 2160 && midLeft < 1700) {
        const [x, y] = [1400 - midLeft, 548];
        inMood(looks[own].mood, () => void showToy(context, frozen, x, y));
        context.globalAlpha = 0.26;
        inMood(looks[own].mood, () => void showToy(context, glaze, x, y));
    }
    context.globalAlpha = 1;
};
const moteTones = ["#e4d2ff", "#ffe9a8", "#f2fcff", "#ffb46a"];
const drawMotes = (context: Paint, own: number, camera: number, now: number): void => {
    context.fillStyle = alpha(moteTones[own], 0.5);
    context.beginPath();
    for (let mote = 0; mote < 34; mote++) {
        const x = 1920 - ((((camera * (0.7 + 0.2 * dice(mote, 1, 71)) + dice(mote, 2, 71) * 1920 + now * (own === 2 ? 0.05 : 0.02)) % 1920) + 1920) % 1920);
        const fall = own === 2 ? now * (0.02 + 0.03 * dice(mote, 5, 71)) : own === 3 ? 720 - ((now * (0.03 + 0.04 * dice(mote, 5, 71))) % 720) : 0;
        const y = 180 + ((dice(mote, 3, 71) * 720 + fall) % 720) + 14 * Math.sin(now / 700 + mote);
        const reach = (1 + 1.7 * dice(mote, 4, 71)) * (own === 1 ? 0.75 + 0.5 * Math.sin(now / 400 + mote * 2) : 1);
        context.moveTo(x + reach, y);
        context.arc(x, y, Math.max(0.2, reach), 0, whole);
    }
    context.fill();
};

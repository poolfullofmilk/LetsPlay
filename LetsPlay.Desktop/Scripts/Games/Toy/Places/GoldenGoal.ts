import { clamp } from "../../Geometry.ts";
import { drawGlow, drawStill, phaseOf } from "../../Theme.ts";
import { heron } from "../Beasts.ts";
import { both, clay, egg, eyes, limb, sculpt } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import type { Crowd, Spot } from "../Folk.ts";
import { crowd, person } from "../Folk.ts";
import { flagToy, flatToy, showToy, toned } from "../Front.ts";
import { bamboo, beam, chedi, dusk, fishRack, float, football, glint, jungle, karst, lampMast, longTail, noodleBoat, paced, tinHouse, tyre, waterJar } from "../Harbour.ts";
import { blend, colourOf } from "../Isle.ts";
import { banana, fern } from "../LostTempleModels.ts";
import { curve, model, palm } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { paperLantern, ringOf, softly, strung, washingLine } from "../Outdoors.ts";
import { isInside } from "../Outlines.ts";
import { brass, iron, luck, pendant, whole } from "../Props.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { inMood } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
type Box = Record<"left" | "right" | "top" | "bottom", number>;
interface Ground {
    pitch: Box;
    yard: Box;
    cut: number;
    bite: number;
    mouth: number;
}

const sea = -18;
const shine = sea + 0.8;
const lip = 8;
const middle = 540;
const chalk: Skin = { kind: "grass", colour: "#e9eedb" };
const teams = ["#4d8fe0", "#eda63a"] as const;
const lampTone = "#ffd38a";
const flood = "#fff0cc";
export const harbourMood: Partial<Mood> = { tint: [0.44, 0.56, 0.9], front: 2, contrast: 1.12, richness: 1.14, pool: [960, 540, 1120, 0.5] };

const folk = { up: 0.2, size: 1.05, wears: ["trousers", "dress", "trousers"], heads: ["cone", "short", "bun", "bob", "long", "cap", "short", "ponytail", "cone", "straw"], shirts: ["#c9685a", "#5f9f8f", "#e0c27a", "#a883b4", "#d98f5f", "#7fa0c4", "#e9dcc4"], hats: ["#d9b978", "#b58a50", "#ecd9a8"], trousers: ["#4d5f7e", "#6a4b40", "#3f6a68"], skins: ["#cf9364", "#ecb98f", "#a0673f", "#dba678"] } as const satisfies Crowd;

const arc = (x: number, y: number, reach: number, from: number, steps: number): Flat[] => Array.from({ length: steps + 1 }, (_, step) => [x + Math.cos(from - ((step / steps) * Math.PI) / 2) * reach, y + Math.sin(from - ((step / steps) * Math.PI) / 2) * reach]);

const openSea = (at: number, seed: number): Flat => (at % 3 < 2 ? [(at % 3 ? 1836 : 8) + 76 * luck(at, seed), 250 + 740 * luck(at, seed + 1)] : [230 + 1460 * luck(at, seed), 988 + 26 * luck(at, seed + 1)]);
const water = (toys: Diorama): void => {
    const { loose } = toys;
    const tones = ["#02383a", "#07524f", "#107068"].map(colourOf);
    loose.wear({ kind: "sea", colour: "#ffffff" });
    loose.weave(71, 41, (column, row) => {
        const [x, y] = [-70 + column * 29.5, -70 + row * 31];
        const at = clamp(0.9 + 2.4 * lumps(x / 150, y / 100, 3), 0, 1.999);
        const rock = clamp(1.2 - Math.hypot((Math.min(x, 1920 - x) - 70) / 100, (y - 260) / 64), 0, 0.8);
        loose.dye(blend(blend(tones[Math.floor(at)], tones[Math.floor(at) + 1], at % 1), [0.06, 0.17, 0.12], rock));
        loose.corner(x, y, sea, 0, 0, 1);
    });
    for (let ripple = 0; ripple < 96; ripple++) glint(toys, [...openSea(ripple, 50), shine], 6 + 12 * luck(ripple, 52), colourOf(ripple % 3 ? "#4f8a94" : "#3f7682"), 0.02, 0.9);
};

const octagon = ({ pitch: { left, right, top, bottom }, cut }: Ground): Flat[] => [[left + cut, top], [right - cut, top], [right, top + cut], [right, bottom - cut], [right - cut, bottom], [left + cut, bottom], [left, bottom - cut], [left, top + cut]];
const deckOf = ({ yard: { left, right, top, bottom }, bite }: Ground): Flat[] => {
    const side = (x: number, way: 1 | -1): Flat[] => [[x, middle - way * 172], [x + way * 24, middle - way * 172], [x + way * 24, middle + way * 172], [x, middle + way * 172]];
    return [[left + bite, top - lip], [right - bite, top - lip], ...arc(right, top, bite, Math.PI, 12), [right + lip, top + bite], ...side(right + lip, 1), [right + lip, bottom - bite], ...arc(right, bottom, bite, -Math.PI / 2, 12), [right - bite, bottom + lip], [left + bite, bottom + lip], ...arc(left, bottom, bite, 0, 12), [left - lip, bottom - bite], ...side(left - lip, -1), [left - lip, top + bite], ...arc(left, top, bite, Math.PI / 2, 12)];
};

const lawn = (toys: Diorama, ground: Ground): void => {
    const { loose } = toys;
    const { pitch: { left, right, top }, cut } = ground;
    const topAt = (x: number) => top + Math.max(0, cut - (x - left), cut - (right - x));
    const wide = (right - left) / 14;
    for (let stripe = 0; stripe < 14; stripe++) {
        const [from, to] = [left + stripe * wide, left + (stripe + 1) * wide];
        const along = [from, ...[left + cut, right - cut].filter((x) => x > from && x < to), to];
        loose.slab({ kind: "grass", colour: stripe % 2 ? "#5f9c43" : "#74b24f" }, [[...along.map((x): Flat => [x, topAt(x)]), ...along.toReversed().map((x): Flat => [x, middle * 2 - topAt(x)])]], -4, 4, 0);
    }
    const mark = (spots: readonly Flat[]) => toys.lane(chalk, spots, [[-2.5, 0], [2.5, 0]], 0.4);
    mark([[960, top], [960, middle * 2 - top]]);
    mark(ringOf(118, 0, 72).map(([x, y]): Flat => [960 + x, middle + y]));
    loose.lathe(chalk, 960, middle, 0, [[0, 0.5, 0, 1], [8, 0.5, 0, 1]], 24);
    for (const [goalLine, way] of [[left, 1], [right, -1]] as const) {
        for (const [deep, half] of [[236, 262], [96, 196]]) {
            const start = goalLine + way * Math.max(0, topAt(goalLine) - middle + half);
            mark(softly([[start, middle - half], [goalLine + way * deep, middle - half], [goalLine + way * deep, middle + half], [start, middle + half]], 14));
        }
        mark(curve([goalLine + way * 236, middle - 74, 0], [goalLine + way * 292, middle, 0], [goalLine + way * 236, middle + 74, 0], 14).map(([x, y]): Flat => [x, y]));
    }
    const edge = octagon(ground);
    for (const way of [-1, 1]) {
        const y = middle + (way * ground.mouth) / 2;
        const spots = way < 0 ? [[left, y], edge[7], edge[0], edge[1], edge[2], [right, y]] : [[right, y], ...edge.slice(3, 7), [left, y]];
        toys.lane({ kind: "painted", colour: "#efe8d8" }, softly(spots as Flat[], 22), [[-7.4, -3], [-7.4, 4.4], [-6.4, 5.6], [-1, 5.6], [0, 4.6], [0, 0]], 0);
    }
};

const floorboard = (): Mould => model("goal floorboard", (mould) => mould.box({ kind: "wood", colour: "#ffffff", tint: 1, along: 1 }, 0, 0, -2.6, 12.4, 44, 2.6, 0.9));
const planks = ["#a07a56", "#8e6c4c", "#ab8762", "#836349", "#977354", "#a98a68"];
const deck = (toys: Diorama, ground: Ground): void => {
    const { loose } = toys;
    const { yard: { left, right, top, bottom }, bite } = ground;
    const [rim, edge] = [deckOf(ground), octagon(ground)];
    loose.slab(beam, [rim], -15, 12, 1.5);
    for (const [place, { x, y, turn, outX, outY }] of paced(softly([...edge, edge[0]], 22), 13.1).entries()) {
        let long = 0;
        for (const step of [18, 2]) while (long < 130 && isInside(rim, x + outX * (long + step), y + outY * (long + step))) long += step;
        const far = long + 1.5 - 3 * luck(place, 1);
        const old = luck(place, 6);
        toys.copy(floorboard(), placed(moved(x + outX * (1 + far / 2), y + outY * (1 + far / 2), -0.4 + 0.5 * luck(place, 2)), spun(turn + (luck(place, 3) - 0.5) * 0.02), sized(1.02, (far - 2) / 44, 1)), old < 0.03 ? "#6f9a95" : old > 0.975 ? "#a8705c" : planks[Math.floor(luck(place, 4) * 5.99)], undefined, place % 29);
    }
    for (const [place, { x, y, turn, outX, outY }] of paced(rim, 47).entries()) {
        if (Math.abs(outX * outY) > 0.09 || luck(place, 8) < 0.06) continue;
        const out = outY < 0 ? 7 : 2;
        if (place % 9 === 4 && outY >= 0) toys.put(tyre(), x + outX * 4, y + outY * 4, { z: -10, turn, size: 0.9 + 0.2 * luck(place, 9) });
        else toys.copy(float(place), placed(moved(x + outX * out, y + outY * out, -14.5), spun(turn + (luck(place, 10) - 0.5) * 0.12)), toned(x < 960 ? "#3f7fc4" : "#e39a34", x < 960 ? "#2f619c" : "#c97f28", luck(place, 11)), undefined, place);
    }
    const rail = (spots: readonly Flat[]) => {
        const posts = paced(spots, 52, false);
        posts.forEach(({ x, y }, place) => {
            loose.tube(bamboo, [[x, y, -6], [x + 1.4 * (luck(place, 12) - 0.5), y, 15 + 3 * luck(place, 13)]], 2.3, 8);
            if (place) for (const [up, sag] of [[6, 2], [13, 3]]) pendant(loose, { kind: "cloth", colour: "#d9c48f" }, [posts[place - 1].x, posts[place - 1].y, up], [x, y, up], sag, 0.9, 6);
        });
    };
    rail([[left - 3, middle - 164], ...arc(left, top, bite + 2.5, Math.PI / 2, 8), ...arc(right, top, bite + 2.5, Math.PI, 8), [right + 3, middle - 164]]);
    rail([[right + 3, middle + 164], ...arc(right, bottom, bite + 2.5, -Math.PI / 2, 8), ...arc(left, bottom, bite + 2.5, 0, 8), [left - 3, middle + 164]]);
};

const macaque = (): Mould =>
    model("goal macaque", (mould) => {
        const handAt = (side: number, out = 0): Vec => [side * 8.4, 11 + out, 13];
        sculpt(mould, clay("#b8956a"), 1.8, [egg(0, 0, 10, 11, 10, 13), egg(0, 2, 28, 9.4, 8.6, 9), ...both((side) => [egg(side * 9.6, 1, 30, 3.4, 1.8, 3.6), egg(side * 9, 8, 4, 4.4, 7, 4), ...limb([[side * 9, 1, 19], [side * 13.6, 6, 14], handAt(side)], 3.4, 2.8)]), ...limb([[0, -9, 4], [9, -17, 3], [20, -15, 8]], 2.2, 1.6)], [{ skin: clay("#e2a68a"), lumps: [egg(0, 9.6, 26, 5.4, 4, 4.6, 0), ...both((side) => [egg(side * 3.2, 9, 30.4, 3.6, 3, 3, 0), egg(...handAt(side, 2), 3.2, 3, 3.2, 0)])] }]);
        eyes(mould, [0, 2, 28.6], [8.8, 8.9, 8.2], 0.4, 0.22, 1.5, Math.PI / 2);
        mould.within(placed(moved(0, 15, 12), spun(-0.9, 0), sized(0.8)), () => football(mould, "#f0e9da"));
    });

const village = [[306, 0, "#5fa39a", "#a9583f", 1.05], [474, 1, "#d9a257", "#6f8a96", 1.1], [668, 2, "#b8695a", "#8f9a92", 1], [1206, 1, "#8fae6a", "#a9583f", 1.12], [1378, 2, "#d8c08a", "#5f8290", 1.02], [1592, 0, "#cf7f62", "#7f7a6f", 1.1]] as const;
const piers = [[238, 556], [590, 786], [1136, 1290], [1316, 1688]] as const;
const pierFans = [248, 368, 386, 410, 534, 552, 602, 738, 756, 776, 1146, 1164, 1250, 1272, 1326, 1446, 1470, 1490, 1512, 1660, 1678].map((x, at): Spot => [x, 101 + 4 * luck(at, 2), -4, (960 - x) * 0.0006 + 0.3 * (luck(at, 3) - 0.5)]);
const shore = (toys: Diorama): void => {
    const { loose } = toys;
    for (const [side, x] of [74, 1846].entries()) toys.put(karst(side), x, 199, { z: sea, size: 1.04 });
    for (const [x, y, z, size, turn] of [[66, 196, 150, 0.62, 1], [1862, 196, 128, 0.64, 2]] as const) toys.put(palm(turn), x, y, { z, size, turn, tint: jungle[turn] });
    toys.put(chedi(), 1792, 222, { z: 88, size: 1.5 });
    toys.put(macaque(), 26, 228, { z: 50, size: 0.96, turn: -0.35 });
    for (const [from, to] of piers) {
        const count = Math.round((to - from) / 13);
        loose.box(beam, (from + to) / 2, 70, -13, to - from, 74, 5, 1);
        for (let plank = 0; plank < count; plank++) toys.copy(floorboard(), placed(moved(from + (plank + 0.5) * ((to - from) / count), 70 + 3 * luck(from + plank, 1), -4.4 + 0.6 * luck(from + plank, 2)), sized(1, 1.76, 1)), planks[Math.floor(luck(from + plank, 4) * 5.99)], undefined, plank);
    }
    for (const [x, kind, tint, other, size] of village) toys.put(tinHouse(kind), x, 62 + 5 * luck(x, 1), { z: -4, size, tint, other });
    for (const [x, turn] of [[572, 0.1], [1302, -0.12]]) toys.put(fishRack(), x, 98, { z: -4, turn });
    for (const [x, y, tint, size] of [[424, 90, "#b5673f", 0.9], [438, 95, "#8a4a35", 0.7], [718, 92, "#6f8f86", 0.85], [1238, 92, "#b5673f", 0.9], [1532, 94, "#8a4a35", 0.8], [1546, 90, "#c08a4f", 0.65]] as const) toys.put(waterJar(), x, y, { z: -4, size, tint });
    for (const [at, x] of [398, 764, 1156, 1504, 1676].entries()) toys.put(at % 2 ? fern(1) : banana(at), x, 78, { z: -4, size: at % 2 ? 1.2 : 0.8, tint: jungle[at] });
    washingLine(toys, [376, 74, 34], [440, 70, 38], { size: 0.8, seed: 3 });
    washingLine(toys, [1430, 78, 36], [1530, 72, 36], { size: 0.8, seed: 8 });
    for (const isHolding of [0, 1]) crowd(toys, pierFans.filter((_, at) => +(at % 3 === 1) === isHolding), isHolding ? { ...folk, seed: 9, arms: ["cheer"] } : { ...folk, seed: 4 });
    for (const [at, x] of [1890, 1901, 1896].entries()) loose.tube(beam, [[x + 3 * at - 3, 536 + at * 4, sea - 4], [1896 + (x - 1896) * 0.3, 538, 30]], 3, 8);
    toys.put(heron(1, true), 1896, 538, { z: 30, size: 0.95, turn: 2.8 });
};

const masts: readonly Vec[] = [[202, 206, 128], [1718, 206, 128], [33, 1000, 146], [1884, 996, 154]];
export const layHarbour = (toys: Diorama, ground: Ground): void => {
    toys.blades = 3.6;
    toys.top = 190;
    water(toys);
    lawn(toys, ground);
    deck(toys, ground);
    shore(toys);
    for (const [x, y, high] of masts) {
        lampMast(toys, [x, y, sea], high, x < 960 ? -0.16 : 0.16);
        toys.light([x + (x < 960 ? 50 : -50), y - 20, 130], 330, flood, 1.1);
    }
    for (const [from, to, seed] of [[214, 560, 3], [1706, 1316, 6]]) strung(toys, [from, 190, 96], [to, 104, 62], "lanterns", { sag: 8, size: 0.62, seed });
    for (const [x, y, kind] of [[100, 262, 0], [1820, 262, 1], [98, 838, 2], [1822, 838, 0]] as const) {
        toys.loose.tube(bamboo, [[x, y, sea - 4], [x, y, 44]], 2.6, 8);
        toys.loose.tube(bamboo, [[x - 6, y, 42], [x + 10, y, 45]], 1.4, 6);
        toys.put(paperLantern(kind), x + 9, y, { z: 12, size: 0.72, tint: kind % 2 ? "#f0b84a" : "#e0574a", other: "#5a3a2c" });
        toys.light([x + 9, y + 8, 30], 130, "#ffb070", 1.3);
    }
    for (const x of [420, 960, 1500]) for (const y of [380, 740]) toys.light([x, y, 330], 760, flood, 1.25);
    for (const [x] of village) toys.light([x, 110, 26], 130, lampTone, 1.2);
    toys.light([1792, 262, 110], 130, lampTone, 1.8);
};

const boats = [
    { x: 40, y: 424, way: 1, kind: 0, hull: "#2f8f8a", trim: "#e9dcc0" },
    { x: 42, y: 664, way: -1, kind: 1, hull: "#c4553f", trim: "#f0dcb0" },
    { x: 1880, y: 410, way: 1, kind: 1, hull: "#4f7fb5", trim: "#efe0c4" },
    { x: 1876, y: 658, way: -1, kind: 2, hull: teams[1], trim: "#efe6d0" },
    { x: 470, y: 1004, way: 0, kind: 1, hull: "#6f9a48", trim: "#f0e2c0" },
    { x: 1000, y: 1002, way: 0, kind: 2, hull: "#d0695a", trim: "#efe6d0" },
    { x: 1452, y: 1003, way: 0, kind: 0, hull: "#3f8fa0", trim: "#f0c860" },
] as const;
const seats = boats.map(({ x: boatX, way, kind }, boat) =>
    Array.from({ length: 14 }, (_, at) => {
        const side = at % 2 ? 1 : -1;
        const [x, y] = kind === 2 ? [-78 + Math.floor(at / 2) * 23 + 9 * luck(at, boat), side * 12 + 6 * (luck(at, boat + 1) - 0.5)] : [(Math.floor(at / 2) / 6) * 111 - 61 + 5 * (luck(at, boat) - 0.5), side * 8];
        return { x: way ? -way * y : x, y: way ? way * x : y, turn: (way ? (boatX < 960 ? -0.85 : 0.85) : Math.PI) + (luck(at, boat + 4) - 0.5) * 0.5, isHolding: luck(at, boat + 9) < 0.36, lift: kind === 2 ? 31 : 17 };
    }).filter((_, at) => luck(at, boat + 20) > (kind === 2 ? 0.3 : 0.1) && (kind !== 1 || at > 5)),
);
const boatToy = (boat: number): Wanted => {
    const { x: boatX, way, kind, hull, trim } = boats[boat];
    const darker = (tones: readonly string[], share?: number) => tones.map((tone) => dusk(tone, share));
    return {
        key: `goal boat ${boat}`, box: way ? [72, 262, 9] : [287, 82, 14, -5.5], floats: true,
        build: (toys) => {
            toys.put(longTail(kind), 0, 0, { turn: (way * Math.PI) / 2, tint: dusk(hull), other: dusk(trim, 0.26) });
            for (const isHolding of [false, true]) crowd(toys, seats[boat].filter((seat) => seat.isHolding === isHolding).map(({ x, y, turn }): Spot => [x, y, kind === 2 ? 8 : 3, turn]), {
                ...folk, seed: boat * 3 + +isHolding, legs: [kind === 2 ? "stand" : "sit"], arms: isHolding ? ["cheer"] : kind === 2 ? ["clap", "wave", "cheer", "rest"] : ["lap", "clap", "wave", "lap", "cheer"], shirts: darker(isHolding ? [teams[boatX < 960 ? 0 : 1], "#d9cdb4"] : folk.shirts), hats: darker(folk.hats, 0.24), trousers: darker(folk.trousers), skins: darker(folk.skins, 0.24),
            });
        },
    };
};

const scarf = (team: 0 | 1): Wanted => flatToy(`goal scarf ${team}`, [46, 26], (mould) => {
    const pale = dusk("#f0e6d0", 0.12);
    for (let part = 0; part < 7; part++) mould.sheet({ kind: "cloth", colour: part % 2 ? pale : dusk(teams[team], 0.12) }, 5, 4, (across, down) => { const along = (part + across) / 7 - 0.5; return [along * 26, 4.4 * (1 - along * along * 4) + (down - 0.5) * 6.4, 3]; });
    for (const side of [-1, 1]) for (let fringe = 0; fringe < 4; fringe++) mould.tube({ kind: "cloth", colour: pale }, [[side * 13, -2.4 + fringe * 1.6, 3], [side * 16, -0.6 + fringe * 1.7, 3]], 0.6, 4);
});
const drawScarf = (context: Paint, team: 0 | 1, x: number, y: number, turn: number, seed: number, now: number, joy: number): void => {
    const swing = Math.sin(phaseOf(`scarves ${team}`, 1 / (330 - joy * 190), now) + seed * 40) * (1 + joy * 0.8);
    showToy(context, scarf(team), x + swing * 2.4, y - joy * 6, { turn: turn + swing * 0.2, size: 1 + 0.12 * joy });
};

const lostBall = flatToy("goal lost ball", [40, 40], (mould) => football(mould, dusk("#e9e2d2", 0.2)));
const tub: Wanted = {
    key: "goal tub", box: [97, 70, -3, -20.5], floats: true,
    build: (toys) => {
        toys.put(model("goal tub", (mould) => {
            mould.lathe({ kind: "wood", colour: dusk("#c08a55", 0.2), along: 2 }, 0, 0, -5, eased([[0, 0], [20, 0], [25, 18], [22.6, 18], [18, 3], [0, 3]], [0, 2, 1, 1, 1, 0]), 32);
            for (const up of [3, 11]) mould.tube(iron, ringOf(21.4 + up * 0.22, up - 1, 30), 1, 5);
        }), 0, 0);
        toys.put(person({ build: 0, legs: "floor", arms: "reach", shirt: "#c8603f", trousers: "#3f5f86", skin: dusk("#cf9364", 0.14), head: "cap", hat: "#c23f3a", up: 0.3 }), 4, 2, { z: 3, turn: 1.05, size: 1.42 });
        toys.put(model("goal net", (mould) => {
            mould.tube(bamboo, [[6, 0, 25], [32, 0, 19], [58, 0, 8]], 1.4, 6);
            mould.tube(iron, ringOf(10, 0, 20).map(([x, y]): Vec => [68 + x, y, 6]), 1, 5);
            for (let strand = 0; strand < 8; strand++) mould.tube({ kind: "cloth", colour: "#d9d2bd" }, curve([68 + Math.cos(strand * 0.785) * 10, Math.sin(strand * 0.785) * 10, 6], [68 + Math.cos(strand * 0.785) * 8, Math.sin(strand * 0.785) * 8, -1], [68, 0, -6], 4), 0.5, 4);
        }), 4, 2, { turn: 2.62 });
    },
};

const twinkles = Array.from({ length: 24 }, (_, at) => openSea(at, 31));
const drawShimmer = (context: Paint, now: number): void => {
    drawStill(context, "splash goal moon", [44, 818, 60, 60], (still) => {
        const disc = still.createRadialGradient(-6, -8, 4, 0, 0, 25);
        for (const [stop, tone] of [[0, "#fff6d2"], [0.7, "#e8dcaa"], [1, "#9fae98"]] as const) disc.addColorStop(stop, tone);
        still.fillStyle = disc;
        for (const [from, to] of [[-24, 7], [9, 13], [15, 18.5], [20.5, 23]]) {
            const edge = (y: number, side: number): Flat => [side * Math.sqrt(24.2 ** 2 - y * y) + (0.3 + (y + 24) * 0.05) * Math.sin(y * 0.66), y];
            still.beginPath();
            for (let step = 0; step <= 40; step++) still.lineTo(...edge(from + ((to - from) * step) / 40, 1));
            for (let step = 40; step >= 0; step--) still.lineTo(...edge(from + ((to - from) * step) / 40, -1));
            still.fill();
        }
    });
    context.save();
    context.translate(44 + 1.2 * Math.sin(now / 900), 844);
    context.scale(1 + 0.1 * Math.sin(now / 520), 1);
    drawStill(context, "splash goal moonlight", [0, 29, 88, 78], (still) => {
        for (let row = 0; row < 14; row++) {
            still.save();
            still.globalAlpha *= 1 - row / 14.5;
            still.translate((luck(row, 3) - 0.5) * 22, row * 4 - 29);
            still.scale(1, 0.2);
            for (const part of [0.6, 0.8, 1]) drawGlow(still, 0, 0, part * 22 * (0.9 + 0.8 * luck(row, 7)), "#f3e4b0");
            still.restore();
        }
    });
    context.restore();
};
export const drawHarbour = (context: Paint, now: number, joys: readonly [number, number]): void => inMood(harbourMood, () => {
    drawShimmer(context, now);
    for (const [at, [x, y]] of twinkles.entries()) {
        const shown = Math.sin(now / 900 + at * 2.4) ** 3;
        if (shown <= 0.02) continue;
        context.globalAlpha = 0.5 * shown;
        context.fillStyle = at % 3 ? "#9fd0d6" : lampTone;
        context.beginPath();
        context.ellipse(x + Math.sin(now / 1700 + at) * 4, y, 7 + 5 * shown, 1.3, 0, 0, whole);
        context.fill();
    }
    context.globalAlpha = 1;
    for (const [boat, { x, y, way }] of boats.entries()) {
        const team = x < 960 ? 0 : 1;
        const joy = joys[team];
        const beat = now / 1500 + boat * 1.9;
        context.save();
        context.translate(x + (way ? Math.sin(beat) * 1.6 : 0), y + (way ? 0 : Math.sin(beat) * 1.6) - joy * 1.5);
        context.rotate(Math.sin(beat * 0.8 + 1) * 0.01 + Math.sin(now / 260) * 0.012 * joy);
        showToy(context, boatToy(boat), 0, 0, { others: () => boats.map((_, other) => boatToy(other)) });
        for (const [at, seat] of seats[boat].entries()) if (seat.isHolding) drawScarf(context, team, seat.x, seat.y - seat.lift, way ? seat.turn : seat.turn - Math.PI, luck(at, boat), now, joy);
        context.restore();
    }
    for (const [at, [x, y, , turn = 0]] of pierFans.entries()) if (at % 3 === 1) drawScarf(context, x < 960 ? 0 : 1, x, y - 23, turn, luck(at, 1), now, joys[x < 960 ? 0 : 1]);
    const rock = Math.sin(now / 1400);
    showToy(context, noodleBoat, 139, 946 + rock * 1.4, { turn: 0.04 + Math.sin(now / 1900) * 0.014 });
    drawPlume(context, "#c6d2de", 188, 918 + rock, now, 0.5);
    for (const [x, y, turn] of [[1716, 940, 0], [1878, 862, 1.2]]) showToy(context, lostBall, x + 3 * Math.sin(now / 1300 + turn), y + Math.sin(now / 850 + turn) * 1.4, { turn: turn + Math.sin(now / 2100) * 0.5 });
    showToy(context, tub, 1800, 906 + Math.sin(now / 1100) * 1.5, { turn: Math.sin(now / 1500) * 0.09 });
    for (const [at, x] of [132, 1788, 132, 1788].entries()) {
        const y = at < 2 ? 246 : 846;
        showToy(context, flagStick, x, y);
        flagToy(context, teams[at % 2 ? 1 : 0], x + 2, y - 50, now, { wide: 36, high: 22, drop: 6, way: at % 2 ? -1 : 1, seed: at });
    }
    for (const [x, y, high] of masts) drawGlow(context, x, y - high * 0.75 - 3, 74 + 3 * Math.sin(now / 400 + x), flood);
});
const flagStick = flatToy("goal flag stick", [20, 90, 30], (mould) => {
    mould.tube(bamboo, [[0, -66, 0], [0, 0, 0]], 2, 7);
    mould.ball(brass, 0, -67, 0, 3.4);
});

export const goalToy = (context: Paint, team: 0 | 1, colour: string, x: number, half: number, deep: number, mouth: number): boolean => {
    const way = team ? 1 : -1;
    return showToy(context, flatToy(`goal frame ${team} ${half}`, [deep + 20, mouth + 36, 0, way * (deep / 2 + 1)], (mould) => {
        mould.box({ kind: "felt", colour: dusk(toned(colour, "#33424a", 0.62), 0.1) }, (way * deep) / 2, 0, -4, deep, half * 2, 2, 0.5);
        mould.box({ kind: "painted", colour: dusk("#d9d6c8", 0.2) }, way * -2, 0, -2.4, 4, half * 2, 1, 0.2);
        const pipe: Skin = { kind: "enamel", colour: dusk(colour, 0.1) };
        mould.tube(pipe, softly([[0, -half - 3], [way * (deep + 3), -half - 3], [way * (deep + 3), half + 3], [0, half + 3]], 10).map(([a, b]): Vec => [a, b, 3]), 3, 8);
        for (const side of [-1, 1]) {
            if (half < mouth / 2) mould.box({ kind: "painted", colour: dusk("#efe8d8", 0.16) }, way * 3.5, (side * (half + mouth / 2)) / 2, -2, 7, mouth / 2 - half + 1, 7, 1.6);
            mould.lathe({ kind: "enamel", colour: dusk("#f2ecdc", 0.1) }, way * 4, side * (half + 6), -2, eased([[0, 0], [9, 0], [9, 11], [0, 12]], [0, 1, 3, 0]), 24);
            mould.lathe(pipe, way * 4, side * (half + 6), 9.4, eased([[0, 0], [5, 0], [4.4, 2.6], [0, 3]], [0, 0.8, 1, 0]), 18);
        }
    }), x, middle);
};
const scoreFrame = (lit: number): Wanted => flatToy(`goal score ${lit}`, [307, 87, -10.5, -0.5], (mould) => {
    for (const side of [-1, 1]) mould.tube(bamboo, [[side * 128, 0, -10], [side * 128, 46, -10]], 5, 10);
    mould.slab({ kind: "wood", colour: lit ? "#b8803a" : "#7d5a3c", along: 1 }, [softly([[-150, 0], [-150, -30], [150, -30], [150, 30], [-150, 30], [-150, 0]], 7)], -8, 9, 2.4);
    mould.slab({ kind: "clay", colour: "#1d2430" }, [softly([[-146, 0], [-146, -24], [146, -24], [146, 24], [-146, 24], [-146, 0]], 6)], 0.4, 1.4, 0.6);
    for (let bulb = 0; bulb < 30; bulb++) mould.ball({ kind: "glow", colour: "#ffd98a", glow: (bulb + lit) % 2 ? 0.08 : 0.5 }, -140 + (bulb % 15) * 20, bulb < 15 ? -27 : 27, 2, 2.6);
});
export const scoreToy = (context: Paint, golden: boolean, now: number): boolean => showToy(context, scoreFrame(golden ? 1 + (Math.floor(now / 320) % 2) : 0), 960, 98, { others: () => [0, 1, 2].map(scoreFrame) });

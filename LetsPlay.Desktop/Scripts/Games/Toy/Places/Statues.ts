import type { Point } from "../../Contract.ts";
import { disc } from "../../Scenery.ts";
import { alpha, colours, drawGlow, terrain } from "../../Theme.ts";
import { horse } from "../Beasts.ts";
import type { Diorama } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { person } from "../Folk.ts";
import { harp, instrument, paving } from "../Indoors.ts";
import { curve, model } from "../Models.ts";
import type { Flat, Mould, Skin } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { fountain, of, softly, streetLamp } from "../Outdoors.ts";
import { balustrade, bandStage, clippedHedge, dancer, frozen, gilt, gildedLeaf, hedgeGiraffe, newelHigh, orangeTree, sprig, stateCoach, sunKing } from "../ParkLand.ts";
import { archway, facade, fieldstone, graded, luck, timber, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import { rise } from "../Stage.ts";
import { drawToy, drawToyLayer, inMood } from "../Toys.ts";
import type { Box, Build } from "../Toys.ts";

const golden: Partial<Mood> = { tint: [0.78, 0.68, 0.6], dome: [0.37, 0.37, 0.46], front: 2, contrast: 1.12, richness: 1.04, pool: [960, 560, 1250, 0.34] };
const moonlit: Partial<Mood> = { tint: [0.36, 0.52, 0.92], front: 2, contrast: 1.16, richness: 0.9, pool: [960, 560, 1250, 0.4] };

const hedging = { side: "#3f6b42", crown: "#6a9650", leaves: ["#86ae58", "#648a4a", "#9abf66"] };
const lawns = [[206, 138], [1054, 138], [206, 612], [1054, 612]] as const;
const [lawnWide, lawnHigh] = [660, 362];
const middle: Point = { x: 960, y: 556 };
const terrace = 9;
const railing = [[[58, false], [152, true], [326, false], [500, true]], [[690, true], [830, false], [972, true], [1100, false]]] as const;
const lamps = [...railing.flat().filter(([, isLit]) => isLit).map(([y]) => [92, y, terrace + newelHigh] as const), [258, 122, 0], [694, 121, 0], [1112, 121, 0], [1702, 124, 0]] as const;
const piers = [470, 706] as const;
const basins = [[42, 336], [42, 812]] as const;

const rose = (): Mould => model("statues rose", (mould) => {
    for (const [x, y] of [[-4.4, 1.6], [4, 2.6], [0.6, -4]] as const) mould.ball({ kind: "clay", colour: "#5c8f4c" }, x, y, 1.4, 3.4, 2.4, 1.2);
    mould.ball({ kind: "clay", colour: "#ffffff", tint: 1 }, 0, 0, 3.4, 4.4, 4.2, 3.2);
    for (let petal = 0; petal < 5; petal++) mould.ball({ kind: "clay", colour: "#ffffff", tint: 1 }, Math.cos((petal / 5) * whole) * 2.6, Math.sin((petal / 5) * whole) * 2.6, 4.6, 2.5, 2.4, 2.4);
    mould.ball({ kind: "clay", colour: "#ffffff", tint: 1 }, 0, 0, 6.6, 1.9, 1.9, 1.5);
});
const tulip = (): Mould => model("statues tulip", (mould) => {
    mould.tube({ kind: "clay", colour: "#5c8f4c" }, [[0, 0, 0], [0.4, 0, 7]], 0.9, 6);
    for (const side of [-1, 1]) mould.tube({ kind: "clay", colour: "#6fa257" }, curve([0, 0, 0], [side * 3, 0, 4], [side * 3.6, 0, 8], 5), (share) => 1.7 - 1.5 * share, 5);
    mould.lathe({ kind: "clay", colour: "#ffffff", tint: 1 }, 0.4, 0, 6.4, eased([[0, 0], [3.6, 1], [4.2, 5], [2.6, 8.4], [0, 6]], [0, 2, 2, 0.6, 0]), 14);
});
const lavender = (): Mould => model("statues lavender", (mould) => {
    for (let stalk = 0; stalk < 5; stalk++) {
        const [turn, out] = [stalk * 1.3, stalk ? 4.4 : 0];
        mould.tube({ kind: "clay", colour: "#7d9a62" }, [[0, 0, 0], [Math.cos(turn) * out, Math.sin(turn) * out, 6]], 0.6, 4);
        mould.ball({ kind: "clay", colour: "#ffffff", tint: 1 }, Math.cos(turn) * out * 1.2, Math.sin(turn) * out * 1.2, 8, 1.7, 1.7, 3.2);
    }
});

const oval = (x: number, y: number, wide: number, high: number, from = 0, to = whole, sides = 72): Flat[] => Array.from({ length: sides + Number(to - from < whole) }, (_, side) => [x + Math.cos(from + ((to - from) * side) / sides) * wide, y + Math.sin(from + ((to - from) * side) / sides) * high]);
const rounded = (left: number, top: number, wide: number, high: number, round: number): Flat[] => softly([[left + wide / 2, top], [left + wide, top], [left + wide, top + high], [left, top + high], [left, top], [left + wide / 2, top]], [0, round, round, round, round, 0]).slice(0, -1);

const layBeds = (toys: Diorama, tone: (colour: string) => string) => {
    const { loose } = toys;
    const box: Skin = { kind: "foliage", colour: hedging.crown };
    const earth: Skin = { kind: "felt", colour: tone("#7b5442") };
    const plant = (mould: Mould, x: number, y: number, z: number, colour: string, seed: number, size = 1) => toys.copy(mould, placed(moved(x, y, z), spun((luck(91, seed) - 0.5) * 1.2), sized(size * (0.86 + 0.3 * luck(93, seed)))), tone(colour));

    const [ringX, ringY] = [536, 319];
    for (let quarter = 0; quarter < 4; quarter++) {
        const [from, to] = [(quarter * Math.PI) / 2 + 0.11, ((quarter + 1) * Math.PI) / 2 - 0.11];
        const part = (outer: number, inner: number, slack: number): Flat[] => [...oval(ringX, ringY, 168 * outer, 112 * outer, from + slack, to - slack, 22), ...oval(ringX, ringY, 168 * inner, 112 * inner, from + slack, to - slack, 22).toReversed()];
        loose.slab(box, [part(1.07, 0.65, 0), part(0.985, 0.735, 0.05)], -1, 7, 2);
        loose.slab(earth, [part(1, 0.72, 0.03)], -1, 3, 1);
        for (let row = 0; row < 2; row++) for (let place = 0; place < 9 - row * 2; place++) {
            const turn = from + 0.12 + ((place + 0.5) / (9 - row * 2)) * (to - from - 0.24);
            const out = row ? 0.8 : 0.92;
            plant(rose(), ringX + Math.cos(turn) * 168 * out, ringY + Math.sin(turn) * 112 * out, 1.6, of(["#e9788f", "#f3b9c4", "#d94f63", "#f5dcc4"], quarter * 5 + place * 3 + row), quarter * 40 + row * 10 + place, 1.1);
        }
    }
    for (let leaf = 0; leaf < 8; leaf++) {
        const turn = (leaf * Math.PI) / 4;
        loose.within(placed(moved(ringX + Math.cos(turn) * 44, ringY + Math.sin(turn) * 30), spun(Math.atan2(Math.sin(turn) * 30, Math.cos(turn) * 44))), () => { loose.slab(box, [oval(0, 0, 24, 9, 0, whole, 26)], -1, 6, 2.4); loose.slab({ kind: "foliage", colour: tone("#c9d27a") }, [oval(0, 0, 15, 3.4, 0, whole, 20)], 4, 1.8, 0.8); });
    }
    loose.slab(box, [oval(ringX, ringY, 16, 13, 0, whole, 30)], -1, 6, 2);
    for (let place = 0; place < 7; place++) plant(rose(), ringX + (place ? Math.cos(place) * 9 : 0), ringY + (place ? Math.sin(place) * 7 : 0), 4, place ? "#f5dcc4" : "#d94f63", place + 300, 0.9);

    const [knotX, knotY] = [1384, 319];
    loose.slab(earth, [rounded(knotX - 200, knotY - 116, 400, 232, 22)], -1, 2.6, 0.8);
    loose.slab(box, [rounded(knotX - 210, knotY - 126, 420, 252, 30), rounded(knotX - 190, knotY - 106, 380, 212, 18)], -1, 7.4, 2.4);
    for (const side of [-1, 1]) loose.slab(box, [oval(knotX + side * 62, knotY, 128, 88), oval(knotX + side * 62, knotY, 108, 68)], -1, 7 + side * 0.5, 2.4);
    for (const x of [-200, 0, 200]) for (const y of [-116, 116]) loose.lathe(box, knotX + x, knotY + y, 0, eased([[0, 0], [17, 0], [15, 7], [6, 11], [0, 11.6]], [0, 2, 4, 3, 0]), 28);
    for (let row = 0; row < 14; row++) for (let place = 0; place < 26; place++) {
        const seed = row * 26 + place;
        const [x, y] = [(place - 12.5 + (row % 2 ? 0.25 : -0.25)) * 14.4 + (luck(71, seed) - 0.5) * 5, (row - 6.5) * 14.6 + (luck(73, seed) - 0.5) * 5];
        const reach = [-1, 1].map((side) => Math.hypot((x - side * 62) / 118, y / 78));
        if (reach.every((far) => Math.abs(far - 1) > 0.115)) plant(lavender(), knotX + x, knotY + y, 1.4, ["#e7a6bd", "#8d79c4", "#ecc35e"][reach.filter((far) => far < 1).length], seed + 400, 1.1);
    }

    const [rowX, rowY] = [536, 793];
    for (const [row, colour] of ["#d94f4f", "#ecb542", "#f3ead8", "#ee95b0", "#ea7f45"].entries()) {
        const [half, y] = [196 - Math.abs(row - 2) * 26, rowY - 104 + row * 48];
        loose.slab(box, [rounded(rowX - half, y - 13, half * 2, 32, 15)], -1, 4.6, 1.6);
        loose.slab(earth, [rounded(rowX - half + 5, y - 8, half * 2 - 10, 22, 10)], 2, 2.2, 0.6);
        for (let line = 0; line < 2; line++) for (let place = 0; place < (half * 2 - 30) / 15; place++) plant(tulip(), rowX - half + 18 + place * 15 + line * 7, y - 2 + line * 9, 3.4, colour, row * 60 + place * 2 + line + 700);
    }

    const [starX, starY] = [1384, 793];
    const at = (turn: number, reach: number): Flat => [starX + Math.cos(turn) * reach * 1.6, starY + Math.sin(turn) * reach];
    for (let point = 0; point < 8; point++) {
        const turn = (point * Math.PI) / 4;
        const leaf = (grown: number): Flat[] => { const [homeX, homeY] = at(turn, 74); return Array.from({ length: 36 }, (_, side): Flat => { const [along, across] = [Math.cos((side / 36) * whole), Math.sin((side / 36) * whole)]; const [x, y] = at(turn + across * 0.27 * (1 - along * 0.3), 76 + along * 48 * (1 - 0.16 * across * across)); return [homeX + (x - homeX) * grown, homeY + (y - homeY) * grown]; }); };
        loose.slab(box, [leaf(1.14)], -1, 5.4, 2);
        loose.slab(earth, [leaf(0.9)], 2.4, 2.6, 0.6);
        for (let flower = 0; flower < 15; flower++) {
            const reach = 44 + (flower / 15) * 66;
            const spread = 0.2 * Math.min((reach - 28) / 40, (124 - reach) / 56);
            plant(rose(), ...at(turn + ((flower % 3) - 1) * spread, reach), 3.4, point % 2 ? "#edbd4e" : "#f3ead8", point * 20 + flower + 1000, 0.86);
        }
    }
    loose.lathe(box, starX, starY, 0, eased([[0, 0], [26, 0], [24, 6], [12, 12], [0, 13]], [0, 2, 4, 4, 0]), 34);
};

const layField = (toys: Diorama, isFrozen: boolean, tone: (colour: string) => string) => {
    const { loose } = toys;
    loose.box({ kind: "sand", colour: isFrozen ? "#b9b1ad" : "#c4b9a4" }, 960, 540, -5, 2100, 1300, 5, 0);
    for (const [lawn, [left, top]] of lawns.entries()) {
        const [x, y] = [left + lawnWide / 2, top + lawnHigh / 2];
        loose.box({ kind: "grass", colour: "#6f9d52" }, x, y, -3, lawnWide - 24, lawnHigh - 24, 3.5, 0);
        for (let stripe = 0; stripe < 6; stripe++) loose.box({ kind: "grass", colour: "#7dac5c" }, lawn % 3 ? x : left + 39 + stripe * 106, lawn % 3 ? top + 40 + stripe * 56.4 : y, -2, lawn % 3 ? lawnWide - 24 : 53, lawn % 3 ? 28 : lawnHigh - 24, 2.8, 0);
        clippedHedge(toys, [rounded(left, top, lawnWide, lawnHigh, 42), rounded(left + 12, top + 12, lawnWide - 24, lawnHigh - 24, 32).toReversed()], { ...hedging, high: 7, step: 17, seed: lawn * 3 + 5 });
    }
    layBeds(toys, tone);

    const { x, y } = middle;
    loose.lathe({ kind: "stone", colour: "#a8937c" }, x, y, -2, eased([[0, 0], [116, 0], [116, 2.4], [0, 2.4]], [0, 0.4, 0.8, 0]), 90);
    for (let slab = 0; slab < 34; slab++) loose.within(placed(moved(x, y), spun((slab / 34) * whole)), () => loose.slab({ kind: "stone", colour: of(["#dcc9a8", "#cdb896", "#e4d3b6", "#d3bd9c"], Math.floor(luck(11, slab) * 3.99)) }, [[[102.6, -9], [115.4, -10.2], [115.4, 10.2], [102.6, 9]]], 0, 1.6, 0.7));
    loose.lathe({ kind: "stone", colour: "#cdb793" }, x, y, 0, eased([[0, 0], [101, 0], [101, 1], [0, 1]], [0, 0.2, 0.4, 0]), 80);
    loose.lathe({ kind: "painted", colour: isFrozen ? "#9a8d86" : "#a8695a" }, x, y, 0.3, eased([[78, 0], [94, 0], [94, 1.2], [78, 1.2]], 0.3), 80);
    for (let stud = 0; stud < 24; stud++) loose.within(placed(moved(x, y, 1), spun((stud / 24) * whole)), () => loose.slab(isFrozen ? frozen : gilt, [[[80, 0], [86, -4.4], [92, 0], [86, 4.4]]], 0, 0.9, 0.4));
    loose.within(placed(moved(x, y, 0.8), sized(1.42, 1.42, 1)), () => sunKing(loose, isFrozen ? { kind: "metal", colour: "#c9d2e6" } : { kind: "painted", colour: "#e6ae48" }, { kind: "painted", colour: isFrozen ? "#5f6f98" : "#94582c" }));

    for (let row = 0; row < 45; row++) for (const side of [0, 1]) loose.box({ kind: "painted", colour: (row + side) % 2 ? "#33304a" : "#efe6d6" }, 1792 + side * 24, row * 24 + 12, -2, 23.4, 23.4, 3, 0.7);
    paving(toys, "tiles", [1829, -10, 1940, 1090], { tones: ["#d8c6ac", "#cdb99d", "#e0d0b8"], grout: "#a08d78", size: 30, z: -2.4, seed: 5 });
    loose.box({ kind: "felt", colour: tone("#a63446") }, 1880, 580, -1, 98, 214, 3.4, 0.8);
    for (const side of [-1, 1]) loose.box({ kind: "felt", colour: tone("#dcaa4c") }, 1880, 580 + side * 98, -1, 98, 7, 3.9, 0.6);
    for (let pebble = 0; pebble < 240; pebble++) {
        const [pebbleX, pebbleY] = [112 + luck(31, pebble) * 1660, 100 + luck(33, pebble) * 900];
        if (lawns.every(([left, top]) => pebbleX < left - 4 || pebbleX > left + lawnWide + 4 || pebbleY < top - 4 || pebbleY > top + lawnHigh + 4) && Math.hypot(pebbleX - x, pebbleY - y) > 122) toys.copy(fieldstone(pebble % 6), placed(moved(pebbleX, pebbleY, -0.4), sized(0.16 + 0.2 * luck(35, pebble), 0.16 + 0.16 * luck(37, pebble), 0.12), spun(pebble)), of(["#e2cba4", "#ad9270", "#d2b78e"], pebble));
    }
};

const pane = (isLit: boolean): Mould => model(`statues pane${isLit}`, (mould) => facade(mould, 0, 0, 0, () => {
    mould.slab({ kind: "stone", colour: "#e2cfae" }, [archway(46, 74), archway(36, 68)], -1, 5, 1.4);
    mould.slab(isLit ? { kind: "glow", colour: "#f0a846", glow: 0.42 } : { kind: "glass", colour: "#4a5f92" }, [archway(36, 68)], -1, 2, 0.4);
    for (const x of [-8.6, 0, 8.6]) mould.box({ kind: "painted", colour: "#f1e4cb" }, x, -32, 0.6, 2, 64, 1.8, 0.6);
    for (const up of [16, 32, 48]) mould.box({ kind: "painted", colour: "#f1e4cb" }, 0, -up, 0.6, 35, 2, 1.8, 0.6);
}));
const dancers = [[328, 0, 1.06], [486, 4, 1.02], [602, 1, 1.08], [778, 5, 1.04], [1172, 2, 1.08], [1344, 3, 1.04]] as const;
const niches = dancers.map(([x]) => x);
const layBorders = (toys: Diorama, isFrozen: boolean) => {
    const { loose } = toys;
    loose.box({ kind: "painted", colour: "#d3b48a" }, 960, 34, -2, 2100, 16, 130, 1);
    for (let window = 0; window < 24; window++) toys.copy(pane(!isFrozen), moved(30 + window * 82, 43, 3));
    const notched: Flat[] = [[112, 66], [1772, 66], [1772, 97], ...niches.toReversed().flatMap((x) => Array.from({ length: 11 }, (_, step): Flat => [x + Math.cos((step / 10) * Math.PI) * 29, 98 - Math.sin((step / 10) * Math.PI) * 23])), [112, 97]];
    const hedge = { ...hedging, high: 40 };
    clippedHedge(toys, [softly([[960, 66], ...notched.slice(1), notched[0], [960, 66]], [0, 9, 9, ...niches.flatMap(() => [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3]), 9, 9, 0]).slice(0, -1)], { ...hedge, seed: 21, step: 13 });
    clippedHedge(toys, [rounded(108, 1031, 1664, 70, 12)], { ...hedge, high: 36, seed: 31, step: 13 });
    for (let flower = 0; flower < 70; flower++) toys.copy(rose(), placed(moved(122 + flower * 23.6 + luck(41, flower) * 12, 1038 + luck(43, flower) * 14, 36), sized(1.4), spun(flower)), isFrozen ? "#c4cbe0" : of(["#e9788f", "#f3b9c4", "#f5dcc4"], flower));
    clippedHedge(toys, [rounded(1862, 372, 40, 34, 12)], { ...hedge, high: 26, seed: 41, step: 12 });
    for (let mat = 0; mat < 180; mat++) {
        const x = 124 + mat * 9.2;
        toys.copy(sprig(4 + (mat % 4), 13, 34), placed(moved(x, 76 + luck(45, mat) * 6, 40.2), spun(mat)), of(["#769f55", "#668f4e"], mat));
    }
};

const kingChair = (isFrozen: boolean): Mould => model(`statues chair${isFrozen}`, (mould) => {
    const [gold, red]: Skin[] = isFrozen ? [frozen, { kind: "clay", colour: "#aeb7cb" }] : [gilt, { kind: "felt", colour: "#8f2a40" }];
    mould.box(gold, 0, 0, 0, 46, 36, 3.4, 1.2);
    for (const x of [-13, 13]) for (const y of [-9, 9]) mould.tube(gold, [[x, y, 3], [x * 0.94, y * 0.94, 10]], 2.2, 8);
    mould.box(gold, 0, 0, 9, 32, 25, 4, 1.4);
    mould.box(red, 0, 1, 12, 27, 22, 4, 1.8);
    facade(mould, 0, -12, 14, () => {
        mould.slab(gold, [oval(0, -27, 20, 28, 0, whole, 40)], -3, 5, 1.8);
        mould.slab(red, [oval(0, -27, 15, 22, 0, whole, 40)], 1.4, 2.2, 0.9);
        for (const x of [-7, 0, 7]) mould.ball(gold, x, -56 + Math.abs(x) * 0.5, 0, 3.2);
    });
    for (const side of [-1, 1]) mould.tube(gold, curve([side * 16, -10, 27], [side * 20, 2, 27], [side * 16, 12, 12], 9), 2.3, 8);
});

const layTerrace = (toys: Diorama) => {
    const { loose } = toys;
    for (const [right, high] of [[106, 4.4], [100, terrace]] as const) loose.box({ kind: "stone", colour: "#b9b6b0" }, right / 2 - 30, 540, -4, right + 60, 1200, high + 4, 1.4);
    paving(toys, "blocks", [-8, -10, 84, 1090], { tones: ["#b4b4b3", "#a6a9ab", "#c1bfb9"], grout: "#7f8286", size: 25, z: 6.6, seed: 9 });
    for (const posts of railing) balustrade(toys, 92, posts, terrace, "#cfcac0");
};

const marbled: Look = { shirt: "#cfd3dc", trousers: "#c6cbd6", shoes: "#bcc2cf", skin: "#d6d9e1", hair: "#cdd1da", hat: "#c6cbd6" };
const chilled = (isFrozen: boolean) => (colour: string): string => (isFrozen ? graded([colour, "#b6c4de"], 5)[2] : colour);
const layThings = (toys: Diorama, isFrozen: boolean) => {
    const { loose } = toys;
    const [gold, hued] = [isFrozen ? frozen : gilt, chilled(isFrozen)];
    const tubbed = { tint: hued("#5f9250"), other: hued("#e9e2d4") };
    const folk = (look: Look, x: number, y: number, z: number, size: number, turn = 0) => toys.put(person(isFrozen ? { ...look, ...marbled } : look), x, y, { z, size, turn });
    for (const [x, pose, size] of dancers) toys.put(dancer(pose, isFrozen ? undefined : "plinth"), x, 111, { size, tint: "#e6dfd6" });
    for (const [x, kind] of [[176, 0], [404, 1], [544, 2], [1256, 1], [1428, 0], [1750, 2]] as const) toys.put(orangeTree(kind, isFrozen), x, 112, { size: 0.92 + 0.08 * (kind % 2), ...tubbed });

    toys.put(stateCoach(isFrozen), 1510, 118, { size: 0.98 });
    folk({ legs: "sit", arms: "steer", shirt: "#8a2f45", trousers: "#efe3cc", head: "top", hat: "#8a2f45", hair: "#efe6d2", skin: "#f0c39c" }, 1545, 117, 27, 0.86, -0.9);
    for (const [x, y] of [[1612, 106], [1620, 121]] as const) toys.put(horse(1), x, y, { size: 1.02 });

    for (const [x, y] of basins) toys.put(fountain(), x, y, { size: 0.58, z: terrace, tint: "#d3cbbd" });
    toys.put(bandStage(isFrozen), 49, 578, { size: 0.94, z: 9 });
    const wig = { head: "bun", hair: "#efe6d2" } as const;
    folk({ ...wig, arms: "carry", shirt: "#8a2f45", trousers: "#efe3cc", skin: "#f7d0ae" }, 32, 570, 20, 0.9, 0.2);
    folk({ ...wig, arms: "clap", shirt: "#3f6a8f", trousers: "#efe3cc", skin: "#cf9364" }, 67, 569, 20, 0.9, -0.2);
    for (const x of [26, 58]) loose.post({ kind: "wood", colour: "#6f4a34" }, x, 589, 20, 7, 11, 1);
    folk({ ...wig, legs: "sit", arms: "carry", shirt: "#4f7d5a", trousers: "#efe3cc", skin: "#ecb98f" }, 26, 591, 20, 0.94);
    folk({ ...wig, legs: "sit", arms: "reach", shirt: "#c58a3a", trousers: "#efe3cc", skin: "#a0673f" }, 58, 591, 20, 0.94, 0.4);
    toys.put(instrument(2), 27, 600, { size: 0.42, z: 20 });
    toys.put(harp(), 75, 598, { size: 0.5, z: 20, tint: "#8a5a34" });
    toys.put(instrument(2), 39, 579, { size: 0.26, z: 40, turn: 0.2, leaning: 0.9 });
    loose.tube(gold, [[57, 575, 46], [77, 577, 44]], 0.9, 6);

    toys.put(hedgeGiraffe(), 1879, 382, { size: 1.04, tint: "#7aa858", other: "#3f6d40", z: 24 });
    const [ladderX, ladderY] = [1846, 372];
    for (const side of [-5, 5]) loose.tube(timber, [[ladderX + side, ladderY, 0], [ladderX + 16 + side * 0.7, ladderY - 6, 116]], 1.7, 7);
    for (let rung = 0; rung < 8; rung++) { const share = (rung + 0.6) / 8.6; loose.tube(timber, [[ladderX - 5 + 16 * share, ladderY - 6 * share, 116 * share], [ladderX + 5 + 16 * share, ladderY - 6 * share, 116 * share]], 1.2, 6); }
    folk({ arms: "reach", head: "straw", hat: "#e0bb6c", shirt: "#4f7fa6", trousers: "#6f5a48", apron: "#7a9a5a", beard: "moustache", hair: "#a55f3d" }, 1848, 402, 0, 1.06, 0.5);

    for (const y of piers) {
        loose.box({ kind: "stone", colour: hued("#d8c5a6") }, 1884, y, -2, 38, 30, 9, 2);
        loose.box({ kind: "stone", colour: hued("#e4d3b6") }, 1884, y, 5, 31, 25, 72, 1.8);
        loose.box({ kind: "stone", colour: hued("#d8c5a6") }, 1884, y, 76, 39, 32, 7, 2);
        loose.lathe(gold, 1884, y, 82, eased([[0, 0], [9, 0], [4, 5], [7, 9], [0, 9]], [0, 1, 2, 1, 0]), 24);
        loose.ball(isFrozen ? { kind: "glass", colour: "#a9bbe0" } : { kind: "glow", colour: "#ffbf66", glow: 0.55 }, 1884, y, 98, 12, 9, 9);
        loose.lathe(gold, 1884, y, 105, eased([[0, 0], [5, 0], [0, 8]], [0, 1, 0]), 14);
        toys.put(gildedLeaf(isFrozen), 1844, y + 6, { size: 1.1, turn: y < 500 ? 0.2 : -0.2 });
        folk({ shirt: "#a8344a", trousers: "#2f3d63", head: "peaked", hat: "#2f3d63", hair: "#6d4a35", beard: "moustache", arms: "lap" }, 1856, y + 38, 0, 1.06);
        loose.tube(timber, [[1842, y + 40, 0], [1842, y + 40, 78]], 1.3, 7);
        loose.within(moved(1842, y + 40, 78), () => facade(loose, 0, 0, 0, () => loose.slab(gold, [[[0, -16], [3.4, -6], [9, -8], [7, 2], [1.4, 1], [1.4, 5], [-1.4, 5], [-1.4, 1], [-6, 0], [-3.4, -6]]], -0.8, 1.6, 0.6)));
    }
    toys.put(kingChair(isFrozen), 1884, 598, { size: 1.55 });
    folk({ build: 2, legs: "sit", arms: "wave", shirt: "#5a3f86", trousers: "#efe3cc", head: "crown", hat: "#eab64a", hair: "#efe6d2", beard: "full", skin: "#f0c39c" }, 1884, 601, 4, 1.55, -0.35);
    toys.put(dancer(2), 1884, 838, { size: 1.1, tint: "#e6dfd6" });
    for (const [x, y, kind] of [[24, 214, 1], [62, 254, 2], [28, 470, 0], [30, 702, 0], [58, 922, 1], [24, 1000, 2], [1862, 166, 1], [1896, 210, 2], [1862, 902, 0], [1892, 966, 1]] as const) toys.put(orangeTree(kind, isFrozen), x, y, { size: 1.04, z: x < 110 ? 9 : 0, ...tubbed });
    for (const [x, y, z] of lamps) toys.put(streetLamp(1, !isFrozen), x, y, { size: 0.74, z, tint: "#46564f" });
};

const park = (isFrozen: boolean): Build => (toys) => {
    toys.top = 190;
    layField(toys, isFrozen, chilled(isFrozen));
    layBorders(toys, isFrozen);
    layTerrace(toys);
    layThings(toys, isFrozen);
    if (isFrozen) return;
    for (const [x, y, z] of [...lamps, ...piers.map((y) => [1872, y, 0] as const)]) toys.light([x, y + 10, z + 60], 250, "#ffbd72", 1.2);
    for (const [x, y] of [[960, 170], [960, 360], [960, 760], [960, 950], [536, 556], [1384, 556], [160, 556], [1760, 556]] as const) toys.light([x, y, 90], 330, "#ffbd72", 0.8);
};

const bow: Build = (toys) => toys.facing(0, 0, 0, () => {
    toys.loose.tube({ kind: "wood", colour: "#8a4f2c" }, curve([-10, 0, 0], [0, -3, 0], [10, 0, 0], 8), 0.8, 6);
    toys.loose.tube({ kind: "clay", colour: "#efdcb4" }, [[-10, 1, 0], [10, 1, 0]], 0.4, 5);
});
const rock = (context: CanvasRenderingContext2D, key: string, x: number, y: number, turn: number, box: Box, build: Build) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    inMood(golden, () => drawToy(context, key, 0, 0, box, build, { floats: true, steady: true }));
    context.restore();
};
export const drawPark = (context: CanvasRenderingContext2D, now: number, stillness: number): boolean => {
    const base = context.globalAlpha;
    context.globalAlpha = stillness < 1 ? base : 0;
    const isGold = drawToyLayer(context, "statuesGold", "gold", park(false), golden);
    context.globalAlpha = base * stillness;
    const isCold = drawToyLayer(context, "statuesMoon", "moon", park(true), moonlit);
    context.globalAlpha = base * (1 - stillness);
    if (isGold && isCold && stillness < 1) {
        for (const [x, y, z] of lamps) drawGlow(context, x, y - 46 - z * rise, 78 + 4 * Math.sin(now / 190 + x) * Math.sin(now / 430 + y), colours.warning);
        for (const y of piers) drawGlow(context, 1884, y - 75, 84 + 4 * Math.sin(now / 210 + y), colours.warning);
        for (const [place, [x, pose, size]] of dancers.entries()) rock(context, `statues dancer ${pose}`, x, 111, 0.075 * Math.sin(now / 260 + place * 1.7), [76, 74, 33], (toys) => toys.put(dancer(pose, "figure"), 0, 0, { size, tint: "#f0d3a6" }));
        for (const [x, y, beat, lean] of [[41, 543, 210, -0.6], [29, 581, 290, 0.14]] as const) rock(context, "statues bow", x + 4 * Math.sin(now / beat), y + Math.cos(now / beat), lean, [26, 12], bow);
        for (const [x, y] of basins) for (let drop = 0; drop < 14; drop++) {
            const [gone, turn] = [(now / 1100 + drop * 0.618) % 1, drop * 0.898];
            disc(context, alpha(terrain.cap, 0.9 * Math.sin(gone * Math.PI)), x + Math.cos(turn) * (6 + 24 * gone), y - 34 + Math.sin(turn) * (3 + 15 * gone) - 26 * gone * (1 - gone) + 24 * gone * gone, 1.9);
        }
    }
    context.globalAlpha = base;
    return isGold && isCold;
};

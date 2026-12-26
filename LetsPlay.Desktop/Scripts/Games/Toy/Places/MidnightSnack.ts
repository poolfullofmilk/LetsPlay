import type { Pillar, Rectangle } from "../../Contract.ts";
import type { Piece } from "../../MiniGames/MidnightSnack.ts";
import { drawGlow, font } from "../../Theme.ts";
import { mixed } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { measureOf } from "../Diorama.ts";
import { basket, books, boxed, china, clock, cup, cupboard, cushion, dish, drape, draped, flask, fruit, houseplant, jar, pan, panelling, stool, table, utensil, vase, vegetable, windowView } from "../Indoors.ts";
import { barrel } from "../IsleModels.ts";
import type { Front } from "../Kitchen.ts";
import { fronted, ironRange, openFridge } from "../Kitchen.ts";
import type { Flat, Mould, Skin } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { bin, of, ringOf, sack, steel, wheeled } from "../Outdoors.ts";
import { blurred, brass, facade, luck, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import { rise } from "../Stage.ts";
import { drawToy, inMood } from "../Toys.ts";

type Print = OffscreenCanvasRenderingContext2D;
type Hole = readonly [x: number, y: number, colour: string];
type Box = readonly [x: number, y: number, wide: number, deep: number];
type Thing = readonly [build: (variant: number) => Mould, variant: number, x: number, y: number, size: number, tint?: string, other?: string];
interface Kitchen {
    readonly laid: readonly [columns: number, rows: number, kind: Skin["kind"], gap: number];
    readonly tones: readonly string[];
    readonly grout: string;
    readonly front: string;
    readonly top: Skin;
    readonly wall: readonly string[];
    readonly cloth: string;
    readonly rug: readonly string[];
}

const [left, top, right, bottom, reach] = [84, 184, 1836, 972, 44];
export const kitchenAt = { clock: { x: 1262, y: 96 }, oven: { x: 1486, y: 166 }, tap: { x: 389, y: 97 } };
export const nightKitchen: Partial<Mood> = { tint: [0.6, 0.7, 0.98], front: 2.2, exposure: 1.06, contrast: 1.1, richness: 1.16, pool: [940, 560, 1350, 0.36] };
const skinned = (kind: Skin["kind"]) => (colour: string): Skin => ({ kind, colour });
const [wood, cloths, enamel, felt, painted] = [skinned("wood"), skinned("cloth"), skinned("enamel"), skinned("felt"), skinned("painted")];
const kitchens: readonly Kitchen[] = [
    { laid: [24, 11, "painted", 1.8], tones: ["#98a09f", "#919a9c", "#a0a7a3"], grout: "#6f7a80", front: "#c79f5c", top: wood("#b98656"), wall: ["#e2ddd0", "#7e9fc6", "#d5dbe0"], cloth: "#c4574a", rug: ["#8f6459", "#a8957c", "#66788c"] },
    { laid: [21, 20, "stone", 3], tones: ["#a8674e", "#a16149", "#ae6d53", "#9b5d46"], grout: "#8a6450", front: "#6f8f78", top: wood("#c29a66"), wall: ["#d9cbb0", "#cfbf9f", "#e2d5bb"], cloth: "#4f7fa3", rug: ["#5d7484", "#c4ae8a", "#8b5344"] },
    { laid: [24, 11, "painted", 1.8], tones: ["#5b8a91", "#659499"], grout: "#4c757c", front: "#c4483e", top: { kind: "metal", colour: "#93a1ad" }, wall: ["#e6d8c0", "#7fb0ae"], cloth: "#d9a441", rug: ["#7d6580", "#a48c62", "#8f7a92"] },
    { laid: [7, 19, "wood", 1.8], tones: ["#a5774b", "#9d7044", "#ab7e52", "#986c42"], grout: "#5e412a", front: "#7d9bb5", top: wood("#d0ab78"), wall: ["#e4d6bb", "#d3c3a2"], cloth: "#6f9468", rug: ["#738766", "#b9a67c", "#a9814f"] },
    { laid: [13, 6, "enamel", 5], tones: ["#4d4d63", "#48485d", "#525268"], grout: "#a08f74", front: "#35655a", top: enamel("#c8baa0"), wall: ["#d8ccb2", "#4a4a5c"], cloth: "#8c4152", rug: [] },
];
const [cream, dark, walnut] = [painted("#e6d9be"), skinned("clay")("#262c42"), wood("#7c5537")];
const [mug, planks] = ["#e6d3a6", ["#b07c4f", "#a8744a", "#b58356", "#9c6b43"]];

const around = (count: number, draw: (cos: number, sin: number, place: number) => void): void => {
    for (let place = 0; place < count; place++) draw(Math.cos((place / count) * whole), Math.sin((place / count) * whole), place);
};
const mouth = (half: number, deep: number): Flat[] => [[half, 0], ...Array.from({ length: 13 }, (_, step): Flat => [Math.cos((step / 12) * Math.PI) * half, deep - half + Math.sin((step / 12) * Math.PI) * half]), [-half, 0]];
const horseshoe = [...mouth(31, 43), ...mouth(23, 34).reverse()];
const wallOf = ([x, y]: Hole): number => (x < left + reach + 3 ? 0 : x > right - reach - 3 ? 2 : y < top + reach + 3 ? 3 : 1);
const outward = (hole: Hole, lift: number, from = reach) => ([along, out]: Flat): Flat => {
    const [x, y, wall] = [hole[0], hole[1], wallOf(hole)];
    return wall === 1 ? [x - along, y + from + out + lift] : wall ? [x + from + out, y + along + lift] : [x - from - out, y - along + lift];
};
const strew = (toys: Diorama, z: number, things: readonly Thing[], at = (x: number, y: number): Flat => [x, y]): void => {
    for (const [build, variant, x, y, size, tint, other] of things) toys.put(build(variant), ...at(x, y), { z, size, tint, other });
};

const layFloor = ({ loose }: Diorama, print: Print, look: number): void => {
    const { laid: [columns, rows, kind, gap], tones, grout, rug } = kitchens[look];
    const [wide, deep] = [(right - left) / columns, (bottom - top) / rows];
    loose.box(skinned("clay")(grout), 960, 580, -9, 1880, 900, 6, 1);
    for (let row = 0; row < rows; row++) for (let column = -1; column < columns; column++) {
        const shift = look === 1 ? (row % 2) / 2 : look === 3 ? 0.15 + 0.7 * luck(4, row * 2.3) : 0;
        const [from, to] = [Math.max(0, column + shift), Math.min(columns, column + 1 + shift)];
        if (to - from < 0.01) continue;
        loose.box({ kind, colour: of(tones, look === 2 ? row + column : Math.floor(luck(row * 0.7 + 3, column * 1.7) * 40)) }, left + ((from + to) / 2) * wide, top + (row + 0.5) * deep, -4, (to - from) * wide - gap, deep - gap, 4, look === 1 ? 1.5 : 0.8);
        if (column > 0 && row && (look === 4 || (look === 2 && (row + column) % 2))) loose.within(placed(moved(left + column * wide, top + row * deep, 0), spun(Math.PI / 4)), () => loose.box(enamel(look === 4 ? "#b39c74" : "#a9b8ae"), 0, 0, -3.6, look * 5 + 5, look * 5 + 5, 4, 0.8));
        if (look || column < 1 || !(column % 2) || row % 2) continue;
        print.save();
        print.translate(left + column * wide, top + (row + 1) * deep);
        for (const [far, thick, colour] of [[50, 9, "rgba(226,234,240,.14)"], [50, 3, "rgba(34,66,132,.3)"], [24, 5, "rgba(34,66,132,.2)"]] as const) {
            Object.assign(print, { strokeStyle: colour, lineWidth: thick, fillStyle: "rgba(34,66,132,.22)" }).beginPath();
            print.arc(0, 0, far, 0, whole);
            print.stroke();
        }
        for (let petal = 0; petal < 8; petal++) { print.rotate(Math.PI / 4); print.beginPath(); print.ellipse(37, 0, 9, 4, 0, 0, whole); print.fill(); }
        print.restore();
    }
    const oval = (tone: number, wideOut: number, deepOut: number, z: number, x = 960, y = 578, knots = 0) => loose.slab(felt(rug[tone]), [Array.from({ length: 56 + knots * 5 }, (_, step): Flat => { const turn = (step / (56 + knots * 5)) * whole; const lace = knots ? 5 * Math.abs(Math.sin((turn * knots) / 2)) : 0; return [x + Math.cos(turn) * (wideOut + lace), y + Math.sin(turn) * (deepOut + lace)]; })], z, 0.7, 0.4, 2, false);
    if (look === 1) for (const [tone, inset] of [[0, 0], [1, 12], [0, 20], [2, 62], [1, 70]] as const) {
        const [far, deepOut, round] = [620 - inset, 120 - inset, Math.max(10, 30 - inset * 0.5)];
        loose.slab(felt(rug[tone]), [eased([[960, 578 - deepOut], [960 + far, 578 - deepOut], [960 + far, 578 + deepOut], [960 - far, 578 + deepOut], [960 - far, 578 - deepOut], [960, 578 - deepOut]], [0, round, round, round, round, 0], 6).map(([x, y]): Flat => [x, y])], inset / 40, 0.8, 0.4, 2, false);
    }
    if (look === 2) {
        around(8, (cos, sin, petal) => { for (const [ring, share] of [1, 0.6, 0.5].entries()) oval(ring === 1 ? 2 : 0, 118 * share, 88 * share, ring * 0.3 + (petal % 2) * 0.2, 960 + cos * 190, 578 + sin * 110); });
        for (const [ring, far] of [130, 100, 60].entries()) oval(ring % 2 ? 2 : 1, far, far * 0.62, 1.2 + ring * 0.3);
    } else if (look === 0 || look === 3) {
        print.globalCompositeOperation = "destination-out";
        print.beginPath();
        print.ellipse(960, 578, 332, 192, 0, 0, whole);
        print.fill();
        print.globalCompositeOperation = "source-over";
        for (const [ring, [tone, share]] of ([[0, 1], [1, 0.9], [0, 0.84], [2, 0.6], [1, 0.54], [2, 0.48]] as const).entries()) oval(tone, 330 * share, 190 * share, ring * 0.3);
        oval(1, 334, 194, -0.2, 960, 578, 64);
    }
    if (look !== 3) return;
    print.filter = "blur(26px)";
    print.fillStyle = "rgba(246,238,222,.34)";
    for (const [x, y, far] of [[270, 320, 70], [440, 350, 50], [1500, 800, 56], [1640, 830, 74], [1240, 910, 40], [1700, 340, 50]] as const) { print.beginPath(); print.ellipse(x, y, far, far * 0.8, 0, 0, whole); print.fill(); }
    print.filter = "none";
    for (let step = 0; step < 104; step++) {
        const [pace, toe] = [Math.floor(step / 4), step % 4];
        print.beginPath();
        print.arc(440 + pace * 41 + (toe ? 8 - Math.abs(toe - 2) * 2 : 0), 372 + 60 * Math.sin(pace * 0.36) + pace * 15 + (toe ? toe * 5 - 10 : 0) + (pace % 2 ? 8 : -8), toe ? 2.2 : 5, 0, whole);
        print.fill();
    }
};

const windowsAt = [390, 1022];
const shineIn = (print: Print): void => {
    for (const x of windowsAt) blurred(print, 5, x - 60, top + 18, 450, 440, () => { for (const from of [0, 0.34, 0.68]) for (const near of [-66, 4]) {
        print.beginPath();
        for (const [along, share] of [[near, from], [near + 62, from], [near + 62, from + 0.31], [near, from + 0.31]]) print.lineTo(x + 46 + along * (1 + share * 0.34) + share * 236, top + 34 + share * 400);
        print.fillStyle = `rgba(198,220,255,${0.42 - from * 0.24})`;
        print.fill();
    } });
    print.filter = "blur(30px)";
    print.fillStyle = "rgba(255,222,150,.34)";
    print.fillRect(1690, top - 40, 150, 150);
    print.filter = "none";
};

const units: readonly (readonly [number, Front?])[] = [[-24, "drawers"], [10], [174, "drawers"], [258, "doors"], [336, "sink"], [444, "rack"], [548, "doors"], [636, "drawers"], [742, "niche"], [838, "doors"], [930, "towel"], [1006, "drawers"], [1102, "doors"], [1196], [1316, "towel"], [1388], [1584, "niche"], [1706]];
const layCounter = (toys: Diorama, { front, top: board, wall, cloth }: Kitchen, look: number, holes: readonly Hole[]): void => {
    const { loose } = toys;
    loose.box(painted(wall[0]), 960, 108, 0, 2060, 26, 230, 1);
    panelling(toys, look === 1 ? "bricks" : look === 3 ? "panels" : "tiles", -40, 1196, 121, 57, 109, { tones: wall, size: [26, 13, 26, 46, 26][look], grout: "#b7b3a8", seed: 3 });
    loose.box(cream, 960, 182.4, 0, 2060, 3.2, 5, 1.2);
    for (const [from, to] of [[-80, 1196], [1316, 1388], [1584, 1706]] as const) {
        loose.box(dark, (from + to) / 2, 150, -2, to - from, 48, 10, 1);
        loose.box(painted(mixed(front, "#33405c", 0.3)), (from + to) / 2, 148, 6, to - from, 58, 46, 1);
        loose.box(board, (from + to) / 2, 153, 51, to - from + (from > 0 ? 6 : 0), 68, 6, 2.4);
    }
    for (const [place, [from, kind]] of units.entries()) if (kind) fronted(loose, kind, from, units[place + 1][0], 177.5, 7, 50, front, cloth);
    toys.put(cupboard(), 92, 138, { size: 2.2, tint: mixed(front, "#c89a68", 0.72) });
    for (const x of windowsAt) toys.put(windowView(4), x, 121, { z: 62, size: 2, tint: cream.colour });
    loose.box(painted(wall[0]), 1256, 140, 0, 120, 82, 230, 3);
    for (const side of [1199, 1313]) loose.box(walnut, side, 180, 0, 9, 7, 230, 2);
    loose.box(cream, 1256, 181, 0, 112, 5, 14, 2);
    toys.put(clock(2, 130), 1256, 181, { z: 66, size: 2.4, tint: walnut.colour, other: "#a2593c" });
    ironRange(toys, 1486, top);
    openFridge(toys, 1771, top, look === 4 ? "#b8505a" : "#96c1c3");
    loose.tube(steel, [[404, 128, 57], [404, 128, 92], [402, 136, 100], [396, 150, 101], [390, 158, 96], [389, 160, 88]], 3, 9);
    for (const side of [391, 417]) loose.box(steel, side, 130, 57, 9, 7, 9, 2);
    loose.box(skinned("water")("#9fc3cf"), 390, 155.5, 56.6, 96, 36, 1.2, 0.5);
    strew(toys, 57, [
        [basket, 2, 222, 156, 1.6, cloth], [jar, 0, 276, 150, 1.7], [jar, 2, 306, 158, 1.35], [cup, 0, 322, 168, 1.8, "#d9785a"], [pan, 4, 528, 156, 2, "#6f9fb8"], [cup, 0, 566, 168, 1.6, "#7f9a5a"], [utensil, 3, 574, 150, 1.5],
        [cup, 1, 736, 166, 1.8, mug], [cup, 6, 776, 154, 1.9, "#c9604f", "#e6c15a"], [cup, 1, 812, 168, 1.8, mug], [books, 2, 884, 160, 1.5], [pan, 5, 1040, 164, 1.7], [flask, 1, 1150, 154, 1.6], [cup, 0, 1112, 168, 1.6, "#6f9fb8"],
        [flask, 0, 1334, 150, 1.7], [flask, 2, 1354, 158, 1.45], [flask, 4, 1372, 150, 1.6], [vase, 0, 1612, 152, 1.5], [books, 1, 1660, 160, 1.4], [jar, 4, 1690, 148, 1.4],
    ]);
    strew(toys, 63, [[utensil, 6, 1040, 166, 1.5], [houseplant, 5, 966, 134, 1.5, "#c2724c"], [houseplant, 3, 1022, 132, 1.25, "#d8b25a"], [houseplant, 6, 1076, 134, 1.4, "#7f9fb0"]]);
    loose.lathe(china, 660, 158, 57, eased([[0, 0], [16, 0], [6, 4], [5, 9], [33, 12], [34, 14], [0, 13]], [0, 1, 3, 2, 1, 0.6, 0]), 36);
    for (const hole of holes) if (wallOf(hole) === 3) facade(loose, hole[0], top - 5, 0, () => { for (const [skin, points, high] of [[cream, horseshoe, 5], [dark, mouth(24, 35), 4]] as const) loose.slab(skin, [points.map(([along, up]): Flat => [along, -up / rise])], 0, high, 1); });
};

const layLedges = (toys: Diorama, print: Print, { top: board, cloth }: Kitchen, holes: readonly Hole[], names: readonly string[]): void => {
    const { loose } = toys;
    const [stand, lift] = [14, rise * 14];
    const round = (inset: number, high: number, half: number, deep: number): Flat[] => {
        const [under, far, low] = [rise * high, inset + reach, bottom + inset + rise * high];
        const cut = (wall: number): Flat[] => holes.filter((hole) => wallOf(hole) === wall).sort((one, other) => (wall === 1 ? one[0] - other[0] : (wall ? -1 : 1) * (one[1] - other[1]))).flatMap((hole) => mouth(half, deep).map(outward(hole, under, far)));
        return [[-80, top + under], [left - inset, top + under], ...cut(0), [left - inset, low], ...cut(1), [right + inset, low], ...cut(2), [right + inset, top + under], [2000, top + under], [2000, 1220], [-80, 1220]];
    };
    loose.slab(cream, [round(0, 9, 23, 34)], -4, 13, 2.4, 3, false);
    loose.slab(wood(board.kind === "wood" ? mixed(board.colour, "#6b4428", 0.42) : "#7f5640"), [round(12, 14, 38, 38)], 8, 6, 2.2, 3, false);
    for (const hole of holes) if (wallOf(hole) < 3) {
        loose.slab(dark, [mouth(25, 37).map(outward(hole, 0))], -2, 2.4, 0.2);
        loose.slab(cream, [horseshoe.map(outward(hole, rise * 15))], 7, 8, 2.4);
    }
    toys.print(14, 18);
    Object.assign(print, { font: font(18, 800), textAlign: "center", textBaseline: "middle", fillStyle: "#fff4dc" });
    for (const [place, name] of names.entries()) {
        const y = 654 + place * 78;
        loose.lathe(enamel(of(["#c9584a", "#5b86ab", "#6d9a63"], place)), 37, y + lift, stand, eased([[0, 0], [31, 0], [27, 13], [24, 13], [21, 7], [0, 6]], [0, 2.4, 1.6, 1.2, 3, 0]), 40);
        for (let bite = 0; bite < 11; bite++) loose.ball(skinned("clay")(of(["#7f8a96", "#6f7a88", "#8f9aa6"], bite)), 37 + Math.cos(bite * 2.4) * 4.6 * Math.sqrt(bite), y + lift + Math.sin(bite * 2.4) * 4.6 * Math.sqrt(bite), stand + 8, 4.6, 4.2, 3);
        loose.box(wood("#5f4029"), 37, y + 36 + lift, stand - 1, 72, 21, 4, 1.6);
        print.fillText(name, 37, y + 35);
    }
    const things: readonly Thing[] = [
        [basket, 2, 36, 330, 1.7, cloth], [vegetable, 2, 34, 384, 2.2], [vegetable, 4, 44, 412, 1.9], [sack, 0, 38, 474, 2], [jar, 3, 38, 528, 1.7],
        [houseplant, 0, 1882, 502, 1.7, "#c2724c"], [basket, 4, 1882, 668, 2.4], [pan, 0, 1880, 326, 2.2], [basket, 3, 1884, 762, 1.7], [vegetable, 2, 1882, 852, 2.4], [houseplant, 4, 1888, 440, 1.7, "#7f9fb0"],
    ];
    strew(toys, stand, things.filter(([, , x, y]) => holes.every((hole) => wallOf(hole) !== (x > 960 ? 2 : 0) || Math.abs(y - hole[1]) > 62)), (x, y) => [x, y + lift]);
    toys.put(cushion(2), 1882, 666 + lift, { z: 22, size: 1.7, tint: cloth, other: mug });
};

const laden = (toys: Diorama, [x, y, wide, deep]: Box, high: number, things: readonly Thing[]): void => strew(toys, high, things, (along, across) => [x + (wide > deep ? along : across) * wide, y + rise * high + (wide > deep ? across : along) * (deep - rise * high)]);
const cased = ({ loose }: Diorama, [x, y, wide, deep]: Box, high: number, colour: string, board: Skin, fronts: readonly Front[], cloth: string): void => {
    const [middle, tall, each] = [x + wide / 2, deep - rise * high, (wide - 8) / fronts.length];
    loose.box(painted(mixed(colour, "#33405c", 0.3)), middle, y + deep - tall / 2, 0, wide - 8, tall - 6, high - 8, 2);
    for (const [place, kind] of fronts.entries()) fronted(loose, kind, x + 4 + place * each, x + 4 + (place + 1) * each, y + deep - 4, 4, high - 8, colour, cloth);
    loose.box(board, middle, y + deep - tall / 2, high - 9, wide, tall, 9, 3.6);
};
const crated = (toys: Diorama, [x, y, wide, deep]: Box, high: number, fill: (x: number, y: number, place: number) => void): void => {
    const { loose } = toys;
    const [tall, back] = [deep - rise * high, y + rise * high];
    const [columns, rows] = wide >= deep ? [5, 3] : [3, 5];
    loose.box(dark, x + wide / 2, back + tall / 2, 0, wide - 6, tall - 6, 5, 1);
    for (let place = 0; place < 15; place++) fill(x + 17 + ((place % columns) * (wide - 34)) / (columns - 1), back + 14 + (Math.floor(place / columns) * (tall - 26)) / (rows - 1), place);
    for (let slat = 0; slat < 12; slat++) {
        const [z, side, plank] = [(Math.floor(slat / 4) * high) / 3, slat % 2, wood(of(planks, Math.floor(slat / 4)))];
        if (slat % 4 < 2) loose.box(plank, x + wide / 2, back + 2.6 + side * (tall - 5.2), z, wide, 5.2, high / 3 - 1.6, 1.2);
        else loose.box({ ...plank, along: 1 }, x + 2.6 + side * (wide - 5.2), back + tall / 2, z, 5.2, tall, high / 3 - 1.6, 1.2);
    }
    for (const side of [6, wide - 6]) loose.box(walnut, x + side, y + deep - 1.8, 0, 9, 3.4, high - 1, 1);
};
const boxes: { readonly [kind: string]: (toys: Diorama, box: Box, kitchen: Kitchen, print: Print) => void } = {
    island: (toys, box, { front, top: board, cloth }) => {
        cased(toys, box, 58, front, board, box[2] > box[3] ? ["doors", "niche", "drawers", "towel"] : ["drawers", "towel"], cloth);
        laden(toys, box, 58, [[pan, 5, 0.2, 0.52, 2.3], [utensil, 3, 0.2, 0.5, 1.5], [utensil, 2, 0.31, 0.66, 1.7], [pan, 1, 0.46, 0.46, 2.1, "#b9543f"], [cup, 6, 0.64, 0.56, 2, "#5b86ab", "#e6c15a"], [dish, 7, 0.84, 0.5, 2.1]]);
    },
    dresser: (toys, box, { front, cloth }) => {
        const [x, y, wide, deep] = box;
        const oak = mixed(front, "#a8744a", 0.7);
        cased(toys, box, 48, oak, wood(oak), wide > deep ? ["doors", "drawers", "doors"] : ["doors"], cloth);
        toys.loose.box(cloths("#e0d3b8"), x + wide / 2, y + deep / 2 + 18, 47.4, wide * 0.7, (deep - 36) * 0.66, 1, 0.4);
        laden(toys, box, 48, [[dish, 0, 0.12, 0.58, 1.7, "#7fa3b8"], [cup, 6, 0.29, 0.62, 1.7, "#5b86ab", "#e6c15a"], [cup, 1, 0.42, 0.64, 1.8, mug], [cup, 1, 0.53, 0.56, 1.8, mug], [dish, 0, 0.68, 0.6, 1.6, "#efe4cd"], [vase, 1, 0.82, 0.62, 1.4], [jar, 1, 0.93, 0.64, 1.3]]);
    },
    table: (toys, box, { cloth }, print) => {
        const [x, y, wide, deep] = box;
        const tall = deep - rise * 54;
        toys.loose.within(moved(x + wide / 2, y + deep - tall / 2, 0), () => {
            toys.loose.box(dark, 0, 0, 0, wide - 22, tall - 22, 48, 6);
            draped(toys.loose, cloths(cloth), boxed(wide - 5, tall - 5, 18), 54, 49, 26, 0.7);
        });
        toys.print(50, 56);
        print.save();
        print.beginPath();
        print.roundRect(x + 3, y + 9, wide - 6, tall - 6, 17);
        print.clip();
        print.clearRect(x, y, wide, deep);
        print.fillStyle = "rgba(250,240,220,.34)";
        for (let at = 10; at < wide - 12; at += 36) print.fillRect(x + at, y, 18, tall + 3);
        for (let at = 10; at < tall - 12; at += 36) print.fillRect(x, y + at, wide, 18);
        print.restore();
        const meal = (place: number) => of([6, 0, 7], Math.floor(luck(x, place * 3) * 20));
        laden(toys, box, 54, [[dish, meal(0), 0.2, 0.3, 1.9, mug], [dish, meal(1), 0.8, 0.28, 1.9, mug], [dish, meal(2), 0.22, 0.76, 1.9, mug], [dish, 0, 0.78, 0.76, 1.9, "#efe4cd"], [vase, 3, 0.5, 0.5, 1.6], [cup, 2, 0.4, 0.72, 1.7, "#f0a94c", "#d8453c"], [cup, 0, 0.6, 0.26, 1.7, "#6f9fb8"], [utensil, 1, 0.93, 0.74, 1.5]]);
    },
    bench: (toys, box, { cloth }) => {
        const [x, y, wide, deep] = box;
        const lies = wide > deep;
        toys.copy(table(0), placed(moved(x + wide / 2, y + deep / 2 + 10.5, 0), sized(lies ? wide / 112 : wide / 73, lies ? (deep - 21) / 73 : (deep - 21) / 112, 1.04), spun(lies ? 0 : Math.PI / 2)), "#a8744a");
        laden(toys, box, 28, [[cushion, 0, 0.13, 0.5, 1.9, cloth, mug], [cushion, 0, 0.86, 0.5, 1.8, "#d9a441", "#8c4152"], [books, 3, 0.52, 0.52, 1.5]]);
    },
    trolley: (toys, box, { cloth }) => {
        const [x, y, wide, deep] = box;
        const { loose } = toys;
        const [middle, back, tall] = [x + wide / 2, y + 18 + deep / 2, deep - 36];
        for (const side of [x + 7, x + wide - 7]) for (const end of [y + 42, y + deep - 6]) { wheeled(loose, side, end, 6, 5); loose.tube(steel, [[side, end, 8], [side, end, 48]], 2.4, 7); }
        loose.box(dark, middle, back - 4, 12, wide - 16, tall - 14, 30, 2);
        loose.box(enamel("#a9b0b6"), middle, back, 9, wide - 8, tall - 6, 6, 3);
        loose.box(enamel("#d3cbb8"), middle, back, 42, wide, tall, 6, 3);
        for (const [place, tone] of ["#c9604f", "#d9a441", "#6f9fb8", "#7f9a5a"].entries()) loose.lathe(enamel(tone), x + 24 + (place * (wide - 48)) / 3, y + deep - 11, 15, eased([[0, 0], [9, 0], [10, 15], [0, 15]], [0, 2, 1.4, 0]), 18);
        laden(toys, box, 48, [[dish, 0, 0.2, 0.5, 1.9, "#7fa3b8"], [cup, 6, 0.52, 0.56, 1.8, cloth, mug], [cup, 1, 0.8, 0.34, 1.8, mug], [cup, 1, 0.8, 0.76, 1.8, mug]]);
    },
    washer: (toys, [x, y, wide, deep], { cloth }) => {
        const { loose } = toys;
        const [middle, front] = [x + wide / 2, y + deep];
        loose.box(enamel("#d6d2c6"), middle, front - 23, 0, wide, 46, 82, 6);
        loose.box(enamel("#b9c3c8"), middle, front - 1.6, 62, wide - 14, 3, 13, 1.6);
        facade(loose, middle, front - 2, 34, () => {
            loose.lathe(steel, 0, 0, 0, eased([[0, 0], [30, 0], [28, 4], [23, 4], [21, 1]], [0, 1.4, 1.4, 1, 0]), 40);
            loose.lathe(skinned("glass")("#4b6f8f"), 0, 0, 0, eased([[0, 0], [22, 1], [12, 4], [0, 5]], [0, 0, 3, 0]), 34);
            for (const [away, tone] of [[-7, cloth], [7, mug]] as const) loose.blob(cloths(tone), away, away / 2, 4, 10, 8, 3, 0.4, away, 2, 16);
        });
        for (const [place, tone] of [cloth, mug, "#6f9fb8"].entries()) loose.box(cloths(tone), middle - 18 + place * 2, front - 18, 81 + place * 6, 46 - place * 3, 27 - place, 6.4, 2.6);
        toys.put(flask(3), x + wide * 0.8, front - 14, { z: 82, size: 1.3 });
    },
    apples: (toys, box) => crated(toys, box, 34, (x, y, place) => toys.put(place % 4 === 2 ? vegetable(2) : fruit(3), x, y, { z: 17, size: 2, turn: place * 1.9 })),
    bottles: (toys, box) => crated(toys, box, 42, (x, y, place) => toys.put(flask(place * 2 + (place % 3)), x, y, { z: 7, size: 1.62 })),
};
const rounds: { readonly [kind: string]: readonly [high: number, mould: () => Mould, tint: string, other?: string] } = { stool: [30, () => stool(2), mug, "#b8453c"], barrel: [56, barrel, "#ffffff"], bin: [48, () => bin(1), "#c9584a"], sack: [48, () => sack(0), "#d9c39a"], plant: [54, () => houseplant(0), "#c2724c"], cake: [50, () => table(4), "#8d6440", "#8290a8"] };
const layRound = (toys: Diorama, { kind, x, y, radius }: Pillar & { readonly kind: string }): void => {
    const [high, build, tint, other] = rounds[kind];
    const [far, up] = measureOf(build());
    toys.copy(build(), placed(moved(x, y + (rise * high) / 2, 0), sized(radius / far, (radius - (rise * high) / 2) / far, high / up), spun(luck(x, y) * 0.8 - 0.4)), tint, other);
    if (kind !== "cake") return;
    toys.put(cup(6), x, y + 20, { z: 50, size: 2.6, tint: "#5b86ab", other: "#e6c15a" });
    around(5, (cos, sin) => toys.put(cup(1), x + cos * 52, y + 19 + sin * 38, { z: 50, size: 1.5, tint: "#efe4cd" }));
};

export const layKitchen = (toys: Diorama, look: number, names: readonly string[], furniture: readonly Piece[], holes: readonly Hole[]): void => {
    const print = toys.print(-4, 4);
    print.save();
    print.beginPath();
    print.rect(left, top, right - left, bottom - top);
    print.clip();
    layFloor(toys, print, look);
    shineIn(print);
    for (const [x, y, colour] of holes) {
        toys.loose.lathe(felt(mixed("#39425e", colour, 0.3)), x, y, 0, eased([[0, 0], [43, 0], [43, 1.6], [0, 1.6]], 0.5), 48);
        toys.loose.tube(felt(colour), ringOf(41, 1.6, 44).map(([away, down, up]) => [x + away, y + down, up] as const), 3, 6);
        print.globalCompositeOperation = "destination-out";
        print.beginPath();
        print.arc(x, y, 41, 0, whole);
        print.fill();
        print.globalCompositeOperation = "source-over";
        Object.assign(print, { strokeStyle: colour, lineWidth: 3, lineCap: "round", globalAlpha: 0.6 });
        around(24, (cos, sin) => { print.beginPath(); print.moveTo(x + cos * 25, y + sin * 25); print.lineTo(x + cos * 32, y + sin * 32); print.stroke(); });
    }
    print.restore();
    layCounter(toys, kitchens[look], look, holes);
    layLedges(toys, print, kitchens[look], holes, names);
    for (const piece of furniture) {
        if (piece.radius !== undefined) { layRound(toys, piece); continue; }
        const { kind, x, y, width, height } = piece as Rectangle & { readonly kind: string };
        boxes[kind](toys, [x, y, width, height], kitchens[look], print);
    }
    for (const x of [486, 1118]) toys.light([x, 420, 150], 330, "#a9c6ff", 0.7);
    toys.top = 240;
};

const pudding = (toys: Diorama): void => toys.upright(0, 0, 0, () => {
    const { loose } = toys;
    const profile = eased([[0, 0], [29, 0], [27, 26], [22, 44], [13, 52], [0, 52]], [0, 5, 14, 9, 5, 0], 5);
    loose.wear(skinned("glass")("#5fb862"));
    loose.weave(72, profile.length, (side, ring) => {
        const [turn, [far, up, out, high]] = [(side / 72) * whole, profile[ring]];
        const [flute, slant] = [far * (1 + 0.075 * Math.cos(turn * 12) * (up > 50 ? 0 : 1)), 0.55 * Math.sin(turn * 12) * out];
        loose.corner(Math.cos(turn) * flute, Math.sin(turn) * flute, up, Math.cos(turn) * out - Math.sin(turn) * slant, Math.sin(turn) * out + Math.cos(turn) * slant, high);
    }, true);
    around(6, (cos, sin) => loose.ball(skinned("cotton")("#f2e6cc"), cos * 6, sin * 6, 53, 5.4, 5.4, 4));
    loose.ball(enamel("#c9343c"), 0, 0, 60, 6);
});
const pendulum = ({ loose }: Diorama): void => {
    loose.tube(brass, [[0, 2, 2], [0, 2, 44]], 1.3, 6);
    facade(loose, 0, 2, 2, () => loose.lathe(brass, 0, 0, -1, eased([[0, 0], [8.4, 0], [6, 3], [0, 3.4]], [0, 0.8, 2, 0]), 24));
};
const curtains = ["#c4574a", "#5f86a8", "#e0c27c", "#c97b62", "#8c4152"];
export const stirKitchen = (context: CanvasRenderingContext2D, look: number, now: number, cats: readonly { readonly x: number; readonly y: number; readonly walks: boolean }[]): void => inMood(nightKitchen, () => {
    const hung = (key: string, x: number, y: number, [sway, squash]: Flat, room: readonly [number, number, number], build: (toys: Diorama) => void, down = 0) => {
        context.save();
        context.transform(1, 0, sway, squash, x, y);
        drawToy(context, `snack ${key}`, 0, down, room, build, { floats: true });
        context.restore();
    };
    for (const [place, x] of windowsAt.entries()) hung(`curtain ${look}`, x, 90, [0.03 * Math.sin(now / 1700 + place * 2.2), 1], [220, 160, 58], (toys) => toys.put(drape(172, 158), 0, 0, { tint: curtains[look], other: mug }));
    hung("pendulum", 1256, 128, [0.2 * Math.sin(now / 480), 1], [40, 70, 12], pendulum, 27);
    const stir = Math.max(0, ...cats.map(({ x, y, walks }) => (walks ? 1 - Math.hypot(x - 660, y - 150) / 520 : 0)));
    hung("pudding", 660, 108, [(0.03 + 0.2 * stir) * Math.sin(now / 74), 1 + (0.012 + 0.07 * stir) * Math.sin(now / 58)], [90, 90, 18], pudding);
    context.globalAlpha = 0.3 + 0.08 * Math.sin(now / 90) * Math.sin(now / 1300);
    drawGlow(context, 1771, 150, 90, "#ffe2a6");
    context.globalAlpha = 1;
});

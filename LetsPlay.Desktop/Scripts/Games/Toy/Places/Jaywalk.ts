import { cat } from "../Beasts.ts";
import type { Diorama } from "../Diorama.ts";
import { person } from "../Folk.ts";
import { showToy, standing } from "../Front.ts";
import { books, instrument, paving } from "../Indoors.ts";
import { bush, tree } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, spun } from "../Mould.ts";
import { fenced, flowerPail, gasLamp, hangingBasket, letterBox, phoneBox, softly } from "../Outdoors.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { barrel } from "../IsleModels.ts";
import { archway, brass, drawPuddle, facade, lit, luck, whole } from "../Props.ts";
import type { Glint } from "../Props.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import { drawToy, drawToyLayer, inMood, keepToys } from "../Toys.ts";
import type { Build, Wanted } from "../Toys.ts";
import { canopy, drawBeams, drawVehicle, passerBy, vehicleToy } from "../Traffic.ts";
import type { Vehicle } from "../Traffic.ts";
import { drawGlow, drawStill } from "../../Theme.ts";

type Paint = CanvasRenderingContext2D;
const rainy: Partial<Mood> = { tint: [0.8, 0.83, 1.04], dome: [0.36, 0.39, 0.52], front: 2, contrast: 1.1, richness: 1.16, pool: [960, 330, 1400, 0.22] };
const paint = (colour: string): Skin => ({ kind: "enamel", colour });
const stone = (colour: string): Skin => ({ kind: "stone", colour });
const iron = paint("#23262e");
const cast = stone("#3a3c48");
const shopsAt = 104;
export const puddles: readonly (readonly [x: number, y: number, size: number])[] = [[330, 312, 1], [860, 418, 0.8], [1420, 500, 1.1], [190, 606, 0.9], [1040, 702, 1.1], [1730, 776, 1], [560, 800, 0.8], [1610, 296, 0.7]];

const layRoad = (toys: Diorama) => {
    const { loose } = toys;
    const [dry, worn] = ["#32343f", "#262834"].map(colourOf);
    loose.wear(stone("#ffffff"));
    loose.weave(110, 123, (column, row) => {
        const [x, y] = [-60 + column * 18.8, 245 + row * 5];
        const lane = (y - 250) % 100;
        loose.dye(blend(dry, worn, smooth(0, 1, 0.75 * Math.exp(-(((Math.abs(lane - 50) - 21) / 9) ** 2)) + 1.5 * lumps(x / 120, y / 34, 2))));
        loose.corner(x, y, -1, 0, 0, 1);
    });
    for (let lane = 1; lane < 6; lane++) for (let x = 60; x < 1920; x += 120) loose.box({ kind: "painted", colour: "#a7a6ad" }, x, 250 + lane * 100, -1.4, 48, 5, 1.1, 0.5);
    for (const y of [257, 262.4, 837.6, 843]) loose.box({ kind: "painted", colour: "#a08040" }, 960, y, -1.4, 2040, 2.6, 0.9, 0.3);
    for (const [x, y] of [[480, 350], [1320, 650], [1800, 450]]) loose.within(moved(x, y, -1.2), () => {
        loose.lathe(cast, 0, 0, 0, eased([[20.4, 0.2], [21, 1.5], [23.8, 1.5], [25, 0]], [0, 0.4, 0.5, 0]), 40);
        loose.lathe(stone("#1e2029"), 0, 0, 0, eased([[0, 0.7], [19, 0.7], [19.8, 0]], [0, 0.3, 0]), 40);
        for (const [studs, reach] of [[4, 5], [10, 10.6], [18, 16]]) for (let stud = 0; stud < studs; stud++) loose.within(placed(spun((stud / studs) * whole), moved(reach, 0)), () => loose.box(cast, 0, 0, 0.5, 2.4, 4.6, 1.1, 0.5));
    });
    for (let x = 90; x < 1920; x += 560) for (const y of [257, 843]) {
        loose.box(iron, x + 20, y, -1.4, 50, 11, 1, 0.5);
        for (let slot = 0; slot < 6; slot++) loose.box({ kind: "shadow", colour: "#0f1118" }, x + slot * 8, y, -1, 4, 8, 0.8, 0.3);
    }
    paving(toys, "flags", [-20, 76, 1940, 238], { grout: "#6d5f55", size: 27, z: -1, tones: ["#a18c78", "#98836f", "#a99580", "#8f7c6b"], seed: 4 });
    paving(toys, "flags", [-20, 862, 1940, 1040], { grout: "#565d72", size: 30, z: -1, tones: ["#717a90", "#6a7389", "#7a8398", "#646c84"], seed: 9 });
    for (const [x, y, tone] of [[262, 176, "#86766a"], [742, 206, "#86766a"], [1096, 178, "#7d7672"], [1690, 186, "#86766a"], [604, 930, "#5b6277"], [1354, 918, "#5b6277"]] as const) {
        loose.lathe({ kind: "metal", colour: tone }, x, y, 2.6, eased([[0, 1.6], [3, 1.6], [4, 1], [8.6, 1], [9.6, 1.7], [11, 1.5], [11.6, 0]], 0.3), 26);
        for (let star = 0; star < 6; star++) loose.ball({ kind: "metal", colour: tone }, x + Math.cos(star * 1.047) * 6.4, y + Math.sin(star * 1.047) * 6.4, 3.6, 1.5, 1.5, 0.8);
    }
    for (const y of [244, 856]) for (let x = -30, place = 0; x < 1930; place++) {
        const long = 58 + 14 * luck(y, place);
        loose.box(stone(["#8d8a8c", "#82808a", "#969293"][place % 3]), x + long / 2, y, -7, long - 1.4, 12, 9.4, 1.4);
        x += long;
    }
};

const goods: { [shop: string]: (mould: Mould, wide: number) => void } = {
    tailor: (mould, wide) => [-0.36, 0, 0.36].forEach((share, place) => {
        const x = share * wide;
        mould.within(moved(x, -4, -4), () => {
            mould.slab({ kind: "felt", colour: ["#8a3a50", "#3f6490", "#7a6a3c"][place] }, [softly([[-8, 0], [-6, -11], [-10.5, -22], [-6, -27], [6, -27], [10.5, -22], [6, -11], [8, 0]], [1, 5, 4, 3, 3, 4, 5, 1])], 0, 5, 1.8);
            mould.slab({ kind: "cloth", colour: "#e6dac4" }, [[[-4.4, -27], [4.4, -27], [0, -12]]], 4.8, 0.8, 0.3);
            mould.slab(paint("#b5304a"), [[[-1.4, -26], [1.4, -26], [1.9, -16], [0, -13], [-1.9, -16]]], 5.4, 0.8, 0.3);
        });
        for (let roll = 0; roll < 3 && place < 2; roll++) mould.ball({ kind: "felt", colour: ["#7a4f94", "#3f8a7c", "#b8803c"][(roll + place) % 3] }, x + 20 + roll * 5, -13, -1, 2.6, 6, 6);
    }),
    pub: (mould, wide) => {
        for (let guest = 0; guest < 8; guest++) {
            const x = (guest < 4 ? -0.42 + guest * 0.1 : -0.28 + guest * 0.1) * wide;
            const tone: Skin = { kind: "clay", colour: ["#5a3428", "#4a2c34", "#3f342c"][guest % 3] };
            mould.ball(tone, x, -10, -4.6, 9.4, 10, 2.6);
            mould.ball(tone, x + 1, -24 - (guest % 3) * 2, -4.6, 5.4, 6.2, 2.6);
            if (guest % 2) { mould.box(lit("#d98a24", 0.3), x + 13, -17, -4, 5.6, 9, 3, 0.8); mould.ball(paint("#f0e4c8"), x + 13, -22.4, -2, 3.6, 2, 2); }
        }
    },
    books: (mould, wide) => {
        for (let row = 0; row < 2; row++) for (let book = 0; book < wide / 6.4; book++) if (luck(row + 3, book) > 0.14) mould.box({ kind: "paper", colour: ["#a8404c", "#3f6a9c", "#c99a4c", "#4f8a6a", "#7a549c", "#d8c8a4"][Math.floor(luck(book, row) * 5.9)] }, (book + 0.5) * 6.4 - wide / 2, -14 - row * 18 - 2 * luck(row, book), -4, 5.2, 11 + 4 * luck(row, book), 5, 0.5);
        mould.box({ kind: "wood", colour: "#7a5236" }, 0, -23.6, -5, wide, 2.4, 6, 0.6);
    },
    fish: (mould, wide) => {
        for (let tray = 0; tray < 4; tray++) {
            const x = (tray - 1.5) * wide * 0.25;
            mould.box({ kind: "metal", colour: "#b9c4c8" }, x, -11, -5, wide * 0.22, 7, 7, 1);
            for (let chip = 0; chip < 9; chip++) mould.ball({ kind: "clay", colour: chip % 3 ? "#e8b04f" : "#c07f35" }, x + (chip - 4) * wide * 0.022, -17 - (chip % 2) * 2.6, 0, 3.6, 2.6, 2);
        }
        for (const [share, hair] of [[-0.24, "#6b4630"], [0.22, "#3a2a26"]] as const) { mould.ball(paint("#ddd6c6"), share * wide, -20, -4.6, 10, 9, 2.4); mould.ball({ kind: "clay", colour: "#c08a68" }, share * wide, -31, -4.6, 5.2, 5.8, 2.6); mould.ball({ kind: "clay", colour: hair }, share * wide, -34.6, -4, 5.6, 3, 2.6); }
    },
    toys: (mould, wide) => {
        for (let toy = 0; toy < 7; toy++) {
            const [x, bear] = [(toy - 3) * wide * 0.145, paint(["#b98048", "#8f5f38", "#c99a5c"][toy % 3])];
            if (toy % 3 === 0) { mould.ball(bear, x, -13, 0, 6.6, 6.8, 4); mould.ball(bear, x, -22.6, 0.6, 5.6, 5.2, 4); for (const side of [-1, 1]) mould.ball(bear, x + side * 4.2, -27, 0, 2.2); }
            else if (toy % 3 === 1) { mould.ball(paint(toy > 3 ? "#3a74ac" : "#c04040"), x, -15, -1, 8); mould.box(paint("#e6dac4"), x, -20, 6, 14.4, 2.6, 0.8, 0.3); }
            else for (let block = 0; block < 3; block++) mould.box(paint(["#4f9a62", "#d9a53a", "#b5384a"][(block + toy) % 3]), x + (block === 2 ? 0 : block * 11 - 5.5), block === 2 ? -23 : -12.6, -4, 10, 10, 8, 1.2);
        }
    },
    theatre: (mould, wide) => {
        for (let door = 0; door < 6; door++) {
            const x = (door - 2.5) * wide * 0.082;
            mould.box(paint("#8a2a3a"), x, -23, -6, wide * 0.074, 40, 4, 1);
            mould.box(lit("#ffcf86", 0.6), x, -26, -2.4, wide * 0.045, 26, 1, 0.5);
            mould.box(brass, x + wide * 0.026, -16, -2, 1.6, 9, 2.4, 0.7);
        }
        for (const side of [-1, 1]) {
            mould.box(brass, side * wide * 0.37, -26, -4, 44, 40, 4, 1);
            mould.box(lit(side > 0 ? "#e0a08c" : "#a4bfe6", 0.45), side * wide * 0.37, -26, -0.6, 38, 34, 1, 0.4);
            mould.ball(paint("#4a3058"), side * wide * 0.37, -17, 0.6, 12, 8, 0.8);
            mould.ball(paint("#c08a68"), side * wide * 0.37, -30, 0.6, 6, 7, 0.9);
        }
    },
};
const signs: { [shop: string]: (mould: Mould) => void } = {
    tailor: (mould) => { for (const way of [-1, 1]) mould.within(spun(way * 0.5), () => { mould.box(brass, 0, -5, 0, 2, 13, 1.4, 0.6); mould.tube(brass, Array.from({ length: 13 }, (_, step): Vec => [Math.cos((step / 12) * whole) * 2.8, 4.6 + Math.sin((step / 12) * whole) * 2.8, 0.7]), 0.8, 6); }); },
    books: (mould) => { for (const way of [-1, 1]) mould.within(placed(moved(way * 6.4, 0, 0.6), spun(way * -0.12)), () => mould.box({ kind: "paper", colour: "#d3c39a" }, 0, 0, 0, 12, 8.6, 1.6, 0.7)); },
    toys: (mould) => { for (let block = -1; block < 2; block++) mould.within(placed(moved(block * 12, 0, 0), spun(block * 0.14)), () => mould.box(paint(["#b53a3a", "#c99a35", "#3a6a9c"][block + 1]), 0, 0, 0, 8.6, 8.6, 2.4, 0.9)); },
    theatre: () => undefined,
    fish: (mould) => {
        const [blue, rose] = [lit("#6fd0e8", 0.75), lit("#ff8f7a", 0.75)];
        mould.tube(blue, Array.from({ length: 25 }, (_, step): Vec => { const turn = (step / 24) * whole; return [Math.cos(turn) * 15 - 3, Math.sin(turn) * 5.6 * (1 - 0.2 * Math.cos(turn)), 2.4]; }), 1.1, 6);
        mould.tube(blue, [[11, 0, 2.4], [19, -5.6, 2.4], [17, 0, 2.4], [19, 5.6, 2.4], [11, 0, 2.4]], 1.1, 6);
        mould.ball(rose, -11, -1.4, 2.4, 1.6);
        for (const way of [-1, 1]) mould.tube(rose, [[-44, way * 6, 2.4], [-26, way * 6, 2.4]], 0.9, 6);
        for (const way of [-1, 1]) mould.tube(rose, [[28, way * 6, 2.4], [46, way * 6, 2.4]], 0.9, 6);
    },
    pub: (mould) => { for (const x of [-96, -32, 32, 96]) { mould.ball(lit("#ffcf86", 0.7), x, 7, 6, 3, 3, 3); mould.tube(brass, [[x, 0, 1], [x, 1, 6], [x, 4, 6]], 0.8, 6); } },
};
const shop = (toys: Diorama, kind: string, left: number, right: number, [front, trim, brick]: readonly string[], cloth?: readonly [string, string]) => {
    const [wide, middle, isStage, isPub] = [right - left, (left + right) / 2, kind === "theatre", kind === "pub"];
    const { loose } = toys;
    facade(loose, middle, shopsAt, 0, () => {
        loose.box({ kind: "clay", colour: brick }, 0, -104, -18, wide - 1, 78, 16, 0.8);
        const windows = Math.max(1, Math.round(wide / 62));
        for (let place = 0; place < windows; place++) {
            const x = ((place + 0.5) / windows - 0.5) * wide;
            loose.box(stone("#b5aaa0"), x, -88, -3, 27, 27, 3, 0.8);
            loose.box(luck(left, place) < 0.6 ? lit("#f0b260", 0.5) : { kind: "glass", colour: "#3f5270" }, x, -88, -1, 21, 22, 1.4, 0.4);
            loose.box(stone("#b5aaa0"), x, -88, 0, 21, 1.6, 1.2, 0.4);
        }
        loose.box(lit(kind === "fish" ? "#d4ece6" : "#f5b868", 0.62), 0, -30, -9, wide - 8, 50, 3, 0.4);
        loose.within(moved(isStage || isPub ? 0 : wide * -0.1, 0, 0), () => goods[kind](loose, isStage || isPub ? wide : wide * 0.72));
        loose.box(paint(front), 0, -3.5, -8, wide - 2, 7, 9, 1.4);
        loose.box(paint(front), 0, -58, -14, wide - 2, 15, 17, 1.8);
        for (const [y, high] of [[-50.4, 1.6], [-65.6, 2.4]]) loose.box(paint(trim), 0, y, -10, wide - 1, high, 15, 0.7);
        for (const share of isStage ? [-0.49, -0.27, 0.27, 0.49] : isPub ? [-0.49, -0.27, 0.27, 0.49] : [-0.485, 0.3, 0.485]) loose.box(paint(front), share * wide, -28, -8, 8, 48, 10, 1.6);
        if (!isStage) {
            const at = isPub ? 0 : wide * 0.392;
            loose.box(paint(front), at, -26, -6, 28, 48, 5, 1.2);
            loose.box(lit("#ffd089", 0.6), at, -28, -2, 18, 26, 1.6, 0.8);
            loose.box(brass, at - 11, -20, -1, 1.8, 8, 2, 0.7);
            for (const share of isPub ? [-0.17, 0.17] : [-0.23, 0.03]) loose.box(paint(front), share * wide, -29, -1.4, 2, 42, 1.8, 0.6);
        }
        loose.within(moved(0, -58, 3.4), () => signs[kind](loose));
    });
    const strips = Math.round(wide / 17);
    if (cloth) for (let strip = 0; strip < strips; strip++) loose.sheet(paint(cloth[strip % 2]), 5, 8, (across, down) => [left + 4 + (strip + across) * ((wide - 8) / strips), shopsAt + 1 + down * 5, 52 - 2 * down ** 1.6 - (down > 0.85 ? 2.4 + 1.6 * Math.sin(across * Math.PI) : 0)]);
    toys.light([middle, 156, 62], 150 + wide * 0.42, kind === "fish" ? "#c9efe8" : "#ffb468", 2.3);
};

const layCorners = (toys: Diorama) => {
    const { loose } = toys;
    facade(loose, 846, shopsAt, 0, () => {
        loose.box({ kind: "clay", colour: "#8a5648" }, 0, -72, -18, 108, 146, 16, 0.8);
        loose.slab(stone("#a39a94"), [archway(42, 56)], -4, 6, 1.4);
        loose.slab(paint("#27405c"), [archway(34, 52)], -2, 5, 1);
        loose.slab(lit("#ffcf86", 0.5), [archway(26, 13).map(([x, y]): Flat => [x, y - 37])], 0, 4, 0.6);
        for (const [x, y] of [[-8, -26], [8, -26], [-8, -10], [8, -10]]) loose.box(paint("#335474"), x, y, 2.6, 11, 12, 1.4, 0.6);
        loose.ball(brass, 0, -21, 4, 2, 2, 1.4);
        for (const x of [-41, 41]) { loose.box(stone("#a39a94"), x, -34, -4, 21, 34, 5, 1); loose.box(lit("#f0b260", 0.6), x, -34, -0.4, 16, 28, 1.8, 0.4); loose.box(stone("#a39a94"), x, -34, 0.6, 1.6, 28, 1.6, 0.4); }
    });
    for (const [out, up] of [[17, 4], [9, 8]]) loose.box(stone("#8d7c70"), 846, shopsAt + out / 2, -1, 54, out, up, 1.2);
    toys.put(cat(0), 824, 116, { size: 0.8, z: 4, turn: 0.6 });
    facade(loose, 1228, shopsAt, 0, () => {
        loose.box({ kind: "clay", colour: "#7a4c40" }, 0, -72, -18, 142, 146, 16, 0.8);
        for (const [x, y, wide, high, tone] of [[-46, -30, 25, 34, "#a88a4a"], [-20, -26, 22, 30, "#5a7a8a"], [48, -32, 27, 36, "#8a4a54"]] as const) { loose.box({ kind: "paper", colour: tone }, x, y, -2.4, wide, high, 1.2, 0.3); loose.ball(paint("#c9bfae"), x, y - 5, -0.8, wide * 0.26, high * 0.2, 0.6); loose.box(paint("#c9bfae"), x, y + 9, -1.4, wide * 0.6, 3, 0.8, 0.3); }
    });
    loose.within(moved(1228, 120, 2), () => {
        loose.tube({ kind: "wood", colour: "#7a5a3c" }, [[0, 0, -2], [0, 0, 98]], 1.8, 9);
        canopy(loose, 46, 98, ["#8a3348", "#cbb58c"], 10, 0.4);
    });
    toys.put(person({ wears: "dress", shirt: "#4a6a72", apron: "#b5a894", head: "scarf", hat: "#a8544a", arms: "carry" }), 1229, 134, { size: 1.1, z: 2 });
    for (const [variant, x, y, size] of [[0, 1186, 121, 1.1], [1, 1203, 132, 1.2], [2, 1256, 133, 1.15], [3, 1273, 121, 1.2], [4, 1289, 131, 1], [2, 1171, 133, 1]] as const) toys.put(flowerPail(variant), x, y, { size, z: 2, turn: x });
    toys.light([1228, 160, 60], 190, "#ffc48a", 2);
    facade(loose, 1558, shopsAt, 0, () => loose.box({ kind: "clay", colour: "#8a5648" }, 0, -72, -18, 78, 146, 16, 0.8));
    toys.put(phoneBox(), 1558, 118, { size: 1.1, z: 1, tint: "#c93a30" });
    facade(loose, 1558, 118 + 14.1, 1, () => {
        const shade: Skin = { kind: "clay", colour: "#4a3040" };
        loose.ball(shade, 1, -48, 0, 5.4, 6, 0.8);
        loose.slab(shade, [softly([[-9, -4], [-9, -34], [-4, -41], [6, -41], [10, -34], [10, -4]], [0, 3, 4, 4, 3, 0])], -0.4, 1.2, 0.4);
        loose.tube(shade, [[9, -33, 0], [13, -40, 0.4], [8, -47, 0.6]], 1.8, 6);
    });
    toys.light([1558, 172, 50], 170, "#ffc890", 2.1);
    toys.put(letterBox(0), 1594, 117, { size: 0.92, z: 1, tint: "#c0352f" });

    loose.box(paint("#b98838"), 1762, 112, 51, 236, 20, 9, 2);
    loose.box(paint("#4a2a50"), 1762, 111, 59, 230, 15, 1.8, 0.8);
    for (let bulb = 0; bulb < 23; bulb++) loose.ball(lit(bulb % 2 ? "#ffd98a" : "#ffb765", 0.9), 1652 + bulb * 10, 122.4, 55.4, 2.5, 2.5, 2.5);
    toys.put(person({ build: 2, shirt: "#7a5a2f", trousers: "#3a3a4c", beard: "moustache", hair: "#4a3229", arms: "reach" }), 1854, 138, { size: 1.2, z: 1 });
    loose.within(placed(moved(1854, 127, 32), spun(-Math.PI / 2 + 0.2, 0)), () => {
        loose.lathe(paint("#8a2f35"), 0, 0, -9, eased([[0, 0], [19, 0], [19, 14], [0, 14]], [0, 1, 1, 0]), 36);
        loose.lathe({ kind: "paper", colour: "#c9bda4" }, 0, 0, 5, eased([[0, 0.8], [17, 0.6]], 0), 36);
        loose.lathe(brass, 0, 0, 3.6, eased([[17, 0], [20.4, 0], [20.4, 2], [17, 2]], 0.7), 36);
        for (const side of [-1, 1]) loose.lathe(brass, side * 7, -23, 0, eased([[0, 0], [8, 1], [2, 2.6], [0, 3]], [0, 0.4, 0.8, 0]), 22);
    });
    toys.put(instrument(6), 1854, 146, { size: 0.9, z: 12, tint: "#b5403c" });
};

const layPark = (toys: Diorama) => {
    const { loose } = toys;
    loose.box({ kind: "grass", colour: "#33503c" }, 960, 1080, -2, 2040, 70, 4, 1);
    loose.box(stone("#7a7780"), 960, 1040, -2, 2040, 13, 8, 1.6);
    for (const [from, to] of [[212, 900], [930, 1930]]) fenced(toys, "railings", [[from, 1040], [to, 1040]], { size: 0.62, tint: "#2b3038", seed: from });
    for (let shrub = 0; shrub < 30; shrub++) toys.put(bush(shrub % 4), 20 + shrub * 66 + 30 * luck(3, shrub), 1064 + 10 * luck(4, shrub), { size: 0.9 + 0.5 * luck(5, shrub), tint: ["#3f6548", "#4a6f48", "#355a4a"][shrub % 3], turn: shrub });
    for (const [variant, x, y, size] of [[0, 352, 1124, 1.3], [1, 700, 1132, 1.5], [2, 1172, 1120, 1.2], [3, 1486, 1134, 1.6], [1, 1838, 1122, 1.35]] as const) toys.put(tree(variant), x, y, { size, tint: ["#5a7a48", "#6a7f45", "#4f7050"][variant % 3], turn: x });
    for (const [x, y] of [[420, 1026], [1000, 1027], [1560, 1026]]) { toys.put(gasLamp(), x, y + 4, { size: 1.05, z: 2 }); toys.light([x, y - 50, 70], 330, "#ffc07c", 2.4); }
    loose.within(moved(112, 1028, 2), () => {
        for (const x of [-68, 68]) for (const y of [-9, 9]) loose.box(iron, x, y, -2, 3, 3, 42, 0.8);
        loose.box({ kind: "glass", colour: "#4a607c" }, 0, 10, 4, 130, 1.4, 32, 0.4);
        loose.box({ kind: "wood", colour: "#7a5236" }, 0, 4, 9, 96, 7, 2.6, 1);
        loose.box(paint("#6a2433"), 0, 0, 39, 148, 27, 4, 1.8);
        loose.box({ kind: "glass", colour: "#3d5270" }, 0, 0, 42, 138, 18, 1.2, 0.5);
        loose.box(lit("#ffd9a0", 0.5), 0, 13.4, 39.4, 60, 1.6, 3.4, 0.6);
        loose.tube(iron, [[88, 6, -2], [88, 6, 40]], 1.5, 8);
        facade(loose, 88, 8, 44, () => { loose.lathe(paint("#b0302f"), 0, 0, 0, eased([[4.6, 0], [8.4, 0], [8.4, 1.8], [4.6, 1.8]], 0.6), 26); loose.box(paint("#2f4470"), 0, 0, 0.6, 20, 4, 2, 0.7); });
    });
    for (const [look, x, y] of [[3, 226, 1032], [0, 264, 1036]] as const) loose.within(moved(x, y, 2), () => passerBy(look, 1, 1).build(toys));
    for (let fallen = 0; fallen < 14; fallen++) loose.within(placed(moved(230 + luck(31, fallen) * 1680, 985 + luck(32, fallen) * 34, 3), spun(fallen)), () => loose.slab({ kind: "paper", colour: ["#6a7a45", "#80744a", "#566a42"][fallen % 3] }, [[[-5, 0], [-1, -3.4], [1, -1.4], [5, 0], [1, 1.4], [-1, 3.4]]], 0, 0.7, 0.3));
};

const street: Build = (toys) => {
    toys.top = 170;
    layRoad(toys);
    shop(toys, "tailor", -12, 196, ["#27375a", "#b5934f", "#7a5a4c"], ["#2f4470", "#a89a80"]);
    shop(toys, "pub", 196, 560, ["#24453c", "#b5934f", "#6a4438"]);
    shop(toys, "books", 560, 792, ["#5a2433", "#b5934f", "#84705c"], ["#6a2f3f", "#a89a80"]);
    shop(toys, "fish", 900, 1157, ["#2a5a68", "#a8b0a8", "#7a4a40"], ["#2f6a78", "#a8a79a"]);
    shop(toys, "toys", 1299, 1519, ["#8a6428", "#7a2f38", "#7d675a"], ["#a8762f", "#7a3a42"]);
    shop(toys, "theatre", 1597, 1932, ["#4a2440", "#c09a50", "#8a7a70"]);
    for (const [variant, x] of [[0, 200], [1, 280], [2, 476], [0, 556]] as const) { toys.put(hangingBasket(variant), x, 116, { z: 24 + variant * 2, turn: x, size: 1.1 }); toys.loose.tube(iron, [[x, 105, 52 + variant * 2], [x, 116, 49 + variant * 2]], 0.9, 6); }
    for (const [x, y, size] of [[446, 119, 2.1], [470, 126, 1.8]]) toys.put(barrel(), x, y, { size, z: 1 });
    for (const side of [-1, 1]) { toys.loose.box({ kind: "wood", colour: "#7a5a3e" }, 440 + side * 20.6, 166, 0.8, 40, 46, 3, 0.8); for (const y of [154, 178]) toys.loose.box(iron, 440 + side * 24, y, 3.4, 30, 3.6, 1.2, 0.5); }
    for (const [variant, x, y] of [[0, 600, 122], [2, 636, 123], [4, 672, 121]] as const) { toys.loose.box({ kind: "wood", colour: "#7a563a" }, x, y - 2, 1, 34, 18, 12, 1.4); toys.put(books(variant), x, y - 3, { size: 0.9, z: 13 }); }
    layCorners(toys);
    layPark(toys);
};
export const drawStreet = (context: Paint): boolean => {
    if (!drawToyLayer(context, "jaywalk", "street", street, rainy)) return false;
    for (const [place, [x, y, size]] of puddles.entries()) drawPuddle(context, `splash jay ${place}`, [x, y, 78 * size, 30 * size, place * 1.7 + 2], ["#0b0d17", "#3a4362", "#262d4a", "#161a2e"], [[(luck(place, 1) - 0.5) * 70, 7, 50, 8, "#66739f"], ...glints.flatMap(([from, top, wide, long, tone]): Glint[] => (Math.abs(from - x) < 82 * size && y < top + long ? [[from - x, 0, wide * 0.3, 40, tone]] : []))]);
    return true;
};

const vehicleOf = (width: number, lane: number, car: number): readonly [Vehicle, number] => [width >= 228 ? "bus" : width < 180 ? "cab" : (lane + car) % 3 ? "van" : "float", lane * 2 + car];
interface Driven { x: number; y: number; width: number; lane: number; car: number }
export const readyTraffic = (context: Paint, lanes: readonly { direction: 1 | -1; cars: readonly { length: number }[] }[]): boolean => keepToys(context, lanes.flatMap(({ direction, cars }, lane) => cars.map(({ length }, car) => { const [kind, look] = vehicleOf(length, lane, car); return vehicleToy(kind, Math.round(length / 10) * 10, look, direction); })), 1, true);
export const drawLights = (context: Paint, cars: readonly Driven[], lanes: readonly { direction: 1 | -1 }[]): void => {
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const { x, y, width, lane } of cars) {
        const way = lanes[lane].direction;
        context.save();
        context.translate(way > 0 ? x : x + width, y + 48);
        context.scale(way, 1);
        drawBeams(context, width);
        context.restore();
    }
    context.restore();
};
export const drawTraffic = (context: Paint, car: Driven, way: 1 | -1): boolean => drawVehicle(context, ...vehicleOf(car.width, car.lane, car.car), car, way);

const board: Wanted = { key: "jay pub sign", box: [60, 60, -18], floats: true, build: standing(({ loose }) => facade(loose, 0, 0, 0, () => {
    for (const x of [-9, 9]) loose.tube(iron, [[x, 0, 0], [x, 6, 0]], 0.7, 6);
    loose.box(brass, 0, 20, -2, 31, 31, 4, 1.6);
    loose.box(paint("#27405c"), 0, 20, 0.6, 26, 26, 2.4, 0.8);
    loose.ball(paint("#c9bfae"), -1, 23, 2.6, 7.4, 4.6, 1.6);
    loose.ball(paint("#c9bfae"), 5, 16.4, 2.6, 3.4, 3.4, 1.6);
    loose.ball(paint("#c98a35"), 9.4, 17, 2.6, 2.4, 1.2, 1.2);
}), 0) };
const walks = [[2, 52, 1300, 140], [0, 41, 0, 143], [3, -46, 1650, 145], [1, -34, 700, 148], [4, 37, 420, 151], [2, -44, 900, 1034], [1, 36, 1500, 1036]] as const;
const passers = walks.flatMap(([look, speed]) => [passerBy(look, 1, speed < 0 ? -1 : 1), passerBy(look, -1, speed < 0 ? -1 : 1)]);
const glints = [[80, 108, 40, 330, "#ffb260", 0.8], [262, 108, 60, 430, "#ffa848", 1], [494, 108, 60, 400, "#ffa848", 0.9], [650, 108, 50, 340, "#ffb260", 0.7], [1000, 108, 84, 440, "#7fe0e6", 0.8], [1392, 108, 60, 370, "#ffb260", 0.8], [1558, 132, 30, 360, "#ff7a5c", 1], [1762, 124, 110, 430, "#ffc266", 1]] as const;
const drawGlints = (context: Paint, now: number) => {
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const [place, [x, y, wide, long, tone, strength]] of glints.entries()) {
        context.save();
        context.translate(x + 1.6 * Math.sin(now / 760 + place * 2), y);
        context.scale(wide / 100, long / 300);
        context.globalAlpha = strength * (0.88 + 0.12 * Math.sin(now / 430 + place * 3));
        drawStill(context, `jay glint ${tone}`, [0, 150, 100, 300], (still) => {
            for (let row = 0; row < 44; row++) {
                const share = (row + 0.5) / 44;
                still.save();
                still.globalAlpha *= 0.66 * (1 - share) ** 1.3;
                still.translate(6 * (luck(row, 5) - 0.5), share * 284 - 142);
                still.scale(1, 0.16 + 0.1 * luck(row, 9));
                drawGlow(still, 0, 0, 26 + 22 * luck(row, 7), tone);
                still.restore();
            }
        });
        context.restore();
    }
    for (const x of [420, 1000, 1560]) drawStill(context, "jay halo", [x, 988, 300, 300], (still) => { for (const reach of [30, 80, 148]) drawGlow(still, 0, 0, reach, reach > 100 ? "#6b4a2a" : "#a87a44"); });
    context.restore();
};
export const drawStreetLife = (context: Paint, now: number): void => inMood(rainy, () => {
    drawGlints(context, now);
    for (const [look, speed, from, y] of walks) {
        const x = ((((from + (now / 1000) * speed + 60) % 2040) + 2040) % 2040) - 60;
        const stride = Math.sin(now / 190 + look);
        const { key, box, build } = passerBy(look, stride > 0 ? 1 : -1, speed < 0 ? -1 : 1);
        drawToy(context, key, x, y - 1.4 * Math.abs(stride), box, build, { steady: true, others: () => passers });
    }
    drawPlume(context, "#a7aec2", 1800, 444, now, 0.56, { strong: 0.7, wind: 0.6 });
    showToy(context, board, 574, 60, { turn: 0.09 * Math.sin(now / 900) });
});
export const drawRain = (context: Paint, now: number): void => {
    context.beginPath();
    for (let drop = 0; drop < 110; drop++) {
        const fallen = now / (430 + (drop % 7) * 30) + drop * 0.377;
        const [share, which] = [fallen % 1, Math.floor(fallen) * 17 + drop * 7];
        const [x, y] = [((which * 197.3) % 2000) - 20, ((which * 89.7) % 1000) + 60 + share * 90];
        context.moveTo(x - share * 14, y);
        context.lineTo(x - share * 14 - 3, y + 20);
    }
    context.strokeStyle = "rgba(196, 210, 240, 0.2)";
    context.lineWidth = 1.6;
    context.stroke();
};

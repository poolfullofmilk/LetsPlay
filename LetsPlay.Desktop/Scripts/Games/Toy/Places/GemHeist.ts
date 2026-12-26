import { cat } from "../Beasts.ts";
import type { Diorama } from "../Diorama.ts";
import { person } from "../Folk.ts";
import { cushion, lamp, paving } from "../Indoors.ts";
import { curve, model } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { cord, first, of, softly } from "../Outdoors.ts";
import { candlestick, cobalt, exhibit, gemBowl, glassLamp, gold, marble, pointed, porcelain, rolledRugs, sabres, starred, tavla, teal, throne, treasure } from "../PalaceLand.ts";
import { gold as coins } from "../Pieces.ts";
import { blurred, facade, graded, luck, pendant, timber, whole } from "../Props.ts";
import { chest } from "../Shores.ts";
import type { Mood } from "../Stage.ts";
import { rise } from "../Stage.ts";
import { drawToy, drawToyLayer, inMood } from "../Toys.ts";
import type { Build, Wanted } from "../Toys.ts";

const moonlit: Partial<Mood> = { tint: [0.36, 0.5, 0.86], front: 2, contrast: 1.12, richness: 1.12, pool: [900, 500, 1250, 0.42] };
const wallAt = 94;
const [left, top, right, bottom] = [84, 112, 1836, 1006];

const ellipse = (wide: number, high: number): Flat[] => Array.from({ length: 120 }, (_, side) => [Math.cos((side / 120) * whole) * wide, Math.sin((side / 120) * whole) * high]);
const deck = 13;
const [across, down] = [73, 74.5];
const polished = (colour: string): Skin => ({ kind: "floor", colour });
const flagstone = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const).flatMap(([x, y]) => [-1, 1].map((side): Flat => [(x * (across - 11) - y * side * 11) * 0.98, (y * (down - 11) + x * side * 11) * 0.98]));
const inset = (): Mould => model("heist inset", (mould) => {
    mould.box(first, 0, 0, -3, 19.4, 19.4, 3, 0.8);
    mould.slab(gold, [starred(4, 7.4, 3)], -0.4, 1, 0.4, 2, false);
});
const lozenge = (): Mould => model("heist lozenge", (mould) => mould.slab(first, [[[-10, 0], [0, -5], [10, 0], [0, 5]]], 0, 1, 0.5));
const ringed = (mould: Mould, skin: Skin, wide: number, high: number, thick: number, z: number): void => mould.tube(skin, [...ellipse(wide, high), [wide, 0] as Flat].map(([x, y]): Vec => [x, y, z]), thick, 9);
const shard = (mould: Mould, skin: Skin, turn: number, from: number, to: number, half: number, high: number): void => mould.within(spun(turn), () => {
    for (const side of [-1, 1]) mould.sheet(skin, 3, 9, (out, along) => [from + (to - from) * along, side * half * (1 - along) * out, high * (1 - along) * (1 - out) + 0.4], -side);
    mould.sheet(skin, 3, 3, (out, along) => [from - half * 0.5 * along, half * (1 - along) * (2 * out - 1), high * (1 - along) * (1 - Math.abs(2 * out - 1)) + 0.4], 1);
});
const rim = (off: number): Flat[] => softly([[left - off, 500], [left - off, top - off], [right + off, top - off], [right + off, bottom + deck * rise + off], [left - off, bottom + deck * rise + off], [left - off, 500]], [0, 54, 54, 54, 54, 0]);

const layFloor = (toys: Diorama) => {
    const { loose } = toys;
    loose.box({ kind: "stone", colour: "#5d7488" }, 960, 566, -5, 1800, 950, 4, 0.4);
    for (let row = 0; row < 13; row++) for (let place = 0; place < 25; place++) {
        const [x, y] = [left + across * place, top + down * row];
        if (((x - 960) / 464) ** 2 + ((y - 540) / 284) ** 2 < 0.6) continue;
        if ((row + place) % 2) toys.copy(inset(), moved(x, y), "#2d466f");
        else loose.within(moved(x, y), () => loose.slab(polished(of(["#7f9aae", "#7892a7", "#87a1b3", "#718ca2"], Math.floor(luck(place * 1.7, row * 2.9) * 3.99))), [flagstone], -3, 3, 1.6, 2, false));
    }

    loose.within(moved(960, 540), () => {
        loose.slab(polished("#35507c"), [ellipse(462, 282)], -1, 3.4, 1);
        loose.slab(polished("#47658f"), [ellipse(459, 279), ellipse(444, 264)], 0, 3.2, 0.6);
        ringed(loose, gold, 461, 281, 3, 2.4);
        ringed(loose, gold, 444, 264, 1.6, 2.6);
        loose.within(placed(moved(0, 0, 2.2), sized(1, 0.6, 1)), () => {
            for (let ray = 0; ray < 16; ray++) shard(loose, { kind: "painted", colour: ray % 2 ? "#5d7a9e" : "#8aa3bd" }, (ray / 16) * whole, 124, ray % 2 ? 300 : 408, ray % 2 ? 21 : 26, ray % 2 ? 4.6 : 6);
        });
        loose.slab(polished("#2d466f"), [ellipse(111, 64)], 0, 6, 1.6);
        ringed(loose, gold, 110, 63, 2.4, 5.6);
        loose.within(placed(moved(0, 0, 5.6), sized(1, 0.6, 1)), () => {
            for (let ray = 0; ray < 8; ray++) shard(loose, { kind: "painted", colour: "#d8d2c4" }, (ray / 8) * whole + whole / 16, 34, 92, 15, 4.4);
            loose.ball(gold, 0, 0, 0, 17, 17, 7);
        });
    });

    const edge = softly([[left + 11, top + 60], [left + 11, top + 11], [right - 11, top + 11], [right - 11, bottom - 11], [left + 11, bottom - 11], [left + 11, top + 60]], [0, 44, 44, 44, 44, 0]);
    toys.lane({ kind: "felt", colour: "#8c2f3f" }, edge, [[-11, -2], [-11, 0.7], [11, 0.7], [11, -2]]);
    let [walked, next] = [0, 13];
    edge.slice(1).forEach(([x, y], place) => {
        const [fromX, fromY] = edge[place];
        const far = Math.hypot(x - fromX, y - fromY);
        for (; next < walked + far; next += 26) toys.copy(lozenge(), placed(moved(fromX + ((x - fromX) * (next - walked)) / far, fromY + ((y - fromY) * (next - walked)) / far, 0.4), spun(Math.atan2(y - fromY, x - fromX))), "#d3bd86");
        walked += far;
    });
    loose.slab(marble, [[[-60, 40], [1980, 40], [1980, 1140], [-60, 1140]], rim(0)], -4, deck + 4, 2.6);
    loose.slab({ kind: "stone", colour: "#e2d8d2" }, [rim(11), rim(-0.6)], deck - 6, 9, 3, 4);
    const laying = { tones: ["#cfc4c6", "#c4b8bd", "#d6cccb", "#bdb1b9"], grout: "#8f8591", size: 43, z: deck - 2.4 };
    paving(toys, "tiles", [-6, wallAt, left - 13, 1096], { ...laying, seed: 3 });
    paving(toys, "tiles", [right + 13, wallAt, 1926, 1096], { ...laying, seed: 11 });
    paving(toys, "tiles", [left - 13, bottom + deck * rise + 13, right + 13, 1096], { ...laying, seed: 6 });
    shineIn(toys);
};
const shineIn = (toys: Diorama): void => {
    const print = toys.print(-1, 5);
    for (const [x, strength] of [[232, 0.42], [360, 0.36], [1352, 0.36], [1480, 0.42], [1608, 0.36]] as const) {
        const at = (over: number, along: number): Flat => [x + over * 86 + along * 128, top + 34 + along * 236];
        blurred(print, 2, x - 8, top + 26, 230, 252, () => { for (let pane = 0; pane < 18; pane++) {
            const [column, row] = [pane % 3, Math.floor(pane / 3)];
            const near = (over: number) => (row === 5 ? 0.3 + 0.6 * (1 - Math.abs(over * 2 - 1)) : 0.88);
            const [from, to] = [(column + 0.08) / 3, (column + 0.92) / 3];
            print.beginPath();
            for (const [over, along] of [[from, 0], [to, 0], [to, near(to)], [(from + to) / 2, near((from + to) / 2)], [from, near(from)]] as const) print.lineTo(...at(over, (row + 0.06 + along * 0.94) / 6));
            print.fillStyle = `rgba(214, 230, 255, ${strength * (1 - 0.1 * row)})`;
            print.fill();
        } });
    }
};

const dado = (variant: number): Mould => model(`heist dado${variant}`, (mould) => facade(mould, 0, 0, 0, () => {
    mould.box({ kind: "enamel", colour: "#d9dccf" }, 0, 0, -2, 21, 21, 3.4, 0.8);
    mould.slab(variant ? teal : cobalt, [starred(4 + variant * 2, 8.6, 4)], 1, 1, 0.4);
    mould.ball({ kind: "enamel", colour: "#c23b3b" }, 0, 0, 1.8, 2.2, 2.2, 0.8);
    for (let corner = 0; corner < 4; corner++) mould.ball(cobalt, 9 * (corner % 2 ? 1 : -1), 9 * (corner < 2 ? 1 : -1), 1.4, 2.6, 2.6, 0.6);
}));
const bays = [0, 128, 268, 392, 530, 668, 790, 918, 1052, 1172, 1302, 1398, 1556, 1652, 1778, 1920];
const layWall = (toys: Diorama) => {
    const { loose } = toys;
    for (let tile = 0; tile < 88; tile++) toys.copy(dado(tile % 2), moved(tile * 22 + 3, wallAt, 17));
    facade(loose, 0, wallAt, 0, () => {
        loose.box({ kind: "painted", colour: "#223b66" }, 960, -80, -22, 1980, 180, 4, 1);
        loose.box(marble, 960, -3, -2, 1980, 8, 8, 1.8);
        loose.box(gold, 960, -30, -2, 1980, 4, 6, 1.6);
        loose.box({ kind: "painted", colour: "#8c2f3f" }, 960, -128, -2, 1980, 14, 6, 1.6);
        loose.box(gold, 960, -119, -2, 1980, 3, 8, 1.4);
        bays.slice(1).forEach((end, bay) => {
            const from = bays[bay];
            const [middle, wide] = [(from + end) / 2, end - from];
            const [kind, arch] = [(["window", "niche", "panel", "window", "niche", "panel", "niche", "window", "niche", "panel", "niche", "throne", "panel", "window", "niche"] as const)[bay], Math.min(76, wide - 34)];
            loose.within(moved(middle, -32), () => {
                loose.slab({ kind: "painted", colour: bay % 3 ? "#3a7f8f" : "#35708c" }, [[[-wide / 2, 0], [-wide / 2, -88], [wide / 2, -88], [wide / 2, 0]], pointed(arch, 78)], -14, 13, 1);
                loose.slab(gold, [pointed(arch + 7, 82), pointed(arch, 78)], -3, 4, 1.2);
                if (kind === "window") {
                    loose.slab({ kind: "glow", colour: "#86adf0", glow: 0.42 }, [pointed(arch, 78)], -18, 2, 0.5);
                    for (let bar = -3; bar < 4; bar++) for (const way of [0.62, -0.62]) loose.within(placed(moved(bar * 13, -34, -14), spun(way)), () => loose.box(timber, 0, 0, 0, 2.2, 96, 2, 0.6));
                } else if (kind === "panel") {
                    loose.slab({ kind: "enamel", colour: "#d6dacd" }, [pointed(arch, 78)], -14, 8, 0.8);
                    loose.tube(teal, curve([0, -4, -5.4], [-22, -30, -5.4], [2, -62, -5.4], 14), 1.2, 6);
                    loose.tube(teal, curve([0, -4, -5.4], [24, -26, -5.4], [-4, -54, -5.4], 14), 1.2, 6);
                    for (const [x, y, size, tone] of [[-13, -26, 6, 0], [15, -28, 6.4, 1], [0, -48, 7, 1], [-8, -10, 4, 1], [10, -12, 4, 0]] as const) loose.slab(tone ? cobalt : { kind: "enamel", colour: "#c23b3b" }, [starred(5, size, size * 0.6).map(([a, b]): Flat => [x + a, y + b])], -6, 1.6, 0.6);
                } else if (kind === "niche") loose.box(gold, 0, -1, -16, arch, 3, 14, 1);
            });
            loose.box(marble, end, -34, -4, 15, 10, 13, 2.4);
            loose.within(placed(moved(end, -36, 3), spun(Math.PI / 2, 0)), () => loose.post({ kind: "stone", colour: "#d3bda9" }, 0, 0, 0, 4.6, 80, 1));
        });
    });
    for (const [x, kind, size] of [[186, 3, 0.8], [599, 0, 0.86], [866, 5, 0.9], [1098, 4, 0.84], [1350, 1, 0.8], [1846, 0, 0.8]] as const) toys.put(treasure(kind), x, 90, { size, z: 32 });
    for (const x of [218, 830, 1130]) toys.put(lamp(4), x, 91, { size: 0.8, z: 33, tint: "#e6b64e" });
    for (const [x, z, tone, size] of [[331, 34, 0, 1.26], [729, 24, 1, 1.3], [985, 42, 0, 1.2], [1237, 27, 1, 1.34], [1604, 38, 0, 1.24], [1715, 22, 1, 1.3]] as const) toys.put(glassLamp(tone), x, 110, { size, z });
};

const layThings = (toys: Diorama) => {
    const { loose } = toys;
    const stand = (kind: number, plinth: number, x: number, y: number, tint: string, other: string, size: number) => toys.put(exhibit(kind, plinth), x, y, { size, tint, other, z: 5 });
    toys.put(throne(), 1477, 104, { z: 5, size: 1.24 });
    for (const [x, y, size] of [[1383, 104, 0.74], [1569, 106, 0.8], [62, 548, 1], [1896, 606, 1.04]] as const) toys.put(candlestick(), x, y, { size, z: 5 });
    stand(0, 1, 42, 216, "#c9b29d", "#2a55ad", 1.32);
    stand(1, 2, 41, 646, "#b99f9a", "#1f9d94", 1.3);
    toys.put(sabres(), 43, 756, { size: 1.42, z: 5 });
    stand(2, 0, 1881, 238, "#c7b19e", "#8c2f3f", 1.12);
    stand(3, 1, 1879, 394, "#b8a3a0", "#2a55ad", 1.2);
    stand(4, 2, 1878, 690, "#c9b29d", "#8c2f3f", 1.16);
    stand(5, 0, 1880, 968, "#bba59b", "#1f9d94", 1.26);
    toys.put(porcelain(0), 1888, 516, { size: 1.42, z: 5 });
    toys.put(porcelain(1), 1862, 545, { size: 1.12, z: 5, turn: 0.4 });
    toys.put(chest(), 1879, 826, { size: 2.2, z: 5, turn: 0.1 });
    loose.within(placed(moved(1861, 862, 5), sized(0.72)), () => coins(toys));
    loose.box({ kind: "felt", colour: "#7f2536" }, 42, 388, 5, 74, 172, 1.8, 0.8);
    loose.box({ kind: "felt", colour: "#d6a243" }, 42, 388, 5.6, 64, 162, 1.5, 0.6);
    loose.box({ kind: "felt", colour: "#254a80" }, 42, 388, 6, 60, 158, 1.5, 0.6);
    for (let band = 0; band < 9; band++) loose.box({ kind: "felt", colour: of(["#b3283a", "#d6a243", "#2f7d63"], band) }, 42, 318 + band * 17.4, 6.4, 60, band % 3 ? 3 : 7, 1.6, 0.4);
    toys.put(cushion(0), 34, 336, { size: 1.24, z: 7, tint: "#b3283a", other: "#e0b85a" });
    toys.put(person({ legs: "floor", build: 2, asleep: true, head: "turban", hat: "#e2d5bb", beard: "full", hair: "#4a3229", shirt: "#c98a2f", trousers: "#3f5f9a", skin: "#cf9364" }), 34, 340, { size: 1.42, z: 14, turn: -0.42, leaning: 0.1 });
    toys.put(tavla(), 43, 404, { size: 1.02, z: 7 });
    toys.put(cushion(1), 40, 462, { size: 1.16, z: 7, tint: "#2f7d63", other: "#e0b85a", turn: 0.2 });
    toys.put(lamp(3), 70, 330, { size: 0.9, z: 7, tint: "#e6b64e" });
    toys.put(rolledRugs(), 41, 862, { size: 1.16, z: 5, turn: 0.06 });
    toys.put(cat(0, "sleep"), 42, 860, { size: 1.06, z: 31, turn: 0.3 });
    toys.put(porcelain(0), 25, 974, { size: 1.3, z: 5 });
    toys.put(gemBowl(), 60, 990, { size: 1.1, z: 5 });
};

const treasury: Build = (toys) => {
    toys.top = 150;
    layFloor(toys);
    layWall(toys);
    toys.loose.within(moved(0, (deck - 5) * rise, deck - 5), () => layThings(toys));
    toys.light([470, 210, 60], 230, "#b9dcff", 0.9);
    toys.light([72, 340, 34], 190, "#ffb45c", 0.62);
    for (const x of [1383, 1569]) toys.light([x, 122, 58], 190, "#ffbe6a", 0.6);
    toys.light([70, 570, 70], 190, "#ffb45c", 0.5);
    toys.light([1884, 628, 70], 190, "#ffb45c", 0.5);
    for (const x of [206, 842, 1118]) toys.light([x, 104, 52], 120, "#ffb45c", 0.6);
};

const rug = (colour: string): Build => ({ loose }) => {
    const [bright, , mid, deep, dark] = graded([colour, "#0d0a14"], 8);
    const felt = (tone: string): Skin => ({ kind: "felt", colour: tone });
    const flat = (tone: string, from: number, to: number, up: number) => loose.lathe(felt(tone), 0, 0, 0, [[from, up, 0, 1], [to, up, 0, 1]], 72);
    loose.lathe(felt(bright), 0, 0, -1, eased([[60, 2], [62, 4.4], [70, 4.4], [70, 0]], [0, 1.6, 1.8, 0]), 72);
    flat(deep, 48, 63, 2.6);
    flat("#cdb98f", 45, 48.4, 2.9);
    flat(mid, 0, 45.6, 2.6);
    for (let petal = 0; petal < 12; petal++) loose.within(spun((petal / 12) * whole), () => {
        loose.slab(felt(petal % 2 ? "#cdb98f" : dark), [[[24, 0], [32, -5.4], [43, 0], [32, 5.4]]], 1.6, 1.5, 0.5);
        loose.within(spun(whole / 24), () => loose.slab(felt(bright), [[[51, 0], [55.6, -5], [60, 0], [55.6, 5]]], 1.6, 1.5, 0.5));
    });
    flat("#cdb98f", 22.4, 25, 3);
    flat(dark, 0, 23, 2.8);
};
const rugOf = (colour: string): Wanted => ({ key: `heist rug ${colour}`, box: [164, 164], build: rug(colour) });

const beacons = 8;
const beaconOf = (phase: number): Wanted => ({
    key: `heist beacon ${phase}`,
    box: [40, 50, 8],
    floats: true,
    build: ({ loose }) => {
        loose.lathe(gold, 0, 0, 0, eased([[0, 0], [11, 0], [11, 4], [8.6, 7], [0, 7]], [0, 1, 1.4, 1, 0]), 24);
        loose.lathe(phase < 0 ? { kind: "enamel", colour: "#7d2230" } : { kind: "glow", colour: "#e01b2c", glow: 0.42 }, 0, 0, 7, eased([[0, 0], [8.2, 0], [8.2, 9], [0, 16.4]], [0, 0, 7, 0], 6), 26);
        const turn = (Math.max(0, phase) / beacons) * whole;
        if (phase >= 0) loose.ball({ kind: "glow", colour: "#ffb08a", glow: 1 }, Math.cos(turn) * 5.4, Math.sin(turn) * 5.4, 14, 3.4, 3.4, 5);
        loose.ball(gold, 0, 0, 24, 1.8);
    },
});

const ropeLong = 232;
const swinging: Build = (toys) => toys.facing(0, 0, 12, () => {
    const { loose } = toys;
    const hemp: Skin = { kind: "cloth", colour: "#c9a769" };
    cord(loose, [[0, 0, 0], [0, 168, 0]], 2.6, hemp);
    loose.ball(hemp, 0, 168, 0, 6, 5, 6);
    const canvas: Skin = { kind: "cloth", colour: "#7d6a92" };
    loose.blob(canvas, -4, 200, 0, 21, 23, 16, 0.14, 5);
    loose.tube(canvas, [[0, 180, 0], [0, 168, 1]], (share) => 6 + 5 * share, 12);
    loose.tube(hemp, [[-7, 179, 4], [0, 181, 7], [7, 179, 4]], 1.8, 7);
    loose.slab({ kind: "cloth", colour: "#d29a45" }, [[[-15, 196], [-3, 194], [-2, 207], [-14, 208]]], 13, 3, 1);
    for (const [x, y] of [[-15, 196], [-3, 194], [-2, 207], [-14, 208]] as const) loose.ball(hemp, x * 0.92, y, 16, 0.9);
    for (const [x, y, turn] of [[20, 205, 0.5], [30, 198, -0.16]] as const) {
        pendant(loose, { kind: "cloth", colour: "#e8dcc0" }, [2, 172, 6], [x, y - 6, 9], -3, 0.8, 8);
        loose.within(placed(moved(x, y, 8), spun(turn)), () => {
            loose.ball({ kind: "felt", colour: "#37404f" }, 0, 6, 0, 5.4, 11, 5);
            loose.ball({ kind: "felt", colour: "#1f2530" }, 0, 0, 3, 3.4, 4.6, 3);
            loose.box({ kind: "clay", colour: "#d9c9a8" }, 0, 6, -5, 10, 22, 2.4, 1.1);
        });
    }
});

const moonlight = (context: CanvasRenderingContext2D, now: number) => {
    const beam = context.createRadialGradient(0, 0, 0, 0, 0, 100);
    for (const [at, strength] of [[0, 0.3], [0.55, 0.2], [0.85, 0.05], [1, 0]] as const) beam.addColorStop(at, `rgba(196, 224, 255, ${strength})`);
    context.fillStyle = beam;
    for (const [x, y, wide, high, share] of [[472, 224, 1.24, 0.92, 1], [470, 96, 0.52, 1.7, 0.7]] as const) {
        context.save();
        context.globalAlpha *= share * (0.86 + 0.14 * Math.sin(now / 1900));
        context.translate(x, y);
        context.scale(wide, high);
        context.fillRect(-100, -100, 200, 200);
        context.restore();
    }
};
export const drawTreasury = (context: CanvasRenderingContext2D, now: number, pads: readonly { x: number; y: number; colour: string }[]): boolean => {
    const isHere = drawToyLayer(context, "heistRoom", "treasury", treasury, moonlit);
    if (isHere) moonlight(context, now);
    for (const { x, y, colour } of pads) if (isHere) drawToy(context, rugOf(colour).key, x, y, rugOf(colour).box, rug(colour), { others: () => pads.map((pad) => rugOf(pad.colour)) });
    return isHere;
};
export const drawHeist = (context: CanvasRenderingContext2D, now: number, alarm: number): void => {
    for (const [phase, share] of [[-1, 1], [Math.floor(now / 70) % beacons, alarm]]) {
        if (!share) continue;
        const { key, box, build } = beaconOf(phase);
        context.globalAlpha = share;
        for (const x of [268, 1652]) drawToy(context, key, x, wallAt - 4, box, build, { floats: true, others: () => Array.from({ length: beacons + 1 }, (_, each) => beaconOf(each - 1)) });
    }
    context.globalAlpha = 1;
    context.save();
    context.translate(455, -70);
    context.rotate(0.034 * Math.sin(now / 900));
    inMood(moonlit, () => drawToy(context, "heist rope", 0, 0, [110, ropeLong + 40, -ropeLong / 2 - 10, 6], swinging, { floats: true, steady: true }));
    context.restore();
};

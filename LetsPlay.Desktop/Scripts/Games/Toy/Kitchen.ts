import { clay, mixed } from "./Clay.ts";
import { oblong } from "./Diner.ts";
import type { Diorama } from "./Diorama.ts";
import { basket, china, dish, flask, fruit, jar, pan, vegetable } from "./Indoors.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { of, pane, ringOf, shine } from "./Outdoors.ts";
import { brass, facade, ink, luck, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";
import { drawToy } from "./Toys.ts";

const dark: Skin = { kind: "clay", colour: "#262c42" };
const cloth = (colour: string): Skin => ({ kind: "cloth", colour });

export type Front = "doors" | "drawers" | "niche" | "rack" | "towel" | "sink";
export const fronted = (mould: Mould, kind: Front, from: number, to: number, y: number, low: number, high: number, colour: string, linen: string): void => {
    const [skin, sunk]: [Skin, Skin] = [{ kind: "painted", colour }, { kind: "painted", colour: mixed(colour, "#33405c", 0.24) }];
    const [middle, wide, tall] = [(from + to) / 2, to - from, high - low];
    const leaf = (x: number, z: number, across: number, up: number, knobAt: number) => {
        mould.box(skin, x, y - 1, z, across - 2.4, 3, up - 2, 1.2);
        if (up > 20) { mould.box(sunk, x, y + 0.2, z + 5, across - 13, 1.4, up - 12, 0.6); mould.box(skin, x, y + 0.7, z + 7.4, across - 19, 1.4, up - 17, 0.7); }
        mould.ball(brass, x + knobAt, y + 2.6, z + up * (up > 20 ? 0.7 : 0.48), 2.7);
    };
    if (kind === "drawers") for (let row = 0; row < 3; row++) leaf(middle, low + (row * tall) / 3, wide, tall / 3, 0);
    else if (kind === "doors" || kind === "towel") {
        const doors = wide > 66 ? 2 : 1;
        for (let door = 0; door < doors; door++) leaf(from + ((door + 0.5) * wide) / doors, low, wide / doors, tall, (door ? -1 : 1) * (wide / doors / 2 - 8));
        if (kind === "doors") return;
        mould.tube(brass, [[from + 10, y + 3.4, high - 7], [to - 10, y + 3.4, high - 7]], 1.4, 6);
        for (const [x, tone] of [[-9, linen], [11, "#e0d3b8"]] as const) mould.box(cloth(tone), middle + x, y + 3.6, high - 33 - x * 0.2, 17, 2.6, 28, 1.2);
    } else {
        pane(mould, dark, middle, y - 0.4, low, wide - 5, kind === "sink" ? tall - 19 : tall);
        for (const x of [from + 1.6, to - 1.6]) mould.box(skin, x, y - 1, low, 3.2, 3, tall, 1);
        if (kind === "niche") for (let place = 0; place < Math.round(wide / 44); place++) mould.box(cloth(of(["#a87c49", "#c0935a"], place)), from + ((place + 0.5) * wide) / Math.round(wide / 44), y - 3, low + 1, 33, 10, tall * (place % 2 ? 0.62 : 0.5), 3);
        else if (kind === "rack") for (let place = 0; place < 10; place++) facade(mould, from + 14 + (place % 5) * 19 + (place > 4 ? 6 : 0), y - 1, low + (place > 4 ? 31 : 11), () => { mould.lathe({ kind: "glass", colour: of(["#4f7a55", "#6a3a48", "#4d6a86", "#7a6a3a"], place) }, 0, 0, 0, eased([[0, 0], [8, 0], [7, 2.4], [0, 1]], 0.6), 16); mould.ball({ kind: "clay", colour: "#d1a56e" }, 0, 0, 2, 3, 3, 1.4); });
        else {
            mould.sheet(cloth(linen), 45, 5, (across, down) => [from + 4 + across * (wide - 8), y + 1.6 * Math.sin(across * 56) + 0.6, high - 18 - down * (tall - 19)]);
            mould.box(china, middle, y - 8, high - 20, wide - 2, 22, 26, 2);
            mould.slab(china, [oblong(from, y - 45, to, y + 4.4, 7), oblong(from + 8, y - 38, to - 8, y - 6, 5)], high + 2, 7.6, 2.4);
        }
    }
};

export const ironRange = (toys: Diorama, x: number, y: number): void => {
    const { loose } = toys;
    const enamel = (colour: string): Skin => ({ kind: "enamel", colour });
    const arch = (half: number, lift: number): Flat[] => [[half, 0], ...Array.from({ length: 13 }, (_, step): Flat => [Math.cos((step / 12) * Math.PI) * half, -7 - lift - Math.sin((step / 12) * Math.PI) * half]), [-half, 0]];
    loose.within(moved(x, y, 0), () => {
        loose.box(dark, 0, -12, 0, 176, 12, 8, 2);
        loose.box(enamel("#3b4c66"), 0, -34, 7, 188, 58, 45, 5);
        loose.box(ink, 0, -31, 51, 200, 68, 6, 2);
        for (const side of [-65, 65]) {
            loose.box(enamel("#465a78"), side, -5, 12, 50, 4, 33, 2.4);
            loose.tube(brass, [[side - 17, -1, 38], [side + 17, -1, 38]], 1.6, 6);
            facade(loose, side, -3, 24, () => loose.lathe(china, 0, 0, 0, eased([[0, 0], [6.4, 0], [5, 1], [0, 1]], 0.4), 20));
        }
        facade(loose, 0, -6, 9, () => {
            loose.slab(brass, [arch(35, 0)], 0, 3, 1.2);
            loose.slab(shine(true, "#ff8a34", 0.3), [arch(30, 1)], 0.6, 2.8, 0.4);
            for (const bar of [-16, 0, 16]) loose.box(ink, bar, -18, 2.6, 3, 32 - Math.abs(bar) * 0.4, 2, 0.8);
        });
        for (const [along, far] of [[-20, 15], [70, 17]] as const) loose.tube({ kind: "metal", colour: "#59616e" }, ringOf(far, 57.4, 26).map(([a, b, c]) => [along + a, b - 42, c] as const), 1.7, 6);
        loose.tube(brass, [[-98, 4, 50], [98, 4, 50]], 2, 8);
        loose.tube(enamel("#2f3b50"), [[-20, -54, 57], [-20, -54, 220]], 13, 16);
    });
    toys.put(pan(3), x - 62, y - 38, { z: 57, size: 2.3, tint: "#5a8fa8" });
    toys.put(pan(2), x + 34, y - 38, { z: 57, size: 2, tint: "#b9543f" });
    toys.light([x, y + 24, 26], 170, "#ff9444", 1.7);
};

export const openFridge = (toys: Diorama, x: number, y: number, tone: string): void => {
    const { loose } = toys;
    const [shell, lining, glass]: [Skin, Skin, Skin] = [{ kind: "enamel", colour: tone }, { kind: "enamel", colour: "#eee4cf" }, { kind: "glass", colour: "#d6e2e0" }];
    loose.within(moved(x, y, 0), () => {
        pane(loose, shine(true, "#ffe6b4", 0.5), 0, -78, 8, 120, 186);
        for (const side of [-60, 60]) loose.box(shell, side, -42, 3, 11, 80, 200, 4);
        for (const z of [2, 190]) loose.box(shell, 0, -42, z, 130, 80, 12, 4);
        for (const z of [52, 97]) loose.box(glass, 0, -42, z, 110, 66, 3, 1);
        loose.within(placed(moved(63, -3, 0), spun(0.24)), () => {
            loose.box(shell, 62, -4, 4, 124, 9, 198, 4);
            loose.box(lining, 62, 1, 10, 108, 4, 184, 3);
            for (const z of [18, 78, 132]) { loose.box(glass, 56, 16, z - 2, 104, 3, 11, 1.2); loose.box(lining, 56, 9, z - 3, 104, 14, 3, 1); }
        });
    });
    for (const [build, variant, along, z, size] of [[flask, 1, -35, 100, 1.7], [flask, 4, -19, 100, 1.45], [dish, 8, 13, 100, 1.7], [fruit, 7, 40, 100, 1.8], [jar, 3, -38, 55, 1.35], [dish, 13, 0, 55, 1.7], [jar, 2, 39, 55, 1.6], [vegetable, 1, -36, 11, 2], [basket, 0, -2, 11, 1.5], [flask, 0, 32, 11, 1.5]] as const) toys.put(build(variant), x + along, y - 32, { z, size, tint: "#e9ddc6" });
    for (const [row, build] of [flask, jar, fruit].entries()) for (const place of [0, 1, 2]) toys.copy(build(row === 2 ? 5 - (place % 2) * 4 : place + 1), placed(moved(x + 63, y - 3, 0), spun(0.24), moved(26 + place * 20, 9, [18, 78, 132][row]), sized(1.25, 1, 1)));
    toys.light([x - 1, y - 24, 110], 190, "#ffe2a6", 1.5);
    toys.light([x - 7, y + 66, 46], 210, "#ffdf9c", 0.8);
};

export const cake = (): Mould =>
    model("kitchen cake", (mould) => {
        mould.lathe(china, 0, 0, 0, eased([[0, 0], [12, 0], [5, 3], [4, 8], [31, 10], [32, 12], [0, 11]], [0, 1, 2, 2, 1, 0.6, 0]), 36);
        for (const [z, far, high, tone] of [[11, 27, 9, "#c98a4e"], [20, 27.6, 3, "#f0e2c4"], [23, 27, 8, "#c98a4e"], [30, 28, 5, "#d98a92"], [35, 17, 8, "#c98a4e"], [42, 18, 5, "#d98a92"]] as const) mould.lathe({ kind: "clay", colour: tone }, 0, 0, z, eased([[0, 0], [far, 0], [far, high], [0, high]], [0, 1.4, 2, 0]), 36);
        for (let drip = 0; drip < 13; drip++) mould.ball({ kind: "clay", colour: "#d98a92" }, Math.cos((drip / 13) * whole) * 27, Math.sin((drip / 13) * whole) * 27, 30 - 2 * (drip % 3), 3.4, 3.4, 5);
        for (let cherry = 0; cherry < 9; cherry++) mould.ball({ kind: "enamel", colour: "#c43340" }, cherry ? Math.cos((cherry / 8) * whole) * 22.4 : 0, cherry ? Math.sin((cherry / 8) * whole) * 22.4 : 0, cherry ? 37 : 50, 3.6);
    });

const sprinkles = ["#ffd24a", "#6fb7f2", "#ffffff", "#8fd36a"];
const treats: readonly ((mould: Mould) => void)[] = [
    (mould) => {
        mould.lathe(clay("#e0a04c"), 0, 0, 0, eased([[0, 0], [12.6, 0], [14, 3.4], [11, 6.4], [0, 7.4]], [0, 1.6, 2.4, 4, 0]), 30);
        for (let chip = 0; chip < 7; chip++) mould.ball({ kind: "enamel", colour: "#5a3220" }, Math.cos(chip * 2.4 + 0.6) * 3.8 * Math.sqrt(chip), Math.sin(chip * 2.4 + 0.6) * 3.8 * Math.sqrt(chip), 6.9 - chip * 0.16, 2.5, 2.3, 1.7);
    },
    (mould) => {
        for (const [kernel, [x, y]] of [[-7, 4], [7.4, 3], [0, -7]].entries()) {
            for (let lobe = 0; lobe < 6; lobe++) {
                const [turn, far] = [lobe * 2.4 + kernel, lobe ? 4.2 : 0];
                mould.ball(clay(lobe % 3 === 2 ? "#ffe9b4" : "#fff8e6"), x + Math.cos(turn) * far, y + Math.sin(turn) * far, 5 + (lobe ? 2.4 * luck(kernel, lobe) : 3), 3.4 + 1.2 * luck(lobe, kernel + 3));
            }
            mould.ball(clay("#eeb24a"), x + 0.6, y + 0.8, 10, 2.1, 1.9, 1.7);
        }
    },
    (mould) => {
        mould.tube(clay("#dc9c4e"), ringOf(8.6, 4.6, 30), 5.2, 14);
        mould.tube({ kind: "enamel", colour: "#f27fab" }, ringOf(8.5, 6, 30), 4.7, 14);
        for (let bit = 0; bit < 11; bit++) mould.within(placed(moved(Math.cos(bit * 2.4) * (6.6 + (bit % 3) * 1.9), Math.sin(bit * 2.4) * (6.6 + (bit % 3) * 1.9), 10.2), spun(bit * 1.7)), () => mould.box(clay(of(sprinkles, bit)), 0, 0, 0, 3.4, 1.4, 1.2, 0.6));
    },
    (mould) => {
        mould.within(placed(moved(0, -8, 8), spun(-Math.PI / 2, 0)), () => {
            mould.lathe({ kind: "enamel", colour: "#ee4434" }, 0, 0, 0, eased([[0, 0], [7, 0.4], [10.6, 5], [8.6, 13], [3.4, 20], [0, 21]], [0, 3, 5, 6, 3, 0], 5), 32);
            for (let seed = 0; seed < 26; seed++) {
                const [turn, up] = [seed * 2.4, 3 + (seed % 5) * 3.4];
                const far = up < 6 ? 9.4 + up * 0.18 : 10.7 - (up - 6) * 0.42;
                mould.ball(clay("#ffd87a"), Math.cos(turn) * far, Math.sin(turn) * far, up, 0.8, 0.8, 1.2);
            }
            for (let leaf = 0; leaf < 6; leaf++) mould.within(spun((leaf / 6) * whole), () => mould.ball(clay("#5fae3f"), 5, 0, 0, 5, 2.6, 1.2));
        });
    },
    (mould) => {
        const wedge = eased([[-2, 14], [-26, 9], [16, -17], [25, -2], [22, 13], [-2, 14]], [0, 4, 4, 8, 4, 0], 5).map(([x, y]): Flat => [x, y]);
        mould.slab({ kind: "enamel", colour: "#f2a92e" }, [wedge], 0, 3.4, 1);
        mould.slab(clay("#ffc93c"), [wedge], 2.6, 13, 2.2);
        for (const [x, y, far] of [[-9, 6, 3], [4, -3, 4.4], [15, 4, 3.4], [15, -8, 2.4], [3, 8, 2.2]] as const) mould.ball(clay("#dc9320"), x, y, 15.3, far, far, 0.9);
        for (const [x, z, far] of [[-12, 7, 2.6], [4, 9, 3.2], [16, 6, 2.4]] as const) mould.ball(clay("#dc9320"), x, 11.6 + (x > 0 ? 2.2 : 0), z, far, 1, far);
    },
];
const treatToy = (food: number, turn: number): Wanted => ({ key: `kitchen treat ${food} ${turn}`, box: food === 4 ? [70, 64, 8] : [48, 48, 5], build: ({ loose }) => loose.within(spun(turn * 0.6), () => treats[food](loose)) });
const allTreats = (): readonly Wanted[] => [0, 1, 2, 3].flatMap((food) => [-1, 0, 1].map((turn) => treatToy(food, turn))).concat(treatToy(4, 0));
export const drawTreat = (context: CanvasRenderingContext2D, food: number, turn: number): boolean => {
    const { key, box, build } = treatToy(food, turn);
    return drawToy(context, key, 0, 0, box, build, { steady: true, finer: 1.2, others: allTreats });
};

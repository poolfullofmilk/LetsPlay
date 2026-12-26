import { oblong } from "./Diner.ts";
import type { Diorama } from "./Diorama.ts";
import { standing } from "./Front.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { every, luck, skin, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";
import { lettered } from "./WestLand.ts";

const round = (count: number, spot: (turn: number, step: number) => Vec): Vec[] => every(count + 1, (step) => spot((step / count) * whole, step));
const crumb = skin("clay", "#dcb478");
const crust = skin("clay", "#b06f2b");

const bunFoot = (): Mould =>
    model("burger foot", (mould) => {
        mould.lathe(crust, 0, 0, 0, eased([[0, 0], [98, 0], [111, 8], [113, 18], [109, 26], [0, 26]], [0, 6, 8, 6, 3, 0]), 52);
        mould.lathe(crumb, 0, 0, 23, eased([[0, 0], [107, 0], [107, 5], [0, 5.4]], 2), 52);
    });

const bunCrown = (): Mould =>
    model("burger crown", (mould) => {
        mould.lathe(crumb, 0, 0, 0, eased([[0, 0], [107, 0], [110, 5], [0, 6]], 2), 52);
        mould.lathe(crust, 0, 0, 4, eased([[112, 0], [116, 11], [108, 32], [80, 50], [40, 58], [0, 60]], [2, 8, 22, 30, 30, 0], 5), 56);
        for (let seed = 0; seed < 34; seed++) {
            const [far, turn] = [96 * Math.sqrt((seed + 0.6) / 34), seed * 2.4 + 0.4 * luck(seed, 1)];
            const up = 4 + 60 * (1 - (far / 116) ** 2.7) ** 0.62;
            mould.within(placed(moved(Math.cos(turn) * far, Math.sin(turn) * far, up), spun(turn), spun((far / 116) ** 2 * 0.95, 1), spun(luck(seed, 3) * 3)), () => mould.ball(skin("clay", "#ecd8a8"), 0, 0, 0, 6.6, 3.8, 2.6));
        }
    });

const meat = ["#5c3322", "#6b3f2a", "#7a4c33"];
export const patty = (): Mould =>
    model("burger patty", (mould) => {
        mould.lathe(skin("clay", meat[1]), 0, 0, 0, eased([[0, 0], [100, 0], [110, 8], [110, 24], [101, 33], [0, 33]], [0, 7, 8, 8, 7, 0]), 48);
        for (let bit = 0; bit < 150; bit++) {
            const isRim = bit < 110;
            const [turn, far] = [isRim ? (bit / 110) * whole : bit * 2.4, isRim ? 108 - 3 * luck(bit, 5) : 100 * Math.sqrt((bit - 109) / 41)];
            const reach = 5 + 5 * luck(bit, 2);
            mould.ball(skin("clay", meat[Math.floor(luck(bit, 7) * 3)]), Math.cos(turn) * far, Math.sin(turn) * far, isRim ? 6 + 22 * luck(bit, 4) : 31, reach, reach, isRim ? 4 + 2 * luck(bit, 6) : 3);
        }
        for (const across of [-68, -23, 23, 68]) mould.within(spun(0.5), () => mould.box(skin("clay", "#38201a"), across, 0, 31, 11, 2 * Math.sqrt(106 ** 2 - across ** 2), 5.4, 2.4));
    });

const cheeseSlice = (): Mould =>
    model("burger cheese", (mould) => {
        const spot = (up: number) => (across: number, down: number): Vec => {
            const [u, v] = [(across * 2 - 1) * 103, (down * 2 - 1) * 103];
            const [x, y] = [(u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2];
            const far = Math.hypot(x, y) || 1;
            const over = Math.max(0, far - 104);
            const near = (far - over + 13 * (1 - Math.exp(-over / 9))) / far;
            return [x * near, y * near, up - over * 0.9 * (1 - Math.exp(-over / 9))];
        };
        const golden = skin("clay", "#e59a1f");
        mould.sheet(golden, 29, 29, spot(12));
        mould.sheet(golden, 29, 29, spot(4), -1);
        const sides = [0, 1, 2, 3].flatMap((side) => every(28, (step): Vec => { const share = step / 28; const [across, down] = [[share, 0], [1, share], [1 - share, 1], [0, 1 - share]][side]; return spot(8)(across, down); }));
        mould.tube(golden, [...sides, sides[0]], 4.2, 7);
    });

const squareSlice = (): Mould => model("burger square slice", (mould) => mould.slab(skin("clay", "#e59a1f"), [softly([[-80, -80], [80, -80], [80, 80], [-80, 80]], 9, true)], 0, 11, 4));

const lettuceLeaf = (seed = 0): Mould =>
    model(`burger lettuce ${seed}`, (mould) => {
        const spot = (from: number, to: number, up: number) => (across: number, down: number): Vec => {
            const [turn, share] = [across * whole, from + (to - from) * down];
            const far = 126 * share + 6 * share * Math.sin(turn * 5 + seed);
            const curl = share ** 3;
            return [Math.cos(turn) * far, Math.sin(turn) * far, up + 7 + curl * (8.5 * Math.sin(turn * 15 + seed) + 4 * Math.sin(turn * 26 + seed * 2)) - 10 * curl];
        };
        mould.sheet(skin("clay", "#a9bd5e"), 60, 4, spot(0.02, 0.62, 3), -1);
        mould.sheet(skin("clay", "#6fa03a"), 150, 6, spot(0.6, 0.93, 3), -1);
        mould.sheet(skin("clay", "#4f8a30"), 150, 3, spot(0.93, 1, 3), -1);
        mould.sheet(skin("clay", "#3f7429"), 150, 6, spot(0.4, 1, -1.4));
        mould.tube(skin("clay", "#5c9635"), round(150, (turn) => spot(1, 1, 1)(turn / whole, 1)), 2, 5);
        for (let rib = 0; rib < 9; rib++) mould.tube(skin("clay", "#bccb78"), every(5, (step) => { const place = spot(0.1, 0.86, 4.4)((rib + 0.4 * luck(rib, seed)) / 9, step / 4); return place; }), (share) => 2.8 - 2 * share, 5);
    });

const tomatoSlice = (seed = 0): Mould =>
    model(`burger tomato ${seed}`, (mould) => {
        mould.lathe(skin("enamel", "#b92f1c"), 0, 0, 0, eased([[0, 0], [52, 0], [56, 6], [56, 13], [52, 19], [0, 19]], [0, 4, 5, 5, 3, 0]), 36);
        mould.lathe(skin("clay", "#d1573a"), 0, 0, 15, eased([[0, 0], [50, 0], [49, 5], [0, 5.2]], 1.6), 32);
        for (let cell = 0; cell < 6; cell++) mould.within(spun((cell / 6) * whole + seed), () => {
            mould.ball(skin("enamel", "#a5331a"), 29, 0, 18.6, 14, 9.6, 3);
            for (const [far, aside] of [[23, -3], [30, 4], [36, -2]] as const) mould.ball(skin("clay", "#e2bd6c"), far, aside, 21, 3.4, 2.2, 1.6);
        });
    });

const onionRing = (reach = 39): Mould =>
    model(`burger onion ${reach}`, (mould) => {
        for (const [colour, far, thick, up] of [["#9a4a78", reach, 6.4, 8], ["#dcc6d2", reach - 6.6, 5.4, 9], ["#c9a5bb", reach - 16, 4.4, 8]] as const) mould.tube(skin("clay", colour), round(34, (turn) => [Math.cos(turn) * far, Math.sin(turn) * far, up]), thick, 8);
    });

const pickleSlice = (seed = 0): Mould =>
    model(`burger pickle ${seed}`, (mould) => {
        const rim = every(60, (step): Flat => { const far = 27 + 1.5 * Math.sin((step / 60) * whole * 15); return [Math.cos((step / 60) * whole) * far, Math.sin((step / 60) * whole) * far]; });
        mould.slab(skin("clay", "#56752a"), [rim], 0, 15, 3);
        mould.lathe(skin("clay", "#9fae52"), 0, 0, 12, eased([[0, 0], [22, 0], [22, 4], [0, 4.2]], 1), 24);
        for (let pip = 0; pip < 7; pip++) mould.ball(skin("clay", "#d3d38c"), Math.cos(pip * 0.9 + seed) * 13, Math.sin(pip * 0.9 + seed) * 13, 16, 3.6, 2, 1);
    });

export const baconRasher = (seed = 0): Mould =>
    model(`burger bacon ${seed}`, (mould) => {
        const stripes = [["#8f3524", 0, 9], ["#dba889", 9, 14], ["#a8452e", 14, 25], ["#e2b799", 25, 30], ["#7f2d20", 30, 40]] as const;
        const spot = (from: number, to: number, up: number) => (across: number, down: number): Vec => {
            const aside = from + (to - from) * down;
            return [(across - 0.5) * 246, aside - 20 + 3 * Math.sin(across * 9 + seed), up + 9 + 7 * Math.sin(across * whole * 3.6 + seed) - (aside / 40) ** 2 * 7];
        };
        for (const [colour, from, to] of stripes) mould.sheet(skin("clay", colour), 62, 3, spot(from, to, 3));
        mould.sheet(skin("clay", "#8f3524"), 62, 4, spot(0, 40, -2), -1);
        for (const [side, colour] of [[0, "#8f3524"], [40, "#7f2d20"]] as const) mould.tube(skin("clay", colour), every(62, (step) => spot(side, side, 0.5)(step / 61, 0)), 2.7, 6);
    });

export const friedEgg = (seed = 0): Mould =>
    model(`burger egg ${seed}`, (mould) => {
        const rim = every(56, (step): Flat => { const turn = (step / 56) * whole; const far = 104 + 9 * Math.sin(turn * 3 + seed) + 6 * Math.sin(turn * 5 + seed * 2.3) + 2.4 * Math.sin(turn * 11 + seed); return [Math.cos(turn) * far, Math.sin(turn) * far * 0.94]; });
        mould.slab(skin("clay", "#d8b183"), [rim], 0, 6, 3);
        mould.slab(skin("clay", "#e8dfca"), [rim.map(([x, y]): Flat => [x * 0.96, y * 0.96])], 1.6, 10, 6);
        mould.ball(skin("clay", "#eae2cf"), 6, 26, 8, 50, 46, 9);
        mould.ball(skin("enamel", "#e08e12"), 6, 28, 10, 35, 33, 21);
    });

const put = (toys: Diorama, mould: Mould, x: number, y: number, turn = 0, z = 0): void => toys.put(mould, x, y, { turn, z });
const layers: readonly ((toys: Diorama) => void)[] = [
    (toys) => put(toys, patty(), 0, 0),
    (toys) => put(toys, cheeseSlice(), 0, 0),
    (toys) => put(toys, lettuceLeaf(), 0, 0),
    (toys) => { put(toys, tomatoSlice(1), 0, -46); for (const side of [-1, 1]) put(toys, tomatoSlice(), side * 56, 16, side, 1); },
    (toys) => { for (const [x, y] of [[-40, -44], [40, -46], [-76, 22], [76, 22], [0, 52]] as const) put(toys, onionRing(), x, y); },
    (toys) => { for (const [x, y] of [[-52, -44], [4, -58], [56, -40], [-2, 0], [-85, 34], [85, 34], [-29, 72], [29, 72]] as const) put(toys, pickleSlice(x % 3), x, y, x); },
    (toys) => { put(toys, baconRasher(1), 0, -44); put(toys, baconRasher(), 0, 58, 0, 1); },
    (toys) => put(toys, friedEgg(), 0, 0),
    (toys) => put(toys, bunFoot(), 0, 0),
    (toys) => put(toys, bunCrown(), 0, 0),
];
const highs = [34, 14, 20, 20, 17, 16, 18, 26, 27, 64];
export const [foot, crown] = [8, 9];
export const burgerParts: readonly Wanted[] = layers.map((lay, part) => ({ key: `burger part ${part}`, box: [296, highs[part] + 96, highs[part] / 2 - 10], floats: true, build: standing(lay, 0.15) }));

const inch = 0.36;
const heaps: readonly ((toys: Diorama) => void)[] = [
    (toys) => { for (const [x, y, z] of [[-46, -16, 0], [46, -18, 0], [0, -20, 9], [-36, 12, 11], [44, 12, 12]] as const) toys.put(patty(), x, y, { size: inch, z, turn: x }); },
    (toys) => { for (let slice = 0; slice < 15; slice++) { const [stack, up] = [slice % 3, Math.floor(slice / 3)]; toys.put(squareSlice(), -50 + stack * 50 + 2 * Math.sin(slice), -2 + 4 * Math.sin(stack * 2) + 2 * Math.cos(slice), { size: 0.38, z: up * 5, turn: 0.36 * Math.sin(slice * 1.7 + stack) }); } },
    (toys) => { for (const [x, y, z, size] of [[-52, -12, 0, 0.86], [50, -14, 0, 0.9], [0, -18, 5, 0.86], [-26, 12, 9, 0.84], [34, 11, 10, 0.8], [-64, 14, 6, 0.6]] as const) toys.put(lettuceLeaf(Math.abs(x) % 5), x, y, { size: inch * size, z, turn: x }); },
    (toys) => { for (let slice = 0; slice < 12; slice++) { const [row, place] = [Math.floor(slice / 6), slice % 6]; toys.loose.within(placed(moved(-66 + place * 26.5 + row * 3, -17 + row * 29, 9 + row * 5), spun(-0.42, 1), spun(slice)), () => toys.copy(tomatoSlice(slice % 2), sized(inch * 1.24))); } },
    (toys) => { for (let ring = 0; ring < 18; ring++) toys.loose.within(placed(moved(-64 + (ring % 6) * 25.6 + 9 * luck(ring, 4), -24 + Math.floor(ring / 6) * 19 + 9 * luck(ring, 5), 3 + ((ring * 7) % 18) * 0.9), spun(0.5 * (luck(ring, 1) - 0.5), 0), spun(0.6 * (luck(ring, 2) - 0.5), 1)), () => toys.copy(onionRing(ring % 3 ? 39 : 31), sized(inch * 1.5))); },
    (toys) => { for (let slice = 0; slice < 32; slice++) toys.loose.within(placed(moved(-74 + (slice % 8) * 20 + 9 * luck(slice, 4), -26 + Math.floor(slice / 8) * 15 + 8 * luck(slice, 5), 3 + ((slice * 11) % 32) * 0.5), spun(0.7 * (luck(slice, 1) - 0.5), 0), spun(0.8 * (luck(slice, 2) - 0.5), 1), spun(slice)), () => toys.copy(pickleSlice(slice % 3), sized(inch * 1.45))); },
    (toys) => { for (let rasher = 0; rasher < 6; rasher++) toys.put(baconRasher(rasher), (rasher % 2) * 4 - 2, -24 + rasher * 9.6, { size: inch * 1.86, z: 2 + rasher * 1.4, turn: 0.05 * Math.sin(rasher * 2.2) }); },
    (toys) => { toys.put(friedEgg(2), 44, -6, { size: inch * 1.1, z: 2, turn: -0.5 }); toys.put(friedEgg(), -40, 0, { size: inch * 1.14, z: 6, turn: 0.4 }); },
];
const steel = skin("metal", "#8b8f98");
const pan = (toys: Diorama): void => {
    const { loose } = toys;
    loose.slab(steel, [oblong(-98, -54.5, 98, 102.5, 20), oblong(-89, -46, 89, 93.5, 13)], 30, 4, 1.6);
    loose.slab(skin("clay", "#3a4049"), [oblong(-90, -47, 90, 78, 13)], 0, 3, 1);
    loose.slab(skin("metal", "#666c78"), [oblong(-93, -50, 93, 79, 16), oblong(-88, -45, 88, 74, 12)], 0, 31, 0.8);
    loose.slab(steel, [oblong(-90, 56, 90, 96, 9)], 27, 4.4, 1.6);
    loose.slab(skin("clay", "#2b333d"), [oblong(-85, 60.4, 85, 91.6, 6)], 31, 1.6, 0.8);
};
export const trayToys: readonly Wanted[] = heaps.map((heap, filling) => ({ key: `burger tray ${filling}`, box: [204, 168], floats: true, build: (toys) => { pan(toys); toys.loose.within(moved(0, 14, 4), () => { const before = toys.squash; toys.squash = 1; heap(toys); toys.squash = before; }); } }));
export const lidToy: Wanted = { key: "burger lid", box: [204, 168], floats: true, build: ({ loose }) => {
    loose.slab(steel, [oblong(-98, -54.5, 98, 102.5, 20)], 30, 4, 1.6);
    loose.slab(steel, [oblong(-84, -41, 84, 89, 12)], 33, 5, 4);
    loose.tube(skin("clay", "#2b333d"), [[-26, 30, 38], [-26, 30, 50], [26, 30, 50], [26, 30, 38]], 5, 9);
} };
export const coinToy: Wanted = { key: "burger coin", box: [26, 20, 4], floats: true, build: standing(({ loose }) => { loose.lathe(skin("metal", "#d99a26"), 0, 0, 0, eased([[0, 0], [10, 0], [10, 5], [0, 5]], 1.4), 26); loose.lathe(skin("metal", "#efc04a"), 0, 0, 4.4, eased([[0, 0], [7, 0], [6.6, 1.2], [0, 1.2]], 0.5), 20); }, 0.42) };
export const jarToy: Wanted = { key: "burger tip jar", box: [84, 104, 44], floats: true, build: standing(({ loose }) => {
    const pale = skin("enamel", "#c9dcd8");
    for (const [z, reach, thick] of [[3, 32, 2.2], [82, 31, 3.4], [76, 31, 1.6]] as const) loose.tube(pale, round(40, (turn) => [Math.cos(turn) * reach, Math.sin(turn) * reach, z]), thick, 7);
    for (const [turn, thick] of [[0, 1.2], [Math.PI, 1.2], [2.5, 2.8], [0.9, 1.4]] as const) loose.tube(pale, every(9, (step): Vec => { const up = step / 8; const far = 33 + 1.6 * Math.sin(up * Math.PI); return [Math.cos(turn) * far, Math.sin(turn) * far, 4 + 74 * up]; }), (share) => 0.4 + thick * Math.sin(share * Math.PI) ** 0.6, 6);
    loose.within(placed(moved(0, 36, 66), spun(-Math.PI / 2, 0), spun(-0.05)), () => { loose.slab(skin("paper", "#e2d3b0"), [oblong(-24, -10, 24, 10, 5)], 0, 2, 0.6); loose.within(moved(0, 0, 2), () => lettered(loose, skin("clay", "#a02c25"), "TIPS", 0, 0, 12, 1.2)); });
}, 0.15) };
export const stubToy: Wanted = { key: "burger stub", box: [28, 44, -14], floats: true, build: (toys) => toys.facing(0, 0, 0, () => { toys.loose.slab(skin("paper", "#e2d5b6"), [[[-8, 0], [8, 0], [8, 25], [4, 29], [0, 25], [-4, 29], [-8, 25]]], 0, 1.6, 0.6); toys.loose.box(skin("metal", "#a3a7b0"), 0, 1, 1, 9, 9, 4, 1.6); }) };

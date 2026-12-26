import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { first, of, second } from "./Outdoors.ts";
import { facade, timber, whole } from "./Props.ts";

export const gold: Skin = { kind: "metal", colour: "#f3bd45" };
const silver: Skin = { kind: "metal", colour: "#c9d3de" };
export const marble: Skin = { kind: "stone", colour: "#d2c8c9" };
export const cobalt: Skin = { kind: "enamel", colour: "#2a55ad" };
export const teal: Skin = { kind: "enamel", colour: "#1f9d94" };
const crimson: Skin = { kind: "felt", colour: "#b3283a" };
const emerald: Skin = { kind: "enamel", colour: "#19a866" };

export const starred = (points: number, out: number, inner: number): Flat[] => Array.from({ length: points * 2 }, (_, at) => [Math.cos((at / points) * Math.PI) * (at % 2 ? inner : out), Math.sin((at / points) * Math.PI) * (at % 2 ? inner : out)]);
export const pointed = (wide: number, high: number): Flat[] => {
    const side = Array.from({ length: 8 }, (_, step): Flat => [wide / 2 - wide * Math.cos((step / 7) * (Math.PI / 3)), wide * 0.866 - high - wide * Math.sin((step / 7) * (Math.PI / 3))]);
    return [[-wide / 2, 0], ...side, ...side.slice(0, -1).reverse().map(([x, y]): Flat => [-x, y]), [wide / 2, 0]];
};
const hoop = (reach: number, thick: number) => Array.from({ length: 13 }, (_, step) => {
    const turn = (step / 12) * whole;
    return [reach + Math.cos(turn) * thick, Math.sin(turn) * thick, Math.cos(turn), Math.sin(turn)] as const;
});

const plinth = (mould: Mould, variant: number, high: number) => {
    if (variant === 1) mould.lathe(first, 0, 0, -1, eased([[0, 0], [22, 0], [22, 5], [15, 9], [14, high - 8], [20, high - 4], [20, high + 1], [0, high + 1]], [0, 1.4, 1.6, 3, 3, 1.4, 1.2, 0]), 32);
    else {
        const sides = variant ? 8 : 4;
        const shape = (reach: number) => Array.from({ length: sides }, (_, side): Flat => [Math.cos(((side + 0.5) / sides) * whole) * reach, Math.sin(((side + 0.5) / sides) * whole) * reach]);
        const grown = variant ? 1 : 1.24;
        for (const [reach, from, to] of [[24, -1, 5], [18, 4, high - 3], [22.6, high - 4, high]] as const) mould.slab(first, [shape(reach * grown)], from, to - from, 1.4);
        facade(mould, 0, 18 * (variant ? 0.924 : 0.877), high / 2, () => { mould.box(second, 0, 0, -0.6, variant ? 10 : 24, high - 15, 1.6, 0.7); mould.slab(gold, [starred(4, 5.4, 2.6)], 0.7, 1.2, 0.5); });
    }
};
const gems = (mould: Mould, spots: readonly (readonly [x: number, y: number, z: number, size: number])[], tones: readonly Skin[]) => spots.forEach(([x, y, z, size], place) => mould.ball(of(tones, place), x, y, z, size, size, size));

const treasures: readonly (readonly [high: number, build: (mould: Mould) => void])[] = [
    [30, (mould) => {
        mould.lathe(gold, 0, 0, 0, eased([[0, 0], [11, 0], [10, 3], [3.6, 7], [5, 11], [13.6, 22], [14, 32], [8, 43], [4, 52], [5, 60], [7.6, 64], [0, 64]], [0, 1, 1, 2, 2, 4, 4, 4, 3, 2, 1, 0]), 28);
        mould.lathe(teal, 0, 0, 23, eased([[13.4, 0], [15, 0], [15, 7], [13.4, 7]], 0.6), 28);
        gems(mould, Array.from({ length: 7 }, (_, place) => [Math.cos(place * 0.52) * 15, Math.sin(place * 0.52) * 15, 26.6, 2] as const), [{ kind: "enamel", colour: "#d8303f" }]);
        facade(mould, 0, 0, 0, () => {
            mould.tube(gold, curve([-12, -24, 0], [-28, -26, 0], [-24, -58, 0], 12), (share) => 3 - 1.4 * share, 10);
            mould.tube(gold, [...curve([5, -56, 0], [27, -62, 0], [24, -42, 0], 8), ...curve([24, -42, 0], [22, -28, 0], [12, -22, 0], 6).slice(1)], 1.8, 9);
        });
        mould.ball(gold, 0, 0, 66, 3.4, 3.4, 5);
    }],
    [26, (mould) => {
        mould.post(timber, 0, 0, 0, 3, 14, 1);
        mould.lathe({ kind: "metal", colour: "#aab6c4" }, 0, 0, 10, eased([[14, 0], [15.4, 0], [15, 10], [10, 22], [3, 31], [1, 40], [0, 41]], [0, 1, 4, 5, 3, 1, 0]), 32);
        mould.lathe(gold, 0, 0, 10, eased([[14.6, 0], [16.6, 0], [16.4, 6], [14.6, 6]], 0.8), 32);
        for (let rib = 0; rib < 8; rib++) mould.within(spun((rib / 8) * whole + 0.2), () => facade(mould, 0, 0, 0, () => mould.tube(gold, curve([15.4, -17, 0], [14, -32, 0], [3, -42, 0], 8), 0.9, 5)));
        mould.box(gold, 0, 15.4, 2, 3, 1.8, 18, 0.8);
        for (const side of [-1, 1]) mould.ball({ kind: "metal", colour: "#aab6c4" }, side * 13, 5, 6, 3.4, 6, 9);
        mould.within(moved(0, 0, 50), () => mould.tube({ kind: "cotton", colour: "#c8313f" }, curve([0, 0, 0], [-3, 0, 17], [-15, 0, 17], 9), (share) => 1.6 + 3 * Math.sin(share * 3) , 9));
        gems(mould, [[-8, 12.6, 14, 1.8], [8, 12.6, 14, 1.8]], [emerald]);
    }],
    [22, (mould) => {
        for (const [x, y, size] of [[-17, 4, 9], [0, 6, 10], [17, 4, 9], [-8, -5, 9], [9, -5, 9]] as const) mould.ball(cobalt, x, y, 1, size, size * 0.8, 6);
        mould.within(placed(moved(0, 0, 2), sized(1, 0.36, 0.9)), () => mould.lathe(silver, 0, 0, 0, eased([[0, 0], [15, 1], [26, 11], [27.6, 17], [25, 17], [20, 9], [0, 8]], [0, 5, 4, 0.8, 0.8, 3, 0]), 36));
        facade(mould, 0, 0, 0, () => {
            mould.tube(silver, curve([25, -16, 0], [34, -20, 0], [31, -36, 0], 8), (share) => 3 - 2 * share, 8);
            mould.tube(silver, curve([-24, -16, 0], [-38, -18, 0], [-44, -20, 0], 8), (share) => 2.6 - 2 * share, 8);
            mould.tube(silver, [[-4, -10, 0], [-3, -62, 0]], (share) => 1.7 - 0.7 * share, 8);
            mould.tube(silver, [[-22, -30, 0.6], [16, -66, 0.6]], (share) => 0.7 + 0.8 * Math.sin(share * 3.1), 7);
            mould.sheet({ kind: "cloth", colour: "#e4dcc6" }, 12, 10, (across, down) => { const x = -21 + 36 * across; const high = 31 + 34 * across; return [x + down * 7 * (1 - across), -(high - down * (high - 20)), 1.4 + 7 * Math.sin(across * 3.1) * Math.sin(down * 3.1)]; });
            mould.slab({ kind: "cloth", colour: "#c8313f" }, [[[-3, -62], [13, -59], [8, -56], [13, -53], [-3, -54]]], -0.5, 1, 0.4);
        });
        for (let oar = 0; oar < 6; oar++) mould.tube(silver, [[-15 + oar * 6, 7, 13], [-19 + oar * 6, 19, 3]], (share) => 0.7 + share * 0.9, 6);
    }],
    [34, (mould) => {
        for (const [reach, tip, turn] of [[24, 1.5, 0.2], [23, 1.1, 1.4], [22, 0.5, 2.4]] as const) mould.within(placed(moved(0, 0, 32), spun(turn), spun(tip, 0)), () => mould.lathe(gold, 0, 0, 0, hoop(reach, 1.6), 44));
        mould.ball(cobalt, 0, 0, 32, 10);
        mould.within(moved(0, 0, 32), () => { for (const [turn, up, size] of [[0.6, 2, 5], [2, -3, 4], [1.3, 5, 3.6]] as const) mould.ball(emerald, Math.cos(turn) * 8, Math.sin(turn) * 8, up, size, size * 0.6, size * 0.8); });
        mould.tube(gold, [[-15, 0, 12], [15, 0, 52]], 1, 6);
        mould.lathe(gold, 0, 0, 0, eased([[0, 0], [12, 0], [10, 3], [2.6, 6], [2.4, 10], [0, 10]], [0, 1, 1, 2, 1, 0]), 22);
    }],
    [28, (mould) => {
        for (let feather = 0; feather < 11; feather++) facade(mould, 0, -3, 17, () => mould.within(spun(-Math.PI * 0.5 * 1.08 + (feather / 10) * Math.PI * 1.08), () => {
            mould.within(placed(moved(0, -20, 0), sized(4.4, 14, 1.6)), () => mould.ball(feather % 2 ? teal : { kind: "enamel", colour: "#2f8f5b" }, 0, 0, 0, 1));
            mould.ball(gold, 0, -30, 0.8, 4, 4.6, 1.4);
            mould.ball(cobalt, 0, -30.6, 1.8, 2.4, 2.8, 1);
        }));
        mould.ball(cobalt, 0, 3, 13, 8, 7, 9.6);
        mould.tube(cobalt, [[0, 5, 18], [0.6, 7, 25], [0, 6, 32]], (share) => 4.6 - 1.6 * share, 12);
        mould.ball(cobalt, 0, 7, 34, 4, 4.2, 4);
        mould.ball(gold, 0, 11.6, 33.4, 1.2, 2.6, 1.2);
        for (const side of [-1, 0, 1]) { mould.tube(gold, [[0, 6, 37], [side * 3.4, 5, 43]], 0.5, 5); mould.ball(gold, side * 3.6, 5, 43.6, 1.2); }
        mould.lathe(gold, 0, 0, 0, eased([[0, 0], [15, 0], [13, 4], [4, 6], [0, 6]], [0, 1, 1.6, 1, 0]), 24);
    }],
    [30, (mould) => {
        mould.blob(crimson, 0, 0, 5, 21, 15, 6, 0.1, 4);
        for (const [x, y] of [[-19, 11], [19, 11], [-18, -10], [18, -10]] as const) mould.ball(gold, x, y, 5, 2.6);
        mould.within(placed(moved(0, 2, 12), spun(-0.36)), () => {
            mould.tube(gold, curve([-3, 0, 0], [14, -1, 0], [24, 6, -2], 9), (share) => 4 - 2.6 * share, 12);
            mould.box(gold, -4.6, 0, -2, 3.4, 13, 4.6, 1.4);
            mould.tube(gold, [[-5, 0, 0.4], [-20, 0, 0.8]], 3.4, 12);
            gems(mould, [[-8.4, 1.2, 3, 3], [-14.4, 1.2, 3, 3], [-20.4, 1, 2.4, 3]], [emerald]);
            gems(mould, [[4, 1, 3.4, 1.4], [10, 1.4, 2.8, 1.3], [16, 2.6, 1.6, 1.1]], [{ kind: "enamel", colour: "#d8303f" }]);
        });
    }],
];
export const exhibit = (kind: number, stand: number): Mould => model(`palace exhibit ${kind % 6} ${stand % 3}`, (mould) => {
    const [high, build] = treasures[kind % 6];
    plinth(mould, stand % 3, high);
    mould.within(moved(0, 0, high), () => build(mould));
});

export const treasure = (kind: number): Mould => model(`palace treasure${kind % 6}`, treasures[kind % 6][1]);

export const porcelain = (variant: number): Mould => model(`palace porcelain${variant % 2}`, (mould) => {
    const white: Skin = { kind: "enamel", colour: "#d7dcd8" };
    const high = 54 - (variant % 2) * 14;
    mould.lathe(white, 0, 0, 0, eased([[0, 0], [9, 0], [10, 3], [18, high * 0.5], [15, high * 0.76], [7, high * 0.86], [9, high], [6, high], [0, high - 6]], [0, 1, 3, 9, 6, 3, 1, 1, 0]), 32);
    for (const [up, reach] of [[0.13, 12.6], [0.74, 15.4]] as const) mould.lathe(cobalt, 0, 0, high * up, eased([[reach - 2, 0], [reach + 0.4, 0], [reach + 0.4, 2.4], [reach - 2, 2.4]], 0.5), 32);
    for (let flower = 0; flower < 5; flower++) { const turn = flower * 0.72 + 0.12; mould.within(placed(spun(turn - Math.PI / 2), moved(0, 17.4, high * 0.46)), () => facade(mould, 0, 0, 0, () => { mould.slab(cobalt, [starred(6, 6, 3)], -1, 1.8, 0.6); mould.ball(teal, 0, 0, 0.8, 1.8, 1.8, 0.8); })); }
});

export const throne = (): Mould => model("palace throne", (mould) => {
    mould.box(marble, 0, 0, -1, 116, 34, 7, 1.8);
    mould.box(marble, 0, -4, 5, 96, 26, 6, 1.8);
    mould.box(crimson, 0, 9.4, 5.6, 46, 16, 1.4, 0.6);
    mould.box(crimson, 0, -3, 10.6, 46, 22, 1.4, 0.6);
    mould.box(gold, 0, -6, 11, 66, 20, 20, 2.6);
    facade(mould, 0, 4, 21, () => { for (const x of [-21, 0, 21]) { mould.box(teal, x, 0, -0.6, 17, 13, 1.8, 0.8); mould.ball({ kind: "enamel", colour: "#d8303f" }, x, 0, 1.4, 3.2, 3.2, 1.6); } });
    mould.blob(crimson, 0, -4, 34, 27, 9, 5.4, 0.06, 2);
    for (const side of [-1, 1]) {
        mould.box(gold, side * 31, -6, 30, 7, 20, 13, 2.4);
        mould.ball(gold, side * 31, 3, 46, 4.6);
        mould.within(placed(moved(side * 21, -2, 41), spun(side * 0.3)), () => mould.ball(side > 0 ? cobalt : { kind: "felt", colour: "#d59a2c" }, 0, 0, 0, 8, 5, 7));
    }
    facade(mould, 0, -12, 30, () => {
        mould.slab(gold, [pointed(66, 80)], -3, 7, 2);
        mould.slab(teal, [pointed(50, 62).map(([x, y]): Flat => [x, y - 8])], 3, 1.8, 0.8);
        for (let ray = 0; ray < 9; ray++) mould.within(placed(moved(0, -20, 4.6), spun((ray / 8 - 0.5) * 2.7)), () => { mould.within(placed(moved(0, -17, 0), sized(2.6, 13, 1.2)), () => mould.ball(gold, 0, 0, 0, 1)); mould.ball(of([emerald, { kind: "enamel", colour: "#d8303f" }], ray), 0, -31, 0.6, 2.4, 2.4, 1.2); });
        mould.ball({ kind: "enamel", colour: "#d8303f" }, 0, -20, 5, 6, 6, 3);
        mould.ball(gold, 0, -82, 1, 4.4, 6, 4);
    });
});

export const tavla = (): Mould => model("palace tavla", (mould) => {
    const eight = (reach: number) => Array.from({ length: 8 }, (_, side): Flat => [Math.cos(((side + 0.5) / 8) * whole) * reach, Math.sin(((side + 0.5) / 8) * whole) * reach]);
    mould.slab(timber, [eight(34)], 13, 4, 1.4);
    mould.slab({ kind: "wood", colour: "#6d4326" }, [eight(28)], -1, 14, 1);
    mould.within(moved(0, -3, 17), () => {
        mould.box({ kind: "wood", colour: "#8a5530" }, 0, 0, 0, 46, 32, 4, 1.2);
        for (const side of [-1, 1]) mould.box({ kind: "felt", colour: "#2f6b54" }, side * 11, 0, 2.6, 19, 27, 1.8, 0.4);
        for (let point = 0; point < 24; point++) {
            const [x, way] = [(point % 12) * 3.15 - 17.3 + (point % 12 > 5 ? 3 : -2.8) + 0.1, point < 12 ? 1 : -1];
            mould.slab({ kind: "painted", colour: point % 2 ? "#e3cf9f" : "#a83f34" }, [[[x - 1.4, way * 13], [x + 1.4, way * 13], [x, way * 3]]], 4, 0.8, 0.2);
        }
        for (const [x, y, tone] of [[-18.6, 11.6, 0], [-18.6, 8.6, 0], [-18.6, 5.6, 0], [-6, -11.6, 1], [-6, -8.6, 1], [3.8, 11.6, 1], [3.8, 8.6, 1], [16.6, -11.6, 0], [16.6, -8.6, 0], [10, 3, 1], [-12, -4, 0], [13, -11.6, 1]] as const) mould.lathe({ kind: "enamel", colour: tone ? "#33302f" : "#e5dcc6" }, x, y, 4.4, eased([[0, 0], [1.9, 0], [1.9, 1.3], [0, 1.3]], 0.4), 12);
        for (const x of [-1.6, 6.4]) mould.box({ kind: "enamel", colour: "#e8dfcb" }, x, 0.4 + x * 0.2, 4.6, 2.4, 2.4, 2.4, 0.6);
    });
    for (const [x, y] of [[-24, 17], [25, 16]] as const) {
        mould.lathe({ kind: "enamel", colour: "#d6d4c8" }, x, y, 17, eased([[0, 0], [6, 0.4], [6.4, 1.6], [0, 1]], 0.4), 18);
        mould.lathe({ kind: "enamel", colour: "#b4491d" }, x, y, 18, eased([[0, 0], [2.6, 0], [1.9, 4], [3, 9], [0, 9]], [0, 0.6, 1.4, 0.4, 0]), 14);
        mould.lathe({ kind: "metal", colour: "#e9c25d" }, x, y, 26.6, eased([[2.6, 0], [3.4, 0], [3.4, 1], [2.6, 1]], 0.3), 14);
    }
});
export const rolledRugs = (): Mould => model("palace rolled", (mould) => {
    for (const [y, z, long, tone, band] of [[-8, 8, 66, "#a92f3d", "#e0b85a"], [9, 7.6, 60, "#28558f", "#d8cdb0"], [0.6, 21, 62, "#2f7d63", "#d98f34"]] as const) mould.within(placed(moved(-long / 2, y, z), spun(Math.PI / 2, 1)), () => {
        mould.lathe({ kind: "felt", colour: tone }, 0, 0, 0, eased([[0, 0.6], [8, 0], [8, long], [0, long - 0.6]], [0, 1, 1, 0]), 26);
        for (const share of [0.1, 0.18, 0.5, 0.82, 0.9]) mould.lathe({ kind: "felt", colour: band }, 0, 0, long * share - 1.4, eased([[7, 0], [8.4, 0], [8.4, 2.8], [7, 2.8]], 0.5), 26);
        for (const end of [0.4, long - 0.4]) for (const reach of [2.4, 5]) mould.lathe({ kind: "felt", colour: band }, 0, 0, end, hoop(reach, 0.6), 18);
    });
});

export const gemBowl = (): Mould => model("palace basin", (mould) => {
    mould.lathe(gold, 0, 0, 0, eased([[0, 0], [9, 0], [7, 3], [16, 11], [18, 15], [15.6, 15], [13, 9], [0, 8]], [0, 1, 2, 4, 0.8, 0.8, 3, 0]), 28);
    for (let gem = 0; gem < 15; gem++) mould.blob({ kind: "enamel", colour: of(["#d8303f", "#19a866", "#3f7be0", "#e8b93c", "#a052d0"], gem) }, Math.cos(gem * 2.4) * 3.2 * Math.sqrt(gem), Math.sin(gem * 2.4) * 3.2 * Math.sqrt(gem), 17 - gem * 0.42, 3.8, 3.4, 3.2, 0.3, gem * 3, 1, 8);
});
export const candlestick = (): Mould => model("palace candlestick", (mould) => {
    mould.lathe(gold, 0, 0, 0, eased([[0, 0], [15, 0], [13, 5], [8, 12], [9, 16], [3.4, 20], [3.4, 30], [6.6, 34], [6.6, 37], [0, 37]], [0, 1, 4, 3, 1, 2, 2, 1, 1, 0]), 26);
    mould.lathe({ kind: "clay", colour: "#e6d3a6" }, 0, 0, 36, eased([[0, 0], [4.4, 0], [4.2, 27], [0, 26]], [0, 0.4, 1.6, 0]), 18);
    mould.ball({ kind: "glow", colour: "#ffc45e", glow: 1 }, 0, 0, 68, 3.6, 3.6, 5);
    mould.lathe({ kind: "glow", colour: "#ffd98a", glow: 1 }, 0, 0, 69, [[3.2, 0, 1, 0.3], [1.6, 5, 1, 0.3], [0, 10, 1, 0.3]], 12);
});
export const glassLamp = (tone: number): Mould => model(`palace lamp${tone % 2}`, (mould) => {
    mould.lathe({ kind: "enamel", colour: tone % 2 ? "#79b6bd" : "#a9b9d6" }, 0, 0, 0, eased([[0, 0], [5, 0], [3, 3], [15.6, 12], [5.6, 22], [9.6, 31], [8.4, 31], [4.4, 22], [0, 20]], [0, 0.6, 1, 7, 5, 0.6, 0.6, 4, 0], 4), 30);
    for (let spot = 0; spot < 7; spot++) mould.ball(spot % 2 ? gold : cobalt, Math.cos(spot * 0.5) * 12.6, Math.sin(spot * 0.5) * 12.6, 12.6, 2.4, 2.4, 2.6);
    for (const [up, reach] of [[2.4, 3.6], [22, 5.8], [30.4, 9.6]] as const) mould.within(moved(0, 0, up), () => mould.lathe(gold, 0, 0, 0, hoop(reach, 0.9), 26));
    for (let side = 0; side < 3; side++) mould.tube(gold, [[Math.cos(side * 2.1) * 9.6, Math.sin(side * 2.1) * 9.6, 30], [0, 0, 54]], 0.5, 5);
    mould.tube(gold, [[0, 0, 53], [0, 0, 180]], 0.7, 5);
    mould.ball(gold, 0, 0, 55, 2.4);
});
export const sabres = (): Mould => model("palace shield", (mould) => mould.within(placed(moved(0, 0, 21), spun(0.62, 0)), () => facade(mould, 0, 0, 0, () => {
    for (const side of [-1, 1]) {
        mould.tube(silver, curve([side * 20, 16, -3], [side * 9, -8, -3], [side * -21, -27, -3], 10), (share) => 2.6 - 1.7 * share, 8);
        mould.within(placed(moved(side * 20, 16, -3), spun(side * 0.75)), () => { mould.box(gold, 0, 0, -1.6, 10, 2.6, 3.2, 1); mould.box(timber, 0, 5, -1.4, 3, 9, 2.8, 1); mould.ball(gold, 0, 10, 0, 2.2); });
    }
    mould.lathe({ kind: "felt", colour: "#a92f3d" }, 0, 0, -1, eased([[0, 0], [19, 0], [17, 4], [0, 8]], [0, 1, 5, 0]), 34);
    mould.lathe(gold, 0, 0, 0.6, hoop(18.4, 1.7), 34);
    mould.lathe(gold, 0, 0, 5, eased([[0, 0], [6, 0], [4, 3], [0, 6]], [0, 0.8, 2, 0]), 20);
    for (let stud = 0; stud < 10; stud++) mould.ball(gold, Math.cos((stud / 10) * whole) * 12.6, Math.sin((stud / 10) * whole) * 12.6, 4.8, 1.6, 1.6, 1.2);
})));

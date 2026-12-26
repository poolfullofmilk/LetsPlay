import { model } from "./Models.ts";
import type { Flat, Mould, Ridge, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { archway, brass, facade, ink, luck, whole } from "./Props.ts";

interface Dwelling {
    wide: number;
    floors: readonly string[];
    roof: "tiles" | "hip" | "terrace" | "gable";
    azulejo?: readonly [string, string];
    shutters?: string;
    door?: string;
}
const storey = 30;
export const dwellings: readonly Dwelling[] = [
    { wide: 64, floors: ["www", "bbb", "sds"], roof: "tiles", shutters: "#5f7d68", door: "#5a7f78" },
    { wide: 46, floors: ["ss", "bb", "ww", "wd"], roof: "hip", shutters: "#7a5a48", door: "#8d4a3c" },
    { wide: 86, floors: ["bwwb", "w.bw", "wdww"], roof: "tiles", azulejo: ["#5d86a8", "#d3cbb6"], door: "#44617a" },
    { wide: 60, floors: ["aaa", "bbb"], roof: "terrace", door: "#5a7f78" },
    { wide: 70, floors: ["a", "s.s", "bwb"], roof: "gable", shutters: "#4f6f84" },
    { wide: 40, floors: ["b", "s", "w", "d"], roof: "tiles", shutters: "#5f7d68", door: "#44617a" },
    { wide: 100, floors: ["wwwww", "bbbbb", "wwdww"], roof: "terrace", azulejo: ["#6f8f6a", "#d8c99c"], door: "#6b4a38" },
    { wide: 56, floors: ["w.s", "sd."], roof: "tiles", shutters: "#8d4a3c", door: "#5f7d68" },
    { wide: 66, floors: ["b.b", "wsw", "w.d"], roof: "terrace", shutters: "#4f6f84", door: "#8d4a3c" },
    { wide: 52, floors: ["aa", "ss", "b.", "wd"], roof: "hip", shutters: "#7a5a48", door: "#5a7f78" },
    { wide: 78, floors: ["www", "sbs"], roof: "gable", azulejo: ["#b77a5a", "#dccba6"], shutters: "#5f7d68" },
    { wide: 96, floors: ["Ws", "bw"], roof: "tiles", shutters: "#5f7d68" },
];
type Opening = readonly [kind: string, x: number, up: number, wide: number, high: number];
export const openingsOf = ({ wide, floors }: Dwelling): Opening[] =>
    floors.flatMap((floor, place) => [...floor].flatMap((kind, at): Opening[] => {
        if (kind === ".") return [];
        const [across, high, over] = kind === "d" ? [11, 20, 0] : kind === "b" ? [9.6, 19, 1.6] : kind === "W" ? [18, 20, 4.4] : kind === "a" ? [9.6, 17, 6] : [9.2, 14, 8];
        return [[kind, ((at + 0.5) / floor.length - 0.5) * (wide - 5), (floors.length - place - 1) * storey + over, across, high]];
    }));

const trim: Skin = { kind: "clay", colour: "#d9cab0" };
const wall: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
const tile: Skin = { kind: "clay", colour: "#ffffff", tint: 2 };
const glass: Skin = { kind: "enamel", colour: "#64778f" };
const grating: Skin = { kind: "metal", colour: "#4b4f58" };
const leaf: Skin = { kind: "foliage", colour: "#6d8c4c" };
const petals = ["#c8505c", "#d98a9c", "#d9a441", "#b06a9a"];
const box = (mould: Mould, wear: Skin, x: number, up: number, z: number, wide: number, high: number, thick: number, round = 0.5): void => mould.box(wear, x, -up - high / 2, z, wide, high, thick, round);

export const flowers = (mould: Mould, x: number, up: number, z: number, long: number, seed: number): void => {
    for (let bloom = 0; bloom < long / 2.6; bloom++) {
        const at = x + (bloom / (long / 2.6 - 1) - 0.5) * long;
        mould.ball(leaf, at, -up - 1.4 * luck(seed, bloom), z, 1.9, 1.7, 1.7);
        if (bloom % 2) mould.ball({ kind: "clay", colour: petals[seed % 4] }, at + 0.6, -up - 1.8 - luck(seed, bloom + 9), z + 1.1, 1.1);
    }
};
const opened = (mould: Mould, [kind, x, up, wide, high]: Opening, { shutters = "#5f7d68", door = "#5a7f78" }: Dwelling, seed: number): void => {
    if (kind === "W") {
        box(mould, trim, x, up - 1.6, -0.4, wide + 3.6, high + 3.4, 2, 0.7);
        box(mould, { kind: "wood", colour: "#54403a" }, x, up, 0.8, wide, high, 1.4, 0.4);
        for (const side of [-1, 1]) { box(mould, trim, x + side * (wide / 2 + 4), up - 0.6, 0.6, 7, high + 1.4, 1.8, 0.6); box(mould, glass, x + side * (wide / 2 + 4), up + 1.4, 1.6, 4.4, high - 2.6, 1.2, 0.4); }
        box(mould, trim, x, up - 3, 0, wide + 5, 2.6, 5, 0.8);
        return;
    }
    if (kind === "a") mould.within(moved(x, -up), () => {
        mould.slab(trim, [archway(wide + 4, high + 2)], -0.4, 2, 0.6);
        mould.slab(glass, [archway(wide, high)], 0.8, 1.4, 0.4);
    });
    else {
        box(mould, trim, x, up - 1.6, -0.4, wide + 3.6, high + 3.4, 2, 0.7);
        box(mould, kind === "d" ? { kind: "painted", colour: door } : glass, x, up, 0.8, wide, high, 1.4, 0.4);
    }
    box(mould, kind === "d" ? { kind: "painted", colour: door } : trim, x, up, 1.7, 1, high - (kind === "a" ? 3 : 0), 0.9, 0.3);
    if (kind !== "d") box(mould, trim, x, up + high * 0.62, 1.7, wide, 1, 0.9, 0.3);
    if ("wsa".includes(kind)) box(mould, trim, x, up - 2.6, 0, wide + 6, 2.2, 3.4, 0.7);
    if (kind === "s") for (const side of [-1, 1]) box(mould, { kind: "painted", colour: shutters }, x + side * (wide / 2 + 4.4), up - 0.6, 0, 4.8, high + 1.4, 1.8, 0.6);
    if (kind === "b") {
        box(mould, trim, x, up - 2.4, 0, wide + 8.6, 2.4, 8, 0.8);
        box(mould, grating, x, up + 7.6, 6.4, wide + 7.6, 1.1, 1.1, 0.4);
        for (let post = -3; post <= 3; post++) box(mould, grating, x + (post * (wide + 6.6)) / 6, up, 6.6, 0.8, 8, 0.8, 0.3);
    }
    if (luck(seed, 1) > 0.52 && kind !== "d" && kind !== "a") flowers(mould, x, kind === "b" ? up + 7.4 : up - 0.4, kind === "b" ? 7.6 : 2.8, wide + 2, seed);
};
const tiledRoof = (mould: Mould, wide: number, high: number, deep: number, up: number, narrow: number): void => {
    const columns = Math.round(wide / 3.8) * 4 + 1;
    mould.wear(tile);
    mould.weave(columns, 2, (column, row) => {
        const turn = (column / 4) * whole;
        mould.corner(((column / (columns - 1)) * 2 - 1) * (wide / 2 - narrow * row), row ? -deep / 2 : 4.4, high + up * row + 1.1 * Math.sin(turn), -Math.cos(turn) * 0.8, 0.5, 0.8);
    });
    mould.box(tile, 0, -deep / 2, high + up - 1.4, wide - narrow * 2 + 1, 4, 3.4, 1.4);
};

export const dwelling = (variant: number): Mould => {
    const kind = variant % dwellings.length;
    return model(`alfama house${kind}`, (mould) => {
        const plan = dwellings[kind];
        const { wide, floors, roof, azulejo } = plan;
        const [high, deep] = [floors.length * storey, 44];
        const openings = openingsOf(plan);
        mould.box(wall, 0, -deep / 2, -70, wide, deep, high + 70, 1.2);
        facade(mould, 0, 0, 0, () => {
            if (azulejo) for (let line = 0; line < (high - 5) / 4.4; line++) for (let at = 0; at < Math.floor((wide - 5) / 4.4); at++) {
                const [x, up] = [(at + 0.5 - Math.floor((wide - 5) / 4.4) / 2) * 4.4, 1 + line * 4.4];
                if (openings.some(([, middle, low, across, tall]) => Math.abs(middle - x) < across / 2 + 3.4 && up > low - 6 && up < low + tall + 2)) continue;
                mould.within(moved(x, -up - 2.2), () => mould.slab({ kind: "painted", colour: azulejo[(line + at) % 2] }, [(line + at) % 2 ? [[-2, -2], [2, -2], [2, 2], [-2, 2]] : [[0, -2.5], [2.5, 0], [0, 2.5], [-2.5, 0]]], -0.4, 1, 0.2));
            }
            for (const side of [-1, 1]) for (let block = 0; block < high / 6; block++) box(mould, trim, side * (wide / 2 - (block % 2 ? 2 : 1.4)), block * 6, -0.6, block % 2 ? 4.4 : 3.2, 5.4, 1.6, 0.5);
            box(mould, trim, 0, storey - 2.4, -0.6, wide + 0.6, 1.8, 1.6, 0.5);
            box(mould, trim, 0, high - 3.4, -0.6, wide + 3, 3.8, 3.4, 1.2);
            for (const [place, opening] of openings.entries()) opened(mould, opening, plan, kind * 7 + place);
        });
        if (roof === "tiles" || roof === "hip") {
            tiledRoof(mould, wide + 5, high, deep, 16, roof === "hip" ? 13 : 0);
            if (kind % 2 === 0) mould.within(moved(kind ? 14 : -12, -3, high + 1), () => {
                mould.box(wall, 0, -8, 0, 13, 16, 12, 0.8);
                facade(mould, 0, 0, 0, () => { box(mould, trim, 0, 2, -0.4, 9, 9, 1.6, 0.5); box(mould, glass, 0, 3, 0.6, 6.4, 7, 1.2, 0.4); });
                facade(mould, 0, 2, 0, () => mould.slab(tile, [[[-9, -11], [0, -17.4], [9, -11], [8.4, -9.4], [0, -14.8], [-8.4, -9.4]]], -14, 16, 0.6));
            });
        }
        if (roof === "gable") facade(mould, 0, 0, high, () => {
            mould.slab(wall, [[[-wide / 2, 1], [wide / 2, 1], [0, -wide * 0.32]]], -deep, deep, 0.6);
            mould.slab(tile, [[[-wide / 2 - 5, 3.4], [0, -wide * 0.32 - 4.6], [wide / 2 + 5, 3.4], [wide / 2 + 4, 6.4], [0, -wide * 0.32 - 0.6], [-wide / 2 - 4, 6.4]]], -deep, deep + 5, 1.2);
            mould.ball(glass, 0, -wide * 0.13, 0, 3.6, 3.6, 1);
        });
        if (roof === "terrace") {
            facade(mould, 0, 0, high, () => {
                box(mould, wall, 0, 0, -3, wide, 7, 3, 0.8);
                box(mould, trim, 0, 6.4, -3.6, wide + 2.4, 2, 4.4, 0.8);
            });
            for (let pot = 0; pot < 4; pot++) {
                const x = (pot / 3 - 0.5) * (wide - 14) + 3 * luck(pot, kind);
                mould.post({ kind: "clay", colour: "#b0664a" }, x, -5, high + 1, 2.4, 6, 0.6, 3);
                mould.blob(leaf, x, -5, high + 10 + 2 * luck(pot, kind + 1), 4.4, 4, 4 + 2.4 * luck(pot, kind + 2), 0.4, pot + kind, 1.8, 14);
            }
            for (const side of [-1, 1]) mould.post({ kind: "wood", colour: "#8b6a4a" }, side * wide * 0.24 + 6, -18, high, 1, 20, 0.4);
            for (let slat = 0; slat < 6; slat++) mould.box({ kind: "wood", colour: "#a07c56" }, 6 + (slat / 5 - 0.5) * wide * 0.56, -18, high + 20, 2, 18, 1.4, 0.5);
            for (let vine = 0; vine < 5; vine++) mould.blob({ kind: "foliage", colour: vine % 2 ? "#a86a94" : "#6d8c4c" }, 6 + (vine / 4 - 0.5) * wide * 0.52, -12, high + 21, 4.6, 4, 2.6, 0.4, vine * 3 + kind, 1.8, 12);
        }
        const flue = (kind % 3 ? 1 : -1) * wide * 0.3;
        mould.box(wall, flue, -deep / 2 - 3, high + 4, 7, 6, 18, 0.8);
        mould.box(tile, flue, -deep / 2 - 3, high + 22, 9.4, 8, 2.4, 0.9);
        for (const side of [-1, 1]) mould.post({ kind: "clay", colour: "#b0664a" }, flue + side * 2, -deep / 2 - 3, high + 24, 1.3, 4, 0.4);
    });
};

export const cupola = (): Mould => model("alfama cupola", (mould) => {
    const lime: Skin = { kind: "clay", colour: "#d6cab6" };
    const pale: Skin = { kind: "clay", colour: "#c5b69f" };
    mould.box(lime, 0, -32, -60, 116, 56, 106, 1.6);
    mould.box(pale, 0, -31, 44, 121, 60, 4.4, 1.6);
    facade(mould, 0, 0, 0, () => {
        mould.slab(lime, [[[-23, 0], [23, 0], [23, -52], [0, -66], [-23, -52]]], -2, 6, 1);
        mould.slab(pale, [[[-26, -50], [0, -66.4], [26, -50], [26, -53.6], [0, -70.4], [-26, -53.6]]], -2, 8, 1);
        for (const [x, up, wide, high] of [[0, 14, 13, 28], [-37, 10, 9, 22], [37, 10, 9, 22]] as const) mould.within(moved(x, -up, x ? 0 : 3.6), () => { mould.slab(pale, [archway(wide + 4, high + 2)], -0.6, 2, 0.7); mould.slab(glass, [archway(wide, high)], 0.8, 1.4, 0.4); });
        for (const x of [-20, -11, 11, 20]) box(mould, pale, x, 4, 3.4, 3.4, 45, 1.8, 0.8);
        box(mould, pale, 0, -2, -0.4, 118, 5, 3, 1);
    });
    for (const side of [-1, 1]) mould.within(moved(side * 47, -14), () => {
        mould.box(lime, 0, 0, 40, 22, 22, 32, 1.4);
        facade(mould, 0, 11, 52, () => { mould.slab({ kind: "clay", colour: "#5f6478" }, [archway(8.6, 15)], -0.4, 1, 0.3); mould.ball(brass, 0, -7, 1.4, 2.6, 3, 1.4); });
        mould.box(pale, 0, 0, 71, 25, 25, 3, 1.2);
        mould.lathe(lime, 0, 0, 74, eased([[10.6, 0], [10.2, 5], [6.8, 10], [1.6, 13], [1.4, 19], [0, 21]], [0, 3, 4, 1, 0.6, 0]), 24);
    });
    mould.lathe(lime, 0, -32, 46, eased([[31, 0], [31, 4], [27, 5], [27, 25], [31, 26], [31, 29], [28, 30]], [0, 1, 1, 1, 1, 1, 0]), 48);
    for (let pane = 0; pane < 12; pane++) {
        const turn = (pane / 12) * whole + whole / 24;
        mould.within(placed(moved(Math.sin(turn) * 27, -32 + Math.cos(turn) * 27, 53), spun(-turn), spun(-Math.PI / 2, 0)), () => { mould.slab(pale, [archway(8, 15)], -0.4, 1.4, 0.4); mould.slab(glass, [archway(5.4, 12.6)], 0.6, 1.2, 0.3); });
    }
    const swelling = Array.from({ length: 9 }, (_, step): Flat => { const turn = (step / 8) * 1.42; return [27.6 * Math.cos(turn), 75 + 31 * Math.sin(turn)]; });
    mould.lathe({ kind: "clay", colour: "#dcd2c0" }, 0, -32, 0, swelling.map(([out, up]): Ridge => [out, up, out, (up - 75) * 0.9]), 48);
    for (let rib = 0; rib < 12; rib++) {
        const turn = (rib / 12) * whole;
        mould.tube(pale, swelling.map(([out, up]): Vec => [Math.sin(turn) * out, -32 + Math.cos(turn) * out, up]), 0.9, 5);
    }
    mould.lathe(lime, 0, -32, 104, eased([[6.6, 0], [6.6, 2], [4.6, 2.6], [4.6, 11], [6.4, 12], [4.6, 16], [1, 19], [0.8, 23], [0, 23.4]], [0, 0.6, 0.6, 0.6, 0.6, 2, 1, 0, 0]), 24);
    mould.ball(brass, 0, -32, 129, 2.2);
});

export const stonePine = (variant: number): Mould => model(`alfama pine${variant % 3}`, (mould) => {
    const kind = variant % 3;
    const [lean, tall] = [[7, 58], [-10, 72], [4, 46]][kind];
    const bark: Skin = { kind: "wood", colour: "#8a6248", along: 2 };
    mould.tube(bark, [[0, 0, -30], [lean * 0.2, 0, tall * 0.4], [lean, 0, tall]], (share) => 3.6 - 1.6 * share, 8);
    for (let crown = 0; crown < 7; crown++) {
        const turn = crown * 2.4 + kind;
        const out = crown ? 15 + 7 * luck(crown, kind) : 0;
        const [x, y, up] = [lean + Math.cos(turn) * out * 1.25, Math.sin(turn) * out * 0.6, tall + 10 - out * 0.28 + 3 * luck(crown, kind + 4)];
        if (crown) mould.tube(bark, [[lean * 0.7, 0, tall * 0.76], [x * 0.75 + lean * 0.25, y * 0.7, up - 5]], 1.2, 5);
        mould.blob({ kind: "foliage", colour: ["#5f7d46", "#6d8a4c", "#557240"][crown % 3] }, x, y, up, 17, 13, 7.6, 0.3, crown * 5 + kind, 1.9, 22);
    }
});

export const lisbonLamp = (mould: Mould, isLit: boolean): void => {
    const green: Skin = { kind: "metal", colour: "#3f5450" };
    const pane: Skin = isLit ? { kind: "glow", colour: "#ffc766", glow: 0.24 } : { kind: "glass", colour: "#a7b0a8" };
    const loopAt = (wide: number, y: number): Flat[] => [[-wide, y], [wide, y]];
    mould.slab(pane, [[...loopAt(13, -18), ...loopAt(9, 16).reverse()]], -5, 10, 2);
    for (const x of [-1, -0.34, 0.34, 1]) mould.tube(green, [[x * 13.4, -18, 5.4], [x * 9.4, 16, 5.4]], 1.2, 6);
    mould.slab(green, [[[-17, -17], [-9, -26], [9, -26], [17, -17]]], -8, 16, 2);
    mould.box(green, 0, -29, -5, 13, 7, 10, 2);
    mould.ball(green, 0, -35, 0, 3.4);
    mould.box(green, 0, 18, -7, 23, 4.4, 14, 1.6);
    mould.ball(green, 0, 23, 0, 3.6, 4.6, 3.6);
};

export const arcOf = (x: number, y: number, reach: number, from = 0, to = whole, steps = 60): Flat[] => Array.from({ length: steps + 1 }, (_, step) => { const turn = from + ((to - from) * step) / steps; return [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach]; });
export const hungLine = ([fromX, fromY]: Flat, [toX, toY]: Flat, sag: number, steps: number): Flat[] => Array.from({ length: steps + 1 }, (_, step) => { const share = step / steps; return [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share + 4 * sag * share * (1 - share)]; });
export const broad = (line: readonly Flat[], half: number): Flat[] => {
    const side = (way: number) => line.map(([x, y], at): Flat => {
        const [[fromX, fromY], [toX, toY]] = [line[Math.max(0, at - 1)], line[Math.min(line.length - 1, at + 1)]];
        const long = Math.hypot(toX - fromX, toY - fromY) || 1;
        return [x - ((toY - fromY) / long) * half * way, y + ((toX - fromX) / long) * half * way];
    });
    return [...side(1), ...side(-1).reverse()];
};

export const longBridge = (mould: Mould, red: string, stone: string): void => {
    const paint: Skin = { kind: "painted", colour: red };
    mould.box(paint, 0, 0, -4, 860, 4.4, 8, 1);
    mould.box(paint, 0, 7, -3, 860, 1.6, 6, 0.6);
    for (let truss = 0; truss < 58; truss++) mould.box(paint, -420 + truss * 15, 4, 2, 1.1, 5, 1.2, 0.3);
    for (const x of [-208, 208]) {
        for (const side of [-1, 1]) mould.box(paint, x + side * 6, -16, side * 3, 3.4, 104, 4, 0.8);
        for (const y of [-65, -47, -29, -11, 19]) mould.box(paint, x, y, 0, 13, 2.6, 3, 0.6);
        mould.box({ kind: "stone", colour: stone }, x, 40, -4, 24, 12, 12, 2);
    }
    for (const [from, to, sag] of [[[-208, -66], [208, -66], 61], [[-420, -1], [-208, -66], 9], [[208, -66], [430, -1], 9]] as const) {
        const cable = hungLine(from, to, sag, 26);
        mould.tube(paint, cable.map(([x, y]): Vec => [x, y, 2]), 1, 5);
        for (const [x, y] of cable) if (y < -6) mould.box(paint, x, y / 2, 1, 0.8, -y, 0.8, 0.2);
    }
};

export const wornPatch = (mould: Mould, x: number, y: number, wide: number, high: number, seed: number): void => {
    const outAt = (turn: number): number => 1 + 0.9 * lumps(Math.cos(turn) * 2.2 + seed * 7, Math.sin(turn) * 2.2, 2);
    const edge = Array.from({ length: 28 }, (_, step): Flat => { const turn = (step / 26) * whole; return [x + Math.cos(turn) * wide * outAt(turn), y + Math.sin(turn) * high * outAt(turn)]; });
    mould.slab({ kind: "clay", colour: "#e3d3b6" }, [broad(edge, 1.1)], 0.2, 0.7, 0.3);
    mould.slab({ kind: "clay", colour: "#b79a82" }, [edge.slice(0, 26)], 0, 0.5, 0.2);
    for (let brick = 0; brick < 90; brick++) {
        const [course, along] = [Math.floor(brick / 9), brick % 9];
        const [across, down] = [(along - 4 + (course % 2) * 0.5) * 15, (course - 4.5) * 7.4];
        if (Math.hypot(across / wide, down / high) < 0.84 * outAt(Math.atan2(down / high, across / wide))) mould.box({ kind: "clay", colour: ["#b0694e", "#a35d46", "#bd7a5a"][(brick * 7 + course) % 3] }, x + across, y + down, 0.2, 13.6, 6, 1.3, 0.7);
    }
};

export const vineTrellis = (mould: Mould, wide: number, tall: number): void => {
    const wood: Skin = { kind: "wood", colour: "#8b6a4a" };
    for (const x of [-0.45, -0.1, 0.45]) mould.box(wood, x * wide, tall / 2, 6, 3, tall, 3, 0.8);
    for (let slat = 0; slat * 18.6 < wide - 14; slat++) mould.box(wood, slat * 18.6 + 8 - wide / 2, 0, 0, 3.2, 3, 60, 0.8);
    for (let vine = 0; vine * 15.8 < wide - 22; vine++) mould.blob({ kind: "foliage", colour: ["#6d8c4c", "#5f7d46", "#7f9a55"][vine % 3] }, vine * 15.8 + 14 - wide / 2, 3 * luck(vine, 2) - 1, 46 + 16 * luck(vine, 4), 12, 6 + 3 * luck(vine, 3), 8, 0.4, vine, 1.8, 14);
    for (let bunch = 0; bunch * 29 < wide - 50; bunch++) for (let berry = 0; berry < 7; berry++) mould.ball({ kind: "clay", colour: "#6f4a72" }, bunch * 29 + 28 - wide / 2 + ((berry * 5) % 7), 7 + berry * 1.5, 62 + (berry % 3), 1.9);
};
export const sardineGrill = (mould: Mould): void => {
    mould.box(grating, 0, 0, 0, 62, 11, 20, 4);
    for (const side of [-1, 1]) mould.tube(grating, [[side * 24, 3, 10], [side * 29, 12, 10]], 1.4, 5);
    for (let coal = 0; coal < 13; coal++) mould.ball({ kind: "glow", colour: coal % 3 ? "#ff8a3c" : "#ffc05a", glow: 0.5 }, coal * 4.5 - 27, -5.6, 16 - (coal % 2) * 8, 3, 1.8, 3);
    for (let bar = 0; bar < 17; bar++) mould.tube({ kind: "metal", colour: "#8b9096" }, [[bar * 3.6 - 29, -8, 0], [bar * 3.6 - 29, -8, 21]], 0.5, 4);
    for (let fish = 0; fish < 6; fish++) mould.within(placed(moved(fish * 9.6 - 24, -10.6 - 0.6 * (fish % 2), 17), spun(-0.16 + 0.1 * (fish % 3))), () => {
        mould.ball({ kind: "enamel", colour: fish % 2 ? "#8ea2b4" : "#7c93a8" }, 0, 0, 0, 5.6, 2.3, 2);
        mould.ball({ kind: "enamel", colour: "#c5cbd0" }, -0.4, 0.9, 0.9, 4.2, 1.1, 1.4);
        mould.slab({ kind: "enamel", colour: "#6f8498" }, [[[4.6, 0], [8.2, -2.6], [7.4, 0], [8.2, 2.6]]], -0.4, 1, 0.3);
        mould.ball(ink, -4, -0.4, 1.8, 0.6);
    });
};

const fur: Skin = { kind: "felt", colour: "#37333c" };
export const wallCat = (mould: Mould, blinks: boolean): void => {
    mould.blob(fur, 0, -13, 0, 14.6, 15, 10, 0.06, 3, 2, 26);
    mould.blob(fur, -3, -24, 2, 9.6, 12, 8, 0.05, 5, 2, 22);
    mould.ball(fur, -7, -37, 5, 11.4, 10.2, 9.4);
    for (const side of [-1, 1]) {
        mould.slab(fur, [softly([[-7 + side * 10.6, -40], [-7 + side * 8.4, -53], [-7 + side * 1.4, -45]], 1.4)], 2, 5, 1.6);
        mould.slab({ kind: "felt", colour: "#8a5f66" }, [[[-7 + side * 8.8, -43], [-7 + side * 7.8, -49.4], [-7 + side * 4, -45]]], 6.4, 0.9, 0.3);
        mould.ball(fur, -4 + side * 5, -2.6, 9, 4.4, 3, 4);
        if (blinks) continue;
        mould.ball({ kind: "glow", colour: "#ffd257", glow: 0.35 }, -7 + side * 4.4, -37.6, 13.4, 2.4, 2.8, 1.3);
        mould.ball(ink, -7 + side * 4.4, -37.4, 14.6, 0.8, 2, 0.6);
    }
    mould.ball({ kind: "clay", colour: "#b0707a" }, -7, -33.6, 14.4, 1.3, 1, 0.8);
};
export const wallTail = (mould: Mould): void => mould.tube(fur, [[-4, -4, 2], [2, 2, 8], [3, 14, 9], [0, 28, 9], [2, 42, 9], [8, 50, 9]], (share) => 3.6 - 1.2 * share, 9);

export const swift = (mould: Mould, wing: number): void => {
    const [dark, lift]: [Skin, number] = [{ kind: "clay", colour: "#3f4560" }, [-9, -3, 5][wing]];
    mould.ball(dark, 0, 0, 0, 7, 2.4, 2.4);
    for (const side of [-1, 1]) mould.slab(dark, [softly([[2, 0], [side * 4 - 1, lift * 0.6], [side * 13 - 5, lift], [side * 5 - 3, lift * 0.3 + 2]], 0.8)], -0.6, 1.2, 0.4);
    mould.slab(dark, [[[-5, -0.8], [-12, -3.4], [-9, 0], [-12, 3.4], [-5, 0.8]]], -0.5, 1, 0.3);
};

import { flatToy, splined } from "./Front.ts";
import { colourOf } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { ringOf } from "./Outdoors.ts";
import { brass, ink, luck, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

export const oakWood: Skin = { kind: "wood", colour: "#94704a" };
export const darkWood: Skin = { kind: "wood", colour: "#6f5138" };
export const paleWood: Skin = { kind: "wood", colour: "#bd9464" };
export const twine: Skin = { kind: "cloth", colour: "#dcc08c" };
export const straw: Skin = { kind: "cloth", colour: "#d6ac5c" };
export const cream: Skin = { kind: "painted", colour: "#f3e7cd" };
export const bar = (mould: Mould, skin: Skin, [fromX, fromY]: Flat, [toX, toY]: Flat, thick: number, z = 0, deep = thick): void => mould.within(placed(moved((fromX + toX) / 2, (fromY + toY) / 2, z), spun(Math.atan2(toY - fromY, toX - fromX))), () => mould.box(skin, 0, 0, -deep / 2, Math.hypot(toX - fromX, toY - fromY), thick, deep, Math.min(5, thick * 0.26)));
export const softened = (loop: readonly Flat[], times = 3): Flat[] => (times ? softened(loop.flatMap(([x, y], at): Flat[] => { const [nextX, nextY] = loop[(at + 1) % loop.length]; return [[x * 0.8 + nextX * 0.2, y * 0.8 + nextY * 0.2], [x * 0.2 + nextX * 0.8, y * 0.2 + nextY * 0.8]]; }), times - 1) : [...loop]);
export const butt = (mould: Mould, radius: number, rings: number, tones: readonly string[]): void => {
    const thick = 5 + radius * 0.026;
    for (const [coil, skin] of [straw, { ...straw, colour: "#b98f45" }, straw].entries()) mould.tube(skin, ringOf(radius + thick, -coil * thick * 1.6, 72), thick, 10);
    const ties = Math.round(radius / 12) + 6;
    for (let tie = 0; tie < ties; tie++) mould.within(placed(spun(((tie + 0.5) / ties) * whole), moved(radius + thick, 0, 0), spun(Math.PI / 2, 0)), () => mould.tube({ kind: "cloth", colour: "#a8623c" }, ringOf(thick + 0.5, 0, 12, -0.9, 4), 1.5, 5));
    mould.lathe(darkWood, 0, 0, -thick * 4, eased([[0, 0], [radius, 0], [radius, thick * 3], [0, thick * 3]], 1), 64);
    for (let ring = 0; ring < rings; ring++) {
        const [reach, up] = [radius - (ring * radius) / rings, 2 + ring * 0.9];
        mould.lathe({ kind: "painted", colour: tones[Math.floor((ring * tones.length) / rings)] }, 0, 0, -3, eased([[0, 0], [reach, 0], [reach, up], [0, up]], [0, 0, 0.7, 0]), 80);
        if (ring) mould.tube({ kind: "painted", colour: "#f6e6c8" }, ringOf(reach, up - 3.2, 80), 0.9, 5);
    }
};
export const easel = (mould: Mould, x: number, y: number, radius: number, foot: number): void => {
    const size = radius / 320;
    const across = (at: number) => (120 + 116 * ((at - y + 120 * size) / (foot - y + 120 * size))) * size;
    for (const side of [-1, 1]) {
        bar(mould, oakWood, [x + side * 120 * size, y - 120 * size], [x + side * 236 * size, foot + 6], 28, -46, 26);
        mould.ball(brass, x + side * across(y + radius * 0.72), y + radius * 0.72, -30, 7);
    }
    mould.tube(darkWood, [[x, y - 160 * size, -60], [x, (y + foot) / 2, -60 - 150 * size], [x, foot + 6, -60 - 300 * size]], 13, 8);
    const shelf = Math.min(foot - 22, y + radius + 26);
    bar(mould, paleWood, [x - across(shelf) - 20, shelf], [x + across(shelf) + 20, shelf], 20, -22, 40);
};
const heater = (reach: number): Flat[] => softened([[-reach, -reach * 0.92], [0, -reach], [reach, -reach * 0.92], [reach * 0.98, reach * 0.24], [0, reach * 1.12], [-reach * 0.98, reach * 0.24]]);
export const shield = (mould: Mould, radius: number, tone: string): void => {
    mould.slab({ kind: "metal", colour: "#e4d9c2" }, [heater(radius)], -8, 14, 5);
    mould.slab({ kind: "enamel", colour: tone }, [heater(radius - 9)], 0, 10, 4);
    for (const [x, y] of [[-0.76, -0.72], [0.76, -0.72], [0, 0.82], [-0.74, 0.16], [0.74, 0.16]]) mould.ball(brass, x * radius, y * radius, 9, 4.4, 4.4, 3);
};
export const strawMan = (mould: Mould, x: number, base: number, size: number, variant = 0): void => mould.within(placed(moved(x, base), sized(size)), () => {
    bar(mould, oakWood, [0, -214], [0, 8], 18, -12);
    mould.tube(straw, [[-128, -212, 0], [0, -210, 4], [128, -212, 0]], 13, 10);
    for (const side of [-1, 1]) for (let stalk = 0; stalk < 9; stalk++) mould.tube({ kind: "clay", colour: stalk % 2 ? "#f0d283" : "#d9b35c" }, [[side * 118, -212, 0], [side * (150 + (stalk % 3) * 7), -212 + (stalk - 4) * 5.4, (stalk % 4) * 5 - 6]], 2, 5);
    for (let stalk = 0; stalk < 13; stalk++) mould.tube({ kind: "clay", colour: stalk % 2 ? "#f0d283" : "#d9b35c" }, [[(stalk - 6) * 8, -112, 10], [(stalk - 6) * 11, -80 + (stalk % 3) * 6, 14 + (stalk % 2) * 8]], 2.6, 5);
    const [shirt, scarf] = [["#4a83bd", "#c9503d"], ["#6d9650", "#e0b04a"], ["#8d6a9c", "#5f9f95"], ["#c98a3e", "#4a6f9d"]][variant % 4];
    const linen: Skin = { kind: "cloth", colour: shirt };
    mould.ball(linen, 0, -174, 0, 72, 78, 40);
    for (const side of [-1, 1]) mould.tube(linen, [[side * 40, -212, 4], [side * 98, -210, 2]], (share) => 27 - 3 * share, 14);
    mould.within(sized(1, 1, 0.56), () => mould.tube({ kind: "clay", colour: "#7a4a30" }, Array.from({ length: 25 }, (_, step): Vec => [Math.cos((step / 24) * Math.PI) * 66, -132, Math.sin((step / 24) * Math.PI) * 66]), 7, 8));
    mould.box(brass, 0, -132, 36, 22, 18, 6, 3);
    mould.blob({ kind: "cloth", colour: "#e2c288" }, 0, -296, 6, 44, 45, 40, 0.04, 3, 2, 40);
    mould.tube({ kind: "cloth", colour: scarf }, ringOf(27, 0, 24).map(([out, up]): Vec => [out, -252 + up * 0.18, up * 0.9 + 6]), 9, 10);
    for (const side of [-1, 1]) {
        mould.ball(ink, side * 16, -300, 43, 5.4, 6, 4);
        mould.ball({ kind: "clay", colour: "#e79a7a" }, side * 25, -286, 38, 7, 5, 3);
    }
    const [smile, wry] = [[5, 0], [9, 0], [-4, 0], [4, 6]][variant % 4];
    mould.tube(ink, [[-15, -279, 43], [-5, -279 + smile, 45], [5, -279 + smile, 45], [15, -279 - wry, 43]], 1.7, 6);
});
export const apple = (mould: Mould): void => {
    mould.within(spun(Math.PI / 2, 0), () => mould.lathe({ kind: "enamel", colour: "#d8402f" }, 0, 0, 0, eased([[0, -30], [14, -36], [33, -20], [38, 4], [30, 28], [14, 34], [0, 25]], [0, 8, 16, 18, 12, 5, 0]), 48));
    mould.tube({ kind: "wood", colour: "#5d4330" }, [[0, -24, 0], [2, -38, 2], [7, -50, 3]], 3, 7);
    mould.within(placed(moved(20, -42, 6), spun(-0.5)), () => mould.ball({ kind: "foliage", colour: "#7fc062" }, 0, 0, 0, 17, 8, 3));
};
export const pumpkin = (mould: Mould, x: number, y: number, radius: number, tone: string, z = 0, turn = 0): void => mould.within(placed(moved(x, y, z), spun(turn), sized(radius)), () => {
    const [sides, rows] = [80, 22];
    const base = colourOf(tone);
    mould.wear({ kind: "clay", colour: tone });
    mould.weave(sides, rows, (side, row) => {
        const [around, down] = [(side / sides) * whole, (row / (rows - 1)) * Math.PI];
        const rib = 0.9 + 0.1 * Math.abs(Math.sin(around * 5)) ** 0.6;
        const [out, up] = [Math.sin(down) ** 0.86 * rib, -Math.cos(down) * 0.86 * (1 - 0.16 * Math.exp(-((Math.min(down, Math.PI - down) / 0.5) ** 2)))];
        const [x3, z3] = [Math.cos(around) * out, Math.sin(around) * out];
        mould.dye([base[0] * (0.72 + 0.28 * rib * rib), base[1] * (0.6 + 0.4 * rib * rib), base[2]]);
        const crease = Math.cos(around * 5) * Math.sign(Math.sin(around * 5)) * -0.34;
        mould.corner(x3, up, z3, Math.cos(around) * Math.sin(down) + Math.sin(around) * -crease, -Math.cos(down), Math.sin(around) * Math.sin(down) + Math.cos(around) * crease);
    }, true);
    mould.tube({ kind: "wood", colour: "#6f8f42", along: 2 }, [[0, -0.66, 0], [0.02, -0.92, 0.02], [0.14, -1.14, 0.06]], (share) => 0.13 - 0.03 * share, 8);
});
export const pavilion = (variant: number): Mould =>
    model(`pavilion${variant % 4}`, (mould) => {
        const [wide, wall, peak, strips] = ([[84, 104, 196, 16], [78, 112, 206, 14], [88, 98, 190, 18], [80, 106, 200, 16]] as const)[variant % 4];
        const pale: Skin = { kind: "cloth", colour: "#f3e8d2" };
        const dyed: Skin = { kind: "cloth", colour: "#ffffff", tint: 1 };
        for (let strip = 0; strip < strips; strip++) {
            const at = (across: number) => ((strip + across) / strips) * whole + Math.PI / 2 - Math.PI / strips;
            const [one, other] = strip % 2 ? [pale, dyed] : [dyed, pale];
            if (strip) mould.sheet(one, 6, 6, (across, down) => {
                const reach = wide * (0.88 + 0.1 * down) * (1 + 0.024 * Math.sin(across * Math.PI));
                return [Math.cos(at(across)) * reach, Math.sin(at(across)) * reach, wall * (1 - down)];
            });
            mould.sheet(other, 6, 12, (across, down) => {
                const reach = wide * (0.03 + 1.06 * down ** 1.28) * (1 - 0.03 * Math.sin(across * Math.PI) * down);
                return [Math.cos(at(across)) * reach, Math.sin(at(across)) * reach, wall + (peak - wall) * (1 - down) - 3 * Math.sin(down * Math.PI)];
            });
            mould.sheet(one, 9, 4, (across, down) => {
                const reach = wide * (1.09 + 0.012 * Math.sin(across * whole));
                return [Math.cos(at(across)) * reach, Math.sin(at(across)) * reach, wall + 1 - down * (7 + 13 * Math.sin(across * Math.PI))];
            });
        }
        mould.ball({ kind: "clay", colour: "#4a3a34" }, 0, wide * 0.6, wall * 0.36, wide * 0.32, 10, wall * 0.6);
        for (const side of [-1, 1]) {
            mould.sheet(dyed, 8, 12, (across, down) => [side * (2 + across * wide * 0.36 * (0.2 + 0.9 * Math.abs(down - 0.42) ** 0.7)), wide * 0.96 + 5 * Math.sin(across * 9), wall * 0.94 * (1 - down)]);
            mould.ball(brass, side * wide * 0.2, wide * 1.0, wall * 0.54, 4);
        }
        mould.tube(ringOnly, ringOf(wide * 1.09, wall + 2, 72), 2.4, 7);
        mould.post({ kind: "wood", colour: "#8a6443", along: 2 }, 0, 0, peak - 8, 3, 54, 1, 2);
        mould.ball(brass, 0, 0, peak + 48, 6);
        for (let rope = 0; rope < 8; rope++) {
            const turn = (rope / 8) * whole + 0.4;
            mould.tube(twine, [[Math.cos(turn) * wide * 1.07, Math.sin(turn) * wide * 1.07, wall], [Math.cos(turn) * wide * 1.5, Math.sin(turn) * wide * 1.5, 0]], 1, 5);
            mould.post(oakWood, Math.cos(turn) * wide * 1.5, Math.sin(turn) * wide * 1.5, -4, 2.4, 13, 0.8);
        }
    });
const ringOnly: Skin = { kind: "cloth", colour: "#e6b548" };
export const shrub = (mould: Mould, variant: number): void => {
    for (const [index, [x, y, z, reach, light]] of [[-52, 34, -20, 60, 0.82], [52, 34, -14, 60, 0.86], [0, -4, 0, 78, 0.94], [-24, -28, 26, 48, 1.04], [30, 20, 40, 50, 1], [-34, 34, 44, 44, 0.96]].entries()) mould.blob({ kind: "foliage", colour: `rgb(${Math.round(98 * light)}, ${Math.round(158 * light)}, ${Math.round(82 * light)})` }, x, y, z, reach, reach * 0.94, reach * 0.8, 0.34, index * 3.1 + variant * 7, 2.4, 34);
    for (const [x, y] of [[-50, 20], [10, -40], [48, 28], [0, 38], [36, -12], [-30, -14], [-66, 46], [70, 6]]) {
        for (let petal = 0; petal < 5; petal++) mould.ball({ kind: "clay", colour: variant % 2 ? "#ffd9e4" : "#f2a0bd" }, x + Math.cos(petal * 1.257) * 6, y + Math.sin(petal * 1.257) * 6, 78, 5, 5, 3);
        mould.ball({ kind: "clay", colour: "#ffd34d" }, x, y, 80, 3.6, 3.6, 3);
    }
};
export const paintedDuck = (tone: string, way: number): Wanted => flatToy(`fair duck ${tone} ${way}`, [220, 200], (mould) => mould.within(sized(way * 60, 60, 60), () => {
    const paint: Skin = { kind: "enamel", colour: tone };
    mould.post({ ...oakWood, along: 1 }, 0, 0, -0.4, 0.09, 0.2);
    mould.within(moved(0, 0.06), () => mould.blob(paint, 0, 0, 0, 1.03, 0.79, 0.5, 0.03, 2, 1.4, 40));
    mould.tube(paint, [[-0.72, -0.1, 0], [-1.02, -0.36, 0], [-1.3, -0.66, 0]], (share) => 0.36 - 0.26 * share, 12);
    mould.ball(paint, 0.58, -0.78, 0.04, 0.46);
    mould.ball(paint, 0.52, -0.42, 0, 0.4, 0.4, 0.36);
    mould.within(placed(moved(-0.2, 0.02, 0.42), spun(-0.16)), () => mould.ball({ kind: "enamel", colour: tone }, 0, 0, 0, 0.56, 0.4, 0.14));
    for (const [y, drop] of [[-0.8, 0.09], [-0.66, 0.07]]) mould.ball({ kind: "enamel", colour: "#f29a3a" }, 1.12, y, 0.06, 0.34, drop, 0.2);
    mould.ball({ kind: "enamel", colour: "#ffffff" }, 0.72, -0.9, 0.42, 0.13, 0.13, 0.07);
    mould.ball(ink, 0.76, -0.9, 0.48, 0.07, 0.07, 0.05);
}));
export const boar = (way: number, phase: number): Wanted => flatToy(`fair boar ${way} ${phase}`, [464, 360, 0, way * 23], (mould) => mould.within(sized(way * 118, 118, 118), () => {
    const [hide, dark, light]: Skin[] = [{ kind: "clay", colour: "#8f664a" }, { kind: "clay", colour: "#5d4030" }, { kind: "clay", colour: "#a67a5a" }];
    for (const [index, leg] of [-0.92, -0.62, 0.52, 0.86].entries()) {
        const swing = Math.sin((phase / 6) * whole + index * 1.7) * 0.2;
        mould.tube(index % 2 ? hide : dark, [[leg, 0.5, index % 2 ? 0.2 : -0.2], [leg + swing * 0.4, 0.84, index % 2 ? 0.24 : -0.24], [leg + swing, 1.12, index % 2 ? 0.24 : -0.24]], (share) => 0.17 - 0.07 * share, 10);
        mould.ball(ink, leg + swing + 0.03, 1.15, index % 2 ? 0.24 : -0.24, 0.11, 0.07, 0.1);
    }
    mould.blob(hide, 0, 0, 0, 1.42, 0.92, 0.62, 0.05, 4, 1.6, 48);
    for (let tuft = 0; tuft < 11; tuft++) mould.tube(dark, [[-1 + tuft * 0.19, -0.72 - 0.2 * Math.sin((tuft / 10) * Math.PI), 0], [-1.1 + tuft * 0.19, -0.98 - 0.24 * Math.sin((tuft / 10) * Math.PI), 0.02 * (tuft % 3)]], (share) => 0.13 - 0.1 * share, 8);
    mould.blob(light, 1.24, 0.1, 0.06, 0.56, 0.5, 0.46, 0.05, 6, 1.6, 32);
    mould.tube(light, [[1.5, 0.18, 0.1], [1.84, 0.22, 0.1]], (share) => 0.3 - 0.08 * share, 14);
    mould.ball({ kind: "clay", colour: "#cf9780" }, 1.9, 0.22, 0.1, 0.09, 0.2, 0.2);
    for (const z of [0.16, 0.02]) mould.ball(ink, 1.98, 0.2, z, 0.03, 0.045, 0.035);
    for (const z of [-0.2, 0.34]) mould.tube({ kind: "enamel", colour: "#f6ecd8" }, [[1.52, 0.42, z], [1.72, 0.3, z + 0.03], [1.74, 0.08, z + 0.03]], (share) => 0.07 - 0.05 * share, 8);
    for (const z of [-0.12, 0.26]) mould.within(placed(moved(1.02, -0.4, z), spun(-0.3)), () => mould.ball(dark, 0, -0.14, 0, 0.13, 0.27, 0.07));
    mould.ball({ kind: "enamel", colour: "#fff8ea" }, 1.36, -0.12, 0.42, 0.085, 0.09, 0.06);
    mould.ball(ink, 1.39, -0.12, 0.47, 0.05, 0.055, 0.04);
    mould.tube(dark, splined([[-1.34, -0.2, 0], [-1.56, -0.34, 0], [-1.62, -0.56, 0], [-1.48, -0.62, 0], [-1.46, -0.46, 0]], 6), 0.05, 7);
}));
export const hayBale = (variant: number): Wanted => flatToy(`fair bale ${variant}`, [300, 210], (mould) => {
    mould.box({ kind: "cloth", colour: "#c79a45" }, 0, 5, -64, 236, 146, 60, 16);
    for (let stalk = 0; stalk < 330; stalk++) {
        const at = stalk + variant * 400;
        const [x, y, turn] = [((at * 0.754878) % 1 - 0.5) * 226, ((at * 0.56984) % 1 - 0.5) * 138 + 5, (luck(at, 3) - 0.5) * 0.9];
        const long = 9 + 9 * luck(at, 4);
        mould.tube({ kind: "clay", colour: ["#f0d07f", "#d3a748", "#e6bf5f", "#bd8d3a"][stalk % 4] }, [[x - long * Math.cos(turn), y - long * Math.sin(turn), -5], [x, y, 1 + 4 * luck(at, 5)], [x + long * Math.cos(turn), y + long * Math.sin(turn), -5]], 2.1, 5);
    }
    for (const x of [-60, 62]) mould.tube({ kind: "cloth", colour: "#9c5a38" }, Array.from({ length: 9 }, (_, step): Vec => [x + 2 * Math.sin(step * 1.7 + variant), 5 + (step / 4 - 1) * 74, step % 8 ? 5 : -10]), 2.8, 7);
});
export const wheel = (step: number): Wanted => flatToy(`fair wheel ${step}`, [540, 540], (mould) => mould.within(spun((step * Math.PI) / 12), () => {
    for (const [reach, thick, skin] of [[246, 9, darkWood], [240, 5, paleWood]] as const) mould.tube(skin, ringOf(reach, reach === 240 ? 7 : 0, 96), thick, 10);
    for (let spoke = 0; spoke < 8; spoke++) mould.within(spun((spoke * Math.PI) / 4), () => mould.box(oakWood, 123, 0, -6, 240, 15, 12, 4));
    mould.lathe(brass, 0, 0, -4, eased([[0, 0], [34, 0], [30, 14], [14, 22], [0, 24]], [0, 3, 6, 6, 0]), 40);
}));
export const balloon = (tone: string): Wanted => flatToy(`fair balloon ${tone}`, [180, 300, -45], (mould) => {
    mould.tube({ kind: "clay", colour: "#f6eedd" }, splined([[0, 88, 0], [7, 112, 0], [-6, 138, 0], [4, 162, 0]], 6), 1.7, 6);
    mould.ball({ kind: "enamel", colour: tone }, 0, 0, 0, 76, 82, 76);
    mould.within(placed(moved(0, 78, 0), spun(-Math.PI / 2, 0)), () => mould.lathe({ kind: "enamel", colour: tone }, 0, 0, -16, eased([[0, 0], [14, 0], [10, 5], [4, 15], [0, 17]], 1.6), 18));
});
export const aloft = (radius: number, tones: readonly string[], tone: number): Wanted => flatToy(`fair aloft ${radius} ${tone}`, [radius * 2.9, radius * 3.7, -radius * 0.28], (mould) => {
    mould.within(sized(radius), () => {
        const [wedges, columns, rows] = [12, 7, 26];
        const [red, pale] = ["#d2553f", "#f5ead2"].map(colourOf);
        mould.wear({ kind: "cloth", colour: "#ffffff" });
        mould.weave(wedges * columns, rows, (column, row) => {
            const wedge = Math.floor(column / columns);
            const [around, down] = [((wedge + (column % columns) / (columns - 1)) / wedges) * whole, row / (rows - 1)];
            const turn = down * 2.62;
            const puff = 1 + 0.03 * Math.sin(((column % columns) / (columns - 1)) * Math.PI);
            const [out, y] = [Math.sin(turn) * 1.33 * puff, -Math.cos(turn) * 1.3 - 0.08];
            mould.dye(wedge % 2 ? pale : red);
            mould.corner(Math.cos(around) * out, y, Math.sin(around) * out, Math.cos(around) * Math.sin(turn), -Math.cos(turn), Math.sin(around) * Math.sin(turn));
        }, true);
        mould.within(placed(moved(0, 1.05, 0), spun(-Math.PI / 2, 0)), () => mould.lathe({ kind: "cloth", colour: "#d2553f" }, 0, 0, -0.3, [[0.4, 0, 1, 0], [0.66, 0.3, 1, 0]], 40));
        for (const side of [-1, 1]) for (const z of [-0.2, 0.2]) mould.tube(twine, [[side * 0.5, 1.1, z], [side * 0.26, 1.66, z]], 0.018, 5);
        mould.box({ kind: "wood", colour: "#a97a48" }, 0, 1.78, -0.2, 0.56, 0.38, 0.4, 0.08);
        for (let cane = 0; cane < 5; cane++) mould.tube({ kind: "wood", colour: cane % 2 ? "#c69a62" : "#8d6238" }, [[-0.27, 1.64 + cane * 0.07, 0.21], [0.27, 1.64 + cane * 0.07, 0.21]], 0.026, 6);
        mould.box({ kind: "clay", colour: "#7a4a30" }, 0, 1.6, -0.23, 0.64, 0.08, 0.46, 0.035);
    });
    mould.within(moved(0, 0, radius * 1.42), () => butt(mould, radius, 5, tones));
});

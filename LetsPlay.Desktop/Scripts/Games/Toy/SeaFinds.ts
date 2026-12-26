import { clamp } from "../Geometry.ts";
import { bone, egg, sculpt } from "./Clay.ts";
import type { Place } from "./Front.ts";
import { flatToy, splined, toned } from "./Front.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { brass, luck, plank, timber, whole } from "./Props.ts";
import type { Block, Tone } from "./SeaLand.ts";
import { behind, hazed, limb, pillar, shine, woven } from "./SeaLand.ts";
import type { Wanted } from "./Toys.ts";

export const galleon = (place: Place): void => {
    const { loose } = place.toys;
    const [oak, dark, seam, band] = ["#a8764a", "#8a5c3a", "#4d3528", "#b8503f"].map(colourOf);
    const beamOf = (u: number) => 130 * (1 - 0.35 * (1 - u) ** 6) * Math.max(0.05, 1 - Math.max(0, (u - 0.66) / 0.34) ** 2.4);
    const topOf = (u: number) => 214 + 88 * (2 * u - 0.92) ** 2 + (u < 0.17 ? 74 : 0) - 74 * smooth(0.5, 0.56, u) * smooth(0.72, 0.66, u) * (1 + lumps(u * 30, 1, 2));
    const spotOf = (u: number, v: number): Vec => [-610 + 1220 * u + 60 * smooth(0.7, 1, u) * (1 - v), beamOf(u) * (1 - 0.62 * v ** 2.4), topOf(u) * (1 - v) - 60 * v];
    loose.within(placed(moved(930, -900, -20), sized(1.345), spun(0.13), spun(0.12, 0), spun(-0.045, 1)), () => {
        woven(loose, { kind: "wood", colour: "#ffffff" }, Array.from({ length: 55 }, (_, row) => Array.from({ length: 91 }, (_, step) => spotOf(step / 90, row / 54))), ([, , z], step, row) => {
            const strake = row / 6;
            const tone = blend(blend(dark, oak, luck(Math.floor(strake), Math.floor(step / 11 + (Math.floor(strake) % 2) * 0.5))), seam, row % 6 ? 0 : 0.85);
            return hazed(place, blend(blend(tone, band, row > 12 && row < 18 ? 0.85 : 0), colourOf("#5f8a68"), 0.5 * smooth(60, -10, z)), 900, 0.9);
        });
        woven(loose, { kind: "wood", colour: "#ffffff" }, [1, 0.4, -0.4, -1].map((side) => Array.from({ length: 46 }, (_, step): Vec => { const [x, y, z] = spotOf(step / 45, 0.13); return [x, y * side, z]; })), () => hazed(place, colourOf("#6d4a33"), 900));
        const tint = (colour: string) => place.tone(colour, 900);
        for (const at of [0.24, 0.35, 0.46, 0.78]) {
            const [x, y, z] = spotOf(at, 0.38);
            loose.box({ kind: "wood", colour: tint("#2c2430") }, x, y - 4, z - 16, 32, 12, 30, 3);
            loose.within(placed(moved(x, y + 3, z + 18), spun(0.7, 0)), () => loose.box({ kind: "painted", colour: tint("#b8503f") }, 0, 12, 0, 36, 26, 4, 1.6));
            if (at !== 0.35) loose.within(placed(moved(x, y, z), spun(Math.PI / 2, 0), spun(Math.PI, 0)), () => loose.lathe({ kind: "metal", colour: tint("#8d8a80") }, 0, 0, -6, eased([[0, 0], [8, 0], [6.6, 26], [8.4, 30], [4, 30], [4, 20]], 1), 14));
        }
        for (const [step, high] of [[0.55, 60], [0.59, 88], [0.635, 70], [0.68, 96]] as const) { const [x, y, z] = spotOf(step, 0.2); loose.tube({ kind: "wood", colour: tint("#7a5238") }, [[x, y, z - 20], [x, y + 6, z + high * 0.6], [x - 3, y - 6, z + high]], 6, 8); }
        for (let post = 0; post < 21; post++) if (post < 11 || post > 15) { const [x, y, z] = spotOf(0.015 + post * 0.0465, 0); loose.tube({ kind: "wood", colour: tint("#96683f") }, [[x, y - 3, z - 8], [x, y - 3, z + 22]], 3.2, 6); }
        for (const [from, to] of [[0.01, 0.49], [0.72, 0.97]]) loose.tube({ kind: "painted", colour: tint("#c79a55") }, Array.from({ length: 12 }, (_, step): Vec => { const [x, y, z] = spotOf(from + ((to - from) * step) / 11, 0); return [x, y - 3, z + 22]; }), 4.4, 8);
        for (const x of [-560, -512, -464]) { const y = spotOf((x + 610) / 1220, 0.3)[1] - 3; loose.box({ kind: "painted", colour: tint("#d9a94e") }, x, y, 236, 34, 12, 44, 4); loose.box({ kind: "glow", colour: tint("#ffcf7a"), glow: 0.16 }, x, y + 4, 241, 24, 8, 34, 3); }
        loose.tube({ kind: "wood", colour: tint("#8a5c3a") }, [[560, 0, 260], [700, 0, 318], [830, 0, 366]], (share) => 11 - share * 5, 10);
        loose.tube({ kind: "painted", colour: tint("#e3b552") }, splined([[616, 0, 206], [660, 0, 236], [650, 0, 290], [694, 0, 304]], 5), (share) => 15 - share * 6, 12);
        loose.ball({ kind: "painted", colour: tint("#e3b552") }, 700, 0, 306, 15, 12, 13);
    });
};
export const torn = (place: Place, { x, y, width }: Block, seed: number): void => {
    const [middle, away, half] = [x + width / 2, 120, 150 - seed * 22];
    const { loose } = place.toys;
    const tone = (colour: string) => place.tone(colour, 1000);
    behind(place, away, () => {
        loose.tube({ kind: "wood", colour: tone("#8a5f40") }, [[middle - half - 20, 0, place.front.foot - y - 60], [middle, 0, place.front.foot - y - 52], [middle + half + 14, 0, place.front.foot - y - 66]], 7, 9);
        loose.sheet({ kind: "cloth", colour: tone(seed ? "#e2cfa8" : "#d8c6a4") }, 27, 22, (across, down) => {
            const hem = 1 - 0.55 * Math.max(0, lumps(across * 5, seed, 3) + 0.24) - 0.24 * Math.max(0, lumps(across * 13, seed + 4, 1) + 0.2);
            return [middle + (across - 0.5) * 2 * half * (1 - 0.1 * down), 20 * Math.sin(down * 2.6) + 7 * Math.sin(across * 9 + seed), place.front.foot - y - 64 - down * 190 * hem - 9 * Math.sin(across * Math.PI)];
        });
    });
};

export const marbleHead = (): Mould =>
    model("big fish marble head", (mould) => {
        const [stone, shade] = [colourOf("#e6d9c2"), colourOf("#a99a80")];
        sculpt(mould, { kind: "stone", colour: "#ffffff" }, 3, [
            egg(0, 0, 64, 41, 46, 54, 10), egg(0, 20, 32, 29, 25, 25, 12), egg(0, 38, 15, 13, 11, 10, 9), bone([0, 4, 0], [0, 0, 40], 25, 23, 12),
            ...[-1, 1].flatMap((side) => [egg(side * 22, 30, 44, 13, 12, 13, 9), bone([side * 6, 45, 84], [side * 30, 32, 82], 6, 4.6, 5), { ...egg(side * 17, 50, 68, 12, 13, 9, 4), cuts: true }, egg(side * 17, 35, 68, 10, 8, 7.4, 1.6), egg(side * 43, -4, 62, 7, 13, 17, 5), { ...egg(side * 50, -1, 62, 5, 7, 10, 3), cuts: true }]),
            bone([0, 45, 84], [0, 56, 54], 5.4, 8.4, 5), egg(-8, 48, 52, 5.4, 6, 5, 4), egg(8, 48, 52, 5.4, 6, 5, 4),
            egg(0, 42, 38, 15, 9, 5.6, 3), egg(0, 41, 29, 12, 9, 5.6, 3), { ...egg(0, 53, 33.6, 17, 8, 2.2, 1.4), cuts: true },
            ...Array.from({ length: 30 }, (_, curl) => { const [turn, up] = [curl * 2.4, 0.02 + 0.96 * (curl / 30)]; const out = Math.sqrt(1 - up * up * 0.9); return egg(Math.cos(turn) * 42 * out, Math.sin(turn) * 42 * out - 10, 84 + up * 38, 12.6, 12.6, 11.4, 2.4); }),
        ], [], (x, y, z) => blend(stone, shade, clamp(0.4 + 0.9 * lumps(x / 22, y / 22, z / 22) + 0.5 * smooth(40, 0, z), 0, 1)));
    });
export const temple = (place: Place): void => {
    const { loose } = place.toys;
    const skin = (colour: string): Skin => ({ kind: "stone", colour: place.tone(colour, 1700) });
    loose.within(placed(moved(960, -2500, place.toys.heightAt(960, -2500) - 14), sized(1.96)), () => {
        for (const [step, wide] of [[0, 560], [1, 530], [2, 500]]) loose.box(skin("#e7dcc6"), 0, 0, step * 13, wide, 260 - step * 20, 16, 3);
        loose.box(skin("#7d86a6"), 0, -40, 36, 420, 120, 190, 4);
        for (const [place2, x] of [-214, -128, -46, 46, 128, 214].entries()) if (place2 !== 4) { loose.post(skin("#f6ecd8"), x, 88, 38, 17, 178, 2, 14); loose.box(skin("#efe3cb"), x, 88, 212, 42, 42, 12, 3); } else loose.post(skin("#f6ecd8"), x, 88, 38, 17, 66, 7, 16);
        loose.box(skin("#efe3cb"), -44, 70, 222, 420, 110, 26, 3);
        loose.within(placed(moved(-60, 70, 248), spun(-Math.PI / 2, 0)), () => loose.slab(skin("#f1e6d0"), [[[-222, 0], [0, -84], [150, -26], [138, -12], [160, 0]]], -52, 104, 4));
    });
};

const flute: Tone = (x, row, noise) => blend(blend(colourOf("#f6ecd9"), colourOf("#d9c8a8"), clamp(0.36 + noise * 0.7, 0, 1)), colourOf("#86a07c"), 0.55 * smooth(860, 1010, row + noise * 60));
export const marbled = (place: Place, { x, y, width }: Block): void => {
    const { loose } = place.toys;
    const [middle, high] = [x + width / 2, place.front.foot - y];
    const rows = Math.ceil(high / 16);
    const spots = Array.from({ length: rows + 7 }, (_, row) => Array.from({ length: 96 }, (_, side): Vec => {
        const turn = -(side / 96) * whole;
        const cap = Math.min(1, row / 6);
        const z = high - Math.max(0, row - 6) * 16 - 5 * (1 - Math.sqrt(1 - (1 - cap) ** 2 * 0.99)) + (row < 7 ? cap * 9 * lumps(Math.cos(turn) * 2 + x, Math.sin(turn) * 2, 1) - 6 : 0);
        const joint = 1 - 0.035 * smooth(5, 0, Math.abs((((z % 118) + 118) % 118) - 59));
        const reach = (width / 2) * (row < 6 ? Math.sin((cap * Math.PI) / 2) : 1) * (0.965 + 0.035 * (Math.abs(Math.cos(turn * 8)) * 2 - 1)) * joint;
        return [middle + Math.cos(turn) * reach, Math.sin(turn) * reach, z];
    }));
    woven(loose, { kind: "stone", colour: "#ffffff" }, spots, ([atX, atY, z]) => flute(atX, place.front.foot - z, lumps(atX / 24 + x, atY / 24, z / 40)), true);
};

export const smoker = (place: Place, solid: Block, away: number, seed: number): void => {
    const { loose } = place.toys;
    const [ash, crust, sulphur, ember] = ["#4d4058", "#7a5a62", "#d8a04c", "#ff6a35"].map(colourOf);
    const { x, y, width } = solid;
    behind(place, away, () => {
        pillar(place, solid, (atX, row, noise) => {
            const rim = smooth(y + 46, y + 4, row + noise * 26);
            const vein = smooth(0.045, 0, Math.abs(lumps(atX / 30 + seed, row / 70, seed + 2))) * smooth(y + 330, y + 40, row);
            return hazed(place, blend(blend(blend(ash, crust, clamp(0.4 + noise, 0, 1)), sulphur, 0.75 * smooth(0.14, 0.34, noise + 0.1 * Math.sin(row / 30))), ember, clamp(rim * 0.75 + vein * 0.8, 0, 1)), away);
        }, { deep: 0.46, round: 13, rough: 1.5, square: 1, seed });
        loose.lathe({ kind: "glow", colour: place.tone("#ff8a3d", away), glow: 0.5 }, x + width / 2, 0, place.front.foot - y - 9, eased([[0, 8], [width * 0.26, 9], [width * 0.33, 11], [width * 0.3, 4]], 2), 26);
        shine(place, [x + width / 2, width * 0.7, place.front.foot - y + 26], 190, "#ff6a35", 1.5);
    });
};
export const barnacled = (place: Place, solid: Block, away: number, seed: number): void => behind(place, away, () => {
    const [wood, dark, weed, shell] = ["#c29361", "#8c6440", "#93a84c", "#6d6f7a"].map(colourOf);
    const { x, y, width, height } = solid;
    pillar(place, solid, (atX, row, noise) => {
        const wet = smooth(320, 460, row + noise * 90);
        return hazed(place, blend(blend(blend(wood, dark, clamp(0.4 + 1.3 * lumps(atX / 11 + seed, row / 260, seed) + noise * 0.3, 0, 1)), weed, 0.6 * smooth(130, 240, row + noise * 70) * (1 - wet)), shell, wet * 0.45), away * 2.2);
    }, { kind: "wood", along: 2, deep: 0.5, round: 7, square: 1, seed, end: height < 900 && !y ? 34 : 0, uneven: 0.02, glow: away ? 0.13 : 0 });
    const { loose } = place.toys;
    for (const row of [118, 126, 134]) loose.within(placed(moved(x + width / 2, 0, place.front.foot - row), spun(0.1 * (row % 5) - 0.1, 1), sized(1, 1.5, 1)), () => loose.lathe({ kind: "cloth", colour: place.tone("#d9bf8a", away) }, 0, 0, 0, eased([[width * 0.44, -4], [width * 0.53, 0], [width * 0.44, 4]], 2), 22));
});
export const tyre = (): Mould => model("sea tyre", (mould) => mould.tube({ kind: "clay", colour: "#4a474c" }, Array.from({ length: 29 }, (_, step): Vec => [Math.cos((step / 28) * whole) * 26, Math.sin((step / 28) * whole) * 26, 0]), 9, 12));
export const shipWheel = (): Mould =>
    model("sea ship wheel", (mould) => {
        mould.tube(plank, Array.from({ length: 25 }, (_, step): Vec => [Math.cos((step / 24) * whole) * 27, 0, Math.sin((step / 24) * whole) * 27]), 4.4, 9);
        for (let spoke = 0; spoke < 8; spoke++) mould.tube(timber, [0, 13, 27, 40].map((far): Vec => [Math.cos((spoke / 8) * whole) * far, 0, Math.sin((spoke / 8) * whole) * far]), (share) => (share > 0.8 ? 3.4 : 2.4), 7);
        mould.ball(brass, 0, 3, 0, 8, 5, 8);
    });
export const hullFromBelow = (place: Place, x: number, away: number, colour: string, turn: number): void => {
    const { loose } = place.toys;
    const [paint, seam, keel] = [colour, toned(colour, "#3a1c1c", 0.24), "#7d4a35"].map(colourOf);
    loose.within(placed(moved(x, -away, place.front.foot + 4), spun(turn)), () => woven(loose, { kind: "painted", colour: "#ffffff" }, Array.from({ length: 13 }, (_, row) => Array.from({ length: 33 }, (_, step): Vec => {
        const [u, v] = [step / 32, (row / 12 - 0.5) * 2];
        const half = 74 * Math.sin(Math.min(1, u * 1.35 + 0.18) * Math.PI * 0.5) * Math.max(0.03, 1 - Math.max(0, (u - 0.6) / 0.4) ** 2);
        return [(u - 0.5) * 420, v * half, -72 * Math.max(0, 1 - Math.abs(v) ** 2.2) * Math.min(1, half / 60)];
    })), (_, step, row) => hazed(place, row === 6 ? keel : step % 7 ? paint : seam, away)));
};

const legOf = (kind: number): Wanted => flatToy(`sea leg ${kind}`, [70, 190, -62], (mould) => {
    const [cloth, sock, shoe] = [["#4c74b8", "#fff3dc", "#e2574c"], ["#e39a3c", "#f7c9b0", "#43a08a"]][kind];
    mould.tube({ kind: "cloth", colour: cloth }, [[0, -20, 0], [0, 24, 0], [1, 52, 0]], (share) => 16 - share * 1.4, 14);
    mould.tube({ kind: "clay", colour: "#e8b48c" }, [[1, 46, 0], [2, 84, 0]], 9.4, 12);
    mould.tube({ kind: "cloth", colour: sock }, [[2, 82, 0], [2, 108, 0]], 10.4, 12);
    mould.ball({ kind: "enamel", colour: shoe }, 9, 119, 2, 21, 11.4, 12);
    mould.ball({ kind: "enamel", colour: "#fff8ea" }, 9, 127, 2, 22, 5, 12.4);
});
export const legToys = (): Wanted[] => [0, 1].map(legOf);
export const drawLegs = (context: CanvasRenderingContext2D, x: number, y: number, now: number): void => {
    for (const [kind, away] of [[0, 0], [1, 118]]) for (const side of [0, 1]) limb(context, legOf(kind), x + away + side * 34, y, { turn: 0.2 * Math.sin(now / 760 + side * 1.9 + kind * 2.4) - 0.04, wide: 0.86, tall: 0.86 });
};

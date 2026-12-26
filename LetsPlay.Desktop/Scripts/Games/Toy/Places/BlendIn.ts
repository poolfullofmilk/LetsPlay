import { pigeon } from "../Beasts.ts";
import type { Diorama } from "../Diorama.ts";
import { person } from "../Folk.ts";
import type { Look } from "../Folk.ts";
import { showToy, standing } from "../Front.ts";
import { chair, instrument, paving, stool, table } from "../Indoors.ts";
import { curve, model } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { black, first, footbridge, longBoat, second, softly } from "../Outdoors.ts";
import { archway, brass, drawPuddle, facade, formed, lit, luck, whole } from "../Props.ts";
import type { Glint } from "../Props.ts";
import { blend, colourOf } from "../Isle.ts";
import type { Mood } from "../Stage.ts";
import { drawToy, drawToyLayer, inMood, keepToys } from "../Toys.ts";
import { drawGlow } from "../../Theme.ts";
import type { Build, Wanted } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
const evening: Partial<Mood> = { tint: [0.66, 0.68, 0.9], dome: [0.32, 0.34, 0.46], front: 1.9, contrast: 1.12, richness: 1.14, pool: [960, 555, 1300, 0.26] };
const jewels = ["#a8324a", "#2f8f8a", "#d39a3a", "#6a4a9c", "#cfc3b4", "#3d5fa8", "#b8603a"];
const marble: Skin = { kind: "stone", colour: "#a29c9e" };
const wallAt = 84;
const room = [64, 114, 1856, 996] as const;
const stone = (colour: string): Skin => ({ kind: "stone", colour });
const circle = (reach: number, sides = 120): Flat[] => Array.from({ length: sides }, (_, side) => [Math.cos((side / sides) * whole) * reach, Math.sin((side / sides) * whole) * reach]);
const starred = (points: number, out: number, inner: number): Flat[] => Array.from({ length: points * 2 }, (_, at) => [Math.sin((at / points) * Math.PI) * (at % 2 ? inner : out), -Math.cos((at / points) * Math.PI) * (at % 2 ? inner : out)]);
const lancet = (wide: number, high: number): Flat[] => {
    const side = Array.from({ length: 8 }, (_, step): Flat => [(wide / 2) * (1 - (step / 7) ** 2), wide * 0.8 - high - (wide * 0.8 * step) / 7]);
    return [[-wide / 2, 0], ...side.map(([x, y]): Flat => [-x, y]), ...side.slice(0, -1).reverse(), [wide / 2, 0]];
};
const framed = (grown: number, round: number): Flat[] => {
    const [left, top, right, bottom] = [room[0] - grown, room[1] - grown, room[2] + grown, room[3] + grown];
    return softly([[left, 500], [left, top], [right, top], [right, bottom], [left, bottom], [left, 500]], [0, round, round, round, round, 0]).map(([x, y]): Flat => [x, y]);
};

const lamp = (x: number, y: number): Glint[] => [[x, y, 24, 34, "#ff8f4a"], [x, y, 6, 40, "#ffe0b0"]];
const puddles: readonly (readonly [x: number, y: number, wide: number, high: number, seed: number, glints: readonly Glint[]])[] = [
    [498, 322, 116, 58, 2, [[50, 14, 60, 16, "#b9a5cc"], ...lamp(-42, -12)]],
    [1322, 436, 98, 54, 5, [[-26, 14, 60, 14, "#b9a5cc"], [30, -8, 26, 26, "#dfe4ff"]]],
    [782, 886, 128, 56, 9, [[-50, 4, 70, 14, "#b9a5cc"], ...lamp(34, -14), ...lamp(70, -4)]],
    [1590, 838, 92, 52, 4, [[-24, 16, 50, 12, "#b9a5cc"], ...lamp(26, -8)]],
    [256, 742, 80, 48, 7, [[20, 14, 40, 10, "#b9a5cc"], ...lamp(-22, -6)]],
];

const layGround = (toys: Diorama) => {
    const { loose } = toys;
    loose.box(stone("#3f424f"), 960, 555, -5, 1800, 900, 4, 0.4);
    const arc = (turn: number, half: number, reach: number) => [-1, -0.34, 0.34, 1].map((side): Flat => [Math.cos(turn + side * half) * reach, Math.sin(turn + side * half) * reach]);
    const isFar = (turn: number, reach: number) => Math.abs(Math.cos(turn) * reach) > 930 || Math.abs(Math.sin(turn) * reach) > 470;
    loose.within(moved(960, 555), () => {
        for (let ring = 0, inner = 92; inner < 1040; ring++, inner += ring % 4 ? 43 : 54) {
            const outer = inner + 41;
            const count = Math.round(((inner + 20) * whole) / 78);
            for (let place = 0; place < count; place++) {
                const turn = ((place + (ring % 2) / 2) / count) * whole;
                if (isFar(turn, inner)) continue;
                loose.slab(stone(["#5f6373", "#595d6e", "#656978", "#5d6071"][Math.floor(luck(ring + 3, place) * 3.99)]), [[...arc(turn, Math.PI / count - 1.1 / inner, inner), ...arc(turn, Math.PI / count - 1.1 / outer, outer).reverse()]], -3, 3 + 0.25 * luck(ring, place + 5), 1, 2, false);
            }
            if (ring % 4 || inner > 900) continue;
            const strips = Math.max(24, Math.round((inner * whole) / 118));
            for (let place = 0; place < strips; place++) {
                const turn = ((place + 0.5) / strips) * whole;
                loose.slab(marble, [[...arc(turn, Math.PI / strips - 0.5 / inner, inner - 10.4), ...arc(turn, Math.PI / strips - 0.5 / inner, inner - 3.6).reverse()]], -3, 3.2, 0.7, 2, false);
            }
        }
        loose.slab(stone("#4b4e60"), [circle(79)], -3, 3, 0.8);
        loose.slab(marble, [starred(8, 74, 30)], -0.6, 0.9 + 0.2, 0.4);
        loose.slab(stone("#6b5470"), [starred(8, 50, 21)], 0.2, 0.7, 0.3);
        loose.slab(marble, [circle(13, 40)], 0.6, 0.8, 0.3);
    });
    loose.slab(marble, [framed(5, 22), framed(-3, 16)], -3, 8, 2);
    const laying = { tones: ["#726c74", "#6b666f", "#7a737a", "#665f6a"], grout: "#4a4650", size: 27, z: 3 };
    paving(toys, "flags", [62, 60, 1930, room[1] - 5], { ...laying, seed: 3 });
    paving(toys, "flags", [room[2] + 5, room[1] - 5, 1930, 1090], { ...laying, seed: 5 });
    paving(toys, "flags", [62, room[3] + 5, room[2] + 5, 1090], { ...laying, seed: 8 });
    for (let y = 92, place = 0; y < 1090; place++) {
        const long = 34 + 34 * luck(5, place);
        loose.box(stone(["#96909a", "#8c8692", "#a0999f"][place % 3]), 51, y + long / 2, -6, 17, long - 1.6, 16 + 0.6 * luck(6, place), 2.4);
        y += long;
    }
    const lagoon = [colourOf("#24416a"), colourOf("#2f5480"), colourOf("#1d3358")];
    formed(loose, "sea", 5, 60, (across, down) => [-60 + across * 108, 60 + down * 1050, 4], (across, down) => blend(blend(lagoon[0], lagoon[2], 1 - across), lagoon[1], Math.max(0, lumps(across * 2, down * 14, 3) * 1.6)), false);
};

const lanterns = [[53, 318, 0.84, 1.42], [53, 566, 0.8, 1.72], [53, 846, 0.86, 1.42], [1886, 378, 0.84, 0.3], [1888, 664, 0.8, 0.1], [1884, 980, 0.86, -0.2], [246, 105, 0.76, 0.1], [884, 105, 0.8, -0.1], [1146, 105, 0.76, 0.12], [1740, 105, 0.8, -0.1]] as const;
const lantern = (): Mould => model("blend lantern", (mould) => {
    const iron: Skin = { kind: "enamel", colour: "#2f3a3c" };
    mould.lathe(iron, 0, 0, 0, eased([[7, 0], [7, 4], [3.4, 7], [2, 14], [1.7, 62], [3, 65], [1.4, 68], [0, 92]], [0, 1.4, 2, 2, 1, 1, 1, 0]), 16);
    for (const [turn, out, up] of [[0, 0, 88], [0, 19, 66], [Math.PI, 19, 66]] as const) mould.within(placed(spun(turn), moved(out, 0, up)), () => {
        if (out) mould.tube(iron, curve([-19, 0, -10], [-4, 0, -18], [0, 0, -9], 7), 1.2, 7);
        mould.lathe(lit("#ffb184", 0.85), 0, 0, -9, eased([[3, 0], [9, 7], [9, 12], [4, 17], [0, 17]], [0, 4, 4, 1, 0]), 16);
        mould.lathe(iron, 0, 0, 7.4, eased([[4.6, 0], [4.2, 1.4], [1.4, 4], [1.2, 6], [0, 7]], [0, 0.6, 1, 1, 0]), 10);
        mould.lathe(iron, 0, 0, -10, eased([[0, 0], [4, 1], [4, 2.6], [0, 2.6]], [0, 0.6, 0.6, 0]), 8);
    });
});

const palace = ({ loose }: Diorama, from: number, count: number, wide: number, isPointed: boolean, [wall, trim, upper]: readonly string[]) => facade(loose, from, wallAt, 3, () => {
    const opening = isPointed ? lancet : archway;
    const long = count * wide;
    loose.box({ kind: "clay", colour: upper }, long / 2, -118, -20, long, 128, 17, 0.8);
    for (let place = 0; place < count; place++) loose.within(moved((place + 0.5) * wide, 0), () => {
        const [seed, isLit] = [luck(from, place), luck(from + 3, place) < 0.78];
        loose.slab(stone(wall), [[[-wide / 2, 0], [-wide / 2, -54], [wide / 2, -54], [wide / 2, 0]], opening(wide - 15, 47)], -12, 13, 1.4);
        loose.box(isLit ? lit(["#f0a04e", "#f3b264", "#e58f49"][Math.floor(seed * 3)], 0.34) : lit("#4b5a94", 0.12), 0, -26, -24, wide, 54, 4, 0.4);
        if (isLit) loose.box(lit("#8f5a3c", 0.1), 0, -4, -24, wide - 15, 1, 22, 0.2);
        loose.box({ kind: "wood", colour: "#4a2f35" }, (seed - 0.5) * 9, -8, -18, wide * 0.52, 16, 7, 1.4);
        for (let ware = 0; ware < 4; ware++) loose.ball({ kind: "enamel", colour: jewels[Math.floor(luck(place + from, ware) * 6.9)] }, (seed - 0.5) * 9 + (ware - 1.5) * wide * 0.12, -18, -13, 2.8, 2.8 + 2 * luck(ware, place), 2.8);
        for (const side of [-0.24, 0.24]) {
            loose.slab(stone(trim), [opening(wide * 0.36 + 5, 34).map(([x, y]): Flat => [side * wide + x, y - 60])], -4, 4, 1);
            loose.slab(luck(place + side, from) < 0.7 ? lit("#f6b96a", 0.4) : lit("#56659c", 0.14), [opening(wide * 0.36, 30).map(([x, y]): Flat => [side * wide + x, y - 60])], -3, 4, 0.4);
        }
        loose.within(placed(moved(-wide / 2, 0, 3), spun(Math.PI / 2, 0)), () => loose.lathe(stone(trim), 0, 0, 0, eased([[6, 0], [6, 4], [3.9, 6], [3.5, 36], [6.4, 42], [6.4, 47], [0, 47]], [0, 1, 1.6, 2, 1, 0.6, 0]), 16));
    });
    for (const [up, high, out] of [[54, 5, 8], [97, 4, 6]]) loose.box(stone(trim), long / 2, -up - high / 2, -4, long + 4, high, out + 4, 1.4);
});
const clockTower = ({ loose }: Diorama, x: number) => facade(loose, x, wallAt + 4, 3, () => {
    loose.slab(stone("#a08c98"), [[[-54, 0], [-54, -170], [54, -170], [54, 0]], archway(46, 48)], -20, 22, 1.8);
    loose.box(lit("#f0a04e", 0.3), 0, -24, -26, 60, 54, 4, 0.4);
    for (const side of [-1, 1]) loose.box(marble, side * 45, -60, 0, 12, 124, 6, 1.6);
    loose.slab({ kind: "enamel", colour: "#24407c" }, [circle(27, 60).map(([a, b]): Flat => [a, b - 84])], 1, 4, 1);
    loose.slab({ kind: "metal", colour: "#d9a94e" }, [circle(30, 60).map(([a, b]): Flat => [a, b - 84]), circle(26, 60).map(([a, b]): Flat => [a, b - 84])], 1, 6, 1.4);
    for (let hour = 0; hour < 12; hour++) loose.ball(brass, Math.sin((hour / 12) * whole) * 21, -84 - Math.cos((hour / 12) * whole) * 21, 5, 2, 2, 1.4);
    for (const [turn, long] of [[0.6, 18], [2.5, 13]]) loose.within(placed(moved(0, -84, 5.4), spun(turn)), () => loose.box(brass, 0, -long / 2, 0, 2.6, long, 1.6, 0.6));
});

const mask = (variant: number): Mould => model(`blend mask ${variant}`, (mould) => facade(mould, 0, 0, 0, () => {
    const isHalf = variant === 1;
    mould.ball(first, 0, isHalf ? -1 : 0, 0, 6, isHalf ? 4.2 : 7.4, 3.4);
    for (const side of [-1, 1]) mould.within(placed(moved(side * 2.5, -1.6, 2.9), spun(side * 0.2)), () => mould.ball(black, 0, 0, 0, 1.6, 1, 0.8));
    if (variant !== 1) mould.ball(second, 0, 4, 2.8, 2, 0.9, 0.7);
    if (variant === 0) mould.tube(first, [[-5, -3.6, 2], [0, -4.6, 3.8], [5, -3.6, 2]], 1, 6);
    if (variant === 1) for (const [turn, long] of [[-0.6, 9], [-0.1, 12], [0.45, 9]]) mould.within(placed(moved(0, -4, 1), spun(turn)), () => mould.ball(second, 0, -long / 2, 0, 2, long / 2, 0.9));
    if (variant === 2) mould.tube(first, [[0, 0.4, 2], [0, 2.4, 6], [0, 6.6, 9]], (share) => 2.2 - 1.6 * share, 8);
    if (variant === 3) for (const turn of [-0.95, 0, 0.95]) mould.within(placed(moved(0, -3, 0), spun(turn)), () => { mould.tube(turn ? second : first, [[0, -2, 0], [0, -7, 1], [turn * 2, -10, 1.4]], (share) => 3 - 2.4 * share, 7); mould.ball(brass, turn * 2, -11, 1.6, 1.4); });
    if (variant === 4) mould.slab({ kind: "metal", colour: "#e0ac48" }, [starred(11, 11, 6.6)], -1, 1.8, 0.6);
    if (variant === 5) for (const side of [-1, 1]) mould.within(placed(moved(side * 3.8, -6.4, 0.6), spun(side * 0.3)), () => mould.slab(first, [[[-2.6, 2], [0, -4.6], [2.6, 2]]], -0.6, 1.8, 0.7));
}));
const layMasks = (toys: Diorama) => {
    const { loose } = toys;
    const [left, wide] = [356, 282];
    const wood: Skin = { kind: "wood", colour: "#5d3a30" };
    loose.box({ kind: "felt", colour: "#4b2438" }, left + wide / 2, 95, 3, wide, 5, 92, 1);
    for (const x of [left - 2, left + wide / 2, left + wide + 2]) loose.box(wood, x, 97, 2, 6, 9, 98, 1.6);
    loose.box(wood, left + wide / 2, 97, 95, wide + 14, 10, 6, 1.8);
    for (let hung = 0; hung < 100; hung++) {
        const [column, row] = [hung % 17, Math.floor(hung / 17)];
        if (column === 8) continue;
        const look = Math.floor(luck(row + 2, column) * 6 + (row + column * 2) * 1.7) % 6;
        const tone = (hung * 3 + row) % 7;
        toys.put(mask(look), left + 12 + column * 16.1 + (luck(row, column) - 0.5) * 3, 98.4, { z: 13 + row * 14.6 + (luck(column, row) - 0.5) * 2, tint: jewels[tone], other: jewels[(tone + 2 + (hung % 3)) % 7], size: 0.92 + 0.16 * luck(column + 9, row) });
    }
    for (const x of [left - 14, left + wide + 14]) toys.light([x, 132, 50], 210, "#ffb878", 1.7);
};

const plume = (mould: Mould, [x, y, z]: Vec, turn: number, long: number, tone: string): void => mould.within(placed(moved(x, y, z), spun(turn)), () => mould.sheet({ kind: "foliage", colour: tone }, 12, 7, (along, across) => [long * 0.5 * along ** 1.8, (across - 0.5) * (4 + 11 * Math.sin(Math.PI * along ** 0.8)), long * along * (1 - 0.32 * along ** 2) - Math.abs(across - 0.5) * 5]));
const feathers = (variant: number): Mould => model(`blend feathers ${variant}`, (mould) => {
    mould.lathe(first, 0, 0, 0, eased([[0, 0], [5, 0], [8, 9], [4.4, 18], [6, 22], [4, 22], [0, 16]], [0, 1, 4, 2, 1, 1, 0]), 20);
    for (let place = 0; place < 9; place++) plume(mould, [0, 0, 18], place * 2.4 + variant, 34 + 12 * luck(variant, place), jewels[[0, 2, 0, 1, 3, 1, 2, 3, 4][(place + variant * 3) % 9]]);
});
const tricorn = (mould: Mould, z: number, felt: string, trim: string, band = trim): void => {
    const reachAt = (turn: number) => 10.6 + 2.7 * Math.cos(3 * (turn - Math.PI / 2));
    const upAt = (turn: number) => 1.2 - Math.cos(3 * (turn - Math.PI / 2));
    const tone = colourOf(felt);
    formed(mould, "felt", 54, 8, (around, down) => { const [turn, out] = [-around * whole, 4 + down * (reachAt(-around * whole) - 4)]; return [Math.cos(turn) * out, Math.sin(turn) * out, z + upAt(turn) * down ** 2]; }, () => tone);
    mould.lathe({ kind: "felt", colour: felt }, 0, 0, z - 1, eased([[5.6, 0], [5.3, 4], [3.4, 5.6], [0, 6]], [0, 2, 2, 0]), 26);
    mould.lathe({ kind: "cloth", colour: band }, 0, 0, z, eased([[5.2, 0], [6.1, 0.2], [5.9, 1.4], [5, 1.6]], 0.4), 26);
    mould.tube({ kind: "cloth", colour: trim }, Array.from({ length: 43 }, (_, step): Vec => { const turn = (step / 42) * whole; return [Math.cos(turn) * reachAt(turn), Math.sin(turn) * reachAt(turn), z + upAt(turn)]; }), 0.8, 6);
};
const hatStand = (variant: number): Mould => model(`blend hat ${variant}`, (mould) => { mould.lathe(brass, 0, 0, 0, eased([[0, 0], [4, 0], [1, 2], [1, 12], [0, 12]], [0, 0.6, 1, 0, 0]), 12); tricorn(mould, 12, ["#3a3346", "#7a2f42", "#2c5a62"][variant], "#d6a94e"); });
const layFeathers = (toys: Diorama, x: number) => {
    toys.loose.box({ kind: "cloth", colour: "#5b3a78" }, x, 96, 2, 122, 19, 21, 2.4);
    toys.loose.box({ kind: "cloth", colour: "#d6a94e" }, x, 96.6, 16, 123, 19.4, 3, 1);
    for (const [variant, along, size] of [[0, -46, 1], [1, 0, 1.12], [2, 40, 0.94]] as const) toys.put(feathers(variant), x + along, 91, { z: 22, size, tint: ["#cfc3b4", "#2f8f8a", "#a8324a"][variant] });
    for (const [variant, along] of [[1, -24], [0, 19], [2, 55]] as const) toys.put(hatStand(variant), x + along, 99, { z: 22, size: 0.94 });
};

const poles = [["#8f2f40", "#cbbfb4"], ["#28647a", "#cbbfb4"], ["#33427c", "#d6a94e"]];
const pole = (variant: number): Mould => model(`blend pole ${variant}`, (mould) => {
    const [dark, pale] = poles[variant].map(colourOf);
    const high = 66 + variant * 9;
    formed(mould, "enamel", 20, 90, (around, down) => { const turn = around * whole; return [Math.cos(turn) * 3, Math.sin(turn) * 3, high * (1 - down)]; }, (around, down) => ((around + down * 5) % 1 < 0.5 ? dark : pale));
    mould.lathe(brass, 0, 0, high - 1, eased([[3.8, 0], [3.8, 3], [1.4, 4], [3.2, 8], [0, 11]], [0, 1, 1, 2, 0]), 16);
});

const cloaked = (mould: Mould, from: number, high: number, wide: number, tone: string, hem: string): void => {
    const [bright, trim] = [colourOf(tone), colourOf(hem)];
    formed(mould, "cloth", 48, 16, (around, down) => { const turn = around * whole; const out = wide * (0.3 + 0.7 * down ** 1.3 + 0.1 * down * Math.sin(turn * 9)); return [Math.cos(turn) * out, Math.sin(turn) * out * 0.85, from + high * (1 - down) + 0.03 * high * down * Math.sin(turn * 3)]; }, (around, down) => (down > 0.92 ? trim : blend(bright, [0, 0, 0], 0.22 + 0.22 * Math.sin(around * whole * 9))));
};
const ivory: Skin = { kind: "enamel", colour: "#d8cdbb" };
const dresses = [["#a03a5c", "#d6a94e", "#cbbfae"], ["#4a5a9c", "#cbbfae", "#8f2f40"], ["#2f8078", "#d6a94e", "#a55f3d"], ["#7a4a94", "#d6a94e", "#2f8f8a"], ["#b0743a", "#7a2438", "#33293d"], ["#5a4a6c", "#a8324a", "#d39a3a"]] as const;
const guest = (variant: number): Mould => model(`blend guest ${variant}`, (mould) => {
    const [cloak, trim, top] = dresses[variant];
    const isLady = variant % 2 === 0;
    cloaked(mould, 0, 34, isLady ? 16 : 12, cloak, trim);
    mould.lathe({ kind: "cloth", colour: trim }, 0, 0, 30, eased([[6, 0], [7.4, 1.4], [4, 4], [0, 4]], [0, 1, 1, 0]), 20);
    mould.ball({ kind: "clay", colour: "#d9a684" }, 0, 0, 40, 6.4, 6, 6.8);
    mould.ball(ivory, 0, 2.6, isLady ? 41.6 : 40, 5.4, 4.2, isLady ? 3 : 5.4);
    for (const side of [-1, 1]) mould.ball(black, side * 2.4, 6.3, 41.4, 1.3, 0.9, 1);
    if (isLady) {
        for (const [y, z, reach] of [[-1.4, 44, 7], [-1, 50, 5.6], [-0.4, 55, 3.8]]) mould.ball({ kind: "clay", colour: top }, 0, y, z, reach, reach, reach * 0.8);
        for (const turn of [0.9, 1.7, 2.5]) plume(mould, [0, -2, 53], turn, 17, trim);
    } else {
        tricorn(mould, 44, top, trim);
        plume(mould, [-6, 0, 46], 2.8, 19, dresses[(variant + 2) % 6][0]);
    }
});
const guests = [[94, 98, 1, 0.4], [124, 100, 0, -0.4], [320, 101, 3, 0.2], [662, 100, 5, 0.3], [742, 101, 2, 0.6], [770, 98, 1, -0.5], [1010, 100, 4, 0.2], [1214, 100, 3, 0.4], [1410, 100, 0, 0.5], [1572, 101, 5, -0.4], [1650, 100, 4, 0.5], [1677, 98, 3, -0.5], [1846, 100, 2, -0.3]] as const;
const layPeople = (toys: Diorama) => {
    for (const [place, [x, y, look, turn]] of guests.entries()) toys.put(guest(look), x, y, { size: 0.94 + 0.1 * luck(2, place), z: 4, turn });
    const dark: Look = { shirt: "#5a5378", trousers: "#453f5c", shoes: "#2f2a3a" };
    toys.put(person({ ...dark, arms: "reach", head: "short", hair: "#4a3229" }), 1893, 446, { size: 1.12, z: 4, turn: 0.35 });
    toys.put(instrument(2), 1890, 453, { size: 0.36, z: 37, turn: 0.5, leaning: -1.15 });
    toys.put(stool(0), 1894, 520, { size: 0.95, z: 4, tint: "#6d4426" });
    toys.put(person({ ...dark, shirt: "#6a2f42", legs: "sit", arms: "reach", head: "bun", hair: "#a55f3d" }), 1894, 520, { size: 1.12, z: 4 });
    toys.put(instrument(2), 1892, 537, { size: 0.86, z: 4, leaning: 0.12 });
    toys.put(person({ ...dark, build: 2, arms: "reach", head: "short", hair: "#33291f", beard: "full" }), 1896, 598, { size: 1.14, z: 4, turn: -0.2 });
    toys.put(instrument(2), 1882, 610, { size: 1.2, z: 4, leaning: -0.1, tint: "#7a3f24" });
    for (const [place, [x, y, look]] of ([[1892, 196, 2], [1888, 318, 4], [1894, 742, 1]] as const).entries()) {
        toys.put(table(look), x, y, { size: 0.62, z: 4, tint: "#7a4a30", other: ["#8a3a50", "#cfc3b4", "#8a3a50"][place] });
        toys.put(chair((place + 2) % 5), x - 4, y + 30, { size: 0.95, z: 4, turn: Math.PI + 0.3, tint: "#54354a", other: "#d39a3a" });
        toys.loose.ball(lit("#ffb765", 0.7), x, y, 24, 3, 3, 4);
    }
    for (const [x, y, look] of [[1895, 168, 2], [1899, 291, 1], [1897, 714, 5]] as const) toys.put(guest(look), x, y, { z: -9 });
};

const layEdges = (toys: Diorama) => {
    const { loose } = toys;
    toys.put(footbridge(0, 92), 14, 92, { size: 0.94, z: -10, tint: "#8f8b9e" });
    for (const [place, [x, y]] of ([[10, 214], [44, 246], [40, 440], [12, 462], [44, 640], [8, 668], [42, 872], [14, 896], [44, 1010]] as const).entries()) toys.put(pole((place * 2 + (place > 4 ? 1 : 0)) % 3), x, y, { z: -13, size: 0.92 + 0.16 * luck(4, place), leaning: (luck(8, place) - 0.5) * 0.12, turn: place });
    for (const [x, y, size, turn] of lanterns) {
        toys.put(lantern(), x, y, { size, z: 4, turn });
        toys.light([x + (x < 200 ? 22 : x > 1800 ? -14 : 0), y + 10, 46], 270, "#ff9c50", 1.7);
    }
    for (const y of [186, 520, 830]) toys.light([1880, y + 30, 60], 210, "#ffc48c", 2.4);
    for (let x = 80, place = 0; x < 1930; place++) {
        const long = 150 + 70 * luck(9, place);
        loose.box(marble, x, 1042, 3, 15, 13, 31, 2);
        loose.lathe(place % 3 ? stone("#8f8b9e") : { kind: "clay", colour: "#8a4a3c" }, x, 1042, 34, eased([[0, 0], [4, 0], [2.4, 3], [7, 8], [7.6, 12], [0, 12]], [0, 1, 1, 2, 1, 0]), 18);
        loose.box(marble, x + long / 2, 1042, 24, long - 14, 9, 5, 1.6);
        for (let baluster = 1; baluster < long / 13 - 0.6; baluster++) toys.put(post(), x + baluster * 13, 1042, { z: 3 });
        if (place % 3 === 1) { loose.ball(lit("#ffb070", 0.7), x, 1042, 50, 5, 5, 6); toys.light([x, 1014, 40], 190, "#ff9c50", 1.3); }
        x += long;
    }
    for (let bit = 0; bit < 260; bit++) {
        const side = bit % 4;
        const [along, across] = [luck(21, bit), luck(22, bit)];
        const near = 6 + 90 * across ** 2.4;
        const [x, y] = [[70 + along * 1850, 90 + across * 17], [70 + along * 1780, 1004 + across * 30], [1866 + across * 50, 110 + along * 890], bit % 8 === 3 ? [80 + along * 1760, room[1] + near] : [along < 0.5 ? room[0] + near : room[2] - near, 140 + ((along * 2) % 1) * 820]][side];
        loose.within(placed(moved(x, y, side === 3 ? 3.4 : 5.6), spun(bit)), () => loose.box({ kind: "paper", colour: jewels[bit % 7] }, 0, 0, 0, 4.4, 2.6, 0.7, 0.3));
    }
};
const post = (): Mould => model("blend baluster", (mould) => mould.lathe(marble, 0, 0, 0, eased([[3.6, 0], [3.6, 2], [2, 4], [3.6, 10], [1.8, 17], [3.4, 21]], [0, 0.6, 1, 2, 1, 0]), 10));

const square: Build = (toys) => {
    toys.top = 170;
    layGround(toys);
    palace(toys, 58, 5, 58.8, true, ["#a98f98", "#b9a9ac", "#9a6a70"]);
    palace(toys, 640, 10, 60.6, false, ["#8f8a9c", "#a5a0b0", "#77738c"]);
    clockTower(toys, 1300);
    palace(toys, 1354, 4, 56, true, ["#a8745c", "#bba590", "#9a5c48"]);
    palace(toys, 1578, 6, 60, false, ["#8f7a62", "#b0a08a", "#8a7350"]);
    toys.loose.box({ kind: "clay", colour: "#6b4d62" }, 352, 70, 3, 580, 10, 180, 1);
    layMasks(toys);
    layFeathers(toys, 1486);
    layPeople(toys);
    layEdges(toys);
};
export const drawSquare = (context: Paint): boolean => {
    if (!drawToyLayer(context, "blendIn", "square", square, evening)) return false;
    for (const [x, y, wide, high, seed, glints] of puddles) drawPuddle(context, `splash blend ${seed}`, [x, y, wide, high, seed], ["#1d2036", "#66648e", "#454b7a", "#2f3661"], glints);
    return true;
};

export const drawWalker = (context: Paint, x: number, y: number): boolean => drawToy(context, "blend walker", x, y, [44, 44], ({ loose }) => {
    loose.lathe({ kind: "cloth", colour: "#3f445a" }, 0, 0, 0, eased([[17, 0], [17, 1.6], [15.4, 2.4]], [0, 0.6, 0]), 48);
    loose.lathe({ kind: "cloth", colour: "#9ba1b5" }, 0, 0, 0, eased([[16, 1], [15.8, 2.4], [13, 4], [0, 4.4]], [0, 1, 2, 0]), 48);
    loose.within(placed(moved(0, 3.4, 5), sized(1.17, 1.17, 0.7)), () => tricorn(loose, 0, "#6d7492", "#d5d8e2", "#8f96b0"));
});
export const drawPlinth = (context: Paint, x: number, y: number): boolean => drawToy(context, "blend plinth", x, y, [84, 84], ({ loose }) => {
    loose.lathe(stone("#8d8798"), 0, 0, -2, eased([[36, 0], [36, 4], [33, 6.4], [30, 6.4]], [0, 1.4, 1, 0]), 72);
    loose.lathe({ kind: "metal", colour: "#d9a94e" }, 0, 0, -1, eased([[30.6, 4], [30.4, 7.4], [27, 7.4], [26.6, 4]], [0, 1, 1, 0]), 72);
    loose.lathe({ kind: "enamel", colour: "#343a5c" }, 0, 0, 0, eased([[0, 5], [27, 5]], 0), 72);
    loose.slab({ kind: "metal", colour: "#a07c46" }, [starred(5, 20, 9.4), starred(5, 16.4, 7.6)], 4, 1.6, 0.4);
});

const boat = (variant: number): Wanted => ({ key: `blend gondola ${variant}`, box: [70, 250, 0], build: (toys) => toys.put(longBoat(1), 0, 0, { size: 0.86, turn: variant ? Math.PI / 2 : -Math.PI / 2, tint: variant ? "#2f6f7a" : "#a8324a", other: variant ? "#2f6f7a" : "#a8324a" }) });
const candle: Wanted = { key: "blend candle", box: [40, 40], build: ({ loose }) => {
    loose.lathe({ kind: "paper", colour: "#d98a5a" }, 0, 0, 0, eased([[0, 0], [6, 0], [9, 5], [7.6, 5], [0, 2]], [0, 1.4, 0.6, 0.6, 0]), 8);
    loose.lathe(lit("#ffd08a", 0.8), 0, 0, 2, eased([[0, 0], [3, 0], [3, 4], [0, 9]], [0, 0.6, 1.6, 0]), 12);
} };
const stilts: Wanted = { key: "blend stilts", box: [110, 200, 62], floats: true, build: standing((toys) => {
    const { loose } = toys;
    for (const side of [-1, 1]) { loose.tube({ kind: "wood", colour: "#a8743f" }, [[side * 6, 0, 0], [side * 5, 0, 60]], 1.8, 9); loose.ball({ kind: "enamel", colour: "#3a2c3c" }, side * 6, 1, 1, 3.4, 4.4, 2); }
    cloaked(loose, 28, 88, 21, "#8a2a40", "#d6a94e");
    loose.lathe({ kind: "cloth", colour: "#d6a94e" }, 0, 0, 112, eased([[9, 0], [10, 2], [5, 6], [0, 6]], [0, 1.4, 2, 0]), 24);
    loose.ball(ivory, 0, 1, 124, 6, 6, 7.4);
    loose.tube(ivory, curve([0, 6, 124], [0, 13, 124], [0, 17, 118], 6), (share) => 2.4 - 1.9 * share, 9);
    for (const side of [-1, 1]) loose.ball(black, side * 2.6, 6.2, 126, 1.5, 1, 1.5);
    loose.within(placed(moved(0, 0, 121), spun(0.12, 0)), () => tricorn(loose, 8, "#33293d", "#d6a94e"));
    plume(loose, [-6, 0, 130], 2.6, 22, "#2f8f8a");
}, 0.5) };
const birds: readonly (readonly [x: number, y: number, variant: number, way: number])[] = [[1906, 930, 0, -1], [1874, 1006, 2, -1], [420, 1016, 1, 1], [446, 1022, 0, -1], [1180, 1014, 3, 1], [1876, 276, 1, -1]];
const flock = birds.flatMap(([, , variant, way]) => (["stand", "peck"] as const).map((pose): Wanted => ({ key: `blend pigeon ${variant} ${way} ${pose}`, box: [40, 40, 6], build: (toys) => toys.put(pigeon(variant, pose), 0, 0, { size: 0.5, turn: way > 0 ? 0.3 : Math.PI - 0.3 }) })));
const bit = (tone: number): Wanted => ({ key: `blend bit ${tone}`, box: [16, 16], floats: true, build: ({ loose }) => loose.box({ kind: "paper", colour: jewels[tone] }, 0, 0, 0, 7, 4, 0.8, 0.4) });
export const drawSquareLife = (context: Paint, now: number): void => inMood(evening, () => {
    for (let blown = 0; blown < 14; blown++) {
        const share = (now / (19000 + blown * 1300) + blown * 0.381) % 1;
        context.globalAlpha = 0.75 * Math.min(1, 6 * share, 6 * (1 - share));
        showToy(context, bit(blown % 6), 60 + share * 1800, 150 + ((blown * 311) % 800) + Math.sin(now / 900 + blown) * 34, { turn: now / 700 + blown });
    }
    context.globalAlpha = 0.8;
    for (const [x, y, size] of lanterns) drawGlow(context, x, y - 56 * size, 84, "#ff9c50");
    context.globalAlpha = 1;
    for (let drift = 0; drift < 4; drift++) {
        const share = (now / 64000 + drift * 0.27) % 1;
        showToy(context, candle, 26 + 9 * Math.sin(now / 2300 + drift * 2), 120 + share * 1000, { turn: Math.sin(now / 1700 + drift) * 0.2 });
    }
    for (const [variant, [x, y]] of [[23, 344], [27, 770]].entries()) showToy(context, boat(variant), x + 1.4 * Math.sin(now / 1900 + variant * 2), y + 3 * Math.sin(now / 2700 + variant), { turn: 0.022 * Math.sin(now / 1500 + variant * 3) });
    showToy(context, stilts, 1888 + 5 * Math.sin(now / 1500), 900, { turn: 0.045 * Math.sin(now / 750) });
    keepToys(context, flock);
    for (const [at, [x, y]] of birds.entries()) {
        const { key, box, build } = flock[at * 2 + Number(Math.sin(now / 1700 + x) > 0.55 && Math.sin(now / 210) > 0)];
        drawToy(context, key, x, y, box, build);
    }
});

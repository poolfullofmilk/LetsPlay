import type { Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, rgbaOf, spun } from "./Mould.ts";
import type { Build } from "./Toys.ts";

const toneOf = (colour: string, light: number): Vec => {
    const [red, green, blue] = rgbaOf(colour);
    return light > 0 ? [red + (1 - red) * light, green + (1 - green) * light, blue + (1 - blue) * light] : [red * (1 + light), green * (1 + light), blue * (1 + light)];
};
const facet = (mould: Mould, spots: readonly Vec[], tone: Vec): void => {
    const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = spots;
    const [ux, uy, uz, vx, vy, vz] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az];
    const way: Vec = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const out = way[2] < 0 ? -1 : 1;
    mould.dye(tone);
    const corners = spots.map((spot) => mould.corner(...spot, way[0] * out, way[1] * out, way[2] * out));
    for (let place = 2; place < corners.length; place++) mould.face(corners[0], corners[place - 1], corners[place]);
};

export const gemIn = (loose: Mould, colour: string): void => {
    loose.wear({ kind: "glass", colour, glow: 0.05 });
    const table: Vec[] = [[-9, -9.6, 7], [9, -9.6, 7], [11.4, -5.6, 7.6], [-11.4, -5.6, 7.6]];
    const [left, right, foot, cornerLeft, cornerRight] = [[-19, -4.6, 0], [19, -4.6, 0], [0, 18.6, 0], [-11, -14.4, 0], [11, -14.4, 0]] satisfies Vec[];
    facet(loose, table, toneOf(colour, 0.8));
    facet(loose, [cornerLeft, cornerRight, table[1], table[0]], toneOf(colour, 0.5));
    facet(loose, [cornerLeft, table[0], table[3], left], toneOf(colour, 0.34));
    facet(loose, [cornerRight, right, table[2], table[1]], toneOf(colour, -0.12));
    facet(loose, [left, table[3], [-5.6, -3.6, 8.2], foot], toneOf(colour, -0.04));
    facet(loose, [table[3], table[2], [5.6, -3.6, 8.2], [-5.6, -3.6, 8.2]], toneOf(colour, 0.62));
    facet(loose, [[-5.6, -3.6, 8.2], [5.6, -3.6, 8.2], foot], toneOf(colour, 0.2));
    facet(loose, [table[2], right, foot, [5.6, -3.6, 8.2]], toneOf(colour, -0.36));
    loose.tube({ kind: "metal", colour: "#ffe9a8" }, [cornerLeft, cornerRight, right, foot, left, cornerLeft].map(([x, y]): Vec => [x, y, -0.6]), 1.15, 7);
};
export const gem = (colour: string): Build => (toys) => toys.facing(0, 0, 0, () => gemIn(toys.loose, colour));

export const ghostIn = (loose: Mould, mood: "awake" | "asleep" | "hunting"): void => {
    const asleep = mood === "asleep";
    const [sides, rings] = [56, 20];
    const spot = (side: number, ring: number): Vec => {
        const turn = (side / sides) * Math.PI * 2;
        const share = ring / (rings - 1);
        const hem = Math.max(0, 1 - share / 0.45) ** 2;
        const wave = Math.sin(turn * 5 + 0.7);
        const reach = share < 0.55 ? 21.4 + 3.4 * hem * (1 + 0.55 * wave) - 1.4 * share : 20.7 * Math.sqrt(Math.max(0, 1 - ((share - 0.55) / 0.45) ** 2.1));
        return [Math.cos(turn) * reach, 25.5 - share * 54 - hem * 4.2 * wave, Math.sin(turn) * reach * 0.86];
    };
    loose.wear({ kind: "cloth", colour: "#ffffff", glow: 0.05 });
    loose.weave(sides, rings, (side, ring) => {
        const [here, east, west, over, under] = [spot(side, ring), spot(side + 0.5, ring), spot(side - 0.5, ring), spot(side, Math.min(rings - 1.02, ring + 0.5)), spot(side, Math.max(0, ring - 0.5))];
        const [ax, ay, az, bx, by, bz] = [east[0] - west[0], east[1] - west[1], east[2] - west[2], over[0] - under[0], over[1] - under[1], over[2] - under[2]];
        const isTop = ring === rings - 1;
        loose.dye(blendTo([0.97, 0.98, 1], [0.72, 0.78, 0.97], Math.max(0, 1 - (ring / (rings - 1)) * 1.7)));
        loose.corner(...here, isTop ? 0 : az * by - ay * bz, isTop ? -1 : ax * bz - az * bx, isTop ? 0 : ay * bx - ax * by);
    }, true);
    for (const side of [-1, 1]) {
        loose.within(placed(moved(side * 20.4, 1, 5), spun(side * 0.7)), () => loose.ball({ kind: "cloth", colour: "#ffffff", glow: 0.05 }, 0, 0, 0, 7.6, 5, 5));
        if (asleep) loose.tube({ kind: "enamel", colour: "#1d1a2a" }, Array.from({ length: 9 }, (_, step): Vec => [side * 7.8 + (step - 4) * 1.15, -4.6 - ((step - 4) / 4) ** 2 * 3, 18.4 - Math.abs(step - 4) * 0.2]), 1.15, 8);
        else {
            loose.ball(mood === "hunting" ? { kind: "enamel", colour: "#ff2338", glow: 0.3 } : { kind: "enamel", colour: "#1d1a2a" }, side * 7.6, -7, 17, 4.3, 6, 2.6);
            loose.ball({ kind: "enamel", colour: "#ffffff", glow: 0.3 }, side * 7.6 - 1.3, -9.4, 19.4, 1.4, 1.5, 0.6);
        }
        loose.ball({ kind: "clay", colour: "#ffb3c6" }, side * 13.4, 0.4, 13.2, 3.4, 2, 1.4);
    }
    loose.ball({ kind: "enamel", colour: "#3a2436" }, 0, 3.6, 17.6, asleep ? 2 : 3.6, asleep ? 1.8 : 4.4, 1.6);
    if (!asleep) return loose.ball({ kind: "enamel", colour: "#ff7d9c" }, 0, 5.8, 18.4, 2.2, 2, 1.1);
    loose.tube({ kind: "felt", colour: "#4c74dc" }, Array.from({ length: 15 }, (_, step): Vec => [26 * (step / 14) ** 1.5, -17 - 34 * (step / 14) + 29 * (step / 14) ** 2.4, 1 + 11 * (step / 14)]), (share) => 17.4 * (1 - share) ** 0.8 + 1.6, 28);
    loose.tube({ kind: "cotton", colour: "#ffffff" }, Array.from({ length: 25 }, (_, step): Vec => [Math.cos((step / 24) * Math.PI * 2) * 17.4, -17.5 + Math.sin((step / 24) * Math.PI * 2) * 3.4, 1 + Math.sin((step / 24) * Math.PI * 2) * 15]), 3.1, 10);
    loose.ball({ kind: "cotton", colour: "#ffffff" }, 25, -20, 13, 4.6);
};
export const ghost = (mood: "awake" | "asleep" | "hunting"): Build => (toys) => toys.facing(0, 0, 0, () => ghostIn(toys.loose, mood));
const blendTo = (one: Vec, other: Vec, share: number): Vec => [one[0] + (other[0] - one[0]) * share, one[1] + (other[1] - one[1]) * share, one[2] + (other[2] - one[2]) * share];

export const gold: Build = (toys) => {
    const coin: Skin = { kind: "metal", colour: "#ffc83a" };
    for (const [x, y, z, lean, turn] of [[-10, 4, 0, 0.1, 0], [9, 5, 0, -0.12, 1], [0, 8.6, 0, 0.06, 2], [-5, -3, 0.6, 0.14, 3], [7, -4, 0.4, -0.1, 4], [-3.4, 3.4, 4.6, 0.2, 5], [5.4, 2, 4.4, -0.24, 6], [0.6, -2, 8.4, 0.16, 7]] as const)
        toys.loose.within(placed(moved(x, y, z), spun(lean, 1), spun(turn)), () => {
            toys.loose.lathe(coin, 0, 0, 0, eased([[0, 0], [8.4, 0], [8.4, 3.4], [6.6, 3.4], [6, 2.7], [0, 2.7]], [0, 0.8, 0.8, 0.5, 0.4, 0]), 28);
            toys.loose.slab({ kind: "metal", colour: "#fff0b0" }, [Array.from({ length: 10 }, (_, side) => [Math.sin((side / 5) * Math.PI) * (side % 2 ? 1.9 : 4), Math.cos((side / 5) * Math.PI) * (side % 2 ? 1.9 : 4)] as const)], 2.2, 1.2, 0.5);
        });
};

export const plinth = (colour: string): Build => (toys) => {
    const [red, green, blue] = toneOf(colour, -0.34).map((share) => Math.round(share * 255));
    toys.loose.lathe({ kind: "enamel", colour: `rgb(${red}, ${green}, ${blue})` }, 0, 0, 0, eased([[0, 0], [20.6, 0], [20.6, 4], [0, 4]], [0, 1.4, 1.4, 0]), 44);
    toys.loose.lathe({ kind: "enamel", colour }, 0, 0, 3, eased([[0, 0], [18.8, 0], [18, 4.4], [12.6, 5.2], [0, 5.2]], [0, 1, 2, 0.8, 0]), 44);
};

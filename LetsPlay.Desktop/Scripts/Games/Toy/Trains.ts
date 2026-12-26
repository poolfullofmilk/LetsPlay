import type { Point } from "../Contract.ts";
import type { Diorama } from "./Diorama.ts";
import { token } from "./Models.ts";
import type { Flat, Skin } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { lean } from "./Stage.ts";
import type { Build } from "./Toys.ts";
import { layRails } from "./TrainTable.ts";

const brass: Skin = { kind: "metal", colour: "#e3b654" };
const iron: Skin = { kind: "painted", colour: "#36404d" };

const wheels = (toys: Diorama, spots: readonly number[], reach: number, aside: number): void => {
    for (const x of spots) for (const side of [-1, 1]) toys.loose.within(placed(moved(x, side * aside, reach), spun((-side * Math.PI) / 2, 0)), () => {
        toys.loose.post({ kind: "enamel", colour: "#2c343f" }, 0, 0, -2.4, reach, 4.4, 1.2);
        toys.loose.post(brass, 0, 0, 1.6, reach * 0.36, 1.6, 0.6);
    });
};

export const engine = (tone: string, turn: number): Build => (toys) => toys.level(turn, () => {
    const { loose } = toys;
    const paint: Skin = { kind: "enamel", colour: tone };
    wheels(toys, [-21, -1, 16], 7.6, 14.4);
    loose.box(iron, -1, 0, 6.6, 60, 26, 6, 2);
    loose.box({ kind: "enamel", colour: "#d9443a" }, 29.4, 0, 6, 4, 30, 8, 1.6);
    loose.within(placed(moved(-10, 0, 24.5), spun(Math.PI / 2, 1)), () => {
        loose.lathe(paint, 0, 0, 0, eased([[0, 0], [12.4, 0], [12.4, 34], [0, 34]], 1.4), 30);
        loose.lathe({ kind: "enamel", colour: "#2c343f" }, 0, 0, 32, eased([[0, 0], [13, 0], [13, 7], [10, 9.4], [0, 9.8]], [0, 1, 2.4, 2, 0]), 30);
        for (const band of [4, 15, 26]) loose.lathe(brass, 0, 0, band, eased([[12, 0], [13.2, 0], [13.2, 2], [12, 2]], 0.5), 30);
        loose.post(brass, 0, 0, 41, 3.4, 1.8, 0.8);
    });
    loose.lathe({ kind: "enamel", colour: "#2c343f" }, 20, 0, 35, eased([[0, 0], [4.4, 0], [3.8, 9], [6.8, 15], [6.8, 18], [4.6, 18], [3.6, 12], [0, 12]], [0, 0.6, 2, 1, 0.8, 0.8, 1, 0]));
    loose.lathe(brass, 20, 0, 51.2, eased([[4.4, 0], [7.4, 0], [7.4, 2.4], [4.4, 2.4]], 0.9));
    loose.lathe(brass, 6, 0, 35.4, eased([[0, 0], [5.4, 0], [5, 4.4], [2.4, 7.8], [0, 8.2]], [0, 0.6, 3, 2, 0], 4));
    loose.box(paint, -20.4, 0, 11, 23, 32, 25, 3);
    for (const side of [-1, 1]) loose.box({ kind: "glow", colour: "#ffe3a0", glow: 0.22 }, -20.4, side * 15.6, 21, 12.4, 2, 11, 1.4);
    loose.box({ kind: "glow", colour: "#ffe3a0", glow: 0.22 }, -9.4, 0, 27, 2, 20, 7, 1.2);
    loose.box({ kind: "enamel", colour: "#2c343f" }, -20.4, 0, 35, 29, 37, 3.6, 1.8);
    loose.box(paint, -20.4, 0, 37, 22, 30, 4.2, 2.6);
    for (const x of [-27, -20.4, -13.8]) loose.box(brass, x, 0, 37, 1.8, 31, 4.9, 0.8);
    for (const side of [-1, 1]) {
        loose.within(placed(moved(30.6, side * 8.4, 17), spun(Math.PI / 2, 1)), () => {
            loose.post(brass, 0, 0, -3, 3.6, 4.4, 1);
            loose.ball({ kind: "glow", colour: "#fff0b8", glow: 0.7 }, 0, 0, 1.2, 2.8, 2.8, 1.8);
        });
        loose.box(brass, 0, side * 14.8, 14, 58, 1.6, 1.8, 0.7);
    }
});

export const wagon = (sign: number, tone: string, turn: number): Build => (toys) => toys.level(turn, () => {
    const { loose } = toys;
    const paint: Skin = { kind: "enamel", colour: tone };
    wheels(toys, [-12, 12], 6.8, 13.6);
    loose.box(iron, 0, 0, 6, 46, 24, 5, 1.8);
    loose.box(iron, 25, 0, 7, 8, 4, 3, 1);
    const [wide, deep, high, thick] = [42, 31, 15, 3.6];
    loose.box({ kind: "wood", colour: "#8a5f43" }, 0, 0, 11, wide - 2, deep - 2, 3, 0.8);
    for (const side of [-1, 1]) {
        loose.box(paint, 0, (side * (deep - thick)) / 2, 11, wide, thick, high, 1.5);
        loose.box(paint, (side * (wide - thick)) / 2, 0, 11, thick, deep, high, 1.5);
        loose.box({ kind: "enamel", colour: "#fff6e6" }, 0, (side * (deep - thick + 1)) / 2, 17, wide - 8, thick, 3.4, 1);
    }
    const spots = [[-12.6, -7.4], [-1, -8], [11.6, -7], [-8, 1], [5, 0.4], [-13, 8.4], [-1.4, 8], [11.6, 8.2]] as const;
    if (sign === 2) for (const [x, y] of [[-12, -5], [1, -6.6], [12.6, -4.6], [-5.4, 5.4], [7.4, 5.8]] as const) {
        loose.post({ kind: "wood", colour: "#8a5f43" }, x, y, 12, 1.6, 6, 0.4);
        for (const [low, reach] of [[17, 6.6], [22, 5], [26.6, 3.4]]) loose.lathe({ kind: "foliage", colour: "#4fb35a" }, x, y, low, eased([[0, 0], [reach, 0], [0.6, 8], [0, 8]], [0, 1, 0.4, 0]), 12);
    } else if (sign === 3) for (const [x, y] of [[-11, -6], [1.4, -6.6], [12.6, -5.6], [-6, 6], [7, 6]] as const) loose.lathe({ kind: "metal", colour: "#f2c040" }, x, y, 13, eased([[0, 0], [7, 0], [6.4, 2.4], [4.6, 7], [3.4, 12], [0, 13.6]], [0, 0.8, 1, 3, 3, 0]), 16);
    else if (sign === 1) for (const [index, [x, y]] of ([[-10, -6.4], [6, -7], [-3, 0.6], [11, 1.4], [-10, 7.4], [5, 8]] as const).entries()) loose.within(placed(moved(x, y, 21 + (index % 2) * 2.6), spun(index * 0.9 - 1)), () => {
        loose.ball({ kind: "enamel", colour: "#58aeea" }, 0, 0, 0, 8.6, 4.6, 3.8);
        loose.slab({ kind: "enamel", colour: "#3f8fd0" }, [[[6, 0], [12.6, -4.6], [11, 0], [12.6, 4.6]]], -1, 2.4, 0.8);
        loose.ball({ kind: "enamel", colour: "#1c2733" }, -5.4, 1.4, 2.8, 1, 1, 0.9);
    });
    else for (const [index, [x, y]] of [...spots, [-7, -3], [5.6, -3.4], [0, 4.4], [-7, 5]].entries()) loose.ball({ kind: "enamel", colour: sign ? "#9a5fe0" : "#e2334a" }, x, y, index < 8 ? 20 : 26.5, 6.2);
});

export const signBoard = (sign: number, tone: string, radius: number, post = 0): Build => (toys) => {
    const { loose } = toys;
    if (post) toys.upright(0, 0, 0, () => loose.post({ kind: "painted", colour: "#fff6e6" }, 0, -4, 0, radius * 0.1, post / lean, 1));
    toys.facing(0, 0, post, () => {
        loose.lathe({ kind: "enamel", colour: tone }, 0, 0, -5, eased([[0, 0], [radius, 0], [radius, 7.6], [radius * 0.84, 7.6], [radius * 0.82, 5], [0, 5]], [0, 2, 3, 2, 0.6, 0], 4));
        loose.lathe({ kind: "clay", colour: "#fffdf6" }, 0, 0, -4, eased([[0, 0], [radius * 0.85, 0], [radius * 0.85, 7], [0, 7]], [0, 0, 0.6, 0]));
        loose.within(placed(moved(0, 0, 3), sized(radius / 24)), () => token(loose, sign));
    });
};

export const dialHigh = 9;
export const dial = (held: boolean): Build => ({ loose }) => {
    loose.lathe(held ? { kind: "enamel", colour: "#ef4444", glow: 0.12 } : { kind: "metal", colour: "#e3b654" }, 0, 0, 0, eased([[0, 0], [50, 0], [50, 8.4], [42.6, 8.4], [41.6, 5], [0, 5]], [0, 0, 3.4, 2, 0.8, 0], 5));
    loose.post({ kind: "enamel", colour: "#35618f" }, 0, 0, 0, 42.4, 6, 0.8);
    for (let mark = 0; mark < 12; mark++) loose.ball({ kind: "enamel", colour: "#a9c8e6" }, Math.cos((mark / 12) * Math.PI * 2) * 37, Math.sin((mark / 12) * Math.PI * 2) * 37, 6, 1.7, 1.7, 0.9);
};
export const arrow = (turn: number): Build => ({ loose }) => loose.within(spun(turn), () => {
    const outline: Flat[] = [[-26, -6.6], [7, -6.6], [7, -20], [36, 0], [7, 20], [7, 6.6], [-26, 6.6]];
    loose.slab({ kind: "enamel", colour: "#fffaf0" }, [rounded(outline, 3.4)], 6, 6.6, 3);
    loose.post(brass, 0, 0, 12, 4.4, 2.6, 1.2);
});
export const rounded = (corners: readonly Flat[], round: number): Flat[] =>
    corners.flatMap(([x, y], index) => {
        const [before, after] = [corners[(index + corners.length - 1) % corners.length], corners[(index + 1) % corners.length]];
        const towards = ([toX, toY]: Flat): Flat => {
            const far = Math.hypot(toX - x, toY - y);
            const share = Math.min(0.48, round / far);
            return [x + (toX - x) * share, y + (toY - y) * share];
        };
        const [from, to] = [towards(before), towards(after)];
        return Array.from({ length: 6 }, (_, step): Flat => {
            const share = step / 5;
            const rest = 1 - share;
            return [rest * rest * from[0] + 2 * rest * share * x + share * share * to[0], rest * rest * from[1] + 2 * rest * share * y + share * share * to[1]];
        });
    });

export const bulb = (lit: boolean): Build => ({ loose }) => loose.ball(lit ? { kind: "enamel", colour: "#ffb51f", glow: 0.22 } : { kind: "glass", colour: "#5a6470" }, 0, 0, 1, 6.2, 6.2, 5);
export const track = (spots: readonly Point[], away: Point): Build => (toys) => layRails(toys, spots.map(({ x, y }) => ({ x: x - away.x, y: y - away.y })), { kind: "metal", colour: "#ffffff", glow: 0.09 });

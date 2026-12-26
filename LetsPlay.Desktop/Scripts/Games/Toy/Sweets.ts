import { mix } from "../Geometry.ts";
import { curve, model, roofed, walled } from "./Models.ts";
import type { Flat, Mould, Ridge, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { whole } from "./Props.ts";

const chance = (seed: number, place: number) => lumps(seed * 5.13 + 0.5, place * 2.71 + 0.5, 7.5) + 0.5;
export const sugars = ["#e8485f", "#f3a83a", "#5fb7dd", "#8fcf5a", "#a472d8", "#f58ab8"] as const;
export const biscuit = "#c07f43";
export const chocolate = "#6b3d27";
export const cream = "#f6ead9";

const sprinkled = (mould: Mould, count: number, seed: number, spotOf: (turn: number, share: number) => { at: Vec; way: Vec }) => {
    for (let sprinkle = 0; sprinkle < count; sprinkle++) {
        const { at, way } = spotOf(chance(seed, sprinkle) * whole, chance(seed + 3, sprinkle));
        mould.tube({ kind: "enamel", colour: sugars[(sprinkle * 5 + seed) % sugars.length] }, [at, [at[0] + way[0] * 4.4, at[1] + way[1] * 4.4, at[2] + way[2] * 4.4]], 1.15, 5);
    }
};

const ringed = (reach: number, thick: number, steps: number): Ridge[] =>
    Array.from({ length: steps + 1 }, (_, step) => {
        const turn = mix(-Math.PI, Math.PI, step / steps);
        return [reach + Math.cos(turn) * thick, Math.sin(turn) * thick, Math.cos(turn), Math.sin(turn)];
    });

export const berry = (variant: number): Mould =>
    model(`berry${variant % 3}`, (mould) => {
        if (variant % 3 === 0) {
            mould.lathe({ kind: "enamel", colour: "#d62f45" }, 0, 0, 0, eased([[0, 0], [7, 0], [8.4, 5], [3.4, 13], [0, 14.4]], [0, 3, 5, 3, 0], 4));
            for (let seed = 0; seed < 16; seed++) mould.ball({ kind: "clay", colour: "#f7cf7a" }, Math.cos(seed * 2.4) * (8 - (seed % 4) * 1.5), Math.sin(seed * 2.4) * (8 - (seed % 4) * 1.5), 4 + (seed % 4) * 2.7, 0.6);
        } else if (variant % 3 === 1) {
            mould.ball({ kind: "enamel", colour: "#b81f3a" }, 0, 0, 6, 6.8);
            mould.tube({ kind: "clay", colour: "#6f8f3a" }, curve([0, 0, 11], [1, 0, 19], [6, -2, 24]), 0.9, 5);
        } else for (const [x, y, z] of [[-4.4, 1, 4], [4.4, 1.6, 4], [0, -3.6, 4.2], [0.4, 0.6, 9.4]]) mould.ball({ kind: "clay", colour: "#4a5fae" }, x, y, z, 4.6);
    });

export const rosette = (variant: number): Mould =>
    model(`rosette${variant % 3}`, (mould) => {
        const skin: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        if (variant % 3 === 1) {
            mould.ball(skin, 0, 0, 1, 12, 12, 5);
            const coil = Array.from({ length: 44 }, (_, step): Vec => {
                const [share, reach] = [step / 43, 8.8 * (1 - step / 43) ** 0.9];
                return [Math.cos(share * whole * 2.7) * reach, Math.sin(share * whole * 2.7) * reach, 3.4 + share * 17];
            });
            return mould.tube(skin, coil, (share) => 5 - 3.6 * share, 10);
        }
        const [petals, wide, high, twist] = variant % 3 ? [6, 15, 9, 0.05] : [7, 13.4, 19, 0.075];
        if (variant % 3) mould.ball({ kind: "enamel", colour: "#ffffff", tint: 2 }, 0, 0, 9.4, 4.2);
        mould.sheet(skin, petals * 9 + 1, 11, (across, down) => {
            const [bend, up] = [down * 1.56, Math.sin(down * 1.56) * high];
            const reach = wide * Math.cos(bend) ** 0.8 * (1 + 0.15 * Math.cos(across * whole * petals) * Math.cos(bend) ** 0.3);
            return [Math.cos(across * whole + up * twist) * reach, Math.sin(across * whole + up * twist) * reach, up];
        });
    });

export const cupcake = (variant: number): Mould =>
    model(`cupcake${variant}`, (mould) => {
        mould.wear({ kind: "paper", colour: "#ffffff", tint: 1 });
        const pleats = 20;
        mould.weave(
            pleats * 4,
            4,
            (side, ring) => {
                const turn = (side / (pleats * 4)) * whole;
                const [reach, up] = [[14.4, -1], [17, 9], [20, 19], [20.6, 20.6]][ring];
                const [out, slope] = [reach + 0.9 * Math.cos(turn * pleats), -0.9 * pleats * Math.sin(turn * pleats)];
                mould.corner(Math.cos(turn) * out, Math.sin(turn) * out, up, out * Math.cos(turn) + slope * Math.sin(turn), out * Math.sin(turn) - slope * Math.cos(turn), -3);
            },
            true,
        );
        const icing: Skin = { kind: "clay", colour: "#ffffff", tint: 2 };
        mould.ball(icing, 0, 0, 21, 18, 18, 9);
        const turns = 2.2 + (variant % 3) * 0.5;
        mould.tube(
            icing,
            Array.from({ length: 34 }, (_, step): Vec => {
                const share = step / 33;
                const [turn, reach] = [share * turns * whole + variant, 14.4 * (1 - share) ** 0.8];
                return [Math.cos(turn) * reach, Math.sin(turn) * reach, 23 + share * (20 + (variant % 3) * 4)];
            }),
            (share) => 8 - 4.6 * share,
            12,
        );
        const top = 43 + (variant % 3) * 4;
        if (variant % 4 === 0) {
            mould.ball({ kind: "enamel", colour: "#c4213c" }, 0, 0, top + 4, 5.6);
            mould.tube({ kind: "clay", colour: "#6f8f3a" }, curve([0, 0, top + 8], [1, 0, top + 15], [5, 0, top + 19]), 0.8, 5);
        } else if (variant % 4 === 1) for (const lean of [-0.5, 0.35]) mould.within(placed(moved(lean * 6, 0, top - 8), spun(lean, 1)), () => mould.tube({ kind: "clay", colour: biscuit, along: 2 }, [[0, 0, 0], [0, 0, 25]], 2.6, 8));
        else if (variant % 4 === 2) mould.within(placed(moved(0, 0, top - 2), spun(0.3, 1), sized(0.75)), () => mould.lathe({ kind: "enamel", colour: "#d62f45" }, 0, 0, 0, eased([[0, 0], [7, 0], [8.4, 5], [3.4, 13], [0, 14.4]], [0, 3, 5, 3, 0], 4)));
        else mould.within(placed(moved(3, 0, top - 4), spun(0.5, 1)), () => mould.box({ kind: "clay", colour: chocolate }, 0, 0, 0, 15, 3, 17, 1.2));
        sprinkled(mould, 12, variant, (turn, share) => ({ at: [Math.cos(turn) * (17.6 - share * 8), Math.sin(turn) * (17.6 - share * 8), 28.4 + share * 10], way: [-Math.sin(turn), Math.cos(turn), 0.2] }));
    });

export const gumdrop = (variant: number): Mould =>
    model(`gumdrop${variant % 3}`, (mould) => {
        const [wide, high] = [[14, 21], [16, 17], [12, 25]][variant % 3];
        mould.lathe({ kind: "sand", colour: "#ffffff", tint: 1 }, 0, 0, -1, eased([[0, 0], [wide, 0], [wide * 0.92, high * 0.5], [wide * 0.55, high], [0, high + 1]], [0, 3, 7, 6, 0], 5), 30);
    });

export const doughnut = (variant: number): Mould =>
    model(`doughnut${variant}`, (mould) => {
        mould.within(placed(moved(0, 0, variant % 2 ? 21 : 9), spun(variant % 2 ? 1.15 : 0.12, 0), spun(variant)), () => {
            mould.lathe({ kind: "clay", colour: "#d3985a" }, 0, 0, 0, ringed(15, 9.4, 18), 40);
            mould.wear({ kind: "enamel", colour: "#ffffff", tint: 1 });
            const sides = 60;
            mould.weave(
                sides,
                12,
                (side, ring) => {
                    const turn = (side / sides) * whole;
                    const drip = 0.28 + 0.24 * Math.sin(turn * 5 + variant) + 0.14 * Math.sin(turn * 8);
                    const bend = mix(-drip, Math.PI + drip * 0.8, ring / 11);
                    const thick = ring === 0 || ring === 11 ? 9.2 : 10.4;
                    mould.corner(Math.cos(turn) * (15 + Math.cos(bend) * thick), Math.sin(turn) * (15 + Math.cos(bend) * thick), Math.sin(bend) * thick, Math.cos(turn) * Math.cos(bend), Math.sin(turn) * Math.cos(bend), Math.sin(bend));
                },
                true,
            );
            sprinkled(mould, 22, variant + 5, (turn, share) => {
                const bend = mix(0.5, 2.6, share);
                const out = 15 + Math.cos(bend) * 10.8;
                return { at: [Math.cos(turn) * out, Math.sin(turn) * out, Math.sin(bend) * 10.8], way: [Math.cos(turn * 5) * 0.8, Math.sin(turn * 5) * 0.8, 0] };
            });
        });
    });

export const macaron = (variant: number): Mould =>
    model(`macaron${variant % 3}`, (mould) => {
        const shell: Skin = { kind: "clay", colour: "#ffffff", tint: 1 };
        const one = () => {
            mould.lathe(shell, 0, 0, 0, eased([[0, 0], [14, 0], [17, 5], [17.6, 8], [0, 8]], [0, 4, 3, 1, 0], 4), 34);
            mould.lathe({ kind: "clay", colour: "#ffffff", tint: 2 }, 0, 0, 7.6, eased([[0, 0], [15.4, 0], [15.4, 5], [0, 5]], 2), 34);
            mould.lathe(shell, 0, 0, 12, eased([[0, 0], [17.6, 0], [17, 4], [12.4, 10.4], [0, 11.4]], [0, 1, 3, 7, 0], 5), 34);
        };
        one();
        if (variant % 3 === 1) mould.within(placed(moved(24, 4, 15), spun(1.05, 1), spun(0.4)), one);
        if (variant % 3 === 2) mould.within(placed(moved(2, -1, 22.6), spun(0.07, 1)), one);
    });

export const floss = (variant: number): Mould =>
    model(`floss${variant}`, (mould) => {
        const lean = [-3, 2, 4, -1][variant % 4];
        mould.tube({ kind: "paper", colour: "#fff6ea" }, [[0, 0, -2], [lean * 0.5, 0, 22], [lean, 0, 44]], 3.2, 10);
        for (let band = 0; band < 5; band++) mould.tube({ kind: "paper", colour: "#e8708f" }, Array.from({ length: 7 }, (_, step): Vec => [lean * 0.25 + Math.cos(step * 0.6) * 2.7, Math.sin(step * 0.6) * 2.7, band * 7 + step * 0.9]), 0.95, 5);
        const puffs = 6 + (variant % 3);
        for (let puff = 0; puff < puffs; puff++) {
            const [turn, out] = [(puff / puffs) * whole + variant, 11 + 3 * chance(variant, puff)];
            const light = 232 + 16 * chance(variant + 5, puff);
            mould.blob({ kind: "cotton", colour: `rgb(${light}, ${light}, ${light})`, tint: 1 }, lean + Math.cos(turn) * out, Math.sin(turn) * out, 43 + 9 * chance(variant + 2, puff), 13.5, 13, 12, 0.34, puff + variant * 3, 1.7, 26);
        }
        mould.blob({ kind: "cotton", colour: "#ffffff", tint: 1 }, lean, 0, 58, 16, 15, 14 + (variant % 2) * 5, 0.32, variant * 7, 1.6, 30);
    });

export const bar = (variant: number): Mould =>
    model(`bar${variant % 3}`, (mould) => {
        const skin: Skin = { kind: "enamel", colour: [chocolate, "#8a5232", "#f0dfc4"][variant % 3] };
        const [columns, rows] = [[3, 3], [2, 4], [4, 2]][variant % 3];
        mould.within(placed(moved(0, 0, 3), spun([-0.2, 0.16, 0][variant % 3], 1), spun([-0.3, -0.42, -0.16][variant % 3], 0)), () => {
            for (let column = 0; column < columns; column++)
                for (let row = 0; row < rows; row++) {
                    if (variant % 3 !== 2 && column === columns - 1 && row === rows - 1) continue;
                    const [x, y] = [(column - (columns - 1) / 2) * 15, (row - (rows - 1)) * 12 + 6];
                    mould.box(skin, x, y, 0, 15.2, 12.2, 5, 0.6);
                    mould.box(skin, x, y, 3, 11.4, 8.6, 5, 2);
                }
        });
    });

export const cone = (variant: number): Mould =>
    model(`cone${variant}`, (mould) => {
        const [lean, scoops] = [[0.12, 1], [-0.1, 3], [0.06, 2]][variant % 3];
        mould.within(placed(moved(0, 0, -4), spun(lean, 1)), () => {
            mould.lathe({ kind: "clay", colour: "#d59a53" }, 0, 0, 0, eased([[0, 0], [2, 0], [14, 40], [12, 41], [0, 39]], 1), 26);
            for (let line = 0; line < 9; line++)
                for (const way of [-1, 1])
                    mould.tube(
                        { kind: "clay", colour: "#b97b3a" },
                        Array.from({ length: 6 }, (_, step): Vec => {
                            const up = 5 + step * 6.6;
                            const turn = (line / 9) * whole + way * step * 0.24;
                            const reach = 2.2 + up * 0.297;
                            return [Math.cos(turn) * reach, Math.sin(turn) * reach, up];
                        }),
                        0.75,
                        4,
                    );
            mould.lathe({ kind: "clay", colour: "#d59a53" }, 0, 0, 37, ringed(14, 2, 8), 26);
            for (let scoop = 0; scoop < scoops; scoop++) {
                const size = 15.5 - scoop * 1.8;
                mould.blob({ kind: "clay", colour: "#ffffff", tint: scoop % 2 ? 2 : 1 }, scoop % 2 ? 2 : -1, 0, 47 + scoop * 17, size, size, size * 0.86, 0.12, variant + scoop * 4, 2.6, 32);
            }
            const top = 47 + (scoops - 1) * 17 + 10;
            if (variant % 2) mould.ball({ kind: "enamel", colour: "#c4213c" }, 1, 0, top + 6, 5);
            else for (const side of [-0.3, 0.45]) mould.within(placed(moved(side * 14, 0, top - 4), spun(side, 1)), () => mould.tube({ kind: "clay", colour: biscuit }, [[0, 0, 0], [0, 0, 24]], 2.4, 8));
        });
    });

export const bonbon = (variant: number): Mould =>
    model(`bonbon${variant % 2}`, (mould) => {
        const skin: Skin = { kind: "enamel", colour: "#ffffff", tint: 1 };
        mould.within(moved(0, 0, 9), () => {
            if (variant % 2) mould.ball(skin, 0, 0, 0, 13, 11, 10);
            else mould.within(spun(Math.PI / 2, 1), () => mould.lathe(skin, 0, 0, -12, eased([[0, 0], [9.6, 0], [9.6, 24], [0, 24]], 4, 4)));
            for (const stripe of [-0.5, 0.5]) mould.within(placed(moved(stripe * 11, 0), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "enamel", colour: cream }, 0, 0, -1.4, eased([[variant % 2 ? 9.4 : 9.2, 0], [variant % 2 ? 10.2 : 10.3, 0], [variant % 2 ? 10.2 : 10.3, 2.8], [variant % 2 ? 9.4 : 9.2, 2.8]], 0.5), 30));
            for (const side of [-1, 1])
                mould.sheet({ kind: "paper", colour: "#ffffff", tint: 1 }, 25, 4, (across, down) => {
                    const turn = across * whole;
                    const reach = 2 + down * (9 + 1.6 * Math.cos(turn * 7));
                    return [side * (11 + down * 11), Math.cos(turn) * reach, Math.sin(turn) * reach];
                }, side);
        });
    });

export const marshmallow = (variant: number): Mould =>
    model(`marshmallow${variant % 2}`, (mould) => {
        const one = (x: number, y: number, z: number, lean: number, colour: string) => mould.within(placed(moved(x, y, z), spun(lean, 1)), () => mould.lathe({ kind: "clay", colour }, 0, 0, 0, eased([[0, 0], [11, 0], [11.6, 9], [11, 18], [0, 18]], [0, 4, 4, 4, 0], 4), 28));
        one(-11, 0, 0, 0, "#f4e6da");
        one(12, 3, 0, 0, "#efbccb");
        if (variant % 2) one(1, -1, 17, 0.1, "#cfe3c6");
        else one(4, 19, 9, Math.PI / 2, "#f4e6da");
    });

export const cookie = (variant: number): Mould =>
    model(`cookie${variant % 3}`, (mould) => {
        mould.blob({ kind: "clay", colour: ["#c88d50", "#875838", "#dcb277"][variant % 3] }, 0, 0, 3, 19, 19, 6.4, 0.12, variant * 4 + 1, 2.4, 36);
        for (let chip = 0; chip < 10; chip++) {
            const [turn, out] = [chip * 2.4 + variant, 3 + 13 * chance(variant, chip)];
            mould.ball({ kind: "enamel", colour: [chocolate, "#f2e3cc", sugars[chip % sugars.length]][variant % 3] }, Math.cos(turn) * out, Math.sin(turn) * out, 9 - out * 0.16, 3, 2.6, 2);
        }
    });

export const wafer = (): Mould =>
    model("wafer", (mould) => {
        mould.tube({ kind: "clay", colour: "#d9a868" }, [[0, 0, -8], [0, 0, 30], [0, 0, 68]], 6.4, 18);
        mould.tube({ kind: "enamel", colour: chocolate }, Array.from({ length: 40 }, (_, step): Vec => [Math.cos(step * 0.55) * 5.8, Math.sin(step * 0.55) * 5.8, step * 1.7]), 1.5, 6);
    });

export const duck = (): Mould =>
    model("duck", (mould) => {
        const skin: Skin = { kind: "sand", colour: "#f6cb4c" };
        mould.blob(skin, 0, 0, 7, 18, 12.6, 9.4, 0.05, 2, 1.2, 30);
        mould.ball(skin, 10.4, 0, 21, 9.4);
        mould.tube(skin, [[-13, 0, 9], [-22, 0, 19]], (share) => 5.4 - share * 3.6, 10);
        mould.tube({ kind: "enamel", colour: "#ee8434" }, [[18, 0, 20], [25, 0, 19]], (share) => 3.4 - share * 1.4, 9);
        for (const side of [-1, 1]) {
            mould.ball({ kind: "enamel", colour: "#3a2620" }, 15, side * 6, 24, 1.6);
            mould.ball(skin, -3, side * 10.8, 9.4, 10.4, 3.6, 5.6);
        }
    });

export const gummyBear = (): Mould =>
    model("gummyBear", (mould) => {
        const skin: Skin = { kind: "enamel", colour: "#58b34a", glow: 0.1 };
        mould.blob(skin, 0, 0, 14, 11.6, 9.4, 14, 0.04, 1, 1.2, 28);
        mould.ball(skin, 0, 1, 33, 10, 9, 9.4);
        mould.ball(skin, 0, 9, 31, 4.6, 3.4, 3.6);
        for (const side of [-1, 1]) {
            mould.ball(skin, side * 7.6, 0, 41, 4);
            mould.ball(skin, side * 10, 6, 19, 4.8, 6, 4.8);
            mould.ball(skin, side * 7.6, 7, 4.4, 6, 7, 5.4);
        }
    });

export const gingerMan = (): Mould =>
    model("gingerMan", (mould) => {
        const skin: Skin = { kind: "clay", colour: biscuit };
        const icing: Skin = { kind: "clay", colour: cream };
        mould.within(sized(1, 0.62, 1), () => {
            mould.ball(skin, 0, 0, 47, 12, 8, 12);
            mould.ball(skin, 0, 0, 27, 10.6, 7, 13);
            for (const side of [-1, 1]) {
                mould.tube(skin, [[side * 6, 0, 32], [side * 15, 0, 34 + side * 5], [side * 23, 0, 36 + side * 9]], (share) => 6 + share * 1.4, 12);
                mould.tube(skin, [[side * 5, 0, 20], [side * 8, 0, 11], [side * 10.4, 0, 4]], (share) => 6.4 + share * 1.2, 12);
                mould.tube(icing, [[side * 18, 6.4, 27.4 + side * 7], [side * 21, 8, 34 + side * 8], [side * 18.6, 6.4, 41 + side * 7]], 1.1, 6);
                mould.tube(icing, [[side * 3.6, 6.4, 8], [side * 9.6, 8.2, 8.6], [side * 16, 6, 9]], 1.1, 6);
                mould.ball({ kind: "enamel", colour: "#3d2418" }, side * 4.2, 8, 49.4, 1.7, 1.2, 1.9);
            }
            for (const [up, tone] of [[34, 0], [27.4, 2], [20.8, 3]]) mould.ball({ kind: "enamel", colour: sugars[tone] }, 0, 7.6, up, 2, 1.6, 2);
        });
        mould.tube(icing, curve([-5, 5.2, 44], [0, 6.2, 40], [5, 5.2, 44]), 0.9, 6);
    });

const stick = (mould: Mould, x: number, y: number, z: number, high: number, reach: number): void => {
    mould.tube({ kind: "enamel", colour: cream }, [[x, y, z], [x, y, z + high * 0.5], [x, y, z + high]], reach, 14);
    mould.tube({ kind: "enamel", colour: "#d63a4c" }, Array.from({ length: 46 }, (_, step): Vec => [x + Math.cos(step * 0.5) * reach * 0.86, y + Math.sin(step * 0.5) * reach * 0.86, z + (step / 45) * high]), reach * 0.34, 6);
};

export const gingerHouse = (): Mould =>
    model("gingerHouse", (mould) => {
        const [wide, deep, high, peak] = [132, 96, 74, 68];
        const front = deep / 2;
        const icing: Skin = { kind: "clay", colour: cream };
        const lit: Skin = { kind: "glow", colour: "#ffd27a", glow: 0.4 };
        mould.blob({ ...icing, glow: 0.07 }, 0, 15, 0, 92, 60, 9, 0.14, 2.6, 1.7, 72);
        walled(mould, wide, deep, high, peak, { kind: "clay", colour: biscuit });
        for (const side of [-1, 1]) for (const row of [22, 44]) mould.box({ kind: "clay", colour: "#a5652f" }, side * (wide / 2 + 0.2), 0, row, 1.4, deep - 6, 1.6, 0.5);
        roofed(mould, wide, deep, high, peak, { kind: "enamel", colour: chocolate }, 5, 13);
        const slope = Math.atan2(peak, wide / 2);
        const long = Math.hypot(wide / 2, peak) + 13;
        for (const side of [1, -1])
            mould.within(placed(moved(0, 0, high + peak + 3), sized(side, 1, 1), spun(slope, 1)), () => {
                for (let row = 0; row < 4; row++) for (let button = 0; button < 5; button++) mould.ball({ kind: "enamel", colour: sugars[(row * 2 + button + (side > 0 ? 1 : 0)) % sugars.length] }, (row + 0.72) * (long / 4.9), (button - 2) * 22 + (row % 2) * 9 - 4, 3.6, 6.2, 6.2, 3.6);
                mould.tube(icing, Array.from({ length: 12 }, (_, step): Vec => [long - 2 + Math.sin(step * 1.9) * 2, (step / 11 - 0.5) * (deep + 27), 1.6]), (share) => 5 + 1.5 * Math.sin(share * 26), 10);
                for (let drip = 0; drip < 7; drip++) mould.tube(icing, [[long - 1, (drip / 6 - 0.5) * (deep + 18), 0], [long + 3, (drip / 6 - 0.5) * (deep + 18), -6 - 7 * chance(side + 4, drip)]], (share) => 4.2 - share * 1.2, 8);
            });
        mould.tube(icing, Array.from({ length: 13 }, (_, step): Vec => [Math.sin(step * 2.2) * 1.4, (step / 12 - 0.5) * (deep + 28), high + peak + 8]), (share) => 7 + 1.4 * Math.sin(share * 30), 12);
        for (let drop = 0; drop < 5; drop++) mould.lathe({ kind: "sand", colour: sugars[(drop * 2 + 1) % sugars.length] }, 0, (drop - 2) * 25, high + peak + 12, eased([[0, 0], [8.4, 0], [7.4, 7], [4, 13], [0, 13.6]], [0, 2, 4, 4, 0], 4), 22);
        const edge = (out: number, up: number): Vec[] => [[-wide / 2 - out, front + 13, high - 9 + up], [-wide / 4 - out / 2, front + 13, high + peak / 2 - 2 + up], [0, front + 13, high + peak + 5 + up], [wide / 4 + out / 2, front + 13, high + peak / 2 - 2 + up], [wide / 2 + out, front + 13, high - 9 + up]];
        mould.tube(icing, edge(6, 0), (share) => 5.4 + 1.1 * Math.sin(share * 40), 12);
        for (const side of [-1, 1]) for (let drip = 0; drip < 5; drip++) {
            const share = (drip + 0.6) / 5;
            const [x, up] = [side * share * (wide / 2 + 4), high + peak + 4 - share * (peak + 14)];
            mould.tube(icing, [[x, front + 13, up], [x, front + 13.4, up - 9 - 9 * chance(drip, side + 7)]], (along) => 4 - along, 8);
        }
        mould.within(placed(moved(0, front + 0.5, 0), spun(Math.PI / 2, 0)), () => {
            const arch = (half: number, tall: number): Flat[] => [[-half, 0], [half, 0], ...Array.from({ length: 13 }, (_, step): Flat => [Math.cos((step / 12) * Math.PI) * half, tall - half + Math.sin((step / 12) * Math.PI) * half])];
            mould.slab(icing, [arch(19, 58)], -5, 6, 2.4);
            mould.slab({ kind: "enamel", colour: "#7a452b" }, [arch(14, 52)], -6.4, 6, 1.6);
        });
        for (const plank of [-7, 0, 7]) mould.box({ kind: "enamel", colour: "#623520" }, plank, front + 6.6, 2, 1, 1.2, 44, 0.4);
        mould.ball({ kind: "enamel", colour: "#f3a83a" }, 9.4, front + 8, 23, 2.6);
        for (const side of [-1, 1]) {
            mould.box(icing, side * 43, front + 0.4, 21, 31, 5, 33, 3.4);
            mould.box(lit, side * 43, front + 2, 24, 23, 4, 26, 1.6);
            mould.box(icing, side * 43, front + 3.4, 24, 2.6, 3.4, 26, 1);
            mould.box(icing, side * 43, front + 3.4, 35.6, 23, 3.4, 2.6, 1);
            for (let flower = 0; flower < 3; flower++) mould.ball({ kind: "sand", colour: sugars[(flower * 2 + (side > 0 ? 3 : 0)) % sugars.length] }, side * 43 + (flower - 1) * 9.4, front + 7, 19, 5, 4.4, 5);
            stick(mould, side * (wide / 2 + 1), front + 6, -2, high + 2, 5.4);
        }
        mould.within(placed(moved(0, front, high + peak * 0.34), spun(Math.PI / 2, 0)), () => {
            mould.post(icing, 0, 0, -5, 13, 6, 2.2);
            mould.post(lit, 0, 0, -6, 9.4, 6, 1);
        });
        mould.ball({ kind: "enamel", colour: "#d63a4c" }, -2.6, front + 5.4, high + peak * 0.34 + 1.6, 3.8, 1.6, 3.8);
        mould.ball({ kind: "enamel", colour: "#d63a4c" }, 2.6, front + 5.4, high + peak * 0.34 + 1.6, 3.8, 1.6, 3.8);
        mould.ball({ kind: "enamel", colour: "#d63a4c" }, 0, front + 5.4, high + peak * 0.34 - 1.6, 3.4, 1.6, 4.4);
        mould.box({ kind: "clay", colour: biscuit }, 34, -16, high + 10, 24, 22, 70, 2);
        mould.box(icing, 34, -16, high + 76, 31, 29, 9, 4);
        for (const drip of [-10, 0, 9]) mould.tube(icing, [[34 + drip, -2.6, high + 78], [34 + drip, -2.4, high + 66 + (drip % 4)]], 3, 8);
    });

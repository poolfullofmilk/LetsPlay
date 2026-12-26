import { mix } from "../Geometry.ts";
import type { Diorama } from "./Diorama.ts";
import { curve, model, roofed, walled } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { whole } from "./Props.ts";
import type { Build } from "./Toys.ts";

const chance = (seed: number, place: number) => lumps(seed * 4.77 + 0.5, place * 2.93 + 0.5, 11.5) + 0.5;
const white = "#f4ecdf";
const timber: Skin = { kind: "wood", colour: "#a57c55" };

export const hut = (variant: number): Mould =>
    model(`hut${variant % 4}`, (mould) => {
        const [wide, deep, high, peak] = [[76, 42, 56, 34], [66, 38, 66, 28], [84, 42, 50, 40], [72, 44, 62, 24]][variant % 4];
        const front = deep / 2;
        for (const x of [-0.42, 0, 0.42]) for (const y of [-0.4, 0.44]) mould.post(timber, x * wide, y * deep, -6, 3.4, 13, 1);
        for (let board = 0; board < 6; board++) mould.box({ kind: "wood", colour: board % 2 ? "#b88f63" : "#c49b6c" }, 0, front + 1 + board * 4.4, 5, wide + 8, 4.1, 3.2, 0.9);
        mould.box(timber, 0, 0, 5, wide + 4, deep + 2, 4, 1);
        mould.within(moved(0, 0, 8), () => {
            walled(mould, wide - 2, deep, high, peak, { kind: "painted", colour: "#ffffff", tint: 1 });
            const planks = [9, 7, 10, 8][variant % 4];
            for (let plank = 0; plank < planks; plank++) {
                const [x, thick] = [((plank + 0.5) / planks - 0.5) * (wide - 2), (wide - 2) / planks];
                const top = high + peak * (1 - Math.abs(x) / (wide / 2)) - 2;
                const striped = variant % 4 === 1 ? false : plank % 2 === 0;
                mould.box(striped ? { kind: "painted", colour: white } : { kind: "painted", colour: "#ffffff", tint: 1 }, x, front + 0.5, 0, thick - 0.7, 3, top, 0.9);
            }
            if (variant % 4 === 1) for (let row = 0; row < 7; row++) mould.box({ kind: "painted", colour: row % 2 ? white : "#ffffff", tint: row % 2 ? 0 : 1 }, 0, front + 1.4, row * 9, wide - 3, 2.6, 8.4, 0.9);
            for (const side of [-1, 1]) for (let row = 0; row < 6; row++) mould.box({ kind: "painted", colour: row % 2 ? white : "#ffffff", tint: row % 2 ? 0 : 1 }, side * (wide / 2 - 0.4), 0, row * (high / 6), 2.4, deep - 2, high / 6 - 0.8, 0.8);
            roofed(mould, wide, deep, high, peak, { kind: "painted", colour: "#ffffff", tint: 2 }, 4, 7);
            for (const side of [-1, 1]) mould.tube({ kind: "painted", colour: white }, [[side * (wide / 2 + 6), front + 6, high - 4], [side * wide * 0.25, front + 6, high + peak / 2 - 1], [0, front + 6, high + peak + 1]], 2.5, 8);
            const door = [0, 12, -14, 0][variant % 4];
            mould.box({ kind: "painted", colour: white }, door, front + 2.4, 0, 27, 3, 44, 2.6);
            if (variant % 4 === 2) mould.box({ kind: "painted", colour: "#3c332d" }, door, front + 3.4, 0, 21, 2.6, 40, 1.4);
            mould.within(variant % 4 === 2 ? placed(moved(door - 10.5, front + 4, 0), spun(1.9), moved(10.5, 0)) : moved(door, front + 3.6), () => {
                mould.box({ kind: "painted", colour: "#e6e6e6", tint: 2 }, 0, 0, 0, 21, 2.8, 40, 1.4);
                mould.box({ kind: "painted", colour: white }, 0, 1, 20, 11, 2, 13, 1.4);
                mould.box({ kind: "glass", colour: "#567f97" }, 0, 1.5, 21.4, 8, 2, 10, 1);
                mould.ball({ kind: "metal", colour: "#e2bf5a" }, 7.4, 2.2, 17, 1.5);
            });
            if (variant % 4 !== 2) mould.within(placed(moved(0, front + 3, high + peak * 0.34), spun(Math.PI / 2, 0)), () => {
                mould.post({ kind: "painted", colour: white }, 0, 0, -3, 7.4, 4, 1.2);
                mould.post({ kind: "glass", colour: "#567f97" }, 0, 0, -3.6, 5, 4, 0.8);
            });
            if (variant % 4 === 3) mould.within(placed(moved(26, front + 5, 24), spun(Math.PI / 2, 0)), () => buoy(mould, 9));
            if (variant % 4 === 0) for (let flag = 0; flag < 6; flag++) mould.within(placed(moved((flag - 2.5) * 11.4, front + 9, high - 2 - 3 * Math.sin(((flag + 0.5) / 6) * Math.PI)), spun(Math.PI / 2, 0)), () => mould.slab({ kind: "cloth", colour: ["#e2574c", "#f2b445", "#4fa3d1"][flag % 3] }, [[[-4.4, 0], [0, -9], [4.4, 0]]], 0, 1, 0.3));
        });
        if (variant % 4 === 1) mould.within(placed(moved(-wide / 2 - 9, front - 4, 3), spun(-0.13, 1), spun(Math.PI / 2, 0)), () => mould.slab({ kind: "enamel", colour: "#f2b445" }, [Array.from({ length: 24 }, (_, step): Flat => [Math.cos((step / 24) * whole) * 9, 36 + Math.sin((step / 24) * whole) * 36])], 0, 3, 1.4));
    });

const buoy = (mould: Mould, reach: number): void => {
    const thick = reach * 0.36;
    for (let part = 0; part < 8; part++) mould.tube({ kind: "enamel", colour: part % 2 ? "#dd4b45" : white }, Array.from({ length: 5 }, (_, step): Vec => [Math.cos(((part + step / 4) / 8) * whole) * reach, Math.sin(((part + step / 4) / 8) * whole) * reach, 0]), thick, 9);
};

export const parasol = (variant: number): Mould =>
    model(`parasol${variant % 3}`, (mould) => {
        mould.tube({ kind: "painted", colour: white }, [[0, 0, -4], [0, 0, 40], [0, 0, 88]], 1.8, 8);
        const ribs = 8;
        const [reach, high] = [[46, 21], [42, 26], [50, 17]][variant % 3];
        for (let slice = 0; slice < ribs; slice++)
            mould.sheet(
                { kind: "cloth", colour: slice % 2 ? white : "#ffffff", tint: slice % 2 ? 0 : 1 },
                9,
                9,
                (side, out) => {
                    const turn = ((slice + side) / ribs) * whole;
                    const sag = 1 - 0.07 * Math.sin(side * Math.PI) * out;
                    const far = out * reach * sag;
                    return [Math.cos(turn) * far, Math.sin(turn) * far, 86 - high * out ** 1.9 - 2.4 * Math.sin(side * Math.PI) * out];
                },
                -1,
            );
        mould.sheet(
            { kind: "cloth", colour: "#ffffff", tint: 1 },
            65,
            3,
            (side, down) => {
                const turn = side * whole;
                const far = reach * (1 - 0.07 * Math.abs(Math.sin(turn * ribs * 0.5)));
                return [Math.cos(turn) * far, Math.sin(turn) * far, 86 - high - 2.4 * Math.abs(Math.sin(turn * ribs * 0.5)) - down * (5 + 2 * Math.cos(turn * ribs * 2))];
            },
            -1,
        );
        mould.ball({ kind: "enamel", colour: white }, 0, 0, 88, 3.4);
    });

export const towel = (variant: number): Mould =>
    model(`towel${variant}`, (mould) => {
        const waved = (x: number, y: number) => 1.6 + 1.1 * Math.sin(x / 11 + variant) * Math.cos(y / 9 + variant) + (Math.abs(x) > 34 ? (Math.abs(x) - 34) * 0.12 : 0);
        const strip = (skin: Skin, left: number, right: number, up: number) => mould.sheet(skin, 8, 9, (across, down) => {
            const [x, y] = [mix(left, right, across), (down - 0.5) * 42];
            return [x, y, waved(x, y) + up];
        });
        strip({ kind: "cloth", colour: "#ffffff", tint: 1 }, -40, 40, 0);
        for (const [left, right] of [[[-32, -27], [-22, -20], [24, 32]], [[-36, -30], [-6, 6], [30, 36]], [[-34, -14], [14, 34], [40, 40]]][variant % 3]) if (right > left) strip({ kind: "cloth", colour: "#ffffff", tint: 2 }, left, right, 0.5);
        if (variant % 2) mould.ball({ kind: "cloth", colour: white }, -30, 0, 5, 9, 14, 4.4);
    });

export const chair = (): Mould =>
    model("chair", (mould) => {
        for (const side of [-15, 15]) {
            mould.tube(timber, [[side, 26, 0], [side, -20, 34]], 1.9, 7);
            mould.tube(timber, [[side, -22, 0], [side, 12, 26]], 1.9, 7);
        }
        for (const [y, z] of [[26, 2], [-20, 34], [12, 26]]) mould.tube(timber, [[-16, y, z], [16, y, z]], 1.8, 7);
        for (let stripe = 0; stripe < 5; stripe++) mould.sheet({ kind: "cloth", colour: stripe % 2 ? white : "#ffffff", tint: stripe % 2 ? 0 : 1 }, 3, 12, (across, down) => [-13.5 + (stripe + across) * 5.4, mix(-19, 20, down), mix(34, 8, down) - Math.sin(down * Math.PI) * 9]);
    });

export const beachBall = (): Mould =>
    model("beachBall", (mould) => {
        mould.ball({ kind: "enamel", colour: white }, 0, 0, 12, 12);
        for (let slice = 0; slice < 3; slice++) mould.sheet({ kind: "enamel", colour: ["#e2574c", "#4fa3d1", "#f2b445"][slice] }, 6, 12, (across, down) => {
            const [turn, up] = [((slice * 2 + across) / 6) * whole, (0.5 - down) * Math.PI * 0.96];
            return [Math.cos(turn) * Math.cos(up) * 12.25, Math.sin(turn) * Math.cos(up) * 12.25, 12 + Math.sin(up) * 12.25];
        }, -1);
    });

export const bucket = (variant: number): Mould =>
    model(`bucket${variant % 2}`, (mould) => {
        mould.within(variant % 2 ? placed(moved(0, 0, 9), spun(1.4, 1), moved(0, 0, -10)) : moved(0, 0), () => {
            mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0], [8, 0], [11.4, 20], [12.6, 20], [12.6, 22], [10.4, 22], [8, 4], [0, 4]], [0, 1, 0.6, 0.8, 0.8, 0.8, 0.6, 0], 3), 28);
            mould.tube({ kind: "enamel", colour: white }, Array.from({ length: 11 }, (_, step): Vec => [Math.cos((step / 10) * Math.PI) * 12, Math.sin((step / 10) * Math.PI) * 5, 21 + Math.sin((step / 10) * Math.PI) * 10]), 0.9, 6);
        });
        mould.within(placed(moved(22, 6, 0), spun(0.5), spun(-0.35, 1)), () => {
            mould.tube({ kind: "enamel", colour: "#ffffff", tint: 2 }, [[0, 0, 6], [0, 0, 26]], 1.8, 8);
            mould.tube({ kind: "enamel", colour: "#ffffff", tint: 2 }, [[-5, 0, 27], [5, 0, 27]], 1.8, 8);
            mould.box({ kind: "enamel", colour: "#ffffff", tint: 2 }, 0, 0, -7, 12, 2.4, 14, 1.2);
        });
    });

export const dog = (): Mould =>
    model("beachDog", (mould) => {
        const coat: Skin = { kind: "clay", colour: "#c98f56" };
        const pale: Skin = { kind: "clay", colour: "#ecd8bb" };
        mould.blob(coat, 0, 0, 8, 21, 12, 10, 0.08, 2, 1.4, 34);
        mould.ball(coat, 21, 4, 8, 10, 9.4, 8);
        mould.ball(pale, 28, 6, 6, 6, 5.4, 4.6);
        mould.ball({ kind: "enamel", colour: "#33261f" }, 33.4, 6.8, 7.4, 1.8);
        for (const [x, y, turn] of [[17, -4, -0.5], [16, 12.4, 0.7]]) mould.within(placed(moved(x, y, 10), spun(turn)), () => mould.ball({ kind: "clay", colour: "#96602f" }, 0, 0, 0, 7, 4, 2.4));
        for (const y of [9, 14]) mould.tube(pale, curve([-4 + y, y - 1, 3], [8 + y * 0.4, y + 3, 3], [14 + y * 0.3, y + 1, 3]), 3.2, 9);
        mould.tube(coat, curve([-19, 0, 6], [-30, 8, 5], [-22, 16, 4]), (share) => 3.6 - share * 1.8, 8);
        mould.tube({ kind: "enamel", colour: "#d6473f" }, Array.from({ length: 9 }, (_, step): Vec => [13.6 + Math.sin((step / 8) * Math.PI) * 1.4, 2 + Math.cos((step / 8) * Math.PI) * 9, 8 + Math.sin((step / 8) * Math.PI) * 8]), 1.3, 7);
    });

export const pile = (variant: number): Mould =>
    model(`pile${variant}`, (mould) => {
        const high = 40 + chance(variant, 1) * 18;
        mould.within(placed(spun((chance(variant, 2) - 0.5) * 0.16, 1), spun((chance(variant, 3) - 0.5) * 0.12, 0)), () => {
            mould.lathe({ kind: "wood", colour: ["#8d6d50", "#997858", "#7f6249", "#a08061"][variant % 4], along: 2 }, 0, 0, -6, eased([[0, 0], [8, 0], [7.4, high], [5.6, high + 3], [0, high + 3.6]], [0, 0, 2.4, 1.6, 0], 4), 14);
            mould.blob({ kind: "foliage", colour: "#5c7445" }, 0, 0, 2, 9.6, 9.6, 8 + chance(variant, 4) * 7, 0.3, variant, 2.6, 18);
            for (let shell = 0; shell < 5; shell++) mould.ball({ kind: "clay", colour: "#e6dfd2" }, Math.cos(shell * 1.9) * 7.4, 4 + Math.sin(shell * 1.9) * 3.4, 12 + chance(variant, shell + 8) * 12, 1.6);
        });
    });

const ribbon = (mould: Mould, skin: Skin, x: number, y: number, turn: number, long: number, wide: number, bend: number): void =>
    mould.sheet(skin, 13, 4, (far, side) => {
        const [way, on] = [turn + bend * far, far * long];
        const out = (side - 0.5) * wide * (1 - far ** 3) * (0.85 + 0.3 * Math.sin(far * 15 + turn * 3));
        return [x + Math.cos(turn + bend * far * 0.5) * on - Math.sin(way) * out, y + Math.sin(turn + bend * far * 0.5) * on + Math.cos(way) * out, 1.4 + 3.6 * Math.sin(far * 3 + turn) ** 2 + 2.4 * Math.abs(side - 0.5) * Math.sin(far * 13)];
    });
export const weed = (variant: number): Mould =>
    model(`weed${variant}`, (mould) => {
        const tones = ["#5d7040", "#85803f", "#74563a"];
        for (let strand = 0; strand < 4 + (variant % 4); strand++) ribbon(mould, { kind: "clay", colour: tones[(strand + variant) % 3] }, (chance(variant, strand) - 0.5) * 12, (chance(variant + 5, strand) - 0.5) * 24, strand * 1.9 + variant + chance(variant + 9, strand), 17 + 19 * chance(variant + 2, strand), 7 + 5 * chance(variant + 3, strand), (chance(variant + 7, strand) - 0.5) * 3.4);
        for (let bead = 0; bead < 3 + (variant % 3); bead++) mould.ball({ kind: "enamel", colour: "#85803f" }, (chance(variant, bead + 20) - 0.5) * 24, (chance(variant, bead + 30) - 0.5) * 34, 3, 2 + chance(variant, bead + 40) * 1.6);
    });

export const crab = (): Mould =>
    model("crab", (mould) => {
        const shell: Skin = { kind: "enamel", colour: "#e2643f" };
        mould.blob(shell, 0, 0, 8, 15.4, 11, 6.6, 0.05, 3, 1.4, 30);
        for (const side of [-1, 1]) {
            for (let leg = 0; leg < 3; leg++) mould.tube(shell, [[side * 11, leg * 5 - 5, 7], [side * (20 + leg), leg * 7 - 8, 9], [side * (26 - leg * 2), leg * 9 - 8, 0]], (share) => 2.4 - share * 1.2, 7);
            mould.tube(shell, [[side * 10, 6, 7], [side * 19, 12, 8], [side * 17, 19, 8]], 2.8, 8);
            for (const finger of [-1, 1]) mould.within(placed(moved(side * 15, 21, 9), spun(finger * 0.4 - side * 0.3)), () => mould.ball(shell, finger * 2.4, 4, 0, 3.2, 7.4, 3.4));
            mould.tube(shell, [[side * 4.4, 7, 11], [side * 5, 9, 18]], 1.3, 6);
            mould.ball({ kind: "enamel", colour: "#f6f1e6" }, side * 5, 9.6, 19.6, 3.2);
            mould.ball({ kind: "enamel", colour: "#2c2522" }, side * 5, 12, 20, 1.6);
        }
    });

export const bottle = (): Mould =>
    model("bottle", (mould) =>
        mould.within(placed(moved(0, 0, 9), spun(Math.PI / 2, 1)), () => {
            mould.lathe({ kind: "glass", colour: "#5fa58c" }, 0, 0, -24, eased([[0, 0], [9.6, 0], [9.6, 30], [4, 40], [4, 47], [5, 47], [5, 50], [0, 50]], [0, 2.4, 6, 4, 0.4, 0.6, 0.6, 0], 4), 28);
            mould.lathe({ kind: "paper", colour: "#f3e6c8" }, 0, 0, -14, eased([[8.8, 0], [10.1, 0], [10.1, 15], [8.8, 15]], 0.4), 28);
            mould.lathe({ kind: "paper", colour: "#f3e6c8" }, 0, 0, 22, eased([[0, 0], [3.4, 0], [3.4, 18], [0, 18]], 0.8), 16);
            mould.lathe({ kind: "cloth", colour: "#d6453d" }, 0, 0, 31, eased([[3, 0], [4.2, 0], [4.2, 3.4], [3, 3.4]], 0.4), 16);
        }),
    );

export const crest = (variant: number): Mould =>
    model(`crest${variant % 3}`, (mould) => {
        const arc = (x: number, y: number, long: number, thick: number) => mould.tube({ kind: "cotton", colour: "#d2e6ee" }, curve([x - long, y + long * 0.16, -0.4], [x, y - long * 0.2, 1.6], [x + long, y + long * 0.2, -0.4], 14), (share) => 0.3 + thick * Math.sin(share * Math.PI) ** 1.4, 9);
        arc(0, 0, 34, 3);
        if (variant % 3) arc(20, 12, 18, 2);
        if (variant % 3 === 2) arc(-28, -11, 15, 1.8);
    });

export const starfish = (variant: number): Mould =>
    model(`starfish${variant}`, (mould) => {
        for (let arm = 0; arm < 5; arm++) {
            const turn = (arm / 5) * whole + variant;
            mould.tube({ kind: "sand", colour: "#ffffff", tint: 1 }, curve([0, 0, 2.6], [Math.cos(turn) * 7, Math.sin(turn) * 7, 3], [Math.cos(turn + 0.16) * 14, Math.sin(turn + 0.16) * 14, 1.6], 6), (share) => 4.4 - share * 2.6, 9);
            for (let dot = 1; dot < 4; dot++) mould.ball({ kind: "clay", colour: white }, Math.cos(turn) * dot * 3.6, Math.sin(turn) * dot * 3.6, 6.4 - dot * 0.8, 0.8);
        }
    });

const crenels = (mould: Mould, skin: Skin, x: number, y: number, z: number, reach: number, teeth: number): void => {
    for (let tooth = 0; tooth < teeth; tooth++) mould.within(placed(moved(x, y, z), spun((tooth / teeth) * whole), moved(reach - 2.4, 0)), () => mould.box(skin, 0, 0, 0, 5.4, (reach * whole) / teeth / 1.75, 7, 1.4));
};
const banner = (mould: Mould, x: number, y: number, z: number, high: number): void => {
    mould.tube(timber, [[x, y, z - 4], [x, y, z + high]], 1.2, 6);
    mould.sheet({ kind: "cloth", colour: "#ffffff", tint: 2 }, 9, 5, (across, down) => [x + 1 + across * 21, y + Math.sin(across * 5) * 2.2, z + high - 1 - down * 14 * (1 - across * 0.8) - across * 5.6]);
};
const door = (mould: Mould, x: number, y: number, wide: number, high: number): void =>
    mould.within(placed(moved(x, y, 0), spun(Math.PI / 2, 0)), () => mould.slab({ kind: "painted", colour: "#6d4c33" }, [[[-wide, 0], [wide, 0], ...Array.from({ length: 9 }, (_, step): Flat => [Math.cos((step / 8) * Math.PI) * wide, high + Math.sin((step / 8) * Math.PI) * wide])]], -1.4, 2.4, 0.6));

export const sandCastle = (variant: number): Mould =>
    model(`sandCastle${variant}`, (mould) => {
        const sand: Skin = { kind: "sand", colour: "#ffffff", tint: 1 };
        const wet: Skin = { kind: "sand", colour: "#b9b4ae", tint: 1 };
        const ridges = eased([[66, -3], [64, 3], [58, 7.4], [52.6, 5], [51, 1.4], [47, 1.4], [45, 6], [42, 11], [0, 13]], [0, 3, 3, 2, 1, 1, 2, 3, 0], 3);
        mould.weave(72, ridges.length, (side, ring) => {
            const turn = (side / 72) * whole;
            const [reach, up, out, rise] = ridges[ring];
            const uneven = 1 + 0.035 * Math.sin(turn * 3 + variant * 2) + 0.03 * Math.sin(turn * 5 + variant) + 0.02 * Math.sin(turn * 9);
            mould.wear(up < 3 && reach > 40 && reach < 56 ? wet : sand);
            mould.corner(Math.cos(turn) * reach * uneven, Math.sin(turn) * reach * uneven, up + (reach > 53 ? 1.6 * Math.sin(turn * 7 + variant) * Math.sin(turn * 4) : 0), Math.cos(turn) * out, Math.sin(turn) * out, rise);
        }, true);
        const tower = (x: number, y: number, z: number, reach: number, high: number, teeth: number) => {
            mould.lathe(sand, x, y, z, eased([[0, 0], [reach * 1.12, 0], [reach * 0.94, high - 4], [reach * 1.06, high - 3], [reach * 1.06, high + 2], [0, high + 2]], [0, 1.6, 1.4, 1, 1.4, 0], 3), 30);
            crenels(mould, sand, x, y, z + high + 1, reach * 1.02, teeth);
        };
        const wall = (fromX: number, fromY: number, toX: number, toY: number, high: number) => {
            const [long, turn] = [Math.hypot(toX - fromX, toY - fromY), Math.atan2(toY - fromY, toX - fromX)];
            mould.within(placed(moved((fromX + toX) / 2, (fromY + toY) / 2, 10), spun(turn)), () => {
                mould.box(sand, 0, 0, 0, long, 13, high, 2);
                for (let tooth = 0; tooth < Math.floor(long / 11); tooth++) mould.box(sand, (tooth - (Math.floor(long / 11) - 1) / 2) * 11, 0, high - 2, 6, 13.4, 8, 1.4);
            });
        };
        const kind = variant % 5;
        if (kind === 0) {
            for (const [ax, ay, bx, by] of [[-34, -26, 34, -26], [-36, -26, -36, 24], [36, -26, 36, 24], [-34, 26, 34, 26]]) wall(ax, ay, bx, by, 20);
            tower(0, -4, 10, 20, 62, 9);
            for (const [x, y] of [[-36, -26], [36, -26], [-36, 26], [36, 26]]) tower(x, y, 8, 12.4, 36 + (x > 0 ? 6 : 0), 6);
            banner(mould, 0, -4, 74, 26);
            door(mould, 0, 34, 7, 10);
        } else if (kind === 1) {
            mould.lathe(sand, 0, -4, 8, eased([[0, 0], [44, 0], [37, 20], [31, 21], [27, 42], [21, 43], [17, 66], [0, 67]], [0, 3, 3, 3, 3, 3, 3, 0], 3), 44);
            mould.tube(wet, Array.from({ length: 60 }, (_, step): Vec => {
                const share = step / 59;
                const reach = mix(43, 17, share);
                return [Math.cos(share * whole * 2.4 + 1.2) * reach, -4 + Math.sin(share * whole * 2.4 + 1.2) * reach, 14 + share * 60];
            }), 4.6, 9);
            crenels(mould, sand, 0, -4, 74, 15, 8);
            banner(mould, 0, -4, 76, 26);
            door(mould, 2, 40, 8, 11);
            for (let window = 0; window < 5; window++) mould.ball({ kind: "painted", colour: "#6d4c33" }, Math.cos(window * 1.1 + 0.5) * 27, -4 + Math.sin(window * 1.1 + 0.5) * 27, 42, 2.6, 2.6, 3.8);
        } else if (kind === 2) {
            for (const [x, y, reach, high] of [[-24, -16, 19, 44], [20, -22, 21, 58], [30, 14, 16, 34], [-8, 18, 20, 40], [-38, 14, 13, 26]]) tower(x, y, 8, reach, high, 7);
            banner(mould, 20, -22, 70, 26);
            door(mould, -8, 39, 6, 9);
        } else if (kind === 3) {
            wall(-40, 18, 40, 18, 26);
            for (const [x, y, reach, high] of [[-42, 18, 15, 44], [42, 18, 15, 44], [0, -18, 24, 40]]) tower(x, y, 8, reach, high, 7);
            mould.lathe(sand, 0, -18, 48, eased([[0, 0], [20, 0], [2.4, 34], [0, 35]], [0, 1, 1, 0]), 28);
            banner(mould, 0, -18, 80, 24);
            door(mould, 0, 26, 9, 11);
        } else {
            for (const [x, y, z, wide, deep, high] of [[0, 0, 8, 84, 64, 18], [0, -4, 25, 58, 44, 18], [0, -8, 42, 34, 26, 18]]) {
                mould.box(sand, x, y, z, wide, deep, high, 3);
                for (let tooth = 0; tooth < Math.floor(wide / 13); tooth++) for (const side of [-1, 1]) mould.box(sand, x + (tooth - (Math.floor(wide / 13) - 1) / 2) * 13, y + side * (deep / 2 - 3), z + high - 1, 7, 6, 7, 1.4);
            }
            for (let step = 0; step < 5; step++) mould.box(wet, 0, 36 - step * 3.4, 8, 15, 6, 4 + step * 4, 1);
            banner(mould, 0, -8, 60, 28);
        }
        for (let shell = 0; shell < 9; shell++) {
            const turn = (shell / 9) * whole + variant;
            mould.ball({ kind: "enamel", colour: ["#f3b7b0", white, "#e8a85a"][(shell + variant) % 3] }, Math.cos(turn) * 58, Math.sin(turn) * 58, 8, 4, 3.4, 2.4);
        }
    });

export const tallShip = (): Mould =>
    model("tallShip", (mould) => {
        const sides = 40;
        const hull = (skin: Skin, grown: number, low: number, high: number) => {
            mould.wear(skin);
            mould.weave(sides, 8, (side, ring) => {
                const [turn, share] = [(side / sides) * whole, ring / 7];
                const [across, along] = [Math.cos(turn), Math.sin(turn)];
                const flare = grown * (0.66 + 0.34 * Math.sin(share * Math.PI * 0.5));
                const [nose, sheer] = [across > 0 ? 1 + 0.2 * across ** 3 : 1, 13 * Math.abs(across) ** 3 * share];
                mould.corner(across * 84 * flare * nose, along * 24 * (across > 0 ? 1 - 0.55 * across ** 2 : 1 - 0.1 * across ** 2) * flare, mix(low, high, share) + sheer, across * 0.4, along, 0.3);
            }, true);
        };
        hull({ kind: "wood", colour: "#7a4d30", along: 1 }, 1, -8, 34);
        hull({ kind: "enamel", colour: "#e2b04a" }, 1.045, 23, 27.4);
        hull({ kind: "painted", colour: "#8e5a38" }, 1.05, 33, 38);
        mould.within(placed(moved(0, 0, 32), sized(1, 1, 0.1)), () => mould.ball({ kind: "wood", colour: "#c79a63" }, 0, 0, 0, 82, 21, 20));
        mould.box({ kind: "wood", colour: "#8e5a38" }, -66, 0, 34, 34, 34, 18, 3);
        for (let port = 0; port < 5; port++) mould.box({ kind: "painted", colour: "#33241b" }, -44 + port * 22, 22, 11, 9, 5, 9, 1.6);
        for (let window = 0; window < 3; window++) mould.box({ kind: "glow", colour: "#ffdd94", glow: 0.35 }, -76 + window * 10, 17, 40, 6, 1.6, 7, 0.8);
        mould.tube(timber, [[80, 0, 46], [104, 0, 62], [122, 0, 72]], 2.6, 8);
        const canvas: Skin = { kind: "cloth", colour: "#efe4d0" };
        for (const [mast, tall, wide] of [[-40, 150, 25], [6, 178, 32], [50, 146, 25]]) {
            mould.post(timber, mast, 0, 30, 3.2, tall, 1, 1.9);
            for (const [low, high, share] of [[24, 70, 1], [76, 112, 0.84], [117, 146, 0.62]]) {
                if (low + 34 > tall) continue;
                const top = Math.min(high, tall - 6) + 30;
                mould.tube(timber, [[mast - wide * share, 3, top + 1], [mast + wide * share, 3, top + 1]], 1.6, 7);
                const strips = low === 24 ? 5 : 1;
                for (let strip = 0; strip < strips; strip++) mould.sheet(strip % 2 ? { kind: "cloth", colour: "#d8604f" } : canvas, strips > 1 ? 4 : 13, 10, (side, down) => {
                    const across = (strip + side) / strips;
                    return [mast + (across - 0.5) * 2 * wide * share * (1 + down * 0.14), 4 + 17 * Math.sin(down * Math.PI * 0.86) * Math.sin(across * Math.PI * 0.86 + 0.22), mix(top, low + 30, down) + 6 * Math.sin(across * Math.PI) * down];
                });
            }
            mould.sheet({ kind: "cloth", colour: "#d6453d" }, 9, 4, (across, down) => [mast + 1 + across * 24, Math.sin(across * 5.4) * 2.4, tall + 33 - down * 10 * (1 - across * 0.6) - across * 3]);
        }
        mould.sheet(canvas, 9, 9, (across, down) => [mix(60, 114 - down * 44, across), 4 * Math.sin(across * Math.PI), mix(144, mix(52, 68, across), down)]);
        for (const [x, tall] of [[-40, 150], [6, 178], [50, 146]]) for (const side of [-19, 19]) mould.tube({ kind: "cloth", colour: "#6b4a34" }, [[x + side, 18, 34], [x, 1, tall + 12]], 0.6, 4);
    });

export const cutter: Build = (toys) =>
    toys.upright(0, 14, 0, () => {
        const { loose } = toys;
        loose.wear({ kind: "painted", colour: "#3f6f96" });
        const hull = (skin: Skin, grown: number, low: number, high: number) => {
            loose.wear(skin);
            loose.weave(36, 7, (side, ring) => {
                const [turn, share] = [(side / 36) * whole, ring / 6];
                const [across, along] = [Math.cos(turn), Math.sin(turn)];
                const flare = grown * (0.7 + 0.3 * Math.sin(share * Math.PI * 0.5));
                loose.corner(across * 48 * flare * (across > 0 ? 1 + 0.16 * across ** 3 : 1), along * 20 * flare * (across > 0 ? 1 - 0.6 * across ** 2 : 1 - 0.1 * across ** 2), mix(low, high, share) + 8 * Math.abs(across) ** 3 * share, across * 0.45, along, 0.32);
            }, true);
        };
        hull({ kind: "painted", colour: "#3f6f96" }, 1, -4, 20);
        hull({ kind: "painted", colour: "#d6473f" }, 0.9, -6, 4);
        hull({ kind: "painted", colour: white }, 1.06, 18, 22.6);
        loose.within(placed(moved(0, 0, 17), sized(1, 1, 0.1)), () => loose.ball({ kind: "wood", colour: "#c79a63" }, 0, 0, 0, 46, 17, 10));
        loose.box({ kind: "painted", colour: white }, -12, 0, 17, 30, 24, 26, 3);
        loose.box({ kind: "painted", colour: "#d6473f" }, -12, 0, 42, 36, 30, 5, 2.2);
        for (const x of [-20, -5]) loose.box({ kind: "glass", colour: "#4f7f98" }, x, 11.6, 27, 9.4, 2.4, 9.4, 1.4);
        loose.post({ kind: "enamel", colour: "#33404c" }, -18, 0, 45, 4.4, 13, 1);
        loose.post(timber, 18, 0, 16, 1.8, 56, 0.8, 1.2);
        loose.tube(timber, [[18, 0, 30], [44, 0, 46]], 1.2, 6);
        loose.sheet({ kind: "cloth", colour: "#f0b23e" }, 8, 4, (across, down) => [19 + across * 21, Math.sin(across * 5) * 2, 70 - down * 12 * (1 - across * 0.8) - across * 4]);
        for (const [x, y] of [[24, 6], [31, -3], [27, -8]]) loose.ball({ kind: "enamel", colour: "#e2743d" }, x, y, 21, 4.4);
        loose.within(placed(moved(-12, 14.4, 23), spun(Math.PI / 2, 0)), () => buoy(loose, 5));
    });

const fan = ({ loose }: Diorama, colour: string, size: number, down: number, ear: string): void => {
    const [ribs, columns, rows] = [9, 73, 12];
    loose.within(moved(0, down * size), () => {
        loose.sheet({ kind: "enamel", colour }, columns, rows, (across, out) => {
            const turn = (across - 0.5) * 2.36;
            const edge = 1.56 - 0.36 * (Math.abs(turn) / 1.18) ** 2.6;
            const wave = Math.cos(across * (ribs - 1) * whole);
            const reach = mix(0.14, edge + 0.035 * wave, out) * size;
            const dome = size * 0.42 * Math.sin(Math.min(1, out * 1.06) * Math.PI * 0.93) ** 0.7 * (1 - 0.35 * (turn / 1.18) ** 2);
            return [Math.sin(turn) * reach, (0.55 * size - Math.cos(turn) * reach), 1 + dome + wave * size * 0.036 * Math.sin(out * Math.PI * 0.9 + 0.2)];
        }, -1);
        for (const side of [-1, 1]) loose.ball({ kind: "enamel", colour: ear }, side * size * 0.3, size * 0.47, 2, size * 0.22, size * 0.15, size * 0.14);
        loose.ball({ kind: "enamel", colour: ear }, 0, size * 0.44, 4, size * 0.2, size * 0.17, size * 0.16);
    });
};

export const seaShell = (worth: number): Build => (toys) => {
    const { loose } = toys;
    toys.facing(0, 0, 3, () => {
        if (worth === 1) return fan(toys, "#efdcb8", 17.8, 0, "#e2c795");
        if (worth === 3) return fan(toys, "#f0806c", 24, 0, "#dc6654");
        if (worth === 2)
            return loose.within(spun(0.42), () => {
                loose.within(placed(moved(0, 0, 7), spun(Math.PI / 2, 1)), () => {
                    loose.lathe({ kind: "enamel", colour: "#d2904d" }, 0, 0, 0, eased([[0, -27], [5, -24], [14, -10], [16.4, 1], [12.6, 7], [12.8, 9], [9, 13.4], [9, 15.4], [5.6, 19], [5.4, 20.6], [2.4, 24], [0, 27]], [0, 2, 6, 5, 1.6, 2, 1.4, 1.6, 1.2, 1.2, 1, 0], 4), 30);
                    for (const [up, reach] of [[-6, 15.2], [-13, 12.4], [2.4, 16.6], [10, 12.6], [16.4, 8.8]]) loose.lathe({ kind: "enamel", colour: "#8f5427" }, 0, 0, up, eased([[reach - 1, 0], [reach + 0.35, 0], [reach + 0.35, 1.8], [reach - 1, 1.8]], 0.5), 30);
                });
                loose.within(placed(moved(-9, 5, 15.6), spun(-0.16)), () => {
                    loose.ball({ kind: "enamel", colour: "#f6dfc0" }, 0, 0, 0, 14, 6.6, 4.6);
                    loose.ball({ kind: "enamel", colour: "#b8694a" }, 0, 0.6, 2.4, 10.4, 3.8, 3);
                });
            });
        fan(toys, "#8ea7c0", 21, -0.36, "#7189a6");
        loose.ball({ kind: "enamel", colour: "#6f87a3" }, 0, 9, 4, 24, 12, 5);
        loose.ball({ kind: "enamel", colour: "#d7e4ef" }, 0, 7.4, 6.6, 19.6, 8.8, 4);
        loose.ball({ kind: "enamel", colour: "#f7f0e2" }, 0, 2.6, 15, 10);
    });
};

export const gullPhases = 10;
export const gull = (phase: number): Build => (toys) => {
    const { loose } = toys;
    const beat = Math.sin((phase / gullPhases) * whole);
    loose.within(sized(1.12), () => {
        loose.blob({ kind: "clay", colour: "#f2efe9" }, 0, 0, 8, 13, 5.6, 5.4, 0.04, 1, 1.2, 22);
        loose.ball({ kind: "clay", colour: "#f7f4ee" }, 11.4, 0, 10.4, 5, 4.4, 4.4);
        loose.tube({ kind: "enamel", colour: "#e8993a" }, [[15.4, 0, 10], [20.4, 0, 9]], (share) => 1.7 - share, 6);
        for (const side of [-1, 1]) {
            loose.ball({ kind: "enamel", colour: "#2c2c30" }, 13.6, side * 3.3, 12, 0.9);
            loose.sheet({ kind: "clay", colour: "#c3ccd4" }, 13, 7, (out, chord) => {
                const lift = beat * 11 * out ** 1.4 + 5 * Math.sin(out * Math.PI * 0.8);
                const wide = 6.6 * (1 - out ** 2.4 * 0.86);
                return [2 - out ** 1.5 * 9 + (0.5 - chord) * 2 * wide, side * (3 + out * (27 - Math.abs(beat) * 3)), 9 + lift + Math.sin(chord * Math.PI) * 1.4 * (1 - out)];
            }, side);
            loose.sheet({ kind: "clay", colour: "#3f434a" }, 5, 5, (far, chord) => {
                const out = 0.82 + far * 0.18;
                const lift = beat * 11 * out ** 1.4 + 5 * Math.sin(out * Math.PI * 0.8);
                const wide = 6.8 * (1 - out ** 2.4 * 0.86);
                return [2 - out ** 1.5 * 9 + (0.5 - chord) * 2 * wide, side * (3 + out * (27.6 - Math.abs(beat) * 3)), 9.4 + lift + Math.sin(chord * Math.PI) * 1.4 * (1 - out)];
            }, side);
        }
        loose.sheet({ kind: "clay", colour: "#e8e6e0" }, 5, 5, (far, side) => [-9 - far * 10, (side - 0.5) * (5 + far * 9), 8 + Math.sin(side * Math.PI) * 1.4]);
    });
};

export const flamingo = (): Mould =>
    model("flamingo", (mould) => {
        const pink: Skin = { kind: "enamel", colour: "#ee86a4" };
        mould.within(sized(1.16, 0.94, 1), () => mould.tube(pink, Array.from({ length: 41 }, (_, step): Vec => [Math.cos((step / 40) * whole) * 25, Math.sin((step / 40) * whole) * 25, 7]), 9.4, 18));
        for (const side of [-1, 1]) for (let feather = 0; feather < 3; feather++) mould.within(placed(moved(-9 - feather * 7, side * (23.4 - feather * 1.4), 13 - feather * 1.2), spun(side * 0.16)), () => mould.ball({ kind: "enamel", colour: ["#f4a3ba", "#ee86a4", "#dd6b8d"][feather] }, 0, 0, 0, 11, 5.4, 5));
        mould.tube(pink, curve([28, 0, 8], [52, 0, 34], [30, 0, 58], 12), (share) => 6.4 - share * 1.4, 14);
        mould.ball(pink, 31, 1, 61, 8.4, 7, 7);
        mould.tube({ kind: "enamel", colour: white }, [[36, 1, 61], [44, 1, 58]], 3.8, 10);
        mould.tube({ kind: "enamel", colour: "#33312f" }, [[43, 1, 58.4], [47, 1, 52.6]], (share) => 3.6 - share * 1.6, 10);
        mould.ball({ kind: "enamel", colour: "#33312f" }, 33, 7.4, 63, 1.3);
        mould.tube(pink, [[-34, 0, 9], [-44, 0, 18]], (share) => 6 - share * 3.6, 10);
    });

export const marker = (): Mould =>
    model("marker", (mould) => {
        mould.lathe({ kind: "enamel", colour: "#d6473f" }, 0, 0, 0, eased([[0, -4], [17, -4], [19, 4], [15, 11], [0, 12]], [0, 3, 4, 3, 0], 4), 34);
        for (const [z, reach, colour] of [[11, 10.6, white], [23, 8.6, "#d6473f"], [35, 6.4, white]] as const) mould.lathe({ kind: "enamel", colour }, 0, 0, z, eased([[0, 0], [reach, 0], [reach - 1.8, 12], [0, 12]], 0.6), 26);
        mould.ball({ kind: "glow", colour: "#ffd97a", glow: 0.3 }, 0, 0, 51, 5.4);
    });

export const foamKinds = 6;
export const foam = (variant: number): Build => ({ loose }) => {
    const puffs = 8 + (variant % 4);
    for (let puff = 0; puff < puffs; puff++) {
        const [turn, out, reach] = [puff * 2.4 + variant, Math.sqrt((puff + 0.3) / puffs) * 15, 4 + 7 * chance(variant, puff) ** 1.6];
        loose.blob({ kind: "cotton", colour: puff % 3 ? "#e9f2f3" : "#f4f9f8" }, Math.cos(turn) * out * 1.1, Math.sin(turn) * out * 0.84 + 1, 1.2, reach * 1.12, reach, reach * 0.44, 0.16, puff + variant * 5, 1.6, 18);
    }
};

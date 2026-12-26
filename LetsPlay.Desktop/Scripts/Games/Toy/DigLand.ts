import { bone, both, clay, cut, egg, gloss, limb, sculpt, sides } from "./Clay.ts";
import { person } from "./Folk.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { iron, luck, whole } from "./Props.ts";
import { of } from "./Outdoors.ts";
import type { Build } from "./Toys.ts";

const [ivory, worn, dim] = [clay("#e6d3aa"), clay("#cdb287"), clay("#4f3a2c")];
const wood: Skin = { kind: "wood", colour: "#b07c4c" };
const rope: Skin = { kind: "cotton", colour: "#ead9b8" };
const sands = ["#e3bd94", "#c98f60", "#a4603c", "#dcb48a", "#7c4c33", "#4a3324"] as const;

export const tailBone = (variant: number): Mould =>
    model(`dig tail bone${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const out = [20, 18, 19][kind];
        sculpt(mould, kind === 1 ? worn : ivory, 1.5, [
            egg(-1, 0, 6, 8.4, 7.4, 7, 3),
            bone([-7, 0, 6], [7, 0, 6], 6.6, 5.8, 3),
            ...both((side) => (kind === 2 && side > 0 ? [bone([0, 5, 6], [-1, 11, 5], 3.4, 2.8, 3)] : limb(curve([1, side * 5, 6], [0, side * 12, 7], [-5, side * out, 3], 4), 3.5, 1.9, 3))),
            ...limb(curve([1, 0, 11], [-1, 0, 18], [-7, 0, 21 + kind], 4), 3.2, 1.8, 3),
            cut(egg(9, 0, 6, 3, 4, 4, 1)),
        ]);
    });

export const dinoSkull = (): Mould =>
    model("dig dinosaur skull", (mould) => {
        sculpt(
            mould,
            ivory,
            2,
            [
                egg(-4, 0, 21, 25, 24, 17, 6),
                egg(-19, 0, 24, 13, 17, 13, 6),
                ...limb([[14, 0, 19], [44, 0, 15], [76, 0, 11]], 16, 11.6, 8),
                egg(80, 0, 12, 11, 12.4, 8.4, 5),
                ...both((side) => [bone([-8, side * 15, 36], [16, side * 13, 31], 5.6, 4, 4), bone([-10, side * 21, 16], [30, side * 15, 11], 6, 5, 5), cut(egg(3, side * 19, 26, 9.4, 9, 9.6, 2)), cut(egg(33, side * 14, 21, 8, 5, 5, 2)), cut(egg(76, side * 6, 20, 4.4, 2.8, 4, 1.4)), cut(egg(-24, side * 12, 32, 7, 5, 6, 2))]),
            ],
            [{ skin: worn, lumps: [egg(-20, 0, 12, 30, 40, 12, 0), egg(40, 0, 2, 60, 30, 7, 0)] }],
        );
        for (const side of sides) {
            mould.ball(dim, 3, side * 13, 24, 8, 6, 8);
            mould.ball(dim, 33, side * 9, 20, 6.6, 3.6, 4);
            for (let tooth = 0; tooth < 7; tooth++) {
                const [x, long] = [22 + tooth * 9.4, [11, 15, 12, 17, 13, 18, 14][tooth]];
                const at = 13 - Math.max(0, tooth - 4) * 0.4;
                mould.tube(gloss(tooth % 3 ? "#f3e3bd" : "#dfc795"), curve([x, side * at, 9], [x + 1, side * (at + long * 0.42), 6], [x + 4, side * (at + long * 0.62), -2], 6), (share) => 3.1 * (1 - share) ** 0.7 + 0.3, 8);
            }
        }
        for (const y of [-7, -2.4, 2.4, 7]) mould.tube(gloss("#f3e3bd"), curve([88, y, 9], [96, y * 1.1, 6], [99, y * 1.2, -2], 6), (share) => 2.9 * (1 - share) ** 0.7 + 0.3, 8);
        for (const [from, by, to] of [[[-26, -6, 36], [-14, -9, 39], [-6, -5, 39]], [[52, 4, 26], [58, 1, 25], [64, 5, 22]]] as const) mould.tube(dim, curve(from, by, to, 6), 0.6, 5);
    });

const dinoTooth = (): Mould =>
    model("dig dinosaur tooth", (mould) => {
        mould.tube(gloss("#f3e3bd"), curve([-4, 0, 5], [14, -2, 6], [26, 6, 3], 10), (share) => 5.4 * (1 - share) ** 0.62 + 0.3, 14);
        mould.tube(worn, curve([-15, 3, 4], [-9, 0.6, 5], [-3, 0, 5], 5), (share) => 4.2 + 1.2 * share, 14);
    });

const shell = (mould: Mould, high: number, seed: number): void => {
    mould.lathe(clay("#e6d3ab"), 0, 0, 0, eased([[0, 0], [high * 0.2, high * 0.02], [high * 0.4, high * 0.34], [high * 0.3, high * 0.76], [0, high]], [0, high * 0.2, high * 0.3, high * 0.26, 0], 5), 24);
    const reachAt = (up: number) => high * 0.355 * Math.sin(Math.acos(Math.min(1, Math.abs(up - 0.42) / (up > 0.42 ? 0.58 : 0.42)))) ;
    for (let spot = 0; spot < 11; spot++) {
        const [up, turn, reach] = [0.18 + ((spot * 0.618) % 1) * 0.66, spot * 2.4 + seed, high * (0.05 + 0.045 * luck(spot, seed))];
        mould.within(placed(moved(Math.cos(turn) * reachAt(up), Math.sin(turn) * reachAt(up), up * high), spun(turn)), () => mould.ball(clay(spot % 3 ? "#a8643f" : "#7f4a33"), 0, 0, 0, reach * 0.3, reach, reach * 1.1));
    }
};
export const spottedEgg = (isCracked: boolean): Mould =>
    model(`dig egg ${isCracked}`, (mould) => {
        shell(mould, 23, isCracked ? 3 : 1);
        if (!isCracked) return;
        const crack: Vec[] = [[-7, 5.2, 15], [-4, 7.4, 13], [-1.6, 7.6, 16.4], [1.4, 8, 13.4], [4, 7, 16.6], [7, 5.4, 14]];
        mould.tube(dim, crack, 0.75, 6);
        mould.tube(dim, [[1.4, 8, 13.4], [2.2, 8.4, 9.6], [0.6, 8.6, 7]], 0.6, 5);
    });
export const digNest = (): Mould =>
    model("dig nest", (mould) => {
        mould.lathe({ kind: "sand", colour: "#b98458" }, 0, 0, -2, eased([[0, 5], [12, 5], [17, 10], [22, 9], [28, 0]], [0, 3, 3, 4, 0], 4), 34);
        for (let straw = 0; straw < 46; straw++) {
            const [turn, reach, long] = [straw * 2.4, 14 + 9 * luck(straw, 3), 8 + 7 * luck(5, straw)];
            const lie = turn + Math.PI / 2 + 1.1 * (luck(straw, 7) - 0.5);
            const [x, y] = [Math.cos(turn) * reach, Math.sin(turn) * reach];
            const up = 9.4 - Math.abs(reach - 18) * 0.6;
            mould.tube({ kind: "felt", colour: of(["#d9bd7a", "#b8925a", "#e6d09a", "#98744a"], straw) }, [[x - Math.cos(lie) * long, y - Math.sin(lie) * long, up - 3], [x, y, up + 1.4], [x + Math.cos(lie) * long, y + Math.sin(lie) * long, up - 3]], 0.75, 5);
        }
    });

const finds: readonly ((mould: Mould) => void)[] = [
    (mould) => {
        mould.tube(ivory, [[-7, 0, 2.4], [0, 0.8, 3], [7, 0, 2.4]], (share) => 1.7 + 1.2 * Math.abs(share - 0.5), 9);
        for (const end of sides) for (const side of sides) mould.ball(ivory, end * 8, side * 1.9, 2.4, 2.7, 2.5, 2.4);
    },
    (mould) => {
        const coil: Vec[] = Array.from({ length: 40 }, (_, step) => [Math.cos(step * 0.36) * (0.6 + step * 0.16), Math.sin(step * 0.36) * (0.6 + step * 0.16), 2.2]);
        mould.tube(clay("#c99a78"), coil, (share) => 0.6 + 2.2 * share, 9);
        for (let line = 0; line < 13; line++) {
            const [turn, far] = [6 + line * 0.62, 3.4 + line * 0.24];
            mould.tube(clay("#8a5844"), [[Math.cos(turn) * far, Math.sin(turn) * far, 4.4], [Math.cos(turn) * (far + 2.8), Math.sin(turn) * (far + 2.8), 3.6]], 0.4, 5);
        }
    },
    (mould) => mould.tube(gloss("#e8d3a4"), curve([-7, 2, 3], [0, -3, 3.4], [8, 2, 1.4], 8), (share) => 2.9 * (1 - share) ** 0.6 + 0.3, 10),
    (mould) => {
        mould.tube(worn, curve([-6, 4, 2], [-1, -5, 2.4], [7, 1, 2], 10), (share) => 1.9 - 0.8 * share, 9);
        mould.ball(worn, -6, 4, 2.2, 2.8, 2.6, 2.4);
    },
];
export const digFind = (variant: number): Mould => model(`dig find${variant % 4}`, finds[variant % 4]);

export const sieve = (): Mould =>
    model("dig sieve", (mould) => {
        mould.lathe(wood, 0, 0, 0, eased([[17.4, 0], [20, 0], [20.4, 9], [18.2, 9], [17.4, 2]], [0.6, 1, 1, 0.6, 0]), 40);
        mould.lathe({ kind: "cotton", colour: "#8d7a68" }, 0, 0, 2, eased([[0, 0], [17.8, 0]], 0), 32);
        for (let wire = -4; wire <= 4; wire++) {
            const [at, half] = [wire * 3.9, Math.sqrt(17.6 ** 2 - (wire * 3.9) ** 2)];
            mould.tube({ kind: "metal", colour: "#c9bfae" }, [[at, -half, 2.8], [at, half, 2.8]], 0.5, 5);
            mould.tube({ kind: "metal", colour: "#c9bfae" }, [[-half, at, 2.8], [half, at, 2.8]], 0.5, 5);
        }
        mould.blob({ kind: "sand", colour: sands[1] }, 4, -3, 2, 9.4, 8, 5, 0.2, 4, 1.6, 20);
        for (const [x, y, reach] of [[-8, 4, 2.4], [-4, 9, 1.8], [10, 6, 2]]) mould.blob(clay("#8f6f5a"), x, y, 4, reach, reach * 0.8, reach * 0.8, 0.2, x, 1.4, 9);
        mould.within(placed(moved(-5, -5, 4), spun(0.5), sized(0.8)), () => finds[0](mould));
    });
export const fossilCrate = (): Mould =>
    model("dig fossil crate", (mould) => {
        const [wide, deep, high] = [40, 28, 15];
        mould.box({ ...wood, colour: "#8f6138" }, 0, 0, 0, wide - 2, deep - 2, 5, 0.8);
        for (let slat = 0; slat < 2; slat++) {
            for (const side of sides) {
                mould.box({ ...wood, colour: slat ? "#c18d58" : "#b07c4c" }, 0, side * (deep / 2), 1 + slat * 7.4, wide + 2, 2.4, 6.4, 0.9);
                mould.box({ ...wood, colour: slat ? "#b98450" : "#a87446", along: 1 }, side * (wide / 2), 0, 1 + slat * 7.4, 2.4, deep, 6.4, 0.9);
            }
        }
        for (const x of sides) for (const y of sides) mould.box({ ...wood, along: 2 }, x * (wide / 2 - 1.6), y * (deep / 2 - 1.6), 0, 3.4, 3.4, high + 1.4, 0.8);
        for (let straw = 0; straw < 34; straw++) {
            const [x, y, turn] = [((straw * 0.7548) % 1) * 33 - 16.5, ((straw * 0.5698) % 1) * 20 - 10, straw * 2.4];
            mould.tube({ kind: "felt", colour: of(["#e2c884", "#cfae68", "#f0dca2"], straw) }, [[x - Math.cos(turn) * 5, y - Math.sin(turn) * 4, 9], [x, y, 12.6], [x + Math.cos(turn) * 5, y + Math.sin(turn) * 4, 9.4]], 0.8, 5);
        }
        mould.within(placed(moved(0, 0, 14), spun(-0.24)), () => {
            mould.tube({ kind: "cotton", colour: "#f1e8d6" }, curve([-15, 1, 0], [2, -4, 2], [17, 4, 1], 12), (share) => 6.4 * (1 - share) ** 0.5 + 1.8, 16);
            for (const [x, y, reach] of [[-11, 0, 7.5], [-3, -1.2, 6.9], [5, -0.4, 6]]) mould.within(placed(moved(x, y, 1), spun(Math.PI / 2, 1)), () => mould.lathe(clay("#b5553c"), 0, 0, -0.8, eased([[reach - 0.6, 0], [reach, 0.8], [reach - 0.6, 1.6]], 0.4), 22));
        });
    });

export const digPeg = (): Mould =>
    model("dig peg", (mould) => {
        mould.lathe({ ...wood, along: 2 }, 0, 0, -3, eased([[0, 0], [2.3, 0], [2.6, 15], [1.8, 17], [0, 17.4]], [0, 0.4, 1, 0.8, 0]), 12);
        mould.lathe(rope, 0, 0, 5, eased([[2.4, 0], [3.4, 1.2], [2.4, 2.6], [3.3, 3.8], [2.4, 5]], [0, 0.8, 0.4, 0.8, 0]), 14);
    });

export const flagSteps = 8;
export const digFlag = (step: number): Build => ({ loose }) => {
    loose.tube({ ...wood, colour: "#8d623c" }, [[0, 0, 0], [0.4, 0, 46]], 1.2, 7);
    loose.ball(gloss("#e8b448"), 0.4, 0, 47, 1.9);
    const phase = (step / flagSteps) * whole;
    loose.sheet({ kind: "cotton", colour: "#d8452f" }, 12, 6, (across, down) => [1 + across * 25, 3.4 * across * Math.sin(across * 5.4 - phase), 44 - 15 * down * (1 - across) - 7.5 * across + 1.8 * across * Math.sin(across * 4 - phase + 1)]);
};

export const explorerSteps = 4;
export const explorer = (step: number): Build => (toys) => {
    const sweep = [-5, 0, 5, 0][step % explorerSteps];
    const [elbow, hand]: Vec[] = [[6, 7 + sweep * 0.3, 16], [13, 4 + sweep, 13]];
    toys.put(person({ legs: "floor", shirt: "#c9a468", trousers: "#7a6548", shoes: "#5b3d2a", head: "straw", hat: "#e2bd74", skin: "#ecb98f", glasses: true, hands: [[[6, -8, 14], [11, -8, 7]], [elbow, hand]] }), 0, -8, { turn: Math.PI / 2 });
    toys.put(dinoTooth(), -3, 15, { size: 0.9, turn: -0.12 });
    toys.loose.tube({ ...wood, colour: "#a5512f" }, [[-3 - sweep, 5, 11], [-3 - sweep, 9, 9]], 1.2, 7);
    toys.loose.tube({ kind: "felt", colour: "#f0e2c4" }, [[-3 - sweep, 9, 9], [-3 - sweep, 13, 6.4]], (share) => 1.5 + 1.5 * share, 8);
};

const pitHalf = 53;
const pitRound = 14;
const pitDeep = 32;
const rimOf = (count: number): Flat[] =>
    Array.from({ length: count }, (_, side): Flat => {
        const turn = (side / count) * whole;
        const [ax, ay] = [Math.cos(turn), Math.sin(turn)];
        const inner = pitHalf - pitRound;
        const flat = pitHalf / Math.max(Math.abs(ax), Math.abs(ay));
        const [x, y] = [ax * flat, ay * flat];
        if (Math.abs(x) <= inner || Math.abs(y) <= inner) return [x, y];
        const along = Math.abs(ax) * inner + Math.abs(ay) * inner;
        const far = along + Math.sqrt(along ** 2 - 2 * inner ** 2 + pitRound ** 2);
        return [ax * far, ay * far];
    });
const frontAt = (x: number): number => {
    const over = Math.abs(x) - (pitHalf - pitRound);
    return over <= 0 ? pitHalf : pitHalf - pitRound + Math.sqrt(Math.max(0, pitRound ** 2 - over ** 2));
};
export const holeSorts = 4;
export const digHole = (variant: number): Build => ({ loose }) => {
    const rim = rimOf(96);
    const bands: readonly (readonly [number, string])[] = [[0, sands[0]], [0.1, sands[0]], [0.12, sands[1]], [0.34, sands[1]], [0.37, sands[2]], [0.55, sands[2]], [0.58, sands[3]], [0.66, sands[3]], [0.69, sands[4]], [1, "#4b3223"]];
    const wallAt = (side: number, deep: number): Vec => {
        const [x, y] = rim[side % rim.length];
        const inset = 1 - 0.13 * deep - 0.03 * lumps(x / 9, y / 9 + variant * 3, deep * 4) * Math.min(1, deep * 6);
        return [x * inset, Math.min(y * inset, frontAt(x * inset) - 0.75 * pitDeep * deep), -pitDeep * deep];
    };
    for (let band = 1; band < bands.length; band++) {
        loose.wear({ kind: "sand", colour: bands[band][1] });
        loose.weave(rim.length, 2, (side, row) => {
            const [x, y] = rim[side % rim.length];
            const sway = 0.05 * Math.sin(x / 19 + variant) * Math.sin(Math.PI * bands[band - 1 + row][0]);
            loose.corner(...wallAt(side, bands[band - 1 + row][0] + sway), -x / pitHalf, -y / pitHalf, 0.5);
        }, true);
    }
    loose.wear({ kind: "sand", colour: "#36271c" });
    loose.weave(rim.length, 7, (side, ring) => {
        const [x, y] = wallAt(side, 1);
        const share = ring / 6;
        loose.corner(x * share, y * share - 5 * (1 - share), -pitDeep + 1.6 * lumps((x * share) / 9 + variant * 5, (y * share) / 9, 3), 0.5 * lumps((x * share) / 6, (y * share) / 6, variant), 0.5 * lumps((y * share) / 6, (x * share) / 6, variant + 4), 1);
    }, true);
    for (let clod = 0; clod < 9; clod++) {
        const [turn, reach] = [clod * 2.4 + variant, 1.2 + 2.2 * luck(clod, variant)];
        const [x, y] = [Math.cos(turn) * (20 + 17 * luck(variant, clod)), Math.sin(turn) * 24 - 6];
        loose.blob({ kind: "sand", colour: of(["#4a3526", "#5a412d", "#3f2d20"], clod) }, x, y, -pitDeep + 1, reach * 1.3, reach, reach, 0.24, clod, 1.5, 9);
    }
    for (let clod = 0; clod < 11; clod++) {
        const side = Math.floor(((clod * 0.618 + variant * 0.17) % 1) * rim.length);
        const [x, y] = rim[side];
        const reach = 0.8 + 3.4 * luck(clod + 9, variant) ** 2;
        if (y < 44) loose.blob({ kind: "sand", colour: of([sands[0], sands[1], "#d6a679"], clod) }, x * 0.985, y * 0.985, 0, reach * 1.3, reach, reach * 0.8, 0.2, clod + variant, 1.5, 9);
    }
};
export const heapSorts = 6;
export const digHeap = (variant: number): Build => (toys) => {
    const { loose } = toys;
    const [at, wide, high] = [[-20, 30, 13], [22, 27, 12], [-6, 36, 10], [25, 24, 14], [-24, 26, 14], [12, 32, 12]][variant];
    for (let lump = 0; lump < 7; lump++) {
        const [aside, share] = [((lump * 0.618 + 0.2) % 1) * 2 - 1, 0.62 + 0.38 * luck(lump, variant)];
        const near = 1 - aside * aside * 0.72;
        loose.blob({ kind: "sand", colour: of(["#c08b5e", "#cd9c6e", "#b57f54"], lump + variant) }, at + aside * wide * 0.66, 50 + 3 * luck(variant, lump), -1, wide * 0.44 * share, 7.4 * share, high * near * share, 0.3, variant * 7 + lump, 2.4, 26);
    }
    for (let clod = 0; clod < 18; clod++) {
        const reach = 0.9 + 1.7 * luck(clod, variant + 3) ** 2 * 2;
        const aside = ((clod * 0.7548 + variant * 0.3) % 1) * 2 - 1;
        loose.blob({ kind: "sand", colour: of([sands[1], "#a86f48", sands[3], "#d9ac7e"], clod) }, at + aside * wide * 1.24, 53 + 5 * ((clod * 0.5698) % 1), Math.max(0, high * (0.7 - Math.abs(aside)) * 0.8), reach * 1.2, reach, reach * 0.9, 0.24, clod + 11, 1.5, 8);
    }
    if (variant > 3) toys.put(digFind(variant - 4), at + 3 * (variant - 4.5), 54, { size: 1.08, z: high * 0.78, turn: variant === 4 ? -0.36 : 0.4, leaning: 0 });
};
export const digScrape: Build = ({ loose }) => {
    loose.lathe({ kind: "sand", colour: "#5d4230" }, 0, 0, 0, eased([[0, 0], [22, 0.4], [33, 3]], [0, 6, 0], 4), 44);
    loose.lathe({ kind: "sand", colour: "#96643f" }, 0, 0, 0, eased([[33, 3], [39, 6]], 0), 44);
    loose.lathe({ kind: "sand", colour: "#c08a5c" }, 0, 0, 0, eased([[39, 6], [43, 6.6], [48, 0]], [0, 3, 0], 4), 44);
    for (let clod = 0; clod < 22; clod++) {
        const [turn, reach] = [clod * 2.4, 1.6 + 2.6 * luck(clod, 2)];
        loose.blob({ kind: "sand", colour: of([sands[1], sands[3], "#a86f47"], clod) }, Math.cos(turn) * (42 + 5 * luck(3, clod)), Math.sin(turn) * (42 + 5 * luck(3, clod)), 4, reach * 1.3, reach, reach, 0.24, clod, 1.5, 9);
    }
};
export const digLantern = (): Mould =>
    model("dig lantern", (mould) => {
        mould.lathe(iron, 0, 0, 0, eased([[0, 0], [6, 0], [6, 2.4], [3, 4], [0, 4]], 0.6), 18);
        mould.lathe({ kind: "glow", colour: "#ffd98a", glow: 0.3 }, 0, 0, 4, eased([[0, 0], [4, 0], [4.4, 9], [0, 10]], [0, 1, 1.4, 0]), 18);
        mould.lathe(iron, 0, 0, 13.4, eased([[0, 0], [5.4, 0], [2, 4], [0, 4.6]], 0.6), 18);
        for (const turn of [0.6, 2.2, 3.7, 5.3]) mould.tube(iron, [[Math.cos(turn) * 5, Math.sin(turn) * 5, 2], [Math.cos(turn) * 5, Math.sin(turn) * 5, 14]], 0.6, 5);
        mould.tube(iron, curve([-4, 0, 15], [0, 0, 28], [4, 0, 15], 8), 0.6, 5);
    });

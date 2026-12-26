import { clay, gloss, mixed } from "./Clay.ts";
import type { Look } from "./Folk.ts";
import { handOf, headOf } from "./Folk.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { brass, facade, luck, whole } from "./Props.ts";

const steel: Skin = { kind: "metal", colour: "#8b8f9e" };
const dark: Skin = { kind: "clay", colour: "#2b2d3a" };
const yellow = gloss("#d49a2f");
const warm: Skin = { kind: "glow", colour: "#ffd08a", glow: 0.34 };
const lamp: Skin = { kind: "glow", colour: "#fff0cc", glow: 0.6 };
const turned = (mould: Mould, skin: Skin, x: number, y: number, ridges: readonly Flat[], round: number | readonly number[] = 0.8, sides = 40): void => mould.lathe(skin, x, y, 0, eased(ridges, round), sides);
const stripes = (mould: Mould, x: number, y: number, z: number, wide: number, high: number, count: number): void => {
    for (let stripe = 0; stripe < count; stripe++) mould.box(stripe % 2 ? dark : yellow, x + ((stripe + 0.5) / count - 0.5) * wide, y, z, wide / count + 0.2, 1.6, high, 0.4);
};
const railing = (mould: Mould, skin: Skin, spots: readonly Vec[], high = 13, gap = 15): void => {
    for (const up of [high, high * 0.52]) mould.tube(skin, spots.map(([x, y, z]): Vec => [x, y, z + up]), 0.9, 5);
    for (let part = 1; part < spots.length; part++) {
        const [from, to] = [spots[part - 1], spots[part]];
        const count = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / gap));
        for (let post = 0; post <= count; post++) {
            const [x, y, z] = [0, 1, 2].map((axis) => from[axis] + ((to[axis] - from[axis]) * post) / count);
            mould.tube(skin, [[x, y, z], [x, y, z + high]], 0.9, 4);
        }
    }
};

export const heavyRocket = (): Mould => model("launch rocket", (mould) => {
    const [white, red, black] = [gloss("#ebe5da"), gloss("#cb4630"), gloss("#30323f")];
    const bell = (x: number, y: number, low: number) => turned(mould, { kind: "metal", colour: "#666978" }, x, y, [[0, low + 11], [3.6, low + 11], [7.4, low], [5.8, low], [0, low + 6]], 0.5, 18);
    for (const x of [-10.4, 0, 10.4]) bell(x, 4, -46);
    turned(mould, black, 0, 0, [[0, -37], [17.6, -37], [20.8, -31], [20.8, -25], [0, -25]], [0, 2, 1, 1, 0]);
    turned(mould, white, 0, 0, [[0, -26], [20, -26], [20, 30], [0, 30]]);
    turned(mould, red, 0, 0, [[0, -19], [20.5, -19], [20.5, -14], [0, -14]], [0, 0.8, 0.8, 0]);
    turned(mould, brass, 0, 0, [[0, -2.6], [21.4, -2.6], [21.4, 2.6], [0, 2.6]], [0, 1, 1, 0]);
    for (let check = 0; check < 18; check++) if ((check + (check >> 3)) % 2) mould.within(placed(spun(((check % 9) + 0.5) * (Math.PI / 9)), moved(19.5, 0, 8 + 7.4 * Math.floor(check / 9))), () => mould.box(black, 0, 0, 0, 1.6, 6.9, 7.2, 0.4));
    turned(mould, black, 0, 0, [[0, 28.6], [20.4, 28.6], [19.4, 38], [0, 38]], [0, 0.8, 0.8, 0]);
    turned(mould, white, 0, 0, [[0, 37], [18.6, 37], [18.6, 58], [23, 67], [23, 84], [20.4, 97], [0, 97]], [0, 0.6, 5, 5, 10, 0.4, 0]);
    turned(mould, red, 0, 0, [[0, 96], [20.8, 96], [17.4, 106], [10, 115], [0, 119]], [0, 0.6, 9, 7, 0]);
    mould.within(placed(moved(0, 21.6, 75), spun(-Math.PI / 2, 0)), () => {
        mould.lathe(brass, 0, 0, 0, eased([[0, 0], [9, 0], [9, 3.4], [6, 3.4], [6, 2]], 0.8), 24);
        mould.ball({ kind: "glass", colour: "#58b1d6" }, 0, 0, 2, 6.2, 6.2, 2.4);
    });
    for (const side of [-1, 1]) {
        const x = side * 30.4;
        bell(x, 0, -45);
        turned(mould, black, x, 0, [[0, -36], [8.2, -36], [9.4, -31], [9.4, -26], [0, -26]], [0, 1, 1, 0.6, 0], 26);
        turned(mould, white, x, 0, [[0, -26.4], [9, -26.4], [9, 34], [0, 34]], 0.8, 26);
        turned(mould, red, x, 0, [[0, 33], [9.6, 33], [7.6, 44], [3, 53], [0, 55]], [0, 0.6, 6, 3, 0], 26);
        turned(mould, red, x, 0, [[0, -12], [9.5, -12], [9.5, -8], [0, -8]], [0, 0.6, 0.6, 0], 26);
        for (const z of [-20, 24]) mould.tube(steel, [[side * 19, 5, z], [side * 23, 5, z]], 2.2, 7);
        mould.box(red, x + side * 2, 9.4, -36, 2.4, 9, 20, 1);
    }
});

export const launchMount = (): Mould => model("launch mount", (mould) => {
    const [stone, worn]: Skin[] = [{ kind: "stone", colour: "#8d8590" }, { kind: "stone", colour: "#6f6979" }];
    mould.box(worn, 0, 0, -58, 226, 126, 16, 5);
    mould.box(stone, 0, 0, -44, 190, 104, 36, 6);
    mould.box({ kind: "stone", colour: "#a59a9c" }, 0, 51, -46, 98, 6, 33, 9);
    mould.box({ kind: "clay", colour: "#241d29" }, 0, 53, -46, 84, 4, 27, 8);
    mould.within(placed(moved(0, 54.4, -44), spun(-0.2, 0)), () => mould.box({ kind: "clay", colour: "#7c3f2c", glow: 0.05 }, 0, 0, 0, 74, 2, 13, 3));
    mould.box({ kind: "metal", colour: "#666a7c" }, 0, 0, -9, 138, 86, 9, 2.4);
    stripes(mould, 0, 43.4, -7.4, 132, 5.4, 16);
    turned(mould, steel, 0, 0, [[23, -1], [37, -1], [35, 3.6], [25, 3.6]], 1, 36);
    for (const side of [-1, 1]) {
        mould.box(yellow, side * 47, 16, -1, 10, 15, 19, 2.4);
        mould.tube(steel, [[side * 47, 16, 16], [side * 40, 12, 20]], 2.6, 7);
        for (const x of [62, 76]) mould.post(steel, side * x, 30, -10, 3.4, 15 + (x > 70 ? 7 : 0), 1);
        mould.ball(lamp, side * 76, 30, 15, 4.4, 4.4, 3.4);
        railing(mould, { kind: "metal", colour: "#a7a4ab" }, [[side * 52, 48, -8], [side * 92, 48, -8], [side * 92, -40, -8]], 12, 13);
    }
    for (let step = 0; step < 6; step++) mould.box(step % 2 ? worn : stone, 99 + step * 8, 26, -58, 9, 36, 44 - step * 7.4, 1.6);
    for (const [line, tone] of ["#b9bcc8", "#7f9db8", "#c08a3a"].entries()) mould.tube(gloss(tone), [[-330, 34 - line * 9, -50 + line], [-128, 34 - line * 9, -50 + line], [-112, 30 - line * 9, -42 + line * 5], [-94, 28 - line * 9, -26 + line * 6]], 3.2, 8);
});

export const gantry = (mould: Mould, high: number, levels: readonly number[]): void => {
    const [red, deep] = [gloss("#b04a38"), gloss("#833a35")];
    const deck: Skin = { kind: "metal", colour: "#8f909e" };
    for (const x of [-26, 26]) for (const y of [-22, 22]) mould.box(red, x, y, -6, 7.4, 7.4, high + 6, 1.6);
    const bays = Math.round((high - 12) / 33);
    const bay = (high - 12) / bays;
    for (let step = 0; step < bays; step++) {
        const z = 8 + step * bay;
        for (const y of [-22, 22]) {
            mould.box(red, 0, y, z - 2, 52, 4.6, 4.4, 1);
            for (const side of [-1, 1]) mould.tube(deep, [[side * 26, y, z], [-side * 26, y, z + bay]], 1.7, 6);
        }
        for (const x of [-26, 26]) mould.tube(deep, [[x, -22, z], [x, 22, z + bay]], 1.7, 6);
    }
    mould.box({ kind: "glass", colour: "#8a5a34", glow: 0.12 }, 0, -4, 60, 22, 22, 30, 3);
    for (const z of levels) {
        mould.box(deck, 1, 0, z - 4, 88, 66, 7.4, 2);
        mould.box({ kind: "clay", colour: "#c9b48c" }, 1, 33, z - 2.4, 84, 1.6, 4, 0.5);
        railing(mould, deck, [[-41, 31, z + 3], [-41, -30, z + 3]], 12, 12);
        mould.box(red, 40, 12, z - 8, 20, 6, 5, 1);
    }
    mould.box(deck, 0, 0, high - 4, 66, 56, 7, 2);
    mould.box(red, 0, 0, high, 34, 30, 16, 3);
    mould.tube(red, [[0, 0, high + 10], [0, 0, high + 38]], (share) => 3 - 1.4 * share, 8);
    mould.tube(deep, [[-6, 4, high + 12], [44, 4, high + 20]], 2.6, 7);
    mould.tube(steel, [[42, 4, high + 20], [42, 4, high + 4]], 0.8, 5);
};
const starOf = (reach: number): Flat[] => Array.from({ length: 10 }, (_, point): Flat => { const [turn, far] = [(point / 10) * whole - Math.PI / 2, point % 2 ? reach * 0.46 : reach]; return [Math.cos(turn) * far, Math.sin(turn) * far]; });
export const rocketHall = (): Mould => model("launch hall", (mould) => {
    const [wall, rib, trim] = [gloss("#66748f"), gloss("#7c8aa4"), gloss("#c9c3bd")];
    const [half, gate, eaves, tall] = [172, 104, 178, 166];
    const arc = (reach: number, rise: number) => Array.from({ length: 21 }, (_, step): Flat => { const turn = (step / 20) * Math.PI; return [Math.cos(turn) * reach, -eaves - Math.sin(turn) * rise]; });
    for (const side of [-1, 1]) {
        mould.box(wall, side * ((half + gate) / 2), -6, -8, half - gate, 12, eaves + 10, 1.6);
        for (let line = 0; line < 6; line++) mould.box(rib, side * (gate + 7 + line * 11), 0.6, -6, 5, 3, eaves + 4, 1);
        mould.box(wall, side * half, -86, -8, 10, 168, eaves + 10, 2);
        mould.box(gloss("#3f6d78"), side * (gate + 34), 6, -2, 64, 7, tall + 2, 2);
        for (const up of [0.24, 0.52, 0.8]) mould.box(gloss("#578894"), side * (gate + 34), 10, tall * up - 18, 52, 2, 36, 2);
        stripes(mould, side * (gate + 34), 10.4, 0, 62, 8, 8);
        mould.box({ kind: "glass", colour: "#ffc873", glow: 0.16 }, side * (gate + 34), 11, tall * 0.8 - 9, 20, 2, 18, 3);
    }
    facade(mould, 0, -2, 0, () => {
        mould.slab(wall, [[[-half, -tall], [half, -tall], ...arc(half, 58)]], -8, 12, 1.4);
        mould.slab(trim, [[...arc(half + 7, 65), ...arc(half - 1, 57).reverse()]], -10, 18, 1.6);
        mould.within(moved(0, -tall - 37), () => {
            mould.slab(gloss("#3f4c69"), [Array.from({ length: 32 }, (_, step): Flat => [Math.cos((step / 32) * whole) * 29, Math.sin((step / 32) * whole) * 29])], 3, 3, 1.2);
            mould.slab(gloss("#e3d9c8"), [starOf(23)], 5, 3.4, 1.2);
        });
    });
    mould.box(trim, 0, 7, tall - 1, half * 2 + 4, 9, 8, 2);
    mould.sheet({ kind: "metal", colour: "#8792a6" }, 25, 4, (across, down) => [-Math.cos(across * Math.PI) * (half + 6), 4 - down * 172, eaves + Math.sin(across * Math.PI) * 64]);
    mould.box({ kind: "glow", colour: "#e8b56e", glow: 0.2 }, 0, -158, -4, gate * 2 + 60, 4, eaves + 8, 1);
    for (const side of [-1, 1]) mould.box({ kind: "clay", colour: "#d9ab72", glow: 0.12 }, side * (gate + 18), -84, -4, 4, 148, eaves + 8, 1);
    mould.box({ kind: "clay", colour: "#c79a68", glow: 0.1 }, 0, -80, -8, gate * 2 + 40, 160, 8, 1);
    for (const y of [-28, -78, -128]) {
        mould.box({ kind: "clay", colour: "#7a5b48" }, 0, y, eaves - 24, gate * 2 + 40, 6, 7, 1);
        for (const x of [-70, 0, 70]) mould.ball(lamp, x, y + 6, eaves - 27, 9, 9, 4);
    }
    mould.box(yellow, 0, -52, eaves - 42, gate * 2 + 30, 10, 11, 2);
    mould.tube(steel, [[34, -48, eaves - 40], [34, -48, 128]], 1, 5);
    mould.within(moved(30, -76, 0), () => {
        const white = gloss("#ece4d6");
        turned(mould, white, 0, 0, [[0, 18], [27, 18], [27, 96], [0, 96]], 1.4);
        turned(mould, gloss("#cb4630"), 0, 0, [[0, 60], [27.6, 60], [27.6, 70], [0, 70]], [0, 1, 1, 0]);
        turned(mould, white, 0, 0, [[0, 96], [27, 96], [21, 112], [9, 122], [0, 123]], [0, 1, 9, 4, 0]);
        mould.box(yellow, 0, 0, 8, 74, 48, 9, 2);
        for (const x of [-26, 26]) turned(mould, dark, x, 22, [[0, 0], [8, 0], [8, 9], [0, 9]], 1, 14);
    });
    for (const z of [30, 66, 102]) { mould.box({ kind: "metal", colour: "#8a7c74" }, -56, -92, z, 56, 30, 4, 1); railing(mould, yellow, [[-83, -76, z + 4], [-29, -76, z + 4]], 11, 13); }
    for (const x of [-83, -29]) mould.box({ kind: "metal", colour: "#8a7c74" }, x, -92, 0, 5, 5, 118, 1);
    for (const [x, y, size, tone] of [[-78, -24, 21, "#a5713f"], [-58, -20, 15, "#b98a52"], [-74, -24, 13, "#5f8a9c"], [84, -40, 24, "#8f6a45"]] as const) mould.box(clay(tone), x, y, tone === "#5f8a9c" ? 21 : 0, size, size, size, 2);
});
export const annex = (): Mould => model("launch annex", (mould) => {
    mould.box(gloss("#5b6783"), 0, 0, -8, 116, 90, 104, 4);
    mould.box(gloss("#c9c3bd"), 0, 0, 94, 124, 98, 8, 2.4);
    for (let pane = 0; pane < 12; pane++) {
        const [x, z] = [-39 + (pane % 4) * 26, 16 + Math.floor(pane / 4) * 28];
        mould.box(gloss("#7e8aa3"), x, 45, z - 2, 21, 3, 20, 2);
        mould.box(pane * 7 % 5 === 1 ? { kind: "glass", colour: "#3d4a66" } : warm, x, 46, z, 17, 2.4, 16, 1.4);
    }
    mould.post(steel, 34, -10, 100, 9, 16, 2);
    mould.box(steel, -18, 0, 100, 34, 30, 12, 3);
    mould.tube(steel, [[-44, 20, 100], [-44, 20, 152]], 1.3, 6);
    mould.ball({ kind: "glow", colour: "#ff6a4c", glow: 0.5 }, -44, 20, 153, 3, 3, 3);
});

const treads = (mould: Mould, x: number, y: number): void => {
    const [half, reach, plates] = [38, 19, 25];
    const around = 4 * half + whole * reach;
    for (let plate = 0; plate < plates; plate++) {
        const far = (plate / plates) * around;
        const isTop = far < 2 * half;
        const isFront = !isTop && far < 2 * half + Math.PI * reach;
        const turn = isTop ? 0 : isFront ? (far - 2 * half) / reach : far < 4 * half + Math.PI * reach ? Math.PI : Math.PI + (far - 4 * half - Math.PI * reach) / reach;
        const middle = isTop ? far - half : isFront ? half : far < 4 * half + Math.PI * reach ? half - (far - 2 * half - Math.PI * reach) : -half;
        mould.within(placed(moved(x + middle, y, reach + 3), spun(turn, 1), moved(0, 0, reach)), () => {
            mould.box({ kind: "metal", colour: "#565866" }, 0, 0, -2.4, 9.4, 33, 5, 1);
            mould.box({ kind: "metal", colour: "#74778a" }, 0, 0, 2, 3.4, 31, 2.4, 0.8);
        });
    }
    mould.within(placed(moved(x, y + 6, reach + 3), spun(Math.PI / 2, 0)), () => mould.slab(gloss("#373a4a"), [Array.from({ length: 24 }, (_, step): Flat => { const turn = ((step + 0.5) / 24) * whole; return [Math.sign(Math.cos(turn)) * half * 0.96 + Math.cos(turn) * 14.6, Math.sin(turn) * 14.6]; })], -12, 24, 2));
    for (const [at, size] of [[-38, 13], [-19, 8.4], [0, 8.4], [19, 8.4], [38, 13]] as const) mould.within(placed(moved(x + at, y + 17, size > 9 ? reach + 3 : 14), spun(-Math.PI / 2, 0)), () => {
        mould.lathe(gloss("#c98f36"), 0, 0, 0, eased([[0, 0], [size, 0], [size, 3.4], [size * 0.62, 3.4], [size * 0.5, 1.6], [0, 1.6]], 0.7), 20);
        mould.ball(steel, 0, 0, 2, size * 0.3, size * 0.3, 3);
    });
};
export const crawler = (): Mould => model("launch crawler", (mould) => {
    const [body, trim] = [gloss("#a9a3a4"), gloss("#c98f36")];
    for (const x of [-84, 84]) for (const y of [-46, 46]) {
        treads(mould, x, y);
        mould.box(gloss("#5b5f72"), x, y, 38, 62, 24, 12, 3);
        mould.post(brass, x, y, 48, 11, 18, 2);
        mould.post(steel, x, y, 46, 15, 6, 1.6);
    }
    mould.box(body, 0, 0, 62, 250, 124, 24, 4);
    mould.box(trim, 0, 62.4, 80, 250, 2, 5, 0.8);
    stripes(mould, 0, 63, 63, 246, 7, 26);
    for (let vent = 0; vent < 7; vent++) mould.box(gloss("#7f7b82"), -72 + vent * 24, 62.6, 72, 15, 2, 6.6, 1);
    railing(mould, trim, [[-122, 59, 86], [122, 59, 86], [122, -58, 86]], 13, 17);
    mould.box(gloss("#8b8790"), -46, -10, 86, 76, 62, 26, 4);
    for (const x of [-70, -58, -46, -34, -22]) mould.box(dark, x, 21.4, 92, 7, 1.6, 13, 1);
    for (const x of [-68, -52]) { turned(mould, steel, x, -14, [[0, 110], [5, 110], [5, 134], [3.4, 134], [3.4, 126]], 0.8, 14); mould.within(placed(moved(x, -14, 134), spun(0.5, 1)), () => mould.lathe(steel, 0, 0, 0, eased([[0, 0], [6, 0], [6, 2.4], [0, 2.4]], 0.8), 14)); }
    mould.box(gloss("#8b8790"), 34, -14, 86, 44, 54, 18, 4);
    turned(mould, dark, 34, -14, [[0, 104], [14, 104], [14, 108], [0, 108]], 1, 22);
    mould.box(trim, 96, 26, 86, 42, 40, 36, 5);
    mould.box(warm, 97, 46.4, 98, 32, 2, 17, 2);
    mould.box(warm, 117, 28, 98, 2, 28, 17, 2);
    mould.box(trim, 97, 47, 98, 2.4, 2, 17, 0.6);
    mould.box(body, 96, 26, 122, 48, 46, 5, 2);
    for (const [x, y, z] of [[-118, 56, 101], [112, 40, 128]] as const) { mould.post(dark, x, y, z - 2, 3.4, 4, 1); mould.ball({ kind: "glow", colour: "#ffab3a", glow: 0.45 }, x, y, z + 4, 4, 4, 4.4); }
    for (let rung = 0; rung < 7; rung++) mould.tube(steel, [[-6, 64, 20 + rung * 7], [8, 64, 20 + rung * 7]], 0.9, 5);
    for (const x of [-6, 8]) mould.tube(steel, [[x, 64, 14], [x, 64, 98]], 1.1, 5);
});

export const frostTank = (variant: number): Mould => model(`launch tank ${variant % 3}`, (mould) => {
    const [white, frost]: Skin[] = [gloss("#c9ccd6"), { kind: "cotton", colour: "#c9d9ea" }];
    const rime = (x: number, y: number, z: number, reach: number, seed: number, low: number, high: number, count: number) => {
        for (let patch = 0; patch < count; patch++) {
            const [turn, up] = [luck(seed, patch) * 3.6 - 0.24, low + (high - low) * luck(patch, seed + 3)];
            const [side, wide] = [Math.sqrt(1 - Math.min(0.98, up * up)), 0.1 + 0.15 * luck(patch, seed + 7) ** 2];
            mould.within(placed(moved(x + Math.cos(turn) * side * reach, y + Math.sin(turn) * side * reach, z + up * reach), spun(turn - Math.PI / 2)), () => mould.blob(frost, 0, 0, 0, reach * wide * 1.7, 1.8, reach * wide, 0.42, patch + seed * 9, 1.8, 18));
        }
    };
    if (variant % 3 < 2) {
        const [reach, up] = variant % 3 ? [40, 58] : [52, 72];
        mould.ball(white, 0, 0, up, reach);
        turned(mould, gloss(variant % 3 ? "#5d8fae" : "#cb4630"), 0, 0, [[reach - 1, up - 4], [reach + 1.6, up - 4], [reach + 1.6, up + 4], [reach - 1, up + 4]], 0.8, 48);
        for (let leg = 0; leg < 8; leg++) {
            const turn = (leg / 8) * whole + 0.2;
            const [x, y] = [Math.cos(turn) * reach * 0.94, Math.sin(turn) * reach * 0.94];
            mould.tube(steel, [[x * 1.08, y * 1.08, -4], [x, y, up]], 2.7, 7);
            const next = turn + whole / 8;
            mould.tube(steel, [[x * 1.05, y * 1.05, up * 0.12], [Math.cos(next) * reach * 0.96, Math.sin(next) * reach * 0.96, up * 0.6]], 1, 5);
        }
        rime(0, 0, up, reach, variant + 2, -0.94, 0.16, 22);
        for (let drop = 0; drop < 7; drop++) mould.tube(frost, [[-18 + drop * 6, reach * 0.5, up - reach * 0.86], [-18 + drop * 6, reach * 0.5, up - reach * 0.86 - 8 - 9 * luck(drop, 3)]], (share) => 2.2 - 1.8 * share, 6);
        mould.tube(gloss("#7f9db8"), [[0, 0, up - reach], [0, 6, 10], [20, 20, 3], [reach + 40, 26, 2]], 3.6, 9);
        mould.post(steel, 0, 0, up + reach - 3, 9, 7, 1.4);
        mould.tube(steel, [[4, 0, up + reach], [4, 0, up + reach + 15]], 1.6, 6);
        mould.within(moved(0, 0, 0), () => railing(mould, steel, [[-13, 8, up + reach - 4], [13, 8, up + reach - 4]], 11, 9));
        for (let step = 0; step < 11; step++) mould.box(steel, reach + 12 - step * 3.4, 12, 4 + step * (up / 11), 7, 13, 1.6, 0.5);
        mould.tube(yellow, [[reach + 12, 19, 16], [reach - 22, 19, up + 12]], 1, 5);
        return;
    }
    turned(mould, white, 0, 0, [[0, 0], [30, 0], [30, 128], [22, 142], [0, 148]], [0, 2, 9, 9, 0]);
    for (const z of [30, 66, 102]) turned(mould, steel, 0, 0, [[29, z - 2], [31.4, z - 2], [31.4, z + 2], [29, z + 2]], 0.6, 36);
    for (let patch = 0; patch < 24; patch++) {
        const [turn, z] = [luck(patch, 11) * 3.2, 8 + 92 * luck(patch, 13) ** 1.5];
        mould.within(placed(moved(Math.cos(turn) * 30, Math.sin(turn) * 30, z), spun(turn - Math.PI / 2)), () => mould.blob(frost, 0, 0, 0, 7 + 8 * luck(patch, 17), 2.4, 6 + 6 * luck(patch, 19), 0.5, patch, 2, 16));
    }
    turned(mould, frost, 0, 0, [[0, -4], [35, -4], [33, 6], [29, 10]], 3, 30);
    for (const x of [-5, 5]) mould.tube(yellow, [[x + 14, 28, 0], [x + 14, 28, 146]], 1, 5);
    for (let rung = 0; rung < 16; rung++) mould.tube(yellow, [[9, 28, 8 + rung * 8.6], [19, 28, 8 + rung * 8.6]], 0.8, 4);
    railing(mould, steel, [[-22, 16, 132], [22, 16, 132]], 13, 11);
    mould.tube(gloss("#7f9db8"), [[26, 14, 14], [44, 20, 10], [80, 22, 2]], 3.6, 9);
});
export const waterBulb = (): Mould => model("launch bulb", (mould) => {
    const white = gloss("#cfcdd4");
    turned(mould, white, 0, 0, [[0, -4], [30, -4], [16, 14], [9.6, 44], [9, 168], [17, 192], [44, 210], [56, 236], [54, 258], [36, 280], [0, 290]], [0, 3, 10, 20, 26, 22, 18, 18, 18, 22, 0], 48);
    turned(mould, gloss("#5d8fae"), 0, 0, [[54, 238], [57.4, 238], [57, 251], [54, 251]], 1, 48);
    mould.post(steel, 0, 0, 286, 5, 7, 1);
    mould.ball({ kind: "glow", colour: "#ff6a4c", glow: 0.5 }, 0, 0, 296, 3.4, 3.4, 3.4);
    mould.box({ kind: "glass", colour: "#ffc873", glow: 0.2 }, 0, 21, 4, 9, 5, 15, 2);
});

const gust: Vec = [1, 0.1, -0.1];
export const windPalm = (variant: number, beat = 0): Mould => model(`launch palm ${variant % 4} ${beat}`, (mould) => {
    const [high, lean, bend] = [[178, 44, -12], [140, 20, 8], [214, 66, -30], [104, 34, -6]][variant % 4];
    const top: Vec = [lean + beat * 2.2, 0, high - beat * 0.5];
    const trunk = curve([0, 0, -5], [bend, 0, high * 0.56], top, 26);
    mould.tube({ kind: "stone", colour: "#806959" }, trunk, (share) => (5 - 2.2 * share) * (1 + 0.09 * (Math.round(share * 26) % 2)) + 3.4 * Math.exp(-share * 16), 10);
    for (let nut = 0; nut < 4; nut++) mould.ball(clay("#5f4433"), top[0] + Math.cos(nut * 1.9) * 5, top[1] + Math.sin(nut * 1.9) * 5, top[2] - 4, 4.4, 4.4, 4.8);
    for (let frond = 0; frond < 14; frond++) {
        const [turn, rise] = [(frond / 14) * whole + variant * 0.7, 0.2 + 0.95 * luck(frond, variant + 2)];
        const long = 60 + 24 * luck(variant, frond);
        let way: Vec = [Math.cos(turn) * Math.cos(rise), Math.sin(turn) * Math.cos(rise), Math.sin(rise)];
        const rib: { at: Vec; way: Vec }[] = [{ at: top, way }];
        for (let step = 1; step <= 14; step++) {
            const push = 0.055 + 0.012 * step + 0.012 * beat * Math.sin(frond * 1.7 + step * 0.3);
            const next = way.map((part, axis) => part + gust[axis] * push - (axis === 2 ? 0.026 * step ** 0.8 : 0));
            const size = Math.hypot(...next);
            way = [next[0] / size, next[1] / size, next[2] / size];
            const { at } = rib[step - 1];
            rib.push({ at: [at[0] + (way[0] * long) / 14, at[1] + (way[1] * long) / 14, at[2] + (way[2] * long) / 14], way });
        }
        for (const side of [-1, 1]) mould.sheet({ kind: "foliage", colour: "#ffffff", tint: 1 }, 29, 3, (across, down) => {
            const place = Math.min(13.999, across * 14);
            const [from, to, share] = [rib[Math.floor(place)], rib[Math.floor(place) + 1], place % 1];
            const half = 13.4 * Math.sin(Math.min(1, across * 0.97 + 0.05) * Math.PI) ** 0.62 * (0.6 + 0.4 * Math.abs(Math.sin(across * 44))) * down;
            const flat = Math.hypot(from.way[0], from.way[1]) || 1;
            const [outX, outY] = [(-from.way[1] / flat) * side, (from.way[0] / flat) * side];
            const spot = (axis: number) => from.at[axis] + (to.at[axis] - from.at[axis]) * share;
            return [spot(0) + outX * half * 0.8 + half * 0.36, spot(1) + outY * half * 0.8, spot(2) - half * 0.62];
        }, side);
    }
});

export const searchDrum = (): Mould => model("launch drum", (mould) => {
    turned(mould, gloss("#4d5166"), 0, 0, [[0, -15], [11, -13], [15, -4], [16, 14], [13.4, 14], [12, 9]], [0, 4, 4, 1, 1, 0], 30);
    turned(mould, steel, 0, 0, [[15, 10], [17.4, 10], [17.4, 14.6], [15, 14.6]], 0.8, 30);
    mould.ball(lamp, 0, 0, 10, 12.6, 12.6, 3);
});
export const drumYoke = (): Mould => model("launch yoke", (mould) => {
    turned(mould, gloss("#5b5f72"), 0, 0, [[0, -4], [17, -4], [15, 5], [0, 5]], 1.6, 24);
    for (const side of [-1, 1]) mould.box(gloss("#5b5f72"), side * 18, 0, 0, 4, 9, 30, 1.6);
});

export const binoculars = (look: Look): Mould => model(`launch glasses ${headOf(look).join(" ")}`, (mould) => {
    const [, , head] = headOf(look);
    for (const side of [-1, 1]) mould.within(placed(moved(side * 2.7, 8, head + 0.4), spun(-Math.PI / 2, 0)), () => mould.lathe(gloss("#33343f"), 0, 0, 0, eased([[0, 0], [2, 0], [2, 4], [2.9, 6], [2.9, 9.4], [0, 9.4]], 0.5), 14));
    mould.box(gloss("#33343f"), 0, 10.6, head - 1, 4, 3, 2.6, 0.8);
});
export const peering = (look: Look): Look => {
    const [, , head] = headOf(look);
    const arm = [[9.6, 6, head - 7], [4.4, 11, head - 1.4]] as const;
    return { ...look, hands: [arm, arm] };
};
export const windHair = (look: Look): Mould => model("launch hair", (mould) => {
    const [, y, head] = headOf(look);
    mould.within(moved(0, y - 1.4, head + 1.6), () => {
        mould.blob(clay("#7d4029"), 0, -0.8, 1.4, 8.2, 7.8, 7.2, 0.1, 3, 2, 22);
        for (let lock = 0; lock < 17; lock++) {
            const [turn, out] = [lock * 2.4, 0.86 * Math.sqrt((lock + 0.5) / 17)];
            const root: Vec = [Math.cos(turn) * out * 7, Math.sin(turn) * out * 6 - 1.6, 5 + 3 * (1 - out)];
            const [high, blown] = [11 + 8 * luck(lock, 5), 5 + 5 * luck(lock, 9) + 2.4 * Math.sin(lock * 1.3)];
            mould.tube(clay(lock % 3 ? "#7d4029" : mixed("#7d4029", "#ffd9a0", 0.24)), curve(root, [root[0] * 1.3 - 1, root[1], root[2] + high * 0.7], [root[0] * 1.2 + blown, root[1], root[2] + high], 7), (share) => 2.5 * (1 - share) ** 0.7 + 0.3, 7);
        }
    });
});
export const microphone = (look: Look): Mould => model("launch microphone", (mould) => {
    const [x, y, z] = handOf(look, 1);
    mould.tube(dark, [[x, y, z - 3], [x - 0.6, y + 0.4, z + 5]], 1.1, 7);
    mould.box(gloss("#cb4630"), x - 0.6, y + 0.4, z + 2.6, 4, 4, 3, 0.8);
    mould.ball({ kind: "cloth", colour: "#33343f" }, x - 0.8, y + 0.6, z + 7.6, 2.5, 2.5, 2.8);
});
export const fieldCamera = (): Mould => model("launch camera", (mould) => {
    for (const turn of [0.4, 2.5, 4.6]) mould.tube(steel, [[0, 0, 32], [Math.cos(turn) * 15, Math.sin(turn) * 13, 0]], 1.2, 6);
    mould.box(gloss("#3c3f50"), 0, 0, 32, 27, 11, 13, 2.4);
    mould.within(placed(moved(13, 0, 39), spun(Math.PI / 2, 1)), () => mould.lathe(dark, 0, 0, 0, eased([[0, 0], [4, 0], [4, 6], [5.6, 9], [5.6, 12], [4, 12], [0, 10]], 0.6), 18));
    mould.box(dark, -9, 7, 41, 9, 6, 7, 1.4);
    mould.tube(dark, [[-4, 0, 45], [-4, 0, 50], [9, 0, 50], [9, 0, 45]], 1.1, 6);
    mould.ball({ kind: "glow", colour: "#ff5a44", glow: 0.6 }, 11, 4.4, 47, 1.3, 1.3, 1.3);
    mould.tube(steel, [[-12, 0, 36], [-25, 3, 31]], 1, 6);
});
export const skyDish = (mould: Mould, x: number, y: number, z: number, high: number): void => {
    mould.box(steel, x, y, z, 15, 13, 5, 1.6);
    mould.tube(steel, [[x, y, z], [x, y, z + high]], (share) => 2.8 - share, 9);
    mould.within(placed(moved(x, y, z + high), spun(-0.7), spun(-0.86, 0)), () => {
        mould.lathe(gloss("#e6e0d8"), 0, 0, 0, eased([[0, 0], [9, 1.6], [18, 7], [22, 12], [20.6, 12.4], [17, 8.4], [0, 1.8]], [0, 4, 4, 0.4, 0.4, 4, 0]), 36);
        for (const turn of [0, 2.1, 4.2]) mould.tube(steel, [[Math.cos(turn) * 19, Math.sin(turn) * 19, 11], [0, 0, 24]], 0.7, 5);
        mould.ball(gloss("#cb4630"), 0, 0, 24, 2.8);
    });
};
export const vanSide = (mould: Mould): void => {
    mould.box(gloss("#33415f"), 31, 25.8, 33, 44, 1.6, 21, 2);
    facade(mould, 40, 26.8, 43.6, () => mould.slab(gloss("#e3d9c8"), [starOf(8)], 0, 1.2, 0.5));
    for (const [at, tone] of ["#d8cfc4", "#cb5a45", "#d8cfc4"].entries()) mould.box(gloss(tone), 20, 26.8, 37.6 + at * 4.4, 15 - at * 3, 1, 2, 0.4);
    for (const x of [6, 57]) mould.box(gloss("#a9a199"), x, 25.6, 12, 0.8, 0.8, 46, 0.3);
    mould.box(dark, 31, 24, 64.6, 40, 3, 2, 0.8);
};
export const draped = (mould: Mould, [x, y, z]: Vec, wide: number, deep: number, tones: readonly [string, string]): void => {
    const at = (across: number, down: number): Vec => {
        const [outX, outY] = [(across - 0.5) * wide, (down - 0.5) * deep];
        const over = Math.max(0, Math.abs(outY) - deep * 0.36);
        return [x + outX + 1.2 * lumps(outX / 9, outY / 9, 2), y + Math.sign(outY) * (Math.min(Math.abs(outY), deep * 0.36) + over * 0.2), z + 1 + 1.4 * lumps(outX / 12, outY / 12, 4) - over * 1.1];
    };
    for (let band = 0; band < 7; band++) mould.sheet({ kind: "cloth", colour: tones[band % 2] }, 5, 17, (across, down) => at((band + across) / 7, down));
    for (let tuft = 0; tuft < 14; tuft++) { const [ax, ay, az] = at((tuft + 0.5) / 14, 1); mould.tube({ kind: "cloth", colour: tones[0] }, [[ax, ay, az], [ax, ay + 0.6, az - 3]], 0.5, 4); }
};
export const canopy = (colour: string): Mould => model(`launch canopy ${colour}`, (mould) => {
    const pale = mixed(colour, "#fff4e0", 0.62);
    for (let gore = 0; gore < 9; gore++) mould.sheet({ kind: "cloth", colour: gore % 2 ? pale : colour }, 7, 8, (across, down) => {
        const [turn, share] = [((gore + across) / 9) * whole, down];
        const reach = 24 * Math.sin(share * 1.62) * (1 - 0.05 * Math.sin(across * Math.PI) * share);
        return [Math.cos(turn) * reach, Math.sin(turn) * reach, 19 * Math.cos(share * 1.56) + 2.6 * Math.sin(across * Math.PI) * share];
    }, 1);
});
export const shardOf = (kind: number): Mould => model(`launch shard ${kind}`, (mould) => {
    const [white, red] = [gloss("#ebe5da"), gloss("#cb4630")];
    if (kind === 0) turned(mould, red, 0, 0, [[0, -10], [14, -10], [11, 0], [5, 10], [0, 12]], [0, 1, 6, 4, 0], 22);
    else if (kind === 1) { turned(mould, white, 0, 0, [[0, -18], [8, -18], [8, 14], [0, 14]], 1, 20); turned(mould, red, 0, 0, [[0, 13], [8.4, 13], [5, 23], [0, 26]], [0, 1, 4, 0], 20); }
    else if (kind === 2) mould.sheet(white, 9, 6, (across, down) => [Math.cos(across * 1.9 - 0.95) * 18 - 14, Math.sin(across * 1.9 - 0.95) * 18, (down - 0.5) * 22 + 3 * Math.sin(across * 9)]);
    else mould.box({ kind: "metal", colour: "#6b6e7e" }, 0, 0, -3, 17, 9, 6, 1.6);
});
export const shoreGrass = (variant: number): Mould => model(`launch grass ${variant % 4}`, (mould) => {
    const kind = variant % 4;
    for (let stem = 0; stem < 15; stem++) {
        const [turn, out, high] = [stem * 2.4 + kind, 2 + 4 * luck(kind, stem), 15 + 17 * luck(stem, kind + 4)];
        const root: Vec = [Math.cos(turn) * out, Math.sin(turn) * out, -2];
        mould.tube({ kind: "grass", colour: "#ffffff", tint: 1 }, curve(root, [root[0] * 1.3 + 1, root[1] * 1.3, high * 0.9], [root[0] * 1.5 + 8 + 9 * luck(stem, 7), root[1] * 1.6, high * (0.72 + 0.2 * luck(kind, stem))], 6), (share) => 1.1 * (1 - share) + 0.24, 4);
    }
});

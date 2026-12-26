import { mix } from "../Geometry.ts";
import type { Lump } from "./Clay.ts";
import { bone, both, clay, egg, eye, eyes, gloss, limb, pupil, sculpt, sides, where } from "./Clay.ts";
import { colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import { starry } from "./MoonModels.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, packed, placed, spun } from "./Mould.ts";
import { softly } from "./Outdoors.ts";
import { brass, facade, ink, iron, timber, whole } from "./Props.ts";

export const cream = "#f3e6cd";
export const glass: Skin = { kind: "glass", colour: "#5f93b4" };
export const rubber = clay("#38363b");
export const own = (skin: Partial<Skin> = {}): Skin => ({ kind: "enamel", colour: "#ffffff", tint: 1, ...skin });

const hueOf = ([red, green, blue]: Vec): Vec => {
    const [most, least] = [Math.max(red, green, blue), Math.min(red, green, blue)];
    const far = most - least || 1;
    const hue = most === red ? (green - blue) / far : most === green ? 2 + (blue - red) / far : 4 + (red - green) / far;
    return [(hue / 6 + 1) % 1, most ? (most - least) / most : 0, most];
};
export const dressed = (name: string, mould: Mould, from: string, to: string, near = 0.06): Mould =>
    model(`dressed ${name} ${to}`, (worn) => {
        Object.assign(worn, { floats: mould.floats.slice(), faces: mould.faces, corners: mould.corners, ends: mould.ends });
        const words = new Uint32Array(worn.floats.buffer);
        const [[home, own, light], goal] = [hueOf(colourOf(from)), colourOf(to)];
        for (let at = 4; at < mould.corners * 6; at += 6) {
            const word = words[at];
            const [hue, rich, most] = hueOf([(word & 255) / 255, ((word >> 8) & 255) / 255, ((word >> 16) & 255) / 255]);
            const off = Math.abs(hue - home);
            if (word >>> 24 || rich < Math.min(0.3, own * 0.8) || Math.min(off, 1 - off) > near) continue;
            const [red, green, blue] = goal.map((part) => part * Math.min(1.25, most / light));
            words[at] = packed([red, green, blue], 0);
        }
    });

export const puff = (variant: number): Mould =>
    model(`chest puff${variant % 4}`, (mould) => {
        const spots = [[[-38, 13, 17], [-15, 24, 23], [13, 27, 25], [37, 14, 18]], [[-40, 12, 15], [-20, 19, 20], [6, 29, 26], [30, 19, 20], [46, 11, 13]], [[-32, 15, 19], [-6, 28, 25], [22, 18, 22], [42, 12, 14]], [[-44, 12, 14], [-24, 21, 21], [0, 19, 21], [22, 27, 23], [43, 13, 16]]][variant % 4];
        for (const [place, [x, z, reach]] of spots.entries()) mould.blob({ kind: "cotton", colour: "#ffffff" }, x, (place % 2) * 5, z, reach, reach * 0.8, reach * 0.94, 0.1, variant * 7 + place, 2.2, 34);
        mould.blob({ kind: "cotton", colour: "#ffffff" }, 0, 0, 9, 50, 17, 11, 0.1, variant, 2, 40);
    });
export const flying = (variant: number): Mould =>
    model(`chest gull${variant % 3}`, (mould) => {
        const [white, grey, black] = [clay("#f6f0e4"), clay("#9fb0bd"), clay("#3f434c")];
        const lift = [1, 0.62, 0.86][variant % 3];
        sculpt(mould, white, 0.9, [egg(0, 0, 0, 13, 5, 5), egg(11, 0, 3, 5, 4.4, 4.4, 3), bone([-9, 0, 0], [-19, 0, 1.4], 3.6, 1.6, 3)], [{ skin: grey, lumps: [egg(-22, 0, 1, 7, 7, 4, 0)] }]);
        for (const side of sides) {
            const wing = [[2, side * 3, 3], [-2, side * 13, 15 * lift], [-9, side * 25, 21 * lift], [-17, side * 36, 17 * lift]].map(([x, y, z]): Vec => [x, y, z]);
            const at = (share: number): Vec => { const part = Math.min(2, Math.floor(share * 3)); const own = share * 3 - part; return [0, 1, 2].map((axis) => mix(wing[part][axis], wing[part + 1][axis], own)) as unknown as Vec; };
            for (const under of [0, 1]) for (const [from, to, skin] of [[0, 0.76, under ? white : grey], [0.76, 1, black]] as const) mould.sheet(skin, 10, 5, (across, down) => {
                const share = mix(from, to, across);
                const [x, y, z] = at(share);
                return [x + (down - 0.35) * (12 - 9 * share), y, z + Math.sin(down * Math.PI) * 1.2 - under * 1.1];
            }, (under ? -1 : 1) * side);
        }
        mould.tube(gloss("#eda63a"), [[14, 0, 2.6], [19, 0, 1.6], [21.6, 0, 0.2]], (share) => 1.5 - share * 0.8, 7);
        for (const side of sides) eye(mould, 13, side * 3.4, 4.2, 0.95, side * 1.2);
    });

export const reel = (mould: Mould, skin: Skin, x: number, y: number, z: number, reach: number, thick: number, hub?: Skin): void =>
    mould.within(placed(moved(x, y, z), spun(-Math.PI / 2, 0)), () => {
        mould.lathe(skin, 0, 0, -thick / 2, eased([[0, 0], [reach, 0], [reach, thick], [0, thick]], Math.min(2.4, thick * 0.4)), 30);
        if (hub) mould.lathe(hub, 0, 0, thick / 2 - 0.6, eased([[0, 0], [reach * 0.56, 0], [reach * 0.44, 2], [0, 2.6]], 0.8), 22);
    });
export const hoop = (mould: Mould, skin: Skin, x: number, y: number, z: number, reach: number, thick: number, steps = 40): void =>
    mould.tube(skin, Array.from({ length: steps + 1 }, (_, step): Vec => [x + Math.cos((step / steps) * whole) * reach, y, z + Math.sin((step / steps) * whole) * reach]), thick, 9);
export const cutOut = (mould: Mould, skin: Skin, loop: readonly Flat[], y: number, thick: number, round = 2): void => facade(mould, 0, y - thick / 2, 0, () => mould.slab(skin, [loop.map(([x, up]): Flat => [x, -up])], 0, thick, round));
export const gored = (mould: Mould, count: number, ridges: Parameters<Mould["lathe"]>[4], x: number, y: number, z: number, one: Skin, other: Skin): void => {
    for (let gore = 0; gore < count; gore++) mould.within(placed(moved(x, y, z), spun((gore / count) * whole)), () => mould.lathe(gore % 2 ? other : one, 0, 0, 0, ridges, Math.ceil(48 / count), whole / count + 0.004));
};

export const tug = (): Mould =>
    model("chest tug", (mould) => {
        const hull = (skin: Skin, low: number, high: number, grown: number): void => {
            mould.wear(skin);
            mould.weave(40, 6, (side, ring) => {
                const [turn, up] = [(side / 40) * whole, ring / 5];
                const [out, deep] = [Math.cos(turn), Math.sin(turn)];
                const [x, y] = [Math.sign(out) * Math.abs(out) ** 0.72 * (52 + 7 * up + grown) * (out > 0 ? 1 + 0.12 * up : 1), Math.sign(deep) * Math.abs(deep) ** 0.8 * (15 + 5 * up + grown)];
                mould.corner(x, y, mix(low, high, up) + (out > 0 ? 9 : 3) * Math.abs(out) ** 3 * up, out / 58, deep / 20, -0.012);
            }, true);
        };
        hull(own(), 0, 26, 0);
        hull(clay(cream), 24, 30, 1.6);
        mould.box({ kind: "wood", colour: "#b98652" }, 0, 0, 20, 92, 30, 7, 3);
        mould.box(clay(cream), -6, 0, 26, 44, 25, 22, 4);
        mould.box(own(), -6, 0, 47, 50, 30, 5, 2.4);
        for (const x of [-18, 5]) mould.box(glass, x, 12.6, 33, 11, 1.4, 9, 2);
        mould.post(ink, 24, 0, 30, 7, 34, 2);
        mould.post(own(), 24, 0, 40, 7.6, 13, 1);
        for (let place = -2; place < 3; place++) hoop(mould, rubber, place * 20, 20.6, 12, 5.4, 2.6, 18);
    });

export const submarine = (): Mould =>
    model("chest submarine", (mould) => {
        mould.ball(own(), 0, 0, 27, 66, 25, 27);
        mould.ball(clay(cream), 0, 0, 23.6, 64, 25.4, 24);
        mould.box(own(), 2, 0, 46, 34, 20, 22, 8);
        mould.box(clay(cream), 2, 0, 66, 38, 23, 4, 2);
        mould.tube(brass, [[8, 0, 66], [8, 0, 84], [10, 0, 88], [20, 0, 88]], 2.6, 9);
        for (const [x, z] of [[-30, 30], [0, 32], [30, 30]]) mould.within(moved(x, 24.4 - Math.abs(x) * 0.09, z), () => { reel(mould, brass, 0, 0, 0, 10.4, 5); reel(mould, { kind: "glass", colour: "#2e5c78" }, 0, 2, 0, 7.4, 4); });
        for (const side of sides) mould.within(placed(moved(-64, 0, 27), spun(side * 0.8, 1)), () => mould.ball(brass, 0, 0, side * 12, 3, 4, 13));
        mould.ball(brass, -66, 0, 27, 6, 5, 5);
        cutOut(mould, own(), softly([[-62, 34], [-44, 40], [-46, 58], [-64, 62]], 5), 0, 5);
        for (const side of sides) mould.within(placed(moved(24, side * 24, 18), spun(side * 0.3, 0)), () => mould.box(own(), 0, 0, 0, 22, 14, 3, 1.4));
    });

export const planet = (): Mould =>
    model("chest planet", (mould) => mould.within(placed(moved(0, 0, 36), spun(-0.2, 1), spun(-0.2, 0)), () => {
        mould.ball(own({ kind: "clay" }), 0, 0, 0, 33);
        for (const [up, thick] of [[13, 3.4], [-4, 4.6], [-19, 2.6]]) { const reach = Math.sqrt(33 * 33 - up * up); mould.lathe({ kind: "clay", colour: cream }, 0, 0, up - thick / 2, [[reach - 2, 0, 0, -1], [reach + 0.5, 0.4, 1, 0], [reach + 0.5, thick - 0.4, 1, 0], [reach - 2, thick, 0, 1]], 60); }
        mould.lathe({ kind: "enamel", colour: "#e5b04a" }, 0, 0, -1.4, eased([[41, 0], [62, 0], [62, 2.8], [41, 2.8]], 1), 80);
        mould.lathe({ kind: "enamel", colour: "#c98a34" }, 0, 0, -0.8, eased([[49, 0], [52.4, 0], [52.4, 2.8], [49, 2.8]], 0.4), 80);
    }));
export const starToy = (): Mould => model("chest star", (mould) => cutOut(mould, own(), softly(starry(36, 0.52), 4).map(([x, y]): Flat => [x, 34 - y]), 0, 16, 4));
export const saucerToy = (): Mould =>
    model("chest ufo", (mould) => {
        mould.lathe(own(), 0, 0, 0, eased([[0, 0], [26, 0], [30, 8], [72, 18], [72, 23], [34, 34], [0, 34]], [0, 5, 5, 3, 3, 6, 0], 4), 64);
        mould.lathe({ kind: "glass", colour: "#a8dbe6" }, 0, 0, 30, eased([[29, 0], [29, 11], [18, 29], [0, 34]], [0, 10, 12, 0], 5), 40);
        mould.ball(gloss("#7cc05a"), 0, 0, 44, 11, 10, 13);
        for (const side of sides) mould.ball(pupil, side * 4.6, 8.4, 47, 2.7, 1.6, 3.8);
        for (let light = 0; light < 12; light++) mould.ball({ kind: "glow", colour: "#ffe08a", glow: 0.5 }, Math.cos((light / 12) * whole + 0.26) * 55, Math.sin((light / 12) * whole + 0.26) * 55, 25.6, 4.6, 4.6, 3.4);
        for (const turn of [0.9, 2.2, 3.5, 5.6]) mould.tube(iron, [[Math.cos(turn) * 24, Math.sin(turn) * 24, 4], [Math.cos(turn) * 36, Math.sin(turn) * 36, -9]], 2, 8);
    });
export const rocketToy = (): Mould =>
    model("chest rocket", (mould) => {
        for (let fin = 0; fin < 4; fin++) mould.within(spun(fin * (Math.PI / 2) + 0.5), () => cutOut(mould, own(), softly([[14, 44], [38, 16], [42, -4], [30, 4], [14, 12]], [2, 8, 3, 6, 2]), 0, 6));
        mould.lathe(clay(cream), 0, 0, 8, eased([[0, 0], [15, 0], [24, 40], [21, 96], [0, 96]], [0, 3, 40, 10, 0], 7), 44);
        mould.lathe(own(), 0, 0, 100, eased([[0, 0], [21.6, 0], [15, 24], [0, 42]], [0, 1.4, 16, 3], 6), 44);
        mould.lathe(own(), 0, 0, 24, eased([[19, 0], [21.4, 0], [22.8, 6], [20, 6]], 0.8), 44);
        mould.lathe(iron, 0, 0, 0, eased([[0, 0], [14, 0], [10, 9], [0, 9]], 1.4), 30);
        for (const z of [54, 82]) { reel(mould, brass, 0, z > 60 ? 21 : 22, z, z > 60 ? 8 : 10.6, 6); reel(mould, { kind: "glass", colour: "#2f6283" }, 0, z > 60 ? 23 : 24, z, z > 60 ? 5.4 : 7.6, 4); }
    });
export const jelly = (): Mould =>
    model("chest jelly", (mould) => {
        mould.lathe(own(), 0, 0, 44, eased([[0, 4], [25, 6], [31, 0], [32, 8], [22, 32], [0, 40]], [0, 5, 2, 8, 16, 0], 5), 44);
        for (let arm = 0; arm < 8; arm++) {
            const [turn, reach] = [arm * 0.785 + 0.3, arm % 2 ? 22 : 13];
            mould.tube(own({ kind: "clay" }), Array.from({ length: 13 }, (_, step): Vec => [Math.cos(turn) * reach + Math.sin(step * 0.8 + arm * 1.7) * 4.6, Math.sin(turn) * reach * 0.8, 50 - step * (arm % 2 ? 3.4 : 4)]), (share) => 3.4 - 2 * share, 8);
        }
        for (const side of sides) { mould.ball(pupil, side * 10, 29, 56, 3.3, 2.2, 4.4); mould.ball(clay(cream), side * 10 - 1.1, 31, 58, 1.2, 0.8, 1.4); }
        mould.tube(pupil, curve([-4, 31.4, 52], [0, 32, 49], [4, 31.4, 52], 6), 0.9, 6);
    });
export const octopusToy = (): Mould =>
    model("chest octopus", (mould) => {
        const skin = own();
        mould.blob(skin, 0, 0, 54, 27, 24, 28, 0.05, 3, 1.3, 40);
        mould.blob(skin, 0, 0, 27, 22, 20, 13, 0.05, 6, 1.4, 32);
        for (let arm = 0; arm < 8; arm++) {
            const [turn, curl] = [arm * 0.785 + 0.39, arm % 2 ? 1 : -1];
            const [out, aside] = [Math.cos(turn), Math.sin(turn)];
            const reach = 36 + 8 * Math.abs(out);
            mould.tube(skin, [...curve([out * 12, aside * 11, 25], [out * reach * 0.8, aside * 26, 20], [out * reach, aside * 30, 5], 7), [out * (reach + 9), aside * 34 + curl, 4], [out * (reach + 15), aside * 36 + curl * 2, 9], [out * (reach + 13), aside * 36 + curl * 3, 15]], (share) => 7 - 4.4 * share, 11);
        }
        for (const side of sides) { mould.ball(clay(cream), side * 10, 20.4, 53, 7.4, 5, 8.6); mould.ball(pupil, side * 9.4, 24.4, 52.4, 3.8, 2.4, 4.8); }
        mould.tube(pupil, curve([-6, 22, 38], [0, 24.6, 33], [7, 22, 39], 7), 1.2, 7);
        for (const [x, z, spot] of [[-13, 73, 4], [-3, 79, 3], [13, 74, 3.4]]) mould.ball(clay(cream), x, 13, z, spot, spot * 0.6, spot);
    });

const walker = (hip: number, reach: number, foot = reach * 0.86) => ([x, y]: Flat, lean = 0): Lump[] => [bone([x, y, hip], [x + lean, y * 1.08, reach * 0.9], reach, foot, 2.4)];
export const turtleToy = (): Mould =>
    model("chest turtle", (mould) => {
        const skin = clay("#8fbf6a");
        sculpt(mould, skin, 1.3, [bone([20, 0, 14], [37, 0, 25], 6.4, 6, 3), egg(42, 0, 27, 9, 7.6, 7.6, 3), ...both((side) => [bone([17, side * 14, 9], [25, side * 19, 3.4], 5.4, 4.6), bone([-17, side * 14, 9], [-25, side * 18, 3.4], 5.4, 4.6)]), bone([-24, 0, 9], [-37, 0, 5], 3.6, 1)]);
        mould.lathe(clay("#e3cf96"), 0, 0, 7, eased([[0, 0], [30, 0], [33, 4], [28, 8]], 2), 44);
        mould.lathe(own(), 0, 0, 12, eased([[31, 0], [31, 6], [20, 24], [0, 28]], [0, 6, 12, 0], 6), 44);
        for (let plate = 0; plate < 7; plate++) { const turn = (plate / 6) * whole; const far = plate < 6 ? 19 : 0; mould.within(placed(moved(Math.cos(turn) * far, Math.sin(turn) * far, plate < 6 ? 33.6 : 39.4), spun(turn), spun(plate < 6 ? 0.64 : 0, 1)), () => mould.lathe(own({ colour: "#c9c9c9" }), 0, 0, -2, eased([[0, 0], [8.4, 0], [7.6, 3.4], [0, 3.8]], 1), 6)); }
        eyes(mould, [43, 0, 28], [8.6, 7, 7], 0.8, 0.3, 1.9);
    });
export const whaleToy = (): Mould =>
    model("chest whale", (mould) => {
        sculpt(mould, clay("#5d7fa6"), 2, [egg(14, 0, 34, 50, 27, 29), bone([-26, 0, 30], [-66, 0, 52], 17, 7, 14), bone([-66, 0, 53], [-84, 14, 64], 7, 3, 4), bone([-66, 0, 53], [-84, -14, 64], 7, 3, 4), bone([-68, 0, 54], [-86, 0, 58], 6, 3, 4), ...both((side) => [egg(4, side * 27, 18, 14, 9, 4, 4, spun(side * 0.5, 0))])], [{ skin: clay("#eee7d8"), lumps: [where((x, _, z) => z - 24 - x * 0.05 + 3 * Math.sin(x * 0.12))] }]);
        for (const side of sides) eye(mould, 47, side * 20.6, 36, 2.9, side * 1.1);
        for (const [lean, high] of [[-16, 25], [15, 27], [0, 30]]) mould.tube({ kind: "clay", colour: "#d6ecf2" }, curve([22, 0, 60], [22 + lean * 0.2, 0, 60 + high * 1.2], [22 + lean, 0, 62 + high * 0.72], 8), (share) => 2.4 + share * 1.6, 9);
    });

export const foxToy = (): Mould =>
    model("chest fox", (mould) => {
        const coat = "#dd7f36";
        const leg = walker(14, 2.9, 2.3);
        sculpt(mould, clay(coat), 1.2, [egg(-2, 0, 18, 14, 6.4, 6.6), egg(9, 0, 19, 7.6, 6.4, 7.4), ...both((side) => [...leg([-11, side * 4], -1.6), ...leg([11, side * 4], 1)]), bone([11, 0, 23], [18, 0, 32], 5.4, 5.4), egg(20, 0, 34, 7.6, 7.4, 6.8, 2), bone([25, 0, 32.4], [32, 0, 30.6], 3.4, 1.6, 2), ...limb(curve([-14, 0, 21], [-26, 0, 22], [-32, 0, 36], 6), 4, 6.4, 3), bone([-32, 0, 38], [-32.6, 0, 47], 5.6, 1.4, 3), ...both((side) => [bone([17.6, side * 4.4, 39], [16.4, side * 6.6, 48], 3.4, 0.8, 1.4)])], [
            { skin: clay("#fbf1de"), lumps: [egg(26, 0, 29.6, 9, 6, 3.6, 0), egg(15, 0, 21, 5, 4.6, 7, 0), egg(-33, 0, 47, 9, 9, 8, 0)] },
            { skin: clay("#4a3a38"), lumps: [where((_, __, z) => z - 6.4), ...both((side) => [egg(16.4, side * 6.8, 49, 5, 4, 5, 0)])] },
        ]);
        eyes(mould, [20, 0, 34], [7.8, 7.4, 6.8], 0.62, 0.2, 1.5);
        mould.blob(pupil, 33, 0, 31, 1.9, 2.1, 1.6, 0, 0, 1, 12);
    });
export const elephant = (): Mould =>
    model("chest elephant", (mould) => {
        const hide = "#97a1b0";
        const leg = walker(26, 8.4, 8);
        sculpt(mould, clay(hide), 2, [egg(-6, 0, 50, 36, 22, 25), egg(20, 0, 54, 18, 18, 20, 6), ...both((side) => [...leg([-26, side * 12]), ...leg([18, side * 12])]), egg(42, 0, 66, 19, 17, 19, 6), ...limb([[56, 0, 60], [67, 0, 46], [68, 0, 27], [72, 0, 15], [80, 0, 16]], 8, 4, 4), ...limb([[-40, 0, 58], [-48, 0, 44], [-48, 0, 34]], 2.6, 2, 2)], [{ skin: clay("#6f7888"), lumps: [where((_, __, z) => z - 4.4)] }]);
        for (const side of sides) {
            mould.within(placed(moved(34, side * 17, 68), spun(side * 0.5), spun(side * -0.16, 0)), () => { sculpt(mould, clay(hide), 1.6, [egg(-11, side * 3, 0, 17, 3, 21, 2)]); mould.ball(clay("#d3a5a4"), -11, side * 5, -1, 12, 2.4, 15.6); });
            mould.tube(clay("#f7eedb"), curve([54, side * 9, 55], [62, side * 12, 46], [71, side * 11, 50], 7), (share) => 3 - share * 2, 9);
            eye(mould, 55, side * 12, 72, 2.5, side * 0.9);
        }
    });
export const giraffe = (): Mould =>
    model("chest giraffe", (mould) => {
        const [coat, patch] = [colourOf("#ecbe62"), colourOf("#a4632f")];
        const spotted = (x: number, y: number, z: number): Vec => (z > 14 && Math.abs(lumps(x / 9 + 3, y / 9, z / 10 + 1)) > 0.115 && x < 47 ? patch : coat);
        const leg = walker(50, 4.8, 3.9);
        sculpt(mould, clay("#ecbe62"), 1.5, [egg(-4, 0, 62, 22, 11.6, 13), egg(11, 0, 67, 11, 10.6, 14, 4), ...both((side) => [...leg([-18, side * 7], -2), ...leg([12, side * 7], 1)]), bone([13, 0, 74], [33, 0, 132], 8.4, 5.6, 5), bone([34, 0, 138], [52, 0, 131], 6.6, 4.6, 3), ...both((side) => [bone([33, side * 3, 143], [31, side * 3.6, 153], 1.6, 1.4, 1), egg(31, side * 3.7, 155, 2.6, 2.6, 2.6, 1), bone([30, side * 5, 140], [25, side * 12, 142], 2.4, 1.2, 1)]), ...limb([[-25, 0, 66], [-31, 0, 54], [-31, 0, 42]], 1.6, 1.3, 1)], [{ skin: clay("#8a5a3a"), lumps: [where((_, __, z) => z - 5), egg(-31, 0, 39, 5, 5, 6, 0)] }, { skin: clay("#fbe9c4"), lumps: [egg(54, 0, 130, 9, 9, 7, 0)] }], spotted);
        for (let tuft = 0; tuft < 9; tuft++) mould.ball(clay("#8a5a3a"), 6 + tuft * 2.5, 0, 84 + tuft * 6.6, 3.2, 2, 4.8);
        eyes(mould, [38, 0, 138], [6.6, 6.4, 6.4], 0.95, 0.24, 2);
        for (const side of sides) mould.ball(pupil, 56.4, side * 2, 132, 0.8);
    });
export const lionToy = (): Mould =>
    model("chest lion", (mould) => {
        const [coat, mane] = ["#e4ab4c", "#a9542a"];
        const leg = walker(20, 5, 4.6);
        sculpt(mould, clay(coat), 1.5, [egg(-8, 0, 32, 25, 11.6, 12), egg(12, 0, 34, 12, 12, 14, 4), ...both((side) => [...leg([-26, side * 7], -2), ...leg([14, side * 8], 2), egg(19, side * 8.6, 3, 5.4, 4.6, 3, 2), egg(-26, side * 7.6, 3, 5.4, 4.6, 3, 2)]), ...limb(curve([-32, 0, 36], [-46, 0, 34], [-47, 0, 56], 6), 2.4, 1.9, 2)]);
        mould.within(placed(moved(24, 3, 50), spun(0.55)), () => {
            for (let lock = 0; lock < 15; lock++) { const turn = (lock / 15) * whole; mould.within(placed(spun(turn, 0), moved(0, 0, 16)), () => mould.blob(clay(mane), -2 + (lock % 2) * 3, 0, 0, 9, 6.6, 9, 0.1, lock, 1.4, 16)); }
            mould.ball(clay(mane), -5, 0, 0, 13, 19, 19);
            sculpt(mould, clay(coat), 1.1, [egg(6, 0, 0, 12, 13.4, 13), egg(16, 0, -4, 7, 7.4, 5.8, 3), ...both((side) => [egg(5, side * 11, 11.4, 3, 4.6, 4.6, 2)])], [{ skin: clay("#fbeccb"), lumps: [egg(20, 0, -6.4, 7, 8, 5.4, 0)] }]);
            eyes(mould, [6, 0, 1], [12, 13.4, 13], 0.44, 0.22, 2.1);
            mould.blob(pupil, 22.6, 0, -1.6, 2.2, 3.4, 2.2, 0, 0, 1, 14);
        });
        mould.blob(clay(mane), -47, 0, 60, 5, 5, 8, 0.16, 4, 1.8, 18);
    });
export const monkey = (): Mould =>
    model("chest monkey", (mould) => {
        const [fur, face] = ["#8a5a36", "#e6bd8c"];
        sculpt(mould, clay(fur), 1.3, [egg(0, 0, 26, 17, 14, 22), ...both((side) => [bone([side * 14, 0, 36], [side * 25, 8, 22], 5, 4.4), bone([side * 25, 8, 22], [side * 18, 17, 13], 4.4, 4.2), bone([side * 10, 4, 12], [side * 24, 13, 7], 7, 5.4), egg(side * 25, 17, 5.4, 6, 9, 5.2, 2)]), ...limb([[-12, -8, 12], [-31, -6, 9], [-41, -2, 22], [-38, 0, 37], [-30, 0, 36]], 3.2, 2.4, 3)], [{ skin: clay(face), lumps: [egg(0, 14, 24, 11, 8, 15, 0)] }]);
        sculpt(mould, clay(fur), 1.3, [egg(0, 2, 62, 20, 17, 18.6)], [{ skin: clay(face), lumps: [...both((side) => [egg(side * 6.6, 18, 65, 8.4, 9, 8.4, 0)]), egg(0, 18, 55, 14, 12, 9, 0)] }]);
        for (const side of sides) { mould.ball(clay(fur), side * 21, 0, 63, 7.4, 4.6, 8.4); mould.ball(clay(face), side * 21.6, 3, 63, 4.8, 2.6, 5.6); eye(mould, side * 6.8, 18.8, 65, 2.4, Math.PI / 2); }
        for (const side of sides) mould.ball(pupil, side * 1.8, 20.4, 58.4, 1);
        mould.tube(pupil, curve([-6, 18.6, 53.4], [0, 21.6, 48], [6, 18.6, 53.4], 7), 0.9, 6);
        for (let tuft = 0; tuft < 3; tuft++) mould.ball(clay(fur), (tuft - 1) * 4, 4, 81, 3, 3, 4.6);
    });
export const flamingoBird = (): Mould =>
    model("chest flamingo", (mould) => {
        const neck = curve([14, 0, 66], [37, 0, 70], [20, 0, 92], 7);
        sculpt(mould, clay("#ee8da8"), 1.2, [egg(-2, 0, 60, 18, 10, 11.4, 3, spun(-0.2, 1)), bone([-16, 0, 62], [-28, 0, 57], 6.4, 2, 4), ...limb([...neck, [17, 0, 104], [23, 0, 111]], 4.4, 3.4, 3), egg(26, 0, 111, 7, 5.4, 5.6, 2)], [{ skin: clay("#dd5f82"), lumps: [egg(-12, 0, 63, 14, 14, 6.4, 0, spun(-0.3, 1))] }]);
        for (const [x, y, knee] of [[1, 3.4, 0], [-3, -3.4, 9]]) {
            mould.tube(clay("#e2718c"), knee ? [[x, y, 50], [x + 9, y, 33], [x - 5, y, 31]] : [[x, y, 50], [x - 1, y, 28], [x, y, 2]], 1.5, 8);
            if (!knee) for (const turn of [-0.5, 0, 0.5]) mould.tube(clay("#e2718c"), [[x, y, 1.4], [x + 8 * Math.cos(turn), y + 8 * Math.sin(turn), 1]], 1.2, 6);
        }
        sculpt(mould, clay(cream), 0.9, [bone([31, 0, 110], [38, 0, 105], 3, 2, 1), bone([38, 0, 105], [38, 0, 99], 2, 0.8, 1)], [{ skin: pupil, lumps: [where((_, __, z) => z - 104)] }]);
        eyes(mould, [26, 0, 111], [7, 5.4, 5.6], 0.95, 0.24, 1.4);
    });
export const parrotToy = (): Mould =>
    model("chest parrot", (mould) => {
        mould.tube(timber, [[-26, 0, 8], [0, 0, 6], [28, 0, 9]], 3.4, 10);
        const coat = (lumps: readonly Lump[]) => sculpt(mould, own({ kind: "clay" }), 1.2, lumps);
        coat([egg(0, 0, 34, 13, 12, 21, 3, spun(0.24, 1)), egg(7, 0, 60, 12, 11.4, 12, 5), bone([-6, 0, 18], [-21, 0, -8], 6, 2.6, 4)]);
        for (const side of sides) {
            mould.within(placed(moved(-3, side * 11.4, 35), spun(0.36, 1)), () => { mould.ball(own(), 0, 0, 2, 9, 3.4, 15); mould.ball(clay("#e9b540"), -1, side * 0.6, -8, 6.4, 3, 9); });
            mould.ball(clay("#fbf0dc"), 11, side * 8.6, 61, 5, 3.4, 5.6);
            eye(mould, 12.6, side * 11.2, 62, 1.9, side * 1.2);
            for (const toe of [0, 4]) mould.tube(iron, [[4 + toe, side * 5, 16], [5 + toe, side * 5.4, 11], [5 + toe, side * 6, 6]], 1.4, 6);
        }
        sculpt(mould, clay("#3c3a40"), 0.9, [bone([17, 0, 62], [24, 0, 57], 5, 3, 2), bone([24, 0, 57], [23, 0, 50], 2.8, 0.8, 1)]);
        for (let plume = 0; plume < 3; plume++) mould.tube(clay("#e9b540"), curve([4 - plume * 3, 0, 70], [0 - plume * 5, 0, 82 - plume * 2], [-10 - plume * 5, 0, 82 - plume * 4], 6), (share) => 2.4 - share * 1.4, 7);
    });
export const snakeToy = (): Mould =>
    model("chest snake", (mould) => {
        const way = Array.from({ length: 29 }, (_, step): Vec => [-52 + step * 2.7, Math.cos(step * 0.5) * 9, 6 + 7 * Math.max(0, Math.sin(step * 0.66))]);
        const rise = curve([24, 6, 6], [38, 4, 8], [34, 2, 36], 8).concat(curve([35, 1, 42], [37, 0, 50], [46, 0, 48], 4));
        mould.tube(own(), [...way, ...rise], (share) => (share < 0.3 ? 1.6 + share * 16 : 6.4), 14);
        mould.ball(own(), 48, 0, 49, 10, 8, 7.4);
        for (let band = 3; band < 27; band += 3) { const [x, y, z] = way[band]; mould.ball(clay("#f0cf62"), x, y + 3, z + 3, 3.4, 3.2, 3.2 + (band > 8 ? 1 : -0.6)); }
        eyes(mould, [48, 0, 50], [9.4, 7.8, 7], 0.8, 0.46, 1.8);
        mould.tube(clay("#d2414b"), [[57, 0, 47], [64, 0, 46]], 0.9, 6);
        for (const side of sides) mould.tube(clay("#d2414b"), [[64, 0, 46], [68, side * 2.4, 47]], 0.7, 5);
    });
export const dragon = (): Mould =>
    model("chest dragon", (mould) => {
        const leg = walker(20, 6.6, 6);
        const tail = curve([-22, 0, 28], [-52, 0, 6], [-68, 0, 38], 8);
        const neck = curve([18, 0, 40], [40, 0, 48], [36, 0, 78], 7);
        sculpt(mould, own({ kind: "clay" }), 1.8, [egg(-4, 0, 34, 27, 17, 20), ...both((side) => [...leg([-18, side * 11]), ...leg([13, side * 11]), egg(20, side * 12, 4, 8, 6, 4, 2), egg(-12, side * 12, 4, 8, 6, 4, 2)]), ...limb(tail, 11, 3, 5), ...limb(neck, 12, 7.4, 5), egg(44, 0, 86, 13, 10.4, 10.4, 4), egg(57, 0, 82, 9, 8, 6.6, 4)]);
        for (let plate = 0; plate < 6; plate++) mould.within(placed(moved(17 + plate * 3.4, 0, 26 + plate * 7), spun(0.5 + plate * 0.13, 1)), () => mould.ball(clay("#f2d896"), plate > 3 ? 4 - plate : 6 - plate * 0.4, 0, 0, 7.6, 10.4 - plate * 0.7, 5));
        for (const [place, [x, , z]] of [...tail.slice(1, 8), ...neck.slice(1, 7)].entries()) mould.within(placed(moved(x - (place < 7 ? 1 : 10), 0, z + (place < 7 ? 9.6 - place : 3)), spun(place < 7 ? -0.5 : -1.1, 1)), () => mould.lathe(clay("#efb23c"), 0, 0, 0, eased([[0, 0], [4, 0], [0, 10]], 0.6), 10));
        mould.within(placed(moved(-71, 0, 42), spun(-0.4, 1)), () => cutOut(mould, clay("#efb23c"), [[-8, 0], [0, 18], [8, 0]], 0, 5, 1.4));
        for (const side of sides) {
            mould.within(placed(moved(-6, side * 12, 50), spun(side * -0.42, 0)), () => { cutOut(mould, clay("#efb23c"), softly([[8, 0], [2, 40], [-22, 48], [-22, 34], [-36, 32], [-32, 20], [-42, 12], [-20, 6]], [2, 3, 2, 5, 2, 5, 2, 4]), 0, 4, 1.4); mould.tube(own(), [[8, side * 2, 0], [2, side * 2, 40], [-22, side * 2, 48]], 2.4, 8); });
            mould.tube(clay("#efb23c"), curve([38, side * 5, 94], [33, side * 7, 104], [26, side * 8, 106], 6), (share) => 3.2 - share * 2.4, 8);
            mould.ball(pupil, 64.6, side * 3.4, 85, 1.4);
        }
        eyes(mould, [46, 0, 88], [12, 10, 10], 0.75, 0.24, 2.8);
    });

import type { Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { shade } from "../../Scenery.ts";
import { phaseOf } from "../../Theme.ts";
import { heron } from "../Beasts.ts";
import { castle, gonfalon } from "../CourtLand.ts";
import { aloft, apple, balloon, bar, boar, butt, cream, darkWood, easel, hayBale, oakWood, paintedDuck, paleWood, pavilion, pumpkin, shield, shrub, softened, straw, strawMan, twine, wheel } from "../FairLand.ts";
import type { Spot } from "../Folk.ts";
import { crowd, hat, person } from "../Folk.ts";
import type { Place } from "../Front.ts";
import { flagToy, flatToy, Front, showToy, skies, splined, standing } from "../Front.ts";
import { barrow, bloom } from "../GardenLand.ts";
import { basket } from "../Indoors.ts";
import { colourOf } from "../Isle.ts";
import { sheep, stall } from "../IsleModels.ts";
import * as models from "../Models.ts";
import { model } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { bale, nest, ringOf } from "../Outdoors.ts";
import { blade, brass, ink, luck, whole } from "../Props.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
interface Piece extends Point {
    look: string;
    radius: number;
    worth: number;
    rings?: number;
    squeeze?: number;
    turned?: number;
}
interface Tent {
    x: number;
    foot: number;
    size: number;
}
interface Box4 {
    x: number;
    y: number;
    width: number;
    height: number;
}

const foot = 872;
const high = 206;
const cloths = ["#4f7ba6", "#5f9b5a", "#c9553f", "#e0a63c"];
const leaves = ["#6fb653", "#5da552", "#83c257", "#4f9a56"];

const gallows = (mould: Mould, left: number, right: number): void => {
    for (const x of [left, right]) {
        for (const side of [-1, 1]) bar(mould, oakWood, [x + side * 5, high], [x + side * 46, foot + 6], 22, side * 14 - 40, 22);
        bar(mould, paleWood, [x - 36, 640], [x + 36, 640], 16, -40, 14);
        mould.tube(twine, [[x - 30, 634, -28], [x + 26, 646, -28]], 4, 6);
    }
    bar(mould, oakWood, [left - 34, high], [right + 34, high], 28, -40, 30);
    for (const x of [left - 38, right + 38]) mould.ball(brass, x, high, -40, 17);
};

const mown = (x: number): string => (Math.floor((x + 6000) / 262) % 2 ? "#6b9b43" : "#83b052");
const meadow = (place: Place, skin: Skin | null): void => place.ground(skin, { rough: 0.7, toneAt: mown });
const rails = (place: Place, row: number): void => {
    const { loose } = place.toys;
    const [from, to] = [place.at(590, row), place.at(1550, row)];
    for (let sleeper = 0; sleeper <= 13; sleeper++) loose.box({ ...darkWood, along: 1 }, from.x + ((to.x - from.x) * sleeper) / 13, from.y, from.z - 2, 24, 74, 9, 3);
    for (const side of [-22, 22]) loose.box({ kind: "metal", colour: "#a7aeb8" }, (from.x + to.x) / 2, from.y + side, from.z + 6, to.x - from.x + 40, 7, 8, 2);
    for (const { x, y, z } of [from, to]) {
        for (const side of [-24, 24]) loose.box(oakWood, x, y + side, z - 6, 18, 16, 46, 4);
        loose.box({ kind: "painted", colour: "#c9553f" }, x, y, z + 24, 12, 76, 17, 4);
    }
};
const hangs = new Set(["glide", "lift", "swing", "scales"]);

const stands: { [kind: string]: (place: Place, parts: readonly Piece[], x: number, tones: readonly string[], toneOf: (worth: number) => string) => void } = {
    still: ({ toys: { loose } }, [{ x, y, radius, rings = 10 }], _, tones) => {
        easel(loose, x, y, radius, foot);
        loose.within(moved(x, y), () => butt(loose, radius, rings, tones));
    },
    shields: ({ toys: { loose } }, parts, x, _, toneOf) => {
        for (const side of [-1, 1]) {
            bar(loose, oakWood, [x + side * 292, 240], [x + side * 292, foot + 6], 28, -34);
            loose.tube(darkWood, [[x + side * 292, 420, -40], [x + side * 300, foot + 6, -210]], 11, 8);
            loose.ball(brass, x + side * 292, 232, -34, 18);
        }
        for (const [at, y] of [300, 470, 640, 770].entries()) bar(loose, at % 2 ? paleWood : oakWood, [x - 300, y], [x + 300, y], 22, -30, 16);
        for (const { x: middle, y, radius, worth } of parts) loose.within(moved(middle, y), () => shield(loose, radius, toneOf(worth)));
    },
    apples: (place, parts) => {
        const { loose } = place.toys;
        for (const [at, man] of parts.filter(({ look }) => look === "straw").entries()) {
            const foot = man.y + (178 * man.radius) / 80;
            place.flat(() => {
                strawMan(loose, man.x, foot, man.radius / 80, at);
                for (const { x, y, look } of parts) if (look === "apple" && x === man.x) loose.within(moved(x, y, 6), () => apple(loose));
            }, -place.at(man.x, foot).y);
        }
    },
    far: (place, [{ x, y, radius, rings = 5 }], _, tones) => {
        const { toys } = place;
        const { loose } = toys;
        const base = place.at(x, 742);
        const [wide, deep, high] = [350 * base.grown, 190, 176 * base.grown];
        toys.blades = 10;
        loose.wear({ kind: "grass", colour: "#ffffff" });
        loose.weave(72, 17, (side, ring) => {
            const [turn, share] = [(side / 72) * whole, ring / 16];
            const rest = 1 - share * share;
            const [atX, atY] = [base.x + Math.cos(turn) * share * wide, base.y + Math.sin(turn) * share * deep];
            const slope = 6 * share * rest * rest * high;
            loose.dye(colourOf(mown(atX)));
            loose.corner(atX, atY, toys.heightAt(atX, atY) + high * rest ** 3 - (ring === 16 ? 2 : 0), (Math.cos(turn) * slope) / wide, (Math.sin(turn) * slope) / deep, 1);
        }, true);
        for (let stone = 0; stone < 37; stone++) {
            const turn = (stone / 36) * Math.PI + 0.03 * luck(stone, 1);
            const [atX, atY] = [base.x + Math.cos(turn) * wide * 0.95, base.y + Math.sin(turn) * deep * 0.95];
            const reach = 15 + 7 * luck(stone, 2);
            loose.blob({ kind: "stone", colour: ["#e0d5c1", "#cbbda6", "#efe6d4"][(stone * 7) % 3] }, atX, atY, toys.heightAt(atX, atY) + 7, reach * 1.2, reach, reach * 0.8, 0.2, stone, 2, 16);
        }
        for (const [across, down, tone] of [[-170, 0.5, "#ffd04a"], [-104, 0.2, "#ff9fc0"], [128, 0.3, "#ffffff"], [186, 0.6, "#ffd04a"], [60, 0.6, "#ff9fc0"], [-40, 0.7, "#ffffff"], [-214, 0.3, "#ffffff"], [222, 0.4, "#ff9fc0"]] as const) {
            const [atX, atY] = [base.x + across * base.grown, base.y + deep * down];
            toys.put(bloom(across & 3), atX, atY, { size: 1.7, tint: tone, z: toys.heightAt(atX, atY) + high * (1 - (across / 350) ** 2 - down * down) ** 3 });
        }
        place.flat(() => {
            for (const side of [-1, 1]) loose.tube(oakWood, [[x + side * 30, y, -34], [x + side * 68, 622, -6]], 9, 8);
            loose.tube(darkWood, [[x, y, -40], [x, 616, -150]], 8, 8);
            loose.within(moved(x, y), () => butt(loose, radius, rings, tones));
        }, -base.y);
    },
    scales: ({ toys: { loose } }, _, x) => {
        bar(loose, oakWood, [x, 296], [x, foot + 4], 38, -50);
        for (const side of [-1, 1]) bar(loose, paleWood, [x, 690], [x + side * 104, foot], 20, -50, 18);
        bar(loose, darkWood, [x - 130, foot + 2], [x + 130, foot + 2], 24, -50, 40);
        loose.box(darkWood, x, foot + 2, -130, 24, 24, 170, 5);
        for (const y of [430, 600]) loose.box({ kind: "metal", colour: "#e0b64a" }, x, y, -72, 44, 12, 44, 3);
    },
    glide: (place) => rails(place, 888),
    lift: ({ toys: { loose } }, [{ radius }], x) => {
        gallows(loose, x - radius - 70, x + radius + 70);
        for (const side of [-1, 1]) {
            loose.within(moved(x + side * 70, high, -14), () => loose.lathe(paleWood, 0, 0, -8, eased([[0, 0], [20, 0], [16, 8], [20, 16], [0, 16]], [0, 2, 3, 2, 0]), 28));
            loose.tube(twine, [[x + side * 70, high, -4], [x + side * 70, 560, -8], [x + side * 70, foot, -14]], 4.6, 8);
        }
    },
    swing: ({ toys: { loose } }, _, x) => gallows(loose, x - 480, x + 480),
    spin: ({ toys: { loose } }, [{ y }], x) => {
        bar(loose, oakWood, [x, y - 318], [x, foot + 4], 32, -64);
        for (const side of [-1, 1]) bar(loose, paleWood, [x, foot - 78], [x + side * 124, foot + 2], 22, -64, 20);
        loose.box(darkWood, x, foot, -190, 26, 24, 250, 5);
        loose.ball(brass, x, y - 330, -64, 21);
    },
    boar: (place, parts) => {
        rails(place, 806);
        for (const { look, x, y } of parts) if (look === "bush") place.flat(() => place.toys.loose.within(placed(moved(x, y), sized(0.96)), () => shrub(place.toys.loose, Math.round(x / 210) % 3)), -place.at(x, 820).y);
    },
    popup: (place, parts) => {
        for (const { look, x, y } of parts) if (look === "bale") place.flat(() => place.toys.loose.box({ kind: "cloth", colour: "#c99f43" }, x, y + 5, -70, 230, 146, 60, 12), -place.at(x, y + 82).y);
    },
    ducks: ({ toys: { loose } }, _, __, ___) => {
        const [left, right, middle] = [570, 1570, 1070];
        loose.box({ kind: "painted", colour: "#4d80ab" }, middle, 556, -170, right - left + 90, 580, 16, 4);
        for (const x of [left - 14, right + 14]) loose.box({ kind: "painted", colour: "#4576a0" }, x, 560, -165, 14, 580, 160, 3);
        for (const [x, y, size] of [[720, 320, 1], [1010, 520, 0.8], [1330, 330, 1.2], [1450, 540, 0.9], [800, 560, 1.1]] as const) for (const [aside, up, reach] of [[-26, 4, 20], [0, -6, 28], [28, 4, 22]]) loose.ball({ kind: "painted", colour: "#a9cbe0" }, x + aside * size, y + up * size, -154, reach * size, reach * 0.66 * size, 5);
        for (const { y, radius } of [{ y: 408, radius: 48 }, { y: 622, radius: 60 }]) for (const [line, tone] of [[0, "#3f8fc4"], [1, "#69b2dc"]] as const) loose.slab({ kind: "painted", colour: tone }, [[[left, y + radius * 0.94 + 48], ...Array.from({ length: 121 }, (_____, step): Flat => [left + (step / 120) * (right - left), y + radius * 0.94 + line * 16 - 20 * Math.abs(Math.sin((step / 120) * Math.PI * 20 + line * 0.9))]), [right, y + radius * 0.94 + 48]]], -40 + line * 12, 9, 3);
        for (let board = 0; board < 5; board++) loose.box({ kind: "wood", colour: board % 2 ? "#a87b4f" : "#b88a5a" }, middle, 764 + board * 23, -10, right - left + 6, 22, 24, 4);
        loose.box(paleWood, middle, 750, -20, right - left + 60, 16, 60, 5);
        for (const x of [left - 4, right + 4]) {
            bar(loose, { kind: "painted", colour: "#c9553f" }, [x, 262], [x, foot + 4], 34, 6);
            for (let band = 0; band < 6; band++) loose.box(cream, x, 300 + band * 100, -13, 38, 30, 38, 5);
        }
        for (let strip = 0; strip < 12; strip++) {
            const skin: Skin = { kind: "cloth", colour: strip % 2 ? "#f5ead2" : "#d2553f" };
            const at = left - 28 + strip * 88;
            loose.sheet(skin, 5, 9, (across, down) => [at + across * 88, 196 + down * 56, -150 + down * 210 + Math.sin(across * Math.PI) * 5]);
            loose.sheet(skin, 13, 5, (across, down) => [at + across * 88, 251 + down * 34 * (0.25 + 0.75 * Math.sin(across * Math.PI) ** 0.6), 60 + 3 * Math.sin(across * Math.PI)]);
        }
    },
    wheel: ({ toys: { loose } }, _, x) => {
        for (const side of [-1, 1]) bar(loose, oakWood, [x, 490], [x + side * 176, foot + 6], 32, -60);
        bar(loose, paleWood, [x - 112, 740], [x + 112, 740], 20, -56, 18);
        loose.tube(darkWood, [[x, 500, -70], [x, foot + 4, -260]], 14, 8);
    },
    tossed: ({ toys: { loose } }) => {
        for (const side of [-1, 1]) {
            const x = 1070 + side * 420;
            for (let plank = 0; plank < 3; plank++) loose.box({ kind: "wood", colour: ["#a87b4f", "#94683f", "#b88a5a"][plank] }, x, 817 + plank * 30, -6, 184 - plank * 12, 27, 14, 4);
            for (const across of [-78, 78]) bar(loose, darkWood, [x + across, 800], [x + across * 0.84, 896], 18, 4, 22);
            for (let plank = 0; plank < 3; plank++) loose.box(darkWood, x, 817 + plank * 30, -120, 184 - plank * 12, 27, 14, 4);
            for (const across of [-1, 1]) loose.box(darkWood, x + across * 84, 846, -110, 12, 90, 108, 3);
            for (const [across, tone] of [[-46, "#e8872e"], [4, "#d9731f"], [48, "#ee9a3c"]] as const) pumpkin(loose, x + across, 796 + Math.abs(across) * 0.14, 34, tone, -50);
        }
    },
};

const royalBox = (): Mould =>
    model("fair royalBox", (mould) => {
        const [purple, gold]: Skin[] = [{ kind: "cloth", colour: "#84508f" }, { kind: "cloth", colour: "#e6b548" }];
        mould.box(oakWood, 0, 0, 0, 104, 62, 27, 3);
        for (let step = 0; step < 2; step++) mould.box(paleWood, 0, 38 + step * 9, 0, 40, 12, 18 - step * 9, 2);
        for (let strip = 0; strip < 10; strip++) mould.sheet(strip % 2 ? gold : purple, 7, 4, (across, down) => [-52 + (strip + across) * 10.4, 32.4 + Math.sin(across * Math.PI), 27 - down * (8 + 9 * Math.sin(across * Math.PI))]);
        mould.sheet(purple, 25, 5, (across, down) => [(across - 0.5) * 92, -25 + 2.6 * Math.sin(across * 34), 112 - down * 86]);
        for (const x of [-46, 46]) for (const y of [-25, 26]) mould.lathe({ kind: "painted", colour: "#f3e2b8" }, x, y, 27, eased([[0, 0], [4, 0], [2.6, 6], [2.6, 78], [4.4, 86], [0, 88]], [0, 1.4, 4, 4, 1, 0]), 16);
        mould.within(placed(moved(0, 0, 112), sized(1, 0.68, 1), spun(Math.PI / 4)), () => {
            for (const [low, reach, high, skin] of [[0, 78, 40, purple], [-1, 80, 3, gold], [39, 6, 6, gold]] as const) mould.lathe(skin, 0, 0, low, eased([[0, 0], [reach, 0], [reach * (high < 10 ? 1 : 0.42), high * 0.62], [0, high]], [0, 1, high < 10 ? 0.6 : 9, 0]), 4);
        });
        for (let strip = 0; strip < 11; strip++) mould.sheet(strip % 2 ? purple : gold, 7, 4, (across, down) => [-55 + (strip + across) * 10, 38, 113 - down * (7 + 8 * Math.sin(across * Math.PI))]);
        mould.ball(brass, 0, 0, 160, 5);
        mould.box(gold, 0, -4, 27, 32, 26, 13, 3);
        mould.within(placed(moved(0, -16, 27), spun(Math.PI / 2, 0)), () => mould.slab({ kind: "felt", colour: "#b23a42" }, [softened([[-19, 0], [19, 0], [19, 44], [0, 62], [-19, 44]], 2)], 0, 6, 2));
        for (const side of [-1, 1]) mould.ball(brass, side * 18, -12, 74, 3.4);
    });
const quintain = (): Mould =>
    model("fair quintain", (mould) => {
        mould.lathe(oakWood, 0, 0, -3, eased([[0, 0], [5.4, 0], [4.4, 38], [0, 38]], 1), 16);
        for (let leg = 0; leg < 4; leg++) mould.within(spun(leg * 1.571 + 0.7), () => mould.tube(darkWood, [[22, 0, 0], [3, 0, 17]], 2.6, 7));
        mould.lathe(brass, 0, 0, 33, eased([[0, 0], [7, 0], [7, 3], [0, 3]], 1), 20);
    });
const woodenKnight = (): Mould =>
    model("fair woodenKnight", (mould) => {
        const [red, tin]: Skin[] = [{ kind: "painted", colour: "#c04a40" }, { kind: "metal", colour: "#b4bcc6" }];
        mould.lathe(red, 0, 0, 0, eased([[0, 0], [9, 0], [14, 18], [11, 29], [0, 33]], [0, 4, 8, 6, 0]), 32);
        for (const [z, reach] of [[8, 12], [19, 14]]) mould.tube(cream, ringOf(reach, z, 40), 1.5, 7);
        mould.lathe(tin, 0, 0, 31, eased([[0, 0], [9, 0], [10, 9], [8, 18], [0, 22]], [0, 2, 4, 8, 0]), 30);
        mould.box(ink, 0, 9, 41, 14, 3, 2.4, 1);
        for (const x of [-4, 0, 4]) mould.ball(ink, x, 9.4, 36, 1);
        mould.tube({ kind: "cloth", colour: "#e6b548" }, splined([[0, -2, 51], [0, -4, 62], [0, -13, 65], [0, -20, 55]], 5), (share) => 4.6 - 2.6 * share, 9);
        mould.tube(oakWood, [[-38, 0, 25], [40, 0, 25]], 3.4, 10);
        mould.within(placed(moved(-37, 4, 25), spun(-Math.PI / 2, 0)), () => {
            for (const [share, up, skin] of [[1, 0, cream], [0.8, 2, { kind: "painted", colour: "#4f7ba6" }]] as const) mould.slab(skin, [softened([[-15, -17], [15, -17], [15, 4], [0, 21], [-15, 4]].map(([x, y]): Flat => [x * share, y * share]), 2)], up, 3, 1);
            mould.ball(brass, 0, -2, 5, 3.4);
        });
        mould.tube(twine, [[39, 0, 25], [41, 0, 9]], 1.2, 6);
        mould.ball({ kind: "cloth", colour: "#c79f62" }, 41, 0, 1, 8, 8, 9);
    });
const knightAt = [424, 694] as const;
const turns = 24;
const knight = (step: number): Wanted => ({ key: `fair knight ${step}`, box: [170, 156, 28], floats: true, build: standing((toys) => toys.put(woodenKnight(), 0, 0, { size: 1.4, turn: (step / turns) * whole }), 0.06) });
const flyingHat: Wanted = { key: "fair hat", box: [90, 90], floats: true, build: standing((toys) => toys.put(hat("straw"), 0, 0, { size: 2.1, tint: "#c9553f" }), 0.5) };
export const drawFairLife = (context: Paint, wind: number, now: number): void => {
    const since = (now % 8600) / 1000;
    const step = Math.round(2 * turns * (1 - (1 - Math.min(1, since / 2.6)) ** 2)) % turns;
    const { key, box, build } = knight(step);
    fair.hazed(context, knightAt[1], () => drawToy(context, key, knightAt[0], knightAt[1] - 50, box, build, { floats: true, others: () => Array.from({ length: turns }, (_, at) => knight(at)) }));
    const share = ((now + 5000) % 11000) / 5200;
    if (Math.abs(wind) < 3 || share > 1) return;
    context.globalAlpha = clamp((1 - share) * 6, 0, 1) * clamp(share * 12, 0, 1);
    fair.hazed(context, 752, () => showToy(context, flyingHat, 310 + Math.sign(wind) * (share * 400 - 200), 752 - 170 * share + 24 * Math.sin(share * 11), { turn: Math.sign(wind) * share * 5, size: 1 - 0.45 * share }));
    context.globalAlpha = 1;
};

const longGrass = (variant: number): Mould =>
    model(`fair longGrass${variant}`, (mould) => {
        for (let leaf = 0; leaf < 14; leaf++) blade(mould, { kind: "grass", colour: ["#86b552", "#9cc563", "#6f9f45"][leaf % 3] }, (luck(variant, leaf) - 0.5) * 22, (luck(variant + 2, leaf) - 0.5) * 6, -2, leaf * 2.4 + variant, 4 + 8 * luck(variant, leaf + 9), 20 + 18 * luck(variant, leaf + 4), 1.7);
        for (const [x, tone] of [[-6, "#ffffff"], [7, ["#ffd04a", "#ff9fc0", "#ffffff"][variant]]] as const) {
            mould.tube({ kind: "foliage", colour: "#6f9f45" }, [[x * 0.6, 3, 0], [x, 3, 34 + x]], 0.8, 5);
            mould.ball({ kind: "clay", colour: tone }, x, 3, 35 + x, 3.4);
        }
    });
const tuft = (variant: number): Wanted => ({ key: `fair tuft ${variant}`, box: [130, 120, 42], floats: true, build: standing((toys) => toys.put(longGrass(variant), 0, 0, { size: 1.9 }), 0.16) });
const tuftsAt = [[214, 1012], [318, 1050], [430, 1004], [540, 1046], [650, 1018], [762, 1056], [1170, 1054], [1282, 1022], [1396, 1050], [1492, 1006], [1596, 1048]] as const;
export const drawGrass = (context: Paint, wind: number, now: number): void => {
    fair.hazed(context, 1010, () => { for (const [at, [x, y]] of tuftsAt.entries()) showToy(context, tuft(at % 3), x, y, { turn: wind * 0.055 + 0.035 * Math.sin(now / 420 + x / 160), size: 0.9 + 0.3 * luck(3, at), others: () => [0, 1, 2].map(tuft) }); });
};

const comingSign = flatToy("fair coming", [170, 190, -82], (mould) => {
    for (const side of [-1, 1]) mould.tube({ kind: "metal", colour: "#8d8478" }, [[side * 34, 0, 10], [side * 40, 38, 10]], 3, 8);
    mould.lathe(paleWood, 0, 92, -6, eased([[0, 0], [68, 0], [74, 7], [71, 16], [60, 16], [57, 10], [0, 10]], [0, 3, 4, 3, 2, 1, 0]), 60);
    mould.lathe({ kind: "wood", colour: "#4d3829" }, 0, 92, 1, eased([[0, 0], [58, 0], [58, 5], [0, 5]], [0, 1, 1, 0]), 48);
    for (const side of [-1, 1]) mould.ball(brass, side * 40, 40, 12, 5.5);
});
export const drawComingSign = (context: Paint): boolean => showToy(context, comingSign, 0, 0);
export const way: Flat[] = [[-58, -15], [6, -15], [6, -44], [60, 0], [6, 44], [6, 15], [-58, 15]];
const wayToy = flatToy("fair way", [150, 120], (mould) => mould.slab({ kind: "painted", colour: "#f0ad3c" }, [softened(way, 2)], 0, 8, 3));
export const drawWayToy = (context: Paint): boolean => showToy(context, wayToy, 0, 0);

export const fair = new Front({ foot, horizon: 560, sky: { ...skies.day, bands: ["#5fb0e8", "#97d0f0", "#cfe9ea", "#fbf0cf"], haze: "#d9e8d4", mood: { ...skies.day.mood, tint: [1.05, 1, 0.93] } }, seed: 47 });
export const layFair = (tents: readonly Tent[], post: { x: number; top: number; foot: number }, board: Box4, signTop: number) => (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    toys.blades = 10;
    place.range([[-200, 500], [120, 470], [360, 498], [620, 462], [900, 500], [1160, 476], [1500, 505], [2100, 470]], 9000, { colour: "#6f93b8", soft: 60, rough: 0.35, kind: "felt" });
    place.hill("#93bb74", 330, 512, 1500, 5200);
    place.hill("#86b266", 1090, 528, 1200, 4400);
    place.hill("#7ba650", 1566, 532, 900, 2700, "grass");
    meadow(place, { kind: "grass", colour: "#7ba64a" });
    place.strip({ kind: "sand", colour: "#d8bd88" }, [[1562, 536, 16], [1520, 560, 20], [1400, 584, 26], [1330, 612, 32], [1230, 652, 40]]);
    place.strip({ kind: "water", colour: "#5fa6c9" }, [[1010, 541, 5], [936, 548, 9], [1000, 556, 15], [1120, 565, 24], [900, 577, 40], [690, 588, 58], [470, 600, 80], [140, 610, 100], [-200, 616, 110]], 2);
    place.put(castle(), 1566, 536, { size: 1, turn: 0.1 });
    place.put(nest(1), 1566, 536, { size: 0.82, z: 238 });
    for (const [px, turn] of [[1557, 0.2], [1577, 2.9]]) place.put(heron(2, turn < 1), px, 536, { size: 0.95, z: 244, turn });
    place.strew([models.oak, models.tree, models.pine], 26, [-60, 548, 700, 586], { size: [1, 1.8], tints: leaves, apart: 34, skip: (px, row) => row > 582 - (px - 480) * 0.03 });
    place.strew([models.tree, models.oak], 9, [700, 552, 1300, 574], { size: [0.7, 1.1], tints: leaves, apart: 80 });
    place.strew([models.oak, models.tree], 13, [1700, 548, 1980, 590], { size: [1.1, 1.9], tints: leaves, apart: 36 });
    place.fence("wattle", [[-140, 648], [260, 642], [700, 650], [1160, 644], [1560, 650], [2060, 644]], { size: 1.25 });
    for (const [variant, px, row, turn] of [[0, 806, 604, 0.3], [1, 884, 598, 2.9], [2, 1140, 594, 0.2], [0, 1216, 586, 2.7]] as const) place.put(sheep(variant), px, row, { size: 1.05, turn });
    for (const [at, { x, foot: row, size }] of tents.entries()) if (at < 3) place.put(pavilion(at), x, row, { size, tint: cloths[at], turn: (at - 1.5) * 0.08 });
    const box = tents[3];
    place.put(royalBox(), box.x, box.foot, { size: box.size * 1.7, turn: -0.12 });
    place.put(person({ build: 0, legs: "sit", arms: "wave", wears: "robe", shirt: "#b23a42", head: "crown", hat: "#f2c14a", hair: "#a55f3d" }), box.x, box.foot, { size: box.size * 2.1, z: 44 * box.size * 1.7, turn: -0.12 });
    place.put(stall(1), 238, 716, { size: 3.3, turn: 0.1 });
    place.put(stall(2), 1744, 700, { size: 3, turn: -0.12 });
    place.put(quintain(), ...knightAt, { size: 1.4 });
    place.put(gonfalon(1), 1540, 708, { size: 2.1, tint: "#b8453f", other: "#f0dfb4" });
    place.strung("pennants", [[-20, 560], [96, 520], [330, 566]], 700, { sag: 22, size: 1.4 });
    place.strung("pennants", [[1430, 542], [1640, 500], [1846, 520], [1960, 560]], 700, { sag: 24, size: 1.4, seed: 5 });
    const behind = -place.at(post.x, post.foot).y;
    place.flat(() => {
        loose.box({ ...oakWood, along: 1 }, post.x, (post.top + post.foot) / 2 - 8, -9, 20, post.foot - post.top + 30, 18, 4);
        loose.ball(brass, post.x, post.top - 28, 0, 15);
        const [x, y] = [board.x + board.width / 2, board.y + board.height / 2];
        loose.box({ kind: "wood", colour: "#3d2d22" }, x, y, 8, board.width + 6, board.height + 6, 8, 2);
        for (let row = 0; row < 4; row++) loose.box({ kind: "wood", colour: ["#5b4230", "#523b2b", "#634835", "#573f2e"][row] }, x, board.y + (row + 0.5) * (board.height / 4), 12, board.width + 6, board.height / 4 - 1.5, 12, 2.4);
        for (const side of [-1, 1]) {
            bar(loose, paleWood, [x - board.width / 2 - 12, y + side * (board.height / 2 + 4)], [x + board.width / 2 + 12, y + side * (board.height / 2 + 4)], 20, 24, 22);
            bar(loose, paleWood, [x + side * (board.width / 2 + 4), y - board.height / 2 - 12], [x + side * (board.width / 2 + 4), y + board.height / 2 + 12], 20, 23, 20);
        }
        for (const sideX of [-1, 1]) for (const sideY of [-1, 1]) loose.ball(brass, x + sideX * (board.width / 2 + 4), y + sideY * (board.height / 2 + 4), 36, 7);
    }, behind);
    place.flat(() => {
        for (const side of [-92, 92]) for (let link = 0; link < 8; link++) loose.within(placed(moved(960 + side, signTop - 24 - link * 14, 4), spun(Math.PI / 2, 1), ...(link % 2 ? [spun(Math.PI / 2, 1)] : [])), () => loose.tube({ kind: "metal", colour: "#8d8478" }, ringOf(6, 0, 14).map(([x, y]): Vec => [x * 0.7, y * 1.5, 0]), 1.8, 6));
        loose.box(paleWood, 960, signTop, -6, 268, 62, 14, 7);
        loose.box({ kind: "wood", colour: "#4d3829" }, 960, signTop, 2, 248, 44, 9, 5);
    });
    const people = (left: number, right: number, row: number, size: number, seed: number, turn: number) => {
        const count = Math.round((right - left) / 58);
        const { grown } = place.at((left + right) / 2, row);
        crowd(toys, Array.from({ length: count }, (_, at): Spot => {
            const { x, y, z } = place.at(left + (at + 0.5 + 0.28 * Math.sin(at * 5.3 + seed)) * ((right - left) / count), row + 5 * Math.sin(at * 3.7 + seed));
            return [x, y, z];
        }), { seed, size: size * grown, turn, up: 0.12, arms: ["rest", "clap", "cheer", "wave", "rest", "hips"], wears: ["dress", "trousers", "robe"], heads: ["straw", "bob", "flat", "long", "wreath", "scarf", "short", "cone", "curls", "bun"], shirts: ["#c9685a", "#6f95b8", "#dcb35c", "#7fa06a", "#a97fa8", "#e6d8ba", "#8a8fb4"], trousers: ["#55698c", "#6a5145", "#8b7a62"] });
    };
    people(20, 516, 852, 2.5, 3, -0.55);
    people(44, 500, 900, 2.65, 8, -0.5);
    people(1590, 1900, 852, 2.5, 5, 0.55);
    people(1604, 1890, 900, 2.65, 11, 0.5);
    for (const [left, right] of [[18, 520], [1580, 1902]] as const) place.fence("rope", [[left, 930], [right, 930]], { size: 1.7, tint: "#c9553f" });
    const props = place.at(112, 1000);
    place.put(bale(1), 112, 1000, { size: 2.3, turn: 0.24 });
    loose.within(placed(moved(props.x + 74, props.y + 24, props.z), spun(-0.3, 1), sized(1.7)), () => {
        loose.lathe({ kind: "clay", colour: "#8a4f34" }, 0, 0, 0, eased([[0, 0], [9, 0], [12, 48], [10, 48], [8, 4], [0, 4]], 1), 20);
        for (let arrow = 0; arrow < 6; arrow++) {
            const [x, y] = [Math.cos(arrow * 1.05) * 6, Math.sin(arrow * 1.05) * 6];
            loose.tube({ kind: "wood", colour: "#d9b884" }, [[x * 0.4, y * 0.4, 6], [x * 1.5, y * 1.5, 70 + (arrow % 3) * 4]], 1.1, 5);
            for (const side of [-1, 1]) loose.sheet({ kind: "paper", colour: arrow % 2 ? "#f4ead2" : "#d9553f" }, 3, 4, (across, down) => [x * 1.5 + side * across * 4.4, y * 1.5, 72 + (arrow % 3) * 4 - down * 14 - across * 4]);
        }
    });
    place.put(barrow(0), 1822, 1000, { size: 1.8, turn: -0.35, tint: "#b8763f" });
    place.put(basket(0), 1682, 1006, { size: 1.7, turn: 0.2 });
    place.strew([bloom], 22, [600, 664, 1540, 700], { size: [0.9, 1.4], tints: ["#ffffff", "#ffd04a", "#ff9fc0"], apart: 20, clumps: 2 });
    for (const [left, right] of [[230, 640], [1440, 1640]]) place.strew([bloom], 16, [left, 960, right, 1030], { size: [1.3, 2], tints: ["#ffffff", "#ffd04a", "#ff9fc0"], apart: 24 });
    toys.top = Math.max(toys.top, 900);
};

const stood = new Set(["far", "apples", "glide", "boar", "popup"]);
export const layStand = (kind: string, parts: readonly Piece[], x: number, tones: readonly string[], toneOf: (worth: number) => string) => (place: Place): void => {
    meadow(place, kind === "far" ? null : { kind: "shadow", colour: "#ffffff" });
    const build = () => stands[kind]?.(place, parts, x, tones, toneOf);
    if (stood.has(kind)) build();
    else place.flat(build);
};

const bush = (variant: number): Wanted => flatToy(`fair bush ${variant}`, [310, 250], (mould) => shrub(mould, variant));
const plate = (tone: string): Wanted => flatToy(`fair plate ${tone}`, [150, 150], (mould) => {
    mould.lathe({ kind: "enamel", colour: "#f3e7cd" }, 0, 0, -8, eased([[0, 0], [52, 0], [64, 9], [60, 13], [54, 9], [0, 7]], [0, 3, 2, 2, 3, 0]), 56);
    mould.lathe({ kind: "enamel", colour: tone }, 0, 0, -1, eased([[0, 0], [55, 0], [53, 5], [0, 6]], [0, 1, 3, 0]), 52);
});
const tumbling = (tone: string, step: number): Wanted => flatToy(`fair pumpkin ${tone} ${step}`, [190, 190], (mould) => pumpkin(mould, 0, 0, 68, tone, 0, (step / 24) * whole));
const plain = (kind: string, radius: number, rings: number, tones: readonly string[], tone: number): Wanted => {
    const reach = radius * 2 + 60;
    if (kind === "glide") return flatToy(`fair glide ${tone}`, [700, 860, -90], (mould) => {
        mould.within(moved(0, -530), () => {
            easel(mould, 0, 530, radius, foot);
            for (const side of [-1, 1]) mould.within(moved(side * 236 * (radius / 320), foot + 6, -20), () => {
                mould.lathe(darkWood, 0, 0, 0, eased([[0, 0], [27, 0], [27, 13], [0, 13]], 3), 32);
                mould.lathe(paleWood, 0, 0, 2, eased([[0, 0], [19, 0], [19, 13], [0, 13]], 2), 28);
                mould.ball(brass, 0, 0, 16, 7);
            });
        });
        butt(mould, radius, rings, tones);
    });
    if (kind === "scales") return flatToy(`fair scale ${tone}`, [reach + 20, reach + 150, 70], (mould) => {
        for (const side of [-1, 1]) mould.tube(twine, [[0, -226, 0], [side * 44, -166, 4], [side * 86, -106, 10]], 4, 7);
        mould.within(placed(moved(0, -226, 0), spun(Math.PI / 2, 1)), () => mould.tube({ kind: "metal", colour: "#8d8478" }, ringOf(11, 0, 20), 3.4, 7));
        butt(mould, radius, rings, tones);
    });
    return flatToy(`fair butt ${radius} ${rings} ${tone}`, [reach, reach], (mould) => butt(mould, radius, rings, tones));
};
const back = flatToy("fair back", [640, 640], (mould) => {
    mould.lathe(straw, 0, 0, -10, eased([[0, 0], [294, 0], [300, 6], [294, 12], [0, 14]], 3), 80);
    for (const reach of [70, 150, 230]) mould.tube({ ...straw, colour: "#b98f45" }, ringOf(reach, 4, 60), 3, 6);
});
const beamOf = flatToy("fair beam", [760, 80], (mould) => {
    bar(mould, oakWood, [-344, 0], [344, 0], 28, -6, 24);
    for (const x of [-344, 344]) mould.ball(brass, x, 0, -4, 17);
    for (const x of [-200, 200, -40, 40]) mould.box({ kind: "metal", colour: "#e0b64a" }, x, 0, -20, 10, 32, 28, 3);
    mould.ball(brass, 0, 0, 14, 25, 25, 14);
});
const hanger = flatToy("fair hanger", [70, 460, -180], (mould) => {
    bar(mould, paleWood, [0, 0], [0, 372], 16, -10, 14);
    mould.ball(brass, 0, 0, 4, 19);
});
const still = new Set(["still", "shields", "apples", "far"]);
const most: { [kind: string]: number } = { glide: 290, lift: 180, swing: 160, scales: 160, spin: 280, boar: 88, popup: 106 };

export const drawMoves = (context: Paint, kind: string, parts: readonly Piece[], x: number): void => {
    if (hangs.has(kind)) for (const { x: at, y, radius } of parts) shade(context, at, foot + 12, radius * 0.8, 13, 0, 0.3 * clamp(1 - (foot - y - radius) / 420, 0.2, 1));
    if (kind === "scales") showToy(context, beamOf, x, 300, { turn: Math.atan2(parts[1].y - parts[0].y, parts[1].x - parts[0].x) });
    if (kind === "swing") showToy(context, hanger, x, high, { turn: Math.atan2(x - parts[0].x, parts[0].y - high) });
    if (kind === "wheel") {
        const turn = Math.atan2(parts[0].y - 490, parts[0].x - x);
        const step = Math.round(turn / (Math.PI / 12));
        showToy(context, wheel(((step % 3) + 3) % 3), x, 490, { turn: turn - step * (Math.PI / 12), others: () => [0, 1, 2].map(wheel) });
    }
};
export const pieceToy = (context: Paint, kind: string, part: Piece, tone: number, tones: readonly string[], colour: string, now: number): boolean => {
    const { look, x, y, radius, rings = 5, squeeze = 1, turned = 1, worth } = part;
    if (still.has(kind)) return true;
    if (look === "rings") {
        const base = most[kind] ?? radius;
        const toy = plain(kind, base, rings, tones, tone);
        if (kind !== "spin") return showToy(context, toy, x, y, { size: radius / base });
        const [away, side] = [Math.sqrt(Math.max(0, 1 - squeeze * squeeze)), Math.floor(now / 1300) % 2 ? 1 : -1];
        for (const [wanted, aside] of [[back, side * 30 * away], [back, side * 15 * away], [toy, 0]] as const) {
            context.save();
            context.translate(x + aside, y);
            context.scale(squeeze, 1);
            const isDrawn = showToy(context, wanted, 0, 0);
            context.restore();
            if (!isDrawn) return false;
        }
        return true;
    }
    if (look === "duck") return showToy(context, paintedDuck(colour, turned), x, y, { size: radius / 60 });
    if (look === "boar") {
        const phase = Math.floor(now / 70) % 6;
        return showToy(context, boar(turned, phase), x, y, { others: () => [1, -1].flatMap((way) => Array.from({ length: 6 }, (_, at) => boar(way, at))) });
    }
    if (look === "bush") return showToy(context, bush(Math.round(x / 210) % 3), x, y);
    if (look === "bale") return showToy(context, hayBale(Math.round(x / 268) % 3), x, y);
    if (look === "plate") return showToy(context, plate(colour), x, y, { size: radius / 64 });
    if (look === "balloon") return showToy(context, balloon(colour), x, y, { size: radius / 76 });
    if (look === "aloft") {
        const base = radius > 165 ? 220 : radius > 120 ? 165 : 120;
        return showToy(context, aloft(base, tones, tone), x, y, { size: radius / base, others: () => [220, 165, 120].map((each) => aloft(each, tones, tone)) });
    }
    if (look !== "pumpkin") return false;
    const share = (((turned * 7) / whole) % 1) * 24;
    const step = Math.round(share);
    const shade = worth === 10 ? "#f2b233" : worth > 4 ? "#ee8f35" : "#dc6f22";
    return showToy(context, tumbling(shade, ((step % 24) + 24) % 24), x, y, { turn: ((share - step) / 24) * whole, size: radius / 68, others: () => Array.from({ length: 24 }, (_, at) => tumbling(shade, at)) });
};

export const arrowStep = whole / 12;
const arrow = (colour: string, step: number): Wanted => flatToy(`fair arrow ${colour} ${step}`, [144, 92, -28], (mould) => mould.within(spun(step * arrowStep), () => {
    mould.tube({ kind: "wood", colour: "#efd9ae" }, [[0, 0, 0], [0, 62, 6]], 3, 10);
    for (const side of [-1, 1]) mould.slab({ kind: "cloth", colour }, [[[0, 28], [side * 13, 42], [side * 13, 58], [0, 50]]], 4, 3, 1.2);
}));
const badge = (rim: string): Wanted => flatToy(`fair badge ${rim}`, [46, 46], (mould) => {
    mould.lathe({ kind: "enamel", colour: rim }, 0, 0, 6, eased([[0, 0], [20, 0], [20, 5], [0, 5]], 2), 40);
    mould.lathe({ kind: "enamel", colour: "#262626" }, 0, 0, 8, eased([[0, 0], [17, 0], [17, 5], [0, 5]], 2), 40);
});
export const arrowToy = (context: Paint, colour: string, turn: number, rim: string): boolean => {
    const step = Math.round(turn / arrowStep);
    return showToy(context, arrow(colour, step), 0, 0, { turn: turn - step * arrowStep }) && showToy(context, badge(rim), -Math.sin(turn) * 68, Math.cos(turn) * 68);
};

const sock = (part: number, step: number): Wanted => flatToy(`fair sock ${part} ${step}`, [80, 80], (mould) => mould.within(placed(spun((step / 16) * whole), spun(Math.PI / 2, 1)), () => {
    const [wide, narrow] = [27 - part * 2.6, 24.4 - part * 2.6];
    mould.lathe({ kind: "cloth", colour: part % 2 ? "#fff3df" : "#e8694f" }, 0, 0, -4, [[wide - 1, 0, 0.1, -1], [wide, 0, 1, 0.1], [(wide + narrow) / 2 + 1, 17, 1, 0.1], [narrow, 35, 1, 0.1], [narrow - 2, 35, 0, 1], [wide - 3, 1, -1, 0]], 30);
    if (!part) mould.tube({ kind: "metal", colour: "#8d8478" }, ringOf(27.6, -4, 30), 2.2, 7);
}));
export const drawSockToy = (context: Paint, spots: readonly (readonly [x: number, y: number, turn: number])[]): boolean =>
    spots.toReversed().every(([x, y, turn], place) => {
        const part = spots.length - 1 - place;
        const step = Math.round((turn / whole) * 16);
        return showToy(context, sock(part, ((step % 16) + 16) % 16), x, y, { turn: turn - (step / 16) * whole, others: () => Array.from({ length: 5 }, (_, at) => sock(part, (((step + at - 2) % 16) + 16) % 16)) });
    });
export const bannerToy = (context: Paint, x: number, y: number, wind: number, size: number, tone: number, now: number): boolean => {
    const level = Math.min(2, Math.floor(Math.abs(wind) / 2.5));
    return flagToy(context, ["#f0b45c", "#e8694f"][tone % 2], x, tone === 3 ? y - 36 : y, phaseOf(`banner ${tone}`, 0.8 + level * 0.3, now), { wide: [44, 56, 64][level], drop: [46, 26, 8][level], way: wind < 0 ? -1 : 1, size, seed: tone });
};

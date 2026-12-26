import { drawGlow } from "../../Theme.ts";
import { conjurersCloth, fez, gilt, glassLantern, hungRug, longPot, silkChain, spiceBowl, townGate } from "../Bazaar.ts";
import { horse } from "../Beasts.ts";
import type { Diorama } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { person } from "../Folk.ts";
import type { Place } from "../Front.ts";
import { flatToy, Front, showToy } from "../Front.ts";
import { basket, cup, dish, fruit, vase } from "../Indoors.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { of } from "../Outdoors.ts";
import { luck, whole } from "../Props.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import { lean, rise } from "../Stage.ts";
import { drawToy } from "../Toys.ts";

export const souk = new Front({ foot: 430, horizon: 262, sky: "room", deep: 3400, seed: 8, mood: { lamp: [-0.5, 0.5, 0.7], tint: [0.94, 0.82, 0.84], dome: [0.36, 0.35, 0.48], front: 1.5, exposure: 1.02, contrast: 1.12, richness: 1.14 } });
export const cedar: Partial<Mood> = { tint: [1.02, 0.9, 0.84], front: 2.3, exposure: 0.98, contrast: 1.1, richness: 1.1, pool: [960, 620, 1080, 0.46] };
const tones = { ruby: "#e0424c", amber: "#f5a534", jade: "#2fae80", azure: "#3f7fe0", plum: "#9a5ad0", teal: "#2db7bb" };
const glasses = Object.values(tones);
const timber: Skin = { kind: "wood", colour: "#6b4129" };
const ivory: Skin = { kind: "enamel", colour: "#d8bf95" };
const frontal = placed(sized(1, lean, lean), spun(Math.PI / 2 - Math.atan(rise) + 0.16, 0));

const folk: readonly (readonly [px: number, row: number, size: number, turn: number, look: Look])[] = [
    [534, 424, 6.1, 0.5, { wears: "robe", shirt: "#b8643e", head: "turban", hat: "#e2c48c", beard: "full", arms: "clap", skin: "#a0673f", build: 2 }],
    [676, 430, 5.7, 0.35, { wears: "dress", shirt: "#4c8a86", head: "scarf", hat: "#c8607a", arms: "rest", skin: "#cf9364" }],
    [786, 444, 5.9, 0.2, { build: 0, shirt: "#d9a441", head: "curls", hair: "#33291f", arms: "cheer", skin: "#a0673f" }],
    [1150, 436, 5.8, -0.2, { build: 0, shirt: "#a8505a", head: "pigtails", hair: "#4a2f22", arms: "clap", skin: "#cf9364" }],
    [1272, 426, 6, -0.3, { shirt: "#7f9a6a", head: "straw", hat: "#d6ac62", glasses: true, beard: "moustache", arms: "hips", trousers: "#5b6a80" }],
    [1418, 422, 6.1, -0.45, { wears: "robe", shirt: "#5a7396", head: "flat", hat: "#a83f3c", beard: "full", arms: "reach", skin: "#734a33", build: 2 }],
];
const silks = ["#c2404a", "#e0a03c", "#3f9a94", "#7f5ab0"];
const coat = "#9b8f86";

export const laySouk = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    place.ground({ kind: "sand", colour: "#a06f50" });
    const lit = (px: number, row: number, away: number, reach: number, tone: string, power: number) => { const { x, y, z } = place.on(px, row, away); toys.light([x, y, z], reach, tone, power); };
    for (const [side, inward] of [[300, 1], [1620, -1]] as const) {
        loose.box({ kind: "clay", colour: "#a8674c" }, side - inward * 60, -2000, -10, 120, 3100, 900, 6);
        for (let bay = 0; bay < 5; bay++) {
            const [away, tone] = [760 + bay * 600, of(["#b5483f", "#3f7f8c", "#d08a3a", "#5b7f4a", "#8a4d6a"], bay + (inward > 0 ? 0 : 2))];
            for (let strip = 0; strip < 6; strip++) loose.sheet({ kind: "cloth", colour: strip % 2 ? "#dcbf90" : tone }, 5, 5, (across, down) => [side + inward * down * 190, -away + (strip + across - 3) * 74, 300 - 76 * down - 12 * Math.sin(down * Math.PI)]);
            for (const post of [-200, 200]) loose.tube(timber, [[side + inward * 184, -away + post, 0], [side + inward * 184, -away + post, 226]], 5, 7);
            loose.box(timber, side + inward * 100, -away, 0, 130, 380, 62, 4);
            for (let ware = 0; ware < 5; ware++) toys.put(ware % 2 ? vase(ware + bay) : basket(3), side + inward * (74 + 60 * luck(bay, ware)), -away + (ware - 2) * 74, { z: 62, size: 2.6 + luck(ware, bay), tint: of(["#c2724c", "#3f7f8c", "#d9a441", "#a85a48"], ware + bay) });
            toys.light([side + inward * 130, -away, 180], 420, "#ffb45a", 1.1);
        }
    }
    place.flat(() => loose.within(moved(960, 200, 0), () => townGate(loose)), 3300);
    for (const [px, row, size, turn, look] of [[858, 296, 3.3, 0.6, { wears: "robe", shirt: "#d8b27a", head: "turban", hat: "#b5483f" }], [1066, 302, 3.5, -0.5, { wears: "robe", shirt: "#4f6f8c", head: "scarf", hat: "#d9a86a" }]] as const) place.put(person(look), px, row, { size, turn });

    place.flat(() => {
        for (const [px, tone] of [[205, "#6d3f52"], [1715, "#355c66"]] as const) {
            loose.box({ kind: "clay", colour: tone }, px, 160, 0, 470, 420, 30, 4);
            loose.box(timber, px, 78, 28, 480, 20, 22, 4);
            for (let tooth = 0; tooth < 15; tooth++) loose.within(placed(moved(px - 224 + tooth * 32, 90, 30), spun(Math.PI / 4)), () => loose.box(gilt, 0, 0, 0, 13, 13, 12, 2));
        }
        for (const px of [440, 1480]) for (const [row, wide, high] of [[160, 26, 420], [96, 44, 16], [300, 44, 30]] as const) loose.box(timber, px, row, 20, wide, high, wide, 6);
    }, 430);
    place.flat(() => {
        const wide = 90;
        for (let strip = 0; strip < 12; strip++) loose.within(moved(465 + strip * wide, 40, 0), () => loose.slab({ kind: "cloth", colour: strip % 2 ? "#3a3056" : "#46396a" }, [[[-wide / 2, -60], [wide / 2, -60], ...Array.from({ length: 11 }, (_, step): Flat => [Math.cos((step / 10) * Math.PI) * (wide / 2), 90 + Math.sin((step / 10) * Math.PI) * 24])]], 0, 7, 2.5));
        loose.tube(gilt, Array.from({ length: 133 }, (_, step): Vec => [420 + (step / 11) * wide, 130 + Math.sin(((step % 11) / 11) * Math.PI) * 24, 8]), 2.2, 6);
        for (let strip = 0; strip < 13; strip++) loose.ball(gilt, 420 + strip * wide, 136, 10, 5, 7, 5);
    }, 250);

    const donkey = place.put(horse(3, "stand", false), 1612, 420, { size: 5.8, turn: Math.PI - 0.5 });
    const seat = placed(moved(donkey.x, donkey.y, donkey.z), spun(Math.PI - 0.5));
    for (let strip = 0; strip < 7; strip++) loose.within(seat, () => loose.sheet({ kind: "cloth", colour: of(["#b5483f", "#dcb673", "#3f7f8c"], strip) }, 3, 13, (across, down) => { const turn = (down - 0.5) * 4.2; return [-64 + (strip + across) * 13, Math.sin(turn) * 47, 145 + Math.cos(turn) * 52]; }));
    for (const side of [-1, 1]) {
        toys.copy(basket(4), placed(seat, moved(-20, side * 74, 96), sized(3.1, 2.4, 3)), "#c0935a");
        for (let orange = 0; orange < 14; orange++) toys.copy(fruit(1), placed(seat, moved(-20 + Math.cos(orange * 2.4) * 9.6 * Math.sqrt(orange), side * 74 + Math.sin(orange * 2.4) * 7.4 * Math.sqrt(orange), 160 + (orange < 5 ? 15 : 0)), sized(2.3)));
    }
    for (const [index, [px, tone]] of ([[356, "#e2a02e"], [404, "#b8452c"], [462, "#7f9a48"], [604, "#d9742c"]] as const).entries()) {
        const { x, y } = place.on(px, 330, 150 + (index % 2) * 70);
        loose.box(timber, x, y, 0, 78, 90, 112, 4);
        toys.copy(spiceBowl(), placed(moved(x, y, 112), sized(3.9)), tone, "#8f4f36");
    }
    for (const [px, row, size, turn, look] of folk) place.put(person(look), px, row, { size, turn });
    for (let lamp = 0; lamp < 17; lamp++) {
        const [column, line] = [lamp % 5, Math.floor(lamp / 5)];
        const { x, y, z, grown } = place.on(20 + column * 66 + (line % 2) * 32 + 16 * (luck(lamp, 3) - 0.5), [288, 228, 172, 126][line] + 14 * luck(lamp, 8), 90 + line * 60);
        toys.copy(glassLantern(lamp * 3 + line, of(glasses, lamp * 5 + line * 2)), placed(moved(x, y, z), sized((1.5 + 0.4 * luck(lamp, 5)) * grown)));
    }
    for (const [px, row, tone] of [[70, 230, "#ff9a5a"], [300, 170, "#ff6a6a"], [190, 290, "#6ab0ff"], [1700, 190, "#ffb870"], [1860, 300, "#ffb870"]] as const) lit(px, row, 180, 420, tone, 1.2);
    for (const [index, [px, tall, ground, border, stone]] of ([[1560, 186, "#a83c38", "#dcb068", "#3f7f8c"], [1716, 150, "#6d3f6e", "#d0b078", "#c0563f"], [1862, 214, "#356a56", "#d8b070", "#b5483f"]] as const).entries()) place.flat(() => hungRug(loose, px, 112, 132, tall, [ground, border, stone], index), 380);
    place.flat(() => loose.tube(timber, [[1488, 112, 10], [1940, 112, 10]], 6, 9), 378);
};

export const layTable = (toys: Diorama): void => {
    const { loose } = toys;
    for (const [row, [from, to, joint]] of ([[320, 378, 1285], [378, 451, 700], [451, 540, 1380], [540, 644, 420], [644, 766, 1180], [766, 906, 816], [906, 1090, 1430]] as const).entries())
        for (const [place, [left, right]] of ([[-60, joint], [joint, 1980]] as const).entries()) loose.box({ kind: "wood", colour: of(["#a56f45", "#b57c4d", "#9c683f", "#ad7548", "#b98252"], row * 2 + place) }, (left + right) / 2, (from + to) / 2, -24, right - left - 2, to - from - 1.6, 24, 3);
    loose.box(timber, 960, 319, -14, 2080, 9, 16, 4);
    conjurersCloth(loose, (off) => {
        const [back, front, near, far] = [424 + off * 0.8, 846 - off, 176 + off * 1.2, 40 + off * 1.1];
        const seam: Flat = [(near + far) / 2, (back + front) / 2];
        const round = 46 - off * 0.6;
        return eased([seam, [near, back], [1920 - near, back], [1920 - far, front], [far, front], seam], [0, round, round, round, round, 0], 9).map(([x, y]): Flat => [x, y]);
    }, ["#2c6a68", "#235653", "#317370"], [[1732, 432, -0.74], [1862, 838, 0.6], [58, 838, 2.54]]);
    loose.within(placed(moved(148, 384, 0), sized(1, 0.5, 1)), () => {
        loose.lathe(gilt, 0, 0, 0, eased([[0, 0], [104, 0], [112, 8], [104, 7], [98, 4], [0, 4]], [0, 2, 1.4, 1, 2, 0]), 60);
        for (const reach of [40, 76]) loose.tube(timber, Array.from({ length: 49 }, (_, step): Vec => [Math.cos((step / 48) * whole) * reach, Math.sin((step / 48) * whole) * reach, 4]), 0.9, 5);
    });
    for (const [mould, x, y, size, tint] of [[longPot(), 114, 382, 2.7, tones.amber], [cup(4), 188, 370, 3.2, "#c9584a"], [cup(4), 228, 386, 3.2, "#4f8fb0"], [cup(4), 176, 410, 3.2, "#d9a441"], [dish(0), 1676, 344, 2.5, "#3f7f8c"]] as const) toys.copy(mould, placed(moved(x, y, 5), sized(size, size * 0.6, size * 1.1)), tint, tint);
    for (let date = 0; date < 11; date++) loose.ball({ kind: "enamel", colour: of(["#7a3f24", "#93512c", "#64331f"], date) }, 1676 + Math.cos(date * 2.4) * 7 * Math.sqrt(date), 341 + Math.sin(date * 2.4) * 4 * Math.sqrt(date), 14 + (date < 4 ? 7 : 0), 10, 6, 5.5);

    loose.within(placed(moved(112, 940, 0), sized(1, 0.6, 1)), () => {
        toys.copy(dish(0), sized(3.1, 3.1, 3.6), "#3f7f8c", "#3f7f8c");
        for (let coin = 0; coin < 13; coin++) loose.within(placed(moved(Math.cos(coin * 2.4) * 9 * Math.sqrt(coin), Math.sin(coin * 2.4) * 9 * Math.sqrt(coin), 7 + (coin < 4 ? 8 : 0)), spun((luck(coin, 2) - 0.5) * 0.9, 1)), () => loose.lathe(coin % 3 ? gilt : { kind: "metal", colour: "#c3ccd4" }, 0, 0, 0, eased([[0, 0], [10.6, 0], [10.6, 3], [0, 3]], [0, 1, 1, 0]), 20));
    });
    for (const [x, y, silver] of [[186, 958, false], [204, 944, true]] as const) loose.within(placed(moved(x, y, 0), sized(1, 0.6, 1)), () => loose.lathe(silver ? { kind: "metal", colour: "#c3ccd4" } : gilt, 0, 0, 0, eased([[0, 0], [11, 0], [11, 3], [0, 3]], [0, 1, 1, 0]), 22));
    for (const [from, to, skin] of [[0, 1, { kind: "enamel", colour: "#3a2c3e" }], [0, 0.14, ivory], [0.86, 1, ivory]] as const) loose.tube(skin, [from, to].map((share): Vec => [268 + share * 176, 960 - share * 36, 8]), skin === ivory ? 6.6 : 6, 12);
    toys.copy(fez(), placed(moved(1800, 918, 0), spun(0.16, 1), sized(4)), "#a8323a");
    silkChain(loose, silks, [1762, 938], 70);
    toys.light([180, 300, 130], 420, "#ff9a5a", 0.9);
    toys.light([1740, 300, 130], 420, "#ffb46a", 0.7);
};

const beaker = flatToy("souk beaker", [184, 176], (mould) =>
    mould.within(placed(moved(0, 70, 0), spun(Math.PI / 2, 0)), () => {
        const pewter: Skin = { kind: "metal", colour: "#aeb8c4" };
        mould.lathe(pewter, 0, 0, 0, eased([[0, 0], [75, 0], [75, 18], [72, 20], [55, 140], [0, 140]], [0, 7, 5, 2, 22, 0]), 72);
        for (const up of [32, 102]) mould.lathe(gilt, 0, 0, up, eased([[60 - up / 7, 0], [77.4 - up / 7, 0], [76 - up / 7, 12], [58 - up / 7, 12]], [0, 3, 3, 0]), 72);
        for (let leaf = 0; leaf < 14; leaf++) mould.within(spun((leaf / 14) * whole), () => mould.ball({ kind: "metal", colour: "#8d99a8" }, 63.4, 0, 73, 2, 9, 13));
    }),
);
export const drawBeaker = (context: CanvasRenderingContext2D, x: number, y: number): boolean => showToy(context, beaker, x, y);

const marble = flatToy("souk marble", [76, 76], (mould) => {
    mould.within(placed(spun(-0.5), spun(0.5, 1)), () => {
        mould.ball({ kind: "enamel", colour: "#8fc4f2", glow: 0.12 }, 0, 0, 0, 24);
        for (const [turn, reach] of [[-0.32, 0.17], [0.32, 0.17]] as const) mould.lathe({ kind: "enamel", colour: "#2f62c4" }, 0, 0, 0, Array.from({ length: 7 }, (_, step) => { const up = turn + (step / 3 - 1) * reach; return [Math.cos(up) * 24.3, Math.sin(up) * 24.3, Math.cos(up), Math.sin(up)] as const; }), 60);
    });
});
export const drawBall = (context: CanvasRenderingContext2D, x: number, y: number): boolean => showToy(context, marble, x, y);

const ear = flatToy("souk ear", [60, 100, 26], (mould) => {
    mould.ball({ kind: "clay", colour: coat }, 0, -26, 6, 11.5, 33, 8);
    mould.ball({ kind: "clay", colour: "#d8a596" }, 0, -26, 10.6, 6, 24, 5);
});
const swinging = [[598, 176, 2, 0, tones.azure], [738, 160, 1.8, 1, tones.ruby], [1206, 164, 1.9, 3, tones.amber], [1346, 156, 1.9, 2, tones.teal], [1496, 168, 1.8, 0, tones.plum]] as const;
const swayOf = (place: number, now: number): number => 0.05 * Math.sin(now / 1100 + place * 1.7);
const turned = (context: CanvasRenderingContext2D, x: number, y: number, turn: number, draw: () => void) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    draw();
    context.restore();
};
export const stirSouk = (context: CanvasRenderingContext2D, now: number, watched: number): void => {
    for (const side of [0, 1]) turned(context, 1520 + side * 30, 192 - side * 6, (side ? 0.14 : -0.14) + watched * 0.3 + 0.24 * Math.max(0, Math.sin(now / 900 + side * 2)) ** 9, () => showToy(context, ear, 0, 0));
    for (const [place, [x, foot, size, variant, tone]] of swinging.entries()) turned(context, x, -30, swayOf(place, now), () => {
        context.globalAlpha = 0.5;
        drawGlow(context, 0, foot + 30 - size * 22, 84, tone);
        context.globalAlpha = 1;
        drawToy(context, `souk lantern ${variant} ${tone}`, 0, foot + 30, [90, 250, 100], (toys) => toys.copy(glassLantern(variant, tone), placed(frontal, sized(size))), { floats: true });
    });
};
export const stirTable = (context: CanvasRenderingContext2D, now: number): void => {
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const [place, [x, , , , tone]] of swinging.entries()) {
        context.globalAlpha = 0.2 + 0.03 * Math.sin(now / 700 + place * 2);
        context.save();
        context.transform(1, 0, 0, 0.4, x + 800 * swayOf(place, now), 388);
        drawGlow(context, 0, 0, 190, tone);
        context.restore();
    }
    context.restore();
    context.globalAlpha = 1;
    drawPlume(context, "#fff0dc", 40, 282, now, 0.66, { strong: 0.5, wind: 0.3 });
};

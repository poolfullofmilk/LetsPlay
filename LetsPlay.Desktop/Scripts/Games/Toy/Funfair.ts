import { clay, gloss, sides } from "./Clay.ts";
import { flatToy, standing } from "./Front.ts";
import { blend, colourOf, smooth } from "./Isle.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { awning, ringOf, shine } from "./Outdoors.ts";
import { archway, brass, facade, formed, ink, iron, whole } from "./Props.ts";
import { duck } from "./Sweets.ts";
import type { Wanted } from "./Toys.ts";

const lights = ["#ffd58e", "#ffbe6c"];
export const bulb = (place: number, power = 0.3): Skin => shine(true, lights[place % 2], power);
export const rideTones = ["#9c4c40", "#3f7780", "#a87e3c", "#6f5288"];
const [red, pale, gold]: Skin[] = [{ kind: "painted", colour: "#a4453a" }, { kind: "painted", colour: "#d6c5a4" }, { kind: "painted", colour: "#c79245" }];
const [redTone, paleTone, tealTone] = ["#a4453a", "#cbbb9b", "#2f6d7b"].map(colourOf);
const around = (turn: number, reach: number, z = 0): Vec => [Math.cos(turn) * reach, Math.sin(turn) * reach, z];
const starOf = (reach: number): Flat[] => Array.from({ length: 10 }, (_, side): Flat => [Math.sin((side / 5) * Math.PI) * (side % 2 ? 0.44 : 1) * reach, -Math.cos((side / 5) * Math.PI) * (side % 2 ? 0.44 : 1) * reach]);
const striped = (mould: Mould, reach: number, low: number, high: number, wedges: number, one = redTone, other = paleTone, deep = reach): void => formed(mould, "cloth", wedges * 8, 12, (turn, down) => [Math.cos(turn * whole) * reach * down, Math.sin(turn * whole) * deep * down, low + high * (1 - down) ** 1.7], (turn) => (Math.floor(turn * wedges) % 2 ? one : other));

export const tentLine = (down: number): Flat => [240 * (0.02 + 0.98 * down), 136 + 236 * (1 - down) ** 1.6];
export const litTent = (): Mould => model("fair litTent", (mould) => {
    const dusk = colourOf("#2f2850");
    const stripe = (turn: number) => blend(Math.floor(turn * 22) % 2 ? redTone : paleTone, colourOf("#e08a3c"), 0.22);
    formed(mould, "cloth", 176, 9, (turn, down) => { const out = 232 + 7 * down + 2.4 * Math.sin(turn * 22 * whole); return [Math.cos(turn * whole) * out, Math.sin(turn * whole) * out * 0.8, 138 * (1 - down)]; }, (turn, down) => blend(stripe(turn), dusk, 0.5 * smooth(0.55, 1, down)), true, 0.14);
    formed(mould, "cloth", 176, 18, (turn, down) => { const [out, up] = tentLine(down); return [Math.cos(turn * whole) * out, Math.sin(turn * whole) * out * 0.8, up]; }, (turn, down) => blend(stripe(turn), dusk, 0.72 * smooth(0.95, 0.1, down)), true, 0.07);
    formed(mould, "cloth", 176, 5, (turn, down) => { const out = 243 + 1.5 * Math.sin(turn * 44 * whole); return [Math.cos(turn * whole) * out, Math.sin(turn * whole) * out * 0.8, 139 - down * (9 + 13 * Math.abs(Math.sin(turn * 22 * Math.PI)))]; }, () => colourOf("#b57f35"));
    for (let light = 0; light < 27; light++) { const turn = (light / 26) * Math.PI; mould.ball(bulb(light), Math.cos(turn) * 246, Math.sin(turn) * 197, 140, 4); }
    for (let rib = 0; rib < 6; rib++) for (let light = 1; light < 11; light++) {
        const [turn, [out, up]] = [((rib + 0.5) / 6) * Math.PI, tentLine(light / 11)];
        mould.ball(bulb(light + rib, 0.5), Math.cos(turn) * out, Math.sin(turn) * out * 0.8 + 3, up + 3, 2.9);
    }
    mould.lathe(gold, 0, 0, 362, eased([[0, 0], [15, 0], [8, 15], [0, 15]], 1.6), 20);
    mould.tube({ kind: "wood", colour: "#8d5f35" }, [[0, 0, 370], [0, 0, 424]], 3, 8);
    facade(mould, 0, 178, 0, () => { mould.slab(red, [archway(124, 132)], 0, 20, 4); mould.slab(ink, [archway(92, 112)], 18, 4, 1); });
    formed(mould, "glow", 24, 24, (across, down) => [(across - 0.5) * 91, 200.6, 111 * (1 - down)], (across, down) => blend(blend(colourOf("#3a1c2a"), colourOf("#d9813a"), smooth(0.05, 0.8, down)), colourOf("#4a2030"), 0.8 * Math.abs(across * 2 - 1) ** 2.4), false, 0.24);
    mould.lathe({ kind: "painted", colour: "#a4453a" }, 0, 206, 0, eased([[0, 0], [17, 0], [15, 15], [0, 15]], 1.4), 28);
    mould.lathe(gold, 0, 206, 13, eased([[0, 0], [17, 0], [17, 4], [0, 4]], 1), 28);
    for (const side of sides) mould.sheet({ kind: "cloth", colour: "#8a3a37" }, 12, 10, (across, down) => { const pull = 1 - 0.6 * Math.sin((Math.min(1, down * 1.35) * Math.PI) / 2) + 0.25 * Math.max(0, down - 0.62); return [side * (47 - across * 42 * pull), 204 + 2.6 * Math.sin(across * 15), 108 - down * 108 - 14 * across * (1 - down)]; });
    facade(mould, 0, 200, 126, () => { mould.slab(red, [[[-76, 12], [-78, -18], [-46, -32], [0, -42], [46, -32], [78, -18], [76, 12]]], 0, 9, 3); mould.within(moved(0, -14), () => mould.slab({ kind: "painted", colour: "#e6b955" }, [starOf(17)], 8, 5, 1.4)); });
    for (let light = 0; light < 9; light++) mould.ball(bulb(light), light * 17 - 68, 211, 122 + 24 * Math.sin((light / 8) * Math.PI), 3);
});

export const helterSkelter = (): Mould => model("fair helterSkelter", (mould) => {
    const reachAt = (z: number) => 45 - z * 0.066;
    formed(mould, "painted", 128, 10, (turn, down) => around(turn * whole, reachAt(236 - down * 236), 236 - down * 236), (turn) => (Math.floor(turn * 16) % 2 ? paleTone : tealTone));
    const slide = (along: number, across: number): Vec => {
        const [turn, z] = [0.5 + along * 3.6 * whole, 214 - along * 204];
        return around(turn, reachAt(z) - 2 + across * 29, z + 8 * Math.abs(across * 2 - 1) ** 4);
    };
    mould.sheet({ kind: "enamel", colour: "#c5673a" }, 150, 7, slide);
    mould.tube({ kind: "enamel", colour: "#e0a24a" }, Array.from({ length: 150 }, (_, step) => slide(step / 149, 1)), 2, 6);
    for (let light = 0; light < 58; light++) { const [x, y, z] = slide(light / 57, 1.05); if (y > 6) mould.ball(bulb(light), x, y, z - 5, 2.4); }
    mould.lathe(gold, 0, 0, 230, eased([[0, 0], [40, 0], [42, 5], [38, 8], [0, 8]], 1.4), 40);
    for (let post = 0; post < 8; post++) mould.tube(pale, [around(post * 0.785 + 0.3, 35, 236), around(post * 0.785 + 0.3, 33, 266)], 1.7, 6);
    mould.ball(shine(true, "#ffc068", 0.26), 0, 0, 250, 13, 13, 11);
    striped(mould, 44, 264, 58, 12);
    mould.tube(brass, [[0, 0, 320], [0, 0, 340]], 1.4, 6);
    mould.sheet({ kind: "cloth", colour: "#d9a23f" }, 9, 4, (across, down) => [across * 26, 2 * Math.sin(across * 6), 339 - (down * 14 * (1 - across) + across * 7) - across * 3]);
    facade(mould, 0, 43, 0, () => { mould.slab(gold, [archway(34, 48)], 0, 5, 1.6); mould.slab(shine(true, "#c96a35", 0.3), [archway(25, 42)], 3, 3, 0.6); });
});

export const plush = (mould: Mould, x: number, y: number, z: number, size: number, tone: string): void => mould.within(placed(moved(x, y, z), sized(size)), () => {
    const [fur, light]: Skin[] = [{ kind: "felt", colour: tone }, { kind: "felt", colour: "#e6d3ae" }];
    mould.ball(fur, 0, 0, 8, 7, 5.6, 8);
    mould.ball(fur, 0, 1, 20, 6.6, 6, 6);
    mould.ball(light, 0, 6.2, 18.6, 3, 2, 2.4);
    mould.ball(ink, 0, 8, 19.6, 1);
    for (const side of sides) { mould.ball(fur, side * 5, 0, 25.4, 2.7); mould.ball(fur, side * 7.4, 2, 10, 2.6, 2.6, 4.6); mould.ball(light, side * 4.4, 5, 2.4, 3, 2.6, 3.4); mould.ball(ink, side * 2.6, 6, 21.6, 0.9); }
});

export const duckStall = (): Mould => model("fair duckStall", (mould) => {
    const planks: Skin = { kind: "wood", colour: "#a9753f" };
    mould.box({ kind: "painted", colour: "#1f4a5e" }, 0, -62, 0, 346, 6, 262, 1);
    for (let star = 0; star < 9; star++) facade(mould, -140 + star * 35, -58, 218 + 12 * Math.sin(star * 2.1), () => mould.slab({ kind: "painted", colour: "#e6c36a" }, [starOf(6)], 0, 1.6, 0.4));
    for (const side of sides) for (let board = 0; board < 5; board++) mould.box(board % 2 ? pale : red, side * 174, -52 + board * 26, 0, 8, 25, 264, 1.4);
    for (let board = 0; board < 19; board++) mould.box(board % 2 ? pale : red, -171 + board * 19, 56, 0, 18.4, 6, 88, 1.6);
    mould.box(planks, 0, 48, 86, 366, 40, 8, 2);
    mould.box(planks, 0, -36, 190, 336, 22, 5, 1.2);
    for (let bear = 0; bear < 9; bear++) plush(mould, -140 + bear * 35, -36, 195, [1.05, 1.3, 0.95][bear % 3], ["#b98a55", "#8f6a9c", "#5f8f86", "#c07a62"][(bear * 3) % 4]);
    awning(mould, 0, -30, 304, 384, 118, 44, 13, 1, 5, "#b9ab8e");
    mould.box(red, 0, -30, 262, 356, 14, 46, 3);
    for (let light = 0; light < 17; light++) mould.ball(bulb(light), -184 + light * 23, 92, 254, 3.8);
    mould.box(planks, 0, 10, 296, 112, 40, 12, 4);
});

export const ticketBooth = (): Mould => model("fair ticketBooth", (mould) => {
    const plum: Skin = { kind: "painted", colour: "#6a4668" };
    mould.box(plum, 0, 0, 0, 100, 76, 60, 3);
    for (const side of sides) { mould.box(pale, side * 46, 32, 0, 9, 14, 117, 2); mould.box(plum, side * 46, -8, 56, 7, 60, 61, 2); }
    mould.box(plum, 0, -34, 56, 96, 6, 68, 1);
    mould.box(shine(true, "#f3b765", 0.3), 0, -29, 60, 84, 3, 60, 1);
    mould.box({ kind: "wood", colour: "#a9753f" }, 0, 38, 58, 108, 22, 6, 2);
    mould.within(placed(moved(-8, -6, 40), sized(1.5)), () => { mould.ball(clay("#5f7f8c"), 0, 0, 14, 10, 8, 14); mould.ball(clay("#e3b48e"), 0, 2, 33, 7.4); mould.ball(clay("#6b4630"), 0, 0, 35.6, 7.8, 7.6, 6.6); mould.lathe(clay("#a4453a"), 0, 0, 38, eased([[0, 0], [8, 0], [8.4, 4], [6, 7], [0, 7]], 1), 18); mould.box(clay("#7e332c"), 0, 7, 38, 11, 7, 1.6, 0.8); mould.ball(clay("#e3b48e"), 0, 9.2, 31.4, 1.5); for (const side of sides) { mould.ball(ink, side * 2.7, 8.7, 33.4, 0.9, 0.6, 1.2); mould.tube(clay("#5f7f8c"), [[side * 9, 0, 20], [side * 11, 8, 14], [side * 6, 15, 13]], 2.9, 7); } });
    striped(mould, 74, 122, 62, 12, redTone, paleTone, 58);
    for (let light = 0; light < 14; light++) mould.ball(bulb(light), Math.cos((light / 13) * Math.PI) * 74, Math.sin((light / 13) * Math.PI) * 58, 119, 3.2);
    mould.ball(brass, 0, 0, 186, 5);
});

const rider = (mould: Mould, x: number, y: number, z: number, size: number, look: number, up = false): void => mould.within(placed(moved(x, y, z), sized(size)), () => {
    const [coat, skin, hair]: Skin[] = [clay(["#c0924a", "#69a09c", "#b06c8f", "#d07c52"][look % 4]), clay(["#ecc09c", "#b57a52", "#f2cfae"][look % 3]), clay(["#4a3229", "#a8773f", "#2f2a33", "#7a4030"][look % 4])];
    mould.ball(coat, 0, 0, 6, 5.6, 4.6, 7);
    mould.ball(skin, 0, 0.6, 16, 4.6);
    mould.ball(hair, 0, -0.8, 17.6, 4.9, 4.7, 4.2);
    for (const side of sides) mould.tube(coat, up ? [[side * 4.6, 0, 9], [side * 7.6, 1, 15], [side * 7, 1, 22]] : [[side * 4.6, 0, 9], [side * 7, 3, 5], [side * 5, 6, 4]], 1.8, 6);
});

export const wheelRim = (radius: number): Wanted => flatToy(`fair wheelRim ${radius}`, [radius * 2 + 18, radius * 2 + 18], (mould) => {
    const [light, deep]: Skin[] = [{ kind: "painted", colour: "#a698ab" }, { kind: "painted", colour: "#665a88" }];
    const inner = radius - 32;
    for (const [reach, z, thick, skin] of [[radius, 0, 5.2, light], [inner, 0, 3.4, deep], [70, 5, 3.2, gold]] as const) mould.tube(skin, ringOf(reach, z, 120), thick, 9);
    for (let spoke = 0; spoke < 12; spoke++) {
        const turn = (spoke / 12) * whole;
        mould.tube(spoke % 2 ? light : deep, [around(turn, 22, 4), around(turn, radius)], 2.7, 6);
        mould.tube(deep, [around(turn, 70, 4), around(turn + whole / 24, inner), around(turn + whole / 12, 70, 4)], 1.2, 5);
        for (let part = 0; part < 4; part++) mould.tube(deep, [around(turn + (part * whole) / 48, inner), around(turn + ((part + 0.5) * whole) / 48, radius), around(turn + ((part + 1) * whole) / 48, inner)], 1.3, 5);
        for (let place = 0; place < 5; place++) mould.ball(bulb(place + spoke, 0.5), ...around(turn, 92 + (place * (radius - 115)) / 5, 5), 3);
    }
    for (let place = 0; place < 60; place++) mould.ball(bulb(place, 0.6), ...around((place / 60) * whole, radius, 6), 3.4);
    mould.lathe(brass, 0, 0, 0, eased([[0, 0], [30, 0], [27, 10], [12, 16], [0, 17]], [0, 2, 5, 4, 0]), 36);
    for (let place = 0; place < 12; place++) mould.ball(bulb(place, 0.6), ...around((place / 12) * whole, 20, 14), 2.8);
});
export const wheelLegs = (high: number): Mould => model(`fair wheelLegs ${high}`, (mould) => {
    for (const side of sides) for (const y of [-34, 6]) mould.tube({ kind: "painted", colour: y > 0 ? "#8a7f9c" : "#5d5782" }, [[side * 128, y, -4], [0, y, high]], 8.4, 10);
    for (const share of [0.3, 0.56]) mould.tube({ kind: "painted", colour: "#8a7f9c" }, [[-128 * (1 - share), 8, high * share], [128 * (1 - share), 8, high * share]], 4.4, 8);
    mould.box({ kind: "painted", colour: "#7a4a62" }, 0, 40, 0, 330, 90, 24, 6);
    for (let light = 0; light < 18; light++) mould.ball(bulb(light), (light - 8.5) * 18.6, 86, 22, 4.4);
});
export const gondola = (tone: number): Wanted => ({ key: `fair gondola ${tone}`, box: [54, 62, -27], floats: true, build: standing(({ loose }) => {
    const [body, post]: Skin[] = [gloss(rideTones[tone]), { kind: "painted", colour: "#b8a99c" }];
    loose.lathe(body, 0, 0, -54, eased([[0, 0], [12, 0], [20, 9], [21, 21], [18, 21], [0, 12]], [0, 4, 6, 1, 1, 0]), 28);
    loose.tube(brass, ringOf(20.4, -33, 28), 1.4, 6);
    for (const side of sides) { loose.tube(post, [[side * 18, 0, -33], [side * 16, 0, -12]], 1.4, 6); rider(loose, side * 7.4, 4, -42, 0.86, tone + (side > 0 ? 1 : 2)); }
    loose.lathe({ kind: "cloth", colour: rideTones[tone] }, 0, 0, -14, eased([[23, 0], [23, 2.6], [12, 10], [0, 15]], [0.6, 1.4, 5, 0]), 28);
    loose.ball(bulb(0, 0.6), 0, 16, -13, 2.6);
}) });

export const swingCrown = (high: number, reach: number): Wanted => ({ key: `fair swingCrown ${high} ${reach}`, box: [reach * 2 + 26, high + 102, (high + 92) / 2], floats: true, build: standing(({ loose }) => {
    formed(loose, "painted", 96, 44, (turn, down) => around((turn - down * 1.5) * whole, 13 + 7 * (1 - down) ** 3 + 5 * down ** 6, high * (1 - down)), (turn) => (Math.floor(turn * 6) % 2 ? paleTone : redTone));
    striped(loose, reach + 4, high + 30, 52, 24, paleTone, tealTone);
    formed(loose, "painted", 144, 9, (turn, down) => around(turn * whole, reach + 5 * Math.sin(down * Math.PI), high + 32 - down * (26 + 7 * Math.abs(Math.sin(turn * 12 * Math.PI)))), (turn) => (Math.floor(turn * 12) % 2 ? paleTone : redTone));
    loose.lathe({ kind: "glow", colour: "#a8653c", glow: 0.2 }, 0, 0, high - 2, eased([[0, 0], [reach - 3, 6], [reach - 3, 10], [0, 10]], 1), 72);
    for (const up of [high + 32, high + 2]) loose.tube({ kind: "enamel", colour: "#c79245" }, ringOf(reach + 3, up, 72), 2.4, 7);
    loose.ball(brass, 0, 0, high + 86, 8);
    for (const up of [high + 32, high]) for (let light = 0; light < 15; light++) loose.ball(bulb(light), ...around((light / 14) * Math.PI, reach + 6, up), 3.2);
}, 0.06) });
export const swingPodium = (): Mould => model("fair swingPodium", (mould) => {
    formed(mould, "painted", 96, 5, (turn, down) => around(turn * whole, 104 + 10 * down, 17 * (1 - down)), (turn) => colourOf(Math.floor(turn * 24) % 2 ? "#cfbf9f" : "#4a6f7f"));
    mould.lathe({ kind: "wood", colour: "#8d5f45" }, 0, 0, 14, eased([[0, 0], [105, 0], [105, 4], [0, 4]], 1), 64);
    for (let light = 0; light < 17; light++) mould.ball(bulb(light), ...around((light / 16) * Math.PI, 109, 17), 2.8);
});
export const swingTurns = 20;
export const swingSeat = (step: number, look: number): Wanted => ({ key: `fair swingSeat ${step} ${look}`, box: [62, 146, -68], floats: true, build: standing(({ loose }) => loose.within(spun((step / swingTurns) * whole), () => {
    const seat = gloss(rideTones[(look + 1) % 4]);
    for (const side of sides) loose.tube({ kind: "clay", colour: "#b3a8c0" }, [[side * 4, 0, 0], [side * 15, 0, -96]], 1.1, 5);
    loose.box(seat, 0, 2, -122, 34, 24, 5, 2.2);
    loose.box(seat, 0, -10, -120, 34, 4.4, 24, 2.2);
    rider(loose, 0, 0, -119, 1.62, look, look === 1);
    for (const side of sides) loose.tube(clay(["#5a6090", "#7f5a4b", "#4f7885"][look]), [[side * 4.8, 5, -113], [side * 5, 18, -115], [side * 4.8, 24, -133]], 3.4, 7);
}), 0.06) });

export const rollerCar = (look: number): Wanted => ({ key: `fair rollerCar ${look}`, box: [48, 40, 12, 3], floats: true, build: standing(({ loose }) => {
    const paint = gloss(look ? rideTones[look % 4] : "#c79245");
    loose.box({ kind: "enamel", colour: "#4a3a55" }, 0, 0, 1, 26, 18, 6, 2);
    loose.box(paint, 0, 0, 4, 33, 20, 12, 5);
    loose.within(placed(moved(-13, 0, 10), spun(-0.2, 1)), () => loose.box(paint, 0, 0, 0, 5, 19, 13, 2));
    if (!look) loose.ball(paint, 15, 0, 9, 9, 9, 6);
    for (const y of [-4.6, 5]) rider(loose, -2 + y * 0.3, y, 8, 0.86, look + (y > 0 ? 1 : 0), true);
    for (const x of [-9, 9]) loose.within(placed(moved(x, 10, 1), spun(Math.PI / 2, 0)), () => loose.lathe(iron, 0, 0, -1, eased([[0, 0], [4, 0], [4, 3], [0, 3]], 0.8), 14));
}) });

export const woodenCoaster = (rails: readonly Vec[]): Mould => model("fair woodenCoaster", (mould) => {
    const [wood, dark]: Skin[] = [{ kind: "wood", colour: "#6f638c" }, { kind: "wood", colour: "#494477" }];
    const [start, long] = [rails[0][0], rails[rails.length - 1][0] - rails[0][0]];
    const [bents, step] = [Math.round(long / 24.5), long / Math.round(long / 24.5)];
    const upAt = (x: number) => (rails.find(([at]) => at >= x - 0.01) ?? rails[0])[2];
    for (const y of [-13, 13]) {
        const skin = y > 0 ? wood : dark;
        mould.tube(y > 0 ? { kind: "painted", colour: "#c98f6a" } : dark, rails.map(([x, , z]): Vec => [x, y, z]), 2.6, 7);
        for (let bent = 0; bent <= bents; bent++) {
            const x = start + bent * step;
            const [up, next] = [upAt(x), upAt(Math.min(start + long, x + step))];
            mould.tube(skin, [[x, y, -4], [x, y, up]], 2, 5);
            if (bent === bents) break;
            for (let level = 0; level * 34 < Math.min(up, next) - 12; level++) {
                const [low, high] = [level * 34 + 4, Math.min(level * 34 + 38, up - 2, next - 2)];
                mould.tube(skin, [[x, y, low], [x + step, y, low]], 1.3, 4);
                mould.tube(skin, (bent + level) % 2 ? [[x, y, low], [x + step, y, high]] : [[x, y, high], [x + step, y, low]], 1.1, 4);
            }
        }
    }
    for (let place = 4; place < rails.length; place += 3) mould.box(wood, rails[place][0], 0, rails[place][2] - 3, 3.4, 34, 3, 0.8);
    for (let place = 6; place < rails.length; place += 6) mould.ball(bulb(place / 6, 0.4), rails[place][0], 17, rails[place][2] - 7, 2.6);
});
export const railRide = (rails: readonly Vec[], train: number): { whole: number; at: (time: number, ahead: number) => Flat | undefined } => {
    const top = Math.max(...rails.map(([, , z]) => z));
    const peak = rails.findIndex(([, , z]) => z === top);
    const [ways, times] = [[-train], [0]];
    const on = (length: number, speed: number) => { ways.push(ways[ways.length - 1] + length); times.push(times[times.length - 1] + length / speed); };
    const speedAt = (place: number) => (place <= peak ? 62 : Math.sqrt(4200 + 700 * (top - rails[place][2])));
    on(train, speedAt(0));
    for (let place = 1; place < rails.length; place++) on(Math.hypot(rails[place][0] - rails[place - 1][0], rails[place][2] - rails[place - 1][2]), speedAt(place));
    on(train, speedAt(rails.length - 1));
    return {
        whole: times[times.length - 1] + 5,
        at: (time, ahead) => {
            const next = times.findIndex((at) => at > time);
            if (next < 1) return undefined;
            const way = ahead + ways[next - 1] + ((ways[next] - ways[next - 1]) * (time - times[next - 1])) / (times[next] - times[next - 1]);
            const place = ways.findIndex((at) => at > way);
            if (place < 2 || place > rails.length) return undefined;
            const [from, to, share] = [rails[place - 2], rails[place - 1], (way - ways[place - 1]) / (ways[place] - ways[place - 1])];
            return [from[0] + (to[0] - from[0]) * share, from[2] + (to[2] - from[2]) * share];
        },
    };
};

export const ghostCart = (step: number): Wanted => ({ key: `fair ghostCart ${step}`, box: [142, 74, 34, -9], floats: true, build: standing(({ loose }) => loose.within(spun(Math.PI + (step / 8) * (Math.PI / 2)), () => {
    const [plum, gold, pale]: Skin[] = [gloss("#6a4480"), gloss("#c79245"), clay("#b9b4d0")];
    loose.box({ kind: "enamel", colour: "#2e2540" }, 0, 0, 5, 84, 40, 12, 4);
    loose.box(plum, 0, 0, 12, 100, 50, 28, 11);
    loose.within(placed(moved(-42, 0, 30), spun(-0.22, 1)), () => loose.box(plum, 0, 0, 0, 13, 48, 34, 6));
    for (const side of sides) loose.tube(gold, [[-46, side * 25, 38], [0, side * 26, 35], [44, side * 22, 40]], 2.4, 7);
    loose.lathe(pale, 50, 0, 14, eased([[0, 0], [20, 0], [15, 12], [15, 30], [0, 44]], [0, 2, 6, 14, 0]), 26);
    for (const side of sides) { loose.ball(ink, 63, side * 6, 42, 3, 3.4, 5); loose.tube(pale, [[52, side * 12, 32], [62, side * 22, 36], [70, side * 22, 44]], (share) => 5 - 2 * share, 8); }
    loose.ball(ink, 64.6, 0, 33, 2, 4, 5);
    for (const [y, look] of [[-11, 0], [11, 2]]) loose.within(placed(moved(-14, y, 24), spun(-Math.PI / 2)), () => rider(loose, 0, 0, 0, 1.7, look, true));
}), 0.12) });

export const stallWave = (line: number): Wanted => flatToy(`fair stallWave ${line}`, [340, 46], (mould) => mould.slab({ kind: "painted", colour: ["#2f6f86", "#3f8a98"][line] }, [[[-164, 18], ...Array.from({ length: 83 }, (_, step): Flat => [-164 + step * 4, -10 - 7 * Math.abs(Math.sin(step * 0.314 + line * 0.8)) ** 0.8]), [164, 18]]], 0, 5, 1.4));
export const stallDuck = (way: number): Wanted => ({ key: `fair stallDuck ${way}`, box: [62, 42, 15], floats: true, build: standing((toys) => toys.put(duck(), 0, 0, { size: 1.05, z: 0, turn: way > 0 ? 0.25 : Math.PI - 0.25 })) });

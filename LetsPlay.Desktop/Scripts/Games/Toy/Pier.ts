import { seeded } from "../Random.ts";
import { drawStill } from "../Theme.ts";
import { clay, gloss, sides } from "./Clay.ts";
import type { Rect } from "./Diorama.ts";
import type { Place } from "./Front.ts";
import { flatToy, showToy, toned } from "./Front.ts";
import { blend, colourOf } from "./Isle.ts";
import { sailer } from "./LagoonLand.ts";
import { model } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { streetLamp } from "./Outdoors.ts";
import { brass, formed, luck, whole } from "./Props.ts";
import { flying } from "./ToyChest.ts";

export const gilt: Skin = { kind: "metal", colour: "#cc9c44" };
export const cream: Skin = { kind: "painted", colour: "#dbc595" };
const dusk = clay("#3a3350");
const sea = 414;

export const layDusk = (place: Place, windows: readonly Flat[]): void => {
    const { toys } = place;
    const { loose } = toys;
    const sky = ["#46589c", "#8a6aa4", "#dd8276", "#f4b05c"].map(colourOf);
    const [sun, deep, near] = ["#ffb347", "#a9717e", "#34507c"].map(colourOf);
    place.flat(() => {
        const random = seeded(4);
        for (const [middle, wide] of windows) {
            const acrossOf = (across: number) => middle + (across - 0.5) * (wide + 70);
            formed(loose, "glow", 15, 23, (across, down) => [acrossOf(across), 60 + (sea - 56) * down, 0], (across, down) => {
                const at = Math.min(2.999, down * 3);
                return blend(blend(sky[Math.floor(at)], sky[Math.floor(at) + 1], at % 1), sun, 0.8 * Math.exp(-Math.hypot(acrossOf(across) - 1646, 60 + (sea - 56) * down - 390) / 70));
            }, false, 0.26);
            formed(loose, "glow", 9, 21, (across, down) => [acrossOf(across), sea + 200 * down, 2], (across, down) => blend(blend(deep, near, Math.min(1, down * 2.6)), sun, 0.5 * Math.exp(-(((acrossOf(across) - 1646) / 50) ** 2)) * (1 - down)), false, 0.2);
            for (let glint = 0; glint < 90; glint++) {
                const [down, stray] = [random(), random() - 0.5];
                const isSunny = middle > 960 && glint % 3 > 0;
                loose.ball({ kind: "glow", colour: isSunny ? "#ffd27a" : "#e29a78", glow: isSunny ? 0.36 : 0.24 }, isSunny ? 1646 + stray * (34 + 90 * down) : acrossOf(stray + 0.5), sea + 5 + 170 * down ** 1.2, 4, 5 + 12 * random() * (0.4 + down), 1 + 1.3 * down, 1);
            }
        }
        loose.ball({ kind: "glow", colour: "#ffe39a", glow: 0.42 }, 1646, 388, 0, 27, 27, 3);
    }, 2560);
    place.flat(() => {
        for (const [x, wide, high] of [[74, 60, 26], [112, 46, 40], [146, 50, 22], [262, 70, 18]] as const) loose.box(dusk, x, sea - high / 2 + 4, 0, wide, high + 8, 6, 3);
        for (let pane = 0; pane < 14; pane++) loose.box({ kind: "glow", colour: "#ffc566", glow: 0.42 }, 54 + (pane % 7) * 15, sea - 6 - Math.floor(pane / 7) * 10 + 3 * luck(pane, 2), 6, 4, 5, 1, 0.6);
        loose.box(dusk, 160, 470, 0, 330, 12, 20, 3);
        for (let post = 0; post < 8; post++) loose.tube(dusk, [[50 + post * 36, 474, 6], [50 + post * 36, 600, 6]], 3.4, 7);
        for (const side of sides) loose.tube(dusk, [[172, 318, 4], [172 + side * 46, 466, 4]], 4, 8);
    }, 2300);
    place.put(sailer(), 1612, 436, { size: 0.56, tint: "#6a4a5c", other: "#e8c9a0" }, place.on(1612, 436, 2250));
    for (const [variant, x, y, size, turn] of [[0, 1612, 240, 1, 0.5], [2, 1698, 266, 0.76, 0.2], [1, 1630, 292, 0.54, 2.8]] as const) place.put(flying(variant), x, y, { size, turn }, place.on(x, y, 2250));
    const lamp = place.put(streetLamp(1, false), 246, 604, { size: 1.5 }, place.on(246, 604, 2100));
    loose.within(placed(moved(lamp.x, lamp.y, lamp.z), sized(1.5 * lamp.grown)), () => { for (const [x, z, reach] of [[-21, 100.4, 9.3], [0, 103.6, 10.7], [21, 100.4, 9.3]] as const) loose.ball({ kind: "glow", colour: "#ffc56c", glow: 0.26 }, x, 0, z, reach); });
    place.flat(() => { for (const y of [534, 556]) loose.tube(dusk, [[30, y, 0], [330, y, 0]], 2.6, 7); for (const y of [534, 556]) loose.tube(dusk, [[1550, y, 0], [1780, y, 0]], 2.6, 7); for (let bar = 0; bar < 26; bar++) loose.tube(dusk, [[(bar < 15 ? 40 : 1220) + bar * 21, 534, 0], [(bar < 15 ? 40 : 1220) + bar * 21, 600, 0]], 1.5, 6); }, 2000);
};

export const layBars = (mould: Mould, wide: number, from: number, to: number, spring: number): void => {
    mould.box(cream, 0, (from + to) / 2, 0, 8, to - from, 9, 3);
    for (const row of [spring, 396]) mould.box(cream, 0, row, 0, wide, 7, 8, 2.6);
};

const high = 900;
export const barleyColumn = (): Mould =>
    model("arcade column", (mould) => {
        const [ochre, light] = [colourOf("#a8702c"), colourOf("#e6cd96")];
        const [from, to] = [44, high - 34];
        const wave = (across: number, down: number) => Math.cos(2 * across * whole - (from + (to - from) * (1 - down)) * 0.062);
        formed(mould, "clay", 26, 96, (across, down) => {
            const reach = 11 + 3.4 * wave(across, down);
            return [Math.cos(across * whole) * reach, Math.sin(across * whole) * reach, from + (to - from) * (1 - down)];
        }, (across, down) => blend(ochre, light, 1 / (1 + Math.exp(-9 * wave(across, down)))));
        mould.lathe(gilt, 0, 0, 0, eased([[0, 0], [20, 0], [20, 13], [15, 17], [15, 30], [18, 36], [12, 46], [0, 46]], [0, 2, 3, 3, 3, 3, 3, 0]), 36);
        mould.lathe(gilt, 0, 0, high - 38, eased([[0, 0], [12, 0], [15, 7], [12, 12], [20, 28], [21, 38], [0, 38]], [0, 2, 3, 3, 6, 2, 0]), 36);
        for (let leaf = 0; leaf < 8; leaf++) mould.within(placed(moved(0, 0, high - 28), spun((leaf / 8) * whole)), () => mould.tube(gilt, [[11, 0, 0], [15, 0, 12], [21, 0, 20], [22, 0, 15]], (share) => 4 - 2.2 * share, 7));
    });

export const giltScroll = (): Mould =>
    model("arcade scroll", (mould) => {
        const spiral = (x: number, y: number, reach: number, turns: number, from: number, lead: readonly Vec[]): void => {
            const wound = Array.from({ length: 34 }, (_, step): Vec => { const share = step / 33; const [far, turn] = [reach * (1 - share) ** 0.85 + 1.6, from - share * turns * whole]; return [x + Math.cos(turn) * far, y + Math.sin(turn) * far, 2 + 4 * share]; });
            mould.tube(gilt, [...lead, ...wound], (share) => 2.2 + 5.6 * Math.sin(Math.min(1, share * 1.5) * Math.PI * 0.62) * (1 - 0.6 * share), 10);
            mould.ball(gilt, x, y, 5, 4.6, 4.6, 3.6);
        };
        const leaf = (x: number, y: number, turn: number, size: number): void => mould.within(placed(moved(x, y, 1), spun(turn), sized(size)), () => {
            for (const [step, [along, wide]] of ([[6, 7], [15, 6.4], [24, 5], [32, 3.2]] as const).entries()) for (const side of sides) mould.within(placed(moved(along, 0, step * 0.4), spun(side * 0.62)), () => mould.ball(gilt, wide * 0.8, 0, 1, wide * 1.2, wide * 0.62, 3.4));
            mould.tube(gilt, [[0, 0, 2], [20, 0, 4], [40, 0, 2]], (share) => 2.4 - 1.6 * share, 7);
        });
        spiral(-88, 4, 27, 1.7, -Math.PI / 2, [[96, 22, 1], [60, 18, 1.4], [20, 2, 1.6], [-30, -22, 2], [-64, -26, 2]]);
        spiral(44, -8, 17, 1.5, Math.PI / 2, [[-34, 14, 1], [-6, 18, 1.4], [22, 14, 1.8]]);
        spiral(100, 6, 11, 1.3, Math.PI / 2, [[66, 18, 1], [84, 19, 1.4]]);
        leaf(-52, -20, -0.7, 0.9);
        leaf(-46, 2, 1.16, 0.84);
        leaf(6, 4, -1.24, 0.86);
        leaf(66, -14, -0.42, 0.7);
        leaf(-118, 0, 2.7, 0.5);
    });

export const deep = -24;
const gold = gloss("#d9a03a");
export const pegPin = (): Mould => model("pier pin", (mould) => mould.lathe(gloss("#f0b040"), 0, 0, deep, eased([[7, 0], [5, 3], [4.4, 14], [9, 17], [9, 21], [5, 26], [0, 27]], [0, 2, 1, 2, 2.6, 3, 0]), 24));
export const pegBumper = (radius: number, colour: string): Mould =>
    model(`pier bumper ${radius} ${colour}`, (mould) => {
        mould.lathe(clay("#e4d2a8"), 0, 0, deep, eased([[radius - 5, 0], [radius - 5, 7], [radius, 10], [radius, 18], [radius - 5, 23], [radius - 9, 23]], [0, 2, 2.4, 2.4, 3, 1]), 48);
        mould.lathe(gloss(colour), 0, 0, deep + 12, eased([[radius - 7, 0], [radius - 7, 12], [radius * 0.52, 18], [radius * 0.46, 15], [0, 17]], [0, 4, 3, 2, 0]), 48);
        mould.lathe(brass, 0, 0, deep + 27, eased([[0, 0], [radius * 0.2, 0], [radius * 0.16, 4], [0, 5]], [0, 1, 1.6, 0]), 24);
    });

export const layRays = (mould: Mould, [west, north, east, south]: Rect, [x, y]: Flat, toneOf: (y: number, isRay: boolean) => Vec, hasRays: boolean): void => {
    const turns = [...Array.from({ length: 33 }, (_, line) => Math.PI + (line * Math.PI) / 32), ...[[west, north], [east, north], [west, south], [east, south]].map(([cornerX, cornerY]) => (Math.atan2(cornerY - y, cornerX - x) + whole) % whole), 0.3, 1.5, 2.8].sort((one, other) => one - other);
    for (const [place, from] of turns.entries()) {
        const to = turns[place + 1] ?? turns[0] + whole;
        const middle = ((from + to) / 2) % whole;
        const isRay = hasRays && middle > Math.PI && Math.floor(((middle - Math.PI) / Math.PI) * 32) % 2 === 0;
        mould.wear({ kind: "paper", colour: "#ffffff" });
        mould.weave(2, 9, (side, step) => {
            const [across, down] = [Math.cos(side ? to : from), Math.sin(side ? to : from)];
            const reach = (step / 8) * Math.min(((across > 0 ? east : west) - x) / across, ((down > 0 ? south : north) - y) / down);
            mould.dye(toneOf(y + down * reach, isRay));
            mould.corner(x + across * reach, y + down * reach, deep, 0, 0, 1);
        });
    }
};

export const laySlot = (mould: Mould, tone: string): void => {
    mould.box(clay(toned(tone, "#1a1a2e", 0.45)), 0, 0, 0, 116, 126, 4, 1);
    mould.box(clay(tone), 0, 2, 2, 104, 112, 6, 5);
};
export const laySill = (mould: Mould): void => { mould.tube(gold, [[0, -62, 14], [0, 58, 14]], 5, 12); mould.ball(gold, 0, -62, 14, 6.4, 6.4, 6.4); };
const spins = 10;
const spinner = (step: number) => flatToy(`pier spinner ${step}`, [146, 146], (mould) => mould.within(spun((step / spins) * (Math.PI / 2)), () => {
    for (const across of [1, 0]) mould.tube(gloss("#cf4f43"), [[-55 * across, -55 * (1 - across), 0], [55 * across, 55 * (1 - across), 0]], 11, 14);
    for (let end = 0; end < 4; end++) mould.within(spun((end * Math.PI) / 2), () => { mould.ball(gloss("#cf4f43"), 55, 0, 0, 11, 11, 11); mould.ball(gloss("#f0dcb0"), 50, 0, 9, 4, 4, 3); });
    mould.lathe(gold, 0, 0, 0, eased([[0, 0], [24, 0], [24, 10], [16, 17], [0, 19]], [0, 2, 5, 5, 0]), 40);
    mould.lathe(gloss("#f0dcb0"), 0, 0, 17, eased([[0, 0], [9, 0], [7, 4], [0, 5]], [0, 1, 2, 0]), 24);
}));
export const spinners = Array.from({ length: spins }, (_, step) => spinner(step));
export const drawSpinner = (context: CanvasRenderingContext2D, [x, y]: Flat, turn: number): void => {
    const at = ((((turn / Math.PI) * 2) % 1) + 1) % 1 * spins;
    showToy(context, spinners[Math.floor(at)], x, y, { turn: ((at % 1) / spins) * (Math.PI / 2) });
};

export const velvetHalf = flatToy("pier velvet", [544, 776], (mould) => {
    mould.sheet({ kind: "felt", colour: "#8e2a36" }, 133, 6, (across, down) => [(across - 0.5) * 526, (down - 0.5) * 764, 9 * Math.sin(across * 9 * whole) + 4 * Math.sin(across * 21 * whole + 1)]);
    for (const side of sides) mould.tube(gilt, [[side * 258, -380, 12], [side * 258, 380, 12]], 5, 9);
});
export const drawAliens = (context: CanvasRenderingContext2D, now: number, [x, y]: Flat): void => {
    const step = Math.floor(now / 700) % 4;
    drawStill(context, `card pier aliens ${step}`, [x, y, 80, 70], (still) => {
        for (let alien = 0; alien < 9; alien++) {
            const [left, top] = [(alien % 3) * 19 - 19 + [-4, 0, 4, 0][step], Math.floor(alien / 3) * 13 - 22];
            still.fillStyle = ["#ff9a6a", "#ffd27a", "#8fe0c4"][Math.floor(alien / 3)];
            still.beginPath();
            still.roundRect(left - 6, top - 4, 12, 7, 3);
            for (const side of sides) still.roundRect(left + side * 4 - 1.4, top + (step % 2 ? 2 : 3), 2.8, 4, 1.4);
            still.fill();
        }
        still.fillStyle = "#dff4ff";
        still.beginPath();
        still.roundRect([-16, 2, 14, 6][step] - 7, 24, 14, 5, 2.5);
        still.roundRect([-16, 2, 14, 6][step] - 1.2, 12, 2.4, 7, 1.2);
        still.fill();
    });
};

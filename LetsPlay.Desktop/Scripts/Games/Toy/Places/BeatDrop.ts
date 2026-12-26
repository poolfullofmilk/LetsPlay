import { clamp } from "../../Geometry.ts";
import { colours, drawGlow, drawStill } from "../../Theme.ts";
import { block, bone, both, cut, egg, limb, sculpt, sides } from "../Clay.ts";
import { crowd, person } from "../Folk.ts";
import type { Place } from "../Front.ts";
import { flagToy, flatToy, Front, showToy, standing } from "../Front.ts";
import type { Stand } from "../Diorama.ts";
import { decks, spotlight } from "../Indoors.ts";
import type { Flat, Mould, Vec } from "../Mould.ts";
import { eased, moved, placed, spun } from "../Mould.ts";
import { softly } from "../Outdoors.ts";
import { every, lit, luck, skin, whole } from "../Props.ts";
import { arched, dripCandle, oldBook, paperStag, paperTower, paperTree, quillPot, starry, toadstool } from "../Storybook.ts";
import type { Wanted } from "../Toys.ts";
import { inMood, keepToys } from "../Toys.ts";
import { litTent } from "../WoodLand.ts";

type Paint = CanvasRenderingContext2D;

export const dusk = new Front({ foot: 906, horizon: 640, tall: 1100, seed: 41, sun: [1172, 178, 44], sky: { bands: ["#171b4c", "#33307c", "#65489e", "#ad68a8", "#ef9f92"], haze: "#8a70b0", reach: 5200, sun: ["#f3e6cf", "#8d7fd0", 0.5], stars: 90, mood: { lamp: [-0.5, 0.42, 0.75], tint: [0.64, 0.57, 0.92], dome: [0.36, 0.34, 0.5], front: 1.5, contrast: 1.1, richness: 1.12 } } });

const [gold, chrome, rubber] = [skin("metal", "#d9a545"), skin("metal", "#7d8292"), skin("clay", "#2a2733")];
const looped = (steps: number, spot: (turn: number) => Vec, from = 0, to = whole): Vec[] => every(steps + 1, (step) => spot(from + (step / steps) * (to - from)));
const star = (mould: Mould, x: number, y: number, z: number, reach: number, lean = 0, wear = skin("clay", "#e6b355")): void => mould.within(placed(moved(x, y, z), spun(lean, 1)), () => mould.slab(wear, [softly(starry(0, 0, reach, x), reach * 0.13, true)], 0, 4, 1.4));

const stand = (place: Place, mould: Mould, px: number, row: number, away: number, { size = 1, ...style }: Stand = {}): void => {
    const { x, y, z, grown } = place.on(px, row, away);
    place.toys.put(mould, x, y, { size: size * grown, z, ...style });
};
const pageAt = (away: number): number => 409.5 + 815400 / (2600 + away);

const woods: readonly (readonly [away: number, x: number, kind: number, size: number, tone: string])[] = [
    [1520, 306, 0, 1.12, "#3f5c9a"], [1500, 414, 1, 0.98, "#466aa0"], [1520, 520, 2, 1.08, "#3f5c9a"], [1500, 624, 0, 1.04, "#466aa0"], [1520, 734, 1, 0.94, "#3f5c9a"],
    [1370, 274, 2, 0.88, "#357f92"], [1360, 462, 0, 0.9, "#3a8a94"], [1370, 566, 1, 0.81, "#357f92"], [1360, 688, 0, 0.85, "#3a8a94"],
    [1230, 310, 4, 0.9, "#4aa089"], [1220, 408, 3, 0.9, "#3f9584"], [1230, 520, 4, 0.74, "#4aa089"], [1220, 722, 3, 0.84, "#3f9584"],
    [1120, 1238, 5, 1, "#4f9c98"], [1110, 1322, 5, 0.7, "#5fae9c"], [1120, 1546, 5, 0.86, "#4f9c98"], [1110, 1628, 5, 1.12, "#5fae9c"],
];
const spires: readonly (readonly [away: number, x: number, kind: number, size: number, wall: string, tile: string])[] = [
    [1560, 1296, 1, 0.88, "#7f78bd", "#4f4796"], [1540, 1404, 0, 0.98, "#8a80c4", "#a04a7c"], [1560, 1506, 1, 0.9, "#7f78bd", "#4f4796"], [1540, 1606, 0, 0.98, "#8a80c4", "#4f4796"],
    [1390, 1244, 3, 0.8, "#b08cc2", "#a04a7c"], [1400, 1452, 2, 0.87, "#b994c6", ""], [1390, 1558, 3, 0.86, "#b08cc2", "#a04a7c"],
    [1260, 1668, 3, 0.94, "#d59fb4", "#5b4fa6"],
];
const layPaper = (place: Place): void => {
    const { loose } = place.toys;
    for (const [away, x, kind, size, tint] of woods) stand(place, paperTree(kind), x, pageAt(away), away, { size, tint });
    for (const [away, x, kind, size, tint, roof] of spires) stand(place, paperTower(kind), x, pageAt(away), away, { size, tint, other: roof || tint });
    stand(place, paperStag(), 640, 629, 1130, { tint: "#e0a07a", other: "#e8c08e" });
    for (const [kind, x] of [352, 386, 574].entries()) stand(place, toadstool(kind), x, 629, 1120);
    place.flat(() => {
        const notches = every(14, (notch): Flat[] => [[1204 + notch * 34, 512], [1204 + notch * 34, 498], [1224 + notch * 34, 498], [1224 + notch * 34, 512]]).flat();
        const gate = arched(1424, 652, 32, 62);
        const loops = every(6, (hole) => arched([1244, 1298, 1352, 1496, 1550, 1604][hole], 590, 6, 14));
        loose.slab(skin("paper", "#d59fb4"), [[...notches, [1690, 512], [1690, 652], [1204, 652]], gate, ...loops], -8, 8, 1.2, 2);
        for (const hole of loops) loose.box(lit("#ffc06a", 0.26), hole[0][0] - 6, 578, -18, 22, 40, 4, 1);
        loose.box(lit("#ff9f6a", 0.24), 1424, 600, -40, 96, 130, 6, 1);
        loose.slab(skin("paper", "#8d4a78"), [arched(1424, 652, 40, 62), arched(1424, 654, 31, 62)], -2, 8, 2);
        for (let bar = -2; bar < 3; bar++) loose.box(gold, 1424 + bar * 12, 578, -6, 3, 44, 3, 1);
    }, 1210);
};

const ridgeAt = (side: number): number => 696 - 64 * (1 - Math.exp(-side / 70)) + 20 * (side / 700) ** 2;
const layBook = (place: Place): void => {
    const { loose } = place.toys;
    place.flat(() => {
        for (const way of sides) {
            for (let leaf = 0; leaf < 7; leaf++) {
                const line = (part: number, end: number) => every(25, (step): Flat => { const side = 10 + (end - 10) * (step / 24) ** 1.6; return [960 + way * side, ridgeAt(side) + (706 - ridgeAt(side)) * part]; });
                const end = 700 - 5 * luck(leaf, 3) - leaf * 2.4;
                loose.slab(skin("paper", leaf % 2 ? "#d6c1b4" : "#e2cdba"), [[...line(leaf / 7, end), ...line((leaf + 0.9) / 7, end).toReversed()]], -250, 250 - leaf, 1.4, 2);
            }
            loose.box(skin("clay", "#8d3448"), 960 + way * 364, 711, -270, 726, 11, 280, 4);
            loose.slab(gold, [softly([[960 + way * 684, 703], [960 + way * 733, 696], [960 + way * 733, 719], [960 + way * 670, 719]], 4, true)], 4, 9, 2);
        }
    }, 1000);
    place.flat(() => loose.slab(skin("cloth", "#c8405a"), [[[932, 703], [988, 703], [990, 766], [960, 748], [930, 766]]], 0, 4, 1.5), 888);
};

const [flesh, beard, cloak, felt] = [skin("clay", "#dd9d7e"), skin("cotton", "#bdb4d8"), skin("cloth", "#4a3aa4"), skin("felt", "#5443ae")];
const robeAt = (down: number): number => 96 + 52 * clamp(down * 9, 0, 1) + 70 * down ** 1.5;
const robed = (turn: number, down: number, out = 0): Vec => { const reach = robeAt(down) * (1 + 0.05 * down ** 0.6 * Math.sin(turn * 15)) + out; return [-Math.cos(turn) * reach, 322 + down * 388, Math.sin(turn) * reach * 0.55]; };
const layWizard = (place: Place): void => {
    const { loose } = place.toys;
    place.flat(() => loose.within(moved(960, 0), () => {
        loose.sheet(cloak, 91, 24, (across, down) => robed(Math.PI * across, down));
        loose.tube(gold, looped(36, (turn) => robed(turn, 0.99, 2), 0, Math.PI), 5, 7);
        for (const [x, y, reach] of [[-118, 482, 13], [-146, 560, 9], [-112, 622, 15], [-164, 664, 11], [122, 500, 9], [148, 574, 15], [172, 662, 12]]) {
            const turn = Math.asin(x / robeAt((y - 322) / 388));
            star(loose, x, y, (Math.cos(turn) * x * 0.55) / Math.sin(turn) + 5, reach, turn * 0.8);
        }
        for (const way of sides) {
            sculpt(loose, cloak, 11, [bone([way * 100, 358, 4], [way * 330, 373, 44], 60, 66, 16), bone([way * 330, 373, 44], [way * 566, 399, 84], 66, 80, 16), bone([way * 350, 398, 40], [way * 560, 470, 78], 40, 64, 24), cut(block(way * 690, 430, 90, 190, 420, 320, 6, 3))]);
            loose.tube(gold, looped(28, (turn) => [way * 596, 430 + Math.cos(turn) * 105, 82 + Math.sin(turn) * 76]), 7, 8);
            sculpt(loose, flesh, 6, [bone([way * 580, 402, 84], [way * 640, 401, 84], 32, 36, 8), egg(way * 652, 400, 78, 42, 52, 30, 10), ...limb([[way * 642, 362, 86], [way * 630, 338, 98], [way * 612, 325, 106]], 14, 11, 6)]);
            for (const [x, y, reach] of [[250, 330, 10], [420, 512, 12], [520, 494, 9]]) star(loose, way * x, y, 108, reach);
        }
    }), 1150);
    place.flat(() => loose.within(moved(960, 0), () => {
        sculpt(loose, flesh, 6, [egg(0, 244, 0, 80, 84, 72), ...sides.flatMap((way) => [egg(way * 40, 268, 50, 30, 24, 20, 12), egg(way * 84, 250, -4, 15, 25, 12, 6)]), bone([0, 226, 66], [0, 252, 84], 11, 17, 10), egg(0, 262, 88, 25, 21, 24, 8)]);
        for (const way of sides) {
            loose.tube(rubber, looped(8, (turn) => [way * 38 + Math.cos(turn) * 17, 249 - Math.sin(turn) * 11, 70], 0.3, 2.84), 2.7, 6);
            loose.blob(skin("clay", "#d4735f"), way * 52, 268, 60, 17, 12, 8, 0, 0);
        }
        sculpt(loose, beard, 9, [egg(0, 334, 34, 96, 64, 46, 14), ...both((way) => limb([[way * 70, 292, 30], [way * 84, 368, 34], [way * 46, 450, 44], [way * 20, 512, 50]], 34, 14, 18)), ...limb([[0, 350, 60], [-6, 430, 66], [4, 502, 64], [26, 536, 62], [44, 528, 60]], 40, 9, 18)]);
        sculpt(loose, skin("cotton", "#cdc5e4"), 6, both((way) => [...limb([[way * 14, 218, 78], [way * 44, 206, 76], [way * 76, 216, 56]], 12, 7, 6), ...limb([[0, 286, 92], [way * 46, 296, 88], [way * 92, 288, 68], [way * 122, 264, 52], [way * 118, 246, 48]], 17, 6, 8)]));
        loose.within(placed(moved(0, 184), spun(Math.PI / 2, 0), spun(0.05, 1)), () => {
            loose.lathe(felt, 0, 0, 0, eased([[60, -4], [208, -12], [218, -7], [208, -2], [92, 14], [60, 14]], [0, 3, 4, 3, 10, 0]), 72);
            loose.lathe(skin("clay", "#c98a35"), 0, 0, 6, eased([[80, 0], [94, 0], [90, 26], [76, 26]], 3), 54);
        });
        sculpt(loose, felt, 10, limb([[0, 172, 0], [-6, 128, -6], [6, 92, -10], [48, 66, -4], [106, 76, 6]], 82, 5, 20));
        star(loose, 112, 92, 6, 19, 0, lit("#ffd77e", 0.24));
        for (const [x, y, z, reach] of [[-34, 128, 62, 11], [22, 146, 72, 9], [6, 104, 44, 7]]) star(loose, x, y, z, reach, x / 90);
    }), 1060);
};

const stacks: readonly (readonly [x: number, foot: number, kind: number, leaning: number, tint: string])[] = [
    [118, 790, 0, 0.02, "#8a3f4e"], [128, 630, 1, -0.06, "#3f6f86"], [112, 510, 2, 0.08, "#a8743f"], [1802, 790, 0, -0.02, "#4c5f9c"], [1794, 632, 1, 0.05, "#96603a"],
];
const cones = [[118, 711, 64], [128, 571, 46], [1802, 711, 64], [1794, 573, 46]] as const;
const [inkwell, candle] = [[112, 458], [1794, 512]] as const;

const stageAt = 900;
const camp: readonly (readonly [px: number, row: number, size: number])[] = [[20, 440, 0.44], [66, 424, 0.36], [168, 432, 0.4], [204, 446, 0.46], [1716, 452, 0.42], [1748, 474, 0.5], [1862, 440, 0.4], [1900, 462, 0.5]];
const rows = [330, 60, -212] as const;
const spotAt = (x: number, away: number): Flat => [960 + ((x - 960) * 2600) / (2600 + away), dusk.eye + (dusk.high * 2600) / (2600 + away)];
const dark = { turn: Math.PI, up: 0.08, shirts: ["#5a4a80", "#6d4468", "#44588a", "#7a5560", "#4f4672"], hats: ["#8a4f6e", "#4f6a9a", "#a5764f"], trousers: ["#3a3560"], wears: ["trousers"], builds: [1, 1, 2], heads: ["short", "bob", "ponytail", "bun", "curls", "spiky", "beanie"] } as const;
const layGround = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    loose.box(skin("grass", "#4c5f6a"), 960, -1900, -90, 7600, 3300, 20, 0);
    place.hill("#4f5f8c", 40, 392, 1100, 3600);
    place.hill("#54608f", 1890, 388, 1100, 3600);
    for (const [tent, [px, row, size]] of camp.entries()) place.put(litTent(tent), px, row, { size, turn: 0.5 - luck(tent, 2), tint: ["#e0a44c", "#cf6f5c", "#6fa09c", "#c98fb0"][tent % 4], other: "#7a5a4a" });
    loose.box(skin("floor", "#352d62"), 960, -stageAt - 420, -70, 2020, 840, 142, 6);
    for (let post = 0; post < 23; post++) loose.box(chrome, -42 + post * 91, -stageAt + 5, -70, 6, 6, 136, 2);
    loose.box(lit("#ff7fb0", 0.2), 960, -stageAt + 8, 52, 1990, 5, 8, 2);
    loose.box(lit("#6fb8ff", 0.2), 960, -stageAt + 8, 26, 1990, 5, 5, 2);
    for (let cell = 0; cell < 14; cell++) for (let row = 0; row < 2; row++) loose.box(skin("floor", (cell + row) % 2 ? "#4d4480" : "#463e76"), 960 + (cell - 6.5) * 164, -(rows[row] + rows[row + 1]) / 2, -18, 160, rows[row] - rows[row + 1] - 4, 18, 5);
    loose.box(skin("floor", "#2b2550"), 960, 0, -40, 3200, 560, 24, 3);
    for (const away of [rows[0] + 8, rows[2] - 10]) {
        loose.box(chrome, 960, -away, -70, 3200, 15, 73, 5);
        for (let bulb = 0; bulb < 56; bulb++) loose.ball(lit("#ffd08a", 0.26), -330 + bulb * 46.5, away > 0 ? -away : 224, away > 0 ? 5 : -22, 5, 5, 5);
    }
    loose.box(skin("cloth", "#3b2f6a"), 960, -rows[2] + 20, -200, 3200, 8, 190, 2);
    const heads = every(6, (row) => every(44, (seat) => { const { x, y } = place.on(-40 + seat * 46 + (row % 2) * 22 + 12 * luck(seat, row), 0, 474 + row * 70); return [x, y - 26 * luck(row, seat), -70, 0.5 * (luck(seat, row + 9) - 0.5)] as const; })).flat();
    crowd(toys, heads, { ...dark, seed: 4, size: 2.2, arms: ["rest", "rest", "cheer", "wave"] });
    const deckAt = place.on(676, 716, 960);
    const [x, y, z] = [deckAt.x, deckAt.y, 72];
    toys.put(decks(), x, y, { size: 1.9, z, tint: "#5b4fa6" });
    toys.put(person({ arms: "wave", head: "cap", hat: "#e0a44c", hair: "#33291f", shirt: "#c25a78" }), x + 8, y - 34, { size: 2.15, z: z + 40, turn: 0.1 });
    for (const px of lamps) { const lamp = place.on(px, 706, 925); toys.put(spotlight(2), lamp.x, lamp.y, { size: 1.5, z: 72, tint: "#454064" }); }
    for (const [px, row, away, reach, tone, power] of [[1300, 640, 1080, 460, "#ff86b8", 1.5], [1480, 640, 1080, 460, "#ff9f86", 1.5], [1668, 600, 1080, 420, "#ff86b8", 1.4], [280, 640, 1080, 420, "#5fe0c8", 1.3], [470, 640, 1080, 440, "#5fc8e8", 1.3], [660, 640, 1080, 420, "#5fe0c8", 1.3], [960, 330, 860, 380, "#ffcf9a", 1.5], [960, 560, 820, 420, "#a88cff", 1], [420, 480, 900, 320, "#b09cff", 1], [1500, 480, 900, 320, "#b09cff", 1], [candle[0], 340, 470, 420, "#ffb25c", 1.7], [118, 430, 420, 300, "#ff9fc8", 0.8], [380, 880, 60, 460, "#b8a0ff", 0.7], [960, 880, 60, 460, "#b8a0ff", 0.7], [1540, 880, 60, 460, "#b8a0ff", 0.7]] as const) {
        const { x, y, z } = place.on(px, row, away);
        toys.light([x, y, z], reach, tone, power);
    }
};
const layFestival = (place: Place): void => {
    layGround(place);
    layPaper(place);
    layBook(place);
    layWizard(place);
    for (const [x, foot, kind, leaning, tint] of stacks) stand(place, oldBook(kind), x, foot, 560, { leaning, tint });
    stand(place, quillPot(), ...inkwell, 560, { tint: "#d47fae" });
    stand(place, dripCandle(), ...candle, 560);
};

const tones = ["#ffc46a", "#ff9f8a", "#ffe09a", "#8fd8c8"];
const beardToy = (step: number): Wanted => flatToy(`beat beard ${step}`, [214, 262], (mould) => {
    for (let strand = 0; strand < 5; strand++) {
        const spotAt = (down: number): Vec => [(strand - 2) * (42 - 34 * down ** 1.3) + 8 * Math.sin(down * 6 + strand), -112 + down * 226, 1];
        mould.tube(skin("clay", "#77688f"), every(17, (part) => spotAt(part / 16)), 1.5, 5);
        for (let bulb = 0; bulb < 7; bulb++) {
            const [x, y] = spotAt((bulb + 0.15 + (strand % 2) * 0.5) / 7.2);
            mould.ball(lit(tones[(bulb + strand * 3) % 4], step === 3 || (bulb + strand + step) % 3 === 0 ? 0.5 : 0.1), x, y + 4, 5, 8, 9.4, 7);
            mould.ball(gold, x, y - 4.6, 4, 4, 3.2, 4);
        }
    }
});
const coneToy = (reach: number, push: number): Wanted => flatToy(`beat cone ${reach} ${push}`, [reach * 2 + 6, reach * 2 + 6], (mould) => {
    const [half, out] = [reach * (0.36 + 0.03 * push), push * 3];
    mould.lathe(rubber, 0, 0, -16, eased([[half * 0.9, 6 + out], [reach * 0.74, 14 + out * 0.4], [reach * 0.8, 20], [reach * 0.9, 21], [reach * 0.97, 14], [reach, 6]], [0, 4, 4, 5, 4, 0]), 56);
    mould.lathe(skin("clay", "#6a6480"), 0, 0, -16, eased([[0, 16 + out * 1.6], [half * 0.7, 13 + out * 1.4], [half, 5 + out]], [0, 6, 0]), 40);
});
const wooferToy = (push: number): Wanted => flatToy(`beat woofer ${push}`, [166, 166], (mould) => {
    const [half, out] = [25 + push * 2, push * 2.4];
    mould.lathe(skin("metal", "#5d6272"), 0, 0, -18, eased([[62, 10], [64, 24], [76, 25], [80, 14], [80, 6]], [0, 4, 4, 5, 0]), 88);
    for (let screw = 0; screw < 8; screw++) mould.ball(skin("metal", "#a9adba"), Math.cos((screw / 8) * whole + 0.4) * 70.5, Math.sin((screw / 8) * whole + 0.4) * 70.5, 7, 3.6, 3.6, 2.4);
    mould.lathe(skin("clay", "#1d1b26"), 0, 0, -18, eased([[half - 2, 4 + out], [48, 12 + out * 0.5], [51, 19], [58, 20], [63, 12]], [0, 4, 4, 4, 0]), 72);
    mould.lathe(skin("clay", "#56627c"), 0, 0, -18, eased([[0, 15 + out * 1.5], [half * 0.7, 12 + out * 1.4], [half, 3 + out]], [0, 7, 0]), 48);
});
const gripToy = (way: 1 | -1): Wanted => flatToy(`beat grip ${way}`, [104, 136, 4], (mould) => {
    for (let finger = 0; finger < 4; finger++) {
        const [y, long] = [-42 + finger * 26.5, [4, 0, 1, 7][finger]];
        sculpt(mould, flesh, 3.4, limb([[way * 30, y + 2, -6], [way * 12, y, 14], [way * (long - 14), y + 1, 18], [way * (long - 32), y + 2, 12]], 13, 11, 4));
        mould.ball(skin("clay", "#efbfa4"), way * (long - 36), y + 1, 19, 6, 6.6, 3.4);
    }
});
const rowToy = (kind: number): Wanted => ({ key: `beat row ${kind}`, box: [262, 124, 48], floats: true, build: standing((toys) => crowd(toys, every(5, (seat) => [-94 + seat * 47 + 8 * luck(seat, kind), 14 * luck(kind, seat), 0, 0.4 * (luck(seat, kind + 5) - 0.5)] as const), { ...dark, seed: 20 + kind, size: 1.98, arms: ["cheer", "wave", "clap", "cheer", "rest"] }), 0.15) });
const nearToy = (kind: number): Wanted => ({ key: `beat near ${kind}`, box: kind < 3 ? [330, 160, 69] : [330, 240, 65], floats: true, build: standing((toys) => crowd(toys, every(4, (seat) => [-120 + seat * 78 + 14 * luck(seat, kind), 12 * luck(kind, seat), 0, 0.5 * (luck(seat, kind + 7) - 0.5)] as const), { ...dark, shirts: ["#4a3f74", "#583a60", "#3a4a7c"], seed: 40 + kind, size: 2.9, arms: kind < 3 ? ["rest", "clap"] : ["cheer", "wave"], fine: true }), 0.12) });
const riderToy: Wanted = { key: "beat rider", box: [150, 350, 106], floats: true, build: standing((toys) => {
    toys.put(person({ build: 2, arms: "hips", head: "beanie", hat: "#8a4f6e", shirt: "#44588a", trousers: "#3a3560" }), 0, 0, { size: 3, turn: Math.PI + 0.2 });
    toys.put(person({ build: 0, legs: "ride", arms: "cheer", head: "pigtails", hair: "#6b4030", shirt: "#d0884a", trousers: "#4a4a86" }), 2, 26, { size: 3.4, turn: Math.PI - 0.1, z: 78 });
}, 0.12) };
const royalToy: Wanted = { key: "beat royals", box: [170, 114, 47], floats: true, build: standing((toys) => {
    toys.put(person({ build: 0, wears: "dress", arms: "cheer", head: "crown", hat: "#e6b355", hair: "#a55f3d", shirt: "#d4688f" }), -34, 0, { size: 1.75, turn: 0.2 });
    toys.put(person({ build: 2, arms: "wave", head: "crown", hat: "#e6b355", hair: "#77492d", beard: "full", shirt: "#4f8f9c", trousers: "#3a3560" }), 34, 0, { size: 1.7, turn: -0.2 });
}, 0.12) };
const sheepToy: Wanted = flatToy("beat sheep", [250, 164], (mould) => {
    const [wool, face] = [skin("enamel", "#cfc3dc"), skin("enamel", "#5a4662")];
    sculpt(mould, wool, 5, [egg(8, 0, 0, 62, 42, 40), ...every(13, (puff) => { const turn = (puff / 13) * whole; return egg(8 + Math.cos(turn) * 58, Math.sin(turn) * 38, 6 * Math.sin(puff * 2), 21, 21, 21, 3); }), ...every(8, (puff) => egg(-34 + (puff % 4) * 28, -18 + Math.floor(puff / 4) * 32, 32, 22, 21, 16, 3)), egg(-70, -46, 16, 22, 14, 18, 3)]);
    sculpt(mould, face, 4, [egg(-74, -24, 24, 26, 31, 24), ...sides.map((way) => egg(-74 + way * 30, -32, 20, 15, 8, 6, 4)), ...[-28, 2, 24, 46].map((x, leg) => bone([x, 34, leg % 2 ? 22 : -8], [x - 4, 62, leg % 2 ? 26 : -8], 11, 10, 3))]);
    for (const way of sides) mould.tube(skin("clay", "#efe0ea"), every(7, (step): Vec => { const turn = Math.PI * (0.12 + step * 0.127); return [-74 + way * 11 + Math.cos(turn) * 6, -22 - Math.sin(turn) * -5, 47]; }), 1.7, 5);
    mould.ball(skin("enamel", "#d98aa8"), -76, -6, 45, 6, 4.4, 4);
    mould.lathe(gold, 52, 24, 34, eased([[0, 0], [5, 0], [4, 9], [6, 11], [0, 12]], 1), 12);
});
const flameToy = flatToy("beat flame", [60, 92, 34], (mould) => {
    for (const [tone, glow, tall, wide, front] of [["#ff8a34", 0.3, 6, 15, 0], ["#ffb347", 0.4, 4.4, 10.4, 9], ["#ffe6a0", 0.5, 2.8, 6, 17]] as const) mould.tube(lit(tone, glow), every(12, (step): Vec => [0, -4 - step * tall, front]), (share) => wide * Math.sin(Math.PI * (0.24 + share * 0.72)) + 1, 16);
});
const noteToys = ["#f5ab32", "#9cc6f8"].map((tone, kind) => flatToy(`beat note ${kind}`, [90, 90], (mould) => mould.ball(skin("enamel", tone), 0, 0, 0, 35, 35, 28)));
const woofers = every(6, wooferToy);
const all: readonly Wanted[] = [...every(4, beardToy), ...every(4, (push) => coneToy(64, push)), ...every(4, (push) => coneToy(46, push)), gripToy(1), gripToy(-1), ...every(4, rowToy), ...every(4, nearToy), riderToy, royalToy, sheepToy, flameToy];

const lamps = [336, 566, 1346, 1586];
const drawBeams = (context: Paint, beats: number, pulse: number, isDoubled: boolean): void => {
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const [place, x] of lamps.entries()) {
        const tone = isDoubled ? "#ffc878" : ["#7fb0ff", "#7fffd8", "#ff8fc0", "#ffd08a"][(place + Math.floor(beats / 4)) % 4];
        context.save();
        context.globalAlpha = 0.3 + 0.45 * pulse;
        context.translate(x, 692);
        context.rotate([-0.3, 0.14, -0.14, 0.3][place] + 0.22 * Math.sin(beats * 0.4 + place * 1.7));
        drawStill(context, `halo beat beam ${tone}`, [0, -330, 180, 660], (still) => {
            const fade = still.createLinearGradient(0, 330, 0, -330);
            for (const [stop, share] of [[0, 0.02], [0.05, 0.1], [0.3, 0.045], [1, 0]] as const) fade.addColorStop(stop, `rgb(from ${tone} r g b / ${share})`);
            still.fillStyle = fade;
            for (let layer = 1; layer < 9; layer++) {
                still.beginPath();
                for (const [side, down] of [[-1, 330], [1, 330], [10, -330], [-10, -330]]) still.lineTo(side * layer, down);
                still.fill();
            }
        }, 0.5);
        context.restore();
    }
    context.restore();
};
const drawFloor = (context: Paint, beat: number, pulse: number, tone: string): void => {
    context.save();
    context.globalCompositeOperation = "lighter";
    context.globalAlpha = 0.1 + 0.22 * pulse;
    context.fillStyle = colours.accentBlue;
    context.beginPath();
    for (let cell = 0; cell < 14; cell++) {
        const row = (cell + beat) % 2;
        const [left, right] = [960 + (cell - 7) * 164 + 5, 960 + (cell - 6) * 164 - 5];
        for (const [corner, [x, away]] of [[left, rows[row] - 5], [right, rows[row] - 5], [right, rows[row + 1] + 5], [left, rows[row + 1] + 5]].entries()) context[corner ? "lineTo" : "moveTo"](...spotAt(x, away));
    }
    context.fill();
    context.restore();
    context.globalAlpha = 0.35 + 0.5 * pulse;
    context.fillStyle = tone;
    for (const y of [847, 953]) context.fillRect(-60, y, 2040, 3);
    context.globalAlpha = 1;
};

export const drawFestival = (context: Paint, now: number, beats: number, pulse: number, kick: number, isDoubled: boolean): boolean => {
    let isHere = dusk.layer(context, "beatDrop", "festival", layFestival, undefined, true);
    if (!isHere) return false;
    keepToys(context, [...woofers, ...noteToys], 1, true);
    inMood(dusk.mood, () => {
        keepToys(context, all, 1, true);
        for (const [flag, [x, y]] of [[1404, 94], [1606, 94], [1668, 127], [1296, 142]].entries()) flagToy(context, ["#e0a44c", "#d4607c", "#e0a44c", "#6fb0c8"][flag], x, y - 14, now, { wide: 40, high: 18, drop: 7, seed: flag * 0.37 });
        const push = Math.round(3 * Math.max(kick, pulse * 0.7));
        for (const [x, y, cone] of cones) showToy(context, coneToy(cone, push), x, y);
        isHere = showToy(context, beardToy(pulse > 0.4 ? 3 : Math.floor(beats * 2) % 3), 960, 420);
        showToy(context, flameToy, candle[0], candle[1] - 142, { turn: 0.07 * Math.sin(now / 310) + 0.05 * Math.sin(now / 127), size: 1 + 0.04 * Math.sin(now / 91) });
    });
    if (pulse > 0.05) {
        context.save();
        context.globalCompositeOperation = "lighter";
        context.globalAlpha = 0.4 * pulse;
        drawGlow(context, 960, 330, 260, "#ffb060");
        drawGlow(context, candle[0], candle[1] - 180, 170, "#ffa050");
        drawGlow(context, 1072, 92, 90, "#ffd070");
        context.restore();
    }
    drawBeams(context, beats, pulse, isDoubled);
    context.save();
    context.beginPath();
    context.rect(-60, 600, 2040, 249);
    context.clip();
    inMood(dusk.mood, () => { for (let group = 0; group < 9; group++) showToy(context, rowToy((group * 3) % 4), 40 + group * 228, 902 - 13 * Math.abs(Math.sin(Math.PI * (beats + (group % 3) * 0.12)))); });
    const dim = context.createLinearGradient(0, 760, 0, 849);
    for (const [stop, share] of [[0, 0], [0.45, 0.42], [1, 0.62]]) dim.addColorStop(stop, `rgb(24 19 58 / ${share})`);
    context.fillStyle = dim;
    context.fillRect(-60, 760, 2040, 89);
    context.restore();
    inMood(dusk.mood, () => showToy(context, royalToy, 1262, 720 - 9 * Math.abs(Math.sin(Math.PI * (beats + 0.2)))));
    drawFloor(context, Math.floor(beats), pulse, isDoubled ? colours.warning : colours.accentBlue);
    return isHere;
};
export const drawWoofer = (context: Paint, x: number, y: number, kick: number): boolean => showToy(context, woofers[Math.round(clamp(kick, 0, 1) * 5)], x, y);
export const drawNote = (context: Paint, x: number, y: number, isNext: boolean): boolean => showToy(context, noteToys[isNext ? 0 : 1], x, y);
export const drawGrip = (context: Paint): void => inMood(dusk.mood, () => { for (const way of sides) showToy(context, gripToy(way), 960 + way * 640, 400); });
export const drawNear = (context: Paint, beats: number): void => inMood(dusk.mood, () => {
    const hop = (late: number) => 9 * Math.abs(Math.sin(Math.PI * (beats + late)));
    showToy(context, riderToy, 84, 1050 - hop(0.1));
    const toss = Math.sin(Math.PI * ((beats / 4) % 1));
    showToy(context, sheepToy, 1836, 912 - 44 * toss, { turn: 0.26 * Math.sin(Math.PI * (beats / 4)) - 0.06, size: 0.8 });
    showToy(context, nearToy(3), 1816, 1078 - hop(0.2) * 0.5);
    for (let group = 0; group < 5; group++) showToy(context, nearToy((group * 2) % 3), 300 + group * 322, 1094 - hop(group * 0.17));
});

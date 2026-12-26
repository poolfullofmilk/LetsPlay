import { clamp, mix } from "../../Geometry.ts";
import type { Lane } from "../../MiniGames/TowerStack.ts";
import { between, pick, seeded } from "../../Random.ts";
import { drawGlow } from "../../Theme.ts";
import { glintAt } from "../../Toon.ts";
import { pigeon } from "../Beasts.ts";
import { clay } from "../Clay.ts";
import { isGrey, isNight } from "../Focus.ts";
import type { Look } from "../Folk.ts";
import { handOf, person, skins } from "../Folk.ts";
import type { Place } from "../Front.ts";
import { flatToy, Front, showToy, standing, toned } from "../Front.ts";
import { blend, colourOf } from "../Isle.ts";
import type { Flat, Mould, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, spun } from "../Mould.ts";
import { coil } from "../Obstacles.ts";
import { of, ringOf } from "../Outdoors.ts";
import { every, luck, skin } from "../Props.ts";
import type { DecoTower, Roof } from "../SkyTown.ts";
import { brickPile, columnStub, craneYellow, crownTop, decoRow, decoTower, decoWindows, flatRoof, iron, jibCrane, lunchPail, oak, pigeonLoft, quad, raised, redDark, redLantern, redLead, rivetForge, rivetKeg, roofHut, roofTank, roofVent, skylight, spireTop, steel, steelBeams, steelEagle, stoneBridge, warm } from "../SkyTown.ts";
import { drawBank, drawPlume, drawPuff, steam, type Smoke } from "../Smoke.ts";
import type { Wanted } from "../Toys.ts";
import { inMood, isKept, keepToys, stillOf } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;

const dusk = new Front({
    foot: 1382,
    horizon: 881,
    tall: 1500,
    seed: 29,
    sky: { bands: ["#131d47", "#1d2f68", "#3d4a8f", "#94709f", "#f9a868", "#f9a868", "#c98a86"], haze: "#8b6f9a", reach: 4300, mood: { lamp: [-0.62, 0.45, 0.64], tint: [0.76, 0.64, 0.86], dome: [0.34, 0.36, 0.56], front: 1.6, contrast: 1.08, richness: 1.1, exposure: 1.08 } },
});
const rope = skin("cloth", "#c9b184");

const deckFrom = 970;
const deckHigh = dusk.high - (deckFrom - dusk.eye);
const [stepDown, deckBack] = [14, 258];
const [jibTop, jibEnd] = [98, 122];
const lanesApart = 16;

const mastsOf = (lanes: readonly Lane[]): Flat => [lanes[0].left - 27, lanes[lanes.length - 1].left + lanes[lanes.length - 1].width + 27];
const openAt = (lanes: readonly Lane[], px: number): number => {
    const [{ left, width }] = lanes;
    const share = (px - left + lanesApart / 2) / (width + lanesApart);
    const [gap, [first, last]] = [Math.round(share), mastsOf(lanes)];
    return share < 0 || share > lanes.length ? px : gap ? (gap < lanes.length ? left - lanesApart / 2 + gap * (width + lanesApart) : last + 84) : first - 84;
};
const lunchAt = (lanes: readonly Lane[]): number => (mastsOf(lanes)[0] > 400 ? mastsOf(lanes)[0] - 190 : openAt(lanes, 500));
const gapsOf = (lanes: readonly Lane[]): number[] => {
    const [{ left, width }] = lanes;
    const gaps = every(lanes.length + 1, (gap) => left - lanesApart / 2 + gap * (width + lanesApart));
    while (gaps[0] > 330) gaps.unshift(gaps[0] - 300);
    while (gaps[gaps.length - 1] < 1590) gaps.push(gaps[gaps.length - 1] + 300);
    return gaps;
};

const spireOf = (lanes: readonly Lane[]): DecoTower => ({ px: openAt(lanes, 1266), foot: 1000, away: 2200, tone: "#7d82a8", seed: 61, lit: 0.46, lamps: 0.86, tiers: [[322, 42], [346, 64], [392, 88], [566, 112], [650, 146]] });
const crownOf = (lanes: readonly Lane[]): DecoTower => ({ px: openAt(lanes, 1573), foot: 1000, away: 2050, tone: "#8d84a2", seed: 83, lit: 0.42, lamps: 0.86, tiers: [[402, 82], [600, 104], [690, 138]] });
const spireTip = 196;

const laySky = (place: Place, lanes: readonly Lane[]): void => place.flat(() => {
    if (isGrey()) return;
    const { loose } = place.toys;
    const random = seeded(12);
    const [px, row, reach] = [openAt(lanes, 960) - 6, isNight() ? 266 : 212, 34];
    for (let star = 0; star < 34; star++) {
        const [x, y, wide] = [random() * 1920, between(random, 126, 330), star % 7 ? 1.2 : 2];
        if (Math.hypot(x - px, y - row) > reach) loose.ball({ kind: "sky", colour: star % 4 ? "#f4e6cf" : "#bcd0ff", glow: 0.3 }, x, y, 0, wide, wide, 1);
    }
    const horn = (from: number, to: number, x: number, wide: number) => every(19, (step): Flat => [px + x + Math.cos(mix(from, to, step / 18)) * wide, row + Math.sin(mix(from, to, step / 18)) * wide]);
    loose.within(placed(moved(px, row), spun(0.5), moved(-px, -row)), () => loose.slab({ kind: "sky", colour: "#ffe7b4", glow: 0.27 }, [[...horn(-1.15, 1.15, 0, reach), ...horn(0.98, -0.98, -9, reach * 1.1)]], 18, 3, 1.2));
    for (const [x, y, wide, high, tone] of [[210, 470, 260, 6, "#c98397"], [420, 512, 190, 4.4, "#f0a47e"], [830, 440, 230, 5.4, "#a9779c"], [760, 536, 280, 4.6, "#ffbf86"], [1420, 496, 330, 6, "#d68b90"], [1780, 446, 210, 5, "#a9779c"], [1080, 556, 220, 4, "#ffc48a"], [60, 402, 180, 5, "#8a6f9f"]] as const) loose.blob({ kind: "glow", colour: isNight() ? toned(tone, "#2f3f7c", 0.84) : tone, glow: 0.24 }, x, y, 0, wide, high, 4, 0.5, x, 2.4, 30);
}, 3690);

const [riverTop, riverEnd] = [604, 830];
const layRiver = (place: Place, [left, right]: Flat): void => place.flat(() => {
    const { loose } = place.toys;
    const random = seeded(77);
    const shades = (isNight() ? ["#7f86b4", "#5a649f", "#414e8c", "#2f3b78", "#263268"] : isGrey() ? ["#a9b3c0", "#8d99ab", "#6e7b92", "#55627b", "#434e66"] : ["#f0a27a", "#b98098", "#6f6699", "#3e4a86", "#2c3a72"]).map(colourOf);
    const [lamp, dark] = ["#ffd08a", "#2b2750"].map(colourOf);
    loose.wear({ kind: "glow", colour: "#ffffff", glow: 0.28 });
    loose.weave(181, 40, (column, line) => {
        const [x, share] = [-80 + column * 11.5, line / 39];
        const at = Math.min(shades.length - 1.001, share ** 0.62 * (shades.length - 1) + 0.5 * lumps(x / 90, share * 26, 4) * share);
        const lit = [left, right, (left + right) / 2].reduce((most, middle, trail) => Math.max(most, Math.exp(-(((x - middle) / (trail < 2 ? 17 : 90)) ** 2)) * (trail < 2 ? 0.5 : 0.22)), 0) * (1 - share) * clamp(0.7 + 2.2 * lumps(x / 9, share * 44, 9), 0, 1);
        const pier = [left, right].some((middle) => Math.abs(x - middle + 5 * lumps(share * 40, 2, 6)) < 25) ? 0.55 * clamp((share - 0.46) * 22, 0, 1) * (1 - share) : 0;
        loose.dye(blend(blend(blend(shades[Math.floor(at)], shades[Math.floor(at) + 1], at % 1), lamp, lit), dark, pier));
        loose.corner(x, riverTop + share * (riverEnd - riverTop), 0, 0, 0.954, 0.3);
    });
    for (let x = -90; x < 2010; ) {
        const [wide, tall] = [between(random, 12, 46), between(random, 5, 17) + (random() < 0.12 ? 16 : 0)];
        loose.box(clay(pick(random, ["#7b6a98", "#866f98", "#72669a"])), x + wide / 2, riverTop + 2 - tall / 2, 2 - (wide % 1), wide, tall + 6, 10, 0.8);
        loose.wear(warm(0.22, "#ffc98a"));
        for (let lamp = 0; lamp < 2; lamp++) quad(loose, x + between(random, 3, wide - 3), riverTop - random() * tall * 0.8, 12.4, 1.9, 2.2);
        x += wide + between(random, -4, 5);
    }
}, 3560);

const cradleRow = 640;
const cleaner: Look = { legs: "floor", arms: "lap", shirt: "#d8c39a", trousers: "#5b77a8", head: "flat", hat: "#8a6a50", skin: skins[1], beard: "moustache", asleep: true, up: -0.34 };
const layCradle = (place: Place, { px, away: far }: DecoTower): void => {
    const away = far - 74;
    place.flat(() => {
        const { loose } = place.toys;
        for (const x of [px - 32, px + 32]) loose.tube(rope, [[x, 420, 0], [x, cradleRow - 20, 0]], 0.9, 5);
        for (const x of [px - 32, px + 32]) for (const z of [-7, 7]) loose.tube(iron, [[x, cradleRow - 22, 0], [x, cradleRow, z]], 1, 5);
        loose.box(oak, px, cradleRow + 2, -9, 76, 4.4, 18, 1.2);
        for (const row of [cradleRow - 9, cradleRow - 17]) loose.tube(iron, [[px - 33, row, 8], [px + 33, row, 8]], 0.8, 5);
        raised(loose, px + 23, cradleRow, 1, () => {
            loose.lathe(steel, 0, 0, 0, eased([[0, 0], [4.6, 0], [6, 10], [0, 10]], 0.6), 16);
            loose.lathe(clay("#bfe0ea"), 0, 0, 9.4, eased([[0, 0], [5.2, 0], [0, 1.6]], 0.4), 14);
        });
        loose.tube(oak, [[px + 28, cradleRow - 1, 5], [px + 38, cradleRow - 30, 2]], 0.9, 5);
        loose.box(iron, px + 38.4, cradleRow - 31, 1, 12, 2.6, 2.4, 0.8);
    }, away);
    place.put(person(cleaner), px - 6, cradleRow, { size: 1.05, turn: 0.35 }, place.on(px - 6, cradleRow, away));
};

const roofs: readonly Roof[] = [[90, 852, 262, 700, "#5e4a63"], [352, 836, 218, 860, "#4a4f78"], [582, 874, 226, 620, "#6b4f58"], [806, 846, 206, 800, "#4d5580"], [1030, 868, 226, 660, "#5a4a6c"], [1252, 840, 200, 900, "#6d5460"], [1476, 878, 236, 600, "#4b4c74"], [1700, 848, 196, 780, "#64505f"], [1884, 870, 190, 640, "#50547a"]];
const roofAt = (px: number): Roof => roofs.reduce((best, one) => (Math.abs(one[0] - px) / one[2] < Math.abs(best[0] - px) / best[2] ? one : best));
const layRoofs = (place: Place, lanes: readonly Lane[]): void => {
    const { toys } = place;
    for (const [at, roof] of roofs.entries()) flatRoof(place, roof, at);
    for (const [gap, px] of gapsOf(lanes).entries()) {
        const [, row, , away] = roofAt(px);
        const stand = (mould: Mould, aside: number, deep: number, size: number, turn = 0) => {
            const { x, y, z, grown } = place.on(px + aside, row - 4, away);
            toys.put(mould, x, y - deep * grown, { z, size: size * grown, turn });
        };
        of([
            () => { stand(roofTank(0), 22, 60, 0.94, 0.3); stand(roofVent(0), -36, 40, 1); },
            () => { stand(roofHut(), -20, 70, 1); stand(roofVent(1), 34, 44, 1.1); },
            () => { stand(pigeonLoft(), 14, 60, 1, -0.1); stand(roofVent(2), -44, 50, 1); },
            () => { stand(roofTank(1), -26, 70, 0.8, 0.9); stand(roofTank(2), 24, 64, 1.06, 0.2); },
            () => { stand(skylight(), 6, 56, 1); stand(roofVent(0), 52, 60, 0.9); },
            () => { stand(roofVent(3), -28, 60, 1.1); stand(roofHut(), 28, 80, 0.94); },
            () => { stand(roofTank(0), -18, 70, 1.02, 1.2); stand(roofVent(1), 34, 40, 0.9); },
        ], gap + 1)();
    }
};
const layDeck = (place: Place, lanes: readonly Lane[]): void => {
    const { toys, random } = place;
    const { loose } = toys;
    toys.rises.push((_, y) => (y < -deckBack ? 0 : y > 3 ? deckHigh - stepDown : deckHigh));
    for (let line = 0; line < 17; line++) {
        const [y, wide] = [line < 6 ? 3 - deckBack + (line + 0.5) * 42.6 : 7 + (line - 5.5) * 43, 40];
        for (let x = -190 - random() * 200; x < 2120; ) {
            const long = between(random, 210, 400);
            loose.box(skin("wood", pick(random, ["#b07c55", "#a06f4e", "#94684e", "#bb8a62", "#a67856"])), x + long / 2, y, (line < 6 ? deckHigh : deckHigh - stepDown) - 8, long - 3, wide, 8 + random() * 1.2, 1.4);
            loose.wear(iron);
            for (const end of [7, long - 10]) for (const side of [-11, 11]) quad(loose, x + end, y + side, (line < 6 ? deckHigh : deckHigh - stepDown) + 1.6, 2.4, 2.4);
            x += long;
        }
    }
    for (const [y, z, high] of [[4, deckHigh - stepDown, stepDown], [-deckBack, deckHigh - 26, 28]] as const) {
        loose.box(redDark, 960, y, z, 2500, 3, high - 1, 0.6);
        for (const up of [z, z + high - 3.4]) loose.box(redLead, 960, y + 1, up, 2500, 11, 3.6, 1.2);
        for (let x = -130; x < 2060; x += 23) loose.ball(redLead, x, y + 2, z + high / 2 - 0.4, 1.7);
    }
    for (const lane of lanes) loose.box(iron, Math.round(lane.left + lane.width / 2), 7, deckHigh - 5.4, Math.round(lane.width * 0.45) + 18, 9, 6.4, 1.6);
    const gaps = gapsOf(lanes);
    const put = (mould: Mould, px: number, y: number, size = 1, turn = 0, z = deckHigh) => toys.put(mould, 960 + ((px - 960) * (2600 - y)) / 2600, y, { size, turn, z });
    const perch = openAt(lanes, 1573);
    for (const [gap, px] of gaps.entries()) {
        if (Math.abs(px - perch) > 9) put(columnStub(gap % 3), px + [-34, 42, 8][gap % 3], -deckBack + 14, 1.04, (gap % 4) * 0.04);
        of([
            () => { put(rivetKeg(0), px - 26, -120); put(rivetKeg(1), px - 4, -96); put(rivetKeg(2), px + 26, -70); },
            () => { put(rivetForge(), px + 6, -120, 1.1, 0.2); toys.light([960 + (px - 954) * 1.05, -90, deckHigh + 44], 170, "#ff8a3c", 1.1); },
            () => put(steelBeams(), px, -130, 1, 0.1),
            () => { put(brickPile(), px - 10, -110, 1.1, -0.2); },
            () => { put(coil(1), px - 20, -90, 0.9); put(rivetKeg(1), px + 30, -130, 1.1); },
        ], gap + 4)();
        if (gap % 2) {
            put(redLantern(), px + 52, -56, 1.3);
            toys.light([960 + (px - 908) * 1.02, -56, deckHigh + 26], 130, "#ff7a4a", 0.7);
        }
    }
    put(steelEagle(), perch + 22, 26 - deckBack, 1.06, -0.16, deckHigh + 17);
};

const layCranes = (place: Place, lanes: readonly Lane[]): void => {
    for (const [at, x] of mastsOf(lanes).entries()) jibCrane(place, x, deckFrom, [jibTop, jibEnd], at ? [956, Math.min(1960, x + 104)] : [x > 400 ? x - 320 : Math.max(-40, x - 104), 964]);
    place.flat(() => {
        const [{ loose }, middle] = [place.toys, (jibTop + jibEnd) / 2];
        loose.box(iron, 960, middle, 9, 22, 22, 4, 2);
        for (const x of [-7, 7]) for (const y of [-7, 7]) loose.ball(steel, 960 + x, middle + y, 13, 2);
    });
};

const layManhattan = (lanes: readonly Lane[]) => (place: Place): void => {
    const span: Flat = [openAt(lanes, 346), openAt(lanes, 653)];
    laySky(place, lanes);
    layRiver(place, span);
    stoneBridge(place, span);
    const [spire, crown] = [spireOf(lanes), crownOf(lanes)];
    const shore = span[1] + 176;
    for (const tower of [
        ...decoRow(3, shore + 40, 1990, [44, 84], [430, 560], 3000, 960),
        ...decoRow(8, -60, span[0] - 190, [60, 96], [420, 560], 2700, 960),
        ...decoRow(15, shore + 20, 1990, [62, 110], [596, 706], 1650, 1000, [spire.px, crown.px]),
        ...decoRow(21, -70, shore + 40, [70, 120], [734, 790], 1500, 1000),
        spire, crown,
    ]) decoTower(place, tower);
    spireTop(place, spire, spireTip);
    crownTop(place, crown);
    layCradle(place, crown);
    layRoofs(place, lanes);
    layDeck(place, lanes);
    layCranes(place, lanes);
};

const beamRow = 322;
const men: readonly (readonly [x: number, look: Look])[] = [
    [-122, { build: 1, shirt: "#c9ad7d", trousers: "#5d6480", head: "flat", hat: "#7a6150", skin: skins[0] }],
    [-86, { build: 2, shirt: "#7f98b4", trousers: "#6f5a4a", head: "flat", hat: "#575c74", skin: skins[1], beard: "moustache" }],
    [-46, { build: 1, shirt: "#e0d3b8", trousers: "#54688c", head: "short", hair: "#7a4a2d", skin: skins[0] }],
    [-10, { build: 1, shirt: "#b9745c", trousers: "#5d6480", head: "flat", hat: "#93795a", skin: skins[2] }],
    [34, { build: 2, shirt: "#8f9d79", trousers: "#5a4e5e", head: "bowler", hat: "#4d4656", skin: skins[1], beard: "full" }],
    [76, { build: 1, shirt: "#cdb9a0", trousers: "#6b6f58", head: "flat", hat: "#6a6f8a", skin: skins[0] }],
    [116, { build: 0, shirt: "#c98d5a", trousers: "#54688c", head: "flat", hat: "#8a5f50", skin: skins[1] }],
];
const manSize = 1.2;
const [eats, drinks] = [2, 5];
const paper = 4;
const seated = (at: number, up: number): Look => {
    const [, look] = men[at];
    const chest = 11.6;
    const hand: Vec = [mix(4, 2.2, up), mix(9.6, 9.4, up), mix(7.6, 19.4, up)];
    return { ...look, legs: "sit", ...(at === paper ? { hands: [[[8, 6, 9.6], [9, 12, 12.4]], [[8, 6, 9.6], [9, 12, 12.4]]] } : at === eats || at === drinks ? { hands: [[[7.4, 2.6, chest - 3.2], [3.6, 8, 6.6]], [[mix(7.6, 8.4, up), mix(3, 4.6, up), mix(8.6, 11.4, up)], hand]] } : {}) };
};
const manAt = (at: number, up: number): Wanted => ({ key: `tower man ${at} ${up}`, box: [54, 74, 16], floats: true, build: standing((toys) => {
    const look = seated(at, up);
    toys.put(person(look), 0, 0, { size: manSize, turn: at % 2 ? 0.14 : -0.12, z: 0 });
    const [x, y, z] = handOf(look, 1);
    toys.loose.within(moved(x * manSize, (y + 1.4) * manSize, z * manSize), () => at === eats ? toys.loose.box(clay("#e8c68a"), 0, 1, -2, 7, 4, 5, 1.6) : toys.loose.lathe(steel, 0, 1, -3, eased([[0, 0], [2.6, 0], [2.8, 6], [0, 6]], 0.6), 12));
}, 0.12) });
const lunch: Wanted = { key: "tower lunch", box: [320, 196, 40], floats: true, build: standing((toys) => {
    const { loose } = toys;
    for (const up of [-4, -19]) loose.box(redLead, 0, 0, up, 296, 15, 4, 1.2);
    loose.box(redDark, 0, 0, -17, 294, 5, 15, 0.8);
    for (let rivet = 0; rivet < 19; rivet++) loose.ball(redLead, -138 + rivet * 15.4, 3, -9.4, 1.6);
    for (const side of [-1, 1]) {
        loose.tube(rope, [[0, 0, 126], [side * 140, 0, -1]], 1.2, 6);
        loose.box(iron, side * 140, 0, -20, 5, 18, 21, 1.4);
    }
    loose.within(placed(moved(0, 0, 131), spun(Math.PI / 2, 0)), () => loose.tube(iron, ringOf(5.4, 0, 18), 1.7, 7));
    for (const [at, [x]] of men.entries()) if (at !== eats && at !== drinks) toys.put(person(seated(at, 0)), x, 0, { size: manSize, turn: [0.3, -0.24, 0, 0.36, 0, 0, -0.3][at], z: 0 });
    loose.within(placed(moved(men[paper][0], 17, 20), spun(-0.5, 0)), () => { for (const side of [-1, 1]) loose.within(placed(moved(0, 0, 0), spun(side * 0.3)), () => loose.box(skin("paper", "#e6dcc6"), side * 7.4, 0, -8, 14.4, 0.8, 17, 0.3)); });
    for (const [x, tone] of [[-66, "#5f86a8"], [14, "#8f7a5c"], [56, "#7c9270"], [96, "#a8604c"]] as const) toys.put(lunchPail(tone), x, 1, { z: 0.6, size: 0.86, turn: x / 90 });
    toys.put(pigeon(1, "stand"), 137, 0, { z: 0.4, size: 0.42, turn: 2.1 });
}, 0.12) };
const cloud = (variant: number): Wanted => flatToy(`tower cloud ${variant}`, [300, 110], (mould) => {
    const random = seeded(variant * 9 + 3);
    for (let puff = 0; puff < 9; puff++) {
        const share = (puff + 0.5) / 9;
        const high = Math.sin(share * Math.PI) ** 0.8;
        mould.blob(skin("cotton", "#8d8bb8"), (share - 0.5) * 236, -high * 13 * random() + 9, random() * 9, 17 + 20 * high, 9 + 15 * high, 14, 0.16, puff + variant * 11, 2.6, 34);
    }
    mould.blob(skin("cotton", "#c493a8"), 0, 17, 2, 128, 9, 14, 0.14, variant + 40, 2.2, 44);
});
const lateOf = (lanes: readonly Lane[]) => [spireOf(lanes), crownOf(lanes)].flatMap((tower) => decoWindows(tower).flatMap(([x, y, , isLit, chance]) => (isLit || chance > 0.62 || y > 590 ? [] : [[x, y, chance] as const])));
const lateFor = new Map<number, ReturnType<typeof lateOf>>();
const drawLife = (context: Paint, now: number, played: number, lanes: readonly Lane[]): void => {
    const masts = mastsOf(lanes);
    const late = lateFor.get(lanes.length) ?? lateOf(lanes);
    lateFor.set(lanes.length, late);
    for (const [place, [x, y]] of late.entries()) {
        const since = played + 6000 - luck(3, place) * 52000;
        if (since <= 0) continue;
        context.globalAlpha = 0.8 * Math.min(1, since / 700);
        glintAt(context, "#ffc08c", 0, x, y, 0.54);
    }
    context.globalAlpha = 1;
    context.save();
    context.beginPath();
    for (const [from, to] of [[-40, masts[0] - 13], [masts[0] + 13, masts[1] - 13], [masts[1] + 13, 1960]]) if (to > from) context.rect(from, jibEnd + 3, to - from, 420);
    context.clip();
    for (const [at, [home, row, size, pace]] of ([[300, 236, 0.8, 0.007], [1130, 352, 1.06, 0.01], [1820, 214, 0.7, 0.0085]] as const).entries()) if (!isGrey()) showToy(context, cloud(at), ((home + now * pace) % 2300) - 190, row, { size, others: () => every(3, cloud) });
    context.restore();
    const spire = spireOf(lanes).px;
    const pulse = 0.5 + 0.5 * Math.sin(now / 620);
    drawGlow(context, spire, spireTip, 10 + 16 * pulse, "#ff5a48");
    context.fillStyle = "#ff8a72";
    context.fillRect(spire - 2, spireTip - 2, 4, 4);
    const [, vented] = gapsOf(lanes);
    drawPlume(context, steam, vented - 44, roofAt(vented)[1] - 34, now, 0.66, { strong: 0.5, wind: 0.8, takes: 6400 });
    context.save();
    context.translate(lunchAt(lanes), jibEnd);
    context.rotate(0.011 * Math.sin(now / 1900));
    context.strokeStyle = "#8d7f86";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, beamRow - jibEnd - 134);
    context.stroke();
    const seat = beamRow - jibEnd;
    showToy(context, lunch, 0, seat);
    for (const [at, pace, off] of [[eats, 5200, 0], [drinks, 7400, 2600]] as const) {
        const beat = ((now + off) % pace) / pace;
        const up = Math.round(2 * clamp(Math.min(beat, 0.34 - beat) * 24, 0, 1)) / 2;
        showToy(context, manAt(at, up), men[at][0], seat, { others: () => [eats, drinks].flatMap((one) => every(3, (step) => manAt(one, step / 2))) });
    }
    context.restore();
};

export const drawManhattan = (context: Paint, now: number, played: number, lanes: readonly Lane[]): boolean => {
    if (!dusk.layer(context, "towerStack", `manhattan ${lanes.length}`, layManhattan(lanes), undefined, true)) return false;
    inMood(dusk.mood, () => drawLife(context, now, played, lanes));
    return true;
};

const wallWide = 140;
const storeyHigh = 30;
const pitch = 18;
const wall = (colour: string, isLit: boolean): Wanted => flatToy(`tower wall ${colour} ${isLit}`, [wallWide + 8, 48, 4], (mould) => {
    const own = isLit ? colour : toned(colour, "#242a4e", 0.56);
    const [light, dark] = [toned(own, "#fff1d6", 0.36), toned(own, "#2a1f44", 0.24)];
    mould.box(clay(own), 0, 0, -18, wallWide, storeyHigh, 18, 4);
    mould.sheet(clay(light), 24, 4, (across, down) => [(across - 0.5) * (wallWide - 6 - 6 * (1 - down)), -14 - 6 * (1 - down), -22 * (1 - down) - 2], -1);
    mould.box(clay(light), 0, -12.6, -1, wallWide, 4.8, 3.4, 2);
    mould.box(clay(dark), 0, 13.2, -1, wallWide - 2, 3, 2, 1);
    for (const side of [-1, 1]) mould.box(clay(light), side * (wallWide / 2 - 2.6), 1.4, -1, 4.4, 22, 2.6, 1.2);
});
const isLitAt = (place: number): boolean => (place * 3) % 7 > 1;
const paneSets = 14;
const strip = (isLit: boolean): Wanted => flatToy(`tower windows ${isLit}`, [paneSets * pitch + 4, 26], (mould) => {
    for (let place = 0; place < paneSets; place++) {
        const [x, shines] = [(place - (paneSets - 1) / 2) * pitch, isLit && isLitAt(place)];
        const frame = clay(isLit ? "#ead6b2" : "#7b7a96");
        mould.box(frame, x, 0, -1, 13, 15, 2.2, 1.8);
        mould.box(frame, x, 7.4, -1, 15, 2.6, 4, 1);
        mould.box(shines ? warm(0.22, place % 3 ? "#ffb93e" : "#ffc95c") : clay(isLit ? "#46558c" : "#2f3560"), x, -0.6, 0.8, 9.6, 11.4, 1, 1);
        const dress = shines ? [1, 2, 3, 0, 0, 0, 4, 0, 5, 1, 2, 6, 0, 3][place] : 7;
        if (dress === 1) for (const side of [-1, 1]) mould.box(skin("cloth", "#d9765a"), x + side * 3.4, -0.6, 1.6, 2.6, 11, 0.8, 0.4);
        if (dress === 2) mould.box(skin("cloth", "#e9d9b4"), x, -4, 1.6, 9.2, 4.6, 0.8, 0.3);
        if (dress === 3) { mould.ball(clay("#5a4048"), x + 1, 3, 2, 2.6, 2.6, 1); mould.ball(clay("#5a4048"), x - 1, -0.4, 2, 1.7, 1.6, 1); }
        if (dress === 4) { mould.ball(clay("#7c5a4a"), x, -0.6, 2, 2.1, 2.3, 1); mould.box(clay("#7c5a4a"), x, 3.6, 1.6, 7, 4.4, 1, 1.4); }
        if (dress === 5) { mould.box(clay("#b8583e"), x, 4, 1.8, 4, 3, 1, 0.5); mould.ball(clay("#5f8f4e"), x, 0.6, 2, 3, 2.8, 1); }
        if (dress === 6) { mould.box(clay("#d9765a"), x, -2.4, 1.8, 5, 3, 1, 0.6); mould.box(clay("#8a5f48"), x, 2.4, 1.8, 0.9, 6, 0.8, 0.2); }
        if (dress === 7) mould.within(placed(moved(x, -0.6, 1.9), spun(0.5)), () => mould.box(clay(isLit ? "#6f80b4" : "#434a78"), 0, 0, 0, 1.4, 8.6, 0.4, 0.2));
        else if (dress !== 2) mould.box(frame, x, -1.6, 1.6, 9.8, 1, 0.8, 0.2);
    }
});
const lobby = (wide: number): Wanted => flatToy(`tower lobby ${wide}`, [wide + 20, 52, 4], (mould) => {
    const [stone, light, bronze] = [clay("#b9a68c"), clay("#dccbae"), skin("metal", "#c0893c")];
    mould.box(stone, 0, 0, -18, wide, storeyHigh, 18, 2.4);
    mould.box(light, 0, -13, -2, wide + 5, 5, 6, 1.6);
    mould.box(light, 0, 13.4, -2, wide + 7, 3.4, 7, 1.2);
    for (const side of [-1, 1]) {
        mould.box(light, side * (wide / 2 - 3.4), 0, -1, 6, 24, 3, 1.2);
        mould.box(bronze, side * wide * 0.29, 1, -1, wide * 0.24, 17, 2.4, 1.2);
        mould.box(warm(0.25, "#ffd07a"), side * wide * 0.29, 1, 0.8, wide * 0.24 - 3, 14, 1.2, 0.6);
        mould.box(bronze, side * wide * 0.29, 1, 1.6, 1, 14, 0.8, 0.2);
        mould.ball(warm(0.26, "#ffe2a4"), side * 15.4, -2, 4, 2.6);
    }
    mould.box(bronze, 0, 2.6, -1, 20, 22, 3, 1.4);
    for (const side of [-1, 1]) mould.box(warm(0.25, "#ffd98e"), side * 4.4, 4, 1.4, 7.4, 17, 1.2, 0.6);
    mould.within(placed(moved(0, -7.6, 2), spun(0.5, 0)), () => mould.box(skin("cloth", "#b04a3a"), 0, 0, 0, 27, 8, 5, 1.6));
});
const trolley: Wanted = flatToy("tower trolley", [40, 24], (mould) => {
    mould.box(iron, 0, 1, -5, 30, 9, 11, 2.4);
    for (const side of [-9, 9]) { mould.within(moved(side, -2, 6), () => mould.lathe(steel, 0, 0, 0, eased([[0, 0], [4.4, 0], [4.4, 2.6], [0, 2.6]], 0.8), 18)); mould.ball(iron, side, -2, 8.6, 1.4); }
});
const hook: Wanted = flatToy("tower hook", [24, 30], (mould) => {
    mould.box(craneYellow, 0, -4, -3, 9, 9, 7, 2.4);
    mould.ball(iron, 0, -4, 4, 1.8);
    mould.tube(steel, every(14, (step): Vec => { const turn = -1.5 + (step / 13) * 4.4; return [Math.cos(turn) * 4.2 - 0.6, 5.6 + Math.sin(turn) * 4.2, 0]; }), (share) => 1.9 - share * 0.8, 8);
});
const haze: Smoke = ["#f3ecf4", "#b3a3bf"];

export interface Storey {
    centre: number;
    width: number;
    top: number;
    level: number;
}
export const keepTowers = (context: Paint, looks: readonly string[], bases: readonly number[]): boolean => keepToys(context, [...looks.flatMap((colour) => [wall(colour, true), wall(colour, false)]), strip(true), strip(false), ...bases.map(lobby), trolley, hook], 1, true);
export const drawFloors = (context: Paint, storeys: readonly Storey[], colour: string, isLit: boolean): boolean => {
    const [own, panes] = [stillOf(context, wall(colour, isLit).key), stillOf(context, strip(isLit).key)];
    if (!own || !panes || !isKept(own) || !isKept(panes)) return false;
    const dense = own.wide / (wallWide + 8);
    for (const { centre, width, top, level } of storeys) {
        const half = width / 2;
        const slice = (from: number, long: number, x: number) => context.drawImage(own.sheet, own.left + from * dense, own.top, long * dense, own.tall, x, top + storeyHigh / 2 - 28, long, 48);
        slice(2, half + 2.5, centre - half - 2);
        slice(4 + wallWide - half, half + 2, centre);
        const count = Math.floor((width - 6) / pitch);
        if (count > 0) context.drawImage(panes.sheet, panes.left + (2 + ((level * 4) % 7) * pitch) * panes.dense, panes.top, count * pitch * panes.dense, panes.tall, centre - (count * pitch) / 2, top + 4.5, count * pitch, 26);
    }
    return true;
};
export const drawFooting = (context: Paint, centre: number, wide: number, tall: number): void => dusk.cast(context, centre, deckFrom, wide, Math.min(tall, 300), { ground: deckHigh, strength: 0.6 });
export const drawLobby = (context: Paint, centre: number, top: number, wide: number): boolean => showToy(context, lobby(wide), centre, top + storeyHigh / 2);
export const drawCarrier = (context: Paint, pivot: number, x: number, hookY: number): boolean => showToy(context, trolley, pivot, jibEnd + 2) && showToy(context, hook, x, hookY);
export const drawSettling = (context: Paint, kind: number, x: number, y: number, size: number, share: number): void => {
    const before = context.globalAlpha;
    context.globalAlpha = before * share;
    drawPuff(context, haze, kind, x, y, 60 * size);
    context.globalAlpha = before;
};
export const drawHaze = (context: Paint, x: number, y: number, size: number, share: number): void => {
    const before = context.globalAlpha;
    context.globalAlpha = before * share;
    drawBank(context, haze, Math.round(size * 20), x, y, 110 * size, 48 * size);
    context.globalAlpha = before;
};

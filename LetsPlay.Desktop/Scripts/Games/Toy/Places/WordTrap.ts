import { shade } from "../../Scenery.ts";
import { drawGlow, drawStill, ease } from "../../Theme.ts";
import { clay, gloss, sides } from "../Clay.ts";
import { guest, handOf, headOf, type Look, person } from "../Folk.ts";
import type { Place } from "../Front.ts";
import { Front, flatToy, showToy, standing } from "../Front.ts";
import * as indoors from "../Indoors.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { brass, luck, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import { ballChair, boomTower, bulbSign, curlers, giantScreen, glitterWall, headset, layBoomArm, quizCarafe, quizDesk, starburst, tiedCurtain, turntable, tvCamera, vanity, veiledCar } from "../Studio.ts";
import type { Wanted } from "../Toys.ts";
import { inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;

const floor = -42;
const studio = new Front({ foot: 900, horizon: 679, deep: 1800, tall: 1180, sky: "room", seed: 11, mood: { lamp: [-0.44, 0.6, 0.67], tint: [1, 0.92, 0.82], dome: [0.3, 0.34, 0.42], front: 1.4, exposure: 1.1, contrast: 1.1, richness: 1.08, pool: [960, -500, 1700, 0.36] } });
const lit: Partial<Mood> = { ...studio.mood, tint: [1.18, 1.05, 0.9] };
const backlit: Partial<Mood> = { ...studio.mood, lamp: [-0.3, -0.72, 0.62], tint: [0.95, 0.8, 0.62], dome: [0.2, 0.22, 0.3] };

const round = { y: -640, wide: 1010, deep: 844 };
const ringOf = (out: number): Flat[] =>
    Array.from({ length: 112 }, (_, step) => {
        const [cos, sin] = [Math.cos((step / 112) * whole), Math.sin((step / 112) * whole)];
        const far = 1 / Math.cbrt((Math.abs(cos) / (round.wide + out)) ** 3 + (Math.abs(sin) / (round.deep + out)) ** 3);
        return [960 + cos * far, round.y + sin * far];
    });
const isOver = (x: number, y: number, out: number): boolean => (Math.abs(x - 960) / (round.wide + out)) ** 3 + (Math.abs(y - round.y) / (round.deep + out)) ** 3 < 1;

const steel: Skin = { kind: "metal", colour: "#8f989c" };
const black = clay("#2b2c33");
const walnut = clay("#5d4335");
const velvet: Skin = { kind: "cloth", colour: "#a8262d" };
const rope: Skin = { kind: "cloth", colour: "#d99f3c" };

const layShell = (place: Place): void => {
    const { toys, random } = place;
    const { loose } = toys;
    loose.box(clay("#4b5a60"), 960, -520, -62, 4600, 2800, 20, 0);
    loose.box(clay("#30535a"), 960, -1840, -60, 4000, 60, 1300, 0);
    place.flat(() => {
        for (const from of [-34, 1630]) for (let column = 0; column < 4; column++) for (let row = 0; row < 7; row++) loose.box(clay(["#40707a", "#386570", "#497d86"][Math.floor(luck(column * 3 + row, from) * 3) % 3]), from + 44 + column * 90, 96 + row * 90, 0, 82, 82, 11 + 5 * luck(row, column), 9);
    }, 1800);
    place.flat(() => {
        glitterWall(loose, [200, -30, 1520, 740], ["#274a55", "#4c98a0"]);
        for (let fleck = 0; fleck < 260; fleck++) {
            const [side, row, size] = [random() - 0.5, 76 + 480 * random() ** 1.4, 1 + 1.9 * random() ** 3];
            const px = 960 + Math.sign(side) * (row < 205 ? 250 + 480 * Math.abs(side) : 435 + 300 * Math.abs(side));
            loose.ball({ kind: "glow", colour: ["#bfe9e6", "#ffe6a8", "#7fd0cf"][fleck % 3], glow: 0.5 }, px, row, 7, size, size, 1);
        }
    }, 1500);
    for (const [variant, px, row, size] of [[0, 424, 250, 1.1], [1, 532, 170, 0.8], [2, 372, 392, 0.86], [2, 1386, 168, 0.84], [0, 1492, 268, 1.05], [1, 1398, 420, 0.8]] as const) place.put(starburst(variant), px, row, { size, turn: 0 }, place.on(px, row, 1486));
    for (const [out, low, tone] of [[92, floor, "#4a3832"], [46, floor + 14, "#5e463b"], [0, floor + 28, "#8a6a50"]] as const) loose.slab(clay(tone), [ringOf(out)], low, 14, 4);
    for (const [out, tone] of [[-34, "#6d503f"], [-170, "#a07e5e"]] as const) loose.slab(clay(tone), [ringOf(out), ringOf(out - 26)], -1, 1.6, 0.4);
    toys.rises.push((x, y) => (isOver(x, y, 0) ? 0 : isOver(x, y, 46) ? -14 : isOver(x, y, 92) ? -28 : floor));
    for (let lamp = 0; lamp < 27; lamp++) {
        const turn = Math.PI * (0.13 + 0.74 * (lamp / 26));
        const far = 1 / Math.cbrt((Math.abs(Math.cos(turn)) / (round.wide + 24)) ** 3 + (Math.sin(turn) / (round.deep + 24)) ** 3);
        loose.lathe(brass, 960 + Math.cos(turn) * far, round.y + Math.sin(turn) * far, -14, eased([[0, 0], [8, 0], [7, 4], [0, 4]], 1), 14);
        loose.ball({ kind: "glow", colour: "#ffc05a", glow: 0.26 }, 960 + Math.cos(turn) * far, round.y + Math.sin(turn) * far, -9, 5.4, 5.4, 5);
    }
};

const layCurtains = (place: Place): void => {
    const { loose } = place.toys;
    place.flat(() => {
        loose.tube(brass, [[190, 58, 20], [960, 58, 20], [1730, 58, 20]], 5, 9);
        tiedCurtain(loose, [velvet, rope], [212, 52, 786], [[512, 52], [486, 190], [398, 390], [304, 548], [326, 640], [356, 790]], 10, 548);
        tiedCurtain(loose, [velvet, rope], [1712, 52, 786], [[1400, 52], [1436, 200], [1528, 388], [1626, 566], [1606, 650], [1566, 790]], 11, 566);
    }, 1000);
    for (let part = 0; part < 12; part++) place.put(indoors.truss(), -70 + part * 172, 66, { size: 2.9 }, place.on(-70 + part * 172, 66, 500));
    for (const [px, turn, size] of [[96, -0.7, 2.7], [236, -0.5, 3], [420, -0.25, 2.8], [1300, 0.2, 2.8], [1476, 0.4, 3], [1700, 0.6, 2.7], [1838, 0.8, 2.9]] as const) place.put(indoors.spotlight(0), px, 60 + 38 * size, { size, turn }, place.on(px, 60 + 38 * size, 470));
};

const laySet = (place: Place): void => {
    for (const [mould, px, row, away] of [[giantScreen(), 960, 726, 96], [bulbSign(), 960, 328, 30], [quizDesk(), 960, 902, 0], [quizCarafe(), 1482, 716, 60]] as const) place.put(mould, px, row, {}, place.on(px, row, away));
};

const grip: NonNullable<Look["hands"]> = [[[9, -0.6, 18], [9.6, 4.6, 26]], [[9, -0.6, 18], [9.6, 4.6, 26]]];
const looks = {
    actress: { legs: "sit", arms: "reach", wears: "robe", shirt: "#cf7f93", head: "short", hair: "#77492d" },
    left: { hands: grip, shirt: "#b9853c", trousers: "#4b4a5a", head: "short", hair: "#4a3229", build: 2 },
    right: { hands: grip, shirt: "#7c9a94", trousers: "#5d4b41", head: "flat", hat: "#8a5a3c", hair: "#c5beb4" },
    boom: { arms: "steer", shirt: "#8a5046", trousers: "#4a4f5e", head: "short", hair: "#a55f3d", glasses: true },
} satisfies Record<string, Look>;

const crew = [
    { px: 226, row: 1030, size: 1.04, turn: -0.84, tint: "#3f8086", look: looks.left },
    { px: 1766, row: 1060, size: 0.98, turn: Math.PI + 1.02, tint: "#b0523a", look: looks.right },
] as const;
const layCrew = (place: Place): void => {
    const { toys } = place;
    for (const { px, row, size, turn, tint, look } of crew) {
        const { x, y, z, grown } = place.put(tvCamera(), px, row, { size, turn, tint });
        const own = placed(moved(x - Math.cos(turn) * 172 * size * grown, y - Math.sin(turn) * 172 * size * grown, z), sized(5.4 * size * grown), spun(turn - Math.PI / 2), spun(-0.2, 0));
        toys.copy(person(look), own);
        toys.copy(headset(), placed(own, moved(...headOf(look))));
        const cable = Array.from({ length: 22 }, (_, step): Vec => [x + Math.cos(turn) * step * 9 - 40 + step * (px < 960 ? 26 : -26), y + 60 + 34 * Math.sin(step * 0.5 + px) + step * 3, floor + 4]);
        toys.loose.tube(black, cable, 4.4, 7);
    }
};

const tower = { px: 1866, row: 738 };
const laySides = (place: Place): void => {
    const { toys } = place;
    const table = place.put(vanity(), 112, 752, { size: 1.42, turn: 0.18 });
    toys.light([table.x + 20, table.y + 130, table.z + 150], 420, "#ffd08a", 0.95);
    const sat = place.at(150, 796);
    const own = placed(moved(sat.x, sat.y, sat.z + 17 * 3.5 * sat.grown), sized(3.5 * sat.grown), spun(2.66));
    place.put(indoors.stool(0), 150, 796, { size: 3 }, sat);
    toys.copy(person(looks.actress), own);
    toys.copy(curlers(), placed(own, moved(...headOf(looks.actress))));
    place.put(indoors.clock(0), 92, 330, { size: 2.6 }, place.on(92, 330, 1780));
    place.put(indoors.spotlight(1), 292, 842, { size: 2.5, turn: -0.6 });
    const plate = place.put(turntable(), 1690, 778, {});
    place.put(veiledCar(), 1690, 778, { size: 1.02, turn: 0.16, tint: "#d9bb82", other: "#b8322f", z: 9 }, plate);
    toys.light([plate.x - 60, plate.y + 240, plate.z + 460], 700, "#ffdca8", 0.8);
    const { x, y, z, grown } = place.put(boomTower(), tower.px, tower.row, {});
    const stands = placed(moved(x, y, z), sized(grown), moved(14, -4, 184), sized(3.5), spun(1.15));
    toys.copy(person(looks.boom), stands);
    toys.copy(headset(), placed(stands, moved(...headOf(looks.boom))));
};

const chairAt: Flat = [456, 724];
const layStudio = (place: Place): void => {
    const { toys } = place;
    toys.lowest = floor;
    toys.floor = -60;
    layShell(place);
    layCurtains(place);
    laySet(place);
    const chair = place.put(ballChair(), ...chairAt, { size: 1.2, turn: 0.12, tint: "#d9702f" });
    toys.light([chair.x + 40, chair.y + 200, chair.z + 320], 460, "#ffdcaa", 0.8);
    toys.light([960, 420, 900], 1500, "#ffd7a0", 0.5);
    for (const [px, row, away, power] of [[300, 300, 700, 0.55], [1620, 300, 700, 0.55], [430, 330, 1300, 0.6], [1490, 330, 1300, 0.6]] as const) { const { x, y, z } = place.on(px, row, away); toys.light([x, y, z], 620, "#ffdba6", power); }
    laySides(place);
    layCrew(place);
};

export const drawStudio = (context: Paint): boolean => studio.layer(context, "wordTrap", "studio", layStudio);

const suit: Look = { legs: "sit", wears: "trousers", shirt: "#ead9b8", trousers: "#3b3742", shoes: "#2b2c33", head: "short", hair: "#33292b", beard: "moustache" };
const host = (pose: number): Wanted => {
    const look: Look = { ...suit, arms: (["lap", "lap", "wave", "cheer"] as const)[pose], hands: pose === 1 ? [[[7.7, 2.6, 8.4], [3.6, 7.9, 6.6]], [[9.4, 3, 10.8], [9.8, 6.2, 15.4]]] : undefined, up: [0, 0.03, 0.06, 0.16][pose] };
    return { key: `wordTrap host ${pose}`, box: [150, 200, 34], floats: true, build: standing((toys) => {
        toys.put(person(look), 0, 0, { size: 3.45, z: 0, turn: 0.34 });
        const [x, y, z] = handOf(look, 1);
        toys.loose.within(placed(sized(3.45), spun(0.34)), () => {
            for (const side of sides) toys.loose.ball(gloss("#b03a32"), side * 1.8, 5, 14.6, 1.7, 0.9, 1.3);
            toys.loose.tube(black, [[x, y + 0.6, z - 2], [x, y + 2, z + 3.4]], 0.6, 7);
            toys.loose.ball(steel, x, y + 2.2, z + 4.2, 1.5);
        });
    }, 0.12) };
};
const gown: Look = { wears: "dress", shirt: "#2f9a98", shoes: "#d9a23c", head: "bun", hair: "#d3ad6a", skin: "#ecb98f" };
const points = [0, 1, 2].map((step): readonly [Vec, Vec] => [[8.6, 2, 21.4 + step * 0.8], [15.6 - step * 0.2, 3.4 - step * 0.2, 23.6 + step * 2.2]]);
const lady = (pose: number): Wanted => ({ key: `wordTrap lady ${pose}`, box: [130, 210, 86], floats: true, build: standing((toys) => {
    toys.put(person(points[pose] ? { ...gown, hands: [points[pose], [[11.2, -0.8, 18.6], [6.8, 2, 14]]] } : { ...gown, arms: "cheer", up: 0.12 }), 0, 0, { size: 3.5, z: 0, turn: -0.12 });
}, 0.12) });

const seated: readonly (readonly [head: NonNullable<Look["head"]>, shirt: string, hair: string, hat?: string])[] = [
    ["bun", "#a34f57", "#77492d"], ["short", "#5f7489", "#33292b"], ["bob", "#c08a4a", "#d3ad6a"], ["bowler", "#5b5866", "#4a3229", "#3d3a44"], ["curls", "#6f8a72", "#a55f3d"],
    ["bald", "#7d6a5a", "#c5beb4"], ["bun", "#4f8087", "#33292b"], ["long", "#b5684c", "#a55f3d"], ["flat", "#6a5f7a", "#4a3229", "#7d6a55"], ["bob", "#8c4a5c", "#4a3229"],
    ["short", "#a88a5e", "#77492d"], ["scarf", "#56708c", "#77492d", "#b8604a"], ["curls", "#7a5a72", "#c5beb4"], ["short", "#587a68", "#d3ad6a"], ["bun", "#b07a3c", "#a55f3d"], ["bald", "#6b7288", "#4a3229"],
];
const seatGap = 82;
const raised: readonly (readonly [Vec, Vec])[] = [[[8.2, 0.3, 18.4], [8.6, 1.8, 13.8]], [[9.4, 1.4, 17.6], [11, 3, 26]], [[9, 0.6, 25], [8, 1.4, 39]]];
const viewer = (seat: number, pose: number): Wanted => ({ key: `wordTrap viewer ${seat} ${pose}`, box: [140, 214, 124], floats: true, build: standing((toys) => {
    const [head, shirt, hair, hat] = seated[seat];
    const [chance, arm, half] = [luck(seat, 8), luck(seat, 5), Math.min(1, pose)];
    guest(toys, { arms: pose > 1 ? "cheer" : "rest", hands: [raised[arm < 0.3 ? half : pose], raised[arm > 0.7 ? half : pose]], head, shirt, hair, hat: hat ?? shirt, build: chance > 0.7 ? 2 : 1, skin: ["#f7d0ae", "#cf9364", "#ecb98f", "#734a33"][(seat * 3) % 4] }, 0, 0, { size: 5, turn: Math.PI + 0.5 * (luck(seat, 3) - 0.5), z: 6 * chance, cell: 1.8 });
}, 0.1) });
const chairs: Wanted = { key: "wordTrap chairs", box: [340, 112, 2], floats: true, build: standing(({ loose }) => {
    for (let seat = 0; seat < 4; seat++) loose.within(placed(moved((seat - 1.5) * seatGap, 34, -30), spun(-0.12, 0)), () => { loose.box({ kind: "felt", colour: "#6d2a30" }, 0, 0, 0, 74, 16, 74, 12); loose.box(walnut, 0, 0, -14, 78, 18, 22, 4); });
}, 0.1) };
const everybody = [chairs, ...seated.flatMap((_, seat) => [0, 1, 2].map((pose) => viewer(seat, pose)))];

const bulbs = [0, 1, 2].map((phase) => flatToy(`wordTrap bulbs ${phase}`, [960, 120], (mould) => {
    for (let bulb = 0; bulb < 25; bulb++) for (const row of [0, 1]) {
        const isLit = (bulb + row + phase) % 3 === 0;
        mould.ball(isLit ? { kind: "glow", colour: "#ff9e24", glow: 0.26 } : { kind: "glass", colour: "#7a5a30" }, -460 + (bulb * 920) / 24, row ? 44 : -44, 2, 4.6, 4.6, 4);
    }
}));
const arm = flatToy("wordTrap arm", [480, 380, 108, -138], layBoomArm);
const redLamp = flatToy("wordTrap red lamp", [40, 40], (mould) => mould.ball(gloss("#ff2a18"), 0, 0, 0, 9.4, 9.4, 8));
const lampAt = crew.map(({ px, row, size, turn }) => studio.seen(px, row, size, [Math.cos(turn) * 24, Math.sin(turn) * 24, 274], floor));

const cast = [0, 1, 2, 3].flatMap((pose) => [host(pose), lady(pose)]);
const talks = (at: number): number => [0, 1, 0, 0, 1, 1, 0, 0, 0][Math.floor(at) % 9];
const shows = (at: number): number => Number(Math.floor(at) % 5 === 3);
let cheeredAt = -Infinity;
export const stirStudio = (context: Paint, now: number, shown: number | null): void => {
    if (shown !== null) cheeredAt = now - shown;
    const since = now - cheeredAt;
    const joy = Math.max(0, Math.min(1, since / 200, (1700 - since) / 300));
    inMood(lit, () => {
        keepToys(context, [...cast, ...bulbs], 1, true);
        showToy(context, host(joy > 0.6 ? 3 : joy > 0.15 ? 2 : talks(now / 900) + talks(now / 900 + 0.1)), chairAt[0], 664 - 5 * joy * Math.abs(Math.sin(now / 150)), { turn: 0.02 * Math.sin(now / 700) });
        drawStill(context, "shadow wordTrap lady", [1816, 775, 130, 36], (still) => shade(still, 0, 0, 44, 10, 0, 0.5));
        showToy(context, lady(joy > 0.6 ? 3 : joy > 0.15 ? 2 : shows(now / 1700) + shows(now / 1700 + 0.06)), 1814, 774 - 9 * joy * Math.abs(Math.sin(now / 170)), { turn: 0.025 * Math.sin(now / 800) });
        showToy(context, bulbs[(3 - (Math.floor(now / 260) % 3)) % 3], 960, 269);
    });
    inMood(studio.mood, () => showToy(context, arm, tower.px - 40, 470, { turn: 0.022 * Math.sin(now / 1500) + 0.012 * Math.sin(now / 610) }));
    const [redX, redY] = lampAt[Math.floor(now / 5200) % 2];
    context.save();
    context.globalAlpha *= 0.55 + 0.1 * Math.sin(now / 240);
    drawStill(context, "halo wordTrap red", [redX, redY, 120, 120], (still) => drawGlow(still, 0, 0, 58, "#ff5a44"));
    context.restore();
    showToy(context, redLamp, redX, redY);
    inMood(backlit, () => {
        keepToys(context, everybody, 1, true);
        for (const seat of seated.keys()) {
            const chance = luck(seat, 8);
            const up = (chance > 0.36 ? 1 : 0.42) * Math.min(ease((since - 22 * seat) / 260), ease((1700 - since - 12 * seat) / 320));
            showToy(context, viewer(seat, up > 0.75 ? 2 : up > 0.3 ? 1 : 0), 960 + (seat - 7.5) * seatGap + 12 * (chance - 0.5), 1158 - (44 + 8 * Math.abs(Math.sin(now / 165 + seat * 1.1))) * up, { turn: 0.034 * up * Math.sin(now / 190 + seat * 1.7) + 0.012 * Math.sin(now / 1100 + seat * 2.3) });
        }
        for (const part of [-1.5, -0.5, 0.5, 1.5]) showToy(context, chairs, 960 + part * seatGap * 4, 1114);
    });
};

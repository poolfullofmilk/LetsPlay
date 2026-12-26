import type { Door, Kind } from "../../MiniGames/SafeCracker.ts";
import { mouse } from "../Beasts.ts";
import { framed } from "../EngineRoom.ts";
import type { Place } from "../Front.ts";
import { Front, flatToy, showToy, standing } from "../Front.ts";
import { books, clock, lamp } from "../Indoors.ts";
import { colourOf } from "../Isle.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { ringOf, softly } from "../Outdoors.ts";
import { brass, luck, whole } from "../Props.ts";
import type { Edge } from "../StrongRoom.ts";
import { bent, burrow, caveHelmet, cog, coursed, goldBar, hound, houndHead, houndTail, leaned, lockers, rubble, stacked, strapHinge, wurst } from "../StrongRoom.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, inMood } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;

const away = 230;
const middle = { x: 960, y: 546 };
const front = new Front({ foot: 962, horizon: 920, sky: "room", deep: away, tall: 1010, seed: 9, mood: { lamp: [-0.5, 0.62, 0.6], tint: [0.6, 0.52, 0.47], dome: [0.22, 0.26, 0.38], front: 1.3, exposure: 1.04, contrast: 1.12, richness: 1.06, pool: [960, -300, 2300, 0.2] } });

const sandstone = ["#8f7d66", "#85735d", "#9a886f", "#7d6c58", "#93836d"];
const pit = { x: 468, y: 232, wide: 88, high: 104 };
const pitEdge = (side: number, grown = 0): Edge => bent(pit.x, pit.y, pit.wide + grown, pit.high + grown, side, 26);
const arch = 472;
const ringRound = (reach: number, steps: number, from = 0, to = whole): Flat[] => ringOf(reach, 0, steps, from, to).map(([x, y]): Flat => [middle.x + x, middle.y + y]);
const masonry = (mould: Mould): void => {
    const mouth = [1, -1].flatMap((side) => {
        const rows = Array.from({ length: 16 }, (_, step) => pit.y - side * (pit.high + 12) * Math.cos((step / 16) * Math.PI));
        return rows.map((row): Flat => [pitEdge(side, 14)(row), row]);
    });
    mould.slab({ kind: "stone", colour: "#3d332b" }, [[[-80, -60], [2000, -60], [2000, 936], [-80, 936]], ringRound(362, 72).slice(1), mouth], -58, 36, 0);
    let bottom = 922;
    for (const [course, high] of [88, 96, 84, 102, 92, 96, 86, 100, 94, 96].entries()) {
        const top = bottom - high;
        const isBroken = top < pit.y + pit.high && bottom > pit.y - pit.high;
        const [left, right]: Edge[] = [bent(middle.x, middle.y, arch, arch, -1), bent(middle.x, middle.y, arch, arch, 1)];
        if (isBroken) {
            coursed(mould, sandstone, top, bottom, () => -40, pitEdge(-1), course * 3 + 1);
            coursed(mould, sandstone, top, bottom, pitEdge(1), left, course * 3 + 2);
        } else coursed(mould, sandstone, top, bottom, () => -40, left, course * 3 + 1);
        coursed(mould, sandstone, top, bottom, right, () => 1960, course * 3 + 40);
        bottom = top;
    }
    for (let wedge = 0; wedge < 22; wedge++) {
        const [from, to] = [wedge - 0.5, wedge + 0.5].map((step) => (step / 22) * whole - Math.PI / 2);
        mould.slab({ kind: "stone", colour: ["#a8967a", "#9f8d72", "#b09e82"][(wedge * 2) % 3] }, [softly([...ringRound(arch - 2, 6, from + 0.006, to - 0.006), ...ringRound(354, 5, to - 0.007, from + 0.007)], 6)], -40, 54 + luck(wedge, 2) * 5, 8);
    }
};
const steelBody: Skin = { kind: "painted", colour: "#3f525a" };
const boxLeft = [62, 1612] as const;
const boxRow = (row: number): number => 168 + row * 146;
const lockerKinds = [[0, 2, 1, 3, 0], [1, 0, 3, 1, 2]];
const lockerTones = ["#6d8088", "#637780", "#758890"];
const cabinets = (place: Place): void => {
    const { loose } = place.toys;
    for (const [side, left] of boxLeft.entries()) {
        const x = left + 123;
        place.flat(() => {
            loose.box(steelBody, x, 556, -228, 284, 820, 220, 9);
            loose.box({ kind: "painted", colour: "#34454c" }, x, 146, -232, 304, 20, 246, 7);
            loose.box({ kind: "painted", colour: "#34454c" }, x, 936, -232, 300, 56, 246, 8);
            loose.box(brass, x, 906, -20, 292, 5, 32, 2);
            loose.box(brass, x, 158, -20, 296, 4, 35, 2);
            for (let row = 0; row < 5; row++) loose.box({ kind: "painted", colour: "#2b3a40" }, x, boxRow(row) + 62, -20, 254, 132, 13, 5);
        });
        for (let row = 0; row < 5; row++) place.put(lockers(lockerKinds[side][row]), x, boxRow(row) + 62, { tint: lockerTones[(row + side) % 3] }, place.on(x, boxRow(row) + 62, 0));
    }
};

const barrel = (mould: Mould): void => {
    const { x, y } = middle;
    mould.lathe({ kind: "metal", colour: "#8d8574" }, x, y, 0, eased([[410, -226], [410, 0], [400, 8], [354, 8], [347, 0], [347, -34]], [0, 5, 4, 4, 5, 0]), 120);
    mould.lathe({ kind: "painted", colour: "#6b4d33" }, x, y, 0, [[347, -34, -1, 0], [347, -590, -1, 0]], 90);
    mould.lathe({ kind: "painted", colour: "#4e3727" }, x, y, 0, [[347, -590, 0, 1], [0, -590, 0, 1]], 90);
    for (const deep of [-60, -230, -410]) mould.lathe(brass, x, y, deep, eased([[349, 14], [338, 14], [338, 0], [349, 0]], [0, 4, 4, 0]).map(([reach, up, out, high]) => [reach, up, out, high] as const), 90);
    mould.box({ kind: "painted", colour: "#3b2a20" }, x, y + 236, -580, 600, 50, 566, 6);
};

const lanterns = [[368, 1000], [1604, 1004]] as const;
const helmetAt = [1424, 852] as const;
const layRoom = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    place.flat(() => { masonry(loose); burrow(loose, pit, pitEdge); }, away);
    place.tiles({ kind: "stone", colour: "#6f6860" }, ["#6f6860", "#665f58", "#79726a", "#6a655e"], [-60, 921, 1980, 1140], [212, 164], { high: 3 });
    cabinets(place);
    place.flat(() => {
        const plaque = framed(848, 88, 1072, 136, 14);
        loose.slab({ kind: "painted", colour: "#2b2f33" }, [plaque], -16, 14, 4);
        loose.tube(brass, [...plaque, ...plaque.slice(0, 2)].map(([x, y]): Vec => [x, y, -4]), 2.8, 8);
    }, away - 38);
    place.flat(() => barrel(loose));
    place.flat(() => {
        loose.lathe({ kind: "felt", colour: "#a8834f" }, 1000, 528, 0, [[146, 5, 0, 1], [0, 5, 0, 1]], 60);
        loose.lathe(brass, 1000, 528, 0, eased([[158, 0], [158, 10], [146, 10], [146, 0]], [0, 4, 4, 0]), 80);
    }, 588);

    const shelf = place.on(960, middle.y + 212, 0);
    for (const [row, counts] of [[-90, [8, 7]], [-200, [8, 7, 6]], [-310, [7, 6, 5]]] as const) stacked(toys, 960, row, shelf.z, counts, 1.2, 20 - row);

    const [low, high, heap] = [place.at(424, 950), place.on(464, 270, away - 14), place.at(452, 938)];
    leaned(loose, [low.x, low.y, low.z], [high.x, high.y, high.z], 34, 12);
    rubble(loose, heap.x, heap.y - 24, sandstone, 31);

    const pile = place.at(1430, 980);
    stacked(toys, pile.x, pile.y - 60, 0, [5, 4, 3, 2], 1, 3);
    stacked(toys, pile.x + 34, pile.y - 168, 0, [6, 5, 4], 1, 50);
    toys.copy(caveHelmet(), placed(moved(pile.x - 4, pile.y - 56, 97), spun(Math.PI - 0.42), spun(-0.1, 1), sized(1.75)), "#e8b32e");
    const lost = place.at(1236, 1000);
    toys.copy(goldBar(), placed(moved(lost.x, lost.y, 0), spun(0.86)), "#ffcb58");

    for (const [index, [px, row]] of lanterns.entries()) {
        const spot = place.put(lamp(3, false), px, row, { size: 3.1, tint: ["#a5402f", "#3d6a5c"][index] });
        toys.light([spot.x + (index ? -30 : 30), spot.y - 40, 74], 760, "#ffae5c", 2.1);
    }
    const shone = place.on(helmetAt[0] - 60, helmetAt[1], -40);
    toys.light([shone.x, shone.y, shone.z], 700, "#ffd9a0", 1.5);
    const cave = place.on(pit.x + 16, pit.y + 30, away + 190);
    toys.light([cave.x, cave.y, cave.z], 420, "#ffbe82", 2);
    const hoard = place.on(960, 470, 190);
    toys.light([hoard.x, hoard.y, hoard.z], 720, "#ffcf82", 2);

    place.put(clock(0, 180), 1470, 214, { size: 4, tint: "#7a5238" }, place.on(1470, 262, away));
    for (const [variant, px, size] of [[1, 150, 2.1], [0, 250, 2.2], [4, 1690, 2.2], [1, 1790, 2.1]] as const) place.put(books(variant), px, 136, { size, tint: "#7a5238" }, place.on(px, 136, 70));
};
export const roomLayer = (context: Paint): boolean => front.layer(context, "safeCracker", "room", layRoom);

const shadow: Skin = { kind: "shadow", colour: "#ffffff" };
const bare = ["plain", "turning", "rings", "any", "dark"];
const skinOf = (colour: string, kind: Kind): Skin => ({ kind: bare.includes(kind) ? "metal" : "enamel", colour });
const deeper = (colour: string, share: number): string => `#${colourOf(colour).map((part) => Math.round(part * (1 - share) * 255).toString(16).padStart(2, "0")).join("")}`;
const stud = (mould: Mould, skin: Skin, turn: number, far: number, z: number, reach: number): void => mould.lathe(skin, Math.cos(turn) * far, Math.sin(turn) * far, z, eased([[0, 0], [reach, 0], [reach * 0.86, reach * 0.6], [0, reach * 0.9]], [0, reach * 0.16, reach * 0.5, 0]), 14);

export const ringToy = (context: Paint, { frame }: Door, kind: Kind): boolean => showToy(context, flatToy(`safe ring ${kind}`, [900, 900], (mould) => {
    const skin = skinOf(frame, kind);
    mould.lathe({ kind: "painted", colour: deeper(frame, 0.62) }, 0, 0, -44, eased([[414, 0], [414, 30], [406, 38], [350, 38], [347, 34], [347, 0]], [0, 5, 4, 2, 2, 0]), 120);
    mould.lathe(skin, 0, 0, -10, eased([[411, 0], [411, 18], [402, 28], [370, 28], [362, 18], [362, 0]], [0, 5, 6, 6, 5, 0]), 120);
    mould.lathe(skin, 0, 0, -10, eased([[358, 0], [358, 10], [354, 13], [350, 13], [347, 8], [347, 0]], [0, 3, 2, 2, 3, 0]), 120);
    for (let rivet = 0; rivet < 24; rivet++) {
        const turn = (rivet * Math.PI) / 12 + 0.13;
        if (Math.abs(Math.sin(turn)) < 0.8 && Math.cos(turn) > 0) continue;
        stud(mould, { ...skin, colour: deeper(frame, 0.12) }, turn, 386, 17, 9.4);
    }
}), middle.x, middle.y);
export const doorToy = (context: Paint, { steel, frame }: Door, kind: Kind): boolean => showToy(context, flatToy(`safe door ${kind}`, [712, 712], (mould) => {
    const skin = skinOf(steel, kind);
    mould.lathe(skin, 0, 0, -30, eased([[344, 0], [344, 30], [335, 42], [320, 42], [313, 36], [313, 10]], [0, 6, 5, 4, 3, 0]), 120);
    for (let rivet = 0; rivet < 20; rivet++) stud(mould, { ...skin, colour: deeper(steel, 0.1) }, rivet * 0.31416 + 0.157, 327.6, 11, 6.4);
    mould.lathe(skinOf(frame, kind), 0, 0, -12, eased([[313, 0], [313, 16], [305, 16], [303, 0]], [0, 3, 3, 0]), 120);
    mould.lathe({ kind: "painted", colour: "#1b232c" }, 0, 0, -8, [[305, 0, 0, 1], [0, 0, 0, 1]], 96);
}), middle.x, middle.y);
export const bandsToy = (context: Paint, on: number): boolean => {
    const banded = (lit: number): Wanted => flatToy(`safe bands ${lit}`, [612, 612], (mould) => {
        for (const [band, reach] of [163, 217, 271].entries()) {
            const isOn = band === lit;
            mould.lathe({ kind: "painted", colour: isOn ? "#5f7090" : "#333d4c" }, 0, 0, -8, eased([[reach + 24, 0], [reach + 24, 12], [reach - 24, 12], [reach - 24, 0]], [0, 4, 4, 0]), 96);
            for (let mark = 0; mark < 20; mark++) mould.lathe({ kind: "clay", colour: isOn ? "#d9dbe0" : "#7f8895" }, Math.sin(mark * 0.31416) * reach, -Math.cos(mark * 0.31416) * reach, 4, eased([[0, 0], [mark % 5 ? 3.2 : 6.2, 0], [mark % 5 ? 2.8 : 5.6, 2.2], [0, 2.8]], [0, 0.4, 1, 0]), 14);
        }
    });
    return showToy(context, banded(on), middle.x, middle.y, { others: () => [-1, 0, 1, 2].map(banded) });
};

const knobbed = ({ knob, spokes }: Door, kind: Kind, step: number, steps: number): Wanted => flatToy(`safe knob ${kind} ${step}`, [500, 500], (mould) => {
    const skin = skinOf(deeper(knob, bare.includes(kind) ? 0.14 : 0.24), kind);
    const beat = whole / (spokes || 36);
    mould.lathe(shadow, 0, 0, -8, [[248, 0, 0, 1], [0, 0, 0, 1]], 60);
    mould.within(spun((step / steps) * beat), () => {
        if (spokes) {
            for (let spoke = 0; spoke < spokes; spoke++) {
                const [x, y] = [Math.sin(spoke * beat), -Math.cos(spoke * beat)];
                mould.tube(skin, [[x * 96, y * 96, 22], [x * 188, y * 188, 22]], 12.5, 16);
                mould.ball(skin, x * 190, y * 190, 23, 21, 21, 20);
            }
            mould.tube(skin, ringOf(190, 21, 96), 14.5, 18);
        } else {
            mould.slab(skin, [Array.from({ length: 324 }, (_, place): Flat => {
                const turn = (place / 324) * whole;
                const reach = 209 + 4.6 * Math.tanh(2.6 * Math.cos(turn * 36));
                return [Math.sin(turn) * reach, -Math.cos(turn) * reach];
            })], -8, 34, 6);
            mould.lathe(skin, 0, 0, 20, eased([[194, 0], [190, 9], [172, 13], [158, 7], [120, 7], [120, 0]], [0, 4, 6, 4, 0, 0]), 120);
        }
    });
});
export const knobToy = (context: Paint, door: Door, kind: Kind, turn: number): boolean => {
    const steps = door.spokes ? Math.ceil(48 / door.spokes) : 2;
    const beat = whole / (door.spokes || 36) / steps;
    const near = Math.round((turn * whole) / 100 / beat);
    return showToy(context, knobbed(door, kind, near % steps, steps), 0, 0, { turn: (turn * whole) / 100 - near * beat, others: () => Array.from({ length: steps }, (_, step) => knobbed(door, kind, step, steps)) });
};
export const arrowToy = (context: Paint, colour: string, turn: number): boolean => {
    context.save();
    context.rotate((turn * whole) / 100);
    const isDrawn = showToy(context, flatToy(`safe arrow ${colour}`, [56, 100], (mould) => {
        mould.slab({ kind: "glow", colour, glow: 0.1 }, [softly([[-16, -10], [0, -40], [16, -10]], [5, 4, 5])], 26, 12, 3.6);
        mould.box({ kind: "glow", colour, glow: 0.1 }, 0, 17, 34, 12, 44, 8, 3.6);
    }), 0, -197);
    context.restore();
    return isDrawn;
};

export const gaugeToy = (context: Paint, { frame }: Door, kind: Kind): boolean => showToy(context, flatToy(`safe gauge ${kind}`, [330, 330], (mould) => {
    mould.lathe(shadow, 0, 0, 20, [[164, 0, 0, 1], [0, 0, 0, 1]], 50);
    mould.lathe(skinOf(frame, kind), 0, 0, 10, eased([[137, 0], [137, 34], [131, 44], [126, 44], [123, 36], [123, 28]], [0, 5, 4, 3, 2, 0]), 96);
    mould.lathe({ kind: "painted", colour: "#161d26" }, 0, 0, 38, [[124, 0, 0, 1], [0, 0, 0, 1]], 64);
    const pale: Skin = { kind: "clay", colour: "#c9c4b8" };
    if (kind === "warm") {
        mould.slab(pale, [softly([[0, -101], [25, -101], [25, 40], [-25, 40], [-25, -101]], [0, 24, 0, 0, 24])], 38, 8, 3.4);
        mould.lathe(pale, 0, 58, 38, eased([[0, 0], [43, 0], [43, 9], [0, 9]], [0, 1, 3, 0]), 44);
        for (let mark = 0; mark < 5; mark++) mould.box(pale, mark % 2 ? 42 : 47, -78 + mark * 26, 38, mark % 2 ? 13 : 23, 4.6, 3, 1.4);
    } else for (let mark = -6; mark <= 6; mark++) mould.within(placed(moved(0, 34, 0), spun(mark * 0.19)), () => {
        const from = mark % 3 ? 98 : 90;
        mould.box(mark ? pale : { kind: "clay", colour: "#e9a92f" }, 0, -(from + 111) / 2, 38, mark % 3 ? 3.4 : 5.6, 111 - from, 2.6, 1.2);
    });
}), middle.x, middle.y);
const pointed = flatToy("safe needle", [60, 160, 44], (mould) => {
    mould.lathe(shadow, 0, -34, 0, [[74, 0, 0, 1], [0, 0, 0, 1]], 40);
    mould.slab({ kind: "enamel", colour: "#d8453b" }, [softly([[-5.4, 18], [5.4, 18], [2.6, -104], [-2.6, -104]], [4, 4, 2, 2])], 5, 6, 2.4);
    mould.lathe(brass, 0, 0, 2, eased([[0, 0], [14, 0], [13, 9], [6, 14], [0, 15]], [0, 1, 3, 3, 0]), 28);
});
export const needleToy = (context: Paint, lean: number): boolean => showToy(context, pointed, middle.x, middle.y + 34, { turn: lean });

const at = (turn: number, far: number): Flat => [middle.x + Math.cos(turn) * far, middle.y + Math.sin(turn) * far];
const steelBar: Skin = { kind: "metal", colour: "#b4bcc4" };
export const boltToy = (context: Paint, { frame, steel }: Door, kind: Kind, turn: number, back: number): boolean => {
    const mark = Math.round(turn * 100);
    const turned = (name: string, box: number, shape: (mould: Mould) => void): Wanted => flatToy(`safe ${name} ${mark}`, [box, box], (mould) => mould.within(spun(turn), () => shape(mould)));
    showToy(context, turned(`keeper ${kind}`, 124, (mould) => {
        mould.box({ kind: "clay", colour: "#15181c" }, 0, 0, 14, 66, 48, 6, 4);
        for (const side of [-1, 1]) {
            mould.box(skinOf(deeper(frame, 0.2), kind), 0, side * 26, 10, 72, 13, 26, 5);
            for (const x of [-24, 24]) mould.ball({ kind: "metal", colour: "#c9c2b0" }, x, side * 26, 35, 3.6, 3.6, 2.4);
        }
    }), ...at(turn, 373));
    context.save();
    context.translate(middle.x, middle.y);
    context.rotate(turn);
    context.beginPath();
    context.rect(302, -44, 110, 88);
    context.clip();
    context.rotate(-turn);
    context.translate(-middle.x, -middle.y);
    const isDrawn = showToy(context, turned("bolt", 140, (mould) => {
        mould.box(shadow, 0, 0, 0, 108, 60, 1, 0);
        mould.tube(steelBar, [[-30, 0, 18], [30, 0, 18]], 18, 28);
        for (const x of [14, 28]) mould.within(placed(moved(x, 0, 18), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "metal", colour: "#6d767f" }, 0, 0, -2.6, eased([[17, 0], [19.4, 0], [19.4, 5.2], [17, 5.2]], [0, 1.4, 1.4, 0]), 30));
    }), ...at(turn, 349 - back * 58));
    context.restore();
    showToy(context, turned(`sleeve ${kind}`, 90, (mould) => {
        mould.box(shadow, 0, 0, 0, 60, 76, 1, 0);
        mould.box(skinOf(deeper(steel, 0.12), kind), 0, 0, 0, 28, 58, 40, 9);
        for (const side of [-1, 1]) mould.ball({ kind: "metal", colour: "#c9c2b0" }, 0, side * 19, 39, 3.6, 3.6, 2.4);
    }), ...at(turn, 316));
    return isDrawn;
};
export const bulbToy = (context: Paint, x: number, y: number, colour: string, isLit: boolean): boolean => showToy(context, flatToy(`safe bulb ${colour}`, [56, 56], (mould) => {
    mould.lathe(shadow, 0, 0, -2, [[27, 0, 0, 1], [0, 0, 0, 1]], 30);
    mould.lathe({ kind: "metal", colour: "#5b5348" }, 0, 0, 0, eased([[18, 0], [18, 6], [14, 9], [11.6, 6]], [0, 2.4, 2, 0]), 30);
    mould.ball(isLit ? { kind: "glow", colour, glow: 0.14 } : { kind: "enamel", colour }, 0, 0, 3, 12.4, 12.4, 9);
}), x, y);
export const hingeToys = (context: Paint, { frame }: Door, kind: Kind): boolean => [-150, 150].map((down) => showToy(context, flatToy(`safe hinge ${kind}`, [160, 130], (mould) => {
    mould.lathe(shadow, 0, 0, 6, [[76, 0, 0, 1], [0, 0, 0, 1]], 40);
    strapHinge(mould, skinOf(deeper(frame, 0.34), kind));
}), 596, middle.y + down)).every(Boolean);

export const sideToys = (context: Paint, { steel }: Door, kind: Kind, wide: number): void => {
    for (let slice = 10; slice > 0; slice--) {
        const isGroove = slice % 4 === 3;
        context.save();
        context.translate((wide * slice) / 10, 0);
        const { key, box, build } = flatToy(`safe side ${kind} ${isGroove}`, [422, 712, 0, 145], (mould) => mould.within(spun(-1.765), () => mould.lathe(skinOf(deeper(steel, isGroove ? 0.62 : 0.3), kind), 0, 0, -30, eased([[isGroove ? 338 : 343, 0], [isGroove ? 338 : 343, 30], [330, 34], [0, 34]], [0, 4, 4, 0]), 62, 3.53)));
        drawToy(context, key, middle.x, middle.y, box, build, { finer: 0.5, floats: true, steady: true });
        context.restore();
    }
};

const dripsAt = Array.from({ length: 11 }, (_, place): readonly [x: number, top: number, kind: number] => {
    const drip = place - 5;
    const along = drip * 58 + (drip % 2) * 12;
    return [along, -Math.sqrt(388 ** 2 - along ** 2), (drip * 37 + 200) % 5];
});
const crustUp = 262;
const crusted = (mould: Mould, skin: Skin, rough: number): void => mould.tube(skin, Array.from({ length: 141 }, (_, step): Vec => {
    const turn = (step / 140 - 0.5) * 2.1;
    const reach = 401 - 12 * Math.cos(turn) ** 6 + rough * lumps(turn * 11, 2, 5);
    return [Math.sin(turn) * reach, -Math.cos(turn) * reach, 14];
}), (share) => (18 + rough * 0.8 * lumps(share * 21, 1, 9)) * (1 - Math.abs(share * 2 - 1) ** 6 * 0.8), 20);
export const dripToys = (context: Paint, isSlimy: boolean, now: number): boolean => {
    if (!isSlimy) return showToy(context, flatToy("safe frost", [860, 420], (mould) => mould.within(moved(0, crustUp, 0), () => {
        crusted(mould, { kind: "cotton", colour: "#b5d3e2" }, 15);
        for (const [x, top, long] of dripsAt) mould.tube({ kind: "enamel", colour: "#8cc3dd" }, [0, 0.35, 0.7, 1].map((share): Vec => [x, top - 14 + share * (58 + long * 11), 20]), (share) => 15.5 * (1 - share) ** 0.8 + 1.6, 14);
    })), middle.x, middle.y - crustUp);
    const slime: Skin = { kind: "enamel", colour: "#79b544" };
    const dripping = (long: number): Wanted => flatToy(`safe slime ${long}`, [64, 170, -60], (mould) => mould.tube(slime, [0, 0.4, 0.75, 1].map((share): Vec => [0, share * (62 + long * 11), 20]), (share) => 15 - 6 * Math.sin(share * 2.4) + 4 * share ** 4, 18));
    for (const [place, [x, top, long]] of dripsAt.entries()) showToy(context, dripping(long), middle.x + x, middle.y + top - 24 + Math.sin(now / 900 + place) * 9, { others: () => [0, 1, 2, 3, 4].map(dripping) });
    return showToy(context, flatToy("safe slime", [860, 420], (mould) => mould.within(moved(0, crustUp, 0), () => crusted(mould, slime, 10))), middle.x, middle.y - crustUp);
};
const cogged = (step: number): Wanted => flatToy(`safe gear ${step}`, [170, 170], (mould) => {
    mould.lathe(shadow, 0, 0, -4, [[82, 0, 0, 1], [0, 0, 0, 1]], 40);
    mould.within(spun((step / 6) * (whole / 10)), () => cog(mould));
});
export const gearToys = (context: Paint, now: number): boolean => ([[-330, 250, 62, 1], [-262, 330, 42, -1.5], [268, -316, 50, 1]] as const).map(([along, down, size, way]) => {
    const beat = whole / 60;
    const turn = (now / 1600) * way + 100 * whole;
    const near = Math.round(turn / beat);
    return showToy(context, cogged(near % 6), middle.x + along, middle.y + down, { size: size / 62, turn: turn - near * beat, others: () => Array.from({ length: 6 }, (_, step) => cogged(step)) });
}).every(Boolean);

export const plateToy = (context: Paint, place: number, x: number, y: number): boolean => showToy(context, flatToy(`safe plate ${place % 2}`, [276, 154], (mould) => {
    mould.box(shadow, 0, 0, -1, 270, 148, 1, 0);
    mould.slab({ kind: "painted", colour: "#7f949b" }, [softly([[-123, -62], [123, -62], [123, 62], [-123, 62]], 13)], 0, 12, 4);
    mould.slab({ kind: "painted", colour: "#8da1a7" }, [softly([[-110, -50], [110, -50], [110, 50], [-110, 50]], 9)], 10, 5, 3);
    const hinge = place % 2 ? 119 : -119;
    for (const row of [-36, 36]) mould.tube(brass, [[hinge, row - 9, 10], [hinge, row + 9, 10]], 5, 12);
    for (const [atX, atY] of [[-103, -43], [103, -43], [103, 43], [-103, 43]]) mould.lathe(brass, atX, atY, 14, eased([[0, 0], [4, 0], [3.4, 2.4], [0, 3]], [0, 0.4, 1, 0]), 14);
}), x + 123, y + 62);

const beats = 12;
const guard = (step: number): Wanted => ({ key: `safe guard ${step}`, floats: true, box: [330, 210, 78, 20], build: standing((toys) => {
    const { loose } = toys;
    const turn = (step / beats) * whole;
    const chew = Math.sin(turn);
    loose.within(sized(1.16), () => {
        loose.box(shadow, 20, 10, -1.5, 270, 130, 1, 0);
        loose.within(spun(0.78), () => {
            toys.copy(hound(), moved(0, 0, 0));
            toys.copy(houndHead(), placed(moved(21, 0, 87 - 1.2 * chew), spun(0.1, 2), spun(0.07 + 0.045 * chew, 1), spun(0.05 * chew, 0)));
            houndTail(loose, Math.sin(turn * 2));
        });
        wurst(loose, [[29, 33, 74 - chew * 2], [36, 37, 53 - chew * 3], [42, 42, 31 - chew * 2], [50, 46, 11], [71, 50, 6], [95, 42, 6], [119, 48, 6], [143, 40, 6]]);
    });
}, 0.12) });
const nibbler = (step: number): Wanted => ({ key: `safe mouse ${step}`, floats: true, box: [170, 60, 16, 16], build: standing((toys) => {
    const { loose } = toys;
    const bob = Math.abs(Math.sin((step / 6) * Math.PI));
    loose.box(shadow, 16, 0, -1, 150, 50, 1, 0);
    toys.copy(mouse(0), placed(moved(-28, 0, bob * 1.6), spun(Math.PI + 0.1), spun((step % 2 ? 0.05 : -0.05), 1), sized(0.95)));
    loose.tube({ kind: "cloth", colour: "#c9a878" }, [[-4, 0, 8 + bob], [18, 1, 4], [38, 0, 5]], 0.9, 5);
    loose.within(moved(56, 0, 0), () => loose.lathe({ kind: "metal", colour: "#e2a02c" }, 0, 0, 0, eased([[0, 0], [19, 0], [19, 6], [15, 6.4], [14, 5], [0, 5]], [0, 1.4, 1.4, 0.6, 0.6, 0]), 36));
}, 0.24) });
export const lifeToys = (context: Paint, now: number, dark: number, glow: (x: number, y: number, reach: number) => void): void => inMood(front.mood, () => {
    showToy(context, guard(Math.floor(now / 90) % beats), 566, 1000, { others: () => Array.from({ length: beats }, (_, step) => guard(step)) });
    for (let grain = 0; grain < 11; grain++) {
        const age = (now / (900 + luck(grain, 5) * 500) + luck(grain, 2)) % 1;
        const reach = 1.4 + luck(grain, 3) * 2.2;
        context.fillStyle = `rgba(178, 143, 104, ${(0.75 * (1 - age ** 3)).toFixed(2)})`;
        context.beginPath();
        context.arc(478 + luck(grain, 1) * 62 + age * 5, 330 + age * age * 590, reach, 0, whole);
        context.fill();
    }
    const walked = (now % 31000) / 25000;
    if (walked < 1) showToy(context, nibbler(Math.floor(now / 75) % 6), 2010 - walked * 2100, 1007, { others: () => Array.from({ length: 6 }, (_, step) => nibbler(step)) });
    if (dark < 1) {
        context.globalAlpha = 1 - dark;
        for (const [index, [x, y]] of lanterns.entries()) glow(x, y - 48, 128 + 9 * Math.sin(now / 170 + index * 2) + 7 * Math.sin(now / 97 + index));
        glow(helmetAt[0] - 34, helmetAt[1] + 6, 104 + 3 * Math.sin(now / 240));
        context.globalAlpha = 1;
    }
    if (!dark) return;
    context.fillStyle = `rgba(9, 10, 20, ${(dark * 0.62).toFixed(3)})`;
    context.fillRect(0, 0, 1920, 1080);
});

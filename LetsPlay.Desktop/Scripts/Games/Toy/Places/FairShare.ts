import type { Point } from "../../Contract.ts";
import type { Paint } from "../../Scenery.ts";
import { alpha, drawGlow } from "../../Theme.ts";
import { bakersPin, benchTop, breadPeel, brickOven, eggTray, flourSack, hensEgg, ovenMouth, pastry, risingBowl } from "../Bakery.ts";
import { mixed } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { clock, cup, loaf, pan } from "../Indoors.ts";
import type { Flat, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { softly } from "../Outdoors.ts";
import { every, luck, skin, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, drawToyLayer, inMood, keepToys } from "../Toys.ts";
import { lettered } from "../WestLand.ts";

type Print = OffscreenCanvasRenderingContext2D;
interface Coats {
    readonly crust: string;
    readonly edge: string;
    readonly top: string;
    readonly piped?: string;
}

const dawn: Partial<Mood> = { tint: [1.12, 0.96, 0.76], dome: [0.29, 0.3, 0.42], pool: [960, 500, 1080, 0.62], front: 2.6, contrast: 1.1, richness: 1.12 };
const oven = { x: 1712, y: 374 };

const layRoom = (toys: Diorama): void => {
    const { loose } = toys;
    benchTop(loose, 154, ["#ad8961", "#987450"]);
    loose.box(skin("clay", "#8c7262"), 960, -46, -10, 2300, 400, 98, 2);
    loose.box(skin("wood", "#76543a"), 960, 158, 0, 2300, 9, 17, 3);
    const print = toys.print(-1, 0.6);
    for (const [x, y, reach, share] of [[96, 690, 78, 0.2], [226, 640, 56, 0.16], [560, 900, 70, 0.2], [1376, 420, 52, 0.18], [1560, 830, 46, 0.2], [700, 950, 60, 0.12]]) {
        print.strokeStyle = alpha("#5b3820", share);
        print.lineWidth = 5;
        print.beginPath();
        print.ellipse(x, y, reach, reach, 0, 0.4, whole - 0.3);
        print.stroke();
    }
    for (const [x, y, wide, high, share] of [[380, 770, 300, 150, 0.34], [470, 540, 150, 90, 0.3], [1660, 720, 250, 260, 0.22]]) {
        print.save();
        print.translate(x, y);
        print.scale(wide, high);
        const dust = print.createRadialGradient(0, 0, 0.1, 0, 0, 1);
        dust.addColorStop(0, alpha("#efe2c8", share));
        dust.addColorStop(1, alpha("#efe2c8", 0));
        print.fillStyle = dust;
        print.fillRect(-1, -1, 2, 2);
        print.restore();
        print.fillStyle = alpha("#f6ecd6", 0.6);
        print.beginPath();
        for (let speck = 0; speck < 260; speck++) {
            const [turn, far, size] = [luck(speck, x) * whole, luck(speck, y) ** 0.8 * 1.1, 0.7 + 2 * luck(speck, wide) ** 3];
            print.moveTo(x + Math.cos(turn) * far * wide + size, y + Math.sin(turn) * far * high);
            print.arc(x + Math.cos(turn) * far * wide, y + Math.sin(turn) * far * high, size, 0, whole);
        }
        print.fill();
    }
    print.save();
    print.translate(1622, 762);
    print.rotate(-0.5);
    print.fillStyle = alpha("#f3e8d2", 0.4);
    for (const [x, y, wide, high, turn] of [[0, 0, 27, 24, 0], [-19, -44, 7, 20, -0.24], [-6, -52, 7.4, 23, -0.06], [8, -49, 7, 21, 0.1], [21, -39, 6.4, 17, 0.28], [-34, -10, 7, 18, -1]]) {
        print.beginPath();
        print.ellipse(x, y, wide, high, turn, 0, whole);
        print.fill();
    }
    print.restore();
};

const names = [["ANNA", 0, 3.3], ["OTTO", 5, 3.9], ["MIA", 3, 3.7], ["LEO", 1, 2.5], ["EVA", -1, 1]] as const;
const layNames = (toys: Diorama): void => {
    const { loose } = toys;
    toys.facing(282, 233, 53, () => {
        for (let board = 0; board < 5; board++) loose.box({ ...skin("wood", mixed("#a17a54", "#8d6545", luck(board, 6))), along: 1 }, (board - 2) * 99, 18, -8, 97.6, 172, 8, 1.4);
        loose.box(skin("wood", "#6f4a30"), 0, -87, -8, 512, 44, 13, 5);
        loose.box(skin("wood", "#6f4a30"), 0, 104, -8, 512, 16, 12, 5);
        for (const [place, [name, kind, size]] of names.entries()) {
            const x = (place - 2) * 99;
            loose.within(moved(0, 0, 6), () => lettered(loose, skin("clay", "#ead9b8"), name, x, -87, 17, 1.7));
            loose.tube(skin("metal", "#c69a4c"), [[x, -58, 0], [x, -52, 9], [x, -44, 11], [x, -41, 6]], 2, 7);
            if (kind < 0) continue;
            const [wide, low, y] = kind === 5 ? [16, -4, 20] : [3, -16, 26];
            for (const side of [-1, 1]) loose.tube(skin("clay", "#d8c39a"), [[x, -46, 9], [x + side * Math.max(6, wide * 0.6), -30, 11], [x + side * wide, low, 10]], 1.1, 5);
            toys.copy(loaf(kind), placed(moved(x, y, 3), sized(size), spun(Math.PI / 2 + 0.16 * (luck(place, 9) - 0.5))));
        }
    });
};

const layLeft = (toys: Diorama): void => {
    const { loose } = toys;
    toys.put(eggTray(0), 180, 452, { turn: -0.07, size: 0.94 });
    toys.put(flourSack(), 438, 506, { turn: 0.3, size: 0.94 });
    for (const [x, y, turn] of [[342, 578, 0.7], [374, 598, -1.9]]) loose.within(placed(moved(x, y, 12), spun(turn), spun(1.9, 1)), () => loose.lathe(skin("clay", "#e2d1b6"), 0, 0, 0, eased([[0, -19], [19, -6], [20, 12], [18.4, 12], [17, -4], [0, -16]], [0, 14, 1, 1, 12, 0]), 26));
    const dough = softly(every(26, (step): Flat => { const turn = (step / 26) * whole; const reach = 1 + 0.1 * Math.sin(turn * 3 + 1) + 0.06 * Math.sin(turn * 5); return [386 + Math.cos(turn) * 154 * reach, 756 + Math.sin(turn) * 90 * reach]; }), 12, true);
    const star = every(10, (tip): Flat => [322 + Math.sin((tip / 10) * whole + 0.3) * (tip % 2 ? 15 : 31), 798 - Math.cos((tip / 10) * whole + 0.3) * (tip % 2 ? 15 : 31)]);
    loose.slab(skin("clay", "#dac39c"), [dough, softly(star, 4, true)], 0, 7, 3, 2);
    toys.put(bakersPin(), 372, 738, { turn: -0.4, z: 7 });
    toys.put(risingBowl(), 172, 936, { turn: 0.35 });
    hensEgg(loose, 120, 610, 1);
};

const layRight = (toys: Diorama): void => {
    const { loose } = toys;
    toys.put(brickOven(), oven.x, oven.y);
    const z = ovenMouth.mantel * toys.squash;
    toys.put(clock(4, 300), oven.x - 214, oven.y + 6, { z, size: 2.6, tint: "#8f5a3a" });
    toys.put(pan(3), oven.x - 74, oven.y + 6, { z, size: 3, tint: "#b8683a", turn: 0.5 });
    toys.put(cup(8), oven.x + 44, oven.y + 6, { z, size: 3.4, tint: "#4f7390", turn: -0.4 });
    for (const [along, size] of [[128, 1.3], [186, 0.9]]) loose.within(placed(moved(oven.x + along, oven.y, z), sized(size, size, size * toys.squash)), () => loose.lathe(skin("metal", "#c07a48"), 0, 0, 0, eased([[0, 0], [27, 0], [30, 5], [25, 9], [23, 24], [17, 28], [15, 40], [6, 45], [0, 45]], [0, 1.4, 1.4, 1.4, 5, 4, 5, 4, 0]), 28));
    toys.put(loaf(3), oven.x - 52, oven.y - 34, { size: 3.6, z: 10 });
    toys.put(loaf(0), oven.x + 48, oven.y - 36, { size: 3.4, z: 10, turn: 0.4 });
    toys.light([oven.x, oven.y - 88, 60], 330, "#ff7a2a", 2.2);
    toys.light([oven.x, oven.y + 62, 90], 430, "#ff9246", 1.4);
    loose.within(placed(moved(1764, 552, 4), spun(-0.18)), () => toys.put(loaf(3), 0, -18, { size: 6.4, z: 9, turn: 0.5 }));
    toys.put(breadPeel(), 1764, 552, { z: 4, turn: -0.18 });
    loose.within(placed(moved(1458, 700), spun(-1.33)), () => {
        loose.slab(skin("cloth", "#cdbd9c"), [softly([[-292, -84], [292, -80], [296, 92], [-288, 88]], 6, true)], 0, 3, 1.4);
        for (const [edge, wide] of [[-268, 10], [-250, 5], [250, 5], [268, 10]]) loose.box(skin("cloth", "#5b7f98"), edge, 3, 2.4, wide, 164, 1.2, 0.4);
        for (let strand = 0; strand < 3; strand++) loose.tube(skin("clay", ["#b56d31", "#bb7536", "#ae652b"][strand]), every(85, (step): Vec => {
            const share = step / 84;
            const [turned, slim] = [share * 25 + strand * (whole / 3), Math.sin(Math.min(0.97, 0.05 + share * 0.9) * Math.PI) ** 0.5];
            return [(share - 0.5) * 516, Math.sin(turned) * 38 * slim, 38 + Math.sin(turned * 2) * 13 * slim];
        }), (share) => 31 * Math.sin(Math.min(0.95, 0.09 + share * 0.84) * Math.PI) ** 0.5, 18);
        for (let seed = 0; seed < 150; seed++) {
            const [along, across] = [(luck(seed, 1) - 0.5) * 440, (luck(seed, 2) - 0.5) * 96];
            loose.ball(skin("clay", "#ead7ac"), along, across, 74 - 18 * (across / 60) ** 2, 4, 2.4, 2.2);
        }
    });
};

const layPaper = ({ loose }: Diorama, { x: middleX, y: middleY }: Point): void => loose.within(placed(moved(middleX, middleY + 2), spun(0.035)), () => {
    const wave = (at: number, side: number) => 4 * Math.sin(at * 13 + side * 2.4);
    const crease = (place: number) => 1.6 * Math.exp(-((place / 3.4) ** 2));
    loose.sheet(skin("paper", "#ead6ab"), 121, 101, (across, down) => {
        const [x, y] = [(across - 0.5) * 712, (down - 0.5) * 592];
        const rim = Math.max(0, Math.max(Math.abs(across - 0.5), Math.abs(down - 0.5)) - 0.44) / 0.06;
        return [x + wave(down, Math.sign(x)) * Math.abs(across - 0.5) * 2, y + wave(across, Math.sign(y) + 1) * Math.abs(down - 0.5) * 2, 2.6 + crease(x + 124 + y * 0.03) - crease(x - 146 - y * 0.05) + crease(y + 128 - x * 0.03) + rim ** 2 * (2 + 1.4 * Math.sin(across * 11 + down * 7))];
    });
});

const jarToy = (step: number): Wanted => ({ key: `bakery jar ${step}`, box: [340, 320, 50], build: ({ loose }) => {
    const up = 62 + step * 8;
    loose.lathe(skin("enamel", "#cbb389"), 0, 0, 0, eased([[0, 0], [50, 0], [55, 14], [55, up - 6], [48, up + 6], [0, up + 10]], [0, 8, 8, 6, 16, 0]), 48);
    for (let bubble = 0; bubble < 15; bubble++) {
        const turn = 0.35 + ((bubble * 0.618) % 1) * 2.44;
        loose.ball(skin("enamel", "#b89b6e"), Math.cos(turn) * 53, Math.sin(turn) * 53, 12 + (((bubble * 23) % 61) / 61) * (up - 20), 4 + (bubble % 3) * 2, 3, 4 + (bubble % 3) * 2);
    }
    loose.box(skin("paper", "#e0d3ba"), 0, 55, 14, 62, 5, 30, 2);
    loose.within(placed(moved(0, 58, 29), spun(-Math.PI / 2, 0)), () => lettered(loose, skin("clay", "#4f7390"), "FRED", 0, 0, 13, 1.5));
    loose.within(placed(moved(-30, 0, up + 20), spun(-0.06 - step * 0.05, 1), moved(30, 0)), () => {
        loose.lathe(skin("clay", "#b5523f"), 0, 0, 0, eased([[0, 0], [54, 0], [57, 4], [54, 8], [0, 8]], [0, 2, 3, 2, 0]), 44);
        loose.lathe(skin("glass", "#a9c4c6"), 0, 0, 7, eased([[0, 0], [52, 0], [48, 10], [16, 13], [0, 13]], [0, 3, 5, 3, 0]), 44);
        loose.ball(skin("glass", "#a9c4c6"), 0, 0, 25, 13, 13, 9);
    });
} });
const jars = every(8, jarToy);

export const drawBakery = (context: Paint, middle: Point, now: number): boolean => {
    if (!drawToyLayer(context, "fairShare", "bakery", (toys) => {
        layRoom(toys);
        layNames(toys);
        layLeft(toys);
        layRight(toys);
        layPaper(toys, middle);
        toys.light([middle.x, middle.y - 20, 420], 760, "#ffd49a", 0.9);
    }, dawn)) return false;
    inMood(dawn, () => {
        keepToys(context, jars, 1, true);
        const swell = (now / 5200) % 1;
        const risen = 7 * (swell < 0.8 ? swell / 0.8 : (1 - swell) / 0.2);
        const near = Math.round(risen);
        const { key, box, build } = jars[near];
        context.save();
        context.translate(1626, 1012);
        context.scale(1, 1 + (6 * (risen - near)) / (132 + 6 * near));
        drawToy(context, key, 0, -50, box, build, { steady: true });
        context.restore();
    });
    const flicker = 0.86 + 0.08 * Math.sin(now / 130) + 0.06 * Math.sin(now / 57);
    context.save();
    context.globalCompositeOperation = "lighter";
    context.globalAlpha = 0.26 * flicker;
    drawGlow(context, oven.x, oven.y - 0.75 * ovenMouth.spring - 30, 190, "#ff7414");
    context.globalAlpha = 0.2 * flicker;
    drawGlow(context, oven.x, oven.y + 50, 420, "#ff8a3c");
    context.restore();
    return true;
};

export const treatToy = (key: string, loops: readonly (readonly Flat[])[], { crust, edge, top, piped }: Coats, paint: (print: Print) => void): Wanted => ({ key: `fair treat ${key}`, box: [650, 650], floats: true, build: (toys) => toys.facing(0, 0, 0, () => {
    const { loose } = toys;
    loose.box(skin("shadow", "#ffffff"), 0, 0, -20, 640, 640, 8, 0);
    const { filling, piping } = pastry(loose, loops, [crust, edge, top], piped ? 11 : 0);
    if (piped) for (const loop of piping) {
        const longs = loop.map(([x, y], place) => Math.hypot(x - loop.at(place - 1)![0], y - loop.at(place - 1)![1]));
        const long = longs.reduce((sum, one) => sum + one, 0);
        const apart = long / Math.round(long / 33);
        let gone = apart / 2;
        for (const [place, [x, y]] of loop.entries()) {
            gone += longs[place];
            if (gone < apart) continue;
            gone -= apart;
            loose.ball(skin("clay", piped), x, y, 10, 17, 17, 11);
            loose.ball(skin("clay", piped), x, y, 19, 9, 9, 7);
        }
    }
    const print = toys.print();
    print.beginPath();
    for (const loop of filling) {
        for (const [place, spot] of loop.entries()) print[place ? "lineTo" : "moveTo"](...spot);
        print.closePath();
    }
    print.clip();
    paint(print);
}) });
const icing: Partial<Mood> = { exposure: 1.16, richness: 1.2 };
export const keepTreat = (context: Paint, treat: Wanted): void => inMood(icing, () => { keepToys(context, [treat], 1, true); });
export const showTreat = (context: Paint, { key, box, build }: Wanted, { x, y }: Point): boolean => {
    let isShown = false;
    inMood(icing, () => { isShown = drawToy(context, key, x, y, box, build, { floats: true, steady: true }); });
    return isShown;
};

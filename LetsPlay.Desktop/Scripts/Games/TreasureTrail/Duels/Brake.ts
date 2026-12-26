import { clamp } from "../../Geometry.ts";
import { drawMarker, lookOf, wornBy } from "../../Players.ts";
import { seeded, whole } from "../../Random.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { block, cloud, disc, fadeDown, line, ring, rocks, shape } from "../../Scenery.ts";
import { alpha, colours, drawGlow, ease, shadeOf, sizes, terrain } from "../../Theme.ts";
import { steady } from "../../Toon.ts";
import { drawPool, drawStill } from "../../Toy/TrailProps.ts";
import { drawFume } from "../Props.ts";
import type { Bout, Kind } from "./Stage.ts";
import { card, drawFighter, drawShade, drawStamp, hump, limb, sides, sprig } from "./Stage.ts";

const edge = 1330;
const lanes = [594, 784];
const grown = 1.25;
const grip = 4.5;
const perMark = 4;

const runOf = (seed: number) => {
    const random = seeded(seed);
    const [from, until] = [whole(random, 560, 640), whole(random, 2400, 3200)];
    return { from, until, pace: (2 * (edge - from)) / until ** 2 };
};

const clickOf = ({ clicks }: Bout, side: number) => clicks[side][0] ?? Infinity;

const driveAt = (bout: Bout, side: number, time: number) => {
    const { from, until, pace } = runOf(bout.seed);
    const click = clickOf(bout, side);
    const braked = Math.min(Math.max(0, time - click), click / grip);
    const driven = Math.min(Math.max(0, time), click);
    const speed = pace * driven;
    const x = from + (pace * driven ** 2) / 2 + speed * braked - (grip * pace * braked ** 2) / 2;
    const stop = from + (pace * click ** 2 * (1 + 1 / grip)) / 2;
    const falls = !(stop <= edge);
    const over = !falls ? Infinity : click >= until ? until : click + (click - Math.sqrt(Math.max(0, click ** 2 - (2 * grip * (edge - from - (pace * click ** 2) / 2)) / pace))) / grip;
    return { x, speed: Math.max(0, speed - grip * pace * braked), stop, falls, done: falls ? over : click + click / grip, braked };
};

const gapOf = (bout: Bout, side: number) => {
    const { stop, falls } = driveAt(bout, side, 0);
    return falls ? null : Math.round((edge - stop) / perMark);
};

const paint = (context: Paint) => {
    context.fillStyle = fadeDown(context, card.y, 560, "#2f6594", "#6f8fa0", "#b08a62");
    context.fillRect(card.x, card.y, card.width, 400);
    disc(context, "#e2cf92", 1160, 300, 50);
    drawGlow(context, 1160, 300, 220, "#d9b26a");
    for (const [x, y, size] of [[480, 300, 1], [760, 356, 0.7], [1440, 270, 0.9]]) cloud(context, alpha(terrain.sail, 0.55), x, y, size);
    for (const [x, wide, high, tone] of [[430, 260, 150, "#8e5a48"], [660, 180, 96, "#9a6650"], [900, 240, 132, "#8e5a48"], [1110, 150, 84, "#9a6650"], [1560, 230, 176, "#8e5a48"]] as const) {
        shape(context, tone, [[x - wide / 2 - 46, 566], [x - wide / 2, 566 - high * 0.6], [x - wide / 2 + 16, 566 - high], [x + wide / 2 - 16, 566 - high], [x + wide / 2, 566 - high * 0.6], [x + wide / 2 + 46, 566]], 20);
        for (const up of [0.34, 0.64]) line(context, terrain.shadow, 6, [[x - wide / 2, 566 - high * up], [x + wide / 2, 566 - high * up]]);
    }
    context.fillStyle = fadeDown(context, 540, 900, "#8a4f3a", "#5f3430", "#2e2a3a");
    context.fillRect(card.x, 556, card.width, 350);
    shape(context, "#7a4636", [[1440, 560], [1640, 552], [1660, 920], [1490, 920], [1470, 760], [1500, 660]], 26);
    for (const [y, tone] of [[620, "#8f5642"], [700, "#6a3c33"], [790, "#83503f"]] as const) line(context, tone, 13, [[1496, y], [1560, y + 6], [1640, y - 4]]);
    shape(context, "#2f6f86", [[1330, 910], [1360, 866], [1450, 852], [1520, 872], [1530, 916]], 20);
    line(context, alpha(terrain.sail, 0.5), 5, [[1372, 880], [1410, 874], [1450, 880]]);
    const rim: Spot[] = [[card.x - 40, 556], [edge - 6, 556], [edge + 12, 600], [edge + 4, 680], [edge + 14, 760], [edge + 2, 822]];
    shape(context, "#6a3f33", [...rim, [edge - 20, 930], [card.x - 40, 930]], 16);
    shape(context, "#a5774a", [...rim, [card.x - 40, 822]], 16);
    for (let stripe = 0; stripe < 4; stripe++) line(context, stripe % 2 ? "#7c4c3c" : "#58332c", 9, [[card.x - 20, 846 + stripe * 20], [700, 850 + stripe * 20], [edge - 26, 842 + stripe * 20]]);
    for (const y of lanes) {
        block(context, "#4c4b52", card.x - 20, y - 34, edge - card.x + 14, 68, 10);
        for (let dash = 0; dash < 13; dash++) block(context, terrain.sail, card.x + 26 + dash * 76, y - 3, 36, 6, 3);
        for (let tooth = 0; tooth < 4; tooth++) for (const row of [0, 1]) block(context, (tooth + row) % 2 ? terrain.sail : colours.chrome, edge - 34 + row * 14, y - 34 + tooth * 17, 14, 17, 0);
    }
    for (let grass = 0; grass < 20; grass++) sprig(context, "#8f8443", card.x + 20 + 960 * steady(grass + 3), 654 + 90 * steady(grass + 33), 0.8 + 0.5 * steady(grass + 60), grass);
    rocks(context, 1262, 712, 1.3, "#6a4231", "#94643f");
    rocks(context, 356, 700, 1, "#6a4231", "#94643f");
    line(context, terrain.timber, 9, [[1120, 562], [1120, 470]]);
    shape(context, "#b08a2c", [[1074, 452], [1120, 406], [1166, 452], [1120, 498]], 8);
    block(context, colours.chrome, 1115, 430, 10, 28, 5);
    disc(context, colours.chrome, 1120, 470, 5.5);
};

const wheelBase = 62 * grown;
const drawCar = (context: Paint, slot: number, x: number, y: number, { dip, turn, driven, scared, glad }: { dip: number; turn: number; driven: number; scared: number; glad: number }): Spot => {
    const look = lookOf(slot);
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.translate(-wheelBase / 2, 0);
    context.scale(grown, grown);
    context.save();
    context.translate(0, -34);
    context.rotate(dip * 0.13);
    const wave = Math.sin(driven / 26);
    for (const way of [-1, 1]) limb(context, 11, scared || glad ? [[way * 18, -34], [way * 36, -52], [way * 40, -78 - 6 * wave * way]] : [[way * 16, -30], [way * 24 + 8, -22], [28, -20]]);
    drawMarker(context, slot, -6 + 4 * dip, -44 - 14 * glad * Math.abs(wave), 32, 1, scared ? "bump" : glad ? "win" : undefined, wornBy(slot), true);
    context.save();
    context.translate(-66, -8);
    context.scale(1, Math.cos(driven / 34));
    drawStill(context, "duel crank", [0, 0, 60, 60], (still) => {
        for (const side of [-1, 1]) ring(still, "#d9dde4", 7, -8, side * 10, 8);
        line(still, "#aeb4bf", 7, [[0, 0], [16, 0]]);
    });
    context.restore();
    drawStill(context, `duel car ${look.colour}`, [0, 0, 190, 100], (still) => {
        const dark = shadeOf(look.colour, 0.66);
        const light = `color-mix(in srgb, ${look.colour} 60%, white)`;
        shape(still, dark, [[-60, 14], [-62, -14], [-36, -22], [28, -20], [66, -8], [74, 14], [64, 22], [-52, 22]], 12);
        shape(still, look.colour, [[-58, 8], [-60, -13], [-36, -20], [28, -18], [64, -7], [70, 9]], 11);
        line(still, light, 5, [[-46, -11], [-10, -12], [30, -10]]);
        block(still, "#e9edf2", 60, 10, 20, 11, 5);
        disc(still, "#fff1b0", 66, 0, 7, 8);
        shape(still, "rgba(190, 230, 255, 0.85)", [[24, -20], [36, -46], [42, -44], [38, -18]], 4);
    });
    context.restore();
    for (const wheel of [-31, 31]) {
        context.save();
        context.translate(wheel, -17);
        context.rotate(driven / 21);
        drawStill(context, "duel wheel small", [0, 0, 50, 50], (still) => {
            disc(still, "#26262c", 0, 0, 17);
            disc(still, "#e8c14c", 0, 0, 8.5);
            for (const spoke of [0, 1, 2]) line(still, "#a8842a", 3, [[-Math.cos((spoke * Math.PI) / 3) * 7, -Math.sin((spoke * Math.PI) / 3) * 7], [Math.cos((spoke * Math.PI) / 3) * 7, Math.sin((spoke * Math.PI) / 3) * 7]]);
        });
        context.restore();
    }
    context.restore();
    return [x - wheelBase / 2, y - 96];
};

const fallsFor = 620;

export const brake: Kind = {
    title: "Last Brake",
    line: "Click to brake closest to the cliff",
    names: [[388, lanes[0]], [388, lanes[1]]],

    takes: (bout, side, time) => clickOf(bout, side) === Infinity && time < runOf(bout.seed).until,
    click: () => "skid",

    sounds: (bout, time) => sides.map((side) => driveAt(bout, side, time)).filter(({ falls, done }) => falls && done <= time).toSorted((one, other) => one.done - other.done).flatMap(({ done }): [number, string][] => [[done, "fall"], [done + fallsFor, "splash"]]),

    winner: (bout, time) => {
        if (sides.some((side) => driveAt(bout, side, 0).done > time)) return undefined;
        const [one, other] = sides.map((side) => gapOf(bout, side) ?? Infinity);
        return one === other ? null : Number(other < one);
    },

    wants: (bout, _, time, luck) => {
        const { from, until } = runOf(bout.seed);
        const gap = 135 * luck(0) - 18;
        return time >= until * Math.sqrt((1 - gap / (edge - from)) / (1 + 1 / grip));
    },

    paint,

    draw: (context, { bout, slots, time, times, ending }) => {
        const age = ending?.age ?? -1;
        const { from, pace } = runOf(bout.seed);
        const spots = sides.map((side): Spot => {
            const y = lanes[side];
            const seen = clickOf(bout, side) <= times[side] ? bout : { ...bout, clicks: side ? [bout.clicks[0], []] as const : [[], bout.clicks[1]] as const };
            const { x, speed, falls, done, braked } = driveAt(seen, side, time);
            const click = clickOf(seen, side);
            const wins = ending !== null && ending.winner === side;
            if (click < Infinity) {
                const marked = from + (pace * click ** 2) / 2;
                const slid = Math.min(x, edge - 9);
                for (const [start, end] of slid - marked < wheelBase ? [[marked - wheelBase, slid - wheelBase], [marked, slid]] : [[marked - wheelBase, slid]]) line(context, "rgba(20, 18, 24, 0.55)", 9, [[start, y - 2], [end, y - 2]]);
                for (let puff = 0; puff < 12; puff++) {
                    const share = clamp((time - click - puff * 45) / 520, 0, 1);
                    if (share <= 0 || share >= 1 || puff * 45 > click / grip) continue;
                    const puffX = marked + (Math.min(x, edge) - marked) * ((puff * 45) / Math.max(1, braked)) - wheelBase;
                    drawFume(context, "#f1e6d2", puff, puffX - 24 * share, y - 8 - 30 * share, 0.4 + 0.9 * share, Math.min(1, share * 10) * (1 - share));
                }
            } else if (time > 0 && time < done) for (let puff = 0; puff < 3; puff++) {
                const share = (time / 420 + puff / 3) % 1;
                drawFume(context, "#f1e6d2", puff, x - wheelBase - 62 - 44 * share * (0.4 + speed), y - 16 - 22 * share, 0.26 + 0.6 * share, Math.min(1, share * 8) * (1 - share));
            }
            const driven = x - from;
            if (falls && time > done) {
                const since = time - done;
                const drop = since / fallsFor;
                const landed = 1376 + side * 56;
                const [fallX, fallY] = [edge + 20 + (landed - edge) * Math.min(1, drop), y + (900 - y) * drop ** 2];
                if (drop < 1.1) return drawCar(context, slots[side], fallX, fallY, { dip: 0, turn: Math.min(1.5, 2.1 * drop), driven, scared: 1, glad: 0 });
                const wet = since - fallsFor * 1.1;
                const wave = Math.sin(wet / 90) * 9;
                drawFighter(context, slots[side], landed, 902 - 14 * ease(wet / 260) + 3 * Math.sin(wet / 230), { mood: "lose", size: 0.62, feet: null, hands: [[-54, -44 + wave], [54, -44 - wave]] });
                drawPool(context, "river", "#2bccff", landed, 900, 42, 13);
                for (const late of [0, 150]) if (wet > late && wet < late + 800) ring(context, alpha("#ffffff", 0.7 * (1 - (wet - late) / 800)), 3, landed, 882, 26 + (wet - late) * 0.025, 7 + (wet - late) * 0.008);
                for (let drop = 0; drop < 20; drop++) {
                    const share = wet / (480 + 340 * steady(drop + side * 30));
                    if (share <= 0 || share >= 1) continue;
                    context.save();
                    context.translate(landed + (steady(drop + 50) - 0.5) * 200 * share, 878 - Math.sin(share * Math.PI) * (60 + 150 * steady(drop + 90)));
                    context.scale((0.35 + 0.65 * steady(drop + 70)) * (1 - share * 0.5), (0.35 + 0.65 * steady(drop + 70)) * (1 - share * 0.5));
                    drawStill(context, "duel drop", [0, 0, 32, 32], (still) => disc(still, "#8fe3fb", 0, 0, 12));
                    context.restore();
                }
                return [landed, 850];
            }
            drawShade(context, x - wheelBase / 2, y + 2, 1.4);
            const sway = click === Infinity ? 0 : time < done ? 1 : -0.7 * hump(time - done, 260);
            const rumble = speed ? Math.sin(driven / 9) * 1.6 : time < 0 ? Math.sin(time / 45) * 1.2 : 0;
            const spot = drawCar(context, slots[side], x, y + rumble, { dip: sway, turn: 0, driven: driven + Math.min(0, time) * 0.4, scared: 0, glad: Number(wins && age > 200) });
            if (time >= done && !falls) {
                const gap = gapOf(bout, side)!;
                const to = Math.max(x + 6, edge - 2);
                block(context, colours.glass, x - 9, y + 3, to - x + 18, 26, 9);
                line(context, "#ffffff", 4, [[x, y + 16], [to, y + 16]]);
                for (const end of [x, to]) block(context, "#ffffff", end - 2, y + 8, 4, 16, 2);
                drawStamp(context, `${gap} cm`, x - wheelBase / 2 + 122, y - 88, time - done, sizes.title, wins ? colours.good : undefined);
            }
            return spot;
        });
        return [spots[0], spots[1]];
    },
};

import { seeded, shuffle } from "../../Random.ts";
import { grace } from "../../Rounds.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { block, disc, fadeDown, flame, line, ring, shape } from "../../Scenery.ts";
import { alpha, colours, drawGlow, ease, sizes, terrain } from "../../Theme.ts";
import { drawBurst, steady } from "../../Toon.ts";
import { drawStill } from "../../Toy/TrailProps.ts";
import { drawShape } from "../../Players.ts";
import { drawDie } from "../Die.ts";
import type { Bout, Kind, Pose } from "./Stage.ts";
import { card, cheer, drawFighter, drawStamp, hump, legs, middle, sides, springy, turned, wayOf } from "./Stage.ts";

const lasts = 3000;
const faceFor = 130;
const most = 2;
const rest = 900;

const facesOf = (seed: number, round: number, side: number, die: number) => shuffle(seeded(seed + (round * 4 + side * 2 + die) * 7919), [1, 2, 3, 4, 5, 6]);
const faceAt = (seed: number, round: number, side: number, die: number, time: number) => facesOf(seed, round, side, die)[Math.floor(Math.max(0, time) / faceFor + die * 0.5) % 6];

interface Roll {
    start: number;
    stops: readonly (readonly number[])[];
    until: number;
    sums: readonly number[];
}

const rollsOf = ({ seed, clicks }: Bout, time: number): Roll[] => {
    const rolls: Roll[] = [];
    for (let start = 0; rolls.length < most && start <= time; start = rolls.at(-1)!.until + grace + rest) {
        const last = rolls.at(-1);
        if (last && last.sums[0] !== last.sums[1]) break;
        const stops = clicks.map((each) => [0, 1].map((die) => each.filter((click) => click >= start && click < start + lasts)[die] ?? start + lasts));
        rolls.push({ start, stops, until: Math.max(...stops.flat()), sums: stops.map((each, side) => each.reduce((sum, stop, die) => sum + faceAt(seed, rolls.length, side, die, stop - start), 0)) });
    }
    return rolls;
};

const table = { y: 592, from: 372, to: 1548 };
const seat = 330;
const dieSize = 118;
const lamp = 236;
const pot = [-1, 0, 1].map((star): Spot => [middle + star * 48, star ? 700 : 686]);
const glass = ["#4b7a55", "#8a4a3c", "#48708a", "#8d7a3a", "#6b4f86"];

const paint = (context: Paint) => {
    context.fillStyle = fadeDown(context, card.y, 620, "#4a2f24", "#5c3a2a", "#6a4430");
    context.fillRect(card.x, card.y, card.width, card.height);
    for (let board = 0; board < 14; board++) line(context, "rgba(0, 0, 0, 0.25)", 5, [[card.x + 46 + board * 94, card.y], [card.x + 46 + board * 94, 600]]);
    for (const y of [286, 392]) {
        for (const [from, wide] of [[340, 220], [1360, 220]]) {
            block(context, "#7b5233", from, y, wide, 15, 6);
            let [kind, tone] = [from % 3, from % 5];
            for (let bottle = 0; bottle < 6; bottle++) {
                const luck = (key: number) => steady(bottle * 7 + key * 31 + y + from);
                kind = (kind + 1 + Math.floor(luck(0) * 2)) % 3;
                tone = (tone + 1 + Math.floor(luck(1) * 4)) % glass.length;
                const [half, high, round, neck] = [[10, 42 + 22 * luck(2), 6, 18], [14, 30 + 6 * luck(2), 13, 26], [12, 32 + 16 * luck(2), 4, 7]][kind];
                const x = from + 22 + bottle * 35 + 5 * luck(3);
                block(context, glass[tone], x - half, y - high, half * 2, high, round);
                block(context, glass[tone], x - 5, y - high - neck, 10, neck + 5, 4);
                if (kind === 2) block(context, terrain.timber, x - 8, y - high - neck - 2, 16, 8, 3);
                block(context, terrain.sail, x - half + 2, y - high * 0.62, half * 2 - 4, 14, 3);
            }
        }
    }
    block(context, "#7b5233", middle - 146, 236, 292, 246, 26);
    block(context, "#253a5c", middle - 124, 256, 248, 206, 16);
    disc(context, "#c9bf93", middle + 56, 316, 30);
    shape(context, "#1f2f44", [[middle - 124, 462], [middle - 124, 410], [middle - 60, 372], [middle + 10, 418], [middle + 70, 392], [middle + 124, 424], [middle + 124, 462]], 26);
    for (const [starX, starY] of [[-82, 292], [-30, 330], [-60, 356], [8, 286], [92, 372], [100, 280]]) disc(context, terrain.sail, middle + starX, starY, 3.4);
    line(context, "#7b5233", 11, [[middle, 256], [middle, 462]]);
    line(context, "#7b5233", 11, [[middle - 124, 360], [middle + 124, 360]]);
    disc(context, "rgba(0, 0, 0, 0.4)", middle, table.y + 300, 700, 90);
    shape(context, "#54311f", [[table.from - 34, 872], [table.from + 46, table.y + 2], [table.to - 46, table.y + 2], [table.to + 34, 872]], 44);
    block(context, "#3f2417", table.from - 34, 852, table.to - table.from + 68, 60, 20);
    shape(context, "#2c5f42", [[table.from + 10, 846], [table.from + 74, table.y + 18], [table.to - 74, table.y + 18], [table.to - 10, 846]], 34);
    shape(context, "#336b4a", [[table.from + 32, 830], [table.from + 90, table.y + 32], [table.to - 90, table.y + 32], [table.to - 32, 830]], 28);
    for (const way of [-1, 1]) {
        ring(context, alpha(terrain.sail, 0.35), 5, middle + way * seat, 718, 206, 92);
        drawGlow(context, middle + way * lamp, 296, 230, "#a8763a");
        line(context, "#2b2522", 6, [[middle + way * lamp, card.y], [middle + way * lamp, 246]]);
        block(context, "#d9b46a", middle + way * lamp - 25, 262, 50, 66, 16);
        block(context, "#2b2522", middle + way * lamp - 31, 246, 62, 18, 9);
        block(context, "#2b2522", middle + way * lamp - 31, 324, 62, 14, 7);
    }
    disc(context, "#3a2417", middle, 716, 96, 42);
    disc(context, "#5a3a24", middle, 710, 90, 38);
};

const drawThrown = (context: Paint, face: number, x: number, y: number, { turn, lift, grown }: { turn: number; lift: number; grown: number }) => {
    context.save();
    context.translate(x, y - lift);
    context.rotate(turn);
    context.scale((grown * dieSize) / 100, ((2 - grown) * dieSize) / 100);
    drawStill(context, `item die ${face}`, [0, 0, 200, 200], (still) => drawDie(still, face, { x: 0, y: 0, size: 100, spin: 0, tilt: 1, lift: 0 }));
    context.restore();
};

export const dice: Kind = {
    title: "Dice Duel",
    line: "Click to stop your two dice",
    pot,

    takes: (bout, side, time) => {
        const { start, stops } = rollsOf(bout, time).at(-1)!;
        return time < start + lasts && stops[side][1] === start + lasts;
    },
    click: () => "stack",

    sounds: (bout, time) => rollsOf(bout, time).flatMap(({ until, sums }): [number, string][] => (time < until + grace ? [] : [[until + grace, sums[0] === sums[1] ? "slow" : "bank"]])),

    winner: (bout, time) => {
        const rolls = rollsOf(bout, time);
        const { until, sums } = rolls.at(-1)!;
        if (time < until || (sums[0] === sums[1] && rolls.length < most)) return undefined;
        return sums[0] === sums[1] ? null : Number(sums[1] > sums[0]);
    },

    wants: (bout, side, time, luck) => {
        const rolls = rollsOf(bout, time);
        const { start, stops } = rolls.at(-1)!;
        const die = Number(stops[side][0] < start + lasts);
        if (stops[side][1] < start + lasts) return false;
        const key = rolls.length * 10 + die * 3;
        const since = time - start - (die ? stops[side][0] - start : 0) - (die ? 420 : 640) - 900 * luck(key);
        return since >= 0 && (faceAt(bout.seed, rolls.length - 1, side, die, time - start) >= 4 || since > 700 * luck(key + 1));
    },

    paint,

    draw: (context, { bout, slots, time, times, ending }) => {
        const age = ending?.age ?? -1;
        const rolls = rollsOf(bout, time);
        const roll = rolls.at(-1) ?? { start: 0, stops: [[Infinity, Infinity], [Infinity, Infinity]], until: Infinity, sums: [0, 0] };
        const round = Math.max(0, rolls.length - 1);
        const since = time - roll.until - grace;
        for (const way of [-1, 1]) flame(context, middle + way * lamp, 318, time, 1.6);
        const spots = sides.map((side): Spot => {
            const way = wayOf(side);
            const x = middle + way * seat;
            const stops = roll.stops[side].map((stop) => (stop <= times[side] ? stop : Infinity));
            const slam = Math.max(...stops.map((stop) => hump(times[side] - stop, 240)));
            const loses = ending !== null && ending.winner === 1 - side;
            const wins = ending !== null && ending.winner === side;
            const shake = stops[1] === Infinity && time >= 0 ? Math.sin(time / 70 + side) * 10 : 0;
            const sunk = loses ? ease((age - 250) / 700) * 124 : 0;
            context.save();
            context.beginPath();
            context.rect(card.x, card.y, card.width, table.y - card.y + 3);
            context.clip();
            const rolling: Pose = { mood: loses ? "lose" : undefined, size: 1.45, stretch: 1 - 0.1 * slam, turn: loses ? way * 0.35 * ease((age - 120) / 400) : 0, hands: [[-58, 22 + shake - 40 * slam], [58, 22 - shake - 40 * slam]] };
            const spot = drawFighter(context, slots[side], x, 600 + legs * 1.45 + sunk, wins ? turned(rolling, { size: 1.45, ...cheer(age, 200) }, ease(age / 200)) : rolling);
            context.restore();
            const shown = [0, 1].map((die) => {
                const stopped = stops[die] < Infinity;
                const tumbled = Math.max(0, (stopped ? stops[die] : time) - roll.start);
                const face = faceAt(bout.seed, round, side, die, tumbled);
                const phase = (Math.max(0, tumbled) / faceFor + die * 0.5) % 1;
                const at = [x + (die - 0.5) * 168, 716 + (die - 0.5) * 16];
                const landed = times[side] - stops[die];
                if (time < 0) drawThrown(context, face, at[0], at[1], { turn: 0.12 * Math.sin(time / 260 + die * 2 + side), lift: 5 + 5 * Math.sin(time / 220 + die), grown: 1 });
                else if (!stopped) {
                    drawThrown(context, face, at[0], at[1], { turn: (die ? 1 : -1) * (0.6 * (1 - ease(phase * 1.6)) - 0.05), lift: 12 + 30 * Math.sin(phase * Math.PI), grown: 1 + 0.12 * (1 - ease(phase * 2)) });
                } else {
                    drawBurst(context, at[0], at[1], 116, face > 4 ? colours.good : "#ffffff", landed / 340, 12);
                    drawThrown(context, face, at[0], at[1], { turn: (steady(face + die) - 0.5) * 0.3, lift: 0, grown: 1 + 0.16 * (1 - springy(landed)) });
                }
                return stopped ? face : 0;
            });
            if (shown[1] || (shown[0] && since >= 0)) {
                const sum = shown[0] + shown[1];
                const best = since >= 0 && roll.sums[side] > roll.sums[1 - side];
                drawStamp(context, String(sum), x, 842, best ? since : times[side] - stops[1], sizes.heading, best ? colours.good : undefined);
            }
            return spot;
        });
        if (!ending && since >= 0 && rolls.length < most && roll.sums[0] === roll.sums[1]) drawStamp(context, "Roll Again", middle, 560, since, sizes.heading);
        for (const [star, [x, y]] of pot.entries()) if (!ending || star >= ending.stars || age <= 150 + star * 110) drawShape(context, "star", x, y + 3 * Math.sin(time / 300 + star) * (1 - ease(age / 150)), 24, colours.warning);
        return [spots[0], spots[1]];
    },
};

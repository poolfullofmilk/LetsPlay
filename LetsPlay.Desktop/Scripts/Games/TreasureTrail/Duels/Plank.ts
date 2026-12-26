import { clamp, smooth } from "../../Geometry.ts";
import { drawShape, lookOf } from "../../Players.ts";
import { between, seeded } from "../../Random.ts";
import { grace } from "../../Rounds.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { block, cloud, disc, fadeDown, line, palm, ring, shade, shape } from "../../Scenery.ts";
import { alpha, colours, drawBoxes, drawGlow, ease, fadeFor, sizes, terrain } from "../../Theme.ts";
import { drawBurst, steady } from "../../Toon.ts";
import { drawDrops, drawPool, drawStill } from "../../Toy/TrailProps.ts";
import type { Bout, Kind, Pose, Shown } from "./Stage.ts";
import { card, cheer, drawFighter, drawStamp, hump, middle, sides, springy, turned, wading, wayOf } from "./Stage.ts";

const lengths = [1250, 1150, 1050, 950, 850];
const toWin = 2;
const startOf = (pass: number) => lengths.slice(0, pass).reduce((sum, length) => sum + length, 0);
const passAt = (time: number) => (time < 0 ? -1 : lengths.findIndex((_, pass) => time < startOf(pass + 1)));
const zoneOf = (seed: number, pass: number) => ({ middle: between(seeded(seed + pass * 31), 0.2, 0.8), half: 0.1 - pass * 0.005 });

const needleAt = (pass: number, time: number) => {
    const share = clamp((time - startOf(pass)) / lengths[pass], 0, 1);
    return pass % 2 ? 1 - share : share;
};

const isGreen = (seed: number, time: number) => {
    const pass = passAt(time);
    if (pass < 0) return false;
    const { middle, half } = zoneOf(seed, pass);
    return Math.abs(needleAt(pass, time) - middle) <= half;
};

const clickIn = ({ clicks }: Bout, side: number, pass: number) => clicks[side].find((click) => passAt(click) === pass);
const hitIn = (bout: Bout, side: number, pass: number) => isGreen(bout.seed, clickIn(bout, side, pass) ?? -1);
const wonBy = (bout: Bout, pass: number) => Number(hitIn(bout, 0, pass)) - Number(hitIn(bout, 1, pass));
const passesDone = (time: number) => lengths.filter((_, pass) => time >= startOf(pass + 1)).length;

const seaY = 612;
const barrel = { x: middle, y: 738, radius: 60 };
const plankHalf = 390;
const pushFor = 132;
const apart = 64;
const markedFor = 800;
const gauge = { x: 600, y: 376, width: 720, height: 40 };
const wood = ["#c98f55", "#a06a3a", "#e6b679"];

const paintShip = (context: Paint, x: number, y: number) => {
    for (const [mast, high] of [[-62, 136], [18, 168], [92, 122]]) {
        line(context, terrain.timber, 8, [[x + mast, y - 30], [x + mast, y - high]]);
        for (const [up, wide] of [[0.46, 40], [0.76, 31]]) {
            const corners: Spot[] = [[x + mast - wide, y - high * up - 22], [x + mast + wide, y - high * up - 22], [x + mast + wide * 1.15, y - high * up + 18], [x + mast - wide * 0.8, y - high * up + 18]];
            shape(context, "#8f8878", corners, 12);
            line(context, "#7a4a44", 6, [[corners[0][0] + 9, y - high * up - 4], [corners[1][0] - 5, y - high * up - 4]]);
        }
    }
    shape(context, colours.chrome, [[x + 18, y - 176], [x + 62, y - 166], [x + 18, y - 154]], 6);
    shape(context, terrain.timber, [[x - 150, y - 62], [x - 112, y - 34], [x + 118, y - 34], [x + 168, y - 74], [x + 138, y + 12], [x - 118, y + 12]], 20);
    line(context, terrain.gold, 6, [[x - 124, y - 22], [x + 134, y - 26]]);
    for (let port = 0; port < 5; port++) disc(context, colours.chrome, x - 84 + port * 44, y - 6, 7);
};

const paint = (context: Paint) => {
    context.fillStyle = fadeDown(context, card.y, seaY, "#2b4a78", "#6a5a86", "#a5667a", "#c58a55");
    context.fillRect(card.x, card.y, card.width, seaY - card.y);
    drawGlow(context, 1130, seaY - 8, 330, "#e0b066");
    disc(context, "#ddb568", 1130, seaY - 4, 74);
    for (const [x, y, size] of [[470, 262, 1.2], [760, 330, 0.8], [1210, 246, 1], [1480, 320, 1.3]]) cloud(context, alpha(terrain.bloom, 0.32), x, y, size);
    shape(context, terrain.sand, [[card.x - 40, seaY + 14], [400, seaY - 26], [520, seaY - 30], [630, seaY + 14]], 40);
    shape(context, terrain.meadow, [[card.x - 40, seaY - 4], [390, seaY - 44], [510, seaY - 44], [580, seaY - 8]], 30);
    palm(context, 392, seaY - 34, 2.6);
    palm(context, 500, seaY - 26, 2.1);
    paintShip(context, 1390, seaY + 6);
    context.fillStyle = fadeDown(context, seaY, card.y + card.height, "#2f6a80", "#22526e", "#163a55");
    context.fillRect(card.x, seaY, card.width, card.y + card.height - seaY);
    for (let gleam = 0; gleam < 15; gleam++) line(context, alpha("#e6b978", 0.55 - gleam * 0.03), 5, [[1130 - 74 + 34 * steady(gleam) + gleam * 2, seaY + 12 + gleam * 13], [1130 + 40 + 34 * steady(gleam + 20) - gleam * 2, seaY + 12 + gleam * 13]]);
    for (let wave = 0; wave < 34; wave++) {
        const [x, y] = [card.x + 40 + 1190 * steady(wave + 60), seaY + 26 + 240 * steady(wave + 100)];
        line(context, alpha(terrain.cap, 0.16), 4, [[x, y], [x + 14, y - 7], [x + 28, y], [x + 42, y - 7], [x + 56, y]]);
    }
};

const drawFin = (context: Paint, x: number, y: number, turn: number) => {
    const way = turn < 0 ? -1 : 1;
    context.save();
    context.translate(x, 0);
    context.scale(clamp(Math.abs(turn) * 3, 0.24, 1), 1);
    drawStill(context, `duel fin ${way}`, [0, y, 70, 100], (still) => shape(still, "#5b7186", [[-way * 24, 0], [-way * 8, -34], [way * 6, -44], [way * 3, -18], [way * 20, 0]], 6));
    context.restore();
    drawPool(context, "sea", "#1478bd", x, y + 4, 34, 6);
};

const drawPlank = (context: Paint, tilt: number, roll: number) => {
    for (const [wide, strength] of [[124, 0.2], [94, 0.4]]) ring(context, alpha("#ffffff", strength), 3, barrel.x, barrel.y + 53, wide + 5 * Math.sin(roll * 9), wide * 0.17);
    context.save();
    context.translate(barrel.x, barrel.y);
    wading(context, 0, 44, 64, 10, () => {
        context.rotate(roll);
        drawStill(context, "duel barrel", [0, 0, 150, 150], (still) => {
            disc(still, wood[1], 0, 0, barrel.radius);
            ring(still, "#5b6472", 8, 0, 0, barrel.radius - 5);
            disc(still, wood[0], 0, 0, barrel.radius - 12);
            for (const seam of [-28, -10, 10, 28]) line(still, wood[1], 3, [[seam, -Math.sqrt(46 ** 2 - seam ** 2)], [seam, Math.sqrt(46 ** 2 - seam ** 2)]]);
            disc(still, wood[1], 0, 20, 7);
        });
    });
    context.rotate(tilt);
    drawStill(context, "duel plank", [0, -barrel.radius - 12, plankHalf * 2 + 20, 50], (still) => {
        block(still, wood[1], -plankHalf, -10, plankHalf * 2, 26, 10);
        block(still, wood[0], -plankHalf, -13, plankHalf * 2, 21, 9);
        for (const along of [-300, -170, -40, 110, 240]) line(still, wood[2], 3, [[along, -6], [along + 90, -6]]);
        for (const along of [-370, -200, 200, 370]) disc(still, "#5b6472", along, -2, 4);
    });
    context.restore();
    drawPool(context, "sea", "#1a80c4", barrel.x, barrel.y + 44, 62, 10);
};

const drawGauge = (context: Paint, { bout, slots, time, times }: Shown) => {
    const { x, y, width, height } = gauge;
    drawBoxes(context, [{ x: x - 10, y: y - 10, width: width + 20, height: height + 20, radius: 30 }, ...sides.map((side) => ({ x: side ? x + width + 26 : x - 26 - lengths.length * 32, y: y - 2, width: lengths.length * 32, height: height + 4, radius: 22 }))], { fill: "rgba(20, 20, 20, 0.82)" });
    const pass = passAt(clamp(time, 0, startOf(lengths.length) - 1));
    for (const side of sides) for (let each = 0; each < lengths.length; each++) {
        const click = clickIn(bout, side, each) ?? Infinity;
        const done = click <= times[side] || time >= startOf(each + 1) + grace;
        disc(context, !done ? "rgba(255, 255, 255, 0.28)" : isGreen(bout.seed, click) ? colours.good : colours.danger, (side ? x + width + 42 : x - 42) + wayOf(side) * each * 32, y + height / 2, 9);
    }
    const [before, shown] = [context.globalAlpha, ease((time - startOf(pass)) / fadeFor)];
    for (const [each, share] of [[pass - 1, 1 - shown], [pass, shown]]) {
        if (each < 0 || !share) continue;
        const zone = zoneOf(bout.seed, each);
        const [left, wide] = [x + (zone.middle - zone.half) * width, zone.half * 2 * width];
        context.globalAlpha = before * share;
        block(context, colours.good, left, y, wide, height, 10);
        block(context, "rgba(255, 255, 255, 0.35)", left + 8, y + 6, wide - 16, 6, 3);
    }
    context.globalAlpha = before;
    const needle = x + needleAt(pass, time) * width;
    block(context, colours.chrome, needle - 8, y - 17, 16, height + 34, 8);
    block(context, "#ffffff", needle - 5, y - 14, 10, height + 28, 5);
    for (const side of sides) {
        const click = clickIn(bout, side, pass) ?? clickIn(bout, side, pass - 1);
        if (click === undefined || click > times[side] || time - click > markedFor) continue;
        const [markX, markY] = [x + needleAt(passAt(click), click) * width, side ? y + height + 40 : y - 40];
        const green = isGreen(bout.seed, click);
        const grown = 1 + 0.6 * (1 - ease((time - click) / 180));
        line(context, alpha(lookOf(slots[side]).colour, 0.9), 5, [[markX, markY], [markX, y + height / 2]]);
        drawShape(context, lookOf(slots[side]).shape, markX, markY, 13 * grown, lookOf(slots[side]).colour);
        drawStamp(context, green ? "Hit" : "Miss", markX, markY + wayOf(side) * 42, time - click, sizes.body, green ? colours.good : colours.danger, markedFor);
    }
};

export const plank: Kind = {
    title: "Walk the Plank",
    line: "Click when the needle is in the green",
    fall: [640, "splash"],
    countAt: barrel.y + 26,

    takes: (bout, side, time) => passAt(time) >= 0 && clickIn(bout, side, passAt(time)) === undefined,
    click: (bout, _, time) => (isGreen(bout.seed, time) ? "perfect" : "miss"),

    sounds: (bout, time) => lengths.flatMap((_, pass): [number, string][] => (time < startOf(pass + 1) + grace ? [] : [[startOf(pass + 1) + grace, wonBy(bout, pass) ? "bump" : hitIn(bout, 0, pass) ? "hit" : "tick"]])),

    winner: (bout, time) => {
        const done = passesDone(time);
        const margin = lengths.slice(0, done).reduce((sum, _, pass) => sum + wonBy(bout, pass), 0);
        if (Math.abs(margin) < toWin && done < lengths.length) return undefined;
        return margin ? Number(margin < 0) : null;
    },

    wants: ({ seed }, _, time, luck) => {
        const pass = passAt(time);
        if (pass < 0) return false;
        const aim = zoneOf(seed, pass).middle + (luck(pass) - 0.5) * 0.34;
        return pass % 2 ? needleAt(pass, time) <= aim : needleAt(pass, time) >= aim;
    },

    paint,

    draw: (context, shown) => {
        const { bout, slots, time, ending } = shown;
        const passes = lengths.map((_, pass) => ({ since: time - startOf(pass + 1) - grace, won: wonBy(bout, pass) }));
        const last = passes.findLast(({ since }) => since >= 0);
        const age = ending?.age ?? -1;
        const shoved = passes.reduce((sum, { since, won }) => sum + won * pushFor * springy(since), 0);
        const shift = ending && ending.winner !== null ? shoved + (-wayOf(ending.winner) * toWin * pushFor - shoved) * ease(age / 260) : shoved;
        const tilt = (shift / plankHalf) * 0.17 + Math.sin(time / 620) * 0.012;
        for (const side of sides) {
            const swim = time / 2300 + side * Math.PI;
            const near = ending && ending.winner !== null && ending.winner !== side ? smooth(clamp((age - 100) / 900, 0, 1)) : 0;
            drawFin(context, middle + wayOf(side) * (470 - near * 140) + Math.cos(swim) * 90 * (1 - near * 0.7), 810 + Math.sin(swim) * 16, -Math.sin(swim));
        }
        drawPlank(context, tilt, shift / 150);
        const spots = sides.map((side): Spot => {
            const way = wayOf(side);
            const along = shift + way * apart;
            const falls = ending !== null && ending.winner !== side;
            const wobble = Math.sin(time / 210 + side * 2) * 7;
            const since = last?.since ?? Infinity;
            const lunge = last && last.won === -way ? hump(since, 260) : last && last.won === 0 && hitIn(bout, side, passes.indexOf(last)) ? hump(since, 200) * 0.7 : 0;
            const pushed = last && last.won === way ? hump(since, 460) : 0;
            const on = { x: barrel.x + Math.cos(tilt) * along - Math.sin(tilt) * -(barrel.radius + 24), y: barrel.y + Math.sin(tilt) * along - Math.cos(tilt) * (barrel.radius + 24) };
            const pose: Pose = { lean: tilt - way * 0.16 * lunge + way * 0.3 * pushed, stretch: 1 - 0.08 * hump(since, 160), hands: [[-62, -8 + wobble - 26 * pushed], [62, -8 - wobble - 26 * pushed]] };
            if (!falls) shade(context, on.x + 4 - way * 30 * lunge, on.y + 7, 40, 5, tilt, 0.5);
            if (ending && !falls) return drawFighter(context, slots[side], on.x, on.y, turned(pose, { ...cheer(age, 300), lean: tilt }, ease(age / 200)));
            if (!falls) return drawFighter(context, slots[side], on.x - way * 30 * lunge, on.y, pose);
            const dive = clamp((age - 260) / 380, 0, 1);
            const [seaX, waterY] = [middle + way * (plankHalf + 92), 792];
            const flail = Math.sin(age / 38) * 16;
            if (dive < 1) return drawFighter(context, slots[side], on.x + (seaX - on.x) * dive, on.y + (waterY + 30 - on.y) * dive ** 2, { mood: "bump", lean: tilt + way * (0.3 * hump(age, 520) + 1.5 * dive ** 1.5), lift: 60 * hump(dive, 1), hands: [[-60, -34 + flail], [60, -34 - flail]], feet: [[-22 + flail * 0.6, -4], [22 + flail * 0.6, -4]] });
            const wet = age - 640;
            const bob = Math.sin(wet / 240) * 5;
            let spot: Spot = [seaX, waterY];
            wading(context, seaX, waterY + 20, 72, 16, () => (spot = drawFighter(context, slots[side], seaX, waterY + 40 + bob, { mood: "lose", feet: null, turn: Math.sin(wet / 300) * 0.1, hands: [[-58, -20 + flail * 0.7], [58, -20 - flail * 0.7]] })));
            drawPool(context, "sea", "#157cc2", seaX, waterY + 20, 66, 15);
            for (const [wide, late] of [[90, 0], [140, 130]]) if (wet > late) ring(context, alpha("#ffffff", 0.45 * (1 - clamp((wet - late) / 800, 0, 1))), 3, seaX, waterY + 20, wide * (0.6 + 0.6 * ease((wet - late) / 800)), wide * 0.2 * (0.6 + 0.6 * ease((wet - late) / 800)));
            drawDrops(context, ["duel drop"], seaX, waterY + 12, 130, 190, 11, wet / 720, 16);
            return spot;
        });
        if (last && last.won === 0 && last.since < 260 && !ending) drawBurst(context, (spots[0][0] + spots[1][0]) / 2, spots[0][1], 74, "#ffffff", last.since / 260, 10);
        context.save();
        context.globalAlpha *= 1 - ease(age / fadeFor);
        if (age < fadeFor) drawGauge(context, ending ? { ...shown, time: time - age, times: [shown.times[0] - age, shown.times[1] - age] } : shown);
        context.restore();
        return [spots[0], spots[1]];
    },
};

import { clamp } from "../../Geometry.ts";
import { lookOf } from "../../Players.ts";
import { whole } from "../../Random.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { block, bulbs, crowd, disc, fadeDown, line, ring, shape, stars } from "../../Scenery.ts";
import { colours, domed, drawGlow, drawPlate, drawText, ease, fadeFor, shadeOf, sizes, terrain } from "../../Theme.ts";
import { drawBurst, steady } from "../../Toon.ts";
import { hoseAt } from "../../Toy/Places/DuelStages.ts";
import { drawStill } from "../../Toy/TrailProps.ts";
import { drawFume } from "../Props.ts";
import type { Bout, Kind, Pose } from "./Stage.ts";
import { card, cheer, clicksBy, drawFighter, drawShade, drawStamp, hump, isQuick, middle, sides, springy, turned, wayOf } from "./Stage.ts";

const lasts = 4500;

const burstAt = ({ clicks }: Bout, side: number, burst: number) => (burst ? (clicks[side][burst - 1] ?? Infinity) : Infinity);

const ground = 650;
const standAt = 806;
const standOff = 446;
const pumpOff = 342;
const nozzle = 214;
const nozzleY = 668;

const paintTent = (context: Paint, x: number, y: number, size: number, one: string, other: string) => {
    const wide = 150 * size;
    for (let strip = 0; strip < 6; strip++) {
        const [from, to] = [x - wide + (strip * wide) / 3, x - wide + ((strip + 1) * wide) / 3];
        block(context, strip % 2 ? one : other, from, y - 96 * size, wide / 3 + 1, 96 * size, 0);
        shape(context, strip % 2 ? one : other, [[x + (from - x) * 1.16, y - 92 * size], [x, y - 196 * size], [x + (to - x) * 1.16, y - 92 * size]], 6);
        disc(context, strip % 2 ? one : other, (from + to) / 2, y - 92 * size, wide / 6, 15 * size);
    }
    shape(context, colours.chrome, [[x - 26 * size, y], [x - 12 * size, y - 70 * size], [x + 12 * size, y - 70 * size], [x + 26 * size, y]], 10);
    line(context, terrain.timber, 5, [[x, y - 192 * size], [x, y - 232 * size]]);
    shape(context, one, [[x, y - 234 * size], [x + 40 * size, y - 222 * size], [x, y - 208 * size]], 5);
};

const paint = (context: Paint) => {
    context.fillStyle = fadeDown(context, card.y, ground, "#231f4d", "#4a2f68", "#87466a", "#b0685a");
    context.fillRect(card.x, card.y, card.width, ground - card.y);
    stars(context, 21, card.x, card.y, card.width, 260, 70);
    disc(context, "#c9b98a", 640, 244, 34);
    shape(context, "#3a2a55", [[card.x - 40, ground + 20], [420, 560], [640, 590], [900, 556], [1180, 596], [1440, 552], [1660, ground + 20]], 90);
    crowd(context, 9, card.x, ground - 34, card.width, 3, 17);
    for (const way of [-1, 1]) line(context, "#6d5a86", 13, [[1330, 440], [1330 + way * 92, ground + 10]]);
    paintTent(context, 480, ground + 26, 1.1, "#9b3a44", terrain.sail);
    paintTent(context, 950, ground + 14, 0.6, "#39708c", terrain.sail);
    context.fillStyle = fadeDown(context, ground, card.y + card.height, "#6d4a3a", "#563a30", "#432d29");
    context.fillRect(card.x, ground + 24, card.width, card.y + card.height - ground);
    for (let board = 0; board < 6; board++) line(context, terrain.shadow, 4, [[card.x, ground + 52 + board * 42], [card.x + card.width, ground + 52 + board * 42]]);
    for (let seam = 0; seam < 26; seam++) line(context, terrain.shadow, 3, [[card.x + 30 + 1250 * steady(seam), ground + 54 + (seam % 6) * 42], [card.x + 30 + 1250 * steady(seam), ground + 92 + (seam % 6) * 42]]);
    block(context, "#8b5a3e", card.x - 10, ground + 14, card.width + 20, 20, 8);
    for (const way of [-1, 1]) {
        line(context, "#2c2a35", 11, [0, 0.2, 0.4, 0.6, 0.8, 1].map((share) => hoseAt(way, share)));
        block(context, "#8a7c3f", middle + way * nozzle - 34, nozzleY + 14, 68, standAt - nozzleY - 16, 12);
        for (const band of [0, 1, 2]) block(context, "#8d3a3f", middle + way * nozzle - 34, nozzleY + 30 + band * 36, 68, 15, 5);
        block(context, "#5c5a66", middle + way * nozzle - 12, nozzleY - 6, 24, 26, 8);
    }
};

const drawWheel = (context: Paint, time: number) => {
    const turn = time / 5200;
    context.save();
    context.translate(1330, 440);
    context.rotate(turn);
    drawStill(context, "duel wheel", [0, 0, 300, 300], (still) => {
        for (const [wide, reach] of [[8, 128], [5, 104]]) ring(still, "#c9a6e0", wide, 0, 0, reach);
        for (let spoke = 0; spoke < 8; spoke++) line(still, "#a582c4", 5, [[0, 0], [Math.cos((spoke * Math.PI) / 4) * 128, Math.sin((spoke * Math.PI) / 4) * 128]]);
        for (let light = 0; light < 24; light++) disc(still, light % 2 ? "#ffd76b" : "#ff8f9a", Math.cos((light * Math.PI) / 12) * 116, Math.sin((light * Math.PI) / 12) * 116, 4.5);
        disc(still, "#ffd76b", 0, 0, 13);
    });
    context.restore();
    for (let cabin = 0; cabin < 8; cabin++) {
        const angle = turn + (cabin * Math.PI) / 4;
        const [x, y] = [1330 + Math.cos(angle) * 128, 440 + Math.sin(angle) * 128];
        const colour = ["#ff7a78", "#ffd05c", "#6fd6e6", "#a6e06a"][cabin % 4];
        drawStill(context, `duel cabin ${colour}`, [x, y, 50, 70], (still) => {
            block(still, colour, -16, -2, 32, 26, 10);
            block(still, "rgba(30, 20, 50, 0.45)", -10, 3, 20, 9, 4);
        });
    }
};

const reachOf = (count: number) => 40 + 5 * count;

const drawBalloon = (context: Paint, colour: string, x: number, y: number, count: number, squeeze: number, strained: number, tilt = 0) => {
    const reach = reachOf(count);
    context.save();
    context.translate(x, y);
    context.rotate(tilt);
    context.scale((reach / 100) * (1 + squeeze), (reach / 100) * (1 - squeeze));
    drawStill(context, `duel balloon ${colour} ${Math.round(strained * 4)}`, [0, 0, 220, 240, 104], (still) => {
        const skin = strained ? `color-mix(in srgb, ${colour} ${100 - 9 * Math.round(strained * 4)}%, white)` : colour;
        shape(still, shadeOf(colour, 0.7), [[-13, 10], [-5, -6], [5, -6], [13, 10]], 4);
        disc(still, domed(still, skin, 0, -106, 100), 0, -106, 96, 102);
        disc(still, "rgba(255, 255, 255, 0.55)", -40, -152, 15, 25, 0.6);
        disc(still, "rgba(255, 255, 255, 0.4)", -58, -112, 6, 11, 0.3);
    });
    context.restore();
    return reach;
};

const drawPump = (context: Paint, x: number, press: number) => {
    drawShade(context, x, standAt + 14, 0.9);
    drawStill(context, "duel handle", [x, standAt - 126 + press * 46, 120, 140], (still) => {
        line(still, "#d9dde4", 9, [[0, 4], [0, 60]]);
        block(still, "#3a3944", -46, -8, 92, 16, 8);
    });
    drawStill(context, "duel pump", [x, standAt - 34, 110, 110], (still) => {
        block(still, "#4b4a58", -40, 34, 80, 14, 7);
        block(still, "#d9483f", -19, -46, 38, 84, 10);
        block(still, "#ff8a7c", -13, -40, 9, 70, 4);
        block(still, "#4b4a58", -23, -52, 46, 14, 7);
        disc(still, "#fff3d6", 0, 0, 12);
        line(still, "#4b4a58", 3, [[0, 0], [5, -7]]);
    });
};

export const pump: Kind = {
    title: "Balloon Pump",
    line: "Click to pump but never burst it",

    hide: (random) => {
        const burst = whole(random, 17, 26);
        return [burst, burst - whole(random, 3, 6)];
    },
    tell: (bout, time) => {
        const most = Math.max(...sides.map((side) => clicksBy(bout, side, time)));
        const [burst, strain] = bout.hidden;
        return [most >= burst ? burst : 0, most >= strain ? strain : 0];
    },

    takes: ({ clicks, told: [burst = 0] }, side, time) => time < lasts && isQuick(clicks[side], time) && !(burst && clicks[side].length >= burst),
    click: () => "puff",

    sounds: (bout, time) => {
        const [burst = 0, strain = 0] = bout.told;
        const pops = sides.map((side) => burstAt(bout, side, burst)).filter((pop) => pop <= time);
        return [...(strain ? [[Math.min(...sides.map((side) => burstAt(bout, side, strain))), "creak"] as [number, string]] : []), ...pops.toSorted((one, other) => one - other).map((pop): [number, string] => [pop, "pop"])];
    },

    winner: (bout, time) => {
        const [one, other] = sides.map((side) => burstAt(bout, side, bout.told[0]) <= time);
        if (one || other) return one && other ? null : Number(one);
        if (time < lasts) return undefined;
        const lead = clicksBy(bout, 0, lasts) - clicksBy(bout, 1, lasts);
        return lead ? Number(lead < 0) : null;
    },

    wants: ({ clicks, told: [, strain = 0] }, side, time, luck) => {
        const [own, rival] = [clicks[side], clicks[1 - side].length];
        const brave = strain ? strain + 4 * luck(0) - (own.length > rival ? 2 : 0) : 13 + 13 * luck(1);
        return own.length < Math.max(brave, time > lasts - 1200 && !strain ? rival + 1 : 0) && time >= (own.at(-1) ?? 60) + 160 + 50 * luck(2) + 40 * luck(own.length + 3);
    },

    paint,

    draw: (context, { bout, slots, time, times, ending }) => {
        const age = ending?.age ?? -1;
        const [burst = 0, strain = 0] = bout.told;
        drawWheel(context, time);
        bulbs(context, [card.x, 236], [middle, 214], 74, 15, time);
        bulbs(context, [middle, 214], [card.x + card.width, 236], 74, 15, time);
        const spots = sides.map((side): Spot => {
            const way = wayOf(side);
            const x = middle + way * standOff;
            const colour = lookOf(slots[side]).colour;
            const count = clicksBy(bout, side, times[side]);
            const last = bout.clicks[side].findLast((click) => click <= times[side]) ?? -Infinity;
            const since = times[side] - last;
            const popped = time - burstAt(bout, side, burst);
            const press = hump(since, 190);
            const wins = ending !== null && ending.winner === side;
            const loses = ending !== null && ending.winner === 1 - side;
            const strained = strain ? clamp((count - strain + 2) / 5, 0, 1) : 0;
            const shown = popped >= 0 ? count : count - 1 + (count ? springy(since) : 1);
            const base: Spot = [middle + way * nozzle, nozzleY];
            drawPump(context, middle + way * pumpOff, press);
            if (since < 150) {
                const [[lumpX, lumpY], [nextX, nextY]] = [hoseAt(way, 0.94 * (since / 150)), hoseAt(way, 0.94 * (since / 150) + 0.05)];
                context.save();
                context.translate(lumpX, lumpY);
                context.rotate(Math.atan2(nextY - lumpY, nextX - lumpX));
                drawStill(context, "duel lump", [0, 0, 44, 32], (still) => disc(still, "#2c2a35", 0, 0, 15, 10));
                context.restore();
            }
            if (popped >= 0) {
                const reach = reachOf(count);
                drawBurst(context, base[0], base[1] - reach, reach * 2, colour, popped / 460, 18);
                for (let shred = 0; shred < 16; shred++) {
                    const share = clamp(popped / (620 + 380 * steady(shred)), 0, 1);
                    if (share >= 1) continue;
                    const angle = (shred / 16) * Math.PI * 2 + steady(shred + 5);
                    const far = reach * (0.7 + 1.5 * (1 - (1 - share) ** 3) * (0.5 + steady(shred + 9)));
                    context.save();
                    context.translate(base[0] + Math.cos(angle) * far, base[1] - reach + Math.sin(angle) * far + 300 * share ** 2);
                    context.rotate(angle + share * 9 * (steady(shred + 20) - 0.5));
                    drawStill(context, `duel shred ${colour}`, [0, 0, 60, 40], (still) => shape(still, colour, [[-20, -7], [-4, -13], [18, -6], [22, 6], [2, 9], [-16, 8]], 8));
                    context.restore();
                }
                drawStamp(context, "Pop", base[0], base[1] - reach, popped, sizes.title, colours.danger, 900);
            } else if (loses && age > 260) {
                const share = clamp((age - 260) / 900, 0, 1);
                const flownAt = (part: number) => [base[0] + way * (120 * part + 150 * Math.sin(part * 9) * part), base[1] - 40 * Math.min(1, part * 12) - 420 * part - 60 * Math.sin(part * 14), way * 12.4 * part] as const;
                for (let puff = 5; puff > 0; puff--) {
                    const part = share - puff * 0.03;
                    if (part <= 0) continue;
                    const [x, y, turn] = flownAt(part);
                    drawFume(context, "#ffffff", puff, x - Math.sin(turn) * puff * 9, y + Math.cos(turn) * puff * 9, 0.2 + 0.13 * puff, (1 - share) * (1 - puff * 0.15));
                }
                const [flyX, flyY, turn] = flownAt(share);
                if (share < 1) drawBalloon(context, colour, flyX, flyY, shown * (1 - share) - 6 * share, 0.12 * Math.sin(share * 40), strained * (1 - share), turn);
            } else {
                const lifted = wins && age > 300 ? age - 300 : 0;
                const rise = 34 * ease(lifted / 500) + 7 * Math.sin(lifted / 260);
                const breath = strained * 0.018 * Math.sin(time / 120);
                if (lifted) line(context, "#f4f4f4", 3, [[base[0], base[1] + 4], [base[0] + 5 * Math.sin(lifted / 200), base[1] - rise / 2], [base[0], base[1] - rise + 6]]);
                if (strained && !ending) drawGlow(context, base[0], base[1] - reachOf(shown), reachOf(shown) * (1.7 + 0.15 * Math.sin(time / 120)), colours.danger);
                const reach = drawBalloon(context, colour, base[0], base[1] - rise, shown, 0.075 * hump(since, 240) * (count % 2 ? 1 : -1) + breath, strained, Math.sin(time / 700 + side * 2) * 0.03);
                if (count) {
                    context.save();
                    context.translate(base[0], base[1] - rise - reach * 1.06);
                    context.scale(1 + 0.3 * hump(since, 200), 1 + 0.3 * hump(since, 200));
                    drawText(context, String(count), 0, 0, { size: sizes.display, weight: 700, align: "center" });
                    context.restore();
                }
            }
            const [near, far] = [-26 + press * 18, -29 + press * 11];
            const pumping: Pose = { size: 1.3, lean: way * (-0.06 - 0.12 * press), stretch: 1 - 0.1 * press, hands: way < 0 ? [[56, near], [100, far]] : [[-100, far], [-56, near]] };
            const blown = popped >= 0 ? ease(popped / 420) : 0;
            drawShade(context, x + way * 100 * blown, standAt + 4 + 18 * blown, 1.3);
            const spot = popped >= 0
                ? drawFighter(context, slots[side], x + way * 12 * blown, standAt - 8 * blown, { mood: "bump", size: 1.3, lean: way * 1.25 * blown, lift: 70 * hump(popped, 420), hands: [[-62, -30], [62, -30]], feet: [[-34, -12], [34, -12]] })
                : drawFighter(context, slots[side], x, standAt, wins || loses ? turned(pumping, wins ? { size: 1.3, ...cheer(age, 200) } : { mood: "lose", size: 1.3, lean: way * 0.12, hands: [[-50, 34], [50, 34]] }, ease(age / 200)) : pumping);
            return spot;
        });
        context.globalAlpha *= ease(time / fadeFor) * (1 - ease((ending?.age ?? 0) / fadeFor));
        if (context.globalAlpha > 0) drawPlate(context, String(Math.max(1, Math.ceil((lasts - time) / 1000))), middle, 276, sizes.heading);
        return [spots[0], spots[1]];
    },
};

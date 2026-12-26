import { clamp } from "../../Geometry.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { block, cloud, disc, fadeDown, line, oak, ring, shape } from "../../Scenery.ts";
import { alpha, colours, countText, drawPlate, ease, fadeFor, sizes, swell, terrain } from "../../Theme.ts";
import { drawBurst, steady } from "../../Toon.ts";
import { drawAlong, drawDrops, drawPool, drawStill } from "../../Toy/TrailProps.ts";
import { drawFume } from "../Props.ts";
import type { Bout, Kind, Pose, Shown } from "./Stage.ts";
import { bodySize, card, cheer, clicksBy, drawFighter, drawShade, hump, isQuick, legs, middle, sides, sprig, springy, turned, wading, wayOf } from "./Stage.ts";

const lasts = 5000;
const ahead = 10;
const pull = 17;

const leadIn = (bout: Bout, time: number) => clicksBy(bout, 0, time) - clicksBy(bout, 1, time);

const ground = 610;
const standAt = 742;
const [holds, stands, ends] = [190, 327, 442];
const pit = { x: middle, y: 806, wide: 176, tall: 62 };
const mud = "#7b4824";

const paintBarn = (context: Paint, x: number, y: number) => {
    block(context, "#7e3a30", x - 92, y - 132, 184, 132, 6);
    for (let board = 1; board < 9; board++) line(context, terrain.shadow, 3, [[x - 92 + board * 20, y - 128], [x - 92 + board * 20, y - 4]]);
    shape(context, "#5a4a48", [[x - 116, y - 124], [x - 78, y - 188], [x, y - 222], [x + 78, y - 188], [x + 116, y - 124]], 14);
    shape(context, "#7e3a30", [[x - 84, y - 128], [x - 60, y - 172], [x, y - 200], [x + 60, y - 172], [x + 84, y - 128]], 10);
    block(context, terrain.sail, x - 46, y - 86, 92, 86, 6);
    block(context, "#7e3a30", x - 39, y - 79, 78, 79, 4);
    for (const way of [-1, 1]) line(context, terrain.sail, 7, [[x - way * 36, y - 76], [x + way * 36, y - 4]]);
    block(context, terrain.sail, x - 24, y - 168, 48, 40, 6);
    block(context, colours.chrome, x - 18, y - 162, 36, 30, 4);
    block(context, terrain.crop, x - 16, y - 144, 32, 14, 6);
};

const paint = (context: Paint) => {
    context.fillStyle = fadeDown(context, card.y, ground, "#33709c", "#5a90a8", "#8ea58a");
    context.fillRect(card.x, card.y, card.width, ground - card.y);
    for (const [x, y, size] of [[430, 280, 1], [820, 350, 0.7], [1120, 268, 1.1], [1500, 340, 0.9]]) cloud(context, alpha(terrain.sail, 0.6), x, y, size);
    shape(context, "#4d7550", [[card.x - 60, ground + 30], [420, 540], [640, 512], [860, 560], [1010, ground + 30]], 120);
    shape(context, "#557d4e", [[880, ground + 40], [1100, 536], [1320, 500], [1540, 530], [1700, ground + 40]], 120);
    for (const [x, y, size] of [[600, 566, 0.7], [662, 572, 0.55], [1330, 560, 0.7], [1400, 562, 0.6]]) oak(context, x, y, size);
    block(context, terrain.meadow, card.x, ground, card.width, card.y + card.height - ground, 0);
    context.fillStyle = fadeDown(context, ground, card.y + card.height, "#54803f", "#45703a", "#3a6236");
    context.fillRect(card.x, ground, card.width, card.y + card.height - ground);
    paintBarn(context, 462, 636);
    shape(context, "#8b8371", [[1474, 636], [1492, 440], [1520, 440], [1538, 636]], 10);
    shape(context, "#7e3a30", [[1482, 452], [1506, 410], [1530, 452]], 8);
    for (let post = 0; post < 12; post++) block(context, terrain.sail, card.x + 296 + post * 78, ground + 2, 13, 58, 6);
    for (const rail of [16, 38]) block(context, terrain.sail, card.x + 280, ground + rail, 890, 9, 4);
    for (const [x, y] of [[372, 700], [410, 706], [1566, 696]]) {
        block(context, terrain.crop, x - 34, y - 42, 68, 42, 12);
        for (const band of [-14, 14]) line(context, terrain.thatch, 4, [[x + band, y - 40], [x + band, y - 3]]);
    }
    for (let grass = 0; grass < 44; grass++) sprig(context, terrain.leaf, card.x + 20 + 1260 * steady(grass + 11), 690 + 206 * steady(grass + 51), 0.9 + 0.7 * steady(grass + 91), grass);
    for (let flower = 0; flower < 26; flower++) {
        const [x, y] = [card.x + 20 + 1260 * steady(flower + 131), 700 + 190 * steady(flower + 171)];
        if (Math.abs(x - pit.x) < pit.wide + 30) continue;
        const [petals, size] = [4 + (flower % 3), 0.75 + 0.5 * steady(flower + 211)];
        for (let petal = 0; petal < petals; petal++) {
            const angle = (petal / petals) * Math.PI * 2 + flower;
            disc(context, [terrain.sail, "#8a5a72", "#8d7a3a"][petals - 4], x + Math.cos(angle) * 5 * size, y + Math.sin(angle) * 5 * size, (20 / petals) * size * 0.9);
        }
        disc(context, petals === 6 ? "#7a4a34" : terrain.gold, x, y, 3.5 * size);
    }
    disc(context, "#3f5f31", pit.x, pit.y - 2, pit.wide + 20, pit.tall + 14);
    disc(context, "#2e1f15", pit.x, pit.y, pit.wide, pit.tall);
    disc(context, "#3e2a1c", pit.x, pit.y + 5, pit.wide - 12, pit.tall - 9);
    for (let blot = 0; blot < 9; blot++) disc(context, blot % 2 ? "#4d3625" : "#2e1f15", pit.x + (steady(blot + 5) - 0.5) * 250, pit.y + (steady(blot + 25) - 0.5) * 66, 12 + 16 * steady(blot + 45), 5 + 5 * steady(blot + 65));
    for (const reach of [-1, 1]) {
        const mark = middle + reach * ahead * pull;
        block(context, "#d9483f", mark - 4, pit.y - 96, 8, 56, 4);
        shape(context, "#ffd34d", [[mark + 2, pit.y - 96], [mark + 34, pit.y - 84], [mark + 2, pit.y - 72]], 5);
    }
};

const drawMill = (context: Paint, time: number) => {
    context.save();
    context.translate(1506, 446);
    context.rotate(time / 1500);
    drawStill(context, "duel mill", [0, 0, 220, 220], (still) => {
        for (let sail = 0; sail < 4; sail++) {
            still.save();
            still.rotate((sail * Math.PI) / 2);
            line(still, "#8a6238", 6, [[0, 0], [0, -100]]);
            block(still, "#f6f1e2", 3, -98, 26, 68, 5);
            for (const slat of [-80, -62, -46]) line(still, "#cbbf9f", 3, [[5, slat], [26, slat]]);
            still.restore();
        }
        disc(still, "#8a6238", 0, 0, 11);
    });
    context.restore();
};

const drawPig = (context: Paint, time: number, glad: number) => {
    const chew = Math.sin(time / 260) * 2;
    const jump = Math.abs(Math.sin(time / 150)) * 22 * glad;
    drawStill(context, "duel pig", [1006, 634 - jump, 130, 110], (still) => {
        for (const leg of [-24, -8, 14, 28]) block(still, "#e58aa0", leg - 6, 14, 12, 24, 5);
        disc(still, "#f6a3b6", 0, 0, 42, 30);
        disc(still, "#f9b6c5", -4, -8, 28, 14);
        ring(still, "#f6a3b6", 5, 45, -8, 8);
        shape(still, "#e58aa0", [[-46, -28], [-30, -40], [-26, -20]], 6);
        shape(still, "#e58aa0", [[-26, -30], [-10, -38], [-12, -18]], 6);
        disc(still, "#f9b6c5", -34, -8, 24, 22);
    });
    drawStill(context, "duel snout", [960, 628 - jump + chew, 40, 40], (still) => {
        disc(still, "#e58aa0", 0, 0, 12, 10);
        for (const nostril of [-4, 4]) disc(still, "#a94f68", nostril, 0, 2.5, 3.5);
    });
};

export const tug: Kind = {
    title: "Tug of War",
    line: "Click as fast as you can",
    fall: [430, "splat"],

    takes: ({ clicks }, side, time) => time < lasts && isQuick(clicks[side], time),
    click: () => "dig",

    winner: (bout, time) => {
        const lead = leadIn(bout, Math.min(time, lasts));
        if (time < lasts && Math.abs(lead) < ahead) return undefined;
        return lead ? Number(lead < 0) : null;
    },

    wants: ({ clicks }, side, time, luck) => time >= (clicks[side].at(-1) ?? 60) + 150 + 60 * luck(0) + 40 * luck(clicks[side].length + 1),

    paint,

    draw: (context, { bout, slots, time, times, ending }: Shown) => {
        const age = ending?.age ?? -1;
        const loser = ending && ending.winner !== null ? 1 - ending.winner : -1;
        const hauled = sides.map((side) => bout.clicks[side].reduce((sum, click) => sum + springy(times[side] - click), 0));
        const held = clamp((hauled[1] - hauled[0]) * pull, -ahead * pull - 18, ahead * pull + 18) + Math.sin(time / 300) * 3;
        const shift = loser < 0 ? held : held + (wayOf(1 - loser) * (ahead * pull + 30) - held) * ease(age / 380);
        drawMill(context, time);
        drawPig(context, time, Number(age > 400));
        const ropeY = standAt - 58;
        const lying = loser < 0 ? 0 : clamp((age - 40) / 300, 0, 1) ** 2;
        const dropped = (y: number, to: number) => y + (to - y) * lying;
        const [left, right] = sides.map((side) => middle + wayOf(side) * ends + shift);
        const mid = [middle + shift, dropped(ropeY + 5 + Math.sin(time / 90) * 1.5, standAt + 14)];
        const rope: Spot[] = [[left, dropped(ropeY + 14, standAt + 22)], [middle - holds + shift, dropped(ropeY, standAt + 4)], [mid[0], mid[1]], [middle + holds + shift, dropped(ropeY, standAt + 2)], [right, dropped(ropeY + 14, standAt + 20)]];
        if (!drawAlong(context, "duel rope", rope, 40)) {
            for (const [colour, wide] of [["#7b5527", 15], ["#d8a962", 10]] as const) line(context, colour, wide, rope);
            if (!lying) for (let twist = -7; twist <= 7; twist++) line(context, "#a87a3a", 3, [[middle + shift + twist * 24 - 4, ropeY + 6], [middle + shift + twist * 24 + 4, ropeY - 2]]);
        }
        swell(context, mid[0], mid[1], 1, () => drawStill(context, "duel ribbon", [0, 20, 50, 90], (still) => {
            block(still, "#e5463d", -12, -33, 24, 26, 9);
            shape(still, "#ff6a5c", [[-9, -10], [9, -10], [14, 34], [1, 20], [-12, 34]], 5);
        }), 0.07 * Math.sin(time / 170) * (1 - lying) - 1.3 * lying);
        const spots = sides.map((side): Spot => {
            const way = wayOf(side);
            const x = middle + way * stands + shift;
            const clicks = bout.clicks[side];
            const last = clicks.findLast((click) => click <= times[side]) ?? -Infinity;
            const count = clicksBy(bout, side, times[side]);
            const heave = hump(times[side] - last, 170);
            const step = Math.sin((count + springy(times[side] - last)) * Math.PI) * 15;
            const [lean, stretch] = [way * (0.3 + 0.17 * heave), 1 - 0.07 * heave];
            const grip = (off: number): Spot => {
                const [along, up] = [-way * off, ropeY - standAt + (14 * (stands - off - holds)) / (ends - holds)];
                return [(along * Math.cos(lean) + up * Math.sin(lean)) / (1.35 * (2 - stretch)), (up * Math.cos(lean) - along * Math.sin(lean)) / (1.35 * stretch) + legs + bodySize];
            };
            const pulling: Pose = { size: 1.35, lean, stretch, hands: way < 0 ? [grip(54), grip(103)] : [grip(103), grip(54)], feet: [[-22 - step - way * 12, 0], [22 + step - way * 12, 0]] };
            if (loser === 1 - side) {
                drawShade(context, x, standAt + 6, 1.35);
                return drawFighter(context, slots[side], x, standAt, turned(pulling, { size: 1.35, ...cheer(age, 300) }, ease(age / 200)));
            }
            if (loser !== side) {
                drawShade(context, x, standAt + 6, 1.35);
                for (const puff of [0, 1, 2]) drawFume(context, "#e9dfc4", puff, x + way * (54 + puff * 20 + 26 * heave), standAt - 6 - puff * 8 * heave, (0.8 - 0.12 * puff) * (0.5 + 0.5 * heave), heave * 0.9);
                return drawFighter(context, slots[side], x, standAt, pulling);
            }
            const flight = clamp((age - 60) / 370, 0, 1);
            if (flight < 1) return drawFighter(context, slots[side], x + (middle + way * 40 - x) * flight, standAt + 56 * flight, { mood: "bump", size: 1.35, lean: way * 0.3 - way * 1.9 * flight, lift: 130 * hump(flight, 1), hands: [[-70, -30], [70, -30]], feet: [[-30, -8], [30, -14]] });
            const sat = Math.sin((age - 430) / 260) * 4;
            let spot: Spot = [middle + way * 40, pit.y];
            wading(context, spot[0], pit.y + 14, 88, 18, () => {
                spot = drawFighter(context, slots[side], spot[0], pit.y + 24 + sat, { mood: "lose", size: 1.35, feet: null, turn: Math.sin(age / 340) * 0.08, hands: [[-60, -6 + sat * 2], [60, -6 - sat * 2]] });
                for (const [blotX, blotY, blot] of [[-42, 6, 12], [26, -40, 10], [44, 14, 9], [-30, -36, 7]]) swell(context, spot[0] + blotX, spot[1] + blotY, blot / 12, () => drawStill(context, "prop drop #5b3419", [0, 0, 32, 32], (still) => disc(still, "#5b3419", 0, 0, 12)));
            });
            drawPool(context, "mud", mud, spot[0], pit.y + 14, 88, 19);
            return spot;
        });
        if (loser >= 0) drawDrops(context, ["prop drop #7b4824", "prop drop #5b3419", "prop drop #87512b"], middle + wayOf(loser) * 40, pit.y, 210, 270, 17, (age - 430) / 760, 22);
        context.save();
        context.globalAlpha *= ease(time / fadeFor) * (1 - ease(age / fadeFor));
        if (age < fadeFor && time >= 0) {
            drawPlate(context, String(Math.max(1, Math.ceil((lasts - time) / 1000))), middle, 300, sizes.heading);
            for (const side of sides) drawPlate(context, countText(clicksBy(bout, side, times[side]), "Click"), middle + wayOf(side) * 520, card.y + card.height - 92, sizes.title);
        }
        context.restore();
        if (loser >= 0) drawBurst(context, middle + shift, ropeY, 90, "#ffffff", age / 260, 10);
        return [spots[0], spots[1]];
    },
};

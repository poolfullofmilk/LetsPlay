import { clamp, mix } from "../../Geometry.ts";
import { drawShape, hatShare, wornBy } from "../../Players.ts";
import { whole } from "../../Random.ts";
import { grace, lead } from "../../Rounds.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { block, disc, fadeDown, line, ring, rocks, shape } from "../../Scenery.ts";
import { alpha, colours, drawGlow, drawText, ease, sizes, terrain } from "../../Theme.ts";
import { drawBurst, drawHat, hats, steady } from "../../Toon.ts";
import { drawStill } from "../../Toy/TrailProps.ts";
import { drawFume } from "../Props.ts";
import type { Bout, Kind, Pose, Shown } from "./Stage.ts";
import { bodySize, card, cheer, drawFighter, drawShade, drawStamp, hump, middle, sides, sprig, springy, turned, wayOf } from "./Stage.ts";

const most = 3;
const toWin = 2;
const patience = 2000;
const rest = 600;

interface Round {
    start: number;
    bell: number;
    shots: readonly number[];
    until: number;
    won: number | null;
}

const roundsOf = ({ told, clicks }: Bout, time: number): Round[] => {
    const rounds: Round[] = [];
    for (let start = 0; rounds.length < most && start <= time && Math.max(...winsOf(rounds)) < toWin; start = rounds.at(-1)!.until + grace + rest) {
        const bell = told[rounds.length] ?? Infinity;
        const shots = clicks.map((each) => each.find((click) => click >= start) ?? Infinity);
        const first = Math.min(...shots);
        const quicker = Number(shots[1] < shots[0]);
        rounds.push({ start, bell, shots, until: Math.min(first, bell + patience), won: shots[0] === shots[1] || first > bell + patience ? null : first < bell ? 1 - quicker : quicker });
    }
    return rounds;
};

const winsOf = (rounds: readonly Round[], time = Infinity) => sides.map((side) => rounds.filter(({ until, won }) => won === side && time >= until).length);

const ground = 640;
const standAt = 806;
const standOff = 350;
const tall = 1.5;
const tower: Spot = [middle, 372];

const paintShop = (context: Paint, x: number, wide: number, high: number, wall: string, trim: string, sign: string) => {
    const base = ground + 62;
    block(context, wall, x - wide / 2, base - high, wide, high, 10);
    for (let board = 1; board < 9; board++) line(context, terrain.shadow, 3, [[x - wide / 2 + 6, base - high + (high * board) / 9], [x + wide / 2 - 6, base - high + (high * board) / 9]]);
    block(context, trim, x - wide / 2 - 12, base - high - 16, wide + 24, 26, 12);
    block(context, terrain.timber, x - wide / 2 + 24, base - high + 30, wide - 48, 58, 14);
    drawText(context, sign, x, base - high + 60, { size: sizes.heading, weight: 700, align: "center", colour: terrain.sail });
    for (const side of [-1, 1]) {
        block(context, terrain.water, x + side * wide * 0.32 - 24, base - high + 118, 48, 54, 10);
        block(context, trim, x + side * wide * 0.32 - 28, base - high + 168, 56, 9, 4);
    }
    block(context, colours.chrome, x - 34, base - 112, 68, 112, [16, 16, 0, 0]);
    for (const side of [-1, 1]) block(context, trim, x + side * 17 - 15, base - 84, 30, 50, 8);
    block(context, trim, x - wide / 2 - 24, base - 132, wide + 48, 18, 9);
    for (const side of [-1, 1]) block(context, terrain.timber, x + side * (wide / 2 + 8) - 6, base - 118, 12, 122, 5);
    block(context, terrain.plank, x - wide / 2 - 24, base - 4, wide + 48, 18, 8);
};

const paintCactus = (context: Paint, x: number, y: number, size: number) => {
    line(context, terrain.frond, 26 * size, [[x, y], [x, y - 104 * size]]);
    line(context, terrain.frond, 18 * size, [[x, y - 40 * size], [x - 34 * size, y - 44 * size], [x - 34 * size, y - 74 * size]]);
    line(context, terrain.frond, 18 * size, [[x, y - 56 * size], [x + 32 * size, y - 60 * size], [x + 32 * size, y - 92 * size]]);
    for (const along of [-6, 5]) line(context, terrain.leaf, 3, [[x + along * size, y - 8 * size], [x + along * size, y - 102 * size]]);
    disc(context, terrain.bloom, x, y - 118 * size, 8 * size);
};

const paint = (context: Paint) => {
    context.fillStyle = fadeDown(context, card.y, ground, "#2f6796", "#5f8a9c", "#a5946a");
    context.fillRect(card.x, card.y, card.width, ground - card.y);
    drawGlow(context, 1250, 268, 190, "#d9c07a");
    disc(context, "#e0cd8d", 1250, 268, 42);
    for (const [x, wide, high, tone] of [[610, 210, 150, "#7f4f42"], [760, 150, 96, "#8d5b48"], [1220, 260, 128, "#7f4f42"], [1110, 130, 84, "#8d5b48"]] as const) {
        shape(context, tone, [[x - wide / 2 - 40, ground + 10], [x - wide / 2, ground - high * 0.6], [x - wide / 2 + 14, ground - high], [x + wide / 2 - 14, ground - high], [x + wide / 2, ground - high * 0.6], [x + wide / 2 + 46, ground + 10]], 18);
        for (const up of [0.36, 0.66]) line(context, terrain.shadow, 6, [[x - wide / 2 - 4, ground - high * up], [x + wide / 2 + 4, ground - high * up]]);
    }
    context.fillStyle = fadeDown(context, ground, card.y + card.height, "#a37d4c", "#8f6a3e", "#77552f");
    context.fillRect(card.x, ground, card.width, card.y + card.height - ground);
    for (const bend of [-1, 1]) for (const rut of [40, 92]) line(context, "rgba(70, 45, 20, 0.28)", 9, [[middle + bend * rut * 0.7, ground + 34], [middle + bend * rut * 1.4, 760], [middle + bend * rut * 2.6, 910]]);
    paintShop(context, 440, 210, 300, "#7d4c36", "#a3623f", "Saloon");
    paintShop(context, 1484, 206, 270, "#6f6455", "#8f8069", "Bank");
    const [x, y] = tower;
    block(context, "#857a5e", x - 150, ground - 92, 300, 122, 12);
    shape(context, terrain.tile, [[x - 178, ground - 84], [x - 126, ground - 132], [x + 126, ground - 132], [x + 178, ground - 84]], 12);
    block(context, "#8f8466", x - 74, y - 62, 148, ground + 30 - y + 62, 12);
    shape(context, terrain.tile, [[x - 96, y - 52], [x - 20, y - 122], [x + 20, y - 122], [x + 96, y - 52]], 14);
    block(context, colours.chrome, x - 46, y - 30, 92, 104, [46, 46, 8, 8]);
    block(context, terrain.tile, x - 58, y + 74, 116, 14, 7);
    block(context, terrain.timber, x - 30, ground - 52, 60, 82, [30, 30, 0, 0]);
    for (const side of [-1, 1]) block(context, terrain.water, x + side * 112 - 16, ground - 62, 32, 44, [16, 16, 4, 4]);
    paintCactus(context, 712, 876, 0.74);
    paintCactus(context, 1212, 886, 0.56);
    for (const [spotX, spotY, size] of [[350, 880, 1.7], [900, 878, 1.2], [1575, 872, 1.8]]) rocks(context, spotX, spotY, size, "#7a5a3a", "#94713f");
    for (let grass = 0; grass < 16; grass++) sprig(context, "#8f8443", card.x + 40 + 1220 * steady(grass + 3), 700 + 190 * steady(grass + 33), 0.9 + steady(grass + 70), grass);
};

const drawBell = (context: Paint, age: number) => {
    const swing = age < 0 ? 0 : 0.75 * Math.sin(age / 95) * Math.exp(-age / 900);
    const [x, y] = tower;
    if (age >= 0 && age < 700) for (const late of [0, 160, 320]) {
        const share = clamp((age - late) / 380, 0, 1);
        if (share > 0 && share < 1) ring(context, alpha("#fff3c4", 0.85 * (1 - share)), 9 * (1 - share) + 3, x, y + 20, 60 + 210 * share);
    }
    context.save();
    context.translate(x, y - 22);
    context.rotate(swing);
    drawStill(context, "duel bell", [0, 34, 130, 130], (still) => {
        line(still, "#5a4a30", 7, [[0, -40], [0, -24]]);
        disc(still, "#a9741d", 0, 34, 9);
        shape(still, "#e0a32f", [[-13, -26], [13, -26], [25, 8], [38, 28], [-38, 28], [-25, 8]], 14);
        line(still, "#ffd976", 6, [[-11, -14], [-19, 12]]);
        line(still, "#b57f22", 6, [[-34, 27], [34, 27]]);
    });
    context.restore();
    if (age >= 0 && age < 420) {
        drawGlow(context, x, y + 16, 330 * (1 - age / 420), "#ffe08a");
        drawBurst(context, x, y + 16, 190, "#ffe08a", age / 420, 14);
    }
};

const drawGun = (context: Paint, [x, y]: Spot, aim: number, way: number) => {
    context.save();
    context.translate(x, y);
    context.scale(-way, 1);
    context.rotate(aim);
    drawStill(context, "duel popgun", [12, 4, 90, 70], (still) => {
        shape(still, "#8a5230", [[-22, 0], [-6, -2], [-4, 26], [-20, 26]], 7);
        block(still, "#d8453c", -22, -14, 38, 20, 9);
        block(still, "#f2b63c", 11, -11, 22, 14, 7);
        block(still, "#c98d1f", 30, -14, 9, 20, 4);
        line(still, "#ff8d80", 4, [[-14, -8], [4, -8]]);
    });
    context.restore();
};

const drawCork = (context: Paint, x: number, y: number, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    drawStill(context, "duel cork", [0, 0, 40, 40], (still) => {
        block(still, "#b9834c", -12, -8, 24, 16, 6);
        block(still, "#dcae76", -9, -6, 12, 5, 2);
    });
    context.restore();
};

const drawWeed = (context: Paint, time: number) => {
    const share = ((time + 5200) / 8200) % 1;
    const [x, hop] = [card.x + card.width + 80 - share * (card.width + 160), Math.abs(Math.sin(share * 21))];
    drawShade(context, x, 742, 0.7, 0.8 - hop * 0.4);
    context.save();
    context.translate(x, 716 - hop * 34);
    context.rotate(-share * 26);
    drawStill(context, "duel tumbleweed", [0, 0, 80, 80], (still) => {
        for (let twig = 0; twig < 9; twig++) ring(still, twig % 2 ? "#a77f45" : "#c79a58", 3.5, (steady(twig) - 0.5) * 14, (steady(twig + 9) - 0.5) * 14, 12 + 14 * steady(twig + 20), 9 + 15 * steady(twig + 30), twig);
    });
    context.restore();
};

const drawDuelist = (context: Paint, { slots, time, times, ending }: Shown, side: number, { start, bell, shots, until, won }: Round, isBald: boolean): Spot => {
    const way = wayOf(side);
    const inner = 1 - side;
    const shotAge = shots[side] <= times[side] ? times[side] - shots[side] : -1;
    const since = time - until - grace;
    const loses = since >= 0 && won === 1 - side;
    const wins = since >= 0 && won === side;
    const early = until < bell;
    const drops = isBald && !loses ? 1 - ease((time - start) / 220) : 0;
    const x = middle + way * standOff;
    const shown = ending ? 1 : 1 - ease((since - rest + 160) / 160);
    const drawn = springy(shotAge) * shown;
    const breath = Math.sin(time / 420 + side * 2) * 0.012;
    const own = wornBy(slots[side]);
    const hat = own.hat || hats.indexOf("Cowboy");
    const down = loses && ending ? ease((ending.age - 60) / 380) : 0;
    const aimed: Spot = [-way * mix(50 + 44 * drawn, 26, down), mix(24 - 30 * drawn - 26 * hump(shotAge, 240), 58, down)];
    const other: Spot = [way * (62 - 40 * down), 14 + 6 * Math.sin(time / 420) + 18 * down];
    const hands: readonly [Spot, Spot] = inner ? [other, aimed] : [aimed, other];
    const aim = mix(Math.PI / 2 - (Math.PI / 2) * drawn - 0.5 * hump(shotAge, 240) + (early ? 0.5 * drawn : 0), Math.PI / 2, down);
    const pose: Pose = {
        mood: loses ? "bump" : undefined,
        size: tall,
        lean: way * (0.05 + 0.12 * hump(shotAge, 260) + (loses ? 0.24 * hump(since, 420) : 0) + 1.42 * down),
        stretch: 1 + breath - 0.09 * hump(shotAge, 200) - (loses ? 0.12 * hump(since, 220) : 0),
        lift: loses && ending ? 46 * hump(ending.age - 60, 380) : wins && !ending ? 26 * hump(since - 80, 320) : 0,
        hands,
        hat: loses || drops ? 0 : hat,
        held: (held) => drawGun(held, hands[inner], aim, way),
    };
    drawShade(context, x + way * 26 * down, standAt + 4, tall);
    const cheers = wins && ending ? turned(pose, { ...pose, ...cheer(ending.age, 200), lean: 0, hands: inner ? [[-54, -46], [54, -58]] : [[-54, -58], [54, -46]] }, ease(ending.age / 200)) : pose;
    const stood = wins && ending ? { ...cheers, held: (held: Paint) => drawGun(held, cheers.hands![inner], mix(aim, -1.2, ease(ending.age / 200)), way) } : pose;
    const spot = drawFighter(context, slots[side], x - way * 84 * down, standAt - 12 * down, stood);
    const flown = clamp(since / 620, 0, 1);
    context.save();
    context.globalAlpha *= loses ? 1 : drops && 1 - drops ** 3;
    context.translate(x + way * (loses ? 20 + (ending ? 14 : 150) * flown : 6), standAt - 148 + (ending ? 66 : 126) * flown ** 2 - 190 * Math.sin(flown * Math.PI) - 130 * drops);
    context.rotate(way * (loses ? flown * Math.PI * 2 + 0.12 : 0.05));
    context.scale(shown, shown);
    drawStill(context, `duel hat ${hat}`, [0, -18, 190, 150], (still) => drawHat(still, hat, 0, 0, bodySize * tall * hatShare));
    context.restore();
    if (loses) drawBurst(context, x, standAt - 170, 110, "#ffffff", since / 300, 10);
    else if (start && time - start < 260) drawBurst(context, spot[0], spot[1] - 60, 50, "#ffe08a", (time - start) / 260, 6);
    if (shotAge >= 0) {
        const mouth: Spot = [x - way * (96 + 52) * tall * 0.94, standAt - 118 * tall * 0.94];
        const flight = shotAge / grace;
        const hits = shots[side] === until && !early;
        if (hits && flight < 1) drawCork(context, mouth[0] + (middle - way * (standOff - 30) - mouth[0]) * flight, mouth[1] - 34 * flight, flight * 9);
        if (!hits) {
            const drop = clamp(shotAge / 520, 0, 1);
            drawCork(context, mouth[0] - way * (early ? 70 : 260) * drop, mouth[1] + (standAt + 6 - mouth[1]) * drop ** 2 - (early ? 40 : 150) * Math.sin(drop * Math.PI), drop * 11);
        }
        for (let puff = 0; puff < 5; puff++) {
            const share = clamp((shotAge - puff * 24) / 460, 0, 1);
            if (share > 0 && share < 1) drawFume(context, "#ffffff", puff, mouth[0] - way * (18 + 44 * share) * steady(puff + 4), mouth[1] - 46 * share * steady(puff + 9) + (steady(puff) - 0.5) * 26, 0.4 + share, Math.min(1, share * 12) * (1 - share));
        }
        const lasts = until + grace + rest - lead - shots[side];
        if (shotAge < lasts) {
            const text = early ? "Too Early" : `${((shots[side] - bell) / 1000).toFixed(2)}s`;
            drawStamp(context, text, x, standAt - 272 - 66 * ease((ending?.age ?? 0) / 200), shotAge, sizes.title, early ? colours.danger : undefined, lasts);
        }
    }
    return spot;
};

export const draw: Kind = {
    title: "Quick Draw",
    line: "Wait for the bell and click first",
    fall: [300, "bump"],

    hide: (random) => Array.from({ length: most }, () => whole(random, 500, 1400)),
    tell: (bout, time) => roundsOf(bout, time - lead).flatMap(({ start, until }, round) => bout.told[round] ?? (time >= start + bout.hidden[round] || until < Infinity ? start + bout.hidden[round] : [])),

    takes: (bout, side, time) => {
        const { shots, until } = roundsOf(bout, time).at(-1)!;
        return shots[side] === Infinity && time < until + grace;
    },
    click: (bout, _, time) => (time < roundsOf(bout, time).at(-1)!.bell ? "miss" : "shot"),

    sounds: (bout, time) => roundsOf(bout, time).flatMap(({ bell, until, won }): [number, string][] => [...(bell < Infinity ? [[Math.min(bell, until), bell <= until ? "bell" : "drop"] as [number, string]] : []), ...(time >= until + grace ? [[until + grace, won === null ? "slow" : "snap"] as [number, string]] : [])]),

    winner: (bout, time) => {
        const rounds = roundsOf(bout, time);
        const [one, other] = winsOf(rounds, time);
        if (Math.max(one, other) < toWin && (rounds.length < most || time < rounds.at(-1)!.until)) return undefined;
        return one === other ? null : Number(other > one);
    },

    wants: (bout, side, time, luck) => {
        const rounds = roundsOf(bout, time);
        const { start, bell, shots } = rounds.at(-1)!;
        return shots[side] === Infinity && time >= (luck(rounds.length * 2) < 0.08 ? start + 450 : bell + 190 + 170 * luck(rounds.length * 2 + 1));
    },

    paint,

    draw: (context, shown) => {
        const { bout, time } = shown;
        const rounds = roundsOf(bout, time);
        const last = rounds.at(-1) ?? { start: 0, bell: Infinity, shots: [Infinity, Infinity], until: Infinity, won: null };
        drawBell(context, last.bell <= last.until ? time - last.bell : -1);
        drawWeed(context, time);
        const wins = winsOf(rounds, time - grace);
        for (const side of sides) for (let star = 0; star < toWin; star++) {
            const [x, y] = [middle + wayOf(side) * 520 + (star - 0.5) * 62, card.y + card.height - 92];
            disc(context, "rgba(20, 20, 20, 0.55)", x, y, 25);
            drawShape(context, "star", x, y, 17, wins[side] > star ? colours.warning : "rgba(255, 255, 255, 0.25)");
        }
        const spots = sides.map((side) => drawDuelist(context, shown, side, last, rounds.at(-2)?.won === 1 - side));
        return [spots[0], spots[1]];
    },
};

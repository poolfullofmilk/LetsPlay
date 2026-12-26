import type { MiniGame, MiniGameState, Random, BySlot } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { drawMarker, drawMarkers, keepFloating, lookOf } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { block, cloud, disc, fadeDown, line, moon, palm, pool, shadow, shape, stars, vignette, beam, flood, ring } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardWidth, colours, drawGlow, drawLayer, drawResultCards, drawRound, drawText, ease, fadeFor, markers, revealFor, shownFor, sizes, strokes, terrain } from "../Theme.ts";
import { grace, zeros } from "../Rounds.ts";
import { noteThing } from "../Toy/Light.ts";
import { blastFor, bulbSpots, display, drawBulbsLit, drawBurst, drawCanopy, drawCoast, drawFlight, drawPlume, drawRising, levelOf, rocketX, tower } from "../Toy/Places/CashOut.ts";

interface Bank {
    slot: number;
    at: number;
    amount: number;
    bonus?: number;
}

export interface CashOutGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    roundStart: number | null;
    crashAt: number | null;
    shown: boolean;
    banks: Bank[];
    endedAt: number | null;
    nextAt: number;
    totals: BySlot;
    biggest: BySlot;
}

export interface CashOutView {
    endsAt: null;
    round: number;
    roundStart: number | null;
    crashAt: number | null;
    endedAt: number | null;
    banks: { slot: number; at: number; amount: number; bonus: number }[];
    totals: BySlot;
}

const rounds = 10;
export const safeFor = 2000;

const doubling = 4000;
const typicalWait = 5600;
const gathering = 1.6;
export const growth = Math.exp(1000 / doubling);
const startPot = 100;
export const ceiling = 1000;
export const ceilingFor = doubling * Math.log(ceiling / startPot);
export const lead = 200;
const bonus = 0.5;
export const resultFor = revealFor;
const potX = 1080;
const potY = 400;
const noteY = 496;

export const potAt = (roundStart: number, time: number) => startPot * growth ** (Math.max(0, time - roundStart) / 1000);

export const crashAfter = (chance: number) => Math.min(safeFor + typicalWait * (-Math.log(1 - chance)) ** (1 / gathering), ceilingFor);

const startRound = (game: CashOutGame, now: number) => {
    game.round += 1;
    game.roundStart = now + lead;
    game.crashAt = game.roundStart + crashAfter(game.random());
    game.shown = false;
    game.banks = [];
    game.endedAt = null;
};

const settle = (game: CashOutGame, now: number) => {
    const last = game.banks.reduce<Bank | null>((latest, bank) => (!latest || bank.at >= latest.at ? bank : latest), null);
    if (last) last.bonus = Math.round(last.amount * bonus);
    for (const bank of game.banks) {
        const amount = bank.amount + (bank.bonus ?? 0);
        game.totals[bank.slot] += amount;
        game.biggest[bank.slot] = Math.max(game.biggest[bank.slot], amount);
    }
    game.endedAt = now;
    game.nextAt = now + resultFor;
};

const ceilingY = 242;
const padY = 700;
const shareOf = (amount: number) => Math.log(amount / startPot) / Math.log(ceiling / startPot);
const climbOut = 620;
const risesFor = 750;
const puffEvery = 400;
const cheerFor = 1900;
const opensFor = 350;
const roomy = 60;
const lowestY = 690;

const paintSite = (context: Paint) => {
    const random = seeded(19);
    flood(context, terrain.water);
    context.fillStyle = fadeDown(context, 0, padY, alpha(colours.chrome, 0.8), alpha(colours.chrome, 0.42), alpha(terrain.bloom, 0.18), alpha(terrain.lava, 0.5));
    context.fillRect(0, 0, boardWidth, padY);
    stars(context, 12, 0, 0, boardWidth, 480, 190);
    moon(context, 1610, 236, 54);
    disc(context, terrain.slate, 236, 250, 34);
    disc(context, terrain.shadow, 244, 256, 27, 28);
    line(context, alpha(terrain.capShade, alphas.soft), strokes.thin, [[180, 270], [214, 266], [262, 250], [294, 230]]);
    for (const [x, y, size, strength] of [[420, 560, 1.5, 0.1], [1480, 520, 1.9, 0.1], [1180, 610, 1.3, 0.12], [90, 620, 1.6, 0.12], [1800, 600, 1.4, 0.12]]) cloud(context, alpha(terrain.bloom, strength), x, y, size);
    pool(context, alpha(colours.chrome, 0.4), [[-200, 800], [-60, 640], [380, 676], [860, 640], [1300, 684], [1700, 630], [2100, 670], [2100, 800]]);
    context.fillStyle = fadeDown(context, padY - 6, 900, terrain.floor, terrain.jungle);
    context.fillRect(0, padY - 6, boardWidth, 400);
    context.fillStyle = alpha(colours.chrome, 0.25);
    context.fillRect(0, padY - 6, boardWidth, 400);
    pool(context, terrain.water, [[-200, 1160], [-200, 930], [300, 900], [760, 946], [1250, 896], [1700, 936], [2120, 900], [2120, 1160]]);
    pool(context, alpha(colours.chrome, 0.3), [[-200, 1160], [-200, 960], [320, 930], [780, 974], [1260, 926], [1710, 964], [2120, 930], [2120, 1160]]);
    for (let wave = 0; wave < 40; wave++) {
        const [x, y, half] = [random() * boardWidth, between(random, 976, 1070), between(random, 14, 44)];
        line(context, terrain.wave, strokes.hair, [[x - half, y], [x, y - 4], [x + half, y]]);
    }
    shadow(context, 1600, padY + 8, 210);
    block(context, terrain.cliff, 1420, padY - 74, 260, 82, 4);
    block(context, terrain.slate, 1470, padY - 116, 150, 44, 4);
    block(context, terrain.shadow, 1600, padY - 74, 80, 82, 0);
    for (let window = 0; window < 8; window++) block(context, alpha(colours.warning, window % 3 === 1 ? 0.25 : 0.75), 1436 + window * 29, padY - 52, 18, 13, 2);
    block(context, alpha(colours.warning, 0.7), 1482, padY - 102, 126, 14, 2);
    shadow(context, 1790, padY + 8, 110);
    for (const [colour, half] of [[terrain.cliff, 94], [terrain.slate, 84]] as const) {
        context.fillStyle = colour;
        context.beginPath();
        context.ellipse(1790 - (94 - half), padY + 8, half, half, 0, Math.PI, Math.PI * 2);
        context.fill();
    }
    block(context, terrain.shade, 1742, padY - 52, 78, 60, 3);
    for (let rib = 1; rib < 4; rib++) block(context, terrain.shadow, 1742, padY - 52 + rib * 15, 78, 3, 0);
    for (const [x, size] of [[300, 46], [400, 38]]) {
        shadow(context, x, padY + 8, size * 1.2);
        for (const leg of [-0.6, 0.6]) line(context, terrain.crag, 5, [[x + leg * size, padY - size * 0.6], [x + leg * size, padY + 8]]);
        disc(context, terrain.crag, x, padY - size, size);
        disc(context, terrain.rock, x - size * 0.12, padY - size * 1.1, size * 0.8);
        disc(context, terrain.capShade, x - size * 0.34, padY - size * 1.36, size * 0.26, size * 0.18, -0.6);
        block(context, terrain.tile, x - size, padY - size - 4, size * 2, 8, 4);
    }
    shadow(context, 130, padY + 8, 60);
    for (const leg of [-34, 0, 34]) line(context, terrain.crag, 5, [[130 + leg * 0.6, padY - 130], [130 + leg, padY + 8]]);
    block(context, terrain.slate, 88, padY - 190, 84, 66, 12);
    block(context, terrain.shadow, 136, padY - 190, 36, 66, 12);
    shape(context, terrain.cliff, [[80, padY - 186], [130, padY - 220], [180, padY - 186]]);
    shape(context, terrain.cliff, [[540, padY + 46], [610, padY + 4], [830, padY + 4], [900, padY + 46]]);
    shape(context, terrain.shadow, [[540, padY + 46], [560, padY + 34], [880, padY + 34], [900, padY + 46]]);
    block(context, terrain.crag, 600, padY - 2, 240, 12, 3);
    for (let stripe = 0; stripe < 12; stripe++) block(context, stripe % 2 ? colours.chrome : terrain.gold, 602 + stripe * 20, padY + 2, 18, 5, 0);
    for (const x of [tower.left, tower.right]) block(context, terrain.slate, x - 4, ceilingY - 34, 8, padY - ceilingY + 34);
    for (let y = ceilingY - 26; y < padY - 30; y += 34) {
        line(context, terrain.cliff, strokes.thin, [[tower.left, y], [tower.right, y + 34]]);
        line(context, terrain.cliff, strokes.thin, [[tower.right, y], [tower.left, y + 34]]);
        line(context, terrain.slate, strokes.thin, [[tower.left, y], [tower.right, y]]);
    }
    for (const amount of tower.rungs) block(context, terrain.slate, tower.left - 14, levelOf(shareOf(amount)) - 4, 84, 8, 2);
    line(context, terrain.slate, 5, [[622, ceilingY - 34], [622, ceilingY - 72]]);
    const { x, y, width, height } = display;
    for (const post of [x + 60, x + width - 60]) {
        shadow(context, post, padY + 24, 26);
        block(context, terrain.cliff, post - 8, y + height, 16, padY + 24 - y - height, 0);
    }
    block(context, terrain.cliff, x - 16, y - 16, width + 32, height + 32, 26);
    block(context, colours.chrome, x, y, width, height, 16);
    for (const [palmX, palmY, size] of [[60, 772, 2], [470, 766, 1.6], [1380, 772, 1.8], [1900, 792, 2.2], [1010, 742, 1.1], [230, 800, 1.7], [1700, 830, 1.8]]) palm(context, palmX, palmY, size);
    for (const [bush, bushY, size] of [[170, 890, 1.4], [980, 898, 1.2], [1480, 884, 1.5], [620, 902, 1], [1850, 886, 1.3]]) for (const along of [-22, 0, 20]) disc(context, terrain.thicket, bush + along * size, bushY - Math.abs(along) * 0.2, 20 * size, 14 * size);
    for (let reed = 0; reed < 60; reed++) {
        const [reedX, reedY] = [random() * boardWidth, between(random, 916, 948)];
        line(context, terrain.reed, strokes.thin, [[reedX, reedY], [reedX + 3, reedY - 14], [reedX + between(random, -6, 10), reedY - between(random, 20, 34)]]);
    }
    vignette(context, 0.3);
};

const drawLights = (context: Paint, now: number) => {
    for (const [x, side] of [[474, 1], [858, -1]]) {
        const lean = side * (0.3 + 0.06 * Math.sin(now / 2300 + x));
        const [tipX, tipY] = [x + Math.sin(lean) * 640, padY + 20 - Math.cos(lean) * 640];
        beam(context, terrain.cap, 0.15, [x, padY + 20], [tipX, tipY], 16, 148);
        block(context, terrain.crag, x - 13, padY + 12, 26, 18, 5);
        disc(context, terrain.cap, x, padY + 14, 9, 5);
    }
    const turn = Math.cos(now / 2600);
    line(context, terrain.crag, 5, [[1545, padY - 116], [1545, padY - 146]]);
    disc(context, terrain.capShade, 1545 + turn * 8, padY - 156, 8 + 22 * Math.abs(turn), 26, turn * 0.4);
    disc(context, terrain.rock, 1545 + turn * 13, padY - 157, 6 + 15 * Math.abs(turn), 19, turn * 0.4);
    disc(context, alpha(colours.danger, Math.sin(now / 420) > 0 ? alphas.others : alphas.tint), 622, ceilingY - 76, 5);
};

const drawMarks = (context: Paint, share: number) => {
    for (const amount of tower.rungs) {
        const y = levelOf(shareOf(amount));
        const passed = share >= shareOf(amount);
        if (passed) drawGlow(context, tower.right + 22, y, 30, colours.warning);
        disc(context, passed ? colours.warning : terrain.crag, tower.right + 22, y, 6);
        drawText(context, String(amount), tower.left - 28, y, { size: sizes.body, weight: 700, colour: passed ? colours.text : colours.textSoft, align: "right" });
    }
};

const drawTrail = (context: Paint, flown: number, from: number, now: number, strength: number) => {
    if (flown <= 0 || strength <= 0) return;
    context.globalAlpha = strength;
    const spread = ease(flown / 2200);
    for (let puff = 0; puff < 12; puff++) {
        const side = puff % 2 ? 1 : -1;
        const along = side * (18 + (puff >> 1) * 30) * spread;
        disc(context, alpha(terrain.cap, 0.16), rocketX + along + Math.sin(now / 700 + puff) * 5, padY - 8 - (puff % 3) * 9 * spread, (16 + (puff % 4) * 7) * (0.4 + spread), (12 + (puff % 4) * 4) * (0.4 + spread));
    }
    for (let passed = 160; passed < Math.min(flown, ceilingFor); passed += 420) {
        const age = now - from - passed;
        const sway = Math.sin(now / 900 + passed) * Math.min(10, age / 300);
        disc(context, alpha(terrain.cap, 0.2 * Math.max(0.25, 1 - age / 6000)), rocketX + sway, levelOf(passed / ceilingFor) + 62, 10 + Math.min(20, age / 160));
    }
    context.globalAlpha = 1;
};

const drawRocket = (context: Paint, x: number, y: number, burn: number, now: number) => {
    if (burn > 0) {
        const long = (34 + 62 * burn) * (1 + 0.14 * Math.sin(now / 31) + 0.08 * Math.sin(now / 17));
        drawGlow(context, x, y + 60, 90 + 150 * burn, terrain.lava);
        for (const [colour, half, share] of [[terrain.lava, 14, 1], [colours.warning, 9.5, 0.72], [terrain.cap, 5, 0.42]] as const) {
            context.fillStyle = colour;
            context.beginPath();
            context.moveTo(x - half, y + 44);
            context.quadraticCurveTo(x - half * 1.2, y + 44 + long * share * 0.5, x, y + 44 + long * share);
            context.quadraticCurveTo(x + half * 1.2, y + 44 + long * share * 0.5, x + half, y + 44);
            context.fill();
        }
    }
    block(context, terrain.crag, x - 11, y + 34, 22, 12, 3);
    for (const side of [-1, 1]) shape(context, terrain.tile, [[x + side * 15, y + 4], [x + side * 35, y + 32], [x + side * 35, y + 46], [x + side * 13, y + 36]]);
    const trace = (from: number) => {
        context.beginPath();
        context.moveTo(x, y - 62);
        context.bezierCurveTo(x + 17, y - 62, x + 24, y + 2, x + 14, y + 38);
        context.lineTo(x + from * 14, y + 38);
        if (from < 0) context.bezierCurveTo(x - 24, y + 2, x - 17, y - 62, x, y - 62);
        context.closePath();
        context.fill();
    };
    context.fillStyle = terrain.sail;
    trace(-1);
    context.fillStyle = terrain.shadow;
    trace(0.2);
    context.fillStyle = terrain.tile;
    context.beginPath();
    context.moveTo(x, y - 62);
    context.bezierCurveTo(x + 8, y - 62, x + 13.4, y - 46, x + 15.4, y - 30);
    context.lineTo(x - 15.4, y - 30);
    context.bezierCurveTo(x - 13.4, y - 46, x - 8, y - 62, x, y - 62);
    context.fill();
    block(context, terrain.gold, x - 17, y + 16, 34, 5, 0);
    disc(context, terrain.slate, x, y - 8, 10);
    disc(context, colours.accent, x, y - 8, 7);
    disc(context, alpha("#ffffff", alphas.soft), x - 2.5, y - 11, 2.5);
};

const drawBlast = (context: Paint, y: number, age: number) => {
    const share = age / blastFor;
    if (share < 0 || share >= 1) return;
    const burst = ease(share * 1.8);
    if (age < 260) flood(context, alpha("#ffffff", 0.4 * (1 - age / 260)));
    context.globalAlpha = Math.min(1, (1 - share) * 1.6);
    drawGlow(context, rocketX, y, 420, colours.danger);
    for (let puff = 0; puff < 11; puff++) {
        const angle = puff * 2.4;
        const reach = (30 + (puff % 4) * 26) * burst * 1.3;
        disc(context, puff % 2 ? terrain.shade : terrain.crag, rocketX + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.8 - share * 46, (26 + (puff % 3) * 12) * burst);
    }
    context.globalAlpha = Math.max(0, 1 - share * 1.9);
    for (const [colour, reach, turn] of [[colours.danger, 168, 0], [terrain.lava, 128, 0.16], [colours.warning, 88, 0.05], [terrain.cap, 42, 0.2]] as const)
        shape(context, colour, [...Array(22).keys()].map((corner): Spot => {
            const far = reach * (0.3 + 0.7 * burst) * (corner % 2 ? 0.62 : 1 + (corner % 3) * 0.1);
            return [rocketX + Math.cos(turn + (corner * Math.PI) / 11) * far, y + Math.sin(turn + (corner * Math.PI) / 11) * far];
        }));
    ring(context, colours.warning, strokes.bold * (1 - share), rocketX, y, 60 + 330 * burst);
    context.globalAlpha = Math.min(1, (1 - share) * 3);
    for (let piece = 0; piece < 14; piece++) {
        const angle = -Math.PI * (0.06 + (piece / 13) * 0.88);
        const pace = 190 + ((piece * 67) % 190);
        const seconds = age / 1000;
        context.save();
        context.translate(rocketX + Math.cos(angle) * pace * seconds * 1.4, y + Math.sin(angle) * pace * seconds + 420 * seconds * seconds);
        context.rotate(seconds * (piece % 2 ? 9 : -7) + piece);
        shape(context, [terrain.sail, terrain.tile, terrain.crag][piece % 3], [[-12, -7], [9, -9], [12, 5], [-6, 9]]);
        context.restore();
    }
    context.globalAlpha = 1;
};

const drawChute = (context: Paint, isCoast: boolean, slot: number, x: number, y: number, open: number, now: number) => {
    const across = rocketX + (x - rocketX) * open;
    const lean = Math.sin(now / 800 + slot * 1.7) * 2.5;
    const [top, half] = [y - 27 - 13 * open, 17 * open];
    const colour = lookOf(slot).colour;
    for (const side of [-1, -0.3, 0.3, 1]) line(context, alpha(terrain.cap, alphas.soft), 1.5, [[across + lean + side * half, top], [across, y - 8]]);
    if (isCoast) drawCanopy(context, colour, across, top, open, lean);
    else for (const [tone, from, to] of [[colour, -1, 1], [alpha(colours.chrome, alphas.faded), -0.42, 0.42]] as const) {
        context.fillStyle = tone;
        context.beginPath();
        context.ellipse(across + lean, top, Math.max(0.1, half * (to - from) * 0.5), 19 * open + 0.1, 0, Math.PI, Math.PI * 2);
        context.fill();
    }
    return { slot, x: across, y, size: markers.card };
};

const drawBulbs = (context: Paint, isCoast: boolean, colour: string, flown: number, now: number) => {
    const step = Math.floor((now - flown) / 320 + (ceilingFor / 220) * Math.log(320 / (320 - (220 * flown) / ceilingFor)));
    if (isCoast) return drawBulbsLit(context, colour, step % 4);
    for (const [bulb, [x, y]] of bulbSpots.entries()) disc(context, alpha(colour, (bulb + step) % 4 ? 0.28 : 0.95), x, y, 4.5);
};

export default {
    id: "cashOut",
    title: "Cash Out",
    rules: ["Click to bank before it crashes", "The last to bank gets +50%"],
    blurb: "Bank before the crash",
    track: "tense",
    mouse: "point",
    air: "embers",
    noticeTop: belowRound,
    luckySpots: () => [[250, 250], [330, 470], [1480, 250], [1700, 380], [1060, 935]].map(([x, y]) => ({ x, y })),

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        round: 0,
        roundStart: null,
        crashAt: null,
        shown: false,
        banks: [],
        endedAt: null,
        nextAt: goAt,
        totals: zeros(slots),
        biggest: zeros(slots),
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.round > 0 && game.endedAt === null) {
            if (!game.shown && now >= game.crashAt! - lead) {
                game.shown = true;
                effects.push({ kind: "sound", name: "crash", at: game.crashAt! });
            }
            const everyone = game.slots.every((slot) => game.away?.has(slot) || game.banks.some((bank) => bank.slot === slot));
            if ((everyone && !game.shown) || now >= game.crashAt! + grace) settle(game, now);
            return;
        }
        if (game.round < rounds && now >= game.nextAt) startRound(game, now);
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || game.round === 0 || game.endedAt !== null || !game.slots.includes(slot) || game.banks.some((bank) => bank.slot === slot)) return;
        const at = now - message.lag;
        if (at < game.roundStart! || at >= game.crashAt!) return;
        game.banks.push({ slot, at, amount: Math.round(potAt(game.roundStart!, at)) });
        effects.push({ kind: "sound", name: "cash", slot });
    },

    view: (game) => ({
        endsAt: null,
        round: game.round,
        roundStart: game.roundStart,
        crashAt: game.shown ? game.crashAt : null,
        endedAt: game.endedAt,
        banks: game.banks.map((bank) => ({ slot: bank.slot, at: Math.round(bank.at), amount: bank.amount, bonus: bank.bonus ?? 0 })),
        totals: game.totals,
    }),

    control: () => pointing,

    bot: (view, { slot, now, luck }) => {
        if (view.roundStart === null || view.endedAt !== null || now < view.roundStart || view.banks.some((bank) => bank.slot === slot)) return null;
        return now >= view.roundStart + 1200 + luck(`bank ${view.round}`) * 3800 ? { click: true } : null;
    },

    draw: (context, view, page) => {
        const now = page.now;
        const from = view.roundStart ?? now;
        const until = Math.max(from, Math.min(now, view.crashAt ?? Infinity, view.endedAt ?? Infinity));
        const pot = Math.round(potAt(from, until));
        const share = (until - from) / ceilingFor;
        const crashed = view.crashAt !== null && now >= view.crashAt;
        const mine = view.endedAt === null ? view.banks.find((bank) => bank.slot === page.you) : undefined;
        const isCoast = drawCoast(context, now, view.round > 0 && !crashed && (view.endedAt !== null || now < from + cheerFor), crashed ? colours.danger : view.endedAt !== null ? colours.good : colours.text);
        if (isCoast) keepFloating(context, Object.keys(view.totals).map(Number), markers.card);
        else {
            drawLayer(context, "cashOut", "site", paintSite, 2.4);
            drawLights(context, now);
        }
        drawMarks(context, view.round === 0 ? -1 : share);
        drawRound(context, Math.max(view.round, 1), rounds);
        drawBulbs(context, isCoast, crashed ? colours.danger : view.endedAt !== null ? colours.good : colours.warning, until - from, now);

        const over = view.endedAt === null ? 0 : now - view.endedAt;
        const strength = 1 - ease((over - 400) / 900);
        const level = levelOf(share);
        const steady = Array.from({ length: Math.ceil((until - from - 160) / puffEvery) }, (_, puff) => [160 + puff * puffEvery, levelOf((160 + puff * puffEvery) / ceilingFor)] as const);
        const leaving = Array.from({ length: crashed ? 0 : 42 }, (_, puff) => [until - from + 1000 * Math.sqrt((puff * 16) / climbOut), level - puff * 16] as const);
        if (isCoast) drawPlume(context, now - from, now, strength, [...steady, ...leaving]);
        else drawTrail(context, until - from, from, now, strength);
        if (!crashed) {
            const burning = now > from && view.round > 0;
            const shake = burning ? Math.sin(now / 19) * 3.5 * Math.min(1, share) : 0;
            (isCoast ? drawFlight : drawRocket)(context, rocketX + shake, level - climbOut * (over / 1000) ** 2, burning ? 0.15 * Math.min(1, (now - from) / 260) + 0.85 * Math.min(1, share) : 0, now);
        }
        if (isCoast && view.round < rounds && over > resultFor - risesFor) drawRising(context, ease((over - resultFor + risesFor) / (risesFor - fadeFor)), now);

        const staying = view.endedAt === null || view.round === rounds ? 1 : ease((view.endedAt + resultFor - now) / fadeFor);
        context.globalAlpha = staying;
        const marks: { slot: number; x: number; y: number; size: number }[] = [];
        const columns = [0, 1, 2].map((column) => rocketX + 58 + column * 35);
        const opens = view.banks.map((bank) => ease(shownFor(`cashOut ${bank.slot}`, bank.at, now) / opensFor));
        for (const [index, bank] of view.banks.entries()) {
            const y = levelOf(shareOf(bank.amount));
            const roomAt = (x: number) => Math.min(roomy, ...marks.filter((mark) => mark.x === x).map((mark) => Math.abs(mark.y - y)));
            const x = columns.reduce((best, column) => (roomAt(column) > roomAt(best) ? column : best));
            const below = marks.filter((mark) => mark.x === x).reverse();
            const room = Math.min(roomy, (lowestY - y) / below.length);
            below.reduce((least, mark) => {
                const sunk = Math.max(mark.y, least);
                mark.y += (sunk - mark.y) * opens[index];
                return sunk + room;
            }, y + room);
            marks.push({ slot: bank.slot, x, y, size: markers.card });
        }
        const hanging = view.banks.map((bank, index) => drawChute(context, isCoast, bank.slot, marks[index].x, marks[index].y, opens[index], now));
        if (isCoast) for (const { slot, x, y, size } of hanging) drawMarker(context, slot, x, y, size, 1, undefined, undefined, true);
        else drawMarkers(context, hanging);
        context.globalAlpha = 1;

        noteThing(context, display.x + display.width / 2, display.y + display.height / 2, display.width / 2, display.height / 2, -9);
        drawText(context, String(pot), potX, potY, { size: sizes.huge, weight: 700, colour: colours.text, align: "center" });
        if (crashed) {
            context.globalAlpha = ease((now - view.crashAt!) / fadeFor);
            drawText(context, String(pot), potX, potY, { size: sizes.huge, weight: 700, colour: colours.danger, align: "center" });
        }
        const note = crashed ? "Crashed" : view.endedAt !== null ? "Everyone Banked" : mine ? `Banked ${mine.amount}` : "Click to bank";
        if (view.round) {
            context.globalAlpha = ease(shownFor("cashOutNote", note, now) / fadeFor);
            drawText(context, note, potX, noteY, { size: sizes.heading, weight: 700, align: "center" });
            context.globalAlpha = 1;
        }
        if (crashed) (isCoast ? drawBurst : drawBlast)(context, level, now - view.crashAt!);

        context.globalAlpha = staying;
        drawResultCards(
            context,
            view.banks.map((bank) => ({ slot: bank.slot, value: bank.bonus ? `${bank.amount} +${bank.bonus}` : String(bank.amount), scored: bank.bonus > 0, since: bank.at })),
            page,
            Object.keys(view.totals).length,
        );
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.totals[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.totals[slot] })),

    resultOf: (game, slot) => `${game.totals[slot]} Banked`,

    award: (game) => ({
        title: "Daredevil",
        lines: ["Banked at the very last moment", "Nerves of steel"],
        lowest: false,
        entries: game.slots.filter((slot) => game.biggest[slot] > 0).map((slot) => ({ slot, value: game.biggest[slot], text: String(game.biggest[slot]) })),
    }),
} satisfies MiniGame<CashOutGame, CashOutView>;

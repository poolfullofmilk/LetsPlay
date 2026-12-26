import type { DrawPage, Effect, MiniGame, MiniGameState, Point, Positions, Random, BySlot, SomeSlots } from "../Contract.ts";
import { apart, clamp, fenceOf, inBand, mix, roomiest } from "../Geometry.ts";
import { traceSoft } from "../Outline.ts";
import { lookOf } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import { bump, runnerRadius, shoveStun, nearestTo } from "../Runner.ts";
import { aloft, block, disc, flame, glint, line, type Paint, shadow, shape, type Spot, torch, vignette, flood, ring } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawPop, drawProgressRing, drawShadows, ease, fadeFor, fadeOutFor, hudHeight, popFor, ringGap, strokes, terrain } from "../Theme.ts";
import { knockedMarks, lead, zeros } from "../Rounds.ts";
import { drawTomb, showCoin, stirTomb } from "../Toy/Places/CoinRush.ts";
import { layAhead } from "../Toy/Toys.ts";
import { drawProp } from "../TreasureTrail/Props.ts";

export const kinds = {
    silver: { radius: 18, points: 1, life: 12000 },
    gold: { radius: 22, points: 3, life: 4000 },
};

export type CoinKind = keyof typeof kinds;

export interface Coin extends Point {
    id: number;
    kind: CoinKind;
    born: number;
    ends: number;
    from?: Point;
    takenBy?: number;
    takenAt?: number;
}

type CoinView = Omit<Coin, "id">;

interface Magnet extends Point {
    born: number;
    ends: number;
}

export interface CoinRushGame extends MiniGameState {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };
    nextAt: number;
    nextId: number;
    coins: Coin[];
    magnet: Magnet | null;
    magnetAt: number;
    pulls: SomeSlots;
    held: BySlot;
    loosened: BySlot;
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };
}

interface CoinRushView {
    endsAt: number;
    starts: { [slot: number]: Point };
    coins: { [id: string]: CoinView };
    magnet: Magnet | null;
    pulls: SomeSlots;
    held: BySlot;
}

export const length = 45000;
export const goldShare = 0.1;

const baseRate = 2;
const perPlayer = 0.5;
export const most = 30;

const dropShare = 0.2;
export const dropMost = 5;
export const scatter: [number, number] = [80, 140];

export const magnet = { radius: 28, first: 7000, every: 10000, life: 6000, reach: 130, lasts: 3000 };

export const flyFor = 400;
const spotTries = 8;
const walls = fenceOf(hudHeight, boardHeight - hudHeight);

export const rateOf = (present: number) => baseRate + perPlayer * Math.max(0, present - 2);

const onBoard = (coin: Coin, now: number) => coin.takenAt === undefined && now < coin.ends;

const readyAt = (coin: Coin) => coin.born + (coin.from ? flyFor : 0);

const spotIn = (random: Random, radius: number): Point => ({ x: between(random, radius, boardWidth - radius), y: between(random, hudHeight + radius, boardHeight - hudHeight - radius) });

const spawn = (game: CoinRushGame, now: number, positions: Positions) => {
    const kind: CoinKind = game.random() < goldShare ? "gold" : "silver";
    const { radius, life } = kinds[kind];
    const others = [...game.slots.flatMap((slot) => positions[slot] ?? []), ...game.coins.filter((coin) => onBoard(coin, now))];
    const best = roomiest(spotTries, others, () => spotIn(game.random, radius));
    const born = Math.round(now) + lead;
    game.coins.push({ id: game.nextId++, kind, ...inBand(best, radius), born, ends: born + life });
};

const dropMagnet = (game: CoinRushGame, positions: Positions) => {
    const richest = Math.max(...Object.values(game.held));
    const rich = game.slots.flatMap((slot) => (game.held[slot] === richest ? (positions[slot] ?? []) : []));
    game.magnet = { ...inBand(roomiest(spotTries, rich, () => spotIn(game.random, magnet.radius)), magnet.radius), born: game.magnetAt, ends: game.magnetAt + magnet.life };
    game.magnetAt += magnet.every;
};

const knockLoose = (game: CoinRushGame, by: number, victim: number, at: Point, now: number, effects: Effect[]) => {
    const count = game.held[victim] > 0 ? clamp(Math.round(game.held[victim] * dropShare), 1, dropMost) : 0;
    if (!count) return;
    game.held[victim] -= count;
    game.loosened[by] += count;
    const born = Math.round(now) + lead;
    const turn = game.random() * Math.PI * 2;
    for (let index = 0; index < count; index++) {
        const angle = turn + (index * Math.PI * 2) / count + between(game.random, -0.3, 0.3);
        const distance = between(game.random, ...scatter);
        const spot = inBand({ x: at.x + Math.cos(angle) * distance, y: at.y + Math.sin(angle) * distance }, kinds.silver.radius);
        game.coins.push({ id: game.nextId++, kind: "silver", ...spot, born, ends: born + kinds.silver.life, from: { x: Math.round(at.x), y: Math.round(at.y) } });
    }
    effects.push({ kind: "sound", name: "drop", slot: victim });
};

export const coinAt = (coin: CoinView, now: number) => {
    const age = now - coin.born;
    const from = coin.from ?? coin;
    const flown = coin.from ? ease(age / flyFor) : 1;
    return {
        kind: coin.kind,
        x: from.x + (coin.x - from.x) * flown,
        y: from.y + (coin.y - from.y) * flown,
        radius: kinds[coin.kind].radius,
        alpha: clamp((coin.ends - now) / fadeOutFor, 0, coin.from ? 1 : ease(age / fadeFor)),
    };
};

type Shown = ReturnType<typeof coinAt>;

const boxOf = (spot: Shown) => ({ x: spot.x - spot.radius, y: spot.y - spot.radius, width: spot.radius * 2, height: spot.radius * 2, radius: spot.radius });

const paintHoard = (context: Paint, seed: number, x: number, y: number, width: number, height: number) => {
    const random = seeded(seed);
    disc(context, terrain.shadow, x, y + 5, width * 1.08, height * 0.36);
    disc(context, terrain.timber, x, y, width, height * 0.3);
    context.save();
    context.translate(x, y);
    for (let coin = 0; coin < width * 2.6; coin++) {
        const along = between(random, -1, 1);
        const high = (1 - along * along) * height * (1 - random() ** 1.6);
        const lit = 0.25 + 0.5 * (high / height) - along * 0.16;
        disc(context, terrain.timber, along * width, -high + height * 0.18, 6.4, 3.8);
        disc(context, alpha(terrain.gold, clamp(lit, 0.14, 0.75)), along * width, -high + height * 0.18 - 1.6, 5.8, 3);
    }
    context.restore();
};

const paintChest = (context: Paint, x: number, y: number, size: number) => {
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    shadow(context, 0, 0, 44);
    block(context, terrain.timber, -36, -62, 72, 30, 12);
    block(context, colours.chrome, -31, -56, 62, 24, 8);
    block(context, terrain.timber, -38, -30, 76, 32, 4);
    block(context, terrain.trunk, -38, -30, 76, 7, 2);
    for (const band of [-30, 22]) {
        block(context, terrain.slab, band, -62, 7, 30, 2);
        block(context, terrain.slab, band, -30, 7, 32, 1);
    }
    block(context, terrain.gold, -6, -24, 12, 13, 2);
    context.restore();
    paintHoard(context, Math.round(x), x, y - 32 * size, 31 * size, 17 * size);
};

const paintFace = (context: Paint, x: number, y: number) => {
    block(context, terrain.stone, x - 46, y - 74, 92, 78, 8);
    block(context, terrain.ruin, x - 40, y - 70, 80, 68, 10);
    block(context, terrain.floor, x - 32, y - 54, 64, 12, 3);
    for (const side of [-1, 1]) {
        block(context, colours.chrome, x + side * 17 - 10, y - 44, 20, 10, 4);
        block(context, terrain.slab, x + side * 40 - 6, y - 52, 12, 30, 4);
    }
    shape(context, terrain.slab, [[x - 7, y - 24], [x, y - 46], [x + 7, y - 24]]);
    block(context, colours.chrome, x - 18, y - 18, 36, 9, 3);
    for (const tooth of [-11, 0, 11]) block(context, terrain.slab, x + tooth - 3, y - 18, 6, 5, 1);
};

const torches: Spot[] = [[330, 112], [540, 112], [1380, 112], [1690, 112], [40, 420], [40, 730], [1880, 420], [1880, 730]];

const paintVault = (context: Paint) => {
    const random = seeded(61);
    flood(context, terrain.floor);
    for (let row = 0; row < 11; row++) {
        for (let left = -60 - (row % 2) * 70; left < boardWidth; ) {
            const width = between(random, 110, 190);
            const top = 72 + row * 94;
            block(context, alpha(random() < 0.5 ? terrain.stone : terrain.wall, between(random, 0.25, 0.75)), left + 3, top + 3, width - 6, 88, 9);
            block(context, alpha(terrain.slab, 0.06), left + 6, top + 5, width - 14, 5, 2);
            if (random() < 0.16) {
                const [x, y, lean] = [left + width * between(random, 0.2, 0.8), top + (random() < 0.5 ? 5 : 52), between(random, -14, 14)];
                line(context, alpha(colours.chrome, 0.4), strokes.hair, [[x, y], [x + lean, y + 14], [x + lean * 0.4, y + 24], [x + lean * 1.8, y + 38]]);
            }
            left += width;
        }
    }
    context.globalAlpha = 0.5;
    disc(context, terrain.floor, 960, 540, 262);
    for (const [radius, width] of [[262, 5], [236, 2], [128, 3], [84, 2]]) ring(context, terrain.slab, width, 960, 540, radius);
    for (let ray = 0; ray < 16; ray++) {
        const at = (turn: number, reach: number): Spot => [960 + Math.cos(((ray + turn) * Math.PI) / 8) * reach, 540 + Math.sin(((ray + turn) * Math.PI) / 8) * reach];
        shape(context, ray % 2 ? terrain.ruin : terrain.stone, [at(-0.36, 134), at(0, ray % 2 ? 206 : 230), at(0, 134)]);
        shape(context, ray % 2 ? terrain.stone : terrain.wall, [at(0.36, 134), at(0, ray % 2 ? 206 : 230), at(0, 134)]);
        disc(context, terrain.slab, ...at(0.5, 249), 4);
    }
    disc(context, terrain.ruin, 960, 540, 60);
    disc(context, terrain.stone, 960, 540, 44);
    context.globalAlpha = 1;
    context.strokeStyle = alpha(terrain.slab, 0.5);
    context.lineWidth = strokes.ring;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(250, 780);
    context.quadraticCurveTo(340, 850, 430, 780);
    context.lineTo(250, 780);
    context.moveTo(340, 780);
    context.lineTo(340, 660);
    context.quadraticCurveTo(420, 700, 345, 755);
    for (let x = 1400; x <= 1660; x += 10) {
        const y = 320 + Math.sin((x - 1400) / 26) * 24;
        if (x === 1400) context.moveTo(x, y);
        else context.lineTo(x, y);
    }
    context.lineTo(1690, 300);
    context.moveTo(1690, 300);
    context.lineTo(1674, 330);
    context.moveTo(1420, 800);
    context.quadraticCurveTo(1520, 710, 1620, 800);
    context.quadraticCurveTo(1520, 890, 1420, 800);
    context.moveTo(1550, 800);
    context.arc(1520, 800, 30, 0, Math.PI * 2);
    for (const lash of [-50, 0, 50]) {
        context.moveTo(1520 + lash, 738 + Math.abs(lash) * 0.2);
        context.lineTo(1520 + lash * 1.3, 712 + Math.abs(lash) * 0.2);
    }
    context.stroke();
    for (let rib = 0; rib < 5; rib++) line(context, terrain.plaster, 4, [[300 + rib * 13, 300], [294 + rib * 13, 318], [302 + rib * 13, 334]]);
    line(context, terrain.plaster, 5, [[288, 316], [372, 318]]);
    for (const [reachX, reachY] of [[402, 292], [410, 344]]) line(context, terrain.plaster, 5, [[370, 318], [390, (318 + reachY) / 2], [reachX + 24, reachY]]);
    disc(context, terrain.plaster, 266, 314, 17, 15);
    for (const eye of [-6, 5]) disc(context, terrain.shade, 262, 314 + eye, 4);
    disc(context, terrain.trunk, 232, 276, 32, 15, -0.3);
    disc(context, terrain.plank, 230, 270, 17, 11, -0.3);
    const shaft = context.createRadialGradient(960, 540, 60, 960, 540, 620);
    shaft.addColorStop(0, alpha(colours.accent, 0.13));
    shaft.addColorStop(1, alpha(colours.accent, 0));
    flood(context, shaft);
    for (let tuft = 0; tuft < 90; tuft++) {
        const side = random() < 0.5 ? random() * 150 : boardWidth - random() * 150;
        disc(context, alpha(random() < 0.5 ? terrain.moss : terrain.lichen, 0.3), side, between(random, 100, 1070), between(random, 8, 34), between(random, 5, 15));
    }
    for (let grit = 0; grit < 240; grit++) disc(context, alpha(random() < 0.5 ? colours.chrome : terrain.slab, 0.28), random() * boardWidth, between(random, 100, 1080), between(random, 1, 3));
    block(context, terrain.wall, 0, 0, boardWidth, 92, 0);
    for (let course = 0; course < 3; course++) for (let left = -40 - course * 35; left < boardWidth; left += 124) block(context, alpha(random() < 0.5 ? terrain.stone : terrain.floor, 0.8), left + 2, course * 31 - 2, 120, 28, 3);
    block(context, terrain.ruin, 0, 84, boardWidth, 9, 0);
    for (const x of [26, 440, 640, 1290, 1480, 1600, 1894]) {
        block(context, terrain.slab, x - 17, 0, 34, 92, 0);
        block(context, terrain.shadow, x + 5, 0, 12, 92, 0);
        for (const groove of [-9, -2]) block(context, terrain.shadow, x + groove, 8, 2.5, 78, 0);
        block(context, terrain.ruin, x - 23, 82, 46, 14, 3);
        block(context, terrain.moss, x - 20, 80, 24, 4, 2);
    }
    paintFace(context, 960, 92);
    paintFace(context, 1540, 88);
    for (const [x, y, width, height] of [[96, 1080, 210, 78], [1830, 1084, 220, 84], [120, 118, 120, 40], [1800, 120, 130, 44], [8, 250, 46, 34], [1914, 250, 48, 36], [10, 580, 44, 36], [1912, 580, 44, 36], [4, 900, 60, 46], [1918, 900, 60, 48], [700, 1092, 150, 42], [1220, 1092, 160, 46]]) paintHoard(context, Math.round(x + y), x, y, width, height);
    for (const [x, y, size] of [[230, 130, 0.8], [760, 122, 0.76], [1180, 122, 0.76], [1410, 1068, 0.9], [480, 1070, 0.9]]) paintChest(context, x, y, size);
    for (const [x, y] of torches) {
        drawGlow(context, x, y - 34, 240, terrain.gold);
        torch(context, x, y);
    }
    vignette(context, 0.5);
};

const rims = (context: Paint, colour: string, coins: readonly Shown[], share: number, from: number, to: number) => {
    context.strokeStyle = colour;
    context.lineWidth = strokes.thin;
    context.lineCap = "round";
    context.beginPath();
    for (const { x, y, radius } of coins) {
        context.moveTo(x + Math.cos(from) * radius * share, y + Math.sin(from) * radius * share);
        context.arc(x, y, radius * share, from, to);
    }
    context.stroke();
};

const discs = (context: Paint, colour: string, coins: readonly Shown[], share: number) => {
    context.fillStyle = colour;
    context.beginPath();
    for (const { x, y, radius } of coins) {
        context.moveTo(x + radius * share, y);
        context.arc(x, y, radius * share, 0, Math.PI * 2);
    }
    context.fill();
};

const drawCoins = (context: Paint, coins: readonly Shown[], gold: boolean) => {
    if (!coins.length) return;
    discs(context, gold ? terrain.gold : terrain.crag, coins, 1);
    discs(context, gold ? colours.warning : terrain.cap, coins, 0.88);
    discs(context, gold ? terrain.gold : terrain.capShade, coins, 0.68);
    discs(context, gold ? colours.warning : terrain.cap, coins, 0.6);
    discs(context, alpha(gold ? terrain.cap : terrain.capShade, 0.35), coins, 0.6);
    rims(context, alpha("#ffffff", 0.85), coins, 0.79, Math.PI * 1.05, Math.PI * 1.5);
    context.fillStyle = gold ? terrain.trunk : terrain.crag;
    context.beginPath();
    for (const { x, y, radius } of coins) {
        const corners = Array.from({ length: gold ? 10 : 4 }, (_, corner): Spot => {
            const angle = gold ? (corner * Math.PI) / 5 - Math.PI / 2 : (corner * Math.PI) / 2;
            const far = radius * (gold ? (corner % 2 ? 0.22 : 0.47) : 0.32);
            return [x + Math.cos(angle) * far, y + Math.sin(angle) * far];
        });
        traceSoft(context, corners, radius * 0.1);
    }
    context.fill();
};

const pullFor = 200;
const [lyingSize, heldSize] = [1, 0.5];
const drawMagnets = (context: Paint, view: CoinRushView, { now, positions }: DrawPage) => {
    layAhead("coinRush magnet", () => {
        for (const size of [lyingSize, heldSize]) drawProp(context, "magnet", 0, 0, { size });
    });
    const lying = view.magnet;
    if (lying && now >= lying.born) {
        context.globalAlpha = clamp((lying.ends - now) / fadeOutFor, 0, ease((now - lying.born) / fadeFor));
        drawGlow(context, lying.x, lying.y, 90, colours.danger);
        aloft(context, lying.x, lying.y, 34, 18, 0.8);
        drawProp(context, "magnet", lying.x, lying.y, { size: lyingSize, turn: 0.25 * Math.sin(now / 300) });
        context.globalAlpha = 1;
    }
    for (const [key, until] of Object.entries(view.pulls)) {
        const spot = positions?.[Number(key)];
        const left = (until ?? 0) - now;
        if (!spot || left <= 0) continue;
        for (let wave = 0; wave < 3; wave++) {
            const share = (now / 900 + wave / 3) % 1;
            ring(context, alpha(colours.danger, 0.6 * share), strokes.ring, spot.x, spot.y, mix(magnet.reach, runnerRadius, share));
        }
        drawProgressRing(context, spot.x, spot.y, runnerRadius + ringGap, left / magnet.lasts, colours.warning);
        aloft(context, spot.x, spot.y - runnerRadius * 2.6, 17, runnerRadius * 2.6);
        drawProp(context, "magnet", spot.x, spot.y - runnerRadius * 2.6, { size: heldSize });
    }
};

export default {
    id: "coinRush",
    title: "Coin Rush",
    rules: ["Grab coins and magnets", "Gold pays 3", "Right click knocks coins out of rivals"],
    blurb: "Grab coins and rob your rivals",
    track: "party",
    mouse: "run",
    twists: "all",
    golden: "held",
    level: true,

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        endsAt: goAt + length,
        starts: spots,
        nextAt: goAt,
        nextId: 0,
        coins: [],
        magnet: null,
        magnetAt: goAt + magnet.first,
        pulls: {},
        held: zeros(slots),
        loosened: zeros(slots),
        knocked: {},
        pauses: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const present = game.slots.filter((slot) => !game.away?.has(slot)).length;
        while (game.nextAt <= now && Math.round(now) + lead < game.endsAt) {
            if (game.coins.filter((coin) => onBoard(coin, now)).length < most) spawn(game, now, positions);
            game.nextAt += (1000 / rateOf(present)) * between(game.random, 0.5, 1.5);
        }
        if (now >= game.magnetAt - lead && game.magnetAt < game.endsAt - magnet.lasts) dropMagnet(game, positions);
        if (game.magnet && now >= game.magnet.born) {
            const taker = nearestTo(game.magnet, game.slots, positions, runnerRadius + magnet.radius);
            if (taker !== null) {
                game.pulls[taker] = Math.round(now) + magnet.lasts;
                effects.push({ kind: "sound", name: "magnet", slot: taker });
            }
            if (taker !== null || now >= game.magnet.ends) game.magnet = null;
        }
        const pulling = game.slots.filter((slot) => now < (game.pulls[slot] ?? 0));
        for (const coin of game.coins) {
            if (!onBoard(coin, now) || now < readyAt(coin)) continue;
            const taker = nearestTo(coin, game.slots, positions, runnerRadius + kinds[coin.kind].radius) ?? nearestTo(coin, pulling, positions, magnet.reach);
            if (taker === null) continue;
            coin.takenBy = taker;
            coin.takenAt = Math.round(now);
            game.held[taker] += kinds[coin.kind].points;
            effects.push({ kind: "sound", name: "coin", slot: taker });
        }
        for (const { by, victim } of bump(game.slots, positions, game.pauses, now, effects)) {
            game.knocked[victim] = now + shoveStun;
            knockLoose(game, by, victim, positions[victim]!, now, effects);
        }
        game.coins = game.coins.filter((coin) => (coin.takenAt === undefined ? now < coin.ends : now < coin.takenAt + popFor));
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        coins: Object.fromEntries(game.coins.map(({ id, ...coin }) => [id, coin])),
        magnet: game.magnet,
        pulls: game.pulls,
        held: game.held,
    }),

    marks: knockedMarks,

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls }),

    bot: (view, { slot, now, at, positions, luck }) => {
        const rich = Object.entries(positions).find(([key, spot]) => spot && Number(key) !== slot && (view.held[Number(key)] ?? 0) >= 4 && apart(spot, at) < 100 && luck(`rob ${key} ${Math.floor(now / 500)}`) < 0.3);
        if (rich) return { x: rich[1]!.x, y: rich[1]!.y, dash: true };
        const options = Object.entries(view.coins).flatMap(([id, coin]) => {
            if (coin.takenAt !== undefined || now < coin.born + 250 + luck(`coin ${id}`) * 450 || now > coin.ends - 300) return [];
            const spot = coinAt(coin, now);
            return [{ spot, worth: kinds[coin.kind].points * 250 - apart(spot, at) + luck(`pick ${id}`) * 150 }];
        });
        if (view.magnet && now >= view.magnet.born + 250 + luck(`magnet ${view.magnet.born}`) * 450) options.push({ spot: { ...view.magnet, kind: "gold", radius: magnet.radius, alpha: 1 }, worth: 900 - apart(view.magnet, at) });
        const best = options.reduce<(typeof options)[number] | null>((most, option) => (!most || option.worth > most.worth ? option : most), null);
        return best ? { x: best.spot.x, y: best.spot.y } : null;
    },

    draw: (context, view, page) => {
        const coins = Object.values(view.coins);
        const spots = coins.filter((coin) => coin.takenAt === undefined && page.now >= coin.born && page.now < coin.ends).map((coin) => coinAt(coin, page.now));
        const isBuilt = drawTomb(context);
        if (isBuilt) stirTomb(context, page.now, Object.values(page.positions ?? {}).flatMap((spot) => spot ?? []), spots.some(({ kind }) => kind === "gold"));
        else {
            drawLayer(context, "coinRush", "vault", paintVault);
            for (const [x, y] of torches) flame(context, x, y - 28, page.now);
        }
        drawShadows(context, spots.filter((spot) => spot.alpha >= 1).map(boxOf));
        for (const spot of spots.filter((spot) => spot.alpha < 1)) {
            context.globalAlpha = spot.alpha;
            drawShadows(context, [boxOf(spot)]);
        }
        for (const spot of spots) {
            if (spot.kind !== "gold") continue;
            context.globalAlpha = spot.alpha * (0.85 + 0.15 * Math.sin(page.now / 260 + spot.x));
            drawGlow(context, spot.x, spot.y, 74, colours.warning);
        }
        context.globalAlpha = 1;
        const isMinted = isBuilt && [...spots].sort((one, other) => Number(one.kind === "gold") - Number(other.kind === "gold")).map(({ kind, x, y, alpha: shown }) => {
            context.globalAlpha = shown;
            return showCoin(context, kind, x, y);
        }).every((isShown) => isShown);
        context.globalAlpha = 1;
        for (const gold of isMinted ? [] : [false, true]) {
            const kind = spots.filter((spot) => (spot.kind === "gold") === gold);
            drawCoins(context, kind.filter((spot) => spot.alpha >= 1), gold);
            for (const spot of kind.filter((spot) => spot.alpha < 1)) {
                context.globalAlpha = spot.alpha;
                drawCoins(context, [spot], gold);
            }
            context.globalAlpha = 1;
        }
        for (const { x, y, radius, kind, alpha: shown } of spots) {
            const gleam = Math.sin(page.now / (kind === "gold" ? 240 : 620) + x * 0.7 + y);
            if (gleam > 0.6 && shown >= 1) glint(context, "#ffffff", x - radius * 0.5, y - radius * 0.5, (gleam - 0.6) * (kind === "gold" ? 34 : 24));
        }
        for (const coin of coins) {
            if (coin.takenAt === undefined || coin.takenBy === undefined) continue;
            const [share, flown] = [(page.now - coin.takenAt) / popFor, (page.now - coin.takenAt) / pullFor];
            const to = page.positions?.[coin.takenBy];
            if (to && flown >= 0 && flown < 1 && coin.takenAt < (view.pulls[coin.takenBy] ?? 0)) {
                const spot = { kind: coin.kind, radius: kinds[coin.kind].radius, x: mix(coin.x, to.x, flown ** 2), y: mix(coin.y, to.y, flown ** 2), alpha: 1 };
                if (!showCoin(context, coin.kind, spot.x, spot.y)) drawCoins(context, [spot], coin.kind === "gold");
            }
            for (let spark = 0; spark < 6 && share >= 0 && share < 1; spark++) {
                const reach = 12 + ease(share) * 34;
                glint(context, alpha(coin.kind === "gold" ? colours.warning : terrain.cap, 1 - share), coin.x + Math.cos(spark * 1.05 + coin.x) * reach, coin.y + Math.sin(spark * 1.05 + coin.x) * reach, 7 * (1 - share));
            }
            drawPop(context, `+${kinds[coin.kind].points}`, coin.x, coin.y, page.now - coin.takenAt, lookOf(coin.takenBy).colour);
        }
        drawMagnets(context, view, page);
    },

    scoreOf: (view, slot) => String(view.held[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.held[slot] })),

    resultOf: (game, slot) => countText(game.held[slot], "Coin"),

    award: (game) => ({
        title: "Pickpocket",
        lines: ["Your coins in their pocket", "Light fingers"],
        lowest: false,
        entries: game.slots.filter((slot) => game.loosened[slot] > 0).map((slot) => ({ slot, value: game.loosened[slot], text: countText(game.loosened[slot], "Coin") })),
    }),
} satisfies MiniGame<CoinRushGame, CoinRushView>;

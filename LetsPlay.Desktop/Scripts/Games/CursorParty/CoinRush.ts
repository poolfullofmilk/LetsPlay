import type { Effect, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import { block, disc, flame, glint, line, type Paint, shadow, shape, type Spot, torch, vignette } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawPop, drawShadows, ease, fadeFor, fadeOutFor, hudHeight, popFor, strokes, terrain } from "../Theme.ts";

// Size, Worth And Life Of Each Kind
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

    // Knocked Loose, It Flies Out From Here First
    from?: Point;
    takenBy?: number;
    takenAt?: number;
}

export type CoinView = Omit<Coin, "id">;

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface CoinRushGame extends MiniGameState {
    endsAt: number;
    random: Random;
    goAt: number;
    starts: { [slot: number]: Point };
    nextAt: number;
    nextId: number;
    coins: Coin[];
    held: BySlot;

    // Coins Each Player Knocked Loose, For Pickpocket
    loosened: BySlot;
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };
}

export interface CoinRushView {
    endsAt: number;
    starts: { [slot: number]: Point };

    // Keyed By Id, So A Patch Carries Only What Changed
    coins: { [id: string]: CoinView };
    held: BySlot;
}

export const length = 45000;
export const goldShare = 0.1;

// 2 A Second, Plus Half Per Player Over 2
export const baseRate = 2;
export const perPlayer = 0.5;
export const most = 30;

// Announced Ahead So Pages Show Them With The Host
export const spawnLead = 150;
export { fadeOutFor };

// A Dash Hit Knocks A Fifth Loose, 1 To 5
export const dropShare = 0.2;
export const dropMost = 5;
export const scatter: [number, number] = [80, 140];

// Loose Coins Fly Out This Long, Then Anyone Takes Them
export const flyFor = 400;
const spotTries = 8;

export const rateOf = (present: number) => baseRate + perPlayer * Math.max(0, present - 2);


// Not Taken, Not Yet Gone, Announced Ones Too
const onBoard = (coin: Coin, now: number) => coin.takenAt === undefined && now < coin.ends;

const readyAt = (coin: Coin) => coin.born + (coin.from ? flyFor : 0);

// Between The Top Bar And The Score Pills
const inBand = (point: Point, radius: number): Point => ({
    x: Math.round(Math.min(Math.max(point.x, radius), boardWidth - radius)),
    y: Math.round(Math.min(Math.max(point.y, hudHeight + radius), boardHeight - hudHeight - radius)),
});

// The Best Of 8 Spots, Farthest From Runners And Coins
const spawn = (game: CoinRushGame, now: number, positions: Positions) => {
    const kind: CoinKind = game.random() < goldShare ? "gold" : "silver";
    const { radius, life } = kinds[kind];
    const others = [...game.slots.flatMap((slot) => positions[slot] ?? []), ...game.coins.filter((coin) => onBoard(coin, now))];
    let best = { x: boardWidth / 2, y: boardHeight / 2 };
    let bestRoom = -1;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        const spot = { x: between(game.random, radius, boardWidth - radius), y: between(game.random, hudHeight + radius, boardHeight - hudHeight - radius) };
        const room = Math.min(Infinity, ...others.map((other) => Math.hypot(other.x - spot.x, other.y - spot.y)));
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    const born = Math.round(now) + spawnLead;
    game.coins.push({ id: game.nextId++, kind, ...inBand(best, radius), born, ends: born + life });
};

// The Nearest Runner Touching It, Or Nobody
const takerOf = (game: CoinRushGame, coin: Coin, positions: Positions) => {
    let taker: number | null = null;
    let nearest = runnerRadius + kinds[coin.kind].radius;
    for (const slot of game.slots) {
        const position = positions[slot];
        const distance = position ? Math.hypot(position.x - coin.x, position.y - coin.y) : Infinity;
        if (distance < nearest) {
            taker = slot;
            nearest = distance;
        }
    }
    return taker;
};

// A Fifth Of The Victim's Coins, Scattered Around Them
const knockLoose = (game: CoinRushGame, by: number, victim: number, at: Point, now: number, effects: Effect[]) => {
    const count = game.held[victim] > 0 ? Math.min(dropMost, Math.max(1, Math.round(game.held[victim] * dropShare))) : 0;
    if (!count) return;
    game.held[victim] -= count;
    game.loosened[by] += count;
    const born = Math.round(now) + spawnLead;
    const turn = game.random() * Math.PI * 2;
    for (let index = 0; index < count; index++) {
        const angle = turn + (index * Math.PI * 2) / count + between(game.random, -0.3, 0.3);
        const distance = between(game.random, ...scatter);
        const spot = inBand({ x: at.x + Math.cos(angle) * distance, y: at.y + Math.sin(angle) * distance }, kinds.silver.radius);
        game.coins.push({ id: game.nextId++, kind: "silver", ...spot, born, ends: born + kinds.silver.life, from: { x: Math.round(at.x), y: Math.round(at.y) } });
    }
    effects.push({ kind: "sound", name: "drop", slot: victim });
};

// Where A Coin Shows Now, Flying Out If Knocked Loose
export const coinAt = (coin: CoinView, now: number) => {
    const age = now - coin.born;
    const from = coin.from ?? coin;
    const flown = coin.from ? ease(age / flyFor) : 1;
    return {
        kind: coin.kind,
        x: from.x + (coin.x - from.x) * flown,
        y: from.y + (coin.y - from.y) * flown,
        radius: kinds[coin.kind].radius,
        alpha: Math.min(ease(age / fadeFor), Math.max(0, Math.min(1, (coin.ends - now) / fadeOutFor))),
    };
};

type Shown = ReturnType<typeof coinAt>;

const boxOf = (spot: Shown) => ({ x: spot.x - spot.radius, y: spot.y - spot.radius, width: spot.radius * 2, height: spot.radius * 2, radius: spot.radius });

// Dark Gold Mound, Coins Too Small To Chase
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
        disc(context, alpha(terrain.gold, Math.max(0.14, Math.min(0.75, lit))), along * width, -high + height * 0.18 - 1.6, 5.8, 3);
    }
    context.restore();
};

// A Chest Thrown Open, Full To The Brim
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

// A Weathered Guardian Face Cut From The Wall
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

// The Sunken Vault, Painted Once
const paintVault = (context: Paint) => {
    const random = seeded(61);
    context.fillStyle = terrain.floor;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Worn Flags, Every Other Course Shifted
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
    // A Sun Inlaid In The Middle, Older Than The Gold
    context.globalAlpha = 0.5;
    disc(context, terrain.floor, 960, 540, 262);
    for (const [radius, width] of [[262, 5], [236, 2], [128, 3], [84, 2]]) {
        context.strokeStyle = terrain.slab;
        context.lineWidth = width;
        context.beginPath();
        context.arc(960, 540, radius, 0, Math.PI * 2);
        context.stroke();
    }
    for (let ray = 0; ray < 16; ray++) {
        const at = (turn: number, reach: number): Spot => [960 + Math.cos(((ray + turn) * Math.PI) / 8) * reach, 540 + Math.sin(((ray + turn) * Math.PI) / 8) * reach];
        shape(context, ray % 2 ? terrain.ruin : terrain.stone, [at(-0.36, 134), at(0, ray % 2 ? 206 : 230), at(0, 134)]);
        shape(context, ray % 2 ? terrain.stone : terrain.wall, [at(0.36, 134), at(0, ray % 2 ? 206 : 230), at(0, 134)]);
        disc(context, terrain.slab, ...at(0.5, 249), 4);
    }
    disc(context, terrain.ruin, 960, 540, 60);
    disc(context, terrain.stone, 960, 540, 44);
    context.globalAlpha = 1;
    // Scratched Pictures: A Ship, A Serpent, An Eye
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
    // An Explorer Who Stayed Too Long, His Hat Beside Him
    for (let rib = 0; rib < 5; rib++) line(context, terrain.plaster, 4, [[300 + rib * 13, 300], [294 + rib * 13, 318], [302 + rib * 13, 334]]);
    line(context, terrain.plaster, 5, [[288, 316], [372, 318]]);
    for (const [reachX, reachY] of [[402, 292], [410, 344]]) line(context, terrain.plaster, 5, [[370, 318], [390, (318 + reachY) / 2], [reachX + 24, reachY]]);
    disc(context, terrain.plaster, 266, 314, 17, 15);
    for (const eye of [-6, 5]) disc(context, terrain.shade, 262, 314 + eye, 4);
    disc(context, terrain.trunk, 232, 276, 32, 15, -0.3);
    disc(context, terrain.plank, 230, 270, 17, 11, -0.3);
    // Daylight Falls Cool Through The Broken Roof
    const shaft = context.createRadialGradient(960, 540, 60, 960, 540, 620);
    shaft.addColorStop(0, alpha(colours.accent, 0.13));
    shaft.addColorStop(1, alpha(colours.accent, 0));
    context.fillStyle = shaft;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Moss In The Damp Corners, Grit Everywhere
    for (let tuft = 0; tuft < 90; tuft++) {
        const side = random() < 0.5 ? random() * 150 : boardWidth - random() * 150;
        disc(context, alpha(random() < 0.5 ? terrain.moss : terrain.lichen, 0.3), side, between(random, 100, 1070), between(random, 8, 34), between(random, 5, 15));
    }
    for (let grit = 0; grit < 240; grit++) disc(context, alpha(random() < 0.5 ? colours.chrome : terrain.slab, 0.28), random() * boardWidth, between(random, 100, 1080), between(random, 1, 3));
    // Walls Of Great Blocks, Columns And Guardians
    block(context, terrain.wall, 0, 0, boardWidth, 92, 0);
    for (let course = 0; course < 3; course++) for (let left = -40 - course * 35; left < boardWidth; left += 124) block(context, alpha(random() < 0.5 ? terrain.stone : terrain.floor, 0.8), left + 2, course * 31 - 2, 120, 28, 3);
    block(context, terrain.ruin, 0, 84, boardWidth, 9, 0);
    block(context, terrain.shadow, 0, 93, boardWidth, 16, 0);
    for (const x of [26, 440, 640, 1290, 1480, 1600, 1894]) {
        block(context, terrain.shadow, x - 14, 0, 40, 96, 0);
        block(context, terrain.slab, x - 17, 0, 34, 92, 0);
        block(context, terrain.shadow, x + 5, 0, 12, 92, 0);
        for (const groove of [-9, -2]) block(context, terrain.shadow, x + groove, 8, 2.5, 78, 0);
        block(context, terrain.ruin, x - 23, 82, 46, 14, 3);
        block(context, terrain.moss, x - 20, 80, 24, 4, 2);
    }
    paintFace(context, 960, 92);
    paintFace(context, 1540, 88);
    // The Hoard Along The Walls, Deepest In The Corners
    for (const [x, y, width, height] of [[96, 1080, 210, 78], [1830, 1084, 220, 84], [120, 118, 120, 40], [1800, 120, 130, 44], [8, 250, 46, 34], [1914, 250, 48, 36], [10, 580, 44, 36], [1912, 580, 44, 36], [4, 900, 60, 46], [1918, 900, 60, 48], [700, 1092, 150, 42], [1220, 1092, 160, 46]]) paintHoard(context, Math.round(x + y), x, y, width, height);
    for (const [x, y, size] of [[230, 130, 0.8], [760, 122, 0.76], [1180, 122, 0.76], [1410, 1068, 0.9], [480, 1070, 0.9]]) paintChest(context, x, y, size);
    for (const [x, y] of torches) {
        drawGlow(context, x, y - 34, 240, terrain.gold);
        torch(context, x, y);
    }
    vignette(context, 0.5);
};

// Light Along A Coin's Raised Edge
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

// Gold Bears A Star, Silver A Square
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
        for (let corner = 0; corner < (gold ? 10 : 4); corner++) {
            const angle = gold ? (corner * Math.PI) / 5 - Math.PI / 2 : (corner * Math.PI) / 2;
            const far = radius * (gold ? (corner % 2 ? 0.2 : 0.45) : 0.3);
            if (corner) context.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
            else context.moveTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
        }
        context.closePath();
    }
    context.fill();
};

export default {
    id: "coinRush",
    title: "Coin Rush",
    rule: "Grab coins, gold pays 3, right click dashes to knock coins loose",
    blurb: "Grab coins, rob your rivals",
    track: "party",
    mouse: "run",
    level: true,

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        nextAt: goAt,
        nextId: 0,
        coins: [],
        held: Object.fromEntries(slots.map((slot) => [slot, 0])),
        loosened: Object.fromEntries(slots.map((slot) => [slot, 0])),
        knocked: {},
        pauses: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        // Away Players Add No Coins, 30 At Most
        const present = game.slots.filter((slot) => !game.away?.has(slot)).length;
        while (game.nextAt <= now && Math.round(now) + spawnLead < game.endsAt) {
            if (game.coins.filter((coin) => onBoard(coin, now)).length < most) spawn(game, now, positions);
            game.nextAt += (1000 / rateOf(present)) * between(game.random, 0.5, 1.5);
        }
        for (const coin of game.coins) {
            if (!onBoard(coin, now) || now < readyAt(coin)) continue;
            const taker = takerOf(game, coin, positions);
            if (taker === null) continue;
            coin.takenBy = taker;
            coin.takenAt = Math.round(now);
            game.held[taker] += kinds[coin.kind].points;
            effects.push({ kind: "sound", name: "coin", slot: taker });
        }
        // Dashes Shove Rivals And Knock Their Coins Loose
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
        held: game.held,
    }),

    // Stars Circle A Rival Knocked Off Balance By A Dash
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot] }),

    // Chases Best Noticed Coin, Sometimes Dashes At A Rich Rival
    bot: (view, { slot, now, at, positions, luck }) => {
        const rich = Object.entries(positions).find(([key, spot]) => spot && Number(key) !== slot && (view.held[Number(key)] ?? 0) >= 4 && Math.hypot(spot.x - at.x, spot.y - at.y) < 100 && luck(`rob ${key} ${Math.floor(now / 500)}`) < 0.3);
        if (rich) return { x: rich[1]!.x, y: rich[1]!.y, dash: true };
        const options = Object.entries(view.coins).flatMap(([id, coin]) => {
            if (coin.takenAt !== undefined || now < coin.born + 250 + luck(`coin ${id}`) * 450 || now > coin.ends - 300) return [];
            const spot = coinAt(coin, now);
            return [{ spot, worth: kinds[coin.kind].points * 250 - Math.hypot(spot.x - at.x, spot.y - at.y) + luck(`pick ${id}`) * 150 }];
        });
        const best = options.reduce<(typeof options)[number] | null>((most, option) => (!most || option.worth > most.worth ? option : most), null);
        return best ? { x: best.spot.x, y: best.spot.y } : null;
    },

    draw: (context, view, page) => {
        drawLayer(context, "coinRush", "vault", paintVault);
        for (const [x, y] of torches) flame(context, x, y - 28, page.now);
        const coins = Object.values(view.coins);
        const spots = coins.filter((coin) => coin.takenAt === undefined && page.now >= coin.born && page.now < coin.ends).map((coin) => coinAt(coin, page.now));
        // One Soft Shadow Under Every Coin, Fading With It
        drawShadows(context, spots.filter((spot) => spot.alpha >= 1).map(boxOf));
        for (const spot of spots.filter((spot) => spot.alpha < 1)) {
            context.globalAlpha = spot.alpha;
            drawShadows(context, [boxOf(spot)]);
        }
        // Gold Shines On The Stone Round It
        for (const spot of spots) {
            if (spot.kind !== "gold") continue;
            context.globalAlpha = spot.alpha * (0.85 + 0.15 * Math.sin(page.now / 260 + spot.x));
            drawGlow(context, spot.x, spot.y, 74, colours.warning);
        }
        context.globalAlpha = 1;
        for (const gold of [false, true]) {
            const kind = spots.filter((spot) => (spot.kind === "gold") === gold);
            drawCoins(context, kind.filter((spot) => spot.alpha >= 1), gold);
            for (const spot of kind.filter((spot) => spot.alpha < 1)) {
                context.globalAlpha = spot.alpha;
                drawCoins(context, [spot], gold);
            }
            context.globalAlpha = 1;
        }
        // Each Coin Catches The Light In Turn, Gold More Often
        for (const { x, y, radius, kind, alpha: shown } of spots) {
            const gleam = Math.sin(page.now / (kind === "gold" ? 240 : 620) + x * 0.7 + y);
            if (gleam > 0.6 && shown >= 1) glint(context, "#ffffff", x - radius * 0.5, y - radius * 0.5, (gleam - 0.6) * (kind === "gold" ? 34 : 24));
        }
        // Taken Coins Burst Into Points In The Taker's Colour
        for (const coin of coins) {
            if (coin.takenAt === undefined || coin.takenBy === undefined) continue;
            const share = (page.now - coin.takenAt) / popFor;
            for (let spark = 0; spark < 6 && share >= 0 && share < 1; spark++) {
                const reach = 12 + ease(share) * 34;
                glint(context, alpha(coin.kind === "gold" ? colours.warning : terrain.cap, 1 - share), coin.x + Math.cos(spark * 1.05 + coin.x) * reach, coin.y + Math.sin(spark * 1.05 + coin.x) * reach, 7 * (1 - share));
            }
            drawPop(context, `+${kinds[coin.kind].points}`, coin.x, coin.y, page.now - coin.takenAt, lookOf(coin.takenBy).colour);
        }
    },

    scoreOf: (view, slot) => String(view.held[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.held[slot] })),

    resultOf: (game, slot) => countText(game.held[slot], "Coin"),

    award: (game) => ({
        title: "Pickpocket",
        lines: ["Your coins, their pocket", "Light fingers"],
        lowest: false,
        entries: game.slots.filter((slot) => game.loosened[slot] > 0).map((slot) => ({ slot, value: game.loosened[slot], text: countText(game.loosened[slot], "Coin") })),
    }),
} satisfies MiniGame<CoinRushGame, CoinRushView>;

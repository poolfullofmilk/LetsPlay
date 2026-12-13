import type { Control, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { drawMarkers, drawShape, playerShapes, trace } from "../Players.ts";
import { pick, seeded, shuffle } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { block, disc, line, pool, shape as fillShape, smoke, vignette } from "../Scenery.ts";
import type { Box } from "../Theme.ts";
import { alpha, boardHeight, boardWidth, colours, countText, depths, drawGlow, drawLayer, drawShadows, ease, fadeFor, markers, pressFor, radii, shownFor, strokes, terrain } from "../Theme.ts";

// A Card Face Up: Its Face, Turner, And Times
export interface UpCard {
    face: number;
    by: number;
    at: number;
    downAt: number | null;
    pair: boolean;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface PairUpGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    columns: number;
    deal: number;
    dealtAt: number;

    // Which Face Each Card Hides, Never In The View
    deck: number[];
    up: { [card: number]: UpCard };
    gone: number[];
    nextDealAt: number | null;
    points: BySlot;
    run: BySlot;
    best: BySlot;
}

export interface PairUpView {
    endsAt: number;
    columns: number;
    deal: number;
    dealtAt: number;
    up: { [card: number]: UpCard };
    gone: number[];
    points: BySlot;
}

export const length = 60000;
export const rows = 4;
export const cardWidth = 150;
export const cardHeight = 180;
export const cardGap = 16;

// A Pair Shows 700 Ms, A Miss 900 Ms
export const pairFor = 700;
export const missFor = 900;
export const pairFadeFor = 300;

// How Much Of What Turns A Bot Remembers
const noticeShare = 0.25;

// Lone First Card Turns Back Down After A Wait
export const aloneFor = 3000;

// A Cleared Deck Deals Again 1 S Later
export const dealAfter = 1000;
export const dealLeft = 5000;
export const lead = 150;

const faceSize = 40;
const cornerInset = 24;
const pointer: Control = { mode: "point" };

// 24, 32 Or 40 Cards By The Players
export const columnsOf = (players: number): number => (players <= 3 ? 6 : players <= 6 ? 8 : 10);

// The Grid Centred Between Top Bar And Score Pills
const gridTop = boardHeight / 2 - (rows * cardHeight + (rows - 1) * cardGap) / 2;
const gridLeft = (columns: number) => (boardWidth - (columns * cardWidth + (columns - 1) * cardGap)) / 2;

export const cardAt = (columns: number, index: number): Box => ({
    x: gridLeft(columns) + (index % columns) * (cardWidth + cardGap),
    y: gridTop + Math.floor(index / columns) * (cardHeight + cardGap),
    width: cardWidth,
    height: cardHeight,
    radius: radii.inner,
});

// The Card Under A Spot, Else -1
export const cardIndexAt = (columns: number, spot: Point): number => {
    const column = Math.floor((spot.x - gridLeft(columns)) / (cardWidth + cardGap));
    const row = Math.floor((spot.y - gridTop) / (cardHeight + cardGap));
    if (column < 0 || column >= columns || row < 0 || row >= rows) return -1;
    const box = cardAt(columns, row * columns + column);
    return spot.x <= box.x + box.width && spot.y <= box.y + box.height ? row * columns + column : -1;
};

// Twenty Faces: Each Player Shape Solid, Then As An Outline
export const faceOf = (face: number): { shape: Shape; solid: boolean } => ({ shape: playerShapes[Math.floor(face / 2)], solid: face % 2 === 0 });

export const dealOf = (random: Random, columns: number): number[] =>
    shuffle(
        random,
        [...Array(columns * 2).keys()].flatMap((face) => [face, face]),
    );

const deal = (game: PairUpGame, at: number) => {
    game.deal += 1;
    game.dealtAt = at;
    game.deck = dealOf(game.random, game.columns);
    game.up = {};
    game.gone = [];
    game.nextDealAt = null;
};

const isCleared = (game: PairUpGame) => game.gone.length + Object.values(game.up).filter((up) => up.pair).length === game.deck.length;

// A Card's Back: A Lattice Under Its Golden Diamond
const drawBack = (context: Paint, box: Box) => {
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    block(context, terrain.plaster, box.x, box.y, box.width, box.height, box.radius);
    block(context, "#6b3b38", box.x + 6, box.y + 6, box.width - 12, box.height - 12, 6);
    context.strokeStyle = alpha(terrain.tile, 0.6);
    context.lineWidth = strokes.hair;
    context.beginPath();
    // Crossing Lines Meet The Frame At Both Ends
    const [left, top, wide, high] = [box.x + 14, box.y + 14, box.width - 28, box.height - 28];
    for (let from = -high; from < wide; from += 20) {
        const [start, end] = [Math.max(0, from), Math.min(wide, from + high)];
        context.moveTo(left + start, top + start - from);
        context.lineTo(left + end, top + end - from);
        context.moveTo(left + start, top + high - start + from);
        context.lineTo(left + end, top + high - end + from);
    }
    context.rect(left, top, wide, high);
    context.stroke();
    disc(context, "#6b3b38", middle.x, middle.y, 38, 44);
    context.strokeStyle = terrain.gold;
    context.beginPath();
    context.ellipse(middle.x, middle.y, 34, 40, 0, 0, Math.PI * 2);
    context.stroke();
    for (const [size, colour] of [
        [18, terrain.gold],
        [9, "#6b3b38"],
    ] as const) drawShape(context, "diamond", middle.x, middle.y, size, colour);
    for (const [alongX, alongY] of [
        [0, -30],
        [0, 30],
        [-25, 0],
        [25, 0],
    ]) disc(context, terrain.gold, middle.x + alongX, middle.y + alongY, 3);
};

// A Cream Face, Its Turner's Marker In The Corner
const drawFace = (context: Paint, box: Box, up: UpCard) => {
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    block(context, up.pair ? colours.good : terrain.plaster, box.x, box.y, box.width, box.height, box.radius);
    block(context, terrain.sail, box.x + 5, box.y + 5, box.width - 10, box.height - 10, 7);
    if (up.pair) block(context, colours.goodTonal, box.x + 5, box.y + 5, box.width - 10, box.height - 10, 7);
    const { shape, solid } = faceOf(up.face);
    if (solid) drawShape(context, shape, middle.x, middle.y, faceSize, colours.surface);
    else {
        context.beginPath();
        trace(context, shape, middle.x, middle.y, faceSize);
        context.lineJoin = "round";
        context.lineWidth = strokes.bold;
        context.strokeStyle = colours.surface;
        context.stroke();
    }
    disc(context, colours.surface, box.x + cornerInset, box.y + cornerInset, 18);
    drawMarkers(context, [{ slot: up.by, x: box.x + cornerInset, y: box.y + cornerInset, size: markers.small }]);
};

// Turned About Its Middle, Positive Shares Show The Face
const drawTurned = (context: Paint, box: Box, share: number, draw: () => void) => {
    const open = Math.max(0.03, Math.abs(share));
    const lift = 1 - open;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    context.save();
    context.translate(x, y - lift * 16);
    context.scale(open, 1 + lift * 0.1);
    context.translate(-x, -y);
    draw();
    // Turned Away From The Lamp It Darkens
    if (lift > 0) block(context, alpha(colours.chrome, lift * 0.4), box.x, box.y, box.width, box.height, box.radius);
    context.restore();
};

const table = { x: 50, y: 92, width: boardWidth - 100, height: 906 };

const armchair = (context: Paint, colour: string, x: number, y: number, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, terrain.shadow, -88, -62, 190, 138, 34);
    block(context, colour, -95, -70, 190, 138, 34);
    block(context, terrain.shadow, -95, -70, 190, 40, 34);
    block(context, terrain.wave, -60, -24, 120, 90, 18);
    context.restore();
};

const chips = (context: Paint, colour: string, x: number, y: number, count: number) => {
    disc(context, terrain.shadow, x + 6, y + 7, 25, 17);
    for (let chip = 0; chip <= count; chip++) {
        disc(context, chip === count ? colour : terrain.plaster, x, y - chip * 6, 23, 15);
        if (chip < count) disc(context, colour, x, y - chip * 6 - 3, 23, 15);
    }
    context.strokeStyle = terrain.plaster;
    context.lineWidth = strokes.thin;
    context.setLineDash([7, 8]);
    context.beginPath();
    context.ellipse(x, y - count * 6, 19, 12, 0, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
};

const cup = { x: 52, y: 92 };

// The Room: A Rug, Chairs, Tea, Books And A Cat
const paintRoom = (context: Paint, columns: number) => {
    const random = seeded(53);
    context.fillStyle = terrain.timber;
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (let x = 0; x < boardWidth; x += 46) {
        block(context, alpha(terrain.trunk, 0.06 + random() * 0.2), x, 0, 44, boardHeight, 0);
        block(context, terrain.shadow, x + 44, 0, 2, boardHeight, 0);
        block(context, terrain.shadow, x, random() * boardHeight, 44, 2, 0);
    }
    block(context, alpha(terrain.tile, 0.5), 12, 20, boardWidth - 24, boardHeight - 40, 40);
    context.strokeStyle = alpha(terrain.gold, 0.5);
    context.lineWidth = strokes.ring;
    context.setLineDash([16, 12]);
    context.strokeRect(26, 34, boardWidth - 52, boardHeight - 68);
    context.setLineDash([]);

    for (const [colour, x, y, turn] of [
        [terrain.slate, 400, 66, 0],
        [terrain.moss, 1530, 66, 0],
        [terrain.slate, 560, 1030, Math.PI],
        [terrain.moss, 1360, 1030, Math.PI],
        [terrain.lane, 36, 540, -Math.PI / 2],
        [terrain.lane, boardWidth - 36, 540, Math.PI / 2],
    ] as const) armchair(context, colour, x, y, turn);

    // The Table, Its Wooden Rim And The Green Cloth
    block(context, alpha(colours.chrome, 0.35), table.x - 2, table.y + 14, table.width + 4, table.height, 150);
    block(context, terrain.trunk, table.x, table.y, table.width, table.height, 150);
    block(context, terrain.plank, table.x + 5, table.y + 4, table.width - 10, table.height - 14, 146);
    block(context, terrain.timber, table.x + 24, table.y + 22, table.width - 48, table.height - 48, 128);
    block(context, terrain.pine, table.x + 30, table.y + 30, table.width - 60, table.height - 58, 122);
    context.save();
    context.clip();
    block(context, alpha(colours.chrome, 0.26), table.x, table.y, table.width, table.height, 0);
    for (let fibre = 0; fibre < 1600; fibre++) disc(context, alpha(random() < 0.5 ? "#ffffff" : colours.chrome, 0.05), table.x + random() * table.width, table.y + random() * table.height, 2.4, 1);
    // The Lamp Above Lights Its Middle
    const light = context.createRadialGradient(boardWidth / 2, 500, 80, boardWidth / 2, 520, 960);
    light.addColorStop(0, alpha(colours.warning, 0.26));
    light.addColorStop(0.5, alpha(colours.warning, 0.09));
    light.addColorStop(1, alpha(colours.chrome, 0.4));
    context.fillStyle = light;
    context.fillRect(table.x, table.y, table.width, table.height);
    context.restore();
    context.strokeStyle = alpha(terrain.gold, 0.45);
    context.lineWidth = strokes.hair;
    context.beginPath();
    context.roundRect(table.x + 42, table.y + 42, table.width - 84, table.height - 82, 110);
    context.stroke();

    // What Lies Beside The Cards Where There Is Room
    const left = gridLeft(columns);
    if (left > 260) {
        for (const [colour, x, y, count] of [
            [terrain.tile, left - 92, 396, 5],
            [terrain.slate, left - 146, 428, 3],
            [terrain.gold, left - 88, 452, 2],
            [terrain.slate, boardWidth - left + 96, 668, 4],
            [terrain.tile, boardWidth - left + 148, 700, 6],
        ] as const) chips(context, colour, x, y, count);
        // Cocoa On A Coaster
        const [x, y] = [boardWidth - left + 112, 380];
        disc(context, terrain.shadow, x + 6, y + 8, 46);
        disc(context, terrain.plank, x, y, 44);
        disc(context, terrain.plaster, x, y, 30);
        line(context, terrain.plaster, 8, [
            [x + 24, y - 10],
            [x + 48, y],
            [x + 24, y + 12],
        ]);
        disc(context, terrain.timber, x, y, 24);
        disc(context, terrain.wave, x - 7, y - 8, 9, 5, -0.6);
    }

    // Tea On A Little Table, Books, And The Cat
    disc(context, terrain.shadow, cup.x + 6, cup.y + 10, 50);
    disc(context, terrain.plank, cup.x, cup.y, 48);
    disc(context, terrain.trunk, cup.x, cup.y, 42);
    disc(context, terrain.sail, cup.x, cup.y, 22);
    disc(context, terrain.lane, cup.x, cup.y, 15);
    for (const [turn, colour, wide] of [
        [0.2, terrain.slate, 84],
        [-0.15, terrain.moss, 72],
        [0.4, terrain.tile, 62],
    ] as const) {
        context.save();
        context.translate(1866, 104);
        context.rotate(turn);
        block(context, terrain.shadow, -wide / 2 + 5, -23, wide, 58, 3);
        block(context, colour, -wide / 2, -29, wide, 58, 3);
        block(context, terrain.wave, -wide / 2 + 6, -29, 5, 58, 0);
        context.restore();
    }
    disc(context, terrain.shadow, 62, 984, 56, 40);
    pool(context, terrain.trunk, [
        [14, 970],
        [40, 930],
        [92, 934],
        [114, 976],
        [84, 1014],
        [30, 1010],
    ]);
    disc(context, terrain.plank, 40, 950, 22, 19);
    for (const ear of [26, 50])
        fillShape(context, terrain.plank, [
            [ear - 9, 944],
            [ear, 924],
            [ear + 9, 942],
        ]);
    line(context, terrain.plank, 13, [
        [106, 990],
        [80, 1022],
        [26, 1000],
    ]);
    vignette(context, 0.4);
};

// Every Back, Shown Only Where A Card Lies Face Down
const paintBacks = (context: Paint, boxes: readonly Box[]) => {
    drawShadows(context, boxes, { ...depths.slight, drop: 4, alpha: 0.34 });
    for (const box of boxes) drawBack(context, box);
};

export default {
    id: "pairUp",
    title: "Pair Up",
    rule: "Flip two cards, a matching pair is yours",
    blurb: "Find pairs before the others do",
    track: "think",
    mouse: "point",

    start: (slots, random, goAt) => {
        const columns = columnsOf(slots.length);
        return {
            random,
            slots,
            goAt,
            endsAt: goAt + length,
            columns,
            deal: 1,
            dealtAt: goAt,
            deck: dealOf(random, columns),
            up: {},
            gone: [],
            nextDealAt: null,
            points: Object.fromEntries(slots.map((slot) => [slot, 0])),
            run: Object.fromEntries(slots.map((slot) => [slot, 0])),
            best: Object.fromEntries(slots.map((slot) => [slot, 0])),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        for (const [key, up] of Object.entries(game.up)) {
            const card = Number(key);
            if (up.downAt !== null && now >= up.downAt) {
                delete game.up[card];
                if (up.pair) game.gone.push(card);
            }
            // Away Or Gone Player's Cards Turn Down, Lone Card Too
            else if (!up.pair && (!game.slots.includes(up.by) || game.away?.has(up.by) || (up.downAt === null && now >= up.at + aloneFor))) delete game.up[card];
        }
        // A Fresh Deal, Announced Ahead So Pages Fade Together
        if (game.nextDealAt !== null && now >= game.nextDealAt - lead) {
            deal(game, game.nextDealAt);
            effects.push({ kind: "note", text: `Dealt Deck ${game.deal}` });
        }
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || !game.slots.includes(slot) || game.away?.has(slot) || now >= game.endsAt) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        if (now - message.lag < Math.max(game.goAt, game.dealtAt)) return;
        const card = cardIndexAt(game.columns, message);
        if (card < 0 || game.up[card] || game.gone.includes(card)) return;
        // Two Up At Most, Nothing Until They Are Settled
        const mine = Object.values(game.up).filter((up) => up.by === slot);
        if (mine.length >= 2) return;
        const turned: UpCard = { face: game.deck[card], by: slot, at: Math.round(now), downAt: null, pair: false };
        game.up[card] = turned;
        effects.push({ kind: "sound", name: "tick", slot });
        if (!mine.length) return;
        // Ponytail: First Arrival Wins A Card, Else Target Rush's Race
        const pair = mine[0].face === turned.face;
        const downAt = Math.round(now) + (pair ? pairFor : missFor);
        for (const up of [mine[0], turned]) Object.assign(up, { downAt, pair });
        if (!pair) {
            game.run[slot] = 0;
            effects.push({ kind: "sound", name: "miss", slot });
            return;
        }
        game.points[slot] = (game.points[slot] ?? 0) + 1;
        game.run[slot] = (game.run[slot] ?? 0) + 1;
        game.best[slot] = Math.max(game.best[slot] ?? 0, game.run[slot]);
        effects.push({ kind: "sound", name: "coin", slot });
        if (!isCleared(game)) return;
        // A Fresh Deal With 5 S Left, Else The End
        if (game.endsAt - now >= dealLeft) game.nextDealAt = Math.round(now) + dealAfter;
        else game.endsAt = Math.round(now);
    },

    // Faces Only For Cards Face Up, Never The Deck
    view: (game) => ({
        endsAt: game.endsAt,
        columns: game.columns,
        deal: game.deal,
        dealtAt: game.dealtAt,
        up: game.up,
        gone: game.gone,
        points: game.points,
    }),

    control: () => pointer,

    // Remembers Some Cards, Takes Known Pair, Else Turns New
    bot: (view, page) => {
        const keyOf = (card: number) => `face ${view.dealtAt} ${card}`;
        const faceOf = (card: number) => page.noticed?.get(keyOf(card));
        for (const [card, up] of Object.entries(view.up)) if (page.luck(`notice ${card} ${up.at}`) < noticeShare) page.noticed?.set(keyOf(Number(card)), up.face);
        const mine = Object.values(view.up).filter((up) => up.by === page.slot);
        if (page.now < view.dealtAt + 600 || mine.length >= 2) return null;
        const free = [...Array(view.columns * rows).keys()].filter((card) => !view.gone.includes(card) && !view.up[card]);
        if (!free.length) return null;
        const known = mine.length ? free.find((card) => faceOf(card) === mine[0].face) : free.find((card) => faceOf(card) !== undefined && free.some((other) => other !== card && faceOf(other) === faceOf(card)));
        const unseen = free.filter((card) => faceOf(card) === undefined);
        const card = known ?? pick(() => page.luck(`card ${view.deal} ${Math.floor(page.now / 900)} ${mine.length}`), unseen.length ? unseen : free);
        const box = cardAt(view.columns, card);
        return { x: box.x + box.width / 2, y: box.y + box.height / 2, click: true };
    },

    draw: (context, view, page) => {
        const now = page.now;
        drawLayer(context, "pairUp", String(view.columns), (layer) => paintRoom(layer, view.columns));
        // The Fire Off The Board Flickers, The Tea Steams
        drawGlow(context, boardWidth, boardHeight, 520 + 26 * Math.sin(now / 190) + 16 * Math.sin(now / 83), terrain.lava);
        smoke(context, cup.x, cup.y - 10, now, 0.7);
        const fade = ease((now - view.dealtAt) / fadeFor);
        if (fade <= 0) return;
        const boxes = [...Array(view.columns * rows).keys()].map((index) => cardAt(view.columns, index));
        const gone = new Set(view.gone);
        context.globalAlpha = fade;
        // Taken Cards Leave Their Place Pressed In The Cloth
        context.beginPath();
        for (const card of gone) context.roundRect(boxes[card].x + 3, boxes[card].y + 3, cardWidth - 6, cardHeight - 6, radii.inner);
        context.fillStyle = alpha(colours.chrome, 0.2);
        context.fill();
        context.lineWidth = strokes.hair;
        context.strokeStyle = colours.lineStrong;
        context.stroke();
        // Face Down Cards, Your Takeable Hover Darker
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        const holding = you === undefined ? 2 : Object.values(view.up).filter((up) => up.by === you).length;
        const open = now >= view.dealtAt && now < view.endsAt && holding < 2;
        const under = open && spot ? cardIndexAt(view.columns, spot) : -1;
        const hovered = under >= 0 && !gone.has(under) && !view.up[under] ? under : -1;
        context.save();
        context.beginPath();
        boxes.forEach((box, index) => {
            if (!gone.has(index) && !view.up[index]) context.rect(box.x - cardGap / 2, box.y - cardGap / 2, cardWidth + cardGap, cardHeight + cardGap);
        });
        context.clip();
        drawLayer(context, "pairUpBacks", String(view.columns), (layer) => paintBacks(layer, boxes));
        context.restore();
        const hover = ease(shownFor("pairUpHover", hovered >= 0 ? `${view.deal} ${hovered}` : null, now) / pressFor);
        if (hovered >= 0 && hover > 0) {
            const box = boxes[hovered];
            context.globalAlpha = fade * hover;
            context.beginPath();
            context.roundRect(box.x, box.y, box.width, box.height, box.radius);
            context.fillStyle = colours.hover;
            context.fill();
        }
        // Face Up Cards Turn Over, Pairs Fade
        for (const [key, up] of Object.entries(view.up)) {
            const box = boxes[Number(key)];
            if (!box) continue;
            const rising = 2 * ease((now - up.at) / fadeFor) - 1;
            const falling = up.downAt === null || up.pair ? 1 : 1 - 2 * ease((now - (up.downAt - fadeFor)) / fadeFor);
            const share = Math.min(rising, falling);
            const fading = up.pair && up.downAt !== null ? ease((up.downAt - now) / pairFadeFor) : 1;
            context.globalAlpha = fade * fading;
            const open = Math.abs(share) * box.width;
            drawShadows(context, [{ ...box, x: box.x + (box.width - open) / 2, width: open }], { ...depths.slight, drop: 4 + 22 * (1 - Math.abs(share)), alpha: 0.34 });
            drawTurned(context, box, share, () => (share > 0 ? drawFace(context, box, up) : drawBack(context, box)));
        }
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Pair"),

    award: (game) => ({
        title: "Card Shark",
        lines: ["Never turned a wrong card", "Counted every card"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.best[slot] ?? 0) >= 2).map((slot) => ({ slot, value: game.best[slot], text: `${game.best[slot]} in a Row` })),
    }),
} satisfies MiniGame<PairUpGame, PairUpView>;

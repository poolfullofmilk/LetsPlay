import type { Control, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { drawMarkers, drawShape, playerShapes, trace } from "../Players.ts";
import { shuffle } from "../Random.ts";
import type { Box } from "../Theme.ts";
import { boardHeight, boardWidth, colours, countText, drawShadows, ease, fadeFor, markers, pressFor, radii, shownFor, strokes } from "../Theme.ts";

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

// Lone First Card Turns Back Down After A Wait
export const aloneFor = 3000;

// A Cleared Deck Deals Again 1 S Later
export const dealAfter = 1000;
export const dealLeft = 5000;
export const lead = 150;

const faceSize = 40;
const backSize = 12;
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

// A Card's Back: Raised, A Thin Rim, A Faint Diamond
const drawBack = (context: CanvasRenderingContext2D, box: Box) => {
    context.beginPath();
    context.roundRect(box.x, box.y, box.width, box.height, box.radius);
    context.fillStyle = colours.lifted;
    context.fill();
    context.lineWidth = strokes.hair;
    context.strokeStyle = colours.lineStrong;
    context.stroke();
    drawShape(context, "diamond", box.x + box.width / 2, box.y + box.height / 2, backSize, colours.textFaint);
};

const drawFace = (context: CanvasRenderingContext2D, box: Box, up: UpCard) => {
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    context.beginPath();
    context.roundRect(box.x, box.y, box.width, box.height, box.radius);
    context.fillStyle = colours.surface;
    context.fill();
    if (up.pair) {
        context.fillStyle = colours.goodTonal;
        context.fill();
    }
    context.lineWidth = strokes.hair;
    context.strokeStyle = up.pair ? colours.good : colours.lineStrong;
    context.stroke();
    const { shape, solid } = faceOf(up.face);
    if (solid) drawShape(context, shape, middle.x, middle.y, faceSize, colours.text);
    else {
        context.beginPath();
        trace(context, shape, middle.x, middle.y, faceSize);
        context.lineJoin = "round";
        context.lineWidth = strokes.ring;
        context.strokeStyle = colours.text;
        context.stroke();
    }
    drawMarkers(context, [{ slot: up.by, x: box.x + cornerInset, y: box.y + cornerInset, size: markers.small }]);
};

// Squeezed About Its Middle, Positive Shares Show The Face
const drawSqueezed = (context: CanvasRenderingContext2D, box: Box, share: number, draw: () => void) => {
    if (Math.abs(share) < 0.01) return;
    context.save();
    context.translate(box.x + box.width / 2, 0);
    context.scale(Math.abs(share), 1);
    context.translate(-(box.x + box.width / 2), 0);
    draw();
    context.restore();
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

    draw: (context, view, page) => {
        const now = page.now;
        const fade = ease((now - view.dealtAt) / fadeFor);
        if (fade <= 0) return;
        const boxes = [...Array(view.columns * rows).keys()].map((index) => cardAt(view.columns, index));
        const gone = new Set(view.gone);
        context.globalAlpha = fade;
        // Taken Cards Leave A Faint Outline
        context.beginPath();
        for (const card of gone) context.roundRect(boxes[card].x, boxes[card].y, cardWidth, cardHeight, radii.inner);
        context.lineWidth = strokes.hair;
        context.strokeStyle = colours.line;
        context.stroke();
        // Every Card Under One Slight Shadow, Pairs Fading With Theirs
        drawShadows(
            context,
            boxes.filter((box, index) => !gone.has(index) && !view.up[index]?.pair),
        );
        // Face Down Cards, Your Takeable Hover Darker
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        const holding = you === undefined ? 2 : Object.values(view.up).filter((up) => up.by === you).length;
        const open = now >= view.dealtAt && now < view.endsAt && holding < 2;
        const under = open && spot ? cardIndexAt(view.columns, spot) : -1;
        const hovered = under >= 0 && !gone.has(under) && !view.up[under] ? under : -1;
        boxes.forEach((box, index) => {
            if (!gone.has(index) && !view.up[index]) drawBack(context, box);
        });
        const hover = ease(shownFor("pairUpHover", hovered >= 0 ? `${view.deal} ${hovered}` : null, now) / pressFor);
        if (hovered >= 0 && hover > 0) {
            const box = boxes[hovered];
            context.globalAlpha = fade * hover;
            context.beginPath();
            context.roundRect(box.x, box.y, box.width, box.height, box.radius);
            context.fillStyle = colours.hover;
            context.fill();
        }
        // Face Up Cards Squeeze As They Turn, Pairs Fade
        for (const [key, up] of Object.entries(view.up)) {
            const box = boxes[Number(key)];
            if (!box) continue;
            const rising = 2 * ease((now - up.at) / fadeFor) - 1;
            const falling = up.downAt === null || up.pair ? 1 : 1 - 2 * ease((now - (up.downAt - fadeFor)) / fadeFor);
            const share = Math.min(rising, falling);
            const fading = up.pair && up.downAt !== null ? ease((up.downAt - now) / pairFadeFor) : 1;
            if (up.pair) {
                context.globalAlpha = fade * fading;
                drawShadows(context, [box]);
            }
            context.globalAlpha = fade * fading;
            drawSqueezed(context, box, share, () => (share > 0 ? drawFace(context, box, up) : drawBack(context, box)));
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
        entries: game.slots.filter((slot) => (game.best[slot] ?? 0) >= 2).map((slot) => ({ slot, value: game.best[slot], text: `${game.best[slot]} In A Row` })),
    }),
} satisfies MiniGame<PairUpGame, PairUpView>;

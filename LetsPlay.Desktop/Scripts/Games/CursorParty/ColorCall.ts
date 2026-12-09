import type { Lags, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { drawShape } from "../Players.ts";
import { shuffle, whole } from "../Random.ts";
import { belowCue, boardWidth, colours, cueTop, drawBoxes, drawCue, drawShadows, drawText, durationText, ease, fadeFor, gap, markers, pillHeight, radii, sizes, strokes, textWidth, tileGap } from "../Theme.ts";

// Colour And Symbol Both, So Colour Blind Players Play
interface Kind {
    name: string;
    colour: string;
    tint: string;
    shape: Shape;
    turned: boolean;
}

// A Mixed Call: See Means The Picture, Says Means The Name, The Other Shows The Decoy
export type Task = "see" | "says";

// The Last Call's Safe Tiles, Fading As Fresh Ones Come
interface Kept {
    layout: string;
    kind: number;
}

export interface ColorCallGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };

    // The Call Under Way, Its Kind Picked 150 Ms Ahead
    number: number;
    layout: string;
    backAt: number;
    callAt: number;
    dropAt: number;
    kind: number | null;

    // A Mixed Call's Task And The Kind Shown Beside The Answer, Picked With The Kind
    task: Task | null;
    decoy: number | null;
    dropping: boolean;
    last: Kept | null;
    judged: number[];

    // The Call Each Player Went Out At
    out: { [slot: number]: number | undefined };
    safeSince: { [slot: number]: number | undefined };
    closest: { [slot: number]: number | undefined };
}

export interface ColorCallView {
    endsAt: number;
    starts: { [slot: number]: Point };
    number: number;
    layout: string;
    backAt: number;
    callAt: number;
    dropAt: number;
    kind: number | null;
    task: Task | null;
    decoy: number | null;
    last: Kept | null;
    out: { [slot: number]: number | undefined };
}

export const length = 45000;
export const columns = 8;
export const rows = 4;
export const tileSize = 200;
export const gridLeft = (boardWidth - columns * tileSize) / 2;
export const gridTop = belowCue;
export const callLead = 150;

// Each Call 0.25 S Shorter, 0.8 S At Least, So Slow Players Go Out
export const firstCallFor = 3000;
export const callStep = 250;
export const shortestCall = 800;
export const restFor = 1000;
export const downFor = 1000;
export const rewindCap = 150;

// From The Third Call Half Are Mixed, Like Word Trap
export const mixedFrom = 3;
export const mixedShare = 0.5;
const tasks: { [task in Task]: string } = { see: "See", says: "Says" };

// Under The Shortest Call, So Standing Safe From The Call Is Never Close
export const closeFor = 500;
const symbolSize = 44;

export const kinds: Kind[] = [
    { name: "Red Cross", colour: colours.danger, tint: colours.dangerTonal, shape: "plus", turned: true },
    { name: "Green Triangle", colour: colours.good, tint: colours.goodTonal, shape: "triangle", turned: false },
    { name: "Blue Circle", colour: colours.accent, tint: colours.tonal, shape: "circle", turned: false },
    { name: "Yellow Square", colour: colours.warning, tint: colours.warningTonal, shape: "square", turned: false },
];

export const callFor = (number: number) => Math.max(shortestCall, firstCallFor - callStep * (number - 1));

// Each 2 By 2 Block Holds All Four Kinds
export const layoutOf = (random: Random) => {
    const tiles = new Array<number>(columns * rows).fill(0);
    for (let top = 0; top < rows; top += 2) {
        for (let left = 0; left < columns; left += 2) {
            shuffle(random, [0, 1, 2, 3]).forEach((kind, place) => {
                tiles[(top + Math.floor(place / 2)) * columns + left + (place % 2)] = kind;
            });
        }
    }
    return tiles.join("");
};

// The Tile Under A Point, -1 Off The Grid
export const tileAt = (point: Point) => {
    const column = Math.floor((point.x - gridLeft) / tileSize);
    const row = Math.floor((point.y - gridTop) / tileSize);
    return column < 0 || column >= columns || row < 0 || row >= rows ? -1 : row * columns + column;
};

export const centreOf = (tile: number): Point => ({ x: gridLeft + ((tile % columns) + 0.5) * tileSize, y: gridTop + (Math.floor(tile / columns) + 0.5) * tileSize });

const onCalled = (game: ColorCallGame, point: Point | undefined) => {
    const tile = point ? tileAt(point) : -1;
    return tile >= 0 && Number(game.layout[tile]) === game.kind;
};

const lagOf = (lags: Lags, slot: number) => Math.min(Math.max(lags[slot] ?? 0, 0), rewindCap);

// Runners Start On The Grid, Never Over The Void
const onGrid = (spot: Point): Point => ({
    x: Math.min(Math.max(spot.x, gridLeft + tileSize / 2), gridLeft + (columns - 0.5) * tileSize),
    y: Math.min(Math.max(spot.y, gridTop + tileSize / 2), gridTop + (rows - 0.5) * tileSize),
});

// A Kind's Symbol, The Cross Is A Turned Plus
const drawKind = (context: CanvasRenderingContext2D, kind: number, at: Point, size: number) => {
    const look = kinds[kind];
    if (!look.turned) {
        drawShape(context, look.shape, at.x, at.y, size, look.colour);
        return;
    }
    context.save();
    context.translate(at.x, at.y);
    context.rotate(Math.PI / 4);
    drawShape(context, look.shape, 0, 0, size, look.colour);
    context.restore();
};

const boxOf = (tile: number) => ({ x: gridLeft + (tile % columns) * tileSize + tileGap / 2, y: gridTop + Math.floor(tile / columns) * tileSize + tileGap / 2, width: tileSize - tileGap, height: tileSize - tileGap, radius: radii.inner });

// Old Safe Tiles Fade Out, Fresh Ones In, Others Drop
const tilesAt = (view: ColorCallView, now: number) => {
    const tiles: { tile: number; kind: number; alpha: number }[] = [];
    if (view.last && now < view.backAt + fadeFor) {
        const alpha = 1 - ease((now - view.backAt) / fadeFor);
        for (let tile = 0; tile < view.last.layout.length; tile++) if (Number(view.last.layout[tile]) === view.last.kind) tiles.push({ tile, kind: view.last.kind, alpha });
    }
    if (now < view.backAt) return tiles;
    const shown = ease((now - view.backAt) / fadeFor);
    const kept = view.kind !== null && now >= view.dropAt ? 1 - ease((now - view.dropAt) / fadeFor) : 1;
    for (let tile = 0; tile < view.layout.length; tile++) {
        const kind = Number(view.layout[tile]);
        const alpha = shown * (kind === view.kind ? 1 : kept);
        if (alpha > 0) tiles.push({ tile, kind, alpha });
    }
    return tiles;
};

// What A Mixed Call Shows: See Pictures The Answer And Names The Decoy, Says The Other Way Round
export const shownOf = (kind: number, task: Task, decoy: number) => (task === "see" ? { picture: kind, name: decoy } : { picture: decoy, name: kind });

// The Call Fades In, Drains Until The Drop, Fades Away; A Mixed One Plain White Behind Its Task Word
const drawCall = (context: CanvasRenderingContext2D, view: ColorCallView, now: number) => {
    if (view.kind === null || now < view.callAt) return;
    const alpha = ease((now - view.callAt) / fadeFor) * (1 - ease((now - view.dropAt - downFor / 2) / fadeFor));
    if (alpha <= 0) return;
    const look = kinds[view.kind];
    const mixed = view.task !== null && view.decoy !== null ? { task: view.task, ...shownOf(view.kind, view.task, view.decoy) } : null;
    const word = mixed ? tasks[mixed.task] : "";
    const wordWidth = mixed ? textWidth(context, word, sizes.body, 700) + gap : 0;
    const ink = mixed ? colours.text : look.colour;
    context.globalAlpha = alpha;
    const box = drawCue(context, kinds[mixed?.name ?? view.kind].name, ink, mixed ? null : look.tint, wordWidth + markers.card * 2);
    if (mixed) drawText(context, word, box.x + gap, cueTop + pillHeight / 2, { size: sizes.body, weight: 700, colour: colours.accent });
    drawKind(context, mixed?.picture ?? view.kind, { x: box.x + gap + wordWidth + markers.card, y: cueTop + pillHeight / 2 }, markers.card);
    const left = Math.min(1, Math.max(0, (view.dropAt - now) / (view.dropAt - view.callAt)));
    if (left > 0) {
        context.strokeStyle = ink;
        context.lineWidth = strokes.thin;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(box.x + gap, cueTop + pillHeight - 6);
        context.lineTo(box.x + gap + (box.width - gap * 2) * left, cueTop + pillHeight - 6);
        context.stroke();
    }
    context.globalAlpha = 1;
};

export default {
    id: "colorCall",
    title: "Color Call",
    rule: "Stand on the called tile, See means the picture, Says the words",
    blurb: "Find the called tile in time",
    track: "think",
    mouse: "run",
    noticeTop: gridTop,

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: Object.fromEntries(slots.map((slot) => [slot, onGrid(spots[slot])])),
        number: 1,
        layout: layoutOf(random),
        // The First Tiles Show From The Start
        backAt: 0,
        callAt: goAt + restFor,
        dropAt: goAt + restFor + firstCallFor,
        kind: null,
        task: null,
        decoy: null,
        dropping: false,
        last: null,
        judged: [],
        out: {},
        safeSince: {},
        closest: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        // The Call And The Drop, Heard Together On Every Page
        if (game.kind === null && now >= game.callAt - callLead) {
            game.kind = whole(game.random, 0, kinds.length - 1);
            // From The Third Call Half Are Mixed, Each Task Alike, The Decoy Always Another Kind
            const mixed = game.number >= mixedFrom && game.random() < mixedShare;
            game.task = mixed ? (game.random() < 0.5 ? "see" : "says") : null;
            game.decoy = mixed ? (game.kind + whole(game.random, 1, kinds.length - 1)) % kinds.length : null;
            effects.push({ kind: "sound", name: "signal", at: game.callAt });
        }
        if (!game.dropping && now >= game.dropAt - callLead) {
            game.dropping = true;
            effects.push({ kind: "sound", name: "drop", at: game.dropAt });
        }
        const playing = game.slots.filter((slot) => game.out[slot] === undefined && !game.judged.includes(slot));
        // When Each Runner Reached Safety, For Closest Call
        if (now >= game.callAt) {
            for (const slot of playing) game.safeSince[slot] = onCalled(game, positions[slot]) ? (game.safeSince[slot] ?? now) : undefined;
        }
        // Judged At The Drop Plus Their Lag, Away At Once
        if (now >= game.dropAt) {
            for (const slot of playing) {
                const away = game.away?.has(slot) ?? false;
                const judgeAt = game.dropAt + lagOf(lags, slot);
                if (!away && now < judgeAt) continue;
                game.judged.push(slot);
                if (!away && onCalled(game, positions[slot])) {
                    const close = Math.max(0, judgeAt - (game.safeSince[slot] ?? now));
                    if (close < closeFor) game.closest[slot] = Math.min(game.closest[slot] ?? Infinity, close);
                    continue;
                }
                game.out[slot] = game.number;
                effects.push({ kind: "sound", name: "out", slot });
            }
        }
        // One Left Ends It When The Tiles Would Come Back
        if (game.slots.filter((slot) => game.out[slot] === undefined).length <= 1) game.endsAt = Math.min(game.endsAt, now + downFor);
        // Fresh Tiles 150 Ms Ahead, If The Next Drop Fits
        const number = game.number + 1;
        const backAt = game.dropAt + downFor;
        const callAt = backAt + restFor;
        const dropAt = callAt + callFor(number);
        if (now < backAt - callLead || dropAt + rewindCap > game.endsAt) return;
        game.last = game.kind === null ? null : { layout: game.layout, kind: game.kind };
        game.number = number;
        game.layout = layoutOf(game.random);
        game.backAt = backAt;
        game.callAt = callAt;
        game.dropAt = dropAt;
        game.kind = null;
        game.task = null;
        game.decoy = null;
        game.dropping = false;
        game.judged = [];
        game.safeSince = {};
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        number: game.number,
        layout: game.layout,
        backAt: game.backAt,
        callAt: game.callAt,
        dropAt: game.dropAt,
        kind: game.kind,
        task: game.task,
        decoy: game.decoy,
        last: game.last,
        out: game.out,
    }),

    // Out Players Are Ghosts That Touch Nothing
    marks: (game) => Object.fromEntries(game.slots.filter((slot) => game.out[slot] !== undefined).map((slot) => [slot, { ghost: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot] }),

    draw: (context, view, page) => {
        const groups = Map.groupBy(tilesAt(view, page.now), (tile) => tile.alpha);
        // Every Shadow First, So None Darkens Another Tile
        for (const [alpha, group] of groups) {
            context.globalAlpha = alpha;
            drawShadows(
                context,
                group.map((tile) => boxOf(tile.tile)),
            );
        }
        for (const [alpha, group] of groups) {
            context.globalAlpha = alpha;
            drawBoxes(
                context,
                group.map((tile) => ({ ...boxOf(tile.tile), tint: kinds[tile.kind].tint })),
                { fill: colours.lifted, depth: null },
            );
            for (const tile of group) drawKind(context, tile.kind, centreOf(tile.tile), symbolSize);
        }
        context.globalAlpha = 1;
        drawCall(context, view, page.now);
    },

    scoreOf: (view, slot) => (view.out[slot] === undefined ? "In" : "Out"),

    done: (game, now) => now >= game.endsAt,

    // Ranked By The Call Out At, Survivors Share First
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.out[slot] ?? game.number + 1 })),

    resultOf: (game, slot) => (game.out[slot] === undefined ? "Still In" : `Out At Call ${game.out[slot]}`),

    award: (game) => ({
        title: "Closest Call",
        lines: ["Made it with nothing to spare", "Lives for the last moment"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const close = game.closest[slot];
            return close === undefined ? [] : [{ slot, value: close, text: durationText(close) }];
        }),
    }),
} satisfies MiniGame<ColorCallGame, ColorCallView>;

import type { MiniGame, MiniGameState, Point, Random, Wall } from "../Contract.ts";
import { drawShape, lookOf } from "../Players.ts";
import { pick } from "../Random.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import { type Box, boardHeight, boardWidth, colours, countText, drawBoxes, drawPop, drawProgressRing, drawText, ease, edge, fadeFor, fadeOutFor, hudHeight, popFor, radii, sizes, strokes, tileGap } from "../Theme.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// A Dig Under Way: Which Tile, Since When
export interface Dig {
    tile: number;
    since: number;
}

// A Dug Tile, And Who Found Treasure There If Anyone Did
export interface Hole {
    at: number;
    finder?: number;
}

// What Every Page Sees Of A Hole: How Far The Nearest Treasure Is, Or Who Found One There
export interface HoleView extends Hole {
    near?: number;
}

export interface TreasureDigGame extends MiniGameState {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };

    // Hidden Tiles, Never In The View
    treasures: number[];
    dug: { [tile: number]: Hole };
    digs: { [slot: number]: Dig };
    found: BySlot;

    // Every Tile Each Player Dug, For Prospector
    tilesDug: BySlot;
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };
}

export interface TreasureDigView {
    endsAt: number;
    starts: { [slot: number]: Point };

    // Keyed By Tile And Slot, So A Patch Carries Only What Changed
    dug: { [tile: number]: HoleView };
    digs: { [slot: number]: Dig };
    found: BySlot;
}

export const length = 45000;
export const columns = 16;
export const rows = 8;

// 114 Px Tiles From Side To Side, 48 Px In, Centred Between The Bars
export const cellSize = (boardWidth - edge * 2) / columns;
export const gridLeft = edge;
export const gridTop = hudHeight + (boardHeight - hudHeight * 2 - rows * cellSize) / 2;
export const treasureCount = 3;
export const digFor = 700;

// Sand Blows Back Into A Hole, So Eight Diggers Never Run Out Of Ground
export const refillAfter = 12000;
// A Runner Only Crossing A Tile Shows No Ring
const ringAfter = 200;

// Runners Stay Over The Sand
const gridRight = gridLeft + columns * cellSize;
const gridBottom = gridTop + rows * cellSize;
const fence: Wall[] = [
    { x: 0, y: 0, width: boardWidth, height: gridTop },
    { x: 0, y: gridBottom, width: boardWidth, height: boardHeight - gridBottom },
    { x: 0, y: 0, width: gridLeft, height: boardHeight },
    { x: gridRight, y: 0, width: boardWidth - gridRight, height: boardHeight },
];

// The Tile Under A Point, -1 Off The Grid
export const tileAt = (point: Point) => {
    const column = Math.floor((point.x - gridLeft) / cellSize);
    const row = Math.floor((point.y - gridTop) / cellSize);
    return column < 0 || column >= columns || row < 0 || row >= rows ? -1 : row * columns + column;
};

export const centreOf = (tile: number): Point => ({ x: gridLeft + ((tile % columns) + 0.5) * cellSize, y: gridTop + (Math.floor(tile / columns) + 0.5) * cellSize });

// Tiles Apart, The Larger Of The Column And Row Gaps
export const gapOf = (first: number, second: number) => Math.max(Math.abs((first % columns) - (second % columns)), Math.abs(Math.floor(first / columns) - Math.floor(second / columns)));

// Never More Than The Grid Is Wide, Even With Nothing Hidden
export const nearOf = (treasures: readonly number[], tile: number) => Math.min(columns, ...treasures.map((treasure) => gapOf(tile, treasure)));


// Under Sand, Apart From The Others, Not Under A Runner; The Rules Ease Only If Nothing Fits
const hide = (game: TreasureDigGame, runners: Point[]) => {
    const under = new Set(runners.map(tileAt));
    while (game.treasures.length < treasureCount) {
        const free = Array.from({ length: columns * rows }, (_, tile) => tile).filter((tile) => !game.dug[tile] && !game.treasures.includes(tile));
        const apart = (tile: number) => game.treasures.every((other) => gapOf(tile, other) > 1);
        const choices = [free.filter((tile) => apart(tile) && !under.has(tile)), free.filter(apart), free].find((list) => list.length);
        if (!choices) return;
        game.treasures.push(pick(game.random, choices));
    }
};

const boxOf = (tile: number): Box => ({ x: gridLeft + (tile % columns) * cellSize + tileGap / 2, y: gridTop + Math.floor(tile / columns) * cellSize + tileGap / 2, width: cellSize - tileGap, height: cellSize - tileGap, radius: radii.inner });
const sand = Array.from({ length: columns * rows }, (_, tile) => boxOf(tile));

// Warmer The Nearer, The Number Always With It
const warmthOf = (near: number) => (near === 1 ? { tint: colours.warningTonal, ink: colours.warning, edged: true } : near === 2 ? { tint: colours.warningTonal, ink: colours.warning, edged: false } : near === 3 ? { tint: colours.tonal, ink: colours.accent, edged: false } : { tint: null, ink: colours.textFaint, edged: false });

export default {
    id: "treasureDig",
    title: "Treasure Dig",
    rule: "Stand on a tile to dig, a number tells how far the nearest treasure is",
    blurb: "Follow the numbers to the treasure",
    track: "think",
    mouse: "run",
    level: true,

    start: (slots, random, goAt, spots) => {
        const game: TreasureDigGame = {
            random,
            slots,
            endsAt: goAt + length,
            starts: spots,
            treasures: [],
            dug: {},
            digs: {},
            found: Object.fromEntries(slots.map((slot) => [slot, 0])),
            tilesDug: Object.fromEntries(slots.map((slot) => [slot, 0])),
            knocked: {},
            pauses: {},
        };
        hide(game, Object.values(spots));
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        for (const [tile, hole] of Object.entries(game.dug)) if (now >= hole.at + refillAfter) delete game.dug[Number(tile)];

        // A Dash Shoves And Stuns, Which Spoils A Dig
        for (const { victim } of bump(game.slots, positions, game.pauses, now, effects)) game.knocked[victim] = now + shoveStun;

        for (const slot of game.slots) {
            const position = positions[slot];
            // Away, Stunned Or Off The Tile Digs Nothing
            const tile = position && !game.away?.has(slot) && now >= (game.knocked[slot] ?? 0) ? tileAt(position) : -1;
            if (tile < 0 || game.dug[tile]) {
                delete game.digs[slot];
                continue;
            }
            const dig = game.digs[slot];
            if (dig?.tile !== tile) {
                game.digs[slot] = { tile, since: Math.round(now) };
                continue;
            }
            if (now - dig.since < digFor) continue;
            delete game.digs[slot];
            game.tilesDug[slot] += 1;
            const treasure = game.treasures.indexOf(tile);
            if (treasure < 0) {
                game.dug[tile] = { at: Math.round(now) };
                effects.push({ kind: "sound", name: "tick", slot });
                continue;
            }
            game.dug[tile] = { at: Math.round(now), finder: slot };
            game.treasures.splice(treasure, 1);
            game.found[slot] += 1;
            effects.push({ kind: "sound", name: "coin", slot }, { kind: "sound", name: "bank" });
        }

        // A Found Treasure Hides Again At Once, Before Any Page Sees The Numbers
        hide(game, game.slots.flatMap((slot) => positions[slot] ?? []));
    },

    view: (game): TreasureDigView => ({
        endsAt: game.endsAt,
        starts: game.starts,
        dug: Object.fromEntries(Object.entries(game.dug).map(([tile, hole]) => [tile, hole.finder === undefined ? { at: hole.at, near: nearOf(game.treasures, Number(tile)) } : hole])),
        digs: game.digs,
        found: game.found,
    }),

    // Stars Circle A Rival Knocked Off Balance By A Dash
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls: fence }),

    draw: (context, view, page) => {
        drawBoxes(context, sand, { fill: colours.lifted });

        // Holes Open Over The Sand And Fill Back In Over Their Last Second
        for (const [key, hole] of Object.entries(view.dug)) {
            const box = sand[Number(key)];
            const centre = centreOf(Number(key));
            const age = page.now - hole.at;
            context.globalAlpha = ease(age / fadeFor) * (1 - ease((age - refillAfter + fadeOutFor) / fadeOutFor));
            if (hole.finder !== undefined) {
                // A Gem In The Finder's Colour, Popping Out With +1
                const colour = lookOf(hole.finder).colour;
                drawBoxes(context, [box], { fill: colours.page, depth: null });
                drawShape(context, "diamond", centre.x, centre.y, 18 + 8 * (1 - ease(age / popFor)), colour);
                drawPop(context, "+1", centre.x, centre.y - 40, age, colour);
                continue;
            }
            const near = hole.near ?? columns;
            const warmth = warmthOf(near);
            drawBoxes(context, [{ ...box, tint: warmth.tint }], { fill: colours.page, depth: null });
            if (warmth.edged) {
                context.lineWidth = strokes.thin;
                context.strokeStyle = warmth.ink;
                context.beginPath();
                context.roundRect(box.x, box.y, box.width, box.height, box.radius);
                context.stroke();
            }
            drawText(context, String(near), centre.x, centre.y + 2, { size: sizes.heading, weight: 700, colour: warmth.ink, align: "center" });
        }

        // A Thin Ring Fills Round Each Digger, On Every Page
        for (const [key, dig] of Object.entries(view.digs)) {
            const at = page.positions?.[Number(key)];
            const held = page.now - dig.since;
            if (!at || held < ringAfter) continue;
            context.globalAlpha = ease((held - ringAfter) / fadeFor);
            drawProgressRing(context, at.x, at.y, runnerRadius, held / digFor, lookOf(Number(key)).colour);
        }
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.found[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.found[slot] })),

    resultOf: (game, slot) => countText(game.found[slot], "Treasure"),

    award: (game) => ({
        title: "Prospector",
        lines: ["Dug up half the beach", "No tile left unturned"],
        lowest: false,
        entries: game.slots.filter((slot) => game.tilesDug[slot] > 0).map((slot) => ({ slot, value: game.tilesDug[slot], text: countText(game.tilesDug[slot], "Tile") })),
    }),
} satisfies MiniGame<TreasureDigGame, TreasureDigView>;

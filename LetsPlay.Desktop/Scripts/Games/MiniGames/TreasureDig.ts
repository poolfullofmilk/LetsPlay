import type { MiniGame, MiniGameState, Point, Random, BySlot, SomeSlots } from "../Contract.ts";
import { apart, fenceOf, tilesOf } from "../Geometry.ts";
import { lookOf } from "../Players.ts";
import { between, pick, seeded } from "../Random.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import type { Paint } from "../Scenery.ts";
import { disc, litOnce, shine, tuft, underfoot, vignette, flood } from "../Scenery.ts";
import { type Box, alpha, boardHeight, boardWidth, colours, countText, drawLayer, drawPop, drawProgressRing, drawText, ease, edge, fadeFor, fadeOutFor, hudHeight, popFor, radii, sizes, strokes, terrain, tileGap, drawGem, drawGlow } from "../Theme.ts";
import { knockedMarks, zeros } from "../Rounds.ts";
import { drawClods, drawDig, drawHeap, drawHole, drawLife, drawScrape } from "../Toy/Places/TreasureDig.ts";

interface Dig {
    tile: number;
    since: number;
}

interface Hole {
    at: number;
    finder?: number;
}

interface HoleView extends Hole {
    near?: number;
}

export interface TreasureDigGame extends MiniGameState {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };
    treasures: number[];
    dug: { [tile: number]: Hole };
    digs: { [slot: number]: Dig };
    found: BySlot;
    tilesDug: BySlot;
    knocked: SomeSlots;
    pauses: { [pair: string]: number | undefined };
}

export interface TreasureDigView {
    endsAt: number;
    starts: { [slot: number]: Point };
    dug: { [tile: number]: HoleView };
    digs: { [slot: number]: Dig };
    found: BySlot;
}

export const length = 45000;
export const columns = 16;
export const rows = 8;

export const cellSize = (boardWidth - edge * 2) / columns;
export const gridLeft = edge;
export const gridTop = hudHeight + (boardHeight - hudHeight * 2 - rows * cellSize) / 2;
export const treasureCount = 3;
export const digFor = 700;

export const refillAfter = 12000;
const keepsWithin = 10;

const ringAfter = 200;

const gridRight = gridLeft + columns * cellSize;
const gridBottom = gridTop + rows * cellSize;
const fence = fenceOf(gridTop, gridBottom, gridLeft, gridRight);

export const { tileAt, centreOf } = tilesOf(gridLeft, gridTop, cellSize, columns, rows);
const everyTile = [...Array(columns * rows).keys()];

export const gapOf = (first: number, second: number) => Math.max(Math.abs((first % columns) - (second % columns)), Math.abs(Math.floor(first / columns) - Math.floor(second / columns)));

export const nearOf = (treasures: readonly number[], tile: number) => Math.min(columns, ...treasures.map((treasure) => gapOf(tile, treasure)));

const reachOf = (tile: number, point: Point) => {
    const centre = centreOf(tile);
    return Math.hypot(Math.max(0, Math.abs(point.x - centre.x) - cellSize / 2), Math.max(0, Math.abs(point.y - centre.y) - cellSize / 2));
};

const digAt = (dug: { [tile: number]: unknown }, point: Point, digging: number | undefined): number => {
    if (digging !== undefined && !dug[digging] && reachOf(digging, point) <= keepsWithin) return digging;
    const under = tileAt(point);
    if (under < 0 || !dug[under]) return under;
    const touched = [-1, 0, 1].flatMap((row) => [-1, 0, 1].map((column) => tileAt({ x: point.x + column * runnerRadius, y: point.y + row * runnerRadius })));
    return touched.filter((tile) => tile >= 0 && !dug[tile]).sort((first, second) => reachOf(first, point) - reachOf(second, point))[0] ?? -1;
};

const hide = (game: TreasureDigGame, runners: Point[]) => {
    const under = new Set(runners.map(tileAt));
    while (game.treasures.length < treasureCount) {
        const free = everyTile.filter((tile) => !game.dug[tile] && !game.treasures.includes(tile));
        const alone = free.filter((tile) => game.treasures.every((other) => gapOf(tile, other) > 1));
        const choices = [alone.filter((tile) => !under.has(tile)), alone, free].find((list) => list.length);
        if (!choices) return;
        game.treasures.push(pick(game.random, choices));
    }
};

const boxOf = (tile: number): Box => ({ x: gridLeft + (tile % columns) * cellSize + tileGap / 2, y: gridTop + Math.floor(tile / columns) * cellSize + tileGap / 2, width: cellSize - tileGap, height: cellSize - tileGap, radius: radii.inner });
const sand = everyTile.map(boxOf);

const warmthOf = (near: number) => (near === 1 ? { tint: colours.warningTonal, ink: colours.warning, edged: true } : near === 2 ? { tint: colours.warningTonal, ink: colours.warning, edged: false } : near === 3 ? { tint: colours.tonal, ink: colours.accent, edged: false } : { tint: null, ink: colours.textSoft, edged: false });

const damp = "#282219";
const sprayFor = 450;

const traceBoxes = (context: Paint, boxes: readonly Box[]) => {
    context.beginPath();
    for (const box of boxes) context.roundRect(box.x, box.y, box.width, box.height, box.radius);
};

const paintDig = (context: Paint) => {
    const random = seeded(19);
    flood(context, terrain.sand);
    flood(context, alpha(colours.chrome, 0.16));
    for (let dune = 0; dune < 60; dune++) disc(context, alpha(random() < 0.5 ? terrain.plaster : colours.chrome, 0.06), random() * boardWidth, random() * boardHeight, between(random, 60, 170), between(random, 10, 26));

    traceBoxes(
        context,
        sand.map((box) => ({ ...box, y: box.y + 3 })),
    );
    context.fillStyle = alpha(colours.chrome, 0.24);
    context.fill();
    traceBoxes(context, sand);
    context.fillStyle = terrain.sand;
    context.fill();
    context.save();
    context.clip();
    for (let patch = 0; patch < 110; patch++) disc(context, alpha(random() < 0.5 ? terrain.sail : colours.chrome, 0.05), between(random, gridLeft, gridRight), between(random, gridTop, gridBottom), between(random, 50, 190), between(random, 16, 50));
    const ripples = Array.from({ length: 620 }, () => ({ x: between(random, gridLeft, gridRight), y: between(random, gridTop, gridBottom), half: between(random, 12, 30) }));
    for (const [drop, colour] of [
        [0, alpha(colours.chrome, 0.15)],
        [3, alpha(terrain.sail, 0.16)],
    ] as const) {
        context.strokeStyle = colour;
        context.lineWidth = strokes.thin;
        context.lineCap = "round";
        context.beginPath();
        for (const { x, y, half } of ripples) {
            context.moveTo(x - half, y + drop);
            context.quadraticCurveTo(x, y + drop - half * 0.4, x + half, y + drop);
        }
        context.stroke();
    }
    for (let grain = 0; grain < 900; grain++) disc(context, alpha(random() < 0.5 ? terrain.sail : colours.chrome, 0.18), between(random, gridLeft, gridRight), between(random, gridTop, gridBottom), 1 + random());
    context.restore();
    context.fillStyle = alpha(terrain.sail, 0.2);
    context.beginPath();
    for (const box of sand) context.roundRect(box.x + 8, box.y + 1, box.width - 16, strokes.hair, 1);
    context.fill();
    for (const x of [0, boardWidth - 46])
        for (let y = 120; y < gridBottom; y += 74) {
            const spot = { x: x + between(random, 8, 38), y: y + between(random, -18, 18) };
            if (random() < 0.4) tuft(context, terrain.tuft, spot.x, spot.y, 1.3);
            else disc(context, terrain.rock, spot.x, spot.y, 8, 6);
        }
    vignette(context, 0.34);
};

const drawGrains = (context: Paint, spot: Point, seed: number, share: number, count: number, reach: number) => {
    const grains = Array.from({ length: count }, (_, grain) => {
        const angle = grain * 2.4 + seed;
        return [spot.x + Math.cos(angle) * reach * (0.5 + (grain % 3) * 0.25) * ease(share), spot.y + Math.sin(angle) * reach * 0.6 * ease(share) - Math.sin(share * Math.PI) * (16 + (grain % 4) * 9), (0.55 + (grain % 4) * 0.15) * (1 - share)] as const;
    });
    if (drawClods(context, grains)) return;
    context.fillStyle = "#e6bf90";
    context.beginPath();
    for (const [x, y, size] of grains) {
        context.moveTo(x + 6 * size, y);
        context.arc(x, y, 6 * size, 0, Math.PI * 2);
    }
    context.fill();
};

const drawPit = (context: Paint, spot: Point, size: number) => {
    if (!drawScrape(context, spot, size)) disc(context, alpha(colours.chrome, 0.45), spot.x, spot.y, 46 * size, 40 * size);
};

const turnFor = 300;
const clues = new Map<number, { at: number; near: number; was: number; since: number }>();
const clueOf = (tile: number, at: number, near: number, now: number) => {
    const last = clues.get(tile);
    if (last?.at === at && last.near === near) return last;
    const clue = { at, near, was: last?.at === at ? last.near : near, since: now };
    clues.set(tile, clue);
    return clue;
};

const digsIn = (tile: number) => {
    const box = sand[tile];
    return { box, centre: centreOf(tile), right: box.x + box.width, foot: box.y + box.height };
};

const paintHoles = (context: Paint, tiles: readonly number[]) => {
    const holes = tiles.map(digsIn);
    traceBoxes(
        context,
        holes.map((hole) => hole.box),
    );
    context.fillStyle = damp;
    context.fill();
    context.fillStyle = alpha(colours.chrome, 0.55);
    context.beginPath();
    for (const { box } of holes) context.roundRect(box.x, box.y, box.width, 15, [box.radius, box.radius, 4, 4]);
    for (const { box } of holes) context.roundRect(box.x, box.y, 8, box.height, [box.radius, 4, 4, box.radius]);
    context.fill();
    for (const [colour, lift] of [
        ["#57492f", 0],
        ["#7d6e4c", 5],
    ] as const) {
        context.fillStyle = colour;
        context.beginPath();
        for (const { box, right, foot } of holes) {
            context.moveTo(box.x + 12, foot);
            context.quadraticCurveTo(box.x + 20, foot - 20 + lift, box.x + 38, foot - 13 + lift);
            context.quadraticCurveTo(right - 46, foot - 5 + lift, right - 34, foot - 12 + lift);
            context.quadraticCurveTo(right - 18, foot - 22 + lift, right - 8, foot);
        }
        context.fill();
    }
};

const drawFound = (context: Paint, spot: Point, colour: string, age: number, now: number) => {
    const size = 20 + 9 * (1 - ease(age / popFor));
    drawGlow(context, spot.x, spot.y, 62 + 4 * Math.sin(now / 500 + spot.y), colour);
    drawGem(context, spot.x, spot.y, size, colour);
    shine(context, spot.x, spot.y, size, litOnce(age));
};

export default {
    id: "treasureDig",
    title: "Treasure Dig",
    rules: ["Stand on a tile to dig", "A number counts the tiles to a treasure"],
    blurb: "Follow the numbers to the treasure",
    track: "shanty",
    mouse: "run",
    twists: "all",
    level: true,
    luckySpots: ({ dug }) => everyTile.filter((tile) => !dug[tile]).map(centreOf),

    start: (slots, random, goAt, spots) => {
        const game: TreasureDigGame = {
            random,
            slots,
            endsAt: goAt + length,
            starts: spots,
            treasures: [],
            dug: {},
            digs: {},
            found: zeros(slots),
            tilesDug: zeros(slots),
            knocked: {},
            pauses: {},
        };
        hide(game, Object.values(spots));
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        for (const [tile, hole] of Object.entries(game.dug)) if (now >= hole.at + refillAfter) delete game.dug[Number(tile)];

        for (const { victim } of bump(game.slots, positions, game.pauses, now, effects)) game.knocked[victim] = now + shoveStun;

        for (const slot of game.slots) {
            const position = positions[slot];
            const tile = position && !game.away?.has(slot) && now >= (game.knocked[slot] ?? 0) ? digAt(game.dug, position, game.digs[slot]?.tile) : -1;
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
                effects.push({ kind: "sound", name: "dig", slot });
                continue;
            }
            game.dug[tile] = { at: Math.round(now), finder: slot };
            game.treasures.splice(treasure, 1);
            game.found[slot] += 1;
            effects.push({ kind: "sound", name: "coin", slot }, { kind: "sound", name: "bank" });
        }

        hide(game, game.slots.flatMap((slot) => positions[slot] ?? []));
    },

    view: (game): TreasureDigView => ({
        endsAt: game.endsAt,
        starts: game.starts,
        dug: Object.fromEntries(Object.entries(game.dug).map(([tile, hole]) => [tile, hole.finder === undefined ? { at: hole.at, near: nearOf(game.treasures, Number(tile)) } : hole])),
        digs: game.digs,
        found: game.found,
    }),

    marks: knockedMarks,

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls: fence }),

    bot: (view, { slot, now, at, luck }) => {
        const dig = view.digs[slot];
        if (dig && now - dig.since > 120) return null;
        const clues = Object.entries(view.dug).filter(([tile, hole]) => hole.near !== undefined && luck(`miss ${tile} ${hole.at}`) > 0.12);
        const closest = clues.sort(([, first], [, second]) => first.near! - second.near!).slice(0, 2);
        const free = everyTile.filter((tile) => !view.dug[tile]);
        const likely = free.filter((tile) => closest.every(([clue, hole]) => gapOf(tile, Number(clue)) === hole.near));
        const choices = likely.length ? likely : free;
        const beat = Object.keys(view.dug).length;
        const costOf = (tile: number) => apart(centreOf(tile), at) * (0.6 + luck(`${beat} ${tile}`));
        return centreOf(choices.reduce((best, tile) => (costOf(tile) < costOf(best) ? tile : best), choices[0]));
    },

    draw: (context, view, page) => {
        if (drawDig(context)) drawLife(context, page.now);
        else drawLayer(context, "treasureDig", "painted", paintDig);
        for (const slot of Object.keys(view.found)) drawGem(context, -99, -99, 20, lookOf(Number(slot)).colour);

        const holes = Object.entries(view.dug).map(([key, hole]) => {
            const age = page.now - hole.at;
            return { ...hole, tile: Number(key), age, shown: ease(age / fadeFor) * (1 - ease((age - refillAfter + fadeOutFor) / fadeOutFor)) };
        });
        for (const { tile, age } of holes) if (age < fadeFor) drawPit(context, centreOf(tile), 1);
        for (const [shown, alike] of Map.groupBy(holes, (hole) => hole.shown)) {
            context.globalAlpha = shown;
            if (!alike.every(({ tile }) => drawHole(context, centreOf(tile), tile)))
                paintHoles(
                    context,
                    alike.map((hole) => hole.tile),
                );
            const told = alike.flatMap(({ tile, at, near = columns, finder }) => {
                if (finder !== undefined) return [];
                const { was, since } = clueOf(tile, at, near, page.now);
                const share = was === near ? 1 : ease((page.now - since) / turnFor);
                return share < 1 ? [{ tile, near: was, share: 1 - share }, { tile, near, share }] : [{ tile, near, share }];
            });
            for (const level of Map.groupBy(told, ({ near, share }) => `${near} ${share}`).values()) {
                const [{ near, share }] = level;
                const { tint, ink, edged } = warmthOf(near);
                context.globalAlpha = shown * share;
                traceBoxes(
                    context,
                    level.map((hole) => sand[hole.tile]),
                );
                if (tint) {
                    context.fillStyle = tint;
                    context.fill();
                }
                if (edged) {
                    context.lineWidth = strokes.thin;
                    context.strokeStyle = ink;
                    context.stroke();
                }
                for (const { tile } of level) {
                    const centre = centreOf(tile);
                    drawText(context, String(near), centre.x, centre.y, { size: sizes.heading, weight: 700, colour: ink, align: "center" });
                }
            }
            context.globalAlpha = shown;
            for (const { tile, finder } of alike) drawHeap(context, centreOf(tile), tile, finder === undefined);
        }
        for (const { tile, finder, age, shown } of holes) {
            const centre = centreOf(tile);
            context.globalAlpha = shown;
            if (finder !== undefined) drawFound(context, centre, lookOf(finder).colour, age, page.now);
            if (age < sprayFor) drawGrains(context, centre, tile, Math.max(0, age) / sprayFor, 16, 74);
            if (finder !== undefined) drawPop(context, "+1", centre.x, centre.y - 40, age, lookOf(finder).colour);
        }
        context.globalAlpha = 1;
        for (const dig of Object.values(view.digs)) {
            const share = (page.now - dig.since - ringAfter) / (digFor - ringAfter);
            if (share > 0) drawPit(context, centreOf(dig.tile), Math.min(1, share));
        }
        underfoot(context, page.positions);

        const mine = view.digs[page.you ?? -1];
        if (mine) {
            context.globalAlpha = ease((page.now - mine.since) / fadeFor);
            context.lineWidth = strokes.thin;
            context.strokeStyle = lookOf(page.you!).colour;
            traceBoxes(context, [sand[mine.tile]]);
            context.stroke();
        }

        for (const [key, dig] of Object.entries(view.digs)) {
            const at = page.positions?.[Number(key)];
            const held = page.now - dig.since;
            if (!at || held < ringAfter) continue;
            context.globalAlpha = ease((held - ringAfter) / fadeFor);
            drawGrains(context, { x: at.x, y: at.y + 10 }, Number(key) + Math.floor(page.now / 260), (page.now / 260) % 1, 7, 46);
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
        lines: ["Dug up half the desert", "No tile left unturned"],
        lowest: false,
        entries: game.slots.filter((slot) => game.tilesDug[slot] > 0).map((slot) => ({ slot, value: game.tilesDug[slot], text: countText(game.tilesDug[slot], "Tile") })),
    }),
} satisfies MiniGame<TreasureDigGame, TreasureDigView>;

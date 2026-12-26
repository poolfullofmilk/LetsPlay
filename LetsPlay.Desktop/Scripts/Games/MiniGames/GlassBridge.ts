import type { Effect, Marks, MiniGame, MiniGameState, Point, Positions, Random, Rectangle } from "../Contract.ts";
import { endRound, startRound, zeros, roundBreak, placePoints } from "../Rounds.ts";
import { clamp, fenceOf } from "../Geometry.ts";
import { traceSoft } from "../Outline.ts";
import { drawBumped, keepFloating, lookOf } from "../Players.ts";
import { between, seeded, shuffle, whole } from "../Random.ts";
import { bump, runnerDrawn, runnerRadius, shoveStun } from "../Runner.ts";
import { block, disc, fadeDown, flame, frame, glint, house, lamp, line, oak, pine, shape, smoke, rocks, tuft, type Spot, vignette, flood, ring } from "../Scenery.ts";
import { drawAbyss, drawBridge } from "../Toy/Places/GlassBridge.ts";
import { alpha, alphas, boardHeight, boardWidth, castShadows, colours, countFrom, countText, drawBetweenRounds, drawLayer, drawPop, drawSoon, drawStill, drawText, ease, fadeFor, gap, glideOf, hitGrowth, revealFor, sizes, strokes, terrain, toldAhead } from "../Theme.ts";
import { drawPuff, steam } from "../Toy/Smoke.ts";
import { hasToys } from "../Toy/Toys.ts";

interface Tried {
    at: number;
    slot: number;
    holds: boolean;
}

interface Fall extends Point {
    at: number;
}

export interface GlassBridgeGame extends MiniGameState {
    random: Random;
    round: number;
    goAt: number;
    closesAt: number;
    endedAt: number | null;
    rows: number;
    starts: { [slot: number]: Point };
    ways: number[][];
    tried: { [pane: number]: Tried | undefined };
    falls: { [slot: number]: Fall | undefined };
    across: { slot: number; at: number }[];
    stood: { [slot: number]: { pane: number; at: number } | undefined };
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };
    points: { [slot: number]: number };
    fallen: { [slot: number]: number };
}

export interface GlassBridgeView extends Pick<GlassBridgeGame, "round" | "goAt" | "endedAt" | "rows" | "starts" | "tried" | "falls" | "across" | "points"> {
    endsAt: number;
}

export const rounds = 3;
export const roundFor = 25000;
export const speed = 430;

export const bridgeShove = 1000;

export const nudge = 0.3;

export const weighFor = 80;
export const fallFor = 1000;

export const closeFor = toldAhead;


export const steps = 8;
const paneLength = 134;
const beamWidth = 46;
const pitch = paneLength + beamWidth;
export const deck = { top: 250, bottom: 850, left: (boardWidth - steps * pitch + beamWidth) / 2, right: (boardWidth + steps * pitch - beamWidth) / 2 };

export const rowsFor = (count: number): number => (count < 3 ? 2 : count < 5 ? 3 : 4);

export const rails = fenceOf(deck.top, deck.bottom);

export const boxOf = (pane: number, rows: number): Rectangle => {
    const height = (deck.bottom - deck.top) / rows;
    return { x: deck.left + Math.floor(pane / rows) * pitch, y: deck.top + (pane % rows) * height, width: paneLength, height };
};

export const paneAt = (point: Point, rows: number): number => {
    const step = Math.floor((point.x - deck.left) / pitch);
    if (step < 0 || step >= steps || point.x - deck.left - step * pitch >= paneLength) return -1;
    return step * rows + clamp(Math.floor(((point.y - deck.top) * rows) / (deck.bottom - deck.top)), 0, rows - 1);
};

const middle: Point = { x: boardWidth / 2, y: (deck.top + deck.bottom) / 2 };

const inColumn = 5;
const startsOf = (slots: readonly number[]): { [slot: number]: Point } =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const column = Math.floor(place / inColumn);
            const down = (place % inColumn) - (Math.min(inColumn, slots.length) - 1) / 2 + (slots.length > inColumn ? column / 2 - 0.25 : 0);
            return [slot, { x: 196 - column * 110, y: middle.y + down * 112 }];
        }),
    );

export const landings: Point[] = [...Array(10).keys()].map((place) => ({ x: 1742 + Math.floor(place / 5) * 104, y: middle.y + [0, -1, 1, -2, 2][place % 5] * 118 }));

const isAcross = (game: Pick<GlassBridgeGame, "across">, slot: number) => game.across.some((runner) => runner.slot === slot);

const nextRound = (game: GlassBridgeGame, effects: Effect[]) => {
    const goAt = game.endedAt! + roundBreak;
    Object.assign(game, { round: game.round + 1, goAt, closesAt: goAt + roundFor, endedAt: null, starts: startsOf(shuffle(game.random, game.slots)), tried: {}, falls: {}, across: [], stood: {}, knocked: {} });
    startRound(game.slots, game.starts, `Bridge ${game.round}`, effects);
};

const weigh = (game: GlassBridgeGame, slot: number, pane: number, spot: Point, now: number, effects: Effect[]) => {
    const at = Math.round(now);
    if (!game.tried[pane]) {
        const holds = game.ways[game.round - 1][Math.floor(pane / game.rows)] === pane % game.rows;
        game.tried[pane] = { at, slot, holds };
        effects.push({ kind: "sound", name: holds ? "coin" : "crash" });
        if (holds) game.points[slot] += 1;
    }
    if (game.tried[pane].holds) return;
    game.falls[slot] = { x: Math.round(spot.x), y: Math.round(spot.y), at };
    game.fallen[slot] += 1;
    effects.push({ slot, kind: "snap", ...game.starts[slot] }, { kind: "sound", name: "drop", slot });
};

const heap = (context: CanvasRenderingContext2D, seed: number, x: number, y: number, size: number) => {
    for (const [order, tone] of [terrain.cliff, terrain.pack, terrain.powder].entries()) {
        const random = seeded(seed);
        for (let puff = 0; puff < 12; puff++) {
            const [angle, far, wide] = [random() * Math.PI * 2, Math.sqrt(random()), between(random, 0.26, 0.5) * (1 - order * 0.16) * size];
            disc(context, tone, x + (Math.cos(angle) * far + order * 0.07) * size, y + (Math.sin(angle) * far * 0.55 - order * 0.07) * size, wide, wide * 0.8);
        }
    }
};

const edgeOf = (side: 1 | -1, out: number): Spot[] => {
    const random = seeded(out + 5);
    return [...Array(37).keys()].map((index) => {
        const y = index * 31 - 16;
        const held = !out && y > deck.top - 40 && y < deck.bottom + 40;
        return [(side > 0 ? deck.left : deck.right) + side * (out + (held ? 0 : between(random, -16, 16) - (out ? 0 : 8))), y];
    });
};
const cliffOf = (side: 1 | -1, out: number): Spot[] => {
    const back = side > 0 ? 0 : boardWidth;
    return [[back, -20], ...edgeOf(side, out), [back, boardHeight + 20]];
};

const paintDepth = (context: CanvasRenderingContext2D) => {
    const random = seeded(31);
    castShadows(context, 0);
    flood(context, terrain.snow);
    for (let bank = 0; bank < 80; bank++) heap(context, 200 + bank, between(random, 260, 1660), bank * 14 - 20, between(random, 60, 170));
    for (const side of [1, -1] as const) {
        for (const [out, dark] of [[112, 0.6], [74, 0.42], [36, 0.24]]) {
            shape(context, terrain.tile, cliffOf(side, out));
            shape(context, alpha(colours.chrome, dark), cliffOf(side, out));
            line(context, alpha(terrain.sand, 0.5 - dark / 2), strokes.thin, edgeOf(side, out));
        }
        for (let bank = 0; bank < 16; bank++) heap(context, 400 + bank, (side > 0 ? deck.left : deck.right) + side * between(random, 128, 190), bank * 74 - 20, between(random, 36, 70));
    }
    const sunset = context.createLinearGradient(boardWidth, 0, 0, boardHeight);
    for (const [share, colour] of [[0, terrain.lava], [0.4, terrain.bloom], [1, terrain.water]] as const) sunset.addColorStop(share, colour);
    context.globalCompositeOperation = "color";
    context.globalAlpha = alphas.faded;
    flood(context, sunset);
    context.globalCompositeOperation = "soft-light";
    context.globalAlpha = 1;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.globalCompositeOperation = "source-over";
    const [none, calm] = [alpha(colours.chrome, 0), alpha(colours.chrome, 0.5)];
    context.fillStyle = fadeDown(context, deck.top - 120, deck.bottom + 120, none, calm, calm, calm, none);
    context.fillRect(0, deck.top - 120, boardWidth, deck.bottom - deck.top + 240);
    vignette(context, 0.45);
};

const wisps = [...Array(9).keys()].map((index) => {
    const random = seeded(70 + index);
    return { x: between(random, 420, 1500), at: random(), pace: between(random, 42000, 76000), size: between(random, 70, 150), puffs: Array.from({ length: 7 }, () => [between(random, -1.5, 1.5), between(random, -0.5, 0.5), between(random, 0.35, 0.7)] as const) };
});

const flock = [[0, 0], [34, -26], [38, 24], [70, -50], [78, 46]];
const drawBelow = (context: CanvasRenderingContext2D, now: number) => {
    for (const { x, at, pace, size, puffs } of wisps) {
        const y = boardHeight + 160 - ((now / pace + at) % 1) * (boardHeight + 320);
        for (const [grown, strength] of [[1.25, 0.05], [1, 0.07]]) {
            context.fillStyle = alpha(terrain.sail, strength);
            context.beginPath();
            for (const [alongX, alongY, wide] of puffs) {
                context.moveTo(x + (alongX + wide * grown) * size, y + alongY * size);
                context.ellipse(x + alongX * size, y + alongY * size, wide * size * grown, wide * size * grown * 0.7, 0, 0, Math.PI * 2);
            }
            context.fill();
        }
    }
    context.fillStyle = alpha(terrain.sail, alphas.soft);
    context.beginPath();
    for (const [behind, aside] of flock) {
        const x = ((now / 16 + 900) % 2600) - 340 - behind;
        const y = 700 + aside - x * 0.16 + Math.sin(now / 2100 + behind) * 8;
        const span = 14 + 5 * Math.sin(now / 130 + behind);
        traceSoft(context, [[10, 0], [2, -3], [-7, -span], [-4, -2], [-12, 0], [-4, 2], [-7, span], [2, 3]].map(([alongX, alongY]) => [x + alongX, y - 2 + alongY]), 2);
    }
    context.fill();
};

const paintSteel = (context: CanvasRenderingContext2D, rows: number) => {
    const [height, length] = [deck.bottom - deck.top, deck.right - deck.left];
    for (let row = 1; row < rows; row++) block(context, terrain.cliff, deck.left, deck.top + (row * height) / rows - 3, length, 6, 0);
    for (let step = 1; step < steps; step++) {
        const x = deck.left + step * pitch - beamWidth;
        block(context, terrain.slate, x, deck.top, beamWidth, height, 0);
        block(context, terrain.shadow, x + 14, deck.top, beamWidth - 28, height, 0);
        block(context, alpha(terrain.capShade, alphas.soft), x, deck.top, strokes.thin, height, 0);
        block(context, terrain.shadow, x + beamWidth - strokes.thin, deck.top, strokes.thin, height, 0);
        for (let y = deck.top + 18; y < deck.bottom; y += 47) for (const along of [8.5, beamWidth - 8.5]) disc(context, terrain.capShade, x + along, y, 2.8);
    }
    for (const y of [deck.top - 12, deck.bottom]) {
        block(context, terrain.crag, deck.left - 10, y, length + 20, 12, 4);
        block(context, terrain.capShade, deck.left - 10, y, length + 20, 3, 2);
        for (let step = 0; step <= steps; step++) block(context, terrain.slate, deck.left + step * pitch - beamWidth / 2 - 9, y - 4, 18, 20, 4);
    }
};

const paintCliffs = (context: CanvasRenderingContext2D) => {
    const random = seeded(12);
    for (const side of [1, -1] as const) {
        const at = (along: number) => (side > 0 ? along : boardWidth - along);
        context.save();
        context.beginPath();
        for (const [x, y] of cliffOf(side, 0)) context.lineTo(x, y);
        context.clip();
        const left = side > 0 ? 0 : deck.right - 20;
        context.fillStyle = terrain.thicket;
        context.fillRect(left, 0, deck.left + 20, boardHeight);
        for (let patch = 0; patch < 90; patch++) disc(context, alpha(random() < 0.6 ? terrain.canopy : terrain.lichen, 0.2), at(between(random, 0, 270)), between(random, 60, 1040), between(random, 30, 90), between(random, 8, 22));
        context.fillStyle = fadeDown(context, deck.top, deck.bottom, alpha(terrain.trunk, 0), alpha(terrain.trunk, 0.4), alpha(terrain.trunk, 0.46), alpha(terrain.trunk, 0.4), alpha(terrain.trunk, 0));
        context.fillRect(left, deck.top, deck.left + 20, deck.bottom - deck.top);
        for (let patch = 0; patch < 44; patch++) disc(context, alpha(random() < 0.5 ? terrain.timber : terrain.sand, 0.16), at(between(random, 0, 262)), between(random, deck.top + 60, deck.bottom - 60), between(random, 30, 90), between(random, 5, 13));
        for (let pebble = 0; pebble < 26; pebble++) disc(context, alpha(terrain.slab, 0.5), at(between(random, 6, 240)), between(random, deck.top + 20, deck.bottom - 20), between(random, 2, 5), between(random, 1.5, 3.5));
        context.restore();
        line(context, alpha(terrain.sand, 0.5), strokes.ring, edgeOf(side, 0));
        block(context, terrain.crag, side > 0 ? deck.left - 20 : deck.right, deck.top, 20, deck.bottom - deck.top, 0);
        for (let y = deck.top; y < deck.bottom; y += 60) block(context, terrain.slab, side > 0 ? deck.left - 19 : deck.right + 1, y + 1, 18, 58, 3);
        for (const y of [deck.top - 8, deck.bottom + 14]) {
            for (const post of [0, 1, 2, 3]) line(context, terrain.thatch, strokes.thin, [[at(post * 66 - 10), y - 18], [at(post * 66 + 23), y - 6], [at(post * 66 + 56), y - 18]]);
            for (const post of [0, 1, 2, 3, 4]) block(context, terrain.timber, at(post * 66 - 10) - 5, y - 24, 10, 28, 3);
        }
    }
    for (const [x, y, size] of [[40, 150, 1.1], [104, 190, 0.9], [176, 142, 1], [30, 960, 1], [24, 1030, 1.1], [1894, 190, 1.1], [1730, 150, 0.9], [1898, 1010, 1]]) pine(context, x, y, size);
    for (const [x, y, size] of [[200, 990, 1.05], [1752, 1000, 1]]) oak(context, x, y, size);
    house(context, 1816, 196, 1.5, terrain.plaster, terrain.tile, true);
    disc(context, terrain.shadow, 112, 972, 52, 12);
    shape(context, terrain.thatch, [[62, 970], [104, 900], [160, 970]]);
    shape(context, terrain.sail, [[62, 970], [104, 900], [116, 970]]);
    shape(context, terrain.timber, [[80, 970], [103, 914], [104, 970]]);
    for (const [x, y] of [[236, 946], [1700, 910]]) rocks(context, x, y, 1);
    for (const [x, y] of [[44, 330], [20, 560], [120, 812], [1890, 320], [1880, 590], [1800, 826]]) tuft(context, terrain.frond, x, y, 0.9);
    for (const [x, y] of [[238, 226], [1682, 226], [238, 914], [1682, 914]]) lamp(context, x, y, 46);
    for (let ring = 0; ring < 9; ring++) disc(context, ring % 2 ? terrain.crag : terrain.slab, 1832 + Math.cos(ring * 0.7) * 25, 944 + Math.sin(ring * 0.7) * 12, 6, 5);
    for (const lean of [-1, 1]) line(context, terrain.timber, 7, [[1832 - lean * 15, 948], [1832 + lean * 13, 936]]);
};

const cornersOf = ({ x, y, width, height }: Rectangle): Spot[] => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];

const paneRadius = 12;
const [frost, gloom] = ["#e2eff2", "#141b3a"];

const paintHole = (context: CanvasRenderingContext2D, width: number, height: number) => {
    const deep = context.createRadialGradient(0, 0, 10, 0, 0, Math.max(width, height) * 0.62);
    for (const [share, strength] of [[0, 0.2], [0.55, 0.36], [1, 0.74]] as const) deep.addColorStop(share, alpha(gloom, strength));
    context.fillStyle = deep;
    context.beginPath();
    context.roundRect(-width / 2, -height / 2, width, height, paneRadius);
    context.fill();
};

const paintRim = (context: CanvasRenderingContext2D, width: number, height: number, variant: number) => {
    const random = seeded(variant + 1);
    const teeth: Spot[] = [];
    for (const [side, [x, y]] of cornersOf({ x: -width / 2, y: -height / 2, width, height }).entries()) {
        const [alongX, alongY] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side];
        const length = side % 2 ? height : width;
        for (let [along, tooth] = [between(random, 10, 18), variant + side]; along < length - 8; along += between(random, 9, 30), tooth++) {
            const deep = tooth % 2 ? between(random, 4, 9) : between(random, 11, 24) + (random() < 0.3 ? 16 : 0);
            teeth.push([x + alongX * along - alongY * deep, y + alongY * along + alongX * deep]);
        }
    }
    context.save();
    context.beginPath();
    context.roundRect(2 - width / 2, 2 - height / 2, width - 4, height - 4, paneRadius);
    context.clip();
    context.save();
    context.translate(3, 5);
    context.beginPath();
    traceSoft(context, teeth, 3);
    context.strokeStyle = alpha(gloom, 0.4);
    context.lineWidth = 9;
    context.stroke();
    context.restore();
    context.beginPath();
    context.roundRect(-width / 2, -height / 2, width, height, paneRadius);
    traceSoft(context, teeth, 3);
    const light = context.createLinearGradient(-width / 2, -height / 2, width / 2, height / 2);
    for (const [share, strength] of [[0, 0.6], [0.5, 0.3], [1, 0.46]] as const) light.addColorStop(share, alpha(frost, strength));
    context.fillStyle = light;
    context.fill("evenodd");
    context.beginPath();
    traceSoft(context, teeth, 3);
    context.strokeStyle = alpha(terrain.cap, 0.95);
    context.lineWidth = 2;
    context.stroke();
    context.beginPath();
    for (const [tooth, [x, y]] of teeth.entries()) if (tooth % 3 === 0) { context.moveTo(x, y); context.lineTo(x * 1.2 + between(random, -9, 9), y * 1.2 + between(random, -9, 9)); }
    context.strokeStyle = alpha(gloom, 0.28);
    context.lineWidth = 1.4;
    context.stroke();
    context.restore();
};

const sunk = ({ x, y }: Point, size: number): Point => ({ x: x + (middle.x - x) * (1 - size) * 0.06, y: y + (middle.y - y) * (1 - size) * 0.06 });

const shardsFor = 900;
const drawShards = (context: CanvasRenderingContext2D, pane: number, box: Rectangle, share: number) => {
    const random = seeded(pane + 90);
    const size = 1 / (1 + share * share * 7);
    const down = Math.round(box.height / 46);
    context.lineWidth = 1.6 * size;
    for (let shard = 0; shard < down * 3; shard++) {
        const from = { x: box.x + ((shard % 3) + between(random, 0.2, 0.8)) * (box.width / 3), y: box.y + (Math.floor(shard / 3) + between(random, 0.2, 0.8)) * (box.height / down) };
        const turn = random() * 6 + share * between(random, -6, 6);
        const wide = between(random, 12, 34) * size;
        const { x, y } = sunk({ x: from.x + share * between(random, -24, 24), y: from.y + share * between(random, -24, 24) }, size);
        context.beginPath();
        traceSoft(context, [[0, 1], [1.7, 0.8], [3.6, 0.8]].map(([corner, share]) => [x + Math.cos(turn + corner) * wide * share, y + Math.sin(turn + corner) * wide * share]), wide * 0.12);
        context.fillStyle = alpha(frost, (0.16 + 0.5 * Math.sin(turn * 2) ** 2) * (1 - share));
        context.fill();
        context.strokeStyle = alpha(terrain.cap, 0.9 * (1 - share));
        context.stroke();
    }
};

const paintUntried = (context: CanvasRenderingContext2D, width: number, height: number) => {
    const [x, y, glass] = [-width / 2, -height / 2, context.createLinearGradient(-width / 2, -height / 2, width / 2, height / 2)];
    for (const [share, strength] of [[0, 0.46], [0.5, 0.2], [1, 0.36]] as const) glass.addColorStop(share, alpha(frost, strength));
    context.save();
    context.beginPath();
    context.roundRect(x, y, width, height, paneRadius);
    context.clip();
    context.fillStyle = glass;
    context.fillRect(x, y, width, height);
    for (const [from, wide, strength] of [[8, 34, 0.17], [54, 10, 0.13]]) shape(context, alpha(frost, strength), [[x + from, y + height], [x + from + wide, y + height], [x + from + wide + height * 0.36, y], [x + from + height * 0.36, y]]);
    context.restore();
    for (const [inset, colour, wide] of [[6.4, alpha(gloom, 0.3), 2.6], [5, alpha(terrain.cap, 0.86), 2]] as const) {
        context.strokeStyle = colour;
        context.lineWidth = wide;
        frame(context, x + inset, y + inset, width - 2 * inset, height - 2 * inset, paneRadius - 4);
    }
};

const paintLit = (context: CanvasRenderingContext2D, width: number, height: number) => {
    const [x, y, glow] = [-width / 2, -height / 2, context.createRadialGradient(0, 0, 10, 0, 0, Math.max(width, height) * 0.66)];
    for (const [share, strength] of [[0, 0.24], [0.6, 0.42], [1, 0.76]] as const) glow.addColorStop(share, alpha(colours.good, strength));
    block(context, alpha(frost, 0.2), x, y, width, height, paneRadius);
    context.fillStyle = glow;
    context.beginPath();
    context.roundRect(x, y, width, height, paneRadius);
    context.fill();
    for (const [inset, colour, wide] of [[4, colours.good, strokes.thin], [7.6, alpha(terrain.cap, 0.55), 1.6]] as const) {
        context.strokeStyle = colour;
        context.lineWidth = wide;
        frame(context, x + inset, y + inset, width - 2 * inset, height - 2 * inset, paneRadius - 4);
    }
};

const drawPane = (context: CanvasRenderingContext2D, kind: string, { x, y, width, height }: Rectangle, paint: (still: CanvasRenderingContext2D, width: number, height: number) => void) => drawStill(context, `plate glass ${kind} ${height}`, [x + width / 2, y + height / 2, width, height], (still) => paint(still, width, height));

const drawLit = (context: CanvasRenderingContext2D, pane: number, box: Rectangle, since: number, now: number) => {
    const flash = 1 - ease(since / 500);
    drawPane(context, "lit", box, paintLit);
    if (flash > 0) block(context, alpha(terrain.cap, flash * 0.6), box.x, box.y, box.width, box.height, paneRadius);
    for (const [corner, [x, y]] of cornersOf(box).entries()) glint(context, alpha(terrain.cap, 0.75 + 0.25 * Math.sin(now / 500 + corner + pane)), x + (x > box.x ? -13 : 13), y + (y > box.y ? -13 : 13), 9 + flash * 10);
};

const shownOf = (view: GlassBridgeView, step: number, now: number) => {
    if (view.endedAt !== null) return 1;
    return view.round > 1 ? ease((now - view.goAt + countFrom * 1000 - step * 100) / (fadeFor * 2)) : 1;
};

const drawHoles = (context: CanvasRenderingContext2D, view: GlassBridgeView, now: number) => {
    for (const [key, tried] of Object.entries(view.tried)) {
        if (!tried || tried.holds) continue;
        context.globalAlpha = shownOf(view, 0, now);
        drawPane(context, "hole", boxOf(Number(key), view.rows), paintHole);
    }
    context.globalAlpha = 1;
};

const drawGlass = (context: CanvasRenderingContext2D, view: GlassBridgeView, positions: Positions, now: number) => {
    const weighed = new Set(Object.values(positions).map((spot) => (spot ? paneAt(spot, view.rows) : -1)));
    for (let pane = 0; pane < steps * view.rows; pane++) {
        context.globalAlpha = shownOf(view, Math.floor(pane / view.rows), now);
        if (!context.globalAlpha) continue;
        const box = boxOf(pane, view.rows);
        const tried = view.tried[pane];
        if (!tried) {
            drawPane(context, "untried", box, paintUntried);
            const share = glideOf(`weighed ${pane}`, weighed.has(pane), now, weighFor);
            if (share) block(context, alpha(frost, 0.32 * share), box.x, box.y, box.width, box.height, paneRadius);
        } else if (tried.holds) drawLit(context, pane, box, now - tried.at, now);
        else {
            const variant = (Math.floor(pane / view.rows) * 3 + (pane % view.rows) * 2) % 5;
            drawPane(context, `rim ${variant}`, box, (still, width, height) => paintRim(still, width, height, variant));
            const share = Math.max(0, (now - tried.at) / shardsFor);
            if (share < 1) drawShards(context, pane, box, share);
        }
    }
    context.globalAlpha = 1;
};

const slipped: Positions = {};
const isBy = (spot: Point | null | undefined, { x, y }: Point): spot is Point => !!spot && spot.x > deck.left && Math.hypot(spot.x - x, spot.y - y) < paneLength;
const drawFalls = (context: CanvasRenderingContext2D, view: GlassBridgeView, positions: Positions, now: number) => {
    for (const step of [12, 15, runnerRadius * runnerDrawn]) keepFloating(context, Object.keys(view.points).map(Number), step);
    for (const [key, fall] of Object.entries(view.falls)) {
        if (!fall) continue;
        const slot = Number(key);
        const from = (slipped[slot] = [positions[slot], slipped[slot]].find((spot) => isBy(spot, fall)) ?? fall);
        const share = clamp((now - fall.at) / fallFor, 0, 1);
        const size = 1 / (1 + share * share * 8);
        const hole = deck.left + Math.floor((fall.x - deck.left) / pitch) * pitch + paneLength / 2;
        const { x, y } = sunk({ x: from.x + (hole - from.x) * ease(share * 2), y: from.y }, size);
        const puff = Math.max(0, share * 5 - 4);
        if (puff && hasToys()) {
            context.globalAlpha = Math.min(1, puff * 6) * (1 - puff);
            for (const side of [-1, 1]) drawPuff(context, steam, slot + side + 1, x + side * puff * 12, y - puff * 8, 16 + puff * 30, side * puff * 0.4);
            context.globalAlpha = 1;
        } else if (puff) disc(context, alpha(terrain.sail, 0.35 * (1 - puff)), x, y, 6 + puff * 16);
        context.save();
        context.translate(x, y);
        context.rotate(share * share * 9);
        drawBumped(context, slot, 0, 0, runnerRadius * runnerDrawn * size, Math.min(1, (1 - share) * 4), true);
        context.restore();
    }
};

const drawReturns = (context: CanvasRenderingContext2D, view: GlassBridgeView, now: number) => {
    for (const [key, fall] of Object.entries(view.falls)) {
        const share = fall ? (now - fall.at - fallFor * 0.6) / (fallFor * 0.4) : 0;
        if (share <= 0 || share > 1) continue;
        const { x, y } = view.starts[Number(key)];
        ring(context, alpha(lookOf(Number(key)).colour, share), strokes.thin, x, y, runnerRadius + (1 - ease(share)) * hitGrowth);
    }
};

const drawLandings = (context: CanvasRenderingContext2D, view: GlassBridgeView, now: number, isLaid: boolean) => {
    for (const [place, tone] of [terrain.gold, terrain.capShade, terrain.tile].entries()) {
        const { x, y } = landings[place];
        if (!isLaid) {
            disc(context, terrain.shadow, x + 3, y + 5, 34, 30);
            disc(context, terrain.crag, x, y, 33, 29);
            disc(context, terrain.slab, x, y - 3, 31, 27);
            ring(context, tone, strokes.thin, x, y - 3, 25, 21);
        }
        context.globalAlpha = 1 - ease((now - (view.across[place]?.at ?? now)) / fadeFor);
        drawText(context, String(place + 1), x, y, { size: sizes.title, weight: 700, colour: colours.chrome, align: "center" });
        context.globalAlpha = 1;
    }
    for (const [place, { slot, at }] of view.across.entries()) if (place < placePoints.length) drawPop(context, `+${placePoints[place]}`, landings[place].x + 52, landings[place].y + 12, now - at - 400, lookOf(slot).colour);
};

const dareEvery = 400;

export default {
    id: "glassBridge",
    title: "Glass Bridge",
    rules: ["Be the first across", "Only one pane in each step holds"],
    blurb: "After you please",
    track: "sneak",
    mouse: "run",
    air: "leaves",
    level: true,
    luckySpots: ({ rows, tried }) =>
        Object.entries(tried).flatMap(([pane, glass]) => {
            const { x, y, width, height } = boxOf(Number(pane), rows);
            return glass?.holds ? [{ x: x + width / 2, y: y + height / 2 }] : [];
        }),

    start: (slots, random, goAt) => {
        const rows = rowsFor(slots.length);
        return {
            random,
            slots,
            round: 1,
            goAt,
            closesAt: goAt + roundFor,
            endedAt: null,
            rows,
            starts: startsOf(shuffle(random, slots)),
            ways: Array.from({ length: rounds }, () => Array.from({ length: steps }, () => whole(random, 0, rows - 1))),
            tried: {},
            falls: {},
            across: [],
            stood: {},
            knocked: {},
            pauses: {},
            points: zeros(slots),
            fallen: zeros(slots),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            if (game.round < rounds && now >= game.endedAt + revealFor) nextRound(game, effects);
            return;
        }
        if (now < game.goAt) return;
        for (const [key, fall] of Object.entries(game.falls)) if (fall && now >= fall.at + fallFor) delete game.falls[Number(key)];
        const present = game.slots.filter((slot) => !game.away?.has(slot));
        const walking = present.filter((slot) => positions[slot] && !game.falls[slot] && !isAcross(game, slot)).sort((one, other) => positions[other]!.x - positions[one]!.x);
        const bumps: Effect[] = [];
        for (const { victim } of bump(walking, positions, game.pauses, now, bumps, bridgeShove)) game.knocked[victim] = now + shoveStun;
        for (const effect of bumps) effects.push(effect.kind === "push" && Math.hypot(effect.x, effect.y) < bridgeShove - 1 ? { ...effect, x: effect.x * nudge, y: effect.y * nudge } : effect);
        for (const slot of walking) {
            const spot = positions[slot]!;
            const pane = paneAt(spot, game.rows);
            if (pane < 0) delete game.stood[slot];
            else if (game.stood[slot]?.pane !== pane) game.stood[slot] = { pane, at: now };
            else if (now - game.stood[slot].at >= weighFor) weigh(game, slot, pane, spot, now, effects);
            if (spot.x < deck.right) continue;
            game.points[slot] += placePoints[game.across.length] ?? 0;
            game.across.push({ slot, at: Math.round(now) });
            effects.push({ kind: "sound", name: "win", slot });
        }
        if (now + closeFor < game.closesAt && (game.across.length >= placePoints.length || present.every((slot) => isAcross(game, slot)))) {
            game.closesAt = now + closeFor;
            effects.push({ kind: "sound", name: "whistle" });
        }
        if (now >= game.closesAt) endRound(game, rounds, roundBreak, now, effects);
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? roundBreak : revealFor) : now < game.goAt ? game.goAt : game.closesAt,
        round: game.round,
        goAt: game.goAt,
        endedAt: game.endedAt,
        rows: game.rows,
        starts: game.starts,
        tried: game.tried,
        falls: game.falls,
        across: game.across,
        points: game.points,
    }),

    marks: (game, now) => {
        const marks: Marks = {};
        for (const slot of game.slots) {
            if (game.falls[slot]) marks[slot] = { hidden: true };
            else if (now < (game.knocked[slot] ?? 0)) marks[slot] = { knocked: true };
        }
        return marks;
    },

    control: (view, slot, now) => {
        const place = view.across.findIndex((runner) => runner.slot === slot);
        return { mode: "run", at: view.starts[slot], speed, walls: rails, holds: place < 0 ? [] : [{ ...landings[place], radius: boardWidth }], frozen: now < view.goAt || view.endedAt !== null || now < (view.falls[slot]?.at ?? -Infinity) + fallFor };
    },

    bot: (view, page) => {
        if (page.now < view.goAt || view.endedAt !== null || view.falls[page.slot] || isAcross(view, page.slot)) return null;
        const { rows } = view;
        const ahead = Math.max(0, Math.ceil((page.at.x - deck.left - paneLength) / pitch));
        const beam = deck.left + ahead * pitch - beamWidth / 2;
        if (paneAt(page.at, rows) >= 0) {
            const prey = Object.entries(page.positions).find(([key, spot]) => spot && Number(key) !== page.slot && spot.x > page.at.x + 20 && Math.hypot(spot.x - page.at.x, (spot.y - page.at.y) * 2) < 120 && paneAt(spot, rows) < 0 && !view.tried[paneAt({ x: spot.x + beamWidth, y: spot.y }, rows)]?.holds)?.[1];
            if (prey && page.luck(`shove ${Math.floor(page.now / 1500)}`) < 0.3) return { x: prey.x, y: prey.y, dash: true };
            return { x: beam + pitch, y: page.at.y };
        }
        const step = [...Array(rows).keys()].map((row) => ahead * rows + row);
        const open = step.filter((pane) => !view.tried[pane]);
        const lit = step.find((pane) => view.tried[pane]?.holds);
        const box = boxOf(lit ?? open[Math.floor(page.luck(`pick ${view.round} ${ahead} ${open.length}`) * open.length)], rows);
        const lane = box.y + box.height * (0.5 + (page.luck("lane") - 0.5) * 0.5);
        const aligned = Math.abs(page.at.y - (box.y + box.height / 2)) < box.height / 2 - runnerRadius;
        const dares = lit !== undefined || open.length === 1 || page.luck(`dare ${view.round} ${ahead} ${open.length} ${Math.floor(page.now / dareEvery)}`) < 0.15 + page.luck("nerve") * 0.55;
        return { x: aligned && dares ? beam + pitch : beam, y: lane };
    },

    draw: (context, view, page) => {
        const { now } = page;
        const isBuilt = drawAbyss(context, now);
        if (!isBuilt) {
            drawLayer(context, "glassBridgeDepth", "depth", paintDepth, 1.8);
            drawBelow(context, now);
        }
        drawHoles(context, view, now);
        drawFalls(context, view, page.positions ?? {}, now);
        drawGlass(context, view, page.positions ?? {}, now);
        const isLaid = isBuilt && drawBridge(context, view.rows, now);
        if (!isLaid) {
            drawLayer(context, "glassBridge", `bridge ${view.rows}`, (layer) => {
                paintSteel(layer, view.rows);
                paintCliffs(layer);
            }, 1.9);
            flame(context, 1832, 942, now, 1.5);
            smoke(context, 1832, 914, now, 1.4);
        }
        drawLandings(context, view, now, isLaid);
        drawReturns(context, view, now);
        for (const [key, tried] of Object.entries(view.tried)) {
            if (!tried?.holds) continue;
            const box = boxOf(Number(key), view.rows);
            drawPop(context, "+1", box.x + box.width / 2, box.y + box.height / 2 - runnerRadius - gap, now - tried.at, lookOf(tried.slot).colour);
        }
        const closes = glideOf("closes", view.endedAt === null && view.endsAt > view.goAt && view.endsAt - page.now < toldAhead, page.now, fadeFor, fadeFor, 0);
        context.globalAlpha = ease(closes);
        if (closes) drawSoon(context, "The Bridge Closes", view.endedAt === null ? view.endsAt - page.now : 0);
        context.globalAlpha = 1;
        drawBetweenRounds(context, { ...view, out: {}, winner: view.across[0]?.slot ?? null }, page, rounds);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + revealFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Guinea Pig",
        lines: ["Tested the glass for everyone else", "Knows every cloud down there by name"],
        lowest: false,
        entries: game.slots.filter((slot) => game.fallen[slot] >= 2).map((slot) => ({ slot, value: game.fallen[slot], text: countText(game.fallen[slot], "Fall") })),
    }),
} satisfies MiniGame<GlassBridgeGame, GlassBridgeView>;

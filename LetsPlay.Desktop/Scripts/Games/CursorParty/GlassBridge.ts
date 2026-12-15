import type { Effect, Marks, MiniGame, MiniGameState, Point, Positions, Rectangle } from "../Contract.ts";
import { drawShape, lookOf } from "../Players.ts";
import { between, seeded, whole } from "../Random.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import { type Spot, block, disc, fadeDown, flame, glint, house, lamp, line, oak, pine, shape, smoke, stone, tuft, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countFrom, countText, drawBetweenRounds, drawLayer, drawPop, drawText, ease, fadeFor, revealFor, sizes, strokes, terrain } from "../Theme.ts";

// A Pane Someone Weighed On, And Who Was First
export interface Tried {
    at: number;
    slot: number;
    holds: boolean;
}

// Where A Runner Went Through, And When
export interface Fall extends Point {
    at: number;
}

export interface GlassBridgeGame extends MiniGameState {
    round: number;
    goAt: number;
    closesAt: number;
    endedAt: number | null;
    rows: number;
    starts: { [slot: number]: Point };

    // Each Step's Row That Holds, Never Shown
    ways: number[][];
    tried: { [pane: number]: Tried | undefined };
    falls: { [slot: number]: Fall | undefined };
    across: { slot: number; at: number }[];

    // The Pane Under Each Runner, And Since When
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

// A Dash Shoves 250 Px, Onto Glass Nobody Tried
export const bridgeShove = 1000;

// A Plain Bump At This Share, 50 Px
export const nudge = 0.3;

// A Pane Settles After This Long, Clipped Corners Forgiven
export const weighFor = 80;
export const fallFor = 1000;

// The First Three Across Score, The Third Closes The Bridge
export const prizes = [3, 2, 1];
export const closeFor = 1000;

// The Result Shows, Then A Party Style Count
export const showFor = revealFor;
export const breakBetween = showFor + countFrom * 1000;

// Eight Steps Of Glass From Cliff To Cliff, Steel Between
export const steps = 8;
const paneLength = 134;
const beamWidth = 46;
const pitch = paneLength + beamWidth;
export const deck = { top: 250, bottom: 850, left: (boardWidth - steps * pitch + beamWidth) / 2, right: (boardWidth + steps * pitch - beamWidth) / 2 };

// More Runners Get More Panes To Try
export const rowsFor = (count: number): number => (count < 3 ? 2 : count < 5 ? 3 : 4);

// Nobody Leaves The Deck Or The Cliff Path Sideways
export const rails: Rectangle[] = [
    { x: 0, y: 0, width: boardWidth, height: deck.top },
    { x: 0, y: deck.bottom, width: boardWidth, height: boardHeight - deck.bottom },
];

// Panes Count Down Each Step, Then On To The Next
export const boxOf = (pane: number, rows: number): Rectangle => {
    const height = (deck.bottom - deck.top) / rows;
    return { x: deck.left + Math.floor(pane / rows) * pitch, y: deck.top + (pane % rows) * height, width: paneLength, height };
};

// The Pane Under A Point, -1 On Steel And Rock
export const paneAt = (point: Point, rows: number): number => {
    const step = Math.floor((point.x - deck.left) / pitch);
    if (step < 0 || step >= steps || point.x - deck.left - step * pitch >= paneLength) return -1;
    return step * rows + Math.min(rows - 1, Math.max(0, Math.floor(((point.y - deck.top) * rows) / (deck.bottom - deck.top))));
};

const middle: Point = { x: boardWidth / 2, y: (deck.top + deck.bottom) / 2 };

// Five In A Column, The Second Standing In The Gaps
const inColumn = 5;
const startsOf = (slots: readonly number[]): { [slot: number]: Point } =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const column = Math.floor(place / inColumn);
            const down = (place % inColumn) - (Math.min(inColumn, slots.length) - 1) / 2 + (slots.length > inColumn ? column / 2 - 0.25 : 0);
            return [slot, { x: 196 - column * 110, y: middle.y + down * 112 }];
        }),
    );

// Where Each One Across Stands, The First In The Middle
export const landings: Point[] = [...Array(10).keys()].map((place) => ({ x: 1742 + Math.floor(place / 5) * 104, y: middle.y + [0, -1, 1, -2, 2][place % 5] * 118 }));

const isAcross = (game: Pick<GlassBridgeGame, "across">, slot: number) => game.across.some((runner) => runner.slot === slot);

const endRound = (game: GlassBridgeGame, now: number, effects: Effect[]) => {
    game.endedAt = now;
    effects.push({ kind: "sound", name: "finish" });
    if (game.round === rounds) return;
    // The Next Count, Heard Together On Every Page
    const next = now + breakBetween;
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: next - count * 1000 });
    effects.push({ kind: "sound", name: "go", at: next });
};

const nextRound = (game: GlassBridgeGame, effects: Effect[]) => {
    const goAt = game.endedAt! + breakBetween;
    Object.assign(game, { round: game.round + 1, goAt, closesAt: goAt + roundFor, endedAt: null, tried: {}, falls: {}, across: [], stood: {}, knocked: {} });
    // Back On The Cliff, Frozen Until Go
    for (const slot of game.slots) effects.push({ slot, kind: "snap", ...game.starts[slot] });
    effects.push({ kind: "note", text: `Started Bridge ${game.round}` });
};

// The First Weight Settles A Pane, A Hole Takes Everyone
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
    // Carried Back While Hidden, So Nobody Sees The Jump
    effects.push({ slot, kind: "snap", ...game.starts[slot] }, { kind: "sound", name: "drop", slot });
};

// A Cloud Seen From Above, Lit From The Right
const heap = (context: CanvasRenderingContext2D, seed: number, x: number, y: number, size: number) => {
    for (const [order, tone] of [terrain.cliff, terrain.pack, terrain.powder].entries()) {
        const random = seeded(seed);
        for (let puff = 0; puff < 12; puff++) {
            const [angle, far, wide] = [random() * Math.PI * 2, Math.sqrt(random()), between(random, 0.26, 0.5) * (1 - order * 0.16) * size];
            disc(context, tone, x + (Math.cos(angle) * far + order * 0.07) * size, y + (Math.sin(angle) * far * 0.55 - order * 0.07) * size, wide, wide * 0.8);
        }
    }
};

// A Cliff's Edge, Straight Where The Bridge Meets It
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

// A Sea Of Clouds In The Last Sun
const paintDepth = (context: CanvasRenderingContext2D) => {
    const random = seeded(31);
    context.fillStyle = terrain.snow;
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (let bank = 0; bank < 80; bank++) heap(context, 200 + bank, between(random, 260, 1660), bank * 14 - 20, between(random, 60, 170));
    // Ledges Step Down Into The Clouds, Darker The Deeper
    for (const side of [1, -1] as const) {
        for (const [out, dark] of [[112, 0.6], [74, 0.42], [36, 0.24]]) {
            shape(context, terrain.tile, cliffOf(side, out));
            shape(context, alpha(colours.chrome, dark), cliffOf(side, out));
            line(context, alpha(terrain.sand, 0.5 - dark / 2), strokes.thin, edgeOf(side, out));
        }
        // Mist Hides Their Foot
        for (let bank = 0; bank < 16; bank++) heap(context, 400 + bank, (side > 0 ? deck.left : deck.right) + side * between(random, 128, 190), bank * 74 - 20, between(random, 36, 70));
    }
    // The Low Sun Colours It All
    const sunset = context.createLinearGradient(boardWidth, 0, 0, boardHeight);
    for (const [share, colour] of [[0, terrain.lava], [0.4, terrain.bloom], [1, terrain.water]] as const) sunset.addColorStop(share, colour);
    context.globalCompositeOperation = "color";
    context.globalAlpha = alphas.faded;
    context.fillStyle = sunset;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.globalCompositeOperation = "soft-light";
    context.globalAlpha = 1;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.globalCompositeOperation = "source-over";
    // Calm And Dark Under The Glass
    const [none, calm] = [alpha(colours.chrome, 0), alpha(colours.chrome, 0.5)];
    context.fillStyle = fadeDown(context, deck.top - 120, deck.bottom + 120, none, calm, calm, calm, none);
    context.fillRect(0, deck.top - 120, boardWidth, deck.bottom - deck.top + 240);
    vignette(context, 0.45);
};

// Wisps Drift Up The Canyon
const wisps = [...Array(9).keys()].map((index) => {
    const random = seeded(70 + index);
    return { x: between(random, 420, 1500), at: random(), pace: between(random, 42000, 76000), size: between(random, 70, 150), puffs: Array.from({ length: 7 }, () => [between(random, -1.5, 1.5), between(random, -0.5, 0.5), between(random, 0.35, 0.7)] as const) };
});

// A Flock Glides Below The Glass, Its Leader First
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
        // Beak, Wing Tip, Tail, Wing Tip
        context.moveTo(x + 10, y - 2);
        for (const [alongX, alongY] of [[2, -3], [-7, -span], [-4, -2], [-12, 0], [-4, 2], [-7, span], [2, 3]]) context.lineTo(x + alongX, y - 2 + alongY);
        context.closePath();
    }
    context.fill();
};

// Steel Between Steps And Panes, Rails Along Both Sides
const paintSteel = (context: CanvasRenderingContext2D, rows: number) => {
    const [height, length] = [deck.bottom - deck.top, deck.right - deck.left];
    for (let row = 1; row < rows; row++) block(context, terrain.cliff, deck.left, deck.top + (row * height) / rows - 3, length, 6, 0);
    for (let step = 1; step < steps; step++) {
        const x = deck.left + step * pitch - beamWidth;
        block(context, terrain.shadow, x + 5, deck.top, beamWidth, height, 0);
        block(context, terrain.slate, x, deck.top, beamWidth, height, 0);
        block(context, terrain.shadow, x + 14, deck.top, beamWidth - 28, height, 0);
        block(context, alpha(terrain.capShade, alphas.soft), x, deck.top, strokes.thin, height, 0);
        block(context, terrain.shadow, x + beamWidth - strokes.thin, deck.top, strokes.thin, height, 0);
        for (let y = deck.top + 18; y < deck.bottom; y += 47) for (const along of [8.5, beamWidth - 8.5]) disc(context, terrain.capShade, x + along, y, 2.8);
    }
    for (const y of [deck.top - 12, deck.bottom]) {
        block(context, terrain.shadow, deck.left - 10, y + 5, length + 20, 12, 4);
        block(context, terrain.crag, deck.left - 10, y, length + 20, 12, 4);
        block(context, terrain.capShade, deck.left - 10, y, length + 20, 3, 2);
        for (let step = 0; step <= steps; step++) block(context, terrain.slate, deck.left + step * pitch - beamWidth / 2 - 9, y - 4, 18, 20, 4);
    }
};

// Grass On Both Cliffs, A Worn Path Between Ropes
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
        // Trodden Earth Runs To The Bridge
        context.fillStyle = fadeDown(context, deck.top, deck.bottom, alpha(terrain.trunk, 0), alpha(terrain.trunk, 0.4), alpha(terrain.trunk, 0.46), alpha(terrain.trunk, 0.4), alpha(terrain.trunk, 0));
        context.fillRect(left, deck.top, deck.left + 20, deck.bottom - deck.top);
        for (let patch = 0; patch < 44; patch++) disc(context, alpha(random() < 0.5 ? terrain.timber : terrain.sand, 0.16), at(between(random, 0, 262)), between(random, deck.top + 60, deck.bottom - 60), between(random, 30, 90), between(random, 5, 13));
        for (let pebble = 0; pebble < 26; pebble++) disc(context, alpha(terrain.slab, 0.5), at(between(random, 6, 240)), between(random, deck.top + 20, deck.bottom - 20), between(random, 2, 5), between(random, 1.5, 3.5));
        context.restore();
        line(context, alpha(terrain.sand, 0.5), strokes.ring, edgeOf(side, 0));
        // Stone Sill Where The Glass Begins
        block(context, terrain.crag, side > 0 ? deck.left - 20 : deck.right, deck.top, 20, deck.bottom - deck.top, 0);
        for (let y = deck.top; y < deck.bottom; y += 60) block(context, terrain.slab, side > 0 ? deck.left - 19 : deck.right + 1, y + 1, 18, 58, 3);
        // Rope Rails On Wooden Posts
        for (const y of [deck.top - 8, deck.bottom + 14]) {
            for (const post of [0, 1, 2, 3]) line(context, terrain.thatch, strokes.thin, [[at(post * 66 - 10), y - 18], [at(post * 66 + 23), y - 6], [at(post * 66 + 56), y - 18]]);
            for (const post of [0, 1, 2, 3, 4]) block(context, terrain.timber, at(post * 66 - 10) - 5, y - 24, 10, 28, 3);
        }
    }
    for (const [x, y, size] of [[40, 150, 1.1], [104, 190, 0.9], [176, 142, 1], [30, 960, 1], [24, 1030, 1.1], [1894, 190, 1.1], [1730, 150, 0.9], [1898, 1010, 1]]) pine(context, x, y, size);
    for (const [x, y, size] of [[200, 990, 1.05], [1752, 1000, 1]]) oak(context, x, y, size);
    house(context, 1816, 196, 1.5, terrain.plaster, terrain.tile, true);
    // A Tent Pitched Before The Crossing
    disc(context, terrain.shadow, 112, 972, 52, 12);
    shape(context, terrain.thatch, [[62, 970], [104, 900], [160, 970]]);
    shape(context, terrain.sail, [[62, 970], [104, 900], [116, 970]]);
    shape(context, terrain.timber, [[80, 970], [103, 914], [104, 970]]);
    for (const [x, y] of [[236, 946], [1700, 910]]) stone(context, "cove", x, y, 1);
    for (const [x, y] of [[44, 330], [20, 560], [120, 812], [1890, 320], [1880, 590], [1800, 826]]) tuft(context, terrain.frond, x, y, 0.9);
    for (const [x, y] of [[238, 226], [1682, 226], [238, 914], [1682, 914]]) lamp(context, x, y, 46);
    // Stones And Logs Round The Campfire
    for (let ring = 0; ring < 9; ring++) disc(context, ring % 2 ? terrain.crag : terrain.slab, 1832 + Math.cos(ring * 0.7) * 25, 944 + Math.sin(ring * 0.7) * 12, 6, 5);
    for (const lean of [-1, 1]) line(context, terrain.timber, 7, [[1832 - lean * 15, 948], [1832 + lean * 13, 936]]);
};

const cornersOf = ({ x, y, width, height }: Rectangle): Spot[] => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];

// A Broken Pane Leaves A Jagged Rim
const drawRim = (context: CanvasRenderingContext2D, pane: number, box: Rectangle) => {
    const random = seeded(pane + 1);
    context.beginPath();
    context.rect(box.x + 3, box.y + 3, box.width - 6, box.height - 6);
    for (const [side, [x, y]] of cornersOf(box).entries()) {
        const [alongX, alongY] = [[1, 0], [0, 1], [-1, 0], [0, -1]][side];
        const length = side % 2 ? box.height : box.width;
        for (let along = 14; along < length - 8; along += between(random, 12, 24)) {
            const deep = random() < 0.45 ? between(random, 14, 32) : between(random, 4, 11);
            const tooth = [x + alongX * along - alongY * deep, y + alongY * along + alongX * deep] as const;
            if (!side && along === 14) context.moveTo(...tooth);
            else context.lineTo(...tooth);
        }
    }
    context.closePath();
    context.fillStyle = alpha(terrain.cap, 0.3);
    context.fill("evenodd");
};

// Things Falling Shrink Toward The Middle Of The View
const sunk = ({ x, y }: Point, size: number): Point => ({ x: x + (middle.x - x) * (1 - size) * 0.12, y: y + (middle.y - y) * (1 - size) * 0.12 });

// Its Shards Tumble Into The Depth
const shardsFor = 900;
const drawShards = (context: CanvasRenderingContext2D, pane: number, box: Rectangle, share: number) => {
    const random = seeded(pane + 90);
    const size = 1 / (1 + share * share * 7);
    const down = Math.round(box.height / 46);
    context.beginPath();
    for (let shard = 0; shard < down * 3; shard++) {
        const from = { x: box.x + ((shard % 3) + between(random, 0.2, 0.8)) * (box.width / 3), y: box.y + (Math.floor(shard / 3) + between(random, 0.2, 0.8)) * (box.height / down) };
        const turn = random() * 6 + share * between(random, -6, 6);
        const wide = between(random, 12, 34) * size;
        const { x, y } = sunk({ x: from.x + share * between(random, -24, 24), y: from.y + share * between(random, -24, 24) }, size);
        context.moveTo(x + Math.cos(turn) * wide, y + Math.sin(turn) * wide);
        for (const corner of [1.7, 3.6]) context.lineTo(x + Math.cos(turn + corner) * wide * 0.8, y + Math.sin(turn + corner) * wide * 0.8);
        context.closePath();
    }
    context.fillStyle = alpha(terrain.cap, 0.6 * (1 - share));
    context.fill();
};

// Pale Glass, Brighter Under A First Step
const drawUntried = (context: CanvasRenderingContext2D, { x, y, width, height }: Rectangle, weighed: boolean) => {
    context.fillStyle = alpha(terrain.cap, weighed ? 0.5 : 0.2);
    context.fillRect(x, y, width, height);
    for (const [from, wide] of [[14, 40], [68, 14]]) shape(context, alpha(terrain.cap, 0.08), [[x + from, y + height], [x + from + wide, y + height], [x + from + wide + 38, y], [x + from + 38, y]]);
    context.strokeStyle = alpha(terrain.cap, weighed ? 1 : alphas.faded);
    context.lineWidth = strokes.hair;
    context.strokeRect(x + 6, y + 6, width - 12, height - 12);
};

// The Way Glows Green, Glints At Its Corners
const drawLit = (context: CanvasRenderingContext2D, pane: number, box: Rectangle, since: number, now: number) => {
    const flash = 1 - ease(since / 500);
    context.fillStyle = alpha(colours.good, 0.34 + flash * 0.4);
    context.fillRect(box.x, box.y, box.width, box.height);
    context.strokeStyle = colours.good;
    context.lineWidth = strokes.thin;
    context.strokeRect(box.x + 6, box.y + 6, box.width - 12, box.height - 12);
    for (const [corner, [x, y]] of cornersOf(box).entries()) glint(context, alpha(terrain.cap, 0.75 + 0.25 * Math.sin(now / 500 + corner + pane)), x + (x > box.x ? -13 : 13), y + (y > box.y ? -13 : 13), 9 + flash * 10);
};

// An Old Bridge Fades, A New One Comes In Steps
const shownOf = (view: GlassBridgeView, step: number, now: number) => {
    if (view.endedAt !== null) return view.round < rounds ? ease((view.endedAt + showFor - now) / fadeFor) : 1;
    return view.round > 1 ? ease((now - view.goAt + countFrom * 1000 - step * 100) / (fadeFor * 2)) : 1;
};

// The Depth Reads Darker Through A Hole
const drawHoles = (context: CanvasRenderingContext2D, view: GlassBridgeView, now: number) => {
    for (const [key, tried] of Object.entries(view.tried)) {
        if (!tried || tried.holds) continue;
        const { x, y, width, height } = boxOf(Number(key), view.rows);
        context.fillStyle = alpha(colours.chrome, 0.5 * shownOf(view, 0, now));
        context.fillRect(x, y, width, height);
    }
};

const drawGlass = (context: CanvasRenderingContext2D, view: GlassBridgeView, positions: Positions, now: number) => {
    const weighed = new Set(Object.values(positions).map((spot) => (spot ? paneAt(spot, view.rows) : -1)));
    for (let pane = 0; pane < steps * view.rows; pane++) {
        context.globalAlpha = shownOf(view, Math.floor(pane / view.rows), now);
        if (!context.globalAlpha) continue;
        const box = boxOf(pane, view.rows);
        const tried = view.tried[pane];
        if (!tried) drawUntried(context, box, weighed.has(pane));
        else if (tried.holds) drawLit(context, pane, box, now - tried.at, now);
        else {
            drawRim(context, pane, box);
            const share = Math.max(0, (now - tried.at) / shardsFor);
            if (share < 1) drawShards(context, pane, box, share);
        }
    }
    context.globalAlpha = 1;
};

// A Runner Shrinks Into The Clouds, Ending In A Puff
const drawFalls = (context: CanvasRenderingContext2D, view: GlassBridgeView, now: number) => {
    for (const [key, fall] of Object.entries(view.falls)) {
        if (!fall) continue;
        const share = Math.min(1, Math.max(0, (now - fall.at) / fallFor));
        const size = 1 / (1 + share * share * 8);
        const { shape: kind, colour } = lookOf(Number(key));
        const { x, y } = sunk(fall, size);
        const puff = Math.max(0, share * 5 - 4);
        if (puff) disc(context, alpha(terrain.sail, 0.35 * (1 - puff)), x, y, 6 + puff * 16);
        context.save();
        context.translate(x, y);
        context.rotate(share * share * 9);
        drawShape(context, kind, 0, 0, runnerRadius * size, colour, Math.min(1, (1 - share) * 4));
        context.restore();
    }
};

// Their Spot On The Cliff Rings As They Come Back
const drawReturns = (context: CanvasRenderingContext2D, view: GlassBridgeView, now: number) => {
    for (const [key, fall] of Object.entries(view.falls)) {
        const share = fall ? (now - fall.at - fallFor * 0.6) / (fallFor * 0.4) : 0;
        if (share <= 0 || share > 1) continue;
        const { x, y } = view.starts[Number(key)];
        context.strokeStyle = alpha(lookOf(Number(key)).colour, share);
        context.lineWidth = strokes.thin;
        context.beginPath();
        context.arc(x, y, runnerRadius + (1 - ease(share)) * 40, 0, Math.PI * 2);
        context.stroke();
    }
};

// Three Painted Stones Wait On The Far Cliff
const drawLandings = (context: CanvasRenderingContext2D, view: GlassBridgeView, now: number) => {
    for (const [place, tone] of [terrain.gold, terrain.capShade, terrain.tile].entries()) {
        const { x, y } = landings[place];
        disc(context, terrain.shadow, x + 3, y + 5, 34, 30);
        disc(context, terrain.crag, x, y, 33, 29);
        disc(context, terrain.slab, x, y - 3, 31, 27);
        context.strokeStyle = tone;
        context.lineWidth = strokes.thin;
        context.beginPath();
        context.ellipse(x, y - 3, 25, 21, 0, 0, Math.PI * 2);
        context.stroke();
        drawText(context, String(place + 1), x, y - 2, { size: sizes.title, weight: 700, colour: colours.chrome, align: "center" });
    }
    for (const [place, { slot, at }] of view.across.entries()) if (place < prizes.length) drawPop(context, `+${prizes[place]}`, landings[place].x, landings[place].y - 44, now - at - 400, lookOf(slot).colour);
};

// A Bot Thinks This Often Before Unknown Glass
const dareEvery = 400;

export default {
    id: "glassBridge",
    title: "Glass Bridge",
    rule: "Only one pane in each step holds, find it and be first across",
    blurb: "After you, please",
    track: "sneak",
    mouse: "run",
    level: true,

    start: (slots, random, goAt) => {
        const rows = rowsFor(slots.length);
        return {
            slots,
            round: 1,
            goAt,
            closesAt: goAt + roundFor,
            endedAt: null,
            rows,
            starts: startsOf(slots),
            ways: Array.from({ length: rounds }, () => Array.from({ length: steps }, () => whole(random, 0, rows - 1))),
            tried: {},
            falls: {},
            across: [],
            stood: {},
            knocked: {},
            pauses: {},
            points: Object.fromEntries(slots.map((slot) => [slot, 0])),
            fallen: Object.fromEntries(slots.map((slot) => [slot, 0])),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            // The Next Bridge's Count Starts After The Result
            if (game.round < rounds && now >= game.endedAt + showFor) nextRound(game, effects);
            return;
        }
        if (now < game.goAt) return;
        for (const [key, fall] of Object.entries(game.falls)) if (fall && now >= fall.at + fallFor) delete game.falls[Number(key)];
        const present = game.slots.filter((slot) => !game.away?.has(slot));
        // Furthest First, So They Win A Tie
        const walking = present.filter((slot) => positions[slot] && !game.falls[slot] && !isAcross(game, slot)).sort((one, other) => positions[other]!.x - positions[one]!.x);
        // A Dash Shoves, A Plain Touch Only Nudges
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
            game.points[slot] += prizes[game.across.length] ?? 0;
            game.across.push({ slot, at: Math.round(now) });
            effects.push({ kind: "sound", name: "win", slot });
        }
        if (game.across.length >= prizes.length || present.every((slot) => isAcross(game, slot))) game.closesAt = Math.min(game.closesAt, now + closeFor);
        if (now >= game.closesAt) endRound(game, now, effects);
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? breakBetween : showFor) : now < game.goAt ? game.goAt : game.closesAt,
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

    // The Game Draws Whoever Falls
    marks: (game, now) => {
        const marks: Marks = {};
        for (const slot of game.slots) {
            if (game.falls[slot]) marks[slot] = { hidden: true };
            else if (now < (game.knocked[slot] ?? 0)) marks[slot] = { knocked: true };
        }
        return marks;
    },

    // Whoever Is Across Walks To Their Spot And Stays
    control: (view, slot, now) => {
        const place = view.across.findIndex((runner) => runner.slot === slot);
        return { mode: "run", at: view.starts[slot], speed, walls: rails, holds: place < 0 ? [] : [{ ...landings[place], radius: boardWidth }], frozen: now < view.goAt || view.endedAt !== null || now < (view.falls[slot]?.at ?? -Infinity) + fallFor };
    },

    draw: (context, view, page) => {
        const { now } = page;
        drawLayer(context, "glassBridgeDepth", "depth", paintDepth);
        drawBelow(context, now);
        drawHoles(context, view, now);
        drawFalls(context, view, now);
        drawGlass(context, view, page.positions ?? {}, now);
        drawLayer(context, "glassBridge", `bridge ${view.rows}`, (layer) => {
            paintSteel(layer, view.rows);
            paintCliffs(layer);
        });
        flame(context, 1832, 942, now, 1.5);
        smoke(context, 1832, 914, now, 1.4);
        drawLandings(context, view, now);
        drawReturns(context, view, now);
        for (const [key, tried] of Object.entries(view.tried)) {
            if (!tried?.holds) continue;
            const box = boxOf(Number(key), view.rows);
            drawPop(context, "+1", box.x + box.width / 2, box.y + box.height / 2 - 30, now - tried.at, lookOf(tried.slot).colour);
        }
        drawBetweenRounds(context, { ...view, out: {}, winner: view.across[0]?.slot ?? null }, page, rounds);
    },

    // Lit Glass At Once, Unknown Glass Once It Dares
    bot: (view, page) => {
        if (page.now < view.goAt || view.endedAt !== null || view.falls[page.slot] || isAcross(view, page.slot)) return null;
        const { rows } = view;
        const ahead = Math.max(0, Math.ceil((page.at.x - deck.left - paneLength) / pitch));
        const beam = deck.left + ahead * pitch - beamWidth / 2;
        if (paneAt(page.at, rows) >= 0) {
            // A Rival Waiting On The Next Beam Gets Shoved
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
        // The Last Pane Left Must Be The One
        const dares = lit !== undefined || open.length === 1 || page.luck(`dare ${view.round} ${ahead} ${open.length} ${Math.floor(page.now / dareEvery)}`) < 0.15 + page.luck("nerve") * 0.55;
        return { x: aligned && dares ? beam + pitch : beam, y: lane };
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + showFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Guinea Pig",
        lines: ["Tested the glass for everyone else", "Knows every cloud down there by name"],
        lowest: false,
        entries: game.slots.filter((slot) => game.fallen[slot] >= 2).map((slot) => ({ slot, value: game.fallen[slot], text: countText(game.fallen[slot], "Fall") })),
    }),
} satisfies MiniGame<GlassBridgeGame, GlassBridgeView>;

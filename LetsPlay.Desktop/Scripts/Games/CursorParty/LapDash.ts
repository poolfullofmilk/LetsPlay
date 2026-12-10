import type { MiniGame, MiniGameState, Pillar, Point, Random, Rectangle, Wall } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { between, pick } from "../Random.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, depths, drawBoxes, drawGlow, drawShadowOf, drawText, drawZone, ease, fadeFor, fitText, gap, markers, sizes, strokes } from "../Theme.ts";

// A Boost Pad, Resting Until readyAt, Its Chevrons Pointing heading
export interface Pad extends Point {
    heading: number;
    readyAt: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface LapDashGame extends MiniGameState {
    endsAt: number;
    starts: { [slot: number]: Point };
    walls: Wall[];
    posts: Pillar[];
    pads: Pad[];
    boosted: BySlot;

    // Turns Round The Island, Clockwise On The Screen, In Laps
    progress: BySlot;
    laps: BySlot;
    last: { [slot: number]: Point | undefined };
    shoves: BySlot;
    knocked: SomeSlots;
    pauses: { [pair: string]: number | undefined };
}

export interface LapDashView {
    endsAt: number;
    starts: { [slot: number]: Point };
    walls: Wall[];
    posts: Pillar[];
    pads: Pad[];
    boosted: BySlot;
    laps: BySlot;
}

export const length = 45000;

// Always Moving, 560 Px/s Or 760 Boosted, Turning 5 Rad/s
export const speed = 560;
export const boostSpeed = 760;
export const turn = 5;
const steer = { turn, heading: Math.PI };

// The Road Rings An Island Inside The Play Area
export const field = { left: 60, right: 1860, top: 100, bottom: 990 };
export const island = { left: 400, right: 1520, top: 370, bottom: 720, radius: 100 };
export const centre = { x: 960, y: 545 };
export const lanes = { top: 235, bottom: 855, left: 230, right: 1690 };

// Two Posts In Each Long Lane, Room On Both Sides
export const postRadius = 40;
export const postFrom = 600;
export const postTo = 1320;
export const postApart = 250;
export const postShift = 15;
export const postRoom = 80;

// Bottom Posts Keep Clear Of The Start Grid
export const gridFrom = 880;
export const gridTo = 1040;
export const gridClear = 120;
export const gridRows = [835, 875];
export const gridColumns = 5;
export const gridSpacing = 40;
export const startLine = 1060;

// Three Boost Pads: Both Side Lanes And The Top Lane
export const padRadius = 46;
export const padReach = 16;
export const padApart = 200;
export const boostFor = 1500;

// A Boost Grows By Extra Lag, 100 Ms At Most
export const boostLagMost = 100;
export const restFor = 3000;

// A Jump Over 200 Px Was A Snap, Adding Nothing
export const snapReach = 200;

const outer: Rectangle[] = [
    { x: 0, y: 0, width: boardWidth, height: field.top },
    { x: 0, y: field.bottom, width: boardWidth, height: boardHeight - field.bottom },
    { x: 0, y: 0, width: field.left, height: boardHeight },
    { x: field.right, y: 0, width: boardWidth - field.right, height: boardHeight },
];

// The Island: Two Rectangles And Four Corner Pillars
const corners = [
    { x: island.left + island.radius, y: island.top + island.radius },
    { x: island.right - island.radius, y: island.top + island.radius },
    { x: island.left + island.radius, y: island.bottom - island.radius },
    { x: island.right - island.radius, y: island.bottom - island.radius },
];
const islandWalls: Wall[] = [
    { x: island.left, y: island.top + island.radius, width: island.right - island.left, height: island.bottom - island.top - island.radius * 2 },
    { x: island.left + island.radius, y: island.top, width: island.right - island.left - island.radius * 2, height: island.bottom - island.top },
    ...corners.map((corner) => ({ ...corner, radius: island.radius })),
];

const chevronSize = 14;
const chevronEvery = 140;
const chevronClear = 90;
const square = 24;
const glowRadius = runnerRadius * 3;
const kerbWidth = 10;
const kerbDash = 28;

// Clockwise On The Screen: Left Along The Bottom First
export const angleOf = (point: Point): number => Math.atan2(point.y - centre.y, point.x - centre.x);
const wrapped = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

// Laps With One Decimal, Never Minus Zero
const decimal = (laps: number) => (Math.round(laps * 10) / 10 || 0).toFixed(1);
export const lapsText = (laps: number): string => `${decimal(laps)} ${decimal(laps) === "1.0" ? "Lap" : "Laps"}`;

export const startsOf = (slots: readonly number[]): { [slot: number]: Point } =>
    Object.fromEntries(
        slots.map((slot, place) => [slot, { x: gridFrom + (place % gridColumns) * gridSpacing, y: gridRows[Math.floor(place / gridColumns) % gridRows.length] }]),
    );

const postAt = (random: Random, x: number, lane: number): Pillar => ({ x: Math.round(x), y: Math.round(lane + between(random, -postShift, postShift)), radius: postRadius });

// Fresh Each Game: Four Posts, Then The Top Pad
export const layoutOf = (random: Random): { posts: Pillar[]; pads: Pad[] } => {
    const first = between(random, postFrom, postTo);
    let second = between(random, postFrom, postTo);
    while (Math.abs(second - first) < postApart) second = between(random, postFrom, postTo);
    const posts = [postAt(random, first, lanes.top), postAt(random, second, lanes.top), postAt(random, between(random, postFrom, gridFrom - gridClear), lanes.bottom), postAt(random, between(random, gridTo + gridClear, postTo), lanes.bottom)];
    const spots = [...Array(Math.floor((island.right - island.left - island.radius * 2) / 10) + 1).keys()].map((step) => island.left + island.radius + step * 10).filter((x) => posts.every((post) => Math.hypot(post.x - x, post.y - lanes.top) >= padApart));
    const pads = [
        { x: lanes.left, y: centre.y, heading: -Math.PI / 2, readyAt: 0 },
        { x: lanes.right, y: centre.y, heading: Math.PI / 2, readyAt: 0 },
        { x: pick(random, spots), y: lanes.top, heading: 0, readyAt: 0 },
    ];
    return { posts, pads };
};

const drawChevron = (context: CanvasRenderingContext2D, x: number, y: number, heading: number, size: number) => {
    const across = Math.cos(heading);
    const down = Math.sin(heading);
    context.moveTo(x - across * size * 0.5 + down * size, y - down * size * 0.5 - across * size);
    context.lineTo(x + across * size * 0.5, y + down * size * 0.5);
    context.lineTo(x - across * size * 0.5 - down * size, y - down * size * 0.5 + across * size);
};

// Faint Chevrons Down Each Lane, Clear Of What Stands There
const drawLanes = (context: CanvasRenderingContext2D, view: LapDashView) => {
    const ways = [
        { heading: Math.PI, from: { x: island.right, y: lanes.bottom }, to: { x: island.left, y: lanes.bottom } },
        { heading: -Math.PI / 2, from: { x: lanes.left, y: island.bottom }, to: { x: lanes.left, y: island.top } },
        { heading: 0, from: { x: island.left, y: lanes.top }, to: { x: island.right, y: lanes.top } },
        { heading: Math.PI / 2, from: { x: lanes.right, y: island.top }, to: { x: lanes.right, y: island.bottom } },
    ];
    const blocked = [...view.posts, ...view.pads];
    context.beginPath();
    for (const way of ways) {
        const distance = Math.hypot(way.to.x - way.from.x, way.to.y - way.from.y);
        for (let along = chevronEvery / 2; along < distance; along += chevronEvery) {
            const x = way.from.x + ((way.to.x - way.from.x) * along) / distance;
            const y = way.from.y + ((way.to.y - way.from.y) * along) / distance;
            const onGrid = y === lanes.bottom && x > gridFrom - chevronClear && x < startLine + chevronClear;
            if (onGrid || blocked.some((thing) => Math.hypot(thing.x - x, thing.y - y) < chevronClear)) continue;
            drawChevron(context, x, y, way.heading, chevronSize);
        }
    }
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = strokes.ring;
    context.strokeStyle = colours.line;
    context.stroke();
};

// Red And White Kerbs Round Island And Field Edge
const drawKerbs = (context: CanvasRenderingContext2D) => {
    const half = kerbWidth / 2;
    context.lineWidth = kerbWidth;
    for (const [colour, offset] of [
        [alpha(colours.danger, alphas.soft), 0],
        [colours.textSoft, kerbDash],
    ] as const) {
        context.setLineDash([kerbDash, kerbDash]);
        context.lineDashOffset = offset;
        context.strokeStyle = colour;
        context.beginPath();
        context.roundRect(island.left - half, island.top - half, island.right - island.left + kerbWidth, island.bottom - island.top + kerbWidth, island.radius + half);
        // The Field's Walls Are Square, So Its Kerb Is Too
        context.rect(field.left + half, field.top + half, field.right - field.left - kerbWidth, field.bottom - field.top - kerbWidth);
        context.stroke();
    }
    context.setLineDash([]);
    context.lineDashOffset = 0;
};

// The Chequered Start Line Across The Bottom Lane
const drawStartLine = (context: CanvasRenderingContext2D) => {
    context.fillStyle = colours.lineStrong;
    context.beginPath();
    for (let row = 0; island.bottom + row * square < field.bottom; row++) context.rect(startLine + (row % 2) * square, island.bottom + row * square, square, Math.min(square, field.bottom - island.bottom - row * square));
    context.fill();
};

const drawPads = (context: CanvasRenderingContext2D, pads: readonly Pad[], now: number) => {
    for (const pad of pads) {
        // Dim While Resting, Fading Back As It Readies
        const resting = 1 - ease((now - pad.readyAt) / fadeFor);
        context.globalAlpha = 1 - (1 - alphas.faded) * resting;
        drawZone(context, pad.x, pad.y, padRadius, colours.accent, colours.tonal, strokes.thin);
        context.beginPath();
        for (const shift of [-0.3, 0.3]) drawChevron(context, pad.x + Math.cos(pad.heading) * padRadius * shift, pad.y + Math.sin(pad.heading) * padRadius * shift, pad.heading, chevronSize);
        context.lineCap = "round";
        context.lineJoin = "round";
        context.lineWidth = strokes.ring;
        context.strokeStyle = colours.accent;
        context.stroke();
    }
    context.globalAlpha = 1;
};

// The Lap Leader On The Island, Marker, Name And Laps
const drawLeader = (context: CanvasRenderingContext2D, view: LapDashView, players: readonly { slot: number; name: string }[]) => {
    const leader = Object.keys(view.laps)
        .map(Number)
        .reduce<number | null>((best, slot) => (best === null || view.laps[slot] > view.laps[best] ? slot : best), null);
    if (leader === null) return;
    const name = players.find((player) => player.slot === leader)?.name ?? "";
    const middle = (island.top + island.bottom) / 2;
    const text = fitText(context, name, island.right - island.left - island.radius * 2 - markers.card * 4, sizes.heading, 700);
    drawMarkers(context, [{ slot: leader, x: centre.x, y: middle - sizes.heading - gap, size: markers.card }]);
    drawText(context, text, centre.x, middle, { size: sizes.heading, weight: 700, align: "center" });
    drawText(context, lapsText(view.laps[leader]), centre.x, middle + sizes.heading + gap / 2, { size: sizes.title, weight: 700, colour: colours.textSoft, align: "center" });
};

export default {
    id: "lapDash",
    title: "Lap Dash",
    rule: "Race round the ring road, right click dashes, most laps wins",
    blurb: "Laps round the ring road",
    track: "chase",
    mouse: "run",
    level: true,

    start: (slots, random, goAt) => {
        const { posts, pads } = layoutOf(random);
        return {
            slots,
            endsAt: goAt + length,
            starts: startsOf(slots),
            walls: [...outer, ...islandWalls, ...posts],
            posts,
            pads,
            boosted: {},
            progress: Object.fromEntries(slots.map((slot) => [slot, 0])),
            laps: Object.fromEntries(slots.map((slot) => [slot, 0])),
            last: {},
            shoves: Object.fromEntries(slots.map((slot) => [slot, 0])),
            knocked: {},
            pauses: {},
        };
    },

    tick: (game, now, positions, lags, effects) => {
        // Away Runners Make No Progress And Touch Nothing
        const present = game.slots.filter((slot) => !game.away?.has(slot) && positions[slot]);
        for (const slot of game.slots) if (!present.includes(slot)) delete game.last[slot];
        // A Leaver Leaves The Island's Leader Too
        for (const slot of Object.keys(game.laps).map(Number)) if (!game.slots.includes(slot)) delete game.laps[slot];
        for (const { by, victim } of bump(present, positions, game.pauses, now, effects)) {
            game.shoves[by] = (game.shoves[by] ?? 0) + 1;
            game.knocked[victim] = now + shoveStun;
        }
        for (const slot of present) {
            const position = positions[slot]!;
            const last = game.last[slot];
            game.last[slot] = { x: position.x, y: position.y };
            if (!last || Math.hypot(position.x - last.x, position.y - last.y) > snapReach) continue;
            game.progress[slot] = (game.progress[slot] ?? 0) + wrapped(angleOf(position) - angleOf(last)) / (Math.PI * 2);
            game.laps[slot] = Math.round(game.progress[slot] * 100) / 100;
        }
        // The Nearest Runner Touching A Ready Pad Is Boosted
        for (const pad of game.pads) {
            if (now < pad.readyAt) continue;
            let taker: number | null = null;
            let nearest = padRadius + padReach;
            for (const slot of present) {
                const distance = Math.hypot(positions[slot]!.x - pad.x, positions[slot]!.y - pad.y);
                if (distance > nearest) continue;
                taker = slot;
                nearest = distance;
            }
            if (taker === null) continue;
            // Seen Their Lag Late, So It Lasts That Much Longer
            game.boosted[taker] = Math.round(now + boostFor + Math.min(Math.max((lags[taker] ?? 0) - (lags[0] ?? 0), 0), boostLagMost));
            pad.readyAt = Math.round(now + restFor);
            effects.push({ kind: "sound", name: "dash", slot: taker });
        }
        for (const slot of Object.keys(game.boosted).map(Number)) if (now >= game.boosted[slot]) delete game.boosted[slot];
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        walls: game.walls,
        posts: game.posts,
        pads: game.pads,
        boosted: game.boosted,
        laps: game.laps,
    }),

    // Stars Circle A Rival Knocked Off Balance By A Dash
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    // Always Moving, The Mouse Only Swings It Round
    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], speed: (view.boosted[slot] ?? 0) > now ? boostSpeed : speed, steer, walls: view.walls }),

    draw: (context, view, page) => {
        const now = page.now;
        // Off The Road Reads Darker, The Island Raised Glass
        context.fillStyle = colours.page;
        context.beginPath();
        for (const wall of outer) context.rect(wall.x, wall.y, wall.width, wall.height);
        context.fill();
        drawLanes(context, view);
        drawKerbs(context);
        drawStartLine(context);
        drawPads(context, view.pads, now);
        drawBoxes(context, [{ x: island.left, y: island.top, width: island.right - island.left, height: island.bottom - island.top, radius: island.radius }], { depth: depths.panel });
        drawLeader(context, view, page.players ?? []);
        // Posts Under One Slight Shadow
        drawShadowOf(context, depths.slight, () => view.posts.forEach((post) => context.arc(post.x, post.y, post.radius, 0, Math.PI * 2)));
        context.beginPath();
        for (const post of view.posts) {
            context.moveTo(post.x + post.radius, post.y);
            context.arc(post.x, post.y, post.radius, 0, Math.PI * 2);
        }
        context.fillStyle = colours.lifted;
        context.fill();
        // A Soft Accent Glow Round A Boosted Runner
        for (const [key, until] of Object.entries(view.boosted)) {
            const position = page.positions?.[Number(key)];
            if (!position || now >= until) continue;
            context.globalAlpha = ease((until - now) / fadeFor);
            drawGlow(context, position.x, position.y, glowRadius, colours.accent);
        }
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => decimal(view.laps[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.progress[slot] ?? 0 })),

    resultOf: (game, slot) => lapsText(game.progress[slot] ?? 0),

    award: (game) => ({
        title: "Road Hog",
        lines: ["Drove like they owned the road", "Paint was traded"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.shoves[slot] ?? 0) >= 1).map((slot) => ({ slot, value: game.shoves[slot], text: countText(game.shoves[slot], "Shove") })),
    }),
} satisfies MiniGame<LapDashGame, LapDashView>;

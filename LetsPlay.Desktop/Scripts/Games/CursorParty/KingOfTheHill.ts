import type { Effect, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { between } from "../Random.ts";
import { runnerRadius } from "../Runner.ts";
import { boardHeight, boardWidth, colours, hudHeight } from "../Theme.ts";

// One Wave Of A Wander: Its Period And Where It Starts
type Wave = [period: number, start: number];

interface Wander {
    x: [Wave, Wave];
    y: [Wave, Wave];
    size: Wave;
    pace: Wave;
}

interface Hill extends Point {
    radius: number;
}

interface Shove {
    by: number;
    victim: number;
    until: number;
}

export interface KingOfTheHillGame extends MiniGameState {
    endsAt: number;
    goAt: number;
    starts: { [slot: number]: Point };
    hills: number;
    wander: Wander;
    knocked: { [slot: number]: number | undefined };
    lastAt: number;
    points: { [slot: number]: number };
    pushes: { [slot: number]: number };
    pauses: { [pair: string]: number | undefined };
    shoves: Shove[];
    shoveAt: { [slot: number]: number | undefined };
}

export interface KingOfTheHillView {
    endsAt: number;
    goAt: number;
    starts: { [slot: number]: Point };
    hills: number;
    wander: Wander;
    points: { [slot: number]: number | undefined };
}

export const length = 45000;
export const largest = 180;
export const smallest = 90;
export const pointsPerSecond = 3;
export const bumpSpeed = 700;
export const shoveSpeed = 3000;
const bumpPause = 250;
const shoveWatch = 600;
const dashSpacing = 1000;

// The Hill Breathes By This Share Around Its Shrinking Size
export const breath = 0.12;

// In Turns The Hill Rushes And Lingers By This Share
export const rush = 0.5;

// A Wander Is Two Waves Each Way, A Slow Wide One And A Quick Small One, So The Hill Speeds Up, Slows, Turns
// And Reaches Every Edge; Its Periods And Starts Are Drawn Fresh Every Game
const wide = 0.65;
const wave = (time: number, [period, start]: Wave) => Math.sin((time / period + start) * Math.PI * 2);
const drawWave = (random: Random, low: number, high: number): Wave => [Math.round(between(random, low, high)), Math.round(random() * 100) / 100];
export const wanderOf = (random: Random): Wander => ({
    x: [drawWave(random, 15000, 21000), drawWave(random, 7500, 10500)],
    y: [drawWave(random, 10000, 13000), drawWave(random, 4500, 6000)],
    size: drawWave(random, 5000, 8000),
    pace: drawWave(random, 8000, 12000),
});

// Where Every Hill Is At A Moment, The Same On Every Page: From The Top Bar To The Score Pills, Edge To Edge
export const hillsAt = (game: Pick<KingOfTheHillView, "goAt" | "hills" | "wander">, time: number) => {
    const played = Math.min(Math.max(time - game.goAt, 0), length);
    const { x, y, size, pace } = game.wander;
    const radius = (largest - ((largest - smallest) * played) / length) * (1 + breath * wave(played, size));
    // Its Path Runs Half Again Faster Or Half Slower
    const moved = played + ((rush * pace[0]) / (Math.PI * 2)) * wave(played, pace);
    const across = wide * wave(moved, x[0]) + (1 - wide) * wave(moved, x[1]);
    const down = wide * wave(moved, y[0]) + (1 - wide) * wave(moved, y[1]);
    const reachY = (boardHeight - hudHeight * 2) / 2 - radius;
    // Two Hills Take Half The Board Each, Mirrored, So They Never Overlap
    const halves = game.hills === 2 ? [boardWidth / 4, (boardWidth * 3) / 4] : [boardWidth / 2];
    const reachX = boardWidth / 2 / halves.length - radius;
    return halves.map((middle, index) => {
        const side = index ? -1 : 1;
        return { x: middle + side * across * reachX, y: boardHeight / 2 + side * down * reachY, radius };
    });
};

const within = (point: Point, hill: Hill) => Math.hypot(point.x - hill.x, point.y - hill.y) <= hill.radius;

const watchShove = (game: KingOfTheHillGame, by: number, victim: number, now: number, positions: Positions, effects: Effect[]) => {
    // Only A Rival On A Hill, One Watch Per Dash
    if (now < (game.shoveAt[by] ?? 0) || !hillsAt(game, now).some((hill) => within(positions[victim]!, hill))) return;
    game.shoveAt[by] = now + dashSpacing;
    game.shoves.push({ by, victim, until: now + shoveWatch });
    effects.push({ kind: "sound", name: "hit", slot: by });
};

// Stunned Under Stars: No Steering While The Shove Carries Them
const knock = (game: KingOfTheHillGame, by: number, victim: number, now: number, positions: Positions, effects: Effect[]) => {
    game.knocked[victim] = now + shoveWatch;
    effects.push({ slot: victim, kind: "stun", until: now + shoveWatch });
    watchShove(game, by, victim, now, positions, effects);
};

export default {
    id: "kingOfTheHill",
    title: "King Of The Hill",
    rule: "Stay On The Hill, Right Click Dashes To Shove Rivals Off",
    blurb: "Hold The Hill, Shove Rivals",

    start: (slots, random, goAt, spots) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        hills: slots.length >= 6 ? 2 : 1,
        wander: wanderOf(random),
        knocked: {},
        lastAt: goAt,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        pushes: Object.fromEntries(slots.map((slot) => [slot, 0])),
        pauses: {},
        shoves: [],
        shoveAt: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const until = Math.min(now, game.endsAt);
        const seconds = Math.max(0, until - game.lastAt) / 1000;
        game.lastAt = Math.max(game.lastAt, until);
        // 3 Points A Second, Split Among The Runners Inside
        for (const hill of hillsAt(game, now)) {
            const inside = game.slots.filter((slot) => positions[slot] && within(positions[slot], hill));
            for (const slot of inside) game.points[slot] += (pointsPerSecond * seconds) / inside.length;
        }
        // Overlapping Runners Push Apart, A Dash Shoves Hard
        for (const [index, first] of game.slots.entries()) {
            for (const second of game.slots.slice(index + 1)) {
                const from = positions[first];
                const to = positions[second];
                const pair = `${first}:${second}`;
                if (!from || !to || now < (game.pauses[pair] ?? 0)) continue;
                const distance = Math.hypot(to.x - from.x, to.y - from.y);
                if (distance >= runnerRadius * 2) continue;
                game.pauses[pair] = now + bumpPause;
                const awayX = distance > 0 ? (to.x - from.x) / distance : 1;
                const awayY = distance > 0 ? (to.y - from.y) / distance : 0;
                const secondSpeed = from.dashing ? shoveSpeed : bumpSpeed;
                const firstSpeed = to.dashing ? shoveSpeed : bumpSpeed;
                effects.push({ slot: second, kind: "push", x: awayX * secondSpeed, y: awayY * secondSpeed });
                effects.push({ slot: first, kind: "push", x: -awayX * firstSpeed, y: -awayY * firstSpeed });
                // A Dash Knocks The Rival Off Balance, And Counts If It Clears The Hill
                if (from.dashing) knock(game, first, second, now, positions, effects);
                if (to.dashing) knock(game, second, first, now, positions, effects);
            }
        }
        for (const shove of game.shoves) {
            const spot = positions[shove.victim];
            if (spot && !hillsAt(game, now).some((hill) => within(spot, hill))) {
                game.pushes[shove.by] += 1;
                shove.until = 0;
            }
        }
        game.shoves = game.shoves.filter((shove) => now < shove.until);
    },

    view: (game) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        starts: game.starts,
        hills: game.hills,
        wander: game.wander,
        points: Object.fromEntries(game.slots.map((slot) => [slot, Math.round(game.points[slot] * 10) / 10])),
    }),

    // Stars Circle A Rival Knocked Off Balance By A Dash
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot] }),

    draw: (context, view, page) => {
        // A Light Blue Glow, Brightest In The Middle
        for (const hill of hillsAt(view, page.now)) {
            const glow = context.createRadialGradient(hill.x, hill.y, 0, hill.x, hill.y, hill.radius);
            glow.addColorStop(0, "rgba(177, 209, 254, 0.30)");
            glow.addColorStop(1, "rgba(177, 209, 254, 0.12)");
            context.fillStyle = glow;
            context.beginPath();
            context.arc(hill.x, hill.y, hill.radius, 0, Math.PI * 2);
            context.fill();
            context.globalAlpha = 0.7;
            context.lineWidth = 5;
            context.strokeStyle = colours.accent;
            context.stroke();
            context.globalAlpha = 1;
        }
    },

    scoreOf: (view, slot) => String(Math.floor(view.points[slot] ?? 0)),

    done: (game, now) => now >= game.endsAt,

    // Ranked By The Points Shown, Equal Is A Tie
    standings: (game) => game.slots.map((slot) => ({ slot, score: Math.floor(game.points[slot]) })),

    award: (game) => ({
        title: "Bulldozer",
        lowest: false,
        entries: game.slots.filter((slot) => game.pushes[slot] > 0).map((slot) => ({ slot, value: game.pushes[slot], text: game.pushes[slot] === 1 ? "1 Push" : `${game.pushes[slot]} Pushes` })),
    }),
} satisfies MiniGame<KingOfTheHillGame, KingOfTheHillView>;

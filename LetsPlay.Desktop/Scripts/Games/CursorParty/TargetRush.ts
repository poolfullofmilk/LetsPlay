import type { Control, Effect, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between } from "../Random.ts";
import { boardHeight, boardWidth, colours, drawShadows, drawText, ease, hudHeight, sizes } from "../Theme.ts";

// Size, Points And Life Of Each Kind
export const kinds = {
    big: { radius: 72, points: 1, life: 2000 },
    medium: { radius: 52, points: 2, life: 2000 },
    small: { radius: 34, points: 3, life: 2000 },
    gold: { radius: 44, points: 5, life: 3000 },
    bomb: { radius: 50, points: -3, life: 2000 },
};

export type TargetKind = keyof typeof kinds;

// A Target Moves Only When It Has Speeds, And Holds Its Claims From The First Click On It
export interface Target extends Point {
    id: number;
    kind: TargetKind;
    born: number;
    speedX?: number;
    speedY?: number;
    claimedAt?: number;
    claims?: { slot: number; seen: number }[];
    done?: boolean;
}

// The Points Or Miss That Rises Where A Click Landed
export interface Pop extends Point {
    text: string;
    at: number;
    slot: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface TargetRushGame extends MiniGameState {
    endsAt: number;
    random: Random;
    goAt: number;
    nextSpawnAt: number;
    nextId: number;
    targets: Target[];
    pops: Pop[];
    points: BySlot;
    hits: BySlot;
    clicks: BySlot;
    misses: BySlot;
    streaks: BySlot;
    lockedUntil: BySlot;
}

export interface TargetRushView {
    endsAt: number;
    targets: Target[];
    pops: Pop[];
    points: BySlot;
}

export const length = 45000;
export const spawnsPerSecond = 0.8;
export const claimWindow = 150;

// A Target Is Announced This Long Before It Shows, So Every Page Draws It At The Same Moment As The Host
export const spawnLead = 150;
export const missLock = 250;
const goldSpeed = 160;
const spotTries = 12;
const popFor = 800;
const pointer: Control = { mode: "point" };

// Bounces Between Two Edges, Worked Out For Any Moment
const fold = (value: number, low: number, high: number) => {
    const span = high - low;
    const travelled = (((value - low) % (span * 2)) + span * 2) % (span * 2);
    return low + (travelled <= span ? travelled : span * 2 - travelled);
};

// Where A Target Is And How Big At A Moment
export const targetAt = (target: Target, time: number) => {
    const { radius, life } = kinds[target.kind];
    const age = time - target.born;
    const size = age < 0 || age >= life ? 0 : radius * (1 - age / life);
    if (!target.speedX && !target.speedY) return { x: target.x, y: target.y, radius: size };
    return {
        x: fold(target.x + (target.speedX! * age) / 1000, radius, boardWidth - radius),
        y: fold(target.y + (target.speedY! * age) / 1000, hudHeight + radius, boardHeight - hudHeight - radius),
        radius: size,
    };
};

const alive = (target: Target, time: number) => time >= target.born && time < target.born + kinds[target.kind].life;

// The Best Of 12 Spots, Farthest From Pointers And Targets
const spawn = (game: TargetRushGame, now: number, positions: Positions) => {
    const roll = game.random();
    const kind = roll < 0.12 ? "bomb" : roll < 0.17 ? "gold" : (["big", "medium", "small"] as const)[Math.min(2, Math.floor(((roll - 0.17) / 0.83) * 3))];
    const { radius } = kinds[kind];
    const others = [
        ...(game.slots.map((slot) => positions[slot]).filter(Boolean) as Point[]),
        ...game.targets.filter((target) => !target.claimedAt && now < target.born + kinds[target.kind].life).map((target) => targetAt(target, Math.max(now, target.born))),
    ];
    let best: Point | null = null;
    let bestRoom = -1;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        const spot = { x: between(game.random, radius, boardWidth - radius), y: between(game.random, hudHeight + radius, boardHeight - hudHeight - radius) };
        const room = Math.min(Infinity, ...others.map((other) => Math.hypot(other.x - spot.x, other.y - spot.y)));
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    const target: Target = { id: game.nextId++, kind, x: Math.round(best!.x), y: Math.round(best!.y), born: Math.round(now) + spawnLead };
    if (kind === "gold") {
        const angle = game.random() * Math.PI * 2;
        target.speedX = Math.round(Math.cos(angle) * goldSpeed);
        target.speedY = Math.round(Math.sin(angle) * goldSpeed);
    }
    game.targets.push(target);
};

// Three Hits In A Row Double The Next
const award = (game: TargetRushGame, slot: number, target: Target, now: number, effects: Effect[]) => {
    const streak = game.streaks[slot];
    const doubled = streak >= 3;
    const gained = kinds[target.kind].points * (doubled ? 2 : 1);
    game.points[slot] += gained;
    game.hits[slot] += 1;
    game.streaks[slot] = doubled ? 0 : streak + 1;
    const spot = targetAt(target, target.claims![0].seen);
    game.pops.push({ x: Math.round(spot.x), y: Math.round(spot.y), text: `+${gained}`, at: Math.round(now), slot });
    effects.push({ kind: "sound", name: "hit", slot });
};

const claim = (target: Target, slot: number, seen: number, now: number) => {
    if (!target.claims) {
        target.claimedAt = now;
        target.claims = [];
    }
    if (!target.claims.some((entry) => entry.slot === slot)) target.claims.push({ slot, seen });
};

// A Solid Ball Over Its Shadow, The Owner's Ask Of 7 December 2026 (Rings Before)
const drawTarget = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string) => {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = colour;
    context.fill();
};

const drawBomb = (context: CanvasRenderingContext2D, x: number, y: number, radius: number) => {
    context.beginPath();
    for (let corner = 0; corner < 24; corner++) {
        const angle = (corner * Math.PI) / 12;
        const reach = corner % 2 ? radius * 0.74 : radius;
        if (corner === 0) context.moveTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
        else context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    context.closePath();
    context.fillStyle = colours.danger;
    context.fill();
    context.beginPath();
    context.arc(x, y, radius * 0.4, 0, Math.PI * 2);
    context.fillStyle = "rgba(0, 0, 0, 0.35)";
    context.fill();
};

export default {
    id: "targetRush",
    title: "Target Rush",
    rule: "Smaller Pays More, Gold 5, Bombs -3, 3 In A Row Doubles The Next",
    blurb: "Click Targets, Skip Bombs",
    warmUp: 3000,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        nextSpawnAt: goAt,
        nextId: 0,
        targets: [],
        pops: [],
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        hits: Object.fromEntries(slots.map((slot) => [slot, 0])),
        clicks: Object.fromEntries(slots.map((slot) => [slot, 0])),
        misses: Object.fromEntries(slots.map((slot) => [slot, 0])),
        streaks: Object.fromEntries(slots.map((slot) => [slot, 0])),
        lockedUntil: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        while (game.nextSpawnAt <= now && game.nextSpawnAt + spawnLead < game.endsAt) {
            spawn(game, now, positions);
            // Away Players Add No Targets
            const present = game.slots.filter((slot) => !game.away?.has(slot)).length;
            game.nextSpawnAt += (1000 / (spawnsPerSecond * Math.max(1, present))) * between(game.random, 0.5, 1.5);
        }
        // A Claimed Target Goes To The Earliest Reaction
        for (const target of game.targets) {
            if (!target.claims || target.done || now < target.claimedAt! + claimWindow) continue;
            const winner = target.claims.reduce((best, entry) => (entry.seen < best.seen ? entry : best));
            if (target.kind !== "bomb") award(game, winner.slot, target, now, effects);
            target.done = true;
        }
        // A Won Target Stays Listed For Its Life, So A Far Friend's Late Click On It Reads As A Lost Race, Not A Miss
        game.targets = game.targets.filter((target) => (target.claims && !target.done) || now < target.born + kinds[target.kind].life + claimWindow);
        game.pops = game.pops.filter((pop) => now < pop.at + popFor);
    },

    click: (game, slot, message, now, effects) => {
        const seen = now - Math.min(Math.max(Number(message.lag) || 0, 0), claimWindow);
        if (!game.slots.includes(slot) || !Number.isFinite(message.x) || !Number.isFinite(message.y)) return;
        if (seen < game.goAt || seen >= game.endsAt || seen < (game.lockedUntil[slot] ?? -Infinity)) return;
        game.clicks[slot] += 1;
        // The Target On Top At The Moment They Saw It
        const target = game.targets.findLast((candidate) => {
            if (!alive(candidate, seen) || (candidate.claimedAt && seen > candidate.claimedAt + claimWindow)) return false;
            const spot = targetAt(candidate, seen);
            return Math.hypot((message.x as number) - spot.x, (message.y as number) - spot.y) < spot.radius;
        });
        if (target?.done) return;
        if (target && target.kind !== "bomb") {
            claim(target, slot, seen, now);
            return;
        }
        // A Miss Breaks The Streak And Locks Clicks
        game.streaks[slot] = 0;
        game.misses[slot] += 1;
        game.lockedUntil[slot] = seen + missLock;
        if (target) {
            game.points[slot] += kinds.bomb.points;
            claim(target, slot, seen, now);
        }
        game.pops.push({ x: Math.round(message.x as number), y: Math.round(message.y as number), text: target ? String(kinds.bomb.points) : "Miss", at: Math.round(now), slot });
        effects.push({ kind: "sound", name: "miss", slot });
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        targets: game.targets.filter((target) => !target.claimedAt && now < target.born + kinds[target.kind].life),
        pops: game.pops,
        points: game.points,
    }),

    control: () => pointer,

    draw: (context, view, page) => {
        // One Soft Shadow Under Every Target, Then The Rings
        const spots = view.targets.map((target) => ({ kind: target.kind, ...targetAt(target, page.now) })).filter((spot) => spot.radius > 0);
        drawShadows(
            context,
            spots.map((spot) => ({ x: spot.x - spot.radius, y: spot.y - spot.radius, width: spot.radius * 2, height: spot.radius * 2, radius: spot.radius })),
        );
        for (const spot of spots) {
            if (spot.kind === "bomb") drawBomb(context, spot.x, spot.y, spot.radius);
            else drawTarget(context, spot.x, spot.y, spot.radius, spot.kind === "gold" ? colours.warning : colours.accent);
        }
        // Points Rise And Fade, Eased Out
        for (const pop of view.pops) {
            const age = (page.now - pop.at) / popFor;
            if (age < 0 || age >= 1) continue;
            context.globalAlpha = 1 - ease(age);
            const colour = lookOf(pop.slot ?? 0).colour;
            drawText(context, pop.text, pop.x, pop.y - ease(age) * 56, { size: sizes.heading, weight: 700, colour, align: "center" });
            context.globalAlpha = 1;
        }
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    // Late Clicks Arrive Up To 150 Ms Late
    done: (game, now) => now >= game.endsAt + claimWindow * 2,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    // Sharpshooter Needs 5 Resolved Clicks
    award: (game) => ({
        title: "Sharpshooter",
        lowest: false,
        entries: game.slots
            .filter((slot) => game.hits[slot] + game.misses[slot] >= 5)
            .map((slot) => {
                const resolved = game.hits[slot] + game.misses[slot];
                const accuracy = game.hits[slot] / resolved;
                return { slot, value: accuracy, weight: resolved, text: `${Math.round(accuracy * 100)}%` };
            }),
    }),
} satisfies MiniGame<TargetRushGame, TargetRushView>;

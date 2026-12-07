import type { DrawPage, Effect, Marks, MiniGame, MiniGameState, Point } from "../Contract.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import { boardHeight, boardWidth, colours, countFrom, depths, drawCount, drawNotice, drawShadowOf, ease, fadeFor, goFor } from "../Theme.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// Who Last Touched A Runner, And When
interface Touch {
    by: number;
    at: number;
}

export interface SumoRingGame extends MiniGameState {
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;

    // The Ring's Size When The Last Round Ended
    shrunkTo: number;
    starts: { [slot: number]: Point };
    out: { [slot: number]: number | undefined };
    knocked: { [slot: number]: number | undefined };
    touched: { [slot: number]: Touch | undefined };
    pauses: { [pair: string]: number | undefined };
    points: BySlot;
    knockouts: BySlot;
}

export interface SumoRingView {
    endsAt: number;
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    shrunkTo: number;
    starts: { [slot: number]: Point };
    out: { [slot: number]: number | undefined };
    points: BySlot;
}

export const rounds = 3;
export const roundFor = 25000;
export const middle: Point = { x: boardWidth / 2, y: boardHeight / 2 };
export const largest = 420;
export const smallest = 180;

// Starts Sit Evenly Round The Ring At This Share
export const startShare = 0.7;

// A Touch This Recent Earns The Knockout
export const creditFor = 1000;
// A Dash Shoves 300 Px, The Middle Holds Early On
export const sumoShove = 1200;
const glowReach = 160;

// The Result Shows, Then A Count Like The Party's
export const showFor = 1500;
export const breakFor = showFor + countFrom * 1000;

const startsOf = (slots: readonly number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(middle.x + Math.cos(angle) * largest * startShare), y: Math.round(middle.y + Math.sin(angle) * largest * startShare) }];
        }),
    );

// The Ring At Any Moment, Every Page Alike
export const radiusAt = (ring: Pick<SumoRingView, "goAt" | "endedAt" | "shrunkTo">, time: number) => {
    // Before Go It Grows Back From Where It Ended
    if (time < ring.goAt) return ring.shrunkTo + (largest - ring.shrunkTo) * ease((time - ring.goAt + countFrom * 1000) / fadeFor);
    const played = Math.min(Math.min(time, ring.endedAt ?? time) - ring.goAt, roundFor);
    return largest - ((largest - smallest) * played) / roundFor;
};

const endRound = (game: SumoRingGame, left: number[], now: number, effects: Effect[]) => {
    game.endedAt = now;
    game.winner = left.length === 1 ? left[0] : null;
    effects.push({ kind: "sound", name: "finish" });
    if (game.round === rounds) return;
    // The Next Count, Heard Together On Every Page
    const next = now + breakFor;
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: next - count * 1000 });
    effects.push({ kind: "sound", name: "go", at: next });
};

const nextRound = (game: SumoRingGame, effects: Effect[]) => {
    Object.assign(game, { round: game.round + 1, shrunkTo: radiusAt(game, game.endedAt!), goAt: game.endedAt! + breakFor, endedAt: null, winner: null, out: {}, knocked: {}, touched: {} });
    // Back On Their Spots, Frozen Until Go
    for (const slot of game.slots) effects.push({ slot, kind: "snap", x: game.starts[slot].x, y: game.starts[slot].y });
    effects.push({ kind: "note", text: `Started Round ${game.round}` });
};

// One Line: The Result, The Next Round Or Out
const noticeOf = (view: SumoRingView, page: DrawPage) => {
    const you = page.you ?? -1;
    const out = view.out[you];
    if (view.points[you] === undefined) return null;
    if (view.endedAt !== null) {
        const name = page.players?.find((player) => player.slot === view.winner)?.name;
        return { text: name ? `${name} wins round ${view.round}` : `Round ${view.round} is over`, since: view.endedAt, soft: false };
    }
    if (view.round > 1 && page.now < view.goAt) return { text: `Round ${view.round} of ${rounds}`, since: view.goAt - countFrom * 1000, soft: false };
    if (out !== undefined) return { text: "You are out this round", since: out, soft: true };
    return null;
};

export default {
    id: "sumoRing",
    title: "Sumo Ring",
    rule: "Stay in the ring, right click dashes to shove rivals out",
    blurb: "Shove rivals out of the ring",

    start: (slots, random, goAt) => ({
        slots,
        round: 1,
        goAt,
        endedAt: null,
        winner: null,
        shrunkTo: largest,
        starts: startsOf(slots),
        out: {},
        knocked: {},
        touched: {},
        pauses: {},
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        knockouts: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            // The Next Round's Count Starts After The Result
            if (game.round < rounds && now >= game.endedAt + showFor) nextRound(game, effects);
            return;
        }
        if (now < game.goAt) return;
        // Away Players Are Out At Once, Outlasting Them Earns Nothing
        for (const slot of game.slots) if (game.away?.has(slot)) game.out[slot] ??= Math.round(now);
        const placed = game.slots.filter((slot) => game.out[slot] === undefined && positions[slot]);
        // Every Touch Counts Toward A Knockout, Ghosts Touch Nothing
        for (const [index, first] of placed.entries()) {
            for (const second of placed.slice(index + 1)) {
                if (Math.hypot(positions[first]!.x - positions[second]!.x, positions[first]!.y - positions[second]!.y) >= runnerRadius * 2) continue;
                game.touched[first] = { by: second, at: now };
                game.touched[second] = { by: first, at: now };
            }
        }
        for (const { by, victim } of bump(placed, positions, game.pauses, now, effects, sumoShove)) {
            game.knocked[victim] = now + shoveStun;
            effects.push({ kind: "sound", name: "hit", slot: by });
        }
        // Past The Edge Is Out, The Last Toucher Credited
        const radius = radiusAt(game, now);
        const fallen = placed.filter((slot) => Math.hypot(positions[slot]!.x - middle.x, positions[slot]!.y - middle.y) > radius);
        for (const slot of fallen) {
            game.out[slot] = Math.round(now);
            const touch = game.touched[slot];
            if (touch && now - touch.at <= creditFor) game.knockouts[touch.by] += 1;
        }
        if (fallen.length) effects.push({ kind: "sound", name: "out" });
        // Everyone Still In Outlasted Each Rival Who Fell
        const left = game.slots.filter((slot) => game.out[slot] === undefined);
        for (const slot of left) game.points[slot] += fallen.length;
        if (left.length <= 1 || now >= game.goAt + roundFor) endRound(game, left, now, effects);
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? breakFor : showFor) : now < game.goAt ? game.goAt : game.goAt + roundFor,
        round: game.round,
        goAt: game.goAt,
        endedAt: game.endedAt,
        winner: game.winner,
        shrunkTo: game.shrunkTo,
        starts: game.starts,
        out: game.out,
        points: game.points,
    }),

    // Ghosts Once Out, Stars While Knocked By A Dash
    marks: (game, now) => {
        const marks: Marks = {};
        for (const slot of game.slots) {
            if (game.out[slot] !== undefined) marks[slot] = { ghost: true };
            else if (now < (game.knocked[slot] ?? 0)) marks[slot] = { knocked: true };
        }
        return marks;
    },

    // Still Before Go And Once The Round Ends
    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], frozen: now < view.goAt || view.endedAt !== null }),

    draw: (context, view, page) => {
        const radius = radiusAt(view, page.now);
        // A Raised Ring Over Its Soft Shadow
        drawShadowOf(context, depths.panel, () => context.arc(middle.x, middle.y, radius, 0, Math.PI * 2));
        context.beginPath();
        context.arc(middle.x, middle.y, radius, 0, Math.PI * 2);
        context.fillStyle = colours.lifted;
        context.fill();
        context.lineWidth = 6;
        context.strokeStyle = colours.lineStrong;
        context.stroke();
        // The Edge Glows Red As Your Own Runner Nears It
        const you = page.you ?? -1;
        const spot = page.positions?.[you];
        const near = spot && view.points[you] !== undefined && view.out[you] === undefined ? ease(1 - (radius - Math.hypot(spot.x - middle.x, spot.y - middle.y)) / glowReach) : 0;
        if (spot && near > 0) {
            const angle = Math.atan2(spot.y - middle.y, spot.x - middle.x);
            const edgeX = middle.x + Math.cos(angle) * radius;
            const edgeY = middle.y + Math.sin(angle) * radius;
            const glow = context.createRadialGradient(edgeX, edgeY, 0, edgeX, edgeY, glowReach);
            glow.addColorStop(0, "rgba(242, 100, 90, 0.45)");
            glow.addColorStop(1, "rgba(242, 100, 90, 0)");
            context.globalAlpha = near;
            context.fillStyle = glow;
            context.beginPath();
            context.arc(edgeX, edgeY, glowReach, 0, Math.PI * 2);
            context.fill();
            context.strokeStyle = colours.danger;
            context.beginPath();
            context.arc(middle.x, middle.y, radius, angle - glowReach / radius, angle + glowReach / radius);
            context.stroke();
            context.globalAlpha = 1;
        }
        const notice = noticeOf(view, page);
        if (notice) {
            context.globalAlpha = ease((page.now - notice.since) / fadeFor);
            drawNotice(context, { text: notice.text, soft: notice.soft });
            context.globalAlpha = 1;
        }
        // 3 2 1 Go, Round 1 Counts With The Party
        const left = view.goAt - page.now;
        if (view.round > 1 && left > 0 && left <= countFrom * 1000) drawCount(context, String(Math.ceil(left / 1000)), Math.ceil(left / 1000) * 1000 - left);
        else if (view.round > 1 && left <= 0 && -left < goFor) drawCount(context, "Go", -left);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + showFor,

    // Ranked By Rivals Outlasted Over The Three Rounds
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    award: (game) => ({
        title: "Heavyweight",
        lowest: false,
        entries: game.slots.filter((slot) => game.knockouts[slot] > 0).map((slot) => ({ slot, value: game.knockouts[slot], text: game.knockouts[slot] === 1 ? "1 Knockout" : `${game.knockouts[slot]} Knockouts` })),
    }),
} satisfies MiniGame<SumoRingGame, SumoRingView>;

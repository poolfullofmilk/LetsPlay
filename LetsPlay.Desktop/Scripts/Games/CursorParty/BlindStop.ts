import type { Control, Effect, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { between } from "../Random.ts";
import { alpha, belowRound, boardWidth, colours, countText, depths, drawBoxes, drawResultCards, drawRound, drawShadowOf, drawText, ease, fadeFor, markers, revealFor, shownFor, sizes, strokes } from "../Theme.ts";
import { pointsOf } from "./QuickDraw.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// One Round At A Time, Its Start Announced Ahead
export interface BlindStopGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    roundStart: number;
    startAt: number;
    arriveAt: number;
    flagX: number;
    fogX: number;
    announced: boolean;
    endedAt: number | null;

    // Each Stop's Error In Ms, Late Positive, Early Negative
    stops: BySlot;
    nextAt: number;
    totals: BySlot;
    best: { [slot: number]: number | undefined };
}

export interface BlindStopView {
    endsAt: null;
    round: number;
    roundStart: number;
    flagX: number;
    fogX: number;
    startAt: number | null;
    arriveAt: number | null;
    endedAt: number | null;
    stops: BySlot;
    totals: BySlot;
}

export const rounds = 6;

// The Ball Rests On The Start Line, Then Rolls 2.5 To 4.5 S To The Flag
export const readyFor = 1200;
export const travelFrom = 2500;
export const travelTo = 4500;

// Announced Ahead, So Every Page Starts It At Once
export const startLead = 200;

// Fog From 45 To 55% Of The Way, From Round 4 Only 30 To 40%
export const fogEarly: [number, number] = [0.45, 0.55];
export const fogLate: [number, number] = [0.3, 0.4];

// Clicks Count Up To 2 S After The Arrival, Plus 150 Ms On Their Way
export const lateFor = 2000;
export const grace = 150;
export const resultFor = revealFor;

// The Track Across The Middle, Flag Anywhere On Its Right Part
export const startX = 240;
export const flagFrom = 1180;
export const flagTo = 1600;
const laneLeft = 160;
const laneRight = 1760;
const trackY = 540;
const laneHeight = 112;
const laneTop = trackY - laneHeight / 2;
const ballRadius = 24;
const fogEdge = 160;
const flagHeight = 40;
const pointer: Control = { mode: "point" };
const middle = boardWidth / 2;
const statusY = 680;

export const roundOf = (random: Random, round: number, now: number) => {
    const flagX = Math.round(between(random, flagFrom, flagTo));
    const travel = between(random, travelFrom, travelTo);
    const [low, high] = round <= 3 ? fogEarly : fogLate;
    const fogX = Math.round(startX + between(random, low, high) * (flagX - startX));
    const startAt = Math.round(now + readyFor);
    return { roundStart: now, startAt, arriveAt: Math.round(startAt + travel), flagX, fogX, announced: false, endedAt: null, stops: {} };
};

// Where The Ball Rolls At A Moment, On The Start Line Until It Starts
export const ballAt = (view: Pick<BlindStopView, "flagX" | "startAt" | "arriveAt">, now: number): number => {
    if (view.startAt === null || view.arriveAt === null || now <= view.startAt) return startX;
    return Math.min(laneRight - ballRadius, startX + ((view.flagX - startX) * (now - view.startAt)) / (view.arriveAt - view.startAt));
};

// Where The Ball Was At A Stop, Its Error In Ms From The Flag
export const stopX = (view: Pick<BlindStopView, "flagX" | "startAt" | "arriveAt">, error: number): number => {
    const speed = view.startAt === null || view.arriveAt === null ? 0 : (view.flagX - startX) / (view.arriveAt - view.startAt);
    return Math.min(laneRight - ballRadius, Math.max(laneLeft + ballRadius, view.flagX + error * speed));
};

// Late Reads +120 Ms, Early -80 Ms
export const errorText = (error: number): string => `${error > 0 ? "+" : ""}${error}ms`;

const errorsOf = (stops: BySlot): BySlot => Object.fromEntries(Object.entries(stops).map(([slot, error]) => [slot, Math.abs(error)]));

const settle = (game: BlindStopGame, now: number, effects: Effect[]) => {
    const errors = errorsOf(game.stops);
    for (const slot of Object.keys(errors).map(Number)) {
        game.totals[slot] += pointsOf(errors, slot);
        game.best[slot] = Math.min(game.best[slot] ?? Infinity, errors[slot]);
    }
    game.endedAt = now;
    game.nextAt = now + resultFor;
    const closest = Math.min(...Object.values(errors));
    effects.push({ kind: "note", text: `Finished Round ${game.round} Of ${rounds}, ${Number.isFinite(closest) ? `Closest ${closest}ms` : "Nobody Stopped"}` });
};

const drawFlag = (context: CanvasRenderingContext2D, x: number) => {
    context.lineWidth = strokes.thin;
    context.lineCap = "round";
    context.strokeStyle = colours.accent;
    context.beginPath();
    context.moveTo(x, laneTop - flagHeight);
    context.lineTo(x, laneTop + laneHeight);
    context.stroke();
    context.beginPath();
    context.moveTo(x, laneTop - flagHeight);
    context.lineTo(x + 36, laneTop - flagHeight + 12);
    context.lineTo(x, laneTop - flagHeight + 24);
    context.closePath();
    context.fillStyle = colours.accent;
    context.fill();
};

const drawBall = (context: CanvasRenderingContext2D, x: number) => {
    drawShadowOf(context, depths.slight, () => context.arc(x, trackY, ballRadius, 0, Math.PI * 2));
    context.beginPath();
    context.arc(x, trackY, ballRadius, 0, Math.PI * 2);
    context.fillStyle = colours.accent;
    context.fill();
};

export default {
    id: "blindStop",
    title: "Blind Stop",
    rule: "Click when the ball reaches the flag, it rolls on hidden in the fog",
    blurb: "Time the ball you cannot see",
    track: "tense",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({ random, slots, goAt, round: 1, ...roundOf(random, 1, goAt), nextAt: goAt, totals: Object.fromEntries(slots.map((slot) => [slot, 0])), best: {} }),

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt) Object.assign(game, { round: game.round + 1, ...roundOf(game.random, game.round + 1, now) });
            return;
        }
        if (!game.announced && now >= game.startAt - startLead) {
            game.announced = true;
            effects.push({ kind: "sound", name: "signal", at: game.startAt });
        }
        // Away Players Never Hold A Round Up, Clicks On Their Way Get 150 Ms
        const everyone = game.slots.every((slot) => game.away?.has(slot) || slot in game.stops);
        if ((now >= game.startAt && everyone) || now >= game.arriveAt + lateFor + grace) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || slot in game.stops) return;
        // A Click Counts At Its Arrival Minus That Player's Lag, Never Before The Ball Rolled
        const at = now - message.lag;
        if (at < game.startAt || at > game.arriveAt + lateFor) return;
        game.stops[slot] = Math.round(at - game.arriveAt);
        effects.push({ kind: "sound", name: "tick", slot });
    },

    // The Start And Arrival Show Only Once Announced
    view: (game) => ({
        endsAt: null,
        round: game.round,
        roundStart: game.roundStart,
        flagX: game.flagX,
        fogX: game.fogX,
        startAt: game.announced ? game.startAt : null,
        arriveAt: game.announced ? game.arriveAt : null,
        endedAt: game.endedAt,
        stops: game.stops,
        totals: game.totals,
    }),

    // Every Pointer Hidden The Whole Game, Yours Too, So No Hand Follows The Ball
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    draw: (context, view, page) => {
        drawRound(context, view.round, rounds);
        const lane = { x: laneLeft, y: laneTop, width: laneRight - laneLeft, height: laneHeight, radius: laneHeight / 2 };
        drawBoxes(context, [lane]);
        context.lineWidth = strokes.thin;
        context.strokeStyle = colours.lineStrong;
        context.beginPath();
        context.moveTo(startX, laneTop + 16);
        context.lineTo(startX, laneTop + laneHeight - 16);
        context.stroke();
        // The Ball Rolls Under The Fog, Which Hides It Whole Past Its Soft Edge
        if (view.endedAt === null) drawBall(context, ballAt(view, page.now));
        context.save();
        context.beginPath();
        context.roundRect(lane.x, lane.y, lane.width, lane.height, lane.radius);
        context.clip();
        const fog = context.createLinearGradient(view.fogX, 0, view.fogX + fogEdge, 0);
        fog.addColorStop(0, alpha(colours.lifted, 0));
        fog.addColorStop(1, colours.lifted);
        context.fillStyle = fog;
        context.fillRect(view.fogX, laneTop, laneRight - view.fogX, laneHeight);
        context.restore();
        drawFlag(context, view.flagX);
        const you = page.you;
        const endedAt = view.endedAt;
        // Your Stop Answers At Once, Fading In
        const stopped = endedAt === null && you !== undefined && you in view.stops;
        const answered = ease(shownFor("blindStop", stopped ? view.round : null, page.now) / fadeFor);
        if (endedAt === null) {
            context.globalAlpha = answered;
            if (stopped) drawText(context, "Stopped", middle, statusY, { size: sizes.heading, weight: 700, colour: colours.accent, align: "center" });
            context.globalAlpha = 1;
            return;
        }
        // The Reveal: The Ball At The Flag, Each Stop Where The Ball Was Then
        context.globalAlpha = ease((page.now - endedAt) / fadeFor);
        drawBall(context, view.flagX);
        const slots = Object.keys(view.totals).map(Number);
        const stops = slots.filter((slot) => slot in view.stops).sort((first, second) => Math.abs(view.stops[first]) - Math.abs(view.stops[second]));
        drawMarkers(
            context,
            stops.map((slot) => ({ slot, x: stopX(view, view.stops[slot]), y: laneTop + laneHeight + 32, size: markers.card })),
        );
        context.globalAlpha = 1;
        // Cards Closest First, Then Who Never Stopped
        const errors = errorsOf(view.stops);
        drawResultCards(
            context,
            [...stops, ...slots.filter((slot) => !(slot in view.stops))].map((slot) => {
                const scored = slot in errors ? pointsOf(errors, slot) : 0;
                const value = !(slot in view.stops) ? "No Stop" : scored ? `${errorText(view.stops[slot])} +${scored}` : errorText(view.stops[slot]);
                return { slot, value, colour: !(slot in view.stops) ? colours.danger : scored ? colours.good : colours.text, scored: scored > 0, since: endedAt };
            }),
            page,
        );
    },

    scoreOf: (view, slot) => String(view.totals[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.totals[slot] })),

    resultOf: (game, slot) => countText(game.totals[slot], "Point"),

    award: (game) => ({
        title: "Clockwork",
        lines: ["Counted it to the millisecond", "Runs on a timer"],
        lowest: true,
        entries: game.slots.filter((slot) => game.best[slot] !== undefined).map((slot) => ({ slot, value: game.best[slot]!, text: `${game.best[slot]}ms` })),
    }),
} satisfies MiniGame<BlindStopGame, BlindStopView>;

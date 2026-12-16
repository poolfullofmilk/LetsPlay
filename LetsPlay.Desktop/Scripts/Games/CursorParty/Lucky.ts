import type { Effect, Point, Positions, Random } from "../Contract.ts";
import { apart } from "../Geometry.ts";
import { lookOf } from "../Players.ts";
import { between, pick } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { boardHeight, boardWidth, colours, drawGlow, drawPop, drawProgressRing, ease, popFor } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { drawIcon } from "../Icons.ts";

export interface Lucky extends Point {
    kind: "star" | "turbo";
    from: number;
    until: number;
    by: number | null;
}

export interface Luck {
    random: Random;
    nextAt: number;
    seen: Point[];
    lucky: Lucky | null;
}

export const luckyFor = 6500;
export const turboFor = 4000;
export const turboFactor = 1.3;
export const luckyReach = 52;
export const luckyClear = 260;
const luckyGap = [9000, 17000] as const;
const seenEvery = 600;
const seenMost = 16;
const burstFor = 700;

export const newLuck = (random: Random, now: number): Luck => ({ random, nextAt: now + between(random, 6000, 13000), seen: [], lucky: null });

export const isTurbo = (lucky: Lucky | null, slot: number, now: number): boolean => lucky?.kind === "turbo" && lucky.by === slot && now < lucky.until;

interface Place {
    runs: boolean;
    turbo: boolean;
    spots?: readonly Point[];
}

const landing = ({ random, seen }: Luck, { runs, spots }: Place, players: readonly Point[]): Point | undefined => {
    const open = spots ?? (runs ? seen : Array.from({ length: 12 }, () => ({ x: between(random, 220, boardWidth - 220), y: between(random, 220, boardHeight - 220) })));
    const free = open.filter((spot) => players.every((other) => apart(spot, other) >= luckyClear));
    return free.length ? pick(random, free) : undefined;
};

export const tickLuck = (luck: Luck, positions: Positions, place: Place, now: number, effects: Effect[]): number | null => {
    const spots = Object.entries(positions).flatMap(([slot, spot]) => (spot ? [{ slot: Number(slot), x: spot.x, y: spot.y }] : []));
    if (place.runs && spots.length && Math.floor(now / seenEvery) !== Math.floor((now - 1000 / 60) / seenEvery)) luck.seen = [...luck.seen, pick(luck.random, spots)].slice(-seenMost);
    const { lucky } = luck;
    if (lucky && now >= lucky.until) luck.lucky = null;
    if (lucky && lucky.by === null) {
        const [first] = spots.filter((spot) => apart(spot, lucky) <= luckyReach).sort((one, other) => apart(one, lucky) - apart(other, lucky));
        if (!first) return null;
        const at = Math.round(now);
        luck.lucky = { ...lucky, by: first.slot, from: at, until: at + (lucky.kind === "turbo" ? turboFor : burstFor) };
        effects.push({ kind: "sound", name: lucky.kind });
        return lucky.kind === "star" ? first.slot : null;
    }
    if (luck.lucky || now < luck.nextAt) return null;
    const spot = landing(luck, place, spots);
    if (!spot) return null;
    luck.nextAt = now + between(luck.random, ...luckyGap);
    luck.lucky = { x: Math.round(spot.x), y: Math.round(spot.y), kind: place.turbo && luck.random() < 0.4 ? "turbo" : "star", from: Math.round(now), until: Math.round(now + luckyFor), by: null };
    effects.push({ kind: "sound", name: "spawn" });
    return null;
};

export const drawLucky = (context: Paint, lucky: Lucky, positions: Positions, now: number): void => {
    const { x, y, kind, from, until, by } = lucky;
    const colour = kind === "turbo" ? colours.accent : colours.warning;
    const age = now - from;
    context.save();
    if (by === null) {
        const grown = ease(age / 300) * Math.min(1, Math.max(0, until - now) / 200);
        const bob = Math.sin(now / 320) * 5;
        drawGlow(context, x, y + bob, 74 + Math.sin(now / 260) * 8, colour);
        context.translate(x, y + bob);
        context.scale(grown, grown);
        context.fillStyle = colours.popover;
        context.beginPath();
        context.arc(0, 0, 30, 0, Math.PI * 2);
        context.fill();
        drawProgressRing(context, 0, 0, 30, Math.max(0, until - now) / (until - from), colour);
        context.rotate(Math.sin(now / 420) * 0.22);
        drawIcon(context, kind === "turbo" ? "bolt" : "star", 0, 0, 22, colour);
    } else {
        drawBurst(context, x, y, 120, lookOf(by).colour, age / burstFor, 16);
        drawPop(context, kind === "turbo" ? "Turbo" : "+1 Star", x, y - 34, (age * popFor) / burstFor, colour);
        const runner = positions[by];
        if (kind === "turbo" && runner) {
            context.globalAlpha *= Math.min(1, (until - now) / 400);
            drawGlow(context, runner.x, runner.y, 58 + Math.sin(now / 70) * 8, colour);
        }
    }
    context.restore();
};

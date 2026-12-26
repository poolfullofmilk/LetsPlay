import type { Effect, Point, Positions, Random } from "../Contract.ts";
import { apart, clamp } from "../Geometry.ts";
import { lookOf } from "../Players.ts";
import { between, pick } from "../Random.ts";
import { tickFor } from "../Rounds.ts";
import type { Paint } from "../Scenery.ts";
import { boardWidth, colours, drawGlow, drawPop, drawProgressRing, ease, middle, popFor, sizes } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { drawCoin } from "../Icons.ts";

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
    last: Point | null;
    lucky: Lucky | null;
}

export const luckyFor = 6500;
export const turboFor = 4000;
export const turboFactor = 1.3;
export const luckyReach = 52;
export const luckyClear = 260;
const luckyGap = [9000, 17000] as const;
const sides = [130, boardWidth - 130];
const isClear = ({ x, y }: Point) => y >= 230 && (x >= 370 || y >= 440);
const seenEvery = 600;
const seenMost = 16;
const burstFor = 700;
const lastChance = 2500;

export const newLuck = (random: Random, now: number): Luck => ({ random, nextAt: now + between(random, 6000, 13000), seen: [], last: null, lucky: null });

export const isTurbo = (lucky: Lucky | null, slot: number, now: number): boolean => lucky?.kind === "turbo" && lucky.by === slot && now < lucky.until;

interface Place {
    runs: boolean;
    turbo: boolean;
    spots?: readonly Point[];
    endsAt?: number;
}

const landing = ({ random, seen, last }: Luck, { runs, spots }: Place, players: readonly Point[]): Point | undefined => {
    const open = spots ?? (runs ? seen : Array.from({ length: 12 }, () => ({ x: pick(random, sides), y: between(random, 380, 600) })));
    const free = open.filter((spot) => (!runs || isClear(spot)) && apart(spot, middle) >= sizes.huge + luckyReach && (!last || apart(spot, last) >= luckyReach * 2) && players.every((other) => apart(spot, other) >= luckyClear));
    return free.length ? pick(random, free) : undefined;
};

export const tickLuck = (luck: Luck, positions: Positions, place: Place, now: number, effects: Effect[]): number | null => {
    const spots = Object.entries(positions).flatMap(([slot, spot]) => (spot ? [{ slot: Number(slot), x: spot.x, y: spot.y }] : []));
    if (place.runs && spots.length && Math.floor(now / seenEvery) !== Math.floor((now - tickFor) / seenEvery)) luck.seen = [...luck.seen, pick(luck.random, spots)].slice(-seenMost);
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
    if (luck.lucky || now < luck.nextAt || now > (place.endsAt ?? Infinity) - lastChance) return null;
    const spot = landing(luck, place, spots);
    if (!spot) return null;
    luck.last = spot;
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
        drawGlow(context, x, y + bob, (74 + Math.sin(now / 260) * 8) * grown, colour);
        context.translate(x, y + bob);
        context.scale(grown, grown);
        drawProgressRing(context, 0, 0, 30, Math.max(0, until - now) / (until - from), colour);
        context.rotate(Math.sin(now / 420) * 0.22);
        drawCoin(context, kind === "turbo" ? "bolt" : "star", kind === "turbo" ? colours.accentBlue : colours.coin, 0, 0, 30);
    } else {
        drawBurst(context, x, y, 120, lookOf(by).colour, age / burstFor, 16);
        const runner = positions[by];
        drawPop(context, kind === "turbo" ? "Turbo" : "+1 Star", runner?.x ?? x, runner ? runner.y - 58 : y - 34, (age * popFor) / burstFor, colour);
        if (kind === "turbo" && runner) {
            context.globalAlpha *= clamp((until - now) / 400, 0, 1);
            drawGlow(context, runner.x, runner.y, 58 + Math.sin(now / 70) * 8, colour);
        }
    }
    context.restore();
};

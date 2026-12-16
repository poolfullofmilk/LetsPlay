import type { Effect, Point, Positions } from "../Contract.ts";
import { apart } from "../Geometry.ts";
import { between, seeded } from "../Random.ts";
import { disc } from "../Scenery.ts";
import type { Paint } from "../Scenery.ts";
import { boardHeight, ease } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";

export interface Snowball extends Point {
    slot: number;
    at: number;
    landed?: boolean;
}

export const throwEvery = 2500;
export const snowFlight = 600;
const splatFor = 1200;
export const snowReach = 90;
const snowPush = 240;

export const throwSnow = (balls: Snowball[], slot: number, spot: Point, now: number, effects: Effect[]): void => {
    if (balls.some((ball) => ball.slot === slot && now - ball.at < throwEvery)) return;
    balls.push({ slot, x: Math.round(spot.x), y: Math.round(spot.y), at: Math.round(now) });
    effects.push({ kind: "sound", name: "shot" });
};

export const tickSnow = (balls: readonly Snowball[], runners: Positions, now: number, effects: Effect[]): Snowball[] => {
    for (const ball of balls) {
        if (ball.landed || now < ball.at + snowFlight) continue;
        ball.landed = true;
        effects.push({ kind: "sound", name: "splat" });
        for (const [slot, spot] of Object.entries(runners)) {
            const off = spot ? apart(spot, ball) : Infinity;
            if (off < snowReach && spot) effects.push({ kind: "push", slot: Number(slot), x: ((spot.x - ball.x) / (off || 1)) * snowPush, y: ((spot.y - ball.y) / (off || 1)) * snowPush });
        }
    }
    return balls.filter((ball) => now - ball.at < throwEvery);
};

export const drawSnow = (context: Paint, balls: readonly Snowball[], fromOf: (slot: number) => Point, now: number): void => {
    for (const { slot, x, y, at } of balls) {
        const share = (now - at) / snowFlight;
        if (share < 1) {
            const from = fromOf(slot);
            const [along, up] = [from.x + (x - from.x) * share, from.y + (y - from.y) * share - Math.sin(share * Math.PI) * 190];
            disc(context, "rgba(0, 0, 0, 0.2)", along, Math.min(boardHeight, up + 70 + 60 * (1 - share)), 16, 6);
            disc(context, "#c9e4f5", along, up + 2, 20);
            disc(context, "#ffffff", along - 2, up - 2, 18);
            continue;
        }
        const age = now - at - snowFlight;
        if (age >= splatFor) continue;
        const random = seeded(at + slot);
        context.save();
        context.globalAlpha *= Math.min(1, (splatFor - age) / 400);
        const grown = ease(age / 140);
        for (let blob = 0; blob < 9; blob++) {
            const angle = (blob * Math.PI * 2) / 9 + random();
            const reach = between(random, 34, 62) * grown;
            disc(context, "#e3f2fb", x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, between(random, 14, 30) * grown);
        }
        disc(context, "#ffffff", x, y, 52 * grown, 48 * grown);
        context.restore();
        drawBurst(context, x, y, 130, "#ffffff", age / 450);
    }
};

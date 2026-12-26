import type { Effect, Point, Positions } from "../Contract.ts";
import { apart } from "../Geometry.ts";
import { between, seeded } from "../Random.ts";
import { disc, shade } from "../Scenery.ts";
import type { Paint } from "../Scenery.ts";
import { ease } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { flatToy, showToy } from "../Toy/Front.ts";
import { blend, colourOf } from "../Toy/Isle.ts";
import { lumps } from "../Toy/Mould.ts";
import { formed } from "../Toy/Props.ts";
import type { Wanted } from "../Toy/Toys.ts";
import { keepToys } from "../Toy/Toys.ts";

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

const [snow, hollow] = ["#f4f8fc", "#b4cbe2"].map(colourOf);
const ball = flatToy("snowball", [48, 48], (mould) => {
    mould.ball({ kind: "cotton", colour: "#f1f6fb" }, 0, 0, 0, 18);
    for (let lump = 0; lump < 7; lump++) mould.ball({ kind: "cotton", colour: "#f1f6fb" }, Math.cos(lump * 2.4) * (4 + lump * 1.4), Math.sin(lump * 2.4) * (4 + lump * 1.4), 9 - lump * 0.6, 9);
});
const splatOf = (kind: number): Wanted => flatToy(`snow splat ${kind}`, [210, 210], (mould) => {
    const flung = seeded(kind + 1);
    const swell = (x: number, y: number) => 0.7 * lumps(x / 21, y / 21, kind * 7) + 0.4 * lumps(x / 8, y / 8, kind * 7);
    const fingers = Array.from({ length: 9 }, (_, finger) => [(finger + flung() * 0.7) * ((Math.PI * 2) / 9), between(flung, 0.08, 0.8)] as const);
    const reachOf = (turn: number) => 46 * (1 + 0.09 * Math.sin(turn * 2 + kind) + 0.07 * Math.sin(turn * 3 + kind * 2) + fingers.reduce((sum, [at, long]) => sum + long * Math.exp(-((Math.sin((turn - at) / 2) / 0.09) ** 2)), 0));
    const spotOf = (around: number, out: number): [number, number, number] => {
        const reach = reachOf(around * Math.PI * 2) * out;
        const [x, y] = [Math.cos(around * Math.PI * 2) * reach, Math.sin(around * Math.PI * 2) * reach];
        return [x, y, 17 * (1 - out ** 4) * (1 + swell(x, y))];
    };
    formed(mould, "cotton", 132, 20, spotOf, (around, out) => {
        const [x, y] = spotOf(around, out);
        return blend(snow, hollow, Math.max(0, -1.5 * swell(x, y)));
    });
    for (const [at, long] of fingers) for (const [behind, size] of [[9, 6.5], [22, 3.6]]) {
        const [turn, far] = [at + between(flung, -0.1, 0.1), Math.min(98, reachOf(at) + behind * (0.6 + long * 1.6))];
        mould.ball({ kind: "cotton", colour: "#e9f1f9" }, Math.cos(turn) * far, Math.sin(turn) * far, 1, size * (0.6 + long));
    }
});
const thrown = (): Wanted[] => [ball, ...[0, 1, 2].map(splatOf)];
export const readySnow = (context: Paint): boolean => keepToys(context, thrown(), 1, true);

export const drawSnow = (context: Paint, balls: readonly Snowball[], fromOf: (slot: number) => Point, now: number): void => {
    for (const { slot, x, y, at } of balls) {
        const share = (now - at) / snowFlight;
        if (share < 1) {
            const from = fromOf(slot);
            const high = Math.sin(share * Math.PI) * 190;
            const [along, up] = [from.x + (x - from.x) * share, from.y + (y - from.y) * share - high];
            shade(context, along + 6 + high * 0.6, up + 10 + high * 1.3, 20 - high * 0.03, 13 - high * 0.02, 0, 0.42 - high * 0.001);
            if (showToy(context, ball, along, up, { others: thrown })) continue;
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
        shade(context, x + 5, y + 8, 60 * grown, 50 * grown, 0, 0.24);
        if (!showToy(context, splatOf(Math.round(at + slot) % 3), x, y, { size: Math.max(0.1, grown), others: thrown })) {
            for (let blob = 0; blob < 9; blob++) {
                const angle = (blob * Math.PI * 2) / 9 + random();
                const reach = between(random, 34, 62) * grown;
                disc(context, "#e3f2fb", x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, between(random, 14, 30) * grown);
            }
            disc(context, "#ffffff", x, y, 52 * grown, 48 * grown);
        }
        context.restore();
        drawBurst(context, x, y, 130, "#ffffff", age / 450);
    }
};

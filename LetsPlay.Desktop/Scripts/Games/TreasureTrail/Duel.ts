import type { BotMove, DrawPage, Effect, Random } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { drawShape, lookOf } from "../Players.ts";
import { newSeed, seeded } from "../Random.ts";
import { answerFor, grace, lead, tickFor } from "../Rounds.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { frame } from "../Scenery.ts";
import { drawStage } from "../Toy/Places/DuelStages.ts";
import { isFinding } from "../Toy/Toys.ts";
import { boardHeight, boardWidth, colours, countFrom, countText, depths, drawBoxes, drawCountdown, drawGlow, drawLayer, drawPlate, drawShadowOf, drawText, ease, fadeFor, gap, named, overLayer, padding, radii, sizes, textWidth } from "../Theme.ts";
import { bounceIn, drawBurst, drawConfetti } from "../Toon.ts";
import { brake } from "./Duels/Brake.ts";
import { dice } from "./Duels/Dice.ts";
import { plank } from "./Duels/Plank.ts";
import { pump } from "./Duels/Pump.ts";
import { draw } from "./Duels/QuickDraw.ts";
import { tug } from "./Duels/Tug.ts";
import type { Bout, Kind } from "./Duels/Stage.ts";
import { card, drawStamp, middle, sides, wayOf } from "./Duels/Stage.ts";

const kinds = { plank, draw, tug, pump, brake, dice } satisfies { [kind: string]: Kind };
export type DuelKind = keyof typeof kinds;
export const duelKinds = Object.keys(kinds) as DuelKind[];

export interface Duel {
    kind: DuelKind;
    slots: [number, number];
    seed: number;
    at: number;
    clicks: { [slot: number]: { [count: number]: number } };
    hidden: number[];
    told: readonly number[];
    sounded: number;
    winner: number | null;
    stars: number;
    endsAt: number | null;
}

export const duelStars = 3;
const readyFor = 1500;
const countEvery = 500;
const shownFor = 800;
const staysFor = 500;
const leavesFor = 220;
const longest = 60000;

const kindOf = (duel: Pick<Duel, "kind">): Kind => kinds[duel.kind];
export const goOf = (duel: Duel): number => duel.at + readyFor;
export const duelUntil = (duel: Duel): number => duel.endsAt ?? duel.at + longest;
export const duelGone = (duel: Duel): number => duelUntil(duel) + staysFor + leavesFor;

const boutOf = ({ seed, hidden, told, slots, clicks }: Duel): Bout & { clicks: [number[], number[]] } => ({ seed, hidden, told, clicks: [Object.values(clicks[slots[0]] ?? {}), Object.values(clicks[slots[1]] ?? {})] });

export const newDuel = (kind: DuelKind, slots: [number, number], random: Random, now: number, effects: Effect[]): Duel => {
    const at = Math.round(now);
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: at + readyFor - count * countEvery });
    effects.push({ kind: "sound", name: "go", at: at + readyFor });
    return { kind, slots, seed: newSeed(random), at, clicks: {}, hidden: kindOf({ kind }).hide?.(random) ?? [], told: [], sounded: 0, winner: null, stars: 0, endsAt: null };
};

export const clickDuel = (duel: Duel, slot: number, seenAt: number): void => {
    const time = Math.round(seenAt) - goOf(duel);
    const bout = boutOf(duel);
    const side = duel.slots.indexOf(slot);
    if (duel.endsAt === null && time >= 0 && kindOf(duel).takes(bout, side, time)) (duel.clicks[slot] ??= {})[bout.clicks[side].length] = time;
};

const wants = (duel: Duel, slot: number, now: number) => duel.endsAt === null && now >= goOf(duel) && kindOf(duel).wants(boutOf(duel), duel.slots.indexOf(slot), now - goOf(duel), (key) => seeded(duel.seed + slot * 1009 + key * 31)());

export const botDuel = (duel: Duel, slot: number, now: number): BotMove | null => (wants(duel, slot, now) ? { click: true } : null);

export const tickDuel = (duel: Duel, players: readonly { slot: number; away: boolean; gone: boolean }[], now: number, effects: Effect[]): boolean => {
    if (duel.endsAt !== null) return false;
    const kind = kindOf(duel);
    const here = duel.slots.filter((slot) => players.some((player) => player.slot === slot && !player.gone));
    for (const slot of here) if (players.some((player) => player.slot === slot && player.away) && wants(duel, slot, now)) clickDuel(duel, slot, now);
    const bout = boutOf(duel);
    const time = now - goOf(duel);
    duel.told = kind.tell?.(bout, time + lead) ?? duel.told;
    const sounds = kind.sounds?.({ ...bout, told: duel.told }, time) ?? [];
    for (const [at, name] of sounds.slice(duel.sounded)) effects.push({ kind: "sound", name, at: Math.round(goOf(duel) + at) });
    duel.sounded = Math.max(duel.sounded, sounds.length);
    const side = here.length < 2 || time < grace ? undefined : kind.winner({ ...bout, told: duel.told }, time - grace);
    if (here.length === 2 && side === undefined) return false;
    const winner = here.length < 2 ? (here[0] ?? null) : side === null ? null : duel.slots[side!];
    Object.assign(duel, { winner, endsAt: Math.round(now) + shownFor } satisfies Partial<Duel>);
    effects.push({ kind: "sound", name: winner === null ? "slow" : "finish" });
    if (winner !== null && kind.fall) effects.push({ kind: "sound", name: kind.fall[1], at: Math.round(now) + kind.fall[0] });
    return true;
};

let own: { at: number; slot: number | undefined; clicked: number | undefined; clicks: number[] } = { at: 0, slot: undefined, clicked: undefined, clicks: [] };

const seenBy = (duel: Duel, slot: number | undefined, now: number): Bout => {
    const bout = boutOf(duel);
    const side = duel.slots.indexOf(slot ?? -1);
    if (side < 0 || duel.endsAt !== null || own.at !== duel.at || own.slot !== slot) return bout;
    for (const click of own.clicks) if (click >= 0 && click > (bout.clicks[side].at(-1) ?? -1) && now - goOf(duel) - click < answerFor && kindOf(duel).takes(bout, side, click)) bout.clicks[side].push(click);
    return bout;
};

export const duelSound = (duel: Duel, slot: number, now: number): string | undefined => {
    const time = now - goOf(duel);
    const bout = seenBy(duel, slot, now);
    const side = duel.slots.indexOf(slot);
    return duel.endsAt === null && time >= 0 && kindOf(duel).takes(bout, side, time) ? kindOf(duel).click(bout, side, time) : undefined;
};

const starFor = 460;
const starEvery = 110;
const drawStars = (context: Paint, stars: number, from: Spot, [toX, toY]: Spot, age: number, pot?: readonly Spot[]) => {
    for (let star = 0; star < stars; star++) {
        const share = (age - star * starEvery) / starFor;
        if (share > 1) drawBurst(context, toX, toY, 90, colours.warning, (age - star * starEvery - starFor) / 320, 8);
        if (share <= 0 || share >= 1) continue;
        const [fromX, fromY] = pot?.[star] ?? from;
        const [x, y] = [fromX + (toX - fromX) * share, fromY + (toY - fromY) * share - Math.sin(share * Math.PI) * 190];
        context.save();
        context.globalAlpha *= Math.min(1, share * 5);
        drawGlow(context, x, y, 54, colours.warning);
        context.restore();
        context.save();
        context.translate(x, y);
        context.rotate(share * 6);
        drawShape(context, "star", 0, 0, 24 * (pot ? 1 : bounceIn(share * 4)), colours.warning);
        context.restore();
    }
};

export const drawDuel = (context: Paint, duel: Duel, nameOf: (slot: number) => string, page: Pick<DrawPage, "you" | "now" | "clickedAt">): void => {
    const kind = kindOf(duel);
    const { you, now, clickedAt } = page;
    if (own.at !== duel.at || own.slot !== you) own = { at: duel.at, slot: you, clicked: clickedAt, clicks: [] };
    if (clickedAt !== undefined && clickedAt !== own.clicked) own.clicks.push(Math.round(clickedAt) - goOf(duel));
    own.clicked = clickedAt;
    const left = duelUntil(duel) - now;
    const ending = duel.endsAt === null ? null : { winner: duel.winner === null ? null : duel.slots.indexOf(duel.winner), age: Math.max(0, shownFor - left), stars: duel.stars };
    const bout = seenBy(duel, you, now);
    context.save();
    context.globalAlpha = 0.55 * ease((now - duel.at) / 260) * clamp(1 + left / leavesFor, 0, 1);
    context.fillStyle = "#000000";
    context.fillRect(-gap, -gap, boardWidth + gap * 2, boardHeight + gap * 2);
    context.globalAlpha = 1;
    context.translate(0, 1000 * (bounceIn((now - duel.at) / 440) - 1 - clamp((-left - staysFor) / leavesFor, 0, 1) ** 2));
    const time = now - goOf(duel);
    const outline = () => context.roundRect(card.x, card.y, card.width, card.height, card.radius);
    drawShadowOf(context, depths.panel, outline);
    context.save();
    context.beginPath();
    outline();
    context.clip();
    if (!drawStage(context, duel.kind, now)) drawLayer(context, "duel", duel.kind, kind.paint);
    const [lateLeft, lateRight] = duel.slots.map((slot) => (slot === you ? 0 : lead));
    const spots = kind.draw(context, { bout, slots: duel.slots, time, times: [time - lateLeft, time - lateRight], ending });
    context.restore();
    context.lineWidth = 8;
    for (const [tone, down] of [["#9aa0b4", 7], ["#ffffff", 0]] as const) {
        context.strokeStyle = tone;
        frame(context, card.x, card.y + down, card.width, card.height, card.radius);
    }
    for (const side of sides) drawPlate(context, duel.slots[side] === you ? named(you, "You") : nameOf(duel.slots[side]), ...(kind.names?.[side] ?? ([middle + wayOf(side) * (card.width / 2 - 130), card.y + card.height - 38] as const)));
    context.globalAlpha = ease(Math.abs(time) / fadeFor) * (1 - ease((ending?.age ?? 0) / fadeFor));
    if (time < 0) {
        const width = Math.max(textWidth(context, kind.title, sizes.display, 700), textWidth(context, kind.line, sizes.body, 500)) + padding * 4;
        drawBoxes(context, [{ x: middle - width / 2, y: card.y + 34, width, height: 156, radius: radii.panel }]);
        drawText(context, kind.title, middle, card.y + 86, { size: sizes.display, weight: 700, align: "center" });
        drawText(context, kind.line, middle, card.y + 154, { size: sizes.body, weight: 500, align: "center" });
    } else if (!ending || ending.age < fadeFor) drawPlate(context, kind.line, middle, card.y + 44, sizes.body);
    context.globalAlpha = 1;
    context.save();
    context.translate(middle * 0.3, (kind.countAt ?? boardHeight / 2) - boardHeight * 0.35);
    context.scale(0.7, 0.7);
    if (!ending) drawCountdown(context, (-time * 1000) / countEvery);
    context.restore();
    if (ending) {
        if (duel.winner !== null && ending.winner !== null) {
            drawConfetti(context, [lookOf(duel.winner).colour, colours.warning, "#ffffff"], Math.max(0, ending.age - 100));
            drawStars(context, duel.stars, spots[1 - ending.winner], spots[ending.winner], ending.age - 150, kind.pot);
        }
        const won = duel.stars ? ` ${countText(duel.stars, "Star")}` : "";
        const text = duel.winner === null ? "It is a Draw" : duel.winner === you ? `${named(you, "You")} Win${won}` : `${nameOf(duel.winner)} Wins${won}`;
        drawStamp(context, text, middle, card.y + 110, ending.age, sizes.display);
    }
    context.restore();
};

let practice: { key: string; duel: Duel; now: number } | null = null;
const practised = new Set<string>();
const practiceStep = 310;

export const rehearseDuel = (context: Paint, kind: DuelKind, pairs: readonly [number, number][], nameOf: (slot: number) => string, you: number | undefined): void => {
    const keyOf = (pair: readonly number[]) => `${kind} ${pair.join(" ")} ${context.canvas.width}`;
    if (practice && practice.duel.kind !== kind) practised.clear();
    if (pairs.length === 1 && practice?.key !== keyOf(pairs[0])) practised.delete(keyOf(pairs[0]));
    const slots = pairs.find((pair) => !practised.has(keyOf(pair)));
    if (!slots) return;
    const key = keyOf(slots);
    if (practice?.key !== key) practice = { key, duel: { ...newDuel(kind, slots, seeded(7), 0, []), stars: duelStars }, now: 0 };
    const { duel } = practice;
    do {
        const { now } = practice;
        if (now >= duelGone(duel)) return void practised.add(key);
        const over = overLayer.draw;
        overLayer.draw = null;
        drawLayer(context, "duelMap", "", () => {}, null);
        drawDuel(context, duel, nameOf, { you, now });
        Object.assign(overLayer, { first: true, draw: over });
        for (; practice.now < now + practiceStep; practice.now += tickFor) {
            for (const slot of slots) if (wants(duel, slot, practice.now)) clickDuel(duel, slot, practice.now);
            tickDuel(duel, slots.map((slot) => ({ slot, away: false, gone: false })), practice.now, []);
        }
        if (duel.endsAt !== null) duel.winner = duel.winner === slots[0] ? slots[1] : duel.winner === null ? slots[0] : null;
    } while (isFinding());
};

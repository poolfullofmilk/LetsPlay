import type { BotMove, Effect } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { drawMarkers } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import { block, cloud, disc, fadeDown, line } from "../Scenery.ts";
import { alphas, boardWidth, colours, countText, depths, drawBoxes, drawPlate, ease, fadeFor, fitText, named, radii, shownFor, sizes, strokes } from "../Theme.ts";
import { drawBurst, drawRays } from "../Toon.ts";

export interface Duel {
    slots: [number, number];
    seed: number;
    at: number;
    hits: { [slot: number]: { [pass: number]: boolean } };
    judged: number;
    lead: number;
    winner: number | null;
    stars: number;
    endsAt: number | null;
}

export const duelStars = 3;
const duelReady = 2600;
const duelShown = 2400;
const clickGrace = 150;
const pushesToWin = 3;
const passLengths = [1350, 1300, 1240, 1180, 1120, 1060, 1000, 940, 880];
export const passes = passLengths.length;

const startOf = (duel: Duel, pass: number) => duel.at + duelReady + passLengths.slice(0, pass).reduce((sum, length) => sum + length, 0);
const zoneOf = (duel: Duel, pass: number) => ({ middle: between(seeded(duel.seed + pass * 31), 0.2, 0.8), half: 0.1 - pass * 0.005 });
const passAt = (duel: Duel, now: number) => passLengths.findIndex((_, pass) => now >= startOf(duel, pass) && now < startOf(duel, pass + 1));
const needleAt = (duel: Duel, pass: number, now: number) => {
    const share = (now - startOf(duel, pass)) / passLengths[pass];
    return pass % 2 ? 1 - share : share;
};

export const newDuel = (slots: [number, number], seed: number, now: number): Duel => ({ slots, seed, at: Math.round(now), hits: { [slots[0]]: {}, [slots[1]]: {} }, judged: 0, lead: 0, winner: null, stars: 0, endsAt: null });

export const duelUntil = (duel: Duel): number => duel.endsAt ?? startOf(duel, passes) + clickGrace;

export const clickDuel = (duel: Duel, slot: number, seenAt: number, effects: Effect[]): void => {
    const pass = passAt(duel, seenAt);
    if (duel.endsAt !== null || pass < duel.judged || duel.hits[slot]?.[pass] !== undefined) return;
    const { middle, half } = zoneOf(duel, pass);
    const hit = Math.abs(needleAt(duel, pass, seenAt) - middle) <= half;
    duel.hits[slot][pass] = hit;
    effects.push({ kind: "sound", name: hit ? "perfect" : "miss", slot });
};

export const tickDuel = (duel: Duel, now: number, effects: Effect[]): boolean => {
    while (duel.endsAt === null && now >= startOf(duel, duel.judged + 1) + clickGrace) {
        const [one, other] = duel.slots.map((slot) => Number(duel.hits[slot][duel.judged] ?? false));
        duel.lead += one - other;
        duel.judged += 1;
        if (one || other) effects.push({ kind: "sound", name: one && other ? "bump" : "hit" });
        if (Math.abs(duel.lead) < pushesToWin && duel.judged < passes) continue;
        duel.winner = duel.lead ? duel.slots[duel.lead > 0 ? 0 : 1] : null;
        duel.endsAt = Math.round(now) + duelShown;
        effects.push({ kind: "sound", name: duel.winner === null ? "finish" : "splash" });
        return true;
    }
    return false;
};

export const botDuel = (duel: Duel, slot: number, now: number, luck: (key: string) => number): BotMove | null => {
    const pass = passAt(duel, now);
    if (pass < 0 || duel.hits[slot][pass] !== undefined) return null;
    const aim = zoneOf(duel, pass).middle + (luck(`duel ${pass}`) - 0.5) * 0.34;
    const at = startOf(duel, pass) + (pass % 2 ? 1 - aim : aim) * passLengths[pass];
    return now >= at ? { click: true } : null;
};

const card = { x: boardWidth / 2 - 520, y: 290, width: 1040, height: 540 };
const gauge = { x: boardWidth / 2 - 360, y: 484, width: 720, height: 34 };
const plank = { y: 702, half: 330 };
const sea = card.y + card.height - 92;
const stepWide = 82;

const drawSea = (context: CanvasRenderingContext2D, now: number, front: boolean) => {
    for (const [row, colour] of ["#1f86c7", "#1a75b3", "#15649c"].entries()) {
        if (front === !row) continue;
        for (let wave = -1; wave < 13; wave++) disc(context, colour, card.x + wave * 96 + ((now / (24 + row * 7)) % 96), sea + row * 26 + 14, 66, 22);
        block(context, colour, card.x, sea + row * 26 + 16, card.width, 90, 0);
    }
};

export const drawDuel = (context: CanvasRenderingContext2D, duel: Duel, nameOf: (slot: number) => string, you: number | undefined, now: number): void => {
    const age = now - duel.at;
    const pass = passAt(duel, now);
    const before = duel.judged ? duel.lead - duel.slots.reduce((sum, slot, side) => sum + Number(duel.hits[slot][duel.judged - 1] ?? false) * (side ? -1 : 1), 0) : 0;
    const pushed = shownFor("duel", duel.judged, now);
    const lead = before + (duel.lead - before) * ease(pushed / 320);
    context.save();
    context.globalAlpha = ease(Math.min(1, age / fadeFor, (duelUntil(duel) - now + fadeFor) / fadeFor));
    drawBoxes(context, [{ x: card.x - strokes.bold, y: card.y - strokes.bold, width: card.width + strokes.bold * 2, height: card.height + strokes.bold * 2, radius: radii.panel + strokes.bold }], { fill: "#8a5a30", depth: depths.panel });
    context.beginPath();
    context.roundRect(card.x, card.y, card.width, card.height, radii.panel);
    context.clip();
    context.fillStyle = fadeDown(context, card.y, card.y + card.height, "#2f9fe0", "#a8e4fb");
    context.fillRect(card.x, card.y, card.width, card.height);
    context.globalAlpha *= alphas.tint;
    drawRays(context, card.x + 110, card.y + 70, "#fff2b0", now);
    context.globalAlpha /= alphas.tint;
    disc(context, "#ffd84a", card.x + 110, card.y + 70, 40);
    for (const [along, up, size, pace] of [[250, 76, 1, 60], [690, 130, 0.8, 45], [980, 60, 1.1, 75]]) cloud(context, "rgba(255, 255, 255, 0.9)", card.x - 100 + ((along + now / pace) % (card.width + 200)), card.y + up, size * 0.8);
    drawSea(context, now, false);
    for (const side of [-1, 1]) {
        block(context, "#6d4526", boardWidth / 2 + side * 250 - 16, plank.y + 10, 32, 170, 8);
        block(context, "#8a5a30", boardWidth / 2 + side * 250 - 16, plank.y + 10, 12, 170, 6);
    }
    block(context, "#7a4f2b", boardWidth / 2 - plank.half, plank.y + 8, plank.half * 2, 24, 12);
    block(context, "#c08a52", boardWidth / 2 - plank.half, plank.y, plank.half * 2, 22, 11);
    for (let board = 1; board < 11; board++) line(context, "#9c6a3a", 3, [[boardWidth / 2 - plank.half + board * 60, plank.y + 4], [boardWidth / 2 - plank.half + board * 60, plank.y + 18]]);
    const middle = boardWidth / 2 + lead * stepWide;
    duel.slots.forEach((slot, side) => {
        const lost = duel.winner !== null && duel.winner !== slot;
        const fall = lost ? clamp(pushed - 260, 0, 1400) : 0;
        const x = middle + (side ? 62 : -62) + (lost ? (side ? 1 : -1) * Math.min(150, fall * 0.4) : 0);
        const y = plank.y - 36 - Math.abs(Math.sin(now / 190 + side)) * 6 + (fall * fall) / 3600;
        if (y < sea + 20) drawMarkers(context, [{ slot, x, y, size: 36 }]);
        else drawBurst(context, x, sea + 4, 150, "#ffffff", (fall - 560) / 800, 14);
        drawPlate(context, slot === you ? named(slot, "You") : fitText(context, nameOf(slot), 260, sizes.title, 700), boardWidth / 2 + (side ? 300 : -300), 440, sizes.title);
    });
    drawSea(context, now, true);
    if (duel.judged) drawBurst(context, middle, plank.y - 40, 110, colours.warning, pushed / 420);
    const won = duel.winner === null ? "It Is a Draw" : `${duel.winner === you ? "You Win" : `${fitText(context, nameOf(duel.winner), 360, sizes.heading, 700)} Wins`} ${countText(duel.stars, "Star")}`;
    drawPlate(context, duel.endsAt === null ? "Duel" : won, boardWidth / 2, 360, sizes.heading);
    if (duel.endsAt === null) {
        block(context, "#0f2233", gauge.x - 9, gauge.y - 9, gauge.width + 18, gauge.height + 18, radii.pill);
        const shown = pass < 0 ? 0 : pass;
        const { middle: zone, half } = zoneOf(duel, shown);
        block(context, "#22c98a", gauge.x + (zone - half) * gauge.width, gauge.y, half * 2 * gauge.width, gauge.height, radii.inner);
        if (pass >= 0) block(context, "#ffffff", gauge.x + needleAt(duel, pass, now) * gauge.width - 6, gauge.y - 16, 12, gauge.height + 32, 6);
        duel.slots.forEach((slot, side) => {
            const hit = duel.hits[slot][shown];
            if (hit !== undefined) drawPlate(context, hit ? "Hit" : "Miss", boardWidth / 2 + (side ? 300 : -300), gauge.y + 78, sizes.body, hit ? colours.goodTonal : colours.dangerTonal);
        });
        if (pass < 0) drawPlate(context, "Click when the needle is in the green", boardWidth / 2, gauge.y + 78, sizes.body);
    }
    context.restore();
};

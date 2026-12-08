import type { MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { drawMarker, lookOf } from "../Players.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, depths, drawPop, drawShadowOf, drawShield, drawZone, ease, fadeFor, gap, hudHeight, markers, popFor, ringGap, strokes } from "../Theme.ts";

// One Gem In Play, Loose Or Carried, Shown From born
export interface Gem extends Point {
    born: number;
    carrier: number | null;

    // When The Carrier Took It, Safe From Theft Half A Second After
    since: number;
}

// A Delivery, Rising As +1 In The Carrier's Colour
export interface Delivery extends Point {
    slot: number;
    at: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface GemHeistGame extends MiniGameState {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };
    gem: Gem | null;
    respawnAt: number;
    points: BySlot;
    steals: BySlot;
    deliveries: Delivery[];
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };
}

export interface GemHeistView {
    endsAt: number;
    starts: { [slot: number]: Point };
    gem: Gem | null;
    points: BySlot;
    deliveries: Delivery[];
}

export const length = 45000;
export const padRadius = 70;
// The Lowest Pad Keeps Clear Of The Score Pills, At 8 And 10 Players It Sat Under Them
export const lowestPad = boardHeight - hudHeight - gap - padRadius;
export const gemRadius = 22;
export const carrySpeed = 700;
export const respawnAfter = 1000;
// Half A Second: At 1 S Every Carrier Got Home Unharmed, The Victim's Stun Covers A Steal Back
export const protectFor = 500;

// Announced Ahead So Pages Show It With The Host
export const spawnLead = 150;

// New Gems Land In The Middle, Clear Of Every Pad
export const middle = { x: boardWidth / 2, y: boardHeight / 2, width: 420, height: 240 };
const spotTries = 6;

// The Gem Rides Above Its Carrier, Clear Of The Way It Heads
const carryAbove = 52;

export const stealsText = (count: number) => (count === 1 ? "1 Steal" : `${count} Steals`);

export const inMiddle = (point: Point) => ((point.x - middle.x) / middle.width) ** 2 + ((point.y - middle.y) / middle.height) ** 2 <= 1;

// The Best Of 6 Spots In The Middle, Farthest From The Runners
const spawn = (game: GemHeistGame, positions: Positions, born: number) => {
    const runners = game.slots.flatMap((slot) => positions[slot] ?? []);
    let best = { x: middle.x, y: middle.y };
    let bestRoom = -1;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        // Even Over The Ellipse's Area
        const angle = game.random() * Math.PI * 2;
        const reach = Math.sqrt(game.random());
        const spot = { x: middle.x + Math.trunc(Math.cos(angle) * reach * middle.width), y: middle.y + Math.trunc(Math.sin(angle) * reach * middle.height) };
        const room = Math.min(Infinity, ...runners.map((runner) => Math.hypot(runner.x - spot.x, runner.y - spot.y)));
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    game.gem = { ...best, born, carrier: null, since: born };
};

// The Nearest Runner Touching The Loose Gem, Or Nobody
const takerOf = (game: GemHeistGame, gem: Gem, positions: Positions) => {
    let taker: number | null = null;
    let nearest = runnerRadius + gemRadius;
    for (const slot of game.slots) {
        const position = positions[slot];
        const distance = position ? Math.hypot(position.x - gem.x, position.y - gem.y) : Infinity;
        if (distance < nearest) {
            taker = slot;
            nearest = distance;
        }
    }
    return taker;
};

const carry = (gem: Gem, slot: number, now: number) => Object.assign(gem, { carrier: slot, since: now });

// A Faceted Gem In Gold, Over An Even Shadow
const traceGem = (context: CanvasRenderingContext2D, x: number, y: number) => {
    const reach = gemRadius;
    context.moveTo(x - reach, y - reach * 0.25);
    context.lineTo(x - reach * 0.55, y - reach * 0.75);
    context.lineTo(x + reach * 0.55, y - reach * 0.75);
    context.lineTo(x + reach, y - reach * 0.25);
    context.lineTo(x, y + reach);
    context.closePath();
};

const drawGem = (context: CanvasRenderingContext2D, x: number, y: number) => {
    const reach = gemRadius;
    drawShadowOf(context, depths.slight, () => traceGem(context, x, y));
    context.beginPath();
    traceGem(context, x, y);
    context.fillStyle = colours.warning;
    context.fill();
    // Facets: The Table, Then Lines Down To The Point
    context.beginPath();
    context.moveTo(x - reach, y - reach * 0.25);
    context.lineTo(x + reach, y - reach * 0.25);
    for (const side of [-1, 1]) {
        context.moveTo(x + side * reach * 0.55, y - reach * 0.75);
        context.lineTo(x + side * reach * 0.3, y - reach * 0.25);
        context.lineTo(x, y + reach);
    }
    context.lineWidth = strokes.hair;
    context.strokeStyle = colours.hover;
    context.stroke();
    context.beginPath();
    context.arc(x - reach * 0.45, y - reach * 0.48, 3, 0, Math.PI * 2);
    context.fillStyle = colours.text;
    context.fill();
};

export default {
    id: "gemHeist",
    title: "Gem Heist",
    rule: "Carry the gem to your pad, right click dashes to steal it",
    blurb: "Carry the gem home, steal it back",

    // The First Gem Waits In The Middle, Shown At Go
    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        endsAt: goAt + length,
        starts: Object.fromEntries(Object.entries(spots).map(([slot, spot]) => [slot, { x: spot.x, y: Math.min(spot.y, lowestPad) }])),
        gem: { x: middle.x, y: middle.y, born: goAt, carrier: null, since: goAt },
        respawnAt: Infinity,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        steals: Object.fromEntries(slots.map((slot) => [slot, 0])),
        deliveries: [],
        knocked: {},
        pauses: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        // A Second After A Delivery, Announced Ahead, Never After The End
        if (!game.gem && now >= game.respawnAt - spawnLead) {
            const born = Math.round(Math.max(game.respawnAt, now));
            game.respawnAt = Infinity;
            if (born < game.endsAt) spawn(game, positions, born);
        }
        const gem = game.gem;
        // A Carrier Gone Or Away Drops It Where They Last Were
        if (gem?.carrier != null && (!game.slots.includes(gem.carrier) || game.away?.has(gem.carrier) || !positions[gem.carrier])) gem.carrier = null;
        // A Dash Into The Carrier Steals It, Once They Held It Half A Second
        for (const { by, victim } of bump(game.slots, positions, game.pauses, now, effects)) {
            game.knocked[victim] = now + shoveStun;
            if (gem?.carrier !== victim || now < gem.since + protectFor) continue;
            carry(gem, by, now);
            game.steals[by] += 1;
            effects.push({ kind: "sound", name: "hit", slot: by }, { kind: "sound", name: "drop", slot: victim });
        }
        if (gem && gem.carrier === null && now >= gem.born) {
            const taker = takerOf(game, gem, positions);
            if (taker !== null) {
                carry(gem, taker, now);
                effects.push({ kind: "sound", name: "coin", slot: taker });
            }
        }
        if (gem?.carrier != null) {
            const at = positions[gem.carrier]!;
            Object.assign(gem, { x: Math.round(at.x), y: Math.round(at.y) });
            // Home: The Carrier's Centre Inside Their Own Pad
            const pad = game.starts[gem.carrier];
            if (pad && Math.hypot(at.x - pad.x, at.y - pad.y) <= padRadius) {
                game.points[gem.carrier] += 1;
                game.deliveries.push({ slot: gem.carrier, x: pad.x, y: pad.y, at: Math.round(now) });
                effects.push({ kind: "sound", name: "bank" });
                game.gem = null;
                game.respawnAt = now + respawnAfter;
            }
        }
        if (game.deliveries.length) game.deliveries = game.deliveries.filter((delivery) => now < delivery.at + popFor);
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        gem: game.gem && { ...game.gem },
        points: game.points,
        deliveries: game.deliveries,
    }),

    // Stars Circle A Rival Knocked Off Balance By A Dash
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    // The Carrier Alone Runs Slower, The Host Checks The Same
    control: (view, slot) => (view.gem?.carrier === slot ? { mode: "run", at: view.starts[slot], speed: carrySpeed } : { mode: "run", at: view.starts[slot] }),

    draw: (context, view, page) => {
        // Every Pad A Zone In Its Player's Colour, Their Shape Faint Inside
        for (const [key, pad] of Object.entries(view.starts)) {
            const slot = Number(key);
            const { colour } = lookOf(slot);
            drawZone(context, pad.x, pad.y, padRadius, colour, alpha(colour, alphas.tint));
            drawMarker(context, slot, pad.x, pad.y, markers.card, alphas.faded);
        }
        const gem = view.gem;
        if (gem && page.now >= gem.born) {
            const carrier = gem.carrier === null ? null : page.positions?.[gem.carrier];
            if (gem.carrier === null || !carrier) {
                context.globalAlpha = ease((page.now - gem.born) / fadeFor);
                drawGem(context, gem.x, gem.y);
            } else {
                // A Fresh Carrier's Shield, Fading Out
                const safe = gem.since + protectFor - page.now;
                if (safe > 0) {
                    context.globalAlpha = Math.min(ease((page.now - gem.since) / fadeFor), ease(safe / fadeFor));
                    drawShield(context, carrier.x, carrier.y, runnerRadius + ringGap);
                    context.globalAlpha = 1;
                }
                drawGem(context, carrier.x, carrier.y - carryAbove);
            }
            context.globalAlpha = 1;
        }
        // Deliveries Rise As +1 In The Carrier's Colour
        for (const delivery of view.deliveries) drawPop(context, "+1", delivery.x, delivery.y - padRadius, page.now - delivery.at, lookOf(delivery.slot).colour);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    award: (game) => ({
        title: "Master Thief",
        lowest: false,
        entries: game.slots.filter((slot) => game.steals[slot] > 0).map((slot) => ({ slot, value: game.steals[slot], text: stealsText(game.steals[slot]) })),
    }),
} satisfies MiniGame<GemHeistGame, GemHeistView>;

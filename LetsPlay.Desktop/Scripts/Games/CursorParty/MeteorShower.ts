import type { Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { between, pick } from "../Random.ts";
import { runnerRadius } from "../Runner.ts";
import { alphas, boardHeight, boardWidth, colours, countText, drawPop, drawShield, ease, fadeFor, gap, hudHeight, ringGap, strokes } from "../Theme.ts";

// Impact Radius And Warning Of Each Kind
export const kinds = {
    normal: { radius: 90, warning: 950 },
    big: { radius: 150, warning: 1300 },
};

// Lands When Every Page Expects, Judged Runner By Runner
export interface Meteor extends Point {
    id: number;
    radius: number;
    shows: number;
    lands: number;
    judged: number[];
    done?: boolean;
}

export type MeteorView = Pick<Meteor, "x" | "y" | "radius" | "shows" | "lands">;

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface MeteorShowerGame extends MiniGameState {
    endsAt: number;
    random: Random;
    goAt: number;
    starts: { [slot: number]: Point };
    nextAt: number;
    nextId: number;
    meteors: Meteor[];
    hits: BySlot;

    // Each Runner's Last Hit, Stunned And Then Safe
    struck: { [slot: number]: number | undefined };

    // Away At Some Moment, So Never Untouchable
    wasAway: { [slot: number]: boolean | undefined };
}

export interface MeteorShowerView {
    endsAt: number;
    starts: { [slot: number]: Point };

    // Keyed By Id, So A Patch Carries New Ones
    meteors: { [id: string]: MeteorView };
    hits: BySlot;
    struck: { [slot: number]: number | undefined };
}

export const length = 45000;
export const bigShare = 0.2;

// The Share Aimed At A Present Runner, The Rest At Open Spots
export const aimShare = 0.6;

// Meteors A Second From Go To The End, 2 Players
export const rates: [number, number] = [1.5, 3.8];

// Each Player Over 2 Adds A Twelfth
export const perPlayer = 1 / 12;
export const stunFor = 800;
export const safeFor = 1500;

// Announced Ahead So Pages Show Them With The Host
export const spawnLead = 150;

// The Longest A Runner's Lag Holds Back Their Judging
export const judgeWindow = 100;
const spotTries = 6;
const impactFor = 400;
const fallFor = 300;

// Rocks Come In From The Upper Right
const fall = { x: 240, y: -360 };

// Runners Stay Above The Score Pills, Nobody Hides Under Them
const walls = [{ x: 0, y: boardHeight - hudHeight, width: boardWidth, height: hudHeight }];

// Ramps Up Over The Game, Busier With More Players
export const rateAt = (game: Pick<MeteorShowerGame, "goAt">, time: number, present: number) => {
    const played = Math.min(Math.max((time - game.goAt) / length, 0), 1);
    return (rates[0] + (rates[1] - rates[0]) * played) * (1 + (present - 2) * perPlayer);
};

// Stunned First, Then Safe Until This Moment
export const safeUntil = (struck: number | undefined) => (struck ?? -Infinity) + stunFor + safeFor;


// The Whole Circle Between Top Bar And Score Pills
const inBand = (point: Point, radius: number): Point => ({
    x: Math.round(Math.min(Math.max(point.x, radius), boardWidth - radius)),
    y: Math.round(Math.min(Math.max(point.y, hudHeight + radius), boardHeight - hudHeight - radius)),
});

// The Best Of 6 Spots, Farthest From Meteors Still Falling
const openSpot = (game: MeteorShowerGame, radius: number, now: number) => {
    const falling = game.meteors.filter((meteor) => meteor.lands > now);
    let best = { x: boardWidth / 2, y: boardHeight / 2 };
    let bestRoom = -1;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        const spot = { x: between(game.random, radius, boardWidth - radius), y: between(game.random, hudHeight + radius, boardHeight - hudHeight - radius) };
        const room = Math.min(Infinity, ...falling.map((meteor) => Math.hypot(meteor.x - spot.x, meteor.y - spot.y)));
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    return best;
};

// Most Aim At A Runner, The Rest At An Open Spot
const spawn = (game: MeteorShowerGame, now: number, positions: Positions) => {
    const { radius, warning } = kinds[game.random() < bigShare ? "big" : "normal"];
    const shows = Math.round(now) + spawnLead;
    const lands = shows + warning;
    if (lands + judgeWindow > game.endsAt) return;
    const runners = game.slots.flatMap((slot) => positions[slot] ?? []);
    const aimed = game.random() < aimShare && runners.length > 0;
    const spot = aimed ? pick(game.random, runners) : openSpot(game, radius, now);
    game.meteors.push({ id: game.nextId++, ...inBand(spot, radius), radius, shows, lands, judged: [] });
};

// A Report From Impact Arrives Their Lag Beyond The Host's
const delayOf = (lags: Lags, slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), judgeWindow);

const strike = (game: MeteorShowerGame, slot: number, now: number, effects: Effect[]) => {
    const at = Math.round(now);
    game.hits[slot] += 1;
    game.struck[slot] = at;
    effects.push({ kind: "stun", slot, until: at + stunFor }, { kind: "sound", name: "boom", slot });
};

const circle = (context: CanvasRenderingContext2D, x: number, y: number, radius: number) => {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
};

export default {
    id: "meteorShower",
    title: "Meteor Shower",
    rule: "Dodge the meteors, a hit stuns you, fewest hits wins",
    blurb: "Dodge falling meteors",
    track: "chase",
    mouse: "run",

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        nextAt: goAt,
        nextId: 0,
        meteors: [],
        hits: Object.fromEntries(slots.map((slot) => [slot, 0])),
        struck: {},
        wasAway: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const slot of game.away ?? []) game.wasAway[slot] = true;
        // Away Players Add No Meteors
        const present = game.slots.filter((slot) => !game.away?.has(slot)).length;
        while (game.nextAt <= now) {
            spawn(game, now, positions);
            game.nextAt += (1000 / rateAt(game, game.nextAt, present)) * between(game.random, 0.5, 1.5);
        }
        // Inside An Impact Is A Hit, Unless Still Safe
        for (const meteor of game.meteors) {
            if (meteor.done || now < meteor.lands) continue;
            for (const slot of game.slots) {
                const position = positions[slot];
                if (!position || meteor.judged.includes(slot) || now < meteor.lands + delayOf(lags, slot)) continue;
                meteor.judged.push(slot);
                if (now >= safeUntil(game.struck[slot]) && Math.hypot(position.x - meteor.x, position.y - meteor.y) < meteor.radius + runnerRadius) strike(game, slot, now, effects);
            }
            meteor.done = now >= meteor.lands + judgeWindow;
        }
        game.meteors = game.meteors.filter((meteor) => now < meteor.lands + impactFor);
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        meteors: Object.fromEntries(game.meteors.map(({ id, x, y, radius, shows, lands }) => [id, { x, y, radius, shows, lands }])),
        hits: game.hits,
        struck: game.struck,
    }),

    // Stars Circle A Runner Stunned By A Hit
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.struck[slot] ?? -Infinity) + stunFor).map((slot) => [slot, { stunned: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls }),

    draw: (context, view, page) => {
        const now = page.now;
        const meteors = Object.values(view.meteors);
        // Warning Shadows Fill Their Circle As The Meteor Lands
        for (const meteor of meteors) {
            if (now < meteor.shows || now >= meteor.lands) continue;
            context.globalAlpha = ease((now - meteor.shows) / fadeFor);
            circle(context, meteor.x, meteor.y, meteor.radius);
            context.fillStyle = colours.dangerTonal;
            context.fill();
            context.lineWidth = strokes.thin;
            context.strokeStyle = colours.danger;
            context.stroke();
            circle(context, meteor.x, meteor.y, (meteor.radius * (now - meteor.shows)) / (meteor.lands - meteor.shows));
            context.fill();
        }
        // Each Impact Flashes Amber, Spreading As It Fades
        for (const meteor of meteors) {
            const share = (now - meteor.lands) / impactFor;
            if (share < 0 || share >= 1) continue;
            context.globalAlpha = (1 - ease(share)) * 0.5;
            circle(context, meteor.x, meteor.y, meteor.radius * (1 + ease(share) * 0.15));
            context.fillStyle = colours.warning;
            context.fill();
        }
        // Rocks Fall In Over The Last 300 Ms, Trailing Fire
        for (const meteor of meteors) {
            const left = meteor.lands - now;
            if (left <= 0 || left > fallFor) continue;
            const x = meteor.x + (fall.x * left) / fallFor;
            const y = meteor.y + (fall.y * left) / fallFor;
            const size = meteor.radius * 0.16;
            const fade = ease((fallFor - left) / fadeFor);
            context.globalAlpha = fade * alphas.faded;
            context.beginPath();
            context.moveTo(x, y);
            context.lineTo(x + fall.x * 0.25, y + fall.y * 0.25);
            context.lineWidth = size;
            context.lineCap = "round";
            context.strokeStyle = colours.warning;
            context.stroke();
            context.globalAlpha = fade;
            circle(context, x, y, size);
            context.fillStyle = colours.warning;
            context.fill();
        }
        // A Light Blue Shield While A Hit Runner Is Safe
        for (const [key, struck] of Object.entries(view.struck)) {
            const position = page.positions?.[Number(key)];
            if (struck === undefined || !position || now < struck || now >= safeUntil(struck)) continue;
            context.globalAlpha = Math.min(ease((now - struck) / fadeFor), ease((safeUntil(struck) - now) / fadeFor));
            drawShield(context, position.x, position.y, runnerRadius + ringGap);
        }
        context.globalAlpha = 1;
        // Your Own Hit Says So, Rising Red Above Your Runner
        const yours = page.you === undefined ? undefined : view.struck[page.you];
        const spot = page.you === undefined ? undefined : page.positions?.[page.you];
        if (yours !== undefined && spot) drawPop(context, "Hit", spot.x, spot.y - runnerRadius - gap, now - yours, colours.danger);
    },

    scoreOf: (view, slot) => countText(view.hits[slot] ?? 0, "Hit"),

    done: (game, now) => now >= game.endsAt,

    // Fewest Hits Ranks Highest
    standings: (game) => game.slots.map((slot) => ({ slot, score: -game.hits[slot] })),

    // Only For Those Who Played The Whole Game
    resultOf: (game, slot) => countText(game.hits[slot], "Hit"),

    award: (game) => ({
        title: "Untouchable",
        lines: ["The sky missed every time", "The meteors gave up"],
        lowest: true,
        entries: game.slots.filter((slot) => !game.wasAway[slot]).map((slot) => ({ slot, value: game.hits[slot], text: countText(game.hits[slot], "Hit") })),
    }),
} satisfies MiniGame<MeteorShowerGame, MeteorShowerView>;

import type { DrawPage, Effect, Lags, MiniGame, MiniGameState, Point, Position, Positions, Random, Rectangle } from "../Contract.ts";
import { drawMarker, drawShape, lookOf, trace } from "../Players.ts";
import { newSeed, pick, seeded, shuffle, whole } from "../Random.ts";
import { dashCooldown, dashMilliseconds, runnerRadius } from "../Runner.ts";
import { boardHeight, boardWidth, colours, countText, depths, drawBoxes, drawPop, drawProgressRing, drawRim, drawShadowOf, drawShadows, drawText, drawZone, ease, fadeFor, fitText, gap, hitFor, hitGrowth, hudHeight, popFor, radii, ringGap, shownFor, sizes, strokes, tagHeight, textWidth } from "../Theme.ts";

// The Look-Alikes: Every Bot's Walk Comes From The Seed
export interface Crowd {
    seed: number;
    count: number;
}

// One Straight Walk Between Two Stops, In Ms After Go
interface Leg {
    from: Point;
    to: Point;
    leaves: number;
    arrives: number;
}

// A Bot's Walk So Far, Its Stream Giving More
interface Walk {
    random: Random;
    pedestals: readonly Point[];
    first: Point;
    legs: Leg[];
}

// Points Won Or Lost, Rising Where It Happened
export interface Pop extends Point {
    slot: number;
    at: number;
    points: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface BlendInGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    crowd: Crowd;
    pedestals: Point[];
    starts: { [slot: number]: Point };

    // Each Lit Pedestal's Star, Shown From This Moment
    stars: { [pedestal: number]: number };

    // Stars Taken, Each Lighting Another Pedestal A Second Later
    relights: { at: number; from: number }[];
    points: BySlot;
    catches: BySlot;

    // A Dash That Touched Something Is Not Judged Again
    tackledUntil: SomeSlots;

    // When Each Player's Stun Began, And When Each State Ends
    struck: SomeSlots;
    stunned: SomeSlots;
    revealed: SomeSlots;
    immune: SomeSlots;
    pops: Pop[];
}

export interface BlendInView {
    endsAt: number;
    goAt: number;
    crowd: Crowd;

    // Fixed For The Game, So A Patch Carries Them Once
    pedestals: Point[];
    starts: { [slot: number]: Point };
    stars: { [pedestal: number]: number };
    points: BySlot;
    struck: SomeSlots;
    revealed: SomeSlots;
    pops: Pop[];
    away: number[];
}

export const length = 60000;

// The Room Every Walker Keeps To
export const room = { left: 80, right: 1840, top: 130, bottom: 980 };
export const walkSpeed = 220;

// 12 Bots Plus 3 A Player, 36 At Most
export const crowdBase = 12;
export const crowdEach = 3;
export const crowdMost = 36;

// A Bot Rests, Then Walks On, Mostly To A Pedestal
export const pauses: [number, number] = [400, 2600];
export const firstPause: [number, number] = [0, 2000];
export const pedestalShare = 0.6;
export const pedestalDrift = 30;

// 8 Pedestals, Well Inside The Room And Apart
export const pedestalCount = 8;
export const pedestalInset = 120;
export const pedestalGap = 260;
export const startGap = 120;

// 3 Stars At A Time, The Next A Second Later
export const starCount = 3;
export const starReach = 34;
export const relightAfter = 1000;

// Announced Ahead So Pages Show It With The Host
export const spawnLead = 150;

// A Dash Touching A Rival Catches, Touching A Bot Costs
export const tackleReach = runnerRadius * 2;
export const tacklePause = 550;
export const catchPoints = 2;
export const caughtStun = 1200;
export const caughtReveal = 2500;
export const immuneFor = 6000;
export const botCost = 1;
export const missStun = 1000;
export const missReveal = 3000;

// The Party Levels Runners This Far At Most
export const levelMost = 100;

// A Longer Path Was A Snap, Counted Where It Ends
const pathMost = 100;
const spotTries = 200;
const layoutTries = 20;
const walksMost = 400;
const starSize = 18;
const nameWidth = 240;

// Runners Reach The Room's Edges, As The Bots Do
const fence: Rectangle[] = [
    { x: 0, y: 0, width: boardWidth, height: room.top - runnerRadius },
    { x: 0, y: room.bottom + runnerRadius, width: boardWidth, height: boardHeight - room.bottom - runnerRadius },
    { x: 0, y: 0, width: room.left - runnerRadius, height: boardHeight },
    { x: room.right + runnerRadius, y: 0, width: boardWidth - room.right - runnerRadius, height: boardHeight },
];

// Never Stuck: Two Rows Of Four Always Fit
const grid: Point[] = [...Array(pedestalCount).keys()].map((index) => ({
    x: Math.round(room.left + pedestalInset + (((index % 4) + 0.5) * (room.right - room.left - pedestalInset * 2)) / 4),
    y: Math.round(room.top + pedestalInset + ((Math.floor(index / 4) + 0.5) * (room.bottom - room.top - pedestalInset * 2)) / 2),
}));

export const crowdOf = (players: number) => Math.min(crowdMost, crowdBase + crowdEach * players);

const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

// A Spot In The Room, This Far Inside It
const spotIn = (random: Random, inset: number): Point => ({ x: whole(random, room.left + inset, room.right - inset), y: whole(random, room.top + inset, room.bottom - inset) });

const clearanceOf = (spot: Point, others: readonly Point[]) => Math.min(Infinity, ...others.map((other) => apart(spot, other)));

// The First Clear Spot Of 200, Else The Clearest
const clearSpot = (random: Random, others: readonly Point[]): Point => {
    let best = spotIn(random, 0);
    let clearest = clearanceOf(best, others);
    for (let attempt = 1; attempt < spotTries && clearest < startGap; attempt++) {
        const spot = spotIn(random, 0);
        const clearance = clearanceOf(spot, others);
        if (clearance <= clearest) continue;
        best = spot;
        clearest = clearance;
    }
    return best;
};

// 8 Spots From The Seed, Checked To Keep Their Spacing
export const pedestalsOf = (random: Random): Point[] => {
    for (let layout = 0; layout < layoutTries; layout++) {
        const pedestals: Point[] = [];
        for (let attempt = 0; attempt < spotTries && pedestals.length < pedestalCount; attempt++) {
            const spot = spotIn(random, pedestalInset);
            if (pedestals.every((other) => apart(spot, other) >= pedestalGap)) pedestals.push(spot);
        }
        if (pedestals.length === pedestalCount) return pedestals;
    }
    return grid;
};

// Random Spots, Clear Of Every Pedestal And Each Other
export const startsOf = (slots: number[], random: Random, pedestals: readonly Point[]) => {
    const starts: { [slot: number]: Point } = {};
    for (const slot of slots) starts[slot] = clearSpot(random, [...pedestals, ...Object.values(starts)]);
    return starts;
};

const sameSpots = (first: readonly Point[], second: readonly Point[]) => first === second || (first.length === second.length && first.every((spot, place) => spot.x === second[place].x && spot.y === second[place].y));

// A Pure Memo: Each Bot's Legs, Built As Asked For
const walks = new Map<string, Walk>();

const walkOf = (crowd: Crowd, index: number, pedestals: readonly Point[]): Walk => {
    const key = `${crowd.seed} ${index}`;
    const known = walks.get(key);
    // Other Pedestals Under The Same Seed Mean Another Walk
    if (known && sameSpots(known.pedestals, pedestals)) return known;
    // Ponytail: Cleared Whole Past 400 Walks, Each Rebuilt On Demand
    if (walks.size > walksMost) walks.clear();
    const random = seeded(crowd.seed + index * 7919);
    const walk: Walk = { random, pedestals, first: clearSpot(random, pedestals), legs: [] };
    walks.set(key, walk);
    return walk;
};

// The Next Stop: Near A Pedestal Mostly, Else Anywhere
const stopOf = (walk: Walk): Point => {
    if (walk.random() >= pedestalShare) return spotIn(walk.random, 0);
    const pedestal = pick(walk.random, walk.pedestals);
    return { x: pedestal.x + whole(walk.random, -pedestalDrift, pedestalDrift), y: pedestal.y + whole(walk.random, -pedestalDrift, pedestalDrift) };
};

// One More Leg: A Pause, Then The Next Stop
const extend = (walk: Walk) => {
    const last = walk.legs.at(-1);
    const from = last?.to ?? walk.first;
    const leaves = last ? last.arrives + whole(walk.random, ...pauses) : whole(walk.random, ...firstPause);
    const to = stopOf(walk);
    walk.legs.push({ from, to, leaves, arrives: leaves + Math.ceil((apart(from, to) / walkSpeed) * 1000) });
};

// Bot Position At A Moment, Same On Host And Pages
export const botAt = (crowd: Crowd, index: number, now: number, goAt: number, pedestals: readonly Point[]): Point => {
    const walk = walkOf(crowd, index, pedestals);
    const played = Math.min(now - goAt, length);
    while ((walk.legs.at(-1)?.leaves ?? -Infinity) <= played) extend(walk);
    for (let place = walk.legs.length - 2; place >= 0; place--) {
        const leg = walk.legs[place];
        if (leg.leaves > played) continue;
        if (played >= leg.arrives) return leg.to;
        const share = (played - leg.leaves) / (leg.arrives - leg.leaves);
        return { x: leg.from.x + (leg.to.x - leg.from.x) * share, y: leg.from.y + (leg.to.y - leg.from.y) * share };
    }
    return walk.first;
};

export const botsAt = (crowd: Crowd, now: number, goAt: number, pedestals: readonly Point[]): Point[] => [...Array(crowd.count).keys()].map((index) => botAt(crowd, index, now, goAt, pedestals));

// Every Runner Comes As Old As The Slowest Friend's
const levelOf = (present: readonly number[], lags: Lags) => Math.max(0, ...present.map((slot) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), levelMost)));

// How Near A Dash's Path Since The Last Tick Comes
const reachOf = (dasher: Position, spot: Point) => {
    const from = dasher.from && apart(dasher, dasher.from) <= pathMost ? dasher.from : dasher;
    const alongX = dasher.x - from.x;
    const alongY = dasher.y - from.y;
    const span = alongX ** 2 + alongY ** 2;
    const share = span > 0 ? Math.min(1, Math.max(0, ((spot.x - from.x) * alongX + (spot.y - from.y) * alongY) / span)) : 1;
    return Math.hypot(spot.x - from.x - alongX * share, spot.y - from.y - alongY * share);
};

// A Second After A Star Is Taken Another Pedestal Lights
const relight = (game: BlendInGame, now: number) => {
    while (game.relights.length && now >= game.relights[0].at - spawnLead) {
        const { at, from } = game.relights.shift()!;
        const dark = [...game.pedestals.keys()].filter((index) => game.stars[index] === undefined && index !== from);
        const lit = Math.round(Math.max(at, now));
        if (lit < game.endsAt) game.stars[pick(game.random, dark)] = lit;
    }
};

// The Nearest Runner In Reach Takes A Lit Star
const takeStars = (game: BlendInGame, present: readonly number[], positions: Positions, now: number, effects: Effect[]) => {
    for (const [key, lit] of Object.entries(game.stars)) {
        if (now < lit) continue;
        const pedestal = game.pedestals[Number(key)];
        let taker: number | null = null;
        let nearest = Infinity;
        for (const slot of present) {
            const distance = apart(positions[slot]!, pedestal);
            if (distance > starReach || distance >= nearest) continue;
            taker = slot;
            nearest = distance;
        }
        if (taker === null) continue;
        delete game.stars[Number(key)];
        game.points[taker] += 1;
        game.relights.push({ at: Math.round(now) + relightAfter, from: Number(key) });
        game.pops.push({ slot: taker, x: pedestal.x, y: pedestal.y, at: Math.round(now), points: 1 });
        effects.push({ kind: "sound", name: "coin", slot: taker });
    }
};

// Stunned, And Shown As Themselves For A While
const strike = (game: BlendInGame, slot: number, at: number, stunFor: number, showFor: number, effects: Effect[]) => {
    const until = Math.max(game.stunned[slot] ?? 0, at + stunFor);
    game.struck[slot] = at;
    game.stunned[slot] = until;
    game.revealed[slot] = Math.max(game.revealed[slot] ?? 0, at + showFor);
    effects.push({ kind: "stun", slot, until });
};

// Each Dash Is Judged Once, Where It First Touches Something
const tackle = (game: BlendInGame, present: readonly number[], positions: Positions, lags: Lags, now: number, effects: Effect[]) => {
    const tackles: { by: number; rival: number | null }[] = [];
    let bots: Point[] | null = null;
    for (const by of present) {
        const dasher = positions[by]!;
        if (!dasher.dashing || now < (game.tackledUntil[by] ?? 0) || now < (game.stunned[by] ?? 0)) continue;
        // The Nearest Rival On The Path, Unless Immune
        let rival: number | null = null;
        let nearest = tackleReach;
        for (const other of present) {
            if (other === by || now < (game.immune[other] ?? 0)) continue;
            const distance = reachOf(dasher, positions[other]!);
            if (distance >= nearest) continue;
            rival = other;
            nearest = distance;
        }
        // Else A Bot, Where The Dasher's Own Page Had It
        if (rival === null) {
            bots ??= botsAt(game.crowd, now - levelOf(present, lags), game.goAt, game.pedestals);
            if (!bots.some((bot) => reachOf(dasher, bot) < tackleReach)) continue;
        }
        tackles.push({ by, rival });
    }
    // Judged As The Tick Found Them, Two Catch Each Other
    const at = Math.round(now);
    for (const { by, rival } of tackles) {
        game.tackledUntil[by] = at + tacklePause;
        if (rival === null) {
            const cost = Math.min(botCost, game.points[by]);
            game.points[by] -= cost;
            strike(game, by, at, missStun, missReveal, effects);
            if (cost) game.pops.push({ slot: by, x: Math.round(positions[by]!.x), y: Math.round(positions[by]!.y), at, points: -cost });
            effects.push({ kind: "sound", name: "miss", slot: by });
            continue;
        }
        game.points[by] += catchPoints;
        game.catches[by] += 1;
        strike(game, rival, at, caughtStun, caughtReveal, effects);
        game.immune[rival] = at + immuneFor;
        game.pops.push({ slot: by, x: Math.round(positions[rival]!.x), y: Math.round(positions[rival]!.y), at, points: catchPoints });
        effects.push({ kind: "sound", name: "hit", slot: by }, { kind: "sound", name: "bump", slot: rival });
    }
};

// How Far A Player Shows As Themselves
const revealOf = (view: BlendInView, slot: number, now: number) => {
    const since = view.struck[slot];
    const until = view.revealed[slot];
    return since === undefined || until === undefined ? 0 : Math.min(ease((now - since) / fadeFor), ease((until - now) / fadeFor));
};

// Players With A Walker To Draw: Placed And Not Away
const walking = (view: BlendInView, page: DrawPage) =>
    Object.keys(view.starts).flatMap((key) => {
        const position = page.positions?.[Number(key)];
        return position && !view.away.includes(Number(key)) ? [{ slot: Number(key), position }] : [];
    });

const disc = (context: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string) => {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = colour;
    context.fill();
};

// The Room's Faint Edge, Every Pedestal A Faint Ring
const drawFloor = (context: CanvasRenderingContext2D, view: BlendInView) => {
    context.lineWidth = strokes.hair;
    context.strokeStyle = colours.line;
    context.beginPath();
    context.roundRect(room.left - runnerRadius, room.top - runnerRadius, room.right - room.left + runnerRadius * 2, room.bottom - room.top + runnerRadius * 2, radii.panel);
    context.stroke();
    for (const pedestal of view.pedestals) drawZone(context, pedestal.x, pedestal.y, starReach, colours.lineStrong, colours.line, strokes.thin);
};

// A Lit Star Fades In, A Taken One Fades Out
const drawStars = (context: CanvasRenderingContext2D, view: BlendInView, now: number) => {
    const stars = [
        ...Object.entries(view.stars).map(([key, lit]) => ({ ...view.pedestals[Number(key)], alpha: ease((now - lit) / fadeFor) })),
        ...view.pops.filter((pop) => pop.points === 1).map((pop) => ({ x: pop.x, y: pop.y, alpha: 1 - ease((now - pop.at) / fadeFor) })),
    ];
    for (const star of stars) {
        if (star.alpha <= 0) continue;
        context.globalAlpha = star.alpha;
        drawShadowOf(context, depths.slight, () => trace(context, "star", star.x, star.y, starSize));
        drawShape(context, "star", star.x, star.y, starSize, colours.warning);
    }
    context.globalAlpha = 1;
};

// Every Walker One Grey Disc, Bots And Players Alike
const drawCrowd = (context: CanvasRenderingContext2D, view: BlendInView, page: DrawPage) => {
    const walkers = botsAt(view.crowd, page.now, view.goAt, view.pedestals).map((bot) => ({ x: bot.x, y: bot.y, alpha: 1 }));
    for (const { slot, position } of walking(view, page)) walkers.push({ x: position.x, y: position.y, alpha: 1 - revealOf(view, slot, page.now) });
    // Lower On The Board Draws Later, Whoever It Is
    walkers.sort((first, second) => first.y - second.y || first.x - second.x);
    drawShadows(
        context,
        walkers.map((walker) => ({ x: walker.x - runnerRadius, y: walker.y - runnerRadius, width: runnerRadius * 2, height: runnerRadius * 2, radius: runnerRadius })),
    );
    for (const walker of walkers) {
        if (walker.alpha <= 0) continue;
        context.globalAlpha = walker.alpha;
        // A Rim In The Floor's Colour Parts Overlapping Walkers
        disc(context, walker.x, walker.y, runnerRadius + strokes.hair, colours.surface);
        disc(context, walker.x, walker.y, runnerRadius, colours.textSoft);
    }
    context.globalAlpha = 1;
};

// A Caught Or Clumsy Player Shows Their Marker And Name
const drawRevealed = (context: CanvasRenderingContext2D, view: BlendInView, page: DrawPage) => {
    for (const { slot, position } of walking(view, page)) {
        const shown = revealOf(view, slot, page.now);
        if (shown <= 0) continue;
        // Every Hit Looks The Same: An Amber Ring Bursting Out
        const burst = ease((page.now - (view.struck[slot] ?? page.now)) / hitFor);
        if (burst < 1) {
            context.globalAlpha = 1 - burst;
            context.beginPath();
            context.arc(position.x, position.y, runnerRadius + ringGap + hitGrowth * burst, 0, Math.PI * 2);
            context.lineWidth = strokes.ring;
            context.strokeStyle = colours.warning;
            context.stroke();
        }
        context.globalAlpha = shown;
        drawMarker(context, slot, position.x, position.y, runnerRadius);
        const name = fitText(context, page.players?.find((player) => player.slot === slot)?.name ?? "", nameWidth, sizes.label, 500);
        if (!name) continue;
        // The Name Tag Above, Below Near The Top Bar
        const width = textWidth(context, name, sizes.label, 500) + gap * 2;
        const above = position.y - runnerRadius - ringGap - tagHeight;
        const box = { x: Math.min(Math.max(position.x - width / 2, gap), boardWidth - gap - width), y: above < hudHeight ? position.y + runnerRadius + ringGap : above, width, height: tagHeight, radius: radii.pill, tint: slot === page.you ? colours.tonal : null };
        drawBoxes(context, [box]);
        drawText(context, name, box.x + width / 2, box.y + tagHeight / 2, { size: sizes.label, weight: 500, colour: slot === page.you ? colours.accent : colours.text, align: "center" });
    }
    context.globalAlpha = 1;
};

// Your Own Ring, Filling As Your Dash Recharges
const drawYou = (context: CanvasRenderingContext2D, view: BlendInView, page: DrawPage) => {
    const you = page.you;
    const position = you === undefined ? undefined : page.positions?.[you];
    if (you === undefined || !position || !(you in view.starts) || view.away.includes(you)) return;
    const rested = shownFor("blendInDash", position.dashing ? "dash" : "rest", page.now) + (position.dashing ? 0 : dashMilliseconds);
    drawProgressRing(context, position.x, position.y, runnerRadius, page.now < view.goAt ? 1 : rested / dashCooldown, colours.accent);
    // Your Own Hit Also Flashes The Board's Rim Red
    const struck = view.struck[you];
    if (struck !== undefined && page.now >= struck) drawRim(context, colours.danger, 1 - ease((page.now - struck) / hitFor));
};

export default {
    id: "blendIn",
    title: "Blend In",
    rule: "Hide in the crowd, grab stars, dash to tackle a rival",
    blurb: "Hide in the crowd, catch rivals",
    track: "think",
    mouse: "run",
    level: true,

    // Never The Ring Handed In, It Gives Players Away
    start: (slots, random, goAt) => {
        const seed = newSeed(random);
        const pedestals = pedestalsOf(random);
        const lit = shuffle(random, [...pedestals.keys()]).slice(0, starCount);
        return {
            random,
            slots,
            goAt,
            endsAt: goAt + length,
            crowd: { seed, count: crowdOf(slots.length) },
            pedestals,
            starts: startsOf(slots, random, pedestals),
            stars: Object.fromEntries(lit.map((index) => [index, goAt])),
            relights: [],
            points: Object.fromEntries(slots.map((slot) => [slot, 0])),
            catches: Object.fromEntries(slots.map((slot) => [slot, 0])),
            tackledUntil: {},
            struck: {},
            stunned: {},
            revealed: {},
            immune: {},
            pops: [],
        };
    },

    tick: (game, now, positions, lags, effects) => {
        // Away Players Take Nothing And Cannot Be Tackled
        const present = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        relight(game, now);
        takeStars(game, present, positions, now, effects);
        tackle(game, present, positions, lags, now, effects);
        for (const slot of game.slots) {
            if (now < (game.revealed[slot] ?? Infinity)) continue;
            delete game.revealed[slot];
            delete game.struck[slot];
        }
        if (game.pops.length) game.pops = game.pops.filter((pop) => now < pop.at + popFor);
    },

    // A Star Reaches The View 150 Ms Ahead, Never Sooner
    view: (game, now) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        crowd: game.crowd,
        pedestals: game.pedestals,
        starts: game.starts,
        stars: Object.fromEntries(Object.entries(game.stars).filter(([, lit]) => now >= lit - spawnLead)),
        points: game.points,
        struck: game.struck,
        revealed: game.revealed,
        pops: game.pops,
        away: [...(game.away ?? [])],
    }),

    // Ponytail: Modified Clients Tell Players From Bots, Cup Shuffle's Limit
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    // Nobody Outruns The Crowd
    control: (view, slot) => ({ mode: "run", at: view.starts[slot], speed: walkSpeed, walls: fence }),

    draw: (context, view, page) => {
        drawFloor(context, view);
        drawCrowd(context, view, page);
        // Stars Show Over The Crowd, A Bot Never Hides One
        drawStars(context, view, page.now);
        drawRevealed(context, view, page);
        drawYou(context, view, page);
        // Points Rise Where They Were Won, A Loss Rises Soft
        for (const pop of view.pops) drawPop(context, pop.points > 0 ? `+${pop.points}` : String(pop.points), pop.x, pop.y - runnerRadius - gap, page.now - pop.at, pop.points > 0 ? lookOf(pop.slot).colour : colours.textSoft);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Sherlock",
        lines: ["Knew exactly who was who", "Nobody fooled them"],
        lowest: false,
        entries: game.slots.filter((slot) => game.catches[slot] > 0).map((slot) => ({ slot, value: game.catches[slot], text: countText(game.catches[slot], "Catch", "Catches") })),
    }),
} satisfies MiniGame<BlendInGame, BlendInView>;

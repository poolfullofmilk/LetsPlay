import type { MiniGame, MiniGameState, Pillar, Point, Random } from "../Contract.ts";
import { shuffle, whole } from "../Random.ts";
import { runnerRadius, runnerSpeed } from "../Runner.ts";
import { boardHeight, boardWidth, colours, drawShadows, hudHeight } from "../Theme.ts";

// A Runner Who Is It, Since When, And Who Passed It On
interface It {
    slot: number;
    since: number;
    frozenUntil: number;
    tagger: number | null;
    taggerUntil: number;
}

interface Sample extends Point {
    at: number;
}

export interface CursorTagGame extends MiniGameState {
    endsAt: number;
    random: Random;
    goAt: number;
    starts: { [slot: number]: Point };
    pillars: Pillar[];
    its: It[];
    itTime: { [slot: number]: number | undefined };
    trails: { [slot: number]: Sample[] | undefined };
    seen: { [slot: number]: Point | undefined };
}

export interface CursorTagView {
    endsAt: number;
    starts: { [slot: number]: Point };
    pillars: Pillar[];
    its: It[];
    itTime: { [slot: number]: number | undefined };
}

export const length = 60000;
export const itFactor = 1.15;

// It Speeds Up The Longer It Stays It
export const itGrowth = 0.005;
export const itGrowthCap = 0.25;
export const frozenFor = 1000;
export const noTagBackFor = 2000;
export const rewindCap = 100;
const touchDistance = runnerRadius * 2;

// Four To Seven Round Pillars To Juke Around, Placed Fresh Every Game
export const pillarCounts: [number, number] = [4, 7];
export const pillarRadii: [number, number] = [48, 88];

// Room Between Pillars And To The Edges For Two Runners Side By Side, And Clear Of Every Start Spot
export const pillarGap = 110;
const spotGap = 90;

export const placePillars = (random: Random, spots: { [slot: number]: Point }) => {
    const wanted = whole(random, ...pillarCounts);
    const pillars: Pillar[] = [];
    for (let attempt = 0; attempt < 500 && pillars.length < wanted; attempt++) {
        const radius = whole(random, ...pillarRadii);
        const edge = pillarGap + radius;
        const pillar = { x: whole(random, edge, boardWidth - edge), y: whole(random, hudHeight + edge, boardHeight - hudHeight - edge), radius };
        const apartFrom = (other: Point & { radius?: number }, room: number) => Math.hypot(pillar.x - other.x, pillar.y - other.y) >= radius + (other.radius ?? 0) + room;
        if (pillars.every((other) => apartFrom(other, pillarGap)) && Object.values(spots).every((spot) => apartFrom(spot, spotGap))) pillars.push(pillar);
    }
    return pillars;
};

const newIt = (slot: number, now: number, tagger: number | null): It => ({ slot, since: now, frozenUntil: now + frozenFor, tagger, taggerUntil: now + noTagBackFor });

const isIt = (its: It[], slot: number) => its.some((it) => it.slot === slot);

export const itSpeedOf = (it: It, now: number) => runnerSpeed * (itFactor + Math.min(itGrowthCap, (itGrowth * Math.max(0, now - it.since)) / 1000));

// Time As It So Far, The Running Stint Included
export const itTimeOf = (game: Pick<CursorTagView, "endsAt" | "its" | "itTime">, slot: number, now: number) => {
    const it = game.its.find((entry) => entry.slot === slot);
    return (game.itTime[slot] ?? 0) + (it ? Math.max(0, Math.min(now, game.endsAt) - it.since) : 0);
};

// The Last Place Seen At Or Before A Moment
const positionAt = (trail: Sample[], time: number) => {
    let found = trail[0];
    for (const sample of trail) {
        if (sample.at <= time) found = sample;
    }
    return found;
};

const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

const seconds = (milliseconds: number) => `${(milliseconds / 1000).toFixed(1)} s`;

export default {
    id: "cursorTag",
    title: "Cursor Tag",
    rule: "Touch To Pass It On, Right Click Dashes, Least Time As It Wins",
    blurb: "Pass It On, Least Time Wins",

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        pillars: placePillars(random, spots),
        its: [],
        itTime: Object.fromEntries(slots.map((slot) => [slot, 0])),
        trails: {},
        seen: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const slot of game.slots) {
            if (!positions[slot]) continue;
            const trail = (game.trails[slot] ??= []);
            trail.push({ at: now, x: positions[slot].x, y: positions[slot].y });
            game.seen[slot] = { x: positions[slot].x, y: positions[slot].y };
            while (trail.length > 2 && trail[1].at <= now - rewindCap) trail.shift();
        }
        // One It, Two From 6 Players
        const wanted = game.slots.length >= 6 ? 2 : 1;
        const dropped = game.its.filter((entry) => !game.slots.includes(entry.slot) || !positions[entry.slot]);
        for (const it of dropped) game.itTime[it.slot] = itTimeOf(game, it.slot, now);
        game.its = game.its.filter((it) => game.slots.includes(it.slot) && positions[it.slot]);
        // A Dropped It Goes To The Nearest Present Runner
        for (const it of dropped) {
            const from = game.seen[it.slot];
            const nearest = game.slots.filter((slot) => positions[slot] && !isIt(game.its, slot) && slot !== it.slot).sort((first, second) => apart(positions[first]!, from ?? positions[first]!) - apart(positions[second]!, from ?? positions[second]!))[0];
            if (nearest !== undefined && from && game.its.length < wanted) game.its.push(newIt(nearest, now, null));
        }
        if (game.its.length < wanted) {
            const free = shuffle(
                game.random,
                game.slots.filter((slot) => positions[slot] && !isIt(game.its, slot)),
            );
            while (game.its.length < wanted && free.length > 1) game.its.push(newIt(free.pop()!, now, null));
        }
        // Contacts Judged With It's Lag Rewound, 100 Ms At Most
        for (const it of game.its) {
            if (now < it.frozenUntil) continue;
            const chaser = positions[it.slot]!;
            const rewound = now - Math.min(Math.max(lags[it.slot] ?? 0, 0), rewindCap);
            // The Nearest Runner In Reach Is Tagged
            const caught = game.slots
                .filter((slot) => {
                    if (!positions[slot] || isIt(game.its, slot) || (slot === it.tagger && now < it.taggerUntil)) return false;
                    return apart(chaser, positions[slot]) < touchDistance || apart(chaser, positionAt(game.trails[slot]!, rewound)) < touchDistance;
                })
                .sort((first, second) => apart(chaser, positions[first]!) - apart(chaser, positions[second]!))[0];
            if (caught === undefined) continue;
            game.itTime[it.slot] = itTimeOf(game, it.slot, now);
            Object.assign(it, newIt(caught, now, it.slot));
            effects.push({ kind: "sound", name: "tag" });
        }
    },

    view: (game) => ({ endsAt: game.endsAt, starts: game.starts, pillars: game.pillars, its: game.its, itTime: game.itTime }),

    marks: (game, now) => Object.fromEntries(game.its.map((it) => [it.slot, { it: true, frozen: now < it.frozenUntil }])),

    // It Runs 15% Faster, But Starts Frozen
    control: (view, slot, now) => {
        const it = view.its.find((entry) => entry.slot === slot);
        return { mode: "run", walls: view.pillars, at: view.starts[slot], speed: it ? itSpeedOf(it, now) : runnerSpeed, frozen: Boolean(it) && now < it!.frozenUntil };
    },

    draw: (context, view, page) => {
        drawShadows(
            context,
            view.pillars.map((pillar) => ({ x: pillar.x - pillar.radius, y: pillar.y - pillar.radius, width: pillar.radius * 2, height: pillar.radius * 2, radius: pillar.radius })),
        );
        context.fillStyle = colours.lifted;
        context.beginPath();
        for (const pillar of view.pillars) {
            context.moveTo(pillar.x + pillar.radius, pillar.y);
            context.arc(pillar.x, pillar.y, pillar.radius, 0, Math.PI * 2);
        }
        context.fill();
        // A Soft Red Glow Under Every It
        for (const it of view.its) {
            const position = page.positions?.[it.slot];
            if (!position) continue;
            const glow = context.createRadialGradient(position.x, position.y, 0, position.x, position.y, runnerRadius * 3);
            glow.addColorStop(0, "rgba(242, 100, 90, 0.40)");
            glow.addColorStop(1, "rgba(242, 100, 90, 0)");
            context.fillStyle = glow;
            context.beginPath();
            context.arc(position.x, position.y, runnerRadius * 3, 0, Math.PI * 2);
            context.fill();
        }
    },

    scoreOf: (view, slot, now) => seconds(itTimeOf(view, slot, now)),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: -itTimeOf(game, slot, game.endsAt) })),

    award: (game) => ({
        title: "Slippery",
        lowest: true,
        entries: game.slots.map((slot) => {
            const time = itTimeOf(game, slot, game.endsAt);
            return { slot, value: time, text: seconds(time) };
        }),
    }),
} satisfies MiniGame<CursorTagGame, CursorTagView>;

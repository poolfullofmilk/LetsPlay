import type { DrawPage, Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between } from "../Random.ts";
import { runnerRadius } from "../Runner.ts";
import { boardHeight, boardWidth, colours, drawBoxes, drawShadows, drawText, ease, edge, fadeFor, fitText, gap, hudHeight, pillHeight, radii, sizes, textWidth } from "../Theme.ts";

// A Chair, Its Sitter, And Touches Racing For It
export interface Chair extends Point {
    slot: number | null;
    claimedAt: number | null;
    claims: { slot: number; seen: number }[];
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface MusicalChairsGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };
    round: number;

    // Out This Round, And Out At The Last Stop
    out: number[];
    justOut: number[];
    winner: number | null;
    roundOver: boolean;

    // The Stop Stays Hidden Until 150 Ms Before It
    musicAt: number;
    stopAt: number;
    chairs: Chair[];
    judgedAt: number | null;
    nextAt: number | null;
    points: BySlot;
    quickest: { [slot: number]: number | undefined };
}

export interface MusicalChairsView {
    endsAt: number;
    music: boolean;
    goAt: number;
    starts: { [slot: number]: Point };
    round: number;
    musicAt: number;
    stopAt: number | null;
    chairs: { x: number; y: number; slot: number | null }[];
    judgedAt: number | null;
    nextAt: number | null;
    out: number[];
    justOut: number[];
    winner: number | null;
    roundOver: boolean;
    points: BySlot;
}

type SetFields = Pick<MusicalChairsGame, "musicAt" | "stopAt" | "chairs" | "judgedAt" | "nextAt" | "justOut" | "winner" | "roundOver">;

export const length = 45000;
export const musicFor: [number, number] = [3000, 6000];
export const stopLead = 150;
export const chairRadius = 44;
export const chairGap = 200;
export const chairsFor = 5000;
export const claimFor = 100;
export const rewindCap = 150;
export const outFor = 1500;

// The Last Stop Leaves 2 S To Sit
export const lastStopRoom = 2000;
const spotTries = 10;
const pillTop = hudHeight + gap;
const bars = 5;
const barWidth = 6;
const barSpace = 4;

// Chairs Stay Clear Of The Music Pill And Score Pills
const area = { left: edge + chairRadius, right: boardWidth - edge - chairRadius, top: pillTop + pillHeight + gap + chairRadius, bottom: boardHeight - hudHeight - chairRadius };

const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

const lagOf = (lags: Lags, slot: number) => Math.min(Math.max(lags[slot] ?? 0, 0), rewindCap);

const seconds = (milliseconds: number) => `${(milliseconds / 1000).toFixed(2)} s`;

// Rivals Outlasted: Banked, Plus This Round's Outs While Still In
export const pointsOf = (game: Pick<MusicalChairsView, "points" | "out">, slot: number) => (game.points[slot] ?? 0) + (game.out.includes(slot) ? 0 : game.out.length);

// Music For A Hidden 3 To 6 S
const setOf = (random: Random, now: number, endsAt: number): SetFields => ({
    musicAt: now,
    stopAt: Math.round(now + between(random, musicFor[0], Math.max(musicFor[0], Math.min(musicFor[1], endsAt - lastStopRoom - now)))),
    chairs: [],
    judgedAt: null,
    nextAt: null,
    justOut: [],
    winner: null,
    roundOver: false,
});

// Best Of 10 Spots Far From Runners, 200 Px Apart
const spotFor = (random: Random, runners: Point[], chairs: Point[]) => {
    let best: Point = { x: area.left, y: area.top };
    let bestRoom = -Infinity;
    for (let attempt = 0, tried = 0; attempt < 200 && tried < spotTries; attempt++) {
        const spot = { x: Math.round(between(random, area.left, area.right)), y: Math.round(between(random, area.top, area.bottom)) };
        if (chairs.some((chair) => apart(chair, spot) < chairGap)) continue;
        tried++;
        const room = Math.min(Infinity, ...runners.map((runner) => apart(runner, spot)));
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    return best;
};

// One Chair Fewer Than Players Still In, At Least One
const placeChairs = (game: MusicalChairsGame, positions: Positions) => {
    const present = game.slots.filter((slot) => !game.out.includes(slot) && !game.away?.has(slot));
    const runners = present.flatMap((slot) => positions[slot] ?? []);
    for (let count = Math.max(1, present.length - 1); count > 0; count--) game.chairs.push({ ...spotFor(game.random, runners, game.chairs), slot: null, claimedAt: null, claims: [] });
};

// Touches Count When Their Player Saw Them
const claimChairs = (game: MusicalChairsGame, now: number, positions: Positions, lags: Lags) => {
    for (const slot of game.slots) {
        const position = positions[slot];
        if (!position || game.out.includes(slot) || game.chairs.some((chair) => chair.slot === slot || chair.claims.some((claim) => claim.slot === slot))) continue;
        const seen = Math.max(game.stopAt, now - lagOf(lags, slot));
        if (seen >= game.stopAt + chairsFor) continue;
        const chair = game.chairs.filter((candidate) => candidate.slot === null && apart(candidate, position) < chairRadius + runnerRadius).sort((first, second) => apart(first, position) - apart(second, position))[0];
        if (!chair) continue;
        chair.claimedAt ??= now;
        chair.claims.push({ slot, seen });
    }
};

// The Earliest Touch Within 100 Ms Of The First Sits
const seatClaims = (game: MusicalChairsGame, now: number, effects: Effect[]) => {
    for (const chair of game.chairs) {
        if (chair.slot !== null || chair.claimedAt === null || now < chair.claimedAt + claimFor) continue;
        const first = chair.claims.reduce((best, claim) => (claim.seen < best.seen ? claim : best));
        chair.slot = first.slot;
        chair.claims = [];
        game.quickest[first.slot] = Math.min(game.quickest[first.slot] ?? Infinity, first.seen - game.stopAt);
        effects.push({ slot: first.slot, kind: "snap", x: chair.x, y: chair.y }, { kind: "sound", name: "seat", slot: first.slot });
    }
};

// Those Without A Chair Are Out, Outlasting Everyone Out Before
const judge = (game: MusicalChairsGame, now: number, effects: Effect[]) => {
    const sitting = game.chairs.map((chair) => chair.slot);
    game.justOut = game.slots.filter((slot) => !game.out.includes(slot) && !sitting.includes(slot));
    for (const slot of game.justOut) {
        game.points[slot] += game.out.length;
        effects.push({ kind: "sound", name: "out", slot });
    }
    game.out.push(...game.justOut);
    const left = game.slots.filter((slot) => !game.out.includes(slot));
    game.roundOver = left.length <= 1;
    game.winner = left.length === 1 ? left[0] : null;
    game.judgedAt = now;
    game.nextAt = now + outFor;
};

// Survivors Bank Their Rivals Outlasted, Then Everyone Is Back
const newRound = (game: MusicalChairsGame) => {
    for (const slot of game.slots) if (!game.out.includes(slot)) game.points[slot] += game.out.length;
    game.out = [];
    game.round += 1;
};

const playingAt = (view: MusicalChairsView, now: number) => view.nextAt === null && now >= view.musicAt && (view.stopAt === null || now < view.stopAt);

// What The Pill Says, In Sentence Case Like A Notice
const statusOf = (view: MusicalChairsView, now: number, nameOf: (slot: number) => string) => {
    if (playingAt(view, now)) return "Keep moving";
    if (view.judgedAt === null) return "Grab a chair";
    if (view.roundOver) return view.winner === null ? "Nobody is left" : `${nameOf(view.winner)} wins round ${view.round}`;
    if (view.justOut.length === 1) return `${nameOf(view.justOut[0])} is out`;
    return view.justOut.length ? `${view.justOut.length} players are out` : "Everyone sat";
};

// Chairs Fade In At The Stop, Out Before The Music
const drawChairs = (context: CanvasRenderingContext2D, view: MusicalChairsView, now: number) => {
    if (view.stopAt === null || now < view.stopAt) return;
    const alpha = ease((now - view.stopAt) / fadeFor) * (view.nextAt === null ? 1 : 1 - ease((now - view.nextAt + fadeFor) / fadeFor));
    if (alpha <= 0) return;
    context.globalAlpha = alpha;
    drawShadows(
        context,
        view.chairs.map((chair) => ({ x: chair.x - chairRadius, y: chair.y - chairRadius, width: chairRadius * 2, height: chairRadius * 2, radius: chairRadius })),
    );
    context.fillStyle = colours.lifted;
    context.beginPath();
    for (const chair of view.chairs) {
        context.moveTo(chair.x + chairRadius, chair.y);
        context.arc(chair.x, chair.y, chairRadius, 0, Math.PI * 2);
    }
    context.fill();
    // Free Chairs Ring Light Blue, Taken Ones Their Sitter's Colour
    context.lineWidth = 6;
    for (const chair of view.chairs) {
        context.strokeStyle = chair.slot === null ? colours.accent : lookOf(chair.slot).colour;
        context.beginPath();
        context.arc(chair.x, chair.y, chairRadius - 3, 0, Math.PI * 2);
        context.stroke();
    }
    context.globalAlpha = 1;
};

// Bars Dance While The Music Plays, So Sound Is Optional
const drawCue = (context: CanvasRenderingContext2D, view: MusicalChairsView, page: DrawPage) => {
    const now = page.now;
    const playing = playingAt(view, now);
    const sitting = !playing && view.judgedAt === null;
    const nameOf = (slot: number) => page.players?.find((player) => player.slot === slot)?.name ?? "";
    const text = fitText(context, statusOf(view, now, nameOf), 880, sizes.body, 700);
    const barsWidth = bars * barWidth + (bars - 1) * barSpace;
    const width = gap * 3 + barsWidth + textWidth(context, text, sizes.body, 700);
    const box = { x: (boardWidth - width) / 2, y: pillTop, width, height: pillHeight, radius: radii.pill, tint: playing ? colours.tonal : sitting ? colours.warningTonal : null };
    const colour = playing ? colours.accent : sitting ? colours.warning : colours.textSoft;
    const middle = pillTop + pillHeight / 2;
    context.globalAlpha = ease((now - view.goAt) / fadeFor);
    drawBoxes(context, [box]);
    context.fillStyle = colour;
    context.beginPath();
    for (let bar = 0; bar < bars; bar++) {
        const height = playing ? 8 + 20 * (0.5 + 0.5 * Math.sin(now / 140 + bar * 1.9)) : barWidth;
        context.roundRect(box.x + gap + bar * (barWidth + barSpace), middle - height / 2, barWidth, height, barWidth / 2);
    }
    context.fill();
    drawText(context, text, box.x + gap * 2 + barsWidth, middle, { size: sizes.body, weight: 700, colour: playing || sitting ? colour : colours.text });
    context.globalAlpha = 1;
};

export default {
    id: "musicalChairs",
    title: "Musical Chairs",
    rule: "Grab a chair when the music stops",
    blurb: "Don't be the one left standing",
    noticeTop: pillTop + pillHeight + gap,

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        round: 1,
        out: [],
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        quickest: {},
        ...setOf(random, goAt, goAt + length),
    }),

    tick: (game, now, positions, lags, effects) => {
        // Chairs Go, Music Starts Again, Or A New Round
        if (game.nextAt !== null) {
            if (now < game.nextAt) return;
            if (game.roundOver) newRound(game);
            // Too Little Time Left For Another Set
            if (game.endsAt - lastStopRoom - now < musicFor[0]) game.endsAt = now;
            else Object.assign(game, setOf(game.random, now, game.endsAt));
            return;
        }
        // Chairs And Stop Cue 150 Ms Ahead On Every Page
        if (!game.chairs.length && now >= game.stopAt - stopLead) {
            placeChairs(game, positions);
            effects.push({ kind: "sound", name: "signal", at: game.stopAt });
        }
        if (now < game.stopAt) return;
        claimChairs(game, now, positions, lags);
        seatClaims(game, now, effects);
        const racing = game.chairs.some((chair) => chair.slot === null && chair.claimedAt !== null);
        const taken = game.chairs.every((chair) => chair.slot !== null);
        // Chairs Filled, 5 S Plus Lag Cap, Or Time Up
        if ((!racing && (taken || now >= game.stopAt + chairsFor + rewindCap)) || now >= game.endsAt) judge(game, now, effects);
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        music: game.nextAt === null && now >= game.musicAt && now < game.stopAt,
        goAt: game.goAt,
        starts: game.starts,
        round: game.round,
        musicAt: game.musicAt,
        stopAt: now >= game.stopAt - stopLead ? game.stopAt : null,
        chairs: game.chairs.map(({ x, y, slot }) => ({ x, y, slot })),
        judgedAt: game.judgedAt,
        nextAt: game.nextAt,
        out: game.out,
        justOut: game.justOut,
        winner: game.winner,
        roundOver: game.roundOver,
        points: game.points,
    }),

    // Out Players Are Ghosts Until The Round Ends
    marks: (game) => Object.fromEntries(game.out.map((slot) => [slot, { ghost: true }])),

    // Seated Runners Stay Frozen On Their Chair
    control: (view, slot) => ({ mode: "run", at: view.starts[slot], frozen: view.chairs.some((chair) => chair.slot === slot) }),

    draw: (context, view, page) => {
        drawChairs(context, view, page.now);
        if (page.now >= view.goAt) drawCue(context, view, page);
    },

    scoreOf: (view, slot) => String(pointsOf(view, slot)),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: pointsOf(game, slot) })),

    award: (game) => ({
        title: "Quick Sit",
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const quickest = game.quickest[slot];
            return quickest === undefined ? [] : [{ slot, value: quickest, text: seconds(quickest) }];
        }),
    }),
} satisfies MiniGame<MusicalChairsGame, MusicalChairsView>;

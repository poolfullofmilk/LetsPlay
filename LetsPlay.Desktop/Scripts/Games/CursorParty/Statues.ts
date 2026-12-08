import type { Lags, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { between } from "../Random.ts";
import { belowCue, boardHeight, boardWidth, colours, drawFinish, drawMusicCue, ease, fadeFor, hudHeight, radii } from "../Theme.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface StatuesGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };

    // The Current Or Next Stop, Rolled Ahead, Each Cue Sent Once
    stopAt: number;
    restartAt: number;
    stopSent: boolean;
    goSent: boolean;

    // Where Each Runner Stood When Judged This Stop, And Who Was Caught
    anchors: { [slot: number]: Point | undefined };
    held: number[];
    caught: BySlot;
    caughtAt: { [slot: number]: number | undefined };

    // Milliseconds After Go, And Share Of The Course Run
    finished: { [slot: number]: number | undefined };
    progress: BySlot;
    wasAway: { [slot: number]: boolean | undefined };
}

export interface StatuesView {
    endsAt: number;
    goAt: number;
    music: boolean;
    stopAt: number | null;
    restartAt: number | null;
    starts: { [slot: number]: Point };
    finished: { [slot: number]: number | undefined };
    progress: BySlot;
    held: number[];
}

type CycleFields = Pick<StatuesGame, "stopAt" | "restartAt" | "stopSent" | "goSent" | "anchors" | "held">;

export const length = 60000;
export const playFor: [number, number] = [1500, 4000];
export const stopFor: [number, number] = [1500, 3000];
export const lead = 150;
export const reaction = 300;
export const rewindCap = 150;
export const still = 12;
export const caughtFor = 600;
export const speed = 260;
export const startX = 140;
export const finishX = 1780;
const frameWidth = 12;

const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

// Lag Beyond The Host's, 150 Ms At Most
const lagOf = (lags: Lags, slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), rewindCap);

const progressOf = (x: number) => Math.min(Math.max((x - startX) / (finishX - startX), 0), 1);

export const catchesText = (count: number) => `${count} ${count === 1 ? "Catch" : "Catches"}`;

// On The Start Line, Spread Between The Top Bar And The Score Pills
export const startsOf = (slots: number[]) =>
    Object.fromEntries(slots.map((slot, place) => [slot, { x: startX, y: Math.round(hudHeight + ((place + 0.5) * (boardHeight - hudHeight * 2)) / slots.length) }]));

// Music For 1.5 To 4 S, Then Still For 1.5 To 3 S
const cycleOf = (random: Random, from: number): CycleFields => {
    const stopAt = Math.round(from + between(random, playFor[0], playFor[1]));
    return { stopAt, restartAt: Math.round(stopAt + between(random, stopFor[0], stopFor[1])), stopSent: false, goSent: false, anchors: {}, held: [] };
};

const stoppedAt = (view: StatuesView, now: number) => view.stopAt !== null && now >= view.stopAt && (view.restartAt === null || now < view.restartAt);

// The Board's Rim Glows Orange While Everyone Must Stand Still, Fading Out Before The Music
const drawFrame = (context: CanvasRenderingContext2D, view: StatuesView, now: number) => {
    if (!stoppedAt(view, now)) return;
    context.globalAlpha = Math.min(ease((now - view.stopAt!) / fadeFor), view.restartAt === null ? 1 : ease((view.restartAt - now) / fadeFor));
    context.strokeStyle = colours.warning;
    context.lineWidth = frameWidth;
    context.beginPath();
    context.roundRect(frameWidth / 2, frameWidth / 2, boardWidth - frameWidth, boardHeight - frameWidth, radii.board - frameWidth / 2);
    context.stroke();
    context.globalAlpha = 1;
};

// The Cue Fades In At Go, Blue While Running, Amber To Freeze
const drawStatus = (context: CanvasRenderingContext2D, view: StatuesView, now: number) => {
    const playing = !stoppedAt(view, now);
    context.globalAlpha = ease((now - view.goAt) / fadeFor);
    drawMusicCue(context, playing ? "Keep running" : "Freeze", playing ? colours.accent : colours.warning, playing ? colours.tonal : colours.warningTonal, playing, now);
    context.globalAlpha = 1;
};

export default {
    id: "statues",
    title: "Statues",
    rule: "Run while the music plays, freeze when it stops",
    blurb: "Caught moving, back to the start",
    noticeTop: belowCue,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: startsOf(slots),
        caught: Object.fromEntries(slots.map((slot) => [slot, 0])),
        caughtAt: {},
        finished: {},
        progress: Object.fromEntries(slots.map((slot) => [slot, 0])),
        wasAway: {},
        ...cycleOf(random, goAt),
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const slot of game.away ?? []) game.wasAway[slot] = true;
        // Every Page Hears The Stop And The Restart Together
        if (!game.stopSent && now >= game.stopAt - lead) {
            game.stopSent = true;
            effects.push({ kind: "sound", name: "signal", at: game.stopAt });
        }
        if (!game.goSent && now >= game.restartAt - lead) {
            game.goSent = true;
            effects.push({ kind: "sound", name: "go", at: game.restartAt });
        }
        if (now >= game.restartAt) Object.assign(game, cycleOf(game.random, game.restartAt));
        const stopped = now >= game.stopAt;
        for (const slot of game.slots) {
            const position = positions[slot];
            if (!position || game.finished[slot] !== undefined || game.held.includes(slot)) continue;
            // Judged From The Stop Plus Reaction Plus Lag, Then Held To 12 Px
            if (stopped && now >= game.stopAt + reaction + lagOf(lags, slot)) {
                const anchor = (game.anchors[slot] ??= { x: position.x, y: position.y });
                if (apart(anchor, position) > still) {
                    const home = game.starts[slot];
                    game.caught[slot] += 1;
                    game.caughtAt[slot] = now;
                    game.held.push(slot);
                    game.progress[slot] = 0;
                    effects.push({ slot, kind: "snap", x: home.x, y: home.y }, { kind: "sound", name: "out", slot });
                    continue;
                }
            }
            game.progress[slot] = progressOf(position.x);
            if (position.x >= finishX) {
                game.finished[slot] = Math.round(now - game.goAt);
                effects.push({ kind: "sound", name: "finish" });
            }
        }
    },

    // Stop And Restart Reach The View 150 Ms Ahead, Never Sooner
    view: (game, now) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        music: now >= game.goAt && (now < game.stopAt || now >= game.restartAt),
        stopAt: now >= game.stopAt - lead ? game.stopAt : null,
        restartAt: now >= game.restartAt - lead ? game.restartAt : null,
        starts: game.starts,
        finished: game.finished,
        progress: game.progress,
        held: game.held,
    }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.caughtAt[slot] ?? -Infinity) + caughtFor).map((slot) => [slot, { stunned: true }])),

    // Finishers Rest Past The Line, The Caught Wait Home Until The Music
    control: (view, slot) => ({ mode: "run", at: view.starts[slot], speed, frozen: view.finished[slot] !== undefined || view.held.includes(slot) }),

    draw: (context, view, page) => {
        drawFinish(context, finishX);
        drawFrame(context, view, page.now);
        if (page.now >= view.goAt) drawStatus(context, view, page.now);
    },

    scoreOf: (view, slot) => (view.finished[slot] !== undefined ? "Done" : `${Math.floor((view.progress[slot] ?? 0) * 100)}%`),

    done: (game, now) => now >= game.endsAt || game.slots.every((slot) => game.finished[slot] !== undefined || game.away?.has(slot)),

    // Finishers By Time, Then Everyone Else By How Far They Got
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.finished[slot] !== undefined ? 1000000 - game.finished[slot] : game.progress[slot] * 1000 })),

    // Fewest Catches, The Furthest Run Wins A Tie
    award: (game) => ({
        title: "Stone Cold",
        lowest: true,
        entries: game.slots.filter((slot) => !game.wasAway[slot]).map((slot) => ({ slot, value: game.caught[slot], weight: game.progress[slot], text: catchesText(game.caught[slot]) })),
    }),
} satisfies MiniGame<StatuesGame, StatuesView>;

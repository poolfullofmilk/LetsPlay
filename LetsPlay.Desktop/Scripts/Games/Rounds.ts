import type { BySlot, Effect, Marks, MiniGame, MiniGameState, Point, Random, SomeSlots } from "./Contract.ts";
import { countFrom, drawBetweenRounds, revealFor } from "./Theme.ts";

export const lead = 150;
export const grace = 150;
export const roundBreak = revealFor + countFrom * 1000;
export const placePoints = [3, 2, 1];
export const firstAfter = 600;
export const answerFor = 600;
export const answerSlack = 40;
export const tickFor = 1000 / 60;
export const clickBehind = tickFor * 2;

export const zeros = (slots: readonly number[]): BySlot => Object.fromEntries(slots.map((slot) => [slot, 0]));

export const countdown = (goAt: number, effects: Effect[]): void => {
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: goAt - count * 1000 });
    effects.push({ kind: "sound", name: "go", at: goAt });
};

export const endRound = (game: { round: number; endedAt: number | null }, rounds: number, breakFor: number, now: number, effects: Effect[]): void => {
    game.endedAt = now;
    effects.push({ kind: "sound", name: "finish" });
    if (game.round < rounds) countdown(now + breakFor, effects);
};

export const lastStanding = (left: readonly number[]): number | null => (left.length === 1 ? left[0] : null);

export const startRound = (slots: readonly number[], starts: { [slot: number]: Point }, text: string, effects: Effect[]): void => {
    for (const slot of slots) effects.push({ slot, kind: "snap", x: starts[slot].x, y: starts[slot].y });
    effects.push({ kind: "note", text: `Started ${text}` });
};

export const stillIn = (game: MiniGameState & { out: SomeSlots }): number[] => game.slots.filter((slot) => game.out[slot] === undefined && !game.away?.has(slot));

export const knockedMarks = (game: MiniGameState & { knocked: SomeSlots }, now: number): Marks => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }]));

export const ghostMarks = (game: MiniGameState & { out: SomeSlots }): Marks => Object.fromEntries(game.slots.filter((slot) => game.out[slot] !== undefined).map((slot) => [slot, { ghost: true }]));

export const allHidden = (game: { slots: readonly number[] }) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }]));

export interface RoundsGame<Game> extends MiniGameState {
    random: Random;
    spots: { [slot: number]: Point };
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    points: BySlot;
    game: Game;
}

export interface RoundsView<View> {
    endsAt: number | null;
    music?: boolean;
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    out: SomeSlots;
    points: BySlot;
    game: View;
}

const beaten = (scores: BySlot, slot: number): number => Object.values(scores).filter((score) => score < scores[slot]).length;

export const inRounds = <Game extends MiniGameState, View extends { endsAt: number | null; music?: boolean }>(
    one: Omit<MiniGame<Game, View>, "secret" | "bonus" | "luckySpots">,
    rounds: number,
    keeps: keyof Game,
    says: (points: number) => string,
    pays = beaten,
): MiniGame<RoundsGame<Game>, RoundsView<View>> => {
    const { marks, click, bot, outs } = one;
    return {
        ...one,

        start: (slots, random, goAt, spots, away) => {
            const game = one.start(slots, random, goAt, spots, away);
            return { slots, starts: game.starts, random, spots, round: 1, goAt, endedAt: null, winner: null, points: zeros(slots), game };
        },

        tick: (state, now, positions, lags, effects) => {
            Object.assign(state.game, { slots: state.slots, away: state.away });
            if (state.endedAt !== null) {
                if (state.round === rounds || now < state.endedAt + revealFor) return;
                const goAt = state.endedAt + roundBreak;
                const game = Object.assign(one.start([...state.slots], state.random, goAt, state.spots, state.away), { [keeps]: state.game[keeps] });
                Object.assign(state, { game, goAt, starts: game.starts, round: state.round + 1, endedAt: null });
                startRound(game.starts ? state.slots : [], game.starts ?? {}, `Round ${state.round}`, effects);
                return;
            }
            if (now < state.goAt) return;
            one.tick(state.game, now, positions, lags, effects);
            if (!one.done(state.game, now)) return;
            const scores: BySlot = Object.fromEntries(one.standings(state.game).map(({ slot, score }) => [slot, score]));
            for (const slot of state.slots) state.points[slot] += pays(scores, slot);
            const best = Math.max(...Object.values(scores));
            state.winner = lastStanding(state.slots.filter((slot) => scores[slot] === best));
            endRound(state, rounds, roundBreak, Math.round(now), effects);
        },

        click: click && ((state, slot, message, now, effects) => (state.endedAt === null ? click(state.game, slot, message, now, effects) : undefined)),

        view: (state, now) => {
            const { round, goAt, endedAt, winner, points } = state;
            const game = one.view(state.game, now);
            return { endsAt: endedAt !== null ? endedAt + (round < rounds ? roundBreak : revealFor) : now < goAt ? goAt : game.endsAt, music: game.music ?? true, round, goAt, endedAt, winner, out: {}, points, game };
        },

        marks: marks && ((state, now) => marks(state.game, now)),

        control: (view, slot, now) => {
            const control = one.control(view.game, slot, now);
            return control.mode === "run" && (view.endedAt !== null || now < view.goAt) ? { ...control, frozen: true } : control;
        },

        bot: bot && ((view, page) => (view.endedAt !== null || page.now < view.goAt ? null : bot(view.game, { ...page, luck: (key) => page.luck(`${view.round} ${key}`) }))),

        draw: (context, view, page) => {
            one.draw(context, view.game, page);
            drawBetweenRounds(context, view, page, rounds, one.noticeTop);
        },

        scoreOf: (view, slot, now) => (view.endedAt !== null || (view.round > 1 && now < view.goAt) ? String(view.points[slot] ?? 0) : one.scoreOf(view.game, slot, now)),

        outs: outs && ((view, now) => outs(view.game, now)),

        done: (state, now) => state.round === rounds && state.endedAt !== null && now >= state.endedAt + revealFor,

        standings: (state) => state.slots.map((slot) => ({ slot, score: state.points[slot] })),

        resultOf: (state, slot) => says(state.points[slot]),

        award: (state) => one.award(state.game),
    };
};

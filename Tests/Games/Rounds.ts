import type { Check, Harness } from "../Shared.ts";
import type { Effect, MiniGame, MiniGameState, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import ColorCall, { rounds as floors } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/ColorCall.ts";
import SpinJump, { rounds as rides } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/SpinJump.ts";
import Statues, { rounds as races } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Statues.ts";
import TowerStack, { rounds as towers } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/TowerStack.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import type { RoundsGame, RoundsView } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { roundBreak } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { revealFor } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import { frame, goAt, slotsOf, spotsOf, survivesJson } from "../Shared.ts";

type InRounds = MiniGame<RoundsGame<MiniGameState>, RoundsView<{ endsAt: number | null; music?: boolean }>>;

const play = (check: Check, fakeContext: Harness["fakeContext"], game: InRounds, rounds: number, count: number) => {
    const spots = spotsOf(slotsOf(count));
    const state = game.start(slotsOf(count), seeded(count * 7), goAt, spots);
    const positions: Positions = { ...spots, ...state.starts };
    const effects: Effect[] = [];
    let now = goAt - 1000;
    const bots = slotsOf(count).map((slot) =>
        botOf(slot, 3, (message) => {
            if (message.kind === "click") game.click?.(state, slot, { ...message, lag: 0 }, now, effects);
            else positions[slot] = { x: Number(message.x), y: Number(message.y) };
        }),
    );
    const faults: string[] = [];
    const starts = new Set<number>();
    let paid = 0;
    let least = Infinity;
    for (; !game.done(state, now) && now < goAt + 200000; now += frame) {
        const sent: Effect[] = [];
        if (now >= goAt) game.tick(state, now, positions, {}, sent);
        effects.push(...sent);
        for (const effect of sent) if (effect.kind === "snap") bots[effect.slot].effect(effect, now);
        const view = game.view(state, now);
        const waits = now < state.goAt || state.endedAt !== null;
        if (game.mouse === "run" && waits && !game.control(view, 0, now).frozen) faults.push("runs between rounds");
        if (waits && view.endsAt !== null && view.endsAt < now - frame) faults.push("no end to wait for");
        for (const [slot, bot] of bots.entries()) bot.step((page) => game.bot!(view, page), game.control(view, slot, now), positions, now);
        starts.add(state.goAt);
        const total = Object.values(state.points).reduce((sum, points) => sum + points, 0);
        if (total < paid) faults.push("points lost");
        paid = total;
        if (Math.round((now - goAt) / frame) % 20) continue;
        if (!survivesJson(view)) faults.push("view");
        try {
            game.draw(fakeContext(), view, { now, you: 0, positions, players: slotsOf(count).map((slot) => ({ slot, name: `Bot ${slot}` })) });
        } catch (error) {
            faults.push(error instanceof Error ? error.message : String(error));
        }
    }
    const times = [...starts];
    for (const [index, time] of times.entries()) if (index) least = Math.min(least, time - times[index - 1]);
    const counts = effects.filter((effect) => effect.kind === "sound" && effect.name === "count").length;
    check(
        `${game.title} with ${count} bots: ${rounds} rounds, each from its own go, points kept, done after the last result`,
        !faults.length && times.length === rounds && state.round === rounds && least > roundBreak && now >= state.endedAt! + revealFor && counts === (rounds - 1) * 3 && paid > 0 && game.standings(state).every(({ slot, score }) => score === state.points[slot]) && game.award(state) !== null && now - goAt < 120000,
        [...new Set(faults)].join("; ") || `${times.length} rounds, ${paid} points, ${((now - goAt) / 1000).toFixed(0)} s`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    for (const count of [2, 10])
        for (const [game, rounds] of [[ColorCall, floors], [SpinJump, rides], [Statues, races], [TowerStack, towers]] as unknown as [InRounds, number][]) play(check, fakeContext, game, rounds, count);
}

import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, SoundEffect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import TugOfWar, { type TugOfWarGame, beatAt, beats, breakFor, crossAt, pulls, quickest, rounds, settleAfter, showFor, teamPays } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/TugOfWar.ts";
import { goodWithin, perfectWithin, soundLead } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/BeatDrop.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed = 1, away = new Set<number>()): TugOfWarGame => TugOfWar.start(slotsOf(count), seeded(seed), goAt, {}, away);
const sideOf = (blue: number[], amber: number[]): TugOfWarGame => Object.assign(gameOf(blue.length + amber.length), { teams: [blue, amber] });
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));

const clickAt = (game: TugOfWarGame, slot: number, seen: number, lag = 0) => {
    const effects: Effect[] = [];
    TugOfWar.click(game, slot, { kind: "click", x: 960, y: 540, lag }, seen + lag, effects);
    return effects.map((effect) => (effect as SoundEffect).name).join();
};

const simulate = (game: TugOfWarGame, from: number, to: number, act: (now: number) => void = () => {}) => {
    const effects: (Effect & { now: number })[] = [];
    let now = from;
    for (; now < to && !TugOfWar.done(game, now); now += frame) {
        act(now);
        const pushed: Effect[] = [];
        TugOfWar.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
    }
    return { effects, now };
};

const settle = (game: TugOfWarGame, beat: number) => TugOfWar.tick(game, beatAt(game, beat) + settleAfter, {}, {}, []);

const beatChecks = (check: Check) => {
    const games = slotsOf(60).map((seed) => gameOf(4, seed));
    const gaps = games.map((game) => slotsOf(beats).map((beat) => beatAt(game, beat + 1) - beatAt(game, beat)));
    const lengths = games.map((game) => (beatAt(game, beats) + settleAfter - goAt) / 1000);
    check("every beat comes sooner than the last, never so soon that a click meets two, and a round lasts 12 to 15 s", gaps.every((each) => each.every((gap, beat) => !beat || gap < each[beat - 1]) && Math.abs(each.at(-1)! - quickest) < 1) && quickest > goodWithin * 2 && Math.min(...lengths) > 12 && Math.max(...lengths) < 15, `${Math.min(...lengths).toFixed(1)} to ${Math.max(...lengths).toFixed(1)} s`);

    const game = gameOf(2);
    const { effects } = simulate(game, goAt - 1000, beatAt(game, beats));
    const drums = effects.filter((effect): effect is SoundEffect & { now: number } => effect.kind === "sound" && effect.name === "kick");
    check("every beat sounds at its own moment on every page, sent ahead of it", drums.length === beats && drums.every((drum, beat) => drum.at === Math.round(beatAt(game, beat + 1)) && drum.at - drum.now > soundLead / 2), `${drums.length} drums`);
};

const pullChecks = (check: Check) => {
    const game = sideOf([0, 1], [2, 3]);
    const at = (beat: number) => beatAt(game, beat);
    const heard = [clickAt(game, 0, at(1) + perfectWithin), clickAt(game, 1, at(1) - goodWithin), clickAt(game, 2, at(1) + goodWithin + 2), clickAt(game, 3, at(1) - goodWithin - 2)];
    settle(game, 1);
    const moved = (pulls.slip * 2 - pulls.perfect - pulls.good) / 2;
    check("within 75 ms is Perfect, within 150 ms Good, and the rest slips and costs your side", perfectWithin === 75 && goodWithin === 150 && heard.join() === "perfect,hit,miss,miss" && game.rope === moved, `${heard.join()}, rope ${game.rope}`);

    const again = sideOf([0], [1]);
    const twice = [clickAt(again, 0, beatAt(again, 1)), clickAt(again, 0, beatAt(again, 1) + 60)];
    settle(again, 1);
    check("a second click on one beat slips", twice.join() === "perfect,miss" && again.rope === -pulls.perfect - pulls.slip, `rope ${again.rope}`);

    const late = sideOf([0], [1]);
    const beat = beatAt(late, 1);
    simulate(late, beat, beat + 160);
    const counted = clickAt(late, 0, beat + 10, 150);
    const early = clickAt(gameOf(2), 0, goAt - 1);
    settle(late, 1);
    check("a click counts when it was seen, up to 150 ms late, and none before Go", counted === "perfect" && late.rope === -pulls.perfect && early === "");

    const odd = sideOf([0], [1, 2]);
    for (const slot of [0, 1, 2]) clickAt(odd, slot, beatAt(odd, 1));
    settle(odd, 1);
    const even = odd.rope;
    for (const slot of [0, 1]) clickAt(odd, slot, beatAt(odd, 2));
    settle(odd, 2);
    check("a side pulls with its average, so one holds two", even === 0 && odd.rope === -pulls.perfect / 2, `${even}, then ${odd.rope}`);
};

const roundChecks = (check: Check) => {
    const game = sideOf([0, 1], [2, 3]);
    const { effects } = simulate(game, goAt, beatAt(game, 3) + settleAfter + 2 * frame, (now) => {
        const beat = slotsOf(beats).findIndex((each) => Math.abs(beatAt(game, each + 1) - now) <= frame / 2) + 1;
        if (!beat) return;
        clickAt(game, 2, now);
        if (beat % 2) clickAt(game, 3, now);
        if (beat === 1) clickAt(game, 0, now);
    });
    const ended = game.endedAt!;
    const names = effects.filter((effect): effect is SoundEffect & { now: number } => effect.kind === "sound" && effect.now >= ended - frame).map((effect) => effect.name);
    check("the knot over the line ends the round early: 3 for each winner, 1 more for the best puller of each side", game.round === 1 && game.rope === crossAt && ended < beatAt(game, beats) && [0, 1, 2, 3].map((slot) => game.points[slot]).join() === `1,0,${teamPays + 1},${teamPays}` && names.includes("splash") && names.includes("finish"), `${JSON.stringify(game.points)} ${names.join()}`);

    const { effects: next } = simulate(game, ended + 1, ended + breakFor - 100);
    check("the splash shows 3.2 s, then new sides stand ready for 3 2 1 Go", game.round === 2 && game.goAt === ended + breakFor && game.rope === 0 && game.endedAt === null && next.some((effect) => effect.kind === "note" && effect.text === "Started Round 2" && Math.abs(effect.now - ended - showFor) < 20));

    const still = gameOf(2);
    simulate(still, goAt, beatAt(still, beats) + settleAfter + 2 * frame);
    const ahead = sideOf([0], [1]);
    clickAt(ahead, 1, beatAt(ahead, 1) + 100);
    simulate(ahead, beatAt(ahead, 1), beatAt(ahead, beats) + settleAfter + 2 * frame);
    check("out of time the side ahead wins, level is a draw and pays nobody", still.endedAt !== null && still.winner === null && still.points[0] + still.points[1] === 0 && ahead.winner === 1 && ahead.points[1] === teamPays + 1 && ahead.points[0] === 0);
};

const awayChecks = (check: Check) => {
    const away = new Set([1]);
    const games = slotsOf(20).map((seed) => gameOf(5, seed, away));
    const game = Object.assign(sideOf([0, 1], [2]), { away: new Set<number>() });
    clickAt(game, 0, beatAt(game, 1));
    game.away.add(1);
    const refused = clickAt(game, 1, beatAt(game, 1));
    settle(game, 1);
    check("whoever is Away stands in no side, and going Away neither helps nor hurts", games.every(({ teams }) => teams.map((team) => team.length).join() === "2,2" && !teams.flat().includes(1)) && refused === "" && game.rope === -pulls.perfect, `rope ${game.rope}`);

    const left = sideOf([0], [1]);
    left.slots = [1];
    clickAt(left, 1, beatAt(left, 1));
    simulate(left, beatAt(left, 1), goAt + 60000);
    check("a side whose last player left loses without an error", left.points[1] >= teamPays && TugOfWar.standings(left).map(({ slot }) => slot).join() === "1");
};

const spamChecks = (check: Check) => {
    const results = [60, 110, 170, 230, 310].map((every) => {
        const wins = [0, 0];
        for (let seed = 1; seed <= 6; seed++) {
            const game = gameOf(2, seed);
            let [now, spamAt] = [goAt, goAt];
            const hand = botOf(0, seed, (message) => message.kind === "click" && clickAt(game, 0, now));
            simulate(game, goAt, goAt + 60000, (time) => {
                now = time;
                const view = TugOfWar.view(game, now);
                hand.step((page) => TugOfWar.bot(view, page), TugOfWar.control(), {}, now);
                if (now < spamAt) return;
                clickAt(game, 1, now);
                spamAt += every;
            });
            for (const slot of [0, 1]) wins[slot] += game.points[slot];
        }
        return { every, wins };
    });
    check("clicking all the time loses to a bot by far", results.every(({ wins: [bot, spam] }) => spam < bot / 2), results.map(({ every, wins: [bot, spam] }) => `every ${every} ms ${spam} against ${bot}`).join("; "));
};

const rankChecks = (check: Check) => {
    const game = gameOf(3);
    Object.assign(game.points, { 0: 12, 1: 1, 2: 0 });
    Object.assign(game.perfects, { 0: 31, 1: 7, 2: 8 });
    const award = TugOfWar.award(game);
    check("ranked by points, 8 Perfects or more feed Anchor", TugOfWar.standings(game).map(({ score }) => score).join() === "12,1,0" && TugOfWar.resultOf(game, 0) === "12 Points" && TugOfWar.resultOf(game, 1) === "1 Point" && TugOfWar.scoreOf(TugOfWar.view(game, goAt), 0) === "12" && award.entries.map((entry) => `${entry.slot} ${entry.text}`).join() === "0 31 Perfect Pulls,2 8 Perfect Pulls");
};

const wholeGames = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const faults = new Set<string>();
    const lengths: number[] = [];
    const wins = { small: 0, large: 0 };
    let largest = 0;
    let ended = 0;
    for (let seed = 1; seed <= 12; seed++) {
        const game = gameOf(count, seed);
        let time = goAt;
        let told = 0;
        const hands = slotsOf(count).map((slot) => botOf(slot, seed, (message) => message.kind === "click" && clickAt(game, slot, time - 16, 16)));
        const { now } = simulate(game, goAt - 3000, goAt + 120000, (moment) => {
            time = moment;
            const view = TugOfWar.view(game, moment);
            for (const slot of slotsOf(count)) hands[slot].step((page) => TugOfWar.bot(view, page), TugOfWar.control(), {}, moment);
            if (game.endedAt !== null && told !== game.round) {
                told = game.round;
                ended++;
                if (count % 2 && game.winner !== null) wins[game.teams[game.winner].length < count / 2 ? "small" : "large"]++;
            }
            if (seed > 1 || Math.round(moment / frame) % 6) return;
            largest = Math.max(largest, JSON.stringify(view).length);
            if (!survivesJson(view)) faults.add("view");
            for (const you of [0, count - 1, 11, undefined]) {
                try {
                    TugOfWar.draw(fakeContext(), view, { now: moment, you, clickedAt: moment - 50 });
                } catch (error) {
                    faults.add(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
                }
            }
        });
        if (!TugOfWar.done(game, now) || game.round !== rounds) faults.add(`seed ${seed} never ended`);
        lengths.push((now - goAt) / 1000);
    }
    const fair = count % 2 === 0 || Math.min(wins.small, wins.large) > (wins.small + wins.large) / 4;
    check(`twelve whole games of ${count} bots run, view and draw in every phase${count % 2 ? ", and the smaller side wins its share" : ""}`, !faults.size && ended === 12 * rounds && largest < 2500 && fair && Math.max(...lengths) < 65, [...faults].join("; ") || `${Math.min(...lengths).toFixed(0)} to ${Math.max(...lengths).toFixed(0)} s, view ${largest} bytes${count % 2 ? `, small ${wins.small} large ${wins.large}` : ""}`);
};

export async function run({ check, fakeContext }: Harness) {
    beatChecks(check);
    pullChecks(check);
    roundChecks(check);
    awayChecks(check);
    spamChecks(check);
    rankChecks(check);
    for (const count of [2, 3, 6, 10]) wholeGames(check, fakeContext, count);
}

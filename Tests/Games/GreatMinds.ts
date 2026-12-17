import { isDeepStrictEqual } from "node:util";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import GreatMinds, { type GreatMindsGame, agreedLeast, cardAt, cardBox, choicesIn, mostWords, orderOf, pairWorth, pickFor, questions, rounds, showFor, yourPick } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/GreatMinds.ts";
import { pictureWords } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Pictures.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { firstAfter, grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { boardWidth, edge } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { type Check, type FakeContext, type Harness, type Timed, frame, goAt, playersOf, slotsOf, sounds, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed: number): GreatMindsGame => GreatMinds.start(slotsOf(count), seeded(seed), goAt);

const spotFor = (round: number, slot: number, choice: number) => {
    const box = cardBox(orderOf(round, slot).indexOf(choice), choicesIn(round));
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const pickAt = (game: GreatMindsGame, slot: number, choice: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    GreatMinds.click(game, slot, { kind: "click", ...spotFor(game.round, slot, choice), lag }, now, effects);
    return effects;
};

const simulate = (game: GreatMindsGame, from: number, to: number, act: (now: number) => void = () => {}) => {
    const effects: Timed[] = [];
    let now = from;
    for (; now < to; now += frame) {
        const pushed: Effect[] = [];
        GreatMinds.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        act(now);
        if (GreatMinds.done(game, now)) break;
    }
    return { effects, now };
};

const toRound = (game: GreatMindsGame, round: number, from = goAt) => {
    for (let now = from; now < from + 120000; now += frame) {
        GreatMinds.tick(game, now, {}, {}, []);
        if (game.round === round && game.question && game.endedAt === null) return game.question;
    }
    throw new Error(`No Round ${round}`);
};

const deckChecks = (check: Check) => {
    const all = questions.flat();
    const odd = all.filter((text) => !/^(Which|What|Who) .+\?$/.test(text) || text.length > 40 || text.includes(","));
    check("at least 150 short questions, each its own, in a group for every round", all.length >= 150 && new Set(all).size === all.length && questions.length === rounds && !odd.length, `${all.length} questions, ${odd.slice(0, 3).join(" | ")}`);
    const faults: string[] = [];
    const asked = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
        const game = gameOf(4, seed);
        for (const text of game.questions) asked.add(text);
        if (new Set(game.words).size !== mostWords || game.words.some((word) => !pictureWords.includes(word)) || questions.some((group) => game.questions.filter((text) => group.includes(text)).length !== 1)) faults.push(`seed ${seed}`);
    }
    check("no picture comes twice in a game and no two questions are of one group", !faults.length && pictureWords.length >= 140 && mostWords === 42 && asked.size === all.length, faults.join() || `${pictureWords.length} pictures, ${mostWords} in a game, ${asked.size} questions asked`);
};

const cardChecks = (check: Check) => {
    const every = slotsOf(rounds).map((index) => index + 1);
    const inside = every.every((round) => cardBox(0, choicesIn(round)).x >= edge && cardBox(choicesIn(round) - 1, choicesIn(round)).x + cardBox(0, choicesIn(round)).width <= boardWidth - edge);
    const hits = slotsOf(10).every((slot) => every.every((round) => slotsOf(choicesIn(round)).every((choice) => cardAt(round, slot, spotFor(round, slot, choice)) === choice)));
    const orders = new Set(slotsOf(10).map((slot) => orderOf(3, slot).join()));
    check("three cards at first, then four and five", every.map(choicesIn).join() === "3,3,4,4,4,4,5,5,5,5");
    check("everyone's cards hang in an order of their own, and a click takes the card under it", inside && hits && orders.size > 5 && cardAt(1, 0, { x: 960, y: 900 }) === -1, `${orders.size} orders for 10 players`);
};

const clickChecks = (check: Check) => {
    const game = gameOf(3, 21);
    const question = toRound(game, 1);
    const early = pickAt(game, 0, 0, question.at - 5);
    const late = pickAt(game, 0, 0, question.until + 100, 50);
    const lagged = pickAt(game, 0, 2, question.until + 100, 120);
    const again = pickAt(game, 0, 1, question.until + 110, 150);
    const first = question.at === goAt + firstAfter && question.until === question.at + pickFor;
    check("one final pick within the 7 s by seen time", first && !early.length && !late.length && !again.length && sounds(lagged) === "tick 0" && isDeepStrictEqual(game.picks, { 0: 2 }));
    const view = GreatMinds.view(game);
    check("the view says only who picked, the secret your own", view.picks === null && !view.first.length && view.picked.join() === "0" && isDeepStrictEqual(GreatMinds.secret(game, 0), { pick: 2 }) && isDeepStrictEqual(GreatMinds.secret(game, 1), { pick: null }));
    const clickedAt = question.at + 900;
    const page = { you: 1, now: clickedAt + 20, clickedAt, pointer: spotFor(1, 1, 2), secret: { pick: null } };
    check("your own pick shows at the click, and goes when the host never took it", yourPick(question, page) === 2 && yourPick(question, { ...page, now: clickedAt + 700 }) === null && yourPick(question, { ...page, secret: { pick: 0 } }) === 0);
};

const payChecks = (check: Check) => {
    const game = gameOf(6, 8);
    const question = toRound(game, 1);
    for (const [slot, choice, after, lag] of [[0, 1, 500, 0], [1, 1, 560, 100], [2, 1, 800, 0], [3, 2, 300, 0], [4, 0, 900, 0]] as const) pickAt(game, slot, choice, question.at + after, lag);
    const { effects } = simulate(game, question.at + 900, question.until + grace + frame);
    const paid = isDeepStrictEqual(game.points, { 0: 2, 1: 3, 2: 2, 3: 0, 4: 0, 5: 0 });
    check("a match pays 1 for every other player on it and the first by seen time 1 more", paid && GreatMinds.view(game).first.join() === "1" && sounds(effects).split(",").sort().join() === "match 0,match 1,match 2,miss 3,miss 4", JSON.stringify(game.points));
    check("the round closes after the 7 s and the 150 ms wait, its reveal 2.8 s", game.endedAt !== null && game.endedAt >= question.until + grace && game.nextAt === game.endedAt + showFor && isDeepStrictEqual(game.agreed, { 0: 1, 1: 1, 2: 1, 3: 0, 4: 0, 5: 0 }));

    const pair = gameOf(2, 9);
    const asked = toRound(pair, 1);
    pickAt(pair, 0, 2, asked.at + 600);
    pickAt(pair, 1, 2, asked.at + 700);
    simulate(pair, asked.at + 700, asked.at + 700 + frame);
    check("with two players a match pays 2, and the round closes once both picked", isDeepStrictEqual(pair.points, { 0: pairWorth + 1, 1: pairWorth }) && pair.endedAt !== null && pair.endedAt <= asked.at + 700 + frame);

    const last = gameOf(3, 12);
    const final = toRound(last, rounds);
    for (const slot of [0, 1, 2]) pickAt(last, slot, 0, final.at + 400 + slot);
    simulate(last, final.at + 410, final.at + 410 + frame);
    check("the last round counts double", isDeepStrictEqual(last.points, { 0: 6, 1: 4, 2: 4 }), JSON.stringify(last.points));
};

const awayChecks = (check: Check) => {
    const game = gameOf(4, 14);
    game.away = new Set([3]);
    const question = toRound(game, 1);
    for (const slot of [0, 1, 2]) pickAt(game, slot, slot, question.at + 500);
    game.slots = [0, 1, 3];
    simulate(game, question.at + 500, question.at + 500 + frame * 2);
    check("nobody waits for an away player, and a leaver breaks nothing", game.endedAt !== null && GreatMinds.standings(game).length === 3 && GreatMinds.award(game)?.entries.length === 0);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 12, 2: 1 }, agreed: { 0: 6, 1: agreedLeast - 1, 2: agreedLeast } });
    const award = GreatMinds.award(game);
    check("ranked by points, Hive Mind to the most rounds with the biggest group, 3 at least", GreatMinds.standings(game).map((standing) => standing.score).join() === "7,12,1" && award.title === "Hive Mind" && award.entries.map(({ slot, text }) => `${slot} ${text}`).join() === "0 6 Rounds,2 3 Rounds" && GreatMinds.resultOf(game, 2) === "1 Point");
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const phases = new Set<string>();
    const faults: string[] = [];
    let [largest, calls, seen, early, leaks] = [0, 0, 0, 0, 0];
    const play = (draws: boolean) => {
        const random = seeded(count);
        const plans = new Map<string, { at: number; choice: number }>();
        const game = gameOf(count, 30 + count);
        const { effects, now } = simulate(game, goAt - 1000, goAt + 120000, (time) => {
            const question = game.question;
            if (count > 2) game.away = new Set(time > goAt + 6000 && time < goAt + 14000 ? [count - 1] : []);
            for (const slot of game.slots) {
                if (!question || game.away?.has(slot)) continue;
                const key = `${question.round} ${slot}`;
                if (!plans.has(key)) plans.set(key, { at: question.at + 300 + random() * 6500, choice: Math.floor(random() * choicesIn(question.round)) });
                if (time >= plans.get(key)!.at) pickAt(game, slot, plans.get(key)!.choice, time, slot * 10);
            }
            if (!draws || seen++ % 10) return;
            const view = GreatMinds.view(game);
            if (question && question.at - time > lead) early++;
            if (view.endedAt === null && /"picks":\{|"seen"/.test(JSON.stringify(view))) leaks++;
            if (question) phases.add(view.endedAt !== null ? "reveal" : time >= question.at ? "pick" : "lead");
            largest = Math.max(largest, JSON.stringify(view).length);
            if (!survivesJson(view)) faults.push("view");
            for (const you of [0, count - 1, 9]) {
                try {
                    const context = fakeContext();
                    const spot = spotFor(game.round, you, 1);
                    GreatMinds.draw(context, view, { now: time, you, positions: { [you]: spot }, pointer: spot, clickedAt: time - 40, secret: JSON.parse(JSON.stringify(GreatMinds.secret(game, you))), players: playersOf(count) });
                    calls += context.calls.count;
                } catch (error) {
                    faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
                }
            }
        });
        if (!effects.every(survivesJson)) faults.push("effect");
        return { game, seconds: (now - goAt) / 1000 };
    };
    const { game, seconds } = play(true);
    const same = isDeepStrictEqual(play(false).game.points, game.points);
    check(
        `a whole game with ${count} players runs, views and draws in every phase, the same from the same seed`,
        !faults.length && same && early === 0 && leaks === 0 && ["pick", "reveal"].every((phase) => phases.has(phase)) && game.round === rounds && largest < 1000 && calls > 1000 && seconds < (rounds * (pickFor + grace + showFor)) / 1000 + 2,
        faults.length ? [...new Set(faults)].join("; ") : `view ${largest} bytes, ${seconds.toFixed(1)} s, ${early} early, ${leaks} leaks, ${JSON.stringify(game.points)}`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    deckChecks(check);
    cardChecks(check);
    clickChecks(check);
    payChecks(check);
    awayChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

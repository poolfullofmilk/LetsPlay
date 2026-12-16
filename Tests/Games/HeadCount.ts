import { isDeepStrictEqual } from "node:util";
import type { Check, Harness } from "../Shared.ts";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import HeadCount, { type HeadCountGame, answerFor, apart, asks, countOf, exactPays, numbers, padBoxes, paradeFor, paradeOf, placeOf, readFor, revealFor, rounds, settleFor } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/HeadCount.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { frame, goAt, slotsOf } from "../Shared.ts";
import { firstAfter, grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";

const gameOf = (count: number, seed = 7): HeadCountGame => HeadCount.start(slotsOf(count), seeded(seed), goAt);

const simulate = (game: HeadCountGame, from: number, to: number, act: (now: number) => void = () => {}) => {
    const effects: Effect[] = [];
    let now = from;
    for (; now < to; now += frame) {
        act(now);
        HeadCount.tick(game, now, {}, {}, effects);
        if (HeadCount.done(game, now)) break;
    }
    return { effects, now };
};

const pickAt = (game: HeadCountGame, slot: number, number: number, now: number, lag = 0) => {
    const box = padBoxes[number - 1];
    const effects: Effect[] = [];
    HeadCount.click(game, slot, { kind: "click", x: box.x + box.width / 2, y: box.y + box.height / 2, lag }, now, effects);
    return effects;
};

const paradeChecks = (check: Check) => {
    const faults = new Set<string>();
    const counted = new Map<number, number[]>();
    for (let seed = 1; seed <= 300; seed++) {
        for (let round = 1; round <= rounds; round++) {
            const ask = asks[round - 1][seed % asks[round - 1].length];
            const parade = paradeOf(seeded(seed * 10 + round), round, ask, 1000);
            const count = countOf(parade);
            counted.set(round, [...(counted.get(round) ?? []), count]);
            if (count < 3 || count > numbers - 3) faults.add(`${count} in round ${round}`);
            if (count * 4 > parade.walkers.length * 3) faults.add(`${count} of ${parade.walkers.length} in round ${round}`);
            if (parade.late !== (round === rounds) || !parade.ways.includes(1) || !parade.ways.includes(-1)) faults.add("no one comes the other way");
            for (const walker of parade.walkers) {
                if (!placeOf(parade, walker, parade.at + readFor + walker.at + 1) || placeOf(parade, walker, parade.opensAt + 1)) faults.add("still walking when the numbers show");
                if (placeOf(parade, walker, parade.at + readFor - 1)) faults.add("walks before it was read");
            }
            for (let now = parade.at; now < parade.opensAt; now += 400) {
                const spots = parade.walkers.flatMap((walker) => placeOf(parade, walker, now) ?? []);
                for (const [index, spot] of spots.entries()) for (const other of spots.slice(index + 1)) if (spot.y === other.y && Math.abs(spot.x - other.x) < apart - 2) faults.add("one hides another");
            }
        }
    }
    check("every walker crosses in full sight after the ask was read, none hiding another, and the count always has a number", !faults.size, [...faults].slice(0, 3).join("; "));
    const means = [...counted.values()].map((each) => each.reduce((sum, count) => sum + count, 0) / each.length);
    check("more to count each round, fewer when the ask comes after, never the same number", means.slice(0, -1).every((mean, index) => !index || mean >= means[index - 1] - 0.2) && means.at(-1)! < means.at(-2)! && [...counted.values()].every((each) => new Set(each).size >= 4), means.map((mean) => mean.toFixed(1)).join(", "));
    const games = [...Array(40).keys()].map((seed) => gameOf(3, seed).asks);
    const texts = asks.flat().map(({ text }) => text);
    check("5 rounds, each asked from its own list, few games alike", rounds === 5 && games.every((game) => game.every((ask, index) => asks[index].includes(ask))) && new Set(games.map((game) => game.map(({ text }) => text).join())).size > 35 && new Set(texts).size >= 30, `${new Set(texts).size} asks`);
};

const roundChecks = (check: Check) => {
    const game = gameOf(4);
    const { effects } = simulate(game, goAt, goAt + firstAfter - lead + frame);
    const parade = game.parade!;
    const count = countOf(parade);
    check("the first parade is announced 150 ms ahead, 600 ms after Go", parade.at === goAt + firstAfter && effects.some((effect) => effect.kind === "sound" && effect.name === "ready" && effect.at === parade.at) && parade.opensAt - parade.at === readFor + paradeFor);
    const early = pickAt(game, 0, count, parade.opensAt - 1);
    const lagged = pickAt(game, 0, count, parade.opensAt + 100, 120);
    simulate(game, parade.at, parade.opensAt);
    check("a pick before the numbers show is nothing, by seen time", !early.length && !lagged.length && game.picks[0] === undefined);

    pickAt(game, 0, count, parade.opensAt + 500);
    pickAt(game, 1, count + 2, parade.opensAt + 500);
    pickAt(game, 1, count + 1, parade.opensAt + 900);
    pickAt(game, 2, Math.max(1, count - 5), parade.opensAt + 900);
    const hidden = HeadCount.view(game);
    check("picks stay secret until the reveal, only who picked shows", !Object.keys(hidden.picks).length && hidden.picked.join() === "0,1,2" && HeadCount.secret?.(game, 1) === count + 1 && HeadCount.secret?.(game, 3) === null);
    simulate(game, parade.opensAt + 900, parade.until + 100);
    const waiting = game.endedAt === null;
    pickAt(game, 3, count, parade.until + 100, 120);
    simulate(game, parade.until + 100, parade.until + grace + frame * 2);
    check("an exact count pays 5, one less for each off, and a late click made in time counts", waiting && [0, 1, 2, 3].map((slot) => game.points[slot]).join() === `${exactPays},${exactPays - 1},0,${exactPays}`, JSON.stringify(game.points));

    const quick = gameOf(2, 8);
    quick.away = new Set([1]);
    simulate(quick, goAt, goAt + firstAfter);
    const opened = quick.parade!.opensAt;
    simulate(quick, goAt + firstAfter, opened + 1000);
    pickAt(quick, 0, 5, opened + 1000);
    simulate(quick, opened + 1000, opened + 5000);
    check("a round ends 1.2 s after everyone present picked, never waiting for Away", quick.endedAt !== null && quick.endedAt - opened - 1000 >= settleFor && quick.endedAt - opened - 1000 < settleFor + 40 && quick.nextAt === quick.endedAt + revealFor, `${(quick.endedAt ?? 0) - opened} ms`);
};

const wholeChecks = (check: Check, { fakeContext }: Harness) => {
    for (const count of [2, 10]) {
        const game = gameOf(count, 20 + count);
        const faults: string[] = [];
        let largest = 0;
        const luck = seeded(3);
        const lucks = new Map<string, number>();
        const { now } = simulate(game, goAt - 1000, goAt + 120000, (time) => {
            const view = JSON.parse(JSON.stringify(HeadCount.view(game)));
            if (!isDeepStrictEqual(view, HeadCount.view(game))) faults.push("lost in JSON");
            largest = Math.max(largest, JSON.stringify(view).length);
            for (const slot of game.slots) {
                const move = HeadCount.bot?.(view, { slot, now: time, at: { x: 0, y: 0 }, positions: {}, secret: null, noticed: new Map(), luck: (key) => lucks.get(`${slot} ${key}`) ?? lucks.set(`${slot} ${key}`, luck()).get(`${slot} ${key}`)! });
                if (move?.click) HeadCount.click(game, slot, { kind: "click", x: move.x!, y: move.y!, lag: 0 }, time, []);
            }
            if (Math.round(time / frame) % 20) return;
            for (const you of [0, 1, undefined]) {
                const context = fakeContext();
                HeadCount.draw(context, view, { now: time, you, positions: { 0: { x: 700, y: 600 }, 1: { x: 900, y: 700 } }, secret: you === undefined ? null : HeadCount.secret?.(game, you) });
                if (!context.calls.count) faults.push("drew nothing");
            }
        });
        const points = game.slots.map((slot) => game.points[slot]);
        check(`a whole game of ${count} bots runs and draws on every page, in 92 s at most`, !faults.length && game.round === rounds && now - goAt < 92000 && largest < 3600 && Math.max(...points) >= 12, `${points}, ${((now - goAt) / 1000).toFixed(0)} s, ${largest} bytes ${faults[0] ?? ""}`);
    }
    const idle = gameOf(2, 5);
    const { now } = simulate(idle, goAt, goAt + 120000);
    check("a game nobody plays still ends, within 92 s", idle.round === rounds && now - goAt < 92000 && now - goAt > rounds * (readFor + paradeFor + answerFor), `${((now - goAt) / 1000).toFixed(0)} s`);
    Object.assign(idle, { exact: { 0: 1, 1: 3 } });
    check("the bean counter counted two rounds exactly or more", isDeepStrictEqual(HeadCount.award(idle).entries, [{ slot: 1, value: 3, text: "3 Exact" }]));
};

export const run = (harness: Harness): void => {
    paradeChecks(harness.check);
    roundChecks(harness.check);
    wholeChecks(harness.check, harness);
};

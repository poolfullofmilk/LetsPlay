// Lone Wolf, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import LoneWolf, { type LoneWolfGame, type Prizes, firstAfter, grace, lead, padAt, padCountOf, padRadius, padX, pickFor, prizesOf, reach, rounds, rowY, showFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/LoneWolf.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardWidth, edge } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Timed = Effect & { now: number };

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed: number): LoneWolfGame => LoneWolf.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const padOf = (prizes: Prizes, pad: number): Point => ({ x: padX(prizes.values.length, pad), y: rowY });
const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot ?? ""}`.trim()] : [])).join();

const clickAt = (game: LoneWolfGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    LoneWolf.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

// Ticks The Host At 60 Hz, Players Acting First
const simulate = (game: LoneWolfGame, from: number, to: number, act: (now: number) => void = () => {}, after: (now: number) => void = () => {}) => {
    const effects: Timed[] = [];
    let now = from;
    for (; now < to; now += frame) {
        act(now);
        const pushed: Effect[] = [];
        LoneWolf.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        after(now);
        if (LoneWolf.done(game, now)) break;
    }
    return { effects, now };
};

// Ticks Until The Next Round Is Announced
const toRound = (game: LoneWolfGame, from: number) => {
    const round = game.round;
    for (let now = from; now < from + 30000; now += frame) {
        LoneWolf.tick(game, now, {}, {}, []);
        if (game.round > round && game.prizes) return game.prizes;
    }
    throw new Error("No Round Started");
};

// Bots Pick A Seeded Pad After A Seeded Delay
const botsOf = (game: LoneWolfGame, slots: number[], seed: number) => {
    const random = seeded(seed);
    const plans = new Map<string, { at: number; pad: number }>();
    return (now: number) => {
        const prizes = game.prizes;
        if (!prizes || game.endedAt !== null) return;
        for (const slot of slots) {
            if (game.away?.has(slot) || game.picks.some((pick) => pick.slot === slot)) continue;
            const key = `${prizes.round} ${slot}`;
            if (!plans.has(key)) plans.set(key, { at: prizes.at + 300 + random() * 4500, pad: Math.floor(random() * prizes.values.length) });
            const plan = plans.get(key)!;
            if (now >= plan.at) clickAt(game, slot, padOf(prizes, plan.pad), now, slot * 15);
        }
    };
};

const layoutChecks = (check: Check) => {
    const counts = [2, 3, 4, 5, 6, 7, 8, 9, 10].map(padCountOf);
    check("3 pads for 2 or 3 players, 4 for 4 or 5, 5 for 6, 6 for 7 or 8, 7 for 9 or 10", counts.join() === "3,3,4,4,5,6,6,7,7" && gameOf(6, 1).pads === 5, counts.join());
    const widest = padCountOf(10);
    const inside = padX(widest, 0) - padRadius >= edge && padX(widest, widest - 1) + padRadius <= boardWidth - edge;
    const hits = padAt(4, { x: padX(4, 2) + padRadius + reach, y: rowY }) === 2 && padAt(4, { x: padX(4, 2), y: rowY + padRadius + reach + 1 }) === -1;
    check("pads sit 240 px apart inside the edges, a click counts within the radius plus 16 px", inside && hits);

    // Every Round's Values Once Each, Fresh, Doubled In The Last
    const faults: string[] = [];
    const orders = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
        const random = seeded(seed);
        const pads = padCountOf(2 + (seed % 9));
        for (let round = 1; round <= rounds; round++) {
            const values = prizesOf(random, round, pads, 0).values;
            orders.add(`${pads} ${values.join()}`);
            const plain = values.map((value) => (round === rounds ? value / 2 : value)).sort((first, second) => first - second);
            if (plain.join() !== slotsOf(pads).map((index) => index + 1).join()) faults.push(`seed ${seed} round ${round} ${values.join()}`);
        }
    }
    check("every round's pads are worth 1 to their count, each once, in fresh orders, doubled in round 8", !faults.length && orders.size > 150, faults.slice(0, 2).join("; ") || `${orders.size} orders`);
};

const leadChecks = (check: Check) => {
    const game = gameOf(4, 5);
    const starts: number[] = [];
    let early = 0;
    let leaked = 0;
    let secrets = true;
    simulate(game, goAt - 1000, goAt + 90000, botsOf(game, [0, 1, 2, 3], 3), (now) => {
        const view = LoneWolf.view(game);
        const prizes = view.prizes;
        if (prizes && prizes.at - now > lead) early++;
        if (prizes && !starts.includes(prizes.at)) starts.push(prizes.at);
        // Before The Reveal Only Who Picked, Never Which Pad
        if (view.endedAt === null && (view.picks !== null || /"pad"/.test(JSON.stringify(view)))) leaked++;
        for (const slot of game.slots) {
            const own = game.picks.find((pick) => pick.slot === slot);
            if (!isDeepStrictEqual(LoneWolf.secret(game, slot), { pick: own ? own.pad : null })) secrets = false;
        }
    });
    check("a round reaches the view only 150 ms before it shows, the first 600 ms after go", early === 0 && starts.length === rounds && starts[0] === goAt + firstAfter, `${early} early, ${starts.length} rounds`);
    check("the view holds who picked but never a pad before the reveal, the secret gives each their own pad", leaked === 0 && secrets, `${leaked} leaks`);
    check("every pointer is hidden all game", game.slots.every((slot) => LoneWolf.marks(game)[slot]?.hidden === true));
};

// Midway Between Two Pads, On Neither
const padSpacingHalf = () => (padX(3, 1) - padX(3, 0)) / 2;

const clickChecks = (check: Check) => {
    const game = gameOf(3, 21);
    const prizes = toRound(game, goAt);
    const early = clickAt(game, 0, padOf(prizes, 0), prizes.at - 10);
    const off = clickAt(game, 0, { x: padX(3, 0) + padSpacingHalf(), y: rowY }, prizes.at + 100);
    const late = clickAt(game, 0, padOf(prizes, 0), prizes.until + 100, 50);
    const lagged = clickAt(game, 0, padOf(prizes, 1), prizes.until + 100, 120);
    const again = clickAt(game, 0, padOf(prizes, 2), prizes.until + 110, 150);
    const nothing = [early, off, late, again].every((effects) => !effects.length);
    check("a click off the pads, before they show or after the 5 s is nothing, lag comes off", nothing && sounds(lagged) === "tick 0" && game.picks.length === 1 && game.picks[0].pad === 1);
    check("one pick a round, final, ringed through the secret alone", isDeepStrictEqual(LoneWolf.secret(game, 0), { pick: 1 }) && isDeepStrictEqual(LoneWolf.secret(game, 1), { pick: null }) && LoneWolf.view(game).picked.join() === "0");
};

const payChecks = (check: Check) => {
    // Slot 0 Alone, Slots 1 And 2 Share
    const game = gameOf(4, 8);
    const prizes = toRound(game, goAt);
    clickAt(game, 0, padOf(prizes, 0), prizes.at + 200);
    clickAt(game, 1, padOf(prizes, 1), prizes.at + 300);
    clickAt(game, 2, padOf(prizes, 1), prizes.at + 400);
    const { effects } = simulate(game, prizes.at + 400, prizes.until + grace + frame);
    const view = LoneWolf.view(game);
    const paid = isDeepStrictEqual(game.points, { 0: prizes.values[0], 1: 0, 2: 0, 3: 0 }) && game.alone[0] === 1;
    check("a lone pick pays its value with a coin to them, a shared pad pays nobody with a miss to each", paid && sounds(effects) === "coin 0,miss 1,miss 2" && isDeepStrictEqual(view.picks, { 0: 0, 1: 1, 2: 1 }), sounds(effects));
    const closed = game.endedAt !== null && game.endedAt >= prizes.until + grace && game.endedAt <= prizes.until + grace + frame + 1 && game.nextAt === game.endedAt + showFor;
    check("the round closes after the 5 s and the 150 ms wait, then 2 s of reveal", closed && pickFor === 5000);

    // Everyone Present Picked, The Away Player Never Waited For
    const quick = gameOf(3, 13);
    quick.away = new Set([2]);
    const quickPrizes = toRound(quick, goAt);
    clickAt(quick, 0, padOf(quickPrizes, 0), quickPrizes.at + 200);
    clickAt(quick, 1, padOf(quickPrizes, 2), quickPrizes.at + 400);
    simulate(quick, quickPrizes.at + 400, quickPrizes.at + 1000);
    check("the round closes at once when everyone present picked, never waiting for an away player", quick.endedAt !== null && quick.endedAt <= quickPrizes.at + 400 + frame);

    // The Next Round After The Reveal, Fresh
    const revealed = quick.endedAt!;
    const next = toRound(quick, revealed + frame);
    check("the next round shows when the reveal ends, with no picks", next.round === 2 && next.at === revealed + showFor && !quick.picks.length && LoneWolf.view(quick).picks === null);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 12, 2: 7 }, alone: { 0: 3, 1: 1, 2: 2 } });
    const standings = LoneWolf.standings(game);
    const award = LoneWolf.award(game);
    const reader =
        award.title === "Mind Reader" &&
        !award.lowest &&
        isDeepStrictEqual(award.entries, [
            { slot: 0, value: 3, text: "3 Alone" },
            { slot: 2, value: 2, text: "2 Alone" },
        ]);
    const texts = LoneWolf.resultOf(game, 1) === "12 Points" && LoneWolf.scoreOf(LoneWolf.view(game), 0) === "7";
    check("ranked by points, Mind Reader to the most lone picks, 2 at least", standings.map((standing) => standing.score).join() === "7,12,7" && reader && texts);
};

// A Whole Bot Game, Someone Away, Every Page Drawn
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const slots = slotsOf(count);
    const bots = botsOf(game, slots, count);
    const positions = Object.fromEntries(slots.map((slot) => [slot, { x: padX(padCountOf(count), slot % padCountOf(count)), y: rowY }]));
    const phases = new Set<string>();
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    const { effects, now: ended } = simulate(
        game,
        goAt - 1000,
        goAt + 120000,
        (now) => {
            game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
            bots(now);
        },
        (now) => {
            if (Math.round(now / frame) % 6) return;
            const view = LoneWolf.view(game);
            if (view.prizes) phases.add(view.endedAt !== null ? "reveal" : now >= view.prizes.at ? "pick" : "lead");
            if (view.prizes?.round === rounds) phases.add("last");
            largest = Math.max(largest, JSON.stringify(view).length);
            if (!survivesJson(view)) faults.push("view");
            for (const you of [0, count - 1, 9]) {
                try {
                    const context = fakeContext();
                    LoneWolf.draw(context, view, { now, positions, you, secret: JSON.parse(JSON.stringify(LoneWolf.secret(game, you))), players: slots.map((slot) => ({ slot, name: `Bot ${slot}` })) });
                    calls += context.calls.count;
                    if (LoneWolf.control().mode !== "point") faults.push("control");
                    LoneWolf.scoreOf(view, you);
                } catch (error) {
                    faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
                }
            }
        },
    );
    if (!effects.every(survivesJson)) faults.push("effect");
    const coins = effects.filter((effect) => effect.kind === "sound" && effect.name === "coin").length;
    const length = (ended - goAt) / 1000;
    const finished = LoneWolf.done(game, ended) && game.round === rounds && LoneWolf.standings(game).length === count;
    const everyPhase = ["pick", "reveal", "last"].every((phase) => phases.has(phase));
    check(
        `a whole game with ${count} players runs, views and draws on every page in every phase`,
        !faults.length && finished && everyPhase && largest < 8000 && calls > 1000 && coins > 0 && length >= 20 && length <= 8 * (pickFor + grace + showFor) / 1000 + 2,
        faults.length ? [...new Set(faults)].join("; ") : `${coins} lone picks, view ${largest} bytes, ${length.toFixed(1)} s`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    layoutChecks(check);
    leadChecks(check);
    clickChecks(check);
    payChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

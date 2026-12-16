// Blind Stop, Every Rule On The Module Itself
import { isDeepStrictEqual } from "node:util";
import type { FakeContext, Harness } from "../games.ts";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import BlindStop, { type BlindStopGame, type BlindStopView, ballAt, errorText, flagFrom, flagTo, fogEarly, fogLate, grace, lateFor, readyFor, resultFor, roundOf, rounds, startLead, startX, stopX, travelFrom, travelTo } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/BlindStop.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const frame = 1000 / 60;
const goAt = 5000;

const fresh = (count = 3, seed = 1): BlindStopGame => BlindStop.start([...Array(count).keys()], seeded(seed), goAt);

// One Tick, Its Effects Kept
const tick = (game: BlindStopGame, now: number) => {
    const effects: Effect[] = [];
    BlindStop.tick(game, now, {}, {}, effects);
    return effects;
};

// Ticks Up To A Moment, 60 A Second
const simulate = (game: BlindStopGame, from: number, to: number) => {
    const effects: Effect[] = [];
    for (let index = 0; from + index * frame < to; index++) effects.push(...tick(game, from + index * frame));
    return effects;
};

const click = (game: BlindStopGame, slot: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    BlindStop.click(game, slot, { kind: "click", x: 960, y: 540, lag }, now, effects);
    return effects;
};

// Every Number Anywhere In A View
const numbersIn = (value: unknown): number[] => (typeof value === "number" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(numbersIn) : []);

const playersOf = (count: number) => [...Array(count).keys()].map((slot) => ({ slot, name: `Player ${slot}` }));

// Every Word Drawn For One Page
const textsFor = (view: BlindStopView, you: number | undefined, now: number) => {
    const texts: string[] = [];
    const target: { [name: string | symbol]: unknown } = { measureText: (text: unknown) => ({ width: String(text).length * 12 }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), createLinearGradient: () => ({ addColorStop: () => {} }), createRadialGradient: () => ({ addColorStop: () => {} }), fillText: (text: string) => texts.push(text) };
    const context = new Proxy(target, {
        get: (object, name) => (name in object ? object[name] : () => {}),
        set: (object, name, value) => ((object[name] = value), true),
    }) as unknown as CanvasRenderingContext2D;
    BlindStop.draw(context, view, { now, you, players: playersOf(3) });
    return texts;
};

// A Whole Game With Bots Stopping Up To 300 Ms Off, Drawn And Viewed When Given A Context
const playOut = (count: number, seed: number, context?: FakeContext) => {
    const game = fresh(count, seed);
    const aim = seeded(seed + 1000);
    const slots = [...Array(count).keys()];
    const flags: number[] = [];
    const best: { [slot: number]: number } = {};
    const faults: string[] = [];
    let planned: { [slot: number]: number } = {};
    let doneAt = 0;
    let now = goAt;
    for (; !doneAt && now < goAt + 120000; now += frame) {
        tick(game, now);
        if (flags.length < game.round) {
            flags.push(game.flagX);
            planned = Object.fromEntries(slots.map((slot) => [slot, game.arriveAt + Math.round((aim() * 2 - 1) * 300)]));
        }
        for (const slot of slots) if (game.endedAt === null && now >= planned[slot] && !(slot in game.stops)) click(game, slot, now);
        if (game.endedAt !== null) for (const [slot, error] of Object.entries(game.stops)) best[Number(slot)] = Math.min(best[Number(slot)] ?? Infinity, Math.abs(error));
        if (BlindStop.done(game, now)) doneAt = now;
        if (!context || Math.round((now - goAt) / frame) % 10) continue;
        const view = BlindStop.view(game);
        if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view)))) faults.push(`view at ${now.toFixed(0)}`);
        try {
            for (const you of [0, 7, undefined]) BlindStop.draw(context, view, { now, you, players: playersOf(count) });
        } catch (error) {
            faults.push(error instanceof Error ? error.message : String(error));
        }
    }
    return { game, flags, best, faults, length: doneAt - goAt, doneAt };
};

export async function run({ check, fakeContext }: Harness) {
    // Every Pointer Hidden In Every Phase, Yours Too, So No Hand Follows The Ball
    const hiding = fresh(3, 41);
    let showing = 0;
    let looked = 0;
    for (let now = goAt; !BlindStop.done(hiding, now) && now < goAt + 120000; now += 250) {
        simulate(hiding, now, now + 250);
        const marks = BlindStop.marks(hiding);
        looked++;
        if (!hiding.slots.every((slot) => marks[slot]?.hidden === true)) showing++;
    }
    check("every pointer is hidden in every phase, yours too", showing === 0 && looked > 100 && BlindStop.done(hiding, goAt + 120000), `${showing} of ${looked} moments showed one`);

    // A Flag On The Right Part, A Roll Of 2.5 To 4.5 S After 1.2 S On The Line
    const firsts = [...Array(3000).keys()].map((seed) => fresh(2, seed + 1));
    const travels = firsts.map((game) => game.arriveAt - game.startAt);
    const flagXs = firsts.map((game) => game.flagX);
    check("the flag stands at 1180 to 1600 px, the ball rolls 2.5 to 4.5 s after 1.2 s on the line", Math.min(...flagXs) >= flagFrom && Math.max(...flagXs) <= flagTo && Math.min(...travels) >= travelFrom && Math.max(...travels) <= travelTo && Math.min(...travels) < travelFrom + 50 && Math.max(...travels) > travelTo - 50 && firsts.every((game) => game.startAt - game.roundStart === readyFor), `${Math.min(...flagXs)} to ${Math.max(...flagXs)} px, ${Math.min(...travels)} to ${Math.max(...travels)} ms`);

    // The Fog Comes Sooner From Round 4
    const shares = (round: number) => [...Array(1000).keys()].map((seed) => roundOf(seeded(seed + 1), round, 0)).map((next) => (next.fogX - startX) / (next.flagX - startX));
    const within = (values: number[], [low, high]: [number, number]) => Math.min(...values) >= low - 0.001 && Math.max(...values) <= high + 0.001 && Math.min(...values) < low + 0.01 && Math.max(...values) > high - 0.01;
    const early = [1, 2, 3].flatMap(shares);
    const late = [4, 5, 6].flatMap(shares);
    check("the fog starts 45 to 55% of the way in rounds 1 to 3, 30 to 40% from round 4", within(early, fogEarly) && within(late, fogLate), `${Math.min(...early).toFixed(3)} to ${Math.max(...early).toFixed(3)}, then ${Math.min(...late).toFixed(3)} to ${Math.max(...late).toFixed(3)}`);

    // A Seed Replays The Same Game
    const once = playOut(3, 42);
    const twice = playOut(3, 42);
    const other = playOut(3, 43);
    check("a seed replays the same flags, rolls and scores", once.flags.length === rounds && once.flags.join() === twice.flags.join() && isDeepStrictEqual(once.game.totals, twice.game.totals) && once.flags.join() !== other.flags.join(), once.flags.join());

    // Announced 200 Ms Ahead, Never Before
    const quiet = fresh(3, 2);
    let leaks = 0;
    let announcedAt = 0;
    let sounds: Effect[] = [];
    for (let now = goAt; !announcedAt; now += frame) {
        const effects = tick(quiet, now);
        const view = BlindStop.view(quiet);
        if (view.startAt === null && (numbersIn(view).includes(quiet.startAt) || numbersIn(view).includes(quiet.arriveAt))) leaks += 1;
        if (view.startAt !== null) {
            announcedAt = now;
            sounds = effects;
        }
    }
    const shown = BlindStop.view(quiet);
    check("the roll is announced 200 ms ahead, sound and view together, never before", leaks === 0 && announcedAt >= quiet.startAt - startLead && announcedAt < quiet.startAt - startLead + frame && shown.arriveAt === quiet.arriveAt && sounds.length === 1 && sounds[0].kind === "sound" && sounds[0].name === "signal" && sounds[0].at === quiet.startAt && sounds[0].slot === undefined, `${(quiet.startAt - announcedAt).toFixed(0)} ms ahead`);

    // The Ball Rolls At One Speed From The Line To The Flag, Each Stop Where The Ball Was Then
    const path = { flagX: 1240, startAt: 1000, arriveAt: 3000 };
    check("the ball rolls evenly from the line to the flag, a stop shows where the ball was then", ballAt(path, 500) === startX && ballAt(path, 2000) === (startX + 1240) / 2 && ballAt(path, 3000) === 1240 && ballAt(path, 3200) > 1240 && ballAt({ ...path, startAt: null, arriveAt: null }, 2000) === startX && stopX(path, 0) === 1240 && stopX(path, 200) === 1340 && stopX(path, -400) === 1040 && errorText(120) === "+120ms" && errorText(-80) === "-80ms" && errorText(0) === "0ms");

    // Lag Taken Off, 150 Ms At Most As The Board Holds It, The Tick To The Clicker Alone
    const arrive = quiet.arriveAt;
    const ticked = click(quiet, 0, arrive + 100, 100);
    click(quiet, 1, arrive + 400, 150);
    check("a click counts at its arrival minus the clicker's lag, 150 ms at most, and ticks for the clicker alone", quiet.stops[0] === 0 && quiet.stops[1] === 250 && ticked.length === 1 && ticked[0].kind === "sound" && ticked[0].name === "tick" && ticked[0].slot === 0, JSON.stringify(quiet.stops));

    // One Click A Round
    const again = click(quiet, 0, arrive + 600, 0);
    check("one click a round, a second one does nothing", quiet.stops[0] === 0 && again.length === 0);

    // Before The Ball Rolls A Click Counts For Nothing, Lag Taken Off Too
    const eager = fresh(2, 3);
    simulate(eager, goAt, eager.startAt - 100);
    const ready = click(eager, 0, eager.startAt - 100, 0);
    simulate(eager, eager.startAt - 100, eager.startAt + 50);
    click(eager, 1, eager.startAt + 50, 100);
    const ignored = ready.length === 0 && !(0 in eager.stops) && !(1 in eager.stops);
    click(eager, 0, eager.arriveAt - 30, 0);
    check("a click before the ball rolls counts for nothing and keeps your click", ignored && eager.stops[0] === -30);

    // Ends Once Everyone Present Stopped, Never Waits For Away
    const prompt = fresh(3, 5);
    prompt.away = new Set([2]);
    simulate(prompt, goAt, prompt.arriveAt);
    click(prompt, 0, prompt.arriveAt - 60);
    click(prompt, 1, prompt.arriveAt + 90);
    const notes = simulate(prompt, prompt.arriveAt + 90, prompt.arriveAt + 90 + frame);
    check("a round ends once everyone present stopped, an away player never holds it up", prompt.endedAt !== null && prompt.endedAt < prompt.arriveAt + 90 + frame && prompt.nextAt === prompt.endedAt + resultFor && prompt.totals[0] === 3 && prompt.totals[1] === 2 && prompt.totals[2] === 0 && notes.some((effect) => effect.kind === "note" && effect.text === `Finished Round 1 Of ${rounds}, Closest 60ms`), JSON.stringify(prompt.totals));

    // 2 S After The Arrival, Plus 150 Ms Grace
    const slow = fresh(2, 6);
    simulate(slow, goAt, slow.arriveAt + lateFor + grace - frame);
    click(slow, 0, slow.arriveAt + lateFor + 100, 150);
    const open = slow.endedAt === null;
    simulate(slow, slow.arriveAt + lateFor + grace - frame, slow.arriveAt + lateFor + grace + frame);
    const lateGame = fresh(2, 7);
    simulate(lateGame, goAt, lateGame.arriveAt + lateFor + 50);
    click(lateGame, 0, lateGame.arriveAt + lateFor + 50, 0);
    check("a round waits 2 s after the arrival, a click still on its way counts, a later one does not", open && slow.stops[0] === lateFor - 50 && slow.endedAt! >= slow.arriveAt + lateFor + grace && slow.endedAt! < slow.arriveAt + lateFor + grace + frame && !(0 in lateGame.stops), JSON.stringify(slow.stops));

    // The Closest Three Score 3, 2 And 1, Early And Late Alike, Ties Share
    const tied = fresh(5, 8);
    simulate(tied, goAt, tied.arriveAt);
    [-40, 40, 90, 200].forEach((error, slot) => click(tied, slot, tied.arriveAt + error));
    simulate(tied, tied.arriveAt, tied.arriveAt + lateFor + grace + frame);
    check("the closest three get 3, 2 and 1, early and late alike, ties share, no stop scores 0", [0, 1, 2, 3, 4].map((slot) => tied.totals[slot]).join() === "3,3,1,0,0", JSON.stringify(tied.totals));

    // The Reveal: Round Label, Your Stop, Error And Points On The Cards
    const reveal = fresh(3, 9);
    simulate(reveal, goAt, reveal.arriveAt);
    click(reveal, 0, reveal.arriveAt + 120);
    const rolling = BlindStop.view(reveal);
    const yours = textsFor(rolling, 0, reveal.arriveAt + 200);
    const theirs = textsFor(rolling, 1, reveal.arriveAt + 200);
    click(reveal, 1, reveal.arriveAt - 80);
    simulate(reveal, reveal.arriveAt, reveal.arriveAt + lateFor + grace + frame);
    const cards = textsFor(BlindStop.view(reveal), 0, reveal.endedAt! + 500);
    check("the page says the round, your stop, then each error and its points", yours.includes(`Round 1 of ${rounds}`) && yours.includes("Stopped") && !theirs.includes("Stopped") && cards.includes("-80ms +3") && cards.includes("+120ms +2") && cards.includes("No Stop") && !cards.includes("Stopped"), cards.join(", "));

    // The Next Round 1.5 S After The Results, Hidden Again
    const next = fresh(2, 10);
    simulate(next, goAt, next.arriveAt);
    click(next, 0, next.arriveAt);
    click(next, 1, next.arriveAt + 10);
    simulate(next, next.arriveAt, next.arriveAt + 10 + frame);
    const endedAt = next.endedAt!;
    simulate(next, next.arriveAt + 10 + frame, endedAt + resultFor + 100);
    const second = BlindStop.view(next);
    check("the next round begins 1.5 s after the results, its roll hidden again", next.round === 2 && next.roundStart >= endedAt + resultFor && next.roundStart < endedAt + resultFor + frame && second.endedAt === null && second.startAt === null && second.arriveAt === null && Object.keys(second.stops).length === 0, `${(next.roundStart - endedAt).toFixed(0)} ms after`);

    // Six Rounds With Bots For 2 And 8 Players, Drawn And Viewed Throughout
    const context = fakeContext();
    const pair = playOut(2, 11, context);
    const crowd = playOut(8, 12, context);
    const lengths = `${(pair.length / 1000).toFixed(1)} s for 2, ${(crowd.length / 1000).toFixed(1)} s for 8`;
    check("six rounds for 2 and 8 players in 30 to 50 s, done after the last results", [pair, crowd].every((played) => played.flags.length === rounds && played.game.round === rounds && played.doneAt >= played.game.endedAt! + resultFor && played.doneAt < played.game.endedAt! + resultFor + frame && played.length >= 30000 && played.length <= 50000), lengths);
    check("blind stop views survive JSON and draw in every phase", !pair.faults.length && !crowd.faults.length && context.calls.count > 0 && BlindStop.control().mode === "point" && BlindStop.view(crowd.game).endsAt === null && BlindStop.scoreOf(BlindStop.view(crowd.game), 0) === String(crowd.game.totals[0]), [...new Set([...pair.faults, ...crowd.faults])].join("; "));

    // Clockwork Goes To The Smallest Single Error, Lowest Wins
    const clockwork = BlindStop.award(crowd.game);
    const sitter = fresh(2, 13);
    simulate(sitter, goAt, sitter.arriveAt + 18);
    click(sitter, 0, sitter.arriveAt + 18);
    simulate(sitter, sitter.arriveAt + 18, sitter.arriveAt + lateFor + grace + frame);
    const onlyOne = BlindStop.award(sitter);
    check("clockwork goes to the smallest single error in ms, only to players who stopped", clockwork.title === "Clockwork" && clockwork.lowest && clockwork.entries.length === 8 && clockwork.entries.every((entry) => entry.value === crowd.best[entry.slot] && entry.text === `${entry.value}ms`) && onlyOne.entries.length === 1 && onlyOne.entries[0].slot === 0 && onlyOne.entries[0].text === "18ms", JSON.stringify(clockwork.entries));
}

// Cup Shuffle, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import CupShuffle, {
    type CupShuffleGame,
    type Shuffle,
    cupHeight,
    cupWidth,
    cupsAt,
    finalOf,
    firstAfter,
    grace,
    guessFor,
    lead,
    liftFor,
    overlapFrom,
    overlapShare,
    revealFor,
    rounds,
    rowY,
    showFor,
    shuffleOf,
    xOf,
} from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CupShuffle.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth, edge, hudHeight, pillHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Timed = Effect & { now: number };

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed: number): CupShuffleGame => CupShuffle.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const cupOf = (shuffle: Shuffle, place: number): Point => ({ x: xOf(shuffle.cups, place), y: rowY });

// The Ball Followed By Hand: Cups As Names, Swapped In A Row
const followed = (shuffle: Shuffle) => {
    const row = slotsOf(shuffle.cups);
    const hidden = row[shuffle.ball];
    for (const [first, second] of shuffle.swaps) [row[first], row[second]] = [row[second], row[first]];
    return row.indexOf(hidden);
};

const clickAt = (game: CupShuffleGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    CupShuffle.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

// Ticks The Host At 60 Hz, Players Acting First
const simulate = (game: CupShuffleGame, from: number, to: number, act: (now: number) => void = () => {}, after: (now: number) => void = () => {}) => {
    const effects: Timed[] = [];
    let now = from;
    for (; now < to; now += frame) {
        act(now);
        const pushed: Effect[] = [];
        CupShuffle.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        after(now);
        if (CupShuffle.done(game, now)) break;
    }
    return { effects, now };
};

// Ticks Until The Next Round Is Announced
const toRound = (game: CupShuffleGame, from: number) => {
    const round = game.round;
    for (let now = from; now < from + 30000; now += frame) {
        CupShuffle.tick(game, now, {}, {}, []);
        if (game.round > round && game.shuffle) return game.shuffle;
    }
    throw new Error("No Round Started");
};

// Bots Guess After Reacting, Right 70% Of The Time
const botsOf = (game: CupShuffleGame, slots: number[], seed: number) => {
    const random = seeded(seed);
    return (now: number) => {
        const shuffle = game.shuffle;
        if (!shuffle || game.endedAt !== null) return;
        for (const slot of slots) {
            if (game.away?.has(slot) || game.guesses.some((guess) => guess.slot === slot)) continue;
            if (now < shuffle.shuffledAt + 900 + slot * 150) continue;
            const answer = finalOf(shuffle);
            clickAt(game, slot, cupOf(shuffle, random() < 0.7 ? answer : (answer + 1) % shuffle.cups), now, slot * 20);
        }
    };
};

const shuffleChecks = (check: Check) => {
    const swaps = [10, 12, 14, 16, 18, 20, 22, 24];
    const speeds = [300, 279, 257, 236, 214, 193, 171, 150];
    const strides = [300, 167, 154, 142, 128, 116, 103, 90];
    const cups = [4, 5, 5, 6, 6, 6, 6, 6];
    const faults: string[] = [];
    const lists = new Set<string>();
    const crossing = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
        const random = seeded(seed);
        for (let round = 1; round <= rounds; round++) {
            const shuffle = shuffleOf(random, round, 1000);
            lists.add(JSON.stringify(shuffle.swaps));
            const valid = shuffle.swaps.every(([over, under]) => over !== under && [over, under].every((place) => Number.isInteger(place) && place >= 0 && place < shuffle.cups));
            const timed = shuffle.shuffledAt === 1000 + showFor + liftFor + (shuffle.swaps.length - 1) * shuffle.stride + shuffle.swapFor;
            if (shuffle.cups !== cups[round - 1] || shuffle.swaps.length !== swaps[round - 1] || shuffle.swapFor !== speeds[round - 1] || shuffle.stride !== strides[round - 1] || !valid || !timed) faults.push(`round ${round} ${JSON.stringify(shuffle)}`);
            // Overlapping Swaps Run Side By Side, Wholly Left Or Right
            const beside = shuffle.swaps.every((swap, index) => index === 0 || Math.max(...swap) < Math.min(...shuffle.swaps[index - 1]) || Math.min(...swap) > Math.max(...shuffle.swaps[index - 1]));
            if (round >= overlapFrom && !beside) faults.push(`round ${round} overlapping swaps cross`);
            if (round >= overlapFrom) crossing.add(JSON.stringify(shuffle.swaps.slice(0, 3)));
            if (followed(shuffle) !== finalOf(shuffle)) faults.push(`round ${round} ball`);
        }
    }
    check("cups go 4, 5, 6, swaps grow from 10 to 24 and quicken from 300 to 150 ms, and from round 2 two run side by side, never across each other", !faults.some((fault) => !fault.endsWith("ball")) && lists.size > 200 && crossing.size > 40 && overlapFrom === 2 && overlapShare === 0.6, faults.slice(0, 1).join("; "));
    check("the game's final cup is where the ball ends, followed swap by swap", !faults.some((fault) => fault.endsWith("ball")), faults.slice(0, 2).join("; "));
};

// No Two Cups Ever Overlap, And Every Lane Stays Clear Of Notice, Sides And Pills
const overlapChecks = (check: Check) => {
    const faults: string[] = [];
    const noticeBottom = CupShuffle.noticeTop + pillHeight;
    let closest = Infinity;
    for (let seed = 1; seed <= 40; seed++) {
        const random = seeded(seed);
        for (let round = 1; round <= rounds; round++) {
            const shuffle = shuffleOf(random, round, 0);
            for (let now = showFor + liftFor; now <= shuffle.shuffledAt; now += 4) {
                const spots = cupsAt(shuffle, now);
                for (const [index, spot] of spots.entries()) {
                    if (spot.y - cupHeight / 2 < noticeBottom || spot.y + cupHeight / 2 > boardHeight - hudHeight || spot.x - cupWidth / 2 < edge || spot.x + cupWidth / 2 > boardWidth - edge) faults.push(`room at ${now}`);
                    for (const other of spots.slice(index + 1)) {
                        const apart = Math.max(Math.abs(other.x - spot.x) - cupWidth, Math.abs(other.y - spot.y) - cupHeight);
                        closest = Math.min(closest, apart);
                        if (apart < 0) faults.push(`seed ${seed} round ${round} at ${now}`);
                    }
                }
            }
            if (!isDeepStrictEqual(cupsAt(shuffle, shuffle.shuffledAt), cupsAt(shuffle, 0))) faults.push("rests");
        }
    }
    check("cups never overlap mid swap, one over and one under, all in the room", !faults.length, faults.length ? faults.slice(0, 2).join("; ") : `closest ${closest.toFixed(1)} px apart`);
};

const sameChecks = (check: Check) => {
    // Two Hosts On One Seed, And A Page Drawing From A View Over The Wire
    const runOf = (seed: number) => {
        const game = gameOf(3, seed);
        const views: string[] = [];
        let wire = true;
        simulate(game, goAt - 1000, goAt + 90000, botsOf(game, [0, 1, 2], 5), (now) => {
            const view = CupShuffle.view(game);
            views.push(JSON.stringify(view));
            if (view.shuffle && !isDeepStrictEqual(cupsAt(JSON.parse(JSON.stringify(view.shuffle)) as Shuffle, now), cupsAt(view.shuffle, now))) wire = false;
        });
        return { views, wire };
    };
    const first = runOf(7);
    const again = runOf(7);
    const other = runOf(8);
    check("one seed animates the same on every page, another seed differently", isDeepStrictEqual(first.views, again.views) && first.wire && !isDeepStrictEqual(first.views, other.views));
};

const leadChecks = (check: Check) => {
    const game = gameOf(3, 5);
    const starts: number[] = [];
    let early = 0;
    simulate(game, goAt - 1000, goAt + 90000, botsOf(game, [0, 1, 2], 3), (now) => {
        const shuffle = CupShuffle.view(game).shuffle;
        if (shuffle && shuffle.at - now > lead) early++;
        if (shuffle && !starts.includes(shuffle.at)) starts.push(shuffle.at);
    });
    check("a round reaches the view only 150 ms before it shows, the first after go", early === 0 && starts.length === rounds && starts[0] === goAt + firstAfter, `${early} early, ${starts.length} rounds`);
    check("every pointer is hidden all game", game.slots.every((slot) => CupShuffle.marks(game)[slot]?.hidden === true));
};

const guessChecks = (check: Check) => {
    const game = gameOf(3, 21);
    const shuffle = toRound(game, goAt);
    const right = cupOf(shuffle, finalOf(shuffle));
    const wrong = cupOf(shuffle, (finalOf(shuffle) + 1) % shuffle.cups);
    const end = shuffle.shuffledAt;
    const early = clickAt(game, 0, right, end - 10);
    const lagged = clickAt(game, 0, right, end + 100, 140);
    // The Board Holds Lag To 150 Ms, However Far The Friend
    const capped = clickAt(game, 0, right, end + 100, 150);
    const off = clickAt(game, 0, { x: right.x, y: rowY + cupHeight }, end + 200);
    const counted = clickAt(game, 0, right, end + 300, 150);
    const again = clickAt(game, 0, wrong, end + 400);
    const nothing = [early, lagged, capped, off].every((effects) => effects.length === 0);
    check("lag comes off, 150 ms at most, clicks before the shuffle ended or off the cups are nothing", nothing && game.guesses.length === 1 && game.guesses[0].seen === end + 150);
    const picks = CupShuffle.view(game).picks;
    check("one guess a round, the tick to you alone, your pick in the view at once", isDeepStrictEqual(counted, [{ kind: "sound", name: "tick", slot: 0 }]) && again.length === 0 && picks[0] === finalOf(shuffle));
};

const scoreChecks = (check: Check) => {
    // Seen Times 300, 180, 100 (Wrong) And 500 Ms After The Shuffle
    const race = gameOf(4, 3);
    const shuffle = toRound(race, goAt);
    const answer = finalOf(shuffle);
    const end = shuffle.shuffledAt;
    clickAt(race, 0, cupOf(shuffle, answer), end + 300);
    clickAt(race, 1, cupOf(shuffle, answer), end + 320, 140);
    clickAt(race, 2, cupOf(shuffle, (answer + 1) % shuffle.cups), end + 100);
    const before = race.endedAt;
    clickAt(race, 3, cupOf(shuffle, answer), end + 500);
    const { effects } = simulate(race, end + 500, end + 600);
    const sounds = effects.filter((effect) => effect.kind === "sound" && effect.slot !== undefined).map((effect) => [effect.kind === "sound" ? effect.name : "", effect.slot]);
    const points = isDeepStrictEqual(race.points, { 0: 2, 1: 3, 2: 0, 3: 2 }) && race.fastest[1] === 180 && race.fastest[2] === undefined;
    check("a right guess scores 2, the first right by seen time 1 more, coin or miss at the reveal", points && isDeepStrictEqual(sounds, [["coin", 0], ["coin", 1], ["miss", 2], ["coin", 3]]), JSON.stringify(race.points));
    const atOnce = before === null && race.endedAt !== null && race.endedAt <= end + 500 + frame && race.nextAt === race.endedAt + revealFor;

    // Everyone Present Guessed, The Away Player Never Waited For
    const away = gameOf(3, 13);
    away.away = new Set([2]);
    const awayShuffle = toRound(away, goAt);
    clickAt(away, 0, cupOf(awayShuffle, 0), awayShuffle.shuffledAt + 200);
    clickAt(away, 1, cupOf(awayShuffle, 1), awayShuffle.shuffledAt + 400);
    simulate(away, awayShuffle.shuffledAt + 400, awayShuffle.shuffledAt + 1000);
    const awayEnded = away.endedAt !== null && away.endedAt <= awayShuffle.shuffledAt + 400 + frame && away.points[2] === 0;
    check("a round ends once everyone present guessed, away players never hold it up, then 1.5 s of reveal", atOnce && awayEnded);
};

const timeoutChecks = (check: Check) => {
    // Nobody Guesses, Then A Click In Flight Arrives Late
    const quiet = gameOf(3, 9);
    const shuffle = toRound(quiet, goAt);
    const until = shuffle.shuffledAt + guessFor;
    simulate(quiet, shuffle.at, until + 100);
    const inFlight = clickAt(quiet, 0, cupOf(shuffle, finalOf(shuffle)), until + 100, 120);
    const tooLate = clickAt(quiet, 1, cupOf(shuffle, finalOf(shuffle)), until + 120);
    simulate(quiet, until + 100, until + grace + frame * 2);
    const ended = quiet.endedAt !== null && quiet.endedAt >= until + grace && quiet.endedAt <= until + grace + frame + 1;
    check("a round ends 4 s after the shuffle and the 150 ms wait, a click seen in time still counts", ended && inFlight.length === 1 && tooLate.length === 0 && quiet.points[0] === 3 && quiet.fastest[0] === guessFor - 20);
    const revealed = quiet.endedAt!;
    const next = toRound(quiet, revealed + frame);
    check("the next round shows when the reveal ends, fresh", next.round === 2 && next.at === revealed + revealFor && quiet.guesses.length === 0 && !isDeepStrictEqual(next.swaps, shuffle.swaps));
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 9, 2: 7 }, fastest: { 0: 640, 2: 412 } });
    const standings = CupShuffle.standings(game);
    const order = [...standings].sort((first, second) => second.score - first.score).map((standing) => standing.slot);
    const award = CupShuffle.award(game);
    const tracker = award.title === "Tracker" && award.lowest && isDeepStrictEqual(award.entries, [
        { slot: 0, value: 640, text: "640ms" },
        { slot: 2, value: 412, text: "412ms" },
    ]);
    check("ranked by total, tracker goes to the fastest right guess, in ms", order[0] === 1 && standings[0].score === standings[2].score && tracker);
};

// A Whole Bot Game: Someone Away, Every Page Drawn In Every Phase
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const slots = slotsOf(count);
    const bots = botsOf(game, slots, count);
    const positions = Object.fromEntries(slots.map((slot) => [slot, { x: xOf(5, slot % 5), y: rowY + (slot % 2) * 40 }]));
    const phases = new Set<string>();
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    let guessed = 0;
    let right = 0;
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
            const view = CupShuffle.view(game);
            const shuffle = view.shuffle;
            if (shuffle) phases.add(view.endedAt !== null ? "reveal" : now >= shuffle.shuffledAt ? "guess" : now >= shuffle.at + showFor + liftFor ? "swap" : now >= shuffle.at ? "show" : "lead");
            largest = Math.max(largest, JSON.stringify(view).length);
            if (!survivesJson(view)) faults.push("view");
            for (const you of [0, count - 1, 9]) {
                try {
                    const context = fakeContext();
                    CupShuffle.draw(context, view, { now, positions, you });
                    calls += context.calls.count;
                    if (CupShuffle.control().mode !== "point") faults.push("control");
                    CupShuffle.scoreOf(view, you);
                } catch (error) {
                    faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
                }
            }
        },
    );
    for (const effect of effects) {
        if (effect.kind !== "sound" || (effect.name !== "coin" && effect.name !== "miss")) continue;
        guessed++;
        if (effect.name === "coin") right++;
    }
    if (!effects.every(survivesJson)) faults.push("effect");
    const length = (ended - goAt) / 1000;
    const finished = CupShuffle.done(game, ended) && game.round === rounds && CupShuffle.standings(game).length === count && CupShuffle.award(game).entries.length > 0;
    const everyPhase = ["show", "swap", "guess", "reveal"].every((phase) => phases.has(phase));
    check(
        `a whole game with ${count} players runs, views and draws on every page in every phase`,
        !faults.length && finished && everyPhase && largest < 2000 && calls > 1000 && length >= 38 && length <= 62,
        faults.length ? [...new Set(faults)].join("; ") : `${right} of ${guessed} right, view ${largest} bytes, ${length.toFixed(1)} s`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    shuffleChecks(check);
    overlapChecks(check);
    sameChecks(check);
    leadChecks(check);
    guessChecks(check);
    scoreChecks(check);
    timeoutChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 8);
}

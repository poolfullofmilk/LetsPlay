// Word Trap, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import type { Shape } from "../../LetsPlay.Desktop/Scripts/Games/Players.ts";
import WordTrap, { type Field, type WordTrapGame, answerOf, claimWindow, fieldOf, firstAfter, lead, padBoxes, revealFor, roundFor, rounds, seeFirst, shapes } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/WordTrap.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

type Timed = Effect & { now: number };

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed: number): WordTrapGame => WordTrap.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const padOf = (field: Field, shape: Shape): Point => {
    const pad = padBoxes[field.pads.indexOf(shape)];
    return { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 };
};
const rightOf = (field: Field) => padOf(field, answerOf(field));
const wrongOf = (field: Field) => padOf(field, shapes.find((shape) => shape !== answerOf(field))!);

const clickAt = (game: WordTrapGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    WordTrap.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

// Ticks The Host At 60 Hz, Players Acting First
const simulate = (game: WordTrapGame, from: number, to: number, act: (now: number) => void = () => {}, after: (now: number) => void = () => {}) => {
    const effects: Timed[] = [];
    let now = from;
    for (; now < to; now += frame) {
        act(now);
        const pushed: Effect[] = [];
        WordTrap.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        after(now);
        if (WordTrap.done(game, now)) break;
    }
    return { effects, now };
};

// Ticks Until The Next Field Shows
const toField = (game: WordTrapGame, from: number) => {
    const round = game.round;
    for (let now = from; now < from + 30000; now += frame) {
        WordTrap.tick(game, now, {}, {}, []);
        if (game.round > round && game.field && now >= game.field.at) return game.field;
    }
    throw new Error("No Field Showed");
};

// Bots Read Slower When It Asks What It Says, Some Fall For The Word
const botsOf = (game: WordTrapGame, slots: number[], missEvery = 0) => (now: number) => {
    const field = game.field;
    if (!field || game.endedAt !== null) return;
    for (const slot of slots) {
        if (game.away?.has(slot) || game.found.includes(slot) || game.out.includes(slot)) continue;
        const reaction = 900 + slot * 130 + (field.task === "says" ? 400 : 0) + ((field.round * 37) % 300);
        const missing = missEvery > 0 && (field.round + slot) % missEvery === 0;
        if (now >= field.at + reaction && now < field.at + reaction + frame) clickAt(game, slot, missing ? wrongOf(field) : rightOf(field), now, slot * 20);
    }
};

const fieldChecks = (check: Check) => {
    // 400 Seeds Of 10 Rounds
    let early = 0;
    let says = 0;
    let later = 0;
    let traps = 0;
    let all = 0;
    let badPads = 0;
    const orders = new Set<string>();
    for (let seed = 1; seed <= 400; seed++) {
        const random = seeded(seed);
        for (let round = 1; round <= rounds; round++) {
            const field = fieldOf(random, round, 1000);
            all++;
            if (field.word !== field.shape) traps++;
            if (round <= seeFirst && field.task !== "see") early++;
            if (round > seeFirst) later++;
            if (round > seeFirst && field.task === "says") says++;
            if ([...field.pads].sort().join() !== [...shapes].sort().join() || !shapes.includes(field.word) || field.until - field.at !== roundFor) badPads++;
            orders.add(field.pads.join());
        }
    }
    check("the first three rounds ask what you see, later ones see or says about evenly", early === 0 && says / later > 0.45 && says / later < 0.55, `${Math.round((100 * says) / later)}% says`);
    check("the word names another shape about 75% of rounds, the same shape otherwise", traps / all > 0.72 && traps / all < 0.78, `${Math.round((100 * traps) / all)}% traps`);
    check("the pads are the four shapes, shuffled each round", badPads === 0 && orders.size === 24, `${orders.size} orders`);
};

// Two Same Seeds Play Alike, Another Seed Differs
const sameChecks = (check: Check) => {
    const play = (seed: number) => {
        const game = gameOf(4, seed);
        const { effects } = simulate(game, goAt - 1000, goAt + 120000, botsOf(game, slotsOf(4), 3));
        return JSON.stringify({ effects, points: game.points, fastest: game.fastest });
    };
    check("the same seed plays the same game, another seed another", play(7) === play(7) && play(7) !== play(8));
};

const leadChecks = (check: Check) => {
    const game = gameOf(3, 5);
    const shows: number[] = [];
    let early = 0;
    let before = 0;
    simulate(game, goAt - 1000, goAt + 60000, botsOf(game, [0, 1, 2]), (now) => {
        const view = WordTrap.view(game);
        if (now < goAt + firstAfter - lead && view.field) before++;
        if (view.field && view.field.at - now > lead) early++;
        if (view.field && !shows.includes(view.field.at)) shows.push(view.field.at);
    });
    check("a field reaches the view only 150 ms before it shows, the first 600 ms after go", early === 0 && before === 0 && shows.length === rounds && shows[0] === goAt + firstAfter, `${early} early, ${shows.length} fields`);
    check("every pointer is hidden all game", game.slots.every((slot) => WordTrap.marks(game)[slot]?.hidden === true));
};

const raceChecks = (check: Check) => {
    const race = gameOf(4, 3);
    const field = toField(race, goAt);
    const right = rightOf(field);
    const sounds = [clickAt(race, 0, right, field.at + 300), clickAt(race, 1, right, field.at + 320, 140), clickAt(race, 2, right, field.at + 330), clickAt(race, 3, right, field.at + 335)];
    simulate(race, field.at + 336, field.at + 400);
    const firstOnly = race.finds.length === 1 && race.finds[0].slot === 1 && race.endedAt === null;
    simulate(race, field.at + 400, field.at + 700);
    const placed = isDeepStrictEqual(race.finds, [
        { slot: 1, points: 3 },
        { slot: 0, points: 2 },
        { slot: 2, points: 1 },
    ]);
    const hits = sounds.every((effects, slot) => isDeepStrictEqual(effects, [{ kind: "sound", name: "hit", slot }]));
    check("the first three right by seen time get 3, 2 and 1, each place sure after 150 ms", firstOnly && placed && hits && race.points[3] === 0 && race.fastest[1] === 180, JSON.stringify(race.points));
    const ended = race.endedAt !== null && race.endedAt >= field.at + 330 + claimWindow && race.endedAt <= field.at + 330 + claimWindow + frame + 1;
    // The Reveal Keeps The Field And Finds Until The Next Is Announced
    let kept = true;
    simulate(race, field.at + 700, race.nextAt - lead - 1, () => {}, () => (kept &&= WordTrap.view(race).field === field && WordTrap.view(race).finds.length === 3));
    check("three right answers end the round, the reveal shows 1.5 s", ended && kept && race.nextAt === race.endedAt! + revealFor && race.found.includes(3), `ended ${race.endedAt! - field.at} ms in`);
};

const lockChecks = (check: Check) => {
    const game = gameOf(2, 5);
    const field = toField(game, goAt);
    const before = clickAt(game, 1, rightOf(field), field.at - 10);
    const lagged = clickAt(game, 1, rightOf(field), field.at + 100, 150);
    const off = clickAt(game, 1, { x: 960, y: 520 }, field.at + 200);
    const miss = clickAt(game, 0, wrongOf(field), field.at + 200);
    const after = clickAt(game, 0, rightOf(field), field.at + 400);
    simulate(game, field.at + 400, field.until + 400);
    const missed = isDeepStrictEqual(miss, [{ kind: "sound", name: "miss", slot: 0 }]) && game.out.includes(0);
    check("a wrong pad locks you out of the round, the miss sound to you alone", missed && after.length === 0 && !game.found.includes(0) && game.points[0] === 0);
    check("a click before the field shows, lag capped at 150 ms, or off the pads is nothing", before.length === 0 && lagged.length === 0 && off.length === 0 && !game.out.includes(1) && !game.found.includes(1));

    const once = gameOf(2, 6);
    const onceField = toField(once, goAt);
    const first = clickAt(once, 0, rightOf(onceField), onceField.at + 300);
    const again = [clickAt(once, 0, rightOf(onceField), onceField.at + 400), clickAt(once, 0, wrongOf(onceField), onceField.at + 500)];
    simulate(once, onceField.at + 500, onceField.until + 400);
    check("one answer per player per round", first.length === 1 && again.every((effects) => effects.length === 0) && once.points[0] === 3 && !once.out.includes(0));
};

const endChecks = (check: Check) => {
    // Nobody Answers, Then A Click In Flight Arrives Late
    const quiet = gameOf(3, 9);
    const field = toField(quiet, goAt);
    simulate(quiet, field.at, field.until + 100);
    const inFlight = clickAt(quiet, 0, rightOf(field), field.until + 100, 120);
    const tooLate = clickAt(quiet, 1, rightOf(field), field.until + 120);
    simulate(quiet, field.until + 100, field.until + claimWindow + frame * 2);
    const ended = quiet.endedAt !== null && quiet.endedAt >= field.until + claimWindow && quiet.endedAt <= field.until + claimWindow + frame + 1;
    const revealed = quiet.endedAt!;
    const next = toField(quiet, revealed + frame);
    check(
        "a round ends after 5 s and the 150 ms wait, a click seen in time counts, the next shows after the reveal",
        ended && inFlight.length === 1 && tooLate.length === 0 && quiet.points[0] === 3 && field.until - field.at === roundFor && next.round === 2 && next.at === revealed + revealFor,
    );

    // Everyone Answered, A Wrong One Included, Or Everyone Present Did
    const pair = gameOf(2, 11);
    const paired = toField(pair, goAt);
    clickAt(pair, 0, rightOf(paired), paired.at + 300);
    clickAt(pair, 1, wrongOf(paired), paired.at + 400);
    simulate(pair, paired.at + 400, paired.at + 1000);
    const away = gameOf(3, 13);
    away.away = new Set([2]);
    const awayField = toField(away, goAt);
    clickAt(away, 0, rightOf(awayField), awayField.at + 300);
    clickAt(away, 1, rightOf(awayField), awayField.at + 400);
    simulate(away, awayField.at + 400, awayField.at + 1000);
    const early = (game: WordTrapGame, shown: Field) => game.endedAt !== null && game.endedAt >= shown.at + 400 + claimWindow && game.endedAt <= shown.at + 400 + claimWindow + frame + 1;
    check("a round ends once everyone present answered, right or wrong, away players never hold it up", early(pair, paired) && early(away, awayField) && pair.points[0] === 3 && pair.points[1] === 0 && away.points[1] === 2 && away.points[2] === 0);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 9, 2: 7 }, fastest: { 0: 412, 1: 655 } });
    const standings = WordTrap.standings(game);
    const order = [...standings].sort((first, second) => second.score - first.score).map((standing) => standing.slot);
    check("ranked by points, equal is a tie", order[0] === 1 && standings[0].score === standings[2].score);
    const award = WordTrap.award(game);
    check(
        "quick wit goes to the fastest right answer, in ms",
        award.title === "Quick Wit" &&
            award.lowest &&
            isDeepStrictEqual(award.entries, [
                { slot: 0, value: 412, text: "412 ms" },
                { slot: 1, value: 655, text: "655 ms" },
            ]),
    );
};

// Every Phase Drawn For A Finder, A Locked Out Player, One Still Thinking And A Watcher
const phaseChecks = (check: Check, fakeContext: () => FakeContext) => {
    const game = gameOf(3, 21);
    const positions = { 0: { x: 500, y: 800 }, 1: { x: 900, y: 800 }, 2: { x: 1300, y: 600 } };
    const faults: string[] = [];
    const drawAt = (phase: string, now: number) => {
        for (const you of [0, 1, 2, undefined]) {
            try {
                const context = fakeContext();
                WordTrap.draw(context, WordTrap.view(game), { now, positions, you });
                if (context.calls.count === 0) faults.push(`${phase} empty`);
            } catch (error) {
                faults.push(`${phase} ${error instanceof Error ? error.message : String(error)}`);
            }
        }
    };
    drawAt("countdown", goAt - 500);
    const field = toField(game, goAt);
    drawAt("fade in", field.at + 50);
    clickAt(game, 0, rightOf(field), field.at + 300);
    clickAt(game, 1, wrongOf(field), field.at + 350);
    drawAt("play", field.at + 400);
    simulate(game, field.at + 400, field.until + 400);
    drawAt("reveal", game.endedAt! + revealFor / 2);
    drawAt("fade out", game.nextAt - lead - 50);
    simulate(game, game.nextAt - lead, goAt + 120000);
    drawAt("done", goAt + 120000);
    check("every phase draws for a finder, a locked out player, one still thinking and a watcher", !faults.length && WordTrap.done(game, goAt + 120000), faults.slice(0, 3).join("; "));
};

// A Whole Bot Game: Misses, Someone Away, Every Page Drawn
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const slots = slotsOf(count);
    const bots = botsOf(game, slots, 4);
    const positions = Object.fromEntries(slots.map((slot) => [slot, { x: 300 + slot * 180, y: 800 }]));
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    const { effects, now: ended } = simulate(
        game,
        goAt - 1000,
        goAt + 120000,
        (now) => {
            game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 12000 ? [count - 1] : []);
            bots(now);
        },
        (now) => {
            if (Math.round(now / frame) % 6) return;
            const view = WordTrap.view(game);
            largest = Math.max(largest, JSON.stringify(view).length);
            if (!survivesJson(view)) faults.push("view");
            for (const you of [0, count - 1, 9]) {
                try {
                    const context = fakeContext();
                    WordTrap.draw(context, view, { now, positions, you });
                    calls += context.calls.count;
                    if (WordTrap.control().mode !== "point") faults.push("control");
                    WordTrap.scoreOf(view, you);
                } catch (error) {
                    faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
                }
            }
        },
    );
    if (!effects.every(survivesJson)) faults.push("effect");
    const scored = Object.values(game.points).reduce((sum, points) => sum + points, 0);
    const finished = WordTrap.done(game, ended) && game.round === rounds && WordTrap.standings(game).length === count && WordTrap.award(game).entries.length > 0;
    check(`a whole game with ${count} players runs, views and draws on every page`, !faults.length && finished && largest < 2000 && calls > 1000, faults.length ? [...new Set(faults)].join("; ") : `${scored} points, view ${largest} bytes, ${((ended - goAt) / 1000).toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    fieldChecks(check);
    sameChecks(check);
    leadChecks(check);
    raceChecks(check);
    lockChecks(check);
    endChecks(check);
    rankChecks(check);
    phaseChecks(check, fakeContext);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 8);
}

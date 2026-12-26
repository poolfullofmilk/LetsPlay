import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import DrawAndGuess, { type DrawAndGuessGame, chunkSize, clearBox, doodleOf, drawFor, holdLeast, inkOf, likeness, ownStrokes, padBoxes, revealFor, sheetOf, strokesOf, turnOf, wordsOf } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/DrawAndGuess.ts";
import { extend, mostInk, spacing } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Drawings.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { frame, goAt, slotsOf, survivesJson } from "../Shared.ts";
import { firstAfter, grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";

const gameOf = (count: number, seed: number): DrawAndGuessGame => DrawAndGuess.start(slotsOf(count), seeded(seed), goAt);
const middleOf = (box: { x: number; y: number; width: number; height: number }) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

const clickAt = (game: DrawAndGuessGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    DrawAndGuess.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects.length > 0;
};

const tickTo = (game: DrawAndGuessGame, from: number, to: number, positions: Positions = {}) => {
    for (let now = from; now < to; now += frame) DrawAndGuess.tick(game, now, positions, {}, []);
};

const toRound = (game: DrawAndGuessGame, from: number) => {
    const round = game.round;
    for (let now = from; now < from + 30000; now += frame) {
        DrawAndGuess.tick(game, now, {}, {}, []);
        if (game.round > round && game.turn) {
            const turn = game.turn;
            const right = turn.answers.indexOf(game.word);
            return { ...turn, right, wrong: (right + 1) % 4, guessers: game.slots.filter((slot) => !turn.artists.includes(slot)) };
        }
    }
    throw new Error("No Round Started");
};

const wordChecks = (check: Check) => {
    const kinds = Object.keys(wordsOf);
    const words = Object.values(wordsOf).flat().map((word) => [word, doodleOf(word)] as const);
    const lengths = words.map(([word, strokes]) => ({ word, spots: strokes.reduce((sum, stroke) => sum + stroke.map(({ x, y }) => ({ x: x * 4.7, y: y * 4.7 })).reduce(extend, [{ x: stroke[0].x * 4.7, y: stroke[0].y * 4.7 }]).length, 0) }));
    const long = lengths.filter(({ spots }) => spots > mostInk / 2);
    check("120 words or more, each once, a kind for every round of a game with six words at least, every one drawn with half the chalk", words.length >= 120 && new Set(words.map(([word]) => word)).size === words.length && kinds.length >= 10 && Object.values(wordsOf).every((kind) => kind.length >= 6) && !long.length, `${words.length} words, ${JSON.stringify(long)}`);
    const faults = new Set<string>();
    const places = [0, 0, 0, 0];
    for (let seed = 1; seed <= 400; seed++) {
        const kind = kinds[seed % kinds.length];
        const turn = turnOf(seeded(seed), [0], kind, 1000);
        if (turn.answers.length !== 4 || new Set(turn.answers).size !== 4 || !turn.answers.every((word) => wordsOf[kind].includes(word))) faults.add(turn.answers.join());
        places[turn.answers.indexOf(turn.word)] += 1;
    }
    check("four answers of one kind, the right one anywhere", !faults.size && Math.min(...places) > 60, `${places} ${[...faults][0] ?? ""}`);
    const lost = words.filter(([word, strokes]) => {
        const drawn = strokes.map((stroke) => stroke.map(({ x, y }) => ({ x: 40 + x * 5, y: y * 5 })));
        const rivals = Object.values(wordsOf).find((kind) => kind.includes(word))!;
        return rivals.some((rival) => rival !== word && likeness(rival, drawn) >= likeness(word, drawn));
    });
    check("a bot tells every word's drawing from the rest of its kind", !lost.length, lost.map(([word]) => word).join());
};

const teamChecks = (check: Check) => {
    const faults: string[] = [];
    for (let count = 2; count <= 10; count++) {
        const { teams } = gameOf(count, count);
        const times = count < 3 ? 3 : 2;
        const fair = slotsOf(count).every((slot) => teams.flat().filter((artist) => artist === slot).length === times);
        if (!fair || teams.some((team) => team.length !== (count > 4 ? 2 : 1) || new Set(team).size < team.length) || teams.length > 10) faults.push(`${count}: ${JSON.stringify(teams)}`);
    }
    check("everyone draws twice, three times with 2 players, two at a time from 5", !faults.length, faults.join());
    const long = gameOf(10, 6);
    for (let now = goAt; now < goAt + 250000 && !DrawAndGuess.done(long, now); now += frame) {
        DrawAndGuess.tick(long, now, {}, {}, []);
        if (long.turn && (long.turn.answers.length !== 4 || !long.turn.answers.includes(long.word))) faults.push(long.word);
    }
    check("no word is drawn twice in 10 rounds, each among four", !faults.length && long.drawn.length === 10 && new Set(long.drawn).size === 10, long.drawn.join());
    const game = gameOf(4, 3);
    const [first, second] = game.teams.flat();
    game.away = new Set([first]);
    const turn = toRound(game, goAt);
    check("an Away artist's round is skipped at once", game.round === 2 && turn.artists.join() === String(second) && turn.at === goAt + firstAfter);
    game.slots = game.slots.filter((slot) => slot !== second);
    tickTo(game, turn.at, turn.at + frame * 2);
    check("a round whose artists all left ends at once", game.endedAt !== null && game.endedAt < turn.at + frame * 2);
    const pair = gameOf(6, 4);
    const both = toRound(pair, goAt);
    pair.away = new Set([both.artists[0]]);
    tickTo(pair, both.at, both.at + 3000);
    check("with one of two artists gone the other draws on", pair.endedAt === null);
    const last = gameOf(3, 5);
    last.away = new Set(last.teams.flat());
    tickTo(last, goAt, goAt + 1000);
    check("a game with every artist Away is over, never stuck", DrawAndGuess.done(last, goAt + 1000) && last.turn === null && DrawAndGuess.view(last).turn === null);
};

const guessChecks = (check: Check) => {
    const game = gameOf(7, 12);
    const { artists, at, right, wrong, guessers, until } = toRound(game, goAt);
    clickAt(game, artists[0], middleOf(sheetOf({ artists }, artists[0])), at + 100);
    const early = clickAt(game, guessers[0], middleOf(padBoxes[right]), at + 100, 150);
    clickAt(game, guessers[0], middleOf(padBoxes[right]), at + 3000, 20);
    clickAt(game, guessers[1], middleOf(padBoxes[right]), at + 3050, 140);
    clickAt(game, guessers[2], middleOf(padBoxes[wrong]), at + 2000);
    const again = clickAt(game, guessers[2], middleOf(padBoxes[right]), at + 2500);
    clickAt(game, artists[1], middleOf(padBoxes[right]), at + 2500);
    const view = DrawAndGuess.view(game);
    const text = JSON.stringify({ ...view, turn: { ...view.turn, answers: [] } });
    const secrets = game.slots.map((slot) => DrawAndGuess.secret(game, slot));
    check("until the reveal only the artists know the word, the view saying no more than who guessed", !text.includes(game.word) && view.reveal === null && view.guessed.length === 3 && guessers.every((slot) => !JSON.stringify(secrets[slot]).includes(game.word)) && artists.every((slot) => JSON.stringify(secrets[slot]).includes(game.word)) && isDeepStrictEqual(secrets[guessers[2]], { guess: wrong }), text);
    check("one guess a round, final, never an artist's and never before the answers were seen", !early && !again && !game.guesses.some(({ slot }) => artists.includes(slot)));
    tickTo(game, at + 3100, until + grace - 1);
    const waited = game.endedAt === null;
    clickAt(game, guessers[3], middleOf(padBoxes[right]), until + 60, 100);
    tickTo(game, until + 60, until + grace + frame * 2);
    const reveal = DrawAndGuess.view(game).reveal;
    check("right guesses score 3, 2, then 1 by when each was seen, the artist a point for each, 3 at most, and nothing without a line", waited && isDeepStrictEqual(reveal, { right, picks: Object.fromEntries([[guessers[0], right], [guessers[1], right], [guessers[2], wrong], [guessers[3], right]]), gains: Object.fromEntries([[guessers[1], 3], [guessers[0], 2], [guessers[3], 1], [artists[0], 3]]) }), JSON.stringify(reveal));

    const quick = gameOf(3, 13);
    const round = toRound(quick, goAt);
    quick.away = new Set([round.guessers[1]]);
    clickAt(quick, round.guessers[0], middleOf(padBoxes[round.right]), round.at + 4000);
    tickTo(quick, round.at + 4000, round.at + 4100);
    const next = quick.endedAt === null ? null : toRound(quick, quick.endedAt + frame);
    check("a round ends as everyone present guessed, the next artist after the reveal", quick.endedAt === null && next !== null && round.until - round.at === drawFor && next.at >= round.at + 4000 + revealFor && next.at < round.at + 4100 + revealFor && next.artists[0] !== round.artists[0]);
    const award = DrawAndGuess.award(game);
    check("Crystal Ball goes to the quickest right guess", award.lowest && award.entries.length === 3 && Math.min(...award.entries.map((entry) => entry.value)) === 2910 && award.entries.some((entry) => entry.text === "2.9s"), JSON.stringify(award.entries));
    check("the blurb fits", DrawAndGuess.blurb.length <= 34);
};

const inkChecks = (check: Check) => {
    const game = gameOf(3, 21);
    const { artists, at } = toRound(game, goAt);
    const [artist] = artists;
    const sheet = sheetOf({ artists }, artist);
    const pen = game.pens[artist];
    const spot = { x: sheet.x + 100, y: sheet.y + 100 };
    const outside = clickAt(game, artist, { x: 5, y: 500 }, at + 100);
    const down = clickAt(game, artist, spot, at + 200);
    const double = clickAt(game, artist, spot, at + 200 + holdLeast - 10);
    tickTo(game, at + 300, at + 400, { [artist]: { x: sheet.x + 500, y: sheet.y + 100 } });
    const up = clickAt(game, artist, { x: sheet.x + 500, y: 5 }, at + 500);
    tickTo(game, at + 500, at + 600, { [artist]: { x: sheet.x + 900, y: sheet.y + 400 } });
    clickAt(game, artist, { x: sheet.x + 300, y: sheet.y + 300 }, at + 900);
    const [line, dot] = pen.strokes;
    check("a click puts the pen down on your own board, the next lifts it, as often as you like", !outside && down && !double && up && pen.strokes.length === 2 && dot.length === 1 && line[0].x === 100 && line.at(-1)!.y < spacing * 2 && line.every(({ x, y }) => x >= 0 && x <= 500 && y >= 0 && y <= 100), JSON.stringify(line.at(-1)));
    check("ink travels in chunks that join into the same lines again", isDeepStrictEqual(strokesOf(JSON.parse(JSON.stringify(inkOf(pen.strokes)))), pen.strokes) && Object.values(inkOf(pen.strokes)).every((chunk) => chunk.length <= chunkSize * 2));
    const cleared = clickAt(game, artist, middleOf(clearBox), at + 1200);
    check("Clear wipes the board and lifts the pen", cleared && !pen.strokes.length && !pen.down);

    clickAt(game, artist, spot, at + 1400);
    for (let index = 0; index < 200; index++) DrawAndGuess.tick(game, at + 1500 + index * frame, { [artist]: { x: sheet.x + (index % 2 ? 900 : 100), y: sheet.y + 100 } }, {}, []);
    const spent = pen.strokes.flat().length;
    check("the chalk runs out at 400 spots", spent >= mostInk && spent < mostInk + 60 && !pen.down && !clickAt(game, artist, spot, at + 6000), String(spent));

    const turn = game.turn!;
    const page = (now: number, clickedAt?: number, x = 300) => ({ now, clickedAt, positions: { [artist]: { x: sheet.x + x, y: sheet.y + 200 } } });
    const secret = { word: game.word, down: false, at: 0, strokes: 0 };
    const own = (now: number, clickedAt?: number, x?: number) => ownStrokes(turn, page(now, clickedAt, x), artist, secret, [[{ x: 1, y: 1 }]]);
    const before = own(at + 100).length;
    own(at + 120, at + 110);
    const drawn = own(at + 140, at + 110, 340);
    const lifted = own(at + 160, at + 150, 380);
    const wiped = ownStrokes(turn, { ...page(at + 300, at + 290), positions: { [artist]: middleOf(clearBox) } }, artist, secret, [[{ x: 1, y: 1 }]]);
    check("your own line shows and wipes at your click, before the host answers", before === 1 && drawn.length === 2 && drawn[1][0].x === 300 && drawn[1].at(-1)!.x === 340 && lifted[1].at(-1)!.x === 380 && !wiped.length, JSON.stringify([before, drawn, lifted, wiped]));
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const positions: Positions = {};
    const faults = new Set<string>();
    let [largest, busiest, sent, now, rights, guesses] = [0, 0, 0, goAt - 1000, 0, 0];
    let last: { [slot: string]: { [chunk: string]: number[] } } = {};
    const bots = slotsOf(count).map((slot) =>
        botOf(slot, count, (message) => {
            if (message.kind === "point") positions[slot] = { x: Number(message.x), y: Number(message.y) };
            else if (message.kind === "click") clickAt(game, slot, { x: Number(message.x), y: Number(message.y) }, now, slot * 15);
        }),
    );
    for (; now < goAt + 250000 && !DrawAndGuess.done(game, now); now += frame) {
        if (count > 3) game.away = new Set(now > goAt + 8000 && now < goAt + 14000 ? [1] : []);
        if (count > 3 && now > goAt + 30000) game.slots = game.slots.filter((slot) => slot !== 2);
        const effects: Effect[] = [];
        DrawAndGuess.tick(game, now, Object.fromEntries(Object.entries(positions).filter(([slot]) => !game.away?.has(Number(slot)))), {}, effects);
        const view = DrawAndGuess.view(game);
        if (!survivesJson(view) || !effects.every(survivesJson)) faults.add("lost in JSON");
        if (view.reveal && view.endedAt === Math.round(now)) {
            guesses += Object.keys(view.reveal.picks).length;
            rights += Object.values(view.reveal.picks).filter((pick) => pick === view.reveal!.right).length;
        }
        largest = Math.max(largest, JSON.stringify(view).length);
        const patch = Object.entries(view.inks).flatMap(([slot, ink]) => Object.entries(ink).filter(([chunk, spots]) => !isDeepStrictEqual(spots, last[slot]?.[chunk])));
        busiest = Math.max(busiest, JSON.stringify(patch).length);
        sent += patch.length ? JSON.stringify(patch).length : 0;
        last = view.inks;
        for (const [slot, bot] of bots.entries()) if (game.slots.includes(slot)) bot.step((page) => DrawAndGuess.bot(view, { ...page, secret: DrawAndGuess.secret(game, slot) }), DrawAndGuess.control(), positions, now);
        if (Math.round(now / frame) % 25) continue;
        for (const you of [0, 1, undefined]) {
            const context = fakeContext();
            DrawAndGuess.draw(context, view, { now, you, positions, secret: you === undefined ? undefined : DrawAndGuess.secret(game, you) });
            if (!context.calls.count) faults.add("drew nothing");
        }
    }
    const seconds = (now - goAt) / 1000;
    check(`${count} bots draw and guess a whole game on every page, the view small and its changes smaller`, !faults.size && DrawAndGuess.done(game, now) && seconds < 200 && largest < 8000 && busiest < 400 && rights > 0, `${seconds.toFixed(0)} s, ${rights} of ${guesses} right, points ${slotsOf(count).map((slot) => game.points[slot])}, view ${largest} bytes, ink ${busiest} at most and ${(sent / seconds / 1024).toFixed(1)} KB a second ${[...faults].join()}`);
};

export async function run({ check, fakeContext }: Harness) {
    wordChecks(check);
    teamChecks(check);
    guessChecks(check);
    inkChecks(check);
    for (const count of [2, 3, 6, 10]) wholeGame(check, fakeContext, count);
    const idle = gameOf(10, 2);
    let now = goAt;
    for (; now < goAt + 250000 && !DrawAndGuess.done(idle, now); now += frame) DrawAndGuess.tick(idle, now, {}, {}, []);
    check("a game nobody plays still ends, the first round announced 150 ms ahead", now - goAt < firstAfter + 10 * (drawFor + grace + revealFor) + 500 && now - goAt > lead, `${((now - goAt) / 1000).toFixed(0)} s`);
}

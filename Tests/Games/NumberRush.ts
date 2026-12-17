import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import NumberRush, { type Field, type NumberRushGame, countOf, figures, figuresFor, hitOf, kinds, revealFor, rounds, runOn, signFor, skyOf, spelt, starAt, starGap, stopFor, tailFor, timeFor } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/NumberRush.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { belowRound, boardHeight, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, playBots, slotsOf, sounds } from "../Shared.ts";

const gameOf = (count: number, seed: number, name?: string): NumberRushGame => {
    const game = NumberRush.start(slotsOf(count), seeded(seed), goAt);
    const kind = kinds.findIndex((one) => one.name === name);
    if (name) game.skies[0] = skyOf(seeded(seed), kind, figuresFor(kind)[0]);
    return game;
};

const clickAt = (game: NumberRushGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    NumberRush.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return sounds(effects);
};

const toRound = (game: NumberRushGame, from: number): Field => {
    const round = game.round;
    for (let now = from; now < from + 60000; now += frame) {
        NumberRush.tick(game, now, {}, {}, []);
        if (game.round > round && game.field) return game.field;
    }
    throw new Error("No Round Started");
};

const next = (game: NumberRushGame, slot: number, at: number, lag = 0) => {
    const field = game.field!;
    return clickAt(game, slot, starAt(field, game.runs[slot].hits, at - lag), at, lag);
};

const finish = (game: NumberRushGame, slot: number, at: number, lag = 0) => {
    const count = countOf(game.field!);
    let last = "";
    for (let hit = game.runs[slot].hits; hit < count; hit++) last = next(game, slot, at - (count - 1 - hit) * 20, lag);
    return last;
};

const valueOf = (name: string, mark: string): number => {
    if (name === "sums") return mark.includes("+") ? mark.split("+").map(Number).reduce((sum, part) => sum + part) : Number(mark.split("-")[0]) - Number(mark.split("-")[1]);
    if (/^[A-Z]$/.test(mark)) return mark.charCodeAt(0);
    return Number(mark);
};

const skyChecks = (check: Check) => {
    const faults: string[] = [];
    const orders: string[] = [];
    let [least, skies] = [Infinity, 0];
    for (const [kind, { name, way, like }] of kinds.entries())
        for (const figure of figuresFor(kind))
            for (let seed = 1; seed <= 2; seed++) {
                const sky = skyOf(seeded(seed * 71 + figure), kind, figure);
                const field = { ...sky, at: 0, until: timeFor(sky) };
                const count = countOf(sky);
                skies++;
                if (sky.marks.length !== field.stars.length || (like !== "size" && new Set(sky.marks).size !== sky.marks.length)) faults.push(`${name} says ${sky.marks}`);
                const values = sky.marks.slice(0, count).map((mark) => valueOf(name, mark));
                const toward = Math.sign(values[1] - values[0]);
                if (!["size", "words"].includes(like ?? "") && !["months", "words", "roman", "spelling"].includes(name) && values.some((value, place) => place && Math.sign(value - values[place - 1]) !== toward)) orders.push(`${name} goes ${sky.marks}`);
                if (like === "size" && field.stars.some(([, , size], place) => place && Math.sign(size - field.stars[place - 1][2]) !== (kinds[kind].sized ?? 0))) orders.push(name);
                for (const now of way ? [0, 4000, 11000, field.until] : [0]) {
                    const spots = field.stars.map((_, star) => starAt(field, star, now));
                    spots.forEach((spot, star) => {
                        const [, , size] = field.stars[star];
                        if (spot.y - size < belowRound - 6 || spot.y + size > boardHeight - hudHeight + 6 || spot.x - size < 30 || spot.x + size > 1890) faults.push(`${name} star ${star + 1} at ${spot.x.toFixed(0)}, ${spot.y.toFixed(0)}`);
                        if (hitOf(field, spot, now) !== star) faults.push(`${name} star ${star + 1} under another`);
                        for (let other = 0; other < star; other++) {
                            const far = apart(spot, spots[other]);
                            if (!way) least = Math.min(least, far);
                            if (far < size + field.stars[other][2]) faults.push(`${name} overlap ${far.toFixed(0)}`);
                        }
                    });
                }
            }
    check(`${skies} skies, every kind with every figure it can take, keep every star whole, apart and on the board`, !faults.length && least >= starGap - 1, faults.slice(0, 3).join("; ") || `${least.toFixed(0)} px apart at least`);
    check("the marks of every kind go one way, spoken sums, letters and sizes too", !orders.length, orders.slice(0, 3).join("; "));
    const named = figures.every(({ path, lines, dots, close }) => path.length >= 7 && close < path.length - 2 && [...path, ...lines.flat()].every(([x, y]) => x >= 0 && x <= 20 && y >= -2 && y <= 15) && dots.every((dot) => dot.length === 3 && dot.every(Number.isFinite)));
    check("24 kinds of round and 44 figures, each figure in a kind and each kind with five at least", kinds.length === 24 && figures.length === 44 && named && figures.every((_, figure) => kinds.some((_kind, kind) => figuresFor(kind).includes(figure))) && kinds.every((_, kind) => figuresFor(kind).length >= 5), kinds.map((_, kind) => figuresFor(kind).length).join());
    check("the 16 words to spell hold no letter twice", spelt.length === 16 && spelt.every((word) => new Set(word).size === word.length && [9, 10].includes(word.length)));
    const games = Array.from({ length: 80 }, (_, seed) => gameOf(2, seed + 1).skies);
    const fresh = games.every((list) => list.length === rounds && new Set(list.map((sky) => sky.kind)).size === rounds && new Set(list.map((sky) => sky.figure)).size === rounds && list.map((sky) => kinds[sky.kind].step).join() === "1,1,2,2,3,3");
    check("a game has six kinds and six figures, never one twice, and gets harder", fresh && new Set(games.flat().map((sky) => sky.kind)).size === kinds.length && new Set(games.flat().map((sky) => sky.figure)).size > 40);
    check("the same seed is the same night for everyone", isDeepStrictEqual(gameOf(2, 4).skies, gameOf(3, 4).skies) && !isDeepStrictEqual(gameOf(2, 4).skies, gameOf(2, 5).skies));
};

const clickChecks = (check: Check) => {
    const game = gameOf(3, 21, "up");
    NumberRush.tick(game, goAt + signFor - lead - 1, {}, {}, []);
    const hidden = NumberRush.view(game).field === null && NumberRush.view(game).sign === game.skies[0].sign;
    NumberRush.tick(game, goAt + signFor - lead, {}, {}, []);
    const field = NumberRush.view(game).field!;
    check("the order is said first, the sky reaches the view 150 ms before it shows", hidden && field.at === goAt + signFor);
    const early = next(game, 0, field.at + 20, 40);
    const empty = clickAt(game, 0, { x: 20, y: 200 }, field.at + 100);
    const first = next(game, 0, field.at + 200, 60);
    check("a click before the stars or on empty sky is nothing, the right star scores a point", early === "" && empty === "" && first === "pad0 0" && game.points[0] === 1 && game.runs[0].hits === 1 && game.runs[0].at === field.at + 140);
    const again = clickAt(game, 0, starAt(field, 0, 0), field.at + 300);
    const wrong = clickAt(game, 0, starAt(field, 7, 0), field.at + 500, 100);
    const stopped = next(game, 0, field.at + 400 + stopFor - 1);
    const after = next(game, 0, field.at + 400 + stopFor);
    check("a star you have is nothing, a wrong one stops your clicks for 0.6 s from when you clicked", again === "" && wrong === "miss 0" && stopped === "" && after === "pad1 0" && game.points[0] === 2 && game.runs[0].hits === 2);
    check("everyone finds their own way, every pointer hidden", game.runs[1].hits === 0 && next(game, 1, field.at + 900) === "pad0 1" && game.slots.every((slot) => NumberRush.marks(game)[slot]?.hidden === true));
    game.away = new Set([2]);
    check("someone away finds nothing", next(game, 2, field.at + 950) === "" && game.points[2] === 0);

    const half = gameOf(1, 5, "odd");
    const odd = toRound(half, goAt);
    check("only every other number counts, one of the rest is a wrong star", odd.stars.length === countOf(odd) * 2 - 1 && clickAt(half, 0, starAt(odd, countOf(odd), odd.at), odd.at + 100) === "miss 0" && odd.sign === "Odd Only");

    const turning = gameOf(1, 3, "turn");
    const sky = toRound(turning, goAt);
    const spot = starAt(sky, 0, sky.at + 10000);
    const far = sky.stars.map((_, star) => apart(starAt(sky, star, sky.at + 10000), starAt(sky, star, sky.at)));
    check("a turning star is hit where its player saw it", Math.max(...far) > 200 && clickAt(turning, 0, spot, sky.at + 10150, 150) === "pad0 0", `moved ${Math.max(...far).toFixed(0)} px in 10 s at most`);
};

const placeChecks = (check: Check) => {
    const game = gameOf(5, 8, "up");
    const field = toRound(game, goAt);
    const done = finish(game, 0, field.at + 9000);
    finish(game, 1, field.at + 9100, 150);
    finish(game, 2, field.at + 9500);
    finish(game, 3, field.at + 9600);
    next(game, 4, field.at + 9650);
    NumberRush.tick(game, field.at + 9500 + tailFor + grace - 10, {}, {}, []);
    const waits = game.endedAt === null;
    NumberRush.tick(game, field.at + 9500 + tailFor + grace, {}, {}, []);
    check("the first three by seen time get 5, 3 and 1 more, the round ending 2.5 s after the third", done === "finish 0" && waits && game.endedAt !== null && isDeepStrictEqual(game.times, { 0: 9000, 1: 8950, 2: 9500, 3: 9600 }) && isDeepStrictEqual(game.points, { 0: 14, 1: 16, 2: 12, 3: 11, 4: 1 }), JSON.stringify(game.points));
    const second = toRound(game, game.endedAt! + frame);
    check("the next sky shows once the reveal ends, everyone at the start", game.round === 2 && second.at === game.nextAt && revealFor > signFor + 2000 && Object.values(game.runs).every((run) => run.hits === 0));

    const quick = gameOf(4, 13, "down");
    const sky = toRound(quick, goAt);
    quick.away = new Set([2]);
    finish(quick, 0, sky.at + 7000);
    finish(quick, 1, sky.at + 8000);
    quick.slots = [0, 1, 2];
    NumberRush.tick(quick, sky.at + 8010, {}, {}, []);
    check("a round ends once everyone present is done, never waiting for away or gone players", quick.endedAt !== null && quick.points[0] === 16 && quick.points[1] === 14 && Object.keys(NumberRush.view(quick).runs).join() === "0,1,2");
    const slow = gameOf(2, 14, "even");
    const other = toRound(slow, goAt);
    next(slow, 0, other.at + 900);
    for (let now = other.at; now < other.until + grace + frame; now += frame) NumberRush.tick(slow, now, {}, {}, []);
    check("the time ends a round nobody finished, every star kept", slow.endedAt !== null && slow.endedAt >= other.until + grace && slow.points[0] === 1);
};

const pageChecks = (check: Check) => {
    const game = gameOf(2, 8, "up");
    const field = toRound(game, goAt);
    const view = NumberRush.view(game);
    const at = field.at + 500;
    const page = { now: at + 33, you: 0, clickedAt: at, pointer: starAt(field, 0, at) };
    const one = runOn(view, field, page);
    const two = runOn(view, field, { ...page, now: at + 180, clickedAt: at + 150, pointer: starAt(field, 1, at) });
    const wrong = runOn(view, field, { ...page, now: at + 280, clickedAt: at + 250, pointer: starAt(field, 5, at) });
    check("your star lights up at your click, a wrong one stops you at once", one?.hits === 1 && two?.hits === 2 && wrong?.hits === 2 && wrong.until === at + 250 + stopFor && wrong.wrong === 5);
    next(game, 0, at + 60, 55);
    const answered = runOn(NumberRush.view(game), field, { ...page, now: at + 290, clickedAt: at + 250 });
    const lost = runOn(view, field, { ...page, now: at + 1400, clickedAt: at + 250 });
    check("the host's answer takes the place of your guess, a click it never heard is taken back", answered?.hits === 2 && lost?.hits === 0 && runOn(view, field, { ...page, you: undefined }) === undefined);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 47, 1: 62, 2: 47 }, fastest: { 1: 640, 2: 910 } });
    const award = NumberRush.award(game);
    const entries = [{ slot: 1, value: 640, text: "0.6s a Star" }, { slot: 2, value: 910, text: "0.9s a Star" }];
    check("ranked by points, Stargazer to the fastest finished round", NumberRush.standings(game).map((standing) => standing.score).join() === "47,62,47" && award.title === "Stargazer" && award.lowest && isDeepStrictEqual(award.entries, entries) && NumberRush.resultOf(game, 1) === "62 Points");
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number, shortest: number, longest: number) => {
    const game = gameOf(count, 30 + count);
    let [finishes, counted] = [0, 0];
    const act = (now: number) => {
        if (game.endedAt !== null && counted !== game.round) {
            counted = game.round;
            finishes += Object.keys(game.times).length;
        }
        if (count < 3) return;
        game.away = new Set(now > goAt + 8000 && now < goAt + 20000 ? [1] : []);
        if (now > goAt + 60000) game.slots = game.slots.filter((slot) => slot !== 2);
    };
    const { ended, largest, calls, faults } = playBots(NumberRush, game, 30 + count, { fakeContext, act });
    const points = game.slots.map((slot) => game.points[slot]);
    const length = (ended - goAt) / 1000;
    check(`a whole game of ${count} bots runs, draws on every page and finds its way`, !faults.length && game.round === rounds && finishes >= 6 && largest < 4000 && calls > 1000 && length > shortest && length < longest && Math.min(...points) > 25 && new Set(points).size > 1, faults[0] ?? `${Math.min(...points)} to ${Math.max(...points)} points, ${finishes} rounds finished, view ${largest} bytes, ${length.toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    skyChecks(check);
    clickChecks(check);
    placeChecks(check);
    pageChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2, 80, 130);
    wholeGame(check, fakeContext, 10, 70, 125);
}

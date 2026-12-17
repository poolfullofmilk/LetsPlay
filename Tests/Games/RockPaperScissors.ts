import { isDeepStrictEqual } from "node:util";
import type { Effect, Lags, MiniGame, Position, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import RockPaperScissors, { beats, cooldown, everyFor, guideOf, length, paper, rock, type RockPaperScissorsGame, type RockPaperScissorsView, safeFor, scissors, settleFor, solidsOf, startsOf, strongerThan, stunFor, warnFor, yards } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/RockPaperScissors.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { runnerRadius, shoveSpeed, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { average, type Check, type FakeContext, frame, goAt, type Harness, runBots, slotsOf, sounds, spotsOf, survivesJson } from "../Shared.ts";
import { walkFrom } from "./BalloonBash.ts";

const gameOf = (count: number, seed = 1): RockPaperScissorsGame => RockPaperScissors.start(slotsOf(count), seeded(seed), goAt, spotsOf(slotsOf(count)), new Set());
const module: MiniGame<RockPaperScissorsGame, RockPaperScissorsView> = RockPaperScissors;

const tickAt = (game: RockPaperScissorsGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    RockPaperScissors.tick(game, now, positions, lags, effects);
    return effects;
};

const beside = (apart = 20, dashing?: boolean): { [slot: number]: Position } => ({ 0: { x: 900, y: 500, dashing }, 1: { x: 900 + apart, y: 500 } });
const early = goAt + 1000;

const signChecks = (check: Check) => {
    const spreads = [2, 3, 4, 7, 10].map((count) => [1, 2, 3, 4, 5].map((seed) => [rock, paper, scissors].map((sign) => Object.values(gameOf(count, seed).signs).filter((held) => held === sign).length)));
    check("signs are dealt as evenly as the count allows, never all alike", spreads.flat().every((counts) => Math.max(...counts) - Math.min(...counts) <= 1 && counts.filter((held) => held > 0).length > 1), JSON.stringify(spreads.map((each) => each[0])));
    check("rock beats scissors beats paper beats rock", beats(rock, scissors) && beats(scissors, paper) && beats(paper, rock) && !beats(scissors, rock) && !beats(rock, rock) && strongerThan(rock) === paper);
    const [one, other] = [gameOf(3, 9), gameOf(3, 9)];
    for (const game of [one, other]) runBots(module, game, 3);
    check("the same seed plays the same game", isDeepStrictEqual(one.points, other.points) && isDeepStrictEqual(one.signs, other.signs) && Object.values(one.points).some((points) => points > 0), JSON.stringify(one.points));
};

const yardChecks = (check: Check) => {
    const dealt = Array.from({ length: 400 }, (_, seed) => gameOf(6, seed)).map(({ yard, turn, ground }) => `${yard} ${turn} ${ground}`);
    const kinds = yards.map(({ solids }) => [...new Set(solids.map(({ kind }) => kind))].sort().join());
    check("12 playgrounds of 12 things to run round, each mirrored four ways on four floors, and the seed deals them all", yards.length === 12 && new Set(kinds).size === 12 && new Set(yards.flatMap(({ solids }) => solids.map(({ kind }) => kind))).size === 12 && new Set(dealt).size > 145, `${new Set(dealt).size} of 192`);
    const faults = [...yards.keys()].flatMap((yard) => {
        const walls = RockPaperScissors.control(RockPaperScissors.view({ ...gameOf(2), yard, turn: 0 }, goAt), 0).walls ?? [];
        const starts = startsOf(slotsOf(10), { yard, turn: 0 });
        const { pockets, reaches } = walkFrom(starts[0], walls);
        const crowded = [0, 1, 2, 3].flatMap((turn) => [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((count) => Object.values(startsOf(slotsOf(count), { yard, turn })).some((spot) => touchesAny(spot, runnerRadius + 20, solidsOf({ yard, turn })))));
        const bare = [0, 1, 2, 3].filter((turn) => !guideOf({ yard, turn }));
        return pockets || crowded.length || bare.length || !Object.values(starts).every(reaches) ? [`${yard}: ${pockets} shut off, ${crowded.join(" ")} crowded, ${bare.join(" ")} without the circle`] : [];
    });
    check("in every playground all ground is joined, 2 to 10 start clear and the circle of what beats what has room", !faults.length, faults.join("; "));
};

const catchChecks = (check: Check) => {
    const game = gameOf(2);
    game.signs = { 0: rock, 1: scissors };
    const effects = tickAt(game, early, beside());
    const stun = effects.find((effect) => effect.kind === "stun");
    check("touching who your sign beats pays 1 and they come back as the sign that beats yours", game.points[0] === 1 && game.points[1] === 0 && game.signs[0] === rock && game.signs[1] === paper && sounds(effects) === "tag 0,drop 1", sounds(effects));
    check("whoever is caught is pushed off and stunned 0.6 s, seen on every page", stun?.slot === 1 && stun.until === early + stunFor && effects.some((effect) => effect.kind === "push" && effect.slot === 1 && effect.x > 0) && RockPaperScissors.marks(game, early + 10)[1]?.stunned === true && !RockPaperScissors.marks(game, early + stunFor)[1] && stunFor === 600);
    tickAt(game, early + stunFor - 20, beside());
    const held = game.points[1];
    tickAt(game, early + stunFor + 20, beside());
    check("the stunned catch nobody, then revenge is on", held === 0 && game.points[1] === 1 && game.signs[0] === scissors, `${game.points[0]} and ${game.points[1]}`);

    const safe = gameOf(3);
    safe.signs = { 0: rock, 1: scissors, 2: scissors };
    tickAt(safe, early, { ...beside(), 2: { x: 300, y: 900 } });
    const again = { 1: { x: 920, y: 500 }, 2: { x: 930, y: 500 } };
    tickAt(safe, early + safeFor - 50, again);
    const kept = safe.points[2] === 0;
    tickAt(safe, early + safeFor + 20, again);
    check("a shield keeps the caught safe for 1.5 s", kept && safe.points[2] === 1 && safeFor === 1500);

    const alike = gameOf(3);
    alike.signs = { 0: rock, 1: rock, 2: paper };
    const bumped = tickAt(alike, early, { ...beside(), 2: { x: 300, y: 900 } });
    const shoved = tickAt(alike, early + 1000, { ...beside(20, true), 2: { x: 300, y: 900 } });
    check("the same sign only bumps and a dash shoves", !alike.points[0] && !alike.points[1] && bumped.filter((effect) => effect.kind === "push").length === 2 && shoved.some((effect) => effect.kind === "push" && effect.slot === 1 && effect.x === shoveSpeed) && RockPaperScissors.marks(alike, early + 1010)[1]?.stunned === true);

    const dashing = gameOf(2);
    dashing.signs = { 0: rock, 1: scissors };
    tickAt(dashing, early, { 0: { x: 960, y: 500, dashing: true, from: { x: 880, y: 500 } }, 1: { x: 920, y: 524 } });
    check("a dash catches whoever it runs past, every 2.5 s", dashing.points[0] === 1 && RockPaperScissors.control(RockPaperScissors.view(dashing, early), 0).dash.cooldown === cooldown && cooldown === 2500);

    const close = gameOf(3);
    close.signs = { 0: rock, 1: rock, 2: scissors };
    tickAt(close, early, { 0: { x: 880, y: 500 }, 1: { x: 915, y: 500 }, 2: { x: 900, y: 500 } });
    check("the nearer of two takes a catch, only once", close.points[1] === 1 && close.points[0] === 0);
};

const dealChecks = (check: Check) => {
    const counted = [2, 3, 10].map((count) => {
        const game = gameOf(count);
        const changes: number[] = [];
        let warned: number[] = [];
        let shown = JSON.stringify(game.signs);
        let leaked = 0;
        for (let now = goAt; now < game.endsAt; now += frame) {
            warned = [...warned, ...tickAt(game, now, spotsOf(slotsOf(count))).flatMap((effect) => (effect.kind === "sound" && effect.name === "flip" ? [effect.at! - now] : []))];
            if (RockPaperScissors.view(game, now).next && now < game.dealAt - lead) leaked++;
            if (JSON.stringify(game.signs) !== shown) changes.push(now - goAt);
            shown = JSON.stringify(game.signs);
        }
        return { count, changes, warned, leaked };
    });
    check("fresh signs every 12 s, every 6 s for two, the cue 1.5 s ahead", counted.every(({ count, changes, warned }) => changes.length === (count > 2 ? 5 : 10) && changes.every((at, place) => Math.abs(at - everyFor(count) * (place + 1)) < frame + 1) && warned.every((ahead) => ahead > warnFor - frame && ahead <= warnFor)), counted.map(({ count, changes }) => `${count}: ${changes.map((at) => (at / 1000).toFixed(1)).join(" ")}`).join("; "));
    check("the new signs reach the view 150 ms ahead and no sooner", counted.every(({ leaked }) => leaked === 0));

    const game = gameOf(3);
    const apart = spotsOf(slotsOf(3));
    const dealAt = game.dealAt;
    const slow = { 0: 66, 1: 166, 2: 66 };
    for (let now = dealAt - 200; now < dealAt + 90; now += frame) tickAt(game, now, apart, slow);
    const waited = game.next !== null && game.dealAt === dealAt;
    tickAt(game, dealAt + 101, apart, slow);
    check("a deal counts once the slowest page shows it, 100 ms later", waited && game.next === null && game.dealAt === dealAt + everyFor(3));
    game.signs = { 0: rock, 1: scissors, 2: paper };
    const far = { ...beside(), 2: { x: 300, y: 900 } };
    tickAt(game, dealAt + settleFor - 20, far);
    const early = game.points[0];
    tickAt(game, dealAt + settleFor + 20, far);
    check("nobody is caught in the first 0.5 s of new signs", early === 0 && game.points[0] === 1 && settleFor === 500);

    const same = gameOf(4);
    same.signs = { 0: rock, 1: rock, 2: paper, 3: scissors };
    same.slots = [0, 1];
    for (let now = goAt + 1000; now < goAt + 1000 + warnFor + 60; now += frame) tickAt(same, now, { 0: { x: 300, y: 300 }, 1: { x: 900, y: 900 } });
    check("when everyone left is alike the next deal comes at once", same.signs[0] !== same.signs[1] && same.dealAt > goAt + 1000 + warnFor);
};

const roundChecks = (check: Check) => {
    const game = gameOf(3);
    game.signs = { 0: rock, 1: scissors, 2: paper };
    game.away = new Set([1]);
    tickAt(game, early, { 0: { x: 900, y: 500 } });
    const view = RockPaperScissors.view(game, early);
    check("an Away player is neither caught nor shown with a sign", game.points[0] === 0 && view.signs[1] === undefined && view.signs[0] === rock);
    game.slots = [0, 2];
    game.away = new Set();
    tickAt(game, early + 100, { 0: { x: 900, y: 500 } });
    check("a leaver is gone from the signs and the scores", RockPaperScissors.view(game, early + 100).signs[1] === undefined && RockPaperScissors.standings(game).length === 2);

    const grudge = gameOf(3);
    grudge.signs = { 0: rock, 1: scissors, 2: paper };
    const still = { ...beside(), 2: { x: 300, y: 900 } };
    tickAt(grudge, early, still);
    tickAt(grudge, early + 700, still);
    const award = RockPaperScissors.award(grudge);
    check("Grudge Holder counts catches of whoever caught you last", award.title === "Grudge Holder" && award.entries.map((entry) => `${entry.slot} ${entry.text}`).join() === "1 1 Payback", JSON.stringify(award.entries));
    Object.assign(grudge.points, { 0: 4, 1: 1, 2: 9 });
    check("ranked by points and over at 65 s", RockPaperScissors.standings(grudge).map(({ score }) => score).join() === "4,1,9" && RockPaperScissors.resultOf(grudge, 1) === "1 Point" && RockPaperScissors.scoreOf(RockPaperScissors.view(grudge, early), 2) === "9" && !RockPaperScissors.done(grudge, goAt + length - 1) && RockPaperScissors.done(grudge, goAt + length) && length === 65000);

    const rows = [2, 6, 10].map((count) => {
        const played = { ...gameOf(count), endsAt: goAt + 20000 };
        runBots(module, played, 2);
        const points = Object.values(played.points);
        return { count, each: average(points), least: Math.min(...points) };
    });
    check("bots catch each other with 2, 6 and 10 players", rows.every(({ each, least }) => each > 3 && each < 20 && least > 0), rows.map(({ count, each }) => `${count}: ${each.toFixed(1)} each`).join("; "));
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    const faults: string[] = [];
    const seen = { catches: 0, shields: 0, warned: 0, next: 0 };
    let largest = 0;
    let index = 0;
    const game = { ...gameOf(10, 4), endsAt: goAt + 14000 };
    const drawAt = (now: number, positions: Positions) => {
        const view = RockPaperScissors.view(game, now);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(RockPaperScissors.marks(game, now))) faults.push(`view at ${now.toFixed(0)}`);
        if (view.catches.length) seen.catches++;
        if (Object.keys(view.safe).length) seen.shields++;
        if (now >= view.dealAt - warnFor) seen.warned++;
        if (view.next) seen.next++;
        RockPaperScissors.draw(fakeContext(), view, { now, positions, you: [0, 7, undefined][index % 3] });
    };
    try {
        drawAt(goAt - 2000, {});
        for (const yard of yards.keys()) RockPaperScissors.draw(fakeContext(), { ...RockPaperScissors.view(game, goAt), yard, ground: yard % 4 }, { now: goAt, positions: spotsOf(slotsOf(10)), you: 0 });
        runBots(module, game, 8, (now, positions) => {
            if (index++ % 13 === 0) drawAt(now, positions);
        });
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("views survive JSON and stay small, and every playground and moment draws", !faults.length && largest < 2500 && Object.values(seen).every((count) => count > 0), faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${JSON.stringify(seen)}`);
};

export async function run({ check, fakeContext }: Harness) {
    signChecks(check);
    yardChecks(check);
    catchChecks(check);
    dealChecks(check);
    roundChecks(check);
    drawChecks(check, fakeContext);
}

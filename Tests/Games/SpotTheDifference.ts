import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import SpotTheDifference, { type Pair, type SpotTheDifferenceGame, areaOf, changeAt, corners, differencesIn, isPlain, kinds, leastApart, lockFor, middleOf, pairOf, picture, roundFor, rounds, scenes, sideOf, thingsIn } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/SpotTheDifference.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { firstAfter, grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { boardHeight, revealFor } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, playBots, slotsOf, sounds } from "../Shared.ts";

const gameOf = (count: number, seed: number): SpotTheDifferenceGame => SpotTheDifference.start(slotsOf(count), seeded(seed), goAt);

const tickAt = (game: SpotTheDifferenceGame, now: number) => {
    const effects: Effect[] = [];
    SpotTheDifference.tick(game, now, {}, {}, effects);
    return effects;
};

const opened = (count: number, seed: number) => {
    const game = gameOf(count, seed);
    tickAt(game, goAt + firstAfter - lead + 1);
    return { game, pair: game.pair! };
};

const clickAt = (game: SpotTheDifferenceGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    SpotTheDifference.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

const spotOf = (pair: Pair, change: number, side: 0 | 1): Point => {
    const { x, y } = middleOf(pair.changes[change]);
    return { x: corners[side].x + x, y: corners[side].y + y };
};

const plainSpot = (pair: Pair): Point => {
    for (let y = 20; y < picture.height; y += 20) for (let x = 20; x < picture.width; x += 20) if (changeAt(pair, { x, y }) < 0) return { x: corners[0].x + x, y: corners[0].y + y };
    throw new Error("No Plain Spot");
};

const pairChecks = (check: Check) => {
    const faults: string[] = [];
    const ways = new Set<string>();
    const seen = new Set<string>();
    let closest = Infinity;
    let alike = 0;
    for (const scene of scenes.keys()) {
        let before = "";
        for (let seed = 1; seed <= 12; seed++) {
            const round = 1 + (seed % rounds);
            const pair = pairOf(seeded(seed * 31 + scene), scene, round, 0);
            const [left, right] = [sideOf(pair, "left"), sideOf(pair, "right")];
            const same = left.filter((thing) => right.some((other) => isDeepStrictEqual(thing, other))).length;
            for (const thing of [...left, ...right]) seen.add(thing.what);
            if (pair.changes.length !== differencesIn(round) || same !== pair.things.length || same !== thingsIn(round) - differencesIn(round) || !isPlain(pair)) faults.push(`scene ${scene} seed ${seed}`);
            for (const { left: one, right: other } of pair.changes) ways.add(!one ? "new" : !other ? "gone" : one.tone !== other.tone ? "tone" : one.turned !== other.turned ? "turned" : one.size !== other.size ? "size" : "nothing");
            const middles = pair.changes.map(middleOf);
            middles.forEach((middle, index) => middles.slice(index + 1).forEach((next) => (closest = Math.min(closest, Math.hypot(middle.x - next.x, middle.y - next.y)))));
            if (pair.changes.some((change, index) => changeAt(pair, middleOf(change)) !== index)) faults.push(`scene ${scene} seed ${seed} answers another`);
            const filled = left.map((thing) => thing.what).sort().join();
            if (filled === before) alike++;
            before = filled;
        }
    }
    check("every pair of every scene differs in 4 or 5 plain places and nowhere else, in all five ways", !faults.length && [...ways].sort().join() === "gone,new,size,tone,turned", faults.slice(0, 2).join("; ") || `${thingsIn(1)} to ${thingsIn(rounds)} things a picture`);
    check("a scene is filled differently each time, from more things than it shows, and every thing turns up", alike === 0 && scenes.every((scene) => scene.places.length > thingsIn(rounds)) && seen.size === Object.keys(kinds).length, `${scenes.length} scenes, ${seen.size} things`);
    let repeats = 0;
    for (let seed = 1; seed <= 60; seed++) if (new Set(gameOf(6, seed).scenes).size !== rounds) repeats++;
    check("no scene comes back within a game, from a pool of 20, perhaps mirrored", !repeats && scenes.length >= 20);
    check("two differences stand 150 px apart or more", closest >= leastApart, `${closest.toFixed(0)} px`);
    const placed = scenes.flatMap((scene) => scene.places).every(([oneOf, x, y]) => oneOf.split(" ").every((what) => kinds[what]) && x > 0 && x < picture.width && y > 0 && y <= picture.height);
    const clear = corners.every(({ x, y }) => x >= 48 && y >= 140 && y + picture.height < boardHeight - 180) && corners[0].x + picture.width < corners[1].x;
    check("both pictures lie clear of the bars and the round text", placed && clear);
    check("the same seed paints the same pair", isDeepStrictEqual(pairOf(seeded(4), 2, 1, 0), pairOf(seeded(4), 2, 1, 0)) && !isDeepStrictEqual(pairOf(seeded(4), 2, 1, 0), pairOf(seeded(5), 2, 1, 0)));
};

const roundChecks = (check: Check) => {
    const game = gameOf(3, 6);
    tickAt(game, goAt + firstAfter - lead - 1);
    const early = game.pair;
    const heard = tickAt(game, goAt + firstAfter - lead + 1);
    const pair = game.pair!;
    check("a pair reaches the view 150 ms before it shows, the first 600 ms after go", early === null && pair.at === goAt + firstAfter && pair.until === pair.at + roundFor && heard.some((effect) => effect.kind === "sound" && effect.at === pair.at));
    tickAt(game, pair.until + grace - 1);
    const open = game.endedAt === null && SpotTheDifference.view(game).endsAt === pair.until;
    tickAt(game, pair.until + grace + 1);
    const ended = game.endedAt!;
    check("a round ends 14 s after it shows with the 150 ms wait, then 1.5 s of rings", open && ended === pair.until + grace + 1 && SpotTheDifference.view(game).endsAt === null && game.nextAt === ended + revealFor);
    tickAt(game, game.nextAt - lead + 1);
    check("the next round brings another scene with nothing found", game.round === 2 && game.pair!.scene !== pair.scene && !Object.keys(game.found).length && game.scenes.length === rounds);

    const quick = opened(2, 8);
    for (let change = 0; change < differencesIn(1); change++) clickAt(quick.game, change % 2, spotOf(quick.pair, change, 0), quick.pair.at + 1000 + change * 100);
    tickAt(quick.game, quick.pair.at + 1300 + grace - 1);
    const waits = quick.game.endedAt === null;
    tickAt(quick.game, quick.pair.at + 1300 + grace + 1);
    check("a round ends 150 ms after the last is found", waits && quick.game.endedAt !== null && quick.game.most[0] === 2 && quick.game.most[1] === 2);
};

const clickChecks = (check: Check) => {
    const { game, pair } = opened(3, 21);
    const early = clickAt(game, 0, spotOf(pair, 0, 0), pair.at + 20, 30);
    const [left, right] = [clickAt(game, 0, spotOf(pair, 0, 0), pair.at + 500), clickAt(game, 1, spotOf(pair, 1, 1), pair.at + 500)];
    const again = clickAt(game, 2, spotOf(pair, 0, 1), pair.at + 900);
    check("a difference pays 1 in either picture, once", !early.length && sounds([...left, ...right]) === "ding 0,ding 1" && !again.length && isDeepStrictEqual(game.points, { 0: 1, 1: 1, 2: 0 }));
    const { x, y, width } = areaOf(pair.changes[2]);
    check("a click counts up to 14 px outside it", changeAt(pair, { x: x - 13, y: y + 20 }) === 2 || changeAt(pair, { x: x + width + 13, y: y + 20 }) === 2);

    const miss = clickAt(game, 2, plainSpot(pair), pair.at + 1000, 40);
    const locked = clickAt(game, 2, spotOf(pair, 2, 0), pair.at + 960 + lockFor - 1);
    const free = clickAt(game, 2, spotOf(pair, 2, 0), pair.at + 960 + lockFor + 1);
    const beside = clickAt(game, 2, { x: 20, y: 900 }, pair.at + 2100);
    check("anywhere else in a picture stops your clicks 1 s, outside them is nothing", sounds(miss) === "miss 2" && !locked.length && free.length === 1 && !beside.length);

    const race = opened(3, 22);
    const spot = spotOf(race.pair, 0, 0);
    clickAt(race.game, 0, spot, race.pair.at + 1000, 16);
    const late = clickAt(race.game, 1, spot, race.pair.at + 1040, 40);
    const sooner = clickAt(race.game, 2, spot, race.pair.at + 1080, 120);
    check("the first by seen time gets it, whoever's click lands first", !late.length && sooner.length === 1 && isDeepStrictEqual(race.game.points, { 0: 0, 1: 0, 2: 1 }) && race.game.found[0].slot === 2 && race.game.inRound[2] === 1);
    race.game.away = new Set([1]);
    check("an away player finds nothing", !clickAt(race.game, 1, spotOf(race.pair, 1, 0), race.pair.at + 1500).length);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 12, 2: 1 }, most: { 0: 2, 1: 4, 2: 1 } });
    const award = SpotTheDifference.award(game);
    const told = award.title === "Nitpicker" && isDeepStrictEqual(award.entries, [{ slot: 0, value: 2, text: "2 in One Round" }, { slot: 1, value: 4, text: "4 in One Round" }]);
    check("ranked by points, Nitpicker to the most found in one round, 2 at least", told && SpotTheDifference.standings(game).map((standing) => standing.score).join() === "7,12,1" && SpotTheDifference.resultOf(game, 2) === "1 Point");
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const { ended, largest, calls, faults } = playBots(SpotTheDifference, game, count, {
        fakeContext,
        act: (now) => {
            game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
            if (count > 2 && now > goAt + 20000) game.slots = game.slots.filter((slot) => slot !== 1);
        },
    });
    const scores = SpotTheDifference.standings(game).map((standing) => standing.score);
    const total = scores.reduce((sum, score) => sum + score, 0);
    check(
        `a whole game with ${count} players runs, views and draws on every page`,
        !faults.length && SpotTheDifference.done(game, ended) && game.round === rounds && largest < 8000 && calls > 1000 && total > 10 && total <= rounds * 5 && ended - goAt > 50000 && ended - goAt < rounds * (roundFor + grace + revealFor) + firstAfter + frame * 10 && Object.values(SpotTheDifference.marks(game)).every((mark) => mark.hidden),
        faults.length ? faults.join("; ") : `${scores.join()} points, view ${largest} bytes, ${((ended - goAt) / 1000).toFixed(1)} s`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    pairChecks(check);
    roundChecks(check);
    clickChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

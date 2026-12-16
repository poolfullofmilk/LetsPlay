// Meteor Shower, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Harness, Check, FakeContext } from "../games.ts";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import MeteorShower, { type Meteor, type MeteorShowerGame, aimShare, bigShare, blockFor, judgeWindow, kinds, length, perPlayer, rateAt, rates, safeFor, shortest, spawnLead, stunFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/MeteorShower.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { runnerRadius, runnerSpeed, sweep } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, boardWidth, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const reach = kinds.normal.radius + runnerRadius;
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const near = (value: number, wanted: number, share: number) => Math.abs(value - wanted) <= wanted * share;

// Start Spots On A Ring, As Cursor Party Gives Them
const spotsOf = (slots: number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );

const gameOf = (count: number, seed = 1): MeteorShowerGame => {
    const slots = [...Array(count).keys()];
    return MeteorShower.start(slots, seeded(seed), goAt, spotsOf(slots));
};

// Only The Meteors A Check Places Fall
const quietGame = (count: number) => {
    const game = gameOf(count);
    game.nextAt = Infinity;
    return game;
};

const place = (game: MeteorShowerGame, x: number, y: number, lands: number) => {
    const meteor: Meteor = { id: game.nextId++, x, y, radius: kinds.normal.radius, shows: lands - kinds.normal.warning, lands, judged: [] };
    game.meteors.push(meteor);
};

// Steps The Module 60 Times A Second, Keeping Effects
const simulate = (game: MeteorShowerGame, from: number, to: number, positionsAt: (now: number) => Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) MeteorShower.tick(game, now, positionsAt(now), lags, effects);
    return effects;
};

// Runners Heading For Random Spots At Full Speed, Never Dodging
const wanderers = (count: number, seed: number) => {
    const random = seeded(seed);
    const spotIn = () => ({ x: between(random, 40, boardWidth - 40), y: between(random, hudHeight + 40, boardHeight - hudHeight - 40) });
    const runners = [...Array(count).keys()].map(() => ({ ...spotIn(), goal: spotIn() }));
    return (): Positions => {
        for (const runner of runners) {
            const distance = Math.hypot(runner.goal.x - runner.x, runner.goal.y - runner.y);
            const travel = Math.min(distance, (runnerSpeed * frame) / 1000);
            if (distance > 0) Object.assign(runner, { x: runner.x + ((runner.goal.x - runner.x) / distance) * travel, y: runner.y + ((runner.goal.y - runner.y) / distance) * travel });
            if (distance <= travel) runner.goal = spotIn();
        }
        return Object.fromEntries(runners.map((runner, slot) => [slot, { x: runner.x, y: runner.y }]));
    };
};

// Plays A Whole Game, Noting Falling Meteors And Close Calls
const play = (game: MeteorShowerGame, positionsAt: (now: number) => Positions) => {
    const spawned: { meteor: Meteor; at: number; falling: Meteor[] }[] = [];
    let close = 0;
    for (let now = goAt; now < game.endsAt; now += frame) {
        const positions = positionsAt(now);
        const known = game.nextId;
        const falling = game.meteors.filter((meteor) => meteor.lands > now);
        MeteorShower.tick(game, now, positions, {}, []);
        for (const meteor of game.meteors) {
            if (meteor.id >= known) spawned.push({ meteor, at: now, falling });
            if (meteor.lands > now || meteor.lands <= now - frame) continue;
            close += game.slots.filter((slot) => positions[slot] && Math.hypot(positions[slot].x - meteor.x, positions[slot].y - meteor.y) < meteor.radius + runnerRadius + 120).length;
        }
    }
    return { spawned, close };
};

// A Star Shields Its First Finder From One Hit
const starChecks = (check: Check) => {
    const game = quietGame(3);
    game.nextStar = 5000;
    const far = { 0: { x: 100, y: 500 }, 1: { x: 1800, y: 900 }, 2: { x: 960, y: 900 } };
    simulate(game, 4990, 5050, () => far);
    const star = game.star!;
    const onIt = { ...far, 1: { x: star.x, y: star.y } };
    simulate(game, 5050, star.lands - 20, () => onIt);
    const early = Object.keys(game.shielded).length;
    game.nextStar = Infinity;
    simulate(game, star.lands - 20, star.lands + 50, () => onIt);
    check("a star shields the first to touch it, only once it has landed", early === 0 && game.shielded[1] === true && game.star?.by === 1 && star.lands < star.until);
    place(game, star.x, star.y, star.lands + 400);
    place(game, star.x, star.y, star.lands + 900);
    place(game, star.x, star.y, star.lands + 400 + blockFor + 300);
    simulate(game, star.lands + 50, star.lands + 600, () => onIt);
    const held = game.hits[1];
    simulate(game, star.lands + 600, star.lands + 400 + blockFor + 600, () => onIt);
    check("the shield takes one hit, leaves time to get away, and the next one counts", held === 0 && !game.shielded[1] && game.hits[1] === 1, `${held} then ${game.hits[1]}`);
};

const hitChecks = (check: Check) => {
    const struck = quietGame(3);
    place(struck, 600, 500, 6000);
    const effects = simulate(struck, 5900, 6100, () => ({ 0: { x: 600 + reach - 2, y: 500 }, 1: { x: 600, y: 500 + reach + 2 }, 2: { x: 1500, y: 800 } }));
    const hitAt = struck.struck[0];
    const stunned = hitAt !== undefined && effects.some((effect) => effect.kind === "stun" && effect.slot === 0 && effect.until === hitAt + stunFor);
    const boomed = effects.some((effect) => effect.kind === "sound" && effect.name === "boom" && effect.slot === 0) && effects.every((effect) => effect.slot === 0);
    const starred = hitAt !== undefined && MeteorShower.marks(struck, hitAt + 100)[0]?.stunned === true && MeteorShower.marks(struck, hitAt + stunFor)[0] === undefined;
    check("an impact hits every runner in reach: stunned 0.8 s under stars, one hit, a boom on their page alone", struck.hits[0] === 1 && struck.hits[1] === 0 && struck.hits[2] === 0 && stunned && boomed && starred, JSON.stringify(effects));

    // Stunned 0.8 S, Then Safe 1.5 S More
    const safe = quietGame(1);
    for (const lands of [6000, 6000 + stunFor + safeFor - 100, 6000 + stunFor + safeFor + 100]) place(safe, 600, 500, lands);
    simulate(safe, 5900, 9000, () => ({ 0: { x: 600, y: 500 } }));
    check("a hit runner cannot be hit again for 1.5 s after the stun", safe.hits[0] === 2 && safe.struck[0]! >= 6000 + stunFor + safeFor + 100, `${safe.hits[0]} hits`);

    // Judged By Their Own Report From Impact, Not The Host's
    const judged = (lags: Lags, switchAt: number, entering = false) => {
        const game = quietGame(2);
        place(game, 600, 500, 6000);
        simulate(game, 5900, 6400, (now) => ({ 0: { x: 1500, y: 800 }, 1: { x: (now < switchAt) !== entering ? 600 + reach - 4 : 600 + reach + 40, y: 500 } }), lags);
        return game.hits[1];
    };
    const laggy = { 0: 66, 1: 136 };
    const judgedRight = judged({}, 6040) === 1 && judged(laggy, 6040) === 0 && judged(laggy, 6100) === 1 && judged(laggy, 6040, true) === 1 && judged({ 0: 66, 1: 400 }, 6125) === 1;
    check("a laggy runner is judged where their own screen had them at impact, 100 ms at most", judgedRight && judgeWindow === 100);
};

const spawnChecks = (check: Check) => {
    // Announced 150 Ms Ahead, Friends See Shadows With The Host
    const watched = gameOf(4, 21);
    const announced = new Map<string, number>();
    const standing = { 0: { x: 500, y: 400 }, 1: { x: 1400, y: 400 }, 2: { x: 500, y: 700 }, 3: { x: 1400, y: 700 } };
    for (let now = goAt; now < watched.endsAt; now += frame) {
        MeteorShower.tick(watched, now, standing, {}, []);
        for (const [id, meteor] of Object.entries(MeteorShower.view(watched).meteors)) if (!announced.has(id)) announced.set(id, meteor.shows - now);
    }
    check("every meteor reaches the view 150 ms before its shadow shows", announced.size > 80 && [...announced.values()].every((ahead) => ahead > spawnLead - frame * 2), `${announced.size} meteors, least ${Math.min(...announced.values()).toFixed(0)} ms ahead`);

    // Standing Runners: Aimed Meteors Land Exactly On One
    const runs = [1, 2, 3, 4].map((seed) => play(gameOf(4, seed), () => standing).spawned);
    const meteors = runs.flat().map((entry) => entry.meteor);
    const big = meteors.filter((meteor) => meteor.radius === kinds.big.radius);
    const warned = (meteor: Meteor) => (meteor.lands - meteor.shows) / (meteor.radius === kinds.big.radius ? kinds.big.warning : kinds.normal.warning);
    const expectedWarning = (meteor: Meteor) => 1 - (1 - shortest) * Math.min(1, (meteor.shows - spawnLead - goAt) / length);
    const shaped = meteors.every((meteor) => Math.abs(warned(meteor) - expectedWarning(meteor)) < 0.002 && [kinds.big.radius, kinds.normal.radius].includes(meteor.radius));
    check("about 20% big meteors, radius 150 with 1.3 s of warning, the rest 90 with 0.95 s, down to 72% by the end", shaped && kinds.big.warning === 1300 && kinds.normal.warning === 950 && bigShare === 0.2 && near(big.length / meteors.length, bigShare, 0.3), `${((big.length / meteors.length) * 100).toFixed(1)}% big of ${meteors.length}`);
    const onRunner = (meteor: Meteor) => Object.values(standing).some((spot) => spot.x === meteor.x && spot.y === meteor.y);
    const aimed = meteors.filter(onRunner).length / meteors.length;
    // Open Spots Against A Plain Random Spot, Same Falling Meteors
    const random = seeded(77);
    const room = (spot: Point, falling: Meteor[]) => Math.min(...falling.map((meteor) => Math.hypot(meteor.x - spot.x, meteor.y - spot.y)));
    const open = runs.flat().filter((entry) => !onRunner(entry.meteor) && entry.falling.length);
    const spread = average(open.map((entry) => room(entry.meteor, entry.falling)));
    const plain = average(open.map((entry) => room({ x: between(random, entry.meteor.radius, boardWidth - entry.meteor.radius), y: between(random, hudHeight + entry.meteor.radius, boardHeight - hudHeight - entry.meteor.radius) }, entry.falling)));
    check("60% of the meteors aim at a runner, the rest at open spots away from falling ones", aimShare === 0.6 && near(aimed, aimShare, 0.15) && spread > plain * 1.2, `${(aimed * 100).toFixed(0)}% aimed, open spots ${spread.toFixed(0)} px from falling ones against ${plain.toFixed(0)} px at random`);

    // 1.5 To 3.8 A Second, Half Again With 8
    const counted = (count: number, from: number, to: number) => {
        let total = 0;
        for (let seed = 1; seed <= 10; seed++) {
            const game = gameOf(count, seed);
            for (let now = goAt; now < goAt + to; now += frame) {
                const known = game.nextId;
                MeteorShower.tick(game, now, {}, {}, []);
                if (now >= goAt + from) total += game.nextId - known;
            }
        }
        return total / 10 / ((to - from) / 1000);
    };
    const expected = (from: number, to: number) => rates[0] + ((rates[1] - rates[0]) * (from + to)) / 2 / length;
    const early = counted(2, 0, 10000);
    const late = counted(2, 30000, 40000);
    const crowded = counted(8, 0, 40000) / counted(2, 0, 40000);
    const ramp = near(rateAt({ goAt }, goAt, 2), rates[0], 1e-9) && near(rateAt({ goAt }, goAt + length, 2), rates[1], 1e-9) && near(rateAt({ goAt }, goAt + length, 8), rates[1] * (1 + 6 * perPlayer), 1e-9);
    check("the rate ramps from 2.6 to 7 a second with 2 players, half again with 8", rates.join() === "2.6,7" && ramp && near(early, expected(0, 10000), 0.15) && near(late, expected(30000, 40000), 0.15) && near(crowded, 1 + 6 * perPlayer, 0.1), `${early.toFixed(2)} then ${late.toFixed(2)} a second, ${crowded.toFixed(2)} times with 8`);

    // Wandering Runners Meet Meteors Near Them, 2 Or 8 Playing
    const closeCalls = (count: number) => average([1, 2, 3, 4, 5, 6].map((seed) => play(gameOf(count, seed), wanderers(count, seed + 40)).close / count / (length / 1000)));
    const pair = closeCalls(2);
    const crowd = closeCalls(8);
    check("2 and 8 players both stay busy: close calls per runner within 1 to 2 times", pair > 0.15 && crowd >= pair && crowd <= pair * 2, `${pair.toFixed(2)} a second with 2, ${crowd.toFixed(2)} with 8`);

    // Corners Are Reachable, Circles Stay Between The Bars
    const corners = [
        { x: runnerRadius, y: hudHeight + runnerRadius },
        { x: boardWidth - runnerRadius, y: hudHeight + runnerRadius },
        { x: runnerRadius, y: boardHeight - hudHeight - runnerRadius },
        { x: boardWidth - runnerRadius, y: boardHeight - hudHeight - runnerRadius },
    ];
    const cornered = gameOf(4, 9);
    const inCorners = play(cornered, () => Object.fromEntries(corners.map((corner, slot) => [slot, corner]))).spawned.map((entry) => entry.meteor);
    const inside = inCorners.every((meteor) => meteor.x - meteor.radius >= 0 && meteor.x + meteor.radius <= boardWidth && meteor.y - meteor.radius >= hudHeight && meteor.y + meteor.radius <= boardHeight - hudHeight);
    const control = MeteorShower.control(MeteorShower.view(cornered), 0);
    const floored = sweep({ x: 960, y: 900 }, { x: 960, y: boardHeight - 10 }, runnerRadius, control.walls);
    check("meteors stay between the top bar and the score pills, and nobody can hide", inside && corners.every((corner, slot) => cornered.hits[slot] > 0) && floored.y <= boardHeight - hudHeight - runnerRadius + 0.01, `hits ${corners.map((corner, slot) => cornered.hits[slot]).join(", ")}, floor at ${floored.y.toFixed(0)}`);
};

const roundChecks = (check: Check) => {
    // Away Players Add No Meteors, Are Never Aimed Or Hit
    const spots = { 0: { x: 500, y: 400 }, 1: { x: 1400, y: 700 } };
    const counts = [1, 2, 3].map((seed) => {
        const sitting = gameOf(8, seed);
        sitting.away = new Set([2, 3, 4, 5, 6, 7]);
        const meteors = play(sitting, () => spots).spawned.map((entry) => entry.meteor);
        const everyone = play(gameOf(8, seed), () => spots).spawned.length;
        const pair = play(gameOf(2, seed), () => spots).spawned.length;
        const aimedAway = meteors.filter((meteor) => !Object.values(spots).some((spot) => spot.x === meteor.x && spot.y === meteor.y)).length / meteors.length;
        const untouchable = MeteorShower.award(sitting).entries.map((entry) => entry.slot).join();
        return { sitting: meteors.length, everyone, pair, aimedAway, untouchable, hit: [2, 3, 4, 5, 6, 7].some((slot) => sitting.hits[slot] > 0) };
    });
    const fewer = counts.every((count) => near(count.sitting, count.pair, 0.15) && count.sitting < count.everyone * 0.8);
    check("away players add no meteors, are never aimed at or hit, and win no Untouchable", fewer && counts.every((count) => !count.hit && count.untouchable === "0,1" && near(count.aimedAway, 1 - aimShare, 0.2)), JSON.stringify(counts));

    // Ranked By Fewest Hits, Untouchable Never Goes To Someone Away
    const ranked = gameOf(4, 5);
    Object.assign(ranked.hits, { 0: 3, 1: 1, 2: 1, 3: 0 });
    ranked.wasAway[3] = true;
    const standings = MeteorShower.standings(ranked).map((standing) => standing.score);
    const award = MeteorShower.award(ranked);
    const view = MeteorShower.view(ranked);
    check("ranked by fewest hits, Untouchable to the fewest, never to someone who was Away", standings.join() === "-3,-1,-1,0" && award.title === "Untouchable" && award.lowest && award.entries.map((entry) => `${entry.slot} ${entry.value} ${entry.text}`).join() === "0 3 3 Hits,1 1 1 Hit,2 1 1 Hit" && MeteorShower.scoreOf(view, 0) === "3 Hits" && MeteorShower.scoreOf(view, 1) === "1 Hit");

    // Nothing Before Go, Everything Lands Before The End
    const timed = gameOf(2, 6);
    MeteorShower.tick(timed, goAt - 500, spots, {}, []);
    const before = timed.meteors.length;
    const lastLanding = Math.max(...play(timed, () => spots).spawned.map((entry) => entry.meteor.lands));
    check("nothing falls before go, every meteor lands before the end, done at 45 s", before === 0 && lastLanding + judgeWindow <= timed.endsAt && timed.endsAt === goAt + length && !MeteorShower.done(timed, timed.endsAt - 1) && MeteorShower.done(timed, timed.endsAt), `last lands ${timed.endsAt - lastLanding} ms before the end`);
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    // A Full Game With 8, Drawn Every 20 Ticks
    const game = gameOf(8, 12);
    const positionsAt = wanderers(8, 13);
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    let shields = 0;
    const drawAt = (now: number, positions: Positions) => {
        const view = MeteorShower.view(game);
        const marks = MeteorShower.marks(game, now);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view))) || !isDeepStrictEqual(marks, JSON.parse(JSON.stringify(marks)))) faults.push(`view at ${now.toFixed(0)}`);
        shields += Object.values(view.struck).filter((struck) => struck !== undefined && now >= struck + stunFor && now < struck + stunFor + safeFor).length;
        for (const you of [0, 3, 7]) {
            const context = fakeContext();
            MeteorShower.draw(context, view, { now, positions, you });
            calls += context.calls.count;
            if (MeteorShower.control(view, you).mode !== "run" || !MeteorShower.scoreOf(view, you).endsWith(game.hits[you] === 1 ? "Hit" : "Hits")) faults.push(`control or score at ${now.toFixed(0)}`);
        }
    };
    try {
        drawAt(goAt - 2000, {});
        let index = 0;
        for (let now = goAt; now < game.endsAt; now += frame, index++) {
            const positions = positionsAt();
            MeteorShower.tick(game, now, positions, { 0: 66, 1: 90, 2: 150 }, []);
            if (index % 20 === 0) drawAt(now, positions);
        }
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("meteor shower views survive JSON and stay small, and every phase draws", !faults.length && largest < 3000 && calls > 0 && shields > 0, faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${shields} shields seen`);
};

export async function run({ check, fakeContext }: Harness) {
    starChecks(check);
    hitChecks(check);
    spawnChecks(check);
    roundChecks(check);
    drawChecks(check, fakeContext);
}

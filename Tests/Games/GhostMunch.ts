import { isDeepStrictEqual } from "node:util";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import GhostMunch, { type GhostMunchGame, breakFor, cellSize, centreOf, columns, cost, crypt, dotReach, dotsAt, dotsIn, freshMaze, ghostAt, ghostBack, ghostPaces, ghostReach, ghostWorth, ghostsFor, glowFor, growShare, isNode, isScared, lanternAgain, lanternFirst, luckyFor, mazeFor, mazes, napFor, nextTo, nodesBy, plans, rows, safeFor, scaredWithin, showFor, speed, stunFor, temperPaces, tempers, tileAt } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/GhostMunch.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { runnerRadius } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { frame, goAt, runBots, slotsOf, sounds, spotsOf, survivesJson, toward } from "../Shared.ts";

const gameOf = (count: number, seed = 1): GhostMunchGame => GhostMunch.start(slotsOf(count), seeded(seed), goAt, spotsOf(slotsOf(count)));

const tickAt = (game: GhostMunchGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    GhostMunch.tick(game, now, positions, lags, effects);
    return effects;
};

const planned = Object.keys(plans) as GhostMunchGame["plans"];
const mazeWith = (count: number, plan: GhostMunchGame["plans"][number], seed: number, round = 1) => {
    const game = gameOf(count, seed);
    return Object.assign(game, freshMaze(game.random, game.slots, Object.assign(game, { plans: [plan, plan] }), round, goAt));
};

const calm = (count: number) => {
    const game = mazeWith(count, "garden", 1);
    return Object.assign(game, { tempers: ["hunter"], ghosts: {}, lanterns: Object.fromEntries(Object.keys(game.lanterns).map((cell) => [cell, goAt + 90000])) });
};
const standing = (game: GhostMunchGame, cell: number) => Object.assign(game, { ghosts: { 0: [{ cell, at: goAt }, { cell, at: goAt + 60000 }] } });
const openCells = (hedges: string) => [...hedges].flatMap((kind, cell) => (kind === "." ? [cell] : []));

const mazeChecks = (check: Check) => {
    const faults: string[] = [];
    const drawn = new Set<string>();
    let [fewest, largest] = [Infinity, 0];
    for (const [place, plan] of planned.entries()) {
        for (const [seed, count] of [2, 5, 8, 10].entries()) {
            const round = 1 + (seed % mazes);
            const game = mazeWith(count, plan, seed * 13 + place, round);
            const { hedges } = game;
            const say = (what: string) => faults.push(`${what} in ${plan} with ${count} on seed ${seed}`);
            const open = openCells(hedges);
            const seen = new Set([crypt]);
            for (const cell of seen) for (const next of nextTo(hedges, cell)) seen.add(next);
            if (seen.size !== open.length) say("a cell nobody reaches");
            if (open.some((cell) => nextTo(hedges, cell).length < 2)) say("a dead end");
            if (open.some((cell) => (isNode(cell) || cell === crypt) && nodesBy(hedges, cell).some((node) => !isNode(node)))) say("a ghost in a hedge");
            for (let row = 0; row < rows; row++) {
                const line = hedges.slice(row * columns, (row + 1) * columns);
                if (line !== [...line].reverse().join("")) say("a lopsided maze");
            }
            const homes = Object.values(game.starts);
            const lanterns = Object.keys(game.lanterns).map(Number);
            if (new Set(homes.map(tileAt)).size !== count || homes.some((home) => hedges[tileAt(home)] !== "." || apart(home, centreOf(crypt)) < cellSize * 5)) say("a poor start");
            if (lanterns.length !== 4 || lanterns.some((cell) => hedges[cell] !== "." || apart(centreOf(cell), centreOf(crypt)) < cellSize * 3 || homes.some((home) => apart(home, centreOf(cell)) < cellSize))) say("a poor lantern");
            if (dotsIn(game.dots).length !== open.length - 5 || game.most !== open.length - 5) say("a missing dot");
            if (Object.keys(game.ghosts).length !== ghostsFor(count, round) || new Set(game.tempers).size !== game.tempers.length) say("the wrong ghosts");
            drawn.add(hedges);
            fewest = Math.min(fewest, open.length);
            largest = Math.max(largest, JSON.stringify(GhostMunch.view(game, goAt)).length);
        }
    }
    check("every maze of all 11 plans is joined, the same on both sides and without a dead end, with a dot in every free cell", !faults.length && planned.length === 11 && drawn.size === planned.length * 4, faults.slice(0, 3).join("; ") || `${drawn.size} mazes, ${fewest} cells at least, view ${largest} bytes`);
    check("3 ghosts, 4 from 5 players and 5 from 8, one more in the second maze, never two of a temper", [2, 4, 5, 7, 8, 10].map((count) => ghostsFor(count)).join() === "3,3,4,4,5,5" && ghostsFor(10, 2) === tempers.length);

    const pairs = Array.from({ length: 30 }, (_, seed) => gameOf(4, seed));
    check("the two mazes of a game never share a plan or a look, and the pool turns up", pairs.every((game) => new Set(game.plans).size === mazes && new Set(game.looks).size === mazes) && new Set(pairs.flatMap((game) => game.plans)).size === planned.length && new Set(pairs.map((game) => game.looks.join())).size > 8);
};

const dotChecks = (check: Check) => {
    const game = calm(3);
    const [cell, other] = dotsIn(game.dots);
    const spot = centreOf(cell);
    const effects = tickAt(game, goAt, { 0: { x: spot.x + dotReach - 2, y: spot.y }, 1: { x: spot.x - 6, y: spot.y }, 2: { x: centreOf(other).x, y: spot.y + dotReach + 1 } });
    check("a dot is worth 1 and goes to the nearer runner who reaches it", game.points[1] === 1 && game.points[0] === 0 && game.points[2] === 0 && sounds(effects) === "flap 1" && !dotsIn(game.dots).includes(cell) && dotsIn(game.dots).length === game.most - 1, sounds(effects));

    let now = goAt;
    let effect: Effect | undefined;
    for (const next of dotsIn(game.dots)) {
        now += frame;
        effect = tickAt(game, now, { 0: centreOf(next) }).find((each) => each.kind === "sound" && each.name === "again");
        if (effect) break;
    }
    const [left, grows, asked] = [dotsIn(game.dots).length, game.growsAt!, now];
    const view = GhostMunch.view(game, now);
    const shown = [grows - 1, grows].map((at) => dotsIn(dotsAt(view, at)).length);
    for (; now < grows + frame; now += frame) tickAt(game, now, {});
    check("with a quarter left a fresh set grows back, announced 150 ms ahead and the same on every page", left === Math.floor(game.most * growShare) && effect?.kind === "sound" && effect.at === grows && Math.abs(grows - asked - lead) <= 1 && shown.join() === `${left},${game.most}` && dotsIn(game.dots).length === game.most && game.growsAt === null && game.grownAt === grows, `${left} of ${game.most} left`);
};

const ghostChecks = (check: Check) => {
    const game = standing(calm(3), crypt);
    const home = centreOf(crypt);
    Object.assign(game.points, { 0: 10, 1: 1 });
    const far = { x: home.x, y: home.y + ghostReach + 1 };
    const positions = { 0: { x: home.x, y: home.y + ghostReach - 1 }, 1: { x: home.x, y: home.y - 20 }, 2: far };
    const effects = tickAt(game, goAt + 1000, positions);
    check("a ghost's touch costs 3 points, never below 0, and stuns 0.8 s", game.points[0] === 10 - cost && game.points[1] === 0 && game.hits[1]?.lost === 1 && game.hits[2] === undefined && effects.filter((effect) => effect.kind === "stun" && effect.until === goAt + 1000 + stunFor).length === 2 && sounds(effects) === "crash 0,ghost 0,crash 1,ghost 1" && GhostMunch.marks(game, goAt + 1500)[0]?.stunned === true, sounds(effects));
    const quiet = tickAt(game, goAt + 1000 + safeFor - 10, positions).length;
    tickAt(game, goAt + 1000 + safeFor, positions);
    check("then nothing touches them for 2 s", !quiet && game.points[0] === 10 - cost * 2);

    const away = standing(calm(3), crypt);
    away.away = new Set([0]);
    away.slots = [0, 1];
    away.points = { 0: 5, 1: 5 };
    tickAt(away, goAt + 1000, { 0: home, 2: home });
    check("Away players and those who left are never judged, and score nothing", away.points[0] === 5 && away.hits[0] === undefined && away.hits[2] === undefined && GhostMunch.standings(away).length === 2);

    const caughtAt = (lags: Lags) => {
        const passing = calm(2);
        const row = crypt - 12;
        passing.ghosts = { 0: [{ cell: row, at: goAt }, { cell: row + 24, at: goAt + 4800 }, { cell: row, at: goAt + 60000 }] };
        for (let now = goAt; now < goAt + 4800; now += 1) if (tickAt(passing, now, { 0: home, 1: { x: 100, y: 900 } }, lags).some((effect) => effect.kind === "stun")) return now - goAt;
        return -1;
    };
    const [plain, host, slow, most] = [caughtAt({}), caughtAt({ 0: 66, 1: 66 }), caughtAt({ 0: 66, 1: 116 }), caughtAt({ 0: 66, 1: 900 })];
    check("ghosts are judged where the slowest page showed them, 100 ms back at most", plain > 2000 && host === plain && slow === plain + 50 && most === plain + 100, `${plain}, ${host}, ${slow}, ${most} ms`);

    const faults: string[] = [];
    const paces: { [temper: string]: number[] } = {};
    const roaming = mazeWith(8, "park", 5, 2);
    const leads: number[] = [];
    let naps = 0;
    for (let now = goAt; now < goAt + mazeFor; now += frame) {
        const before = JSON.stringify(roaming.ghosts);
        tickAt(roaming, now, { 0: { x: 200, y: 900 } });
        roaming.hits = {};
        if (JSON.stringify(roaming.ghosts) === before) continue;
        for (const [ghost, steps] of Object.entries(roaming.ghosts)) {
            const [last, from, earlier] = [steps.at(-1)!, steps.at(-2), steps.at(-3)];
            if (!from) continue;
            if (from.cell === last.cell && last.at - from.at === napFor) {
                naps++;
                continue;
            }
            if (!nodesBy(roaming.hedges, from.cell).includes(last.cell)) faults.push(`through a hedge at ${now.toFixed(0)}`);
            if (earlier && earlier.cell === last.cell && from.cell !== last.cell) faults.push(`straight back at ${now.toFixed(0)}`);
            (paces[roaming.tempers[Number(ghost)]] ??= []).push((apart(centreOf(from.cell), centreOf(last.cell)) / (last.at - from.at)) * 1000);
            leads.push(from.at - now);
        }
    }
    const paced = tempers.map((temper) => [Math.min(...paces[temper]) / temperPaces[temper], Math.max(...paces[temper]) / temperPaces[temper]]);
    check("ghosts keep to the paths, never turn straight back and speed up from 310 to 390 px/s in the second maze", !faults.length && paced.every(([slow, quick]) => Math.abs(slow - ghostPaces[1][0]) < 10 && Math.abs(quick - ghostPaces[1][1]) < 6) && Math.max(...leads) > lead - frame - 1 && speed > ghostPaces[1][1], faults.slice(0, 3).join("; ") || paced.map((each) => each.map(Math.round).join(" to ")).join());
    check("only the dozer naps, the giddy one is quicker and the keeper goes for lanterns", naps > 2 && temperPaces.giddy > 1 && keeperNear() < cellSize * 4, `${naps} naps, the keeper ${keeperNear().toFixed(0)} px from a lantern`);
};

const keeperNear = () => {
    const game = mazeWith(2, "park", 3);
    Object.assign(game, { tempers: ["keeper"], ghosts: { 0: game.ghosts[0] } });
    const lanterns = Object.keys(game.lanterns).map(Number);
    let [sum, count] = [0, 0];
    for (let now = goAt; now < goAt + mazeFor; now += frame) {
        tickAt(game, now, { 0: { x: 960, y: 900 } });
        if (now < goAt + 15000) continue;
        sum += Math.min(...lanterns.map((cell) => apart(centreOf(cell), ghostAt(game.ghosts[0], now))));
        count++;
    }
    return sum / count;
};

const lanternChecks = (check: Check) => {
    const game = gameOf(3);
    const [cell] = Object.keys(game.lanterns).map(Number);
    const litAt = game.lanterns[cell];
    const there = { 0: centreOf(cell) };
    game.ghosts = {};
    const early = tickAt(game, litAt - 1, there).length;
    const effects = tickAt(game, litAt, there);
    check("lanterns light in pairs 5 and 11 s in, and one taken glows 6 s and comes back after 14 s", new Set(Object.values(game.lanterns)).size === 3 && lanternFirst.includes(litAt - goAt) && !early && game.glows[0] === litAt + glowFor && game.lanterns[cell] === litAt + lanternAgain && sounds(effects) === "turbo", sounds(effects));

    const eating = standing(calm(3), crypt);
    const home = centreOf(crypt);
    eating.glows = { 0: goAt + 9000 };
    const scared = isScared(eating.glows, home, { 0: { x: home.x + scaredWithin - 1, y: home.y } }, goAt + 1000) && !isScared(eating.glows, home, { 0: { x: home.x + scaredWithin + 1, y: home.y } }, goAt + 1000) && !isScared(eating.glows, home, { 0: home }, goAt + 9000);
    const harmless = tickAt(eating, goAt + 1000, { 0: { x: home.x + 100, y: home.y }, 1: home }).length;
    const eaten = tickAt(eating, goAt + 1100, { 0: home });
    check("a ghost near someone who glows is harmless, and their touch pays 4 and sends it home", scared && !harmless && eating.points[0] === ghostWorth && eating.ghostsEaten[0] === 1 && isDeepStrictEqual(eating.ghosts[0], [{ cell: crypt, at: goAt + 1100 + ghostBack }]) && sounds(eaten) === "gem 0", sounds(eaten));
    const again = tickAt(eating, goAt + 1200, { 0: home }).length;
    check("an eaten ghost is nowhere until it rises again", !again && isDeepStrictEqual(ghostAt(eating.ghosts[0], goAt + 1200), home));

    const robbing = calm(3);
    Object.assign(robbing, { glows: { 0: goAt + 9000 }, points: { 0: 0, 1: 8, 2: 2 }, dots: {} });
    const beside = { x: 400, y: 900 };
    tickAt(robbing, goAt + 1000, { 0: beside, 1: { x: 400 + runnerRadius * 2, y: 900 }, 2: { x: 400 - runnerRadius * 2, y: 900 } });
    tickAt(robbing, goAt + 1100, { 0: beside, 1: { x: 400 + runnerRadius * 2, y: 900 } });
    check("whoever glows takes 3 points from a rival they touch, once, and stuns them", [0, 1, 2].map((slot) => robbing.points[slot]).join() === "5,5,0" && robbing.hits[1]?.at === goAt + 1000);
};

const play = (count: number, seed: number, watch?: (game: GhostMunchGame, now: number, positions: Positions) => void) => {
    const game = gameOf(count, seed);
    const random = seeded(seed + 70);
    const runners: { [slot: number]: Point } = Object.fromEntries(game.slots.map((slot) => [slot, { ...game.starts[slot] }]));
    const goals: { [slot: number]: number } = Object.fromEntries(game.slots.map((slot) => [slot, tileAt(game.starts[slot])]));
    let round = 1;
    for (let now = goAt; !GhostMunch.done(game, now); now += frame) {
        if (game.round !== round) {
            round = game.round;
            for (const slot of game.slots) [runners[slot], goals[slot]] = [{ ...game.starts[slot] }, tileAt(game.starts[slot])];
        }
        for (const slot of game.slots) {
            if (now < game.goAt || game.endedAt !== null || now < (game.hits[slot]?.at ?? -Infinity) + stunFor) continue;
            if (apart(runners[slot], centreOf(goals[slot])) < 1) {
                const open = nextTo(game.hedges, goals[slot]);
                const rich = open.filter((cell) => dotsIn(game.dots).includes(cell));
                goals[slot] = (rich.length ? rich : open)[Math.floor(random() * (rich.length || open.length))];
            }
            runners[slot] = toward(runners[slot], centreOf(goals[slot]), speed / 60);
        }
        tickAt(game, now, runners);
        watch?.(game, now, runners);
    }
    return game;
};

const roundChecks = (check: Check, fakeContext: () => FakeContext) => {
    const [first, again] = [play(3, 7), play(3, 7)];
    check("the same seed plays the same game", isDeepStrictEqual(GhostMunch.view(first, 0), GhostMunch.view(again, 0)) && Object.values(first.points).some((points) => points > 10), JSON.stringify(first.points));

    const ranked = gameOf(4);
    Object.assign(ranked.points, { 0: 5, 1: 12, 2: 5, 3: 0 });
    Object.assign(ranked.ghostsEaten, { 0: 1, 1: 0, 2: 3, 3: 0 });
    const award = GhostMunch.award(ranked);
    check("ranked by points, Ghost Eater to the most ghosts eaten", GhostMunch.standings(ranked).map(({ score }) => score).join() === "5,12,5,0" && award.title === "Ghost Eater" && award.entries.map(({ slot, text }) => `${slot} ${text}`).join() === "0 1 Ghost,2 3 Ghosts" && GhostMunch.resultOf(ranked, 1) === "12 Points");

    const turning = gameOf(5, 4);
    const spots = { ...turning.starts };
    Object.assign(turning, { points: { 0: 3, 1: 4, 2: 5, 3: 6, 4: 7 } });
    const late = goAt + mazeFor - luckyFor;
    check("no lucky star lands when the maze is about to change", GhostMunch.luckySpots(turning, late).length > 50 && !GhostMunch.luckySpots(turning, late + 1).length);
    const over = tickAt(turning, goAt + mazeFor, spots);
    const held = GhostMunch.control(GhostMunch.view(turning, goAt + mazeFor), 0, goAt + mazeFor).frozen;
    const early = tickAt(turning, goAt + mazeFor + showFor - 1, spots).length;
    const turned = tickAt(turning, goAt + mazeFor + showFor, spots);
    const next = goAt + mazeFor + breakFor;
    const shown = GhostMunch.view(turning, next - 1);
    check("after 40 s a second maze with other starts follows, counted down, and all points stay", sounds(over) === "finish,count,count,count,go" && held === true && !early && turned.filter((effect) => effect.kind === "snap").length === 5 && turning.round === 2 && turning.goAt === next && shown.endsAt === next && GhostMunch.control(shown, 0, next - 1).frozen === true && !GhostMunch.control(shown, 0, next).frozen && turning.points[4] === 7 && !GhostMunch.done(turning, next + mazeFor - 1) && GhostMunch.done(turning, next + mazeFor), sounds(over));
    check("with bots a game takes 84.5 s", Math.abs(runBots(GhostMunch, gameOf(2, 3), 3) - mazeFor * 2 - breakFor) < frame * 2);

    const faults: string[] = [];
    const seen = { glow: 0, hit: 0, meal: 0, growing: 0 };
    let [largest, index] = [0, 0];
    const drawAt = (game: GhostMunchGame, now: number, positions: Positions) => {
        const view = GhostMunch.view(game, now);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(GhostMunch.marks(game, now))) faults.push(`view at ${now.toFixed(0)}`);
        if (Object.values(view.glows).some((until) => until && now < until)) seen.glow++;
        if (Object.values(view.hits).some((hit) => hit && now < hit.at + safeFor)) seen.hit++;
        if (view.meals.length) seen.meal++;
        if (view.growsAt !== null) seen.growing++;
        for (const you of [0, undefined]) GhostMunch.draw(fakeContext(), view, { now, positions, you });
        if (GhostMunch.luckySpots(game, now).some((spot) => view.hedges[tileAt(spot)] !== ".")) faults.push("a lucky spot in a hedge");
    };
    try {
        drawAt(gameOf(10, 3), goAt - 2000, {});
        play(10, 12, (game, now, positions) => (index++ % 40 === 0 || (game.growsAt !== null && !seen.growing)) && drawAt(game, now, positions));
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("ten players' views survive JSON under 8000 bytes, and every moment draws", !faults.length && largest < 8000 && Object.values(seen).every((count) => count > 0), faults.slice(0, 3).join("; ") || `view ${largest} bytes, ${JSON.stringify(seen)}`);
};

export async function run({ check, fakeContext }: Harness) {
    mazeChecks(check);
    dotChecks(check);
    ghostChecks(check);
    lanternChecks(check);
    roundChecks(check, fakeContext);
}

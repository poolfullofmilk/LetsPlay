import { isDeepStrictEqual } from "node:util";
import type { Effect, Lags, MiniGame, Point, Position, Positions, Wall } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import BalloonBash, { balloonAt, type BalloonBashGame, type BalloonBashView, balloonRadius, birdEvery, birdFrom, birdWarn, meadows, prickle, roundFor, rounds, safeFor, solidsOf, spentFor, startsOf, windOf } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/BalloonBash.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { runnerRadius, shoveSpeed, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { average, type Check, type FakeContext, frame, goAt, type Harness, runBots, slotsOf, sounds, spotsOf, survivesJson } from "../Shared.ts";
import { roundBreak } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";

const module: MiniGame<BalloonBashGame, BalloonBashView> = BalloonBash;

const cell = 20;
export const walkFrom = (from: Point, walls: readonly Wall[]): { pockets: number; reaches: (spot: Point) => boolean } => {
    const keyOf = ({ x, y }: Point) => Math.round(x / cell) * 100 + Math.round(y / cell);
    const free = new Set<number>();
    for (let x = cell; x < 1920; x += cell) for (let y = 80; y < 1080; y += cell) if (!touchesAny({ x, y }, runnerRadius, walls)) free.add(keyOf({ x, y }));
    const near = (spot: Point) => [-1, 0, 1].flatMap((across) => [-1, 0, 1].map((down) => keyOf(spot) + across * 100 + down)).filter((key) => free.has(key));
    const seen = new Set(near(from));
    for (const key of seen) for (const step of [1, -1, 100, -100]) if (free.has(key + step)) seen.add(key + step);
    return { pockets: free.size - seen.size, reaches: (spot) => near(spot).some((key) => seen.has(key)) };
};

const gameOf = (count: number, seed = 1, meadow?: number, turn = 0): BalloonBashGame => {
    const game = BalloonBash.start(slotsOf(count), seeded(seed), goAt);
    if (meadow === undefined) return game;
    game.plans[0] = { meadow, turn };
    return { ...game, starts: startsOf(game.slots, game.plans[0]) };
};

const tickAt = (game: BalloonBashGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    BalloonBash.tick(game, now, positions, lags, effects);
    return effects;
};

const early = goAt + 1000;
const front: Point = { x: 1000, y: 400 };

const still: [x: number, y: number] = [0, 0];
const led = (count: number, meadow = 0, turn = 0) => {
    const game = gameOf(count, 1, meadow, turn);
    for (let x = 700; x <= front.x; x += 15) tickAt(game, early - 400 + (x - 700), { 0: { x, y: front.y } });
    return game;
};

const past = (spot: Point, dashing = true): Position => ({ x: spot.x, y: spot.y + 60, dashing: dashing || undefined, from: { x: spot.x, y: spot.y - 30 } });

const popChecks = (check: Check) => {
    const game = led(3);
    const spots = [0, 1, 2].map((place) => balloonAt(game.wakes, 0, place, early, still));
    check("three balloons trail along the way their runner came, 62 to 150 px back", spots.every((spot, place) => Math.abs(front.x - spot.x - [62, 106, 150][place]) < 1 && Math.abs(spot.y - front.y) <= 7.1), spots.map(({ x }) => (front.x - x).toFixed(0)).join(" "));
    const passed = tickAt(game, early, { 0: front, 1: past(spots[1], false) });
    const kept = game.balloons[0].length === 3 && !passed.some((effect) => effect.kind === "sound" && effect.name === "shot");
    const popping = tickAt(game, early + 20, { 0: front, 1: past(balloonAt(game.wakes, 0, 1, early + 20, still)) });
    check("only a dash pops a balloon, the very one it went through", kept && isDeepStrictEqual(game.balloons[0], [0, 2]) && game.popped[1] === 1 && sounds(popping) === "shot,drop 0,hit 1" && BalloonBash.view(game, early).pops[0].by === 1 && game.points[1] === 1, sounds(popping));
    tickAt(game, early + 40, { 0: front, 2: past(balloonAt(game.wakes, 0, 2, early + 40, still)) });
    const shielded = game.balloons[0].length === 2;
    const later = early + 20 + safeFor + 10;
    tickAt(game, later, { 0: front, 2: past(balloonAt(game.wakes, 0, 2, later, still)) });
    check("a popped player is safe for 2 s", shielded && game.balloons[0].length === 1 && safeFor === 2000);
    const last = later + safeFor + 10;
    const ending = tickAt(game, last, { 0: front, 1: past(balloonAt(game.wakes, 0, 0, last, still)) });
    check("without a balloon you are out of the round and everyone left scores one", game.out[0] === Math.round(last) && sounds(ending).startsWith("shot,drop 0,hit 1,out") && BalloonBash.outs(BalloonBash.view(game, last)).join() === "0" && isDeepStrictEqual(game.points, { 0: 0, 1: 3, 2: 2 }), JSON.stringify(game.points));

    const twice = led(3);
    for (let x = 700; x <= front.x; x += 15) tickAt(twice, early - 20, { 0: front, 1: { x, y: front.y + 40 } });
    const both = { x: balloonAt(twice.wakes, 0, 0, early, still).x, y: front.y + 20, dashing: true };
    tickAt(twice, early, { 0: front, 1: { x: front.x, y: front.y + 40 }, 2: both });
    const first = twice.popped[2];
    tickAt(twice, early + spentFor - 20, { 0: front, 1: { x: front.x, y: front.y + 40 }, 2: both });
    check("one dash pops one balloon", first === 1 && twice.popped[2] === 1);

    const own = led(2);
    tickAt(own, early, { 0: { ...balloonAt(own.wakes, 0, 1, early, still), dashing: true, from: front } });
    check("your own balloons are safe from you", own.balloons[0].length === 3);

    const rammed = gameOf(2);
    const bumped = tickAt(rammed, early, { 0: { x: 900, y: 500, dashing: true }, 1: { x: 920, y: 500 } });
    check("a dash into the runner still shoves", bumped.some((effect) => effect.kind === "push" && effect.slot === 1 && effect.x === shoveSpeed) && BalloonBash.marks(rammed, early + 10)[1]?.knocked === true && rammed.balloons[1].length === 3);
};

const meadowChecks = (check: Check) => {
    const blown = [0, 1, 2, 3].map((turn) => {
        const game = led(2, 6, turn);
        const wind = windOf(game.plans[0]);
        const off = [0, 1, 2].map((place) => [balloonAt(game.wakes, 0, place, early, wind), balloonAt(game.wakes, 0, place, early, still)]).map(([pulled, hung]) => (pulled.x - hung.x) * Math.sign(wind[0]));
        return off[0] > 12 && off[0] < off[1] && off[1] < off[2] && off[2] <= 72;
    });
    check("wind pulls every balloon off the way, the last one the most, mirrored with the meadow", blown.every(Boolean));

    const thorn = solidsOf({ meadow: 10, turn: 0 })[0];
    const pricked = gameOf(2, 1, 10);
    const beside = (off: number) => {
        pricked.wakes = new Map();
        for (let y = thorn.y - 250; y <= thorn.y + 62; y += 15) tickAt(pricked, early, { 0: { x: thorn.x + thorn.radius! + off, y } });
        return pricked.balloons[0].length;
    };
    const clear = beside(60);
    check("thorns pop a balloon that brushes them and score for nobody", clear === 3 && beside(10) === 2 && pricked.safe[0] === early + safeFor && pricked.popped[1] === 0 && prickle < balloonRadius, String(clear));

    const planned = Array.from({ length: 300 }, (_, seed) => gameOf(6, seed).plans);
    const words = planned.map((plans) => plans.map(({ meadow }) => meadows[meadow].word ?? ""));
    check("four rounds on four other meadows, a plain one first, then wind, thorns and a small ring in any order", rounds === 4 && planned.every((plans) => new Set(plans.map(({ meadow }) => meadow)).size === 4) && words.every((line) => line[0] === "" && new Set(line).size === 4) && new Set(words.map(String)).size === 6);
    check("18 meadows, four or more of each sort, each also mirrored and all of them come up", meadows.length === 18 && new Set(planned.flat().map(({ meadow, turn }) => `${meadow} ${turn}`)).size === 72 && ["Strong Wind", "Mind the Thorns", "Small Ring"].every((word) => meadows.filter((meadow) => meadow.word === word).length === 4));

    const faults = meadows.flatMap(({ wide, word }, meadow) => {
        const fences = (BalloonBash.control({ ...BalloonBash.view(gameOf(2, 1, meadow), goAt) }, 0, goAt).walls ?? []);
        const { pockets, reaches } = walkFrom(gameOf(10, 1, meadow).starts[0], fences);
        const crowded = [0, 1, 2, 3].flatMap((turn) => [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((count) => {
            const game = gameOf(count, 1, meadow, turn);
            const spots = Object.values(game.starts);
            const [solids, wind] = [solidsOf(game.plans[0]), windOf(game.plans[0])];
            BalloonBash.tick({ ...game, random: seeded(1) }, goAt, game.starts, {}, []);
            const hurt = game.slots.some((slot) => [0, 1, 2].some((place) => solids.some((solid) => solid.kind === "thorns" && apart(solid, balloonAt(game.wakes, slot, place, goAt, wind)) < solid.radius! + balloonRadius * 1.5)));
            return hurt || spots.some((spot, place) => touchesAny(spot, runnerRadius + 20, solids) || spots.slice(place + 1).some((other) => apart(other, spot) < 76));
        }));
        const lost = Object.values(gameOf(10, 1, meadow).starts).filter((spot) => !reaches(spot)).length;
        return crowded.length || lost || (!wide && pockets) || (word === "Small Ring") !== Boolean(wide) ? [`${meadow}: ${crowded.join(" ")} crowded, ${lost} lost, ${pockets} shut off`] : [];
    });
    check("every meadow has room for 2 to 10 starts, all joined and clear of the thorns", !faults.length, faults.join("; "));
};

const birdChecks = (check: Check) => {
    const game = gameOf(3, 1, 0);
    game.balloons = { 0: [0], 1: [0, 1, 2], 2: [0, 1] };
    const held = game.starts;
    const heard: string[] = [];
    let warned = 0;
    for (let now = goAt + 8000; now < goAt + roundFor - 50; now += frame) {
        const before = game.bird;
        heard.push(...tickAt(game, now, held).flatMap((effect) => (effect.kind === "sound" && effect.slot === undefined ? [`${effect.name} ${Math.round((now - goAt) / 1000)}`] : [])));
        if (game.bird && !before) warned = Math.max(warned, Math.abs(game.bird.at - now - birdWarn));
    }
    check("from 12 s a bird warns 1.5 s ahead and pops one of whoever has most, every 5 s", heard.join() === "whistle 11,shot 12,whistle 16,shot 17,whistle 21,shot 22" && warned <= frame + 1 && birdFrom === 12000 && birdEvery === 5000, heard.join());
    check("the bird never takes a last balloon and scores for nobody", Object.values(game.balloons).every((left) => left.length === 1) && !Object.keys(game.out).length && Object.values(game.points).every((points) => points === 0));
    const rich = gameOf(4, 1, 0);
    rich.popped = { 0: 2, 1: 1, 2: 0, 3: 3 };
    for (let now = goAt + birdFrom - birdWarn - 50; now < goAt + birdFrom - birdWarn + 50; now += frame) tickAt(rich, now, rich.starts);
    check("among equals it picks whoever popped the least", rich.bird?.slot === 2);
};

const roundChecks = (check: Check, watch: (game: BalloonBashGame, now: number, positions: Positions) => void) => {
    const slow = led(3);
    slow.safe[0] = early;
    const through = { 0: front, 1: past(balloonAt(slow.wakes, 0, 1, early - 60, still)) };
    tickAt(slow, early + 40, through, { 0: 66, 1: 66, 2: 166 });
    const held = slow.balloons[0].length === 3;
    tickAt(slow, early + 101, through, { 0: 66, 1: 66, 2: 166 });
    check("a shield ends once the slowest page shows it gone", held && slow.balloons[0].length === 2);

    const away = led(4);
    away.away = new Set([0]);
    tickAt(away, early, { 0: front, 1: past(balloonAt(away.wakes, 0, 1, early, still)) });
    const spared = away.balloons[0].length === 3 && away.endedAt === null;
    away.slots = [1, 2];
    away.out[2] = early;
    tickAt(away, early + 20, { 1: front });
    check("Away players are never popped or waited for, and the round ends when one is left", spared && away.endedAt === early + 20 && away.winner === 1);
    const next = tickAt(away, early + 20 + roundBreak - 3000, { 1: front });
    check("everyone is back for the next round with three balloons, snapped to its starts", away.round === 2 && away.goAt === early + 20 + roundBreak && !Object.keys(away.out).length && away.balloons[2].length === 3 && next.filter((effect) => effect.kind === "snap").length === 2 && BalloonBash.control(BalloonBash.view(away, away.goAt - 1), 1, away.goAt - 1).frozen === true && BalloonBash.control(BalloonBash.view(away, away.goAt), 1, away.goAt).frozen === false);

    const full = gameOf(4, 1, 0);
    full.balloons = { 0: [0], 1: [0, 2], 2: [], 3: [1] };
    full.out = { 2: goAt + 12300 };
    tickAt(full, goAt + roundFor, full.starts);
    check("at 25 s the round goes to the most balloons, a point for every one with fewer", full.winner === 1 && isDeepStrictEqual(full.points, { 0: 0, 1: 2, 2: 0, 3: 0 }) && BalloonBash.view(full, goAt + roundFor).endsAt === goAt + roundFor + roundBreak, JSON.stringify(full.points));
    full.round = 4;
    full.points = { 0: 4, 1: 9, 2: 1, 3: 6 };
    full.popped = { 0: 1, 1: 0, 2: 6, 3: 4 };
    const order = BalloonBash.standings(full).sort((one, other) => other.score - one.score).map(({ slot }) => slot);
    const award = BalloonBash.award(full);
    check("over after the fourth round, ranked by points", BalloonBash.done(full, goAt + roundFor + 2900) && order.join() === "1,3,0,2" && BalloonBash.resultOf(full, 2) === "1 Point" && BalloonBash.scoreOf(BalloonBash.view(full, goAt), 1) === "9", order.join());
    check("Needle for the most popped", award.title === "Needle" && award.entries.map(({ slot, text }) => `${slot} ${text}`).join() === "0 1 Balloon,2 6 Balloons,3 4 Balloons");

    const rows = [2, 6, 10].map((count) => {
        const game = gameOf(count, 3);
        const seconds = runBots(module, game, 3, count === 10 ? (now, positions) => watch(game, now, positions) : undefined) / 1000;
        return { count, seconds, points: average(Object.values(game.points)), least: Math.min(...Object.values(game.points)) };
    });
    const [one, other] = [gameOf(2, 9), gameOf(2, 9)];
    for (const game of [one, other]) runBots(module, game, 3);
    check("the same seed plays the same game", isDeepStrictEqual(BalloonBash.view(one, goAt), BalloonBash.view(other, goAt)) && Object.values(one.popped).some((popped) => popped > 0), JSON.stringify(one.popped));
    check("bots play four rounds in one to two minutes and nobody goes without a point", rows.every(({ count, seconds, least }) => seconds > (count > 2 ? 80 : 50) && seconds <= 118 && least > 0), rows.map(({ count, seconds, points }) => `${count}: ${seconds.toFixed(0)} s, ${points.toFixed(0)} points`).join("; "));
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    const faults: string[] = [];
    const seen = { pops: 0, shields: 0, bird: 0, struck: 0, outs: 0 };
    let largest = 0;
    let index = 0;
    const random = seeded(2);
    const players = slotsOf(10).map((slot) => ({ slot, name: `Player ${slot}`, away: slot === 4 }));
    const drawAt = (game: BalloonBashGame, now: number, positions: Positions) => {
        if (index++ % 90) return;
        const view = BalloonBash.view(game, now);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(BalloonBash.marks(game, now))) faults.push(`view at ${now.toFixed(0)}`);
        if (view.pops.length) seen.pops++;
        if (Object.values(view.safe).some((until) => until! > now)) seen.shields++;
        if (view.bird) seen.bird++;
        if (view.bird?.x !== undefined) seen.struck++;
        if (Object.keys(view.out).length) seen.outs++;
        BalloonBash.draw(fakeContext(), view, { now, positions, you: [0, 7, undefined][Math.floor(random() * 3)], players });
    };
    try {
        for (const meadow of meadows.keys()) BalloonBash.draw(fakeContext(), BalloonBash.view(gameOf(2, 1, meadow), goAt), { now: goAt, positions: spotsOf(slotsOf(2)), you: 0, players });
        roundChecks(check, drawAt);
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("views survive JSON and stay small, and every meadow and moment draws", !faults.length && largest < 1800 && Object.values(seen).every((count) => count > 0), faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${JSON.stringify(seen)}`);
};

export async function run({ check, fakeContext }: Harness) {
    popChecks(check);
    meadowChecks(check);
    birdChecks(check);
    drawChecks(check, fakeContext);
}

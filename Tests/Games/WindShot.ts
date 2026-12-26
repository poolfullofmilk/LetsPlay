import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import WindShot, { type WindShotGame, best, endOf, flyFor, partsAt, ranks, revealFor, ringWidth, rounds, shootFor, shotOf, standOf, stuckAt, swayAt, turnFor, turnTold, turnsFrom, windAt, yourShot } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/WindShot.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { firstAfter, grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { boardWidth } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, names, slotsOf, sounds, survivesJson } from "../Shared.ts";

const kinds = ranks.flat();
const stills = kinds.map(() => kinds[0]);
const endIn = (round: number, seed = 3, kind = kinds[0]) => endOf(seeded(seed), kinds.map(() => kind), round, firstEnd);
const gameOf = (count: number, seed: number): WindShotGame => {
    const game = WindShot.start(slotsOf(count), seeded(seed), goAt);
    return Object.assign(game, { order: stills, end: { ...game.end, kind: kinds[0] } });
};
const firstEnd = goAt + firstAfter;
const aimAt = (end: WindShotGame["end"], at: number, spot: Point): Point => ({ x: spot.x - windAt(end, at) * ringWidth - swayAt(at).x, y: spot.y - swayAt(at).y });
const aimFor = (game: WindShotGame, at: number, rings = 0): Point => {
    const [{ x, y }] = partsAt(game.end, at);
    return aimAt(game.end, at, { x, y: y + rings * ringWidth });
};
const clickAt = (game: WindShotGame, slot: number, aim: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    WindShot.click(game, slot, { kind: "click", x: aim.x, y: aim.y, lag }, now, effects);
    return effects;
};
const runs = (game: WindShotGame, from: number, to: number) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) WindShot.tick(game, now, {}, {}, effects);
    return effects;
};
const windChecks = (check: Check) => {
    const faults: string[] = [];
    for (let seed = 1; seed <= 200; seed++)
        for (let round = 1; round <= rounds; round++) {
            const end = endOf(seeded(seed * 9 + round), kinds, round, goAt);
            if (!Number.isInteger(end.wind) || !end.wind || Math.abs(end.wind) > 7) faults.push(`wind ${end.wind}`);
            if ((round >= turnsFrom && round % 2 === 0) !== Boolean(end.turn)) faults.push(`round ${round} turns`);
            if (end.turn && (end.turn.at < goAt + 2200 || end.turn.at + turnFor > end.until - 2000 || Math.abs(end.turn.wind - end.wind) < 3)) faults.push(`turn ${end.wind} to ${end.turn.wind}`);
        }
    check("the wind is 1 to 7 rings from either side, and in every even round from 4 turns once by 3 rings or more, never in the last two seconds", !faults.length, faults.slice(0, 3).join("; "));

    const end = { ...endIn(2), wind: 3 };
    const at = firstEnd + 1000;
    const [middle] = partsAt(end, at);
    const still = shotOf(end, { x: middle.x - swayAt(at).x, y: middle.y - swayAt(at).y }, at);
    const against = shotOf(end, aimAt(end, at, middle), at);
    check("a wind of 3 from the left lands the arrow 3 rings right, and aiming 3 rings against it hits the middle", Math.abs(still.x - middle.x - 3 * ringWidth) <= 1 && Math.abs(still.y - middle.y) <= 1 && still.score >= best - 3 && against.score === best && Math.abs(against.x - middle.x) <= 1);

    const scores = Array.from({ length: 12 }, (_, rings) => shotOf(end, aimAt(end, at, { x: middle.x, y: middle.y + (rings + 0.5) * ringWidth }), at).score);
    check("the rings pay 10 down to 1 and nothing beside them", scores.join() === "10,9,8,7,6,5,4,3,2,1,0,0", scores.join());
};

const targetChecks = (check: Check) => {
    const faults: string[] = [];
    const looks = new Set<string>();
    for (const [index, kind] of kinds.entries()) {
        for (let seed = 1; seed <= 6; seed++) {
            const end = { ...endIn(2, seed * 31 + index, kind), wind: seed % 2 ? 7 : -7 };
            looks.add(JSON.stringify([kind, standOf(end).tone, partsAt(end, firstEnd + 1500)]));
            let [waited, longest] = [0, 0];
            for (let at = firstEnd; at < firstEnd + shootFor; at += 100) {
                const parts = partsAt(end, at);
                for (const { x, y, radius, squeeze = 1 } of parts) if (x - radius * squeeze < 474 || x + radius * squeeze > boardWidth - 200 || y - radius < 150 || y + radius > 930) faults.push(`${kind} ${seed} leaves the field at ${Math.round(x)}, ${Math.round(y)}`);
                const shots = parts.filter(({ worth }) => worth === best).map((part) => ({ part, aim: aimAt(end, at, part) })).filter(({ aim }) => aim.x > 0 && aim.x < boardWidth).map(({ part, aim }) => ({ part, shot: shotOf(end, aim, at) }));
                const hits = shots.filter(({ part, shot }) => shot.score === best && part.radius > 35);
                waited = hits.length ? 0 : waited + 100;
                longest = Math.max(longest, waited);
                for (const { shot } of hits) {
                    const stuck = [stuckAt(end, shot, at), stuckAt(end, shot, at + 900, 0.5)];
                    const on = partsAt(end, at + 900, 0.5)[shot.part];
                    if (stuck[0].x !== shot.x || stuck[0].y !== shot.y) faults.push(`${kind} ${seed} moves the arrow as it lands`);
                    if (!standOf(end).flies && Math.hypot(stuck[1].x - on.x, stuck[1].y - on.y) > 8) faults.push(`${kind} ${seed} loses its arrow`);
                }
            }
            if (longest > 2600) faults.push(`${kind} ${seed} has no ten for ${longest} ms`);
        }
    }
    check("on each of the 16 targets a ten comes within reach again and again, in the hardest wind, and an arrow stays where it stuck", !faults.length && kinds.length === 16, [...new Set(faults)].slice(0, 4).join("; "));
    check("the seed fills every target differently", looks.size === kinds.length * 6, `${looks.size} of ${kinds.length * 6}`);

    const games = Array.from({ length: 60 }, (_, seed) => WindShot.start(slotsOf(2), seeded(seed + 1), goAt).order);
    check("ten different targets a game, standing ones first, and games differ", games.every((order) => order.length === rounds && new Set(order).size === rounds && order.every((kind, index) => ranks[index < 3 ? 0 : index < 7 ? 1 : 2].includes(kind))) && new Set(games.map((order) => order.join())).size === 60);

    const scored = (kind: (typeof kinds)[number], worth: number) => {
        const at = firstEnd + 1000;
        const end = endIn(2, 5, kind);
        const part = partsAt(end, at).find((each) => each.worth === worth);
        return part ? shotOf(end, aimAt(end, at, part), at).score : null;
    };
    check("an apple pays 10, the straw man under it 3, a shield its number and a bale nothing", scored("apples", 10) === 10 && scored("apples", 3) === 3 && [1, 5, 8].every((worth) => scored("shields", worth) === worth) && scored("popup", 0) === 0);
};

const shootChecks = (check: Check) => {
    const game = gameOf(3, 5);
    runs(game, goAt, firstEnd);
    const early = clickAt(game, 0, aimFor(game, firstEnd), firstEnd - 5);
    const now = firstEnd + 900;
    const shot = clickAt(game, 0, aimFor(game, now - 90), now, 90);
    const again = clickAt(game, 0, aimFor(game, now), now + 50);
    check("one arrow a round, none before it begins, at the crosshair its player saw", !early.length && sounds(shot) === "flap 0,land 0" && !again.length && game.shots[0].score === best && Math.abs(game.shots[0].x - partsAt(game.end, now)[0].x) <= 1);
    const late = clickAt(game, 1, aimFor(game, firstEnd + shootFor), firstEnd + shootFor + 60, 50);
    const made = clickAt(game, 1, aimFor(game, firstEnd + shootFor - 30), firstEnd + shootFor + 60, 90);
    check("an arrow counts when it was loosed before the 7s were up", !late.length && made.length > 0);

    const view = WindShot.view(game);
    check("the view says who shot and never where before the reveal", view.shot.join() === "0,1" && view.shots === null && !JSON.stringify(view).includes("score") && isDeepStrictEqual(WindShot.secret(game, 0), game.shots[0]) && WindShot.secret(game, 2) === null);

    const fresh = { end: game.end };
    const page = { now: now + 10, secret: null, clickedAt: now, pointer: aimFor(game, now) };
    check("your own arrow flies at your click, and comes back when the host never heard it", yourShot(fresh, page)?.score === best && yourShot(fresh, { ...page, now: now + 800 }) === null && yourShot(fresh, { ...page, secret: game.shots[0] }) === game.shots[0]);

    const turning = gameOf(3, 7);
    turning.end = endOf(turning.random, stills, turnsFrom, goAt);
    const { at, wind } = turning.end.turn!;
    const known = WindShot.view(turning).end.turn?.wind;
    const calls = runs(turning, goAt, at + turnFor + 100).flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.at! - at}`] : []));
    const drifts = [-20, 120, turnFor + 20].map((since, slot) => {
        clickAt(turning, slot, { x: boardWidth / 2, y: 520 }, at + turnFor + 100, turnFor + 100 - since);
        return [(turning.shots[slot].x - boardWidth / 2 - swayAt(at + since).x) / ringWidth, windAt(turning.end, at + since)];
    });
    check("the wind to come stands in the view from the start, a whistle calls it a second before, and an arrow flies in the wind its player saw, while it turns too", known === wind && calls.join() === `whistle ${-turnTold},glide 0` && drifts[0][1] === turning.end.wind && drifts[2][1] === wind && new Set(drifts.map(([, seen]) => seen)).size === 3 && drifts.every(([drifted, seen]) => Math.abs(drifted - seen) < 0.05), `${calls.join()}; ${drifts.map(([, seen]) => seen).join(" to ")}`);
};

const payChecks = (check: Check) => {
    const game = gameOf(4, 8);
    game.away = new Set([3]);
    runs(game, goAt, firstEnd);
    const at = firstEnd + 1000;
    clickAt(game, 0, aimFor(game, at), at);
    clickAt(game, 1, aimFor(game, at, 2.5), at);
    runs(game, firstEnd, at + 1500);
    const waits = game.endedAt === null;
    clickAt(game, 2, aimFor(game, at + 1500, 20), at + 1500);
    runs(game, at + 1500, at + 1500 + flyFor + grace + frame * 2);
    const view = WindShot.view(game);
    check("the round closes once everyone present shot, never waiting for an away player, and pays the rings", waits && game.endedAt !== null && isDeepStrictEqual(game.points, { 0: 10, 1: 8, 2: 0, 3: 0 }) && isDeepStrictEqual(game.tens, { 0: 1, 1: 0, 2: 0, 3: 0 }) && view.shots?.[1].score === 8 && view.shots[3] === undefined, JSON.stringify(game.points));
    const next = game.endedAt! + revealFor;
    runs(game, game.endedAt! + frame, next - lead - frame);
    const round = game.end.round;
    runs(game, next - lead - frame, next);
    check("the next arrow follows the reveal, announced, with a fresh wind", round === 1 && game.end.round === 2 && game.end.at === next && !WindShot.view(game).shot.length);
    const idle = gameOf(2, 4);
    runs(idle, goAt, firstEnd + shootFor + grace + frame * 2);
    check("a round nobody shoots in ends with the time and pays nothing", idle.endedAt !== null && idle.endedAt - firstEnd - shootFor - grace <= frame * 2 && idle.points[0] === 0);

    Object.assign(game, { points: { 0: 40, 1: 61, 2: 40, 3: 9 }, tens: { 0: 1, 1: 3, 2: 0, 3: 0 } });
    const award = WindShot.award(game);
    check("ranked by points, Robin Hood to the most tens, 1 at least", award.title === "Robin Hood" && isDeepStrictEqual(award.entries, [{ slot: 0, value: 1, text: "1 Ten" }, { slot: 1, value: 3, text: "3 Tens" }]) && WindShot.standings(game).map(({ score }) => score).join() === "40,61,40,9" && WindShot.resultOf(game, 1) === "61 Points");
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game: WindShotGame = WindShot.start(slotsOf(count), seeded(50 + count), goAt);
    const faults: string[] = [];
    const shown = new Set<string>();
    let [largest, now] = [0, goAt - 1000];
    const at: { [slot: number]: Point } = {};
    const bots = slotsOf(count).map((slot) => botOf(slot, count, (message) => {
        if (message.kind === "point") at[slot] = { x: Number(message.x), y: Number(message.y) };
        else if (message.kind === "click") WindShot.click(game, slot, { ...message, lag: 0 }, now, []);
    }));
    for (let tick = 0; now < goAt + 140000 && !WindShot.done(game, now); tick++, now += frame) {
        if (count > 2 && now > goAt + 20000 && game.slots.length === count) game.slots = game.slots.slice(0, -1);
        game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 16000 ? [1] : []);
        const view = WindShot.view(game);
        for (const bot of bots) bot.step((page) => WindShot.bot(view, page), WindShot.control(), at, now);
        WindShot.tick(game, now, at, {}, []);
        if (tick % 20) continue;
        largest = Math.max(largest, JSON.stringify(view).length);
        shown.add(`${view.end.round} ${view.endedAt === null ? "shoot" : "reveal"}`);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, undefined]) WindShot.draw(fakeContext(), view, { now, you, positions: at, pointer: at[you ?? -1], secret: WindShot.secret(game, you ?? -1), players: game.slots.map((slot) => ({ slot, name: names[slot] })) });
    }
    const points = game.slots.map((slot) => game.points[slot]);
    const seconds = (now - goAt) / 1000;
    check(`a whole game with ${count} bots runs, views and draws in every phase, someone leaving and away`, !faults.length && WindShot.done(game, now) && shown.size === rounds * 2 && largest < 2500 && new Set(points).size > 1 && Math.min(...points) > 20 && Math.max(...points) < 95 && seconds > 70 && seconds < 115, faults[0] ?? `${points.join(", ")} points, view ${largest} bytes, ${seconds.toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    windChecks(check);
    targetChecks(check);
    shootChecks(check);
    payChecks(check);
    const [one, other] = [77, 77].map((seed) => WindShot.start(slotsOf(6), seeded(seed), goAt));
    for (const game of [one, other]) runs(game, goAt, firstEnd + 100);
    check("the same seed brings the same wind, every pointer hidden", isDeepStrictEqual(WindShot.view(one), WindShot.view(other)) && Object.values(WindShot.marks(one)).every((mark) => mark?.hidden));
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

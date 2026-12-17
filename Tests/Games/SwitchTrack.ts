import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import SwitchTrack, { type SwitchTrackGame, benchOn, bonus, bonusEvery, lands, length, plans, rounds, routeOf, rowY, stations, switchAt, switchReach, tableFor, trackOf, turnAt } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/SwitchTrack.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { firstAfter, grace } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { boardHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, playBots, slotsOf, sounds } from "../Shared.ts";

const gameOf = (count: number, seed: number): SwitchTrackGame => SwitchTrack.start(slotsOf(count), seeded(seed), goAt);
const trackFor = (game: SwitchTrackGame) => trackOf(game);
const onSecond = (game: SwitchTrackGame) => {
    SwitchTrack.tick(game, goAt + tableFor, {}, {}, []);
    return game;
};

const clickAt = (game: SwitchTrackGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    SwitchTrack.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

const tickTo = (game: SwitchTrackGame, from: number, to: number, act: (now: number) => void = () => {}) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) {
        act(now);
        SwitchTrack.tick(game, now, {}, {}, effects);
    }
    return effects;
};

const leadsTo = (game: SwitchTrackGame, node: number, turn: number, row: number): boolean => {
    const { to } = trackFor(game).ways[node][turn];
    return to >= 4 ? to - 4 === row : [0, 1].some((next) => leadsTo(game, to, next, row));
};

const perfect = (game: SwitchTrackGame, slot: number, wrong: readonly number[] = []) => (now: number) => {
    const track = trackFor(game);
    for (const [index, train] of game.trains.entries()) {
        if (now < train.at) continue;
        const { passes, row } = routeOf(track, game.benches[slot], train, now);
        const next = passes[passes.length - 1];
        if (row !== null || next.at - now > 400 || next.at - now < 250) continue;
        const aim = (game.signs.indexOf(train.sign) + (wrong.includes(index) ? 1 : 0)) % stations;
        if (!leadsTo(game, next.node, turnAt(game.benches[slot], next.node, now), aim) && [0, 1].some((turn) => leadsTo(game, next.node, turn, aim))) clickAt(game, slot, track.nodes[next.node], now, 16);
    }
};

const trackChecks = (check: Check) => {
    const faults: string[] = [];
    let shortest = Infinity;
    for (const plan of plans.keys())
        for (const turned of [false, true]) {
            const track = trackOf({ plan, turned });
            const ends = track.ways.flat().map((way) => way.to);
            if ([...ends].sort().join() !== "1,2,3,4,5,6,7,8") faults.push(`plan ${plan} ends at ${ends.join()}`);
            for (const [node, spot] of track.nodes.entries()) {
                if (track.nodes.some((other, index) => index > node && apart(spot, other) < switchReach * 2)) faults.push(`plan ${plan} switch ${node} too near`);
                if (switchAt(track, { x: spot.x + 60, y: spot.y }) !== node) faults.push(`plan ${plan} switch ${node} hard to hit`);
                const [up, down] = track.ways[node];
                if (up.spots.some((each, step) => step && each.y > down.spots[step].y)) faults.push(`plan ${plan} switch ${node} crosses`);
            }
            if (track.ways.flat().some((way) => way.spots.some(({ y }) => y < 170 || y > boardHeight - 170))) faults.push(`plan ${plan} off the table`);
            const all = track.ways.flat();
            for (const [index, way] of all.entries())
                for (const other of all.slice(index + 1)) {
                    const [one, two] = [way.spots.slice(8, -4), other.spots.slice(8, -4)];
                    if (one.some((spot) => two.some((next) => apart(spot, next) < 34)) && way.spots[0].x !== other.spots[0].x) faults.push(`plan ${plan} tracks ${way.to} and ${other.to} meet`);
                }
            shortest = Math.min(shortest, ...all.filter((way) => way.to >= 4).map((way) => way.length));
        }
    check("fourteen plans, run either way, lead four switches to five stations without a crossing", !faults.length && plans.length === 14 && new Set(plans.map((plan) => plan.map(([, , up, down]) => [up, down]).join())).size === 14, faults.slice(0, 3).join("; "));
    check("the last stretch takes longer than the 150 ms a click may still come in", (shortest / 440) * 1000 > grace * 3, `${((shortest / 440) * 1000).toFixed(0)} ms at least`);
    check("five rows of stations stand clear of both bars", rowY(0) - 70 > 110 && rowY(stations - 1) + 50 < boardHeight - 110);
};

const tableChecks = (check: Check) => {
    const games = Array.from({ length: 60 }, (_, seed) => gameOf(3, seed + 1));
    const firsts = games.map(({ plan, turned, land }) => `${plan} ${turned} ${land}`);
    const apartIn = games.every(({ order: [one, other] }) => one.plan !== other.plan && one.land !== other.land);
    check("two tables a game, another plan and another land each, out of ten lands", apartIn && rounds === 2 && lands.length === 10 && new Set(firsts).size > 40 && new Set(games.map(({ plan }) => plan)).size === 14, `${new Set(firsts).size} of 60 first tables differ`);

    const game = gameOf(2, 5);
    const { plan, signs } = game;
    const effects = tickTo(game, goAt, goAt + tableFor, perfect(game, 0));
    const trains = game.trains.length;
    const before = game.points[0];
    const laid = SwitchTrack.view(game, goAt + tableFor - 20).round;
    SwitchTrack.tick(game, goAt + tableFor, {}, {}, effects);
    const after = SwitchTrack.view(game, goAt + tableFor);
    const late = clickAt(game, 0, trackFor(game).nodes[0], goAt + tableFor + 50, 80);
    check("after 35 s the next table is laid with its own trains, the row goes on and a late click on the old one is nothing", laid === 1 && after.round === 2 && after.plan !== plan && before === trains + Math.floor(trains / bonusEvery) * bonus && game.benches[0].row === trains && !game.arrived[0].size && !late.length && signs.length === stations && game.trains[0].at > goAt + tableFor + firstAfter, `${trains} trains, then ${game.trains.length}`);
};

const trainChecks = (check: Check) => {
    const faults: string[] = [];
    const counts: number[] = [];
    for (let seed = 1; seed <= 40; seed++) {
        const first = gameOf(3, seed);
        const second = onSecond(gameOf(3, seed));
        counts.push(first.trains.length + second.trains.length);
        for (const [game, from, until, startAt] of [[first, 2300, 1900, goAt], [second, 1700, 1250, goAt + tableFor]] as const) {
            const gaps = game.trains.slice(1).map((train, index) => train.at - game.trains[index].at);
            if (gaps.some((gap, index) => index && gap > gaps[index - 1] + 1) || Math.abs(gaps[0] - from) > 80 || gaps.at(-1)! > until) faults.push(`seed ${seed} gaps ${gaps[0]} to ${gaps.at(-1)}`);
            if (game.trains.some((train, index) => index > 1 && game.trains.slice(index - 2, index).every((other) => other.sign === train.sign))) faults.push(`seed ${seed} three alike`);
            if (game.trains[0].at !== startAt + firstAfter + 1200 || [...game.signs].sort().join() !== "0,1,2,3,4") faults.push(`seed ${seed} starts wrong`);
        }
    }
    check("trains leave every 2.3 s at first and nearly twice as often at the end, never three alike", !faults.length && Math.min(...counts) >= 30, faults.slice(0, 2).join("; ") || `${Math.min(...counts)} to ${Math.max(...counts)} trains`);
    check("the same seed lays the same railway", isDeepStrictEqual({ ...onSecond(gameOf(3, 9)), random: 0 }, { ...onSecond(gameOf(3, 9)), random: 0 }) && !isDeepStrictEqual(gameOf(3, 9).trains, gameOf(3, 10).trains));
    const game = gameOf(2, 3);
    const seenAt = (now: number) => Object.keys(SwitchTrack.view(game, now).trains).length;
    const first = game.trains[0].at;
    clickAt(game, 0, trackFor(game).nodes[1], goAt + 10);
    check("the view holds a train 1.35 s before it leaves at most, and never anyone's switches", seenAt(first - 1351) === 0 && seenAt(first - 1349) === 1 && !/flips|base|row/.test(JSON.stringify(SwitchTrack.view(game, goAt + 9000))));
};

const clickChecks = (check: Check) => {
    const game = gameOf(3, 5);
    const track = trackFor(game);
    const train = game.trains[0];
    const reaches = train.at + (track.first.length / train.speed) * 1000;
    const before = turnAt(game.benches[0], 0, reaches);
    const heard = clickAt(game, 0, track.nodes[0], reaches - 160, 16);
    const turned = routeOf(track, game.benches[0], train, reaches + 1).legs[1] === track.ways[0][1 - before];
    check("a click turns a switch on your own track alone", sounds(heard) === "flip 0" && turned && turnAt(game.benches[1], 0, reaches) === before);

    const late = clickAt(game, 1, track.nodes[0], reaches - 100, 100);
    const still = clickAt(game, 2, track.nodes[0], reaches - 100, 16);
    check("a switch under a train stays as it is, by the moment you clicked", sounds(late) === "flip 1" && routeOf(track, game.benches[1], train, reaches + 1).legs[1] === track.ways[0][1 - before] && sounds(still) === "bump 2" && game.benches[2].flips.length === 0);
    const beside = clickAt(game, 2, { x: track.nodes[0].x, y: track.nodes[0].y + switchReach + 2 }, goAt + 100);
    game.away = new Set([2]);
    check("a click beside the switches or while away is nothing", !beside.length && !clickAt(game, 2, track.nodes[1], goAt + 200).length && !clickAt(game, 0, track.nodes[1], goAt + length + 50, 20).length);

    const own = gameOf(2, 8);
    const spot = trackFor(own).nodes[2];
    const page = { you: 0, now: goAt + 500, clickedAt: goAt + 490, positions: { 0: spot }, secret: structuredClone(own.benches[0]) };
    const shown = benchOn(SwitchTrack.view(own, goAt + 500), page)!;
    clickAt(own, 0, spot, goAt + 560, 70);
    const answered = benchOn(SwitchTrack.view(own, goAt + 600), { ...page, now: goAt + 600, secret: structuredClone(own.benches[0]) })!;
    check("your own switch turns at your click and the host's answer changes nothing", shown.flips.length === 1 && isDeepStrictEqual(shown, answered) && shown.flips[0].at === goAt + 490);
};

const payChecks = (check: Check) => {
    const game = gameOf(2, 12);
    const effects = tickTo(game, goAt, goAt + length, perfect(game, 0));
    const count = gameOf(2, 12).trains.length + onSecond(gameOf(2, 12)).trains.length;
    const full = count + Math.floor(count / bonusEvery) * bonus;
    const dings = effects.filter((effect) => effect.kind === "sound" && effect.slot === 0 && effect.name !== "miss").length;
    check("every train to its own station pays 1, and every fifth in a row 2 more", game.points[0] === full && game.longest[0] === count && dings === count && count >= 30 && game.points[1] < full, `${game.points[0]} points from ${count} trains against ${game.points[1]} untouched`);
    check("turns long done are folded away, so a page gets only the last few", game.benches[0].flips.length < 8 && JSON.stringify(SwitchTrack.secret(game, 0)).length < 400, `${JSON.stringify(SwitchTrack.secret(game, 0)).length} bytes`);

    const slipped = gameOf(2, 12);
    const miss = tickTo(slipped, goAt, goAt + length, (now) => perfect(slipped, 0, slipped.round === 1 ? [7] : [])(now));
    check("another station pays nothing and starts the row over", slipped.longest[0] === Math.max(7, count - 8) && miss.filter((effect) => effect.kind === "sound" && effect.slot === 0 && effect.name === "miss").length === 1 && slipped.points[0] === count - 1 + (1 + Math.floor((count - 8) / bonusEvery)) * bonus, `${slipped.points[0]} points`);

    const gone = gameOf(3, 12);
    gone.away = new Set([0]);
    tickTo(gone, goAt, goAt + length);
    check("an away player's trains are never judged", gone.points[0] === 0 && gone.longest[0] === 0);
    Object.assign(gone, { points: { 0: 3, 1: 9, 2: 4 } });
    check("whoever watches sees the leader's tracks, a player their own", (SwitchTrack.secret(gone, 7) as { slot: number }).slot === 1 && (SwitchTrack.secret(gone, 2) as { slot: number }).slot === 2);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 22, 2: 1 }, longest: { 0: 5, 1: 14, 2: 4 } });
    const award = SwitchTrack.award(game);
    const told = award.title === "Station Master" && isDeepStrictEqual(award.entries, [{ slot: 0, value: 5, text: "5 in a Row" }, { slot: 1, value: 14, text: "14 in a Row" }]);
    check("ranked by points, Station Master to the longest row, 5 at least", told && SwitchTrack.standings(game).map((standing) => standing.score).join() === "7,22,1" && SwitchTrack.resultOf(game, 2) === "1 Point");
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const full = [gameOf(count, 30 + count), onSecond(gameOf(count, 30 + count))].reduce((sum, each) => sum + each.trains.length, 0);
    const { ended, largest, calls, faults } = playBots(SwitchTrack, game, count, {
        fakeContext,
        act: (now) => {
            game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
            if (count > 2 && now > goAt + 20000) game.slots = game.slots.filter((slot) => slot !== 1);
        },
    });
    const scores = SwitchTrack.standings(game).map((standing) => standing.score);
    check(
        `a whole game with ${count} players runs, views and draws on every page`,
        !faults.length && SwitchTrack.done(game, ended) && largest < 3000 && calls > 1000 && Math.min(...scores) > 4 && new Set(scores).size > 1 && Object.values(SwitchTrack.marks(game)).every((mark) => mark.hidden),
        faults.length ? faults.join("; ") : `${scores.join()} points of ${full + Math.floor(full / bonusEvery) * bonus}, view ${largest} bytes`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    trackChecks(check);
    tableChecks(check);
    trainChecks(check);
    clickChecks(check);
    payChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

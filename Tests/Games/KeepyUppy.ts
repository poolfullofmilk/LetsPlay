import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import KeepyUppy, { type Ball, type KeepyUppyGame, type Make, courtOn, goneFor, isUp, joinAt, joinedTo, length, makes, placeOf, poolCount, streakLeast, water } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/KeepyUppy.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { grace } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { boardWidth } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, names, slotsOf, sounds, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed = count): KeepyUppyGame => KeepyUppy.start(slotsOf(count), seeded(seed), goAt);
const clickAt = (game: KeepyUppyGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    KeepyUppy.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};
const tickTo = (game: KeepyUppyGame, from: number, to: number) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) KeepyUppy.tick(game, now, {}, {}, effects);
    return effects;
};
const readyAt = (ball: Ball): number => {
    let at = ball.at;
    while (placeOf(ball, at).speedY <= 0 || placeOf(ball, at).y <= makes[ball.make].from + 10) at += 5;
    return at;
};
const kickNext = (game: KeepyUppyGame, slot: number, aside = 0): number => {
    const [ball] = [...game.courts[slot].balls].sort((one, other) => readyAt(one) - readyAt(other));
    const at = readyAt(ball);
    const place = placeOf(ball, at);
    clickAt(game, slot, { x: place.x + aside, y: place.y }, at);
    return at;
};

const flightChecks = (check: Check) => {
    const game = gameOf(3);
    const { balls } = game.courts[0];
    check("a ball at Go and one more at 7s, 18s, 31s and 45s, the same for everyone", [...new Set(balls.map(({ at }) => at - goAt))].join() === joinAt.join() && isDeepStrictEqual(balls, game.courts[2].balls));

    const faults: string[] = [];
    for (let seed = 1; seed <= 60; seed++)
        for (const ball of gameOf(2, seed).courts[0].balls) {
            if (Math.abs(placeOf(ball, ball.lands).y - water) > 4) faults.push(`lands at ${placeOf(ball, ball.lands).y}`);
            if (ball.lands - ball.at < 1400) faults.push(`falls in ${ball.lands - ball.at} ms`);
            const { radius } = makes[ball.make];
            let last = placeOf(ball, ball.at);
            if (last.x !== -radius && last.x !== boardWidth + radius) faults.push(`starts at ${last.x}`);
            for (let at = ball.at; at <= ball.lands; at += 10) {
                const place = placeOf(ball, at);
                if (Math.abs(place.x - last.x) > 8 || place.y < 0) faults.push(`leaps to ${place.x}, ${place.y}`);
                last = place;
            }
            if (last.x < radius || last.x > boardWidth - radius) faults.push(`lands outside at ${last.x}`);
        }
    check("a ball is thrown in from a side and flies smoothly until it meets the water", !faults.length, faults.slice(0, 3).join("; "));

    const [bounced] = gameOf(2).courts[0].balls;
    const wall: Ball = { ...bounced, x: 300, y: 300, speedX: -600, speedY: 0, at: goAt, lands: goAt + 5000 };
    const [near, far] = [placeOf(wall, goAt + 300), placeOf(wall, goAt + 700)];
    check("balls spring off the sides", near.speedX === -600 && far.speedX === 600 && far.x > makes.beach.radius && Math.abs(far.x - (makes.beach.radius * 2 - (300 - 420))) < 1, `${far.x}`);
};

const kickOf = (make: Make, from: number, aside = -20) => {
    const game = gameOf(2, 5);
    const [ball] = game.courts[0].balls;
    game.courts[0].balls = [{ ...ball, make, first: false, x: 900, y: 700, speedX: 0, speedY: 200, at: from, lands: from + 800 }];
    clickAt(game, 0, { x: 900 + aside, y: 700 }, from);
    const [flown] = game.courts[0].balls;
    const places = Array.from({ length: Math.floor((flown.lands - flown.at) / 10) }, (_, step) => placeOf(flown, flown.at + step * 10));
    return { flown, time: flown.lands - flown.at, top: Math.min(...places.map(({ y }) => y)) };
};

const makeChecks = (check: Check) => {
    const games = Array.from({ length: 80 }, (_, seed) => gameOf(2, seed + 1));
    const kinds = games.map((game) => [...new Set(game.courts[0].balls.map(({ make }) => make))]);
    check("a beach ball first, then four different others out of seven, over one of four pools", kinds.every((list) => list[0] === "beach" && list.length === joinAt.length) && new Set(kinds.flat()).size === Object.keys(makes).length && new Set(games.map(({ pool }) => pool)).size === poolCount && poolCount === 4 && new Set(games.map((game, index) => `${kinds[index].join()} ${game.pool}`)).size > 70);

    const flights = (Object.keys(makes) as Make[]).map((make) => ({ make, ...kickOf(make, goAt + 2000) }));
    const of = Object.fromEntries(flights.map((flight) => [flight.make, flight])) as { [make in Make]: (typeof flights)[number] };
    const far = (make: Make) => Math.abs(of[make].flown.speedX);
    check("each ball flies its own way: heavy low and quick, a balloon slow, a moon ball out of sight, a tennis ball and a frisbee far aside", of.heavy.time < of.beach.time * 0.75 && of.heavy.top > of.beach.top + 150 && of.balloon.time > of.beach.time * 1.35 && of.moon.top < -200 && far("tennis") > far("beach") * 1.8 && far("frisbee") > far("beach") * 1.4 && far("heavy") < far("beach") * 0.6, flights.map(({ make, time, top }) => `${make} ${time} ${Math.round(top)}`).join(", "));
    const ways = Array.from({ length: 40 }, (_, step) => kickOf("rugby", goAt + 2000 + step * 17, 0).flown.speedX);
    check("a rugby ball goes where it likes, the same way on every page", new Set(ways).size > 30 && Math.min(...ways) < -250 && Math.max(...ways) > 250 && kickOf("rugby", goAt + 2000).flown.speedX === kickOf("rugby", goAt + 2000).flown.speedX);

    const lost = (Object.keys(makes) as Make[]).filter((make) => {
        const game = gameOf(2, kinds.findIndex((list) => list.includes(make)) + 1);
        game.courts[0].balls = game.courts[0].balls.filter((ball) => ball.make === make).slice(0, 1);
        let now = goAt;
        for (let kick = 0; kick < 60 && now < goAt + length - 3000; kick++) {
            const { lands } = game.courts[0].balls[0];
            now = kickNext(game, 0, kick % 2 ? 12 : -12);
            if (now >= lands) return true;
        }
        return now < goAt + length - 3000;
    });
    check("every kind of ball can be kept up to the end", !lost.length, lost.join());

    const twins = games[kinds.findIndex((list) => list.includes("twin"))];
    twins.courts[0].balls = twins.courts[0].balls.filter(({ make }) => make === "twin");
    const together = joinedTo(twins.courts[0].balls, 0) === 1;
    const before = twins.points[0];
    kickNext(twins, 0);
    const [left, right] = twins.courts[0].balls;
    check("twins come in as one and the first kick sends them apart, worth two", together && twins.courts[0].balls.length === 2 && twins.points[0] - before === 2 && left.at === right.at && Math.abs(right.speedX - left.speedX) >= 300 && joinedTo(twins.courts[0].balls, 0) === -1, `${left.speedX}, ${right.speedX}`);
    const alone = right.at;
    kickNext(twins, 0);
    check("from then on each twin is a ball of its own", twins.courts[0].balls.filter(({ at }) => at === alone).length === 1);
};

const kickChecks = (check: Check) => {
    const game = gameOf(3, 5);
    const [ball] = game.courts[0].balls;
    const rising = clickAt(game, 0, placeOf(ball, ball.at + 300), ball.at + 300);
    const high = clickAt(game, 0, placeOf(ball, readyAt(ball) - 400), readyAt(ball) - 400);
    const at = readyAt(ball);
    const place = placeOf(ball, at);
    const beside = clickAt(game, 0, { x: place.x + makes.beach.reach + 2, y: place.y }, at);
    const kick = clickAt(game, 0, { x: place.x - 30, y: place.y }, at + 120, 120);
    const [next] = game.courts[0].balls;
    check("only a falling ball is kicked, at the place its player saw it", !rising.length && !high.length && !beside.length && sounds(kick) === "bounce 0" && next.at === at && next.speedY < 0 && Math.abs(next.x - place.x) <= 1 && game.points[0] === 1, sounds(kick));
    const again = clickAt(game, 0, placeOf(next, at + 60), at + 60);
    check("clicking on while it rises wins nothing", !again.length && game.points[0] === 1);

    const sides = [-40, 0, 40].map((aside) => {
        const one = gameOf(2, 5);
        one.courts[0].balls[0] = { ...one.courts[0].balls[0], speedX: 0, x: 900 };
        kickNext(one, 0, aside);
        return one.courts[0].balls[0].speedX;
    });
    check("a ball flies away from the side it was hit on", sides[0] > 250 && sides[1] === 0 && sides[2] < -250, sides.join());

    const quick = [goAt, goAt + length - 4000].map((from) => {
        const one = gameOf(2, 6);
        one.courts[0].balls = one.courts[0].balls.slice(0, 1).map((other) => ({ ...other, at: from, lands: other.lands - other.at + from }));
        kickNext(one, 0);
        const [kicked] = one.courts[0].balls;
        return kicked.lands - kicked.at;
    });
    check("the balls fall quicker as time goes on", quick[1] < quick[0] * 0.85 && quick[1] > 1300, quick.join());

    const all = gameOf(2, 8);
    let now = goAt;
    const worth: number[] = [];
    while (now < goAt + length - 2000) {
        const before = all.points[0];
        now = kickNext(all, 0);
        worth.push(all.points[0] - before);
        if (worth.at(-1) !== all.courts[0].balls.filter((other) => isUp(other, now)).length) worth.push(-1);
    }
    check("a kick pays as many points as its player has balls in the air", !worth.includes(-1) && !worth.includes(0) && Math.max(...worth) >= joinAt.length && worth[0] === 1 && all.longest[0] === worth.length, worth.join(""));
};

const dropChecks = (check: Check) => {
    const game = gameOf(3, 9);
    kickNext(game, 0);
    const [ball] = game.courts[0].balls;
    const waits = tickTo(game, ball.lands - 100, ball.lands + grace - frame).some((effect) => effect.kind === "sound" && effect.slot === 0);
    const effects = tickTo(game, ball.lands + grace, ball.lands + grace + frame * 2);
    const [next] = game.courts[0].balls;
    check("a ball that lands is gone for 2.5s, after a click seen in time had its chance, and ends the run", !waits && sounds(effects).includes("splash 0") && next.at === ball.lands + goneFor && next.fell?.at === ball.lands && game.streaks[0] === 0 && game.longest[0] === 1, sounds(effects));

    const saved = gameOf(2, 9);
    const { lands } = saved.courts[0].balls[0];
    tickTo(saved, goAt, lands + 60);
    clickAt(saved, 0, placeOf(saved.courts[0].balls[0], lands - 20), lands + 60, 80);
    const late = gameOf(2, 9);
    clickAt(late, 0, placeOf(late.courts[0].balls[0], lands - 1), lands + 60, 40);
    check("a kick counts by what its player saw, up to the splash", saved.points[0] === 1 && late.points[0] === 0);

    const over = gameOf(2, 9);
    over.courts[0].balls = over.courts[0].balls.map((other) => ({ ...other, at: over.endsAt - 1600, lands: over.endsAt + 400 }));
    const last = over.courts[0].balls[0];
    clickAt(over, 0, placeOf(last, over.endsAt + 10), over.endsAt + 10);
    check("nothing counts after the end", over.points[0] === 0 && !KeepyUppy.done(over, over.endsAt) && KeepyUppy.done(over, over.endsAt + grace));

    const away = gameOf(2, 9);
    away.away = new Set([0]);
    kickNext(away, 0);
    check("an away player scores nothing", away.points[0] === 0);
};

const pageChecks = (check: Check) => {
    const game = gameOf(3, 12);
    const view = KeepyUppy.view(game, goAt + 100);
    check("the view says only how many each has up, the balls stay each player's own", !JSON.stringify(view).includes("speed") && isDeepStrictEqual(view.up, { 0: 1, 1: 1, 2: 1 }) && KeepyUppy.secret(game, 1) === game.courts[1]);

    const secret = KeepyUppy.secret(game, 0);
    const at = readyAt(game.courts[0].balls[0]);
    const pointer = placeOf(game.courts[0].balls[0], at);
    const page = { you: 0, secret, clickedAt: at, pointer };
    const [own] = courtOn(view, { ...page, now: at + 5 })?.balls ?? [];
    clickAt(game, 0, pointer, at + 80, 80);
    const settled = courtOn(view, { ...page, secret: KeepyUppy.secret(game, 0), now: at + 160 });
    const alone = courtOn(view, { ...page, now: at + 3000 });
    check("your page kicks at your click, the same kick the host makes, and gives it up when the host never heard it", own.at === at && isDeepStrictEqual(own, game.courts[0].balls[0]) && settled === game.courts[0] && alone === secret);

    Object.assign(game.points, { 0: 3, 1: 9, 2: 4 });
    const watched = KeepyUppy.secret(game, 7);
    game.slots = [0, 2];
    check("who watches sees the balls of the leader who is still there", watched === game.courts[1] && KeepyUppy.secret(game, 7) === game.courts[2]);

    const done = gameOf(3);
    Object.assign(done, { points: { 0: 40, 1: 90, 2: 12 }, longest: { 0: streakLeast, 1: 31, 2: streakLeast - 1 } });
    const award = KeepyUppy.award(done);
    check("ranked by points, Juggler to the longest run, 8 at least", award.title === "Juggler" && isDeepStrictEqual(award.entries, [{ slot: 0, value: 8, text: "8 in a Row" }, { slot: 1, value: 31, text: "31 in a Row" }]) && KeepyUppy.resultOf(done, 1) === "90 Points" && KeepyUppy.standings(done)[1].score === 90);
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 60 + count);
    const faults: string[] = [];
    let [largest, most, now] = [0, 0, goAt - 1000];
    const at: { [slot: number]: Point } = {};
    const bots = slotsOf(count).map((slot) => botOf(slot, count, (message) => {
        if (message.kind === "point") at[slot] = { x: Number(message.x), y: Number(message.y) };
        else if (message.kind === "click") KeepyUppy.click(game, slot, { ...message, lag: 0 }, now, []);
    }));
    for (let tick = 0; now < goAt + 70000 && !KeepyUppy.done(game, now); tick++, now += frame) {
        if (count > 2 && now > goAt + 30000 && game.slots.length === count) game.slots = game.slots.slice(0, -1);
        game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 16000 ? [1] : []);
        const view = KeepyUppy.view(game, now);
        for (const bot of bots) bot.step((page) => KeepyUppy.bot(view, { ...page, secret: KeepyUppy.secret(game, page.slot) }), KeepyUppy.control(), at, now);
        KeepyUppy.tick(game, now, at, {}, []);
        if (tick % 20) continue;
        largest = Math.max(largest, JSON.stringify(view).length, JSON.stringify(KeepyUppy.secret(game, 0)).length);
        most = Math.max(most, ...Object.values(view.up));
        if (!survivesJson(view) || !survivesJson(KeepyUppy.secret(game, 0))) faults.push("view");
        for (const you of [0, count - 1, undefined]) KeepyUppy.draw(fakeContext(), view, { now, you, positions: at, pointer: at[you ?? -1], secret: KeepyUppy.secret(game, you ?? -1), players: game.slots.map((slot) => ({ slot, name: names[slot] })) });
    }
    const points = game.slots.map((slot) => game.points[slot]);
    check(`a whole game with ${count} bots runs, views and draws, someone leaving and away`, !faults.length && KeepyUppy.done(game, now) && most >= joinAt.length && largest < 2000 && new Set(points).size > 1 && Math.min(...points) > 25, faults[0] ?? `${points.join(", ")} points, at most ${largest} bytes`);
};

export async function run({ check, fakeContext }: Harness) {
    flightChecks(check);
    makeChecks(check);
    kickChecks(check);
    dropChecks(check);
    pageChecks(check);
    check("the same seed brings the same throws, every pointer hidden", isDeepStrictEqual(gameOf(6, 77).throws, gameOf(6, 77).throws) && Object.values(KeepyUppy.marks(gameOf(6))).every((mark) => mark?.hidden));
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

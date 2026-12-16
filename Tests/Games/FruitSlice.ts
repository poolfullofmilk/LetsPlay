// Fruit Slice, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import FruitSlice, { type Flight, type FruitSliceGame, type Kind, type Step, bluntFor, bombsFrom, clearOf, crossed, flightsOf, gainOf, kinds, lead, length, mostRewind, placeOf, sliceSpeed, spare, swipeGap } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/FruitSlice.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));

// Hangs At The Top Of Its Flight At That Moment
const hanging = (kind: Kind, x: number, top: number, moment: number): Flight => ({ kind, at: moment - 30000, lasts: 60000, x, to: x, top });

// A Game With Only These In The Air
const gameWith = (count: number, flights: readonly Flight[]): FruitSliceGame => ({ ...FruitSlice.start(slotsOf(count), seeded(1), goAt), heard: flights.length, flights: flights.map((flight) => ({ ...flight, by: 0 })) });

// One Pointer Straight From Spot To Spot At A Pace
const swipe = (game: FruitSliceGame, slot: number, from: Point, to: Point, start: number, pace: number, lags: Lags = {}) => {
    const lasts = (Math.hypot(to.x - from.x, to.y - from.y) / pace) * 1000;
    const effects: Effect[] = [];
    let now = start;
    for (; now < start + lasts + frame; now += frame) {
        const share = Math.min(1, (now - start) / lasts);
        FruitSlice.tick(game, now, { [slot]: { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share } }, lags, effects);
    }
    return { now, sounds: effects.filter((effect) => effect.kind === "sound" && effect.slot === slot).map((effect) => (effect.kind === "sound" ? effect.name : "")).join() };
};
const left = { x: 300, y: 500 };
const right = { x: 1600, y: 500 };

const launchChecks = (check: Check) => {
    const games = slotsOf(60).map((seed) => flightsOf(seeded(seed + 1)));
    check("a seed launches the same for everyone, another seed its own", isDeepStrictEqual(games[0], flightsOf(seeded(1))) && new Set(games.map((flights) => JSON.stringify(flights))).size === 60);

    const faults: string[] = [];
    for (const flight of games.flat()) {
        const reach = kinds[flight.kind];
        if (placeOf(flight, flight.at).y - reach < boardHeight || placeOf(flight, flight.at + flight.lasts).y - reach < boardHeight) faults.push(`${flight.kind} seen at its launch`);
        if (flight.top - reach < hudHeight + 16 || flight.top > boardHeight / 2) faults.push(`${flight.kind} turns at ${flight.top}`);
        if (Math.min(flight.x, flight.to) - reach < 48 || Math.max(flight.x, flight.to) + reach > boardWidth - 48) faults.push(`${flight.kind} off a side`);
        if (flight.at < 0 || flight.at + flight.lasts > length) faults.push(`${flight.kind} lands at ${flight.at + flight.lasts}`);
    }
    check("every launch starts and lands unseen below the board, in time, its top clear of the bar", !faults.length, [...new Set(faults)].slice(0, 3).join("; "));

    const upAt = (time: number) => games.reduce((sum, flights) => sum + flights.filter((flight) => time >= flight.at && time < flight.at + flight.lasts).length, 0) / games.length;
    const [early, late] = [(upAt(3000) + upAt(6000)) / 2, (upAt(55000) + upAt(60500)) / 2];
    const quicker = games.every((flights) => flights.find((flight) => flight.kind !== "gold")!.lasts > flights.at(-1)!.lasts + 400);
    check("a few at a time, then more and quicker", early > 1 && early < 4 && late > 4.8 && late < 12 && quicker, `${early.toFixed(1)} up, then ${late.toFixed(1)}`);

    const later = games.flat().filter((flight) => flight.at >= bombsFrom && flight.kind !== "gold");
    const bombs = games.flat().filter((flight) => flight.kind === "bomb");
    const golds = games.map((flights) => flights.filter((flight) => flight.kind === "gold"));
    const gaps = golds.flatMap((list) => list.slice(1).map((flight, index) => flight.at - list[index].at));
    const share = bombs.length / later.length;
    check("bombs from 6 s on, about one in six", bombs.every((bomb) => bomb.at >= bombsFrom) && share > 0.12 && share < 0.2, `${(share * 100).toFixed(1)}%`);
    check("a small quick golden fruit about every 10 s", golds.every((list) => list.length >= 3 && list[0].at >= 8000 && list[0].at < 10500) && gaps.every((gap) => gap >= 8999 && gap <= 11001) && kinds.gold < Math.min(kinds.melon, kinds.orange, kinds.apple, kinds.peach, kinds.lime));
    const least = Math.min(...games.flatMap((flights) => flights.filter((flight) => flight.kind !== "bomb" && flight.kind !== "gold").map((flight) => clearOf(flight, flights))));
    check("every fruit flies clear of every bomb for most of a second", least >= 600, `${least} ms at least`);
};

const swipeChecks = (check: Check) => {
    const moment = 20000;
    const one = () => gameWith(2, [hanging("orange", 900, 500, moment)]);
    const [slow, quick] = [one(), one()];
    swipe(slow, 0, { x: 700, y: 500 }, { x: 1100, y: 500 }, moment, sliceSpeed - spare.speed - 60);
    const { now, sounds } = swipe(quick, 0, { x: 700, y: 500 }, { x: 1100, y: 500 }, moment, sliceSpeed + 60);
    const again = swipe(quick, 0, { x: 1100, y: 500 }, { x: 700, y: 500 }, now + 300, 3000).sounds;
    check("a fruit is sliced by a swipe of 600 px/s or more, once, for 1 point", slow.points[0] === 0 && quick.points[0] === 1 && quick.flights[0].by === 1 && sounds === "pad0" && again === "", `${slow.points[0]} slow, ${quick.points[0]} quick`);

    swipe(quick, 1, left, right, now + 700, 3000);
    check("everyone slices their own copy", quick.points[1] === 1 && quick.flights[0].by === 3);

    // It Rises Past A Pointer Lying Still
    const passing: Flight = { kind: "melon", at: moment, lasts: 2000, x: 900, to: 900, top: 300 };
    const resting = gameWith(1, [passing]);
    for (let time = moment; time < moment + 2000; time += frame) FruitSlice.tick(resting, time, { 0: { x: 905, y: 600 } }, {}, []);
    check("a pointer lying still slices nothing flying through it", resting.points[0] === 0);

    // Two Reports A Tick Apart, A Quick Fruit Between
    const jumps = [0, 1].map((off) => {
        const game = gameWith(1, [passing]);
        const time = moment + 260;
        const place = placeOf(passing, time);
        const down = off * (kinds.melon + spare.reach + 60);
        FruitSlice.tick(game, time - frame, { 0: { x: 500, y: place.y - down } }, {}, []);
        FruitSlice.tick(game, time, { 0: { x: 1300, y: place.y - down } }, {}, []);
        return game.points[0];
    });
    check("a quick swipe never jumps over a fruit, nor slices one beside it", jumps.join() === "1,0", jumps.join());

    const reach = [kinds.lime + spare.reach - 1, kinds.lime + spare.reach + 2].map((off) => {
        const game = gameWith(1, [hanging("lime", 900, 500, moment)]);
        swipe(game, 0, { x: 600, y: 500 + off }, { x: 1200, y: 500 + off }, moment, 3000);
        return game.points[0];
    });
    const graze = [kinds.bomb - 2, kinds.bomb + 2].map((off) => {
        const game = { ...gameWith(1, [hanging("bomb", 900, 500, moment)]), points: { 0: 5 } };
        swipe(game, 0, { x: 600, y: 500 + off }, { x: 1200, y: 500 + off }, moment, 3000);
        return game.points[0];
    });
    check("a fruit gives a few px to spare, a bomb none", reach.join() === "1,0" && graze.join() === "2,5", `${reach.join()} and ${graze.join()}`);

    // Reports Come Unevenly, So One Step Alone Measures Too Quick
    const uneven = [560, 700].map((pace) => {
        const game = { ...gameWith(1, [hanging("bomb", 900, 500, moment)]), points: { 0: 5 } };
        for (let step = 0, time = moment; step < 80; step++, time += frame) FruitSlice.tick(game, time, { 0: { x: 600 + (pace * (step * frame + (step % 2 ? 3 : 0))) / 1000, y: 500 } }, {}, []);
        return game.points[0];
    });
    check("a pointer too slow to slice sets off no bomb", uneven.join() === "5,2", uneven.join());
};

const countChecks = (check: Check) => {
    const moment = 20000;
    const row = (kindsInRow: readonly Kind[]) => gameWith(1, kindsInRow.map((kind, place) => hanging(kind, 500 + place * 190, 500, moment)));
    const five = row(["lime", "apple", "melon", "peach", "orange"]);
    const { sounds } = swipe(five, 0, left, right, moment, 3000);
    check("from the third in one swipe every fruit counts 2, each a note higher", five.points[0] === 8 && five.longest[0] === 5 && sounds === "pad0,pad1,pad2,pad3,pad4", `${five.points[0]} points, ${sounds}`);

    // 190 Px Apart, 271 Ms From One To The Next
    const slowly = row(["orange", "orange", "orange", "orange", "orange"]);
    swipe(slowly, 0, left, right, moment, (190 / (swipeGap + 21)) * 1000);
    check("cuts more than 250 ms apart are swipes of their own", slowly.points[0] === 5 && slowly.longest[0] === 1, `${slowly.points[0]} points, ${slowly.longest[0]} in a swipe`);

    const golden = row(["lime", "gold", "melon"]);
    swipe(golden, 0, left, right, moment, 3000);
    check("gold pays 5 and counts in its swipe", golden.points[0] === 1 + 5 + 2 && gainOf("gold", 9) === 5);

    // The Bomb Blunts What Comes Right After It
    const bombed = { ...row(["lime", "bomb", "apple", "peach"]), points: { 0: 10 } };
    const after = swipe(bombed, 0, left, right, moment, 3000);
    const blunt = bombed.points[0];
    swipe(bombed, 0, right, left, moment + 200 + bluntFor, 3000);
    const poor = row(["bomb"]);
    swipe(poor, 0, left, right, moment, 3000);
    check("a bomb costs 3, never below 0, and blunts the blade for 1 s", blunt === 10 + 1 - 3 && after.sounds === "pad0,boom" && bombed.points[0] === blunt + 2 && poor.points[0] === 0, `${blunt}, then ${bombed.points[0]}, ${poor.points[0]}`);
};

const lagChecks = (check: Check) => {
    // It Meets Their Pointer On Their Screen, Reports Come Later
    const flight: Flight = { kind: "lime", at: 20000, lasts: 1800, x: 900, to: 900, top: 300 };
    const judged = (trip: number, lag: number) => {
        const game = gameWith(2, [flight]);
        const place = placeOf(flight, 20300);
        swipe(game, 1, { x: 500, y: place.y }, { x: 1300, y: place.y }, 20300 - 100 + trip, 4000, { 0: 66, 1: 66 + lag });
        return game.points[1];
    };
    const points = [judged(0, 0), judged(120, 120), judged(120, 0), judged(150, 400), judged(300, 300)];
    check("each swipe meets the fruit where its player saw it, 150 ms back at most", points.join() === "1,1,0,1,0", points.join());

    const game = gameWith(3, [hanging("orange", 900, 500, 20000)]);
    game.away = new Set([1]);
    swipe(game, 1, left, right, 20000, 3000);
    const idle = game.points[1];
    // The Way Back From Away Is No Swipe
    game.away = new Set();
    FruitSlice.tick(game, 20600, { 1: right }, {}, []);
    game.away = new Set([1]);
    FruitSlice.tick(game, 20600 + frame, { 1: right }, {}, []);
    game.away = new Set();
    FruitSlice.tick(game, 20600 + frame * 2, { 1: left }, {}, []);
    const back = game.points[1];
    swipe(game, 1, left, right, 20700, 3000);
    check("an away player slices nothing, and plays on once back", idle === 0 && back === 0 && game.points[1] === 1);
    game.slots = [0, 1];
    FruitSlice.tick(game, 21000, { 0: left, 2: left }, {}, []);
    check("a player who left is judged no more", FruitSlice.standings(game).length === 2 && !(2 in game.blades));
};

// Texts And Halves Drawn, A Cut Fruit Clips Twice
const drawnBy = (context: FakeContext, draw: (context: FakeContext) => void) => {
    const texts: string[] = [];
    let clips = 0;
    Object.assign(context, { fillText: (text: string) => texts.push(text), clip: () => clips++ });
    draw(context);
    return { texts, clips };
};

const pageChecks = (check: Check, fakeContext: () => FakeContext) => {
    const moment = 20000;
    const game = gameWith(3, [hanging("orange", 900, 500, moment), hanging("bomb", 1300, 500, moment)]);
    const frameAt = (now: number, you: number, spot?: Point) => drawnBy(fakeContext(), (context) => FruitSlice.draw(context, FruitSlice.view(game, now), { now, you, positions: { [you]: spot } }));
    frameAt(moment, 1, { x: 700, y: 500 });
    const before = frameAt(moment + frame, 1, { x: 780, y: 500 });
    const cut = frameAt(moment + frame * 2, 1, { x: 900, y: 500 });
    check("your own page shows your cut in the same frame, before the host answers", before.clips === 0 && cut.clips === 2 && cut.texts.includes("+1"), `${cut.clips / 2} cut, ${cut.texts.join()}`);
    const bombed = frameAt(moment + frame * 4, 1, { x: 1300, y: 500 });
    check("your own page shows a bomb blunt your blade at once", bombed.texts.includes("-3") && bombed.texts.includes("Blunt"), bombed.texts.join());

    // The Host Saw Only The Fruit
    game.flights[0].by = 1 << 1;
    const kept = frameAt(moment + 700, 1, { x: 1300, y: 500 });
    check("a cut the host never saw is taken back after half a second, one it saw stays", kept.clips === 2 && !kept.texts.includes("Blunt"), `${kept.clips / 2} cut`);
    const watched = frameAt(moment + 720, 9);
    game.flights[0].by = 0;
    const whole = frameAt(moment + 740, 0, left);
    check("a watcher sees a fruit cut once anyone cut it, a player only their own", watched.clips === 2 && !watched.texts.length && whole.clips === 0);
};

const viewChecks = (check: Check) => {
    const game = FruitSlice.start(slotsOf(10), seeded(5), goAt + 0.4);
    const faults: string[] = [];
    let largest = 0;
    const sounds: Effect[] = [];
    for (let now = goAt; now < goAt + length; now += frame) {
        FruitSlice.tick(game, now, {}, {}, sounds);
        const view = FruitSlice.view(game, now);
        largest = Math.max(largest, JSON.stringify(view).length);
        for (const flight of Object.values(view.flights)) if (flight.at > now + lead || flight.at + flight.lasts + mostRewind < now) faults.push("shown early or late");
        if (Object.values(game.flights).some((flight) => now >= flight.at - lead && now < flight.at + flight.lasts && !Object.values(view.flights).includes(flight))) faults.push("missing");
        if (!survivesJson(view)) faults.push("json");
    }
    check("the view holds only what is up or leaves within 150 ms", !faults.length && largest < 2500, `${largest} bytes at most ${[...new Set(faults)].join()}`);
    const heard = sounds.flatMap((sound) => (sound.kind === "sound" ? [sound] : []));
    check("every launch and every golden one is heard as it leaves", heard.length > 20 && heard.every((sound) => sound.at !== undefined && sound.slot === undefined && game.flights.some((flight) => flight.at === sound.at)) && heard.filter((sound) => sound.name === "signal").length === game.flights.filter((flight) => flight.kind === "gold").length);
    check("every pointer is hidden", game.slots.every((slot) => FruitSlice.marks(game)[slot]?.hidden === true) && FruitSlice.control().mode === "point");
};

const rankChecks = (check: Check) => {
    const game = { ...gameWith(4, []), points: { 0: 12, 1: 30, 2: 12, 3: 1 }, longest: { 0: 5, 1: 2, 2: 3 } };
    const entries = [
        { slot: 0, value: 5, text: "5 in One Swipe" },
        { slot: 2, value: 3, text: "3 in One Swipe" },
    ];
    const award = FruitSlice.award(game);
    check("ranked by points, One Clean Swipe to the most in one swipe, 3 at least", FruitSlice.standings(game).map((standing) => standing.score).join() === "12,30,12,1" && award.title === "One Clean Swipe" && !award.lowest && isDeepStrictEqual(award.entries, entries) && FruitSlice.resultOf(game, 3) === "1 Point" && FruitSlice.scoreOf(FruitSlice.view(game, goAt), 1) === "30");
    const end = goAt + length;
    check("the game lasts 45 s, the host waiting 150 ms more for the slowest", game.endsAt === end && !FruitSlice.done(game, end + mostRewind - 1) && FruitSlice.done(game, end + mostRewind));
    check("the rule and the blurb fit", FruitSlice.rule.length <= 70 && FruitSlice.blurb.length <= 34);
};

// A Whole Bot Game, Someone Away, Someone Gone
const playGame = (count: number, seed: number, each?: (game: FruitSliceGame, now: number, positions: Positions) => void) => {
    const game: FruitSliceGame = FruitSlice.start(slotsOf(count), seeded(seed), goAt);
    const positions: Positions = {};
    const bots = slotsOf(count).map((slot) => botOf(slot, seed, (message) => (positions[slot] = { x: Number(message.x), y: Number(message.y) })));
    let now = goAt - 500;
    for (; !FruitSlice.done(game, now); now += frame) {
        const view = FruitSlice.view(game, now);
        for (const slot of game.slots) bots[slot].step((page) => FruitSlice.bot(view, page), FruitSlice.control(), positions, now);
        FruitSlice.tick(game, now, Object.fromEntries(Object.entries(positions).filter(([slot]) => !game.away?.has(Number(slot)))), {}, []);
        each?.(game, now, positions);
    }
    return game;
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const faults: string[] = [];
    let calls = 0;
    const game = playGame(count, 40 + count, (running, now, positions) => {
        if (count > 2) running.away = new Set(now > goAt + 10000 && now < goAt + 20000 ? [1] : []);
        if (count > 2 && now > goAt + 30000) running.slots = running.slots.filter((slot) => slot !== 2);
        if (Math.round(now / frame) % 6) return;
        const view = JSON.parse(JSON.stringify(FruitSlice.view(running, now)));
        if (JSON.stringify(view).length > 2500) faults.push("view size");
        for (const you of [0, count - 1, 11]) {
            const context = fakeContext();
            FruitSlice.draw(context, view, { now, positions, you });
            calls += context.calls.count;
        }
    });
    const points = game.slots.map((slot) => game.points[slot]);
    check(`a whole game of ${count} bots runs and draws on every page`, !faults.length && calls > 1000 && points.every((score) => score > 10 && Number.isInteger(score)) && game.slots.length === (count > 2 ? count - 1 : 2), `${points.join(", ")} points${faults.length ? `, ${faults[0]}` : ""}`);
};

const botChecks = (check: Check) => {
    const games = slotsOf(20).map((seed) => playGame(2, seed + 1));
    const scores = games.flatMap((game) => [game.points[0], game.points[1]]).sort((first, second) => first - second);
    const shares = games.flatMap((game) => [0, 1].map((slot) => game.flights.filter((flight) => flight.kind !== "bomb" && flight.by & (1 << slot)).length / game.flights.filter((flight) => flight.kind !== "bomb").length));
    const share = shares.reduce((sum, each) => sum + each, 0) / shares.length;
    check("a bot slices a little over half the fruit, never all of it, and hits a bomb now and then", share > 0.5 && share < 0.72 && Math.max(...shares) < 0.9 && scores[0] > 25 && games.some((game) => game.flights.some((flight) => flight.kind === "bomb" && flight.by)), `${(share * 100).toFixed(0)}% on average, ${scores[0]} to ${scores.at(-1)} points`);
};

// One Hand Judged By Its Page, Then By The Host
const agreeChecks = (check: Check) => {
    const random = seeded(77);
    const trip = 70;
    let [shown, denied, extra] = [0, 0, 0];
    for (let seed = 1; seed <= 6; seed++) {
        const game = FruitSlice.start([0, 1], seeded(seed), goAt);
        const hand = botOf(1, seed, () => {});
        const mine = new Set<number>();
        const wire: (Point & { at: number })[] = [];
        let heard: Point | undefined;
        let last: Step | undefined;
        for (let now = goAt; now < goAt + length; now += frame) {
            // Its Clock A Frame Ahead, Its Reports Late And Uneven
            const seen = now + frame;
            const flights = Object.fromEntries(Object.entries(FruitSlice.view(game, seen).flights).map(([id, flight]) => [id, { ...flight, by: mine.has(Number(id)) ? 2 : 0 }]));
            hand.step((page) => FruitSlice.bot({ ...FruitSlice.view(game, seen), flights }, page), FruitSlice.control(), {}, seen);
            const step = { ...hand.aim, at: seen };
            if (last) for (const id of crossed(flights, 1, last, step)) mine.add(id);
            last = step;
            wire.push({ ...hand.aim, at: now + trip + random() * 14 });
            for (const report of wire.splice(0, wire.filter((report) => report.at <= now).length)) heard = report;
            // Bombs Blunt Neither Here, Only Cuts Are Compared
            game.bluntUntil = {};
            FruitSlice.tick(game, now, heard ? { 1: { x: heard.x, y: heard.y } } : {}, { 0: 66, 1: 66 + trip }, []);
        }
        const judged = new Set(game.flights.flatMap((flight, id) => (flight.by ? [id] : [])));
        shown += mine.size;
        denied += [...mine].filter((id) => !judged.has(id)).length;
        extra += [...judged].filter((id) => !mine.has(id)).length;
    }
    check("what your page cut the host counts, 70 ms away and reports uneven", shown > 300 && denied <= shown * 0.012 && extra < shown * 0.08, `${shown} cut, ${denied} denied, ${extra} more by the host`);
};

export async function run({ check, fakeContext }: Harness) {
    launchChecks(check);
    swipeChecks(check);
    countChecks(check);
    lagChecks(check);
    pageChecks(check, fakeContext);
    viewChecks(check);
    rankChecks(check);
    botChecks(check);
    agreeChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

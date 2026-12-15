// Chain Reaction, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import ChainReaction, { type ChainReactionGame, type Lantern, type Sky, type Spark, aimed, bounds, burn, burstFor, burstRadius, fastest, grace, holdFor, lanternAt, lanternRadius, lead, openFor, radiusAt, revealFor, riseFor, roundFor, rounds, skyOf, slowest, sparksOn } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/ChainReaction.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { belowRound, boardHeight, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed: number): ChainReactionGame => ChainReaction.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot ?? ""}`.trim()] : [])).join();

const clickAt = (game: ChainReactionGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    ChainReaction.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

// To A Moment, Or Where The Round Ends
const tickTo = (game: ChainReactionGame, from: number, to: number) => {
    const effects: Effect[] = [];
    for (let now = from; now < to && game.endedAt === null; now += frame) ChainReaction.tick(game, now, {}, {}, effects);
    return effects;
};

// Still Lanterns Where A Check Wants Them
const stillSky = (spots: readonly (readonly [number, number])[], at = 0): Sky => ({ at, until: at + roundFor, lanterns: spots.map(([x, y]): Lantern => [x, y, 0, 0]) });

// A Game Whose First Round Has These Lanterns
const placed = (count: number, spots: readonly (readonly [number, number])[]) => {
    const game = gameOf(count, 3);
    ChainReaction.tick(game, goAt, {}, {}, []);
    game.sky = stillSky(spots, game.sky!.at);
    return { game, at: game.sky.at };
};
const row = Array.from({ length: 6 }, (_, place): [number, number] => [400 + place * 115, 500]);

const lanternChecks = (check: Check) => {
    const faults: string[] = [];
    for (let seed = 1; seed <= 40; seed++) {
        const sky = skyOf(seeded(seed), 2 + (seed % 9), 1000);
        if (sky.lanterns.length !== 34 + 2 * (2 + (seed % 9))) faults.push(`${sky.lanterns.length} lanterns`);
        for (const [lantern, [, , driftX, driftY]] of sky.lanterns.entries()) {
            const speed = Math.hypot(driftX, driftY);
            if (speed < slowest - 1 || speed > fastest + 1) faults.push(`${speed} px/s`);
            for (let now = 300; now < 20000; now += 700) {
                const { x, y } = lanternAt(sky, lantern, now);
                const next = lanternAt(sky, lantern, now + 10);
                if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) faults.push(`at ${x}, ${y}`);
                if (Math.hypot(next.x - x, next.y - y) > (fastest + 1) / 100) faults.push("jumped");
            }
        }
    }
    check("34 lanterns and two a player drift at 50 to 120 px/s, turning back at the sky's edges without a jump", !faults.length, faults.slice(0, 3).join("; "));
    check("the sky lies between the round and the water, clear of the pills", bounds.top - lanternRadius > belowRound && bounds.bottom + lanternRadius < 900 && bounds.bottom + burstRadius < boardHeight - hudHeight);
};

const fireChecks = (check: Check) => {
    const reach = burstRadius + lanternRadius;
    const spark = (slot: number, x: number, y: number, at: number): Spark => ({ slot, x, y, at });
    const caught = (sky: Sky, ...sparks: Spark[]) => burn(sky, sparks, sky.at + 12000).counts;
    check("a firework is 104 px wide from 350 ms on and goes up from nothing", radiusAt(0) === 0 && radiusAt(openFor) === burstRadius && radiusAt(openFor + holdFor) === burstRadius && radiusAt(100) > 30 && radiusAt(100) < burstRadius);
    check("a lantern goes up the moment its edge is touched, never past it", caught(stillSky([[500 + reach, 500]]), spark(0, 500, 500, 100))[0] === 1 && caught(stillSky([[501 + reach, 500]]), spark(0, 500, 500, 100))[0] === undefined);
    // Drifting In Just Before And Just After It Fades
    const drifting = (from: number): Sky => ({ at: 0, until: roundFor, lanterns: [[500 + reach + from, 500, -100, 0]] });
    check("it catches while it holds and nothing as it fades", caught(drifting(120), spark(0, 500, 500, 0))[0] === 1 && caught(drifting(130), spark(0, 500, 500, 0))[0] === undefined);
    const chain = burn(stillSky([...row, [1500, 500]]), [spark(3, 320, 500, 50)], 12000);
    const times = chain.bursts.map((burst) => burst.at);
    check("each lantern sets off the next in the same player's colour, a gap ends the chain", chain.counts[3] === 6 && chain.bursts.every((burst) => burst.slot === 3) && chain.bursts.map((burst) => burst.place).join() === "0,1,2,3,4,5,6" && chain.bursts.slice(1).every((burst, place) => burst.from === chain.bursts[place]) && times.every((at, place) => !place || at > times[place - 1]) && !chain.gone.has(6));
    const middle = stillSky([[600, 500]]);
    check("two fireworks touching one lantern at once: the nearer takes it, but an earlier one farther off beats both", caught(middle, spark(0, 570, 500, 100), spark(1, 600, 520, 100))[1] === 1 && caught(middle, spark(0, 500, 500, 100), spark(1, 600, 520, 420))[0] === 1);
};

const clickChecks = (check: Check) => {
    const { game, at } = placed(3, row);
    const early = clickAt(game, 0, { x: 320, y: 500 }, at + 20, 40);
    const first = clickAt(game, 0, { x: 320, y: 500 }, at + 1000);
    const again = clickAt(game, 0, { x: 900, y: 500 }, at + 1100);
    check("one click a round, one from before the sky opened is nothing", !early.length && sounds(first) === "boom 0" && !again.length && game.sparks.length === 1);
    // Seen 100 Ms Before The First, Though It Arrived After
    tickTo(game, at + 1000, at + 1040);
    clickAt(game, 1, { x: 480, y: 440 }, at + 1050, 150);
    tickTo(game, at + 1050, at + 2500);
    check("a click seen earlier takes the lanterns, though it arrived later", game.sparks[1].at === at + 900 && game.fire?.counts[1] === 6 && !game.fire.counts[0] && ChainReaction.scoreOf(ChainReaction.view(game, at + 2500), 1) === "6");
    const scale = placed(2, [...row, [1090, 500]]);
    clickAt(scale.game, 1, { x: 320, y: 500 }, scale.at + 100);
    const heard = sounds(tickTo(scale.game, scale.at + 100, scale.at + 2500));
    check("your chain climbs the scale on your page alone", heard === "pad0 1,pad1 1,pad2 1,pad3 1,pad4 1,pad5 1,pad5 1", heard);
    const ends = placed(2, row);
    const before = clickAt(ends.game, 0, { x: 5, y: 1070 }, ends.at + roundFor + 100, 120);
    const after = clickAt(ends.game, 1, { x: 320, y: 500 }, ends.at + roundFor + 20, 10);
    check("a click made before the time is up still counts on its way, one after is nothing", before.length === 1 && !after.length);
    check("a firework always opens in the sky", isDeepStrictEqual(ends.game.sparks[0], { slot: 0, ...aimed({ x: 5, y: 1070 }), at: ends.at + roundFor - 20 }) && ends.game.sparks[0].x === bounds.left && ends.game.sparks[0].y === bounds.bottom);

    // Your Page Lights It At The Click, And Only Once
    const mine = placed(2, row);
    const view = ChainReaction.view(mine.game, mine.at + 500);
    const page = { now: mine.at + 533, you: 0, clickedAt: mine.at + 500, positions: { 0: { x: 320, y: 500 } } };
    const shown = sparksOn(view, page);
    const moved = sparksOn(view, { ...page, now: page.now + 300, clickedAt: page.clickedAt + 250, positions: { 0: { x: 900, y: 300 } } });
    const lost = sparksOn(view, { ...page, now: page.now + 900, clickedAt: page.clickedAt + 250 });
    const own = { slot: 0, x: 320, y: 500, at: mine.at + 500 };
    clickAt(mine.game, 0, { x: 321, y: 500 }, mine.at + 530, 28);
    const answered = sparksOn(ChainReaction.view(mine.game, mine.at + 600), { ...page, now: page.now + 60 });
    check("your own firework opens at once where you clicked, a second click moves nothing, the host's answer replaces it and a lost one goes out", isDeepStrictEqual([shown, moved, lost], [[own], [own], []]) && isDeepStrictEqual(answered, [{ ...own, x: 321, at: mine.at + 502 }]));
    check("a watcher's click lights nothing", !sparksOn(view, { ...page, you: 7, positions: { 7: { x: 320, y: 500 } } }).length);
};

const roundChecks = (check: Check) => {
    // The Last Click Comes In The Tick That Judges It
    const { game, at } = placed(4, row);
    game.away = new Set([2]);
    clickAt(game, 0, { x: 1500, y: 300 }, at + 1000);
    tickTo(game, at + 1000, at + 4000);
    const waits = game.endedAt === null && ChainReaction.view(game, at + 4000).endsAt === at + roundFor;
    clickAt(game, 1, { x: 320, y: 500 }, at + 4000);
    game.slots = [0, 1, 2];
    const last = game.sparks[1].at;
    tickTo(game, at + 4000, at + 12000);
    const burnt = Math.max(...game.fire!.bursts.map((burst) => burst.at));
    check("a round waits for everyone present, never for someone away or gone, then for the last firework to burn out", waits && ChainReaction.view(game, at + 4100).endsAt === null && burnt > last + 500 && game.endedAt !== null && game.endedAt >= burnt + burstFor && game.endedAt < burnt + burstFor + frame * 2 && game.points[1] === 6 && game.points[0] === 0, JSON.stringify(game.points));
    const slow = placed(2, row);
    clickAt(slow.game, 0, { x: 320, y: 500 }, slow.at + 500);
    tickTo(slow.game, slow.at, slow.at + roundFor);
    const gone = slow.game.endedAt;
    check("nothing left to light ends a round early", gone !== null && gone < slow.at + 6000 && slow.game.points[0] === 6);
    const idle = placed(2, row);
    tickTo(idle.game, idle.at, idle.at + roundFor + 400);
    check("the time ends a round nobody clicked, 150 ms past it", idle.game.endedAt !== null && idle.game.endedAt >= idle.at + roundFor + grace && idle.game.endedAt < idle.at + roundFor + grace + frame * 2 && idle.game.points[0] === 0);

    // Announced 150 Ms Before They Rise
    const ended = idle.game.endedAt!;
    ChainReaction.tick(idle.game, ended + revealFor - lead - 1, {}, {}, []);
    const hidden = idle.game.round === 1;
    ChainReaction.tick(idle.game, ended + revealFor - lead, {}, {}, []);
    check("new lanterns reach the view 150 ms before they rise and open the sky 700 ms later", hidden && idle.game.round === 2 && idle.game.sky?.at === ended + revealFor + riseFor && !idle.game.sparks.length && idle.game.endedAt === null);
    const started = gameOf(2, 1);
    const empty = ChainReaction.view(started, goAt - 1000).sky === null;
    ChainReaction.tick(started, goAt, {}, {}, []);
    check("the first sky is empty before Go and opens 850 ms after it", empty && started.sky?.at === goAt + lead + riseFor);
};

const rankChecks = (check: Check) => {
    const game = gameOf(4, 15);
    Object.assign(game, { points: { 0: 21, 1: 34, 2: 21, 3: 1 }, longest: { 0: 2, 1: 9, 2: 14, 3: 3 } });
    const award = ChainReaction.award(game);
    const entries = [
        { slot: 1, value: 9, text: "9 in One Chain" },
        { slot: 2, value: 14, text: "14 in One Chain" },
        { slot: 3, value: 3, text: "3 in One Chain" },
    ];
    check("ranked by lanterns, equal numbers tied, Pyromaniac to the longest chain of 3 or more", ChainReaction.standings(game).map((standing) => standing.score).join() === "21,34,21,1" && award.title === "Pyromaniac" && !award.lowest && isDeepStrictEqual(award.entries, entries) && ChainReaction.resultOf(game, 1) === "34 Lanterns" && ChainReaction.resultOf(game, 3) === "1 Lantern");
    check("the rule and the blurb fit, every pointer hidden", ChainReaction.rule.length <= 70 && ChainReaction.blurb.length <= 34 && game.slots.every((slot) => ChainReaction.marks(game)[slot]?.hidden === true));
};

// Two Bots Beside Someone Clicking Anywhere, Any Time
const skillChecks = (check: Check) => {
    const bots: number[] = [];
    const blind: number[] = [];
    for (let seed = 1; seed <= 20; seed++) {
        const game = gameOf(3, seed);
        const random = seeded(seed + 900);
        const positions: Positions = {};
        let [now, nextAt] = [goAt, 0];
        const hands = [1, 2].map((slot) => botOf(slot, seed, (message) => message.kind === "click" && clickAt(game, slot, { x: Number(message.x), y: Number(message.y) }, now)));
        for (; now < goAt + 90000 && !ChainReaction.done(game, now); now += frame) {
            ChainReaction.tick(game, now, {}, {}, []);
            const view = ChainReaction.view(game, now);
            for (const hand of hands) hand.step((page) => ChainReaction.bot(view, page), ChainReaction.control(), positions, now);
            if (game.sky && game.round > nextAt && now > game.sky.at + 500 + 3000 * random()) {
                nextAt = game.round;
                clickAt(game, 0, { x: between(random, bounds.left, bounds.right), y: between(random, bounds.top, bounds.bottom) }, now);
            }
        }
        blind.push(game.points[0]);
        bots.push(game.points[1], game.points[2]);
    }
    const mean = (list: number[]) => list.reduce((sum, each) => sum + each, 0) / list.length;
    check("a bot beats clicking blind by far, yet has games to lose", mean(bots) > mean(blind) * 1.5 && Math.min(...bots) < mean(bots) * 0.7 && Math.max(...bots) > mean(bots) * 1.4 && Math.min(...bots) > 0, `bots ${mean(bots).toFixed(1)}, ${Math.min(...bots)} to ${Math.max(...bots)}, blind ${mean(blind).toFixed(1)}`);
};

// A Whole Bot Game, Someone Away, Someone Gone
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const positions: Positions = {};
    const faults: string[] = [];
    let [largest, calls, longest, now] = [0, 0, 0, goAt - 1000];
    const bots = slotsOf(count).map((slot) =>
        botOf(slot, count, (message) => {
            if (message.kind === "point") positions[slot] = { x: Number(message.x), y: Number(message.y) };
            else if (message.kind === "click") clickAt(game, slot, { x: Number(message.x), y: Number(message.y) }, now, slot * 15);
        }),
    );
    for (let index = 0; now < goAt + 90000 && !ChainReaction.done(game, now); index++, now += frame) {
        if (count > 2) game.away = new Set(now > goAt + 8000 && now < goAt + 20000 ? [1] : []);
        if (count > 2 && now > goAt + 24000) game.slots = game.slots.filter((slot) => slot !== 2);
        const pushed: Effect[] = [];
        if (now >= goAt) ChainReaction.tick(game, now, positions, {}, pushed);
        if (!pushed.every(survivesJson)) faults.push("effect");
        const view = ChainReaction.view(game, now);
        for (const slot of game.slots) bots[slot].step((page) => ChainReaction.bot(view, page), ChainReaction.control(), positions, now);
        longest = Math.max(longest, ...Object.values(game.longest));
        if (index % 6) continue;
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        // A Page Burns The Same Fire From Its View
        const sent = JSON.parse(JSON.stringify(ChainReaction.view(game, now))) as typeof view;
        if (sent.sky && game.fire && !isDeepStrictEqual(burn(sent.sky, sent.sparks, game.fire.at), game.fire)) faults.push("another fire");
        for (const you of [0, count - 1, 11]) {
            const context = fakeContext();
            ChainReaction.draw(context, view, { now, positions, you, players: slotsOf(count).map((slot) => ({ slot, name: `Bot ${slot}` })) });
            calls += context.calls.count;
        }
    }
    const length = (now - goAt) / 1000;
    const points = Object.values(game.points);
    check(`a whole game of ${count} bots runs, draws on every page and lights every page's sky alike`, !faults.length && ChainReaction.done(game, now) && game.round === rounds && largest < 2500 && calls > 1000 && longest >= 5 && length < 65 && points.every((each) => each > 0), faults.length ? [...new Set(faults)].join("; ") : `${Math.min(...points)} to ${Math.max(...points)} lanterns, longest chain ${longest}, view ${largest} bytes, ${length.toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    lanternChecks(check);
    fireChecks(check);
    clickChecks(check);
    roundChecks(check);
    rankChecks(check);
    skillChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}
